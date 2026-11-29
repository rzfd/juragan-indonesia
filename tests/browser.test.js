const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { setTimeout: delay } = require('node:timers/promises');

const root = path.resolve(__dirname, '..');
const evidence = path.resolve(process.env.JURAGAN_BROWSER_OUTPUT || path.join(root, 'build/browser'));
const saveKey = 'juragan-indonesia-v3';
const chromium = process.env.CHROMIUM_BIN || 'chromium';
const headlessOptions = ['--headless', '--disable-dev-shm-usage', '--no-first-run', '--disable-background-networking'];
if (process.env.JURAGAN_BROWSER_NO_SANDBOX === '1') headlessOptions.push('--no-sandbox');
if (process.env.JURAGAN_BROWSER_HARDWARE_GL !== '1') {
  headlessOptions.push('--use-angle=swiftshader', '--enable-unsafe-swiftshader');
}

async function waitFor(check, label, timeout = 15000) {
  const deadline = performance.now() + timeout;
  do {
    const result = await check();
    if (result) return result;
    await delay(100);
  } while (performance.now() < deadline);
  throw new Error('Timed out waiting for ' + label);
}

class Chromium {
  constructor(profile, flags) {
    this.nextId = 0;
    this.pending = new Map();
    this.errors = [];
    this.messages = [];
    this.loaded = false;
    this.browser = spawn(chromium, [...headlessOptions, ...flags, '--remote-debugging-pipe',
      '--user-data-dir=' + profile, 'about:blank'], {
      stdio:['ignore', 'ignore', 'ignore', 'pipe', 'pipe'],
      env:{...process.env, XDG_CONFIG_HOME:path.join(profile, 'config'), XDG_CACHE_HOME:path.join(profile, 'cache')}
    });
    this.input = this.browser.stdio[3];
    this.input.on('error', error => this.onExit(error));
    this.browser.on('error', error => this.onExit(error));
    this.browser.on('exit', (code, signal) => this.onExit(new Error('Chromium exited (' + (signal || code) + ')')));
    let buffer = '';
    this.browser.stdio[4].setEncoding('utf8').on('data', chunk => {
      buffer += chunk;
      let end;
      while ((end = buffer.indexOf('\0')) !== -1) {
        this.receive(JSON.parse(buffer.slice(0, end)));
        buffer = buffer.slice(end + 1);
      }
    });
  }

  onExit(error) {
    this.exitError = error;
    for (const request of this.pending.values()) request.reject(error);
  }

  receive(message) {
    if (message.id) {
      const request = this.pending.get(message.id);
      if (!request) return;
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
    }
    const p = message.params;
    if (message.method === 'Page.loadEventFired') this.loaded = true;
    if (message.method === 'Runtime.exceptionThrown') {
      this.errors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
    }
    if (message.method === 'Runtime.consoleAPICalled' && ['warning', 'error'].includes(p.type)) {
      this.messages.push({type:p.type, text:p.args.map(arg => arg.value ?? arg.description).join(' ')});
    }
    if (message.method === 'Log.entryAdded' && ['warning', 'error'].includes(p.entry.level)) {
      this.messages.push({type:p.entry.level, text:p.entry.text, source:p.entry.source});
    }
  }

  async send(method, params = {}, inPage = true) {
    if (this.exitError) throw this.exitError;
    const id = ++this.nextId;
    const sessionId = inPage ? this.sessionId : undefined;
    let timer;
    try {
      return await new Promise((resolve, reject) => {
        this.pending.set(id, {resolve, reject});
        timer = setTimeout(() => reject(new Error('Chromium request timed out: ' + method)), 30000);
        this.input.write(JSON.stringify({id, method, params, sessionId}) + '\0');
      });
    } finally {
      clearTimeout(timer);
      this.pending.delete(id);
    }
  }

