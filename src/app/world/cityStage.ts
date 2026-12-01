// Fase 2 — adapter PixiJS v8: ubah CitySceneModel (src/ts/world.ts) jadi
// display list. SATU sumber kebenaran dengan renderer SVG legacy:
// posisi/depth/lebar sprite dari model, tekstur dari atlas hasil
// tools/build_atlas.py (sprite yang sama dengan pack legacy).
// Fase 3 — lapisan sprite & overlay diekspos untuk aktor hidup + ambience
// (src/app/world/actorLayer.ts, ambience.ts) yang berbagi depth-sort yang
// sama; tint bisa digambar ulang saat jam berubah (fajar→malam gradual).
// Jalur legacy dist/index.html TIDAK disentuh.
import { Container, FillGradient, Graphics, Sprite, type Spritesheet } from 'pixi.js';
import { GRID, TH, TW, hsh, tpos, type CitySceneModel, type SceneSprite } from '../../ts/world';

/** Bidang dunia — sama dengan viewBox SVG legacy (900×640). */
export const WORLD_W = 900;
export const WORLD_H = 640;

/**
 * Fase 9 (QA visual P0-1, docs/VISUAL-QA.md) — batas PEMANDANGAN di sekitar
 * papan kota 900×640: langit, gunung, skyline, padang rumput lanjutan,
 * jalan yang menyambung keluar, sungai + jembatan, pepohonan. Kamera
 * dijepit ke batas ini (bukan 900×640) supaya layar selalu terisi dunia,
 * tanpa ruang kosong. Koordinat dunia papan TIDAK berubah (petak, aktor,
 * minimap, hook uji tetap memakai sistem yang sama).
 */
export const SCENE_BOUNDS = { x: -320, y: -150, w: 1540, h: 930 } as const;
/** Garis cakrawala (y dunia): di atasnya langit/gunung, di bawahnya tanah. */
export const HORIZON_Y = 92;
/** Baris petak sungai di luar tepi kiri-bawah papan (j konstan). */
const RIVER_J = [9, 10];

/** Petak di luar papan: jenis permukaan. */
type OuterKind = 'grass' | 'road' | 'water' | 'bridge';
function outerKind(i: number, j: number): OuterKind {
  const onRiver = RIVER_J.includes(j);
  const road = j === 3 || i === 4;          // jalan papan menyambung keluar
  if (onRiver) return road ? 'bridge' : 'water';
  return road ? 'road' : 'grass';
}
const inBoard = (i: number, j: number): boolean => i >= 0 && j >= 0 && i < GRID && j < GRID;

