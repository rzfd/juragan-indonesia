// Uji modul murni src/ts/audio.ts (fase 7 subsistem 2 — mesin audio
// sintetis v3). Disiplin sama dengan modul murni fase 5/6/7.1: salinan
// EKSAK dibuktikan terhadap SUMBER legacy ASLI, bukan diklaim:
// - A1: blok audio v2.js 34–44 dibaca & di-eval di VM (bukan salinan
//   tangan) dengan mock AudioContext perekam; auInit modul dijalankan
//   atas masukan/set RNG sama → seluruh operasi node (ctor/gain/urutan
//   connect/buffer noise ISI-NYA/lowpass/loop/interval/apply) identik
//   byte-per-byte;
// - A2: auApply — matriks mute × vol (termasuk vol ABSENT → fallback
//   default legacy, karena migrate() menormalkan tapi auApply tetap
//   membaca `S.set.vol||{…}` apa adanya);
// - A3: sfx ok/err/coin/tap/unknown → jejak osilator+amplop identik +
//   jangkar frekuensi/jenis eksak + guard mute;
// - A4: auMusic — pola 16-langkah × look-ahead .6 + catch-up now+.1 +
//   guard hidden/mute/vol.mus=0 + interval 250ms terpasang ke fn musik;
// - A5: guard ctx-null no-op + init idempoten + ctor gagal → fail-soft
//   ctx=null (halaman tak mati) + ctor dicari PER PANGGILAN (retry baik);
// - A6: resume() — TAMBAHAN jujur v3 (tanpa padanan legacy, header
//   modul): suspended → resume sekali; running/tanpa ctx → no-op;
// - E1/E2: penjaga arsitektur — modul tidak bocor ke ts-bundle legacy.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');

let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };

/* ---------- bundel in-memory modul (pola tests/tutorial.test.js) ---------- */
const b = esbuild.buildSync({
  entryPoints: [path.join(__dirname, '..', 'src', 'ts', 'audio.ts')],
  bundle: true, format: 'iife', globalName: 'JAU', target: 'es2020', write: false, charset: 'utf8', logLevel: 'silent',
});
if (b.errors.length) { console.error(b.errors); process.exit(1); }
const modCtx = { console };
vm.createContext(modCtx);
vm.runInContext(b.outputFiles[0].text, modCtx, { filename: 'audio.ts' });
const M = modCtx.JAU;

/* ---------- blok audio legacy ASLI dari src/v2.js (baris 34–44) ---------- */
const v2 = fs.readFileSync(path.join(__dirname, '..', 'src', 'v2.js'), 'utf8');
const i0 = v2.indexOf('const AU=');
const i1 = v2.indexOf('/* ---- city grid ---- */');
const BLOCK = v2.slice(i0, i1);
check('A0a blok audio legacy ditemukan di src/v2.js (const AU= … sfx … sebelum city grid)',
  i0 > 0 && i1 > i0 && /function auInit/.test(BLOCK) && /function auApply/.test(BLOCK)
  && /function tone/.test(BLOCK) && /function auMusic/.test(BLOCK) && /function sfx/.test(BLOCK)
  && BLOCK.indexOf('function sfx') === BLOCK.lastIndexOf('function sfx'));

/* ---------- RNG ber-urutan sama untuk kedua sisi (noise buffer) ---------- */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- mock AudioContext perekam (dipakai KEDUA sisi) ----------
 * Semua operasi node direkam berurutan ke `ops` dengan id deterministik
 * (urutan panggilan sama → id sama → trace JSON bisa dibandingkan
 * byte-per-byte). Isi buffer noise disimpan di `bufs` untuk banding isi. */
