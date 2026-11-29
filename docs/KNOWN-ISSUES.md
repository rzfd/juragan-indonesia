# KNOWN ISSUES

Audit fase 0. Urutkan berdasar dampak. Setiap item dicatat jujur; tidak ada yang disembunyikan atau "dihaluskan".

## Blocker (dari luar repo)

1. **`docs/design/references/master-gameplay.png` tidak ada.** Spec menandainya sebagai referensi visual yang disetujui untuk perbandingan QA. Aset terdekat yang ada: `assets/raw/pack/references/master_visual_02.png` (atlas visual master 2,7 MB, bukan tangkapan gameplay) dan `assets/raw/individual_hd/`. Tanpa referensi, acceptance visual (fase 9) memakai spesifikasi teks palet + `docs/design/LIVING-WORLD-3.0.md`. Lanjut bekerja sesuai spec ("if missing, document and continue").
2. **Kredensial Supabase tidak tersedia** → alur login/register/verifikasi email/reset tidak bisa diuji online. Game jujur menolaknya ("Administrator perlu mengatur Supabase Auth") dan tamu tetap bisa main. Lihat `docs/AUTH-SETUP.md`. Tidak pernah memalsukan auth sukses.
3. **Artifact DB claude.ai tidak ada di lokal** → cloud save & leaderboard pemain hanya bisa diverifikasi di lingkungan publish. Jalur lokal (localStorage + rival NPC) teruji.

## Bug produk (dari audit; ditangani di fase terkait)

4. ~~**Tutorial langkah `afk` menyuruh "Tekan Lanjutkan Hari"**~~ **SELESAI di fase 4** — keputusan desain: tombol lompat-hari (markup terakhirnya hanya di dasbor mati `p01`) tidak kembali; hari berjalan otomatis lewat jam real-time dengan kendali jeda/1x/2x/4x (HUD v3 bar bawah; legacy lewat `run`/`speed` di strip). Teks hint langkah `afk` kini merujuk mekanik yang benar-benar ada ("percepat lewat pengaturan Kecepatan waktu, lalu klaim hasil offline saat kembali") — penyelesaian langkahnya memang lewat klaim offline/skipDay internal, tidak pernah lewat tombol itu sejak shell living-world. `skipDay()` tetap sebagai jalur tutup-buku internal + hook test.
5. ~~**Kode dasbor legacy mati `p01()`–`p16()`**~~ **SELESAI di fase 4** — dihapus −137 baris dari `src/game.js` bersama helper eksklusifnya (`clockCtl`, `bigPerson`, `ICAT`, `openBtn`, `bizTrend`, `trend`, `ICO_IN/OUT/COIN`) + handler `A_ACT.skipday`; `routeMap`+`ROUTES` di `src/v2.js` ikut dihapus (pemanggil terakhir p05). Dihapus SETELAH HUD v3 punya jalur pengganti (kecepatan waktu + panel kontekstual + katalog bangun). `statsRow`/`banner`/`treeHTML`/`lbAll`/`weatherCard`/`ph` tetap (dipakai view hidup). `dist/index.html` kini berubah byte (−143/+2 baris) — perubahan sumber yang disengaja, build tetap reproduksibel & smoke/balance/save hijau dengan angka identik.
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
19. ~~**Flake timing `tests/save.test.js` (pra-existing)**~~ **AKAR MASALAH DITEMUKAN & DIPERBAIKI di fase 5.3** — diagnosis lama "timer 500 ms terlalu cepat" SALAH. Bukti (fase 5.3): fixture parsal test menghapus `komp`, padahal `migrate()` legacy tidak menormalkannya dan `randomEvent` menulis `S.komp[c]` tanpa guard → seed acak (dari `Math.random` di migrate) membuat ~6% run melempar `Cannot read properties of undefined (reading '<kota>')` — scan 300 seed acak: 18 crash, termasuk `'sukamaju'` dan `'gladong'`; dua pesan yang tercatat historis (`'bandung'` fase 2, `'sukamaju'` fase 5.3) persis pola itu. Perbaikan: berhenti menghapus `komp` dari fixture parsal (bukan bagian kontrak migrate; save pemain asli selalu punya `komp` dari `newGame`) — 0/15 gagal setelah perbaikan; `routeOpt` aman (`undefined>0` → false).

## Fase 3 — pengamatan living world (bukan kegagalan invariant, dilacak)

