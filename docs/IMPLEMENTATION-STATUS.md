# IMPLEMENTATION STATUS — feat/living-world-v3

Pembaruan terakhir: 2026-11-29 (Fase 3 selesai). Dokumen ini adalah titik resume: fase, tugas selesai/sisa/gagal, blocker, hasil build/test terbaru, dan aksi berikutnya. Update sebelum kompakasi/restart; lanjut, jangan ulangi pekerjaan yang sudah selesai.

## Ringkasan fase

| Fase | Ruang lingkup (spec) | Status |
|---|---|---|
| 0 | Audit baseline: build/test, bug, feature checklist | ✅ SELESAI (471abd0) |
| 1 | Fondasi TypeScript/Vite/fullscreen/save compatibility | ✅ SELESAI (560fd34) |
| 2 | PixiJS assets/world/camera/depth/selection | ✅ SELESAI (9a3a057) |
| 3 | Living world (traffic, pejalan, cuaca, operasi) | ✅ SELESAI (lihat git log terbaru) |
| 4 | HUD/navigasi/minimap/panel kontekstual | ⬜ BELUM |
| 5 | Konstruksi/ekonomi/produksi/logistik/idle | ⬜ BELUM |
| 6 | Auth/profil/cloud/migrasi | ⬜ BELUM |
| 7 | Tutorial/audio/offline/progression | ⬜ BELUM |
| 8 | Profiling/adaptive quality/mobile | ⬜ BELUM |
| 9 | Tes akhir/screenshot/balancing/dokumentasi | ⬜ BELUM |

Fase 4–9 belum selesai → penanda penyelesaian penuh (`ALL_DONE`) **belum** ditulis di file ini.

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
- **`npm test` hijau**: smoke `errors []`; balance **15 baris identik dengan tabel fase 0** (migrasi netral terhadap ekonomi, `deterministik: true`); save lama termuat byte-per-byte, katalog identik, `skipDay` lanjut, round-trip `localStorage`, save parsal dinormalkan `migrate()`.
- Konstanta pendukung (`RECIPE`, `A`, `V`, `RES`, `SEASONS`, `RANKS`, `RIVALS`, `NAMES`, `ROLES`, `ROLECOL`, `SKIN`, `HAIR`) masih di `game.js`, pindah menyusul bersama subsistemnya. Koreksi doc: `CITY` 19 kota (bukan 18), lihat `ARCHITECTURE.md`.

## Fase 2 — renderer dunia PixiJS v8 berdampingan (selesai)

Commit `9a3a057` (terpush). Dikerjakan (satu tugas sesuai rencana fase 2 di ROADMAP): renderer kota PixiJS yang membaca model dunia murni dari `src/ts` (satu sumber dengan legacy), atlas dari sprite eksisting, kamera pixi-viewport, depth-sort i+j, seleksi bangunan — tampil berdampingan dengan SVG legacy yang tetap hidup. Diverifikasi di tiga lapis: model murni (node), paritas markup legacy (jsdom), dan browser nyata WebGL (Playwright/chromium).

