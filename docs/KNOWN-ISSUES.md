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
9. **Aktor kota murni dekoratif** (jalur tetap, tidak terhubung ke logistik/pelanggan sungguhan). Spec fase 3 menuntut sistem terpisah yang benar-benar berinteraksi — masih pekerjaan, bukan regresi, tapi jangan diklaim "living world selesai".

## Sudah diperbaiki di fase 0

10. **Regresi cakupan smoke test (bukan bug game)** — loop 40 hari no-op, `laporan` tidak pernah berhasil dinavigasi, tombol servis tidak pernah diuji (urutan tab), elemen hilang tidak dianggap gagal. Diperbaiki di `tests/smoke.test.js`; detail di `docs/TEST-RESULTS.md`.

## Sudah diperbaiki di fase 1

15. **Doc audit fase 0 salah menyebut `CITY` "18 kota"** — aktual 19 (kode `src/game.js` sejak awal; sekarang `src/ts/data.ts`). Tertangkap otomatis oleh `validateCatalog()` (fase 1); `docs/ARCHITECTURE.md` dikoreksi. Data game sendiri tidak pernah salah — hanya doc-nya.

## Pengamatan balancing (bukan kegagalan invariant)

11. **Strategi `utang`** menyisakan kas minimum Rp 2–12 jt (hampir nol, tidak pernah negatif) pada seed 12345 dan tetap pulih — agresif by design; pantau di fase 7/9 dengan seed lain.
12. **Strategi `pasif` 180 hari → Lv 47, kekayaan Rp 3 triliun** tanpa interaksi; spec meminta "easy to play difficult to master" dan "no arbitrary balancing" — ukur ulang saat tuning progression (fase 7/9) dengan data, jangan asal potong.

## Fase 2 — pengamatan dunia v3 (bukan kegagalan invariant, dilacak ke fase berikutnya)

16. **Hujan renderer v3 masih overlay statis** (`src/app/world/cityStage.ts`): garis miring tetap, padanan pola hujan legacy tanpa animasi. Animasi + efek cuaca hidup = fase 3. Aktor kota v3 (traffic/pejalan) juga menyusul fase 3; untuk sekarang dunia v3 menampilkan bangunan/dekorasi statis + seleksi.
17. **Seleksi berbasis petak (semantik legacy)**: klik bagian atas bangunan tinggi bisa jatuh ke petak di belakangnya (`tileFromPoint` memetakan titik ke petak, sama seperti `tileFromEvent` legacy). Dipertahankan sengaja untuk paritas fase 2; picking presisi-sprite dievaluasi fase 5 bersama mode bangun v3.
18. **`dist-v3` perlu disajikan lewat http** (`npm run dev` atau server statis): `fetch('atlas.json')` gagal dari `file://` (kebijakan browser, bukan bug). Jalur legacy `dist/index.html` tetap mandiri file://.
19. **Flake timing `tests/save.test.js` (pra-existing)**: sekali selama sesi fase 2, boot parsal gagal (`Cannot read properties of undefined (reading 'bandung')`) saat `npm test` berjalan di bawah beban — timer 500 ms jsdom terlalu cepat; 5/5 run terisolasi + seluruh run berikutnya hijau. Kandidat penguatan (timeout 500→1500 ms) saat menyentuh infra test lagi; tidak dibutuh-biarkan sekarang agar diff fase 2 tetap fokus.

## Higien

13. `bandingan.log`, `agent.log` = file log sesi agent, tidak dikomit (dibiarkan untracked).
14. Python sistem PEP 668 → build butuh venv (`.venv/`, sudah di `.gitignore`; `package-lock.json` kini dikomit).
