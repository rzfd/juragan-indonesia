// Fase 7 subsistem 1 — MESIN TUTORIAL v3 (kontekstual, skippable,
// replayable — spec §Audio and tutorial). Salinan EKSAK mesin legacy:
// - TUT       v2.js baris 30 — 6 langkah berurutan + teks (byte-identik,
//             dibuktikan tests/tutorial.test.js K1 atas sumber asli);
// - tut(ev)   v2.js baris 31 — guard berurutan: langkah AKTIF harus cocok
//             dengan event (kemajuan tidak bisa melompat), lalu step++,
//             gems += 20, berita penutup saat semua selesai;
// - tutCard() v2.js baris 32 — model kartu langkah (label/teks/progress);
// - tutskip   game.js 717 — S.tut.skip = true (skippable);
// - tutreset  game.js 718 — S.tut = {step:0} (replayable dari awal;
//             padanan tombol "Ulangi tutorial" vSet game.js 572).
// Toast/berita-selain-penutup = lapisan aplikasi (shell main.ts); modul
// ini MURNI atas state masukan — gagal guard = state tak tersentuh.
//
// Panggilan kontekstual disalin PER TEMPAT legacy (dijalankan lapisan
// aplikasi, urutan PRE/POST persis):
// - build/expand : kconfirm game.js 716 — SETELAH sukses (news/tut/save);
// - stock        : target/buyporsi game.js 672/674 — SEBELUM guard bayar
//                  (quirk legacy: kemajuan langkah tetap tercatat walau
//                  pembayaran gagal — disalin apa adanya);
// - worker       : massign/assign game.js 669/733 PRE, hire game.js 687
//                  SETELAH sukses;
// - price        : listener input #price game.js 738 PRE;
// - afk          : claimOffline v2.js 231 — SETELAH save().
// skipDay legacy (game.js 644 juga memanggil tut('afk')) tidak ada di
// jalur v3 sejak fase 4 (tombol lompat-hari dihapus, hari maju lewat
// kecepatan waktu) — jujur tidak dipalsukan.
//
// PERLUASAN SPEC (jujur, didokumentasikan): spec §Audio and tutorial
// mencantumkan 9 topik — kamera, bisnis pertama, pendapatan, upgrade,
// rekrut, otomatisasi, bangun, offline, ekspansi. Legacy hanya punya 6
// langkah (build, stock, worker, price, afk, expand ≈ bangun+bisnis
// pertama, stok, rekrut, pendapatan, offline, ekspansi). Tiga topik yang
// TIDAK ada di legacy — kamera, upgrade, otomatisasi — ditambahkan
// sebagai langkah 7–9 DITAMBAK DI EKOR urutan legacy, bukan disisipkan di
// tengah: nilai `tut.step` pada save lama (0..6, masa 6-langkah legacy)
// tetap bermakna SAMA PERSIS sehingga save compatibility terjaga (spec
// §Source of truth "preserve progression and save compatibility").
// Efek jujur yang diterima: pemain yang menyelesaikan 6 langkah legacy
// (step 6) kini melihat 3 langkah baru — tutorial memang replayable dan
// hadiah per langkah seragam +20 permata (aturan legacy per langkah,
// bukan hadiah baru yang dikarang; langkah baru belum pernah bisa
// diselesaikan siapa pun sebelum fase ini, jadi tidak ada klaim ganda).
// Pemicu langkah perluasan (v3): 'camera' = gerakan kamera INPUT
// pengguna (drag/wheel/pinch — bukan animasi programatik minimap/fokus),
// 'upe' = upgrade bisnis/aset sukses, 'auto' = toggle Beli otomatis.
import type { SaveState } from './types';

/** Satu langkah tutorial: event pemicu + judul kartu + petunjuk. */
export interface TutStep {
  ev: 'build' | 'stock' | 'worker' | 'price' | 'afk' | 'expand' | 'camera' | 'upe' | 'auto';
  title: string;
  hint: string;
}

/**
 * Urutan langkah. Enam pertama = salinan EKSAK TUT legacy (v2.js 30);
 * tiga terakhir = perluasan spec fase 7 (lihat header modul).
 */
