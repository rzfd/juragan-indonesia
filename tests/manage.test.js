// Uji fase 5 subsistem 2 (node, masuk rantai `npm test`) — aksi bangunan
// MURNI (src/ts/manage.ts): upgrade bisnis/aset, promosi, jeda produksi,
// resep, target stok, beli otomatis, beli porsi. Rumus disalin EXAK dari
// legacy (upbiz game.js 663, upasset 695, promo 667, buyporsi 674,
// pause 677, recipe 666, target 672, autobuy 673, bs 61, porsiPrice 77).
// Angka acuan dihitung dari nilai legacy yang sudah diverifikasi, bukan
// salinan rumus di test:
// - upCost resto lv4 @sukamaju = 60 jt × .5 × 4 × rent 1,1 = Rp 132 jt
//   (angka yang sama dengan hud.test fase 4 & tab Ringkas fase 4);
// - SEMANTIK inv += upCost dibuktikan oleh fixture legacy sendiri:
//   resto lv4 inv = 264 jt = openCost 66 + upCost(1..3) 33+66+99,
//   kopi lv2 inv = 57,8 jt = openCost 38,5 + upCost(lv1) 19,3
//   (Math.round(192,5) = 193 → pembulatan legacy terkonfirmasi);
// - promo = 1e6 × level (konstanta legacy), porsiPrice fixture = 10.511
//   (12500 × daging 27.420,888/30000 × 0,92 rantai lv1);
// - upasset = harga aset × .6 × level (gudang 100 jt → 120 jt @lv2).
// Plus penjaga arsitektur: modul ini tidak boleh bocor ke ts-bundle legacy.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');

let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };

/* ---------- bundel in-memory (pola tests/build.test.js) ---------- */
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

const M = build('src/ts/manage.ts', 'JMANAGE');
const save = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(save));
const CASH0 = save.cash;            // 658.351.012,919632
const ENERGY0 = save.energy;        // 120
const TOTALEXP0 = save.total.exp;   // 1.014.354.343,3092344
const NEWS0 = save.news.length;     // 29
const x1 = () => save.biz.find(b => b.id === 'x1');   // resto sukamaju lv4

/* ---------- M1. konstanta & biaya (legacy) ---------- */

check('M1 konstanta legacy: energi upgrade/promosi 10, maks 10/5, target 50..3000, porsi 200',
  M.UPGRADE_ENERGY === 10 && M.PROMO_ENERGY === 10 && M.PROMO_HOURS === 24
  && M.MAX_BIZ_LVL === 10 && M.MAX_ASSET_LVL === 5
  && M.TARGET_MIN === 50 && M.TARGET_MAX === 3000 && M.PORSI_PER_BUY === 200);

check('M1b biaya legacy: upCost resto lv4 132 jt · promo kopi lv2 2 jt · upasset gudang lv2 120 jt · kos lv2 108 jt',
  M.promoCost({ lvl: 2 }) === 2e6
  && M.assetUpCost({ type: 'gudang', lvl: 2 }) === 120e6
  && M.assetUpCost({ type: 'kos', lvl: 2 }) === 108e6);

check('M1c porsiPrice fixture = 10.511 (12500 × 27.420,888/30000 × 0,92) → 200 porsi 2.102.200',
  M.porsiPrice(save) === 10511 && M.PORSI_PER_BUY * M.porsiPrice(save) === 2102200);

/* ---------- M2. semantik inv legacy dibuktikan fixture ---------- */

check('M2 fixture legacy membuktikan inv += upCost per level: resto lv4 = 66+33+66+99 = 264 jt, kopi lv2 = 38,5+19,3 = 57,8 jt',
  x1().inv === 264e6 && x1().lvl === 4
  && save.biz.find(b => b.id === 'x2').inv === 57.8e6
  && save.biz.find(b => b.id === 'x2').lvl === 2,
  'resto inv=' + x1().inv + ' kopi inv=' + save.biz.find(b => b.id === 'x2').inv);

/* ---------- M3. upgradeBiz sukses (upbiz game.js 663) ---------- */

const s3 = clone();
const r3 = M.upgradeBiz(s3, 'x1');
check('M3a upgrade resto lv4→5: charge atomik 132 jt + 10 energi, capex hari ini & total naik',
  r3.ok === true
  && Math.abs(s3.cash - (CASH0 - 132e6)) < 1e-6
  && s3.energy === ENERGY0 - 10
  && s3.today.capex === 132e6 && s3.total.capex === 132e6,
  'kas=' + Math.round(s3.cash) + ' energi=' + s3.energy + ' capex=' + s3.today.capex);

check('M3b investasi & level: inv 264→396 jt, lv 5; TANPA news (upbiz legacy hanya toast)',
  s3.biz[0].inv === 396e6 && s3.biz[0].lvl === 5 && s3.news.length === NEWS0,
  'inv=' + s3.biz[0].inv);