function makeRecorder() {
  const rec = { ops: [], bufs: [], instances: [] };
  let nid = 0;
  const mkParam = (node, name) => {
    const p = {
      node, name, _value: 0,
      set value(v) { this._value = v; rec.ops.push({ op: 'pval', node, param: name, v }); },
      get value() { return this._value; },
      setValueAtTime(v, t) { rec.ops.push({ op: 'pset', node, param: name, v, t }); },
      linearRampToValueAtTime(v, t) { rec.ops.push({ op: 'plin', node, param: name, v, t }); },
      exponentialRampToValueAtTime(v, t) { rec.ops.push({ op: 'pexp', node, param: name, v, t }); },
    };
    return p;
  };
  rec.makeClass = function makeClass() {
    return class MockAudioContext {
      constructor() {
        this.sampleRate = 8000;
        this.currentTime = 0;
        this.state = 'running';
        rec.ops.push({ op: 'ctor', sampleRate: this.sampleRate });
        this.destination = { id: 0, kind: 'dest', connect() { } };
        rec.instances.push(this);
      }
      resume() { rec.ops.push({ op: 'resume' }); }
      createGain() {
        const id = ++nid; rec.ops.push({ op: 'mk:gain', id });
        const p = mkParam(id, 'gain');
        return { id, kind: 'gain', gain: p, connect: d => rec.ops.push({ op: 'connect', from: id, to: d.id }) };
      }
      createOscillator() {
        const id = ++nid; rec.ops.push({ op: 'mk:osc', id });
        const p = mkParam(id, 'freq');
        const node = {
          id, kind: 'osc', frequency: p, _type: '',
          connect: d => rec.ops.push({ op: 'connect', from: id, to: d.id }),
          start: t => rec.ops.push({ op: 'start', node: id, t: t === undefined ? null : t }),
          stop: t => rec.ops.push({ op: 'stop', node: id, t }),
        };
        Object.defineProperty(node, 'type', {
          set(v) { this._type = v; rec.ops.push({ op: 'otype', node: id, v }); },
          get() { return this._type; },
        });
        return node;
      }
      createBuffer(ch, len, rate) {
        rec.ops.push({ op: 'buffer', ch, len, rate });
        const data = new Float32Array(len);
        rec.bufs.push(data);
        return { getChannelData: () => data };
      }
      createBufferSource() {
        const id = ++nid; rec.ops.push({ op: 'mk:bufsrc', id });
        const node = {
          id, kind: 'bufsrc', _buffer: null, _loop: false,
          connect: d => rec.ops.push({ op: 'connect', from: id, to: d.id }),
          start: t => rec.ops.push({ op: 'start', node: id, t: t === undefined ? null : t }),
        };
        Object.defineProperty(node, 'buffer', { set(v) { this._buffer = v; rec.ops.push({ op: 'srbuf', node: id }); }, get() { return this._buffer; } });
        Object.defineProperty(node, 'loop', { set(v) { this._loop = v; rec.ops.push({ op: 'srloop', node: id, v }); }, get() { return this._loop; } });
        return node;
      }
      createBiquadFilter() {
        const id = ++nid; rec.ops.push({ op: 'mk:biquad', id });
        const p = mkParam(id, 'freq');
        const node = {
          id, kind: 'biquad', frequency: p, _type: '',
          connect: d => rec.ops.push({ op: 'connect', from: id, to: d.id }),
        };
        Object.defineProperty(node, 'type', {
          set(v) { this._type = v; rec.ops.push({ op: 'otype', node: id, v }); },
          get() { return this._type; },
        });
        return node;
      }
    };
  };
  return rec;
}

/** State bersama satu pasangan sisi (set.mute/vol dibaca dua-duanya). */
const freshState = () => ({ set: { mute: false, vol: { amb: .4, mus: .3, sfx: .6 } } });

/** Sisi LEGACY: blok v2.js asli di-eval di VM dengan mock + Math
 *  ber-random seeded (Math asli tetap dipakai pow/floor lewat prototype). */
function makeLegacySide(state, seed, opts = {}) {
  const rec = makeRecorder();
  const Mock = rec.makeClass();
  const sandbox = {
    console,
    S: state,
    window: { AudioContext: Mock },
    document: { hidden: !!opts.hidden },
    setInterval: (fn, ms) => { rec.ops.push({ op: 'interval', ms }); rec.captured = fn; return 1; },
    Math: Object.assign(Object.create(Math), { random: mulberry32(seed) }),
  };
  if (opts.noCtor) delete sandbox.window.AudioContext;
  if (opts.failFirst) {
    let failing = true;
    class FailCtor { constructor() { throw new Error('no audio device'); } }
    Object.defineProperty(sandbox.window, 'AudioContext', {
      get: () => (failing ? FailCtor : Mock),
      configurable: true,
    });
    sandbox.__unfail = () => { failing = false; };
  }
  const vmc = vm.createContext(sandbox);
  vm.runInContext(BLOCK, vmc, { filename: 'v2.js#audio' });
  return { rec, vmc, sandbox, captured: () => rec.captured };
}

