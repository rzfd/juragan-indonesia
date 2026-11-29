// Fase 4 — definisi misi (utama/harian/pencapaian) versi MURNI atas
// SaveState, untuk panel rail "Misi" dan lencana notifikasi shell v3.
// Salinan EKSAK dari src/game.js baris 243-270 (MAIN/DAILY/ACH, isDone,
// claimable) dan baris 96-98 (invValue/assetValue/worth) — closure global S
// diubah jadi parameter state, tanpa mengubah rumus/target/nilai hadiah
// sedikit pun. game.js tetap memakai salinannya sendiri sampai subsistem
// misi/progression dimigrasikan (fase 5/7) — pola yang sama dengan
// world.ts/actors.ts (legacy tetap otoritatif, v3 salinan teruji).
// Modul ini TIDAK masuk ts-bundle legacy (dijaga tests/hud.test.js).
import type { SaveState } from './types';
import { CITY } from './data';
import { V } from './hud';

/* ---------- nilai kekayaan (identik game.js baris 96-98) ---------- */

export const invValue = (s: Pick<SaveState, 'inv'>): number =>
  s.inv.daging * 25000 + s.inv.bumbu * 20000 + s.inv.ag * 3000;

export const assetValue = (s: Pick<SaveState, 'biz' | 'assets' | 'fleet' | 'inv'>): number =>
  s.biz.reduce((a, b) => a + b.inv * .7, 0)
  + s.assets.reduce((a, x) => a + x.inv * .75, 0)
  + s.fleet.reduce((a, v) => a + V[v.type].cost * .7 * v.cond / 100, 0)
  + invValue(s);

export const worth = (s: Pick<SaveState, 'biz' | 'assets' | 'fleet' | 'inv' | 'cash' | 'debt'>): number =>
  s.cash + assetValue(s) - s.debt;

/* ---------- misi (identik game.js baris 243-268; f kini murni) ---------- */

export interface Mission { id: string; n: string; f: (s: SaveState) => [number, number]; g: number; c?: number }

export const MAIN: Mission[] = [
  { id: 'm1', n: 'Buka 1 cabang restoran lagi', f: s => [Math.max(0, s.biz.filter(b => b.type === 'resto').length - 1), 1], g: 100, c: 5e6 },
  { id: 'm2', n: 'Tingkatkan reputasi sebuah bisnis ke 90', f: s => [Math.floor(Math.max(0, ...s.biz.map(b => b.rep))), 90], g: 50, c: 3e6 },
  { id: 'm3', n: 'Punya bisnis di 2 wilayah', f: s => [new Set(s.biz.map(b => CITY[b.city].r)).size, 2], g: 75, c: 5e6 },
  { id: 'm4', n: 'Selesaikan riset Otomatisasi Lv 3', f: s => [s.res.auto, 3], g: 100, c: 4e6 },
  { id: 'm5', n: 'Laba bersih Rp 15 jt dalam sehari', f: s => [Math.floor(Math.max(0, ...s.hist.map(d => d.inc - d.exp), s.today ? s.today.inc - s.today.exp : 0) / 1e6), 15], g: 120, c: 0 },
  { id: 'm6', n: 'Miliki 20 karyawan', f: s => [s.staff.length, 20], g: 80, c: 5e6 },
  { id: 'm7', n: 'Upgrade Pabrik Olahan ke Lv 3', f: s => [Math.max(0, ...s.biz.filter(b => b.type === 'pabrik').map(b => b.lvl)), 3], g: 100, c: 8e6 },
  { id: 'm8', n: 'Capai Level 30', f: s => [s.lvl, 30], g: 200, c: 20e6 },
  { id: 'm9', n: 'Jual franchise pertama', f: s => [s.fr.length, 1], g: 300, c: 0 },
];

export const DAILY: Mission[] = [
  { id: 'd1', n: 'Layani 800 pelanggan hari ini', f: s => [s.today ? s.today.cust : 0, 800], g: 20 },
  { id: 'd2', n: 'Latih 1 karyawan', f: s => [s.today ? s.today.train : 0, 1], g: 10 },
  { id: 'd3', n: 'Jalankan 1 promosi', f: s => [s.today ? s.today.promo : 0, 1], g: 10 },
  { id: 'd4', n: 'Pendapatan Rp 30 jt hari ini', f: s => [Math.floor((s.today ? s.today.inc : 0) / 1e6), 30], g: 25 },
  { id: 'd5', n: 'Servis 1 kendaraan', f: s => [s.today ? s.today.serv : 0, 1], g: 10 },
];

export const ACH: Mission[] = [
  { id: 'a1', n: 'Layani 10.000 pelanggan', f: s => [s.cnt.cust, 10000], g: 150 },
  { id: 'a2', n: 'Kekayaan bersih Rp 1 M', f: s => [Math.floor(worth(s) / 1e6), 1000], g: 200 },
  { id: 'a3', n: 'Punya 10 bisnis', f: s => [s.biz.length, 10], g: 150 },
  { id: 'a4', n: 'Total 15 level riset', f: s => [Object.values(s.res).reduce((a, b) => a + b, 0), 15], g: 150 },
  { id: 'a5', n: 'Armada 5 kendaraan', f: s => [s.fleet.length, 5], g: 100 },
  { id: 'a6', n: 'Bisnis di 3 wilayah', f: s => [new Set(s.biz.map(b => CITY[b.city].r)).size, 3], g: 200 },
];

export const isDone = (s: SaveState, m: Mission): boolean => { const [c, t] = m.f(s); return c >= t; };

/** Progres misi (clamp ke target) untuk bar di panel. */
export const missionProgress = (s: SaveState, m: Mission): { cur: number; tot: number; done: boolean } => {
  const [c, t] = m.f(s);
  return { cur: Math.min(c, t), tot: t, done: c >= t };
};

/** Jumlah hadiah siap diklaim (identik claimable() game.js baris 270). */
export function claimableOf(s: SaveState): number {
  return MAIN.filter(m => !s.claimed[m.id] && isDone(s, m)).length
    + ACH.filter(m => !s.claimed[m.id] && isDone(s, m)).length
    + DAILY.filter(m => !(s.today ? s.today.claimed[m.id] : 0) && isDone(s, m)).length;
}
