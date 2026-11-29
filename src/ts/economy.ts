// Fase 5 (subsistem 3: ekonomi per jam) — modul MURNI (tanpa DOM/Pixi):
// simulasi ekonomi fixed-step SATU JAM penuh, dipanggil aplikasi saat jam
// dunia (src/app/clock.ts) berganti. Rumus disalin EKSAK dari jalur legacy
// supaya dunia v3 memakai aturan yang sama (angka jujur, tidak karangan):
// - simHour      game.js 143-184 (shop layani pelanggan → kas/stok/reputasi,
//                ternak/farm/pabrik produksi, jual surplus jam 21, autoBumbu,
//                logistik, stamina, hitung mundur promosi, energi +2,
//                riset berjalan, hour++ / rollover hari → endDay)
// - logistics    game.js 185-198 (pengiriman gudang→restoran 07:00–20:00,
//                armada kondisi ≥20, hujan melambatkan, biaya logCost,
//                beli supplier otomatis bila stok < target×0,3)
// - endDay       game.js 201-227 (tutup buku tengah malam: gaji, sewa &
//                operasional bisnis/aset, kondisi armada + mogok, bunga,
//                royalti franchise, poin riset, drift ekonomi + riwayat,
//                rival, efek berjalan, hist, randomEvent, berita musiman/
//                cuaca, genCands) — TANPA save()/toast(): itu urusan
//                pemanggil (persist.ts, kebijakan fase 5: demo fixture
//                tidak pernah menimpa save pemain).
// - randomEvent  game.js 229-238 · buyBumbu 199 (jalur auto) · finishRes 200
// - genCands/mkStaff  game.js 111/109 + NAMES/ROLES 48-49
// - helpers      rand (v2.js 3 — LCG seeded atas S.seed), ri/pick (11-12),
//                RECIPE (20), SEASONS+cyc/seasonAt (39-45, 68-69), bs (61),
//                menuMult 82, effOf 83, staffEff 84, avgQual 85, evMult 86,
//                priceF 87, demandHour 88, capHour 89, prodRate 90,
//                agTarget 91, dfac 94, logCost 95, inc 101, exp 102,
//                addXp 106, news 240 (tanpa toast), avgRep 228, homeCity 76,
//                gFree 75, bumbuPrice 78, supMod 79, compOf 70, hasFx/hasM
//                67/66. porsiPrice diimpor dari src/ts/manage.ts (salinan
//                yang sama game.js 77); nid dari src/ts/build.ts (game.js 56).
// Dua keputusan salinan yang didokumentasikan:
// - evMult legacy memanggil raining() TANPA argumen (default S.day,S.hour);
//   selama tubuh simHour, S.hour masih === h (jam baru selesai dihitung,
//   increment ada di ujung) sehingga raining(state.day,h) SETARA — argumen
//   dibuat eksplisit di sini tanpa mengubah hasil.
// - endDay legacy memanggil save() + toast kas-minus; keduanya lapisan
//   aplikasi (persist/panel), bukan bagian simulasi murni.
// JURNAL PENGIRIMAN (fase 5.3 langkah 2): simHour menerima out-param
// opsional `ship: Shipment[]` yang mencatat pengiriman NYATA jam itu
// (logistik gudang→restoran, produksi pabrik 'ag'→gudang, panen ternak→
// gudang) untuk lapisan aplikasi — kurir dunia hidup + baris muatan panel
// Logistik. Observasi MURNI: jurnal tidak pernah menyentuh state,
// pemanggil tanpa jurnal identik byte-per-byte — dibuktikan
// tests/economy.test.js E2j (banding JSON penuh dengan vs tanpa jurnal).
// Modul ini TIDAK masuk ts-bundle legacy: entry src/ts/index.ts tidak
// mengimpornya — dijaga tests/economy.test.js (penjaga E1).
// PARITAS: tests/economy.test.js menjalankan simHour legacy asli (jsdom,
// dist/index.html, state fixture + jalur tambahan) berdampingan dengan
// modul ini dan membandingkan JSON penuh SETIAP JAM — salinan EKSAK
// dibuktikan, bukan diklaim.

import type { Biz, CityId, DayLog, DayStats, DemandCategory, RoleId, SaveState, Staff } from './types';
import { CITY, CURVE, MENU, REG, T } from './data';
import { RES, V, bizName, emptyDay, isOpen, maxE, need, rps } from './hud';
import { raining, weatherOf } from './world';
import { nid } from './build';
import { porsiPrice } from './manage';

