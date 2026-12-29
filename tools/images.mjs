/**
 * Downloads the reference pictures listed in research/gallery.html that are not here yet. They belong to other people, so git leaves them out.
 * Usage: node tools/images.mjs [folder], where the folder is research/ unless given.
 */
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../research'), out = resolve(process.argv[2] ?? root);
const list = JSON.parse((await readFile(join(root, 'gallery.html'), 'utf8')).match(/const IMAGES = (\[[^]*?\n\]);/)[1]);
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000)), there = (f) => stat(f).then(() => true, () => false);
const bare = list.filter((i) => !i.url);
if (bare.length) throw new Error(`No url in the gallery for ${bare.map((i) => i.f).join(', ')}`);
const todo = [];
for (const i of list) if (!(await there(join(out, i.f)))) todo.push(i);
console.log(`${list.length - todo.length} of ${list.length} already here`);

const failed = [];
let done = 0, pause = Promise.resolve(), told = 0; // told: seconds we were asked to stay away, if that is too long to sit out
async function get({ f, url }) {
  for (let go = 1; ; go++) {
    await pause;
    let why, again = true;
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'ReferenceFetcher/1.0' }, signal: AbortSignal.timeout(30_000) });
      if (r.ok && r.headers.get('content-type')?.startsWith('image/')) {
        const file = join(out, f);
        await mkdir(dirname(file), { recursive: true });
        await writeFile(`${file}.part`, Buffer.from(await r.arrayBuffer()));
        await rename(`${file}.part`, file); // so that a broken download is never mistaken for a picture
        done++;
        return;
      }
      why = `${r.status} ${r.headers.get('content-type')}`; again = r.status === 429 || r.status >= 500;
      if (r.status === 429) {
        const s = Number(r.headers.get('retry-after')) || 4 * go;
        if (s > 30) { told = Math.max(told, s); return; }
        pause = wait(s); // everyone waits
      }
    } catch (e) { why = e.cause?.message ?? e.message; }
    if (!again || go === 5) { failed.push(`${f}: ${why}\n  ${url}`); return; }
    await wait(go);
  }
}
// A few at a time, to go easy on Wikimedia.
await Promise.all(Array.from({ length: 4 }, async () => { while (todo.length && !told) await get(todo.shift()); }));
console.log(`${done} downloaded, ${failed.length} failed`);
if (told) { console.error(`Wikimedia asks for a rest of ${Math.ceil(told / 60)} minutes. Run this again after that to fetch the others.`); process.exitCode = 1; }
if (failed.length) { console.error(failed.join('\n')); process.exitCode = 1; }
