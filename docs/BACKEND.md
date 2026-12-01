# BACKEND — API akun & cloud save (PostgreSQL sendiri)

**Keputusan pemilik repo (2026-11-30):** fase 6 memakai backend sendiri di `server/` yang terhubung ke PostgreSQL di VPS pemilik, **menggantikan Supabase** yang disebut di `MASTER-SPECIFICATION.md`. Semua kebutuhan spec §Application flow and authentication dan §Cloud persistence dipenuhi lewat backend ini. Jalur Supabase lama di `src/game.js` (`window.JURAGAN_AUTH`) tidak dipakai lagi oleh jalur v3.

## Isi

| Bagian | Lokasi |
|---|---|
| Server Fastify (Node 20+) | `server/src/` |
| Skema & migrasi SQL | `server/migrations/` (diterapkan otomatis saat start, atau `npm run migrate`) |
| Klien TypeScript untuk game | `src/ts/backend.ts` (`createBackend({ baseUrl })`) |
| Test (40 cek, PostgreSQL sungguhan) | `server/test/` |
| Contoh konfigurasi | `server/.env.example` |
| Unit systemd | `server/deploy/juragan-api.service` |

## Keamanan

- Password: hash **scrypt** (N=2^15, salt acak per akun). Teks asli tidak pernah disimpan atau dicatat.
- Sesi: access token JWT HS256 15 menit + refresh token acak yang **dirotasi** tiap pakai dan disimpan di DB sebagai hash SHA-256. Pemakaian ulang refresh token lama (indikasi pencurian) mencabut seluruh keluarga sesi. Ada jendela 10 detik untuk dua tab yang refresh bersamaan (`refresh_rotated`).
- "Ingat saya" (`remember`): true = sesi 30 hari, false = 12 jam.
- Reset password dan ganti password mencabut semua sesi.
- Login gagal memberi pesan yang sama untuk akun tak ada dan password salah. `forgot-password`/`resend-verification` selalu 202.
- Rate limit per IP: login 20, register 10, email 5, refresh 120 per 15 menit.
- Isolasi data: setiap query save difilter `user_id` dari token (padanan RLS); test membuktikan akun lain tidak bisa membaca/menimpa.
- Tidak ada endpoint yang menghapus progres. Versi lama disimpan di `save_history` (default 20 versi) untuk pemulihan.
- Rahasia hanya di `server/.env` (di-ignore git). Klien tidak pernah memegang kredensial DB atau `JWT_SECRET`.

## Kontrak API

Semua body JSON. Error selalu `{ "error": "<kode>", "message": "<teks Indonesia>" }`.

| Method & path | Auth | Body | Sukses | Error penting |
|---|---|---|---|---|
| `GET /api/health` | – | – | `{ok, db, mailMode, requireEmailVerification}` | |
| `POST /api/auth/register` | – | `{username, email, password, acceptTerms, remember?}` | 201 `{user, needsVerification, session?}` | `terms_required`, `weak_password`, `email_taken`, `username_taken`, `invalid_request` |
| `POST /api/auth/login` | – | `{login (email/username), password, remember?}` | `{user, session}` | `invalid_credentials` 401, `email_not_verified` 403 |
| `POST /api/auth/refresh` | – | `{refreshToken}` | `{user, session}` (token baru) | `refresh_invalid`, `refresh_expired`, `refresh_rotated`, `refresh_reused` (401) |
| `POST /api/auth/logout` | – | `{refreshToken, allDevices?}` | 204 | |
| `POST /api/auth/verify-email` | – | `{token}` | `{user}` | `token_invalid` |
| `POST /api/auth/resend-verification` | – | `{email}` | 202 | |
| `POST /api/auth/forgot-password` | – | `{email}` | 202 | |
| `POST /api/auth/reset-password` | – | `{token, password}` | `{user}` | `token_invalid`, `weak_password` |
| `GET /api/me` | Bearer | – | `{user}` | |
| `PATCH /api/me` | Bearer | `{displayName}` | `{user}` | |
| `POST /api/me/password` | Bearer | `{currentPassword, newPassword}` | `{ok}` (semua sesi dicabut) | `invalid_credentials`, `weak_password` |
| `GET /api/saves` | Bearer | – | `{saves:[{slot, version, gameVersion, sizeBytes, updatedAt}]}` | |
| `GET /api/saves/:slot` | Bearer | – | `{slot, version, gameVersion, data, updatedAt}` | 404 `not_found` |
| `PUT /api/saves/:slot` | Bearer | `{data, baseVersion, gameVersion?}` | `{slot, version, updatedAt}` | 409 `conflict` + `current` (salinan server atau null), 413 |
| `GET /api/saves/:slot/history` | Bearer | – | `{history:[{version, gameVersion, sizeBytes, savedAt}]}` | |
| `GET /api/saves/:slot/history/:version` | Bearer | – | `{version, gameVersion, data, savedAt}` | 404 |
| `GET /api/leaderboard` | Bearer | – | `{provisional: true, total, entries:[{rank, name, username, level, worth, updatedAt, mine}], me}` | |

