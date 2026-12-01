// Game feel (skill juragan-creative) — efek dunia berumur pendek di atas
// SATU ticker: angka melayang ("+Rp 1,2 jt" dari buku ekonomi NYATA),
// letupan partikel (debu bangun, kilau upgrade, konfeti naik level), dan
// asap cerobong pabrik yang sedang berproduksi. Semua objek di-pool dan
// dibatasi jumlahnya; lapisan non-hitable supaya kamera tetap menerima
// input. Efek hanya MERAYAKAN angka/keadaan yang ada — tidak mengubah
// ekonomi dan tidak mengarang nilai.
import { Container, Graphics, Text } from 'pixi.js';

export type BurstKind = 'dust' | 'spark' | 'confetti' | 'tap' | 'firework';

export interface WorldFx {
  layer: Container;
  /** Teks melayang naik lalu memudar di titik dunia (x,y). */
  floatText(x: number, y: number, text: string, color?: number, key?: string): void;
  /** Letupan partikel di titik dunia. */
  burst(x: number, y: number, kind: BurstKind): void;
  /** Titik cerobong yang sedang berasap (diganti utuh tiap panggilan). */
  setSmokers(points: { x: number; y: number }[]): void;
  /** dt = detik nyata (efek aksi), simDt = detik game (asap ikut jeda/kecepatan). */
  /** rain = area dunia yang terlihat saat hujan (cipratan di tanah), null bila cerah. */
  update(dt: number, simDt: number, rain?: { x: number; y: number; w: number; h: number } | null): void;
  /** Hook uji: jumlah objek aktif + total yang pernah dipicu. */
  stats(): { floats: number; parts: number; floated: number; bursts: number; smokers: number };
}

interface Float { t: Text; life: number; x: number; y: number; key?: string }
interface Part { g: Graphics; vx: number; vy: number; life: number; max: number; grav: number; grow: number; spin: number; a0: number }

const FLOAT_LIFE = 1.5, MAX_FLOATS = 14, MAX_PARTS = 140;
const CONFETTI = [0xf2b632, 0xe8833a, 0x4aa3f0, 0x45a35a, 0xd94a3c, 0xffffff];

