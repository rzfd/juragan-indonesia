// Aplikasi Fastify: auth, profil, dan cloud save. Semua route API di bawah /api.
import path from 'node:path';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import { withTransaction } from './db.js';
import {
  hashPassword, verifyPassword, burnPasswordCheck, newOpaqueToken, sha256, makeJwt,
} from './crypto.js';
import { createMailer, verifyEmailMessage, resetPasswordMessage } from './mailer.js';

const VERIFY_TTL_H = 24;
const RESET_TTL_H = 1;
const ROTATION_GRACE_MS = 10_000;
const COMMON_PASSWORDS = new Set([
  'password', 'password1', '12345678', '123456789', '1234567890', 'qwerty123', 'iloveyou',
  'admin123', 'juragan123', 'indonesia', 'sayang123', 'bismillah', 'rahasia123',
]);

class ApiError extends Error {
  constructor(status, code, message, extra) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

function passwordProblem(password, { username, email } = {}) {
  if (typeof password !== 'string' || password.length < 8) return 'Password minimal 8 karakter';
  if (password.length > 128) return 'Password maksimal 128 karakter';
  const lower = password.toLowerCase();
  if (COMMON_PASSWORDS.has(lower)) return 'Password terlalu umum';
  if (username && lower === String(username).toLowerCase()) return 'Password tidak boleh sama dengan username';
  if (email && lower === String(email).toLowerCase()) return 'Password tidak boleh sama dengan email';
  return null;
}

function publicUser(row) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    displayName: row.display_name ?? row.username,
    emailVerified: !!row.email_verified_at,
    createdAt: row.created_at,
  };
}

const USER_COLS = 'id, username, email, display_name, email_verified_at, created_at';
const SLOT_PARAM = {
  type: 'object',
  required: ['slot'],
  properties: { slot: { type: 'string', pattern: '^[a-z0-9_-]{1,32}$' } },
};

