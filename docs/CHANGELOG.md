# CHANGELOG

Format: satu entri per milestone; ambil dari `git log --oneline`. Fase rinci di `docs/ROADMAP.md`, status di `docs/IMPLEMENTATION-STATUS.md`.

## 2026-11-29 — Fase 1: fondasi Vite + TypeScript + save kompatibel (branch feat/living-world-v3)

Commit `560fd34` (terpush).

- `src/ts/` baru: `types.ts` (skema save v3 + tipe state `S`), `data.ts` (katalog `T`/`CURVE`/`MENU`/`REG`/`CITY` — nilai identik), `index.ts` (`validateCatalog()`). `npm run typecheck` (tsc strict) hijau.
- Build legacy tetap satu file mandiri: `tools/build_ts.mjs` (esbuild) merakit modul TS jadi `build/ts-bundle.js` (IIFE `JDATA`), `tools/build.py` menyisipkannya di penanda `/*@@DATA@@*/`; `src/game.js` kini `const {T,CURVE,MENU,REG,CITY}=JDATA`. `dist/index.html` 656 KB.
- Pipeline Vite berdampingan: `vite.config.ts` (root `src/app`, output `dist-v3/` — tidak menyentuh `dist/`), entry `src/app/main.ts` memuat katalog yang sama + validasi invarian (dieksekusi di jsdom: SEHAT).
- `tests/save.test.js` + fixture pra-migrasi (`tests/fixtures/save-v3.json`, `catalog-v3.json` dari build `471abd0`): save lama termuat byte-per-byte, katalog identik, `migrate()` menormalkan save parsal, round-trip `localStorage` `juragan-indonesia-v3`. `npm test` kini smoke + balance + save, semua hijau; angka balance 15 baris **identik** dengan fase 0.
- Koreksi doc: `CITY` berisi 19 kota (bukan 18 seperti tertulis di audit fase 0).
- `npm run build` kini memulai dengan langkah TS; langkah python tetap butuh `.venv` di mesin PEP 668 (seperti fase 0).

## 2026-11-29 — Fase 0: audit baseline (branch feat/living-world-v3)

Commit `471abd0` (terpush).

- Verifikasi build dari sumber: `dist/index.html` (650 KB) reproduksi byte-identik; dependensi Python dipindah ke venv `.venv` (PEP 668) dan `.venv/` masuk `.gitignore`; `package-lock.json` dikomit.
- Perbaikan regresi cakupan `tests/smoke.test.js`: loop 40 hari yang tadinya no-op kini benar-benar mensimulasikan (via jalur tutup-buku internal `skipDay`), navigasi `laporan` lewat HUD beranda, urutan tab supply berakhir di armada (tombol servis kembali teruji), elemen hilang kini dianggap gagal. Smoke tetap exit 0 tanpa error JS.
- `npm test` hijau penuh: smoke + balance (3 strategi × 5 durasi, deterministik, tanpa stok negatif/selisih kas). Angka asli di `docs/TEST-RESULTS.md`.
- Dokumen audit baru: `docs/IMPLEMENTATION-STATUS.md`, `TEST-RESULTS.md`, `FEATURE-PARITY.md`, `KNOWN-ISSUES.md`, `ARCHITECTURE.md`, `ASSET-MANIFEST.md`, `ROADMAP.md`, `AUTH-SETUP.md`, `CHANGELOG.md` (file ini).
- Blocker dicatat jujur: referensi visual `master-gameplay.png` tidak ada di repo; kredensial Supabase tidak tersedia (login online belum terverifikasi; tamu terverifikasi).

## Sebelumnya (konteks branch, commit existing)

- `c458b31` — Juragan Indonesia v0.2: dasbor bisnis, ekonomi per jam, kota SVG, cuaca, tutorial, audio, offline, cloud save artifact.
- `385d4bc` / `9406b9c` — mesin gerak delta-time bersama untuk aktor kota + dunia tetap hidup saat refresh panel.
- `94de2ff` — cangkang living-world fullscreen + auth email opsional.
- `4055cae` — spesifikasi pengembangan living-world v3 dipersistenkan (`docs/MASTER-SPECIFICATION.md`).