  async setup(viewport) {
    this.viewport = viewport;
    const {targetId} = await waitFor(async () => {
      const {targetInfos} = await this.send('Target.getTargets', {}, false);
      return targetInfos.find(target => target.type === 'page');
    }, 'Chromium initial tab');
    ({sessionId:this.sessionId} = await this.send('Target.attachToTarget', {targetId, flatten:true}, false));
    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('Log.enable');
    await this.send('Emulation.setDeviceMetricsOverride', viewport);
    await this.send('Emulation.setTouchEmulationEnabled', {enabled:viewport.mobile});
    await this.send('Page.addScriptToEvaluateOnNewDocument', {source:`
      window.claude = {hot:{snapshot(getState) { window.readGameState = getState; }}};
      if (sessionStorage.getItem('juragan-test-age-save')) {
        const save = JSON.parse(localStorage.getItem('${saveKey}'));
        save.lastTs = Date.now() - 60 * 60 * 1000;
        localStorage.setItem('${saveKey}', JSON.stringify(save));
        sessionStorage.removeItem('juragan-test-age-save');
      }
    `});
  }

  async evaluate(expression) {
    const {result, exceptionDetails} = await this.send('Runtime.evaluate', {
      expression, awaitPromise:true, returnByValue:true
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  }

  async open(url) {
    this.loaded = false;
    const {errorText} = await this.send('Page.navigate', {url});
    assert.equal(errorText, undefined);
    await waitFor(() => this.loaded, 'page load');
    await waitFor(() => this.evaluate('Boolean(document.querySelector("#townslot svg"))'), '2D town');
  }

  async reload() {
    this.loaded = false;
    await this.send('Page.reload');
    await waitFor(() => this.loaded, 'reload');
    await waitFor(() => this.evaluate('Boolean(window.readGameState?.())'), 'restored state');
  }

  async element(selector) {
    return this.evaluate(`(() => {
      const element = document.querySelector(${JSON.stringify(selector)});
      if (!element || element.hidden) return null;
      const rect = element.getBoundingClientRect();
      return rect.width && rect.height ? {x:rect.left + rect.width/2, y:rect.top + rect.height/2,
        left:rect.left, top:rect.top, width:rect.width, height:rect.height} : null;
    })()`);
  }

  async click(selector) {
    const point = await waitFor(async () => {
      await this.evaluate(`document.querySelector(${JSON.stringify(selector)})?.scrollIntoView({block:"center"})`);
      return this.element(selector);
    }, selector);
    const uncovered = await this.evaluate(`document.querySelector(${JSON.stringify(selector)})
      .contains(document.elementFromPoint(${point.x}, ${point.y}))`);
    assert.ok(uncovered, 'Element is covered at the click point: ' + selector);
    await this.clickPoint(point);
  }

  async clickPoint({x, y}) {
    if (this.viewport.mobile) {
      await this.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x, y}]});
      await this.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
      return;
    }
    await this.send('Input.dispatchMouseEvent', {type:'mousePressed', x, y, button:'left', clickCount:1});
    await this.send('Input.dispatchMouseEvent', {type:'mouseReleased', x, y, button:'left', clickCount:1});
  }

  async screenshot(name, clip) {
    const {data} = await this.send('Page.captureScreenshot', {format:'png', clip});
    if (name) await fs.writeFile(path.join(evidence, name + '.png'), Buffer.from(data, 'base64'));
    return data;
  }

  async state() {
    return this.evaluate('window.readGameState()');
  }

  async close() {
    if (this.exitError) return;
    const exited = once(this.browser, 'exit').catch(() => {});
    try {
      await this.send('Browser.close', {}, false);
    } catch (error) {
      if (!this.exitError) throw error;
    } finally {
      const stopTimer = setTimeout(() => this.browser.kill(), 3000);
      try {
        await exited;
      } finally {
        clearTimeout(stopTimer);
      }
    }
  }
}

const town = '#townslot svg';
const city = '.w3canvas canvas';
const open3d = '[data-3d-open]';
const mode = name => '[data-w3="' + name + '"]';
const confirm = '[data-w3-confirm]';
const buildStatus = '[data-w3-status]';

async function openWorld(page) {
  await page.click(open3d);
  await waitFor(async () => {
    const fallback = await page.evaluate('document.querySelector(".w3canvas")?.textContent.includes("tidak tersedia")');
    assert.ok(!fallback, 'WebGL2 startup fell back: ' + JSON.stringify(page.messages));
    return page.element(city);
  }, '3D canvas');
  await waitFor(() => page.evaluate('document.querySelector("[data-w3-fps]")?.textContent.includes("FPS")'), 'rendered frames');
  assert.equal(await page.evaluate('Boolean(document.querySelector(".w3canvas canvas").getContext("webgl2"))'), true);
}

