// Uji fase 5 sapu sisa alur interaksi panel (node, masuk rantai `npm test`)
// — aksi TINGKAT PERUSAHAAN MURNI (src/ts/company.ts): rekrut kandidat,
// pelatihan, naik level karyawan, berhentikan, mulai/percepat riset,
// klaim misi, pinjaman/cicil. Rumus disalin EXAK dari legacy:
// - hire game.js 687 · train 688 · lvlstaff 689 · fire 690 (vSdm 461-468)
// - resCost 494 · resLocked 495 · dores 697 · rushres 698 (vRiset 496-504)
// - claim 701 (vMisi 538-543, definisi misi src/ts/missions.ts)
// - loan 691 · repay 692 (vKeuangan ftab pinj 480)
// Angka acuan dihitung dari nilai legacy yang sudah diverifikasi, bukan
// salinan rumus di test:
// - fixture: staff 12/16 (ops Lv 2 → maxStaff 10+6), 5 kandidat, Pak Udin
//   gaji 110 rb → rekrut 330 rb; Pak Bowo Lv 5 (Koki, gaji 155 rb, di
//   resto x1) → pelatihan 2,5 jt +8 energi, naik level 10 jt (avg 90 ≥ 75);
// - pelatihan deterministik atas seed fixture 681695045: dua pick LCG
//   sama-sama jatuh di 'spd' +3/+2 → [85,95,90] → [90,95,90], seed jadi
//   688937876 (dihitung LCG v2.js 3, bukan dari modul);
// - resCost auto Lv 2 = 13 jt / 12 jam / 750 poin (round(2,5×3^1,5)=130);
// - riset fr terkunci jujur: 'Butuh Manajemen Operasional Lv 3' (ops 2<3);
// - misi fixture siap klaim: m8 (Lv 31≥30, +200 permata +20 jt), a1
//   (40.149 pelanggan, +150), a2 (kekayaan 1,68 M, +200) — claimable 3
//   konsisten tests/hud.test.js;
// - pinjaman fixture: utang 40 jt, plafon = 0,5×nilai aset − utang.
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

const C = build('src/ts/company.ts', 'JCORP');
// misi (untuk C18d): bundel kedua dari src/ts/missions.ts — sumber
// definisi m9 yang sama dengan panel Misi.
const MS = build('src/ts/missions.ts', 'JMIS');
const save = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(save));
const CASH0 = save.cash;             // 658.351.012,919632
const ENERGY0 = save.energy;        // 120
const GEMS0 = save.gems;             // 3625
const RP0 = save.rp;                 // 7200
const DEBT0 = save.debt;             // 40 jt
const TOTALEXP0 = save.total.exp;   // 1.014.354.343,3092344
const XP0 = save.xp;                 // 8.588,535622886768
const SEED0 = save.seed;             // 681695045
const NEWS0 = save.news.length;      // 29
const x7 = () => save.staff.find(s => s.id === 'x7');   // Pak Bowo, Koki Lv 5, di x1

/* ---------- C1. konstanta & biaya (legacy) ---------- */

check('C1 konstanta legacy: rekrut 3× gaji · pelatihan 8 energi · pesangon 5× · level maks 10 · riset 15 energi · percepat 4 permata/jam · pinjam 10/25/50 jt · cicil 10/25 jt',
  C.HIRE_PAY_UPFRONT === 3 && C.TRAIN_ENERGY === 8 && C.FIRE_SEVERANCE_DAYS === 5
  && C.MAX_STAFF_LV === 10 && C.RESEARCH_ENERGY === 15 && C.RUSH_GEMS_PER_HOUR === 4
  && JSON.stringify(C.LOAN_STEPS) === JSON.stringify([10e6, 25e6, 50e6])
  && JSON.stringify(C.REPAY_STEPS) === JSON.stringify([10e6, 25e6]));

check('C1b maxStaff fixture = 16 (10 + 3×ops Lv 2, game.js 64) · trainCost Pak Bowo 2,5 jt · lvlUpCost 10 jt · syarat avg 75 (55+5×4)',
  C.maxStaff(save) === 16 && save.staff.length === 12
  && C.trainCost(x7()) === 2.5e6 && C.lvlUpCost(x7()) === 10e6 && C.lvlUpAvgNeed(x7()) === 75);

check('C1c resCost eksak legacy (game.js 494): auto/ops/eff/mkt Lv 2 → 13 jt/12 jam/750 poin · menu/rantai Lv 1 → 7,1 jt/8 jam/500 · fr Lv 0 → 2,5 jt/4 jam/250',
  JSON.stringify(C.resCost(save, 'auto')) === JSON.stringify({ m: 13e6, h: 12, p: 750 })
  && JSON.stringify(C.resCost(save, 'menu')) === JSON.stringify({ m: 7.1e6, h: 8, p: 500 })
  && JSON.stringify(C.resCost(save, 'fr')) === JSON.stringify({ m: 2.5e6, h: 4, p: 250 }));

