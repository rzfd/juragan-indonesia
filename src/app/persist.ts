// Fase 5 (subsistem 1) — persistensi save dunia v3; fase 6 (subsistem 2)
// memperluas ke KEY PER AKUN: tamu tetap memakai key dasar
// `juragan-indonesia-v3`, akun memakai `juragan-indonesia-v3:<accountId>`
// (accountSaveKey types.ts) — progres tamu dan akun tidak saling menimpa
// di perangkat yang sama. Bentuk save VER 3 TIDAK berubah.
// FASE 6 PENUTUP — MIGRASI SAVE LAMA (KNOWN-ISSUES #31 selesai): save
// VER 3 parsal (field ternormalisasi absen — kontrak SaveStateOnDisk
// types.ts) kini dinormalkan lewat migrateSave (src/ts/migrate.ts =
// salinan EKSAK migrate() game.js 746 + ensureTiles v2.js 55) SEBELUM
// dunia boot — padanan urutan start() legacy (load → migrate). Salinan
// ASLI byte-persis ditulis dulu ke key cadangan `…:backup:migrate`
// (never delete progress) hanya bila migrasi benar-benar mengubah apa
// pun. Save versi asing (v bukan 3 / tanpa v) tetap DITOLAK jujur —
// paritas start() legacy (newGame) — dan TIDAK PERNAH ditimpa jalur v3.
// KEBIJAKAN (menjaga janji kompatibilitas save spec §Cloud persistence):
// - Sumber state: save lokal (key aktif, VER 3) bila ada; kalau tidak ada /
//   bukan VER 3 → save fixture demo (tests/fixtures).
// - Tulis balik HANYA bila state asalnya memang save lokal pemain
//   (origin 'local'). Demo fixture TIDAK PERNAH menimpa save pemain.
// - Rumus penulisan menyalin save() legacy (game.js baris 241) minus
//   cloudSave(): stempel saved + localAt/lastTs, lalu JSON utuh ke
//   localStorage di key aktif.
// FASE 8 SUBSISTEM 3 — CERMIN IndexedDB (src/ts/idb.ts): setiap save
// sukses juga MENAWARKAN salinan JSON yang sama ke cermin IndexedDB
// (parameter opsional mirror — fire-and-forget, ditawarkan juga saat
// localStorage gagal kuota), dan boot memulihkan salinan itu HANYA
// bila key aktif benar-benar kosong (recoverSaveFromIdb — save yang
// ada TIDAK PERNAH ditimpa; paritas aturan never-overwrite fase 6).
import type { SaveState } from '../ts/types';
import { SAVE_KEY_BASE, SAVE_VERSION } from '../ts/types';
import { migrateSave } from '../ts/migrate';
import type { MigrateReport } from '../ts/migrate';
import { idbReadSave } from '../ts/idb';
import type { IdbFactoryLike } from '../ts/idb';
import fixture from '../../tests/fixtures/save-v3.json';

export type SaveOrigin = 'local' | 'fixture';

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

/** Key cadangan salinan ASLI saat save lama dimigrasi (never delete
 *  progress). Terpisah dari key cadangan cloud `…:backup:<userId>`. */
export const migrateBackupKey = (key: string): string => key + ':backup:migrate';

/** Key cadangan salinan ASLI saat game baru dimulai (never delete
 *  progress — dipakai aksi newgame fase 7 #43). Terpisah dari key
 *  cadangan migrasi/cloud. */
export const newGameBackupKey = (key: string): string => key + ':backup:newgame';

const demoState = (): SaveState => JSON.parse(JSON.stringify(fixture)) as SaveState;

export interface LoadedSave {
  state: SaveState;
  origin: SaveOrigin;
  /** Field ternormalisasi migrate() legacy pada boot ini (null = tanpa
   *  migrasi: save sudah bentuk penuh, versi asing, atau fixture demo). */
  migrated: string[] | null;
}

/** Muat state awal: save pemain di key aktif kalau ada & VER 3, jika tidak
 *  fixture demo. Key dasar = tamu (perilaku lama); key akun = fase 6.
 *  Save VER 3 parsal DINORMALKAN dulu (migrateSave — padanan migrate()
 *  legacy di start()), salinan asli ke key cadangan bila berubah. */
