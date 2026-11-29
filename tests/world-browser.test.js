// Uji browser NYATA (Playwright + chromium headless) untuk dunia v3:
// fase 2 (renderer PixiJS, seleksi, zoom, paritas SVG), fase 3 (aktor
// hidup, spawn/despawn, hujan animasi, ops non-dekoratif), fase 4 (HUD
// resmi, rail kiri, bar bawah jeda/1x/2x/4x, minimap klik, panel
// kontekstual 8 tab, ringkasan harian, notifikasi).
// dist-v3 di-serve lokal → semua diuji di WebGL sungguhan.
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
  // tunggu boot penuh: canvas + hook uji __W3 + HUD terisi angka nyata
  // (fps numerik & kas terformat — bukan placeholder "—").
  await page.waitForFunction(() => {
    const c = document.querySelector('#stage canvas');
    const f = (document.getElementById('fps') || {}).textContent || '';
    const cash = (document.getElementById('hudcash') || {}).textContent || '';
    return !!(c && c.width > 0 && window.__W3 && /^\d+ fps$/.test(f) && /^Rp /.test(cash));
  }, null, { timeout: 15000 });
  check('W1 canvas PixiJS hidup di browser nyata', await page.evaluate(() => !!document.querySelector('#stage canvas')));

  const hud = await page.evaluate(() => ({
    city: document.getElementById('city').textContent,
    count: document.getElementById('count').textContent,
    clock: document.getElementById('hudclock').textContent,
    fps: document.getElementById('fps').textContent,
  }));
  check('W2 HUD scene Sukamaju: kota=' + hud.city + ' bangunan/dekor=' + hud.count + ' jam=' + hud.clock,
    hud.city.includes('Sukamaju') && /^4 \/ \d+$/.test(hud.count) && /^Hari 62 · \d\d:00$/.test(hud.clock));

  // pastikan benar-benar ter-render: konteks WebGL pada canvas
  const gl = await page.evaluate(() => {
    const c = document.querySelector('#stage canvas');
    return !!(c.getContext && (c.getContext('webgl2') || c.getContext('webgl')));
  });
  check('W3 konteks WebGL aktif pada canvas', gl);

  // klik petak resto x1 → panel kontekstual bangunan muncul (input mouse
  // NYATA, koordinat layar via transformasi kamera). Titik klik = TENGAH
  // petak (tpos 3,4 → 400,325), bukan jangkar sprite.
  const pt = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const p = window.__W3.toScreen(400, 325); // tengah petak (3,4)
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.click(pt.x, pt.y);
  await page.waitForTimeout(400);
  const sel = await page.evaluate(() => ({
    name: document.getElementById('selname').textContent,
    info: document.getElementById('selinfo').textContent,
    shown: !document.getElementById('ctx').hidden,
  }));
  check('W4 klik petak x1 memilih bisnis resto', sel.shown && /resto/i.test(sel.name + sel.info) && sel.info.includes('x1'), sel.info);

  // kamera: wheel zoom dua arah tanpa error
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

  /* ---------- fase 3 — dunia hidup ---------- */

  // W8 aktor bergerak real-time (jam animasi delta-time, bukan dekorasi).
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

  // W9 spawn/despawn portal (45 dtk model instan).
  const ids1 = (await page.evaluate(() => window.__W3.actors().map(a => a.id)));
  await page.evaluate(() => window.__W3.debug.advance(45));
  await page.waitForTimeout(300);
  const ids2 = (await page.evaluate(() => window.__W3.actors().map(a => a.id)));
  const gone = ids1.filter(id => !ids2.includes(id)).length;
  const added = ids2.filter(id => !ids1.includes(id)).length;
  check('W9 spawn/despawn portal (' + gone + ' hilang, ' + added + ' baru setelah 45 dtk model)',
    gone >= 1 && added >= 1);

  // W10 hujan ANIMASI: pin hari 62 + jam 12 (window hujan asli rumus
  // weatherOf/raining — hari dipin lewat hook karena jam dunia kini
  // berjalan sungguhan selama suite). Gerak diukur dari jarak AKUMULATIF
  // tak terbungkus (rainDist, monotonik) — fase modulo-24 (rainOffset)
  // bisa ter-alias dengan periode wrapnya pada jendela sampel tertentu,
  // itu artefak pengukuran bukan animasi.
  await page.evaluate(() => { window.__W3.debug.setDay(62); window.__W3.debug.setHour(12); });
  await page.waitForTimeout(400);
  const rain1 = await page.evaluate(() => ({
    raining: window.__W3.debug.raining(),
    dist: window.__W3.debug.rainDist(),
  }));
  await page.waitForTimeout(300);
  const rain2 = await page.evaluate(() => window.__W3.debug.rainDist());
  const dmoved = rain2 - rain1.dist;
  check('W10 hujan animasi (raining=' + rain1.raining + ', pola maju ' + dmoved.toFixed(1) + ' px dalam 300 ms)',
    rain1.raining === true && dmoved >= 15);

  // W11 operasi non-dekoratif: 2 menit model di jam 12 → pelanggan
  // dilayani & kiriman kurir TERCATAT di semua target.
  await page.evaluate(() => window.__W3.debug.advance(120));
  await page.waitForTimeout(300);
  const ops = await page.evaluate(() => window.__W3.ops('x1'));
  const ops2 = await page.evaluate(() => window.__W3.ops('x23'));
  check('W11 pelanggan & kurir nyata (resto x1: served ' + ops.served + ', antre ' + ops.queue +
    ' · gudang x23: kiriman ' + ops2.delivered + ')',
    (ops.served >= 1 || ops.queue >= 1) && ops2.delivered >= 1);

  // W12 panel bangunan tab Operasi menampilkan angka hidup.
  const pt2 = await page.evaluate(() => {
    const r = document.querySelector('#stage canvas').getBoundingClientRect();
    const p = window.__W3.toScreen(400, 325);
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.click(pt2.x, pt2.y);
  await page.waitForTimeout(150);
  await page.click('#ctx [data-tab="operasi"]');
  await page.waitForTimeout(650); // blok HUD 500 ms memuat baris ops
  const selops = await page.evaluate(() => (document.getElementById('selops') || {}).textContent);
  check('W12 tab Operasi memuat angka hidup ("' + selops + '")',
    /dilayani \d+ · antre \d+ · di dalam \d+/.test(selops || ''));

  // W13 screenshot dunia hidup + tanpa error sejauh ini.
  const shot = path.join(ROOT, 'build', 'world-v3-living.png');
  await fs.promises.mkdir(path.dirname(shot), { recursive: true });
  await page.screenshot({ path: shot });
  const buf = await fs.promises.readFile(shot);
  const iw = buf.readUInt32BE(16), ih = buf.readUInt32BE(20);
  console.log('screenshot:', path.relative(ROOT, shot));
  check('W13 screenshot dunia hidup ' + iw + '×' + ih + ' (' + Math.round(buf.length / 1024) + ' KB), tanpa error',
    iw === 1280 && ih === 720 && buf.length > 50 * 1024 && errors.length === 0,
    errors.slice(0, 2).join('; '));

  /* ---------- fase 4 — HUD/rail/minimap/panel ---------- */

  // W14 HUD resmi: nilai asli save fixture (nama/lvl/kas/energi/jam/cuaca/
  // suhu + lencana notifikasi 4).
  const h4 = await page.evaluate(() => {
    const g = id => (document.getElementById(id) || {}).textContent || '';
    return {
      name: g('hudname'), lvl: g('hudlvl'), cash: g('hudcash'), energy: g('hudenergy'),
      clock: g('hudclock'), wx: g('hudwx'), badge: g('hudbadge'),
      xp: (document.getElementById('hudxp') || {}).style ? document.getElementById('hudxp').style.width : '0',
    };
  });
  check('W14 HUD nilai save nyata: ' + h4.name + ' · ' + h4.lvl + ' · ' + h4.cash + ' · ' + h4.wx,
    h4.name === 'Juragan Muda Group' && h4.lvl.includes('Lv 31') && h4.cash === 'Rp 658.351.013'
    && h4.energy === '120 / 120' && /^Hari 6[23] · \d\d:00$/.test(h4.clock) && /°C/.test(h4.wx)
    && h4.badge === '4' && parseFloat(h4.xp) > 0);

  // W15 rail kiri: seksi Bisnis memuat 6 bisnis; klik baris resto →
  // kamera fokus ke petaknya + bangunan terpilih + panel bangunan.
  await page.click('#rail [data-rail="bisnis"]');
  await page.waitForTimeout(250);
  const sec = await page.evaluate(() => ({
    title: document.getElementById('ctxtitle').textContent,
    rows: document.querySelectorAll('#ctxbody [data-pick]').length,
    shown: !document.getElementById('ctx').hidden,
  }));
  check('W15 rail Bisnis: panel 6 baris (' + sec.title + ')', sec.shown && sec.title === 'Bisnis' && sec.rows === 6);

  await page.click('#ctxbody [data-pick="x1"]');
  await page.waitForTimeout(500); // animasi kamera 300 ms
  const focus = await page.evaluate(() => ({
    sel: (window.__W3.selected() || {}).id,
    name: document.getElementById('selname').textContent,
    cx: window.__W3.viewport.center.x, cy: window.__W3.viewport.center.y,
  }));
  check('W16 klik baris → kamera fokus + terpilih (sel=' + focus.sel + ', kamera ' +
    Math.round(focus.cx) + ',' + Math.round(focus.cy) + ')',
    focus.sel === 'x1' && focus.name === 'Resto Ayam Sukamaju'
    && Math.hypot(focus.cx - 400, focus.cy - 325) < 140);

  // W17 panel bangunan: 8 tab lokal, konten khas per tab.
  const tabExpect = [
    ['ringkas', 'Reputasi'], ['operasi', 'Aktivitas hidup'], ['karyawan', 'Pak Bowo'],
    ['inventaris', 'Stok ayam goreng'], ['harga', 'Pengali harga'], ['pemasaran', 'Promosi'],
    ['perawatan', 'Sewa & operasional'], ['keuangan', '5 hari terakhir'],
  ];
  let tabsOk = true, tabInfo = '';
  for (const [tab, marker] of tabExpect) {
    await page.click('#ctx [data-tab="' + tab + '"]');
    await page.waitForTimeout(120);
    const body = await page.evaluate(() => document.getElementById('ctxbody').textContent);
    if (!body.includes(marker)) { tabsOk = false; tabInfo = tab + ' tidak memuat "' + marker + '"'; break; }
  }
  check('W17 8 tab kontekstual bangunan ( lokal, tanpa rebuild dunia)', tabsOk, tabInfo);

  // W18 minimap: 64 petak + titik milik pemain + persegi kamera; zoom
  // mengubah persegi; klik petak resto → kamera ke sana + seleksi.
  const mm1 = await page.evaluate(() => {
    const svg = document.querySelector('#mmap svg');
    return {
      polys: svg ? svg.querySelectorAll('polygon').length : 0,
      dots: svg ? svg.querySelectorAll('.mdot').length : 0,
      cam: (svg && svg.querySelector('#camrect')) ? svg.querySelector('#camrect').getAttribute('width') : null,
    };
  });
  await page.mouse.move(640, 360);
  await page.mouse.wheel(0, -700); // zoom in → bounds kamera mengecil
  await page.waitForTimeout(300);
  const mm2 = await page.evaluate(() => document.querySelector('#mmap #camrect').getAttribute('width'));
  check('W18a minimap: ' + mm1.polys + ' petak, ' + mm1.dots + ' titik milik, persegi kamera ' + mm1.cam + '→' + mm2 + ' setelah zoom',
    mm1.polys >= 64 && mm1.dots >= 4 && mm1.cam !== null && mm1.cam !== mm2);

  const mmClick = await page.evaluate(() => {
    const r = document.querySelector('#mmap svg').getBoundingClientRect();
    return { x: r.left + 400 / 900 * r.width, y: r.top + 325 / 640 * r.height };
  });
  await page.mouse.click(mmClick.x, mmClick.y);
  await page.waitForTimeout(450);
  const mmSel = await page.evaluate(() => ({
    sel: (window.__W3.selected() || {}).id,
    name: document.getElementById('selname').textContent,
    cx: window.__W3.viewport.center.x, cy: window.__W3.viewport.center.y,
  }));
  check('W18b klik minimap petak resto → kamera & seleksi (sel=' + mmSel.sel + ', kamera ' +
    Math.round(mmSel.cx) + ',' + Math.round(mmSel.cy) + ')',
    mmSel.sel === 'x1' && Math.hypot(mmSel.cx - 400, mmSel.cy - 325) < 160);
  await page.mouse.wheel(0, 700); // kembalikan zoom
  await page.waitForTimeout(250);

  // W19 bar bawah — kecepatan waktu: 4x mempercepat jam, jeda membekukan,
  // 1x kembali normal (jam dunia sungguhan, kadens legacy 1 jam/dtk @1x).
  const h0 = await page.evaluate(() => window.__W3.clock());
  await page.click('#bbar [data-speed="4"]');
  await page.waitForTimeout(1200);
  const h4x = await page.evaluate(() => window.__W3.clock());
  const d4 = (h4x.day - h0.day) * 24 + (h4x.hour - h0.hour);
  check('W19a 4x: jam + ' + d4 + ' dalam 1,2 dtk (harus ≥4)', d4 >= 4 && h4x.speed === 4);

  await page.click('#bbar [data-speed="0"]');
  const p1 = await page.evaluate(() => window.__W3.clock());
  await page.waitForTimeout(900);
  const p2 = await page.evaluate(() => window.__W3.clock());
  check('W19b jeda: jam beku (' + p1.hour + '→' + p2.hour + ', paused=' + p2.paused + ')',
    p1.paused === true && p2.paused === true && p1.hour === p2.hour && p1.day === p2.day);

  await page.click('#bbar [data-speed="1"]');
  await page.waitForTimeout(1200);
  const h1x = await page.evaluate(() => window.__W3.clock());
  const d1 = (h1x.day - p2.day) * 24 + (h1x.hour - p2.hour);
  check('W19c 1x kembali berjalan (+' + d1 + ' jam)', h1x.paused === false && h1x.speed === 1 && d1 >= 1);

  // W20 ringkasan harian collapse: laba hari ini + kemarin dari save.
  await page.click('#sumtoggle');
  await page.waitForTimeout(150);
  const sum = await page.evaluate(() => ({
    open: document.getElementById('sum').classList.contains('open'),
    body: document.getElementById('sumbody').textContent,
  }));
  check('W20 ringkasan harian: kemarin hari 61 terlihat ("' + sum.body.slice(0, 80).replace(/\s+/g, ' ') + '…")',
    sum.open && sum.body.includes('Kemarin (hari 61)') && sum.body.includes('Rp'));

  // W21 notifikasi: lonceng badge 4; popover memuat peringatan + berita;
  // klik peringatan armada → seksi Logistik terbuka.
  await page.click('#bell');
  await page.waitForTimeout(200);
  const notes = await page.evaluate(() => ({
    shown: !document.getElementById('notes').hidden,
    alerts: document.querySelectorAll('#notes [data-gorail]').length,
    text: document.getElementById('notes').textContent,
  }));
  check('W21a lonceng: ' + notes.alerts + ' peringatan + berita',
    notes.shown && notes.alerts === 4 && notes.text.includes('Berita')
    && notes.text.includes('4 kendaraan perlu perawatan'));
  await page.click('#notes [data-gorail="logistik"]');
  await page.waitForTimeout(200);
  const goTo = await page.evaluate(() => ({
    hidden: document.getElementById('notes').hidden,
    title: document.getElementById('ctxtitle').textContent,
    live: !!document.getElementById('live-deliv'),
  }));
  check('W21b klik peringatan → seksi Logistik (panel "' + goTo.title + '")',
    goTo.hidden && goTo.title === 'Logistik' && goTo.live);

  // W22 katalog Bangun (bar bawah): 11 tipe + harga katalog × sewa kota.
  await page.click('#bbar [data-bb="build"]');
  await page.waitForTimeout(200);
  const build = await page.evaluate(() => ({
    title: document.getElementById('ctxtitle').textContent,
    rows: document.querySelectorAll('#ctxbody .row').length,
    text: document.getElementById('ctxbody').textContent,
  }));
  check('W22 bar bawah Bangun: katalog ' + build.rows + ' tipe dengan harga',
    build.title === 'Bangun' && build.rows === 11 && build.text.includes('Rp 66,0 jt'));

  // W23 pintasan bar bawah: Laporan → seksi Keuangan; Kelola dengan
  // bangunan terpilih → tab Operasi.
  await page.click('#bbar [data-bb="reports"]');
  await page.waitForTimeout(200);
  const rep = await page.evaluate(() => document.getElementById('ctxtitle').textContent);
  check('W23a Laporan → panel Keuangan ("' + rep + '")', rep === 'Keuangan');
  const selId = await page.evaluate(() => (window.__W3.selected() || {}).id);
  await page.click('#bbar [data-bb="manage"]');
  await page.waitForTimeout(200);
  const mg = await page.evaluate(() => ({
    tab: (document.querySelector('#ctx [data-tab].on') || {}).dataset ? document.querySelector('#ctx [data-tab].on').dataset.tab : null,
    sel: (window.__W3.selected() || {}).id,
  }));
  check('W23b Kelola: seleksi tetap + langsung ke tab Operasi (sel=' + selId + ', tab=' + mg.tab + ')',
    mg.tab === 'operasi' && selId === 'x1');

  // W24 tombol Pindah tampil tapi jujur nonaktif (fase 5).
  const moveBtn = await page.evaluate(() => {
    const b = document.querySelector('#bbar [data-bb="move"]');
    return { exists: !!b, disabled: b ? b.disabled : null, title: b ? b.title : '' };
  });
  check('W24 Pindah nonaktif jujur (fase 5)', moveBtn.exists && moveBtn.disabled === true && /fase 5/.test(moveBtn.title));

  // W25 audio & fullscreen tanpa error (mesin suara datang fase 7 —
  // tombol tetap mengelola preferensi mute).
  await page.click('#bbar #audiobtn');
  const audio = await page.evaluate(() => ({
    t: document.getElementById('audiobtn').textContent,
    st: document.getElementById('g-audiostate').textContent,
  }));
  await page.click('#bbar #audiobtn');
  check('W25 audio toggle mati→hidup ("' + audio.t + '"/' + audio.st + ') tanpa error',
    (audio.t === '🔇' || audio.t === '🔊') && errors.length === 0);
  await page.click('#bbar #fscrbtn');
  await page.waitForTimeout(400);
  await page.keyboard.press('Escape');

  // W26 screenshot cangkang fase 4 penuh (HUD + rail + panel + minimap).
  const shot4 = path.join(ROOT, 'build', 'world-v3-hud.png');
  await page.screenshot({ path: shot4 });
  const buf4 = await fs.promises.readFile(shot4);
  console.log('screenshot:', path.relative(ROOT, shot4));
  check('W26 screenshot cangkang fase 4 ' + buf4.readUInt32BE(16) + '×' + buf4.readUInt32BE(20) +
    ' (' + Math.round(buf4.length / 1024) + ' KB), tanpa error sepanjang suite',
    buf4.readUInt32BE(16) === 1280 && buf4.readUInt32BE(20) === 720 && buf4.length > 60 * 1024 && errors.length === 0,
    errors.slice(0, 3).join('; '));

  // W27 verifikasi piksel cangkang (disiplin fase 2/3, tanpa mata): decode
  // screenshot di canvas — strip HUD harus cream palet, area dunia di tengah
  // harus BUKAN cream (dunia tetap primer, bukan halaman admin).
  const px = await page.evaluate(async url => {
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const at = (x, y) => { const d = g.getImageData(x, y, 1, 1).data; return [d[0], d[1], d[2]]; };
    return { hud: at(640, 27), world: at(640, 420), rail: at(28, 300) };
  }, 'data:image/png;base64,' + buf4.toString('base64'));
  const isCream = p => p[0] >= 225 && p[1] >= 222 && p[2] >= 212;
  const diff = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
  check('W27 piksel cangkang: HUD cream [' + px.hud + '] · rail cream [' + px.rail +
    '] · dunia tengah beda [' + px.world + ']',
    isCream(px.hud) && isCream(px.rail) && (diff(px.world, px.hud) > 14 || !isCream(px.world)));

  await browser.close();
  server.close();
  console.log('kesimpulan:', failed ? 'ADA KEGAGALAN' : 'semua cek lulus');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('EXC', e); process.exit(1); });