check('C1d resLocked teks eksak legacy (game.js 495): fr → "Butuh Manajemen Operasional Lv 3" (ops 2<3); ops/auto/eff/rantai/mkt/menu terbuka ""',
  C.resLocked(save, 'fr') === 'Butuh Manajemen Operasional Lv 3'
  && ['ops', 'auto', 'eff', 'rantai', 'mkt', 'menu'].every(k => C.resLocked(save, k) === ''));

/* ---------- C2/C3. hire (game.js 687) ---------- */

const s2 = clone();
const r2 = C.hireStaff(s2, 'x261');
check('C2a rekrut Pak Udin (gaji 110 rb): 330 rb tercatat PENGELUARAN Gaji (exp/ecat/total) TANPA energi, kandidat 5→4, staff 12→13',
  r2.ok === true
  && Math.abs(s2.cash - (CASH0 - 330000)) < 1e-6
  && s2.energy === ENERGY0
  && s2.today.exp === 330000 && s2.today.ecat['Gaji'] === 330000
  && Math.abs(s2.total.exp - (TOTALEXP0 + 330000)) < 1e-6
  && s2.today.capex === 0                                  // rekrut BUKAN capex
  && s2.cands.length === 4 && s2.staff.length === 13,
  'kas=' + Math.round(s2.cash) + ' staff=' + s2.staff.length);

check('C2b kandidat masuk staff dengan statistik utuh (id/nama/peran/gaji tak berubah) + teks toast legacy',
  (() => {
    const nd = s2.staff.find(s => s.id === 'x261');
    return r2.msg === 'Pak Udin bergabung! Tugaskan ke bisnis.'
      && nd && nd.name === 'Pak Udin' && nd.role === 'Pelayan' && nd.lvl === 3
      && nd.sal === 110000 && nd.spd === 76 && nd.qual === 77 && nd.svc === 66 && nd.biz === null;
  })());

check('C3 guard hire: slot penuh (staff=16) → "penuh" teks legacy · kas kurang → "dana" · id asing → "tidakada" — semua tanpa mutasi',
  (() => {
    const sP = clone(); sP.staff = Array.from({ length: 16 }, (_, i) => ({ ...sP.staff[i % 12], id: 'z' + i }));
    const beforeP = JSON.stringify(sP);
    const rP = C.hireStaff(sP, 'x261');
    const sD = clone(); sD.cash = 100000;
    const beforeD = JSON.stringify(sD);
    const rD = C.hireStaff(sD, 'x261');
    const rX = C.hireStaff(clone(), 'zzz');
    return rP.ok === false && rP.reason === 'penuh'
      && rP.msg === 'Slot karyawan penuh. Riset Manajemen Operasional untuk menambah.'
      && JSON.stringify(sP) === beforeP
      && rD.ok === false && rD.reason === 'dana' && JSON.stringify(sD) === beforeD
      && rX.ok === false && rX.reason === 'tidakada';
  })());

/* ---------- C4/C5. train (game.js 688) ---------- */

const s4 = clone();
const r4 = C.trainStaff(s4, 'x7');
check('C4a pelatihan Pak Bowo: 2,5 jt PENGELUARAN Pelatihan ke slot bisnis x1 (dia ditugaskan di sana), energi −8, today.train 1 (umpan misi d2)',
  r4.ok === true
  && Math.abs(s4.cash - (CASH0 - 2.5e6)) < 1e-6
  && s4.energy === ENERGY0 - 8
  && s4.today.exp === 2.5e6 && s4.today.ecat['Pelatihan'] === 2.5e6
  && s4.today.biz['x1'].cost === 2.5e6                     // slot bs dibuat saat dipakai
  && Math.abs(s4.total.exp - (TOTALEXP0 + 2.5e6)) < 1e-6
  && s4.today.train === 1,
  'exp=' + s4.today.exp + ' energi=' + s4.energy);

check('C4b pelatihan deterministik atas seed fixture: dua pick LCG jatuh di spd +3/+2 → [85,95,90]→[90,95,90], seed 681695045→688937876',
  s4.staff[0].spd === 90 && s4.staff[0].qual === 95 && s4.staff[0].svc === 90
  && s4.seed === 688937876
  && r4.msg === 'Pak Bowo selesai pelatihan.',
  'stats=' + [s4.staff[0].spd, s4.staff[0].qual, s4.staff[0].svc].join('/') + ' seed=' + s4.seed);

