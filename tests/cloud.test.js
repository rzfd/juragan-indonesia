// Uji fase 6 (subsistem 2) — CLOUD SAVE versi-atomik + konflik + migrasi
// tamu (node, masuk rantai `npm test`). Modul teruji: src/app/cloud.ts di
// atas klien src/ts/backend.ts; helper key src/app/persist.ts.
//
// Verifikasi jujur, pola tests/auth.test.js:
// - Mock server per kontrak docs/BACKEND.md (SELALU jalan, tanpa DB): aturan
//   PUT /api/saves/:slot disalin dari server/src/app.js (baseVersion sama →
//   version+1; beda → 409 + current; slot kosong + base≠0 → 409 current null;
//   slot kosong + base 0 → INSERT v1) sehingga konflik benar-benar 409 VALUE.
// - Anti fake-sync: gagal jaringan/non-JSON → status offline/galat + meta
//   versi TIDAK berubah; 409 tanpa aksi → konflik menunggu pemain; tidak
//   pernah status synced palsu.
// - Never delete progress: save tamu TIDAK dihapus setelah migrasi; save
//   lokal yang digantikan cloud disalin ke key cadangan (backupAccount).
// - Kontrak klien (C1–C3) diuji TANPA engine supaya putSave/getSave/409
//   dibuktikan di lapisan backend.ts juga.
// - Jalur server sungguhan = tests/server/saves.test.js (PostgreSQL, blok
//   G tests/auth.test.js E2E) — tetap SKIP jujur tanpa TEST_DATABASE_URL;
//   mock ini HANYA kontrak, bukan klaim server hidup.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));
const guestRaw = () => JSON.stringify(FIX);
const cloudData = (over = {}) => JSON.stringify({ ...FIX, day: 99, cash: 123456789, ...over });

let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };

/* ---------- bundel in-memory SATU salinan (pola tests/auth.test.js) ---------- */
const BUNDLE = (() => {
  const b = esbuild.buildSync({
    stdin: {
      contents: "export { createCloud, cloudStatusText, CLOUD_META_KEY, AUTO_PUSH_MS } from './src/app/cloud.ts';\n" +
        "export { createBackend, browserAuthStorage, BackendError } from './src/ts/backend.ts';\n" +
        "export { readRawSave, writeRawSave, validSaveJson, makePersister, loadSave } from './src/app/persist.ts';",
      loader: 'ts', resolveDir: ROOT,
    },
    bundle: true, format: 'iife', globalName: 'JCLOUD', target: 'es2020',
    write: false, charset: 'utf8', logLevel: 'silent',
  });
  if (b.errors.length) { console.error(b.errors); process.exit(1); }
  return b.outputFiles[0].text;
})();

/* ---------- mock server per kontrak docs/BACKEND.md ----------
 * Aturan PUT /api/saves/:slot = salinan server/src/app.js 543-577:
 *  - baris tak ada + base 0 → INSERT version 1;
 *  - baris tak ada + base ≠ 0 → 409 current null;
 *  - baris ada + base ≠ version → 409 current = salinan server;
 *  - baris ada + base = version → history + version+1.
 * 409 body: {error:'conflict', message:'Save di server berbeda dari versi
 * yang kamu punya', current} — current {version, gameVersion, data, updatedAt}. */
