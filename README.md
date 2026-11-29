# Juragan Indonesia

Game simulasi bisnis (tycoon) berbasis browser. Semuanya jalan di satu file HTML: `dist/index.html`.

Versi live dipublish sebagai artifact di claude.ai. Cloud save dan leaderboard pemain memakai database artifact, jadi dua fitur itu hanya aktif di sana. Di luar claude.ai, game tetap jalan dan menyimpan progres di `localStorage`.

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
  sprites/           sprite hasil potong dari master_visual_02 (RGBA)
tools/
  cut_sprites.py     potong sprite + hapus latar krem dari master_visual_02
  build_assets.py    gabung sprite, render HD dan SVG jadi build/pack.js
  build.py           rakit semuanya jadi dist/index.html
tests/
  smoke.test.js      buka semua halaman, jalankan 40 hari game
  balance.test.js    3 strategi x 1/7/30/90/180 hari, cek invariant
dist/index.html      hasil build (yang dipublish)
```

## Build

Butuh Python 3 (Pillow, NumPy, SciPy) dan Node 18+.

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt  # pip sistem biasanya PEP 668
npm install
npm run build        # build/pack.js lalu dist/index.html
```

Di lingkungan tanpa pembatasan PEP 668, `pip install -r requirements.txt` biasa juga cukup. Status fase pengembangan ada di `docs/IMPLEMENTATION-STATUS.md`.

`tools/cut_sprites.py` hanya perlu dijalankan ulang kalau potongan sprite diubah. Hasilnya sudah ada di `assets/sprites/`.

## Test

```bash
npm test
```

- `test:smoke` gagal kalau ada error JavaScript.
- `test:balance` gagal kalau ada stok negatif, selisih kas per jam, atau hasil simulasi dengan seed yang sama berbeda.

## Catatan

- Simulasi memakai RNG ber-seed (`S.seed`), jadi bisa diulang persis untuk pengujian.
- Waktu offline: 1 jam game per 2 menit nyata, maksimal 24 jam game per klaim.
- Nilai leaderboard pemain dihitung di perangkat masing-masing dan belum divalidasi server.
- Backlog lanjutan ada di `assets/raw/patch_v02/IMPLEMENTATION_BACKLOG.md`.