`entries` = 20 teratas; `me` = baris pemanggil (tetap dibawa walau di luar 20 teratas; `null` bila save akun belum pernah diunggah). `worth` **dihitung server** dari data save VER 3 slot `main` yang diunggah (rumus kekayaan bersih legacy: kas + bisnis inv×0,7 + aset inv×0,75 + armada harga×0,7×kondisi/100 + persediaan − utang); isi save tetap kiriman klien, jadi hasilnya SEMENTARA (lihat "Batas kejujuran" di bawah). Save non-VER3 / kolom inti bukan angka tidak diranking (jujur, tanpa fabrikasi); urut worth menurun, seri → username naik. Hanya username + nama perusahaan (dari save) + level + worth yang dibocorkan — tanpa email.

**Batas kejujuran:** server menghitung kekayaan dari isi save, tetapi isi save itu dikirim oleh klien lewat `PUT /api/saves/main`. Pemain yang mengedit save bisa menaikkan peringkatnya. Karena itu respons selalu `provisional: true` dan peringkat ini **tidak boleh disebut terverifikasi server**. Verifikasi sungguhan butuh ekonomi server-authoritative (server yang menjalankan simulasi), lihat KNOWN-ISSUES #49.

`user` = `{id, username, email, displayName, emailVerified, createdAt}`. `session` = `{accessToken, refreshToken, expiresIn, tokenType}`.
`username`: 3–24 karakter `A-Z a-z 0-9 _`. Password: 8–128 karakter, bukan password umum, tidak sama dengan username/email. `slot`: `^[a-z0-9_-]{1,32}$`.

### Aturan save (versi atomik + deteksi konflik)

- `baseVersion` = versi cloud terakhir yang diketahui klien. Server menerima hanya jika sama dengan versi di DB, lalu menaikkan versi +1 (dikunci `SELECT … FOR UPDATE`; dua tulisan bersamaan → tepat satu menang).
- Save pertama / **migrasi tamu → akun**: `baseVersion: 0`. Kalau slot ternyata sudah berisi, hasilnya 409 (tidak pernah menimpa diam-diam).
- 409 membawa `current` (data server). UI menawarkan pilihan ke pemain: **pakai cloud** (muat `current.data`) atau **pakai lokal** (kirim ulang dengan `baseVersion: current.version`).
- `gameVersion` otomatis diambil dari `data.v` (save game memakai `VER = 3`).

### Tautan email

Email verifikasi/reset mengarah ke `APP_URL/?verify=<token>` dan `APP_URL/?reset=<token>`. Game membaca parameter itu saat dibuka lalu memanggil `verifyEmail(token)` / menampilkan form password baru + `resetPassword(token, password)`, lalu menghapus parameter dari URL (`history.replaceState`).

## Panduan integrasi game (fase 6)

```ts
import { createBackend, BackendError } from '../ts/backend';
const api = createBackend({ baseUrl: import.meta.env.VITE_API_URL ?? '' }); // '' = origin sama
```

1. **Boot:** `await api.restore()` → user atau `null`. `null` = tampilkan gerbang login/daftar/tamu. Kalau `health()` gagal (`network`), tampilkan "Server tidak terjangkau, main sebagai tamu" — jangan pernah memalsukan login.
2. **Login/daftar:** `api.login(login, password, remember)`; `api.register({...})` → bila `needsVerification`, tampilkan "cek email" + tombol kirim ulang. Tangkap `BackendError.code` untuk pesan.
3. **Save per akun:** tetap simpan lokal dengan key per akun (`juragan-indonesia-v3:<userId>`) seperti sekarang, plus sinkron cloud: `putSave(state, lastCloudVersion)` setelah save lokal (debounce, mis. tiap tutup hari / 60 dtk), simpan `version` hasilnya.
4. **Migrasi tamu:** setelah login pertama, kalau `getSave()` = `null` dan ada save tamu lokal → tawarkan "Pindahkan progres tamu ke akun ini?" → `putSave(guestState, 0)`.
5. **Konflik:** `putSave` mengembalikan `{ok:false, conflict:true, current}` → modal pilihan cloud/lokal.
6. **Logout:** `api.logout()` lalu kembali ke gerbang. **Lupa password:** `forgotPassword(email)` → selalu tampilkan "Jika email terdaftar, tautan sudah dikirim".
7. **Leaderboard:** `api.leaderboard()` → `{total, entries, me}`. Nilai dihitung server dari save yang diunggah, tetapi isi save dikirim klien sehingga peringkat ini **SEMENTARA, belum anti-curang** (UI wajib melabelinya begitu); baris Kamu memakai nilai server bila save akunmu sudah terunggah, selain itu klien jujur menampilkan kekayaan lokal dengan label "lokal". NPC rival tetap data lokal (pesaing simulasi, aturan legacy `lbAll`). Tanpa server/otomatis-tamu: tampilkan jujur sebagai peringkat lokal — jangan pernah mengklaim terverifikasi server.