20. **Sprite `pickup`/`mobil` tidak ada di pack/atlas** → traffic v3 memakai 4 sprite kendaraan yang tersedia (motor, kurir, angkot, truck — spec menyebut 6 jenis). Fallback terdokumentasi, bukan regresi; tambah sprite butuh potongan aset baru dari atlas master (evaluasi fase 8/9 bersama pemeriksaan aset).
21. **Rem/akselerasi instant (v0)**: `stepVeh` menyetel kecepatan target langsung (bukan easing berjenjang) supaya langkah dt terpecah identik dengan dt besar (test B3) dan determinisme penuh terjaga. "Collision avoidance / wait / turn" terpenuhi; akselerasi halus menyusul di polish fase 8 dengan integrasi yang tetap deterministik. Tumbukan antar pejalan juga belum disimulasikan (v0, jarang terlihat di skala miniatur).
22. **Portal spawn/despawn = semantik legacy (fade di tepi peta, ±0,9 petak)**: pada zoom penuh keluar, titik portal masih di dalam kanvas 900×640 — aktor tak terlihat karena fade 8% di kedua ujung, dan benar-benar keluar layar saat zoom ≥ ±1,5×. Spek "offscreen" terpenuhi penuh hanya saat zoom in; dicatat jujur, bukan diklaim penuh.
23. **Rotasi bianglala & asap pabrik belum animasi**: butuh aset multi-frame (atlas kini satu frame per sprite). Kota fixture Sukamaju tidak punya bianglala/pabrik — kebutuhan aset dievaluasi fase 8/9; jangan klaim animasi ride sebelum ada frame-nya.

## Fase 4 — pengamatan cangkang (bukan kegagalan invariant, dilacak)

24. ~~**Tombol `Pindah` nonaktif jujur**~~ **SELESAI di fase 5 subsistem 2 lanjutan** — mode pindah/rotasi/jual kini NYATA (commit fase 5): tombol Pindah bar bawah aktif → chip sub-mode Pindah/Rotasi/Jual (padanan chip kmode vKota); pindah = ghost bangunan TERPILIH + validasi `tileOk` + langsung pindah gratis (legacy tanpa konfirmasi); rotasi = flip (bisnis DAN aset placeable) + save; jual bisnis = konfirmasi kartu (confirmM) → `cash += inv×.5` + karyawan lepas + berita (aset ditolak jujur). Teruji `tests/move.test.js` (14 cek node) + browser W44–W49 (gudang (3,2)→(5,5) dengan paritas model, resto flip, jual resto +Rp 198 jt).
25. **Tombol audio mengelola preferensi mute saja** (persist di localStorage `juragan-indonesia-v3:prefs`, key terpisah dari save game) — mesin suara (Howler/asset) datang fase 7; toggle tidak boleh dianggap "suara hidup".
26. **v3 masih satu kota per scene** (Sukamaju dari fixture): baris bisnis kota lain di panel Bisnis bisa dibuka (data asli) tapi tanpa fokus kamera — multi-kota dunia v3 menyusul fase 5 bersama paritas penuh; catatan "di luar kota ini" tampil jujur di sub panel.
27. **Ukur gerak hujan: `rainOffset` = fase modulo-24** — sampling test pada jendela tertentu ter-alias dengan periode wrap (26 px maju terbaca 2 px). Bukan bug animasi; test kini memakai `rainDist` (jarak akumulatif monotonik, API uji baru di `ambience.ts`). Pelajaran dicatat supaya pengukuran fase 8 tidak mengulang pola alias.
28. **Headless chromium menjalankan rAF ±10 fps** (probe: fps 9–10) — W8/W19 tetap lulus karena delta-time benar, tapi angka FPS nyata desktop/mobile baru diukur fase 8 (PERFORMANCE-REPORT) dengan headed/multi-perangkat; jangan menarik kesimpulan performa dari headless. **Kambuhan fase 5.3**: satu run suite browser gagal 1 cek timing blok W1–W19 saat mesin baru selesai `vite build` (beban cold-start), tiga run berikutnya hijau penuh 78/78 — kelas flake yang sama; disiplin tetap "dua run berturut-turut hijau penuh" sebelum klaim lulus.

## Fase 5 — pengamatan konstruksi (bukan kegagalan invariant, dilacak)

29. ~~**Stempel save v3 memakai jam STATE internal, bukan jam dunia yang berjalan**~~ **SELESAI di fase 5 subsistem 3** — ekonomi per jam kini terhubung ke jam dunia: setiap event `clock 'hour'/'day'` menjalankan `simHour` murni (`src/ts/economy.ts`) sehingga `state.day/hour` benar-benar maju mengikuti jam dunia (lockstep dengan clock; debug `setHour/setDay` menyinkronkan keduanya). Rollover hari memicu `endDay` (tutup buku) lalu `persister.save` — stempel `saved={d,h}` = jam dunia sungguhan, diverifikasi browser W52 (`saved {d:64,h:0} ≡ clock`). **Berlaku juga untuk save aksi subsistem 2** (upgrade/promo/porsi dsb. memakai `state.day/hour` yang sama — kini jam nyata).
30. **Animasi konstruksi = v0 "tumbuh dari tanah"** (scaleY .55→1 + alpha .3→1, 0,45 s ease-out, dari SATU ticker): memenuhi "construction animation" secukupnya dan teruji (W33c), bukan animasi perancah/gedung-setengah-jadi; pengayaan visual menyusul bersama polish fase 8. Animasi sengaja tetap berjalan saat jeda (visual murni, seperti hujan/awan).
31. **Save versi lama (< VER 3) tidak dimuat jalur v3** — dunia v3 jatuh ke fixture demo DAN TIDAK MENULIS balik (konsol mencatat alasannya) supaya progres pemain lama tidak pernah tertimpa; migrasi `migrate()` versi lama ke jalur v3 tetap tugas fase 6.