/* ---------- konstanta legacy (salinan EKSAK) ---------- */

/** Resep pabrik (identik RECIPE game.js baris 20). */
export const RECIPE: Record<'ag' | 'ng', { n: string; d: number; b: number; price: number }> = {
  ag: { n: 'Ayam goreng untuk restoran', d: .12, b: .035, price: 0 },
  ng: { n: 'Nugget beku (dijual grosir)', d: .05, b: .01, price: 4500 },
};

/** Event musiman 120 hari (identik SEASONS game.js baris 39-45). */
export const SEASONS: { n: string; s: number; e: number; d: string; mod: (c: string, h: number) => number }[] = [
  { n: 'Ramadan', s: 20, e: 34, d: 'Permintaan kuliner sore dan malam naik 40%, siang turun 30%.', mod: (c, h) => c === 'Kuliner' ? (h >= 17 ? 1.4 : h >= 8 && h < 16 ? .7 : 1.1) : 1 },
  { n: 'Lebaran', s: 34, e: 37, d: 'Kuliner dan retail naik 60%, hiburan naik 20%.', mod: c => c === 'Kuliner' || c === 'Retail' ? 1.6 : c === 'Hiburan' ? 1.2 : 1 },
  { n: 'Libur Sekolah', s: 60, e: 74, d: 'Hiburan naik 30%, kuliner naik 10%.', mod: c => c === 'Hiburan' ? 1.3 : c === 'Kuliner' ? 1.1 : 1 },
  { n: 'Harbolnas', s: 90, e: 92, d: 'Belanja retail naik 50%.', mod: c => c === 'Retail' ? 1.5 : 1 },
  { n: 'Tahun Baru', s: 116, e: 121, d: 'Hiburan naik 50%, kuliner naik 20%.', mod: c => c === 'Hiburan' ? 1.5 : c === 'Kuliner' ? 1.2 : 1 },
];

/** Nama kandidat karyawan (identik NAMES game.js baris 48 — 28 nama). */
const NAMES: [string, 'm' | 'f'][] = [['Pak Bowo', 'm'], ['Mas Dika', 'm'], ['Mbak Sari', 'f'], ['Pak Andi', 'm'], ['Bu Rina', 'f'], ['Mas Joko', 'm'], ['Mbak Wulan', 'f'], ['Pak Darto', 'm'], ['Bu Ani', 'f'], ['Mas Yoga', 'm'], ['Mbak Fitri', 'f'], ['Pak Slamet', 'm'], ['Mas Rizki', 'm'], ['Mbak Ayu', 'f'], ['Pak Hendra', 'm'], ['Bu Yanti', 'f'], ['Mas Bayu', 'm'], ['Mbak Indah', 'f'], ['Pak Udin', 'm'], ['Mas Fajar', 'm'], ['Mbak Nisa', 'f'], ['Bu Tuti', 'f'], ['Pak Gito', 'm'], ['Mas Arif', 'm'], ['Mbak Rara', 'f'], ['Pak Harun', 'm'], ['Bu Sum', 'f'], ['Mas Eko', 'm']];
/** Peran karyawan (identik ROLES game.js baris 49). */
const ROLES: RoleId[] = ['Koki', 'Pelayan', 'Kasir', 'Operator', 'Peternak', 'Manajer'];

/* ---------- RNG & util (identik v2.js 3, game.js 9-12) ---------- */

const clamp = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));
const wseedOf = (state: Pick<SaveState, 'wseed'>): number => (typeof state.wseed === 'number' ? state.wseed : 7);

/** rand (identik v2.js baris 3): LCG seeded atas S.seed — seluruh simulasi
 *  deterministik atas save yang sama (syarat test balance legacy). */
export function rand(state: Pick<SaveState, 'seed'>): number {
  if (!state.seed) state.seed = 1 + Math.floor(Math.random() * 2147483645);
  state.seed = state.seed * 16807 % 2147483647;
  return (state.seed - 1) / 2147483646;
}
const ri = (state: Pick<SaveState, 'seed'>, a: number, b: number): number => a + Math.floor(rand(state) * (b - a + 1));
const pickOf = <A,>(state: Pick<SaveState, 'seed'>, a: A[]): A => a[Math.floor(rand(state) * a.length)];

