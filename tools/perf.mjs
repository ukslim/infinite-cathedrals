// Times a frame of the nave from several places, then the cutting of capitals at each grid size (ten salts). Usage: npm run perf [-- WxH@share ...]. SALT=york times another building, ONLY=walk leaves out the capitals, VIEW=altar times only views with that in their name, SET='{"depthFirst":false}' changes the renderer, CROWD=400 adds that many things.
// Frames follow one another with three under way at a time, as the camera walks, since that is what decides the frame rate. Timing them one by
// one misleads: the GPU slows its clock when it has little to do. Rows are places; columns are sizes, with the share of pixels shaded across and down.
// Says how busy the GPU already was (macOS only), since another program using it makes every figure here too high.
import { execSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const sizes = process.argv.length > 2 ? process.argv.slice(2) : ['1920x1080@0.5', '1920x1080@1', '3456x2160@0.5'];
const busy = () => { try { return execSync('ioreg -r -d 1 -c IOAccelerator', { encoding: 'utf8' }).match(/"Device Utilization %"=(\d+)/)?.[1]; } catch { return undefined; } };
const before = busy();
const server = await createServer({ server: { port: 0, forwardConsole: false }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
const watchdog = setTimeout(() => { console.error('Gave up after 80 s'); process.exit(1); }, 80000);
const page = await browser.newPage();
page.on('pageerror', (e) => console.log(e.stack));
page.on('console', (m) => { if (m.type() === 'error') { console.error(`The page failed, so no times: ${m.text().slice(0, 1500)}`); process.exit(1); } });
await page.goto(`${server.resolvedUrls.local[0]}?still${process.env.CROWD ? `&crowd=${process.env.CROWD}` : ''}#${encodeURIComponent(process.env.SALT ?? 'wells')}`);
await page.waitForSelector('body.ready');
const frames = await page.evaluate(async ([sizes, settings, only]) => {
  window.requestAnimationFrame = () => 0; // stop the page's own drawing
  await new Promise((r) => setTimeout(r, 400));
  const nave = window.nave, d = nave.d, y = nave.plan.cross.y, sun = { dir: [0.614, 0.4, 0.68], colour: [16.6, 14, 10.6], day: 1 }, out = {}, at = (x, y, yaw, pitch, zoom = 1) => ({ eye: [x, y, 1.65], yaw, pitch, fov: 2 * Math.atan(0.554 / zoom) });
  const k = nave.plan.cloister, views = { 'down the nave': (t) => at(-0.9, -24 + 1.7 * t, 0.03, 0.1), crossing: (t) => at(-1.4, y - 9.5 + 1.7 * t, 0.16, 0.46), transept: (t) => at(-3 + 1.7 * t, y - 1.6, 1.48, 0.22), aisle: (t) => at(8.5, -12 + 1.7 * t, 0.05, 0.1), ...(k && { cloister: (t) => at(k.x - k.half - k.wide * 0.42, k.y + 5 - 1.7 * t, 2.9, 0.06), garden: (t) => at(k.x + k.half * 0.55, k.y - k.half * 0.6 + 1.7 * t, -0.7, 0.3) }), screen: (t) => at(-0.9 + 1.2 * t, y - 2.6, 0.1, 0.18), 'screen, 4x': (t) => at(-2.2 + 0.5 * t, y + 1.4, 0.08, 0.42, 4), 'boss, 13x': (t) => at(0.6 + 0.05 * t, -5.2, -0.1, 1.28, 13) };
  // The rest from where the view buttons stand, with a step to one side.
  const spots = nave.works.furniture.spots, from = (name, zoom = 1) => { const s = spots[name]; if (!s) return; const [x, y] = s.from, v = [s.at[0] - x, s.at[1] - y, s.at[2] - 1.65], yaw = Math.atan2(v[0], v[1]), side = [Math.cos(yaw), -Math.sin(yaw)]; views[zoom > 1 ? `${name}, ${zoom}x` : name] = (t) => at(x + side[0] * t * 0.5, y + side[1] * t * 0.5, yaw, Math.atan2(v[2], Math.hypot(v[0], v[1])), zoom); };
  for (const n of ['stalls', 'altar', 'throne', 'chapter house', 'lady chapel', 'chantry chapel', 'canopied tomb', 'christopher']) from(n); from('window', 4);
  if (only) for (const n of Object.keys(views)) if (!n.includes(only)) delete views[n];
  Object.assign(nave, settings); await nave.whole?.(at(-0.9, -24, 0.03, 0.1), sun, 1000, 700);
  for (const s of sizes) {
    const [w, h, share] = s.split(/[x@]/).map(Number), target = d.createTexture({ size: [w, h], format: navigator.gpu.getPreferredCanvasFormat(), usage: GPUTextureUsage.RENDER_ATTACHMENT });
    for (const [name, look] of Object.entries(views)) { nave.share = share || 1;
      for (let i = 0; i < 40; i++) { nave.draw(target, look(0), sun); await d.queue.onSubmittedWorkDone(); if (i > 4 && !nave.carvings.waiting) break; }
      nave.rounds = { bay: 999, cross: 999, aside: 999, walk: 999 }; // bounced light is only gathered for a few seconds after the sun moves
      const flying = []; let cpu = 0; const go = async (n) => { for (let i = 0; i < n; i++) { const t = performance.now(); nave.draw(target, look(i / 60), sun); cpu += performance.now() - t; flying.push(d.queue.onSubmittedWorkDone()); if (flying.length > 2) await flying.shift(); } await Promise.all(flying.splice(0)); };
      await go(12); cpu = 0; const t = performance.now(); await go(36); out[name] ??= {}; out[name][s] = +((performance.now() - t) / 36).toFixed(1); out[name]['of that, CPU'] = +(cpu / 36).toFixed(1);
    }
    target.destroy();
  }
  return out;
}, [sizes, JSON.parse(process.env.SET ?? '{}'), process.env.VIEW ?? '']);
console.log('Milliseconds a frame, walking:');
console.table(frames);
if (process.env.ONLY === 'walk') { console.log(`GPU ${before}% busy before`); clearTimeout(watchdog); await browser.close(); await server.close(); process.exit(0); }
await page.goto(`${server.resolvedUrls.local[0]}capital.html?still#perf`);
await page.waitForSelector('body.ready');
const rows = await page.evaluate(async () => {
  const { growCapital } = await import('/src/capital.ts'), { Baker, LEVELS } = await import('/src/bake.ts');
  const adapter = await navigator.gpu.requestAdapter(), big = Math.min(adapter.limits.maxStorageBufferBindingSize, 256 << 20);
  const device = await adapter.requestDevice({ requiredLimits: { maxStorageBufferBindingSize: big, maxBufferSize: big } }), baker = await Baker.create(device), out = [];
  await baker.cut(growCapital('warm up'), 64);
  const run = async (name, f) => {
    const ms = [], size = [];
    for (let i = 0; i < 10; i++) { const [t, n] = await f(growCapital(`perf ${i}`)); ms.push(t); size.push(n); }
    ms.sort((a, b) => a - b); size.sort((a, b) => a - b);
    out.push({ what: name, 'median ms': +((ms[4] + ms[5]) / 2).toFixed(1), 'best ms': +ms[0].toFixed(1), 'worst ms': +ms[9].toFixed(1), 'median triangles': size[5] || '' });
  };
  for (const n of LEVELS) await run(`mesh, ${n} grid`, async (c) => { const x = await baker.cut(c, n); x.vertices.destroy(); x.index.destroy(); return [x.ms, x.indexCount / 3]; });
  for (const n of [96, 160]) await run(`shade, ${n} grid`, async (c) => { const x = await baker.shade(c, n); x.texture.destroy(); return [x.ms, 0]; });
  return out;
});
console.log(`GPU use before starting: ${before ?? 'unknown'}%${Number(before) > 20 ? '. Something else is using it, so these times run high.' : ''}`);
console.table(rows);
clearTimeout(watchdog);
await browser.close();
await server.close();
process.exit(0);
