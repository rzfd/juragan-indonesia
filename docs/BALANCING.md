# BALANCING — hasil simulasi aktual

Pembaruan terakhir: 2026-12-01 (**fase 9 — balancing akhir di atas data**): milestone penutup TIDAK mengubah satu pun formula — kebijakan "no arbitrary balancing" (spec §Idle and progression) tetap; hasil aktual di bawah diverifikasi ulang lewat rantai `npm test` (termasuk `test:progression` 39 cek + `test:balance` angka identik tabel fase 0) pada run segar fase 9. Temuan struktural + titik keputusan pemilik tetap di bagian bawah file ini (kapasitas toko di atas batas sejak awal, gating franchise Lv 30, m9 kini tercapai via tombol jual lisensi fase 7 penutup — terbukti end-to-end browser W114o/p). File ini adalah dokumentasi hasil **AKTUAL** simulasi progression spec §Idle and progression ("Simulate 1/7/30/90/180/365 game days and document actual results; no arbitrary balancing") — setiap angka di bawah adalah output run `npm run test:progression` (`tests/progression.test.js`, seed 12345, dua run berturut-turut identik byte-per-byte), bukan target karangan. **Tidak ada formula yang diubah oleh milestone ini** — semua hasil berlatar rumus legacy yang disalin EKSAK ke modul murni v3 (paritas dibuktikan test lain); temuan yang perlu keputusan pemilik dicatat jujur di bagian bawah.

## Metode

- **Mesin**: modul murni v3 (`src/ts/economy.ts` simHour/endDay + `company/manage/build/fleet/tutorial/missions/offline/world/hud/data`) dibundel esbuild in-memory SATU salinan — perilaku = jalur v3 nyata.
- **Titik awal**: state `newGame(false)` ASLI — **PR0 membuktikan `newGameState()` ≡ `newGame(false)` legacy byte-per-byte** (jsdom `dist/index.html`, `Math.random` dipatok 0,5 → seed 1073741823/wseed 5000; staff awal + 5 kandidat + petak dibentuk fungsi modul murni yang sama dengan urutan panggilan RNG LCG yang sama).
- **Strategi × horizon**: 4 strategi × {1, 7, 30, 90, 180, 365} hari = 24 run; 365 hari = 3 siklus penuh kurva musiman 120-hari (SEASONS) + kurva per jam (CURVE).
- **Strategi** (model pemain; semua aksi lewat modul murni ber-guard, tolakan = no-op jujur):
  - **pasif** — tanpa satu pun aksi (baseline idle murni).
  - **ekspansi** — bangun bisnis tiap 5 hari (rotasi gerobak/kios/warung/resto; sukamaju, tiap hari ke-10 bandung) — padanan strategi ekspansi `tests/balance.test.js`.
  - **utang** — pinjam 60 jt hari 1 (plafon fresh 60,9 jt) lalu bangun resto tiap 3 hari — padanan strategi utang balance test.
  - **juragan** — pemain aktif penuh: 9 langkah tutorial hari 1–6, klaim semua misi siap tiap MALAM hari (buku harian sudah terisi — pemain nyata mengklaim saat misi selesai, bukan pagi saat buku kosong), riset berurutan (ops→auto→eff→mkt→rantai→menu→fr), rekrut maksimal 1/hari HANYA bila ada slot penugasan produktif + latih + promosi + upgrade + beli item menu + servis armada + beli motor tiap 30 hari + ekspansi bertahap (toko tiap 10 hari, ternak/pabrik cirebon tiap 40 hari).