/** Semua petak luar yang terlihat di dalam SCENE_BOUNDS (urut belakang→depan). */
function outerTiles(): { i: number; j: number; x: number; y: number; k: OuterKind }[] {
  const out: { i: number; j: number; x: number; y: number; k: OuterKind }[] = [];
  const B = SCENE_BOUNDS;
  for (let s = -14; s <= 34; s++) {           // s = i + j (baris kedalaman)
    for (let i = -16; i <= 24; i++) {
      const j = s - i;
      if (inBoard(i, j)) continue;
      const [x, y] = tpos(i, j);
      if (y - TH / 2 < HORIZON_Y - 8) continue;   // petak tak boleh menutupi cakrawala
      if (x < B.x - TW || x > B.x + B.w + TW || y > B.y + B.h + TH) continue;
      out.push({ i, j, x, y, k: outerKind(i, j) });
    }
  }
  return out;
}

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
    createOuterGround(),
    createGround(scene),
    sprites.shadows,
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
    addShadow(sprites, sp, d);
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
      if (opacity > 0) tint.rect(SCENE_BOUNDS.x, SCENE_BOUNDS.y, SCENE_BOUNDS.w, SCENE_BOUNDS.h).fill({ color, alpha: opacity });
    },
    placeEntity(s) {
      // buang dekorasi seeded di petak itu (padanan redraw legacy:
      // petak terokupansi tidak lagi menumbuhkan pohon/lampu).
      const key = s.tile!.i + ',' + s.tile!.j;
      const old = sprites.decorByTile.get(key);
      if (old) {
        sprites.layer.removeChild(old);
        dropShadow(sprites, old);
        old.destroy();
        sprites.trees = sprites.trees.filter(t => t.sp !== old);
        sprites.decorByTile.delete(key);
      }
      const sp = makeSprite(s, sheet);
      sprites.layer.addChild(sp);
      addShadow(sprites, sp, s);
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
        dropShadow(sprites, old);
        old.destroy();
        sprites.trees = sprites.trees.filter(t => t.sp !== old);
        sprites.decorByTile.delete(key);
      }
      const sp = s.id ? sprites.entityById.get(s.id) : undefined;
      if (sp) {
        sp.position.set(s.x, s.y);
        sp.zIndex = Math.round(s.z * 1000);
        sprites.shadowOf.get(sp)?.position.set(s.x + 6, s.y - 8);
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
        dropShadow(sprites, sp);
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

/* ---------- latar (fase 9 QA visual P0-1): langit, gunung, skyline ----------
 * Pengganti "pulau melayang" fase 2: dunia menyambung sampai cakrawala
 * seperti referensi pemilik (docs/design/references/master-gameplay.png).
 * Vektor murni (tanpa aset raster baru) — bisa diganti aset ilustrasi
 * kelak tanpa mengubah kamera/petak. */
function createBackdrop(): Container {
  const B = SCENE_BOUNDS;
  const g = new Graphics();
  const sky = new FillGradient({
    type: 'linear',
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
    colorStops: [
      { offset: 0, color: '#8ecaf0' },
      { offset: 0.62, color: '#cde8f5' },
      { offset: 1, color: '#f3efe2' },
    ],
  });
  g.rect(B.x, B.y, B.w, HORIZON_Y - B.y + 40).fill(sky);

  // gunung jauh (biru pucat) + gunung tengah berpuncak (spt referensi)
  const far: [number, number][] = [[B.x, 70], [-200, 22], [-90, 48], [40, 4], [170, 40], [260, 18], [330, 44]];
  far.push([450, -58], [560, 30], [650, 6], [760, 42], [880, 0], [1000, 38], [1110, 14], [B.x + B.w, 52], [B.x + B.w, HORIZON_Y + 30], [B.x, HORIZON_Y + 30]);
  g.poly(far.flat()).fill('#a9c8de');
  // salju tipis di puncak tengah
  g.poly([450, -58, 478, -36, 466, -30, 452, -38, 437, -28, 424, -34]).fill('#eef4f7');
  // bukit hijau dekat
  const hills: [number, number][] = [[B.x, 76], [-170, 56], [-40, 74], [90, 50], [230, 72], [330, 58], [420, 70]];
  hills.push([540, 54], [660, 74], [790, 52], [930, 72], [1060, 56], [B.x + B.w, 70], [B.x + B.w, HORIZON_Y + 30], [B.x, HORIZON_Y + 30]);
  g.poly(hills.flat()).fill('#8fc078');

  // skyline kota generik di kaki bukit (siluet + jendela)
  const sky1 = [
    [-250, 30, 18], [-226, 22, 26], [-196, 34, 14], [-168, 26, 22], [-138, 40, 16],
    [600, 34, 20], [626, 24, 30], [662, 42, 16], [684, 30, 24], [716, 50, 18], [740, 28, 22],
    [960, 36, 18], [984, 26, 28], [1018, 44, 16],
  ] as const;
  for (const [x, h, w] of sky1) {
    g.rect(x, HORIZON_Y - h - 6, w, h + 6).fill('#b9cbd8');
    for (let yy = HORIZON_Y - h; yy < HORIZON_Y - 6; yy += 7)
      for (let xx = x + 3; xx < x + w - 3; xx += 6) g.rect(xx, yy, 2.4, 3).fill('#e6eef3');
  }
  // menara landmark generik (bukan replika bangunan nyata)
  g.rect(176, HORIZON_Y - 62, 6, 56).fill('#c9d6de');
  g.poly([170, HORIZON_Y - 62, 188, HORIZON_Y - 62, 179, HORIZON_Y - 74]).fill('#d9c48c');

  // tanah dasar di bawah cakrawala (petak luar digambar di atasnya)
  g.rect(B.x, HORIZON_Y - 6, B.w, B.y + B.h - HORIZON_Y + 6).fill('#a8d283');
  g.zIndex = -30;
  return g;
}

/* ---------- petak luar papan: rumput, jalan menyambung, sungai, jembatan ---------- */
function createOuterGround(): Container {
  const g = new Graphics();
  const tiles = outerTiles();
  for (const t of tiles) {
    const d = diamond(t.x, t.y);
    if (t.k === 'water' || t.k === 'bridge') {
      g.poly(d).fill((t.i + t.j) % 2 ? '#7cc6e8' : '#72bfe3');
    } else if (t.k === 'road') {
      g.poly(d).fill('#d3cbbd').stroke({ width: 1, color: '#c8bfae' });
    } else {
      const shade = hsh(t.i + 40, t.j + 40) % 3;
      g.poly(d).fill(shade === 0 ? '#acd585' : shade === 1 ? '#a6d07e' : '#b2da8c')
        .stroke({ width: 1, color: '#9cc675' });
    }
  }
  // kilau air: lengkung pendek acak (bukan garis putus — tak mirip marka jalan)
  for (const t of tiles) {
    if (t.k !== 'water') continue;
    const h = hsh(t.i * 7, t.j * 13);
    const ox = (h % 30) - 15, oy = ((h >> 3) % 14) - 7;
    g.moveTo(t.x + ox - 9, t.y + oy).quadraticCurveTo(t.x + ox, t.y + oy - 4, t.x + ox + 9, t.y + oy);
    if (h % 3 === 0) g.moveTo(t.x - ox - 6, t.y - oy + 8).quadraticCurveTo(t.x - ox, t.y - oy + 5, t.x - ox + 6, t.y - oy + 8);
  }
  g.stroke({ width: 1.8, color: '#e7f5fb', alpha: 0.85 });
  // bunga liar di sebagian petak rumput (nuansa taman referensi)
  for (const t of tiles) {
    if (t.k !== 'grass' || hsh(t.i * 5 + 1, t.j * 3 + 2) % 100 >= 18) continue;
    // semak berbunga: gundukan hijau + kuntum di atasnya (menempel tanah)
    const pal = ['#f4b6c8', '#ffffff', '#f6d36b', '#e9a0b4'];
    for (let n = 0; n < 2; n++) {
      const hx = hsh(t.i * 11 + n, t.j * 17 - n);
      const bx = t.x + (hx % 40) - 20, by = t.y + ((hx >> 4) % 14) - 4;
      g.ellipse(bx, by + 2, 13, 5).fill({ color: '#6f9a5a', alpha: 0.35 });
      g.ellipse(bx, by - 2, 12, 7).fill('#8fb874');
      for (let k = 0; k < 5; k++) {
        const hk = hsh(hx + k, k * 7 + 3);
        g.circle(bx + (hk % 18) - 9, by - 3 - ((hk >> 3) % 6), 1.9).fill(pal[(hx + k) % pal.length]);
      }
    }
  }
  // marka jalan luar (melanjutkan marka papan)
  for (const t of tiles) {
    if (t.k !== 'road') continue;
    if (t.j === 3) dashedLine(g, t.x - 18, t.y - 9, t.x + 18, t.y + 9, 9, 7);
    else dashedLine(g, t.x + 18, t.y - 9, t.x - 18, t.y + 9, 9, 7);
  }
  g.stroke({ width: 3, color: '#fffaf0' });
  // jembatan batu di atas sungai (jalan i=4 menyeberang searah sumbu j):
  // lantai jembatan + dinding sisi + pagar di dua tepi sejajar arah jalan.
  for (const t of tiles) {
    if (t.k !== 'bridge') continue;
    const lift = 7;
    const x = t.x, y = t.y - lift;
    // dinding sisi depan (kanan-bawah) memberi kesan tebal
    g.poly([x + TW / 2, y, x, y + TH / 2, x, y + TH / 2 + lift, x + TW / 2, y + lift]).fill('#b9a684');
    g.poly(diamond(x, y)).fill('#dcd2c0').stroke({ width: 1, color: '#c3b597' });
    // pagar: tepi kanan (kanan→bawah) & tepi kiri (atas→kiri), sejajar arah j
    for (const [ax, ay, bx, by] of [[x + TW / 2 - 4, y + 2, x - 4, y + TH / 2 + 2], [x + 4, y - TH / 2 - 2, x - TW / 2 + 4, y - 2]]) {
      g.moveTo(ax, ay - 7).lineTo(bx, by - 7);
      for (let k = 0; k <= 4; k++) {
        const px = ax + (bx - ax) * k / 4, py = ay + (by - ay) * k / 4;
        g.moveTo(px, py).lineTo(px, py - 7);
      }
    }
  }
  g.stroke({ width: 2.2, color: '#9c8460' });
  // tepi papan kota: lis tipis supaya batas lahan bisnis tetap terbaca
  const top = tpos(0, 0), right = tpos(GRID - 1, 0), bot = tpos(GRID - 1, GRID - 1), left = tpos(0, GRID - 1);
  g.poly([top[0], top[1] - TH / 2, right[0] + TW / 2, right[1], bot[0], bot[1] + TH / 2, left[0] - TW / 2, left[1]])
    .stroke({ width: 3, color: '#8fbf6c', alpha: 0.9 });
  g.zIndex = -25;
  return g;
}

/** Dekorasi ter-seed di petak luar (pohon/lampu/payung) — depth-sort i+j sama dengan papan. */
/** Tetangga NPC (bangunan warga, bukan milik pemain): di sisi jalan yang
 *  menyambung keluar papan. Tidak bisa diklik, tanpa penanda, sedikit lebih
 *  kecil & pudar supaya tak tertukar dengan bisnis pemain. */
const NPC_KEYS = ['kos', 'kios', 'warung', 'kopi', 'mini', 'kios', 'warung'];
function npcAt(i: number, j: number): boolean {
  if (RIVER_J.some(r => Math.abs(j - r) <= 1)) return false;
  const besideH = (i < 0 || i >= GRID) && Math.abs(j - 3) === 1;
  const besideV = (j < 0 || j >= GRID) && Math.abs(i - 4) === 1;
  return (besideH || besideV) && hsh(i * 13 + 5, j * 29 + 3) % 100 < 62;
}

function outerDecor(): SceneSprite[] {
  const out: SceneSprite[] = [];
  for (const t of outerTiles()) {
    if (t.k === 'grass' && npcAt(t.i, t.j)) {
      const key = NPC_KEYS[hsh(t.i + 21, t.j + 17) % NPC_KEYS.length];
      // menghadap jalan: sisi barat/utara jalan dibalik
      const flip = Math.abs(t.j - 3) === 1 ? t.j < 3 : t.i < 4;
      out.push({ kind: 'aset', key, x: t.x, y: t.y + TH / 2 + 4, w: 96, z: t.i + t.j + .5, flip, npc: true } as SceneSprite);
      continue;
    }
    if (t.k === 'grass') {
      const near = RIVER_J.some(r => Math.abs(t.j - r) === 1) || t.j === 2 || t.j === 4 || t.i === 3 || t.i === 5;
      const h = hsh(t.i * 37 + 11, t.j * 53 + 7) % 100;
      if (h < 30) {
        const key = ['pohon1', 'pohon2', 'pohon3', 'kelapa'][hsh(t.j + 3, t.i + 9) % 4];
        out.push({ kind: 'pohon', key, x: t.x + (hsh(t.j, t.i) % 24 - 12), y: t.y + 12, w: 52, z: t.i + t.j + .2 });
        if (h < 9 && !near) {
          const key2 = ['pohon1', 'pohon3', 'pohon2'][hsh(t.i, t.j + 5) % 3];
          out.push({ kind: 'pohon', key: key2, x: t.x + 22, y: t.y + 2, w: 44, z: t.i + t.j + .15 });
        }
      } else if (near && h < 36) {
        out.push({ kind: 'lampu', key: 'lampu', x: t.x + 30, y: t.y + 10, w: 18, z: t.i + t.j + .1 });
      } else if (h > 95) {
        out.push({ kind: 'lampu', key: 'payung', x: t.x, y: t.y + 10, w: 34, z: t.i + t.j + .1 });
      }
    }
  }
  return out;
}

/* ---------- tanah: 64 petak berlian + marka jalan ---------- */
function createGround(scene: CitySceneModel): Container {
  const g = new Graphics();
  for (const t of scene.tiles) {
    const [x, y] = tpos(t.i, t.j);
    g.poly(diamond(x, y))
      // fase 9 — rumput lebih cerah/hangat seperti referensi (model & minimap tetap)
      .fill(t.road ? '#dedad0' : (t.i + t.j) % 2 ? '#b7da8f' : '#afd487')
      .stroke({ width: 1, color: t.road ? '#cfc8b8' : '#a3c97c' });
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
  /** Fase 9 (QA visual P2-14) — bayangan lembut di tanah, di bawah sprite. */
  shadows: Container;
  shadowOf: Map<Sprite, Graphics>;
  trees: TreeRef[];
  /** Dekorasi per petak (fase 5) — dibuang saat petak dibangun/dipakai. */
  decorByTile: Map<string, Sprite>;
  /** Sprite entitas per id (fase 5 pindah/rotasi/jual — tanpa rebuild). */
  entityById: Map<string, Sprite>;
}

/** Bayangan elips lembut di kaki sprite (bangunan & pohon; lampu tidak). */
function addShadow(L: SpriteLayer, sp: Sprite, s: SceneSprite): void {
  if (s.kind === 'lampu') return;
  const tree = s.kind === 'pohon';
  const rx = s.w * (tree ? 0.34 : 0.42), ry = rx * (tree ? 0.36 : 0.4);
  const g = new Graphics();
  g.ellipse(0, 0, rx, ry).fill({ color: 0x2f4a2a, alpha: tree ? 0.13 : 0.14 });
  g.ellipse(0, 0, rx * 0.62, ry * 0.62).fill({ color: 0x2f4a2a, alpha: tree ? 0.07 : 0.08 });
  g.position.set(sp.x + (tree ? 4 : 6), sp.y - (tree ? 3 : 8));
  g.eventMode = 'none';
  L.shadows.addChild(g);
  L.shadowOf.set(sp, g);
}
function dropShadow(L: SpriteLayer, sp: Sprite): void {
  const g = L.shadowOf.get(sp);
  if (!g) return;
  L.shadows.removeChild(g);
  g.destroy();
  L.shadowOf.delete(sp);
}

function createSpriteLayer(scene: CitySceneModel, sheet: Spritesheet): SpriteLayer {
  const layer = new Container();
  layer.sortableChildren = true;
  layer.zIndex = 0;
  const trees: TreeRef[] = [];
  const decorByTile = new Map<string, Sprite>();
  const entityById = new Map<string, Sprite>();
  const shadows = new Container();
  shadows.zIndex = -15;                 // di atas tanah (-20/-25), di bawah seleksi (-10)
  shadows.eventMode = 'none';
  const L = { layer, trees, decorByTile, entityById, shadows, shadowOf: new Map<Sprite, Graphics>() } as SpriteLayer;
  for (const s of scene.sprites) {
    const sp = makeSprite(s, sheet);
    layer.addChild(sp);
    addShadow(L, sp, s);
    if (s.kind === 'pohon') trees.push({ sp, ph: (sp.x * 0.013 + sp.y * 0.007) % 6.283 });
    if ((s.kind === 'pohon' || s.kind === 'lampu') && s.tile)
      decorByTile.set(s.tile.i + ',' + s.tile.j, sp);
    if ((s.kind === 'biz' || s.kind === 'aset') && s.id)
      entityById.set(s.id, sp);
  }
  // fase 9 QA visual P0-1 — dekorasi pemandangan di luar papan (bukan
  // bagian model scene/save; tak bisa diklik, tak memengaruhi paritas).
  for (const d of outerDecor()) {
    const sp = makeSprite(d, sheet);
    sp.eventMode = 'none';
    sp.cursor = 'default';
    if ((d as SceneSprite & { npc?: boolean }).npc) sp.tint = 0xf0ece4;   // tetangga: sedikit pudar
    layer.addChild(sp);
    addShadow(L, sp, d);
    if (d.kind === 'pohon') trees.push({ sp, ph: (sp.x * 0.013 + sp.y * 0.007) % 6.283 });
  }
  return L;
}

/* ---------- overlay pencahayaan (tint redrawable; hujan = ambience.ts) ---------- */
function createTintLayer(scene: CitySceneModel): Graphics {
  const g = new Graphics();
  g.zIndex = 5;
  g.eventMode = 'none';
  if (scene.tint.opacity > 0) {
    g.rect(SCENE_BOUNDS.x, SCENE_BOUNDS.y, SCENE_BOUNDS.w, SCENE_BOUNDS.h).fill({ color: scene.tint.color, alpha: scene.tint.opacity });
  }
  return g;
}
