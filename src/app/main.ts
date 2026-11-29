// Fase 4 — entry dunia v3: renderer PixiJS + aktor hidup (fase 3) + cangkang
// HUD/navigasi/minimap/panel kontekstual (fase 4), semuanya digerakkan SATU
// jam animasi delta-time.
// Fase 5 (subsistem 1): mode bangun penuh — ghost/grid/validasi/konfirmasi/
// animasi konstruksi/charge atomik + save (src/app/buildMode.ts di atas
// rumus murni src/ts/build.ts), state dari save pemain VER 3 bila ada
// (src/app/persist.ts — demo fixture tidak menimpa save pemain).
// Fase 5 (subsistem 2): aksi bangunan nyata di panel kontekstual —
// upgrade bisnis/aset, promosi, jeda produksi, resep, target stok,
// beli otomatis, beli porsi (src/ts/manage.ts, salinan EKSA legacy);
// tombol bawah Upgrade/Kelola mendarat di tombol aksi itu.
// - Jam dunia (src/app/clock.ts): 1 jam game per detik pada 1x (konvensi
//   legacy loop()); jeda/1x/2x/4x di bar bawah menggerakkan jam DAN
//   simulasi aktor bersama (dt × kecepatan) — hujan/awan tetap hidup saat
//   jeda (visual, seperti legacy). Ekonomi jam-nyata (kas/pendapatan
//   berjalan) menyusul fase 5; fase 4 jujur menampilkan nilai save.
// - Sumber data tetap save fixture (tests/fixtures/save-v3.json) — state
//   yang sama dengan uji paritas legacy. HUD menampilkan nilai asli save
//   (nama/level/XP/kas/energi/jam/cuaca/suhu) lewat helper murni src/ts.
// - Panel kanan kontekstual: seksi rail + 8 tab bangunan terpilih
//   (src/app/shell/panels.ts); minimap klik → animasi kamera + seleksi.
// Jalur legacy dist/index.html tidak tersentuh oleh fase ini.
import { Application, Assets, type Spritesheet } from 'pixi.js';
import { CITY, validateCatalog } from '../ts/index';
import type { Biz, BizId, SaveState } from '../ts/types';
import { buildCityScene, cityLight, pickAt, weatherOf, type CitySceneModel, type SceneSprite } from '../ts/world';
import { actorEnv, actorView, bizOps, createActorSys, deliveryOps, stepActorSys } from '../ts/actors';
import { alertsOf, clockStr, dailySummary, maxE, need, partOfDay, rp, rps, tempAt, wxLabel } from '../ts/hud';
import { claimableOf } from '../ts/missions';
import {
  buyPorsi, promoBiz, setRecipe, shiftTarget, toggleAutoBuy, togglePause,
  upgradeAsset, upgradeBiz, type ManageResult,
} from '../ts/manage';
import { createCityStage, type CityStage } from './world/cityStage';
import { createCamera, type CityCamera } from './world/camera';
import { createActorLayer, type ActorLayer } from './world/actorLayer';
import { createAmbience, type Ambience } from './world/ambience';
import { renderCitySceneSVG, type AtlasIndex } from './world/svgRef';
import { createBuildLayer, type BuildLayer } from './world/buildLayer';
import { createBuildMode, type BuildMode } from './buildMode';
import { loadSave, makePersister } from './persist';
import { createClock, type WorldClock } from './clock';
import { createShell, type Shell } from './shell/shell';
import { createPanel, type CtxPanel, type SectionId } from './shell/panels';
import { createMiniMap, miniPick, type MiniMap } from './shell/minimap';

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error('#' + id + ' tidak ditemukan');
  return el as T;
};

const CITY_ID = 'sukamaju' as const;
type AtlasJson = { frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }>; meta: { size: { w: number; h: number } } };

/** Preferensi shell (audio/rail) — key sendiri, tidak menyentuh save game. */
const PREFS_KEY = 'juragan-indonesia-v3:prefs';
const loadPrefs = (): { muted?: boolean } => {
  try { return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); } catch { return {}; }
};
const savePrefs = (p: { muted?: boolean }): void => {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch { /* hilang tak masalah */ }
};

