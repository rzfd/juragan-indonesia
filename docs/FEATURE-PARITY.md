# FEATURE PARITY

Baseline audit fase 0. Fungsi eksisting adalah otoritatif dan wajib dipertahankan selama migrasi living-world v3. Kolom "Media" = bagaimana fitur diakses hari ini (NAV bar, HUD, modal, view kota).

## Navigasi & shell

- [x] Fullscreen living world (`#living-world` + `.townbox`), tanpa scroll halaman; panel fitur mengambang di atas dunia (`world-panel #main`).
- [x] NAV kiri: home, bisnis, produksi, supply, sdm, keuangan, aset, riset, peta, event, misi, franchise, leaderboard, pengaturan. `laporan` dan `kota` diakses dari HUD/tombol (bukan NAV).
- [x] HUD beranda: stats (level/XP/kas/arus per jam/gems/energi), kartu cuaca + jam + suhu, laba hari ini + tombol Laporan, tombol Peta wilayah.
- [x] Bar bawah: mute, musik, pause/run, kecepatan 1x/2x/4x, kartu tutorial, alat Kota (Bangun/Pindah/Rotasi/Jual).
- [x] Notifikasi (bell + dot unread, modal daftar), toast dengan jenis good/or/bad.
- [x] Gerbang akun opsional (Supabase email login/register + tamu); tamu tetap bisa main penuh.

## Dunia kota & kamera

- [x] Scene kota SVG 8×8 (jalan baris 3 & kolom 4, rumput, jalan putus-putus, pohon/lampu dekoratif seeded, depth-sort i+j).
- [x] Mode Bangun: pilih bangunan (11 tipe), ghost preview + highlight petak hijau/merah, validasi petak jalan/terisi/dana/energi (20), konfirmasi sebelum charge, animasi konstruksi implisit via penempatan.
- [x] Pindah bangunan (pilih → petak kosong), Rotasi (flip arah hadap), Jual bangunan (50% investasi).
- [x] Kamera: drag pointer, wheel zoom 0.8–2.5 dengan batas ±600/±400, klik bisnis di kota → detail.
- [x] Aktor kota delta-time (CityMotion rAF): truk, motor kurir, angkot, motor, pejalan staf & bos; jalur lane terpisah, fade di ujung, jeda saat tab tersembunyi / reduced-motion.
- [x] Cuaca & waktu: hujan (pattern), tint malam/senja `cityLight`, ikon cuaca seeded per hari, suhu per jam, musim/event.
- [x] Peta wilayah (patch SVG) + pin kota dengan jumlah bisnis; peta rute logistik dekoratif.

## Bisnis & ekonomi

- [x] 11 tipe bisnis: gerobak tahu bulat, kios kelontong, warung nasi, warung kopi, resto ayam, minimarket, game center (karaoke), bianglala, peternakan ayam, peternakan sapi, pabrik olahan.
- [x] Ekonomi per jam `simHour`: kurva permintaan per kategori (Kuliner/Retail/Hiburan), harga jual, menu multiplier, promosi, reputasi, kompetisi kota, daya beli, event musiman, syok harga, inflasi.
- [x] Stok & kapasitas: layanan pelanggan dibatasi kapasitas per jam + stok (resto), lost sales tercatat, target stok.
- [x] Upgrade level (biaya naik per level, energi 10), jual bisnis (50% inv), jam operasional per tipe.
- [x] Menu & harga: beli item menu (riset-gated), geser harga jual, promo.
- [x] Laporan per bisnis (pendapatan/biaya/laba/ROI tahunan, 7 hari).

## Produksi & supply chain

- [x] Rantai: peternakan (daging) → pabrik (ayam goreng/nugget; resep otomatis/ag/ng) → gudang (`S.inv.ag`) → armada → resto (stok porsi).
- [x] Supplier eksternal: bumbu racik (CV Rempah Jaya), porsi ayam siap jual (PT Ayam Siap Saji), kontrak otomatis untuk kopi/mini/karaoke.
- [x] Armada: truk/pickup/motor (kapasitas kg, kondisi %, mogok, servis, beli kendaraan), optimasi rute (biaya kirim −20% / 7 hari), riset rantai pasok permanen.
- [x] Cadangan surplus (`reserve`), jual surplus daging otomatis, beli bumbu otomatis.

## SDM

- [x] Kandidat harian (seeded), rekrut (biaya 3× gaji), tugaskan/rotasi per bisnis (slot per tipe), pelatihan (energi 8), naik level karyawan (rata kemampuan), berhentikan.
- [x] Efisiensi per peran, stamina (pulih), gaji harian, avatar per peran.

## Keuangan & aset

- [x] Kas, pinjaman + bunga, neraca, laba rugi, arus kas, summary; kekayaan (`worth` = kas + aset − utang).
- [x] Aset: gudang (kapasitas porsi), kos/rumah (okupansi), lahan (ha), mesin penggorengan (otomasi produksi), kendaraan.
- [x] Riset: ops, otomasi, efisiensi, rantai pasok, marketing, menu, franchise (poin riset per jam + biaya uang).

## Ekspansi, misi, meta

- [x] 18 kota di 5 wilayah (jabar Lv1, jateng 6, jatim 12, bali 30, sumatera 40); buka cabang dengan validasi dana/energi; kompetisi & sewa per kota.
- [x] Misi utama + harian + pencapaian (gems).
- [x] Event & berita ekonomi (efek harga/permintaan), info ekonomi.
- [x] Franchise: pratinjau terkunci (Lv 30, riset ops 3 + fr 1, royalti 5% omzet) — gameplay mitra belum aktif.
- [x] Leaderboard: rival NPC seeded + papan pemain (artifact DB di claude.ai; label provisional, belum divalidasi server).
- [x] Laporan lengkap: overview, per bisnis, per wilayah, komposisi beban.

## Idle, offline, persistensi

- [x] Waktu jalan sendiri (timer 1 s per jam game; pause; 1/2/4x), tutup buku tengah malam (gaji, sewa, bunga, tagihan).
- [x] Offline: 1 jam game per 2 menit nyata, cap 24 jam, klaim sekali (anti duplikat via `lastTs`), berhenti aman saat kas habis.
- [x] Simpan otomatis `localStorage` (`juragan-indonesia-v3`, `VER=3`) + migrasi `migrate()`; save per akun (`KEY` + id akun) bila login.
- [x] Cloud save + konflik versi lebih baru (artifact DB, hanya claude.ai), tombol simpan manual.

## Tutorial & audio

- [x] Tutorial 6 langkah kontekstual (build, stok, karyawan, harga, afk, ekspansi), bisa dilewati/diulang, reward gems.
- [x] Audio sintetis WebAudio: ambient kota, musik loop, SFX (ok/err/coin/ui), volume amb/mus/sfx + mute, dipertahankan di save.

## Paritas yang belum ada di baseline (target v3, bukan regresi)

- [ ] Renderer PixiJS + atlas sprite (baseline masih SVG).
- [ ] Kamera pinch/touch, WASD, double-click focus, inersia.
- [ ] Lalu lintas/pedestrian interaktif nyata yang terhubung ke logistik (baseline aktor dekoratif).
- [ ] Minimap, panel kanan kontekstual, bottom sheet mobile.
- [ ] PWA, IndexedDB, Supabase cloud save, verifikasi email/reset/migrasi tamu.
- [ ] Palet resmi v3 (cream/sage/dusty blue/terracotta) pada UI — baseline memakai palet lama.
