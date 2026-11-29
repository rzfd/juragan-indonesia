# CHANGELOG

Format: satu entri per milestone; ambil dari `git log --oneline`. Fase rinci di `docs/ROADMAP.md`, status di `docs/IMPLEMENTATION-STATUS.md`.

## 2026-11-30 — Fase 4: cangkang HUD/rail/minimap/panel kontekstual + bersih-bersih legacy (branch feat/living-world-v3) — commit `23c62ed`

- **Modul murni baru** (strict TS, TIDAK masuk `ts-bundle.js` legacy — dijaga `tests/hud.test.js` E1): `src/ts/hud.ts` (format id-ID `rp/rps`, `need/maxE`, salinan EKSAK `RANKS/V/RES/A`, `tempAt` rumus v2.js asli, `alertsOf` = `alerts()` legacy versi murni, `upCost/openCost/opexPerDay`, gudang), `src/ts/missions.ts` (MAIN/DAILY/ACH + `invValue/assetValue/worth` salinan EKSAK atas SaveState), `src/app/clock.ts` (jam dunia diskrit: 1 jam game/dtk @1x konvensi legacy, 2x/4x mengalikan, jeda, rollover hari, dt terpecah ≡ dt besar).
- **Cangkang v3 (`src/app/shell/`)**: `shell.ts` HUD atas (avatar/nama/Lv+XP bar/kas/energi/jam/cuaca+suhu dari nilai asli save, lonceng notifikasi badge+popover→navigasi rail, gear), rail kiri collapse 9 seksi, bar bawah Bangun/Kelola/Upgrade/Pindah/Logistik/Laporan + jeda/1x/2x/4x + audio + fullscreen; `panels.ts` panel kanan kontekstual (9 seksi rail + 8 tab bangunan ringkas/operasi/karyawan/inventaris/harga/pemasaran/perawatan/keuangan — ganti tab LOKAL, angka hidup 2 Hz, sprite dari atlas via background-position); `minimap.ts` SVG koordinat dunia (64 petak, titik milik, persegi kamera via `getVisibleBounds` event `moved`; klik → animasi kamera + seleksi); ringkasan harian collapse (hari ini + kemarin).
- **Jam dunia di ticker SATU**: kecepatan menggerakkan aktor DAN jam (jeda membekukan keduanya; hujan/awan tetap hidup — visual seperti legacy); per ganti jam `actorEnv`+`setTint` → permintaan/pencahayaan mengikuti jam sungguhan; hook uji `__W3.debug.setDay/setHour`, `clock()`, `panel()`. Ekonomi jam-nyata menyusul fase 5 (HUD jujur menampilkan nilai save, dunia bereaksi nyata).
- **KNOWN-ISSUES #4 selesai** (keputusan `Lanjutkan Hari`): tombol lompat-hari tidak kembali — hari berjalan otomatis via kecepatan waktu; teks tutorial `afk` kini merujuk mekanik yang ada; `skipDay()` tetap jalur internal + hook test.
- **KNOWN-ISSUES #5 selesai** (bersih-bersih SETELAH jalur pengganti ada): `p01()`–`p16()` + helper eksklusif + handler `A_ACT.skipday` dihapus dari `src/game.js` (925→788 baris), `routeMap`+`ROUTES` dari `src/v2.js`; `statsRow/banner/treeHTML/lbAll/weatherCard/ph` diverifikasi masih dipakai view hidup dan TETAP. `dist/index.html` berubah −143/+2 baris (629 KB) — perubahan sumber disengaja pertama; rebuild dua kali byte-identik; smoke/balance/save hijau; angka balance 15 baris **identik tabel fase 0**.
- **Uji**: `tests/hud.test.js` masuk `npm test` (25 cek: nilai legacy terverifikasi — suhu 33°C/22°C hujan, upCost 132 jt, claimable 3, worth Rp 1,68 M; jam D1–D7; penjaga arsitektur E1). `tests/world-browser.test.js` 13→27 cek PASS dua run berturut-turut (W14–W27: HUD nilai nyata, rail→fokus kamera, 8 tab konten khas, minimap klik→seleksi, 4x/jeda/1x nyata, ringkasan harian, notifikasi→rail, katalog bangun 11 tipe harga openCost, Pindah nonaktif jujur, screenshot + verifikasi piksel HUD cream vs dunia). Screenshot `build/world-v3-hud.png`.
- Pengamatan jujur baru: KNOWN-ISSUES #24–28 (placeholder Pindah/audio fase 5/7, satu kota per scene, aliasing fase hujan → API uji `rainDist`, headless rAF ±10 fps → profiling fase 8).

## 2026-11-29 — Fase 3: living world (traffic, pejalan, antrean pelanggan, kurir, cuaca hidup) (branch feat/living-world-v3)

