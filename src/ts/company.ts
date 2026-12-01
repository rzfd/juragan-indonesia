// Fase 5 (sapu sisa alur interaksi panel — KNOWN-ISSUES #41) — modul
// MURNI (tanpa DOM/Pixi): aksi TINGKAT PERUSAHAAN yang tadinya jujur
// "menyusul" di seksi rail. Rumus disalin EKSAK dari jalur legacy
// (nomor baris src/game.js) supaya dunia v3 memakai aturan yang sama:
// - hireStaff    hire     game.js 687 (guard slot penuh → dana; biaya
//                  3× gaji = PENGELUARAN 'Gaji' via exp(), BUKAN capex;
//                  kandidat pindah ke staff; TANPA energi persis legacy)
// - trainStaff   train    game.js 688 (guard energi → dana — urutan
//                  useE(8) sebelum pay; biaya 5e5×lvl exp 'Pelatihan'
//                  dicatat ke slot bisnis karyawan bila ditugaskan;
//                  2× pick(['spd','qual','svc']) +ri(2,4) atas RNG LCG
//                  S.seed → deterministik; today.train++ umpan misi d2)
// - levelStaff   lvlstaff  game.js 689 (guard rata-rata ≥ 55+lvl×4
//                  dengan teks tolakan legacy; biaya 2e6×lvl exp
//                  'Pelatihan'; lvl++, +2 tiap kemampuan cap 100,
//                  gaji ×1,12 dibulatkan 5 rb; TANPA energi — tombol
//                  legacy memang nonaktif di Lv 10 → guard jujur 'maks')
// - fireStaff    fire     game.js 690 (pesangon 5× gaji exp 'Gaji'
//                  TANPA guard dana — kas boleh minus, persis legacy;
//                  konfirmasi = lapisan panel, bukan bagian murni)
// - resCost      game.js 494 (biaya riset: round(2,5 jt×(lv+1)^1,5)
//                  pembulatan 1e5, lama 4×(lv+1) jam, poin 250×(lv+1))
// - resLocked    game.js 495 (teks kunci eksak legacy)
// - startResearch dores   game.js 697 (guard kunci → lab sibuk → maks
//                  (padanan tombol nonaktif) → poin ('Poin riset
//                  kurang (X/Y)') → energi 15 → dana; exp 'Riset'
//                  BUKAN capex; rp -= p; active={id,left,tot})
// - rushResearch rushres  game.js 698 (permata ceil(left×4); kurang →
//                  'Permata kurang'; finishRes: res++ + berita 'good')
// - claimMission claim    game.js 701 (guard sudah-diklaim/belum selesai
//                  = padanan pill 'Diklaim'/tombol nonaktif; hadiah
//                  permata + `S.cash += c` LANGSUNG TANPA inc() — buku
//                  harian tak tersentuh persis legacy; addXp(g×10))
// - takeLoan     loan     game.js 691 (debt += v, cash += v LANGSUNG
//                  tanpa inc() — buku tak tersentuh; plafon = padanan
//                  tombol nonaktif `v > max(0, assetValue()×.5 − debt)`
//                  vKeuangan game.js 480)
// - repayLoan    repay    game.js 692 ('all' = lunasi; sebagian =
//                  min(v, debt); guard pay; `S.cash -= v` LANGSUNG —
//                  BUKAN exp(), buku harian tak tersentuh, persis
//                  legacy)
// Helper salinan yang didokumentasikan (pola dua-modul-murni-tak-saling-
// impor seperti bs() di manage.ts/economy.ts): rand/ri/pickOf (LCG v2.js
// 3 + game.js 11-12 — sama dengan salinan economy.ts), news (game.js 240
// tanpa toast), addXp (game.js 106 tanpa toast), finishRes (game.js 200
// tanpa toast), exp (game.js 102), bs (game.js 61), ensureToday.
// Kejujuran yang sama dengan fase 5 sebelumnya (KNOWN-ISSUES #39): legacy
// memanggil tut('worker') pada hire (game.js 687) — v3 belum memanggilnya
// karena mesin tutorial v3 menyusul fase 7; mutasi state tetap identik.
// Fase 7 (subsistem penutup — sapu aksi legacy tanpa tombol v3,
// KNOWN-ISSUES #43): toko permata + beli aset + jual lisensi franchise
// kini NYATA di jalur v3:
// - refillEnergy   refill    game.js 705 (guard permata = padanan tombol
//                     nonaktif gemshop 704; permata −60 → energi penuh)
// - gemsToCash     gem2cash  game.js 706 (guard permata; permata −100 →
//                     `S.cash += 10 jt` LANGSUNG tanpa inc() — buku
//                     harian tak tersentuh, persis legacy)
// - buyAsset       buyasset  game.js 694 (guard satu-untuk-semua `one`
//                     (hasM 66) → dana; pay+capex ATOMIK; aset baru
//                     {id:nid(), lvl kos/gudang=1 lainnya 0, city:
//                     regOpen? kota:'sukamaju', inv:cost} + lahan ha=2
//                     + kos occ=0; TANPA petak persis legacy — petak
//                     diisi ensureTiles() MIGRATE SAAT BOOT BERIKUTNYA;
//                     v3 menugaskan freeTile lebih awal di lapisan
//                     aplikasi supaya dunia menampilkannya tanpa reload —
//                     fungsi legacy yang sama, hanya lebih dini)
// - sellFranchise   sellfr    game.js 703 (guard penuh/terkunci/sudah =
//                     padanan baris frmodal 702 yang hanya memunculkan
//                     kota terbuka & belum terfranchise-kan; MUTASI
//                     EKSAK: fr.push {id:nid(), city, day, base:
//                     8e6×beli/3} + inc 50 jt 'Biaya Franchise' (buku
//                     harian IKUT dicatat — beda dengan claim!) + berita
//                     'good' — membuka misi m9 'Jual franchise pertama')
// - hasAsset        hasM      game.js 66 · franchiseSlots game.js 547
//                     (5 slot per level riset Franchise)
// newgame (game.js 709) TIDAK dipalsukan di sini — pembentukan save baru
// adalah modul tersendiri src/ts/newgame.ts (butuh addBiz/simHour
// genCands — bukan aksi perusahaan satu-guard).
// rename (game.js 707) kini NYATA di fase 6 subsistem 3: renameCompany
// di bawah (dipanggil dispatcher corpAction main.ts; UI-nya di popover
// pengaturan src/app/profile.ts — padanan vSet game.js 567).
// Semua fungsi murni atas state masukan; GAGAL validasi = state tak
// tersentuh sama sekali (dibuktikan tests/company.test.js banding JSON
// penuh termasuk seed RNG).
// Modul ini TIDAK masuk ts-bundle legacy: entry src/ts/index.ts tidak
// mengimpornya — dijaga tests/company.test.js (penjaga E1).

