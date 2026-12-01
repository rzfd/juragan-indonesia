// Uji fase 7 subsistem penutup (#43): NEW GAME MURNI (src/ts/newgame.ts)
// — paritas byte DIBUKTIKAN melawan newGame() legacy ASLI yang dijalankan
// via jsdom atas dist/index.html (pola PR0 tests/progression.test.js):
// - N0: newGameSave(false) ≡ newGame(false) legacy — JSON kanonik identik
//       (Math.random dipaton 0,5 → seed 1073741823/wseed 5000; Date.now
//       dipaton → lastTs identik);
// - N1: newGameSave(true) ≡ newGame(true) legacy — jalur BERAT: 6 bisnis +
//       12 karyawan + 4 armada + 3 aset + genCands + 7×24 jam simHour +
//       keep/reset/pulihkan — semuanya atas modul murni v3 yang sama
//       dengan jalur ekonomi hidup;
// - N2: determinisme dua run (rng/now sama → JSON identik);
// - N3: jangkar bentuk (VER 3, resto petak terisi, staff awal, berita
//       selamat datang + musiman mid hari 22, lahan TANPA lvl persis
//       legacy game.js 122);
// - E1: penjaga arsitektur — modul TIDAK bocor ke ts-bundle legacy.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');
const { JSDOM } = require('jsdom');

let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };

/* ---------- bundel in-memory SATU salinan (pola tests/company) ---------- */
const b = esbuild.buildSync({
  entryPoints: [path.join(__dirname, '..', 'src', 'ts', 'newgame.ts')],
  bundle: true, format: 'iife', globalName: 'JNEW', target: 'es2020', write: false, charset: 'utf8', logLevel: 'silent',
});
if (b.errors.length) { console.error(b.errors); process.exit(1); }
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(b.outputFiles[0].text, ctx, { filename: 'newgame.ts' });
const N = ctx.JNEW;

/* ---------- kanonikasi (pola progression canonSnap) ---------- */
function canonSnap(S) {
  const c = JSON.parse(JSON.stringify(S));
  delete c.saved; delete c.localAt; delete c.lastTs; delete c.cloudAt;
  const canon = (v) => {
    if (Array.isArray(v)) return v.map(canon);
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v).sort()) o[k] = canon(v[k]); return o; }
    return v;
  };
  return canon(c);
}

/* ---------- N0/N1: paritas byte vs newGame() legacy ASLI ---------- */
function legacyNewGame(mid) {
  const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'index.html'), 'utf8')
    .replace("window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});",
      "window.__T={get S(){return S},newGame};");
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      w.ResizeObserver = class { observe() {} disconnect() {} };
      w.scrollTo = () => {};
      w.matchMedia = () => ({ matches: true });
      w.Math.random = () => .5;   // seed 1+floor(.5×2147483645)=1073741823, wseed 1+floor(.5×9999)=5000
      const NOW = 1700000000000;
      w.Date.now = () => NOW;     // lastTs identik dengan now suntikan
    },
  });
  const X = dom.window.__T;
  X.newGame(mid);
  return X.S;
}

{
  const legacy = legacyNewGame(false);
  const mine = N.newGameSave(false, () => .5, () => 1700000000000);
  const a = JSON.stringify(canonSnap(legacy)), c = JSON.stringify(canonSnap(mine));
  check('N0 newGameSave(false) ≡ newGame(false) legacy — JSON kanonik identik byte-per-byte (seed 1073741823/wseed 5000)',
    a === c, a === c ? 'resto petak ' + JSON.stringify(mine.biz[0].tile) + ' · gudang petak ' + JSON.stringify(mine.assets[0].tile)
      + ' · staff ' + mine.staff.length + ' · kandidat ' + mine.cands.length : 'DIVERGEN — banding manual');
}

{
  const legacy = legacyNewGame(true);
  const mine = N.newGameSave(true, () => .5, () => 1700000000000);
  const a = JSON.stringify(canonSnap(legacy)), c = JSON.stringify(canonSnap(mine));
  check('N1 newGameSave(true) ≡ newGame(true) legacy — jalur berat 7×24 jam simHour + keep/reset + ensureTiles identik',
    a === c, a === c ? 'hari ' + mine.day + ' · bisnis ' + mine.biz.length + ' · staff ' + mine.staff.length
      + ' · armada ' + mine.fleet.length + ' · aset ' + mine.assets.length + ' · hist ' + mine.hist.length + ' hari' : 'DIVERGEN — banding manual');
}

