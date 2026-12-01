# LAPORAN AKHIR — Juragan Indonesia 3.0 "Living Business World"

**Branch:** `feat/living-world-v3` · **Periode:** 2026-11-29 s.d. 2026-12-01 · **Commit di branch sejak spesifikasi (`4055cae`):** 62 (sebagian besar dibuat agent otonom, sisanya oleh pemilik dan Claude).
**Spesifikasi:** `docs/MASTER-SPECIFICATION.md` · **Status rinci per fase:** `docs/IMPLEMENTATION-STATUS.md`.

Laporan ini merangkum hasil sebenarnya. Setiap angka diambil dari test, run profil, atau screenshot yang benar-benar dijalankan. Hal yang belum bisa diverifikasi ditulis sebagai keterbatasan, bukan sebagai selesai.

## 1. Ringkasan

Game tycoon browser satu-file (v0.2, SVG) dimigrasi bertahap menjadi dunia isometrik 2.5D layar penuh yang hidup di atas **TypeScript + Vite + PixiJS v8**, dengan ekonomi, logistik, idle/offline, konstruksi, akun, cloud save, tutorial, audio, PWA, dan tampilan yang mengikuti referensi visual pemilik. Jalur legacy (`dist/index.html`) tetap tersedia dan **byte-identik** (MD5 `e91c2394…`) sepanjang migrasi.

| Fase | Isi | Status |
|---|---|---|
| 0 | Audit baseline | ✅ |
| 1 | Fondasi TypeScript/Vite, kompatibilitas save | ✅ |
| 2 | Renderer PixiJS, kamera, seleksi | ✅ |
| 3 | Dunia hidup: lalu lintas, pejalan, cuaca, siang–malam | ✅ |
| 4 | HUD, rail, minimap, panel kontekstual | ✅ |
| 5 | Konstruksi, ekonomi per jam, produksi, logistik, idle/offline, paritas fitur | ✅ |
| 6 | Akun, profil, cloud save versi-atomik, migrasi tamu, leaderboard | ✅ (leaderboard **sementara**, lihat §6) |
| 7 | Tutorial, audio sintetis, progression/balancing | ✅ |
| 8 | Profiling, kualitas adaptif, input kamera lengkap, mobile, PWA/IndexedDB | ✅ |
| 9 | Tes akhir, QA visual vs referensi, dokumentasi | ✅ dengan keterbatasan (§6) |

## 2. Fitur yang bisa dimainkan

- **Dunia layar penuh:** kota isometrik menyambung sampai cakrawala (langit, gunung, skyline, sungai + jembatan, pepohonan), bayangan lembut, siang–malam bertahap, hujan beranimasi, awan berarak.
- **Kamera:** seret, zoom roda ke arah pointer, pinch, WASD/panah, klik/ketuk-ganda untuk fokus, inersia, batas dunia; tampilan "rumah" berpusat di bisnis pemain.
- **Dunia hidup:** motor, motor kurir, angkot, pickup, truk dengan jalur & persimpangan; pelanggan antre/masuk/belanja mengikuti permintaan; kurir mengantar **pengiriman nyata** dari simulasi logistik.
- **Bangun & kelola:** mode bangun (ghost hijau/merah, konfirmasi, animasi, biaya atomik, batal gratis), upgrade, promosi, harga, menu, jam buka, stok, resep, karyawan, pindah/rotasi/jual.
- **Ekonomi & logistik:** simulasi per jam salinan eksak legacy (permintaan, stok, reputasi, gaji, sewa, utang, riset, event), armada (servis, beli, optimasi rute), gudang, rantai pasok.
- **Idle/offline:** laporan waktu pergi (maks 24 jam game), anti klaim ganda.
- **Akun & cloud (backend sendiri `server/`, PostgreSQL):** daftar/masuk/tamu, verifikasi email, lupa/reset sandi, ingat saya, profil, ganti sandi, cloud save versi-atomik dengan pilihan saat konflik, migrasi save tamu, riwayat versi.
- **Progression:** misi, pencapaian, riset, franchise, toko permata, pinjaman, leaderboard (sementara).
- **Tutorial** kontekstual yang bisa dilewati/diulang; **audio** WebAudio sintetis dengan volume tersimpan.
- **Tampilan (fase 9):** HUD pil berikon, rail kapsul, tombol aksi besar berikon, kartu Kinerja Hari Ini, minimap wilayah, gelembung penanda bangunan, kartu event nyata; tata letak HP dengan menu lipat dan bar aksi dua baris.
- **PWA:** bisa dipasang, aset tersimpan di cache, cermin save di IndexedDB untuk pemulihan.

## 3. Arsitektur (ringkas)

Rincian: `docs/ARCHITECTURE.md`, `docs/BACKEND.md`.

