# Referensi visual

## `master-gameplay.png` — referensi resmi layar bermain

Disetujui pemilik repo (2026-11-30). Ini acuan susunan dan nuansa **layar bermain v3** untuk spec §Product and visual direction dan QA visual fase 9 (Playwright: screenshot gameplay nyata dibandingkan dengan gambar ini). Gambar ini **konsep**, bukan background runtime: bangunan harus tetap entitas interaktif terpisah (`docs/design/LIVING-WORLD-3.0.md`).

Ukuran asli 1536×864 (16:9).

### Yang harus diikuti

- **Kota adalah elemen utama** dan memenuhi layar. UI mengambang tipis di tepi, tidak ada grid dashboard dan kota tidak tertutup panel.
- **HUD atas kiri:** logo, avatar + level + gelar + bar XP. **Atas tengah:** kas, energi (dan mata uang premium hanya bila fiturnya benar-benar ada). **Atas kanan:** cuaca + jam + suhu, notifikasi, pengaturan.
- **Rail kiri vertikal** berikon + label: Beranda, Bisnis, Produksi, Supply, Karyawan, Riset, Misi, Event (badge merah untuk item yang perlu perhatian).
- **Bar bawah tengah:** tombol besar Bangun (aksen kuning, aktif), Upgrade, Kelola, Rute & Kurir, Laporan.
- **Kiri bawah:** kartu "Kinerja Hari Ini" (pendapatan, pengeluaran, laba bersih, tren %). **Kanan bawah:** minimap wilayah dengan nama wilayah + panah ganti wilayah.
- **Kanan atas di bawah HUD:** kartu event aktif + tombol pintasan (mis. Leaderboard, Pencapaian).
- **Penanda di atas bangunan:** gelembung ikon bulat yang menunjukkan jenis/status bisnis (makanan, belanja, produksi, ternak).
- **Dunia hidup:** jalan dengan marka, jembatan, sungai, motor kurir, angkot, pejalan kaki, pohon, bianglala, pabrik berasap, gunung dan skyline kota di latar, pencahayaan siang hangat.
- Gaya isometrik 2.5D lembut, sudut pandang dan skala konsisten, sudut membulat, bayangan halus.

### Yang TIDAK boleh disalin begitu saja

- **Fitur yang belum ada di game** (mata uang premium/diamond, Pass Juragan, Hadiah Harian, kotak surat, Event Ramadan) hanya ditampilkan kalau fiturnya benar-benar dibuat dan berfungsi. Jangan membuat tombol kosong atau angka palsu demi mirip gambar (AGENTS.md: jangan memfabrikasi).
- **Nama merek nyata atau plesetannya** (papan "Didomaret" di gambar) jangan dipakai di aset game; gunakan nama generik seperti "Minimarket".
- Angka di gambar (Rp 185.620.000, Lv. 24, dst.) hanyalah contoh; HUD selalu menampilkan state save yang sebenarnya.

## `assets/raw/pack/references/master_visual_02.png`

Sheet aset dan komponen UI (bangunan, karakter, kendaraan, kartu). Dipakai untuk gaya aset, **bukan** referensi susunan layar.
