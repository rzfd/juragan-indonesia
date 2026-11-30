import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, call, tokenFromLink, makeUser } from './helpers.js';

let ctx;
before(async () => { ctx = await setup(); });
after(async () => { await ctx.close(); });

test('health melaporkan db ok dan mode email', async () => {
  const r = await call(ctx.app, 'GET', '/api/health');
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { ok: true, db: 'ok', mailMode: 'memory', requireEmailVerification: true });
});

test('register: validasi input, syarat, dan kekuatan password', async () => {
  const base = { username: 'siti', email: 'siti@example.com', password: 'Kuat-Sekali-99', acceptTerms: true };
  const cases = [
    [{ ...base, acceptTerms: false }, 400, 'terms_required'],
    [{ ...base, password: 'pendek' }, 400, 'weak_password'],
    [{ ...base, password: 'password1' }, 400, 'weak_password'],
    [{ ...base, password: 'siti@example.com' }, 400, 'weak_password'],
    [{ ...base, username: 'ab' }, 400, 'invalid_request'],
    [{ ...base, username: 'nama spasi' }, 400, 'invalid_request'],
    [{ ...base, email: 'bukan-email' }, 400, 'invalid_request'],
  ];
  for (const [body, status, code] of cases) {
    const r = await call(ctx.app, 'POST', '/api/auth/register', { body });
    assert.equal(r.status, status, JSON.stringify(body));
    assert.equal(r.body.error, code, JSON.stringify(body));
  }
  // Field tak dikenal dibuang diam-diam (perilaku bawaan Fastify), tidak pernah ikut tersimpan.
  const extra = await call(ctx.app, 'POST', '/api/auth/register', { body: { ...base, isAdmin: true } });
  assert.equal(extra.status, 201);
  assert.equal('isAdmin' in extra.body.user, false);
});

test('register → wajib verifikasi → login ditolak sampai email dikonfirmasi', async () => {
  const body = { username: 'Andi_1', email: 'Andi@Example.com', password: 'Kuat-Sekali-99', acceptTerms: true };
  const reg = await call(ctx.app, 'POST', '/api/auth/register', { body });
  assert.equal(reg.status, 201);
  assert.equal(reg.body.needsVerification, true);
  assert.equal(reg.body.user.emailVerified, false);
  assert.equal(reg.body.session, undefined, 'tidak boleh ada sesi sebelum verifikasi');
  assert.equal(JSON.stringify(reg.body).includes('password'), false, 'hash password tidak boleh bocor');

  const blocked = await call(ctx.app, 'POST', '/api/auth/login', { body: { login: 'andi@example.com', password: body.password } });
  assert.equal(blocked.status, 403);
  assert.equal(blocked.body.error, 'email_not_verified');

  const msg = ctx.outbox.at(-1);
  assert.equal(msg.to, 'Andi@Example.com');
  assert.ok(msg.link.startsWith('https://game.example/?verify='));
  const ver = await call(ctx.app, 'POST', '/api/auth/verify-email', { body: { token: tokenFromLink(msg.link, 'verify') } });
  assert.equal(ver.status, 200);
  assert.equal(ver.body.user.emailVerified, true);

  const again = await call(ctx.app, 'POST', '/api/auth/verify-email', { body: { token: tokenFromLink(msg.link, 'verify') } });
  assert.equal(again.status, 400, 'token verifikasi sekali pakai');

  // Login dengan username maupun email, tidak peka huruf besar.
  for (const login of ['andi_1', 'ANDI@example.com']) {
    const ok = await call(ctx.app, 'POST', '/api/auth/login', { body: { login, password: body.password } });
    assert.equal(ok.status, 200, login);
    assert.ok(ok.body.session.accessToken);
    assert.ok(ok.body.session.refreshToken);
    assert.equal(ok.body.session.expiresIn, 900);
  }
});

