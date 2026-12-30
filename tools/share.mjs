// Makes the picture shown where the site is shared, and the icons from public/favicon.svg. Usage: npm run share
// Needs Google Chrome, and ImageMagick for favicon.ico. Run it again when the building has come on.
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const VIEW = '?still&quiet&view=nave&hour=14#ely', svg = readFileSync('public/favicon.svg', 'utf8');
const server = await createServer({ server: { port: 0 }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(server.resolvedUrls.local[0] + VIEW); await page.waitForSelector('body.settled', { timeout: 50000 });
await page.evaluate(() => {
  const e = document.createElement('div'); e.textContent = 'Infinite Cathedrals';
  e.style.cssText = 'position:fixed;inset:auto 0 0;padding:130px 0 38px;text-align:center;font:400 92px/1 "Hoefler Text",Baskerville,Georgia,serif;color:#fff4dd;text-shadow:0 2px 18px #000a;background:linear-gradient(#0b0a0900,#0b0a09d9)';
  document.body.append(e);
});
await page.screenshot({ path: 'public/share.jpg', type: 'jpeg', quality: 88 });
await server.close();

/** `room`: how much of the picture the icon fills. A maskable icon may lose its corners, and Apple rounds them itself, so those fill the square with its colour. */
const icon = async (path, size, room = 1, full = false) => {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}body{display:grid;place-content:center;height:100vh;background:${full ? '#15120f' : 'transparent'}}svg{width:${size * room}px;height:${size * room}px;display:block}</style>${svg}`);
  await page.screenshot({ path, omitBackground: true });
};
await icon('public/icon-192.png', 192); await icon('public/icon-512.png', 512); await icon('public/icon-maskable-512.png', 512, 0.72, true); await icon('public/apple-touch-icon.png', 180, 0.9, true);
const small = [16, 32, 48].map((n) => `public/_${n}.png`);
for (const [i, n] of [16, 32, 48].entries()) await icon(small[i], n);
execFileSync('magick', [...small, 'public/favicon.ico']); small.forEach((f) => rmSync(f));
await browser.close();
process.exit(0);
