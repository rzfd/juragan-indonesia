// Fase 8 — harness PROFILING NYATA (npm run profile): menjalankan dunia v3
// (dist-v3) di chromium headless lewat Playwright pada seluruh breakpoint
// spec §Performance and QA (desktop 1920×1080/1440×900/1366×768/1280×720 ·
// mobile 390×844/360×800/430×932 · tablet 768×1024/1024×768) lalu MENGUKUR:
// - fps dinding (jumlah rAF nyata / detik, jendela 4 dtk),
// - fps ticker Pixi + distribusi frame-time 64 frame terakhir
//   (avg/p50/p95/maks — dari hook __W3.perf(), monitor fase 8),
// - jumlah aktor hidup (kendaraan/pejalan per kelas), sprite scene,
//   entitas, node DOM, ukuran kanvas CSS vs backing px, resolusi renderer,
//   heap JS (bila tersedia), error konsol, overflow horizontal shell.
// Plus dua pembanding: puncak (kecepatan 4x — ekonomi+logistik hidup) di
// 1280×720 & 390×844, dan A/B resolution scaling (1 vs 2) di 1280×720.
// Angka headless = BASELINE REGRESI, bukan klaim fps perangkat nyata
// (KNOWN-ISSUES #28: headless rAF ±10 fps, raster perangkat lunak) —
// laporan lengkap + interpretasi jujur di docs/PERFORMANCE-REPORT.md.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist-v3');
if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('dist-v3 belum dibangun — jalankan npm run build:vite dulu.');
  process.exit(1);
}
const FIXTURE = fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'save-v3.json'), 'utf8');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };

/* breakpoint spec §Performance and QA */
const RESOS = [
  ['desktop-1920x1080', 1920, 1080], ['desktop-1440x900', 1440, 900],
  ['desktop-1366x768', 1366, 768], ['desktop-1280x720', 1280, 720],
  ['mobile-390x844', 390, 844], ['mobile-360x800', 360, 800], ['mobile-430x932', 430, 932],
  ['tablet-768x1024', 768, 1024], ['tablet-1024x768', 1024, 768],
];
const PEAK_RESOS = [['desktop-1280x720', 1280, 720], ['mobile-390x844', 390, 844]];