check('C4c pelatihan karyawan TIDAK ditugaskan: biaya tetap tercatat tanpa slot bisnis (bizById(null) legacy)',
  (() => {
    const s = clone(); s.staff[0].biz = null;
    C.trainStaff(s, 'x7');
    return s.today.biz['x1'] === undefined && s.today.exp === 2.5e6;
  })());

check('C5 guard train (urutan legacy useE sebelum pay): energi kurang → "energi" · kas kurang → "dana" — tanpa mutasi TERMASUK seed RNG',
  (() => {
    const sE = clone(); sE.energy = 5;
    const beforeE = JSON.stringify(sE);
    const rE = C.trainStaff(sE, 'x7');
    const sD = clone(); sD.cash = 1e6;
    const beforeD = JSON.stringify(sD);
    const rD = C.trainStaff(sD, 'x7');
    const rX = C.trainStaff(clone(), 'zzz');
    return rE.ok === false && rE.reason === 'energi' && JSON.stringify(sE) === beforeE
      && rD.ok === false && rD.reason === 'dana' && JSON.stringify(sD) === beforeD
      && rX.ok === false && rX.reason === 'tidakada';
  })());

/* ---------- C6/C7. lvlstaff (game.js 689) ---------- */

const s6 = clone();
const r6 = C.levelStaff(s6, 'x7');
check('C6a naik level Pak Bowo (avg 90 ≥ 75): 10 jt PENGELUARAN Pelatihan ke slot x1, TANPA energi persis legacy, Lv 5→6',
  r6.ok === true
  && Math.abs(s6.cash - (CASH0 - 10e6)) < 1e-6
  && s6.energy === ENERGY0
  && s6.today.exp === 10e6 && s6.today.ecat['Pelatihan'] === 10e6
  && s6.today.biz['x1'].cost === 10e6
  && s6.staff[0].lvl === 6,
  'kas=' + Math.round(s6.cash));

check('C6b +2 tiap kemampuan (cap 100) + gaji ×1,12 bulat 5 rb: [87,97,92], 155 rb → 175 rb, teks toast legacy',
  s6.staff[0].spd === 87 && s6.staff[0].qual === 97 && s6.staff[0].svc === 92
  && s6.staff[0].sal === 175000
  && r6.msg === 'Pak Bowo naik ke Lv 6.',
  'sal=' + s6.staff[0].sal);

check('C7 guard lvlstaff: rata kurang → "rata" teks legacy eksak · Lv 10 → "maks" (padanan tombol nonaktif) · kas kurang → "dana" — tanpa mutasi',
  (() => {
    const sR = clone(); sR.staff[0].spd = 40; sR.staff[0].qual = 40; sR.staff[0].svc = 40;
    const beforeR = JSON.stringify(sR);
    const rR = C.levelStaff(sR, 'x7');
    const sM = clone(); sM.staff[0].lvl = 10;
    const beforeM = JSON.stringify(sM);
    const rM = C.levelStaff(sM, 'x7');
    const sD = clone(); sD.cash = 1e6;
    const beforeD = JSON.stringify(sD);
    const rD = C.levelStaff(sD, 'x7');
    return rR.ok === false && rR.reason === 'rata'
      && rR.msg === 'Kemampuan rata-rata 40, butuh 75. Latih dulu.'
      && JSON.stringify(sR) === beforeR
      && rM.ok === false && rM.reason === 'maks' && JSON.stringify(sM) === beforeM
      && rD.ok === false && rD.reason === 'dana' && JSON.stringify(sD) === beforeD;
  })());

/* ---------- C8. fire (game.js 690) ---------- */

const s8 = clone();
const r8 = C.fireStaff(s8, 'x7');
check('C8a berhentikan Pak Bowo: pesangon 775 rb (5×155 rb) PENGELUARAN Gaji TANPA guard dana, staff 12→11, tanpa energi',
  r8.ok === true
  && Math.abs(s8.cash - (CASH0 - 775000)) < 1e-6
  && s8.energy === ENERGY0
  && s8.today.exp === 775000 && s8.today.ecat['Gaji'] === 775000
  && s8.staff.length === 11 && !s8.staff.some(s => s.id === 'x7')
  && r8.msg === 'Pesangon Rp 775.000 dibayar sekarang.',
  'kas=' + Math.round(s8.cash) + ' staff=' + s8.staff.length);

check('C8b legacy memang TANPA guard dana: kas 100 rb → boleh minus (−575 rb) dengan buku tetap jujur',
  (() => {
    const s = clone(); s.cash = 100000;
    const r = C.fireStaff(s, 'x7');
    return r.ok === true && Math.abs(s.cash - (100000 - 775000)) < 1e-6
      && s.today.exp === 775000 && s.staff.length === 11;
  })());

/* ---------- C9/C10. dores (game.js 697) ---------- */

