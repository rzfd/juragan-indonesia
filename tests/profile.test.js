// Uji fase 6 (subsistem 3) — PROFIL & PENGATURAN AKUN v3 (node, masuk
// rantai `npm test`). Modul teruji: src/app/profile.ts (modal DOM) di
// atas klien src/ts/backend.ts + pure renameCompany (src/ts/company.ts
// — cek mutasinya di tests/company.test.js C15).
//
// DUA LAPIS verifikasi, keduanya jujur:
// 1) Mock server per kontrak docs/BACKEND.md + aturan EKSAK
//    server/src/app.js 430-478 (PATCH /api/me: displayName 1–40,
//    trim lalu kosong → 400 'invalid_request'; POST /api/me/password:
//    currentPassword salah → 401 'invalid_credentials' 'Password saat
//    ini salah'; passwordProblem EKSAK server 30-38: min 8 / maks 128
//    / umum / = username / = email; SUKSES → SEMUA sesi dicabut +
//    {ok:true,message:'Password diganti. …'}). Dibuktikan: token lama
//    401 setelah ganti sandi (kontrak revokasi), sesi klien terhapus
//    (clearAuth), tanpa pernah sukses palsu.
// 2) E2E server NYATA = blok G tests/auth.test.js (kondisional
//    TEST_DATABASE_URL) — tetap SKIP jujur di lingkungan ini; jalur
//    server sungguhan tidak diklaim teruji di sini.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };

/* ---------- bundel in-memory SATU salinan (profile + auth + backend
 * terdedupe → instanceof BackendError lintas modul benar). ---------- */
const BUNDLE = (() => {
  const b = esbuild.buildSync({
    stdin: {
      contents: "export { createProfile, DISPLAY_NAME_MAX, PW_MIN } from './src/app/profile.ts';\n" +
        "export { pwStrength } from './src/app/auth.ts';\n" +
        "export { createBackend, browserAuthStorage, BackendError } from './src/ts/backend.ts';",
      loader: 'ts', resolveDir: ROOT,
    },
    bundle: true, format: 'iife', globalName: 'JPROF', target: 'es2020',
    write: false, charset: 'utf8', logLevel: 'silent',
  });
  if (b.errors.length) { console.error(b.errors); process.exit(1); }
  return b.outputFiles[0].text;
})();

/* ---------- mock server: salinan aturan server/src/app.js ---------- */

/** COMMON_PASSWORDS + passwordProblem — salinan EKSAK server/src/app.js 14-38. */
const COMMON_PASSWORDS = new Set([
  'password', 'password1', '12345678', '123456789', '1234567890', 'qwerty123', 'iloveyou',
  'admin123', 'juragan123', 'indonesia', 'sayang123', 'bismillah', 'rahasia123',
]);
function passwordProblem(password, { username, email } = {}) {
  if (typeof password !== 'string' || password.length < 8) return 'Password minimal 8 karakter';
  if (password.length > 128) return 'Password maksimal 128 karakter';
  const lower = password.toLowerCase();
  if (COMMON_PASSWORDS.has(lower)) return 'Password terlalu umum';
  if (username && lower === String(username).toLowerCase()) return 'Password tidak boleh sama dengan username';
  if (email && lower === String(email).toLowerCase()) return 'Password tidak boleh sama dengan email';
  return null;
}