async function tilePoint(page, {i, j}) {
  const rect = await page.element(city);
  // Coordinates for the initial isometric camera. A rapidly failing assertion detects camera changes.
  const angle = 0.79;
  const camRise = 27.7;
  const camLength = Math.hypot(camRise, 29);
  const x = (i - 3.5) * 3.7;
  const z = (j - 3.5) * 3.7;
  const right = x * Math.cos(angle) - z * Math.sin(angle);
  const up = -(x * Math.sin(angle) + z * Math.cos(angle)) * camRise / camLength - 0.3 * 29 / camLength;
  return {x:rect.x + right * rect.height / 36, y:rect.y - up * rect.height / 36};
}

async function desktop(page) {
  await page.click('[data-a="run"]');
  assert.equal((await page.state()).run, false);

  await openWorld(page);
  await page.evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
  await page.screenshot('desktop-isometric');
  await page.click(mode('walk'));
  assert.ok(await page.element('.w3pad'));
  await page.screenshot('desktop-street');
  await page.click(mode('overview'));
  assert.equal(await page.element('.w3pad'), null);

  const before = await page.state();
  const starter = before.biz.find(b => b.city === 'sukamaju');
  await page.clickPoint(await tilePoint(page, starter.tile));
  assert.ok(await page.element('[data-w3-manage]'), 'tap a business to inspect it');
  await page.click('[data-w3-manage]');
  await waitFor(() => page.element('#main .sel[data-v="' + starter.id + '"]'), 'business management');
  await page.click('[data-a="nav"][data-v="home"]');

  await openWorld(page);
  await page.click(mode('build'));
  await page.clickPoint(await tilePoint(page, {i:3, j:3}));
  assert.match(await page.evaluate(`document.querySelector('${buildStatus}').textContent`), /petak terpakai|jalan/i);
  assert.equal(await page.evaluate(`document.querySelector('${confirm}').disabled`), true);

  const buildTile = {i:2, j:2};
  assert.equal(before.biz.concat(before.assets).some(item => item.city === 'sukamaju' &&
    item.tile?.i === buildTile.i && item.tile?.j === buildTile.j), false);
  await page.evaluate(`(() => {
    const type = document.querySelector('[data-w3-type]');
    type.value = 'warung';
    type.dispatchEvent(new Event('change', {bubbles:true}));
  })()`);
  await page.clickPoint(await tilePoint(page, buildTile));
  assert.match(await page.evaluate(`document.querySelector('${buildStatus}').textContent`), /Petak 3, 3/);
  assert.equal(await page.evaluate(`document.querySelector('${confirm}').disabled`), false);
  await page.click(confirm);
  await page.click(confirm);
  const built = await page.state();
  assert.equal(built.biz.length, before.biz.length + 1);
  const warung = built.biz.at(-1);
  assert.equal(warung.type, 'warung');
  assert.deepEqual(warung.tile, buildTile);
  assert.equal(before.cash - built.cash, warung.inv);
  assert.equal(before.energy - built.energy, 20);
  await page.click(mode('close'));
  assert.ok(await page.element(town));
  await page.reload();
  const restored = await page.state();
  assert.deepEqual(restored.biz.find(b => b.id === warung.id), warung);
  assert.equal(restored.cash, built.cash);
  assert.equal(restored.energy, built.energy);

  // Exercise the shared transaction guard even if a future UI hides the unavailable city entry.
  const locked = await page.evaluate(`(() => {
    const openButton = document.querySelector('${open3d}');
    openButton.dataset.city = 'denpasar';
    return readGameState().lvl < 30;
  })()`);
  assert.equal(locked, true, 'fixture assumes Bali is locked');
  await openWorld(page);
  await page.click(mode('build'));
  await page.clickPoint(await tilePoint(page, buildTile));
  assert.match(await page.evaluate(`document.querySelector('${buildStatus}').textContent`), /wilayah belum terbuka/i);
  assert.equal(await page.evaluate(`document.querySelector('${confirm}').disabled`), true);
  assert.equal((await page.state()).biz.length, restored.biz.length);
  await page.click(mode('close'));

  await checkWarung(page, warung);
  await checkLayout(page, warung);
  await checkDelivery(page);
  await openWorld(page);
  await page.evaluate('document.querySelector(".w3canvas canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()');
  await waitFor(async () => !(await page.element('.world3d')), '2D recovery after WebGL context loss');
  assert.ok(await page.element(town));
  await openWorld(page);
  await page.click(mode('close'));

  await page.evaluate("sessionStorage.setItem('juragan-test-age-save', '1')");
  await page.reload();
  assert.match(await page.evaluate('document.querySelector("#modal").textContent'), /24 jam/);
  const afkBefore = await page.state();
  await page.click('[data-a="afkclaim"]');
  const afkAfter = await page.state();
  assert.match(await page.evaluate('document.querySelector("#modal").textContent'), /Hasil saat offline/);
  assert.equal((afkAfter.day - afkBefore.day) * 24 + afkAfter.hour - afkBefore.hour, 24);
  await page.reload();
  assert.equal(await page.element('[data-a="afkclaim"]'), null);
  console.log('Desktop passed 3D reopen, view switching, shop management, build validation, warung play, WebGL recovery, save/reload, and capped AFK claim.');
}

