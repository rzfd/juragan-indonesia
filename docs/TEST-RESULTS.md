# TEST RESULTS

Pembaruan terakhir: 2026-12-01 (**Fase 9 — tes akhir/QA visual vs referensi pemilik/perapikan dokumen**): penyelarasan cangkang mengikuti `docs/design/references/master-gameplay.png` (HUD 3 zona · badge merah rail · tombol Bangun aksen emas · kartu "Kinerja hari ini" kiri-bawah) + **browser 251→260 cek** (W126a–f geometri tata letak vs referensi, W127 screenshot final + piksel, W128 sweep seluruh 9 breakpoint spec + screenshot per ukuran, W129 konsol bersih) + `tools/visualqa.py` statistik piksel screenshot vs gambar referensi + seksi `test:camerainput`/`test:idb` yang belum terdokumentasi kini tertulis. Rantai `npm test` tetap **498/498** (tidak ada test node baru fase 9 — fase 9 = QA akhir atas yang sudah ada). Semua hasil di bawah adalah output nyata dari run pada commit fase terkait, bukan perkiraan.

## Lingkungan

- Node v20.18.2, jsdom ^24, typescript ^5.9, vite ^6.4, esbuild ^0.25, **pixi.js 8.23.0 + pixi-viewport 7.0.3 (runtime), playwright 1.65.1 (devDep)** via `npm install`, `package-lock.json` dikomit. Browser Playwright chromium sudah ada di cache mesin (`~/.cache/ms-playwright`).
- **Docker lokal `postgres:16-alpine`** (image yang sudah ada di mesin) di 127.0.0.1:55432 untuk `server/ npm test` dengan `TEST_DATABASE_URL` + `NODE_OPTIONS=--experimental-require-module` (Node ≥22.12 tidak butuh flag).
- Python 3.14 (Homebrew, PEP 668) → venv proyek `.venv` dengan pillow/numpy/scipy sesuai `requirements.txt`.
- Build legacy: `node tools/build_ts.mjs` → `build/ts-bundle.js` (10,9 KB, IIFE `JDATA`) → `.venv/bin/python tools/build_assets.py` → `build/pack.js` (405 KB, 51 aset) → `.venv/bin/python tools/build.py` → `dist/index.html` (629 KB, mandiri). **Fase 4: `dist/index.html` berubah (−143/+2 baris) karena sumber legacy disengaja dibersihkan (hapus `p01`–`p16` + helper mati + handler `skipday`; teks tutorial `afk`) — rebuild dua kali byte-identik (MD5 `e91c2394…`), smoke/balance/save tetap hijau, angka balance identik tabel fase 0.**
- Pipeline v3: `npm run typecheck` (tsc strict, PASS); `.venv/bin/python tools/build_atlas.py` → atlas 1024×1174, 30 frame, ±1,5 MB; `npm run build:vite` → `dist-v3/` hijau.
- Perintah: `npm test` = `test:smoke` + `test:balance` + `test:save` + `test:world` + `test:actors` + `test:hud` + `test:build` + `test:manage` + `test:move` + `test:economy` + `test:fleet` + `test:offline` + `test:company` + `test:auth` + `test:cloud` + `test:profile` + `test:leaderboard` + `test:migrate` + `test:tutorial` + `test:audio` + `test:progression` + `test:market` + `test:newgame` + **`test:quality`**; plus `test:world:browser` (butuh dist-v3 + chromium Playwright — di luar rantai default, **keputusan formalisasi fase 8**: gerbang milestone = rantai hijau + suite browser DUA run berturut-turut + `npm run profile` untuk angka performa) dan `server/ npm test` (butuh `TEST_DATABASE_URL`); plus **`npm run profile`** (harness angka fase 8, butuh dist-v3 — lihat `docs/PERFORMANCE-REPORT.md`).

## test:hud — PASS (fase 4, 25 cek, masuk rantai `npm test`)

Modul murni dibundel esbuild in-memory (pola `world.test.js`), dicek terhadap nilai legacy yang dihitung terlebih dahulu — bukan salinan rumus di test (tidak melingkar):

- **A format & rumus tampilan** (7): `rp(658.351.012,92)`=`Rp 658.351.013` (id-ID); `rps` batas legacy `≥1e8→toFixed(0)` (`-Rp 400 jt`, `-Rp 40,0 jt`); `need(31)`=26.060; `partOfDay`/`tierOf(31)`=`Manajer Pemula`; suhu fixture hari 62/wseed 1864: jam 0 **33°C cerah**, jam 12 **22°C hujan** (rumus `tempAt` v2.js asli); `upCost(x1)`=Rp 132 jt, `opexPerDay(x1)`=1.016.021, `openCost(resto,sukamaju)`=Rp 66 jt, `bizName(x1)`=`Resto Ayam Sukamaju`; gudang cap 24.000 kg / terpakai 383,69 kg.
- **B notifikasi** (3): `alertsOf` fixture = tepat 4 peringatan dengan teks & rail persis versi murni `alerts()` legacy (`4 kendaraan perlu perawatan`→logistik, `8 karyawan kelelahan`→sdm, `3 hadiah misi siap diklaim`→misi, `Lab riset menganggur`→riset); ringkasan harian: hari ini 0 (hari baru jam 00:00), kemarin hari 61 berjalan.
- **C misi & kekayaan** (5): `claimableOf`=3 (m8 Lv30, a1 10.000 pelanggan, a2 kekayaan ≥1 M — konsisten game asli); progres m2=86/90, a4=10/15; `invValue`=8.923.800 (manual); `worth`=1.679.680.436,96 = kas+aset−utang.
- **D jam dunia** (7): kadens legacy 1 jam/dtk @1x; dt terpecah ≡ dt besar; rollover hari (23:00+1 jam → hari+1); 4x = 4 jam/dtk; jeda membekukan; resume 2x; jam diskrit (akumulator diingat, 0,999+0,001 = 1 jam).
- **E penjaga arsitektur** (1): modul fase 4 (`alertsOf/claimableOf/missionProgress/createClock/sectionBangun`) tidak bocor ke `build/ts-bundle.js` legacy.

## test:build — PASS (fase 5 subsistem 1, 15 cek, masuk rantai `npm test`)

Mode bangun murni (`src/ts/build.ts`) dibundel esbuild in-memory, dicek terhadap nilai legacy yang dihitung dari sumber (kconfirm game.js 716, addBiz 110, canAfford v2.js 187, news game.js 240):

- **B1–B2 katalog & dana** (2): `BUILDABLE` 11 tipe urutan legacy; `canAfford` tepat-pas boleh, kurang Rp 1 / energi <20 tidak.
- **B3 validasi berlapis** (2): luar grid/jalan kolom i=4/j baris j=3/terisi (resto x1, gudang x23)/wilayah (medan→sumatera Lv40, save Lv31); petak (0,0) bebas; prioritas petak dulu (jalan mengalahkan dana).
- **B4 bangun sukses atomik** (6): warung@(0,0) → kas 658.351.012,92−33 jt = **625.351.012,92**, energi 120→100, `today.capex` & `total.capex` +33.000.000 tepat; bentuk bisnis PERSIS `addBiz` (id `x266`, no 1, rep 72, menu `['nasi']`, inv 33 jt, jam [6,21], tile {0,0}); berita unshift cap 40; resto langsung siap jual (target=stock=90); nomor cabang per tipe per kota (warung ke-2 no=2, kota lain no=1).
- **B5 atomik saat gagal** (3): kas kurang → `"dana"`, petak terisi/jalan → tolak, energi kurang → `"energi"` — **state tak tersentuh (banding JSON penuh identik)**.
- **B6 pindah target** (1): konfirmasi berpindah petak = murni status UI; `buildBiz` tetap satu charge per bangunan.
- **E1 penjaga arsitektur** (1): `BUILDABLE/placeReason/buildBiz/createBuildMode/loadSave` tidak bocor ke `build/ts-bundle.js` legacy.

## test:manage — PASS (fase 5 subsistem 2 + paritas penuh, 34 cek, masuk rantai `npm test`)

Aksi bangunan murni (`src/ts/manage.ts`) dibundel esbuild in-memory; angka acuan dihitung dari nilai legacy terverifikasi, dan **semantik `inv += upCost` dibuktikan oleh fixture legacy sendiri** (bukan salinan rumus di test):

