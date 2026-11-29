// Fase 5 (subsistem 1: konstruksi) — mesin status mode bangun dunia v3.
// Satu tempat untuk: masuk/keluar mode, pilih tipe (katalog panel Bangun),
// hover ghost (buildLayer), klik petak → konfirmasi, charge atomik
// (src/ts/build.ts — rumus legacy), lalu pembaruan model scene + stage
// TANPA rebuild penuh (tempatkan sprite + buang dekorasi petak itu).
// Padanan perilaku legacy vKota/kconfirm (v2.js 171-217, game.js 716):
// - mode tetap aktif setelah bangun sukses (kconfirm tidak keluar mode);
// - klik petak lain saat konfirmasi memindahkan target;
// - pembatalan gratis: tidak ada charge, state tak tersentuh.
// DOM hanya disegarkan saat EVENT (pick/pending/cancel/confirm/msg),
// bukan per pointermove — ghost mengambang di lapisan Pixi.
import type { Biz, BizId, CityId, SaveState } from '../ts/types';
import { BUILD_ENERGY, REASON_TEXT, buildBiz, canAfford, placeReason, type BuildReason, type BuildUIState } from '../ts/build';
import { entitySprite, type CitySceneModel, type SceneSprite } from '../ts/world';
import type { CityStage } from './world/cityStage';
import type { BuildLayer } from './world/buildLayer';

export interface BuildModeDeps {
  state: SaveState;
  city: CityId;
  scene: CitySceneModel;
  stage: CityStage;
  build: BuildLayer;
  /** Segarkan panel Bangun — pemanggil memutuskan (no-op bila seksi lain terbuka). */
  refreshPanel(): void;
  /** Bangunan selesai ditempatkan: main.ts memilih entitas, menyimpan, memperbarui HUD/minimap. */
  onPlaced(b: Biz, sp: SceneSprite): void;
}

export interface BuildMode {
  /** Masuk mode bangun (grid menyala) — tanpa tipe, mirip tombol Bangun legacy. */
  enter(): void;
  /** Keluar mode — gratis, ghost/grid/hilang, pending dibatalkan tanpa biaya. */
  exit(): void;
  /** Pilih/ganti tipe; tipe sama = toggle mati (batal gratis). */
  pickType(t: BizId): void;
  /** Pointer bergerak di dunia (null = keluar kanvas). */
  hoverTile(tile: { i: number; j: number } | null): void;
  /** Klik petak: tanpa tipe → pesan; petak tak valid → alasan; valid → konfirmasi. */
  clickTile(tile: { i: number; j: number }): void;
  /** Bangun sekarang: validasi ulang atomik + tempatkan. */
  confirm(): void;
  /** Batal (gratis). */
  cancel(): void;
  readonly active: boolean;
  readonly ui: BuildUIState;
  /** Hook uji/debug. */
  snapshot(): BuildSnapshot;
}

export interface BuildSnapshot {
  active: boolean;
  grid: boolean;
  type: BizId | null;
  hover: { i: number; j: number } | null;
  hoverOk: boolean | null;
  pending: { type: BizId; i: number; j: number } | null;
  placed: number;
  msg: string | null;
  /** Animasi konstruksi sedang berjalan (dari stage). */
  spawning: boolean;
}

export function createBuildMode(d: BuildModeDeps): BuildMode {
  const { state, city, scene, stage, build } = d;
  let on = false;
  let type: BizId | null = null;
  let pending: { type: BizId; i: number; j: number } | null = null;
  let msg: string | null = null;
  let hover: { i: number; j: number } | null = null;
  let hoverOk: boolean | null = null;
  let placed = 0;

  const reasonOf = (t: BizId, i: number, j: number): BuildReason | null =>
    placeReason(state, city, t, i, j);

  function setHoverVisual(): void {
    if (!on || !type || !hover) { build.setHover(null); return; }
    build.setHover({ tile: hover, ok: hoverOk === true });
  }

  function enter(): void {
    on = true;
    build.setGrid(true);
    d.refreshPanel();
  }

  const api: BuildMode = {
    get active() { return on; },
    get ui() { return { type, pending, msg }; },

    enter,

    exit() {
      on = false; type = null; pending = null; msg = null; hover = null; hoverOk = null;
      build.setGrid(false);
      build.setGhost(null);
      build.setHover(null);
      d.refreshPanel();
    },

    pickType(t) {
      if (!on) enter();
      if (type === t) { type = null; pending = null; }   // toggle off — gratis
      else { type = t; pending = null; msg = null; }
      build.setGhost(type);
      // validasi petak hover terakhir dihitung ulang untuk tipe baru
      hoverOk = hover && type ? reasonOf(type, hover.i, hover.j) === null : null;
      setHoverVisual();
      d.refreshPanel();
    },

    hoverTile(tile) {
      hover = tile;
      hoverOk = tile && type ? reasonOf(type, tile.i, tile.j) === null : null;
      setHoverVisual();
    },

    clickTile(tile) {
      if (!on) return;
      if (!type) { msg = 'Pilih bangunan dulu di panel Bangun.'; d.refreshPanel(); return; }
      const bad = reasonOf(type, tile.i, tile.j);
      if (bad) { msg = REASON_TEXT[bad]; d.refreshPanel(); return; }
      pending = { type, i: tile.i, j: tile.j };           // klik petak lain memindahkan target
      msg = null;
      d.refreshPanel();
    },

    confirm() {
      if (!pending) return;
      // validasi ulang atomik (buildBiz menolak tanpa menyentuh state)
      const r = buildBiz(state, city, pending.type, { i: pending.i, j: pending.j });
      if (!r.ok) {
        msg = REASON_TEXT[r.reason];
        pending = null;
        d.refreshPanel();
        return;
      }
      // model scene: buang dekorasi petak itu, sisip entitas, jaga urutan z
      scene.sprites = scene.sprites.filter(s =>
        !((s.kind === 'pohon' || s.kind === 'lampu') && s.tile && s.tile.i === pending!.i && s.tile.j === pending!.j));
      const sp = entitySprite('biz', r.biz.type, r.biz.id, { i: pending.i, j: pending.j });
      scene.sprites.push(sp);
      scene.sprites.sort((a, b) => a.z - b.z);
      scene.entities.push(sp);
      // stage: sprite + animasi konstruksi, tanpa rebuild penuh
      stage.placeEntity(sp);
      placed++;
      pending = null; msg = null;   // tetap di mode bangun (kconfirm legacy)
      d.refreshPanel();
      d.onPlaced(r.biz, sp);
    },

    cancel() {
      pending = null; msg = null;   // gratis — tidak ada charge
      d.refreshPanel();
    },

    snapshot() {
      return {
        active: on, grid: on, type, hover, hoverOk, pending, placed, msg,
        spawning: stage.spawning,
      };
    },
  };
  return api;
}

/** Terjangkau dari panel: harga + keterjangkauan per tipe (katalog Bangun). */
export const buildableInfo = (state: Pick<SaveState, 'cash' | 'energy'>, city: CityId, t: BizId): { energy: number; afford: boolean } => ({
  energy: BUILD_ENERGY,
  afford: canAfford(state, t, city),
});
