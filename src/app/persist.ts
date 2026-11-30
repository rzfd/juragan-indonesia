// Fase 5 (subsistem 1) — persistensi save dunia v3; fase 6 (subsistem 2)
// memperluas ke KEY PER AKUN: tamu tetap memakai key dasar
// `juragan-indonesia-v3`, akun memakai `juragan-indonesia-v3:<accountId>`
// (accountSaveKey types.ts) — progres tamu dan akun tidak saling menimpa
// di perangkat yang sama. Bentuk save VER 3 TIDAK berubah.
// KEBIJAKAN (menjaga janji kompatibilitas save spec §Cloud persistence):
// - Sumber state: save lokal (key aktif, VER 3) bila ada; kalau tidak ada /
//   bukan VER 3 → save fixture demo (tests/fixtures).
// - Tulis balik HANYA bila state asalnya memang save lokal pemain
//   (origin 'local'). Demo fixture TIDAK PERNAH menimpa save pemain —
//   migrasi save versi lama = fase 6 lanjutan (KNOWN-ISSUES #31).
// - Rumus penulisan menyalin save() legacy (game.js baris 241) minus
//   cloudSave(): stempel saved + localAt/lastTs, lalu JSON utuh ke
//   localStorage di key aktif.
import type { SaveState } from '../ts/types';
import { SAVE_KEY_BASE, SAVE_VERSION } from '../ts/types';
import fixture from '../../tests/fixtures/save-v3.json';

export type SaveOrigin = 'local' | 'fixture';

export interface LoadedSave { state: SaveState; origin: SaveOrigin }

/** Baca save mentah dari key mana pun (null bila tidak ada/diblok). */
export function readRawSave(key: string): string | null {
  try { return localStorage.getItem(key) || null; } catch { return null; }
}

/** Tulis save mentah ke key mana pun (false bila localStorage gagal). */
export function writeRawSave(key: string, raw: string): boolean {
  try { localStorage.setItem(key, raw); return true; } catch { return false; }
}

/** Parse + validasi save VER 3 (bentuk migrate() legacy); null bila asing/rusak. */
export function validSaveJson(raw: string | null): Partial<SaveState> | null {
  try {
    const parsed = raw ? JSON.parse(raw) as Partial<SaveState> : null;
    if (parsed && parsed.v === SAVE_VERSION && Array.isArray(parsed.biz)) return parsed;
  } catch { /* rusak → null */ }
  return null;
}

/** Muat state awal: save pemain di key aktif kalau ada & VER 3, jika tidak
 *  fixture demo. Key dasar = tamu (perilaku lama); key akun = fase 6. */
export function loadSave(key: string = SAVE_KEY_BASE): LoadedSave {
  const raw = readRawSave(key);
  const parsed = validSaveJson(raw);
  if (parsed) return { state: parsed as SaveState, origin: 'local' };
  if (raw) {
    // save versi lama/asing: JANGAN ditimpa jalur v3 (migrasi = fase 6)
    console.info('Save lokal di ' + key + ' bukan VER ' + SAVE_VERSION + ' — dunia v3 memakai fixture demo dan tidak menimpa save itu.');
  }
  return { state: JSON.parse(JSON.stringify(fixture)) as SaveState, origin: 'fixture' };
}

export interface SaveStats {
  origin: SaveOrigin;
  /** Jumlah penulisan localStorage sukses sejak boot. */
  writes: number;
  /** Penulisan terakhir (ms epoch) — 0 bila belum pernah. */
  lastWrite: number;
}

/**
 * Simpan state (padanan save() game.js baris 241 tanpa cloud) ke key aktif
 * (keyOf — fase 6: key dasar tamu / key akun; default key dasar). Return
 * false bila demo fixture (tidak menimpa save pemain) atau tulis gagal.
 */
export function makePersister(origin: SaveOrigin, keyOf: () => string = () => SAVE_KEY_BASE): {
  save(state: SaveState): boolean;
  stats(): SaveStats;
} {
  let writes = 0, lastWrite = 0;
  return {
    save(state) {
      if (origin !== 'local') return false;
      try {
        state.saved = { d: state.day, h: state.hour };
        state.localAt = Date.now();
        state.lastTs = Date.now();
        localStorage.setItem(keyOf(), JSON.stringify(state));
        writes++; lastWrite = Date.now();
        return true;
      } catch { return false; }
    },
    stats() { return { origin, writes, lastWrite }; },
  };
}
