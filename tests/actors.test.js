// Uji dunia hidup fase 3 (src/ts/actors.ts — model murni, tanpa browser):
// A. graf jalan valid (lane/arah/portal = semantik legacy v2.js), pintu &
//    antrean bisnis di tepi jalan dan tidak tertutup fasad baris depan.
// B. simulasi deterministik dt-detik: gerak, spawn/despawn portal, car-follow,
//    yield persimpangan, kurir bongkar muat (logistik mulai terhubung),
//    pelanggan antre-masuk-keluar digerakkan kurva permintaan katalog,
//    cuaca/jam mengubah densitas, aktor tidak pernah keluar jalan/trotoar.
// Semua langkah dt tetap & env dikontrol — deterministik, tanpa flake timing.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');

let failed = 0;
const check = (name, ok) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name); if (!ok) failed++; };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;

/* ---------- bundel model aktor in-memory (tanpa menyentuh build legacy) ---------- */
const built = esbuild.buildSync({
  entryPoints: [path.join(__dirname, '..', 'src', 'ts', 'actors.ts')],
  bundle: true, format: 'iife', globalName: 'JACTORS', target: 'es2020', write: false, charset: 'utf8',
  logLevel: 'silent',
});
if (built.errors.length) { console.error(built.errors); process.exit(1); }
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(built.outputFiles[0].text, ctx, { filename: 'actors-bundle.js' });
const A = ctx.JACTORS;

const save = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));
const CITY_ID = 'sukamaju';
const env12 = A.actorEnv(save, CITY_ID, 12);   // siang + hujan (hari 62, window 10-13)
const env0 = A.actorEnv(save, CITY_ID, 0);     // malam, permintaan 0
const env12dry = { hour: 12, rain: false, demand: env12.demand };

check('E0 env fixture: jam 12 hujan & permintaan 1,1 (resto+kopi buka); jam 0 permintaan 0',
  env12.rain === true && near(env12.demand, 1.1, 1e-9) && env0.demand === 0 && env0.rain === false);

/* ---------- A. graf jalan, pintu, antrean ---------- */

// A1 — offset lane & trotoar persis aktor legacy (v2.js baris 94-99)
check('A1 lane/trotoar = offset legacy (2.82/3.18/3.82/4.18 · trotoar 2.64/3.36/3.64/4.36)',
  A.LANES['H+'].off === 2.82 && A.LANES['H-'].off === 3.18 &&
  A.LANES['V+'].off === 4.18 && A.LANES['V-'].off === 3.82 &&
  A.WALKS['S+'].off === 2.64 && A.WALKS['S-'].off === 3.36 &&
  A.WALKS['SV+'].off === 4.36 && A.WALKS['SV-'].off === 3.64);

// A2 — semua rute kendaraan menyusuri petak jalan (silang 15 petak)
let onRoad = true;
for (const r of A.ROUTES) {
  for (let k = 0; k <= 200; k++) {
    const p = A.routePoint(r, (r.len * k) / 200);
    if (!A.isRoad(Math.round(p[0]), Math.round(p[1]))) { onRoad = false; break; }
  }
}
check('A2 8 rute (4 lurus + 4 belok) selalu di petak jalan', A.ROUTES.length === 8 && onRoad);

// A3 — rute belok: masuk di lane asal, keluar di lane tujuan, arah benar
const turns = { 'H+>V+': ['H+', 'V+'], 'V+>H-': ['V+', 'H-'], 'V->H+': ['V-', 'H+'], 'H->V-': ['H-', 'V-'] };
let turnsOk = true;
for (const r of A.ROUTES) {
  if (!(r.id in turns)) continue;
  const [from, to] = turns[r.id];
  const start = A.routePoint(r, 1), end = A.routePoint(r, r.len - 1);
  const laneFrom = A.LANES[from], laneTo = A.LANES[to];
  const onFrom = laneFrom.axis === 'i' ? near(start[1], laneFrom.off, 1e-9) : near(start[0], laneFrom.off, 1e-9);
  const onTo = laneTo.axis === 'i' ? near(end[1], laneTo.off, 1e-9) : near(end[0], laneTo.off, 1e-9);
  const dStart = laneFrom.axis === 'i' ? laneFrom.dir : 0, dEnd = laneTo.axis === 'j' ? laneTo.dir : 0;
  if (!onFrom || !onTo || r.from !== from || r.to !== to) turnsOk = false;
  // arah awal & akhir sesuai lane
  const seg0 = [r.pts[1][0] - r.pts[0][0], r.pts[1][1] - r.pts[0][1]];
  const segN = [r.pts[r.pts.length - 1][0] - r.pts[r.pts.length - 2][0], r.pts[r.pts.length - 1][1] - r.pts[r.pts.length - 2][1]];
  if (Math.sign(seg0[laneFrom.axis === 'i' ? 0 : 1]) !== laneFrom.dir) turnsOk = false;
  if (Math.sign(segN[laneTo.axis === 'i' ? 0 : 1]) !== laneTo.dir) turnsOk = false;
  void dStart; void dEnd;
}
check('A3 rute belok: segmen awal di lane asal, akhir di lane tujuan, arah sesuai', turnsOk);