export async function buildApp(cfg, { pool, mailer, logger } = {}) {
  const app = Fastify({
    logger: logger ?? { level: cfg.logLevel },
    trustProxy: cfg.trustProxy,
    bodyLimit: cfg.maxSaveBytes + 64 * 1024,
  });
  const mail = mailer ?? createMailer(cfg.mail, app.log);
  const jwt = makeJwt(cfg.jwtSecret, { ttlSec: cfg.accessTtlSec });
  app.decorate('mailer', mail);

  if (cfg.corsOrigins.length) {
    await app.register(cors, {
      origin: cfg.corsOrigins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    });
  }
  await app.register(rateLimit, { global: false });

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof ApiError) {
      return reply.code(err.status).send({ error: err.code, message: err.message, ...err.extra });
    }
    if (err.validation) {
      return reply.code(400).send({ error: 'invalid_request', message: err.message });
    }
    if (err.statusCode === 429) {
      return reply.code(429).send({ error: 'rate_limited', message: 'Terlalu banyak percobaan. Coba lagi sebentar lagi.' });
    }
    if (err.statusCode === 413 || err.code === 'FST_ERR_CTP_BODY_TOO_LARGE') {
      return reply.code(413).send({ error: 'payload_too_large', message: 'Data terlalu besar' });
    }
    req.log.error(err);
    return reply.code(500).send({ error: 'internal', message: 'Terjadi kesalahan server' });
  });

  const authLimit = (max) => ({ rateLimit: { max, timeWindow: '15 minutes' } });
  const limits = cfg.rateLimit
    ? { login: authLimit(20), register: authLimit(10), mail: authLimit(5), refresh: authLimit(120) }
    : { login: {}, register: {}, mail: {}, refresh: {} };

  async function requireAuth(req) {
    const h = req.headers.authorization || '';
    const m = /^Bearer\s+(.+)$/i.exec(h);
    if (!m) throw new ApiError(401, 'unauthorized', 'Butuh login');
    try {
      const payload = await jwt.verify(m[1]);
      req.userId = payload.sub;
    } catch {
      throw new ApiError(401, 'token_invalid', 'Sesi tidak valid atau kedaluwarsa');
    }
  }

  async function issueSession(db, userId, { ttlMs, familyId, userAgent }) {
    const refreshToken = newOpaqueToken();
    const { rows } = await db.query(
      `INSERT INTO refresh_tokens (user_id, family_id, token_hash, expires_at, user_agent)
       VALUES ($1, COALESCE($2, gen_random_uuid()), $3, now() + ($4 || ' milliseconds')::interval, $5)
       RETURNING id`,
      [userId, familyId ?? null, sha256(refreshToken), String(ttlMs), userAgent?.slice(0, 200) ?? null],
    );
    const accessToken = await jwt.sign(userId);
    return { id: rows[0].id, accessToken, refreshToken, expiresIn: cfg.accessTtlSec, tokenType: 'Bearer' };
  }

  async function createEmailToken(db, userId, purpose, ttlHours) {
    // Token lama dengan tujuan sama dibatalkan supaya hanya tautan terbaru yang berlaku.
    await db.query(
      `UPDATE email_tokens SET used_at = now() WHERE user_id = $1 AND purpose = $2 AND used_at IS NULL`,
      [userId, purpose],
    );
    const token = newOpaqueToken();
    await db.query(
      `INSERT INTO email_tokens (user_id, purpose, token_hash, expires_at)
       VALUES ($1, $2, $3, now() + ($4 || ' hours')::interval)`,
      [userId, purpose, sha256(token), String(ttlHours)],
    );
    return token;
  }

  async function sendVerification(user) {
    const token = await createEmailToken(pool, user.id, 'verify', VERIFY_TTL_H);
    const link = `${cfg.appUrl}/?verify=${encodeURIComponent(token)}`;
    await mail.send(verifyEmailMessage({ to: user.email, username: user.username, link }));
  }

  const refreshTtlMs = (remember) => (remember
    ? cfg.refreshTtlDays * 86_400_000
    : cfg.sessionRefreshTtlHours * 3_600_000);

  // ---------- Health ----------
  app.get('/api/health', async () => {
    await pool.query('SELECT 1');
    return {
      ok: true,
      db: 'ok',
      mailMode: mail.mode,
      requireEmailVerification: cfg.requireEmailVerification,
    };
  });

  // ---------- Register ----------
  app.post('/api/auth/register', {
    config: limits.register,
    schema: {
      body: {
        type: 'object',
        required: ['username', 'email', 'password', 'acceptTerms'],
        additionalProperties: false,
        properties: {
          username: { type: 'string', pattern: '^[A-Za-z0-9_]{3,24}$' },
          email: { type: 'string', format: 'email', maxLength: 254 },
          password: { type: 'string', maxLength: 128 },
          acceptTerms: { type: 'boolean' },
          remember: { type: 'boolean' },
        },
      },
    },
  }, async (req, reply) => {
    const { username, password, acceptTerms, remember = true } = req.body;
    const email = req.body.email.trim();
    if (!acceptTerms) throw new ApiError(400, 'terms_required', 'Setujui syarat & ketentuan serta kebijakan privasi');
    const problem = passwordProblem(password, { username, email });
    if (problem) throw new ApiError(400, 'weak_password', problem);

    const passwordHash = await hashPassword(password);
    let user;
    try {
      const { rows } = await pool.query(
        `INSERT INTO users (username, email, password_hash, email_verified_at)
         VALUES ($1, $2, $3, CASE WHEN $4 THEN NULL ELSE now() END)
         RETURNING ${USER_COLS}`,
        [username, email, passwordHash, cfg.requireEmailVerification],
      );
      user = rows[0];
    } catch (err) {
      if (err.code === '23505') {
        const field = String(err.constraint || '').includes('email') ? 'email' : 'username';
        throw new ApiError(409, `${field}_taken`, field === 'email' ? 'Email sudah terdaftar' : 'Username sudah dipakai');
      }
      throw err;
    }

    if (cfg.requireEmailVerification) {
      await sendVerification(user);
      return reply.code(201).send({ user: publicUser(user), needsVerification: true });
    }
    const session = await issueSession(pool, user.id, { ttlMs: refreshTtlMs(remember), userAgent: req.headers['user-agent'] });
    delete session.id;
    return reply.code(201).send({ user: publicUser(user), needsVerification: false, session });
  });

  // ---------- Login ----------
  app.post('/api/auth/login', {
    config: limits.login,
    schema: {
      body: {
        type: 'object',
        required: ['login', 'password'],
        additionalProperties: false,
        properties: {
          login: { type: 'string', minLength: 1, maxLength: 254 },
          password: { type: 'string', maxLength: 128 },
          remember: { type: 'boolean' },
        },
      },
    },
  }, async (req) => {
    const { password, remember = true } = req.body;
    const login = req.body.login.trim();
    const { rows } = await pool.query(
      `SELECT ${USER_COLS}, password_hash FROM users
       WHERE lower(email) = lower($1) OR lower(username) = lower($1) LIMIT 1`,
      [login],
    );
    const row = rows[0];
    if (!row) {
      await burnPasswordCheck(password);
      throw new ApiError(401, 'invalid_credentials', 'Email/username atau password salah');
    }
    if (!(await verifyPassword(password, row.password_hash))) {
      throw new ApiError(401, 'invalid_credentials', 'Email/username atau password salah');
    }
    if (cfg.requireEmailVerification && !row.email_verified_at) {
      throw new ApiError(403, 'email_not_verified', 'Email belum dikonfirmasi. Cek kotak masuk atau kirim ulang tautan.');
    }
    const session = await issueSession(pool, row.id, { ttlMs: refreshTtlMs(remember), userAgent: req.headers['user-agent'] });
    delete session.id;
    return { user: publicUser(row), session };
  });

  // ---------- Refresh (rotasi + deteksi pemakaian ulang) ----------
  app.post('/api/auth/refresh', {
    config: limits.refresh,
    schema: {
      body: {
        type: 'object',
        required: ['refreshToken'],
        additionalProperties: false,
        properties: { refreshToken: { type: 'string', minLength: 20, maxLength: 200 } },
      },
    },
  }, async (req) => {
    // Transaksi mengembalikan hasil ATAU error (bukan melempar), supaya pencabutan sesi
    // saat token dipakai ulang benar-benar ter-commit dan tidak ikut di-rollback.
    const outcome = await withTransaction(pool, async (db) => {
      const { rows } = await db.query(
        `SELECT id, user_id, family_id, expires_at, revoked_at, replaced_by, created_at
         FROM refresh_tokens WHERE token_hash = $1 FOR UPDATE`,
        [sha256(req.body.refreshToken)],
      );
      const tok = rows[0];
      if (!tok) return { error: new ApiError(401, 'refresh_invalid', 'Sesi tidak dikenal. Silakan login lagi.') };
      if (tok.revoked_at) {
        const sinceRevoke = Date.now() - new Date(tok.revoked_at).getTime();
        if (tok.replaced_by && sinceRevoke < ROTATION_GRACE_MS) {
          // Tab lain baru saja merotasi token ini. Klien sebaiknya membaca token terbaru dari penyimpanan bersama.
          return { error: new ApiError(401, 'refresh_rotated', 'Sesi baru saja diperbarui di tab lain') };
        }
        // Token lama dipakai ulang: anggap bocor, cabut seluruh keluarga sesi.
        await db.query('UPDATE refresh_tokens SET revoked_at = now() WHERE family_id = $1 AND revoked_at IS NULL', [tok.family_id]);
        return { error: new ApiError(401, 'refresh_reused', 'Sesi dicabut demi keamanan. Silakan login lagi.') };
      }
      if (new Date(tok.expires_at).getTime() <= Date.now()) {
        return { error: new ApiError(401, 'refresh_expired', 'Sesi kedaluwarsa. Silakan login lagi.') };
      }
      const ttlMs = new Date(tok.expires_at).getTime() - new Date(tok.created_at).getTime();
      const session = await issueSession(db, tok.user_id, { ttlMs, familyId: tok.family_id, userAgent: req.headers['user-agent'] });
      await db.query('UPDATE refresh_tokens SET revoked_at = now(), replaced_by = $2 WHERE id = $1', [tok.id, session.id]);
      const u = await db.query(`SELECT ${USER_COLS} FROM users WHERE id = $1`, [tok.user_id]);
      delete session.id;
      return { result: { user: publicUser(u.rows[0]), session } };
    });
    if (outcome.error) throw outcome.error;
    return outcome.result;
  });

  // ---------- Logout ----------
  app.post('/api/auth/logout', {
    schema: {
      body: {
        type: 'object',
        required: ['refreshToken'],
        additionalProperties: false,
        properties: {
          refreshToken: { type: 'string', maxLength: 200 },
          allDevices: { type: 'boolean' },
        },
      },
    },
  }, async (req, reply) => {
    const { rows } = await pool.query(
      `UPDATE refresh_tokens SET revoked_at = COALESCE(revoked_at, now())
       WHERE token_hash = $1 RETURNING user_id, family_id`,
      [sha256(req.body.refreshToken)],
    );
    if (rows[0]) {
      if (req.body.allDevices) {
        await pool.query('UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [rows[0].user_id]);
      } else {
        await pool.query('UPDATE refresh_tokens SET revoked_at = now() WHERE family_id = $1 AND revoked_at IS NULL', [rows[0].family_id]);
      }
    }
    return reply.code(204).send();
  });

  // ---------- Verifikasi email ----------
  async function consumeEmailToken(db, token, purpose) {
    const { rows } = await db.query(
      `UPDATE email_tokens SET used_at = now()
       WHERE token_hash = $1 AND purpose = $2 AND used_at IS NULL AND expires_at > now()
       RETURNING user_id`,
      [sha256(token), purpose],
    );
    return rows[0]?.user_id ?? null;
  }

  app.post('/api/auth/verify-email', {
    config: limits.login,
    schema: {
      body: {
        type: 'object',
        required: ['token'],
        additionalProperties: false,
        properties: { token: { type: 'string', minLength: 20, maxLength: 200 } },
      },
    },
  }, async (req) => withTransaction(pool, async (db) => {
    const userId = await consumeEmailToken(db, req.body.token, 'verify');
    if (!userId) throw new ApiError(400, 'token_invalid', 'Tautan konfirmasi tidak valid atau sudah kedaluwarsa');
    const { rows } = await db.query(
      `UPDATE users SET email_verified_at = COALESCE(email_verified_at, now()), updated_at = now()
       WHERE id = $1 RETURNING ${USER_COLS}`,
      [userId],
    );
    return { user: publicUser(rows[0]) };
  }));

  const emailOnlyBody = {
    type: 'object',
    required: ['email'],
    additionalProperties: false,
    properties: { email: { type: 'string', maxLength: 254 } },
  };

  // Selalu 202 supaya tidak membocorkan email mana yang terdaftar.
  app.post('/api/auth/resend-verification', { config: limits.mail, schema: { body: emailOnlyBody } }, async (req, reply) => {
    const { rows } = await pool.query(
      `SELECT ${USER_COLS} FROM users WHERE lower(email) = lower($1)`,
      [req.body.email.trim()],
    );
    if (rows[0] && !rows[0].email_verified_at) await sendVerification(rows[0]);
    return reply.code(202).send({ ok: true });
  });

  app.post('/api/auth/forgot-password', { config: limits.mail, schema: { body: emailOnlyBody } }, async (req, reply) => {
    const { rows } = await pool.query(
      `SELECT ${USER_COLS} FROM users WHERE lower(email) = lower($1)`,
      [req.body.email.trim()],
    );
    if (rows[0]) {
      const token = await createEmailToken(pool, rows[0].id, 'reset', RESET_TTL_H);
      const link = `${cfg.appUrl}/?reset=${encodeURIComponent(token)}`;
      await mail.send(resetPasswordMessage({ to: rows[0].email, username: rows[0].username, link }));
    }
    return reply.code(202).send({ ok: true });
  });

  app.post('/api/auth/reset-password', {
    config: limits.login,
    schema: {
      body: {
        type: 'object',
        required: ['token', 'password'],
        additionalProperties: false,
        properties: {
          token: { type: 'string', minLength: 20, maxLength: 200 },
          password: { type: 'string', maxLength: 128 },
        },
      },
    },
  }, async (req) => {
    // Cek kekuatan dulu tanpa memakai token, supaya password lemah tidak menghanguskan tautan.
    const weak = passwordProblem(req.body.password);
    if (weak) throw new ApiError(400, 'weak_password', weak);
    const passwordHash = await hashPassword(req.body.password);
    return withTransaction(pool, async (db) => {
      const userId = await consumeEmailToken(db, req.body.token, 'reset');
      if (!userId) throw new ApiError(400, 'token_invalid', 'Tautan reset tidak valid atau sudah kedaluwarsa');
      const { rows } = await db.query(
        `UPDATE users SET password_hash = $2, updated_at = now(),
           email_verified_at = COALESCE(email_verified_at, now())
         WHERE id = $1 RETURNING ${USER_COLS}`,
        [userId, passwordHash],
      );
      const userRow = rows[0];
      const sameAsIdentity = passwordProblem(req.body.password, userRow);
      if (sameAsIdentity) throw new ApiError(400, 'weak_password', sameAsIdentity);
      // Reset password mengeluarkan semua sesi lama.
      await db.query('UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [userId]);
      return { user: publicUser(userRow) };
    });
  });

  // ---------- Profil ----------
  app.get('/api/me', { preHandler: requireAuth }, async (req) => {
    const { rows } = await pool.query(`SELECT ${USER_COLS} FROM users WHERE id = $1`, [req.userId]);
    if (!rows[0]) throw new ApiError(401, 'token_invalid', 'Akun tidak ditemukan');
    return { user: publicUser(rows[0]) };
  });

  app.patch('/api/me', {
    preHandler: requireAuth,
    schema: {
      body: {
        type: 'object',
        additionalProperties: false,
        properties: { displayName: { type: 'string', minLength: 1, maxLength: 40 } },
      },
    },
  }, async (req) => {
    const name = req.body.displayName?.trim();
    if (name !== undefined && !name) throw new ApiError(400, 'invalid_request', 'Nama tampilan tidak boleh kosong');
    const { rows } = await pool.query(
      `UPDATE users SET display_name = COALESCE($2, display_name), updated_at = now()
       WHERE id = $1 RETURNING ${USER_COLS}`,
      [req.userId, name ?? null],
    );
    return { user: publicUser(rows[0]) };
  });

  app.post('/api/me/password', {
    preHandler: requireAuth,
    config: limits.login,
    schema: {
      body: {
        type: 'object',
        required: ['currentPassword', 'newPassword'],
        additionalProperties: false,
        properties: {
          currentPassword: { type: 'string', maxLength: 128 },
          newPassword: { type: 'string', maxLength: 128 },
        },
      },
    },
  }, async (req) => {
    const { rows } = await pool.query(`SELECT ${USER_COLS}, password_hash FROM users WHERE id = $1`, [req.userId]);
    const row = rows[0];
    if (!row || !(await verifyPassword(req.body.currentPassword, row.password_hash))) {
      throw new ApiError(401, 'invalid_credentials', 'Password saat ini salah');
    }
    const problem = passwordProblem(req.body.newPassword, row);
    if (problem) throw new ApiError(400, 'weak_password', problem);
    const passwordHash = await hashPassword(req.body.newPassword);
    await withTransaction(pool, async (db) => {
      await db.query('UPDATE users SET password_hash = $2, updated_at = now() WHERE id = $1', [req.userId, passwordHash]);
      await db.query('UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [req.userId]);
    });
    return { ok: true, message: 'Password diganti. Semua sesi lain dikeluarkan; silakan login lagi.' };
  });

  // ---------- Cloud save ----------
  app.get('/api/saves', { preHandler: requireAuth }, async (req) => {
    const { rows } = await pool.query(
      `SELECT slot, version, game_version, size_bytes, updated_at FROM saves WHERE user_id = $1 ORDER BY slot`,
      [req.userId],
    );
    return {
      saves: rows.map((r) => ({
        slot: r.slot, version: r.version, gameVersion: r.game_version, sizeBytes: r.size_bytes, updatedAt: r.updated_at,
      })),
    };
  });

  app.get('/api/saves/:slot', { preHandler: requireAuth, schema: { params: SLOT_PARAM } }, async (req) => {
    const { rows } = await pool.query(
      `SELECT slot, version, game_version, data, updated_at FROM saves WHERE user_id = $1 AND slot = $2`,
      [req.userId, req.params.slot],
    );
    if (!rows[0]) throw new ApiError(404, 'not_found', 'Belum ada save di slot ini');
    const r = rows[0];
    return { slot: r.slot, version: r.version, gameVersion: r.game_version, data: r.data, updatedAt: r.updated_at };
  });

  // Simpan atomik dengan optimistic concurrency: baseVersion harus sama dengan versi di server.
  // baseVersion 0 = buat baru (mis. migrasi save tamu ke akun).
  app.put('/api/saves/:slot', {
    preHandler: requireAuth,
    schema: {
      params: SLOT_PARAM,
      body: {
        type: 'object',
        required: ['data', 'baseVersion'],
        additionalProperties: false,
        properties: {
          data: { type: 'object' },
          baseVersion: { type: 'integer', minimum: 0 },
          gameVersion: { type: 'integer' },
        },
      },
    },
  }, async (req) => {
    const { data, baseVersion } = req.body;
    const gameVersion = req.body.gameVersion ?? (Number.isInteger(data.v) ? data.v : null);
    const json = JSON.stringify(data);
    const sizeBytes = Buffer.byteLength(json);
    if (sizeBytes > cfg.maxSaveBytes) throw new ApiError(413, 'payload_too_large', 'Save terlalu besar');
    const { userId } = req;
    const { slot } = req.params;

    return withTransaction(pool, async (db) => {
      const cur = await db.query(
        `SELECT version, game_version, data, size_bytes, updated_at FROM saves
         WHERE user_id = $1 AND slot = $2 FOR UPDATE`,
        [userId, slot],
      );
      const row = cur.rows[0];
      const conflict = (current) => new ApiError(409, 'conflict',
        'Save di server berbeda dari versi yang kamu punya', {
          current: current
            ? { version: current.version, gameVersion: current.game_version, data: current.data, updatedAt: current.updated_at }
            : null,
        });

      if (!row) {
        if (baseVersion !== 0) throw conflict(null);
        const ins = await db.query(
          `INSERT INTO saves (user_id, slot, version, game_version, data, size_bytes)
           VALUES ($1, $2, 1, $3, $4::jsonb, $5)
           ON CONFLICT (user_id, slot) DO NOTHING
           RETURNING version, updated_at`,
          [userId, slot, gameVersion, json, sizeBytes],
        );
        if (!ins.rows[0]) {
          const now = await db.query('SELECT version, game_version, data, updated_at FROM saves WHERE user_id = $1 AND slot = $2', [userId, slot]);
          throw conflict(now.rows[0]);
        }
        return { slot, version: 1, updatedAt: ins.rows[0].updated_at };
      }

      if (row.version !== baseVersion) throw conflict(row);

      await db.query(
        `INSERT INTO save_history (user_id, slot, version, game_version, data, size_bytes, saved_at)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)
         ON CONFLICT (user_id, slot, version) DO NOTHING`,
        [userId, slot, row.version, row.game_version, JSON.stringify(row.data), row.size_bytes, row.updated_at],
      );
      const upd = await db.query(
        `UPDATE saves SET version = version + 1, game_version = $3, data = $4::jsonb, size_bytes = $5, updated_at = now()
         WHERE user_id = $1 AND slot = $2 RETURNING version, updated_at`,
        [userId, slot, gameVersion, json, sizeBytes],
      );
      await db.query(
        `DELETE FROM save_history WHERE user_id = $1 AND slot = $2 AND id NOT IN (
           SELECT id FROM save_history WHERE user_id = $1 AND slot = $2 ORDER BY version DESC LIMIT $3)`,
        [userId, slot, cfg.saveHistoryKeep],
      );
      return { slot, version: upd.rows[0].version, updatedAt: upd.rows[0].updated_at };
    });
  });

  app.get('/api/saves/:slot/history', { preHandler: requireAuth, schema: { params: SLOT_PARAM } }, async (req) => {
    const { rows } = await pool.query(
      `SELECT version, game_version, size_bytes, saved_at FROM save_history
       WHERE user_id = $1 AND slot = $2 ORDER BY version DESC`,
      [req.userId, req.params.slot],
    );
    return {
      history: rows.map((r) => ({ version: r.version, gameVersion: r.game_version, sizeBytes: r.size_bytes, savedAt: r.saved_at })),
    };
  });

  app.get('/api/saves/:slot/history/:version', {
    preHandler: requireAuth,
    schema: {
      params: {
        type: 'object',
        required: ['slot', 'version'],
        properties: {
          slot: { type: 'string', pattern: '^[a-z0-9_-]{1,32}$' },
          version: { type: 'integer', minimum: 1 },
        },
      },
    },
  }, async (req) => {
    const { rows } = await pool.query(
      `SELECT version, game_version, data, saved_at FROM save_history
       WHERE user_id = $1 AND slot = $2 AND version = $3`,
      [req.userId, req.params.slot, req.params.version],
    );
    if (!rows[0]) throw new ApiError(404, 'not_found', 'Versi tidak ditemukan');
    const r = rows[0];
    return { version: r.version, gameVersion: r.game_version, data: r.data, savedAt: r.saved_at };
  });

  // ---------- Leaderboard ----------
  // PERINGKAT SEMENTARA (provisional) — spec §Cloud persistence: "Server-verify
  // competitive leaderboard OR disable/label provisional". Kekayaan dihitung
  // SERVER dari save VER 3 yang diunggah (tabel saves, slot 'main'), tetapi
  // isi save itu dikirim klien: pemain bisa mengunggah save hasil edit.
  // Jadi ini BUKAN verifikasi server; respons membawa provisional: true dan
  // UI wajib melabelinya sementara. Verifikasi sungguhan butuh ekonomi
  // server-authoritative (lihat KNOWN-ISSUES). Rumus = salinan worth()
  // legacy (game.js 96-98 == src/ts/missions.ts): kas + bisnis (inv×0,7)
  // + aset (inv×0,75) + armada (harga×0,7×kondisi/100) + persediaan − utang.
  // Save non-VER3 / kolom inti bukan angka TIDAK diranking (jujur, tidak
  // difabrikasi). Hanya username, nama perusahaan (dari save), level, worth
  // yang dibocorkan — tanpa email / user id.
  const FLEET_COST = { motor: 12e6, pickup: 35e6, truk: 120e6 };   // salinan V game.js 21-23
  const lbNum = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);

  /** Kekayaan bersih atas data save; null = tidak bisa diranking jujur. */
  function saveWorth(data) {
    if (!data || typeof data !== 'object' || data.v !== 3) return null;
    if (typeof data.cash !== 'number' || typeof data.name !== 'string' || !data.name.trim()) return null;
    const arr = (x) => (Array.isArray(x) ? x : []);
    const inv = (data.inv && typeof data.inv === 'object') ? data.inv : {};
    return lbNum(data.cash)
      + arr(data.biz).reduce((a, b) => a + lbNum(b && b.inv) * .7, 0)
      + arr(data.assets).reduce((a, x) => a + lbNum(x && x.inv) * .75, 0)
      + arr(data.fleet).reduce((a, v) => a + (FLEET_COST[v && v.type] || 0) * .7 * lbNum(v && v.cond) / 100, 0)
      + lbNum(inv.daging) * 25000 + lbNum(inv.bumbu) * 20000 + lbNum(inv.ag) * 3000
      - lbNum(data.debt);
  }

  app.get('/api/leaderboard', { preHandler: requireAuth }, async (req) => {
    const { rows } = await pool.query(
      `SELECT s.user_id, s.data, s.updated_at, u.username
         FROM saves s JOIN users u ON u.id = s.user_id
        WHERE s.slot = 'main'`,
    );
    const scored = [];
    for (const r of rows) {
      const w = saveWorth(r.data);
      if (w === null) continue;
      scored.push({
        userId: String(r.user_id),
        username: r.username,
        name: String(r.data.name).slice(0, 60),
        level: Math.max(1, Math.floor(lbNum(r.data.lvl) || 1)),
        worth: w,
        updatedAt: r.updated_at,
      });
    }
    // Urut: kekayaan menurun; seri → username naik (deterministik).
    scored.sort((a, b) => b.worth - a.worth || String(a.username).localeCompare(String(b.username)));
    const toEntry = (e, i) => ({
      rank: i + 1, name: e.name, username: e.username, level: e.level,
      worth: e.worth, updatedAt: e.updatedAt, mine: e.userId === String(req.userId),
    });
    const myIdx = scored.findIndex((e) => e.userId === String(req.userId));
    return {
      provisional: true,
      total: scored.length,
      entries: scored.slice(0, 20).map((e, i) => toEntry(e, i)),
      me: myIdx >= 0 ? toEntry(scored[myIdx], myIdx) : null,
    };
  });

  // Endpoint /api yang tidak dikenal selalu JSON 404, walau static file aktif.
  app.all('/api/*', async () => { throw new ApiError(404, 'not_found', 'Endpoint tidak ditemukan'); });

  if (cfg.staticDir) {
    await app.register(fastifyStatic, { root: path.resolve(cfg.staticDir), prefix: '/' });
  }

  return app;
}

export { ApiError, passwordProblem };
