# KNOWN ISSUES

Audit fase 0. Urutkan berdasar dampak. Setiap item dicatat jujur; tidak ada yang disembunyikan atau "dihaluskan".

## Blocker (dari luar repo)

1. **`docs/design/references/master-gameplay.png` tidak ada.** Spec menandainya sebagai referensi visual yang disetujui untuk perbandingan QA. Aset terdekat yang ada: `assets/raw/pack/references/master_visual_02.png` (atlas visual master 2,7 MB, bukan tangkapan gameplay) dan `assets/raw/individual_hd/`. Tanpa referensi, acceptance visual (fase 9) memakai spesifikasi teks palet + `docs/design/LIVING-WORLD-3.0.md`. Lanjut bekerja sesuai spec ("if missing, document and continue").
2. **Kredensial Supabase tidak tersedia** → alur login/register/verifikasi email/reset tidak bisa diuji online. Game jujur menolaknya ("Administrator perlu mengatur Supabase Auth") dan tamu tetap bisa main. Lihat `docs/AUTH-SETUP.md`. Tidak pernah memalsukan auth sukses.
3. **Artifact DB claude.ai tidak ada di lokal** → cloud save & leaderboard pemain hanya bisa diverifikasi di lingkungan publish. Jalur lokal (localStorage + rival NPC) teruji.

## Bug produk (dari audit; ditangani di fase terkait)

4. **Tutorial langkah `afk` menyuruh "Tekan Lanjutkan Hari"** (`TUT` di `src/v2.js`), tetapi tombol `skipday` hanya ada di markup dasbor legacy `p01()` (`src/game.js`) yang tidak lagi dirender setelah living-world shell menggantikan beranda. Pemain tidak punya tombol itu di UI sekarang. Pemilihan desain dibutuhkan (tambah tombol ke HUD beranda vs ubah teks tutorial) — fase 4.
5. **Kode dasbor legacy mati `p01()`–`p16()`** (±150 baris di `src/game.js`) tidak terjangkau dari UI mana pun (termasuk tombol `skipday` dan panel lama). Membingungkan auditor dan menggandakan markup. Bersihkan setelah HUD fase 4 punya jalur pengganti (dan `skipday` diputuskan nasibnya).
6. **Leaderboard pemain dihitung klien, tidak divalidasi server** (README sudah jujur). Sesuai spec: label provisional atau nonaktifkan sampai verifikasi server (fase 6).
7. **Franchise terkunci total di Lv 30** tanpa jalur gameplay mitra; spec meminta evaluasi pacing (backlog v0.2 juga menandai ini). Fase 7/9.
8. **Bianglala Rp 200 jt vs kas awal Rp 120 jt** — jarak besar; backlog v0.2 meminta konfirmasi niat desain ("cheaper first attraction vs inflate cash"), bukan perubahan buta. Fase balancing.
9. **Aktor kota murni dekoratif** (jalur tetap, tidak terhubung ke logistik/pelanggan sungguhan). **Fase 3 mempersempit untuk jalur v3**: aktor Pixi v3 kini non-dekoratif — pelanggan antre/masuk/belanja mengikuti kurva permintaan katalog asli (`CURVE` × jam buka `T.hours`), kurir bongkar muat tercatat per target (gudang+bisnis), cuaca/jam menggerakkan densitas (diuji `tests/actors.test.js` + browser test). **Sisa masalah**: aktor SVG **legacy** (`src/v2.js` `veh(...)`) tetap dekoratif — dipertahankan sengaja sampai paritas penuh (fase 5+); jangan diklaim "legacy living" sebelum itu.

## Sudah diperbaiki di fase 0

10. **Regresi cakupan smoke test (bukan bug game)** — loop 40 hari no-op, `laporan` tidak pernah berhasil dinavigasi, tombol servis tidak pernah diuji (urutan tab), elemen hilang tidak dianggap gagal. Diperbaiki di `tests/smoke.test.js`; detail di `docs/TEST-RESULTS.md`.

## Sudah diperbaiki di fase 1

15. **Doc audit fase 0 salah menyebut `CITY` "18 kota"** — aktual 19 (kode `src/game.js` sejak awal; sekarang `src/ts/data.ts`). Tertangkap otomatis oleh `validateCatalog()` (fase 1); `docs/ARCHITECTURE.md` dikoreksi. Data game sendiri tidak pernah salah — hanya doc-nya.

