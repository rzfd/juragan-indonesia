// Uji fase 5 subsistem 3 (node, masuk rantai `npm test`) — ekonomi per jam
// MURNI (src/ts/economy.ts): simHour + logistics + endDay + randomEvent +
// buyBumbu + finishRes + genCands + helper (game.js 143-238).
// BUKTI PARITAS (bukan sekadar klaim salinan-EXAK): simHour legacy ASLI
// dijalankan lewat jsdom (dist/index.html, hook window.__T — pola
// tests/balance.test.js) dan modul TS dijalankan lewat esbuild in-memory;
// keduanya mulai dari fixture yang SAMA dan dibandingkan JSON penuh
// (kanonik, urutan kunci tak berpengaruh) SETIAP JAM selama 48 jam.
// Dua pass:
// - A: fixture asli (hari 62, hujan 10-13 → cabang cuaca; musim Libur
//      Sekolah cyc 61 → pengali musim; jam 0-5 semua bisnis tutup).
// - B: jalur yang jarang tersentuh fixture DIBERIKAN KE DUA SISI SEBELUM
//      run: promosi berjalan, stok resto < target×0,3 (autobuy supplier),
//      surplus daging > cadangan (jual jam 21), bumbu < 20 (autoBumbu),
//      armada local hidup (pengiriman gudang), routeOpt aktif, riset 2 jam
//      tersisa (finishRes + berita), franchise aktif (royalti), fx fest +
//      bumbu, dan hari dipin ke 90 → melintasi MULAI Harbolnas (cyc 90)
//      dan SELESAI-nya (cyc 92) → berita musiman dua arah + pengaliRetail.
// Field stempel aplikasi (saved/localAt/lastTs/cloudAt) dikecualikan:
// legacy endDay memanggil save() (lapisan UI), modul murni tidak — itu
// tugas persist.ts di pemanggil (kebijakan fase 5).
// Plus: jangkar semantik mandiri (kas vs buku harian tiap jam seperti
// tests/balance.test.js, tutup buku, energi +2, promosi mundur, jam/hari
// maju), determinisme, stok tak negatif, dan penjaga arsitektur E1.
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

const E = build('src/ts/economy.ts', 'JECON');
const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(fixture));

/* ---------- jalur legacy asli (pola tests/balance.test.js) ---------- */
function makeLegacy() {
  const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'index.html'), 'utf8')
    .replace("window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});",
      "window.__T={get S(){return S},set S(v){S=v},simHour};start({});");
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      w.ResizeObserver = class { constructor(f) { this.f = f } observe() {} disconnect() {} };
      w.scrollTo = () => {};
      w.matchMedia = () => ({ matches: true });
      w.onerror = (m) => { console.log('ERR legacy', m); process.exitCode = 1; };
    },
  });
  return dom.window.__T;
}

/** Snapshot kanonik (kunci terurut) tanpa stempel lapisan aplikasi. */
function canonSnap(S) {
  const c = JSON.parse(JSON.stringify(S));
  delete c.saved; delete c.localAt; delete c.lastTs; delete c.cloudAt;
  const canon = (v) => {
    if (Array.isArray(v)) return v.map(canon);
    if (v && typeof v === 'object') {
      const o = {}; for (const k of Object.keys(v).sort()) o[k] = canon(v[k]); return o;
    }
    return v;
  };
  return canon(c);
}

/** Pelacak divergensi pertama (jalur field) untuk laporan yang bisa dibaca. */
function firstDiff(a, b, p = '') {
  if (typeof a !== typeof b) return p + ` (tipe ${typeof a} vs ${typeof b})`;
  if (a === null || b === null || typeof a !== 'object') return a === b ? null : p + ` (${JSON.stringify(a)} vs ${JSON.stringify(b)})`;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (a.length !== b.length) return p + '.length (' + a.length + ' vs ' + b.length + ')';
    for (let i = 0; i < a.length; i++) { const d = firstDiff(a[i], b[i], p + '[' + i + ']'); if (d) return d; }
    return null;
  }
  for (const k of Object.keys(a)) {
    if (!(k in b)) return p + '.' + k + ' (hilang di TS)';
    const d = firstDiff(a[k], b[k], p + '.' + k); if (d) return d;
  }
  for (const k of Object.keys(b)) if (!(k in a)) return p + '.' + k + ' (hilang di legacy)';
  return null;
}

/** Satu pass paritas: legacy vs TS, N jam, banding JSON kanonik tiap jam. */
function parityPass(name, prep, hours) {
  const X = makeLegacy();
  const legacy = clone(), ts = clone();
  if (prep) { prep(legacy); prep(ts); }
  X.S = legacy;
  for (let h = 0; h < hours; h++) {
    X.simHour();
    E.simHour(ts);
    const a = canonSnap(X.S), b = canonSnap(ts);
    if (JSON.stringify(a) !== JSON.stringify(b)) {
      const d = firstDiff(a, b);
      check(name + ' — jam ke-' + (h + 1) + ' DIVERGEN di ' + d, false,
        'hari/jam legacy=' + X.S.day + '/' + X.S.hour + ' ts=' + ts.day + '/' + ts.hour);
      return false;
    }
  }
  check(name + ' — ' + hours + ' jam identik byte-per-byte (JSON kanonik per jam)', true,
    'akhir: hari ' + ts.day + ' jam ' + ts.hour + ' kas ' + Math.round(ts.cash / 1e6) + ' jt');
  return true;
}