/** Sisi MODUL: src/ts/audio.ts atas deps suntikan yang setara. */
function makeModuleSide(state, seed, opts = {}) {
  const rec = makeRecorder();
  const Mock = rec.makeClass();
  const deps = {
    ctxCtor: opts.noCtor ? undefined : Mock,
    hidden: () => !!opts.hidden,
    setInterval: (fn, ms) => { rec.ops.push({ op: 'interval', ms }); rec.capturedFn = fn; return 1; },
    random: mulberry32(seed),
  };
  const engine = M.createAudio(state, deps);
  return { rec, engine, deps, Mock, captured: () => rec.capturedFn };
}

const runLegacy = (side, code) => vm.runInContext(code, side.vmc);
const trace = rec => JSON.stringify(rec.ops);

/* ---------- A1. auInit — paritas byte-per-byte + isi noise ---------- */
{
  const state = freshState();
  const L = makeLegacySide(state, 20260130);
  const m = makeModuleSide(state, 20260130);
  runLegacy(L, 'auInit()');
  m.engine.init();
  check('A1a auInit TRACE IDENTIK dengan blok legacy asli (ctor·3 gain urutan amb/mus/sfx→destination·apply bawaan·buffer 2 dtk·lowpass 500·loop·start·interval 250)',
    trace(L.rec) === trace(m.rec),
    trace(L.rec) === trace(m.rec) ? 'ops=' + L.rec.ops.length : 'legacy=' + L.rec.ops.length + ' vs modul=' + m.rec.ops.length);
  check('A1b isi buffer NOISE identik (integrator bocor ×3 atas urutan RNG sama — bukan nol)',
    L.rec.bufs.length === 1 && m.rec.bufs.length === 1
    && L.rec.bufs[0].length === 16000 && m.rec.bufs[0].length === 16000
    && L.rec.bufs[0].join(',') === m.rec.bufs[0].join(',')
    && m.rec.bufs[0].some(v => v !== 0));
  check('A1c jangkar: buffer 1 kanal × sampleRate×2 · interval 250 terpasang ke fn musik · AU.amb = sumber noise',
    L.rec.ops.some(o => o.op === 'buffer' && o.ch === 1 && o.len === 16000 && o.rate === 8000)
    && L.rec.ops.some(o => o.op === 'interval' && o.ms === 250)
    && typeof L.captured() === 'function' && typeof m.captured() === 'function'
    && m.rec.ops.some(o => o.op === 'srloop' && o.v === true));
}

