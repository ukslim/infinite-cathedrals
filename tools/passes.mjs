// Where the time in a frame of the nave goes, pass by pass, from the GPU's own clock. Usage: npm run passes [-- WxH@share]
// Shows the quickest of 20 frames for each pass, which another program using the GPU disturbs least. The first pass of the picture
// is named after what it draws first, and the bounced light 'gather'.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const [size = '1920x1080@0.5'] = process.argv.slice(2);
const server = await createServer({ server: { port: 0, forwardConsole: false }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-webgpu-developer-features'] });
const watchdog = setTimeout(() => { console.error('Gave up after 50 s'); process.exit(1); }, 50000);
const page = await browser.newPage();
page.on('console', (m) => { if (m.type() === 'error') { console.error(m.text().slice(0, 1500)); process.exit(1); } });
await page.goto(`${server.resolvedUrls.local[0]}?still#wells`);
await page.waitForSelector('body.ready');
const rows = await page.evaluate(async (size) => {
  window.requestAnimationFrame = () => 0;
  await new Promise((r) => setTimeout(r, 400));
  const [w, h, share] = size.split(/[x@]/).map(Number), nave = window.nave, d = nave.d, target = d.createTexture({ size: [w, h], format: navigator.gpu.getPreferredCanvasFormat(), usage: GPUTextureUsage.RENDER_ATTACHMENT });
  const sun = { dir: [0.62, -0.28, 0.73], colour: [16, 13, 10], day: 1 }, N = 64; await nave.whole({ eye: [-0.9, -24, 1.65], yaw: 0.03, pitch: 0.1, fov: 1.01 }, sun, w, h);
  const set = d.createQuerySet({ type: 'timestamp', count: N }), raw = d.createBuffer({ size: N * 8, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC });
  let names = [], on = false;
  const make = d.createCommandEncoder.bind(d);
  d.createCommandEncoder = () => {
    const enc = make();
    if (!on) return enc;
    for (const kind of ['beginRenderPass', 'beginComputePass']) {
      const begin = enc[kind].bind(enc);
      enc[kind] = (o = {}) => {
        const i = names.length; names.push('?');
        const pass = begin({ ...o, timestampWrites: { querySet: set, beginningOfPassWriteIndex: i * 2, endOfPassWriteIndex: i * 2 + 1 } }), pipe = pass.setPipeline.bind(pass);
        pass.setPipeline = (p) => { if (names[i] === '?') names[i] = p.label; pipe(p); };
        return pass;
      };
    }
    return enc;
  };
  const out = {};
  for (const [name, look] of Object.entries({ nave: { eye: [-0.9, -24, 1.65], yaw: 0.03, pitch: 0.1, fov: 1.01 }, 'vault 13x': { eye: [0.6, -5.2, 1.65], yaw: -0.1, pitch: 1.28, fov: 0.085 } })) {
    for (let i = 0; i < 40; i++) { nave.draw(target, look, sun); await d.queue.onSubmittedWorkDone(); if (!nave.carvings.waiting) break; }
    on = true; nave.share = share || 1;
    for (let k = 0; k < 20; k++) {
      names = []; nave.draw(target, { ...look, yaw: look.yaw + k * 1e-4 }, sun);
      const back = d.createBuffer({ size: N * 8, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }), enc = make();
      enc.resolveQuerySet(set, 0, names.length * 2, raw, 0); enc.copyBufferToBuffer(raw, 0, back, 0, N * 8); d.queue.submit([enc.finish()]);
      await back.mapAsync(GPUMapMode.READ);
      const t = new BigUint64Array(back.getMappedRange()), sum = {};
      // Passes overlap on the GPU, so count what each adds after everything before it has finished.
      let done = t[0], first = t[0];
      names.forEach((n, i) => { const end = t[i * 2 + 1]; if (end > done) { sum[n] = (sum[n] ?? 0) + Number(end - done) / 1e6; done = end; } });
      sum['whole frame'] = Number(done - first) / 1e6;
      for (const [n, ms] of Object.entries(sum)) { out[n] ??= {}; out[n][name] = +Math.min(out[n][name] ?? Infinity, ms).toFixed(2); }
      back.destroy();
    }
    on = false;
  }
  return out;
}, size);
console.table(rows);
clearTimeout(watchdog);
await browser.close(); await server.close(); process.exit(0);
