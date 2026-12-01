# ASSET MANIFEST

Audit fase 0; diperbarui fase 2 (atlas Pixi). Inventaris aset nyata di repo + cara pemakaiannya. Tidak ada klaim "HD baru" untuk upscale; semua dimensi adalah aslinya.

## Sprite 3D v3 (2026-12-02, `assets/sprites3d/`)

Model 3D **prosedural buatan repo ini** (tanpa aset pihak ketiga), dirender Blender 5.3 (`bpy`, Cycles CPU, 96 sampel + denoise) oleh `tools/blender/render_sprites.py` dan `tools/blender/render_backdrop.py`. Ini render asli pada resolusi tersebut, bukan upscale.

| Kelompok | Kunci | Ukuran render |
|---|---|---|
| Bangunan (bingkai tetap, 3× lebar tampil) | `gerobak` `kios` `warung` `kopi` `resto` `mini` `karaoke` `kos` `gudang` `pabrik` `lahan` `ternak` `sapi` `bianglala` | 366–450 px lebar |
| Alam & properti (potong bbox) | `pohon1` `pohon2` `pohon3` `kelapa` `lampu` `payung` | 42–156 px |
| Kendaraan & perahu | `angkot` `truck` `motor` `kurir` `perahu` `perahu2` | 53–134 px |
| Pejalan dunia | `staf3d` `bos3d` `payung3d` (potret UI `staf`/`bos`/… tetap ilustrasi `assets/sprites/`) | 24–66 px |
| Lingkungan NPC (bingkai tetap) | `rumah1` `rumah2` `rumah3` `ruko` `taman` | 366 px lebar |
| Bingkai langkah pejalan | `staf3d_a/_b` `bos3d_a/_b` `payung3d_a/_b` (kanvas tetap 40×64 / 70×84) | — |
| Jembatan (bingkai tetap 260 px dunia, 82 px di bawah titik asal) | `jembatan` `jembatan_depan` | 780 px → 450 px di atlas |
| Tampak belakang (model diputar 180°) | akhiran `_n`: `angkot_n` `truck_n` `motor_n` `kurir_n` `staf3d[_a/_b]_n` `bos3d[_a/_b]_n` `payung3d[_a/_b]_n` | sama dengan tampak depan |
| Jendela malam (½ resolusi, hanya kaca/pendar) | `<bangunan>_malam` untuk 16 bangunan (`render_sprites.py --night`) | 183–225 px |
| Bianglala berputar | `bianglala_dasar` `bianglala_depan` (bingkai sama) · `roda` (tampak muka 262×262) · `gondola1..3` | — |
| Hiasan level | `hias3` (umbul-umbul) `hias5` (+ bintang & balon), bingkai bangunan 122 | 366 px |
| Langit & kolam | `balon` (174×242) · `bebek` (42×36) | — |
| Variasi aktor (+ `_a/_b` langkah, `_n` belakang) | `staf3d_v1` (ibu berhijab) `staf3d_v2` (petani) `staf3d_v3` (anak SD) `bos3d_v1` (batik) · `angkot_v1` `truck_v1` `motor_v1` | sama dengan dasar |
| Awan | `awan1` `awan2` `awan3` (dari `render_backdrop.py awan`) | 215–391 px |
| Ikon PWA | `icon/warung.png` (656×542, `render_sprites.py --icon`) → `tools/build_pwa.py` | bukan atlas |
| Latar | `backdrop/gunung.webp` (2560×547, alfa) | disalin ke publicDir, bukan atlas |

`tools/build_atlas.py` menimpa frame berkunci sama di atlas **v3 saja** dan menambah kunci baru; `meta.s3d` mendaftar kunci 3D. Legacy tetap memakai `assets/sprites/`. Render ulang: `pip install bpy pillow` lalu `python tools/blender/render_sprites.py [kunci…]` (±1 menit semua) dan `python tools/blender/render_backdrop.py` (±2 menit).

## Atlas tekstur PixiJS (fase 2, `tools/build_atlas.py`)

30 frame dari sprite/render yang SAMA dengan tabel di atas (peta `spr` + `ternak`/`kopi`/`warung` HD): crop bbox + lebar maks identik dengan `tools/build_assets.py` (300/140/420 px — tanpa upscale), dipack shelf-packing (padding 2 px) ke `build/atlas-v3/atlas.png` (1024×1174, RGBA) + `atlas.json` format spritesheet Pixi v8. Di-build ulang tiap `npm run dev`/`build:vite`, disalin `publicDir` Vite ke `dist-v3/`. Kunci frame = kunci PACK (resto, kopi, warung, mini, karaoke, ternak, sapi, pabrik, gudang, kos, lahan, gerobak, bianglala, kios, truck, angkot, motor, koki, bos, staf, opbiru, ophijau, petani, kurir, pohon1-3, kelapa, lampu, payung). Avatar dan SVG patch v0.2 belum masuk atlas (dipakai UI, fase 4+).

## Ikon PWA (fase 8 subsistem 3, `tools/build_pwa.py`)

