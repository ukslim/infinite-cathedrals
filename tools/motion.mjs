// Films the nave while the camera moves, one exact frame at a time, as a visitor would see it. Still pictures say nothing about shimmer or blur.
//   npm run motion -- <outDir> name=path#salt[@share] ...      paths: walk, turn, zoom, glass, crossing, door, cloister, garden. share: how much of the full size is drawn, 0..1
// Writes name.mp4, with pictures of its middle and last frames. Then compares five pairs of frames with finished pictures of the same views:
// `error` is how far off a moving frame is, `shimmer` how much that changes from one frame to the next. Both are out of 255; smaller is better. Set ROOT to film another copy of the project.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const [out, ...jobs] = process.argv.slice(2), W = 1280, H = 720;
if (!jobs.length) { console.error('usage: npm run motion -- <outDir> name=path#salt[@share] ...'); process.exit(1); }
mkdirSync(out, { recursive: true });
const server = await createServer({ root: process.env.ROOT, server: { port: 0 }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
let failed = false;
for (const job of jobs) {
  const [, name, path, salt, share = '0.5'] = job.match(/^(\w[\w-]*)=(\w+)#([^@]+)(?:@(.+))?$/), page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('console', (m) => { if (m.type() === 'error') { failed = true; console.log(`[${name}] ${m.text().slice(0, 1500)}`); } });
  await page.goto(`${server.resolvedUrls.local[0]}?still#${salt}`); await page.waitForSelector('body.ready', { timeout: 30000 });
  const film = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '60', '-i', '-', '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', `${out}/${name}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  await page.evaluate(async ([path, share, W, H]) => {
    window.requestAnimationFrame = () => 0; await new Promise((r) => setTimeout(r, 300));
    const nave = window.nave, d = nave.d, c = nave.plan.cross, format = navigator.gpu.getPreferredCanvasFormat(), at = (eye, yaw, pitch, zoom = 1) => ({ eye, yaw, pitch, fov: 2 * Math.atan(0.554 / zoom) });
    const paths = {
      walk: (t) => at([-0.9 + 0.3 * t, -20 + 1.7 * t, 1.65], 0.25 - 0.2 * t, 0.12),
      turn: (t) => at([-0.9, -12, 1.65], -0.4 + 0.9 * t, 0.2),
      zoom: (t) => at([8.5, -12, 1.65], 0.05, 0.12, 6 ** t), // along a dusty shaft in the south aisle
      glass: (t) => at([-3, c.y - 1.6, 1.65], 1.42, 0.3, 6 ** t),
      crossing: (t) => at([-1.4, c.y - 9.5 + 1.7 * t, 1.65], 0.16 + 0.1 * t, 0.46),
      pavement: (t) => at([0.2, c.y + c.half + 2.5 + 1.4 * t, 1.65], 0.05 * t, -0.42), // over the small stones of the quire's floor
      door: (t) => at([c.gable - 1.2 + 1.7 * t, nave.plan.chapter.y - 0.2, 1.65], 1.5 + 0.1 * t, 0.1), // through the doorway of the chapter house, from one store of light to the next
      cloister: (t) => { const k = nave.plan.cloister; return at([k.x - k.half - k.wide * 0.42, k.y + 5 - 1.7 * t, 1.65], 2.9 + 0.1 * t, 0.06); }, // bars against a bright garden
      garden: (t) => { const k = nave.plan.cloister; return at([k.x + k.half * 0.55, k.y - k.half * 0.6 + 1.7 * t, 1.65], -1.2 + 0.9 * t, 0.3); },
    };
    const sun = { dir: [0.614, 0.4, 0.68], colour: [16.6, 14, 10.6], day: 1 };
    await nave.whole?.(at([-0.9, -20, 1.65], 0, 0.1), sun, W, H); // versions before this was there make everything first
    // The old way drew a smaller picture and let the browser stretch it; the new way always gives the full size.
    const own = 'share' in nave, w = own ? W : Math.round(W * share), h = own ? H : Math.round(H * share); if (own) nave.share = +share;
    const canvas = new OffscreenCanvas(w, h), context = canvas.getContext('webgpu'); context.configure({ device: d, format });
    window.shot = async (i, n) => {
      const look = paths[path](Math.max(0, i) / n);
      const target = context.getCurrentTexture(); nave.draw(target, look, sun); await d.queue.onSubmittedWorkDone();
      if (i < 0) return '';
      const full = new OffscreenCanvas(W, H), g = full.getContext('2d'); g.imageSmoothingQuality = 'medium'; g.drawImage(canvas, 0, 0, W, H);
      const b = new Uint8Array(await (await full.convertToBlob({ type: 'image/png' })).arrayBuffer()); let s = ''; for (let k = 0; k < b.length; k += 32768) s += String.fromCharCode(...b.subarray(k, k + 32768)); return btoa(s);
    };
    const small = (source) => { const c = new OffscreenCanvas(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'medium'; g.drawImage(source, 0, 0, W, H); const p = g.getImageData(0, 0, W, H).data, l = new Float32Array(W * H); let sum = 0; for (let i = 0; i < l.length; i++) sum += l[i] = 0.3 * p[i * 4] + 0.59 * p[i * 4 + 1] + 0.11 * p[i * 4 + 2]; return l.map((x) => (x * 90 * l.length) / sum); }; // the same brightness for all
    const big = new OffscreenCanvas(W, H), still = big.getContext('webgpu'); still.configure({ device: d, format });
    window.score = async (n) => {
      let error = 0, shimmer = 0; const pairs = 5, wanted = [];
      for (let k = 0; k < pairs; k++) for (const i of [Math.round(((k + 1) / (pairs + 1)) * n), Math.round(((k + 1) / (pairs + 1)) * n) + 1]) wanted.push(i);
      const seen = []; for (let i = -12; i <= n; i++) { nave.draw(context.getCurrentTexture(), paths[path](Math.max(0, i) / n), sun); await d.queue.onSubmittedWorkDone(); if (wanted.includes(i)) seen.push(small(canvas)); }
      if (own) nave.share = 1;
      for (let k = 0; k < pairs; k++) { const off = []; for (const j of [0, 1]) { for (let i = 0; i < 40; i++) { nave.draw(still.getCurrentTexture(), paths[path](wanted[k * 2 + j] / n), sun); await d.queue.onSubmittedWorkDone(); } const r = small(big); off.push(seen[k * 2 + j].map((x, i) => x - r[i])); }
        let a = 0, b = 0; for (let i = 0; i < off[0].length; i++) { a += off[0][i] ** 2; b += (off[1][i] - off[0][i]) ** 2; } error += Math.sqrt(a / off[0].length) / pairs; shimmer += Math.sqrt(b / off[0].length) / pairs; }
      return `error ${error.toFixed(2)}, shimmer ${shimmer.toFixed(2)}`;
    };
    for (let i = 0; i < 330; i++) await window.shot(-1, 1); // long enough for the bounced light to settle
  }, [path, share, W, H]);
  const N = 60; let last;
  for (let i = 0; i < N; i++) { last = Buffer.from(await page.evaluate(([i, n]) => window.shot(i, n), [i, N]), 'base64'); film.stdin.write(last); if (i === N / 2) writeFileSync(`${out}/${name}-mid.png`, last); }
  film.stdin.end(); await new Promise((r) => film.on('close', r)); writeFileSync(`${out}/${name}-last.png`, last);
  console.log(name, await page.evaluate((n) => window.score(n), N)); await page.close();
}
await browser.close(); await server.close(); process.exit(failed ? 1 : 0);
