// Fase 2 — kamera dunia: pixi-viewport (drag, wheel zoom ke arah pointer,
// clamp batas dunia & zoom). Padanan applyWorldCamera legacy (game.js
// baris 886-891: zoom 0.8–2.5, dunia tak boleh hilang dari layar).
// Fase 8 subsistem 2 — input spec §Camera and world LENGKAP: pinch sentuh
// (dua jari), inersia (decelerate lepas seret), WASD/panah (keadaan tombol
// murni src/ts/camerainput.ts + langkah per frame dari SATU ticker main),
// klik-ganda/ketuk-ganda → fokus (deteksi jendela+radius murni, seragam
// untuk mouse & sentuh lewat event 'clicked'). Batas dunia tetap dijaga
// plugin clamp; zoom tetap dijepit clampZoom 0.8–2.5.
import type { Application } from 'pixi.js';
import { Viewport, type ClickedEvent } from 'pixi-viewport';
import { tileFromPoint } from '../../ts/world';
import { DBL_MS, dblTapHit, KEY_OF, keyPanStep, type KeyState, type TapMark } from '../../ts/camerainput';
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
  /**
   * Fase 8 — petak + titik dunia dari klik-GANDA/ketuk-GANDA (fokus).
   * Dipanggil SETELAH onTileClick (klik pertama tetap seleksi biasa).
   */
  onTileDouble(cb: (tile: { i: number; j: number } | null, world: { x: number; y: number }) => void): void;
  /**
   * Fase 8 — langkah WASD/panah dari SATU ticker (dt detik): menggeser
   * pusat kamera konstan KEY_PAN_SPEED×dt; true bila kamera benar-benar
   * bergerak frame ini (→ pemanggil menyegarkan minimap + tutorial).
   */
  stepKeys(dt: number): boolean;
  /** Fase 8 — tombol yang sedang ditahan (diagnostik uji). */
  keysHeld(): KeyState;
  /**
   * Fase 8 — tuas UJI jendela klik-ganda (default DBL_MS 350 produksi):
   * lingkungan uji headless tersendat 400–1000 ms per macro-task
   * (dblclick nyata terukur 508–795 ms) sehingga wiring klik-ganda diuji
   * dengan jendela yang diperlepas; konstanta produksi diuji node.
   * Pemain nyata selalu memakai default.
   */
  setDblMs(n: number): void;
}

/** true bila target event adalah kontrol formulir (mengetik w/a/s/d di
 *  kolom input TIDAK boleh menggeser kamera — gerbang/profil/pencarian).
 *  TOMBOL sengaja TIDAK dikecualikan: tombol yang ter-fokus pasca klik
 *  tetap memicu keydown pada dirinya dan WASD harus tetap hidup. */
function inFormTarget(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el || !el.tagName) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

export function createCamera(app: Application, opts: { dblMs?: number } = {}): CityCamera {
  let dblMs = opts.dblMs ?? DBL_MS;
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
    .pinch()                                    // fase 8: zoom dua jari (sentuh)
    .wheel({ percent: 0.1 }) // zoom mengarah ke posisi pointer (default center=null)
    .decelerate()                               // fase 8: inersia lepas seret
    .clamp({ direction: 'all', underflow: 'center' })
    .clampZoom({ minScale: ZOOM_MIN, maxScale: ZOOM_MAX });
  viewport.moveCenter(WORLD_W / 2, WORLD_H / 2);

  /* ---------- fase 8: WASD/panah (keadaan tombol → langkah ticker) ----------
   * keydown/keyup hanya MENANDAI keadaan (Set), gerakan terjadi di
   * stepKeys(dt) yang dipanggil dari SATU ticker main.ts — ekonomi/aktor/
   * kamera tetap satu jam (spec §Architecture). Mengetik di kontrol
   * formulir diabaikan; blur jendela mengosongkan tanda (tombol tak
   * boleh "nyangkut" saat berpindah tab). */
  const held = new Set<string>();
  document.addEventListener('keydown', ev => {
    if (inFormTarget(ev.target)) return;
    const k = KEY_OF[ev.key.toLowerCase()];
    if (k) held.add(ev.key.toLowerCase());
  });
  document.addEventListener('keyup', ev => held.delete(ev.key.toLowerCase()));
  window.addEventListener('blur', () => held.clear());
  const keyState = (): KeyState => {
    const s: KeyState = {};
    for (const raw of held) {
      const k = KEY_OF[raw];
      if (k) s[k] = true;
    }
    return s;
  };

  /* ---------- fase 8: klik-ganda/ketuk-ganda → fokus ----------
   * Deteksi di atas event 'clicked' pixi-viewport (berlaku seragam untuk
   * mouse klik & sentuh ketuk — tanpa bergantung dblclick native yang
   * tidak jalan untuk sentuh): klik pertama tetap jalur seleksi biasa,
   * klik kedua dalam DBL_MS + DBL_DIST → callback fokus. */
  let lastTap: TapMark | null = null;
  let doubleCb: ((tile: { i: number; j: number } | null, world: { x: number; y: number }) => void) | null = null;
  let clickCb: ((tile: { i: number; j: number } | null) => void) | null = null;
  viewport.on('clicked', (e: ClickedEvent) => {
    if (clickCb) clickCb(tileFromPoint(e.world.x, e.world.y));
    const hit = dblTapHit(lastTap, performance.now(), e.screen.x, e.screen.y, dblMs);
    lastTap = hit.mark;
    if (hit.dbl && doubleCb) doubleCb(tileFromPoint(e.world.x, e.world.y), { x: e.world.x, y: e.world.y });
  });

  return {
    viewport,
    resize(w, h) { viewport.resize(w, h, WORLD_W, WORLD_H); },
    onTileClick(cb) { clickCb = cb; },
    onTileHover(cb) {
      // ghost mode bangun: posisi layar → koordinat dunia → petak.
      viewport.on('pointermove', e => {
        const w = viewport.toWorld(e.global.x, e.global.y);
        cb(tileFromPoint(w.x, w.y));
      });
    },
    onTileDouble(cb) { doubleCb = cb; },
    stepKeys(dt) {
      const c = viewport.center;
      const st = keyPanStep(c.x, c.y, keyState(), dt);
      if (!st.moved) return false;
      // clamp tetap dijalankan plugin pada update berikutnya — batas
      // dunia tak pernah terobos menetap (underflow center).
      viewport.moveCenter(st.x, st.y);
      return true;
    },
    keysHeld: keyState,
    setDblMs(n: number) { dblMs = n > 0 ? n : DBL_MS; },
  };
}
