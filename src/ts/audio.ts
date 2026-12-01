// Fase 7 subsistem 2 — MESIN AUDIO v3 (sintetis, TANPA file eksternal;
// spec §Audio and tutorial: "city/traffic/rain ambience … UI sounds;
// master/music/SFX/mute persisted, respect autoplay"). Salinan EKSAK
// mesin WebAudio legacy src/v2.js baris 34–44:
// - AU        v2.js 35 — wadah mesin {ctx, g:{amb,mus,sfx}, amb, next};
// - auInit    v2.js 36 — AudioContext + 3 gain (amb/mus/sfx → destination)
//              + buffer noise 2 detik (integrator bocor `l=(l+.02*(rand*2-1))
//              /1.02`, amplitudo ×3 = suasana kota) → lowpass 500 → loop
//              forever ke gain amb + `setInterval(auMusic,250)`; ctor
//              tak ada/boleh → jujur diam; KEGAGALAN → try/catch ctx=null
//              (fail-soft legacy, halaman tak pernah mati karena audio);
// - auApply   v2.js 40 — koefisien EKSAK .18/.12/.25 × vol × (mute?0:1),
//              fallback `vol||{amb:.4,mus:.3,sfx:.6}` (migrate() legacy);
// - SCALE/tone v2.js 41–42 — osilator + amplop (set 0 → linearRamp g pada
//              t+.01 → exponentialRamp .0001 pada t+dur, stop t+dur+.05);
// - auMusic   v2.js 43 — musik loop 16 langkah × .33 dtk (pola
//              [0,4,2,5,7,5,4,2,0,2,4,7,9,7,5,4], nada segitiga 392Hz/2
//              × 2^(SCALE[pat]/12) tiap langkah genap, bass 98Hz tiap
//              langkah kelipatan-4), look-ahead .6 dtk, catch-up
//              `next<now → now+.1`; guard ctx/mute/vol.mus=0/document.
//              hidden (tab tersembunyi hening, timer tetap hidup);
// - sfx       v2.js 44 — ok (880+1320 sine) · err (220 square) ·
//              coin (1568+2093 square) · DEFAULT/UI (660 sine .06).
// Paritas DIBUKTIKAN tests/audio.test.js: blok sumber legacy 34–44
// dibaca dari src/v2.js ASLI lalu di-eval di VM dengan mock AudioContext
// perekam; modul ini dijalankan atas masukan/set RNG sama → seluruh
// operasi node (gain/osilator/amplop/buffer/interval) identik
// byte-per-byte.
//
// PANGGILAN sfx disalin PER TEMPAT legacy (lapisan aplikasi main.ts):
// - toast()  → sfx('err' bila bad, 'ok' selainnya) — v2.js 27;
// - kconfirm → sfx('coin') setelah bangunan sukses — game.js 716;
// - klik aksi → sfx('tap') — delegasi klik [data-a] game.js 729
//   (padanan v3: tombol/baris klik-able, listener capture supaya tap
//   BUNYI SEBELUM aksi seperti urutan legacy).
//
// PENYIMPANGAN JUJUR (didokumentasikan, tidak ada padanan legacy):
// 1. `resume()` — legacy mengandalkan AudioContext dibuat DI DALAM
//    handler gesture (pointerdown game.js 739) sehingga autoplay policy
//    terpenuhi secara implisit, tapi tidak pernah menangani ctx yang
//    tertahan 'suspended' (mis. dibuat di luar gesture, atau ditahan
//    ulang oleh OS/browser). v3 menambah SATU hook: pemanggil memanggil
//    resume() pada input — no-op kecuali ctx benar tertahan. Spec
//    "respect autoplay" jadi benar-benar dipegang, bukan kebetulan.
// 2. `calls()` — penghitung diagnostik murni (dipakai uji browser
//    membuktikan pemanggilan sfx nyata; tidak mengubah perilaku).
// Tidak ada yang lain: gain/amplop/pola/guard disalin apa adanya.
import type { SaveState } from './types';

/** Struktur AudioContext yang dipakai mesin — cukup untuk AudioContext
 *  sungguhan (assignable struktural) DAN mock perekam di test node. */
export interface AudioParamLike {
  value: number;
  setValueAtTime(v: number, t: number): unknown;
  linearRampToValueAtTime(v: number, t: number): unknown;
  exponentialRampToValueAtTime(v: number, t: number): unknown;
}
export interface AudioNodeLike { connect(dest: AudioNodeLike): unknown }
export interface GainLike extends AudioNodeLike { gain: AudioParamLike }
export interface OscillatorLike extends AudioNodeLike {
  type: string;
  frequency: AudioParamLike;
  start(t?: number): unknown;
  stop(t: number): unknown;
}
export interface BiquadFilterLike extends AudioNodeLike {
  type: string;
  frequency: AudioParamLike;
}
export interface BufferSourceLike extends AudioNodeLike {
  buffer: unknown;
  loop: boolean;
  start(t?: number): unknown;
}
export interface AudioBufferLike { getChannelData(ch: number): Float32Array }
export interface AudioCtxLike {
  currentTime: number;
  sampleRate: number;
  destination: AudioNodeLike;
  state?: string;
  resume?(): unknown;
  createGain(): GainLike;
  createOscillator(): OscillatorLike;
  createBuffer(ch: number, len: number, rate: number): AudioBufferLike;
  createBufferSource(): BufferSourceLike;
  createBiquadFilter(): BiquadFilterLike;
}

