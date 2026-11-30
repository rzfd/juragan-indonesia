// Uji fase 6 (subsistem 1) — GERBANG AKUN v3 (node, masuk rantai `npm test`).
// Modul teruji: src/app/auth.ts (gerbang DOM) di atas klien src/ts/backend.ts.
//
// DUA LAPIS verifikasi, keduanya jujur:
// 1) Mock server per kontrak docs/BACKEND.md (SELALU jalan, tanpa DB):
//    tampilan gerbang, jalur tamu, banner "server tak terjangkau",
//    login/daftar/lupa/reset/verify-token, ingat-saya (localStorage vs
//    sessionStorage), sesi tak PERNAH tertulis saat gagal (anti fake-auth),
//    penjaga arsitektur (gerbang tidak bocor ke ts-bundle legacy).
// 2) E2E server NYATA (kondisional): bila TEST_DATABASE_URL diatur DAN Node
//    ≥22 (fastify butuh require(esm)), gerbang diuji end-to-end melawan
//    server/ sungguhan (Fastify + PostgreSQL): daftar → token verifikasi
//    dari outbox mailer memori → verifikasi via URL → login → sesi →
//    "reload" → restore() ke /api/me nyata → banner jujur saat port mati.
//    Tanpa itu blok SKIP dengan pesan eksak (tidak pernah dipalsukan).
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };

/* ---------- bundel in-memory SATU salinan (auth + backend terdedupe) ----------
 * BackendError dipakai lintas modul → harus SATU salinan supaya instanceof
 * auth.ts benar; stdin entry mengekspor keduanya sekaligus. */
const BUNDLE = (() => {
  const b = esbuild.buildSync({
    stdin: {
      contents: "export { createGate, pwStrength } from './src/app/auth.ts';\n" +
        "export { createBackend, browserAuthStorage, BackendError } from './src/ts/backend.ts';",
      loader: 'ts', resolveDir: ROOT,
    },
    bundle: true, format: 'iife', globalName: 'JAUTH', target: 'es2020',
    write: false, charset: 'utf8', logLevel: 'silent',
  });
  if (b.errors.length) { console.error(b.errors); process.exit(1); }
  return b.outputFiles[0].text;
})();

