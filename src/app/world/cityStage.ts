// Fase 2 — adapter PixiJS v8: ubah CitySceneModel (src/ts/world.ts) jadi
// display list. SATU sumber kebenaran dengan renderer SVG legacy:
// posisi/depth/lebar sprite dari model, tekstur dari atlas hasil
// tools/build_atlas.py (sprite yang sama dengan pack legacy).
// Fase 3 — lapisan sprite & overlay diekspos untuk aktor hidup + ambience
// (src/app/world/actorLayer.ts, ambience.ts) yang berbagi depth-sort yang
// sama; tint bisa digambar ulang saat jam berubah (fajar→malam gradual).
// Jalur legacy dist/index.html TIDAK disentuh.
import { Container, FillGradient, Graphics, Sprite, type Spritesheet } from 'pixi.js';
import { SCENERY, TH, TW, cliffPolygons, tpos, type CitySceneModel, type SceneSprite } from '../../ts/world';

/** Bidang dunia — sama dengan viewBox SVG legacy (900×640). */
export const WORLD_W = 900;
export const WORLD_H = 640;

/** Poligon berlian petak (v2.js baris 67). */
const diamond = (x: number, y: number): number[] =>
  [x, y - TH / 2, x + TW / 2, y, x, y + TH / 2, x - TW / 2, y];

/** Garis putus-putus sepanjang segmen (padanan stroke-dasharray 9 7). */
function dashedLine(g: Graphics, ax: number, ay: number, bx: number, by: number, on: number, off: number): void {
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
  if (len <= 0) return;
  const ux = dx / len, uy = dy / len;
  for (let d = 0; d < len; d += on + off) {
    const end = Math.min(d + on, len);
    g.moveTo(ax + ux * d, ay + uy * d).lineTo(ax + ux * end, ay + uy * end);
  }
}

/** Pohon untuk ayunan halus (ambience fase 3) — fase dari posisi, deterministik. */
export interface TreeRef { sp: Sprite; ph: number }

export interface CityStage {
  root: Container;
  /** Gambar/angkat outline petak terpilih (padanan polygon sel legacy, #f08c00). */
  select(tile: { i: number; j: number } | null): void;
  /** Lapisan sprite ter-sort — aktor hidup masuk ke sini (depth-sort i+j sama). */
  spriteLayer: Container;
  trees: TreeRef[];
  /** Overlay tint malam — digambar ulang saat jam berubah (gradual). */
  setTint(opacity: number, color: string): void;
  /** Lapisan atas (zIndex 10): hujan/kawan animasi dari ambience.ts. */
  overlay: Container;
  /**
   * Fase 5 — tambah entitas hasil konstruksi TANPA rebuild scene: buang
   * dekorasi (pohon/lampu) di petak itu, lalu sisipkan sprite ter-sort
   * (aturan sama createSpriteLayer) + mulai animasi konstruksi.
   */
  placeEntity(s: SceneSprite): void;
  /**
   * Fase 5 (pindah) — pindahkan sprite entitas ke petak barunya TANPA
   * rebuild: buang dekorasi di petak tujuan, geser posisi + zIndex sprite,
   * lalu tumbuhkan kembali dekorasi ter-seed di petak lama (decorAt) bila
   * ada — padanan redraw penuh legacy yang menghitung ulang semua dekorasi.
   */
  moveEntity(s: SceneSprite, decor: SceneSprite | null): void;
  /** Fase 5 (rotasi) — balik arah hadap sprite entitas (scale.x negatif). */
  flipEntity(s: SceneSprite): void;
  /** Fase 5 (jual) — buang sprite entitas; dekorasi petaknya tumbuh kembali. */
  removeEntity(s: SceneSprite, decor: SceneSprite | null): void;
  /** Hook uji — sprite Pixi entitas ber-id (null bila tak ada). */
  spriteOf(id: string): Sprite | null;
  /** Majukan animasi konstruksi dari SATU ticker animasi (dt detik). */
  stepSpawn(dt: number): void;
  /** Animasi konstruksi sedang berjalan? (hook uji). */
  readonly spawning: boolean;
}

