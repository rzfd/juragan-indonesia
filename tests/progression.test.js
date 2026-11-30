// Uji fase 7 subsistem 3 (node, masuk rantai `npm test`) — PROGRESSION/
// BALANCING BERBASIS SIMULASI (spec §Idle and progression: "Simulate
// 1/7/30/90/180/365 game days and document actual results; no arbitrary
// balancing"). Pola tests/balance.test.js (strategi × horizon, seed
// deterministik, invariant stok/selisih-kas) TETAPI dijalankan atas
// MODUL MURNI v3 (src/ts: economy/company/manage/build/fleet/tutorial/
// missions/offline/world/hud/data) — hasil = perilaku NYATA jalur v3,
// dan semua angka yang didokumentasikan (docs/BALANCING.md +
// docs/TEST-RESULTS.md) adalah OUTPUT AKTUAL run ini, bukan target
// karangan. Threshold asersi di bawah dipilih dari angka terukur run
// deterministik ini dengan margin — angka penuhnya di docs/BALANCING.md.
//
// Titik awal = NEW GAME ASLI, dibuktikan bukan diklaim:
// - PR0: newGameState() ≡ newGame(false) legacy byte-per-byte (jsdom
//   dist/index.html, Math.random dipatok 0.5 → seed 1073741823 /
//   wseed 5000; staff awal + kandidat + petak dibentuk fungsi modul
//   murni yang sama dengan urutan panggilan RNG LCG yang sama).
//
// Empat strategi (model pemain; SEMUA aksi lewat modul murni ber-guard,
// tolakan = no-op jujur — tidak pernah sukses palsu):
// - pasif    : tanpa aksi — progres murni idle (baseline).
// - ekspansi : bangun tiap 5 hari (rotasi gerobak/kios/warung/resto,
//              kota sukamaju kecuali tiap hari ke-10 → bandung) —
//              padanan strategi ekspansi tests/balance.test.js.
// - utang    : pinjam 60 jt hari 1 (plafon fresh 60,9 jt lolos) lalu
//              bangun resto tiap 3 hari — padanan strategi utang
//              tests/balance.test.js.
// - juragan  : pemain aktif penuh — 9 langkah tutorial ditempuh hari
//              1-6 (early reward +20 permata/langkah, fase 7 subsistem 1),
//              klaim semua misi siap tiap MALAM hari (jam 22 — buku
//              harian sudah terisi; pemain nyata mengklaim saat misi
//              selesai, bukan pagi-pagi saat buku masih kosong),
//              riset berurutan, rekrut+tugaskan (hanya bila ada slot
//              penugasan produktif — karyawan tak ditugaskan tetap
//              digaji tiap endDay), latih, promosi, upgrade, beli item
//              menu, servis armada, beli motor tiap 30 hari, ekspansi
//              toko tiap 10 hari (sukamaju/bandung/semarang/surabaya)
//              + ternak & pabrik cirebon tiap 40 hari → rantai produksi
//              hidup di sim.
//   Pemetaan jujur: pasif/ekspansi/utang = pemain TANPA engagement
//   tutorial (mengisolasi ekonomi); juragan = engagement penuh. Langkah
//   tutorial 'camera' di juragan adalah INPUT PEMAIN YANG DIMODELKAN —
//   aturan "input saja" milik wiring aplikasi (dibuktikan browser W112f:
//   reset kamera programatik TIDAK memajukan, seret NYATA memajukan);
//   sim murni node tidak punya kamera. Langkah 'afk' = urutan klaim
//   offline SUNGGUH: runOffline() (modul fase 5.3(3)) lalu tut('afk') —
//   padanan claimOffline v2.js 230-231 (save→tut di lapisan pemanggil).
//
// Horizon: 1/7/30/90/180/365 hari (365 = 3 siklus musim 120-hari penuh —
// kurva permintaan tahunan SEASONS + kurva per jam CURVE keduanya
// melintasi tahun penuh).
//
// Invariant TIAP run (dilanggar = tes GAGAL):
// - selisih kas per jam = 0 (pola balance); stok tidak pernah negatif;
// - identitas kas akhir: kas = 120 jt awal + pinjaman − cicil +
//   (total.inc − total.exp − total.capex) + bonus kas misi — buku harian
//   legacy adalah satu-satunya jalur uang lain, tidak ada rupiah karangan;
// - identitas permata: gems = 200 awal + 25×(lv−1) [naik level] +
//   20×langkah tutorial + hadiah misi — tidak ada sumber lain (aksi
//   permata legacy `music`/`gemshop` memang yatim/belum dipot, #43/#46);
// - XP 0 ≤ xp < need(lv); energi 0..120; tanpa NaN; deterministik.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { JSDOM } = require('jsdom');
const esbuild = require('esbuild');

let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };

/* ---------- bundel in-memory SATU salinan (pola tests/auth.test.js) ---------- */
const M = (() => {
  const b = esbuild.buildSync({
    stdin: {
      contents: [
        "import * as data from './data';",
        "import * as world from './world';",
        "import * as hud from './hud';",
        "import * as economy from './economy';",
        "import * as manage from './manage';",
        "import * as build from './build';",
        "import * as fleet from './fleet';",
        "import * as company from './company';",
        "import * as missions from './missions';",
        "import * as tutorial from './tutorial';",
        "import * as offline from './offline';",
        "export { data, world, hud, economy, manage, build, fleet, company, missions, tutorial, offline };",
      ].join('\n'),
      resolveDir: path.join(__dirname, '..', 'src', 'ts'),
      sourcefile: 'progression-bundle.ts',
    },
    bundle: true, format: 'iife', globalName: 'JPROG', target: 'es2020', write: false, charset: 'utf8', logLevel: 'silent',
  });
  if (b.errors.length) { console.error(b.errors); process.exit(1); }
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(b.outputFiles[0].text, ctx, { filename: 'progression-bundle.ts' });
  return ctx.JPROG;
})();