/* ---------- E1. paritas legacy vs modul TS ---------- */

const okA = parityPass('E1a paritas fixture asli (hari 62, hujan & musim menyentuh jalur)', null, 48);

// jalur tambahan yang jarang tersentuh fixture — diberikan SAMA ke dua sisi.
const prepB = (s) => {
  s.biz[0].promo = 3;                                   // hitung mundur promosi resto
  s.biz[0].stock = 40;                                 // < target×0,3 → autobuy supplier + stok habis
  s.inv.daging = 400;                                  // surplus > cadangan 250 → jual jam 21
  s.inv.bumbu = 10;                                    // autoBumbu terpicu (pabrik ada)
  s.fleet[3].cond = 88;                                 // motor local hidup → pengiriman gudang kota asal
  s.routeOpt = 3;                                      // diskon rute logistik aktif
  s.active = { id: 'eff', left: 2, tot: 12 };           // riset selesai jam ke-2 (finishRes + berita)
  s.fr = [{ id: 'xf1', city: 'bandung', day: 60, base: 8e6 }]; // royalti endDay
  s.fx = [{ k: 'fest', n: 'Festival kuliner, kuliner +20%', left: 2 },
          { k: 'bumbu', n: 'Harga bumbu naik 20%', left: 3 }];
  // cyc(d)=((d-1)%120)+1 → mulai Harbolnas (s=90) tercatat saat rollover
  // masuk hari 90 dan selesainya (e=92) saat rollover masuk hari 92;
  // mulai dari hari 89, 72 jam melintasi KEDUA berita + pengali Retail.
  s.day = 89;
};
const okB = parityPass('E1b paritas jalur-tambahan (promo/autobuy/surplus/fx/riset/franchise/Harbolnas)', prepB, 72);

/* ---------- E2. jangkar semantik (mandiri dari paritas) ---------- */

check('E2a konstanta legacy: RECIPE ag/ng, SEASONS 5 musim, cyc Harbolnas 90..92',
  E.RECIPE.ag.d === .12 && E.RECIPE.ag.b === .035 && E.RECIPE.ag.price === 0
  && E.RECIPE.ng.d === .05 && E.RECIPE.ng.b === .01 && E.RECIPE.ng.price === 4500
  && E.SEASONS.length === 5 && E.cyc(90) === 90 && E.seasonAt(90) && E.seasonAt(90).n === 'Harbolnas'
  && E.seasonAt(91) && E.seasonAt(91).n === 'Harbolnas' && !E.seasonAt(93));

check('E2b jam 0 semua bisnis tutup: simHour jam 0 tanpa penjualan; kopi buka jam 7 → pelanggan terlayani',
  (() => {
    const s = clone();
    for (let i = 0; i < 10; i++) E.simHour(s);   // jam 0..9 (kopi buka 07:00)
    const kopi = s.biz.find(b => b.id === 'x2');
    const t = s.today.biz.x2;
    return s.hour === 10 && t.cust > 0 && kopi.rep > 0 && s.today.cat['Penjualan'] > 0;
  })());

check('E2c kas ≡ buku harian tiap jam (invarian tests/balance.test.js), 48 jam tanpa selisih, stok tak negatif',
  (() => {
    const s = clone(); let mismatch = 0, neg = 0;
    for (let h = 0; h < 48; h++) {
      const dd = s.day, c0 = s.cash, i0 = s.today.inc, e0 = s.today.exp, k0 = s.today.capex;
      E.simHour(s);
      const D = s.day === dd ? s.today : s.hist[s.hist.length - 1];
      const dc = s.cash - c0, acc = (D.inc - i0) - (D.exp - e0) - (D.capex - k0);
      if (Math.abs(dc - acc) > 1) mismatch++;
      if (s.inv.daging < -1e-6 || s.inv.bumbu < -1e-6 || s.inv.ag < -1e-6
        || s.biz.some(b => b.stock < -1e-6)) neg++;
    }
    return mismatch === 0 && neg === 0;
  })());

check('E2d tutup buku 24 jam: hari 62→63, hist memuat hari 62 dengan beban Gaji+Sewa, today baru kosong, rp +60+15×bisnis',
  (() => {
    const s = clone();
    for (let i = 0; i < 24; i++) E.simHour(s);
    const Y = s.hist[s.hist.length - 1];
    return s.day === 63 && s.hour === 0 && Y.day === 62
      && Y.ecat['Gaji'] > 0 && Y.ecat['Sewa & Operasional'] > 0 && Y.inc > 0
      && s.today.inc === 0 && s.today.day === 0
      && s.rp === fixture.rp + 60 + 15 * fixture.biz.length;
  })());

