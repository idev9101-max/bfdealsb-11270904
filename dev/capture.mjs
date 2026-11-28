import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));
const appDir = join(repo, 'app');
const shotsDir = join(repo, 'screenshots');
const profileDir = join(repo, 'dev/.capture-profile');
const port = 18621;
const cdpPort = 19641;
const base = `http://127.0.0.1:${port}/`;
const chromeBin = process.env.CHROME_BIN ?? 'google-chrome';
const errors = [];
const externalRequests = [];
let server;
let chrome;
let socket;
let requestId = 0;
const pending = new Map();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const assert = (condition, message) => { if (!condition) throw new Error(`ASSERT: ${message}`); };

async function waitFor(url) {
  for (let attempt = 0; attempt < 100; attempt++) {
    try { if ((await fetch(url)).ok) return; } catch {}
    await sleep(100);
  }
  throw new Error(`not ready: ${url}`);
}

function send(method, params = {}) {
  const id = ++requestId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
    setTimeout(() => {
      if (pending.has(id)) { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }
    }, 15000);
  });
}

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(`eval: ${result.exceptionDetails.text}`);
  return result.result.value;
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
    cursor += 2 + buffer.readUInt16BE(cursor + 2);
  }
  return null;
}

async function setViewport(width, height, mobile = false) {
  await send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile, screenWidth: width, screenHeight: height,
  });
  await sleep(150);
}

async function goto(hash = '#/') {
  await send('Page.navigate', { url: `${base}?v=${Date.now()}${hash}` });
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await evaluate('window.__ready === true')) return;
    await sleep(100);
  }
  throw new Error(`page never became ready at ${hash}`);
}

function checkErrors(label) {
  assert(errors.length === 0, `${label}: console errors ${JSON.stringify(errors)}`);
  assert(externalRequests.length === 0, `${label}: external requests ${JSON.stringify(externalRequests)}`);
}

async function checkOverflow(label) {
  const layout = await evaluate(`(() => ({
    docWidth: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
    cards: document.querySelectorAll('.deal-card').length,
    heatCells: document.querySelectorAll('.heat-cell').length,
    leaderRows: document.querySelectorAll('.leaderboard tbody tr').length,
    sheetRight: document.querySelector('.sheet')?.getBoundingClientRect().right ?? 0,
  }))()`);
  assert(layout.docWidth <= layout.viewport + 1, `${label}: horizontal overflow ${layout.docWidth} > ${layout.viewport}`);
  assert(layout.sheetRight === 0 || layout.sheetRight <= layout.viewport + 1, `${label}: modal overflows`);
  return layout;
}

async function capture(name, width, height, scrollExpression = 'window.scrollTo(0, 0)', mobile = false) {
  await setViewport(width, height, mobile);
  await evaluate(scrollExpression);
  await evaluate(`(() => { const track = document.querySelector('.wire-track'); if (track) track.style.animationPlayState = 'paused'; })()`);
  await sleep(220);
  const layout = await checkOverflow(name);
  const geometry = await evaluate(`(() => {
    const within = (node) => {
      if (!node) return false;
      const box = node.getBoundingClientRect();
      return box.top < window.innerHeight && box.bottom > 0 && box.left < window.innerWidth && box.right > 0;
    };
    const card = document.querySelector('.deal-card');
    const cardParts = card ? ['.cut-badge', '.card-title', '.sale-price', '.card-trace', '.card-voice', '.verdict-chip'].every((selector) => within(card.querySelector(selector))) : false;
    return {
      visibleCards: [...document.querySelectorAll('.deal-card')].filter((node) => {
        const box = node.getBoundingClientRect();
        return box.top < window.innerHeight && box.bottom > 0;
      }).length,
      cardParts,
      hero: within(document.querySelector('.spotlight')),
      leaderboard: within(document.querySelector('.leaderboard')),
      heat: within(document.querySelector('.heat-strip')),
      deck: within(document.querySelector('.control-deck')),
      modalParts: ['.sheet', '.figures', '.sheet-chart', '.fact-grid', '.retailer-link', '.breakdown-list', '.rail-compare']
        .map((selector) => ({ selector, visible: within(document.querySelector(selector)) })),
    };
  })()`);
  const minimumCards = name === '4-mobile.jpg' ? 1 : name === '2-filters.jpg' ? 4 : 4;
  assert(geometry.visibleCards >= minimumCards, `${name}: only ${geometry.visibleCards} cards in frame`);
  assert(name === '3-detail.jpg' || name === '4-mobile.jpg' || geometry.cardParts, `${name}: card details not all in frame`);
  if (name === '1-cover.jpg') {
    assert(geometry.hero && geometry.leaderboard && geometry.heat && geometry.deck, `${name}: signature section missing from frame`);
    assert(layout.leaderRows === 5 && layout.heatCells === 8, `${name}: leaderboard or heat strip incomplete`);
  }
  if (name === '3-detail.jpg') {
    assert(geometry.modalParts.every((part) => part.visible), `${name}: modal detail not visible ${JSON.stringify(geometry.modalParts)}`);
  }
  checkErrors(name);
  const result = await send('Page.captureScreenshot', {
    format: 'jpeg', quality: 82, fromSurface: true, captureBeyondViewport: false,
  });
  const buffer = Buffer.from(result.data, 'base64');
  const size = jpegSize(buffer);
  assert(size?.width === width && size.height === height, `${name}: captured ${size?.width}x${size?.height}, expected ${width}x${height}`);
  assert(buffer.length <= 262144, `${name}: ${buffer.length} bytes exceeds 256 KiB`);
  writeFileSync(join(shotsDir, name), buffer);
  console.log(`${name}: ${size.width}x${size.height}, ${buffer.length} bytes, ${layout.cards} cards`);
}