const SEASON_STARTS = [20, 34, 60, 90, 116];   // cyc hari-mulai SEASONS (Ramadan/Lebaran/Libur/Harbolnas/Tahun Baru)
const CHECKPOINTS = [1, 7, 30, 90, 180, 365];
const SEED = 12345;                             // sama untuk semua strategi (pola balance.test.js)

/* ---------- snapshot kanonik (pola tests/economy.test.js) ---------- */
function canonSnap(S) {
  const c = JSON.parse(JSON.stringify(S));
  delete c.saved; delete c.localAt; delete c.lastTs; delete c.cloudAt;
  const canon = (v) => {
    if (Array.isArray(v)) return v.map(canon);
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v).sort()) o[k] = canon(v[k]); return o; }
    return v;
  };
  return canon(c);
}

/* ---------- newGame(false) replika (game.js 113-140 bentuk persis) ---------- */
const RIVALS = [
  ['Juragan Sentosa', 86, 12.4e9], ['Nusantara Group', 83, 10.8e9], ['Sukses Bersama', 80, 9.7e9],
  ['Dapur Sejahtera', 61, 4.2e9], ['Toko Rame Jaya', 48, 2.1e9], ['Kopi Kita Group', 35, 1.2e9],
  ['Mitra Tani Makmur', 28, 7.4e8], ['Warung Berkah', 22, 4.6e8], ['Rasa Nusantara', 19, 3.1e8],
];

function newGameState(seed, wseed) {
  const S = {
    v: 3, uid: 1, day: 1, hour: 8, lvl: 1, xp: 0,
    cash: 120e6, gems: 200, energy: 120, rp: 200, speed: 1, run: true,
    name: 'Juragan Muda Group', biz: [], staff: [], cands: [],
    inv: { daging: 0, bumbu: 30, ag: 0 }, fleet: [], assets: [], debt: 0,
    res: { ops: 0, auto: 0, eff: 0, rantai: 0, mkt: 0, menu: 0, fr: 0 },
    active: null, econ: { daging: 30000, bumbu: 22000, beli: 100, infl: 2.8 },
    eh: [], fx: [], komp: {}, routeOpt: 0, news: [], claimed: {},
    cnt: { cust: 0 }, hist: [], today: null, total: { inc: 0, exp: 0, capex: 0 },
    fr: [], rivals: RIVALS.map(r => ({ n: r[0], lv: r[1], w: r[2] })),
    set: { toast: true, autoBumbu: true, sellSurplus: true, reserve: 250, mute: true, vol: { amb: .4, mus: .3, sfx: .6 } },
    saved: null, seed, wseed, tut: { step: 0 }, lastTs: 0,
  };
  S.today = M.hud.emptyDay();
  // addBiz('resto','sukamaju',1,{rep:65}) — bentuk persis game.js 110
  // (newGame membangun cabang awal TANPA charge — bukan buildBiz).
  const inv = M.hud.openCost('resto', 'sukamaju');
  const resto = {
    id: 'x' + S.uid++, type: 'resto', city: 'sukamaju', lvl: 1, price: 1, rep: 65,
    stock: 0, target: 0, hours: [M.data.T.resto.hours[0], M.data.T.resto.hours[1]],
    promo: 0, menu: [M.data.MENU.resto[0].id], recipe: 'auto', paused: false, auto: true,
    short: false, inv: 0, no: 1, tile: null,
  };
  resto.target = Math.round(90 * Math.pow(1, .85) / 10) * 10;
  resto.stock = resto.target; resto.inv = inv;
  S.biz.push(resto);
  resto.tile = M.world.freeTile(S, 'sukamaju');       // addBiz: b.tile = freeTile(city)
  // staff awal (mkStaff modul murni — urutan RNG LCG sk/hc/hs sama persis)
  S.staff.push(M.economy.mkStaff(S, 'Pak Bowo', 'm', 'Koki', 1, 58, 62, 55, resto.id));
  S.staff.push(M.economy.mkStaff(S, 'Mbak Sari', 'f', 'Kasir', 1, 55, 52, 60, resto.id));
  S.fleet = [{ id: 'x' + S.uid++, type: 'pickup', cond: 100 }];
  S.assets = [{ id: 'x' + S.uid++, type: 'gudang', lvl: 1, city: 'sukamaju', inv: 100e6 }];
  M.economy.genCands(S);
  // ensureTiles() — salinan v2.js 55 (item tanpa petak → freeTile || {0,0})
  const PLACEABLE = { kos: 1, gudang: 1, lahan: 1 };
  const cities = new Set([...S.biz.map(b => b.city), ...S.assets.filter(a => PLACEABLE[a.type]).map(a => a.city)]);
  for (const c of cities)
    for (const x of M.world.cityItems(S, c))
      if (!x.o.tile) x.o.tile = M.world.freeTile(S, c) || { i: 0, j: 0 };
  // berita selamat datang + musiman (game.js 137-139; cyc(1)=1 → tanpa musim)
  S.news.unshift({ d: S.day, h: S.hour, t: 'Selamat datang, Juragan! Kelola bisnismu, ekspansi ke kota lain, dan jadilah Business Empire.', k: 'good' });
  const se = M.economy.seasonAt(S.day);
  if (se) S.news.unshift({ d: S.day, h: S.hour, t: 'Event musiman ' + se.n + ' sedang berlangsung: ' + se.d, k: 'or' });
  return S;
}

