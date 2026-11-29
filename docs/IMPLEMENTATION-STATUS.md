# IMPLEMENTATION STATUS — feat/living-world-v3

Pembaruan terakhir: 2026-11-30 (Fase 4 selesai). Dokumen ini adalah titik resume: fase, tugas selesai/sisa/gagal, blocker, hasil build/test terbaru, dan aksi berikutnya. Update sebelum kompakasi/restart; lanjut, jangan ulangi pekerjaan yang sudah selesai.

## Ringkasan fase

| Fase | Ruang lingkup (spec) | Status |
|---|---|---|
| 0 | Audit baseline: build/test, bug, feature checklist | ✅ SELESAI (471abd0) |
| 1 | Fondasi TypeScript/Vite/fullscreen/save compatibility | ✅ SELESAI (560fd34) |
| 2 | PixiJS assets/world/camera/depth/selection | ✅ SELESAI (9a3a057) |
| 3 | Living world (traffic, pejalan, cuaca, operasi) | ✅ SELESAI (a00e71f) |
| 4 | HUD/navigasi/minimap/panel kontekstual | ✅ SELESAI (23c62ed) |
| 5 | Konstruksi/ekonomi/produksi/logistik/idle | ⬜ BELUM |
| 6 | Auth/profil/cloud/migrasi | ⬜ BELUM |
| 7 | Tutorial/audio/offline/progression | ⬜ BELUM |
| 8 | Profiling/adaptive quality/mobile | ⬜ BELUM |
| 9 | Tes akhir/screenshot/balancing/dokumentasi | ⬜ BELUM |

Fase 5–9 belum selesai → penanda penyelesaian penuh (`ALL_DONE`) **belum** ditulis di file ini.

## Fase 0 — hasil audit (selesai)

Dikerjakan: verifikasi build dari sumber, verifikasi test baseline, perbaikan regresi cakupan smoke test, checklist fitur, inventaris aset, arsitektur, masalah terketahui.

- **Build dari sumber reproduksi `dist/index.html` byte-identik** dengan hasil commit. Dependensi Python dipasang di `.venv` (sistem PEP 668): `python3 -m venv .venv && .venv/bin/pip install -r requirements.txt`, lalu `.venv/bin/python tools/build_assets.py && .venv/bin/python tools/build.py`. `npm install` untuk jsdom. `package-lock.json` kini dikomit.
- **`npm test` lulus**: smoke (jalankan semua 15 view + 40 hari lewat jalur tutup-buku internal + cek SVG kota tidak direbuilt, exit 0) dan balance (3 strategi × 1/7/30/90/180 hari, tanpa stok negatif/selisih kas, deterministik). Detail angka: `docs/TEST-RESULTS.md`.
- **Regresi cakupan smoke test diperbaiki** (ditemukan saat audit): loop "40 hari" lama no-op, navigasi `laporan` tidak pernah berhasil, klik tab supply berakhir di tab Supplier sehingga tombol servis tidak pernah diuji. Test kini mengikuti UI living-world.
- **Checklist fitur & paritas**: `docs/FEATURE-PARITY.md`. **Arsitektur baseline**: `docs/ARCHITECTURE.md`. **Aset**: `docs/ASSET-MANIFEST.md`. **Masalah terketahui/blocker**: `docs/KNOWN-ISSUES.md`. **Peta jalan**: `docs/ROADMAP.md`. **Auth**: `docs/AUTH-SETUP.md`.

## Fase 1 — fondasi Vite/TS + save kompatibel (selesai)

Dikerjakan: pipeline Vite+TypeScript berdampingan build legacy, katalog game & tipe state S pindah ke modul TS, save `VER` 3 / key `juragan-indonesia-v3` tetap kompatibel — diverifikasi, bukan diklaim.

- **`src/ts/` (TypeScript strict, `npm run typecheck` PASS)**: `types.ts`, `data.ts` (`T`, `CURVE`, `MENU`, `REG`, `CITY` — nilai identik), `index.ts` (`validateCatalog()`).
- **Jalur legacy tetap satu file**: `tools/build_ts.mjs` (esbuild → IIFE `JDATA`) → `tools/build.py` menyisipkan di `/*@@DATA@@*/`.
- **Jalur Vite hidup**: `vite.config.ts` (root `src/app` → `dist-v3/`, TERPISAH dari `dist/`).
- **Fixture regresi pra-migrasi**: `tests/fixtures/save-v3.json` + `catalog-v3.json`. `npm test` hijau; save lama termuat byte-per-byte; angka balance identik.

## Fase 2 — renderer dunia PixiJS v8 berdampingan (selesai)

Commit `9a3a057` (terpush). Dikerjakan: renderer kota PixiJS dari model dunia murni `src/ts/world.ts` (satu sumber dengan legacy), atlas dari sprite eksisting (`tools/build_atlas.py`), kamera pixi-viewport, depth-sort i+j, seleksi bangunan, toggle paritas SVG. Diverifikasi tiga lapis: model murni (node), paritas markup legacy (jsdom), WebGL nyata (Playwright). `tests/world.test.js` 20 cek + `tests/world-browser.test.js` 7 cek PASS. Jalur legacy byte-identik saat itu.