import type { Asset, Biz, CityId, DayLog, DayStats, SaveState, Staff } from './types';
import { CITY, REG } from './data';
import { A, RES, emptyDay, fmt, maxE, need, rp, rps } from './hud';
import { ACH, DAILY, MAIN, assetValue, isDone } from './missions';
import { nid } from './build';

/** Biaya rekrut = 3× gaji pertama (c.sal*3 game.js 687). */
export const HIRE_PAY_UPFRONT = 3;
/** Energi pelatihan (useE(8) game.js 688). */
export const TRAIN_ENERGY = 8;
/** Biaya pelatihan per level karyawan (5e5*lvl game.js 688). */
export const trainCost = (s: Pick<Staff, 'lvl'>): number => 5e5 * s.lvl;
/** Biaya naik level per level karyawan (2e6*lvl game.js 689). */
export const lvlUpCost = (s: Pick<Staff, 'lvl'>): number => 2e6 * s.lvl;
/** Rata-rata kemampuan minimal naik level (55+lvl*4 game.js 468/689). */
export const lvlUpAvgNeed = (s: Pick<Staff, 'lvl'>): number => 55 + s.lvl * 4;
/** Pesangon = 5× gaji (s.sal*5 game.js 690). */
export const FIRE_SEVERANCE_DAYS = 5;
/** Level karyawan maksimal (tombol nonaktif sel.lvl>=10 game.js 467). */
export const MAX_STAFF_LV = 10;
/** Energi mulai riset (useE(15) game.js 697). */
export const RESEARCH_ENERGY = 15;
/** Permata per jam riset yang dipercepat (ceil(left*4) game.js 698). */
export const RUSH_GEMS_PER_HOUR = 4;
/** Nominal pinjam (opsi tombol vKeuangan game.js 480). */
export const LOAN_STEPS: number[] = [10e6, 25e6, 50e6];
/** Nominal cicil (opsi tombol vKeuangan game.js 480). */
export const REPAY_STEPS: number[] = [10e6, 25e6];
/** Permata untuk isi penuh energi (refill game.js 705). */
export const REFILL_GEMS = 60;
/** Permata untuk paket tukar (gem2cash game.js 706). */
export const GEM2CASH_GEMS = 100;
/** Kas yang diterima paket tukar permata (gem2cash game.js 706). */
export const GEM2CASH_CASH = 10e6;
/** Biaya awal mitra franchise (sellfr game.js 703 → inc 50 jt). */
export const FR_UPFRONT = 50e6;
/** Dasar omzet mitra per hari (base = 8e6 × daya beli kota / 3). */
export const FR_BASE_PER_BELI = 8e6;
/** Slot mitra per level riset Franchise (vFranchise game.js 547). */
export const FR_SLOTS_PER_LEVEL = 5;

