// Fase 4 — minimap yang bisa diklik: SVG kecil dengan koordinat DUNIA yang
// sama (900×640) sehingga persegi kamera (bounds viewport) dan petak milik
// pemain digambar tanpa konversi ganda. Klik → animasi kamera ke titik
// dunia; klik petak berisi entitas juga memilih entitas itu (pintasan
// navigasi spec §Fullscreen shell: "clickable minimap with camera bounds
// and owned buildings"). Diperbarui dari event 'moved' pixi-viewport +
// saat seleksi berubah — bukan per frame.
import { GRID, TH, TW, isRoad, pickAt, tpos, type CitySceneModel, type SceneSprite } from '../../ts/world';

export interface MiniMap {
  root: HTMLElement;
  /** Persegi bounds kamera terlihat (koordinat dunia). */
  setCamera(x: number, y: number, w: number, h: number): void;
  setSelection(tile: { i: number; j: number } | null): void;
  /** Klik pemain pada titik dunia (x,y) + petak (null kalau luar grid). */
  onClickWorld(cb: (x: number, y: number, tile: { i: number; j: number } | null) => void): void;
  /** Fase 5 — titik milik baru hasil konstruksi (tanpa rebuild penuh). */
  addOwned(e: SceneSprite): void;
  /** Fase 5 (pindah) — geser titik milik ke petak barunya (tanpa redraw). */
  moveOwned(e: SceneSprite): void;
  /** Fase 5 (jual) — buang titik milik entitas yang terjual (tanpa redraw). */
  removeOwned(id: string): void;
}

/** Poligon berlian petak (rumus sama dengan cityStage.ts). */
const diamond = (x: number, y: number): string =>
  [x, y - TH / 2, x + TW / 2, y, x, y + TH / 2, x - TW / 2, y].map(v => v.toFixed(1)).join(' ');

const DOT: Record<string, string> = {
  biz: '#5F7E5C', gudang: '#A6B9CC', kos: '#D49B92', lahan: '#DCC397',
};

/** Markup titik milik pemain (dipakai render awal + addOwned fase 5). */
function dotMarkup(e: SceneSprite, x: number, y: number): string {
  const fill = DOT[e.type ?? ''] || '#5F7E5C';
  return `<circle class="mdot" data-id="${e.id}" cx="${x}" cy="${y}" r="14" fill="${fill}" stroke="#FDFBF7" stroke-width="4"/>`;
}

export function createMiniMap(scene: CitySceneModel): MiniMap {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 900 640');
  svg.classList.add('mmapsvg');

  // petak: jalan vs rumput (warna memakai palet v3)
  let tiles = '';
  for (const t of scene.tiles) {
    const [x, y] = tpos(t.i, t.j);
    tiles += `<polygon points="${diamond(x, y)}" fill="${t.road ? '#d8d1c4' : '#bcd2a2'}" stroke="#b2c897" stroke-width="4"/>`;
  }
  // entitas milik pemain: titik di pusat petak (grup terpisah — addOwned
  // fase 5 menambah titik tanpa menggambar ulang petak).
  let dots = '';
  for (const e of scene.entities) {
    if (!e.tile) continue;
    const [x, y] = tpos(e.tile.i, e.tile.j);
    dots += dotMarkup(e, x, y);
  }
  svg.innerHTML = tiles + `<g id="mdots">${dots}</g>`
    + `<rect id="camrect" x="0" y="0" width="900" height="640" fill="none" stroke="#f08c00" stroke-width="8"/>`
    + `<polygon id="selmark" points="" fill="none" stroke="#f08c00" stroke-width="8"/>`;

  const camrect = svg.querySelector('#camrect') as SVGRectElement;
  const selmark = svg.querySelector('#selmark') as SVGPolygonElement;
  const dotsG = svg.querySelector('#mdots') as SVGGElement;

  const root = document.createElement('div');
  root.id = 'mmap';
  root.className = 'card';
  root.appendChild(svg);

  let clickCb: ((x: number, y: number, tile: { i: number; j: number } | null) => void) | null = null;

  svg.addEventListener('click', ev => {
    const r = svg.getBoundingClientRect();
    if (!r.width || !clickCb) return;
    // layar → koordinat dunia (viewBox 900×640 tanpa preserveAspectRatio lain)
    const x = (ev.clientX - r.left) / r.width * 900;
    const y = (ev.clientY - r.top) / r.height * 640;
    // petak: rumus invers tpos (tileFromPoint world.ts, tanpa import tambahan)
    const u = (x - 450) / (TW / 2), v = (y - 150) / (TH / 2);
    const i = Math.round((u + v) / 2), j = Math.round((v - u) / 2);
    const tile = i >= 0 && j >= 0 && i < GRID && j < GRID ? { i, j } : null;
    clickCb(x, y, tile);
  });

  return {
    root,
    setCamera(x, y, w, h) {
      camrect.setAttribute('x', x.toFixed(0));
      camrect.setAttribute('y', y.toFixed(0));
      camrect.setAttribute('width', Math.max(8, w).toFixed(0));
      camrect.setAttribute('height', Math.max(8, h).toFixed(0));
    },
    setSelection(tile) {
      if (!tile) { selmark.setAttribute('points', ''); return; }
      const [x, y] = tpos(tile.i, tile.j);
      selmark.setAttribute('points', diamond(x, y));
    },
    onClickWorld(cb) { clickCb = cb; },
    addOwned(e) {
      if (!e.tile) return;
      const [x, y] = tpos(e.tile.i, e.tile.j);
      dotsG.insertAdjacentHTML('beforeend', dotMarkup(e, x, y));
    },
    moveOwned(e) {
      if (!e.tile) return;
      const dot = dotsG.querySelector(`[data-id="${e.id}"]`) as SVGCircleElement | null;
      if (!dot) return;
      const [x, y] = tpos(e.tile.i, e.tile.j);
      dot.setAttribute('cx', String(x));
      dot.setAttribute('cy', String(y));
    },
    removeOwned(id) {
      const dot = dotsG.querySelector(`[data-id="${id}"]`);
      if (dot) dot.remove();
    },
  };
}

/** Pilih entitas di petak minimap — memakai selektor model yang sama (pickAt). */
export function miniPick(scene: CitySceneModel, tile: { i: number; j: number } | null): SceneSprite | null {
  return tile ? pickAt(scene, tile.i, tile.j) : null;
}
