# IMPLEMENTATION STATUS — feat/living-world-v3

Pembaruan terakhir: 2026-11-30 (Fase 5 subsistem 2 — aksi bangunan nyata (Upgrade/Kelola) — selesai; fase 5 berlanjut). Dokumen ini adalah titik resume: fase, tugas selesai/sisa/gagal, blocker, hasil build/test terbaru, dan aksi berikutnya. Update sebelum kompakasi/restart; lanjut, jangan ulangi pekerjaan yang sudah selesai.

## Ringkasan fase

| Fase | Ruang lingkup (spec) | Status |
|---|---|---|
| 0 | Audit baseline: build/test, bug, feature checklist | ✅ SELESAI (471abd0) |
| 1 | Fondasi TypeScript/Vite/fullscreen/save compatibility | ✅ SELESAI (560fd34) |
| 2 | PixiJS assets/world/camera/depth/selection | ✅ SELESAI (9a3a057) |
| 3 | Living world (traffic, pejalan, cuaca, operasi) | ✅ SELESAI (a00e71f) |
| 4 | HUD/navigasi/minimap/panel kontekstual | ✅ SELESAI (23c62ed) |
| 5 | Konstruksi/ekonomi/produksi/logistik/idle | 🔶 BERJALAN — subsistem 1 (konstruksi) + subsistem 2 (aksi bangunan Upgrade/Kelola) selesai; sisa: Pindah/Rotasi/Jual, ekonomi fixed-step per jam, logistik nyata, idle/offline, paritas penuh |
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

## Fase 5 — subsistem 1: konstruksi (selesai; fase berlanjut)

Dikerjakan (satu tugas sesuai rencana "konstruksi dulu — tombol Pindah/ghost menunggu itu"): **mode bangun v3 penuh di atas dunia Pixi hidup** — ghost preview, grid hanya saat mode, valid hijau/merah petak+dana+energi+wilayah, konfirmasi sebelum charge, animasi konstruksi, biaya atomik + save, pembatalan gratis. Fondasi `tileOk/freeTile/TILE_ORDER` (fase 2) dipakai apa adanya; katalog `openCost` (fase 4) kini klik-able.