check('E2e energi +2/jam (dibatasi 120) & promosi mundur per jam (3 jam → 0)',
  (() => {
    const s = clone(); s.energy = 100; s.biz[0].promo = 3;
    E.simHour(s);
    const e1 = s.energy, p1 = s.biz[0].promo;
    E.simHour(s); E.simHour(s);
    return e1 === 102 && p1 === 2 && s.biz[0].promo === 0 && s.energy === 106;
  })());

check('E2f riset berjalan per jam: left 2 → selesai jam ke-2, res.eff naik + berita',  (() => {
    const s = clone(); s.active = { id: 'eff', left: 2, tot: 12 };
    E.simHour(s); E.simHour(s);
    return s.active === null && s.res.eff === fixture.res.eff + 1
      && s.news[0].t === 'Riset Efisiensi Produksi naik ke Lv ' + s.res.eff + '.';
  })());

check('E2g buyBumbu: manual ditolak tanpa mutasi saat kas kurang; auto selalu jalan (legacy tanpa cek dana)',
  (() => {
    const s = clone(); s.cash = 0;
    const before = JSON.stringify(s);
    const r1 = E.buyBumbu(s, 50, false);
    const noMut = JSON.stringify(s) === before;
    const b0 = s.inv.bumbu, exp0 = s.today.exp;
    const r2 = E.buyBumbu(s, 50, true);
    return r1 === false && noMut && r2 === true && s.inv.bumbu === b0 + 50
      && s.today.exp === exp0 + 50 * E.bumbuPrice(s) && s.cash === -50 * E.bumbuPrice(s);
  })());

check('E2h determinisme: dua run 48 jam dari fixture identik (RNG seeded S.seed)',
  (() => {
    const a = clone(), b = clone();
    for (let i = 0; i < 48; i++) { E.simHour(a); E.simHour(b); }
    return JSON.stringify(canonSnap(a)) === JSON.stringify(canonSnap(b));
  })());

// 72 jam = 3 rollover dari hari 89: masuk hari 90 → 'mulai Harbolnas' (cyc 90),
// masuk hari 92 → 'berakhir' (cyc 92) — berita musiman dua arah.
check('E2i pass B melintasi mulai+selesai Harbolnas (berita musiman dua arah)',
  (() => {
    const s = clone(); prepB(s);
    const texts = [];
    for (let i = 0; i < 72; i++) { E.simHour(s); texts.push(s.news.map(n => n.t).join('|')); }
    const joined = texts.join('||');
    return joined.includes('Event musiman dimulai: Harbolnas') && joined.includes('Event Harbolnas telah berakhir');
  })());

// E2j — jurnal pengiriman (fase 5.3 langkah 2) = OBSERVASI MURNI: state
// 24 jam dengan jurnal identik byte-per-byte dengan tanpa jurnal, dan
// entri jurnal benar (logistik jam 07 jendela armada, produksi 'ag' →
// gudang, panen ternak → gudang). Armada dinyalakan dulu (fixture asli
// semuanya rusak) supaya jalur logistik tersentuh.
check('E2j jurnal Shipment observasi murni: 24 jam dengan vs tanpa jurnal identik; entri logistik/produksi/ternak benar',
  (() => {
    const prep = (s) => { s.fleet.forEach(v => { v.cond = 100; }); };
    const a = clone(); prep(a);
    const b = clone(); prep(b);
    const ships = [];
    for (let i = 0; i < 24; i++) { E.simHour(a); E.simHour(b, ships); }
    const same = JSON.stringify(canonSnap(a)) === JSON.stringify(canonSnap(b));
    const log = ships.filter(x => x.kind === 'logistik');
    const sumLog = log.reduce((s, x) => s + x.amt, 0);   // Σ porsi logistik
    const hist62 = b.hist.find(d => d.day === 62);
    return same
      && log.length >= 2 && log.every(x => x.to === 'x1' && x.h >= 7 && x.h <= 20)
      && Math.abs(hist62.moved - sumLog * .15) < 1e-6
      && ships.some(x => x.kind === 'ternak' && x.to === 'x23' && x.amt > 0)
      && ships.some(x => x.kind === 'produksi' && x.to === 'x23' && x.amt > 0)
      && ships.every(x => ['logistik', 'produksi', 'ternak'].includes(x.kind));
  })());

/* ---------- E3. penjaga arsitektur ---------- */

const bundle = fs.readFileSync(path.join(__dirname, '..', 'build', 'ts-bundle.js'), 'utf8');
check('E3 modul ekonomi tidak bocor ke ts-bundle legacy',
  !/simHour|endDay|logistics|randomEvent|finishRes|genCands|demandHour|prodRate|buyBumbu|mkStaff|SEASONS|RECIPE/.test(bundle));

console.log(failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
process.exit(failed || !okA || !okB ? 1 : 0);
