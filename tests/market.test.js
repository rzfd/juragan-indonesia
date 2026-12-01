// Uji fase 7 subsistem penutup (#43): PASAR MANUAL MURNI
// (src/ts/market.ts) — bumbu/daging manual + cadangan gudang + pengalih
// produksi. Rumus disalin EXAK dari legacy (angka acuan dihitung dari
// nilai fixture + rumus game.js, bukan salinan modul):
// - bumbu  game.js 678 → 199 (manual: pay guard → exp 'Bahan Baku');
//   harga bumbu fixture = round(22000 × (tanpa fx bumbu) × (1−.08×rantai 1))
//   = 20240 → 50 kg = Rp 1.012.000;
// - buydaging 680: 100 × 30000 = Rp 3.000.000 exp 'Bahan Baku';
// - selldaging 679: q = min(100, floor(250)) = 100 kg × 30000 × .85
//   = Rp 2.550.000 inc 'Penjualan Pasar' → XP +255;
// - reserve 681: clamp(reserve+delta, 0, 5000);
// - set 682: kunci boolean toast/autoBumbu/sellSurplus.
// Plus penjaga arsitektur E1. Gagal validasi = banding JSON penuh
// (state tak tersentuh sama sekali).
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');

let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };

const b = esbuild.buildSync({
  entryPoints: [path.join(__dirname, '..', 'src', 'ts', 'market.ts')],
  bundle: true, format: 'iife', globalName: 'JMKT', target: 'es2020', write: false, charset: 'utf8', logLevel: 'silent',
});
if (b.errors.length) { console.error(b.errors); process.exit(1); }
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(b.outputFiles[0].text, ctx, { filename: 'market.ts' });
const M = ctx.JMKT;

const save = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(save));
const CASH0 = save.cash;                 // 658.351.012,919632
const BUMBU0 = save.inv.bumbu;           // 68,44 kg
const DAGING0 = save.inv.daging;         // 250 kg
const XP0 = save.xp;                     // 8.588,535622886768
const TOTALEXP0 = save.total.exp;        // 1.014.354.343,3092344
// Harga pasar fixture HARI 62 sudah ter-drift endDay (game.js 214) —
// bukan nilai awal newGame 30000/22000:
const BUMPU50 = 50 * Math.round(save.econ.bumbu * (1 - .08 * save.res.rantai));      // 50 × 22.781 = 1.139.050
const BUMPU150 = 150 * Math.round(save.econ.bumbu * (1 - .08 * save.res.rantai));    // 3.417.150
const DAGING100 = 100 * save.econ.daging;                                              // 2.742.088,81
const JUAL100 = 100 * save.econ.daging * .85;                                          // 2.330.775,49
const snap = s => JSON.stringify(s);
const noMut = (name, r, s0, s1, extra) =>
  check(name, !r.ok && snap(s0) === snap(s1), extra || ('reason "' + r.reason + '" · ' + r.msg));

/* ---------- MK1. konstanta legacy ---------- */
check('MK1 konstanta legacy: cadangan 0..5000 langkah 50 · kunci set = toast/autoBumbu/sellSurplus (game.js 573/438/681-682)',
  M.RESERVE_MIN === 0 && M.RESERVE_MAX === 5000 && M.RESERVE_STEP === 50
  && JSON.stringify(M.SET_KEYS) === JSON.stringify(['toast', 'autoBumbu', 'sellSurplus']));

/* ---------- MK2. beli bumbu manual (game.js 678 → 199) ---------- */
{
  const s = clone(), r = M.buyBumbuManual(s, 50);
  check('MK2 beli bumbu 50 kg manual: kas −Rp 1.139.050 (harga pasar hari 62 × diskon rantai) · bumbu 68,44→118,44 kg · exp "Bahan Baku" di buku hari ini + total · pesan harga eksak',
    r.ok && Math.abs(s.cash - (CASH0 - BUMPU50)) < 1e-6
    && Math.abs(s.inv.bumbu - (BUMBU0 + 50)) < 1e-9
    && Math.abs(s.today.ecat['Bahan Baku'] - BUMPU50) < 1e-6
    && Math.abs(s.total.exp - (TOTALEXP0 + BUMPU50)) < 1e-6,
    'kas ' + s.cash.toFixed(2) + ' · bumbu ' + s.inv.bumbu.toFixed(2) + ' kg · pesan "' + r.msg + '"');
}
{
  // kas dikurangi di KEDUA salinan supaya perbandingan no-mutasi adil
  const s0 = clone(); s0.cash = BUMPU150 - 1;
  const s1 = clone(); s1.cash = BUMPU150 - 1;
  noMut('MK2b dana kurang 1 rupiah → tolak TANPA mutasi (guard pay() legacy 678)', M.buyBumbuManual(s1, 150), s0, s1);
  const poor = clone(); poor.cash = 100;
  const r2 = M.buyBumbuManual(poor, 50);
  check('MK2c teks tolakan pay() legacy (rps bentuk pendek): "Kas tidak cukup, butuh Rp 1,1 jt."',
    !r2.ok && r2.reason === 'dana' && r2.msg === 'Kas tidak cukup, butuh Rp 1,1 jt.');
}
{
  const s = clone(), r = M.buyBumbuManual(s, 0);
  check('MK2d jumlah tidak valid ditolak jujur', !r.ok && r.reason === 'tidakada');
}