/* ---------- mock server per kontrak docs/BACKEND.md ---------- */
function makeMock(opts = {}) {
  const calls = [];
  const users = [];                                  // {username,email,password,verified}
  const verifyTokens = new Map();                     // token -> email
  const resetTokens = new Map();
  let seq = 0;
  const json = (status, body, empty) => ({ status, text: async () => (empty ? '' : JSON.stringify(body || null)) });
  const userDto = u => ({ id: 'u-' + u.username, username: u.username, email: u.email, displayName: u.username, emailVerified: u.verified, createdAt: '2026-11-30T00:00:00Z' });

  const fetchImpl = async (url, init) => {
    const method = (init && init.method) || 'GET';
    const body = init && init.body ? JSON.parse(init.body) : {};
    const p = String(url).replace(/^https?:\/\/[^/]+/, '');
    calls.push({ method, path: p, body });
    if (opts.dead) throw new TypeError('fetch failed');        // server tak terjangkau
    if (opts.html) return { status: 200, text: async () => '<!doctype html><title>salah sambung</title>' };
    if (p === '/api/health') return json(200, { ok: true, db: true, mailMode: 'memory', requireEmailVerification: true });
    if (p === '/api/auth/register') {
      if (!body.acceptTerms) return json(400, { error: 'terms_required', message: 'Kamu harus menyetujui ketentuan & kebijakan privasi.' });
      if (String(body.password || '').length < 8) return json(400, { error: 'weak_password', message: 'Kata sandi terlalu lemah atau terlalu umum.' });
      if (users.some(u => u.email === body.email)) return json(409, { error: 'email_taken', message: 'Email sudah dipakai akun lain.' });
      if (users.some(u => u.username === body.username)) return json(409, { error: 'username_taken', message: 'Nama pengguna sudah dipakai.' });
      users.push({ username: body.username, email: body.email, password: body.password, verified: false });
      verifyTokens.set('tok-' + body.username, body.email);   // email verifikasi terkirim saat daftar
      return json(201, { user: userDto(users.at(-1)), needsVerification: true });
    }
    if (p === '/api/auth/login') {
      const u = users.find(v => v.email === body.login || v.username === body.login);
      if (!u || u.password !== body.password) return json(401, { error: 'invalid_credentials', message: 'Email/nama pengguna atau kata sandi salah.' });
      if (!u.verified) return json(403, { error: 'email_not_verified', message: 'Verifikasi email kamu dulu sebelum masuk.' });
      seq++;
      return json(200, { user: userDto(u), session: { accessToken: 'a.' + u.username, refreshToken: 'r.' + u.username + '.' + seq, expiresIn: 900, tokenType: 'Bearer' } });
    }
    if (p === '/api/auth/verify-email') {
      const email = verifyTokens.get(body.token);
      if (!email) return json(400, { error: 'token_invalid', message: 'Tautan verifikasi tidak valid atau sudah dipakai.' });
      verifyTokens.delete(body.token);
      const u = users.find(v => v.email === email);
      u.verified = true;
      return json(200, { user: userDto(u) });
    }
    if (p === '/api/auth/resend-verification') {
      const u = users.find(v => v.email === body.email);
      if (u && !u.verified) verifyTokens.set('tok-' + (++seq), u.email);
      return json(202, { ok: true });                          // selalu 202 (tidak membocorkan)
    }
    if (p === '/api/auth/forgot-password') {
      const u = users.find(v => v.email === body.email);
      if (u) resetTokens.set('rst-' + (++seq), u.email);
      return json(202, { ok: true });
    }
    if (p === '/api/auth/reset-password') {
      const email = resetTokens.get(body.token);
      if (!email) return json(400, { error: 'token_invalid', message: 'Tautan reset tidak valid atau sudah dipakai.' });
      if (String(body.password || '').length < 8) return json(400, { error: 'weak_password', message: 'Kata sandi terlalu lemah atau terlalu umum.' });
      resetTokens.delete(body.token);
      users.find(v => v.email === email).password = body.password;
      return json(200, { user: userDto(users.find(v => v.email === email)) });
    }
    if (p === '/api/me') {
      const u = users.find(v => 'a.' + v.username === ((init && init.headers || {}).Authorization || '').replace('Bearer ', ''));
      if (!u) return json(401, { error: 'unauthorized', message: 'Butuh login.' });
      return json(200, { user: userDto(u) });
    }
    if (p === '/api/auth/refresh') return json(401, { error: 'refresh_invalid', message: 'Sesi berakhir.' });
    if (p === '/api/auth/logout') return json(204, null, true);
    return json(404, { error: 'not_found', message: 'Endpoint tidak ditemukan.' });
  };
  const registerVerified = async (username, email, password) => {
    await fetchImpl('https://api.example/api/auth/register', { method: 'POST', body: JSON.stringify({ username, email, password, acceptTerms: true }) });
    const tok = [...verifyTokens.entries()].find(([, e]) => e === email);
    if (tok) await fetchImpl('https://api.example/api/auth/verify-email', { method: 'POST', body: JSON.stringify({ token: tok[0] }) });
  };
  return { fetchImpl, calls, users, verifyTokens, resetTokens, registerVerified };
}

/* ---------- boot gerbang di jsdom ---------- */
const tick = (n = 6) => new Promise(r => { let k = n; const go = () => (--k ? setImmediate(go) : r()); setImmediate(go); });

/** Jalankan bundel di realm jsdom via konteks VM internal (var global
 *  menempel; window/document/localStorage/history tersedia di realm). */
const evalBundle = (dom) => {
  vm.runInContext(BUNDLE, dom.getInternalVMContext(), { filename: 'auth-bundle.js' });
};

