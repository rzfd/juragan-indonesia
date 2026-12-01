# ARCHITECTURE

Baseline fase 0 + fondasi v3 (fase 1). Mendeskripsikan apa yang ADA hari ini (otoritatif), lalu target arsitektur spec untuk fase berikutnya.

## Saat ini: satu file HTML hasil rakitan (jalur legacy)

```
src/ts/*.ts  → node tools/build_ts.mjs (esbuild) → build/ts-bundle.js (IIFE global JDATA)
src/head.html + src/style.css + src/mid.html
  + src/game.js  (dengan /*@@DATA@@*/ = build/ts-bundle.js, /*@@V2@@*/ = src/v2.js,
                  /*@@ASSETS@@*/ = src/art.js + build/pack.js)
  + src/tail.html
  → tools/build.py → dist/index.html (±656 KB, mandiri, tanpa dependensi runtime)
```

- `tools/build_assets.py`: gabung `assets/sprites/*.png` (potongan atlas), render HD, dan SVG patch v0.2 menjadi `build/pack.js` (data-URI WebP/SVG + dimensi). 51 kunci aset.
- `tools/cut_sprites.py`: potong ulang sprite dari `master_visual_02.png` (hanya saat potongan berubah).
- Game tetap satu blok script besar: tidak ada framework runtime; test memuat `dist/index.html` dengan jsdom.

## game.js (±788 baris) — inti

