// Uji fase 4 (node, masuk rantai `npm test`) — tiga modul murni:
// 1) src/ts/hud.ts      : format/rumus tampilan disalin EKSAK dari legacy —
//                         angka diuji terhadap nilai legacy yang diverifikasi
//                         (bukan salinan rumus di test = tidak melingkar).
// 2) src/ts/missions.ts  : progres misi + worth() atas fixture.
// 3) src/app/clock.ts    : kadens jam dunia (1 jam/dtk pada 1x, jeda, rollover
//                         hari, dt terpecah ≡ dt besar, diskrit per jam).
// Plus penjaga arsitektur: modul baru TIDAK boleh bocor ke ts-bundle legacy.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');

let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };
const near = (a, b, tol = 0.01) => Math.abs(a - b) <= tol;

/* ---------- bundel in-memory (pola tests/world.test.js) ---------- */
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

const H = build('src/ts/hud.ts', 'JHUD');
const M = build('src/ts/missions.ts', 'JMISS');
const C = build('src/app/clock.ts', 'JCLOCK');
const save = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));

/* ---------- A. format & rumus tampilan (nilai legacy terverifikasi) ---------- */

check('A1 rp/fmt id-ID: ' + H.rp(save.cash),
  H.rp(save.cash) === 'Rp 658.351.013' && H.rp(-1234.5) === '-Rp 1.235');
check('A2 rps kompak: ' + H.rps(-40e6) + ' / ' + H.rps(1.234e9) + ' / ' + H.rps(1500000),
  H.rps(-40e6) === '-Rp 40,0 jt' && H.rps(-400e6) === '-Rp 400 jt'
  && H.rps(1.234e9) === 'Rp 1,23 M' && H.rps(1500000) === 'Rp 1,5 jt'
  && H.rps(1234) === 'Rp 1 rb' && H.rps(999) === 'Rp 999');
check('A3 need/maxE/clockStr: need(31)=' + H.need(31),
  H.need(31) === 26060 && H.maxE() === 120 && H.clockStr(0) === '00:00' && H.clockStr(23) === '23:00');
check('A4 partOfDay/tierOf', H.partOfDay(12) === 'Siang' && H.partOfDay(2) === 'Malam'
  && H.partOfDay(7) === 'Pagi' && H.partOfDay(16) === 'Sore' && H.tierOf(31) === 'Manajer Pemula');
// suhu hari 62 wseed 1864: jam 0 cerah 33°C, jam 12 hujan (window 10–13) → 22°C
check('A5 tempAt fixture (h0=' + H.tempAt(62, 0, 1864) + '°C, h12=' + H.tempAt(62, 12, 1864) + '°C)',
  H.tempAt(62, 0, 1864) === 33 && H.tempAt(62, 12, 1864) === 22
  && H.wxLabel(62, 0, 1864) === 'Cerah' && H.wxLabel(62, 12, 1864) === 'Hujan');
check('A6 rumus bisnis: upCost x1=' + H.rps(H.upCost(save.biz[0])) + ', opex=' + H.opexPerDay(save.biz[0]).toFixed(0),
  H.upCost(save.biz[0]) === 132000000 && near(H.opexPerDay(save.biz[0]), 1016021.09, 0.01)
  && H.openCost('resto', 'sukamaju') === 66000000 && H.bizName(save.biz[0]) === 'Resto Ayam Sukamaju');
check('A7 gudang: cap=' + H.gudangCap(save) + ' kg, terpakai=' + H.gudangUsed(save).toFixed(2) + ' kg',
  H.gudangCap(save) === 24000 && near(H.gudangUsed(save), 383.69, 0.01));

/* ---------- B. notifikasi (versi murni alerts() legacy) ---------- */

const alerts = H.alertsOf(save, 0, M.claimableOf(save));
const texts = alerts.map(a => a.text);
check('B1 jumlah & teks peringatan fixture (' + alerts.length + ')',
  alerts.length === 4
  && texts.includes('4 kendaraan perlu perawatan.')
  && texts.includes('8 karyawan kelelahan, efisiensi turun.')
  && texts.includes('3 hadiah misi siap diklaim.')
  && texts.includes('Lab riset menganggur. Mulai riset baru.'));