// A4 — portal spawn/despawn di luar grid (legacy ±0,9/±0,7)
const beyond = p => p[0] < -0.5 || p[0] > 7.5 || p[1] < -0.5 || p[1] > 7.5;
const portalOk = A.ROUTES.every(r => beyond(r.pts[0]) && beyond(r.pts[r.pts.length - 1]));
check('A4 portal rute di luar grid (±0,9 petak seperti legacy)', portalOk);

// A5 — pintu fixture: resto x1 & kopi x2 di trotoar selatan, gudang x23 di utara;
// antrean digeser dari fasad, kurir berhenti di lane sisi yang benar
const sysD = A.createActorSys(save, CITY_ID, 12);
const dx1 = sysD.doors.x1, dx2 = sysD.doors.x2, dx23 = sysD.doors.x23;
check('A5 pintu x1/x2 (S-) & gudang x23 (S+), lane kurir benar, kos bukan target',
  !!dx1 && dx1.line === 'S-' && near(dx1.door[0], 5) && near(dx1.door[1], 3.36) &&
  near(dx1.enter[0], 3) && dx1.dir === -1 && dx1.lane === 'H-' && near(dx1.drop[1], 3.18) &&
  !!dx2 && near(dx2.door[0], 4.8) && dx2.lane === 'H-' &&
  !!dx23 && dx23.line === 'S+' && dx23.lane === 'H+' && near(dx23.drop[1], 2.82) &&
  !sysD.doors.x24 && A.doorOf({ i: 0, j: 0 }, 'z', 'kos', 'gudang') === null);

// A6 — slot antrean: jarak 0,3 petak menjauhi arah datang
const s1 = A.slotPos(dx1, 1), s2 = A.slotPos(dx1, 2);
check('A6 slot antrean spacing 0,3 petak menjauhi arah datang (dir −1 → ke timur)',
  near(s1[1], 3.36) && near(s1[0] - dx1.door[0], 0.3) && near(s2[0] - s1[0], 0.3));

/* ---------- B. simulasi deterministik ---------- */

// B1 — pra-isi: kota langsung hidup; jam 0 tanpa pelanggan (permintaan 0)
const sys12 = A.createActorSys(save, CITY_ID, 12);
const sys0 = A.createActorSys(save, CITY_ID, 0);
check('B1 pra-isi: 4 kendaraan + pelanggan antre/dalam saat buka; malam tanpa pelanggan',
  sys12.veh.length === 4 && sys12.peds.some(p => p.biz) &&
  sys0.veh.length === 4 && !sys0.peds.some(p => p.biz));

// B2 — gerak dt: posisi maju
const sBefore = sys12.veh[0].s;
const pedBefore = sys12.peds[0].pt[0] + sys12.peds[0].pt[1];
for (let k = 0; k < 5; k++) A.stepActorSys(sys12, 0.1, env12);
const pedAfter = sys12.peds[0].pt[0] + sys12.peds[0].pt[1];
check('B2 gerak: kendaraan & pejalan maju setelah 0,5 dtk model',
  sys12.veh[0].s > sBefore && pedAfter !== pedBefore);