const server = http.createServer((req, res) => {
  const p = path.join(DIST, decodeURIComponent(req.url.split('?')[0]).replace(/^\//, '') || 'index.html');
  const f = fs.existsSync(p) && fs.statSync(p).isFile() ? p : path.join(DIST, 'index.html');
  res.setHeader('content-type', MIME[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = 'http://127.0.0.1:' + server.address().port + '/';

const pct = (arr, p) => {
  const a = [...arr].sort((x, y) => x - y);
  return a[Math.min(a.length - 1, Math.floor(a.length * p))];
};
const r1 = x => Math.round(x * 10) / 10;

/** Seed localStorage SEBELUM dokumen: prefs tamu (tanpa gerbang) + save
 *  fixture lastTs segar (tanpa tawaran offline) — dunia boot dari progres
 *  nyata Hari 62 seperti suite browser. */
function seedInit(fixtureJson) {
  return `
    localStorage.setItem('juragan-indonesia-v3:prefs', JSON.stringify({ guest: true }));
    const s = JSON.parse(${JSON.stringify(fixtureJson)});
    s.lastTs = Date.now();
    localStorage.setItem('juragan-indonesia-v3', JSON.stringify(s));
  `;
}

const browser = await chromium.launch();
const errors = [];

/** Buka halaman baru pada resolusi + tunggu dunia hidup, lalu ukur. */
async function measure(label, w, h, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(label + ': ' + String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(label + ': ' + m.text()); });
  await page.addInitScript(seedInit(FIXTURE));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => {
    const c = document.querySelector('#stage canvas');
    return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test((document.getElementById('fps') || {}).textContent || ''));
  }, null, { timeout: 20000 });
  // jam siang representatif (trafficFactor 1, toko buka — malam fixture
  // jam 0 memang sepi: trafficFactor 0.35) — dokumentasi jujur di laporan.
  await page.evaluate(() => window.__W3.debug.setHour(12));
  if (opts.speed === 4) await page.click('[data-speed="4"]');
  await page.waitForTimeout(opts.warm ?? 2500);
  if (opts.resolution) {
    await page.evaluate(r => window.__W3.debug.setResolution(r), opts.resolution);
    await page.waitForTimeout(opts.warm ?? 2500);
  }
  const wall = await page.evaluate(() => new Promise(res => {
    let n = 0; const t0 = performance.now();
    const tick = () => {
      n++;
      if (performance.now() - t0 < 4000) requestAnimationFrame(tick);
      else res({ n, ms: performance.now() - t0 });
    };
    requestAnimationFrame(tick);
  }));
  const data = await page.evaluate(() => {
    const pf = window.__W3.perf();
    const actors = window.__W3.actors();
    const c = document.querySelector('#stage canvas');
    const walk = nd => { let n = 1; for (const ch of (nd.children || [])) n += walk(ch); return n; };
    return {
      perf: {
        level: pf.level, applied: pf.applied, factor: pf.factor, webdriver: pf.webdriver,
        avgMs: pf.avgMs, fpsTicker: pf.fpsTicker, resolution: pf.resolution,
        samples: pf.samples,
      },
      veh: actors.filter(a => ['motor', 'kurir', 'angkot', 'truck'].includes(a.key)).length,
      ped: actors.filter(a => ['staf', 'bos', 'payung'].includes(a.key)).length,
      sprites: window.__W3.scene.sprites.length,
      entities: window.__W3.scene.entities.length,
      decor: window.__W3.scene.sprites.length - window.__W3.scene.entities.length,
      pixiObjects: walk(window.__W3.viewport),
      dom: document.getElementsByTagName('*').length,
      canvasCss: c ? [c.clientWidth, c.clientHeight] : null,
      canvasBmp: c ? [c.width, c.height] : null,
      heapMb: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576 * 10) / 10 : null,
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      clock: window.__W3.clock(),
      wx: (document.getElementById('hudwx') || {}).textContent || '',
    };
  });
  const s = data.perf.samples;
  const row = {
    label, w, h, mode: opts.speed === 4 ? 'puncak-4x' : opts.resolution ? 'res-' + opts.resolution : 'idle-1x',
    wallFps: r1(wall.n / (wall.ms / 1000)),
    fpsTicker: data.perf.fpsTicker,
    avgMs: data.perf.avgMs, p50Ms: r1(pct(s, 0.5)), p95Ms: r1(pct(s, 0.95)), maxMs: r1(Math.max(...s)),
    frameClamp250: s.filter(x => x >= 250).length,
    veh: data.veh, ped: data.ped, sprites: data.sprites, entities: data.entities,
    decor: data.decor, pixiObjects: data.pixiObjects,
    dom: data.dom, canvasCss: data.canvasCss, canvasBmp: data.canvasBmp,
    resolution: data.perf.resolution, heapMb: data.heapMb,
    level: data.perf.level, applied: data.perf.applied, factor: data.perf.factor,
    webdriver: data.perf.webdriver,
    overflowX: data.overflowX, clock: data.clock, wx: data.wx,
  };
  await ctx.close();
  return row;
}

const rows = [];
for (const [label, w, h] of RESOS) {
  rows.push(await measure(label, w, h));
  console.error('terukur', label);
}
for (const [label, w, h] of PEAK_RESOS) {
  rows.push(await measure(label + ' ·puncak', w, h, { speed: 4, warm: 6000 }));
  console.error('terukur', label, 'puncak 4x');
}
rows.push(await measure('desktop-1280x720 ·res2', 1280, 720, { resolution: 2, warm: 3000 }));
console.error('terukur 1280x720 resolution 2');

await browser.close();
server.close();

/* ---------- laporan ---------- */
fs.mkdirSync(path.join(ROOT, 'build'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'build', 'perf-report.json'), JSON.stringify({ at: new Date().toISOString(), rows, errors }, null, 2));

const fmt = n => (n === null || n === undefined) ? '—' : String(n);
console.log('\n## Tabel pengukuran (chromium headless, dunia Hari 62 jam siang, aktor+ekonomi hidup)\n');
console.log('| breakpoint | mode | fps dinding | fps ticker | avg ms | p50 | p95 | maks | kendaraan | pejalan | objek Pixi | sprite model | DOM | kanvas CSS | backing px | res | heap MB |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of rows) {
  console.log(`| ${r.label} | ${r.mode} | ${r.wallFps} | ${r.fpsTicker} | ${r.avgMs} | ${r.p50Ms} | ${r.p95Ms} | ${r.maxMs} | ${r.veh} | ${r.ped} | ${r.pixiObjects} | ${r.sprites} (${r.entities} entitas + ${r.decor} dekor) | ${r.dom} | ${r.canvasCss ? r.canvasCss.join('×') : '—'} | ${r.canvasBmp ? r.canvasBmp.join('×') : '—'} | ${r.resolution} | ${fmt(r.heapMb)} |`);
}
console.log(`\n- level monitor (ukur-saja di bawah webdriver, applied=${rows[0].applied}, faktor=${rows[0].factor}): ${rows.map(r => r.label.split(' ·')[0] + '=' + r.level).filter((v, i, a) => a.indexOf(v) === i).join(' · ')}`);
console.log(`- overflow horizontal shell: ${rows.filter(r => r.overflowX).map(r => r.label).join(', ') || 'TIDAK ADA (semua breakpoint)'}`);
console.log(`- error konsol/halaman: ${errors.length ? errors.join(' ; ') : 'NOL'}`);
console.log(`\nJSON lengkap: build/perf-report.json (${rows.length} baris). Ingat KNOWN-ISSUES #28: headless rAF ±10 fps — angka ini baseline regresi, bukan klaim perangkat nyata.`);