/** Deps suntikan (semua opsional — default = WebAudio browser):
 *  disuntik penuh oleh tests/audio.test.js untuk paritas node. */
export interface AudioDeps {
  /** `window.AudioContext || window.webkitAudioContext` — dibaca PER
   *  PANGGILAN init (padanan legacy yang membaca window tiap auInit,
   *  sehingga ctor yang gagal bisa dicoba lagi setelah tersedia). */
  ctxCtor?: new () => AudioCtxLike;
  /** `document.hidden` (guard auMusic) — default global document. */
  hidden?: () => boolean;
  /** Pemasang interval musik — default global setInterval. */
  setInterval?: (fn: () => void, ms: number) => unknown;
  /** RNG buffer noise — default Math.random (urutan tidak masuk save). */
  random?: () => number;
}

export interface AudioEngine {
  /** auInit (v2.js 36) — idempoten (guard AU.ctx), fail-soft. */
  init(): void;
  /** auApply (v2.js 40) — no-op tanpa ctx. */
  apply(): void;
  /** sfx(k) (v2.js 44) — 'ok'|'err'|'coin'|lainnya=nada UI; guard
   *  ctx + set.mute (hening saat dibisukan, persis legacy). */
  sfx(k: string): void;
  /** auMusic (v2.js 43) — satu tik pemijahan (interval 250ms). */
  music(): void;
  /** Tambahan jujur v3 (lihat header): resume bila ctx tertahan. */
  resume(): void;
  /** Diagnostik: context hidup? */
  live(): boolean;
  /** Diagnostik uji: nilai gain nyata amb/mus/sfx (null bila mesin mati). */
  gains(): { amb: number; mus: number; sfx: number } | null;
  /** Diagnostik uji: state ctx ('running'/'suspended'…) atau null. */
  ctxState(): string | null;
  /** Diagnostik uji: jumlah resume() yang benar-benar memanggil ctx.resume. */
  resumes(): number;
  /** Diagnostik uji: pemanggilan sfx per jenis (dicatat SEBELUM guard —
   *  menghitung panggilan wiring, bukan hanya yang terdengar). */
  calls(): Record<string, number>;
}

/** Wadah mesin — bentuk field EKSAK `AU` v2.js 35. */
interface AuState {
  ctx: AudioCtxLike | null;
  g: Record<'amb' | 'mus' | 'sfx', GainLike>;
  amb: BufferSourceLike | null;
  next: number;
}

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];

/**
 * Satu-satunya pabrik mesin audio v3. `state` disimpan SEBAGAI REFERENSI
 * (mutasi set.mute/vol oleh aksi pengaturan langsung terbaca panggilan
 * berikutnya — persis global `S` legacy).
 */