/* ---------- A2. auApply — matriks mute × vol + fallback default ---------- */
{
  const state = freshState();
  const L = makeLegacySide(state, 7);
  const m = makeModuleSide(state, 7);
  runLegacy(L, 'auInit()');
  m.engine.init();
  let ok = true, extra = '';
  // (a) bawaan: mute=false, vol {.4/.3/.6} — apply sudah jalan di dalam init.
  const g0L = runLegacy(L, '[AU.g.amb.gain.value,AU.g.mus.gain.value,AU.g.sfx.gain.value]');
  const g0M = m.engine.gains();
  const exp = { amb: .18 * .4, mus: .12 * .3, sfx: .25 * .6 };
  if (JSON.stringify(g0L) !== JSON.stringify([g0M.amb, g0M.mus, g0M.sfx])
    || Math.abs(g0M.amb - exp.amb) > 1e-15 || Math.abs(g0M.mus - exp.mus) > 1e-15
    || Math.abs(g0M.sfx - exp.sfx) > 1e-15) { ok = false; extra = 'bawaan ' + JSON.stringify(g0M); }
  // (b) mute → pengali 0.
  state.set.mute = true;
  runLegacy(L, 'auApply()');
  m.engine.apply();
  const g1M = m.engine.gains();
  if (g1M.amb !== 0 || g1M.mus !== 0 || g1M.sfx !== 0) { ok = false; extra = extra || 'mute ' + JSON.stringify(g1M); }
  // (c) vol kustom + unmute.
  state.set.mute = false;
  state.set.vol = { amb: .7, mus: .2, sfx: .05 };
  runLegacy(L, 'auApply()');
  m.engine.apply();
  const g2L = runLegacy(L, '[AU.g.amb.gain.value,AU.g.mus.gain.value,AU.g.sfx.gain.value]');
  const g2M = m.engine.gains();
  if (JSON.stringify(g2L) !== JSON.stringify([g2M.amb, g2M.mus, g2M.sfx])
    || Math.abs(g2M.amb - .18 * .7) > 1e-15 || Math.abs(g2M.mus - .12 * .2) > 1e-15
    || Math.abs(g2M.sfx - .25 * .05) > 1e-15) { ok = false; extra = extra || 'kustom ' + JSON.stringify(g2M); }
  // (d) vol ABSENT → fallback default legacy `{amb:.4,mus:.3,sfx:.6}` (v2.js 40).
  delete state.set.vol;
  runLegacy(L, 'auApply()');
  m.engine.apply();
  const g3L = runLegacy(L, '[AU.g.amb.gain.value,AU.g.mus.gain.value,AU.g.sfx.gain.value]');
  const g3M = m.engine.gains();
  if (JSON.stringify(g3L) !== JSON.stringify([g3M.amb, g3M.mus, g3M.sfx]) || g3M.amb !== g0M.amb) {
    ok = false; extra = extra || 'fallback ' + JSON.stringify(g3M);
  }
  check('A2 auApply koefisien EKSAK .18/.12/.25 × vol × (mute?0:1) — bawaan · mute=0 · kustom · vol absent→fallback default — nilai legacy ≡ modul', ok, extra);
}

/* ---------- A3. sfx ok/err/coin/tap/unknown + guard mute ---------- */
{
  const state = freshState();
  const L = makeLegacySide(state, 11);
  const m = makeModuleSide(state, 11);
  runLegacy(L, 'auInit()');
  m.engine.init();
  for (const k of ['ok', 'err', 'coin', 'tap', 'xyz']) {
    runLegacy(L, 'sfx(\'' + k + '\')');
    m.engine.sfx(k);
  }
  check('A3a sfx(ok/err/coin/tap/unknown) TRACE OSILATOR+AMPLOP IDENTIK — ok 880+1320 sine · err 220 square · coin 1568+2093 square · default UI 660 sine (set0→lin g@+0,01→exp .0001@dur, stop +0,05)',
    trace(L.rec) === trace(m.rec),
    trace(L.rec) === trace(m.rec) ? 'osc=' + m.rec.ops.filter(o => o.op === 'mk:osc').length : 'ops selisih');
  const types = m.rec.ops.filter(o => o.op === 'otype').map(o => o.v);
  check('A3b jangkar jenis nada berurutan (lowpass dari init · lalu v2.js 44): sine,sine · square · square,square · sine(default) · sine(default)',
    JSON.stringify(types) === JSON.stringify(['lowpass', 'sine', 'sine', 'square', 'square', 'square', 'sine', 'sine']),
    types.join(','));
  const freqs = m.rec.ops.filter(o => o.op === 'pval' && o.param === 'freq').map(o => o.v);
  check('A3c jangkar frekuensi eksak (biquad 500 dari init + nada v2.js 44): 500,880,1320,220,1568,2093,660,660',
    JSON.stringify(freqs) === JSON.stringify([500, 880, 1320, 220, 1568, 2093, 660, 660]), freqs.join(','));
  // guard mute: tidak ada op baru dua-duanya; penghitung diagnostik modul tetap mencatat.
  const opsBefore = m.rec.ops.length;
  state.set.mute = true;
  runLegacy(L, 'sfx(\'ok\')');
  m.engine.sfx('ok');
  check('A3d guard mute: sfx no-op DUA-DUANYA (hening saat dibisukan) · diagnostik calls tetap dicatat',
    m.rec.ops.length === opsBefore && m.engine.calls().ok === 1 + 1,
    'ops+' + (m.rec.ops.length - opsBefore) + ' calls.ok=' + m.engine.calls().ok);
}