## Fase 5 — pengamatan subsistem 2: aksi bangunan (bukan kegagalan invariant, dilacak)

32. **Umpan balik aksi = pesan di panel, bukan toast**: legacy memakai `toast()` untuk upbiz/promo/buyporsi; cangkang v3 belum punya sistem toast (menyusul bersama mesin audio fase 7) — hasil aksi tampil sebagai pesan hijau (sukses)/merah (gagal) di atas isi tab + HUD/panel ter-segarkan seketika. Tidak ada umpan balik palsu; teks pesan menyalin teks toast legacy.
33. ~~**Sisa alur Kelola yang belum nyata masih ditandai jujur di panel**: slider harga (`btab harga` legacy), jadwal operasional (`hoursmodal`), pembelian item menu (`buymenu`), penugasan karyawan (`staffmodal`/`massign`), servis/beli armada~~ **sebagian SELESAI di fase 5 subsistem 3 langkah 2**: **servis/beli armada + optimasi rute kini NYATA** (panel Logistik, `src/ts/fleet.ts` salinan EKSAK game.js 683-685; teruji node `tests/fleet.test.js` + browser W57–W60) dan kurir dunia hidup kini digerakkan pengiriman NYATA (bukan target dekoratif). Yang MASIH jujur "menyusul": slider harga, jadwal operasional, pembelian item menu, penugasan karyawan — masing-masing masih bertuliskan "menyusul" di tab terkait dan tidak diklaim; itu bagian langkah subsisten berikutnya (harga/jadwal + SDM), bukan bagian logistik yang baru selesai.

## Fase 5 — pengamatan subsistem 3: ekonomi per jam (bukan kegagalan invariant, dilacak)

34. **Tab tersembunyi membekukan ekonomi v3, legacy tetap berjalan**: jam dunia v3 digerakkan rAF ticker (desain fase 4: jeda tab tidak melompatkan waktu), jadi saat tab tersembunyi ekonomi diam; legacy memakai `setTimeout` yang tetap berjalan (diperlambat browser). Rekonsiliasi waktu pergi (jam game yang "seharusnya" berjalan) menyusul bersama idle/offline report — langkah subsistem 3 berikutnya; sampai itu, `lastTs` tetap dicatat setiap save sehingga bahan offline tersedia.
35. **Hook uji `__W3.debug` adalah mesin uji, bukan fitur pemain**: `simHours(n)` (majukan ekonomi deterministik + menyimpan tiap rollover persis wiring), `loadState(json)` (injeksi state di tempat — padanan `window.__T.set S(v)` legacy yang dipakai smoke/balance), dan `setHour/setDay` kini menyinkronkan state (sumber simulasi) — dipakai `tests/world-browser.test.js` untuk blok angka-eksak (jam dibekukan + state fixture murni) dan blok ekonomi hidup; tombol kecepatan (was W19) ikut dipindah ke blok ekonomi hidup (W55) karena kecepatan kini menggerakkan ekonomi juga.
36. **Toast tetap belum ada (warisan #32)**: berita endDay (musiman/cuaca/mogok/riset) tercatat di `state.news` dan tampil di popover notifikasi + seksi Event, tapi tidak muncul sebagai toast — sistem toast v3 tetap menyusul bersama mesin audio fase 7.

## Fase 5 — pengamatan subsistem 3 langkah 2: logistik nyata (bukan kegagalan invariant, dilacak)

37. **Kurir dunia = REPRESENTASI pengiriman yang sudah terjadi di level sim**: `simHour` mencatat pengiriman (stok gudang/resto bergerak SEKETIKA saat jam berganti — aturan legacy), lalu kurir visual berkendara & bongkar muat beberapa detik real-time sesudahnya. Bila layar sedang penuh (MAX_VEH 9) atau portal lane ramai, kiriman itu tetap tercatat di sim tetapi visualnya dilewati (`spawnDelivery` return false) — jumlah kurir yang tampil bisa kurang dari jumlah kiriman jam itu (terbukti W61: sim 529 porsi, kurir yang tiba 4–6 kiriman bervariasi per run). Juga: kurir memakai sprite `kurir` untuk semua kiriman — armada pemain (pickup/truk bernama) belum dirender sebagai kendaraan milik di jalan (butuh aset — lihat #20 pickup/mobil memang tak ada di atlas).

## Higien

13. `bandingan.log`, `agent.log` = file log sesi agent, tidak dikomit (dibiarkan untracked).
14. Python sistem PEP 668 → build butuh venv (`.venv/`, sudah di `.gitignore`; `package-lock.json` kini dikomit).
