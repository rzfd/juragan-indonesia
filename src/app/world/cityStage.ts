// Fase 2 — adapter PixiJS v8: ubah CitySceneModel (src/ts/world.ts) jadi
// display list. SATU sumber kebenaran dengan renderer SVG legacy:
// posisi/depth/lebar sprite dari model, tekstur dari atlas hasil
// tools/build_atlas.py (sprite yang sama dengan pack legacy).
// Fase 3 — lapisan sprite & overlay diekspos untuk aktor hidup + ambience
// (src/app/world/actorLayer.ts, ambience.ts) yang berbagi depth-sort yang
// sama; tint bisa digambar ulang saat jam berubah (fajar→malam gradual).
// Jalur legacy dist/index.html TIDAK disentuh.
import { Assets, Container, FillGradient, Graphics, Sprite, Texture, TilingSprite, type Spritesheet } from 'pixi.js';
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
export const SCENE_BOUNDS = { x: -320, y: -270, w: 1540, h: 1050 } as const;
/** Garis cakrawala (y dunia): di atasnya langit/gunung, di bawahnya tanah. */
export const HORIZON_Y = 92;
/** Baris petak sungai di luar tepi kiri-bawah papan (j konstan). */
const ROAD_J = 3, ROAD_I = 4;        // jalan papan (isRoad) yang menyambung keluar
const RIVER_J = [8, 9, 10];   // menempel tepi kota: kota di tepi sungai
/** Danau di timur-laut kota (elips dalam ruang petak) — permintaan pemilik: air lebih banyak. */
const inLake = (i: number, j: number): boolean =>
  Math.pow((i - 10.6) / 2.7, 2) + Math.pow((j + 2.4) / 2.3, 2) <= 1;
/** Kolam taman kecil di barat kota. */
const inPond = (i: number, j: number): boolean => i >= -3 && i <= -2 && j >= 0 && j <= 1;
/** Sawah berpetak (rasa Indonesia) — persegi dalam ruang petak [u0,v0,u1,v1]. */
const FIELDS: [number, number, number, number][] = [
  [4.75, -3.6, 7.3, -0.8],
  [8.7, 0.35, 13, 1.45],
  [-8, 4.7, -3.6, 7.4],
  [12.6, 4.7, 16.4, 7.4],
];
const inField = (i: number, j: number): boolean =>
  FIELDS.some(([u0, v0, u1, v1]) => i > u0 - 0.6 && i < u1 + 0.6 && j > v0 - 0.6 && j < v1 + 0.6);
const isWater = (i: number, j: number): boolean =>
  !(j === 3 || i === 4) && (RIVER_J.includes(j) || inLake(i, j) || inPond(i, j));

/** Petak di luar papan: jenis permukaan. */
type OuterKind = 'grass' | 'road' | 'water' | 'bridge' | 'sand';
function outerKind(i: number, j: number): OuterKind {
  const onRiver = RIVER_J.includes(j);
  const road = j === 3 || i === 4;          // jalan papan menyambung keluar
  if (onRiver) return road ? 'bridge' : 'water';
  if (road) return 'road';
  if (inLake(i, j) || inPond(i, j)) return 'water';
  // tepi pasir: petak rumput yang bersebelahan dengan air
  for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
    if (!inBoard(i + di, j + dj) && isWater(i + di, j + dj)) return 'sand';
  return 'grass';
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
  /** Kualitas adaptif (monitor fase 8): 2 = penuh; 1 = tanpa bayangan awan &
   *  kilau air; 0 = juga tanpa bayangan sprite. Murni visual. */
  setQuality(level: number): void;
  /** Seberapa gelap malam saat ini (0 siang … 1 malam) — untuk lampu kendaraan. */
  night(): number;
  /** Hiasan level bangunan milik pemain (0 = tanpa, 3 = umbul-umbul, 5 = + bintang & balon). */
  setTier(id: string, tier: number): void;
  /** Hook uji: jumlah rig bianglala, hiasan level, tumpukan jendela malam, bebek. */
  stats3d(): { wheels: number; decor: number; nightWindows: number; ducks: number };
  /** Game feel — bangunan "memantul" sesaat (upgrade/aksi sukses). */
  pulse(id: string): void;
  /** Game feel — sorot petak bangunan di bawah pointer (null = hilang). */
  hover(tile: { i: number; j: number } | null): void;
  /** Titik puncak sprite entitas (untuk efek melayang/asap) — null bila tak ada. */
  topOf(id: string): { x: number; y: number } | null;
}

