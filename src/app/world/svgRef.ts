// Fase 2 — renderer referensi SVG dari model scene yang SAMA dengan Pixi.
// Dipakai toggle "Paritas" di app: membandingkan dua renderer satu sumber.
// Bukan salinan renderer legacy (legacy hidup di dist/index.html) — markup
// dihasilkan ulang dari CitySceneModel dengan semantik gambar yang identik
// (posisi, warna petak, depth-sort, jangkar bawah-tengah, tint, hujan).
import { SCENERY, TH, TW, cliffPolygons, tpos, type CitySceneModel } from '../../ts/world';
import { WORLD_H, WORLD_W } from './cityStage';

/** Index frame atlas { key: {x,y,w,h} } — dari atlas.json tools/build_atlas.py. */
export type AtlasIndex = Record<string, { x: number; y: number; w: number; h: number }>;

const esc = (s: string): string => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const n1 = (v: number): string => v.toFixed(1);

/** Gambar scene sebagai SVG (string). Sprite dipotong dari atlas.png via clipPath. */
export function renderCitySceneSVG(scene: CitySceneModel, atlas: AtlasIndex, sel: { i: number; j: number } | null): string {
  const keys = [...new Set(scene.sprites.map(s => s.key))].filter(k => atlas[k]);
  const defs = keys.map(k => {
    const f = atlas[k];
    return `<clipPath id="cp-${k}"><rect x="0" y="0" width="${f.w}" height="${f.h}"/></clipPath>`;
  }).join('');

  let g = `<defs><linearGradient id="skyref" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${SCENERY.skyTop}"/><stop offset="1" stop-color="${SCENERY.skyBottom}"/></linearGradient>${defs}</defs>`;
  g += `<rect width="${WORLD_W}" height="${WORLD_H}" fill="url(#skyref)"/>`;
  g += `<ellipse cx="${SCENERY.mound1.cx}" cy="${SCENERY.mound1.cy}" rx="${SCENERY.mound1.rx}" ry="${SCENERY.mound1.ry}" fill="${SCENERY.mound1.fill}"/>`;
  g += `<ellipse cx="${SCENERY.mound2.cx}" cy="${SCENERY.mound2.cy}" rx="${SCENERY.mound2.rx}" ry="${SCENERY.mound2.ry}" fill="${SCENERY.mound2.fill}"/>`;
  const cliff = cliffPolygons();
  const pts = (a: [number, number][]) => a.map(p => n1(p[0]) + ',' + n1(p[1])).join(' ');
  g += `<polygon points="${pts(cliff.left)}" fill="${SCENERY.cliffLeft}"/>`;
  g += `<polygon points="${pts(cliff.bottom)}" fill="${SCENERY.cliffBottom}"/>`;

  const diamond = (x: number, y: number) => pts([[x, y - TH / 2], [x + TW / 2, y], [x, y + TH / 2], [x - TW / 2, y]]);
  for (const t of scene.tiles) {
    const [x, y] = tpos(t.i, t.j);
    g += `<polygon points="${diamond(x, y)}" fill="${t.road ? '#d8d1c4' : (t.i + t.j) % 2 ? '#c2d6a8' : '#bcd2a2'}" stroke="${t.road ? '#cfc6b6' : '#b2c897'}" stroke-width="1" data-t="${t.i},${t.j}"/>`;
    if (t.road && !(t.i === 4 && t.j === 3)) {
      const a = t.j === 3 ? [x - 18, y - 9, x + 18, y + 9] : [x + 18, y - 9, x - 18, y + 9];
      g += `<line x1="${n1(a[0])}" y1="${n1(a[1])}" x2="${n1(a[2])}" y2="${n1(a[3])}" stroke="#fffaf0" stroke-width="3" stroke-dasharray="9 7"/>`;
    }
  }
  if (sel) {
    const [x, y] = tpos(sel.i, sel.j);
    g += `<polygon points="${diamond(x, y)}" fill="none" stroke="#f08c00" stroke-width="3"/>`;
  }
  // depth-sort sudah terurut z naik di model — gambar berurutan.
  for (const s of scene.sprites) {
    const f = atlas[s.key];
    if (!f) continue;
    const h = s.w * (f.h / f.w);
    const px = s.x - s.w / 2, py = s.y - h;
    g += `<g transform="translate(${n1(px)} ${n1(py)})">` +
      `<g clip-path="url(#cp-${s.key})"${s.kind === 'biz' ? ` data-biz="${esc(s.id || '')}"` : ''}>` +
      `<image href="atlas.png" x="${-f.x}" y="${-f.y}" width="${f.w}" height="${f.h}"/></g></g>`;
  }
  if (scene.tint.opacity > 0) {
    g += `<rect width="${WORLD_W}" height="${WORLD_H}" fill="${scene.tint.color}" opacity="${scene.tint.opacity.toFixed(3)}"/>`;
  }
  return `<svg class="cityref" viewBox="40 60 820 520" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Referensi SVG scene kota">${g}</svg>`;
}
