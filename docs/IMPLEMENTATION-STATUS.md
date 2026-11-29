# IMPLEMENTATION STATUS — feat/living-world-v3

Pembaruan terakhir: 2026-11-29 (Fase 1 selesai). Dokumen ini adalah titik resume: fase, tugas selesai/sisa/gagal, blocker, hasil build/test terbaru, dan aksi berikutnya. Update sebelum kompakasi/restart; lanjut, jangan ulangi pekerjaan yang sudah selesai.

## Ringkasan fase

| Fase | Ruang lingkup (spec) | Status |
|---|---|---|
| 0 | Audit baseline: build/test, bug, feature checklist | ✅ SELESAI (471abd0) |
| 1 | Fondasi TypeScript/Vite/fullscreen/save compatibility | ✅ SELESAI (commit ini) |
| 2 | PixiJS assets/world/camera/depth/selection | ⬜ BELUM |
| 3 | Living world (traffic, pejalan, cuaca, operasi) | ⬜ BELUM |
| 4 | HUD/navigasi/minimap/panel kontekstual | ⬜ BELUM |
| 5 | Konstruksi/ekonomi/produksi/logistik/idle | ⬜ BELUM |
| 6 | Auth/profil/cloud/migrasi | ⬜ BELUM |
| 7 | Tutorial/audio/offline/progression | ⬜ BELUM |
| 8 | Profiling/adaptive quality/mobile | ⬜ BELUM |
| 9 | Tes akhir/screenshot/balancing/dokumentasi | ⬜ BELUM |

Fase 2–9 belum selesai → penanda penyelesaian penuh (`ALL_DONE`) **belum** ditulis di file ini.

## Fase 0 — hasil audit (selesai)

Dikerjakan: verifikasi build dari sumber, verifikasi test baseline, perbaikan regresi cakupan smoke test, checklist fitur, inventaris aset, arsitektur, masalah terketahui.

- **Build dari sumber reproduksi `dist/index.html` byte-identik** dengan hasil commit. Dependensi Python dipasang di `.venv` (sistem PEP 668): `python3 -m venv .venv && .venv/bin/pip install -r requirements.txt`, lalu `.venv/bin/python tools/build_assets.py && .venv/bin/python tools/build.py`. `npm install` untuk jsdom. `package-lock.json` kini dikomit.
- **`npm test` lulus**: smoke (jalankan semua 15 view + 40 hari lewat jalur tutup-buku internal + cek SVG kota tidak direbuild, exit 0) dan balance (3 strategi × 1/7/30/90/180 hari, tanpa stok negatif/selisih kas, deterministik). Detail angka: `docs/TEST-RESULTS.md`.
- **Regresi cakupan smoke test diperbaiki** (ditemukan saat audit): loop "40 hari" lama no-op (tombol `skipday` hanya ada di markup dasbor legacy `p01` yang sudah mati), navigasi `laporan` tidak pernah berhasil (tidak ada di NAV), klik tab supply berakhir di tab Supplier sehingga tombol servis tidak pernah diuji. Test kini mengikuti UI living-world (laporan dari HUD beranda, hari via `window.__T.skipDay()`, tab supply berakhir di armada) dan kini benar-benar mensimulasikan 40 hari (Lv 24→31, Hari 22→62).
- **Checklist fitur & paritas**: `docs/FEATURE-PARITY.md` (fungsi eksisting otoritatif, semua dipertahankan).
- **Arsitektur baseline**: `docs/ARCHITECTURE.md`. **Aset**: `docs/ASSET-MANIFEST.md`. **Masalah terketahui/blocker**: `docs/KNOWN-ISSUES.md`. **Peta jalan**: `docs/ROADMAP.md`. **Auth**: `docs/AUTH-SETUP.md`.

## Fase 1 — fondasi Vite/TS + save kompatibel (selesai)

Dikerjakan (satu tugas sesuai rencana fase 1 di ROADMAP): pipeline Vite+TypeScript berdampingan build legacy, katalog game & tipe state S pindah ke modul TS, save `VER` 3 / key `juragan-indonesia-v3` tetap kompatibel — diverifikasi, bukan diklaim.

