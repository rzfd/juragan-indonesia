// Fase 3 — living world: model aktor murni (traffic, pejalan, pelanggan,
// kurir) di atas model dunia fase 2 (src/ts/world.ts) — TANPA DOM/Pixi.
//
// Prinsip (spec §Living world + ROADMAP fase 3):
// - SATU jam animasi delta-time: gerak hanya maju lewat stepActorSys(dt);
//   RNG seeded dikonsumsi HANYA saat kejadian (spawn/belanja/despawn),
//   bukan per frame → langkah dt terpecah identik dengan satu langkah
//   besar pada rantai tanpa interaksi (diuji tests/actors.test.js B3).
// - Graf jalan: silang legacy (isRoad j===3 ∪ i===4), lane terpisah offset
//   persis aktor legacy (2.82/3.18/3.82/4.18 — v2.js baris 94-99), portal
//   spawn/despawn di tepi peta dengan fade (semantik legacy, dipakai juga
//   rute belok lewat persimpangan).
// - Aktor BUKAN dekoratif (KNOWN-ISSUES #9): pelanggan antre-masuk-keluar
//   digerakkan kurva permintaan katalog asli (CURVE × jam buka T.hours);
//   kurir kini digerakkan PENGIRIMAN NYATA (fase 5.3 langkah 2 — sebelumnya
//   target dekoratif round-robin): simHour mencatat pengiriman per jam
//   (logistik gudang→restoran, produksi/panen → gudang) lewat jurnal
//   src/ts/economy.ts Shipment, lapisan aplikasi memanggil spawnDelivery
//   per pengiriman → kurir berkendara → bongkar muat tercatat per target
//   (ops.delivered/cargo). Tanpa pengiriman nyata TIDAK ada kurir bongkar
//   muat; motor kurir yang sekadar lewat tetap lalu-lalang ambient.
// - Cuaca & jam menggerakkan densitas: hujan menipiskan pejalan (dan
//   menyalakan payung), malam menipiskan lalu lintas, jam sibuk menaikkan.
// Modul ini TIDAK masuk ts-bundle legacy (diimpor Vite/test terpisah).

import type { BizId, Category, CityId, SaveState } from './types';
import { CURVE, T } from './data';
import { GRID, TH, TW, cityItems, raining, tpos } from './world';

// Uji & renderer memakai geometri jalan langsung dari satu sumber (world.ts).
export { GRID, isRoad } from './world';

/** Kurva permintaan per kategori (Produksi memang tanpa kurva). */
const curveAt = (cat: Category, h: number): number => {
  const arr = (CURVE as unknown as Record<Category, number[]>)[cat];
  return arr ? arr[h] || 0 : 0;
};

/* ---------- geometri lane & trotoar (legacy v2.js baris 94-99) ---------- */

export const ROAD_H = 3;      // baris jalan horizontal (isRoad j===3)
export const ROAD_V = 4;      // kolom jalan vertikal (isRoad i===4)
export const LANE_OFF = .18;  // offset lane dari tengah jalan → 2.82/3.18/3.82/4.18
export const WALK_OFF = .36;  // offset trotoar dari tengah jalan → 2.64/3.36/3.64/4.36
export const PORTAL = .9;     // portal kendaraan di luar grid (legacy −0.9/7.9)
export const PORTAL_PED = .7; // portal pejalan (legacy −0.7/7.7)

/** Kotak persimpangan (tile-space) — kendaraan saling mengalah di sini. */
export const BOX = { i0: 3.5, i1: 4.5, j0: 2.5, j1: 3.5 } as const;

export type LaneId = 'H+' | 'H-' | 'V+' | 'V-';
export interface Lane { axis: 'i' | 'j'; dir: 1 | -1; off: number; family: 'H' | 'V' }
export const LANES: Record<LaneId, Lane> = {
  'H+': { axis: 'i', dir: 1, off: ROAD_H - LANE_OFF, family: 'H' },
  'H-': { axis: 'i', dir: -1, off: ROAD_H + LANE_OFF, family: 'H' },
  'V+': { axis: 'j', dir: 1, off: ROAD_V + LANE_OFF, family: 'V' },
  'V-': { axis: 'j', dir: -1, off: ROAD_V - LANE_OFF, family: 'V' },
};

export type WalkId = 'S+' | 'S-' | 'SV+' | 'SV-';
export interface WalkLine { axis: 'i' | 'j'; off: number; dir: 1 | -1 }
/** Trotoar: strip tepi petak jalan (legacy staf 2.64 / bos 3.36). */
export const WALKS: Record<WalkId, WalkLine> = {
  'S+': { axis: 'i', off: ROAD_H - WALK_OFF, dir: 1 },
  'S-': { axis: 'i', off: ROAD_H + WALK_OFF, dir: -1 },
  'SV+': { axis: 'j', off: ROAD_V + WALK_OFF, dir: 1 },
  'SV-': { axis: 'j', off: ROAD_V - WALK_OFF, dir: -1 },
};

/** Lane trotoar ↔ lane kendaraan untuk berhenti kurir. */
const WALK_LANE: Record<WalkId, LaneId> = { 'S+': 'H+', 'S-': 'H-', 'SV+': 'V+', 'SV-': 'V-' };