export type CompanyReason = 'tidakada' | 'penuh' | 'dana' | 'energi' | 'maks' | 'aktif'
  | 'terkunci' | 'sudah' | 'belum' | 'poin' | 'permata' | 'plafon' | 'kosong' | 'rata'
  | 'tipe';

export type CompanyResult = { ok: true; msg: string } | { ok: false; reason: CompanyReason; msg: string };

const fail = (reason: CompanyReason, msg: string): CompanyResult => ({ ok: false, reason, msg });

/* ---------- RNG & util (salinan EKSAK v2.js 3, game.js 11-12 —
   salinan yang sama dengan economy.ts; lihat header) ---------- */

/** rand (identik v2.js baris 3): LCG seeded atas S.seed. */
export function rand(state: Pick<SaveState, 'seed'>): number {
  if (!state.seed) state.seed = 1 + Math.floor(Math.random() * 2147483645);
  state.seed = state.seed * 16807 % 2147483647;
  return (state.seed - 1) / 2147483646;
}
const ri = (state: Pick<SaveState, 'seed'>, a: number, b: number): number => a + Math.floor(rand(state) * (b - a + 1));
const pickOf = <A,>(state: Pick<SaveState, 'seed'>, a: A[]): A => a[Math.floor(rand(state) * a.length)];

/* ---------- helper state (salinan EKSAK game.js 57/61/102/106/240) ---------- */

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

/** news (identik game.js baris 240 tanpa toast): unshift + cap 40. */
function news(state: SaveState, t: string, k: 'good' | 'bad' | 'or' | ''): void {
  state.news.unshift({ d: state.day, h: state.hour, t, k });
  if (state.news.length > 40) state.news.pop();
}

/** addXp (identik game.js baris 106 tanpa toast) — salinan yang sama
 *  dengan economy.ts (dua modul murni sengaja tak saling impor). */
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

/** exp (identik game.js baris 102): kas − buku harian + total (+ slot
 *  bisnis bila diberikan — dipakai train/lvlstaff untuk mencatat biaya
 *  ke bisnis tempat karyawan ditugaskan). */
function exp(state: SaveState, a: number, cat: string, b?: Biz | null): void {
  const D = ensureToday(state);
  state.cash -= a;
  D.exp += a;
  D.ecat[cat] = (D.ecat[cat] || 0) + a;
  if (b) bs(state, b).cost += a;
  state.total.exp += a;
}

/** inc (identik game.js baris 101 — fase 7 #43): kas + buku harian +
 *  total + XP (+ slot bisnis bila diberikan). Dipakai sellFranchise;
 *  beda dengan claim/loan yang memang LANGSUNG tanpa inc() persis
 *  legacy-nya masing-masing. */
function inc(state: SaveState, a: number, cat: string, b?: Biz | null): void {
  const D = ensureToday(state);
  state.cash += a;
  D.inc += a;
  D.cat[cat] = (D.cat[cat] || 0) + a;
  if (b) bs(state, b).rev += a;
  state.total.inc += a;
  addXp(state, a / 10000);
}