- **Data katalog pindah ke TS (fase 1)**: `T`, `CURVE`, `MENU`, `REG`, `CITY` kini bersumber dari `src/ts/data.ts`, dirakit esbuild jadi `build/ts-bundle.js` (IIFE global `JDATA`) dan diambil `const {T,CURVE,MENU,REG,CITY}=JDATA` di penanda `/*@@DATA@@*/`. Nilai identik dengan pra-migrasi (regresi `tests/fixtures/catalog-v3.json`). Konstanta pendukung (`RECIPE`, `A`, `V`, `RES`, `SEASONS`, `RANKS`, `RIVALS`, `NAMES`, `ROLES`, `ROLECOL`, `SKIN`, `HAIR`) masih literal di game.js — pindah menyusul bersama subsistemnya.
- **State**: objek `S` tunggal (`VER=3`), disimpan utuh ke `localStorage` (`juragan-indonesia-v3`; + `:accountId` bila login). `migrate()` menormalkan field lama. RNG LCG seeded (`S.seed`, `S.wseed` cuaca) → deterministik untuk test.
- **Simulasi**: `simHour()` fixed-step (jam game), dipicu timer 1 detik nyata ÷ `S.speed` (pause/1x/2x/4x); `skipDay()` melompat sampai tengah malam (jalur internal + hook test `window.__T`); tagihan gaji/sewa/bunga saat ganti hari; ekonomi per-bisnis per-jam dengan kurva permintaan, stok, reputasi, kompetisi, cuaca, event.
- **Render**: `render()` = `renderTop()` (header/stats) + `renderMain()` (panel fitur; view home menambal DOM tanpa merusak `#townslot` via `patchKeepingTown`) + `renderModal()`. Delegasi klik global `data-a` + `data-c` (change) → tabel aksi.
- **Bersih-bersih fase 4**: dasbor mockup mati `p01()`–`p16()` beserta helper eksklusifnya (`clockCtl`, `bigPerson`, `ICAT`, `openBtn`, `bizTrend`, `trend`, `ICO_IN/OUT/COIN`) dan handler `A_ACT.skipday` DIHAPUS (−137 baris) — tombol `skipday` terakhir hanya hidup di markup mati itu; jalurnya digantikan kecepatan waktu + klaim offline (lihat KNOWN-ISSUES #4/#5 → selesai).

## v2.js (±258 baris) — living world & fitur v0.2

- Cuaca seeded per hari (`weatherOf`), suhu, ikon, musim; avatar per peran; toast; tutorial 6 langkah (teks langkah `afk` diperbarui fase 4 — merujuk kecepatan waktu + klaim offline, bukan tombol yang sudah tidak ada); audio WebAudio sintetis (ambient/musik/SFX).
- **Dunia kota**: `cityScene()` — SVG isometrik 8×8 (jalan, rumput, dekorasi seeded, depth-sort i+j, ghost/highlight bangun, hujan, tint `cityLight` per jam). `townNode()` meng-cache node per isi kota (key = kota + petak + flip) supaya refresh panel tidak merakit ulang dunia.
- **CityMotion**: satu jam animasi rAF delta-time untuk semua aktor (truk/kurir/angkot/motor/pejalan) di jalur SVG; fade ujung, jeda saat tab tersembunyi, hormati `prefers-reduced-motion`.
- **Mode Kota**: bangun (ghost + validasi petak/dana/energi + konfirmasi), pindah, rotasi (flip), jual; `tileFromEvent` mengubah pointer → petak isometrik; preview hover tanpa rebuild.
- **Kamera**: drag + wheel zoom dengan batas (`applyWorldCamera`), world tetap terlihat di semua view (panel mengambang).
- Peta wilayah (SVG patch), offline (1 jam per 2 menit, cap 24), cloud save artifact DB + papan, bar bawah, kartu cuaca. (`routeMap`+`ROUTES` dihapus fase 4 — pemanggilnya hanya dasbor mati p05.)
- **Auth opsional**: gerbang `#account-gate` (Supabase REST via `window.JURAGAN_AUTH`), tamu selalu tersedia, save di-key per id akun.

## art.js — fallback SVG buatan kode

Ilustrasi vektor cadangan bila `PACK` tidak memuat aset bitmap (UI tetap hidup tanpa sprite).

## Fondasi v3 (fase 1) — dua jalur, satu sumber data

- `src/ts/` — modul TypeScript strict (`tsconfig.json`, `npm run typecheck`): `types.ts` (konstanta `SAVE_VERSION`/`SAVE_KEY_BASE` + tipe state `S`/`SaveState`/`SaveStateOnDisk` & entitas Biz/Staff/Vehicle/Asset/DayLog), `data.ts` (T/CURVE/MENU/REG/CITY), `index.ts` (re-ekspor + `validateCatalog()` invarian katalog).
- **Jalur legacy**: `npm run build` → `node tools/build_ts.mjs` → `build/ts-bundle.js` → disisipkan `tools/build.py` di `/*@@DATA@@*/`. `dist/index.html` tetap satu file mandiri; smoke/balance/save test tetap memuatnya via jsdom.
- **Jalur Vite**: `npm run dev` / `npm run build:vite` (root `src/app` → output `dist-v3/`, terpisah dari `dist/`). Entry `src/app/main.ts` memuat katalog yang sama dan menjalankan `validateCatalog()` — masih fondasi pembuktian pipeline, bukan game (fase 2+).
- **Regresi kompatibilitas**: `tests/fixtures/save-v3.json` + `catalog-v3.json` disnapshot dari build pra-migrasi (commit `471abd0`, 40 hari skenario mid); `tests/save.test.js` memastikan save lama termuat byte-per-byte, katalog identik, `migrate()` menormalkan field lama, dan `save()` round-trip lewat `localStorage` key `juragan-indonesia-v3`.

## Dunia v3 (fase 2) — model murni + renderer Pixi berdampingan

```
src/ts/world.ts (murni) ──┬─→ src/app/world/cityStage.ts (PixiJS v8 display list)
  grid/okupansi/dekorasi/  │    + camera.ts (pixi-viewport: drag, wheel-zoom, clamp 0.8–2.5×)
  depth-sort/seleksi/      ├─→ src/app/world/svgRef.ts (SVG referensi — toggle paritas)
  cuaca/tint               └─→ tests/world.test.js (invarian + paritas markup legacy)
tools/build_atlas.py → build/atlas-v3/{atlas.png,atlas.json} → Vite publicDir → dist-v3/
```

- **`src/ts/world.ts`**: konstanta & rumus disalin EKSAK dari `src/v2.js` (`GRID/TW/TH/OX/OY`, `isRoad`, `tpos`, `hsh`, `SPRW`, `BIMG`, `cityLight`, `weatherOf/raining`, aturan dekorasi pohon/lampu, `z=i+j+.5/.2/.1`). `buildCityScene(state, city)` menghasilkan `CitySceneModel`: 64 petak + daftar sprite gabungan entitas/dekorasi **terurut z** (depth-sort i+j) + tint/hujan. `pickAt`/`tileFromPoint` menangani seleksi (semantik sama dengan `tileFromEvent` legacy). Modul ini TIDAK masuk `ts-bundle.js` legacy (dibundel terpisah oleh test/esbuild dan diimpor langsung Vite) → `dist/index.html` tak berubah.
- **`src/app/world/cityStage.ts`**: adapter Pixi — latar (langit gradien `FillGradient`, gundukan, tebing), 64 petak + marka dash 9/7 (`Graphics`), sprite dari atlas (`Sprite` jangkar bawah-tengah, flip `scale.x`, `zIndex=z×1000`), overlay tint/hujan, outline seleksi `#f08c00`.
- **`src/app/main.ts`**: boot app (scene Sukamaju dari fixture), HUD, panel seleksi, toggle Paritas Pixi↔SVG, hook uji `window.__W3` (padanan `window.__T`), fallback jujur tanpa WebGL.
- **Aturan fase ini**: jalur legacy (`dist/index.html`) TIDAK diganti; renderer Pixi hanya hidup di `dist-v3/` sampai paritas penuh (fase 5+). Konstanta pendukung (`RECIPE`, `A`, `V`, dll.) masih di `game.js`.

## Dunia hidup v3 (fase 3) — aktor terpisah di atas model dunia

```
src/ts/actors.ts (murni) ──┬─→ src/app/world/actorLayer.ts (sprite pool, depth-sort kaki i+j)
  graf jalan/lane/trotoar/  │    + ambience.ts (hujan animasi, awan, ayunan pohon)
  rute belok/pintu/antrean/ ├─→ src/app/main.ts (SATU jam animasi delta-time: model+ambience+HUD)
  langkah deterministik dt  └─→ tests/actors.test.js (20 cek murni, masuk npm test)
```

- **`src/ts/actors.ts`**: lane 4 arah offset legacy (2.82/3.18/3.82/4.18) + trotoar (2.64/3.36/3.64/4.36) di atas silang jalan `world.ts`; 8 rute (lurus + belok persimpangan dengan sudut diagonal), portal ±0,9 petak fade 8%. `stepActorSys(sys, dt, env)` murni-deterministik: RNG seeded (LCG `S.seed`) hanya dikonsumsi pada kejadian → langkah dt terpecah identik dt besar (test B3). Interaksi: car-follow per lane (gap ≥ 16 px), yield persimpangan (H menunggu V, semua menunggu belokan; kendaraan dalam kotak tak berhenti → bebas kebuntu), kurir berhenti `load` 3 dtk di titik kiriman.
- **Non-dekoratif**: `actorEnv()` menghitung permintaan dari `CURVE[T.type].cat][jam]` × jam buka; pelanggan (state `walk→queue→toenter→inside→leave`) antre spacing 0,3 petak di `slotPos()`, kapasitas dalam ¼ `T.cap`; `sys.ops` merekam `served/inside/queue/delivered` — dibaca panel seleksi & hook uji. Pintu `doorOf()` digeser 2 petak dari fasad baris depan supaya antrean terlihat; "masuk" = pelanggan melangkah ke belakang fasad lalu tak dirender.
- **Renderer**: `actorLayer.ts` pool sprite per id (spawn/despawn tanpa alokasi per frame, tekstur tukar payung tanpa buang sprite), `zIndex` kaki = i+j skala sama dengan bangunan (`z×1000`) → oklusi fasad benar (perbaikan atas legacy yang menggambar aktor selalu paling atas). `ambience.ts`: hujan animasi 130 px/dtk wrap 24 px (menggantikan placeholder statis), awan berarak + wrap, pohon berayun. `cityStage.ts` mengekspos `spriteLayer/trees/overlay/setTint` — tint redrawable untuk pencahayaan gradual saat jam berubah.
- **Jalur legacy tetap terpisah**: `actors.ts` tidak diimpor `ts-bundle.js`; aktor SVG legacy tetap dekoratif sampai paritas (KNOWN-ISSUES #9 sisa).

## Cangkang v3 (fase 4) — HUD/rail/minimap/panel di atas dunia hidup

```
src/ts/hud.ts (murni) ────────┬─→ src/app/shell/shell.ts (HUD atas, rail kiri, bar bawah,
  format id-ID, need/maxE,      │    ringkasan harian, popover notifikasi & pengaturan)
  RANKS/V/RES/A, tempAt,       ├─→ src/app/shell/panels.ts (panel kanan: 9 seksi rail +
  alertsOf, dailySummary       │    8 tab bangunan — konten dari state+katalog+aktor)
src/ts/missions.ts (murni) ────┤   src/app/shell/minimap.ts (SVG koordinat dunia: petak,
  MAIN/DAILY/ACH + worth()     │    titik milik pemain, persegi kamera; klik → fokus+seleksi)
src/app/clock.ts (murni) ──────┴─→ src/app/main.ts (perekat: SATU ticker — aktor × kecepatan,
  1 jam game/dtk @1x (legacy)      jam diskrit, tint/cuaca per jam, HUD 2 Hz)
```

- **HUD resmi palet v3**: avatar (sprite `bos` dari atlas), nama, Lv + bar XP, kas, energi, hari/jam, cuaca + suhu (`tempAt` rumus legacy), lonceng notifikasi (badge = `alertsOf` versi murni `alerts()` game.js, termasuk misi siap klaim dari `claimableOf`), gear pengaturan (audio/reset). Semua nilai asli dari save fixture — `rp(658.351.013)`, suhu 33°C→22°C saat hujan.
- **Rail kiri collapse** (dunia/bisnis/produksi/logistik/sdm/keuangan/riset/misi/event) → panel kanan kontekstual; **bar bawah** Bangun (katalog + harga `openCost`)/Kelola/Upgrade/Pindah (mode pindah/rotasi/jual nyata — fase 5)/Logistik/Laporan + jeda/1x/2x/4x + audio + fullscreen.
- **Jam dunia `src/app/clock.ts`**: kadens legacy (1 jam game per detik nyata @1x, diskrit per jam, rollover hari); tombol kecepatan mengalikan dt aktor DAN jam; jeda membekukan keduanya (hujan/awan tetap beranimasi — visual, seperti legacy). Sejak fase 5 subsistem 3, tiap ganti jam juga menjalankan ekonomi murni `src/ts/economy.ts` (kas/permintaan/stok/produksi berjalan NYATA; state.day/hour maju mengikuti jam dunia).
- **Minimap**: SVG dengan koordinat dunia yang sama (900×640) → persegi kamera = `viewport.getVisibleBounds()` langsung (event `moved`, bukan per frame); klik = animasi kamera + seleksi petak milik pemain.
- **Panel kontekstual**: konten dibangun ulang HANYA saat event (buka seksi/ganti tab/seleksi); angka hidup (`#selops`, `#live-deliv`) diperbarui 2 Hz. Sprite potong dari atlas via background-position (tanpa canvas).
- **Konstanta salinan** (`RANKS`, `V`, `RES`, `A`, `RECIPE` nama, `ROLESPR`, `MAIN/DAILY/ACH`) disalin EKSAK dari game.js dengan komentar sumber — pola fase 2/3 (legacy tetap otoritatif); unifikasi menyusul bersama migrasi subsistem (fase 5/7). Modul baru TIDAK masuk `ts-bundle.js` legacy (dijaga `tests/hud.test.js` E1).

## Konstruksi & aksi bangunan v3 (fase 5)

```
src/ts/build.ts  (murni) ────┬─→ src/app/buildMode.ts (mesin mode: enter/pick/hover/
  BUILDABLE, placeReason,      │   click/confirm/cancel — padanan vKota/kconfirm)
  canAfford, buildBiz          ├─→ src/app/world/buildLayer.ts (grid hanya-saat-mode,
  (salinan EKSAK kconfirm/     │   highlight hijau/merah, ghost alpha .6)
  addBiz/news legacy)          │   src/app/world/cityStage.placeEntity (sisip sprite
                              │   ter-sort + animasi konstruksi, TANPA rebuild)
src/ts/manage.ts (murni) ─────┴─→ src/app/main.ts bizAction() dispatcher → panels.ts
  upgradeBiz/upgradeAsset/       tombol [data-act] (upgrade/upasset/promo/pause/
  promoBiz/buyPorsi/togglePause/ recipe/target/autobuy/buyporsi) — re-render hanya
  setRecipe/shiftTarget/         saat event klik; sukses → persister.save() + HUD
  toggleAutoBuy/porsiPrice        segar; gagal → state tak tersentuh, pesan merah
  (salinan EKSAK upbiz 663,       (padanan toast legacy, KNOWN-ISSUES #32)
  upasset 695, promo 667, buyporsi 674, pause 677, recipe 666,
  target 672, autobuy 673, bs 61, porsiPrice 77)
  + paritas penuh: buyMenu      + tab Harga (panels.ts) = btab harga legacy
  (buymenu 665), setPrice        game.js 414: slider #pslider 70..150 step 5,
  (input #price 738/414),         #pv/#pd diperbaruh TANPA re-render saat
  setHours/resetHours (hopen/     digeser (padanan listener input 738), KPI
  hclose/hreset 736/676),         margin resto "stok" (quirk disalin) +
  assignStaff (massign 669)       baris item menu = btab menu 411;
                                + tab Operasi: select jadwal (change →
                                  setHours; re-render = renderModal legacy);
                                + tab Karyawan: baris massign Lepas/
                                  Tugaskan, nonaktif-jujur saat slot penuh
src/ts/move.ts (murni) ────────┐  src/app/moveMode.ts (mesin mode kota: chip
  moveReason/moveItem (v2.js    │  pindah/rotasi/jual, ghost bangunan TERPILIH,
  214: tileOk, GRATIS, tanpa    │  padanan klik kmode v2.js 212-217) → panels.ts
  konfirmasi seperti legacy);  │  seksi 'pindah' (kartu konfirmasi jual =
  rotateItem (215: flip bisnis │  confirmM sellbiz); aksi → geser/balik/buang
  DAN aset placeable + save);  │  sprite TANPA rebuild (cityStage.moveEntity/
  sellBiz (game.js 664: kas += │  flipEntity/removeEntity), dekorasi tujuan
  inv×.5 LANGSUNG tanpa inc(), │  dibuang & petak lama tumbuh lagi decorAt
  karyawan lepas, berita kind  │  (satu sumber buildCityScene); minimap
  '' 240; aset ditolak jujur   │  moveOwned/removeOwned; __W3.sceneCheck
  v2.js 216)                   │  membuktikan paritas model vs rebuild segar
src/app/persist.ts ── loadSave() (save pemain VER 3 bila ada — kini PARSAL
                      dinormalkan migrateSave dulu; else fixture demo)
                      makePersister() (tulis HANYA save pemain; fixture tak
                      pernah menimpa — migrasi save lama SELESAI fase 6:
                      src/ts/migrate.ts salinan EKSAK migrate() legacy,
                      cadangan byte-asli …:backup:migrate)
```

- **Rumus satu sumber**: semua biaya/energi/guard disalin EKSAK dari legacy ke modul murni (`build.ts`, `manage.ts`, `move.ts`) dengan komentar baris sumber; UI v3 tidak punya rumus sendiri. Gagal validasi = state tak tersentuh (dibuktikan banding JSON penuh di test).
- **Pembukuan jujur**: upgrade/upgrade aset/beli item menu = `capex` (investasi `inv` bertambah, `worth` ikut); promosi/beli porsi = `exp` kategori `Pemasaran`/`Bahan Baku` + slot `today.biz[id]` (padanan `bs()` legacy) — keduanya tidak pernah tertukar (test M10/M11). Jual bisnis = `cash += inv×.5` LANGSUNG tanpa menyentuh buku harian (persis sellbiz legacy); pindah/rotasi/penugasan/geser harga/jadwal = nol biaya (persis legacy: `massign`, `input #price`, `hopen/hclose` memang tanpa `pay/useE`).
- **Perilaku klik = legacy**: klik petak terisi saat memilih = tolakan petak tujuan (bukan pilih ulang — v2.js 214); klik bangunan yang sama = batal pilih; rotasi tanpa pesan (diam seperti legacy); jual = konfirmasi dulu, batal gratis; mode tetap aktif setelah aksi.
- Modul fase 5 TIDAK masuk `ts-bundle.js` legacy (dijaga `tests/build.test.js` + `tests/manage.test.js` + `tests/move.test.js` + `tests/economy.test.js` E1) → `dist/index.html` byte-identik.

## Ekonomi per jam v3 (fase 5, subsistem 3)

```
src/ts/economy.ts (murni) ──→ src/app/main.ts ticker: event clock 'hour'/'day'
  simHour (game.js 143):      → simHour(state) — jam yang baru selesai;
  shop demandHour→kas/stok/     state.day/hour MAJU mengikuti jam dunia
  rep; ternak/farm/pabrik       (lockstep dgn clock, keduanya +1/event);
  produksi; jual surplus        event 'day' → endDay di dalam simHour
  21:00; autoBumbu; logistics   (tutup buku) LALU persister.save — stempel
  (fleet kondisi≥20, hujan,     saved={d,h} = jam dunia SUNGGUHAN
  logCost, autobuy supplier);   (KNOWN-ISSUES #29 selesai)
  stamina; promosi mundur;
  energi +2; riset per jam;   hook uji __W3.debug: simHours(n) (rollover
  endDay (201): gaji, sewa &   menyimpan persis wiring), loadState (padanan
  ops, armada+mogok, bunga,    __T.set S legacy), setHour/setDay sinkron
  royalti, drift ekonomi+eh,   state DAN clock (state = sumber simulasi)
  rival, fx, randomEvent,
  berita musiman/cuaca, genCands — RNG = LCG seeded S.seed (deterministik)
```

- **Bukti salinan-EXAK, bukan klaim**: `tests/economy.test.js` menjalankan simHour legacy ASLI (jsdom, `dist/index.html`, hook `window.__T` — pola balance test) dan modul TS pada state masukan yang sama, membandingkan JSON kanonik SETIAP JAM — 48 jam fixture asli + 72 jam jalur-tambahan (promosi/autobuy/surplus/armada/routeOpt/riset/franchise/fx/Harbolnas) identik byte-per-byte; paritas browser≡node diuji lagi di `tests/world-browser.test.js` W51 (fixture+48 jam, hasil localStorage ≡ modul esbuild di node).
- **Angka berjalan** (bukan nilai save beku): kartu ringkasan (kepala `#sumnet` 2 Hz + isi per jam saat terbuka), seksi Keuangan (`#fin-cash/inc/exp/net`), tab Keuangan bangunan (`#bk-*`), laba harian per baris Bisnis (`[data-biznet]`), gudang Produksi/Logistik (`#prod-*`/`#log-*`) — semua node bertarget via `panel.updateLive`, tanpa rebuild DOM.
- **Semantik jeda diperluas**: jeda = aktor + jam + EKONOMI diam bersama (legacy `S.run` tetap tak dipakai jalur v3 — clock adalah metronom). `endDay` legacy memanggil `save()`; jalur v3 memindahkannya ke pemanggil (kebijakan persist fase 5: fixture demo tidak pernah menimpa save pemain) — modul tetap murni tanpa DOM.
- **Catatan jujur**: tab tersembunyi membekukan ekonomi v3 (jam berjalan di rAF — desain fase 4 anti-lompatan), sedangkan legacy `setTimeout` tetap berjalan di tab tersembunyi; rekonsiliasi waktu pergi menyusul bersama idle/offline report (KNOWN-ISSUES #34).

## Logistik nyata v3 (fase 5, subsistem 3 langkah 2)

```
src/ts/fleet.ts (murni) ──→ src/app/main.ts fleetAction() ──→ panel Logistik
  serviceVeh  = servis  game.js 683: c=(100−cond)×60e3 →   (src/app/shell/panels.ts)
  pay → exp 'Logistik' → cond=100 → today.serv++            [data-fleet] →
  (misi harian d5); tombol jujur nonaktif cond ≥ 99          servis/buyveh/routeopt
  buyVeh      = buyveh  game.js 684: pay(V.cost) → capex →  umpan balik hijau/merah
  fleet.push cond 100 (nid)                                  + HUD segar + save
  optimizeRoutes = route game.js 685: guard aktif → useE(10)
  → pay 2 jt → exp 'Logistik' → routeOpt 7 (logCost ×0,8)

src/ts/economy.ts simHour(state, ship?)  ──→ jurnal pengiriman NYATA per jam
  OBSERVASI MURNI (out-param opsional; state tak tersentuh —   (Shipment:
  dibuktikan economy.test.js E2j banding JSON 24 jam           logistik gudang→resto;
  dengan vs tanpa jurnal):                                    produksi pabrik 'ag'→gudang;
  · logistik gudang→restoran (amt porsi)                       ternak → gudang kg)
  · produksi pabrik 'ag' → gudang
  · panen ternak → gudang (kg)                              ↓
                                                          src/ts/actors.ts
  src/app/main.ts runSimHour() = SATU wiring untuk ticker    spawnDelivery(doorId, cargo)
  jam dunia DAN debug.simHours: simHour + jurnal →           — kurir dunia hidup kini
  spawnDelivery per kiriman (bila pintu ada di kota scene);  PER PENGIRIMAN NYATA,
  rollover hari → save (stempel jam dunia). shipLog ring 64  bukan target dekoratif
  → baris muatan rute panel Logistik (updateLive 2 Hz).      round-robin (timer
                                                              dekoratif dihapus);
  Panel Logistik = tampilan logistik hidup (spec §Economy     ops.delivered/cargo
  and logistics): baris armada + bar kondisi + pill            tercatat per target
  Perawatan<40/Rusak<20 + tombol Servis (label rps) + beli   saat bongkar muat
  per tipe V + KPI kapasitas armada (cond≥20)/terkirim/
  routeOpt + rute per resto (dfac, stok/target, rp(logCost)/porsi, muatan
  terakhir [data-ship], status [data-shipstat]) + tombol optimasi (jujur
  nonaktif saat berjalan) + KPI gudang + kiriman kurir (kini pengiriman nyata).
```

- **Kurir non-dekoratif penuh**: tanpa pengiriman nyata TIDAK ada kurir bongkar muat (armada fixture asli rusak semua → dunia jujur sepi kurir sampai pemain servis); motor kurir ambient tetap lalu-lalang di pool traffic. Kiriman kota lain tetap tercatat di sim tanpa visual (satu kota per scene — KNOWN-ISSUES #26).
- **Antrean kurir tertunda (ditambah fase 5.3(3), akar-masalah flake W61b — KNOWN-ISSUES #37)**: `spawnDelivery` yang tertolak (armada layar penuh MAX_VEH / portal lane ramai) tadinya kehilangan visual kiriman selamanya; kini lapisan aplikasi `main.ts` mengantrekkan kiriman tertunda (batas 48 buang-tertua, kosmetik murni — sim sudah mencatat pengirimannya) dan meng-drain antrean tiap frame ticker → semua kiriman nyata akhirnya mendapat kurir visual begitu ada slot; `loadState` membersihkannya bersama shipLog.
- **Bukti**: `tests/fleet.test.js` (14 cek node) — biaya eksak termasuk float pickup 5.376.581,87, exp-vs-capex terpisah, guard atomik tanpa mutasi, entri jurnal (logistik 95+85=180 @07:00, produksi, ternak), armada rusak → tanpa kiriman. Browser W57–W63: panel dari bar bawah, servis −6 jt, beli 12 jt capex, optimasi 2 jt+10 energi (rute Rp 239→191/porsi), ekonomi mengirim nyata (moved 79,35 kg ≡ 529 porsi ×0,15), kurir tiba per target, screenshot `build/world-v3-logistics.png`.

## Idle/offline v3 (fase 5, subsistem 3 langkah 3)

```text
src/ts/offline.ts (MURNI)                    src/app/offline.ts (UI modal)
OFF_MS 120000 · OFF_CAP 24    salinan EKSAK  "Selamat datang kembali"
offlinePending(lastTs, now)  v2.js 225-231  (teks offerOffline v2.js 229;
runOffline(state, h, ship?)   — guard kas   h ditangkap sesi = U.offH)
  h<1 → null TANPA mutasi                   → "Hasil saat offline"
  cash<0 dicek SEBELUM tiap jam             (KPI legacy jam/kas/hari +
  laporan = buku legacy:                     perluasan §Idle: pendapatan/
  total.inc/exp · cnt.cust ·                 pengeluaran/laba/pelanggan/
  slot buku harian (made/out/                produksi/pengiriman/tak-
  lost, rollover baca ekor hist) ·           terlayani/jam-stok-habis/event)
  jurnal Shipment · berita baru              klaim: lastTs reset SEBELUM
  (identitas objek news())                   sim → runOffline → SATU save
                                            → onSync (jam dunia/HUD/panel)
main.ts (wiring)
lastTs tiap ±1 dtk selama tab terlihat (padanan loop() game.js 742,
hanya memori persis legacy) → beku saat rAF berhenti (tab tersembunyi /
aplikasi tertutup) = waktu pergi murni
boot: offer HANYA origin 'local' (demo fixture tak pernah menawarkan)
visibilitychange: KEMBALI tanpa reload → tawarkan atas lastTs beku
  (KNOWN-ISSUES #34 — legacy setTimeout tetap berjalan di background,
   v3 rAF beku lalu direkonsiliasi, cap 24 jam)
anti-duplikat: klaim reset lastTs lalu save → boot berikutnya pending 0;
  menutup tanpa klaim mempertahankan lastTs → hak tetap (tiap reload)
```

- **Pembagian kerja**: `runOffline` murni tanpa save/modal (urusan pemanggil — pembagian kerja `economy.ts`); simulasi memakai `simHour` murni yang sama dengan ticker + jurnal pengiriman observasi fase 5.3(2) untuk kolom pengiriman laporan; kurir visual TIDAK di-spawn untuk pengiriman offline (masa sim yang sudah lewat — angka lewat laporan, keputusan didokumentasikan KNOWN-ISSUES #40).
- **Penyimpangan jujur dari legacy** (KNOWN-ISSUES #38): legacy `visibilitychange`→`save()` saat sembunyi (game.js 739); v3 tidak — save-rollover tiap ≤24 dtk saat bermain menjaga `lastTs` terpersist, dan Chromium men-fires `visibilitychange` hidden saat reload (save-on-unload merusak jalur uji seed-reload). Jarak waktu pergi saat kembali tetap eksak dari lastTs beku DI MEMORI.
- **Bukti**: `tests/offline.test.js` (16 cek node) — konstanta/tabel offlinePending, h<1 tanpa mutasi, guard kas di awal, jangkar 24 jam fixture (kas 658.351.012,92→668.490.054,73; produksi 775,71; 16 kiriman 141 kg), `runOffline` ≡ loop manual legacy byte-per-byte, earlyStop tengah 9/24 tanpa rollover, jurnal observasi murni, event identitas objek, determinisme, E1. Browser W64–W70: tawaran boot clamp 24 teks legacy, **paritas klaim browser≡node byte-per-byte**, anti-duplikat reload, menutup-tanpa-klaim mempertahankan hak, rekonsiliasi kembali-tanpa-reload (patch sisi browser + handler asli), nol error konsol.

## Aksi perusahaan v3 (fase 5 — sapu sisa alur panel)

```
src/ts/company.ts (murni) ──┬→ src/app/main.ts corpAction() dispatcher 9 aksi
  hireStaff    (hire    687) │   (sukses → persister.save + HUD segar;
  trainStaff   (train   688) │    gagal  → pesan merah, state tak tersentuh)
  levelStaff   (lvlstaff 689)│      │
  fireStaff    (fire    690) │      ↓ onCorpAction
  startResearch(dores  697)  │  src/app/shell/panels.ts seksi rail:
  rushResearch (rushres 698) │   SDM       = vSdm 456-469 (tim klik-able →
  claimMission (claim  701)  │              kartu detail Pelatihan/Naik level/
  takeLoan/repayLoan         │              Berhentikan + kandidat Rekrut +
    (loan/repay 691-692)     │              kartu konfirmasi confirmM 690)
  resCost/resLocked (494/495)│   Riset     = vRiset 496-504 (7 baris klik-able,
  maxStaff (64), loanLimit   │              baris aktif + Selesaikan permata,
    (vKeuangan 480)          │              kartu Biaya/Lama/Poin + tombol
  helper salinan terdokumen- │              label nonaktif legacy)
  tasi (pola bs() dua modul  │   Misi      = tombol Klaim vMisi 540 +
  murni): rand/ri/pickOf     │              pill Diklaim
  (LCG v2.js 3, game.js      │   Keuangan  = loanBlock vKeuangan ftab pinj
  11-12), news 240, addXp    │              480 (Pinjam 10/25/50 + Bayar +
  106, finishRes 200,        │              Lunasi, nonaktif jujur)
  exp 102, bs 61             │  state pelihat: selStaff/firePending/selRes
                             │  (padanan U.sdm/U.res legacy)
```

- **Pembukuan jujur warisan legacy**: rekrut/pesangon = exp kategori `Gaji` (BUKAN capex — beda dari upgrade/beli aset fase 5.1/5.2); pelatihan/naik level = exp `Pelatihan` ke slot bisnis karyawan bila ditugaskan (semantik `bizById(s.biz)`); riset = exp `Riset`; klaim misi + pinjaman/cicil = **kas LANGSUNG tanpa inc()/exp()** — buku harian tak tersentuh (persis `claim`/`loan`/`repay` legacy). Pesangon TANPA guard dana: kas boleh minus (persis `fire` legacy).
- **Determinisme**: pelatihan memakai 2× panggilan LCG (`pick` + `ri(2,4)`) atas `S.seed` — salinan eksak `rand()` v2.js 3; urutan guard energi-sebelum-dana = urutan `useE`/`pay` legacy; hasil teruji deterministik node + browser (W79a/W79f banding seed 688937876).
- **Guard jujur = padanan tombol nonaktif view legacy** (aksi legacy mengandalkan tombol/pill): `lvlstaff 'maks'` (Lv 10, game.js 467), `dores 'maks'/'aktif'`, `claim 'sudah'/'belum'` (pill Diklaim + tombol nonaktif vMisi 540), `loan 'plafon'`/`repay 'kosong'` (tombol vKeuangan 480), `rushres 'tidakada'` (aksi legacy melempar saat lab kosong). `hire 'penuh'` tetap teks toast legacy karena aksinya memang ada.
- **Yang TIDAK dipalsukan**: `gemshop`/`rename`/`newgame` (+`assetshop`/`sellfr`/pasar manual bumbu-daging/`reserve`) tidak punya tombol di cangkang v3 — dicatat jujur KNOWN-ISSUES #43, menyusul fase 6/7.
- Modul TIDAK masuk `ts-bundle.js` legacy (dijaga `tests/company.test.js` E1/E2) → `dist/index.html` byte-identik.
- **Bukti**: `tests/company.test.js` (35 cek node — banding JSON penuh saat gagal termasuk seed RNG, rantai penuh exp 26.705.000 kategori terpisah capex 0) + browser W77–W84 (label/kartu eksak, aksi NYATA dengan angka HUD/localStorage, **paritas browser≡node rantai SDM penuh W79f**, nol error konsol).

## Gerbang akun v3 (fase 6, subsistem 1)

```
boot main.ts ── api.restore() ── sesi StoredAuth? ── ya → langsung dunia
                                    │ tidak
                                    ▼
                 createGate (src/app/auth.ts) ── masuk/daftar/lupa/reset/verifikasi/tamu
                                    │ {mode:'user'}      │ {mode:'guest'} → prefs.guest=true
                                    ▼                    ▼
                          setAuth (backend.ts)      dunia + popover "Masuk / daftar akun"
                          localStorage 30d / sessionStorage 12h (ingat-saya)
```

- **Dua lapis**: gerbang `src/app/auth.ts` = UI murni (disuntik `api: Backend` + `storage` supaya bisa diuji node dengan mock server); klien `src/ts/backend.ts` = pemegang sesi satu-satunya (`setAuth`/`clearAuth`) — UI tidak pernah menulis sesi, sehingga "sukses" palsu mustahil dari lapisan tampilan.
- **Boot**: `restore()` dipanggil DULU (sesi → dunia tanpa gerbang); gerbang hanya tanpa sesi; pilihan tamu diingat prefs → boot berikutnya langsung dunia. **Overlay**: tamu membuka gerbang dari popover pengaturan di atas dunia hidup → dunia dijeda otomatis (satu kebijakan jeda) dan kondisi jeda sebelumnya dipulihkan saat ditutup.
- **Kejujuran offline**: `health()` gagal → banner + tombol tamu tetap hidup; galat jaringan dipisah teksnya; respons non-JSON → galat kontrak `invalid_response` (guard `raw()`); pesan validasi = teks eksak server (kontrak `docs/BACKEND.md` selalu bahasa Indonesia).
- Modul TIDAK masuk `ts-bundle.js` legacy (dijaga `tests/auth.test.js` F1) → `dist/index.html` byte-identik.
- **Bukti**: `tests/auth.test.js` 29 cek (mock server per kontrak + blok E2E server-nyata kondisional SKIP jujur tanpa `TEST_DATABASE_URL`) + browser W85–W93 (tamu, banner, galat kontrak tanpa sesi, prefs, overlay jeda/lanjut, nol error).
- **Menyusul (jujur)**: profil (ganti nama tampilan/ganti sandi UI — endpoint sudah ada di kontrak), leaderboard (endpoint belum ada), migrasi save < VER 3 — fase 6 lanjutan.

## Cloud save v3 (fase 6, subsistem 2)

```
identitas akun diketahui (restore ATAU gerbang)
        │
        ▼
cloud.afterLogin(user, mode)  ── SEBELUM loadSave ── getSave(slot)
        │                          │
        │ cloud KOSONG             │ cloud ADA
        ▼                          ▼
tawaran migrasi tamu          meta.v == cloud.version ? → synced (tanpa modal)
(putSave base 0; tamu          meta beda → modal banding "cloud lebih baru"
 TETAP disimpan)              lokal akun kosong → banding tamu-vs-cloud / muat langsung
        │
        ▼
loadSave(saveKey)  ← saveKey = key dasar (tamu) / juragan-indonesia-v3:<userId> (akun)

push manual/auto (rollover hari, throttle 30 dtk) → putSave(data, baseVersion=meta.v)
        │ 200 → meta.v = version, status synced
        │ 409 + current → modal banding: pakai lokal (putSave base=current.version)
        │                / pakai cloud (backupAccount dulu → muat) / tanpa aksi (conflict, auto berhenti)
        │ 409 current=null (slot terhapus) → kirim ulang base 0
        └ gagal jaringan / non-JSON → status offline/galat, meta TAK berubah (tidak pernah fake-sync)
```

- **Tiga lapis**: `src/app/cloud.ts` = mesin keputusan murni (disuntik `api: Backend` + helper key `persist.ts` supaya teruji node dengan mock server); `src/ts/backend.ts` = klien HTTP/satu-satunya pemegang sesi; `main.ts` = wiring (afterLogin sebelum loadSave; overlay flush live→disk dulu supaya migrasi membaca progres SUNGGUHAN; `tookOver` memindahkan key aktif).
- **Versi-atomik tanpa menyentuh save game**: meta versi cloud (`{v, at}` per userId) di key SENDIRI `juragan-indonesia-v3:cloudmeta`, BUKAN di dalam save VER 3 — jalur legacy tetap byte-identik; meta hilang → putSave berikutnya 409 → ditawarkan jujur (aman by design, tidak ada data yang hilang).
- **Never delete progress**: save lokal yang digantikan cloud disalin dulu ke `…:backup:<userId>`; save tamu TIDAK dihapus setelah migrasi; 409 selalu modal (pakai cloud/pakai lokal/tanpa aksi); kulit latar/Escape = tanpa aksi; konflik yang belum diputus MEMBLOKIR auto-push.
- **Kejujuran sinkron**: gagal jaringan → `offline`; respons non-JSON → galat kontrak (guard `raw()`); meta versi tidak berubah pada kegagalan → status `synced` mustahil palsu; demo fixture tidak pernah diunggah (guard `validSaveJson` VER 3).
- Modul TIDAK masuk `ts-bundle.js` legacy (dijaga `tests/cloud.test.js` X3) → `dist/index.html` byte-identik.
- **Bukti**: `tests/cloud.test.js` 39 cek (mock aturan PUT salinan `server/src/app.js`; jalur server-nyata = `tests/server` + blok G, SKIP jujur tanpa DB) + browser W94–W101 (mock API in-page atas progres tamu nyata: migrasi, push manual/otomatis, cloud-lebih-baru lintas reload, konflik 409→pilih browser, offline jujur).
- **Menyusul (jujur)**: migrasi save < VER 3 — fase 6 lanjutan. (Profil SELESAI — lihat seksi berikut; leaderboard SELESAI — lihat seksi "Leaderboard v3".)

## Profil & pengaturan akun v3 (fase 6, subsistem 3)

```
popover pengaturan (shell.ts)
   │ #g-corp (semua pemain)   #g-dname/#g-pass (akun saja; tamu disembunyikan)
   ▼
profile.open(kind) — src/app/profile.ts (modal .ov/.dlg, gaya formulir gerbang dipakai ulang)
   │
   ├─ 'corp'  → corpAction('rename') → renameCompany murni (game.js 707: trim + slice 28,
   │           guard kosong tanpa mutasi; TANPA biaya/energi/berita) → save fase-5
   │           → HUD #hudname + baris popover mengikuti state.name
   │
   ├─ 'dname' → guard klien (kosong / > 40, tanpa jaringan) → api.updateProfile(v)
   │           PATCH /api/me → 200: account = user respons server + popover segar
   │                      → galat: pesan eksak server / jaringan; sukses mustahil palsu
   │
   └─ 'pass'  → guard klien (lengkapi / ulangi sama / min 8, tanpa jaringan)
              → api.changePassword(cur, nw) POST /api/me/password
              → 401 bisnis invalid_credentials ("Password saat ini salah"):
                 diteruskan apa adanya — sesi TIDAK dibersihkan, modal tetap terbuka
              → 200 (server mencabut SEMUA sesi): flush live→disk (persister.save,
                 progres tak pernah hilang) → prefs guest=false (boot berikutnya
                 = GERBANG, bukan diam-diam tamu) → reload → login sandi baru
```

- **Tiga lapis**: `src/app/profile.ts` = UI modal murni-DOM (disuntik `state/api/account()/rename/onRenamed/onAccount/beforeGateReload/reload` — teruji node jsdom dengan mock); `src/ts/company.ts renameCompany` = mutasi murni salinan EKSAK legacy; `main.ts` = wiring (dispatcher `corpAction` + case `'rename'`; `onAccount` memperbarui identitas; Escape memprioritaskan modal profil, tanpa aksi).
- **401 bisnis ≠ 401 autentikasi** (`src/ts/backend.ts` `authed()`): hanya `unauthorized`/`token_invalid` (kontrak server/src/app.js 100-109) yang memicu refresh sesi; `invalid_credentials` dari ganti sandi (server/src/app.js 468) diteruskan apa adanya — tanpa perbaikan ini, salah ketik sandi lama membersihkan sesi pemain.
- Tamu: baris akun disembunyikan shell + guard `open()` no-op jujur; meter kekuatan sandi = `pwStrength` gerbang (klien petunjuk, server sumber kebenaran).
- Modul TIDAK masuk `ts-bundle.js` legacy (dijaga `tests/profile.test.js` P1; daftar E1 company diperluas `renameCompany`) → `dist/index.html` byte-identik.
- **Bukti**: `tests/profile.test.js` 22 cek (mock salinan aturan server 430-478 + `passwordProblem` 30-38: R corp, D dname, S sandi termasuk revokasi token + relogin, P arsitektur) + company C15a/b/c + browser W102–W105 (end-to-end: ganti sandi → reload gerbang → login ulang sandi baru → dunia boot akun + cloud synced versi nyata).

## Leaderboard v3 (fase 6, subsistem 4)

```
rail "Peringkat" (shell.ts — ikon piala salinan IC.leaderboard game.js 318)
   │ dibuka → panel.openSection('peringkat') + ensureLeaderboard()
   ▼
main.ts — lbFetch {status: idle|loading|ok|error, data, error}
   │  tamu: tanpa jaringan (snapshot guest=true) — tampilan lokal jujur
   │  akun: api.leaderboard() GET /api/leaderboard → panel di-render ulang
   │        saat hasil tiba (event; tombol "Muat ulang" → paksa ambil ulang)
   ▼
GET /api/leaderboard (server/src/app.js) — SERVER menghitung worth dari
saves slot 'main' (rumus salinan worth() legacy game.js 96-98):
   kas + biz(inv×.7) + assets(inv×.75) + fleet(harga×.7×cond/100)
   + persediaan(daging 25rb/bumbu 20rb/ag 3rb) − utang
   guard: save non-VER3 / cash bukan angka / tanpa nama → TIDAK diranking
   urut: worth menurun, seri → username naik; top 20 + `me` (dibawa walau
   di luar top, null bila belum unggah); hanya username+nama+level+worth
   ▼
src/ts/leaderboard.ts lbView() — padanan lbAll legacy (game.js 373):
   rivals lokal (NPC, pesaing simulasi) + entri server (mine dikecualikan,
   digabung dari `me`) + baris KAMU (nilai server bila terunggah, selain
   itu kekayaan lokal) → sort desc → peringkat = posisi baris (semantik
   legacy) → panels.ts sectionPeringkat: KPI + baris + catatan jujur
```

- **Tiga lapis**: `server/src/app.js` = penghitung nilai dari save unggahan klien (SEMENTARA, belum anti-curang — KNOWN-ISSUES #49); `src/ts/leaderboard.ts` = penggabungan murni (TIDAK masuk ts-bundle legacy — dijaga `tests/leaderboard.test.js` E1/E2); `src/app/shell/panels.ts sectionPeringkat` + `main.ts` wiring = UI (render event-driven, tanpa polling; re-render saat hasil tiba).
- **Kejujuran**: nilai pemain = hitungan server atas save yang diunggah, bukan klaim klien; tamu = tanpa jaringan + label "lokal" + ajakan masuk akun; gagal menyegarkan = pesan merah + data terakhir tetap tampil (dilabel); akun tanpa save terunggah = baris Kamu lokal + saran "Simpan ke cloud"; NPC diberi pill terpisah (lokal, aturan legacy).
- **Bukti tiga lapis**: `server/test/leaderboard.test.js` 5 cek melawan PostgreSQL 16 SUNGGUHAN (docker lokal) + `tests/leaderboard.test.js` 16 cek node (mock salinan aturan EKSAK server; paritas rumus dibuktikan ≡ `worth()` missions.ts atas fixture asli) + browser W106–W108 (mock in-page: akun → nilai server + NPC + rank gabungan eksak; galat jujur; tamu tanpa jaringan).
- **Prestasi** (tab 'pr' legacy vLeader) tidak diduplikasi — sudah tercakup seksi Misi (grup Pencapaian).

## Migrasi save lama v3 (fase 6 penutup, `df04ca5`)

Audit jujur dulu: `git log -S 'const VER'` — **tidak ada format save < VER 3 di sejarah repo** (game lahir `const VER=3` + key sama di commit pertama `c458b31`), jadi kelas "save lama" NYATA = save **VER 3 PARSAL** (field ternormalisasi absen, kontrak `SaveStateOnDisk` types.ts) — gap nyata jalur v3 yang memuatnya apa adanya lalu rusak (LCG NaN, entitas tanpa petak).

```
localStorage key aktif ── readRawSave/validSaveJson (v===3 + biz array)
   ▼
src/ts/migrate.ts migrateSave(parsed) — TIDAK masuk ts-bundle legacy:
   salinan EKSAK migrate() legacy (game.js 746 + ensureTiles v2.js 55)
   set||{} · mute→true · vol{amb:.4,mus:.3,sfx:.6} · seed/wseed
   (rng suntikan, default Math.random) · tut{step:1} · speed![1,2,4]→1
   · tipe armada tak dikenal→pickup · petak bebas utk item tanpa petak
   → MigrateReport jujur (field yang dinormalkan; kosong = no-op)
   ▼
src/app/persist.ts loadSave — SEBELUM dunia boot (padanan start()
   legacy load→migrate):
   · berubah? → salinan ASLI byte-persis ke …:backup:migrate DULU
     (never delete progress; terpisah dari …:backup:<userId> cloud)
   · key aktif TAK ditulis saat load — save alami pertama (rollover/
     aksi) yang menulis bentuk ternormalisasi
   · versi asing v≠3/rusak → DITOLAK jujur, tak pernah ditimpa
     (paritas start() legacy → newGame; v3 → fixture demo)
   · parsal ekstrem (no fleet) yang MEMATIKAN boot legacy → modul
     melempar sama (paritas), persist menangkap → fixture demo
     TANPA menimpa save itu (deviasi terdokumentasi, > halaman mati)
   ▼
main.ts — LoadedSave.migrated + hook uji __W3.migrate()
```

- **Tiga lapis**: `src/ts/migrate.ts` = normalisasi murni (kebenaran = salinan EKSAK legacy, TIDAK masuk ts-bundle — dijaga `tests/migrate.test.js` E1/E2); `src/app/persist.ts` = kebijakan load/cadangan/penolakan; `main.ts` = hook + pelaporan. Save fixture demo tidak pernah diuji migrasi (hanya save pemain).
- **Bukti**: paritas BYTE melawan `migrate()` legacy ASLI via jsdom (`Math.random` di-mock, urutan panggilan rng identik seed→wseed) + no-op atas save penuh (≡ tiap boot legacy) + integrasi P1–P6 + browser W110a–W110c (boot parsal dinormalkan & dunia dari save pemain; rollover menulis bentuk ternormalisasi dengan cadangan tetap byte-asli; v:2 ditolak jujur nol tulisan).

## Tutorial v3 (fase 7, subsistem 1)

```
src/ts/tutorial.ts (murni) ──→ src/app/shell/shell.ts paintTutorial — KARTU
  TUT: 6 langkah legacy          mengambang atas-tengah (.tutcard):
  BYTE-IDENTIK v2.js 30         ikon buku + label "Tutorial (x/y)" +
  (dibuktikan K1 membaca +      judul + bar step/total + tombol Lewati;
  menge-eval literal dari        pointer-events NONE → klik dunia TEMBUS
  sumber legacy itu sendiri)     (dunia tetap interaktif); dilukis ulang
  + 3 langkah perluasan spec     HANYA saat label berubah (event-driven
  DI EKOR (camera/upe/auto —     kadens updateHud 2 Hz, bukan per frame)
  tut.step save lama 0..6        + HOST TOAST #toasts (padanan toast()
  tetap bermakna)               v2.js 22: chip + judul jenis + pesan +
  tutEvent = tut() v2.js 31:     ✕, maks 3 tumpuk, auto-hilang 4,2 dtk;
  guard berurutan → no-op        sfx kini dipanggil di ujung toast()
  total; step++ · gems+20 ·      persis legacy — fase 7 subsistem 2,
                                 lihat "Mesin audio v3" di bawah)
  berita penutup news() murni   + baris "Ulangi tutorial" popover
  tutSkip (game.js 717) ·       pengaturan → onTutReset → tutReset
  tutReset (game.js 718)          │
                          main.ts — panggilan kontekstual PER TEMPAT
                          legacy (semua lapisan aplikasi, PRE/POST
                          persis): placed() = kconfirm 716 (news →
                          build → expand bila pertama di kota →
                          save); bizAction PRE target/buyporsi →
                          'stock', massign → 'worker', slider →
                          'price' (quirk: kemajuan walau bayar gagal,
                          disalin apa adanya) + POST upe/auto;
                          corpAction POST hire → 'worker' (687);
                          klaim offline = save → tut('afk') EKSAK
                          v2.js 231 + save kemajuan (#42);
                          'camera' = MovedEvent drag/wheel/pinch
                          SAJA (programatik tidak memajukan)
```

- **Rumus satu sumber**: seluruh semantik kemajuan/guard/hadiah/teks = salinan EKSAK legacy (`src/ts/tutorial.ts` dengan komentar baris sumber); UI v3 tidak punya aturan sendiri — gagal guard = state tak tersentuh (dibuktikan banding JSON penuh `tests/tutorial.test.js` K2). Modul TIDAK masuk `ts-bundle.js` legacy (dijaga E1/E2) → `dist/index.html` byte-identik.
- **Save compatibility dijaga lewat urutan**: langkah perluasan spec (kamera/upgrade/otomatisasi — topik yang tidak ada di 6 langkah legacy) DITAMBAK DI EKOR, bukan disisipkan, sehingga nilai `tut.step` 0..6 pada save lama tetap bermakna sama persis; hadiah seragam +20 permata/langkah (aturan legacy). Pemain yang menamatkan 6 langkah era legacy melihat 3 langkah baru — tutorial memang replayable; langkah baru belum pernah bisa diklaim siapa pun sebelum fase ini.
- **Skippable-replayable**: `Lewati` pada kartu = `tutskip` (kartu hilang, kemajuan TIDAK direset — persis legacy); `Ulangi tutorial` di popover pengaturan = `tutreset` (`S.tut={step:0}`, skip ikut hilang). Escape tetap milik modal — menutup kartu bukan jalur Escape.
- **Bukti**: `tests/tutorial.test.js` 15 cek (paritas byte melawan sumber asli + guard no-op + kemajuan eksak + berita penutup + skip/reset + model kartu + penjaga arsitektur) + browser W112a–W112i dua run berturut-turut (aksi NYATA di setiap langkah: bangun, slider harga, drag kamera, upgrade, beli otomatis, klaim offline — bukan panggilan hook sintetis).
- **Penyimpangan terdokumentasi** (KNOWN-ISSUES #45): posisi kartu atas-mengambang vs strip bar bawah legacy (dunia tetap interaktif); v3 men-save kemajuan segera (kelas #42); 'camera' input-saja by design; `skipDay` legacy (`tut('afk')`, game.js 644) tanpa padanan v3 sejak fase 4.

## Mesin audio v3 (fase 7, subsistem 2)

```
src/ts/audio.ts (murni, createAudio) ──→ main.ts wiring:
  AU {ctx,g:{amb,mus,sfx},amb,next}     · pointerdown dokumen (game.js 739):
  auInit  = v2.js 36 (AudioContext +      if(!state.set.mute) audio.init()
    3 gain→destination + noise 2 dtk      + audio.resume() — tambahan
    integrator bocor ×3 → lowpass 500      jujur v3 (#46): handle ctx
    → loop selamanya + interval musik      tertahan 'suspended'
    250 ms; ctor tak ada → diam;         · onAudioToggle = A_ACT.mute 719:
    kegagalan → ctx=null fail-soft         toggle set.mute → bila membunyi-
  auApply = v2.js 40 (.18/.12/.25 ×       kan auInit → auApply (+save,
    vol × (mute?0:1), fallback default)    kelas #42)
  tone    = v2.js 42 (osc + amplop)      · onVolume = input data-vol 738:
  auMusic = v2.js 43 (loop 16 langkah      vol[k]=raw/100 → auInit →
    .33 dtk, melodi segitiga + bass 98,    auApply (+save) — slider
    look-ahead .6, catch-up now+.1,        popover = vSet 571 label EKSAK,
    guard ctx/mute/mus=0/hidden)           tersinkron dari state tiap
  sfx     = v2.js 44 (ok 880+1320 sine ·   popover dibuka
    err 220 square · coin 1568+2093      · sfx per tempat legacy:
    square · default UI 660 sine)           toast() v2.js 27 → ok/err
  + resume() saat ctx 'suspended'          (dep onSfx shell — SATU
  + calls() diagnostik uji (#46)            kebijakan semua toast);
                                           kconfirm 716 → coin (urutan
                                           news→coin→tut→save); klik
                                           aksi 729 → tap (CAPTURE
                                           listener atas button/.prow.
                                           click/.row.click — bunyi
                                           SEBELUM aksi; disabled hening)
```

- **Satu sumber, nol file eksternal**: seluruh mesin = salinan EKSAK blok audio legacy `src/v2.js` 34–44 dengan komentar baris sumber — ambient kota (buffer noise 2 detik hasil integrator bocor, amplitudo ×3, lowpass 500, loop), musik loop 16-langkah, dan SFX ok/err/coin/UI disintesis langsung WebAudio; **tanpa aset/berkas musik** (lisensi-aman, spec §Audio). Paritas dibuktikan `tests/audio.test.js`: blok sumber legacy ASLI dibaca dari `src/v2.js` lalu di-eval di VM atas mock AudioContext perekam + RNG ber-urutan sama → **trace operasi node identik byte-per-byte dua-duanya** (termasuk isi buffer noise).
- **Sumber kebenaran mute/vol = SAVE**: tombol audio bar bawah + baris popover mengelola `state.set.mute` (salinan `A_ACT.mute` 719), slider mengelola `state.set.vol` (listener `input data-vol` 738) — field yang sejak fase 6 selalu ternormalisasi `migrate()`. Stopgap `prefs.muted` fase 4 ditinggalkan jujur (key lama dibiarkan di localStorage, tidak dipakai — KNOWN-ISSUES #25 selesai). Legacy tidak mem-persist di aksi ini (menunggu save alami); v3 men-save segera — kelas penyimpangan #42, urutan mutasi identik.
- **Respect autoplay**: ctx dibuat DI DALAM handler gesture (`pointerdown` — padanan implisit legacy game.js 739) sehingga kebijakan autoplay browser terpenuhi; tambahan jujur `resume()` bila ctx tertahan `'suspended'` (legacy tidak pernah menangani tertahan-ulang). Mesin tidak pernah dibuat sebelum gesture pertama saat pemain bermute (W113a) — dan kegagalan total (ctor lempar/absen) = fail-soft `ctx=null`, dunia tetap hidup (A5).
- **Fail-soft by design**: audio adalah lapisan penyumbang, bukan prasyarat — `auInit/auApply/sfx/auMusic` no-op total tanpa ctx; ctor dicari per panggilan sehingga lingkungan yang kemudian menyediakan WebAudio tetap bisa hidup di gesture berikutnya.
- **Bukti**: `tests/audio.test.js` 20 cek (A0a–A6 + E1/E2: paritas trace/isi noise/matriks apply/jangkar frekuensi-jenis/guard/fail-soft/resume) + browser W113a–W113f dua run berturut-turut atas WebAudio chromium headless ASLI (gain node nyata float32; autoplay sejak boot; sfx tap/ok/coin di tempatnya). Modul TIDAK masuk `ts-bundle.js` legacy (dijaga E1) → `dist/index.html` byte-identik.
- **Penyimpangan terdokumentasi** (KNOWN-ISSUES #46): `resume()` + `calls()` tambahan; save-on-toggle/slider (kelas #42); cakupan tap = padanan kontrol cangkang v3 (legacy delegasi `[data-a]`); aksi `music` legacy (720) yatim tanpa tombol → jujur tidak dipot.

## Simulasi progression v3 (fase 7, subsistem 3) — harness QA, bukan lapisan aplikasi

```
tests/progression.test.js (node, 39 cek, masuk rantai npm test):
  newGameState() ≡ newGame(false) legacy ── dibuktikan PR0 (jsdom,
    Math.random=0.5 → seed 1073741823/wseed 5000; mkStaff/genCands/
    ensureTiles/freeTile modul murni, urutan RNG LCG sama)
  4 strategi × horizon 1/7/30/90/180/365 (seed 12345, deterministik):
    pasif ────── tanpa aksi (baseline idle)
    ekspansi ─── buildBiz tiap 5 hari (padanan balance test)
    utang ────── takeLoan 60 jt + resto tiap 3 hari (padanan)
    juragan ──── tutorial 9 langkah hari 1-6 (tutEvent per tempat
                 wiring) + klaim misi tiap MALAM (buku terisi —
                 pemain nyata tidak klaim pagi) + riset/SDM/promosi/
                 upgrade/menu/armada + ekspansi toko-ternak-pabrik
                 → seluruh modul murni fase 4-7 dilatih setahun penuh
  invariant per run: selisih kas per jam 0 · stok ≥ 0 · identitas
    kas & permata eksak · XP terikat need(lv) · tanpa NaN
  hasil aktual → docs/BALANCING.md (tabel, kurva, misi, temuan)
```

- **Posisi arsitektural**: simulasi berjalan 100% di ATAS modul murni yang sudah ada (economy/company/manage/build/fleet/tutorial/missions/offline) — tidak menambah lapisan aplikasi; nilainya adalah bukti end-to-end bahwa modul-modul itu menghasilkan progression yang bermakna (XP → level → permata → kapasitas → pendapatan) dan kurva permintaan tahunan/per-jam hidup di rumus asli (Lebaran ×1,6 / Harbolnas ×1,5 / CURVE ×3,667 EKSAK di `demandHour`).
- **Temuan yang mengarahkan arsitektur berikutnya**: m9 'Jual franchise pertama' mustahil di v3 (aksi `sellfr` yatim #43) padahal riset Franchise 3/3 tercapai — sapuan #43 adalah prasyarat loop royalti; toko beroperasi di batas kapasitas → musim terasa di antrean (lost) bukan omzet puncak (keputusan desain pemilik, didokumentasikan `docs/BALANCING.md`, tidak diubah diam-diam).

## Toko permata, aset, franchise, pasar & game baru v3 (fase 7 penutup — sapu #43)

```
MODUL MURNI (baru, di luar ts-bundle legacy — penjaga E1 company/market/newgame):
  company.ts +6:  refillEnergy (705) · gemsToCash (706, cash+=10 jt
                   LANGSUNG tanpa inc — kelas claim/loan) · buyAsset
                   (694: guard A.one+hasM 66 → dana; pay+capex atomik;
                   bentuk aset persis legacy; TANPA petak) ·
                   sellFranchise (703: fr.push base 8e6×beli/3 + inc
                   50 jt KE BUKU + berita good → misi m9 terbuka) ·
                   hasAsset (66) · franchiseSlots (547: 5/level)
  market.ts BARU:  buyBumbuManual (678 → memanggil buyBumbu economy
                   YANG SAMA — bukan salinan kedua) · buyDaging (680)
                   · sellDaging (679: inc ke slot ternak, tolakan
                   'Stok daging kosong' EKSAK) · shiftReserve (681
                   clamp 0..5000) · toggleSetting (682: hanya
                   toast/autoBumbu/sellSurplus — 'toast' jujur tanpa
                   tombol v3, kelas #32/#36)
  newgame.ts BARU: newGameSave = newGame 113-140 (fresh + mid
                   7×24 jam simHour QUIET + keep/reset; paritas BYTE
                   vs legacy dibuktikan jsdom N0/N1)

LAPISAN APLIKASI (wiring per tempat legacy; save-on-success #42):
  gemshop.ts ──── modal dari chip ENERGI HUD (chipc 369) → corpAction
  newgame.ts ──── skenario vSet 569 EKSAK → confirmM 709 EKSAK →
                  executeNewgame (main.ts): cadangan byte-asli
                  …:backup:newgame → tulis → reload
  shell.ts ────── chip energi klik-able + baris "Simpan sekarang"
                  (stempel vSet 568) + "Game baru"
  panels.ts ───── bisnis: blok aset (assetshop 693) · produksi:
                  blok pasar (435-439) + tombol mesin kartu unit
                  (429-430, stopPropagation) · keuangan: blok
                  franchise (vFranchise 545-549: TERKUNCI 3 syarat
                  → TERBUKA KPI + baris "Jual lisensi")
  main.ts ─────── corpAction +9 aksi · placeAssetWorld (aset
                  properti tampil tanpa rebuild — freeTile lebih
                  dini, fungsi legacy sama dijalankan lebih awal) ·
                  onSavenow (708) · Escape = tutup tanpa aksi
```

- **Kejujuran arsitektural yang terdokumentasi di header modul**: (a) `buyAsset` TIDAK menugaskan petak (persis legacy — petak baru diisi `ensureTiles()` MIGRATE saat boot berikutnya); lapisan aplikasi v3 menjalankan `freeTile` saat pembelian supaya dunia menampilkannya TANPA reload — fungsi legacy yang sama, hanya lebih dini; (b) `newgame` v3 selalu mencadangkan save lama byte-asli ke `…:backup:newgame` sebelum menimpa (legacy menimpa langsung — never delete progress); (c) `gem2cash`/`sellfr` dua KEBIJAKAN buku yang berbeda dan keduanya persis legacy: gem2cash LANGSUNG tanpa inc (buku steril), sellfr LEWAT inc (masuk buku — sampai membuka misi harian m5/d4 di W114o); (d) pengalih `toast` diizinkan modul (paritas state) tanpa tombol v3 — tidak ada tombol tanpa efek.
- **Penutup rantai**: aksi ini adalah yang diramalkan sim progression (`docs/BALANCING.md`) sebagai pembuka m9 + loop royalti; bukti end-to-end-nya di browser W114n/o/p (jual → siap-diklaim → klaim tersimpan). Setelah sapuan ini TIDAK ada lagi aksi legacy tanpa tombol di cangkang v3 (#43 habis) — jalur permainan penuh dari game baru sampai franchise hidup di satu shell.

## Profil & kualitas adaptif v3 (fase 8, subsistem 1)

```
MODUL MURNI src/ts/quality.ts (TIDAK masuk ts-bundle legacy —
dijaga tests/quality.test.js E1; tanpa DOM/Pixi/timer nyata):
  createQualityMonitor() ── ring 64 frame (feed ms/frame) →
    avg → qTargetOf: >66 ms → 0 · >40 ms → 1 · sehat → 2
    histeresis: turun setelah 3000 ms bertahan (boleh lompat ke
    target) · naik SATU level per 6000 ms sehat · jepit 250 ms
  Q_DENSITY [0.3, 0.6, 1] ── level → skala densitas AMBIENT
  (konstanta terpublikasi = anggaran waktu-frame, bukan angka
   karangan; kalibrasi perangkat nyata jujur belum ada — lihat
   docs/PERFORMANCE-REPORT.md "Yang TIDAK diukur")

KNOB AMBIENT src/ts/actors.ts ActorSys.q (opsional):
  q=1/undefined ── rumus spawn ASLI apa adanya (identik byte —
                   penjaga A1: q eksplisit ≡ tanpa q, JSON kanonik)
  q<1 ─────────── interval spawn kendaraan/pejalan ambient ÷ q
                   (hanya traffic+resident; pelanggan/kurir =
                   representasi sim — spawnDelivery TANPA q sama
                   sekali, diuji A4/A5)

LAPISAN APLIKASI main.ts (wiring dalam SATU ticker):
  quality.feed(t.deltaMS) → level → applyQuality → world.q
  otomasi (navigator.webdriver, Playwright): MENGUKUR + melapor
    lewat __W3.perf() TANPA menerapkan otomatis — suite browser
    tetap deterministik; pemain nyata mendapat adaptasi
  __W3.perf() ── level terukur · level diterapkan · faktor ·
    avg ms · fps ticker · resolusi · flag webdriver · ring
    sampel (pemakaian: harness tools/profile.mjs + W115)
  __W3.debug.setQuality(0..2|null) ── paksaan eksplisit jalur
    penerapan (berlaku juga di bawah otomasi — teruji W115b)
  __W3.debug.setResolution(r) ── tuas resolution scaling
    (renderer.resize; backing px = CSS × r, autoDensity menjaga
    ukuran layar — data A/B di PERFORMANCE-REPORT.md: 4× piksel
    → fps dinding 8,7→1,5 di headless)

HARNESS QA tools/profile.mjs (npm run profile, DI LUAR rantai
npm test — butuh dist-v3 + chromium): 9 breakpoint spec ×
boot segar progres nyata Hari 62 + puncak 4x + A/B resolusi;
keluaran tabel + build/perf-report.json; angka headless =
baseline regresi, bukan klaim perangkat (KNOWN-ISSUES #28).
```

- **Kejujuran arsitektural yang terdokumentasi di header modul**: (a) monitor = keputusan murni dari urutan feed (deterministik, diuji Q5 dua run identik) — tidak ada `Date.now`/timer nyata di modul; (b) ambang 40/66 ms = anggaran 25/15 fps yang dipublikasikan sebagai konstanta, bukan hasil kalibrasi perangkat (perangkat nyata tidak terjangkau lingkungan ini — tidak dipalsukan); (c) guard otomasi webdriver = kebijakan pengujian yang terbuka (menjaga determinisme suite 200+ cek browser), bukan mekanisme tersembunyi — pemain nyata tetap mendapat adaptasi otomatis; (d) `setResolution` sengaja hanya tuas debug/harness: penurunan resolusi OTOMATIS menunggu data perangkat nyata supaya tidak arbitrer (pelajaran "no arbitrary balancing" diterapkan ke kualitas juga).
- **Keputusan rantai uji (formalisasi fase 8)**: `npm test` TETAP node-deterministik (tanpa dependensi browser/build dist-v3); gerbang milestone yang diformalkan = rantai hijau **+ `test:world:browser` dua run berturut-turut** (disiplin sejak fase 4, kini tercatat di header suite + laporan ini) **+ `npm run profile` untuk angka performa**; suite browser tidak dimasukkan ke rantai karena butuh dist-v3 terbangun + chromium — memasukkannya membuat rantai gagal di fresh clone, padahal rantai node adalah gerbang deterministik utama.

## Input kamera & mobile v3 (fase 8, subsistem 2)

```
MODUL MURNI src/ts/camerainput.ts (TIDAK masuk ts-bundle legacy
— dijaga tests/camerainput.test.js E1; tanpa DOM/Pixi):
  KEY_PAN_SPEED 420 px dunia/dtk · DBL_MS 350 · DBL_DIST 26 px
  KEY_OF ── ev.key → {w,a,s,d,up,left,down,right} (panah ≡ WASD)
  keyVec/ketukPanStep(dt) ── tombol → vektor → langkah per frame
    (tombol berlawanan saling meniadakan; dt=0 diam; clamp bukan
    urusan modul — plugin pixi-viewport yang menjaga batas dunia)
  dblTapHit(mark, now, x, y, win=DBL_MS) ── klik ke-2 dalam jendela+radius →
    ganda (tanda SELALU diganti: klik ke-3 berpasangan dari ke-2,
    seperti dblclick browser; seragam mouse & sentuh; win opsional =
    tuas uji setDblMs — produksi 350 ms, lihat #48i)

LAPISAN APLIKASI src/app/world/camera.ts (plugin pixi-viewport):
  drag() (fase 2) + wheel() (fase 2) + pinch() + decelerate()
  keydown/keyup ── hanya MENANDAI Set 'held' (guard: fokus di
    INPUT/TEXTAREA/SELECT/contentEditable diabaikan — mengetik di
    gerbang/profil tidak menggeser dunia; TOMBOL sengaja tidak
    dikecualikan supaya WASD tetap hidup pasca klik tombol;
    blur jendela mengosongkan tanda — tombol tak nyangkut)
  viewport.on('clicked') ── SATU handler: seleksi biasa (klik-1)
    LALU dblTapHit → onTileDouble (klik-2 → fokus animate)
  stepKeys(dt) ── dipanggil SATU ticker main.ts: langkah konstan
    ×dt; true bila bergerak → minimap segar + tutorial 'camera'

LAPISAN APLIKASI src/app/sheet.ts (bottom sheet mobile):
  #sheetgr (gagak) + SATU SUMBER keadaan: MutationObserver atas
    atribut hidden #ctx → kelas .open #rcol (semua jalur menutup
    panel — tombol ✕ / rail Dunia / klik luar / Escape — ikut
    otomatis; kelas hanya mengikuti, tidak pernah memutuskan)
  ketuk gagak = tutup · seret gagak >64 px (DISMISS_PX) = tutup
    (pointer capture; seret kecil <64 px = kembali via transisi
    CSS; klik pasca-seret besar dibungkam supaya tidak dobel)
  onHide() = keputusan pemanggil: panel.clear + rail 'dunia'

CSS RESPONSIVE src/app/index.html (mobile = breakpoint, bukan
  aplikasi kedua — tampilan #ctx sama di semua ukuran):
  #stage touch-action:none ── seret/pinch kanvas = kamera, bukan
    scroll/zoom halaman (spec "no accidental scroll")
  @media ≤720px ── #rcol jadi lembaran bawah ber-anchor atas bar
    bawah (max 72vh, #ctx flex gulir di dalam); peek = gagak +
    ringkasan (minimap disembunyikan) ↔ .open = panel + minimap;
    #rcol digeser kanan dari rail 58px supaya 10 seksi tetap
    terjangkau; bar bawah tombol ≥42px; safe-area env() + meta
    viewport-fit=cover; HUD membungkus dua baris
  @media ≤560px TINGGI ── lanskap/jendela pendek: kolom kanan jadi
    KOLOM GULIR (minimap & panel tidak saling menggusur)
  @media pointer:coarse ── tablet sentuh berlayar lebar: target
    bar bawah ≥42px TANPA tergantung lebar media

UJI: node tests/camerainput.test.js (K/D/E 11 cek) + browser
  W116–W117 (desktop: plugin terpasang, guard formulir, WASD/
  panah NYATA, klik-ganda petak/luar-grid/bangunan, inersia
  lepas-seret, pinch dua PointerEvent sentuh sintetis — jujur
  BUKAN perangkat nyata) + W118–W120 (halaman mobile terpisah
  390×844 isMobile+hasTouch: peek/terbuka/ketuk/seret-tutup/
  ketuk-ganda/target ≥40px/tanpa overflow + lanskap 844×390 +
  tablet 768×1024 + ponsel 360×800 & 430×932).
```

- **Keputusan yang terdokumentasi**: (a) kamera WASD/panah bergerak di **SATU ticker** bersama aktor/jam/ekonomi (spec §Architecture "one animation clock") — keydown hanya menandai, bukan menggerakkan; (b) deteksi klik-ganda dipilik di modul murni (jendela+radius terpublikasi sebagai konstanta UI, bukan warisan legacy — legacy tidak punya klik-ganda) supaya deterministik diuji node dan **seragam untuk mouse & sentuh** lewat event `clicked` pixi-viewport (dblclick native tidak jalan untuk sentuh); (c) klik pertama tetap seleksi biasa — fokus ganda tidak mengubah semantik klik tunggal; mode kota (bangun/pindah) mengonsumsi klik → fokus ganda jujur dinonaktifkan di mode; (d) inersia/pinch/ clamp batas dunia = **plugin resmi pixi-viewport** (`decelerate`/`pinch`/`clamp`/`clampZoom`), bukan implementasi sendiri — yang diuji wiring + perilakunya, bukan matanya; (e) bottom sheet = **pemetaan ulang kolom kanan yang sama** (satu sumber keadaan via MutationObserver) — tidak ada tampilan panel kedua yang bisa terpisah perilakunya; (f) target sentuh ≥40px dipatok di media (≤720px + pointer:coarse) — tablet sentuh berlayar lebar ikut tanpa mengubah layout mengambang desktop; (g) **kejujuran kadens headless terukur** — event loop tersendat 400–1000 ms per macro-task (dblclick nyata → dua `clicked` berjarak 508–795 ms) membuat pasangan input < 350 ms tak deterministik di lingkungan uji, dan jendela internal 100 ms plugin decelerate (hardcoded pixi-viewport) tak terjangkau dari seret nyata headless; karena itu wiring klik-ganda diuji dengan klik NYATA + tuas uji `__W3.debug.setDblMs` (argumen `win` opsional `dblTapHit`, default produksi 350 ms diuji node K1/D2/D6) dan luncur inersia via seret sintetis batch-sinkron — pelengkap alami keputusan ukur-saja webdriver fase 8 subsistem 1 (#47a).

## PWA & persistensi IndexedDB v3 (fase 8, subsistem 3)

```
PRODUKSI (http(s) + import.meta.env.PROD):
main.ts registerServiceWorker ── sw.js VANILLA (tanpa build step,
  source ter-commit src/app/pwa/) ── gagal = console.info, PWA
  TIDAK PERNAH mematikan boot
  ├─ install: precache app shell (./ + index.html + atlas.json/png
  │   + manifest — Promise.allSettled: satu gagal tidak membatalkan)
  ├─ navigasi: NETWORK-FIRST (online selalu versi terbaru; cache
  │   = penyelamat offline saja)
  ├─ aset same-origin: stale-while-revalidate (nama file hash
  │   berubah bersama isi; atlas bernama mengejar lewat revalidate)
  ├─ /api/* + non-GET + lintas-origin: SELALU jaringan (meng-cache
  │   auth/sinkron = bug kebenaran, bukan optimasi)
  └─ activate: purga cache versi lama + clients.claim()

manifest.webmanifest ── display fullscreen · lang id · start ./
  · latar/theme cream #F7F4EE · ikon any 192/512 + maskable 512
ikon ── tools/build_pwa.py: sprite ASLI warung 220×186 → 32/180/
  192/512 (NEAREST membesar / LANCZOS mengecilkan — jujur
  pixel-art, BUKAN klaim HD) → build/pwa-icons/ (artefak, pola
  atlas) → dist-v3 oleh plugin vite pwa-static (ikon belum
  dibangun = galat eksplisit, bukan dist setengah jadi)

DEVELOPEN: TANPA SW by design (cache basi tidak mengganggu
  pengembangan); file:// jujur tanpa SW.

INDEXEDDB = CERMIN PEMULIHAN — localStorage TETAP KANONIS
  (kompatibilitas save VER 3 key juragan-indonesia-v3 dijaga):
src/ts/idb.ts (MURNI, ctor IndexedDB dibaca per panggilan —
  pola ctxCtor audio.ts; open→transaksi→close per operasi;
  fail-soft total: tak ada/gagal = null/false TANPA lempar)
createIdbMirror ── penulis coalescing latest-wins (penawaran
  saat busy menimpa antrean; galat dihitung tanpa melempar)
persist.ts makePersister(origin, keyOf, mirror?) ── cermin
  ditawarkan SETIAP save SETELAH localStorage, BAHKAN saat
  localStorage menolak kuota (IndexedDB berkuota jauh lebih
  besar → progres tetap awet); fixture demo TIDAK PERNAH
  dicerminkan (origin 'local' saja)
boot recoverSaveFromIdb(key) ── SEBELUM loadSave, HANYA saat
  key aktif benar-benar KOSONG (save yang ada — sehat maupun
  versi asing — TIDAK PERNAH ditimpa dari cermin; aturan
  never-overwrite fase 6 tetap) → tulis-balik gagal kuota =
  console.info + cermin tetap utuh
```

- **Keputusan yang terdokumentasi**: (a) navigasi network-first — pemain online selalu mendapat versi terbaru, cache murni penyelamat offline (SWR dipakai hanya untuk aset, bukan dokumen); (b) `/api/*` tidak pernah di-cache — backend `server/` (auth/cloud/leaderboard) adalah kebenaran live; (c) IndexedDB sengaja dibuat CERMIN, bukan kanonis — memindahkan kanonisitas akan memecah kompatibilitas save legacy yang telah terjaga sejak fase 1, dan pemulihan dibatasi key kosong supaya aturan never-delete-progress/never-overwrite fase 6 tetap utuh; konsekuensi jujur: cermin hanya key aktif (key cadangan migrasi/cloud/newgame tetap localStorage-saja) dan "reset via hapus localStorage" kini dihidupkan lagi oleh cermin — dicatat di KNOWN-ISSUES #50; (d) pendaftaran SW hanya produksi + http(s) — dev tanpa SW supaya cache basi tidak pernah mengganggu pengembangan; (e) ikon = penskalaan sprite asli (pixel-art jujur), bukan aset baru/HD. Uji: `tests/idb.test.js` 17 cek (I1–I8b modul murni + R1–R6 integrasi persist realm jsdom + E1/E2 penjaga) + browser W121–W125 (manifest byte-IHDR, SW terkendali + precache, cermin IndexedDB Chromium asli byte-sama, pemulihan byte-identik, offline emulasi boot + ekonomi maju).

## QA visual fase 9 vs referensi pemilik (penyelarasan cangkang)

Referensi `docs/design/references/master-gameplay.png` + `README.md` (disetujui pemilik 2026-11-30) menyelaraskan SUSUNAN cangkang tanpa memfabrikasi fitur:

```
HUD 3 ZONA (src/app/shell/shell.ts + CSS): .hleft identitas
  (avatar+nama+Lv+XP) · .hcenter kas+energi terpusat · .hright
  jam/cuaca/suhu + fps + bell + gear — elemen & id TIDAK berubah
  (test memilih via id), hanya pengelompokan markup + CSS flex.
RAIL ── badge merah per seksi (.rbadge; sumber = alertsOf yang
  SAMA dengan lonceng — tanpa dekorasi palsu, nol = disembunyikan).
BAR BAWAH ── tombol Bangun ber-aksen emas #DCC397 + font 700 +
  padding lebih besar ("tombol besar Bangun (aksen kuning)").
KARTU KINERJA ── judul "Kinerja hari ini" + posisi fixed KIRI-
  BAWAH area dunia (kanan rail, diangkat 72px di atas bar bawah
  supaya tidak bertabrakan di 1280px; DOM tetap anak #rcol supaya
  peek lembaran mobile tetap memuat ringkasan — @media ≤720px
  mengembalikannya mengalir statis di lembaran).
MINIMAP ── sudah kanan-bawah + judul nama wilayah (mmaphd "Kota
  Sukamaju" dari data CITY) sejak fase 4.
```

- **Yang diuji** (browser W126a–f): zona HUD via bounding box, rail 10 seksi berikon+label + badge logistik/sdm/riset/misi, bar bawah terpusat + aksen emas terbaca `getComputedStyle`, kartu kinerja kiri-bawah tanpa tumpang-tindih bar, minimap kanan-bawah bernama wilayah, dan **dunia tetap primer** — `elementFromPoint(tengah layar) === CANVAS`, tanpa scroll halaman.
- **Yang jujur TIDAK dipalsukan dari gambar referensi** (README: fitur belum ada tidak boleh ditampilkan): gelembung status di atas bangunan, panah ganti wilayah (menunggu fitur multi-kota-scene #26), kartu event mengambang kanan-atas, tombol pintasan Leaderboard/Pencapaian (sudah tercakup seksi rail Peringkat), tren % di kartu kinerja (hari BERJALAN vs kemarin TUTUP-BUKU akan menyesatkan — spec melarang tampilan menyesatkan), logo merek di HUD (identitas pemain dipakai sebagai jangkar kiri; nama game tampil di gerbang + judul tab). Semua kini punya kriteria terima resmi pemilik di docs/VISUAL-QA.md; dicatat di KNOWN-ISSUES #51.
- **Pembandingan nuansa** = statistik piksel terprogram `tools/visualqa.py` (sebaran keluarga palet resmi, dominasi dunia di tengah, lapisan UI di tepi) atas screenshot final `build/world-v3-final-*.png` vs gambar referensi — angka di `docs/TEST-RESULTS.md`; perbandingan mata subjektif tetap milik pemilik (screenshot asli tersimpan).



Migrasi bertahap, legacy tetap hidup sampai paritas: TypeScript + Vite (fase 1), PixiJS v8 + viewport + atlas + depth-sort + culling (fase 2), sistem world terpisah (renderer/camera/world/entities/simulation/economy/logistics/UI/auth/persistence/workers), satu jam animasi delta-time, ekonomi fixed-step independen FPS, React+Zustand untuk UI tanpa re-render per frame, IndexedDB + cloud untuk persistensi (cloud = backend sendiri `server/` Fastify+PostgreSQL menggantikan Supabase — keputusan pemilik `782a33c`), Vitest/Playwright untuk QA. Jangan membuang jalur build/test legacy sebelum paritas tercapai.
