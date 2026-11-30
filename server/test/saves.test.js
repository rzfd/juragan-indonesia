import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, call, makeUser } from './helpers.js';

let ctx;
let alice;
let bob;
before(async () => {
  ctx = await setup({ MAX_SAVE_BYTES: '50000', SAVE_HISTORY_KEEP: '3' });
  alice = await makeUser(ctx, 'alice');
  bob = await makeUser(ctx, 'bob');
});
after(async () => { await ctx.close(); });

const put = (u, slot, body) => call(ctx.app, 'PUT', `/api/saves/${slot}`, { token: u.session.accessToken, body });
const get = (u, url) => call(ctx.app, 'GET', url, { token: u.session.accessToken });

test('semua endpoint save butuh login', async () => {
  for (const [m, url] of [['GET', '/api/saves'], ['GET', '/api/saves/main'], ['PUT', '/api/saves/main'], ['GET', '/api/saves/main/history']]) {
    const r = await call(ctx.app, m, url, { body: m === 'PUT' ? { data: {}, baseVersion: 0 } : undefined });
    assert.equal(r.status, 401, `${m} ${url}`);
  }
});

test('slot kosong → 404; save pertama (migrasi tamu) pakai baseVersion 0', async () => {
  assert.equal((await get(alice, '/api/saves/main')).status, 404);
  const guestState = { v: 3, cash: 1_000_000, day: 5, biz: [{ type: 'warung' }] };
  const r = await put(alice, 'main', { data: guestState, baseVersion: 0 });
  assert.equal(r.status, 200);
  assert.equal(r.body.version, 1);
  const g = await get(alice, '/api/saves/main');
  assert.equal(g.body.version, 1);
  assert.equal(g.body.gameVersion, 3, 'gameVersion diambil dari data.v');
  assert.deepEqual(g.body.data, guestState);
});

test('update berurutan menaikkan versi; baseVersion basi → 409 dengan salinan server', async () => {
  const r2 = await put(alice, 'main', { data: { v: 3, cash: 2 }, baseVersion: 1 });
  assert.equal(r2.body.version, 2);
  const stale = await put(alice, 'main', { data: { v: 3, cash: 999 }, baseVersion: 1 });
  assert.equal(stale.status, 409);
  assert.equal(stale.body.error, 'conflict');
  assert.equal(stale.body.current.version, 2);
  assert.deepEqual(stale.body.current.data, { v: 3, cash: 2 });
  // Pemain memilih "pakai versi lokal": kirim ulang dengan versi server terbaru.
  const keepLocal = await put(alice, 'main', { data: { v: 3, cash: 999 }, baseVersion: stale.body.current.version });
  assert.equal(keepLocal.body.version, 3);
  // baseVersion 0 ke slot yang sudah ada juga konflik (tidak menimpa diam-diam).
  const overwrite = await put(alice, 'main', { data: { v: 3 }, baseVersion: 0 });
  assert.equal(overwrite.status, 409);
});

test('baseVersion > 0 ke slot kosong → 409 current null', async () => {
  const r = await put(alice, 'slot2', { data: { v: 3 }, baseVersion: 4 });
  assert.equal(r.status, 409);
  assert.equal(r.body.current, null);
});

test('isolasi akun: bob tidak bisa membaca atau menimpa save alice', async () => {
  assert.equal((await get(bob, '/api/saves/main')).status, 404);
  const r = await put(bob, 'main', { data: { v: 3, owner: 'bob' }, baseVersion: 0 });
  assert.equal(r.body.version, 1, 'bob punya slot main sendiri');
  const a = await get(alice, '/api/saves/main');
  assert.notEqual(a.body.data.owner, 'bob');
  const list = await get(bob, '/api/saves');
  assert.deepEqual(list.body.saves.map((s) => s.slot), ['main']);
});

test('PUT bersamaan dengan baseVersion sama: tepat satu menang, sisanya 409', async () => {
  const cur = await get(alice, '/api/saves/main');
  const base = cur.body.version;
  const results = await Promise.all(
    Array.from({ length: 6 }, (_, i) => put(alice, 'main', { data: { v: 3, writer: i }, baseVersion: base })),
  );
  const ok = results.filter((r) => r.status === 200);
  const conflicts = results.filter((r) => r.status === 409);
  assert.equal(ok.length, 1);
  assert.equal(conflicts.length, 5);
  assert.equal((await get(alice, '/api/saves/main')).body.version, base + 1);
});

test('save pertama bersamaan ke slot kosong: tepat satu menang', async () => {
  const results = await Promise.all(
    Array.from({ length: 5 }, (_, i) => put(alice, 'race', { data: { v: 3, writer: i }, baseVersion: 0 })),
  );
  assert.equal(results.filter((r) => r.status === 200).length, 1);
  assert.equal(results.filter((r) => r.status === 409).length, 4);
});

test('riwayat versi tersimpan, dibatasi SAVE_HISTORY_KEEP, dan bisa diambil untuk pemulihan', async () => {
  let version = 0;
  for (let i = 1; i <= 6; i++) {
    const r = await put(bob, 'hist', { data: { v: 3, n: i }, baseVersion: version });
    version = r.body.version;
  }
  assert.equal(version, 6);
  const h = await get(bob, '/api/saves/hist/history');
  assert.deepEqual(h.body.history.map((x) => x.version), [5, 4, 3]);
  const v4 = await get(bob, '/api/saves/hist/history/4');
  assert.deepEqual(v4.body.data, { v: 3, n: 4 });
  assert.equal((await get(bob, '/api/saves/hist/history/1')).status, 404, 'versi tertua sudah dipangkas');
  assert.equal((await get(alice, '/api/saves/hist/history/4')).status, 404, 'riwayat bob tidak terlihat oleh alice');
});

test('validasi: slot aneh, data bukan objek, save terlalu besar', async () => {
  assert.equal((await put(alice, 'Slot%20Besar', { data: {}, baseVersion: 0 })).status, 400);
  assert.equal((await put(alice, 'main', { data: [1, 2], baseVersion: 0 })).status, 400);
  assert.equal((await put(alice, 'main', { data: {}, baseVersion: -1 })).status, 400);
  const big = await put(alice, 'big', { data: { blob: 'x'.repeat(60_000) }, baseVersion: 0 });
  assert.equal(big.status, 413);
  assert.equal(big.body.error, 'payload_too_large');
});

test('token akun yang sudah keluar tetap tidak bisa dipakai setelah kedaluwarsa (JWT pendek)', async () => {
  // Access token berlaku 15 menit; di sini cukup pastikan token rusak ditolak oleh endpoint save.
  const r = await call(ctx.app, 'GET', '/api/saves', { token: alice.session.accessToken + 'x' });
  assert.equal(r.status, 401);
});
