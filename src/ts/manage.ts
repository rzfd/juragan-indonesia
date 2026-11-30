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
// Fase 5 paritas penuh (alur Kelola yang tadinya "menyusul"):
// - buyMenu       buymenu  game.js 665 (pay(m.c) → capex → inv += c →
//                  menu.push; teks toast 'ditambahkan ke'; kunci riset
//                  'butuh riset Pengembangan Menu Lv N' game.js 411)
// - setPrice      input #price game.js 738 + slider game.js 414
//                  (b.price = nilai/100; kontrak slider 70..150 step 5;
//                  hanya shop — produksi mengikuti harga pasar)
// - setHours      hopen/hclose game.js 736 (set lalu jika tutup ≤ buka:
//                  tutup = min(24, buka + 1) — penyesuaian berlaku untuk
//                  KEDUA perubahan, persis legacy)
// - resetHours     hreset  game.js 676 (b.hours = jam standar katalog)
// - assignStaff    massign  game.js 669 (s.biz = s.biz === b.id ? null :
//                  b.id — toggle murni, GRATIS; guard slot penuh memakai
//                  teks toast jalur select yang setara, game.js 733)
// - bs            game.js 61 (slot statistik harian per bisnis, dibuat saat
//                  pertama dipakai — jalur exp() game.js 102)
// Semua fungsi murni atas state masukan; GAGAL validasi = state tak
// tersentuh sama sekali (dibuktikan test banding JSON penuh).
// Modul ini TIDAK masuk ts-bundle legacy: entry src/ts/index.ts tidak
// mengimpornya — dijaga tests/manage.test.js (penjaga E1).

import type { Asset, Biz, DayLog, DayStats, SaveState } from './types';
import { MENU, T } from './data';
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
/** Kontrak slider harga legacy (input #price game.js 414: 70..150 step 5). */
export const PRICE_MIN = 70;
export const PRICE_MAX = 150;
export const PRICE_STEP = 5;
/** Rentang pilih jadwal legacy (hoursmodal game.js 675: buka 0..22, tutup 1..24). */
export const HOURS_OPEN_MAX = 22;
export const HOURS_CLOSE_MIN = 1;
export const HOURS_CLOSE_MAX = 24;

export type ManageReason = 'tidakada' | 'tipe' | 'maks' | 'aktif' | 'resep' | 'energi' | 'dana'
  | 'slot' | 'riset' | 'harga' | 'jam';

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

/**
 * Beli item menu (padanan buymenu game.js 665 tanpa toast/render): guard
 * item dikenal → belum dimiliki → kunci riset Pengembangan Menu → dana;
 * lalu pay+capex ATOMIK, investasi bertambah sebesar biaya, id item
 * didorong ke akhir daftar menu (urutan = urutan pembelian, persis
 * b.menu.push legacy). Kunci riset memakai teks tampilan legacy
 * ('butuh riset Pengembangan Menu Lv N' game.js 411).
 */
export function buyMenu(state: SaveState, id: string, menuId: string): ManageResult {
  const b = state.biz.find(x => x.id === id);
  if (!b) return fail('tidakada', 'Bisnis tidak ditemukan.');
  const m = (MENU[b.type] || []).find(x => x.id === menuId);
  if (!m) return fail('tidakada', 'Item menu tidak ditemukan untuk tipe bisnis ini.');
  if (b.menu.includes(menuId)) return fail('aktif', 'Item menu sudah tersedia.');
  if ((m.req || 0) > state.res.menu) return fail('riset', 'Butuh riset Pengembangan Menu Lv ' + m.req + '.');
  const c = m.c;
  if (state.cash < c) return fail('dana', 'Kas tidak cukup, butuh ' + rps(c) + '.');
  const D = ensureToday(state);
  state.cash -= c;                       // pay+capex game.js 103/665
  D.capex += c;
  state.total.capex += c;
  b.inv += c;                            // buymenu game.js 665
  b.menu.push(menuId);
  return { ok: true, msg: m.n + ' ditambahkan ke ' + bizName(b) + '.' };
}

/**
 * Geser harga jual (padanan listener input #price game.js 738): nilai
 * slider dalam persen (kontrak slider legacy 70..150 step 5, game.js
 * 414) → b.price = nilai/100. Hanya untuk shop — slider legacy memang
 * hanya dirender untuk shop (produksi mengikuti harga pasar, game.js
 * 413). Penyimpangan jujur: legacy tidak mem-persist harga secara
 * eksplisit (baru tersimpan saat rollover hari); v3 men-save pada aksi
 * sukses (kebijakan fase 5, lihat main.ts bizAction).
 */
