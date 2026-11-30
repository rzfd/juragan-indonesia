// Test leaderboard (GET /api/leaderboard) melawan PostgreSQL SUNGGUHAN.
// Spec §Cloud persistence: "Server-verify competitive leaderboard" —
// nilai dihitung server dari save VER 3 yang diunggah (bukan klaim klien),
// rumus = salinan worth() legacy (game.js 96-98). Butuh TEST_DATABASE_URL
// (database khusus test — isinya dihapus); tanpa itu suite ini gagal di
// setup, sama seperti suite server lain (jalur E2E jujur, tidak dipalsukan).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, call, makeUser } from './helpers.js';

let ctx;
let alice;   // punya save VER 3 lengkap (ranked)
let bob;     // punya save VER 3 kecil (ranked)
let carol;   // TANPA save (tidak diranking, me=null)
let dave;    // save non-VER3 (tidak diranking, jujur)

/** Salinan worth() legacy (game.js 96-98) — kalkulasi independen test. */
const FLEET_COST = { motor: 12e6, pickup: 35e6, truk: 120e6 };
const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
function worthOf(d) {
  return num(d.cash)
    + (d.biz || []).reduce((a, b) => a + num(b.inv) * .7, 0)
    + (d.assets || []).reduce((a, x) => a + num(x.inv) * .75, 0)
    + (d.fleet || []).reduce((a, v) => a + (FLEET_COST[v.type] || 0) * .7 * num(v.cond) / 100, 0)
    + num(d.inv.daging) * 25000 + num(d.inv.bumbu) * 20000 + num(d.inv.ag) * 3000
    - num(d.debt);
}

const aliceSave = {
  v: 3, name: 'PT Suka Maju', lvl: 31, cash: 658351012.92, debt: 40e6,
  biz: [{ inv: 264e6 }, { inv: 57.8e6 }], assets: [{ inv: 160e6 }],
  fleet: [{ type: 'truk', cond: 80 }, { type: 'motor', cond: 100 }],
  inv: { daging: 250, bumbu: 68.44, ag: 435 },
};

before(async () => {
  ctx = await setup();
  alice = await makeUser(ctx, 'alice');
  bob = await makeUser(ctx, 'bob');
  carol = await makeUser(ctx, 'carol');
  dave = await makeUser(ctx, 'dave');
});

after(async () => { await ctx.close(); });

test('leaderboard butuh login', async () => {
  const r = await call(ctx.app, 'GET', '/api/leaderboard');
  assert.equal(r.status, 401);
});

test('nilai dihitung server dari save yang diunggah; save non-VER3 / tanpa save tidak diranking', async () => {
  assert.equal((await call(ctx.app, 'PUT', '/api/saves/main', {
    token: alice.session.accessToken, body: { data: aliceSave, baseVersion: 0 },
  })).status, 200);
  const bobSave = { v: 3, name: 'Warung Bob', lvl: 12, cash: 25e6, debt: 0, biz: [], assets: [], fleet: [], inv: {} };
  assert.equal((await call(ctx.app, 'PUT', '/api/saves/main', {
    token: bob.session.accessToken, body: { data: bobSave, baseVersion: 0 },
  })).status, 200);
  // dave mengunggah save versi lama (v 2) — jujur tidak diranking.
  assert.equal((await call(ctx.app, 'PUT', '/api/saves/main', {
    token: dave.session.accessToken, body: { data: { v: 2, name: 'Dave Lama', cash: 999e9 }, baseVersion: 0 },
  })).status, 200);

  const r = await call(ctx.app, 'GET', '/api/leaderboard', { token: alice.session.accessToken });
  assert.equal(r.status, 200);
  assert.equal(r.body.total, 2, 'hanya alice + bob yang diranking (carol tanpa save, dave non-VER3)');
  assert.equal(r.body.entries.length, 2);
  const me = r.body.entries.find((e) => e.mine);
  assert.ok(me, 'baris alice ditandai mine');
  assert.equal(me.username, 'alice');
  assert.equal(me.name, 'PT Suka Maju');
  assert.equal(me.level, 31);
  assert.ok(Math.abs(me.worth - worthOf(aliceSave)) < 1e-6, `worth server = worth legacy (${me.worth} vs ${worthOf(aliceSave)})`);
  assert.equal(me.rank, 1, 'alice teratas');
  assert.ok(me.updatedAt, 'updatedAt dibawa');
  assert.ok(r.body.me && r.body.me.mine && r.body.me.rank === 1);
  // tidak membocorkan email / id.
  for (const e of r.body.entries) {
    assert.equal(e.email, undefined);
    assert.equal(e.userId, undefined);
  }
});