/** Bangun stage kota dari model scene + atlas tekstur. */
export function createCityStage(scene: CitySceneModel, sheet: Spritesheet): CityStage {
  const root = new Container();
  root.sortableChildren = true;
  const selection = createSelectionLayer();
  const sprites = createSpriteLayer(scene, sheet);
  // ---- bianglala berputar: roda (render tampak muka, dipipihkan 0,866 = proyeksi roda tegak),
  // 12 gondola yang tetap menggantung tegak, dan kaki depan dilapis di atas roda. Sprite
  // entitas ditukar ke frame 'bianglala_dasar'; rig mengikuti posisi/skala/cermin sprite tiap frame.
  interface WheelRig { rig: Container; wheel: Sprite; gond: Sprite[] }
  const wheels = new Map<Sprite, WheelRig>();
  const wFull = sheet.textures['bianglala'], wBase = sheet.textures['bianglala_dasar'];
  const wFront = sheet.textures['bianglala_depan'], wRoda = sheet.textures['roda'];
  const wGond = [sheet.textures['gondola1'], sheet.textures['gondola2'], sheet.textures['gondola3']];
  const canSpin = !!(wFull && wBase && wFront && wRoda && wGond.every(Boolean));
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HUBX = 4.8, HUBY = -99.3, RW = 50.9;       // poros & jari-jari roda (px dunia, bingkai lebar 130)
  let wheelA = 0.26;
  // ---- hiasan level (data nyata dari main.ts): sprite tumpang 'hias3'/'hias5' berbingkai sama
  // dengan bangunan (jangkar bawah-tengah = sudut depan kavling), mengikuti sprite tiap frame.
  const tierById = new Map<string, number>();
  const decor = new Map<Sprite, { sp: Sprite; tier: number }>();
  function syncDecor(): void {
    for (const [id, sp] of sprites.entityById) {
      const tier = tierById.get(id) ?? 0;
      const tex = tier >= 5 ? sheet.textures['hias5'] : tier >= 3 ? sheet.textures['hias3'] : undefined;
      let d = decor.get(sp);
      if (!tex) { if (d) { d.sp.destroy(); decor.delete(sp); } continue; }
      if (!d) {
        const o = new Sprite(tex);
        o.anchor.set(0.5, 1);
        o.eventMode = 'none';
        sprites.layer.addChild(o);
        d = { sp: o, tier };
        decor.set(sp, d);
      } else if (d.tier !== tier) { d.sp.texture = tex; d.tier = tier; }
      const k = Math.abs(sp.scale.y);              // semua sprite bangunan berbingkai tetap berskala sama (1/3 saat diam)
      d.sp.scale.set(k * (sp.scale.x < 0 ? -1 : 1), k);
      d.sp.position.set(sp.x, sp.y);
      d.sp.zIndex = sp.zIndex + 3;
      d.sp.visible = sp.visible;
      d.sp.alpha = sp.alpha;
    }
    for (const [sp, d] of decor) {
      if (sp.destroyed || !sp.parent) { d.sp.destroy(); decor.delete(sp); }
    }
  }
  function syncWheels(dt: number): void {
    if (!canSpin) return;
    if (!still) wheelA += dt * 0.2;
    for (const sp of sprites.entityById.values()) {
      if (sp.texture !== wFull && sp.texture !== wBase) continue;
      let w = wheels.get(sp);
      if (!w) {
        sp.texture = wBase;                          // skala tetap: kedua frame sama lebar
        const rig = new Container();
        rig.eventMode = 'none';
        const holder = new Container();
        holder.position.set(HUBX, HUBY);
        holder.scale.set(1, 0.866);
        const wheel = new Sprite(wRoda);
        wheel.anchor.set(0.5);
        wheel.width = wheel.height = (wRoda.width / 3) * 1.2;
        holder.addChild(wheel);
        rig.addChild(holder);
        const gond: Sprite[] = [];
        for (let k = 0; k < 12; k++) {
          const t = wGond[k % 3];
          const g = new Sprite(t);
          g.anchor.set(0.5, 0);
          g.width = (t.width / 3) * 1.2;
          g.height = (t.height / 3) * 1.2;
          rig.addChild(g);
          gond.push(g);
        }
        const front = new Sprite(wFront);
        front.anchor.set(0.5, 1);
        front.width = 130;
        front.height = 130 * (wFront.height / wFront.width);
        rig.addChild(front);
        sprites.layer.addChild(rig);
        w = { rig, wheel, gond };
        wheels.set(sp, w);
      }
      const k = Math.abs(sp.scale.y) / (130 / wFull.width);
      w.rig.position.set(sp.x, sp.y);
      w.rig.scale.set(k * (sp.scale.x < 0 ? -1 : 1), k);
      w.rig.zIndex = sp.zIndex + 1;
      w.rig.visible = sp.visible;
      w.rig.alpha = sp.alpha;
      w.wheel.rotation = -wheelA;
      w.gond.forEach((g, n) => {
        const a = wheelA + n * Math.PI / 6;
        g.position.set(HUBX + Math.cos(a) * RW, HUBY - Math.sin(a) * RW * 0.866 - 1);
      });
    }
    for (const [sp, w] of wheels) {
      if (sp.destroyed || !sp.parent) { w.rig.destroy({ children: true }); wheels.delete(sp); }
    }
  }
  const tint = createTintLayer(scene);
  const overlay = new Container();
  overlay.zIndex = 10;
  overlay.eventMode = 'none';
  const water = createWaterLife(sheet);
  let selT = 0;
  const backdrop = createBackdrop();
  const nightSky = backdrop.stars;
  // bayangan awan berarak pelan di atas kota (kedalaman & skala)
  const cloudShade = new Container();
  cloudShade.zIndex = 4;
  cloudShade.eventMode = 'none';
  const shades: Sprite[] = [];
  for (const [x, y, w, h] of [[-200, 260, 460, 190], [420, 520, 560, 220], [900, 180, 420, 170]] as const) {
    const sp = new Sprite(softGlowTexture());
    sp.anchor.set(0.5);
    sp.tint = 0x1c2f24;
    sp.alpha = 0.2;
    sp.position.set(x, y);
    sp.width = w;
    sp.height = h;
    cloudShade.addChild(sp);
    shades.push(sp);
  }
  const hoverG = new Graphics();
  hoverG.zIndex = -11;
  hoverG.eventMode = 'none';
  let hoverKey = '';
  root.addChild(
    backdrop.root,
    createTerrain(sheet),
    water.layer,
    sprites.shadows,
    hoverG,
    selection,
    sprites.layer,
    tint,
    cloudShade,
    sprites.glows,
    overlay,
  );
  nightSky.alpha = glowAlpha(scene.tint.opacity);
  // kunang-kunang di sekitar kolam, danau & sawah — ikut lapisan cahaya malam
  interface Fly { sp: Sprite; cx: number; cy: number; ph: number; r: number }
  const flies: Fly[] = [];
  for (let k = 0; k < 22; k++) {
    const home = [POND, LAKE, { u: 6, v: -2.2, ru: 1.4, rv: 1.3 }, { u: 10.8, v: 0.9, ru: 2, rv: 0.6 }][k % 4];
    const a = (hsh(k * 31 + 7, 19) % 628) / 100, rr = 0.6 + (hsh(k, 5) % 80) / 100;
    const [cx, cy] = tpos(home.u + Math.cos(a) * home.ru * rr * 1.2, home.v + Math.sin(a) * home.rv * rr * 1.2);
    const sp = glowBlob(cx, cy - 14, 9, 9, 0xe8ff9a, 0.95);
    sprites.glows.addChild(sp);
    flies.push({ sp, cx, cy: cy - 14, ph: k * 1.7, r: 8 + (hsh(k, 3) % 10) });
  }
  sprites.glows.alpha = glowAlpha(scene.tint.opacity);
  sprites.glows.visible = sprites.glows.alpha > 0.01;   // siang: lapisan cahaya tidak digambar sama sekali
  /** Pantulan bangunan (upgrade): skala dasar disimpan, dipulihkan persis. */
  interface Pulse { sp: Sprite; bx: number; by: number; t: number }
  const pulses: Pulse[] = [];
  const PULSE_DUR = 0.5;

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
    addGlow(sprites, sp, d);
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
      sprites.glows.alpha = glowAlpha(opacity);   // lampu & jendela menyala saat gelap
      sprites.glows.visible = sprites.glows.alpha > 0.01;
      nightSky.alpha = sprites.glows.alpha;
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
      addGlow(sprites, sp, s);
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
        sprites.shadowOf.get(sp)?.position.set(s.x + 12, s.y - 8);
        sprites.glowOf.get(sp)?.position.set(s.x, s.y);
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
      water.step(dt);                       // kilau air & perahu (ambience murni visual)
      syncWheels(dt);                       // bianglala berputar
      syncDecor();                          // hiasan level mengikuti bangunannya
      if (nightSky.alpha > 0.02) nightSky.alpha = sprites.glows.alpha * (0.86 + 0.14 * Math.sin(selT * 2.3));   // bintang berkelip pelan
      if (sprites.glows.visible) {
        for (const f of flies) {            // kunang-kunang melayang & berkedip
          f.sp.position.set(f.cx + Math.sin(selT * 0.7 + f.ph) * f.r, f.cy + Math.cos(selT * 0.9 + f.ph * 1.3) * f.r * 0.5);
          f.sp.alpha = 0.35 + 0.6 * Math.max(0, Math.sin(selT * 2.1 + f.ph * 2));
        }
      }
      selT += dt;                           // cincin seleksi berdenyut lembut
      selection.alpha = 0.72 + 0.28 * Math.sin(selT * 4.2);
      for (const sh of shades) {              // bayangan awan: hanya di daratan (bawah cakrawala)
        sh.x += 9 * dt;
        sh.y += 3 * dt;
        if (sh.x > SCENE_BOUNDS.x + SCENE_BOUNDS.w + 300) { sh.x = SCENE_BOUNDS.x - 300; sh.y = 150 + (Math.abs(Math.round(sh.width)) * 7) % 420; }
      }
      for (let k = spawnAnims.length - 1; k >= 0; k--) {
        const a = spawnAnims[k];
        a.t += dt;
        const x = Math.min(1, a.t / SPAWN_DUR);
        const e = 1 - Math.pow(1 - x, 3); // ease-out kubik: cepat lalu halus
        // sedikit melewati target lalu kembali (ease-out-back) — terasa "mendarat"
        const c1 = 1.9, eb = 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
        a.sp.scale.y = a.targetScaleY * (0.55 + 0.45 * eb);
        a.sp.alpha = 0.3 + 0.7 * e;
        if (x >= 1) {
          a.sp.scale.y = a.targetScaleY;
          a.sp.alpha = 1;
          spawnAnims.splice(k, 1);
        }
      }
      for (let k = pulses.length - 1; k >= 0; k--) {
        const p = pulses[k];
        p.t += dt;
        const x = Math.min(1, p.t / PULSE_DUR);
        // remas-regang teredam: lebar & tinggi berlawanan fase, jangkar bawah tetap
        const w = Math.sin(x * Math.PI * 3) * (1 - x) * 0.11;
        const sign = Math.sign(p.sp.scale.x) || 1;
        p.sp.scale.set(sign * p.bx * (1 - w * 0.6), p.by * (1 + w));
        if (x >= 1) {
          p.sp.scale.set(sign * p.bx, p.by);
          pulses.splice(k, 1);
        }
      }
    },
    night: () => sprites.glows.alpha,
    setTier(id, tier) { tierById.set(id, tier); },
    stats3d: () => ({
      wheels: wheels.size,
      decor: decor.size,
      nightWindows: sprites.glows.children.filter(c => c.children.some(ch => ch.label === 'malam')).length,
      ducks: water.ducks,
    }),
    setQuality(level) {
      cloudShade.visible = level >= 2;
      water.setShine(level >= 2);
      sprites.shadows.visible = level >= 1;
    },
    pulse(id) {
      const sp = sprites.entityById.get(id);
      if (!sp || spawnAnims.some(a => a.sp === sp)) return;
      const cur = pulses.find(p => p.sp === sp);
      if (cur) { cur.t = 0; return; }
      pulses.push({ sp, bx: Math.abs(sp.scale.x), by: sp.scale.y, t: 0 });
    },
    hover(tile) {
      const key = tile ? tile.i + ',' + tile.j : '';
      if (key === hoverKey) return;
      hoverKey = key;
      hoverG.clear();
      if (tile) {
        const [x, y] = tpos(tile.i, tile.j);
        hoverG.poly(diamond(x, y)).fill({ color: 0xfff3c4, alpha: 0.55 }).stroke({ width: 2, color: 0xf2c14e, alpha: 0.9 });
      }
    },
    topOf(id) {
      const sp = sprites.entityById.get(id);
      return sp ? { x: sp.x, y: sp.y - sp.height } : null;
    },
  };
}