/* ---------- helpers state (identik game.js 56-98) ---------- */

const bizById = (state: Pick<SaveState, 'biz'>, id: string | null): Biz | undefined =>
  id ? state.biz.find(b => b.id === id) : undefined;
const staffOf = (state: Pick<SaveState, 'staff'>, b: Biz): Staff[] => state.staff.filter(s => s.biz === b.id);
const hasM = (state: Pick<SaveState, 'assets'>, t: string): boolean => state.assets.some(a => a.type === t);
const hasFx = (state: Pick<SaveState, 'fx'>, k: string): boolean => state.fx.some(f => f.k === k);

/** bs (identik game.js baris 61): slot statistik harian per bisnis, dibuat
 *  saat pertama dipakai. (Salinan yang sama juga ada di manage.ts — dua
 *  modul murni sengaja tak saling impor; lihat catatan header masing-masing.) */
function bs(state: SaveState, b: Biz): DayStats {
  const D = ensureToday(state);
  return D.biz[b.id] || (D.biz[b.id] = { rev: 0, cost: 0, cust: 0, lost: 0, cap: 0, made: 0, out: 0, sup: 0 });
}

/** Hari-inisiasi aman (fallback padanan newDay() — lihat emptyDay hud.ts). */
function ensureToday(state: SaveState): DayLog {
  if (state.today === null || state.today === undefined) state.today = emptyDay();
  return state.today;
}

/** cyc/seasonAt (identik game.js 68-69). */
export const cyc = (d: number): number => ((d - 1) % 120) + 1;
export const seasonAt = (d: number): (typeof SEASONS)[number] | undefined =>
  SEASONS.find(s => cyc(d) >= s.s && cyc(d) < s.e);

/** compOf (identik game.js 70). */
export const compOf = (state: Pick<SaveState, 'komp'>, c: CityId): number =>
  clamp(CITY[c].komp + ((state.komp || {})[c] || 0), 1, 5);

/** gFree (identik game.js 75; gCap/gUsed sudah di hud.ts). */
export const gFree = (state: SaveState): number => {
  const cap = state.assets.filter(a => a.type === 'gudang').reduce((s, a) => s + 12000 * a.lvl, 0)
    + state.assets.filter(a => a.type === 'freezer').length * 6000 || 3000;
  return Math.max(0, cap - (state.inv.daging + state.inv.bumbu + state.inv.ag * .15));
};

/** homeCity (identik game.js 76). */
export const homeCity = (state: Pick<SaveState, 'assets'>): CityId =>
  (state.assets.find(a => a.type === 'gudang') || {} as { city?: CityId }).city || 'sukamaju';

/** bumbuPrice (identik game.js 78). */
export const bumbuPrice = (state: SaveState): number =>
  Math.round(state.econ.bumbu * (hasFx(state, 'bumbu') ? 1.2 : 1) * (1 - .08 * state.res.rantai));

/** supMod (identik game.js 79). */
export const supMod = (state: SaveState): number =>
  (1 - .04 * state.res.rantai) * (1 + (state.econ.infl - 2.8) * .02);

/** menuMult (identik game.js 82). */
export function menuMult(b: Biz): { d: number; p: number; items: number } {
  const own = (MENU[b.type] || []).filter(m => b.menu.includes(m.id));
  return { d: own.reduce((a, m) => a * m.d, 1), p: own.reduce((a, m) => a * m.p, 1), items: own.length };
}

/** effOf (identik game.js 83). */
export function effOf(s: Staff, type: Biz['type']): number {
  let e = (s.spd + s.qual + s.svc) / 300;
  if (T[type].roles.includes(s.role)) e *= 1.1;
  if (s.role === 'Manajer') e *= 1.05;
  if (s.stam < 25) e *= .55;
  return e;
}

/** staffEff (identik game.js 84). */
export function staffEff(state: SaveState, b: Biz): number {
  const t = T[b.type], sum = staffOf(state, b).reduce((a, s) => a + effOf(s, b.type), 0);
  return (.25 + .9 * sum / t.slots) * (1 + .06 * state.res.auto) * (1 + .02 * state.res.ops);
}

/** avgQual (identik game.js 85). */
export function avgQual(state: SaveState, b: Biz): number {
  const st = staffOf(state, b);
  return st.length ? st.reduce((a, s) => a + s.qual, 0) / st.length / 100 : .3;
}