- **Invariant tiap run (dilanggar = test GAGAL)**: selisih kas per jam = 0; stok tidak pernah negatif; identitas kas akhir `kas = 120 jt + pinjaman + (total.inc − total.exp − total.capex) + bonus kas misi`; identitas permata `gems = 200 + 25×(lv−1) + 20×langkah tutorial + hadiah misi` (tidak ada sumber lain — `gemshop`/`music` memang belum dipot, #43/#46); XP `0 ≤ xp < need(lv)`; tanpa NaN; deterministik.
- Pemetaan jujur yang perlu diketahui membaca angka: pasif/ekspansi/utang = pemain **tanpa engagement tutorial** (mengisolasi ekonomi); juragan = engagement penuh. Langkah tutorial `camera` di sim = **input pemain yang dimodelkan** (aturan input-only milik wiring aplikasi — dibuktikan browser W112f bahwa gerakan programatik TIDAK memajukan; sim node tidak punya kamera). Langkah `afk` = klaim offline SUNGGUH `runOffline()` modul fase 5.3(3) lalu `tut('afk')` (padanan urutan v2.js 230-231). "Hari" = 24 jam sim mulai jam 08:00 (semantik `tests/balance.test.js`).

## Hasil utama — strategi × horizon (seed 12345)

| strategi | hari | Lv | XP | permata | kekayaan bersih | kas akhir | bisnis | karyawan | riset (Σlvl) | misi diklaim | kas minimum |
|---|---|---|---|---|---|---|---|---|---|---|---|
| pasif | 1 | 1 | 172 | 200 | 266 jt | 120,6 jt | 1 | 2 | 0 | 0 | 120 jt |
| pasif | 7 | 3 | 141 | 250 | 263 jt | 120,5 jt | 1 | 2 | 0 | 0 | 120 jt |
| pasif | 30 | 5 | 965 | 300 | 252 jt | 120,7 jt | 1 | 2 | 0 | 0 | 120 jt |
| pasif | 90 | 8 | 2.035 | 375 | 242 jt | 120,7 jt | 1 | 2 | 0 | 0 | 120 jt |
| pasif | 180 | 11 | 1.721 | 450 | 248 jt | 126,2 jt | 1 | 2 | 0 | 0 | 118,5 jt |
| pasif | 365 | 15 | 2.479 | 550 | 285 jt | 162,9 jt | 1 | 2 | 0 | 0 | 118,5 jt |
| ekspansi | 1 | 1 | 193 | 200 | 262 jt | 105 jt | 2 | 2 | 0 | 0 | 104,4 jt |
| ekspansi | 7 | 3 | 519 | 250 | 253 jt | 84 jt | 3 | 2 | 0 | 0 | 83,5 jt |
| ekspansi | 30 | 6 | 2.855 | 325 | 226 jt | 16 jt | 6 | 2 | 0 | 0 | 13,5 jt |
| ekspansi | 90 | 12 | 1.582 | 475 | 243 jt | 19,2 jt | 8 | 2 | 0 | 0 | **0,3 jt** |
| ekspansi | 180 | 17 | 3.548 | 600 | 287 jt | 19,3 jt | 12 | 2 | 0 | 0 | 0,3 jt |
| ekspansi | 365 | 26 | 13.078 | 825 | 465 jt | 26,8 jt | 26 | 2 | 0 | 0 | 0,3 jt |
| utang | 1 | 1 | 262 | 200 | 247 jt | 115,1 jt | 2 | 2 | 0 | 0 | 114 jt |
| utang | 7 | 3 | 1.189 | 250 | 225 jt | 50 jt | 3 | 2 | 0 | 0 | 49 jt |
| utang | 30 | 7 | 744 | 350 | 214 jt | 51,2 jt | 3 | 2 | 0 | 0 | 49 jt |
| utang | 90 | 11 | 3.252 | 450 | 205 jt | 50,4 jt | 3 | 2 | 0 | 0 | 49 jt |
| utang | 180 | 15 | 3.372 | 550 | 171 jt | 17,3 jt | 3 | 2 | 0 | 0 | 17,2 jt |
| utang | 365 | 20 | 9.995 | 675 | 192 jt | 37,9 jt | 3 | 2 | 0 | 0 | 13,3 jt |
| juragan | 1 | 1 | 218 | 240 | 256 jt | 87,5 jt | 2 | 2 | 0 | 0 | 87 jt |
| juragan | 7 | 4 | 38 | 455 | 234 jt | 13,2 jt | 3 | 3 | 0 | 0 | 9,9 jt |
| juragan | 30 | 8 | 750 | 675 | 233 jt | 22,4 jt | 3 | 3 | 5 | 12 | 9,9 jt |
| juragan | 90 | 14 | 6.412 | 1.420 | 263 jt | 13,8 jt | 6 | 3 | 11 | 51 | 3,1 jt |
| juragan | 180 | 24 | 9.213 | 3.210 | 362 jt | 27,8 jt | 8 | 14 | 25 | 150 | 3,1 jt |
| juragan | 365 | **69** | 9.440 | **15.420** | **6,57 M** | 361,7 jt | 27 | 25 | 31 | **688** | 2,3 jt |

Stok habis 0 di SEMUA run (beli-otomatis porsi menjaga resto); selisih kas 0 di semua run. Tutorial juragan: 9/9 selesai hari 6 (+180 permata early-reward — fase 7 subsistem 1 nyata dalam sim).

Pembacaan jujur:

- **Idle murni layak tapi lambat** (pasif 365: Lv 15, +43 jt kas setahun, worth 285 jt) — persis posisi spec "easy to play difficult to master".
- **Ekspansi tanpa manajemen = kas selalu ketat** (kas minimum 0,3 jt sejak hari 90-an; bangun baru terhenti oleh guard dana; worth tetap tumbuh ke 465 jt lewat 26 bisnis) — tradeoff nyata, bukan keuntungan otomatis.
- **Utang dibayar bunga 0,08%/hari** (60 jt → ±17,6 jt setahun) dan strategi ini paling kecil kekayaannya (192 jt) — pinjaman mahal bila tidak diputar.
- **Juragan menggandakan skala orde** (worth 6,57 M = 23× pasif; Lv 69; 688 klaim misi; riset 31 termasuk Franchise 3/3 maksimal) — mesin progression (XP dari pendapatan, permata dari level/tutorial/misi, misi harian berulang) terbukti menghubungkan aksi → hadiah → kapasitas → pendapatan.

## Perkembangan dalam 365 hari (checkpoint hari game tertutup)

| hari | juragan Lv | permata | kas | worth | bisnis | karyawan | riset | | hari | ekspansi Lv | permata | kas | worth | bisnis |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1 | 240 | 88 jt | 256 jt | 2 | 2 | 0 | | 1 | 1 | 200 | 105 jt | 262 jt | 2 |
| 7 | 4 | 455 | 13 jt | 234 jt | 3 | 3 | 0 | | 7 | 3 | 250 | 84 jt | 253 jt | 3 |
| 30 | 8 | 675 | 22 jt | 233 jt | 3 | 3 | 5 | | 30 | 6 | 325 | 16 jt | 226 jt | 6 |
| 90 | 14 | 1.420 | 14 jt | 263 jt | 6 | 3 | 11 | | 90 | 12 | 475 | 19 jt | 243 jt | 8 |
| 180 | 24 | 3.210 | 28 jt | 362 jt | 8 | 14 | 24 | | 180 | 17 | 600 | 19 jt | 287 jt | 12 |
| 365 | 69 | 15.420 | 361 jt | 6.570 jt | 27 | 25 | 31 | | 365 | 26 | 825 | 27 jt | 465 jt | 26 |

Kurva juragan sehat: kas dipakai untuk investasi (rekrut/riset/upgrade) → sempit di hari 30–180 (kas minimum 2–3 jt, tidak pernah minus) → akhir tahun 361 jt setelah kompaun.

## Kurva permintaan tahunan (365 hari = 3 siklus 120-hari)

- **15 event musiman dimulai** di setiap run 365 hari (Ramadan/Lebaran/Libur Sekolah/Harbolnas/Tahun Baru × 3 siklus, hari cyc 20/34/60/90/116 (+120, +240)) — PR3a.
- **Pengali musiman DIBUKTIKAN di rumus asli** (klon state akhir, seed sama → jitter sama → rasio murni pengali): Lebaran `demandHour` warung ×**1,600000000** eksak; Harbolnas kios ×**1,500000000** eksak — PR3b/c.
- **Kurva per jam CURVE DIBUKTIKAN di rumus asli**: resto 12:00 vs 10:00 = ×**3,666666667** eksak (= 0,55/0,15) — PR3d.
- **Ujung-ke-ujung** (juragan 365): pelanggan kuliner tak terlayani di jendela Lebaran naik **×1,67 / ×3,62 / ×4,17** per siklus vs 7 hari baseline (pengangkatan permintaan nyata sampai ke lapangan) — PR3e.
- **Pendapatan** kuliner non-resto naik lebih halus (**×1,07 / ×2,23 / ×1,31**) karena toko beroperasi di/dekat batas kapasitas sejak awal — jam puncak sudah penuh sebelum musim; musim menambah ANTRIAN (lost), bukan omzet. Rasio resto-saja pasif ×1,07–1,15 (kapasitas+stok membatasi). Ini temuan struktural, lihat bawah.

## Kurva permintaan per jam — pelanggan terlayani nyata (pasif 365 hari)

| jam | 0–9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22–23 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| pelanggan | 0 | 1.639 | 2.708 | 2.714 | 2.720 | 2.140 | 1.614 | 2.223 | 2.714 | 2.716 | 2.708 | 2.729 | 2.288 | 0 |

Bentuk terbaca: jam tutup nol; bahu kurva (10:00, 15:00, 21:00) lebih rendah; dataran puncak RATA ±2.700 (= kapasitas ~7,4/jam × 365) karena permintaan puncak > kapasitas — pelanggan terlayani = `min(kurva permintaan, kapasitas)`. Dataran inilah alasan upgrade/rekrut/riset bernilai di game ini.

## Kategori uang setahun (dari buku legacy, 365 hari)

| pasif |  | juragan |  |
|---|---|---|---|
| Penjualan | +636 jt | Penjualan | +19.322 jt |
| | | Penjualan Pasar (ternak surplus) | +1.184 jt |
| − Bahan Baku (porsi otomatis resto) | −321 jt | − Bahan Baku | −8.417 jt |
| − Sewa & Operasional | −195 jt | − Sewa & Operasional | −1.815 jt |
| − Gaji | −49 jt | − Gaji | −437 jt |
| − Logistik | −27 jt | − Riset | −398 jt |
| | | − Pemasaran (promosi) | −306 jt |
| | | − Pelatihan | −136 jt |
| | | − Logistik | −111 jt |
| | | − Operasional (pabrik) | −11 jt |

Pasif: setengah omzet resto habis untuk porsi bahan baku (margin kotor ~50% sebelum sewa) — sesuai `ref` 22 rb vs `porsiPrice` ~10,5 rb.

## Misi & progression (juragan)

- **14 dari 15 misi utama/pencapaian terklaim**: m1, m2, m3, m4, m5, m6, m7, m8, a1, a2, a3, a4, a5, a6. **Satu-satunya yang tak tercapai: m9 'Jual franchise pertama'** — aksi jual lisensi franchise masih yatim legacy tanpa tombol v3 (KNOWN-ISSUES #43 — riset Franchise-nya sendiri sudah 3/3 maksimal di sim, jadi yang hilang murni AKSInya).
- **Misi harian berulang sepanjang tahun**: d2 (latih) ×179, d3 (promosi) ×83, d5 (servis) ×18; d1 (800 pelanggan/hari) ×217 dan d4 (pendapatan 30 jt/hari) ×177 — tercapai di paruh kedua tahun ketika kapasitas sudah tumbuh; di 30 hari pertama ekonomi fresh-game memang belum sampai sana (jujur: klaim D30 = 12, semuanya d2/d3/d5).
- **Permata juragan 365 = 15.420 terurai eksak**: 200 awal + 25×68 (naik level) + 20×9 (tutorial) + 13.340 (hadiah misi) — identitas diverifikasi per run.
- **Level 30 (misi m8, wilayah Bali, riset Franchise) tercapai hari ke-210** pada laju juragan (diukur langsung oleh harness, keluaran `[gerbang Lv 30]`); ekspansi/utang/pasif TIDAK mencapainya dalam 365 hari (Lv 26/20/15) — konten tahun-2 bagi semua kecuali pemain sangat aktif, konsisten dengan save fixture pemain nyata (Hari 62 · Lv 31, pemain multi-tahun).

## Temuan balancing (jujur, untuk keputusan pemilik — TIDAK ada formula yang diubah)

1. **Toko kuliner/retail beroperasi di atas batas kapasitas sejak awal** (`base` × pengali permintaan ≈ 2–3× `cap` di jam puncak): pengangkatan musiman ×1,6 hampir tak terlihat di omzet jam puncak (hanya di bahu kurva) dan muncul sebagai pelanggan TIDAK terlayani ×1,7–5,5. Efek nyata: musim terasa lewat antrean/lost, bukan pendapatan. Kalau pemilik ingin musim terasa di pendapatan, opsi desainnya menaikkan kapasitas awal atau menurunkan `base` — **keputusan di tangan pemilik, tidak diubah diam-diam** (paritas legacy harus dipecah dulu secara sadar).
2. **Franchise gating**: riset Franchise butuh Lv 30 + riset ops 3 — juragan mencapainya hari ke-210 (diukur harness; ekspansi/utang/pasif tidak sampai dalam setahun) tapi A_JUAL franchise belum ada di v3 (#43) → royalti franchise (`inc 'Royalti Franchise'`) tidak pernah muncul di sim. Spek menyebut "slow franchise progression" — datanya: aktif = ±7 bulan game; selain itu tak terjangkau setahun. Menyatukan dengan temuan m9: sapu #43 sekaligus membuka loop franchise end-to-end.
3. **Bunga pinjaman 0,08%/hari** membuat strategi utang termahal dalam worth jangka panjang (192 jt vs 285 pasif) bila pinjaman tidak diputar menjadi aset produktif — tradeoff sehat; tidak perlu perubahan.
4. **Ambang kas strategi juragan awalnya salah kelas 10×** saat harness ditulis (guard 400 jt vs kas nyata puncak 160 jt) — angka di atas memakai ambang terkalibrasi ke ekonomi aktual (guard 8–40 jt per aksi); dicatat sebagai pengingat bahwa model pemain HARUS diskalakan ke ekonomi nyata, bukan angka karangan.
5. `kasMin` juragan 2,3 jt (dan ekspansi 0,3 jt) — positif sepanjang tahun tapi ketat; guard dana modul murni bekerja (tidak ada bangkrutan diam-diam).

Reproduksi: `npm run test:progression` (≈20 detik, deterministik; output tabel lengkap di stdout). Perubahan formula apa pun di masa depan harus mengubah angka file ini lewat run segar — jangan sunting manual.
