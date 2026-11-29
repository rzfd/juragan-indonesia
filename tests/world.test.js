// Uji dunia fase 2 (PixiJS side-by-side): model dunia murni src/ts/world.ts
// harus paritas dengan renderer SVG legacy di dist/index.html untuk scene
// kota Sukamaju dari save fixture (tests/fixtures/save-v3.json, hari 62).
// Bagian A: model dibundel esbuild in-memory, cek invarian murni.
// Bagian B: dist/index.html di-boot jsdom, markup SVG kota legacy
// (posisi/lebar sprite, petak jalan, tint, jumlah dekorasi) dibandingkan
// angka-per-angka dengan model TS — paritas nyata, bukan klaim.
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');

let failed = 0;
const check = (name, ok) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name); if (!ok) failed++; };
const near = (a, b, tol = 0.2) => Math.abs(a - b) <= tol;

/* ---------- bundel model dunia in-memory (tanpa menyentuh build legacy) ---------- */
const built = esbuild.buildSync({
  entryPoints: [path.join(__dirname, '..', 'src', 'ts', 'world.ts')],
  bundle: true, format: 'iife', globalName: 'JWORLD', target: 'es2020', write: false, charset: 'utf8',
  logLevel: 'silent',
});
if (built.errors.length) { console.error(built.errors); process.exit(1); }
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(built.outputFiles[0].text, ctx, { filename: 'world-bundle.js' });
const W = ctx.JWORLD;

const save = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));
const CITY_ID = 'sukamaju';
const scene = W.buildCityScene(save, CITY_ID);

/* ---------- A. invarian model murni ---------- */
const ent = scene.entities;
const byId = Object.fromEntries(ent.map(e => [e.id, e]));
check('A1 entitas = 2 bisnis + 2 aset placeable kota ini (' + ent.length + ')', ent.length === 4);
check('A2 tile/flip/sprite entitas sesuai save', 
  byId.x1 && byId.x1.type === 'resto' && byId.x1.tile.i === 3 && byId.x1.tile.j === 4 && byId.x1.key === 'resto' && !byId.x1.flip &&
  byId.x2 && byId.x2.key === 'kopi' && byId.x2.tile.i === 2 && byId.x2.tile.j === 4 &&
  byId.x23 && byId.x23.kind === 'aset' && byId.x23.key === 'gudang' && byId.x23.tile.i === 3 && byId.x23.tile.j === 2 &&
  byId.x24 && byId.x24.kind === 'aset' && byId.x24.key === 'kos' && byId.x24.tile.i === 3 && byId.x24.tile.j === 5);

// lebar sprite: SPRW gudang 130, sisanya default 122 (SPRW v2.js baris 56)
check('A3 lebar sprite SPRW (gudang 130, resto/kopi/kos 122)',
  byId.x23.w === 130 && byId.x1.w === 122 && byId.x2.w === 122 && byId.x24.w === 122);

// posisi & depth: z = i+j+0.5, jangkar = tpos + (0, TH/2+6)
const [x1x, x1y] = W.tpos(3, 4);
check('A4 posisi+jangkar entitas (x1: ' + x1x + ',' + (x1y + 31) + ')',
  near(byId.x1.x, x1x) && near(byId.x1.y, x1y + 25 + 6) && byId.x1.z === 7.5 && byId.x23.z === 5.5 && byId.x24.z === 8.5);

// petak jalan = persilangan salib (i===4 atau j===3) = 15 petak
const roads = scene.tiles.filter(t => t.road);
check('A5 jalan = 15 petak silang (dapat ' + roads.length + ')',
  roads.length === 15 && scene.tiles.every(t => t.road === (t.i === 4 || t.j === 3)));

// tileOk: jalan & terokupansi tidak boleh dibangun
check('A6 tileOk menolak jalan/okupansi, terima petak kosong',
  !W.tileOk(save, CITY_ID, 4, 0) && !W.tileOk(save, CITY_ID, 3, 4) && W.tileOk(save, CITY_ID, 0, 0) &&
  !W.tileOk(save, CITY_ID, -1, 0) && !W.tileOk(save, CITY_ID, 8, 8));