/** evMult (identik game.js 86; lihat catatan header soal raining()). */
export function evMult(state: SaveState, cat: string, h: number): number {
  const s = seasonAt(state.day);
  let m = s ? s.mod(cat, h) : 1;
  if (raining(state.day, h, wseedOf(state))) m *= cat === 'Hiburan' ? .75 : .85;
  if (hasFx(state, 'fest') && cat === 'Kuliner') m *= 1.2;
  return m;
}

/** priceF (identik game.js 87). */
export const priceF = (b: Biz): number => clamp(Math.pow(1 / b.price, 1.6), .2, 2.5);

/** demandHour (identik game.js 88 — termasuk jitter RNG .85–1,15 per jam). */
export function demandHour(state: SaveState, b: Biz, h: number): number {
  const t = T[b.type], c = CITY[b.city];
  return (t.base as number) * Math.pow(b.lvl, .85) * CURVE[t.cat as DemandCategory][h]
    * Math.pow(c.beli / 3, .8) * (1.15 - .07 * compOf(state, b.city))
    * (.5 + b.rep / 100) * priceF(b) * menuMult(b).d * (b.promo > 0 ? 1.3 : 1)
    * evMult(state, t.cat, h) * (1 + .05 * state.res.mkt) * (state.econ.beli / 100)
    * (.85 + rand(state) * .3);
}

/** capHour (identik game.js 89). */
export const capHour = (state: SaveState, b: Biz, lvl?: number): number =>
  (T[b.type].cap as number) * (1 + .6 * ((lvl || b.lvl) - 1)) * staffEff(state, b);

/** prodRate (identik game.js 90). */
export function prodRate(state: SaveState, b: Biz, lvl?: number): number {
  const l = lvl || b.lvl;
  if (b.type === 'sapi') return 10 * Math.pow(l, .9) * staffEff(state, b) * (1 + .1 * state.res.eff);
  if (b.type === 'ternak') return 4 * Math.pow(l, .9) * staffEff(state, b) * (1 + .1 * state.res.eff) * (hasM(state, 'inkubator') ? 1.2 : 1);
  return 30 * Math.pow(l, .9) * staffEff(state, b) * (1 + .1 * state.res.eff) * (hasM(state, 'goreng') ? 1.2 : 1);
}

/** agTarget (identik game.js 91). */
export const agTarget = (state: Pick<SaveState, 'biz'>): number =>
  state.biz.filter(b => b.type === 'resto').reduce((a, b) => a + b.target, 0) * 1.5;

/** dfac (identik game.js 94). */
export const dfac = (state: Pick<SaveState, 'assets'>, c: CityId): number => {
  const h = homeCity(state);
  return c === h ? 1 : CITY[c].r === CITY[h].r ? 1.6 : 2.6;
};

/** logCost (identik game.js 95). */
export const logCost = (state: SaveState, b: Biz): number =>
  260 * dfac(state, b.city) * (1 - .08 * state.res.rantai) * (state.routeOpt > 0 ? .8 : 1);

/** avgRep (identik game.js 228). */
export function avgRep(state: Pick<SaveState, 'biz'>, type?: string): number {
  const l = state.biz.filter(b => !type || b.type === type);
  return l.length ? l.reduce((a, b) => a + b.rep, 0) / l.length : 0;
}

/* ---------- uang & berita (identik game.js 101-106, 240 — tanpa toast) ---------- */

function news(state: SaveState, t: string, k: 'good' | 'bad' | 'or' | ''): void {
  state.news.unshift({ d: state.day, h: state.hour, t, k });
  if (state.news.length > 40) state.news.pop();
}

/** addXp (identik game.js 106 minus toast): XP dari pendapatan, naik level
 *  → +25 permata + energi penuh + berita wilayah/franchise. */
function addXp(state: SaveState, x: number): void {
  state.xp += x;
  while (state.xp >= need(state.lvl) && state.lvl < 100) {
    state.xp -= need(state.lvl);
    state.lvl++;
    state.gems += 25;
    state.energy = maxE();
    news(state, 'Naik level! Sekarang Lv ' + state.lvl + ' (+25 permata)', 'good');
    for (const r in REG) if (REG[r as keyof typeof REG].lv === state.lvl)
      news(state, 'Wilayah ' + REG[r as keyof typeof REG].n + ' kini terbuka untuk ekspansi!', 'good');
    if (state.lvl === 30) news(state, 'Riset Franchise bisa dibuka sekarang.', 'good');
  }
}