## Fase 3 — living world (selesai)

Commit `a00e71f` (terpush). Dikerjakan: sistem aktor terpisah `src/ts/actors.ts` (graf jalan lane-terpisah offset legacy, 8 rute, portal fade, car-follow, yield persimpangan, kurir bongkar muat) + renderer `actorLayer.ts`/`ambience.ts` — pelanggan antre-masuk-belanja mengikuti kurva permintaan katalog asli, kurir tercatat per target, cuaca/jam menggerakkan densitas, hujan ANIMASI, awan berarak, pohon berayun; semuanya dari SATU jam animasi delta-time. Aktor non-dekoratif (KNOWN-ISSUES #9 dipersempit untuk jalur v3). `tests/actors.test.js` 20 cek + browser 13 cek PASS. Jalur legacy tetap byte-identik saat itu.

## Fase 4 — HUD/navigasi/minimap/panel kontekstual (selesai)

Commit `23c62ed` (terpush). Dikerjakan (satu tugas sesuai rencana fase 4 di ROADMAP): cangkang UI resmi palet v3 di atas dunia hidup — HUD atas (avatar/nama/Lv+XP/kas/energi/jam/cuaca/suhu/notifikasi/pengaturan), rail kiri collapse (9 seksi), bar bawah (Bangun/Kelola/Upgrade/Pindah/Logistik/Laporan + jeda/1x/2x/4x/audio/fullscreen), minimap klik-able (bounds kamera + bangunan milik), panel kanan kontekstual (9 seksi rail + 8 tab bangunan), ringkasan pendapatan harian collapse, jam dunia sungguhan (kadens legacy 1 jam/dtk @1x) — LALU bersih-bersih legacy (dasbor mati `p01`–`p16` −137 baris + handler `skipday` + `routeMap` v2.js) SETELAH jalur pengganti ada di HUD v3.

- **Modul murni baru (strict TS, tidak masuk ts-bundle legacy — dijaga test E1)**: `src/ts/hud.ts` (format id-ID `rp/rps`, `need/maxE`, `RANKS/V/RES/A` salinan EKSAK, `tempAt` rumus v2.js asli, `alertsOf` versi murni `alerts()` game.js, ringkasan harian, rumus bisnis `upCost/openCost/opexPerDay/gudang`), `src/ts/missions.ts` (MAIN/DAILY/ACH + `worth()` salinan EKSAK atas SaveState — `claimableOf` fixture = 3, konsisten game), `src/app/clock.ts` (jam diskrit per jam; dt terpecah ≡ dt besar; rollover hari; jeda).
- **Cangkang DOM (`src/app/shell/`)**: `shell.ts` (HUD atas dengan nilai asli save — `Juragan Muda Group · Lv 31 · Rp 658.351.013 · 120/120 · 33°C`; lonceng badge 4 peringatan; popover notifikasi→navigasi rail; gear pengaturan), `panels.ts` (panel kanan: seksi bisnis 6 baris→fokus kamera+seleksi, produksi/logistik armada+gudang+`live-deliv` hidup, sdm 12 karyawan + stamina, keuangan kas/utang/worth+7 hari, riset, misi progres asli, event berita+ekonomi, katalog bangun `openCost`; 8 tab bangunan ringkas/operasi/karyawan/inventaris/harga/pemasaran/perawatan/keuangan — konten dari state+katalog+aktor, ganti tab LOKAL tanpa rebuild dunia), `minimap.ts` (SVG koordinat dunia 900×640: 64 petak, titik milik pemain, persegi kamera dari `viewport.getVisibleBounds()` via event `moved`; klik → animasi kamera + seleksi). Sprite dipotong dari atlas via background-position (tanpa canvas).
- **Jam dunia di ticker SATU**: `dt × kecepatan` menggerakkan aktor DAN jam (jeda = keduanya diam; hujan/awan tetap beranimasi dt mentah seperti legacy visual); per ganti jam → `actorEnv` + `stage.setTint` (permintaan & pencahayaan mengikuti jam sungguhan); hook uji `setDay`/`setHour`. Ekonomi jam-nyata (kas berjalan) = fase 5; HUD v3 jujur menampilkan nilai save.
- **Keputusan nasib `Lanjutkan Hari` (KNOWN-ISSUES #4 → selesai)**: tombol lompat-hari tidak kembali (markup terakhirnya di dasbor mati); hari maju otomatis via kecepatan waktu; teks tutorial `afk` kini merujuk mekanik yang ada. `skipDay()` tetap jalur internal + hook test `__T`.
- **Bersih-bersih legacy (KNOWN-ISSUES #5 → selesai)**: `p01`–`p16` + helper eksklusif (`clockCtl/bigPerson/ICAT/openBtn/bizTrend/trend/ICO_*`) + `A_ACT.skipday` dihapus dari `src/game.js` (925→788 baris); `routeMap`+`ROUTES` dihapus dari `src/v2.js` (261→258); hint chart "Lanjutkan hari dulu" diubah. `statsRow/banner/treeHTML/lbAll/weatherCard/ph` TETAP (dipakai view hidup — diverifikasi per-simbol sebelum hapus). **`dist/index.html` kini berubah (−143/+2 baris, 629 KB) — perubahan sumber disengaja pertama sejak fase 0; build tetap reproduksibel (MD5 identik dua rebuild) & smoke/balance/save hijau dengan angka balance identik tabel fase 0.**
- **Uji**: `tests/hud.test.js` baru masuk `npm test` (25 cek PASS: format/rumus terhadap nilai legacy terverifikasi — suhu 33°C→22°C hujan, upCost 132 jt, claimable 3, worth 1,68 M; jam dunia D1–D7; penjaga arsitektur E1). `tests/world-browser.test.js` 13→**27 cek PASS** (W14–W27: HUD nilai nyata, rail→fokus kamera, 8 tab, minimap klik, 4x/jeda/1x, ringkasan harian, notifikasi→rail, katalog bangun 11 tipe, Pindah nonaktif jujur, screenshot piksel HUD cream vs dunia) — dua run berturut-turut lulus penuh. Screenshot `build/world-v3-hud.png` 1280×720.
- Pengamatan jujur baru di KNOWN-ISSUES #24–28 (Pindah/audio placeholder fase 5/7, satu kota per scene, aliasing fase hujan → `rainDist`, headless rAF ±10 fps → fase 8).

## Blocker aktif

1. `docs/design/references/master-gameplay.png` tidak ada di repo → perbandingan visual QA (spec §Performance) tidak punya referensi yang disetujui. Aset terdekat: `assets/raw/pack/references/master_visual_02.png`. Didokumentasikan, lanjut bekerja.
2. Kredensial Supabase tidak tersedia di lingkungan ini → login/register online tidak bisa diverifikasi. Sesuai spec: tidak pernah memalsukan auth sukses. Mode tamu terverifikasi via smoke test; petunjuk konfigurasi di `docs/AUTH-SETUP.md`.
3. Cloud save/leaderboard pemain memakai artifact DB claude.ai yang tidak ada di lingkungan lokal → hanya bisa diuji di lingkungan publish. Simpan lokal `localStorage` tetap berfungsi.
4. (lingkungan, bukan regresi) `python3` sistem tidak punya PIL (PEP 668) → langkah python dari `npm run build`/`build:vite`/`dev` di mesin ini dijalankan via `.venv/bin/python` seperti fase 0.
5. (pengamatan, fase 2) `dist-v3` harus disajikan lewat http (`npm run dev` / server statis) — fetch `atlas.json` gagal dari `file://`. Tidak memengaruhi jalur legacy.

## Build/test terakhir

- Build legacy: `dist/index.html` **629 KB, berubah −143/+2 baris (perubahan sumber disengaja fase 4: hapus kode mati + teks tutorial); rebuild dua kali byte-identik (MD5 `e91c2394bd1e31a4…`)**. `src/game.js` 788 baris (dari 925), `src/v2.js` 258 (dari 261).
- Pipeline v3: `npm run typecheck` PASS (strict); atlas 1024×1174/30 frame (tidak berubah); `vite build` → `dist-v3/` hijau.
- `npm test` (smoke + balance + save + world + actors + **hud**): PASS semua; `node tests/hud.test.js` 25/25; **angka balance 15 baris identik dengan tabel fase 0/1/3** (lihat `docs/TEST-RESULTS.md`).
- `node tests/world-browser.test.js`: PASS **27/27** di chromium headless nyata (7 fase 2 + 6 fase 3 + 14 fase 4), dua run berturut-turut.
- Commit fase 4: `23c62ed` (terpush).

## Aksi berikutnya (satu tugas)

**Fase 5 — konstruksi/ekonomi/produksi/logistik/idle di atas arsitektur baru**: mode bangun v3 penuh (ghost preview, grid hanya saat mode, valid hijau/merah petak+dana, konfirmasi, animasi konstruksi, biaya atomik + save, pembatalan gratis — fondasi `tileOk/freeTile/TILE_ORDER` sudah ada di `src/ts/world.ts`, katalog + `openCost` sudah tampil di panel Bangun), aktifkan tombol Upgrade/Kelola/Pindah sungguhan, ekonomi fixed-step per jam terhubung ke jam dunia fase 4 (`simHour` legacy → modul TS), logistik nyata (kurir dunia fase 3 ↔ stok/gudang), idle/offline report, paritas penuh + FEATURE-PARITY tanpa ⬜, smoke test menutupi mode kota v3. Sebelum mulai: baca `docs/FEATURE-PARITY.md` dan putuskan urutan subsistem (konstruksi dulu — tombol Pindah/ghost menunggu itu).