Commit `a00e71f` (terpush).
- `src/ts/actors.ts` baru (murni, tanpa DOM/Pixi): graf jalan lane-terpisah offset persis aktor legacy (2.82/3.18/3.82/4.18) + 8 rute (lurus & belok persimpangan) + portal fade; `doorOf`/`slotPos` menempatkan pintu & antrean bisnis di tepi jalan (digeser dari fasad baris depan); langkah `stepActorSys(dt)` deterministik — RNG seeded hanya saat kejadian sehingga dt terpecah ≡ dt besar; car-follow, yield persimpangan, kurir bongkar muat.
- **Aktor non-dekoratif** (KNOWN-ISSUES #9 dipersempit): pelanggan antre→masuk→belanja→pulang mengikuti kurva permintaan katalog asli (`CURVE` × jam buka; jam 0 = 0 pelanggan), kapasitas dalam ¼ `T.cap`; `served/queue/inside/delivered` terekam & tampil di panel seleksi. Cuaca/jam menggerakkan densitas: hujan → payung + pejalan menipis + kurir lambat; malam menipiskan traffic; jam sibuk menaikkan.
- Renderer fase 3: `src/app/world/actorLayer.ts` (pool sprite, depth-sort kaki i+j sama dengan bangunan → oklusi fasad benar), `ambience.ts` (hujan ANIMASI 130 px/dtk — menggantikan placeholder statis fase 2, awan berarak, pohon berayun), `cityStage.ts` diekspos `spriteLayer/trees/overlay/setTint` (mekanisme pencahayaan gradual), `main.ts` SATU jam animasi delta-time untuk model + ambience + HUD hemat-DOM; hook uji `__W3` diperluas (`actors()`, `ops()`, `debug.setHour/advance/rainOffset`).
- `tests/actors.test.js` baru masuk `npm test` (20 cek PASS): geometri legacy, rute selalu di jalan, pintu/antrean, dt terpecah ≡ dt besar, spawn/despawn, car-follow, yield persimpangan, kurir semua target, pelanggan ≤ kapasitas katalog, aktor tak pernah menembus gedung, malam/hujan menipiskan, determinisme penuh.
- `tests/world-browser.test.js` 7→13 cek (PASS): aktor bergerak real-time, spawn/despawn portal, hujan animasi via `setHour(12)` (rumus cuaca asli hari 62), pelanggan dilayani + gudang menerima kiriman di browser nyata, panel seleksi memuat operasi; screenshot `build/world-v3-living.png` diverifikasi piksel (hujan `#9fb8d6` ada).
- Jalur legacy tak tersentuh: `dist/index.html` rebuild byte-identik (0 diff), smoke/balance/save/world tetap hijau, angka balance tidak berubah. Keterbatasan tercatat jujur di KNOWN-ISSUES #20–23 (sprite pickup/mobil belum ada, rem instant v0, portal = fade legacy, rotasi ride butuh aset multi-frame).

## 2026-11-29 — Fase 2: renderer dunia PixiJS v8 + atlas + uji paritas (branch feat/living-world-v3)

Commit `9a3a057` (terpush).

- `src/ts/world.ts` baru: model dunia murni (grid iso 8×8, okupansi, dekorasi seeded, depth-sort i+j, seleksi petak, cuaca/tint kota) — rumus disalin EKSAK dari `src/v2.js`, satu sumber untuk renderer Pixi dan test paritas.
- `tools/build_atlas.py`: 30 sprite yang sama dengan pack legacy (crop/lebar identik, tanpa upscale) → `build/atlas-v3/atlas.png` + `atlas.json` (spritesheet Pixi v8), disalin ke `dist-v3/` via `publicDir`.
- Renderer PixiJS 8.23 + pixi-viewport 7 (`src/app/world/cityStage.ts`, `camera.ts`, `svgRef.ts`, `main.ts`): stage kota dari model, kamera drag/wheel-zoom/clamp (batas legacy 0.8–2.5×), depth-sort `zIndex`, seleksi klik-petak, overlay malam/hujan, toggle **Paritas: PixiJS ↔ SVG** untuk perbandingan satu sumber; fallback jujur kalau WebGL absen.
- `tests/world.test.js` masuk rantai `npm test` (20 cek PASS): invarian model + **paritas nyata** — markup SVG kota Sukamaju dari `dist/index.html` (jsdom) dibandingkan angka-per-angka dengan model TS: 16/16 sprite posisi/lebar cocok, 15 jalan, 14 marka, tint sama.
- `tests/world-browser.test.js` (baru, chromium headless + WebGL nyata, 7 cek PASS): klik mouse memilih resto x1, zoom wheel bersih, toggle SVG paritas, screenshot diverifikasi piksel (warna rumput/jalan ADA setelah kompensasi tint malam). Skrip `npm run test:world:browser`.
- Jalur legacy tak tersentuh: build dari sumber reproduksi `dist/index.html` byte-identik; smoke/balance/save tetap hijau, angka balance tidak berubah.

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
