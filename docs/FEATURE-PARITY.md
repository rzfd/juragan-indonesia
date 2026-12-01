# FEATURE PARITY

Baseline audit fase 0. Fungsi eksisting adalah otoritatif dan wajib dipertahankan selama migrasi living-world v3. Kolom "Media" = bagaimana fitur diakses hari ini (NAV bar, HUD, modal, view kota).

## Navigasi & shell

- [x] Fullscreen living world (`#living-world` + `.townbox`), tanpa scroll halaman; panel fitur mengambang di atas dunia (`world-panel #main`).
- [x] NAV kiri: home, bisnis, produksi, supply, sdm, keuangan, aset, riset, peta, event, misi, franchise, leaderboard, pengaturan. `laporan` dan `kota` diakses dari HUD/tombol (bukan NAV).
- [x] HUD beranda: stats (level/XP/kas/arus per jam/gems/energi), kartu cuaca + jam + suhu, laba hari ini + tombol Laporan, tombol Peta wilayah.
- [x] Bar bawah: mute, musik, pause/run, kecepatan 1x/2x/4x, kartu tutorial, alat Kota (Bangun/Pindah/Rotasi/Jual).
- [x] Notifikasi (bell + dot unread, modal daftar), toast dengan jenis good/or/bad.
- [x] Gerbang akun opsional (Supabase email login/register + tamu); tamu tetap bisa main penuh.

## Dunia kota & kamera

- [x] Scene kota SVG 8×8 (jalan baris 3 & kolom 4, rumput, jalan putus-putus, pohon/lampu dekoratif seeded, depth-sort i+j).
- [x] Mode Bangun: pilih bangunan (11 tipe), ghost preview + highlight petak hijau/merah, validasi petak jalan/terisi/dana/energi (20), konfirmasi sebelum charge, animasi konstruksi implisit via penempatan.
- [x] Pindah bangunan (pilih → petak kosong), Rotasi (flip arah hadap), Jual bangunan (50% investasi).
- [x] Kamera: drag pointer, wheel zoom 0.8–2.5 dengan batas ±600/±400, klik bisnis di kota → detail.
- [x] Aktor kota delta-time (CityMotion rAF): truk, motor kurir, angkot, motor, pejalan staf & bos; jalur lane terpisah, fade di ujung, jeda saat tab tersembunyi / reduced-motion.
- [x] Cuaca & waktu: hujan (pattern), tint malam/senja `cityLight`, ikon cuaca seeded per hari, suhu per jam, musim/event.
- [x] Peta wilayah (patch SVG) + pin kota dengan jumlah bisnis; peta rute logistik dekoratif.

## Bisnis & ekonomi

- [x] 11 tipe bisnis: gerobak tahu bulat, kios kelontong, warung nasi, warung kopi, resto ayam, minimarket, game center (karaoke), bianglala, peternakan ayam, peternakan sapi, pabrik olahan.
- [x] Ekonomi per jam `simHour`: kurva permintaan per kategori (Kuliner/Retail/Hiburan), harga jual, menu multiplier, promosi, reputasi, kompetisi kota, daya beli, event musiman, syok harga, inflasi.
- [x] Stok & kapasitas: layanan pelanggan dibatasi kapasitas per jam + stok (resto), lost sales tercatat, target stok.
- [x] Upgrade level (biaya naik per level, energi 10), jual bisnis (50% inv), jam operasional per tipe.
- [x] Menu & harga: beli item menu (riset-gated), geser harga jual, promo.
- [x] Laporan per bisnis (pendapatan/biaya/laba/ROI tahunan, 7 hari).

## Produksi & supply chain

