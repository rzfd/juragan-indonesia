// Fase 5 (subsistem 2: aksi bangunan nyata) — modul MURNI (tanpa DOM/Pixi):
// upgrade bisnis/aset, promosi, jeda produksi pabrik, resep, target stok,
// beli otomatis, dan beli porsi supplier. Rumus disalin EKSAK dari jalur
// legacy supaya dunia v3 memakai aturan yang sama (angka jujur):
// - upgradeBiz    upbiz    game.js 663 (guard maks→energi→dana; pay+useE(10)
//                  + capex + inv += c + lvl++ DIGABUNG; resto menghitung
//                  ulang target; TANPA news — legacy hanya toast)
// - upgradeAsset  upasset  game.js 695 (c = A.cost × .6 × lvl; pay → capex
//                  → inv += c → lvl++; tombol legacy hanya untuk kos/gudang
//                  dan nonaktif di Lv 5 — game.js 487-488)
// - promoBiz      promo     game.js 667 (guard aktif→energi→dana; biaya =
//                  PENGELUARAN 'Pemasaran' via exp(), BUKAN capex; promo=24;
//                  today.promo++)
// - buyPorsi      buyporsi  game.js 674 (pay(200×porsiPrice) → exp 'Bahan
//                  Baku' → stock += 200) · porsiPrice game.js 77
// - togglePause   pause     game.js 677 (b.paused = !b.paused)
// - setRecipe     recipe    game.js 666 (b.recipe = v)
// - shiftTarget   target    game.js 672 (clamp(target ± 50, 50, 3000))
// - toggleAutoBuy autobuy   game.js 673 (b.auto = !b.auto)
// - bs            game.js 61 (slot statistik harian per bisnis, dibuat saat
//                  pertama dipakai — jalur exp() game.js 102)
// Semua fungsi murni atas state masukan; GAGAL validasi = state tak
// tersentuh sama sekali (dibuktikan test banding JSON penuh).
// Modul ini TIDAK masuk ts-bundle legacy: entry src/ts/index.ts tidak
// mengimpornya — dijaga tests/manage.test.js (penjaga E1).

import type { Asset, Biz, DayLog, DayStats, SaveState } from './types';
import { A, bizName, emptyDay, rps, upCost } from './hud';

/** Energi upgrade bisnis (useE(10) game.js 663). */
export const UPGRADE_ENERGY = 10;
/** Energi promosi (useE(10) game.js 667). */
export const PROMO_ENERGY = 10;
/** Level bisnis maksimal (guard b.lvl>=10 game.js 663). */
export const MAX_BIZ_LVL = 10;
/** Level aset maksimal (tombol nonaktif a.lvl>=5 game.js 487-488). */
export const MAX_ASSET_LVL = 5;
/** Lama promosi dalam jam (promo game.js 667). */
export const PROMO_HOURS = 24;
/** Porsi per pembelian supplier (buyporsi game.js 674). */
export const PORSI_PER_BUY = 200;
/** Batas target stok restoran (clamp game.js 672). */
export const TARGET_MIN = 50;
export const TARGET_MAX = 3000;

export type ManageReason = 'tidakada' | 'tipe' | 'maks' | 'aktif' | 'resep' | 'energi' | 'dana';

export type ManageResult = { ok: true; msg: string } | { ok: false; reason: ManageReason; msg: string };

const fail = (reason: ManageReason, msg: string): ManageResult => ({ ok: false, reason, msg });

/** Biaya promosi (promo game.js 667: 1e6 × level). */
export const promoCost = (b: Pick<Biz, 'lvl'>): number => 1e6 * b.lvl;

/** Biaya upgrade aset (upasset game.js 695: A.cost × .6 × level). */
export const assetUpCost = (a: Pick<Asset, 'type' | 'lvl'>): number => A[a.type].cost * .6 * a.lvl;

/** Harga porsi supplier (porsiPrice game.js baris 77). */
export const porsiPrice = (state: Pick<SaveState, 'econ' | 'res'>): number =>
  Math.round(12500 * (state.econ.daging / 30000) * (1 - .08 * state.res.rantai));