export function createAudio(state: Pick<SaveState, 'set'>, deps: AudioDeps = {}): AudioEngine {
  const AU: AuState = { ctx: null, g: {} as AuState['g'], amb: null, next: 0 };
  const callCount: Record<string, number> = {};
  let resumeCount = 0;

  // window.AudioContext||window.webkitAudioContext — dibaca per panggilan
  // (padanan legacy yang membaca window setiap auInit).
  const getCtor = (): (new () => AudioCtxLike) | undefined => {
    if (deps.ctxCtor) return deps.ctxCtor;
    if (typeof window === 'undefined') return undefined;
    const w = window as typeof window & { webkitAudioContext?: new () => AudioCtxLike };
    return w.AudioContext || w.webkitAudioContext;
  };
  const hidden = (): boolean =>
    deps.hidden ? deps.hidden() : typeof document !== 'undefined' && document.hidden;
  const rng = deps.random ?? Math.random;

  /** tone (v2.js 42) — osilator + amplop, salinan eksak. */
  function tone(f: number, t: number, dur: number, type: string, g: number, dest: GainLike): void {
    const o = AU.ctx!.createOscillator();
    const a = AU.ctx!.createGain();
    o.type = type;
    o.frequency.value = f;
    a.gain.setValueAtTime(0, t);
    a.gain.linearRampToValueAtTime(g, t + .01);
    a.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(a);
    a.connect(dest);
    o.start(t);
    o.stop(t + dur + .05);
  }

  /** auApply (v2.js 40) — salinan eksak termasuk fallback vol. */
  function apply(): void {
    if (!AU.ctx) return;
    const v = state.set.vol || { amb: .4, mus: .3, sfx: .6 };
    const m = state.set.mute ? 0 : 1;
    AU.g.amb.gain.value = .18 * v.amb * m;
    AU.g.mus.gain.value = .12 * v.mus * m;
    AU.g.sfx.gain.value = .25 * v.sfx * m;
  }

  /** auMusic (v2.js 43) — salinan eksak (pola/look-ahead/guard). Cast hanya
   *  menenangkan TS strict: save ternormalisasi migrate() selalu punya vol,
   *  fallback `{}` .mus → undefined → guard, persis `!(S.set.vol||{}).mus`. */
  function music(): void {
    const vol = (state.set.vol || {}) as { mus?: number };
    if (!AU.ctx || state.set.mute || !vol.mus || hidden()) return;
    const now = AU.ctx.currentTime;
    if (AU.next < now) AU.next = now + .1;
    while (AU.next < now + .6) {
      const step = Math.floor(AU.next / .33) % 16;
      const pat = [0, 4, 2, 5, 7, 5, 4, 2, 0, 2, 4, 7, 9, 7, 5, 4];
      if (step % 2 === 0) tone(392 * Math.pow(2, SCALE[pat[step] % 8] / 12) / 2, AU.next, .5, 'triangle', .5, AU.g.mus);
      if (step % 4 === 0) tone(98, AU.next, .6, 'sine', .6, AU.g.mus);
      AU.next += .33;
    }
  }

  /** auInit (v2.js 36) — salinan eksak (urutan gain/noise/filter/interval). */
  function init(): void {
    if (AU.ctx) return;
    try {
      const C = getCtor();
      if (!C) return;
      AU.ctx = new C();
      for (const k of ['amb', 'mus', 'sfx'] as const) {
        AU.g[k] = AU.ctx.createGain();
        AU.g[k].connect(AU.ctx.destination);
      }
      apply();
      const n = AU.ctx.createBuffer(1, AU.ctx.sampleRate * 2, AU.ctx.sampleRate);
      const d = n.getChannelData(0);
      let l = 0;
      for (let i = 0; i < d.length; i++) {
        l = (l + .02 * (rng() * 2 - 1)) / 1.02;
        d[i] = l * 3;
      }
      const src = AU.ctx.createBufferSource();
      src.buffer = n;
      src.loop = true;
      const f = AU.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 500;
      src.connect(f);
      f.connect(AU.g.amb);
      src.start();
      AU.amb = src;
      // setInterval = host API (bukan builtin ECMAScript): di browser selalu
      // ada (legacy memanggil langsung); di lingkungan tanpa timer (uji node
      // tanpa suntikan) mesin tetap hidup tanpa musik, bukan mati lewat
      // catch — kejujuran lapisan host, bukan perubahan semantik browser.
      const sched = deps.setInterval ?? (typeof setInterval === 'function' ? setInterval : undefined);
      if (sched) sched(music, 250);
    } catch {
      AU.ctx = null;   // fail-soft legacy: audio gagal → dunia tetap hidup
    }
  }

  /** sfx (v2.js 44) — salinan eksak (ok/err/coin/default-UI). */
  function sfx(k: string): void {
    callCount[k] = (callCount[k] || 0) + 1;    // diagnostik murni (header)
    if (!AU.ctx || state.set.mute) return;
    const t = AU.ctx.currentTime;
    if (k === 'ok') {
      tone(880, t, .12, 'sine', .5, AU.g.sfx);
      tone(1320, t + .08, .18, 'sine', .4, AU.g.sfx);
    } else if (k === 'err') {
      tone(220, t, .2, 'square', .25, AU.g.sfx);
    } else if (k === 'level') {
      // game feel — fanfare naik level: arpeggio mayor naik (C–E–G–C)
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * .09, i === 3 ? .42 : .14, 'triangle', .4, AU.g.sfx));
    } else if (k === 'coin') {
      tone(1568, t, .08, 'square', .2, AU.g.sfx);
      tone(2093, t + .06, .2, 'square', .2, AU.g.sfx);
    } else {
      tone(660, t, .06, 'sine', .35, AU.g.sfx);
    }
  }

  return {
    init,
    apply,
    sfx,
    music,
    resume() {
      // Tambahan jujur v3 (header): hanya benar-benar memanggil resume()
      // bila ctx tertahan autoplay — di luar itu no-op murni.
      const c = AU.ctx;
      if (c && c.state === 'suspended' && typeof c.resume === 'function') {
        resumeCount++;
        try { void Promise.resolve(c.resume()).catch(() => { /* ditahan OS: abaikan */ }); } catch { /* abaikan */ }
      }
    },
    live: () => !!AU.ctx,
    gains: () => AU.ctx ? { amb: AU.g.amb.gain.value, mus: AU.g.mus.gain.value, sfx: AU.g.sfx.gain.value } : null,
    ctxState: () => (AU.ctx && AU.ctx.state) || null,
    resumes: () => resumeCount,
    calls: () => ({ ...callCount }),
  };
}
