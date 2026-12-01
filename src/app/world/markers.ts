// Fase 9 — QA visual P1-10 (docs/VISUAL-QA.md): gelembung penanda di atas
// setiap bangunan milik pemain, seperti referensi pemilik
// (docs/design/references/master-gameplay.png). Ikon = kategori katalog
// (data asli T/A, bukan karangan); titik merah = masalah NYATA dari state
// (bisnis dijeda / kekurangan bahan — flag legacy `paused` / `short`).
// Klik gelembung = pilih bangunan. Digambar vektor (tanpa aset baru),
// dibangun ulang hanya bila tanda tangan posisi+status berubah.
import { Container, Graphics, Text, type Spritesheet } from 'pixi.js';
import type { SceneSprite } from '../../ts/world';

export type MarkerCat = 'Kuliner' | 'Retail' | 'Produksi' | 'Hiburan' | 'Properti' | 'Lahan' | 'Lain';

export interface MarkerInfo { cat: MarkerCat; alert: boolean; /** level bangunan (lencana kecil) */ level?: number }

export interface Markers {
  layer: Container;
  /** Sinkronkan dengan entitas scene; info(id) memberi kategori & status. */
  sync(entities: SceneSprite[], info: (e: SceneSprite) => MarkerInfo): void;
  /** Klik gelembung → id entitas. */
  onPick(cb: (id: string) => void): void;
  /** true bila klik penanda terjadi barusan (abaikan klik petak di bawahnya). */
  justPicked(): boolean;
  /** Game feel — penanda melayang naik-turun lembut (t = detik berjalan). */
  bob(t: number): void;
  /** Hook uji: jumlah penanda + jumlah yang beralarm. */
  stats(): { count: number; alerts: number };
}

const CAT_COLOR: Record<MarkerCat, number> = {
  Kuliner: 0xe8833a, Retail: 0x3d8bd4, Produksi: 0x9a6b3f, Hiburan: 0x9b5bd0,
  Properti: 0x2f9d8f, Lahan: 0x4f9d4a, Lain: 0x7d8579,
};

/** Gambar ikon kategori di (0,0), ukuran ±10 px. */
function drawIcon(g: Graphics, cat: MarkerCat): void {
  const c = CAT_COLOR[cat];
  switch (cat) {
    case 'Kuliner': // mangkuk + uap
      g.moveTo(-9, -1).lineTo(9, -1).arc(0, -1, 9, 0, Math.PI).closePath().fill(c);
      g.moveTo(-4, -5).quadraticCurveTo(-2, -8, -4, -11).moveTo(1, -5).quadraticCurveTo(3, -8, 1, -11)
        .stroke({ width: 1.8, color: c, cap: 'round' });
      break;
    case 'Retail': // troli belanja
      g.moveTo(-10, -8).lineTo(-6, -8).lineTo(-3, 3).lineTo(8, 3).lineTo(10, -5).lineTo(-5, -5)
        .stroke({ width: 2.2, color: c, join: 'round', cap: 'round' });
      g.circle(-2, 7, 2).fill(c).circle(7, 7, 2).fill(c);
      break;
    case 'Produksi': // peti
      g.rect(-9, -7, 18, 15).fill(c);
      g.moveTo(-9, -2).lineTo(9, -2).moveTo(-3, -7).lineTo(-3, 8).moveTo(3, -7).lineTo(3, 8)
        .stroke({ width: 1.4, color: 0xffffff, alpha: 0.75 });
      break;
    case 'Hiburan': { // bintang
      const pts: number[] = [];
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? 4.4 : 10, a = -Math.PI / 2 + k * Math.PI / 5;
        pts.push(Math.cos(a) * r, Math.sin(a) * r + 1);
      }
      g.poly(pts).fill(c);
      break;
    }
    case 'Properti': // rumah
      g.poly([-10, -1, 0, -10, 10, -1]).fill(c);
      g.rect(-7, -1, 14, 10).fill(c);
      g.rect(-2, 3, 4, 6).fill(0xffffff);
      break;
    case 'Lahan': // daun
      g.moveTo(-8, 8).quadraticCurveTo(-9, -8, 9, -9).quadraticCurveTo(8, 7, -8, 8).fill(c);
      g.moveTo(-6, 6).lineTo(5, -5).stroke({ width: 1.4, color: 0xffffff, alpha: 0.8 });
      break;
    default:
      g.circle(0, 0, 6).fill(c);
  }
}

