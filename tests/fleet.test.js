// Uji fase 5 subsistem 3 langkah 2 (node, masuk rantai `npm test`) —
// logistik nyata: servis armada, beli armada, optimasi rute, dan jurnal
// pengiriman simHour. Rumus disalin EXAK dari legacy (servis/buyveh/route
// game.js 683-685; label tombol game.js 445-446). Angka acuan dihitung
// dari nilai legacy yang sudah diverifikasi, bukan salinan rumus di test:
// - servis truk cond 0 = (100−0)×60e3 = Rp 6 jt; pickup fixture
//   cond 10,390302… = (100−10,390302…)×60e3 = Rp 5.376.581,87 (float eksak);
// - beli Kurir Motor = katalog V 12 jt → CAPEX (bukan exp), cond 100;
// - route = Rp 2 jt EXP 'Logistik' + 10 energi, routeOpt 7 (−20% logCost);
// - jurnal pengiriman = observasi murni: entri logistik gudang→resto
//   (armada hidup), produksi pabrik 'ag'→gudang, panen ternak→gudang;
//   TANPA jurnal state identik (bukti penuh di tests/economy.test.js E2j).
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

const F = build('src/ts/fleet.ts', 'JFLEET');
const E = build('src/ts/economy.ts', 'JECON');
const save = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(save));
const CASH0 = save.cash;            // 658.351.012,919632
const ENERGY0 = save.energy;        // 120
const TOTALEXP0 = save.total.exp;   // 1.014.354.343,3092344
const PICKUP_COND = save.fleet[1].cond;   // 10,390302201165149
const PICKUP_COST = (100 - PICKUP_COND) * 60e3;

/* ---------- F1. konstanta & biaya (legacy) ---------- */

check('F1 konstanta legacy: servis per poin 60 rb, prima ≥99, route 2 jt/10 energi/7 hari',
  F.SERVICE_PER_POINT === 60e3 && F.SERVICE_MAX_COND === 99
  && F.ROUTE_OPT_COST === 2e6 && F.ROUTE_OPT_ENERGY === 10 && F.ROUTE_OPT_DAYS === 7);

check('F1b biaya servis: truk cond 0 = Rp 6 jt · pickup cond 10,39… = Rp 5.376.581,87 (label tombol legacy 445)',
  F.serviceCost({ cond: 0 }) === 6e6
  && F.serviceCost({ cond: PICKUP_COND }) === PICKUP_COST
  && Math.abs(PICKUP_COST - 5376581.8679) < 1e-3);

/* ---------- F2. serviceVeh sukses (servis game.js 683) ---------- */

const s2 = clone();
const r2 = F.serviceVeh(s2, 'x19');   // truk cond 0
check('F2a servis truk rusak: 6 jt EXP Logistik (bukan capex), cond 0→100, today.serv 1, tanpa energi',
  r2.ok === true
  && Math.abs(s2.cash - (CASH0 - 6e6)) < 1e-6
  && s2.fleet[0].cond === 100
  && s2.today.exp === 6e6 && s2.today.ecat['Logistik'] === 6e6
  && Math.abs(s2.total.exp - (TOTALEXP0 + 6e6)) < 1e-6
  && s2.today.capex === 0
  && s2.today.serv === 1
  && s2.energy === ENERGY0,
  'kas=' + Math.round(s2.cash) + ' cond=' + s2.fleet[0].cond + ' serv=' + s2.today.serv);

check('F2b servis pickup cond 10,39…: biaya float eksak (100−cond)×60e3, TANPA news (legacy hanya toast)',
  (() => {
    const s = clone();
    const r = F.serviceVeh(s, 'x20');
    return r.ok === true && Math.abs(s.cash - (CASH0 - PICKUP_COST)) < 1e-6
      && s.fleet[1].cond === 100 && s.news.length === save.news.length
      && r.msg === 'Pickup selesai diservis.';
  })());

/* ---------- F3. serviceVeh gagal = state tak tersentuh ---------- */