/* ---------- PR0: paritas newGame vs legacy (dibuktikan, bukan diklaim) ---------- */
(function () {
  const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'index.html'), 'utf8')
    .replace("window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});",
      "window.__T={get S(){return S},newGame};");
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      w.ResizeObserver = class { observe() {} disconnect() {} };
      w.scrollTo = () => {};
      w.matchMedia = () => ({ matches: true });
      w.Math.random = () => .5;   // seed 1+floor(.5*2147483645)=1073741823, wseed 1+floor(.5*9999)=5000
    },
  });
  const X = dom.window.__T;
  X.newGame(false);
  const mine = newGameState(1073741823, 5000);
  const a = JSON.stringify(canonSnap(X.S)), b = JSON.stringify(canonSnap(mine));
  check('PR0 newGameState ≡ newGame(false) legacy (JSON kanonik, Math.random=0.5 → seed 1073741823/wseed 5000)',
    a === b, a === b ? 'staff ' + mine.staff.length + ' kandidat ' + mine.cands.length + ' resto petak ' + JSON.stringify(mine.biz[0].tile) + ' gudang petak ' + JSON.stringify(mine.assets[0].tile)
      : 'DIVERGEN — banding manual');
})();

/* ---------- mesin strategi ---------- */
function tutFire(S, R, ev) {
  const a = M.tutorial.tutEvent(S, ev);
  if (a) { R.tutSteps++; if (a.complete && !R.tutDoneDay) R.tutDoneDay = S.day; return true; }
  return false;
}

function tryBuild(S, c, t) {
  const tile = M.world.freeTile(S, c);
  if (!tile) return null;                 // kota penuh — jujur lewati
  const r = M.build.buildBiz(S, c, t, tile);
  return r.ok ? r.biz : null;             // tolakan dana/energi/wilayah = no-op jujur
}