- **`src/ts/world.ts` (murni, tanpa DOM/Pixi)**: grid isometrik 8×8 (`GRID/TW/TH/OX/OY`, `isRoad`, `tpos`, invers `tileFromPoint`), okupansi/tileOk/freeTile, dekorasi seeded (`hsh`), `SPRW`/`BIMG`, cuaca `weatherOf`/`raining` + tint `cityLight`, `buildCityScene()` → `CitySceneModel` (64 petak + daftar sprite gabungan TERURUT z naik = depth-sort i+j dengan offset entitas +.5/pohon +.2/lampu +.1), `pickAt()` seleksi. Rumus disalin EKSAK dari `src/v2.js` — paritas diuji, bukan diasumsikan.
- **Atlas**: `tools/build_atlas.py` (PIL, `.venv`) mem-pack 30 sprite yang SAMA dengan `tools/build_assets.py` (crop bbox + lebar maks identik — tanpa upscale) → `build/atlas-v3/atlas.png` (1024×1174) + `atlas.json` format spritesheet Pixi v8. Disalin Vite via `publicDir` → `dist-v3/`.
- **Renderer PixiJS v8** (`src/app/world/cityStage.ts`): langit gradien + gundukan + tebing, 64 petak Graphics, marka jalan dash 9/7, sprite dari atlas (jangkar bawah-tengah, flip via scale.x, `zIndex=z×1000`, `sortableChildren`), overlay tint malam + hujan (hujan masih statis — fase 3 animasi), outline seleksi `#f08c00`. **Kamera** (`camera.ts`): pixi-viewport drag + wheel zoom ke pointer + clamp dunia/zoom (batas legacy 0.8–2.5×). **Seleksi**: klik → `clicked` viewport → `tileFromPoint` → `pickAt` (semantik petak, sama seperti `tileFromEvent` legacy).
- **App v3** (`src/app/main.ts` + `index.html`): scene Kota Sukamaju dari save fixture (hari 62 jam 0 — malam), HUD kecil (kota, jumlah, cuaca, fps hemat-DOM 2×/detik), panel seleksi, toggle **Paritas: PixiJS ↔ SVG referensi** (`svgRef.ts` menggambar model yang sama sebagai markup SVG, sprite dipotong dari atlas via clipPath). Kalau WebGL tidak ada → fallback jujur ke mode SVG + pesan error.
- **`tests/world.test.js` (masuk `npm test`, 20 cek PASS)**: (A) invarian model dari fixture — 4 entitas (resto x1, kopi x2, gudang x23, kos x24) tile/flip/lebar/posisi/z benar, 15 petak jalan silang, tileOk/freeTile, round-trip `tileFromPoint` 64 petak, depth-sort naik, dekorasi seeded = rumus legacy, tint malam .36/#253653; (B) **paritas nyata vs legacy**: `dist/index.html` di-boot jsdom, markup SVG kota beranda Sukamaju dibandingkan angka-per-angka dengan model TS — 16/16 sprite posisi jangkar & lebar cocok, bisnis terbungkus `data-a=worldbiz data-v` sama, 64 polygon petak + 15 jalan sama, 14 marka dash 9 7, tint fill sama.
- **`tests/world-browser.test.js` (7 cek PASS, chromium headless nyata + WebGL)**: canvas hidup, HUD Sukamaju 4 bangunan/12 dekor, konteks WebGL aktif, **klik mouse nyata di petak x1 memilih resto x1** (via transformasi kamera `__W3.toScreen`), wheel zoom tanpa error JS, toggle paritas SVG menggambar 64 petak + 16 sprite, tanpa error konsol. Skrip: `npm run test:world:browser` (perlu dist-v3 + browser Playwright; tidak masuk rantai `npm test` — formalisasi di fase 8). Screenshot `build/world-v3-sukamaju.png` diverifikasi piksel: warna rumput/jalan/marka ADA tepat setelah dikompensasi tint malam (rumput #bcd2a2+.36 tint → rgb 134,154,134; 25.702 warna berbeda — bukan halaman kosong).
- **Jalur legacy terbukti tak tersentuh**: `src/game.js`/`src/v2.js`/`src/ts/index.ts`/`src/ts/data.ts` nol diff; build legacy dari sumber reproduksi `dist/index.html` **byte-identik** (0 file berubah di `dist/`) pasca fase 2. `src/ts/types.ts` hanya dapat komentar tipe `Asset.tile` (type-only, terhapus saat build).
- Dependensi baru: `pixi.js` 8.23.0, `pixi-viewport` 7.0.3 (runtime), `playwright` 1.65.1 (devDep; browser chromium sudah ada di cache mesin).

## Fase 3 — living world (selesai)

Dikerjakan (satu tugas sesuai rencana fase 3 di ROADMAP): sistem aktor terpisah di atas `src/ts/world.ts` + renderer Pixi — traffic dengan graf jalan & lane terpisah, pejalan/pelanggan antre-masuk-keluar digerakkan kurva permintaan katalog asli, kurir bongkar muat (logistik mulai terhubung), cuaca/jam menggerakkan densitas, hujan ANIMASI menggantikan placeholder statis, awan berarak, pohon berayun — semuanya dari SATU jam animasi delta-time. Sumber kebenaran tetap `CitySceneModel`; aktor SVG legacy tetap hidup berdampingan (tetap dekoratif sampai paritas — lihat KNOWN-ISSUES #9 yang dipersempit).

- **`src/ts/actors.ts` (murni, tanpa DOM/Pixi, strict TS)**: graf jalan dari silang legacy (15 petak) — 4 lane offset persis aktor legacy (2.82/3.18/3.82/4.18), 8 rute (4 lurus + 4 belok lewat persimpangan, sudut dipotong diagonal), portal spawn/despawn ±0,9 petak dengan fade 8% ala legacy; trotoar 2.64/3.36/3.64/4.36. Kecepatan = durasi rute legacy (truck 24 dtk/8,8 petak dst). `doorOf()` menempatkan pintu/antrean bisnis di tepi jalan digeser 2 petak dari fasad baris depan (pemain tetap melihat pelanggan; "masuk" = melangkah ke belakang fasad); `slotPos()` antrean spacing 0,3 petak menjauhi arah datang. `stepActorSys(dt, env)` deterministik: RNG seeded HANYA saat kejadian (spawn/belanja/despawn) → langkah dt terpecah identik dengan dt besar (diuji B3, epsilon FP). Car-follow per lane (gap ≥ 16 px), yield persimpangan (H menunggu V, semua menunggu kendaraan belok; kendaraan di dalam kotak tak pernah berhenti → bebas kebuntu), kurir berhenti bongkar muat 3 dtk di depan target.
- **Non-dekoratif (jawaban KNOWN-ISSUES #9 untuk jalur v3)**: pelanggan spawn dari `CURVE[T[b.type].cat][jam]` × jam buka `T.hours` (jam 0 = 0 pelanggan, jujur); kapasitas dalam = ¼ `T.cap` katalog (resto 14→4, kopi 10→3); `served/queue/inside` per bisnis + `delivered` per target (gudang+bisnis) terekam di `sys.ops` dan tampil di panel seleksi + hook uji.
- **Cuaca/jam menggerakkan dunia**: hujan (rumus `raining` asli — hari 62 window 10–13) → pejalan menukar sprite `payung` (orang berpayung, aset pack aktor — siluet diverifikasi programatik) & menipis ×0,35; kurir ×1,35 lambat; malam traffic ×0,35 & pejalan ×0,3; jam sibuk (7–9/17–19) ×1,6.
- **Renderer (`src/app/world/actorLayer.ts`, `ambience.ts`, `cityStage.ts` diedit)**: sprite aktor di-pool per id, `zIndex` = kaki i+j SKALA SAMA dengan bangunan → aktor tenggelam di belakang fasad baris depan & muncul benar di depannya (perbaikan atas legacy yang selalu menggambar aktor paling atas). Hujan animasi: pola garis 18° digeser 130 px/dtk wrap mulus (menggantikan placeholder statis fase 2 — KNOWN-ISSUES #16 selesai); awan 3 elips berarak + wrap; pohon berayun ±0,025 rad. Tint kini redrawable `stage.setTint()` (mekanisme fajar→malam gradual; jam digeser via hook uji, jam game sungguhan menyusul fase 5).
- **`tests/actors.test.js` (masuk `npm test`, 20 cek PASS)**: (A) lane/trotoar = offset legacy, 8 rute selalu di petak jalan (sampling 200/rute), belok benar lane/arah, portal di luar grid, pintu fixture (x1/x2 S−, x23 S+, kos bukan target), antrean spacing; (B) pra-isi kota hidup, gerak, dt terpecah ≡ dt besar, spawn/despawn 120 dtk, car-follow gap ≥ 15,5, yield persimpangan (truk menunggu angkot lalu lanjut), kurir sampai SEMUA target, pelanggan served 18/19 per bisnis ≤ kapasitas, SEMUA aktor hanya di jalan/trotoar (tidak menembus gedung), malam 0 pelanggan + spawn < ½ siang, hujan menyalakan payung + menipiskan pejalan, determinisme penuh dua dunia seed sama.
- **`tests/world-browser.test.js` diperluas (13 cek PASS, chromium nyata)**: W8 aktor bergerak real-time (8/8 bergerak 600 ms), W9 spawn/despawn portal (7 hilang, 5 baru setelah `advance(45)`), W10 hujan ANIMASI via `setHour(12)` — jalur rumus cuaca asli, offset pola bergerak, W11 pelanggan dilayani 6 + gudang menerima kiriman (non-dekoratif di browser), W12 panel seleksi menampilkan "Pelanggan dilayani 6 · antre 2 · di dalam 1", W13 screenshot dunia hidup + tetap 0 error. Screenshot `build/world-v3-living.png` diverifikasi piksel: 2.911 warna sampel, piksel hujan `#9fb8d6` ada, area kota kaya.
- **Jalur legacy terbukti tak tersentuh**: `src/game.js`/`src/v2.js`/`src/ts/world.ts`/`src/ts/index.ts`/`src/ts/data.ts` nol diff; rebuild legacy dari sumber reproduksi `dist/index.html` **byte-identik** (0 file berubah di `dist/`). `src/ts/actors.ts` TIDAK diimpor `ts-bundle.js` legacy (diimpor Vite/test terpisah).

## Blocker aktif

1. `docs/design/references/master-gameplay.png` tidak ada di repo → perbandingan visual QA (spec §Performance) tidak punya referensi yang disetujui. Aset terdekat: `assets/raw/pack/references/master_visual_02.png` (atlas visual master, bukan gameplay). Didokumentasikan, lanjut bekerja.
2. Kredensial Supabase tidak tersedia di lingkungan ini → login/register online tidak bisa diverifikasi. Sesuai spec: tidak pernah memalsukan auth sukses. Mode tamu terverifikasi via smoke test; petunjuk konfigurasi di `docs/AUTH-SETUP.md`.
3. Cloud save/leaderboard pemain memakai artifact DB claude.ai yang tidak ada di lingkungan lokal → hanya bisa diuji di lingkungan publish. Simpan lokal `localStorage` tetap berfungsi.
4. (lingkungan, bukan regresi) `python3` sistem tidak punya PIL (PEP 668) → langkah python dari `npm run build`/`build:vite`/`dev` di mesin ini dijalankan via `.venv/bin/python` seperti fase 0.
5. (pengamatan, fase 2) `dist-v3` harus disajikan lewat http (`npm run dev` / server statis) — fetch `atlas.json` gagal dari `file://`. Tidak memengaruhi jalur legacy.

## Build/test terakhir

- Build legacy: `dist/index.html` **656 KB byte-identik dengan commit sebelumnya** (di-rebuild & di-diff pasca fase 3; jalur legacy tak berubah).
- Pipeline v3: `npm run typecheck` PASS (strict); `.venv/bin/python tools/build_atlas.py` → atlas 1024×1174, 30 frame (tidak berubah — `payung` sudah ada dari fase 2); `vite build` → `dist-v3/` hijau (2,3 MB, termasuk atlas 1,5 MB + chunk Pixi).
- `npm test` (smoke + balance + save + world + **actors**): PASS semua, ±35 detik; `node tests/actors.test.js` 20/20. `node tests/world-browser.test.js`: PASS 13/13 di chromium headless (7 cek fase 2 + 6 cek fase 3).
- Angka balance identik dengan fase 0/1 — lihat `docs/TEST-RESULTS.md`.
- Commit fase 3: "Phase 3: living world actors, queues, couriers, animated weather" (terpush ke origin/feat/living-world-v3).

## Aksi berikutnya (satu tugas)

**Fase 4 — HUD/navigasi/minimap/panel kontekstual**: HUD resmi palet v3 (avatar/nama/level/XP/kas/energi/jam/cuaca/suhu/notifikasi — sudah ada sebagian di HUD kecil), rail kiri collapse (world/bisnis/produksi/logistik/SDM/keuangan/riset/misi/event), bar bawah build/upgrade/manage/move/logistics/reports + pause/1x/2x/4x/audio/fullscreen, minimap yang bisa diklik (bounds kamera + bangunan milik), panel kanan kontekstual (overview/operations/karyawan/inventaris/harga/pemasaran/perawatan/keuangan), ringkasan pendapatan harian collapse. Keputusan nasib tombol `Lanjutkan Hari` (KNOWN-ISSUES #4) dan bersih-bersih dasbor legacy mati `p01`–`p16` (KNOWN-ISSUES #5) — hanya SETELAH HUD v3 punya jalur pengganti. Uji: `npm test` tetap hijau (smoke mengikuti UI baru), browser test diperluas (navigasi HUD + minimap).