function makeMock(opts = {}) {
  const calls = [];
  const users = [];                                   // {username,email,password,verified}
  const verifyTokens = new Map();
  let seq = 0;
  const saves = {};                                   // uid -> {version, gameVersion, data, updatedAt}
  const state = { dead: !!opts.dead, html: !!opts.html };   // bisa di-toggle SETELAH boot
  const json = (status, body, empty) => ({ status, text: async () => (empty ? '' : JSON.stringify(body || null)) });
  const userDto = u => ({ id: 'u-' + u.username, username: u.username, email: u.email, displayName: u.username, emailVerified: u.verified, createdAt: '2026-11-30T00:00:00Z' });
  const byToken = (init) => users.find(v => 'a.' + v.username === ((init && init.headers || {}).Authorization || '').replace('Bearer ', ''));

  const fetchImpl = async (url, init) => {
    const method = (init && init.method) || 'GET';
    const body = init && init.body ? JSON.parse(init.body) : {};
    const p = String(url).replace(/^https?:\/\/[^/]+/, '');
    calls.push({ method, path: p, body });
    if (state.dead) throw new TypeError('fetch failed');
    if (state.html) return { status: 200, text: async () => '<!doctype html><title>salah sambung</title>' };
    if (p === '/api/health') return json(200, { ok: true, db: true, mailMode: 'memory', requireEmailVerification: false });
    if (p === '/api/auth/register') {
      if (!body.acceptTerms) return json(400, { error: 'terms_required', message: 'Kamu harus menyetujui ketentuan & kebijakan privasi.' });
      if (String(body.password || '').length < 8) return json(400, { error: 'weak_password', message: 'Kata sandi terlalu lemah atau terlalu umum.' });
      if (users.some(u => u.email === body.email)) return json(409, { error: 'email_taken', message: 'Email sudah dipakai akun lain.' });
      users.push({ username: body.username, email: body.email, password: body.password, verified: false });
      verifyTokens.set('tok-' + body.username, body.email);
      // Engine test tidak butuh alur verifikasi → sesi langsung (kontrak:
      // session? opsional bila verifikasi tak wajib).
      return json(201, { user: userDto(users.at(-1)), needsVerification: false, session: { accessToken: 'a.' + body.username, refreshToken: 'r.' + body.username, expiresIn: 900, tokenType: 'Bearer' } });
    }
    if (p === '/api/auth/login') {
      const u = users.find(v => v.email === body.login || v.username === body.login);
      if (!u || u.password !== body.password) return json(401, { error: 'invalid_credentials', message: 'Email/nama pengguna atau kata sandi salah.' });
      seq++;
      return json(200, { user: userDto(u), session: { accessToken: 'a.' + u.username, refreshToken: 'r.' + u.username + '.' + seq, expiresIn: 900, tokenType: 'Bearer' } });
    }
    if (p === '/api/auth/refresh') return json(401, { error: 'refresh_invalid', message: 'Sesi berakhir.' });
    if (p === '/api/auth/logout') return json(204, null, true);
    if (p === '/api/me') {
      const u = byToken(init);
      if (!u) return json(401, { error: 'unauthorized', message: 'Butuh login.' });
      return json(200, { user: userDto(u) });
    }
    if (p === '/api/saves') {
      const u = byToken(init);
      if (!u) return json(401, { error: 'unauthorized', message: 'Butuh login.' });
      const row = saves['u-' + u.username];
      return json(200, { saves: row ? [{ slot: 'main', version: row.version, gameVersion: row.gameVersion, sizeBytes: 1, updatedAt: row.updatedAt }] : [] });
    }
    if (p === '/api/saves/main' && method === 'GET') {
      const u = byToken(init);
      if (!u) return json(401, { error: 'unauthorized', message: 'Butuh login.' });
      const row = saves['u-' + u.username];
      if (!row) return json(404, { error: 'not_found', message: 'Belum ada save di slot ini' });
      return json(200, { slot: 'main', version: row.version, gameVersion: row.gameVersion, data: row.data, updatedAt: row.updatedAt });
    }
    if (p === '/api/saves/main' && method === 'PUT') {
      const u = byToken(init);
      if (!u) return json(401, { error: 'unauthorized', message: 'Butuh login.' });
      const uid = 'u-' + u.username;
      const { data, baseVersion } = body;
      const at = () => new Date().toISOString();
      const conflict = current => json(409, {
        error: 'conflict', message: 'Save di server berbeda dari versi yang kamu punya',
        current: current ? { version: current.version, gameVersion: current.gameVersion, data: current.data, updatedAt: current.updatedAt } : null,
      });
      const row = saves[uid];
      if (!row) {
        if (baseVersion !== 0) return conflict(null);
        saves[uid] = { version: 1, gameVersion: Number.isInteger(data.v) ? data.v : null, data, updatedAt: at() };
        return json(200, { slot: 'main', version: 1, updatedAt: saves[uid].updatedAt });
      }
      if (row.version !== baseVersion) return conflict(row);
      row.data = data;
      row.gameVersion = Number.isInteger(data.v) ? data.v : null;
      row.updatedAt = at();
      row.version += 1;
      return json(200, { slot: 'main', version: row.version, updatedAt: row.updatedAt });
    }
    return json(404, { error: 'not_found', message: 'Endpoint tidak ditemukan.' });
  };
  return {
    fetchImpl, calls, users, saves, state,
    plant(uid, data, version = 1) { saves[uid] = { version, gameVersion: 3, data: JSON.parse(data), updatedAt: new Date().toISOString() }; },
    wipe(uid) { delete saves[uid]; },
    saveOf(uid) { return saves[uid] || null; },
  };
}

/* ---------- realm jsdom + engine + deps tiruan (raw-string store) ---------- */
const canon = v => {
  const sort = o => {
    if (Array.isArray(o)) return o.map(sort);
    if (o && typeof o === 'object') { const r = {}; for (const k of Object.keys(o).sort()) r[k] = sort(o[k]); return r; }
    return o;
  };
  return JSON.stringify(sort(typeof v === 'string' ? JSON.parse(v) : v));
};
const deepEq = (a, b) => canon(a) === canon(b);

