// How long a visitor waits, and for what. Usage: npm run load [-- salt …]. SLOW=4 makes the CPU that many times slower, about like a phone; LEAN=1 loads as a phone does, HANDS=2 with so many workers, CROWD=400 puts that many more things in the building. The graphics chip cannot be slowed, so a real phone takes longer than this.
// BUILT=1 times what `npm run build` made, as visitors get it. 'seen' is when the first picture shows, 'whole' when nothing is left to build, both in ms since the address was opened. 'worst' is the longest time the page was
// stuck between the two. Every row is a fresh browser page; Chrome keeps compiled shaders on disk, so a first visit is slower than this by whatever `shaders` takes then.
import { chromium } from 'playwright-core';
import { createServer, preview } from 'vite';

const salts = process.argv.slice(2), SLOW = Number(process.env.SLOW ?? 1), query = `?view=${process.env.VIEW ?? 'nave'}${process.env.LEAN ? '&lean' : ''}${process.env.HANDS ? `&hands=${process.env.HANDS}` : ''}${process.env.CROWD ? `&crowd=${process.env.CROWD}` : ''}`;
const root = process.env.ROOT ?? process.cwd(), server = process.env.BUILT ? await preview({ root, preview: { port: 4319 }, logLevel: 'error' }) : await createServer({ root, server: { port: 0, forwardConsole: false }, logLevel: 'error' });
if (!process.env.BUILT) await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-features=WebGPU'] });
const watchdog = setTimeout(() => { console.error('Gave up after 100 s'); process.exit(1); }, 100000), rows = {};
for (const salt of salts.length ? salts : ['wells', 'york']) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
  page.on('pageerror', (e) => console.error(e.message)); page.on('console', (m) => { if (m.type() === 'error') !/ERR_FAILED/.test(m.text()) && console.error(m.text().slice(0, 800)); });
  await page.addInitScript(() => { window.stuck = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.stuck.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); });
  await page.route(/gc\.zgo\.at|goatcounter/, (r) => r.abort()); // these are not visits
  if (SLOW > 1) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: SLOW });
  // Chrome slows only the page itself, so each answer from a worker is held back for as long as a slower one would have needed.
  if (SLOW > 1) await page.addInitScript((rate) => { const Fast = Worker; window.Worker = class extends Fast { postMessage(...x) { this.sent = performance.now(); super.postMessage(...x); } set onmessage(f) { super.onmessage = (e) => setTimeout(() => f(e), (performance.now() - this.sent) * (rate - 1)); } }; }, SLOW);
  await page.goto(`${server.resolvedUrls.local[0]}${query}#${salt}`);
  await page.waitForSelector('body.ready', { timeout: 90000 });
  const seen = await page.evaluate(() => performance.now());
  await page.waitForFunction(() => !window.nave.building, undefined, { timeout: 60000 }); // older versions build everything first
  rows[salt] = await page.evaluate(async (seen) => { const whole = performance.now(); await new Promise((r) => setTimeout(r, 300)); const { ms, triangles, ...parts } = window.made, after = window.stuck.filter(([at]) => at > seen); return { seen: Math.round(seen), whole: Math.round(whole), worst: Math.round(Math.max(0, ...after.map(([, t]) => t))), build: ms, ...Object.fromEntries(Object.entries(window.nave.ms).map(([k, v]) => [k, Math.round(v)])), ...parts }; }, seen);
  await page.close();
}
console.table(Object.fromEntries([...new Set(Object.values(rows).flatMap(Object.keys))].map((k) => [k, Object.fromEntries(Object.entries(rows).map(([s, r]) => [s, r[k]]))])));
clearTimeout(watchdog);
await browser.close(); await server.close(); process.exit(0);