## Menjalankan

### Pengembangan / test

```bash
cd server && npm ci
TEST_DATABASE_URL=postgres://USER@127.0.0.1:5432/juragan_test npm test   # database KHUSUS test, isinya dihapus
```

Node ≥22.12 disarankan (`test/client.test.js` mengimpor `src/ts/backend.ts` langsung — butuh type stripping). Di Node 20.17–20.x, jalankan dengan `NODE_OPTIONS=--experimental-require-module` dan client.test.js tetap tidak bisa termuat (butuh Node ≥22) — suite lain tetap hijau.

### Produksi di VPS (PostgreSQL yang sudah ada)

1. Buat user & database khusus:
   ```bash
   sudo -u postgres psql -c "CREATE ROLE juragan LOGIN PASSWORD 'password-kuat'" -c "CREATE DATABASE juragan OWNER juragan"
   ```
2. `cp server/.env.example server/.env`, isi `DATABASE_URL`, `JWT_SECRET` (`openssl rand -hex 32`), `APP_URL`, `STATIC_DIR`.
3. `cd server && npm ci && npm start` (migrasi jalan otomatis). Cek `curl http://127.0.0.1:8787/api/health`.
4. Jalankan permanen dengan `server/deploy/juragan-api.service` (systemd).
5. HTTPS: server sengaja hanya mendengar `127.0.0.1`. Untuk akses lewat Tailscale: `sudo tailscale serve --bg 8787` (HTTPS otomatis di `https://<mesin>.<tailnet>.ts.net`). Untuk publik: reverse proxy (Caddy/Nginx) dengan domain + `TRUST_PROXY=true`.

## Status verifikasi jujur

- ✅ 35 test lulus melawan PostgreSQL 16 sungguhan (auth, sesi, rotasi/pencabutan, email token, reset, isolasi akun, konflik save bersamaan, riwayat, batas ukuran, rate limit, CORS, static, klien TS end-to-end) — ditambah 5 cek leaderboard (40 total; lihat "Status verifikasi jujur" untuk posisi lingkungan).
- ✅ Server diuji jalan via `npm start` + curl (register → verify → login → save).
- ⚠️ Pengiriman email SMTP belum diuji dengan server SMTP sungguhan (butuh kredensial pemilik). Tanpa SMTP, `MAIL_MODE=console` hanya mencetak tautan di log server.
- ✅ UI game terhubung: gerbang login/daftar/tamu + pemulihan sesi (`5ef74ea`), migrasi tamu + modal konflik 409 + status sinkron (`13f0229`), profil & pengaturan akun — ganti nama perusahaan, ganti nama tampilan `PATCH /api/me`, ganti sandi `POST /api/me/password` dengan revokasi sesi (`9c5dd38`) — teruji node+browser **melawan mock yang mengimplementasikan kontrak tabel di atas** (`tests/auth.test.js` + `tests/cloud.test.js` + `tests/profile.test.js` + browser W85–W105); jalur melawan server hidup tetap `tests/server/` + blok G — SKIP jujur tanpa `TEST_DATABASE_URL` di lingkungan pengembangan (blocker #2 status).
- ✅ Leaderboard: endpoint `GET /api/leaderboard` terverifikasi melawan **PostgreSQL 16 sungguhan** (docker lokal) — `server/test/leaderboard.test.js` 5 cek (worth dihitung server, skip non-VER3/rusak, top-20 + me di luar top, tie-break deterministik, akun tanpa save → me=null) + klien node 16 cek (`tests/leaderboard.test.js`) + browser W106–W108 (mock aturan salinan EKSAK). Catatan jujur: `server/test/client.test.js` (3 cek E2E klien TS) butuh Node ≥22 (type stripping) — di lingkungan pengembangan Node 20 sisanya 37/40 cek DB nyata hijau dengan `NODE_OPTIONS=--experimental-require-module` (Node ≥22.12 tidak butuh flag). Jalur produksi VPS pemilik tetap tidak diklaim teruji (blocker #2).
- ⚠️ Leaderboard **belum anti-curang**: nilai dihitung server dari save unggahan klien (lihat "Batas kejujuran" di atas).