/* ---------- MK3. beli daging (game.js 680) ---------- */
{
  const s = clone(), r = M.buyDaging(s);
  check('MK3 beli daging 100 kg: kas −Rp 2.742.088,81 (harga pasar hari 62, bukan 30 rb awal) · daging 250→350 kg · exp "Bahan Baku" (BUKAN capex — capex tak tersentuh)',
    r.ok && Math.abs(s.cash - (CASH0 - DAGING100)) < 1e-6
    && s.inv.daging === DAGING0 + 100
    && Math.abs(s.today.exp - DAGING100) < 1e-6
    && s.today.capex === save.today.capex && s.total.capex === save.total.capex,
    'kas ' + s.cash.toFixed(2) + ' · daging ' + s.inv.daging + ' kg');
}
{
  const s0 = clone(); s0.cash = 100;
  const s1 = clone(); s1.cash = 100;
  noMut('MK3b dana kurang → tolak tanpa mutasi', M.buyDaging(s1), s0, s1);
}

/* ---------- MK4. jual daging (game.js 679) ---------- */
{
  const s = clone(), r = M.sellDaging(s);
  const q = Math.min(100, Math.floor(DAGING0));   // 100
  const ternak = s.biz.find(b => b.type === 'ternak');
  check('MK4 jual daging 100 kg: daging 250→150 · inc "Penjualan Pasar" Rp 2.330.775,49 ke buku hari ini + total + XP +233,08 · dicatat ke slot bisnis TERNAK',
    r.ok && s.inv.daging === DAGING0 - q
    && Math.abs(s.today.inc - JUAL100) < 1e-6
    && Math.abs(s.today.cat['Penjualan Pasar'] - JUAL100) < 1e-6
    && Math.abs(s.total.inc - (save.total.inc + JUAL100)) < 1e-6
    && Math.abs(s.xp - (XP0 + JUAL100 / 10000)) < 1e-9
    && Math.abs(s.today.biz[ternak.id].rev - JUAL100) < 1e-6,
    'daging ' + s.inv.daging + ' kg · pesan "' + r.msg + '"');
}
{
  const s0 = clone(); s0.inv.daging = 0;
  const s1 = clone(); s1.inv.daging = 0;
  const r = M.sellDaging(s1);
  check('MK4b stok kosong → teks tolakan legacy EKSAK "Stok daging kosong" tanpa mutasi',
    !r.ok && r.reason === 'kosong' && r.msg === 'Stok daging kosong' && snap(s0) === snap(s1));
}
{
  const s = clone(); s.inv.daging = 42.7;
  const r = M.sellDaging(s);
  check('MK4c pecahan dibulatkan ke bawah persis legacy (floor 42,7 → jual 42 kg, sisa 0,7 kg)',
    r.ok && s.inv.daging === 0.7000000000000028 && r.msg === 'Jual 42 kg daging.',
    'sisa ' + s.inv.daging.toFixed(2) + ' kg');
}

/* ---------- MK5. cadangan gudang (game.js 681) ---------- */
{
  const s = clone(), r = M.shiftReserve(s, 50);
  check('MK5 cadangan +50: reserve 250→300 (clamp 0..5000, gratis)',
    r.ok && s.set.reserve === 300);
  const s2 = clone(); s2.set.reserve = 5000;
  check('MK5b clamp atas: 5000+50 tetap 5000', M.shiftReserve(s2, 50).ok && s2.set.reserve === 5000);
  const s3 = clone(); s3.set.reserve = 0;
  check('MK5c clamp bawah: 0−50 tetap 0', M.shiftReserve(s3, -50).ok && s3.set.reserve === 0);
}

/* ---------- MK6. pengalih produksi (game.js 682) ---------- */
{
  const s = clone();
  const r1 = M.toggleSetting(s, 'autoBumbu'), r2 = M.toggleSetting(s, 'sellSurplus'), r3 = M.toggleSetting(s, 'toast');
  check('MK6 toggle legacy: autoBumbu true→false · sellSurplus true→false · toast true→false (paritas state; tombol toast tidak diekspos v3 — kelas #32/#36)',
    r1.ok && r2.ok && r3.ok && s.set.autoBumbu === false && s.set.sellSurplus === false && s.set.toast === false);
  const s0 = clone(), s1 = clone();
  noMut('MK6b kunci asing ditolak jujur tanpa mutasi', M.toggleSetting(s1, 'mute'), s0, s1);
}

/* ---------- E1: penjaga arsitektur ---------- */
{
  const bundle = fs.readFileSync(path.join(__dirname, '..', 'build', 'ts-bundle.js'), 'utf8');
  check('E1 market TIDAK ada di ts-bundle legacy (entry src/ts/index.ts tak mengimpornya)',
    !/buyBumbuManual|shiftReserve|toggleSetting/.test(bundle));
}

process.exit(failed ? 1 : 0);