export function setPrice(state: SaveState, id: string, pct: number): ManageResult {
  const b = state.biz.find(x => x.id === id);
  if (!b) return fail('tidakada', 'Bisnis tidak ditemukan.');
  if (T[b.type].kind !== 'shop') return fail('tipe', 'Bisnis produksi mengikuti harga pasar.');
  if (!Number.isFinite(pct) || pct < PRICE_MIN || pct > PRICE_MAX || (pct % PRICE_STEP) !== 0)
    return fail('harga', 'Rentang harga legacy ' + PRICE_MIN + '%–' + PRICE_MAX + '% (langkah ' + PRICE_STEP + '%).');
  b.price = pct / 100;                   // b.price = +el.value/100 game.js 738
  return { ok: true, msg: 'Pengali harga ' + pct + '% acuan.' };
}

/**
 * Ubah jadwal operasional (padanan change hopen/hclose game.js 736):
 * set jam buka/tutup lalu penyesuaian legacy — jika tutup ≤ buka,
 * tutup dipatok min(24, buka+1); penyesuaian dijalankan setelah KEDUA
 * jenis perubahan (legacy memanggilnya untuk open maupun close).
 * Rentang nilai = opsi select legacy (buka 0..22, tutup 1..24).
 */
export function setHours(state: SaveState, id: string, which: 'open' | 'close', v: number): ManageResult {
  const b = state.biz.find(x => x.id === id);
  if (!b) return fail('tidakada', 'Bisnis tidak ditemukan.');
  if (!Number.isInteger(v)) return fail('jam', 'Jam harus bilangan bulat.');
  if (which === 'open') {
    if (v < 0 || v > HOURS_OPEN_MAX) return fail('jam', 'Jam buka legacy 0–' + HOURS_OPEN_MAX + '.');
    b.hours[0] = v;
  } else {
    if (v < HOURS_CLOSE_MIN || v > HOURS_CLOSE_MAX) return fail('jam', 'Jam tutup legacy ' + HOURS_CLOSE_MIN + '–' + HOURS_CLOSE_MAX + '.');
    b.hours[1] = v;
  }
  if (b.hours[1] <= b.hours[0]) b.hours[1] = Math.min(24, b.hours[0] + 1);   // game.js 736
  return { ok: true, msg: 'Jadwal ' + bizName(b) + ': buka ' + String(b.hours[0]).padStart(2, '0') + ':00, tutup ' + String(b.hours[1] % 24).padStart(2, '0') + ':00.' };
}

/** Kembalikan jadwal standar katalog (padanan hreset game.js 676). */
export function resetHours(state: SaveState, id: string): ManageResult {
  const b = state.biz.find(x => x.id === id);
  if (!b) return fail('tidakada', 'Bisnis tidak ditemukan.');
  b.hours = [T[b.type].hours[0], T[b.type].hours[1]];   // [...T.hours] game.js 676
  return { ok: true, msg: 'Jadwal ' + bizName(b) + ' kembali ke standar katalog.' };
}

/**
 * Tugaskan/lepas karyawan di bisnis ini (padanan massign game.js 669):
 * s.biz = s.biz === b.id ? null : b.id — toggle murni, GRATIS, seketika.
 * Guard slot penuh = padanan tombol nonaktif modal legacy (game.js 668)
 * dengan teks toast jalur select yang setara ('Slot <bisnis> penuh'
 * game.js 733).
 */
export function assignStaff(state: SaveState, id: string, staffId: string): ManageResult {
  const b = state.biz.find(x => x.id === id);
  if (!b) return fail('tidakada', 'Bisnis tidak ditemukan.');
  const s = state.staff.find(x => x.id === staffId);
  if (!s) return fail('tidakada', 'Karyawan tidak ditemukan.');
  if (s.biz !== b.id && state.staff.filter(x => x.biz === b.id).length >= T[b.type].slots)
    return fail('slot', 'Slot ' + bizName(b) + ' penuh.');
  s.biz = s.biz === b.id ? null : b.id;           // massign game.js 669
  return { ok: true, msg: s.biz ? s.name + ' dirotasi ke ' + bizName(b) + '.' : s.name + ' dilepas dari tugas.' };
}
