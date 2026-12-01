// Uji fase 8 subsistem 2 — logika MURNI input kamera (src/ts/camerainput.ts):
// K. WASD/panah → vektor arah + langkah geser (kecepatan terpublikasi,
//    dt=0 diam, WASD≡panah, diagonal, tombol berlawanan saling meniadakan).
// D. deteksi klik-ganda/ketuk-ganda: jendela waktu + radius layar,
//    tanda SELALU diganti (klik ketiga berpasangan dari klik kedua),
//    batas tepat (==DBL_MS / ==DBL_DIST masih ganda).
// E. penjaga arsitektur: modul tidak bocor ke ts-bundle legacy.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');

let failed = 0;
const check = (name, ok, extra) => {
  console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : ''));
  if (!ok) failed++;
};

function bundle(entry, globalName) {
  const b = esbuild.buildSync({
    entryPoints: [path.join(__dirname, '..', 'src', 'ts', entry)],
    bundle: true, format: 'iife', globalName, target: 'es2020', write: false, charset: 'utf8', logLevel: 'silent',
  });
  if (b.errors.length) { console.error(b.errors); process.exit(1); }
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(b.outputFiles[0].text, ctx, { filename: entry });
  return ctx[globalName];
}

const C = bundle('camerainput.ts', 'JCAM');

/* ---------- K. WASD / panah ---------- */

check('K1 konstanta terpublikasi: kecepatan geser 420 px dunia/dtk · jendela klik-ganda 350 ms · radius 26 px layar',
  C.KEY_PAN_SPEED === 420 && C.DBL_MS === 350 && C.DBL_DIST === 26
  && C.KEY_OF.w === 'w' && C.KEY_OF.arrowup === 'up' && C.KEY_OF.arrowright === 'right');

check('K2 keyVec: WASD dan panah SETARA (w≡up y−1 · s≡down y+1 · a≡left x−1 · d≡right x+1); tanpa tombol = 0,0; diagonal murni (w+d) = (1,−1)',
  C.keyVec({}).x === 0 && C.keyVec({}).y === 0
  && C.keyVec({ w: true }).y === -1 && C.keyVec({ up: true }).y === -1
  && C.keyVec({ s: true }).y === 1 && C.keyVec({ down: true }).y === 1
  && C.keyVec({ a: true }).x === -1 && C.keyVec({ left: true }).x === -1
  && C.keyVec({ d: true }).x === 1 && C.keyVec({ right: true }).x === 1
  && C.keyVec({ w: true, d: true }).x === 1 && C.keyVec({ w: true, d: true }).y === -1);

check('K3 keyVec tombol berlawanan saling MENIADAKAN (w+s = 0,0 — bukan menambah), kecepatan tak pernah > 1 per sumbu',
  C.keyVec({ w: true, s: true }).x === 0 && C.keyVec({ w: true, s: true }).y === 0
  && C.keyVec({ a: true, d: true }).x === 0 && C.keyVec({ a: true, d: true }).y === 0
  && C.keyVec({ w: true, up: true }).y === -1 && C.keyVec({ d: true, right: true }).x === 1);

check('K4 keyPanStep: menahan w selama 0,5 dtk → y turun 210 px dunia (420×dt); dt=0 → diam moved=false; d → x naik; clamp batas dunia TIDAK urusan modul (plugin pixi-viewport)',
  (() => {
    const a = C.keyPanStep(450, 320, { w: true }, 0.5);
    const b = C.keyPanStep(450, 320, { w: true }, 0);
    const c = C.keyPanStep(450, 320, { d: true }, 1);
    const diag = C.keyPanStep(0, 0, { w: true, d: true }, 1);
    return a.x === 450 && a.y === 320 - 210 && a.moved === true
      && b.x === 450 && b.y === 320 && b.moved === false
      && c.x === 450 + 420 && c.y === 320
      && diag.x === 420 && diag.y === -420;
  })());

/* ---------- D. klik-ganda / ketuk-ganda ---------- */

