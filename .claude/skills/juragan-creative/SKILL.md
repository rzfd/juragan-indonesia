---
name: juragan-creative
description: Proses kreatif untuk game Juragan Indonesia (repo ini) — membuat tampilan, animasi, "game feel", dan ide fitur yang terasa seru, hidup, dan khas Indonesia, tanpa melanggar spec dan aturan kejujuran repo. Gunakan skill ini SETIAP KALI pekerjaan menyentuh tampilan/UX/animasi/efek/suara/konten game ini, atau saat pengguna bilang hal seperti "bikin lebih seru", "kurang menarik", "kok kaku", "tambah efek", "biar kayak game", "kasih ide fitur", "polish UI", "bikin lebih hidup", "kreatif dong", "redesign", "tambah event/musim", walaupun mereka tidak menyebut kata "kreatif". Jangan dipakai untuk bug murni ekonomi/backend tanpa unsur pengalaman pemain.
---

# Juragan Creative

Tujuan: setiap perubahan yang dilihat pemain membuat Juragan Indonesia terasa **seperti game yang hidup**, bukan dasbor: dunia jadi bintang utama, setiap aksi punya reaksi yang memuaskan, dan detailnya terasa Indonesia. Kreatif di sini artinya **berani memilih arah yang menarik lalu membuatnya nyata dan teruji**, bukan menumpuk dekorasi atau mengarang fitur.

## Sebelum mulai: baca konteks (5 menit, hemat berjam-jam)

1. `docs/design/references/master-gameplay.png` + `docs/design/references/README.md` — arah visual yang disetujui pemilik, termasuk apa yang **tidak boleh** dipalsukan.
2. `docs/VISUAL-QA.md` — apa yang sudah dikerjakan dan sisa celahnya.
3. Palet & aturan produk di `docs/MASTER-SPECIFICATION.md` §Product and visual direction.
4. `references/codebase-map.md` (di folder skill ini) — di mana sebuah ide harus dipasang supaya tidak merusak arsitektur.

Kalau kamu bisa melihat gambar, buka referensi dan screenshot terbaru. Kalau tidak bisa, katakan terus terang dan bekerja dari deskripsi + kriteria terukur.

## Proses kreatif

### 1. Pahami rasa yang dicari
Ubah permintaan menjadi satu kalimat "rasa pemain", misalnya: *"Saat upgrade, pemain harus merasa bisnisnya naik kelas."* Kalimat ini jadi juri untuk semua ide berikutnya.

### 2. Melebar dulu: tiga arah berbeda
Tulis singkat tiga arah yang **benar-benar berbeda**, bukan tiga variasi warna:
- **Aman** — memoles yang ada (lebih rapi, lebih jelas).
- **Berani** — menambah momen baru yang terasa (animasi, suara, reaksi dunia).
- **Liar** — ide yang mengejutkan tapi masih masuk akal untuk game ini.

Ambil bahan dari `references/game-feel.md` dan `references/indonesia-flavor.md` bila buntu.

### 3. Pilih dengan alasan
Nilai tiap arah dengan pertanyaan ini dan pilih satu (boleh gabungan):
- Apakah memperkuat "rasa pemain" di langkah 1?
- Apakah dunia tetap jadi bintang (tidak menutup kota dengan panel)?
- Apakah jujur — memakai data/fitur yang benar-benar ada?
- Berapa biaya performanya (satu ticker, tanpa render DOM per frame)?
- Bisakah dibuktikan dengan test/screenshot?

Saat pengguna minta ide (bukan implementasi), sajikan dalam tabel lalu rekomendasikan satu:

| Ide | Kenapa seru | Usaha | Risiko |
|---|---|---|---|

### 4. Bangun irisan terkecil yang bisa dirasakan
Kerjakan satu momen sampai **terasa** dulu (misalnya animasi koin saat bangunan menghasilkan uang), baru perluas. Satu momen yang memuaskan lebih berharga daripada sepuluh setengah jadi.

### 5. Lihat hasilnya, lalu poles sekali lagi
Ambil screenshot (desktop 1536×864 dan HP 390×844) dan bandingkan dengan referensi. Tanyakan: apa satu hal yang paling mengganggu mata? Perbaiki itu. Lalu berhenti — pemolesan tak berujung juga musuh.

### 6. Buktikan
- `npm run typecheck`, `npm test`, suite browser `tests/world-browser.test.js` (buka dengan `?debug=1` sudah diatur di suite).
- Tambah cek terukur untuk perilaku baru bila bisa (pola blok W130: ukur piksel, ukuran elemen, jumlah objek).
- Pastikan legacy `dist/index.html` tetap byte-identik bila kamu tidak sengaja mengubahnya.

## Batas yang membuat kreativitas tetap aman (dan alasannya)

- **Jangan memalsukan fitur atau angka.** AGENTS.md melarang fabrikasi; tombol kosong atau angka hiasan merusak kepercayaan pemain dan pemilik. Ide yang butuh fitur baru → buat fiturnya sungguhan, atau tandai jelas sebagai usulan.
- **Jangan mengubah rumus ekonomi demi efek.** Spec meminta balancing berbasis data (`docs/BALANCING.md`). Efek visual boleh merayakan angka, bukan mengubahnya.
- **Satu jam animasi.** Semua gerak lewat ticker di `src/app/main.ts` dengan `dt`; jangan `setInterval` atau animasi yang mengabaikan jeda/kecepatan game. Jeda harus membekukan dunia.
- **Dunia tetap primer.** UI mengambang tipis di tepi; panel hanya muncul saat dibutuhkan. Jika ide menutup kota, cari bentuk lain.
- **Palet & tipografi.** Pakai token CSS di `src/app/index.html` (`--cream`, `--sage`, `--gold`, `--terra`, `--blue`). Dunia boleh lebih cerah dari UI, seperti referensi.
- **Ciptakan, jangan menyalin.** Jangan meniru game lain (nama, karakter, aset, level) atau merek nyata/plesetannya. Buat versi generik yang khas Indonesia.
- **Sopan budaya.** Tema agama, suku, atau politik hanya bila pemilik meminta, dan dengan hormat; acara nasional umum (17 Agustus, mudik, pasar malam) aman.
- **Performa & aksesibilitas.** Partikel dan tween dipool/dibatasi; teks ≥ 12 px; target sentuh ≥ 40 px; hormati `prefers-reduced-motion` untuk efek besar.

## Format laporan ke pengguna

Ceritakan hasilnya dalam bahasa sehari-hari: rasa apa yang dikejar, apa yang dibuat, cara melihatnya di game, bukti test/screenshot, dan apa yang sengaja belum dibuat. Kirim screenshot sebelum/sesudah bila memungkinkan.
