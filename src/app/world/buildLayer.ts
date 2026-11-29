// Fase 5 (subsistem 1: konstruksi) — lapisan mode bangun di atas stage:
// 1) grid bantuan 64 petak — HANYAK saat mode bangun (spec §Buildings
//    "grid only in build mode"),
// 2) highlight petak hover hijau/merah (warna & alfa identik highlight
//    legacy v2.js baris 71/198: #4caf50 / #e0393e, fill .45, stroke #fff),
// 3) ghost preview sprite tipe terpilih (identik data-build-ghost v2.js
//    baris 82: alpha .6, jangkar bawah-tengah, lebar SPRW).
// Lapisan digambar ulang HANYA saat event (enter/pick/hover), bukan per
// frame — sama dengan updateBuildPreview() legacy yang rAF-dibatasi.
// Dua kontainer: `under` (grid+highlight, di bawah sprite entitas, di atas
// tanah) dan `over` (ghost, di atas semua sprite sebelum tint malam) —
// padanan urutan grup SVG legacy (highlight sebelum draw, ghost sesudah).
import { Container, Graphics, Sprite, type Spritesheet } from 'pixi.js';
import { SPRW, SPRW_DEFAULT, TH, TW, spriteKeyOf, tpos, type CitySceneModel } from '../../ts/world';

/** Warna validasi legacy (v2.js baris 71/198). */
export const HL_OK = 0x4caf50;
export const HL_BAD = 0xe0393e;
/** Garis grid mode bangun: krem marka legacy (#fffaf0), tipis. */
const GRID_LINE = 0xfffaf0;

/** Poligon berlian petak (rumus sama cityStage.ts/minimap.ts). */
const diamond = (x: number, y: number): number[] =>
  [x, y - TH / 2, x + TW / 2, y, x, y + TH / 2, x - TW / 2, y];

export interface BuildLayer {
  /** zIndex -15: grid + highlight, di bawah lapisan sprite (zIndex 0). */
  under: Container;
  /** zIndex 3: ghost, di atas sprite (0), di bawah tint malam (5). */
  over: Container;
  /** Grid bantuan hanya saat mode bangun. */
  setGrid(on: boolean): void;
  /** Highlight + posisi ghost pada petak hover; null = bersih. */
  setHover(h: { tile: { i: number; j: number }; ok: boolean } | null): void;
  /** Tipe ghost yang mengikuti petak hover (null = sembunyikan). */
  setGhost(type: string | null): void;
  /** Petak hover terakhir (hook uji). */
  readonly hoverTile: { i: number; j: number } | null;
}

export function createBuildLayer(sheet: Spritesheet, scene: CitySceneModel): BuildLayer {
  const under = new Container();
  under.zIndex = -15;
  const over = new Container();
  over.zIndex = 3;
  over.eventMode = 'none';

  // grid bantuan: garis berlian 64 petak (sekali, toggle visible).
  const grid = new Graphics();
  grid.zIndex = 0;
  for (const t of scene.tiles) {
    const [x, y] = tpos(t.i, t.j);
    grid.poly(diamond(x, y)).stroke({ width: 1.5, color: GRID_LINE, alpha: t.road ? .35 : .55 });
  }
  grid.visible = false;
  under.addChild(grid);

  // highlight petak (digambar ulang saat hover).
  const hl = new Graphics();
  hl.zIndex = 1;
  under.addChild(hl);

  // ghost: sprite tipe terpilih, alpha .6 (v2.js baris 82).
  const ghost = new Sprite();
  ghost.anchor.set(0.5, 1);
  ghost.alpha = 0.6;
  ghost.visible = false;
  ghost.zIndex = 0;
  over.addChild(ghost);

  let hoverTile: { i: number; j: number } | null = null;
  let ghostType: string | null = null;

  function placeGhost(tile: { i: number; j: number }): void {
    const [x, y] = tpos(tile.i, tile.j);
    ghost.position.set(x, y + TH / 2 + 6);
  }

  const api: BuildLayer = {
    under,
    over,
    get hoverTile() { return hoverTile; },
    setGrid(on) { grid.visible = on; },
    setHover(h) {
      hl.clear();
      if (!h) { hoverTile = null; ghost.visible = false; return; }
      hoverTile = h.tile;
      const [x, y] = tpos(h.tile.i, h.tile.j);
      hl.poly(diamond(x, y))
        .fill({ color: h.ok ? HL_OK : HL_BAD, alpha: 0.45 })
        .stroke({ width: 2, color: 0xffffff });
      if (ghostType) { placeGhost(h.tile); ghost.visible = true; }
    },
    setGhost(type) {
      ghostType = type;
      if (!type) { ghost.visible = false; return; }
      const tex = sheet.textures[spriteKeyOf(type)];
      if (!tex) throw new Error('Atlas tidak punya frame "' + spriteKeyOf(type) + '" — jalankan tools/build_atlas.py');
      ghost.texture = tex;
      const w = SPRW[type] ?? SPRW_DEFAULT;
      ghost.width = w;
      ghost.height = w * (tex.height / tex.width);
      if (hoverTile) { placeGhost(hoverTile); ghost.visible = true; }
    },
  };
  return api;
}