- [x] Rantai: peternakan (daging) → pabrik (ayam goreng/nugget; resep otomatis/ag/ng) → gudang (`S.inv.ag`) → armada → resto (stok porsi).
- [x] Supplier eksternal: bumbu racik (CV Rempah Jaya), porsi ayam siap jual (PT Ayam Siap Saji), kontrak otomatis untuk kopi/mini/karaoke.
- [x] Armada: truk/pickup/motor (kapasitas kg, kondisi %, mogok, servis, beli kendaraan), optimasi rute (biaya kirim −20% / 7 hari), riset rantai pasok permanen.
- [x] Cadangan surplus (`reserve`), jual surplus daging otomatis, beli bumbu otomatis. → v3 fase 7 penutup (`db6fe82`): blok "Pasar & gudang" seksi Produksi — beli bumbu manual 50/150 kg (fungsi `buyBumbu` economy YANG SAMA), jual/beli daging 100 kg, cadangan ±50 kg (clamp 0..5000), pengalih autoBumbu/sellSurplus; otomatisnya tetap dijalankan simHour; pengalih `toast` jujur tanpa tombol (kelas #32/#36).

## SDM

- [x] Kandidat harian (seeded), rekrut (biaya 3× gaji), tugaskan/rotasi per bisnis (slot per tipe), pelatihan (energi 8), naik level karyawan (rata kemampuan), berhentikan.
- [x] Efisiensi per peran, stamina (pulih), gaji harian, avatar per peran.

## Keuangan & aset

- [x] Kas, pinjaman + bunga, neraca, laba rugi, arus kas, summary; kekayaan (`worth` = kas + aset − utang).
- [x] Aset: gudang (kapasitas porsi), kos/rumah (okupansi), lahan (ha), mesin penggorengan (otomasi produksi), kendaraan. → v3 fase 7 penutup (`db6fe82`): `buyAsset` = buyasset 694 (guard satu-untuk-semua + dana, pay+capex atomik, fallback kota terkunci 'sukamaju') — katalog "Aset & properti" seksi Bisnis (padanan assetshop 693) + tombol mesin goreng/inkubator kartu pabrik/ternak (padanan 429-430); aset properti baru TAMPIL DI DUNIA tanpa reload; beli kendaraan tetap di seksi Logistik (fase 5.3(2)).
- [x] Riset: ops, otomasi, efisiensi, rantai pasok, marketing, menu, franchise (poin riset per jam + biaya uang).

## Ekspansi, misi, meta

- [x] 18 kota di 5 wilayah (jabar Lv1, jateng 6, jatim 12, bali 30, sumatera 40); buka cabang dengan validasi dana/energi; kompetisi & sewa per kota.
- [x] Misi utama + harian + pencapaian (gems).
- [x] Event & berita ekonomi (efek harga/permintaan), info ekonomi.
- [x] Franchise: pratinjau terkunci (Lv 30, riset ops 3 + fr 1, royalti 5% omzet) — ~~gameplay mitra belum aktif~~ → **v3 fase 7 penutup (`db6fe82`): gameplay mitra AKTIF** — `sellFranchise` = sellfr 703 (fr.push base 8e6×beli/3 + inc 50 jt 'Biaya Franchise' KE BUKU + berita) + blok seksi Keuangan padanan vFranchise 545-549 (TERKUNCI 3 syarat/KPI pratinjau → TERBUKA baris mitra + "Jual lisensi" per kota terbuka, slot 5/level riset); royalti 5% tetap endDay; **misi m9 'Jual franchise pertama' terbuka + terklaim end-to-end (W114n/o/p)**.
- [x] Leaderboard: rival NPC seeded + papan pemain (artifact DB di claude.ai; label provisional, belum divalidasi server). → v3 fase 6 subsistem 4 menggantikan papan provisional: seksi rail "Peringkat" di atas `GET /api/leaderboard` (backend sendiri) — worth dihitung SERVER dari save VER 3 terunggah; tetap **SEMENTARA/belum anti-curang** karena isi save dikirim klien (KNOWN-ISSUES #51), NPC rival tetap lokal (aturan legacy `lbAll`), tamu/galat = label jujur.
- [x] Laporan lengkap: overview, per bisnis, per wilayah, komposisi beban.

## Idle, offline, persistensi

- [x] Waktu jalan sendiri (timer 1 s per jam game; pause; 1/2/4x), tutup buku tengah malam (gaji, sewa, bunga, tagihan).
- [x] Offline: 1 jam game per 2 menit nyata, cap 24 jam, klaim sekali (anti duplikat via `lastTs`), berhenti aman saat kas habis.
- [x] Simpan otomatis `localStorage` (`juragan-indonesia-v3`, `VER=3`) + migrasi `migrate()`; save per akun (`KEY` + id akun) bila login.
- [x] Cloud save + konflik versi lebih baru (artifact DB, hanya claude.ai), tombol simpan manual. → v3: cloud = backend sendiri `server/` fase 6 (konflik 409 SELALU ditawarkan); **tombol simpan manual (`savenow` 708) + stempel vSet 568 nyata fase 7 penutup (`db6fe82`)**; **game baru (`newgame` 709) — modal skenario vSet 569 + confirmM EKSAK + paritas byte `newGameSave` ≡ `newGame()` legacy + cadangan save lama byte-asli `…:backup:newgame` (never delete progress)**; toko permata (`gemshop` 704-706) dari chip energi HUD.

## Tutorial & audio

- [x] Tutorial 6 langkah kontekstual (build, stok, karyawan, harga, afk, ekspansi), bisa dilewati/diulang, reward gems — **v3 fase 7 subsistem 1 (`d15d278`)**: mesin murni `src/ts/tutorial.ts` salinan EKSAK legacy (TUT/tut/tutCard v2.js 30–32 + tutskip/tutreset game.js 717–718, byte-paritas dibuktikan test K1 atas sumber asli) + panggilan kontekstual di aksi v3 persis tempat legacy (kconfirm/target/buyporsi/massign/harga/hire/klaim offline — KNOWN-ISSUES #39 selesai) + kartu mengambang klik-tembus + Lewati + baris "Ulangi tutorial" popover; **3 topik spec tanpa padanan legacy (kamera, upgrade, otomatisasi) jujur ditambahkan sebagai langkah 7–9 DI EKOR urutan** supaya `tut.step` save lama tetap bermakna (penyimpangan terdokumentasi KNOWN-ISSUES #45).
- [x] Audio sintetis WebAudio: ambient kota, musik loop, SFX (ok/err/coin/ui), volume amb/mus/sfx + mute, dipertahankan di save — jalur LEGACY tetap utuh; **v3 fase 7 subsistem 2 (`7d1d548`)**: `src/ts/audio.ts` = salinan EKSAK blok legacy v2.js 34–44 (paritas TRACE byte-per-byte dibuktikan `tests/audio.test.js` 20 cek atas blok sumber legacy ASLI yang di-eval di VM) — ambient kota noise-loop + musik 16-langkah + SFX ok/err/coin/UI, TANPA file eksternal (lisensi-aman); tombol audio + slider volume popover (label vSet 571 EKSAK) mengelola SAVE `state.set.mute/vol` (A_ACT.mute 719 + input data-vol 738 — stopgap prefs fase 4 ditinggalkan, #25 selesai); respect autoplay (ctx dibuat dalam gesture + `resume()` tambahan terdokumentasi #46); sfx per tempat legacy: toast → ok/err (v2.js 27), bangun sukses → coin (kconfirm 716), klik aksi → tap (delegasi 729, padanan cakupan kontrol v3); aksi `music` legacy (720) yatim tanpa tombol → jujur tidak dipot (#46).

## Paritas yang belum ada di baseline (target v3, bukan regresi)

Diperbarui saat penutupan fase 5. Setiap `[x]` diverifikasi di jalur v3 (kode + test node/browser), bukan sekadar diklaim; yang belum tetap `[ ]` jujur dengan alasannya.

- [x] Renderer PixiJS + atlas sprite (baseline masih SVG) — fase 2: `src/app/world/cityStage.ts` merender dunia PixiJS v8 dari model murni `src/ts/world.ts` (satu sumber dengan legacy), tekstur dari atlas `tools/build_atlas.py` (sprite sama dengan pack legacy); jalur SVG legacy tetap hidup sebagai pembanding paritas (`tests/world.test.js` + `tests/world-browser.test.js`).
- [x] Kamera pinch/touch, WASD, double-click focus, inersia — **v3 fase 8 subsistem 2**: drag + wheel ke arah pointer + clamp zoom 0,8–2,5 sejak fase 2 (`src/app/world/camera.ts`), kini LENGKAP: pinch sentuh dua jari + inersia lepas-seret via **plugin resmi pixi-viewport** `pinch()`/`decelerate()`, WASD/panah dari **modul murni `src/ts/camerainput.ts`** (`KEY_PAN_SPEED` 420 px dunia/dtk, panah ≡ WASD, guard mengetik-di-formulir) yang digerakkan SATU ticker, klik-ganda/ketuk-ganda → fokus (jendela 350 ms + radius 26 px terpublikasi, seragam mouse & sentuh, petak/luar-grid/bangunan terpilih) + `touch-action:none` di kanvas (seret/pinch = kamera, bukan scroll halaman). Diverifikasi `tests/camerainput.test.js` 11 cek node + browser W116a–W117e (pinch = PointerEvent sentuh sintetis — perangkat nyata tidak diklaim, lihat KNOWN-ISSUES #48).
- [x] Lalu lintas/pedestrian interaktif nyata yang terhubung ke logistik (baseline aktor dekoratif) — fase 3 + 5.3(2): pelanggan antre-masuk-belanja mengikuti kurva permintaan katalog asli, kurir di-spawn per kiriman NYATA dari jurnal `Shipment` simHour (`spawnDelivery` + antrean tertunda → semua kiriman akhirnya tampil; sisa jujur di KNOWN-ISSUES #37); lalu lintas ambient (motor/angkot/mobil) tetap pengisi dunia.
- [x] Minimap klik-able (bounds kamera + titik milik) + panel kanan kontekstual (9 seksi rail + 8 tab bangunan, ganti tab lokal tanpa rebuild dunia) — fase 4: `src/app/shell/minimap.ts` + `panels.ts`, diuji `tests/world-browser.test.js`.
- [x] Bottom sheet mobile (padanan panel mengambang di layar kecil, spec §Fullscreen shell) — **v3 fase 8 subsistem 2**: kolom kanan (#rcol = ringkasan + panel #ctx + minimap — tampilan yang sama, bukan aplikasi kedua) menjadi LEMBARAN BAWAH pada ≤720px (`src/app/sheet.ts` + CSS): PEEK (gagak + ringkasan, minimap disembunyikan, dunia tetap luas) ↔ TERBUKA (panel penuh + minimap, maks 72vh, #ctx gulir di dalam, anchor atas bar bawah, digeser kanan dari rail 58px); **SATU sumber keadaan** = MutationObserver atribut hidden #ctx (semua jalur menutup panel ikut otomatis); ketuk gagak / seret ≥64 px = tutup; target sentuh ≥42px; safe-area env() + viewport-fit=cover; layar pendek ≤560px tinggi = kolom gulir; tablet sentuh (pointer:coarse) target ≥42px tanpa mengubah layout mengambang. Diverifikasi browser W118a–f (390×844 isMobile+hasTouch, touchscreen NYATA) + W119a–c (lanskap 844×390 + tablet 768×1024 + ponsel 360×800 & 430×932).
- [x] Cloud save + autentikasi + migrasi (backend sendiri `server/` — Fastify + PostgreSQL, keputusan pemilik repo `782a33c`, panduan `docs/BACKEND.md`, menggantikan Supabase) — **fase 6 TUNTAS**: gerbang akun (login/daftar/tamu/sesi, `5ef74ea`) + cloud save versi-atomik dengan konflik 409 SELALU ditawarkan + migrasi tamu (`13f0229`) + profil/pengaturan akun (`9c5dd38`) + leaderboard dihitung server, SEMENTARA belum anti-curang (`4eed8de`, KNOWN-ISSUES #51) + **migrasi save lama (`df04ca5` — audit: tidak ada format < VER 3 di sejarah repo; kelas nyata = save VER 3 parsal dinormalkan salinan EKSAK `migrate()` legacy + cadangan byte-asli `…:backup:migrate`)**. Verifikasi jujur: melawan mock kontrak (node 29+39+22+16+19 cek + browser W85–W111) + leaderboard terverifikasi tambahan melawan PostgreSQL 16 sungguhan di docker lokal; jalur server/DB VPS pemilik tetap tidak diklaim teruji (blocker #2) — tidak pernah memalsukan auth/sinkron sukses.
- [x] PWA + IndexedDB — **v3 fase 8 subsistem 3**: app shell PWA `src/app/pwa/sw.js` (navigasi **network-first** — online selalu versi terbaru, aset stale-while-revalidate, **`/api/*` selalu jaringan**, precache shell + purga versi lama, vanilla tanpa build-step) + `manifest.webmanifest` (display fullscreen · lang id · latar/theme cream) + **ikon dari sprite ASLI game** (`tools/build_pwa.py` — penskalaan pixel-art jujur, bukan klaim HD) → dist-v3 via plugin vite `pwa-static`; pendaftaran hanya build produksi + http(s) (dev tanpa SW by design). **IndexedDB = cermin pemulihan, localStorage TETAP kanonis** (kompatibilitas save dijaga): `src/ts/idb.ts` murni fail-soft + `createIdbMirror` coalescing latest-wins + `recoverSaveFromIdb` di boot HANYA saat key aktif kosong (save yang ada tidak pernah ditimpa; cermin ditawarkan juga saat localStorage menolak kuota). Diverifikasi `tests/idb.test.js` 17 cek + browser W121–W125 (manifest byte-IHDR, SW terkendali + precache, cermin Chromium asli byte-sama, pemulihan byte-identik, offline emulasi boot + ekonomi maju). Save tetap `localStorage` key `juragan-indonesia-v3` (+ key per akun + key cadangan migrasi/cloud; penyimpangan terdokumentasi KNOWN-ISSUES #49).
- [x] Palet resmi v3 (cream/sage/dusty blue/terracotta) pada UI — fase 4: cangkang HUD/rail/panel memakai warna spec persis (`#F7F4EE/#FDFBF7/#8DA88A/#A6B9CC/#D49B92/#DCC397/#343A36` di `src/app/index.html`), diverifikasi screenshot browser.