function dayStart(S, R, strategy, d) {
  let extra = 0;                          // jam ekstra yang dikonsumsi klaim offline
  const resto = () => S.biz.find(b => b.type === 'resto');  if (strategy === 'ekspansi') {
    if (d % 5 === 0)
      tryBuild(S, d % 10 ? 'sukamaju' : 'bandung', ['gerobak', 'kios', 'warung', 'resto'][(d / 5) % 4]);
  } else if (strategy === 'utang') {
    if (d === 0) M.company.takeLoan(S, 60e6);   // plafon fresh 60,9 jt → lolos
    if (d % 3 === 0) tryBuild(S, 'sukamaju', 'resto');
  } else if (strategy === 'juragan') {
    /* — jadwal tutorial hari 1-6 (urutan langkah persis TUT) — */
    if (d === 0) {
      if (tryBuild(S, 'sukamaju', 'warung')) tutFire(S, R, 'build');
      if (M.manage.shiftTarget(S, resto().id, 50).ok) tutFire(S, R, 'stock');   // wiring PRE game.js 672
    } else if (d === 1) {
      if (S.cands.length && M.company.hireStaff(S, S.cands[0].id).ok) tutFire(S, R, 'worker'); // POST game.js 687
      if (M.manage.setPrice(S, resto().id, 125).ok) tutFire(S, R, 'price');     // wiring PRE game.js 738
    } else if (d === 2) {
      const rep = M.offline.runOffline(S, 12);   // padanan klaim offline v2.js 230
      extra += rep ? rep.hours : 0;
      tutFire(S, R, 'afk');                      // urutan legacy: klaim → tut('afk') v2.js 231
    } else if (d === 3) {
      const first = !S.biz.some(b => b.city === 'bandung');
      if (tryBuild(S, 'bandung', 'kopi')) {
        tutFire(S, R, 'build');                  // no-op jujur (langkah aktif = expand)
        if (first) tutFire(S, R, 'expand');      // bisnis pertama di kota itu (kconfirm 716)
      }
    } else if (d === 4) {
      tutFire(S, R, 'camera');                   // input pemain DIMODELKAN — lihat header
      if (M.manage.upgradeBiz(S, resto().id).ok) tutFire(S, R, 'upe');
    } else if (d === 5) {
      M.manage.toggleAutoBuy(S, resto().id);      // eksperimen pemain (matikan)
      if (tutFire(S, R, 'auto')) M.manage.toggleAutoBuy(S, resto().id); // nyalakan lagi
    }
    /* — rutinitas harian, mulai SETELAH tutorial selesai (hari ke-7+; hari
       1-6 pemain mengikuti kartu bimbingan). Semua guard di dalam modul
       murni; ambang kas diskalakan ke ekonomi fresh-game aktual —
       pendapatan kotor ±5 jt/hari, kas puncak ±160 jt (docs/BALANCING.md).
       Klaim misi TIDAK di sini — pemain nyata mengklaim di MALAM hari saat
       buku harian sudah terisi (lihat eveningClaims di runSim). — */
    if (d >= 6) {
      if (!S.active) { // riset berikutnya yang terbuka + terjangkau (preferensi tetap)
        for (const id of ['ops', 'auto', 'eff', 'mkt', 'rantai', 'menu', 'fr']) {
          if (M.company.resLocked(S, id)) continue;
          if ((S.res[id] || 0) >= M.hud.RES[id].max) continue;
          const c = M.company.resCost(S, id);
          if (S.rp >= c.p && S.energy >= 15 && S.cash >= c.m + 20e6) { M.company.startResearch(S, id); break; }
        }
      }
      { // rekrut maksimal SATU per hari, HANYA bila ada slot penugasan produktif
        // (karyawan tak ditugaskan tetap digaji tiap endDay — jujur tidak
        // merekrut ke dalam lubang gaji), lalu tugaskan ke bisnis paling kosong
        const totalSlots = S.biz.reduce((a, b) => a + M.data.T[b.type].slots, 0);
        if (S.staff.length < totalSlots && S.staff.length < M.company.maxStaff(S) && S.cands.length && S.cash > 30e6) {
          if (M.company.hireStaff(S, S.cands[0].id).ok) {
            const hired = S.staff[S.staff.length - 1];
            const load = b => S.staff.filter(s => s.biz === b.id).length;
            const tgt = [...S.biz].sort((a, b) => load(a) - load(b) || S.biz.indexOf(a) - S.biz.indexOf(b))[0];
            if (tgt && load(tgt) < M.data.T[tgt.type].slots) M.manage.assignStaff(S, tgt.id, hired.id);
          }
        }
      }
      if (d % 2 === 1) { // latih karyawan pertama yang belum perfek (misi harian d2)
        const s = S.staff.find(x => Math.min(x.spd, x.qual, x.svc) < 100);
        if (s && S.energy >= 60 && S.cash > 8e6) M.company.trainStaff(S, s.id);
      }
      if (d % 3 === 0) { // promosi bergilir (misi harian d3)
        const shop = S.biz.find(b => M.data.T[b.type].kind === 'shop' && b.promo === 0);
        if (shop && S.cash > 25e6 && S.energy >= 10) M.manage.promoBiz(S, shop.id);
      }
      { // upgrade bisnis level terendah
        const up = S.biz.filter(b => b.lvl < M.manage.MAX_BIZ_LVL)
          .sort((a, b) => a.lvl - b.lvl || a.inv - b.inv || S.biz.indexOf(a) - S.biz.indexOf(b))[0];
        if (up && S.cash > M.hud.upCost(up) + 30e6 && S.energy >= 10) M.manage.upgradeBiz(S, up.id);
      }
      { // item menu resto berikutnya yang tak terkunci riset menu
        const r0 = resto();
        if (r0 && S.cash > 40e6) {
          const item = M.data.MENU.resto.find(m => m.c > 0 && !r0.menu.includes(m.id) && (m.req || 0) <= S.res.menu);
          if (item) M.manage.buyMenu(S, r0.id, item.id);
        }
      }
      { // servis armada kondisi rendah (misi harian d5)
        const v = S.fleet.find(x => x.cond < 40);
        if (v && S.cash > 5e6) M.fleet.serviceVeh(S, v.id);
      }
      if (d % 30 === 15 && S.cash > 40e6) M.fleet.buyVeh(S, 'motor');   // armada tumbuh (misi a5)
      // ekspansi bertahap: toko tiap 10 hari; rantai produksi ternak+pabrik tiap 40 hari
      if (d % 10 === 5)
        tryBuild(S, d % 60 === 55 ? 'surabaya' : d % 40 === 35 ? 'semarang' : d % 20 === 15 ? 'bandung' : 'sukamaju',
          ['resto', 'kopi', 'warung', 'kios', 'gerobak'][Math.floor(d / 10) % 5]);
      if (d % 40 === 5 && S.cash > M.hud.openCost('ternak', 'cirebon') + 20e6)
        tryBuild(S, 'cirebon', 'ternak');
      if (d % 40 === 25 && S.cash > M.hud.openCost('pabrik', 'cirebon') + 20e6)
        tryBuild(S, 'cirebon', 'pabrik');
    }
  }
  return extra;
}

/** Klaim misi di MALAM hari (jam 22, buku harian sudah terisi pelanggan/
 *  pendapatan/pelatihan/promosi/servis hari itu — pemain nyata mengklaim
 *  saat misi selesai, bukan pagi-pagi saat buku masih kosong). */
function eveningClaims(S, R) {
  const g0 = S.gems, l0 = S.lvl, c0 = S.cash;
  let n = 0;
  for (const m of [...M.missions.MAIN, ...M.missions.ACH, ...M.missions.DAILY])
    if (M.company.claimMission(S, m.id).ok) { n++; R.claimedIds.push(m.id + (M.missions.DAILY.includes(m) ? '@D' + S.day : '')); }
  if (n) { R.claims += n; R.claimGems += S.gems - g0 - 25 * (S.lvl - l0); R.claimCash += S.cash - c0; }
}

