// Fase 5 (subsistem 2 lanjutan: pindah/rotasi/jual) — mesin status mode
// kota di atas dunia v3. Padanan perilaku klik mode vKota legacy
// (v2.js baris 212-217) di atas rumus murni src/ts/move.ts:
// - PINDAH: klik bangunan → terpilih (ghost = sprite BANGUNAN itu, bukan
//   tipe katalog); klik petak kosong → langsung pindah (legacy tanpa
//   konfirmasi, GRATIS); klik petak rusak → alasan; klik bangunan yang
//   sama → batal pilih; klik bangunan LAIN saat memilih → ditolak sebagai
//   petak tujuan (persis legacy: validasi jalan, bukan pilih ulang).
// - ROTASI: klik bangunan → flip arah hadap + save (v2.js 215).
// - JUAL: klik bisnis → kartu konfirmasi (padanan confirmM sellbiz
//   game.js 664); klik aset → ditolak jujur 'Aset properti tidak bisa
//   dijual dari sini.' (v2.js 216).
// Model scene + stage diperbarui TANPA rebuild penuh: sprite entitas
// digeser/dibalik/dibuang, dekorasi petak tujuan dibuang, dekorasi petak
// yang dikosongkan tumbuh kembali ter-seed (decorAt world.ts — satu
// sumber dengan buildCityScene). DOM hanya disegarkan saat EVENT.
import type { Biz, CityId, SaveState } from '../ts/types';
import { MOVE_TEXT, moveItem, moveReason, rotateItem, sellBiz, type MoveReason } from '../ts/move';
import { A, bizName, rp } from '../ts/hud';
import { TH, cityItems, decorAt, occAt, spriteKeyOf, tpos, type CitySceneModel, type SceneSprite } from '../ts/world';
import type { CityStage } from './world/cityStage';
import type { BuildLayer } from './world/buildLayer';

/** Sub-mode kota (padanan chip kmode vKota v2.js 182, tanpa 'view'). */
export type CityTool = 'pindah' | 'rotasi' | 'jual';

export interface MoveUIState {
  tool: CityTool;
  /** Id item terpilih mode pindah (null = belum ada). */
  picked: string | null;
  /** Id bisnis yang menunggu konfirmasi jual. */
  pendingSell: string | null;
  msg: string | null;
  /** true = pesan sukses (hijau), false = tolakan (merah). */
  msgOk: boolean | null;
}

export interface MoveSnapshot extends MoveUIState {
  active: boolean;
  grid: boolean;
  hover: { i: number; j: number } | null;
  hoverOk: boolean | null;
  moved: number;
  rotated: number;
  sold: number;
}

/** Info item untuk panel (nama label + jenis). */
export interface PickedInfo { id: string; name: string; isBiz: boolean; type: string }

export interface MoveModeDeps {
  state: SaveState;
  city: CityId;
  scene: CitySceneModel;
  stage: CityStage;
  build: BuildLayer;
  /** Segarkan panel Pindah — pemanggil memutuskan (no-op bila seksi lain). */
  refreshPanel(): void;
  /** Selesai memindahkan: main.ts menyimpan, memperbarui HUD/minimap. */
  onMoved(info: PickedInfo, sp: SceneSprite): void;
  /** Selesai memutar: main.ts menyimpan (legacy langsung save). */
  onRotated(info: PickedInfo, sp: SceneSprite): void;
  /** Selesai menjual: main.ts membersihkan seleksi/minimap, menyimpan. */
  onSold(id: string, sp: SceneSprite): void;
}

export interface MoveMode {
  enter(tool?: CityTool): void;
  exit(): void;
  setTool(tool: CityTool): void;
  hoverTile(tile: { i: number; j: number } | null): void;
  clickTile(tile: { i: number; j: number }): void;
  /** Konfirmasi jual (kartu panel) — validasi ulang atomik. */
  confirmSell(): void;
  /** Batal kartu jual / keluar mode — gratis. */
  cancel(): void;
  /** Info item terpilih untuk panel. */
  pickedInfo(): PickedInfo | null;
  /** Bisnis yang menunggu konfirmasi jual (untuk kartu). */
  pendingInfo(): { id: string; name: string; price: string } | null;
  readonly active: boolean;
  readonly ui: MoveUIState;
  snapshot(): MoveSnapshot;
}

