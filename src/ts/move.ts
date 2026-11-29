// Fase 5 (subsistem 2 lanjutan: pindah/rotasi/jual) — modul MURNI (tanpa
// DOM/Pixi): pindahkan bangunan ke petak lain, putar arah hadap, dan jual
// bisnis. Rumus disalin EKSAK dari jalur legacy supaya dunia v3 memakai
// aturan yang sama (angka jujur, tidak karangan):
// - moveReason/moveItem  klik mode Pindah  v2.js baris 214 (validasi
//                        tileOk v2.js 186: petak tujuan harus kosong &
//                        bukan jalan; TANPA biaya/energi; s.o.tile={i,j};
//                        toast 'Bangunan dipindah' + save)
// - rotateItem           klik mode Rotasi  v2.js baris 215 (it.o.flip=
//                        !it.o.flip; save — berlaku untuk bisnis DAN aset
//                        placeable, cityItems v2.js 51)
// - sellBiz              sellbiz game.js baris 664 (S.cash += b.inv*.5 —
//                        LANGSUNG ke kas, tanpa inc()/exp(); karyawan
//                        bisnis jadi belum ditugaskan; bisnis dibuang dari
//                        S.biz; news '… telah dijual.' kind '' game.js 240)
// - aset di mode Jual    v2.js baris 216 menolak aset: 'Aset properti
//                        tidak bisa dijual dari sini' — ditolak jujur.
// Semua fungsi murni atas state masukan; GAGAL validasi = state tak
// tersentuh sama sekali (dibuktikan tests/move.test.js banding JSON penuh).
// Modul ini TIDAK masuk ts-bundle legacy: entry src/ts/index.ts tidak
// mengimpornya — dijaga tests/move.test.js (penjaga E1).

import type { Biz, CityId, SaveState } from './types';
import { bizName } from './hud';
import { GRID, cityItems, isRoad, occAt } from './world';

export type MoveReason = 'tidakada' | 'luar' | 'jalan' | 'terisi' | 'sendiri' | 'aset';
export type MoveResult = { ok: true; msg: string } | { ok: false; reason: MoveReason; msg: string };

const fail = (reason: MoveReason, msg: string): MoveResult => ({ ok: false, reason, msg });

/** Teks alasan untuk UI (id-ID) — kalimat tolakan toast legacy v2.js 214/216. */
export const MOVE_TEXT: Record<MoveReason, string> = {
  tidakada: 'Bangunan tidak ditemukan.',
  luar: 'Petak di luar kota.',
  jalan: 'Petak tujuan harus kosong dan bukan jalan.',
  terisi: 'Petak tujuan harus kosong dan bukan jalan.',
  sendiri: 'Bangunan sudah di petak itu.',
  aset: 'Aset properti tidak bisa dijual dari sini.',
};

/** Bagian hasil jual bisnis dari total investasi (sellbiz game.js 664). */
export const SELL_RATE = 0.5;

/** Item kota ber-id (identik cakupan cityItems v2.js 51 — bisnis kota ini
 *  + aset placeable kota ini); dipakai pindah/rotasi/jual supaya item di
 *  kota lain memang tidak tersentuh dari kota aktif. */
function itemOf(state: Pick<SaveState, 'biz' | 'assets'>, c: CityId, id: string) {
  return cityItems(state, c).find(x => x.o.id === id);
}

/**
 * Validasi petak tujuan pindah — null berarti BOLEH. Urutan: item ada →
 * luar grid → jalan → terisi (tileOk v2.js 186); petak item sendiri
 * dilaporkan 'sendiri' (padanan klik-kembali = batal pilih di legacy
 * v2.js 214 `it.o===s.o`).
 */
export function moveReason(
  state: Pick<SaveState, 'biz' | 'assets'>, c: CityId, id: string, i: number, j: number,
): MoveReason | null {
  const it = itemOf(state, c, id);
  if (!it) return 'tidakada';
  if (i < 0 || j < 0 || i >= GRID || j >= GRID) return 'luar';
  if (isRoad(i, j)) return 'jalan';
  const occ = occAt(state, c, i, j);
  if (occ && occ.o === it.o) return 'sendiri';
  if (occ) return 'terisi';
  return null;
}

/**
 * Pindahkan bangunan (bisnis/aset placeable) ke petak lain — GRATIS,
 * persis mode Pindah legacy (v2.js 214: s.o.tile = {i,j}; tanpa biaya,
 * tanpa energi, tanpa berita). Gagal validasi = state tak tersentuh.
 */
export function moveItem(
  state: SaveState, c: CityId, id: string, tile: { i: number; j: number },
): MoveResult {
  const bad = moveReason(state, c, id, tile.i, tile.j);
  if (bad) return fail(bad, MOVE_TEXT[bad]);
  const it = itemOf(state, c, id)!;
  (it.o as { tile?: { i: number; j: number } | null }).tile = { i: tile.i, j: tile.j };
  return { ok: true, msg: 'Bangunan dipindah.' };
}

/**
 * Putar arah hadap bangunan (padanan mode Rotasi v2.js 215:
 * it.o.flip = !it.o.flip lalu save — tanpa biaya, tanpa toast, berlaku
 * untuk bisnis DAN aset placeable). Field `flip` memang opsional di save
 * legacy (muncul hanya setelah rotasi pertama).
 */
export function rotateItem(state: SaveState, c: CityId, id: string): MoveResult {
  const it = itemOf(state, c, id);
  if (!it) return fail('tidakada', MOVE_TEXT.tidakada);
  it.o.flip = !it.o.flip;
  return { ok: true, msg: (it.kind === 'biz' ? bizName(it.o as Biz) : it.o.type) + ' diputar.' };
}

/**
 * Jual bisnis — MUTASI ATOMIK (padanan sellbiz game.js 664 tanpa modal):
 * kas += 50% investasi (LANGSUNG — legacy tidak mencatatnya sebagai
 * pendapatan hari ini), karyawan bisnis jadi belum ditugaskan, bisnis
 * dibuang, berita '… telah dijual.' masuk dengan kind '' (news game.js
 * 240; sellbiz memang memakai kind kosong). Aset ditolak jujur — jalur
 * legacy hanya menjual bisnis (v2.js 216).
 */
export function sellBiz(state: SaveState, id: string): MoveResult {
  const b = state.biz.find(x => x.id === id);
  if (!b) {
    if (state.assets.some(a => a.id === id)) return fail('aset', MOVE_TEXT.aset);
    return fail('tidakada', 'Bisnis tidak ditemukan.');
  }
  const half = b.inv * SELL_RATE;
  state.cash += half;
  for (const s of state.staff) if (s.biz === b.id) s.biz = null;
  state.biz = state.biz.filter(x => x !== b);
  state.news.unshift({ d: state.day, h: state.hour, t: bizName(b) + ' telah dijual.', k: '' });
  if (state.news.length > 40) state.news.pop();
  return { ok: true, msg: bizName(b) + ' telah dijual.' };
}