async function applyFilterState() {
  await evaluate(`(() => {
    const search = document.getElementById('search');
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
  })()`);
  const state = await evaluate(`({
    count: window.__desk.visible.length,
    state: window.__desk.state,
    focused: document.activeElement.id,
    activeChips: [...document.querySelectorAll('.chip-btn.is-active')].map((button) => button.textContent),
    sort: document.getElementById('sort').value,
  })`);
  assert(state.count === 4, `filter state should show 4 records, got ${state.count}`);
  assert(state.focused === 'search', 'search should hold focus');
  assert(state.sort === 'save', 'sort select should show Most dollars saved');
  assert(state.activeChips.includes('Phones') && state.activeChips.includes('Amazon'), 'chips should visibly toggle');
  console.log(`filters: ${state.count} records, ${JSON.stringify(state.state)}`);
}

async function verifyInteractions() {
  await setViewport(1280, 720);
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

  const sorts = { cut: 'd26', score: 'd26', save: 'd26', priceAsc: 'd10', priceDesc: 'd22', nameAsc: 'd01', nameDesc: 'd25' };
  for (const [sort, expected] of Object.entries(sorts)) {
    await evaluate(`(() => { const s = document.getElementById('sort'); s.value = '${sort}'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    assert((await read()).ids[0] === expected, `sort ${sort} starts with ${expected}`);
  }

  await evaluate(`document.querySelector('.leaderboard tbody tr').click()`);
  assert(await evaluate('window.__desk.isModalOpen()'), 'leaderboard row opens modal');
  await evaluate(`document.getElementById('sheet-close').click()`);
  assert(!(await evaluate('window.__desk.isModalOpen()')), 'close button dismisses modal');

  await evaluate(`document.querySelector('.spotlight').click()`);
  assert(await evaluate('window.__desk.isModalOpen()'), 'spotlight opens modal');
  await evaluate(`document.querySelector('[data-scrim]').click()`);
  assert(!(await evaluate('window.__desk.isModalOpen()')), 'scrim dismisses modal');

  await evaluate(`window.__desk.open('d26')`);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(100);
  assert(!(await evaluate('window.__desk.isModalOpen()')), 'Escape dismisses modal');

  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: '/', code: 'Slash', text: '/' });
  assert(await evaluate(`document.activeElement.id === 'search'`), 'slash focuses search');
  await evaluate(`window.__desk.reset()`);

  const csv = await evaluate(`window.__desk.exportText('csv')`);
  const json = JSON.parse(await evaluate(`window.__desk.exportText('json')`));
  assert(csv.startsWith('record,product,store') && csv.trim().split(/\r?\n/).length === 27, 'CSV export has header and 26 rows');
  assert(json.count === 26 && json.deals[0].verdict.label, 'JSON export has verdicts');

  const before = await evaluate('window.__desk.countdown().seconds');
  await sleep(1100);
  assert((await evaluate('window.__desk.countdown().seconds')) !== before, 'countdown ticks');

  await evaluate(`window.__desk.reset()`);
  assert(await evaluate(`document.getElementById('reset').disabled`), 'reset becomes disabled when clean');
  checkErrors('interactions');
  console.log('interactions: search, chips, slider, seven sorts, hero/leaderboard, modal, exports, countdown, reset verified');
}

async function run() {
  mkdirSync(shotsDir, { recursive: true });
  rmSync(profileDir, { recursive: true, force: true });
  server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', appDir], { cwd: repo, stdio: 'ignore' });
  await waitFor(base);
  chrome = spawn(chromeBin, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${profileDir}`,
    '--no-first-run', '--no-default-browser-check', '--window-size=1280,720', 'about:blank',
  ], { cwd: repo, stdio: 'ignore' });
  await waitFor(`http://127.0.0.1:${cdpPort}/json/version`);
  const version = await (await fetch(`http://127.0.0.1:${cdpPort}/json/version`)).json();
  const origin = `http://${new URL(version.webSocketDebuggerUrl).host}`;
  const target = await (await fetch(`${origin}/json/new?about:blank`, { method: 'PUT' })).json();
  socket = await new Promise((resolve, reject) => {
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    ws.addEventListener('open', () => resolve(ws), { once: true });
    ws.addEventListener('error', (event) => reject(event.error ?? new Error('WebSocket failed')), { once: true });
  });
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(String(event.data));
    if (message.id !== undefined && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      message.error ? reject(new Error(message.error.message)) : resolve(message.result);
    }
    if (message.method === 'Runtime.exceptionThrown') errors.push(`exception: ${message.params.exceptionDetails.text}`);
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      errors.push(`console: ${message.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' ')}`);
    }
    if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') errors.push(`log: ${message.params.entry.text}`);
    if (message.method === 'Network.requestWillBeSent') {
      const url = message.params.request.url;
      if (!url.startsWith(base) && !url.startsWith('data:') && !url.startsWith('about:')) externalRequests.push(url);
    }
  });
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Log.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });

  await verifyInteractions();

  await goto('#/');
  await evaluate('window.__desk.reset()');
  await capture('1-cover.jpg', 1280, 720);

  await applyFilterState();
  await capture('2-filters.jpg', 1280, 720, `(() => { window.scrollTo(0, document.querySelector('.control-deck').offsetTop - 8); })()`);

  await goto('#/deal/d26');
  assert(await evaluate('window.__desk.isModalOpen()'), 'detail screenshot needs modal open');
  await capture('3-detail.jpg', 1280, 720);

  await goto('#/');
  await evaluate('window.__desk.reset()');
  await capture('4-mobile.jpg', 390, 844, 'window.scrollTo(0, 360)', true);

  console.log(`screenshots directory: ${readdirSync(shotsDir).sort().join(', ')}`);
  checkErrors('final');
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
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
}