// freeTile: petak valid pertama yang tidak jalan/okupansi
const ft = W.freeTile(save, CITY_ID);
check('A7 freeTile bukan jalan/okupansi (' + (ft && ft.i + ',' + ft.j) + ')',
  !!ft && W.tileOk(save, CITY_ID, ft.i, ft.j));

// seleksi: pickAt mengembalikan entitas di petaknya; jalan/kosong = null
check('A8 pickAt seleksi bangunan (petak x1 & petak kosong/jalan)',
  W.pickAt(scene, 3, 4) === byId.x1 && W.pickAt(scene, 3, 2) === byId.x23 &&
  W.pickAt(scene, 4, 3) === null && W.pickAt(scene, 0, 0) === null);

// tileFromPoint: invers tpos di tengah semua 64 petak; di luar grid = null
let roundtrip = true;
for (const t of scene.tiles) {
  const [x, y] = W.tpos(t.i, t.j);
  const q = W.tileFromPoint(x, y);
  if (!q || q.i !== t.i || q.j !== t.j) { roundtrip = false; break; }
}
check('A9 tileFromPoint round-trip 64 petak + tolak luar grid',
  roundtrip && W.tileFromPoint(-999, -999) === null && W.tileFromPoint(450 + 8 * 50, 150) === null);

// depth-sort: sprites terurut z naik; entitas z=i+j+.5, pohon +.2, lampu +.1
let sorted = true;
for (let k = 1; k < scene.sprites.length; k++) if (scene.sprites[k].z < scene.sprites[k - 1].z) { sorted = false; break; }
const zOk = scene.sprites.every(s => s.kind === 'biz' || s.kind === 'aset'
  ? near(s.z, s.tile.i + s.tile.j + .5, 1e-9)
  : s.kind === 'pohon' ? near(s.z, Math.floor(s.z) + .2, 1e-9) : near(s.z, Math.floor(s.z) + .1, 1e-9));
check('A10 depth-sort i+j naik + offset z entitas/pohon/lampu', sorted && zOk);

// dekorasi: rumus legacy (v2.js baris 77-78) — hitung ulang independen di test
let decorExp = 0;
for (let i = 0; i < W.GRID; i++) for (let j = 0; j < W.GRID; j++) {
  const tileFree = !ent.some(e => e.tile.i === i && e.tile.j === j);
  if (!tileFree || W.isRoad(i, j)) continue;
  if (W.hsh(i * 31 + j, CITY_ID.length * 97) % 100 < 30) decorExp++;
  else if ((W.isRoad(i + 1, j) || W.isRoad(i, j + 1)) && W.hsh(i, j * 7) % 100 < 20) decorExp++;
}
const decorGot = scene.sprites.filter(s => s.kind === 'pohon' || s.kind === 'lampu').length;
check('A11 dekorasi seeded = ' + decorExp + ' (pohon+lampu, dapat ' + decorGot + ')', decorExp === decorGot);

// pencahayaan & hujan mengikuti jam/cuaca save (hari 62, jam 0)
check('A12 tint malam jam 0 (opacity .36, #253653) & hujan sesuai cuaca seed',
  scene.tint.opacity === .36 && scene.tint.color === '#253653' && scene.rain === W.raining(62, 0, save.wseed));

/* ---------- B. paritas dengan renderer SVG legacy (dist/index.html) ---------- */
const BOOT = 'window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});';
const HOOK = 'window.__T={get S(){return S},set S(v){S=v},newGame,simHour,skipDay};start({});';
const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'index.html'), 'utf8').replace(BOOT, HOOK);
if (html.indexOf(HOOK.split(';')[0]) < 0) { console.error('GAGAL: baris boot tidak ditemukan di dist/index.html'); process.exit(1); }
const KEY = 'juragan-indonesia-v3';
const dom = new JSDOM(html, {
  url: 'http://localhost/', runScripts: 'dangerously', pretendToBeVisual: true,
  beforeParse(w) {
    w.ResizeObserver = class { observe() {} disconnect() {} };
    w.scrollTo = () => {}; w.matchMedia = () => ({ matches: true });
    w.localStorage.setItem(KEY, fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));
  },
});
const w = dom.window, d = w.document;
w.addEventListener('error', e => console.log('ERR', e.message));