/* ---------- latar (fase 9 QA visual P0-1): langit, gunung, skyline ----------
 * Pengganti "pulau melayang" fase 2: dunia menyambung sampai cakrawala
 * seperti referensi pemilik (docs/design/references/master-gameplay.png).
 * Vektor murni (tanpa aset raster baru) — bisa diganti aset ilustrasi
 * kelak tanpa mengubah kamera/petak. */
function createBackdrop(): { root: Container; stars: Graphics } {
  const B = SCENE_BOUNDS;
  const root = new Container();
  root.zIndex = -30;
  root.eventMode = 'none';
  const skyG = new Graphics();
  // bintang + bulan sabit: DI BELAKANG gunung, memudar masuk saat langit gelap
  const stars = new Graphics();
  for (let k = 0; k < 150; k++) {
    const x = B.x + (hsh(k * 17 + 3, 91) % B.w), y = -266 + (hsh(k * 29 + 5, 47) % 330);
    stars.circle(x, y, 0.8 + (hsh(k, 13) % 10) / 8).fill({ color: 0xffffff, alpha: 0.65 + (hsh(k, 7) % 4) / 10 });
  }
  stars.circle(-120, -190, 30).fill({ color: 0xfbf6dc, alpha: 1 });
  stars.circle(-108, -198, 26).fill({ color: 0x5f7396, alpha: 1 });          // sabit: bagian gelap
  stars.alpha = 0;
  let g = skyG;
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
  // matahari lembut di langit kiri
  g.circle(-120, -190, 46).fill({ color: '#fff6cf', alpha: 0.35 });
  g.circle(-120, -190, 28).fill({ color: '#fff3b8', alpha: 0.9 });
  g = new Graphics();                    // gunung vektor (cadangan bila render 3D gagal dimuat)
  const mtG = g;
  const land = new Graphics();           // bukit dekat, skyline & tanah dasar: di depan gunung
  // pegunungan hasil render 3D (tools/blender/render_backdrop.py) menggantikan gunung vektor
  const mt3d = new Sprite(Texture.EMPTY);
  mt3d.visible = false;
  root.addChild(skyG, stars, mtG, mt3d, land);
  Assets.load('gunung.webp').then((tex: Texture) => {
    if (!tex || !tex.width) return;
    mt3d.texture = tex;
    mt3d.anchor.set(0, 1);
    mt3d.width = B.w;
    mt3d.height = B.w * (tex.height / tex.width);
    mt3d.position.set(B.x, HORIZON_Y + 40);
    mt3d.visible = true;
    mtG.visible = false;
  }).catch(() => { /* tanpa berkas: gunung vektor tetap dipakai */ });

  // ---------- pegunungan berlapis (permintaan pemilik: gunung lebih megah) ----------
  // Punggung bergerigi deterministik: setiap lapis = deret puncak [x, tinggi]
  // disambung lereng dengan patahan kecil ter-seed supaya tidak seperti segitiga.
  const base = HORIZON_Y + 30;
  const ridge = (peaks: [number, number][], seed: number, rough: number): number[] => {
    const pts: number[] = [B.x, base];
    let px: number = B.x, py = HORIZON_Y - 10;
    pts.push(px, py);
    for (const [x, h] of [...peaks, [B.x + B.w, 10] as [number, number]]) {
      const ty = HORIZON_Y - h;
      const n = Math.max(2, Math.round(Math.abs(x - px) / 34));
      for (let k = 1; k <= n; k++) {
        const t = k / n;
        const j = k === n ? 0 : ((hsh(seed + Math.round(px) + k * 7, k * 13 + seed) % 100) / 100 - 0.5) * rough;
        pts.push(px + (x - px) * t, py + (ty - py) * t + j);
      }
      px = x; py = ty;
    }
    pts.push(B.x + B.w, base);
    return pts;
  };
  // lapis 1 — pegunungan sangat jauh (biru pucat, tinggi)
  g.poly(ridge([[-230, 150], [-120, 110], [-20, 190], [90, 130], [200, 170], [330, 120], [620, 140], [730, 200], [850, 150], [960, 210], [1090, 140], [1180, 170]], 3, 16)).fill('#bcd3e6');
  // lapis 2 — gunung api utama di tengah (kerucut lebar, puncak terpotong + kawah)
  const VX = 470, VH = 250;
  const cone: number[] = [VX - 380, base];
  for (let k = 0; k <= 16; k++) {                    // lereng kiri cekung (khas gunung api)
    const t = k / 16;
    cone.push(VX - 380 + 352 * t, base - (VH + base - HORIZON_Y) * Math.pow(t, 1.9) + ((hsh(k * 5, 11) % 7) - 3) * (1 - t));
  }
  cone.push(VX - 14, HORIZON_Y - VH + 6, VX + 4, HORIZON_Y - VH + 2, VX + 26, HORIZON_Y - VH + 8);   // bibir kawah
  for (let k = 16; k >= 0; k--) {
    const t = k / 16;
    cone.push(VX + 400 - 372 * t, base - (VH + base - HORIZON_Y) * Math.pow(t, 1.9) + ((hsh(k * 3, 29) % 7) - 3) * (1 - t));
  }
  cone.push(VX + 400, base);
  g.poly(cone).fill('#93b4d2');
  // sisi teduh (kanan) gunung api untuk kesan volume
  const shade: number[] = [VX + 4, HORIZON_Y - VH + 2, VX + 26, HORIZON_Y - VH + 8];
  for (let k = 16; k >= 0; k--) {
    const t = k / 16;
    shade.push(VX + 400 - 372 * t, base - (VH + base - HORIZON_Y) * Math.pow(t, 1.9));
  }
  shade.push(VX + 400, base, VX + 60, base);
  g.poly(shade).fill({ color: '#6f95b8', alpha: 0.45 });
  // salju & alur di puncak
  g.poly([VX - 62, HORIZON_Y - VH + 78, VX - 14, HORIZON_Y - VH + 6, VX + 4, HORIZON_Y - VH + 2, VX + 26, HORIZON_Y - VH + 8,
    VX + 78, HORIZON_Y - VH + 84, VX + 52, HORIZON_Y - VH + 66, VX + 34, HORIZON_Y - VH + 92, VX + 12, HORIZON_Y - VH + 60,
    VX - 8, HORIZON_Y - VH + 96, VX - 30, HORIZON_Y - VH + 62]).fill('#f4f8fb');
  // asap tipis kawah
  g.ellipse(VX + 14, HORIZON_Y - VH - 12, 20, 9).fill({ color: '#ffffff', alpha: 0.7 });
  g.ellipse(VX + 34, HORIZON_Y - VH - 26, 26, 11).fill({ color: '#ffffff', alpha: 0.5 });
  g.ellipse(VX + 62, HORIZON_Y - VH - 36, 20, 8).fill({ color: '#ffffff', alpha: 0.32 });
  // lapis 3 — pegunungan menengah kiri & kanan (biru-hijau) dengan puncak bersalju
  const midL: [number, number][] = [[-260, 120], [-170, 185], [-90, 120], [-10, 150], [70, 80], [140, 30]];
  const midR: [number, number][] = [[800, 30], [880, 120], [960, 90], [1040, 175], [1130, 110], [1200, 140]];
  g.poly(ridge(midL, 17, 12)).fill('#86b0a8');
  g.poly(ridge([[760, 0], ...midR], 23, 12)).fill('#86b0a8');
  for (const [x, h] of [[-170, 185], [1040, 175]] as const)
    g.poly([x - 22, HORIZON_Y - h + 26, x, HORIZON_Y - h, x + 24, HORIZON_Y - h + 30, x + 8, HORIZON_Y - h + 20, x - 4, HORIZON_Y - h + 32]).fill('#f1f6f8');
  // kabut tipis di kaki pegunungan
  g.rect(B.x, HORIZON_Y - 34, B.w, 34).fill({ color: '#eaf3f6', alpha: 0.42 });
  g = land;
  // lapis 4 — bukit hijau bergelombang berhutan (dekat)
  const hillPts: number[] = [B.x, base];
  for (let x = B.x; x <= B.x + B.w; x += 20)
    hillPts.push(x, HORIZON_Y - 26 - Math.sin(x * 0.011) * 16 - Math.sin(x * 0.029 + 1.3) * 9);
  hillPts.push(B.x + B.w, base);
  g.poly(hillPts).fill('#7fb86a');
  for (let x = B.x + 8; x < B.x + B.w; x += 13) {   // tajuk pepohonan di punggung bukit
    const y = HORIZON_Y - 26 - Math.sin(x * 0.011) * 16 - Math.sin(x * 0.029 + 1.3) * 9;
    const r = 5 + (hsh(x + 500, 9) % 5);
    g.circle(x, y + 1, r).fill(hsh(x, 3) % 2 ? '#6aa758' : '#74b062');
  }
  const hill2: number[] = [B.x, base];
  for (let x = B.x; x <= B.x + B.w; x += 20)
    hill2.push(x, HORIZON_Y - 4 - Math.sin(x * 0.017 + 2) * 9 - Math.sin(x * 0.041) * 5);
  hill2.push(B.x + B.w, base);
  g.poly(hill2).fill('#8fc878');

  // skyline kota generik di kaki bukit (siluet + jendela)
  const sky1 = [
    [-250, 30, 18], [-226, 22, 26], [-196, 34, 14], [-168, 26, 22], [-138, 40, 16],
    [600, 34, 20], [626, 24, 30], [662, 42, 16], [684, 30, 24], [716, 50, 18], [740, 28, 22],
    [960, 36, 18], [984, 26, 28], [1018, 44, 16],
  ] as const;
  for (const [x, h, w] of sky1) {
    // kota kecil di kejauhan: gedung rendah beratap genteng, yang tinggi beratap datar
    const y0 = HORIZON_Y - h - 6;
    g.rect(x, y0, w, h + 6).fill({ color: h > 38 ? '#c6d5df' : '#d6dbd3', alpha: 0.9 });
    if (h <= 38) g.poly([x - 2, y0, x + w / 2, y0 - 9, x + w + 2, y0]).fill({ color: '#c99b86', alpha: 0.85 });
    else g.rect(x + w * 0.3, y0 - 5, w * 0.4, 5).fill({ color: '#b8c8d3', alpha: 0.9 });
    for (let yy = y0 + 5; yy < HORIZON_Y - 8; yy += 8)
      for (let xx = x + 3; xx < x + w - 3; xx += 6) g.rect(xx, yy, 2.4, 3.2).fill({ color: '#eef4f7', alpha: 0.85 });
  }
  // tanah dasar di bawah cakrawala (petak luar digambar di atasnya)
  g.rect(B.x, HORIZON_Y - 6, B.w, B.y + B.h - HORIZON_Y + 6).fill('#a8d283');
  return { root, stars };
}