/** inc (identik game.js 101): kas + buku harian + total + XP. */
function inc(state: SaveState, a: number, cat: string, b?: Biz | null): void {
  const D = ensureToday(state);
  state.cash += a;
  D.inc += a;
  D.cat[cat] = (D.cat[cat] || 0) + a;
  if (b) bs(state, b).rev += a;
  state.total.inc += a;
  addXp(state, a / 10000);
}

/** exp (identik game.js 102): kas − buku harian + total. */
function exp(state: SaveState, a: number, cat: string, b?: Biz | null): void {
  const D = ensureToday(state);
  state.cash -= a;
  D.exp += a;
  D.ecat[cat] = (D.ecat[cat] || 0) + a;
  if (b) bs(state, b).cost += a;
  state.total.exp += a;
}

/* ---------- karyawan (identik game.js 109-111) ---------- */

/** mkStaff (identik game.js 109). */
export function mkStaff(
  state: Pick<SaveState, 'uid' | 'seed'>, nm: string, g: 'm' | 'f', role: RoleId,
  lvl: number, spd: number, qual: number, svc: number, biz?: string | null,
): Staff {
  const avg = (spd + qual + svc) / 3;
  return {
    id: nid(state), name: nm, g, role, lvl, spd, qual, svc, stam: 100,
    sal: Math.round((60e3 + lvl * 12e3 + (avg - 60) * 1200) / 5e3) * 5e3,
    biz: biz ?? null, sk: ri(state, 0, 3), hc: ri(state, 0, 3), hs: ri(state, 0, 2),
  };
}

/** genCands (identik game.js 111): kandidat baru tiap pagi (dipanggil endDay). */
export function genCands(state: SaveState): void {
  const used = new Set(state.staff.map(s => s.name));
  const pool = NAMES.filter(n => !used.has(n[0]));
  state.cands = [];
  for (let i = 0; i < 5 && pool.length; i++) {
    const k = ri(state, 0, pool.length - 1);
    const [nm, g] = pool.splice(k, 1)[0];
    const l = ri(state, 1, 3), base = 44 + l * 5;
    state.cands.push(mkStaff(state, nm, g, pickOf(state, ROLES), l,
      base + ri(state, 0, 22), base + ri(state, 0, 22), base + ri(state, 0, 22)));
  }
}

/* ---------- riset & bumbu (identik game.js 199-200) ---------- */

/** finishRes (identik game.js 200 minus toast). */
function finishRes(state: SaveState): void {
  const a = state.active!;
  state.res[a.id] = (state.res[a.id] || 0) + 1;
  state.active = null;
  news(state, 'Riset ' + RES[a.id].n + ' naik ke Lv ' + state.res[a.id] + '.', 'good');
}

/** buyBumbu (identik game.js 199 minus toast): jalur auto dipakai simHour
 *  saat bumbu < 20 kg (tanpa cek dana — legacy memang biarkan kas minus). */
export function buyBumbu(state: SaveState, kg: number, auto = false): boolean {
  const c = kg * bumbuPrice(state);
  if (!auto && state.cash < c) return false;
  exp(state, c, 'Bahan Baku', null);
  state.inv.bumbu += kg;
  return true;
}

/* ---------- logistik (identik game.js 185-198) ---------- */

/** Pengiriman nyata satu jam (OBSERVASI — lihat header modul). */
export interface Shipment {
  to: string;                             // id entitas tujuan (resto / gudang)
  kind: 'logistik' | 'produksi' | 'ternak';
  amt: number;                            // porsi (logistik/produksi) atau kg (ternak)
  h: number;                              // jam sim yang baru selesai
}

/** Catat pengiriman produksi/panen → gudang (out-param; no-op tanpa jurnal). */
function pushShip(ship: Shipment[] | undefined, state: Pick<SaveState, 'assets'>, kind: 'produksi' | 'ternak', amt: number, h: number): void {
  if (!ship || amt <= 0) return;
  const g = state.assets.find(a => a.type === 'gudang');
  if (g) ship.push({ to: g.id, kind, amt, h });
}