const s9 = clone();
const r9 = C.startResearch(s9, 'auto');
check('C9a mulai riset Otomatisasi (Lv 2): 13 jt PENGELUARAN Riset (BUKAN capex), 750 poin dibayar (7200→6450), 15 energi, lab 12 jam',
  r9.ok === true
  && Math.abs(s9.cash - (CASH0 - 13e6)) < 1e-6
  && s9.energy === ENERGY0 - 15
  && s9.rp === RP0 - 750
  && s9.today.exp === 13e6 && s9.today.ecat['Riset'] === 13e6 && s9.today.capex === 0
  && JSON.stringify(s9.active) === JSON.stringify({ id: 'auto', left: 12, tot: 12 })
  && r9.msg === 'Riset Otomatisasi Operasional dimulai, selesai dalam 12 jam.',
  'rp=' + s9.rp + ' active=' + JSON.stringify(s9.active));

check('C9b riset mencatat berita? TIDAK — dores legacy hanya toast (news tak tersentuh), berita muncul saat finishRes',
  s9.news.length === NEWS0);

check('C10 guard dores berlapis: terkunci "fr" (teks eksak) → aktif (lab sibuk) → maks → poin (teks eksak) → energi → dana — tanpa mutasi',
  (() => {
    const before = JSON.stringify(s9);
    const rA = C.startResearch(s9, 'ops');                 // lab masih sibuk
    const sK = clone(); const rK = C.startResearch(sK, 'fr');
    const sM = clone(); sM.res.auto = 5; const rM = C.startResearch(sM, 'auto');
    const sP = clone(); sP.rp = 100; const beforeP = JSON.stringify(sP);
    const rP = C.startResearch(sP, 'auto');
    const sE = clone(); sE.energy = 5; const rE = C.startResearch(sE, 'auto');
    const sD = clone(); sD.cash = 1e6; const rD = C.startResearch(sD, 'auto');
    const rX = C.startResearch(clone(), 'zzz');
    return rA.ok === false && rA.reason === 'aktif' && rA.msg === 'Lab sedang dipakai Otomatisasi Operasional.'
      && JSON.stringify(s9) === before
      && rK.ok === false && rK.reason === 'terkunci' && rK.msg === 'Butuh Manajemen Operasional Lv 3.'
      && rM.ok === false && rM.reason === 'maks'
      && rP.ok === false && rP.reason === 'poin' && rP.msg === 'Poin riset kurang (100/750).'
      && JSON.stringify(sP) === beforeP
      && rE.ok === false && rE.reason === 'energi'
      && rD.ok === false && rD.reason === 'dana'
      && rX.ok === false && rX.reason === 'tidakada';
  })());

/* ---------- C11. rushres (game.js 698 + finishRes 200) ---------- */

const s11 = clone();
C.startResearch(s11, 'auto');
const r11 = C.rushResearch(s11);
check('C11a percepat riset: 48 permata (ceil 12×4) → res.auto 2→3, lab legang, berita good di kepala',
  r11.ok === true
  && s11.gems === GEMS0 - 48
  && s11.res.auto === 3 && s11.active === null
  && s11.news.length === NEWS0 + 1
  && s11.news[0].t === 'Riset Otomatisasi Operasional naik ke Lv 3.' && s11.news[0].k === 'good'
  && r11.msg === 'Riset Otomatisasi Operasional naik ke Lv 3.',
  'gems=' + s11.gems + ' news0="' + s11.news[0].t + '"');

check('C11b guard percepat: permata kurang → "permata" teks legacy tanpa mutasi · tanpa riset berjalan → "tidakada" jujur (aksi legacy melempar)',
  (() => {
    const s = clone(); C.startResearch(s, 'auto'); s.gems = 10;
    const before = JSON.stringify(s);
    const r = C.rushResearch(s);
    const rN = C.rushResearch(clone());
    return r.ok === false && r.reason === 'permata' && r.msg === 'Permata kurang.'
      && JSON.stringify(s) === before
      && rN.ok === false && rN.reason === 'tidakada';
  })());

/* ---------- C12. claim (game.js 701) ---------- */

const s12 = clone();
const rc1 = C.claimMission(s12, 'm8');
check('C12a klaim m8 (Capai Level 30): +200 permata DAN +20 jt LANGSUNG ke kas tanpa inc() — buku harian pendapatan TAK tersentuh, claimed permanen',
  rc1.ok === true
  && s12.gems === GEMS0 + 200
  && Math.abs(s12.cash - (CASH0 + 20e6)) < 1e-6
  && s12.today.inc === 0 && s12.today.exp === 0
  && s12.claimed['m8'] === 1
  && rc1.msg === 'Hadiah diklaim: 200 permata dan Rp 20,0 jt.',
  'kas=' + Math.round(s12.cash) + ' todayInc=' + s12.today.inc);

