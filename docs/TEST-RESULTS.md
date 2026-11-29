# TEST RESULTS

Pembaruan terakhir: 2026-11-29 (Fase 1 — fondasi Vite/TS). Semua hasil di bawah adalah output nyata dari run pada commit fase terkait, bukan perkiraan.

## Lingkungan

- Node v20.18.2, jsdom ^24, typescript ^5.9, vite ^6.4, esbuild ^0.25 (via `npm install`, `package-lock.json` dikomit).
- Python 3.14 (Homebrew, PEP 668) → venv proyek `.venv` dengan pillow/numpy/scipy sesuai `requirements.txt`.
- Build legacy: `node tools/build_ts.mjs` → `build/ts-bundle.js` (10.9 KB, IIFE `JDATA`) → `.venv/bin/python tools/build_assets.py` → `build/pack.js` (405 KB, 51 aset) → `.venv/bin/python tools/build.py` → `dist/index.html` (656 KB, mandiri).
- Pipeline v3: `npm run typecheck` (tsc strict, PASS) dan `npm run build:vite` → `dist-v3/` (8.6 KB JS) — bundle dieksekusi ulang di jsdom dan `validateCatalog()` melaporkan SEHAT.
- Perintah: `npm test` = `test:smoke` + `test:balance` + `test:save`.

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

## Yang belum teruji (jujur, bukan lulus)

- Login/register Supabase online (tanpa kredensial — lihat `docs/AUTH-SETUP.md`).
- Cloud save & leaderboard artifact DB (hanya hidup di lingkungan claude.ai).
- Browser nyata/Playwright, FPS, screenshot, dan responsif multi-resolusi (fase 8/9).
- Mode bangun Kota (`kota` view) belum masuk smoke test — kandidat fase 5.