function logistics(state: SaveState, h: number, ship?: Shipment[]): void {
  if (h < 7 || h > 20) return;
  const rain = raining(state.day, h, wseedOf(state)), rc = rain ? .8 : 1, rm = rain ? 1.15 : 1, home = homeCity(state);
  let loc = state.fleet.filter(v => v.cond >= 20 && !!V[v.type].local)
    .reduce((a, v) => a + V[v.type].cap * (.5 + v.cond / 200), 0) / 14 / .15 * rc;
  let left = state.fleet.filter(v => v.cond >= 20 && !V[v.type].local)
    .reduce((a, v) => a + V[v.type].cap * (.5 + v.cond / 200), 0) / 14 / .15 * rc;
  for (const b of state.biz) {
    if (b.type !== 'resto') continue;
    let need0 = b.target - b.stock;
    if (need0 <= 0) continue;
    if (b.city === home && loc > 0) {
      const a = Math.floor(Math.min(need0, state.inv.ag, loc));
      if (a > 0) {
        state.inv.ag -= a; b.stock += a; loc -= a; need0 -= a;
        exp(state, a * 150 * (1 - .08 * state.res.rantai) * rm, 'Logistik', b);
        ensureToday(state).moved += a * .15;
        if (ship) ship.push({ to: b.id, kind: 'logistik', amt: a, h });   // observasi
      }
    }
    const amt = Math.floor(Math.min(need0, state.inv.ag, left));
    if (amt > 0) {
      state.inv.ag -= amt; b.stock += amt; left -= amt;
      exp(state, amt * logCost(state, b) * rm, 'Logistik', b);
      ensureToday(state).moved += amt * .15;
      if (ship) ship.push({ to: b.id, kind: 'logistik', amt, h });        // observasi
    }
    if (b.auto && b.stock < b.target * .3) {
      const q = Math.ceil(b.target * .6 - b.stock);
      exp(state, q * porsiPrice(state), 'Bahan Baku', b);
      b.stock += q;
      bs(state, b).sup += q;
    }
  }
}

/* ---------- event acak (identik game.js 229-238) ---------- */

function randomEvent(state: SaveState): void {
  if (rand(state) > .28) return;
  const shops = state.biz.filter(b => T[b.type].kind === 'shop'), opts: (() => void)[] = [];
  if (!hasFx(state, 'bumbu')) opts.push(() => {
    state.fx.push({ k: 'bumbu', n: 'Harga bumbu naik 20%', left: 5 });
    news(state, 'Harga bumbu di pasar naik 20% selama 5 hari.', 'bad');
  });
  if (!hasFx(state, 'fest')) opts.push(() => {
    state.fx.push({ k: 'fest', n: 'Festival kuliner, kuliner +20%', left: 3 });
    news(state, 'Festival kuliner digelar! Permintaan kuliner naik 20% selama 3 hari.', 'good');
  });
  if (shops.length) opts.push(() => {
    const b = pickOf(state, shops);
    b.rep = Math.min(100, b.rep + 12);
    news(state, bizName(b) + ' viral di media sosial! Reputasi +12.', 'good');
  });
  opts.push(() => {
    state.econ.infl += .4;
    news(state, 'BPS merilis inflasi lebih tinggi dari perkiraan. Biaya bahan baku naik sedikit.', 'or');
  });
  if (shops.length) opts.push(() => {
    const c = pickOf(state, shops).city;
    state.komp[c] = (state.komp[c] || 0) + 1;
    news(state, 'Pesaing baru buka di ' + CITY[c].n + '. Kompetisi di kota itu naik.', 'bad');
  });
  pickOf(state, opts)();
}

/* ---------- tutup buku harian (identik game.js 201-227, tanpa save/toast) ---------- */