check('M3c resto target mengikuti level: 290 → round(90·5^.85/10)·10 = 350 (stok tak tersentuh)',
  s3.biz[0].target === 350 && s3.biz[0].stock === x1().stock);

check('M3d kopi lv2→3: biaya 38,5 jt (round(385)·1e5), inv 57,8→96,3 jt',
  (() => {
    const s = clone();
    const r = M.upgradeBiz(s, 'x2');
    return r.ok === true && Math.abs(s.cash - (CASH0 - 38.5e6)) < 1e-6
      && s.biz[1].inv === 96.3e6 && s.biz[1].lvl === 3;
  })());

/* ---------- M4. upgradeBiz gagal = state tak tersentuh ---------- */

check('M4a energi kurang → tolak "energi" TANPA mutasi (urutan guard legacy: useE sebelum pay)',
  (() => {
    const s = clone(); s.energy = 5; s.cash = 1e12;
    const before = JSON.stringify(s);
    const r = M.upgradeBiz(s, 'x1');
    return r.ok === false && r.reason === 'energi' && JSON.stringify(s) === before;
  })());

check('M4b kas kurang → tolak "dana" tanpa mutasi (energi cukup sekalipun)',
  (() => {
    const s = clone(); s.cash = 1e6;
    const before = JSON.stringify(s);
    const r = M.upgradeBiz(s, 'x1');
    return r.ok === false && r.reason === 'dana' && JSON.stringify(s) === before;
  })());

check('M4c level 10 → tolak "maks" tanpa mutasi; id tak dikenal → "tidakada"',
  (() => {
    const s = clone(); s.biz[0].lvl = 10;
    const before = JSON.stringify(s);
    const r = M.upgradeBiz(s, 'x1');
    const r2 = M.upgradeBiz(s, 'zzz');
    return r.ok === false && r.reason === 'maks' && JSON.stringify(s) === before
      && r2.ok === false && r2.reason === 'tidakada';
  })());

/* ---------- M5. upgradeAsset (upasset game.js 695) ---------- */

check('M5a gudang lv2→3: 120 jt, inv 160→280 jt, capex 120 jt',
  (() => {
    const s = clone();
    const r = M.upgradeAsset(s, 'x23');
    return r.ok === true && Math.abs(s.cash - (CASH0 - 120e6)) < 1e-6
      && s.assets[0].inv === 280e6 && s.assets[0].lvl === 3
      && s.today.capex === 120e6 && s.total.capex === 120e6;
  })());

check('M5b kos lv2→3: 108 jt (A.kos 90 jt × .6 × 2); lahan ditolak jujur (tombol legacy memang tidak ada)',
  (() => {
    const s = clone();
    const r = M.upgradeAsset(s, 'x24');
    const rL = M.upgradeAsset(s, 'x25');
    return r.ok === true && Math.abs(s.cash - (CASH0 - 108e6)) < 1e-6
      && s.assets[1].lvl === 3 && s.assets[1].inv === 252e6
      && rL.ok === false && rL.reason === 'tipe';
  })());

check('M5c guard aset: lv5 → "maks", kas kurang → "dana" tanpa mutasi',
  (() => {
    const s = clone(); s.assets[0].lvl = 5;
    const before = JSON.stringify(s);
    const r = M.upgradeAsset(s, 'x23');
    const s2 = clone(); s2.cash = 1e6;
    const before2 = JSON.stringify(s2);
    const r2 = M.upgradeAsset(s2, 'x23');
    return r.ok === false && r.reason === 'maks' && JSON.stringify(s) === before
      && r2.ok === false && r2.reason === 'dana' && JSON.stringify(s2) === before2;
  })());

/* ---------- M6. promoBiz (promo game.js 667) — EXP, bukan capex ---------- */

const s6 = clone();
const r6 = M.promoBiz(s6, 'x2');
check('M6a promosi kopi lv2: 2 jt tercatat PENGELUARAN (exp/ecat/slot bisnis/total), +10 energi, promo=24, today.promo=1',
  r6.ok === true
  && Math.abs(s6.cash - (CASH0 - 2e6)) < 1e-6
  && s6.energy === ENERGY0 - 10
  && s6.today.exp === 2e6 && s6.today.ecat['Pemasaran'] === 2e6
  && s6.today.biz['x2'].cost === 2e6                      // slot bs() dibuat saat dipakai
  && Math.abs(s6.total.exp - (TOTALEXP0 + 2e6)) < 1e-6
  && s6.today.capex === 0                                  // promosi BUKAN capex
  && s6.biz[1].promo === 24 && s6.today.promo === 1,
  'exp=' + s6.today.exp + ' ecat=' + JSON.stringify(s6.today.ecat));

check('M6b promosi berjalan → tolak "aktif" tanpa mutasi; energi kurang → "energi" tanpa mutasi',
  (() => {
    const before = JSON.stringify(s6);
    const r = M.promoBiz(s6, 'x2');
    const s2 = clone(); s2.energy = 5;
    const before2 = JSON.stringify(s2);
    const r2 = M.promoBiz(s2, 'x2');
    return r.ok === false && r.reason === 'aktif' && JSON.stringify(s6) === before
      && r2.ok === false && r2.reason === 'energi' && JSON.stringify(s2) === before2;
  })());