export function loadSave(key: string = SAVE_KEY_BASE): LoadedSave {
  const raw = readRawSave(key);
  const parsed = validSaveJson(raw);
  if (parsed) {
    let report: MigrateReport;
    try { report = migrateSave(parsed); }
    catch {
      // parsal ekstrem (mis. tanpa fleet/assets) — legacy juga mati di
      // titik ini (TypeError saat boot); v3 jujur jatuh ke fixture demo
      // TANPA menimpa save itu (lebih baik dari halaman mati).
      console.info('Save lokal di ' + key + ' rusak/tak kompatibel dengan migrate() — dunia v3 memakai fixture demo dan tidak menimpa save itu.');
      return { state: demoState(), origin: 'fixture', migrated: null };
    }
    if (report.changed) {
      // Never delete progress: byte ASLI (persis seperti di key) disalin
      // dulu ke key cadangan SEBELUM state ternormalisasi ditulis balik
      // oleh persister di titik save alami berikutnya.
      const backedUp = raw !== null && writeRawSave(migrateBackupKey(key), raw);
      console.info('Save lama di ' + key + ' dinormalkan (migrate() legacy: ' + report.fields.join(', ') + ')'
        + (backedUp ? ' — salinan asli tersimpan di ' + migrateBackupKey(key) : ' — GAGAL menulis salinan cadangan') + '.');
    }
    return { state: parsed as SaveState, origin: 'local', migrated: report.changed ? report.fields : null };
  }
  if (raw) {
    // save versi asing: JANGAN ditimpa jalur v3 (paritas start() legacy
    // yang menolak v!==VER; legacy jatuh ke newGame, v3 ke fixture demo)
    console.info('Save lokal di ' + key + ' bukan VER ' + SAVE_VERSION + ' — dunia v3 memakai fixture demo dan tidak menimpa save itu.');
  }
  return { state: demoState(), origin: 'fixture', migrated: null };
}

export interface SaveStats {
  origin: SaveOrigin;
  /** Jumlah penulisan localStorage sukses sejak boot. */
  writes: number;
  /** Penulisan terakhir (ms epoch) — 0 bila belum pernah. */
  lastWrite: number;
}

/** Antarmuka cermin IndexedDB (dipenuhi createIdbMirror src/ts/idb.ts;
 *  dipakai makePersister sebagai parameter OPSIONAL supaya pemanggil
 *  lama — termasuk test — tetap kompatibel). */
export interface SaveMirror {
  offer(key: string, raw: string): void;
}

export interface IdbRecovery {
  /** Key yang diperiksa. */
  key: string;
  /** Salinan IndexedDB benar-benar dipulihkan ke key aktif? */
  restored: boolean;
  /** Tulis-balik ke localStorage berhasil? (false bila restored false
   *  atau kuota menolak — salinan IndexedDB tetap utuh). */
  writeBack: boolean;
}

/**
 * FASE 8 SUBSISTEM 3 — pemulihan save dari cermin IndexedDB, dipanggil
 * di boot SEBELUM loadSave: bila localStorage di key aktib BENAR-BENAR
 * kosong (dikosongkan browser/kuota/limpahan), salinan cermin VER 3
 * ditulis balik ke localStorage sehingga loadSave berjalan persis
 * jalur normal. JUJUR: key yang TIDAK kosong (sehat MAUPUN versi
 * asing) TIDAK PERNAH ditimpa dari IndexedDB (aturan never-overwrite
 * fase 6 tetap); salinan cermin yang asing/rusak tidak dipulihkan.
 */
export async function recoverSaveFromIdb(
  key: string = SAVE_KEY_BASE,
  ctor?: () => IdbFactoryLike | null,
): Promise<IdbRecovery> {
  if (readRawSave(key) !== null) return { key, restored: false, writeBack: false };
  const raw = await idbReadSave(key, ctor);
  if (!raw || !validSaveJson(raw)) return { key, restored: false, writeBack: false };
  return { key, restored: true, writeBack: writeRawSave(key, raw) };
}

/**
 * Simpan state (padanan save() game.js baris 241 tanpa cloud) ke key aktif
 * (keyOf — fase 6: key dasar tamu / key akun; default key dasar). Return
 * false bila demo fixture (tidak menimpa save pemain) atau tulis gagal.
 * FASE 8 SUBSISTEM 3: mirror (opsional) menerima salinan JSON yang sama
 * SETELAH percobaan localStorage — ditawarkan BAHKAN saat localStorage
 * gagal (kuota): cermin IndexedDB berkuota jauh lebih besar sehingga
 * progres tetap awet dan bisa dipulihkan di boot berikutnya. Demo
 * fixture TIDAK PERNAH dicerminkan (origin 'local' saja — kebijakan
 * fixture-tidak-menimpa berlaku juga ke cermin).
 */
export function makePersister(origin: SaveOrigin, keyOf: () => string = () => SAVE_KEY_BASE, mirror?: SaveMirror): {
  save(state: SaveState): boolean;
  stats(): SaveStats;
} {
  let writes = 0, lastWrite = 0;
  return {
    save(state) {
      if (origin !== 'local') return false;
      state.saved = { d: state.day, h: state.hour };
      state.localAt = Date.now();
      state.lastTs = Date.now();
      const raw = JSON.stringify(state);
      let ok = true;
      try {
        localStorage.setItem(keyOf(), raw);
        writes++; lastWrite = Date.now();
      } catch { ok = false; }
      if (mirror) mirror.offer(keyOf(), raw);
      return ok;
    },
    stats() { return { origin, writes, lastWrite }; },
  };
}