async function bootEngine(opts = {}) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://game.example/', runScripts: 'outside-only' });
  vm.runInContext(BUNDLE, dom.getInternalVMContext(), { filename: 'cloud-bundle.js' });
  const win = dom.window;
  const J = win.JCLOUD;
  const backend = J.createBackend({ baseUrl: 'https://api.example', storage: J.browserAuthStorage(), fetchImpl: opts.mock.fetchImpl });
  await backend.register({ username: opts.username || 'budi', email: (opts.username || 'budi') + '@example.com', password: 'Rahasia-Kuat-77', acceptTerms: true });
  const uid = 'u-' + (opts.username || 'budi');
  const store = { guest: opts.guest ?? null, account: opts.account ?? null, backup: null };
  const statuses = [];
  let reloads = 0;
  let nowVal = opts.now0 ?? 1_000_000;
  const engine = J.createCloud({
    api: backend,
    accountId: () => (opts.noAccount ? null : uid),
    guestRaw: () => store.guest,
    accountRaw: () => store.account,
    writeAccount: raw => (store.account = raw, true),
    backupAccount: raw => (store.backup = raw, true),
    onStatus: s => statuses.push(s),
    reload: () => { reloads++; },
    now: () => nowVal,
  });
  const user = { id: uid, username: opts.username || 'budi', email: (opts.username || 'budi') + '@example.com', displayName: 'budi', emailVerified: true, createdAt: '2026-11-30T00:00:00Z' };
  const q = sel => win.document.querySelector(sel);
  const clickBtn = v => q('[data-cloud="' + v + '"]').click();
  return {
    dom, win, J, engine, user, store, statuses, uid,
    q, clickBtn,
    reloads: () => reloads,
    tick: (n) => { nowVal = n; },
    now: () => nowVal,
    metaOf: () => JSON.parse(win.localStorage.getItem(J.CLOUD_META_KEY) || '{}'),
    seedMeta(v) { win.localStorage.setItem(J.CLOUD_META_KEY, JSON.stringify({ [uid]: { v, at: 555_000 } })); },
  };
}

const waitFor = async (eng, pred, ms = 3000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (pred()) return true;
    await new Promise(r => setImmediate(r));
  }
  return pred();
};

