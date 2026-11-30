// Uji fase 5 subsistem 3 langkah 3 (node, masuk rantai `npm test`) —
// idle/offline: rekonsiliasi waktu pergi + laporan. Rumus disalin EXAK
// dari legacy (v2.js 225-231 + claimOffline game.js via loop loop() 742):
// - OFF_MS/OFF_CAP  v2.js 226 — 1 jam game per 2 menit nyata, cap 24 jam;
// - offlinePending  v2.js 227 — !lastTs → 0; floor((now−lastTs)/OFF_MS)
//   clamp 0..24 (lastTs masa depan → 0 lewat clamp);
// - runOffline      tubuh claimOffline v2.js 230 — `if(h<1)return` →
//   null; guard `if(S.cash<0)break` dicek SEBELUM tiap jam (berhenti aman
//   saat kas habis); TANPA lastTs/save/modal (lapisan aplikasi).
// Angka acuan dihitung dari jalur yang DIVERIFIKASI, bukan salinan
// rumus di test:
// - 24 jam fixture murni (seed 681695045): hari 62→63, kas
//   658.351.012,92 → 668.490.054,73 (+10.139.041,81), rev 38.243.140,56,
//   exp 28.104.098,75, 969 pelanggan, produksi 775,71 (ternak 140,71 +
//   pabrik 635), 405 tak terlayani, 0 jam stok habis, 16 kiriman panen
//   ternak 140,71 kg (armada fixture rusak → tanpa logistik; pabrik
//   'ng' → tanpa porsi) — dibuktikan ulang tiap run test;
// - wseed 6 → endDay hari 63 mem-push prakiraan hujan (event 1);
// - earlyStop tengah: ternak Lv 99 tanpa karyawan + kas 3 jt → jam ke-9
//   membawa kas −514.934,38 lalu loop berhenti (guard dicek sebelum jam
//   berikutnya) — jam diproses 9 dari 24, tanpa rollover.
// Plus penjaga arsitektur: modul ini tidak boleh bocor ke ts-bundle
// legacy (entry src/ts/index.ts tidak mengimpornya).
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');

let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };

/* ---------- bundel in-memory (pola tests/fleet.test.js) ---------- */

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

const O = build('src/ts/offline.ts', 'JOFF');
const E = build('src/ts/economy.ts', 'JECON');
const save = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(save));
const canon = v => JSON.parse(JSON.stringify(v));   // salinan stabil untuk banding

/* ---------- O1. konstanta legacy (v2.js 226) ---------- */

check('O1 konstanta legacy: 1 jam game per 2 menit nyata (OFF_MS 120000), batas 24 jam',
  O.OFF_MS === 120000 && O.OFF_CAP === 24);

/* ---------- O2. offlinePending (v2.js 227) ---------- */

const NOW = 1.9e12;   // titik waktu tetap — murni & teruji
check('O2 offlinePending: tanpa lastTs → 0 · 60 dtk → 0 · 120 dtk → 1 · 5 mnt → 2 (floor) · lastTs masa depan → 0 · 3 hari → 24 (cap)',
  O.offlinePending({ lastTs: 0 }, NOW) === 0
  && O.offlinePending({ lastTs: NOW - 60e3 }, NOW) === 0
  && O.offlinePending({ lastTs: NOW - 120e3 }, NOW) === 1
  && O.offlinePending({ lastTs: NOW - 300e3 }, NOW) === 2
  && O.offlinePending({ lastTs: NOW + 60e3 }, NOW) === 0
  && O.offlinePending({ lastTs: NOW - 3 * 864e5 }, NOW) === 24);

/* ---------- O3. h < 1 → null TANPA mutasi (claimOffline v2.js 230) ---------- */

{
  const s = clone();
  const before = JSON.stringify(s);
  const r0 = O.runOffline(s, 0, []);
  const rneg = O.runOffline(clone(), -3, []);
  check('O3 klaim h<1 → no-op total: null + state tak tersentuh (banding JSON penuh)',
    r0 === null && rneg === null && JSON.stringify(s) === before);
}

/* ---------- O4. guard kas di awal: cash < 0 → nol jam, tanpa mutasi ---------- */