export function createMoveMode(d: MoveModeDeps): MoveMode {
  const { state, city, scene, stage, build } = d;
  let on = false;
  let tool: CityTool = 'pindah';
  let picked: string | null = null;
  let pendingSell: string | null = null;
  let msg: string | null = null;
  let hover: { i: number; j: number } | null = null;
  let hoverOk: boolean | null = null;
  let msgOk: boolean | null = null;
  let moved = 0, rotated = 0, sold = 0;

  /** Pesan panel dengan jenis (sukses hijau / tolakan merah). */
  const setMsg = (text: string, ok: boolean): void => { msg = text; msgOk = ok; };
  const clearMsg = (): void => { msg = null; msgOk = null; };

  const infoOf = (id: string): PickedInfo | null => {
    const it = cityItems(state, city).find(x => x.o.id === id);
    if (!it) return null;
    return {
      id,
      name: it.kind === 'biz' ? bizName(it.o as Biz) : A[it.t].n,
      isBiz: it.kind === 'biz',
      type: it.t,
    };
  };

  const spriteOf = (id: string): SceneSprite | undefined =>
    scene.entities.find(e => e.id === id);

  function setHoverVisual(): void {
    // Hanya mode pindah dengan item terpilih yang menampilkan highlight
    // (padanan isPreviewing legacy: build && kt || move && ksel).
    if (!on || tool !== 'pindah' || !picked || !hover) { build.setHover(null); return; }
    build.setHover({ tile: hover, ok: hoverOk === true });
  }

  function clearVisuals(): void {
    build.setGrid(false);
    build.setGhost(null);
    build.setHover(null);
  }

  /** Pindahkan item terpilih ke petak (state sudah divalidasi murni). */
  function applyMove(info: PickedInfo, sp: SceneSprite, tile: { i: number; j: number }): void {
    const oldTile = sp.tile ? { i: sp.tile.i, j: sp.tile.j } : null;
    // model: buang dekorasi petak tujuan, geser entitas, tumbuhkan ulang
    // dekorasi petak lama (aturan decorAt = buildCityScene), resort z.
    scene.sprites = scene.sprites.filter(s =>
      !((s.kind === 'pohon' || s.kind === 'lampu') && s.tile && s.tile.i === tile.i && s.tile.j === tile.j));
    sp.tile = { i: tile.i, j: tile.j };
    const [x, y] = tpos(tile.i, tile.j);
    sp.x = x; sp.y = y + TH / 2 + 6; sp.z = tile.i + tile.j + .5;
    const dec = oldTile ? decorAt(state, city, oldTile.i, oldTile.j) : null;
    if (dec) scene.sprites.push(dec);
    scene.sprites.sort((a, b) => a.z - b.z);
    // stage: tanpa rebuild penuh (padanan kotaRender legacy yang redraw).
    stage.moveEntity(sp, dec);
    moved++;
    setMsg('Bangunan dipindah.', true);
    picked = null;
    build.setGhost(null);
    hoverOk = null;
    setHoverVisual();
    d.refreshPanel();
    d.onMoved(info, sp);
  }

  const api: MoveMode = {
    get active() { return on; },
    get ui() { return { tool, picked, pendingSell, msg, msgOk }; },

    enter(t = 'pindah') {
      on = true;
      tool = t; picked = null; pendingSell = null; clearMsg();
      build.setGrid(true);
      d.refreshPanel();
    },

    exit() {
      on = false; picked = null; pendingSell = null; clearMsg(); hover = null; hoverOk = null;
      clearVisuals();
      d.refreshPanel();
    },

    setTool(t) {
      tool = t; picked = null; pendingSell = null; clearMsg(); hoverOk = null;
      build.setGhost(null);
      setHoverVisual();
      d.refreshPanel();
    },

    hoverTile(tile) {
      if (!on) return;
      hover = tile;
      hoverOk = tile && tool === 'pindah' && picked
        ? moveReason(state, city, picked, tile.i, tile.j) === null
        : null;
      setHoverVisual();
    },

    clickTile(tile) {
      if (!on) return;
      const it = occAt(state, city, tile.i, tile.j);
      if (tool === 'pindah') {
        if (!picked) {                              // v2.js 214: klik bangunan → pilih
          if (it) { picked = it.o.id; clearMsg(); build.setGhost(spriteKeyOf(it.t)); d.refreshPanel(); }
          return;                                   // klik petak kosong tanpa pilihan: no-op
        }
        if (it && it.o.id === picked) {              // klik bangunan yang sama → batal pilih
          picked = null; clearMsg();
          build.setGhost(null); build.setHover(null);
          d.refreshPanel();
          return;
        }
        const bad: MoveReason | null = moveReason(state, city, picked, tile.i, tile.j);
        if (bad) { setMsg(MOVE_TEXT[bad], false); d.refreshPanel(); return; }
        const info = infoOf(picked);
        const sp = spriteOf(picked);
        if (!info || !sp) { picked = null; setMsg(MOVE_TEXT.tidakada, false); d.refreshPanel(); return; }
        const r = moveItem(state, city, picked, tile);   // validasi ulang atomik (murni)
        if (!r.ok) { setMsg(r.msg, false); d.refreshPanel(); return; }
        applyMove(info, sp, tile);
        return;
      }
      if (tool === 'rotasi') {
        if (!it) return;                            // legacy: klik kosong = diam
        const rr = rotateItem(state, city, it.o.id);
        const sp = spriteOf(it.o.id);
        if (!sp || !rr.ok) return;
        sp.flip = !sp.flip;
        stage.flipEntity(sp);
        rotated++;
        d.refreshPanel();
        d.onRotated({ id: it.o.id, name: it.kind === 'biz' ? bizName(it.o as Biz) : A[it.t].n, isBiz: it.kind === 'biz', type: it.t }, sp);
        return;
      }
      // tool === 'jual'
      if (!it) return;
      if (it.kind !== 'biz') {                      // v2.js 216: aset ditolak jujur
        setMsg(MOVE_TEXT.aset, false);
        d.refreshPanel();
        return;
      }
      pendingSell = it.o.id;                          // kartu konfirmasi (confirmM legacy)
      clearMsg();
      d.refreshPanel();
    },

    confirmSell() {
      if (!pendingSell) return;
      const id = pendingSell;
      const sp = spriteOf(id);
      const r = sellBiz(state, id);                  // atomik murni
      pendingSell = null;
      if (!r.ok) { setMsg(r.msg, false); d.refreshPanel(); return; }
      const tile = sp?.tile ? { i: sp.tile.i, j: sp.tile.j } : null;
      // model + stage: buang sprite entitas, dekorasi petaknya tumbuh lagi.
      if (sp) {
        scene.sprites = scene.sprites.filter(s => s !== sp);
        scene.entities = scene.entities.filter(e => e !== sp);
        const dec = tile ? decorAt(state, city, tile.i, tile.j) : null;
        if (dec) scene.sprites.push(dec);
        scene.sprites.sort((a, b) => a.z - b.z);
        stage.removeEntity(sp, dec);
      }
      sold++;
      setMsg(r.msg, true);
      picked = null;
      d.refreshPanel();
      if (sp) d.onSold(id, sp);
    },

    cancel() {
      if (pendingSell) { pendingSell = null; clearMsg(); d.refreshPanel(); return; }
      api.exit();                                    // keluar mode — gratis
    },

    pickedInfo() { return picked ? infoOf(picked) : null; },

    pendingInfo() {
      if (!pendingSell) return null;
      const b = state.biz.find(x => x.id === pendingSell);
      if (!b) return null;
      return { id: b.id, name: bizName(b), price: rp(b.inv * .5) };
    },

    snapshot() {
      return { active: on, grid: on, tool, picked, pendingSell, msg, msgOk, hover, hoverOk, moved, rotated, sold };
    },
  };
  return api;
}
