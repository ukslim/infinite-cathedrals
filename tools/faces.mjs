// Packs a head and a hand from MakeHuman, with the shapes that change them, into src/people/shapes.ts. Needed only to add a shape.
// They are MakeHuman's own base mesh and targets, which its makers gave to everyone (CC0): https://github.com/makehumancommunity/makehuman, LICENSE.ASSETS.md.
// Usage: node tools/faces.mjs <a copy of that repository>. It wants makehuman/data/3dobjs/base.obj, and in makehuman/data/targets: macrodetails, expression, head, nose, chin, cheek, mouth and eyes.
import { readFileSync, writeFileSync } from 'node:fs';

const root = `${process.argv[2]}/makehuman/data/`, V = [], groups = {}; let name = '';
for (const l of readFileSync(`${root}3dobjs/base.obj`, 'utf8').split('\n')) {
  if (l.startsWith('v ')) V.push(l.split(/\s+/).slice(1, 4).map(Number)); else if (l.startsWith('g ')) name = l.slice(2).trim(); else if (l.startsWith('f ')) (groups[name] ??= []).push(l.trim().split(/\s+/).slice(1).map((x) => parseInt(x) - 1));
}
const target = (path) => { const d = new Map(); for (const l of readFileSync(`${root}targets/${path}.target`, 'utf8').split('\n')) { const [i, x, y, z] = l.split(/\s+/); if (/^\d+$/.test(i)) d.set(+i, [+x, +y, +z]); } return d; };
/** Some targets added together, each with a weight. */
const sum = (...list) => { const s = V.map(() => [0, 0, 0]); for (const [path, k = 1] of list) for (const [i, d] of target(path)) for (let c = 0; c < 3; c++) s[i][c] += d[c] * k; return s; };
const macro = (who, build) => [[`macrodetails/caucasian-${who}`], [`macrodetails/universal-${who}-${build}`]], both = (path) => [[path.replace('#', 'left')], [path.replace('#', 'right')]], pair = (path) => [[path.replace('#', 'l')], [path.replace('#', 'r')]];
const plain = 'averagemuscle-averageweight', man = sum(...macro('male-young', plain)), than = (s) => s.map((d, i) => d.map((v, c) => v - man[i][c])), unit = 'expression/units/caucasian/';
const shapes = {
  aged: than(sum(...macro('male-old', plain))), woman: than(sum(...macro('female-young', plain))), crone: than(sum(...macro('female-old', plain))), thin: than(sum(...macro('male-young', 'averagemuscle-minweight'))), stout: than(sum(...macro('male-young', 'averagemuscle-maxweight'))),
  shut: sum(...both(`${unit}eye-#-closure`)), grieving: sum(...both(`${unit}eyebrows-#-inner-up`)), stern: sum(...both(`${unit}eyebrows-#-down`)), smiling: sum([`${unit}mouth-corner-puller`]), sad: sum([`${unit}mouth-depression`]), parted: sum([`${unit}mouth-parling`]),
  oval: sum(['head/head-oval']), square: sum(['head/head-square']), narrow: sum(['head/head-scale-horiz-decr']), long: sum(['head/head-scale-vert-incr']),
  hump: sum(['nose/nose-hump-incr']), beak: sum(['nose/nose-point-down']), broad: sum(['nose/nose-scale-horiz-incr']), nosy: sum(['nose/nose-scale-vert-incr']), snub: sum(['nose/nose-point-up']),
  chin: sum(['chin/chin-prominent-incr']), jaw: sum(['chin/chin-width-incr']), deep: sum(['chin/chin-height-incr']), bones: sum(...pair('cheek/#-cheek-bones-incr')), hollow: sum(...pair('cheek/#-cheek-inner-decr')),
  lips: sum(['mouth/mouth-lowerlip-volume-incr'], ['mouth/mouth-upperlip-volume-incr']), wide: sum(['mouth/mouth-scale-horiz-incr']), eyes: sum(...pair('eyes/#-eye-scale-incr')), close: sum(...pair('eyes/#-eye-trans-in')), bags: sum(...pair('eyes/#-eye-bag-incr')),
};
const at = V.map((p, i) => p.map((v, c) => v + man[i][c])), sub = (a, b) => a.map((v, c) => v - b[c]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Only what shows from outside: not the inside of the mouth or the back of the eyes. */
const shown = (faces, extra) => {
  const tris = [...faces, ...extra].flatMap((f) => [[f[0], f[1], f[2]], [f[0], f[2], f[3]]]).map((t) => { const [a, b, c] = t.map((i) => at[i]); return [a, sub(b, a), sub(c, a)]; });
  const ways = []; for (let i = 0; i < 26; i++) { const y = 0.9 - (1.8 * (i + 0.5)) / 26, a = i * 2.39996, r = Math.sqrt(1 - y * y); ways.push([r * Math.cos(a), y, r * Math.sin(a)]); }
  const clear = (o, d) => { for (const [a, e, f] of tris) { const h = cross(d, f), k = dot(e, h); if (Math.abs(k) < 1e-12) continue; const s = sub(o, a), u = dot(s, h) / k; if (u < 0 || u > 1) continue; const q = cross(s, e), v = dot(d, q) / k; if (v < 0 || u + v > 1) continue; if (dot(f, q) / k > 1e-4) return false; } return true; };
  const seen = new Set(faces.filter((f) => { const o = [0, 1, 2].map((c) => f.reduce((s, i) => s + at[i][c], 0) / 4), n = cross(sub(at[f[2]], at[f[0]]), sub(at[f[3]], at[f[1]])), l = Math.hypot(...n) || 1, p = o.map((v, c) => v + (n[c] / l) * 0.002); return ways.filter((d) => dot(d, n) > 0 && clear(p, d)).length > 1; }));
  // A face that only just failed has neighbours that did not. The inside of the mouth has not.
  const edges = new Map(), key = (f, k) => [f[k], f[(k + 1) % 4]].sort((a, b) => a - b).join(); for (const f of faces) for (let k = 0; k < 4; k++) edges.set(key(f, k), [...(edges.get(key(f, k)) ?? []), f]);
  for (let more = true; more; ) { more = false; for (const f of faces) if (!seen.has(f) && [0, 1, 2, 3].filter((k) => edges.get(key(f, k)).some((q) => q !== f && seen.has(q))).length > 1) { seen.add(f); more = true; } }
  return faces.filter((f) => seen.has(f));
};
const eyes = [...groups['helper-l-eye'], ...groups['helper-r-eye']], skull = groups.body.filter((f) => f.every((i) => V[i][1] > 6.05 && Math.abs(V[i][0]) < 1.5)), head = [...shown(skull, eyes), ...eyes.filter((f) => f.some((i) => V[i][2] > 1.22))];
const wrist = groups.body.filter((f) => f.every((i) => V[i][0] > 3.75 && V[i][1] < 3.2));
const bytes = [], list = (a) => bytes.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength)), index = { shapes: {} };
const pack = (faces) => { const ids = [...new Set(faces.flat())], of = new Map(ids.map((v, i) => [v, i])); return { ids, faces: new Uint16Array(faces.flatMap((f) => (f.length === 4 ? f : [...f, f[2]]).map((i) => of.get(i)))) }; };
/** Ten centimetres are 4096. The middle between the eyes is the origin of the head. */
const middle = (s) => { const e = [...new Set(eyes.flat())]; return [0, 1, 2].map((c) => e.reduce((t, i) => t + s[i][c], 0) / e.length); };
{
  const { ids, faces } = pack(head), o = middle(at); index.head = { verts: ids.length, faces: faces.length / 4 }; list(faces); list(new Int16Array(ids.flatMap((i) => at[i].map((v, c) => Math.round((v - o[c]) * 4096)))));
  for (const [k, s] of Object.entries(shapes)) { const o = ['aged', 'woman', 'crone', 'thin', 'stout'].includes(k) ? middle(s) : [0, 0, 0], d = ids.flatMap((i) => s[i].map((v, c) => v - o[c])), most = Math.max(...d.map(Math.abs)); index.shapes[k] = +(most / 127).toPrecision(5); list(Int8Array.from(d, (v) => Math.round((v / most) * 127))); }
  if (bytes.reduce((n, b) => n + b.length, 0) % 2) bytes.push(Buffer.alloc(1));
}
{
  // The hand lies in a frame of its own: from the wrist, along the fingers, towards the thumb, and out of the palm. Its joints go with it, so that it can be posed: for each finger from the thumb, knuckle to tip.
  const joint = (n) => { const v = [...new Set(groups[`joint-l-${n}`].flat())]; return [0, 1, 2].map((c) => v.reduce((t, i) => t + at[i][c], 0) / v.length); }, unit = (a) => a.map((v) => v / Math.hypot(...a)), o = joint('hand'), fingers = [1, 2, 3, 4, 5].map((f) => [1, 2, 3, 4].map((k) => joint(`finger-${f}-${k}`)));
  const mean = [0, 1, 2].map((c) => fingers.slice(1).reduce((t, f) => t + f[0][c] / 4, 0)), along = unit(sub(mean, o)), over = sub(fingers[1][0], fingers[4][0]), thumb = unit(over.map((v, c) => v - dot(over, along) * along[c])), n0 = cross(along, thumb), palm = fingers.slice(1).reduce((t, f) => t + dot(sub(f[3], f[0]), n0), 0) > 0 ? n0 : n0.map((v) => -v), put = (p) => { const d = sub(p, o); return [dot(d, along), dot(d, thumb), dot(d, palm)]; };
  const { ids, faces } = pack(wrist); index.hand = { verts: ids.length, faces: faces.length / 4, joints: fingers.map((f) => f.map((p) => put(p).map((v) => +(v / 10).toFixed(5)))) }; list(faces); list(new Int16Array(ids.flatMap((i) => put(at[i]).map((v) => Math.round(v * 4096)))));
}
const all = Buffer.concat(bytes);
writeFileSync('src/people/shapes.ts', `/** A head and a hand, and how they change. Made by tools/faces.mjs from MakeHuman's base mesh and targets, which are CC0. Do not edit. */\nexport const INDEX = ${JSON.stringify(index)} as const;\nexport const DATA = '${all.toString('base64')}';\n`);
console.log(index.head, index.hand, Object.keys(shapes).length, 'shapes', all.length, 'bytes');