/* ---------- air yang hidup: kilau bergerak + perahu di sungai & danau ---------- */
interface WaterLife { layer: Container; step(dt: number): void; setShine(on: boolean): void; ducks: number }
function createWaterLife(sheet?: Spritesheet): WaterLife {
  const layer = new Container();
  layer.zIndex = -24;                    // di atas petak air, di bawah jembatan? (jembatan digambar di lapisan tanah -25; perahu dibatasi agar tak melintasinya)
  layer.eventMode = 'none';
  // dua set kilau bergantian menyala — memberi kesan riak tanpa memindahkan apa pun
  const shines = [new Graphics(), new Graphics()];
  for (const t of outerTiles()) {
    if (t.k !== 'water') continue;
    const h = hsh(t.i * 7, t.j * 13);
    const g = shines[h % 2];
    const ox = (h % 30) - 15, oy = ((h >> 3) % 14) - 7;
    g.moveTo(t.x + ox - 9, t.y + oy).quadraticCurveTo(t.x + ox, t.y + oy - 4, t.x + ox + 9, t.y + oy);
    if (h % 3 === 0) g.moveTo(t.x - ox - 6, t.y - oy + 8).quadraticCurveTo(t.x - ox, t.y - oy + 5, t.x - ox + 6, t.y - oy + 8);
  }
  for (const g of shines) { g.stroke({ width: 1.8, color: '#eefaff', alpha: 0.95, cap: 'round' }); layer.addChild(g); }

  // perahu vektor kecil (lambung + atap/layar) — bolak-balik di ruas air terbuka
  const boat = (sail: boolean, hull: number): Container => {
    const c = new Container();
    const g = new Graphics();
    // model 3D (render Blender) bila ada di atlas; kalau tidak, perahu vektor lama
    const tex = sheet?.textures[sail ? 'perahu' : 'perahu2'];
    if (tex) {
      g.ellipse(0, 2, 17, 5).fill({ color: 0x1f4f6b, alpha: 0.28 });
      c.addChild(g);
      const sp = new Sprite(tex);
      sp.anchor.set(0.5, sail ? 0.86 : 0.8);
      sp.width = sail ? 40 : 34;
      sp.height = sp.width * (tex.height / tex.width);
      c.addChild(sp);
      return c;
    }
    g.ellipse(0, 3, 15, 4).fill({ color: 0x1f4f6b, alpha: 0.25 });
    g.poly([-15, -3, 15, -3, 10, 4, -10, 4]).fill(hull).stroke({ width: 1, color: 0x6b4a2a });
    if (sail) { g.rect(-0.8, -24, 1.6, 21).fill(0x7a5a3a); g.poly([1, -23, 13, -6, 1, -6]).fill(0xfff7e6).stroke({ width: 0.8, color: 0xd9c9a8 }); }
    else g.rect(-7, -9, 12, 6).fill(0xf2e9d6).stroke({ width: 0.8, color: 0xc9b78f });
    c.addChild(g);
    return c;
  };
  interface Boat { c: Container; a: [number, number]; b: [number, number]; u: number; dir: 1 | -1; speed: number }
  const boats: Boat[] = [
    // sungai: di antara tepi kiri pemandangan dan jembatan (i=4), dan dari jembatan ke kanan
    { c: boat(true, 0xc9794b), a: [-7, 9], b: [3.2, 9], u: 0.75, dir: 1, speed: 0.035 },
    { c: boat(false, 0x4f8fbf), a: [4.8, 9.4], b: [14, 9.4], u: 0.25, dir: -1, speed: 0.028 },
    // danau
    { c: boat(true, 0xd2a24c), a: [9, -2.6], b: [12.2, -2.2], u: 0.4, dir: 1, speed: 0.05 },
  ];
  for (const b of boats) layer.addChild(b.c);
  // bebek berenang berkeliling di kolam (model 3D); tanpa frame atlas = tidak ada bebek
  const duckTex = sheet?.textures['bebek'];
  const ducks: { sp: Sprite; ph: number; r: number; sh: Graphics }[] = [];
  if (duckTex) {
    for (let k = 0; k < 4; k++) {
      const sh = new Graphics();
      sh.ellipse(0, 0, 6, 2.2).fill({ color: 0x1f4f6b, alpha: 0.25 });
      const sp = new Sprite(duckTex);
      sp.anchor.set(0.5, 0.85);
      sp.width = 13;
      sp.height = 13 * (duckTex.height / duckTex.width);
      layer.addChild(sh, sp);
      ducks.push({ sp, sh, ph: k * 0.55 + (k > 1 ? 2.6 : 0), r: 0.5 + (k % 2) * 0.12 });
    }
  }
  let t = 0;
  const place = (b: Boat): void => {
    const e = b.u * b.u * (3 - 2 * b.u);                // melambat di ujung lintasan
    const [x, y] = tpos(b.a[0] + (b.b[0] - b.a[0]) * e, b.a[1] + (b.b[1] - b.a[1]) * e);
    b.c.position.set(x, y + Math.sin(t * 1.7 + b.speed * 90) * 1.2);
    b.c.rotation = Math.sin(t * 1.3 + b.speed * 50) * 0.04;
    b.c.scale.x = (b.b[0] - b.a[0]) * b.dir >= 0 ? 1 : -1;
  };
  boats.forEach(place);
  return {
    layer,
    ducks: ducks.length,
    setShine(on) { for (const g of shines) g.visible = on; },
    step(dt) {
      t += dt;
      shines[0].alpha = 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(t * 1.5));
      shines[1].alpha = 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(t * 1.5 + Math.PI));
      for (const d of ducks) {              // iring-iringan bebek mengitari kolam
        const a = t * 0.16 + d.ph;
        const [x, y] = tpos(POND.u + Math.cos(a) * POND.ru * d.r, POND.v + Math.sin(a) * POND.rv * d.r);
        d.sp.position.set(x, y + Math.sin(t * 2.4 + d.ph * 3) * 0.6);
        d.sh.position.set(x, y + 1);
        // arah renang di layar: turunan x = -(sin a)·ru - (cos a)·rv (proyeksi petak)
        d.sp.scale.x = Math.abs(d.sp.scale.x) * (-Math.sin(a) * POND.ru - Math.cos(a) * POND.rv >= 0 ? 1 : -1);
      }
      for (const b of boats) {
        b.u += b.speed * b.dir * dt;
        if (b.u >= 1) { b.u = 1; b.dir = -1; } else if (b.u <= 0) { b.u = 0; b.dir = 1; }
        place(b);
      }
    },
  };
}

