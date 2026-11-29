// Fase 2 — kamera dunia: pixi-viewport (drag, wheel zoom ke arah pointer,
// clamp batas dunia & zoom). Padanan applyWorldCamera legacy (game.js
// baris 886-891: zoom 0.8–2.5, dunia tak boleh hilang dari layar).
import type { Application } from 'pixi.js';
import { Viewport, type ClickedEvent } from 'pixi-viewport';
import { tileFromPoint } from '../../ts/world';
import { WORLD_H, WORLD_W } from './cityStage';

/** Batas zoom legacy: 0.8×–2.5×. */
export const ZOOM_MIN = 0.8;
export const ZOOM_MAX = 2.5;

export interface CityCamera {
  viewport: Viewport;
  /** Ikuti ukuran layar (fullscreen shell), dunia tetap 900×640. */
  resize(w: number, h: number): void;
  /** Petak dari klik terakhir — null kalau di luar grid. */
  onTileClick(cb: (tile: { i: number; j: number } | null) => void): void;
  /** Petak dari pointer bergerak (ghost mode bangun fase 5) — null di luar grid. */
  onTileHover(cb: (tile: { i: number; j: number } | null) => void): void;
}

export function createCamera(app: Application): CityCamera {
  const sw = app.renderer.width / app.renderer.resolution;
  const sh = app.renderer.height / app.renderer.resolution;
  const viewport = new Viewport({
    events: app.renderer.events,
    screenWidth: sw,
    screenHeight: sh,
    worldWidth: WORLD_W,
    worldHeight: WORLD_H,
    passiveWheel: false, // cegah scroll halaman saat zoom di shell fullscreen
  });
  viewport
    .drag()
    .wheel({ percent: 0.1 }) // zoom mengarah ke posisi pointer (default center=null)
    .clamp({ direction: 'all', underflow: 'center' })
    .clampZoom({ minScale: ZOOM_MIN, maxScale: ZOOM_MAX });
  viewport.moveCenter(WORLD_W / 2, WORLD_H / 2);

  return {
    viewport,
    resize(w, h) { viewport.resize(w, h, WORLD_W, WORLD_H); },
    onTileClick(cb) {
      // Seleksi berbasis petak — padanan tileFromEvent legacy (v2.js baris 188).
      viewport.on('clicked', (e: ClickedEvent) => cb(tileFromPoint(e.world.x, e.world.y)));
    },
    onTileHover(cb) {
      // ghost mode bangun: posisi layar → koordinat dunia → petak.
      viewport.on('pointermove', e => {
        const w = viewport.toWorld(e.global.x, e.global.y);
        cb(tileFromPoint(w.x, w.y));
      });
    },
  };
}
