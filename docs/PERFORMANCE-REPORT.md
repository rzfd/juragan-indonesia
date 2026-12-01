# PERFORMANCE REPORT

Pembaruan terakhir: 2026-12-01 (**Fase 9 — tes akhir lintas breakpoint**; laporan angka tetap milik run fase 8 subsistem 1 di bawah). Tambahan fase 9: sweep W128 pada **seluruh 9 breakpoint spec di atas halaman hidup yang sama** (bukan konteks segar per baris) — dunia tetap dirender, HUD terisi, **overflow-x NOL di semua**, HUD desktop satu baris 54 px, HUD ponsel (≤720px) membungkus dua baris tertib ≤112 px, **error konsol/halaman NOL sepanjang sweep** (browser W129) — konsisten dengan pengukuran fase 8 di bawah. Tidak ada perubahan mesin render fase 9 (hanya CSS cangkang: HUD 3 zona, badge rail, aksen Bangun, kartu kinerja kiri-bawah — tanpa efek frame-time yang terukur: puncak-4x pun tidak membebani). Angka di bawah adalah **output nyata** harness `npm run profile` (`tools/profile.mjs`) di mesin pengembangan ini — bukan perkiraan, bukan klaim perangkat. Reproduksi: `npm run build:vite && npm run profile` (butuh dist-v3 + chromium Playwright). Artefak lengkap: `build/perf-report.json`.

## Pembaruan 2026-12-02 (putaran kreatif) — jendela malam, bianglala berputar, hiasan level, balon/bebek/layang-layang

Run `npm run profile` pada build sebelum variasi aktor (variasi hanya mengganti tekstur): objek Pixi ±460 → **±497**, heap 14–20 MB, error konsol nol. Fps dinding headless: 1920×1080 **4,4** · 1440×900 6,7 · 1366×768 7,4 · 1280×720 **8,2** · HP 390×844 **9,7** · 360×800 11,6 · 430×932 14,6 · tablet 9,7 · puncak 4× 8,2 (desktop) / 14,1 (HP). Antar-run headless angka ini bergoyang beberapa fps (HP 390×844: 13,5 pada run sebelumnya), jadi tidak ada regresi yang bisa disimpulkan. Atlas kini 2048×2223 (±3,3 MB PNG). Tetap **bukan FPS perangkat nyata**.

## Pembaruan 2026-12-02 (sprite 3D) — setelah semua sprite dunia diganti render Blender

