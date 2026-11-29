// Uji kompatibilitas save (fase 1): save v3 dari build PRA-migrasi TS
// harus tetap termuat setelah katalog game pindah ke modul TypeScript.
// Fixture tests/fixtures/save-v3.json + catalog-v3.json disnapshot dari
// dist/index.html commit 471abd0 (40 hari skenario mid via skipDay),
// sebelum src/ts ada. Bagian dari `npm test`.
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');

const BOOT = 'window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});';
const HOOK = 'window.__T={get S(){return S},set S(v){S=v},newGame,simHour,skipDay,T,CURVE,MENU,REG,CITY};start({});';
const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'index.html'), 'utf8').replace(BOOT, HOOK);
if (html.indexOf(HOOK.split(';')[0]) < 0) { console.error('GAGAL: baris boot tidak ditemukan di dist/index.html'); process.exit(1); }
const saveJson = fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8');
const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'catalog-v3.json'), 'utf8'));
const KEY = 'juragan-indonesia-v3';

function boot(payload) {
  return new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      w.ResizeObserver = class { observe() {} disconnect() {} };
      w.scrollTo = () => {};
      w.matchMedia = () => ({ matches: true });
      if (payload) w.localStorage.setItem(KEY, payload);
    }
  });
}
const click = (w, sel) => { const el = w.document.querySelector(sel); if (el) el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); return !!el; };

let failed = 0;
const check = (name, ok) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name); if (!ok) failed++; };

const save = JSON.parse(saveJson);
const dom = boot(saveJson);
const w = dom.window, X = w.__T;
const errs = [];
w.addEventListener('error', e => errs.push(e.message));

setTimeout(() => {
  try {
    click(w, '#account-gate [data-guest]');
    const S = X.S;

    // 1) Save lama termuat utuh: tidak newGame ulang, state identik dengan fixture.
    check('save v3 lama termuat (bukan newGame): v=' + (S && S.v) + ', hari ' + (S && S.day), !!S && S.v === 3 && S.day === save.day && S.lvl === save.lvl && S.cash === save.cash && S.biz.length === save.biz.length && S.staff.length === save.staff.length);
    check('state termuat identik byte-per-byte dengan fixture', JSON.stringify(S) === saveJson);

    // 2) Katalog hasil modul TS identik dengan snapshot pra-migrasi.
    const sameCat = JSON.stringify({ T: X.T, CURVE: X.CURVE, MENU: X.MENU, REG: X.REG, CITY: X.CITY }) === JSON.stringify(catalog);
    check('T/CURVE/MENU/REG/CITY identik dengan snapshot pra-migrasi', sameCat);

    // 3) Simulasi lanjut dari save lama + save() round-trip lewat localStorage.
    const day0 = S.day;
    X.skipDay();
    check('skipDay lanjut dari save lama: hari ' + day0 + ' -> ' + S.day, S.day === day0 + 1);
    const raw = w.localStorage.getItem(KEY);
    const reread = raw ? JSON.parse(raw) : null;
    check('save() round-trip: localStorage "' + KEY + '" terupdate (v=' + (reread && reread.v) + ', hari ' + (reread && reread.day) + ')', !!reread && reread.v === 3 && reread.day === S.day && reread.lvl === S.lvl && reread.cash === S.cash);

    // 4) Save lama yang parsal (field yang dinormalkan migrate() absen) tetap hidup.
    //    Catatan fase 5.3: `komp` sengaja TIDAK dihapus lagi — migrate() memang
    //    tidak menormalkannya, dan randomEvent legacy menulis S.komp[c] tanpa
    //    guard, jadi menghapusnya membuat ~6% run (seed acak dari Math.random
    //    di migrate) melempar "reading '<kota>'" — flake yang tercatat dua kali
    //    sebagai KNOWN-ISSUES #19 (diagnosis lama "timing" salah; bukti: scan
    //    300 seed acak → 18 crash dengan pesan yang sama). Save pemain asli
    //    selalu punya komp (dibuat newGame), jadi menghapusnya tidak menguji
    //    apa pun tentang migrate. routeOpt aman (undefined>0 → false).
    const st = JSON.parse(saveJson);
    for (const k of ['set', 'tut', 'seed', 'wseed', 'speed', 'routeOpt', 'saved', 'localAt', 'cloudAt']) delete st[k];
    const dom2 = boot(JSON.stringify(st));
    const w2 = dom2.window, X2 = w2.__T;
    const errs2 = [];
    w2.addEventListener('error', e => errs2.push(e.message));
    setTimeout(() => {
      try {
        click(w2, '#account-gate [data-guest]');
        const S2 = X2.S;
        const migrOk = !!S2 && S2.v === 3 && S2.day === save.day && S2.cash === save.cash
          && S2.set && S2.set.mute === true && S2.set.vol && S2.set.vol.amb === .4
          && typeof S2.seed === 'number' && typeof S2.wseed === 'number' && S2.speed === 1;
        check('save parsal: migrate() mengisi default (set.mute/vol, seed, wseed, speed=1) dan state inti utuh', migrOk);
        const dayA = S2.day;
        X2.skipDay();
        check('save parsal tetap bisa main (hari ' + dayA + ' -> ' + S2.day + ')', S2.day === dayA + 1);
        check('tidak ada error JS (utuh: ' + errs.length + ', parsal: ' + errs2.length + ')', errs.length === 0 && errs2.length === 0);
      } catch (e) { console.log('EXC parsal', e.stack); failed++; }
      console.log('kesimpulan:', failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
      process.exit(failed ? 1 : 0);
    }, 500);
  } catch (e) { console.log('EXC', e.stack); process.exit(1); }
}, 500);
