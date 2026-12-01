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
import { HORIZON_Y, SCENE_BOUNDS, WORLD_H, WORLD_W } from './cityStage';

/** Batas zoom legacy: 0.8×–2.5×. Fase 9 (QA visual P0-1/P0-2): batas
 *  BAWAH efektif = skala yang menutup layar dengan SCENE_BOUNDS (tak pernah
 *  ada ruang kosong di luar dunia) — selalu ≥ ZOOM_MIN. */
export const ZOOM_MIN = 0.8;
export const ZOOM_MAX = 2.5;

/** Skala minimum supaya pemandangan menutup seluruh layar w×h. */
export function coverScale(w: number, h: number): number {
  return Math.max(ZOOM_MIN, w / SCENE_BOUNDS.w, h / SCENE_BOUNDS.h);
}

/** Skala awal/"rumah" (P0-2): papan kota terbaca besar — tinggi layar
 *  memuat ±600 px dunia (bangunan milik ±120–150 px di desktop 1536×864; petak bawah tetap bisa diklik di atas bar aksi),
 *  tidak pernah di bawah skala penutup, tidak melewati ZOOM_MAX. */
export function homeScale(w: number, h: number): number {
  // layar potret sempit (HP): batasi agar ±330 px dunia muat melebar —
  // gerombol bangunan utuh dengan sedikit ruang (bangunan tetap ≥90 px).
  const want = Math.min(Math.max(h / 600, w / 1150), w / 330);
  return Math.min(Math.max(ZOOM_MAX, coverScale(w, h)), Math.max(coverScale(w, h), want));
}

export interface CityCamera {
  viewport: Viewport;
  /** Ikuti ukuran layar (fullscreen shell), dunia tetap 900×640. */
  resize(w: number, h: number): void;
  /** Fase 9 — titik fokus "rumah" kamera (pusat bangunan milik pemain). */
  setHome(x: number, y: number): void;
  /** Fase 9 — kembali ke tampilan rumah (skala homeScale, pusat setHome);
   *  time 0 = langsung tanpa animasi. */
  goHome(time?: number): void;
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
  // ukuran 0 (layout belum mapan) → pakai ukuran jendela sebagai tebakan awal
  const sw = app.renderer.width / app.renderer.resolution || window.innerWidth;
  const sh = app.renderer.height / app.renderer.resolution || window.innerHeight;
  const viewport = new Viewport({
    events: app.renderer.events,
    screenWidth: sw,
    screenHeight: sh,
    worldWidth: WORLD_W,
    worldHeight: WORLD_H,
    passiveWheel: false, // cegah scroll halaman saat zoom di shell fullscreen
  });
  const B = SCENE_BOUNDS;
  const clampOpts = { left: B.x, right: B.x + B.w, top: B.y, bottom: B.y + B.h, underflow: 'center' as const };
  let home = { x: WORLD_W / 2, y: WORLD_H / 2 - 20 };
  /** Pemain sudah menggerakkan kamera sendiri? Sebelum itu, resize (rotasi
   *  layar / viewport seluler yang baru mapan setelah boot) kembali ke
   *  tampilan rumah supaya zoom dihitung dari ukuran layar yang benar. */
  let touched = false;
  viewport
    .drag()
    .pinch()                                    // fase 8: zoom dua jari (sentuh)
    .wheel({ percent: 0.1 }) // zoom mengarah ke posisi pointer (default center=null)
    .decelerate()                               // fase 8: inersia lepas seret
    .clamp(clampOpts)
    .clampZoom({ minScale: coverScale(sw, sh), maxScale: Math.max(ZOOM_MAX, coverScale(sw, sh)) });
  viewport.setZoom(homeScale(sw, sh), true);
  viewport.moveCenter(home.x, home.y);
  for (const ev of ['drag-start', 'pinch-start', 'wheel'] as const) viewport.on(ev, () => { touched = true; });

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
    resize(w, h) {
      viewport.resize(w, h, WORLD_W, WORLD_H);
      viewport.clampZoom({ minScale: coverScale(w, h), maxScale: Math.max(ZOOM_MAX, coverScale(w, h)) });
      if (viewport.scale.x < coverScale(w, h)) viewport.setZoom(coverScale(w, h), true);
      if (!touched) this.goHome(0);
    },
    setHome(x, y) { home = { x, y }; },
    goHome(time = 300) {
      const s = homeScale(viewport.screenWidth, viewport.screenHeight);
      // cakrawala (langit/gunung) tampil ±22% dari atas, seperti referensi;
      // pusat tak pernah lebih rendah dari titik fokus bangunan milik.
      const viewH = viewport.screenHeight / s;
      // cakrawala ±34% dari atas: pegunungan terlihat megah di belakang kota
      const frac = viewport.screenHeight > viewport.screenWidth * 1.3 ? 0.27 : 0.30;   // potret: kota lebih dominan
      const y = Math.min(home.y, HORIZON_Y - frac * viewH + viewH / 2);
      if (time <= 0) {
        viewport.setZoom(s, true);
        viewport.moveCenter(home.x, y);
        return;
      }
      viewport.animate({ time, ease: 'easeInOutSine', position: { x: home.x, y }, scale: s });
    },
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
      touched = true;
      // clamp tetap dijalankan plugin pada update berikutnya — batas
      // dunia tak pernah terobos menetap (underflow center).
      viewport.moveCenter(st.x, st.y);
      return true;
    },
    keysHeld: keyState,
    setDblMs(n: number) { dblMs = n > 0 ? n : DBL_MS; },
  };
}
