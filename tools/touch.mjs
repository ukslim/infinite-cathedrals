// Checks the page on an imitation phone, whose graphics chip has only what WebGPU promises, and says how much memory it takes. Then the thumb sticks, with real touches: both sticks at once, a pinch, the menu, and a keyboard being found. Usage: npm run touch -- <outDir>
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const out = process.argv[2]; if (!out) { console.error('usage: npm run touch -- <outDir>'); process.exit(1); } mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: 0 }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
let failed = false; const check = (name, ok, more = '') => { if (!ok) failed = true; console.log(`${ok ? 'ok    ' : 'FAILED'} ${name} ${more}`); };
const context = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), page = await context.newPage(), wire = await context.newCDPSession(page);
page.on('pageerror', (e) => check('no errors', false, e.stack));
let told = 0; page.on('console', (m) => { if (m.type() === 'error' && told++ < 3) check('no errors', false, m.text().slice(0, 900)); });
// The same second building every time (another with SEED=2), or its memory could not be compared.
await page.addInitScript((n) => { Math.random = () => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648; }; }, Number(process.env.SEED ?? 1));
await page.addInitScript(() => {
  Object.defineProperty(GPUSupportedLimits.prototype, 'maxStorageBufferBindingSize', { get: () => 134217728 }); Object.defineProperty(GPUSupportedLimits.prototype, 'maxBufferSize', { get: () => 268435456 });
  let now = 0; window.most = 0; const add = (n) => { now += n; window.most = Math.max(window.most, now); }, size = { depth16unorm: 2, rgba16float: 8, rgba32float: 16, r8unorm: 1 };
  const watch = (kind, bytes) => { const make = GPUDevice.prototype[kind]; GPUDevice.prototype[kind] = function (x) { const o = make.call(this, x), n = bytes(x), end = o.destroy.bind(o); let gone = false; add(n); o.destroy = () => { if (!gone) { gone = true; add(-n); } end(); }; return o; }; };
  watch('createBuffer', (x) => x.size); watch('createTexture', (x) => [...x.size].reduce((a, b) => a * b, 1) * (size[x.format] ?? 4) * ((x.mipLevelCount ?? 1) > 1 ? 4 / 3 : 1));
});
await page.goto(`${server.resolvedUrls.local[0]}#wells`); await page.waitForSelector('body.ready', { timeout: 50000 });
const where = async () => { const s = new URLSearchParams((await page.evaluate(() => window.where())).split('#')[0]); return Object.fromEntries([...s].map(([k, v]) => [k, Number(v)])); };
const middle = async (s) => { const b = await page.locator(s).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
/** Fingers go down at the first places, move to the last, and stay there for a while. */
const touch = async (paths, ms) => {
  const at = (k) => paths.map(([a, b], id) => ({ x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, id }));
  await wire.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) }); for (let i = 1; i <= 5; i++) await wire.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i / 5) });
  await page.waitForTimeout(ms); const held = await where(); await wire.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); return held;
};
const [L, R] = [await middle('#stroll'), await middle('#gaze')], by = ([x, y], dx, dy) => [[x, y], [x + dx, y + dy]], centre = [[195, 300], [195, 330]];
await page.waitForSelector('body.settled', { timeout: 40000 }); await page.screenshot({ path: `${out}/upright.png` });
const memory = async (when, most) => { const n = Math.round((await page.evaluate(() => window.most)) / 1e6); check(`memory ${when}`, n < most, `${n} MB at most`); };
await memory('for the first building', 1000);
let a = await where(), b = await touch([by(L, 0, -60)], 1500); check('left stick walks forwards', b.y - a.y > 1 && b.yaw === a.yaw, `${(b.y - a.y).toFixed(1)} m`);
a = await where(); await page.waitForTimeout(500); b = await where(); check('letting go stops', a.y === b.y);
b = await touch([by(R, 50, 0)], 900); check('right stick turns right, without walking', b.yaw - a.yaw > 5 && b.y === a.y, `${(b.yaw - a.yaw).toFixed(0)}°`);
a = await where(); b = await touch([by(R, 0, -50)], 700); check('and looks up', b.pitch - a.pitch > 3, `${(b.pitch - a.pitch).toFixed(0)}°`);
a = await where(); b = await touch([by(L, 0, 60), by(R, -50, 0)], 1200); check('both at once', b.yaw < a.yaw - 5 && Math.hypot(b.x - a.x, b.y - a.y) > 0.5);
a = await where(); b = await touch([[centre[0], [195, 200]], [centre[1], [195, 430]]], 800); check('a pinch zooms', b.zoom > 2, `${b.zoom}×`);
await page.touchscreen.tap(...(await middle('#menu'))); await page.waitForTimeout(500); await page.screenshot({ path: `${out}/menu.png` });
check('the menu opens', await page.evaluate(() => getComputedStyle(document.getElementById('panel')).opacity === '1'));
await page.locator('#past').tap(); check('the history opens', await page.locator('#story').isVisible()); await page.locator('#menu').tap(); check('and the menu button puts it away', !(await page.locator('#story').isVisible()));
await page.locator('[data-view=altar]').tap(); await page.waitForTimeout(600); check('choosing a view goes there and shuts the menu', (await where()).y > 30 && (await page.evaluate(() => document.body.classList.contains('quiet'))));
await page.setViewportSize({ width: 780, height: 360 }); await page.waitForTimeout(1500); await page.screenshot({ path: `${out}/sideways.png` });
await page.touchscreen.tap(...(await middle('#menu'))); await page.waitForTimeout(500); await page.screenshot({ path: `${out}/sideways-menu.png` });
await page.locator('#new').tap(); await page.waitForFunction(() => !document.body.classList.contains('ready')); await page.waitForSelector('body.ready', { timeout: 50000 }); await page.waitForTimeout(1500); await memory('after building another', 1100);
await page.keyboard.press('w'); check('a walking key puts the sticks away', !(await page.locator('#stroll').isVisible()) && (await page.locator('#panel').isVisible()));
await context.close();
const desk = await browser.newPage({ viewport: { width: 1000, height: 700 } }); await desk.goto(`${server.resolvedUrls.local[0]}#wells`); await desk.waitForSelector('body.ready', { timeout: 50000 }); check('a computer with a mouse has no sticks', !(await desk.locator('#stroll').isVisible()) && !(await desk.locator('#menu').isVisible()));
await browser.close(); await server.close(); process.exit(failed ? 1 : 0);