/** Hari-inisasi aman (padanan newDay fallback build.ts). */
function ensureToday(state: SaveState): DayLog {
  if (state.today === null || state.today === undefined) state.today = emptyDay();
  return state.today;
}

/** bs (identik game.js baris 61): slot statistik harian bisnis, dibuat
 *  saat pertama dipakai — dipakai jalur exp() game.js 102. */
function bs(state: SaveState, b: Biz): DayStats {
  const D = ensureToday(state);
  return D.biz[b.id] || (D.biz[b.id] = { rev: 0, cost: 0, cust: 0, lost: 0, cap: 0, made: 0, out: 0, sup: 0 });
}

/**
 * Upgrade bisnis satu level — MUTASI ATOMIK (padanan upbiz game.js 663
 * tanpa toast/render): guard maks → energi → dana (urutan useE sebelum
 * pay, persis legacy); lalu pay + useE + capex + inv + lvl bergerak
 * BERSAMA. Kalau guard gagal, state TIDAK disentuh.
 */
export function upgradeBiz(state: SaveState, id: string): ManageResult {
  const b = state.biz.find(x => x.id === id);
  if (!b) return fail('tidakada', 'Bisnis tidak ditemukan.');
  if (b.lvl >= MAX_BIZ_LVL) return fail('maks', 'Level maksimal tercapai (Lv 10).');
  const c = upCost(b);
  if (state.energy < UPGRADE_ENERGY) return fail('energi', 'Energi kurang, butuh 10 energi.');
  if (state.cash < c) return fail('dana', 'Kas tidak cukup, butuh ' + rps(c) + '.');
  const D = ensureToday(state);
  state.cash -= c;                       // pay+capex game.js 103: kas, hari ini, total
  D.capex += c;
  state.total.capex += c;
  state.energy -= UPGRADE_ENERGY;        // useE(10) game.js 663
  b.inv += c;                             // investasi bertambah (upbiz game.js 663)
  b.lvl++;
  if (b.type === 'resto')                // target mengikuti level (upbiz game.js 663)
    b.target = Math.round(90 * Math.pow(b.lvl, .85) / 10) * 10;
  return { ok: true, msg: bizName(b) + ' naik ke Lv ' + b.lvl + '.' };
}

/**
 * Upgrade aset kos/gudang (padanan upasset game.js 695). Legacy hanya
 * memasang tombol untuk dua tipe itu (game.js 487-488) — tipe lain
 * ditolak jujur, bukan pura-pura bisa.
 */
export function upgradeAsset(state: SaveState, id: string): ManageResult {
  const a = state.assets.find(x => x.id === id);
  if (!a) return fail('tidakada', 'Aset tidak ditemukan.');
  if (a.type !== 'kos' && a.type !== 'gudang') return fail('tipe', 'Tipe aset ini tidak punya jalur upgrade di aturan legacy.');
  if (a.lvl >= MAX_ASSET_LVL) return fail('maks', 'Level aset maksimal (Lv 5).');
  const c = assetUpCost(a);
  if (state.cash < c) return fail('dana', 'Kas tidak cukup, butuh ' + rps(c) + '.');
  const D = ensureToday(state);
  state.cash -= c;                       // pay+capex game.js 103
  D.capex += c;
  state.total.capex += c;
  a.inv += c;                            // upasset game.js 695
  a.lvl++;
  return { ok: true, msg: A[a.type].n + ' naik ke Lv ' + a.lvl + '.' };
}

/**
 * Jalankan promosi (padanan promo game.js 667): guard aktif → energi →
 * dana. Biaya dicatat sebagai PENGELUARAN pemasaran (exp, bukan capex),
 * energi 10, promosi 24 jam, penghitung today.promo maju.
 */