/** finishRes (identik game.js baris 200 tanpa toast). */
function finishRes(state: SaveState): void {
  const a = state.active!;
  state.res[a.id] = (state.res[a.id] || 0) + 1;
  state.active = null;
  news(state, 'Riset ' + RES[a.id].n + ' naik ke Lv ' + state.res[a.id] + '.', 'good');
}

/* ---------- SDM (identik game.js 64, 462-468, 687-690) ---------- */

/** Kapasitas karyawan (maxStaff game.js baris 64: 10 + 3×riset ops). */
export const maxStaff = (state: Pick<SaveState, 'res'>): number => 10 + 3 * (state.res.ops || 0);

/** Rekrut kandidat (hire game.js 687 tanpa toast/render/tut): biaya
 *  3× gaji dicatat sebagai PENGELUARAN 'Gaji' (bukan capex, tanpa slot
 *  bisnis — null persis legacy), kandidat keluar dari daftar, masuk ke
 *  staff dengan identitas utuh (statistik kandidat tidak diubah). */
export function hireStaff(state: SaveState, candId: string): CompanyResult {
  const c = state.cands.find(x => x.id === candId);
  if (!c) return fail('tidakada', 'Kandidat tidak ditemukan.');
  if (state.staff.length >= maxStaff(state))
    return fail('penuh', 'Slot karyawan penuh. Riset Manajemen Operasional untuk menambah.');
  const cost = c.sal * HIRE_PAY_UPFRONT;
  if (state.cash < cost) return fail('dana', 'Kas tidak cukup, butuh ' + rps(cost) + '.');
  exp(state, cost, 'Gaji', null);                       // game.js 687: exp(c.sal*3,'Gaji',null)
  state.cands = state.cands.filter(x => x.id !== candId);
  state.staff.push(c);
  return { ok: true, msg: c.name + ' bergabung! Tugaskan ke bisnis.' };
}

/** Latih karyawan (train game.js 688 tanpa toast/render/tut): guard
 *  energi → dana (urutan useE sebelum pay persis legacy), biaya
 *  PENGELUARAN 'Pelatihan' tercatat ke slot bisnis bila ditugaskan,
 *  energi −8, lalu 2 kali acak LCG: pilih kemampuan + tambah 2..4.
 *  Urutan RNG: pick → ri per iterasi (4 panggilan rand) — deterministik
 *  atas seed yang sama. */
export function trainStaff(state: SaveState, staffId: string): CompanyResult {
  const s = state.staff.find(x => x.id === staffId);
  if (!s) return fail('tidakada', 'Karyawan tidak ditemukan.');
  const c = trainCost(s);
  if (state.energy < TRAIN_ENERGY) return fail('energi', 'Energi kurang, butuh ' + TRAIN_ENERGY + ' energi.');
  if (state.cash < c) return fail('dana', 'Kas tidak cukup, butuh ' + rps(c) + '.');
  const b = s.biz ? state.biz.find(x => x.id === s.biz) : undefined;
  exp(state, c, 'Pelatihan', b || null);                // game.js 688: exp(...,bizById(s.biz))
  state.energy -= TRAIN_ENERGY;
  const ks: ('spd' | 'qual' | 'svc')[] = ['spd', 'qual', 'svc'];
  for (let i = 0; i < 2; i++) {
    const k = pickOf(state, ks);
    s[k] = Math.min(100, s[k] + ri(state, 2, 4));
  }
  ensureToday(state).train++;                            // umpan misi harian d2
  return { ok: true, msg: s.name + ' selesai pelatihan.' };
}

/** Naik level karyawan (lvlstaff game.js 689 tanpa toast/render):
 *  guard rata-rata kemampuan (teks tolakan legacy eksak) → dana; biaya
 *  PENGELUARAN 'Pelatihan' ke slot bisnis bila ditugaskan; TANPA energi
 *  persis legacy. Level maksimal = padanan tombol nonaktif vSdm
 *  (game.js 467) — guard jujur, bukan jalur legacy yang bisa menembus. */