check('C12b addXp(200×10) legacy: XP 8.588,53→10.588,53 (belum level-up — need Lv 31 = 26.060), level tetap 31',
  Math.abs(s12.xp - (XP0 + 2000)) < 1e-6 && s12.lvl === 31);

const rc2 = C.claimMission(s12, 'a1');
const rc3 = C.claimMission(s12, 'a2');
check('C12c klaim a1 (+150) lalu a2 (+200) beruntun: permata 3625→3975→4175, tanpa bonus kas (c=0), XP total 14.088,53',
  rc2.ok === true && rc2.msg === 'Hadiah diklaim: 150 permata.'
  && rc3.ok === true && rc3.msg === 'Hadiah diklaim: 200 permata.'
  && s12.gems === GEMS0 + 550
  && Math.abs(s12.xp - (XP0 + 5500)) < 1e-6
  && Math.abs(s12.cash - (CASH0 + 20e6)) < 1e-6);

check('C12d guard claim: sudah diklaim → "sudah" · belum selesai (m1) → "belum" · id asing → "tidakada" — padanan pill Diklaim/tombol nonaktif legacy',
  (() => {
    const before = JSON.stringify(s12);
    const rS = C.claimMission(s12, 'm8');
    const rB = C.claimMission(s12, 'm1');
    const rX = C.claimMission(s12, 'zzz');
    return rS.ok === false && rS.reason === 'sudah'
      && rB.ok === false && rB.reason === 'belum'
      && rX.ok === false && rX.reason === 'tidakada'
      && JSON.stringify(s12) === before;
  })());

check('C12e claim level-up: XP disetel ke need−100 → klaim a1 naik level (+25 permata + energi penuh + berita good di kepala)',
  (() => {
    const s = clone();
    s.xp = Math.round(300 * Math.pow(s.lvl, 1.3) / 10) * 10 - 100;   // need(31)−100
    const r = C.claimMission(s, 'a1');                               // +1500 xp → level-up
    return r.ok === true && s.lvl === 32
      && s.gems === GEMS0 + 150 + 25
      && s.energy === 120
      && s.news[0].t === 'Naik level! Sekarang Lv 32 (+25 permata)' && s.news[0].k === 'good';
  })());

check('C12f misi harian dicatat di buku HARI INI (reset endDay), bukan claimed permanen: d5 (servis 1) → today.claimed.d5',
  (() => {
    const s = clone(); s.today.serv = 1;
    const r = C.claimMission(s, 'd5');
    return r.ok === true && s.today.claimed['d5'] === 1 && s.claimed['d5'] === undefined
      && s.gems === GEMS0 + 10 && r.msg === 'Hadiah diklaim: 10 permata.';
  })());

/* ---------- C13. pinjaman (game.js 691-692, 480) ---------- */

const s13 = clone();
const rl = C.takeLoan(s13, 10e6);
check('C13a pinjam 10 jt: utang 40→50 jt, kas +10 jt LANGSUNG tanpa inc() (buku harian tak tersentuh), teks toast legacy',
  rl.ok === true
  && s13.debt === DEBT0 + 10e6
  && Math.abs(s13.cash - (CASH0 + 10e6)) < 1e-6
  && s13.today.inc === 0 && s13.today.exp === 0 && s13.today.capex === 0
  && rl.msg === 'Pinjaman Rp 10,0 jt cair.',
  'utang=' + s13.debt);

check('C13b guard plafon (padanan tombol nonaktif vKeuangan 480): 600 jt > plafon 490,66 jt → "plafon" tanpa mutasi',
  (() => {
    const s = clone();
    const before = JSON.stringify(s);
    const r = C.takeLoan(s, 600e6);
    return r.ok === false && r.reason === 'plafon'
      && /^Melebihi plafon tersisa Rp 49[01] jt\.$/.test(r.msg)
      && JSON.stringify(s) === before;
  })());

const rp1 = C.repayLoan(s13, 25e6);
check('C13c cicil 25 jt: dibayar LANGSUNG tanpa exp() — buku pengeluaran TAK tersentuh, utang 50→25 jt',
  rp1.ok === true
  && Math.abs(s13.cash - (CASH0 + 10e6 - 25e6)) < 1e-6
  && s13.debt === 25e6
  && s13.today.exp === 0 && s13.today.ecat['Gaji'] === undefined
  && rp1.msg === 'Pinjaman dibayar Rp 25,0 jt.',
  'utang=' + s13.debt);

