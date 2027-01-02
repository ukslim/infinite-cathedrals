// Checks that leaving out hidden parts, and using plainer shaders far from the crossing, never changes the picture: settles a view, draws everything instead, and compares. Usage: npm run hidden [-- <dir for the pictures if one fails>]
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const jobs = ['view=scissor arches&time=1#ely', 'view=transept&time=1#norwich', 'view=colours&time=1#salisbury', 'view=colours&time=1#wells', 'view=ceiling&time=1#truro', 'view=ceiling&time=1#16', 'view=angels&time=1#16', 'view=tree of Jesse&time=1#1', 'view=tree of Jesse&time=1#chester', 'view=kneeling couple&time=1#wells', 'view=bust&time=1#york', 'view=mourner&time=1#ely', 'view=shrine&time=1#ripon', 'view=shrine&time=1#3', 'view=carved head&zoom=2&time=1#ely', 'view=carved head&zoom=2&time=1#york', 'view=clock&time=1#hexham', 'view=clock&time=1#ely', 'view=pulpit&time=1#ely', 'view=pulpit&time=1#salisbury', 'view=lectern&time=1#lincoln', 'view=altarpiece&time=1#salisbury', 'view=altarpiece&time=1#ely', 'view=cloister#selby', 'view=garden#durham', 'view=chapter house&yaw=-75&pitch=5&time=1#ripon', 'view=walled-up door&time=1#lincoln', 'view=burned stone&time=1#ely', 'view=chantry chapel&time=1#york', 'view=chantry altar&time=1#ripon', 'view=transept&time=1#truro', 'view=canopied tomb&time=1#york', 'view=canopied tomb&time=1#ely', 'view=brass&time=1#norwich', 'view=christopher&time=1#8', 'view=painted pier&time=1#durham', 'view=pavement&time=1#lincoln', 'view=pavement&time=1#norwich', 'view=font&time=1#york', 'view=font&time=1#norwich', 'view=font&time=1#3', 'view=saints&time=1#hexham', 'view=altar&time=1#ely', 'view=altar&time=1#wells', 'view=altar&time=1#york', 'view=quire&time=1&pitch=2#york', 'view=quire&time=1&pitch=2#wells', 'view=sculpture&time=1#exeter', 'view=sculpture&time=1#norwich', 'view=sculpture&time=1#york', 'view=throne&time=1#york', 'view=throne&time=1#h', 'view=nave#wells', 'view=crossing#salt 3', 'x=12&y=31&yaw=-60&pitch=8#wells', 'x=9&y=-10&yaw=20&pitch=10#salt 7', 'x=2&y=43&yaw=200&pitch=10&hour=14#wells', 'view=organ#ely', 'view=altar&yaw=170#york', 'view=chapter house#8', 'view=chapter house#york', 'view=chapter house&yaw=-86&pitch=2#york', 'x=16&y=34.2&yaw=86&pitch=2#york', 'view=chapter house#lincoln', 'view=chapter house&yaw=-86&pitch=2#lincoln', 'view=chapter house&yaw=-86&pitch=2#wells', 'x=15&y=30.6&yaw=84&pitch=2#wells', 'view=garden#york', 'view=cloister#8', 'x=23.8&y=32.1&yaw=184&pitch=2#wells', 'x=23.8&y=24&yaw=2&pitch=2#wells', 'view=lady chapel#wells', 'x=1&y=75&yaw=184&pitch=8#wells', 'x=0.4&y=57.8&yaw=0&pitch=4#york', 'x=8.4&y=44&yaw=0&pitch=4#ely'];
const server = await createServer({ server: { port: 0 }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
let failed = false;
const one = async (job) => {
  const [query, salt] = job.split('#'), page = await browser.newPage({ viewport: { width: 640, height: 480 } });
  page.on('pageerror', (e) => { failed = true; console.log(e.stack); });
  await page.goto(`${server.resolvedUrls.local[0]}?still&${query}#${salt}`); await page.waitForSelector('body.settled', { timeout: 30000 }); await page.waitForFunction(() => !nave.building, undefined, { timeout: 30000 });
  const shoot = async (all) => {
    const drawn = await page.evaluate(async (all) => { nave.showAll = all; nave.again(); await new Promise((r) => { const t = setInterval(() => { if (nave.settled) { clearInterval(t); r(); } }, 50); setTimeout(() => { clearInterval(t); r(); }, 12000); }); return { ...nave.drawn, settled: nave.settled }; }, all);
    return { drawn, png: (await page.screenshot()).toString('base64') };
  };
  const a = await shoot(false), b = await shoot(true), c = await shoot(false);
  // Two pictures taken alike show how much is only grain.
  const [diff, grain, where] = await page.evaluate(async (list) => {
    const px = await Promise.all(list.map(async (s) => { const i = new Image(); i.src = `data:image/png;base64,${s}`; await i.decode(); const c = new OffscreenCanvas(160, 120).getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(i, 0, 0, 160, 120); return c.getImageData(0, 0, 160, 120).data; }));
    let where; const most = [1, 2].map((k) => { let most = 0; px[0].forEach((v, i) => { const d = Math.abs(v - px[k][i]); if (d > most) { most = d; if (k === 1) where = [((i >> 2) % 160) * 4, Math.floor((i >> 2) / 160) * 4]; } }); return most; }); return [...most, where];
  }, [a.png, b.png, c.png]);
  if (diff > Math.max(10, 2 * grain)) { failed = true; if (process.argv[2]) { mkdirSync(process.argv[2], { recursive: true }); for (const [n, s] of Object.entries({ hidden: a, all: b, again: c })) writeFileSync(`${process.argv[2]}/${n}.png`, Buffer.from(s.png, 'base64')); } }
  console.log(`${job}: largest change ${diff} of 255 at ${where} (grain ${grain}); ${a.drawn.parts} of ${b.drawn.parts} parts on the screen, stone ${(a.drawn.triangles / 1e6).toFixed(2)} of ${(b.drawn.triangles / 1e6).toFixed(2)} M triangles, furnishings ${(a.drawn.furnishings / 1e3).toFixed(0)} of ${(b.drawn.furnishings / 1e3).toFixed(0)} k, carvings ${a.drawn.carvings} of ${b.drawn.carvings}${a.drawn.settled && b.drawn.settled ? '' : ' (not settled)'}`);
  await page.close();
};
const queue = jobs.filter((j) => j.includes(process.env.ONLY ?? '')); await Promise.all([0, 1, 2].map(async () => { while (queue.length) await one(queue.shift()).catch((e) => { failed = true; console.log(String(e)); }); }));
await browser.close(); await server.close(); process.exit(failed ? 1 : 0);