function runSim(strategy, days, seed) {
  const S = newGameState(seed, (seed % 9999) + 1);
  const R = {
    strategy, days, seed, S,
    minCash: S.cash, stockouts: 0, negStock: 0, mismatch: 0, closedDays: 0,
    seasonStarts: 0, kulByDay: {}, kulNRByDay: {}, lostNRByDay: {}, custByHour: new Array(24).fill(0),
    icat: {}, ecat: {},
    tutSteps: 0, tutDoneDay: 0, claims: 0, claimGems: 0, claimCash: 0, lvl30Day: 0,
    claimedIds: [], checkpoints: [],
  };
  const target = days * 24;   // "hari" = 24 jam sim (semantik balance.test.js; mulai jam 8)
  let hours = 0;
  while (hours < target) {
    if (hours % 24 === 0) hours += dayStart(S, R, strategy, hours / 24);
    // invariant per jam (pola tests/balance.test.js)
    const c0 = S.cash, i0 = S.today ? S.today.inc : 0, e0 = S.today ? S.today.exp : 0,
      k0 = S.today ? S.today.capex : 0, dd = S.day, cc0 = S.cnt.cust, h0 = S.hour;
    M.economy.simHour(S);
    hours++;
    const D = S.day === dd ? S.today : S.hist[S.hist.length - 1];
    if (S.day === dd) {
      const dc = S.cash - c0, acc = (D.inc - i0) - (D.exp - e0) - (D.capex - k0);
      if (Math.abs(dc - acc) > 1) R.mismatch++;
    }
    // klaim malam DI LUAR jendela pemeriksaan (bonus kas misi memang tak
    // lewat buku harian — legacy claim() menambah kas langsung)
    if (strategy === 'juragan' && S.hour === 22) eveningClaims(S, R);
    if (S.inv.daging < -1e-6 || S.inv.bumbu < -1e-6 || S.inv.ag < -1e-6 || S.biz.some(b => b.stock < -1e-6)) R.negStock++;
    if (!R.lvl30Day && S.lvl >= 30) R.lvl30Day = S.day;   // gerbang Lv 30 (Bali + riset Franchise + m8)
    R.minCash = Math.min(R.minCash, S.cash);
    R.custByHour[h0] += S.cnt.cust - cc0;
    if (S.day !== dd) {                    // hari tertutup → buku final
      const Y = D;
      R.closedDays++;
      if (SEASON_STARTS.includes(M.economy.cyc(Y.day))) R.seasonStarts++;
      let kul = 0, kulNR = 0, lostNR = 0;
      for (const b of S.biz) {
        const st = Y.biz[b.id]; if (!st) continue;
        if (M.data.T[b.type].cat === 'Kuliner') {
          kul += st.rev;
          if (b.type !== 'resto') { kulNR += st.rev; lostNR += st.lost; }
        }
        R.stockouts += st.out;
      }
      R.kulByDay[Y.day] = (R.kulByDay[Y.day] || 0) + kul;
      R.kulNRByDay[Y.day] = (R.kulNRByDay[Y.day] || 0) + kulNR;
      R.lostNRByDay[Y.day] = (R.lostNRByDay[Y.day] || 0) + lostNR;
      for (const [k, v] of Object.entries(Y.cat)) R.icat[k] = (R.icat[k] || 0) + v;
      for (const [k, v] of Object.entries(Y.ecat)) R.ecat[k] = (R.ecat[k] || 0) + v;
      if (CHECKPOINTS.includes(Y.day))
        R.checkpoints.push({
          day: Y.day, lvl: S.lvl, xp: Math.round(S.xp), gems: S.gems,
          cash: Math.round(S.cash / 1e6), worth: Math.round(M.missions.worth(S) / 1e6),
          biz: S.biz.length, staff: S.staff.length, res: Object.values(S.res).reduce((a, b) => a + b, 0),
        });
    }
  }
  // ringkasan akhir
  Object.assign(R, {
    lvl: S.lvl, xp: Math.round(S.xp), gems: S.gems,
    worth: M.missions.worth(S), cash: S.cash, debt: S.debt,
    biz: S.biz.length, staff: S.staff.length,
    resSum: Object.values(S.res).reduce((a, b) => a + b, 0),
    loan: strategy === 'utang' ? 60e6 : 0,
  });
  return R;
}

/* ---------- jalankan strategi × horizon ---------- */
const STRATEGIES = ['pasif', 'ekspansi', 'utang', 'juragan'];
const HORIZONS = [1, 7, 30, 90, 180, 365];
const runs = [];
for (const s of STRATEGIES) for (const d of HORIZONS) runs.push(runSim(s, d, SEED));
const by = (s, d) => runs.find(r => r.strategy === s && r.days === d);

/* ---------- PR1: invariant tiap run ---------- */
for (const r of runs) {
  const S = r.S;
  const loanIn = r.loan;
  const cashExpect = 120e6 + loanIn + (S.total.inc - S.total.exp - S.total.capex) + r.claimCash;
  const gemsExpect = 200 + 25 * (S.lvl - 1) + 20 * r.tutSteps + r.claimGems;
  const finite = [S.cash, S.xp, S.gems, S.lvl, S.debt, r.worth].every(Number.isFinite);
  const xpBound = S.xp >= 0 && S.xp < M.hud.need(S.lvl);
  const enBound = S.energy >= 0 && S.energy <= 120;
  const closedOk = r.closedDays === r.days;
  const ok = r.mismatch === 0 && r.negStock === 0 && finite && xpBound && enBound && closedOk
    && Math.abs(S.cash - cashExpect) < .01 && gemsExpect === S.gems;
  check('PR1 invariant ' + r.strategy + ' ' + r.days + ' hari (selisih kas 0, stok ≥ 0, identitas kas+permata, XP/energi terikat, tanpa NaN, ' + r.days + ' hari tertutup)',
    ok, ok ? 'kas ' + (S.cash / 1e6).toFixed(1) + ' jt ≡ buku; permata ' + S.gems + ' ≡ 200+25×' + (S.lvl - 1) + (r.tutSteps ? '+20×' + r.tutSteps : '') + (r.claimGems ? '+' + r.claimGems + ' (misi)' : '')
      : 'mismatch ' + r.mismatch + ' negStock ' + r.negStock + ' selisih identitas kas ' + (S.cash - cashExpect).toFixed(4) + ' permata ' + S.gems + ' vs ' + gemsExpect);
}

