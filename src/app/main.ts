// Fase 2 — entry dunia v3: renderer kota PixiJS berdampingan dengan SVG
// referensi (toggle paritas). Sumber data: src/ts (katalog + model dunia),
// save fixture hasil 40 hari (tests/fixtures/save-v3.json) — state yang
// SAMA dengan yang dipakai uji paritas legacy (tests/world.test.js).
// Jalur legacy dist/index.html tidak tersentuh.
import { Application, Assets, type Spritesheet } from 'pixi.js';
import { CITY, validateCatalog } from '../ts/index';
import type { SaveState } from '../ts/types';
import { buildCityScene, pickAt, type CitySceneModel, type SceneSprite } from '../ts/world';
import { createCityStage, type CityStage } from './world/cityStage';
import { createCamera, type CityCamera } from './world/camera';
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
  $('wx').textContent = String(state.hour).padStart(2, '0') + ':00' + (scene.rain ? ' · hujan' : '') +
    ' · malam ' + Math.round(scene.tint.opacity * 100) + '%';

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

    camera.onTileClick(tile => {
      selected = tile ? pickAt(scene, tile.i, tile.j) : null;
      stage.select(selected ? selected.tile! : null);
      refreshSelPanel();
      if (refMode) refreshRef();
    });

    // Hook debug/uji (padanan window.__T legacy): posisi layar petak & state.
    (window as unknown as Record<string, unknown>).__W3 = {
      scene,
      viewport: camera.viewport,
      toScreen: (x: number, y: number) => camera.viewport.toScreen(x, y),
      selected: () => selected,
    };

    $('reset').addEventListener('click', () => {
      camera.viewport.animate({ time: 300, position: { x: 450, y: 320 }, scale: 1 });
    });
    window.addEventListener('resize', () => {
      const el = $('stage');
      camera.resize(el.clientWidth, el.clientHeight);
    });

    // FPS readout hemat DOM: maksimal 2× per detik, bukan tiap frame.
    let acc = 0;
    app.ticker.add(t => {
      acc += t.deltaMS;
      if (acc >= 500) { acc = 0; $('fps').textContent = Math.round(app.ticker.FPS) + ' fps'; }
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
