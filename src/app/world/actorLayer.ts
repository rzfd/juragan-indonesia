// Fase 3 — lapisan aktor PixiJS: kendaraan/pejalan/pelanggan/kurir dari
// model murni (src/ts/actors.ts). Sprite di-pool per id (spawn/despawn
// tanpa alokasi per frame), depth-sort memakai zIndex kaki (i+j) yang
// SAMA dengan sprite kota → aktor tenggelam di belakang fasad gedung
// baris depan & muncul di depannya secara benar (perbaikan atas aktor
// legacy yang selalu digambar paling atas). Tekstur bisa bertukar saat
// hujan (payung) tanpa membuang sprite.
import { Container, Sprite, type Spritesheet } from 'pixi.js';
import type { ActorView } from '../../ts/actors';
import { bridgeSprite, softGlowTexture } from './cityStage';

export interface ActorLayer {
  container: Container;
  /** Sinkronkan display list dengan daftar view model (dipanggil per frame).
   *  dt (detik, opsional) menggerakkan transisi arah hadap yang halus. */
  sync(views: ActorView[], dt?: number, night?: number): void;
  /** Bayangan lembut di kaki aktor (lapisan tanah) — pasang di bawah sprite kota. */
  shadows: Container;
  /** Lampu kendaraan saat malam (lapisan di atas tint malam). */
  lights: Container;
  /** Jumlah sprite aktif (HUD/tes). */
  size(): number;
}

