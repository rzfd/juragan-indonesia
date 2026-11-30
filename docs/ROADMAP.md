# ROADMAP

Rencana eksekusi sesuai `docs/MASTER-SPECIFICATION.md` §Execution phases. Satu task per sesi; resume dari `docs/IMPLEMENTATION-STATUS.md`, jangan ulangi yang selesai. Setiap fase: implementasi → `npm test` hijau → commit → push → update status.

| Fase | Isi | Kriteria selesai (yang terukur) | Status |
|---|---|---|---|
| 0 | Audit baseline: build/test, bug, feature checklist, status docs | Build reproduksi byte-identik; `npm test` hijau; FEATURE-PARITY/KNOWN-ISSUES/TEST-RESULTS/ARCHITECTURE/ASSET-MANIFEST tertulis | ✅ |
| 1 | Fondasi: Vite + TypeScript berdampingan build legacy; tipe state `S` + data game; save `VER` kompatibel | Build legacy tetap hijau; modul TS ter-compile; save lama termuat; `npm test` hijau | ✅ |
| 2 | PixiJS v8: renderer/camera/world/depth-sort/selection + atlas dari sprite eksisting | Dua renderer hidup berdampingan (legacy SVG tetap); paritas visual scene kota; seleksi bangunan bekerja | ✅ |
| 3 | Living world: traffic road graph, pejalan, antrean, cuaca→permintaan, operasi bisnis terlihat | Aktor interaktif (bukan dekoratif), spawn/despawn offscreen, satu jam animasi, logistik mulai terhubung | ✅ (`a00e71f`) |
| 4 | HUD/navigasi/minimap/panel kontekstual; keputusan tombol `Lanjutkan Hari` & bersih-bersih `p01`–`p16` | HUD resmi palet v3; panel kanan kontekstual; minimap; jalur `skipday` jelas | ✅ |
| 5 | Konstruksi/ekonomi/produksi/logistik/idle di atas arsitektur baru; parity checklist penuh | FEATURE-PARITY tanpa ⬜ pada bagian baseline; smoke test menutupi mode kota | ✅ (`bee3253`) |
| 6 | Auth/profil/cloud/migrasi — **backend sendiri `server/` (Fastify + PostgreSQL, keputusan pemilik repo `782a33c`, menggantikan Supabase)**: gerbang akun (login/daftar/tamu/sesi), sesi server, save versi atomik + konflik, migrasi tamu | Integrasi klien `src/ts/backend.ts` teruji (test `server/test` bila DB tersedia); kalau server/DB tak terjangkau → blocker dicatat, tamu tetap aman; tidak pernah memalsukan auth sukses. **Subsistem 1 (gerbang akun + pemulihan sesi) SELESAI `5ef74ea`** — jalur tamu + galat offline + kontrak teruji node/browser; E2E server-nyata SKIP jujur tanpa DB. **Subsistem 2 (cloud save versi-atomik + konflik 409 ditawarkan + migrasi tamu) SELESAI `13f0229`** — mock kontrak node (39 cek) + browser (W94–W101) atas progres tamu nyata; jalur server-nyata tetap SKIP jujur tanpa DB. **Subsistem 3 (profil & pengaturan akun: ganti nama perusahaan sapu `rename` legacy, ganti nama tampilan PATCH `/api/me`, ganti sandi POST `/api/me/password` dengan revokasi semua sesi → gerbang) SELESAI `9c5dd38`** — mock kontrak node (22 cek `tests/profile.test.js` + company C15) + browser (W102–W105, end-to-end reload→gerbang→login ulang sandi baru); jalur server-nyata tetap SKIP jujur tanpa DB. Leaderboard (endpoint belum ada di `server/`), migrasi save lama < VER 3 menyusul | 🔄 |
| 7 | Tutorial/audio/offline/progression (balancing berbasis simulasi 1/7/30/90/180/365 hari) | Hasil simulasi didokumentasikan; tutorial konsisten dengan UI; audio tetap lisensi-aman | ⬜ |
| 8 | Profiling/adaptive quality/responsive multi-resolusi (Playwright nyata) | Angka FPS/frame-time nyata di TEST-RESULTS/PERFORMANCE-REPORT; breakpoint desktop/mobile/tablet teruji | ⬜ |
| 9 | Tes akhir, screenshot gameplay nyata, balancing akhir, docs final, push | Definisi "done" spec terpenuhi atau blocker dicatat jujur; laporan final | ⬜ |

Aturan lintas fase: jangan merge main, jangan force push, jangan fabricate hasil; dependensi eksternal (kredensial) = blocker yang dicatat; ekonomi/progression/save pemain eksisting tidak boleh rusak.