- **Modul murni `src/ts/build.ts`** (tidak masuk ts-bundle legacy — dijaga `tests/build.test.js` E1): salinan EKSAK `BUILDABLE` (v2.js 169), `canAfford` (v2.js 187), `placeReason` berlapis (luar→jalan→terisi→wilayah→dana→energi; urutan `kconfirm` game.js 716), `buildBiz` = kconfirm versi murni — pay+useE(20)+capex ATOMIK lalu `addBiz` bentuk persis (game.js 110: rep 72, menu bawaan, `inv=openCost`, no per tipe per kota, resto target=stock=90) lalu `news` unshift cap 40 (game.js 240). Validasi gagal = state tak tersentuh (dibuktikan banding JSON penuh).
- **Renderer**: `src/app/world/buildLayer.ts` grid bantu hanya-saat-mode + highlight hijau `#4caf50`/merah `#e0393e` (warna legacy) + ghost alpha .6 mengikuti hover; `cityStage.placeEntity/stepSpawn` menyisip sprite ter-sort TANPA rebuild scene (dekorasi petak dibuang — padanan redraw legacy) + animasi konstruksi tumbuh+fade 0,45 s dari SATU ticker; `world.ts` dekorasi kini membawa petak asal + helper `entitySprite`.
- **Mesin status `src/app/buildMode.ts`** (padanan `vKota`/`kconfirm`): Bangun → mode; pilih/toggle tipe; klik petak → konfirmasi (klik petak lain memindahkan target); **batal gratis** (Batal/Esc/toggle/rail lain); setelah sukses mode tetap aktif (warisan kconfirm). Panel `bangun` (panels.ts) interaktif: 11 baris urutan BUILDABLE + tanda dana kurang + kartu konfirmasi Biaya/Energi/Kas-setelah.
- **Persistensi `src/app/persist.ts`**: dunia v3 memuat **save pemain VER 3** bila ada (nilai HUD jadi save pemain sungguhan), else fixture demo; tulis balik HANYA untuk save pemain (salinan `save()` game.js 241: stempel `saved`/`localAt`/`lastTs`) — **demo fixture tidak pernah menimpa save pemain**; save versi lama tidak dimuat/ditulis (migrasi = fase 6, KNOWN-ISSUES #31).
- **Uji**: `tests/build.test.js` baru masuk `npm test` (15 cek PASS — charge 33 jt exact atas fixture, bentuk addBiz, atomik saat gagal, penjaga arsitektur E1). `tests/world-browser.test.js` 27→**37 cek PASS dua run berturut-turut** (W28–W37: mode+grid, ghost hover hijau/merah, konfirmasi `Rp 33,0 jt`/kas setelah `Rp 625.351.013`, batal gratis, charge atomik HUD langsung, entitas (0,0) tanpa rebuild + TERPILIH + minimap 5 titik + animasi berjalan→selesai, screenshot `build/world-v3-build.png`, save fixture-tak-menulis vs save pemain termuat+terbarui di localStorage). Catatan pengujian: blok fase 5 me-reset kamera dulu (`#reset`) — suite fase 4 meninggalkan zoom di clamp sehingga petak uji bisa jatuh di luar layar.
- Jalur legacy tak tersentuh: `dist/index.html` rebuild **byte-identik** (MD5 `e91c2394bd1e31a4…` = fase 4).
- Pengamatan jujur baru: KNOWN-ISSUES #24 diperbarui (Pindah masih jujur nonaktif — subsistem berikutnya), #29–31 (stempel save pakai jam state sampai ekonomi jam-nyata; animasi konstruksi v0 tumbuh+fade; save versi lama tidak dimuat jalur v3).

## Fase 5 — subsistem 2: aksi bangunan nyata (selesai; fase berlanjut)

Dikerjakan (satu tugas, langkah (1) urutan subsistem 2): **tombol aksi bangunan NYATA di panel kontekstual** — Upgrade bisnis/aset, promosi, jeda produksi pabrik, resep, target stok, beli otomatis, beli porsi supplier. Tombol bawah Upgrade/Kelola kini mendarat di tombol aksi itu (tab Ringkas/Operasi); semua biaya/guard/urutan-validasi = salinan EKSAK legacy, bukan rumus baru.

- **Modul murni `src/ts/manage.ts`** (tidak masuk ts-bundle legacy — dijaga `tests/manage.test.js` E1): `upgradeBiz` = `upbiz` (game.js 663: guard maks→energi→dana, urutan useE-sebelum-pay; pay+useE(10)+capex+inv+lvl ATOMIK; resto target=round(90·lvl^.85/10)·10; TANPA news — legacy hanya toast), `upgradeAsset` = `upasset` (game.js 695: A.cost×.6×lvl; tombol legacy hanya kos/gudang nonaktif Lv 5 → tipe lain ditolak jujur 'tipe'), `promoBiz` = `promo` (game.js 667: 1 jt×lvl + 10 energi tercatat PENGELUARAN 'Pemasaran' via exp() + slot `bs()` game.js 61, BUKAN capex; promo 24; today.promo++), `buyPorsi` (game.js 674: 200×`porsiPrice` game.js 77), `togglePause` (677), `setRecipe` (666), `shiftTarget` (672 clamp 50..3000), `toggleAutoBuy` (673). Gagal validasi = state tak tersentuh (dibuktikan banding JSON penuh). **Semantik `inv += upCost` dibuktikan fixture legacy sendiri** (resto lv4 264 jt = 66+33+66+99; kopi lv2 57,8 jt termasuk Math.round(192,5)=193 → pembulatan legacy terkonfirmasi).
- **Panel (panels.ts)**: tab Ringkas tombol Upgrade (label `rps(upCost)` + 10 energi; nonaktif HANYA di Lv maksimal — dana kurang tetap bisa diklik lalu ditolak gratis, persis guard legacy) + Upgrade aset; tab Operasi Jeda/Lanjutkan produksi (pabrik); tab Inventaris Target ±50 + toggle beli otomatis + Beli 200 porsi (resto; padanan stockmodal legacy) + pemilih resep 3 opsi (pabrik; padanan tab Resep legacy); tab Pemasaran Jalankan promosi (shop). Umpan balik aksi = pesan hijau/merah di panel + HUD segar seketika (padanan toast legacy; sistem toast v3 menyusul fase 7 — KNOWN-ISSUES #32). Re-render hanya saat event klik.
- **Wiring `main.ts` `bizAction()`**: dispatcher 8 aksi → modul murni; SUKSES → `persister.save()` (kebijakan fase 5: hanya save pemain, demo fixture TIDAK PERNAH menimpa) + `updateHud()` seketika; GAGAL → tanpa save, cukup pesan merah.
- **Uji**: `tests/manage.test.js` baru masuk `npm test` (24 cek PASS — 132 jt exact + energi + capex; kopi 38,5 jt; guard atomik maks/energi/dana/tipe; upasset gudang 120 jt/kos 108 jt/lahan jujur ditolak; promo = exp/ecat/slot-bisnis/total BUKAN capex + tolakan 'aktif'; pause/recipe/target-clamp/autobuy; buyporsi 2.102.200 stok 310; urutan beruntun capex 132 jt vs exp 4.102.200 TERPISAH; penjaga E1). `npm test` 85→**109 cek PASS**. `tests/world-browser.test.js` 45→**61 cek PASS dua run berturut-turut** (W38–W43: upgrade resto nyata HUD `Rp 493.351.013`/energi 90/`Lv. 5`/TANPA news; target 350→400; autobuy mati; beli porsi `Rp 491.248.813` stok 310; jeda/lanjut pabrik + resep 'ag' via panel kota-lain tanpa fokus kamera; promosi kopi `Rp 489.248.813` + tolakan kedua tanpa biaya; upgrade gudang `Rp 369.248.813` Lv 3 36.000 kg; localStorage final: resto lv5 inv 396 jt target 400 stok 310, kopi promo 24, pabrik resep ag, gudang lv3 inv 280 jt, capex 285 jt vs exp 4.102.200, tulisan save 10).
- Jalur legacy tak tersentuh: `dist/index.html` rebuild **byte-identik** (MD5 `e91c2394bd1e31a416b6b2678e63a513` = fase 4/5.1); typecheck strict PASS.
- Pengamatan jujur: KNOWN-ISSUES #24 diperbarui (Pindah tetap jujur nonaktif — langkah berikutnya), #32–33 baru (umpan balik = pesan panel bukan toast; sisa alur harga/jadwal/menu/SDM/armada masih ditandai "menyusul" dan tidak diklaim). `docs/ARCHITECTURE.md` kini memuat seksi fase 5 (konstruksi + aksi bangunan).

## Blocker aktif

1. `docs/design/references/master-gameplay.png` tidak ada di repo → perbandingan visual QA (spec §Performance) tidak punya referensi yang disetujui. Aset terdekat: `assets/raw/pack/references/master_visual_02.png`. Didokumentasikan, lanjut bekerja.
2. Kredensial Supabase tidak tersedia di lingkungan ini → login/register online tidak bisa diverifikasi. Sesuai spec: tidak pernah memalsukan auth sukses. Mode tamu terverifikasi via smoke test; petunjuk konfigurasi di `docs/AUTH-SETUP.md`.
3. Cloud save/leaderboard pemain memakai artifact DB claude.ai yang tidak ada di lingkungan lokal → hanya bisa diuji di lingkungan publish. Simpan lokal `localStorage` tetap berfungsi.
4. (lingkungan, bukan regresi) `python3` sistem tidak punya PIL (PEP 668) → langkah python dari `npm run build`/`build:vite`/`dev` di mesin ini dijalankan via `.venv/bin/python` seperti fase 0.
5. (pengamatan, fase 2) `dist-v3` harus disajikan lewat http (`npm run dev` / server statis) — fetch `atlas.json` gagal dari `file://`. Tidak memengaruhi jalur legacy.

## Build/test terakhir

- Build legacy: `dist/index.html` **629 KB TIDAK berubah** (subsistem 1+2 fase 5 tidak menyentuh input build legacy; rebuild dari sumber byte-identik, MD5 `e91c2394bd1e31a416b6b2678e63a513`). `src/game.js` 788 baris, `src/v2.js` 258 — tidak tersentuh.
- Pipeline v3: `npm run typecheck` PASS (strict); atlas 1024×1174/30 frame (tidak berubah); `vite build` → `dist-v3/` hijau.
- `npm test` (smoke + balance + save + world + actors + hud + build + **manage**): PASS semua (**109 cek**); `node tests/manage.test.js` 24/24; **angka balance 15 baris identik dengan tabel fase 0/1/3/4/5.1** (lihat `docs/TEST-RESULTS.md`).
- `node tests/world-browser.test.js`: PASS **61/61** di chromium headless nyata (fase 2–5.2, termasuk 16 cek aksi bangunan W38–W43), dua run berturut-turut. Screenshot fase sebelumnya tetap: `build/world-v3-build.png` 1280×720.
- Commit subsistem 2 fase 5: `1aa45e6` (terpush).

## Aksi berikutnya (satu tugas)

**Fase 5 — subsistem 2 lanjutan: (2) Pindah/Rotasi/Jual bangunan nyata.** Fondasi konstruksi fase 5 tinggal dipakai ulang: mode pindah = ghost bangunan TERPILIH (bukan tipe katalog) + validasi petak tujuan (`placeReason` sama; jual = 50% investasi `inv` persis `sellbiz` game.js 664 — karyawan terlepas, berita dijual; rotasi = `flip` seperti `vKota` v2.js). Aktifkan tombol `Pindah` bar bawah (saat ini jujur nonaktif — KNOWN-ISSUES #24) + tab Jual; uji node (modul murni baru `move.ts`/bagian `manage.ts`) + browser. Setelah itu: **(3) ekonomi fixed-step per jam terhubung ke jam dunia fase 4** (`simHour` legacy → modul TS murni; kas/permintaan/stok berjalan nyata; selesaikan KNOWN-ISSUES #29), lalu logistik nyata (kurir fase 3 ↔ stok/gudang), idle/offline report, paritas penuh + FEATURE-PARITY tanpa ⬜. Sebelum mulai: baca `docs/KNOWN-ISSUES.md` #24–33, `src/ts/build.ts` + `src/ts/manage.ts` (pola salinan-EXAK), dan perhatikan `bs()`/`today.biz` sudah dipakai aksi (promosi/beli porsi) — ekonomi per jam harus konsisten dengannya.