const rp2 = C.repayLoan(s13, 'all');
check('C13d lunasi semua: utang 25 jt → 0, kas turun tepat sisa utang; nominal sebagian dipatok min(v, debt) persis legacy (cicil 60 jt atas utang 50 jt → dibayar 50 jt)',
  rp2.ok === true
  && s13.debt === 0
  && Math.abs(s13.cash - (CASH0 + 10e6 - 25e6 - 25e6)) < 1e-6
  && (() => { const s = clone(); C.takeLoan(s, 10e6); C.repayLoan(s, 60e6); return s.debt === 0 && Math.abs(s.cash - (CASH0 + 10e6 - 50e6)) < 1e-6; })(),
  'utang=' + s13.debt);

check('C13e guard repay: utang 0 → "kosong" (padanan tombol nonaktif) · kas kurang → "dana" — tanpa mutasi',
  (() => {
    const s = clone(); s.debt = 0;
    const rK = C.repayLoan(s, 'all');
    const before = JSON.stringify(s);
    const sD = clone(); sD.cash = 1000;
    const beforeD = JSON.stringify(sD);
    const rD = C.repayLoan(sD, 10e6);
    return rK.ok === false && rK.reason === 'kosong' && JSON.stringify(s) === before
      && rD.ok === false && rD.reason === 'dana' && JSON.stringify(sD) === beforeD;
  })());

/* ---------- C14. urutan nyata: semuanya PENGELUARAN, tanpa capex ---------- */

check('C14 urutan nyata rekrut→latih→naik level→berhentikan→riset: exp 26.705.000 dalam kategori terpisah (Gaji 1.205.000 — pesangon ikut gaji baru 175 rb — · Pelatihan 12.500.000 · Riset 13.000.000), capex 0',
  (() => {
    const s = clone();
    C.hireStaff(s, 'x261');
    C.trainStaff(s, 'x7');
    C.levelStaff(s, 'x7');
    C.fireStaff(s, 'x7');
    C.startResearch(s, 'auto');
    return s.today.exp === 26705000
      && s.today.ecat['Gaji'] === 1105000 + 100000   // 330 rb rekrut + 875 rb pesangon (5×175 rb)
      && s.today.ecat['Pelatihan'] === 12.5e6
      && s.today.ecat['Riset'] === 13e6
      && s.today.capex === 0
      && Math.abs(s.total.exp - (TOTALEXP0 + 26705000)) < 1e-6
      && s.staff.length === 12 && s.cands.length === 4
      && !s.staff.some(x => x.id === 'x7');
  })());

/* ---------- C15. ganti nama perusahaan (rename game.js 707 — fase 6 subsistem 3) ---------- */

check('C15a rename sukses: trim + slice(0,28) persis legacy (input 41 karakter spasi-kiri → 28 terpotong), S.name diganti TANPA biaya/energi/berita, teks padanan toast legacy',
  (() => {
    const s = clone();
    const r = C.renameCompany(s, '   ' + 'N'.repeat(41));
    return r.ok === true && r.msg === 'Nama disimpan.'
      && s.name === 'N'.repeat(28)
      && s.cash === CASH0 && s.energy === ENERGY0 && s.news.length === NEWS0
      && s.today.exp === 0 && s.today.capex === 0;
  })());

check('C15b guard kosong (legacy diam bila trim kosong → v3 tolak jujur TANPA mutasi): reason "kosong" + banding JSON penuh',
  (() => {
    const s = clone();
    const before = JSON.stringify(s);
    const r = C.renameCompany(s, '    ');
    return r.ok === false && r.reason === 'kosong' && r.msg === 'Nama tidak boleh kosong.'
      && JSON.stringify(s) === before;
  })());

check('C15c konstanta batas legacy: NAME_MAX = 28 (markup vSet game.js 567 maxlength + slice aksinya 707)',
  C.NAME_MAX === 28);

/* ---------- C16. fase 7 #43 — toko permata (game.js 704-706) ---------- */

check('C16 konstanta toko permata legacy: isi energi 60 permata · tukar 100 permata → Rp 10 jt (gemshop game.js 704)',
  C.REFILL_GEMS === 60 && C.GEM2CASH_GEMS === 100 && C.GEM2CASH_CASH === 10e6);

check('C16b refill: permata −60 · energi terisi penuh (120) · tanpa biaya lain; buku harian tak tersentuh',
  (() => {
    const s = clone(); s.energy = 40;
    const r = C.refillEnergy(s);
    return r.ok && s.gems === GEMS0 - 60 && s.energy === 120
      && s.cash === CASH0 && s.today.inc === 0 && s.today.exp === 0;
  })());

check('C16c refill guard permata kurang → tolak TANPA mutasi (padanan tombol nonaktif gemshop 704)',
  (() => {
    const s = clone(); s.gems = 59;
    const before = JSON.stringify(s);
    const r = C.refillEnergy(s);
    return !r.ok && r.reason === 'permata' && JSON.stringify(s) === before;
  })());