export function levelStaff(state: SaveState, staffId: string): CompanyResult {
  const s = state.staff.find(x => x.id === staffId);
  if (!s) return fail('tidakada', 'Karyawan tidak ditemukan.');
  if (s.lvl >= MAX_STAFF_LV) return fail('maks', 'Karyawan sudah level maksimal (Lv ' + MAX_STAFF_LV + ').');
  const c = lvlUpCost(s), avg = (s.spd + s.qual + s.svc) / 3;
  if (avg < lvlUpAvgNeed(s))
    return fail('rata', 'Kemampuan rata-rata ' + Math.round(avg) + ', butuh ' + lvlUpAvgNeed(s) + '. Latih dulu.');
  if (state.cash < c) return fail('dana', 'Kas tidak cukup, butuh ' + rps(c) + '.');
  const b = s.biz ? state.biz.find(x => x.id === s.biz) : undefined;
  exp(state, c, 'Pelatihan', b || null);
  s.lvl++;
  s.spd = Math.min(100, s.spd + 2);
  s.qual = Math.min(100, s.qual + 2);
  s.svc = Math.min(100, s.svc + 2);
  s.sal = Math.round(s.sal * 1.12 / 5e3) * 5e3;          // gaji naik 12%, bulat 5 rb
  return { ok: true, msg: s.name + ' naik ke Lv ' + s.lvl + '.' };
}

/** Berhentikan karyawan (fire game.js 690 tanpa confirmM/render —
 *  konfirmasi = lapisan panel): pesangon 5× gaji PENGELUARAN 'Gaji'
 *  TANPA guard dana (kas boleh minus, persis legacy), karyawan keluar.
 *  Kutipan pesangon = teks modal legacy eksak. */
export function fireStaff(state: SaveState, staffId: string): CompanyResult {
  const s = state.staff.find(x => x.id === staffId);
  if (!s) return fail('tidakada', 'Karyawan tidak ditemukan.');
  const c = s.sal * FIRE_SEVERANCE_DAYS;
  exp(state, c, 'Gaji', null);                          // game.js 690: exp(s.sal*5,'Gaji',null)
  state.staff = state.staff.filter(x => x.id !== staffId);
  return { ok: true, msg: 'Pesangon ' + rp(c) + ' dibayar sekarang.' };
}

/* ---------- riset (identik game.js 494-495, 497-498) ---------- */

/** Biaya riset per level (resCost game.js 494 — eksak, termasuk
 *  pembulatan Math.round(.../1e5)*1e5). */
export function resCost(state: Pick<SaveState, 'res'>, id: string): { m: number; h: number; p: number } {
  const l = state.res[id] || 0;
  return { m: Math.round(2.5e6 * Math.pow(l + 1, 1.5) / 1e5) * 1e5, h: 4 * (l + 1), p: 250 * (l + 1) };
}

/** Kunci riset (resLocked game.js 495 — teks eksak legacy; kosong = terbuka). */
export function resLocked(state: Pick<SaveState, 'res' | 'lvl'>, id: string): string {
  const r = RES[id];
  for (const k in r.req) if ((state.res[k] || 0) < r.req[k]) return 'Butuh ' + RES[k].n + ' Lv ' + r.req[k];
  if (r.lv && state.lvl < r.lv) return 'Terbuka di Lv ' + r.lv;
  return '';
}

/** Mulai riset (dores game.js 697 tanpa toast/render): guard kunci →
 *  lab sibuk → maksimal (tiga pertama = padanan tombol nonaktif legacy
 *  game.js 503; aksi legacy hanya diam) → poin risek (teks eksak) →
 *  energi → dana; biaya PENGELUARAN 'Riset' (bukan capex), poin
 *  dibayar, lab terpakai 4×(lv+1) jam. */