## Pengamatan balancing (bukan kegagalan invariant)

11. **Strategi `utang`** menyisakan kas minimum Rp 2–12 jt (hampir nol, tidak pernah negatif) pada seed 12345 dan tetap pulih — agresif by design; pantau di fase 7/9 dengan seed lain.
12. **Strategi `pasif` 180 hari → Lv 47, kekayaan Rp 3 triliun** tanpa interaksi; spec meminta "easy to play difficult to master" dan "no arbitrary balancing" — ukur ulang saat tuning progression (fase 7/9) dengan data, jangan asal potong.

## Fase 2 — pengamatan dunia v3 (bukan kegagalan invariant, dilacak ke fase berikutnya)

16. ~~**Hujan renderer v3 masih overlay statis**~~ **SELESAI di fase 3** — `src/app/world/ambience.ts` menganimasikan pola hujan (geser 130 px/dtk, wrap mulus, digerakkan jam delta-time yang sama dengan aktor); teruji di browser (offset pola bergerak) dan diverifikasi piksel di screenshot dunia hidup.
17. **Seleksi berbasis petak (semantik legacy)**: klik bagian atas bangunan tinggi bisa jatuh ke petak di belakangnya (`tileFromPoint` memetakan titik ke petak, sama seperti `tileFromEvent` legacy). Dipertahankan sengaja untuk paritas fase 2; picking presisi-sprite dievaluasi fase 5 bersama mode bangun v3.
18. **`dist-v3` perlu disajikan lewat http** (`npm run dev` atau server statis): `fetch('atlas.json')` gagal dari `file://` (kebijakan browser, bukan bug). Jalur legacy `dist/index.html` tetap mandiri file://.
19. **Flake timing `tests/save.test.js` (pra-existing)**: sekali selama sesi fase 2, boot parsal gagal (`Cannot read properties of undefined (reading 'bandung')`) saat `npm test` berjalan di bawah beban — timer 500 ms jsdom terlalu cepat; 5/5 run terisolasi + seluruh run berikutnya hijau. Kandidat penguatan (timeout 500→1500 ms) saat menyentuh infra test lagi; tidak dibutuh-biarkan sekarang agar diff fase 2 tetap fokus.

## Fase 3 — pengamatan living world (bukan kegagalan invariant, dilacak)

20. **Sprite `pickup`/`mobil` tidak ada di pack/atlas** → traffic v3 memakai 4 sprite kendaraan yang tersedia (motor, kurir, angkot, truck — spec menyebut 6 jenis). Fallback terdokumentasi, bukan regresi; tambah sprite butuh potongan aset baru dari atlas master (evaluasi fase 8/9 bersama pemeriksaan aset).
21. **Rem/akselerasi instant (v0)**: `stepVeh` menyetel kecepatan target langsung (bukan easing berjenjang) supaya langkah dt terpecah identik dengan dt besar (test B3) dan determinisme penuh terjaga. "Collision avoidance / wait / turn" terpenuhi; akselerasi halus menyusul di polish fase 8 dengan integrasi yang tetap deterministik. Tumbukan antar pejalan juga belum disimulasikan (v0, jarang terlihat di skala miniatur).
22. **Portal spawn/despawn = semantik legacy (fade di tepi peta, ±0,9 petak)**: pada zoom penuh keluar, titik portal masih di dalam kanvas 900×640 — aktor tak terlihat karena fade 8% di kedua ujung, dan benar-benar keluar layar saat zoom ≥ ±1,5×. Spek "offscreen" terpenuhi penuh hanya saat zoom in; dicatat jujur, bukan diklaim penuh.
23. **Rotasi bianglala & asap pabrik belum animasi**: butuh aset multi-frame (atlas kini satu frame per sprite). Kota fixture Sukamaju tidak punya bianglala/pabrik — kebutuhan aset dievaluasi fase 8/9; jangan klaim animasi ride sebelum ada frame-nya.

## Higien

13. `bandingan.log`, `agent.log` = file log sesi agent, tidak dikomit (dibiarkan untracked).
14. Python sistem PEP 668 → build butuh venv (`.venv/`, sudah di `.gitignore`; `package-lock.json` kini dikomit).
