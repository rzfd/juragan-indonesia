// Fase 3 — ambience hidup di atas SATU jam animasi delta-time (ticker
// main.ts): hujan bergerak (menggantikan placeholder statis fase 2 —
// KNOWN-ISSUES #16), awan berarak pelan, pohon berayun halus. Semua
// layer non-hitable supaya kamera tetap menerima seluruh input.
import { Container, Graphics, type Container as PContainer } from 'pixi.js';
import { WORLD_H, WORLD_W, type TreeRef } from './cityStage';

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

interface Cloud { c: Graphics; vx: number }

export function createAmbience(): Ambience {
  const overlay = new Container();
  overlay.eventMode = 'none';

  // hujan
  const rainC = new Container();
  rainC.eventMode = 'none';
  rainC.visible = false;
  const rg = new Graphics();
  const tilt = Math.tan((18 * Math.PI) / 180);
  for (let x = -60; x < WORLD_W + 60; x += RAIN_TILE) {
    for (let y = -RAIN_TILE * 2; y < WORLD_H + RAIN_TILE * 2; y += RAIN_TILE) {
      rg.moveTo(x, y).lineTo(x + RAIN_TILE * tilt, y + RAIN_TILE);
    }
  }
  rg.stroke({ width: 1.6, color: '#9fb8d6', alpha: 0.55 });
  rainC.addChild(rg);

  // awan: elips lembut berarak + wrap (subtle, 3 buah)
  const clouds: Cloud[] = [];
  const cloudDefs: [number, number, number, number, number][] = [
    [140, 92, 120, 34, .5],
    [470, 70, 150, 40, .42],
    [760, 112, 100, 28, .48],
  ];
  for (const [x, y, rx, ry, a] of cloudDefs) {
    const c = new Graphics();
    c.ellipse(0, 0, rx, ry).fill({ color: '#ffffff', alpha: a });
    c.ellipse(rx * 0.45, ry * 0.35, rx * 0.55, ry * 0.6).fill({ color: '#ffffff', alpha: a * 0.8 });
    c.position.set(x, y);
    c.eventMode = 'none';
    clouds.push({ c, vx: 4 + (x % 17) });
  }

  overlay.addChild(clouds[0].c, clouds[1].c, clouds[2].c, rainC);

  let t = 0;
  return {
    overlay,
    update(dt, rain, trees) {
      t += dt;
      rainC.visible = rain;
      rainC.position.y = (t * RAIN_SPEED) % RAIN_TILE;
      for (const cl of clouds) {
        cl.c.x += cl.vx * dt;
        if (cl.c.x - 200 > WORLD_W) cl.c.x = -200;
      }
      for (const tr of trees) tr.sp.rotation = Math.sin(t * 0.9 + tr.ph) * 0.025;
    },
    rainOffset: () => rainC.position.y,
    rainDist: () => t * RAIN_SPEED,
  };
}
