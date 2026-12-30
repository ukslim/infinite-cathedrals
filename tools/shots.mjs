// Screenshots for visual checks. Usage: npm run shots -- <outDir> name=query#salt[@WxH] ...
//   npm run shots -- /tmp/out "nave=view=nave#wells" "boss=view=boss&hour=14#wells@1600x900"
//   npm run shots -- /tmp/out "nine=page=capital&nine#wells@1500x1500"
// Starts its own dev server and uses the installed Chrome. Prints what the page measured. Shader errors only show up here.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const [out, ...jobs] = process.argv.slice(2);
if (!out || !jobs.length) { console.error('usage: npm run shots -- <outDir> name=query#salt[@WxH] ...'); process.exit(1); }
mkdirSync(out, { recursive: true });
const server = await createServer({ server: { port: 0 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
let failed = false;
const one = async (job) => {
  const i = job.indexOf('='), name = job.slice(0, i), [rest, size = '1000x1000'] = job.slice(i + 1).split('@'), [query, salt = 'wells'] = rest.split('#'), [width, height] = size.split('x').map(Number);
  let broken; const stop = new Promise((r) => { broken = r; }); // an error leaves nothing worth waiting for
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) { console.log(`[${name}] ${m.text().slice(0, 2500)}`); if (m.type() === 'error') { failed = true; broken(true); } } });
  page.on('pageerror', (e) => { failed = true; broken(true); console.log(`[${name}] ${e.stack}`); });
  const which = new URLSearchParams(query).get('page');
  await page.goto(`${server.resolvedUrls.local[0]}${which ? `${which}.html` : ''}?still&${query}#${salt}`);
  const bad = await Promise.race([stop, page.waitForSelector('body.ready', { timeout: 45000 }).then(() => false, () => { failed = true; console.log(`[${name}] never became ready`); return true; })]);
  if (bad) { await page.waitForTimeout(300); await page.close(); return; }
  if (which) await page.waitForTimeout(150);
  else await Promise.race([stop, page.waitForSelector('body.settled', { timeout: 15000 }).catch(() => console.log(`[${name}] still settling after 15 s`))]);
  console.log(name, JSON.stringify(await page.evaluate(() => window.made)), await page.evaluate(() => document.getElementById('stats').textContent));
  await page.screenshot({ path: `${out}/${name}.png` });
  await page.close();
};
// Three at a time, so timings printed here run high: use `npm run perf` for those.
const queue = [...jobs];
await Promise.all([0, 1, 2].map(async () => { while (queue.length) await one(queue.shift()); }));
await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