// B3 — satu jam animasi delta-time: langkah terpecah identik dengan langkah
// besar (tanpa interaksi; perbedaan hanya epsilon floating-point)
function isolated() {
  const s = A.createActorSys(save, CITY_ID, 12);
  s.veh.length = 1; s.peds.length = 0;
  s.timers = { traffic: 1e9, resident: 1e9, customer: 1e9 };
  return s;
}
const c1 = isolated(), c2 = isolated();
for (let k = 0; k < 20; k++) A.stepActorSys(c1, 0.05, env12);
for (let k = 0; k < 4; k++) A.stepActorSys(c2, 0.25, env12);
const v1 = A.actorView(c1)[0], v2 = A.actorView(c2)[0];
check('B3 dt terpecah (20×0,05) ≡ dt besar (4×0,25) — epsilon 1e-6 px',
  near(v1.x, v2.x, 1e-6) && near(v1.y, v2.y, 1e-6) && near(v1.alpha, v2.alpha, 1e-9));

// B4 — spawn/despawn: 120 dtk → ada aktor baru & aktor lama hilang, kap terjaga
const ids0 = new Set([...sys12.veh, ...sys12.peds].map(a => a.id));
for (let k = 0; k < 1200; k++) A.stepActorSys(sys12, 0.1, env12);
const ids1 = new Set([...sys12.veh, ...sys12.peds].map(a => a.id));
const gone = [...ids0].filter(i => !ids1.has(i)).length;
const added = [...ids1].filter(i => !ids0.has(i)).length;
check('B4 spawn/despawn 120 dtk (' + gone + ' hilang, ' + added + ' baru), MAX_VEH terjaga',
  gone >= 1 && added >= 1 && sys12.veh.length <= 9);

// B5 — car-follow: kendaraan belakang mengerem, gap minimal terjaga
const follow = isolated();
follow.veh = [
  { ...follow.veh[0], id: 101, cls: 'truck', w: 48, s: 300, v: 20.5, cruise: 20.5, state: 'drive', drop: undefined },
  { ...follow.veh[0], id: 102, cls: 'truck', w: 48, s: 270, v: 20.5, cruise: 20.5, state: 'drive', drop: undefined },
];
follow.veh[0].route = A.ROUTES[0]; follow.veh[1].route = A.ROUTES[0];
let minGap = 1e9;
for (let k = 0; k < 50; k++) {
  A.stepActorSys(follow, 0.1, env12);
  minGap = Math.min(minGap, follow.veh[0].s - follow.veh[1].s);
}
check('B5 car-follow: tidak pernah menempel (gap min ' + minGap.toFixed(1) + ' px ≥ 15,5)',
  minGap >= 15.5 && follow.veh[0].s > 300);

// B6 — persimpangan: H menunggu V yang sedang melintas, lalu jalan lagi
const cross = isolated();
const rV = A.ROUTES.find(r => r.id === 'V+'), rH = A.ROUTES.find(r => r.id === 'H+');
const angkot = { id: 201, role: 'veh', cls: 'angkot', w: 46, state: 'drive', timer: 0, alpha: 1, phase: 0, walked: 0, route: rV, s: 3.9 * 55.901699, v: 18.2, cruise: 18.2, pt: [0, 0] };
const truck = { id: 202, role: 'veh', cls: 'truck', w: 48, state: 'drive', timer: 0, alpha: 1, phase: 0, walked: 0, route: rH, s: 3.2 * 55.901699 - 0.9 * 55.901699 + 0.9 * 55.901699, v: 20.5, cruise: 20.5, pt: [0, 0] };
truck.s = (3.2 + 0.9) * 55.901699;
cross.veh = [angkot, truck];
let sawWait = false, violation = false, resumedAfter = false;
for (let k = 0; k < 400; k++) {
  A.stepActorSys(cross, 0.1, env12);
  const ti = A.routePoint(rH, truck.s), aj = A.routePoint(rV, angkot.s);
  const blocker = aj[1] > 2.5 && aj[1] < 3.5;
  if (blocker && ti[0] >= 3.5 && ti[0] <= 4.5) violation = true;   // masuk kotak saat V melintas
  if (blocker && ti[0] > 3.4 && ti[0] < 3.5 && truck.v === 0) sawWait = true;
  if (ti[0] > 3.7) { resumedAfter = true; break; }
}
check('B6 persimpangan: truk H menunggu angkot V di kotak persimpangan lalu lanjut',
  sawWait && !violation && resumedAfter);