/* ---------- katalog aktor (lebar & kecepatan dari durasi legacy) ---------- */
/* Kecepatan world-px/dtk dihitung dari durasi rute legacy v2.js baris
 * 94-99: truck 24 dtk, kurir 19, angkot 27, motor 21 sepanjang 8,8 petak
 * (±492 px) → 20,5 / 25,9 / 18,2 / 23,4 px/dtk. Pejalan 55/61 dtk → 8,5/7,7. */

export const VEH = {
  motor: { w: 28, speed: 23.4 },
  kurir: { w: 29, speed: 25.9 },
  angkot: { w: 46, speed: 18.2 },
  truck: { w: 48, speed: 20.5 },
} as const;
export type VehClass = keyof typeof VEH;

export const PED = { staf: { w: 15, speed: 8.5 }, bos: { w: 15, speed: 7.7 } } as const;
export type PedClass = keyof typeof PED;

/** Pejalan saat hujan: sprite `payung` (orang berpayung — aset pack aktor). */
export const UMBRELLA = { key: 'payung', w: 20 } as const;

/* ---------- rute ---------- */

export interface Route {
  id: string;
  from: LaneId;
  to: LaneId;                // from===to → lurus; beda → belok lewat persimpangan
  pts: [number, number][];   // polyline tile-space
  cum: number[];              // panjang kumulatif world-px (cum[0]=0)
  len: number;
}

/** Jarak world-px antar dua titik tile-space (delta tpos yang sebenarnya). */
const wdist = (a: [number, number], b: [number, number]): number =>
  Math.hypot(((b[0] - a[0]) - (b[1] - a[1])) * TW / 2, ((b[0] - a[0]) + (b[1] - a[1])) * TH / 2);

/** Skala px per satung petak sepanjang sumbu lane (i maupun j sama: 55,9). */
const TILE_PX = wdist([0, 0], [1, 0]);

const mkRoute = (id: string, from: LaneId, to: LaneId, pts: [number, number][]): Route => {
  const cum = [0];
  for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + wdist(pts[k - 1], pts[k]));
  return { id, from, to, pts, cum, len: cum[cum.length - 1] };
};

const E = GRID - 1 + PORTAL; // 7.9 — portal timur/selatan (legacy)

/** 4 rute lurus + 4 rute belok (satu belokan per lane masuk). */
export const ROUTES: Route[] = [
  // lurus — jalur & arah persis aktor legacy
  mkRoute('H+', 'H+', 'H+', [[-PORTAL, LANES['H+'].off], [E, LANES['H+'].off]]),
  mkRoute('H-', 'H-', 'H-', [[E, LANES['H-'].off], [-PORTAL, LANES['H-'].off]]),
  mkRoute('V+', 'V+', 'V+', [[LANES['V+'].off, -PORTAL], [LANES['V+'].off, E]]),
  mkRoute('V-', 'V-', 'V-', [[LANES['V-'].off, E], [LANES['V-'].off, -PORTAL]]),
  // belok — sudut dipotong diagonal 2×LANE_OFF supaya belokan terbaca halus
  mkRoute('H+>V+', 'H+', 'V+', [
    [-PORTAL, LANES['H+'].off],
    [LANES['V+'].off - 2 * LANE_OFF, LANES['H+'].off],
    [LANES['V+'].off, LANES['H+'].off + 2 * LANE_OFF],
    [LANES['V+'].off, E],
  ]),
  mkRoute('V+>H-', 'V+', 'H-', [
    [LANES['V+'].off, -PORTAL],
    [LANES['V+'].off, LANES['H-'].off - 2 * LANE_OFF],
    [LANES['V+'].off - 2 * LANE_OFF, LANES['H-'].off],
    [-PORTAL, LANES['H-'].off],
  ]),
  mkRoute('V->H+', 'V-', 'H+', [
    [LANES['V-'].off, E],
    [LANES['V-'].off, LANES['H+'].off + 2 * LANE_OFF],
    [LANES['V-'].off + 2 * LANE_OFF, LANES['H+'].off],
    [E, LANES['H+'].off],
  ]),
  mkRoute('H->V-', 'H-', 'V-', [
    [E, LANES['H-'].off],
    [LANES['V-'].off + 2 * LANE_OFF, LANES['H-'].off],
    [LANES['V-'].off, LANES['H-'].off - 2 * LANE_OFF],
    [LANES['V-'].off, -PORTAL],
  ]),
];

/**
 * Fase 9 (gerak halus) — titik TAMPILAN kendaraan: sama dengan routePoint,
 * tetapi di dekat sudut polyline (±CORNER_R) posisinya mengikuti kurva
 * Bézier kuadrat sehingga belokan melengkung, bukan patah. Logika simulasi
 * (car-follow, persimpangan, titik kiriman) tetap memakai routePoint.
 */
export function smoothRoutePoint(r: Route, s: number): [number, number] {
  for (let k = 1; k < r.pts.length - 1; k++) {
    const c = r.cum[k];
    if (Math.abs(s - c) >= CORNER_R) continue;
    const R = Math.min(CORNER_R, c - r.cum[k - 1], r.cum[k + 1] - c);
    if (R <= 0 || Math.abs(s - c) >= R) break;
    const A = routePoint(r, c - R), B = routePoint(r, c + R), C = r.pts[k];
    const t = (s - (c - R)) / (2 * R), u = 1 - t;
    return [u * u * A[0] + 2 * u * t * C[0] + t * t * B[0], u * u * A[1] + 2 * u * t * C[1] + t * t * B[1]];
  }
  return routePoint(r, s);
}

