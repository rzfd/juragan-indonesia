# TEST RESULTS

Pembaruan terakhir: 2026-11-29 (Fase 3 — living world). Semua hasil di bawah adalah output nyata dari run pada commit fase terkait, bukan perkiraan.

## Lingkungan

- Node v20.18.2, jsdom ^24, typescript ^5.9, vite ^6.4, esbuild ^0.25, **pixi.js 8.23.0 + pixi-viewport 7.0.3 (runtime), playwright 1.65.1 (devDep)** via `npm install`, `package-lock.json` dikomit. Browser Playwright chromium sudah ada di cache mesin (`~/.cache/ms-playwright`).
- Python 3.14 (Homebrew, PEP 668) → venv proyek `.venv` dengan pillow/numpy/scipy sesuai `requirements.txt`.
- Build legacy: `node tools/build_ts.mjs` → `build/ts-bundle.js` (10.9 KB, IIFE `JDATA`) → `.venv/bin/python tools/build_assets.py` → `build/pack.js` (405 KB, 51 aset) → `.venv/bin/python tools/build.py` → `dist/index.html` (656 KB, mandiri). **Fase 2: rebuild dari sumber reproduksi `dist/index.html` byte-identik (0 diff) — jalur legacy tak tersentuh.**
- Pipeline v3: `npm run typecheck` (tsc strict, PASS); `.venv/bin/python tools/build_atlas.py` → atlas 1024×1174, 30 frame, ±1,5 MB; `npm run build:vite` → `dist-v3/` hijau (2,3 MB total termasuk atlas).
- Perintah: `npm test` = `test:smoke` + `test:balance` + `test:save` + `test:world` + **`test:actors`**; plus `test:world:browser` (butuh dist-v3 + chromium Playwright — di luar rantai default, formalisasi fase 8).

## test:smoke — PASS (exit 0, `errors []`)

Dijalankan ulang pasca-migrasi data ke TS (fase 1): perilaku tidak berubah. Cakupan: gerbang akun (masuk sebagai tamu), 14 view NAV + `laporan` (via HUD beranda), semua tab (bisnis op/up/menu/harga/lap; keuangan sum/kas/lr/neraca/pinj; supply rute/sup/armada + servis; aset 4 kategori; event 3; misi 3; laporan over/biz/wil/eko), beli bisnis restoran baru (7 bisnis), riset, rekrut + pelatihan karyawan, tutup 40 hari lewat jalur internal `skipDay`, dan verifikasi node SVG kota tidak diganti saat refresh (regresi "preserve live SVG").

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
- Kurir 240 dtk: kiriman tercatat ke SEMUA target (x23:1, x1:2, x2:2) — logistik mulai terhubung.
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

- Login/register Supabase online (tanpa kredensial — lihat `docs/AUTH-SETUP.md`).
- Cloud save & leaderboard artifact DB (hanya hidup di lingkungan claude.ai).
- FPS rata-rata/jangka panjang, responsif multi-resolusi, dan profiling adaptif — fase 8 (browser test fase 3 baru membuktikan aktor/hujan/ops bersih di satu resolusi 1280×720; jumlah aktor kecil: ≤ 9 kendaraan + ≤ 22 pejalan).
- Akselerasi kendaraan berjenjang (kini rem instant v0 — KNOWN-ISSUES #21), tumbukan antar pejalan, rotasi bianglala/asap pabrik (butuh aset multi-frame — KNOWN-ISSUES #23).
- Mode bangun Kota (`kota` view) belum masuk smoke test — kandidat fase 5.
