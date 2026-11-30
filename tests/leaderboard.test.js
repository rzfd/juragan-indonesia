// Uji fase 6 (subsistem 4) — LEADERBOARD v3 (node, masuk rantai `npm test`
// via test:leaderboard). Modul teruji: klien src/ts/backend.ts (kontrak
// GET /api/leaderboard) + modul murni src/ts/leaderboard.ts (lbView =
// padanan lbAll legacy game.js 373).
//
// DUA LAPIS verifikasi, keduanya jujur:
// 1) Mock server per kontrak docs/BACKEND.md + aturan EKSAK
//    server/src/app.js (GET /api/leaderboard: worth dihitung server dari
//    save VER 3 slot 'main' — rumus salinan worth() legacy game.js 96-98;
//    save non-VER3/kolom inti rusak TIDAK diranking; urut worth menurun,
//    seri → username naik; top 20 + `me` selalu dibawa dengan peringkat
//    sebenarnya; baris milik pemanggil ditandai `mine`).
//    Nilai mock dibuktikan = worth() modul missions.ts atas save yang sama
//    (paritas rumus, bukan klaim).
// 2) E2E server NYATA = server/test/leaderboard.test.js (PostgreSQL
//    sungguhan, aktif hanya dengan TEST_DATABASE_URL — blocker #2: jalur
//    produksi VPS pemilik tetap tidak diklaim teruji dari sini).
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };

/* ---------- bundel in-memory SATU salinan (leaderboard + backend +
 * missions terdedupe → rumus worth lintas modul identik). ---------- */
const BUNDLE = (() => {
  const b = esbuild.buildSync({
    stdin: {
      contents: "export { lbView } from './src/ts/leaderboard.ts';\n" +
        "export { createBackend, browserAuthStorage, BackendError } from './src/ts/backend.ts';\n" +
        "export { worth } from './src/ts/missions.ts';",
      loader: 'ts', resolveDir: ROOT,
    },
    bundle: true, format: 'iife', globalName: 'JLB', target: 'es2020',
    write: false, charset: 'utf8', logLevel: 'silent',
  });
  if (b.errors.length) { console.error(b.errors); process.exit(1); }
  return b.outputFiles[0].text;
})();

/* ---------- mock server: salinan aturan server/src/app.js ---------- */

/** Salinan EKSAK saveWorth + FLEET_COST + lbNum server/src/app.js
 *  (bagian Leaderboard) — sumber kebenaran mock, bukan rumus baru. */
const FLEET_COST = { motor: 12e6, pickup: 35e6, truk: 120e6 };   // salinan V game.js 21-23
const lbNum = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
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

/** GET /api/leaderboard — salinan aturan server/src/app.js. */
function leaderboardResponse(saves, username) {
  const scored = [];
  for (const [user, row] of Object.entries(saves)) {
    const w = saveWorth(row.data);
    if (w === null) continue;
    scored.push({
      userId: user, username: user,
      name: String(row.data.name).slice(0, 60),
      level: Math.max(1, Math.floor(lbNum(row.data.lvl) || 1)),
      worth: w, updatedAt: row.updatedAt,
    });
  }
  scored.sort((a, b) => b.worth - a.worth || String(a.username).localeCompare(String(b.username)));
  const toEntry = (e, i) => ({
    rank: i + 1, name: e.name, username: e.username, level: e.level,
    worth: e.worth, updatedAt: e.updatedAt, mine: e.userId === username,
  });
  const myIdx = scored.findIndex((e) => e.userId === username);
  return {
    total: scored.length,
    entries: scored.slice(0, 20).map((e, i) => toEntry(e, i)),
    me: myIdx >= 0 ? toEntry(scored[myIdx], myIdx) : null,
  };
}