export function routePoint(r: Route, s: number): [number, number] {
  const d = Math.max(0, Math.min(r.len, s));
  let k = 1;
  while (k < r.cum.length - 1 && r.cum[k] < d) k++;
  const t = (d - r.cum[k - 1]) / Math.max(1e-9, r.cum[k] - r.cum[k - 1]);
  return [
    r.pts[k - 1][0] + (r.pts[k][0] - r.pts[k - 1][0]) * t,
    r.pts[k - 1][1] + (r.pts[k][1] - r.pts[k - 1][1]) * t,
  ];
}

/** Indeks segmen untuk posisi s (segmen 0 = pts[0]→pts[1]). */
export function routeSeg(r: Route, s: number): number {
  const d = Math.max(0, Math.min(r.len, s));
  let k = 1;
  while (k < r.cum.length - 1 && r.cum[k] < d) k++;
  return k - 1;
}

/** Lane (untuk car-follow) dan family (untuk persimpangan) di segmen kini. */
export function laneAtSeg(r: Route, seg: number): LaneId {
  return r.pts.length === 2 || seg < r.pts.length - 2 ? r.from : r.to;
}
export type SegFamily = 'H' | 'V' | 'X';
export function familyAtSeg(r: Route, seg: number): SegFamily {
  if (r.from === r.to) return LANES[r.from].family;
  return seg === 0 || seg === r.pts.length - 2 ? LANES[seg === 0 ? r.from : r.to].family : 'X';
}

/** Gap world-px ke kendaraan di depan pada lane sama (negatif = di belakang). */
function laneGap(lane: LaneId, self: [number, number], other: [number, number]): number {
  const ax = lane[0] === 'H' ? 0 : 1;                 // sumbu maju lane
  const sgn = lane[1] === '+' ? 1 : -1;
  return (other[ax] - self[ax]) * sgn * TILE_PX;
}

const inBox = (p: [number, number]): boolean =>
  p[0] > BOX.i0 && p[0] < BOX.i1 && p[1] > BOX.j0 && p[1] < BOX.j1;

/* ---------- pintu/antrean bisnis & gudang ---------- */

export interface DoorInfo {
  id: string;                 // id entitas (biz / aset gudang)
  type: string;
  kind: 'biz' | 'gudang';
  line: WalkId;                // trotoar tempat antrean berdiri
  door: [number, number];      // slot antrean 0 (tile-space)
  enter: [number, number];     // titik "masuk pintu" — melangkah ke belakang fasad
  dir: 1 | -1;                 // arah datang pelanggan (+1 dari barat)
  lane: LaneId;                // lane kurir berhenti
  drop: [number, number];      // titik henti kurir di lane
}

/**
 * Titik layanan entitas di tepi jalan. Pintu digeser 2 petak ke arah
 * pusat peta supaya ANTREAN tidak tertutup fasad gedung baris depan
 * (pemain tetap melihat pelanggan berkumpul); "masuk" = pelanggan
 * berjalan melintas fasad lalu tak ter-render (di dalam).
 * Entitas tidak bersebelahan jalan → null (bukan target aktor).
 */
export function doorOf(tile: { i: number; j: number }, id: string, type: string, kind: 'biz' | 'gudang'): DoorInfo | null {
  let line: WalkId, axisCoord: number;
  if (Math.abs(tile.j - ROAD_H) === 1) {
    line = tile.j > ROAD_H ? 'S-' : 'S+';
    axisCoord = tile.i;
  } else if (Math.abs(tile.i - ROAD_V) === 1) {
    line = tile.i > ROAD_V ? 'SV+' : 'SV-';
    axisCoord = tile.j;
  } else return null;
  const w = WALKS[line];
  let doorA = axisCoord + (axisCoord <= 3.5 ? 2 : -2);
  // jauhi band persimpangan (jalan menyilang ±0.8 petak)
  const lo = w.axis === 'i' ? 3.2 : 2.2, hi = w.axis === 'i' ? 4.8 : 3.8;
  if (doorA > lo && doorA < hi) doorA = axisCoord <= 3.5 ? hi : lo;
  doorA = Math.max(.8, Math.min(GRID - .8, doorA));
  const dir: 1 | -1 = doorA > axisCoord ? -1 : 1;
  const door: [number, number] = w.axis === 'i' ? [doorA, w.off] : [w.off, doorA];
  const enter: [number, number] = w.axis === 'i' ? [axisCoord, w.off] : [w.off, axisCoord];
  const lane = WALK_LANE[line];
  const drop: [number, number] = w.axis === 'i' ? [doorA, LANES[lane].off] : [LANES[lane].off, doorA];
  return { id, type, kind, line, door, enter, dir, lane, drop };
}

/** Posisi slot-k antrean: menjauhi arah datang, jarak antar 0,3 petak. */
export function slotPos(d: DoorInfo, k: number): [number, number] {
  const w = WALKS[d.line];
  const step = -.3 * d.dir;
  const a = d.door[w.axis === 'i' ? 0 : 1] + step * k;
  return w.axis === 'i' ? [a, w.off] : [w.off, a];
}

