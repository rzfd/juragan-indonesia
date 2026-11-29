// Fase 5 (subsistem 1: konstruksi) — mode bangun MURNI (tanpa DOM/Pixi):
// validasi petak berlapis + charge atomik + pembentukan bisnis baru.
// Rumus disalin EKSAK dari jalur legacy supaya dunia v3 memakai aturan
// yang sama (angka jujur, tidak karangan):
// - BUILDABLE        src/v2.js baris 169 (urutan katalog mode kota)
// - canAfford        src/v2.js baris 187
// - kconfirm         src/game.js baris 716 (validasi jalan/terisi/wilayah
//                    + useE(20) + pay + capex + addBiz + news)
// - addBiz           src/game.js baris 110 (bentuk bisnis baru persis:
//                    rep 72, menu bawaan, inv=openCost, no per kota)
// - nid/capex        src/game.js baris 56, 103
// - news             src/game.js baris 240 (unshift + cap 40)
// Semua fungsi murni atas state masukan; pembatalan TIDAK menyentuh
// state sama sekali (gratis, spec §Buildings "free cancellation").
// Modul ini TIDAK masuk ts-bundle legacy: entry src/ts/index.ts tidak
// mengimpornya — dijaga tests/build.test.js (penjaga E1).

import type { Biz, BizId, CityId, RegionId, SaveState } from './types';
import { CITY, MENU, REG, T } from './data';
import { emptyDay, openCost } from './hud';
import { GRID, isRoad, occAt } from './world';

/** Urutan katalog mode bangun (identik BUILDABLE v2.js baris 169). */
export const BUILDABLE: BizId[] = ['gerobak', 'kios', 'warung', 'kopi', 'resto', 'mini', 'karaoke', 'bianglala', 'ternak', 'sapi', 'pabrik'];

/** Energi membuka bisnis (useE(20) game.js baris 716). */
export const BUILD_ENERGY = 20;

export type BuildReason = 'luar' | 'jalan' | 'terisi' | 'wilayah' | 'dana' | 'energi';

/** Teks alasan penolakan untuk UI (id-ID). */
export const REASON_TEXT: Record<BuildReason, string> = {
  luar: 'Petak di luar kota.',
  jalan: 'Petak jalan tidak bisa dibangun.',
  terisi: 'Petak sudah terpakai.',
  wilayah: 'Wilayah kota ini belum terbuka.',
  dana: 'Kas tidak cukup.',
  energi: 'Energi kurang, butuh 20.',
};

/** State tampilan panel Bangun (dibaca ulang hanya saat event, bukan per frame). */
export interface BuildUIState {
  type: BizId | null;
  pending: { type: BizId; i: number; j: number } | null;
  msg: string | null;
}

/** regOpen (identik game.js baris 71). */
export const regOpen = (state: Pick<SaveState, 'lvl'>, r: RegionId): boolean =>
  state.lvl >= REG[r].lv;

/** Dana + energi cukup (identik canAfford v2.js baris 187). */
export const canAfford = (state: Pick<SaveState, 'cash' | 'energy'>, t: BizId, c: CityId): boolean =>
  !!t && state.cash >= openCost(t, c) && state.energy >= BUILD_ENERGY;

/**
 * Validasi berlapis satu petak — null berarti BOLEH dibangun.
 * Urutan: luar grid → jalan → terokupansi (tileOk world.ts) → wilayah
 * terkunci → kas → energi (kconfirm game.js baris 716).
 */
export function placeReason(
  state: Pick<SaveState, 'biz' | 'assets' | 'cash' | 'energy' | 'lvl'>,
  c: CityId, t: BizId, i: number, j: number,
): BuildReason | null {
  if (i < 0 || j < 0 || i >= GRID || j >= GRID) return 'luar';
  if (isRoad(i, j)) return 'jalan';
  if (occAt(state, c, i, j)) return 'terisi';
  if (!regOpen(state, CITY[c].r)) return 'wilayah';
  if (state.cash < openCost(t, c)) return 'dana';
  if (state.energy < BUILD_ENERGY) return 'energi';
  return null;
}

/** nid (identik game.js baris 56): 'x' + penghitung uid yang maju. */
export const nid = (state: Pick<SaveState, 'uid'>): string => 'x' + state.uid++;

export type BuildResult = { ok: true; biz: Biz } | { ok: false; reason: BuildReason };

/**
 * Bangun bisnis di petak — MUTASI ATOMIK atas state (padanan kconfirm
 * game.js baris 716 tanpa toast/render, yang jadi urusan pemanggil):
 * validasi ulang → pay + useE + capex digabung → addBiz → news.
 * Kalau validasi gagal, state TIDAK disentuh sama sekali.
 */
export function buildBiz(state: SaveState, c: CityId, t: BizId, tile: { i: number; j: number }): BuildResult {
  const bad = placeReason(state, c, t, tile.i, tile.j);
  if (bad) return { ok: false, reason: bad };
  const cost = openCost(t, c);

  // charge atomik (pay/useE/capex game.js baris 103-105, urutan kconfirm 716):
  // kas, energi, capex hari ini dan total bergerak BERSAMA atau tidak sama sekali.
  if (state.today === null || state.today === undefined) state.today = emptyDay();
  state.cash -= cost;
  state.today.capex += cost;
  state.total.capex += cost;
  state.energy -= BUILD_ENERGY;

  // bentuk bisnis baru (identik addBiz game.js baris 110 untuk lvl 1).
  const b: Biz = {
    id: nid(state), type: t, city: c, lvl: 1, price: 1, rep: 72, stock: 0, target: 0,
    hours: [T[t].hours[0], T[t].hours[1]],
    promo: 0,
    menu: MENU[t] ? [MENU[t][0].id] : [],
    recipe: 'auto', paused: false, auto: true, short: false,
    inv: cost,
    no: state.biz.filter(x => x.type === t && x.city === c).length + 1,
    tile: { i: tile.i, j: tile.j },
  };
  // resto langsung siap jual (addBiz: target=round(90·lvl^0.85/10)·10, stock=target)
  if (t === 'resto') { b.target = 90; b.stock = 90; }
  state.biz.push(b);

  // berita (identik news() game.js baris 240: unshift + cap 40; tanpa toast).
  state.news.unshift({ d: state.day, h: state.hour, t: T[t].n + ' baru dibangun di ' + CITY[c].n + '!', k: 'good' });
  if (state.news.length > 40) state.news.pop();

  return { ok: true, biz: b };
}
