// Fase 3 — lapisan aktor PixiJS: kendaraan/pejalan/pelanggan/kurir dari
// model murni (src/ts/actors.ts). Sprite di-pool per id (spawn/despawn
// tanpa alokasi per frame), depth-sort memakai zIndex kaki (i+j) yang
// SAMA dengan sprite kota → aktor tenggelam di belakang fasad gedung
// baris depan & muncul di depannya secara benar (perbaikan atas aktor
// legacy yang selalu digambar paling atas). Tekstur bisa bertukar saat
// hujan (payung) tanpa membuang sprite.
import { Container, Sprite, type Spritesheet } from 'pixi.js';
import type { ActorView } from '../../ts/actors';

export interface ActorLayer {
  container: Container;
  /** Sinkronkan display list dengan daftar view model (dipanggil per frame).
   *  dt (detik, opsional) menggerakkan transisi arah hadap yang halus. */
  sync(views: ActorView[], dt?: number): void;
  /** Jumlah sprite aktif (HUD/tes). */
  size(): number;
}

export function createActorLayer(sheet: Spritesheet): ActorLayer {
  const container = new Container();
  container.sortableChildren = true;
  container.eventMode = 'none'; // aktor tidak boleh menelan klik kamera
  const active = new Map<number, Sprite>();
  /** Fase 9 — arah hadap halus per aktor: -1..1, berbalik dalam ±0,16 dtk
   *  (sprite "memipih" lalu berbalik) alih-alih flip seketika saat belok. */
  const facing = new Map<number, number>();
  const FLIP_RATE = 12.5;
  const pool: Sprite[] = [];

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
    sync(views, dt = 0) {
      const seen = new Set<number>();
      for (const v of views) {
        const tex = sheet.textures[v.key];
        if (!tex) continue; // frame atlas hilang → jangan crash dunia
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
        const want = v.flip ? -1 : 1;
        let f = facing.get(v.id);
        if (f === undefined || dt <= 0) f = want;                 // aktor baru / tanpa dt: langsung
        else f += Math.max(-FLIP_RATE * dt, Math.min(FLIP_RATE * dt, want - f));
        facing.set(v.id, f);
        sp.scale.x = Math.abs(sp.scale.x) * Math.sign(f || want) * Math.max(0.12, Math.abs(f));
        sp.zIndex = Math.round(v.z * 1000);
        sp.alpha = v.alpha;
        sp.visible = v.alpha > 0.01;
      }
      for (const [id, sp] of active) {
        if (seen.has(id)) continue;
        container.removeChild(sp);
        pool.push(sp);
        active.delete(id);
        facing.delete(id);
      }
    },
  };
}