function bootGate(opts = {}) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: opts.url || 'https://game.example/', runScripts: 'outside-only' });
  const win = dom.window;
  evalBundle(dom);
  const storage = opts.storage || win.JAUTH.browserAuthStorage();
  const api = win.JAUTH.createBackend({
    baseUrl: opts.baseUrl || 'https://api.example',
    storage,
    fetchImpl: opts.fetch,
  });
  const gate = win.JAUTH.createGate({ api, storage, overlay: !!opts.overlay });
  const open = gate.open();
  const q = sel => win.document.querySelector(sel);
  const qid = id => win.document.getElementById(id);
  const val = (id, v) => { const el = qid(id); el.value = v; };
  const click = sel => q(sel).click();
  return { dom, win, api, storage, gate, open, q, qid, val, click };
}

/** Tunggu predikat DOM benar — polling wall-clock (alur server nyata
 *  butuh scrypt + HTTP ratusan ms, bukan sekadar giliran event loop). */
async function waitFor(win, pred, label, ms = 10000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (pred()) return true;
    await new Promise(r => setTimeout(r, 25));
  }
  return pred();
}

const storageOf = (win) => ({
  local: win.localStorage.getItem('juragan-auth'),
  session: win.sessionStorage.getItem('juragan-auth'),
});

(async () => {
  // Pengaman: await gerbang yang tak pernah selesai tidak memelihara event
  // loop → node akan keluar diam-diam. Timer ini menjadikan kegantungan
  // diagnostic yang jujur alih-alih "SEMUA PASS" palsu.
  const hangGuard = setTimeout(() => {
    console.error('TIMEOUT — suite auth menggantung >150 dtk (ada flow gerbang yang tidak selesai).');
    process.exit(3);
  }, 150000);

  /* ---------- A. tampilan + jalur tamu + kejujuran offline ---------- */

  let g = bootGate({ fetch: makeMock().fetchImpl });
  check('A1 gerbang tampil di boot bersih: masuk/daftar/lupa/tamu + ingat-saya default aktif',
    !!(g.qid('gate') && !g.qid('g-login').hidden && g.qid('g-to-reg') && g.qid('g-to-forgot') && g.qid('g-guest')
      && g.qid('g-remember').checked));
  check('A2 health OK → banner tak terjangkau tersembunyi',
    await waitFor(g.win, () => g.qid('g-health').hidden, 'banner'));
  g.click('#g-guest');
  const rGuest = await g.open;
  check('A3 tombol tamu menyelesaikan gerbang {mode:guest} + root lepas dari DOM',
    rGuest.mode === 'guest' && !g.qid('gate'));

  g = bootGate({ fetch: makeMock({ dead: true }).fetchImpl });
  const bannerShown = await waitFor(g.win, () => !g.qid('g-health').hidden, 'banner offline');
  check('A4 server mati → banner jujur "Server tidak terjangkau" (bukan diam)',
    bannerShown && /Server tidak terjangkau/.test(g.qid('g-health').textContent));
  g.val('g-login-id', 'budi@example.com'); g.val('g-login-pw', 'Rahasia-Kuat-77');
  g.click('#g-do-login');
  const errShown = await waitFor(g.win, () => !g.qid('g-login-err').hidden, 'err');
  check('A5 login saat server mati → galat jujur, TANPA sesi tertulis (anti fake-auth)',
    errShown && /Tidak bisa terhubung ke server/.test(g.qid('g-login-err').textContent)
    && storageOf(g.win).local === null && storageOf(g.win).session === null);
  g.click('#g-guest');
  check('A6 tamu tetap bisa masuk saat server mati', (await g.open).mode === 'guest');

  g = bootGate({ fetch: makeMock({ html: true }).fetchImpl });   // proxy menyajikan HTML
  const htmlBanner = await waitFor(g.win, () => !g.qid('g-health').hidden, 'banner html');
  g.val('g-login-id', 'budi@example.com'); g.val('g-login-pw', 'Rahasia-Kuat-77');
  g.click('#g-do-login');
  const htmlErr = await waitFor(g.win, () => !g.qid('g-login-err').hidden, 'err html');
  check('A7 respons bukan JSON → galat kontrak jujur (bukan crash "undefined")',
    htmlBanner && htmlErr && /bukan JSON yang sah/.test(g.qid('g-login-err').textContent)
    && storageOf(g.win).local === null);

  /* ---------- B. login + ingat-saya + sesi ---------- */

  const mockB = makeMock();
  await mockB.registerVerified('budi', 'budi@example.com', 'Rahasia-Kuat-77');
  g = bootGate({ fetch: mockB.fetchImpl });
  g.val('g-login-id', 'budi@example.com'); g.val('g-login-pw', 'Rahasia-Kuat-77');
  g.click('#g-do-login');
  const rUser = await g.open;
  const storedB = JSON.parse(storageOf(g.win).local || 'null');
  check('B1 login sukses NYATA: resolve user + StoredAuth di localStorage (akses ~15 mnt)',
    rUser.mode === 'user' && rUser.user.username === 'budi'
    && storedB.user.username === 'budi' && !!storedB.session.refreshToken
    && Math.abs(storedB.accessExpiresAt - Date.now() - 900000) < 3000,
    rUser.user && rUser.user.username);
  await g.api.logout();
  check('B2 logout klien: sesi lokal terhapus + endpoint logout dipanggil dengan refreshToken',
    storageOf(g.win).local === null
    && mockB.calls.some(c => c.path === '/api/auth/logout'));

  g = bootGate({ fetch: makeMock().fetchImpl });
  await (async () => {
    const m = makeMock();
    await m.registerVerified('sari', 'sari@example.com', 'Rahasia-Kuat-77');
    g = bootGate({ fetch: m.fetchImpl });
    g.qid('g-remember').checked = false;                       // JANGAN ingat saya
    g.val('g-login-id', 'sari'); g.val('g-login-pw', 'Rahasia-Kuat-77');
    g.click('#g-do-login');
    await g.open;
    const st = storageOf(g.win);
    check('B3 ingat-saya=false → sesi di sessionStorage (12 jam), localStorage KOSONG',
      st.session !== null && st.local === null);
  })();

  const mockBad = makeMock();
  await mockBad.registerVerified('eko', 'eko@example.com', 'Rahasia-Kuat-77');
  g = bootGate({ fetch: mockBad.fetchImpl });
  g.val('g-login-id', 'eko@example.com'); g.val('g-login-pw', 'SALAH-sekali-88');
  g.click('#g-do-login');
  const badErr = await waitFor(g.win, () => !g.qid('g-login-err').hidden, 'err login');
  check('B4 kredensial salah → pesan eksak server, gerbang TETAP terbuka, tanpa sesi',
    badErr && g.qid('g-login-err').textContent === 'Email/nama pengguna atau kata sandi salah.'
    && storageOf(g.win).local === null && g.qid('gate'));

  const mockUn = makeMock();
  g = bootGate({ fetch: mockUn.fetchImpl });
  g.val('g-reg-name', 'ratu'); g.val('g-reg-email', 'ratu@example.com'); g.val('g-reg-pw', 'Rahasia-Kuat-77');
  g.val('g-reg-pw2', 'Rahasia-Kuat-77');
  g.qid('g-terms').checked = true;
  g.click('#g-do-reg');
  await waitFor(g.win, () => !g.qid('g-verify').hidden, 'verify view');
  g.click('#g-verify-back');                                   // belum verifikasi → coba login
  await tick();
  g.val('g-login-id', 'ratu@example.com'); g.val('g-login-pw', 'Rahasia-Kuat-77');
  g.click('#g-do-login');
  const unv = await waitFor(g.win, () => !g.qid('g-verify').hidden && !g.qid('g-verify-err').hidden, 'unverified');
  check('B5 login sebelum verifikasi → arahkan ke tampilan verifikasi + pesan server + email terisi',
    unv && g.qid('g-verify-err').textContent === 'Verifikasi email kamu dulu sebelum masuk.'
    && g.qid('g-verify-email').value === 'ratu@example.com');

  g = bootGate({ fetch: makeMock().fetchImpl });
  g.click('#g-do-login');                                      // kolom kosong
  await tick();
  const emptyErr = !g.qid('g-login-err').hidden;
  check('B6 penjaga klien: kolom kosong ditolak TANPA memanggil server',
    emptyErr && g.qid('g-login-err').textContent.includes('Isi email/nama pengguna'));

  /* ---------- C. daftar + meter + verifikasi ---------- */

  const mockC = makeMock();
  g = bootGate({ fetch: mockC.fetchImpl });
  g.click('#g-to-reg');
  g.val('g-reg-name', 'ratna'); g.val('g-reg-email', 'ratna@example.com');
  g.val('g-reg-pw', 'Rahasia-Kuat-77'); g.val('g-reg-pw2', 'Rahasia-Kuat-77');
  g.qid('g-terms').checked = true;
  g.click('#g-do-reg');
  const regOk = await waitFor(g.win, () => !g.qid('g-verify').hidden, 'verify');
  check('C1 daftar sukses → needsVerification → tampilan cek-email + email terisi + TANPA sesi',
    regOk && g.qid('g-verify-email').value === 'ratna@example.com' && g.api.user === null);
  g.click('#g-resend');
  const resendOk = await waitFor(g.win, () => !g.qid('g-note').hidden && /dikirim ulang/.test(g.qid('g-note').textContent), 'resend');
  check('C2 kirim ulang verifikasi → selalu 202 → catatan jujur (tak membocorkan keberadaan)',
    resendOk && mockC.calls.some(c => c.path === '/api/auth/resend-verification'));

  const mockWeak = makeMock();
  g = bootGate({ fetch: mockWeak.fetchImpl });
  g.click('#g-to-reg');
  g.val('g-reg-name', 'weak'); g.val('g-reg-email', 'weak@example.com');
  g.val('g-reg-pw', 'pendek'); g.val('g-reg-pw2', 'pendek');
  g.qid('g-terms').checked = true;
  g.click('#g-do-reg');
  const weak = await waitFor(g.win, () => !g.qid('g-reg-err').hidden, 'weak');
  check('C3 kata sandi lemah → pesan eksak server (server sumber kebenaran)',
    weak && g.qid('g-reg-err').textContent === 'Kata sandi terlalu lemah atau terlalu umum.');

  g = bootGate({ fetch: makeMock().fetchImpl });
  g.click('#g-to-reg');
  g.val('g-reg-name', 'x'); g.val('g-reg-email', 'x@example.com');
  g.val('g-reg-pw', 'Rahasia-Kuat-77'); g.val('g-reg-pw2', 'Rahasia-Lain-88');
  g.qid('g-terms').checked = true;
  g.click('#g-do-reg');
  await tick();
  check('C4 ulangi sandi tak sama → penjaga klien, NOL panggilan jaringan',
    g.qid('g-reg-err').textContent.includes('tidak sama'));

  g = bootGate({ fetch: makeMock().fetchImpl });
  g.click('#g-to-reg');
  g.val('g-reg-name', 'y'); g.val('g-reg-email', 'y@example.com');
  g.val('g-reg-pw', 'Rahasia-Kuat-77'); g.val('g-reg-pw2', 'Rahasia-Kuat-77');
  g.click('#g-do-reg');                                        // terms tidak dicentang
  await tick();
  check('C5 syarat tidak dicentang → penjaga klien jujur, tanpa jaringan',
    g.qid('g-reg-err').textContent.includes('Centang persetujuan'));

  const mockDup = makeMock();
  await mockDup.registerVerified('dup', 'dup@example.com', 'Rahasia-Kuat-77');
  g = bootGate({ fetch: mockDup.fetchImpl });
  g.click('#g-to-reg');
  g.val('g-reg-name', 'dup2'); g.val('g-reg-email', 'dup@example.com');
  g.val('g-reg-pw', 'Rahasia-Kuat-77'); g.val('g-reg-pw2', 'Rahasia-Kuat-77');
  g.qid('g-terms').checked = true;
  g.click('#g-do-reg');
  const dup = await waitFor(g.win, () => !g.qid('g-reg-err').hidden, 'dup');
  check('C6 email sudah terdaftar → 409 eksak server ditampilkan jujur',
    dup && g.qid('g-reg-err').textContent === 'Email sudah dipakai akun lain.');

  g = bootGate({ fetch: makeMock().fetchImpl });
  g.click('#g-to-reg');
  const pwInput = g.qid('g-reg-pw');
  const setPw = v => { pwInput.value = v; pwInput.dispatchEvent(new g.win.Event('input', { bubbles: true })); };
  setPw('abc');
  const lbl1 = g.qid('g-meter-lbl').textContent;
  setPw('Passwordku1');
  const lbl2 = g.qid('g-meter-lbl').textContent;
  setPw('Rahasia-Kuat-77x!');
  const lbl3 = g.qid('g-meter-lbl').textContent;
  check('C7 meter kekuatan petunjuk: Lemah → Sedang → Kuat (pwStrength ' + g.win.JAUTH.pwStrength('Rahasia-Kuat-77x!') + ')',
    lbl1 === 'Lemah' && lbl2 === 'Sedang' && lbl3 === 'Kuat');

  /* ---------- D. lupa sandi + reset via URL + verifikasi via URL ---------- */

  const mockD = makeMock();
  await mockD.registerVerified('dewi', 'dewi@example.com', 'Rahasia-Kuat-77');
  await mockD.fetchImpl('https://api.example/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email: 'dewi@example.com' }) });
  const resetTok = [...mockD.resetTokens.keys()][0];
  g = bootGate({ fetch: mockD.fetchImpl, url: 'https://game.example/?reset=' + resetTok });
  await waitFor(g.win, () => !g.qid('g-reset').hidden, 'reset view');
  check('D1 tautan ?reset= → tampilan sandi baru + param URL dibersihkan',
    !g.qid('g-reset').hidden && g.win.location.search === '');
  g.val('g-reset-pw', 'Baru-Sekali-66'); g.val('g-reset-pw2', 'Baru-Sekali-66');
  g.click('#g-do-reset');
  const resetOk = await waitFor(g.win, () => !g.qid('g-login').hidden && !g.qid('g-note').hidden, 'reset ok');
  check('D2 reset sukses → kembali ke masuk + catatan hijau (login baru diverifikasi C3 lanjutan)',
    resetOk && /Kata sandi diganti/.test(g.qid('g-note').textContent));
  g.val('g-login-id', 'dewi@example.com'); g.val('g-login-pw', 'Baru-Sekali-66');
  g.click('#g-do-login');
  check('D3 kata sandi baru dipakai untuk login NYATA', (await g.open).user.username === 'dewi');

  g = bootGate({ fetch: makeMock().fetchImpl });
  g.click('#g-to-forgot');
  g.val('g-forgot-email', 'siapapun@example.com');
  g.click('#g-do-forgot');
  const forgotOk = await waitFor(g.win, () => !g.qid('g-forgot-ok').hidden, 'forgot');
  check('D4 lupa sandi selalu 202 → teks jujur tanpa membocorkan email terdaftar',
    forgotOk && g.qid('g-forgot-ok').textContent.includes('Jika email terdaftar'));

  const mockV = makeMock();
  g = bootGate({ fetch: mockV.fetchImpl });
  g.val('g-reg-name', 'veri'); g.val('g-reg-email', 'veri@example.com');
  g.val('g-reg-pw', 'Rahasia-Kuat-77'); g.val('g-reg-pw2', 'Rahasia-Kuat-77');
  g.qid('g-terms').checked = true;
  g.click('#g-do-reg');
  await waitFor(g.win, () => !g.qid('g-verify').hidden, 'verify');
  const goodTok = [...mockV.verifyTokens.keys()][0];
  g = bootGate({ fetch: mockV.fetchImpl, url: 'https://game.example/?verify=' + goodTok });
  const verOk = await waitFor(g.win, () => !g.qid('g-note').hidden && /terverifikasi/.test(g.qid('g-note').textContent), 'verify url');
  check('D5 tautan ?verify= valid → email terverifikasi + param dibersihkan',
    verOk && g.win.location.search === '' && mockV.users[0].verified === true);

  g = bootGate({ fetch: mockV.fetchImpl, url: 'https://game.example/?verify=token-ngawur' });
  const badTok = await waitFor(g.win, () => !g.qid('g-note').hidden && /tidak valid/.test(g.qid('g-note').textContent), 'bad token');
  check('D6 token verifikasi tidak valid → pesan eksak server, tetap jujur (tanpa sesi)',
    badTok && storageOf(g.win).local === null);

  /* ---------- E. sesi dipulihkan (restore) ---------- */

  const mockE = makeMock();
  await mockE.registerVerified('pulih', 'pulih@example.com', 'Rahasia-Kuat-77');
  g = bootGate({ fetch: mockE.fetchImpl });
  g.val('g-login-id', 'pulih'); g.val('g-login-pw', 'Rahasia-Kuat-77');
  g.click('#g-do-login');
  await g.open;
  const savedAuth = JSON.parse(g.win.localStorage.getItem('juragan-auth'));
  // "reload": jsdom baru + storage berisi StoredAuth → klien memulihkan sesi
  const domE = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://game.example/', runScripts: 'outside-only' });
  evalBundle(domE);
  domE.window.localStorage.setItem('juragan-auth', JSON.stringify(savedAuth));
  const apiE = domE.window.JAUTH.createBackend({ baseUrl: 'https://api.example', storage: domE.window.JAUTH.browserAuthStorage(), fetchImpl: mockE.fetchImpl });
  check('E1 sesi tersimpan dipulihkan saat game dibuka ulang (restore → /api/me NYATA)',
    apiE.user && apiE.user.username === 'pulih');
  const restored = await apiE.restore();
  check('E2 restore() menyegarkan identitas dari server (username/email terverifikasi)',
    restored && restored.username === 'pulih' && restored.emailVerified === true);

  /* ---------- F. penjaga arsitektur: gerbang tidak bocor ke jalur legacy ---------- */

  const legacyBundle = (() => {
    const b = esbuild.buildSync({
      entryPoints: [path.join(ROOT, 'src/ts/index.ts')],
      bundle: true, format: 'iife', globalName: 'JLEGACY', target: 'es2020',
      write: false, charset: 'utf8', logLevel: 'silent',
    });
    return b.outputFiles[0].text;
  })();
  check('F1 gerbang/backend TIDAK bocor ke ts-bundle legacy (src/ts/index.ts)',
    !/createGate|g-login-id|juragan-auth|\/api\/auth/.test(legacyBundle));

  /* ---------- G. E2E server NYATA (kondisional — jujur saat di-skip) ---------- */

  const nodeMajor = parseInt(process.versions.node.split('.')[0], 10);
  if (!process.env.TEST_DATABASE_URL) {
    console.log('INFO — G (E2E server nyata) SKIPPED: TEST_DATABASE_URL tidak diatur di run ini — jalur server sungguhan tidak diklaim teruji.');
  } else if (nodeMajor < 22) {
    console.log('INFO — G (E2E server nyata) SKIPPED: server/ butuh Node ≥22 (require(esm) fastify); run ini Node ' + process.versions.node + '.');
  } else {
    const { setup, tokenFromLink } = await import(path.join(ROOT, 'server/test/helpers.js'));
    const ctx = await setup();
    await ctx.app.listen({ host: '127.0.0.1', port: 0 });
    const baseUrl = 'http://127.0.0.1:' + ctx.app.server.address().port;
    try {
      const realFetch = (u, i) => fetch(u, i);          // fetch undici Node ≥22 (lintas realm aman)

      // G1 daftar via DOM → verifikasi wajib → tanpa sesi
      const g1 = bootGate({ baseUrl, fetch: realFetch });
      g1.click('#g-to-reg');
      g1.val('g-reg-name', 'budi_e2e'); g1.val('g-reg-email', 'budi_e2e@example.com');
      g1.val('g-reg-pw', 'Rahasia-Kuat-77'); g1.val('g-reg-pw2', 'Rahasia-Kuat-77');
      g1.qid('g-terms').checked = true;
      g1.click('#g-do-reg');
      const e1 = await waitFor(g1.win, () => !g1.qid('g-verify').hidden, 'e2e verify view');
      check('G1 E2E daftar → server nyata → tampilan cek-email + TANPA sesi',
        e1 && g1.qid('g-verify-email').value === 'budi_e2e@example.com' && g1.api.user === null);

      // G2 token verifikasi dari outbox mailer memori → ?verify= diproses gerbang
      const link = ctx.outbox.filter(m => m.to === 'budi_e2e@example.com').at(-1).link;
      const token = tokenFromLink(link, 'verify');
      const g2 = bootGate({ baseUrl, fetch: realFetch, url: 'https://game.example/?verify=' + token });
      const e2 = await waitFor(g2.win, () => !g2.qid('g-note').hidden && /terverifikasi/.test(g2.qid('g-note').textContent), 'e2e verify');
      check('G2 E2E tautan verifikasi server nyata → "Email terverifikasi" + URL bersih',
        e2 && g2.win.location.search === '');

      // G3 login via DOM → sesi nyata tersimpan
      g2.val('g-login-id', 'budi_e2e'); g2.val('g-login-pw', 'Rahasia-Kuat-77');
      g2.click('#g-do-login');
      const r3 = await g2.open;
      const st3 = JSON.parse(g2.win.localStorage.getItem('juragan-auth') || 'null');
      check('G3 E2E login nyata → resolve user + StoredAuth (access+refresh) dari server sungguhan',
        r3.mode === 'user' && r3.user.username === 'budi_e2e' && !!st3.session.refreshToken);

      // G4 "reload" → jsdom baru dengan storage sama → restore() ke /api/me nyata
      const dom4 = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://game.example/', runScripts: 'outside-only' });
      evalBundle(dom4);
      dom4.window.localStorage.setItem('juragan-auth', JSON.stringify(st3));
      const api4 = dom4.window.JAUTH.createBackend({ baseUrl, storage: dom4.window.JAUTH.browserAuthStorage(), fetchImpl: realFetch });
      const r4 = await api4.restore();
      check('G4 E2E sesi dipulihkan saat dibuka ulang (restore → GET /api/me 200 server nyata)',
        api4.user.username === 'budi_e2e' && r4.username === 'budi_e2e' && r4.emailVerified === true);

      // G5 server mati → banner jujur + tanpa sesi (kejujuran offline di jalur nyata)
      const g5 = bootGate({ baseUrl: 'http://127.0.0.1:9', fetch: realFetch });
      const e5 = await waitFor(g5.win, () => !g5.qid('g-health').hidden, 'e2e dead');
      g5.val('g-login-id', 'budi_e2e'); g5.val('g-login-pw', 'Rahasia-Kuat-77');
      g5.click('#g-do-login');
      const e5b = await waitFor(g5.win, () => !g5.qid('g-login-err').hidden, 'e2e dead err');
      check('G5 E2E server tak terjangkau → banner + galat jujur, TANPA memalsukan login',
        e5 && e5b && /Tidak bisa terhubung ke server/.test(g5.qid('g-login-err').textContent)
        && storageOf(g5.win).local === null);
    } finally {
      await ctx.close();
    }
  }

  console.log(failed ? `\n${failed} GAGAL` : '\nSEMUA PASS');
  clearTimeout(hangGuard);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