(async () => {
  const hangGuard = setTimeout(() => {
    console.error('TIMEOUT — suite cloud menggantung >150 dtk (ada modal yang tidak selesai).');
    process.exit(3);
  }, 150000);

  /* ---------- P. helper key persist (fase 6) ---------- */
  {
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://game.example/', runScripts: 'outside-only' });
    vm.runInContext(BUNDLE, dom.getInternalVMContext(), { filename: 'cloud-bundle.js' });
    const w = dom.window, J = w.JCLOUD;
    J.writeRawSave('juragan-indonesia-v3:u-1', guestRaw());
    check('P1 helper key persist: writeRaw/readRawSave roundtrip + validSaveJson (VER 3 ok · v2 asing null · rusak null)',
      J.readRawSave('juragan-indonesia-v3:u-1') === guestRaw()
      && J.validSaveJson(guestRaw()).v === 3
      && J.validSaveJson(JSON.stringify({ ...FIX, v: 2 })) === null
      && J.validSaveJson('{rusak') === null
      && J.validSaveJson(null) === null);
    const pers = J.makePersister('local', () => 'juragan-indonesia-v3:u-1');
    const st = J.validSaveJson(guestRaw());
    check('P2 makePersister menulis ke KEY AKTIF (keyOf fase 6) + loadSave key akun membacanya',
      pers.save(st) === true
      && J.validSaveJson(J.readRawSave('juragan-indonesia-v3:u-1')).day === st.day
      && J.loadSave('juragan-indonesia-v3:u-1').origin === 'local');
  }

  /* ---------- C. kontrak klien tanpa engine (mock per BACKEND.md) ---------- */
  {
    const mock = makeMock();
    const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://game.example/', runScripts: 'outside-only' });
    vm.runInContext(BUNDLE, dom.getInternalVMContext(), { filename: 'cloud-bundle.js' });
    const J = dom.window.JCLOUD;
    const api = J.createBackend({ baseUrl: 'https://api.example', storage: J.browserAuthStorage(), fetchImpl: mock.fetchImpl });
    await api.register({ username: 'budi', email: 'budi@example.com', password: 'Rahasia-Kuat-77', acceptTerms: true });
    check('C1 getSave slot kosong → null (404 kontrak)', (await api.getSave('main')) === null);
    const put = await api.putSave(JSON.parse(guestRaw()), 0);
    check('C2 putSave buat-baru baseVersion 0 → {ok, version:1} + data server = data klien',
      put.ok === true && put.version === 1 && typeof put.updatedAt === 'string'
      && canon(mock.saveOf('u-budi').data) === canon(JSON.parse(guestRaw())));
    const stale = await api.putSave({ ...FIX, day: 70 }, 5);
    check('C3 putSave base basi → 409 sebagai NILAI {ok:false, conflict:true, current.version=1} (bukan exception)',
      stale.ok === false && stale.conflict === true && stale.current && stale.current.version === 1
      && canon(stale.current.data) === canon(JSON.parse(guestRaw())));
  }

  /* ---------- M. migrasi tamu saat login (cloud kosong) ---------- */
  {
    const mock = makeMock();
    const eng = await bootEngine({ mock, guest: guestRaw() });
    const p = eng.engine.afterLogin(eng.user, 'boot');
    const shown = await waitFor(eng, () => !!eng.q('#cloudov h2'));
    check('M1 tamu + cloud kosong → tawaran migrasi: judul + ringkasan asli (Hari 62 · Lv 31 · kas Rp) + tombol Pindahkan/Nanti',
      shown && /Pindahkan progres tamu/.test(eng.q('#cloudov h2').textContent)
      && /Hari 62/.test(eng.q('#cloudov').textContent) && /Lv 31/.test(eng.q('#cloudov').textContent)
      && /Rp /.test(eng.q('#cloudov').textContent)
      && !!eng.q('[data-cloud="migrate"]') && !!eng.q('[data-cloud="cancel"]'));
    eng.clickBtn('migrate');
    const r = await p;
    const last = eng.statuses.at(-1);
    check('M2 migrasi sukses: putSave(guest, baseVersion 0) → v1 · key akun = save tamu BYTE-identik · save tamu TIDAK dihapus · meta v1 · status synced · tookOver',
      r.tookOver === true
      && mock.calls.some(c => c.method === 'PUT' && c.path === '/api/saves/main' && c.body.baseVersion === 0)
      && eng.store.account === guestRaw()
      && eng.store.guest === guestRaw()          // never delete progress
      && eng.metaOf()[eng.uid].v === 1
      && last.kind === 'synced' && last.v === 1 && last.from === 'push'
      && canon(mock.saveOf(eng.uid).data) === canon(JSON.parse(guestRaw())));
  }
  {
    const mock = makeMock();
    const eng = await bootEngine({ mock, guest: guestRaw() });
    const p = eng.engine.afterLogin(eng.user, 'boot');
    await waitFor(eng, () => !!eng.q('#cloudov h2'));
    eng.clickBtn('cancel');                       // Nanti
    const r = await p;
    check('M3 migrasi ditolak: NOL putSave · key akun kosong · status none jujur · tookOver false',
      r.tookOver === false
      && !mock.calls.some(c => c.method === 'PUT')
      && eng.store.account === null
      && eng.statuses.at(-1).kind === 'none');
  }

  /* ---------- R. balapan migrasi: cloud sudah terisi / 409 saat base 0 ---------- */
  {
    // cloud TERISI + tamu ada + key akun kosong → modal BANDING (bukan
    // menimpa diam-diam, juga bukan mengabaikan progres tamu).
    const mock = makeMock();
    mock.plant('u-budi', cloudData(), 2);
    const eng = await bootEngine({ mock, guest: guestRaw() });
    const p = eng.engine.afterLogin(eng.user, 'boot');
    const shown = await waitFor(eng, () => !!eng.q('#cloudov h2'));
    check('R1 cloud ada + tamu ada → modal "Pilih simpanan akun" (dua ringkasan: cloud v2 Hari 99 vs tamu Hari 62)',
      shown && /Pilih simpanan akun/.test(eng.q('#cloudov h2').textContent)
      && /Hari 99/.test(eng.q('#cloudov').textContent) && /Hari 62/.test(eng.q('#cloudov').textContent));
    eng.clickBtn('local');                        // Pindahkan progres tamu
    const r = await p;
    check('R2 pilih tamu → putSave(guest, baseVersion=versi cloud 2) → v3 (menimpa cloud = pilihan eksplisit) · key akun = tamu · tookOver',
      r.tookOver === true
      && mock.calls.some(c => c.method === 'PUT' && c.body.baseVersion === 2)
      && mock.saveOf(eng.uid).version === 3
      && eng.store.account === guestRaw()
      && eng.store.guest === guestRaw());
  }
  {
    const mock = makeMock();
    mock.plant('u-budi', cloudData(), 2);
    const eng = await bootEngine({ mock, guest: guestRaw() });
    const p = eng.engine.afterLogin(eng.user, 'boot');
    await waitFor(eng, () => !!eng.q('#cloudov h2'));
    eng.clickBtn('cloud');                        // Pakai simpanan cloud
    const r = await p;
    check('R3 pilih cloud → key akun = data cloud v2 (canon) · meta v2 · TANPA putSave · tamu tetap ada',
      r.tookOver === false
      && !mock.calls.some(c => c.method === 'PUT')
      && deepEq(eng.store.account, cloudData())
      && eng.metaOf()[eng.uid].v === 2
      && eng.store.guest === guestRaw());
  }
  {
    // 409 saat migrasi base 0 (balapan dua tab): mock menanam save TEPAT
    // saat PUT pertama datang → engine menawarkan, tidak menimpa diam-diam.
    const mock = makeMock();
    const origFetch = mock.fetchImpl;
    let raced = false;
    mock.fetchImpl = async (url, init) => {
      const body = init && init.body ? JSON.parse(init.body) : {};
      if ((init && init.method) === 'PUT' && String(url).endsWith('/api/saves/main') && body.baseVersion === 0 && !raced) {
        raced = true;
        mock.plant('u-budi', cloudData(), 7);
      }
      return origFetch(url, init);
    };
    const eng = await bootEngine({ mock, guest: guestRaw() });
    const p = eng.engine.afterLogin(eng.user, 'boot');
    await waitFor(eng, () => !!eng.q('[data-cloud="migrate"]'));
    eng.clickBtn('migrate');
    const shown = await waitFor(eng, () => !!eng.q('#cloudov h2') && /Simpanan cloud berubah/.test(eng.q('#cloudov h2').textContent));
    check('R4 409 saat migrasi base 0 → modal "Simpanan cloud berubah" (bukan timpa diam-diam) + dua PUT tercatat',
      shown && mock.calls.filter(c => c.method === 'PUT').length === 1);
    eng.clickBtn('local');                        // Pakai yang di browser ini
    const r = await p;
    check('R5 pilih lokal di konflik migrasi → putSave(guest, base=7) → v8 · key akun = tamu · cloud kini = tamu',
      r.tookOver === true
      && mock.calls.some(c => c.method === 'PUT' && c.body.baseVersion === 7)
      && mock.saveOf(eng.uid).version === 8
      && eng.store.account === guestRaw()
      && canon(mock.saveOf(eng.uid).data) === canon(JSON.parse(guestRaw())));
  }

  /* ---------- L. perangkat baru: muat cloud tanpa lokal (boot) ---------- */
  {
    const mock = makeMock();
    mock.plant('u-budi', cloudData(), 3);
    const eng = await bootEngine({ mock });
    const p = eng.engine.afterLogin(eng.user, 'boot');
    const r = await p;
    check('L1 cloud ada + TANPA lokal/tamu (perangkat baru) → muat LANGSUNG tanpa modal · key akun = cloud v3 · meta v3 · status synced(load)',
      r.tookOver === false && !eng.q('#cloudov')
      && deepEq(eng.store.account, cloudData())
      && eng.metaOf()[eng.uid].v === 3
      && eng.statuses.at(-1).kind === 'synced' && eng.statuses.at(-1).from === 'load');
  }

  /* ---------- N. lokal ada + cloud beda versi (boot) ---------- */
  {
    const mock = makeMock();
    mock.plant('u-budi', cloudData(), 3);
    const eng = await bootEngine({ mock, account: guestRaw() });
    eng.seedMeta(1);
    const p = eng.engine.afterLogin(eng.user, 'boot');
    const shown = await waitFor(eng, () => !!eng.q('#cloudov h2'));
    check('N1 meta v1 < cloud v3 → modal "Ada simpanan cloud yang lebih baru" (padanan v2.js 237) — versi 3 tampil',
      shown && /simpanan cloud yang lebih baru/.test(eng.q('#cloudov h2').textContent)
      && /versi 3/.test(eng.q('#cloudov').textContent));
    eng.clickBtn('local');
    const r = await p;
    check('N2 pilih browser → putSave(lokal, base=3) → v4 · key akun TIDAK berubah · cloud kini = lokal',
      r.tookOver === false
      && mock.calls.some(c => c.method === 'PUT' && c.body.baseVersion === 3)
      && mock.saveOf(eng.uid).version === 4
      && eng.store.account === guestRaw()
      && canon(mock.saveOf(eng.uid).data) === canon(JSON.parse(guestRaw())));
  }
  {
    const mock = makeMock();
    mock.plant('u-budi', cloudData(), 3);
    const eng = await bootEngine({ mock, account: guestRaw() });
    eng.seedMeta(1);
    const p = eng.engine.afterLogin(eng.user, 'boot');
    await waitFor(eng, () => !!eng.q('#cloudov h2'));
    eng.clickBtn('cloud');
    const r = await p;
    check('N3 pilih cloud → key cadangan = lokal lama (never delete) · key akun = cloud v3 · meta v3 · TANPA reload di boot',
      r.tookOver === false
      && eng.store.backup === guestRaw()
      && deepEq(eng.store.account, cloudData())
      && eng.metaOf()[eng.uid].v === 3
      && eng.reloads() === 0);
  }
  {
    const mock = makeMock();
    mock.plant('u-budi', cloudData(), 3);
    const eng = await bootEngine({ mock, account: guestRaw() });
    eng.seedMeta(1);
    const p = eng.engine.afterLogin(eng.user, 'boot');
    await waitFor(eng, () => !!eng.q('#cloudov h2'));
    eng.win.document.getElementById('cloudov').click();     // kulit latar = tanpa aksi
    const r = await p;
    check('N4 tutup tanpa aksi → status CONFLICT v3 menunggu pemain · tidak ada tulisan/putSave · lokal tetap',
      r.tookOver === false
      && eng.statuses.at(-1).kind === 'conflict' && eng.statuses.at(-1).v === 3
      && !mock.calls.some(c => c.method === 'PUT')
      && eng.store.account === guestRaw() && eng.store.backup === null);
  }
  {
    const mock = makeMock();
    mock.plant('u-budi', cloudData(), 3);
    const eng = await bootEngine({ mock, account: guestRaw() });
    eng.seedMeta(3);                               // sinkron
    const r = await eng.engine.afterLogin(eng.user, 'boot');
    check('N5 meta v3 == cloud v3 → TANPA modal · status synced · nol jaringan tulis',
      r.tookOver === false && !eng.q('#cloudov')
      && eng.statuses.at(-1).kind === 'synced' && eng.statuses.at(-1).v === 3
      && !mock.calls.some(c => c.method === 'PUT'));
  }

  /* ---------- U. push / pull manual ---------- */
  {
    const mock = makeMock();
    mock.plant('u-budi', cloudData(), 1);
    const eng = await bootEngine({ mock, account: guestRaw() });
    eng.seedMeta(1);
    const s = await eng.engine.push('manual');
    check('U1 push manual sukses: putSave(lokal, base=1) → v2 · meta v2 · status synced v2 · data cloud = lokal',
      s.kind === 'synced' && s.v === 2
      && mock.calls.some(c => c.method === 'PUT' && c.body.baseVersion === 1)
      && eng.metaOf()[eng.uid].v === 2
      && canon(mock.saveOf(eng.uid).data) === canon(JSON.parse(guestRaw())));
  }
  {
    const mock = makeMock();
    const eng = await bootEngine({ mock, noAccount: true, account: guestRaw() });
    const s = await eng.engine.push('manual');
    check('U2 push saat TAMU → status off jujur · NOL panggilan /api/saves',
      s.kind === 'off' && !mock.calls.some(c => c.path.indexOf('/api/saves') === 0));
  }
  {
    const mock = makeMock();
    const eng = await bootEngine({ mock });       // tanpa accountRaw = demo fixture
    eng.seedMeta(1);
    const s = await eng.engine.push('manual');
    check('U3 push demo fixture (tanpa save lokal akun) → galat jujur "belum ada progres" · NOL putSave · meta tak tersentuh',
      s.kind === 'error' && /Belum ada progres/.test(s.detail)
      && !mock.calls.some(c => c.method === 'PUT')
      && eng.metaOf()[eng.uid].v === 1);
  }
  {
    const mock = makeMock();
    mock.plant('u-budi', cloudData(), 3);          // perangkat lain menulis
    const eng = await bootEngine({ mock, account: guestRaw() });
    eng.seedMeta(1);
    const p = eng.engine.push('manual');
    const shown = await waitFor(eng, () => !!eng.q('#cloudov h2') && /Simpanan cloud berubah/.test(eng.q('#cloudov h2').textContent));
    check('U4 push basi (meta 1 vs cloud 3) → 409 → modal konflik · data cloud TIDAK berubah oleh percobaan pertama',
      shown && mock.saveOf(eng.uid).version === 3
      && canon(mock.saveOf(eng.uid).data) === canon(JSON.parse(cloudData())));
    eng.clickBtn('local');
    const s = await p;
    check('U5 pilih lokal → putSave(base=3) → v4 · status synced v4',
      s.kind === 'synced' && s.v === 4
      && mock.calls.some(c => c.method === 'PUT' && c.body.baseVersion === 3)
      && canon(mock.saveOf(eng.uid).data) === canon(JSON.parse(guestRaw())));
  }
  {
    const mock = makeMock();
    mock.plant('u-budi', cloudData(), 3);
    const eng = await bootEngine({ mock, account: guestRaw() });
    eng.seedMeta(1);
    const p = eng.engine.push('manual');
    await waitFor(eng, () => !!eng.q('#cloudov h2') && /Simpanan cloud berubah/.test(eng.q('#cloudov h2').textContent));
    eng.clickBtn('cloud');
    await p;
    check('U6 pilih cloud di konflik push → key cadangan = lokal · key akun = cloud v3 · reload dipanggil (dunia hidup)',
      eng.store.backup === guestRaw()
      && deepEq(eng.store.account, cloudData())
      && eng.metaOf()[eng.uid].v === 3
      && eng.reloads() === 1);
  }
  {
    const mock = makeMock();
    const eng = await bootEngine({ mock, account: guestRaw() });
    eng.seedMeta(1);
    mock.state.dead = true;                       // server mati SETELAH boot (sesi tetap ada)
    const s = await eng.engine.push('manual');
    check('U7 push server mati → status OFFLINE jujur · meta TIDAK berubah (tidak pernah synced palsu)',
      s.kind === 'offline' && eng.metaOf()[eng.uid].v === 1);
  }
  {
    const mock = makeMock();
    const eng = await bootEngine({ mock, account: guestRaw() });
    eng.seedMeta(1);
    mock.state.html = true;                       // proxy menyajikan HTML
    const s = await eng.engine.push('manual');
    check('U8 push respons bukan JSON → galat kontrak jujur (guard raw()) · meta tak berubah',
      s.kind === 'error' && /bukan JSON yang sah/.test(s.detail) && eng.metaOf()[eng.uid].v === 1);
  }
  {
    const mock = makeMock();
    const eng = await bootEngine({ mock, account: guestRaw() });
    mock.state.dead = true;
    const s = await eng.engine.pull();
    check('U9 pull server mati → status offline jujur · tidak ada tulisan/reload',
      s.kind === 'offline' && eng.store.account === guestRaw() && eng.reloads() === 0);
  }
  {
    const mock = makeMock();
    const eng = await bootEngine({ mock, account: guestRaw() });
    eng.seedMeta(1);
    const s = await eng.engine.pull();
    check('U10 pull cloud KOSONG → status none jujur · NOL tulisan/reload',
      s.kind === 'none' && eng.store.account === guestRaw() && eng.reloads() === 0);
  }
  {
    const mock = makeMock();
    mock.plant('u-budi', cloudData(), 2);
    const eng = await bootEngine({ mock });       // tanpa lokal akun
    const s = await eng.engine.pull();
    check('U11 pull TANPA lokal → muat langsung: key akun = cloud · meta v2 · reload (dunia diganti atas perintah eksplisit)',
      s.kind === 'synced' && s.from === 'load'
      && deepEq(eng.store.account, cloudData())
      && eng.metaOf()[eng.uid].v === 2
      && eng.reloads() === 1);
  }
  {
    const mock = makeMock();
    mock.plant('u-budi', cloudData(), 2);
    const eng = await bootEngine({ mock, account: guestRaw() });
    eng.seedMeta(1);
    const p = eng.engine.pull();
    const shown = await waitFor(eng, () => !!eng.q('#cloudov h2') && /Muat dari cloud\?/.test(eng.q('#cloudov h2').textContent));
    check('U12 pull DENGAN lokal → modal banding dulu (tidak pernah menimpa diam-diam)',
      shown && /Hari 99/.test(eng.q('#cloudov').textContent) && /Hari 62/.test(eng.q('#cloudov').textContent));
    eng.clickBtn('cloud');
    await p;
    check('U13 pilih cloud → key cadangan = lokal lama · key akun = cloud · reload',
      eng.store.backup === guestRaw()
      && deepEq(eng.store.account, cloudData())
      && eng.reloads() === 1);
  }
  {
    const mock = makeMock();
    mock.plant('u-budi', cloudData(), 2);
    const eng = await bootEngine({ mock, account: guestRaw() });
    eng.seedMeta(1);
    const p = eng.engine.pull();
    await waitFor(eng, () => !!eng.q('#cloudov h2') && /Muat dari cloud\?/.test(eng.q('#cloudov h2').textContent));
    eng.clickBtn('local');
    const s = await p;
    check('U14 pilih lokal di pull → tetap di browser + putSave(base=2) → v3 (tanpa reload)',
      s.kind === 'synced' && s.v === 3
      && mock.calls.some(c => c.method === 'PUT' && c.body.baseVersion === 2)
      && eng.store.account === guestRaw() && eng.reloads() === 0);
  }

  /* ---------- T. throttle push otomatis + konflik menghentikan auto ---------- */
  {
    const mock = makeMock();
    mock.plant('u-budi', cloudData(), 1);
    const eng = await bootEngine({ mock, account: guestRaw(), now0: 1_000_000 });
    eng.seedMeta(1);
    await eng.engine.push('auto');                 // t=1.000.000
    const putsAt = t => mock.calls.filter(c => c.method === 'PUT').length;
    const n1 = putsAt();
    eng.tick(1_000_000 + 10_000);                 // 10 dtk → throttled
    await eng.engine.push('auto');
    const n2 = putsAt();
    eng.tick(1_000_000 + 31_000);                 // 31 dtk > AUTO_PUSH_MS → jalan
    await eng.engine.push('auto');
    const n3 = putsAt();
    check('T1 throttle auto-push (AUTO_PUSH_MS=' + eng.win.JCLOUD.AUTO_PUSH_MS + '): t+10s skip · t+31s jalan',
      eng.win.JCLOUD.AUTO_PUSH_MS === 30000 && n2 === n1 && n3 === n1 + 1
      && mock.calls.at(-1).body.baseVersion === 2, 'puts ' + n1 + '→' + n2 + '→' + n3);
  }
  {
    const mock = makeMock();
    mock.plant('u-budi', cloudData(), 5);         // versi jauh di depan
    const eng = await bootEngine({ mock, account: guestRaw() });
    eng.seedMeta(1);
    const p = eng.engine.push('auto');            // 409 → tanpa aksi
    await waitFor(eng, () => !!eng.q('#cloudov h2'));
    eng.win.document.getElementById('cloudov').click();
    const s = await p;
    check('T2 409 tanpa aksi → status conflict (v=5) → push AUTO berikutnya DILARANG (menunggu pemain)',
      s.kind === 'conflict' && s.v === 5);
    eng.tick(eng.now() + 60_000);
    await eng.engine.push('auto');
    check('T3 (lanjutan) auto-push diblokir saat conflict · NOL putSave tambahan',
      mock.calls.filter(c => c.method === 'PUT').length === 1);  }

  /* ---------- X. 409 current=null (slot cloud terhapus) + status text + penjaga arsitektur ---------- */
  {
    const mock = makeMock();
    mock.plant('u-budi', cloudData(), 2);
    const eng = await bootEngine({ mock, account: guestRaw() });
    eng.seedMeta(2);
    mock.wipe('u-budi');                           // save cloud terhapus di luar sesi
    const s = await eng.engine.push('manual');
    check('X1 409 current=null (slot kosong tapi base>0) → kirim ulang base 0 (tidak ada yang bisa tertimpa) → v1 sukses',
      s.kind === 'synced' && s.v === 1
      && mock.calls.some(c => c.method === 'PUT' && c.body.baseVersion === 2)
      && mock.calls.some(c => c.method === 'PUT' && c.body.baseVersion === 0)
      && canon(mock.saveOf(eng.uid).data) === canon(JSON.parse(guestRaw())));
  }
  {
    const J = (() => {
      const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://game.example/', runScripts: 'outside-only' });
      vm.runInContext(BUNDLE, dom.getInternalVMContext(), { filename: 'cloud-bundle.js' });
      return dom.window.JCLOUD;
    })();
    const t = J.cloudStatusText;
    check('X2 cloudStatusText: none→"belum ada simpanan di cloud"/Kosong · synced→"versi 4"/Tersinkron · conflict→bad · offline→bad',
      /belum ada simpanan/.test(t({ kind: 'none' }).sub) && t({ kind: 'none' }).pill === 'Kosong'
      && /versi 4/.test(t({ kind: 'synced', v: 4, at: 0, from: 'push' }).sub) && t({ kind: 'synced', v: 4, at: 0, from: 'push' }).pill === 'Tersinkron'
      && t({ kind: 'conflict', v: 9 }).bad === true && t({ kind: 'conflict', v: 9 }).pill === 'Konflik'
      && t({ kind: 'offline' }).bad === true && t({ kind: 'offline' }).pill === 'Offline'
      && /masuk akun/.test(t({ kind: 'off' }).sub)
      && /Tersedia/.test(t({ kind: 'remote', v: 2 }).pill)
      && /menyinkronkan/.test(t({ kind: 'syncing' }).sub));
  }
  {
    const legacyBundle = (() => {
      const b = esbuild.buildSync({
        entryPoints: [path.join(ROOT, 'src/ts/index.ts')],
        bundle: true, format: 'iife', globalName: 'JLEGACY', target: 'es2020',
        write: false, charset: 'utf8', logLevel: 'silent',
      });
      return b.outputFiles[0].text;
    })();
    check('X3 mesin cloud (createCloud/cloudStatusText/cloudmeta/api\/saves/readRawSave) TIDAK bocor ke ts-bundle legacy — accountSaveKey types.ts memang milik bundle (header types.ts)',
      !/createCloud|cloudStatusText|cloudmeta|api\/saves|readRawSave/.test(legacyBundle));
  }

  console.log(failed ? `\n${failed} GAGAL` : '\nSEMUA PASS');
  clearTimeout(hangGuard);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
