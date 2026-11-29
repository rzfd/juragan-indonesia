// Fase 2 — model dunia murni (tanpa DOM/Pixi): grid isometrik, okupansi,
// dekorasi seeded, depth-sort, seleksi petak, cuaca/pencahayaan kota.
// Rumus disalin EKSAK dari renderer SVG legacy (src/v2.js baris 46-110)
// supaya renderer PixiJS (src/app/world/) dan test paritas
// (tests/world.test.js) berbagi satu kebenaran dengan jalur legacy.
// Semua fungsi murni: state masuk sebagai argumen, tidak ada akses global.

import type { Asset, Biz, CityId, SaveState } from './types';

/* ---------- konstanta grid (identik v2.js baris 47) ---------- */
export const GRID = 8;
export const TW = 100;
export const TH = 50;
export const OX = 450;
export const OY = 150;

export const isRoad = (i: number, j: number): boolean => j === 3 || i === 4;

/** Titik tengah petak (i,j) di bidang dunia 900×640. */
export const tpos = (i: number, j: number): [number, number] => [OX + (i - j) * TW / 2, OY + (i + j) * TH / 2];

/** Hash deterministik v2.js baris 4 — disalin verbatim. */
export const hsh = (a: number, b: number): number => {
  let x = ((a * 2654435761) ^ (b * 40503 + 0x9e3779b9)) >>> 0;
  x = ((x ^ (x >>> 15)) * 2246822519) >>> 0;
  return ((x ^ (x >>> 13)) >>> 0);
};

/** Invers tpos: titik dunia → petak (dipakai seleksi bangunan). */
export const tileFromPoint = (x: number, y: number): { i: number; j: number } | null => {
  const u = (x - OX) / (TW / 2), v = (y - OY) / (TH / 2);
  const i = Math.round((u + v) / 2), j = Math.round((v - u) / 2);
  return i >= 0 && j >= 0 && i < GRID && j < GRID ? { i, j } : null;
};

/* ---------- lebar sprite & pemetaan kunci (identik v2.js/game.js) ---------- */
export const SPRW: Record<string, number> = { lahan: 150, bianglala: 130, ternak: 140, sapi: 140, karaoke: 150, gudang: 130, pertanian: 150 };
export const SPRW_DEFAULT = 122;
/** game.js baris 354 — pemetaan tipe → kunci sprite (identitas hari ini). */
export const BIMG: Record<string, string> = { kios: 'kios', warung: 'warung', sapi: 'sapi', resto: 'resto', mini: 'mini', ternak: 'ternak', pabrik: 'pabrik', gudang: 'gudang', kos: 'kos', lahan: 'lahan', kopi: 'kopi', karaoke: 'karaoke', gerobak: 'gerobak', bianglala: 'bianglala' };
export const spriteKeyOf = (type: string): string => BIMG[type] || type;

export const PLACEABLE: Record<string, 1> = { kos: 1, gudang: 1, lahan: 1 };

/* ---------- item kota (identik cityItems v2.js baris 51) ---------- */
export interface CityItem { o: Biz | Asset; kind: 'biz' | 'aset'; t: string }

export function cityItems(state: Pick<SaveState, 'biz' | 'assets'>, c: CityId): CityItem[] {
  return [
    ...state.biz.filter(b => b.city === c).map(b => ({ o: b, kind: 'biz' as const, t: b.type })),
    ...state.assets.filter(a => PLACEABLE[a.type] && a.city === c).map(a => ({ o: a, kind: 'aset' as const, t: a.type })),
  ];
}

export function occAt(state: Pick<SaveState, 'biz' | 'assets'>, c: CityId, i: number, j: number): CityItem | undefined {
  return cityItems(state, c).find(x => x.o.tile && x.o.tile.i === i && x.o.tile.j === j);
}

export function tileOk(state: Pick<SaveState, 'biz' | 'assets'>, c: CityId, i: number, j: number): boolean {
  return i >= 0 && j >= 0 && i < GRID && j < GRID && !isRoad(i, j) && !occAt(state, c, i, j);
}