function makeMock(opts = {}) {
  const calls = [];
  const users = [];                     // {username,email,password,verified,displayName,revoked}
  let seq = 0;
  const json = (status, body, empty) => ({ status, text: async () => (empty ? '' : JSON.stringify(body || null)) });
  const dto = u => ({ id: 'u-' + u.username, username: u.username, email: u.email, displayName: u.displayName ?? u.username, emailVerified: u.verified, createdAt: '2026-11-30T00:00:00Z' });
  const mock = { dead: !!opts.dead, html: !!opts.html };
  const byToken = init => {
    const tok = ((init && init.headers) || {}).Authorization || '';
    const u = users.find(v => 'a.' + v.username === tok.replace('Bearer ', ''));
    return u && !u.revoked ? u : undefined;   // ganti sandi mencabut SEMUA sesi (server 475)
  };

  const fetchImpl = async (url, init) => {
    const method = (init && init.method) || 'GET';
    const body = init && init.body ? JSON.parse(init.body) : {};
    const p = String(url).replace(/^https?:\/\/[^/]+/, '');
    calls.push({ method, path: p, body, auth: ((init && init.headers) || {}).Authorization });
    if (mock.dead) throw new TypeError('fetch failed');
    if (mock.html) return { status: 200, text: async () => '<!doctype html><title>salah sambung</title>' };
    if (p === '/api/health') return json(200, { ok: true, db: true, mailMode: 'memory', requireEmailVerification: false });
    if (p === '/api/auth/register') {
      const problem = passwordProblem(body.password, { username: body.username, email: body.email });
      if (problem) return json(400, { error: 'weak_password', message: problem });
      users.push({ username: body.username, email: body.email, password: body.password, verified: true });
      seq++;
      return json(201, { user: dto(users.at(-1)), needsVerification: false, session: { accessToken: 'a.' + body.username, refreshToken: 'r.' + body.username + '.' + seq, expiresIn: 900, tokenType: 'Bearer' } });
    }
    if (p === '/api/auth/login') {
      const u = users.find(v => v.email === body.login || v.username === body.login);
      if (!u || u.password !== body.password) return json(401, { error: 'invalid_credentials', message: 'Email/nama pengguna atau kata sandi salah.' });
      u.revoked = false;                       // login baru = sesi hidup lagi
      seq++;
      return json(200, { user: dto(u), session: { accessToken: 'a.' + u.username, refreshToken: 'r.' + u.username + '.' + seq, expiresIn: 900, tokenType: 'Bearer' } });
    }
    if (p === '/api/me' && method === 'GET') {
      const u = byToken(init);
      return u ? json(200, { user: dto(u) }) : json(401, { error: 'token_invalid', message: 'Sesi tidak valid atau kedaluwarsa' });
    }
    if (p === '/api/me' && method === 'PATCH') {           // server/src/app.js 430-448
      const u = byToken(init);
      if (!u) return json(401, { error: 'token_invalid', message: 'Sesi tidak valid atau kedaluwarsa' });
      if (typeof body.displayName !== 'string' || body.displayName.length < 1 || body.displayName.length > 40)
        return json(400, { error: 'invalid_request', message: 'Nama tampilan harus 1–40 karakter.' });
      const name = body.displayName.trim();
      if (!name) return json(400, { error: 'invalid_request', message: 'Nama tampilan tidak boleh kosong' });
      u.displayName = name;
      return json(200, { user: dto(u) });
    }
    if (p === '/api/me/password') {                        // server/src/app.js 450-478
      const u = byToken(init);
      if (!u) return json(401, { error: 'token_invalid', message: 'Sesi tidak valid atau kedaluwarsa' });
      if (u.password !== body.currentPassword) return json(401, { error: 'invalid_credentials', message: 'Password saat ini salah' });
      const problem = passwordProblem(body.newPassword, u);
      if (problem) return json(400, { error: 'weak_password', message: problem });
      u.password = body.newPassword;
      u.revoked = true;                        // UPDATE refresh_tokens … revoked_at (server 475)
      return json(200, { ok: true, message: 'Password diganti. Semua sesi lain dikeluarkan; silakan login lagi.' });
    }
    if (p === '/api/auth/refresh') return json(401, { error: 'refresh_invalid', message: 'Sesi berakhir.' });
    return json(404, { error: 'not_found', message: 'Endpoint tidak ditemukan.' });
  };
  return { fetchImpl, calls, users, mock };
}

/* ---------- boot profile di jsdom ---------- */
function boot(opts = {}) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://game.example/', runScripts: 'outside-only' });
  const win = dom.window;
  vm.runInContext(BUNDLE, dom.getInternalVMContext(), { filename: 'profile-bundle.js' });
  const storage = win.JPROF.browserAuthStorage();
  const api = win.JPROF.createBackend({ baseUrl: 'https://api.example', storage, fetchImpl: opts.fetch });
  const state = { name: 'Juragan Muda Group' };
  const cap = { renamed: null, onRenamed: 0, onAccount: null, beforeGate: 0, reload: 0 };
  const prof = win.JPROF.createProfile({
    state,
    api,
    account: () => api.user,
    rename: v => { cap.renamed = v; return v.trim() ? { ok: true, msg: 'Nama disimpan.' } : { ok: false, msg: 'Nama tidak boleh kosong.' }; },
    onRenamed: () => { cap.onRenamed++; },
    onAccount: u => { cap.onAccount = u; },
    beforeGateReload: () => { cap.beforeGate++; },
    reload: () => { cap.reload++; },
  });
  const q = sel => win.document.querySelector(sel);
  const qid = id => win.document.getElementById(id);
  const val = (id, v) => { const el = qid(id); el.value = v; };
  const click = sel => q(sel).click();
  return { dom, win, api, storage, prof, cap, state, q, qid, val, click };
}