/* ---------- lingkungan (jam/cuaca/permintaan) ---------- */

export interface ActorEnv { hour: number; rain: boolean; demand: number }

/** Permintaan visual: Σ kurva permintaan bisnis shop yang buka jam ini. */
export function actorEnv(state: Pick<SaveState, 'biz' | 'day' | 'wseed'>, city: CityId, hour: number): ActorEnv {
  let demand = 0;
  for (const b of state.biz) {
    if (b.city !== city) continue;
    const def = T[b.type];
    if (def.kind !== 'shop') continue;
    const [o, c] = def.hours;
    if (hour < o || hour >= c) continue;
    demand += curveAt(def.cat, hour);
  }
  const wseed = typeof state.wseed === 'number' ? state.wseed : 7;
  return { hour, rain: raining(state.day, hour, wseed), demand };
}

/* ---------- sistem aktor ---------- */

export type ActorState = 'drive' | 'wait' | 'load' | 'walk' | 'queue' | 'toenter' | 'inside' | 'leave' | 'gone';

export interface Actor {
  id: number;
  role: 'veh' | 'ped';
  cls: VehClass | PedClass;
  w: number;                  // lebar sprite dunia
  state: ActorState;
  timer: number;
  alpha: number;
  phase: number;              // offset bob seeded
  walked: number;             // px sejak spawn (fade-in)
  // veh
  route?: Route;
  s: number;                  // progres world-px sepanjang rute
  v: number;                  // kecepatan kini
  cruise: number;
  drop?: { door: DoorInfo; at: number; cargo?: number };
  // ped
  line?: WalkId;
  pt: [number, number];       // kaki, tile-space
  dest?: [number, number];
  biz?: string;               // pelanggan: id bisnis tujuan
  door?: DoorInfo;
  exitPt?: [number, number];  // portal pulang
}

export interface ActorSys {
  t: number;
  seed: number;
  nid: number;
  env: ActorEnv;
  veh: Actor[];
  peds: Actor[];
  queues: Record<string, number[]>;  // bizId → id pelanggan berurut (slot = indeks)
  ops: { served: Record<string, number>; inside: Record<string, number>; delivered: Record<string, number>; cargo: Record<string, number> };
  doors: Record<string, DoorInfo>;   // target pelanggan (shop) + kurir (gudang+biz)
  timers: { traffic: number; resident: number; customer: number };
  /** Skala densitas AMBIENT fase 8 (kualitas adaptif — src/ts/quality.ts):
   *  1/undefined = penuh (PERILAKU IDENTIK bila tak diisi — penjaga
   *  tests/quality.test.js A1); < 1 = spawn kendaraan/pejalan ambient
   *  lebih jarang (interval dibagi q). Pelanggan, antrean, dan kurir
   *  pengiriman TIDAK tersentuh — semuanya representasi sim. */
  q?: number;
}

const MAX_VEH = 9, MAX_RESIDENT = 10, MAX_CUSTOMER = 12;
const FOLLOW_DIST = 42, MIN_GAP = 16;   // px
/** Fase 9 (gerak halus) — kecepatan NAIK bertahap: kendaraan butuh ±0,6 dtk
 *  dari diam ke kecepatan jelajah (spec "acceleration/braking"). Kecepatan
 *  TURUN tetap seketika = rem keselamatan, jadi jarak ikut & antre di
 *  persimpangan tetap terjamin persis seperti sebelumnya. */
const ACCEL_PER_S = 1.6;
/** Radius pembulatan tikungan tampilan (world-px) — hanya visual. */
const CORNER_R = 16;
const LOAD_S = 3, SHOP_S = 10;
const TRAFFIC_BASE = 6, RESIDENT_BASE = 9, CUSTOMER_BASE = 7;

const residentCount = (sys: ActorSys): number => sys.peds.reduce((n, p) => n + (p.biz ? 0 : 1), 0);
const customerCount = (sys: ActorSys): number => sys.peds.reduce((n, p) => n + (p.biz ? 1 : 0), 0);

const rnd = (sys: ActorSys): number => {
  sys.seed = (sys.seed * 16807) % 2147483647;
  return (sys.seed - 1) / 2147483646;
};

const smooth = (t: number): number => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
/** Fade portal legacy: mulus 8% di kedua ujung rute (v2.js baris 145). */
const fadeAlpha = (t: number): number => smooth(t / .08) * smooth((1 - t) / .08);

/* densitas per jam/cuaca (spec: time & weather affect traffic/demand) */
const trafficFactor = (h: number): number =>
  (h < 5 || h >= 22) ? .35 : ((h >= 7 && h < 9) || (h >= 17 && h < 19)) ? 1.6 : 1;
const pedFactor = (h: number): number => (h < 5 || h >= 22) ? .3 : 1;

function buildDoors(state: Pick<SaveState, 'biz' | 'assets'>, city: CityId): Record<string, DoorInfo> {
  const doors: Record<string, DoorInfo> = {};
  for (const it of cityItems(state, city)) {
    if (!it.o.tile) continue;
    if (it.kind === 'aset' && it.t !== 'gudang') continue;   // kos/lahan bukan target logistik
    const d = doorOf(it.o.tile, it.o.id, it.t, it.kind === 'biz' ? 'biz' : 'gudang');
    if (d) doors[it.o.id] = d;
  }
  return doors;
}