/** Urutan petak preferensi saat auto-place (identik TILE_ORDER v2.js baris 53). */
export const TILE_ORDER: [number, number][] = (() => {
  const a: [number, number][] = [];
  for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) if (!isRoad(i, j)) a.push([i, j]);
  return a.sort((p, q) => (Math.abs(p[0] - 3.5) + Math.abs(p[1] - 3.5)) - (Math.abs(q[0] - 3.5) + Math.abs(q[1] - 3.5)));
})();

export function freeTile(state: Pick<SaveState, 'biz' | 'assets'>, c: CityId): { i: number; j: number } | null {
  for (const [i, j] of TILE_ORDER) if (!occAt(state, c, i, j)) return { i, j };
  return null;
}

/* ---------- cuaca & pencahayaan (identik v2.js baris 5-7, 106-111) ---------- */
export interface Weather { kind: 'cerah' | 'berawan' | 'hujan'; base: number; rs: number; re: number }

export function weatherOf(d: number, wseed: number): Weather {
  const h = hsh(d, wseed || 7) % 100;
  const kind = h < 58 ? 'cerah' : h < 82 ? 'berawan' : 'hujan';
  return { kind, base: 29 + (h % 6), rs: 10 + (h % 7), re: 10 + (h % 7) + 3 + (h % 4) };
}

export function raining(d: number, h: number, wseed: number): boolean {
  const w = weatherOf(d, wseed);
  return w.kind === 'hujan' && h >= w.rs && h < w.re;
}

/** Overlay malam/senja (identik cityLight v2.js baris 106-111). */
export function cityLight(h: number): { opacity: number; color: string } {
  const opacity = h < 5 ? .36 : h < 7 ? .36 * (7 - h) / 2 : h < 17 ? 0 : h < 19 ? .14 * (h - 17) / 2 : h < 21 ? .14 + .22 * (h - 19) / 2 : .36;
  const mix = Math.max(0, Math.min(1, (h - 19) / 2));
  const color = h >= 17 && h < 21
    ? 'rgb(' + [230, 173, 121].map((n, i) => Math.round(n + ([37, 54, 83][i] - n) * mix)).join(',') + ')'
    : '#253653';
  return { opacity, color };
}

/* ---------- latar statis (identik cityScene v2.js baris 61-66) ---------- */
export const SCENERY = {
  skyTop: '#dbe9ef', skyBottom: '#f4efe7',
  mound1: { cx: 200, cy: 150, rx: 260, ry: 70, fill: '#d6e2c9' },
  mound2: { cx: 700, cy: 140, rx: 300, ry: 80, fill: '#cfdcc0' },
  cliffLeft: '#c9a37a', cliffBottom: '#b48c63', cliffDrop: 22,
} as const;

/** Poligon tepi pulau kiri & kanan-bawah grid (v2.js baris 64-66). */
export function cliffPolygons(): { left: [number, number][]; bottom: [number, number][] } {
  const L = tpos(0, GRID - 1), B = tpos(GRID - 1, GRID - 1), R = tpos(GRID - 1, 0);
  const lx = L[0] - TW / 2, ly = L[1], bx = B[0], byy = B[1] + TH / 2, rx = R[0] + TW / 2, ry = R[1];
  const d = SCENERY.cliffDrop;
  return {
    left: [[lx, ly], [bx, byy], [bx, byy + d], [lx, ly + d]],
    bottom: [[bx, byy], [rx, ry], [rx, ry + d], [bx, byy + d]],
  };
}

/* ---------- model scene ---------- */
export interface SceneSprite {
  kind: 'biz' | 'aset' | 'pohon' | 'lampu';
  key: string;             // kunci atlas
  x: number; y: number;    // jangkar bawah-tengah sprite
  w: number;
  z: number;               // kunci depth-sort (naik = digambar belakangan)
  flip?: boolean;
  id?: string;             // id entitas biz/aset
  type?: string;           // tipe asli
  tile?: { i: number; j: number };
}

export interface CitySceneModel {
  city: CityId;
  tiles: { i: number; j: number; road: boolean }[];
  sprites: SceneSprite[];   // gabungan entitas+dekorasi, TERURUT z naik
  entities: SceneSprite[];  // subset biz/aset (seleksi)
  tint: { color: string; opacity: number };
  rain: boolean;
  hour: number;
}

