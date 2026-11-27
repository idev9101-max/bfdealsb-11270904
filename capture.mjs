import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('.', import.meta.url));
const port = 18421;
const cdpPort = 19444;
const base = `http://127.0.0.1:${port}/`;
const screenshotsDir = join(repo, 'screenshots');
const profileDir = join(repo, '.capture-profile');
const chromeBin = process.env.CHROME_BIN ?? 'google-chrome';
const errors = [];
const externalRequests = [];
let server;
let chrome;
let socket;
let requestId = 0;
const pending = new Map();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function assert(condition, message) {
  if (!condition) throw new Error(`ASSERT: ${message}`);
}

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(base);
      if (response.ok) return;
    } catch {}
    await sleep(100);
  }
  throw new Error('Static server did not start');
}

async function waitForChrome() {
  for (let attempt = 0; attempt < 80; attempt++) {
    try {
      const response = await fetch(`http://127.0.0.1:${cdpPort}/json/version`);
      if (response.ok) return await response.json();
    } catch {}
    await sleep(100);
  }
  throw new Error('Chrome DevTools endpoint did not start');
}

function connect(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    ws.addEventListener('open', () => resolve(ws), { once: true });
    ws.addEventListener('error', (event) => reject(event.error ?? new Error('WebSocket failed')), { once: true });
  });
}

function installMessageHandler(ws) {
  ws.addEventListener('message', (event) => {
    const message = JSON.parse(String(event.data));
    if (message.id !== undefined && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(`${message.error.message ?? 'CDP error'}`));
      else resolve(message.result);
      return;
    }
    if (message.method === 'Runtime.exceptionThrown') {
      errors.push(`exception: ${message.params.exceptionDetails.text}`);
    }
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      errors.push(`console: ${message.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' ')}`);
    }
    if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
      errors.push(`log: ${message.params.entry.text}`);
    }
    if (message.method === 'Network.requestWillBeSent') {
      const url = message.params.request.url;
      if (!url.startsWith(base) && !url.startsWith('data:') && !url.startsWith('about:')) externalRequests.push(url);
    }
  });
}

function send(method, params = {}) {
  const id = ++requestId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
    setTimeout(() => {
      if (pending.has(id)) {
        pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }
    }, 15000);
  });
}

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(`eval: ${result.exceptionDetails.text}`);
  return result.result.value;
}

async function setViewport(width, height, mobile = false, scale = 1) {
  await send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: scale, mobile,
    screenWidth: width, screenHeight: height,
  });
  await sleep(150);
}

async function goto(hash) {
  await send('Page.navigate', { url: `${base}${hash}` });
  for (let attempt = 0; attempt < 80; attempt++) {
    if (await evaluate('window.__ready === true')) return;
    await sleep(100);
  }
  throw new Error(`Page never became ready at ${hash}`);
}