- **`src/ts/` (TypeScript strict, `npm run typecheck` PASS)**: `types.ts` (konstanta `SAVE_VERSION=3`/`SAVE_KEY_BASE` + tipe `SaveState`/`SaveStateOnDisk` + entitas Biz/Staff/Vehicle/Asset/DayLog/Settings), `data.ts` (`T`, `CURVE`, `MENU`, `REG`, `CITY` — nilai identik), `index.ts` (`validateCatalog()` invarian katalog; menangkap 1 kesalahan asumsi saat dev: kota = 19, koreksi doc).
- **Jalur legacy tetap satu file**: `npm run build` = `node tools/build_ts.mjs` (esbuild → `build/ts-bundle.js`, IIFE global `JDATA`) → `tools/build_assets.py` → `tools/build.py` menyisipkan di penanda `/*@@DATA@@*/`; `src/game.js` mengambil `const {T,CURVE,MENU,REG,CITY}=JDATA`. `dist/index.html` 656 KB mandiri, smoke/balance tetap memuatnya.
- **Jalur Vite hidup**: `vite.config.ts` (root `src/app` → output `dist-v3/`, TERPISAH dari `dist/`), entry `src/app/main.ts` memuat katalog + validasi (bundle dieksekusi di jsdom, SEHAT) — fondasi pembuktian pipeline, bukan game.
- **Fixture regresi pra-migrasi** (disnapshot dari build `471abd0` SEBELUM pindah): `tests/fixtures/save-v3.json` (Hari 62/Lv 31 hasil 40 hari via `skipDay`) + `catalog-v3.json` (T/CURVE/MENU/REG/CITY).
- **`npm test` kini 3 suite, semua hijau**: smoke `errors []` (perilaku tak berubah, Lv 24→31/Hari 22→62); balance **15 baris identik dengan tabel fase 0** (migrasi netral terhadap ekonomi, `deterministik: true`); save baru — save lama termuat byte-per-byte, katalog identik, `skipDay` lanjut, round-trip `localStorage`, save parsal dinormalkan `migrate()`.
- Konstanta pendukung (`RECIPE`, `A`, `V`, `RES`, `SEASONS`, `RANKS`, `RIVALS`, `NAMES`, `ROLES`, `ROLECOL`, `SKIN`, `HAIR`) masih di `game.js`, pindah menyusul bersama subsistemnya (fase 2+). Koreksi doc: `CITY` 19 kota (bukan 18), lihat `ARCHITECTURE.md`.

## Blocker aktif

1. `docs/design/references/master-gameplay.png` tidak ada di repo → perbandingan visual QA (spec §Performance) tidak punya referensi yang disetujui. Aset terdekat: `assets/raw/pack/references/master_visual_02.png` (atlas visual master, bukan gameplay). Didokumentasikan, lanjut bekerja.
2. Kredensial Supabase tidak tersedia di lingkungan ini → login/register online tidak bisa diverifikasi. Sesuai spec: tidak pernah memalsukan auth sukses. Mode tamu terverifikasi via smoke test; petunjuk konfigurasi di `docs/AUTH-SETUP.md`.
3. Cloud save/leaderboard pemain memakai artifact DB claude.ai yang tidak ada di lingkungan lokal → hanya bisa diuji di lingkungan publish. Simpan lokal `localStorage` tetap berfungsi.
4. (lingkungan, bukan regresi) `python3` sistem tidak punya PIL (PEP 668) → langkah python dari `npm run build` di mesin ini dijalankan via `.venv/bin/python` seperti fase 0.

## Build/test terakhir

- Build legacy: `node tools/build_ts.mjs` → `build/ts-bundle.js` 10.9 KB; `dist/index.html` **656 KB** (650 KB + bundle data TS). Pipeline v3: `npm run typecheck` PASS (strict); `npm run build:vite` → `dist-v3/` 8.6 KB JS, bundle berjalan di jsdom.
- `npm test`: PASS (smoke + balance + save), ±25 detik. Angka balance identik dengan fase 0 — lihat `docs/TEST-RESULTS.md`.
- Commit fase 1: `560fd34` "Phase 1: Vite+TS foundation, catalog to TS modules, save v3 regression suite" (terpush ke origin/feat/living-world-v3).

## Aksi berikutnya (satu tugas)

**Fase 2 — PixiJS v8 (renderer berdampingan)**: pasang `pixi.js` + `pixi-viewport`, buat renderer kota PixiJS yang membaca katalog dari `src/ts` (satu sumber dengan legacy) dan menggambar grid isometrik 8×8 + sprite dari `assets/sprites` (atlas dari `tools/build_assets.py`), tampil berdampingan dengan SVG legacy (toggle/parity, jangan ganti `dist/index.html` jalur legacy). Uji: `npm test` tetap hijau, render parity scene kota Sukamaju (bandingkan isi katalog → item kota), depth-sort `i+j`, seleksi bangunan bekerja, dan `dist-v3` build hijau.
