# IMPLEMENTATION STATUS — feat/living-world-v3

Pembaruan terakhir: 2026-11-29 (Fase 0 selesai). Dokumen ini adalah titik resume: fase, tugas selesai/sisa/gagal, blocker, hasil build/test terbaru, dan aksi berikutnya. Update sebelum kompakasi/restart; lanjut, jangan ulangi pekerjaan yang sudah selesai.

## Ringkasan fase

| Fase | Ruang lingkup (spec) | Status |
|---|---|---|
| 0 | Audit baseline: build/test, bug, feature checklist | ✅ SELESAI (commit ini) |
| 1 | Fondasi TypeScript/Vite/fullscreen/save compatibility | ⬜ BELUM |
| 2 | PixiJS assets/world/camera/depth/selection | ⬜ BELUM |
| 3 | Living world (traffic, pejalan, cuaca, operasi) | ⬜ BELUM |
| 4 | HUD/navigasi/minimap/panel kontekstual | ⬜ BELUM |
| 5 | Konstruksi/ekonomi/produksi/logistik/idle | ⬜ BELUM |
| 6 | Auth/profil/cloud/migrasi | ⬜ BELUM |
| 7 | Tutorial/audio/offline/progression | ⬜ BELUM |
| 8 | Profiling/adaptive quality/mobile | ⬜ BELUM |
| 9 | Tes akhir/screenshot/balancing/dokumentasi | ⬜ BELUM |

Fase 1–9 belum selesai → penanda penyelesaian penuh (`ALL_DONE`) **belum** ditulis di file ini.

## Fase 0 — hasil audit (selesai)

Dikerjakan: verifikasi build dari sumber, verifikasi test baseline, perbaikan regresi cakupan smoke test, checklist fitur, inventaris aset, arsitektur, masalah terketahui.

- **Build dari sumber reproduksi `dist/index.html` byte-identik** dengan hasil commit. Dependensi Python dipasang di `.venv` (sistem PEP 668): `python3 -m venv .venv && .venv/bin/pip install -r requirements.txt`, lalu `.venv/bin/python tools/build_assets.py && .venv/bin/python tools/build.py`. `npm install` untuk jsdom. `package-lock.json` kini dikomit.
- **`npm test` lulus**: smoke (jalankan semua 15 view + 40 hari lewat jalur tutup-buku internal + cek SVG kota tidak direbuild, exit 0) dan balance (3 strategi × 1/7/30/90/180 hari, tanpa stok negatif/selisih kas, deterministik). Detail angka: `docs/TEST-RESULTS.md`.
- **Regresi cakupan smoke test diperbaiki** (ditemukan saat audit): loop "40 hari" lama no-op (tombol `skipday` hanya ada di markup dasbor legacy `p01` yang sudah mati), navigasi `laporan` tidak pernah berhasil (tidak ada di NAV), klik tab supply berakhir di tab Supplier sehingga tombol servis tidak pernah diuji. Test kini mengikuti UI living-world (laporan dari HUD beranda, hari via `window.__T.skipDay()`, tab supply berakhir di armada) dan kini benar-benar mensimulasikan 40 hari (Lv 24→31, Hari 22→62).
- **Checklist fitur & paritas**: `docs/FEATURE-PARITY.md` (fungsi eksisting otoritatif, semua dipertahankan).
- **Arsitektur baseline**: `docs/ARCHITECTURE.md`. **Aset**: `docs/ASSET-MANIFEST.md`. **Masalah terketahui/blocker**: `docs/KNOWN-ISSUES.md`. **Peta jalan**: `docs/ROADMAP.md`. **Auth**: `docs/AUTH-SETUP.md`.

## Blocker aktif

1. `docs/design/references/master-gameplay.png` tidak ada di repo → perbandingan visual QA (spec §Performance) tidak punya referensi yang disetujui. Aset terdekat: `assets/raw/pack/references/master_visual_02.png` (atlas visual master, bukan gameplay). Didokumentasikan, lanjut bekerja.
2. Kredensial Supabase tidak tersedia di lingkungan ini → login/register online tidak bisa diverifikasi. Sesuai spec: tidak pernah memalsukan auth sukses. Mode tamu terverifikasi via smoke test; petunjuk konfigurasi di `docs/AUTH-SETUP.md`.
3. Cloud save/leaderboard pemain memakai artifact DB claude.ai yang tidak ada di lingkungan lokal → hanya bisa diuji di lingkungan publish. Simpan lokal `localStorage` tetap berfungsi.

## Build/test terakhir

- Build: `dist/index.html` 650 KB, byte-identik dengan commit (tidak ada diff).
- `npm test`: PASS (smoke + balance), ±20 detik.
- Commit fase 0: `471abd0` "Phase 0: baseline audit, restore smoke coverage, lock dependencies" (terpush ke origin/feat/living-world-v3).

## Aksi berikutnya (satu tugas)

**Fase 1 — fondasi**: siapkan pipeline Vite + TypeScript di samping build legacy (jangan mengganggu `npm test` yang ada), mulai dengan memindahkan data game (`T`, `MENU`, `CITY`, `REG`, `CURVE`) dan tipe state `S` ke modul TS dengan skema save `VER` tetap kompatibel (`juragan-indonesia-v3`). Uji: `npm run build` legacy tetap hijau, `npm test` tetap hijau, save lama tetap termuat.
