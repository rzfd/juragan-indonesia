// FASE 8 SUBSISTEM 3 — UJI PERSISTENSI IndexedDB v3 (src/ts/idb.ts murni
// + integrasi src/app/persist.ts: recoverSaveFromIdb + cermin persister).
//
// KEJUJURAN LINGKUNGAN: node/jsdom TIDAK punya IndexedDB — modul
// memang dirancang ctor-injectable (pola ctxCtor audio.ts: ctor dibaca
// per panggilan). Mock di bawah mengimplementasikan permukaan evented
// yang BENAR-BENAR dipakai modul (open/upgradeneeded/success/error,
// transaction, get/put, complete/error/abort) dengan kadens
// queueMicrotask (asinkron namun deterministik) + GERBANG put yang
// bisa ditahan dari test untuk membuktikan coalescing latest-wins.
// IndexedDB browser SUNGGUHAN diuji di tests/world-browser.test.js
// blok W123–W124 (runtime Chromium asli).
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const FIXTURE = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));
const KEY = 'juragan-indonesia-v3';

let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };
const drain = () => new Promise(r => setImmediate(r));

/* ---------- bundel modul murni di realm TANPA indexedDB global ---------- */
const pure = esbuild.buildSync({
  entryPoints: [path.join(ROOT, 'src/ts/idb.ts')],
  bundle: true, format: 'iife', globalName: 'JIDB', target: 'es2020', write: false, charset: 'utf8', logLevel: 'silent',
});
if (pure.errors.length) { console.error(pure.errors); process.exit(1); }
const pureCtx = { queueMicrotask };
vm.createContext(pureCtx);
vm.runInContext(pure.outputFiles[0].text, pureCtx, { filename: 'idb-bundle.js' });
const IDB = pureCtx.JIDB;

/* ---------- mock IndexedDB evented (permukaan yang dipakai modul) ---------- */
function fakeIdb() {
  const dbs = new Map(); // name -> { version, stores: Map<string, Map<string,string>> }
  const stats = { upgradeFires: 0 };
  let gate = null;        // { wait: Promise } → put DITAHAN sampai wait resolve (uji coalescing)
  let failNextPut = false;
  const mkReq = () => ({ onsuccess: null, onerror: null, onupgradeneeded: null, result: undefined });
  const fire = (t, type) => queueMicrotask(() => { const h = t['on' + type]; if (h) h({ target: t }); });
  const mkDb = rec => ({
    objectStoreNames: { contains: n => rec.stores.has(n) },
    createObjectStore(n) { rec.stores.set(n, new Map()); return {}; },
    transaction(store) {
      const m = rec.stores.get(store);
      const tx = {
        oncomplete: null, onerror: null, onabort: null,
        objectStore() {
          return {
            get(k) { const r = mkReq(); queueMicrotask(() => { r.result = m ? (m.get(k) ?? null) : undefined; fire(r, 'success'); }); return r; },
            put(v, k) {
              const r = mkReq();
              const finish = () => { m.set(k, v); fire(tx, 'complete'); fire(r, 'success'); };
              if (failNextPut) { failNextPut = false; queueMicrotask(() => { fire(tx, 'error'); fire(r, 'error'); }); return r; }
              if (gate) { const g = gate; gate = null; g.wait.then(finish); } else queueMicrotask(finish);
              return r;
            },
          };
        },
      };
      return tx;
    },
    close() { rec.closed = true; },
  });
  const factory = {
    open(name, version) {
      const req = mkReq();
      queueMicrotask(() => {
        let rec = dbs.get(name);
        if (!rec) {
          rec = { version: version || 1, stores: new Map() };
          dbs.set(name, rec);
          req.result = mkDb(rec);
          stats.upgradeFires++;          // versi baru → upgrade (store dibuat oleh modul di sini)
          fire(req, 'upgradeneeded');
          fire(req, 'success');
        } else {
          req.result = mkDb(rec);
          fire(req, 'success');              // versi sama → tanpa upgrade
        }
      });
      return req;
    },
  };
  return {
    factory, dbs, stats,
    ctor: () => factory,
    /** Tahan put BERIKUTNYA sampai pelepas dipanggil (untuk uji coalescing). */
    holdPuts: () => new Promise(res => {
      let release = null;
      const wait = new Promise(r => { release = r; });
      gate = { wait };
      res(release);
    }),
    failNext: () => { failNextPut = true; },
  };
}