export function startResearch(state: SaveState, id: string): CompanyResult {
  const r = RES[id];
  if (!r) return fail('tidakada', 'Riset tidak dikenal.');
  const lk = resLocked(state, id);
  if (lk) return fail('terkunci', lk + '.');   // teks pill legacy (game.js 495) + titik akhir kalimat
  if (state.active) return fail('aktif', 'Lab sedang dipakai ' + RES[state.active.id].n + '.');
  if ((state.res[id] || 0) >= r.max) return fail('maks', 'Sudah maksimal.');
  const c = resCost(state, id);
  if (state.rp < c.p) return fail('poin', 'Poin riset kurang (' + fmt(state.rp) + '/' + fmt(c.p) + ').');
  if (state.energy < RESEARCH_ENERGY) return fail('energi', 'Energi kurang, butuh ' + RESEARCH_ENERGY + ' energi.');
  if (state.cash < c.m) return fail('dana', 'Kas tidak cukup, butuh ' + rps(c.m) + '.');
  exp(state, c.m, 'Riset', null);                        // game.js 697: exp(c.m,'Riset',null)
  state.rp -= c.p;
  state.energy -= RESEARCH_ENERGY;
  state.active = { id, left: c.h, tot: c.h };
  return { ok: true, msg: 'Riset ' + r.n + ' dimulai, selesai dalam ' + c.h + ' jam.' };
}

/** Selesaikan riset dengan permata (rushres game.js 698 tanpa
 *  toast/render): ceil(sisa×4) permata; kurang → teks legacy; lalu
 *  finishRes (res++ + berita 'good' — padanan game.js 200). Tanpa
 *  riset berjalan → tolak jujur (aksi legacy akan melempar). */
export function rushResearch(state: SaveState): CompanyResult {
  const a = state.active;
  if (!a) return fail('tidakada', 'Tidak ada riset berjalan.');
  const g = Math.ceil(a.left * RUSH_GEMS_PER_HOUR);
  if (state.gems < g) return fail('permata', 'Permata kurang.');
  const id = a.id, name = RES[a.id].n;
  state.gems -= g;
  finishRes(state);
  return { ok: true, msg: 'Riset ' + name + ' naik ke Lv ' + (state.res[id] || 0) + '.' };
}

/* ---------- misi (claim game.js 701 tanpa toast/render) ---------- */

/** Klaim hadiah misi (utama/harian/pencapaian): guard sudah-diklaim /
 *  belum selesai = padanan pill 'Diklaim' + tombol nonaktif vMisi
 *  (game.js 540) — aksi legacy mengandalkan tombol itu; hadiah permata
 *  + bonus kas `S.cash += c` LANGSUNG TANPA inc() (buku harian tak
 *  tersentuh — kejujuran angka, persis legacy) + addXp(g×10). Misi
 *  harian dicatat di buku hari ini (reset tiap endDay), sisanya di
 *  S.claimed permanen. */
export function claimMission(state: SaveState, missionId: string): CompanyResult {
  const m = [...MAIN, ...DAILY, ...ACH].find(x => x.id === missionId);
  if (!m) return fail('tidakada', 'Misi tidak dikenal.');
  const daily = DAILY.includes(m);
  const store = daily ? ensureToday(state).claimed : state.claimed;
  if (store[missionId]) return fail('sudah', 'Hadiah misi ini sudah diklaim.');
  if (!isDone(state, m)) return fail('belum', 'Misi belum selesai.');
  store[missionId] = 1;
  state.gems += m.g;
  if (m.c) state.cash += m.c;                            // game.js 701: langsung, tanpa inc()
  addXp(state, m.g * 10);
  return { ok: true, msg: 'Hadiah diklaim: ' + m.g + ' permata' + (m.c ? ' dan ' + rps(m.c) : '') + '.' };
}

/* ---------- pinjaman (identik game.js 480, 691-692) ---------- */

/** Plafon pinjaman tersisa (vKeuangan game.js 480:
 *  max(0, assetValue()×.5 − debt)). */
export const loanLimit = (state: SaveState): number =>
  Math.max(0, assetValue(state) * .5 - state.debt);

/** Ambil pinjaman (loan game.js 691 tanpa toast/render): debt += v,
 *  cash += v LANGSUNG — TANPA inc(), buku harian tak tersentuh (bunga
 *  0,08%/hari ditagih endDay). Guard plafon = padanan tombol nonaktif
 *  legacy (aksi legacy memang tanpa validasi apa pun). */
export function takeLoan(state: SaveState, v: number): CompanyResult {
  const lim = loanLimit(state);
  if (v > lim) return fail('plafon', 'Melebihi plafon tersisa ' + rps(lim) + '.');
  state.debt += v;
  state.cash += v;
  return { ok: true, msg: 'Pinjaman ' + rps(v) + ' cair.' };
}