- **M1–M2 konstanta & semantik** (4): energi upgrade/promosi 10, maks bisnis 10 / aset 5, target clamp 50–3000, 200 porsi/beli; `promoCost` lv2 = 2 jt, `assetUpCost` gudang lv2 = 120 jt / kos lv2 = 108 jt, `porsiPrice` fixture = 10.511 (12500 × daging 27.420,888/30000 × 0,92 rantai lv1) → 200 porsi 2.102.200; **fixture membuktikan akumulasi inv legacy**: resto lv4 inv = 66+33+66+99 = 264 jt, kopi lv2 inv = 38,5+19,3 = 57,8 jt (Math.round(192,5)=193 → pembulatan legacy terkonfirmasi).
- **M3 upgrade sukses** (4): resto lv4→5 charge atomik 132 jt + 10 energi, `today.capex` & `total.capex` +132 jt, inv 264→396 jt, **TANPA news** (upbiz legacy hanya toast); target resto 290→round(90·5^.85/10)·10 = **350** (stok tak tersentuh); kopi lv2→3 = 38,5 jt (round(385)·1e5).
- **M4 guard atomik** (3): energi kurang → `"energi"` (urutan guard legacy: useE sebelum pay), kas kurang → `"dana"`, lv 10 → `"maks"`, id asing → `"tidakada"` — **state tak tersentuh (banding JSON penuh identik)**.
- **M5 upgrade aset** (3): gudang lv2→3 = 120 jt (inv 160→280 jt, capex 120 jt); kos lv2→3 = 108 jt; **lahan ditolak jujur** (`"tipe"` — tombol upgrade memang tidak ada di UI legacy, game.js 487-488); lv5 → `"maks"`, kas kurang → `"dana"` tanpa mutasi.
- **M6 promosi** (2): kopi lv2 → 2 jt tercatat **PENGELUARAN** (`today.exp`, `ecat['Pemasaran']`, slot `today.biz['x2']` dibuat oleh `bs()`, `total.exp`) — BUKAN capex; +10 energi, `promo`=24, `today.promo`=1; promosi kedua → `"aktif"` tanpa mutasi.
- **M7–M8 produksi & stok** (4): jeda pabrik toggle murni false→true→false tanpa biaya; resep auto→ag sukses, nilai asing `"resep"`, non-pabrik `"tipe"`; target ±50 clamp (290→340; 40−50→50; 2.990+50→3.000); autobuy toggle murni.
- **M9 beli porsi** (2): resto 200 porsi = 2.102.200 exp `'Bahan Baku'` + slot bisnis, stok 110→310, **tanpa energi** (buyporsi legacy memang tanpa energi); kas kurang → `"dana"` tanpa mutasi, non-resto → `"tipe"`.
- **M10 urutan nyata** (1): upgrade→promo→porsi beruntun → capex 132 jt vs exp 4.102.200 **tetap terpisah**, `total.exp` naik tepat 4.102.200.
- **M11 buyMenu** (3 — paritas penuh, buymenu game.js 665): resto 'paket' 5 jt → **CAPEX** (bukan exp), inv 264→269 jt, menu push di akhir `['ori','geprek','paket']`, teks toast legacy `'Paket Nasi + Es Teh ditambahkan ke Resto Ayam Sukamaju.'`; 'madu' 8 jt (req 1 ≤ res.menu fixture 1 → terbuka) → inv 277 jt menu 4; guard atomik: 'keluarga' req 2 → `"riset"` (teks kunci legacy `'Butuh riset Pengembangan Menu Lv 2.'`), 'ori' sudah dimiliki → `"aktif"`, kas 1 jt → `"dana"`, id asing → `"tidakada"` — banding JSON penuh nol mutasi.
- **M12 setPrice** (2 — input #price game.js 738): slider 125 → `price` 1,25; batas 70/150 valid; **gratis** (kas/energi tak tersentuh); 60/160/73 (bukan langkah 5) → `"harga"` tanpa mutasi, pabrik → `"tipe"`, id asing → `"tidakada"`.
- **M13 setHours/resetHours** (2 — hopen/hclose game.js 736 + hreset 676): buka 12 → `[12,22]`; tutup 8 ≤ buka → **dipatok 13** (`min(24, buka+1)` persis legacy); buka 22 → tutup 23; guard rentang select legacy (buka 0–22, tutup 1–24, bulat): 23/0/25/10,5 → `"jam"` tanpa mutasi; hreset → `[10,22]` katalog.
- **M14 assignStaff** (3 — massign game.js 669): rotasi Mbak Ayu (karaoke) → resto `'dirotasi ke Resto Ayam Sukamaju.'` (teks toast jalur select legacy); slot penuh 4/4 → `'Slot Resto Ayam Sukamaju penuh.'` tanpa mutasi; lepas Pak Bowo → `biz null` `'Pak Bowo dilepas dari tugas.'`, tugaskan kembali gratis, id asing → `"tidakada"`, kas/energi tak tersentuh.
- **E1 penjaga arsitektur** (1): `upgradeBiz/upgradeAsset/promoBiz/buyPorsi/togglePause/setRecipe/shiftTarget/toggleAutoBuy/porsiPrice/buyMenu/setPrice/setHours/resetHours/assignStaff` tidak bocor ke `build/ts-bundle.js` legacy.

## test:move — PASS (fase 5 subsistem 2 lanjutan, 14 cek, masuk rantai `npm test`)

Pindah/rotasi/jual murni (`src/ts/move.ts`) dibundel esbuild in-memory; **setiap mutasi dibuktikan dengan banding JSON penuh terhadap clone yang diubah secara eksplisit** (atomik: TIDAK ada field lain yang ikut bergerak):

- **V1 konstanta & teks legacy** (1): jual 50% investasi; teks tolakan = toast legacy persis (`'Petak tujuan harus kosong dan bukan jalan.'`, `'Aset properti tidak bisa dijual dari sini.'`).
- **V2 moveReason berlapis** (2): luar/jalan(i=4)/terisi(kopi x2)/sendiri/petak kosong null; cakupan cityItems — id asing, lahan x25 di Cirebon, mini x3 di Bandung → `"tidakada"` dari kota aktif sukamaju.
- **V3 pindah sukses GRATIS** (2): resto x1 (3,4)→(0,0) — **JSON penuh identik kecuali `tile`** (kas/energi/news/buku harian tak tersentuh); aset placeable gudang x23 (3,2)→(1,5) juga bisa (cityItems legacy mencakup kos/gudang/lahan).
- **V4 tolakan tanpa mutasi** (1): terisi/jalan/luar/tidakada/item kota lain — banding JSON penuh identik.
- **V5 rotasi** (2): bisnis x1 flip false→true→false (JSON penuh identik kecuali flip); **aset gudang dapat flip** (field opsional seperti save legacy hasil rotasi); id asing/item kota lain → `"tidakada"`.
- **V6 jual bisnis** (4): resto x1 → **kas +132 jt LANGSUNG** (`cash += inv×.5`) — `today.inc/exp` & `total` TIDAK tersentuh (sellbiz legacy memang tanpa `inc()`), 3 karyawan x7/x8/x9 lepas, bisnis 6→5, berita `'Resto Ayam Sukamaju telah dijual.'` **kind `''`** (persis `news(...,'',0)` legacy), panjang 29→30; kopi x2 → +28,9 jt, 2 karyawan lepas; **aset x23 ditolak jujur `"aset"`** (v2.js 216) tanpa mutasi; id asing → `"tidakada"`.
- **V7 urutan nyata** (1): pindah→rotasi→jual beruntun — kas hanya bergerak saat jual (+132 jt), tile/flip/bisnis konsisten.
- **E1 penjaga arsitektur** (1): `moveItem/rotateItem/sellBiz/moveReason/MOVE_TEXT/createMoveMode` tidak bocor ke `build/ts-bundle.js` legacy.

## test:economy — PASS (fase 5 subsistem 3, 13 cek, masuk rantai `npm test`)

Ekonomi per jam murni (`src/ts/economy.ts`) dibuktikan sebagai **salinan EKSAK `simHour`/`endDay` legacy, bukan klaim**: test menjalankan simHour legacy ASLI via jsdom (`dist/index.html`, hook `window.__T` — pola balance test) berdampingan dengan modul TS atas state masukan yang sama, lalu membandingkan JSON kanonik SETIAP JAM:

- **E1a paritas fixture asli** (1): 48 jam dari fixture (hari 62 — hujan & musim menyentuh jalur) **identik byte-per-byte** [akhir: hari 64 jam 0, kas 678 jt].
- **E1b paritas jalur-tambahan** (1): 72 jam atas state yang diperluas (promosi berjalan, stok < target×0,3 → autobuy supplier, surplus daging jam 21, armada local hidup, `routeOpt`, riset berjalan, franchise royalti, fx fest+bumbu, hari dipin 89 → melintasi mulai+selesai Harbolnas) **identik byte-per-byte** [akhir: hari 92 jam 0, kas 695 jt].
- **E2a konstanta legacy** (1): `RECIPE` ag/ng, `SEASONS` 5 musim, `cyc` Harbolnas 90..92.
- **E2b jam 0 semua bisnis tutup** (1): simHour jam 0 tanpa penjualan; kopi buka jam 7 → pelanggan terlayani.
- **E2c kas ≡ buku harian tiap jam** (1): invarian yang sama dengan `tests/balance.test.js`, 48 jam tanpa selisih, stok tak negatif.
- **E2d tutup buku 24 jam** (1): hari 62→63, `hist` memuat hari 62 dengan beban Gaji+Sewa, `today` baru kosong, `rp` +60+15×bisnis.
- **E2e energi & promosi per jam** (1): energi +2/jam (dibatasi 120) & promosi mundur per jam (3 jam → 0).
- **E2f riset berjalan per jam** (1): `left` 2 → selesai jam ke-2, `res.eff` naik + berita.
- **E2g buyBumbu** (1): manual ditolak tanpa mutasi saat kas kurang; auto selalu jalan (legacy memang tanpa cek dana).
- **E2h determinisme** (1): dua run 48 jam dari fixture identik (RNG LCG seeded `S.seed` — padanan `rand()` v2.js 3).
- **E2i musim dua arah** (1): pass B melintasi mulai+selesai Harbolnas (berita musiman muncul di kedua sisi).
- **E2j jurnal Shipment = observasi murni** (1, fase 5.3(2)): 24 jam DENGAN jurnal vs TANPA jurnal identik byte-per-byte (JSON kanonik) — jurnal pengiriman tidak pernah menyentuh state; entri benar (logistik hanya x1 jam 07–20, produksi 'ag' & panen ternak → gudang x23, semua kind valid).
- **E3 penjaga arsitektur** (1): `simHour/endDay/logistics/rand/genCands` tidak bocor ke `build/ts-bundle.js` legacy.

## test:fleet — PASS (baru, fase 5 subsistem 3 langkah 2: 14 cek, masuk rantai `npm test`)

Aksi armada murni (`src/ts/fleet.ts` — salinan EKSAK `servis`/`buyveh`/`route` game.js 683-685) + semantik jurnal pengiriman:

- **F1/F1b konstanta & biaya** (2): servis per poin cond 60 rb, prima ≥99, route 2 jt/10 energi/7 hari; truk cond 0 = Rp 6 jt, pickup fixture cond 10,39… = Rp 5.376.581,87 (float eksak `(100−cond)×60e3`).
- **F2a/F2b servis sukses** (2): truk 6 jt EXP `'Logistik'` (BUKAN capex, tanpa energi/news), cond→100, `today.serv` 1 (misi harian d5); pickup float eksak.
- **F3a guard servis atomik** (1): id asing `tidakada`, cond ≥99 `maks` (tombol legacy memang nonaktif), kas kurang `dana` — banding JSON penuh: state tak tersentuh.
- **F4a beli sukses** (1): Kurir Motor 12 jt CAPEX hari ini & total, armada 4→5 cond 100, id `nid()` berikutnya.
- **F5 guard beli** (1): tipe asing `tipe`, kas kurang `dana` — tanpa mutasi.
- **F6a/F6b optimasi rute** (2): 2 jt EXP Logistik + 10 energi → routeOpt 7; guard urutan legacy `aktif`→`energi`→`dana` semua tanpa mutasi.
- **F7 urutan aksi** (1): servis+route+beli → exp Logistik 8 jt vs capex 12 jt tetap terpisah.
- **F8a jurnal logistik** (1): armada dinyalakan → jam 07 kiriman gudang→x1 = 95 (motor lokal) + 85 (truk antar kota) = 180 porsi, stok 110→290, `today.moved` 27 kg — angka eksak dari rumus legacy.
- **F8b jurnal produksi/panen** (1): ternak jam 05 → gudang x23 kg; pabrik 'ag' (gudang < target) jam 08+ → x23 porsi; buku hari 62 `moved ≡ Σ kiriman×0,15`.
- **F8c armada rusak** (1): fixture asli (semua cond < 20) → TIDAK ada kiriman logistik — kurir non-dekoratif di level sim.
- **E1 penjaga arsitektur** (1): `serviceVeh/buyVeh/optimizeRoutes/serviceCost/spawnDelivery` tidak bocor ke `build/ts-bundle.js` legacy.

## test:offline — PASS (baru, fase 5 subsistem 3 langkah 3: 16 cek, masuk rantai `npm test`)

Rekonsiliasi waktu pergi murni (`src/ts/offline.ts` — salinan EKSAK v2.js 225-231) + laporan:

- **O1 konstanta legacy** (1): `OFF_MS=120000`/`OFF_CAP=24` — 1 jam game per 2 menit nyata, cap 24 jam.
- **O2 offlinePending tabel** (1): tanpa lastTs→0; 60 dtk→0; 120 dtk→1; 5 mnt→2 (floor); lastTs masa depan→0 (clamp); 3 hari→24 (cap).
- **O3 klaim h<1** (1): `runOffline(h=0/h=-3)` → null + banding JSON penuh: state tak tersentuh (padanan `if(h<1)return`).
- **O4 guard kas di awal** (1): kas −1 → 0 jam diproses + `earlyStop`, tanpa mutasi (guard dicek SEBELUM tiap jam, persis v2.js 230).
- **O5a–e jangkar 24 jam fixture** (5): hari 62→63; kas 658.351.012,92 → 668.490.054,73 (+10.139.041,81); pendapatan 38.243.140,56 / pengeluaran 28.104.098,75 / laba ≡ perubahan kas (buku akumulatif `total.*`); 969 pelanggan; produksi 775,71 (ternak 140,71 + pabrik 635); 405 tak terlayani; 0 jam stok habis; jurnal 16 kiriman ternak 140,71 kg → gudang x23, tanpa porsi (armada fixture rusak, pabrik 'ng'); event kosong jujur (wseed 1864 — hari 63 cerah, tidak dipaksa).
- **O6 paritas loop** (1): `runOffline(24)` ≡ replikasi manual `for(;n<24;n++){if(cash<0)break;simHour()}` — state identik byte-per-byte.
- **O7a/O7b earlyStop tengah** (2): ternak Lv 99 tanpa karyawan + kas 3 jt → 9 jam dari 24 (jam ke-9 kas −514.934,38 lalu guard berhenti), tanpa rollover; state ≡ replikasi manual.
- **O8 jurnal observasi murni** (1): dengan vs tanpa jurnal — state identik penuh; kolom pengiriman 0 tanpa jurnal.
- **O9 event = berita baru** (1): wseed 6 → endDay hari 63 push prakiraan hujan (d=63 h=0 k='or'), urutan kepala `state.news` persis (identitas objek).
- **O10 determinisme** (1): dua run atas state sama → state + laporan identik byte-per-byte.
- **E1 penjaga arsitektur** (1): `runOffline/offlinePending/OFF_MS` tidak bocor ke `build/ts-bundle.js` legacy (entry `src/ts/index.ts` tak mengimpornya).

## test:company — PASS (baru, fase 5 sapu sisa alur panel + fase 6 rename + fase 7 penutup toko permata/aset/franchise: 53 cek, masuk rantai `npm test`)

Aksi tingkat perusahaan murni (`src/ts/company.ts` — salinan EKSAK hire 687 / train 688 / lvlstaff 689 / fire 690 / dores 697 / rushres 698 / claim 701 / loan 691 / repay 692 + resCost 494 / resLocked 495 / maxStaff 64 / loanLimit 480), dicek terhadap nilai legacy yang dihitung dari fixture:

- **C1 konstanta & biaya** (4): rekrut 3× gaji · pelatihan 8 energi · pesangon 5× · level maks 10 · riset 15 energi · percepat 4 permata/jam · pinjam 10/25/50 jt · cicil 10/25 jt; fixture maxStaff 16 (10+3×ops Lv 2), trainCost Pak Bowo 2,5 jt, lvlUpCost 10 jt, syarat avg 75; resCost eksak `auto` Lv 2 → 13 jt/12 jam/750 poin, `menu` Lv 1 → 7,1 jt/8 jam/500, `fr` Lv 0 → 2,5 jt/4 jam/250 (round(2,5×3^1,5)=130); resLocked teks eksak `fr` → "Butuh Manajemen Operasional Lv 3".
- **C2/C3 rekrut** (3): Pak Udin (gaji 110 rb) → 330 rb PENGELUARAN Gaji (exp/ecat/total, capex 0) tanpa energi, kandidat 5→4 staff 12→13, statistik kandidat utuh di staff; guard slot penuh (teks legacy) / dana / id asing — tanpa mutasi.
- **C4/C5 pelatihan** (4): 2,5 jt exp Pelatihan ke slot bisnis x1 (ditugaskan) / tanpa slot bila tak ditugaskan; energi −8; `today.train` 1; **deterministik atas seed fixture 681695045: dua pick LCG jatuh spd +3/spd +2 → [85,95,90]→[90,95,90], seed jadi 688937876** (dihitung LCG v2.js 3, bukan dari modul); guard energi→dana nol mutasi TERMASUK seed.
- **C6/C7 naik level** (3): avg 90 ≥ 75 → 10 jt exp Pelatihan, Lv 5→6, +2 tiap kemampuan, gaji ×1,12 bulat 5 rb → 175 rb, tanpa energi; guard rata (teks legacy eksak) / maks / dana.
- **C8 berhentikan** (2): pesangon 775 rb exp Gaji, staff 12→11; **TANPA guard dana — kas 100 rb boleh minus (−575 rb) dengan buku tetap jujur** (persis legacy).
- **C9/C10 riset** (3): Otomatisasi Lv 2 → 13 jt exp Riset (capex 0), 750 poin (7200→6450), 15 energi, lab 12 jam, TANPA news saat mulai; guard berlapis terkunci/aktif/maks/poin (teks eksak)/energi/dana — tanpa mutasi.
- **C11 percepat** (2): 48 permata (ceil 12×4) → res.auto 2→3, lab legang, berita good di kepala; guard permata kurang / tanpa riset berjalan (aksi legacy melempar).
- **C12 klaim misi** (6): m8 → +200 permata DAN +20 jt **LANGSUNG ke kas tanpa inc() — today.inc 0**; addXp 2000 tanpa level-up (need Lv 31 = 26.060); a1+a2 beruntun → gems 4175; guard sudah/belum/asing; klaim level-up (+25 permata + energi penuh + berita); misi harian d5 → `today.claimed` (reset endDay), bukan claimed permanen.
- **C13 pinjaman** (5): pinjam 10 jt → utang 40→50 jt, kas LANGSUNG, buku tak tersentuh (inc/exp/capex 0); guard plafon 490,66 jt (600 jt ditolak tanpa mutasi); cicil 25 jt LANGSUNG tanpa exp; lunasi + `min(v,debt)` (cicil 60 jt atas utang 50 jt → dibayar 50 jt); guard kosong/dana.
- **C14 rantai penuh** (1): rekrut→latih→naik level→berhentikan→riset → exp 26.705.000 kategori terpisah (Gaji 1.205.000 = 330 rb rekrut + 875 rb pesangon **5× gaji BARU 175 rb** · Pelatihan 12,5 jt · Riset 13 jt), capex 0.
- **C15 ganti nama perusahaan** (3, fase 6 subsistem 3): rename sukses — input 41 karakter spasi-kiri → trim + `slice(0,28)` PERSIS legacy → `S.name` 28 karakter, TANPA biaya/energi/berita/capex (teks `'Nama disimpan.'` padanan toast); guard kosong → reason `'kosong'` + banding JSON penuh nol mutasi (legacy diam → v3 tolak jujur); konstanta `NAME_MAX=28` (markup vSet game.js 567 + slice aksinya 707).
- **C16 toko permata** (5, fase 7 penutup #43): konstanta refill 60 permata / gem2cash 100 permata → Rp 10 jt (gemshop game.js 704); refill → permata −60 + energi penuh 120 + buku/XP tak tersentuh; gem2cash → **`cash += 10 jt` LANGSUNG tanpa inc() — today.inc 0, XP 0** (kelas kejujuran claim/loan); kedua guard permata kurang → tolak TANPA mutasi (padanan tombol nonaktif legacy).
- **C17 beli aset** (9, fase 7 penutup #43): konstanta franchise (biaya awal 50 jt · base 8 jt × beli/3 · 5 slot/level — vFranchise 547/sellfr 703); `hasAsset` = hasM 66 (fixture punya gudang/kos/lahan, TIDAK goreng/inkubator/freezer); buyAsset freezer 30 jt → pay+capex atomik · lvl 0 · TANPA occ/ha · inv = harga · **TANPA petak persis legacy** (diisi ensureTiles boot berikutnya); kos → lvl 1 + occ 0 (quirk 694); lahan → ha 2 + lvl 0; guard satu-untuk-semua goreng → `'sudah'` tanpa mutasi (padanan tombol 'Dimiliki' assetshop 693); guard tipe asing + dana; **fallback kota terkunci persis legacy 694** (regOpen? kota : 'sukamaju' — beli lahan Medan/Sumatera Lv 40 atas save Lv 31 → aset ditempatkan sukamaju + pesan jujur).
- **C18 jual lisensi franchise** (4, fase 7 penutup #43): guard slot penuh jujur (riset fr 0 → slot 0 → `'penuh'` tanpa mutasi, padanan tombol nonaktif frmodal 548); sukses atas riset fr 1 → fr.push {bandung, base 8e6×5/3=13.333.333} + **`inc(50 jt,'Biaya Franchise')` KE BUKU (today.inc/cat/total + XP +5.000)** + berita good — BEDA claim yang langsung; guard `'sudah'` (frmodal 702 tak memunculkan kota bermitra) + kota asing + wilayah terkunci (Sumatera Lv 40); **misi m9 'Jual franchise pertama' `isDone` TERCAPAI oleh aksi** — bukti node atas bukti browser W114o/p (misi yang di sim progression terbukti mustahil tanpa aksi ini).
- **E1/E2 penjaga arsitektur** (2): modul tidak bocor ke `build/ts-bundle.js` legacy (daftar E1 kini termasuk `renameCompany`/`refillEnergy`/`buyAsset`/`sellFranchise`); entry `src/ts/index.ts` tak mengimpornya.

## test:profile — PASS (baru, fase 6 subsistem 3: 22 cek, masuk rantai `npm test`)

`src/app/profile.ts` (modal profil/pengaturan) + renameCompany (mutasi dicek di `tests/company.test.js` C15), bundel esbuild in-memory SATU salinan (profile+auth+backend terdedupe) di realm VM jsdom, melawan **mock server salinan aturan EKSAK `server/src/app.js`** (PATCH `/api/me` 430-448: displayName 1–40, trim-kosong → 400; POST `/api/me/password` 450-478: currentPassword salah → 401 `invalid_credentials` "Password saat ini salah", lemah → 400; `passwordProblem` 30-38: min 8/maks 128/umum/= username/= email; sukses → SEMUA sesi dicabut). Run pada `9c5dd38`:

- **R1–R5 nama perusahaan** (5): konstanta kontrak (PW_MIN 8 · DISPLAY_NAME_MAX 40); modal corp terisi `state.name` + maxlength 28 (markup legacy vSet); trim-kosong → pesan merah tanpa `onRenamed` (no-mutasi = C15b); sukses → modul murni menerima nilai MENTAH (`'  PT Suka Maju  '` → trim/slice di company.ts) + pesan hijau padanan toast legacy; Escape = tanpa aksi.
- **D1–D7 nama tampilan akun** (7): tamu → open `dname`/`pass` = no-op jujur (false); modal terisi displayName saat ini; guard kosong & >40 → TANPA jaringan (PATCH = 0); sukses NYATA → PATCH `{displayName}` → `onAccount(user respons server)` + sesi tetap tersimpan; sesi dicabut di luar sesi → 401 autentikasi → refresh mati → "Sesi berakhir" jujur TANPA menimpa nilai sukses sebelumnya + sesi klien dibersihkan; server mati → galat jaringan dipisah teksnya + `onAccount` tidak dipanggil.
- **S1–S9 ganti kata sandi** (9): modal 3 kolom + tombol tampil-sandi + meter tersembunyi; guard kolom-kosong / ulangi≠baru / min-8 → TANPA jaringan; meter input kuat → "Kuat"; **currentPassword salah → pesan EKSAK server "Password saat ini salah" + modal TETAP terbuka + sesi TIDAK dibersihkan (401 bisnis ≠ 401 autentikasi — bug klien lama diperbaiki)**; sandi baru = username → tolakan lemah eksak server tanpa reload; sukses NYATA → POST tercatat + **token lama 401 (revokasi kontrak)** + sesi klien terhapus (`clearAuth`) + `beforeGateReload` + reload ke gerbang; login ulang: sandi BARU sukses (tersimpan server), sandi LAMA ditolak jujur.
- **P1 penjaga arsitektur** (1): profile/backend TIDAK bocor ke ts-bundle legacy (`createProfile|profov|pf-name|/api/me` absen dari bundel `src/ts/index.ts`).

## test:auth — PASS (baru, fase 6 subsistem 1: 29 cek, masuk rantai `npm test`)

Bundel esbuild in-memory SATU salinan (`src/app/auth.ts` + `src/ts/backend.ts` terdedupe supaya `instanceof BackendError` lintas modul) dijalankan di realm VM jsdom melawan **mock server yang mengimplementasikan kontrak `docs/BACKEND.md`** (register/login/verify/resend/forgot/reset/me/refresh/logout). Run pada `5ef74ea`:

- **A1–A7 tampilan + tamu + kejujuran offline**: gerbang tampil di boot bersih (masuk/daftar/lupa/tamu + ingat-saya aktif); health OK → banner tersembunyi; tamu → `{mode:'guest'}` + root lepas; server mati → banner jujur "Server tidak terjangkau" + login → galat jaringan + **TANPA sesi tertulis (anti fake-auth)**; tamu tetap hidup saat server mati; respons HTML → galat kontrak "Respons server bukan JSON yang sah." (bukan crash).
- **B1–B6 login + ingat-saya + sesi**: login sukses NYATA menulis `StoredAuth` (access+refresh+`accessExpiresAt` ≈ 900 dtk); logout menghapus sesi lokal + memanggil endpoint dengan refreshToken; ingat-saya=false → sesi di **sessionStorage** (localStorage KOSONG); kredensial salah → teks eksak server + gerbang tetap terbuka + tanpa sesi; login belum-verifikasi → tampilan verifikasi + pesan server + email terisi; kolom kosong ditolak klien TANPA memanggil server.
- **C1–C7 daftar + meter + verifikasi**: needsVerification → tampilan cek-email + email terisi + TANPA sesi; kirim ulang selalu 202 (tidak membocorkan); sandi lemah → pesan eksak server; ulangi tak sama → nol jaringan; syarat tidak dicentang → penjaga klien; 409 email-dipakai eksak; meter Lemah → Sedang → Kuat.
- **D1–D6 tautan email**: `?reset=` → tampilan sandi baru + URL dibersihkan + reset sukses → masuk dengan sandi baru NYATA; lupa sandi selalu 202 jujur; `?verify=` valid → terverifikasi + URL bersih; token ngawur → pesan eksak + tanpa sesi.
- **E1–E2 pemulihan sesi**: "reload" (jsdom baru + storage berisi StoredAuth) → `restore()` mengembalikan identitas via `/api/me` NYATA.
- **F1 penjaga arsitektur**: gerbang/backend TIDAK bocor ke ts-bundle legacy (`src/ts/index.ts`).
- **G E2E server NYATA — SKIP jujur run ini**: `TEST_DATABASE_URL` tidak diatur → jalur server sungguhan (Fastify + PostgreSQL, outbox mailer memori, port-mati) **tidak diklaim teruji**; blok aktif otomatis bila DB tersedia + Node ≥22 (lihat blocker IMPLEMENTATION-STATUS #2).

## test:cloud — PASS (baru, fase 6 subsistem 2: 39 cek, masuk rantai `npm test`)

Bundel esbuild in-memory SATU salinan (`src/app/cloud.ts` + `src/ts/backend.ts` + `src/app/persist.ts` terdedupe) dijalankan di realm VM jsdom melawan **mock server yang mengimplementasikan kontrak `docs/BACKEND.md` §Aturan save — aturan PUT disalin dari `server/src/app.js`** (baseVersion sama → v+1; beda → 409 + `current`; slot kosong base≠0 → 409 `current:null`; slot kosong base 0 → INSERT v1). Run pada `13f0229`:

- **P1–P2 helper key persist**: `readRawSave`/`writeRawSave`/`validSaveJson` roundtrip (VER 3 ok · v2 asing null · rusak null); `makePersister(origin, keyOf)` menulis key aktif + `loadSave(key)` membacanya.
- **C1–C3 kontrak klien TANPA engine**: `getSave` slot kosong → null (404 kontrak); `putSave` buat-baru base 0 → `{ok, version:1}` + data server = data klien; `putSave` base basi → **409 sebagai NILAI** `{ok:false, conflict:true, current.version=1}` (bukan exception).
- **M1–M3 migrasi tamu (cloud kosong)**: tawaran judul + ringkasan asli (Hari 62 · Lv 31 · kas Rp) + tombol Pindahkan/Nanti; migrasi sukses → `putSave(guest, 0)` v1 · key akun = save tamu BYTE-identik · **save tamu TIDAK dihapus** · meta v1 · status synced · tookOver; ditolak → NOL putSave · status `none` jujur.
- **R1–R5 balapan**: cloud TERISI + tamu ada + key akun kosong → modal "Pilih simpanan akun" (dua ringkasan, bukan menimpa diam-diam); pilih tamu → `putSave(base=2)` v3 (menimpa cloud = pilihan eksplisit); pilih cloud → key akun = data cloud tanpa putSave; **409 TEPAT saat migrasi base 0** (mock menanam save saat PUT datang) → modal "Simpanan cloud berubah" → pilih lokal → `putSave(base=7)` v8.
- **L1 perangkat baru**: cloud ada + tanpa lokal/tamu → muat LANGSUNG tanpa modal · key akun = cloud v3 · status synced(load).
- **N1–N5 boot**: meta v1 < cloud v3 → modal "Ada simpanan cloud yang lebih baru" (padanan v2.js 237); pilih browser → `putSave(base=3)` v4 · key akun tak berubah; pilih cloud → **key cadangan = lokal lama** + meta v3 + TANPA reload di boot; kulit latar = tanpa aksi → status `conflict` v3 menunggu pemain · nol tulisan; meta v3 == cloud v3 → TANPA modal · status synced.
- **U1–U14 push/pull manual**: push manual v2 + meta v2; tamu → `off` jujur nol `/api/saves`; demo fixture → galat jujur "Belum ada progres" nol putSave; push basi (meta 1 vs cloud 3) → 409 modal → pakai lokal v4 / pakai cloud key cadangan + reload; **server mati → `offline` meta TAK berubah (anti fake-sync)**; respons non-JSON → galat kontrak "bukan JSON yang sah"; pull server mati/kosong → jujur tanpa reload; pull tanpa lokal → muat langsung + reload (perintah eksplisit); pull dengan lokal → modal banding dulu → pilih cloud key cadangan + reload / pilih lokal `putSave(base=2)` v3 tanpa reload.
- **T1–T3 throttle + konflik menghentikan auto**: `AUTO_PUSH_MS` 30000 — t+10 dtk skip · t+31 dtk jalan (base v2); 409 tanpa aksi → status `conflict` v=5 → push AUTO berikutnya DILARANG (nol putSave tambahan, menunggu pemain).
- **X1–X3**: 409 `current=null` (slot terhapus di luar sesi) → kirim ulang base 0 → v1 sukses (tak ada yang bisa tertimpa); `cloudStatusText` seluruh status (none/synced/conflict-bad/offline-bad/off/remote/syncing); **penjaga arsitektur**: mesin cloud TIDAK bocor ke ts-bundle legacy (`src/ts/index.ts`) — save game VER 3 tak tersentuh.
- **Jalur server-nyata** = `tests/server/saves.test.js` (PostgreSQL) — tetap SKIP jujur tanpa `TEST_DATABASE_URL` (blocker #2); mock ini KONTRAK, bukan klaim server hidup.

## test:leaderboard — PASS (baru, fase 6 subsistem 4: 16 cek, masuk rantai `npm test`)

Bundel esbuild in-memory SATU salinan (`src/ts/leaderboard.ts` + `src/ts/backend.ts` + `src/ts/missions.ts` terdedupe) — realm VM jsdom untuk kontrak klien + realm murni untuk `lbView`, melawan **mock server salinan aturan EKSAK `server/src/app.js` bagian Leaderboard** (saveWorth rumus worth() legacy game.js 96-98, FLEET_COST = V game.js 21-23, skip non-VER3/kolom-inti-rusak, urut worth menurun + tie-break username naik, top 20 + `me` di luar top, `mine` ditandai). Run pada milestone fase 6 subsistem 4:

- **B1–B9 kontrak klien GET /api/leaderboard** (9): tanpa sesi → BackendError 401 `unauthorized` TANPA jaringan (anti fake-auth); save akun = fixture VER 3 asli → **`me.worth` ≡ `worth()` modul missions atas data yang sama** (paritas rumus server↔legacy dibuktikan, bukan klaim: 1.679.680.436,96); kontrak bentuk (total/entries ≤20+mine/me.updatedAt); save non-VER3 + cash-string + tanpa-nama → jujur TIDAK diranking + urut menurun + rank 1..N; 21 pemain seri + pemanggil kecil → top dibatasi 20 + **`me` di luar top tetap dibawa dengan peringkat sebenarnya (rank 22)** + baris pemanggil tidak duplikat di top; seri → tie-break username naik deterministik; akun tanpa save → `me=null` jujur tanpa fabrikasi; server mati → BackendError `network` teks jujur; respons bukan-JSON → galat kontrak (guard raw).
- **M1–M5 lbView — padanan lbAll legacy (game.js 373)** (5): tanpa data (tamu/idle) → rows = NPC + KAMU lokal urut menurun + label `src:'lokal'` + rank posisi; data server → KAMU memakai nilai SERVER (`src:'server'`) + entri `mine` dikecualikan (tanpa duplikat) + pemain lain kind `Pemain`; urutan gabungan NPC+pemain+KAMU (NPC 18,37 M menempati #1, KAMU #3 — semantik merge legacy); me di luar top-20 → tetap digabung (20 pemain + 3 NPC + KAMU, rank = posisi gabungan); data tanpa me (belum unggah) → KAMU lokal dilabel jujur + pemain lain tetap tampil.
- **E1–E2 penjaga arsitektur** (2): leaderboard/backend TIDAK bocor ke ts-bundle legacy; `src/ts/index.ts` tidak mengimpor modul leaderboard.

## test:migrate — PASS (baru, fase 6 penutup: 19 cek, masuk rantai `npm test`)

Modul murni `src/ts/migrate.ts` dibundel esbuild in-memory (pola `manage.test.js`); **`migrate()` legacy ASLI dijalankan berdampingan lewat jsdom** (`dist/index.html` dengan hook `window.__T`, pola `economy.test.js` — `Math.random` di-mock supaya paritas rng bisa dibuktikan, bukan diklaim). Run pada milestone penutup fase 6:

- **K1** (1): `DEFAULT_VOL = {amb:.4,mus:.3,sfx:.6}` salinan eksak game.js 746/newGame 183.
- **M1/M1b no-op atas save penuh** (2): `migrateSave` tidak mengubah apa pun (rng TIDAK boleh dipanggil — throw guard), JSON identik fixture; **paritas: `migrate()` legacy atas save penuh juga no-op** — tiap boot legacy menjalankan migrate atas save sehat tanpa efek, v3 kini sama.
- **M2/M2b paritas parsal** (2): fixture minus `set/tut/seed/wseed/speed/routeOpt/saved/localAt/cloudAt` → fields urutan eksak `set,set.mute,set.vol,seed,wseed,tut,speed` · seed/wseed dari rng 0.42 · core save tak tersentuh; **JSON kanonik ≡ `migrate()` legacy dengan Math.random di-mock 0.42 — paritas byte**.
- **M3/M4 urutan rng** (2): seed memakai 0.1 (1+floor(0,1×2147483645)) lalu wseed 0.9 — urutan panggilan persis game.js 746 (seed dulu, wseed belakangan), dibuktikan dengan rng berurutan; seed sudah ada → rng hanya dikonsumsi wseed.
- **M5 speed** (1): 3/0/undefined → 1 (dilaporkan), 2/4 valid tak disentuh — paritas `![1,2,4].includes` legacy.
- **M6 armada** (1): 2 tipe tak dikenal (`mobil3d`/`angkot`) → `pickup` (tabel V motor/pickup/truk), tipe valid tak tersentuh, JSON ≡ legacy.
- **M7 ensureTiles** (1): resto x1 & gudang tanpa petak → petak bebas `freeTile` TILE_ORDER (x1→(3,4), gudang→(3,2)) — dilaporkan `tiles:2`, JSON ≡ legacy.
- **M8 parsal ekstrem** (1): tanpa `fleet` → **`migrate()` legacy MELEMPAR (halaman legacy mati di boot)** · `migrateSave` melempar sama (paritas) — persist menangkap → fixture demo jujur.
- **P1–P6 integrasi loadSave/persister (realm jsdom, localStorage nyata)** (6): konstanta key cadangan `…:backup:migrate` (terpisah dari key cadangan cloud); parsal → origin local + fields urutan eksak + state ternormalisasi + core tak tersentuh; **cadangan = byte ASLI persis sebelum & sesudah round-trip persister · key aktif TIDAK ditimpa saat load (hanya save yang menulis bentuk ternormalisasi)**; save penuh → `migrated:null` + TANPA key cadangan; v:2 + JSON rusak → fixture demo jujur + byte-persis tak tersentuh (paritas `start()` legacy); parsal ekstrem di key → fixture demo TANPA menimpa save itu.
- **E1–E2 penjaga arsitektur** (2): `migrateSave`/`DEFAULT_VOL`/`backup:migrate` TIDAK bocor ke `build/ts-bundle.js`; `src/ts/index.ts` tidak mengimpor modul migrate.

## test:tutorial — PASS (baru, fase 7 subsistem 1: 15 cek, masuk rantai `npm test`)

Modul murni `src/ts/tutorial.ts` dibundel esbuild in-memory (pola `migrate.test.js`); **paritas dibuktikan melawan sumber legacy asli — test membaca literal `const TUT=[…]` dari `src/v2.js` dan menge-eval-nya**, bukan salinan tangan. Run pada `d15d278`:

- **K1 byte-paritas TUT** (3): literal ditemukan di sumber legacy; 6 langkah pertama **byte-identik** (ev/title/hint, termasuk em-dash langkah afk); 3 langkah perluasan spec di EKOR `camera,upe,auto` — urutan lengkap 9 topik spec.
- **K2 guard no-op total** (1): tanpa `tut` · `skip:true` · `step ≥ total` · event tidak cocok langkah aktif · langkah terlewat → `null` + **banding JSON penuh identik** (state tak tersentuh).
- **K3 kemajuan eksak** (1): `tut(build)` langkah 0 → step 1 · gems +20 · **hanya `tut.step`+`gems` berubah** · belum lengkap · tanpa berita.
- **K4 berita penutup** (3): langkah TERAKHIR (auto) → selesai + berita penutup TEKS LEGACY di kepala (`d/h` jam state, kind good, cap 40 pop ekor) · semua event berikutnya no-op · berita penuh 40 tetap 40.
- **K5 perluasan berurutan** (1): step 6 → camera 7 → upe 8 → auto 9 selesai; event lain no-op; gems total +60.
- **K6/K7 skippable-replayable** (2): `tutSkip` hanya menambah `tut.skip` (kemajuan TIDAK direset; tanpa tut no-op aman); `tutReset` mengganti `S.tut={step:0}` (skip ikut hilang).
- **K8 model kartu** (2): fixture step 1 → label `Tutorial (2/9)` · judul/hint langkah stock legacy · pct 1/9×100; null atas diskip/selesai/tanpa-tut; step 0 → `(1/9)` pct 0.
- **E1–E2 penjaga arsitektur** (2): `tutEvent`/teks tutorial TIDAK bocor ke `build/ts-bundle.js`; `src/ts/index.ts` tidak mengimpor modul tutorial.

## test:audio — PASS (baru, fase 7 subsistem 2: 20 cek, masuk rantai `npm test`)

Modul murni `src/ts/audio.ts` dibundel esbuild in-memory; **paritas dibuktikan melawan blok audio legacy ASLI — test membaca `const AU=…` s/d `sfx` dari `src/v2.js` 34–44 lalu menge-eval-nya di VM** dengan mock AudioContext perekam (semua op node direkam berurutan → trace JSON bisa dibandingkan byte-per-byte) + RNG ber-urutan sama untuk isi buffer noise. Run pada `7d1d548`:

- **A0a blok legacy ditemukan** (1): `AU/auInit/auApply/tone/auMusic/sfx` utuh satu blok sebelum `/* ---- city grid ---- */` — bukan salinan tangan.
- **A1 auInit paritas byte** (3): trace ctor · 3 gain urutan amb/mus/sfx → destination · apply bawaan · buffer 1 kanal sampleRate×2 · lowpass 500 · loop · start · interval 250 **IDENTIK dua-duanya (ops=21)**; **isi buffer noise identik** (integrator bocor `l=(l+.02*(rand*2-1))/1.02` ×3, 16.000 sampel, bukan nol) atas urutan RNG sama; jangkar interval terpasang ke fn musik.
- **A2 auApply koefisien EKSAK** (1): `.18/.12/.25 × vol × (mute?0:1)` — bawaan · mute=0 · kustom · **vol absent → fallback default `{amb:.4,mus:.3,sfx:.6}`** — nilai legacy ≡ modul di keempat kasus.
- **A3 sfx** (4): ok/err/coin/tap/unknown → trace osilator+amplop **IDENTIK**; jangkar jenis berurutan `lowpass,sine,sine,square,square,square,sine,sine`; jangkar frekuensi eksak `500,880,1320,220,1568,2093,660,660`; **guard mute no-op dua-duanya** (hening saat dibisukan) · diagnostik `calls` tetap dicatat.
- **A4 auMusic** (3): 3 tik (catch-up `next<now → now+.1` · look-ahead .6 · langkah .33) **IDENTIK** + jadwal mulai eksak `100.1+.33 ×2 lalu 200.1`; guard `hidden/mute/vol.mus=0` no-op dua-duanya; fn tertangkap interval berperilaku auMusic (jejak osilator sama).
- **A5 guard & fail-soft** (4): tanpa ctx → apply/sfx/music no-op total dua-duanya; init IDEMPOTEN (dua panggilan → satu ctor); ctor tak ada → diam jujur; **ctor melempar → fail-soft ctx=null dua-duanya (audio gagal ≠ halaman mati) → ctor baik tersedia → init retry SUKSES** (lookup per panggilan seperti legacy membaca window tiap auInit).
- **A6 resume()** (2): tambahan jujur v3 — tanpa ctx → no-op aman; **ctx suspended → ctx.resume DUA kali nyata** · running → no-op (autoplay policy benar-benar dipegang).
- **E1–E2 penjaga arsitektur** (2): `createAudio/auInit` TIDAK bocor ke `build/ts-bundle.js`; `src/ts/index.ts` tidak mengimpor modul audio.

## test:progression — PASS (baru, fase 7 subsistem 3: 39 cek, masuk rantai `npm test`)

Simulasi progression/balancing (spec §Idle and progression "Simulate 1/7/30/90/180/365 game days and document actual results; no arbitrary balancing") — modul murni v3 (`economy/company/manage/build/fleet/tutorial/missions/offline/world/hud/data`) dibundel esbuild in-memory SATU salinan; **hasil aktual lengkap didokumentasikan di `docs/BALANCING.md`** (tabel per strategi × horizon, checkpoint 365 hari, kurva per jam, kategori uang, misi, temuan). Run pada milestone ini (seed 12345, dua run berturut-turut output identik):

- **PR0 titik awal = new game ASLI** (1): `newGameState()` ≡ `newGame(false)` legacy **JSON kanonik identik byte-per-byte** (jsdom `dist/index.html`, `Math.random=0.5` → seed 1073741823/wseed 5000; staff awal + 5 kandidat + petak resto (3,4)/gudang (2,4) dibentuk fungsi modul murni yang sama dengan urutan RNG LCG yang sama) — simulasi TIDAK dimulai dari state karangan.
- **PR1 invariant 24 run** (24): 4 strategi (pasif/ekspansi/utang/juragan) × 6 horizon — selisih kas per jam 0 (pola balance), stok tidak pernah negatif, **identitas kas akhir** `kas = 120 jt + pinjaman + (total.inc − total.exp − total.capex) + bonus kas misi` (toleransi 0,01), **identitas permata** `gems = 200 + 25×(lv−1) + 20×langkah tutorial + hadiah misi` EKSAK, XP `0 ≤ xp < need(lv)`, energi 0..120, tanpa NaN, hari tertutup tepat = horizon.
- **PR2 determinisme** (1): ekspansi 30 + juragan 90 dijalankan dua kali → JSON kanonik identik.
- **PR3 kurva tahunan** (5): (a) 365 hari = 3 siklus 120-hari → **15 event musiman dimulai** di SEMUA strategi; (b) pengali Lebaran aktif di `demandHour` — warung 12:00 cyc 34 vs 10 → **×1,600000000 eksak**; (c) pengali Harbolnas — kios → **×1,500000000 eksak**; (d) kurva per jam CURVE — resto 12:00 vs 10:00 → **×3,666666667 eksak** (= 0,55/0,15); (e) ujung-ke-ujung: pelanggan kuliner tak terlayani di jendela Lebaran naik ×1,67/×3,62/×4,17 per siklus (juragan 365) — permintaan musiman sampai ke lapangan sebagai antrean (toko beroperasi di batas kapasitas — temuan struktural `docs/BALANCING.md`).
- **PR4 kurva per jam nyata** (1): pelanggan terlayani pasif 365 = `min(kurva, kapasitas)` — jam tutup nol, bahu 10:00/21:00 lebih rendah, dataran puncak hidup semua jam buka (1.639/2.708/2.714/2.720/2.140/1.614/2.223/2.714/2.716/2.708/2.729/2.288 per jam 10–21).
- **PR5 tutorial early-reward** (1): juragan menuntaskan **9/9 langkah ≤ hari 7 (aktual: hari 6, +180 permata)** — fase 7 subsistem 1 nyata dalam sim; tanpa klaim ganda hingga 365 hari.
- **PR6 level/XP** (2): naik monoton lintas horizon semua strategi (pasif 1→3→5→15; ekspansi 1→3→6→26; utang 1→3→7→20; juragan 1→4→8→69); idle murni tetap maju (pasif D30 Lv 5 → D365 Lv 15 tanpa satu pun aksi).
- **PR7 misi** (1): klaim juragan D7 0 → D30 12 → **D365 688** (14/15 utama+pencapaian — satu-satunya tak tercapai **m9 'Jual franchise pertama'**: aksinya yatim legacy #43, risetnya sendiri sudah 3/3; harian d2×179, d3×83, d5×18, d1×217, d4×177) + hadiah 13.340 permata.
- **PR8 riset/SDM/armada** (1): juragan 365 — riset Σ31 (ops/auto/eff/mkt/rantai 5-5-5-5-5, menu 3, **fr 3/3 maksimal**), karyawan 25 (maks slot), armada 5; keluaran `[gerbang Lv 30]`: juragan mencapai Lv 30 **hari 210** (ekspansi/utang/pasif tidak tercapai setahun — Lv 26/20/15) — konten tahun-2 kecuali pemain sangat aktif.
- **PR9 tradeoff strategi** (1): worth ekspansi 465 jt > pasif 285 jt; juragan **6,57 M** (23× pasif) dengan misi terbanyak; utang membayar bunga 0,08%/hari dan terkecil worth-nya (192 jt) — bukan keuntungan otomatis.
- **PR10 kas sehat** (1): kas akhir positif semua strategi × horizon (minimum 13,2 jt; kas intraday minimum 0,3 jt di ekspansi — guard dana modul bekerja, tidak ada bangkrutan diam-diam).

## test:market — PASS (baru, fase 7 penutup #43: 16 cek, masuk rantai `npm test`)

Pasar manual murni (`src/ts/market.ts` — salinan bumbu 678 → buyBumbu 199 / buydaging 680 / selldaging 679 / reserve 681 / set 682), dicek terhadap nilai legacy yang dihitung dari fixture (harga pasar HARI 62 sudah ter-drift endDay game.js 214 — bukan nilai awal newGame 30.000/22.000):

- **MK1 konstanta** (1): cadangan 0..5000 langkah 50 · kunci `set` = toast/autoBumbu/sellSurplus (game.js 573/438/681-682).
- **MK2 beli bumbu manual** (4): 50 kg → kas −**Rp 1.139.050** (harga pasar 22.781 × diskon rantai 8% — dihitung dari fixture, bukan dari modul) · bumbu 68,44→118,44 kg · exp `'Bahan Baku'` di buku hari ini + total · pesan harga eksak; dana kurang 1 rupiah → tolak TANPA mutasi (guard pay() legacy); teks tolakan bentuk-pendek eksak `"Kas tidak cukup, butuh Rp 1,1 jt."`; jumlah tidak valid ditolak jujur.
- **MK3 beli daging** (2): 100 kg → kas −Rp 2.742.088,81 (harga pasar hari 62) · daging 250→350 kg · exp `'Bahan Baku'` BUKAN capex (capex tak tersentuh); guard dana tanpa mutasi.
- **MK4 jual daging** (3): 100 kg → daging 250→150 · **inc `'Penjualan Pasar'` Rp 2.330.775,49** (85% harga pasar) ke buku hari ini + total + **XP +233,08** + **slot bisnis TERNAK ikut terisi** (argumen ketiga legacy game.js 679); stok kosong → teks tolakan legacy EKSAK `"Stok daging kosong"` tanpa mutasi; pecahan dibulatkan ke bawah persis legacy (42,7 → jual 42, sisa 0,7).
- **MK5 cadangan** (3): +50 → 250→300 (gratis); clamp atas 5000+50 tetap 5000; clamp bawah 0−50 tetap 0.
- **MK6 pengalih** (2): toggle autoBumbu/sellSurplus/toast true→false (paritas state; pengalih `toast` jujur TIDAK diberi tombol v3 — kelas #32/#36); kunci asing (`'mute'`) ditolak jujur tanpa mutasi.
- **E1 penjaga arsitektur** (1): market tidak ada di `build/ts-bundle.js` legacy.

## test:newgame — PASS (baru, fase 7 penutup #43: 7 cek, masuk rantai `npm test`)

Pembentuk save baru murni (`src/ts/newgame.ts` = newGame game.js 113-140) — **paritas byte melawan `newGame()` legacy ASLI yang dijalankan via jsdom atas `dist/index.html`** (pola PR0 progression; `Math.random` dipaton 0,5 → seed 1073741823/wseed 5000, `Date.now` dipaton → lastTs identik):

- **N0 fresh paritas** (1): `newGameSave(false)` ≡ `newGame(false)` legacy — JSON kanonik identik byte-per-byte (resto petak (3,4) · gudang petak (2,4) · 2 staff · 5 kandidat).
- **N1 mid paritas** (1): `newGameSave(true)` ≡ `newGame(true)` legacy — jalur BERAT: 6 bisnis + 12 karyawan + 4 armada + 3 aset + genCands + **7×24 jam simHour** + keep/reset/pulihkan + ensureTiles identik (hari 22 · hist 7 hari).
- **N2 determinisme** (1): dua run rng/now sama → JSON kanonik identik (mid + fresh).
- **N3 jangkar** (3): fresh = VER 3 · hari 1 · kas 120 jt · permata 200 · resto lv1 rep 65 target 90 stok 90 · Pak Bowo Koki + Mbak Sari Kasir · pickup · gudang petak terisi · wseed 5000 tak termutasi LCG; mid = hari 22 (15+7) · Lv 24 tetap (keep) · kas 185,62 jt · kondisi armada 92/100/65/88 · **lahan TANPA field lvl (quirk legacy game.js 122 disalin apa adanya)** · berita kepala event musiman; mid memakai sim sungguhan (hist 7 hari + buku segar + stok resto = target).
- **E1 penjaga arsitektur** (1): newgame/market/company tidak ada di `build/ts-bundle.js` legacy.

## test:quality — PASS (baru, fase 8 subsistem 1: 15 cek, masuk rantai `npm test`)

Monitor frame-time murni (`src/ts/quality.ts`) + knob densitas AMBIENT aktor (`ActorSys.q`) dibundel esbuild in-memory dua-duanya:

- **Q0–Q8 monitor** (9): konstanta anggaran terpublikasi (DENSITY 0,3/0,6/1 · ambang 40/66 ms ≈ 25/15 fps · histeresis 3000/6000 ms · ring 64 · jepit 250); sehat 16,7 ms → level 2 tanpa transisi; lambat 100 ms berkelanjutan → TURUN ke 0 setelah 3 s; sedang 50 ms → level 1 (bukan 0); pemulihan berjenjang 0→1→2 (satu level per 6 s, tidak flap); **determinisme dua run (lintasan level + transisi + snapshot identik)**; lonjakan 5000 ms dijepit 250 tanpa NaN; `qTargetOf` di batas ambang (40→2 · 40,1→1 · 66→1 · 66,1→0 — semantik `>`); ring 64 menggeser tepat (32 frame baru → avg 58, 64 → avg 100).
- **A1–A5 knob ambient aktor** (5): **q=1 eksplisit ≡ tanpa q — JSON kanonik identik** (perilaku lama tak tersentuh, RNG urutan sama); nilai tak-sah (5/0/−1/NaN) diperlakukan penuh; **q=0,3 menipiskan ambient nyata: rerata kendaraan 4,30→1,51 · pejalan 4,46→1,67 pada seed/jadwal sama** (pelanggan tidak diklaim identik — RNG stream bersama, dikategorikan jujur); jalur pelanggan tetap hidup di bawah q=0,01 (antrean + terlayanan > 0); **spawnDelivery imun q** (pengiriman = sim, bukan kosmetik — q=0,01 tetap menambah kurir ber-muatan seketika).
- **E1 penjaga arsitektur** (1): quality/knob tidak bocor ke `build/ts-bundle.js` legacy; entry legacy tidak mengimpor quality/actors.

## test:camerainput — PASS (baru, fase 8 subsistem 2: 11 cek, masuk rantai `npm test`)

Modul murni `src/ts/camerainput.ts` (WASD/panah + deteksi klik-ganda), dibuktikan node sebelum wiring browser W116–W117:

- **K1–K4 WASD/panah** (4): konstanta terpublikasi `KEY_PAN_SPEED` 420 px/dtk; panah ≡ WASD lewat `KEY_OF` (tombol berlawanan saling meniadakan); langkah = kecepatan×dt (dt=0 diam).
- **D1–D6 klik-ganda** (6): tanda pertama TIDAK pernah ganda; klik-2 dalam jendela `DBL_MS` 350 ms + radius `DBL_DIST` 26 px → ganda (batas ±1 ms/±1 px diuji eksak); klik-3 berpasangan klik-2 (tanda selalu diganti); determinisme dua run; jendela opsional (tuas uji `setDblMs`; produksi selalu 350).
- **E1 penjaga arsitektur** (1): modul tidak bocor ke `build/ts-bundle.js` legacy.

## test:idb — PASS (baru, fase 8 subsistem 3: 17 cek, masuk rantai `npm test`)

Modul murni `src/ts/idb.ts` (cermin IndexedDB) atas mock IndexedDB evented + integrasi persister di realm jsdom:

- **I1–I8b modul murni** (9): konstanta kontrak + ctor default null di realm tanpa indexedDB; ctor tak ada = no-op jujur tanpa lempar; ctor dibaca globalThis PER PANGGILAN; `onupgradeneeded` SEKALI lalu open tanpa upgrade; roundtrip byte-per-byte fixture asli; put gagal fail-soft nilai lama utuh; open melempar fail-soft; **coalescing latest-wins** (penawaran saat busy menimpa antrean; 2 penulisan, antrean habis); cermin tetap hidup setelah galat (errors dihitung tanpa lempar).
- **R1–R6 integrasi persist** (6): pemulihan byte-per-byte saat key kosong; **localStorage sehat = kanonis tak tersentuh**; v:2 TIDAK ditimpa dari cermin; **cermin asing (v:9) tidak dipulihkan** → fixture demo jujur; persister menawarkan cermin byte-sama localStorage (fixture demo tanpa cermin); **localStorage menolak kuota → cermin TETAP ditawarkan** (progres awet, pulih di boot berikutnya).
- **E1/E2 penjaga arsitektur** (2): idb tidak bocor ke ts-bundle legacy; modul murni tanpa import/localStorage/window (ctor injectable satu-satunya pintu lingkungan).

## npm run profile — PASS (baru, fase 8: harness angka NYATA, 12 pengukuran, DI LUAR rantai — butuh dist-v3)

`tools/profile.mjs` (chromium headless, 9 breakpoint spec + 2 puncak 4x + 1 A/B resolusi, boot dari progres nyata Hari 62 jam siang): frame headless menempel kadens ~100 ms (p50/p95/maks 100 — KNOWN-ISSUES #28 terkonfirmasi ulang dengan data); puncak 4x TIDAK menambah frame-time (sim bukan bottleneck — 16 sprite model/47–49 objek Pixi/297 node DOM konstan); **resolution scaling A/B: res 2 (4× piksel) menjatuhkan fps dinding 8,7→1,5** (fill-rate dominan → `setResolution` = tuas adaptif berdampak terbesar); overflow horizontal NOL di seluruh 9 breakpoint; error konsol NOL; heap 9,5–10,7 MB; monitor jujur membaca headless lambat (level terukur 0) tetapi applied tetap penuh di bawah otomasi (webdriver = ukur-saja). Tabel lengkap + interpretasi + batasan jujur: **`docs/PERFORMANCE-REPORT.md`** (artefak `build/perf-report.json`).

## Server `npm test` — 37/40 cek HIJAU melawan PostgreSQL 16 SUNGGUHAN (baru terverifikasi fase 6 subsistem 4)

**Bukan lagi hanya mock**: docker lokal `postgres:16-alpine` (image yang sudah ada di mesin) + `TEST_DATABASE_URL` → seluruh suite server dijalankan di Node v20.18.2 dengan `NODE_OPTIONS=--experimental-require-module` (Node ≥22.12 tidak butuh flag):

- auth 17/17, saves 10/10, misc 5/5, **leaderboard (baru) 5/5**: butuh login (401 tanpa token); worth dihitung server dari save terunggah (nilai ≡ kalkulasi independen test, alice rank 1, hanya username+nama+level+worth dibocorkan — TANPA email/userId); save non-VER3/tanpa save tidak diranking (total jujur); 21 pemain seri + outsider → top 20 + `me.rank 24` + tie-break username naik; akun tanpa save → me=null; save rusak (cash string/tanpa nama) dilewati.
- **client.test.js 3 cek = SKIP jujur di lingkungan ini** (butuh Node ≥22 type-stripping untuk mengimpor `src/ts/backend.ts` langsung) — sudah tercatat di blocker #2; jalur produksi VPS pemilik tetap tidak diklaim teruji.

## test:world:browser — PASS (260 baris check: W1–W129 + W111 final; fase 4/5/6/7 memakai sub-cek a/b/c yang dihitung terpisah)

Chromium headless nyata + WebGL, dist-v3 di-serve lokal, 1280×720. Fase 4 menambah:

- **W14 HUD**: nama/Lv/kas/energi/jam/cuaca+suhu/badge tampil nilai asli save fixture (`Juragan Muda Group`, `Rp 658.351.013`, `120 / 120`, badge 4, XP bar >0).
- **W15–W16 rail & fokus**: seksi Bisnis 6 baris; klik baris resto → kamera animasi ke petak + `selected()=x1` + panel bangunan.
- **W17 8 tab bangunan** dengan penanda konten khas per tab (karyawan memuat nama staf x1 `Pak Bowo` dari save; inventaris stok 110/290; dst).
- **W18 minimap**: 64 petak + 4 titik milik + persegi kamera berubah saat zoom; klik petak resto di minimap → kamera & seleksi.
- **W19 kecepatan waktu**: 4x → jam +5–6 dalam 1,2 dtk; jeda → jam beku dua sampel; 1x kembali berjalan.
- **W20 ringkasan harian** collapse: kemarin (hari 61) + nilai Rp tampil.
- **W21 notifikasi**: badge 4; popover 4 peringatan + berita; klik peringatan armada → seksi Logistik.
- **W22–W25 bar bawah**: katalog Bangun 11 tipe harga `openCost`; Laporan→Keuangan; Kelola→tab Operasi dengan seleksi tetap; `Pindah` nonaktif jujur (fase 5); audio toggle tanpa error; fullscreen tanpa error.
- **W26–W27 screenshot + piksel**: `build/world-v3-hud.png` 1280×720 480 KB tanpa error konsol sepanjang suite; verifikasi piksel in-browser: strip HUD cream [253,251,247], rail cream, area dunia tengah berbeda [87,99,69] — dunia tetap primer, bukan halaman dasbor.
- Catatan pengukuran: `rainOffset` adalah fase modulo-24 → gerak hujan diukur dari `rainDist` (jarak monotonik) setelah sampling fase 3 terbukti bisa ter-alias (26 px maju terbaca 2 px). Headless rAF ±10 fps (probe) — angka FPS sebenarnya diukur fase 8.

Fase 5 menambah (semua PASS, dua run berturut-turut):

- **W28–W29 masuk mode**: tombol Bangun → `build().active/grid` true, katalog 11 tipe klik-able; pilih warung → ghost mengikuti hover, petak (0,0) `hoverOk=true` (deterministik: kamera di-reset dulu — suite fase 4 meninggalkan zoom di clamp).
- **W30 validasi merah**: hover petak jalan (4,0) → `hoverOk=false`.
- **W31–W32 konfirmasi & batal gratis**: klik petak → kartu konfirmasi (`Rp 33,0 jt` = openCost warung×rent 1,1, energi 20, kas setelah `Rp 625.351.013`, petak (1,1)); Batal → tanpa charge apa pun (kas/energi/bisnis identik), mode tetap aktif.
- **W33 charge atomik + tanpa rebuild**: Bangun sekarang → kas −33 jt (HUD langsung `Rp 625.351.013`), energi 100, bisnis ke-7 id `x266`, berita teratas; entitas di (0,0) tanpa rebuild scene; TERPILIH + panel `Warung Nasi Sukamaju`; minimap 4→5 titik, header `5 / 11`; **animasi konstruksi berjalan (spawning true) lalu selesai (0,45 dtk, placed=1)**; mode tetap aktif seperti `kconfirm` legacy.
- **W34 screenshot mode bangun** `build/world-v3-build.png` 1280×720 (264 KB) tanpa error; keluar via Escape (batal gratis).
- **W35–W36 kebijakan save**: profil segar (demo fixture) → localStorage TETAP KOSONG, `save()` origin `fixture`/0 tulisan; seed save VER 3 → reload origin `local`, bangun → localStorage terbarui (kas 625.351.013, bisnis 7, uid 267, petak {0,0}, stempel `saved {d:62,h:0}`) — save pemain asli tidak pernah ditimpa demo.

Fase 5 subsistem 2 menambah (semua PASS, dua run berturut-turut; melanjutkan state W36 — save pemain termuat, warung dibangun, kas 625.351.012,92, energi 100):

- **W38 upgrade nyata**: pilih resto (petak 3,4) → tombol Upgrade bar bawah mendarat di tab Ringkas dengan `"Upgrade ke Lv 5 · Rp 132 jt · 10 energi"`; klik → charge atomik kas −132 jt (HUD langsung `Rp 493.351.013`), energi 90/120, panel `Lv. 5`, pesan `"Resto Ayam Sukamaju naik ke Lv 5."`, **news tak bertambah** (upbiz legacy memang tanpa news).
- **W39 kelola stok resto** (tab Inventaris, padanan stockmodal legacy): target tampil 350 (dihitung ulang saat upgrade); `Target +50` → 400 (clamp legacy); toggle beli otomatis → `Mati`; `Beli 200 porsi supplier · Rp 2,1 jt` → kas −2.102.200 (HUD `Rp 491.248.813`), stok 110→310.
- **W40 pabrik (kota lain, panel tanpa fokus kamera — jujur "di luar kota ini")**: `Jeda produksi` → tombol jadi `Lanjutkan produksi` (pause legacy, tanpa biaya), lanjut kembali; 3 resep klik-able, pilih `ag` → `"Resep Pabrik Cirebon: ayam goreng"` + baris aktif.
- **W41 promosi kopi**: `"Jalankan promosi · Rp 2,0 jt · 10 energi"` → kas −2 jt (`Rp 489.248.813`), energi 80/120, status `"Aktif · 24 jam lagi"`; klik kedua ditolak tanpa biaya (`"Promosi masih berjalan."`, kas identik).
- **W42 upgrade aset**: pilih gudang (petak 3,2) → `"Upgrade aset · Rp 120 jt"` → kas −120 jt (`Rp 369.248.813`), `Lv. 3`, kapasitas 36.000 kg.
- **W43 localStorage akhir**: resto lv5 inv 396 jt target 400 stok 310 auto mati; kopi promo 24; pabrik resep ag (paused kembali false); gudang lv3 inv 280 jt; `today.capex` 285 jt vs `today.exp` 4.102.200 terpisah; ecat Pemasaran 2 jt + Bahan Baku 2.102.200; tulisan save 10 (setiap aksi sukses sekali).
- **W37 penutup**: 0 error halaman/konsol sepanjang suite fase 5 subsistem 1+2.

Fase 5 subsistem 2 lanjutan menambah (semua PASS, dua run berturut-turut; melanjutkan state W43 — save pemain termuat tulisan 10, kas 369.248.812,92, gudang x23 lv3 di (3,2) & terpilih, resto x1 lv5 inv 396 jt di (3,4)):

- **W44 Pindah aktif**: tombol bar bawah (dulu nonaktif jujur — W24 kini menguji aktif) → mode nyala, grid menyala, panel `Pindah` dengan chip 3 sub-mode + teks instruksi legacy `'Ketuk bangunan yang mau dipindah.'`.
- **W45 pilih & ghost**: klik gudang (3,2) → terpilih, panel `'Gudang Distribusi' + 'Ketuk petak kosong untuk memindahkannya.'`; hover (5,5) → `hoverOk=true` (ghost = sprite bangunan terpilih, bukan tipe katalog); hover petak jalan (4,0) → merah; screenshot `build/world-v3-move.png` 1280×720 tanpa error.
- **W46 pindah NYATA tanpa rebuild**: klik petak terisi (kopi x2) → **tolakan legacy** `'Petak tujuan harus kosong dan bukan jalan.'` (bukan pilih ulang — persis v2.js 214), gratis; klik (5,5) → gudang pindah: localStorage tile {5,5}, entitas scene di (5,5), **sprite Pixi benar-benar digeser (x 450, y 431, zIndex 10500)**, titik minimap pindah ke (450,400), **`sceneCheck().equal=true`** (model hidup ≡ `buildCityScene` segar — dekorasi petak lama tumbuh lagi & dekorasi tujuan dibuang tanpa rebuild), ring seleksi mengikuti, tulisan save 10→11, mode tetap aktif seperti legacy.
- **W47 rotasi**: chip Rotasi → klik resto → `flip=true` tersimpan, **sprite `scale.x` negatif (−0,535)**, paritas model utuh, tulisan save 12; klik lagi → `flip=false` kembali (toggle murni), tetap gratis.
- **W48 jual**: chip Jual → klik gudang → **aset ditolak jujur** `'Aset properti tidak bisa dijual dari sini.'` tanpa biaya; klik resto → **kartu konfirmasi** `'Jual Resto Ayam Sukamaju?' · 'Kamu menerima Rp 198.000.000' · 'Karyawannya akan jadi belum ditugaskan.'`; Batal → gratis (bisnis tetap 7, tulisan save tetap 13, tanpa berita); konfirmasi → kas **+198 jt → `Rp 567.248.813`**, bisnis 7→6, **3 karyawan x7/x8/x9 lepas** (x10 tetap di kopi), berita teratas `'Resto Ayam Sukamaju telah dijual.'` (29+1+1=31), entitas 5→4 + minimap 4 titik tanpa x1, `sceneCheck().equal=true`, mode tetap aktif, tulisan save 14.
- **W49 keluar mode**: Escape → mode mati; localStorage final: gudang (5,5), resto hilang (bukan milik lagi), tulisan save 14.
- Catatan flake jujur: satu run pertama gagal 1 cek timing blok W1–W19 saat mesin baru keluar `vite build` (kelas headless-rAF KNOWN-ISSUES #28); tiga run berikutnya hijau penuh 78/78 — disiplin dua-run-berturut tetap terpenuhi.

Fase 5 subsistem 3 menambah (semua PASS, dua run berturut-turut 86/86; blok angka-eksak W14–W49 kini berjalan di atas jam dunia DIBEKUKAN + state fixture murni via `loadState` karena ekonomi kini hidup — tombol kecepatan pindah ke blok ekonomi W55):

- **W50 boot fixture segar**: origin=local, hari 62, k jam dunia berjalan sebelum freeze (jam tertutup, kas tetap 658 jt).
- **W51 paritas browser≡node**: fixture+48 jam di browser (localStorage) ≡ modul esbuild di node, **identik JSON** (hari 64 jam 0, rollover 2, kas 678 jt).
- **W52 stempel save jam-nyata**: `saved {d:64, h:0}` ≡ clock hari 64 00:00 (tulisan save 2) — KNOWN-ISSUES #29 diverifikasi selesai.
- **W53a jam dunia menggerakkan ekonomi**: +2 jam → `today.inc` 0 → 4.571.839 (kas 678 → 680 jt). *(Dikeraskan pada fase 6 subsistem 1: poll-sampai-≥2-jam mengganti tidur tetap 2600 ms — dt ticker dijepit 100 ms/frame + headless 8–12 fps saat mesin berbeban pernah membuat +1 jam gagal-palsu 3/3 run; asersi tidak berubah, angka run hijau identik.)*
- **W53b angka berjalan HUD/panel**: kas `Rp 678.202.754` → `Rp 679.678.891` · pendapatan panel Keuangan `"Rp 0"` → `"Rp 4,6 jt"`.
- **W53c kartu ringkasan hidup**: laba kepala `"Rp 0"` → `"Rp 1,5 jt"` + isi mengikuti.
- **W54 jeda membekukan ekonomi**: kas/inc/jam beku (681 jt, inc 6.459.759 → 6.459.759) — aktor+jam+ekonomi diam bersama (semantik fase 4 diperluas).
- **W55a 4x**: jam +5 dalam 1,2 dtk (≥4) — ekonomi ikut 4x (`today.inc` 18 jt).
- **W55b jeda**: jam beku (0→0, `paused=true`).
- **W55c 1x kembali berjalan** (+1 jam).
- **W56 tanpa error halaman/konsol sepanjang suite** (termasuk ekonomi hidup).

Fase 5 subsistem 3 langkah 2 menambah (semua PASS, dua run berturut-turut 98/98; mulai dari `loadState` fixture murni + jam dibekukan hari 62 jam 6 supaya angka eksak deterministik — jendela kirim 07–20 belum mulai, pabrik/ternak sudah buka):

- **W57 panel Logistik dari bar bawah**: judul Logistik; 4 baris armada semua rusak jujur (`Servis Rp 6,0 jt`/`Rp 5,4 jt`/…) + 3 tombol beli katalog (`Beli Kurir Motor · Rp 12,0 jt`, `Pickup · Rp 35,0 jt`, `Truk Box · Rp 120 jt`); rute x1 status `Armada rusak`, `Faktor jarak 1x · stok 110 / 290 porsi · Rp 239/porsi` (logCost legacy 260×0,92); `#live-deliv` 0 kiriman (jujur: belum ada pengiriman).
- **W58 servis armada NYATA** (`servis` game.js 683): klik Servis truk x19 → kas −6 jt (HUD `Rp 652.351.013`), cond 0→100, `today.serv` 1, TANPA energi/capex/news; tombol jadi `Prima` nonaktif jujur; localStorage `ecat.Logistik` 6 jt.
- **W59 beli armada NYATA** (`buyveh` 684): Kurir Motor → kas −12 jt (`Rp 640.351.013`), armada 4→5 cond 100, CAPEX 12 jt terpisah dari exp Logistik.
- **W60 optimasi rute NYATA** (`route` 685): kas −2 jt (`Rp 638.351.013`), energi 110, routeOpt 7 → **biaya kirim baris rute Rp 239→Rp 191/porsi** (×0,8); tombol `Optimasi aktif · 7 hari lagi` nonaktif jujur.
- **W61a ekonomi mengirim NYATA**: `simHours` jam 6→21 → truk terkirim hari ini 79 kg (`today.moved` 79,35 ≡ 529 porsi ×0,15) — gudang benar-benar kosong ke resto.
- **W61b kurir per pengiriman NYATA**: x1 4–6 kiriman (muatan bervariasi — subset visual dari 529 porsi sim, MAX_VEH/portal, lihat KNOWN-ISSUES #37), gudang x23 kiriman produksi/panen; `ops.cargo` tercatat per target saat bongkar muat.
- **W61c baris hidup panel**: muatan terakhir `"40 porsi · 20:00"` + status `"Jeda malam · jalan 07:00"` + kiriman diterima `"21 kiriman"` (2 Hz, tanpa rebuild DOM).
- **W61d screenshot logistik nyata** `build/world-v3-logistics.png` 1280×720 — panel krem + dunia terlihat (verifikasi PIL: 45.317 warna, area dunia 867 sampel warna ≠ kosong).
- **W62 localStorage stempel aksi armada**: fleet 5, truk cond 100, serv 1, routeOpt 7; jam live 21 ≡ state (save event-based — aksi + rollover, seperti legacy).
- **W63 tanpa error halaman/konsol sepanjang suite** (termasuk logistik nyata).
- Catatan: W11 (fase 3) kini menguji pelanggan saja — kurirnya pindah ke W61 karena armada fixture rusak semua → tidak ada kurir tanpa pengiriman nyata (jujur, bukan regresi).

Fase 5 subsistem 3 langkah 3 menambah (semua PASS, dua run berturut-turut 109/109; boot W36/W50 kini memakai lastTs segar supaya tawaran offline tidak mengganggu blok angka-eksak lama):

- **W64 demo fixture jujur tanpa tawaran**: hapus localStorage → boot demo → `origin=fixture`, modal offline tidak pernah terbuka (demo tidak pernah menulis save — klaimnya tak bisa dijamin sekali).
- **W65a tawaran otomatis saat boot**: seed save pemain dengan lastTs 26 jam nyata → reload → modal "Selamat datang kembali" otomatis; teks legacy persis (`52 menit`, `24 jam game (batas maksimal 24 jam)`, `1 jam game per 2 menit nyata`, `berhenti lebih awal kalau kas habis`); `pending=24` (clamp).
- **W65b PARITAS browser≡node**: SATU evaluate (jenda + `loadState` fixture murni + klik klaim — deterministik penuh tanpa ticker jam di antara) → **localStorage ≡ `runOffline` node atas fixture sama, byte-per-byte** (hari 62→63, kas 668.490.054,73, tulisan save 1 — stempel saved/localAt/lastTs dilucuti sebelum banding).
- **W65c laporan ≡ node + seluruh KPI spec §Idle**: `offline().report` ≡ `runOffline` node JSON kanonik; modal "Hasil saat offline" memuat Jam diproses 24 · Perubahan kas `+Rp 10.139.042` · Pendapatan `Rp 38.243.141` · Pengeluaran `Rp 28.104.099` · Laba bersih · 969 pelanggan · Produksi 776 kg/unit · 16 kiriman · 141 kg · 405 tak terlayani · 0 jam stok habis.
- **W65d jam dunia mengikuti hasil klaim**: clock hari 63 jam 0 ≡ state (lockstep dipulihkan), jenda tetap, HUD `Rp 668.490.055` segar.
- **W66 anti-duplikat**: reload setelah klaim → tanpa tawaran (`pending 0`), localStorage = hasil klaim hari 63.
- **W67 anti-refresh-exploit**: seed lastTs tua lagi → tawaran muncul → tutup via ✕ → lastTs TIDAK tersentuh → reload → tawaran MUNCUL LAGI (menutup ≠ klaim, hak tetap).
- **W69a KEMBALI tanpa reload** (KNOWN-ISSUES #34): patch sisi browser (`document.hidden` + dispatch `visibilitychange` nyata — cara browser memberi tahu app) + handler asli → setelah "lama tersembunyi" (lastTs beku 26 jam) tawaran otomatis clamp 24.
- **W69b kembali tanpa waktu pergi** → tanpa tawaran (`offer` no-op h<1).
- **W61b kini deterministik**: x1 6 kiriman/308 porsi + gudang 15 kiriman/210 (antrean kurir tertunda fase ini — dulu 0/13 di run sial, lihat KNOWN-ISSUES #37).
- **W70 tanpa error halaman/konsol sepanjang suite** (termasuk offline report + rekonsiliasi visibility).

Fase 5 paritas penuh menambah (semua PASS, dua run berturut-turut 124/124; jam tetap dibekukan + state fixture murni via `loadState` → angka eksak):

- **W71a tab Harga resto** (btab harga legacy game.js 414): slider `#pslider` 70..150 step 5 @100, harga jual `#pv` "Rp 22.000" (ref 22.000 × menu p=1), pengaruh permintaan `#pd` "100%", margin resto `#pm` **"stok"** (quirk tampilan legacy disalin + didokumentasikan).
- **W71b geser slider ke 125** (event `input`, tanpa re-render): `#pv` "Rp 27.500" + `#pd` "70%" (priceF 0,8^1,6) live, `b.price` 1,25 TERSIMPAN di localStorage, **gratis** (kas tetap).
- **W72a baris item menu** (btab menu game.js 411): ori/geprek pill "Tersedia", paket "Rp 5,0 jt" + madu "Rp 8,0 jt" aktif (req 1 ≤ res.menu fixture 1), keluarga nonaktif jujur + teks "butuh riset Pengembangan Menu Lv 2", efek tercantum ("Menu dasar", "Permintaan +8%").
- **W72b beli paket NYATA** (buymenu game.js 665): kas −5 jt → `Rp 653.351.013`, CAPEX 5 jt, inv 269 jt, menu `['ori','geprek','paket']`, teks toast legacy; **harga jual ikut pengali menu** → `Rp 30.800` (×1,12).
- **W72c beli madu** (req 1 terbuka): kas −8 jt → `Rp 645.351.013`, inv 277 jt, menu 4, harga jual `Rp 33.264` (p 1,12×1,08) — interkoneksi menu↔harga jujur terlihat.
- **W72d screenshot harga nyata** `build/world-v3-pricing.png` 1280×720 (verifikasi PIL: 44.806 warna, cream `#F7F4EE` panel + langit dunia `#dbe9ef` hadir).
- **W73a–d jadwal operasional** (hoursmodal game.js 675 + change 736): select buka 10/tutup 22 + teks modal legacy; buka 12 → `[12,22]` tersimpan; **tutup 8 ≤ buka 12 → dipatok 13** persis penyesuaian legacy, select ikut mundur; hreset → `[10,22]` + pesan hijau.
- **W74a–c penugasan karyawan** (staffmodal/massign game.js 668-669): 12 baris toggle, kepala "Resto Ayam Sukamaju: 3/4 slot terisi. Peran cocok: Koki, Pelayan, Kasir."; lepas Pak Bowo → `biz null` tersimpan + teks toast jalur select legacy, tombol berubah "Tugaskan"; rotasi Mbak Ayu + Mas Yoga mengisi slot 4/4 → tombol "Tugaskan" berikut **nonaktif jujur** (slot penuh), kas/energi tak tersentuh.
- **W75 stempel akhir paritas**: localStorage price 1,25 · menu 4 (paket+madu) · inv 277 jt · jadwal [10,22] · x7 lepas + x18/x11 di resto · capex 13 jt · HUD `Rp 645.351.013`.
- **W76 tanpa error halaman/konsol sepanjang suite** (termasuk harga/jadwal/menu/penugasan paritas).

Fase 5 sapu sisa alur panel menambah (semua PASS, dua run berturut-turut 147/147; jam tetap dibekukan + state fixture murni via `loadState` → angka eksak; pelatihan membakar RNG LCG seeded):

- **W77a seksi SDM** (vSdm legacy 456-469): 12 baris tim klik-able, KPI `12 / 16` (maxStaff ops Lv 2), 5 kandidat label `Rekrut Rp 330 rb/210 rb/270 rb` (3× gaji) aktif.
- **W77b kartu detail Pak Bowo**: Koki · Lv. 5 · gaji `Rp 155.000 / hari`, tombol `Pelatihan · Rp 2,5 jt · 8 energi` / `Naik level · Rp 10,0 jt` / `Berhentikan`, teks syarat rata-rata 75.
- **W78 rekrut Pak Udin NYATA** (`hire` 687): kas −330 rb → HUD `Rp 658.021.013`, `today.exp` 330 rb ecat Gaji, staff 13 / kandidat 4, teks toast legacy, TERSIMPAN.
- **W79a pelatihan NYATA** (`train` 688): 2,5 jt exp Pelatihan ke slot resto x1, energi 112/120, **statistik LCG deterministik [85,95,90]→[90,95,90]**, `today.train` 1 (umpan misi d2).
- **W79b naik level NYATA** (`lvlstaff` 689): avg 91,67 ≥ 75 → 10 jt exp Pelatihan, Lv 5→6, gaji ×1,12 → 175 rb, TANPA energi, teks toast legacy.
- **W79c/d kartu konfirmasi berhentikan** (`confirmM` 690): teks `Berhentikan Pak Bowo?` + `Pesangon Rp 875.000 dibayar sekarang.` (5× gaji BARU) — state belum tersentuh; batal GRATIS: localStorage byte-identik, kartu hilang.
- **W79e konfirmasi NYATA** (`fire` 690): pesangon 875 rb exp Gaji (ecat 1.205.000), staff 13→12, HUD `Rp 644.646.013`, TERSIMPAN.
- **W79f PARITAS browser≡node**: seluruh rantai SDM (rekrut→latih→naik level→berhentikan) direplikasi modul murni node atas fixture sama → **state JSON kanonik identik penuh** termasuk seed RNG 688937876 & statistik kandidat utuh.
- **W79g screenshot SDM nyata** `build/world-v3-office.png` 1280×720.
- **W80a seksi Riset** (vRiset 496-504): poin 7.200, lab menganggur "—", 7 baris klik-able, detail Otomatisasi Lv 2→3 `Rp 13,0 jt`/`12 jam`/`750`, tombol `Mulai riset · 15 energi`.
- **W80b riset Franchise terkunci JUJUR** (resLocked 495): pill `Butuh Manajemen Operasional Lv 3` (ops 2<3), tombol nonaktif persis vRiset legacy.
- **W80c mulai riset NYATA** (`dores` 697): 13 jt exp Riset, poin 7200→6450, energi 105/120, lab 12 jam `Sisa 12 jam`, tombol berubah nonaktif `Lab sedang dipakai`.
- **W80d percepat riset NYATA** (`rushres` 698 + `finishRes` 200): 48 permata (3625→3577), res.auto 2→3, lab legang, berita good di kepala + umpan panel `Lv 3/5`.
- **W81a seksi Misi** (vMisi 540): KPI `Siap diklaim 3` = tepat m8/a1/a2 (konsisten hud.test), tombol Klaim aktif ketiganya, 17 lainnya nonaktif jujur.
- **W81b klaim m8 NYATA** (`claim` 701): +200 permata dan +20 jt LANGSUNG → HUD `Rp 678.351.013`, `today.inc` 0 (buku tak tersentuh), claimed permanen, teks toast legacy.
- **W81c klaim a1+a2 beruntun**: gems 3625→4175, `Siap diklaim 0`, pill `Diklaim` 3×, XP 14.088,53 tanpa level-up (aturan addXp legacy).
- **W82a blok pinjaman legacy** (vKeuangan ftab pinj 480): `Rp 40.000.000` berjalan · bunga `Rp 32.000/hari` · plafon `Rp 491 jt` · Pinjam 10/25/50 jt aktif · Bayar 10/25 + Lunasi semua aktif.
- **W82b pinjam 10 jt NYATA** (`loan` 691): utang 40→50 jt, kas +10 jt → `Rp 688.351.013`, buku TIDAK tersentuh (inc/exp 0).
- **W82c cicil 25 jt NYATA** (`repay` 692): utang 50→25 jt → `Rp 663.351.013`, dibayar LANGSUNG — buku pengeluaran tetap 0 (bukan exp).
- **W82d lunasi semua NYATA**: utang 25 jt → 0 → `Rp 638.351.013`, Bayar/Lunasi kini nonaktif JUJUR.
- **W83 stempel akhir localStorage**: gems 4175 · claimed m8/a1/a2 · utang 0 · res.auto kembali 2 + rp 7200 (loadState segar W81) · staff 12 murni · kas `Rp 638.351.013`.
- **W84 tanpa error halaman/konsol sepanjang suite** (termasuk aksi perusahaan SDM/riset/misi/pinjaman).
- **W85–W93 fase 6 gerbang akun** (browser nyata, dist-v3, lingkungan TANPA API — jalur tamu & galat yang diuji; login/daftar E2E di test:auth blok G):
  - **W85** gerbang di boot bersih sebelum dunia: masuk/daftar/lupa/tamu + ingat-saya aktif + TANPA tombol tutup (boot memaksa pilihan).
  - **W86** banner jujur "Server tidak terjangkau" + tombol tamu tetap hidup.
  - **W87** login saat server statis menjawab non-JSON → galat kontrak "Respons server bukan JSON yang sah." + gerbang tetap terbuka + **TANPA sesi tertulis (anti fake-auth)**.
  - **W88** pilihan tamu TERSIMPAN (`prefs.guest`) — pemain tamu yang kembali tidak dihalangi gerbang.
  - **W89** reload → gerbang TIDAK muncul lagi, dunia langsung hidup.
  - **W90a/b** dunia berjalan sebelum blok akun + popover pengaturan tamu: "Masuk / daftar akun" · pill "Tamu" · tanpa tombol keluar · hook `__W3.auth()` mode=guest.
  - **W91** gerbang overlay di atas dunya hidup: "Lanjut sebagai tamu" + popover tertutup + dunia DIJEDA otomatis.
  - **W92** Escape menutup: dunia LANJUT (jeda sebelumnya dipulihkan) + tetap tamu + HUD hidup.
  - **W93** nol error halaman/konsol sepanjang suite (termasuk gerbang akun).
- **W94–W101 fase 6 subsistem 2 cloud save** (mock API in-page `addInitScript` per kontrak `docs/BACKEND.md`, aturan PUT salinan `server/src/app.js`, di-seed lintas reload — atas progres tamu NYATA hasil suite; blok W85–W87 tetap jujur TANPA API):
  - **W94a/b** mock API hidup: health terjawab → tanpa banner offline; daftar+login akun baru + save tamu nyata + cloud kosong → tawaran MIGRASI (Hari 62 asli + username).
  - **W95a/b** migrasi sukses: `putSave` base 0 → v1 · key akun = progres tamu · **key tamu TIDAK dihapus** · meta v1 · hook `__W3.cloud()` synced v1; popover: identitas + baris sinkron "tersinkron · versi 1" + pill Tersinkron + tombol Simpan/Muat hidup.
  - **W96** Simpan ke cloud NYATA: `putSave(base=1)` → v2 · meta v2 · status "versi 2".
  - **W97** push OTOMATIS rollover (dunia 4x): PUT tambahan tanpa klik · versi cloud naik ≥3 (poll-until).
  - **W98a/b** reload dengan sesi dipulihkan + cloud v7 > meta → modal "Ada simpanan cloud yang lebih baru" (Hari 500) → pakai cloud → dunia boot Hari 500 · **key cadangan = lokal lama (never delete progress)** · meta v7.
  - **W99a/b** push basi (meta 7 vs cloud 9) → 409 → modal "Simpanan cloud berubah" — bukan penimpaan diam-diam → pilih browser → `putSave(base=9)` v10 · data cloud = lokal · meta v10.
  - **W100** server mati → pill Offline + "server tak terjangkau" · **meta tetap v10 (anti fake-sync)**.
  - **W101** nol error halaman/konsol sepanjang suite (termasuk cloud save + migrasi tamu + konflik).
- **W102–W105 fase 6 subsistem 3 profil & pengaturan** (mock API in-page yang sama diperluas PATCH `/api/me` + POST `/api/me/password` salinan aturan `server/src/app.js` + login menghidupkan sesi lagi setelah revokasi):
  - **W102** ganti nama perusahaan NYATA (rename legacy): modal terisi nama lama + maxlength 28 → Simpan → HUD `#hudname` + baris popover + localStorage key akun semuanya `PT Suka Maju Nusantara` (save kebijakan fase 5).
  - **W103** ganti nama tampilan NYATA: PATCH `/api/me {displayName:"Budi Sang Juragan"}` → hook `auth()` + baris popover + seed mock (lintas reload) mengikuti respons server.
  - **W104** currentPassword salah → pesan EKSAK server "Password saat ini salah" · modal tetap terbuka · **sesi TIDAK dibersihkan (401 bisnis ≠ 401 autentikasi)** · prefs tamu tetap kosong.
  - **W105a** ganti sandi sukses: kontrak "semua sesi dicabut" → sesi klien terhapus · prefs tamu dibersihkan (boot = GERBANG, bukan diam-diam tamu) · flush live→disk mempertahankan nama baru.
  - **W105b** login ulang dengan sandi BARU (sandi lama dicabut server): dunia boot sebagai akun · status cloud TERSINKRON pada versi nyata tanpa modal konflik (v11 = save v11, meta sepakat, versi hanya pernah naik ≥10) · nama perusahaan + tampilan hasil flush tersimpan.
- **W106–W108 fase 6 subsistem 4 leaderboard** (mock API in-page diperluas GET `/api/leaderboard` salinan aturan `server/src/app.js` — worth dihitung "server" atas `M.saves`; ekonomi DIBEKUKAN saat blok agar nilai save stabil):
  - **W106a** akun → klik rail Peringkat → GET `/api/leaderboard` nyata → status ok · total 3 (save rusak `u-rusak` jujur tak diranking) · **nilai KAMU = hitungan mock-server atas save terunggah 2068896153,053771 ≡ kalkulasi node eksak** · `meRow.src='server'`.
  - **W106b** tampilan: 12 baris (9 NPC + 2 pemain + KAMU `.on` disorot) · KPI `#7` (posisi gabungan legacy lbAll, dihitung node dari rivals + worth server) · `Rp 2,07 M server` pill · catatan "dihitung SERVER" · tombol "Muat ulang peringkat server".
  - **W107** muat ulang saat server mati (`M.dead`) → pesan merah "gagal dimuat: Tidak bisa terhubung ke server" + **data terakhir TETAP tampil (12 baris, dilabel basi)** — tidak pernah daftar karangan; hidup lagi → ok.
  - **W108** tamu jujur (hapus sesi + reload → gerbang → "Lanjut sebagai tamu") → **NOL panggilan /api/leaderboard** · 10 baris (9 NPC + KAMU lokal) · KAMU = worth save tamu lokal (1699680436,959 ≡ kalkulasi node) · label "lokal" · ajangan "Masuk / daftar akun" · tanpa tombol muat ulang · rank #7 posisi gabungan.
- **W110a–W110c fase 6 penutup migrasi save lama** (save VER 3 PARSAL di key dasar: fixture minus seluruh field ternormalisasi + tipe armada tak dikenal + petak x1 dihapus + nama `PT Warisan Lama` Hari 77 + lastTs segar — audit membuktikan tidak ada format < VER 3 di sejarah repo, `git log -S 'const VER'`; ekonomi DIBEKUKAN agar nilai stabil):
  - **W110a** boot dari save parsal → dinormalkan `migrate()` legacy (fields urutan eksak `set,set.mute,set.vol,seed,wseed,tut,speed,fleet:1,tiles:1`) · **cadangan = byte ASLI** (`juragan-indonesia-v3:backup:migrate`) · key aktif tak ditimpa saat load · **dunia dari save PEMAIN (nama `PT Warisan Lama` · Hari 77), bukan fixture demo** · 4 entitas (x1 tanpa petak tetap dirender via ensureTiles).
  - **W110b** `simHours(24)` → rollover menulis **BENTUK TERNORMALISASI** ke key aktif (v3 · set.mute/vol · seed/wseed angka · tut step 1 · speed 1 · armada `pickup` · petak x1 kembali (3,4)) · cadangan tetap byte asli (never delete progress).
  - **W110c** save `v:2` versi asing → **ditolak jujur**: dunia fixture demo (Hari 62, nama fixture) · save v:2 BYTE-PERSIS tak tersentuh · tanpa migrasi · **nol tulisan** (paritas `start()` legacy).
- **W112a–W112i fase 7 subsistem 1 tutorial kontekstual** (ekonomi DIBEKUKAN agar determinisme penuh; tiap langkah maju lewat AKSI NYATA, bukan panggilan hook sintetis):
  - **W112a** kartu boot fixture step 1 → `"Tutorial (2/9) · Atur stok restoran"` · tombol Lewati · **klik dunia TEMBUS terbukti**: kartu `pointer-events none`, tombol `auto` (dunia tetap interaktif di bawah kartu).
  - **W112b** BANGUN warung NYATA di (0,0) (mode Bangun → katalog → petak → konfirmasi) → langkah build 0→1 · gems +20 · toast TEKS LEGACY `"Tutorial 1/9 selesai, +20 permata"` · kartu lanjut ke langkah stock.
  - **W112c** Lewati (tutskip game.js 717) → `skip=true` kartu hilang, **kemajuan tetap step 1** (tidak direset).
  - **W112d** Ulangi tutorial dari popover pengaturan (tutreset game.js 718) → replayable: step 0 · skip hilang · kartu `"Tutorial (1/9)"` · toast legacy `"Tutorial dimulai ulang"`.
  - **W112e** slider harga NYATA (event input #price, tab Harga resto) → langkah price 3→4 · gems +20 · gratis (pola W71).
  - **W112f** kamera (perluasan spec): **reset programatik (animate) TIDAK memajukan** (step tetap 6) · SERET peta NYATA (mouse down→move→up) → langkah camera 6→7 — hanya INPUT pengguna yang maju.
  - **W112g** upgrade resto NYATA (bar bawah Upgrade → tombol aksi, resto → Lv 5) → langkah upe 7→8.
  - **W112h** toggle Beli otomatis NYATA (tab Inventaris) → langkah TERAKHIR: selesai 9/9 · kartu hilang · **berita penutup TEKS LEGACY di kepala** `Tutorial selesai. Selamat berbisnis, Juragan!` · gems +20.
  - **W112i** klaim offline NYATA atas save PEMAIN step 4 (lastTs 8 menit → 4 jam game; tawaran di boot; jeda dulu supaya tanpa save rollover liar) → langkah afk 4→5 · gems +20 · **TERSIMPAN di disk: `ls.tut.step=5` · tepat 2 tulisan** (urutan legacy `save()` → `tut('afk')` + satu save kemajuan) · laporan offline tampil.
- **W113a–W113f fase 7 subsistem 2 mesin audio** (paritas node dibuktikan `tests/audio.test.js`; di sini yang diuji WIRING atas WebAudio chromium headless SUNGGUHAN — save pemain aktif hasil W112i = fixture bermute, cocok membuktikan urutan hidup-mesin):
  - **W113a** boot `mute:true` → **mesin TIDAK pernah dibuat sebelum gesture** (`live=false` · gains null · resumes 0) — autoplay dihormati sejak boot (padanan pointerdown game.js 739).
  - **W113b** unmute lewat baris popover NYATA (A_ACT.mute 719: toggle → bila membunyikan auInit → auApply) → mesin hidup **DI DALAM handler klik** + gain node WebAudio ASLI `.18×.4/.12×.3/.25×.6` (float32 kuantisasi render-quantum — angka node nyata, bukan klaim) · **`set.mute:false` TERSIMPAN di save, bukan prefs** (#25 selesai) · pill `hidup`.
  - **W113c** respect autoplay: klik dunia nyata → ctx dibuat dalam gesture → `ctxState=running` (atau suspended + resume dicoba, hasil dilaporkan jujur — tidak dipalsukan).
  - **W113d** slider volume (vSet 571 + input data-vol 738): popover terbuka → nilai tersinkron dari save (40/30/60) · geser Musik→80 → `vol.mus=0.8` · gain musik `.12×.8` node asli · TERSIMPAN.
  - **W113e** sfx wiring: klik "Ulangi tutorial" → `tap` +1 + `ok` +1 (toast `"Tutorial dimulai ulang"` teks legacy) · tutreset tetap bekerja (step 5→0, kartu `(1/9)`).
  - **W113f** bangun warung NYATA atas save pemain → **`sfx('coin')` +1** (urutan kconfirm game.js 716) · toast kemajuan tutorial → ok +1 · tap ×3 (Bangun/pilih/konfirmasi) · warung TERSIMPAN (biz +1, tut 0→1, gems +20).
- **W114a–W114z2 fase 7 penutup — SAPU AKSI LEGACY TANPA TOMBOL v3 (#43; paritas node `tests/company|market|newgame.test.js`, ekonomi dibekukan supaya angka eksak)**:
  - **W114a/a2 toko permata dari chip ENERGI HUD** (padanan chipc gemshop game.js 369): KPI Permata/Energi segar · permata 50 < 60/100 → KEDUA tombol nonaktif jujur (tanpa sukses palsu) · Escape menutup tanpa aksi.
  - **W114b refill NYATA** (705): permata 3.625→3.565 (−60) · energi 40→120 penuh · HUD `"120 / 120"` · TERSIMPAN di localStorage · buku harian tak tersentuh (today.inc 0).
  - **W114c gem2cash NYATA** (706): permata −100 → 3.465 · **kas +Rp 10 jt LANGSUNG tanpa inc() — today.inc tetap 0** (persis legacy) · TERSIMPAN.
  - **W114d/e savenow 708**: baris popover + stempel padanan vSet 568 `"Terakhir: hari 62, 00:00"` · klik → save NYATA + toast `"Progres tersimpan"` + SATU tulisan.
  - **W114f katalog aset** (assetshop 693) seksi Bisnis: 6 tombol harga legacy (Hotel 90 jt · Gudang 100 jt · Lahan 60 jt · Mesin 45 jt · Inkubator 40 jt · Freezer 30 jt) · 3 aset dimiliki terdaftar.
  - **W114g beli freezer NYATA** (694): kas −30 jt CAPEX · aset ke-4 {freezer, Sukamaju, lvl 0, inv 30 jt} **TANPA petak (diisi ensureTiles boot berikutnya — persis legacy)** · tombol tetap aktif (bukan one).
  - **W114h beli GUDANG**: petak ditugaskan freeTile LEBIH DINI oleh lapisan aplikasi → **TAMPIL DI DUNIA TANPA RELOAD: entitas +1 · titik minimap +1 · tile tersimpan**.
  - **W114i beli mesin goreng** (one-untuk-semua hasM 66): kas −45 jt · tombol katalog jadi `"Dimiliki"` NONAKTIF jujur.
  - **W114j/k tombol mesin kartu pabrik/ternak** (padanan 429-430): pabrik `"Mesin otomatis terpasang"` nonaktif; **beli inkubator DARI baris unit ternak tetap di seksi Produksi (stopPropagation — klik tombol tidak ikut memilih bangunan)**.
  - **W114l franchise TERKUNCI** (vFranchise 545 — res.fr 0): pill `"Terkunci"` · 3 syarat (Lv 30 31/30 · ops 2/3 · fr 0/1) · KPI `"Rp 50 jt"` + `"5 mitra"`.
  - **W114m franchise TERBUKA** (loadState res.fr 1 → slot 5): KPI `"0 / 5"` · **baris jual = 15 kota terbuka, Sumatera Lv 40 jujur tidak dijual**.
  - **W114n jual lisensi Bandung NYATA** (703): mitra {bandung, hari 62, base 13.333.333} · **kas +50 jt lewat inc() `"Biaya Franchise"` KE BUKU** (beda claim) · berita good kepala · Bandung hilang dari daftar jual.
  - **W114o/p MISI m9 END-TO-END**: jual lisensi → **m9 "Jual franchise pertama" SIAP DIKLAIM** (KPI `"Siap diklaim 6"` — m5/d4 ikut terbuka oleh inc 50 jt ke buku) → **klaim NYATA +300 permata (3.625→3.925) · claimed.m9 tersimpan · pill "Diklaim"** — bukti tertutupnya misi yang di sim progression terbukti mustahil tanpa aksi ini.
  - **W114q–w pasar manual angka eksak** (678-682): label harga hari-62 eksak (bumbu 50 kg Rp 1,1 jt / 150 kg Rp 3,4 jt · daging Rp 2,7 jt) · beli bumbu −1.139.050 · **jual daging +2.330.775,49 ke slot ternak** · beli daging exp BUKAN capex · cadangan 250→300 · autoBumbu toggle TERSIMPAN + balik.
  - **W114x–z2 game baru** (709): modal label skenario vSet 569 EKSAK · konfirmasi confirmM EKSAK + catatan cadangan · **Escape = batal GRATIS save byte-persis tak tersentuh** · **FRESH SUNGGUHAN: cadangan `…:backup:newgame` = byte ASLI (48.969 B) · dunia baru hari 1 Lv 1 kas 120 jt permata 200 · resto stok 90 + Pak Bowo/Mbak Sari + pickup + gudang · kartu tutorial (1/9) · tanpa tawaran offline · save baru ter-mute**.
- Run segar pada `db6fe82`: **224/224 PASS DUA run berturut-turut** (W114a–W114z2 baru; run sebelumnya 196/196 dua run berturut pada `7d1d548`; 190/190 dua run berturut pada `d15d278`; 181/181 tiga run berturut pada `df04ca5`).

Fase 8 menambah (kebijakan iterasi pemilik 2026-12-01: **satu run hijau per iterasi**; rincian angka per blok di `docs/IMPLEMENTATION-STATUS.md` fase 8):

- **W115a–W115c subsistem 1** (224→227): hook `__W3.perf()` hidup dengan sampel frame NYATA (ring 64 dipoll penuh) + kejujuran otomasi webdriver (applied tetap penuh) + paksa level 0→densitas 0,3→pulih + resolution scaling res 2 backing=CSS×2 dunia tetap hidup.
- **W116a–W120 subsistem 2** (227→246): plugin pinch/decelerate terpasang + touch-action none + guard formulir + WASD/panah NYATA poll-until · klik-ganda petak/luar-grid+clamp/bangunan+terpilih + inersia MELUNCUR + pinch · **halaman mobile terpisah 390×844 isMobile+hasTouch boot gerbang→tamu**: peek/terbuka/ketuk-gagang/seret-kecil-vs-tutup/ketuk-ganda sentuh NYATA/target ≥40px/tanpa overflow + lanskap 844×390 + tablet 768×1024 + ponsel 360×800 & 430×932.
- **W121–W125 subsistem 3 PWA/IndexedDB** (246→251): manifest ter-link + dimensi ikon dibaca dari byte IHDR PNG nyata · SW `./sw.js` terpasang + halaman TERKENDALI + precache lengkap · cermin ditulis **IndexedDB Chromium asli** lewat rollover nyata byte-sama localStorage · key dasar dihapus → boot MEMULIHKAN + tulis-balik byte-IDENTIK · **OFFLINE (emulasi): reload dilayani SW cache → dunia boot + ekonomi MAJU offline + bar bawah hidup**.

Fase 9 menambah (251→**260**):

- **W126a–f QA tata letak vs referensi pemilik** (geometri DOM terprogram, 1280×720, dunia fixture jam siang): **a** HUD tiga zona (identitas kiri · kas+energi terpusat cx≈640 · jam/cuaca+bell+gear kanan, satu baris 54 px) · **b** rail kiri vertikal 10 seksi berikon+label + **badge merah peringatan** (fixture: logistik=1 armada rusak · sdm=1 · riset=1 · misi=1 — sumber `alertsOf` yang sama dengan lonceng) · **c** bar bawah TENGAH + **tombol Bangun aksen emas `rgb(220,195,151)` font-weight 700 h=36 px pertama** · **d** kartu `"Kinerja hari ini"` KIRI-BAWAH (x=164 kanan rail, atas bar bawah — tanpa tumpang-tindih) · **e** minimap KANAN-BAWAH + nama wilayah `"Kota Sukamaju"` · **f** dunia PRIMER: `elementFromPoint(tengah)=CANVAS` + tanpa scroll halaman.
- **W127 screenshot final** `build/world-v3-final-1280x720.png` (dunia hidup jam siang, aktor + ekonomi berjalan) + sanity piksel: HUD krem, area dunia tengah BUKAN krem.
- **W128 sweep SELURUH 9 breakpoint spec** pada halaman hidup yang sama (1920×1080 · 1440×900 · 1366×768 · 1280×720 · 390×844 · 360×800 · 430×932 · 768×1024 · 1024×768): dunia tetap dirender + HUD terisi + **overflow-x NOL di semua** + HUD desktop satu baris 54 px + HUD ponsel dua baris tertib ≤112 px + **screenshot final per ukuran disimpan** (`build/world-v3-final-<w>x<h>.png`, 9 file — artefak QA visual untuk pemilik).
- **W129 konsol bersih sepanjang QA visual + sweep** (fase 9 "console/network checks"): nol pesan baru.

## visualqa — statistik piksel screenshot vs referensi pemilik (baru fase 9, DI LUAR rantai — butuh PIL `.venv`)

`tools/visualqa.py` membandingkan `build/world-v3-final-1280x720.png` vs `docs/design/references/master-gameplay.png` SECARA TERPROGRAM (bukan klaim mata — angka di bawah adalah output nyata run fase 9; model tidak bisa melihat gambar, pembandingan subjektif tetap milik pemain atas screenshot asli):

- Keluarga palet resmi v3 (cream/surface/sage/dusty-blue/terracotta/gold/text ±48) terwakili pada KEDUA gambar; screenshot dunia (non-UI) mendominasi area tengah keduanya; lapisan HUD krem di strip atas keduanya. Angka persis per keluarga + 8 warna dominan: lihat output run (`docs/IMPLEMENTATION-STATUS.md` fase 9 mencatat ringkasannya).
- Batas jujur: statistik warna BUKAN pengganti penilaian estetika; kesesuaian susunan diverifikasi terprogram lewat W126a–f; fitur di gambar yang belum ada di game tidak dipalsukan (KNOWN-ISSUES #51).


## test:smoke — PASS (exit 0, `errors []`)

Dijalankan ulang pasca-migrasi data ke TS (fase 1) dan pasca-bersih-bersih legacy (fase 4, −137 baris kode mati + teks tutorial): perilaku tidak berubah — semua target klik test adalah view hidup, tidak ada yang menyentuh dasbor mati. Cakupan: gerbang akun (masuk sebagai tamu), 14 view NAV + `laporan` (via HUD beranda), semua tab (bisnis op/up/menu/harga/lap; keuangan sum/kas/lr/neraca/pinj; supply rute/sup/armada + servis; aset 4 kategori; event 3; misi 3; laporan over/biz/wil/eko), beli bisnis restoran baru (7 bisnis), riset, rekrut + pelatihan karyawan, tutup 40 hari lewat jalur internal `skipDay`, dan verifikasi node SVG kota tidak diganti saat refresh (regresi "preserve live SVG").

- Hasil 40 hari (mulai skenario Lv 24, Hari 15): Lv 24 → **31**, Hari 22 → **62**, kas Rp 185,6 jt → **Rp 622,6 jt**, tanpa error JS, tanpa elemen hilang.
- Durasi run ±6 detik (dari ±3 detik sebelum perbaikan; loop hari kini benar-benar mensimulasikan).

Perbaikan fase 0 pada test ini (regresi cakupan, bukan bug game):
1. Loop 40 hari lama no-op — tombol `skipday` hanya ada di markup dasbor legacy `p01` yang tidak lagi dirender; kini hari maju via hook `window.__T.skipDay()` (pola sama seperti balance test) dan tetap memakai jalur tutup-buku + modal asli game.
2. `[data-a=nav][data-v=laporan]` tidak pernah berhasil (laporan tidak ada di NAV); kini dituju dari tombol Laporan di HUD beranda.
3. Tab supply diklik sampai tab Supplier lalu mencari tombol servis (tidak ada di tab itu); urutan diubah rute→sup→armada lalu servis.
4. Test lama tidak menandai elemen hilang sebagai kegagalan; kini `missing` menaikkan exit code.

## test:balance — PASS (exit 0, angka identik dengan fase 0)

15 kombinasi (pasif/ekspansi/utang × 1/7/30/90/180 hari, seed 12345, syok harga daging+bumbu +25% di hari 20) + cek determinisme (seed 777 dua kali). Dijalankan ulang pada build fase 1: **semua 15 baris identik dengan tabel fase 0** — bukti pemindahan katalog ke modul TS tidak mengubah ekonomi sama sekali.

| strategi | hari | lv | kas (jt) | kekayaan (jt) | laba7 (jt) | bisnis | kasMin (jt) | stokHabis | stokNegatif | selisihKas |
|---|---|---|---|---|---|---|---|---|---|---|
| pasif | 1 | 24 | 198 | 1373 | 12,5 | 6 | 186 | 0 | 0 | 0 |
| pasif | 7 | 25 | 265 | 1417 | 11,3 | 6 | 186 | 0 | 0 | 0 |
| pasif | 30 | 29 | 547 | 1601 | 12,2 | 6 | 186 | 0 | 0 | 0 |
| pasif | 90 | 38 | 1142 | 2161 | 9,5 | 6 | 186 | 0 | 0 | 0 |
| pasif | 180 | 47 | 2021 | 3040 | 9,7 | 6 | 186 | 0 | 0 | 0 |
| ekspansi | 1 | 24 | 182 | 1370 | 12,5 | 7 | 171 | 0 | 0 | 0 |
| ekspansi | 7 | 25 | 228 | 1408 | 11,5 | 8 | 171 | 0 | 0 | 0 |
| ekspansi | 30 | 30 | 377 | 1544 | 12,8 | 12 | 171 | 0 | 0 | 0 |
| ekspansi | 90 | 39 | 613 | 2060 | 11,2 | 24 | 171 | 0 | 0 | 0 |
| ekspansi | 180 | 52 | 1065 | 2987 | 13,9 | 42 | 171 | 0 | 0 | 0 |
| utang | 1 | 24 | 190 | 1355 | 12,4 | 7 | 180 | 0 | 0 | 0 |
| utang | 7 | 26 | 128 | 1361 | 11,5 | 9 | 116 | 0 | 0 | 0 |
| utang | 30 | 30 | 52 | 1465 | 13,9 | 15 | 12 | 0 | 0 | 0 |
| utang | 90 | 40 | 53 | 1850 | 10,5 | 24 | 4 | 0 | 0 | 0 |
| utang | 180 | 54 | 48 | 2592 | 12,3 | 40 | 2 | 0 | 0 | 0 |

- `deterministik: true` (seed sama → hasil identik).
- Invariant terjaga: tidak ada stok negatif, tidak ada selisih kas per jam, tidak ada stockout tercatat pada seed ini.
- Catatan balancing (bukan kegagalan): strategi `utang` sengaja agresif — kas minimum menyentuh Rp 2–12 jt (hampir bangkrut tapi tidak negatif) dan tetap pulih; pantau di fase 7/9.

## test:save — PASS (baru, fase 1: kompatibilitas save lama)

Fixture `tests/fixtures/save-v3.json` (Hari 62, Lv 31, 6 bisnis, 12 karyawan, v:3) disnapshot dari build pra-migrasi (`471abd0`) SEBELUM katalog pindah ke modul TS — mewakili save pemain lama. Hasil run pada build fase 1:

- PASS — save v3 lama termuat (bukan newGame): v=3, hari 62.
- PASS — state termuat identik byte-per-byte dengan fixture (`JSON.stringify(S)` sama persis).
- PASS — `T/CURVE/MENU/REG/CITY` identik dengan snapshot pra-migrasi (`catalog-v3.json`).
- PASS — `skipDay` lanjut dari save lama: hari 62 → 63.
- PASS — `save()` round-trip: `localStorage "juragan-indonesia-v3"` terupdate (v=3, hari 63).
- PASS — save parsal (field `set`/`tut`/`seed`/`wseed`/`speed`/`komp`/`routeOpt`/`saved` dihapus, `set` tanpa `mute`/`vol`): `migrate()` mengisi default dan state inti utuh.
- PASS — save parsal tetap bisa main (hari 62 → 63).
- PASS — tidak ada error JS pada kedua skenario.

Catatan: butuh `url:'http://localhost/'` di JSDOM karena `localStorage` jsdom tidak aktif dari origin `about:blank` (game sendiri selalu try/catch untuk itu, jadi smoke/balance tidak pernah tersentuh).

Pembaruan fase 5 subsistem 3 — **akar masalah flake pra-existing ditemukan & diperbaiki** (KNOWN-ISSUES #19; diagnosis lama "timer 500 ms" SALAH): fixture parsal test menghapus field `komp`, padahal `migrate()` legacy tidak menormalkannya dan `randomEvent` menulis `S.komp[c]` tanpa guard → seed acak (dari `Math.random` di migrate) membuat ~6% run melempar `Cannot read properties of undefined (reading '<kota>')`. Dibuktikan scan 300 seed acak: 18 crash (termasuk `'sukamaju'`, `'gladong'`; pesan historis `'bandung'` fase 2 persis pola itu). Perbaikan: berhenti menghapus `komp` dari fixture parsal (bukan bagian kontrak migrate; save pemain asli selalu punya `komp` dari `newGame`) — **0/15 gagal setelah perbaikan**, `routeOpt` aman (`undefined>0` → false).

## test:world — PASS (baru, fase 2: model dunia + paritas legacy; 20 cek)

`tests/world.test.js` membundel `src/ts/world.ts` via esbuild in-memory (tanpa menyentuh build legacy), lalu menguji dua hal:

**A. Invarian model murni** (scene Sukamaju dari `save-v3.json`, hari 62 jam 0) — 12 cek PASS:
- 4 entitas (bisnis resto x1 petak (3,4), kopi x2 (2,4), aset gudang x23 (3,2), kos x24 (3,5)); kunci sprite/flip benar.
- Lebar sprite SPRW (gudang 130; resto/kopi/kos default 122) & posisi jangkar `tpos + (0, TH/2+6)`; z = i+j+0.5.
- 15 petak jalan (silang i=4 ∪ j=3), 64 petak total; `tileOk` menolak jalan/okupansi/out-of-range; `freeTile` mengembalikan petak valid.
- `pickAt` seleksi (petak x1 → x1; jalan/kosong → null); round-trip `tileFromPoint` semua 64 petak + tolak luar grid.
- Depth-sort z naik dengan offset entitas +.5 / pohon +.2 / lampu +.1; dekorasi seeded = 12 item sesuai rumus legacy.
- Tint malam jam 0: opacity .36, #253653; hujan sesuai `raining(62, 0, wseed)`.

**B. Paritas nyata vs renderer SVG legacy** (jsdom memuat `dist/index.html` + fixture, townslot beranda Sukamaju) — 8 cek PASS:
- 16/16 sprite statis legacy ditemukan di jangkar yang sama dengan model (posisi bawah-tengah & lebar cocok, toleransi 0,2 px).
- Bisnis legacy terbungkus `data-a=worldbiz data-v=<id>` yang sama dengan model.
- 64 polygon petak; tepat 15 jalan `#d8d1c4`; atribut `data-t` jalan==`isRoad` model; 14 marka dash 9 7 (persimpangan tengah tanpa marka).
- Overlay tint legacy == model (fill #253653, opacity .36).
- Klik termodifikasi: `tpos(3,4)` → `tileFromPoint` → `pickAt` memilih resto x1.

## test:actors — PASS (baru, fase 3: living world model murni; 20 cek)

`tests/actors.test.js` membundel `src/ts/actors.ts` via esbuild in-memory (tanpa menyentuh build legacy), env dikontrol langsung (`hour/rain/demand`), semua langkah dt tetap → deterministik penuh, tanpa flake timing.

**A. Graf jalan & pintu** — 7 cek PASS:
- Lane/trotoar = offset legacy persis (2.82/3.18/3.82/4.18 · trotoar 2.64/3.36/3.64/4.36); env fixture: jam 12 hujan + permintaan 1,1 (resto+kopi buka), jam 0 permintaan 0.
- 8 rute (4 lurus + 4 belok) selalu di petak jalan (sampling 200 titik/rute); belok masuk di lane asal & keluar di lane tujuan dengan arah benar; portal rute di luar grid.
- Pintu fixture: resto x1 & kopi x2 di trotoar selatan (door 5,0/4,8 · lane kurir H−), gudang x23 di utara (lane H+), kos x24 bukan target logistik, tile jauh dari jalan → null.
- Antrean: slot spacing 0,3 petak menjauhi arah datang.

**B. Simulasi deterministik** — 13 cek PASS (angka run nyata):
- Pra-isi kota hidup (4 kendaraan; pelanggan antre/dalam saat buka; malam 0 pelanggan); gerak maju 0,5 dtk; **dt terpecah (20×0,05) ≡ dt besar (4×0,25)** — epsilon FP 1e-6.
- Spawn/despawn 120 dtk model: 9 aktor pulang, 17 baru, MAX_VEH 9 terjaga.
- Car-follow: dua truk berjarak 30 px → gap minimum 30,0 px (tidak pernah < 15,5).
- Persimpangan: truk H berhenti (i 3,493) selama angkot V melintas kotak, tidak pernah masuk kotak saat V di dalam, lalu lanjut.
- Kurir per pengiriman NYATA (fase 5.3(2) — B7 ditulis ulang): `spawnDelivery` x23 80 porsi & x1 180 porsi → 240 dtk model: bongkar muat tercatat per target (delivered 1/1, cargo 80/180); **B7b tanpa pengiriman → NOL kurir bongkar muat** (timer dekoratif round-robin dihapus — aktor kurir kini non-dekoratif penuh).
- Pelanggan 240 dtk: served x1=18, x2=19; di dalam ≤ kapasitas katalog (¼ T.cap: resto 4, kopi 3); antrean gabungan pernah 6.
- Invariant posisi 240 dtk (sampling tiap 2 dtk): SEMUA kaki aktor di petak jalan (tidak menembus gedung), pejalan di strip trotoar (offset ≥ 0,3 dari tengah jalan, bukan di lane kendaraan).
- Malam 60 dtk: 0 pelanggan baru, spawn total 9 < ½ siang 23. Hujan: 12 sprite payung nyala (cerah 0), pejalan 2 < 3.
- Determinisme penuh: dua dunia dari seed sama + jadwal sama → snapshot identik.

## test:world:browser — PASS (fase 2: 7 cek + fase 3: 6 cek = 13)

`tests/world-browser.test.js` — chromium headless Playwright melayani `dist-v3/` via http lokal:

- W1 canvas PixiJS hidup (boot penuh ditunggu via hook uji `window.__W3` + readout fps numerik — HUD awal "— fps" tidak boleh lolos).
- W2 HUD: Kota Sukamaju, 4 bangunan / 12 dekorasi.
- W3 konteks WebGL aktif di canvas.
- W4 **klik mouse nyata di tengah petak x1 (koordinat via transformasi kamera `toScreen`) memilih resto x1** — panel `id x1 · petak (4,5) · sprite "resto" · z 7.5`.
- W5 zoom wheel dua arah tanpa error JS.
- W6 toggle Paritas SVG: 64 petak + 16 sprite tergambar dari model yang sama.
- W7 tidak ada error halaman/konsol.
- Screenshot `build/world-v3-sukamaju.png` (1280×720, 25.702 warna berbeda) diverifikasi piksel via PIL: warna rumput/jalan/marka ADA tepat setelah dikompensasi tint malam 36% (mis. rumput #bcd2a2 → rgb 134,154,134 dengan 3.463 hit sampel; marka #fffaf0 → 177,179,183).

Cek fase 3 (ditambahkan setelah W7, semua PASS):

- W8 aktor bergerak real-time: 8/8 aktor berpindah dalam 600 ms (gerbang delta-time ticker).
- W9 spawn/despawn portal: setelah `advance(45)` dtk model — 7 aktor hilang, 5 baru.
- W10 hujan ANIMASI: `setHour(12)` (hari 62, window hujan asli 10–13 dari rumus `raining`) → overlay hujan hidup, offset pola 6,1 → 16,6 (bergeser, bukan statis).
- W11 operasi non-dekoratif di browser nyata: resto x1 served 6 · antre 2; gudang x23 menerima 1 kiriman.
- W12 panel seleksi menampilkan operasi: "Pelanggan dilayani 6 · antre 2 · di dalam 1".
- W13 screenshot dunia hidup `build/world-v3-living.png` 1280×720 (212 KB), diverifikasi piksel: 2.911 warna sampel, piksel hujan `#9fb8d6` ADA (239 sampel ±toleransi), area kota 1.957 warna — bukan halaman kosong; 0 error konsol sepanjang fase 3.

## Yang belum teruji (jujur, bukan lulus)

- ~~Login/register Supabase online~~ → fase 6 memakai **backend sendiri** (`docs/BACKEND.md`, keputusan pemilik `782a33c`). Yang BELUM teruji: **jalur login/daftar/verifikasi/reset melawan server sungguhan** — blok G `tests/auth.test.js` SKIP jujur tanpa `TEST_DATABASE_URL` + Node ≥22 (VPS pemilik tak terjangkau, blocker #2). Jalur tamu + galat offline + kontrak mock-server TERUJI (A1–F1 + W85–W87).
- Cloud save versi-atomik + konflik + migrasi tamu + gerbang akun + profil/pengaturan (ganti nama tampilan, ganti sandi) + **leaderboard dihitung server (SEMENTARA, belum anti-curang — KNOWN-ISSUES #49)** + **migrasi save lama (fase 6 penutup)** — TERIMPLEMENTASI & teruji. **Leaderboard (`4eed8de`) TERVERIFIKASI melawan PostgreSQL 16 SUNGGUHAN** (`server/test/leaderboard.test.js` 5 cek, docker lokal + `TEST_DATABASE_URL`; suite server 37/40 cek DB nyata hijau — `client.test.js` 3 cek butuh Node ≥22, jujur tidak termuat di Node 20). Yang BELUM teruji: **jalur melawan server/DB VPS pemilik yang sesungguhnya** (auth/verifikasi/reset/save/leaderboard produksi) — blok G `tests/auth.test.js` + jalur produksi SKIP jujur (blocker #2); sisanya teruji melawan mock kontrak (`tests/auth.test.js` 29 + `tests/cloud.test.js` 39 + `tests/profile.test.js` 22 + `tests/leaderboard.test.js` 16 + `tests/migrate.test.js` 19 + `tests/tutorial.test.js` 15 + W85–W112).
- FPS rata-rata/jangka panjang dan **fps perangkat NYATA** — fase 8 subsistem 1 kini mengukur baseline regresi headless nyata (`npm run profile` → `docs/PERFORMANCE-REPORT.md`: 9 breakpoint + puncak 4x + A/B resolusi + hook `__W3.perf()` terverifikasi W115); TETAP belum teruji: pengukuran perangkat/GPU nyata (tidak tersedia di lingkungan ini — jujur tidak diklaim, spec "60 FPS mobile / 120 desktop" belum diklaim tercapai), drift memori sesi panjang, draw calls (Pixi v8 tanpa instrumentasi). ~~Sisa fase 8: kamera pinch/touch/WASD/double-click/inersia + bottom sheet mobile + potret/orientasi~~ → **SELESAI fase 8 subsistem 2 (W116–W120)**; offline PWA teruji lewat EMULASI Playwright + SW cache (W125) — perangkat fisik terputus tidak diklaim (KNOWN-ISSUES #50a).
- Akselerasi kendaraan berjenjang (kini rem instant v0 — KNOWN-ISSUES #21), tumbukan antar pejalan, rotasi bianglala/asap pabrik (butuh aset multi-frame — KNOWN-ISSUES #23).
- Mode bangun v3 sudah teruji browser nyata (W28–W37); alur Upgrade/Kelola nyata (upgrade bisnis/aset, promosi, jeda produksi, resep, target stok, autobuy, beli porsi) sudah teruji node + browser (W38–W43); **Pindah/Rotasi/Jual v3 sudah teruji node + browser (W44–W49)**; **ekonomi jam-nyata sudah teruji node+browser (W50–W56); logistik nyata (servis/beli/optimasi armada + kurir per pengiriman) sudah teruji node + browser (W57–W63); idle/offline report (rekonsiliasi waktu pergi + laporan + tawaran saat kembali — KNOWN-ISSUES #34 selesai) sudah teruji node + browser (O1–O10 + W64–W70); alur Kelola TERAKHIR (slider harga, item menu, jadwal operasional, penugasan SDM — KNOWN-ISSUES #33 tuntas) sudah teruji node + browser (M11–M14 + W71–W76); aksi perusahaan (rekrut/pelatihan/naik level/berhentikan, riset, klaim misi, pinjaman — KNOWN-ISSUES #41 TUNTAS) sudah teruji node + browser (C1–C14 + W77–W84)**; **tutorial kontekstual skippable-replayable (mesin salinan EKSAK legacy + 3 langkah perluasan spec di ekor + panggilan kontekstual afk/price/worker/build/expand/stock/hire — KNOWN-ISSUES #39 SELESAI) sudah teruji node + browser (K1–K8 + W112a–W112i dua run berturut-turut)**; **mesin audio sintetis sudah teruji node + browser (A0a–A6 + W113a–W113f dua run berturut-turut atas WebAudio headless nyata — KNOWN-ISSUES #25 SELESAI)**; **progression/balancing 1/7/30/90/180/365 hari sudah teruji node atas modul murni (PR0–PR10 dua run berturut-turut, hasil aktual di `docs/BALANCING.md`)**. Yang BELUM: mode kota legacy (`vKota` build/move/rotate/sell) masih di luar cakupan smoke test; **langkah tutorial `camera` di sim node adalah input yang DIMODELKAN — aturan input-only diverifikasi di browser (W112f), bukan di sim**; ~~aksi yatim legacy #43 belum punya tombol v3~~ **SELESAI fase 7 penutup** (toko permata/beli aset/jual franchise m9/pasar manual/reserve/savenow/newgame — W114a–W114z2); ~~kamera pinch/touch/WASD/double-click/inersia + bottom sheet mobile + potret/orientasi = sisa fase 8~~ **SELESAI fase 8 subsistem 2 (W116–W120)**; gelembung status bangunan + panah ganti wilayah dari gambar referensi = fitur yang pada milestone fase 9 jujur tidak dipalsukan, kini berspesifikasi resmi pemilik (KNOWN-ISSUES #51 + docs/VISUAL-QA.md P1-10/P1-9) = sisa pekerjaan fase 9.