function makeMock(opts = {}) {
  const calls = [];
  const users = [];          // {username,password,verified,revoked}
  const saves = {};          // username → {data, updatedAt} (slot 'main')
  let seq = 0;
  const json = (status, body, empty) => ({ status, text: async () => (empty ? '' : JSON.stringify(body || null)) });
  const dto = u => ({ id: 'u-' + u.username, username: u.username, email: u.username + '@example.com', displayName: u.username, emailVerified: true, createdAt: '2026-11-30T00:00:00Z' });
  const mock = { dead: !!opts.dead, html: !!opts.html };
  const byToken = init => {
    const tok = ((init && init.headers) || {}).Authorization || '';
    const u = users.find(v => 'a.' + v.username === tok.replace('Bearer ', ''));
    return u && !u.revoked ? u : undefined;
  };

  const fetchImpl = async (url, init) => {
    const method = (init && init.method) || 'GET';
    const body = init && init.body ? JSON.parse(init.body) : {};
    const p = String(url).replace(/^https?:\/\/[^/]+/, '');
    calls.push({ method, path: p, body, auth: ((init && init.headers) || {}).Authorization });
    if (mock.dead) throw new TypeError('fetch failed');
    if (mock.html) return { status: 200, text: async () => '<!doctype html><title>salah sambung</title>' };
    if (p === '/api/auth/register') {
      users.push({ username: body.username, password: body.password, verified: true });
      seq++;
      return json(201, { user: dto(users.at(-1)), needsVerification: false, session: { accessToken: 'a.' + body.username, refreshToken: 'r.' + body.username + '.' + seq, expiresIn: 900, tokenType: 'Bearer' } });
    }
    if (p === '/api/auth/login') {
      const u = users.find(v => v.email === body.login || v.username === body.login);
      if (!u || u.password !== body.password) return json(401, { error: 'invalid_credentials', message: 'Email/nama pengguna atau kata sandi salah.' });
      u.revoked = false;
      seq++;
      return json(200, { user: dto(u), session: { accessToken: 'a.' + u.username, refreshToken: 'r.' + u.username + '.' + seq, expiresIn: 900, tokenType: 'Bearer' } });
    }
    if (p === '/api/me' && method === 'GET') {
      const u = byToken(init);
      return u ? json(200, { user: dto(u) }) : json(401, { error: 'token_invalid', message: 'Sesi tidak valid atau kedaluwarsa' });
    }
    if (p === '/api/leaderboard') {                        // server/src/app.js (bagian Leaderboard)
      const u = byToken(init);
      if (!u) return json(401, { error: 'unauthorized', message: 'Butuh login' });
      return json(200, leaderboardResponse(saves, u.username));
    }
    if (p === '/api/auth/refresh') return json(401, { error: 'refresh_invalid', message: 'Sesi berakhir.' });
    return json(404, { error: 'not_found', message: 'Endpoint tidak ditemukan.' });
  };
  return { fetchImpl, calls, users, saves, mock };
}

/* ---------- boot di jsdom ---------- */
function boot(opts = {}) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://game.example/', runScripts: 'outside-only' });
  const win = dom.window;
  vm.runInContext(BUNDLE, dom.getInternalVMContext(), { filename: 'leaderboard-bundle.js' });
  const storage = win.JLB.browserAuthStorage();
  const api = win.JLB.createBackend({ baseUrl: 'https://api.example', storage, fetchImpl: opts.fetch });
  return { dom, win, api, storage };
}

const flush = () => new Promise(r => setImmediate(r));
const FIXTURE = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));

