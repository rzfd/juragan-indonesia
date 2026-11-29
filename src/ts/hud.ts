// Fase 4 — helper tampilan MURNI untuk shell HUD/panel v3 (tanpa DOM/Pixi).
// Prinsip yang sama dengan world.ts/actors.ts: rumus & konstanta disalin
// EKSAK dari jalur legacy supaya angka yang ditampilkan v3 jujur terhadap
// data dan aturan yang sama — tidak ada nilai karangan.
// Sumber salinan (nomor baris file legacy):
// - fmt/rp/rps             src/game.js 6-8
// - RANKS/rankOf/tier      src/game.js 46, 63, 361
// - V (armada)             src/game.js 29
// - RES (riset)            src/game.js 30-37
// - A (aset)              src/game.js 21-28
// - need/maxE/clockStr     src/game.js 62, 65, 80
// - bizName/isOpen         src/game.js 239, 72
// - openCost/upCost/opexPerDay src/game.js 93, 92, 204
// - gudangCap/Used        src/game.js 73-74
// - partOfDay/tempAt       src/v2.js 7-8
// - alerts()               src/game.js 341-351 (versi murni atas state)
// V/RES/A/RANKS sengaja masih salinan: unifikasi ke src/ts/data.ts menyusul
// bersama migrasi subsistemnya (armada/logistik, riset, aset, progression —
// fase 5/7), pola yang sama dengan aktor legacy (KNOWN-ISSUES #9).
// Modul ini TIDAK masuk ts-bundle legacy: entry src/ts/index.ts tidak
// mengimpornya — dijaga tests/hud.test.js.
import type { Biz, BizId, CityId, DayLog, SaveState } from './types';
import { CITY, T } from './data';
import { raining, weatherOf } from './world';

/* ---------- format angka (identik game.js baris 6-8) ---------- */

export const fmt = (n: number): string => Math.round(n).toLocaleString('id-ID');
export const rp = (n: number): string => (n < 0 ? '-' : '') + 'Rp ' + fmt(Math.abs(n));
export const rps = (n: number): string => {
  const a = Math.abs(n), s = n < 0 ? '-' : '';
  if (a >= 1e9) return s + 'Rp ' + (a / 1e9).toFixed(2).replace('.', ',') + ' M';
  if (a >= 1e6) return s + 'Rp ' + (a / 1e6).toFixed(a >= 1e8 ? 0 : 1).replace('.', ',') + ' jt';
  if (a >= 1e3) return s + 'Rp ' + Math.round(a / 1e3) + ' rb';
  return s + 'Rp ' + Math.round(a);
};

/* ---------- XP/energi/jam (identik game.js baris 62, 65, 80) ---------- */

export const need = (l: number): number => Math.round(300 * Math.pow(l, 1.3) / 10) * 10;
export const maxE = (): number => 120;
export const clockStr = (h: number): string => String(h).padStart(2, '0') + ':00';

/* ---------- jenjang karier (identik game.js baris 46, 63, 361) ---------- */

export const RANKS = [
  ['Pedagang', 1, 10], ['Juragan', 11, 25], ['Manajer', 26, 40],
  ['Pengusaha', 41, 60], ['Konglomerat', 61, 80], ['Business Empire', 81, 100],
] as const;

export const rankOf = (l: number): readonly [string, number, number] =>
  RANKS.find(r => l >= r[1] && l <= r[2]) || RANKS[RANKS.length - 1];

/** Nama jenjang + tingkat di dalamnya (identik tier() game.js baris 361). */
export const tierOf = (l: number): string => {
  const r = rankOf(l), p = (l - r[1]) / (r[2] - r[1] + 1);
  return r[0] + ' ' + (p < .34 ? 'Pemula' : p < .67 ? 'Madya' : 'Senior');
};

/* ---------- konstanta armada/riset/aset (salinan EKSAK game.js 21-37) ---------- */

