// Uji fase 5 subsistem 1 (node, masuk rantai `npm test`) — mode bangun MURNI
// (src/ts/build.ts): validasi petak berlapis + charge atomik + bentuk bisnis
// baru. Rumus disalin EXAK dari legacy (kconfirm game.js 716, addBiz 110,
// canAfford v2.js 187, news game.js 240) — angka acuan dihitung dari nilai
// legacy yang sudah diverifikasi (bukan salinan rumus di test):
// - openCost warung@sukamaju = 30 jt × rent 1.1 = Rp 33.000.000
// - openCost resto@sukamaju = Rp 66.000.000 (sama dengan yang tampil di
//   katalog fase 4, diuji browser W22)
// Plus penjaga arsitektur: modul fase 5 tidak boleh bocor ke ts-bundle legacy.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');

let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };

/* ---------- bundel in-memory (pola tests/hud.test.js) ---------- */
function build(entry, globalName) {
  const b = esbuild.buildSync({
    entryPoints: [path.join(__dirname, '..', entry)],
    bundle: true, format: 'iife', globalName, target: 'es2020', write: false, charset: 'utf8', logLevel: 'silent',
  });
  if (b.errors.length) { console.error(b.errors); process.exit(1); }
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(b.outputFiles[0].text, ctx, { filename: entry });
  return ctx[globalName];
}

const B = build('src/ts/build.ts', 'JBUILD');
const save = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(save));
const CASH0 = save.cash;          // 658.351.012,919632
const ENERGY0 = save.energy;      // 120
const UID0 = save.uid;            // 266
const NEWS0 = save.news.length;   // 29
const CAPEX0 = save.today.capex;

/* ---------- B1. katalog ---------- */

check('B1 BUILDABLE = 11 tipe urutan legacy (v2.js baris 169)',
  JSON.stringify(B.BUILDABLE) === JSON.stringify(['gerobak', 'kios', 'warung', 'kopi', 'resto', 'mini', 'karaoke', 'bianglala', 'ternak', 'sapi', 'pabrik'])
  && B.BUILD_ENERGY === 20);

/* ---------- B2. canAfford (v2.js 187) ---------- */

check('B2 canAfford: dana tepat pas = boleh; kurang Rp 1 / energi <20 = tidak',
  B.canAfford(save, 'warung', 'sukamaju') === true
  && B.canAfford({ ...save, cash: 33000000 }, 'warung', 'sukamaju') === true   // tepat pas
  && B.canAfford({ ...save, cash: 32999999.99 }, 'warung', 'sukamaju') === false
  && B.canAfford({ ...save, energy: 19.9 }, 'warung', 'sukamaju') === false);

/* ---------- B3. placeReason berlapis (kconfirm game.js 716) ---------- */

const s3 = clone();
check('B3 placeReason: luar/jalan/terisi/wilayah — (0,0) sukamaju bebas',
  B.placeReason(s3, 'sukamaju', 'warung', -1, 0) === 'luar'
  && B.placeReason(s3, 'sukamaju', 'warung', 8, 8) === 'luar'
  && B.placeReason(s3, 'sukamaju', 'warung', 4, 0) === 'jalan'      // kolom jalan i=4
  && B.placeReason(s3, 'sukamaju', 'warung', 2, 3) === 'jalan'      // baris jalan j=3
  && B.placeReason(s3, 'sukamaju', 'warung', 3, 4) === 'terisi'     // resto x1
  && B.placeReason(s3, 'sukamaju', 'warung', 3, 2) === 'terisi'    // gudang x23
  && B.placeReason(s3, 'medan', 'warung', 0, 0) === 'wilayah'      // sumatera Lv40, save Lv31
  && B.placeReason(s3, 'sukamaju', 'warung', 0, 0) === null);

check('B3b placeReason: dana/energi — prioritas petak dulu (jalan mengalahkan dana)',
  B.placeReason({ ...s3, cash: 0 }, 'sukamaju', 'warung', 0, 0) === 'dana'
  && B.placeReason({ ...s3, energy: 5 }, 'sukamaju', 'warung', 0, 0) === 'energi'
  && B.placeReason({ ...s3, cash: 0 }, 'sukamaju', 'warung', 4, 0) === 'jalan');

/* ---------- B4. buildBiz sukses — charge atomik + bentuk addBiz (game.js 110) ---------- */

const s4 = clone();
const before4 = JSON.stringify(s4);
const r4 = B.buildBiz(s4, 'sukamaju', 'warung', { i: 0, j: 0 });
check('B4a buildBiz warung@(0,0) sukses, kas/energi/capex terpotong atomik',
  r4.ok === true
  && Math.abs(s4.cash - (CASH0 - 33e6)) < 1e-6
  && s4.energy === ENERGY0 - 20
  && s4.today.capex === CAPEX0 + 33e6
  && s4.total.capex === save.total.capex + 33e6
  && s4.biz.length === save.biz.length + 1,
  'kas=' + Math.round(s4.cash) + ' energi=' + s4.energy + ' capex=' + s4.today.capex);

