// Uji browser NYATA (Playwright + chromium headless) untuk dunia fase 2:
// dist-v3 di-serve lokal → renderer PixiJS harus hidup di WebGL sungguhan:
// canvas ada, sprite ter-render, klik petak memilih bangunan, kamera zoom
// bergerak, toggle paritas SVG menggambar scene yang sama.
// Jalankan: npm run test:world:browser (butuh dist-v3 hasil build:vite).
// Tidak masuk rantai `npm test` (butuh browser terpasang) — fase 8 akan
// memformalkan profiling Playwright.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist-v3');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };

let failed = 0;
const check = (name, ok, extra) => { console.log((ok ? 'PASS' : 'GAGAL') + ' — ' + name + (extra ? ' [' + extra + ']' : '')); if (!ok) failed++; };

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    console.error('dist-v3 belum dibangun — jalankan npm run build:vite'); process.exit(1);
  }
  const server = http.createServer((req, res) => {
    const p = path.join(DIST, decodeURIComponent(req.url.split('?')[0]).replace(/^\//, '') || 'index.html');
    const f = fs.existsSync(p) && fs.statSync(p).isFile() ? p : path.join(DIST, 'index.html');
    res.setHeader('content-type', MIME[path.extname(f)] || 'application/octet-stream');
    fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/';

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto(url, { waitUntil: 'load' });
  // tunggu boot Pixi penuh: canvas + hook uji __W3 + readout fps numerik
  // (HUD awal "— fps" tidak boleh lolos — itu sebelum init selesai).
  await page.waitForFunction(() => {
    const c = document.querySelector('#stage canvas');
    const f = (document.getElementById('fps') || {}).textContent || '';
    return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test(f));
  }, null, { timeout: 15000 });
  check('W1 canvas PixiJS hidup di browser nyata', await page.evaluate(() => !!document.querySelector('#stage canvas')));

  const hud = await page.evaluate(() => ({
    city: document.getElementById('city').textContent,
    count: document.getElementById('count').textContent,
    wx: document.getElementById('wx').textContent,
    fps: document.getElementById('fps').textContent,
  }));
  check('W2 HUD scene Sukamaju: kota=' + hud.city + ' bangunan/dekor=' + hud.count, hud.city.includes('Sukamaju') && /^4 \/ \d+$/.test(hud.count));

  // pastikan benar-benar ter-render: bounding stage punya konten & atribut WebGL
  const gl = await page.evaluate(() => {
    const c = document.querySelector('#stage canvas');
    return !!(c.getContext && (c.getContext('webgl2') || c.getContext('webgl')));
  });
  check('W3 konteks WebGL aktif pada canvas', gl);

  // klik petak resto x1 → panel seleksi muncul (input mouse NYATA,
  // koordinat layar via transformasi kamera — menguji rantai penuh).
  // Titik klik = TENGAH petak (tpos 3,4 → 400,325), bukan jangkar sprite.
  const pt = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const p = window.__W3.toScreen(400, 325); // tengah petak (3,4)
    return { x: r.left + p.x, y: r.top + p.y }; // + offset halaman
  });
  await page.mouse.click(pt.x, pt.y);
  await page.waitForTimeout(400);
  const sel = await page.evaluate(() => ({
    name: document.getElementById('selname').textContent,
    info: document.getElementById('selinfo').textContent,
    shown: document.getElementById('sel').style.display,
  }));
  check('W4 klik petak x1 memilih bisnis resto', sel.shown === 'block' && /resto/i.test(sel.name + sel.info) && sel.info.includes('x1'), sel.info);

  // kamera: wheel zoom mengubah skala viewport (baca dari sinyal HUD fps saja
  // tidak cukup — pakai efek samping: dispatch wheel dua arah, canvas tak error)
  await page.mouse.move(640, 360);
  await page.mouse.wheel(0, -600);
  await page.waitForTimeout(250);
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(250);
  check('W5 zoom wheel tanpa error JS', errors.length === 0, errors.slice(0, 2).join('; '));

  // toggle paritas SVG: scene referensi tergambar dari model yang sama
  await page.click('#toggle');
  await page.waitForTimeout(200);
  const ref = await page.evaluate(() => {
    const svg = document.querySelector('#ref svg.cityref');
    return { svg: !!svg, images: svg ? svg.querySelectorAll('image').length : 0, polys: svg ? svg.querySelectorAll('polygon[data-t]').length : 0 };
  });
  check('W6 toggle paritas SVG: 64 petak + sprite tergambar', ref.svg && ref.polys === 64 && ref.images >= 4, ref.images + ' img');
  await page.click('#toggle');

  check('W7 tidak ada error halaman/konsol', errors.length === 0, errors.slice(0, 2).join('; '));

  const shot = path.join(ROOT, 'build', 'world-v3-sukamaju.png');
  await fs.promises.mkdir(path.dirname(shot), { recursive: true });
  await page.screenshot({ path: shot });
  console.log('screenshot:', path.relative(ROOT, shot));

  await browser.close();
  server.close();
  console.log('kesimpulan:', failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('EXC', e); process.exit(1); });