test('register duplikat email/username → 409 dengan kode yang jelas', async () => {
  await makeUser(ctx, 'dewi');
  const dupEmail = await call(ctx.app, 'POST', '/api/auth/register', {
    body: { username: 'dewi2', email: 'DEWI@example.com', password: 'Kuat-Sekali-99', acceptTerms: true },
  });
  assert.equal(dupEmail.status, 409);
  assert.equal(dupEmail.body.error, 'email_taken');
  const dupUser = await call(ctx.app, 'POST', '/api/auth/register', {
    body: { username: 'DEWI', email: 'lain@example.com', password: 'Kuat-Sekali-99', acceptTerms: true },
  });
  assert.equal(dupUser.status, 409);
  assert.equal(dupUser.body.error, 'username_taken');
});

test('login salah: pesan sama untuk akun tak ada dan password salah', async () => {
  await makeUser(ctx, 'eko');
  const wrongPw = await call(ctx.app, 'POST', '/api/auth/login', { body: { login: 'eko', password: 'salah-salah-salah' } });
  const noUser = await call(ctx.app, 'POST', '/api/auth/login', { body: { login: 'tidakada', password: 'salah-salah-salah' } });
  assert.equal(wrongPw.status, 401);
  assert.equal(noUser.status, 401);
  assert.deepEqual(wrongPw.body, noUser.body);
});

test('password disimpan sebagai hash scrypt, bukan teks asli', async () => {
  const u = await makeUser(ctx, 'fajar');
  const { rows } = await ctx.pool.query('SELECT password_hash FROM users WHERE username = $1', ['fajar']);
  assert.match(rows[0].password_hash, /^scrypt\$32768\$8\$1\$/);
  assert.equal(rows[0].password_hash.includes(u.password), false);
});

test('/api/me butuh token valid; profil bisa diubah', async () => {
  const u = await makeUser(ctx, 'gita');
  assert.equal((await call(ctx.app, 'GET', '/api/me')).status, 401);
  assert.equal((await call(ctx.app, 'GET', '/api/me', { token: 'abc.def.ghi' })).body.error, 'token_invalid');
  const me = await call(ctx.app, 'GET', '/api/me', { token: u.session.accessToken });
  assert.equal(me.status, 200);
  assert.equal(me.body.user.username, 'gita');
  assert.equal(me.body.user.displayName, 'gita');
  const upd = await call(ctx.app, 'PATCH', '/api/me', { token: u.session.accessToken, body: { displayName: '  Juragan Gita  ' } });
  assert.equal(upd.body.user.displayName, 'Juragan Gita');
});

test('refresh: rotasi token, token lama dipakai ulang → seluruh sesi dicabut', async () => {
  const u = await makeUser(ctx, 'hadi');
  const r1 = await call(ctx.app, 'POST', '/api/auth/refresh', { body: { refreshToken: u.session.refreshToken } });
  assert.equal(r1.status, 200);
  assert.notEqual(r1.body.session.refreshToken, u.session.refreshToken);
  assert.equal(r1.body.user.username, 'hadi');

  // Dalam jendela grace: token lama dianggap "baru dirotasi tab lain", sesi tetap hidup.
  const grace = await call(ctx.app, 'POST', '/api/auth/refresh', { body: { refreshToken: u.session.refreshToken } });
  assert.equal(grace.body.error, 'refresh_rotated');
  const stillOk = await call(ctx.app, 'POST', '/api/auth/refresh', { body: { refreshToken: r1.body.session.refreshToken } });
  assert.equal(stillOk.status, 200);

  // Di luar jendela grace: pemakaian ulang = indikasi pencurian → cabut keluarga sesi.
  await ctx.pool.query(`UPDATE refresh_tokens SET revoked_at = now() - interval '1 minute' WHERE revoked_at IS NOT NULL`);
  const reuse = await call(ctx.app, 'POST', '/api/auth/refresh', { body: { refreshToken: u.session.refreshToken } });
  assert.equal(reuse.body.error, 'refresh_reused');
  const killed = await call(ctx.app, 'POST', '/api/auth/refresh', { body: { refreshToken: stillOk.body.session.refreshToken } });
  assert.equal(killed.status, 401, 'token terbaru ikut dicabut');
});

