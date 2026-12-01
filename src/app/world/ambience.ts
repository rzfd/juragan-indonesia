// Fase 3 — ambience hidup di atas SATU jam animasi delta-time (ticker
// main.ts): hujan bergerak (menggantikan placeholder statis fase 2 —
// KNOWN-ISSUES #16), awan berarak pelan, pohon berayun halus. Semua
// layer non-hitable supaya kamera tetap menerima seluruh input.
import { Container, Graphics, Sprite, type Container as PContainer, type Spritesheet } from 'pixi.js';
import { SCENE_BOUNDS, type TreeRef } from './cityStage';

export interface Ambience {
  /** Dipasang ke stage.overlay (zIndex atas). */
  overlay: PContainer;
  update(dt: number, rain: boolean, trees: TreeRef[]): void;
  /** Offset vertikal pola hujan (fase modulo tile — bisa "melompat" kecil
   *  saat sampel uji ter-alias dengan periode wrap; jangan uji gerak dari ini). */
  rainOffset(): number;
  /** Jarak hujan akumulatif tak terbungkus (px, monotonik) — untuk uji gerak. */
  rainDist(): number;
}

/** Pola hujan: garis miring 18° tiap 24 px (padanan pattern legacy), tile
 *  vertikal 24 px digeser turun 130 px/dtk — wrap mulus tanpa rebuild. */
const RAIN_SPEED = 130;
const RAIN_TILE = 24;

interface Cloud { c: Container; vx: number }

export function createAmbience(sheet?: Spritesheet): Ambience {
  const overlay = new Container();
  overlay.eventMode = 'none';

  // hujan
  const rainC = new Container();
  rainC.eventMode = 'none';
  rainC.visible = false;
  const rg = new Graphics();
  const tilt = Math.tan((18 * Math.PI) / 180);
  const B = SCENE_BOUNDS;   // fase 9 — hujan menutupi seluruh pemandangan
  for (let x = B.x - 60; x < B.x + B.w + 60; x += RAIN_TILE) {
    for (let y = B.y - RAIN_TILE * 2; y < B.y + B.h + RAIN_TILE * 2; y += RAIN_TILE) {
      rg.moveTo(x, y).lineTo(x + RAIN_TILE * tilt, y + RAIN_TILE);
    }
  }
  rg.stroke({ width: 1.6, color: '#9fb8d6', alpha: 0.55 });
  rainC.addChild(rg);

  // awan: gumpalan lembut berarak + wrap. Fase 9 (QA visual P0-1): awan
  // hidup di LANGIT di atas cakrawala, bukan elips datar di atas tanah.
  const clouds: Cloud[] = [];
  const cloudDefs: [number, number, number, number, number][] = [
    [-120, -150, 70, 18, .85],
    [260, -212, 90, 22, .8],
    [640, -128, 64, 16, .85],
    [980, -190, 80, 20, .8],
  ];
  for (const [x, y, rx, ry, a] of cloudDefs) {
    // awan gumpal 3D (render Blender) bila ada di atlas; kalau tidak, elips vektor lama
    const tex = sheet?.textures['awan' + (1 + clouds.length % 3)];
    if (tex) {
      const sp = new Sprite(tex);
      sp.anchor.set(0.5);
      sp.width = rx * 2.3;
      sp.height = sp.width * (tex.height / tex.width);
      sp.alpha = Math.min(1, a + 0.1);
      sp.position.set(x, y);
      sp.eventMode = 'none';
      clouds.push({ c: sp, vx: 4 + (x % 17) });
      continue;
    }
    const c = new Graphics();
    c.ellipse(0, 0, rx, ry).fill({ color: '#ffffff', alpha: a });
    c.ellipse(-rx * 0.35, -ry * 0.55, rx * 0.45, ry * 0.85).fill({ color: '#ffffff', alpha: a });
    c.ellipse(rx * 0.25, -ry * 0.75, rx * 0.4, ry * 0.9).fill({ color: '#ffffff', alpha: a });
    c.position.set(x, y);
    c.eventMode = 'none';
    clouds.push({ c, vx: 4 + (x % 17) });
  }

  // burung melintas di langit (game feel): kawanan kecil "v" mengepak,
  // terbang dari kiri ke kanan lalu muncul lagi beberapa saat kemudian.
  const birds = new Container();
  birds.eventMode = 'none';
  const wings: Graphics[] = [];
  for (const [bx, by] of [[0, 0], [-16, 8], [-30, -4], [-44, 12], [-22, 20]] as const) {
    const w = new Graphics();
    w.moveTo(-6, -2).quadraticCurveTo(-3, -5, 0, 0).quadraticCurveTo(3, -5, 6, -2).stroke({ width: 1.8, color: '#4b5a66', cap: 'round' });
    w.position.set(bx, by);
    birds.addChild(w);
    wings.push(w);
  }
  birds.position.set(B.x - 80, -60);
  let birdWait = 6;

  overlay.addChild(...clouds.map(cl => cl.c), birds, rainC);

  let t = 0;
  return {
    overlay,
    update(dt, rain, trees) {
      t += dt;
      rainC.visible = rain;
      rainC.position.y = (t * RAIN_SPEED) % RAIN_TILE;
      for (const cl of clouds) {
        cl.c.x += cl.vx * dt;
        if (cl.c.x - 200 > B.x + B.w) cl.c.x = B.x - 200;
      }
      for (const tr of trees) tr.sp.rotation = Math.sin(t * 0.9 + tr.ph) * 0.025;
      // burung: tidak terbang saat hujan; jeda acak-tetap antar lintasan
      if (birdWait > 0) {
        birdWait -= dt;
        birds.visible = false;
        if (birdWait <= 0 && !rain) { birds.x = B.x - 80; birds.y = -170 + ((t * 37) % 110); birds.visible = true; }
        else if (birdWait <= 0) birdWait = 5;
      } else {
        birds.visible = true;
        birds.x += 46 * dt;
        birds.y += Math.sin(t * 0.7) * 4 * dt;
        wings.forEach((w, k) => { w.scale.y = 0.35 + 0.65 * Math.abs(Math.sin(t * 7 + k)); });
        if (birds.x > B.x + B.w + 80) birdWait = 14;
      }
    },
    rainOffset: () => rainC.position.y,
    rainDist: () => t * RAIN_SPEED,
  };
}