/* ---------- I. modul murni ---------- */
(async () => {
  check('I1 konstanta kontrak (nama DB/store publik untuk uji) + ctor default jujur null di realm TANPA indexedDB (node/jsdom)',
    IDB.IDB_NAME === 'juragan-indonesia-v3' && IDB.IDB_STORE === 'saves' && IDB.IDB_VERSION === 1
    && IDB.defaultIdbCtor() === null);

  // I2 — ctor TAK ADA → semua operasi no-op jujur, tidak pernah melempar.
  check('I2 ctor tak ada (indexedDB dihapus browser tua/jsdom): read → null · write → false · TANPA lemparan',
    await IDB.idbReadSave(KEY, () => null) === null
    && await IDB.idbWriteSave(KEY, 'x', () => null) === false);

  // I3 — ctor DIBACA PER PANGGILAN dari globalThis: setelah global dipasang
  // di realm, defaultCtor menemukannya (padanan pola ctxCtor audio.ts).
  const f2 = fakeIdb();
  pureCtx.indexedDB = f2.factory;
  check('I3 ctor default membaca globalThis PER PANGGILAN (realm dipasangi indexedDB → defaultCtor menemukannya)',
    IDB.defaultIdbCtor() === f2.factory);
  delete pureCtx.indexedDB;

  // I4 — open pertama → upgrade membuat store SEKALI; open kedua tanpa upgrade.
  const f3 = fakeIdb();
  await IDB.idbWriteSave(KEY, 'ping', f3.ctor);
  const firstStores = f3.dbs.get(IDB.IDB_NAME).stores.size;
  const firstUpgrades = f3.stats.upgradeFires;
  await IDB.idbReadSave(KEY, f3.ctor);
  await IDB.idbReadSave(KEY, f3.ctor);
  check('I4 open pertama → onupgradeneeded SEKALI membuat store "saves" · open kedua/ketiga (versi sama) TANPA upgrade',
    firstStores === 1 && firstUpgrades === 1 && f3.stats.upgradeFires === 1);

  // I5 — roundtrip byte-per-byte atas JSON fixture asli + read key kosong → null.
  const f4 = fakeIdb();
  const rawFixture = JSON.stringify(FIXTURE);
  const wok = await IDB.idbWriteSave(KEY, rawFixture, f4.ctor);
  const back = await IDB.idbReadSave(KEY, f4.ctor);
  const missing = await IDB.idbReadSave(KEY + ':tak-ada', f4.ctor);
  check('I5 roundtrip: tulis→baca byte-per-byte (JSON fixture asli) · key kosong → null',
    wok === true && back === rawFixture && missing === null);

  // I6 — put gagal (transaksi error) → write false fail-soft; data lama tetap.
  const f5 = fakeIdb();
  await IDB.idbWriteSave(KEY, 'lama', f5.ctor);
  f5.failNext();
  const werr = await IDB.idbWriteSave(KEY, 'baru', f5.ctor);
  const survived = await IDB.idbReadSave(KEY, f5.ctor);
  check('I6 put/transaksi gagal → write false (fail-soft, tanpa lempar) · nilai lama TIDAK tergantikan',
    werr === false && survived === 'lama');

  // I7 — open melempar → null/false fail-soft (IndexedDB rusak tidak mematikan game).
  const boom = () => { const bad = { open() { throw new Error('rusak'); } }; return () => bad; };
  check('I7 ctor melempar saat open → read null · write false (fail-soft — persistensi tidak pernah mematikan halaman)',
    await IDB.idbReadSave(KEY, boom()) === null
    && await IDB.idbWriteSave(KEY, 'x', boom()) === false);

  // I8 — cermin COALESCING latest-wins: tulisan pertama ditahan gerbang,
  // dua penawaran berikut menimpa antrean → hanya TERBARU yang menyusul.
  const f6 = fakeIdb();
  const mirror = IDB.createIdbMirror(f6.ctor);
  const release = await f6.holdPuts();
  mirror.offer(KEY, 'A');
  mirror.offer(KEY, 'B');   // timpa antrean
  mirror.offer(KEY, 'C');   // timpa lagi — hanya C yang harus menulis menyusul
  const midBusy = mirror.state().busy;
  release();                // A selesai → C segera dipompa
  await drain(); await drain(); await drain();
  const st = mirror.state();
  const final = await IDB.idbReadSave(KEY, f6.ctor);
  check('I8 cermin coalescing: penawaran saat busy menimpa antrean (latest-wins) → nilai akhir C · 2 penulisan · antrean habis',
    midBusy === true && final === 'C' && st.writes === 2 && st.pending === false && st.busy === false);

  // I8b — cermin tetap hidup setelah galat (fail-soft): hitung galat, lanjut.
  const f7 = fakeIdb();
  const mirror2 = IDB.createIdbMirror(f7.ctor);
  f7.failNext();
  mirror2.offer(KEY, 'gagal');
  await drain(); await drain();
  mirror2.offer(KEY, 'ok');
  await drain(); await drain();
  const st2 = mirror2.state();
  const after = await IDB.idbReadSave(KEY, f7.ctor);
  check('I8b cermin fail-soft: galat dihitung (errors 1) tanpa melempar · penawaran berikut tetap menulis',
    st2.errors === 1 && st2.writes === 1 && after === 'ok');

  /* ---------- R. integrasi persist (realm jsdom: localStorage nyata) ---------- */
  function persistRealm() {
    const b = esbuild.buildSync({
      entryPoints: [path.join(ROOT, 'src/app/persist.ts')],
      bundle: true, format: 'iife', globalName: 'JPERSIST', target: 'es2020', write: false, charset: 'utf8', logLevel: 'silent',
    });
    if (b.errors.length) { console.error(b.errors); process.exit(1); }
    const dom = new JSDOM('<!doctype html>', { url: 'http://localhost/', runScripts: 'outside-only' });
    vm.runInContext(b.outputFiles[0].text, dom.getInternalVMContext(), { filename: 'persist-bundle.js' });
    return { dom, P: dom.window.JPERSIST };
  }

  // R1 — pemulihan: localStorage KOSONG + cermin berisi save VER 3 asli →
  // dipulihkan + ditulis balik byte-per-byte.
  {
    const f = fakeIdb();
    const raw = JSON.stringify(FIXTURE);
    await IDB.idbWriteSave(KEY, raw, f.ctor);
    const { dom, P } = persistRealm();
    const rec = await P.recoverSaveFromIdb(KEY, f.ctor);
    const writtenBack = dom.window.localStorage.getItem(KEY);
    dom.window.close();
    check('R1 pemulihan: key kosong + cermin VER 3 → restored · tulis-balik byte-per-byte (loadSave berjalan jalur normal setelahnya)',
      rec.restored === true && rec.writeBack === true && writtenBack === raw);
  }

  // R2 — localStorage SEHAT tidak pernah ditimpa dari cermin (kanonis).
  {
    const f = fakeIdb();
    await IDB.idbWriteSave(KEY, JSON.stringify(FIXTURE), f.ctor);
    const { dom, P } = persistRealm();
    const mine = JSON.stringify({ ...FIXTURE, day: 999 });
    dom.window.localStorage.setItem(KEY, mine);
    const rec = await P.recoverSaveFromIdb(KEY, f.ctor);
    const untouched = dom.window.localStorage.getItem(KEY);
    dom.window.close();
    check('R2 localStorage sehat = kanonis: cermin TIDAK dipakai (restored false) · byte tidak tersentuh',
      rec.restored === false && rec.writeBack === false && untouched === mine);
  }

  // R3 — save VERSI ASING di localStorage tidak pernah ditimpa (aturan
  // never-overwrite fase 6 tetap berlaku — pemulihan hanya key KOSONG).
  {
    const f = fakeIdb();
    await IDB.idbWriteSave(KEY, JSON.stringify(FIXTURE), f.ctor);
    const { dom, P } = persistRealm();
    const v2 = '{"v":2,"day":5,"biz":[]}';
    dom.window.localStorage.setItem(KEY, v2);
    const rec = await P.recoverSaveFromIdb(KEY, f.ctor);
    const untouched = dom.window.localStorage.getItem(KEY);
    dom.window.close();
    check('R3 versi asing v:2 TIDAK ditimpa dari cermin (pemulihan hanya saat key benar-benar kosong) · v:2 utuh',
      rec.restored === false && untouched === v2);
  }

  // R4 — cermin yang ASING/RUSAK tidak dipulihkan (guard validSaveJson).
  {
    const f = fakeIdb();
    await IDB.idbWriteSave(KEY, '{"v":9,"biz":[]}', f.ctor);
    const { dom, P } = persistRealm();
    const rec = await P.recoverSaveFromIdb(KEY, f.ctor);
    const stillEmpty = dom.window.localStorage.getItem(KEY);
    const loaded = P.loadSave(KEY);
    dom.window.close();
    check('R4 cermin asing (v:9) TIDAK dipulihkan · localStorage tetap kosong · loadSave jujur ke fixture demo',
      rec.restored === false && stillEmpty === null && loaded.origin === 'fixture');
  }

  // R5 — persister menawarkan cermin SETELAH localStorage, byte sama dengan
  // yang ditulis; demo fixture TIDAK PERNAH dicerminkan.
  {
    const { dom, P } = persistRealm();
    const offers = [];
    const mirror = { offer: (k, raw) => offers.push([k, raw]) };
    const per = P.makePersister('local', () => KEY, mirror);
    const st = JSON.parse(JSON.stringify(FIXTURE));
    const ok = per.save(st);
    const lsRaw = dom.window.localStorage.getItem(KEY);
    const perFx = P.makePersister('fixture', () => KEY, mirror);
    const okFx = perFx.save(JSON.parse(JSON.stringify(FIXTURE)));
    dom.window.close();
    check('R5 persister: save lokal menawarkan cermin byte-sama persis dengan localStorage (stempel saved/localAt/lastTs ikut) · fixture demo tanpa cermin',
      ok === true && offers.length === 1 && offers[0][0] === KEY && offers[0][1] === lsRaw
      && okFx === false && offers.length === 1);
  }

  // R6 — localStorage GAGAL (kuota): save false JUJUR + cermin tetap
  // ditawarkan (durabilitas — IndexedDB berkuota jauh lebih besar).
  {
    const { dom, P } = persistRealm();
    const offers = [];
    const mirror = { offer: (k, raw) => offers.push([k, raw]) };
    // jsdom: Storage instance menelan override properti sendiri — paksa
    // lewat prototipe (deskriptor writable+configurable, terverifikasi).
    Object.getPrototypeOf(dom.window.localStorage).setItem = () => { throw new Error('QuotaExceededError'); };
    const per = P.makePersister('local', () => KEY, mirror);
    const ok = per.save(JSON.parse(JSON.stringify(FIXTURE)));
    dom.window.close();
    check('R6 localStorage menolak (kuota) → save false jujur + cermin TETAP ditawarkan (progres awet, pulih di boot berikutnya)',
      ok === false && offers.length === 1 && offers[0][1].length > 1000);
  }

  /* ---------- E. penjaga arsitektur ---------- */
  check('E1 modul fase 8 (idb) tidak bocor ke ts-bundle legacy; entry legacy tidak mengimpor idb',
    (() => {
      const bundleSrc = fs.readFileSync(path.join(ROOT, 'build', 'ts-bundle.js'), 'utf8');
      const entry = fs.readFileSync(path.join(ROOT, 'src', 'ts', 'index.ts'), 'utf8');
      return !/IDB_STORE|createIdbMirror|idbReadSave/.test(bundleSrc)
        && !/idb/.test(entry);
    })());

  check('E2 idb.ts murni: tanpa import lain · kode tanpa akses localStorage/window (ctor injectable satu-satunya pintu lingkungan)',
    (() => {
      const src = fs.readFileSync(path.join(ROOT, 'src', 'ts', 'idb.ts'), 'utf8');
      const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''); // buang komentar — kata di header sah
      return !/^import /m.test(code) && !/localStorage/.test(code) && !/window\./.test(code);
    })());

  console.log(failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('EXC', e); process.exit(1); });