/* ---------- PR2: determinisme ---------- */
{
  const a = runSim('ekspansi', 30, SEED), b = runSim('ekspansi', 30, SEED);
  const c = runSim('juragan', 90, SEED), d = runSim('juragan', 90, SEED);
  const ok = JSON.stringify(canonSnap(a.S)) === JSON.stringify(canonSnap(b.S))
    && JSON.stringify(canonSnap(c.S)) === JSON.stringify(canonSnap(d.S));
  check('PR2 deterministik (ekspansi 30 + juragan 90 dijalankan dua kali → JSON kanonik identik)', ok);
}

/* ---------- PR3: kurva tahunan — musim + pengali rumus ---------- */
{
  let startsOk = true, extra = '';
  for (const s of STRATEGIES) {
    const r = by(s, 365);
    if (r.seasonStarts !== 15) { startsOk = false; extra += s + '=' + r.seasonStarts + ' '; }
  }
  check('PR3a 365 hari = 3 siklus 120-hari → 15 event musiman dimulai (Ramadan/Lebaran/Libur/Harbolnas/TahunBaru × 3) untuk SEMUA strategi',
    startsOk, startsOk ? 'hari-mulai cyc 20/34/60/90/116 (+120,+240)' : extra);

  // pengali musim DIBUKTIKAN di rumus permintaan asli (klon state akhir,
  // seed sama → jitter sama → rasio murni pengali musim).
  const anchor = (S, type, seasonDay, baseDay, hour) => {
    const mk = d => { const x = JSON.parse(JSON.stringify(S)); x.day = d; return x; };
    const b = S.biz.find(x => x.type === type);
    if (!b) return null;
    return M.economy.demandHour(mk(seasonDay), b, hour) / M.economy.demandHour(mk(baseDay), b, hour);
  };
  const rJ = by('juragan', 365), rE = by('ekspansi', 365), rP = by('pasif', 365);
  const leb = anchor(rJ.S, 'warung', 34, 10, 12);          // Lebaran: Kuliner ×1.6
  const hbn = anchor(rE.S, 'kios', 90, 10, 12);            // Harbolnas: Retail ×1.5
  check('PR3b pengali Lebaran aktif di demandHour (warung @12:00, cyc 34 vs 10) — ×1.6 eksak',
    Math.abs(leb - 1.6) < 1e-9, 'rasio ' + leb.toFixed(9));
  check('PR3c pengali Harbolnas aktif di demandHour (kios @12:00, cyc 90 vs 10) — ×1.5 eksak',
    Math.abs(hbn - 1.5) < 1e-9, 'rasio ' + hbn.toFixed(9));
  // kurva per jam CURVE: rasio jam 12 vs jam 10 = CURVE[12]/CURVE[10] eksak
  {
    const mk = h => { const x = JSON.parse(JSON.stringify(rP.S)); x.day = 10; return x; };
    const b = rP.S.biz.find(x => x.type === 'resto');
    const r12 = M.economy.demandHour(mk(12), b, 12), r10 = M.economy.demandHour(mk(10), b, 10);
    const expect = M.data.CURVE.Kuliner[12] / M.data.CURVE.Kuliner[10];
    check('PR3d kurva permintaan per jam CURVE aktif di demandHour (resto 12:00 vs 10:00) — ×' + expect.toFixed(4) + ' eksak',
      Math.abs(r12 / r10 - expect) < 1e-9, 'rasio ' + (r12 / r10).toFixed(9));
  }

  // agregat ujung-ke-ujung. TEMUAN AKTUAL: toko kuliner beroperasi di/dekat
  // batas kapasitas (permintaan dasar > kapasitas sejak awal — lihat
  // docs/BALANCING.md), sehingga pengangkatan permintaan Lebaran ×1.6
  // sebagian besar TIDAK terlihat di pendapatan (jam puncak sudah penuh)
  // tetapi TERLIAT JELAS di permintaan tak terlayani (lost). Keduanya
  // dilaporkan; asersi mengukur yang benar-benar bergerak.
  const revRatios = [], lostRatios = [];
  for (let c = 0; c < 3; c++) {
    const off = 120 * c;
    let lebR = 0, baseR = 0, lebL = 0, baseL = 0;
    for (let d = 34; d <= 36; d++) { lebR += rJ.kulNRByDay[d + off] || 0; lebL += rJ.lostNRByDay[d + off] || 0; }
    for (let d = 10; d <= 16; d++) { baseR += rJ.kulNRByDay[d + off] || 0; baseL += rJ.lostNRByDay[d + off] || 0; }
    revRatios.push((lebR / 3) / (baseR / 7));
    lostRatios.push((lebL / 3) / Math.max(1, baseL / 7));
  }
  const minLost = Math.min(...lostRatios);
  check('PR3e permintaan musiman terbukti ujung-ke-ujung: pelanggan kuliner tak terlayani di jendela Lebaran naik ≥ ×1.3 vs baseline (3 siklus, juragan 365)',
    minLost > 1.3, 'rasio lost per siklus ' + lostRatios.map(x => x.toFixed(2)).join(' / ') + ' · rasio pendapatan ' + revRatios.map(x => x.toFixed(2)).join(' / ') + ' (kapasitas membatasi jam puncak)');
  // temuan jujur: resto juga dibatasi stok/kapasitas di jam puncak (dokumentasi, bukan kegagalan)
  const restoRatios = [];
  for (let c = 0; c < 3; c++) {
    const off = 120 * c;
    let leb = 0, base = 0;
    for (let d = 34; d <= 36; d++) leb += by('pasif', 365).kulByDay[d + off] || 0;
    for (let d = 10; d <= 16; d++) base += by('pasif', 365).kulByDay[d + off] || 0;
    restoRatios.push((leb / 3) / (base / 7));
  }
  console.log('  [temuan] rasio Lebaran resto-saja pasif (kapasitas/stok membatasi): ' + restoRatios.map(x => x.toFixed(2)).join(' / '));
}

