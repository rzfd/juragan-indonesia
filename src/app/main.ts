// Fase 3 — entry dunia v3: renderer PixiJS + aktor hidup (traffic, pejalan,
// pelanggan antre-masuk, kurir bongkar muat) dari model murni src/ts/actors.ts,
// digerakkan SATU jam animasi delta-time (ticker). Sumber data tetap save
// fixture hasil 40 hari (tests/fixtures/save-v3.json) — state yang SAMA dengan
// uji paritas legacy. Aktor BUKAN dekoratif: pelanggan mengikuti kurva
// permintaan katalog asli (CURVE × jam buka), kiriman kurir tercatat per target
// dan tampil di panel seleksi. Jalur legacy dist/index.html tidak tersentuh.
import { Application, Assets, type Spritesheet } from 'pixi.js';
import { CITY, validateCatalog } from '../ts/index';
import type { SaveState } from '../ts/types';
import { buildCityScene, cityLight, pickAt, weatherOf, type CitySceneModel, type SceneSprite } from '../ts/world';
import { actorEnv, actorView, bizOps, createActorSys, deliveryOps, stepActorSys } from '../ts/actors';
import { createCityStage, type CityStage } from './world/cityStage';
import { createCamera, type CityCamera } from './world/camera';
import { createActorLayer, type ActorLayer } from './world/actorLayer';
import { createAmbience, type Ambience } from './world/ambience';
import { renderCitySceneSVG, type AtlasIndex } from './world/svgRef';
import fixture from '../../tests/fixtures/save-v3.json';

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error('#' + id + ' tidak ditemukan');
  return el as T;
};

const CITY_ID = 'sukamaju' as const;
type AtlasJson = { frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }> };