export const TUT: readonly TutStep[] = [
  // ---- 6 langkah legacy (v2.js baris 30, byte-identik) ----
  { ev: 'build', title: 'Bangun bisnis baru di peta kota', hint: 'Buka mode Bangun di bar bawah, pilih bangunan, lalu ketuk petak kosong.' },
  { ev: 'stock', title: 'Atur stok restoran', hint: 'Buka Kelola Stok di Detail Bisnis restoran, ubah target atau beli porsi.' },
  { ev: 'worker', title: 'Tugaskan atau rekrut karyawan', hint: 'Di SDM, rekrut kandidat atau pindahkan karyawan ke bisnis.' },
  { ev: 'price', title: 'Atur harga jual', hint: 'Di Detail Bisnis, tab Harga, geser harga jual.' },
  { ev: 'afk', title: 'Klaim hasil saat kamu pergi', hint: 'Waktu berjalan sendiri — percepat lewat pengaturan Kecepatan waktu, lalu klaim hasil offline saat kembali.' },
  { ev: 'expand', title: 'Ekspansi ke kota lain', hint: 'Buka bisnis di kota yang belum punya bisnismu.' },
  // ---- perluasan spec fase 7 (kamera, upgrade, otomatisasi) ----
  { ev: 'camera', title: 'Geser dan zum kamera peta', hint: 'Seret peta untuk bergeser, gulir roda mouse untuk zum, ketuk bangunan untuk memilihnya.' },
  { ev: 'upe', title: 'Upgrade bisnis atau aset', hint: 'Pilih bangunan lalu buka tab Ringkas — tombol Upgrade menambah level, kapasitas dan reputasi.' },
  { ev: 'auto', title: 'Otomatiskan pasokan stok', hint: 'Di tab Inventaris bisnis, nyalakan Beli otomatis agar porsi terisi tanpa klik.' },
];

/** Hasil kemajuan langkah (null = no-op — state tak tersentuh). */
export interface TutAdvance {
  /** step SETELAH maju. */
  step: number;
  total: number;
  complete: boolean;
}

/** news() salinan EKSAK game.js 240 TANPA toast/lapisan tampilan. */
function news(state: SaveState, t: string, k: 'good' | 'bad' | 'or'): void {
  state.news.unshift({ d: state.day, h: state.hour, t, k });
  if (state.news.length > 40) state.news.pop();
}

/**
 * tut(ev) — salinan EKSAK v2.js 31 (guard berurutan: tanpa tut, diskip,
 * selesai, atau event tidak cocok dengan langkah AKTIF → no-op total).
 * Maju: step++, gems += 20; langkah terakhir juga menulis berita penutup
 * (teks legacy game.js — lewat news() murni, tanpa toast).
 */
export function tutEvent(state: SaveState, ev: TutStep['ev']): TutAdvance | null {
  if (!state.tut || state.tut.skip || state.tut.step >= TUT.length) return null;
  if (TUT[state.tut.step].ev !== ev) return null;
  state.tut.step++;
  state.gems += 20;
  const complete = state.tut.step >= TUT.length;
  if (complete) news(state, 'Tutorial selesai. Selamat berbisnis, Juragan!', 'good');
  return { step: state.tut.step, total: TUT.length, complete };
}

/** tutskip (game.js 717): sembunyikan kartu — kemajuan TIDAK direset. */
export function tutSkip(state: SaveState): void {
  if (state.tut) state.tut.skip = true;
}

/** tutreset (game.js 718): ulangi dari langkah pertama (replayable). */
export function tutReset(state: SaveState): void {
  state.tut = { step: 0 };
}

/** Model kartu tutorial (padanan tutCard v2.js 32) — null = tersembunyi. */
export interface TutCardView {
  /** Indeks langkah aktif (0-based, seperti S.tut.step). */
  step: number;
  total: number;
  /** "Tutorial (2/9)" — bentuk label legacy. */
  label: string;
  title: string;
  hint: string;
  /** Persentase progress bar (step/total×100, bentuk bar() legacy). */
  pct: number;
}

/** tutCard(state) — null bila tanpa tut, diskip, atau semua selesai. */
export function tutCard(state: SaveState): TutCardView | null {
  if (!state.tut || state.tut.skip || state.tut.step >= TUT.length) return null;
  const t = TUT[state.tut.step];
  return {
    step: state.tut.step,
    total: TUT.length,
    label: `Tutorial (${state.tut.step + 1}/${TUT.length})`,
    title: t.title,
    hint: t.hint,
    pct: (state.tut.step / TUT.length) * 100,
  };
}