Dari frame atlas `warung` (220×186 — sprite yang sama dengan pack legacy): icon-32 (favicon) · 180 (apple-touch) · 192 · 512 (manifest any) · 512 maskable (aman-area). **Penskalaan jujur pixel-art**: NEAREST saat membesar, LANCZOS saat mengecilkan (keterbacaan favicon) — TANPA klaim "HD baru" (aturan manifest ini). Artefak `build/pwa-icons/` (pola atlas: artefak build, tidak dikomit), disalin ke `dist-v3/icons/` oleh plugin vite `pwa-static` (ikon belum dibangun = galat eksplisit build).

## Aset terpakai (dipakai `tools/build_assets.py` → `build/pack.js`, 51 kunci)

| Grup | Sumber | Kunci PACK | Pemakaian |
|---|---|---|---|
| Sprite bangunan (potongan `master_visual_02.png`, RGBA) | `assets/sprites/` | `resto`, `mini`, `karaoke`, `sapi`, `pabrik`, `gudang`, `kos`, `lahan`, `gerobak`, `bianglala`, `kios` | dunia kota, katalog bangun, ikon UI |
| Sprite alam & prop | `assets/sprites/` | `pohon1/2/3`, `kelapa`, `lampu`, `payung` | dekorasi kota seeded; **`payung` dipakai fase 3 sebagai sprite pejalan saat hujan** (siluet orang berpayung diverifikasi programatik: kubah atas + badan bawah) |
| Kendaraan & orang | `assets/sprites/` | `truck`, `angkot`, `motor`, `koki`, `bos`, `staf`, `opbiru`, `ophijau`, `petani`, `kurir` | **aktor kota fase 3 (traffic, pejalan, pelanggan, kurir bongkar muat)**, avatar SDM, bar bawah. Spec menyebut juga `pickup`/`mobil` — **tidak ada di pack** → traffic v3 memakai 4 sprite kendaraan yang tersedia (fallback terdokumentasi, KNOWN-ISSUES #20) |
| Render HD peternakan | `assets/raw/patch_v02/buildings/peternakan_ayam_hd.png` | `ternak` (420 px) | bisnis peternakan |
| Render HD warung | `assets/raw/pack/individual_hd/warung_varian_{01,02}_original.png` | `kopi`, `warung` (420 px) | warung kopi & warung nasi |
| Avatar patch v0.2 (persegi, 90q) | `assets/raw/patch_v02/avatars/` | `av_bos`, `av_koki`, `av_kurir_motor`, `av_operator_biru`, `av_operator_hijau`, `av_petani`, `av_staf` | wajah karyawan/kandidat |
| SVG patch v0.2 | `assets/raw/patch_v02/{branding,events,icons,maps}/` | `logo_mark`, `ramadan_banner`, `bahan_ayam/beras/minyak/pakan/telur/tepung`, `medal_bronze/gold/silver`, `trophy`, `peta_rute_base`, `peta_wilayah` | logo, event, ikon bahan, peta |
| Fallback kode | `src/art.js` (`ART`) | semua kunci via `IMG` bila PACK kosong | ilustrasi vektor cadangan |

Alias runtime (`tools/build.py`): `pabrikB→pabrik`, `scTernak→ternak`, `scGudang→gudang`, `scResto→resto`, `frResto→resto`, `chef→koki`, `daging→bahan_ayam`, `bumbu→bahan_tepung`, `avatar→av_bos`, `detail→resto`.

## Aset mentah belum terpakai di runtime

- `assets/sprites/hotel.png` (ada di folder, tidak masuk `spr` build_assets) — kandidat `kos/hotel` bila visual hotel dipakai.
- `assets/raw/individual_hd/` lainnya dan `assets/raw/pack/references/master_visual_02.png` (atlas master 2,7 MB) — sumber potongan, bukan runtime.
- `assets/raw/patch_v02/manifest.csv` mencatat status tiap patch (crop atlas / render / SVG).

## Sintetis (tanpa file)

- Audio: ambient kota, musik, SFX dibuat via WebAudio saat runtime (tanpa file musik eksternal) — aman lisensi.
- Dunia kota: SVG dibangun kode (jalan, rumput, hujan, tint malam) + sprite bitmap di atasnya.

## Aset hilang / blocker visual

- `docs/design/references/master-gameplay.png` (referensi visual yang disetujui spec) **tidak ada di repo**. Lihat KNOWN-ISSUES #1. Referensi desain yang tersedia: `docs/design/LIVING-WORLD-3.0.md` (deskripsi komposisi + palet) dan atlas master di atas.

## Catatan fase berikutnya

- ~~PixiJS (fase 2) akan butuh atlas dari sprite yang sama~~ ✅ Terpenuhi fase 2: `tools/build_atlas.py`, 30 frame, sprite/lebar identik dengan pack legacy — tidak ada upscale/klaim HD.
- Ikon bahan baku SVG patch cocok untuk atlas UI; ukuran asli tercatat di `build/pack.js` (data URI + width/height). Kandidat masuk atlas v3 saat UI fase 4.