```
src/ts/        modul murni TypeScript strict (data, ekonomi, logistik, dunia, aktor, offline,
               tutorial, audio, kualitas, kamera-input, klien backend) — tanpa DOM, diuji node
src/app/       aplikasi Vite: main.ts (satu ticker delta-time), world/ (Pixi: cityStage,
               camera, actorLayer, ambience, buildLayer, markers), shell/ (HUD, panel, minimap),
               auth/cloud/profile/offline/pwa
server/        backend Fastify + PostgreSQL: auth, sesi berotasi, email token, cloud save
               versi-atomik, riwayat, leaderboard
src/game.js …  jalur legacy satu-file (tetap dibangun, byte-identik)
```

Prinsip yang dijaga: satu jam animasi delta-time; ekonomi per jam independen dari FPS; UI DOM diperbarui per event/2 Hz, bukan per frame; logika game disalin eksak dari legacy dan dibuktikan dengan perbandingan JSON per jam.

## 4. Hasil test (run terakhir, 2026-12-01)

| Rangkaian | Hasil |
|---|---|
| `npm run typecheck` (strict) | ✅ lulus |
| `npm test` (node: ekonomi, logistik, offline, build, manage, dunia, aktor, tutorial, audio, progression, auth, leaderboard, idb, dll.) | ✅ **498/498** |
| Suite browser `tests/world-browser.test.js` (Playwright, WebGL nyata) | ✅ **265/265** (W118d — seret gagang lembaran HP — sekali gagal karena timing headless, lulus saat diulang) |
| Suite server `server/test` melawan PostgreSQL 16 sungguhan | ✅ **40/40** |
| Legacy `dist/index.html` rebuild | ✅ byte-identik `e91c2394…` |
| QA visual terukur (W130a–e, 1536×864) | ✅ piksel kosong 0% · bangunan 135–174 px · tombol 76×68 · 1 penanda/bangunan · debug tersembunyi |

Rincian per cek: `docs/TEST-RESULTS.md`, `docs/VISUAL-QA.md`.

## 5. Metrik

### Performa (headless Chromium, raster perangkat lunak — `npm run profile`, run setelah pemandangan fase 9)

| breakpoint | fps dinding | frame avg / p95 (ms) | objek Pixi | DOM | heap MB |
|---|---|---|---|---|---|
| 1920×1080 | 5,9 | 98 / 100 | 372 | 406 | 16,2 |
| 1280×720 | 9,2 | 98 / 100 | 373 | 406 | 18,8 |
| 390×844 (HP) | 19,8 | 52 / 67 | 374 | 406 | 17,0 |
| 1280×720 puncak 4× | 8,4 | 100 / 100 | 375 | 404 | 20,9 |

