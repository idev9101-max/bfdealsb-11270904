import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));
const appDir = join(repo, 'app');
const port = 18531;
const cdpPort = 19551;
const base = `http://127.0.0.1:${port}/`;
const chromeBin = process.env.CHROME_BIN ?? 'google-chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let socket;
let requestId = 0;
const pending = new Map();
const errors = [];

const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++requestId;
  pending.set(id, { resolve, reject });
  socket.send(JSON.stringify({ id, method, params }));
  setTimeout(() => {
    if (pending.has(id)) { pending.delete(id); reject(new Error(`timeout ${method}`)); }
  }, 10000);
});

async function evaluate(expression) {
  const out = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (out.exceptionDetails) throw new Error(out.exceptionDetails.text);
  return out.result.value;
}

async function waitFor(url) {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(url)).ok) return; } catch {}
    await sleep(100);
  }
  throw new Error(`not ready: ${url}`);
}

rmSync(join(repo, 'dev/.measure-profile'), { recursive: true, force: true });
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', appDir], { cwd: repo, stdio: 'ignore' });
await waitFor(base);
const chrome = spawn(chromeBin, ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${join(repo, 'dev/.measure-profile')}`, '--no-first-run', '--window-size=1280,720', 'about:blank'], { cwd: repo, stdio: 'ignore' });
await waitFor(`http://127.0.0.1:${cdpPort}/json/version`);
const version = await (await fetch(`http://127.0.0.1:${cdpPort}/json/version`)).json();
const origin = `http://${new URL(version.webSocketDebuggerUrl).host}`;
const target = await (await fetch(`${origin}/json/new?about:blank`, { method: 'PUT' })).json();
socket = await new Promise((resolve, reject) => {
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  ws.addEventListener('open', () => resolve(ws), { once: true });
  ws.addEventListener('error', (e) => reject(e.error), { once: true });
});
socket.addEventListener('message', (event) => {
  const msg = JSON.parse(String(event.data));
  if (msg.id !== undefined && pending.has(msg.id)) {
    const p = pending.get(msg.id); pending.delete(msg.id);
    msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result);
  }
  if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.text);
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push('console: ' + msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
});
await send('Runtime.enable');
await send('Page.enable');
await send('Network.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });
const width = Number(process.env.MEASURE_WIDTH ?? 1280);
const height = Number(process.env.MEASURE_HEIGHT ?? 720);
const mobile = process.env.MEASURE_MOBILE === '1';
await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile, screenWidth: width, screenHeight: height });
await send('Page.navigate', { url: `${base}?v=${Date.now()}${process.env.MEASURE_HASH ?? ''}` });
for (let i = 0; i < 100; i++) { if (await evaluate('window.__ready === true')) break; await sleep(100); }
await sleep(300);
const geometry = await evaluate(`(() => {
  const selectors = ['.wire', '.masthead', '.snapshot-bar', '.stats', '.lead', '.spotlight', '.leaderboard', '.heat-strip', '.control-deck', '.chip-groups', '.results-head', '.deal-grid', '.deal-card', '.method', '.footer'];
  const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), h: Math.round(r.height), w: Math.round(r.width) }; };
  return {
    viewport: { w: innerWidth, h: innerHeight, scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight },
    boxes: Object.fromEntries(selectors.map((s) => [s, rect(document.querySelector(s))])),
    cards: [...document.querySelectorAll('.deal-card')].slice(0, 6).map((c) => rect(c)),
    fonts: { body: getComputedStyle(document.body).fontFamily },
    parts: Object.fromEntries(['.spotlight-copy', '.spotlight-line', '.spotlight-cta', '.board-head', '.leaderboard table', '.board-foot', '.heat-label', '.wire-track'].map((s) => [s, rect(document.querySelector(s))])),
    cardParts: Object.fromEntries(['.card-top', '.card-title-row', '.card-meta', '.price-row', '.card-trace', '.card-voice', '.card-foot'].map((s) => { const el = document.querySelector('.deal-card ' + s); const r = el?.getBoundingClientRect(); const c = document.querySelector('.deal-card')?.getBoundingClientRect(); return [s, r ? { top: Math.round(r.top - c.top), bottom: Math.round(r.bottom - c.top), h: Math.round(r.height) } : null]; })),
    modalParts: Object.fromEntries(['.sheet', '.sheet-head', '.sheet-body', '.sheet-main', '.sheet-verdict', '.figures', '.sheet-chart', '.sheet-take', '.sheet-rail', '.breakdown-list', '.rail-compare', '.fact-grid', '.retailer-link'].map((s) => [s, rect(document.querySelector(s))])),
  };
})()`);
const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82, fromSurface: true, captureBeyondViewport: false });
mkdirSync(join(repo, 'dev'), { recursive: true });
writeFileSync(join(repo, 'dev/baseline.jpg'), Buffer.from(shot.data, 'base64'));
console.log(JSON.stringify({ geometry, errors }, null, 2));
socket.close();
chrome.kill('SIGKILL');
server.kill('SIGKILL');
await sleep(500);