// B7 — kurir logistik kini PER PENGIRIMAN NYATA (fase 5.3 langkah 2,
// bukan target dekoratif round-robin): spawnDelivery per target →
// berkendara → bongkar muat → delivered/cargo tercatat per target;
// TANPA pengiriman tidak ada kurir bongkar muat sama sekali.
const sysL = A.createActorSys(save, CITY_ID, 12);
A.spawnDelivery(sysL, 'x23', 80);      // produksi/panen → gudang
A.spawnDelivery(sysL, 'x1', 180);      // logistik gudang → resto
for (let k = 0; k < 2400; k++) A.stepActorSys(sysL, 0.1, env12);
const del = sysL.ops.delivered;
check('B7 kurir per pengiriman NYATA: x23 ' + (del.x23 || 0) + ' kiriman/80 porsi · x1 ' + (del.x1 || 0) + ' kiriman/180 porsi (bongkar muat tercatat per target)',
  (del.x23 || 0) >= 1 && (del.x1 || 0) >= 1
  && (sysL.ops.cargo.x23 || 0) >= 80 && (sysL.ops.cargo.x1 || 0) >= 180);

check('B7b tanpa pengiriman → TIDAK ada kurir bongkar muat (timer dekoratif dihapus)',
  (() => {
    const s = A.createActorSys(save, CITY_ID, 12);
    for (let k = 0; k < 2400; k++) A.stepActorSys(s, 0.1, env12);
    return Object.values(s.ops.delivered).every(n => n === 0)
      && !s.veh.some(v => v.drop);
  })());

// B8 — pelanggan non-dekoratif: antre → masuk → belanja → pulang, kapasitas
// katalog terjaga (resto cap 14 → dalam 4; kopi cap 10 → dalam 3)
const ops = sysL.ops;
const maxInside = Object.values(ops.inside).reduce((m, v) => Math.max(m, v), 0);
let queueSeen = 0;
const sysQ = A.createActorSys(save, CITY_ID, 12);
for (let k = 0; k < 2400; k++) {
  A.stepActorSys(sysQ, 0.1, env12);
  queueSeen = Math.max(queueSeen, (sysQ.queues.x1 || []).length + (sysQ.queues.x2 || []).length);
}
check('B8 pelanggan: served x1=' + (ops.served.x1 || 0) + ' x2=' + (ops.served.x2 || 0) +
  ', di dalam ≤ kapasitas katalog (' + maxInside + '), antrean pernah ≥ 2 (' + queueSeen + ')',
  (ops.served.x1 || 0) >= 3 && (ops.served.x2 || 0) >= 3 && maxInside <= 4 && queueSeen >= 2);

// B9 — invariant posisi: SEMUA kaki aktor hanya di petak jalan (tidak menembus
// gedung); pejalan di strip trotoar (offset ≥ 0,3 dari tengah), bukan di lane
const sysR = A.createActorSys(save, CITY_ID, 12);
let roadOk = true, walkOk = true;
for (let k = 0; k < 2400; k++) {
  A.stepActorSys(sysR, 0.1, env12);
  if (k % 20 !== 0) continue;
  for (const v of sysR.veh) {
    if (!v.route) continue;
    const p = A.routePoint(v.route, v.s);
    if (!A.isRoad(Math.round(p[0]), Math.round(p[1]))) roadOk = false;
  }
  for (const p of sysR.peds) {
    if (p.state === 'gone' || p.state === 'inside') continue;
    if (!A.isRoad(Math.round(p.pt[0]), Math.round(p.pt[1]))) roadOk = false;
    const offH = Math.abs(p.pt[1] - 3), offV = Math.abs(p.pt[0] - 4);
    // horizontal: strip trotoar |j−3| ≥ 0,3; vertikal: |i−4| ≥ 0,3
    if (p.pt[1] < 5 && p.pt[1] > 1 && offH < 0.29 && offV > 0.5) walkOk = false;
    if (p.pt[0] < 5 && p.pt[0] > 1 && offV < 0.29 && offH > 0.5) walkOk = false;
  }
}
check('B9 semua aktor hanya di jalan/trotoar — tidak menembus gedung & tidak di lane kendaraan',
  roadOk && walkOk);