(async () => {
  const hangGuard = setTimeout(() => {
    console.error('TIMEOUT — suite leaderboard menggantung >60 dtk.');
    process.exit(3);
  }, 60000);

  /* ---------- B. kontrak klien (GET /api/leaderboard) ---------- */

  {
    const t = boot({ fetch: makeMock().fetchImpl });
    let caught = null;
    try { await t.api.leaderboard(); } catch (e) { caught = e; }
    check('B1 tanpa sesi → galat jujur 401 unauthorized (anti fake-auth), TANPA jaringan',
      caught instanceof t.win.JLB.BackendError && caught.status === 401 && caught.code === 'unauthorized');
  }

  const mock = makeMock();
  {
    const t = boot({ fetch: mock.fetchImpl });
    await t.api.register({ username: 'budijuragan', email: 'budi@example.com', password: 'Rahasia-Kuat-77', acceptTerms: true });
    // save akun budi = fixture VER 3 asli (progres nyata, bukan karangan).
    mock.saves['budijuragan'] = { data: { ...FIXTURE, name: 'PT Suka Maju' }, updatedAt: '2026-11-30T01:00:00Z' };
    const data = await t.api.leaderboard();
    const expectWorth = t.win.JLB.worth({ ...FIXTURE, name: 'PT Suka Maju' });
    check('B2 nilai KAMU = hitungan SERVER atas save terunggah (bukan klaim klien): worth respons ≡ worth() modul missions atas data sama',
      data.me && data.me.mine === true && data.me.username === 'budijuragan'
      && data.me.name === 'PT Suka Maju' && data.me.level === FIXTURE.lvl
      && Math.abs(data.me.worth - expectWorth) < 1e-6,
      'worth=' + (data.me && data.me.worth) + ' vs missions ' + expectWorth);
    check('B3 kontrak bentuk: total + entries (≤20, mine ditandai) + me selalu ada bila save terunggah',
      data.total === 1 && data.entries.length === 1 && data.entries[0].mine === true
      && data.me.rank === 1 && !!data.me.updatedAt);
  }

  {
    // Seeding multi-akun: pemain lain + save rusak + save versi lama.
    const mock2 = makeMock();
    const t = boot({ fetch: mock2.fetchImpl });
    await t.api.register({ username: 'budijuragan', email: 'budi@example.com', password: 'Rahasia-Kuat-77', acceptTerms: true });
    mock2.saves['budijuragan'] = { data: { ...FIXTURE, name: 'PT Suka Maju' }, updatedAt: '2026-11-30T01:00:00Z' };
    // dua pemain lain: satu di atas budi (NPC-sekelas), satu di bawah.
    mock2.saves['sariwang'] = { data: { v: 3, name: 'Sari Wangi Group', lvl: 40, cash: 3e9, debt: 0, biz: [{ inv: 1e9 }], assets: [], fleet: [], inv: {} }, updatedAt: '2026-11-29T00:00:00Z' };
    mock2.saves['tokokecil'] = { data: { v: 3, name: 'Toko Kecil', lvl: 5, cash: 5e6, debt: 0, biz: [], assets: [], fleet: [], inv: {} }, updatedAt: '2026-11-29T00:00:00Z' };
    // jujur TIDAK diranking: save versi lama + save kolom inti rusak.
    mock2.saves['maleskb'] = { data: { v: 2, name: 'Males Upgrade', cash: 99e12 }, updatedAt: '2026-11-01T00:00:00Z' };
    mock2.saves['rusak'] = { data: { v: 3, cash: 'banyak', name: 'Rusak' }, updatedAt: '2026-11-01T00:00:00Z' };
    const data = await t.api.leaderboard();
    const names = data.entries.map(e => e.username);
    check('B4 save non-VER3 / kolom inti bukan angka dilewati jujur (total 3, tanpa maleskb/rusak) + urut worth menurun',
      data.total === 3 && names.join(',') === 'sariwang,budijuragan,tokokecil'
      && data.entries[0].rank === 1 && data.entries[2].rank === 3
      && data.me.username === 'budijuragan' && data.me.rank === 2,
      'urut=' + names.join(','));
  }

  {
    // 21 pemain seri + pemanggil di luar top-20: top dibatasi 20, `me`
    // tetap dibawa dengan peringkat sebenarnya, seri → username naik.
    const mock3 = makeMock();
    const t = boot({ fetch: mock3.fetchImpl });
    await t.api.register({ username: 'zzbudi', email: 'zzbudi@example.com', password: 'Rahasia-Kuat-77', acceptTerms: true });
    for (let i = 0; i < 21; i++) {
      const u = 'pemain' + String.fromCharCode(97 + (i % 26)) + (i >= 26 ? 'x' : '');
      mock3.saves[u] = { data: { v: 3, name: 'Pemain ' + i, lvl: 9, cash: 1e9, debt: 0, biz: [], assets: [], fleet: [], inv: {} }, updatedAt: '2026-11-29T00:00:00Z' };
    }
    mock3.saves['zzbudi'] = { data: { v: 3, name: 'Budi Bawah', lvl: 3, cash: 2e3, debt: 0, biz: [], assets: [], fleet: [], inv: {} }, updatedAt: '2026-11-30T00:00:00Z' };
    const data = await t.api.leaderboard();
    const tied = data.entries.map(e => e.username);
    check('B5 top dibatasi 20 (padanan limit legacy) + total 22 + `me` di luar top tetap dibawa dengan peringkat sebenarnya (rank 22)',
      data.entries.length === 20 && data.total === 22
      && data.me.mine === true && data.me.rank === 22 && data.me.username === 'zzbudi'
      && !data.entries.some(e => e.mine),
      'me.rank=' + data.me.rank);
    check('B6 seri worth → tie-break username naik (deterministik, salinan aturan server)',
      JSON.stringify(tied) === JSON.stringify([...tied].sort((a, b) => a.localeCompare(b))));
  }

  {
    // akun TANPA save → me=null jujur (tidak difabrikasi).
    const mock4 = makeMock();
    const t = boot({ fetch: mock4.fetchImpl });
    await t.api.register({ username: 'kosongin', email: 'kosong@example.com', password: 'Rahasia-Kuat-77', acceptTerms: true });
    mock4.saves['teman'] = { data: { v: 3, name: 'Teman Bermain', lvl: 7, cash: 1e7, debt: 0, biz: [], assets: [], fleet: [], inv: {} }, updatedAt: '2026-11-29T00:00:00Z' };
    const data = await t.api.leaderboard();
    check('B7 akun tanpa save terunggah → me=null jujur + baris pemanggil tidak ada di top',
      data.me === null && data.total === 1 && data.entries.every(e => !e.mine));
  }

  {
    // galat jujur: server mati → 'network'; respons bukan JSON → kontrak.
    const mockD = makeMock();
    let t = boot({ fetch: mockD.fetchImpl });
    await t.api.register({ username: 'sarionline', email: 'sari@example.com', password: 'Rahasia-Kuat-77', acceptTerms: true });
    mockD.mock.dead = true;
    let caught = null;
    try { await t.api.leaderboard(); } catch (e) { caught = e; }
    check('B8 server tak terjangkau → BackendError network (teks jujur, bukan daftar karangan)',
      caught instanceof t.win.JLB.BackendError && caught.code === 'network'
      && /Tidak bisa terhubung ke server/.test(caught.message));

    const mockH = makeMock();
    t = boot({ fetch: mockH.fetchImpl });
    await t.api.register({ username: 'sarionline', email: 'sari@example.com', password: 'Rahasia-Kuat-77', acceptTerms: true });
    mockH.mock.html = true;
    caught = null;
    try { await t.api.leaderboard(); } catch (e) { caught = e; }
    check('B9 respons bukan JSON → galat kontrak jujur (guard raw, bukan TypeError)',
      caught instanceof t.win.JLB.BackendError && caught.code === 'invalid_response');
  }

  /* ---------- M. lbView — padanan lbAll legacy (game.js 373) ---------- */

  const rivals = [
    { n: 'Juragan Sentosa', lv: 88, w: 18.37e9 },
    { n: 'Warung Berkah', lv: 24, w: 678.9e6 },
    { n: 'Rasa Nusantara', lv: 19, w: 462.8e6 },
  ];
  const localMe = { n: 'Juragan Muda Group', lv: 31, w: 1.68e9 };

  {
    // tamu / belum termuat: NPC + KAMU lokal, urut menurun.
    const v = vm2().lbView(rivals, null, localMe);
    check('M1 tanpa data server (tamu/idle) → rows = NPC + KAMU lokal (padanan lbAll), urut menurun, label jujur lokal',
      v.rows.length === 4
      && v.rows.map(r => r.n).join(',') === 'Juragan Sentosa,Juragan Muda Group,Warung Berkah,Rasa Nusantara'
      && v.meRow.src === 'lokal' && v.meRow.kind === 'Kamu' && v.rank === 2
      && v.rows[0].kind === 'NPC' && v.rows[2].kind === 'NPC',
      'rank=' + v.rank);
  }

  {
    // data server: entri pemain + me server; baris milik pemanggil tidak
    // duplikat; KAMU memakai nilai server.
    const data = {
      total: 3,
      entries: [
        { rank: 1, name: 'Sari Wangi Group', username: 'sariwang', level: 40, worth: 3.7e9 },
        { rank: 2, name: 'PT Suka Maju', username: 'budijuragan', level: 31, worth: 1.048e9, mine: true },
        { rank: 3, name: 'Toko Kecil', username: 'tokokecil', level: 5, worth: 5e6 },
      ],
      me: { rank: 2, name: 'PT Suka Maju', username: 'budijuragan', level: 31, worth: 1.048e9, mine: true },
    };
    const v = vm2().lbView(rivals, data, localMe);
    check('M2 data server: KAMU memakai nilai SERVER (src=server) + entri mine dikecualikan dari top (tanpa duplikat)',
      v.meRow.src === 'server' && v.meRow.w === 1.048e9 && v.meRow.n === 'PT Suka Maju'
      && v.rows.filter(r => r.kind === 'Kamu').length === 1
      && v.rows.filter(r => r.n === 'PT Suka Maju').length === 1
      && v.rows.some(r => r.n === 'Sari Wangi Group' && r.kind === 'Pemain')
      && v.rows.some(r => r.n === 'Toko Kecil' && r.kind === 'Pemain'));
    check('M3 urutan gabungan legacy lbAll: NPC + pemain + KAMU diurut kekayaan menurun (NPC teratas 18,37 M menempati #1)',
      v.rows.map(r => r.w).every((w, i) => i === 0 || v.rows[i - 1].w >= w)
      && v.rows[0].n === 'Juragan Sentosa' && v.rows[1].n === 'Sari Wangi Group'
      && v.rows[2].n === 'PT Suka Maju' && v.rank === 3,
      'urut=' + v.rows.map(r => r.n).join(','));
  }

  {
    // me di luar top-20 → tetap digabung (baris 21+), peringkat = posisi.
    const entries = Array.from({ length: 20 }, (_, i) =>
      ({ rank: i + 1, name: 'Pemain ' + i, username: 'pemain' + i, level: 9, worth: 1e9 - i }));
    const data = { total: 21, entries, me: { rank: 21, name: 'Budi Bawah', username: 'zzbudi', level: 3, worth: 2e3, mine: true } };
    const v = vm2().lbView(rivals, data, localMe);
    check('M4 me di luar top-20 tetap digabung: baris pemain 20 + NPC 3 + KAMU, peringkat gabungan benar',
      v.rows.filter(r => r.kind === 'Pemain').length === 20
      && v.meRow.n === 'Budi Bawah' && v.meRow.w === 2e3
      && v.rank === v.rows.length && v.rows.length === 24);
  }

  {
    // data tanpa me (akun tanpa save) → KAMU jatuh ke lokal, jujur.
    const data = { total: 1, entries: [{ rank: 1, name: 'Teman', username: 'teman', level: 7, worth: 1e7 }], me: null };
    const v = vm2().lbView(rivals, data, localMe);
    check('M5 data server tanpa me (belum unggah) → KAMU lokal dilabel jujur, pemain lain tetap tampil',
      v.meRow.src === 'lokal' && v.meRow.w === localMe.w
      && v.rows.some(r => r.n === 'Teman' && r.kind === 'Pemain') && v.rows.length === 5);
  }

  /* ---------- E. penjaga arsitektur ---------- */

  const bundle = fs.readFileSync(path.join(__dirname, '..', 'build', 'ts-bundle.js'), 'utf8');
  check('E1 modul leaderboard/backend tidak bocor ke ts-bundle legacy',
    !/lbView|api\/leaderboard|LeaderboardData/.test(bundle));
  check('E2 entry ts-bundle tidak mengimpor modul leaderboard',
    !/leaderboard/.test(fs.readFileSync(path.join(__dirname, '..', 'src', 'ts', 'index.ts'), 'utf8')));

  clearTimeout(hangGuard);
  console.log(failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('EXC', e); process.exit(1); });

/** Realm terpisah untuk cek murni lbView (tanpa jsdom — fungsi murni). */
function vm2() {
  if (!vm2.ctx) {
    vm2.ctx = { console };
    vm.createContext(vm2.ctx);
    vm.runInContext(BUNDLE, vm2.ctx, { filename: 'leaderboard-bundle.js' });
  }
  return vm2.ctx.JLB;
}
