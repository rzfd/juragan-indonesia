// Uji integrasi: klien TypeScript game (src/ts/backend.ts) melawan server sungguhan via HTTP.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, tokenFromLink } from './helpers.js';
import { createBackend } from '../../src/ts/backend.ts';

let ctx;
let baseUrl;
before(async () => {
  ctx = await setup();
  await ctx.app.listen({ host: '127.0.0.1', port: 0 });
  baseUrl = `http://127.0.0.1:${ctx.app.server.address().port}`;
});
after(async () => { await ctx.close(); });

function memStorage() {
  let v = null;
  return { load: () => v, save: (a) => { v = a ? JSON.parse(JSON.stringify(a)) : null; }, peek: () => v };
}

test('alur lengkap klien: daftar → verifikasi → login → migrasi tamu → konflik → logout', async () => {
  const storage = memStorage();
  const api = createBackend({ baseUrl, storage });

  const reg = await api.register({ username: 'klien', email: 'klien@example.com', password: 'Kuat-Sekali-99', acceptTerms: true });
  assert.equal(reg.needsVerification, true);
  assert.equal(api.user, null, 'belum login sebelum verifikasi');

  await assert.rejects(api.login('klien', 'Kuat-Sekali-99'), (e) => e.code === 'email_not_verified');
  await api.verifyEmail(tokenFromLink(ctx.outbox.at(-1).link, 'verify'));
  const user = await api.login('klien', 'Kuat-Sekali-99');
  assert.equal(user.username, 'klien');
  assert.ok(storage.peek().session.refreshToken, 'sesi disimpan di storage');

  // Migrasi save tamu ke akun.
  assert.equal(await api.getSave(), null);
  const first = await api.putSave({ v: 3, cash: 100 }, 0);
  assert.deepEqual([first.ok, first.version], [true, 1]);

  // Perangkat lain menyimpan lebih dulu → klien ini dapat konflik sebagai nilai.
  const other = createBackend({ baseUrl, storage: memStorage() });
  await other.login('klien@example.com', 'Kuat-Sekali-99');
  assert.equal((await other.putSave({ v: 3, cash: 500 }, 1)).ok, true);
  const conflict = await api.putSave({ v: 3, cash: 120 }, 1);
  assert.equal(conflict.ok, false);
  assert.equal(conflict.current.version, 2);
  assert.deepEqual(conflict.current.data, { v: 3, cash: 500 });

  await api.logout();
  assert.equal(api.user, null);
  assert.equal(storage.peek(), null);
});

test('klien me-refresh otomatis saat access token habis, dan restore() memulihkan sesi', async () => {
  const storage = memStorage();
  let clock = Date.now();
  const api = createBackend({ baseUrl, storage, now: () => clock });
  await api.register({ username: 'refresher', email: 'refresher@example.com', password: 'Kuat-Sekali-99', acceptTerms: true });
  await api.verifyEmail(tokenFromLink(ctx.outbox.at(-1).link, 'verify'));
  await api.login('refresher', 'Kuat-Sekali-99');
  const oldRefresh = storage.peek().session.refreshToken;

  clock += 16 * 60_000; // lewati masa berlaku access token (15 menit) di jam klien
  assert.equal(await api.getSave(), null);
  assert.notEqual(storage.peek().session.refreshToken, oldRefresh, 'refresh token dirotasi');

  // Game dibuka ulang: instance baru membaca storage yang sama.
  const reopened = createBackend({ baseUrl, storage, now: () => clock });
  const restored = await reopened.restore();
  assert.equal(restored.username, 'refresher');
});

test('klien: server mati → BackendError network, bukan crash', async () => {
  const api = createBackend({ baseUrl: 'http://127.0.0.1:1', storage: memStorage() });
  await assert.rejects(api.health(), (e) => e.code === 'network' && e.status === 0);
});