async function main(): Promise<void> {
  const errs = validateCatalog();
  $('cat').textContent = errs.length === 0 ? 'katalog SEHAT' : errs.length + ' pelanggaran';
  if (errs.length) console.error('validateCatalog', errs);

  // Atlas dari sprite yang sama dengan pack legacy (tools/build_atlas.py).
  const atlasJson: AtlasJson = await fetch('atlas.json').then(r => r.json());
  const atlasIndex: AtlasIndex = Object.fromEntries(
    Object.entries(atlasJson.frames).map(([k, f]) => [k, f.frame]));

  // Model dunia dari save fixture — hari 62 jam 0 (malam, tint aktif).
  const state = fixture as unknown as SaveState;
  const scene: CitySceneModel = buildCityScene(state, CITY_ID);
  $('city').textContent = CITY[CITY_ID].n;
  $('count').textContent = scene.entities.length + ' / ' + (scene.sprites.length - scene.entities.length);

  // Dunia hidup: jam bisa digeser lewat hook uji (setHour) — tint & permintaan
  // mengikuti rumus asli (cityLight / CURVE / raining), bukan pura-pura.
  const wseed = typeof state.wseed === 'number' ? state.wseed : 7;
  let envHour = state.hour;
  let env = actorEnv(state, CITY_ID, envHour);

  let selected: SceneSprite | null = null;
  let refMode = false;

  function refreshRef(): void {
    $('ref').innerHTML = renderCitySceneSVG(scene, atlasIndex, selected?.tile ?? null);
  }
  function refreshSelPanel(): void {
    const panel = $('sel');
    if (!selected) { panel.style.display = 'none'; return; }
    panel.style.display = 'block';
    $('selname').textContent = (selected.kind === 'biz' ? 'Bisnis ' : 'Aset ') + (selected.type || '');
    $('selinfo').textContent = 'id ' + (selected.id || '?') + ' · petak (' +
      ((selected.tile?.i ?? 0) + 1) + ',' + ((selected.tile?.j ?? 0) + 1) + ')' +
      ' · sprite "' + selected.key + '" · z ' + selected.z.toFixed(1) +
      (selected.flip ? ' · menghadap kanan' : '');
  }
  /** Baris operasi hidup (2 Hz, hemat DOM): pelanggan/kiriman nyata. */
  function refreshSelOps(sys: ReturnType<typeof createActorSys>): void {
    if (!selected || !selected.id) { $('selops').textContent = ''; return; }
    if (selected.kind === 'biz') {
      const o = bizOps(sys, selected.id);
      $('selops').textContent = 'Pelanggan dilayani ' + o.served + ' · antre ' + o.queue + ' · di dalam ' + o.inside;
    } else if (selected.type === 'gudang') {
      $('selops').textContent = 'Kiriman kurir diterima ' + deliveryOps(sys, selected.id);
    } else {
      $('selops').textContent = '';
    }
  }

  $('toggle').addEventListener('click', () => {
    refMode = !refMode;
    $('toggle').textContent = refMode ? 'Paritas: PixiJS' : 'Paritas: SVG';
    $('toggle').classList.toggle('on', refMode);
    $('ref').style.display = refMode ? 'block' : 'none';
    if (refMode) refreshRef();
  });
  // PixiJS butuh WebGL/WebGPU — kalau tidak ada, mode SVG tetap hidup.
  try {
    const app = new Application();
    await app.init({
      resizeTo: $('stage'),
      background: '#dbe9ef',
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });
    $('stage').appendChild(app.canvas);

    const sheet = await Assets.load('atlas.json') as Spritesheet;
    const stage: CityStage = createCityStage(scene, sheet);
    const camera: CityCamera = createCamera(app);
    camera.viewport.addChild(stage.root);
    app.stage.addChild(camera.viewport);

    // Dunia hidup fase 3 — sistem aktor di atas model scene yang sama.
    const sys = createActorSys(state, CITY_ID, envHour);
    const actors: ActorLayer = createActorLayer(sheet);
    stage.spriteLayer.addChild(actors.container); // depth-sort i+j bersama bangunan
    const ambience: Ambience = createAmbience();
    stage.overlay.addChild(ambience.overlay);     // hujan animasi + awan, di atas semua

    camera.onTileClick(tile => {
      selected = tile ? pickAt(scene, tile.i, tile.j) : null;
      stage.select(selected ? selected.tile! : null);
      refreshSelPanel();
      refreshSelOps(sys);
      if (refMode) refreshRef();
    });

    // Hook debug/uji (padanan window.__T legacy): snapshot aktor, ops, jam.
    (window as unknown as Record<string, unknown>).__W3 = {
      scene,
      viewport: camera.viewport,
      toScreen: (x: number, y: number) => camera.viewport.toScreen(x, y),
      selected: () => selected,
      actors: () => actorView(sys).map(v => ({ ...v })),
      ops: (id: string) => ({ ...bizOps(sys, id), delivered: deliveryOps(sys, id) }),
      debug: {
        setHour(h: number) {
          envHour = h;
          env = actorEnv(state, CITY_ID, h);
          const light = cityLight(h);
          stage.setTint(light.opacity, light.color);
        },
        /** Majukan model N detik instan (uji alur pelanggan/kurir tanpa menunggu real-time). */
        advance(sec: number) {
          for (let k = 0; k < sec; k += 0.1) stepActorSys(sys, Math.min(0.1, sec - k), env);
        },
        rainOffset: () => ambience.rainOffset(),
        raining: () => env.rain,
      },
    };

    $('reset').addEventListener('click', () => {
      camera.viewport.animate({ time: 300, position: { x: 450, y: 320 }, scale: 1 });
    });
    window.addEventListener('resize', () => {
      const el = $('stage');
      camera.resize(el.clientWidth, el.clientHeight);
    });

    // SATU jam animasi delta-time: langkah model aktor + ambience + HUD hemat
    // DOM (2×/detik, bukan tiap frame). dt dijepit 0,1 dtk agar jeda tab
    // panjang tidak melompatkan dunia.
    let acc = 0;
    app.ticker.add(t => {
      const dt = Math.min(t.deltaMS / 1000, 0.1);
      stepActorSys(sys, dt, env);
      actors.sync(actorView(sys));
      ambience.update(dt, env.rain, stage.trees);
      acc += t.deltaMS;
      if (acc >= 500) {
        acc = 0;
        const w = weatherOf(state.day, wseed);
        const light = cityLight(envHour);
        $('fps').textContent = Math.round(app.ticker.FPS) + ' fps';
        $('wx').textContent = String(envHour).padStart(2, '0') + ':00 · ' +
          (env.rain ? 'Hujan' : w.kind === 'berawan' ? 'Berawan' : 'Cerah') +
          (light.opacity > 0 ? ' · malam ' + Math.round(light.opacity * 100) + '%' : '') +
          ' · aktor ' + (sys.veh.length + sys.peds.length);
        refreshSelOps(sys);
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
    '<b>Aplikasi dunia gagal mulai.</b><p class="sub">' +
    (e instanceof Error ? e.message : String(e)) + '</p></div>');
});