export function endDay(state: SaveState): void {
  const D = ensureToday(state);
  for (const s of state.staff) exp(state, s.sal, 'Gaji', bizById(state, s.biz));
  for (const b of state.biz)
    exp(state, T[b.type].opex * Math.pow(b.lvl, .7) * CITY[b.city].rent, 'Sewa & Operasional', b);
  for (const a of state.assets) {
    if (a.type === 'kos') {
      const units = 10 * a.lvl;
      a.occ = Math.round(units * clamp(.55 + CITY[a.city].beli * .08 + (rand(state) - .5) * .12, 0, 1));
      inc(state, a.occ * 55000, 'Sewa Properti', null);
    }
    if (a.type === 'lahan') inc(state, (a.ha || 0) * 45 * 7000 * (.9 + rand(state) * .2), 'Hasil Kebun', null);
    if (a.type === 'gudang') exp(state, 150e3 * a.lvl, 'Sewa & Operasional', null);
  }
  for (const v of state.fleet) {
    exp(state, V[v.type].local ? 60e3 : 75e3, 'Logistik', null);
    v.cond = Math.max(0, v.cond - (1 + rand(state) * 2.2));
    if (v.cond < 30 && rand(state) < .12) {
      v.cond = Math.max(0, v.cond - 10);
      news(state, V[v.type].n + ' mogok di jalan, segera servis di menu Supply.', 'bad');
    }
  }
  if (state.debt > 0) exp(state, state.debt * .0008, 'Bunga Pinjaman', null);
  if (state.fr.length) {
    const rq = avgRep(state, 'resto') || 70;
    for (const f of state.fr) {
      const om = f.base * (.85 + rand(state) * .3) * (1 + .05 * state.res.mkt) * (rq / 85);
      f.last = om;
      inc(state, om * .05, 'Royalti Franchise', null);
    }
  }
  state.rp += 60 + 15 * state.biz.length;
  const e = state.econ;
  e.daging = clamp(e.daging * (1 + (rand(state) - .5) * .05), 24000, 38000);
  e.bumbu = clamp(e.bumbu * (1 + (rand(state) - .5) * .05), 17000, 30000);
  e.beli = clamp(e.beli + (rand(state) - .5) * 3, 90, 112);
  e.infl = clamp(e.infl + (rand(state) - .5) * .2, 1.8, 5);
  state.eh.push({ d: state.day, daging: e.daging, bumbu: e.bumbu, beli: e.beli, infl: e.infl });
  if (state.eh.length > 30) state.eh.shift();
  for (const r of state.rivals) { r.w *= 1 + .003 + rand(state) * .01; if (rand(state) < .06 && r.lv < 99) r.lv++; }
  for (const f of state.fx) f.left--;
  state.fx = state.fx.filter(f => f.left > 0);
  if (state.routeOpt > 0) state.routeOpt--;
  D.day = state.day;
  state.hist.push(D);
  if (state.hist.length > 30) state.hist.shift();
  state.day++;
  state.today = emptyDay();
  randomEvent(state);
  const se = SEASONS.find(s => cyc(state.day) === s.s);
  if (se) news(state, 'Event musiman dimulai: ' + se.n + '. ' + se.d, 'or');
  const se2 = SEASONS.find(s => cyc(state.day) === s.e);
  if (se2) news(state, 'Event ' + se2.n + ' telah berakhir.', '');
  {
    const w = weatherOf(state.day, wseedOf(state));
    if (w.kind === 'hujan')
      news(state, 'Prakiraan cuaca hari ' + state.day + ': hujan sekitar jam ' + w.rs + ':00 sampai ' + w.re
        + ':00. Pengunjung dan pengiriman melambat.', 'or');
  }
  genCands(state);
  // save() + toast kas-minus legacy = lapisan aplikasi (persist/panel).
}

/* ---------- simHour (identik game.js 143-184) ---------- */

/**
 * Simulasikan SATU jam penuh (jam yang baru selesai = state.hour saat
 * masuk), lalu majukan state.hour — dan saat lewat 24: tutup buku endDay
 * (state.day++ + hari baru). Persis simHour() legacy; state.day/hour kini
 * benar-benar bergerak mengikuti jam dunia (KNOWN-ISSUES #29 selesai).
 * Out-param `ship` (opsional) = jurnal pengiriman nyata jam ini — murni
 * observasi, state tak tersentuh (dibuktikan tests/economy.test.js E2j).
 */