test('remember=false memberi sesi pendek; refresh mempertahankan durasinya', async () => {
  await makeUser(ctx, 'indah');
  const login = await call(ctx.app, 'POST', '/api/auth/login', { body: { login: 'indah', password: 'Rahasia-Kuat-77', remember: false } });
  const q = `SELECT extract(epoch FROM expires_at - created_at) AS s FROM refresh_tokens WHERE revoked_at IS NULL AND user_id = (SELECT id FROM users WHERE username='indah') ORDER BY created_at DESC LIMIT 1`;
  const short = Number((await ctx.pool.query(q)).rows[0].s);
  assert.ok(Math.abs(short - 12 * 3600) < 5, `sesi pendek ~12 jam, dapat ${short}`);
  await call(ctx.app, 'POST', '/api/auth/refresh', { body: { refreshToken: login.body.session.refreshToken } });
  const after = Number((await ctx.pool.query(q)).rows[0].s);
  assert.ok(Math.abs(after - 12 * 3600) < 5, 'durasi tetap 12 jam setelah rotasi');
});

test('refresh kedaluwarsa ditolak', async () => {
  const u = await makeUser(ctx, 'joko');
  await ctx.pool.query(`UPDATE refresh_tokens SET expires_at = now() - interval '1 second' WHERE user_id = (SELECT id FROM users WHERE username='joko')`);
  const r = await call(ctx.app, 'POST', '/api/auth/refresh', { body: { refreshToken: u.session.refreshToken } });
  assert.equal(r.body.error, 'refresh_expired');
});

test('logout mencabut sesi; allDevices mencabut semua perangkat', async () => {
  const a = await makeUser(ctx, 'kiki');
  const b = await call(ctx.app, 'POST', '/api/auth/login', { body: { login: 'kiki', password: a.password } });
  const out = await call(ctx.app, 'POST', '/api/auth/logout', { body: { refreshToken: a.session.refreshToken } });
  assert.equal(out.status, 204);
  assert.equal((await call(ctx.app, 'POST', '/api/auth/refresh', { body: { refreshToken: a.session.refreshToken } })).status, 401);
  // Perangkat lain masih hidup.
  const bRef = await call(ctx.app, 'POST', '/api/auth/refresh', { body: { refreshToken: b.body.session.refreshToken } });
  assert.equal(bRef.status, 200);
  await call(ctx.app, 'POST', '/api/auth/logout', { body: { refreshToken: bRef.body.session.refreshToken, allDevices: true } });
  assert.equal((await call(ctx.app, 'POST', '/api/auth/refresh', { body: { refreshToken: bRef.body.session.refreshToken } })).status, 401);
});

test('resend & forgot selalu 202 (tidak membocorkan email terdaftar)', async () => {
  const before = ctx.outbox.length;
  const r1 = await call(ctx.app, 'POST', '/api/auth/forgot-password', { body: { email: 'tidak-ada@example.com' } });
  const r2 = await call(ctx.app, 'POST', '/api/auth/resend-verification', { body: { email: 'tidak-ada@example.com' } });
  assert.equal(r1.status, 202);
  assert.equal(r2.status, 202);
  assert.equal(ctx.outbox.length, before, 'tidak ada email untuk alamat tak terdaftar');
});