/* ---------- A4. auMusic — pola/look-ahead/guard + interval fn ---------- */
{
  const state = freshState();
  const L = makeLegacySide(state, 13);
  const m = makeModuleSide(state, 13);
  runLegacy(L, 'auInit()');
  m.engine.init();
  const ctxL = L.rec.instances[0], ctxM = m.rec.instances[0];
  ctxL.currentTime = 100; ctxM.currentTime = 100;   // AU.next=0 → catch-up now+.1
  runLegacy(L, 'auMusic()');
  m.engine.music();
  let ok = trace(L.rec) === trace(m.rec);
  // tik kedua pada currentTime sama → next sudah > now+.6 → tanpa nada.
  runLegacy(L, 'auMusic()');
  m.engine.music();
  ok = ok && trace(L.rec) === trace(m.rec);
  // maju waktu → catch-up lagi → jadwal baru.
  ctxL.currentTime = 200; ctxM.currentTime = 200;
  runLegacy(L, 'auMusic()');
  m.engine.music();
  ok = ok && trace(L.rec) === trace(m.rec);
  // nada terjadwal (start bertime, bukan bufsrc t=null): tik-1 iter-1
  // step 15 = polos; iter-2 step 0 = melodi+bass @100.1+.33; tik di 200:
  // iter-1 step 14 = melodi saja @200.1. Ekspresi float SAMA dengan mesin
  // (next = now+.1 lalu +=.33) supaya banding eksak tanpa toleransi.
  const oscAt = m.rec.ops.filter(o => o.op === 'start' && o.t !== null).map(o => o.t);
  check('A4a auMusic TRACE IDENTIK 3 tik (catch-up now+.1 · look-ahead .6 · langkah .33) · jadwal mulai tepat 100.1+.33 ×2 lalu 200.1',
    ok && JSON.stringify(oscAt) === JSON.stringify([100.1 + .33, 100.1 + .33, 200.1]),
    JSON.stringify(oscAt));
  // guard: hidden → mute → mus=0 — semua no-op identik.
  const before = trace(m.rec), beforeL = trace(L.rec);
  runLegacy(L, 'document.hidden=true');
  runLegacy(L, 'auMusic()'); m.engine.music();
  runLegacy(L, 'document.hidden=false');
  runLegacy(L, 'auMusic()'); m.engine.music();
  state.set.mute = true;
  runLegacy(L, 'auMusic()'); m.engine.music();
  state.set.mute = false;
  state.set.vol = { amb: .4, mus: 0, sfx: .6 };
  runLegacy(L, 'auMusic()'); m.engine.music();
  check('A4b guard auMusic DUA-DUANYA: hidden · mute · vol.mus=0 → tanpa nada (trace tak berubah)',
    trace(m.rec) === before && trace(L.rec) === beforeL);
  // fn yang didaftarkan interval = perilaku musik yang sama.
  state.set.vol = { amb: .4, mus: .3, sfx: .6 };
  runLegacy(L, 'auApply()'); m.engine.apply();
  ctxL.currentTime = 300; ctxM.currentTime = 300;
  const dOpsL = L.rec.ops.length, dOpsM = m.rec.ops.length;
  L.captured()(); m.captured()();
  check('A4c interval 250ms terpasang ke fn berperilaku auMusic (panggil fn tertangkap → jejak osilator sama)',
    JSON.stringify(L.rec.ops.slice(dOpsL)) === JSON.stringify(m.rec.ops.slice(dOpsM)));
}