check('F3a guard servis: id asing "tidakada"; cond ≥ 99 "maks" (tombol legacy nonaktif); kas kurang "dana" — semua tanpa mutasi',
  (() => {
    const s = clone(); const before = JSON.stringify(s);
    const r1 = F.serviceVeh(s, 'zzz');
    const afterR1 = JSON.stringify(s);
    s.fleet[0].cond = 99;
    const b99 = JSON.stringify(s);
    const r2 = F.serviceVeh(s, 'x19');
    const s2 = clone(); s2.cash = 1e6;
    const before2 = JSON.stringify(s2);
    const r3 = F.serviceVeh(s2, 'x19');
    return r1.ok === false && r1.reason === 'tidakada' && afterR1 === before
      && r2.ok === false && r2.reason === 'maks' && JSON.stringify(s) === b99
      && r3.ok === false && r3.reason === 'dana' && JSON.stringify(s2) === before2;
  })());

/* ---------- F4. buyVeh sukses (buyveh game.js 684) ---------- */

const s4 = clone();
const r4 = F.buyVeh(s4, 'motor');
check('F4a beli Kurir Motor 12 jt: CAPEX hari ini & total, armada 4→5 cond 100, id nid berikutnya',
  r4.ok === true
  && Math.abs(s4.cash - (CASH0 - 12e6)) < 1e-6
  && s4.today.capex === 12e6 && s4.total.capex === 12e6
  && s4.fleet.length === 5
  && s4.fleet[4].type === 'motor' && s4.fleet[4].cond === 100
  && s4.fleet[4].id === 'x' + save.uid && s4.uid === save.uid + 1
  && s4.today.exp === 0
  && r4.msg === 'Kurir Motor baru siap jalan.',
  'fleet=' + s4.fleet.length + ' id=' + s4.fleet[4].id);

/* ---------- F5. buyVeh gagal = state tak tersentuh ---------- */

check('F5 guard beli: tipe asing "tipe"; kas kurang "dana" — tanpa mutasi',
  (() => {
    const s = clone(); const before = JSON.stringify(s);
    const r1 = F.buyVeh(s, 'mobil');
    const s2 = clone(); s2.cash = 1e6;
    const before2 = JSON.stringify(s2);
    const r2 = F.buyVeh(s2, 'truk');
    return r1.ok === false && r1.reason === 'tipe' && JSON.stringify(s) === before
      && r2.ok === false && r2.reason === 'dana' && JSON.stringify(s2) === before2;
  })());

/* ---------- F6. optimizeRoutes (route game.js 685) ---------- */

const s6 = clone();
const r6 = F.optimizeRoutes(s6);
check('F6a optimasi rute: 2 jt EXP Logistik + 10 energi, routeOpt 7 (logCost ×0,8)',
  r6.ok === true
  && Math.abs(s6.cash - (CASH0 - 2e6)) < 1e-6
  && s6.energy === ENERGY0 - 10
  && s6.today.exp === 2e6 && s6.today.ecat['Logistik'] === 2e6
  && s6.today.capex === 0
  && s6.routeOpt === 7,
  'kas=' + Math.round(s6.cash) + ' energi=' + s6.energy);

check('F6b guard urutan legacy: masih berjalan "aktif" · energi kurang "energi" · kas kurang "dana" — tanpa mutasi',
  (() => {
    const before = JSON.stringify(s6);
    const r1 = F.optimizeRoutes(s6);
    const s2 = clone(); s2.routeOpt = 0; s2.energy = 5;
    const before2 = JSON.stringify(s2);
    const r2 = F.optimizeRoutes(s2);
    const s3 = clone(); s3.cash = 1e6;
    const before3 = JSON.stringify(s3);
    const r3 = F.optimizeRoutes(s3);
    return r1.ok === false && r1.reason === 'aktif' && JSON.stringify(s6) === before
      && r2.ok === false && r2.reason === 'energi' && JSON.stringify(s2) === before2
      && r3.ok === false && r3.reason === 'dana' && JSON.stringify(s3) === before3;
  })());