/** Bangun stage kota dari model scene + atlas tekstur. */
export function createCityStage(scene: CitySceneModel, sheet: Spritesheet): CityStage {
  const root = new Container();
  root.sortableChildren = true;
  const selection = createSelectionLayer();
  const sprites = createSpriteLayer(scene, sheet);
  const tint = createTintLayer(scene);
  const overlay = new Container();
  overlay.zIndex = 10;
  overlay.eventMode = 'none';
  root.addChild(
    createBackdrop(),
    createGround(scene),
    selection,
    sprites.layer,
    tint,
    overlay,
  );

  // animasi konstruksi (fase 5): bangunan baru "tumbuh" dari tanah —
  // digerakkan stepSpawn(dt) dari SATU ticker, durasi 0.45 s, ease-out.
  const SPAWN_DUR = 0.45;
  interface SpawnAnim { sp: Sprite; targetScaleY: number; t: number }
  const spawnAnims: SpawnAnim[] = [];

  // dekorasi tumbuh kembali (fase 5 pindah/jual): aturan sprite sama
  // makeSprite + registrasi peta dekorasi/ayunan pohon.
  function addDecor(d: SceneSprite): void {
    const sp = makeSprite(d, sheet);
    sprites.layer.addChild(sp);
    if (d.kind === 'pohon') sprites.trees.push({ sp, ph: (sp.x * 0.013 + sp.y * 0.007) % 6.283 });
    if (d.tile) sprites.decorByTile.set(d.tile.i + ',' + d.tile.j, sp);
  }

  return {
    root,
    spriteLayer: sprites.layer,
    get trees() { return sprites.trees; },
    overlay,
    get spawning() { return spawnAnims.length > 0; },
    select(tile) {
      selection.clear();
      if (tile) {
        const [x, y] = tpos(tile.i, tile.j);
        selection.poly(diamond(x, y)).stroke({ width: 3, color: '#f08c00' });
      }
    },
    setTint(opacity, color) {
      tint.clear();
      if (opacity > 0) tint.rect(0, 0, WORLD_W, WORLD_H).fill({ color, alpha: opacity });
    },
    placeEntity(s) {
      // buang dekorasi seeded di petak itu (padanan redraw legacy:
      // petak terokupansi tidak lagi menumbuhkan pohon/lampu).
      const key = s.tile!.i + ',' + s.tile!.j;
      const old = sprites.decorByTile.get(key);
      if (old) {
        sprites.layer.removeChild(old);
        old.destroy();
        sprites.trees = sprites.trees.filter(t => t.sp !== old);
        sprites.decorByTile.delete(key);
      }
      const sp = makeSprite(s, sheet);
      sprites.layer.addChild(sp);
      if (s.id) sprites.entityById.set(s.id, sp);
      // animasi konstruksi: naik dari tanah + fade-in (jangkar bawah tetap).
      sp.alpha = 0.3;
      sp.scale.y *= 0.55;
      spawnAnims.push({ sp, targetScaleY: sp.scale.y / 0.55, t: 0 });
    },
    moveEntity(s, decor) {
      // petak tujuan tidak lagi menumbuhkan dekorasi (padanan redraw legacy).
      const key = s.tile!.i + ',' + s.tile!.j;
      const old = sprites.decorByTile.get(key);
      if (old) {
        sprites.layer.removeChild(old);
        old.destroy();
        sprites.trees = sprites.trees.filter(t => t.sp !== old);
        sprites.decorByTile.delete(key);
      }
      const sp = s.id ? sprites.entityById.get(s.id) : undefined;
      if (sp) {
        sp.position.set(s.x, s.y);
        sp.zIndex = Math.round(s.z * 1000);
      }
      if (decor) addDecor(decor);
    },
    flipEntity(s) {
      const sp = s.id ? sprites.entityById.get(s.id) : undefined;
      if (sp) sp.scale.x = Math.abs(sp.scale.x) * (s.flip ? -1 : 1);
    },
    removeEntity(s, decor) {
      const sp = s.id ? sprites.entityById.get(s.id) : undefined;
      if (sp) {
        sprites.layer.removeChild(sp);
        sp.destroy();
        sprites.entityById.delete(s.id!);
      }
      if (decor) addDecor(decor);
    },
    spriteOf(id) { return sprites.entityById.get(id) || null; },
    stepSpawn(dt) {
      for (let k = spawnAnims.length - 1; k >= 0; k--) {
        const a = spawnAnims[k];
        a.t += dt;
        const x = Math.min(1, a.t / SPAWN_DUR);
        const e = 1 - Math.pow(1 - x, 3); // ease-out kubik: cepat lalu halus
        a.sp.scale.y = a.targetScaleY * (0.55 + 0.45 * e);
        a.sp.alpha = 0.3 + 0.7 * e;
        if (x >= 1) {
          a.sp.scale.y = a.targetScaleY;
          a.sp.alpha = 1;
          spawnAnims.splice(k, 1);
        }
      }
    },
  };
}