Headless berdetak ±10 fps (KNOWN-ISSUES #28), jadi angka ini **baseline regresi, bukan FPS perangkat nyata**. Pemandangan fase 9 menaikkan objek Pixi dari 47 ke ±373 dan heap dari ±9,5 ke 15–22 MB tanpa mengubah frame-time terukur. Overflow horizontal: tidak ada di 9 breakpoint. Error konsol: nol. Rincian: `docs/PERFORMANCE-REPORT.md`.

### Balancing (simulasi 365 hari, seed 12345 — `docs/BALANCING.md`)

Strategi "juragan" aktif mencapai Lv 69 dan kekayaan bersih Rp 6,57 M di hari 365; strategi pasif berhenti di Lv 15 / Rp 285 jt; ekspansi agresif nyaris kehabisan kas (kas minimum Rp 0,3 jt) di hari 90. Tidak ada formula yang diubah tanpa data.

## 5b. Pembaruan 2026-12-02 (setelah laporan ini pertama ditulis)

Dunia dirombak agar terasa nyata (medan bertekstur menyatu, jalan aspal, sungai/danau/kolam, jembatan, pegunungan berlapis, air hidup) dan diberi efek game feel (angka "+Rp" dari pendapatan nyata, pantulan/kilau upgrade, konfeti naik level, asap pabrik, cahaya malam). Putaran berikutnya menambah sawah, langit malam berbintang, bayangan awan, kartu "Tujuan berikutnya", tooltip bangunan, rekap tutup buku, pintasan papan ketik, layar pembuka, lencana level, tren laba 7 hari, bayangan aktor, dan lampu kendaraan malam. Test terbaru: `npm test` **500/500**, suite browser **269/269**, legacy tetap byte-identik. Performa headless turun (lihat `docs/PERFORMANCE-REPORT.md`, KNOWN-ISSUES terbaru); perangkat ber-GPU nyata belum diukur. Rincian: `docs/CHANGELOG.md`.

## 5c. Pembaruan 2026-12-02 (lanjutan): seluruh sprite dunia jadi model 3D

Atas permintaan pemilik, semua bangunan (14), pohon, lampu, kendaraan, perahu, dan pejalan kaki di dunia dimodelkan 3D secara prosedural dan dirender dengan Blender (`tools/blender/render_sprites.py`); pegunungan latar juga render 3D (`tools/blender/render_backdrop.py`). Atlas v3 memakai `assets/sprites3d/`; jalur legacy tidak berubah. Menyusul: rumah warga, jembatan, awan, ikon aplikasi, dan bingkai langkah pejalan kaki. Keterbatasan jujur: model low-poly sederhana, tanah/jalan/air masih gambar kode 2D, potret UI masih ilustrasi lama (KNOWN-ISSUES #55). Hasil test build akhir: `npm test` 500/500, suite browser 269/269, legacy byte-identik. Screenshot: `docs/design/qa/2026-12-02-3d/`.

## 5d. Pembaruan 2026-12-02 (putaran kreatif terakhir)

Jendela bangunan menyala saat malam (lintasan render kedua), bianglala berputar dengan gondola menggantung, hiasan level dari data nyata (umbul-umbul ≥ Lv 3, bintang + balon ≥ Lv 5), kembang api saat laba harian memecahkan rekor riwayat, balon udara, layang-layang di atas sawah, dan bebek di kolam. Ditambah variasi warga (ibu berhijab, petani, anak SD, pegawai batik) dan kendaraan. Cek otomatis baru W133a–b (atlas 3D + lapisan dunia). Hasil test build final: `npm test` 500/500, suite browser 271/271, legacy byte-identik. Yang baru terverifikasi lewat screenshot saja (belum ada cek otomatis): putaran roda bianglala dan kembang api (KNOWN-ISSUES #56).

## 6. Keterbatasan (jujur)

1. **Leaderboard SEMENTARA, belum anti-curang** (KNOWN-ISSUES #49): kekayaan dihitung server, tetapi dari isi save yang dikirim klien. Verifikasi sungguhan butuh ekonomi server-authoritative.
2. **Tampilan mengikuti susunan referensi, bukan identik.** Referensi adalah lukisan konsep; sejak 2026-12-02 bangunan/pohon/kendaraan/gunung adalah render 3D low-poly buatan repo, sedangkan tanah, jalan, air, sawah, dan skyline masih gambar vektor buatan kode.
3. **FPS perangkat nyata belum diukur**; semua angka performa dari headless. Kualitas adaptif hanya mengukur di bawah otomasi.
4. **Email (SMTP) belum diuji dengan server SMTP sungguhan**; tanpa SMTP, tautan verifikasi/reset hanya dicetak di log server.
5. **Backend belum di-deploy terverifikasi** di VPS pemilik dari sesi ini; jalur uji memakai PostgreSQL lokal.
6. **Satu kota per scene** di v3; minimap tidak punya panah ganti kota.
7. **Offline/PWA** diuji dengan emulasi; prompt pasang PWA butuh HTTPS nyata.
8. Musik dan suara adalah sintesis WebAudio sederhana (tanpa file musik berlisensi).
9. Fitur di gambar referensi yang tidak ada di game (Pass Juragan, Hadiah Harian, kotak surat, Event Ramadan) sengaja **tidak** dibuat atau dipalsukan.

## 7. Konfigurasi & menjalankan

```bash
npm ci                      # dependensi game
npm run build:vite          # build v3 → dist-v3/
npm run dev                 # server pengembangan Vite
npm run build               # jalur legacy satu-file → dist/index.html
npm test && npm run typecheck
node tests/world-browser.test.js   # suite browser (butuh Chromium Playwright)
npm run profile             # profil performa → build/perf-report.json
```

Backend (`server/`): salin `server/.env.example` ke `server/.env`, isi `DATABASE_URL` + `JWT_SECRET`, lalu `cd server && npm ci && npm start`. Panduan lengkap, keamanan, dan unit systemd: `docs/BACKEND.md`.

## 8. Deploy

- **Game v3:** `dist-v3/` adalah situs statis (HTML + JS + atlas + service worker). Paling sederhana: sajikan lewat backend dengan `STATIC_DIR=../dist-v3` (origin sama, tanpa CORS), lalu HTTPS via `tailscale serve` atau reverse proxy berdomain.
- **Game legacy:** `dist/index.html` satu file, bisa dibuka langsung atau di-host di mana saja.
- Tidak ada merge ke `main` dan tidak ada deploy produksi yang dilakukan dari branch ini.

## 9. Screenshot

- Sebelum QA visual: `docs/design/qa/2026-12-01/`
- Sesudah QA visual: `docs/design/qa/2026-12-01-sesudah/` (desktop 1536×864, mode bangun, HP 390×844)
- Referensi pemilik: `docs/design/references/master-gameplay.png`