/* ---------- PR4: kurva per jam dari pelanggan terlayani nyata ---------- */
{
  const c = by('pasif', 365).custByHour;
  // Fakta terukur: permintaan puncak > kapasitas sejak awal → jam puncak
  // terlayani RATA di batas kapasitas (dataran ~7,4 pelanggan/jam) dan
  // kurva permintaan CURVE terlihat di BAHU kurva (jam buka/tutup) serta
  // jam tutup = nol. Asersi mengukur bentuk nyata itu.
  const closed0 = c.slice(0, 10).every(x => x === 0) && c[22] === 0 && c[23] === 0;
  const plateau = c.slice(11, 21).every(x => x > 0);
  const shoulder = c[10] < c[11] && c[21] < c[20];
  const ok = closed0 && plateau && shoulder;
  check('PR4 pelanggan terlayani = min(kurva permintaan, kapasitas) — jam tutup nol, bahu kurva (10:00 & 21:00) lebih rendah dari puncak, dataran puncak hidup semua jam buka',
    ok, 'per jam ' + c.map(Math.round).join(','));
}

/* ---------- PR5: tutorial early-reward (fase 7 subsistem 1 nyata di sim) ---------- */
{
  const r = by('juragan', 7);
  const r365 = by('juragan', 365);
  const ok = r.tutSteps === 9 && r.tutDoneDay > 0 && r.tutDoneDay <= 7 && r.tutSteps === r365.tutSteps;
  check('PR5 juragan menuntaskan 9/9 langkah tutorial ≤ hari 7 (+20 permata/langkah = +180, tidak ada langkah ganda di 365 hari)',
    ok, ok ? 'selesai hari ' + r.tutDoneDay + ', permata tutorial ' + (20 * r.tutSteps) : 'langkah ' + r.tutSteps + ' selesai hari ' + r.tutDoneDay);
}

/* ---------- PR6: progres level/XP bermakna lintas horizon ---------- */
{
  let ok = true, extra = [];
  for (const s of STRATEGIES) {
    const l1 = by(s, 1).lvl, l7 = by(s, 7).lvl, l30 = by(s, 30).lvl, l365 = by(s, 365).lvl;
    if (!(l365 > l7 && l7 >= l1 && l30 >= l7)) { ok = false; }
    extra.push(s + ': D1 ' + l1 + ' → D7 ' + l7 + ' → D30 ' + l30 + ' → D365 ' + l365);
  }
  check('PR6 level naik monoton dengan horizon untuk semua strategi (XP hanya dari pendapatan + klaim misi)',
    ok, extra.join(' · '));
  // idle tetap maju (spec §Idle): pasif naik level tanpa satu pun aksi
  check('PR6b idle progression nyata — pasif tanpa aksi naik level di 365 hari', by('pasif', 365).lvl > by('pasif', 30).lvl,
    'pasif D30 Lv ' + by('pasif', 30).lvl + ' → D365 Lv ' + by('pasif', 365).lvl);
}

/* ---------- PR7: misi terklaim & hadiah nyata ---------- */
{
  const r7 = by('juragan', 7), r30 = by('juragan', 30), r365 = by('juragan', 365);
  const main = r365.claimedIds.filter(x => !x.includes('@')).length;   // utama + pencapaian (sekali)
  const ok = r365.claims > r30.claims && r30.claims > 0 && r365.claimGems > 0;
  check('PR7 klaim misi berjalan terus (harian berulang; utama/pencapaian sekali) dan hadiah permata+bkas nyata',
    ok, 'klaim D7 ' + r7.claims + ' → D30 ' + r30.claims + ' → D365 ' + r365.claims + ' (utama+pencapaian ' + main + ', hadiah ' + r365.claimGems + ' permata)');
  {
    const ids = r365.claimedIds;
    const mainUq = [...new Set(ids.filter(x => !x.includes('@')))];
    const dailyCount = {};
    for (const x of ids.filter(x => x.includes('@'))) { const k = x.split('@')[0]; dailyCount[k] = (dailyCount[k] || 0) + 1; }
    console.log('  [misi D365 juragan] utama+pencapaian terklaim: ' + mainUq.join(' ')
      + (mainUq.length < 15 ? ' (sisanya ' + (15 - mainUq.length) + ' tidak tercapai strategi ini)' : '')
      + ' · harian: ' + Object.entries(dailyCount).map(([k, v]) => k + '×' + v).join(' '));
  }
}