/** Bisnis shop buka di jam h (kurva > 0) — kandidat pelanggan. */
function openShops(sys: ActorSys, env: ActorEnv): DoorInfo[] {
  return Object.values(sys.doors).filter(d => {
    if (d.kind !== 'biz') return false;
    const def = T[d.type as BizId];
    if (!def || def.kind !== 'shop') return false;
    const [o, c] = def.hours;
    return env.hour >= o && env.hour < c && curveAt(def.cat, env.hour) > 0;
  });
}

/** Buat sistem aktor dari state — kota langsung "hidup" (aktor pra-isi). */
export function createActorSys(state: Pick<SaveState, 'biz' | 'assets' | 'day' | 'wseed' | 'seed'>, city: CityId, hour: number): ActorSys {
  const sys: ActorSys = {
    t: 0,
    seed: ((typeof state.seed === 'number' ? state.seed : 1) % 2147483646) || 1,
    nid: 1,
    env: actorEnv(state, city, hour),
    veh: [], peds: [],
    queues: {},
    ops: { served: {}, inside: {}, delivered: {}, cargo: {} },
    doors: buildDoors(state, city),
    timers: { traffic: 2.5, resident: 1.5, customer: 3 },
  };

  // kendaraan pra-isi di 4 rute lurus (offset negatif ala legacy: kota
  // sudah hidup sebelum frame pertama, spawn tetap lewat portal).
  const vehPool: VehClass[] = ['truck', 'motor', 'angkot', 'kurir'];
  for (let k = 0; k < 4; k++) {
    const route = ROUTES[k];
    const cls = vehPool[k];
    const s = route.len * (.15 + .55 * rnd(sys));
    sys.veh.push({
      id: sys.nid++, role: 'veh', cls, w: VEH[cls].w, state: 'drive', timer: 0,
      alpha: 1, phase: rnd(sys) * 6.28, walked: 0,
      route, s, v: VEH[cls].speed, cruise: VEH[cls].speed * (.92 + .16 * rnd(sys)),
      pt: [0, 0],
    });
  }
  // pejalan pra-isi (resident) — jam 0 tak ada pelanggan (permintaan 0).
  for (let k = 0; k < 2; k++) {
    const line: WalkId = (['S+', 'S-'] as WalkId[])[k];
    const w = WALKS[line];
    const cls: PedClass = k ? 'bos' : 'staf';
    const a0 = -PORTAL_PED, a1 = GRID - 1 + PORTAL_PED;
    const f = .2 + .5 * rnd(sys);
    sys.peds.push({
      id: sys.nid++, role: 'ped', cls, w: PED[cls].w, state: 'walk', timer: 0,
      alpha: 1, phase: rnd(sys) * 6.28, walked: 999,
      s: 0, v: 0, cruise: PED[cls].speed * (.92 + .16 * rnd(sys)),
      line,
      pt: w.axis === 'i' ? [a0 + (a1 - a0) * f, w.off] : [w.off, a0 + (a1 - a0) * f],
      dest: w.axis === 'i' ? [a1, w.off] : [w.off, a1],
    });
  }
  if (sys.env.demand > 0) {
    const shops = openShops(sys, sys.env);
    for (const d of shops.slice(0, 2)) {
      // satu antre di slot 0, satu dalam (ops langsung terlihat)
      sys.queues[d.id] = [sys.nid];
      sys.peds.push({
        id: sys.nid++, role: 'ped', cls: 'staf', w: PED.staf.w, state: 'queue', timer: 0,
        alpha: 1, phase: rnd(sys) * 6.28, walked: 999,
        s: 0, v: 0, cruise: PED.staf.speed,
        line: d.line,
        pt: [d.door[0], d.door[1]], biz: d.id, door: d, exitPt: portalOf(d.line, d.dir),
      });
      if (shops.indexOf(d) === 0) {
        sys.ops.inside[d.id] = (sys.ops.inside[d.id] || 0) + 1;
        sys.peds.push({
          id: sys.nid++, role: 'ped', cls: 'bos', w: PED.bos.w, state: 'inside', timer: 4,
          alpha: 0, phase: rnd(sys) * 6.28, walked: 999,
          s: 0, v: 0, cruise: PED.bos.speed,
          line: d.line,
          pt: [d.enter[0], d.enter[1]], biz: d.id, door: d, exitPt: portalOf(d.line, d.dir),
        });
      }
    }
  }
  return sys;
}

/** Portal masuk pada trotoar sesuai arah datang. */
function portalOf(line: WalkId, dir: 1 | -1): [number, number] {
  const w = WALKS[line];
  const a = dir === 1 ? -PORTAL_PED : GRID - 1 + PORTAL_PED;
  return w.axis === 'i' ? [a, w.off] : [w.off, a];
}

/* ---------- spawner (kejadian — RNG hanya dikonsumsi di sini) ---------- */