export function createMarkers(sheet: Spritesheet): Markers {
  const layer = new Container();
  layer.zIndex = 9;              // di atas tint malam (5) supaya tetap terbaca, di bawah hujan (10)
  layer.sortableChildren = true;
  let sig = '';
  let pickCb: ((id: string) => void) | null = null;
  let pickedAt = -1;
  let count = 0, alerts = 0;

  function bubble(e: SceneSprite, info: MarkerInfo): Container {
    const tex = sheet.textures[e.key];
    const h = tex ? e.w * (tex.height / tex.width) : 60;
    const m = new Container();
    m.position.set(e.x, e.y - h - 6);
    m.zIndex = Math.round(e.z * 1000);
    const g = new Graphics();
    // bayangan lembut + gelembung + ekor
    g.ellipse(0, 18, 9, 3).fill({ color: 0x343a36, alpha: 0.18 });
    g.poly([-6, 9, 6, 9, 0, 17]).fill(0xffffff).stroke({ width: 1.4, color: 0xd9d1bd });
    g.circle(0, 0, 15).fill(0xffffff).stroke({ width: 2, color: 0xd9d1bd });
    g.poly([-5.4, 10, 5.4, 10, 0, 15]).fill(0xffffff);   // tutup sambungan ekor
    m.addChild(g);
    const ic = new Graphics();
    drawIcon(ic, info.cat);
    ic.scale.set(0.95);
    m.addChild(ic);
    if (info.alert) {
      const a = new Graphics();
      a.circle(11, -11, 6).fill(0xd94a3c).stroke({ width: 2, color: 0xffffff });
      a.rect(10.2, -14.5, 1.6, 4.2).fill(0xffffff).rect(10.2, -9, 1.6, 1.6).fill(0xffffff);
      m.addChild(a);
    }
    if (info.level && info.level > 0) {
      // lencana level (data nyata) di kanan-bawah gelembung
      const b = new Graphics();
      b.roundRect(5, 6, 20, 13, 6.5).fill(0x5f7e5c).stroke({ width: 1.5, color: 0xffffff });
      m.addChild(b);
      const t = new Text({ text: String(info.level), style: { fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif', fontSize: 10, fontWeight: '800', fill: 0xffffff } });
      t.anchor.set(0.5);
      t.position.set(15, 12.5);
      m.addChild(t);
    }
    m.eventMode = 'static';
    m.cursor = 'pointer';
    m.on('pointertap', () => {
      pickedAt = performance.now();
      if (e.id && pickCb) pickCb(e.id);
    });
    return m;
  }

  return {
    layer,
    sync(entities, info) {
      const infos = entities.map(e => info(e));
      const next = entities.map((e, k) => `${e.id}@${Math.round(e.x)},${Math.round(e.y)}:${e.key}:${infos[k].cat}:${infos[k].alert ? 1 : 0}:${infos[k].level ?? 0}`).join('|');
      if (next === sig) return;
      sig = next;
      for (const ch of layer.removeChildren()) ch.destroy({ children: true });
      count = 0; alerts = 0;
      entities.forEach((e, k) => {
        if (!e.id) return;
        layer.addChild(bubble(e, infos[k]));
        count++;
        if (infos[k].alert) alerts++;
      });
    },
    bob(t) {
      layer.children.forEach((m, k) => { m.pivot.y = Math.sin(t * 2.2 + k * 1.3) * 2.2; });
    },
    onPick(cb) { pickCb = cb; },
    justPicked() { return performance.now() - pickedAt < 250; },
    stats() { return { count, alerts }; },
  };
}