export function promoBiz(state: SaveState, id: string): ManageResult {
  const b = state.biz.find(x => x.id === id);
  if (!b) return fail('tidakada', 'Bisnis tidak ditemukan.');
  if (b.promo > 0) return fail('aktif', 'Promosi masih berjalan.');
  const c = promoCost(b);
  if (state.energy < PROMO_ENERGY) return fail('energi', 'Energi kurang, butuh 10 energi.');
  if (state.cash < c) return fail('dana', 'Kas tidak cukup, butuh ' + rps(c) + '.');
  const D = ensureToday(state);
  state.cash -= c;                        // exp(c,'Pemasaran',b) game.js 102
  D.exp += c;
  D.ecat['Pemasaran'] = (D.ecat['Pemasaran'] || 0) + c;
  bs(state, b).cost += c;
  state.total.exp += c;
  state.energy -= PROMO_ENERGY;
  b.promo = PROMO_HOURS;
  D.promo++;
  return { ok: true, msg: 'Promosi ' + bizName(b) + ' aktif 24 jam, permintaan +30%.' };
}

/** Beli 200 porsi dari supplier (padanan buyporsi game.js 674). */
export function buyPorsi(state: SaveState, id: string): ManageResult {
  const b = state.biz.find(x => x.id === id);
  if (!b || b.type !== 'resto') return fail('tipe', 'Hanya restoran yang memakai pasokan porsi.');
  const c = PORSI_PER_BUY * porsiPrice(state);
  if (state.cash < c) return fail('dana', 'Kas tidak cukup, butuh ' + rps(c) + '.');
  const D = ensureToday(state);
  state.cash -= c;                        // exp(c,'Bahan Baku',b) game.js 102
  D.exp += c;
  D.ecat['Bahan Baku'] = (D.ecat['Bahan Baku'] || 0) + c;
  bs(state, b).cost += c;
  state.total.exp += c;
  b.stock += PORSI_PER_BUY;
  return { ok: true, msg: PORSI_PER_BUY + ' porsi dikirim ke ' + bizName(b) + '.' };
}

/** Jeda/lanjut produksi pabrik (padanan pause game.js 677 — toggle murni). */
export function togglePause(state: SaveState, id: string): ManageResult {
  const b = state.biz.find(x => x.id === id);
  if (!b) return fail('tidakada', 'Bisnis tidak ditemukan.');
  b.paused = !b.paused;
  return { ok: true, msg: bizName(b) + (b.paused ? ' produksi dijeda.' : ' produksi dilanjutkan.') };
}

/** Pilih resep pabrik (padanan recipe game.js 666). */
export function setRecipe(state: SaveState, id: string, recipe: string): ManageResult {
  const b = state.biz.find(x => x.id === id);
  if (!b) return fail('tidakada', 'Bisnis tidak ditemukan.');
  if (b.type !== 'pabrik') return fail('tipe', 'Hanya pabrik yang punya resep.');
  if (recipe !== 'auto' && recipe !== 'ag' && recipe !== 'ng') return fail('resep', 'Resep tidak dikenal.');
  b.recipe = recipe;
  const label = recipe === 'auto' ? 'otomatis' : recipe === 'ag' ? 'ayam goreng' : 'nugget';
  return { ok: true, msg: 'Resep ' + bizName(b) + ': ' + label + '.' };
}

/** Target stok restoran ±50 (padanan target game.js 672, clamp 50..3000). */
export function shiftTarget(state: SaveState, id: string, delta: number): ManageResult {
  const b = state.biz.find(x => x.id === id);
  if (!b) return fail('tidakada', 'Bisnis tidak ditemukan.');
  if (b.type !== 'resto') return fail('tipe', 'Hanya restoran yang punya target stok.');
  b.target = Math.max(TARGET_MIN, Math.min(TARGET_MAX, b.target + delta));
  return { ok: true, msg: 'Target stok ' + b.target + ' porsi.' };
}

/** Toggle beli otomatis supplier (padanan autobuy game.js 673). */
export function toggleAutoBuy(state: SaveState, id: string): ManageResult {
  const b = state.biz.find(x => x.id === id);
  if (!b) return fail('tidakada', 'Bisnis tidak ditemukan.');
  b.auto = !b.auto;
  return { ok: true, msg: 'Beli otomatis ' + (b.auto ? 'aktif' : 'mati') + '.' };
}
