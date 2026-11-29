// Uji fase 5 subsistem 2 lanjutan (node, masuk rantai `npm test`) —
// pindah/rotasi/jual MURNI (src/ts/move.ts). Rumus disalin EXAK dari
// legacy (klik mode v2.js 214-216, sellbiz game.js 664, tileOk v2.js
// 186, news game.js 240). Angka acuan dihitung dari nilai legacy yang
// sudah diverifikasi, bukan salinan rumus di test:
// - fixture: resto x1 sukamaju lv4 inv 264 jt petak (3,4) dengan 3
//   karyawan (x7/x8/x9); kopi x2 petak (2,4); gudang x23 petak (3,2);
//   kos x24 petak (3,5); lahan x25 ada di CIREBON (bukan kota ini);
// - jual x1 = 50% × 264 jt = Rp 132 jt LANGSUNG ke kas (sellbiz legacy
//   tidak mencatatnya sebagai pendapatan hari ini);
// - pindah/rotasi GRATIS tanpa energi (legacy tidak memotong apa pun).
// Plus penjaga arsitektur: modul ini tidak boleh bocor ke ts-bundle legacy.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');

let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };

/* ---------- bundel in-memory (pola tests/manage.test.js) ---------- */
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

const MV = build('src/ts/move.ts', 'JMOVE');
const save = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(save));
const CASH0 = save.cash;            // 658.351.012,919632
const ENERGY0 = save.energy;        // 120
const NEWS0 = save.news.length;     // 29

/* ---------- V1. konstanta & teks legacy ---------- */

check('V1 konstanta legacy: jual 50% investasi; teks tolakan = toast legacy v2.js 214/216',
  MV.SELL_RATE === 0.5
  && MV.MOVE_TEXT.jalan === 'Petak tujuan harus kosong dan bukan jalan.'
  && MV.MOVE_TEXT.terisi === 'Petak tujuan harus kosong dan bukan jalan.'
  && MV.MOVE_TEXT.aset === 'Aset properti tidak bisa dijual dari sini.'
  && MV.MOVE_TEXT.sendiri === 'Bangunan sudah di petak itu.');

/* ---------- V2. moveReason berlapis (tileOk v2.js 186) ---------- */

const s2 = clone();
check('V2 moveReason berlapis: luar/jalan/terisi/sendiri — petak (0,0) sukamaju bebas',
  MV.moveReason(s2, 'sukamaju', 'x1', -1, 0) === 'luar'
  && MV.moveReason(s2, 'sukamaju', 'x1', 8, 8) === 'luar'
  && MV.moveReason(s2, 'sukamaju', 'x1', 4, 0) === 'jalan'          // kolom jalan i=4
  && MV.moveReason(s2, 'sukamaju', 'x1', 2, 4) === 'terisi'        // petak kopi x2
  && MV.moveReason(s2, 'sukamaju', 'x1', 3, 4) === 'sendiri'       // petaknya sendiri
  && MV.moveReason(s2, 'sukamaju', 'x1', 0, 0) === null            // petak kosong
  && MV.moveReason(s2, 'sukamaju', 'x23', 3, 2) === 'sendiri',     // gudang di petaknya
  JSON.stringify({ a: MV.moveReason(s2, 'sukamaju', 'x1', 0, 0), b: MV.moveReason(s2, 'sukamaju', 'x23', 3, 2) }));

check('V2b cakupan cityItems: id tak dikenal / item kota lain → "tidakada"',
  MV.moveReason(s2, 'sukamaju', 'zz', 0, 0) === 'tidakada'
  && MV.moveReason(s2, 'sukamaju', 'x25', 0, 0) === 'tidakada'     // lahan x25 ada di cirebon
  && MV.moveReason(s2, 'sukamaju', 'x3', 0, 0) === 'tidakada');    // mini x3 ada di bandung

/* ---------- V3. moveItem sukses — GRATIS, hanya tile berubah ---------- */

const s3 = clone();
const exp3 = clone(); exp3.biz[0].tile = { i: 0, j: 0 };
const r3 = MV.moveItem(s3, 'sukamaju', 'x1', { i: 0, j: 0 });
check('V3a pindah resto x1 (3,4)→(0,0): GRATIS, SELURUH state lain identik (bading JSON penuh)',
  r3.ok === true && r3.msg === 'Bangunan dipindah.'
  && JSON.stringify(s3) === JSON.stringify(exp3),
  'kas=' + Math.round(s3.cash) + ' energi=' + s3.energy + ' news=' + s3.news.length);

check('V3b pindah aset placeable: gudang x23 (3,2)→(1,5) — aset juga bisa dipindah (cityItems v2.js 51)',
  (() => {
    const s = clone(); const e = clone();
    e.assets[0].tile = { i: 1, j: 5 };
    const r = MV.moveItem(s, 'sukamaju', 'x23', { i: 1, j: 5 });
    return r.ok === true && JSON.stringify(s) === JSON.stringify(e);
  })());

/* ---------- V4. moveItem gagal = state tak tersentuh ---------- */

check('V4 tolakan pindah tanpa mutasi: terisi/jalan/luar/tidakada/tipe asing',
  (() => {
    const cases = [
      ['x1', 2, 4],   // terisi (kopi)
      ['x1', 4, 0],   // jalan
      ['x1', 8, 8],   // luar
      ['zz', 0, 0],   // tidakada
      ['x25', 0, 0],  // item kota lain
    ];
    return cases.every(([id, i, j]) => {
      const s = clone(); const before = JSON.stringify(s);
      const r = MV.moveItem(s, 'sukamaju', id, { i, j });
      return r.ok === false && JSON.stringify(s) === before;
    });
  })());

