// Fase 5 (subsistem 1) — persistensi save dunia v3.
// KEBIJAKAN (menjaga janji kompatibilitas save spec §Cloud persistence):
// - Sumber state: save lokal legacy (`juragan-indonesia-v3`, VER 3) bila ada;
//   kalau tidak ada / bukan VER 3 → save fixture demo (tests/fixtures).
// - Tulis balik HANYA bila state asalnya memang save lokal pemain
//   (origin 'local'). Demo fixture TIDAK PERNAH menimpa save pemain —
//   migrasi save versi lama + save penuh (versi/konflik) = fase 6.
// - Rumus penulisan menyalin save() legacy (game.js baris 241) minus
//   cloudSave() (belum ada di jalur v3): stempel saved + localAt/lastTs,
//   lalu JSON utuh ke localStorage.
import type { SaveState } from '../ts/types';
import { SAVE_KEY_BASE, SAVE_VERSION } from '../ts/types';
import fixture from '../../tests/fixtures/save-v3.json';

export type SaveOrigin = 'local' | 'fixture';

export interface LoadedSave { state: SaveState; origin: SaveOrigin }

/** Muat state awal: save pemain kalau ada & VER 3, jika tidak fixture demo. */
export function loadSave(): LoadedSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY_BASE);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SaveState>;
      if (parsed && parsed.v === SAVE_VERSION && Array.isArray(parsed.biz)) {
        return { state: parsed as SaveState, origin: 'local' };
      }
      // save versi lama/asing: JANGAN ditimpa jalur v3 (migrasi = fase 6)
      console.info('Save lokal bukan VER ' + SAVE_VERSION + ' — dunia v3 memakai fixture demo dan tidak menimpa save itu.');
    }
  } catch { /* localStorage diblok/rusak → fixture demo */ }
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
 * Simpan state (padanan save() game.js baris 241 tanpa cloud). Return
 * false bila demo fixture (tidak menimpa save pemain) atau tulis gagal.
 */
export function makePersister(origin: SaveOrigin): {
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
        localStorage.setItem(SAVE_KEY_BASE, JSON.stringify(state));
        writes++; lastWrite = Date.now();
        return true;
      } catch { return false; }
    },
    stats() { return { origin, writes, lastWrite }; },
  };
}