/* ---------- latar: langit gradien, gundukan rumput, tebing pulau ---------- */
function createBackdrop(): Container {
  const g = new Graphics();
  const sky = new FillGradient({
    type: 'linear',
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
    colorStops: [
      { offset: 0, color: SCENERY.skyTop },
      { offset: 1, color: SCENERY.skyBottom },
    ],
  });
  g.rect(0, 0, WORLD_W, WORLD_H).fill(sky);
  g.ellipse(SCENERY.mound1.cx, SCENERY.mound1.cy, SCENERY.mound1.rx, SCENERY.mound1.ry).fill(SCENERY.mound1.fill);
  g.ellipse(SCENERY.mound2.cx, SCENERY.mound2.cy, SCENERY.mound2.rx, SCENERY.mound2.ry).fill(SCENERY.mound2.fill);
  const cliff = cliffPolygons();
  g.poly(cliff.left.flat()).fill(SCENERY.cliffLeft);
  g.poly(cliff.bottom.flat()).fill(SCENERY.cliffBottom);
  g.zIndex = -30;
  return g;
}

/* ---------- tanah: 64 petak berlian + marka jalan ---------- */
function createGround(scene: CitySceneModel): Container {
  const g = new Graphics();
  for (const t of scene.tiles) {
    const [x, y] = tpos(t.i, t.j);
    g.poly(diamond(x, y))
      .fill(t.road ? '#d8d1c4' : (t.i + t.j) % 2 ? '#c2d6a8' : '#bcd2a2')
      .stroke({ width: 1, color: t.road ? '#cfc6b6' : '#b2c897' });
  }
  // marka putus-putus (kecuali persimpangan tengah i=4,j=3 — v2.js baris 69)
  for (const t of scene.tiles) {
    if (!t.road || (t.i === 4 && t.j === 3)) continue;
    const [x, y] = tpos(t.i, t.j);
    if (t.j === 3) dashedLine(g, x - 18, y - 9, x + 18, y + 9, 9, 7);
    else dashedLine(g, x + 18, y - 9, x - 18, y + 9, 9, 7);
  }
  g.stroke({ width: 3, color: '#fffaf0' });
  g.zIndex = -20;
  return g;
}

/* ---------- lapisan outline seleksi (di atas tanah, di bawah sprite) ---------- */
function createSelectionLayer(): Graphics {
  const g = new Graphics();
  g.zIndex = -10;
  return g;
}

/* ---------- sprite entitas & dekorasi, depth-sort i+j ---------- */

/** Buat satu sprite dari model (aturan sama untuk scene awal & konstruksi baru). */
function makeSprite(s: SceneSprite, sheet: Spritesheet): Sprite {
  const tex = sheet.textures[s.key];
  if (!tex) throw new Error('Atlas tidak punya frame "' + s.key + '" — jalankan tools/build_atlas.py');
  const sp = new Sprite(tex);
  sp.anchor.set(0.5, 1);
  sp.width = s.w;
  sp.height = s.w * (tex.height / tex.width);
  sp.position.set(s.x, s.y);
  sp.zIndex = Math.round(s.z * 1000); // z langkah 0.1 → zIndex 100
  if (s.flip) sp.scale.x *= -1;
  if (s.kind === 'biz') sp.cursor = 'pointer';
  return sp;
}

interface SpriteLayer {
  layer: Container;
  trees: TreeRef[];
  /** Dekorasi per petak (fase 5) — dibuang saat petak dibangun/dipakai. */
  decorByTile: Map<string, Sprite>;
  /** Sprite entitas per id (fase 5 pindah/rotasi/jual — tanpa rebuild). */
  entityById: Map<string, Sprite>;
}

function createSpriteLayer(scene: CitySceneModel, sheet: Spritesheet): SpriteLayer {
  const layer = new Container();
  layer.sortableChildren = true;
  layer.zIndex = 0;
  const trees: TreeRef[] = [];
  const decorByTile = new Map<string, Sprite>();
  const entityById = new Map<string, Sprite>();
  for (const s of scene.sprites) {
    const sp = makeSprite(s, sheet);
    layer.addChild(sp);
    if (s.kind === 'pohon') trees.push({ sp, ph: (sp.x * 0.013 + sp.y * 0.007) % 6.283 });
    if ((s.kind === 'pohon' || s.kind === 'lampu') && s.tile)
      decorByTile.set(s.tile.i + ',' + s.tile.j, sp);
    if ((s.kind === 'biz' || s.kind === 'aset') && s.id)
      entityById.set(s.id, sp);
  }
  return { layer, trees, decorByTile, entityById };
}

/* ---------- overlay pencahayaan (tint redrawable; hujan = ambience.ts) ---------- */
function createTintLayer(scene: CitySceneModel): Graphics {
  const g = new Graphics();
  g.zIndex = 5;
  g.eventMode = 'none';
  if (scene.tint.opacity > 0) {
    g.rect(0, 0, WORLD_W, WORLD_H).fill({ color: scene.tint.color, alpha: scene.tint.opacity });
  }
  return g;
}