async function checkWarung(page, warung) {
  await openWorld(page);
  await page.clickPoint(await tilePoint(page, warung.tile));
  await page.click('[data-w3-manage]');
  await page.click('[data-a="staffmodal"]');
  const clerk = (await page.state()).staff.find(person => person.role === 'Kasir');
  assert.ok(clerk, 'fixture includes a cashier');
  await page.click('[data-a="massign"][data-v="' + clerk.id + '"]');
  assert.equal((await page.state()).staff.find(person => person.id === clerk.id).biz, warung.id);
  await page.click('#modal [data-a="close"]');
  await page.click('[data-a="nav"][data-v="home"]');

  await openWorld(page);
  await page.clickPoint(await tilePoint(page, warung.tile));
  await page.click('[data-w3-enter]');
  assert.match(await page.evaluate('document.querySelector("[data-w3-stock]").textContent'), /Stok cadangan/);
  await page.screenshot('warung-interior');
  await page.click('[data-w3-cashier]');
  const clerkStatus = await page.evaluate('document.querySelector("[data-w3-shopstatus]").textContent');
  assert.ok(clerkStatus.includes(clerk.name + ' · Kasir'));

  const before = await page.state();
  const initial = before.biz.find(b => b.id === warung.id);
  await page.click('[data-w3-restock]');
  const stocked = await page.state();
  const stockedShop = stocked.biz.find(b => b.id === warung.id);
  assert.equal(stockedShop.stock - initial.stock, 12);
  assert.ok(stocked.cash < before.cash);
  assert.ok(Math.abs((before.cash - stocked.cash) - (stocked.today.exp - before.today.exp)) < 0.01);

  await page.click('[data-w3-upgrade]');
  const upgraded = await page.state();
  const upgradedShop = upgraded.biz.find(b => b.id === warung.id);
  assert.equal(upgradedShop.lvl, initial.lvl + 1);
  assert.ok(Math.abs((stocked.cash - upgraded.cash) - (upgradedShop.inv - stockedShop.inv)) < 0.01);
  assert.equal(stocked.energy - upgraded.energy, 10);

  await page.click('[data-w3-cashier]');
  await page.click('[data-w3-pause]');
  assert.equal((await page.state()).run, true);
  await waitFor(() => page.evaluate('document.querySelector("[data-w3-shopstatus]").textContent.includes("porsi terjual")'),
    'warung sale from the economy tick');
  await page.click('[data-w3-pause]');
  const after = await page.state();
  assert.equal(after.run, false);
  assert.ok(after.biz.find(b => b.id === warung.id).stock < upgradedShop.stock);
  assert.ok(after.today.biz[warung.id].rev > 0);
  await page.screenshot('warung-cashier');
  assert.equal(page.messages.some(message => message.text.startsWith('Model 3D ')), false, 'GLB parse errors');
  await page.click('[data-w3-exit]');
  assert.equal(await page.element('.w3warung'), null);
  await page.click(mode('close'));
}