async function main(): Promise<void> {
  const errs = validateCatalog();
  if (errs.length) console.error('validateCatalog', errs);

  // Atlas dari sprite yang sama dengan pack legacy (tools/build_atlas.py).
  const atlasJson: AtlasJson = await fetch('atlas.json').then(r => r.json());
  const atlasIndex: AtlasIndex = Object.fromEntries(
    Object.entries(atlasJson.frames).map(([k, f]) => [k, f.frame]));

  // Model dunia dari save pemain bila ada (VER 3), jika tidak fixture demo
  // — hari 62 jam 0 (malam, tint aktif). Demo fixture TIDAK menimpa save
  // pemain (kebijakan src/app/persist.ts; migrasi save lama = fase 6).
  const { state, origin } = loadSave();
  const persister = makePersister(origin);
  const scene: CitySceneModel = buildCityScene(state, CITY_ID);

  // Jam dunia: 1x = 1 jam game/detik (konvensi legacy); jeda = 0x.
  const clock: WorldClock = createClock(state.day, state.hour, 1);
  const wseed = typeof state.wseed === 'number' ? state.wseed : 7;
  let envHour = clock.hour;
  let env = actorEnv(state, CITY_ID, envHour);

  let selected: SceneSprite | null = null;
  let refMode = false;
  let camera: CityCamera | null = null;
  let stage: CityStage | null = null;
  let sys: ReturnType<typeof createActorSys> | null = null;
  let actors: ActorLayer | null = null;
  let ambience: Ambience | null = null;
  let pixiApp: Application | null = null;
  let buildLayer: BuildLayer | null = null;
  let bm: BuildMode | null = null;

  /** Segarkan panel Bangun bila sedang terbuka (no-op untuk seksi lain). */
  function refreshBuildPanel(): void {
    const m = panel.mode();
    if (m.kind === 'section' && m.id === 'bangun') panel.openSection('bangun');
  }

  /* ---------- pilih entitas (klik petak / minimap / baris panel) ---------- */

  function select(sp: SceneSprite | null): void {
    selected = sp;
    stage?.select(sp ? sp.tile! : null);
    minimap.setSelection(sp ? sp.tile! : null);
    if (sp && sp.id) panel.openBuilding(sp.id);
    else if (panel.mode().kind === 'building') panel.clear();
    if (refMode) refreshRef();
  }

  /** Fokus kamera + pilih bisnis dari panel (baris klik / tombol bawah). */
  function focusBiz(id: string): void {
    const sp = scene.entities.find(e => e.id === id) || null;
    if (sp && camera && sp.tile) {
      const [x, y] = [sp.x, sp.y];
      camera.viewport.animate({ time: 300, position: { x, y } });
    }
    select(sp);
    if (!sp) {
      // bisnis di kota lain: buka panel tanpa fokus (satu kota per scene v3).
      panel.openBuilding(id);
      shell.setRailActive(null);
    }
  }

  /* ---------- aksi bangunan (fase 5 subsistem 2) ---------- */

  /**
   * Dispatcher aksi panel bangunan → modul murni src/ts/manage.ts (salinan
   * EKSA upbiz/upasset/promo/pause/recipe/target/autobuy/buyporsi legacy).
   * SUKES: save mengikuti kebijakan fase 5 (hanya save pemain; demo fixture
   * tidak pernah menimpa) + HUD disegarkan seketika. GAGAL: state tak
   * tersentuh sama sekali (dibuktikan tests/manage.test.js) — cukup
   * kembalikan pesan untuk panel, tanpa save.
   */
  function bizAction(action: string, id: string, arg?: string): { ok: boolean; msg: string } {
    let r: ManageResult;
    switch (action) {
      case 'upgrade': r = upgradeBiz(state, id); break;
      case 'upasset': r = upgradeAsset(state, id); break;
      case 'promo': r = promoBiz(state, id); break;
      case 'pause': r = togglePause(state, id); break;
      case 'recipe': r = setRecipe(state, id, arg || 'auto'); break;
      case 'target': r = shiftTarget(state, id, Number(arg || 0)); break;
      case 'autobuy': r = toggleAutoBuy(state, id); break;
      case 'buyporsi': r = buyPorsi(state, id); break;
      default: return { ok: false, msg: 'Aksi tidak dikenal.' };
    }
    if (r.ok) {
      const wrote = persister.save(state);   // no-op demo fixture (tidak menimpa save pemain)
      if (origin === 'fixture' && !wrote) console.info('Aksi tersimpan di memori sesi (demo fixture tidak menulis localStorage).');
      if (pixiApp) updateHud(pixiApp.ticker.FPS);
    }
    return { ok: r.ok, msg: r.msg };
  }

  /* ---------- panel kontekstual ---------- */

  const panel: CtxPanel = createPanel({
    state, city: CITY_ID, atlas: atlasIndex,
    atlasW: atlasJson.meta.size.w, atlasH: atlasJson.meta.size.h,
    hour: () => clock.hour,
    onPickBiz: focusBiz,
    onClose() { panel.clear(); shell.setRailActive('dunia'); },
    buildUI: () => bm ? bm.ui : null,
    onBuildPick(type) { bm?.pickType(type as BizId); },
    onBuildCancel() {
      if (!bm) return;
      if (bm.snapshot().pending) bm.cancel();
      else bm.exit();
    },
    onBuildConfirm() { bm?.confirm(); },
    onBizAction(action, id, arg) { return bizAction(action, id, arg); },
  });

  /* ---------- minimap ---------- */

  const minimap: MiniMap = createMiniMap(scene);
  const mmhead = document.createElement('div');
  mmhead.className = 'mmaphd';
  mmhead.innerHTML = `<b id="city">${CITY[CITY_ID].n}</b><span id="count">${scene.entities.length} / ${scene.sprites.length - scene.entities.length}</span>`;
  minimap.root.prepend(mmhead);
  const countEl = mmhead.querySelector('#count') as HTMLElement;
  minimap.onClickWorld((x, y, tile) => {
    if (camera) camera.viewport.animate({ time: 250, position: { x, y } });
    if (bm?.active) bm.exit();      // memilih via minimap meninggalkan mode bangun
    select(miniPick(scene, tile));
  });

  /* ---------- ringkasan harian ---------- */

  function fillSummary(): void {
    const { today, yesterday } = dailySummary(state);
    const net = today.inc - today.exp;
    const el = document.getElementById('sumbody');
    if (!el) return;
    el.innerHTML =
      `<div class="row"><span class="grow small">Pendapatan</span><b class="gn nw">${rps(today.inc)}</b></div>
       <div class="row"><span class="grow small">Pengeluaran</span><b class="rd nw">${rps(today.exp)}</b></div>
       <div class="row"><span class="grow small">Laba bersih</span><b class="nw">${rps(net)}</b></div>`
      + (yesterday ? `<div class="row"><span class="grow small">Kemarin (hari ${yesterday.day})</span>
        <b class="nw ${yesterday.inc - yesterday.exp < 0 ? 'rd' : 'gn'}">${rps(yesterday.inc - yesterday.exp)}</b></div>` : '')
      + '<p class="note">Hari ini dibuka jam 00:00 — angka mengikuti alur ekonomi v3 di fase 5.</p>';
    const netEl = document.getElementById('sumnet');
    if (netEl) netEl.textContent = rps(net);
  }

  /* ---------- cangkang (HUD/rail/bar bawah/popover) ---------- */

  const prefs = loadPrefs();
  let muted = !!prefs.muted;

  const shell: Shell = createShell({
    state, cityName: CITY[CITY_ID].n,
    atlas: atlasIndex, atlasW: atlasJson.meta.size.w, atlasH: atlasJson.meta.size.h,
    onSpeed(v) {
      if (v === 0) clock.togglePause(); else clock.setSpeed(v);
      shell.setSpeed(clock.speed, clock.paused);
    },
    onRail(id) {
      shell.setRailActive(id);
      if (bm?.active) bm.exit();   // pindah seksi rail meninggalkan mode bangun
      if (id === 'dunia') { panel.clear(); return; }
      panel.openSection(id as SectionId);
    },
    onBottom(action) {
      const sel = selected && selected.id ? selected.id : null;
      if (action === 'build') {
        shell.setRailActive(null);
        panel.openSection('bangun');
        bm?.enter();               // grid bantuan menyala (mode bangun fase 5)
        return;
      }
      bm?.exit();                  // aksi lain meninggalkan mode bangun
      if (action === 'manage') { if (sel) panel.openBuilding(sel, 'operasi'); else { shell.setRailActive('bisnis'); panel.openSection('bisnis'); } return; }
      if (action === 'upgrade') { if (sel) panel.openBuilding(sel, 'ringkas'); else { shell.setRailActive('bisnis'); panel.openSection('bisnis'); } return; }
      if (action === 'logistics') { shell.setRailActive('logistik'); panel.openSection('logistik'); return; }
      if (action === 'reports') { shell.setRailActive('keuangan'); panel.openSection('keuangan'); return; }
    },
    onFullscreen() {
      if (document.fullscreenElement) document.exitFullscreen?.();
      else document.documentElement.requestFullscreen?.().catch(() => { /* ditolak: abaikan */ });
    },
    onAudioToggle() {
      muted = !muted;
      savePrefs({ muted });
      shell.setAudio(muted);
    },
    onResetCamera() {
      camera?.viewport.animate({ time: 300, position: { x: 450, y: 320 }, scale: 1 });
    },
    onAlertGo(rail) {
      shell.setRailActive(rail as SectionId);
      if (rail === 'logistik' || rail === 'sdm' || rail === 'riset' || rail === 'misi'
        || rail === 'keuangan' || rail === 'produksi' || rail === 'bisnis' || rail === 'event')
        panel.openSection(rail as SectionId);
    },
    onBellToggle() {
      shell.setNotes(alertsOf(state, clock.hour, claimableOf(state)), state.news);
      shell.openNotes(true);
    },
    onGearToggle() { shell.openGear(true); },
    onSumExpand() { fillSummary(); },
  });
  shell.setAudio(muted);
  shell.setSpeed(1, false);

  // kolom kanan: ringkasan + panel + minimap mengalir vertikal (flex).
  const rcol = document.createElement('div');
  rcol.id = 'rcol';
  rcol.append($('sum'), panel.root, minimap.root);
  document.body.append(rcol);

  // klik luar popover menutupnya.
  document.addEventListener('click', ev => {
    const t = ev.target as HTMLElement;
    if (!t.closest('#bell') && !t.closest('#notes')) shell.openNotes(false);
    if (!t.closest('#gear') && !t.closest('#gearpop')) shell.openGear(false);
  });
  // Escape: batalkan konfirmasi bangun (gratis), lalu keluar mode bangun.
  document.addEventListener('keydown', ev => {
    if (ev.key !== 'Escape' || !bm || !bm.active) return;
    if (bm.snapshot().pending) bm.cancel();
    else bm.exit();
  });

  /* ---------- 2 Hz: HUD + angka hidup panel (hemat DOM) ---------- */

  function updateHud(fps: number): void {
    const w = weatherOf(clock.day, wseed);
    const light = cityLight(clock.hour);
    const alerts = alertsOf(state, clock.hour, claimableOf(state));
    shell.update({
      day: clock.day, hour: clock.hour,
      clock: `Hari ${clock.day} · ${clockStr(clock.hour)}`,
      wx: `${partOfDay(clock.hour)} · ${wxLabel(clock.day, clock.hour, wseed)} · ${tempAt(clock.day, clock.hour, wseed)}°C`
        + (light.opacity > 0 ? ' · malam' : '') + (w.kind === 'hujan' ? ` (jam ${w.rs}–${w.re})` : ''),
      temp: tempAt(clock.day, clock.hour, wseed),
      cash: rp(state.cash),
      energy: `${Math.floor(state.energy)} / ${maxE()}`,
      xpPct: (state.xp / need(state.lvl)) * 100,
      fps: Math.round(fps) + ' fps',
      badge: alerts.length,
    });
    if (sys) panel.updateLive(sys);
  }

  /* ---------- paritas SVG (dev, fase 2) ---------- */

  function refreshRef(): void {
    $('ref').innerHTML = renderCitySceneSVG(scene, atlasIndex, selected?.tile ?? null);
  }
  $('toggle').addEventListener('click', () => {
    refMode = !refMode;
    $('toggle').textContent = refMode ? 'Paritas: PixiJS' : 'Paritas: SVG';
    $('toggle').classList.toggle('on', refMode);
    $('ref').style.display = refMode ? 'block' : 'none';
    if (refMode) refreshRef();
  });

  /* ---------- dunia Pixi (WebGL) ---------- */

  try {
    const app = new Application();
    await app.init({
      resizeTo: $('stage'),
      background: '#dbe9ef',
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });
    pixiApp = app;
    $('stage').appendChild(app.canvas);

    const sheet = await Assets.load('atlas.json') as Spritesheet;
    const stg = createCityStage(scene, sheet);
    stage = stg;
    const bld = createBuildLayer(sheet, scene);
    buildLayer = bld;
    stg.root.addChild(bld.under, bld.over);
    const cam = createCamera(app);
    camera = cam;
    cam.viewport.addChild(stg.root);
    app.stage.addChild(cam.viewport);

    // Mode bangun fase 5: ghost/validasi/charge atomik (src/ts/build.ts),
    // scene + stage diperbarui TANPA rebuild penuh (tempatkan sprite,
    // buang dekorasi petak itu), animasi konstruksi dari SATU ticker.
    const placed = (b: Biz, sp: SceneSprite): void => {
      minimap.addOwned(sp);
      countEl.textContent = `${scene.entities.length} / ${scene.sprites.length - scene.entities.length}`;
      const wrote = persister.save(state);   // no-op demo fixture (tidak menimpa save pemain)
      if (origin === 'fixture' && !wrote) console.info('Build tersimpan di memori sesi (demo fixture tidak menulis localStorage).');
      select(sp);                              // ring seleksi + panel bangunan baru
      if (pixiApp) updateHud(pixiApp.ticker.FPS);
    };
    bm = createBuildMode({ state, city: CITY_ID, scene, stage: stg, build: bld, refreshPanel: refreshBuildPanel, onPlaced: placed });

    // Dunia hidup fase 3 — sistem aktor di atas model scene yang sama.
    const world = createActorSys(state, CITY_ID, envHour);
    sys = world;
    const act = createActorLayer(sheet);
    actors = act;
    stg.spriteLayer.addChild(act.container);
    const amb = createAmbience();
    ambience = amb;
    stg.overlay.addChild(amb.overlay);

    // klik petak: mode bangun mengonsumsi klik (konfirmasi), seleksi bila tidak.
    cam.onTileClick(tile => {
      if (bm?.active) { if (tile) bm.clickTile(tile); return; }
      select(tile ? pickAt(scene, tile.i, tile.j) : null);
    });
    // hover ghost mengikuti pointer (event, bukan per frame di DOM).
    cam.onTileHover(tile => bm?.hoverTile(tile));
    $('stage').addEventListener('pointerleave', () => bm?.hoverTile(null));

    // minimap: persegi kamera mengikuti viewport (event, bukan per frame).
    const updateCam = (): void => {
      const b = cam.viewport.getVisibleBounds();
      minimap.setCamera(b.left, b.top, b.right - b.left, b.bottom - b.top);
    };
    cam.viewport.on('moved', updateCam);
    updateCam();

    window.addEventListener('resize', () => {
      cam.resize($('stage').clientWidth, $('stage').clientHeight);
      updateCam();
    });

    // Hook debug/uji (padanan window.__T legacy).
    (window as unknown as Record<string, unknown>).__W3 = {
      scene,
      viewport: cam.viewport,
      toScreen: (x: number, y: number) => cam.viewport.toScreen(x, y),
      selected: () => selected,
      actors: () => actorView(world).map(v => ({ ...v })),
      ops: (id: string) => ({ ...bizOps(world, id), delivered: deliveryOps(world, id) }),
      clock: () => ({ day: clock.day, hour: clock.hour, speed: clock.speed, paused: clock.paused }),
      panel: () => ({ ...panel.mode() }),
      build: () => bm ? bm.snapshot() : null,
      save: () => persister.stats(),
      snap: () => ({
        cash: state.cash, energy: state.energy, biz: state.biz.length, uid: state.uid,
        news: state.news.length, news0: state.news.length ? state.news[0].t : null,
      }),
      debug: {
        setHour(h: number) {
          clock.setHour(h);
          envHour = clock.hour;
          env = actorEnv(state, CITY_ID, envHour);
          const light = cityLight(envHour);
          stg.setTint(light.opacity, light.color);
        },
        /** Pin hari (uji): cuaca/tint dievaluasi pada hari yang diminta. */
        setDay(d: number) {
          clock.setDay(d);
          env = actorEnv({ ...state, day: clock.day }, CITY_ID, clock.hour);
        },
        /** Majukan model aktor N detik instan (tanpa menunggu real-time). */
        advance(sec: number) {
          for (let k = 0; k < sec; k += 0.1) stepActorSys(world, Math.min(0.1, sec - k), env);
        },
        rainOffset: () => amb.rainOffset(),
        rainDist: () => amb.rainDist(),
        raining: () => env.rain,
      },
    };

    $('reset').addEventListener('click', () => {
      cam.viewport.animate({ time: 300, position: { x: 450, y: 320 }, scale: 1 });
    });

    // SATU jam animasi delta-time:
    // - aktor maju dt × kecepatan (jeda = diam, 4x = 4× lebih hidup);
    // - jam dunia maju pada kadens legacy (1 jam/detik pada 1x);
    // - hujan/awan tetap beranimasi dengan dt mentah (visual tetap hidup
    //   saat jeda, seperti aktor legacy yang tetap bergerak);
    // - animasi konstruksi (fase 5) maju dt mentah — bangunan selesai
    //   "tumbuh" meski waktu dijeda;
    // - HUD/panel diperbarui 2 Hz, bukan tiap frame.
    let acc = 0;
    app.ticker.add(t => {
      const dt = Math.min(t.deltaMS / 1000, 0.1);
      const simDt = clock.paused ? 0 : dt * clock.speed;
      stepActorSys(world, simDt, env);
      act.sync(actorView(world));
      amb.update(dt, env.rain, stg.trees);
      stg.stepSpawn(dt);

      const ev = clock.tick(dt);
      if (ev === 'hour' || ev === 'day') {
        envHour = clock.hour;
        env = actorEnv({ ...state, day: clock.day }, CITY_ID, envHour);
        const light = cityLight(envHour);
        stg.setTint(light.opacity, light.color);
      }

      acc += t.deltaMS;
      if (acc >= 500) {
        acc = 0;
        updateHud(app.ticker.FPS);
      }
    });
  } catch (e) {
    console.error('PixiJS gagal mulai, mode referensi SVG tetap tersedia:', e);
    $('fps').textContent = 'tanpa WebGL';
    $('toggle').click(); // langsung tampilkan scene referensi SVG
  }
}

main().catch(e => {
  console.error(e);
  document.body.insertAdjacentHTML('beforeend',
    '<div class="card" style="position:fixed;inset:auto 12px 12px 12px;max-width:420px;border-color:#D49B92">' +
    '<b>Aplikasi dunia gagal mulai.</b><p class="note">' +
    (e instanceof Error ? e.message : String(e)) + '</p></div>');
});
