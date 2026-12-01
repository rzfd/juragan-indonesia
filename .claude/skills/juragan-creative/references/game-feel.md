# Bank teknik "game feel" untuk Juragan Indonesia

Pakai sebagai bahan, bukan daftar wajib. Pilih yang memperkuat "rasa pemain" yang sedang dikejar.

## Reaksi atas aksi pemain (juice)

| Momen | Teknik | Catatan implementasi |
|---|---|---|
| Bangunan menghasilkan uang | Koin/angka "+Rp 12 rb" melayang naik lalu memudar dari atap | Pool objek Pixi (Text/Sprite) di lapisan di atas sprite; maksimal beberapa sekaligus; nilai dari buku ekonomi nyata |
| Bangun bangunan baru | Debu/konfeti kecil + bangunan "memantul" (scale 1.08 → 1) | Sudah ada animasi tumbuh di `cityStage.stepSpawn`; tambah pantulan & partikel, jangan ganti logika charge |
| Upgrade | Kilau naik + papan "Lv 5" sesaat + nada naik | `audio.sfx('ok')` sudah ada; bisa tambah jenis nada baru di `src/ts/audio.ts` |
| Naik level pemain | Banner perayaan singkat, confetti, nada fanfare pendek | Hanya saat level benar-benar naik; bisa dilewati/klik-tembus |
| Kas bertambah di HUD | Angka "berputar" (count-up) + pil kas berkedip lembut | Animasi DOM ringan via CSS transition, dipicu per event (bukan per frame) |
| Gagal (dana kurang) | Getar kecil pada tombol + nada `err` + pesan jelas apa yang kurang | Jangan getarkan seluruh layar untuk kesalahan kecil |
| Hover/ketuk bangunan | Outline lembut + sedikit naik (2–3 px) | Konsisten untuk mouse dan sentuh |

## Dunia yang terasa hidup

- **Ritme harian:** pagi ramai pedagang, siang panas (warna hangat), sore ramai pulang kerja, malam lampu toko & jalan menyala. Gunakan jam dunia nyata (`clock.hour`) dan `cityLight`.
- **Cuaca dengan akibat visual:** hujan → payung pejalan kaki muncul, genangan berkilau, pelanggan berkurang (angka dari simulasi, bukan karangan).
- **Detail kecil berulang:** asap pabrik, bianglala berputar, burung terbang lewat, daun bergoyang, kucing tidur di depan warung, layang-layang di langit sore.
- **Reaksi terhadap keadaan bisnis:** antrean panjang saat ramai, toko sepi saat stok habis, kurir bergegas saat pengiriman jalan — semuanya dari state nyata.

## Prinsip gerak

- Ease-out untuk muncul, ease-in untuk hilang; durasi 150–450 ms untuk reaksi UI, lebih lama untuk ambience.
- Antisipasi kecil (mengecil dulu sebelum memantul) membuat aksi terasa "berbobot".
- Variasi acak kecil (±10% kecepatan/ukuran) mencegah dunia terlihat robotik; pakai seed supaya bisa diuji.
- Kurangi gerak besar bila `prefers-reduced-motion: reduce`.

## Suara

- Satu bunyi untuk satu makna (koin = uang masuk, nada naik = kemajuan, nada rendah = gagal).
- Ambience kota mengikuti jam & cuaca; jangan mengganggu — volume tetap mengikuti pengaturan pemain di save.
- Semua suara dibuat WebAudio di `src/ts/audio.ts`; tambah resep nada baru di sana.
