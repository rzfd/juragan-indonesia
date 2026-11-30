// Uji FASE 6 PENUTUP (node, masuk rantai `npm test`) — MIGRASI SAVE
// LAMA (KNOWN-ISSUES #31): src/ts/migrate.ts = salinan EKSAK migrate()
// legacy (game.js 746) + ensureTiles() (v2.js 55), diintegrasikan ke
// loadSave (src/app/persist.ts) dengan key cadangan
// `…:backup:migrate` (never delete progress).
// KONTEKS JUJUR: tidak ada format VER < 3 di sejarah repo (game lahir
// VER=3 + key sama di commit pertama c458b31) — "save lama" di repo ini
// = save VER 3 PARSAL (field ternormalisasi absen, kontrak
// SaveStateOnDisk types.ts), persis kelas yang disembuhkan migrate()
// legacy dan dibuktikan tests/save.test.js cek 4. Save versi asing
// (v bukan 3 / tanpa v) tetap DITOLAK — paritas start() legacy.
// BUKTI PARITAS (bukan klaim): migrate() legacy ASLI dijalankan lewat
// jsdom (dist/index.html, hook window.__T — pola tests/economy.test.js)
// dengan Math.random di-mock, disandingkan migrateSave modul dengan rng
// suntikan yang sama → JSON kanonik identik, termasuk urutan pemanggilan
// rng (seed sebelum wseed), penempatan petak ensureTiles, dan
// normalisasi tipe armada. Plus: no-op atas save penuh (idempoten —
// setiap boot legacy menjalankan migrate atas save sehat tanpa mengubah
// apa pun), integrasi loadSave (cadangan asli + tidak menimpa saat
// load + round-trip persister), tolakan jujur versi asing/rusak, dan
// penjaga arsitektur E1 (modul tidak bocor ke ts-bundle legacy).
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { JSDOM } = require('jsdom');
const esbuild = require('esbuild');

let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };

/* ---------- bundel in-memory (pola tests/manage.test.js) ---------- */
function build(entry, globalName) {
  const b = esbuild.buildSync({
    entryPoints: [path.join(__dirname, '..', entry)],
    bundle: true, format: 'iife', globalName, target: 'es2020', write: false, charset: 'utf8', logLevel: 'silent',
  });
  if (b.errors.length) { console.error(b.errors); process.exit(1); }
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(b.outputFiles[0].text, ctx, { filename: entry });
  return ctx[globalName];
}

const M = build('src/ts/migrate.ts', 'JMIG');
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(fixture));
/** JSON kanonik (kunci terurut) — banding bebas urutan kunci. */
const canon = v => {
  if (Array.isArray(v)) return v.map(canon);
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v).sort()) o[k] = canon(v[k]); return o; }
  return v;
};

/* ---------- jalur legacy asli: migrate() lewat jsdom ---------- */
const BOOT = 'window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});';
const HOOK = 'window.__T={get S(){return S},set S(v){S=v},migrate};start({});';
const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'index.html'), 'utf8');
if (html.indexOf(BOOT) < 0) { console.error('GAGAL: baris boot tidak ditemukan di dist/index.html'); process.exit(1); }
const legacyHtml = html.replace(BOOT, HOOK);

/** Jalankan migrate() legacy ASLI atas masukan (baca SEGERA — sebelum
 *  timer loop() 1000 ms pertama menyentuh state). */
function legacyMigrate(input, rngMock) {
  const dom = new JSDOM(legacyHtml, {
    url: 'http://localhost/', runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      w.ResizeObserver = class { constructor(f) { this.f = f } observe() {} disconnect() {} };
      w.scrollTo = () => {};
      w.matchMedia = () => ({ matches: true });
    },
  });
  const w = dom.window, X = w.__T;
  if (!X) throw new Error('hook __T tidak terpasang');
  w.Math.random = rngMock || (() => 0.42);
  X.S = JSON.parse(JSON.stringify(input));
  X.migrate();
  const out = JSON.parse(JSON.stringify(X.S));
  dom.window.close();
  return out;
}

/* ---------- K1. konstanta ---------- */
check('K1 DEFAULT_VOL salinan eksak legacy (game.js 746/newGame 183): {amb:.4,mus:.3,sfx:.6}',
  JSON.stringify(M.DEFAULT_VOL) === JSON.stringify({ amb: .4, mus: .3, sfx: .6 }));