{
  const s = clone();
  s.cash = -1;
  const before = JSON.stringify(s);
  const r = O.runOffline(s, 24, []);
  check('O4 guard kas legacy (sebelum tiap jam): kas minus → 0 jam diproses + peringatan, state tak tersentuh',
    r !== null && r.hours === 0 && r.earlyStop === true && r.asked === 24
    && r.cashDiff === 0 && r.rev === 0 && r.events.length === 0
    && JSON.stringify(s) === before);
}

/* ---------- O5. 24 jam fixture: angka acuan terverifikasi ---------- */

const s5 = clone();
const TOTAL0 = { inc: save.total.inc, exp: save.total.exp, cust: save.cnt.cust };
const ships = [];
const r5 = O.runOffline(s5, 24, ships);
check('O5a 24 jam fixture: hari 62→63, kas +10.139.041,81 (658.351.012,92 → 668.490.054,73), 969 pelanggan',
  r5.hours === 24 && r5.asked === 24 && r5.earlyStop === false
  && r5.day0 === 62 && r5.day1 === 63
  && Math.abs(r5.cash0 - 658351012.919632) < 1e-6
  && Math.abs(r5.cash1 - 668490054.7339644) < 1e-3
  && Math.abs(r5.cashDiff - 10139041.814332485) < 1e-3
  && r5.cust === 969,
  'day ' + r5.day0 + '→' + r5.day1 + ' kas=' + r5.cash1.toFixed(2));
check('O5b laporan = buku legacy: pendapatan 38.243.140,56 · pengeluaran 28.104.098,75 · laba ≡ perubahan kas',
  Math.abs(r5.rev - 38243140.561531305) < 1e-3
  && Math.abs(r5.exp - 28104098.74719882) < 1e-3
  && Math.abs(r5.net - 10139041.814332485) < 1e-3
  && Math.abs(r5.net - (r5.rev - r5.exp)) < 1e-6
  && Math.abs(r5.net - r5.cashDiff) < 1e-6
  && Math.abs(r5.rev - (s5.total.inc - TOTAL0.inc)) < 1e-6
  && Math.abs(r5.exp - (s5.total.exp - TOTAL0.exp)) < 1e-6
  && r5.cust === s5.cnt.cust - TOTAL0.cust);
check('O5c produksi/kekurangan: 775,71 kg (ternak 140,71 + pabrik 635) · 405 tak terlayani · 0 jam stok habis (stok resto cukup)',
  Math.abs(r5.prod - 775.709744150899) < 1e-6
  && Math.abs(r5.prod - (140.709744150899 + 635)) < 1e-6
  && r5.lost === 405 && r5.stockouts === 0
  && r5.rev > 0 && r5.cust > 0,
  'prod=' + r5.prod.toFixed(2) + ' lost=' + r5.lost);
check('O5d pengiriman dari jurnal: 16 kiriman = panen ternak 140,71 kg → gudang x23, tanpa porsi (armada fixture rusak → tanpa logistik; pabrik ng)',
  r5.delivered === 16 && ships.length === 16
  && Math.abs(r5.kgTernak - 140.709744150899) < 1e-6
  && r5.porsi === 0
  && ships.every(x => x.kind === 'ternak' && x.to === 'x23')
  && Math.abs(ships.reduce((a, x) => a + x.amt, 0) - r5.kgTernak) < 1e-9);
check('O5e event fixture murni 24 jam: kosong (wseed 1864 — hari 63 cerah, randomEvent tidak terpicu) — jujur, bukan kosong palsu',
  r5.events.length === 0 && s5.news.length === save.news.length);

/* ---------- O6. paritas runOffline ≡ replikasi loop manual legacy ---------- */

{
  const sA = clone();
  const sB = clone();
  let n = 0;
  for (; n < 24; n++) { if (sB.cash < 0) break; E.simHour(sB); }
  const r = O.runOffline(sA, 24, []);
  check('O6 runOffline ≡ loop claimOffline manual (24×simHour + guard): state identik byte-per-byte, 24 jam',
    n === 24 && r.hours === 24 && JSON.stringify(sA) === JSON.stringify(sB),
    'n manual=' + n + ' hours=' + r.hours);
}