setTimeout(() => {
  try {
    d.querySelector('#account-gate [data-guest]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    d.querySelector('[data-a=nav][data-v=home]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    const svg = d.querySelector('#townslot .city');
    const mapBtn = [...d.querySelectorAll('button')].find(b => (b.textContent || '').includes('Peta wilayah'));
    check('B1 kota beranda = Sukamaju (townslot svg ada: ' + !!svg + ')',
      !!svg && !!mapBtn && mapBtn.textContent.includes('Kota Sukamaju'));

    // kumpulkan semua image statis (buang aktor animasi data-route)
    const imgs = [...d.querySelectorAll('#townslot .city image')]
      .filter(im => !im.closest('[data-route]') && !im.closest('[data-build-ghost]'))
      .map(im => ({ x: parseFloat(im.getAttribute('x')), y: parseFloat(im.getAttribute('y')),
        w: parseFloat(im.getAttribute('width')), h: parseFloat(im.getAttribute('height')),
        biz: im.closest('[data-a=worldbiz]') ? im.closest('[data-a=worldbiz]').getAttribute('data-v') : null }));
    check('B2 jumlah sprite statis legacy = model (' + imgs.length + ' vs ' + scene.sprites.length + ')',
      imgs.length === scene.sprites.length);

    // setiap sprite model harus ada image legacy di jangkar yang sama
    const used = new Set();
    let matched = 0, bizWrapped = true, widthsOk = true;
    for (const s of scene.sprites) {
      const cx = s.x, by = s.y;
      const hit = imgs.find((im, k) => !used.has(k) && near(im.x + im.w / 2, cx) && near(im.y + im.h, by));
      if (hit) { used.add(imgs.indexOf(hit)); matched++; if (!near(hit.w, s.w)) widthsOk = false; }
      if (s.kind === 'biz') {
        const im = imgs.find(x => near(x.x + x.w / 2, cx) && near(x.y + x.h, by));
        if (!im || im.biz !== s.id) bizWrapped = false;
      }
    }
    check('B3 posisi jangkar & lebar semua sprite cocok (' + matched + '/' + scene.sprites.length + ')',
      matched === scene.sprites.length && widthsOk);
    check('B4 bisnis legacy dibungkus data-a=worldbiz data-v=<id> yang sama', bizWrapped);

    // petak jalan legacy = 15, warna & data-t sesuai model
    const polys = [...d.querySelectorAll('#townslot .city polygon[data-t]')];
    const roadPoly = polys.filter(p => p.getAttribute('fill') === '#d8d1c4');
    let roadMatch = polys.length === 64;
    for (const p of polys) {
      const [i, j] = p.getAttribute('data-t').split(',').map(Number);
      if (W.isRoad(i, j) !== (p.getAttribute('fill') === '#d8d1c4')) { roadMatch = false; break; }
    }
    check('B5 64 petak polygon; 15 jalan abu-abu; data-t jalan==model', polys.length === 64 && roadPoly.length === 15 && roadMatch);

    // marka putus-putus: 14 garis (15 jalan - persimpangan tengah)
    const marks = [...d.querySelectorAll('#townslot .city line')];
    check('B6 marka jalan = 14 garis dash 9 7 (dapat ' + marks.length + ')',
      marks.length === 14 && marks.every(l => l.getAttribute('stroke-dasharray') === '9 7'));

    // tint & hujan sesuai model (jam 0: opacity .36 #253653)
    const tint = d.querySelector('#townslot .city .tint');
    const tintOk = tint && (near(parseFloat(tint.style.opacity || tint.getAttribute('opacity')), scene.tint.opacity)
      && (tint.style.fill || tint.getAttribute('fill')) === scene.tint.color);
    check('B7 overlay malam legacy = model (fill ' + (tint && (tint.style.fill || tint.getAttribute('fill'))) + ')', !!tintOk);

    // seleksi dari titik klik: klik petak x1 memilih bisnis yang benar
    const [c1x, c1y] = W.tpos(3, 4);
    const t1 = W.tileFromPoint(c1x, c1y);
    check('B8 klik petak x1 (3,4) memilih resto x1 via tileFromPoint→pickAt',
      !!t1 && W.pickAt(scene, t1.i, t1.j) === byId.x1);

    console.log('kesimpulan:', failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
    process.exit(failed ? 1 : 0);
  } catch (e) { console.log('EXC', e.stack); process.exit(1); }
}, 500);
