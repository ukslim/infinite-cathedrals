// Runs from the crossing to the chapter house, far down the nave and back again, on an imitation phone whose workers are SLOW times slower (4). Usage: npm run roam [-- salt]. Takes about a minute.
// Fails if the visitor is ever held up at a door because a room is not there yet, if a view chosen with a button never comes, or if the rooms far away are not taken down to save memory.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const SLOW = Number(process.env.SLOW ?? 4), salt = process.argv[2] ?? 'york', server = await createServer({ server: { port: 0 }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] }), page = await browser.newPage({ viewport: { width: 390, height: 700 } });
let bad = 0; const watchdog = setTimeout(() => { console.error('Gave up after 100 s'); process.exit(1); }, 100000);
page.on('pageerror', (e) => { bad++; console.error(e.message); }); page.on('console', (m) => { if (m.type() === 'error') { bad++; console.error(m.text().slice(0, 600)); } else if (m.text().startsWith('>')) { bad += /HELD/.test(m.text()) ? 1 : 0; console.log(m.text().slice(2)); } });
await page.addInitScript((rate) => { const Fast = Worker; window.Worker = class extends Fast { postMessage(...x) { this.sent = performance.now(); super.postMessage(...x); } set onmessage(f) { super.onmessage = (e) => setTimeout(() => f(e), (performance.now() - this.sent) * (rate - 1)); } }; }, SLOW);
await page.goto(`${server.resolvedUrls.local[0]}?lean&view=crossing#${encodeURIComponent(salt)}`); await page.waitForSelector('body.ready', { timeout: 60000 });
const { full, less } = await page.evaluate(async () => {
  const { plan: p, lights } = window.nave, c = p.cross, h = p.chapter, t0 = performance.now(), wait = (ms) => new Promise((r) => setTimeout(r, ms)), key = (k, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k }));
  const at = () => { const q = new URLSearchParams(window.where().split('#')[0]); return ['x', 'y', 'yaw'].map((k) => Number(q.get(k))); }, stone = () => Object.values(window.nave.stones).filter(Boolean).reduce((t, m) => t + m.vertices.size + m.index.size, 0) / 1e6;
  const note = (what) => console.log(`> ${((performance.now() - t0) / 1000).toFixed(1).padStart(5)} s  ${what.padEnd(34)} ${stone().toFixed(0).padStart(4)} MB of stone  ${Object.entries(lights).map(([k, l]) => `${k} ${l.state}`).join(', ')}`);
  /** Run there, steering with the turning keys as a person would. */
  const run = async (name, x1, y1) => {
    let stuck = 0, [x, y] = at(); key('w', true); key('shift', true);
    for (let i = 0; i < 1500; i++) { const [a, b, yaw] = at(); if (Math.hypot(x1 - a, y1 - b) < 0.5) break; const off = (((Math.atan2(x1 - a, y1 - b) * 180) / Math.PI - yaw + 540) % 360) - 180; key('q', off < -3); key('e', off > 3); if (i && Math.hypot(a - x, b - y) < 0.002) stuck++; [x, y] = [a, b]; await wait(16); }
    for (const k of ['w', 'shift', 'q', 'e']) key(k, false); note(`${name}${stuck > 30 ? `, HELD UP ${(stuck / 60).toFixed(1)} s` : ''}`);
  };
  const south = [c.gable - 1.6, c.y], middle = [1.5, c.y], arch = [0.2, c.y - c.half - 2], inside = [h.x - h.wall + 1.5, h.y];
  note('start'); await run('at the door', ...south); await run('in the chapter house', ...inside); await wait(2000); const full = stone();
  await run('back at the door', ...south); await run('crossing', ...middle); await run('end of the nave', ...arch); await run('far down the nave', 0.2, c.y - 32); await wait(400); const less = stone();
  await run('end of the nave', ...arch); await run('crossing', ...middle); await run('at the door', ...south); await run('in the chapter house again', ...inside); return { full, less };
});
// Then by the buttons: from the far end of the nave straight into the garden, which is not there.
for (const view of ['nave', 'garden']) {
  await page.evaluate((v) => document.querySelector(`#views [data-view="${v}"]`).click(), view); await page.waitForTimeout(500); const t0 = Date.now();
  await page.waitForFunction((v) => window.nave.ready && document.body.classList.contains('ready') && (v !== 'nave' || window.nave.lights.walk.state === 'cold'), view, { timeout: 25000 }).then(() => console.log(`${view} there after ${((Date.now() - t0) / 1000 + 0.5).toFixed(1)} s`), () => { bad++; console.error(`Waited for ever for the ${view}`); });
}
console.log(`${full.toFixed(0)} MB of stone with the chapter house and the cloister, ${less.toFixed(0)} without`); if (less > full * 0.8) { bad++; console.error('The rooms far away were not taken down'); }
clearTimeout(watchdog); await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