test('peringkat di luar 20 teratas tetap dibawa di `me`; urut menurun + seri deterministik', async () => {
  const users = [];
  for (let i = 0; i < 21; i++) {
    const u = await makeUser(ctx, 'pemain' + i);
    // Worth seri semua (cash sama) → tie-break username naik, deterministik.
    assert.equal((await call(ctx.app, 'PUT', '/api/saves/main', {
      token: u.session.accessToken,
      body: { data: { v: 3, name: 'Pemain ' + i, lvl: 2 + i, cash: 1e9, debt: 0, biz: [], assets: [], fleet: [], inv: {} }, baseVersion: 0 },
    })).status, 200);
    users.push(u);
  }
  // satu pemain kecil di luar 20 teratas (cash terendah).
  const outsider = await makeUser(ctx, 'zora');
  assert.equal((await call(ctx.app, 'PUT', '/api/saves/main', {
    token: outsider.session.accessToken,
    body: { data: { v: 3, name: 'Zora Kecil', lvl: 3, cash: 1e3, debt: 0, biz: [], assets: [], fleet: [], inv: {} }, baseVersion: 0 },
  })).status, 200);

  const r = await call(ctx.app, 'GET', '/api/leaderboard', { token: outsider.session.accessToken });
  assert.equal(r.body.entries.length, 20, 'top dibatasi 20 (padanan limit legacy)');
  assert.equal(r.body.total, 24, '2 awal + 21 pemain + zora');
  for (let i = 1; i < r.body.entries.length; i++) {
    assert.ok(r.body.entries[i - 1].worth >= r.body.entries[i].worth, 'urut menurun');
  }
  // 21 pemain seri Rp 1 M: urutan tie-break = username naik (pemain0..pemain20).
  const tied = r.body.entries.filter((e) => e.worth === 1e9).map((e) => e.username);
  assert.deepEqual(tied, [...tied].sort((a, b) => a.localeCompare(b)), 'seri → username naik deterministik');
  // zora di luar top → me tetap dibawa dengan peringkat sebenarnya.
  assert.equal(r.body.me.mine, true);
  assert.equal(r.body.me.name, 'Zora Kecil');
  assert.equal(r.body.me.rank, 24);
  assert.ok(!r.body.entries.some((e) => e.mine), 'baris milik pemanggil tidak duplikat di top');
});

test('akun tanpa save → me=null jujur (tidak diranking, tanpa fabrikasi)', async () => {
  const r = await call(ctx.app, 'GET', '/api/leaderboard', { token: carol.session.accessToken });
  assert.equal(r.status, 200);
  assert.equal(r.body.me, null);
  assert.equal(r.body.total, 24);
  assert.ok(!r.body.entries.some((e) => e.mine));
});

test('save rusak (kolom inti bukan angka / tanpa nama) dilewati jujur', async () => {
  const eve = await makeUser(ctx, 'eve');
  // v=3 tapi cash string + tanpa name → tidak bisa diranking jujur.
  assert.equal((await call(ctx.app, 'PUT', '/api/saves/main', {
    token: eve.session.accessToken,
    body: { data: { v: 3, cash: 'banyak', lvl: 9, biz: [], assets: [], fleet: [], inv: {} }, baseVersion: 0 },
  })).status, 200);
  const before = (await call(ctx.app, 'GET', '/api/leaderboard', { token: alice.session.accessToken })).body.total;
  const r = await call(ctx.app, 'GET', '/api/leaderboard', { token: eve.session.accessToken });
  assert.equal(r.body.me, null, 'save eve tidak diranking');
  assert.equal(r.body.total, before, 'total tidak berubah');
});