/* ---------- A5. guard ctx-null · init idempoten · fail-soft · retry ---------- */
{
  // tanpa init: apply/sfx/music no-op.
  const state = freshState();
  const L = makeLegacySide(state, 1);
  const m = makeModuleSide(state, 1);
  runLegacy(L, 'auApply();sfx(\'ok\');auMusic()');
  m.engine.apply(); m.engine.sfx('ok'); m.engine.music();
  check('A5a tanpa ctx: auApply/sfx/auMusic no-op total DUA-DUANYA (mesin mati = dunia tetap hidup)',
    L.rec.ops.length === 0 && m.rec.ops.length === 0 && m.engine.live() === false
    && m.engine.gains() === null && m.engine.ctxState() === null);
}
{
  // init idempoten: dua kali → satu ctor.
  const state = freshState();
  const L = makeLegacySide(state, 2);
  const m = makeModuleSide(state, 2);
  runLegacy(L, 'auInit();auInit()');
  m.engine.init(); m.engine.init();
  check('A5b init IDEMPOTEN (guard AU.ctx): dua panggilan → tepat satu ctor',
    L.rec.ops.filter(o => o.op === 'ctor').length === 1
    && m.rec.ops.filter(o => o.op === 'ctor').length === 1 && m.engine.live() === true);
}
{
  // ctor ABSENT → auInit diam jujur (if(!C)return).
  const state = freshState();
  const L = makeLegacySide(state, 3, { noCtor: true });
  const m = makeModuleSide(state, 3, { noCtor: true });
  runLegacy(L, 'auInit()');
  m.engine.init();
  check('A5c ctor tak ada (window.AudioContext undefined) → auInit diam jujur TANPA ctx — dua-duanya',
    L.rec.ops.length === 0 && m.rec.ops.length === 0 && m.engine.live() === false);
}
{
  // ctor MELEMPAR → fail-soft ctx=null (try/catch legacy) + retry baik
  // (window dibaca PER PANGGILAN auInit).
  const state = freshState();
  const L = makeLegacySide(state, 4, { failFirst: true });
  const m = makeModuleSide(state, 4);
  // sisi modul: deps.ctxCtor = kelas yang melempar dulu.
  class FailCtor { constructor() { throw new Error('audio device tiada'); } }
  m.deps.ctxCtor = FailCtor;
  runLegacy(L, 'auInit()');
  m.engine.init();
  const softOk = m.engine.live() === false && runLegacy(L, 'AU.ctx') === null;
  // swap ke ctor baik → init berikutnya JALAN (lookup per panggilan).
  runLegacy(L, '__unfail()');
  m.deps.ctxCtor = m.Mock;
  runLegacy(L, 'auInit()');
  m.engine.init();
  check('A5d ctor melempar → fail-soft ctx=null dua-duanya (audio gagal ≠ halaman mati) → ctor baik tersedia → init retry SUKSES (lookup per panggilan)',
    softOk && m.engine.live() === true && runLegacy(L, 'AU.ctx') !== null
    && L.rec.ops.filter(o => o.op === 'ctor').length === 1 && m.rec.ops.filter(o => o.op === 'ctor').length === 1);
}

/* ---------- A6. resume() — tambahan jujur v3 (tanpa padanan legacy) ---------- */
{
  const state = freshState();
  const m = makeModuleSide(state, 5);
  m.engine.resume();                                 // tanpa ctx → no-op aman
  check('A6a resume tanpa ctx → no-op (tidak melempar, resumes=0)',
    m.engine.resumes() === 0 && m.rec.ops.length === 0);
  m.engine.init();
  m.rec.instances[0].state = 'suspended';
  m.engine.resume(); m.engine.resume();             // dua kali → dua resume nyata
  const two = m.rec.ops.filter(o => o.op === 'resume').length === 2 && m.engine.resumes() === 2;
  m.rec.instances[0].state = 'running';
  m.engine.resume();                                 // running → no-op
  check('A6b resume: ctx suspended → ctx.resume DUA kali nyata · running → no-op (autoplay policy benar-benar dipegang)',
    two && m.rec.ops.filter(o => o.op === 'resume').length === 2 && m.engine.resumes() === 2
    && m.engine.ctxState() === 'running');
}

/* ---------- E. penjaga arsitektur (pola tests/tutorial.test.js) ---------- */
{
  const bundle = fs.readFileSync(path.join(__dirname, '..', 'build', 'ts-bundle.js'), 'utf8');
  check('E1 modul audio tidak bocor ke ts-bundle legacy (entry build_ts.mjs = src/ts/index.ts)',
    bundle.indexOf('createAudio') < 0 && bundle.indexOf('auInit') < 0
    && bundle.indexOf('tanpa file musik dari luar') < 0);
  const idx = fs.readFileSync(path.join(__dirname, '..', 'src', 'ts', 'index.ts'), 'utf8');
  check('E2 entry ts-bundle tidak mengimpor modul audio', idx.indexOf('audio') < 0);
}

console.log('kesimpulan:', failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
process.exit(failed ? 1 : 0);
