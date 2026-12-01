// Uji browser NYATA (Playwright + chromium headless) untuk dunia v3:
// fase 2 (renderer PixiJS, seleksi, zoom, paritas SVG), fase 3 (aktor
// hidup, spawn/despawn, hujan animasi, ops non-dekoratif), fase 4 (HUD
// resmi, rail kiri, bar bawah jeda/1x/2x/4x, minimap klik, panel
// kontekstual 8 tab, ringkasan harian, notifikasi), fase 5 (mode bangun
// konstruksi; aksi bangunan nyata: upgrade bisnis/aset, promosi, jeda
// produksi, resep, target stok, beli porsi; pindah/rotasi/jual bangunan
// nyata: ghost bangunan terpilih, validasi tileOk, flip, jual 50%;
// EKONOMI PER JAM NYATA: simHour murni terhubung ke jam dunia — paritas
// browser≡node atas fixture yang sama, stempel save jam-nyata
// (KNOWN-ISSUES #29), angka berjalan HUD/panel/kartu, jeda membekukan
// ekonomi; LOGISTIK NYATA: panel armada + servis/beli/optimasi rute
// (game.js 445/683-685) + kurir dunia per pengiriman NYATA (jurnal
// Shipment simHour → spawnDelivery — bukan target dekoratif);
// IDLE/OFFLINE REPORT: tawaran waktu pergi saat boot (offerOffline
// game.js 782, hanya save pemain), klaim = runOffline murni (paritas
// browser≡node), anti-duplikat lastTs, menutup tanpa klaim tetap
// menyimpan hak, rekonsiliasi KEMBALI-tanpa-reload (visibilitychange →
// tawaran saat kembali — KNOWN-ISSUES #34);
// PARITAS PENUH KELOLA: slider harga (#price game.js 414/738), item
// menu (buymenu game.js 665), jadwal operasional (hoursmodal/hopen/
// hclose game.js 675/736), penugasan karyawan (staffmodal/massign
// game.js 668-669) — angka eksak atas fixture + jam dibekukan.
// SAPU SISA ALUR PANEL (KNOWN-ISSUES #41): rekrut kandidat (hire
// game.js 687), pelatihan (train 688), naik level karyawan (lvlstaff
// 689), berhentikan (fire 690 + confirmM), mulai riset (dores 697) +
// percepat (rushres 698), klaim misi (claim 701), pinjaman/cicil
// (loan/repay 691-692, vKeuangan 480) — seksi SDM/Riset/Misi/Keuangan,
// paritas browser≡node atas modul src/ts/company.ts (W79d).
// FASE 6 GERBANG AKUN (W85–W93): boot bersih tanpa sesi → gerbang v3
// (src/app/auth.ts di atas klien src/ts/backend.ts, backend sendiri
// docs/BACKEND.md) muncul SEBELUM dunia; lingkungan uji tanpa API →
// banner "Server tidak terjangkau" jujur + login ketika respons
// bukan-JSON → galat kontrak (guard raw), TANPA sesi (anti fake-auth);
// tamu → dunya + pilihan diingat (reload lewat gerbang); blok akun
// popover pengaturan + gerbang overlay di atas dunia hidup (jeda/
// lanjut dunia), identitas via hook __W3.auth. Jalur login/daftar
// SUNGGUHAN diuji end-to-end di tests/auth.test.js blok G (server
// Fastify + PostgreSQL nyata) — browser di sini tanpa API, jalur
// tamu & galat yang diuji, tidak dipalsukan.
// FASE 6 SUBSISTEM 2 (W94–W101): cloud save versi-atomik + migrasi tamu
// + konflik (src/app/cloud.ts) — fetch di-intersep addInitScript dengan
// mock per kontrak docs/BACKEND.md (aturan PUT baseVersion/409 salinan
// server/src/app.js) supaya daftar+login+migrasi+push/pull+konflik+
// offline teruji di DOM browser SUNGGUHAN atas progres tamu nyata hasil
// suite; blok ini JUJUR berbeda dari W85–W87 (mock vs tanpa API).
// FASE 6 SUBSISTEM 4 (W106–W108): LEADERBOARD — seksi rail "Peringkat"
// di atas endpoint GET /api/leaderboard (nilai dihitung server dari save
// VER 3 terunggah, rumus worth() legacy; mock aturan salinan EKSAK).
// Kejujuran: akun → nilai server + NPC lokal; galat → pesan merah + data
// lama dilabel; tamu → TANPA jaringan + label lokal + ajakan masuk.
// FASE 6 PENUTUP (W110): MIGRASI SAVE LAMA — save VER 3 parsal
// dinormalkan migrateSave (salinan EKSAK migrate() game.js 746 +
// ensureTiles v2.js 55) di boot; cadangan byte-asli ke key
// `…:backup:migrate` (never delete progress); save versi asing v:2
// ditolak jujur TANPA ditimpa (paritas start() legacy).
// FASE 7 SUBSISTEM 1 (W112): TUTORIAL KONTEKSTUAL SKIPPABLE-REPLAYABLE
// — src/ts/tutorial.ts (TUT/tut/tutCard v2.js 30-32 + tutskip/tutreset
// game.js 717-718; +20 permata/langkah; 3 langkah perluasan spec
// camera/upe/auto DI EKOR urutan supaya tut.step save lama tetap
// bermakna); kartu mengapung dengan klik-tembus; panggilan kontekstual
// di aksi nyata: bangun (kconfirm), slider harga (input #price),
// upgrade, beli otomatis, drag kamera, klaim offline (claimOffline).
// FASE 7 SUBSISTEM 2 (W113): MESIN AUDIO — src/ts/audio.ts = salinan
// EKSAK AU/auInit/auApply/tone/auMusic/sfx v2.js 34–44 (paritas node
// dibuktikan tests/audio.test.js: blok sumber legacy ASLI dibaca lalu
// di-eval di VM atas mock perekam — trace identik byte-per-byte);
// wiring browser NYATA: autoplay dihormati (mesin hanya dibuat DI DALAM
// gesture — padanan pointerdown game.js 739), tombol audio + slider
// volume mengelola SAVE (set.mute/set.vol — A_ACT.mute 719 + input
// data-vol 738; stopgap prefs fase 4 / KNOWN-ISSUES #25 selesai), sfx
// per tempat legacy: tap klik aksi (delegasi 729), ok/err toast (v2.js
// 27), coin bangun sukses (kconfirm 716).
// FASE 7 PENUTUP (W114): SAPU AKSI LEGACY TANPA TOMBOL v3 — KNOWN-ISSUES
// #43 TUNTAS: toko permata gemshop 704-706 (chip energi HUD = padanan
// chipc 369), savenow 708 + stempel vSet 568, beli aset buyasset 694
// (katalog seksi Bisnis + mesin pabrik/ternak 429-430 + aset properti
// tampil di dunia tanpa reload), jual lisensi franchise sellfr 703
// (blok Keuangan vFranchise 545-549 + frmodal 702 — membuka misi m9
// yang terbukti terblokir di sim progression), pasar manual bumbu/
// daging + cadangan + pengalih 678-682 (blok Produksi), game baru
// newgame 709 (skenario vSet 569 + confirmM + cadangan byte-asli
// `…:backup:newgame` — never delete progress). Aksi lewat dispatcher
// corpAction → modul murni company/market/newgame.ts (paritas node:
// tests/company|market|newgame.test.js).
// Karena ekonomi kini hidup, blok angka-eksak (W14–W49) berjalan di atas
// jam dunia DIBEKUKAN + state fixture murni (hook loadState — padanan
// window.__T.set S legacy); tombol kecepatan (was W19) diuji di blok
// ekonomi hidup (W55). dist-v3 di-serve lokal → semua diuji di WebGL
// sungguhan. Jalankan: npm run test:world:browser (butuh dist-v3 hasil
// build:vite). FASE 8 — formalisasi keputusan: suite ini TETAP di luar
// rantai `npm test` (rantai = node deterministik tanpa dependensi
// browser/build; gerbang milestone = rantai hijau + suite ini DUA run
// berturut-turut, disiplin yang sudah dipakai sejak fase 4) + harness
// angka profil `npm run profile` (tools/profile.mjs, laporan
// docs/PERFORMANCE-REPORT.md) — W115 memverifikasi hook fase 8.
// FASE 8 SUBSISTEM 2 (W116–W120): INPUT KAMERA LENGKAP + MOBILE —
// modul murni src/ts/camerainput.ts (WASD/panah vektor + deteksi
// klik-ganda jendela+radius) diuji node tests/camerainput.test.js;
// blok ini menguji WIRING browser nyata: plugin pixi-viewport pinch
// (dua jari) + decelerate (inersia) terpasang, tombol WASD/panah →
// SATU ticker (guard mengetik-di-formulir), klik-ganda mouse → fokus
// (petak jalan kosong, luar grid, bangunan terpilih), pinch sentuh
// sintetis dua pointer → zoom masuk; LALU halaman MOBILE terpisah
// (390×844 isMobile+hasTouch, boot gerbang→tamu seperti pemain nyata):
// bottom sheet PEEK (gagak + ringkasan, minimap disembunyikan) ↔
// TERBUKA (panel + minimap, anchor atas bar bawah), ketuk bangunan
// (sentuh NYATA), ketuk gagak = tutup, seret kecil vs seret-tutup
// (DISMISS_PX), ketuk-GANDA → fokus, target sentuh ≥ 40px, tanpa
// overflow, lalu ORIENTASI/matriks spec: lanskap 844×390 (kolom
// gulir layar pendek), tablet 768×1024 (mengambang + pointer:coarse),
// ponsel 360×800 & 430×932.
// FASE 8 SUBSISTEM 3 (W121–W125): PWA + IndexedDB — sw.js vanilla
// (navigasi network-first + aset stale-while-revalidate + /api/* selalu
// jaringan) + manifest + ikon sprite asli (tools/build_pwa.py) di
// dist-v3 via plugin vite pwa-static; SW terdaftar main.ts hanya build
// produksi + http(s) (suite ini melayani hasil build → diuji SUNGGUHAN);
// IndexedDB = cermin pemulihan (src/ts/idb.ts murni — uji node
// tests/idb.test.js atas mock evented): rollover menulis cermin, key
// dihapus → boot memulihkan + tulis-balik byte-identik; OFFLINE
// (emulasi Playwright — perangkat fisik tidak diklaim): reload dilayani
// SW cache → dunia boot + ekonomi maju offline.
// KEJUJURAN LINGKUNGAN (diukur saat pengembangan, lihat KNOWN-ISSUES
// #48): event loop headless tersendat 400–1000 ms per macro-task —
// dblclick NYATA Playwright menghasilkan jarak dua event 'clicked'
// 508–795 ms, TIDAK PERNAH < jendela produksi 350 ms. Maka: (a) wiring
// klik-ganda/ketuk-ganda diuji dengan klik NYATA + jendela diperlebar
// via tuas uji __W3.debug.setDblMs (KONSTANTA 350 ms diuji node
// K1/D2/D6 — pemain nyata selalu default); (b) luncur inersia diuji
// lewat seret PointerEvent SINTETIS BATCH-SINKRON (down+move×6+up dalam
// SATU macro-task) karena jendela internal 100 ms plugin decelerate
// (hardcoded pixi-viewport, bukan konstanta kita) tak terjangkau kadens
// headless dari input nyata; (c) pinch tetap dua PointerEvent sentuh
// sintetis (Playwright tanpa API dua-jari); perangkat/GPU nyata tidak
// pernah diklaim.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist-v3');
const FIXTURE_JSON = fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8');
/** Fixture dengan lastTs segar — boot tanpa tawaran offline (pemain yang
 *  baru saja menutup game). Tanpa ini, boot fixture akan menawarkan klaim
 *  offline pada TIAP reload karena lastTs fixture membeku di waktu
 *  pembuatannya; tawaran waktu-pergi nyata diuji blok W64+ dengan lastTs
 *  tua yang disengaja. Fungsi (bukan konstanta): lastTs dihitung SAAT
 *  dipakai — suite berjalan menit-menit sehingga nilai yang dibekukan di
 *  awal proses akan menjadi "waktu pergi" saat boot berikutnya. */
const freshJson = () => JSON.stringify({ ...JSON.parse(FIXTURE_JSON), lastTs: Date.now() });

/** Save VER 3 PARSAL untuk blok migrasi W110 (fase 6 penutup): fixture
 *  minus seluruh field ternormalisasi migrate() (kontrak
 *  SaveStateOnDisk types.ts) + tipe armada tak dikenal + petak x1
 *  dihapus (uji ensureTiles) + nama/hari khas (buktikan dunia boot dari
 *  save INI, bukan fixture demo) + lastTs segar (tanpa tawaran offline). */
function buildParsalJson() {
  const st = JSON.parse(FIXTURE_JSON);
  for (const k of ['set', 'tut', 'seed', 'wseed', 'speed', 'routeOpt', 'saved', 'localAt', 'cloudAt']) delete st[k];
  st.fleet[0].type = 'mobil3d';
  delete st.biz.find(b => b.id === 'x1').tile;
  st.name = 'PT Warisan Lama';
  st.day = 77;
  st.lastTs = Date.now();
  return JSON.stringify(st);
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

/** Bundel in-memory src/ts/economy.ts (pola tests/manage.test.js) —
 *  reproduksi node untuk paritas browser≡node di blok W51. */
function buildEconomy() {
  const b = esbuild.buildSync({
    entryPoints: [path.join(ROOT, 'src/ts/economy.ts')],
    bundle: true, format: 'iife', globalName: 'JECON', target: 'es2020', write: false, charset: 'utf8', logLevel: 'silent',
  });
  if (b.errors.length) { console.error(b.errors); process.exit(1); }
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(b.outputFiles[0].text, ctx, { filename: 'src/ts/economy.ts' });
  return ctx.JECON;
}

/** Bundel in-memory src/ts/offline.ts — reproduksi node untuk paritas
 *  klaim offline browser≡node di blok W65. */
function buildOffline() {
  const b = esbuild.buildSync({
    entryPoints: [path.join(ROOT, 'src/ts/offline.ts')],
    bundle: true, format: 'iife', globalName: 'JOFF', target: 'es2020', write: false, charset: 'utf8', logLevel: 'silent',
  });
  if (b.errors.length) { console.error(b.errors); process.exit(1); }
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(b.outputFiles[0].text, ctx, { filename: 'src/ts/offline.ts' });
  return ctx.JOFF;
}

/** JSON kanonik (kunci terurut) — banding bebas urutan kunci. */
function canon(v) {
  if (Array.isArray(v)) return v.map(canon);
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v).sort()) o[k] = canon(v[k]); return o; }
  return v;
}

/** Bundel in-memory src/ts/company.ts — reproduksi node untuk paritas
 *  aksi perusahaan browser≡node di blok W79. */
function buildCompany() {
  const b = esbuild.buildSync({
    entryPoints: [path.join(ROOT, 'src/ts/company.ts')],
    bundle: true, format: 'iife', globalName: 'JCORP', target: 'es2020', write: false, charset: 'utf8', logLevel: 'silent',
  });
  if (b.errors.length) { console.error(b.errors); process.exit(1); }
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(b.outputFiles[0].text, ctx, { filename: 'src/ts/company.ts' });
  return ctx.JCORP;
}

let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    console.error('dist-v3 belum dibangun — jalankan npm run build:vite'); process.exit(1);
  }
  const server = http.createServer((req, res) => {
    const p = path.join(DIST, decodeURIComponent(req.url.split('?')[0]).replace(/^\//, '') || 'index.html');
    const f = fs.existsSync(p) && fs.statSync(p).isFile() ? p : path.join(DIST, 'index.html');
    res.setHeader('content-type', MIME[path.extname(f)] || 'application/octet-stream');
    fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/';

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  // fase 9 (QA visual P0-4): kontrol paritas/kamera dev + fps hanya tampil
  // dengan ?debug=1 — suite memakainya, jadi buka halaman mode debug.
  await page.goto(url + '?debug=1', { waitUntil: 'load' });

  /* ---------- fase 6 — gerbang akun di boot (backend sendiri) ---------- */
  await page.waitForSelector('#gate', { timeout: 15000 });
  {
    const gb = await page.evaluate(() => ({
      login: !document.getElementById('g-login').hidden,
      reg: !!document.getElementById('g-to-reg'),
      forgot: !!document.getElementById('g-to-forgot'),
      guest: !document.getElementById('g-guest').disabled,
      remember: document.getElementById('g-remember').checked,
      closeHidden: document.getElementById('g-close').hidden === true,
    }));
    check('W85 gerbang akun di boot bersih (tanpa sesi): tampilan masuk/daftar/lupa/tamu + ingat-saya aktif + TANPA tombol tutup (boot memaksa pilihan)',
      gb.login && gb.reg && gb.forgot && gb.guest && gb.remember && gb.closeHidden);
  }
  await page.waitForFunction(() => !document.getElementById('g-health').hidden, null, { timeout: 8000 });
  {
    const hb = await page.evaluate(() => ({
      text: document.getElementById('g-health').textContent,
      guest: !document.getElementById('g-guest').disabled,
    }));
    check('W86 banner jujur "Server tidak terjangkau" (lingkungan uji tanpa API) + tombol tamu tetap hidup',
      /Server tidak terjangkau/.test(hb.text) && hb.guest, hb.text.slice(0, 46));
  }
  // login ketika "server" menjawab non-JSON (server statis fallback ke
  // index.html): guard raw() backend.ts → galat kontrak jujur, bukan crash.
  await page.fill('#g-login-id', 'budi@example.com');
  await page.fill('#g-login-pw', 'Rahasia-Kuat-77');
  await page.click('#g-do-login');
  await page.waitForFunction(() => !document.getElementById('g-login-err').hidden, null, { timeout: 8000 });
  {
    const le = await page.evaluate(() => ({
      err: document.getElementById('g-login-err').textContent,
      auth: localStorage.getItem('juragan-auth'),
      gate: !!document.getElementById('gate'),
    }));
    check('W87 login saat respons bukan JSON → galat kontrak jujur · gerbang tetap terbuka · TANPA sesi tertulis (anti fake-auth)',
      /bukan JSON yang sah/.test(le.err) && le.auth === null && le.gate, 'err="' + le.err.slice(0, 42) + '"');
  }
  await page.click('#g-guest');

  // tunggu boot penuh: canvas + hook uji __W3 + HUD terisi angka nyata
  // (fps numerik & kas terformat — bukan placeholder "—").
  await page.waitForFunction(() => {
    const c = document.querySelector('#stage canvas');
    const f = (document.getElementById('fps') || {}).textContent || '';
    const cash = (document.getElementById('hudcash') || {}).textContent || '';
    return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test(f) && /^Rp /.test(cash));
  }, null, { timeout: 15000 });
  check('W1 canvas PixiJS hidup di browser nyata', await page.evaluate(() => !!document.querySelector('#stage canvas')));

  {
    const pref = await page.evaluate(() => localStorage.getItem('juragan-indonesia-v3:prefs'));
    check('W88 pilihan tamu TERSIMPAN (prefs.guest) — pemain tamu yang kembali tidak dihalangi gerbang',
      !!pref && JSON.parse(pref).guest === true, pref || '');
  }
  // reload → gerbang terlewati (pilihan tamu diingat), dunia langsung.
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => !!document.getElementById('gate') || !!window.__W3, null, { timeout: 15000 });
  {
    const bm = await page.evaluate(() => ({ gate: !!document.getElementById('gate'), w3: !!window.__W3 }));
    check('W89 reload → gerbang TIDAK muncul lagi (tamu diingat) — dunia langsung hidup',
      bm.w3 === true && bm.gate === false);
  }
  await page.waitForFunction(() => {
    const c = document.querySelector('#stage canvas');
    const f = (document.getElementById('fps') || {}).textContent || '';
    const cash = (document.getElementById('hudcash') || {}).textContent || '';
    return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test(f) && /^Rp /.test(cash));
  }, null, { timeout: 15000 });

  const hud = await page.evaluate(() => ({
    city: document.getElementById('city').textContent,
    count: document.getElementById('count').textContent,
    clock: document.getElementById('hudclock').textContent,
    fps: document.getElementById('fps').textContent,
  }));
  check('W2 HUD scene Sukamaju: kota=' + hud.city + ' bangunan/dekor=' + hud.count + ' jam=' + hud.clock,
    hud.city.includes('Sukamaju') && /^4 \/ \d+$/.test(hud.count) && /^Hari 62 · \d\d:00$/.test(hud.clock));

  // pastikan benar-benar ter-render: konteks WebGL pada canvas
  const gl = await page.evaluate(() => {
    const c = document.querySelector('#stage canvas');
    return !!(c.getContext && (c.getContext('webgl2') || c.getContext('webgl')));
  });
  check('W3 konteks WebGL aktif pada canvas', gl);

  // klik petak resto x1 → panel kontekstual bangunan muncul (input mouse
  // NYATA, koordinat layar via transformasi kamera). Titik klik = TENGAH
  // petak (tpos 3,4 → 400,325), bukan jangkar sprite.
  const pt = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const p = window.__W3.toScreen(400, 325); // tengah petak (3,4)
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.click(pt.x, pt.y);
  await page.waitForTimeout(400);
  const sel = await page.evaluate(() => ({
    name: document.getElementById('selname').textContent,
    info: document.getElementById('selinfo').textContent,
    shown: !document.getElementById('ctx').hidden,
  }));
  check('W4 klik petak x1 memilih bisnis resto', sel.shown && /resto/i.test(sel.name + sel.info) && sel.info.includes('x1'), sel.info);

  // kamera: wheel zoom dua arah tanpa error
  await page.mouse.move(640, 360);
  await page.mouse.wheel(0, -600);
  await page.waitForTimeout(250);
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(250);
  check('W5 zoom wheel tanpa error JS', errors.length === 0, errors.slice(0, 2).join('; '));

  // toggle paritas SVG: scene referensi tergambar dari model yang sama
  await page.click('#toggle');
  await page.waitForTimeout(200);
  const ref = await page.evaluate(() => {
    const svg = document.querySelector('#ref svg.cityref');
    return { svg: !!svg, images: svg ? svg.querySelectorAll('image').length : 0, polys: svg ? svg.querySelectorAll('polygon[data-t]').length : 0 };
  });
  check('W6 toggle paritas SVG: 64 petak + sprite tergambar', ref.svg && ref.polys === 64 && ref.images >= 4, ref.images + ' img');
  await page.click('#toggle');

  check('W7 tidak ada error halaman/konsol', errors.length === 0, errors.slice(0, 2).join('; '));

  /* ---------- fase 3 — dunia hidup ---------- */

  // W8 aktor bergerak real-time (jam animasi delta-time, bukan dekorasi).
  const snap = () => page.evaluate(() => window.__W3.actors()
    .map(a => ({ id: a.id, x: a.x, y: a.y, key: a.key })));
  const s1 = await snap();
  await page.waitForTimeout(600);
  const s2 = await snap();
  const moved = s1.filter(a => {
    const b = s2.find(v => v.id === a.id);
    return b && (Math.abs(b.x - a.x) > 2 || Math.abs(b.y - a.y) > 2);
  }).length;
  check('W8 aktor bergerak real-time (' + moved + ' bergerak dari ' + s1.length + ' aktor)',
    s1.length >= 4 && moved >= 2);

  // W9 spawn/despawn portal (45 dtk model instan).
  const ids1 = (await page.evaluate(() => window.__W3.actors().map(a => a.id)));
  await page.evaluate(() => window.__W3.debug.advance(45));
  await page.waitForTimeout(300);
  const ids2 = (await page.evaluate(() => window.__W3.actors().map(a => a.id)));
  const gone = ids1.filter(id => !ids2.includes(id)).length;
  const added = ids2.filter(id => !ids1.includes(id)).length;
  check('W9 spawn/despawn portal (' + gone + ' hilang, ' + added + ' baru setelah 45 dtk model)',
    gone >= 1 && added >= 1);

  // W10 hujan ANIMASI: pin hari 62 + jam 12 (window hujan asli rumus
  // weatherOf/raining — hari dipin lewat hook karena jam dunia kini
  // berjalan sungguhan selama suite). Gerak diukur dari jarak AKUMULATIF
  // tak terbungkus (rainDist, monotonik) — fase modulo-24 (rainOffset)
  // bisa ter-alias dengan periode wrapnya pada jendela sampel tertentu,
  // itu artefak pengukuran bukan animasi.
  await page.evaluate(() => { window.__W3.debug.setDay(62); window.__W3.debug.setHour(12); });
  await page.waitForTimeout(400);
  const rain1 = await page.evaluate(() => ({
    raining: window.__W3.debug.raining(),
    dist: window.__W3.debug.rainDist(),
  }));
  await page.waitForTimeout(300);
  const rain2 = await page.evaluate(() => window.__W3.debug.rainDist());
  const dmoved = rain2 - rain1.dist;
  check('W10 hujan animasi (raining=' + rain1.raining + ', pola maju ' + dmoved.toFixed(1) + ' px dalam 300 ms)',
    rain1.raining === true && dmoved >= 15);

  // W11 operasi non-dekoratif: 2 menit model di jam 12 → pelanggan
  // dilayani. Kurir kini HANYA per pengiriman NYATA (fase 5.3 langkah 2 —
  // armada fixture rusak semua → tidak ada kiriman → tidak ada kurir);
  // pengiriman kurir nyata diuji terpisah di blok logistik W61.
  await page.evaluate(() => window.__W3.debug.advance(120));
  await page.waitForTimeout(300);
  const ops = await page.evaluate(() => window.__W3.ops('x1'));
  check('W11 pelanggan nyata (resto x1: served ' + ops.served + ', antre ' + ops.queue + ')',
    ops.served >= 1 || ops.queue >= 1);

  // W12 panel bangunan tab Operasi menampilkan angka hidup.
  const pt2 = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const p = window.__W3.toScreen(400, 325);
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.click(pt2.x, pt2.y);
  await page.waitForTimeout(150);
  await page.click('#ctx [data-tab="operasi"]');
  await page.waitForTimeout(650); // blok HUD 500 ms memuat baris ops
  const selops = await page.evaluate(() => (document.getElementById('selops') || {}).textContent);
  check('W12 tab Operasi memuat angka hidup ("' + selops + '")',
    /dilayani \d+ · antre \d+ · di dalam \d+/.test(selops || ''));

  // Ekonomi jam-nyata (fase 5 subsistem 3) kini berjalan di atas jam dunia —
  // beberapa jam sudah berjalan selama blok aktor hidup di atas (jam 0–6:
  // semua bisnis tutup, hanya stamina yang bergeser). Bekukan jam dunia
  // lalu pulihkan state ke fixture murni lewat hook injeksi (padanan
  // window.__T.set S legacy, tests/smoke+balance) supaya blok angka-eksak
  // di bawah tetap deterministik; ekonomi hidup diuji lengkap di W50+.
  await page.click('#bbar [data-speed="0"]');
  await page.evaluate(j => window.__W3.debug.loadState(j), FIXTURE_JSON);
  await page.waitForTimeout(300);

  // W13 screenshot dunia hidup + tanpa error sejauh ini.
  const shot = path.join(ROOT, 'build', 'world-v3-living.png');
  await fs.promises.mkdir(path.dirname(shot), { recursive: true });
  await page.screenshot({ path: shot });
  const buf = await fs.promises.readFile(shot);
  const iw = buf.readUInt32BE(16), ih = buf.readUInt32BE(20);
  console.log('screenshot:', path.relative(ROOT, shot));
  check('W13 screenshot dunia hidup ' + iw + '×' + ih + ' (' + Math.round(buf.length / 1024) + ' KB), tanpa error',
    iw === 1280 && ih === 720 && buf.length > 50 * 1024 && errors.length === 0,
    errors.slice(0, 2).join('; '));

  /* ---------- fase 4 — HUD/rail/minimap/panel ---------- */

  // W14 HUD resmi: nilai asli save fixture (nama/lvl/kas/energi/jam/cuaca/
  // suhu + lencana notifikasi 4).
  const h4 = await page.evaluate(() => {
    const g = id => (document.getElementById(id) || {}).textContent || '';
    return {
      name: g('hudname'), lvl: g('hudlvl'), cash: g('hudcash'), energy: g('hudenergy'),
      clock: g('hudclock'), wx: g('hudwx'), badge: g('hudbadge'),
      xp: (document.getElementById('hudxp') || {}).style ? document.getElementById('hudxp').style.width : '0',
    };
  });
  check('W14 HUD nilai save nyata: ' + h4.name + ' · ' + h4.lvl + ' · ' + h4.cash + ' · ' + h4.wx,
    h4.name === 'Juragan Muda Group' && h4.lvl.includes('Lv 31') && h4.cash === 'Rp 658.351.013'
    && h4.energy === '120 / 120' && /^Hari 6[23] · \d\d:00$/.test(h4.clock) && /°C/.test(h4.wx)
    && h4.badge === '4' && parseFloat(h4.xp) > 0);

  // W15 rail kiri: seksi Bisnis memuat 6 bisnis; klik baris resto →
  // kamera fokus ke petaknya + bangunan terpilih + panel bangunan.
  await page.click('#rail [data-rail="bisnis"]');
  await page.waitForTimeout(250);
  const sec = await page.evaluate(() => ({
    title: document.getElementById('ctxtitle').textContent,
    rows: document.querySelectorAll('#ctxbody [data-pick]').length,
    shown: !document.getElementById('ctx').hidden,
  }));
  check('W15 rail Bisnis: panel 6 baris (' + sec.title + ')', sec.shown && sec.title === 'Bisnis' && sec.rows === 6);

  await page.click('#ctxbody [data-pick="x1"]');
  await page.waitForTimeout(500); // animasi kamera 300 ms
  const focus = await page.evaluate(() => ({
    sel: (window.__W3.selected() || {}).id,
    name: document.getElementById('selname').textContent,
    cx: window.__W3.viewport.center.x, cy: window.__W3.viewport.center.y,
  }));
  check('W16 klik baris → kamera fokus + terpilih (sel=' + focus.sel + ', kamera ' +
    Math.round(focus.cx) + ',' + Math.round(focus.cy) + ')',
    focus.sel === 'x1' && focus.name === 'Resto Ayam Sukamaju'
    && Math.hypot(focus.cx - 400, focus.cy - 325) < 140);

  // W17 panel bangunan: 8 tab lokal, konten khas per tab. (Marker tab
  // harga = "Harga jual per" — salinan btab harga legacy game.js 414 sejak
  // fase 5 paritas penuh; penugasan karyawan kini massign nyata.)
  const tabExpect = [
    ['ringkas', 'Reputasi'], ['operasi', 'Aktivitas hidup'], ['karyawan', 'Pak Bowo'],
    ['inventaris', 'Stok ayam goreng'], ['harga', 'Harga jual per'], ['pemasaran', 'Promosi'],
    ['perawatan', 'Sewa & operasional'], ['keuangan', '5 hari terakhir'],
  ];
  let tabsOk = true, tabInfo = '';
  for (const [tab, marker] of tabExpect) {
    await page.click('#ctx [data-tab="' + tab + '"]');
    await page.waitForTimeout(120);
    const body = await page.evaluate(() => document.getElementById('ctxbody').textContent);
    if (!body.includes(marker)) { tabsOk = false; tabInfo = tab + ' tidak memuat "' + marker + '"'; break; }
  }
  check('W17 8 tab kontekstual bangunan ( lokal, tanpa rebuild dunia)', tabsOk, tabInfo);

  // W18 minimap: 64 petak + titik milik pemain + persegi kamera; zoom
  // mengubah persegi; klik petak resto → kamera ke sana + seleksi.
  const mm1 = await page.evaluate(() => {
    const svg = document.querySelector('#mmap svg');
    return {
      polys: svg ? svg.querySelectorAll('polygon').length : 0,
      dots: svg ? svg.querySelectorAll('.mdot').length : 0,
      cam: (svg && svg.querySelector('#camrect')) ? svg.querySelector('#camrect').getAttribute('width') : null,
    };
  });
  await page.mouse.move(640, 360);
  await page.mouse.wheel(0, -700); // zoom in → bounds kamera mengecil
  await page.waitForTimeout(300);
  const mm2 = await page.evaluate(() => document.querySelector('#mmap #camrect').getAttribute('width'));
  check('W18a minimap: ' + mm1.polys + ' petak, ' + mm1.dots + ' titik milik, persegi kamera ' + mm1.cam + '→' + mm2 + ' setelah zoom',
    mm1.polys >= 64 && mm1.dots >= 4 && mm1.cam !== null && mm1.cam !== mm2);

  const mmClick = await page.evaluate(() => {
    const r = document.querySelector('#mmap svg').getBoundingClientRect();
    return { x: r.left + 400 / 900 * r.width, y: r.top + 325 / 640 * r.height };
  });
  await page.mouse.click(mmClick.x, mmClick.y);
  await page.waitForTimeout(450);
  const mmSel = await page.evaluate(() => ({
    sel: (window.__W3.selected() || {}).id,
    name: document.getElementById('selname').textContent,
    cx: window.__W3.viewport.center.x, cy: window.__W3.viewport.center.y,
  }));
  check('W18b klik minimap petak resto → kamera & seleksi (sel=' + mmSel.sel + ', kamera ' +
    Math.round(mmSel.cx) + ',' + Math.round(mmSel.cy) + ')',
    mmSel.sel === 'x1' && Math.hypot(mmSel.cx - 400, mmSel.cy - 325) < 160);
  await page.mouse.wheel(0, 700); // kembalikan zoom
  await page.waitForTimeout(250);

  // (W19 — tombol kecepatan DIPINDAH ke blok ekonomi hidup W55: dengan
  // ekonomi jam-nyata menyala, kecepatan waktu kini menggerakkan ekonomi
  // juga; blok angka-eksak di bawah butuh jam terjeda.)

  // W20 ringkasan harian collapse: laba hari ini + kemarin dari save.
  await page.click('#sumtoggle');
  await page.waitForTimeout(150);
  const sum = await page.evaluate(() => ({
    open: document.getElementById('sum').classList.contains('open'),
    body: document.getElementById('sumbody').textContent,
  }));
  check('W20 ringkasan harian: kemarin hari 61 terlihat ("' + sum.body.slice(0, 80).replace(/\s+/g, ' ') + '…")',
    sum.open && sum.body.includes('Kemarin (hari 61)') && sum.body.includes('Rp'));

  // W21 notifikasi: lonceng badge 4; popover memuat peringatan + berita;
  // klik peringatan armada → seksi Logistik terbuka.
  await page.click('#bell');
  await page.waitForTimeout(200);
  const notes = await page.evaluate(() => ({
    shown: !document.getElementById('notes').hidden,
    alerts: document.querySelectorAll('#notes [data-gorail]').length,
    text: document.getElementById('notes').textContent,
  }));
  check('W21a lonceng: ' + notes.alerts + ' peringatan + berita',
    notes.shown && notes.alerts === 4 && notes.text.includes('Berita')
    && notes.text.includes('4 kendaraan perlu perawatan'));
  await page.click('#notes [data-gorail="logistik"]');
  await page.waitForTimeout(200);
  const goTo = await page.evaluate(() => ({
    hidden: document.getElementById('notes').hidden,
    title: document.getElementById('ctxtitle').textContent,
    live: !!document.getElementById('live-deliv'),
  }));
  check('W21b klik peringatan → seksi Logistik (panel "' + goTo.title + '")',
    goTo.hidden && goTo.title === 'Logistik' && goTo.live);

  // W22 katalog Bangun (bar bawah): 11 tipe + harga katalog × sewa kota.
  await page.click('#bbar [data-bb="build"]');
  await page.waitForTimeout(200);
  const build = await page.evaluate(() => ({
    title: document.getElementById('ctxtitle').textContent,
    rows: document.querySelectorAll('#ctxbody .row').length,
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W22 bar bawah Bangun: katalog ' + build.rows + ' tipe dengan harga',
    build.title === 'Bangun' && build.rows === 11 && build.text.includes('Rp 66,0 jt'));

  // W23 pintasan bar bawah: Laporan → seksi Keuangan; Kelola dengan
  // bangunan terpilih → tab Operasi.
  await page.click('#bbar [data-bb="reports"]');
  await page.waitForTimeout(200);
  const rep = await page.evaluate(() => document.getElementById('ctxtitle').textContent);
  check('W23a Laporan → panel Keuangan ("' + rep + '")', rep === 'Keuangan');
  const selId = await page.evaluate(() => (window.__W3.selected() || {}).id);
  await page.click('#bbar [data-bb="manage"]');
  await page.waitForTimeout(200);
  const mg = await page.evaluate(() => ({
    tab: (document.querySelector('#ctx [data-tab].on') || {}).dataset ? document.querySelector('#ctx [data-tab].on').dataset.tab : null,
    sel: (window.__W3.selected() || {}).id,
  }));
  check('W23b Kelola: seleksi tetap + langsung ke tab Operasi (sel=' + selId + ', tab=' + mg.tab + ')',
    mg.tab === 'operasi' && selId === 'x1');

  // W24 tombol Pindah kini NYATA (fase 5 subsistem pindah/rotasi/jual).
  const moveBtn = await page.evaluate(() => {
    const b = document.querySelector('#bbar [data-bb="move"]');
    return { exists: !!b, disabled: b ? b.disabled : null, title: b ? b.title : '' };
  });
  check('W24 Pindah aktif jujur (subsistem pindah/rotasi/jual fase 5)',
    moveBtn.exists && moveBtn.disabled === false && /pindah/i.test(moveBtn.title));

  // W25 audio & fullscreen tanpa error — fase 7: tombol kini mesin
  // SUNGGUHAN (A_ACT.mute 719: toggle set.mute → auInit → auApply); dua
  // klik → kembali ke kondisi awal (fixture bermute).
  await page.click('#bbar #audiobtn');
  const audio = await page.evaluate(() => ({
    t: document.getElementById('audiobtn').textContent,
    st: document.getElementById('g-audiostate').textContent,
  }));
  await page.click('#bbar #audiobtn');
  check('W25 audio toggle mati→hidup ("' + audio.t + '"/' + audio.st + ') tanpa error',
    (audio.t === '🔇' || audio.t === '🔊') && errors.length === 0);
  await page.click('#bbar #fscrbtn');
  await page.waitForTimeout(400);
  await page.keyboard.press('Escape');

  // W26 screenshot cangkang fase 4 penuh (HUD + rail + panel + minimap).
  const shot4 = path.join(ROOT, 'build', 'world-v3-hud.png');
  await page.screenshot({ path: shot4 });
  const buf4 = await fs.promises.readFile(shot4);
  console.log('screenshot:', path.relative(ROOT, shot4));
  check('W26 screenshot cangkang fase 4 ' + buf4.readUInt32BE(16) + '×' + buf4.readUInt32BE(20) +
    ' (' + Math.round(buf4.length / 1024) + ' KB), tanpa error sepanjang suite',
    buf4.readUInt32BE(16) === 1280 && buf4.readUInt32BE(20) === 720 && buf4.length > 60 * 1024 && errors.length === 0,
    errors.slice(0, 3).join('; '));

  // W27 verifikasi piksel cangkang (disiplin fase 2/3, tanpa mata): decode
  // screenshot di canvas — strip HUD harus cream palet, area dunia di tengah
  // harus BUKAN cream (dunia tetap primer, bukan halaman admin).
  const px = await page.evaluate(async url => {
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const at = (x, y) => { const d = g.getImageData(x, y, 1, 1).data; return [d[0], d[1], d[2]]; };
    return { hud: at(640, 27), world: at(640, 420), rail: at(28, 300) };
  }, 'data:image/png;base64,' + buf4.toString('base64'));
  const isCream = p => p[0] >= 225 && p[1] >= 222 && p[2] >= 212;
  const diff = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
  check('W27 piksel cangkang: HUD cream [' + px.hud + '] · rail cream [' + px.rail +
    '] · dunia tengah beda [' + px.world + ']',
    isCream(px.hud) && isCream(px.rail) && (diff(px.world, px.hud) > 14 || !isCream(px.world)));

  /* ---------- fase 5 — subsistem 1: mode bangun (konstruksi) ---------- */

  // Kamera ke posisi deterministik dulu (suite fase 4 meninggalkan zoom
  // di batas clamp — petak uji harus di dalam layar berapa pun zoomnya).
  await page.click('#reset');
  await page.waitForTimeout(400);

  // W28 tombol Bangun: masuk mode (grid bantuai HANYA saat mode), katalog
  // 11 tipe kini klik-able dan memakai urutan BUILDABLE legacy.
  await page.click('#bbar [data-bb="build"]');
  await page.waitForTimeout(250);
  const bm0 = await page.evaluate(() => ({
    b: window.__W3.build(),
    rows: document.querySelectorAll('#ctxbody [data-build]').length,
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W28 Bangun → mode aktif + grid menyala (katalog ' + bm0.rows + ' tipe klik-able)',
    bm0.b.active === true && bm0.b.grid === true && bm0.b.type === null
    && bm0.rows === 11 && bm0.text.includes('Rp 66,0 jt') && bm0.text.includes('bebas biaya'));

  // W29 pilih Warung Nasi → ghost mengikuti pointer; petak (0,0) hijau.
  await page.click('#ctxbody [data-build="warung"]');
  const t00 = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const p = window.__W3.toScreen(450, 150); // tengah petak (0,0)
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.move(t00.x, t00.y);
  await page.waitForTimeout(200);
  const bm1 = await page.evaluate(() => window.__W3.build());
  check('W29 ghost warung mengikuti hover: petak (0,0) valid hijau',
    bm1.type === 'warung' && bm1.hover && bm1.hover.i === 0 && bm1.hover.j === 0 && bm1.hoverOk === true,
    JSON.stringify(bm1));

  // petak jalan → merah (validasi jalan, bukan cuma terisi).
  const roadPt = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const w = window.__W3.toScreen(650, 250); // tengah petak (4,0) tpos → kolom jalan i=4
    return { x: r.left + w.x, y: r.top + w.y };
  });
  await page.mouse.move(roadPt.x, roadPt.y);
  await page.waitForTimeout(200);
  const bmRoad = await page.evaluate(() => window.__W3.build());
  check('W30 hover petak jalan (4,0) → merah (hoverOk=false)',
    bmRoad.hover && bmRoad.hover.i === 4 && bmRoad.hover.j === 0 && bmRoad.hoverOk === false,
    JSON.stringify(bmRoad.hover) + ' ok=' + bmRoad.hoverOk);

  // W31 klik petak valid → kartu KONFIRMASI dengan angka legacy
  // (Rp 33 jt = openCost warung × rent 1.1; kas setelah Rp 625.351.013).
  await page.mouse.click(t00.x, t00.y);
  await page.waitForTimeout(250);
  const conf = await page.evaluate(() => ({
    b: window.__W3.build(),
    text: document.getElementById('ctxbody').textContent,
    hasConfirm: !!document.getElementById('buildconfirm'),
    hasCancel: !!document.getElementById('buildcancel'),
  }));
  check('W31 klik petak → konfirmasi: ' + (conf.text.match(/Rp [0-9,.]+ ?[jtM]?/g) || []).slice(0, 3).join(' · '),
    conf.b.pending && conf.b.pending.type === 'warung' && conf.b.pending.i === 0 && conf.b.pending.j === 0
    && conf.hasConfirm && conf.hasCancel
    && conf.text.includes('Konfirmasi bangun') && conf.text.includes('Rp 33,0 jt')
    && conf.text.includes('Rp 625.351.013') && conf.text.includes('petak (1,1)'),
    conf.text.slice(0, 90).replace(/\s+/g, ' '));

  // W32 batal = GRATIS: state tak tersentuh (pembatalan bebas biaya).
  const beforeCancel = await page.evaluate(() => window.__W3.snap());
  await page.click('#buildcancel');
  await page.waitForTimeout(200);
  const afterCancel = await page.evaluate(() => ({
    b: window.__W3.build(), snap: window.__W3.snap(),
  }));
  check('W32 batal gratis: tanpa charge (kas ' + afterCancel.snap.cash + ', energi ' + afterCancel.snap.energy + ')',
    afterCancel.b.pending === null && afterCancel.b.active === true   // mode tetap, target dilepas
    && afterCancel.snap.cash === beforeCancel.cash && afterCancel.snap.energy === beforeCancel.energy
    && afterCancel.snap.biz === beforeCancel.biz);

  // W33 konfirmasi nyata: charge atomik + sprite baru + animasi konstruksi
  // + seleksi + minimap, TANPA rebuild scene penuh.
  await page.mouse.click(t00.x, t00.y);
  await page.waitForTimeout(200);
  await page.click('#buildconfirm');
  const built = await page.evaluate(() => ({
    b: window.__W3.build(),
    snap: window.__W3.snap(),
    sel: (window.__W3.selected() || {}).id,
    ents: window.__W3.scene.entities.length,
    atTile: (window.__W3.scene.entities.find(e => e.tile && e.tile.i === 0 && e.tile.j === 0) || {}).id,
    name: (document.getElementById('selname') || {}).textContent,
    hudCash: (document.getElementById('hudcash') || {}).textContent,
    dots: document.querySelectorAll('#mmap .mdot').length,
    count: (document.getElementById('count') || {}).textContent,
  }));
  await page.waitForTimeout(750); // animasi konstruksi 0.45 s selesai
  const settled = await page.evaluate(() => window.__W3.build());
  check('W33a charge atomik: kas −33 jt → ' + built.hudCash + ', energi ' + built.snap.energy +
    ', bisnis ke-' + built.snap.biz,
    Math.abs(built.snap.cash - (658351012.92 - 33e6)) < 1
    && built.snap.energy === 100 && built.snap.biz === 7 && built.snap.uid === 267
    && built.hudCash === 'Rp 625.351.013'
    && built.snap.news0 === 'Warung Nasi baru dibangun di Kota Sukamaju!');
  check('W33b bangunan tampil & TERPILIH tanpa rebuild: entitas di (0,0) id=' + built.atTile +
    ', panel "' + built.name + '", minimap ' + built.dots + ' titik (' + built.count + ')',
    built.sel === 'x266' && built.atTile === 'x266' && built.ents === 5
    && built.name === 'Warung Nasi Sukamaju' && built.dots === 5 && /^5 \/ \d+$/.test(built.count));
  check('W33c animasi konstruksi berjalan lalu selesai (spawning ' + built.b.spawning +
    ' → ' + settled.spawning + ', placed=' + settled.placed + '), mode tetap aktif seperti kconfirm legacy',
    built.b.spawning === true && settled.spawning === false && settled.placed === 1
    && settled.active === true && settled.type === 'warung' && settled.pending === null);

  // W34 screenshot mode bangun (ghost + grid + konfirmasi telah dipakai).
  const t55 = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const p = window.__W3.toScreen(450, 400); // petak (5,5) kosong
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.move(t55.x, t55.y);
  await page.waitForTimeout(250);
  const shot5 = path.join(ROOT, 'build', 'world-v3-build.png');
  await page.screenshot({ path: shot5 });
  const buf5 = await fs.promises.readFile(shot5);
  console.log('screenshot:', path.relative(ROOT, shot5));
  check('W34 screenshot mode bangun ' + buf5.readUInt32BE(16) + '×' + buf5.readUInt32BE(20) +
    ' (' + Math.round(buf5.length / 1024) + ' KB), tanpa error',
    buf5.readUInt32BE(16) === 1280 && buf5.readUInt32BE(20) === 720 && buf5.length > 50 * 1024 && errors.length === 0,
    errors.slice(0, 2).join('; '));
  await page.keyboard.press('Escape'); // keluar mode bangun (batal gratis)

  // W35 kebijakan save: demo fixture TIDAK menimpa save pemain —
  // localStorage tetap kosong di profil segar; penuliman hanya untuk
  // save pemain VER 3 asli (dibuktikan W36).
  const saveMode = await page.evaluate(() => ({
    stats: window.__W3.save(),
    ls: localStorage.getItem('juragan-indonesia-v3'),
  }));
  check('W35 demo fixture tidak menulis save pemain (origin=' + saveMode.stats.origin +
    ', tulisan=' + saveMode.stats.writes + ', localStorage ' + (saveMode.ls === null ? 'kosong' : 'ADA') + ')',
    saveMode.stats.origin === 'fixture' && saveMode.stats.writes === 0 && saveMode.ls === null);

  // W36 jalur save sungguhan: seed localStorage dengan save VER 3 (fixture,
  // lastTs segar supaya boot bersih tanpa tawaran offline), reload, bangun,
  // lalu save pemain terbarui dengan bisnis + kas baru.
  await page.evaluate(
    j => localStorage.setItem('juragan-indonesia-v3', j),
    freshJson());
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => {
    const c = document.querySelector('#stage canvas');
    const f = (document.getElementById('fps') || {}).textContent || '';
    const cash = (document.getElementById('hudcash') || {}).textContent || '';
    return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test(f) && /^Rp /.test(cash));
  }, null, { timeout: 15000 });
  // Bekukan jam + pulihkan state ke fixture murni (padanan blok fase-4 di
  // atas): boot menjalankan beberapa jam dunia (jam tertutup — stamina
  // bergeser) sedangkan W36b–W49 mengasikan angka eksak dari titik nol.
  await page.click('#bbar [data-speed="0"]');
  await page.evaluate(j => window.__W3.debug.loadState(j), FIXTURE_JSON);
  await page.waitForTimeout(200);
  const originLoaded = await page.evaluate(() => window.__W3.save());
  check('W36a save pemain VER 3 termuat (origin=' + originLoaded.origin + ')',
    originLoaded.origin === 'local');
  await page.click('#bbar [data-bb="build"]');
  await page.waitForTimeout(200);
  await page.click('#ctxbody [data-build="warung"]');
  await page.waitForTimeout(150);
  const t00b = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const p = window.__W3.toScreen(450, 150);
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.click(t00b.x, t00b.y);
  await page.waitForTimeout(200);
  await page.click('#buildconfirm');
  await page.waitForTimeout(400);
  const persisted = await page.evaluate(() => {
    const stats = window.__W3.save();
    const raw = localStorage.getItem('juragan-indonesia-v3');
    const s = raw ? JSON.parse(raw) : null;
    return {
      stats, cash: s && s.cash, biz: s && s.biz.length, uid: s && s.uid,
      tile: s ? s.biz[s.biz.length - 1].tile : null, saved: s && s.saved,
      news: s && s.news[0] && s.news[0].t,
    };
  });
  check('W36b bangun di atas save pemain → localStorage terbarui: kas ' +
    Math.round(persisted.cash) + ', bisnis ' + persisted.biz + ', uid ' + persisted.uid +
    ', petak ' + JSON.stringify(persisted.tile) + ', stempel ' + JSON.stringify(persisted.saved),
    persisted.stats.origin === 'local' && persisted.stats.writes === 1
    && Math.abs(persisted.cash - (658351012.92 - 33e6)) < 1
    && persisted.biz === 7 && persisted.uid === 267
    && JSON.stringify(persisted.tile) === JSON.stringify({ i: 0, j: 0 })
    && !!persisted.saved && persisted.saved.d === 62 && persisted.saved.h === 0
    && persisted.news === 'Warung Nasi baru dibangun di Kota Sukamaju!');

  /* ---------- fase 5 — subsistem 2: aksi bangunan nyata ---------- */
  // W36 meninggalkan: save pemain termuat (origin local, tulisan 1),
  // warung dibangun di (0,0) & TERPILIH, mode bangun masih aktif,
  // kas 625.351.012,92, energi 100. Semua aksi berikut memakai rumus
  // legacy yang sama dengan tests/manage.test.js (angka acuan sama).

  // keluar sisa mode bangun dulu (batal gratis), kamera ke posisi uji.
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await page.click('#reset');
  await page.waitForTimeout(400);

  // W38 tombol Upgrade bar bawah mendarat di panel resto (tab Ringkas)
  // dengan tombol aksi nyata → charge atomik 132 jt + 10 energi.
  const ptResto = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const p = window.__W3.toScreen(400, 325); // tengah petak (3,4) resto x1
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.click(ptResto.x, ptResto.y);
  await page.waitForTimeout(300);
  await page.click('#bbar [data-bb="upgrade"]');
  await page.waitForTimeout(250);
  const upPanel = await page.evaluate(() => ({
    sel: (window.__W3.selected() || {}).id,
    hasBtn: !!document.querySelector('[data-act="upgrade"]'),
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W38a Upgrade → panel resto: "Upgrade ke Lv 5 · Rp 132 jt · 10 energi" (upbiz legacy)',
    upPanel.sel === 'x1' && upPanel.hasBtn
    && upPanel.text.includes('Upgrade ke Lv 5 · Rp 132 jt · 10 energi'));
  const beforeUp = await page.evaluate(() => window.__W3.snap());
  await page.click('[data-act="upgrade"]');
  await page.waitForTimeout(300);
  const upDone = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    hudEnergy: document.getElementById('hudenergy').textContent,
    text: document.getElementById('ctxbody').textContent,
    msg: (document.querySelector('#ctxbody .note.gn') || {}).textContent,
  }));
  check('W38b upgrade nyata: kas −132 jt → ' + upDone.hudCash + ', energi ' + upDone.hudEnergy +
    ', Lv. 5; TANPA news (upbiz legacy memang tanpa news)',
    Math.abs(upDone.snap.cash - (625351012.92 - 132e6)) < 1
    && upDone.snap.energy === 90 && upDone.hudCash === 'Rp 493.351.013'
    && upDone.text.includes('Lv. 5')
    && upDone.snap.news === beforeUp.news
    && !!upDone.msg && /naik ke Lv 5/.test(upDone.msg),
    'kas=' + Math.round(upDone.snap.cash));

  // W39 kelola stok resto (padanan stockmodal legacy) di tab Inventaris:
  // target ±50 clamp 50..3000, toggle beli otomatis, beli 200 porsi.
  await page.click('[data-tab="inventaris"]');
  await page.waitForTimeout(250);
  const inv0 = await page.evaluate(() => document.getElementById('ctxbody').textContent);
  check('W39a inventaris resto: target 350 (dihitung ulang saat upgrade), tombol target/otomatis/porsi tampil',
    inv0.includes('350 porsi') && inv0.includes('Target +50')
    && inv0.includes('Beli 200 porsi supplier · Rp 2,1 jt'));
  await page.click('[data-act="target"][data-arg="50"]');
  await page.waitForTimeout(200);
  const tgt = await page.evaluate(() => document.getElementById('ctxbody').textContent);
  check('W39b target +50 → 400 porsi (clamp legacy 50..3000)',
    tgt.includes('400 porsi') && tgt.includes('Target stok 400 porsi'));
  await page.click('[data-act="autobuy"]');
  await page.waitForTimeout(200);
  const autoTgl = await page.evaluate(() => document.getElementById('ctxbody').textContent);
  check('W39c beli otomatis toggle → "Mati" (autobuy legacy, tanpa biaya)',
    autoTgl.includes('Mati') && autoTgl.includes('Beli otomatis mati'));
  await page.click('[data-act="buyporsi"]');
  await page.waitForTimeout(250);
  const porsi = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W39d beli 200 porsi nyata: kas −2.102.200 → ' + porsi.hudCash + ', stok 110→310',
    Math.abs(porsi.snap.cash - (625351012.92 - 132e6 - 2102200)) < 1
    && porsi.hudCash === 'Rp 491.248.813'
    && porsi.text.includes('310 porsi') && porsi.text.includes('200 porsi dikirim'));

  // W40 pabrik (kota lain — panel tanpa fokus kamera, jujur "di luar kota
  // ini"): jeda/lanjut produksi + pilih resep.
  await page.click('#rail [data-rail="bisnis"]');
  await page.waitForTimeout(250);
  await page.click('#ctxbody [data-pick="x5"]');
  await page.waitForTimeout(300);
  await page.click('[data-tab="operasi"]');
  await page.waitForTimeout(250);
  await page.click('[data-act="pause"]');
  await page.waitForTimeout(250);
  const pausedTxt = await page.evaluate(() => ({
    btn: (document.querySelector('[data-act="pause"]') || {}).textContent,
    msg: (document.querySelector('#ctxbody .note.gn') || {}).textContent,
  }));
  check('W40a jeda produksi pabrik: tombol jadi "Lanjutkan produksi" (pause legacy, tanpa biaya)',
    pausedTxt.btn === 'Lanjutkan produksi' && /dijeda/.test(pausedTxt.msg || ''));
  await page.click('[data-act="pause"]');
  await page.waitForTimeout(250);
  const resumedTxt = await page.evaluate(() => ({
    btn: (document.querySelector('[data-act="pause"]') || {}).textContent,
  }));
  check('W40b lanjutkan kembali: tombol "Jeda produksi" (state kembali false)', resumedTxt.btn === 'Jeda produksi');
  await page.click('[data-tab="inventaris"]');
  await page.waitForTimeout(250);
  const rec0 = await page.evaluate(() => ({
    rows: document.querySelectorAll('#ctxbody [data-act="recipe"]').length,
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W40c pabrik inventaris: 3 resep klik-able, resep terpakai bertanda "Dipakai"',
    rec0.rows === 3 && rec0.text.includes('Dipakai'));
  await page.click('[data-act="recipe"][data-arg="ag"]');
  await page.waitForTimeout(250);
  const rec1 = await page.evaluate(() => document.getElementById('ctxbody').textContent);
  check('W40d pilih resep ayam goreng: "Resep Pabrik Cirebon: ayam goreng" + baris aktif',
    /Resep Pabrik Cirebon: ayam goreng/.test(rec1) && rec1.includes('Ayam goreng untuk restoran'));

  // W41 promosi kopi (shop): biaya = PENGELUARAN pemasaran, bukan capex.
  await page.click('#rail [data-rail="bisnis"]');
  await page.waitForTimeout(250);
  await page.click('#ctxbody [data-pick="x2"]');
  await page.waitForTimeout(300);
  await page.click('[data-tab="pemasaran"]');
  await page.waitForTimeout(250);
  const promo0 = await page.evaluate(() => document.getElementById('ctxbody').textContent);
  check('W41a pemasaran kopi: "Jalankan promosi · Rp 2,0 jt · 10 energi" (promo legacy 1 jt × lv)',
    promo0.includes('Jalankan promosi · Rp 2,0 jt · 10 energi'));
  await page.click('[data-act="promo"]');
  await page.waitForTimeout(250);
  const promo1 = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    hudEnergy: document.getElementById('hudenergy').textContent,
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W41b promosi aktif: kas −2 jt → ' + promo1.hudCash + ', energi ' + promo1.hudEnergy +
    ', "Aktif · 24 jam lagi"',
    Math.abs(promo1.snap.cash - (625351012.92 - 132e6 - 2102200 - 2e6)) < 1
    && promo1.hudCash === 'Rp 489.248.813' && promo1.hudEnergy === '80 / 120'
    && promo1.text.includes('Aktif · 24 jam lagi'));
  await page.click('[data-act="promo"]');
  await page.waitForTimeout(250);
  const promo2 = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W41c promosi kedua ditolak tanpa biaya: "Promosi masih berjalan.", kas tak berubah',
    promo2.text.includes('Promosi masih berjalan.') && promo2.snap.cash === promo1.snap.cash);

  // W42 upgrade aset: pilih gudang (petak 3,2) → upasset 120 jt.
  const ptGudang = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const p = window.__W3.toScreen(500, 275); // tengah petak (3,2) gudang x23
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.click(ptGudang.x, ptGudang.y);
  await page.waitForTimeout(300);
  const gud0 = await page.evaluate(() => ({
    hasBtn: !!document.querySelector('[data-act="upasset"]'),
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W42a gudang terpilih: "Upgrade aset · Rp 120 jt" (upasset legacy 100 jt × .6 × lv2)',
    gud0.hasBtn && gud0.text.includes('Upgrade aset · Rp 120 jt'));
  await page.click('[data-act="upasset"]');
  await page.waitForTimeout(300);
  const gud1 = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W42b upgrade aset nyata: kas −120 jt → ' + gud1.hudCash + ', Lv. 3, kapasitas 36.000 kg',
    Math.abs(gud1.snap.cash - (625351012.92 - 132e6 - 2102200 - 2e6 - 120e6)) < 1
    && gud1.hudCash === 'Rp 369.248.813'
    && gud1.text.includes('Lv. 3') && gud1.text.includes('36.000 kg'));

  // W43 kebijakan save: setiap aksi sukses menulis save pemain (tulisan
  // 10); angka akhir cocok tests/manage.test.js — capex vs exp terpisah.
  const fin = await page.evaluate(() => {
    const stats = window.__W3.save();
    const s = JSON.parse(localStorage.getItem('juragan-indonesia-v3'));
    return {
      stats,
      x1: s.biz[0], x2: s.biz[1], x5: s.biz[4], x23: s.assets[0],
      capex: s.today.capex, exp: s.today.exp, ecat: s.today.ecat,
      promo: s.today.promo, totalExp: s.total.exp, biz: s.biz.length,
    };
  });
  check('W43 localStorage: resto lv5 inv 396 jt target 400 stok 310 auto mati; kopi promo 24; ' +
    'pabrik resep ag; gudang lv3 inv 280 jt; capex 285 jt vs exp 4.102.200 terpisah',
    fin.x1.lvl === 5 && fin.x1.inv === 396e6 && fin.x1.target === 400
    && fin.x1.stock === 310 && fin.x1.auto === false
    && fin.x2.promo === 24 && fin.x5.recipe === 'ag' && fin.x5.paused === false
    && fin.x23.lvl === 3 && fin.x23.inv === 280e6
    && fin.capex === 285e6 && fin.exp === 4102200
    && fin.ecat['Pemasaran'] === 2e6 && fin.ecat['Bahan Baku'] === 2102200
    && fin.promo === 1 && fin.biz === 7
    && Math.abs(fin.totalExp - (1014354343.3092344 + 4102200)) < 1
    && fin.stats.writes === 10,
    'tulisan save=' + fin.stats.writes);

  /* ---------- fase 5 — subsistem 2 lanjutan: pindah/rotasi/jual ---------- */
  // Titik awal: save pemain termuat (tulisan 10), kas 369.248.812,92,
  // gudang x23 lv3 di petak (3,2) & TERPILIH (W42), resto x1 lv5 inv
  // 396 jt di (3,4) (3 karyawan), warung di (0,0), kopi x2 di (2,4).

  // kamera ke posisi deterministik dulu (padanan blok sebelumnya).
  await page.click('#reset');
  await page.waitForTimeout(400);

  // W44 tombol Pindah bar bawah → mode aktif: grid + chip 3 sub-mode.
  await page.click('#bbar [data-bb="move"]');
  await page.waitForTimeout(250);
  const mv0 = await page.evaluate(() => ({
    m: window.__W3.move(),
    title: document.getElementById('ctxtitle').textContent,
    chips: document.querySelectorAll('#ctxbody [data-mtool]').length,
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W44 Pindah → mode aktif (grid nyala, chip ' + mv0.chips + ' sub-mode, teks instruksi legacy)',
    mv0.m.active === true && mv0.m.grid === true && mv0.m.tool === 'pindah' && mv0.m.picked === null
    && mv0.title === 'Pindah' && mv0.chips === 3
    && mv0.text.includes('Ketuk bangunan yang mau dipindah.')
    && mv0.text.includes('Pindah') && mv0.text.includes('Rotasi') && mv0.text.includes('Jual'));

  // W45 pilih gudang → ghost BANGUNAN TERPILIH (bukan tipe katalog).
  const ptGud = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const p = window.__W3.toScreen(500, 275); // tengah petak (3,2) gudang x23
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.click(ptGud.x, ptGud.y);
  await page.waitForTimeout(250);
  const mvPick = await page.evaluate(() => ({
    m: window.__W3.move(),
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W45a klik gudang → terpilih: "Gudang Distribusi" + instruksi pindah legacy',
    mvPick.m.picked === 'x23' && mvPick.text.includes('Gudang Distribusi')
    && mvPick.text.includes('Ketuk petak kosong untuk memindahkannya.'));
  const t55mv = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const p = window.__W3.toScreen(450, 400); // tengah petak (5,5) kosong
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.move(t55mv.x, t55mv.y);
  await page.waitForTimeout(200);
  const mvHover = await page.evaluate(() => window.__W3.move());
  check('W45b hover (5,5) → hijau (tileOk), ghost gudang mengikuti',
    mvHover.hover && mvHover.hover.i === 5 && mvHover.hover.j === 5 && mvHover.hoverOk === true,
    JSON.stringify(mvHover.hover) + ' ok=' + mvHover.hoverOk);
  const roadMv = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const p = window.__W3.toScreen(650, 250); // petak jalan (4,0)
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.move(roadMv.x, roadMv.y);
  await page.waitForTimeout(200);
  const mvRoad = await page.evaluate(() => window.__W3.move());
  check('W45c hover petak jalan → merah (validasi jalan, padanan highlight legacy)',
    mvRoad.hover && mvRoad.hover.i === 4 && mvRoad.hover.j === 0 && mvRoad.hoverOk === false);

  // screenshot mode pindah: ghost + highlight kembali ke petak tujuan.
  await page.mouse.move(t55mv.x, t55mv.y);
  await page.waitForTimeout(250);
  const shotMv = path.join(ROOT, 'build', 'world-v3-move.png');
  await page.screenshot({ path: shotMv });
  const bufMv = await fs.promises.readFile(shotMv);
  console.log('screenshot:', path.relative(ROOT, shotMv));
  check('W45d screenshot mode pindah ' + bufMv.readUInt32BE(16) + '×' + bufMv.readUInt32BE(20) +
    ' (' + Math.round(bufMv.length / 1024) + ' KB), tanpa error',
    bufMv.readUInt32BE(16) === 1280 && bufMv.readUInt32BE(20) === 720 && bufMv.length > 50 * 1024 && errors.length === 0,
    errors.slice(0, 2).join('; '));

  // W46 klik petak terisi (kopi x2) saat memilih → ditolak sebagai petak
  // tujuan (PERILAKU LEGACY v2.js 214: bukan pilih ulang), tanpa biaya.
  const ptKopi = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const p = window.__W3.toScreen(350, 300); // tengah petak (2,4) kopi x2
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.click(ptKopi.x, ptKopi.y);
  await page.waitForTimeout(250);
  const mvBad = await page.evaluate(() => ({
    m: window.__W3.move(), snap: window.__W3.snap(), save: window.__W3.save(),
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W46a klik petak terisi → tolakan legacy "Petak tujuan harus kosong dan bukan jalan.", gratis',
    mvBad.m.picked === 'x23' && mvBad.m.moved === 0
    && mvBad.text.includes('Petak tujuan harus kosong dan bukan jalan.')
    && mvBad.save.writes === 10,
    'picks=' + mvBad.m.picked + ' tulisan=' + mvBad.save.writes);

  // W46b klik petak (5,5) → pindah NYATA tanpa rebuild scene.
  const beforeMove = await page.evaluate(() => window.__W3.snap());
  await page.mouse.click(t55mv.x, t55mv.y);
  await page.waitForTimeout(300);
  const mvDone = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('juragan-indonesia-v3'));
    const dot = document.querySelector('#mmap [data-id="x23"]');
    return {
      m: window.__W3.move(),
      snap: window.__W3.snap(),
      save: window.__W3.save(),
      gudTile: s.assets.find(a => a.id === 'x23').tile,
      at55: (window.__W3.scene.entities.find(e => e.tile && e.tile.i === 5 && e.tile.j === 5) || {}).id,
      sprite: window.__W3.sprite('x23'),
      dot: dot ? { cx: dot.getAttribute('cx'), cy: dot.getAttribute('cy') } : null,
      parity: window.__W3.sceneCheck(),
      sel: (window.__W3.selected() || {}),
      text: document.getElementById('ctxbody').textContent,
    };
  });
  check('W46b pindah gudang (3,2)→(5,5) NYATA: state+scene+sprite+minimap, tanpa biaya, mode tetap',
    mvDone.m.active === true && mvDone.m.picked === null && mvDone.m.moved === 1
    && JSON.stringify(mvDone.gudTile) === JSON.stringify({ i: 5, j: 5 })
    && mvDone.at55 === 'x23'
    && mvDone.sprite && mvDone.sprite.x === 450 && mvDone.sprite.y === 431
    && mvDone.dot && mvDone.dot.cx === '450' && mvDone.dot.cy === '400'
    && mvDone.parity.equal === true && mvDone.parity.live === 5
    && mvDone.snap.cash === beforeMove.cash && mvDone.snap.energy === beforeMove.energy
    && mvDone.sel.id === 'x23' && mvDone.sel.tile.i === 5 && mvDone.sel.tile.j === 5
    && mvDone.text.includes('Bangunan dipindah.') && mvDone.save.writes === 11,
    'sprite=' + JSON.stringify(mvDone.sprite) + ' parity=' + JSON.stringify(mvDone.parity));

  // W47 rotasi: klik resto → flip; sprite terbalik; klik lagi → kembali.
  await page.click('#ctxbody [data-mtool="rotasi"]');
  await page.waitForTimeout(250);
  const rot0 = await page.evaluate(() => ({
    m: window.__W3.move(),
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W47a chip Rotasi → sub-mode aktif, teks legacy',
    rot0.m.tool === 'rotasi' && rot0.m.picked === null
    && rot0.text.includes('Ketuk bangunan untuk membalik arah hadapnya.'));
  const ptResto2 = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const p = window.__W3.toScreen(400, 325); // tengah petak (3,4) resto x1
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.click(ptResto2.x, ptResto2.y);
  await page.waitForTimeout(250);
  const rot1 = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('juragan-indonesia-v3'));
    return {
      flip: s.biz.find(b => b.id === 'x1').flip,
      sp: window.__W3.sprite('x1'),
      parity: window.__W3.sceneCheck(),
      save: window.__W3.save(),
      cash: window.__W3.snap().cash,
    };
  });
  check('W47b rotasi resto: flip=true tersimpan, sprite scale.x negatif, paritas model utuh',
    rot1.flip === true && rot1.sp && rot1.sp.scaleX < 0 && rot1.parity.equal === true
    && rot1.save.writes === 12,
    'scaleX=' + (rot1.sp && rot1.sp.scaleX));
  await page.mouse.click(ptResto2.x, ptResto2.y);
  await page.waitForTimeout(250);
  const rot2 = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('juragan-indonesia-v3'));
    return {
      flip: s.biz.find(b => b.id === 'x1').flip,
      sp: window.__W3.sprite('x1'),
      parity: window.__W3.sceneCheck(),
      save: window.__W3.save(),
    };
  });
  check('W47c rotasi kedua → flip=false kembali (toggle murni), tetap gratis',
    rot2.flip === false && rot2.sp && rot2.sp.scaleX > 0 && rot2.parity.equal === true
    && rot2.save.writes === 13);

  // W48 jual: aset ditolak jujur; bisnis → kartu konfirmasi → jual nyata.
  await page.click('#ctxbody [data-mtool="jual"]');
  await page.waitForTimeout(250);
  const jual0 = await page.evaluate(() => ({
    m: window.__W3.move(),
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W48a chip Jual → teks legacy "Kamu menerima 50% dari total investasinya."',
    jual0.m.tool === 'jual' && jual0.text.includes('Ketuk bisnis yang mau dijual.')
    && jual0.text.includes('Kamu menerima 50% dari total investasinya.'));
  await page.mouse.click(t55mv.x, t55mv.y);   // gudang kini di (5,5)
  await page.waitForTimeout(250);
  const jualAset = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    save: window.__W3.save(),
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W48b klik gudang di mode Jual → ditolak jujur (aset, v2.js 216), tanpa biaya',
    jualAset.text.includes('Aset properti tidak bisa dijual dari sini.')
    && jualAset.save.writes === 13 && jualAset.snap.biz === 7);
  await page.mouse.click(ptResto2.x, ptResto2.y);
  await page.waitForTimeout(250);
  const card = await page.evaluate(() => ({
    m: window.__W3.move(),
    text: document.getElementById('ctxbody').textContent,
    hasCancel: !!document.getElementById('sellcancel'),
    hasConfirm: !!document.getElementById('sellconfirm'),
  }));
  check('W48c klik resto → kartu konfirmasi: "Jual Resto Ayam Sukamaju?" · terima Rp 198.000.000',
    card.m.pendingSell === 'x1'
    && card.text.includes('Jual Resto Ayam Sukamaju?')
    && card.text.includes('Kamu menerima Rp 198.000.000')
    && card.text.includes('Karyawannya akan jadi belum ditugaskan.')
    && card.hasCancel && card.hasConfirm);
  await page.click('#sellcancel');
  await page.waitForTimeout(250);
  const canceled = await page.evaluate(() => ({
    snap: window.__W3.snap(), save: window.__W3.save(),
    m: window.__W3.move(),
    news0: window.__W3.snap().news0,
  }));
  check('W48d batal jual = GRATIS: bisnis tetap 7, tulisan save tetap 13, tanpa berita',
    canceled.m.pendingSell === null && canceled.snap.biz === 7
    && canceled.save.writes === 13 && canceled.news0 === 'Warung Nasi baru dibangun di Kota Sukamaju!');
  await page.mouse.click(ptResto2.x, ptResto2.y);
  await page.waitForTimeout(250);
  await page.click('#sellconfirm');
  await page.waitForTimeout(300);
  const sold = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('juragan-indonesia-v3'));
    const st = id => s.staff.find(x => x.id === id);
    return {
      snap: window.__W3.snap(),
      save: window.__W3.save(),
      hudCash: document.getElementById('hudcash').textContent,
      hudBadge: (document.getElementById('hudbadge') || {}).textContent,
      biz: s.biz.length, hasX1: s.biz.some(b => b.id === 'x1'),
      news0: s.news[0] && s.news[0].t, newsLen: s.news.length,
      st7: st('x7').biz, st8: st('x8').biz, st9: st('x9').biz, st10: st('x10').biz,
      dots: document.querySelectorAll('#mmap .mdot').length,
      x1dot: !!document.querySelector('#mmap [data-id="x1"]'),
      ents: window.__W3.scene.entities.length,
      parity: window.__W3.sceneCheck(),
      count: (document.getElementById('count') || {}).textContent,
      m: window.__W3.move(),
      text: document.getElementById('ctxbody').textContent,
    };
  });
  check('W48e jual resto NYATA: kas +198 jt → ' + sold.hudCash + ', 3 karyawan lepas, bisnis 7→6',
    Math.abs(sold.snap.cash - (369248812.919632 + 198e6)) < 1
    && sold.hudCash === 'Rp 567.248.813'
    && sold.biz === 6 && !sold.hasX1
    && sold.st7 === null && sold.st8 === null && sold.st9 === null && sold.st10 === 'x2'
    && sold.news0 === 'Resto Ayam Sukamaju telah dijual.' && sold.newsLen === 31,
    'kas=' + Math.round(sold.snap.cash) + ' berita=' + sold.news0);
  check('W48f dunia tanpa rebuild: entitas 5→4, minimap 4 titik tanpa x1, paritas model, mode tetap',
    sold.ents === 4 && sold.dots === 4 && !sold.x1dot
    && /^4 \/ \d+$/.test(sold.count)
    && sold.parity.equal === true && sold.parity.live === 4
    && sold.m.active === true && sold.m.pendingSell === null
    && sold.m.sold === 1 && sold.text.includes('Resto Ayam Sukamaju telah dijual.')
    && sold.save.writes === 14,
    'entitas=' + sold.ents + ' titik=' + sold.dots + ' parity=' + JSON.stringify(sold.parity));

  // W49 Escape keluar mode (gratis) — tidak ada mode kota yang tersisa.
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  const exited = await page.evaluate(() => ({
    m: window.__W3.move(),
    save: window.__W3.save(),
    gudTile: JSON.parse(localStorage.getItem('juragan-indonesia-v3')).assets.find(a => a.id === 'x23').tile,
    x1flip: JSON.parse(localStorage.getItem('juragan-indonesia-v3')).biz.find(b => b.id === 'x1'),
  }));
  check('W49 Escape keluar mode pindah; localStorage final: gudang (5,5), resto hilang, tulisan save 14',
    exited.m.active === false
    && JSON.stringify(exited.gudTile) === JSON.stringify({ i: 5, j: 5 })
    && exited.x1flip === undefined
    && exited.save.writes === 14);

  check('W37 tanpa error halaman/konsol sepanjang suite fase 5 (subsistem 1+2)', errors.length === 0,
    errors.slice(0, 3).join('; '));

  /* ---------- fase 5 — subsistem 3: ekonomi per jam NYATA ---------- */
  // Titik awal: save pemain termuat (tulisan 14, mutasi W28–W49), jam dunia
  // DIBEKUKAN pada hari 62 jam 0 (titik pin blok W36). Muat ulang dari
  // fixture murni supaya paritas W51 punya masukan yang diketahui persis.

  // W50 boot segar dari fixture: k jam dunia berjalan selama boot (jam
  // tertutup — hanya stamina yang bergeser) sebelum freeze; k dicatat dan
  // dihapus dari perhitungan W51 (total selalu 48 jam). lastTs segar →
  // tanpa tawaran offline (tawaran nyata diuji blok W64+).
  await page.evaluate(j => localStorage.setItem('juragan-indonesia-v3', j), freshJson());
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => {
    const c = document.querySelector('#stage canvas');
    const f = (document.getElementById('fps') || {}).textContent || '';
    const cash = (document.getElementById('hudcash') || {}).textContent || '';
    return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test(f) && /^Rp /.test(cash));
  }, null, { timeout: 15000 });
  await page.click('#bbar [data-speed="0"]');
  const eco0 = await page.evaluate(() => ({
    save: window.__W3.save(), clock: window.__W3.clock(), snap: window.__W3.snap(),
  }));
  const kBoot = eco0.clock.hour;
  check('W50 boot fixture segar: origin=' + eco0.save.origin + ', hari ' + eco0.clock.day +
    ', k=' + kBoot + ' jam dunia berjalan sebelum freeze (jam tertutup, kas tetap ' +
    Math.round(eco0.snap.cash / 1e6) + ' jt)',
    eco0.save.origin === 'local' && eco0.save.writes === 0 && eco0.clock.day === 62
    && kBoot >= 0 && kBoot < 24 && (kBoot >= 7 || Math.abs(eco0.snap.cash - 658351012.92) < 1));

  // W51 PARITAS browser ≡ node: jalankan (48−k) jam via hook simHours
  // (rollover menulis save persis seperti wiring ticker) → total selalu
  // 48 jam dari fixture, berakhir TEPAT di rollover kedua sehingga
  // localStorage memuat state akhir. Node menjalankan modul yang sama
  // (bundel esbuild src/ts/economy.ts) 48 jam dari fixture — harus
  // identik. Stempel aplikasi (saved/localAt/lastTs) dikecualikan:
  // itu lapisan persist, bukan simulasi.
  const sim = await page.evaluate(n => window.__W3.debug.simHours(n), 48 - kBoot);
  const Eco = buildEconomy();
  const expected = JSON.parse(FIXTURE_JSON);
  for (let i = 0; i < 48; i++) Eco.simHour(expected);
  const actualRaw = await page.evaluate(() => localStorage.getItem('juragan-indonesia-v3'));
  const actual = JSON.parse(actualRaw || 'null');
  for (const s of [actual, expected]) if (s) { delete s.saved; delete s.localAt; delete s.lastTs; }
  const same = !!actual && JSON.stringify(canon(actual)) === JSON.stringify(canon(expected));
  check('W51 paritas browser≡node: fixture+48 jam identik (hari 64 jam 0, rollover ' +
    sim.rollovers + ', kas ' + (actual && Math.round(actual.cash / 1e6)) + ' jt)',
    same && sim.day === 64 && sim.hour === 0 && sim.rollovers === 2,
    same ? '' : 'node kas ' + Math.round(expected.cash / 1e6) + ' jt vs browser ' + (actual ? Math.round(actual.cash / 1e6) : 'null') + ' jt');

  // W52 stempel save = JAM DUNIA SUNGGUHAN (KNOWN-ISSUES #29 selesai):
  // saved {d,h} ≡ clock — bukan lagi nilai state beku.
  const stamp = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('juragan-indonesia-v3'));
    return { saved: s.saved, clock: window.__W3.clock(), stats: window.__W3.save() };
  });
  check('W52 stempel save jam-nyata: saved {d:' + stamp.saved.d + ', h:' + stamp.saved.h +
    '} ≡ clock hari ' + stamp.clock.day + ' ' + String(stamp.clock.hour).padStart(2, '0') + ':00 (tulisan save ' + stamp.stats.writes + ')',
    stamp.saved.d === stamp.clock.day && stamp.saved.h === stamp.clock.hour
    && stamp.saved.d === 64 && stamp.saved.h === 0 && stamp.stats.writes === 2);

  // W53 ekonomi hidup lewat jam dunia: pin ke jam buka (hari 64 jam 12),
  // buka panel Keuangan + kartu ringkasan, jalankan 1x — jam berganti
  // membawa pendapatan NYATA; HUD kas, panel Keuangan, kartu ringkasan
  // semuanya bergerak (angka berjalan, bukan nilai save beku).
  await page.evaluate(() => { window.__W3.debug.setDay(64); window.__W3.debug.setHour(12); });
  await page.click('#rail [data-rail="keuangan"]');
  await page.waitForTimeout(300);
  await page.click('#sumtoggle');
  await page.waitForTimeout(200);
  const ecoBefore = await page.evaluate(() => ({
    snap: window.__W3.snap(), clock: window.__W3.clock(),
    hudCash: document.getElementById('hudcash').textContent,
    finInc: (document.getElementById('fin-inc') || {}).textContent,
    finNet: (document.getElementById('fin-net') || {}).textContent,
    sumNet: (document.getElementById('sumnet') || {}).textContent,
    sumBody: (document.getElementById('sumbody') || {}).textContent,
  }));
  await page.click('#bbar [data-speed="1"]');
  // ≥2 jam dunia pada 1x: POLL sampai jam benar-benar maju 2 (bukan tidur
  // tetap). dt ticker dijepit 100 ms/frame (clock.ts — anti-lompat tab
  // tersembunyi) → pada headless lambat (KNOWN-ISSUES #28, rAF ±10 fps)
  // tidur tetap 2600 ms bisa kehilangan >600 ms waktu dinding dan gagal
  // palsu 3/3 run pada mesin berbeban; asersi TETAP KUAT (≥2 jam nyata,
  // ekonomi bergerak). 600 ms tambah memastikan pembarul 2 Hz (kartu
  // ringkasan) sempat menyegarkan angka.
  await page.waitForFunction(start => {
    const c = window.__W3.clock();
    return (c.day - start.day) * 24 + (c.hour - start.hour) >= 2;
  }, ecoBefore.clock, { timeout: 20000 });
  await page.waitForTimeout(600);
  const ecoAfter = await page.evaluate(() => ({
    snap: window.__W3.snap(), clock: window.__W3.clock(),
    hudCash: document.getElementById('hudcash').textContent,
    finInc: (document.getElementById('fin-inc') || {}).textContent,
    finNet: (document.getElementById('fin-net') || {}).textContent,
    sumNet: (document.getElementById('sumnet') || {}).textContent,
    sumBody: (document.getElementById('sumbody') || {}).textContent,
  }));
  const dEco = (ecoAfter.clock.day - ecoBefore.clock.day) * 24 + (ecoAfter.clock.hour - ecoBefore.clock.hour);
  check('W53a jam dunia menggerakkan ekonomi: +' + dEco + ' jam → today.inc ' +
    Math.round(ecoBefore.snap.todayInc) + ' → ' + Math.round(ecoAfter.snap.todayInc) +
    ' (kas ' + Math.round(ecoBefore.snap.cash / 1e6) + ' → ' + Math.round(ecoAfter.snap.cash / 1e6) + ' jt)',
    dEco >= 2 && ecoAfter.snap.todayInc > 0 && ecoAfter.snap.cash !== ecoBefore.snap.cash);
  check('W53b angka berjalan HUD/panel: kas ' + ecoBefore.hudCash + ' → ' + ecoAfter.hudCash +
    ' · pendapatan "' + ecoBefore.finInc + '" → "' + ecoAfter.finInc + '"',
    ecoAfter.hudCash !== ecoBefore.hudCash
    && ecoAfter.finInc !== ecoBefore.finInc && ecoAfter.finNet !== ecoBefore.finNet);
  check('W53c kartu ringkasan hidup: laba kepala "' + ecoBefore.sumNet + '" → "' + ecoAfter.sumNet +
    '" + isi mengikuti',
    ecoAfter.sumNet !== ecoBefore.sumNet && ecoAfter.sumBody !== ecoBefore.sumBody
    && ecoAfter.sumBody.includes('Rp'));

  // W54 jeda membekukan ekonomi (semantik fase 4 diperluas: jeda = aktor,
  // jam, DAN ekonomi diam bersama).
  await page.click('#bbar [data-speed="0"]');
  const frz1 = await page.evaluate(() => window.__W3.snap());
  await page.waitForTimeout(1500);
  const frz2 = await page.evaluate(() => window.__W3.snap());
  check('W54 jeda membekukan ekonomi: kas/inc/jam beku (' + Math.round(frz1.cash / 1e6) +
    ' jt, inc ' + Math.round(frz1.todayInc) + ' → ' + Math.round(frz2.todayInc) + ')',
    frz1.cash === frz2.cash && frz1.todayInc === frz2.todayInc && frz1.hour === frz2.hour);

  // W55 tombol kecepatan (was W19, dipindah: kecepatan kini menggerakkan
  // EKONOMI juga — diuji di atas ekonomi hidup, jam dipin jauh dari
  // tengah malam supaya bebas dari flake timing cold-start).
  // Kambuhan kelas #28 run segar 2026-12-01 (fase 8): tidur tetap 1,2 dtk
  // berasumsi ≥10 frame rAF headless; mesin berbeban hanya menjalankan
  // 8–9 frame → jam +3 (gagal-palsu padahal ekonomi terbukti berjalan).
  // Dikeraskan mengikuti pola W53a: POLL sampai ≥4 jam SUNGGUHAN berlalu
  // (timeout 12 dtk, margin besar) — asersi TETAP KUAT: ≥4 jam + speed 4
  // + ekonomi ikut bergerak.
  const h0 = await page.evaluate(() => window.__W3.clock());
  await page.click('#bbar [data-speed="4"]');
  const t4x = Date.now();
  await page.waitForFunction(base => {
    const c = window.__W3.clock();
    return (c.day - base.day) * 24 + (c.hour - base.hour) >= 4;
  }, h0, { timeout: 12000 });
  const h4x = await page.evaluate(() => ({ clock: window.__W3.clock(), snap: window.__W3.snap() }));
  const d4 = (h4x.clock.day - h0.day) * 24 + (h4x.clock.hour - h0.hour);
  const ms55 = (Date.now() - t4x) / 1000;
  check('W55a 4x: jam +' + d4 + ' dalam ' + ms55.toFixed(1) + ' dtk nyata (≥4 — poll pola W53a) — ekonomi ikut 4x (today.inc ' +
    Math.round(h4x.snap.todayInc / 1e6) + ' jt)',
    d4 >= 4 && h4x.clock.speed === 4);
  await page.click('#bbar [data-speed="0"]');
  const p1 = await page.evaluate(() => window.__W3.clock());
  await page.waitForTimeout(900);
  const p2 = await page.evaluate(() => window.__W3.clock());
  check('W55b jeda: jam beku (' + p1.hour + '→' + p2.hour + ', paused=' + p2.paused + ')',
    p1.paused === true && p2.paused === true && p1.hour === p2.hour && p1.day === p2.day);
  await page.click('#bbar [data-speed="1"]');
  await page.waitForTimeout(1200);
  const h1x = await page.evaluate(() => window.__W3.clock());
  const d1 = (h1x.day - p2.day) * 24 + (h1x.hour - p2.hour);
  check('W55c 1x kembali berjalan (+' + d1 + ' jam)', h1x.paused === false && h1x.speed === 1 && d1 >= 1);

  check('W56 tanpa error halaman/konsol sepanjang suite (termasuk ekonomi hidup)',
    errors.length === 0, errors.slice(0, 3).join('; '));

  /* ---------- fase 5 — subsistem 3 langkah 2: logistik nyata ---------- */
  // Panel Logistik hidup (armada + servis/beli/optimasi — salinan EKSAK
  // game.js 445/683-685) + kurir dunia per pengiriman NYATA (jurnal
  // simHour → spawnDelivery, bukan target dekoratif). Titik awal: state
  // fixture murni (loadState) + jam DIBEKUKAN hari 62 jam 6 (jendela
  // kirim 07–20 belum mulai, pabrik/ternak sudah buka) → angka eksak
  // deterministik; save pemain tetap termuat (origin local).

  await page.evaluate(j => window.__W3.debug.loadState(j), FIXTURE_JSON);
  await page.click('#bbar [data-speed="0"]');
  await page.evaluate(() => window.__W3.debug.setHour(6));
  await page.click('#bbar [data-bb="logistics"]');
  await page.waitForTimeout(700);            // blok HUD 500 ms mengisi #live-deliv
  const lg0 = await page.evaluate(() => ({
    title: document.getElementById('ctxtitle').textContent,
    shown: !document.getElementById('ctx').hidden,
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    servis: [...document.querySelectorAll('#ctxbody [data-fleet="servis"]')].map(b => b.textContent.trim()),
    buy: [...document.querySelectorAll('#ctxbody [data-fleet="buyveh"]')].map(b => b.textContent.trim()),
    stat: (document.querySelector('#ctxbody [data-shipstat="x1"]') || {}).textContent,
    cost: (document.querySelector('#ctxbody [data-ship="x1"]') ? document.getElementById('ctxbody').textContent : ''),
    deliv: (document.getElementById('live-deliv') || {}).textContent,
  }));
  check('W57 panel Logistik dari bar bawah: 4 armada (semua rusak jujur) + tombol servis/beli legacy + rute x1 status "Armada rusak"',
    lg0.shown && lg0.title === 'Logistik'
    && lg0.servis.length === 4 && lg0.servis[0] === 'Servis Rp 6,0 jt' && lg0.servis.every(t => /^Servis Rp /.test(t))
    && lg0.buy.length === 3 && lg0.buy[0] === 'Beli Kurir Motor · Rp 12,0 jt' && lg0.buy[2] === 'Beli Truk Box · Rp 120 jt'
    && lg0.stat === 'Armada rusak'
    && lg0.cost.includes('Faktor jarak 1x') && lg0.cost.includes('Rp 239/porsi')
    && lg0.deliv === '0 kiriman'
    && lg0.snap.fleet === 4 && lg0.snap.cash === 658351012.919632,
    'servis=' + lg0.servis.join('|') + ' buy=' + lg0.buy.join('|') + ' deliv="' + lg0.deliv + '"');

  // W58 servis armada NYATA (servis game.js 683): truk x19 cond 0 → 100,
  // kas −(100−0)×60e3 = 6 jt EXP Logistik (bukan capex), today.serv 1.
  await page.click('#ctxbody [data-fleet="servis"][data-arg="x19"]');
  await page.waitForTimeout(300);
  const sv = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    text: document.getElementById('ctxbody').textContent,
    prima: [...document.querySelectorAll('#ctxbody [data-fleet="servis"]')].map(b => ({ d: b.disabled, t: b.textContent.trim() })),
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W58a servis truk NYATA: kas −6 jt → ' + sv.hudCash + ', cond 0→100, today.serv 1, TANPA energi/capex/news',
    Math.abs(sv.snap.cash - (658351012.919632 - 6e6)) < 1
    && sv.hudCash === 'Rp 652.351.013'
    && sv.snap.serv === 1 && sv.snap.energy === 120
    && sv.text.includes('Truk Box selesai diservis.')
    && sv.prima[0].d === true && sv.prima[0].t === 'Prima',
    'serv=' + sv.snap.serv + ' tombol0=' + sv.prima[0].t);
  check('W58b localStorage armada terservis (stempel aksi): fleet[0].cond 100 · exp Logistik 6 jt',
    sv.ls.fleet[0].cond === 100
    && sv.ls.today.ecat['Logistik'] === 6e6 && sv.ls.today.capex === 0,
    'ecat=' + JSON.stringify(sv.ls.today.ecat));

  // W59 beli armada NYATA (buyveh game.js 684): Kurir Motor 12 jt CAPEX.
  await page.click('#ctxbody [data-fleet="buyveh"][data-arg="motor"]');
  await page.waitForTimeout(300);
  const bv = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    text: document.getElementById('ctxbody').textContent,
    rows: document.querySelectorAll('#ctxbody [data-fleet="servis"]').length,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W59 beli Kurir Motor NYATA: kas −12 jt → ' + bv.hudCash + ', armada 4→5 cond 100, CAPEX 12 jt terpisah dari exp',
    Math.abs(bv.snap.cash - (652351012.919632 - 12e6)) < 1
    && bv.hudCash === 'Rp 640.351.013'
    && bv.snap.fleet === 5 && bv.rows === 5
    && bv.ls.fleet[4].type === 'motor' && bv.ls.fleet[4].cond === 100
    && bv.ls.today.capex === 12e6 && bv.ls.today.ecat['Logistik'] === 6e6
    && bv.text.includes('Kurir Motor baru siap jalan.'),
    'fleet=' + bv.snap.fleet + ' id baru=' + bv.ls.fleet[4].id);

  // W60 optimasi rute NYATA (route game.js 685): 2 jt EXP + 10 energi,
  // routeOpt 7 → logCost ×0,8 terlihat di baris rute (Rp 239 → 191).
  await page.click('#ctxbody [data-fleet="routeopt"]');
  await page.waitForTimeout(300);
  const ro = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    text: document.getElementById('ctxbody').textContent,
    btn: (() => { const b = document.querySelector('#ctxbody [data-fleet="routeopt"]'); return b ? { d: b.disabled, t: b.textContent.trim() } : null; })(),
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W60a optimasi rute NYATA: kas −2 jt → ' + ro.hudCash + ', energi 110, routeOpt 7, biaya kirim rute 239→191',
    Math.abs(ro.snap.cash - (640351012.919632 - 2e6)) < 1
    && ro.hudCash === 'Rp 638.351.013'
    && ro.snap.energy === 110 && ro.snap.routeOpt === 7
    && ro.text.includes('Rp 191/porsi') && !ro.text.includes('Rp 239/porsi')
    && ro.btn.d === true && ro.btn.t === 'Optimasi aktif · 7 hari lagi',
    'energi=' + ro.snap.energy + ' rute=' + ro.btn.t);
  check('W60b tombol nonaktif jujur saat optimasi berjalan (guard legacy) + localStorage routeOpt 7',
    ro.ls.routeOpt === 7 && ro.ls.today.ecat['Logistik'] === 8e6 && ro.ls.energy === 110);

  // W61 pengiriman NYATA terlihat: jalankan ekonomi jam 6→21 (jendela
  // kirim 07–20) — tiap jam jurnal pengiriman memicu kurir dunia hidup;
  // model aktor dimajukan sejenak tiap jam supaya kurir sempat tiba &
  // bongkar muat. Armada kini hidup (1 truk terservis + motor baru).
  for (let i = 0; i < 15; i++) {
    await page.evaluate(() => window.__W3.debug.simHours(1));
    await page.evaluate(() => window.__W3.debug.advance(6));
  }
  await page.evaluate(() => window.__W3.debug.advance(45));
  await page.waitForTimeout(700);            // blok HUD 500 ms mengisi baris hidup
  const eco = await page.evaluate(() => ({
    snap: window.__W3.snap(), clock: window.__W3.clock(),
    ops1: window.__W3.ops('x1'), ops23: window.__W3.ops('x23'),
    ship: (document.querySelector('#ctxbody [data-ship="x1"]') || {}).textContent,
    stat: (document.querySelector('#ctxbody [data-shipstat="x1"]') || {}).textContent,
    moved: (document.getElementById('log-moved') || {}).textContent,
    deliv: (document.getElementById('live-deliv') || {}).textContent,
  }));
  check('W61a ekonomi mengirim NYATA: jam 6→' + eco.clock.hour + ', truk terkirim ' + eco.moved +
    ' (moved ' + Math.round(eco.snap.moved) + ' kg), stok resto naik via gudang',
    eco.clock.hour === 21 && eco.snap.moved > 0 && /\d+ kg/.test(eco.moved) && eco.moved !== '0 kg',
    'moved=' + eco.snap.moved + ' baris="' + eco.moved + '"');
  check('W61b kurir dunia per pengiriman NYATA: x1 ' + eco.ops1.delivered + ' kiriman/' + eco.ops1.cargo +
    ' porsi · gudang x23 ' + eco.ops23.delivered + ' kiriman/' + Math.round(eco.ops23.cargo) + ' (produksi/panen)',
    // cargo = muatan kurir yang BENAR-BENAR sampai (subset visual dari
    // total sim 529 porsi — jumlahnya bervariasi per run karena MAX_VEH
    // & antrean portal; total sim dibuktikan W61a via moved 79,35 kg).
    eco.ops1.delivered >= 1 && eco.ops1.cargo > 0
    && eco.ops23.delivered >= 1 && eco.ops23.cargo > 0,
    'x1=' + JSON.stringify(eco.ops1) + ' x23=' + JSON.stringify(eco.ops23));
  check('W61c baris hidup panel: muatan "' + eco.ship + '" · status "' + eco.stat + '" · kiriman diterima "' + eco.deliv + '"',
    /\d+ porsi · \d\d:00/.test(eco.ship) && eco.ship !== '—'
    && eco.stat === 'Jeda malam · jalan 07:00' && /\d+ kiriman/.test(eco.deliv) && eco.deliv !== '0 kiriman');

  // W61d screenshot logistik nyata: panel hidup (armada + rute bermuatan)
  // di atas dunia — kamera dikembalikan dulu supaya kota terlihat penuh.
  await page.click('#reset');
  await page.waitForTimeout(450);
  await page.screenshot({ path: path.join(ROOT, 'build', 'world-v3-logistics.png') });
  const bufLS = fs.readFileSync(path.join(ROOT, 'build', 'world-v3-logistics.png'));
  check('W61d screenshot logistik nyata tersimpan ' + bufLS.readUInt32BE(16) + '×' + bufLS.readUInt32BE(20),
    bufLS.readUInt32BE(16) === 1280 && bufLS.readUInt32BE(20) === 720);

  // W62 localStorage = stempel aksi armada (save event-based: aksi +
  // rollover — jam masih 6 saat aksi terakhir, belum rollover): armada
  // 5 dengan truk cond 100, serv 1, routeOpt 7 — jam dunia live 21.
  const finls = await page.evaluate(() => ({
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
    snap: window.__W3.snap(), clock: window.__W3.clock(),
  }));
  check('W62 localStorage stempel aksi armada: fleet 5 · truk cond 100 · serv 1 · routeOpt 7 · live jam ' +
    finls.clock.hour + ' (state ≡ clock)',
    finls.ls.fleet.length === 5 && finls.ls.fleet[0].cond === 100
    && finls.ls.today.serv === 1 && finls.ls.routeOpt === 7
    && finls.snap.day === finls.clock.day && finls.snap.hour === finls.clock.hour,
    'ls fleet=' + finls.ls.fleet.length + ' serv=' + finls.ls.today.serv);

  check('W63 tanpa error halaman/konsol sepanjang suite (termasuk logistik nyata)',
    errors.length === 0, errors.slice(0, 3).join('; '));

  /* ---------- fase 5 — subsistem 3 langkah 3: idle/offline report ---------- */
  // Tawaran waktu pergi saat boot (padanan offerOffline game.js 782) hanya
  // untuk save PEMAIN — demo fixture tidak menawarkan (tidak pernah menulis
  // save, klaimnya tak bisa dijamin sekali). Klaim nyata = runOffline murni
  // atas state fixture (deterministik: jeda + loadState + klik klaim dalam
  // SATU evaluate — tak ada ticker jam di antaranya) → paritas browser≡node.

  // W64 demo fixture tanpa tawaran: hapus save pemain → boot demo → modal
  // offline tidak pernah terbuka (kebijakan jujur).
  // FASE 8 SUBSISTEM 3: "perangkat tanpa save" kini bermakna tanpa save DI
  // MANA PUN — cermin IndexedDB ikut dihapus supaya jalur fixture-demo yang
  // DIUJI tetap "tidak ada save sama sekali" (pemulihan cermin memang harus
  // menghidupkan save bila cermin masih ada — itu janji never-delete-progress).
  await page.evaluate(() => new Promise(res => {
    try {
      const rq = indexedDB.deleteDatabase('juragan-indonesia-v3');
      rq.onsuccess = rq.onerror = rq.onblocked = () => res(true);
    } catch { res(false); }
  }));
  await page.evaluate(() => localStorage.removeItem('juragan-indonesia-v3'));
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => {
    const c = document.querySelector('#stage canvas');
    const f = (document.getElementById('fps') || {}).textContent || '';
    const cash = (document.getElementById('hudcash') || {}).textContent || '';
    return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test(f) && /^Rp /.test(cash));
  }, null, { timeout: 15000 });
  {
    const off0 = await page.evaluate(() => ({
      origin: window.__W3.save().origin,
      open: window.__W3.offline().open,
    }));
    check('W64 demo fixture TIDAK menawarkan offline (origin=' + off0.origin +
      ', modal ' + (off0.open ? 'TERBUKA' : 'tertutup') + ')',
      off0.origin === 'fixture' && off0.open === false);
  }

  // W65 klaim nyata + paritas: seed save pemain dengan lastTs 26 jam nyata
  // lalu → offlinePending clamp 24 (batas maksimal) → tawaran otomatis di
  // boot; lalu SATU evaluate: jeda + injeksi fixture murni + klik klaim
  // (deterministik penuh — tanpa ticker jam di antara).
  const AWAY_MS = 26 * 120000;          // 26 jam nyata → clamp 24 jam game
  const awaySave = JSON.parse(FIXTURE_JSON);
  awaySave.lastTs = Date.now() - AWAY_MS;
  await page.evaluate(j => localStorage.setItem('juragan-indonesia-v3', JSON.stringify(j)), awaySave);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => {
    const c = document.querySelector('#stage canvas');
    const f = (document.getElementById('fps') || {}).textContent || '';
    const cash = (document.getElementById('hudcash') || {}).textContent || '';
    return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test(f) && /^Rp /.test(cash));
  }, null, { timeout: 15000 });
  {
    const offer = await page.evaluate(() => ({
      open: window.__W3.offline().open,
      pending: window.__W3.offline().pending,
      title: (document.querySelector('#offov h2') || {}).textContent,
      text: (document.querySelector('#offov .dlg') || {}).textContent,
    }));
    check('W65a tawaran otomatis saat boot (26 jam nyata → clamp 24): teks legacy "Selamat datang kembali · 52 menit · 24 jam game (batas maksimal 24 jam)"',
      offer.open === true && offer.pending === 24
      && offer.title === 'Selamat datang kembali'
      && /52 menit/.test(offer.text) && /24 jam game/.test(offer.text)
      && /batas maksimal 24 jam/.test(offer.text)
      && /1 jam game per 2 menit nyata/.test(offer.text)
      && /berhenti lebih awal kalau kas habis/.test(offer.text),
      'title="' + offer.title + '" pending=' + offer.pending);
  }
  await page.evaluate(j => {
    document.querySelector('#bbar [data-speed="0"]').click();     // jeda (el.click() menembus overlay)
    window.__W3.debug.loadState(j);                               // state fixture murni — deterministik
    document.querySelector('#offov [data-off="claim"]').click(); // klaim → runOffline 24 jam + save + sync
  }, FIXTURE_JSON);
  await page.waitForTimeout(300);
  const off = await page.evaluate(() => ({
    open: window.__W3.offline().open,
    report: window.__W3.offline().report,
    title: (document.querySelector('#offov h2') || {}).textContent,
    kpis: [...document.querySelectorAll('#offov .kpi')].map(k =>
      ((k.querySelector('small') || {}).textContent || '') + ' ' + ((k.querySelector('b') || {}).textContent || '')),
    clock: window.__W3.clock(),
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
    stats: window.__W3.save(),
  }));
  const O2 = buildOffline();
  const exp = JSON.parse(FIXTURE_JSON);
  const expShips = [];
  const expRep = O2.runOffline(exp, 24, expShips);
  const stripStamps = s => { for (const o of [s]) { delete o.saved; delete o.localAt; delete o.lastTs; } return s; };
  const sameState = JSON.stringify(canon(stripStamps(off.ls))) === JSON.stringify(canon(stripStamps(exp)));
  check('W65b PARITAS browser≡node: klaim 24 jam atas fixture murni → localStorage ≡ runOffline node (hari ' + off.ls.day + ', kas ' + Math.round(off.ls.cash / 1e6) + ' jt, tulisan save ' + off.stats.writes + ')',
    sameState
    && off.ls.day === 63 && Math.abs(off.ls.cash - 668490054.7339644) < 1e-6
    && off.stats.writes === 1,
    sameState ? '' : 'browser d' + off.ls.day + '/h' + off.ls.hour + '/kas ' + off.ls.cash.toFixed(2) +
      ' vs node d' + exp.day + '/h' + exp.hour + '/kas ' + exp.cash.toFixed(2) +
      ' · news ' + off.ls.news.length + ' vs ' + exp.news.length);
  const kpi = re => off.kpis.some(t => re.test(t));
  check('W65c laporan ≡ node + KPI spec §Idle: jam 24 · kas +Rp 10.139.042 · pendapatan Rp 38.243.141 · pengeluaran Rp 28.104.099 · laba 969 pelanggan · 16 kiriman 141 kg',
    JSON.stringify(canon(off.report)) === JSON.stringify(canon(expRep))
    && off.title === 'Hasil saat offline' && off.open === true
    && kpi(/Jam diproses 24$/) && !off.report.earlyStop
    && kpi(/Perubahan kas Rp 10\.139\.042/)
    && kpi(/Pendapatan Rp 38\.243\.141/)
    && kpi(/Pengeluaran Rp 28\.104\.099/)
    && kpi(/Laba bersih Rp 10\.139\.042/)
    && kpi(/Pelanggan terlayani 969/)
    && kpi(/Produksi 776 kg\/unit/)
    && kpi(/Pengiriman 16 kiriman · 0 porsi · 141 kg/)
    && kpi(/Tak terlayani 405 pelanggan/)
    && kpi(/Jam stok habis 0/),
    'kpis=' + off.kpis.slice(0, 3).join(' | '));
  check('W65d jam dunia mengikuti hasil klaim (lockstep pulih) + HUD segar: clock hari ' + off.clock.day + ' jam ' + off.clock.hour + ' jeda=' + off.clock.paused + ', HUD ' + off.hudCash,
    off.clock.day === 63 && off.clock.hour === 0 && off.clock.paused === true
    && off.snap.day === 63 && off.snap.hour === 0
    && off.hudCash === 'Rp 668.490.055');
  await page.keyboard.press('Escape');   // tutup laporan (lapisan cangkang)

  // W66 anti-duplikat: klaim me-reset lastTs lalu save → boot berikutnya
  // TIDAK menawarkan lagi (offlinePending 0) — mencegah klaim ganda/refresh.
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => {
    const c = document.querySelector('#stage canvas');
    const f = (document.getElementById('fps') || {}).textContent || '';
    const cash = (document.getElementById('hudcash') || {}).textContent || '';
    return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test(f) && /^Rp /.test(cash));
  }, null, { timeout: 15000 });
  {
    const off2 = await page.evaluate(() => ({
      open: window.__W3.offline().open,
      pending: window.__W3.offline().pending,
      day: JSON.parse(localStorage.getItem('juragan-indonesia-v3')).day,
    }));
    check('W66 anti-duplikat: reload setelah klaim → tanpa tawaran (pending ' + off2.pending +
      ', modal tertutup), localStorage = hasil klaim hari ' + off2.day,
      off2.open === false && off2.pending === 0 && off2.day === 63);
  }

  // W67 menutup tanpa klaim TIDAK membuang hak (bukan exploit refresh):
  // seed lastTs tua lagi → tawaran → tutup via ✕ (lastTs tak tersentuh) →
  // reload → tawaran MUNCUL LAGI.
  const away2 = JSON.parse(FIXTURE_JSON);
  away2.lastTs = Date.now() - AWAY_MS;
  await page.evaluate(j => localStorage.setItem('juragan-indonesia-v3', JSON.stringify(j)), away2);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => {
    const c = document.querySelector('#stage canvas');
    const f = (document.getElementById('fps') || {}).textContent || '';
    const cash = (document.getElementById('hudcash') || {}).textContent || '';
    return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test(f) && /^Rp /.test(cash));
  }, null, { timeout: 15000 });
  {
    const t1 = await page.evaluate(() => ({ open: window.__W3.offline().open }));
    await page.click('#offov [data-off="close"]');
    const t2 = await page.evaluate(() => ({
      open: window.__W3.offline().open,
      lastTs: JSON.parse(localStorage.getItem('juragan-indonesia-v3')).lastTs,
    }));
    check('W67a tutup via ✕ tanpa klaim: modal terbuka→tertutup, lastTs TIDAK direset (hak klaim tetap)',
      t1.open === true && t2.open === false && t2.lastTs === away2.lastTs);
  }
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => {
    const c = document.querySelector('#stage canvas');
    const f = (document.getElementById('fps') || {}).textContent || '';
    const cash = (document.getElementById('hudcash') || {}).textContent || '';
    return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test(f) && /^Rp /.test(cash));
  }, null, { timeout: 15000 });
  {
    const t3 = await page.evaluate(() => ({ open: window.__W3.offline().open, pending: window.__W3.offline().pending }));
    check('W67b reload: tawaran MUNCUL LAGI (pending ' + t3.pending + ') — menutup ≠ klaim, waktu pergi bisa diambil nanti',
      t3.open === true && t3.pending === 24);
  }

  // W69 rekonsiliasi saat KEMBALI ke tab TANPA reload (KNOWN-ISSUES #34 —
  // inti langkah ini): legacy berjalan terus di tab tersembunyi (setTimeout),
  // v3 beku (rAF) → durasi tersembunyi ditawarkan saat kembali. Uji
  // mensimulasikan SISI BROWSER saja (patch document.hidden + dispatch
  // event nyata yang sama dengan yang di-fire browser); handler main.ts
  // yang diuji tetap jalur nyata. Jam dijeda dulu supaya tidak ada
  // rollover-save liar di antara tangkapan angka.
  await page.keyboard.press('Escape');            // tutup tawaran W67b (bukan klaim)
  await page.click('#bbar [data-speed="0"]');    // jeda → beku
  {
    const t = await page.evaluate(j => {
      window.__W3.debug.loadState(j);            // lastTs beku 26 jam (tab tersembunyi lama)
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      document.dispatchEvent(new Event('visibilitychange'));
      return {
        open: window.__W3.offline().open,
        pending: window.__W3.offline().pending,
        title: (document.querySelector('#offov h2') || {}).textContent,
      };
    }, JSON.stringify({ ...JSON.parse(FIXTURE_JSON), lastTs: Date.now() - AWAY_MS }));
    check('W69a KEMBALI tanpa reload setelah lama tersembunyi → tawaran otomatis clamp 24 jam (modal ' +
      (t.open ? 'TERBUKA' : 'tertutup') + ', pending ' + t.pending + ')',
      t.open === true && t.pending === 24 && t.title === 'Selamat datang kembali');
    await page.keyboard.press('Escape');         // tutup tanpa klaim
  }
  {
    const t = await page.evaluate(j => {
      window.__W3.debug.loadState(j);            // baru kembali (lastTs segar) → tanpa waktu pergi
      document.dispatchEvent(new Event('visibilitychange'));
      return { open: window.__W3.offline().open };
    }, JSON.stringify({ ...JSON.parse(FIXTURE_JSON), lastTs: Date.now() }));
    check('W69b kembali tanpa waktu pergi → tanpa tawaran (offer no-op h<1)',
      t.open === false);
  }

  check('W70 tanpa error halaman/konsol sepanjang suite (termasuk offline report + rekonsiliasi visibility)',
    errors.length === 0, errors.slice(0, 3).join('; '));

  /* ---------- fase 5 — paritas penuh: harga/jadwal/menu/penugasan ---------- */
  // Empat alur Kelola terakhir yang tadinya jujur "menyusul" kini NYATA:
  // slider harga (btab harga + input #price game.js 414/738), pembelian
  // item menu (buymenu game.js 665), jadwal operasional (hoursmodal +
  // change hopen/hclose game.js 675/736), penugasan karyawan (staffmodal
  // + massign game.js 668-669). Jam MASIH DIBEKUKAN (sejak W69) + state
  // fixture murni (loadState) → angka eksak deterministik; save pemain
  // tetap aktif (origin local) → tiap aksi sukses meninggalkan stempel.

  await page.evaluate(j => window.__W3.debug.loadState(j), FIXTURE_JSON);
  await page.click('#reset');
  await page.waitForTimeout(450);
  const ptPx = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const p = window.__W3.toScreen(400, 325); // petak resto x1 (padanan W38)
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.click(ptPx.x, ptPx.y);
  await page.waitForTimeout(250);
  await page.click('#ctx [data-tab="harga"]');
  await page.waitForTimeout(200);

  // W71 slider harga (btab harga legacy game.js 414): kontrak slider
  // 70..150 step 5, angka #pv/#pd dari katalog + menuMult, margin resto
  // = "stok" (quirk tampilan legacy disalin apa adanya, didokumentasikan).
  const hp0 = await page.evaluate(() => ({
    sel: (window.__W3.selected() || {}).id,
    pv: (document.getElementById('pv') || {}).textContent,
    pd: (document.getElementById('pd') || {}).textContent,
    pm: (document.getElementById('pm') || {}).textContent,
    slider: (() => { const s = document.getElementById('pslider'); return s ? { min: +s.min, max: +s.max, step: +s.step, value: +s.value } : null; })(),
  }));
  check('W71a tab Harga resto: slider legacy 70..150 step 5 @100 · harga jual "Rp 22.000" · permintaan 100% · margin resto "stok" (quirk legacy)',
    hp0.sel === 'x1' && hp0.pv === 'Rp 22.000' && hp0.pd === '100%' && hp0.pm === 'stok'
    && hp0.slider && hp0.slider.min === 70 && hp0.slider.max === 150
    && hp0.slider.step === 5 && hp0.slider.value === 100,
    'pv=' + hp0.pv + ' pm=' + hp0.pm);

  // W71b geser slider → event input (game.js 738): mutasi + dua teks
  // TANPA re-render; save pemain pada aksi sukses (kebijakan fase 5).
  await page.evaluate(() => {
    const s = document.getElementById('pslider');
    s.value = '125';
    s.dispatchEvent(new Event('input'));
  });
  await page.waitForTimeout(250);
  const hp1 = await page.evaluate(() => ({
    pv: (document.getElementById('pv') || {}).textContent,
    pd: (document.getElementById('pd') || {}).textContent,
    snap: window.__W3.snap(),
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W71b geser ke 125 (event input, tanpa re-render): harga jual "Rp 27.500" · permintaan 70% (priceF 0,8^1,6) · b.price 1,25 TERSIMPAN · gratis',
    hp1.pv === 'Rp 27.500' && hp1.pd === '70%'
    && hp1.ls.biz[0].price === 1.25
    && hp1.snap.cash === 658351012.919632,
    'pv=' + hp1.pv + ' pd=' + hp1.pd);

  // W72 item menu (btab menu legacy game.js 411 + buymenu 665): baris
  // efek + tombol harga; item terkunci riset nonaktif jujur.
  const mn0 = await page.evaluate(() => ({
    rows: [...document.querySelectorAll('#ctxbody [data-act="buymenu"]')].map(b =>
      ({ arg: b.dataset.arg, d: b.disabled, t: b.textContent.trim() })),
    owned: [...document.querySelectorAll('#ctxbody .row .pill')].map(p => p.textContent.trim()),
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W72a baris item menu legacy: ori/geprek "Tersedia" · paket "Rp 5,0 jt" · madu "Rp 8,0 jt" (req 1 ≤ res.menu 1) · keluarga nonaktif "butuh riset Pengembangan Menu Lv 2"',
    mn0.rows.length === 3
    && JSON.stringify(mn0.rows) === JSON.stringify([
      { arg: 'paket', d: false, t: 'Rp 5,0 jt' },
      { arg: 'madu', d: false, t: 'Rp 8,0 jt' },
      { arg: 'keluarga', d: true, t: 'Rp 12,0 jt' }])
    && mn0.owned.filter(t => t === 'Tersedia').length === 2
    && mn0.text.includes('Menu dasar') && mn0.text.includes('Permintaan +8%')
    && mn0.text.includes('butuh riset Pengembangan Menu Lv 2'),
    'rows=' + JSON.stringify(mn0.rows));

  // W72b beli 'paket' 5 jt (buymenu game.js 665): CAPEX + inv, harga
  // jual ikut pengali menu (p 1,12) setelah re-render.
  await page.click('#ctxbody [data-act="buymenu"][data-arg="paket"]');
  await page.waitForTimeout(250);
  const mn1 = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    msg: (document.querySelector('#ctxbody .note.gn') || {}).textContent,
    pv: (document.getElementById('pv') || {}).textContent,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W72b beli "Paket Nasi + Es Teh" NYATA: kas −5 jt → ' + mn1.hudCash + ' · CAPEX 5 jt · inv 269 jt · menu 3 item · teks toast legacy · harga jual naik ' + mn1.pv + ' (pengali menu)',
    Math.abs(mn1.snap.cash - (658351012.919632 - 5e6)) < 1
    && mn1.hudCash === 'Rp 653.351.013'
    && mn1.ls.today.capex === 5e6 && mn1.ls.biz[0].inv === 269e6
    && JSON.stringify(mn1.ls.biz[0].menu) === JSON.stringify(['ori', 'geprek', 'paket'])
    && mn1.msg === 'Paket Nasi + Es Teh ditambahkan ke Resto Ayam Sukamaju.'
    && mn1.pv === 'Rp 30.800',
    'capex=' + mn1.ls.today.capex + ' pv=' + mn1.pv);

  // W72c beli 'madu' 8 jt (req 1 — terbuka karena res.menu fixture 1):
  // pengali harga menu jadi 1,12×1,08 → harga jual Rp 33.264.
  await page.click('#ctxbody [data-act="buymenu"][data-arg="madu"]');
  await page.waitForTimeout(250);
  const mn2 = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    pv: (document.getElementById('pv') || {}).textContent,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W72c beli "Ayam Bakar Madu" (req 1 terbuka): kas −8 jt → ' + mn2.hudCash + ' · inv 277 jt · menu 4 item · harga jual ' + mn2.pv + ' (p 1,12×1,08)',
    Math.abs(mn2.snap.cash - (658351012.919632 - 13e6)) < 1
    && mn2.hudCash === 'Rp 645.351.013'
    && mn2.ls.biz[0].inv === 277e6
    && JSON.stringify(mn2.ls.biz[0].menu) === JSON.stringify(['ori', 'geprek', 'paket', 'madu'])
    && mn2.pv === 'Rp 33.264',
    'pv=' + mn2.pv);

  // screenshot paritas: tab Harga hidup (slider 125%, menu terbeli).
  await page.screenshot({ path: path.join(ROOT, 'build', 'world-v3-pricing.png') });
  const bufPX = fs.readFileSync(path.join(ROOT, 'build', 'world-v3-pricing.png'));
  check('W72d screenshot harga nyata tersimpan ' + bufPX.readUInt32BE(16) + '×' + bufPX.readUInt32BE(20),
    bufPX.readUInt32BE(16) === 1280 && bufPX.readUInt32BE(20) === 720);

  // W73 jadwal operasional (hoursmodal game.js 675 + change game.js 736):
  // select buka 0..22 / tutup 1..24; penyesuaian tutup ≤ buka di mesin
  // murni setHours; hreset kembali ke katalog.
  await page.click('#ctx [data-tab="operasi"]');
  await page.waitForTimeout(200);
  const hr0 = await page.evaluate(() => ({
    open: (document.querySelector('#ctxbody select[data-hsel="hopen"]') || {}).value,
    close: (document.querySelector('#ctxbody select[data-hsel="hclose"]') || {}).value,
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W73a tab Operasi: jadwal resto buka 10 tutup 22 (select legacy) + teks hoursmodal "Jam buka lebih panjang menambah pelanggan, tapi karyawan lebih cepat lelah."',
    hr0.open === '10' && hr0.close === '22'
    && hr0.text.includes('Jam buka lebih panjang menambah pelanggan, tapi karyawan lebih cepat lelah.')
    && hr0.text.includes('Kembalikan jadwal standar'),
    'buka=' + hr0.open + ' tutup=' + hr0.close);

  await page.selectOption('#ctxbody select[data-hsel="hopen"]', '12');
  await page.waitForTimeout(250);
  const hr1 = await page.evaluate(() => ({
    open: (document.querySelector('#ctxbody select[data-hsel="hopen"]') || {}).value,
    close: (document.querySelector('#ctxbody select[data-hsel="hclose"]') || {}).value,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W73b ubah buka 12 (hopen game.js 736) → [12,22] TERSIMPAN, select ikut',
    hr1.open === '12' && hr1.close === '22' && JSON.stringify(hr1.ls.biz[0].hours) === '[12,22]');

  await page.selectOption('#ctxbody select[data-hsel="hclose"]', '8');
  await page.waitForTimeout(250);
  const hr2 = await page.evaluate(() => ({
    open: (document.querySelector('#ctxbody select[data-hsel="hopen"]') || {}).value,
    close: (document.querySelector('#ctxbody select[data-hsel="hclose"]') || {}).value,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W73c tutup 8 ≤ buka 12 → DIPATOK 13 (penyesuaian legacy game.js 736), localStorage [12,13], select tampil 13',
    hr2.open === '12' && hr2.close === '13' && JSON.stringify(hr2.ls.biz[0].hours) === '[12,13]',
    'tutup=' + hr2.close);

  await page.click('#ctxbody [data-act="hreset"]');
  await page.waitForTimeout(250);
  const hr3 = await page.evaluate(() => ({
    open: (document.querySelector('#ctxbody select[data-hsel="hopen"]') || {}).value,
    close: (document.querySelector('#ctxbody select[data-hsel="hclose"]') || {}).value,
    msg: (document.querySelector('#ctxbody .note.gn') || {}).textContent,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W73d kembalikan jadwal standar (hreset legacy) → [10,22] TERSIMPAN + pesan hijau',
    hr3.open === '10' && hr3.close === '22' && JSON.stringify(hr3.ls.biz[0].hours) === '[10,22]'
    && /standar katalog/.test(hr3.msg || ''),
    'msg="' + hr3.msg + '"');

  // W74 penugasan karyawan (staffmodal game.js 668 + massign 669):
  // SEMUA karyawan dengan toggle Lepas/Tugaskan; nonaktif jujur saat
  // slot penuh; gratis, langsung tersimpan.
  await page.click('#ctx [data-tab="karyawan"]');
  await page.waitForTimeout(200);
  const st0 = await page.evaluate(() => ({
    head: (document.querySelector('#ctxbody .note') || {}).textContent,
    rows: [...document.querySelectorAll('#ctxbody [data-act="massign"]')].map(b =>
      ({ arg: b.dataset.arg, d: b.disabled, t: b.textContent.trim() })),
  }));
  check('W74a tab Karyawan (staffmodal legacy): 12 baris toggle · resto 3/4 slot · x7/x8/x9 "Lepas" · lainnya "Tugaskan" · peran cocok tercantum',
    st0.rows.length === 12
    && st0.rows[0].t === 'Lepas' && st0.rows[1].t === 'Lepas' && st0.rows[2].t === 'Lepas'
    && st0.rows[3].t === 'Tugaskan' && st0.rows[11].t === 'Tugaskan'
    && st0.rows.every(r => !r.d)
    && /Resto Ayam Sukamaju: 3\/4 slot terisi/.test(st0.head)
    && st0.head.includes('Peran cocok: Koki, Pelayan, Kasir'),
    'baris=' + st0.rows.length);

  await page.click('#ctxbody [data-act="massign"][data-arg="x7"]');
  await page.waitForTimeout(250);
  const st1 = await page.evaluate(() => ({
    msg: (document.querySelector('#ctxbody .note.gn') || {}).textContent,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
    row: (() => { const b = document.querySelector('#ctxbody [data-act="massign"][data-arg="x7"]'); return b ? { t: b.textContent.trim(), d: b.disabled } : null; })(),
  }));
  check('W74b lepas Pak Bowo (massign legacy, gratis): biz null TERSIMPAN · teks toast jalur select legacy · tombol jadi "Tugaskan"',
    st1.ls.staff[0].biz === null
    && st1.msg === 'Pak Bowo dilepas dari tugas.'
    && st1.row.t === 'Tugaskan' && st1.row.d === false,
    'msg="' + st1.msg + '"');

  // isi slot sampai penuh: rotasi Mbak Ayu (x18) + Mas Yoga (x11) ke resto.
  await page.click('#ctxbody [data-act="massign"][data-arg="x18"]');
  await page.waitForTimeout(200);
  await page.click('#ctxbody [data-act="massign"][data-arg="x11"]');
  await page.waitForTimeout(250);
  const st2 = await page.evaluate(() => ({
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
    x12: (() => { const b = document.querySelector('#ctxbody [data-act="massign"][data-arg="x12"]'); return b ? { d: b.disabled, t: b.textContent.trim() } : null; })(),
    snap: window.__W3.snap(),
  }));
  check('W74c rotasi mengisi slot 4/4: Mbak Ayu & Mas Yoga pindah ke resto (TERSIMPAN) · tombol "Tugaskan" berikut nonaktif jujur (slot penuh, padanan modal legacy) · kas/energi tak tersentuh',
    st2.ls.staff[11].biz === 'x1' && st2.ls.staff[4].biz === 'x1'
    && st2.x12.d === true && st2.x12.t === 'Tugaskan'
    && Math.abs(st2.snap.cash - (658351012.919632 - 13e6)) < 1 && st2.snap.energy === 120,
    'x18=' + st2.ls.staff[11].biz + ' x11=' + st2.ls.staff[4].biz);

  // W75 stempel akhir: seluruh aksi paritas meninggalkan save pemain.
  const fin2 = await page.evaluate(() => ({
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
    hudCash: document.getElementById('hudcash').textContent,
    stats: window.__W3.save(),
  }));
  check('W75 localStorage stempel paritas penuh: price 1,25 · menu 4 (paket+madu) · inv 277 jt · jadwal [10,22] · x7 lepas, x18/x11 di resto · capex 13 jt · kas ' + fin2.hudCash,
    fin2.ls.biz[0].price === 1.25
    && fin2.ls.biz[0].menu.length === 4 && fin2.ls.biz[0].inv === 277e6
    && JSON.stringify(fin2.ls.biz[0].hours) === '[10,22]'
    && fin2.ls.staff[0].biz === null && fin2.ls.staff[11].biz === 'x1' && fin2.ls.staff[4].biz === 'x1'
    && fin2.ls.today.capex === 13e6 && fin2.hudCash === 'Rp 645.351.013',
    'tulisan save=' + fin2.stats.writes);

  check('W76 tanpa error halaman/konsol sepanjang suite (termasuk harga/jadwal/menu/penugasan paritas)',
    errors.length === 0, errors.slice(0, 3).join('; '));

  /* ---------- fase 5 — sapu sisa alur interaksi panel (KNOWN-ISSUES #41) ---------- */
  // Aksi perusahaan yang tadinya jujur "menyusul": rekrut kandidat,
  // pelatihan, naik level, berhentikan (SDM), mulai/percepat riset
  // (Riset), klaim misi (Misi), pinjaman/cicil (Keuangan) — semua aksi
  // NYATA lewat mesin murni src/ts/company.ts (salinan EKSAK legacy
  // game.js 687-701) lewat dispatcher corpAction main.ts; save hanya
  // saat sukses. Jam tetap DIBEKUKAN + state fixture murni per blok
  // (loadState — pola W71) supaya angka eksak deterministik; pelatihan
  // membakar RNG LCG seeded — paritas browser≡node dibuktikan penuh di
  // W79d (banding JSON kanonik minus field waktu-nyata).

  await page.evaluate(j => window.__W3.debug.loadState(j), FIXTURE_JSON);
  await page.waitForTimeout(200);

  // W77 seksi SDM = vSdm legacy (game.js 456-469): tim klik-able +
  // kandidat hari ini + kartu detail.
  await page.click('#rail [data-rail="sdm"]');
  await page.waitForTimeout(200);
  const sdm0 = await page.evaluate(() => ({
    kpi: [...document.querySelectorAll('#ctxbody .kpi')].map(k => k.textContent.trim()),
    staffRows: document.querySelectorAll('#ctxbody [data-selstaff]').length,
    candRows: [...document.querySelectorAll('#ctxbody [data-corp="hire"]')].map(b =>
      ({ arg: b.dataset.arg, d: b.disabled, t: b.textContent.trim() })),
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W77a seksi SDM: 12 baris tim klik-able · KPI "12 / 16" (maxStaff ops Lv 2) · 5 kandidat "Rekrut Rp 330 rb/210 rb/270 rb" (3× gaji) aktif',
    sdm0.staffRows === 12
      && sdm0.kpi.some(t => t === 'Karyawan12 / 16')
      && sdm0.candRows.length === 5
      && JSON.stringify(sdm0.candRows.slice(0, 3)) === JSON.stringify([
        { arg: 'x261', d: false, t: 'Rekrut Rp 330 rb' },
        { arg: 'x262', d: false, t: 'Rekrut Rp 210 rb' },
        { arg: 'x263', d: false, t: 'Rekrut Rp 270 rb' }])
      && sdm0.text.includes('Kandidat baru tiap pagi'),
    'kandidat=' + sdm0.candRows.length);

  await page.click('#ctxbody [data-selstaff="x7"]');
  await page.waitForTimeout(200);
  const sdm1 = await page.evaluate(() => ({
    detail: document.getElementById('ctxbody').textContent,
    train: (() => { const b = document.querySelector('#ctxbody [data-corp="train"]'); return b ? { d: b.disabled, t: b.textContent.trim() } : null; })(),
    lvl: (() => { const b = document.querySelector('#ctxbody [data-corp="lvlstaff"]'); return b ? { d: b.disabled, t: b.textContent.trim() } : null; })(),
    fire: (() => { const b = document.querySelector('#ctxbody [data-corp="firestart"]'); return b ? b.textContent.trim() : null; })(),
  }));
  check('W77b kartu detail Pak Bowo (vSdm game.js 463-468): Koki · Lv. 5 · gaji Rp 155.000/hari · "Pelatihan · Rp 2,5 jt · 8 energi" · "Naik level · Rp 10 jt" · "Berhentikan"',
    sdm1.detail.includes('Pak Bowo') && sdm1.detail.includes('Koki · Lv. 5')
      && sdm1.detail.includes('Rp 155.000 / hari')
      && sdm1.train && !sdm1.train.d && sdm1.train.t === 'Pelatihan · Rp 2,5 jt · 8 energi'
      && sdm1.lvl && !sdm1.lvl.d && sdm1.lvl.t === 'Naik level · Rp 10,0 jt'
      && sdm1.fire === 'Berhentikan'
      && sdm1.detail.includes('rata-rata kemampuan minimal 75'),
    'train="' + (sdm1.train || {}).t + '"');

  // W78 rekrut NYATA (hire game.js 687): 3× gaji = PENGELUARAN Gaji.
  await page.click('#ctxbody [data-corp="hire"][data-arg="x261"]');
  await page.waitForTimeout(250);
  const hire1 = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    msg: (document.querySelector('#ctxbody .note.gn') || {}).textContent,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
    candRows: document.querySelectorAll('#ctxbody [data-corp="hire"]').length,
  }));
  check('W78 rekrut Pak Udin NYATA: kas −330 rb → ' + hire1.hudCash + ' · today.exp 330 rb ecat Gaji · staff 13 / kandidat 4 · teks toast legacy · TERSIMPAN',
    Math.abs(hire1.snap.cash - (658351012.919632 - 330000)) < 1
      && hire1.hudCash === 'Rp 658.021.013'
      && hire1.ls.today.exp === 330000 && hire1.ls.today.ecat['Gaji'] === 330000
      && hire1.ls.staff.length === 13 && hire1.ls.cands.length === 4
      && hire1.msg === 'Pak Udin bergabung! Tugaskan ke bisnis.'
      && hire1.candRows === 4,
    'snap.cash=' + hire1.snap.cash);

  // W79 pelatihan + naik level + berhentikan NYATA (train/lvlstaff/fire
  // game.js 688-690). Detail tetap menempel pada karyawan terpilih.
  await page.click('#ctxbody [data-corp="train"]');
  await page.waitForTimeout(250);
  const tr1 = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudEnergy: document.getElementById('hudenergy').textContent,
    msg: (document.querySelector('#ctxbody .note.gn') || {}).textContent,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W79a pelatihan Pak Bowo NYATA: 2,5 jt exp Pelatihan ke slot resto x1 · energi ' + tr1.hudEnergy + ' · statistik LCG deterministik [85,95,90]→[90,95,90] · today.train 1 (misi d2)',
    Math.abs(tr1.snap.cash - (658351012.919632 - 330000 - 2.5e6)) < 1
      && tr1.hudEnergy === '112 / 120'
      && tr1.ls.today.biz['x1'].cost === 2500000
      && tr1.ls.staff[0].spd === 90 && tr1.ls.staff[0].qual === 95 && tr1.ls.staff[0].svc === 90
      && tr1.ls.today.train === 1
      && tr1.msg === 'Pak Bowo selesai pelatihan.',
      'stats=' + [tr1.ls.staff[0].spd, tr1.ls.staff[0].qual, tr1.ls.staff[0].svc].join('/'));

  await page.click('#ctxbody [data-corp="lvlstaff"]');
  await page.waitForTimeout(250);
  const lv1 = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    msg: (document.querySelector('#ctxbody .note.gn') || {}).textContent,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W79b naik level Pak Bowo NYATA (avg 91,67 ≥ 75): 10 jt exp Pelatihan · Lv 5→6 · gaji ×1,12 → 175 rb · TANPA energi · teks toast legacy',
    Math.abs(lv1.snap.cash - (658351012.919632 - 330000 - 2.5e6 - 10e6)) < 1
      && lv1.hudCash === 'Rp 645.521.013'
      && lv1.ls.staff[0].lvl === 6 && lv1.ls.staff[0].sal === 175000
      && lv1.ls.staff[0].spd === 92 && lv1.ls.staff[0].qual === 97 && lv1.ls.staff[0].svc === 92
      && lv1.snap.energy === 112
      && lv1.msg === 'Pak Bowo naik ke Lv 6.',
      'sal=' + lv1.ls.staff[0].sal);

  // berhentikan: kartu konfirmasi (padanan confirmM game.js 690), batal
  // gratis, konfirmasi = pesangon 5× gaji BARU (175 rb → 875 rb).
  await page.click('#ctxbody [data-corp="firestart"]');
  await page.waitForTimeout(200);
  const fc0 = await page.evaluate(() => ({
    card: document.getElementById('ctxbody').textContent,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W79c kartu konfirmasi berhentikan (confirmM legacy): "Berhentikan Pak Bowo?" + "Pesangon Rp 875.000 dibayar sekarang." (5× gaji baru) — state belum tersentuh',
    fc0.card.includes('Berhentikan Pak Bowo?')
      && fc0.card.includes('Pesangon Rp 875.000 dibayar sekarang.')
      && fc0.ls.staff.length === 13,
    'pesangon teks ada=' + fc0.card.includes('Pesangon Rp 875.000'));
  await page.click('#firecancel');
  await page.waitForTimeout(200);
  const fc1 = await page.evaluate(() => JSON.parse(localStorage.getItem('juragan-indonesia-v3')));
  check('W79d batal berhentikan GRATIS: localStorage identik byte-per-byte, kartu konfirmasi hilang',
    JSON.stringify(fc1) === JSON.stringify(fc0.ls)
      && !(await page.evaluate(() => document.getElementById('fireconfirm'))));

  await page.click('#ctxbody [data-corp="firestart"]');
  await page.waitForTimeout(150);
  await page.click('#fireconfirm');
  await page.waitForTimeout(250);
  const fc2 = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    msg: (document.querySelector('#ctxbody .note.gn') || {}).textContent,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W79e konfirmasi berhentikan NYATA: pesangon 875 rb exp Gaji · staff 13→12 (Pak Bowo keluar) · kas → ' + fc2.hudCash + ' · TERSIMPAN',
    Math.abs(fc2.snap.cash - (658351012.919632 - 330000 - 2.5e6 - 10e6 - 875000)) < 1
      && fc2.hudCash === 'Rp 644.646.013'
      && fc2.ls.staff.length === 12 && !fc2.ls.staff.some(s => s.id === 'x7')
      && fc2.ls.today.ecat['Gaji'] === 1205000
      && fc2.msg === 'Pesangon Rp 875.000 dibayar sekarang.',
      'staff=' + fc2.ls.staff.length);

  // W79f PARITAS browser≡node: seluruh rantai SDM di atas direplikasi
  // dengan modul murni node atas fixture yang sama — banding JSON
  // kanonik penuh (minus field waktu-nyata yang ditulis ticker/save).
  {
    const JCORP = buildCompany();
    const ref = JSON.parse(FIXTURE_JSON);
    JCORP.hireStaff(ref, 'x261');
    JCORP.trainStaff(ref, 'x7');
    JCORP.levelStaff(ref, 'x7');
    JCORP.fireStaff(ref, 'x7');
    const strip = s => { const t = { ...s }; delete t.lastTs; delete t.localAt; delete t.saved; return t; };
    const same = JSON.stringify(canon(strip(fc2.ls))) === JSON.stringify(canon(strip(ref)));
    const hired = ref.staff.find(s => s.id === 'x261');
    check('W79f PARITAS browser≡node rantai SDM (rekrut→latih→naik level→berhentikan): state penuh identik (termasuk seed RNG 688937876 & statistik kandidat utuh)',
      same && ref.seed === 688937876 && hired && hired.spd === 76,
      'seed browser=' + fc2.ls.seed + ' node=' + ref.seed);
  }

  // screenshot seksi SDM hidup (tim + kandidat + pesan aksi).
  await page.screenshot({ path: path.join(ROOT, 'build', 'world-v3-office.png') });
  {
    const bufOF = fs.readFileSync(path.join(ROOT, 'build', 'world-v3-office.png'));
    check('W79g screenshot SDM nyata tersimpan ' + bufOF.readUInt32BE(16) + '×' + bufOF.readUInt32BE(20),
      bufOF.readUInt32BE(16) === 1280 && bufOF.readUInt32BE(20) === 720);
  }

  // W80 seksi Riset = vRiset legacy (game.js 496-504): daftar klik-able,
  // kartu biaya, mulai riset + percepat permata.
  await page.evaluate(j => window.__W3.debug.loadState(j), FIXTURE_JSON);
  await page.waitForTimeout(150);
  await page.click('#rail [data-rail="riset"]');
  await page.waitForTimeout(200);
  const rs0 = await page.evaluate(() => ({
    kpi: [...document.querySelectorAll('#ctxbody .kpi')].map(k => k.textContent.trim()),
    rows: document.querySelectorAll('#ctxbody [data-selres]').length,
    detail: document.getElementById('ctxbody').textContent,
    start: (() => { const b = document.querySelector('#ctxbody [data-corp="dores"]'); return b ? { d: b.disabled, t: b.textContent.trim(), arg: b.dataset.arg } : null; })(),
    activeRow: !!document.querySelector('#ctxbody [data-corp="rushres"]'),
  }));
  check('W80a seksi Riset: poin 7.200 · lab menganggur "—" · 7 baris riset klik-able · detail Otomatisasi Lv 2→3 · "Rp 13,0 jt"/"12 jam"/"750" · tombol "Mulai riset · 15 energi"',
    rs0.kpi.some(t => t === 'Poin riset7.200') && rs0.kpi.some(t => t === 'Sedang berjalan—')
      && rs0.rows === 7 && !rs0.activeRow
      && rs0.detail.includes('Otomatisasi Operasional') && rs0.detail.includes('Lv 2 → Lv 3')
      && rs0.start && rs0.start.arg === 'auto' && !rs0.start.d && rs0.start.t === 'Mulai riset · 15 energi'
      && rs0.detail.includes('Rp 13,0 jt') && rs0.detail.includes('12 jam') && rs0.detail.includes('750'),
    'baris=' + rs0.rows);

  await page.click('#ctxbody [data-selres="fr"]');
  await page.waitForTimeout(200);
  const rsF = await page.evaluate(() => ({
    detail: document.getElementById('ctxbody').textContent,
    start: (() => { const b = document.querySelector('#ctxbody [data-corp="dores"]'); return b ? { d: b.disabled, t: b.textContent.trim() } : null; })(),
  }));
  check('W80b riset Franchise terkunci JUJUR (resLocked game.js 495): pill "Butuh Manajemen Operasional Lv 3" (ops 2<3) · tombol nonaktif persis vRiset legacy',
    rsF.detail.includes('Franchise') && rsF.detail.includes('Butuh Manajemen Operasional Lv 3')
      && rsF.start && rsF.start.d === true,
    'lock=' + rsF.detail.includes('Butuh Manajemen Operasional Lv 3'));

  await page.click('#ctxbody [data-selres="auto"]');
  await page.waitForTimeout(150);
  await page.click('#ctxbody [data-corp="dores"]');
  await page.waitForTimeout(250);
  const rs1 = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    hudEnergy: document.getElementById('hudenergy').textContent,
    msg: (document.querySelector('#ctxbody .note.gn') || {}).textContent,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
    active: (() => { const b = document.querySelector('#ctxbody [data-corp="rushres"]'); return b ? b.textContent.trim() : null; })(),
    startAfter: (() => { const b = document.querySelector('#ctxbody [data-corp="dores"]'); return b ? { d: b.disabled, t: b.textContent.trim() } : null; })(),
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W80c mulai riset Otomatisasi NYATA (dores game.js 697): 13 jt exp Riset · 750 poin (7200→6450) · 15 energi → ' + rs1.hudEnergy + ' · lab 12 jam · tombol jadi nonaktif "Lab sedang dipakai"',
    Math.abs(rs1.snap.cash - (658351012.919632 - 13e6)) < 1
      && rs1.hudCash === 'Rp 645.351.013' && rs1.hudEnergy === '105 / 120'
      && rs1.ls.rp === 6450 && JSON.stringify(rs1.ls.active) === JSON.stringify({ id: 'auto', left: 12, tot: 12 })
      && rs1.ls.today.ecat['Riset'] === 13e6
      && rs1.msg === 'Riset Otomatisasi Operasional dimulai, selesai dalam 12 jam.'
      && rs1.active === 'Selesaikan · 48 permata'
      && rs1.startAfter && rs1.startAfter.d === true && rs1.startAfter.t === 'Lab sedang dipakai'
      && rs1.text.includes('Sisa 12 jam'),
      'rp=' + rs1.ls.rp + ' active="' + rs1.active + '"');

  await page.click('#ctxbody [data-corp="rushres"]');
  await page.waitForTimeout(250);
  const rs2 = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    msg: (document.querySelector('#ctxbody .note.gn') || {}).textContent,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
    text: document.getElementById('ctxbody').textContent,
    active: !!document.querySelector('#ctxbody [data-corp="rushres"]'),
  }));
  check('W80d percepat riset NYATA (rushres game.js 698 + finishRes 200): 48 permata (3625→3577) · res.auto 2→3 · lab legang · berita good di kepala + umpan panel',
    rs2.snap.gems === 3577 && rs2.ls.res.auto === 3 && rs2.ls.active === null
      && rs2.ls.news[0].t === 'Riset Otomatisasi Operasional naik ke Lv 3.' && rs2.ls.news[0].k === 'good'
      && rs2.msg === 'Riset Otomatisasi Operasional naik ke Lv 3.'
      && !rs2.active && rs2.text.includes('Lv 3/5'),
      'gems=' + rs2.snap.gems + ' res.auto=' + rs2.ls.res.auto);

  // W81 seksi Misi = tombol klaim vMisi legacy (game.js 540/701).
  await page.evaluate(j => window.__W3.debug.loadState(j), FIXTURE_JSON);
  await page.waitForTimeout(150);
  await page.click('#rail [data-rail="misi"]');
  await page.waitForTimeout(200);
  const ms0 = await page.evaluate(() => ({
    kpi: [...document.querySelectorAll('#ctxbody .kpi')].map(k => k.textContent.trim()),
    claim: [...document.querySelectorAll('#ctxbody [data-corp="claim"]')].map(b =>
      ({ arg: b.dataset.arg, d: b.disabled })),
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W81a seksi Misi: "Siap diklaim 3" (m8/a1/a2 fixture — konsisten hud.test) · tombol Klaim aktif tepat untuk ketiganya, 17 lainnya nonaktif jujur',
    ms0.kpi.some(t => t === 'Siap diklaim3')
      && ms0.claim.filter(c => !c.d).length === 3
      && ['m8', 'a1', 'a2'].every(id => ms0.claim.some(c => c.arg === id && !c.d))
      && ms0.claim.filter(c => c.d).length === 17,
    'aktif=' + ms0.claim.filter(c => !c.d).map(c => c.arg).join(','));

  await page.click('#ctxbody [data-corp="claim"][data-arg="m8"]');
  await page.waitForTimeout(250);
  const ms1 = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    msg: (document.querySelector('#ctxbody .note.gn') || {}).textContent,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W81b klaim m8 NYATA: +200 permata dan +20 jt LANGSUNG ke kas → ' + ms1.hudCash + ' · buku harian pendapatan TIDAK tersentuh (today.inc 0) · claimed permanen · teks toast legacy',
    ms1.snap.gems === 3825
      && ms1.hudCash === 'Rp 678.351.013'
      && ms1.ls.today.inc === 0 && ms1.ls.claimed['m8'] === 1
      && ms1.msg === 'Hadiah diklaim: 200 permata dan Rp 20,0 jt.',
      'gems=' + ms1.snap.gems);

  await page.click('#ctxbody [data-corp="claim"][data-arg="a1"]');
  await page.waitForTimeout(200);
  await page.click('#ctxbody [data-corp="claim"][data-arg="a2"]');
  await page.waitForTimeout(250);
  const ms2 = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    kpi: [...document.querySelectorAll('#ctxbody .kpi')].map(k => k.textContent.trim()),
    pills: [...document.querySelectorAll('#ctxbody .pill.gr')].map(p => p.textContent.trim()),
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W81c klaim a1+a2 beruntun: permata 3625→4175 · "Siap diklaim 0" · pill "Diklaim" 3× (m8/a1/a2) · XP naik tanpa level-up (aturan addXp legacy)',
    ms2.snap.gems === 4175
      && ms2.kpi.some(t => t === 'Siap diklaim0')
      && ms2.pills.filter(t => t === 'Diklaim').length === 3
      && Math.abs(ms2.ls.xp - 14088.535622886768) < 1e-6 && ms2.ls.lvl === 31
      && ms2.ls.claimed['a1'] === 1 && ms2.ls.claimed['a2'] === 1,
    'gems=' + ms2.snap.gems);

  // W82 seksi Keuangan = blok pinjaman vKeuangan legacy (game.js 480).
  await page.click('#rail [data-rail="keuangan"]');
  await page.waitForTimeout(200);
  const fin0 = await page.evaluate(() => ({
    text: document.getElementById('ctxbody').textContent,
    kpi: [...document.querySelectorAll('#ctxbody .kpi')].map(k => k.textContent.trim()),
    loan: [...document.querySelectorAll('#ctxbody [data-corp="loan"]')].map(b =>
      ({ arg: b.dataset.arg, d: b.disabled, t: b.textContent.trim() })),
    repay: [...document.querySelectorAll('#ctxbody [data-corp="repay"]')].map(b =>
      ({ arg: b.dataset.arg, d: b.disabled, t: b.textContent.trim() })),
  }));
  check('W82a blok pinjaman legacy: "Rp 40.000.000" berjalan · bunga "Rp 32.000/hari" · plafon "Rp 491 jt" · Pinjam 10/25/50 jt aktif · Bayar 10/25 + Lunasi semua aktif',
    fin0.kpi.some(t => t === 'Pinjaman berjalanRp 40.000.000')
      && fin0.kpi.some(t => t === 'BungaRp 32.000/hari')
      && fin0.kpi.some(t => t === 'Plafon tersisaRp 491 jt')
      && fin0.loan.length === 3 && fin0.loan.every(b => !b.d)
      && fin0.repay.length === 3 && fin0.repay.every(b => !b.d)
      && fin0.text.includes('Bunga 0,08% per hari (sekitar 2,4% per bulan), ditagih tiap tengah malam. Plafon 50% dari nilai aset.'),
    'pinjam=' + fin0.loan.map(b => b.t).join('|'));

  await page.click('#ctxbody [data-corp="loan"][data-arg="10000000"]');
  await page.waitForTimeout(250);
  const fin1 = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    msg: (document.querySelector('#ctxbody .note.gn') || {}).textContent,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W82b pinjam 10 jt NYATA (loan game.js 691): utang 40→50 jt · kas +10 jt → ' + fin1.hudCash + ' · buku harian TIDAK tersentuh (inc/exp 0) · teks toast legacy',
    fin1.snap.debt === 50e6
      && fin1.hudCash === 'Rp 688.351.013'
      && fin1.ls.today.inc === 0 && fin1.ls.today.exp === 0
      && fin1.msg === 'Pinjaman Rp 10,0 jt cair.',
    'utang=' + fin1.snap.debt);

  await page.click('#ctxbody [data-corp="repay"][data-arg="25000000"]');
  await page.waitForTimeout(250);
  const finB = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    msg: (document.querySelector('#ctxbody .note.gn') || {}).textContent,
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W82c cicil 25 jt NYATA (repay game.js 692): utang 50→25 jt · kas → ' + finB.hudCash + ' · dibayar LANGSUNG — buku pengeluaran tetap 0 (bukan exp)',
    finB.snap.debt === 25e6
      && finB.hudCash === 'Rp 663.351.013'
      && finB.ls.today.exp === 0
      && finB.msg === 'Pinjaman dibayar Rp 25,0 jt.',
    'utang=' + finB.snap.debt);

  await page.click('#ctxbody [data-corp="repay"][data-arg="all"]');
  await page.waitForTimeout(250);
  const finC = await page.evaluate(() => ({
    snap: window.__W3.snap(),
    hudCash: document.getElementById('hudcash').textContent,
    repay: [...document.querySelectorAll('#ctxbody [data-corp="repay"]')].map(b => ({ d: b.disabled, t: b.textContent.trim() })),
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
  }));
  check('W82d lunasi semua NYATA: utang 25 jt → 0 · kas → ' + finC.hudCash + ' · Bayar/Lunasi kini nonaktif JUJUR (padanan tombol legacy)',
    finC.snap.debt === 0 && finC.hudCash === 'Rp 638.351.013'
      && finC.repay.length === 3 && finC.repay.every(b => b.d)
      && finC.ls.today.exp === 0,
    'utang=' + finC.snap.debt);

  // W83 stempel akhir localStorage: seluruh aksi perusahaan tersimpan.
  const finOf = await page.evaluate(() => ({
    ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
    hudCash: document.getElementById('hudcash').textContent,
    stats: window.__W3.save(),
  }));
  check('W83 localStorage stempel aksi perusahaan: gems 4175 (klaim) · claimed m8/a1/a2 · utang 0 · res.auto kembali 2 + rp 7200 (loadState W81) · staff 12 murni · kas ' + finOf.hudCash,
    finOf.ls.gems === 4175
      && finOf.ls.claimed['m8'] === 1 && finOf.ls.claimed['a1'] === 1 && finOf.ls.claimed['a2'] === 1
      && finOf.ls.debt === 0
      && finOf.ls.res.auto === 2 && finOf.ls.rp === 7200
      && finOf.ls.staff.length === 12 && finOf.ls.cands.length === 5
      && Math.abs(finOf.ls.cash - 638351012.919632) < 1,
    'tulisan save=' + finOf.stats.writes);

  check('W84 tanpa error halaman/konsol sepanjang suite (termasuk aksi perusahaan SDM/riset/misi/pinjaman)',
    errors.length === 0, errors.slice(0, 3).join('; '));

  /* ---------- fase 6 — blok akun popover pengaturan + gerbang overlay ---------- */
  // Dunia sengaja DIPUTAR KEMBALI (speed 1x) supaya semantik jeda/lanjut
  // gerbang overlay benar-benar teruji (bukan mewarisi jeda pemain).
  await page.click('#bbar [data-speed="1"]');
  await page.waitForTimeout(250);
  {
    const run0 = await page.evaluate(() => window.__W3.clock());
    check('W90a dunia berjalan sebelum blok akun diuji (paused=false, speed 1x)',
      run0.paused === false && run0.speed === 1);
  }
  await page.click('#gear');
  await page.waitForTimeout(250);
  {
    const acc0 = await page.evaluate(() => ({
      who: document.getElementById('g-acc-who').textContent,
      sub: document.getElementById('g-acc-sub').textContent,
      pill: document.getElementById('g-acc-pill').textContent,
      logoutHidden: document.getElementById('g-logout').hidden,
      auth: window.__W3.auth(),
    }));
    check('W90b blok akun popover pengaturan (tamu): "Masuk / daftar akun" · pill "Tamu" · tanpa tombol keluar · hook auth mode=guest user=null',
      acc0.who === 'Masuk / daftar akun'
      && acc0.sub === 'progres hanya tersimpan di perangkat ini'
      && acc0.pill === 'Tamu' && acc0.logoutHidden === true
      && acc0.auth.mode === 'guest' && acc0.auth.user === null);
  }
  // gerbang overlay DI ATAS dunya hidup (pemain tamu ingin masuk):
  // tombol tutup muncul (boot: hidden — W85), dunia dijeda otomatis.
  await page.click('#g-account');
  await page.waitForTimeout(350);
  {
    const ov0 = await page.evaluate(() => ({
      gate: !!document.getElementById('gate'),
      close: !document.getElementById('g-close').hidden,
      guestLabel: document.getElementById('g-guest').textContent,
      clock: window.__W3.clock(),
      gearOpen: !document.getElementById('gearpop').hidden,
    }));
    check('W91 gerbang overlay di atas dunya: tombol "Lanjut sebagai tamu" + popover pengaturan tertutup + dunia DIJEDA otomatis',
      ov0.gate && ov0.close && ov0.guestLabel === 'Lanjut sebagai tamu'
      && ov0.clock.paused === true && ov0.gearOpen === false,
      'clock.paused=' + ov0.clock.paused);
  }
  await page.keyboard.press('Escape');      // Escape menutup overlay → tetap tamu
  await page.waitForTimeout(350);
  {
    const ov1 = await page.evaluate(() => ({
      gate: !!document.getElementById('gate'),
      clock: window.__W3.clock(),
      auth: window.__W3.auth(),
      hudCash: document.getElementById('hudcash').textContent,
    }));
    check('W92 Escape menutup gerbang overlay: dunia LANJUT (jeda sebelumnya dipulihkan) · tetap tamu · HUD tetap hidup',
      !ov1.gate && ov1.clock.paused === false && ov1.auth.mode === 'guest' && /^Rp /.test(ov1.hudCash));
  }

  check('W93 tanpa error halaman/konsol sepanjang suite (termasuk gerbang akun fase 6)',
    errors.length === 0, errors.slice(0, 3).join('; '));

  /* ---------- fase 6 subsistem 2 — cloud save + migrasi tamu (W94–W101) ----------
   * Intersep fetch SEBELUM aplikasi boot (addInitScript → navigasi
   * berikutnya) dengan mock per kontrak docs/BACKEND.md (health, register,
   * login, me GET/PATCH, me/password, GET/PUT /api/saves/main dengan aturan
   * baseVersion 409 eksak dari server/src/app.js) supaya jalur login +
   * migrasi + konflik + PROFIL/pengaturan SUNGGUHAN teruji di DOM browser
   * nyata — blok W85–W87 sebelumnya memang tanpa API (jalur jujur). Mock
   * di-seed dari localStorage agar lintas reload. Save tamu yang
   * dimigrasikan = progres NYATA hasil suite (key dasar), bukan fixture
   * karangan. Blok W102–W105 (fase 6 subsistem 3) memakai mock yang sama. */
  const guestSnap = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('juragan-indonesia-v3'));
    return { day: s.day, cash: s.cash, biz: s.biz.length };
  });
  await page.addInitScript(() => {
    const SEED_KEY = '__mockapi_seed';
    const M = window.__MOCKAPI = { calls: [], users: [], saves: {}, dead: false, html: false };
    try {
      const seed = JSON.parse(localStorage.getItem(SEED_KEY) || 'null');
      if (seed) { M.users = seed.users || []; M.saves = seed.saves || {}; }
    } catch { /* seed rusak → mock kosong jujur */ }
    M.saveSeed = () => { try { localStorage.setItem(SEED_KEY, JSON.stringify({ users: M.users, saves: M.saves })); } catch { } };
    const json = (status, body) => ({ status, text: async () => JSON.stringify(body ?? null) });
    const dto = u => ({ id: 'u-' + u.username, username: u.username, email: u.email, displayName: u.displayName ?? u.username, emailVerified: u.verified, createdAt: '2026-11-30T00:00:00Z' });
    // Ganti sandi (W105) mencabut semua sesi: sessDead=true → token lama
    // 401 'token_invalid' (padanan revokasi refresh_tokens server 475);
    // login baru menghidupkan sesi lagi.
    const byToken = init => {
      const u = M.users.find(v => 'a.' + v.username === (((init && init.headers) || {}).Authorization || '').replace('Bearer ', ''));
      return u && !u.sessDead ? u : undefined;
    };
    M.handle = async (method, p, body, init) => {
      M.calls.push({ method, path: p, body });
      if (M.dead) throw new TypeError('fetch failed');
      if (M.html) return { status: 200, text: async () => '<!doctype html><title>salah sambung</title>' };
      if (p === '/api/health') return json(200, { ok: true, db: true, mailMode: 'memory', requireEmailVerification: false });
      if (p === '/api/auth/register') {
        if (String(body.password || '').length < 8) return json(400, { error: 'weak_password', message: 'Kata sandi terlalu lemah atau terlalu umum.' });
        if (M.users.some(u => u.email === body.email)) return json(409, { error: 'email_taken', message: 'Email sudah dipakai akun lain.' });
        M.users.push({ username: body.username, email: body.email, password: body.password, verified: true });
        // verifikasi tak wajib (kontrak: session? opsional) → sesi langsung
        return json(201, { user: dto(M.users[M.users.length - 1]), needsVerification: false, session: { accessToken: 'a.' + body.username, refreshToken: 'r.' + body.username, expiresIn: 900, tokenType: 'Bearer' } });
      }
      if (p === '/api/auth/login') {
        const u = M.users.find(v => v.email === body.login || v.username === body.login);
        if (!u || u.password !== body.password) return json(401, { error: 'invalid_credentials', message: 'Email/nama pengguna atau kata sandi salah.' });
        u.sessDead = false;
        M.saveSeed();
        return json(200, { user: dto(u), session: { accessToken: 'a.' + u.username, refreshToken: 'r.' + u.username, expiresIn: 900, tokenType: 'Bearer' } });
      }
      if (p === '/api/me' && method === 'GET') {
        const u = byToken(init);
        return u ? json(200, { user: dto(u) }) : json(401, { error: 'token_invalid', message: 'Sesi tidak valid atau kedaluwarsa' });
      }
      if (p === '/api/me' && method === 'PATCH') {          // server/src/app.js 430-448
        const u = byToken(init);
        if (!u) return json(401, { error: 'token_invalid', message: 'Sesi tidak valid atau kedaluwarsa' });
        if (typeof body.displayName !== 'string' || body.displayName.length < 1 || body.displayName.length > 40)
          return json(400, { error: 'invalid_request', message: 'Nama tampilan harus 1–40 karakter.' });
        const name = body.displayName.trim();
        if (!name) return json(400, { error: 'invalid_request', message: 'Nama tampilan tidak boleh kosong' });
        u.displayName = name;
        M.saveSeed();
        return json(200, { user: dto(u) });
      }
      if (p === '/api/me/password' && method === 'POST') {  // server/src/app.js 450-478
        const u = byToken(init);
        if (!u) return json(401, { error: 'token_invalid', message: 'Sesi tidak valid atau kedaluwarsa' });
        if (u.password !== body.currentPassword) return json(401, { error: 'invalid_credentials', message: 'Password saat ini salah' });
        const nw = String(body.newPassword || '');
        if (nw.length < 8) return json(400, { error: 'weak_password', message: 'Password minimal 8 karakter' });
        if (nw.toLowerCase() === u.username.toLowerCase() || nw.toLowerCase() === u.email.toLowerCase())
          return json(400, { error: 'weak_password', message: 'Password tidak boleh sama dengan username atau email' });
        u.password = nw;
        u.sessDead = true;                     // semua sesi dicabut (server 475)
        M.saveSeed();
        return json(200, { ok: true, message: 'Password diganti. Semua sesi lain dikeluarkan; silakan login lagi.' });
      }
      if (p === '/api/saves/main' && method === 'GET') {
        const u = byToken(init);
        if (!u) return json(401, { error: 'unauthorized', message: 'Butuh login.' });
        const row = M.saves['u-' + u.username];
        return row
          ? json(200, { slot: 'main', version: row.version, gameVersion: 3, data: row.data, updatedAt: row.updatedAt })
          : json(404, { error: 'not_found', message: 'Belum ada save di slot ini' });
      }
      if (p === '/api/saves/main' && method === 'PUT') {
        const u = byToken(init);
        if (!u) return json(401, { error: 'unauthorized', message: 'Butuh login.' });
        const uid = 'u-' + u.username;
        const conflict = cur => json(409, {
          error: 'conflict', message: 'Save di server berbeda dari versi yang kamu punya',
          current: cur ? { version: cur.version, gameVersion: 3, data: cur.data, updatedAt: cur.updatedAt } : null,
        });
        const row = M.saves[uid];
        if (!row) {
          if (body.baseVersion !== 0) return conflict(null);
          M.saves[uid] = { version: 1, data: body.data, updatedAt: new Date().toISOString() };
          return json(200, { slot: 'main', version: 1, updatedAt: M.saves[uid].updatedAt });
        }
        if (row.version !== body.baseVersion) return conflict(row);
        row.data = body.data;
        row.updatedAt = new Date().toISOString();
        row.version += 1;
        return json(200, { slot: 'main', version: row.version, updatedAt: row.updatedAt });
      }
      if (p === '/api/leaderboard') {                      // server/src/app.js (bagian Leaderboard)
        const u = byToken(init);
        if (!u) return json(401, { error: 'unauthorized', message: 'Butuh login' });
        // Salinan EKSAK saveWorth server (rumus worth() legacy game.js
        // 96-98; FLEET_COST = V game.js 21-23) — nilai dihitung "server"
        // dari save terunggah, bukan klaim klien.
        const FLEET_COST = { motor: 12e6, pickup: 35e6, truk: 120e6 };
        const num = x => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
        const sw = d => {
          if (!d || typeof d !== 'object' || d.v !== 3) return null;
          if (typeof d.cash !== 'number' || typeof d.name !== 'string' || !d.name.trim()) return null;
          const arr = x => (Array.isArray(x) ? x : []);
          const inv = (d.inv && typeof d.inv === 'object') ? d.inv : {};
          return num(d.cash)
            + arr(d.biz).reduce((a, b) => a + num(b && b.inv) * .7, 0)
            + arr(d.assets).reduce((a, x) => a + num(x && x.inv) * .75, 0)
            + arr(d.fleet).reduce((a, v) => a + (FLEET_COST[v && v.type] || 0) * .7 * num(v && v.cond) / 100, 0)
            + num(inv.daging) * 25000 + num(inv.bumbu) * 20000 + num(inv.ag) * 3000
            - num(d.debt);
        };
        const scored = [];
        for (const [uid, row] of Object.entries(M.saves)) {
          const w = sw(row.data);
          if (w === null) continue;
          scored.push({
            userId: uid, username: uid.slice(2),
            name: String(row.data.name).slice(0, 60),
            level: Math.max(1, Math.floor(num(row.data.lvl) || 1)),
            worth: w, updatedAt: row.updatedAt,
          });
        }
        scored.sort((a, b) => b.worth - a.worth || String(a.username).localeCompare(String(b.username)));
        const toEntry = (e, i) => ({
          rank: i + 1, name: e.name, username: e.username, level: e.level,
          worth: e.worth, updatedAt: e.updatedAt, mine: e.userId === 'u-' + u.username,
        });
        const myIdx = scored.findIndex(e => e.userId === 'u-' + u.username);
        return json(200, {
          total: scored.length,
          entries: scored.slice(0, 20).map((e, i) => toEntry(e, i)),
          me: myIdx >= 0 ? toEntry(scored[myIdx], myIdx) : null,
        });
      }
      return json(404, { error: 'not_found', message: 'Endpoint tidak ditemukan.' });
    };
    const real = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = String(input instanceof Request ? input.url : input);
      if (url.indexOf('/api/') === -1) return real(input, init);
      const method = (init && init.method) || 'GET';
      let body = {};
      if (init && init.body) { try { body = JSON.parse(init.body); } catch { body = {}; } }
      const p = url.replace(/^https?:\/\/[^/]+/, '').split('?')[0];
      const r = await M.handle(method, p, body, init);
      return { status: r.status, text: r.text };
    };
  });

  // sesi/prefs/meta bersih → gerbang muncul; save tamu (progres nyata
  // suite) DIBIARKAN + lastTs segar supaya tawaran offline tak mengganggu.
  await page.evaluate(() => {
    localStorage.removeItem('juragan-auth');
    localStorage.removeItem('juragan-indonesia-v3:prefs');
    localStorage.removeItem('juragan-indonesia-v3:cloudmeta');
    const s = JSON.parse(localStorage.getItem('juragan-indonesia-v3'));
    s.lastTs = Date.now();
    localStorage.setItem('juragan-indonesia-v3', JSON.stringify(s));
  });
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#gate', { timeout: 15000 });
  await page.waitForFunction(() => (window.__MOCKAPI || {}).calls, null, { timeout: 8000 });
  {
    const hb = await page.evaluate(() => ({
      healthCalled: window.__MOCKAPI.calls.some(c => c.path === '/api/health'),
      bannerHidden: document.getElementById('g-health').hidden,
    }));
    check('W94a mock API hidup (kontrak BACKEND.md): health terjawab → TANPA banner offline',
      hb.healthCalled && hb.bannerHidden);
  }
  await page.click('#g-to-reg');
  await page.fill('#g-reg-name', 'budicloud');
  await page.fill('#g-reg-email', 'budicloud@example.com');
  await page.fill('#g-reg-pw', 'Rahasia-Kuat-77');
  await page.fill('#g-reg-pw2', 'Rahasia-Kuat-77');
  await page.check('#g-terms');
  await page.click('#g-do-reg');
  await page.waitForSelector('#cloudov h2', { timeout: 15000 });
  {
    const mig = await page.evaluate(snap => ({
      h2: document.querySelector('#cloudov h2').textContent,
      body: document.querySelector('#cloudov').textContent,
      day: snap.day,
    }), guestSnap);
    check('W94b login akun baru + save tamu ada + cloud kosong → tawaran MIGRASI dengan progres nyata (Hari ' + mig.day + ' · Lv · kas Rp)',
      /Pindahkan progres tamu/.test(mig.h2)
      && mig.body.includes('Hari ' + mig.day) && /Lv /.test(mig.body) && /kas Rp /.test(mig.body)
      && /budicloud/.test(mig.body));
  }
  await page.click('#cloudov [data-cloud="migrate"]');
  await page.waitForFunction(() => {
    const c = document.querySelector('#stage canvas');
    const f = (document.getElementById('fps') || {}).textContent || '';
    const cash = (document.getElementById('hudcash') || {}).textContent || '';
    return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test(f) && /^Rp /.test(cash));
  }, null, { timeout: 15000 });
  {
    const mig2 = await page.evaluate(snap => {
      const acc = JSON.parse(localStorage.getItem('juragan-indonesia-v3:u-budicloud') || 'null');
      return {
        puts: window.__MOCKAPI.calls.filter(c => c.method === 'PUT' && c.path === '/api/saves/main'),
        acc, baseExists: localStorage.getItem('juragan-indonesia-v3') !== null,
        meta: JSON.parse(localStorage.getItem('juragan-indonesia-v3:cloudmeta') || '{}'),
        cloud: window.__W3.cloud(),
        snap,
      };
    }, guestSnap);
    check('W95a migrasi sukses: putSave(baseVersion 0) → v1 · key akun = progres tamu (Hari ' + guestSnap.day + ') · key tamu TIDAK dihapus · meta v1 · hook cloud synced v1',
      mig2.puts.some(c => c.body.baseVersion === 0)
      && mig2.acc && mig2.acc.day === guestSnap.day && Math.abs(mig2.acc.cash - guestSnap.cash) < 1
      && mig2.baseExists
      && mig2.meta['u-budicloud'] && mig2.meta['u-budicloud'].v === 1
      && mig2.cloud.status.kind === 'synced' && mig2.cloud.status.v === 1
      && mig2.cloud.key === 'juragan-indonesia-v3:u-budicloud');
  }
  // jeda SEGERA supaya rollover tidak menambah putSave otomatis sebelum
  // blok angka-eksak berikut (ekonomi 1x rollover tiap ~24 dtk).
  await page.click('#bbar [data-speed="0"]');
  await page.click('#gear');
  await page.waitForTimeout(250);
  {
    const gear1 = await page.evaluate(() => ({
      who: document.getElementById('g-acc-who').textContent,
      cloudRow: !document.getElementById('g-cloudrow').hidden,
      sub: document.getElementById('g-cloud-sub').textContent,
      pill: document.getElementById('g-cloud-pill').textContent,
      push: !document.getElementById('g-push').hidden,
      pull: !document.getElementById('g-pull').hidden,
    }));
    check('W95b popover akun: identitas budicloud + baris sinkron TAMPIL · status "tersinkron · versi 1" + pill Tersinkron + tombol Simpan/Muat hidup',
      gear1.who === 'budicloud' && gear1.cloudRow && gear1.push && gear1.pull
      && /^tersinkron · versi 1/.test(gear1.sub) && gear1.pill === 'Tersinkron');
  }
  await page.click('#hudclock');                     // tutup popover (klik luar)
  await page.click('#gear');
  await page.click('#g-push');                       // Simpan ke cloud (manual)
  await page.waitForFunction(() => /^tersinkron · versi 2/.test(document.getElementById('g-cloud-sub').textContent), null, { timeout: 8000 });
  {
    const push1 = await page.evaluate(() => ({
      sub: document.getElementById('g-cloud-sub').textContent,
      puts: window.__MOCKAPI.calls.filter(c => c.method === 'PUT').map(c => c.body.baseVersion),
      ver: window.__MOCKAPI.saves['u-budicloud'].version,
      meta: JSON.parse(localStorage.getItem('juragan-indonesia-v3:cloudmeta'))['u-budicloud'].v,
    }));
    check('W96 Simpan ke cloud NYATA: putSave(base=1) → v2 · meta v2 · status "versi 2"',
      push1.puts[push1.puts.length - 1] === 1 && push1.ver === 2 && push1.meta === 2
      && /^tersinkron · versi 2/.test(push1.sub));
  }
  await page.click('#hudclock');
  // push OTOMATIS: jalankan dunia 4x → rollover hari men-save → auto-push
  // (throttle 30 dtk di cloud.ts) — poll sampai PUT tambahan SUNGGUHAN ada
  // (pola W53a: poll-until, bukan sleep tetap).
  await page.click('#bbar [data-speed="4"]');
  {
    const base = await page.evaluate(() => window.__MOCKAPI.calls.filter(c => c.method === 'PUT').length);
    let autoOk = false;
    for (let t = 0; t < 60 && !autoOk; t++) {
      await page.waitForTimeout(1000);
      autoOk = await page.evaluate(n => window.__MOCKAPI.calls.filter(c => c.method === 'PUT').length > n, base);
    }
    const auto = await page.evaluate(() => ({
      puts: window.__MOCKAPI.calls.filter(c => c.method === 'PUT').map(c => c.body.baseVersion),
      ver: window.__MOCKAPI.saves['u-budicloud'].version,
    }));
    check('W97 push OTOMATIS rollover (4x): PUT tambahan tanpa klik · versi cloud naik ≥3 · status tetap jujur',
      autoOk && auto.ver >= 3 && auto.puts.length >= 3, 'versi=' + auto.ver);
  }
  await page.click('#bbar [data-speed="0"]');
  // "perangkat lain" menulis v7 (Hari 500) → reload → sesi dipulihkan →
  // modal "cloud lebih baru" → pakai cloud → backup lokal lama dulu.
  await page.evaluate(() => {
    const M = window.__MOCKAPI;
    const raw = localStorage.getItem('juragan-indonesia-v3:u-budicloud');
    const s = JSON.parse(raw);
    s.lastTs = Date.now();                            // tawaran offline tak mengganggu boot
    localStorage.setItem('juragan-indonesia-v3:u-budicloud', JSON.stringify(s));
    const other = JSON.parse(raw);
    other.day = 500; other.cash = 999888777; other.name = 'Budi Cloud';
    M.saves['u-budicloud'] = { version: 7, data: other, updatedAt: new Date().toISOString() };
    M.saveSeed();
  });
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#cloudov h2', { timeout: 15000 });
  {
    const newer = await page.evaluate(() => ({
      h2: document.querySelector('#cloudov h2').textContent,
      body: document.querySelector('#cloudov').textContent,
    }));
    check('W98a reload dengan sesi dipulihkan + cloud v7 > meta → modal "Ada simpanan cloud yang lebih baru" (Hari 500 vs lokal)',
      /simpanan cloud yang lebih baru/.test(newer.h2) && /Hari 500/.test(newer.body) && /versi 7/.test(newer.body));
  }
  await page.click('#cloudov [data-cloud="cloud"]');
  await page.waitForFunction(() => {
    const c = document.querySelector('#stage canvas');
    const f = (document.getElementById('fps') || {}).textContent || '';
    return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test(f));
  }, null, { timeout: 15000 });
  {
    const loaded = await page.evaluate(() => ({
      clock: document.getElementById('hudclock').textContent,
      acc: JSON.parse(localStorage.getItem('juragan-indonesia-v3:u-budicloud')),
      backup: JSON.parse(localStorage.getItem('juragan-indonesia-v3:backup:u-budicloud') || 'null'),
      meta: JSON.parse(localStorage.getItem('juragan-indonesia-v3:cloudmeta'))['u-budicloud'].v,
    }));
    check('W98b pakai cloud: dunia boot Hari 500 · key cadangan = lokal lama (never delete progress) · meta v7',
      /Hari 500/.test(loaded.clock)
      && loaded.acc.day === 500 && Math.abs(loaded.acc.cash - 999888777) < 1
      && loaded.backup && loaded.backup.v === 3 && loaded.backup.day !== 500
      && loaded.meta === 7);
  }
  // konflik push manual: "perangkat lain" menulis v9 (Hari 600) → Simpan →
  // 409 → modal → pakai browser → putSave(base=9) → v10.
  await page.evaluate(() => {
    const M = window.__MOCKAPI;
    const other2 = JSON.parse(localStorage.getItem('juragan-indonesia-v3:u-budicloud'));
    other2.day = 600;
    M.saves['u-budicloud'] = { version: 9, data: other2, updatedAt: new Date().toISOString() };
    M.saveSeed();
  });
  await page.click('#gear');
  await page.click('#g-push');
  await page.waitForSelector('#cloudov h2', { timeout: 15000 });
  {
    const conf = await page.evaluate(() => ({
      h2: document.querySelector('#cloudov h2').textContent,
    }));
    check('W99a push basi (meta 7 vs cloud 9) → 409 → modal "Simpanan cloud berubah" — bukan penimpaan diam-diam',
      /Simpanan cloud berubah/.test(conf.h2));
  }
  await page.click('#cloudov [data-cloud="local"]');
  await page.waitForFunction(() => /^tersinkron · versi 10/.test(document.getElementById('g-cloud-sub').textContent), null, { timeout: 8000 });
  {
    const conf2 = await page.evaluate(() => ({
      puts: window.__MOCKAPI.calls.filter(c => c.method === 'PUT').map(c => ({ b: c.body.baseVersion, day: c.body.data.day })),
      save: window.__MOCKAPI.saves['u-budicloud'],
      sub: document.getElementById('g-cloud-sub').textContent,
      meta: JSON.parse(localStorage.getItem('juragan-indonesia-v3:cloudmeta'))['u-budicloud'].v,
    }));
    check('W99b pilih browser → putSave(base=9) → v10 · data cloud kini = lokal (Hari 500) · meta v10 · status "versi 10"',
      conf2.puts.some(p => p.b === 7 && p.day === 500) && conf2.puts.some(p => p.b === 9 && p.day === 500)
      && conf2.save.version === 10 && conf2.save.data.day === 500
      && conf2.meta === 10 && /^tersinkron · versi 10/.test(conf2.sub));
  }
  // kejujuran offline di jalur nyata: server mati → pill Offline, meta
  // TIDAK naik (tidak pernah sukses palsu).
  await page.evaluate(() => { window.__MOCKAPI.dead = true; });
  await page.click('#gear');
  await page.click('#g-push');
  await page.waitForFunction(() => document.getElementById('g-cloud-pill').textContent === 'Offline', null, { timeout: 8000 });
  {
    const off = await page.evaluate(() => ({
      pill: document.getElementById('g-cloud-pill').textContent,
      sub: document.getElementById('g-cloud-sub').textContent,
      meta: JSON.parse(localStorage.getItem('juragan-indonesia-v3:cloudmeta'))['u-budicloud'].v,
    }));
    check('W100 server mati → pill Offline + sub "server tak terjangkau" · meta tetap v10 (anti fake-sync)',
      off.pill === 'Offline' && /server tak terjangkau/.test(off.sub) && off.meta === 10);
    await page.evaluate(() => { window.__MOCKAPI.dead = false; });
  }

  /* ---------- fase 6 subsistem 3 — profil & pengaturan akun (W102–W105) ----------
   * Di atas mock API yang sama (sekarang hidup kembali): baris popover
   * Nama perusahaan / Nama tampilan akun / Ganti kata sandi → modal
   * src/app/profile.ts. Ganti sandi → kontrak: SEMUA sesi dicabut →
   * reload → GERBANG → login ulang dengan sandi baru (end-to-end). */
  {
    // W102 — ganti nama perusahaan (sapu rename legacy game.js 707).
    await page.click('#gear');
    await page.click('#g-corp');
    await page.waitForSelector('#profov h2', { timeout: 8000 });
    const corpOpen = await page.evaluate(() => ({
      h2: document.querySelector('#profov h2').textContent,
      val: document.getElementById('pf-name').value,
      max: document.getElementById('pf-name').getAttribute('maxlength'),
    }));
    await page.fill('#pf-name', 'PT Suka Maju Nusantara');
    await page.click('#pf-save');
    await page.waitForFunction(() => !document.getElementById('pf-ok').hidden, null, { timeout: 8000 });
    const corp = await page.evaluate(() => ({
      ok: document.getElementById('pf-ok').textContent,
      hud: document.getElementById('hudname').textContent,
      sub: document.getElementById('g-corp-sub').textContent,
      ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3:u-budicloud')).name,
    }));
    check('W102 ganti nama perusahaan NYATA (rename legacy): modal terisi nama lama + maxlength 28 → Simpan → HUD #hudname + baris popover + localStorage key akun semuanya "' + corp.hud + '" (save kebijakan fase 5)',
      corpOpen.h2 === 'Nama perusahaan' && corpOpen.val === 'Budi Cloud' && corpOpen.max === '28'
      && corp.ok === 'Nama disimpan.'
      && corp.hud === 'PT Suka Maju Nusantara' && corp.sub === 'PT Suka Maju Nusantara'
      && corp.ls === 'PT Suka Maju Nusantara');

    // W103 — ganti nama tampilan akun (PATCH /api/me, kontrak 1–40).
    await page.click('#profov [data-prof="close"]');
    await page.click('#gear');
    await page.click('#g-dname');
    await page.waitForSelector('#profov h2', { timeout: 8000 });
    const dnOpen = await page.evaluate(() => document.getElementById('pf-name').value);
    await page.fill('#pf-name', 'Budi Sang Juragan');
    await page.click('#pf-save');
    await page.waitForFunction(() => !document.getElementById('pf-ok').hidden, null, { timeout: 8000 });
    const dn = await page.evaluate(() => ({
      patch: window.__MOCKAPI.calls.filter(c => c.method === 'PATCH').map(c => c.body.displayName),
      sub: document.getElementById('g-dname-sub').textContent,
      hook: (window.__W3.auth() || {}).user,
      seeded: window.__MOCKAPI.users.find(u => u.username === 'budicloud').displayName,
    }));
    check('W103 ganti nama tampilan NYATA: PATCH /api/me {displayName:"Budi Sang Juragan"} → identitas akun (hook auth) + baris popover + seed mock (lintas reload) mengikuti respons server',
      dnOpen === 'budicloud' && dn.patch[dn.patch.length - 1] === 'Budi Sang Juragan'
      && dn.sub === 'Budi Sang Juragan' && dn.hook.displayName === 'Budi Sang Juragan'
      && dn.seeded === 'Budi Sang Juragan');

    // W104 — ganti sandi: currentPassword salah → pesan eksak server,
    // modal tetap terbuka, sesi TIDAK dibersihkan (bug klien lama diperbaiki).
    await page.click('#profov [data-prof="close"]');
    await page.click('#gear');
    await page.click('#g-pass');
    await page.waitForSelector('#pf-cur', { timeout: 8000 });
    await page.fill('#pf-cur', 'SALAH-sekali');
    await page.fill('#pf-new', 'Rahasia-Baru-88');
    await page.fill('#pf-new2', 'Rahasia-Baru-88');
    await page.click('#pf-save');
    await page.waitForFunction(() => document.getElementById('pf-err').textContent === 'Password saat ini salah', null, { timeout: 8000 });
    const pwBad = await page.evaluate(() => ({
      err: document.getElementById('pf-err').textContent,
      open: !document.getElementById('profov').hidden,
      session: !!localStorage.getItem('juragan-auth'),
      prefs: JSON.parse(localStorage.getItem('juragan-indonesia-v3:prefs') || '{}'),
    }));
    check('W104 currentPassword salah → pesan EKSAK server "Password saat ini salah" · modal tetap terbuka · sesi TIDAK dibersihkan (401 bisnis ≠ 401 autentikasi) · prefs tamu tetap kosong',
      pwBad.err === 'Password saat ini salah' && pwBad.open
      && pwBad.session === true && pwBad.prefs.guest === undefined);

    // W105 — ganti sandi sukses: SEMUA sesi dicabut → reload → GERBANG →
    // login ulang dengan sandi BARU → dunia boot sebagai akun.
    await page.fill('#pf-cur', 'Rahasia-Kuat-77');
    await page.fill('#pf-new', 'Rahasia-Baru-88');
    await page.fill('#pf-new2', 'Rahasia-Baru-88');
    await page.click('#pf-save');
    await page.waitForSelector('#gate', { timeout: 20000 });   // reload → gerbang jujur
    {
      const after = await page.evaluate(() => ({
        session: localStorage.getItem('juragan-auth'),
        prefs: JSON.parse(localStorage.getItem('juragan-indonesia-v3:prefs') || '{}'),
        saveName: JSON.parse(localStorage.getItem('juragan-indonesia-v3:u-budicloud')).name,
      }));
      check('W105a ganti sandi sukses: kontrak "semua sesi dicabut" → sesi klien terhapus · prefs tamu dibersihkan (boot = GERBANG, bukan diam-diam tamu) · flush live→disk mempertahankan nama baru',
        after.session === null && after.prefs.guest === false
        && after.saveName === 'PT Suka Maju Nusantara');
    }
    await page.fill('#g-login-id', 'budicloud');
    await page.fill('#g-login-pw', 'Rahasia-Baru-88');
    await page.click('#g-do-login');
    await page.waitForFunction(() => {
      const c = document.querySelector('#stage canvas');
      const f = (document.getElementById('fps') || {}).textContent || '';
      return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test(f));
    }, null, { timeout: 20000 });
    {
      const relog = await page.evaluate(() => ({
        auth: window.__W3.auth(),
        cloud: window.__W3.cloud(),
        hud: document.getElementById('hudname').textContent,
        saveVer: window.__MOCKAPI.saves['u-budicloud'].version,
        meta: JSON.parse(localStorage.getItem('juragan-indonesia-v3:cloudmeta'))['u-budicloud'].v,
      }));
      // Dunia berjalan 1x setelah login → auto-push rollover sah menaikkan
      // versi (≥ v10); asersi jujur: status synced PADA versi cloud nyata,
      // meta sepakat, versi hanya pernah naik.
      check('W105b login ulang dengan sandi BARU (sandi lama dicabut server): dunia boot sebagai akun · status cloud TERSINKRON pada versi nyata (tanpa modal konflik) · nama perusahaan + tampilan hasil flush tersimpan',
        relog.auth.mode === 'account' && relog.auth.user.username === 'budicloud'
        && relog.auth.user.displayName === 'Budi Sang Juragan'
        && relog.hud === 'PT Suka Maju Nusantara'
        && relog.cloud.status.kind === 'synced'
        && relog.cloud.status.v === relog.saveVer && relog.meta === relog.saveVer
        && relog.saveVer >= 10,
        'auth.user="' + relog.auth.user.username + '" · hud="' + relog.hud + '" · cloud v' + relog.cloud.status.v + ' (save v' + relog.saveVer + ')');
    }

    /* ---------- fase 6 subsistem 4 — LEADERBOARD (W106–W108) ----------
     * Endpoint GET /api/leaderboard kini ADA (server/src/app.js): nilai
     * dihitung server dari save VER 3 terunggah — aturan mock salinan
     * EKSAK (worth legacy game.js 96-98, skip non-VER3/rusak, top 20 +
     * `me` di luar top, tie-break username). UI: seksi rail "Peringkat"
     * (padanan NAV leaderboard legacy, tab 'lb' — tab 'pr' Prestasi
     * sudah tercakup seksi Misi). Kejujuran: tamu = tanpa jaringan +
     * ajakan masuk; galat server = pesan merah + data lama dilabel;
     * tidak pernah daftar karangan. */
    await page.click('#bbar [data-speed="0"]');      // bekukan ekonomi → nilai save stabil
    await page.waitForTimeout(250);
    // seed pemain lain + save rusak (jujur tak diranking) ke mock.
    await page.evaluate(() => {
      const M = window.__MOCKAPI;
      const mk = (name, data) => { M.saves['u-' + name] = { version: 1, data, updatedAt: '2026-11-29T00:00:00Z' }; };
      mk('sariwang', { v: 3, name: 'Sari Wangi Group', lvl: 40, cash: 3e9, debt: 0, biz: [{ inv: 1e9 }], assets: [], fleet: [], inv: {} });
      mk('tokokecil', { v: 3, name: 'Toko Kecil', lvl: 5, cash: 5e6, debt: 0, biz: [], assets: [], fleet: [], inv: {} });
      mk('rusak', { v: 3, cash: 'banyak', name: 'Rusak' });
      M.saveSeed();
    });
    await page.click('#rail [data-rail="peringkat"]');
    await page.waitForFunction(() => window.__W3.leaderboard().status === 'ok', null, { timeout: 8000 });
    {
      const lb = await page.evaluate(() => ({
        hook: window.__W3.leaderboard(),
        // atomik dengan hook: data yang barusan dipakai "server" mock
        mine: window.__MOCKAPI.saves['u-budicloud'].data,
        calls: window.__MOCKAPI.calls.filter(c => c.path === '/api/leaderboard').length,
        title: document.getElementById('ctxtitle').textContent,
        rows: document.querySelectorAll('#ctxbody .row').length,
        kamu: (document.querySelector('#ctxbody .row.on') || {}).textContent || '',
        kpis: [...document.querySelectorAll('#ctxbody .kpi b')].map(b => b.textContent.trim()),
        note: (document.querySelector('#ctxbody .note') || {}).textContent || '',
        refresh: !!document.querySelector('#ctxbody [data-lb="refresh"]'),
      }));
      // worth server atas data yang SAMA (kalkulasi node, rumus salinan).
      const num = x => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
      const worthOf = d => {
        const inv = d.inv || {};
        return num(d.cash)
          + (d.biz || []).reduce((a, b) => a + num(b.inv) * .7, 0)
          + (d.assets || []).reduce((a, x) => a + num(x.inv) * .75, 0)
          + (d.fleet || []).reduce((a, v) => a + ({ motor: 12e6, pickup: 35e6, truk: 120e6 }[v.type] || 0) * .7 * num(v.cond) / 100, 0)
          + num(inv.daging) * 25000 + num(inv.bumbu) * 20000 + num(inv.ag) * 3000 - num(d.debt);
      };
      const meWorth = worthOf(lb.mine);
      const rivalWs = (lb.mine.rivals || []).map(r => r.w);
      const all = [...rivalWs, 3.7e9, 5e6, meWorth].sort((a, b) => b - a);
      const expRank = all.indexOf(meWorth) + 1;
      check('W106a seksi Peringkat AKUN: GET /api/leaderboard dipanggil → status ok · nilai KAMU = hitungan SERVER atas save terunggah (bukan klaim klien) · save rusak jujur tak diranking (total 3)',
        lb.calls >= 1 && lb.hook.status === 'ok' && lb.hook.guest === false
        && lb.hook.total === 3 && lb.hook.me.username === 'budicloud' && lb.hook.me.mine === true
        && Math.abs(lb.hook.meRow.w - meWorth) < 1e-6 && lb.hook.meRow.src === 'server',
        'server-worth=' + lb.hook.meRow.w + ' vs node ' + meWorth);
      check('W106b tampilan: 12 baris (9 NPC + 2 pemain + KAMU disorot) · KPI peringkat #' + expRank + ' (posisi gabungan legacy lbAll) · pill server · catatan "SEMENTARA · dihitung SERVER · belum anti-curang" · tombol muat ulang',
        lb.title === 'Peringkat' && lb.rows === 12
        && lb.kpis[0] === '#' + expRank && lb.kpis[1] === '12'
        && /server$/.test(lb.kpis[2]) && lb.kamu.includes('Kamu')
        && /dihitung SERVER/.test(lb.note) && /SEMENTARA/.test(lb.note) && /belum anti-curang/.test(lb.note) && lb.refresh === true
        && lb.hook.rank === expRank,
        'kpi=' + lb.kpis.join(' | '));
    }

    // W107 — galat jujur saat menyegarkan: server mati → pesan merah,
    // data lama TETAP tampil (dilabel), tanpa daftar karangan; hidup lagi.
    await page.evaluate(() => { window.__MOCKAPI.dead = true; });
    await page.click('#ctxbody [data-lb="refresh"]');
    await page.waitForFunction(() => window.__W3.leaderboard().status === 'error', null, { timeout: 8000 });
    {
      const err = await page.evaluate(() => ({
        hook: window.__W3.leaderboard(),
        note: (document.querySelector('#ctxbody .note.rd') || {}).textContent || '',
        rows: document.querySelectorAll('#ctxbody .row').length,
      }));
      check('W107 muat ulang saat server mati → pesan merah "gagal dimuat" jujur + data terakhir TETAP tampil (12 baris, dilabel basi)',
        err.hook.status === 'error' && /gagal dimuat/.test(err.note) && /data terakhir/.test(err.note)
        && err.rows === 12 && err.hook.error === 'Tidak bisa terhubung ke server');
    }
    await page.evaluate(() => { window.__MOCKAPI.dead = false; });
    await page.click('#ctxbody [data-lb="refresh"]');
    await page.waitForFunction(() => window.__W3.leaderboard().status === 'ok', null, { timeout: 8000 });

    // W108 — TAMU jujur: tanpa sesi + tanpa jaringan — peringkat lokal
    // (NPC + kamu, label lokal) + ajakan masuk akun; TIDAK ada panggilan
    // /api/leaderboard. Keluar via hapus sesi + reload → gerbang → tamu.
    await page.evaluate(() => {
      localStorage.removeItem('juragan-auth');
      localStorage.removeItem('juragan-indonesia-v3:prefs');
      const s = JSON.parse(localStorage.getItem('juragan-indonesia-v3'));
      s.lastTs = Date.now();
      localStorage.setItem('juragan-indonesia-v3', JSON.stringify(s));
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('#gate', { timeout: 20000 });
    await page.click('#g-guest');
    await page.waitForFunction(() => {
      const c = document.querySelector('#stage canvas');
      const f = (document.getElementById('fps') || {}).textContent || '';
      return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test(f));
    }, null, { timeout: 20000 });
    await page.click('#rail [data-rail="peringkat"]');
    await page.waitForTimeout(400);
    {
      const guest = await page.evaluate(() => ({
        hook: window.__W3.leaderboard(),
        rows: document.querySelectorAll('#ctxbody .row').length,
        note: (document.querySelector('#ctxbody .note') || {}).textContent || '',
        refresh: !!document.querySelector('#ctxbody [data-lb="refresh"]'),
        kpis: [...document.querySelectorAll('#ctxbody .kpi b')].map(b => b.textContent.trim()),
        // save tamu lokal — sumber nilai baris KAMU (label lokal)
        save: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
        calls: window.__MOCKAPI.calls.some(c => c.path === '/api/leaderboard'),
      }));
      const num = x => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
      const worthOf = d => {
        const inv = d.inv || {};
        return num(d.cash)
          + (d.biz || []).reduce((a, b) => a + num(b.inv) * .7, 0)
          + (d.assets || []).reduce((a, x) => a + num(x.inv) * .75, 0)
          + (d.fleet || []).reduce((a, v) => a + ({ motor: 12e6, pickup: 35e6, truk: 120e6 }[v.type] || 0) * .7 * num(v.cond) / 100, 0)
          + num(inv.daging) * 25000 + num(inv.bumbu) * 20000 + num(inv.ag) * 3000 - num(d.debt);
      };
      const localWorth = worthOf(guest.save);
      const rivals = guest.save.rivals || [];
      const expRank = [...rivals.map(r => r.w), localWorth].sort((a, b) => b - a).indexOf(localWorth) + 1;
      check('W108 tamu jujur: TANPA panggilan /api/leaderboard · 10 baris (9 NPC + KAMU lokal) · label "lokal" · ajakan masuk akun · tanpa tombol muat ulang',
        guest.hook.guest === true && guest.hook.status === 'idle' && guest.calls === false
        && guest.rows === 10 && guest.hook.meRow.src === 'lokal'
        && Math.abs(guest.hook.meRow.w - localWorth) < 1e-6 && guest.hook.rank === expRank
        && /tamu/.test(guest.note) && /Masuk \/ daftar akun/.test(guest.note) && guest.refresh === false
        && /lokal$/.test(guest.kpis[2]),
        'lokal-worth=' + guest.hook.meRow.w + ' rank#' + guest.hook.rank);
    }
    /* ---------- fase 6 PENUTUP — MIGRASI SAVE LAMA (W110) ----------
     * Save VER 3 parsal (field ternormalisasi absen — kontrak
     * SaveStateOnDisk types.ts; audit: TIDAK ada format VER < 3 di
     * sejarah repo, game lahir VER=3 di c458b31) kini dinormalkan di
     * boot jalur v3: loadSave → migrateSave (src/ts/migrate.ts salinan
     * EKSAK migrate() game.js 746 + ensureTiles v2.js 55) → dunia.
     * Never delete progress: byte asli ke key `…:backup:migrate` bila
     * migrasi mengubah apa pun; save versi asing (v:2) tetap ditolak
     * jujur (paritas start() legacy) TANPA ditimpa. */
    // W110 — boot parsal: prefs.guest masih true dari W108 → reload
    // langsung ke dunia (tanpa gerbang — pola W89).
    const rebootWorld = () => page.reload({ waitUntil: 'load' }).then(() => page.waitForFunction(() => {
      const c = document.querySelector('#stage canvas');
      const f = (document.getElementById('fps') || {}).textContent || '';
      return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test(f));
    }, null, { timeout: 20000 }));
    const parsalRaw = buildParsalJson();
    await page.evaluate(raw => {
      // boot bersih untuk blok ini: buang sisa suite + cadangan lama
      localStorage.removeItem('juragan-indonesia-v3:backup:migrate');
      localStorage.setItem('juragan-indonesia-v3', raw);
    }, parsalRaw);
    await rebootWorld();
    await page.click('#bbar [data-speed="0"]');      // bekukan ekonomi → nilai stabil
    await page.waitForTimeout(250);
    {
      const mig = await page.evaluate(() => ({
        hook: window.__W3.migrate(),
        clock: window.__W3.clock(),
        name: document.getElementById('hudname').textContent,
        entities: window.__W3.scene.entities.length,
        active: localStorage.getItem('juragan-indonesia-v3'),
        backup: localStorage.getItem('juragan-indonesia-v3:backup:migrate'),
      }));
      check('W110a boot dari save parsal: dinormalkan migrate() (fields urutan eksak) · cadangan = byte ASLI · key aktif tak ditimpa saat load · dunia dari save pemain (nama/hari), bukan fixture demo',
        JSON.stringify(mig.hook.fields) === JSON.stringify(['set', 'set.mute', 'set.vol', 'seed', 'wseed', 'tut', 'speed', 'fleet:1', 'tiles:1'])
        && mig.hook.backup === parsalRaw
        && mig.active === parsalRaw                     // load tidak menulis; save pertama yang menulis
        && mig.name === 'PT Warisan Lama' && mig.clock.day === 77
        && mig.entities === 4                           // x1 tanpa petak tetap dirender (ensureTiles)
        && JSON.parse(mig.active).set === undefined,    // masih parsal di disk sampai save pertama
        'fields=' + (mig.hook.fields || []).join(',') + ' · ' + mig.name + ' Hari ' + mig.clock.day);
      // W110b — save alami (rollover hari) menulis BENTUK TERNORMALISASI;
      // cadangan tetap byte asli (never delete progress).
      await page.evaluate(() => window.__W3.debug.simHours(24));
      const after = await page.evaluate(() => ({
        active: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
        backup: localStorage.getItem('juragan-indonesia-v3:backup:migrate'),
        saveStats: window.__W3.save(),
      }));
      const x1 = after.active.biz.find(b => b.id === 'x1');
      check('W110b rollover setelah migrasi: key aktif kini BENTUK TERNORMALISASI (v3 · set.mute/vol · seed/wseed angka · tut · speed 1 · armada pickup · petak x1 kembali) · cadangan tetap byte asli',
        after.active.v === 3 && after.active.day === 78 && after.active.set.mute === true
        && JSON.stringify(after.active.set.vol) === JSON.stringify({ amb: .4, mus: .3, sfx: .6 })
        && Number.isFinite(after.active.seed) && Number.isFinite(after.active.wseed)
        && after.active.tut.step === 1 && after.active.speed === 1
        && after.active.fleet[0].type === 'pickup'
        && x1.tile.i === 3 && x1.tile.j === 4
        && after.saveStats.writes >= 1 && after.backup === parsalRaw,
        'day=' + after.active.day + ' · seed=' + after.active.seed + ' · writes=' + after.saveStats.writes);
    }
    // W110c — versi asing v:2 DITOLAK jujur (paritas start() legacy):
    // dunia fixture demo, save itu TIDAK PERNAH ditimpa.
    const v2Raw = JSON.stringify({ v: 2, day: 5, name: 'Pemain Versi Dua', biz: [] });
    await page.evaluate(raw => localStorage.setItem('juragan-indonesia-v3', raw), v2Raw);
    await rebootWorld();
    await page.waitForTimeout(300);
    {
      const v2 = await page.evaluate(() => ({
        clock: window.__W3.clock(),
        name: document.getElementById('hudname').textContent,
        hook: window.__W3.migrate(),
        raw: localStorage.getItem('juragan-indonesia-v3'),
        writes: window.__W3.save().writes,
      }));
      check('W110c save v:2 versi asing → ditolak jujur: dunia fixture demo (Hari 62, nama fixture) · save v:2 BYTE-PERSIS tak tersentuh · tanpa migrasi · nol tulisan',
        v2.clock.day === 62 && v2.name === 'Juragan Muda Group'
        && v2.raw === v2Raw
        && v2.hook.fields === null && v2.writes === 0,
        'day=' + v2.clock.day + ' · raw=' + (v2.raw || '').slice(0, 30));
    }

    /* ---------- fase 7 subsistem 1 — TUTORIAL KONTEKSTUAL (W112) ----------
     * Mesin murni src/ts/tutorial.ts (salinan EKSAK TUT/tut/tutCard
     * v2.js 30-32 + tutskip/tutreset game.js 717-718; 3 langkah perluasan
     * spec — camera/upe/auto — DI EKOR urutan supaya nilai tut.step save
     * lama tetap bermakna). Kartu mengapung atas dunia (klik TEMBUS —
     * pointer-events none kecuali tombol Lewati); panggilan kontekstual
     * dijalankan aksi v3 persis tempat legacy memanggilnya (KNOWN-ISSUES
     * #39 selesai): build/expand kconfirm, stock target/buyporsi, worker
     * massign/hire, price slider, afk klaim offline. */
    await page.click('#bbar [data-speed="0"]');      // bekukan ekonomi → deterministik
    await page.waitForTimeout(300);
    {
      const card0 = await page.evaluate(() => {
        const el = document.getElementById('tutcard');
        const btn = document.getElementById('tutskip');
        return {
          hook: window.__W3.tut(),
          hidden: el ? el.hidden : null,
          label: el ? (el.querySelector('b') || {}).textContent : null,
          title: el ? (el.querySelector('.small') || {}).textContent : null,
          pe: el ? getComputedStyle(el).pointerEvents : null,
          btnPe: btn ? getComputedStyle(btn).pointerEvents : null,
          btnText: btn ? btn.textContent : null,
        };
      });
      check('W112a kartu tutorial boot (fixture step 1): "Tutorial (2/9) · Atur stok restoran" · tombol Lewati · klik dunia TEMBUS (kartu pointer-events none, tombol auto)',
        card0.hook.step === 1 && card0.hook.skip === false && card0.hook.total === 9
        && card0.hidden === false && card0.label === 'Tutorial (2/9)'
        && card0.title === 'Atur stok restoran' && card0.btnText === 'Lewati'
        && card0.pe === 'none' && card0.btnPe === 'auto');
    }

    // W112b — langkah 'build' maju lewat AKSI BANGUN NYATA (kconfirm
    // game.js 716: tut setelah sukses) + toast kemajuan teks legacy.
    {
      const step0 = JSON.stringify({ ...JSON.parse(FIXTURE_JSON), tut: { step: 0 } });
      await page.evaluate(j => window.__W3.debug.loadState(j), step0);
      await page.click('#bbar [data-bb="build"]');
      await page.waitForTimeout(250);
      await page.click('#ctxbody [data-build="warung"]');
      const t00b = await page.evaluate(() => {
        const r = document.querySelector('#stage canvas').getBoundingClientRect();
        const p = window.__W3.toScreen(450, 150); // tengah petak (0,0)
        return { x: r.left + p.x, y: r.top + p.y };
      });
      await page.mouse.move(t00b.x, t00b.y);
      await page.waitForTimeout(150);
      await page.mouse.click(t00b.x, t00b.y);
      await page.waitForTimeout(250);
      const gemsBefore = await page.evaluate(() => window.__W3.tut().gems);
      await page.click('#buildconfirm');
      await page.waitForTimeout(350);
      const built = await page.evaluate(() => ({
        hook: window.__W3.tut(),
        toast: (document.querySelector('#toasts .toast .tt span') || {}).textContent || '',
        card: (document.getElementById('tutcard').querySelector('b') || {}).textContent,
      }));
      check('W112b BANGUN NYATA (warung di (0,0)) → langkah build maju 0→1 · gems +' + (built.hook.gems - gemsBefore) + ' · toast TEKS LEGACY "Tutorial 1/9 selesai, +20 permata" · kartu lanjut ke langkah stock',
        built.hook.step === 1 && built.hook.gems - gemsBefore === 20
        && built.toast === 'Tutorial 1/9 selesai, +20 permata'
        && built.card === 'Tutorial (2/9)',
        'toast="' + built.toast + '"');
    }

    // W112c — Lewati (tutskip game.js 717): kartu hilang, kemajuan TIDAK
    // direset; gerakan kamera programatik tidak memajukan apa pun.
    await page.click('#tutskip');
    await page.waitForTimeout(250);
    {
      const skipped = await page.evaluate(() => ({
        hook: window.__W3.tut(),
        hidden: document.getElementById('tutcard').hidden,
      }));
      check('W112c Lewati → skip=true, kartu hilang, step tetap 1 (kemajuan tak direset)',
        skipped.hook.skip === true && skipped.hook.step === 1 && skipped.hidden === true);
    }

    // W112d — Ulangi tutorial dari popover pengaturan (tutreset game.js
    // 718 — replayable): step 0, skip hilang, kartu muncul lagi + toast.
    await page.click('#gear');
    await page.waitForTimeout(200);
    await page.click('#g-tutreset');
    await page.waitForTimeout(250);
    {
      const reset = await page.evaluate(() => ({
        hook: window.__W3.tut(),
        card: (document.getElementById('tutcard').querySelector('b') || {}).textContent,
        // toast TERBARU (elemen terakhir) — toast langkah sebelumnya bisa masih tampil
        toast: ([...document.querySelectorAll('#toasts .toast .tt span')].pop() || {}).textContent || '',
        row: !!document.querySelector('#g-tutreset'),
      }));
      check('W112d Ulangi tutorial (popover pengaturan) → replayable: step 0 · skip hilang · kartu "Tutorial (1/9)" · toast TEKS LEGACY "Tutorial dimulai ulang"',
        reset.hook.step === 0 && reset.hook.skip === false && reset.row
        && reset.card === 'Tutorial (1/9)' && reset.toast === 'Tutorial dimulai ulang');
      await page.keyboard.press('Escape');
    }

    // W112e — langkah 'price' (input #price game.js 738 PRE) lewat slider
    // harga NYATA (pola W71): langkah 3→4, gems +20, tanpa biaya.
    {
      const step3 = JSON.stringify({ ...JSON.parse(FIXTURE_JSON), tut: { step: 3 } });
      await page.evaluate(j => window.__W3.debug.loadState(j), step3);
      await page.click('#reset');
      await page.waitForTimeout(400);
      const ptResto3 = await page.evaluate(() => {
        const r = document.querySelector('#stage canvas').getBoundingClientRect();
        const p = window.__W3.toScreen(400, 325); // petak resto x1 (padanan W38/W71)
        return { x: r.left + p.x, y: r.top + p.y };
      });
      await page.mouse.click(ptResto3.x, ptResto3.y);
      await page.waitForTimeout(300);
      await page.click('#ctx [data-tab="harga"]');
      await page.waitForTimeout(250);
      const gems3 = await page.evaluate(() => window.__W3.tut().gems);
      await page.evaluate(() => {
        const s = document.getElementById('pslider');
        s.value = '125';
        s.dispatchEvent(new Event('input'));
      });
      await page.waitForTimeout(300);
      const priced = await page.evaluate(() => window.__W3.tut());
      check('W112e slider harga NYATA (event input) → langkah price maju 3→4 · gems +' + (priced.gems - gems3),
        priced.step === 4 && priced.gems - gems3 === 20 && priced.card === 'Tutorial (5/9)',
        'card=' + priced.card);
    }

    // W112f — langkah 'camera' (perluasan spec): hanya INPUT pengguna
    // yang maju — kamera reset programatik (animate) TIDAK; seret peta
    // NYATA (drag) maju 6→7.
    {
      const step6 = JSON.stringify({ ...JSON.parse(FIXTURE_JSON), tut: { step: 6 } });
      await page.evaluate(j => window.__W3.debug.loadState(j), step6);
      await page.click('#reset');                 // programatik: animate, bukan input
      await page.waitForTimeout(450);
      const afterReset = await page.evaluate(() => window.__W3.tut());
      // CATATAN Playwright: mouse.down() TANPA argumen posisi — koordinat
      // harus diposkan lewat mouse.move() DULU (down(x,y) diabaikan diam,
      // tekan mendarat di posisi basi; dibuktikan diagnostik: event di
      // (0,0) atas halaman kosong). Pola drag: move → down → move → up.
      await page.mouse.move(640, 400);
      await page.mouse.down();
      await page.mouse.move(560, 420, { steps: 6 });
      await page.mouse.up();
      await page.waitForTimeout(350);
      const dragged = await page.evaluate(() => window.__W3.tut());
      check('W112f kamera: reset programatik TIDAK memajukan (' + afterReset.step + ') · seret peta NYATA → langkah camera maju 6→7',
        afterReset.step === 6 && dragged.step === 7 && dragged.card === 'Tutorial (8/9)',
        'step ' + afterReset.step + '→' + dragged.step);
    }

    // W112g — langkah 'upe' (perluasan spec): upgrade bisnis NYATA
    // (upbiz via tombol bar bawah, pola W38) maju 7→8.
    {
      const step7 = JSON.stringify({ ...JSON.parse(FIXTURE_JSON), tut: { step: 7 } });
      await page.evaluate(j => window.__W3.debug.loadState(j), step7);
      await page.click('#reset');
      await page.waitForTimeout(400);
      const ptResto7 = await page.evaluate(() => {
        const r = document.querySelector('#stage canvas').getBoundingClientRect();
        const p = window.__W3.toScreen(400, 325);
        return { x: r.left + p.x, y: r.top + p.y };
      });
      await page.mouse.click(ptResto7.x, ptResto7.y);
      await page.waitForTimeout(300);
      await page.click('#bbar [data-bb="upgrade"]');
      await page.waitForTimeout(250);
      await page.click('[data-act="upgrade"]');
      await page.waitForTimeout(350);
      const upped = await page.evaluate(() => window.__W3.tut());
      check('W112g UPGRADE NYATA (resto → Lv 5) → langkah upe maju 7→8',
        upped.step === 8 && upped.card === 'Tutorial (9/9)',
        'card=' + upped.card);
    }

    // W112h — langkah 'auto' (perluasan spec) = TERAKHIR: toggle Beli
    // otomatis NYATA (pola W39) → selesai: kartu hilang + berita penutup
    // TEKS LEGACY di kepala + gems +20.
    {
      const step8 = JSON.stringify({ ...JSON.parse(FIXTURE_JSON), tut: { step: 8 } });
      await page.evaluate(j => window.__W3.debug.loadState(j), step8);
      const ptResto8 = await page.evaluate(() => {
        const r = document.querySelector('#stage canvas').getBoundingClientRect();
        const p = window.__W3.toScreen(400, 325);
        return { x: r.left + p.x, y: r.top + p.y };
      });
      await page.mouse.click(ptResto8.x, ptResto8.y);
      await page.waitForTimeout(300);
      await page.click('[data-tab="inventaris"]');
      await page.waitForTimeout(250);
      const gems8 = await page.evaluate(() => window.__W3.tut().gems);
      await page.click('[data-act="autobuy"]');
      await page.waitForTimeout(350);
      const done = await page.evaluate(() => ({
        hook: window.__W3.tut(),
        hidden: document.getElementById('tutcard').hidden,
        news0: window.__W3.snap().news0,
      }));
      check('W112h beli otomatis NYATA → langkah TERAKHIR: selesai (9/9) · kartu hilang · berita penutup TEKS LEGACY di kepala · gems +' + (done.hook.gems - gems8),
        done.hook.step === 9 && done.hook.card === null && done.hidden === true
        && done.news0 === 'Tutorial selesai. Selamat berbisnis, Juragan!'
        && done.hook.gems - gems8 === 20,
        'news0="' + done.news0 + '"');
    }

    // W112i — langkah 'afk' lewat KLAIM OFFLINE NYATA atas save PEMAIN
    // (claimOffline v2.js 231: save() LALU tut('afk')): tulis save step 4
    // + lastTs tua → reload → tawaran muncul DI BOOT (overlay menutup
    // bar bawah — klik posisional Playwright TIDAK BISA menembusnya) →
    // pola W65: SATU evaluate, el.click() sintetis menembus overlay:
    // jeda dulu (jam beku → tanpa save rollover liar; fixture jam 8 →
    // tengah malam ~16 dtk lagi, jendela sub-detik deterministik penuh)
    // → tangkap writes/gems → klaim (sinkron: save → tut('afk') → save
    // kemajuan = tepat 2 tulisan).
    {
      const player = JSON.stringify({
        ...JSON.parse(FIXTURE_JSON),
        tut: { step: 4 },
        lastTs: Date.now() - 8 * 60 * 1000,   // 8 menit nyata → 4 jam game
      });
      await page.evaluate(raw => localStorage.setItem('juragan-indonesia-v3', raw), player);
      await rebootWorld();
      await page.waitForSelector('[data-off="claim"]', { timeout: 15000 });
      const bootCard = await page.evaluate(() => window.__W3.tut());
      const claimed = await page.evaluate(() => {
        document.querySelector('#bbar [data-speed="0"]').click();  // jeda — el.click() menembus overlay
        const before = { writes: window.__W3.save().writes, gems: window.__W3.tut().gems };
        document.querySelector('[data-off="claim"]').click();
        return {
          before,
          hook: window.__W3.tut(),
          card: (document.getElementById('tutcard').querySelector('b') || {}).textContent,
          ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
          writes: window.__W3.save().writes,
          report: !!document.querySelector('#offov .dlg'),
        };
      });
      check('W112i KLAIM OFFLINE NYATA (save pemain step 4, tawaran ' + bootCard.card + ') → langkah afk maju 4→5 · gems +' + (claimed.hook.gems - claimed.before.gems) + ' · TERSIMPAN di disk (urutan legacy: save → tut → save kemajuan = 2 tulisan)',
        bootCard.step === 4 && bootCard.card === 'Tutorial (5/9)'
        && claimed.hook.step === 5 && claimed.hook.gems - claimed.before.gems === 20
        && claimed.card === 'Tutorial (6/9)'
        && claimed.ls.tut.step === 5 && claimed.ls.gems === claimed.before.gems + 20
        && claimed.writes - claimed.before.writes === 2 && claimed.report,
        'ls.tut.step=' + claimed.ls.tut.step + ' · writes +' + (claimed.writes - claimed.before.writes));
    }

    /* ---------- fase 7 subsistem 2 — MESIN AUDIO (W113) ----------
     * src/ts/audio.ts = salinan EKSAK AU/auInit/auApply/tone/auMusic/sfx
     * v2.js 34–44 (paritas node dibuktikan tests/audio.test.js atas blok
     * sumber legacy asli). Di sini yang dibuktikan adalah WIRING browser
     * NYATA: (a) autoplay dihormati — mesin TIDAK dibuat sebelum gesture
     * (padanan pointerdown game.js 739 `if(!S.set.mute)auInit()`);
     * (b) tombol audio bar bawah + baris popover kini mengelola SAVE
     * (set.mute — A_ACT.mute game.js 719), bukan lagi preferensi shell
     * (KNOWN-ISSUES #25); (c) slider volume popover (vSet game.js 571 +
     * listener input game.js 738); (d) sfx per tempat legacy: tap klik
     * aksi (game.js 729), ok/err toast (v2.js 27), coin bangun sukses
     * (kconfirm game.js 716). Save pemain aktif (W112i) = fixture
     * bermute — cocok untuk membuktikan urutan hidup-mesin. Laporan
     * offline W112i masih terbuka → tutup dulu (klik "Lanjut main"). */
    await page.click('#offov [data-off="close"]');
    await page.waitForTimeout(250);
    {
      // W113a — boot ter-mute (fixture set.mute:true): tanpa gesture,
      // mesin tidak pernah dibuat — autoplay dihormati sejak boot.
      const a0 = await page.evaluate(() => window.__W3.audio());
      check('W113a boot mute:true → mesin audio TIDAK dibuat (live=false · gains null · tanpa upaya resume) — autoplay dihormati',
        a0.live === false && a0.mute === true && a0.gains === null && a0.resumes === 0,
        'live=' + a0.live + ' mute=' + a0.mute);
    }

    // W113b — UNMUTE lewat baris popover NYATA (A_ACT.mute game.js 719:
    // toggle set.mute → bila membunyikan, auInit → auApply): klik
    // pointerdown game.js 739 memang TIDAK membuat ctx saat masih mute —
    // ctx justru dibuat handler klik toggle, urutan legacy persis.
    await page.click('#gear');
    await page.waitForTimeout(200);
    const beforeB = await page.evaluate(() => window.__W3.audio());
    await page.click('#g-audio');
    await page.waitForTimeout(250);
    const unmuted = await page.evaluate(() => ({
      hook: window.__W3.audio(),
      pill: document.getElementById('g-audiostate').textContent,
      pillCls: document.getElementById('g-audiostate').className,
      btn: document.getElementById('audiobtn').textContent,
      ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
      tap: window.__W3.audio().calls.tap,
    }));
    const expG = { amb: .18 * .4, mus: .12 * .3, sfx: .25 * .6 };
    // AudioParam nyata menyimpan nilai float32 (kuantisasi render-quantum
    // WebAudio): 0,072 float64 dibaca balik 0,0719999969… — toleransi
    // 1e-6, angka tetap milik node ASLI, bukan klaim.
    check('W113b unmute popover NYATA → mesin hidup DI DALAM handler toggle (urutan A_ACT.mute) · gain node WebAudio ASLI ' +
      '.18×.4/.12×.3/.25×.6 (float32) · set.mute:false TERSIMPAN di save (bukan prefs — #25 selesai) · pill hidup',
      unmuted.hook.live === true && unmuted.hook.mute === false
      && unmuted.hook.gains && Math.abs(unmuted.hook.gains.amb - expG.amb) < 1e-6
      && Math.abs(unmuted.hook.gains.mus - expG.mus) < 1e-6
      && Math.abs(unmuted.hook.gains.sfx - expG.sfx) < 1e-6
      && unmuted.ls.set.mute === false && unmuted.pill === 'hidup'
      && !/gr/.test(unmuted.pillCls) && unmuted.btn === '🔊'
      && beforeB.live === false,
      'gains=' + JSON.stringify(unmuted.hook.gains) + ' ctx=' + unmuted.hook.ctxState);

    // W113c — autoplay policy BENAR-BENAR dipegang: gesture berikutnya
    // (pointerdown nyata) mencoba resume bila ctx tertahan; headless
    // biasanya 'running' langsung (ctx dibuat dalam gesture). Kejujuran:
    // hentinya urusan lingkungan (OS/browser) — dilaporkan apa adanya,
    // tidak dipalsukan.
    await page.mouse.click(640, 400);            // klik dunia netral → pointerdown + resume
    await page.waitForTimeout(300);
    const ctx1 = await page.evaluate(() => window.__W3.audio());
    // beri kesempatan resume asinkron sempat jalan (kalau perlu)
    for (let t = 0; t < 6 && ctx1.ctxState !== 'running'; t++) {
      await page.mouse.click(640, 400);
      await page.waitForTimeout(300);
    }
    const ctxF = await page.evaluate(() => window.__W3.audio());
    check('W113c respect autoplay: ctx dibuat DALAM gesture; state ctx="' + ctxF.ctxState + '" (running langsung, atau suspended + resume dicoba ' + ctxF.resumes + '×) — kebijakan dipegang, hentinya dilaporkan jujur',
      ctxF.ctxState === 'running' || (ctxF.ctxState === 'suspended' && ctxF.resumes >= 1),
      'ctxState=' + ctxF.ctxState + ' resumes=' + ctxF.resumes);

    // W113d — slider volume popover (vSet game.js 571): nilai tersinkron
    // dari state saat popover dibuka (40/30/60) + input data-vol game.js
    // 738 → vol.mus 0.8 → gain mus .12×.8 TERSIMPAN.
    await page.click('#gear');
    await page.waitForTimeout(200);
    const sync = await page.evaluate(() => ({
      amb: document.getElementById('vol_amb').value,
      mus: document.getElementById('vol_mus').value,
      sfx: document.getElementById('vol_sfx').value,
    }));
    await page.evaluate(() => {
      const s = document.getElementById('vol_mus');
      s.value = '80';
      s.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForTimeout(250);
    const volM = await page.evaluate(() => ({
      hook: window.__W3.audio(),
      ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
    }));
    check('W113d slider volume: popover terbuka → nilai tersinkron dari save (40/30/60) · geser Musik→80 → vol.mus=0.8 · gain node musik .12×.8 (float32) · TERSIMPAN di save',
      sync.amb === '40' && sync.mus === '30' && sync.sfx === '60'
      && volM.hook.vol.mus === 0.8
      && volM.hook.gains && Math.abs(volM.hook.gains.mus - .12 * .8) < 1e-6
      && volM.ls.set.vol.mus === 0.8,
      'gains.mus=' + (volM.hook.gains ? volM.hook.gains.mus : null));

    // W113e — sfx pada TOAST + TAP (padanan toast() v2.js 27 → ok/err,
    // delegasi klik aksi game.js 729 → tap): aksi "Ulangi tutorial"
    // men-toast teks legacy → ok; baris & tombol gear → tap.
    {
      const before = await page.evaluate(() => ({ c: { ...window.__W3.audio().calls }, tut: window.__W3.tut() }));
      await page.click('#g-tutreset');
      await page.waitForTimeout(300);
      const after = await page.evaluate(() => ({
        c: window.__W3.audio().calls,
        toast: (document.querySelector('#toasts .toast .tt span') || {}).textContent || '',
        card: (document.getElementById('tutcard').querySelector('b') || {}).textContent,
        tut: window.__W3.tut(),
      }));
      check('W113e sfx wiring NYATA: klik "Ulangi tutorial" → tap + ok (toast "Tutorial dimulai ulang" teks legacy) · tutreset tetap bekerja (step 5→0, kartu (1/9) kembali)',
        after.c.tap - before.c.tap === 1 && after.c.ok - before.c.ok === 1
        && after.toast === 'Tutorial dimulai ulang'
        && after.tut.step === 0 && after.card === 'Tutorial (1/9)',
        'tap +' + (after.c.tap - before.c.tap) + ' ok +' + (after.c.ok - before.c.ok));
    }

    // W113f — sfx('coin') pada BANGUN SUKSES (kconfirm game.js 716, urutan
    // EKSAK news→coin→tut): bangun warung NYATA di petak (0,0) atas save
    // pemain → coin +1 · tutorial step 0→1 men-toast ok · warung TERSIMPAN.
    {
      const before = await page.evaluate(() => ({
        c: { ...window.__W3.audio().calls },
        biz: JSON.parse(localStorage.getItem('juragan-indonesia-v3')).biz.length,
        gems: window.__W3.tut().gems,
        step: window.__W3.tut().step,
      }));
      await page.click('#bbar [data-bb="build"]');
      await page.waitForTimeout(250);
      await page.click('#ctxbody [data-build="warung"]');
      const t00 = await page.evaluate(() => {
        const r = document.querySelector('#stage canvas').getBoundingClientRect();
        const p = window.__W3.toScreen(450, 150); // tengah petak (0,0)
        return { x: r.left + p.x, y: r.top + p.y };
      });
      await page.mouse.move(t00.x, t00.y);
      await page.waitForTimeout(150);
      await page.mouse.click(t00.x, t00.y);
      await page.waitForTimeout(250);
      await page.click('#buildconfirm');
      await page.waitForTimeout(350);
      const built = await page.evaluate(() => ({
        c: window.__W3.audio().calls,
        ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
        tut: window.__W3.tut(),
      }));
      check('W113f bangun sukses → sfx(\'coin\') +1 · toast kemajuan tutorial → ok +1 · tap ×3 (Bangun/pilih warung/konfirmasi) · warung TERSIMPAN di save pemain (biz +' + (built.ls.biz.length - before.biz) + ', tut ' + before.step + '→' + built.tut.step + ')',
        (built.c.coin || 0) - (before.c.coin || 0) === 1
        && (built.c.ok || 0) - (before.c.ok || 0) === 1
        && built.c.tap - before.c.tap === 3
        && built.ls.biz.length === before.biz + 1
        && built.ls.biz[built.ls.biz.length - 1].type === 'warung'
        && built.tut.step === 1 && built.tut.gems === before.gems + 20,
        'coin +' + ((built.c.coin || 0) - (before.c.coin || 0)) + ' ok +' + (built.c.ok - before.c.ok)
        + ' tap +' + (built.c.tap - before.c.tap));
    }
    /* ---------- fase 7 PENUTUP — SAPU AKSI LEGACY TANPA TOMBOL v3 (W114)
     * KNOWN-ISSUES #43: toko permata gemshop 704-706 (dibuka dari chip
     * ENERGI HUD — padanan chipc game.js 369), simpan manual savenow 708
     * + stempel baris vSet 568, beli aset buyasset 694 (blok "Aset &
     * properti" seksi Bisnis — padanan assetshop 693 tanpa kendaraan yang
     * sudah nyata di Logistik — + tombol mesin kartu pabrik/ternak
     * padanan 429-430), jual lisensi franchise sellfr 703 (blok Keuangan
     * — padanan vFranchise 545-549 + frmodal 702; membuka misi m9 'Jual
     * franchise pertama' yang terbukti terblokir di sim progression),
     * pasar manual bumbu/daging + cadangan + pengalih 678-682 (blok
     * "Pasar & gudang" seksi Produksi), game baru newgame 709 (modal
     * skenario vSet 569 + konfirmasi confirmM; save lama dicadangkan
     * BYTE-ASLI ke `…:backup:newgame` — never delete progress, legacy
     * menimpa langsung). Semua aksi lewat dispatcher corpAction → modul
     * murni company/market/newgame.ts (paritas node:
     * tests/company|market|newgame.test.js, banding JSON penuh saat
     * gagal); ekonomi tetap DIBEKUKAN supaya angka eksak. */
    const FXB = JSON.parse(FIXTURE_JSON);
    const CASH0 = FXB.cash;                                // 658.351.012,92
    const BUMBU50 = 50 * Math.round(FXB.econ.bumbu * (1 - .08 * FXB.res.rantai));   // Rp 1.139.050 (harga pasar hari 62)
    const DAGING100 = 100 * FXB.econ.daging;               // Rp 2.742.088,81
    const JUAL100 = 100 * FXB.econ.daging * .85;           // Rp 2.330.775,49
    {
      // W114a — permata 50 < 60/100 → tombol toko permata nonaktif jujur
      // (padanan ${S.gems<60?'disabled':''} gemshop 704); Escape tutup.
      await page.evaluate(j => window.__W3.debug.loadState(j),
        JSON.stringify({ ...FXB, gems: 50, energy: 40 }));
      await page.click('#gemshopbtn');
      await page.waitForTimeout(250);
      const gs = await page.evaluate(() => ({
        open: !document.getElementById('gemov').hidden,
        kpis: [...document.querySelectorAll('#gemov .kpi b')].map(b => b.textContent.trim()),
        refill: (document.querySelector('[data-gem="refill"]') || {}).disabled,
        gem2cash: (document.querySelector('[data-gem="gem2cash"]') || {}).disabled,
      }));
      check('W114a toko permata dari chip ENERGI HUD (padanan chipc gemshop game.js 369): KPI Permata/Energi · permata 50 < 60/100 → KEDUA tombol nonaktif jujur (tanpa sukses palsu)',
        gs.open === true && gs.kpis.length === 2
        && gs.kpis[0] === '50' && gs.kpis[1] === '40 / 120'
        && gs.refill === true && gs.gem2cash === true,
        'KPI ' + gs.kpis.join(' | '));
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
      check('W114a2 Escape menutup toko permata tanpa aksi',
        (await page.evaluate(() => document.getElementById('gemov').hidden)) === true);
    }
    {
      // W114b/c — refill 705 + gem2cash 706 NYATA atas permata fixture
      // 3.625 + energi 40 (non-penuh supaya isi terlihat).
      await page.evaluate(j => window.__W3.debug.loadState(j),
        JSON.stringify({ ...FXB, energy: 40 }));
      await page.click('#gemshopbtn');
      await page.waitForTimeout(250);
      await page.click('[data-gem="refill"]');
      await page.waitForTimeout(300);
      const rf = await page.evaluate(() => ({
        snap: window.__W3.snap(),
        hud: document.getElementById('hudenergy').textContent,
        msg: (document.querySelector('#gemov .note') || {}).textContent || '',
        ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
      }));
      check('W114b refill NYATA (gemshop 705): permata 3.625→3.565 (−60) · energi 40→120 penuh · HUD "120 / 120" · TERSIMPAN · buku harian tak tersentuh (today.inc 0)',
        rf.snap.gems === 3565 && rf.snap.energy === 120 && rf.hud === '120 / 120'
        && rf.ls.gems === 3565 && rf.ls.energy === 120 && rf.ls.today.inc === 0
        && /Energi terisi penuh/.test(rf.msg),
        'gems=' + rf.snap.gems + ' · energi=' + rf.snap.energy);
      await page.click('[data-gem="gem2cash"]');
      await page.waitForTimeout(300);
      const gc = await page.evaluate(() => ({
        snap: window.__W3.snap(),
        ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
      }));
      check('W114c gem2cash NYATA (gemshop 706): permata −100 → 3.465 · kas +Rp 10 jt LANGSUNG tanpa inc() — today.inc tetap 0 (buku tak tersentuh, persis legacy) · TERSIMPAN',
        gc.snap.gems === 3465
        && Math.abs(gc.snap.cash - (CASH0 + 10e6)) < 1e-6
        && gc.snap.todayInc === 0
        && gc.ls.gems === 3465 && Math.abs(gc.ls.cash - (CASH0 + 10e6)) < 1e-6,
        'kas=' + gc.snap.cash.toFixed(2));
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
    }
    {
      // W114d/e — savenow 708: stempel padanan vSet 568 + save + toast.
      await page.click('#gear');
      await page.waitForTimeout(250);
      const sv = await page.evaluate(() => ({
        sub: document.getElementById('g-save-sub').textContent,
        writes: window.__W3.save().writes,
      }));
      check('W114d baris "Simpan sekarang" (savenow 708): stempel padanan vSet 568 — "Terakhir: hari 62, 00:00"',
        sv.sub === 'Terakhir: hari 62, 00:00',
        'sub="' + sv.sub + '"');
      await page.click('#g-savenow');
      await page.waitForTimeout(300);
      const sv2 = await page.evaluate(() => ({
        writes: window.__W3.save().writes,
        toast: (document.querySelector('#toasts .toast .tt span') || {}).textContent || '',
        sub: document.getElementById('g-save-sub').textContent,
      }));
      check('W114e klik Simpan sekarang → save NYATA + toast "Progres tersimpan" + SATU tulisan (stempel tetap hari 62)',
        sv2.toast === 'Progres tersimpan' && sv2.writes === sv.writes + 1
        && sv2.sub === 'Terakhir: hari 62, 00:00',
        'writes +' + (sv2.writes - sv.writes));
      await page.click('#gear');                     // tutup popover untuk blok aset
    }
    {
      // W114f — katalog aset seksi Bisnis (padanan assetshop 693).
      await page.click('#rail [data-rail="bisnis"]');
      await page.waitForTimeout(250);
      const cat = await page.evaluate(() => ({
        btns: [...document.querySelectorAll('#ctxbody [data-corp="buyasset"]')].map(b =>
          ({ arg: b.dataset.arg, dis: b.disabled, t: b.textContent.trim() })),
        owned: [...document.querySelectorAll('#ctxbody .row')]
          .filter(r => /investasi/.test(r.textContent || '')).length,
      }));
      check('W114f katalog aset (assetshop 693): 6 tombol harga legacy (Hotel Rp 90,0 jt · Gudang Rp 100 jt · Lahan Rp 60,0 jt · Mesin Rp 45,0 jt · Inkubator Rp 40,0 jt · Freezer Rp 30,0 jt) · 3 aset dimiliki terdaftar',
        cat.btns.length === 6
        && cat.btns.map(b => b.arg).join(',') === 'kos,gudang,lahan,goreng,inkubator,freezer'
        && cat.btns.every(b => !b.dis) && cat.owned === 3,
        cat.btns.map(b => b.arg + '=' + b.t).join(' | '));
      // W114g — freezer: mesin non-one, TANPA petak (ensureTiles boot
      // berikutnya — persis legacy buyasset).
      await page.click('#ctxbody [data-corp="buyasset"][data-arg="freezer"]');
      await page.waitForTimeout(300);
      const fz = await page.evaluate(() => ({
        snap: window.__W3.snap(),
        ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
        owned: [...document.querySelectorAll('#ctxbody .row')]
          .filter(r => /investasi/.test(r.textContent || '')).length,
        msg: (document.querySelector('#ctxbody .note.gn') || {}).textContent || '',
      }));
      check('W114g beli freezer NYATA (buyasset 694): kas −Rp 30 jt CAPEX · aset ke-4 {freezer, Sukamaju, lvl 0, inv 30 jt} TANPA petak (diisi ensureTiles boot berikutnya — persis legacy) · tombol tetap aktif (bukan one) · daftar aset bertambah',
        Math.abs(fz.snap.cash - (CASH0 + 10e6 - 30e6)) < 1e-6
        && fz.ls.assets.length === 4 && fz.ls.assets[3].type === 'freezer'
        && fz.ls.assets[3].city === 'sukamaju' && fz.ls.assets[3].lvl === 0
        && fz.ls.assets[3].inv === 30e6 && fz.ls.assets[3].tile === undefined
        && fz.ls.today.capex === 30e6 && fz.ls.total.capex === 30e6
        && fz.owned === 4 && /Freezer Industri dibeli/.test(fz.msg),
        'kas=' + fz.snap.cash.toFixed(2) + ' · capex=' + fz.ls.today.capex);
      // W114h — gudang: aset PROPERTI tampil di dunia TANPA reload
      // (lapisan aplikasi menugaskan freeTile lebih dini — fungsi legacy
      // yang sama dijalankan lebih awal, didokumentasikan).
      const world0 = await page.evaluate(() => ({
        e: window.__W3.scene.entities.length,
        dots: document.querySelectorAll('#mmap .mdot').length,
      }));
      await page.click('#ctxbody [data-corp="buyasset"][data-arg="gudang"]');
      await page.waitForTimeout(400);
      const gd = await page.evaluate(() => ({
        snap: window.__W3.snap(),
        ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
        e: window.__W3.scene.entities.length,
        dots: document.querySelectorAll('#mmap .mdot').length,
      }));
      check('W114h beli GUDANG (aset properti): petak ditugaskan freeTile LEBIH DINI oleh lapisan aplikasi (legacy menunggu ensureTiles boot berikutnya) → TAMPIL DI DUNIA TANPA RELOAD: entitas ' + world0.e + '→' + gd.e + ' · titik minimap ' + world0.dots + '→' + gd.dots + ' · tile tersimpan',
        Math.abs(gd.snap.cash - (CASH0 + 10e6 - 30e6 - 100e6)) < 1e-6
        && gd.ls.assets.length === 5 && gd.ls.assets[4].type === 'gudang'
        && gd.ls.assets[4].tile && gd.ls.assets[4].tile.i !== undefined
        && gd.e === world0.e + 1 && gd.dots === world0.dots + 1,
        'tile=' + JSON.stringify(gd.ls.assets[4].tile) + ' · entitas ' + world0.e + '→' + gd.e);
      // W114i — mesin goreng (one-untuk-semua hasM 66).
      await page.click('#ctxbody [data-corp="buyasset"][data-arg="goreng"]');
      await page.waitForTimeout(300);
      const gr = await page.evaluate(() => ({
        snap: window.__W3.snap(),
        ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
        btn: (() => {
          const b = [...document.querySelectorAll('#ctxbody [data-corp="buyasset"]')]
            .find(x => x.dataset.arg === 'goreng');
          return b ? { dis: b.disabled, t: b.textContent.trim() } : null;
        })(),
      }));
      check('W114i beli mesin goreng (one-untuk-semua hasM 66): kas −Rp 45 jt · tombol katalog jadi "Dimiliki" NONAKTIF jujur (assetshop 693) · daftar aset 6',
        Math.abs(gr.snap.cash - (CASH0 + 10e6 - 30e6 - 100e6 - 45e6)) < 1e-6
        && gr.ls.assets.length === 6 && gr.ls.assets[5].type === 'goreng'
        && gr.btn && gr.btn.dis === true && gr.btn.t === 'Dimiliki',
        'cash=' + gr.snap.cash.toFixed(2));
      // W114j/k — tombol mesin kartu pabrik/ternak (padanan legacy
      // 429-430): goreng terpasang jujur nonaktif; beli inkubator DARI
      // baris unit ternak tetap di seksi Produksi (stopPropagation).
      await page.click('#rail [data-rail="produksi"]');
      await page.waitForTimeout(250);
      const mc = await page.evaluate(() => [...document.querySelectorAll('#ctxbody [data-corp="buyasset"]')].map(b =>
        ({ arg: b.dataset.arg, dis: b.disabled, t: b.textContent.trim() })));
      check('W114j tombol mesin kartu pabrik/ternak (padanan legacy 429-430): ternak → "Inkubator · Rp 40,0 jt" aktif · pabrik → "Mesin otomatis terpasang" NONAKTIF (sudah dibeli)',
        mc.length === 2 && mc[0].arg === 'inkubator' && mc[0].dis === false
        && /Inkubator · Rp 40,0 jt/.test(mc[0].t)
        && mc[1].arg === 'goreng' && mc[1].dis === true
        && mc[1].t === 'Mesin otomatis terpasang',
        mc.map(x => x.arg + (x.dis ? '✓nonaktif' : '')).join(','));
      await page.click('#ctxbody [data-corp="buyasset"][data-arg="inkubator"]');
      await page.waitForTimeout(300);
      const ink = await page.evaluate(() => ({
        title: document.getElementById('ctxtitle').textContent,
        snap: window.__W3.snap(),
        btn: (() => {
          const b = [...document.querySelectorAll('#ctxbody [data-corp="buyasset"]')]
            .find(x => x.dataset.arg === 'inkubator');
          return b ? { dis: b.disabled, t: b.textContent.trim() } : null;
        })(),
      }));
      check('W114k beli inkubator DARI baris unit ternak: seksi TETAP Produksi (klik tombol tidak ikut memicu pilih-bangunan) · tombol jadi "Inkubator terpasang" nonaktif · kas −Rp 40 jt',
        ink.title === 'Produksi' && ink.btn && ink.btn.dis === true
        && ink.btn.t === 'Inkubator terpasang'
        && Math.abs(ink.snap.cash - (CASH0 + 10e6 - 30e6 - 100e6 - 45e6 - 40e6)) < 1e-6
        && ink.snap.assets === 7,
        'title=' + ink.title + ' · kas=' + ink.snap.cash.toFixed(2));
    }
    {
      // W114l — franchise TERKUNCI (fixture res.fr 0 — padanan vFranchise
      // 545: 3 syarat + KPI pratinjau).
      await page.click('#rail [data-rail="keuangan"]');
      await page.waitForTimeout(250);
      const lock = await page.evaluate(() => ({
        h4: [...document.querySelectorAll('#ctxbody h4')].map(h => h.textContent.trim()),
        pill: (document.querySelector('#ctxbody h4 .pill') || {}).textContent || '',
        reqs: [...document.querySelectorAll('#ctxbody .row')]
          .filter(r => /Capai Lv 30|Riset Manajemen|Riset Franchise Lv/.test(r.textContent || '')).length,
        kpis: [...document.querySelectorAll('#ctxbody .kpi')].map(k => k.textContent.trim()),
      }));
      check('W114l blok franchise TERKUNCI (vFranchise 545 — teks/KPI eksak): pill "Terkunci" · 3 syarat (Lv 30 31/30 · Manajemen Operasional 2/3 · Franchise 0/1) · KPI biaya awal "Rp 50 jt" + slot "5 mitra"',
        lock.h4.some(h => /Franchise Restoran Ayam/.test(h)) && lock.pill === 'Terkunci'
        && lock.reqs === 3
        && lock.kpis.some(t => t === 'Biaya awal dari mitraRp 50 jt')
        && lock.kpis.some(t => t === 'Slot per level riset5 mitra'),
        'syarat=' + lock.reqs);
      // W114m — riset fr 1 → terbuka (slot 5); kota terbuka saja jujur.
      await page.evaluate(j => window.__W3.debug.loadState(j),
        JSON.stringify({ ...FXB, res: { ...FXB.res, fr: 1 } }));
      await page.click('#rail [data-rail="keuangan"]');
      await page.waitForTimeout(250);
      const unlocked = await page.evaluate(() => ({
        kpis: [...document.querySelectorAll('#ctxbody .kpi')].map(k => k.textContent.trim()),
        sell: [...document.querySelectorAll('#ctxbody [data-corp="sellfr"]')].map(b => b.dataset.arg),
        empty: (document.querySelector('#ctxbody .empty') || {}).textContent || '',
      }));
      check('W114m franchise TERBUKA (res.fr 1 → slot 5): KPI "Cabang franchise 0 / 5" · baris jual = 15 kota terbuka (Sumatera Lv 40 jujur tidak dijual) · belum ada mitra',
        unlocked.kpis.some(t => t === 'Cabang franchise0 / 5')
        && unlocked.sell.length === 15 && unlocked.sell.includes('bandung')
        && !unlocked.sell.includes('medan')
        && /Belum ada mitra/.test(unlocked.empty),
        'jual=' + unlocked.sell.length + ' kota');
      // W114n — jual lisensi Bandung NYATA (sellfr 703).
      await page.click('#ctxbody [data-corp="sellfr"][data-arg="bandung"]');
      await page.waitForTimeout(300);
      const fr = await page.evaluate(() => ({
        snap: window.__W3.snap(),
        ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
        kpis: [...document.querySelectorAll('#ctxbody .kpi')].map(k => k.textContent.trim()),
        mitra: [...document.querySelectorAll('#ctxbody .row')].filter(r => /Mitra Kota Bandung/.test(r.textContent || '')).length,
        sell: [...document.querySelectorAll('#ctxbody [data-corp="sellfr"]')].map(b => b.dataset.arg),
      }));
      check('W114n jual lisensi Bandung NYATA (sellfr 703): mitra {bandung, hari 62, omzet dasar Rp 13.333.333/hari} · kas +Rp 50 jt lewat inc() "Biaya Franchise" ke BUKU (beda claim yang langsung) · berita good di kepala · baris mitra muncul · Bandung hilang dari daftar jual (frmodal 702 hanya memunculkan kota tanpa mitra)',
        fr.snap.fr === 1 && fr.ls.fr.length === 1 && fr.ls.fr[0].city === 'bandung'
        && fr.ls.fr[0].day === 62 && Math.abs(fr.ls.fr[0].base - 8e6 * 5 / 3) < 1e-6
        && Math.abs(fr.snap.cash - (CASH0 + 50e6)) < 1e-6 && fr.snap.todayInc === 50e6
        && fr.snap.news0 === 'Franchise baru dibuka di Kota Bandung!'
        && fr.mitra === 1 && !fr.sell.includes('bandung') && fr.sell.length === 14
        && fr.kpis.some(t => t === 'Cabang franchise1 / 5'),
        'base=' + fr.ls.fr[0].base.toFixed(2) + ' · kas=' + fr.snap.cash.toFixed(2));
      // W114o/p — misi m9 (yang terblokir di sim progression) kini
      // SIAP DIKLAIM end-to-end.
      await page.click('#rail [data-rail="misi"]');
      await page.waitForTimeout(250);
      const ms = await page.evaluate(() => ({
        kpis: [...document.querySelectorAll('#ctxbody .kpi')].map(k => k.textContent.trim()),
        m9: (() => {
          const r = [...document.querySelectorAll('#ctxbody .row')]
            .find(x => /Jual franchise pertama/.test(x.textContent || ''));
          if (!r) return null;
          const btn = r.querySelector('[data-corp="claim"][data-arg="m9"]');
          return { btn: !!btn, dis: btn ? btn.disabled : null };
        })(),
      }));
      check('W114o misi m9 "Jual franchise pertama" kini SIAP DIKLAIM (misi terakhir yang terblokir di sim progression — sapuan #43 membukanya end-to-end): KPI "Siap diklaim 6" = m8/a1/a2 fixture + m9 dari sellfr + m5 "Laba bersih 15 jt" DAN d4 "Pendapatan 30 jt" ikut terbuka oleh inc 50 jt "Biaya Franchise" yang jujur masuk buku hari ini · tombol Klaim m9 aktif',
        ms.kpis.some(t => t === 'Siap diklaim6') && ms.m9 && ms.m9.btn === true && ms.m9.dis === false,
        'kpis=' + ms.kpis.filter(t => /^Siap diklaim/.test(t)).join('|'));
      await page.click('#ctxbody [data-corp="claim"][data-arg="m9"]');
      await page.waitForTimeout(300);
      const mc9 = await page.evaluate(() => ({
        snap: window.__W3.snap(),
        ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
        pill: (() => {
          const r = [...document.querySelectorAll('#ctxbody .row')]
            .find(x => /Jual franchise pertama/.test(x.textContent || ''));
          return r ? r.textContent : '';
        })(),
        kpis: [...document.querySelectorAll('#ctxbody .kpi')].map(k => k.textContent.trim()),
      }));
      check('W114p klaim m9 NYATA: +300 permata (3.625→3.925) · claimed.m9 tersimpan · pill "Diklaim" · tanpa bonus kas (m9 c=0) · "Siap diklaim" kembali 5 (m5/d4 tetap siap — buku hari ini memang sudah terisi 50 jt)',
        mc9.snap.gems === 3925 && mc9.ls.claimed.m9 === 1
        && /Diklaim/.test(mc9.pill)
        && mc9.kpis.some(t => t === 'Siap diklaim5'),
        'gems=' + mc9.snap.gems);
    }
    {
      // W114q–v — pasar manual (game.js 678-682) angka eksak atas
      // fixture murni (harga pasar hari 62 ter-drift endDay).
      await page.evaluate(j => window.__W3.debug.loadState(j), FIXTURE_JSON);
      await page.click('#rail [data-rail="produksi"]');
      await page.waitForTimeout(250);
      const mk = await page.evaluate(() => ({
        bumbu: [...document.querySelectorAll('#ctxbody [data-corp="bumbu"]')].map(b => b.textContent.trim()),
        daging: [...document.querySelectorAll('#ctxbody [data-corp="buydaging"], #ctxbody [data-corp="selldaging"]')].map(b => b.textContent.trim()),
        reserve: [...document.querySelectorAll('#ctxbody [data-corp="reserve"]')].map(b => b.textContent.trim()),
      }));
      check('W114q blok "Pasar & gudang" seksi Produksi (padanan legacy 435-439): label harga pasar hari 62 eksak — bumbu 50 kg Rp 1,1 jt / 150 kg Rp 3,4 jt · beli daging Rp 2,7 jt · cadangan ±50 kg',
        mk.bumbu.length === 2 && /Beli bumbu 50 kg · Rp 1,1 jt/.test(mk.bumbu[0])
        && /Beli bumbu 150 kg · Rp 3,4 jt/.test(mk.bumbu[1])
        && mk.daging.some(t => /Beli daging 100 kg · Rp 2,7 jt/.test(t))
        && mk.daging.some(t => t === 'Jual daging 100 kg')
        && mk.reserve.length === 2,
        'bumbu=' + mk.bumbu.join(' | '));
      const s0 = await page.evaluate(() => window.__W3.snap());
      await page.click('#ctxbody [data-corp="bumbu"][data-arg="50"]');
      await page.waitForTimeout(250);
      const b1 = await page.evaluate(() => window.__W3.snap());
      check('W114r beli bumbu 50 kg manual (bumbu 678 → buyBumbu 199 jalur manual): kas −Rp 1.139.050 (harga pasar × diskon rantai 8%) · bumbu 68,44→118,44 kg · exp "Bahan Baku" di buku',
        Math.abs(s0.cash - b1.cash - BUMBU50) < 1e-6
        && Math.abs(b1.bumbu - (FXB.inv.bumbu + 50)) < 1e-9
        && Math.abs(b1.todayExp - BUMBU50) < 1e-6,
        'bumbu=' + b1.bumbu.toFixed(2) + ' kg');
      await page.click('#ctxbody [data-corp="selldaging"]');
      await page.waitForTimeout(250);
      const d1 = await page.evaluate(() => ({
        snap: window.__W3.snap(),
        ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
      }));
      check('W114s jual daging 100 kg (selldaging 679): daging 250→150 · inc "Penjualan Pasar" Rp 2.330.775,49 (85% harga pasar) · dicatat juga ke slot bisnis TERNAK',
        d1.snap.daging === 150 && Math.abs(d1.snap.todayInc - JUAL100) < 1e-6
        && Math.abs(d1.ls.today.biz.x4.rev - JUAL100) < 1e-6,
        'todayInc=' + d1.snap.todayInc.toFixed(2));
      await page.click('#ctxbody [data-corp="buydaging"]');
      await page.waitForTimeout(250);
      const d2 = await page.evaluate(() => window.__W3.snap());
      check('W114t beli daging 100 kg (buydaging 680): daging 150→250 · exp "Bahan Baku" BUKAN capex (capex buku tetap 0)',
        d2.daging === 250 && Math.abs(d2.todayExp - (BUMBU50 + DAGING100)) < 1e-6,
        'todayExp=' + d2.todayExp.toFixed(2));
      await page.click('#ctxbody [data-corp="reserve"][data-arg="50"]');
      await page.waitForTimeout(250);
      const rv = await page.evaluate(() => window.__W3.snap());
      check('W114u cadangan +50 kg (reserve 681): 250→300 (clamp 0..5000) · gratis', rv.reserve === 300);
      await page.click('#ctxbody [data-corp="set"][data-arg="autoBumbu"]');
      await page.waitForTimeout(250);
      const tg = await page.evaluate(() => ({
        snap: window.__W3.snap(),
        ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
      }));
      check('W114v pengalih autoBumbu (set 682): true→false TERSIMPAN (pengalih toast jujur TIDAK diberi tombol v3 — kelas #32/#36, tanpa tombol palsu)',
        tg.snap.autoBumbu === false && tg.ls.set.autoBumbu === false);
      await page.click('#ctxbody [data-corp="set"][data-arg="autoBumbu"]');
      await page.waitForTimeout(250);
      check('W114w balik: autoBumbu false→true',
        (await page.evaluate(() => window.__W3.snap().autoBumbu)) === true);
    }
    {
      // W114x–z — game baru (newgame 709): modal skenario vSet 569 +
      // konfirmasi confirmM EKSAK; batal gratis; save lama dicadangkan
      // byte-asli (never delete progress — legacy menimpa langsung).
      const rawBefore = await page.evaluate(() => localStorage.getItem('juragan-indonesia-v3'));
      await page.click('#gear');
      await page.waitForTimeout(250);
      await page.click('#g-newgame');
      await page.waitForTimeout(250);
      const ngp = await page.evaluate(() => ({
        open: !document.getElementById('ngov').hidden,
        h2: (document.querySelector('#ngov h2') || {}).textContent || '',
        btns: [...document.querySelectorAll('#ngov [data-ng]')].map(b => b.textContent.trim()),
      }));
      check('W114x modal game baru (vSet 569): label skenario EKSAK legacy — "Skenario Juragan Lv 24" / "Mulai dari nol"',
        ngp.open === true && ngp.h2 === 'Game baru'
        && ngp.btns.includes('Skenario Juragan Lv 24') && ngp.btns.includes('Mulai dari nol'));
      await page.click('#ngov [data-ng="fresh"]');
      await page.waitForTimeout(250);
      const ngc = await page.evaluate(() => ({
        h2: (document.querySelector('#ngov h2') || {}).textContent || '',
        mut: (document.querySelector('#ngov .small.mut') || {}).textContent || '',
        backup: (document.querySelector('#ngov .note.gn') || {}).textContent || '',
        btns: [...document.querySelectorAll('#ngov [data-ng]')].map(b => b.textContent.trim()),
      }));
      check('W114y kartu konfirmasi (confirmM 709 EKSAK): "Mulai game baru?" · "Progres sekarang akan diganti." · Batal/Mulai + catatan cadangan jujur v3',
        ngc.h2 === 'Mulai game baru?' && /Progres sekarang akan diganti/.test(ngc.mut)
        && ngc.btns.includes('Batal') && ngc.btns.includes('Mulai')
        && /backup:newgame/.test(ngc.backup));
      await page.keyboard.press('Escape');         // batal gratis
      await page.waitForTimeout(250);
      check('W114z Escape = batal GRATIS: modal tutup · save aktif BYTE-PERSIS tak tersentuh',
        (await page.evaluate(() => document.getElementById('ngov').hidden)) === true
        && (await page.evaluate(() => localStorage.getItem('juragan-indonesia-v3'))) === rawBefore);
      // jalankan sungguhan (fresh) — halaman me-reload sendiri. Baris
      // "Game baru" hidup di popover pengaturan yang TERTUTUP sejak
      // onNewgame (openGear(false)) — buka popover dulu (klik #gear).
      await page.click('#gear');
      await page.waitForTimeout(250);
      await page.click('#g-newgame');
      await page.waitForTimeout(250);
      await page.click('#ngov [data-ng="fresh"]');
      await page.waitForTimeout(250);
      await page.click('#ngov [data-ng="go"]');
      // game baru → kartu tutorial (1/9) hanya ada di dokumen BARU
      // (state sekarnya step 1 = "(2/9)") — padanan pola waitForSelector
      // pasca-reload W105.
      await page.waitForSelector('#tutcard:has-text("Tutorial (1/9)")', { timeout: 25000 });
      await page.waitForFunction(() => {
        const c = document.querySelector('#stage canvas');
        const f = (document.getElementById('fps') || {}).textContent || '';
        return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test(f));
      }, null, { timeout: 20000 });
      const ng = await page.evaluate(() => ({
        clock: window.__W3.clock(),
        snap: window.__W3.snap(),
        ls: JSON.parse(localStorage.getItem('juragan-indonesia-v3')),
        backup: localStorage.getItem('juragan-indonesia-v3:backup:newgame'),
        card: (document.querySelector('#tutcard b') || {}).textContent || '',
        off: document.getElementById('offov').hidden,
        audio: window.__W3.audio(),
      }));
      check('W114z2 game baru FRESH sungguhan: cadangan `…:backup:newgame` = byte ASLI save lama (never delete progress — legacy menimpa langsung, v3 selalu menyimpan salinan dulu) · key aktif = game BARU hari 1 Lv 1 kas 120 jt permata 200 · resto pertama stok 90 + Pak Bowo/Mbak Sari + pickup + gudang · kartu tutorial (1/9) · tanpa tawaran offline (lastTs segar) · save baru ter-mute (boot bersih audio)',
        ng.backup === rawBefore
        && ng.clock.day === 1 && ng.ls.day === 1 && ng.ls.lvl === 1
        && ng.ls.cash === 120e6 && ng.ls.gems === 200 && ng.ls.tut.step === 0
        && ng.ls.biz.length === 1 && ng.ls.biz[0].type === 'resto' && ng.ls.biz[0].stock === 90
        && ng.ls.staff.length === 2 && ng.ls.staff[0].name === 'Pak Bowo' && ng.ls.staff[1].name === 'Mbak Sari'
        && ng.ls.fleet.length === 1 && ng.ls.fleet[0].type === 'pickup'
        && ng.ls.assets.length === 1 && ng.ls.assets[0].type === 'gudang'
        && ng.snap.biz === 1 && ng.card === 'Tutorial (1/9)' && ng.off === true
        && ng.audio.live === false && ng.audio.mute === true,
        'backup ' + (ng.backup || '').length + ' B ≡ lama ' + rawBefore.length + ' B · Hari ' + ng.clock.day);
    }
  }

  /* ---------- FASE 8 SUBSISTEM 1 — profil & kualitas adaptif (W115) ----------
   * Monitor frame-time murni (src/ts/quality.ts) diberi makan tiap frame
   * oleh ticker; hook __W3.perf() membuktiukur sampel NYATA. Kejujuran
   * otomasi: navigator.webdriver (Playwright) → monitor MENGUKUR saja,
   * TIDAK menerapkan densitas otomatis — suite tetap deterministik;
   * pemain nyata mendapat adaptasi. Jalur penerapan tetap teruji lewat
   * paksaan debug setQuality (berlaku juga di bawah otomasi). Harness
   * angka lengkap 9 breakpoint: tools/profile.mjs (docs/PERFORMANCE-REPORT.md). */
  {
    // Ring monitor terisi dari rAF NYATA (headless ±10 fps → 64 frame ≈ 6,4 s
    // dari boot game baru W114z2) — POLL sampai penuh (pola W53a: jangan
    // tidur tetap yang berasumsi mesin cepat; asersi tetap KUAT: ring 64).
    await page.waitForFunction(() => window.__W3.perf().samples.length >= 64, null, { timeout: 30000 });
    const pf = await page.evaluate(() => window.__W3.perf());
    check('W115a hook perf fase 8 hidup: sampel frame NYATA terkumpul (ring 64 penuh) + level terukur + kejujuran otomasi (webdriver → ukur-saja, applied tetap penuh supaya suite deterministik)',
      pf.samples.length === 64 && pf.avgMs > 0 && pf.fpsTicker > 0
      && pf.level >= 0 && pf.level <= 2 && pf.level === Math.round(pf.level)
      && pf.webdriver === true && pf.applied === 2 && pf.factor === 1,
      'avg ' + pf.avgMs + ' ms · ' + pf.samples.length + ' sampel · level terukur ' + pf.level + ' (headless lambat — bukan klaim perangkat)');

    const q0 = await page.evaluate(() => window.__W3.debug.setQuality(0));
    const q2 = await page.evaluate(() => window.__W3.debug.setQuality(2));
    check('W115b paksa level kualitas (debug) — jalur penerapan NYATA: level 0 → densitas ambient 0,3 · kembali 2 → penuh 1 (pelanggan/kurir sim tak tersentuh — tests/quality.test.js A3–A5)',
      q0.applied === 0 && Math.abs(q0.factor - 0.3) < 1e-9 && q0.forced === 0
      && q2.applied === 2 && q2.factor === 1 && q2.forced === 2);

    const resBefore = (await page.evaluate(() => window.__W3.perf())).resolution;
    const r2 = await page.evaluate(() => window.__W3.debug.setResolution(2));
    await page.waitForTimeout(400);
    const after2 = await page.evaluate(() => ({
      resolution: window.__W3.perf().resolution,
      bmp: document.querySelector('#stage canvas').width,
      css: document.querySelector('#stage canvas').clientWidth,
      live: !!document.querySelector('#stage canvas') && document.querySelector('#stage canvas').width > 0,
    }));
    const r1back = await page.evaluate(r => window.__W3.debug.setResolution(r), resBefore);
    await page.waitForTimeout(400);
    const afterBack = await page.evaluate(() => ({
      resolution: window.__W3.perf().resolution,
      live: document.querySelector('#stage canvas').width > 0,
    }));
    check('W115c resolution scaling (spec §Performance QA "resolution scaling") — backing px × resolusi, ukuran CSS tetap (autoDensity), dunia tetap hidup, kembali ke res awal',
      r2 === 2 && after2.resolution === 2 && after2.bmp === after2.css * 2 && after2.css > 0 && after2.live
      && r1back === resBefore && afterBack.resolution === resBefore && afterBack.live);
  }

  /* ---------- FASE 8 SUBSISTEM 2 — input kamera NYATA (W116–W117, halaman desktop) ----------
   * Logika murni (vektor WASD, jendela klik-ganda) sudah diuji node
   * (tests/camerainput.test.js); di sini WIRING browser: plugin
   * pinch/decelerate pixi-viewport, keydown → Set → SATU ticker, klik
   * ganda → animate fokus, seret → inersia. Semua lewat INPUT NYATA
   * (keyboard/mouse) kecuali pinch yang disintesis dua PointerEvent
   * sentuh (Playwright tidak punya API dua-jari — jujur dilabel). */
  {
    // deterministik: fokus keluar dari kontrol apa pun + kamera reset.
    await page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    await page.click('#reset');
    await page.waitForTimeout(420);

    // W116a — zoom wheel (input nyata) membuka ruang gerak clamp, lalu
    // plugin fase 8 harus BENAR-BENAR terpasang di viewport + kanvas
    // menolak gestur halaman (touch-action none — spec "no accidental
    // scroll").
    await page.mouse.move(640, 360);
    for (let i = 0; i < 8; i++) await page.mouse.wheel(0, -120);
    await page.waitForTimeout(320);
    const z = await page.evaluate(() => ({
      cam: window.__W3.camera(),
      pinch: !!window.__W3.viewport.plugins.plugins['pinch'],
      decel: !!window.__W3.viewport.plugins.plugins['decelerate'],
      ta: getComputedStyle(document.querySelector('#stage canvas')).touchAction,
    }));
    check('W116a zoom wheel → ruang gerak clamp + plugin fase 8 TERPASANG: pinch (dua jari) + decelerate (inersia) + touch-action:none di kanvas (spec §Camera and world)',
      z.cam.scale > 1.4 && z.cam.scale <= 2.5 && z.pinch && z.decel && z.ta === 'none',
      'skala ' + z.cam.scale.toFixed(3) + ' · touch-action=' + z.ta);

    // W116b — guard formulir: menahan tombol saat fokus di kolom input
    // TIDAK menggeser kamera (mengetik w/a/s/d di gerbang/profil aman).
    await page.evaluate(() => {
      const inp = document.createElement('input');
      inp.id = 'w116tmp';
      inp.style.cssText = 'position:fixed;left:200px;top:200px;z-index:99';
      document.body.appendChild(inp);
      inp.focus();
    });
    const g0 = (await page.evaluate(() => window.__W3.camera())).center;
    await page.keyboard.down('d');
    await page.waitForTimeout(700);
    await page.keyboard.up('d');
    const g1 = await page.evaluate(() => window.__W3.camera());
    await page.evaluate(() => document.getElementById('w116tmp').remove());
    check('W116b guard formulir (inFormTarget): menahan d dengan fokus di kolom input TIDAK menggeser kamera + tanda tombol tidak nyangkut',
      g1.center.x === g0.x && g1.center.y === g0.y && !g1.keys.d,
      'Δ=(' + (g1.center.x - g0.x) + ',' + (g1.center.y - g0.y) + ')');

    // W116c — WASD nyata: tahan d → pusat bergeser +X konstan
    // KEY_PAN_SPEED×dt dari SATU ticker (clamp dunia dijaga plugin).
    // POLL sampai ≥60 px (pola W53a — rAF headless bisa lambat di
    // bawah beban; tidur tetap berasumsi jumlah frame).
    const k0 = (await page.evaluate(() => window.__W3.camera())).center;
    await page.keyboard.down('d');
    let kMoved = false;
    try {
      await page.waitForFunction(x0 => window.__W3.camera().center.x > x0 + 60, k0.x, { timeout: 6000 });
      kMoved = true;
    } catch (e) { /* dilaporkan jujur lewat kMoved */ }
    await page.keyboard.up('d');
    await page.waitForTimeout(150);
    const k1 = await page.evaluate(() => window.__W3.camera());
    check('W116c WASD nyata: tahan d → pusat kamera bergeser +X (420 px dunia/dtk × dt ticker; poll sampai ≥60 px; Y tak tersentuh)',
      kMoved && k1.center.x > k0.x + 60 && Math.abs(k1.center.y - k0.y) < 2 && !k1.keys.d,
      'Δx=' + Math.round(k1.center.x - k0.x));

    // W116d — panah ≡ WASD (KEY_OF); tombol tidak nyangkut setelah lepas.
    const a0 = (await page.evaluate(() => window.__W3.camera())).center;
    await page.keyboard.down('ArrowDown');
    let aMoved = false;
    try {
      await page.waitForFunction(y0 => window.__W3.camera().center.y > y0 + 40, a0.y, { timeout: 6000 });
      aMoved = true;
    } catch (e) { /* dilaporkan jujur lewat aMoved */ }
    await page.keyboard.up('ArrowDown');
    await page.waitForTimeout(150);
    const a1 = await page.evaluate(() => window.__W3.camera());
    check('W116d panah SETARA WASD (KEY_OF): tahan ↓ → +Y (poll sampai ≥40 px); keysHeld kosong setelah lepas (tidak ada tombol nyangkut)',
      aMoved && a1.center.y > a0.y + 40 && a1.center.x === a0.x
      && !Object.values(a1.keys).some(Boolean),
      'Δy=' + Math.round(a1.center.y - a0.y));

    // W117a–c — klik-GANDA → fokus. KEJUJURAN LINGKUNGAN: event loop
    // headless terukur tersendat 400–1000 ms per macro-task (dblclick
    // NYATA Playwright menghasilkan jarak dua event 'clicked' 508–795
    // ms — diukur saat pengembangan), sehingga pasangan < 350 ms dari
    // input nyata TIDAK DETERMINISTIK di sini. Wiring browser diuji
    // dengan jendela yang diperlebar lewat tuas uji __W3.debug.setDblMs
    // (input klik tetap NYATA penuh: federated → clicked → dblTapHit →
    // onTileDouble → animate → clamp); KONSTANTA produksi 350 ms diuji
    // node (tests/camerainput.test.js K1/D2/D6) — bukan diklaim dari
    // sini. Tuas dipulihkan setelah W117c.
    const dblWin = await page.evaluate(() => window.__W3.debug.setDblMs(6000));

    // W117a — klik-GANDA di petak JALAN kosong (5,3) → fokus ke titik itu.
    // (state = game baru W114z2 — petak (5,3) kosong; klik nyata ×2 →
    // dblTapHit.) PENGUATAN (kelas W53a): posisi kamera setelah poll
    // WASD W116c/d bergantung overshoot event-loop (126 px run ini,
    // bisa lebih saat stall) → titik klik meluncur ke atas menempel
    // kartu tutorial. Maka kamera DIPATKAN dulu ke (450,320) — titik
    // klik jadi deterministik (890,435): bebas rail/HUD/kartu/bar
    // bawah/kolom kanan di state mana pun.
    await page.evaluate(() => { window.__W3.viewport.animate({ time: 250, position: { x: 450, y: 320 } }); });   // tanpa nilai balik: objek viewport Pixi terlalu dalam untuk diserialisasi
    await page.waitForTimeout(340);
    const pt53 = await page.evaluate(() => {
      const r = document.querySelector('#stage canvas').getBoundingClientRect();
      const p = window.__W3.toScreen(550, 350); // tpos(5,3) — petak jalan
      return { x: r.left + p.x, y: r.top + p.y };
    });
    await page.mouse.click(pt53.x, pt53.y);
    await page.mouse.click(pt53.x, pt53.y);
    await page.waitForTimeout(450);
    const f53 = await page.evaluate(() => window.__W3.camera().center);
    check('W117a klik-GANDA (mouse NYATA, jendela uji ' + dblWin + ' ms — konstanta 350 diuji node): dua klik di petak jalan kosong (5,3) menganimasikan kamera ke titik itu (±12 px, animasi 300 ms)',
      Math.abs(f53.x - 550) <= 12 && Math.abs(f53.y - 350) <= 12,
      'pusat=(' + Math.round(f53.x) + ',' + Math.round(f53.y) + ')');

    // W117b — klik-ganda LUAR GRID (atas dunia): pusatkan ke titik dunia,
    // clamp jujur (y dipatok tepi atas yang terlihat). GEOMETRI: pada
    // zoom 2,5 dari pusat (550,350) titik (350,150) jatuh DI LUAR layar
    // (y layar −140 → klik tak pernah sampai ke kanvas) — geser dulu ke
    // (450,210) supaya titik itu terlihat (y layar 210, bebas HUD/kartu
    // tutorial), lalu klik-ganda → animate kembali ke (350,150) yang
    // di dalam clamp (y≥144, x≥256 — bukan underflow).
    await page.evaluate(() => { window.__W3.viewport.animate({ time: 250, position: { x: 450, y: 210 } }); });   // tanpa nilai balik: objek viewport Pixi terlalu dalam untuk diserialisasi
    await page.waitForTimeout(340);
    const ptOut = await page.evaluate(() => {
      const r = document.querySelector('#stage canvas').getBoundingClientRect();
      const p = window.__W3.toScreen(350, 150); // luar grid (i=-1)
      return { x: r.left + p.x, y: r.top + p.y, in: p.x >= 0 && p.x <= 1280 && p.y >= 0 && p.y <= 720 };
    });
    await page.mouse.click(ptOut.x, ptOut.y);
    await page.mouse.click(ptOut.x, ptOut.y);
    await page.waitForTimeout(450);
    const fOut = await page.evaluate(() => {
      const cam = window.__W3.camera();
      const sw = window.innerWidth / (2 * cam.scale);
      const sh = window.innerHeight / (2 * cam.scale);
      return { cam, exp: { x: Math.min(Math.max(350, sw), 900 - sw), y: Math.min(Math.max(150, sh), 640 - sh) } };
    });
    check('W117b klik-ganda LUAR GRID (setelah geser kamera supaya titik terlihat di layar — geometri zoom 2,5) → pusatkan ke titik itu + clamp jujur (bukan underflow: y 150 ≥ tepi 144)',
      Math.abs(fOut.cam.center.x - fOut.exp.x) <= 12 && Math.abs(fOut.cam.center.y - fOut.exp.y) <= 12,
      'pusat=(' + Math.round(fOut.cam.center.x) + ',' + Math.round(fOut.cam.center.y) + ') · clamp=(' + Math.round(fOut.exp.x) + ',' + Math.round(fOut.exp.y) + ')');

    // W117c — klik-ganda BANGUNAN → kamera fokus ke sprite + bangunan
    // TERPILIH (panel kontekstual terbuka). Target animate = posisi
    // SPRITE (jangkar), dipatok clamp batas dunia (dihitung ulang di
    // halaman dari formula pixi-viewport Clamp). DUA pelajaran run
    // pertama (bug asersi test, bukan fitur — fitur terbukti hidup di
    // diagnosis): (a) TITIK KLIK = PUSAT PETAK TERDAFTAR tpos(tile),
    // BUKAN jangkar sprite — pickAt mencocokkan petak terdaftar
    // (padanan klik-petak legacy) sedangkan jangkar = dasar sprite yang
    // bisa jatuh di petak tetangga (resto: jangkar (400,356) → petak
    // (4,5), petak terdaftar (3,4) → klik di jangkar TIDAK menyeleksi);
    // (b) jangan asumsikan entities[0] — state suite = game baru
    // W114z2 → entities[0] = gudang (ASET, bukan biz), dan di state
    // fixture entities[0] = freezer x23 — pilih entitas BIZ pertama
    // yang PUSAT PETAKNYA terlihat di ZONA AMAN klik dari kamera
    // (550,350): melewati rail kiri (~150 px) / HUD / kartu tutorial /
    // bar bawah / kolom kanan (diagnosis: pusat petak kopi x2 (350,300)
    // → layar (140,235) jatuh DI ATAS RAIL → ditolak filter; resto x1
    // pusat (400,325) → layar (265,298) ✓ dipilih — sama di game baru
    // maupun fixture).
    await page.evaluate(() => { window.__W3.viewport.animate({ time: 250, position: { x: 550, y: 350 } }); });   // tanpa nilai balik: objek viewport Pixi terlalu dalam untuk diserialisasi
    await page.waitForTimeout(340);
    const ent = await page.evaluate(() => {
      const r = document.querySelector('#stage canvas').getBoundingClientRect();
      let best = null, bestD = 1e9, bestPt = null;
      for (const s of window.__W3.scene.entities) {
        if (s.kind !== 'biz' || !s.tile) continue;
        // tpos(i,j) = (450+(i-j)·50, 150+(i+j)·25) — proyeksi iso,
        // satu sumber dengan src/ts/world.ts (jangan pakai jangkar!).
        const tx = 450 + (s.tile.i - s.tile.j) * 50;
        const ty = 150 + (s.tile.i + s.tile.j) * 25;
        const p = window.__W3.toScreen(tx, ty);
        const sx = r.left + p.x, sy = r.top + p.y;
        if (sx < 200 || sx > 900 || sy < 150 || sy > 620) continue;   // zona aman klik
        const d = Math.hypot(sx - 640, sy - 360);
        if (d < bestD) { bestD = d; best = s; bestPt = { sx, sy }; }
      }
      if (!best) return null;
      return { id: best.id, x: best.x, y: best.y, sx: bestPt.sx, sy: bestPt.sy };
    });
    let fEnt = null;
    if (ent) {
      await page.mouse.click(ent.sx, ent.sy);
      await page.mouse.click(ent.sx, ent.sy);
      await page.waitForTimeout(450);
      fEnt = await page.evaluate(e => {
        const cam = window.__W3.camera();
        const sw = window.innerWidth / (2 * cam.scale);
        const sh = window.innerHeight / (2 * cam.scale);
        const exp = {
          x: Math.min(Math.max(e.x, sw), 900 - sw),
          y: Math.min(Math.max(e.y, sh), 640 - sh),
        };
        return { cam, exp, sel: (window.__W3.selected() || {}).id, panel: window.__W3.panel().kind };
      }, { x: ent.x, y: ent.y });
    }
    check('W117c klik-ganda BANGUNAN → fokus + TERPILIH: klik di PUSAT PETAK TERDAFTAR (tpos — padanan klik-petak legacy, bukan jangkar sprite) → kamera ke posisi sprite (clamp batas dihitung formula plugin) + panel kontekstual terbuka (' + (ent ? ent.id : 'TIDAK ADA BIZ DI ZONA AMAN') + ')',
      !!ent && !!fEnt && Math.abs(fEnt.cam.center.x - fEnt.exp.x) <= 12 && Math.abs(fEnt.cam.center.y - fEnt.exp.y) <= 12
      && fEnt.sel === ent.id && fEnt.panel === 'building',
      ent && fEnt ? 'pusat=(' + Math.round(fEnt.cam.center.x) + ',' + Math.round(fEnt.cam.center.y) + ') · target clamp=(' + Math.round(fEnt.exp.x) + ',' + Math.round(fEnt.exp.y) + ')' : 'filter zona aman tidak menemukan biz');

    // pulihkan jendela produksi — tuas uji hanya untuk W117a–c.
    await page.evaluate(() => window.__W3.debug.setDblMs(350));

    // W117d — INERSIA: dua lapis kejujuran lingkungan. (1) seret input
    // NYATA → kamera bergeser (drag hidup) TETAPI plugin decelerate
    // punya jendela internal 100 ms (hardcoded pixi-viewport, bukan
    // konstanta kita) — kadens event headless ~90–100 ms per langkah
    // membuat pointerup SELALU jatuh > 100 ms setelah move terakhir →
    // kecepatan tak pernah terekam dari seret input nyata di sini.
    // (2) karena itu luncurnya diuji lewat seret PointerEvent SINTETIS
    // BATCH-SINKRON (down + 6 move + up dalam SATU macro-task — jalur
    // event Pixi yang sama, kadens dipadatkan supaya masuk jendela
    // plugin): kecepatan TEREKAM → kamera meluncur + event moved
    // type 'decelerate' — perangkat nyata tidak diklaim.
    const i0 = (await page.evaluate(() => window.__W3.camera())).center;
    await page.mouse.move(640, 360);
    await page.mouse.down();
    await page.mouse.move(500, 380, { steps: 12 });
    await page.mouse.up();
    const i1 = await page.evaluate(() => window.__W3.camera().center);
    const batch = await page.evaluate(() => {
      window.__decelMoved = [];
      window.__W3.viewport.on('moved', e => { if (e.type === 'decelerate') window.__decelMoved.push(1); });
      const cv = document.querySelector('#stage canvas');
      const r = cv.getBoundingClientRect();
      const mk = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, {
        pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: type === 'pointerup' ? 0 : 1,
        clientX: x, clientY: y, screenX: x, screenY: y,
        bubbles: true, cancelable: true, composed: true, view: window,
      }));
      const c0 = window.__W3.camera().center;
      mk('pointerdown', r.left + 640, r.top + 360);
      for (let k = 1; k <= 6; k++) mk('pointermove', r.left + 640 - k * 20, r.top + 360 + k * 3);
      mk('pointerup', r.left + 520, r.top + 378);
      const dec = window.__W3.viewport.plugins.plugins['decelerate'];
      return { c0: { x: c0.x, y: c0.y }, c1: { x: window.__W3.camera().center.x, y: window.__W3.camera().center.y }, vel: dec.x };
    });
    let glide = false;
    try {
      await page.waitForFunction(x0 => window.__W3.camera().center.x > x0 + 1.5, batch.c1.x, { timeout: 5000 });
      glide = true;
    } catch (e) { /* dilaporkan jujur lewat glide */ }
    await page.waitForTimeout(250);
    const batchEnd = await page.evaluate(() => ({ c: window.__W3.camera().center, moved: window.__decelMoved.length }));
    check('W117d INERSIA (decelerate): seret NYATA kiri 140 px → kamera bergeser kanan +' + Math.round(i1.x - i0.x) + ' · seret sintetis BATCH-SINKRON (jendela 100 ms plugin tak terjangkau kadens headless — jujur berlabel) → kecepatan TEREKAM lalu kamera MELUNCUR searah +X sesudah lepas + event moved decelerate ×' + batchEnd.moved,
      i1.x > i0.x + 20
      && batch.c1.x > batch.c0.x + 20
      && Math.abs(batch.vel) > 0
      && glide && batchEnd.c.x > batch.c1.x + 1.5 && batchEnd.moved > 0,
      'seret nyata +' + Math.round(i1.x - i0.x) + ' → seret batch +' + Math.round(batch.c1.x - batch.c0.x) + ' (vel ' + (Math.round(batch.vel * 100) / 100) + ' px/ms) → luncur +' + Math.round((batchEnd.c.x - batch.c1.x) * 10) / 10 + ' px dunia');

    // W117e — PINCH dua jari (sintetis jujur: Playwright tanpa API
    // dua-jari → dua PointerEvent sentuh di kanvas; perangkat nyata
    // tidak diklaim). ZOOM-OUT DULU (wheel +120 ×8 → clamp MIN 0,8:
    // rumus wheel pixi-viewport 2^((1+0,1)·−120/500) per event =
    // ×0,8325 → 2,5·0,8325^8 = 0,52 → dipaton 0,8): W116a menaikkan
    // skala ke clamp maksimum 2,5 — pinch "zoom masuk" mustahil
    // menaikkan skala dari maksimum (kegagalan run pertama justru
    // menangkap bug asersi ini, bukan bug fitur). Dua jari menjauh
    // 60→276 px → skala naik (clamp 2,5 jujur bila tercapai).
    await page.mouse.move(640, 360);
    for (let i = 0; i < 8; i++) await page.mouse.wheel(0, 120);
    await page.waitForTimeout(320);
    const pinch = await page.evaluate(async () => {
      const cv = document.querySelector('#stage canvas');
      const r = cv.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const s0 = window.__W3.camera().scale;
      const mk = (type, id, x, y) => cv.dispatchEvent(new PointerEvent(type, {
        pointerId: id, pointerType: 'touch', isPrimary: id === 1, button: 0, buttons: 1,
        clientX: x, clientY: y, screenX: x, screenY: y, width: 23, height: 23,
        bubbles: true, cancelable: true, composed: true, view: window,
      }));
      mk('pointerdown', 1, cx - 30, cy);
      mk('pointerdown', 2, cx + 30, cy);
      for (let k = 1; k <= 6; k++) {
        mk('pointermove', 1, cx - 30 - k * 18, cy - k * 4);
        mk('pointermove', 2, cx + 30 + k * 18, cy + k * 4);
        await new Promise(rs => setTimeout(rs, 16));
      }
      mk('pointerup', 1, cx - 138, cy - 24);
      mk('pointerup', 2, cx + 138, cy + 24);
      await new Promise(rs => setTimeout(rs, 220));
      return { s0, s1: window.__W3.camera().scale };
    });
    check('W117e PINCH dua jari (PointerEvent sentuh sintetis — perangkat nyata tidak diklaim; SETELAH zoom-out wheel ×8 ke clamp MIN 0,8): jari menjauh 60→276 px → skala naik >×1,15 menuju clamp 2,5',
      pinch.s1 > pinch.s0 * 1.15,
      'skala ' + pinch.s0.toFixed(3) + '→' + pinch.s1.toFixed(3));
  }

  /* ---------- FASE 8 SUBSISTEM 2 — halaman MOBILE terpisah (W118–W120) ----------
   * Konteks baru (localStorage bersih → gerbang → tamu, seperti pemain
   * nyata pertama kali) dengan emulasi ponsel Playwright (isMobile +
   * hasTouch): bottom sheet, sentuh NYATA (touchscreen), orientasi &
   * matriks breakpoint spec §Performance QA. */
  {
    const mob = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const merr = [];
    mob.on('pageerror', e => merr.push(String(e)));
    mob.on('console', m => { if (m.type() === 'error') merr.push(m.text()); });
    await mob.goto(url + '?debug=1', { waitUntil: 'load' });
    await mob.waitForSelector('#gate', { timeout: 15000 });
    await mob.waitForFunction(() => !document.getElementById('g-guest').disabled, null, { timeout: 8000 });
    await mob.click('#g-guest');
    await mob.waitForFunction(() => {
      const c = document.querySelector('#stage canvas');
      const cash = (document.getElementById('hudcash') || {}).textContent || '';
      return !!(c && c.width > 0 && window.__W3 && /^Rp /.test(cash));
    }, null, { timeout: 15000 });

    // W118a — boot potret 390×844: lembaran bawah PEEK (gagak + ringkasan,
    // minimap disembunyikan) ber-anchor DI ATAS bar bawah; rail tetap
    // terjangkau; TANPA overflow horizontal; meta viewport-fit=cover.
    const peek = await mob.evaluate(() => {
      const r = document.getElementById('rcol').getBoundingClientRect();
      return {
        sheet: window.__W3.sheet(),
        gr: getComputedStyle(document.getElementById('sheetgr')).display,
        mmap: getComputedStyle(document.getElementById('mmap')).display,
        sumShown: !document.getElementById('sum').hidden,
        rectBottom: r.bottom, rectH: r.height, ih: innerHeight,
        railW: document.getElementById('rail').getBoundingClientRect().width,
        // fase 9 (QA visual P0-5): rail ponsel = menu lipat — tombol ☰ ≥40px, item tersembunyi sampai dibuka
        menuH: document.getElementById('railtoggle').getBoundingClientRect().height,
        itemsShown: [...document.querySelectorAll('#rail .ritem')].filter(e => e.getBoundingClientRect().height > 0).length,
        bbarTop: document.getElementById('bbar').getBoundingClientRect().top,
        overflowX: document.documentElement.scrollWidth - innerWidth,
        meta: document.querySelector('meta[name=viewport]').getAttribute('content'),
      };
    });
    check('W118a boot potret 390×844 (sentuh): bottom sheet PEEK — gagak tampil · panel tertutup · minimap disembunyikan · anchor tepat di atas bar aksi dua baris · rail = menu lipat ☰ (QA visual P0-5) · TANPA overflow-x · viewport-fit=cover',
      peek.gr === 'flex' && peek.sheet.open === false && peek.sheet.hidden === true
      && peek.mmap === 'none' && peek.sumShown
      && peek.rectBottom <= peek.bbarTop && peek.bbarTop - peek.rectBottom <= 6 && peek.rectH > 50 && peek.rectH < 170
      && peek.menuH >= 40 && peek.itemsShown === 0 && peek.overflowX <= 0
      && /viewport-fit=cover/.test(peek.meta),
      'lembaran ' + Math.round(peek.rectH) + 'px · bottom ' + Math.round(peek.rectBottom));

    // W118b — ketuk resto (SENTUH NYATA) → panel = LEMBARAN TERBUKA:
    // kelas .open (mengikuti atribut hidden #ctx — satu sumber) +
    // minimap kembali tampil + tinggi lembaran tumbuh.
    const ptResto = await mob.evaluate(() => {
      const r = document.querySelector('#stage canvas').getBoundingClientRect();
      const p = window.__W3.toScreen(400, 325); // resto x1 petak (3,4) fixture
      return { x: r.left + p.x, y: r.top + p.y };
    });
    await mob.touchscreen.tap(ptResto.x, ptResto.y);
    await mob.waitForTimeout(380);
    const opened = await mob.evaluate(() => ({
      sheet: window.__W3.sheet(),
      mmap: getComputedStyle(document.getElementById('mmap')).display,
      sel: (window.__W3.selected() || {}).id,
      h: document.getElementById('rcol').getBoundingClientRect().height,
    }));
    check('W118b ketuk resto (touchscreen NYATA) → LEMBARAN TERBUKA: .open + panel hidup + minimap tampil + tinggi tumbuh (gagak+ringkasan+panel+minimap) + resto terpilih',
      opened.sheet.open === true && opened.sheet.hidden === false && opened.mmap !== 'none'
      && opened.sel === 'x1' && opened.h > 380,
      'tinggi ' + Math.round(opened.h) + 'px');

    // W118c — ketuk gagak → TUTUP kembali ke peek (panel.clear + rail
    // "dunia" + minimap sembunyi) — jalur paling natural mobile.
    const grPt = await mob.evaluate(() => {
      const r = document.getElementById('sheetgr').getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await mob.touchscreen.tap(grPt.x, grPt.y);
    await mob.waitForTimeout(320);
    const closed = await mob.evaluate(() => ({
      sheet: window.__W3.sheet(),
      mmap: getComputedStyle(document.getElementById('mmap')).display,
      rail: (document.querySelector('#rail .ritem.on') || {}).dataset ? document.querySelector('#rail .ritem.on').dataset.rail : null,
    }));
    check('W118c ketuk gagak → TUTUP: kembali peek (panel.clear + minimap sembunyi) + rail kembali seksi "dunia" — satu sumber keadaan (hidden #ctx → .open)',
      closed.sheet.open === false && closed.sheet.hidden === true && closed.mmap === 'none' && closed.rail === 'dunia');

    // W118d — seret gagang: seret KECIL (24 px < DISMISS_PX 64) tetap
    // terbuka (bukan ketukan palsu); seret 96 px ke bawah = TUTUP.
    // POLL-UNTIL (kelas pengerasan W53a): event loop headless tersendat
    // 400–1000 ms per macro-task — tidur tetap bisa membaca SEBELUM
    // pointerup diproses (transform inline masih tertinggal), jadi
    // tunggu keadaan akhirnya, bukan waktu.
    await mob.touchscreen.tap(ptResto.x, ptResto.y);
    await mob.waitForFunction(() => window.__W3.sheet().open === true, null, { timeout: 8000 });
    const gr2 = await mob.evaluate(() => {
      const r = document.getElementById('sheetgr').getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await mob.mouse.move(gr2.x, gr2.y);
    await mob.mouse.down();
    await mob.mouse.move(gr2.x, gr2.y + 24, { steps: 4 });
    await mob.mouse.up();
    let smallOk = false;
    try {
      await mob.waitForFunction(() => document.getElementById('rcol').style.transform === '' && window.__W3.sheet().open === true, null, { timeout: 8000 });
      smallOk = true;
    } catch (e) { /* dilaporkan jujur lewat smallOk */ }
    const afterSmall = await mob.evaluate(() => ({ open: window.__W3.sheet().open, tf: document.getElementById('rcol').style.transform }));
    await mob.mouse.move(gr2.x, gr2.y);
    await mob.mouse.down();
    await mob.mouse.move(gr2.x, gr2.y + 96, { steps: 6 });
    await mob.mouse.up();
    let bigOk = false;
    try {
      await mob.waitForFunction(() => window.__W3.sheet().open === false && document.getElementById('rcol').style.transform === '', null, { timeout: 8000 });
      bigOk = true;
    } catch (e) { /* dilaporkan jujur lewat bigOk */ }
    const afterBig = await mob.evaluate(() => ({ open: window.__W3.sheet().open, hidden: window.__W3.sheet().hidden, tf: document.getElementById('rcol').style.transform }));
    check('W118d seret gagang: seret kecil 24px = tetap TERBUKA (transform inline dibersihkan) · seret 96px ke bawah = TUTUP (DISMISS_PX 64) — poll-until keadaan, bukan tidur tetap',
      smallOk && afterSmall.open === true && afterSmall.tf === ''
      && bigOk && afterBig.open === false && afterBig.hidden === true && afterBig.tf === '');

    // W118e — target sentuh ≥ 40px (spec "readable touch controls"):
    // semua tombol bar bawah + item rail + gagak lembaran.
    const tgt = await mob.evaluate(() => {
      const bad = [];
      document.querySelectorAll('#bbar button').forEach(b => { if (b.getBoundingClientRect().height < 40) bad.push('bbar:' + b.textContent.trim()); });
      // rail ponsel = menu lipat: item tersembunyi (tinggi 0) diabaikan; tombol ☰ wajib ≥40px
      document.querySelectorAll('.ritem').forEach(b => { const h = b.getBoundingClientRect().height; if (h > 0 && h < 40) bad.push('rail:' + (b.textContent || '').trim().slice(0, 10)); });
      if (document.getElementById('railtoggle').getBoundingClientRect().height < 40) bad.push('menu');
      if (document.getElementById('sheetgr').getBoundingClientRect().height < 40) bad.push('gagak');
      return { bad };
    });
    check('W118e target sentuh ≥ 40px: seluruh tombol bar bawah + item rail + gagak lembaran (media ≤720px)',
      tgt.bad.length === 0, tgt.bad.join(' · ').slice(0, 80) || 'semua lolos');

    // W118f — ketuk-GANDA (sentuh NYATA) → fokus: petak KOSONG (0,2)
    // world (355,178) — dipilih TINGGI di layar supaya tak tertutup
    // lembaran (petak kosong → panel tetap tertutup → lembaran tetap
    // peek) dan tak tertabrak HUD/kartu tutorial/rail; kamera
    // menganimasi ke sana (y ponsel 844 tinggi = underflow clamp →
    // terkunci 320, x bergerak 450→355). KEJUJURAN LINGKUNGAN (sama
    // dengan W117a–c): dua ketukan touchscreen nyata berjarak > 350 ms
    // di headless → jendela diperlebar via tuas uji setDblMs; klik
    // tetap SENTUH NYATA ×2, konstanta 350 ms diuji node.
    const dblWin = await mob.evaluate(() => window.__W3.debug.setDblMs(6000));
    const dbl0 = await mob.evaluate(() => window.__W3.camera().center);
    const ptDbl = await mob.evaluate(() => {
      const r = document.querySelector('#stage canvas').getBoundingClientRect();
      const p = window.__W3.toScreen(355, 178); // petak (0,2) kosong fixture
      return { x: r.left + p.x, y: r.top + p.y };
    });
    await mob.touchscreen.tap(ptDbl.x, ptDbl.y);
    await mob.touchscreen.tap(ptDbl.x, ptDbl.y);
    await mob.waitForFunction(() => Math.abs(window.__W3.camera().center.x - 355) <= 12, null, { timeout: 8000 }).catch(() => { /* dinilai lewat dbl1 */ });
    await mob.evaluate(() => window.__W3.debug.setDblMs(350));
    const dbl1 = await mob.evaluate(() => ({
      center: window.__W3.camera().center,
      // fase 9: pusat y dijepit batas atas pemandangan (SCENE_BOUNDS.y = -270)
      expY: Math.max(178, -270 + innerHeight / (2 * window.__W3.camera().scale)),
      sel: (window.__W3.selected() || {}).id,
      sheetOpen: window.__W3.sheet().open,
    }));
    check('W118f ketuk-GANDA (sentuh NYATA ×2, jendela uji ' + dblWin + ' ms — konstanta 350 diuji node) → fokus: kamera ke petak kosong (355,178) — pusat.x ' + Math.round(dbl0.x) + '→' + Math.round(dbl1.center.x) + ' · pusat.y ikut ke 178 (batas pemandangan fase 9) · seleksi tetap null & lembaran tetap peek (petak kosong tak membuka panel)',
      // fase 9: batas kamera = pemandangan luas (SCENE_BOUNDS) — y tidak lagi terkunci underflow, ikut ke petak
      Math.abs(dbl1.center.x - 355) <= 12 && Math.abs(dbl1.center.y - dbl1.expY) <= 12
      && dbl1.sel === undefined && dbl1.sheetOpen === false,
      'pusat=(' + Math.round(dbl1.center.x) + ',' + Math.round(dbl1.center.y) + ')');

    // W119a — ORIENTASI lanskap 844×390 (telepon diputar): gagak
    // disembunyikan (≤720px tidak berlaku → panel mengambang desktop)
    // + layar-pendek → kolom kanan jadi KOLOM GULIR + tanpa overflow.
    await mob.setViewportSize({ width: 844, height: 390 });
    await mob.waitForTimeout(420);
    const land = await mob.evaluate(() => ({
      gr: getComputedStyle(document.getElementById('sheetgr')).display,
      ovy: getComputedStyle(document.getElementById('rcol')).overflowY,
      top: document.getElementById('rcol').getBoundingClientRect().top,
      overflowX: document.documentElement.scrollWidth - innerWidth,
      live: document.querySelector('#stage canvas').width > 0,
    }));
    check('W119a LANSKAP 844×390 (orientasi diputar): gagak lembaran disembunyikan · kolom kanan = KOLOM GULIR (max-height 560) · dunia tetap hidup · TANPA overflow-x',
      land.gr === 'none' && land.ovy === 'auto' && land.top < 100 && land.overflowX <= 0 && land.live,
      'overflowY=' + land.ovy + ' · top=' + Math.round(land.top));

    // W119b — TABLET potret 768×1024: layout mengambang desktop +
    // minimap tampil + target sentuh tetap ≥40px (pointer:coarse —
    // hasTouch aktif) + tanpa overflow.
    await mob.setViewportSize({ width: 768, height: 1024 });
    await mob.waitForTimeout(420);
    const tab = await mob.evaluate(() => ({
      gr: getComputedStyle(document.getElementById('sheetgr')).display,
      mmap: getComputedStyle(document.getElementById('mmap')).display,
      bbarMin: Math.min(...[...document.querySelectorAll('#bbar button')].map(b => b.getBoundingClientRect().height)),
      overflowX: document.documentElement.scrollWidth - innerWidth,
    }));
    check('W119b TABLET 768×1024 potret: panel mengambang (bukan lembaran) + minimap tampil + tombol bar ≥40px via pointer:coarse + tanpa overflow',
      tab.gr === 'none' && tab.mmap !== 'none' && tab.bbarMin >= 40 && tab.overflowX <= 0,
      'bbar min ' + Math.round(tab.bbarMin) + 'px');

    // W119c — matriks ponsel spec 360×800 & 430×932: lembaran kembali
    // (≤720px) ber-anchor bawah + tanpa overflow + target ≥40px.
    const rows = [];
    for (const [w, h] of [[360, 800], [430, 932]]) {
      await mob.setViewportSize({ width: w, height: h });
      await mob.waitForTimeout(360);
      rows.push(await mob.evaluate(() => ({
        gr: getComputedStyle(document.getElementById('sheetgr')).display,
        anchor: (t => { const b = document.getElementById('rcol').getBoundingClientRect().bottom; return b <= t && t - b <= 6; })(document.getElementById('bbar').getBoundingClientRect().top),
        bbarMin: Math.min(...[...document.querySelectorAll('#bbar button')].map(b => b.getBoundingClientRect().height)),
        overflowX: document.documentElement.scrollWidth - innerWidth,
      })));
    }
    check('W119c matriks ponsel spec 360×800 & 430×932: lembaran ber-anchor bawah · target ≥40px · TANPA overflow-x di keduanya',
      rows.every(r => r.gr === 'flex' && r.anchor && r.bbarMin >= 40 && r.overflowX <= 0),
      rows.map(r => Math.round(r.overflowX)).join(' & '));

    check('W120 halaman mobile (potret+lanskap+tablet+ponsel): nol error halaman/konsol sepanjang blok',
      merr.length === 0, merr.slice(0, 3).join('; '));
    await mob.close();
  }

  /* ---------- FASE 8 SUBSISTEM 3 (W121–W125): PWA + IndexedDB ----------
   * Spec §Product "Desktop/mobile/tablet/PWA" + §Architecture "IndexedDB
   * + cloud untuk persistensi". Dibangun di dist-v3: sw.js (vanilla,
   * navigasi network-first + aset stale-while-revalidate, /api/* SELALU
   * jaringan) + manifest.webmanifest + ikon dari sprite ASLI game
   * (tools/build_pwa.py, penskalaan pixel-art — bukan klaim HD).
   * SW didaftarkan main.ts HANYA pada build produksi + http(s) — suite
   * ini memang melayani dist-v3 HASIL BUILD, jadi wiring diuji SUNGGUHAN.
   * IndexedDB = cermin pemulihan (src/ts/idb.ts murni): localStorage
   * tetap kanonis; pemulihan HANYA saat key benar-benar kosong; cermin
   * asing tidak dipulihkan (paritas node R1–R6).
   * KEJUJURAN LINGKUNGAN: offline = emulasi Playwright (context.setOffline
   * + SW cache), BUKAN perangkat fisik terputus; prompt-pasang PWA butuh
   * HTTPS nyata + engagement — tidak diklaim, yang diuji: app shell
   * terpasang + game boot + loop ekonomi jalan dari cache. */
  {
    // Blok deterministik sendiri: storage bersih → tamu + save pemain
    // fixture-segar (lastTs segar → tanpa tawaran offline), lalu reload.
    // (mock API blok cloud tetap aktif lintas reload — jatuh ke /api/*;
    // fetch non-API lewat mock ke fetch ASLI → tetap melewati SW.)
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await page.evaluate(st => {
      localStorage.setItem('juragan-indonesia-v3:prefs', JSON.stringify({ guest: true }));
      localStorage.setItem('juragan-indonesia-v3', st);
    }, freshJson());
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__W3, null, { timeout: 15000 });

    // W121 — manifest + ikon + meta (byte PNG dibaca dari IHDR, bukan
    // klaim: dimensi file nyata harus cocok dengan sizes manifest).
    const man = await page.evaluate(async () => {
      const link = document.querySelector('link[rel="manifest"]');
      const href = link ? link.getAttribute('href') : null;
      let mf = null;
      if (href) { try { mf = await (await fetch(href)).json(); } catch { mf = null; } }
      const dims = {};
      if (mf) {
        for (const ic of mf.icons) {
          try {
            const r = await fetch(ic.src);
            const b = new Uint8Array(await r.arrayBuffer());
            const dv = new DataView(b.buffer);
            dims[ic.src] = (b[0] === 0x89 && b[1] === 0x50) ? dv.getUint32(16) + 'x' + dv.getUint32(20) : null;
          } catch { dims[ic.src] = null; }
        }
      }
      const favicon = document.querySelector('link[rel="icon"]');
      const apple = document.querySelector('link[rel="apple-touch-icon"]');
      return {
        href,
        theme: (document.querySelector('meta[name="theme-color"]') || { content: null }).content,
        favicon: favicon ? favicon.getAttribute('href') : null,
        apple: apple ? apple.getAttribute('href') : null,
        name: mf && mf.name, short: mf && mf.short_name, display: mf && mf.display,
        lang: mf && mf.lang, start: mf && mf.start_url, bg: mf && mf.background_color,
        icons: mf ? mf.icons.map(i => ({ src: i.src, sizes: i.sizes, purpose: i.purpose, dims: dims[i.src] })) : [],
      };
    });
    check('W121 manifest PWA ter-link + ter-saji: href ./manifest.webmanifest · nama/pendek Juragan · display fullscreen · lang id · start ./ · latar+theme cream #F7F4EE · favicon+apple-touch · 3 ikon (any 192/512 + maskable 512) dengan DIMENSI FILE PNG nyata (IHDR) cocok sizes',
      man.href === './manifest.webmanifest' && man.name === 'Juragan Indonesia' && man.short === 'Juragan'
      && man.display === 'fullscreen' && man.lang === 'id' && man.start === './'
      && man.bg === '#F7F4EE' && man.theme === '#F7F4EE'
      && man.favicon === './icons/icon-32.png' && man.apple === './icons/icon-180.png'
      && man.icons.length === 3
      && man.icons.every(i => i.dims === i.sizes)
      && man.icons.some(i => i.purpose === 'maskable' && i.sizes === '512x512'),
      man.icons.map(i => i.src.replace('icons/', '') + '=' + i.dims).join(' · '));

    // W122 — service worker: halaman TERKENDALI + precache app shell.
    // SW terdaftar sejak boot pertama suite; bila aktivasi belum
    // mengklaim klien ini, reload sekali (navigasi berikut pasti
    // terkendali) — poll-until, bukan asumsi.
    let controlled = false;
    try {
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 12000 });
      controlled = true;
    } catch (e) { controlled = false; }
    if (!controlled) {
      await page.reload({ waitUntil: 'load' });
      await page.waitForFunction(() => !!window.__W3, null, { timeout: 15000 });
      try {
        await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 12000 });
        controlled = true;
      } catch (e) { controlled = false; }
    }
    const sws = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      const keys = await caches.keys();
      const shell = keys.includes('ji-v3-shell-1') ? await caches.open('ji-v3-shell-1') : null;
      const has = u => (shell ? shell.match(u).then(r => !!r) : Promise.resolve(false));
      return {
        script: reg && reg.active ? reg.active.scriptURL : null,
        controlled: !!navigator.serviceWorker.controller,
        keys,
        index: await has('./index.html'),
        nav: await has('./'),
        atlasJson: await has('atlas.json'),
        atlasPng: await has('atlas.png'),
        manifest: await has('./manifest.webmanifest'),
      };
    });
    check('W122 service worker app shell: terpasang dari ./sw.js · halaman TERKENDALI (clients.claim) · cache ji-v3-shell-1 memuat precache (./ + ./index.html + atlas.json/png + manifest)',
      controlled && sws.controlled && !!sws.script && sws.script.endsWith('/sw.js')
      && sws.keys.includes('ji-v3-shell-1')
      && sws.index && sws.nav && sws.atlasJson && sws.atlasPng && sws.manifest,
      sws.script);

    // W123 — cermin IndexedDB SUNGGUHAN (browser Chromium asli): majukan
    // ekonomi melewati rollover → persister.save → cermin ditulis;
    // salinan IDB harus byte-sama dengan localStorage (kanonis).
    const roll = await page.evaluate(() => window.__W3.debug.simHours(26));
    await page.waitForFunction(() => {
      const m = window.__W3.idb().mirror;
      return m.writes >= 1 && !m.busy && !m.pending;
    }, null, { timeout: 10000 });
    const idb = await page.evaluate(async () => {
      const lsRaw = localStorage.getItem('juragan-indonesia-v3');
      const readIdb = key => new Promise(res => {
        try {
          const rq = indexedDB.open('juragan-indonesia-v3');
          rq.onsuccess = () => {
            try {
              const db = rq.result;
              const g = db.transaction('saves', 'readonly').objectStore('saves').get(key);
              g.onsuccess = () => { res(g.result !== undefined ? g.result : null); db.close(); };
              g.onerror = () => { res(null); db.close(); };
            } catch { res(null); try { rq.result.close(); } catch { } }
          };
          rq.onerror = () => res(null);
        } catch { res(null); }
      });
      const raw = await readIdb('juragan-indonesia-v3');
      return {
        day: window.__W3.snap().day,
        recovered: window.__W3.idb().recovered,
        lsDay: JSON.parse(lsRaw).day, lsV: JSON.parse(lsRaw).v,
        idbHas: raw !== null,
        idbDay: raw ? JSON.parse(raw).day : null, idbV: raw ? JSON.parse(raw).v : null,
        idbEqLs: raw !== null && raw === lsRaw,
      };
    });
    check('W123 cermin IndexedDB nyata: rollover ' + roll.rollovers + ' menulis cermin · salinan IDB byte-sama dengan localStorage (hari ' + idb.lsDay + ' · VER ' + idb.lsV + ') · boot ini TANPA pemulihan (localStorage kanonis ada)',
      roll.rollovers >= 1 && idb.idbHas && idb.idbEqLs && idb.idbDay === idb.lsDay && idb.idbV === 3
      && idb.recovered === null && idb.day === idb.lsDay);

    // W124 — PEMULIHAN: key dasar DIHAPUS (localStorage dikosongkan) →
    // boot memulihkan dari cermin + tulis-balik byte-identik.
    const pre = await page.evaluate(() => ({
      day: window.__W3.snap().day,
      raw: localStorage.getItem('juragan-indonesia-v3'),
    }));
    await page.evaluate(() => localStorage.removeItem('juragan-indonesia-v3'));
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__W3, null, { timeout: 15000 });
    const rec = await page.evaluate(() => ({
      recovered: window.__W3.idb().recovered,
      writeBack: window.__W3.idb().writeBack,
      day: window.__W3.snap().day,
      raw: localStorage.getItem('juragan-indonesia-v3'),
    }));
    check('W124 pemulihan IndexedDB: key dasar dihapus → boot memulihkan cermin (recovered key dasar · writeBack) · hari sama ' + pre.day + ' · localStorage tulis-balik byte-IDENTIK',
      rec.recovered === 'juragan-indonesia-v3' && rec.writeBack === true
      && rec.day === pre.day && rec.raw === pre.raw);

    // W125 — OFFLINE (emulasi Playwright, jujur bukan perangkat fisik):
    // navigasi dilayani SW dari cache → dunia boot penuh (atlas ikut)
    // + loop ekonomi MAJU offline + interaksi panel tetap hidup.
    const errsPreOffline = errors.length;
    await page.context().setOffline(true);
    let offBoot = false;
    try {
      await page.reload({ waitUntil: 'load' });
      await page.waitForFunction(() => !!window.__W3, null, { timeout: 15000 });
      offBoot = true;
    } catch (e) { offBoot = false; }
    const off = offBoot ? await page.evaluate(() => {
      const m = window.__W3.debug.simHours(1);
      return {
        online: navigator.onLine,
        controlled: !!navigator.serviceWorker.controller,
        canvas: !!document.querySelector('#stage canvas'),
        entities: window.__W3.sceneCheck().live,
        day: window.__W3.snap().day,
        hour: window.__W3.clock().hour,
        simHours: m.hours,
        bangun: !!document.querySelector('#bbar [data-bb="build"]'),
      };
    }).catch(() => null) : null;
    await page.context().setOffline(false);
    check('W125 OFFLINE (emulasi): reload dilayani SW cache → dunia boot (kanvas + ' + (off ? off.entities : '?') + ' entitas) · terkendali SW · ekonomi MAJU offline (simHours 1 → hari ' + (off ? off.day : '?') + ' jam ' + (off ? off.hour : '?') + ') · bar bawah tetap hidup · navigator.onLine=' + (off ? off.online : '?'),
      !!off && off.controlled && off.canvas && off.entities > 0
      && off.simHours === 1 && off.bangun,
      offBoot ? 'boot-ok' : 'BOOT GAGAL');
    // Klasifikasi jujur derau offline (bukan galat aplikasi): pesan sumber
    // jaringan dari emulasi dibuang SETELAH dipastikan kelasnya — galat
    // nyata lainnya tetap dihitung di sapuan W111.
    const added = errors.splice(errsPreOffline);
    const offNoise = added.filter(m => /net::|ERR_INTERNET_DISCONNECTED|ERR_FAILED/.test(m));
    for (const m of added) if (!offNoise.includes(m)) errors.push(m);
    if (offNoise.length) console.log('  (offline: ' + offNoise.length + ' pesan derau jaringan emulasi dibuang secara terklasifikasi)');

    // kembali online + reload bersih untuk sapuan akhir.
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__W3, null, { timeout: 15000 });
  }

  /* ---------- FASE 9 (W126–W128): QA visual vs referensi pemilik + tes
   * akhir lintas breakpoint + screenshot + konsol bersih ----------
   * Referensi resmi: docs/design/references/master-gameplay.png + README.md
   * (disetujui pemilik 2026-11-30). Yang diuji = SUSUNAN yang terprogram:
   * zona HUD (kiri identitas/tengah kas+energi/kanan jam+cuaca+bel+gear),
   * rail vertikal berikon+label dengan badge merah, bar bawah TENGah
   * dengan Bangun ber-aksen emas, kartu "Kinerja hari ini" KIRI-BAWAH,
   * minimap KANAN-BAWAH bernama wilayah, dunia tetap PRIMER (titik tengah
   * layar = kanvas dunia, bukan panel). Fitur di gambar yang belum ada di
   * game TIDAK dipalsukan (README: tanpa tombol/angka palsu) — tren %
   * sengaja tidak ditambah (hari BERJALAN vs kemarin TUTUP-BUKU akan
   * menyesatkan), panah ganti wilayah menyusul fitur multi-kota-scene
   * (#26), gelembung status bangunan dicatat jujur di KNOWN-ISSUES.
   * Pembandingan nuansa warna vs gambar referensi = STATISTIK PIKSEL
   * terprogram tools/visualqa.py (di luar suite — butuh PIL), bukan
   * klaim mata. */
  {
    // dunia deterministik untuk QA tata letak: save fixture segar (tamu,
    // lastTs segar — tanpa tawaran offline), jam dunia SIANG supaya dunia
    // hidup untuk screenshot, panel tertutup, kamera reset.
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.evaluate(st => {
      localStorage.clear(); sessionStorage.clear();
      localStorage.setItem('juragan-indonesia-v3:prefs', JSON.stringify({ guest: true }));
      localStorage.setItem('juragan-indonesia-v3', st);
    }, freshJson());
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => !!window.__W3, null, { timeout: 15000 });
    await page.evaluate(() => window.__W3.debug.setHour(12));
    await page.click('#reset');
    await page.waitForTimeout(2200);   // aktor ambient muncul di jam siang

    // W126 — geometri tata letak vs referensi (satu evaluate, sub-cek a–f).
    const geo = await page.evaluate(() => {
      const r = el => { const b = el.getBoundingClientRect();
        return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height, cx: b.left + b.width / 2 }; };
      const q = s => document.querySelector(s);
      const buildBtn = q('#bbar [data-bb="build"]');
      const bs = getComputedStyle(buildBtn);
      return {
        iw: innerWidth, ih: innerHeight,
        hud: r(document.getElementById('hud')),
        hleft: r(q('#hud .hleft')), hcenter: r(q('#hud .hcenter')), hright: r(q('#hud .hright')),
        kas: r(document.getElementById('hudcash').closest('.chip')),
        clock: r(document.getElementById('hudclock').closest('.chip')),
        rail: r(document.getElementById('rail')),
        railItems: [...document.querySelectorAll('#rail .ritem')].map(el => ({
          label: (el.querySelector('.rlabel') || {}).textContent || '',
          icon: !!el.querySelector('svg.ic'),
        })),
        badges: [...document.querySelectorAll('#rail .ritem')].filter(el => !el.querySelector('.rbadge').hidden)
          .map(el => ({ rail: el.dataset.rail, n: el.querySelector('.rbadge').textContent })),
        bbar: r(document.getElementById('bbar')),
        build: r(buildBtn), buildBg: bs.backgroundColor, buildFw: bs.fontWeight,
        sum: r(document.getElementById('sum')),
        sumTitle: (document.querySelector('#sum .sumhead small') || {}).textContent || '',
        mmap: r(document.getElementById('mmap')),
        city: (document.getElementById('city') || {}).textContent || '',
        centerEl: (() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return e ? e.tagName : ''; })(),
        overflowX: document.documentElement.scrollWidth - innerWidth,
      };
    });
    check('W126a HUD tiga zona referensi: KIRI identitas (kiri x=' + Math.round(geo.hleft.l) + ') · TENGAH kas+energi terpusat (cx ' + Math.round(geo.hcenter.cx) + ' vs layar ' + Math.round(geo.iw / 2) + ') · KANAN jam/cuaca+bel+gear (kanan x=' + Math.round(geo.hright.r) + ') · satu baris ' + Math.round(geo.hud.h) + 'px',
      geo.hleft.l <= 16 && Math.abs(geo.hcenter.cx - geo.iw / 2) <= 90 && geo.kas.cx > geo.hleft.r
      && geo.hright.r >= geo.iw - 16 && geo.clock.l > geo.hcenter.r && geo.hud.h <= 72);
    check('W126b rail kiri KAPSUL MENGAMBANG (QA visual P0-3: lebar ≤88 px, tinggi <75% layar, ikon di atas label) — 10 seksi + badge merah peringatan seksi (logistik armada rusak fixture)',
      geo.rail.l >= 6 && geo.rail.l <= 16 && geo.rail.w <= 88 && geo.rail.t >= 54 && geo.rail.h < geo.ih * 0.75
      && geo.railItems.length === 10 && geo.railItems.every(it => it.icon && it.label.trim())
      && geo.badges.some(b => b.rail === 'logistik' && Number(b.n) >= 1),
      geo.badges.map(b => b.rail + '=' + b.n).join(' '));
    check('W126c bar bawah TENGAH + tombol Bangun AKSEN EMAS & pertama (referensi "tombol besar Bangun, aksen kuning")',
      Math.abs(geo.bbar.cx - geo.iw / 2) <= 90 && geo.build.l <= geo.bbar.l + 14
      && geo.buildBg === 'rgb(220, 195, 151)' && (geo.buildFw === '700' || geo.buildFw === 'bold')
      && geo.build.h >= 34 && geo.build.w >= 70,
      'bg=' + geo.buildBg + ' fw=' + geo.buildFw);
    check('W126d kartu "Kinerja hari ini" KIRI-BAWAH (kanan rail, atas bar bawah — tanpa tumpang-tindih)',
      geo.sum.l >= geo.rail.r && geo.sum.l <= 300 && geo.sum.b >= geo.ih - 130 && geo.sum.b <= geo.bbar.t - 4
      && geo.sumTitle.trim() === 'Kinerja hari ini',
      'x=' + Math.round(geo.sum.l) + ' bawah=' + Math.round(geo.sum.b) + ' vs bar.top=' + Math.round(geo.bbar.t));
    check('W126e minimap KANAN-BAWAH + nama wilayah (mmaphd kota aktif dari data CITY)',
      geo.mmap.r >= geo.iw - 24 && geo.mmap.b >= geo.ih - 120 && geo.city.includes('Sukamaju'),
      geo.city);
    check('W126f dunia PRIMER: titik tengah layar = KANVAS dunia (bukan panel) + tanpa scroll halaman (spec "no page scrolling", "world is interactive and primary")',
      geo.centerEl === 'CANVAS' && geo.overflowX <= 0,
      'tengah=' + geo.centerEl + ' overflowX=' + geo.overflowX);

    // W127 — screenshot final 1280×720 (produk fase 9) + sanity piksel
    // (pola W27: HUD krem, dunia tengah BUKAN krem — dunia tetap primer).
    const shot9 = path.join(ROOT, 'build', 'world-v3-final-1280x720.png');
    await page.screenshot({ path: shot9 });
    const buf9 = fs.readFileSync(shot9);
    const px9 = await page.evaluate(async url => {
      const img = new Image(); img.src = url; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const at = (x, y) => { const d = g.getImageData(x, y, 1, 1).data; return [d[0], d[1], d[2]]; };
      // fase 9 QA visual: HUD kini pil mengambang — sampel di kartu identitas kiri-atas
      return { hud: at(150, 13), world: at(img.width / 2, Math.round(img.height * .58)) };
    }, 'data:image/png;base64,' + buf9.toString('base64'));
    const isCream9 = p => p[0] >= 225 && p[1] >= 222 && p[2] >= 212;
    const diff9 = Math.max(Math.abs(px9.world[0] - px9.hud[0]), Math.abs(px9.world[1] - px9.hud[1]), Math.abs(px9.world[2] - px9.hud[2]));
    check('W127 screenshot final 1280×720 (' + Math.round(buf9.length / 1024) + ' KB, ' + buf9.readUInt32BE(16) + '×' + buf9.readUInt32BE(20) + ') — HUD krem [' + px9.hud + '] · dunia tengah beda [' + px9.world + '] (dunia primer, bukan dasbor)',
      buf9.readUInt32BE(16) === 1280 && buf9.readUInt32BE(20) === 720 && buf9.length > 60 * 1024
      && isCream9(px9.hud) && (diff9 > 14 || !isCream9(px9.world)));
    console.log('screenshot:', path.relative(ROOT, shot9));

    // W128 — tes akhir lintas SELURUH 9 breakpoint spec §Performance and QA
    // (desktop 1920×1080/1440×900/1366×768/1280×720 · mobile 390×844/
    // 360×800/430×932 · tablet 768×1024/1024×768) di halaman HIDUP yang
    // sama: dunia tetap dirender, HUD terisi, TANPA overflow-x, HUD ponsel
    // ≤720px membungkus dua baris tertib (≤112px), screenshot tiap ukuran
    // disimpan untuk pemilik, dan KONSOL BERSIH sepanjang sweep.
    const errBefore = errors.length;
    const BP = [[1920, 1080], [1440, 900], [1366, 768], [1280, 720],
      [390, 844], [360, 800], [430, 932], [768, 1024], [1024, 768]];
    const rowsBP = [];
    for (const [w, h] of BP) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(750);
      const st = await page.evaluate(() => ({
        canvas: !!document.querySelector('#stage canvas') && document.querySelector('#stage canvas').width > 0,
        cash: /^Rp /.test((document.getElementById('hudcash') || {}).textContent || ''),
        hudH: document.getElementById('hud').getBoundingClientRect().height,
        overflowX: document.documentElement.scrollWidth - innerWidth,
        bbarOverflow: (b => b.scrollWidth - b.clientWidth)(document.getElementById('bbar')),
        acts: [...document.querySelectorAll('#bbar .act')].map(a => { const r = a.getBoundingClientRect(); return r.width > 0 && r.right <= innerWidth && r.left >= 0; }),
      }));
      const shotBP = path.join(ROOT, 'build', 'world-v3-final-' + w + 'x' + h + '.png');
      await page.screenshot({ path: shotBP });
      console.log('screenshot:', path.relative(ROOT, shotBP));
      rowsBP.push({ w, h, ...st });
    }
    check('W128 sweep 9 breakpoint spec: dunia hidup + HUD terisi + TANPA overflow-x + bar aksi tanpa luapan & 6 aksi utuh terlihat (QA visual P0-5) + HUD ponsel ≤80px / desktop ≤72px + screenshot final tersimpan',
      rowsBP.every(r => r.canvas && r.cash && r.overflowX <= 0 && r.bbarOverflow <= 0 && r.acts.length === 6 && r.acts.every(Boolean)
        && (r.w > 720 || r.hudH <= 80))
      && rowsBP.filter(r => r.w > 720).every(r => r.hudH <= 72),
      rowsBP.map(r => r.w + '×' + r.h + (r.overflowX <= 0 ? '·ok' : '·OVERFLOW')).join(' '));
    check('W129 konsol bersih sepanjang QA visual + sweep 9 breakpoint (fase 9 "console/network checks")',
      errors.length === errBefore, (errors.length - errBefore) + ' pesan baru');

    // W130 — QA VISUAL TERUKUR (docs/VISUAL-QA.md) pada ukuran referensi
    // pemilik 1536×864, tampilan "rumah" kamera (#reset):
    //  a) P0-1 piksel latar kosong renderer (#dbe9ef) < 5% kanvas
    //  b) P0-2 sprite bangunan milik terbaca besar (median ≥ 120 px, min ≥ 80 px)
    //  c) P1-6 tombol aksi bawah ≥ 64×64 px + label rail ≥ 12 px
    //  d) P1-10 satu gelembung penanda per bangunan milik
    await page.setViewportSize({ width: 1536, height: 864 });
    await page.waitForTimeout(700);
    await page.click('#reset');
    await page.waitForTimeout(1200);
    const vq = await page.evaluate(() => ({
      owned: window.__W3.ownedScreenH(),
      mk: window.__W3.markers(),
      act: [...document.querySelectorAll('#bbar .act')].map(a => { const r = a.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }),
      labelPx: Math.min(...[...document.querySelectorAll('#rail .rlabel')].map(e => parseFloat(getComputedStyle(e).fontSize))),
    }));
    const shotQ = path.join(ROOT, 'build', 'world-v3-qa-1536x864.png');
    await page.screenshot({ path: shotQ });
    console.log('screenshot:', path.relative(ROOT, shotQ));
    const voidPct = await page.evaluate(async url => {
      const img = new Image(); img.src = url; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, img.width, img.height).data;
      let n = 0, tot = 0;
      for (let k = 0; k < d.length; k += 16) { tot++; if (d[k] === 219 && d[k + 1] === 233 && d[k + 2] === 239) n++; }
      return Math.round(n / tot * 1000) / 10;
    }, 'data:image/png;base64,' + fs.readFileSync(shotQ).toString('base64'));
    const hs = [...vq.owned].sort((a, b) => a - b);
    const med = hs.length ? hs[Math.floor(hs.length / 2)] : 0;
    check('W130a QA visual P0-1 dunia memenuhi layar: piksel latar kosong ' + voidPct + '% (< 5%)', voidPct < 5);
    check('W130b QA visual P0-2 bangunan milik terbaca besar: tinggi layar ' + hs.join('/') + ' px (median ≥120, min ≥80)',
      hs.length > 0 && med >= 120 && hs[0] >= 80);
    check('W130c QA visual P1-6 tombol aksi ≥64×64 (' + vq.act.map(a => a.join('×')).join(' ') + ') · label rail ' + vq.labelPx + 'px ≥12',
      vq.act.length === 6 && vq.act.every(([w, h]) => w >= 64 && h >= 64) && vq.labelPx >= 12);
    check('W130d QA visual P1-10 gelembung penanda per bangunan milik: ' + (vq.mk ? vq.mk.count : 'null') + ' penanda / ' + vq.owned.length + ' bangunan',
      !!vq.mk && vq.mk.count === vq.owned.length && vq.owned.length > 0);

    // W131 — GAME FEEL (src/app/world/fx.ts): angka "+Rp" melayang dari
    // pendapatan NYATA. Jalankan 3 jam game lewat ticker (4x) pada jam buka,
    // lalu pastikan ada angka melayang yang dipicu DAN pendapatan buku naik.
    {
      const before = await page.evaluate(() => ({ fx: window.__W3.fx(), rev: window.__W3.revToday() }));
      await page.click('#bbar [data-speed="4"]');
      await page.waitForFunction(f0 => window.__W3.fx().floated > f0, before.fx.floated, { timeout: 20000 }).catch(() => {});
      await page.click('#bbar [data-speed="0"]');
      const after = await page.evaluate(() => ({ fx: window.__W3.fx(), rev: window.__W3.revToday() }));
      check('W131a game feel: angka melayang dipicu oleh pendapatan nyata (floated ' + before.fx.floated + '→' + after.fx.floated + ', buku rev ' + Math.round(before.rev) + '→' + Math.round(after.rev) + ') · objek efek dibatasi (' + after.fx.floats + ' teks, ' + after.fx.parts + ' partikel)',
        after.fx.floated > before.fx.floated && (after.rev > before.rev || after.rev < before.rev /* ganti hari */) && after.fx.floats <= 14 && after.fx.parts <= 140);
      await page.click('#bbar [data-speed="1"]');
    }

    // W132 — ARAHAN BERMAIN (data nyata): kartu "Tujuan berikutnya", lencana
    // level penanda, pintasan Spasi = jeda, tooltip bangunan saat hover.
    {
      const g0 = await page.evaluate(() => ({
        goal: (() => { const c = document.getElementById('goalcard'); return c && !c.hidden ? { name: document.getElementById('goalname').textContent, w: document.getElementById('goalbar').style.width, rew: document.getElementById('goalrew').textContent } : null; })(),
        spark: !!document.querySelector('#sumspark svg polyline'),
        paused0: window.__W3.clock().paused,
      }));
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
      await page.keyboard.press(' ');
      await page.waitForTimeout(150);
      const p1 = await page.evaluate(() => window.__W3.clock().paused);
      await page.keyboard.press(' ');
      await page.waitForTimeout(150);
      const p2 = await page.evaluate(() => window.__W3.clock().paused);
      check('W132a kartu "Tujuan berikutnya" dari misi utama nyata (' + (g0.goal ? g0.goal.name + ' · ' + g0.goal.w + ' · ' + g0.goal.rew : 'tidak ada') + ') · tren laba 7 hari tampil=' + g0.spark,
        !!g0.goal && g0.goal.name.length > 3 && /%$/.test(g0.goal.w) && g0.goal.rew.length > 1 && g0.spark);
      check('W132b pintasan Spasi = jeda/lanjut (paused ' + g0.paused0 + '→' + p1 + '→' + p2 + ')', p1 === !g0.paused0 && p2 === g0.paused0);
      // tooltip: arahkan pointer ke petak resto (3,4) → nama + level + pendapatan hari ini
      await page.click('#reset');
      await page.waitForTimeout(900);
      const pt = await page.evaluate(() => { const r = document.querySelector('#stage canvas').getBoundingClientRect(); const p = window.__W3.toScreen(400, 325); return { x: r.left + p.x, y: r.top + p.y }; });
      await page.mouse.move(pt.x - 6, pt.y - 4);
      await page.mouse.move(pt.x, pt.y, { steps: 3 });
      await page.waitForTimeout(250);
      const tip = await page.evaluate(() => { const t = document.getElementById('wtip'); return t && !t.hidden ? t.textContent : ''; });
      check('W132c tooltip bangunan saat hover: "' + tip + '"', /Lv \d+/.test(tip) && /Hari ini/.test(tip));
      await page.mouse.move(5, 300);
    }

    // W133 — SPRITE 3D (render Blender): atlas memuat frame 3D + lintasan malam,
    // dan dunia memasang hiasan level NYATA, jendela malam, serta bebek kolam.
    {
      const s3 = await page.evaluate(async () => {
        const at = await (await fetch('atlas.json')).json();
        const lv = (window.__W3.markers() || {}).count;
        return {
          s3d: (at.meta.s3d || []).length,
          night: Object.keys(at.frames).filter(k => k.endsWith('_malam')).length,
          back: Object.keys(at.frames).filter(k => k.endsWith('_n')).length,
          wheel: ['bianglala_dasar', 'bianglala_depan', 'roda', 'gondola1'].every(k => !!at.frames[k]),
          st: window.__W3.stage3d(), lv,
        };
      });
      check('W133a atlas v3 memuat sprite 3D: ' + s3.s3d + ' frame 3D · ' + s3.night + ' lintasan malam · ' + s3.back + ' tampak belakang · bagian bianglala berputar=' + s3.wheel,
        s3.s3d >= 60 && s3.night >= 12 && s3.back >= 10 && s3.wheel);
      check('W133b dunia memasang lapisan 3D: hiasan level=' + (s3.st && s3.st.decor) + ' (resto Lv≥3 nyata) · jendela malam=' + (s3.st && s3.st.nightWindows) + ' · bebek kolam=' + (s3.st && s3.st.ducks),
        !!s3.st && s3.st.decor >= 1 && s3.st.nightWindows >= 1 && s3.st.ducks === 4);
    }

    // W130e — P0-4: tanpa ?debug=1 kontrol paritas/kamera dev & fps TIDAK terlihat pemain.
    {
      const pg = await browser.newPage({ viewport: { width: 1280, height: 720 } });
      await pg.goto(url, { waitUntil: 'load' });
      const g = await pg.waitForSelector('#g-guest', { timeout: 15000 }).catch(() => null);
      if (g) await g.click();
      await pg.waitForSelector('#hud', { timeout: 15000 });
      await pg.waitForTimeout(600);
      const dbg = await pg.evaluate(() => ['toggle', 'reset', 'fps'].map(id => {
        const el = document.getElementById(id);
        return el ? el.getBoundingClientRect().width === 0 || getComputedStyle(el).display === 'none' : true;
      }));
      await pg.close();
      check('W130e QA visual P0-4 tanpa ?debug=1: #toggle/#reset/#fps tersembunyi dari pemain', dbg.every(Boolean), dbg.join(','));
    }
  }

  check('W111 tanpa error halaman/konsol sepanjang suite (termasuk cloud save + migrasi tamu + konflik + profil/pengaturan + leaderboard + MIGRASI SAVE LAMA + TUTORIAL KONTEKSTUAL + MESIN AUDIO + KUALITAS ADAPTIF + INPUT KAMERA & MOBILE + PWA/INDEXEDDB + QA VISUAL FASE 9 fase 6–9)',
    errors.length === 0, errors.slice(0, 3).join('; '));

  await browser.close();
  server.close();
  console.log('kesimpulan:', failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('EXC', e); process.exit(1); });