export const V: Record<'motor' | 'pickup' | 'truk', { n: string; cap: number; cost: number; local?: number }> = {
  motor: { n: 'Kurir Motor', cap: 200, cost: 12e6, local: 1 },
  pickup: { n: 'Pickup', cap: 1000, cost: 35e6 },
  truk: { n: 'Truk Box', cap: 5000, cost: 120e6 },
};

export const RES: Record<string, { n: string; max: number; req: Record<string, number>; fx: string; col: number; lv?: number }> = {
  ops: { n: 'Manajemen Operasional', max: 5, req: {}, fx: '+3 slot karyawan dan +2% efisiensi tim per level', col: 0 },
  auto: { n: 'Otomatisasi Operasional', max: 5, req: { ops: 1 }, fx: '+6% efisiensi semua bisnis per level', col: 1 },
  eff: { n: 'Efisiensi Produksi', max: 5, req: { ops: 1 }, fx: '+10% output peternakan dan pabrik per level', col: 1 },
  rantai: { n: 'Rantai Pasok', max: 5, req: { auto: 1 }, fx: '-8% biaya logistik dan harga supplier per level', col: 2 },
  mkt: { n: 'Marketing', max: 5, req: { auto: 1 }, fx: '+5% permintaan pelanggan per level', col: 2 },
  menu: { n: 'Pengembangan Menu', max: 3, req: { eff: 1 }, fx: 'Membuka item menu dan layanan baru', col: 2 },
  fr: { n: 'Franchise', max: 3, req: { ops: 3 }, lv: 30, fx: 'Membuka 5 slot franchise per level', col: 3 },
};

export const A: Record<string, { n: string; cat: string; cost: number; d: string; one?: number }> = {
  kos: { n: 'Hotel', cat: 'Properti', cost: 90e6, d: '10 kamar per level, sewa Rp 55 rb per kamar per hari' },
  gudang: { n: 'Gudang Distribusi', cat: 'Properti', cost: 100e6, d: 'Kapasitas 12.000 kg per level' },
  lahan: { n: 'Lahan Kebun', cat: 'Lahan', cost: 60e6, d: '2 ha, panen sayur sekitar 90 kg per hari' },
  goreng: { n: 'Mesin Penggorengan Otomatis', cat: 'Mesin', cost: 45e6, d: 'Output pabrik +20%', one: 1 },
  inkubator: { n: 'Inkubator Ayam', cat: 'Mesin', cost: 40e6, d: 'Output peternakan +20%', one: 1 },
  freezer: { n: 'Freezer Industri', cat: 'Mesin', cost: 30e6, d: 'Kapasitas gudang +6.000 kg' },
};

/* ---------- rumus bisnis (identik game.js 72, 92-93, 204, 239) ---------- */

export const bizName = (b: Biz): string =>
  T[b.type].sh + ' ' + CITY[b.city].n.replace('Kota ', '') + (b.no > 1 ? ' ' + b.no : '');

export const isOpen = (b: Biz, h: number): boolean => h >= b.hours[0] && h < b.hours[1];

export const openCost = (t: BizId, c: CityId): number => Math.round(T[t].cost * CITY[c].rent / 1e5) * 1e5;

export const upCost = (b: Biz): number => Math.round(T[b.type].cost * .5 * b.lvl * CITY[b.city].rent / 1e5) * 1e5;

/** Beban sewa & operasional per hari (identik endDay() game.js baris 204). */
export const opexPerDay = (b: Biz): number => T[b.type].opex * Math.pow(b.lvl, .7) * CITY[b.city].rent;

/* ---------- gudang (identik game.js baris 73-74) ---------- */

export const gudangCap = (state: Pick<SaveState, 'assets'>): number =>
  state.assets.filter(a => a.type === 'gudang').reduce((s, a) => s + 12000 * a.lvl, 0)
  + state.assets.filter(a => a.type === 'freezer').length * 6000 || 3000;

export const gudangUsed = (state: Pick<SaveState, 'inv'>): number =>
  state.inv.daging + state.inv.bumbu + state.inv.ag * .15;

/** DayLog kosong (identik newDay() game.js baris 57) — fallback aman. */
export const emptyDay = (): DayLog => ({
  day: 0, inc: 0, exp: 0, capex: 0, cust: 0, cat: {}, ecat: {}, biz: {},
  moved: 0, train: 0, promo: 0, serv: 0, claimed: {},
});

