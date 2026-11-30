// Helper test: database bersih per suite, app dengan mailer memori.
import { loadConfig } from '../src/config.js';
import { createPool } from '../src/db.js';
import { runMigrations } from '../src/migrate.js';
import { buildApp } from '../src/app.js';

export const TEST_DB = process.env.TEST_DATABASE_URL;

export async function setup(overrides = {}) {
  if (!TEST_DB) throw new Error('TEST_DATABASE_URL belum diatur (database KHUSUS test, isinya akan dihapus)');
  const cfg = loadConfig({
    DATABASE_URL: TEST_DB,
    JWT_SECRET: 'test-secret-test-secret-test-secret-0123456789',
    APP_URL: 'https://game.example',
    MAIL_MODE: 'memory',
    RATE_LIMIT: 'false',
    LOG_LEVEL: 'silent',
    ...overrides,
  });
  const pool = createPool(TEST_DB);
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  await runMigrations(pool, () => {});
  const app = await buildApp(cfg, { pool });
  await app.ready();
  return {
    app, pool, cfg,
    outbox: app.mailer.outbox,
    async close() { await app.close(); await pool.end(); },
  };
}

export async function call(app, method, url, { body, token } = {}) {
  const res = await app.inject({
    method, url, payload: body,
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });
  let json = null;
  try { json = res.body ? JSON.parse(res.body) : null; } catch { json = res.body; }
  return { status: res.statusCode, body: json, headers: res.headers };
}

export function tokenFromLink(link, param) {
  return new URL(link).searchParams.get(param);
}

// Daftar + verifikasi + login; mengembalikan sesi siap pakai.
export async function makeUser(ctx, username = 'budi', email = `${username}@example.com`, password = 'Rahasia-Kuat-77') {
  const reg = await call(ctx.app, 'POST', '/api/auth/register', { body: { username, email, password, acceptTerms: true } });
  if (reg.status !== 201) throw new Error('register gagal: ' + JSON.stringify(reg.body));
  const msg = ctx.outbox.filter((m) => m.to === email).at(-1);
  if (msg) {
    await call(ctx.app, 'POST', '/api/auth/verify-email', { body: { token: tokenFromLink(msg.link, 'verify') } });
  }
  const login = await call(ctx.app, 'POST', '/api/auth/login', { body: { login: email, password } });
  if (login.status !== 200) throw new Error('login gagal: ' + JSON.stringify(login.body));
  return { ...login.body, password, email, username };
}
