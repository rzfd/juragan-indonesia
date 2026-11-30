// Uji modul murni src/ts/tutorial.ts (fase 7 subsistem 1 — tutorial
// kontekstual skippable-replayable). Disiplin yang sama dengan modul
// murni fase 5/6: salinan EKSAK dibuktikan terhadap SUMBER legacy asli,
// bukan diklaim:
// - K1: 6 langkah pertama TUT byte-identik dengan literal `const TUT=[…]`
//   v2.js baris 30 (dibaca & di-eval dari file sumber legacy itu sendiri);
//   3 langkah perluasan spec (camera/upe/auto) jujur diperpanjang di EKOR.
// - K2–K5: semantik tut(ev) v2.js 31 — guard berurutan (tanpa tut / diskip /
//   selesai / event tidak cocok dengan langkah AKTIF → no-op total dibuktikan
//   banding JSON penuh), kemajuan step+gems eksak, berita penutup teks legacy.
// - K6/K7: tutskip game.js 717 & tutreset game.js 718 (banding JSON penuh).
// - K8: model kartu tutCard v2.js 32 (label/judul/petunjuk/pct; null rules).
// - E1/E2: penjaga arsitektur — modul tidak bocor ke ts-bundle legacy.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');

let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };

/* ---------- bundel in-memory (pola tests/migrate.test.js) ---------- */
const b = esbuild.buildSync({
  entryPoints: [path.join(__dirname, '..', 'src', 'ts', 'tutorial.ts')],
  bundle: true, format: 'iife', globalName: 'JTUT', target: 'es2020', write: false, charset: 'utf8', logLevel: 'silent',
});
if (b.errors.length) { console.error(b.errors); process.exit(1); }
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(b.outputFiles[0].text, ctx, { filename: 'tutorial.ts' });
const M = ctx.JTUT;

const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'save-v3.json'), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(fixture));
/** Jalur JSON yang berubah (bukti no-op / atomik). */
function diffPaths(a, bObj, prefix = '') {
  const out = [];
  const seen = new Set([...Object.keys(a || {}), ...Object.keys(bObj || {})]);
  for (const k of seen) {
    const ka = (a || {})[k], kb = (bObj || {})[k];
    if (typeof ka === 'object' && ka !== null && typeof kb === 'object' && kb !== null) out.push(...diffPaths(ka, kb, prefix + k + '.'));
    else if (JSON.stringify(ka) !== JSON.stringify(kb)) out.push(prefix + k);
  }
  return out.sort();
}

/* ---------- K1. paritas teks TUT dengan sumber legacy asli ---------- */
{
  const v2 = fs.readFileSync(path.join(__dirname, '..', 'src', 'v2.js'), 'utf8');
  const m = v2.match(/const TUT=(\[\[.*?\]\]);/);
  check('K1a literal `const TUT=[…]` ditemukan di src/v2.js (sumber legacy asli)', !!m);
  const legacyTut = vm.runInNewContext('(' + m[1] + ')', {});
  const legacyFields = legacyTut.map(s => ({ ev: s[0], title: s[1], hint: s[2] }));
  const ours = M.TUT.slice(0, 6).map(s => ({ ev: s.ev, title: s.title, hint: s.hint }));
  check('K1b 6 langkah pertama BYTE-IDENTIK dengan TUT legacy (v2.js 30): '
    + legacyFields.map(f => f.ev).join(','),
    JSON.stringify(ours) === JSON.stringify(legacyFields),
    JSON.stringify(ours[4] && ours[4].hint) === JSON.stringify(legacyFields[4].hint) ? 'termasuk em-dash afk' : 'selisih teks');
  check('K1c 3 langkah perluasan spec di EKOR (camera/upe/auto) — urutan langkah lengkap 9',
    M.TUT.length === 9
    && M.TUT.slice(6).map(s => s.ev).join(',') === 'camera,upe,auto'
    && M.TUT.map(s => s.ev).join(',') === 'build,stock,worker,price,afk,expand,camera,upe,auto'
    && M.TUT.slice(6).every(s => s.title.length > 3 && s.hint.length > 10));
}

/* ---------- K2. guard tut() — no-op total (v2.js 31 baris demi baris) ---------- */
{
  const cases = [
    ['tanpa state.tut', s => { delete s.tut; }, 'build'],
    ['skip=true', s => { s.tut = { step: 0, skip: true }; }, 'build'],
    ['step selesai (>= total)', s => { s.tut = { step: 9 }; }, 'build'],
    ['event tidak cocok dengan langkah aktif (step 0, ev stock)', s => { s.tut = { step: 0 }; }, 'stock'],
    ['langkah terlewat: step 1 + ev build (urutan berurutan)', s => { s.tut = { step: 1 }; }, 'build'],
  ];
  let allOk = true, extra = '';
  for (const [name, prep, ev] of cases) {
    const s = clone(); prep(s);
    const before = JSON.parse(JSON.stringify(s));
    const r = M.tutEvent(s, ev);
    const after = JSON.parse(JSON.stringify(s));
    const ok = r === null && diffPaths(before, after).length === 0;
    if (!ok) { allOk = false; extra = name; break; }
  }
  check('K2 guard no-op total (null + JSON identik): tanpa tut · diskip · selesai · event salah · urutan berurutan', allOk, extra);
}

/* ---------- K3. kemajuan eksak +20 permata, hanya field itu ---------- */
{
  const s = clone(); s.tut = { step: 0 };
  const before = JSON.parse(JSON.stringify(s));
  const r = M.tutEvent(s, 'build');
  const paths = diffPaths(before, s);
  check('K3 tut(build) langkah 0: step 0→1 · gems +' + (s.gems - before.gems) + ' · hanya tut.step+gems berubah · belum lengkap · tanpa berita',
    r !== null && r.step === 1 && r.total === 9 && r.complete === false
    && s.tut.step === 1 && s.gems - before.gems === 20
    && JSON.stringify(paths) === JSON.stringify(['gems', 'tut.step'])
    && s.news.length === before.news.length);
}