// B10 — malam: tanpa pelanggan baru & spawn lebih tipis (jam 0 vs jam 12)
const night = A.createActorSys(save, CITY_ID, 0);
const nidN0 = night.nid;
for (let k = 0; k < 600; k++) A.stepActorSys(night, 0.1, env0);
const nightCust = night.peds.filter(p => p.biz).length;
const day = A.createActorSys(save, CITY_ID, 12);
const nidD0 = day.nid;
for (let k = 0; k < 600; k++) A.stepActorSys(day, 0.1, env12);
check('B10 malam: 0 pelanggan baru; spawn siang (' + (day.nid - nidD0) + ') > 2× malam (' + (night.nid - nidN0) + ')',
  nightCust === 0 && (day.nid - nidD0) > 2 * (night.nid - nidN0));

// B11 — hujan: pejalan memakai payung & lebih sedikit berjalan
const wet = A.actorView(sysL).filter(v => v.key === 'payung').length;
const dry = A.createActorSys(save, CITY_ID, 12);
for (let k = 0; k < 1200; k++) A.stepActorSys(dry, 0.1, env12dry);
const dryUmb = A.actorView(dry).filter(v => v.key === 'payung').length;
const resWet = sysL.peds.filter(p => !p.biz).length;
const resDry = dry.peds.filter(p => !p.biz).length;
check('B11 hujan: payung nyala (' + wet + ' sprite, cerah ' + dryUmb + '), pejalan menipis (' + resWet + ' < ' + resDry + ')',
  wet > 0 && dryUmb === 0 && resWet < resDry);

// B12 — determinisme penuh: state & jadwal dt sama → dunia identik
const det1 = A.createActorSys(save, CITY_ID, 12);
const det2 = A.createActorSys(save, CITY_ID, 12);
for (let k = 0; k < 1200; k++) { A.stepActorSys(det1, 0.1, env12); A.stepActorSys(det2, 0.1, env12); }
const norm = s => JSON.stringify(A.actorView(s).map(v => [v.id, v.key, +v.x.toFixed(4), +v.y.toFixed(4), v.flip, +v.alpha.toFixed(4)]));
check('B12 determinisme: dua dunia dari seed sama & jadwal sama → snapshot identik',
  norm(det1) === norm(det2));

// B13 — fase 9 gerak halus: kendaraan dari DIAM menambah kecepatan bertahap
// (bukan melompat ke kecepatan jelajah), lalu mencapai jelajah dalam ±0,6 dtk.
{
  const acc = isolated();
  acc.veh = [{ ...acc.veh[0], id: 301, cls: 'truck', w: 48, s: 40, v: 0, cruise: 20.5, state: 'drive', drop: undefined }];
  acc.veh[0].route = A.ROUTES[0];
  A.stepActorSys(acc, 0.1, env12);
  const v1 = acc.veh[0].v;
  for (let k = 0; k < 9; k++) A.stepActorSys(acc, 0.1, env12);
  const v10 = acc.veh[0].v;
  check('B13 akselerasi halus: setelah 0,1 dtk v=' + v1.toFixed(2) + ' (< 30% jelajah), setelah 1 dtk v=' + v10.toFixed(2) + ' (= jelajah 20,5)',
    v1 > 0 && v1 < 20.5 * 0.3 && Math.abs(v10 - 20.5) < 1e-6);
}

// B14 — fase 9 belokan melengkung: titik TAMPILAN di sepanjang rute belok
// kontinu (tanpa lompatan) dan tetap dekat polyline asli (≤ radius tikungan).
{
  let maxStep = 0, maxDev = 0, turns = 0;
  for (const r of A.ROUTES) {
    if (r.pts.length < 3) continue;
    turns++;
    let prev = A.smoothRoutePoint(r, 0);
    for (let k = 1; k <= 400; k++) {
      const s = (r.len * k) / 400;
      const p = A.smoothRoutePoint(r, s), q = A.routePoint(r, s);
      const step = Math.hypot(p[0] - prev[0], p[1] - prev[1]);
      maxStep = Math.max(maxStep, step);
      maxDev = Math.max(maxDev, Math.hypot(p[0] - q[0], p[1] - q[1]));
      prev = p;
    }
  }
  check('B14 belokan melengkung: ' + turns + ' rute belok · langkah tampilan maks ' + maxStep.toFixed(3) + ' petak · simpangan maks ' + maxDev.toFixed(3) + ' petak (≤ 0,3)',
    turns >= 4 && maxStep < 0.08 && maxDev > 0 && maxDev <= 0.3);
}

console.log('kesimpulan:', failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
process.exit(failed ? 1 : 0);
