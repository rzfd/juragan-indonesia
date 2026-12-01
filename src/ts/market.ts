// Fase 7 (subsistem penutup — sapu aksi legacy tanpa tombol v3,
// KNOWN-ISSUES #43) — modul MURNI (tanpa DOM/Pixi): PASAR MANUAL bumbu/
// daging + cadangan gudang + pengalih produksi. Rumus disalin EKSAK dari
// jalur legacy (nomor baris src/game.js) supaya dunia v3 memakai aturan
// yang sama:
// - buyBumbuManual  bumbu  game.js 678 → buyBumbu 199 (jalur MANUAL:
//                     guard dana pay() → exp 'Bahan Baku' → bumbu += kg;
//                     jalur AUTO tetap dipakai simHour lewat economy.ts —
//                     678 memanggil FUNGSI YANG SAMA, bukan salinan kedua)
// - buyDaging       buydaging game.js 680 (c = 100×econ.daging; guard pay;
//                     exp 'Bahan Baku'; daging += 100 kg — legacy tanpa
//                     toast, v3 memberi pesan panel faktual kelas #32)
// - sellDaging      selldaging game.js 679 (q = min(100, floor(daging));
//                     q ≤ 0 → teks tolakan legacy 'Stok daging kosong';
//                     daging −= q; inc q×econ.daging×.85 'Penjualan Pasar'
//                     ke slot bisnis TERNAK bila ada — persis argumen
//                     ketiga legacy; teks sukses legacy 'Jual X kg daging')
// - shiftReserve    reserve  game.js 681 (S.set.reserve = clamp(
//                     reserve + delta, 0, 5000) — gratis, tanpa toast di
//                     legacy; v3 pesan panel faktual)
// - toggleSetting   set      game.js 682 (S.set[k] = !S.set[k] — kunci
//                     boolean legacy: toast/autoBumbu/sellSurplus; kunci
//                     lain ditolak jujur 'tidakada' supaya tombol v3 tidak
//                     bisa membalak-balikkan field sewenang-wenang)
// Kejujuran UI: pengalih 'toast' DIIZINKAN modul murni (paritas state)
// tetapi TIDAK diberi tombol v3 — pipeline toast berita endDay belum
// dimigrasi (kelas kebijakan KNOWN-ISSUES #32/#36), tombol tanpa efek
// = tombol palsu; pengalih yang diberi tombol: autoBumbu/sellSurplus
// (blok Pasar & gudang seksi Produksi, padanan baris legacy 436-437).
// Helper salinan terdokumentasi (pola modul-murni: fleet.ts expLog,
// company.ts exp/news): inc (game.js 101) + addXp (106) + bs (61) +
// ensureToday — ekonomi memang tidak diimpor untuk INC supaya modul
// tetap berdiri sendiri (buyBumbuManual mengevaluasi harga lewat
// bumbuPrice economy.ts = salinan game.js 78 yang SAMA).
// Semua fungsi murni atas state masukan; GAGAL validasi = state tak
// tersentuh sama sekali (dibuktikan tests/market.test.js banding JSON
// penuh termasuk seed RNG). Modul ini TIDAK masuk ts-bundle legacy:
// entry src/ts/index.ts tidak mengimpornya — dijaga tests/market.test.js
// (penjaga E1).

import type { Biz, DayLog, DayStats, SaveState } from './types';
import { emptyDay, need, maxE, rp, rps } from './hud';
import { buyBumbu, bumbuPrice } from './economy';

/** Hasil aksi pasar — bentuk sama dengan ManageResult/CompanyResult. */
export type MarketResult = { ok: true; msg: string } | { ok: false; reason: string; msg: string };

const fail = (reason: string, msg: string): MarketResult => ({ ok: false, reason, msg });

/** Batas cadangan daging di gudang (clamp reserve game.js 681: 0..5000). */
export const RESERVE_MIN = 0;
export const RESERVE_MAX = 5000;
/** Lonjakan tombol cadangan legacy (reserve ±50 game.js 438/681). */
export const RESERVE_STEP = 50;
/** Kunci pengalih legacy yang sah untuk aksi `set` (game.js 573, 436-437, 682). */
export const SET_KEYS: readonly string[] = ['toast', 'autoBumbu', 'sellSurplus'];

const clamp = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));

/* ---------- helper state (salinan EKSAK game.js 57/61/101/106) ---------- */

/** Hari-inisiasi aman (fallback padanan newDay() — lihat emptyDay hud.ts). */
function ensureToday(state: SaveState): DayLog {
  if (state.today === null || state.today === undefined) state.today = emptyDay();
  return state.today;
}

/** bs (identik game.js baris 61): slot statistik harian per bisnis. */
function bs(state: SaveState, b: Biz): DayStats {
  const D = ensureToday(state);
  return D.biz[b.id] || (D.biz[b.id] = { rev: 0, cost: 0, cust: 0, lost: 0, cap: 0, made: 0, out: 0, sup: 0 });
}

/** addXp (identik game.js baris 106 tanpa toast) — dipanggil inc(). */
function addXp(state: SaveState, x: number): void {
  state.xp += x;
  while (state.xp >= need(state.lvl) && state.lvl < 100) {
    state.xp -= need(state.lvl);
    state.lvl++;
    state.gems += 25;
    state.energy = maxE();
  }
}