export const todayOf = (state: Pick<SaveState, 'today'>): DayLog => state.today ?? emptyDay();
export const yesterdayOf = (state: Pick<SaveState, 'hist'>): DayLog | null =>
  state.hist.length ? state.hist[state.hist.length - 1] : null;

/* ---------- cuaca untuk HUD (identik v2.js baris 7-8) ---------- */

export const partOfDay = (h: number): string =>
  h >= 5 && h < 10 ? 'Pagi' : h >= 10 && h < 15 ? 'Siang' : h >= 15 && h < 18 ? 'Sore' : 'Malam';

/** Suhu derajat Celsius — rumus identik tempAt() v2.js baris 7. */
export const tempAt = (d: number, h: number, wseed: number): number => {
  const w = weatherOf(d, wseed);
  return Math.round(w.base - 5 * Math.cos((h - 14) / 24 * 2 * Math.PI) / 1.2
    - (raining(d, h, wseed) ? 3 : 0) - (w.kind === 'berawan' ? 1 : 0));
};

export const wxLabel = (d: number, h: number, wseed: number): string => {
  const w = weatherOf(d, wseed);
  return raining(d, h, wseed) ? 'Hujan' : w.kind === 'berawan' ? 'Berawan' : 'Cerah';
};

/* ---------- notifikasi (versi murni alerts() game.js baris 341-351) ---------- */

export interface HudAlert { cls: 'rd' | 'or' | 'gr' | ''; text: string; rail: string }

/**
 * Daftar peringatan untuk lonceng notifikasi. Logika identik alerts()
 * (game.js baris 341-351); `claimable` dihitung pemanggil dari
 * src/ts/missions.ts (claimableOf) agar modul ini tetap bebas dependensi
 * misi. Rail 'supply' legacy dipetakan ke 'logistik' (penamaan rail v3).
 */
export function alertsOf(state: SaveState, hour: number, claimable: number): HudAlert[] {
  const a: HudAlert[] = [];
  const day = todayOf(state);
  if (state.cash < 0) a.push({ cls: 'rd', text: 'Kas minus. Ambil pinjaman atau kurangi biaya.', rail: 'keuangan' });
  for (const b of state.biz) {
    if (b.type === 'resto' && b.stock < b.target * .3)
      a.push({ cls: 'or', text: bizName(b) + ': stok ayam goreng menipis (' + Math.floor(b.stock) + ' porsi).', rail: 'bisnis' });
    if (b.type === 'pabrik' && b.short && isOpen(b, hour) && !b.paused)
      a.push({ cls: 'or', text: bizName(b) + ': bahan baku kurang.', rail: 'produksi' });
    if (b.type === 'pabrik' && b.paused)
      a.push({ cls: 'gr', text: bizName(b) + ' sedang dijeda.', rail: 'produksi' });
  }
  const v = state.fleet.filter(x => x.cond < 40).length;
  if (v) a.push({ cls: 'or', text: v + ' kendaraan perlu perawatan.', rail: 'logistik' });
  const tired = state.staff.filter(s => s.stam < 25).length;
  if (tired) a.push({ cls: 'or', text: tired + ' karyawan kelelahan, efisiensi turun.', rail: 'sdm' });
  const un = state.staff.filter(s => !s.biz).length;
  if (un) a.push({ cls: 'gr', text: un + ' karyawan belum ditugaskan.', rail: 'sdm' });
  if (claimable) a.push({ cls: '', text: claimable + ' hadiah misi siap diklaim.', rail: 'misi' });
  if (!state.active) a.push({ cls: 'gr', text: 'Lab riset menganggur. Mulai riset baru.', rail: 'riset' });
  return a;
}

/** Ringkasan harian untuk kartu collapse (hari ini + kemarin). */
export function dailySummary(state: SaveState): { today: DayLog; yesterday: DayLog | null } {
  return { today: todayOf(state), yesterday: yesterdayOf(state) };
}