function spawnVeh(sys: ActorSys): boolean {
  if (sys.veh.length >= MAX_VEH) return false;
  const r = ROUTES[Math.floor(rnd(sys) * ROUTES.length)];
  for (const o of sys.veh) if (o.route && o.route.id === r.id && o.s < 42) return false; // portal ramai
  const pool: VehClass[] = ['motor', 'motor', 'motor', 'angkot', 'angkot', 'truck', 'kurir'];
  const cls = pool[Math.floor(rnd(sys) * pool.length)];
  sys.veh.push({
    id: sys.nid++, role: 'veh', cls, w: VEH[cls].w, state: 'drive', timer: 0,
    alpha: 1, phase: rnd(sys) * 6.28, walked: 0,
    route: r, s: 0, v: 0, cruise: VEH[cls].speed * (.92 + .16 * rnd(sys)),
    pt: [0, 0],
  });
  return true;
}

function spawnResident(sys: ActorSys): boolean {
  if (residentCount(sys) >= MAX_RESIDENT) return false;
  const lines = Object.keys(WALKS) as WalkId[];
  const line = lines[Math.floor(rnd(sys) * lines.length)];
  const w = WALKS[line];
  const a0 = w.dir === 1 ? -PORTAL_PED : GRID - 1 + PORTAL_PED;
  const a1 = w.dir === 1 ? GRID - 1 + PORTAL_PED : -PORTAL_PED;
  const cls: PedClass = rnd(sys) < .6 ? 'staf' : 'bos';
  sys.peds.push({
    id: sys.nid++, role: 'ped', cls, w: PED[cls].w, state: 'walk', timer: 0,
    alpha: 1, phase: rnd(sys) * 6.28, walked: 0,
    s: 0, v: 0, cruise: PED[cls].speed * (.92 + .16 * rnd(sys)),
    line,
    pt: w.axis === 'i' ? [a0, w.off] : [w.off, a0],
    dest: w.axis === 'i' ? [a1, w.off] : [w.off, a1],
  });
  return true;
}

function spawnCustomer(sys: ActorSys, env: ActorEnv): boolean {
  const shops = openShops(sys, env);
  if (!shops.length || env.demand <= 0 || customerCount(sys) >= MAX_CUSTOMER) return false;
  const d = shops[Math.floor(rnd(sys) * shops.length)];
  if ((sys.queues[d.id] || []).length >= 6) return false;   // antrean penuh
  const cls: PedClass = rnd(sys) < .72 ? 'staf' : 'bos';
  const portal = portalOf(d.line, d.dir);
  (sys.queues[d.id] = sys.queues[d.id] || []).push(sys.nid);
  sys.peds.push({
    id: sys.nid++, role: 'ped', cls, w: PED[cls].w, state: 'walk', timer: 0,
    alpha: 1, phase: rnd(sys) * 6.28, walked: 0,
    s: 0, v: 0, cruise: PED[cls].speed * (.92 + .16 * rnd(sys)),
    line: d.line,
    pt: [portal[0], portal[1]], biz: d.id, door: d, exitPt: portal,
  });
  return true;
}

/**
 * Kirim muatan NYATA ke pintu target (fase 5.3 langkah 2): dipanggil
 * lapisan aplikasi per pengiriman yang dicatat simHour (jurnal
 * src/ts/economy.ts Shipment) — kurir berkendara di lane tujuan, berhenti
 * bongkar muat di depan pintu, lalu tercatat di ops.delivered/cargo per
 * target. Tanpa pengiriman nyata TIDAK ada kurir (aktor kurir kini
 * non-dekoratif penuh); motor kurir ambient tetap lewat lewat pool
 * traffic. Return false = portal ramai / armada layar penuh — pengiriman
 * tetap tercatat di level sim, hanya visualnya yang dilewati (jujur).
 */
export function spawnDelivery(sys: ActorSys, doorId: string, cargo: number): boolean {
  const d = sys.doors[doorId];
  if (!d || sys.veh.length >= MAX_VEH) return false;
  const r = ROUTES.find(x => x.id === d.lane) as Route;   // rute lurus lane tujuan
  for (const o of sys.veh) if (o.route && o.route.id === r.id && o.s < 42) return false; // portal ramai
  const at = wdist(r.pts[0], d.drop);
  sys.veh.push({
    id: sys.nid++, role: 'veh', cls: 'kurir', w: VEH.kurir.w, state: 'drive', timer: 0,
    alpha: 1, phase: rnd(sys) * 6.28, walked: 0,
    route: r, s: 0, v: 0, cruise: VEH.kurir.speed * (.92 + .16 * rnd(sys)),
    pt: [0, 0],
    drop: { door: d, at, cargo },
  });
  return true;
}

/* ---------- langkah simulasi ---------- */

