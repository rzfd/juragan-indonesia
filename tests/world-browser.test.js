// Uji browser NYATA (Playwright + chromium headless) untuk dunia fase 2+3:
// dist-v3 di-serve lokal → renderer PixiJS harus hidup di WebGL sungguhan:
// canvas ada, sprite ter-render, klik petak memilih bangunan, kamera zoom
// bergerak, toggle paritas SVG menggambar scene yang sama. Fase 3: aktor
// bergerak real-time (satu jam delta-time), spawn/despawn, hujan ANIMASI
// (menggantikan placeholder statis), pelanggan antre-masuk & kurir bongkar
// muat terlihat + tercatat (ops non-dekoratif).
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

  /* ---------- fase 3 — dunia hidup ---------- */

  // W8 aktor bergerak real-time: snapshot model dua kali 600 ms — posisi
  // berubah sesuai jam animasi delta-time (bukan dekorasi).
  const snap = () => page.evaluate(() => window.__W3.actors()
    .map(a => ({ id: a.id, x: a.x, y: a.y, key: a.key })));
  const s1 = await snap();
  await page.waitForTimeout(600);
  const s2 = await snap();
  const moved = s1.filter(a => {
    const b = s2.find(v => v.id === a.id);
    return b && (Math.abs(b.x - a.x) > 2 || Math.abs(b.y - a.y) > 2);
  }).length;
  check('W8 aktor bergerak real-time (' + moved + ' bergerak dari ' + s1.length + ' aktor)',
    s1.length >= 4 && moved >= 2);

  // W9 spawn/despawn: majukan model 45 dtk — ada aktor yang pulang ke portal
  // (hilang) dan aktor baru keluar dari portal.
  const ids1 = (await page.evaluate(() => window.__W3.actors().map(a => a.id)));
  await page.evaluate(() => window.__W3.debug.advance(45));
  await page.waitForTimeout(300); // satu blok render 500 ms
  const ids2 = await page.evaluate(() => window.__W3.actors().map(a => a.id));
  const gone = ids1.filter(id => !ids2.includes(id)).length;
  const added = ids2.filter(id => !ids1.includes(id)).length;
  check('W9 spawn/despawn portal (' + gone + ' hilang, ' + added + ' baru setelah 45 dtk model)',
    gone >= 1 && added >= 1);

  // W10 hujan ANIMASI: jam 12 hari 62 = dalam window hujan asli (rumus
  // weatherOf/raining, bukan paksa-paksa) → overlay hujan hidup & offset
  // pola bergerak (menggantikan placeholder statis fase 2).
  await page.evaluate(() => window.__W3.debug.setHour(12));
  await page.waitForTimeout(400);
  const rain1 = await page.evaluate(() => ({
    raining: window.__W3.debug.raining(),
    off: window.__W3.debug.rainOffset(),
  }));
  await page.waitForTimeout(350);
  const rain2 = await page.evaluate(() => window.__W3.debug.rainOffset());
  check('W10 hujan animasi (raining=' + rain1.raining + ', offset ' +
    rain1.off.toFixed(1) + '→' + rain2.toFixed(1) + ')',
    rain1.raining === true && rain1.off !== rain2 && Math.abs(rain2 - rain1.off) > 0.5);

  // W11 operasi bisnis non-dekoratif: 2 menit model di jam 12 (permintaan
  // aktif) → pelanggan dilayani & kiriman kurir TERCATAT di semua target.
  await page.evaluate(() => window.__W3.debug.advance(120));
  await page.waitForTimeout(300);
  const ops = await page.evaluate(() => window.__W3.ops('x1'));
  const ops2 = await page.evaluate(() => window.__W3.ops('x23'));
  check('W11 pelanggan & kurir nyata (resto x1: served ' + ops.served + ', antre ' + ops.queue +
    ' · gudang x23: kiriman ' + ops2.delivered + ')',
    (ops.served >= 1 || ops.queue >= 1) && ops2.delivered >= 1);

  // W12 panel seleksi menampilkan operasi hidup (klik resto x1).
  const pt2 = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const p = window.__W3.toScreen(400, 325); // tengah petak (3,4)
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.click(pt2.x, pt2.y);
  await page.waitForTimeout(650); // blok HUD 500 ms memuat baris ops
  const selops = await page.evaluate(() => document.getElementById('selops').textContent);
  check('W12 panel seleksi memuat operasi ("' + selops + '")', /Pelanggan/.test(selops));

  // W13 screenshot dunia hidup + tetap tanpa error sepanjang fase 3.
  const shot2 = path.join(ROOT, 'build', 'world-v3-living.png');
  await page.screenshot({ path: shot2 });
  const buf = await fs.promises.readFile(shot2);
  const iw = buf.readUInt32BE(16), ih = buf.readUInt32BE(20);
  console.log('screenshot:', path.relative(ROOT, shot2));
  check('W13 screenshot dunia hidup ' + iw + '×' + ih + ' (' + Math.round(buf.length / 1024) + ' KB), tanpa error',
    iw === 1280 && ih === 720 && buf.length > 50 * 1024 && errors.length === 0,
    errors.slice(0, 2).join('; '));

  await browser.close();
  server.close();
  console.log('kesimpulan:', failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('EXC', e); process.exit(1); });