/** inc (identik game.js baris 101): kas + buku harian + total + XP
 *  (+ slot bisnis bila diberikan — dipakai sellDaging ke bisnis ternak). */
function inc(state: SaveState, a: number, cat: string, b?: Biz | null): void {
  const D = ensureToday(state);
  state.cash += a;
  D.inc += a;
  D.cat[cat] = (D.cat[cat] || 0) + a;
  if (b) bs(state, b).rev += a;
  state.total.inc += a;
  addXp(state, a / 10000);
}

/* ---------- pasar manual (identik game.js 678-680) ---------- */

/**
 * Beli bumbu lewat tombol manual (padanan bumbu game.js 678 tanpa
 * toast/render): guard dana (teks tolakan pay() legacy), lalu FUNGSI
 * buyBumbu YANG SAMA dengan jalur simHour (economy.ts salinan game.js
 * 199, auto=false → guard dana dihormati di sini) — exp 'Bahan Baku'
 * ke buku harian, bumbu masuk gudang. Harga = bumbuPrice (game.js 78:
 * harga pasar × pengali event bumbu × diskon riset rantai).
 */
export function buyBumbuManual(state: SaveState, kg: number): MarketResult {
  if (!(kg > 0)) return fail('tidakada', 'Jumlah bumbu tidak valid.');
  const c = kg * bumbuPrice(state);
  if (state.cash < c) return fail('dana', 'Kas tidak cukup, butuh ' + rps(c) + '.');
  buyBumbu(state, kg, false);                          // game.js 678 → 199 (jalur manual)
  return { ok: true, msg: 'Beli ' + kg + ' kg bumbu (' + rp(c) + ').' };
}

/**
 * Beli 100 kg daging dari pasar (padanan buydaging game.js 680 tanpa
 * toast/render): c = 100 × harga pasar; guard dana; exp 'Bahan Baku'
 * (BUKAN capex — bahan baku adalah pengeluaran operasional); daging
 * masuk gudang. Legacy memang tanpa toast — pesan v3 = umpan balik
 * panel faktual (kelas #32).
 */
export function buyDaging(state: SaveState): MarketResult {
  const c = 100 * state.econ.daging;
  if (state.cash < c) return fail('dana', 'Kas tidak cukup, butuh ' + rps(c) + '.');
  const D = ensureToday(state);
  state.cash -= c;                                     // exp(c,'Bahan Baku',null) game.js 680
  D.exp += c;
  D.ecat['Bahan Baku'] = (D.ecat['Bahan Baku'] || 0) + c;
  state.total.exp += c;
  state.inv.daging += 100;
  return { ok: true, msg: 'Beli 100 kg daging (' + rp(c) + ').' };
}

/**
 * Jual 100 kg daging ke pasar (padanan selldaging game.js 679 tanpa
 * toast/render): q = min(100, floor(sisa)) — stok kosong → teks tolakan
 * legacy EKSAK; pendapatan q × harga pasar × .85 lewat inc() 'Penjualan
 * Pasar' dicatat ke slot bisnis TERNAK bila ada (argumen ketiga legacy);
 * teks sukses legacy 'Jual X kg daging'.
 */
export function sellDaging(state: SaveState): MarketResult {
  const q = Math.min(100, Math.floor(state.inv.daging));
  if (q <= 0) return fail('kosong', 'Stok daging kosong');
  state.inv.daging -= q;
  inc(state, q * state.econ.daging * .85, 'Penjualan Pasar',
    state.biz.find(b => b.type === 'ternak') || null);  // game.js 679
  return { ok: true, msg: 'Jual ' + q + ' kg daging.' };
}

/* ---------- cadangan & pengalih (identik game.js 681-682) ---------- */

/**
 * Geser cadangan daging (padanan reserve game.js 681 tanpa toast):
 * clamp(reserve + delta, 0, 5000) — GRATIS, dipakai aturan jual surplus
 * jam 21 (simHour: jual ke atas reserve, sisakan reserve).
 */
export function shiftReserve(state: SaveState, delta: number): MarketResult {
  const before = state.set.reserve;
  state.set.reserve = clamp(state.set.reserve + delta, RESERVE_MIN, RESERVE_MAX);
  if (state.set.reserve === before) return { ok: true, msg: 'Cadangan tetap ' + before + ' kg (batas ' + RESERVE_MIN + '–' + RESERVE_MAX + ').' };
  return { ok: true, msg: 'Cadangan daging ' + state.set.reserve + ' kg.' };
}

/**
 * Balik pengalih pengaturan produksi (padanan `set` game.js 682): hanya
 * kunci boolean legacy toast/autoBumbu/sellSurplus — kunci lain ditolak
 * jujur tanpa mutasi. autoBumbu = beli bumbu otomatis saat sisa < 20 kg
 * (simHour); sellSurplus = jual surplus daging jam 21 (simHour).
 */
export function toggleSetting(state: SaveState, k: string): MarketResult {
  if (!SET_KEYS.includes(k)) return fail('tidakada', 'Pengaturan tidak dikenal.');
  (state.set as unknown as Record<string, boolean>)[k] = !(state.set as unknown as Record<string, boolean>)[k];
  return { ok: true, msg: 'Pengaturan "' + k + '" ' + ((state.set as unknown as Record<string, boolean>)[k] ? 'aktif' : 'mati') + '.' };
}