/* ---------- medan menyatu (perombakan "terasa nyata") ----------
 * Bukan lagi petak berlian berwarna rata: SATU hamparan rumput bertekstur,
 * jalan aspal menyambung dengan trotoar & kerb, sungai/danau/kolam bertepi
 * melengkung dengan pasir tipis dan buih, jembatan batu. Koordinat tetap
 * ruang petak (tpos linear) sehingga aktor, seleksi, dan mode bangun pas. */
const TP = (u: number, v: number): [number, number] => tpos(u, v);
const quad = (u0: number, v0: number, u1: number, v1: number): number[] =>
  [...TP(u0, v0), ...TP(u1, v0), ...TP(u1, v1), ...TP(u0, v1)];
const U0 = -17, U1 = 25;                 // rentang petak yang menutupi pemandangan
const RV0 = RIVER_J[0] - 0.5, RV1 = RIVER_J[RIVER_J.length - 1] + 0.5;
const LAKE = { u: 10.6, v: -2.4, ru: 2.7, rv: 2.3 }, POND = { u: -2.5, v: 0.5, ru: 1.15, rv: 0.95 };
const ellipsePts = (e: { u: number; v: number; ru: number; rv: number }, k: number, wob = 0): number[] => {
  const out: number[] = [];
  for (let n = 0; n < 44; n++) {
    const a = (n / 44) * Math.PI * 2;
    const w = 1 + wob * Math.sin(a * 3 + e.u) + wob * 0.6 * Math.sin(a * 5 + 1.7);
    out.push(...TP(e.u + Math.cos(a) * e.ru * k * w, e.v + Math.sin(a) * e.rv * k * w));
  }
  return out;
};

/** Tekstur rumput ubin mulus (kanvas): bercak terang/gelap lembut + helai kecil. */
function grassTexture(): Texture {
  const N = 256;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d')!;
  g.fillStyle = '#a5d27c';
  g.fillRect(0, 0, N, N);
  let seed = 11;
  const rnd = (): number => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const wrap = (fn: (x: number, y: number) => void, x: number, y: number): void => {
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) fn(x + dx, y + dy);
  };
  for (let k = 0; k < 70; k++) {
    const x = rnd() * N, y = rnd() * N, r = 14 + rnd() * 30, light = rnd() > 0.5;
    wrap((px, py) => {
      const gr = g.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, light ? 'rgba(196,232,150,.34)' : 'rgba(110,170,88,.26)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(px, py, r, r * 0.55, 0, 0, Math.PI * 2); g.fill();
    }, x, y);
  }
  g.lineCap = 'round';
  for (let k = 0; k < 260; k++) {
    const x = rnd() * N, y = rnd() * N, dark = rnd() > 0.45;
    g.strokeStyle = dark ? 'rgba(96,158,78,.5)' : 'rgba(214,240,170,.55)';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 2 - rnd() * 3); g.stroke();
  }
  const t = Texture.from(c);
  t.source.addressMode = 'repeat';
  return t;
}