/* ---------- V5. rotateItem (v2.js 215) ---------- */

check('V5a rotasi bisnis: x1 flip false→true→false, GRATIS tanpa field lain berubah',
  (() => {
    const s = clone(); const e1 = clone(); e1.biz[0].flip = true;
    const r1 = MV.rotateItem(s, 'sukamaju', 'x1');
    const ok1 = r1.ok === true && JSON.stringify(s) === JSON.stringify(e1);
    const e2 = clone(); e2.biz[0].flip = false;
    const r2 = MV.rotateItem(s, 'sukamaju', 'x1');
    return ok1 && r2.ok === true && JSON.stringify(s) === JSON.stringify(e2);
  })());

check('V5b rotasi aset: gudang x23 dapat flip (field opsional seperti save legacy); id asing → "tidakada"',
  (() => {
    const s = clone(); const e = clone(); e.assets[0].flip = true;
    const r = MV.rotateItem(s, 'sukamaju', 'x23');
    const rBad = MV.rotateItem(s, 'sukamaju', 'zz');
    const rLain = MV.rotateItem(s, 'sukamaju', 'x3');
    return r.ok === true && JSON.stringify(s) === JSON.stringify(e)
      && rBad.ok === false && rBad.reason === 'tidakada'
      && rLain.ok === false && rLain.reason === 'tidakada';
  })());

/* ---------- V6. sellBiz (game.js 664) ---------- */

const s6 = clone();
const exp6 = clone();
exp6.cash += 132e6;                                     // 50% × inv 264 jt resto x1
for (const st of exp6.staff) if (st.biz === 'x1') st.biz = null;   // 3 karyawan lepas
exp6.biz = exp6.biz.filter(b => b.id !== 'x1');
exp6.news.unshift({ d: 62, h: 0, t: 'Resto Ayam Sukamaju telah dijual.', k: '' });
const r6 = MV.sellBiz(s6, 'x1');
check('V6a jual resto x1: kas +132 jt LANGSUNG (tanpa inc/exp hari ini), 3 karyawan lepas, bisnis hilang, berita kind \'\'',
  r6.ok === true && r6.msg === 'Resto Ayam Sukamaju telah dijual.'
  && JSON.stringify(s6) === JSON.stringify(exp6),
  'kas=' + Math.round(s6.cash) + ' (harus ' + Math.round(CASH0 + 132e6) + ') bisnis=' + s6.biz.length);

check('V6b jual tidak menyentuh buku harian: today.inc/exp & total tetap, energi tetap 120',
  s6.today.inc === save.today.inc && s6.today.exp === save.today.exp
  && JSON.stringify(s6.total) === JSON.stringify(save.total)
  && s6.energy === ENERGY0 && s6.news.length === NEWS0 + 1);

check('V6c jual kopi x2 (inv 57,8 jt): +28,9 jt; kopi punya 2 karyawan lepas',
  (() => {
    const s = clone(); const e = clone();
    e.cash += 57800000 * .5;
    for (const st of e.staff) if (st.biz === 'x2') st.biz = null;
    e.biz = e.biz.filter(b => b.id !== 'x2');
    e.news.unshift({ d: 62, h: 0, t: 'Warung Kopi Sukamaju telah dijual.', k: '' });
    const r = MV.sellBiz(s, 'x2');
    return r.ok === true && JSON.stringify(s) === JSON.stringify(e)
      && e.staff.filter(st => !st.biz).length === 2;
  })());

check('V6d aset ditolak jujur "aset" (v2.js 216), id asing → "tidakada" — tanpa mutasi',
  (() => {
    const s = clone(); const before = JSON.stringify(s);
    const rA = MV.sellBiz(s, 'x23');                    // gudang
    const rZ = MV.sellBiz(s, 'zz');
    return rA.ok === false && rA.reason === 'aset' && rA.msg === 'Aset properti tidak bisa dijual dari sini.'
      && rZ.ok === false && rZ.reason === 'tidakada'
      && JSON.stringify(s) === before;
  })());

/* ---------- V7. urutan aksi: pindah/rotasi/jual tidak mencampur buku ---------- */

check('V7 urutan nyata (pindah→rotasi→jual): kas hanya bergerak saat jual, tile/flip/bisnis tetap konsisten',
  (() => {
    const s = clone();
    MV.moveItem(s, 'sukamaju', 'x1', { i: 0, j: 0 });
    MV.rotateItem(s, 'sukamaju', 'x1');
    const cashSebelumJual = s.cash;
    const r = MV.sellBiz(s, 'x1');
    return r.ok === true
      && s.cash === cashSebelumJual + 132e6
      && s.biz.length === 5
      && s.news[0].t === 'Resto Ayam Sukamaju telah dijual.'
      && !s.biz.some(b => b.id === 'x1');
  })());

/* ---------- E. penjaga arsitektur ---------- */

const bundle = fs.readFileSync(path.join(__dirname, '..', 'build', 'ts-bundle.js'), 'utf8');
check('E1 modul fase 5 (pindah/jual) tidak bocor ke ts-bundle legacy',
  !/moveItem|rotateItem|sellBiz|moveReason|MOVE_TEXT|createMoveMode|createBuildMode|loadSave/.test(bundle));

console.log(failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
process.exit(failed ? 1 : 0);