/* ---------- M1. no-op atas save penuh (migrate legacy berjalan tiap boot) ---------- */
{
  const st = clone();
  const rep = M.migrateSave(st, () => { throw new Error('rng tidak boleh dipanggil'); });
  check('M1 save penuh: migrateSave NO-OP (rng tak dipanggil, fields kosong, JSON identik) — paritas boot legacy atas save sehat',
    rep.changed === false && rep.fields.length === 0 && JSON.stringify(st) === JSON.stringify(fixture));
  const legacy = legacyMigrate(fixture);
  check('M1b paritas: migrate() legacy atas save penuh juga tidak mengubah apa pun (JSON identik fixture)',
    JSON.stringify(legacy) === JSON.stringify(fixture));
}

/* ---------- M2/M3/M4. parsal + paritas rng ---------- */
const parsalOf = () => {
  const st = clone();
  for (const k of ['set', 'tut', 'seed', 'wseed', 'speed', 'routeOpt', 'saved', 'localAt', 'cloudAt']) delete st[k];
  return st;
};
{
  const st = parsalOf();
  const rep = M.migrateSave(st, () => 0.42);
  const expFields = ['set', 'set.mute', 'set.vol', 'seed', 'wseed', 'tut', 'speed'];
  const legacy = legacyMigrate(parsalOf(), () => 0.42);
  const seedExp = 1 + Math.floor(0.42 * 2147483645);
  const wseedExp = 1 + Math.floor(0.42 * 9999);
  check('M2 parsal: fields urutan eksak ' + expFields.join(',') + ' · seed/wseed dari rng 0.42 · core save tak tersentuh',
    rep.changed === true && JSON.stringify(rep.fields) === JSON.stringify(expFields)
    && st.seed === seedExp && st.wseed === wseedExp
    && st.set.mute === true && JSON.stringify(st.set.vol) === JSON.stringify({ amb: .4, mus: .3, sfx: .6 })
    && st.tut.step === 1 && st.speed === 1
    && st.day === fixture.day && st.cash === fixture.cash && st.biz.length === fixture.biz.length,
    'seed=' + st.seed + ' wseed=' + st.wseed);
  check('M2b PARITAS: migrate() legacy (Math.random di-mock 0.42) ≡ migrateSave modul — JSON kanonik identik',
    JSON.stringify(canon(legacy)) === JSON.stringify(canon(st)));
}
{
  // urutan panggilan rng: seed DULU baru wseed (legacy 746: if(!seed) → if(!wseed))
  const seq = (a, b) => { let i = 0; const v = [a, b]; return () => v[i++]; };
  const st = parsalOf();
  M.migrateSave(st, seq(0.1, 0.9));
  const legacy = legacyMigrate(parsalOf(), seq(0.1, 0.9));
  check('M3 urutan rng: seed memakai 0.1 (1+floor(0.1×2147483645)) · wseed memakai 0.9 — paritas urutan panggilan legacy',
    st.seed === 1 + Math.floor(0.1 * 2147483645) && st.wseed === 1 + Math.floor(0.9 * 9999)
    && JSON.stringify(canon(legacy)) === JSON.stringify(canon(st)), 'seed=' + st.seed + ' wseed=' + st.wseed);
  // seed SUDAH ada → rng hanya untuk wseed
  const st2 = parsalOf();
  st2.seed = 555;
  const rep2 = M.migrateSave(st2, seq(0.9, 0.1));
  check('M4 seed sudah ada → rng hanya dikonsumsi wseed (seed 555 tak tersentuh, wseed=1+floor(0.9×9999))',
    rep2.changed === true && st2.seed === 555 && st2.wseed === 1 + Math.floor(0.9 * 9999)
    && rep2.fields.indexOf('seed') < 0 && st2.set.mute === true);
}

/* ---------- M5. speed ---------- */
{
  const cases = [[3, 1], [0, 1], [undefined, 1], [2, 2], [4, 4]];
  let allOk = true, detail = [];
  for (const [sp, exp] of cases) {
    const st = clone(); st.speed = sp;
    const rep = M.migrateSave(st);
    const ok = st.speed === exp && (exp === sp ? rep.fields.indexOf('speed') < 0 : rep.fields.indexOf('speed') >= 0);
    detail.push(sp + '→' + st.speed);
    if (!ok) allOk = false;
  }
  check('M5 speed: 3/0/undefined → 1 (dilaporkan) · 2/4 valid tak disentuh — paritas ![1,2,4].includes legacy', allOk, detail.join(' '));
}