function createTerrain(sheet?: Spritesheet): Container {
  const B = SCENE_BOUNDS;
  const root = new Container();
  root.zIndex = -25;
  root.eventMode = 'none';
  const grass = new TilingSprite({ texture: grassTexture(), width: B.w, height: B.y + B.h - (HORIZON_Y - 8) });
  grass.position.set(B.x, HORIZON_Y - 8);
  root.addChild(grass);
  const g = new Graphics();
  root.addChild(g);

  // halaman kota (lahan bisnis pemain): rumput sedikit lebih terang + garis kavling sangat tipis
  g.poly(quad(-0.5, -0.5, GRID - 0.5, GRID - 0.5)).fill({ color: '#c3e69a', alpha: 0.5 });
  for (let k = 0; k <= GRID; k++) {
    const a = TP(k - 0.5, -0.5), b2 = TP(k - 0.5, GRID - 0.5), c2 = TP(-0.5, k - 0.5), d2 = TP(GRID - 0.5, k - 0.5);
    g.moveTo(a[0], a[1]).lineTo(b2[0], b2[1]).moveTo(c2[0], c2[1]).lineTo(d2[0], d2[1]);
  }
  g.stroke({ width: 1, color: '#7fb062', alpha: 0.22 });

  // ---------- air ----------
  const WATER = '#62b8e3', DEEP = '#3f9fd2', SAND = '#efe2b4', WET = '#d9c98f';
  // sungai: pasir tipis di tepi jauh, tanggul batu di sisi kota
  g.poly(quad(U0, RV1 - 0.05, U1, RV1 + 0.3)).fill(SAND);
  g.poly(quad(U0, RV1 - 0.05, U1, RV1 + 0.12)).fill(WET);
  g.poly(quad(U0, RV0, U1, RV1)).fill(WATER);
  g.poly(quad(U0, RV0 + 0.75, U1, RV1 - 0.75)).fill({ color: DEEP, alpha: 0.5 });
  g.poly(quad(U0, RV0 + 1.2, U1, RV1 - 1.2)).fill({ color: DEEP, alpha: 0.35 });
  g.poly(quad(U0, RV0 - 0.14, U1, RV0 + 0.02)).fill('#cfc6b3');           // tanggul batu
  g.poly(quad(U0, RV0 + 0.02, U1, RV0 + 0.1)).fill({ color: '#2f6f93', alpha: 0.35 }); // bayangan tanggul di air
  // danau & kolam: tepi organik (pasir → basah → air → dalam)
  for (const [e, wob] of [[LAKE, 0.045], [POND, 0.05]] as const) {
    g.poly(ellipsePts(e, 1.16, wob)).fill(SAND);
    g.poly(ellipsePts(e, 1.07, wob)).fill(WET);
    g.poly(ellipsePts(e, 1, wob)).fill(WATER);
    g.poly(ellipsePts(e, 0.72, wob)).fill({ color: DEEP, alpha: 0.45 });
    g.poly(ellipsePts(e, 0.45, wob)).fill({ color: DEEP, alpha: 0.35 });
    g.poly(ellipsePts(e, 1, wob)).stroke({ width: 2, color: '#ffffff', alpha: 0.55 });  // buih tepi
  }
  // buih di tepi pasir sungai
  { const a = TP(U0, RV1 - 0.04), b2 = TP(U1, RV1 - 0.04); g.moveTo(a[0], a[1]).lineTo(b2[0], b2[1]).stroke({ width: 2, color: '#ffffff', alpha: 0.6 }); }

  // ---------- jalan: trotoar + kerb + aspal menyambung ----------
  const WALK = '#ebe5d6', CURB = '#cfc7b6', ASPH = '#aab1b7', ASPH2 = '#a2a9b0';
  const HW = 0.5, AW = 0.33;             // setengah lebar trotoar & aspal (satuan petak)
  // ruas horizontal (j=3) & vertikal (i=4); vertikal berhenti di tepi sungai (jembatan menyusul)
  g.poly(quad(U0, ROAD_J - HW, U1, ROAD_J + HW)).fill(WALK);
  g.poly(quad(ROAD_I - HW, U0, ROAD_I + HW, RV0 - 0.14)).fill(WALK);
  g.poly(quad(ROAD_I - HW, RV1 + 0.3, ROAD_I + HW, U1)).fill(WALK);
  g.poly(quad(U0, ROAD_J - AW - 0.03, U1, ROAD_J + AW + 0.03)).fill(CURB);
  g.poly(quad(ROAD_I - AW - 0.03, U0, ROAD_I + AW + 0.03, RV0 - 0.14)).fill(CURB);
  g.poly(quad(ROAD_I - AW - 0.03, RV1 + 0.3, ROAD_I + AW + 0.03, U1)).fill(CURB);
  g.poly(quad(U0, ROAD_J - AW, U1, ROAD_J + AW)).fill(ASPH);
  g.poly(quad(ROAD_I - AW, U0, ROAD_I + AW, RV0 - 0.14)).fill(ASPH);
  g.poly(quad(ROAD_I - AW, RV1 + 0.3, ROAD_I + AW, U1)).fill(ASPH);
  g.poly(quad(ROAD_I - AW, ROAD_J - AW, ROAD_I + AW, ROAD_J + AW)).fill(ASPH2);   // persimpangan
  // sambungan ubin trotoar (garis halus melintang)
  for (let u = U0; u <= U1; u += 0.5) {
    for (const v of [ROAD_J - HW, ROAD_J + AW + 0.03]) {
      const a = TP(u, v), b2 = TP(u, v + (HW - AW - 0.03));
      g.moveTo(a[0], a[1]).lineTo(b2[0], b2[1]);
    }
  }
  g.stroke({ width: 1, color: '#d6cebd', alpha: 0.7 });

  // ---------- jembatan batu (jalan i=4 menyeberangi sungai) ----------
  const bu0 = ROAD_I - 0.5, bu1 = ROAD_I + 0.5, bv0 = RV0 - 0.14, bv1 = RV1 + 0.3, lift = 9;
  const up = (pts: number[]): number[] => pts.map((n, k) => (k % 2 ? n - lift : n));
  const bridgeTex = sheet?.textures['jembatan'];   // jembatan 3D (render Blender) menggantikan versi vektor
  if (!bridgeTex) {
  // bayangan jembatan di air + dinding sisi (tebal) + pilar
  g.poly(quad(bu0 + 0.1, bv0, bu1 + 0.22, bv1)).fill({ color: '#1f5878', alpha: 0.28 });
  { const a = TP(bu1, bv0), b2 = TP(bu1, bv1); g.poly([a[0], a[1] - lift, b2[0], b2[1] - lift, b2[0], b2[1] + 2, a[0], a[1] + 2]).fill('#b3a385'); }
  for (const v of [RV0 + 0.9, RV1 - 0.9]) {
    const p = TP(bu1, v);
    g.rect(p[0] - 5, p[1] - lift + 4, 10, lift + 8).fill('#9c8c6e');
  }
  g.poly(up(quad(bu0, bv0, bu1, bv1))).fill('#e3dccb');
  g.poly(up(quad(ROAD_I - AW, bv0, ROAD_I + AW, bv1))).fill(ASPH);
  for (const u of [bu0 + 0.04, bu1 - 0.04]) {       // pagar: palang + tiang
    const a = TP(u, bv0), b2 = TP(u, bv1);
    g.moveTo(a[0], a[1] - lift - 8).lineTo(b2[0], b2[1] - lift - 8);
    for (let k = 0; k <= 8; k++) {
      const x = a[0] + (b2[0] - a[0]) * k / 8, y = a[1] + (b2[1] - a[1]) * k / 8 - lift;
      g.moveTo(x, y).lineTo(x, y - 8);
    }
  }
  g.stroke({ width: 2.2, color: '#8f7d5d', cap: 'round' });
  } else {
    g.poly(quad(bu0 + 0.1, bv0, bu1 + 0.25, bv1)).fill({ color: '#1f5878', alpha: 0.3 });   // bayangan di air
  }

  // ---------- marka jalan ----------
  const dash = (u0: number, v0: number, u1: number, v1: number, dy = 0): void => {
    const a = TP(u0, v0), b2 = TP(u1, v1);
    dashedLine(g, a[0], a[1] - dy, b2[0], b2[1] - dy, 10, 8);
  };
  dash(U0, ROAD_J, ROAD_I - 0.62, ROAD_J);
  dash(ROAD_I + 0.62, ROAD_J, U1, ROAD_J);
  dash(ROAD_I, U0, ROAD_I, ROAD_J - 0.62);
  dash(ROAD_I, ROAD_J + 0.62, ROAD_I, bv0);
  if (!bridgeTex) dash(ROAD_I, bv0, ROAD_I, bv1, lift);
  dash(ROAD_I, bv1, ROAD_I, U1);
  g.stroke({ width: 2.4, color: '#fffdf3', alpha: 0.95 });
  // zebra cross di empat mulut persimpangan
  for (const [du, dv] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
    for (let k = -2; k <= 2; k++) {
      const off = k * 0.125;
      const cu = ROAD_I + du * 0.52, cv = ROAD_J + dv * 0.52;
      const a = du ? TP(cu - 0.07, cv + off) : TP(cu + off, cv - 0.07);
      const b2 = du ? TP(cu + 0.07, cv + off) : TP(cu + off, cv + 0.07);
      g.moveTo(a[0], a[1]).lineTo(b2[0], b2[1]);
    }
  }
  g.stroke({ width: 3.2, color: '#fffdf3', alpha: 0.9 });

  // ---------- sawah berpetak: pematang, larik padi, sebagian tergenang ----------
  for (const [fu0, fv0, fu1, fv1] of FIELDS) {
    g.poly(quad(fu0 - 0.06, fv0 - 0.06, fu1 + 0.06, fv1 + 0.06)).fill('#8a9a52');       // pematang luar
    const nu = Math.max(1, Math.round((fu1 - fu0) / 0.95)), nv = Math.max(1, Math.round((fv1 - fv0) / 0.9));
    const du = (fu1 - fu0) / nu, dv = (fv1 - fv0) / nv;
    for (let a = 0; a < nu; a++) for (let b2 = 0; b2 < nv; b2++) {
      const u0 = fu0 + a * du + 0.03, v0 = fv0 + b2 * dv + 0.03, u1 = fu0 + (a + 1) * du - 0.03, v1 = fv0 + (b2 + 1) * dv - 0.03;
      const kind = hsh(a * 7 + Math.round(fu0 * 10), b2 * 11 + Math.round(fv0 * 10)) % 5;
      const fill = kind === 0 ? '#9fd3c7' : kind === 1 ? '#d9d46c' : kind === 2 ? '#a8dc6e' : '#bfe37c';
      g.poly(quad(u0, v0, u1, v1)).fill(fill);
      if (kind === 0) g.poly(quad(u0 + 0.08, v0 + 0.08, u1 - 0.3, v0 + 0.2)).fill({ color: '#ffffff', alpha: 0.35 });  // pantulan langit
      // larik padi sejajar sumbu u
      const rows = 5;
      for (let r = 1; r < rows; r++) {
        const v = v0 + (v1 - v0) * r / rows;
        const p0 = TP(u0 + 0.05, v), p1 = TP(u1 - 0.05, v);
        g.moveTo(p0[0], p0[1]).lineTo(p1[0], p1[1]);
      }
      g.stroke({ width: 1.2, color: kind === 1 ? '#b9aa3f' : kind === 0 ? '#5fae8f' : '#7fbd4d', alpha: 0.8 });
    }
  }

  // semak berbunga di rumput luar (menempel tanah)
  const pal = ['#f4b6c8', '#ffffff', '#f6d36b', '#e9a0b4'];
  for (const t of outerTiles()) {
    if (t.k !== 'grass' || inField(t.i, t.j) || hsh(t.i * 5 + 1, t.j * 3 + 2) % 100 >= 16) continue;
    for (let n = 0; n < 2; n++) {
      const hx = hsh(t.i * 11 + n, t.j * 17 - n);
      const bx = t.x + (hx % 40) - 20, by = t.y + ((hx >> 4) % 14) - 4;
      g.ellipse(bx, by + 2, 13, 5).fill({ color: '#4f7f3f', alpha: 0.28 });
      g.ellipse(bx, by - 2, 12, 7).fill('#7fb266');
      for (let k = 0; k < 5; k++) {
        const hk = hsh(hx + k, k * 7 + 3);
        g.circle(bx + (hk % 18) - 9, by - 3 - ((hk >> 3) % 6), 1.9).fill(pal[(hx + k) % pal.length]);
      }
    }
  }
  if (bridgeTex) {
    const sp = bridgeSprite(bridgeTex);
    sp.eventMode = 'none';
    root.addChild(sp);
  }
  return root;
}