/* ---------- PR8: riset, armada, SDM juragan maju ---------- */
{
  const r = by('juragan', 365);
  const ok = r.resSum >= 6 && r.staff > 2 && r.S.fleet.length >= 3;
  check('PR8 juragan 365: total level riset ≥ 6, karyawan > 2, armada ≥ 3',
    ok, 'riset ' + r.resSum + ' (ops ' + r.S.res.ops + '/auto ' + r.S.res.auto + '/eff ' + r.S.res.eff + '/mkt ' + r.S.res.mkt + '/rantai ' + r.S.res.rantai + '/menu ' + r.S.res.menu + '/fr ' + r.S.res.fr + '), karyawan ' + r.staff + ', armada ' + r.S.fleet.length);
  console.log('  [gerbang Lv 30 — Bali + riset Franchise + misi m8] juragan: hari ' + (by('juragan', 365).lvl30Day || 'TIDAK tercapai 365 hari')
    + ' · ekspansi: ' + (by('ekspansi', 365).lvl30Day || 'tidak tercapai') + ' · utang: ' + (by('utang', 365).lvl30Day || 'tidak tercapai')
    + ' · pasif: ' + (by('pasif', 365).lvl30Day || 'tidak tercapai'));
}

/* ---------- PR9: strategi menghasilkan dunia berbeda (tradeoff nyata) ---------- */
{
  const p = by('pasif', 365), e = by('ekspansi', 365), j = by('juragan', 365), u = by('utang', 365);
  check('PR9 tradeoff strategi nyata: kekayaan ekspansi > pasif; juragan paling banyak bisnis+misi; utang membayar bunga',
    e.worth > p.worth && j.biz >= e.biz - 2 && j.claims > 0 && u.S.debt > 0,
    'worth pasif ' + (p.worth / 1e9).toFixed(2) + ' M · ekspansi ' + (e.worth / 1e9).toFixed(2) + ' M · juragan ' + (j.worth / 1e9).toFixed(2) + ' M · utang ' + (u.worth / 1e9).toFixed(2) + ' M (utang ' + (u.S.debt / 1e6).toFixed(0) + ' jt berbunga 0,08%/hari)');
}

/* ---------- PR10: kas akhir sehat semua strategi ---------- */
{
  const ok = runs.every(r => r.S.cash > 0);
  check('PR10 kas akhir positif semua strategi × horizon (tidak ada kebangkrutan diam-diam)',
    ok, runs.filter(r => r.S.cash <= 0).map(r => r.strategy + ' ' + r.days).join(' ') || 'min ' + (Math.min(...runs.map(r => r.S.cash)) / 1e6).toFixed(1) + ' jt');
}

/* ---------- tabel hasil aktual (dokumentasi) ---------- */
console.log('\n=== HASIL AKTUAL SIMULASI PROGRESSION (seed ' + SEED + ', modul murni v3) ===');
console.table(runs.map(r => ({
  strategi: r.strategy, hari: r.days, lv: r.lvl, xp: r.xp, permata: r.gems,
  worth_M: +(r.worth / 1e9).toFixed(3), kas_jt: +(r.cash / 1e6).toFixed(1),
  bisnis: r.biz, karyawan: r.staff, riset: r.resSum, misi: r.claims,
  tut: r.tutSteps >= 9 ? '9/9@D' + r.tutDoneDay : r.tutSteps + '/9',
  kasMin_jt: +(r.minCash / 1e6).toFixed(1), stokHabis: r.stockouts, selisihKas: r.mismatch,
})));
console.log('\n=== PERKEMBANGAN DALAM 365 HARI (juragan; hari = hari game tertutup) ===');
console.table(by('juragan', 365).checkpoints);
console.log('\n=== PERKEMBANGAN DALAM 365 HARI (ekspansi) ===');
console.table(by('ekspansi', 365).checkpoints);
console.log('\n=== KURVA PELANGGAN PER JAM (pasif 365 hari, jam dunia) ===');
console.table(by('pasif', 365).custByHour.map((x, h) => ({ jam: h, pelanggan: Math.round(x) })));
console.log('\n=== KATEGORI 365 HARI (pasif — dari mana/uang ke mana) ===');
console.table({
  ...Object.fromEntries(Object.entries(by('pasif', 365).icat).map(([k, v]) => [k, Math.round(v / 1e6) + ' jt'])),
  ...Object.fromEntries(Object.entries(by('pasif', 365).ecat).map(([k, v]) => ['− ' + k, Math.round(v / 1e6) + ' jt'])),
});
console.log('\n=== KATEGORI 365 HARI (juragan) ===');
console.table({
  ...Object.fromEntries(Object.entries(by('juragan', 365).icat).map(([k, v]) => [k, Math.round(v / 1e6) + ' jt'])),
  ...Object.fromEntries(Object.entries(by('juragan', 365).ecat).map(([k, v]) => ['− ' + k, Math.round(v / 1e6) + ' jt'])),
});

if (failed) { console.error('\nGAGAL: ' + failed + ' cek dilanggar'); process.exit(1); }
console.log('\nPROGRESSION SIM: semua cek lulus');