async function waitFor(win, pred, label, ms = 5000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (pred()) return true;
    await new Promise(r => setTimeout(r, 25));
  }
  return pred();
}

const storageOf = win => ({
  local: win.localStorage.getItem('juragan-auth'),
  session: win.sessionStorage.getItem('juragan-auth'),
});

const flush = () => new Promise(r => setImmediate(r));

(async () => {
  const hangGuard = setTimeout(() => {
    console.error('TIMEOUT — suite profile menggantung >120 dtk.');
    process.exit(3);
  }, 120000);

  /* ---------- R. nama perusahaan (rename legacy — game.js 707/567) ---------- */

  let t = boot({ fetch: makeMock().fetchImpl });
  check('R1 konstanta kontrak: sandi min 8 (server) · displayName maks 40 (schema server)',
    t.win.JPROF.PW_MIN === 8 && t.win.JPROF.DISPLAY_NAME_MAX === 40);

  t.prof.open('corp');
  check('R2 modal corp: terbuka + input terisi nama perusahaan + maxlength 28 (markup legacy vSet)',
    t.prof.isOpen() && t.qid('pf-name').value === 'Juragan Muda Group' && Number(t.qid('pf-name').getAttribute('maxlength')) === 28);

  t.val('pf-name', '   ');
  t.click('#pf-save');
  await flush();
  check('R3 corp kosong (trim) → tolak jujur: pesan merah + TANPA onRenamed/pesan sukses (no-mutasi = company.test.js C15b)',
    !t.qid('pf-err').hidden && /tidak boleh kosong/.test(t.qid('pf-err').textContent)
    && t.qid('pf-ok').hidden && t.cap.onRenamed === 0);

  t.val('pf-name', '  PT Suka Maju  ');
  t.click('#pf-save');
  await flush();
  check('R4 corp sukses: rename menerima nilai MENTAH (trim/slice 28 = modul murni company.ts C15) + pesan hijau padanan toast legacy + onRenamed',
    t.cap.renamed === '  PT Suka Maju  ' && !t.qid('pf-ok').hidden && t.qid('pf-ok').textContent === 'Nama disimpan.' && t.cap.onRenamed === 1);

  t.qid('profov').dispatchEvent(new t.win.KeyboardEvent('keydown', { key: 'Escape' }));
  await flush();
  check('R5 Escape = tanpa aksi: modal tertutup, tidak ada aksi lanjutan',
    !t.prof.isOpen() && t.cap.onRenamed === 1);

  /* ---------- D. nama tampilan akun (PATCH /api/me) ---------- */

  t = boot({ fetch: makeMock().fetchImpl });
  check('D1 tamu (account null): open dname/pass = no-op jujur (barisnya memang disembunyikan shell)',
    t.prof.open('dname') === false && t.prof.open('pass') === false && !t.prof.isOpen());

  const mockD = makeMock();
  t = boot({ fetch: mockD.fetchImpl });
  await t.api.register({ username: 'budijuragan', email: 'budi@example.com', password: 'Rahasia-Kuat-77', acceptTerms: true });
  t.prof.open('dname');
  check('D2 modal dname (akun): input terisi displayName saat ini (= username default kontrak server)',
    t.prof.isOpen() && t.qid('pf-name').value === 'budijuragan');

  t.val('pf-name', '   ');
  t.click('#pf-save');
  await waitFor(t.win, () => !t.qid('pf-err').hidden, 'D3 err');
  check('D3 dname kosong → guard klien TANPA jaringan (calls PATCH = 0) + pesan merah',
    !t.qid('pf-err').hidden && /Isi nama tampilan/.test(t.qid('pf-err').textContent)
    && mockD.calls.filter(c => c.method === 'PATCH').length === 0);

  t.val('pf-name', 'N'.repeat(41));
  t.click('#pf-save');
  await waitFor(t.win, () => /maksimal 40/.test(t.qid('pf-err').textContent), 'D4 err');
  check('D4 dname > 40 karakter → guard jujur kontrak schema server (maks 40), TANPA jaringan',
    /maksimal 40/.test(t.qid('pf-err').textContent) && mockD.calls.filter(c => c.method === 'PATCH').length === 0);

  t.val('pf-name', 'Budi Sang Juragan');
  t.click('#pf-save');
  const d5 = await waitFor(t.win, () => !t.qid('pf-ok').hidden, 'D5 ok');
  check('D5 dname sukses NYATA: PATCH /api/me {displayName} → onAccount(user respons server) + pesan hijau + sesi tetap tersimpan',
    d5 && mockD.calls.some(c => c.method === 'PATCH' && c.path === '/api/me' && c.body.displayName === 'Budi Sang Juragan')
    && t.cap.onAccount && t.cap.onAccount.displayName === 'Budi Sang Juragan' && t.cap.onAccount.username === 'budijuragan'
    && t.qid('pf-ok').textContent === 'Nama tampilan disimpan.'
    && storageOf(t.win).local !== null);

  // sesi dicabut di luar sesi (padanan ganti sandi perangkat lain / sesi
  // kedaluwarsa): PATCH berikutnya → 401 → refresh mati → galat jujur.
  mockD.users[0].revoked = true;
  t.click('#pf-save');
  const d6 = await waitFor(t.win, () => !t.qid('pf-err').hidden, 'D6 err');
  check('D6 sesi dicabut/kedaluwarsa → galat jujur "Sesi berakhir" (bukan sukses palsu) + onAccount TIDAK dipanggil lagi + sesi klien dibersihkan',
    d6 && /Sesi berakhir/.test(t.qid('pf-err').textContent)
    && t.cap.onAccount.displayName === 'Budi Sang Juragan'   // nilai D5, tidak ditimpa
    && storageOf(t.win).local === null && storageOf(t.win).session === null);

  const mockDead = makeMock();
  t = boot({ fetch: mockDead.fetchImpl });
  await t.api.register({ username: 'sarionline', email: 'sari@example.com', password: 'Rahasia-Kuat-77', acceptTerms: true });
  mockDead.mock.dead = true;                    // server hidup saat register, mati saat PATCH
  t.prof.open('dname');
  t.val('pf-name', 'Sari Offline');
  t.click('#pf-save');
  const d7 = await waitFor(t.win, () => !t.qid('pf-err').hidden, 'D7 err');
  check('D7 server tak terjangkau → galat jaringan jujur (teks dipisah) + onAccount TIDAK dipanggil',
    d7 && /Tidak bisa terhubung ke server/.test(t.qid('pf-err').textContent) && t.cap.onAccount === null);

  /* ---------- S. ganti kata sandi (POST /api/me/password) ---------- */

  // username panjang (≥ 8) supaya aturan server "= username" terjangkau.
  const mockS = makeMock();
  t = boot({ fetch: mockS.fetchImpl });
  await t.api.register({ username: 'budijuragan', email: 'budi@example.com', password: 'Rahasia-Kuat-77', acceptTerms: true });
  t.prof.open('pass');
  check('S1 modal pass (akun): 3 kolom (sekarang/baru/ulangi) + tombol tampil-sandi + meter kekuatan tersembunyi',
    t.prof.isOpen() && t.qid('pf-cur') && t.qid('pf-new') && t.qid('pf-new2')
    && !!t.q('[data-prof="show"]') && t.qid('pf-meter').hidden);

  t.val('pf-cur', ''); t.val('pf-new', 'Rahasia-Baru-88'); t.val('pf-new2', 'Rahasia-Baru-88');
  t.click('#pf-save');
  await waitFor(t.win, () => !t.qid('pf-err').hidden, 'S2 err');
  check('S2 kolom kosong → guard klien TANPA jaringan (calls /api/me/password = 0)',
    /Lengkapi semua kolom/.test(t.qid('pf-err').textContent) && mockS.calls.filter(c => c.path === '/api/me/password').length === 0);

  t.val('pf-cur', 'Rahasia-Kuat-77'); t.val('pf-new', 'Rahasia-Baru-88'); t.val('pf-new2', 'Bed4-Sekali-99');
  t.click('#pf-save');
  await waitFor(t.win, () => /tidak sama/.test(t.qid('pf-err').textContent), 'S3 err');
  check('S3 ulangi ≠ baru → guard klien TANPA jaringan',
    /tidak sama/.test(t.qid('pf-err').textContent) && mockS.calls.filter(c => c.path === '/api/me/password').length === 0);

  t.val('pf-cur', 'Rahasia-Kuat-77'); t.val('pf-new', 'P3nd3k'); t.val('pf-new2', 'P3nd3k');
  t.click('#pf-save');
  await waitFor(t.win, () => /minimal 8/.test(t.qid('pf-err').textContent), 'S4 err');
  check('S4 kata sandi baru < 8 → guard jujur klien (padanan minimal server), TANPA jaringan',
    /minimal 8/.test(t.qid('pf-err').textContent) && mockS.calls.filter(c => c.path === '/api/me/password').length === 0);

  // meter kekuatan hidup (pwStrength gerbang dipakai ulang)
  t.qid('pf-new').value = 'R4h4s14-Ku4t!';
  t.qid('pf-new').dispatchEvent(new t.win.Event('input'));
  check('S5 meter kekuatan: input kuat → bar terlihat "Kuat"',
    !t.qid('pf-meter').hidden && t.qid('pf-meter').textContent === 'Kuat');

  t.val('pf-cur', 'SALAH-sekali'); t.val('pf-new', 'Rahasia-Baru-88'); t.val('pf-new2', 'Rahasia-Baru-88');
  t.click('#pf-save');
  const s6 = await waitFor(t.win, () => t.qid('pf-err').textContent === 'Password saat ini salah', 'S6 err');
  check('S6 currentPassword salah → pesan EKSAK server "Password saat ini salah" (401 bisnis TIDAK memicu refresh — bug klien lama: sesi dibersihkan gara2 salah ketik) + modal tetap terbuka + TANPA beforeGate/reload',
    s6 && t.qid('pf-err').textContent === 'Password saat ini salah'
    && t.prof.isOpen() && t.cap.reload === 0 && t.cap.beforeGate === 0
    && storageOf(t.win).local !== null,                     // sesi TIDAK dibersihkan gara2 salah ketik
    'err="' + t.qid('pf-err').textContent + '"');

  t.val('pf-cur', 'Rahasia-Kuat-77'); t.val('pf-new', 'budijuragan'); t.val('pf-new2', 'budijuragan');
  t.click('#pf-save');
  const s7 = await waitFor(t.win, () => t.qid('pf-err').textContent === 'Password tidak boleh sama dengan username', 'S7 err');
  check('S7 sandi baru = username → server menolak lemah (aturan EKSAK passwordProblem server 36) + tanpa reload',
    s7 && t.cap.reload === 0 && t.cap.beforeGate === 0,
    'err="' + t.qid('pf-err').textContent + '"');

  t.val('pf-cur', 'Rahasia-Kuat-77'); t.val('pf-new', 'Rahasia-Baru-88'); t.val('pf-new2', 'Rahasia-Baru-88');
  t.click('#pf-save');
  const s8 = await waitFor(t.win, () => t.cap.reload === 1, 'S8 reload');
  const oldTokenStatus = await (async () => {
    const r = await mockS.fetchImpl('https://api.example/api/me', { method: 'GET', headers: { Authorization: 'Bearer a.budijuragan' } });
    return r.status;                              // sesi lama dicabut (kontrak server 475)
  })();
  check('S8 ganti sandi sukses NYATA: POST /api/me/password → SEMUA sesi dicabut (token lama 401) · sesi klien terhapus (clearAuth) · beforeGateReload dipanggil · reload ke gerbang',
    s8 && mockS.calls.some(c => c.method === 'POST' && c.path === '/api/me/password'
      && c.body.currentPassword === 'Rahasia-Kuat-77' && c.body.newPassword === 'Rahasia-Baru-88')
    && oldTokenStatus === 401
    && storageOf(t.win).local === null && storageOf(t.win).session === null
    && t.cap.beforeGate === 1 && t.cap.reload === 1,
    'before=' + t.cap.beforeGate + ' reload=' + t.cap.reload + ' token=' + oldTokenStatus);

  // kontrak berikutnya: login ULANG dengan sandi baru menghidupkan sesi.
  const relogin = await t.api.login('budijuragan', 'Rahasia-Baru-88', true).then(() => true).catch(() => false);
  const reloginBad = await t.api.login('budijuragan', 'Rahasia-Kuat-77', true).then(() => true).catch(() => false);
  check('S9 login ulang: sandi BARU sukses (sandi tersimpan server) · sandi LAMA ditolak jujur',
    relogin === true && !!t.api.user && reloginBad === false);

  /* ---------- P. penjaga arsitektur ---------- */

  const legacyBundle = (() => {
    const b = esbuild.buildSync({
      entryPoints: [path.join(ROOT, 'src/ts/index.ts')],
      bundle: true, format: 'iife', globalName: 'JLEGACY', target: 'es2020',
      write: false, charset: 'utf8', logLevel: 'silent',
    });
    return b.outputFiles[0].text;
  })();
  check('P1 profile/backend TIDAK bocor ke ts-bundle legacy (src/ts/index.ts)',
    !/createProfile|profov|pf-name|\/api\/me/.test(legacyBundle));

  console.log(failed ? `\n${failed} GAGAL` : '\nSEMUA PASS');
  clearTimeout(hangGuard);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
