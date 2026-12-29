// Times a frame of the nave from several places, then the cutting of capitals at each grid size (ten salts). Usage: npm run perf
// Says how busy the GPU already was (macOS only), since another program using it makes every figure here too high.
import { execSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const busy = () => { try { return execSync('ioreg -r -d 1 -c IOAccelerator', { encoding: 'utf8' }).match(/"Device Utilization %"=(\d+)/)?.[1]; } catch { return undefined; } };
const before = busy();
const server = await createServer({ server: { port: 0, forwardConsole: false }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
const watchdog = setTimeout(() => { console.error('Gave up after 50 s'); process.exit(1); }, 50000);
const page = await browser.newPage();
page.on('pageerror', (e) => console.log(e.stack));
page.on('console', (m) => { if (m.type() === 'error') { console.error(`The page failed, so no times: ${m.text().slice(0, 1500)}`); process.exit(1); } });
await page.goto(`${server.resolvedUrls.local[0]}?still#wells`);
await page.waitForSelector('body.ready');
const frames = await page.evaluate(async () => {
  window.requestAnimationFrame = () => 0; // stop the page's own drawing
  await new Promise((r) => setTimeout(r, 400));
  const nave = window.nave, d = nave.d, target = d.createTexture({ size: [1920, 1080], format: navigator.gpu.getPreferredCanvasFormat(), usage: GPUTextureUsage.RENDER_ATTACHMENT }), out = [];
  const sun = { dir: [0.62, -0.28, 0.73], colour: [16, 13, 10], day: 1 };
  for (const [name, look] of Object.entries({
    'down the nave': { eye: [-0.9, -24, 1.65], yaw: 0.03, pitch: 0.1, fov: 1.01 }, 'floor': { eye: [-2.6, -7, 1.65], yaw: 0.4, pitch: -0.3, fov: 1.01 },
    'vault, 13x': { eye: [0.6, -5.2, 1.65], yaw: -0.1, pitch: 1.28, fov: 0.085 }, 'aisle': { eye: [-8.4, -9, 1.65], yaw: 0.04, pitch: 0.07, fov: 1.01 },
    'crossing': { eye: [-1.4, nave.plan.cross.y - 9.5, 1.65], yaw: 0.16, pitch: 0.46, fov: 1.01 }, 'transept': { eye: [-3, nave.plan.cross.y - 1.6, 1.65], yaw: 1.48, pitch: 0.22, fov: 1.01 },
  })) {
    for (let i = 0; i < 40; i++) { nave.draw(target, look, sun); await d.queue.onSubmittedWorkDone(); if (!nave.carvings.waiting) break; }
    const ms = [];
    for (let i = 0; i < 16; i++) { const t = performance.now(); nave.draw(target, { ...look, yaw: look.yaw + i * 1e-4 }, sun); await d.queue.onSubmittedWorkDone(); ms.push(performance.now() - t); }
    ms.sort((a, b) => a - b);
    out.push({ 'frame at 1920x1080': name, 'median ms': +ms[8].toFixed(1), 'best ms': +ms[0].toFixed(1), 'worst ms': +ms[15].toFixed(1), carvings: nave.carvings.all.length, 'still waiting': nave.carvings.waiting });
  }
  return out;
});
console.table(frames);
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