/** Sprite jembatan 3D: titik asal model = pusat petak (ROAD_I, 9); bingkai render
 *  260 px dunia lebar dengan 82 px di bawah titik asal (tools/blender/render_sprites.py). */
export function bridgeSprite(tex: Texture): Sprite {
  const [x, y] = tpos(ROAD_I, 9);
  const sp = new Sprite(tex);
  sp.anchor.set(0.5, 1);
  sp.width = 260;
  sp.height = 260 * (tex.height / tex.width);
  sp.position.set(x, y + 82);
  return sp;
}

/** Tetangga NPC (bangunan warga, bukan milik pemain): di sisi jalan yang
 *  menyambung keluar papan. Tidak bisa diklik, tanpa penanda, sedikit lebih
 *  kecil & pudar supaya tak tertukar dengan bisnis pemain. */
const NPC_KEYS = ['kos', 'kios', 'warung', 'kopi', 'mini', 'gerobak', 'resto'];
/** Rumah warga 3D (render Blender): dipakai tetangga NPC bila ada di atlas,
 *  supaya lingkungan tidak tampak seperti salinan bisnis pemain. */
const NPC_HOMES = ['rumah1', 'ruko', 'rumah2', 'taman', 'rumah3', 'rumah2', 'rumah1'];
function npcAt(i: number, j: number): boolean {
  if (RIVER_J.some(r => Math.abs(j - r) <= 1)) return false;
  const besideH = (i < 0 || i >= GRID) && Math.abs(j - 3) === 1;
  const besideV = (j < 0 || j >= GRID) && Math.abs(i - 4) === 1;
  return (besideH || besideV) && hsh(i * 13 + 5, j * 29 + 3) % 100 < 46;
}