async function checkLayout(page, warung) {
  await openWorld(page);
  await page.clickPoint(await tilePoint(page, warung.tile));
  await page.click('[data-w3-rotate]');
  assert.equal((await page.state()).biz.find(b => b.id === warung.id).flip, !warung.flip);
  await page.click('[data-w3-move]');
  await page.clickPoint(await tilePoint(page, {i:3, j:3}));
  assert.match(await page.evaluate('document.querySelector("[data-w3-move-status]").textContent'), /petak tujuan/i);
  assert.deepEqual((await page.state()).biz.find(b => b.id === warung.id).tile, warung.tile);
  const newTile = {i:1, j:2};
  await page.clickPoint(await tilePoint(page, newTile));
  await page.click(mode('close'));
  await page.reload();
  const state = await page.state();
  const movedShop = state.biz.find(b => b.id === warung.id);
  assert.deepEqual(movedShop.tile, newTile);
  assert.equal(movedShop.flip, !warung.flip);

  await openWorld(page);
  await page.clickPoint(await tilePoint(page, newTile));
  await page.click('[data-w3-sell]');
  assert.match(await page.evaluate('document.querySelector("#modal").textContent'), /Jual Warung/i);
  assert.ok((await page.state()).biz.some(b => b.id === warung.id));
  await page.click('[data-a="cfyes"]');
  const sold = await page.state();
  assert.equal(sold.biz.some(b => b.id === warung.id), false);
  assert.equal(sold.cash - state.cash, movedShop.inv * .5);
  await page.reload();
  assert.equal((await page.state()).biz.some(b => b.id === warung.id), false);
  assert.equal((await page.state()).cash, sold.cash);
}

async function checkDelivery(page) {
  // Arrange a 12-portion warehouse deficit at the start of a delivery window.
  // Advancing the real clock performs the transfer and supplies the visual receipt.
  const moved = await page.evaluate(`(() => {
    const state = readGameState();
    const shop = state.biz.find(b => b.city === 'sukamaju' && b.type === 'resto');
    shop.stock = shop.target - 12;
    state.inv.ag = Math.max(state.inv.ag, 12);
    state.hour = 7;
    return state.today.moved;
  })()`);
  await openWorld(page);
  await page.click('[data-w3-pause]');
  await waitFor(() => page.evaluate(`(() => {
    const receipt = document.querySelector('[data-w3-delivery]');
    return !receipt.hidden && receipt.textContent.includes('menerima 12 porsi');
  })()`), 'fulfilled warehouse shipment in 3D', 25000);
  await page.click('[data-w3-pause]');
  assert.ok((await page.state()).today.moved >= moved + 12 * .15 - 0.001);
  await page.screenshot('fleet-delivery');
  await page.click(mode('close'));
}

async function mobile(page) {
  await page.click('[data-a="run"]');
  await openWorld(page);
  await page.evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
  await page.screenshot('mobile-isometric');
  await page.click(mode('walk'));
  const forward = await page.element('[data-dir="w"]');
  assert.ok(forward);
  const rect = await page.element(city);
  const clip = {x:rect.left + rect.width * .25, y:rect.top + rect.height * .25,
    width:Math.floor(rect.width * .5), height:Math.floor(rect.height * .5), scale:1};
  await delay(2500); // Let adaptive DPR settle before comparing the scene.
  const before = await page.screenshot('mobile-walk-before', clip);
  await page.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x:forward.x, y:forward.y}]});
  await delay(1000);
  await page.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
  await delay(500);
  assert.notEqual(await page.screenshot(null, clip), before, 'touch movement changes the 3D view');
  await page.screenshot('mobile-walk');
  await page.send('Emulation.setDeviceMetricsOverride', {...page.viewport, width:844, height:390});
  await waitFor(() => page.evaluate('innerWidth === 844'), 'mobile rotation');
  await page.screenshot('mobile-landscape');
  await page.click(mode('close'));
  const restored = await page.evaluate(`Boolean(document.querySelector('${town}'))`);
  assert.equal(restored, true);
  console.log('Mobile passed touch movement, landscape resize, and return to the 2D town.');
}

async function fallback(page) {
  await page.click(open3d);
  await waitFor(() => page.evaluate('document.querySelector(".w3canvas")?.textContent.includes("tidak tersedia")'), 'WebGL fallback message');
  assert.equal(await page.element(city), null);
  await page.screenshot('webgl-unavailable');
  await page.click(mode('close'));
  assert.ok(await page.element(town));
  console.log('WebGL-disabled browser passed fallback and return to the 2D town.');
}