/** Bayar/lunasi pinjaman (repay game.js 692 tanpa toast/render):
 *  'all' = seluruh utang, nominal = min(v, debt); guard pay (kas);
 *  pembayaran LANGSUNG `S.cash -= v` — BUKAN exp(), buku harian tak
 *  tersentuh, persis legacy. Guard utang kosong = padanan tombol
 *  nonaktif. */
export function repayLoan(state: SaveState, v: number | 'all'): CompanyResult {
  if (state.debt <= 0) return fail('kosong', 'Tidak ada pinjaman berjalan.');
  const amt = v === 'all' ? state.debt : Math.min(v, state.debt);
  if (state.cash < amt) return fail('dana', 'Kas tidak cukup, butuh ' + rps(amt) + '.');
  state.cash -= amt;                                     // langsung, tanpa exp() — persis legacy
  state.debt -= amt;
  return { ok: true, msg: 'Pinjaman dibayar ' + rps(amt) + '.' };
}

/** Batas panjang nama perusahaan (markup legacy vSet maxlength="28",
 *  game.js 567 + slice(0,28) di aksinya 707). */
export const NAME_MAX = 28;

/** Ganti nama perusahaan (rename game.js 707 tanpa toast/render):
 *  `const v=$('#pname').value.trim().slice(0,28); if(v){S.name=v;…}` —
 *  trim + slice(0,28) + guard kosong PERSIS legacy (legacy diam bila
 *  kosong → v3 menolak jujur 'kosong' TANPA mutasi); SUKSES: S.name
 *  diganti TANPA biaya/energi/berita, persis legacy (save/render =
 *  lapisan pemanggil). */
export function renameCompany(state: SaveState, raw: string): CompanyResult {
  const v = String(raw).trim().slice(0, NAME_MAX);
  if (!v) return fail('kosong', 'Nama tidak boleh kosong.');
  state.name = v;
  return { ok: true, msg: 'Nama disimpan.' };
}

/* ---------- toko permata (identik game.js 66, 704-706) ---------- */

/** Punya aset tipe tertentu? (hasM game.js baris 66 — dipakai guard
 *  buyasset `one` + tombol nonaktif pabrik/ternak 429-430.) */
export const hasAsset = (state: Pick<SaveState, 'assets'>, type: string): boolean =>
  state.assets.some(a => a.type === type);

/** Slot mitra franchise (vFranchise game.js 547: 5 × level riset Franchise). */
export const franchiseSlots = (state: Pick<SaveState, 'res'>): number =>
  FR_SLOTS_PER_LEVEL * (state.res.fr || 0);

/** Isi penuh energi dengan permata (refill game.js 705 tanpa
 * renderModal/renderTop): guard permata = padanan tombol nonaktif gemshop
 * (game.js 704, aksi legacy memang diam) → permata −60, energi penuh. */
export function refillEnergy(state: SaveState): CompanyResult {
  if (state.gems < REFILL_GEMS) return fail('permata', 'Permata kurang, butuh ' + REFILL_GEMS + '.');
  state.gems -= REFILL_GEMS;
  state.energy = maxE();
  return { ok: true, msg: 'Energi terisi penuh.' };
}

/** Tukar 100 permata jadi Rp 10 jt (gem2cash game.js 706): guard permata
 *  (padanan tombol nonaktif 704) → `S.cash += 10e6` LANGSUNG TANPA inc()
 *  — buku harian tak tersentuh, persis legacy (kelas kejujuran angka
 *  sama dengan claim/loan). */
export function gemsToCash(state: SaveState): CompanyResult {
  if (state.gems < GEM2CASH_GEMS) return fail('permata', 'Permata kurang, butuh ' + GEM2CASH_GEMS + '.');
  state.gems -= GEM2CASH_GEMS;
  state.cash += GEM2CASH_CASH;
  return { ok: true, msg: 'Tukar ' + GEM2CASH_GEMS + ' permata jadi ' + rps(GEM2CASH_CASH) + '.' };
}

/* ---------- beli aset (identik game.js 693-694) ---------- */