check('B2 rail tujuan notifikasi (supply→logistik v3)',
  alerts.map(a => a.rail).join(',') === 'logistik,sdm,misi,riset');
check('B3 ringkasan harian: hari ini 0 (hari baru), kemarin hari 61 berjalan',
  H.dailySummary(save).today.inc === 0
  && H.dailySummary(save).yesterday.day === 61 && H.dailySummary(save).yesterday.inc > 0);

/* ---------- C. misi + kekayaan (salinan EXAK game.js 243-270, 96-98) ---------- */

check('C1 claimableOf fixture = ' + M.claimableOf(save),
  M.claimableOf(save) === 3);
check('C2 selesai-belum: m8/a1/a2 done, m1/m6 belum',
  M.isDone(save, M.MAIN.find(m => m.id === 'm8')) === true
  && M.isDone(save, M.ACH.find(m => m.id === 'a1')) === true
  && M.isDone(save, M.ACH.find(m => m.id === 'a2')) === true
  && M.isDone(save, M.MAIN.find(m => m.id === 'm1')) === false
  && M.isDone(save, M.MAIN.find(m => m.id === 'm6')) === false);
check('C3 progres m2 (reputasi max 86/90) & a4 (10/15 level riset)',
  near(M.missionProgress(save, M.MAIN.find(m => m.id === 'm2')).cur, 86, 0.001)
  && M.missionProgress(save, M.ACH.find(m => m.id === 'a4')).cur === 10);
const invValueManual = save.inv.daging * 25000 + save.inv.bumbu * 20000 + save.inv.ag * 3000;
check('C4 invValue ≈ ' + Math.round(invValueManual) + ' (bumbu fixture 68,44 kg, float)',
  M.invValue(save) === invValueManual && near(invValueManual, 8923800, 1e-3));
check('C5 worth = kas + aset − utang (' + H.rps(M.worth(save)) + ')',
  near(M.worth(save), save.cash + M.assetValue(save) - save.debt, 0.001)
  && near(M.worth(save), 1679680436.96, 0.01));

/* ---------- D. jam dunia (kadens legacy 1 jam/detik @1x) ---------- */

const clk = C.createClock(62, 0, 1);
check('D1 kadens 1x: tick(1) = satu jam penuh',
  clk.tick(1) === 'hour' && clk.hour === 1 && clk.day === 62);
check('D2 dt terpecah ≡ dt besar: 2×0.5 = satu jam',
  clk.tick(0.5) === null && clk.tick(0.5) === 'hour' && clk.hour === 2);
const roll = C.createClock(62, 23, 1);
check('D3 rollover hari: jam 23 + 1 jam → hari 63 jam 0',
  roll.tick(1) === 'day' && roll.day === 63 && roll.hour === 0);
const fast = C.createClock(62, 0, 4);
check('D4 4x: satu detik nyata = 4 jam game',
  fast.tick(1) === 'hour' && fast.hour === 4);
const paused = C.createClock(62, 10, 2);
paused.setSpeed(0);
check('D5 jeda (setSpeed 0): jam & simulasi diam',
  paused.paused === true && paused.tick(2.5) === null && paused.hour === 10);
paused.setSpeed(2);
check('D6 jalankan kembali 2x setelah jeda',
  !paused.paused && paused.tick(0.5) === 'hour' && paused.hour === 11);
const disc = C.createClock(62, 12, 1);
disc.setHour(12);
check('D7 jam diskrit: tick(0.999) belum maju, sisa akumulator diingat',
  disc.tick(0.999) === null && disc.hour === 12 && disc.tick(0.001) === 'hour' && disc.hour === 13);

/* ---------- E. penjaga arsitektur ---------- */

const bundle = fs.readFileSync(path.join(__dirname, '..', 'build', 'ts-bundle.js'), 'utf8');
check('E1 modul fase 4 tidak bocor ke ts-bundle legacy',
  !/alertsOf|claimableOf|missionProgress|createClock|sectionBangun/.test(bundle));

console.log(failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
process.exit(failed ? 1 : 0);