check('C16d gem2cash: permata −100 · `S.cash += 10 jt` LANGSUNG tanpa inc() — buku harian & XP tak tersentuh, persis legacy 706',
  (() => {
    const s = clone();
    const r = C.gemsToCash(s);
    return r.ok && s.gems === GEMS0 - 100
      && Math.abs(s.cash - (CASH0 + 10e6)) < 1e-6
      && s.today.inc === 0 && s.total.inc === save.total.inc && s.xp === XP0;
  })());

check('C16e gem2cash guard permata kurang → tolak tanpa mutasi',
  (() => {
    const s = clone(); s.gems = 99;
    const before = JSON.stringify(s);
    const r = C.gemsToCash(s);
    return !r.ok && r.reason === 'permata' && JSON.stringify(s) === before;
  })());

/* ---------- C17. fase 7 #43 — beli aset (buyasset game.js 694) ---------- */

check('C17 konstanta franchise legacy: biaya awal mitra 50 jt · base omzet 8 jt × daya beli / 3 · 5 slot per level riset (game.js 547/703)',
  C.FR_UPFRONT === 50e6 && C.FR_BASE_PER_BELI === 8e6 && C.FR_SLOTS_PER_LEVEL === 5 && C.franchiseSlots(save) === 0);

check('C17b hasAsset = hasM game.js 66: fixture punya gudang/kos/lahan, TIDAK punya goreng/inkubator/freezer',
  C.hasAsset(save, 'gudang') && C.hasAsset(save, 'kos') && C.hasAsset(save, 'lahan')
  && !C.hasAsset(save, 'goreng') && !C.hasAsset(save, 'inkubator') && !C.hasAsset(save, 'freezer'));

check('C17c buyAsset freezer 30 jt: pay+capex ATOMIK · lvl 0 (bukan kos/gudang) · tanpa occ/ha · aset ke-4 · inv = harga',
  (() => {
    const s = clone();
    const r = C.buyAsset(s, 'freezer', 'sukamaju');
    const x = s.assets[3];
    return r.ok && Math.abs(s.cash - (CASH0 - 30e6)) < 1e-6
      && s.today.capex === 30e6 && s.total.capex === save.total.capex + 30e6
      && x.type === 'freezer' && x.lvl === 0 && x.city === 'sukamaju' && x.inv === 30e6
      && x.occ === undefined && x.ha === undefined
      && r.msg === 'Freezer Industri dibeli.';
  })());

check('C17d buyAsset kos: lvl 1 + occ 0 (game.js 694 quirk lvl kos/gudang=1, lainnya 0)',
  (() => {
    const s = clone();
    const r = C.buyAsset(s, 'kos', 'sukamaju');
    const x = s.assets[3];
    return r.ok && x.type === 'kos' && x.lvl === 1 && x.occ === 0 && Math.abs(x.inv - 90e6) < 1e-6;
  })());

check('C17e buyAsset lahan: ha 2 (game.js 694) · lvl 0 (buyasset memang menyetel lvl — beda newGame yang tidak)',
  (() => {
    const s = clone();
    const r = C.buyAsset(s, 'lahan', 'cirebon');
    const x = s.assets[3];
    return r.ok && x.ha === 2 && x.lvl === 0 && x.city === 'cirebon';
  })());

check('C17f guard satu-untuk-semua (a.one + hasM 66): goreng yang sudah dipasang → tolak "sudah" TANPA mutasi (padanan tombol "Dimiliki" assetshop 693)',
  (() => {
    const s = clone(); s.assets.push({ id: 'xz', type: 'goreng', lvl: 0, city: 'sukamaju', inv: 45e6 });
    const before = JSON.stringify(s);
    const r = C.buyAsset(s, 'goreng', 'sukamaju');
    return !r.ok && r.reason === 'sudah' && r.msg === 'Mesin Penggorengan Otomatis sudah dimiliki.'
      && JSON.stringify(s) === before;
  })());

check('C17g guard tipe tak dikenal + dana kurang → tolak tanpa mutasi',
  (() => {
    const s = clone();
    const before = JSON.stringify(s);
    const rT = C.buyAsset(s, 'pesawat', 'sukamaju');
    const s2 = clone(); s2.cash = 100;
    const before2 = JSON.stringify(s2);
    const rD = C.buyAsset(s2, 'kos', 'sukamaju');
    return !rT.ok && rT.reason === 'tipe' && JSON.stringify(s) === before
      && !rD.ok && rD.reason === 'dana' && JSON.stringify(s2) === before2;
  })());

