// Uji fase 8 subsistem 1 — monitor kualitas adaptif MURNI (src/ts/quality.ts)
// + knob densitas AMBIENT aktor (ActorSys.q — src/ts/actors.ts):
// Q. keputusan level dari rangkaian frame sintetis DETERMINISTIK
//    (anggaran 60/30 fps, histeresis turun/naik, jepit lonjakan,
//    determinisme dua run, fungsi target di batas ambang).
// A. knob q aktor: q=1 eksplisit ≡ tanpa q (JSON kanonik identik —
//    perilaku lama tak berubah), q<1 menipiskan lalu-lalang AMBIENT
//    (kendaraan + pejalan) pada seed/jadwal dt yang sama, nilai q
//    tak-sah diperlakukan penuh, jalur pelanggan tetap hidup di bawah
//    q rendah, dan spawnDelivery TIDAK tersentuh q (pengiriman =
//    representasi sim, bukan kosmetik).
// E. penjaga arsitektur: modul fase 8 tidak bocor ke ts-bundle legacy.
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

const Q = bundle('quality.ts', 'JQ');
const A = bundle('actors.ts', 'JACTORS');

/* ---------- Q. monitor kualitas murni ---------- */

check('Q0 konstanta anggaran terpublikasi: DENSITY [0.3,0.6,1] · ambang 40/66 ms (≈25/15 fps) · histeresis 3000/6000 ms · ring 64 · jepit 250',
  Q.Q_DENSITY[0] === 0.3 && Q.Q_DENSITY[1] === 0.6 && Q.Q_DENSITY[2] === 1
  && Q.Q_SLOW1_MS === 40 && Q.Q_SLOW0_MS === 66
  && Q.Q_SUSTAIN_DOWN_MS === 3000 && Q.Q_SUSTAIN_UP_MS === 6000
  && Q.Q_WINDOW === 64 && Q.Q_CLAMP_MS === 250 && Q.Q_LEVELS === 3);

check('Q1 sehat 16,7 ms × 300 frame → level 2 penuh, tanpa transisi, ring penuh',
  (() => {
    const m = Q.createQualityMonitor();
    for (let i = 0; i < 300; i++) m.feed(16.7);
    return m.level() === 2 && m.transitions() === 0 && m.snapshot().length === 64
      && Math.abs(m.avg() - 16.7) < 1e-9;
  })());

check('Q2 lambat berkelanjutan 100 ms → TURUN ke level 0 setelah 3 s bertahan (turun boleh lompat ke target, tanpa menunggu berjenjang)',
  (() => {
    const m = Q.createQualityMonitor();
    for (let i = 0; i < 150; i++) m.feed(100);   // 15 s pada 100 ms/frame
    return m.level() === 0 && m.transitions() === 1 && Math.abs(m.avg() - 100) < 1e-9;
  })());

check('Q3 sedang 50 ms berkelanjutan → level 1 (bukan 0 — ambang 66 tidak terlewati)',
  (() => {
    const m = Q.createQualityMonitor();
    for (let i = 0; i < 150; i++) m.feed(50);
    return m.level() === 1 && m.transitions() === 1;
  })());

check('Q4 pemulihan berjenjang: dari level 0, sehat 16 ms → naik SATU level per 6 s (0→1→2), tidak flap',
  (() => {
    const m = Q.createQualityMonitor();
    for (let i = 0; i < 150; i++) m.feed(100);
    if (m.level() !== 0) return false;
    for (let i = 0; i < 800; i++) m.feed(16);   // 12,8 s sehat
    return m.level() === 2 && m.transitions() === 3;   // 1 turun + 2 naik
  })());

check('Q5 determinisme: urutan feed sama dijalankan dua kali → lintasan level + transisi + snapshot identik',
  (() => {
    const script = m => {
      const lv = [];
      const seq = [];
      for (let i = 0; i < 200; i++) seq.push(16.7);
      for (let i = 0; i < 100; i++) seq.push(90);
      for (let i = 0; i < 900; i++) seq.push(14);
      seq.forEach((ms, i) => { m.feed(ms); if (i % 10 === 0) lv.push(m.level()); });
      return JSON.stringify({ lv, tr: m.transitions(), snap: m.snapshot(), avg: m.avg() });
    };
    return script(Q.createQualityMonitor()) === script(Q.createQualityMonitor());
  })());

check('Q6 lonjakan dijepit 250 ms: frame 5000 ms tidak melebihi jepit, tanpa NaN',
  (() => {
    const m = Q.createQualityMonitor();
    for (let i = 0; i < 40; i++) m.feed(5000);
    return m.avg() === 250 && !Number.isNaN(m.avg()) && m.level() === 0;
  })());

check('Q7 qTargetOf di batas ambang: 40 → 2 · 40,1 → 1 · 66 → 1 · 66,1 → 0 (semantik >, bukan ≥)',
  Q.qTargetOf(40) === 2 && Q.qTargetOf(40.1) === 1 && Q.qTargetOf(66) === 1 && Q.qTargetOf(66.1) === 0);

check('Q8 ring 64: rata-rata HANYA frame terakhir — 32 frame baru tidak menggeser penuh, 64 frame menggeser seluruhnya',
  (() => {
    const m = Q.createQualityMonitor();
    for (let i = 0; i < 200; i++) m.feed(16);
    for (let i = 0; i < 32; i++) m.feed(100);
    const mixed = m.avg();                       // (32×100 + 32×16)/64 = 58
    for (let i = 0; i < 32; i++) m.feed(100);
    const full = m.avg();                         // 100
    return Math.abs(mixed - 58) < 1e-9 && full === 100;
  })());