check('D1 dblTapHit: tanda pertama TIDAK ganda; klik kedua dalam jendela + radius → ganda; tanda SELALU diganti baru',
  (() => {
    const h1 = C.dblTapHit(null, 1000, 100, 100);
    const h2 = C.dblTapHit(h1.mark, 1200, 104, 102);
    return h1.dbl === false && h2.dbl === true
      && h2.mark.t === 1200 && h2.mark.x === 104 && h2.mark.y === 102;
  })());

check('D2 batas jendela waktu: selisih PERSIS DBL_MS masih ganda (<=), +1 ms → TIDAK ganda',
  (() => {
    const m = { t: 1000, x: 10, y: 10 };
    const a = C.dblTapHit(m, 1000 + C.DBL_MS, 10, 10);
    const b = C.dblTapHit(m, 1000 + C.DBL_MS + 1, 10, 10);
    return a.dbl === true && b.dbl === false;
  })());

check('D3 batas radius layar: jarak PERSIS DBL_DIST masih ganda (<=), +1 px → TIDAK ganda (seret kecil di antara klik bukan klik-ganda)',
  (() => {
    const m = { t: 1000, x: 0, y: 0 };
    const a = C.dblTapHit(m, 1100, C.DBL_DIST, 0);
    const b = C.dblTapHit(m, 1100, C.DBL_DIST + 1, 0);
    return a.dbl === true && b.dbl === false;
  })());

check('D4 klik ketiga berpasangan dari klik kedua (tanda diganti): 1+2 ganda, 2+3 ganda lagi bila masih dalam jendela',
  (() => {
    const h1 = C.dblTapHit(null, 0, 50, 50);
    const h2 = C.dblTapHit(h1.mark, 300, 50, 50);
    const h3 = C.dblTapHit(h2.mark, 600, 50, 50);
    return h1.dbl === false && h2.dbl === true && h3.dbl === true;
  })());

check('D5 determinisme: urutan masukan sama → hasil sama (modul tanpa keadaan tersembunyi)',
  (() => {
    let ma = null; let mb = null; let ra = ''; let rb = '';
    for (const [t, x] of [[0, 0], [200, 3], [400, 4], [900, 40]]) {
      const a = C.dblTapHit(ma, t, x, 0); ma = a.mark; ra += a.dbl + ',';
      const b = C.dblTapHit(mb, t, x, 0); mb = b.mark; rb += b.dbl + ',';
    }
    return ra === rb;
  })());

check('D6 jendela opsional (tuas uji setDblMs — produksi 350): default ≡ DBL_MS · win 1000 → klik lambat 400 ms TETAP ganda · win 50 → klik cepat 100 ms DITOLAK',
  (() => {
    const m = { t: 1000, x: 10, y: 10 };
    const def = C.dblTapHit(m, 1000 + C.DBL_MS + 1, 10, 10);        // +351 ms: di luar default
    const big = C.dblTapHit(m, 1000 + 400, 10, 10, 1000);            // +400 < 1000: ganda
    const sml = C.dblTapHit(m, 1000 + 100, 10, 10, 50);              // +100 > 50: ditolak
    return def.dbl === false && big.dbl === true && sml.dbl === false
      && C.dblTapHit(null, 1000, 10, 10, 9999).dbl === false;       // tanda pertama tetap tak pernah ganda
  })());

/* ---------- E. penjaga arsitektur ---------- */

check('E1 modul fase 8 (camerainput) tidak bocor ke ts-bundle legacy; entry legacy tidak mengimpor camerainput',
  (() => {
    const bundleSrc = fs.readFileSync(path.join(__dirname, '..', 'build', 'ts-bundle.js'), 'utf8');
    const entry = fs.readFileSync(path.join(__dirname, '..', 'src', 'ts', 'index.ts'), 'utf8');
    return !/KEY_PAN_SPEED|dblTapHit|DBL_DIST/.test(bundleSrc)
      && !/camerainput/.test(entry);
  })());

console.log(failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
process.exit(failed ? 1 : 0);