check('C17h fallback kota terkunci persis legacy 694 (regOpen? U.city : sukamaju): beli lahan di Medan (Sumatera Lv 40, fixture Lv 31) → aset ditempatkan di sukamaju + pesan jujur',
  (() => {
    const s = clone();
    const r = C.buyAsset(s, 'lahan', 'medan');
    return r.ok && s.assets[3].city === 'sukamaju'
      && r.msg === 'Lahan Kebun dibeli — wilayah Kota Medan terkunci, aset ditempatkan di Kota Sukamaju.';
  })());

check('C17i buyAsset TANPA petak persis legacy (petak baru diisi ensureTiles boot berikutnya) — v3 lapisan aplikasi menugaskan freeTile lebih dini',
  (() => {
    const s = clone();
    C.buyAsset(s, 'gudang', 'sukamaju');
    return s.assets[3].tile === undefined;
  })());

/* ---------- C18. fase 7 #43 — jual lisensi franchise (sellfr game.js 703) ---------- */

check('C18 guard slot penuh jujur (padanan tombol "+ Jual franchise" nonaktif 548): fixture riset fr 0 → slot 0 → tolak "penuh" tanpa mutasi',
  (() => {
    const s = clone();
    const before = JSON.stringify(s);
    const r = C.sellFranchise(s, 'bandung');
    return !r.ok && r.reason === 'penuh' && JSON.stringify(s) === before
      && r.msg === 'Slot franchise penuh — riset Franchise menambah 5 slot per level.';
  })());

check('C18b sellFranchise sukses atas riset fr 1 (base = 8e6 × beli kota / 3 — Bandung daya beli 5): fr.push + inc 50 jt "Biaya Franchise" ke BUKU (beda claim yang langsung!) + berita good + XP +5000',
  (() => {
    const s = clone(); s.res.fr = 1;
    const r = C.sellFranchise(s, 'bandung');
    const f = s.fr[0];
    return r.ok && f.city === 'bandung' && f.day === s.day
      && Math.abs(f.base - 8e6 * 5 / 3) < 1e-6                     // CITY.bandung.beli 5
      && Math.abs(s.cash - (CASH0 + 50e6)) < 1e-6
      && Math.abs(s.today.inc - 50e6) < 1e-6
      && Math.abs(s.today.cat['Biaya Franchise'] - 50e6) < 1e-6
      && s.news[0].t === 'Franchise baru dibuka di Kota Bandung!' && s.news[0].k === 'good'
      && Math.abs(s.xp - (XP0 + 5000)) < 1e-9;
  })());

check('C18c guard "sudah" (baris frmodal 702 tak memunculkan kota yang sudah) + guard kota asing + guard wilayah terkunci (Sumatera Lv 40)',
  (() => {
    const s = clone(); s.res.fr = 1;
    C.sellFranchise(s, 'bandung');
    const before = JSON.stringify(s);
    const rSudah = C.sellFranchise(s, 'bandung');
    const s2 = clone(); s2.res.fr = 1;
    const rTdk = C.sellFranchise(s2, 'batavia');
    const s3 = clone(); s3.res.fr = 1;
    const before3 = JSON.stringify(s3);
    const rKunci = C.sellFranchise(s3, 'medan');
    return !rSudah.ok && rSudah.reason === 'sudah' && JSON.stringify(s) === before
      && !rTdk.ok && rTdk.reason === 'tidakada'
      && !rKunci.ok && rKunci.reason === 'terkunci' && JSON.stringify(s3) === before3;
  })());

check('C18d misi m9 "Jual franchise pertama" kini TERCAPAI oleh aksi (isDone) — sapuan #43 membuka misi terakhir yang terblokir di sim progression',
  (() => {
    const s = clone(); s.res.fr = 1;
    const m9 = MS.MAIN.find(m => m.id === 'm9');
    const before = MS.isDone(s, m9);
    C.sellFranchise(s, 'bandung');
    return before === false && MS.isDone(s, m9) === true;
  })());

/* ---------- E. penjaga arsitektur ---------- */

const bundle = fs.readFileSync(path.join(__dirname, '..', 'build', 'ts-bundle.js'), 'utf8');
check('E1 modul fase 5/7 tidak bocor ke ts-bundle legacy',
  !/hireStaff|trainStaff|levelStaff|fireStaff|startResearch|rushResearch|claimMission|takeLoan|repayLoan|renameCompany|resCost|resLocked|loanLimit|maxStaff|buyAsset|sellFranchise|refillEnergy|gemsToCash|hasAsset|franchiseSlots/.test(bundle));
check('E2 entry ts-bundle tidak mengimpor modul company',
  !/company/.test(fs.readFileSync(path.join(__dirname, '..', 'src', 'ts', 'index.ts'), 'utf8')));

console.log(failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
process.exit(failed ? 1 : 0);