/* ---------- K4. berita penutup (teks legacy) + cap 40 ---------- */
{
  const s = clone(); s.tut = { step: 8 };
  const before = JSON.parse(JSON.stringify(s));
  const r = M.tutEvent(s, 'auto');
  const head = s.news[0];
  const beforeNoNews = { ...before, news: null };
  const afterNoNews = { ...JSON.parse(JSON.stringify(s)), news: null };
  check('K4a langkah TERAKHIR (auto): selesai · berita penutup TEKS LEGACY di kepala (news() game.js 240 tanpa toast)',
    r !== null && r.complete === true && r.step === 9
    && s.news.length === before.news.length + 1
    && head && head.d === s.day && head.h === s.hour
    && head.t === 'Tutorial selesai. Selamat berbisnis, Juragan!' && head.k === 'good'
    && diffPaths(beforeNoNews, afterNoNews).join(',') === 'gems,tut.step');
  const r2 = M.tutEvent(s, 'build');
  check('K4b selesai → semua event berikutnya no-op', r2 === null && s.tut.step === 9);
}
{
  // K4c — cap berita 40 (unshift lalu pop, game.js 240).
  const s = clone(); s.tut = { step: 8 };
  s.news = Array.from({ length: 40 }, (_, i) => ({ d: 1, h: i, t: 'berita ' + i, k: 'good' }));
  M.tutEvent(s, 'auto');
  check('K4c berita penuh 40 → penutup masuk di kepala, panjang tetap 40 (pop ekor legacy)',
    s.news.length === 40 && s.news[0].t === 'Tutorial selesai. Selamat berbisnis, Juragan!');
}

/* ---------- K5. langkah perluasan: pemicu v3 di indeks 6..8 ---------- */
{
  const s = clone(); s.tut = { step: 6 };
  const rCam = M.tutEvent(s, 'camera');
  const rWrong = M.tutEvent(s, 'build');
  const rUpe = M.tutEvent(s, 'upe');
  const rAuto = M.tutEvent(s, 'auto');
  check('K5 perluasan berurutan: camera 6→7 · event lain no-op · upe 7→8 · auto 8→9 selesai',
    rCam.step === 7 && rWrong === null && rUpe.step === 8 && rAuto.complete === true && s.tut.step === 9
    && s.gems === fixture.gems + 60);
}

/* ---------- K6/K7. tutskip (game.js 717) & tutreset (game.js 718) ---------- */
{
  const s = clone(); s.tut = { step: 3 };
  const before = JSON.parse(JSON.stringify(s));
  M.tutSkip(s);
  check('K6 tutskip: hanya menambah tut.skip (kemajuan TIDAK direset) · tanpa tut → no-op aman',
    s.tut.skip === true && s.tut.step === 3 && diffPaths(before, s).join(',') === 'tut.skip');
  M.tutSkip(clone());       // tanpa state.tut: guard jujur, tidak melempar
  const s2 = clone(); s2.tut = { step: 5, skip: true };
  const before2 = JSON.parse(JSON.stringify(s2));
  M.tutReset(s2);
  check('K7 tutreset: S.tut DIGANTI {step:0} (skip ikut hilang — replayable) · hanya field tut',
    s2.tut.step === 0 && s2.tut.skip === undefined
    && diffPaths(before2, s2).join(',') === 'tut.skip,tut.step');
}

/* ---------- K8. model kartu tutCard (v2.js 32) ---------- */
{
  const fx = clone();      // fixture asli: tut {step:1}
  const v1 = M.tutCard(fx);
  check('K8a kartu fixture (step 1): label "Tutorial (2/9)" · judul + petunjuk langkah stock legacy · pct 1/9×100',
    v1 !== null && v1.label === 'Tutorial (2/9)'
    && v1.title === 'Atur stok restoran'
    && v1.hint === 'Buka Kelola Stok di Detail Bisnis restoran, ubah target atau beli porsi.'
    && Math.abs(v1.pct - (1 / 9) * 100) < 1e-9);
  const fx0 = clone(); fx0.tut = { step: 0 };
  const v0 = M.tutCard(fx0);
  const skip = clone(); skip.tut = { step: 0, skip: true };
  const done = clone(); done.tut = { step: 9 };
  check('K8b kartu null: diskip · selesai · tanpa tut · step 0 → "Tutorial (1/9)" pct 0',
    M.tutCard(skip) === null && M.tutCard(done) === null
    && M.tutCard((() => { const s = clone(); delete s.tut; return s; })()) === null
    && v0.label === 'Tutorial (1/9)' && v0.pct === 0);
}

/* ---------- E. penjaga arsitektur (pola tests/migrate.test.js) ---------- */
{
  const bundle = fs.readFileSync(path.join(__dirname, '..', 'build', 'ts-bundle.js'), 'utf8');
  check('E1 modul tutorial tidak bocor ke ts-bundle legacy (entry build_ts.mjs = src/ts/index.ts)',
    bundle.indexOf('tutEvent') < 0 && bundle.indexOf('Ulangi tutorial') < 0
    && bundle.indexOf('Selamat berbisnis, Juragan') < 0);
  const idx = fs.readFileSync(path.join(__dirname, '..', 'src', 'ts', 'index.ts'), 'utf8');
  check('E2 entry ts-bundle tidak mengimpor modul tutorial', idx.indexOf('tutorial') < 0);
}

console.log('kesimpulan:', failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
process.exit(failed ? 1 : 0);
