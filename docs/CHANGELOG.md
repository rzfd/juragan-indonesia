# CHANGELOG

Format: satu entri per milestone; ambil dari `git log --oneline`. Fase rinci di `docs/ROADMAP.md`, status di `docs/IMPLEMENTATION-STATUS.md`.

## 2026-11-29 — Fase 0: audit baseline (branch feat/living-world-v3)

Commit `471abd0` (terpush).

- Verifikasi build dari sumber: `dist/index.html` (650 KB) reproduksi byte-identik; dependensi Python dipindah ke venv `.venv` (PEP 668) dan `.venv/` masuk `.gitignore`; `package-lock.json` dikomit.
- Perbaikan regresi cakupan `tests/smoke.test.js`: loop 40 hari yang tadinya no-op kini benar-benar mensimulasikan (via jalur tutup-buku internal `skipDay`), navigasi `laporan` lewat HUD beranda, urutan tab supply berakhir di armada (tombol servis kembali teruji), elemen hilang kini dianggap gagal. Smoke tetap exit 0 tanpa error JS.
- `npm test` hijau penuh: smoke + balance (3 strategi × 5 durasi, deterministik, tanpa stok negatif/selisih kas). Angka asli di `docs/TEST-RESULTS.md`.
- Dokumen audit baru: `docs/IMPLEMENTATION-STATUS.md`, `TEST-RESULTS.md`, `FEATURE-PARITY.md`, `KNOWN-ISSUES.md`, `ARCHITECTURE.md`, `ASSET-MANIFEST.md`, `ROADMAP.md`, `AUTH-SETUP.md`, `CHANGELOG.md` (file ini).
- Blocker dicatat jujur: referensi visual `master-gameplay.png` tidak ada di repo; kredensial Supabase tidak tersedia (login online belum terverifikasi; tamu terverifikasi).

## Sebelumnya (konteks branch, commit existing)

- `c458b31` — Juragan Indonesia v0.2: dasbor bisnis, ekonomi per jam, kota SVG, cuaca, tutorial, audio, offline, cloud save artifact.
- `385d4bc` / `9406b9c` — mesin gerak delta-time bersama untuk aktor kota + dunia tetap hidup saat refresh panel.
- `94de2ff` — cangkang living-world fullscreen + auth email opsional.
- `4055cae` — spesifikasi pengembangan living-world v3 dipersistenkan (`docs/MASTER-SPECIFICATION.md`).
