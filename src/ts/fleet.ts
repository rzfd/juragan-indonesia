// Fase 5 (subsistem 3 langkah 2: logistik nyata) — modul MURNI (tanpa
// DOM/Pixi): servis armada, beli armada, dan optimasi rute. Rumus disalin
// EKSAK dari jalur legacy supaya dunia v3 memakai aturan yang sama:
// - serviceVeh     servis   game.js 683 (c = (100−cond)×60e3; pay → exp
//                   'Logistik' → cond=100 → today.serv++ — dipakai misi
//                   harian d5 'Servis 1 kendaraan'; tombol legacy nonaktif
//                   di cond ≥ 99 (game.js 445) → tolak jujur 'maks')
// - buyVeh         buyveh   game.js 684 (pay(V[k].cost) → capex →
//                   S.fleet.push({id:nid(), type:k, cond:100}))
// - optimizeRoutes route    game.js 685 (guard aktif → useE(10) → pay(2 jt);
//                   exp 'Logistik'; energi −10; routeOpt = 7 hari −20%)
// - serviceCost             label tombol legacy (game.js 445:
//                   rps((100−cond)×60e3))
// Energi TIDAK dipakai servis/beli (legacy memang tanpa useE di 683/684).
// Semua fungsi murni atas state masukan; GAGAL validasi = state tak
// tersentuh sama sekali (dibuktikan tests/fleet.test.js banding JSON).
// Modul ini TIDAK masuk ts-bundle legacy: entry src/ts/index.ts tidak
// mengimpornya — dijaga tests/fleet.test.js (penjaga E1).

import type { SaveState, Vehicle, VehicleId } from './types';
import { V, emptyDay, rps } from './hud';
import { nid } from './build';
import type { ManageResult } from './manage';

/** Kondisi di atas nilai ini tidak butuh servis (tombol legacy nonaktif). */
export const SERVICE_MAX_COND = 99;
/** Biaya servis per poin kondisi (servis game.js 683: ×60e3). */
export const SERVICE_PER_POINT = 60e3;
/** Biaya & energi optimasi rute (route game.js 685). */
export const ROUTE_OPT_COST = 2e6;
export const ROUTE_OPT_ENERGY = 10;
/** Lama optimasi rute dalam hari (route game.js 685). */
export const ROUTE_OPT_DAYS = 7;

/** Biaya servis kendaraan (servis game.js 683). */
export const serviceCost = (v: Pick<Vehicle, 'cond'>): number =>
  (100 - v.cond) * SERVICE_PER_POINT;

/** Hari-inisiasi aman (padanan fallback manage.ts — bukan bagian rumus). */
function ensureToday(state: SaveState) {
  if (state.today === null || state.today === undefined) state.today = emptyDay();
  return state.today;
}

/** exp (identik game.js 102, tanpa slot bisnis — legacy memakai null). */
function expLog(state: SaveState, a: number): void {
  const D = ensureToday(state);
  state.cash -= a;
  D.exp += a;
  D.ecat['Logistik'] = (D.ecat['Logistik'] || 0) + a;
  state.total.exp += a;
}

/**
 * Servis satu kendaraan (padanan servis game.js 683 tanpa toast/render):
 * guard ada → kondisi prima (tombol legacy nonaktif cond ≥ 99) → dana;
 * lalu pay+exp 'Logistik' ATOMIK, cond = 100, today.serv++.
 */
export function serviceVeh(state: SaveState, id: string): ManageResult {
  const v = state.fleet.find(x => x.id === id);
  if (!v) return { ok: false, reason: 'tidakada', msg: 'Kendaraan tidak ditemukan.' };
  if (v.cond >= SERVICE_MAX_COND) return { ok: false, reason: 'maks', msg: 'Kondisi sudah prima, servis tidak diperlukan.' };
  const c = serviceCost(v);
  if (state.cash < c) return { ok: false, reason: 'dana', msg: 'Kas tidak cukup, butuh ' + rps(c) + '.' };
  expLog(state, c);                     // exp(c,'Logistik',null) game.js 683
  v.cond = 100;
  ensureToday(state).serv++;            // S.today.serv++ (misi harian d5)
  return { ok: true, msg: V[v.type].n + ' selesai diservis.' };
}

/**
 * Beli kendaraan baru (padanan buyveh game.js 684): guard tipe → dana;
 * lalu pay+capex ATOMIK dan armada baru cond 100 masuk daftar.
 */
export function buyVeh(state: SaveState, k: string): ManageResult {
  if (!(k in V)) return { ok: false, reason: 'tipe', msg: 'Kendaraan tidak dikenal.' };
  const c = V[k as VehicleId].cost;
  if (state.cash < c) return { ok: false, reason: 'dana', msg: 'Kas tidak cukup, butuh ' + rps(c) + '.' };
  const D = ensureToday(state);
  state.cash -= c;                      // pay+capex game.js 103
  D.capex += c;
  state.total.capex += c;
  state.fleet.push({ id: nid(state), type: k as VehicleId, cond: 100 });
  return { ok: true, msg: V[k as VehicleId].n + ' baru siap jalan.' };
}

/**
 * Optimasi rute (padanan route game.js 685): guard masih berjalan → energi
 * (urutan useE sebelum pay, persis legacy) → dana; lalu pay+exp 'Logistik'
 * 2 jt, energi −10, routeOpt = 7 (biaya kirim −20% selama 7 hari —
 * pengali logCost game.js 95).
 */
export function optimizeRoutes(state: SaveState): ManageResult {
  if (state.routeOpt > 0) return { ok: false, reason: 'aktif', msg: 'Optimasi rute masih berjalan.' };
  if (state.energy < ROUTE_OPT_ENERGY) return { ok: false, reason: 'energi', msg: 'Energi kurang, butuh ' + ROUTE_OPT_ENERGY + ' energi.' };
  if (state.cash < ROUTE_OPT_COST) return { ok: false, reason: 'dana', msg: 'Kas tidak cukup, butuh ' + rps(ROUTE_OPT_COST) + '.' };
  expLog(state, ROUTE_OPT_COST);        // exp(2e6,'Logistik',null) game.js 685
  state.energy -= ROUTE_OPT_ENERGY;
  state.routeOpt = ROUTE_OPT_DAYS;
  return { ok: true, msg: 'Rute dioptimasi, biaya kirim -20% selama ' + ROUTE_OPT_DAYS + ' hari.' };
}