/* ---------- O7. earlyStop di tengah: berhenti aman saat kas habis ---------- */

{
  // Ternak Lv 99 tanpa karyawan: pengeluaran bahan baku tiap jam buka
  // tanpa pendapatan toko → kas 3 jt habis di jam ke-9 (sebelum rollover).
  const mk = () => {
    const s = clone();
    s.biz = s.biz.filter(b => b.id === 'x4');
    s.biz[0].lvl = 99;
    s.staff = [];
    s.cash = 3e6;
    return s;
  };
  const s = mk();
  const manual = mk();
  let n = 0;
  for (; n < 24; n++) { if (manual.cash < 0) break; E.simHour(manual); }
  const r = O.runOffline(s, 24, []);
  check('O7a earlyStop tengah: 9 jam dari 24 — jam ke-9 membawa kas −514.934,38 lalu berhenti (guard SEBELUM jam berikutnya), tanpa rollover',
    r.hours === 9 && r.earlyStop === true && r.asked === 24
    && r.day0 === 62 && r.day1 === 62
    && r.rev === 0 && Math.abs(r.exp - 3514934.38) < 1e-2
    && Math.abs(r.cash1 + 514934.38) < 1e-2
    && r.hours < r.asked && r.hours > 0,
    'hours=' + r.hours + ' kas=' + r.cash1.toFixed(2) + ' exp=' + r.exp.toFixed(2));
  check('O7b state hasil ≡ replikasi loop manual (bukti urutan guard persis legacy)',
    JSON.stringify(s) === JSON.stringify(manual));
}

/* ---------- O8. jurnal = observasi murni ---------- */

{
  const a = clone(), b = clone();
  const ja = [];
  const ra = O.runOffline(a, 24, ja);          // dengan jurnal
  const rb = O.runOffline(b, 24);              // TANPA jurnal (undefined)
  check('O8 jurnal tidak menyentuh state: dengan vs tanpa jurnal identik penuh (kolom pengiriman 0 tanpa jurnal, 16 kiriman dengannya)',
    JSON.stringify(a) === JSON.stringify(b)
    && ja.length === 16 && ra.delivered === 16 && rb.delivered === 0
    && rb.porsi === 0 && rb.kgTernak === 0
    && JSON.stringify(canon({ ...ra, delivered: 0, porsi: 0, kgTernak: 0 })) === JSON.stringify(canon(rb)));
}

/* ---------- O9. events = berita baru (identitas kepala news) ---------- */

{
  const s = clone();
  s.wseed = 6;                       // hari 63 hujan → endDay push prakiraan
  const r = O.runOffline(s, 24, []);
  const ev = r.events.map(({ d, h, t, k }) => ({ d, h, t, k }));
  const head = s.news.slice(0, ev.length).map(({ d, h, t, k }) => ({ d, h, t, k: k || '' }));
  check('O9 event laporan = berita BARU (wseed 6): prakiraan hujan hari 63 d=63 h=0 k=or, urutan kepala state.news persis',
    r.events.length === 1
    && ev[0].d === 63 && ev[0].h === 0 && ev[0].k === 'or'
    && /Prakiraan cuaca hari 63: hujan/.test(ev[0].t)
    && JSON.stringify(ev) === JSON.stringify(head));
}

/* ---------- O10. determinisme penuh (LCG seeded) ---------- */

{
  const a = clone(), b = clone();
  const ra = O.runOffline(a, 24, []);
  const rb = O.runOffline(b, 24, []);
  check('O10 determinisme: dua run atas state sama → state + laporan identik byte-per-byte',
    JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(ra) === JSON.stringify(rb));
}

/* ---------- E1. penjaga arsitektur ---------- */

const bundle = fs.readFileSync(path.join(__dirname, '..', 'build', 'ts-bundle.js'), 'utf8');
const idxSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'ts', 'index.ts'), 'utf8');
check('E1 modul offline fase 5 tidak bocor ke ts-bundle legacy (entry index.ts tidak mengimpornya)',
  !/runOffline|offlinePending|OFF_MS/.test(bundle) && !/offline/.test(idxSrc));

console.log(failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
process.exit(failed ? 1 : 0);
