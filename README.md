# Juragan Indonesia

Game simulasi bisnis (tycoon) berbasis browser. Semuanya jalan di satu file HTML: `dist/index.html`.

Versi live dipublish sebagai artifact di claude.ai. Cloud save dan leaderboard pemain memakai database artifact, jadi dua fitur itu hanya aktif di sana. Di luar claude.ai, game tetap jalan dan menyimpan progres di `localStorage`.

## Living City 3D

Klik **Buka Kota 3D** dari Beranda untuk mengelola dan menjelajahi kota. Three.js dan model GLB sudah ada di dalam build. Mode 3D memerlukan WebGL2. Peta 2D tetap tersedia. Untuk mencoba interior, bangun **Warung Nasi**, pilih bangunannya dari tampilan isometrik, lalu klik **Masuk warung**. Lihat [panduan 3D](docs/TRUE_3D_WORLD.md).

## Struktur

```
src/                 kode sumber
  head.html          <head> dan font
  style.css          semua gaya
  mid.html           kerangka halaman (header, main, bar bawah)
  game.js            data, simulasi, tampilan, aksi
  v2.js              fitur v0.2: cuaca, mode bangun, tutorial, audio, offline, cloud save
  art.js             ilustrasi SVG cadangan buatan kode
  tail.html          penutup
assets/
  raw/pack/          asset pack asli (master_visual_02, render warung HD)
  raw/patch_v02/     patch v0.2 (peternakan ayam HD, SVG peta/ikon/banner, avatar)
  models/            GLB, skala dan dokumentasi aset 3D
  sprites/           sprite hasil potong dari master_visual_02 (RGBA)
tools/
  cut_sprites.py     potong sprite + hapus latar krem dari master_visual_02
  build_assets.py    gabung sprite, render HD dan SVG jadi build/pack.js
  build_models.py    sumber Blender untuk aset 3D
  build.py           rakit semuanya jadi dist/index.html
tests/
  smoke.test.js      buka semua halaman, jalankan 40 hari game
  balance.test.js    3 strategi x 1/7/30/90/180 hari, cek invariant
dist/index.html      hasil build (yang dipublish)
```

## Build

Butuh Python 3 (Pillow, NumPy, SciPy) dan Node 18+.

```bash
pip install -r requirements.txt
npm ci
npm run build
python3 -m http.server 8000 --bind 127.0.0.1
```

Buka `/dist/` dari server. Build memasukkan engine 3D, aset, dan font ke HTML; Blender hanya diperlukan untuk mengubah model.

`tools/cut_sprites.py` hanya perlu dijalankan ulang kalau potongan sprite diubah. Hasilnya sudah ada di `assets/sprites/`.

## Test

```bash
npm test
npm run test:browser
```

- `test:smoke` gagal kalau ada error JavaScript.
- `test:balance` memeriksa tiga strategi hingga 365 hari untuk stok negatif, selisih kas per jam, dan hasil seed yang deterministik.
- `test:traffic` dan `test:delivery` memeriksa antrean persimpangan, kapasitas armada, dan catatan pengiriman.
- `test:browser` menggunakan Chromium lokal dan menyimpan tangkapan layar serta log di `build/browser/`. Setel `CHROMIUM_BIN` jika Chromium berada di lokasi khusus. Setel `JURAGAN_BENCHMARK=1` untuk mengukur waktu antar-frame.

## Catatan

- Simulasi memakai RNG ber-seed (`S.seed`), jadi bisa diulang persis untuk pengujian.
- Waktu offline: 1 jam game per 2 menit nyata, maksimal 24 jam game per klaim.
- Nilai leaderboard pemain dihitung di perangkat masing-masing dan belum divalidasi server.
- Backlog lanjutan ada di `assets/raw/patch_v02/IMPLEMENTATION_BACKLOG.md`.
