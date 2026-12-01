# Peta kode: di mana memasang ide kreatif

| Ingin mengubah… | Tempat | Hati-hati |
|---|---|---|
| Gerak per frame (partikel, tween, ambience) | Ticker tunggal di `src/app/main.ts` (`app.ticker.add`, `dt` sudah dijepit 0,1 dtk); hormati `clock.paused`/`clock.speed` untuk hal yang terikat waktu game | Jangan `setInterval`/animasi terpisah |
| Lapisan dunia Pixi (tanah, pemandangan, bayangan, sprite) | `src/app/world/cityStage.ts` (`SCENE_BOUNDS`, `createBackdrop`, `createOuterGround`, `outerDecor`, bayangan) | Sprite entitas & dekorasi papan berasal dari model murni `src/ts/world.ts` — jangan ubah model demi hiasan |
| Hujan, awan, ayunan pohon | `src/app/world/ambience.ts` | |
| Angka melayang, partikel (debu/kilau/konfeti), asap pabrik | `src/app/world/fx.ts` (`floatText`, `burst`, `setSmokers`; di-pool, dibatasi) — dipicu dari `main.ts` | Hanya dari angka/keadaan nyata; hormati `prefers-reduced-motion` |
| Medan (rumput bertekstur, jalan, air, jembatan, gunung) | `createTerrain` / `createBackdrop` / `createWaterLife` di `src/app/world/cityStage.ts` | Koordinat ruang petak via `tpos`; jangan kembali ke petak berlian berwarna rata |
| Pantulan bangunan, sorot hover, cahaya malam, bayangan | `cityStage.pulse/hover/topOf`, `addGlow`, `addShadow` | |
| Gelembung penanda bangunan | `src/app/world/markers.ts` | Status hanya dari flag nyata (`paused`, `short`) |
| Aktor (kendaraan, pejalan, kurir) | `src/ts/actors.ts` (logika murni) + `src/app/world/actorLayer.ts` (render) | Kurir terikat pengiriman nyata dari simulasi |
| Kamera | `src/app/world/camera.ts` (`homeScale`, `goHome`, batas) + `src/ts/camerainput.ts` | Test browser mengukur posisi kamera |
| HUD, rail, bar aksi, toast, popover | `src/app/shell/shell.ts` + CSS di `src/app/index.html` (blok "FASE 9 — QA VISUAL") | Id elemen dipakai test — pertahankan |
| Panel kontekstual (isi seksi & tab bangunan) | `src/app/shell/panels.ts` | |
| Suara | `src/ts/audio.ts` (`sfx(k)`: `ok`, `err`, `coin`, nada UI) | Volume & mute dari save |
| Tutorial | `src/ts/tutorial.ts` | Langkah legacy disalin eksak |
| Logo | `src/app/brand.ts` (salinan `assets/raw/patch_v02/branding/logo_mark.svg`) | |
| Aset sprite | `assets/sprites/*.png` → atlas via `tools/build_atlas.py` (`npm run build:vite`) | Aset baru dicatat di `docs/ASSET-MANIFEST.md`; jangan klaim upscale sebagai HD baru |
| Jendela malam, bianglala berputar, hiasan level | `render_sprites.py --night` (`*_malam`), `syncWheels`/`syncDecor`/`setTier` di `cityStage.ts`; level dikirim `syncMarkers` (`main.ts`) | Hiasan hanya dari level nyata; rig mengikuti sprite tiap frame, jangan jadikan anak Sprite (Pixi v8 memperingatkan) |
| Sprite 3D (bangunan, pohon, kendaraan, orang, perahu, gunung latar) | `tools/blender/render_sprites.py` / `render_backdrop.py` → `assets/sprites3d/` (butuh `pip install bpy pillow`) | Bangunan dirender dengan bingkai tetap (jangan potong bbox); legacy tetap memakai `assets/sprites/` |

## Cara melihat hasil

```bash
npm run build:vite            # build ke dist-v3/
npm run dev                   # server pengembangan
```

Screenshot otomatis dengan Playwright: buka `dist-v3`, klik `#g-guest`, tunggu ±6 dtk, ambil 1536×864 dan 390×844. Untuk save yang ramai, isi `localStorage['juragan-indonesia-v3']` dengan `tests/fixtures/save-v3.json` sebelum halaman dimuat. Hook uji tersedia di `window.__W3` (`camera()`, `markers()`, `ownedScreenH()`, `toScreen(x,y)`, dll.).

## Cara membuktikan

- `npm run typecheck` · `npm test` · `node tests/world-browser.test.js` (suite membuka `?debug=1`).
- Pola cek terukur: blok W130 di `tests/world-browser.test.js`.
- Legacy: `python3 tools/build_assets.py && python3 tools/build.py`, MD5 `dist/index.html` harus tetap sama bila kamu tidak berniat mengubah jalur legacy.
- Catat hasil di `docs/CHANGELOG.md` dan, untuk kerja visual, di `docs/VISUAL-QA.md`.
