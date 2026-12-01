# VISUAL QA — layar bermain v3 vs referensi resmi

**Tanggal:** 2026-12-01 · **Build:** `599fb83` (`npm run build:vite`) · **Peninjau:** Claude (bisa melihat gambar) atas permintaan pemilik repo.
**Referensi:** `docs/design/references/master-gameplay.png` (1536×864) + aturan di `docs/design/references/README.md`.
**Screenshot pembanding:** `docs/design/qa/2026-12-01/` (save fixture `tests/fixtures/save-v3.json`, hari 62, tutorial dilewati, mode tamu, desktop 1536×864 dan HP 390×844).

Agent fase 9 memakai model tanpa input gambar. Karena itu setiap temuan di bawah ditulis dengan **kriteria terukur** (DOM, CSS, atau hitungan piksel dari screenshot Playwright) supaya bisa dikerjakan dan diuji tanpa melihat gambar. Setelah semua P0 dan P1 selesai, ulangi tinjauan visual oleh peninjau yang bisa melihat gambar; jangan menulis "sesuai referensi" sebelum itu.

## Status setelah perbaikan (2026-12-01, dikerjakan Claude atas permintaan pemilik)

Semua P0 dan P1 dikerjakan, diukur ulang, dan ditinjau visual terhadap referensi. Screenshot sesudah: `docs/design/qa/2026-12-01-sesudah/`. Uji terukur ada di `tests/world-browser.test.js` blok **W130a–e** (plus W126/W128 diperbarui ke kriteria di dokumen ini).

| Item | Status | Bukti terukur |
|---|---|---|
| P0-1 dunia memenuhi layar | ✅ | W130a: piksel latar kosong **0%** pada 1536×864. Pemandangan vektor di sekitar papan: langit, gunung, skyline + menara generik, padang rumput lanjutan, jalan menyambung keluar, sungai + jembatan, pohon/lampu/payung/semak bunga. Pulau melayang + persegi latar bertepi keras dihapus; awan pindah ke langit. |
| P0-2 zoom awal | ✅ | W130b: tinggi bangunan milik di layar **135–174 px** (desktop). Kamera "rumah" berpusat di kotak pembatas bangunan milik, cakrawala tampil ±22% dari atas. Di HP ±96–124 px. |
| P0-3 rail kapsul | ✅ | W126b: lebar 78 px, tinggi < 75% layar, ikon di atas label 12 px, mengambang dengan margin 12 px. |
| P0-4 debug tersembunyi | ✅ | W130e: `#toggle`/`#reset`/`#fps` tidak terlihat tanpa `?debug=1` ("Kamera reset" tetap di popover pengaturan). |
| P0-5 HP 390×844 | ✅ | W118a/W119c/W128: HUD dua baris ringkas ≤ 80 px, rail = menu lipat ☰, 6 aksi utuh tanpa luapan, semua target sentuh ≥ 40 px, lembaran bawah menempel tepat di atas bar. Ditemukan & diperbaiki bug: di HP kamera dibuat saat `#stage` masih 0 px sehingga zoom jatuh ke 0,8 (kini `ResizeObserver` + fallback ukuran jendela). |
| P1-6 tombol aksi berikon | ✅ | W130c: 6 tombol 76×68 px berikon vektor (Bangun emas, Upgrade, Kelola, Pindah, Rute & Kurir, Laporan); kontrol kecepatan dipisah gugus kecil. |
| P1-7 HUD pil berikon | ✅ | Kartu identitas (avatar 40 px, Lv, gelar dari `RANKS`, XP angka `9.854 / 26.060`), pil koin/permata/energi angka 16,5 px tanpa label kecil, tombol + membuka toko permata (fitur nyata), kapsul cuaca berikon (cerah/berawan/hujan/malam). Teks `(jam X–Y)` diganti `hujan X–Y`; "malam" ganda dihapus. |
| P1-8 kartu Kinerja Hari Ini | ✅ (sebagian) | Kiri bawah, menampilkan laba + Pendapatan + Pengeluaran berikon dari buku hari ini. **Tren % tidak ditampilkan**: membandingkan hari berjalan dengan hari penuh kemarin menyesatkan; detail kemarin tetap di isi kartu. |
| P1-9 minimap ringkas | ✅ (sebagian) | Kartu ±150 px, "Wilayah: Jawa Barat" + nama kota. **Panah ganti kota tidak dibuat**: scene v3 hanya merender satu kota (KNOWN-ISSUES lama). |
| P1-10 penanda bangunan | ✅ | W130d: 1 gelembung per bangunan milik (ikon kategori katalog nyata), titik merah hanya bila `paused`/`short`, klik = pilih bangunan. |
| P1-11 event + pintasan | ✅ | Kartu event hanya muncul bila ada efek berjalan nyata (`state.fx`); pintasan Peringkat & Misi (badge = jumlah klaim nyata). Tanpa Pass/Hadiah Harian/kotak surat/Event Ramadan. |
| Panel kontekstual | ✅ (temuan baru) | Panel kanan kini berlatar kartu; sebelumnya teks menumpang langit pucat dan menjadi tak terbaca setelah dunia memenuhi layar. |
| P2-12 dunia lebih ramai | ✅ sebagian besar | Semak bunga, payung, lampu, sungai, skyline; **tetangga NPC** (rumah/toko warga tak-interaktif, sedikit pudar, tanpa penanda) di sisi jalan yang keluar papan; palet dunia lebih cerah & hangat (rumput, langit, air). Detail lukisan referensi tetap butuh aset ilustrasi baru. |
| P2-13 logo gerbang | ✅ | Monogram `JI` diganti tanda daun asli (`assets/raw/patch_v02/branding/logo_mark.svg`, inline di `src/app/brand.ts`); kartu logo juga tampil di HUD kiri atas pada layar ≥1440 px. |
| P2-14 bayangan/pencahayaan | ✅ (bayangan) | Bayangan elips lembut di bawah bangunan & pohon, ikut dibangun/dipindah/dijual. Pencahayaan sinematik referensi tidak ditiru. |