const b4 = r4.ok ? r4.biz : null;
check('B4b bentuk bisnis baru PERSIS addBiz legacy: id/nomor/menu/inv/tile/jam',
  !!b4 && b4.id === 'x' + UID0 && s4.uid === UID0 + 1
  && b4.type === 'warung' && b4.city === 'sukamaju' && b4.lvl === 1
  && b4.price === 1 && b4.rep === 72 && b4.stock === 0 && b4.target === 0
  && JSON.stringify(b4.hours) === JSON.stringify([6, 21])
  && b4.promo === 0 && JSON.stringify(b4.menu) === JSON.stringify(['nasi'])
  && b4.recipe === 'auto' && b4.paused === false && b4.auto === true && b4.short === false
  && b4.inv === 33e6 && b4.no === 1 && JSON.stringify(b4.tile) === JSON.stringify({ i: 0, j: 0 }),
  'id=' + (b4 && b4.id) + ' no=' + (b4 && b4.no));

check('B4c berita unshift + cap 40 (news game.js 240), teks legacy',
  s4.news.length === NEWS0 + 1
  && s4.news[0].d === save.day && s4.news[0].h === save.hour
  && s4.news[0].t === 'Warung Nasi baru dibangun di Kota Sukamaju!'
  && s4.news[0].k === 'good');

check('B4d resto langsung siap jual (addBiz: target=stock=round(90·1^.85/10)·10 = 90)',
  (() => {
    const s = clone();
    const r = B.buildBiz(s, 'sukamaju', 'resto', { i: 1, j: 0 });
    return r.ok === true && r.biz.target === 90 && r.biz.stock === 90
      && Math.abs(s.cash - (CASH0 - 66e6)) < 1e-6 && r.biz.inv === 66e6;
  })());

check('B4e nomor cabang per tipe per kota (warung ke-2 di kota sama)',
  (() => {
    const s = clone();
    B.buildBiz(s, 'sukamaju', 'warung', { i: 0, j: 0 });
    const r2 = B.buildBiz(s, 'sukamaju', 'warung', { i: 1, j: 0 });
    const rK = B.buildBiz(s, 'gladong', 'warung', { i: 0, j: 0 });  // kota lain: no=1
    return r2.ok && r2.biz.no === 2 && rK.ok && rK.biz.no === 1;
  })());

check('B4f news cap 40: list penuh → panjang tetap 40',
  (() => {
    const s = clone();
    while (s.news.length < 40) s.news.push({ d: 1, h: 1, t: 'x', k: 'good' });
    B.buildBiz(s, 'sukamaju', 'warung', { i: 0, j: 0 });
    return s.news.length === 40 && s.news[0].t === 'Warung Nasi baru dibangun di Kota Sukamaju!';
  })());

/* ---------- B5. atomik: gagal validasi = state tak tersentuh ---------- */

check('B5a kas kurang → tolak "dana" TANPA mutasi (banding JSON penuh)',
  (() => {
    const s = clone(); s.cash = 1e6;
    const before = JSON.stringify(s);
    const r = B.buildBiz(s, 'sukamaju', 'resto', { i: 0, j: 0 });
    return r.ok === false && r.reason === 'dana' && JSON.stringify(s) === before;
  })());

check('B5b petak terisi/jalan → tolak tanpa mutasi',
  (() => {
    const s = clone();
    const before = JSON.stringify(s);
    const a = B.buildBiz(s, 'sukamaju', 'warung', { i: 3, j: 4 });
    const c = B.buildBiz(s, 'sukamaju', 'warung', { i: 4, j: 0 });
    return a.ok === false && a.reason === 'terisi' && c.ok === false && c.reason === 'jalan'
      && JSON.stringify(s) === before;
  })());

check('B5c energi kurang → tolak "energi" tanpa mutasi (kas cukup sekalipun)',
  (() => {
    const s = clone(); s.energy = 10;
    const before = JSON.stringify(s);
    const r = B.buildBiz(s, 'sukamaju', 'warung', { i: 0, j: 0 });
    return r.ok === false && r.reason === 'energi' && JSON.stringify(s) === before;
  })());

/* ---------- B6. pembatalan gratis: konfirmasi ulang di petak lain ---------- */

check('B6 pindah target konfirmasi = murni state UI (buildBiz tetap satu-satu)',
  (() => {
    const s = clone();
    const r1 = B.buildBiz(s, 'sukamaju', 'warung', { i: 0, j: 0 });   // "konfirmasi pertama"
    const before = JSON.stringify(s);
    const r2 = B.buildBiz(s, 'sukamaju', 'warung', { i: 1, j: 0 });   // pindah target
    return r1.ok && r2.ok && r2.biz.no === 2 && JSON.stringify(s) !== before
      && s.biz.length === save.biz.length + 2;
  })());

/* ---------- E. penjaga arsitektur ---------- */

const bundle = fs.readFileSync(path.join(__dirname, '..', 'build', 'ts-bundle.js'), 'utf8');
check('E1 modul fase 5 tidak bocor ke ts-bundle legacy',
  !/BUILDABLE|placeReason|buildBiz|createBuildMode|loadSave/.test(bundle));

console.log(failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
process.exit(failed ? 1 : 0);
