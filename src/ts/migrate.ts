// Fase 6 (penutup) — MIGRASI SAVE LAMA ke bentuk normalize migrate()
// legacy. Satu sumber kebenaran: `migrate()` src/game.js baris 746 +
// `ensureTiles()` src/v2.js baris 55 — salinan EKSAK semantik, urutan,
// dan nilai default; modul ini TIDAK masuk ts-bundle legacy (entry
// tools/build_ts.mjs = src/ts/index.ts; dijaga tests/migrate.test.js E1).
//
// Konteks jujur (hasil audit fase 6): TIDAK ADA format save VER < 3 di
// sepanjang sejarah repo — game lahir `const VER=3,KEY='juragan-
// indonesia-v3'` di commit pertama (c458b31) dan setiap iterasi
// berikutnya (milestone 3D warung, living world) tetap VER 3 + key yang
// sama. Kontrak migrasi satu-satunya di repo ini adalah migrate()
// legacy: save VER 3 yang PARSAL (field ternormalisasi absen — persis
// yang dijanjikan SaveStateOnDisk types.ts) harus tetap termuat dan
// disembuhkan. Jalur v3 sebelum modul ini memuat save parsal APA ADANYA
// (validSaveJson hanya cek v===3 + biz array) → `set`/`seed`/`tut`/
// `speed`/tipe armada/petak hilang membuat dunia v3 rusak (LCG ekonomi
// NaN, preferensi audio undefined, entitas tanpa petak tak dirender) —
// padahal save yang SAMA hidup di legacy lewat migrate(). Itu gap nyata
// yang ditutup modul ini (KNOWN-ISSUES #31).
//
// Keputusan disalin, bukan direka:
// - `S.set=S.set||{}` · `set.mute===undefined→true` · `set.vol||{amb:.4,mus:.3,sfx:.6}`
//   (nilai default game.js 746; newGame game.js 183 memakai nilai sama).
// - `!seed → 1+floor(rng()*2147483645)` · `!wseed → 1+floor(rng()*9999)`
//   — legacy Math.random(); rng disuntik sebagai argumen murni supaya
//   test bisa memastikan PARITAS dengan Math.random legacy yang
//   di-mock, tanpa mengubah semantik (default = Math.random).
// - `!tut → {step:1}` (bukan 0 — migrate memang menormalkan ke langkah
//   tutorial 1; newGame mid game.js 183 memakai step:1).
// - `![1,2,4].includes(speed) → 1` (0/3/undefined → 1; legacy persis).
// - `for(const v of fleet) if(!V[v.type]) v.type='pickup'` — V tabel
//   armada game.js 21-23 ≡ src/ts/hud.ts (salinan EKSAK fase 4).
// - ensureTiles: Set kota dari SEMUA biz + aset PLACEABLE (urutan
//   insert: biz dulu, Set unik), tiap item tanpa tile diberi
//   `freeTile(c) || {i:0,j:0}` — freeTile membaca okupansi state yang
//   SAMA sehingga penempatan berurutan menghindari petak yang barusan
//   ditempati (perilaku legacy identik karena mutasi berjalan di
//   objek yang sama).
// - TANPA save()/render/toast — lapisan pemanggil (persist.ts menulis
//   key cadangan dulu, main.ts men-save pada titik alami; kebijakan
//   "never delete progress" fase 5/6).
// - Deviasi jujur satu-satunya: legacy MELEMPAR saat save tanpa
//   `fleet`/`assets` (TypeError saat boot legacy = halaman mati);
//   modul ini tetap melempar sama (paritas) — persist.ts MENANGKAP
//   lalu jatuh jujur ke fixture demo tanpa menimpa save itu (lebih
//   baik dari halaman mati, didokumentasikan di KNOWN-ISSUES #31).
import type { CityId, SaveState, Settings, TutorialState, Vehicle } from './types';
import { V } from './hud';
import { cityItems, freeTile, PLACEABLE } from './world';

/** Masukan migrasi: save VER 3 di disk — field ternormalisasi boleh
 *  absen/parsial (kontrak `SaveStateOnDisk` types.ts). */
export type MigratableState = Partial<SaveState>;

/** Hasil jujur: field apa saja yang dinormalkan (kosong = save sudah
 *  bentuk penuh — migrasi no-op, paritas migrate() legacy atas save
 *  sehat). Dipakai persist.ts untuk keputusan key-cadangan + log, dan
 *  hook uji __W3.migrate(). */
export interface MigrateReport { changed: boolean; fields: string[] }

/** Rumus default volume legacy (game.js 746 / newGame game.js 183). */
export const DEFAULT_VOL: Settings['vol'] = { amb: .4, mus: .3, sfx: .6 };

/**
 * Normalisasi save lama IN PLACE — salinan EKSAK migrate() legacy
 * (game.js 746 + ensureTiles v2.js 55). Return laporan perubahan;
 * state selalu bisa langsung dipakai jalur v3 bila fungsi tidak
 * melempar (parsal ekstrem = fixture demo jujur di pemanggil).
 */
export function migrateSave(state: MigratableState, rng: () => number = Math.random): MigrateReport {
  const fields: string[] = [];

  // S.set=S.set||{}
  if (!state.set) { state.set = {} as Settings; fields.push('set'); }
  // if(S.set.mute===undefined)S.set.mute=true
  if ((state.set as Partial<Settings>).mute === undefined) { state.set.mute = true; fields.push('set.mute'); }
  // S.set.vol=S.set.vol||{amb:.4,mus:.3,sfx:.6}
  if (!(state.set as Partial<Settings>).vol) { state.set.vol = { ...DEFAULT_VOL }; fields.push('set.vol'); }
  // if(!S.seed)S.seed=1+Math.floor(Math.random()*2147483645)
  if (!state.seed) { state.seed = 1 + Math.floor(rng() * 2147483645); fields.push('seed'); }
  // if(!S.wseed)S.wseed=1+Math.floor(Math.random()*9999)
  if (!state.wseed) { state.wseed = 1 + Math.floor(rng() * 9999); fields.push('wseed'); }
  // if(!S.tut)S.tut={step:1}
  if (!state.tut) { state.tut = { step: 1 } as TutorialState; fields.push('tut'); }
  // if(![1,2,4].includes(S.speed))S.speed=1 — (undefined tak ada di daftar
  // → false → dinormalkan; cast hanya menenangkan TS strict, runtime identik)
  if (![1, 2, 4].includes(state.speed as number)) { state.speed = 1; fields.push('speed'); }
  // for(const v of S.fleet)if(!V[v.type])v.type='pickup'
  let fleetFixed = 0;
  for (const v of state.fleet as Vehicle[]) if (!V[v.type]) { v.type = 'pickup'; fleetFixed++; }
  if (fleetFixed) fields.push('fleet:' + fleetFixed);

  // ensureTiles() — v2.js 55: petak untuk item kota yang belum punya.
  const withTiles = state as Pick<SaveState, 'biz' | 'assets'>;
  const cities = new Set<CityId>([
    ...withTiles.biz.map(b => b.city),
    ...withTiles.assets.filter(a => PLACEABLE[a.type]).map(a => a.city),
  ]);
  let tilesFixed = 0;
  for (const c of cities) {
    for (const x of cityItems(withTiles, c)) {
      if (!x.o.tile) {
        x.o.tile = freeTile(withTiles, c) || { i: 0, j: 0 };
        tilesFixed++;
      }
    }
  }
  if (tilesFixed) fields.push('tiles:' + tilesFixed);

  return { changed: fields.length > 0, fields };
}