export function createActorLayer(sheet: Spritesheet): ActorLayer {
  const container = new Container();
  container.sortableChildren = true;
  // pagar sisi dekat jembatan 3D: dilapis DI ATAS kendaraan yang melintas (z di atas semua aktor di jembatan)
  const railTex = sheet.textures['jembatan_depan'];
  if (railTex) {
    const rail = bridgeSprite(railTex);
    rail.eventMode = 'none';
    rail.zIndex = 15400;
    container.addChild(rail);
  }
  container.eventMode = 'none'; // aktor tidak boleh menelan klik kamera
  const active = new Map<number, Sprite>();
  /** Fase 9 — arah hadap halus per aktor: -1..1, berbalik dalam ±0,16 dtk
   *  (sprite "memipih" lalu berbalik) alih-alih flip seketika saat belok. */
  const facing = new Map<number, number>();
  const FLIP_RATE = 12.5;
  const pool: Sprite[] = [];

  const shadows = new Container();
  shadows.zIndex = -14;
  shadows.eventMode = 'none';
  const lights = new Container();
  lights.zIndex = 6.5;
  lights.eventMode = 'none';
  const shadowOf = new Map<number, Sprite>(), lightOf = new Map<number, Sprite>();
  const blobPool: Sprite[] = [];
  const blob = (parent: Container): Sprite => {
    const b = blobPool.pop() ?? new Sprite(softGlowTexture());
    b.anchor.set(0.5);
    b.blendMode = 'normal';
    parent.addChild(b);
    return b;
  };
  const VEHICLE = new Set(['motor', 'kurir', 'angkot', 'truck']);
  const walk = new Map<number, { x: number; y: number; d: number; still: number; ax: number; ay: number; up: boolean }>();

  const obtain = (): Sprite => {
    const sp = pool.pop();
    if (sp) return sp;
    const s = new Sprite();
    s.anchor.set(0.5, 1);
    s.eventMode = 'none';
    return s;
  };

  return {
    container,
    size: () => active.size,
    shadows,
    lights,
    sync(views, dt = 0, night = 0) {
      const seen = new Set<number>();
      for (const v of views) {
        // aktor dunia memakai model 3D bila ada (potret UI tetap ilustrasi asli)
        const base0 = sheet.textures[v.key + '3d'] ? v.key + '3d' : v.key;
        // variasi warga/kendaraan dari id aktor (ibu berhijab, petani, anak sekolah, angkot biru, …) bila framenya ada
        const vn = v.id % 4;
        const base = vn > 0 && sheet.textures[base0 + '_v' + vn] ? base0 + '_v' + vn
          : vn > 1 && sheet.textures[base0 + '_v1'] && v.id % 2 === 0 ? base0 + '_v1' : base0;
        let tex = sheet.textures[base];
        if (!tex) continue; // frame atlas hilang → jangan crash dunia
        // jejak gerak: jarak tempuh (bingkai langkah) + arah layar (tampak belakang saat menjauh)
        let w = walk.get(v.id);
        if (!w) { w = { x: v.x, y: v.y, d: 0, still: 1, ax: v.x, ay: v.y, up: false }; walk.set(v.id, w); }
        else {
          const step = Math.hypot(v.x - w.x, v.y - w.y);
          w.x = v.x; w.y = v.y;
          if (step > 0.02 && step < 20) { w.d += step; w.still = 0; } else w.still += dt;
          if (step >= 20) { w.ax = v.x; w.ay = v.y; }                 // teleport/lintasan baru: mulai lagi
          else if (Math.hypot(v.x - w.ax, v.y - w.ay) > 5) { w.up = v.y < w.ay - 1.2; w.ax = v.x; w.ay = v.y; }
        }
        const frame = sheet.textures[base + '_a'] && w.still < 0.25 ? (Math.floor(w.d / 3.2) % 2 ? '_b' : '_a') : '';
        const up = w.up && !!sheet.textures[base + frame + '_n'];
        tex = sheet.textures[base + frame + (up ? '_n' : '')] ?? tex;
        seen.add(v.id);
        let sp = active.get(v.id);
        if (!sp) {
          sp = obtain();
          sp.texture = tex;
          container.addChild(sp);
          active.set(v.id, sp);
        } else if (sp.texture !== tex) {
          sp.texture = tex; // hujan ↔ cerah: staf ↔ payung
        }
        sp.position.set(v.x, v.y);
        sp.width = v.w;
        sp.height = v.w * (tex.height / tex.width);
        const want = v.flip !== up ? -1 : 1;   // tampak belakang dicerminkan terbalik dari tampak depan
        let f = facing.get(v.id);
        if (f === undefined || dt <= 0) f = want;                 // aktor baru / tanpa dt: langsung
        else f += Math.max(-FLIP_RATE * dt, Math.min(FLIP_RATE * dt, want - f));
        facing.set(v.id, f);
        sp.scale.x = Math.abs(sp.scale.x) * Math.sign(f || want) * Math.max(0.12, Math.abs(f));
        sp.zIndex = Math.round(v.z * 1000);
        sp.alpha = v.alpha;
        sp.visible = v.alpha > 0.01;
        // bayangan kaki: membuat aktor "menapak" tanah
        const veh = VEHICLE.has(v.key);
        let sh = shadowOf.get(v.id);
        if (!sh) { sh = blob(shadows); sh.tint = 0x16301a; shadowOf.set(v.id, sh); }
        sh.position.set(v.x + (veh ? 3 : 1.5), v.y - (veh ? 3 : 1));
        sh.width = v.w * (veh ? 1.25 : 1.3);
        sh.height = v.w * (veh ? 0.42 : 0.5);
        sh.alpha = 0.42 * v.alpha;
        sh.visible = sp.visible;
        // lampu depan kendaraan saat gelap (mengikuti arah hadap)
        if (veh && night > 0.05) {
          let lt = lightOf.get(v.id);
          if (!lt) { lt = blob(lights); lt.tint = 0xfff0b8; lt.blendMode = 'add'; lightOf.set(v.id, lt); }
          const dirX = Math.sign(sp.scale.x) || 1;
          lt.position.set(v.x + dirX * v.w * 0.55, v.y - v.w * 0.12);
          lt.width = v.w * 1.7;
          lt.height = v.w * 0.75;
          lt.alpha = 0.6 * night * v.alpha;
          lt.visible = sp.visible;
        } else {
          const lt = lightOf.get(v.id);
          if (lt) lt.visible = false;
        }
      }
      for (const [id, sp] of active) {
        if (seen.has(id)) continue;
        container.removeChild(sp);
        pool.push(sp);
        active.delete(id);
        facing.delete(id);
        walk.delete(id);
        for (const m of [shadowOf, lightOf]) {
          const b = m.get(id);
          if (b) { b.parent?.removeChild(b); blobPool.push(b); m.delete(id); }
        }
      }
    },
  };
}