function outerDecor(homes = false): SceneSprite[] {
  const out: SceneSprite[] = [];
  for (const t of outerTiles()) {
    if (inField(t.i, t.j)) continue;               // sawah: tanpa pohon/bangunan
    if (t.k === 'grass' && npcAt(t.i, t.j)) {
      const pool = homes ? NPC_HOMES : NPC_KEYS;
      const key = pool[(((t.i * 2 + t.j * 3) % pool.length) + pool.length) % pool.length];   // tetangga berurutan selalu beda
      // menghadap jalan: sisi barat/utara jalan dibalik
      const flip = Math.abs(t.j - 3) === 1 ? t.j < 3 : t.i < 4;
      out.push({ kind: 'aset', key, x: t.x, y: t.y + TH / 2 + 4, w: homes ? 108 : 96, z: t.i + t.j + .5, flip, npc: true } as SceneSprite);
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

/* ---------- lapisan outline seleksi (di atas tanah, di bawah sprite) ---------- */
function createSelectionLayer(): Graphics {
  const g = new Graphics();
  g.zIndex = -10;
  return g;
}

/* ---------- sprite entitas & dekorasi, depth-sort i+j ---------- */

/* ---------- pohon tanpa alas ubin ----------
 * Sprite pohon bawaan berdiri di atas ubin krem (peninggalan papan petak).
 * Di atas rumput menyatu ubin itu terlihat janggal, jadi untuk TAMPILAN
 * dibuat salinan tekstur yang ubinnya dihapus: piksel terang ber-saturasi
 * rendah di 32% bagian bawah sprite (ubin + halo putih) dijadikan
 * transparan; batang (cokelat) dan rumput kecil (hijau) tetap. Aset asli
 * dan atlas tidak diubah; gagal memproses = pakai tekstur asli. */
const TREE_KEYS = new Set(['pohon1', 'pohon2', 'pohon3', 'kelapa']);
const cleanedTrees = new Map<string, Texture>();
function treeTexture(sheet: Spritesheet, key: string): Texture | null {
  if (!TREE_KEYS.has(key)) return null;
  // pohon hasil render 3D (meta.s3d) tidak punya ubin krem — pakai apa adanya
  if (((sheet.data.meta as unknown as { s3d?: string[] }).s3d ?? []).includes(key)) return null;
  const hit = cleanedTrees.get(key);
  if (hit) return hit;
  try {
    const tex = sheet.textures[key];
    const src = tex.source.resource as CanvasImageSource | undefined;
    if (!tex || !src) return null;
    const { x, y, width: w, height: h } = tex.frame;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(src, x, y, w, h, 0, 0, w, h);
    const img = g.getImageData(0, 0, w, h), d = img.data, y0 = Math.floor(h * 0.68);
    for (let py = y0; py < h; py++) {
      for (let px = 0; px < w; px++) {
        const k = (py * w + px) * 4, r = d[k], gg = d[k + 1], b = d[k + 2];
        const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
        // ubin/halo: terang & nyaris netral. Batang cokelat dan daun hijau lebih jenuh/gelap.
        if (mx > 150 && mx - mn < 46) d[k + 3] = 0;
        else if (mx > 120 && mx - mn < 30) d[k + 3] = Math.round(d[k + 3] * 0.35);
      }
    }
    g.putImageData(img, 0, 0);
    const out = Texture.from(c);
    cleanedTrees.set(key, out);
    return out;
  } catch {
    return null;
  }
}

/** Buat satu sprite dari model (aturan sama untuk scene awal & konstruksi baru). */
function makeSprite(s: SceneSprite, sheet: Spritesheet): Sprite {
  const tex = treeTexture(sheet, s.key) ?? sheet.textures[s.key];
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
  shadowOf: Map<Sprite, Sprite>;
  /** Game feel — cahaya hangat lampu jalan & bangunan, tampak saat gelap. */
  glows: Container;
  glowOf: Map<Sprite, Container>;
  trees: TreeRef[];
  /** Dekorasi per petak (fase 5) — dibuang saat petak dibangun/dipakai. */
  decorByTile: Map<string, Sprite>;
  /** Sprite entitas per id (fase 5 pindah/rotasi/jual — tanpa rebuild). */
  entityById: Map<string, Sprite>;
}

/** Bayangan lembut bertepi kabur di kaki sprite, jatuh ke kanan-bawah
 *  (arah cahaya konsisten); lampu tidak berbayang. */
function addShadow(L: SpriteLayer, sp: Sprite, s: SceneSprite): void {
  if (s.kind === 'lampu') return;
  const tree = s.kind === 'pohon';
  const g = new Sprite(softGlowTexture());
  g.anchor.set(0.5);
  g.tint = 0x16301a;
  g.alpha = tree ? 0.34 : 0.4;
  g.width = s.w * (tree ? 0.95 : 1.25);
  g.height = s.w * (tree ? 0.34 : 0.46);
  g.position.set(sp.x + (tree ? 7 : 12), sp.y - (tree ? 2 : 8));
  g.eventMode = 'none';
  L.shadows.addChild(g);
  L.shadowOf.set(sp, g);
}
function dropShadow(L: SpriteLayer, sp: Sprite): void {
  const g = L.shadowOf.get(sp);
  if (g) {
    L.shadows.removeChild(g);
    g.destroy();
    L.shadowOf.delete(sp);
  }
  const gl = L.glowOf.get(sp);
  if (gl) {
    L.glows.removeChild(gl);
    gl.destroy({ children: true });
    L.glowOf.delete(sp);
  }
}

/** Alpha lapisan cahaya dari gelapnya tint malam (0 siang → 1 malam). */
const glowAlpha = (tintOpacity: number): number => Math.max(0, Math.min(1, (tintOpacity - 0.08) * 3.4));

/** Tekstur gradasi radial lembut (putih → transparan), dibuat sekali. */
let glowTex: Texture | null = null;
export function softGlowTexture(): Texture {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  glowTex = Texture.from(c);
  return glowTex;
}
function glowBlob(x: number, y: number, w: number, h: number, color: number, alpha: number): Sprite {
  const sp = new Sprite(softGlowTexture());
  sp.anchor.set(0.5);
  sp.position.set(x, y);
  sp.width = w;
  sp.height = h;
  sp.tint = color;
  sp.alpha = alpha;
  sp.blendMode = 'add';
  return sp;
}

/** Cahaya hangat saat gelap: lampu jalan = pendar di kepala tiang + kolam
 *  cahaya di tanah; bangunan = pendar jendela lembut + cahaya depan pintu.
 *  Gradasi radial halus (bukan cincin), intensitas rendah supaya sprite
 *  tidak "terbakar". */
let glowSheet: Spritesheet | null = null;
function addGlow(L: SpriteLayer, sp: Sprite, s: SceneSprite): void {
  const lamp = s.kind === 'lampu' && s.key === 'lampu';
  const bld = s.kind === 'biz' || s.kind === 'aset';
  if (!lamp && !bld) return;
  if (bld && s.key === 'lahan') return;          // kebun tidak berlampu
  const g = new Container();
  if (lamp) {
    g.addChild(glowBlob(0, -sp.height + 7, 54, 54, 0xffe7a3, 0.75));
    g.addChild(glowBlob(0, -1, 86, 34, 0xffdf9a, 0.42));
  } else {
    const h = sp.height;
    g.addChild(glowBlob(0, -h * 0.34, s.w * 0.95, h * 0.75, 0xffcf7a, 0.5));
    g.addChild(glowBlob(6, 2, s.w * 1.15, s.w * 0.42, 0xffdc96, 0.62));
    // jendela & papan neon menyala: lintasan malam render 3D (hanya kaca/benda berpendar)
    const nt = glowSheet?.textures[s.key + '_malam'];
    if (nt) {
      const win = new Sprite(nt);
      win.label = 'malam';
      win.anchor.set(0.5, 1);
      win.width = s.w;
      win.height = s.w * (nt.height / nt.width);
      if (s.flip) win.scale.x *= -1;
      g.addChild(win);
    }
  }
  g.position.set(sp.x, sp.y);
  g.eventMode = 'none';
  L.glows.addChild(g);
  L.glowOf.set(sp, g);
}

function createSpriteLayer(scene: CitySceneModel, sheet: Spritesheet): SpriteLayer {
  glowSheet = sheet;
  const layer = new Container();
  layer.sortableChildren = true;
  layer.zIndex = 0;
  const trees: TreeRef[] = [];
  const decorByTile = new Map<string, Sprite>();
  const entityById = new Map<string, Sprite>();
  const shadows = new Container();
  shadows.zIndex = -15;                 // di atas tanah (-20/-25), di bawah seleksi (-10)
  shadows.eventMode = 'none';
  const glows = new Container();
  glows.zIndex = 6;                     // di atas tint malam (5), di bawah penanda (9)
  glows.eventMode = 'none';
  const L = { layer, trees, decorByTile, entityById, shadows, shadowOf: new Map<Sprite, Sprite>(), glows, glowOf: new Map<Sprite, Container>() } as SpriteLayer;
  for (const s of scene.sprites) {
    const sp = makeSprite(s, sheet);
    layer.addChild(sp);
    addShadow(L, sp, s);
    addGlow(L, sp, s);
    if (s.kind === 'pohon') trees.push({ sp, ph: (sp.x * 0.013 + sp.y * 0.007) % 6.283 });
    if ((s.kind === 'pohon' || s.kind === 'lampu') && s.tile)
      decorByTile.set(s.tile.i + ',' + s.tile.j, sp);
    if ((s.kind === 'biz' || s.kind === 'aset') && s.id)
      entityById.set(s.id, sp);
  }
  // fase 9 QA visual P0-1 — dekorasi pemandangan di luar papan (bukan
  // bagian model scene/save; tak bisa diklik, tak memengaruhi paritas).
  for (const d of outerDecor(!!sheet.textures['rumah1'])) {
    const sp = makeSprite(d, sheet);
    sp.eventMode = 'none';
    sp.cursor = 'default';
    layer.addChild(sp);
    addShadow(L, sp, d);
    addGlow(L, sp, d);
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