/* ---------- M6. fleet: tipe tak dikenal → pickup ---------- */
{
  const mkFleet = () => {
    const st = clone();
    st.fleet[0].type = 'mobil3d';   // truk → tak dikenal
    st.fleet[2].type = 'angkot';    // truk → tak dikenal
    return st;
  };
  const st = mkFleet();
  const rep = M.migrateSave(st, () => 0.42);
  const legacy = legacyMigrate(mkFleet(), () => 0.42);
  const validKept = st.fleet[1].type === 'pickup' && st.fleet[3].type === 'motor';
  check('M6 armada: 2 tipe tak dikenal → pickup (V motor/pickup/truk) · tipe valid tak tersentuh · paritas JSON legacy',
    st.fleet[0].type === 'pickup' && st.fleet[2].type === 'pickup' && validKept
    && rep.fields.includes('fleet:2') && JSON.stringify(canon(legacy)) === JSON.stringify(canon(st)));
}

/* ---------- M7. ensureTiles: entitas tanpa petak diberi petak bebas ---------- */
{
  const mk = () => {
    const st = clone();
    delete st.biz.find(b => b.id === 'x1').tile;            // resto sukamaju
    delete st.assets.find(a => a.type === 'gudang').tile;   // aset placeable
    return st;
  };
  const st = mk();
  const rep = M.migrateSave(st, () => 0.42);
  const legacy = legacyMigrate(mk(), () => 0.42);
  const x1 = st.biz.find(b => b.id === 'x1');
  const gudang = st.assets.find(a => a.type === 'gudang');
  check('M7 ensureTiles: resto x1 & gudang tanpa petak mendapat petak bebas (freeTile TILE_ORDER) · dilaporkan tiles:2 · paritas JSON legacy',
    rep.fields.includes('tiles:2') && x1.tile && gudang.tile
    && Number.isInteger(x1.tile.i) && Number.isInteger(gudang.tile.j)
    && JSON.stringify(canon(legacy)) === JSON.stringify(canon(st)),
    'x1→(' + x1.tile.i + ',' + x1.tile.j + ') gudang→(' + gudang.tile.i + ',' + gudang.tile.j + ')');
}

/* ---------- M8. parsal ekstrem: legacy melempar, modul melempar, persist jujur ---------- */
{
  const st = parsalOf(); delete st.fleet;
  let modThrew = false, legThrew = false;
  try { M.migrateSave(st, () => 0.42); } catch { modThrew = true; }
  try { legacyMigrate(st, () => 0.42); } catch { legThrew = true; }
  check('M8 parsal ekstrem (tanpa fleet): migrate() legacy MELEMPAR (halaman legacy mati di boot) · migrateSave melempar sama (paritas) — persist menangkap → fixture demo jujur',
    modThrew && legThrew);
}

/* ---------- P. integrasi loadSave/persister (realm jsdom: localStorage nyata) ---------- */
const KEY = 'juragan-indonesia-v3';
function persistRealm() {
  const b = esbuild.buildSync({
    entryPoints: [path.join(__dirname, '..', 'src/app/persist.ts')],
    bundle: true, format: 'iife', globalName: 'JPERSIST', target: 'es2020', write: false, charset: 'utf8', logLevel: 'silent',
  });
  if (b.errors.length) { console.error(b.errors); process.exit(1); }
  const dom = new JSDOM('<!doctype html>', { url: 'http://localhost/', runScripts: 'outside-only' });
  vm.runInContext(b.outputFiles[0].text, dom.getInternalVMContext(), { filename: 'persist-bundle.js' });
  return { dom, P: dom.window.JPERSIST };
}

check('P1 konstanta: migrateBackupKey = juragan-indonesia-v3:backup:migrate (terpisah dari key cadangan cloud …:backup:<userId>)',
  persistRealm().P.migrateBackupKey(KEY) === KEY + ':backup:migrate');