/**
 * Sprite entitas (biz/aset) di petak — aturan PERSIS blok okupansi
 * buildCityScene (posisi/jangkar/lebar/depth-sort), dipakai ulang oleh
 * mode bangun fase 5 supaya bangunan hasil konstruksi tampil identik
 * tanpa rebuild scene penuh.
 */
export function entitySprite(
  kind: 'biz' | 'aset', t: string, id: string, tile: { i: number; j: number }, flip = false,
): SceneSprite {
  const [x, y] = tpos(tile.i, tile.j);
  const w = SPRW[t] ?? SPRW_DEFAULT;
  return {
    kind, key: spriteKeyOf(t), x, y: y + TH / 2 + 6, w, z: tile.i + tile.j + .5,
    flip, id, type: t, tile: { i: tile.i, j: tile.j },
  };
}

/**
 * Dekorasi ter-seed untuk satu petak KOSONG (pohon/lampu) — aturan PERSIS
 * blok else-if buildCityScene (v2.js baris 77-78). Dipakai ulang oleh mode
 * pindah/jual fase 5: dekorasi petak yang dikosongkan tumbuh kembali
 * deterministik, tanpa rebuild scene penuh.
 */
export function decorAt(
  state: Pick<SaveState, 'biz' | 'assets'>, c: CityId, i: number, j: number,
): SceneSprite | null {
  const [x, y] = tpos(i, j);
  if (occAt(state, c, i, j)) return null;
  if (!isRoad(i, j) && hsh(i * 31 + j, c.length * 97) % 100 < 30) {
    return {
      kind: 'pohon',
      key: ['pohon1', 'pohon2', 'pohon3', 'kelapa'][hsh(i, j + c.length) % 4],
      x: x + (hsh(j, i) % 20 - 10), y: y + 12, w: 52, z: i + j + .2,
      tile: { i, j },
    };
  }
  if (!isRoad(i, j) && (isRoad(i + 1, j) || isRoad(i, j + 1)) && hsh(i, j * 7) % 100 < 20) {
    return { kind: 'lampu', key: 'lampu', x: x + 30, y: y + 10, w: 18, z: i + j + .1, tile: { i, j } };
  }
  return null;
}

/**
 * Susun scene kota dari state (rule identik cityScene v2.js baris 58-80):
 * entitas di petak okupansi (z=i+j+.5), pohon seeded di petak kosong
 * (z=i+j+.2), lampu jalan di petak kosong sebelah jalan (z=i+j+.1),
 * lalu semua diurut menaik = urutan gambar depth-sort i+j.
 * Pohon/lampu membawa petak asalnya (field `tile`) sejak fase 5 — dipakai
 * untuk membuang dekorasi saat petak dibangun, tanpa rebuild penuh.
 * Aturan dekorasi = decorAt() (satu sumber dengan regrow mode pindah/jual).
 */
export function buildCityScene(state: Pick<SaveState, 'biz' | 'assets' | 'hour' | 'day' | 'wseed'>, c: CityId, hour = state.hour): CitySceneModel {
  const tiles: { i: number; j: number; road: boolean }[] = [];
  for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) tiles.push({ i, j, road: isRoad(i, j) });

  const sprites: SceneSprite[] = [];
  for (const s of tiles) {
    const it = occAt(state, c, s.i, s.j);
    if (it) {
      sprites.push(entitySprite(it.kind, it.t, it.o.id, s, (it.o as { flip?: boolean }).flip === true));
    } else {
      const dec = decorAt(state, c, s.i, s.j);
      if (dec) sprites.push(dec);
    }
  }
  sprites.sort((a, b) => a.z - b.z);

  const wseed = typeof state.wseed === 'number' ? state.wseed : 7;
  return {
    city: c, tiles, sprites,
    entities: sprites.filter(s => s.kind === 'biz' || s.kind === 'aset'),
    tint: cityLight(hour),
    rain: raining(state.day, hour, wseed),
    hour,
  };
}

/** Seleksi: entitas di petak (paling atas menang — satu entitas per petak). */
export function pickAt(scene: CitySceneModel, i: number, j: number): SceneSprite | null {
  return scene.entities.find(s => s.tile && s.tile.i === i && s.tile.j === j) || null;
}