export function simHour(state: SaveState, ship?: Shipment[]): void {
  const h = state.hour, D = ensureToday(state);
  for (const b of state.biz) {
    const t = T[b.type], st = bs(state, b), open = isOpen(b, h);
    if (!open) continue;
    if (t.kind === 'shop') {
      const dm = demandHour(state, b, h), cap = capHour(state, b);
      let sv = Math.min(dm, cap), out = false;
      sv = Math.floor(sv) + (rand(state) < sv % 1 ? 1 : 0);
      if (b.type === 'resto') {
        if (b.stock < sv) { sv = Math.max(0, Math.floor(b.stock)); out = true; st.out++; }
        b.stock -= sv;
      }
      const mm = menuMult(b), rev = sv * (t.ref as number) * b.price * mm.p;
      if (rev > 0) inc(state, rev, 'Penjualan', b);
      if (t.cogs && rev > 0) exp(state, rev * t.cogs * supMod(state), 'Bahan Baku', b);
      st.cust += sv;
      st.lost += Math.max(0, Math.round(dm - sv));
      st.cap += cap;
      D.cust += sv;
      state.cnt.cust += sv;
      const tgt = clamp(50 + 38 * avgQual(state, b) + mm.items * 2 + (b.promo > 0 ? 3 : 0) - Math.max(0, b.price - 1) * 40, 20, 99);
      b.rep = clamp(b.rep + (tgt - b.rep) * .02 - (out ? .8 : 0), 5, 100);
    } else if (t.kind === 'ternak') {
      const kg = prodRate(state, b);
      exp(state, kg * 11000 * (state.econ.daging / 30000), 'Bahan Baku', b);
      const into = Math.min(kg, gFree(state));
      state.inv.daging += into;
      st.made += kg;
      st.cap += kg;
      if (kg > into) inc(state, (kg - into) * state.econ.daging * .7, 'Penjualan Pasar', b);
      pushShip(ship, state, 'ternak', into, h);                           // observasi
    } else if (t.kind === 'farm') {
      const q = prodRate(state, b);
      exp(state, q * 3500, 'Bahan Baku', b);
      inc(state, q * 9000 * (.95 + rand(state) * .1), 'Penjualan Susu', b);
      st.made += q;
      st.cap += q;
    } else if (t.kind === 'pabrik') {
      if (b.paused) continue;
      const rate = prodRate(state, b);
      const r = b.recipe === 'auto' ? (state.inv.ag < agTarget(state) ? 'ag' : 'ng') : b.recipe;
      const R = RECIPE[r as 'ag' | 'ng'];
      const u = Math.floor(Math.max(0, Math.min(rate, state.inv.daging / R.d, state.inv.bumbu / R.b)));
      b.short = u < rate * .5;
      b.cur = r as 'ag' | 'ng';
      state.inv.daging -= u * R.d;
      state.inv.bumbu -= u * R.b;
      if (r === 'ag') state.inv.ag += u;
      else if (u) inc(state, u * R.price * (state.econ.daging / 30000), 'Penjualan Grosir', b);
      if (u) exp(state, u * 600, 'Operasional', b);
      st.made += u;
      st.cap += rate;
      if (r === 'ag') st.ag = (st.ag || 0) + u;
      else st.ng = (st.ng || 0) + u;
      if (r === 'ag') pushShip(ship, state, 'produksi', u, h);            // observasi
    }
  }
  if (h === 21 && state.set.sellSurplus && state.inv.daging > state.set.reserve) {
    const q = state.inv.daging - state.set.reserve;
    state.inv.daging = state.set.reserve;
    inc(state, q * state.econ.daging * .85, 'Penjualan Pasar', state.biz.find(b => b.type === 'ternak'));
  }
  if (state.set.autoBumbu && state.inv.bumbu < 20 && state.biz.some(b => b.type === 'pabrik'))
    buyBumbu(state, 60, true);
  logistics(state, h, ship);
  for (const s of state.staff) {
    const b = bizById(state, s.biz);
    if (b && isOpen(b, h) && !(b.type === 'pabrik' && b.paused))
      s.stam = Math.max(0, s.stam - (5.2 - s.lvl * .2));
    else s.stam = Math.min(100, s.stam + 7);
  }
  for (const b of state.biz) if (b.promo > 0) b.promo--;
  state.energy = Math.min(maxE(), state.energy + 2);
  if (state.active) { state.active.left--; if (state.active.left <= 0) finishRes(state); }
  state.hour++;
  if (state.hour >= 24) { state.hour = 0; endDay(state); }
}

/* ---------- pelaporan kecil untuk UI (tanpa rumus baru) ---------- */

/** Teks pos beban terbesar hari yang baru ditutup (padanan modal skipDay
 *  legacy game.js 644 — hanya format, angka dari DayLog). */
export function topExpenses(D: DayLog, n = 4): [string, number][] {
  return Object.entries(D.ecat).sort((a, b) => b[1] - a[1]).slice(0, n);
}

/** Format ringkas laba harian (dipakai catatan panel Keuangan). */
export const dayNetLabel = (D: DayLog): string => rps(D.inc - D.exp);