{
  // P2 — parsal di key dasar: dinormalkan + cadangan ASLI + key tak ditimpa saat load.
  const { dom, P } = persistRealm();
  const raw = JSON.stringify(parsalOf());
  dom.window.localStorage.setItem(KEY, raw);
  const loaded = P.loadSave(KEY);
  const activeRaw = dom.window.localStorage.getItem(KEY);
  const backupRaw = dom.window.localStorage.getItem(KEY + ':backup:migrate');
  const per = P.makePersister('local', () => KEY);
  const wrote = per.save(loaded.state);
  const afterSave = JSON.parse(dom.window.localStorage.getItem(KEY));
  const backupAfterSave = dom.window.localStorage.getItem(KEY + ':backup:migrate');
  dom.window.close();
  check('P2 loadSave parsal: origin local · fields urutan eksak · state ternormalisasi (set.mute/vol/seed/wseed/tut/speed) · core tak tersentuh',
    loaded.origin === 'local'
    && JSON.stringify(loaded.migrated) === JSON.stringify(['set', 'set.mute', 'set.vol', 'seed', 'wseed', 'tut', 'speed'])
    && loaded.state.set.mute === true && JSON.stringify(loaded.state.set.vol) === JSON.stringify({ amb: .4, mus: .3, sfx: .6 })
    && typeof loaded.state.seed === 'number' && typeof loaded.state.wseed === 'number'
    && loaded.state.tut.step === 1 && loaded.state.speed === 1
    && loaded.state.day === fixture.day && loaded.state.cash === fixture.cash);
  check('P3 never delete progress: cadangan = byte ASLI persis (sebelum & sesudah round-trip persister) · key aktif TIDAK ditimpa saat load (hanya saat save) → save menulis bentuk ternormalisasi',
    backupRaw === raw && activeRaw === raw
    && wrote === true && afterSave.v === 3 && afterSave.set.mute === true
    && typeof afterSave.seed === 'number' && afterSave.seed === loaded.state.seed
    && backupAfterSave === raw);
}

{
  // P4 — save penuh: tanpa migrasi, tanpa cadangan, byte-identik.
  const { dom, P } = persistRealm();
  dom.window.localStorage.setItem(KEY, JSON.stringify(fixture));
  const loaded = P.loadSave(KEY);
  const backup = dom.window.localStorage.getItem(KEY + ':backup:migrate');
  dom.window.close();
  check('P4 save penuh: migrated null · TANPA key cadangan (migrasi no-op tak menulis apa pun) · state identik fixture',
    loaded.migrated === null && loaded.origin === 'local' && backup === null
    && JSON.stringify(loaded.state) === JSON.stringify(fixture));
}

{
  // P5 — versi asing + rusak: tolakan jujur (paritas start() legacy), key tak tersentuh.
  const { dom, P } = persistRealm();
  const v2 = '{"v":2,"day":5,"biz":[]}';
  dom.window.localStorage.setItem(KEY, v2);
  const l1 = P.loadSave(KEY);
  const untouched1 = dom.window.localStorage.getItem(KEY);
  dom.window.localStorage.setItem(KEY, '{bukan json');
  const l2 = P.loadSave(KEY);
  const untouched2 = dom.window.localStorage.getItem(KEY);
  dom.window.close();
  check('P5 versi asing/rusak: fixture demo jujur (migrated null) · v:2 & JSON rusak TIDAK ditimpa (paritas start() legacy yang menolak v!==VER)',
    l1.origin === 'fixture' && l1.migrated === null && untouched1 === v2
    && l2.origin === 'fixture' && l2.migrated === null && untouched2 === '{bukan json');
}

{
  // P6 — parsal ekstrem (tanpa fleet): persist menangkap → fixture demo, key tak tersentuh.
  const { dom, P } = persistRealm();
  const broken = JSON.stringify({ ...parsalOf(), fleet: undefined });
  dom.window.localStorage.setItem(KEY, broken);
  const loaded = P.loadSave(KEY);
  const untouched = dom.window.localStorage.getItem(KEY);
  dom.window.close();
  check('P6 parsal ekstrem (tanpa fleet) di key: fixture demo jujur TANPA menimpa save itu (legacy: halaman mati — deviasi v3 yang lebih baik, didokumentasikan)',
    loaded.origin === 'fixture' && loaded.migrated === null && untouched === broken);
}

/* ---------- E. penjaga arsitektur ---------- */
{
  const bundle = fs.readFileSync(path.join(__dirname, '..', 'build', 'ts-bundle.js'), 'utf8');
  check('E1 modul migrasi tidak bocor ke ts-bundle legacy (entry build_ts.mjs = src/ts/index.ts)',
    bundle.indexOf('migrateSave') < 0 && bundle.indexOf('DEFAULT_VOL') < 0 && bundle.indexOf('backup:migrate') < 0);
  const idx = fs.readFileSync(path.join(__dirname, '..', 'src', 'ts', 'index.ts'), 'utf8');
  check('E2 entry ts-bundle tidak mengimpor modul migrate', idx.indexOf('migrate') < 0);
}

console.log('kesimpulan:', failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
process.exit(failed ? 1 : 0);