/**
 * Beli aset baru dari katalog (padanan buyasset game.js 694 tanpa
 * toast/render): guard katalog → satu-untuk-semua (`a.one` + hasM 66 —
 * padanan tombol 'Dimiliki' nonaktif assetshop 693) → dana; lalu
 * pay+capex ATOMIK dan aset masuk daftar PERSIS bentuk legacy: lvl
 * kos/gudang = 1 lainnya 0, kota = kota terbuka yang diminta (fallback
 * 'sukamaju' bila wilayahnya terkunci — game.js 694), inv = harga,
 * lahan ha 2, kos occ 0. TANPA petak persis legacy (petak baru diisi
 * ensureTiles() saat boot berikutnya) — lapisan aplikasi v3 menugaskan
 * freeTile SESAAT pembelian supaya dunia menampilkannya langsung
 * (fungsi legacy yang sama, dijalankan lebih dini; didokumentasikan).
 */
export function buyAsset(state: SaveState, type: string, city: CityId): CompanyResult {
  const a = A[type];
  if (!a) return fail('tipe', 'Aset tidak dikenal.');
  if (a.one && hasAsset(state, type)) return fail('sudah', a.n + ' sudah dimiliki.');
  if (state.cash < a.cost) return fail('dana', 'Kas tidak cukup, butuh ' + rps(a.cost) + '.');
  const D = ensureToday(state);
  state.cash -= a.cost;                                 // pay+capex game.js 103
  D.capex += a.cost;
  state.total.capex += a.cost;
  const open = state.lvl >= REG[CITY[city].r].lv;       // regOpen game.js 71
  const x: Asset = {
    id: nid(state), type: type as Asset['type'],
    lvl: type === 'kos' || type === 'gudang' ? 1 : 0,
    city: (open ? city : 'sukamaju') as CityId,
    inv: a.cost,
  };
  if (type === 'lahan') x.ha = 2;
  if (type === 'kos') x.occ = 0;
  state.assets.push(x);
  return { ok: true, msg: a.n + ' dibeli' + (open ? '' : ' — wilayah ' + CITY[city].n + ' terkunci, aset ditempatkan di Kota Sukamaju') + '.' };
}

/* ---------- franchise (identik game.js 702-703) ---------- */

/**
 * Jual lisensi franchise ke kota (padanan sellfr game.js 703 tanpa
 * closeModal): guard = padanan baris frmodal (702 hanya memunculkan kota
 * TERBUKA + belum terfranchise-kan; tombol "+ Jual franchise" nonaktif
 * saat slot penuh 548) → mutasi EKSAK legacy: fr.push {id:nid(), city,
 * day, base 8e6×beli/3} + inc 50 jt 'Biaya Franchise' (PENDAPATAN buku
 * harian — beda dengan claim yang langsung!) + berita 'good' teks
 * legacy. Membuka misi m9 'Jual franchise pertama' (missions.ts) +
 * royalti 5% omzet mitra tiap endDay.
 */
export function sellFranchise(state: SaveState, city: CityId): CompanyResult {
  if (!(city in CITY)) return fail('tidakada', 'Kota tidak dikenal.');
  if (state.lvl < REG[CITY[city].r].lv) return fail('terkunci', 'Wilayah ' + REG[CITY[city].r].n + ' belum terbuka.');
  if (state.fr.some(f => f.city === city)) return fail('sudah', 'Kota ' + CITY[city].n + ' sudah punya mitra franchise.');
  if (state.fr.length >= franchiseSlots(state))
    return fail('penuh', 'Slot franchise penuh — riset Franchise menambah ' + FR_SLOTS_PER_LEVEL + ' slot per level.');
  state.fr.push({
    id: nid(state), city, day: state.day,
    base: FR_BASE_PER_BELI * CITY[city].beli / 3,       // game.js 703
  });
  inc(state, FR_UPFRONT, 'Biaya Franchise', null);      // game.js 703: inc(50e6,'Biaya Franchise',null)
  news(state, 'Franchise baru dibuka di ' + CITY[city].n + '!', 'good');
  return { ok: true, msg: 'Lisensi ' + CITY[city].n + ' terjual — mitra membayar ' + rps(FR_UPFRONT) + '.' };
}