export function createWorldFx(opts: { reducedMotion?: boolean } = {}): WorldFx {
  const layer = new Container();
  layer.zIndex = 9.5;                 // di atas penanda (9), di bawah hujan (10)
  layer.eventMode = 'none';
  const floats: Float[] = [], floatPool: Text[] = [];
  const parts: Part[] = [], partPool: Graphics[] = [];
  let smokers: { x: number; y: number }[] = [];
  let smokeAcc = 0, rainAcc = 0, floated = 0, bursts = 0, seed = 7;
  // acak ter-seed (LCG kecil) — efek tetap bisa direproduksi di test
  const rnd = (): number => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  function spawnPart(x: number, y: number, color: number, size: number, vx: number, vy: number, life: number, grav: number, grow: number, alpha: number, square: boolean, ring = false): void {
    if (parts.length >= MAX_PARTS) return;
    const g = partPool.pop() ?? new Graphics();
    g.clear();
    if (ring) g.ellipse(0, 0, size, size * 0.5).stroke({ width: 1.2, color });
    else if (square) g.rect(-size, -size * 0.6, size * 2, size * 1.2).fill(color);
    else g.circle(0, 0, size).fill(color);
    g.position.set(x, y);
    g.scale.set(1);
    g.alpha = alpha;
    g.rotation = 0;
    layer.addChild(g);
    parts.push({ g, vx, vy, life, max: life, grav, grow, spin: square ? (rnd() - 0.5) * 14 : 0, a0: alpha });
  }

  return {
    layer,
    floatText(x, y, text, color = 0x16733c, key) {
      // satu angka per sumber: yang lama dari bangunan yang sama dipercepat hilang (tanpa tumpukan)
      if (key) for (const f of floats) if (f.key === key) f.life = Math.min(f.life, 0.25);
      if (floats.length >= MAX_FLOATS) {
        const old = floats.shift()!;
        layer.removeChild(old.t);
        floatPool.push(old.t);
      }
      const t = floatPool.pop() ?? new Text({
        text: '',
        style: { fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif', fontSize: 16, fontWeight: '800', fill: 0xffffff, stroke: { color: 0xffffff, width: 5, join: 'round' } },
      });
      t.text = text;
      t.style.fill = color;
      t.anchor.set(0.5, 1);
      t.position.set(x, y);
      t.alpha = 0;
      t.scale.set(0.6);
      layer.addChild(t);
      floats.push({ t, life: FLOAT_LIFE, x, y, key });
      floated++;
    },
    burst(x, y, kind) {
      bursts++;
      if (opts.reducedMotion) return;
      if (kind === 'tap') {
        // riak ketukan: dua cincin melebar di tanah — umpan balik sentuhan
        spawnPart(x, y, 0xffffff, 5, 0, 0, 0.38, 0, 2.4, 0.9, false, true);
        spawnPart(x, y, 0xfff3c4, 3, 0, 0, 0.5, 0, 3.4, 0.7, false, true);
      } else if (kind === 'firework') {
        // kembang api: bola percik berwarna yang mekar lalu jatuh pelan (dipicu rekor laba NYATA)
        const col = CONFETTI[bursts % 5];
        for (let k = 0; k < 30; k++) {
          const a = (k / 30) * Math.PI * 2 + rnd() * 0.2, v = 55 + rnd() * 35;
          spawnPart(x, y, k % 4 ? col : 0xffffff, 1.6 + rnd() * 1.2, Math.cos(a) * v, Math.sin(a) * v * 0.9, 1.1 + rnd() * 0.5, 38, -0.5, 1, false);
        }
      } else if (kind === 'dust') {
        for (let k = 0; k < 12; k++) {
          const a = Math.PI + rnd() * Math.PI;      // setengah lingkaran ke atas
          spawnPart(x + (rnd() - 0.5) * 40, y - 4, 0xe8dcc0, 4 + rnd() * 4, Math.cos(a) * (20 + rnd() * 30), Math.sin(a) * (10 + rnd() * 18), 0.6 + rnd() * 0.3, 10, 1.6, 0.8, false);
        }
      } else if (kind === 'spark') {
        for (let k = 0; k < 14; k++) {
          const a = rnd() * Math.PI * 2, v = 30 + rnd() * 50;
          spawnPart(x, y, k % 3 ? 0xffd75e : 0xffffff, 1.8 + rnd() * 1.8, Math.cos(a) * v, Math.sin(a) * v - 30, 0.5 + rnd() * 0.35, 60, -0.6, 1, false);
        }
      } else {
        for (let k = 0; k < 46; k++) {
          const a = -Math.PI / 2 + (rnd() - 0.5) * 1.9, v = 90 + rnd() * 120;
          spawnPart(x + (rnd() - 0.5) * 60, y, CONFETTI[k % CONFETTI.length], 2.4 + rnd() * 1.6, Math.cos(a) * v, Math.sin(a) * v, 1.3 + rnd() * 0.7, 170, 0, 1, true);
        }
      }
    },
    setSmokers(points) { smokers = points; },
    update(dt, simDt, rain) {
      // cipratan hujan: cincin kecil melebar di tanah dalam area pandang
      if (rain && !opts.reducedMotion) {
        rainAcc += dt;
        while (rainAcc >= 0.035) {
          rainAcc -= 0.035;
          spawnPart(rain.x + rnd() * rain.w, rain.y + rnd() * rain.h, 0xeaf6ff, 2.2, 0, 0, 0.42, 0, 2.6, 0.75, false, true);
        }
      }
      // angka melayang: masuk membesar, naik melambat, memudar di akhir
      for (let k = floats.length - 1; k >= 0; k--) {
        const f = floats[k];
        f.life -= dt;
        const x = 1 - Math.max(0, f.life) / FLOAT_LIFE;
        f.t.y = f.y - 34 * (1 - Math.pow(1 - x, 2));
        f.t.alpha = x < 0.12 ? x / 0.12 : x > 0.7 ? Math.max(0, (1 - x) / 0.3) : 1;
        const s = x < 0.18 ? 0.6 + 0.5 * (x / 0.18) : 1.1 - 0.1 * Math.min(1, (x - 0.18) / 0.15);
        f.t.scale.set(s);
        if (f.life <= 0) {
          layer.removeChild(f.t);
          floatPool.push(f.t);
          floats.splice(k, 1);
        }
      }
      // asap cerobong: ikut waktu GAME (jeda membekukan pancaran baru)
      if (smokers.length && simDt > 0 && !opts.reducedMotion) {
        smokeAcc += simDt;
        while (smokeAcc >= 0.42) {
          smokeAcc -= 0.42;
          for (const p of smokers)
            spawnPart(p.x + (rnd() - 0.5) * 3, p.y, 0xf1f1ee, 3.2 + rnd() * 1.6, 5 + rnd() * 5, -16 - rnd() * 6, 2.2 + rnd() * 0.6, -1.5, 1.1, 0.55, false);
        }
      }
      for (let k = parts.length - 1; k >= 0; k--) {
        const p = parts[k];
        p.life -= dt;
        p.vy += p.grav * dt;
        p.g.x += p.vx * dt;
        p.g.y += p.vy * dt;
        p.g.rotation += p.spin * dt;
        const x = 1 - Math.max(0, p.life) / p.max;
        if (p.grow) p.g.scale.set(Math.max(0.1, 1 + p.grow * x));
        p.g.alpha = p.a0 * (x > 0.6 ? Math.max(0, (1 - x) / 0.4) : 1);
        if (p.life <= 0) {
          layer.removeChild(p.g);
          partPool.push(p.g);
          parts.splice(k, 1);
        }
      }
    },
    stats: () => ({ floats: floats.length, parts: parts.length, floated, bursts, smokers: smokers.length }),
  };
}