/** Majukan seluruh dunia aktor dt detik (dipanggil dari SATU jam animasi). */
export function stepActorSys(sys: ActorSys, dt: number, env: ActorEnv): void {
  const d = Math.min(dt, .25);
  sys.t += d;
  sys.env = env;
  if (d <= 0) return;

  if ((sys.timers.traffic -= d) <= 0) {
    // Fase 8: q (kualitas adaptif) hanya memperlambat spawn AMBIENT —
    // q===1/undefined memakai rumus asli apa adanya (identik byte).
    const qs = sys.q !== undefined && sys.q > 0 && sys.q <= 1 ? sys.q : 1;
    const iv = TRAFFIC_BASE / (trafficFactor(env.hour) * (env.rain ? .75 : 1)) * (.7 + .6 * rnd(sys));
    sys.timers.traffic = spawnVeh(sys) ? (qs === 1 ? iv : iv / qs) : .4;
  }
  if ((sys.timers.resident -= d) <= 0) {
    const qs = sys.q !== undefined && sys.q > 0 && sys.q <= 1 ? sys.q : 1;
    const iv = RESIDENT_BASE / (pedFactor(env.hour) * (env.rain ? .35 : 1)) * (.7 + .6 * rnd(sys));
    sys.timers.resident = spawnResident(sys) ? (qs === 1 ? iv : iv / qs) : .6;
  }
  if ((sys.timers.customer -= d) <= 0) {
    sys.timers.customer = env.demand > 0 && spawnCustomer(sys, env)
      ? CUSTOMER_BASE / (.25 + env.demand) * (env.rain ? .6 : 1) * (.7 + .6 * rnd(sys))
      : 1.2;   // toko tutup / antre penuh → cek lagi sebentar lagi
  }

  for (const a of sys.veh) stepVeh(sys, a, d);
  for (const a of sys.peds) stepPed(sys, a, d);
  // despawn di ujung rute (portal, alpha sudah 0 oleh fade) / portal pejalan
  sys.veh = sys.veh.filter(a => !a.route || a.s < a.route.len - 1 || a.state === 'load');
  sys.peds = sys.peds.filter(a => a.state !== 'gone');
}

function stepVeh(sys: ActorSys, a: Actor, dt: number): void {
  const r = a.route;
  if (!r) return;

  if (a.state === 'load') {           // kurir bongkar muat — berhenti di depan pintu
    a.timer -= dt;
    if (a.timer <= 0) {
      sys.ops.delivered[a.drop!.door.id] = (sys.ops.delivered[a.drop!.door.id] || 0) + 1;
      if (a.drop!.cargo) sys.ops.cargo[a.drop!.door.id] = (sys.ops.cargo[a.drop!.door.id] || 0) + a.drop!.cargo;
      a.state = 'drive';
    }
    return;
  }

  const seg = routeSeg(r, a.s);
  const lane = laneAtSeg(r, seg);
  const pt = routePoint(r, a.s);
  let cap = a.cruise;

  // car-follow dasar: jangan menabrak kendaraan di depan pada lane sama
  // (termasuk kurir yang sedang bongkar muat — ia menghalangi lane)
  for (const o of sys.veh) {
    if (o === a || !o.route) continue;
    if (laneAtSeg(o.route, routeSeg(o.route, o.s)) !== lane) continue;
    const gap = laneGap(lane, pt, routePoint(o.route, o.s));
    if (gap > 0 && gap < FOLLOW_DIST) cap = Math.min(cap, Math.max(0, (gap - MIN_GAP) * 2));
  }

  // persimpangan: kendaraan di luar box mengalah (H уступ V, semua уступ X;
  // kendaraan DI DALAM box tidak pernah berhenti → bebas kebuntu).
  let wait = false;
  if (!inBox(pt)) {
    const nxt = routePoint(r, a.s + Math.max(2, a.v * dt));
    if (inBox(nxt)) {
      const sfam = familyAtSeg(r, seg);
      for (const o of sys.veh) {
        if (o === a || !o.route) continue;
        const op = routePoint(o.route, o.s);
        if (!inBox(op)) continue;
        const ofam = familyAtSeg(o.route, routeSeg(o.route, o.s));
        if (ofam === 'X' || (ofam === 'V' && sfam === 'H')) { wait = true; break; }
      }
    }
  }
  const target = wait ? 0 : cap;
  a.v = target < a.v ? target : Math.min(target, a.v + a.cruise * ACCEL_PER_S * dt);
  a.state = wait ? 'wait' : 'drive';

  // kurir berhenti tepat di titik kiriman
  if (a.drop && a.s < a.drop.at && a.s + a.v * dt >= a.drop.at) {
    a.s = a.drop.at;
    a.v = 0;
    a.state = 'load';
    a.timer = LOAD_S;
    return;
  }
  a.s += a.v * dt;
}

function stepPed(sys: ActorSys, a: Actor, dt: number): void {
  if (a.state === 'inside') {
    a.timer -= dt;
    if (a.timer <= 0) {
      sys.ops.inside[a.biz!] = (sys.ops.inside[a.biz!] || 0) - 1;
      sys.ops.served[a.biz!] = (sys.ops.served[a.biz!] || 0) + 1;
      a.state = 'leave';
      a.dest = a.exitPt;
    }
    return;
  }

  // pelanggan: tujuan selalu slot antrean kini (indeks via indexOf → maju
  // otomatis saat kepala masuk). Kepala di slot 0 + kapasitas ada → masuk.
  if (a.biz && a.door && (a.state === 'walk' || a.state === 'queue')) {
    const q = sys.queues[a.biz] || [];
    const k = Math.max(0, q.indexOf(a.id));
    a.dest = slotPos(a.door, k);
    if (a.state === 'queue') {
      const atSlot = Math.abs(a.pt[0] - a.dest[0]) < .5 && Math.abs(a.pt[1] - a.dest[1]) < .5;
      if (atSlot && k === 0 && (sys.ops.inside[a.biz] || 0) < insideCap(sys, a.biz)) {
        a.state = 'toenter';
        a.dest = a.door.enter;
        q.shift();   // slot berikutnya otomatis maju (indeks via indexOf)
      }
    }
  }
  if (!a.dest) return;

  const step = a.cruise;
  const [fa, fb] = a.pt, [ta, tb] = a.dest;
  const dx = (ta - fa) * TW / 2, dy = (tb - fb) * TH / 2;
  const dist = Math.hypot(dx, dy);
  const stepPx = step * dt;
  if (dist <= stepPx || dist < 1e-9) {
    a.pt = [ta, tb];
    a.walked += dist;
    onPedArrive(sys, a);
  } else {
    const f = stepPx / dist;
    a.pt = [fa + (ta - fa) * f, fb + (tb - fb) * f];
    a.walked += stepPx;
  }
}