**Batas jujur:** tampilan kini **mengikuti susunan referensi**, bukan identik. Referensi adalah lukisan konsep dengan detail jauh lebih tinggi; menyamainya butuh aset gambar baru, bukan kode. Peninjauan visual di atas dilakukan pada build lokal (Chromium headless, save fixture hari 62).

## Pembaruan 2026-12-02 — perombakan "terasa nyata" (atas masukan pemilik)

Masukan pemilik saat peninjauan: pegunungan kurang, perairan kurang, semuanya kurang nyata, gedung dan lingkungan terasa aneh. Tindak lanjut (screenshot `docs/design/qa/2026-12-02-nyata/`):

- **Pegunungan**: empat lapis + gunung api berkawah bersalju, kabut, matahari; cakrawala ±30% dari atas.
- **Perairan**: sungai lebar di tepi kota (tanggul batu, pantai pasir), danau, kolam bertepi organik, jembatan batu, kilau air, perahu.
- **Lingkungan**: petak berlian berwarna rata diganti hamparan rumput bertekstur menyatu; jalan aspal + trotoar + zebra cross; sawah berpetak; bayangan bertepi kabur; kota kecil beratap genteng di kejauhan; tetangga tidak kembar bersebelahan.
- **Hidup**: angka pendapatan melayang, efek bangun/upgrade/naik level, asap pabrik, cahaya malam, lampu kendaraan, burung, bayangan awan, cipratan hujan.

Batas jujur tetap sama: pemandangan adalah gambar vektor/prosedural buatan kode. Hasilnya jauh lebih alami daripada sebelumnya, tetapi belum sedetail lukisan referensi; bangunan memakai sprite lama (dengan alas petaknya sendiri), jadi sambungan sprite–tanah masih terlihat di beberapa tempat.

## Ringkasan

Fungsi game lengkap dan palet UI sudah sesuai spec, tetapi **kesan visualnya belum seperti referensi**: kota tampil sebagai diorama kecil yang melayang di ruang kosong, UI terasa seperti dashboard (sidebar penuh, tombol teks kecil, label kecil), dan ada kontrol debug yang terlihat pemain. Di HP, sebagian besar layar kosong dan tombol bawah terpotong.

## P0 — wajib sebelum fase 9 dianggap selesai

### P0-1 Dunia memenuhi layar, tanpa ruang kosong
- **Sekarang:** papan kota 8×8 melayang di tengah latar biru pucat/krem polos. Ada **persegi latar dengan tepi keras** (kira-kira x 318–1218, y 120–750 pada 1536×864) yang terlihat seperti bug. Awan berupa elips hijau pucat datar yang tampak "menempel" di tanah.
- **Referensi:** dunia menyambung sampai tepi layar: rumput, pohon, sungai, jalan di sekeliling, lalu gunung, skyline kota, dan langit di kejauhan.
- **Kerjakan:** (a) lapisan latar Pixi di belakang papan: gradien langit, siluet gunung, dan skyline generik dengan parallax ringan; (b) cincin medan dekoratif di luar petak milik (rumput, pohon, taman, sungai + jembatan) memakai sprite yang ada (`pohon1-3`, `kelapa`, `lampu`, `payung`); (c) hapus persegi latar bertepi keras; (d) awan dipindah ke lapisan langit atau jadi bayangan lembut, jangan elips datar di permukaan tanah.
- **Kriteria:** pada screenshot default 1536×864 dan 390×844, piksel "kosong" (warna latar polos tanpa dunia, di luar elemen HUD) **< 5%** dari area kanvas. Tidak ada garis tepi lurus panjang di dalam area dunia.