/* ---------- F7. urutan aksi: exp Logistik vs capex tetap terpisah ---------- */

check('F7 urutan nyata (servis→route→beli): exp Logistik 8 jt, capex 12 jt, tidak tercampur',
  (() => {
    const s = clone();
    F.serviceVeh(s, 'x19');
    F.optimizeRoutes(s);
    F.buyVeh(s, 'motor');
    return s.today.exp === 8e6 && s.today.ecat['Logistik'] === 8e6
      && s.today.capex === 12e6
      && s.today.serv === 1 && s.routeOpt === 7 && s.fleet.length === 5
      && Math.abs(s.cash - (CASH0 - 6e6 - 2e6 - 12e6)) < 1e-6;
  })());

/* ---------- F8. jurnal pengiriman simHour (observasi → kurir nyata) ---------- */

// Armada hidup (persiapan sisi test): logistik gudang→resto jalan di
// jendela 07–20; pabrik 'auto' beralih 'ag' setelah gudang < target
// (435 porsi); ternak panen jam 05–20 masuk gudang. Dua tahap supaya
// angka stok/moved diperiksa SEBELUM resto buka (jam 10) dan sebelum
// rollover hari me-reset today.moved.
const s8 = clone();
s8.fleet.forEach(v => { v.cond = 100; });
const ships = [];
for (let i = 0; i < 8; i++) E.simHour(s8, ships);   // jam 0..7
const log7 = ships.filter(x => x.kind === 'logistik' && x.h === 7);
check('F8a jurnal logistik jam 07: 180 porsi (95 motor lokal + 85 truk antar kota) → stok 110→290, moved 27 kg',
  log7.length === 2 && log7.reduce((a, x) => a + x.amt, 0) === 180
  && log7.every(x => x.to === 'x1')
  && s8.biz[0].stock === 290
  && Math.abs(s8.today.moved - 27) < 1e-6,
  'entri=' + JSON.stringify(log7) + ' stok=' + s8.biz[0].stock + ' moved=' + s8.today.moved);

for (let i = 0; i < 16; i++) E.simHour(s8, ships);  // jam 8..23 + tutup buku
const sumLog = ships.filter(x => x.kind === 'logistik').reduce((a, x) => a + x.amt, 0);
const hist62 = s8.hist.find(d => d.day === 62);
check('F8b produksi pabrik & panen ternak → gudang x23 tercatat; buku hari 62 moved ≡ Σ kiriman×0,15',
  ships.some(x => x.kind === 'ternak' && x.to === 'x23' && x.h === 5 && x.amt > 0)
  && ships.some(x => x.kind === 'produksi' && x.to === 'x23' && x.h >= 8 && x.amt > 0)
  && ships.every(x => x.kind !== 'logistik' || x.to === 'x1')
  && Math.abs(hist62.moved - sumLog * .15) < 1e-6,
  'kiriman=' + ships.length + ' logistik=' + sumLog + ' porsi, moved hari 62=' + hist62.moved);

check('F8c armada rusak (fixture asli) → TIDAK ada kiriman logistik (kurir kini non-dekoratif di level sim)',
  (() => {
    const s = clone();
    const sh = [];
    for (let i = 0; i < 24; i++) E.simHour(s, sh);
    return sh.every(x => x.kind !== 'logistik')
      && sh.some(x => x.kind === 'ternak' || x.kind === 'produksi');
  })());

/* ---------- E. penjaga arsitektur ---------- */

const bundle = fs.readFileSync(path.join(__dirname, '..', 'build', 'ts-bundle.js'), 'utf8');
check('E1 modul armada fase 5 tidak bocor ke ts-bundle legacy',
  !/serviceVeh|buyVeh|optimizeRoutes|serviceCost|spawnDelivery/.test(bundle));

console.log(failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
process.exit(failed ? 1 : 0);
