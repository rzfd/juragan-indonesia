// Fase 6 (subsistem 4) — LEADERBOARD v3 (modul murni): snapshot status +
// penggabungan tampilan padanan lbAll legacy (game.js baris 373) —
// rival NPC (lokal, pesaing simulasi) + entri pemain server + KAMU,
// diurut kekayaan bersih menurun; peringkat = posisi baris (semantik
// legacy: rank = indexOf(me)+1 atas daftar gabungan).
// Nilai pemain = hitungan SERVER atas save VER 3 yang diunggah
// (GET /api/leaderboard, kontrak docs/BACKEND.md — spec §Cloud
// persistence). SEMENTARA/provisional: isi save dikirim klien, jadi
// belum anti-curang dan wajib dilabel begitu di UI. Tanpa data server (tamu / belum termuat / galat) baris KAMU
// jatuh ke kekayaan lokal dan dilabel 'lokal' secara jujur.
// Modul ini TIDAK masuk ts-bundle legacy (dijaga tests/leaderboard.test.js).
import type { LeaderboardData, LeaderboardEntry } from './backend';
import type { Rival } from './types';

export type { LeaderboardData, LeaderboardEntry };

/** Snapshot UI yang dipegang main.ts — status jujur, tidak pernah sukses palsu. */
export interface LbState {
  /** Tamu: tanpa jaringan — tampilan lokal (NPC + kamu) + ajakan masuk akun. */
  guest: boolean;
  status: 'idle' | 'loading' | 'ok' | 'error';
  data: LeaderboardData | null;
  error: string | null;
  at: number;
}

export type LbKind = 'NPC' | 'Pemain' | 'Kamu';

export interface LbRow { n: string; lv: number; w: number; kind: LbKind }

export interface LbView {
  rows: LbRow[];
  /** Baris KAMU — selalu ada; sumber nilainya jujur (server | lokal). */
  meRow: LbRow & { src: 'server' | 'lokal' };
  /** Peringkat kamu = posisi baris di daftar gabungan (semantik legacy). */
  rank: number;
}

/**
 * Gabungan tampilan (padanan lbAll game.js 373): rival NPC + entri server
 * (baris milik pemanggil DIKECUALIKAN dari top — digabung dari `me`, yang
 * tetap dibawa walau berada di luar 20 teratas) + baris KAMU. Sort persis
 * legacy: `b.w - a.w`. Tanpa data → NPC + KAMU lokal (label 'lokal').
 */
export function lbView(
  rivals: Rival[],
  data: LeaderboardData | null,
  localMe: { n: string; lv: number; w: number },
): LbView {
  const rows: LbRow[] = rivals.map(r => ({ n: r.n, lv: r.lv, w: r.w, kind: 'NPC' }));
  let meRow: LbRow & { src: 'server' | 'lokal' } =
    { n: localMe.n, lv: localMe.lv, w: localMe.w, kind: 'Kamu', src: 'lokal' };
  if (data) {
    for (const e of data.entries) {
      if (e.mine) continue;                 // KAMU digabung dari `me`, bukan top
      rows.push({ n: e.name, lv: e.level, w: e.worth, kind: 'Pemain' });
    }
    if (data.me) meRow = { n: data.me.name, lv: data.me.level, w: data.me.worth, kind: 'Kamu', src: 'server' };
  }
  rows.push(meRow);
  rows.sort((a, b) => b.w - a.w);
  return { rows, meRow, rank: rows.indexOf(meRow) + 1 };
}