/* ---------- M7. jeda produksi & resep pabrik (pause/recipe) ---------- */

check('M7a jeda produksi pabrik: toggle murni false→true→false, tanpa biaya',
  (() => {
    const s = clone();
    const r1 = M.togglePause(s, 'x5');
    const paused = s.biz[4].paused;
    const r2 = M.togglePause(s, 'x5');
    return r1.ok === true && paused === true
      && s.biz[4].paused === false && r2.ok === true
      && s.cash === CASH0 && s.energy === ENERGY0;
  })());

check('M7b resep pabrik: auto→ag sukses; nilai asing ditolak; non-pabrik ditolak',
  (() => {
    const s = clone();
    const r = M.setRecipe(s, 'x5', 'ag');
    const rBad = M.setRecipe(s, 'x5', 'zzz');
    const rTipe = M.setRecipe(s, 'x1', 'ag');
    return r.ok === true && s.biz[4].recipe === 'ag'
      && rBad.ok === false && rBad.reason === 'resep'
      && rTipe.ok === false && rTipe.reason === 'tipe';
  })());

/* ---------- M8. target stok & beli otomatis (target/autobuy) ---------- */

check('M8a target resto ±50 clamp 50..3000 (game.js 672): 290→340; 40−50→50; 2.990+50→3.000',
  (() => {
    const s = clone();
    const r = M.shiftTarget(s, 'x1', 50);
    const t1 = s.biz[0].target;
    s.biz[0].target = 40; M.shiftTarget(s, 'x1', -50);
    const t2 = s.biz[0].target;
    s.biz[0].target = 2990; M.shiftTarget(s, 'x1', 50);
    const t3 = s.biz[0].target;
    return r.ok === true && t1 === 340 && t2 === 50 && t3 === 3000;
  })());

check('M8b beli otomatis toggle murni true→false (autobuy game.js 673)',
  (() => {
    const s = clone();
    const r = M.toggleAutoBuy(s, 'x1');
    return r.ok === true && s.biz[0].auto === false && s.cash === CASH0;
  })());

/* ---------- M9. buyPorsi (buyporsi game.js 674) ---------- */

const s9 = clone();
const r9 = M.buyPorsi(s9, 'x1');
check('M9a beli 200 porsi resto: 2.102.200 exp Bahan Baku + slot bisnis, stok 110→310, tanpa energi',
  r9.ok === true
  && Math.abs(s9.cash - (CASH0 - 2102200)) < 1e-6
  && s9.energy === ENERGY0
  && s9.today.exp === 2102200 && s9.today.ecat['Bahan Baku'] === 2102200
  && s9.today.biz['x1'].cost === 2102200
  && s9.biz[0].stock === 310,
  'kas=' + Math.round(s9.cash) + ' stok=' + s9.biz[0].stock);

check('M9b buyPorsi guard: kas kurang → "dana" tanpa mutasi; non-resto → "tipe"',
  (() => {
    const s = clone(); s.cash = 1e6;
    const before = JSON.stringify(s);
    const r = M.buyPorsi(s, 'x1');
    const r2 = M.buyPorsi(clone(), 'x2');
    return r.ok === false && r.reason === 'dana' && JSON.stringify(s) === before
      && r2.ok === false && r2.reason === 'tipe';
  })());

/* ---------- M10. urutan aksi: capex vs exp tetap terpisah ---------- */

check('M10 urutan nyata (upgrade→promo→porsi): capex 132 jt, exp 4.102.200, keduanya tidak tercampur',
  (() => {
    const s = clone();
    M.upgradeBiz(s, 'x1');
    M.promoBiz(s, 'x2');
    M.buyPorsi(s, 'x1');
    return s.today.capex === 132e6
      && s.today.exp === 4102200
      && s.today.ecat['Pemasaran'] === 2e6
      && s.today.ecat['Bahan Baku'] === 2102200
      && Math.abs(s.total.exp - (TOTALEXP0 + 4102200)) < 1e-6
      && s.biz[0].lvl === 5 && s.biz[1].promo === 24 && s.biz[0].stock === 310;
  })());

/* ---------- E. penjaga arsitektur ---------- */

const bundle = fs.readFileSync(path.join(__dirname, '..', 'build', 'ts-bundle.js'), 'utf8');
check('E1 modul fase 5 tidak bocor ke ts-bundle legacy',
  !/upgradeBiz|upgradeAsset|promoBiz|buyPorsi|togglePause|setRecipe|shiftTarget|toggleAutoBuy|porsiPrice|createBuildMode|loadSave|BUILDABLE|buildBiz/.test(bundle));

console.log(failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
process.exit(failed ? 1 : 0);