function onPedArrive(sys: ActorSys, a: Actor): void {
  if (a.state === 'walk') {
    if (a.biz && a.door) a.state = 'queue';   // sampai di slot antrean
    else a.state = 'gone';                     // resident sampai portal → despawn
  } else if (a.state === 'toenter') {
    a.state = 'inside';
    a.timer = SHOP_S * (.8 + .4 * rnd(sys));
    sys.ops.inside[a.biz!] = (sys.ops.inside[a.biz!] || 0) + 1;
  } else if (a.state === 'leave') {
    a.state = 'gone';
  }
  // 'queue' berdiri di slot — dest diperbarui tiap langkah
}

/** Kapasitas dalam = ¼ kapasitas pelayanan katalog (min 2) — data asli, bukan asal. */
function insideCap(sys: ActorSys, biz: string): number {
  const d = sys.doors[biz];
  if (!d) return 2;
  const def = T[d.type as BizId];
  return Math.max(2, Math.ceil((def.cap || 8) / 4));
}

/* ---------- tampilan untuk renderer ---------- */

export interface ActorView {
  id: number;
  key: string;        // kunci atlas
  x: number; y: number;
  w: number;
  z: number;          // depth-sort kaki (i+j) — sama skala dengan sprite kota
  flip: boolean;      // konvensi legacy: −i / +j menghadap kanan-asli dibalik
  alpha: number;
}

/** Arah → flip (legacy: truk +i tanpa flip, kurir −i flip, angkot +j flip, motor −j tak). */
export const flipOf = (d: [number, number]): boolean =>
  Math.abs(d[0]) >= Math.abs(d[1]) ? d[0] < 0 : d[1] > 0;

export function actorView(sys: ActorSys): ActorView[] {
  const out: ActorView[] = [];
  const rain = sys.env.rain;
  for (const a of sys.veh) {
    if (!a.route) continue;
    const p = smoothRoutePoint(a.route, a.s);
    const seg = routeSeg(a.route, a.s);
    const d: [number, number] = [
      a.route.pts[seg + 1][0] - a.route.pts[seg][0],
      a.route.pts[seg + 1][1] - a.route.pts[seg][1],
    ];
    const [x, y] = tpos(p[0], p[1]);
    const bob = a.state === 'load' ? 0 : -Math.abs(Math.sin(sys.t * 7 + a.phase)) * .28;
    out.push({
      id: a.id, key: a.cls, x, y: y + 5 + bob, w: a.w, z: p[0] + p[1],
      flip: flipOf(d), alpha: fadeAlpha(a.s / a.route.len),
    });
  }
  for (const a of sys.peds) {
    if (a.state === 'inside' || a.state === 'gone') continue;
    const d = a.dest
      ? [a.dest[0] - a.pt[0], a.dest[1] - a.pt[1]] as [number, number]
      : [1, 0] as [number, number];
    const [x, y] = tpos(a.pt[0], a.pt[1]);
    const dist = a.dest ? Math.hypot((a.dest[0] - a.pt[0]) * TW / 2, (a.dest[1] - a.pt[1]) * TH / 2) : 0;
    const moving = dist > .75;
    // fase 9 — langkah halus: sin² (tanpa "sudut" di titik bawah seperti
    // |sin|), amplitudo sedikit lebih kecil — tidak memantul berlebihan.
    const bob = moving ? -Math.pow(Math.sin(sys.t * 11 + a.phase), 2) * 1.3 : 0;
    let alpha = smooth(Math.min(1, a.walked / 30));
    if (!a.biz && a.state === 'walk') alpha *= smooth(dist / 30);   // resident memudar di portal
    if (a.state === 'leave') alpha *= smooth(dist / 30);           // pelanggan pulang memudar
    out.push({
      id: a.id,
      key: rain ? UMBRELLA.key : a.cls,
      x, y: y + 5 + bob,
      w: rain ? UMBRELLA.w : a.w,
      z: a.pt[0] + a.pt[1],
      flip: flipOf(d),
      alpha,
    });
  }
  return out;
}

/* ---------- statistik operasi (panel seleksi) ---------- */

export function bizOps(sys: ActorSys, id: string): { served: number; queue: number; inside: number } {
  return {
    served: sys.ops.served[id] || 0,
    queue: (sys.queues[id] || []).length,
    inside: sys.ops.inside[id] || 0,
  };
}

export function deliveryOps(sys: ActorSys, id: string): number {
  return sys.ops.delivered[id] || 0;
}

/** Total muatan (porsi/kg) yang diterima id sejak boot — pengiriman nyata. */
export function cargoOps(sys: ActorSys, id: string): number {
  return sys.ops.cargo[id] || 0;
}