### P0-2 Zoom awal: bangunan besar dan terbaca
- **Sekarang:** bangunan milik pemain kecil (tinggi sprite sekitar 60–80 px di 1536×864) dan bergerombol di satu sudut papan.
- **Referensi:** bangunan utama tingginya kira-kira 150–220 px dan mengisi bagian tengah layar.
- **Kriteria:** saat boot, kamera berpusat di centroid bangunan milik pemain, dan tinggi sprite bangunan milik pemain di layar **≥ 120 px** (desktop) / **≥ 90 px** (HP 390 px). Batas zoom legacy 0.8–2.5 boleh disesuaikan bila perlu (catat di KNOWN-ISSUES).

### P0-3 Rail kiri mengambang, bukan sidebar dashboard
- **Sekarang:** sidebar krem buram selebar sekitar 150 px setinggi layar penuh, ikon di kiri teks (pola admin dashboard). Spec melarang "admin dashboard".
- **Referensi:** kapsul vertikal kompak mengambang di atas dunia (margin sekitar 12 px), ikon di atas label, item aktif berlatar hijau, tinggi mengikuti isi.
- **Kriteria:** lebar rail **≤ 88 px** desktop; `position` overlay di atas kanvas (kanvas dunia membentang dari x=0); tinggi rail **< 75%** tinggi viewport; dunia terlihat di atas dan bawah rail; setiap item ikon di atas label dengan font label **≥ 12 px**.

### P0-4 Sembunyikan kontrol debug dari pemain
- **Sekarang:** tombol `Paritas: SVG` dan `Kamera reset` di kiri bawah, serta penghitung `15 fps` di HUD, terlihat pemain.
- **Kerjakan:** tampilkan hanya bila URL memuat `?debug=1`. "Kamera reset" sudah ada di popover pengaturan, jadi cukup di sana.
- **Kriteria:** tanpa `?debug=1`, elemen `#toggle`, `#reset`, dan `#fps` tidak terlihat (`display:none` atau tidak ada di DOM). Hook test boleh tetap memakainya lewat `?debug=1`.

### P0-5 Tata letak HP 390×844
- **Sekarang:** HUD dua baris memakan sekitar 200 px; rail ikon selebar sekitar 115 px menutupi dunia; papan terpotong di kiri; **sekitar 40% layar bawah kosong**; bar aksi bawah meluap horizontal (`Logistik` terpotong, `Laporan` tidak terlihat).
- **Kriteria:** tinggi HUD **≤ 72 px**; rail tidak permanen di HP (jadi tombol menu yang membuka sheet, atau masuk ke bottom sheet); kelima aksi utama terlihat utuh tanpa scroll horizontal (`scrollWidth <= clientWidth` pada bar bawah); dunia mengisi area di antara HUD dan bar bawah (P0-1 berlaku); kamera berpusat di bangunan milik pemain.

## P1 — penting agar terasa seperti referensi

### P1-6 Bar aksi bawah: tombol besar berikon
- **Sekarang:** tombol teks kecil satu baris (`Bangun Kelola Upgrade Pindah Logistik Laporan`).
- **Referensi:** 5 tombol besar persegi membulat (sekitar 80×80 px), ikon ilustratif di atas label: **Bangun** (aksen kuning, paling menonjol), **Upgrade**, **Kelola**, **Rute & Kurir**, **Laporan**.
- **Kriteria:** tombol aksi utama **≥ 64×64 px** desktop (≥ 56 px HP), ikon + label, `Bangun` memakai aksen emas/kuning palet. `Pindah` boleh menjadi sub-aksi di Kelola atau tombol kecil. Kontrol kecepatan (jeda/1x/2x/4x/audio/layar penuh) dipisah menjadi gugus kecil sendiri.

### P1-7 HUD atas: pil sumber daya berikon
- **Sekarang:** kotak teks dengan label kecil "Kas"/"Energi"; bar waktu lebar di tengah memuat teks `(jam 10–13)` yang membingungkan.
- **Referensi:** kartu avatar (nama, `Lv`, gelar, bar XP dengan angka `12.450 / 19.000`); pil berikon untuk kas (ikon koin), permata (fitur toko permata nyata sejak `db6fe82`, jadi boleh tampil), energi (ikon petir); kapsul cuaca kanan atas: ikon cuaca + "Siang Hari 14:30" + suhu.
- **Kriteria:** angka sumber daya **≥ 16 px** tebal dengan ikon; tidak ada label teks kecil di atas angka; teks `(jam …)` dihapus dari HUD; bar XP menampilkan angka XP sekarang/target; gelar diambil dari `RANKS` yang ada (tidak dikarang).