function jpegSize(buffer) {
  let cursor = 2;
  while (cursor + 9 < buffer.length) {
    if (buffer[cursor] !== 0xff) { cursor++; continue; }
    const marker = buffer[cursor + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { width: buffer.readUInt16BE(cursor + 7), height: buffer.readUInt16BE(cursor + 5) };
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { cursor += 2; continue; }
    const length = buffer.readUInt16BE(cursor + 2);
    cursor += 2 + length;
  }
  return null;
}

async function checkErrors(label) {
  assert(errors.length === 0, `${label}: console errors ${JSON.stringify(errors)}`);
  assert(externalRequests.length === 0, `${label}: network requests ${JSON.stringify(externalRequests)}`);
}

async function checkOverflow(label) {
  const layout = await evaluate(`(() => ({
    docWidth: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
    cards: document.querySelectorAll('.deal-card').length,
    modalRight: document.querySelector('.sheet')?.getBoundingClientRect().right ?? 0,
  }))()`);
  assert(layout.docWidth <= layout.viewport + 1, `${label}: horizontal overflow ${layout.docWidth} > ${layout.viewport}`);
  assert(layout.modalRight === 0 || layout.modalRight <= layout.viewport + 1, `${label}: modal overflows`);
  return layout;
}

async function capture(name, width, height, mobile, scrollExpression = 'window.scrollTo(0, 0)', scale = 1) {
  await setViewport(width, height, mobile, scale);
  await evaluate(scrollExpression);
  await sleep(250);
  const layout = await checkOverflow(name);
  const geometry = await evaluate(`(() => {
    const cards = [...document.querySelectorAll('.deal-card')].filter((card) => {
      const box = card.getBoundingClientRect();
      return box.top < window.innerHeight && box.bottom > 0;
    });
    const first = cards[0];
    const within = (node) => {
      if (!node) return false;
      const box = node.getBoundingClientRect();
      return box.top < window.innerHeight && box.bottom > 0;
    };
    const modalParts = ['.figures', '.sheet-chart', '.fact-grid', '.retailer-link']
      .map((selector) => ({ selector, visible: within(document.querySelector(selector)) }));
    return {
      visibleCards: cards.length,
      richCard: first ? ['.cut-badge', '.sale-price', '.verdict-chip', '.drop-svg'].every((selector) => within(first.querySelector(selector))) : false,
      modalParts,
    };
  })()`);
  const minimumCards = name === '4-mobile.jpg' ? 2 : name === '2-filters.jpg' ? 4 : 6;
  assert(geometry.visibleCards >= minimumCards, `${name}: only ${geometry.visibleCards} cards in frame`);
  assert(name === '3-detail.jpg' || geometry.richCard, `${name}: card details are not all in frame`);
  if (name === '3-detail.jpg') {
    assert(geometry.modalParts.every((part) => part.visible), `${name}: modal facts not visible ${JSON.stringify(geometry.modalParts)}`);
  }
  await checkErrors(name);
  const result = await send('Page.captureScreenshot', {
    format: 'jpeg', quality: 84, fromSurface: true, captureBeyondViewport: false,
  });
  const buffer = Buffer.from(result.data, 'base64');
  const size = jpegSize(buffer);
  assert(size !== null, `${name}: cannot read JPEG dimensions`);
  assert(buffer.length <= 262144, `${name}: ${buffer.length} bytes exceeds 256 KiB`);
  assert(Math.max(size.width, size.height) <= 1280, `${name}: long side too large`);
  assert(Math.min(size.width, size.height) >= 480, `${name}: short side too small`);
  writeFileSync(join(screenshotsDir, name), buffer);
  console.log(`${name}: ${size.width}x${size.height}, ${buffer.length} bytes, ${layout.cards} cards`);
}

async function applyFilterState() {
  await evaluate(`(() => {
    const search = document.getElementById('search');
    search.focus();
    search.value = 'Pixel';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('[data-category="Phones"]').click();
    document.querySelector('[data-store="Amazon"]').click();
    const slider = document.getElementById('min-cut');
    slider.value = '20';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    const sort = document.getElementById('sort');
    sort.value = 'save';
    sort.dispatchEvent(new Event('change', { bubbles: true }));
    search.focus();
    window.scrollTo(0, 0);
  })()`);
  const filtered = await evaluate(`({
    count: window.__desk.visible.length,
    state: window.__desk.state,
    focused: document.activeElement.id,
    activeChips: [...document.querySelectorAll('.chip-btn.is-active')].map((b) => b.textContent),
  })`);
  assert(filtered.count > 0 && filtered.count < 26, 'filter state should narrow the board');
  assert(filtered.focused === 'search', 'search should show its focus state');
  assert(filtered.activeChips.includes('Phones') && filtered.activeChips.includes('Amazon'), 'chips should visibly toggle');
  console.log(`filters: ${filtered.count} records, ${JSON.stringify(filtered.state)}`);
}

async function verifyInteractions() {
  await setViewport(1280, 1000);
  await goto('#/');
  await evaluate('window.__desk.reset()');
  const read = () => evaluate(`({ count: window.__desk.visible.length, state: window.__desk.state, ids: window.__desk.visible.map((d) => d.id) })`);

  await evaluate(`(() => { const q = document.getElementById('search'); q.value = 'Pixel'; q.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  assert((await read()).count === 4, 'search Pixel returns four records');

  await evaluate(`document.querySelector('[data-category="Phones"]').click()`);
  assert((await read()).state.category === 'Phones', 'category chip toggles on');
  await evaluate(`document.querySelector('[data-category="Phones"]').click()`);
  assert((await read()).state.category === 'all', 'category chip toggles off');

  await evaluate(`document.querySelector('[data-store="Amazon"]').click()`);
  assert((await read()).state.store === 'Amazon', 'store chip toggles on');
  await evaluate(`document.querySelector('[data-store="Amazon"]').click()`);
  assert((await read()).state.store === 'all', 'store chip toggles off');

  await evaluate(`(() => { const q = document.getElementById('search'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); const r = document.getElementById('min-cut'); r.value = '60'; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  assert((await read()).count === 2, '60% floor returns two records');

  await evaluate(`(() => { const r = document.getElementById('min-cut'); r.value = '0'; r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  const sorts = {
    cut: 'd26', save: 'd26', priceAsc: 'd10', priceDesc: 'd22', nameAsc: 'd01', nameDesc: 'd25',
  };
  for (const [sort, expected] of Object.entries(sorts)) {
    await evaluate(`(() => { const s = document.getElementById('sort'); s.value = '${sort}'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    const state = await read();
    assert(state.ids[0] === expected, `sort ${sort} starts with ${expected}, got ${state.ids[0]}`);
  }

  await evaluate(`document.querySelector('[data-open="d26"]').click()`);
  assert(await evaluate('window.__desk.isModalOpen()'), 'card opens modal');
  const detail = await evaluate(`({ title: document.getElementById('sheet-title').textContent, url: document.querySelector('.retailer-link').getAttribute('href') })`);
  assert(detail.title.includes('Osaki'), 'modal shows full deal facts');
  assert(detail.url.startsWith('https://www.bestbuy.com/'), 'modal uses the real store URL');
  await checkOverflow('detail-interaction');
  await evaluate(`document.getElementById('sheet-close').click()`);
  assert(!(await evaluate('window.__desk.isModalOpen()')), 'close button dismisses modal');

  await evaluate(`window.__desk.open('d26')`);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(100);
  assert(!(await evaluate('window.__desk.isModalOpen()')), 'Escape dismisses modal');

  await evaluate(`window.__desk.open('d20')`);
  await evaluate(`document.querySelector('[data-scrim]').click()`);
  assert(!(await evaluate('window.__desk.isModalOpen()')), 'scrim dismisses modal');

  const csv = await evaluate(`window.__desk.exportText('csv')`);
  const json = JSON.parse(await evaluate(`window.__desk.exportText('json')`));
  assert(csv.startsWith('record,product,store') && csv.trim().split(/\r?\n/).length === 27, 'CSV export has header and 26 rows');
  assert(json.count === 26 && json.deals[0].verdict.label, 'JSON export has verdicts');

  const before = await evaluate('window.__desk.countdown().seconds');
  await sleep(1100);
  const after = await evaluate('window.__desk.countdown().seconds');
  assert(before !== after, 'countdown ticks');

  await evaluate(`window.__desk.reset()`);
  assert(await evaluate(`document.getElementById('reset').disabled`), 'reset becomes disabled when clean');
  await checkErrors('interactions');
  console.log('interactions: search, chips, slider, six sorts, modal open/close, exports, countdown, reset verified');
}

async function run() {
  mkdirSync(screenshotsDir, { recursive: true });
  rmSync(profileDir, { recursive: true, force: true });
  server = spawn(process.execPath, ['serve.ts', '--port', String(port)], { cwd: repo, stdio: 'ignore' });
  await waitForServer();
  chrome = spawn(chromeBin, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${profileDir}`,
    '--no-first-run', '--no-default-browser-check', '--window-size=1280,1200', 'about:blank',
  ], { cwd: repo, stdio: 'ignore' });
  await waitForChrome();
  const version = await (await fetch(`http://127.0.0.1:${cdpPort}/json/version`)).json();
  const chromeOrigin = `http://${new URL(version.webSocketDebuggerUrl).host}`;
  const targetResponse = await fetch(`${chromeOrigin}/json/new?about:blank`, { method: 'PUT' });
  const target = await targetResponse.json();
  socket = await connect(target.webSocketDebuggerUrl);
  installMessageHandler(socket);
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Log.enable');
  await send('Network.enable');

  await verifyInteractions();

  await goto('#/');
  await evaluate('window.__desk.reset()');
  await capture('1-cover.jpg', 1280, 1200, false);

  await applyFilterState();
  await capture('2-filters.jpg', 1280, 1200, false);

  await goto('#/');
  await evaluate(`(() => { window.__desk.reset(); document.querySelector('[data-open="d26"]').click(); })()`);
  await sleep(200);
  assert(await evaluate('window.__desk.isModalOpen()'), 'detail screenshot needs modal open');
  await capture('3-detail.jpg', 1280, 1000, false);

  await goto('#/');
  await evaluate('window.__desk.reset()');
  await capture('4-mobile.jpg', 390, 844, true, `(() => { const grid = document.getElementById('grid'); window.scrollTo(0, grid.offsetTop - 116); })()`, 1.25);

  const remaining = readdirSync(screenshotsDir).sort();
  console.log(`screenshots directory: ${remaining.join(', ')}`);
  await checkErrors('final');
}

try {
  await run();
  console.log('CAPTURE_AND_VERIFY_OK');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  socket?.close();
  chrome?.kill('SIGKILL');
  server?.kill('SIGKILL');
  await sleep(700);
  try {
    rmSync(profileDir, { recursive: true, force: true });
  } catch {}
}