/* ---------- A. knob densitas ambient aktor (ActorSys.q) ---------- */

const save = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));
const CITY_ID = 'sukamaju';
const env12 = A.actorEnv(save, CITY_ID, 12);          // siang hujan, demand 1,1
const env12dry = { hour: 12, rain: false, demand: env12.demand };

/** Jalankan sistem dt tetap, sampel tiap detik: [veh, pejalan-ambient,
 *  pelanggan] — pembanding q yang jujur (RNG stream bersama, klaim
 *  identitas HANYA untuk q===1 vs undefined). */
let a3extra = '';
function runCounts(sys, env, secs, q) {
  if (q !== undefined) sys.q = q;
  const out = [];
  for (let s = 0; s < secs; s++) {
    for (let k = 0; k < 10; k++) A.stepActorSys(sys, 0.1, env);
    const cust = sys.peds.reduce((n, p) => n + (p.biz ? 1 : 0), 0);
    out.push([sys.veh.length, sys.peds.length - cust, cust]);
  }
  return out;
}

const canon = v => JSON.stringify(v, (k, val) => (k === 'q' ? undefined : val));

check('A1 guard: q=1 EKSPLISIT ≡ tanpa q — JSON kanonik identik (perilaku lama tak tersentuh, RNG urutan sama)',
  (() => {
    const s1 = A.createActorSys(save, CITY_ID, 12);
    const s2 = A.createActorSys(save, CITY_ID, 12);
    s2.q = 1;
    for (let k = 0; k < 600; k++) { A.stepActorSys(s1, 0.1, env12); A.stepActorSys(s2, 0.1, env12); }
    return canon(s1) === canon(s2);
  })());

check('A2 nilai q tak-sah (5, 0, −1, NaN) diperlakukan PENUH — JSON kanonik ≡ tanpa q',
  (() => {
    let ok = true;
    for (const bad of [5, 0, -1, NaN]) {
      const s1 = A.createActorSys(save, CITY_ID, 12);
      const s2 = A.createActorSys(save, CITY_ID, 12);
      s2.q = bad;
      for (let k = 0; k < 300; k++) { A.stepActorSys(s1, 0.1, env12); A.stepActorSys(s2, 0.1, env12); }
      if (canon(s1) !== canon(s2)) ok = false;
    }
    return ok;
  })());

check('A3 q=0.3 MENIPIHKAN lalu-lalang ambient: rerata kendaraan + pejalan turun pada seed/jadwal sama (pelanggan = representasi sim, tidak diklaim identik — RNG stream bersama)',
  (() => {
    const full = runCounts(A.createActorSys(save, CITY_ID, 12), env12dry, 120, 1);
    const low = runCounts(A.createActorSys(save, CITY_ID, 12), env12dry, 120, 0.3);
    const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
    const vehFull = mean(full.map(x => x[0])), vehLow = mean(low.map(x => x[0]));
    const pedFull = mean(full.map(x => x[1])), pedLow = mean(low.map(x => x[1]));
    a3extra = 'kendaraan ' + vehLow.toFixed(2) + ' vs ' + vehFull.toFixed(2) + ' · pejalan ' + pedLow.toFixed(2) + ' vs ' + pedFull.toFixed(2);
    return vehLow < vehFull * 0.75 && pedLow < pedFull * 0.75
      && vehLow < vehFull && pedLow < pedFull;
  })(), a3extra);

check('A4 jalur pelanggan TETAP HIDUP di bawah q=0.01: antrean terbentuk + pelanggan terlayani (mekanisme sim tak disembunyikan oleh kualitas)',
  (() => {
    const sys = A.createActorSys(save, CITY_ID, 12);
    sys.q = 0.01;
    let queued = 0, served = 0;
    for (let s = 0; s < 90; s++) {
      A.stepActorSys(sys, 0.1, env12);
      if (s % 10 === 9) {
        for (const id of Object.keys(sys.queues)) queued += sys.queues[id].length;
        for (const id of Object.keys(sys.ops.served)) served += sys.ops.served[id];
      }
    }
    return queued > 0 && served > 0;
  })());

check('A5 spawnDelivery IMUN terhadap q (pengiriman nyata, bukan kosmetik): q=0.01 tetap menambah kurir bongkar muat seketika',
  (() => {
    const sys = A.createActorSys(save, CITY_ID, 12);
    sys.q = 0.01;
    const n0 = sys.veh.length;
    const ok = A.spawnDelivery(sys, 'x1', 10);
    return ok && sys.veh.length === n0 + 1 && !!sys.veh[sys.veh.length - 1].drop
      && sys.veh[sys.veh.length - 1].drop.cargo === 10;
  })());

/* ---------- E. penjaga arsitektur ---------- */

check('E1 modul fase 8 (quality + knob q aktor) tidak bocor ke ts-bundle legacy; entry legacy tidak mengimpor quality',
  (() => {
    const bundleSrc = fs.readFileSync(path.join(__dirname, '..', 'build', 'ts-bundle.js'), 'utf8');
    const entry = fs.readFileSync(path.join(__dirname, '..', 'src', 'ts', 'index.ts'), 'utf8');
    return !/createQualityMonitor|Q_DENSITY|qTargetOf|Q_SLOW0_MS/.test(bundleSrc)
      && !/quality/.test(entry) && !/actors/.test(entry);
  })());

console.log(failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
process.exit(failed ? 1 : 0);
