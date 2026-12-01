# VISUAL QA — layar bermain v3 vs referensi resmi

**Tanggal:** 2026-12-01 · **Build:** `599fb83` (`npm run build:vite`) · **Peninjau:** Claude (bisa melihat gambar) atas permintaan pemilik repo.
**Referensi:** `docs/design/references/master-gameplay.png` (1536×864) + aturan di `docs/design/references/README.md`.
**Screenshot pembanding:** `docs/design/qa/2026-12-01/` (save fixture `tests/fixtures/save-v3.json`, hari 62, tutorial dilewati, mode tamu, desktop 1536×864 dan HP 390×844).

Agent fase 9 memakai model tanpa input gambar. Karena itu setiap temuan di bawah ditulis dengan **kriteria terukur** (DOM, CSS, atau hitungan piksel dari screenshot Playwright) supaya bisa dikerjakan dan diuji tanpa melihat gambar. Setelah semua P0 dan P1 selesai, ulangi tinjauan visual oleh peninjau yang bisa melihat gambar; jangan menulis "sesuai referensi" sebelum itu.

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
