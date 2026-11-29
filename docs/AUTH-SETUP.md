# AUTH SETUP

Status audit fase 0. Game memakai Supabase Auth REST opsional; **tidak ada kredensial yang dikomit** dan tidak pernah ada service-role key di klien.

## Cara kerja sekarang (`src/game.js`)

- Sebelum game start, gerbang `#account-gate` muncul: login email/password, daftar, atau "Main sebagai tamu".
- Konfigurasi lewat variabel global **sebelum** script game:

```html
<script>
window.JURAGAN_AUTH = {url: 'https://YOUR_PROJECT.supabase.co', anonKey: 'YOUR_PUBLIC_ANON_KEY'};
</script>
```

- Login: `POST {url}/auth/v1/token?grant_type=password`; daftar: `POST {url}/auth/v1/signup` (header `apikey: anonKey`).
- Tanpa konfigurasi, gerbang jujur menampilkan "Login online belum dikonfigurasi. Mode tamu tersedia." — **tidak pernah memalsukan login sukses**.
- Login sukses → save di-key per akun (`KEY='juragan-indonesia-v3:'+userId`, `localStorage`) sehingga sesi antar akun terisolasi; tamu memakai key dasar. Sesi hanya di memori (reload kembali ke gerbang) — refresh session produksi masih pekerjaan fase 6.
- Enam elemen spec yang belum ada (fase 6): verifikasi email terkonfirmasi, lupa password/reset, remember session, kekuatan password, syarat/ketentuan, migrasi tamu→akun. UI-nya belum ada; tidak diklaim selesai.

## Verifikasi di Supabase (bila kredensial tersedia)

1. Buat project Supabase; aktifkan email auth (confirmation redirect sesuai kebutuhan).
2. Salin URL + **anon key** (bukan service-role!) ke `window.JURAGAN_AUTH`.
3. Test manual: daftar → cek email → login → reload → tamu → pastikan save terpisah antar akun.
4. Jangan pernah menaruh service-role key di repo/klien.

## Status verifikasi jujur

- ✅ Mode tamu: teruji otomatis (smoke test klik "Main sebagai tamu" lalu main penuh).
- ✅ Isolasi save per key: kode memakai `KEY` berbeda per id akun; jalur tamu teruji.
- ❌ Login/daftar online: **belum terverifikasi** — tidak ada kredensial Supabase di lingkungan pengembangan ini (blocker dicatat di IMPLEMENTATION-STATUS).
- Cloud save/leaderboard pemain memakai artifact DB claude.ai (bukan Supabase) dan hanya aktif di lingkungan publish itu.

File `.env.example` + migrasi database Supabase direncanakan di fase 6 (spec §Cloud persistence) bersama RLS dan save versi atomik.