async function benchmark(page, label) {
  await openWorld(page);
  await delay(2500);
  const stats = await page.evaluate(`(async () => {
    const gl = document.querySelector(".w3canvas canvas").getContext("webgl2");
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const started = performance.now();
    const samples = [];
    let previous = 0;
    await new Promise(resolve => {
      function frame(now) {
        if (previous) samples.push(now - previous);
        previous = now;
        if (now - started >= 4000) resolve();
        else requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
    samples.sort((a,b) => a - b);
    const percentile = n => +samples[Math.ceil(samples.length * n) - 1].toFixed(2);
    const canvas = gl.canvas;
    const {drawCalls, textures, geometries} = document.querySelector('[data-w3-fps]').dataset;
    return {frames:samples.length, fps:+(samples.length * 1000 / samples.reduce((a,b) => a + b, 0)).toFixed(2),
      medianFrameMs:percentile(.5), p95FrameMs:percentile(.95), p99FrameMs:percentile(.99),
      viewport:[innerWidth, innerHeight], drawingBuffer:[canvas.width, canvas.height],
      devicePixelRatio, renderer:ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      drawCalls:Number(drawCalls), textures:Number(textures), geometries:Number(geometries)};
  })()`);
  const heap = await page.send('Runtime.getHeapUsage');
  const version = await page.send('Browser.getVersion', {}, false);
  const cpuQuota = await fs.readFile('/sys/fs/cgroup/cpu.max', 'utf8').catch(() => null);
  const memoryLimit = await fs.readFile('/sys/fs/cgroup/memory.max', 'utf8').catch(() => null);
  assert.ok(stats.frames > 0 && Number.isFinite(stats.fps) && stats.drawCalls > 0, 'benchmark must render frames');
  await page.click(mode('close'));
  return {label, ...stats, usedJSHeapBytes:heap.usedSize, browser:version.product,
    host:{os:os.platform(), arch:os.arch(), cpu:os.cpus()[0]?.model, availableCPUs:os.availableParallelism?.() ?? os.cpus().length,
      memoryBytes:os.totalmem(), cpuQuota:cpuQuota?.trim(), memoryLimitBytes:memoryLimit?.trim()}};
}

async function run() {
  await fs.mkdir(evidence, {recursive:true});
  const html = await fs.readFile(path.join(root, 'dist/index.html'));
  const server = http.createServer((req, res) => {
    if (req.url === '/dist/' || req.url === '/dist/index.html') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(html);
    } else if (req.url === '/favicon.ico') {
      res.writeHead(204).end();
    } else {
      res.writeHead(404).end();
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + '/dist/';
  const profiles = await fs.mkdtemp(path.join(os.tmpdir(), 'juragan-chromium-'));
  const desktopViewport = {width:1280, height:800, deviceScaleFactor:1, mobile:false};
  const mobileViewport = {width:390, height:844, deviceScaleFactor:2, mobile:true};
  const consoleLog = {};
  const measurements = [];
  try {
    for (const scenario of [
      {name:'desktop', viewport:desktopViewport, check:desktop},
      {name:'mobile', viewport:mobileViewport, check:mobile},
      {name:'fallback', viewport:desktopViewport, check:fallback, flags:['--disable-webgl']},
    ]) {
      const page = new Chromium(path.join(profiles, scenario.name), scenario.flags || []);
      try {
        await page.setup(scenario.viewport);
        await page.open(url);
        if (process.env.JURAGAN_BENCHMARK === '1' && scenario.name !== 'fallback') {
          measurements.push(await benchmark(page, scenario.name));
        }
        await scenario.check(page);
        assert.deepEqual(page.errors, [], scenario.name + ' should report no uncaught browser exceptions');
      } catch (error) {
        await page.screenshot(scenario.name + '-failed').catch(() => {});
        throw error;
      } finally {
        consoleLog[scenario.name] = {exceptions:page.errors, messages:page.messages};
        await page.close();
      }
    }
    if (measurements.length) {
      await fs.writeFile(path.join(evidence, 'benchmark.json'), JSON.stringify(measurements, null, 2));
      for (const stat of measurements) console.log(stat.label, stat.fps + ' FPS', 'p95', stat.p95FrameMs + ' ms', stat.renderer);
    }
  } finally {
    await fs.writeFile(path.join(evidence, 'console.json'), JSON.stringify(consoleLog, null, 2));
    await fs.rm(profiles, {recursive:true, force:true});
    server.close();
    console.log('Browser evidence written to ' + evidence);
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
