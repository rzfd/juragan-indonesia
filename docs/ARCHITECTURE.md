# ARCHITECTURE

Baseline fase 0. Mendeskripsikan apa yang ADA hari ini (otoritatif), lalu target arsitektur spec untuk fase berikutnya.

## Saat ini: satu file HTML hasil rakitan

```
src/head.html + src/style.css + src/mid.html
  + src/game.js  (dengan /*@@V2@@*/ disisipkan src/v2.js dan /*@@ASSETS@@*/ = src/art.js + build/pack.js)
  + src/tail.html
  → tools/build.py → dist/index.html (±650 KB, mandiri, tanpa dependensi runtime)
```

- `tools/build_assets.py`: gabung `assets/sprites/*.png` (potongan atlas), render HD, dan SVG patch v0.2 menjadi `build/pack.js` (data-URI WebP/SVG + dimensi). 51 kunci aset.
- `tools/cut_sprites.py`: potong ulang sprite dari `master_visual_02.png` (hanya saat potongan berubah).
- Semua game berjalan di satu IIFE: tidak ada module, tidak ada bundler, tidak ada framework. Test memuat `dist/index.html` dengan jsdom.

## game.js (±976 baris) — inti

- **Data**: `T` (11 tipe bisnis), `MENU`, `RECIPE`, `CURVE` (kurva permintaan per kategori per jam), `REG` (5 wilayah + level), `CITY` (18 kota), `V` (kendaraan), `A` (aset), `RIVALS`.
- **State**: objek `S` tunggal (`VER=3`), disimpan utuh ke `localStorage` (`juragan-indonesia-v3`; + `:accountId` bila login). `migrate()` menormalkan field lama. RNG LCG seeded (`S.seed`, `S.wseed` cuaca) → deterministik untuk test.
- **Simulasi**: `simHour()` fixed-step (jam game), dipicu timer 1 detik nyata ÷ `S.speed` (pause/1x/2x/4x); `skipDay()` melompat sampai tengah malam; tagihan gaji/sewa/bunga saat ganti hari; ekonomi per-bisnis per-jam dengan kurva permintaan, stok, reputasi, kompetisi, cuaca, event.
- **Render**: `render()` = `renderTop()` (header/stats) + `renderMain()` (panel fitur; view home menambal DOM tanpa merusak `#townslot` via `patchKeepingTown`) + `renderModal()`. Delegasi klik global `data-a` + `data-c` (change) → tabel aksi.
- **Legacy**: `p01()`–`p16()` = panel dasbor lama, sudah tidak terpanggil (mati; lihat KNOWN-ISSUES).

## v2.js (±261 baris) — living world & fitur v0.2

- Cuaca seeded per hari (`weatherOf`), suhu, ikon, musim; avatar per peran; toast; tutorial 6 langkah; audio WebAudio sintetis (ambient/musik/SFX).
- **Dunia kota**: `cityScene()` — SVG isometrik 8×8 (jalan, rumput, dekorasi seeded, depth-sort i+j, ghost/highlight bangun, hujan, tint `cityLight` per jam). `townNode()` meng-cache node per isi kota (key = kota + petak + flip) supaya refresh panel tidak merakit ulang dunia.
- **CityMotion**: satu jam animasi rAF delta-time untuk semua aktor (truk/kurir/angkot/motor/pejalan) di jalur SVG; fade ujung, jeda saat tab tersembunyi, hormati `prefers-reduced-motion`.
- **Mode Kota**: bangun (ghost + validasi petak/dana/energi + konfirmasi), pindah, rotasi (flip), jual; `tileFromEvent` mengubah pointer → petak isometrik; preview hover tanpa rebuild.
- **Kamera**: drag + wheel zoom dengan batas (`applyWorldCamera`), world tetap terlihat di semua view (panel mengambang).
- Peta wilayah/rute (SVG patch), offline (1 jam per 2 menit, cap 24), cloud save artifact DB + papan, bar bawah, kartu cuaca.
- **Auth opsional**: gerbang `#account-gate` (Supabase REST via `window.JURAGAN_AUTH`), tamu selalu tersedia, save di-key per id akun.

## art.js — fallback SVG buatan kode

Ilustrasi vektor cadangan bila `PACK` tidak memuat aset bitmap (UI tetap hidup tanpa sprite).

## Target arsitektur (spec, fase 1+)

Migrasi bertahap, legacy tetap hidup sampai paritas: TypeScript + Vite (fase 1), PixiJS v8 + viewport + atlas + depth-sort + culling (fase 2), sistem world terpisah (renderer/camera/world/entities/simulation/economy/logistics/UI/auth/persistence/workers), satu jam animasi delta-time, ekonomi fixed-step independen FPS, React+Zustand untuk UI tanpa re-render per frame, IndexedDB/Supabase untuk persistensi, Vitest/Playwright untuk QA. Jangan membuang jalur build/test legacy sebelum paritas tercapai.