/* ---------- N2: determinisme ---------- */
{
  const a = N.newGameSave(true, () => .5, () => 1), c = N.newGameSave(true, () => .5, () => 1);
  check('N2 determinisme: dua run rng/now sama → JSON kanonik identik (mid + fresh)',
    JSON.stringify(canonSnap(a)) === JSON.stringify(canonSnap(c))
    && JSON.stringify(canonSnap(N.newGameSave(false, () => .5, () => 1))) === JSON.stringify(canonSnap(N.newGameSave(false, () => .5, () => 1))));
}

/* ---------- N3: jangkar bentuk ---------- */
{
  const f = N.newGameSave(false, () => .5, () => 1);
  const m = N.newGameSave(true, () => .5, () => 1);
  const lahanKeys = Object.keys(m.assets.find(x => x.type === 'lahan'));
  check('N3 jangkar: fresh = VER 3 · hari 1 Lv 1 · resto lv1 rep65 target90 stok90 · Pak Bowo Koki + Mbak Sari Kasir · pickup · gudang petak terisi · wseed 5000 tak termutasi LCG',
    f.v === 3 && f.day === 1 && f.lvl === 1 && f.cash === 120e6 && f.gems === 200 && f.tut.step === 0
    && f.biz.length === 1 && f.biz[0].type === 'resto' && f.biz[0].rep === 65 && f.biz[0].target === 90 && f.biz[0].stock === 90
    && f.staff[0].name === 'Pak Bowo' && f.staff[0].role === 'Koki' && f.staff[1].name === 'Mbak Sari'
    && f.fleet[0].type === 'pickup' && f.assets[0].type === 'gudang' && !!f.assets[0].tile
    && f.wseed === 5000,
    'petak resto ' + JSON.stringify(f.biz[0].tile) + ' · petak gudang ' + JSON.stringify(f.assets[0].tile) + ' · kandidat ' + f.cands.length + ' · seed akhir ' + f.seed + ' (LCG termutasi mkStaff/genCands — paritas N0 yang membuktikan titik awal)');
  check('N3b jangkar mid: hari 22 (15+7) jam 8 · Lv 24 tetap (keep) · kas 185,62 jt tetap · 6 bisnis · 12 karyawan · riset ops2/auto2/eff2/rantai1/mkt2/menu1 · kondisi armada 92/100/65/88 · berita kepala selamat datang · lahan TANPA lvl (quirk legacy 122)',
    m.day === 22 && m.hour === 8 && m.lvl === 24 && m.cash === 185.62e6 && m.debt === 40e6
    && m.biz.length === 6 && m.staff.length === 12 && m.res.ops === 2 && m.res.rantai === 1 && m.res.menu === 1
    && m.fleet.map(v => v.cond).join('/') === '92/100/65/88'
    && m.news.some(n => n.t.indexOf('Selamat datang') === 0)
    && m.news[0].t.indexOf('Event musiman') === 0     // news() unshift → musiman di KEPALA (hari 22 masuk jendela Ramadan)
    && !lahanKeys.includes('lvl') && lahanKeys.includes('ha'),
    'berita ' + m.news.length + ' · kepala: ' + m.news[0].t.slice(0, 40) + '…');
  check('N3c mid memakai sim sungguhan: hist 7 hari + buku hari ini segar + stok resto = target',
    m.hist.length === 7 && m.total.inc === 0 && m.cnt.cust === 0
    && m.biz.filter(x => x.type === 'resto').every(x => x.stock === x.target));
}

/* ---------- E1: penjaga arsitektur ---------- */
{
  const bundle = fs.readFileSync(path.join(__dirname, '..', 'build', 'ts-bundle.js'), 'utf8');
  check('E1 newgame/market/company TIDAK ada di ts-bundle legacy (entry src/ts/index.ts tak mengimpornya)',
    !/newGameSave|buyBumbuManual|sellFranchise/.test(bundle));
}

process.exit(failed ? 1 : 0);