test('kirim ulang verifikasi membatalkan tautan lama', async () => {
  await call(ctx.app, 'POST', '/api/auth/register', {
    body: { username: 'lina', email: 'lina@example.com', password: 'Kuat-Sekali-99', acceptTerms: true },
  });
  const first = ctx.outbox.at(-1);
  await call(ctx.app, 'POST', '/api/auth/resend-verification', { body: { email: 'lina@example.com' } });
  const second = ctx.outbox.at(-1);
  assert.notEqual(first.link, second.link);
  const old = await call(ctx.app, 'POST', '/api/auth/verify-email', { body: { token: tokenFromLink(first.link, 'verify') } });
  assert.equal(old.status, 400);
  const fresh = await call(ctx.app, 'POST', '/api/auth/verify-email', { body: { token: tokenFromLink(second.link, 'verify') } });
  assert.equal(fresh.status, 200);
});

test('reset password: tautan sekali pakai, password lama mati, semua sesi dicabut', async () => {
  const u = await makeUser(ctx, 'maya');
  await call(ctx.app, 'POST', '/api/auth/forgot-password', { body: { email: 'MAYA@example.com' } });
  const msg = ctx.outbox.at(-1);
  assert.ok(msg.link.startsWith('https://game.example/?reset='));
  const token = tokenFromLink(msg.link, 'reset');

  const weak = await call(ctx.app, 'POST', '/api/auth/reset-password', { body: { token, password: 'pendek' } });
  assert.equal(weak.body.error, 'weak_password');
  const sameAsName = await call(ctx.app, 'POST', '/api/auth/reset-password', { body: { token, password: 'maya@example.com' } });
  assert.equal(sameAsName.body.error, 'weak_password');

  const ok = await call(ctx.app, 'POST', '/api/auth/reset-password', { body: { token, password: 'Password-Baru-123' } });
  assert.equal(ok.status, 200, 'password lemah sebelumnya tidak menghanguskan tautan');
  const reuse = await call(ctx.app, 'POST', '/api/auth/reset-password', { body: { token, password: 'Password-Baru-456' } });
  assert.equal(reuse.status, 400);

  assert.equal((await call(ctx.app, 'POST', '/api/auth/login', { body: { login: 'maya', password: u.password } })).status, 401);
  assert.equal((await call(ctx.app, 'POST', '/api/auth/login', { body: { login: 'maya', password: 'Password-Baru-123' } })).status, 200);
  assert.equal((await call(ctx.app, 'POST', '/api/auth/refresh', { body: { refreshToken: u.session.refreshToken } })).status, 401);
});

test('tautan reset kedaluwarsa ditolak', async () => {
  await makeUser(ctx, 'nina');
  await call(ctx.app, 'POST', '/api/auth/forgot-password', { body: { email: 'nina@example.com' } });
  const token = tokenFromLink(ctx.outbox.at(-1).link, 'reset');
  await ctx.pool.query(`UPDATE email_tokens SET expires_at = now() - interval '1 second' WHERE purpose = 'reset'`);
  const r = await call(ctx.app, 'POST', '/api/auth/reset-password', { body: { token, password: 'Password-Baru-123' } });
  assert.equal(r.body.error, 'token_invalid');
});

test('ganti password butuh password lama dan mencabut sesi', async () => {
  const u = await makeUser(ctx, 'oki');
  const bad = await call(ctx.app, 'POST', '/api/me/password', {
    token: u.session.accessToken, body: { currentPassword: 'salah-salah', newPassword: 'Password-Baru-123' },
  });
  assert.equal(bad.status, 401);
  const ok = await call(ctx.app, 'POST', '/api/me/password', {
    token: u.session.accessToken, body: { currentPassword: u.password, newPassword: 'Password-Baru-123' },
  });
  assert.equal(ok.status, 200);
  assert.equal((await call(ctx.app, 'POST', '/api/auth/refresh', { body: { refreshToken: u.session.refreshToken } })).status, 401);
  assert.equal((await call(ctx.app, 'POST', '/api/auth/login', { body: { login: 'oki', password: 'Password-Baru-123' } })).status, 200);
});

test('endpoint /api tak dikenal → JSON 404', async () => {
  const r = await call(ctx.app, 'GET', '/api/tidak-ada');
  assert.equal(r.status, 404);
  assert.equal(r.body.error, 'not_found');
});