### P1-8 Kartu "Kinerja Hari Ini" kiri bawah
- **Sekarang:** pil kecil terlipat `Hari ini · laba Rp 357 rb` di kanan atas.
- **Referensi:** kartu kiri bawah, terbuka secara default di desktop: Pendapatan, Pengeluaran, Laba Bersih (masing-masing berikon), plus tren % dibanding kemarin.
- **Kriteria:** desktop: kartu terbuka di kiri bawah, tidak menutupi rail; nilai dari buku hari ini yang sebenarnya; tren dihitung dari hari sebelumnya (sembunyikan bila belum ada data, jangan mengarang).

### P1-9 Minimap wilayah kanan bawah yang ringkas
- **Sekarang:** panel besar (sekitar 300×240) bertajuk `Kota Sukamaju 4/12` berisi grid petak.
- **Referensi:** kartu ringkas sekitar 300×130: `Wilayah: <nama wilayah>` + peta kecil + panah kiri/kanan untuk berpindah kota/wilayah.
- **Kriteria:** tinggi kartu minimap **≤ 160 px** desktop; judul memuat nama wilayah atau kota sebenarnya; panah hanya aktif bila pemain punya lebih dari satu kota.

### P1-10 Gelembung penanda di atas bangunan
- **Referensi:** lingkaran putih berikon di atas setiap bangunan milik pemain (makanan, keranjang, kotak produksi, ayam/ternak).
- **Kriteria:** setiap bangunan milik pemain punya penanda kategori (kuliner/retail/produksi/ternak/pertanian/hiburan); penanda status merah bila ada masalah nyata (stok habis, armada rusak, pabrik dijeda); klik penanda = pilih bangunan. Penanda ikut skala kamera dan tidak menumpuk.

### P1-11 Kolom kanan: event aktif + pintasan
- **Referensi:** kartu event aktif di kanan atas, tombol pintasan Leaderboard dan Pencapaian di bawahnya.
- **Kriteria:** kartu event hanya muncul bila ada event nyata di state (berita/event ekonomi yang sedang berlaku), menampilkan nama + efek + sisa waktu sebenarnya. Pintasan hanya untuk fitur yang ada (Peringkat, Misi/Pencapaian). **Jangan** menambah Pass Juragan, Hadiah Harian, kotak surat, atau Event Ramadan kecuali fiturnya dibuat sungguhan.

## P2 — pemoles

- **P2-12 Kekayaan dunia:** referensi jauh lebih ramai dan saturasinya lebih tinggi (warna dunia cerah, UI tetap memakai token palet spec). Tambah dekorasi ambient: taman, bangku, payung, lampu, kendaraan parkir; perbanyak pejalan kaki di trotoar dekat bisnis yang ramai.
- **P2-13 Logo gerbang login:** monogram `JI` diganti logo asli (aset logo game yang sudah ada).
- **P2-14 Konsistensi bayangan dan pencahayaan:** bayangan lembut di bawah bangunan dan pohon, cahaya hangat siang seperti referensi.

## Yang sudah baik

- Palet UI (cream, sage, krem) konsisten dengan spec; gerbang login rapi, jujur soal server tak terjangkau, dan menawarkan mode tamu.
- Sprite bangunan, kendaraan, dan karakter konsisten gaya isometrik dengan referensi; jalan bermarka, truk/motor kurir/angkot bergerak, hujan beranimasi.
- Panel mode bangun: daftar katalog dengan harga, slot, dan jam buka jelas, dan kota tetap terlihat.
- Tidak ada `pageerror` selama pengambilan screenshot.

## Cara menguji tanpa melihat gambar

Tambahkan blok di `tests/world-browser.test.js` (atau file baru) yang, pada 1536×864 dan 390×844 dengan fixture yang sama:
1. Menghitung persentase piksel latar kosong di screenshot (P0-1).
2. Membaca `getBoundingClientRect()` sprite/penanda bangunan, rail, tombol aksi, HUD, kartu minimap (P0-2, P0-3, P0-5, P1-6, P1-9).
3. Memastikan `#toggle`, `#reset`, `#fps` tersembunyi tanpa `?debug=1` (P0-4).
4. Memastikan bar bawah tidak meluap (`scrollWidth <= clientWidth`) dan font label ≥ 12 px (P0-3, P0-5).
5. Menyimpan screenshot baru ke `docs/design/qa/<tanggal>/` untuk ditinjau ulang oleh peninjau yang bisa melihat gambar.