Run ulang `npm run profile` (headless, raster perangkat lunak, metode sama): objek Pixi ±440 → **±460**, DOM 426, heap 14–23 MB, error konsol nol. Fps dinding headless: 1920×1080 **3,3** · 1440×900 5,5 · 1366×768 6,3 · 1280×720 **6,8** · HP 390×844 **13,5** · 360×800 16,1 · 430×932 12,3 · tablet 7,7–7,8 · puncak 4× 6,4 (desktop) / 12,2 (HP). Dibanding run sebelum sprite 3D angkanya setara atau sedikit lebih baik (bukan lebih buruk) — sprite 3D hanya mengganti tekstur; atlas membesar ke 2048 px lebar dan ada satu tekstur latar `gunung.webp` (2560×547). Tetap berlaku: ini baseline regresi headless (KNOWN-ISSUES #28), **bukan FPS perangkat nyata**, yang belum diukur.

## Pembaruan 2026-12-02 — setelah medan menyatu, pegunungan, air hidup, dan efek game feel

Run ulang `npm run profile` (headless, raster perangkat lunak): objek Pixi ±373 → **±440**, heap 17–20 MB, DOM 405. **Fps dinding headless turun** di desktop (1920×1080: 5,9 → 2,7 · 1280×720: 9,2 → 5,4 · HP 390×844: 19,8 → 12,9) — tekstur rumput ubin, bayangan/cahaya bertepi kabur, dan lapisan gunung menambah beban isi piksel yang mahal tanpa GPU. Frame-time terukur monitor tetap ±98 ms (terjepit kadens headless). Overflow: tidak ada. Error konsol: nol. **Belum diukur di perangkat ber-GPU nyata** — di sana beban isi piksel seperti ini biasanya ringan, tetapi itu belum dibuktikan. Penghematan yang sudah dipasang: lapisan cahaya malam tidak digambar saat siang. Opsi berikutnya bila perangkat lemah tersendat: `cacheAsTexture` untuk latar gunung + medan, dan menurunkan jumlah bayangan lewat monitor kualitas adaptif.

## Pembaruan 2026-12-01 — setelah pemandangan & bayangan QA visual fase 9

Run ulang `npm run profile` (headless, sama metodenya) setelah dunia memenuhi layar: **objek Pixi 47 → ±373** (petak luar, pohon, semak, bayangan), **DOM 297 → 406** (ikon HUD/tombol), **heap ±9,5 → 15–22 MB**. Frame-time desktop **tidak berubah** (avg ±98 ms, tetap didominasi kadens headless ±10 fps); HP 390×844 avg 52 ms / p95 67 ms. Overflow: tidak ada di 9 breakpoint. Error konsol: nol. FPS perangkat nyata masih belum diukur. Opsi bila perangkat lemah tersendat: `cacheAsTexture` untuk lapisan pemandangan statis & bayangan.

## Metode

- **Dunia nyata, bukan stub**: aplikasi v3 (`dist-v3`) di-serve lokal, dibuka di **chromium headless** (Playwright 1.65). Boot dari progres pemain fixture Hari 62 (prefs tamu + save lastTs segar — tanpa gerbang, tanpa tawaran offline), jam dunia diset **siang** (`__W3.debug.setHour(12)` — jam 0 fixture memang sepi: `trafficFactor` 0,35) sehingga lalu lintas/pejalan/pelanggan hidup, ekonomi per jam berjalan.
- **Sembilan breakpoint spec §Performance and QA**: desktop 1920×1080, 1440×900, 1366×768, 1280×720; mobile 390×844, 360×800, 430×932; tablet 768×1024, 1024×768. Tiap baris = konteks browser SEGAR (boot bersih).
- **Yang diukur per breakpoint**: fps dinding (jumlah callback rAF nyata / detik pada jendela 4 dtk), fps ticker Pixi, distribusi frame-time 64 frame terakhir (avg/p50/p95/maks dari hook `__W3.perf()` — monitor fase 8 `src/ts/quality.ts`), jumlah aktor hidup per kelas, jumlah objek tampilan Pixi (traversal scene graph), sprite model + entitas, node DOM, ukuran kanvas CSS vs backing px, resolusi renderer, heap JS (`performance.memory`), overflow horizontal shell, error konsol/halaman.
- **Dua pembanding**: puncak (kecepatan waktu 4× — ekonomi/logistik/kurir berjalan 4× lebih cepat) di 1280×720 & 390×844; **A/B resolution scaling** (resolusi 1 vs 2) di 1280×720.

## Hasil pengukuran (run terakhir, dunia Hari 62 jam siang, aktor + ekonomi hidup)

| breakpoint | mode | fps dinding | fps ticker | avg ms | p50 | p95 | maks | kendaraan | pejalan | objek Pixi | sprite model | DOM | kanvas CSS | backing px | res | heap MB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| desktop-1920×1080 | idle 1x | 7,9 | 10 | 98,7 | 100 | 100 | 100 | 7 | 4 | 47 | 16 (4 entitas + 12 dekor) | 297 | 1920×1080 | 1920×1080 | 1 | 9,5 |
| desktop-1440×900 | idle 1x | 5,8 | 6 | 98,9 | 100 | 100 | 100 | 7 | 4 | 47 | 16 | 297 | 1440×900 | 1440×900 | 1 | 9,5 |
| desktop-1366×768 | idle 1x | 8,1 | 2,7 | 97,8 | 100 | 100 | 100 | 8 | 4 | 48 | 16 | 297 | 1366×768 | 1366×768 | 1 | 9,5 |
| desktop-1280×720 | idle 1x | 8,7 | 10 | 98,3 | 100 | 100 | 100 | 8 | 4 | 48 | 16 | 297 | 1280×720 | 1280×720 | 1 | 9,5 |
| mobile-390×844 | idle 1x | 11,6 | 6 | 74,7 | 66,7 | 100 | 100 | 8 | 4 | 48 | 16 | 297 | 390×844 | 390×844 | 1 | 10,1 |
| mobile-360×800 | idle 1x | 15,1 | 10 | 66,7 | 66,6 | 100 | 100 | 8 | 4 | 48 | 16 | 297 | 360×800 | 360×800 | 1 | 10,7 |
| mobile-430×932 | idle 1x | 8,9 | 4,6 | 93 | 100 | 100 | 100 | 8 | 4 | 48 | 16 | 297 | 430×932 | 430×932 | 1 | 9,5 |
| tablet-768×1024 | idle 1x | 9,7 | 12 | 93,9 | 100 | 100 | 100 | 8 | 4 | 48 | 16 | 297 | 768×1024 | 768×1024 | 1 | 9,5 |
| tablet-1024×768 | idle 1x | 6,9 | 10 | 98 | 100 | 100 | 100 | 7 | 4 | 47 | 16 | 297 | 1024×768 | 1024×768 | 1 | 9,5 |
| desktop-1280×720 | **puncak 4x** | 7,4 | 5 | 99,7 | 100 | 100 | 100 | 9 | 5 | 49 | 16 | 297 | 1280×720 | 1280×720 | 1 | 9,5 |
| mobile-390×844 | **puncak 4x** | 7,3 | 10 | 93,2 | 100 | 100 | 100 | 9 | 5 | 49 | 16 | 297 | 390×844 | 390×844 | 1 | 9,5 |
| desktop-1280×720 | **res 2** | **1,5** | 1,6 | 96,8 | 100 | 100 | 100 | 5 | 3 | 44 | 16 | 297 | 1280×720 | **2560×1440** | 2 | 9,5 |

- **Overflow horizontal shell: TIDAK ADA** pada seluruh 9 breakpoint (shell fullscreen tanpa scroll tetap utuh dari 360×800 sampai 1920×1080). **Error konsol/halaman: NOL** pada seluruh 12 pengukuran.
- **Monitor kualitas fase 8** jujur membaca realita headless: level terukur 0 (rata-rata frame ±100 ms > ambang 66 ms) di semua breakpoint; **di bawah otomasi (`navigator.webdriver`) monitor hanya MENGUKUR** — `applied=2` (penuh), faktor densitas 1 — supaya suite browser tetap deterministik. Pemain nyata mendapatkan adaptasi otomatis.
- Variasi antar-run di mesin ini nyata (mis. 1920×1080 fps dinding 6,7 vs 7,9 pada dua run berurutan) — beban CPU mesin ikut bermain; angka di atas = run terakhir, artefak JSON menyimpan baris lengkapnya.

## Temuan (dibaca dari data, bukan asumsi)

1. **Kadens headless, bukan biaya aplikasi, yang mendominasi**: p50/p95/maks frame-time **seragam 100 ms** di seluruh ukuran desktop — kompositor headless berdetak ±10 fps (KNOWN-ISSUES #28 terkonfirmasi ulang dengan data). Kesimpulan jujur: angka headless = **baseline regresi** untuk membandingkan perubahan antar-commit, **bukan** klaim fps perangkat nyata.
2. **Simulasi BUKAN bottleneck**: puncak 4× (ekonomi per jam, logistik, kurir, berita berjalan 4× lebih cepat + armada terisi 9 kendaraan/5 pejalan) **tidak mengubah frame-time terukur** (avg 99,7 vs 98,3 ms — keduanya menempel di kadens). Muat sim saat ini kecil: 16 sprite model (4 entitas + 12 dekorasi), 47–49 objek tampilan Pixi, 7–9 kendaraan + 4–6 pejalan, 297 node DOM, heap 9,5–10,7 MB.
3. **Fill-rate yang dominan saat beban naik** — dua bukti arah yang sama: (a) viewport mobile (kanvas kecil) frame-time-nya LEBIH RENDAH (66–93 ms) daripada desktop (~98 ms) di raster perangkat-lunak; (b) **resolution scaling A/B: resolusi 2 (backing 2560×1440 = 4× piksel) menjatuhkan fps dinding 8,7 → 1,5 (≈5,8×)** pada viewport yang sama. Implikasi kebijakan: **`renderer.resolution` adalah tuas adaptif berdampak terbesar untuk perangkat fill-bound (GPU kelas bawah / DPR tinggi)** — tuasnya kini ada (`__W3.debug.setResolution`, dipakai harness ini); kebijakan otomatis resolusi menunggu data perangkat nyata (jujur: tidak tersedia di lingkungan ini).
4. **DOM tidak membengkak**: 297 node konstan di semua resolusi (HUD/panel/minimap di-render ulang per event, bukan per frame — arsitektur fase 4 tetap terjaga saat dunia+ekonomi hidup).

## Kualitas adaptif yang dikirim (dan yang sengaja belum)

- **Dikirim**: monitor frame-time murni `src/ts/quality.ts` (ring 64 frame, ambang anggaran **40/66 ms** ≈ 25/15 fps, histeresis turun 3 dtk / naik 6 dtk, jepit lonjakan 250 ms — deterministik, diuji `tests/quality.test.js` Q0–Q8) + penerapan level → **densitas AMBIENT** dunia (`ActorSys.q`: kendaraan/pejalan lalu-lalang saja; pelanggan, antrean, kurir pengiriman = representasi sim dan TIDAK pernah disembunyikan — diuji A1–A5: q=1 eksplisit ≡ tanpa q byte-per-byte; q=0,3 menipiskan ambient 4,30→1,51 kendaraan / 4,46→1,67 pejalan pada seed yang sama).
- **Kejujuran kalibrasi**: ambang = anggaran waktu-frame (turun saat rata-rata >40/66 ms bertahan), BUKAN hasil pengukuran perangkat target — tidak ada perangkat nyata di lingkungan ini (blocker lama #28/#3). Headless membuktikan **mekanismenya** (level terukur 0 saat lambat), bukan nilai ambangnya di perangkat.
- **Kejujuran otomasi**: `navigator.webdriver` (Playwright) → monitor **mengukur + melapor** (`__W3.perf()`) tetapi **tidak menerapkan** otomatis — suite browser 224+ cek tetap deterministik; jalur penerapan tetap teruji lewat paksaan eksplisit `__W3.debug.setQuality` (browser W115b).
- **Sengaja belum** (tercatat supaya tidak menguap): penurunan **resolusi otomatis** mengikuti level (data §3 menunjukkan tuas ini berdampak terbesar — menunggu data perangkat nyata supaya tidak arbitrer); partikel hujan mengikuti level (overlay hujan = satu pola tiled murah, biayanya kecil); culling per-viewport (scene saat ini kecil, 47–49 objek — belum terbukti perlu).

## Yang TIDAK diukur (jujur)

- **Draw calls**: PixiJS v8 tidak mengekspos penghitung tanpa instrumentasi render — tidak dipalsukan; muat scene kecil (47–49 objek tampilan) membuat angka ini rendah prioritas.
- **FPS perangkat nyata** (desktop 120 Hz / mobile 60 Hz, GPU nyata): butuh perangkat/perontokan nyata di luar lingkungan ini — tetap terbuka untuk pemilik (spec "Target 60 FPS capable mobile, up to 120 desktop" **belum diklaim tercapai**; yang terbukti: mekanisme adaptif + baseline regresi + muat sim yang tidak membebani).
- **Memory jangka panjang** (drift heap berjam-jam): heap terukur 9,5–10,7 MB pada jendela detik-menit; pengukuran sesi panjang menyusul bila dibutuhkan.

## Reproduksi

```
npm run build:vite        # dist-v3 dari sumber (atlas via .venv/bin/python)
npm run profile           # 12 pengukuran (9 breakpoint + 2 puncak + 1 res-A/B)
```

Keluaran: tabel markdown ke stdout + `build/perf-report.json` (baris lengkap per pengukuran). Harness membaca `__W3.perf()` (hook fase 8) untuk distribusi frame — menghindari jebakan aliasing pengukuran gerak (pelajaran #27: selalu ukur dari jarak/jumlah monotonik, bukan fase modulo).
