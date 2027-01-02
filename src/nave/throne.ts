/**
 * The bishop's throne, which is what makes a church a cathedral. No two are alike, so nearly everything about it is drawn by lot: `throneOf` settles a platform, what goes round it, a chair,
 * and what is over the chair, each by a small grammar of its own, and the history says how old each of them is. A Saxon block may well sit under a steel ring.
 * Everything is built against a wall at x = 0 that faces -x, with y along it. In plans, points are how far out from the wall and how far along it.
 */
import type { V3 } from '../capital';
import { BARE, Builder, lerp, M, unit, type Material } from '../geometry/mesh';
import type { Profile } from '../geometry/profile';
import { type Rng, stream } from '../rng';
import { candlestick } from './altar';
import type { Bay } from './build';
import { choirOf, PIECE } from './choir';
import { heater, tube } from './memorials';
import { BRONZE, skin } from './mother';
import { foiled, pointed, trefoil } from './parts';
import type { Plan } from './plan';
import { SLIM } from './profiles';
import { lights, poppyhead } from './stalls';
import { cresting, crocket, cusped, dress, finial, flat, flower, follow, lump, ogee, onWall, pinnacle, rounded, scaled } from './tabernacle';

type P2 = [number, number];
/** Shades of wood, as the `layer` of `M.oak`: brown oak, dark and polished, and pale. The next number up of each has its grain level. */
const OAK = 0, DARK = 2, PALE = 4;
interface Stuff { m: Material; layer?: number }
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, TAU = 2 * Math.PI, range = (n: number) => Array.from({ length: n }, (_, i) => i);

export interface Throne {
  /** Steps up to it, the shape of its platform, half its width and how far it comes out from the wall at the top and at the foot. */ stage: { steps: number; plan: 'square' | 'canted' | 'round'; half: number; reach: number; foot: number; high: number; stuff: Stuff };
  fence: { kind: 'none' | 'arches' | 'balusters' | 'panels' | 'linen' | 'foils' | 'slats' | 'rail'; high: number; knob: Knob };
  chair: { form: 'tub' | 'block' | 'boxed' | 'cross' | 'scrolled' | 'blades' | 'slabs' | 'horseshoe' | 'sail'; top: Top; fill: Fill; arm: 'scroll' | 'leaf' | 'plain' | 'ball'; knob: Knob; half: number; deep: number; high: number; stuff: Stuff; cloth: number };
  cover: { form: 'none' | 'spire' | 'columns' | 'ring' | 'reeds' | 'wave' | 'hand' | 'mast'; sides: number; storeys: number; crown: 'spire' | 'crown' | 'pediment' | 'round' | 'swans' | 'dome' | 'flat'; column: 'plain' | 'fluted' | 'twisted' | 'square'; order: 'doric' | 'ionic' | 'corinthian'; arch: 'pointed' | 'ogee' | 'trefoil'; hung: boolean; stuff: Stuff; gilt: boolean };
  /** What is behind the chair. */ behind: 'nothing' | 'cloth' | 'panels';
  /** How high it all is. */ top: number;
  /** Its middle along the church, in the row of stalls on the south side. */ y: number;
}
type Knob = 'poppyhead' | 'ball' | 'pinnacle' | 'urn' | 'leaf' | 'none';
type Top = 'square' | 'gable' | 'ogee' | 'round' | 'steps' | 'shoulders' | 'pediment' | 'swans' | 'shell' | 'oval';
type Fill = 'lights' | 'linen' | 'roses' | 'plait' | 'foils' | 'arms' | 'bare';
/** Room for it: half its width, and how far out it may come. */
const ROOM = 1.24, OUT = 2.3, RISE = 0.155;

const known = new WeakMap<object, Throne>();
/** Everything that is settled before anything is built. */
export function throneOf(p: Plan): Throne {
  const { throne: h } = p.history, had = known.get(h); if (had) return had;
  const g = stream(p.salt, 'throne', 'chair'), s = stream(p.salt, 'throne', 'stage'), c = stream(p.salt, 'throne', 'cover'), { seat, over } = h, gothic = seat === 'stone' || seat === 'oak' || seat === 'gothic', q = choirOf(p);
  const wood = (n: number): Stuff => ({ m: M.oak, layer: n }), bare: Stuff = { m: M.dressed };
  const made: Stuff = seat === 'ancient' ? g.pick([bare, bare, { m: M.marble }]) : seat === 'stone' ? g.pick([bare, bare, { m: M.white }]) : seat === 'classical' ? wood(g.pick([OAK, DARK, DARK])) : seat === 'modern' ? g.pick([wood(PALE), wood(PALE), wood(OAK), wood(DARK), bare, { m: M.white }]) : wood(OAK);
  const form = seat === 'ancient' ? g.pick(['tub', 'tub', 'block'] as const) : seat === 'modern' ? g.pick(['blades', 'slabs', 'horseshoe', 'sail'] as const) : seat === 'classical' ? g.pick(['scrolled', 'scrolled', 'scrolled', 'cross'] as const) : seat === 'oak' ? g.pick(['boxed', 'boxed', 'boxed', 'cross'] as const) : 'boxed';
  // Thin things are not made of stone, and slabs are not made of planks alone.
  const stuff = (form === 'blades' || form === 'sail') && made.m !== M.oak ? (form === 'sail' ? g.pick([{ m: M.brass, layer: BRONZE }, { m: M.steel }] as Stuff[]) : wood(PALE)) : made;
  const chair: Throne['chair'] = {
    form, stuff, half: g.range(0.35, 0.46) + (gothic ? 0.03 : 0), deep: g.range(0.52, 0.62), high: seat === 'ancient' ? g.range(0.85, 1.3) : gothic ? g.range(1.35, 2.05) : seat === 'classical' ? g.range(1.3, 1.85) : g.range(1.0, 1.9),
    top: seat === 'classical' ? g.pick(['pediment', 'swans', 'shell', 'oval', 'round', 'shoulders']) : g.pick(['square', 'gable', 'ogee', 'ogee', 'round', 'steps', 'shoulders']),
    fill: seat === 'classical' ? g.pick(['arms', 'arms', 'bare', 'roses']) : seat === 'ancient' ? g.pick(['plait', 'plait', 'lights', 'bare', 'roses']) : seat === 'oak' ? g.pick(['lights', 'lights', 'linen', 'linen', 'roses', 'arms']) : g.pick(['lights', 'lights', 'foils', 'roses', 'arms']),
    arm: g.pick(seat === 'classical' ? ['scroll', 'scroll', 'ball'] : ['leaf', 'scroll', 'plain', 'ball']), knob: g.pick(seat === 'classical' ? ['urn', 'ball', 'none'] : seat === 'stone' ? ['pinnacle', 'leaf', 'ball'] : ['poppyhead', 'poppyhead', 'pinnacle', 'leaf', 'ball']), cloth: seat === 'modern' ? g.pick([-1, 0, 2, 3]) : g.pick([-1, 0, 0, 1, 2, 3]),
  };
  const later = over !== seat && over !== 'none', roof = over === 'none' ? 'none' : over === 'classical' ? 'columns' : over === 'modern' ? c.pick(['ring', 'reeds', 'wave', 'hand', 'mast'] as const) : 'spire';
  const cover: Throne['cover'] = {
    form: roof, sides: c.pick([4, 4, 6, 8, 8]), storeys: over === 'gothic' ? c.pick([1, 2, 2]) : c.pick([1, 2, 2, 3, 3]), crown: over === 'classical' ? c.pick(['crown', 'pediment', 'round', 'swans', 'dome', 'flat']) : c.pick(['spire', 'spire', 'spire', 'crown']),
    column: c.pick(['plain', 'fluted', 'twisted', 'twisted', 'square']), order: c.pick(['doric', 'ionic', 'corinthian', 'corinthian']), arch: c.pick(['pointed', 'ogee', 'ogee', 'trefoil']), hung: c.chance(0.4), gilt: over === 'gothic' ? c.chance(0.6) : over === 'classical' && c.chance(0.4),
    stuff: over === 'modern' ? c.pick([wood(PALE), wood(OAK), { m: M.steel }, { m: M.brass, layer: BRONZE }]) : over === 'spire' && seat === 'stone' && c.chance(0.6) ? made : over === 'classical' ? wood(seat === 'classical' ? stuff.layer! : c.pick([OAK, DARK])) : wood(OAK),
  };
  // The platform is as old as whichever is younger.
  const age = later ? over : seat, plan = s.pick(age === 'modern' ? ['square', 'round', 'round', 'canted'] as const : ['square', 'square', 'canted', 'round'] as const), steps = s.int(1, 3), tread = s.range(0.26, 0.31), half = ROOM - 0.02 - (steps < 3 ? (steps - 1) * 0.2 : 0.14), foot = s.range(1.9, OUT), reach = foot - (steps - 1) * tread;
  const kind = s.pick(({ ancient: ['none', 'none', 'rail'], stone: ['none', 'foils', 'arches'], oak: ['none', 'arches', 'arches', 'linen', 'foils'], classical: ['none', 'balusters', 'balusters', 'panels'], gothic: ['none', 'arches', 'foils', 'rail'], modern: ['none', 'none', 'none', 'slats'], spire: ['none', 'arches', 'foils', 'linen'] } as const)[age as 'oak']);
  const stage: Throne['stage'] = { steps, plan, half, reach, foot, high: steps * RISE, stuff: age === 'stone' || seat === 'ancient' || s.chance(0.3) ? s.pick([bare, bare, { m: M.marble }]) : age === 'classical' ? wood(cover.stuff.layer ?? DARK) : age === 'modern' ? s.pick([bare, wood(PALE), { m: M.marble }]) : wood(OAK) };
  const t: Throne = {
    stage, chair, cover, fence: { kind, high: s.range(0.82, 1.08), knob: s.pick(age === 'classical' ? ['urn', 'ball', 'none'] : age === 'modern' ? ['none'] : ['poppyhead', 'leaf', 'pinnacle', 'ball']) },
    behind: roof === 'spire' || roof === 'columns' ? s.pick(['panels', 'panels', 'cloth']) : roof === 'none' ? s.pick(['nothing', 'cloth', 'panels']) : 'nothing', top: 0, y: q.to - PIECE / 2 + 0.06, // clear of the board that ends the stalls
  };
  t.top = roof === 'none' ? 3.4 : roof === 'spire' ? 4.2 + cover.storeys * 1.75 + 2.2 : roof === 'columns' ? 5.6 : 6.2;
  known.set(h, t); return t;
}
/** All that was drawn by lot, in a word for each: tests count how many differ. */
export const signature = ({ stage: s, fence: f, chair: c, cover: o, behind }: Throne) => [s.steps, s.plan, f.kind, c.form, ...(c.form === 'boxed' || c.form === 'scrolled' ? [c.top, c.fill, c.arm] : []), o.form, ...(o.form === 'spire' ? [o.sides, o.storeys, o.arch] : o.form === 'columns' ? [o.column, o.order, o.crown] : []), behind].join(' ');

// ---- Tools ----

/** The front of a platform or a cornice, from the wall out and round to the wall again. */
function outline(plan: Throne['stage']['plan'], w: number, r: number): P2[] {
  if (plan === 'square') return [[0, -w], [r, -w], [r, w], [0, w]];
  if (plan === 'canted') { const c = Math.min(w, r) * 0.42; return [[0, -w], [r - c, -w], [r, c - w], [r, w - c], [r - c, w], [0, w]]; }
  const bow = Math.min(0.6 * w, r * 0.5); return [[0, -w], ...range(17).map((i): P2 => { const a = ((i / 16) - 0.5) * Math.PI; return [r - bow + bow * Math.cos(a), w * Math.sin(a)]; }), [0, w]];
}
/** Where an edge looks, and where the mitre at each corner points. */
function facings(line: P2[]) {
  const n = line.length - 1, edge = range(n).map((i): P2 => { const [a, b] = [line[i], line[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  const mitre = line.map((_, i): P2 => { const a = edge[Math.max(0, i - 1)], b = edge[Math.min(n - 1, i)], k = 1 + a[0] * b[0] + a[1] * b[1]; return [(a[0] + b[0]) / k, (a[1] + b[1]) / k]; }); return { edge, mitre };
}
const inset = (line: P2[], d: number): P2[] => { const { mitre } = facings(line); return line.map((p, i) => [p[0] - mitre[i][0] * d, p[1] - mitre[i][1] * d]); };
/** Carries a moulding round a plan. Its x is how far it stands out and its y how high. */
export function around(b: Builder, line: P2[], profile: Profile, z: number, m: Material = M.dressed) {
  const { edge, mitre } = facings(line), soft = line.length > 8;
  for (const run of profile) for (let e = 0; e < edge.length; e++) b.grid(2, run.length, m, (i, j) => { const q = run[j], v = line[e + i], k = mitre[e + i], n = soft && e + i > 1 && e + i < edge.length - 1 ? unit([k[0], k[1], 0]) : edge[e]; return { p: [-(v[0] + k[0] * q.p[0]), v[1] + k[1] * q.p[0], z + q.p[1]], n: unit([-n[0] * q.n[0], n[1] * q.n[0], q.n[1]]), u: 0, v: 0, open: q.open, layer: 1 }; });
}
/** A level surface that fills a plan. */
function lid(b: Builder, line: P2[], z: number, up: 1 | -1, m: Material = M.dressed, open = 1, layer = 1) { b.grid(line.length, 2, m, (i, j) => ({ p: [j ? 0 : -line[i][0], line[i][1], z], n: [0, 0, up], u: line[i][1] + 1.5, v: j ? 0 : line[i][0], open, layer })); }
/** Puts what was drawn on a wall onto each edge of a plan. `f` gets the length of the edge. */
function onEdges(b: Builder, line: P2[], z: number, f: (long: number, e: number, b: Builder) => void) {
  const { edge } = facings(line); edge.forEach((n, e) => { const long = Math.hypot(line[e + 1][0] - line[e][0], line[e + 1][1] - line[e][1]), side = new Builder(); f(long, e, side); if (side.verts.length) b.place(side, (Math.atan2(n[1], -n[0]) - Math.PI) / (Math.PI / 2), [-(line[e][0] + line[e + 1][0]) / 2, (line[e][1] + line[e + 1][1]) / 2, z]); });
}
/** A strap bent in the upright plane, `half` wide on each side of y, along points that are how far out and how high. */
export function strap(b: Builder, path: P2[], y: number | ((t: number) => number), half: (t: number) => number, thick: (t: number) => number, m: Material = M.dressed) {
  const n = path.length - 1, at = typeof y === 'number' ? () => y : y, side = path.map((_, i): P2 => { const a = path[Math.max(0, i - 1)], c = path[Math.min(n, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]; });
  const put = (i: number, s: number, e: number): V3 => { const t = i / n, h = thick(t) / 2; return [-(path[i][0] + side[i][0] * h * s), at(t) + half(t) * e, path[i][1] + side[i][1] * h * s]; };
  for (const s of [-1, 1]) b.grid(n + 1, 3, m, (i, j) => ({ p: put(i, s, j - 1), n: [-side[i][0] * s, 0, side[i][1] * s], u: 0, v: 0, open: 0.95, layer: m !== M.brass && Math.abs(side[i][1]) > 0.7 ? 1 : 0 })); // brass with a layer is an organ pipe
  for (const e of [-1, 1]) b.grid(n + 1, 2, m, (i, j) => ({ p: put(i, j * 2 - 1, e), n: [0, e, 0], u: 0, v: 0, open: 1 }));
  for (const [i, s] of [[0, -1], [n, 1]]) b.grid(2, 2, m, (j, k) => ({ p: put(i, j * 2 - 1, k * 2 - 1), n: [-side[i][1] * s, 0, -side[i][0] * s], u: 0, v: 0, open: 1 }));
}
/** A line that winds inwards: from `from` (an angle) about a middle, `turns` times round. */
export const curl = (c: P2, r: number, from: number, turns: number, n = Math.ceil(Math.abs(turns) * 22)): P2[] => range(n + 1).map((i) => { const t = i / n, a = from + turns * TAU * t, q = r * lerp(1, 0.2, t ** 0.8); return [c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q]; });
/** A board that stands across the row: its back edge and its front edge depend on the height. */
function fin(b: Builder, y: number, half: number, zs: number[], back: (z: number) => number, front: (z: number) => number, m: Material = M.dressed) {
  for (const s of [-1, 1]) b.grid(zs.length, 2, m, (i, j) => ({ p: [-(j ? front(zs[i]) : back(zs[i])), y + s * half, zs[i]], n: [0, s, 0], u: 0, v: 0, open: 1 }));
  for (const [f, s] of [[front, 1], [back, -1]] as const) b.grid(zs.length, 2, m, (i, j) => { const a = Math.max(0, i - 1), c = Math.min(zs.length - 1, i + 1), dz = zs[c] - zs[a] || 1e-4, d = f(zs[c]) - f(zs[a]); return { p: [-f(zs[i]), y + (j * 2 - 1) * half, zs[i]], n: unit([-s * dz, 0, -s * d]), u: 0, v: 0, open: 1 }; });
  for (const [i, s] of [[0, -1], [zs.length - 1, 1]]) b.rect([-back(zs[i]), y - half, zs[i]], [back(zs[i]) - front(zs[i]), 0, 0], [0, 2 * half, 0], [0, 0, s], m);
}
/** Makes one kind of stuff of all that was built with the mason's tools, leaving gold, cloth and paint alone. */
export function clad(b: Builder, { m, layer }: Stuff, wear: number) { b.verts.forEach((v, i) => { if (b.mats[i] === M.dressed) { b.mats[i] = m; v.layer = m === M.oak ? (layer ?? 0) + ((v.layer ?? 0) & 1) : layer; } else if (b.mats[i] === M.limned && m !== M.dressed) v.layer = v.layer === BARE ? BARE : (v.layer ?? 0) | 4; v.wear ??= wear; }); }
/** A turned piece from points that are its radius and height, smoothed. */
export const spun = (b: Builder, at: V3, pts: P2[], m: Material = M.dressed, n = 20) => b.turn(rounded(pts, 3), at, m, n);
export function knob(b: Builder, kind: Knob, at: V3, k: number, m: Material = M.dressed) {
  if (kind === 'poppyhead') poppyhead(b, at, k); else if (kind === 'pinnacle') pinnacle(b, at, k * 0.2, k * 0.55, k * 1.1, m, 3); else if (kind === 'leaf') finial(b, [at[0], at[1], at[2] + k * 0.1], k * 0.6, m);
  else if (kind === 'ball') spun(b, at, [[0.1, -0.01], [0.17, 0.03], [0.09, 0.1], [0.12, 0.16], [0.24, 0.3], [0.27, 0.42], [0.2, 0.58], [0.07, 0.68], [0.04, 0.74], [0.001, 0.76]].map(([r, z]) => [r * k, z * k]), m);
  else if (kind === 'urn') spun(b, at, [[0.17, -0.01], [0.17, 0.05], [0.07, 0.12], [0.07, 0.2], [0.2, 0.36], [0.27, 0.55], [0.24, 0.66], [0.27, 0.7], [0.16, 0.78], [0.08, 0.84], [0.11, 0.95], [0.05, 1.12], [0.001, 1.2]].map(([r, z]) => [r * k, z * k]), m);
}
/** A bishop's hat, from in front and behind: two stiff leaves with a cleft between them, banded with gold. */
function mitre(b: Builder, at: V3, h: number, m: Material) {
  const wide = (t: number) => h * 0.36 * (1 + 0.16 * smooth(0, 0.45, t)) * Math.sqrt(Math.max(0, 1 - smooth(0.42, 1.0, t) ** 1.5 * 0.999)), deep = (t: number) => h * lerp(0.26, 0.05, t ** 1.2);
  for (const s of [-1, 1]) {
    skin(b, m, 16, 14, (u, v) => { const q = v * 2 - 1; return [at[0] + s * deep(u) * Math.sqrt(1 - q * q * 0.97), at[1] + q * wide(u), at[2] + u * h]; }, (u) => [at[0], at[1], at[2] + u * h * 0.9]);
    const face = (y: number, z: number): V3 => { const q = Math.min(1, Math.abs(y) / wide(z / h)); return [at[0] + s * (deep(z / h) * Math.sqrt(1 - q * q * 0.97) + 0.006 * h), at[1] + y, at[2] + z]; };
    tube(b, range(11).map((i) => face(((i / 10) * 2 - 1) * wide(0.1) * 0.98, 0.1 * h)), () => 0.035 * h, M.brass, 6); tube(b, range(9).map((i) => face(0, lerp(0.1, 0.94, i / 8) * h)), () => 0.03 * h, M.brass, 6);
  }
  finial(b, [at[0], at[1], at[2] + h * 0.99], h * 0.07, M.brass);
}
/** Fruit and leaves on a string that hangs between two nails. */
export function swag(b: Builder, g: Rng, y0: number, y1: number, z: number, sag: number, r: number, x: number, m: Material = M.dressed) {
  const n = Math.max(7, Math.round((Math.abs(y1 - y0) + sag) / r / 1.1)); for (let i = 0; i <= n; i++) { const t = i / n, q = 2 * t - 1, k = r * (0.55 + 0.6 * (1 - q * q)) * g.range(0.85, 1.15), c: V3 = [x - k * 0.6, lerp(y0, y1, t), z - sag * (1 - q * q) + g.wobble(r * 0.2)]; if (i % 3 === 2) flower(b, c, k * 1.25, unit([-1, g.wobble(0.4), g.wobble(0.4)]), m, undefined, 4); else { const e = g.range(0.8, 1.25); lump(b, 7, 10, m, () => c, (u, a) => { const s = Math.sin(u * Math.PI), w = 1 + 0.08 * Math.cos(5 * a); return [c[0] + Math.cos(a) * s * k * w, c[1] + Math.sin(a) * s * k * w, c[2] - Math.cos(u * Math.PI) * k * e]; }, () => 0.8); } }
  for (const y of [y0, y1]) { flower(b, [x - r * 0.4, y, z], r * 1.3, [-1, 0, 0], m, undefined, 4); tube(b, [[x - r * 0.4, y, z], [x - r * 0.6, y + g.wobble(r), z - sag * 0.8], [x - r * 0.3, y + g.wobble(r), z - sag * 1.3]], (t) => r * lerp(0.35, 0.12, t), m, 6); }
}
/** Cords plaited together, as on Saxon crosses: `n` of them, along y from y0 to y1 about the height z, or up the wall. */
function plait(b: Builder, y0: number, y1: number, z: number, wide: number, n: number, x: number, upright = false) {
  const long = y1 - y0, bends = Math.max(1, Math.round(long / wide / 1.25)), N = bends * 14; for (let k = 0; k < n; k++) { const f = (k / n) * TAU; tube(b, range(N + 1).map((i): V3 => { const t = i / N, a = t * bends * TAU / (n > 2 ? 1.5 : 1) + f, s = Math.sin(a) * wide * 0.4, o = x - 0.008 - 0.009 * Math.cos(a * 2 + (k % 2) * Math.PI); return upright ? [o, z + s, y0 + t * long] : [o, y0 + t * long, z + s]; }), () => wide * 0.085, M.dressed, 7); }
}
/** Panels like folded linen, as joiners of about 1500 liked them. */
function linen(b: Builder, y0: number, y1: number, z0: number, z1: number, folds: number, x: number) {
  const w = y1 - y0, N = folds * 12; follow(b, scaled(SLIM, 0.4), onWall([[y0, z0], [y0, z1], [y1, z1], [y1, z0], [y0, z0]], -x)); const m = 0.02, f = (t: number) => 0.016 * Math.abs(Math.sin(t * folds * Math.PI)) ** 0.55 + 0.006 * Math.sin(t * folds * TAU + 1), edge = (t: number) => 0.035 + 0.03 * Math.abs(Math.cos(t * folds * Math.PI)) ** 2;
  b.grid(N + 1, 4, M.dressed, (i, j) => { const t = i / N, d = (f(t + 0.004) - f(t - 0.004)) / (0.008 * (w - 2 * m)), out = j === 0 || j === 3 ? 0 : f(t) + 0.008, lo = z0 + m + edge(t), hi = z1 - m - edge(t); return { p: [x - out, lerp(y0 + m, y1 - m, t), j < 2 ? lo : hi], n: unit([-1, d, 0]), u: 0, v: 0, open: 0.5 + 0.5 * Math.abs(Math.sin(t * folds * Math.PI)) }; });
}
/** A shield with somebody's arms on it. */
function shield(b: Builder, g: Rng, y: number, z: number, half: number, x: number) { const layer = g.int(0, 3); b.grid(13, 9, M.painted, (k, j) => { const v = k / 12, w = half * heater(v), q = (j / 4 - 1) * w; return { p: [x - 0.012 - 0.016 * (1 - (q / half) ** 2), y + q, z + half * 1.265 - v * half * 2.53], n: unit([-1, (q / half) * 0.35, 0]), u: 0.5 - (q / half) * 0.5, v, open: 0.95, layer }; }); }
/** A cushion, seen from above: `half` along the row, and from `o0` to `o1` out from the wall. */
export function cushion(b: Builder, o0: number, o1: number, half: number, z: number, high: number, layer: number) {
  const from = b.verts.length, c = (o0 + o1) / 2, d = (o1 - o0) / 2, soft = (t: number) => Math.max(0, 1 - Math.abs(t) ** 5) ** 0.42; skin(b, M.cloth, 16, 20, (u, v) => { const a = u * 2 - 1, e = v * 2 - 1, k = soft(a) * soft(e); return [-(c + a * d * (1 - 0.05 * (1 - k))), e * half, z + high * (0.12 + 0.88 * k)]; }, () => [-c, 0, z - 1], () => 0.9, layer);
  for (let i = from; i < b.verts.length; i++) { const v = b.verts[i]; v.u = v.p[1]; v.v = -v.p[0]; } tube(b, [[-o0, -half, z + 0.02], [-o1, -half, z + 0.02], [-o1, half, z + 0.02], [-o0, half, z + 0.02]], () => 0.011, M.brass, 6);
  for (const s of [-1, 1]) spun(b, [-o1, s * half, z - 0.1], [[0.001, 0], [0.02, 0.0], [0.016, 0.06], [0.008, 0.075], [0.016, 0.1], [0.001, 0.12]], M.brass, 8);
}
/** A cloth that hangs from a rail in shallow folds. */
function curtain(b: Builder, half: number, z0: number, z1: number, x: number, layer: number) {
  const N = 60, f = (t: number) => 0.012 * Math.sin(t * 47) + 0.008 * Math.sin(t * 21 + 1); b.grid(N + 1, 5, M.cloth, (i, j) => { const y = lerp(-half, half, i / N), z = lerp(z0, z1, j / 4), k = lerp(1, 0.35, j / 4), d = ((f(y + 0.01) - f(y - 0.01)) / 0.02) * k; return { p: [x - 0.02 - f(y) * k, y, z], n: unit([-1, -d, 0]), u: y, v: z, open: 0.85, layer }; });
  tube(b, [[x - 0.02, -half - 0.05, z1], [x - 0.02, half + 0.05, z1]], () => 0.016, M.brass, 8); b.run(flat([[0, -0.05], [0.028, -0.05], [0.028, 0], [0, 0]]), [x, -half, z0 + 0.04], [x, half, z0 + 0.04], [-1, 0, 0], [0, 0, 1], M.brass);
}
/** What fills a panel: any of the things a carver would put in one. */
function filling(b: Builder, g: Rng, kind: Fill, y0: number, y1: number, z0: number, z1: number, x = 0) {
  const w = y1 - y0, h = z1 - z0, mid = (y0 + y1) / 2; if (w < 0.08 || h < 0.1) return;
  if (kind === 'lights') { const n = Math.max(1, Math.round(w / g.range(0.15, 0.24))); if (h > 0.7 && g.chance(0.6)) { const c = Math.min(w * 0.3, h * 0.2); lights(b, y0, y1, z0, z1 - 2 * c - 0.03, n, 0.42, x, true); follow(b, scaled(SLIM, 0.42), range(33).map((i): V3 => [x, mid + Math.cos((i / 32) * TAU) * c, z1 - c + Math.sin((i / 32) * TAU) * c])); follow(b, scaled(SLIM, 0.34), foiled([mid, z1 - c], c * 0.97, g.int(3, 6)).map(([y, z]): V3 => [x, y, z])); flower(b, [x, mid, z1 - c], c * 0.24, [-1, 0, 0]); } else lights(b, y0, y1, z0, z1, n, 0.42, x, true); }
  else if (kind === 'linen') { const n = Math.max(1, Math.round(w / 0.34)), rows = h > 0.9 ? 2 : 1; for (let i = 0; i < n; i++) for (let r = 0; r < rows; r++) linen(b, y0 + (i * w) / n + 0.008, y0 + ((i + 1) * w) / n - 0.008, z0 + (r * h) / rows + 0.008, z0 + ((r + 1) * h) / rows - 0.008, 3, x); }
  else if (kind === 'roses') { const s = g.range(0.12, 0.17), n = Math.max(1, Math.round(w / s)), m = Math.max(1, Math.round(h / s)); follow(b, scaled(SLIM, 0.45), onWall([[y0, z0], [y0, z1], [y1, z1], [y1, z0], [y0, z0]], -x)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) flower(b, [x, y0 + ((i + 0.5) * w) / n, z0 + ((j + 0.5) * h) / m], Math.min(w / n, h / m) * 0.36, [-1, 0, 0], M.dressed, undefined, 5); }
  else if (kind === 'plait') { const k = Math.min(0.13, w * 0.3); for (const s of [0, 1]) plait(b, z0 + 0.02, z1 - 0.02, s ? y1 - k / 2 : y0 + k / 2, k, g.int(2, 3), x, true); if (w > 0.5) plait(b, y0 + k + 0.02, y1 - k - 0.02, z1 - k / 2, k, 3, x); follow(b, scaled(SLIM, 0.35), onWall([[y0, z0], [y0, z1], [y1, z1], [y1, z0], [y0, z0]], -x)); }
  else if (kind === 'foils') { const r = Math.min(w / 2, 0.2), n = Math.max(1, Math.floor(h / (2 * r))), k = g.int(3, 6), across = Math.max(1, Math.floor(w / (2 * r))); for (let j = 0; j < n; j++) for (let i = 0; i < across; i++) { const y = y0 + ((i + 0.5) * w) / across, z = z0 + ((j + 0.5) * h) / n; follow(b, scaled(SLIM, 0.42), range(33).map((q): V3 => [x, y + Math.cos((q / 32) * TAU) * r * 0.94, z + Math.sin((q / 32) * TAU) * r * 0.94])); follow(b, scaled(SLIM, 0.34), foiled([y, z], r * 0.92, k).map(([a, c]): V3 => [x, a, c])); flower(b, [x, y, z], r * 0.22, [-1, 0, 0]); } }
  else if (kind === 'arms') { const r = Math.min(w * 0.27, h * 0.24, 0.19); follow(b, scaled(SLIM, 0.5), onWall([[y0, z0], [y0, z1], [y1, z1], [y1, z0], [y0, z0]], -x)); shield(b, g, mid, z0 + h * 0.42, r, x); mitre(b, [x - 0.03, mid, z0 + h * 0.42 + r * 1.36], r * 1.05, M.brass); }
}

// ---- The platform and what goes round it ----

function platform(t: Throne): Builder {
  const { steps, plan, half, reach, foot } = t.stage, b = new Builder(), nose: P2[] = [[0, 0], [0, RISE - 0.045], [0.022, RISE - 0.036], [0.026, RISE - 0.014], [0.012, RISE], [-0.3, RISE]];
  for (let k = 0; k < steps; k++) { const d = steps > 1 ? (foot - reach) / (steps - 1) : 0, line = outline(plan, steps < 3 ? half + (steps - 1 - k) * 0.2 : half + (steps - 1 - k) * 0.07, foot - k * d); around(b, line, flat(nose), k * RISE); lid(b, line, (k + 1) * RISE - 0.001, 1); }
  return b;
}
function fence(t: Throne, g: Rng): Builder {
  const b = new Builder(), { kind, high } = t.fence; if (kind === 'none') return b;
  const line = inset(outline(t.stage.plan === 'round' ? 'canted' : t.stage.plan, t.stage.half, t.stage.reach), 0.07), z = t.stage.high, front = (line.length - 1) / 2 - 0.5, T = 0.03, gate = 0.42, solid = kind !== 'balusters' && kind !== 'rail' && kind !== 'slats';
  const rail: P2[] = kind === 'slats' ? [[-0.03, -0.03], [0.03, -0.03], [0.03, 0.015], [-0.03, 0.015], [-0.03, -0.03]] : [[-0.045, -0.05], [0.045, -0.05], [0.06, -0.02], [0.05, 0.015], [0, 0.03], [-0.05, 0.015], [-0.06, -0.02], [-0.045, -0.05]];
  const panel = (o: Builder, y0: number, y1: number) => {
    if (y1 - y0 < 0.06) return; const w = y1 - y0, one = new Builder();
    if (solid) { one.rect([-T, y0, 0], [0, w, 0], [0, 0, high - 0.04], [-1, 0, 0], M.dressed, 0.95); const fill = kind === 'arches' ? 'lights' : kind === 'linen' ? 'linen' : kind === 'foils' ? 'foils' : 'bare'; if (fill !== 'bare') filling(one, g, fill, y0 + 0.03, y1 - 0.03, 0.13, high - 0.08, -T); else { const f: P2[] = [[y0 + 0.06, 0.18], [y0 + 0.06, high - 0.14], [y1 - 0.06, high - 0.14], [y1 - 0.06, 0.18], [y0 + 0.06, 0.18]]; follow(one, scaled(SLIM, 0.6), onWall(f, T)); one.block([-T - 0.012, y0 + 0.11, 0.23], [-T, y1 - 0.11, high - 0.19], M.dressed); } one.run(flat([[0, 0], [0.025, 0], [0.025, 0.08], [0.008, 0.11]]), [-T, y0, 0], [-T, y1, 0], [-1, 0, 0], [0, 0, 1]); o.append(one); o.place(one, 2, [0, y0 + y1]); }
    else if (kind === 'balusters') { const n = Math.max(1, Math.round(w / 0.155)), k = (high - 0.13) / 0.8, shape = (rounded(([[0.03, 0], [0.042, 0.02], [0.026, 0.06], [0.034, 0.1], [0.052, 0.2], [0.047, 0.3], [0.022, 0.46], [0.02, 0.58], [0.034, 0.63], [0.022, 0.68], [0.04, 0.76], [0.03, 0.8]] as P2[]).map(([r, q]) => [r, q * k]), 3)); for (let i = 0; i < n; i++) o.turn(shape, [0, y0 + ((i + 0.5) * w) / n, 0.08], M.dressed, 14); o.run(flat([[-0.045, 0], [0.045, 0], [0.045, 0.06], [0.03, 0.085], [-0.03, 0.085], [-0.045, 0.06], [-0.045, 0]]), [0, y0, 0], [0, y1, 0], [-1, 0, 0], [0, 0, 1]); }
    else if (kind === 'slats') { const n = Math.max(1, Math.round(w / 0.085)); for (let i = 0; i < n; i++) { const y = y0 + ((i + 0.5) * w) / n; o.block([-0.022, y - 0.011, 0], [0.022, y + 0.011, high - 0.02], M.dressed); } }
    else for (const q of [0.35, 0.68]) tube(o, [[0, y0, high * q], [0, y1, high * q]], () => 0.013, M.brass, 8);
    o.run(flat(rail), [0, y0, high], [0, y1, high], [-1, 0, 0], [0, 0, 1], kind === 'rail' ? M.brass : M.dressed);
  };
  // One edge in front is left open, or has a way through its middle if it is wide.
  onEdges(b, line, z, (long, e, o) => { if (e !== front) return panel(o, -long / 2, long / 2); if (long / 2 > gate + 0.12) { panel(o, -long / 2, -gate); panel(o, gate, long / 2); } });
  const L = Math.hypot(line[front + 1][0] - line[front][0], line[front + 1][1] - line[front][1]) / 2, posts = line.slice(1, -1); if (L > gate + 0.12) posts.push([line[front][0], -gate], [line[front][0], gate]);
  for (const [o, y] of posts) if (kind !== 'slats') { const w = 0.045, h = high + 0.06, m = kind === 'rail' ? M.brass : M.dressed; if (kind === 'rail') { spun(b, [-o, y, z], [[0.05, 0], [0.045, 0.04], [0.017, 0.09], [0.017, h * 0.5], [0.03, h * 0.53], [0.017, h * 0.56], [0.017, h]], m, 14); knob(b, t.fence.knob === 'none' ? 'ball' : t.fence.knob, [-o, y, z + h], 0.16, m); } else { b.block([-o - w, y - w, z], [-o + w, y + w, z + h], M.dressed); around(b, [[0, -w], [2 * w, -w], [2 * w, w], [0, w]].map(([a, c]) => [a + o - w, c + y]), flat([[0, -0.02], [0.02, 0], [0.012, 0.03], [-0.05, 0.045]]), z + h - 0.02); knob(b, t.fence.knob, [-o, y, z + h + 0.02], t.fence.knob === 'poppyhead' ? 0.26 : 0.24); } }
  return b;
}

// ---- Chairs. Each stands on z = 0 with its back to x = 0, and says how high its back comes. ----

/** The top of a chair's back, from left to right. The odd ones out in the middle are where a finial would stand. */
function crest(top: Top, s: number, H: number, g: Rng): P2[] {
  const k = g.range(0.2, 0.42) * (top === 'gable' ? 1.3 : 1); if (top === 'gable' || top === 'pediment') return [[-s, H - k * 0.8], [-s / 2, H - k * 0.4], [0, H], [s / 2, H - k * 0.4], [s, H - k * 0.8]];
  if (top === 'ogee') return ogee(s, k * 1.6, 9).map(([y, z]) => [y, H - k * 1.6 + z]); if (top === 'round' || top === 'shell' || top === 'oval') return range(21).map((i) => { const a = Math.PI * (1 - i / 20); return [s * Math.cos(a), H - Math.min(s, k * 1.7) * (1 - Math.sin(a))]; });
  if (top === 'steps') return [[-s, H - 0.3], [-s * 0.66, H - 0.3], [-s * 0.66, H - 0.15], [-s * 0.33, H - 0.15], [-s * 0.33, H], [s * 0.33, H], [s * 0.33, H - 0.15], [s * 0.66, H - 0.15], [s * 0.66, H - 0.3], [s, H - 0.3]];
  if (top === 'shoulders') return range(25).map((i) => { const y = (i / 12 - 1) * s, q = Math.abs(y) / s; return [y, H - k * smooth(0.35, 0.95, q) * 0.9 - 0.05 * Math.exp(-(((q - 0.95) / 0.12) ** 2)) + 0.05 * Math.exp(-(((q - 1) / 0.06) ** 2))]; });
  return [[-s, H], [0, H], [s, H]];
}
/** A flat back with that outline, `thick` deep, and its front at x = -thick. */
function panelled(b: Builder, line: P2[], thick: number, foot: number) {
  for (const [x, n] of [[-thick, -1], [0, 1]]) b.grid(line.length, 2, M.dressed, (i, j) => ({ p: [x, line[i][0], j ? line[i][1] : foot], n: [n, 0, 0], u: 0, v: 0, open: 0.95 }));
  for (let i = 1; i < line.length; i++) { const [a, c] = [line[i - 1], line[i]], n = unit([0, a[1] - c[1], c[0] - a[0]]); b.grid(2, 2, M.dressed, (k, j) => ({ p: [j ? 0 : -thick, (k ? c : a)[0], (k ? c : a)[1]], n, u: 0, v: 0, open: 1, layer: 1 })); }
  for (const e of [0, line.length - 1]) b.rect([-thick, line[e][0], foot], [thick, 0, 0], [0, 0, line[e][1] - foot], [0, e ? 1 : -1, 0], M.dressed);
}
const SEAT = 0.47;
/** An arm that starts at the back and ends over the front of the seat, in one of four ways. */
function arm(b: Builder, t: Throne, y: number, z: number, d: number, back: number) {
  const { arm: kind } = t.chair, w = 0.036, dip = 0.02;
  if (kind === 'scroll') { const r = 0.062, path: P2[] = [...range(12).map((i): P2 => { const q = i / 11; return [lerp(back, d - 0.02, q), z + 0.1 * (1 - q) ** 2 - dip * Math.sin(Math.PI * q)]; }), ...curl([d - 0.02, z - r], r, Math.PI / 2 - 0.3, -1.2)]; strap(b, path, y, () => w, (q) => 0.034 * lerp(1, 0.6, q)); flower(b, [-(d - 0.02), y - w - 0.002, z - r], 0.022, [0, -1, 0], M.dressed, undefined, 4); flower(b, [-(d - 0.02), y + w + 0.002, z - r], 0.022, [0, 1, 0], M.dressed, undefined, 4); }
  else { strap(b, range(9).map((i): P2 => { const q = i / 8; return [lerp(back, d + 0.03, q), z + (kind === 'plain' ? 0 : 0.05 * (1 - q) ** 2)]; }), y, () => w, () => 0.042); if (kind === 'leaf') crocket(b, [-(d + 0.02), y, z - 0.05], [-1, 0, 0], [0, 0, 1], 0.12); if (kind === 'ball') knob(b, 'ball', [-(d - 0.02), y, z + 0.015], 0.17); }
}
/** Panels all round: what joiners and masons made from about 1300, and what the Victorians made again. */
function boxed(b: Builder, t: Throne, g: Rng): number {
  const { half: s, deep: d, high: H, top, fill, knob: k } = t.chair, T = 0.075, line = crest(top, s, H, g), post = 0.036, elbow = SEAT + g.range(0.24, 0.3), low = Math.min(...line.map((q) => q[1]));
  panelled(b, line, T, 0); follow(b, scaled(SLIM, 0.55), line.map(([y, z]): V3 => [-T - 0.004, y * 0.985, z - 0.012]));
  if (top === 'gable' || top === 'ogee') dress(b, line.map(([y, z]): V3 => [-T / 2, y, z]), 0.075, g.int(4, 7), 0.13); else if (top === 'square') { cresting(b, -T / 2, -s + 0.03, s - 0.03, H, g.range(0.09, 0.13)); } else if (top === 'steps') for (const [y, z] of [[-s * 0.83, H - 0.3], [-s * 0.5, H - 0.15], [0, H], [s * 0.5, H - 0.15], [s * 0.83, H - 0.3]]) knob(b, k === 'poppyhead' ? 'leaf' : k, [-T / 2, y, z], 0.13); else finial(b, [-T / 2, 0, H], 0.09);
  // The panel inside the outline, up to where the outline begins to close, and something in the head of it.
  filling(b, g, fill, -s + 0.07, s - 0.07, elbow + 0.04, low - 0.06, -T); { const c = (low + H) / 2 - (H - low) * 0.14, r = Math.min((H - low) * 0.3, s * 0.34); if (r > 0.06) { follow(b, scaled(SLIM, 0.36), foiled([0, c], r, g.int(3, 6)).map(([y, z]): V3 => [-T, y, z])); if (g.chance(0.5)) flower(b, [-T, 0, c], r * 0.42, [-1, 0, 0]); else shield(b, g, 0, c, r * 0.42, -T); } }
  for (const e of [-1, 1]) {
    // Back posts, and the sides, which come down in a curve from the back to the arm.
    const y = e * (s + post - 0.005), h = low + g.range(0, 0.001) + (top === 'square' ? 0.04 : 0.02), side = (o: number) => elbow - 0.03 + (Math.min(low - 0.1, elbow + 0.36) - elbow) * smooth(0.34, 0.02, o / d), zs = range(12).map((i) => (i / 11));
    b.block([-T - 0.012, y - post, 0], [0.012, y + post, h], M.dressed); knob(b, k, [-T / 2, y, h], k === 'poppyhead' ? 0.24 : 0.22);
    for (const f of [-1, 1]) b.grid(12, 2, M.dressed, (i, j) => ({ p: [-lerp(T, d, zs[i]), y + f * 0.024, j ? side(zs[i] * d) : 0], n: [0, f, 0], u: 0, v: 0, open: 0.95 })); b.grid(12, 2, M.dressed, (i, j) => ({ p: [-lerp(T, d, zs[i]), y + (j * 2 - 1) * 0.024, side(zs[i] * d)], n: [0, 0, 1], u: 0, v: 0, open: 1, layer: 1 }));
    const face = new Builder(); filling(face, g, fill === 'arms' || fill === 'bare' ? 'lights' : fill, -(d - T) / 2 + 0.03, (d - T) / 2 - 0.04, 0.1, elbow - 0.09); b.place(face, e > 0 ? 3 : 1, [-(d + T) / 2, y + e * 0.024]);
    b.block([-d - 0.02, y - post, 0], [-d + 0.05, y + post, elbow - 0.02], M.dressed); arm(b, t, y, elbow, d, T);
    b.block([-d - 0.035, y - post - 0.012, 0], [-d + 0.065, y + post + 0.012, 0.06], M.dressed);
  }
  b.block([-d, -s, SEAT - 0.05], [-T, s, SEAT], M.dressed); b.rect([-d + 0.02, -s, 0], [0, 2 * s, 0], [0, 0, SEAT - 0.05], [-1, 0, 0], M.dressed, 0.9); b.run(flat([[0, -0.03], [0.022, -0.02], [0.026, 0.02], [0.01, 0.032], [-0.02, 0.032]]), [-d, -s, SEAT - 0.03], [-d, s, SEAT - 0.03], [-1, 0, 0], [0, 0, 1]);
  filling(b, g, fill === 'linen' ? 'linen' : fill === 'foils' ? 'foils' : 'lights', -s + 0.03, s - 0.03, 0.05, SEAT - 0.08, -d + 0.02); return H;
}
/** Joined by someone who had seen drawings of Rome. */
function scrolled(b: Builder, t: Throne, g: Rng): number {
  const { half: s, deep: d, high: H, top, fill } = t.chair, T = 0.06, line = crest(top, s, H, g), low = Math.min(...line.map((q) => q[1])), elbow = SEAT + g.range(0.22, 0.28), legs = g.pick(['turned', 'scroll', 'twist'] as const), m = t.cover.gilt ? M.brass : M.dressed;
  if (top === 'oval') { // An oval in a frame of its own, held up by two uprights.
    const c = (SEAT + 0.3 + H) / 2, rz = (H - SEAT - 0.3) / 2, ring = range(41).map((i): V3 => { const a = (i / 40) * TAU; return [-T, Math.sin(a) * s * 0.86, c - Math.cos(a) * rz]; }); skin(b, fill === 'bare' ? M.cloth : M.dressed, 8, 40, (u, v) => { const a = v * TAU; return [-T - 0.03 * (1 - u * u), Math.sin(a) * s * 0.86 * u, c - Math.cos(a) * rz * u]; }, () => [1, 0, c], () => 0.9, fill === 'bare' ? Math.max(0, t.chair.cloth) : undefined);
    b.grid(41, 2, M.dressed, (i, j) => ({ p: j ? [0, 0, c] : [0, ring[i][1], ring[i][2]], n: [1, 0, 0], u: 0, v: 0, open: 1 })); b.grid(41, 2, M.dressed, (i, j) => ({ p: [j ? 0 : -T, ring[i][1], ring[i][2]], n: unit([0, ring[i][1] / s, (ring[i][2] - c) / rz]), u: 0, v: 0, open: 1 }));
    tube(b, ring, () => 0.034, m, 10); for (const e of [-1, 1]) { b.block([-T, e * s * 0.8 - 0.03, 0], [0, e * s * 0.8 + 0.03, c], M.dressed); crocket(b, [-T, e * s * 0.8, H - rz * 0.5], [0, e, 0], [0, 0, 1], 0.1, m); } if (fill !== 'bare') filling(b, g, 'arms', -s * 0.45, s * 0.45, c - rz * 0.62, c + rz * 0.66, -T - 0.03);
  } else {
    panelled(b, line, T, 0);
    if (top === 'shell') { // Ribs that spread from the middle, scalloped at the rim.
      const c = low - 0.02, n = 11, R = (a: number) => Math.min(s * 0.98, (H - c)) * (1 + 0.035 * Math.abs(Math.sin(a * n))); skin(b, m, 14, n * 8, (u, v) => { const a = v * Math.PI, q = R(a) * u; return [-T - 0.012 - (0.02 + 0.05 * Math.abs(Math.sin(a * n)) * u) * (0.35 + Math.sin(u * Math.PI * 0.9)), Math.cos(a) * q, c + Math.sin(a) * q]; }, () => [1, 0, c], (_, v) => 0.5 + 0.5 * Math.abs(Math.sin(v * Math.PI * n)));
    } else follow(b, scaled(SLIM, 0.85), line.map(([y, z]): V3 => [-T - 0.004, y * 0.98, z - 0.02]), m);
    if (top === 'pediment') { for (const e of [-1, 1]) b.run(flat([[0, -0.05], [0.05, -0.02], [0.055, 0.02], [0.08, 0.035], [0.08, 0.055], [0, 0.06]]), [-T, e * (s + 0.05), low - 0.01], [-T, 0, H + 0.03], [-1, 0, 0], unit([0, (H - low) * e, s])); b.run(flat([[0, -0.05], [0.04, -0.03], [0.06, 0.02], [0, 0.03]]), [-T, -s - 0.05, low - 0.03], [-T, s + 0.05, low - 0.03], [-1, 0, 0], [0, 0, 1]); }
    if (top === 'swans') for (const e of [-1, 1]) { const r = 0.075, path = [...range(14).map((i): P2 => { const q = i / 13; return [s * (1 - 0.72 * q), H - 0.02 + 0.15 * smooth(0, 1, q)]; }), ...curl([s * 0.28 - 0.02, H + 0.13 - r], r, Math.PI / 2 - 0.2, 1.15)], q = new Builder(); strap(q, path, 0, () => 0.045, (k) => lerp(0.05, 0.02, k), m); b.place(q, 1 * e, [-T / 2, 0]); }
    filling(b, g, fill, -s + 0.08, s - 0.08, elbow + 0.06, low - (top === 'shell' ? 0.06 : 0.07), -T); if (fill === 'bare') { const w = s - 0.09, f = b.verts.length; skin(b, M.cloth, 10, 12, (u, v) => { const a = u * 2 - 1, e = v * 2 - 1; return [-T - 0.045 * ((1 - a ** 4) * (1 - e ** 4)) ** 0.5, e * w, lerp(elbow + 0.06, low - 0.07, u)]; }, () => [1, 0, 1], () => 0.95, Math.max(0, t.chair.cloth)); for (let i = f; i < b.verts.length; i++) { b.verts[i].u = b.verts[i].p[1]; b.verts[i].v = b.verts[i].p[2]; } }
    if (g.chance(0.55) && top !== 'swans') swag(b, g, -s * 0.62, s * 0.62, low - 0.05, 0.13, 0.026, -T - 0.01, m);
  }
  if (top === 'swans' || top === 'shoulders' || top === 'round') { if (g.chance(0.6)) mitre(b, [-T / 2, 0, H + 0.01], 0.2, m); else knob(b, t.chair.knob === 'none' ? 'urn' : t.chair.knob, [-T / 2, 0, H], 0.2, m); } if (top !== 'oval' && t.chair.knob !== 'none') for (const e of [-1, 1]) knob(b, t.chair.knob, [-T / 2, e * (s - 0.03), low - 0.005 + (top === 'pediment' ? 0.05 : 0)], 0.15, m);
  for (const e of [-1, 1]) {
    const y = e * (s + 0.01), leg = (o: number, h: number) => { if (legs === 'scroll') strap(b, [...curl([o - 0.05, 0.055], 0.055, -Math.PI / 2, -0.75).reverse(), ...range(15).map((i): P2 => { const q = i / 14; return [o + 0.075 * Math.sin(q * TAU) * (1 - 0.3 * q) - 0.02, 0.09 + (h - 0.09) * q]; })], y, () => 0.034, () => 0.05); else if (legs === 'turned') spun(b, [-o, y, 0], ([[0.03, 0], [0.042, 0.03], [0.02, 0.07], [0.034, 0.13], [0.042, 0.22], [0.026, 0.36], [0.022, 0.5], [0.04, 0.55], [0.026, 0.6], [0.04, 0.72], [0.026, 0.9], [0.034, 1]] as P2[]).map(([r, z]) => [r, z * h]), M.dressed, 18); else twist(b, [-o, y, 0], 0.034, h, 2.5, M.dressed); };
    leg(d - 0.03, elbow - 0.02); if (top === 'oval') leg(0.06, SEAT); arm(b, t, y, elbow, d, T * 0.5);
    b.block([-d + 0.02, y - 0.02, 0.14], [-0.02, y + 0.02, 0.17], M.dressed); b.block([-d + 0.02, y - 0.02, SEAT - 0.1], [-0.02, y + 0.02, SEAT - 0.02], M.dressed);
  }
  b.block([-d - 0.01, -s - 0.02, SEAT - 0.045], [-T * 0.5, s + 0.02, SEAT], M.dressed); b.block([-d + 0.005, -s, SEAT - 0.12], [-d + 0.035, s, SEAT - 0.04], M.dressed); b.block([-d + 0.01, -s, 0.14], [-d + 0.05, s, 0.18], M.dressed);
  strap(b, range(13).map((i): P2 => [d - 0.03, 0.2 + i * 0.01]), 0, (q) => s * 0.7 * Math.sin(Math.PI * lerp(0.15, 0.85, q)), () => 0.03, m); return Math.max(H, 0);
}
/** Two frames like the letter X with a seat slung between them, which is how a Roman magistrate sat, and a bishop on a journey. */
function crossed(b: Builder, t: Throne, g: Rng): number {
  const { half: s, deep: d, high: H } = t.chair, elbow = SEAT + 0.27, up = Math.min(H, 1.5), n = g.pick([2, 2, 4, 5]), layer = Math.max(0, t.chair.cloth), studs = M.brass;
  for (let k = 0; k < n; k++) { const o = lerp(0.06, d - 0.04, k / (n - 1)), h = o < 0.1 ? up : elbow; for (const e of [-1, 1]) { const f = new Builder(), path = range(23).map((i): P2 => { const z = (i / 22) * h; return [e * s * 1.02 * -Math.cos(Math.PI * Math.min(1, z / elbow)), z]; }); strap(f, path, 0, () => 0.024, () => 0.052); b.place(f, 1, [-o, 0]); } b.block([-o - 0.03, -s - 0.05, 0], [-o + 0.03, s + 0.05, 0.045], M.dressed); const c = SEAT * 0.76; b.turn(flat([[0.05, 0], [0.05, 0.02], [0.001, 0.02]]), [-o, 0, c], studs, 14); }
  for (const e of [-1, 1]) { b.block([-d - 0.01, e * s - 0.035, elbow - 0.02], [-0.02, e * s + 0.035, elbow + 0.02], M.dressed); knob(b, 'ball', [-d + 0.02, e * s, elbow + 0.015], 0.15, studs); knob(b, 'ball', [-0.06, e * s, up], 0.2, studs); }
  // Velvet, nailed to the frame.
  for (const [x, n0] of [[-0.075, -1], [-0.045, 1]]) b.grid(13, 9, M.cloth, (i, j) => { const y = (i / 6 - 1) * s, z = lerp(elbow - 0.06, up - 0.06, j / 8), q = 1 - (y / s) ** 2; return { p: [x + 0.035 * q, y, z + (j === 0 ? 0.03 * q : -0.02 * q * (j / 8))], n: unit([n0, n0 * 0.3 * (y / s), 0]), u: y, v: z, open: 0.95, layer }; }); b.grid(13, 7, M.cloth, (i, j) => { const y = (i / 6 - 1) * s * 0.93, o = lerp(0.05, d, j / 6), q = 1 - (i / 6 - 1) ** 2; return { p: [-o, y, SEAT + 0.03 - 0.05 * q], n: unit([0, -0.15 * (i / 6 - 1), 1]), u: y, v: o, open: 0.9, layer }; });
  for (let i = 0; i <= 16; i++) for (const z of [up - 0.075, elbow - 0.03]) lump(b, 4, 7, studs, () => [-0.075, (i / 8 - 1) * s * 0.97, z], (u, a) => { const y = (i / 8 - 1) * s * 0.97, r = 0.011 * Math.sin((u * Math.PI) / 2 + 0.001), q = 0.035 * (1 - (y / s) ** 2); return [-0.076 + q - 0.008 * Math.cos((u * Math.PI) / 2), y + Math.cos(a) * r, z + Math.sin(a) * r]; }, () => 1);
  if (t.chair.cloth >= 0) shield(b, g, 0, (elbow + up) / 2, 0.11, -0.05); return up;
}
/** One block, hollowed out by someone with a pick: round like a tub, or square with sloping arms. */
function ancient(b: Builder, t: Throne, g: Rng): number {
  const { form, half: s, deep: d, high: H, fill } = t.chair, W = s + 0.13, D = d + 0.14, elbow = SEAT + g.range(0.16, 0.26); b.wear = 0.95;
  // Every edge has been sat on, moved, and buried: nothing is quite straight.
  const seed = g.range(0, 50), knock = (p: V3, k = 1): V3 => { const n = (a: number, c: number) => Math.sin(p[0] * 13 * a + p[1] * 9 * c + seed) * Math.sin(p[2] * 11 * a - p[1] * 7 * c + seed * 1.7); return [p[0] + 0.007 * k * n(1, 1.3), p[1] + 0.007 * k * n(1.4, 0.8), p[2] + 0.006 * k * n(0.8, 1.6) * smooth(0, 0.1, p[2])]; };
  if (form === 'tub') {
    const ring = (r: number, a: number): P2 => { const q = Math.PI * a; return a < 0 || a > 1 ? [0, 0] : [Math.sin(q) * r, -Math.cos(q) * r]; }, leg = Math.max(0.05, D - W), L = leg * 2 + Math.PI * W * 0.95;
    // A horseshoe in plan: along one side, round the back, and along the other.
    const plan = (v: number, r: number): P2 => { const u = v * L; if (u < leg) return [D - u, -r]; if (u > L - leg) return [D - (L - u), r]; const [x, y] = ring(r, (u - leg) / (L - 2 * leg)); return [W * 0.98 - x * 0.98, y]; }, lip = (v: number) => { const q = Math.abs(v - 0.5) * 2; return lerp(H, elbow, smooth(0.28, 0.82, q)) - 0.05 * smooth(0.93, 1, q); };
    const outer = (u: number, v: number): V3 => { const [o, y] = plan(v, W * lerp(1, 0.985, u)); return knock([-o, y, u * lip(v)]); }, inner = (u: number, v: number): V3 => { const [o, y] = plan(v, s * lerp(0.93, 1, u)); return knock([-o, y, lerp(SEAT - 0.02, lip(v), u)]); }, mid = (_: number, v: number): V3 => { const [o, y] = plan(v, (W + s) / 2); return [-o, y, 0.6]; };
    skin(b, M.dressed, 14, 60, outer, (u, v) => { const [, y] = plan(v, s); return [-W * 0.98, y * 0.5, u]; }); skin(b, M.dressed, 12, 60, inner, mid, (u) => 0.6 + 0.35 * u);
    skin(b, M.dressed, 5, 60, (u, v) => { const [o, y] = plan(v, lerp(W * 0.985, s, u)); return knock([-o, y, lip(v) + 0.022 * Math.sin(u * Math.PI)]); }, (_, v) => { const [o, y] = plan(v, (W + s) / 2); return [-o, y, 0]; }, () => 1);
    for (const v of [0, 1]) skin(b, M.dressed, 8, 4, (u, w) => { const h = lip(v), y = lerp(W * lerp(1, 0.985, u), s * lerp(0.9, 1, smooth(SEAT * 0.9, h, u * h)), w) * (v ? 1 : -1); return knock([-D - 0.014 * Math.sin(w * Math.PI) * (1 - u ** 6), y, u * h + 0.022 * Math.sin(w * Math.PI) * smooth(0.85, 1, u)]); }, () => [0, 0, 0.3], () => 1);
    const front = new Builder(); front.rect([0, -s - 0.01, 0], [0, 2 * s + 0.02, 0], [0, 0, SEAT], [-1, 0, 0], M.dressed); if (fill !== 'bare') plait(front, -s + 0.06, s - 0.06, SEAT * 0.62, 0.13, fill === 'plait' ? 3 : 2, 0); b.place(front, 0, [-D + 0.05, 0]);
    b.grid(7, 7, M.dressed, (i, j) => { const o = lerp(0.05, D - 0.05, i / 6), y = (j / 3 - 1) * s; return { p: [-o, y, SEAT - 0.025 * (1 - (j / 3 - 1) ** 2) * Math.sin((Math.PI * i) / 6)], n: [0, 0, 1], u: 0, v: 0, open: 0.75 }; });
    // A band of plaiting, or grooves, round the outside of the back.
    if (fill === 'plait' || fill === 'roses') for (let k = 0; k < 2; k++) { const N = 160; tube(b, range(N + 1).map((i): V3 => { const v = lerp(0.02, 0.98, i / N), a = v * TAU * 9 + k * Math.PI, z = lip(v) * 0.94 - 0.09 + 0.035 * Math.sin(a), [o, y] = plan(v, W + 0.006 + 0.006 * Math.cos(a * 2 + k * Math.PI)); return [-o, y, z]; }), () => 0.0105, M.dressed, 6); }
    else for (const f of [0.05, 0.09]) tube(b, range(81).map((i): V3 => { const v = i / 80, [o, y] = plan(v, W); return [-o, y, lip(v) - f]; }), () => 0.011, M.dressed, 6);
  } else {
    // Three stones: a seat, and a back with shoulders, with cheeks that slope from one to the other.
    const T = 0.15, line: P2[] = range(17).map((i) => { const y = (i / 8 - 1) * W, q = Math.abs(y) / W; return [y, H - g.range(0, 0.0001) - 0.16 * smooth(0.6, 1, q)]; }), back = new Builder(); panelled(back, line, T, 0); filling(back, g, fill, -s + 0.03, s - 0.03, SEAT + 0.08, H - 0.2, -T); b.append(back);
    for (const e of [-1, 1]) { const top = (o: number) => lerp(H * 0.86, elbow, smooth(T, d * 0.75, o)), y0 = e * s, y1 = e * W; for (const [y, n] of [[y0, -e], [y1, e]]) b.grid(14, 2, M.dressed, (i, j) => { const o = lerp(T * 0.5, D, i / 13); return { p: [-o, y, j ? top(o) : 0], n: [0, n, 0], u: 0, v: 0, open: 0.9 }; }); b.grid(14, 5, M.dressed, (i, j) => { const o = lerp(T * 0.5, D, i / 13), q = j / 4; return { p: [-o, lerp(y0, y1, q), top(o) + 0.02 * Math.sin(q * Math.PI)], n: unit([0, (q - 0.5) * e, 1]), u: 0, v: 0, open: 1 }; }); b.rect([-D, Math.min(y0, y1), 0], [0, W - s, 0], [0, 0, top(D) + 0.01], [-1, 0, 0], M.dressed);
      const face = new Builder(), L = D - T; follow(face, scaled(SLIM, 0.6), onWall([[-L / 2 + 0.06, 0.1], [-L / 2 + 0.06, elbow - 0.1], [L / 2 - 0.08, elbow - 0.1], [L / 2 - 0.08, 0.1], [-L / 2 + 0.06, 0.1]])); if (fill === 'plait') plait(face, -L / 2 + 0.1, L / 2 - 0.12, elbow / 2, 0.16, 3, 0); b.place(face, e > 0 ? 3 : 1, [-(D + T) / 2, y1]); }
    b.block([-D + 0.06, -s - 0.01, 0], [-T * 0.5, s + 0.01, SEAT], M.dressed); const face = new Builder(); follow(face, scaled(SLIM, 0.6), onWall([[-s + 0.06, 0.08], [-s + 0.06, SEAT - 0.07], [s - 0.06, SEAT - 0.07], [s - 0.06, 0.08], [-s + 0.06, 0.08]])); b.place(face, 0, [-D + 0.06, 0]);
  }
  for (const v of b.verts) v.p = knock(v.p, form === 'tub' ? 0.3 : 1); b.wear = 0; return H;
}
/** Chairs of the last sixty years. */
function modern(b: Builder, t: Throne, g: Rng): number {
  const { form, half: s, deep: d, high: H } = t.chair;
  if (form === 'blades') {
    // Thin boards side by side, each sawn to a slightly different line, so that together they make a hollow for a person.
    const n = g.int(9, 19), lean = g.range(0.08, 0.2), swell = g.range(-0.3, 0.34), w = Math.min(0.02, (s / n) * 0.62), zs = [0, 0.02, ...range(12).map((i) => 0.06 + i * 0.032), SEAT - 0.02, SEAT, ...range(22).map((i) => SEAT + 0.012 + i * i * ((H - SEAT - 0.012) / 441))];
    for (let i = 0; i < n; i++) { const q = (i / (n - 1)) * 2 - 1, top = H * (1 - swell * q * q), k = (z: number) => (z > SEAT ? (z - SEAT) * ((top - SEAT) / (H - SEAT)) + SEAT : z), wing = 0.26 * Math.abs(q) ** 5, back = (z: number) => 0.16 - lean * smooth(SEAT * 0.5, H, z) - 0.05 * Math.sin(Math.PI * Math.min(1, z / SEAT)) + 0.02 * q * q, inner = 0.075 * (1 - q * q);
      const front = (z: number) => (z <= SEAT ? d + 0.1 - 0.12 * Math.sin((Math.PI * z) / SEAT) ** 1.5 : back(z) + 0.16 - inner + 0.06 * Math.exp(-(((z - SEAT - 0.22) / 0.12) ** 2)) + (d - 0.12) * smooth(0.13, 0, (z - SEAT) * (1 + 2 * (1 - q * q))) * 0.45 + wing * smooth(SEAT + 0.42, SEAT + 0.24, z) * 1.6), f = new Builder(); fin(f, q * (s + 0.06), w, zs, back, front); for (const v of f.verts) v.p[2] = k(v.p[2]); b.append(f); }
    for (const [o, z] of [[0.16, 0.1], [d - 0.02, 0.1], [0.13, SEAT + 0.4]]) tube(b, [[-o - 0.03, -s - 0.09, z], [-o - 0.03, s + 0.09, z]], () => 0.012, M.steel, 10); return H;
  }
  if (form === 'slabs') {
    // A few slabs, a gap between each and the next, and a cross that is only the light coming through.
    const T = g.range(0.09, 0.13), up = Math.max(H, 1.35), c = lerp(0.72, 0.8, g.next()) * up, slot = 0.022, arms = g.pick(['both', 'both', 'left', 'right'] as const), reach = s * g.range(0.55, 0.8), w = s + 0.08, gold = g.chance(0.6);
    for (const [y0, y1, z0, z1] of [[-w, -slot, c + slot, up], [slot, w, c + slot, up], [-w, -slot, 0, c - slot], [slot, w, 0, c - slot], [-w, -reach, c - slot - 0.001, c + slot + 0.001], [reach, w, c - slot - 0.001, c + slot + 0.001], [-slot - 0.001, slot + 0.001, 0, SEAT + 0.14], [-slot - 0.001, slot + 0.001, up - 0.09, up]]) b.block([-T, y0, z0], [0, y1, z1], M.dressed);
    if (gold) b.rect([-T * 0.35, -reach - 0.01, SEAT + 0.1], [0, 2 * reach + 0.02, 0], [0, 0, up - 0.15 - SEAT], [-1, 0, 0], M.brass, 0.9);
    const h = 0.13; b.block([-d - 0.05, -s, SEAT - h], [-T - 0.02, s, SEAT], M.dressed); b.block([-d + 0.06, -s + 0.14, 0], [-T - 0.12, s - 0.14, SEAT - h - 0.012], M.dressed);
    for (const e of [-1, 1]) if (arms === 'both' || (arms === 'left') === e < 0) { const y = e * (s + 0.06); b.block([-d - 0.02, Math.min(y - 0.05, y + 0.05), 0], [-T - 0.02, Math.max(y - 0.05, y + 0.05), SEAT + g.range(0.2, 0.26)], M.dressed); } return up;
  }
  if (form === 'horseshoe') {
    // A band that goes round behind and sinks to the arms: whole, or made of staves.
    const R = s + 0.09, staves = g.chance(0.55), up = Math.min(H, 1.45), turn = g.range(1.28, 1.5), c = R + 0.02, lip = (a: number) => lerp(up, SEAT + 0.19, smooth(0.2, 0.95, Math.abs(a) / turn)) , T = 0.035, lean = g.range(0.02, 0.09);
    if (staves) { const n = g.int(19, 31); for (let i = 0; i < n; i++) { const a = ((i / (n - 1)) * 2 - 1) * turn, h = lip(a), q = new Builder(); q.block([-0.018, -0.02, 0], [0.018, 0.02, h], M.dressed); for (const v of q.verts) v.p[0] += lean * (v.p[2] / up) ** 2; b.place(q, a / (Math.PI / 2), [-c + Math.cos(a) * R, Math.sin(a) * R]); } for (const f of [0, 1]) tube(b, range(41).map((i): V3 => { const a = ((i / 40) * 2 - 1) * turn, z = f ? lip(a) + 0.01 : 0.05, r = R + lean * (z / up) ** 2; return [-c + Math.cos(a) * r, Math.sin(a) * r, z]; }), () => 0.027, M.dressed, 10); }
    else { const wall = (r: number) => (u: number, v: number): V3 => { const a = (v * 2 - 1) * turn, z = u * lip(a), q = r + lean * (z / up) ** 2; return [-c + Math.cos(a) * q, Math.sin(a) * q, z]; }, mid = wall(R); skin(b, M.dressed, 12, 48, wall(R + T), mid); skin(b, M.dressed, 12, 48, wall(R - T), mid, () => 0.8); skin(b, M.dressed, 4, 48, (u, v) => { const p = wall(R + T * (1 - 2 * u))(1, v); return [p[0], p[1], p[2] + 0.02 * Math.sin(u * Math.PI)]; }, (_, v) => { const p = mid(0.5, v); return p; }); for (const v of [0, 1]) skin(b, M.dressed, 8, 4, (u, w) => { const p = wall(R + T * (1 - 2 * w))(u, v); return [p[0] - 0.02 * Math.sin(w * Math.PI), p[1], p[2]]; }, (u) => mid(u, 0.5)); }
    b.turn(rounded([[R * 0.82, SEAT - 0.09], [R * 0.93, SEAT - 0.06], [R * 0.93, SEAT - 0.01], [R * 0.85, SEAT], [0.001, SEAT - 0.02]], 3), [-c, 0, 0], M.dressed, 48); b.turn(rounded([[R * 0.55, 0], [R * 0.5, 0.06], [R * 0.4, SEAT * 0.5], [R * 0.7, SEAT - 0.08]], 3), [-c, 0, 0], M.dressed, 48); return up;
  }
  // One sheet: up from the floor, back for the seat, and up again behind.
  const up = Math.max(H, 1.3), r = 0.12, curlOver = g.range(-0.05, 0.3), path: P2[] = [[d * 0.42, 0.012], ...range(9).map((i): P2 => { const a = (i / 8) * Math.PI; return [d - r + 0.05 + Math.sin(a) * r * 0.9 + 0.02, 0.012 + (SEAT - 0.024) / 2 - Math.cos(a) * (SEAT - 0.024) / 2]; }), [d * 0.6, SEAT - 0.02], [0.3, SEAT - 0.02], ...range(16).map((i): P2 => { const q = i / 15; return [0.2 * (1 - q) ** 3 + 0.03 + 0.1 * (1 - q) + curlOver * smooth(0.55, 1, q) ** 1.6 * 0.8, SEAT + 0.03 + (up - SEAT - 0.03) * q ** 0.92]; })];
  const fine = range(97).map((i): P2 => { const u = (i / 96) * (path.length - 1), k = Math.min(path.length - 2, Math.floor(u)), f = u - k, at = (j: number) => path[Math.min(path.length - 1, Math.max(0, j))], [a, m, c, e] = [at(k - 1), at(k), at(k + 1), at(k + 2)]; return [0, 1].map((q) => 0.5 * (2 * m[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * m[q] + 4 * c[q] - e[q]) * f * f + (3 * m[q] - a[q] - 3 * c[q] + e[q]) * f ** 3)) as P2; }), narrow = g.range(0.45, 1.0); strap(b, fine, 0, (q) => (s + 0.06) * lerp(1, narrow, smooth(0.6, 1, q)) * Math.sqrt(1 - 0.9 * smooth(0.93, 1.02, q)), () => 0.026);
  for (const e of [-1, 1]) { const y = e * (s + 0.04), z = SEAT + 0.24; tube(b, [[-0.1, y, z + 0.02], [-0.24, y, z + 0.01], [-d + 0.06, y, z], [-d, y, z - 0.03], [-d - 0.01, y, z - 0.1], [-d + 0.02, y, SEAT - 0.02]], () => 0.017, t.chair.stuff.m === M.steel ? M.dressed : M.steel, 10); } return up;
}

// ---- What is over it ----

/** A column that winds like barley sugar. */
export function twist(b: Builder, at: V3, r: number, h: number, turns: number, m: Material = M.dressed) { const N = Math.ceil(Math.abs(turns) * 16), n = 20; b.grid(N + 1, n + 1, m, (i, j) => { const t = i / N, a = (j / n) * TAU, w = t * turns * TAU, q = 0.32 * r * smooth(0, 0.05, t) * smooth(1, 0.95, t), k = r * (1 - 0.12 * Math.cos(2 * (a - w))); return { p: [at[0] + Math.cos(a) * k + Math.cos(w) * q, at[1] + Math.sin(a) * k + Math.sin(w) * q, at[2] + t * h], n: unit([Math.cos(a), Math.sin(a), -0.5 * Math.sin(a - w) * q * turns * TAU / h / r * 0.6]), u: 0, v: 0, open: 0.75 + 0.25 * Math.cos(a - w) }; }); }
const column = (b: Builder, t: Throne, at: V3, r: number, h: number, leaf: Material) => classicalColumn(b, t.cover.column, t.cover.order, at, r, h, leaf);
/** A column with its base and capital, `h` tall in all. Its leaves and scrolls are of `leaf`. */
export function classicalColumn(b: Builder, kind: Throne['cover']['column'], order: Throne['cover']['order'], at: V3, r: number, h: number, leaf: Material) {
  const [x, y, z] = at, cap = order === 'corinthian' ? r * 2.6 : order === 'ionic' ? r * 1.1 : r * 0.9, foot = r * 1.1, up = h - cap;
  b.block([x - r * 1.5, y - r * 1.5, z], [x + r * 1.5, y + r * 1.5, z + foot * 0.4], M.dressed); spun(b, [x, y, z + foot * 0.4], [[1.42, 0], [1.46, 0.12], [1.3, 0.24], [1.12, 0.32], [1.2, 0.45], [1.1, 0.55], [1.0, 0.62]].map(([a, c]) => [a * r, c * r]), M.dressed, 28);
  const z0 = z + foot * 0.4 + 0.6 * r, long = z + up - z0; if (kind === 'square') { b.block([x - r * 0.9, y - r * 0.9, z0 - r * 0.62], [x + r * 0.9, y + r * 0.9, z + up], M.dressed); const f = new Builder(); follow(f, scaled(SLIM, 0.3), onWall([[-r * 0.55, z0 + 0.06], [-r * 0.55, z + up - 0.06], [r * 0.55, z + up - 0.06], [r * 0.55, z0 + 0.06], [-r * 0.55, z0 + 0.06]])); for (let k = 0; k < 4; k++) b.place(f, k, [x - [1, 0, -1, 0][k] * r * 0.9, y - [0, 1, 0, -1][k] * r * 0.9]); }
  else if (kind === 'twisted') twist(b, [x, y, z0 - 0.01], r * 0.86, long + 0.02, long / (r * 5.2)); else { const n = kind === 'fluted' ? 96 : 24, N = 8; b.grid(N + 1, n + 1, M.dressed, (i, j) => { const q = i / N, a = (j / n) * TAU, f = kind === 'fluted' ? 0.09 * Math.abs(Math.sin(a * 8)) ** 0.6 : 0, k = r * (0.98 - 0.13 * q ** 1.6) * (1 - 0.09 + f + (kind === 'fluted' ? 0 : 0.09)), e = kind === 'fluted' ? 0.5 * Math.cos(a * 8) * Math.sign(Math.sin(a * 8)) : 0; return { p: [x + Math.cos(a) * k, y + Math.sin(a) * k, z0 + q * long], n: unit([Math.cos(a) + Math.sin(a) * e, Math.sin(a) - Math.cos(a) * e, 0]), u: 0, v: 0, open: kind === 'fluted' ? 0.55 + 0.45 * Math.abs(Math.sin(a * 8)) : 1 }; }); }
  const c = z + up; b.turn(rounded([[r * 0.85, -r * 0.1], [r * 1.02, -r * 0.03], [r * 0.85, r * 0.05]], 3), [x, y, c], leaf, 24);
  if (order === 'doric') spun(b, [x, y, c], [[0.85, 0], [0.88, 0.2], [1.2, 0.5], [1.25, 0.6]].map(([a, q]) => [a * r, q * r]), M.dressed, 28);
  else if (order === 'ionic') { spun(b, [x, y, c], [[0.85, 0], [1.15, 0.4], [1.1, 0.75]].map(([a, q]) => [a * r, q * r]), M.dressed, 24); const v = new Builder(); for (const e of [-1, 1]) { const f = new Builder(); strap(f, curl([e * r * 1.05, c + r * 0.3], r * 0.52, Math.PI / 2, -e * 1.6), 0, () => r * 1.12, (q) => r * lerp(0.16, 0.08, q), leaf); v.place(f, 1); } b.place(v, 0, [x, y]); }
  else { spun(b, [x, y, c], [[0.84, 0], [0.86, 1.2], [1.0, 1.9], [1.3, 2.3]].map(([a, q]) => [a * r, q * r]), M.dressed, 20); for (const [row, k] of [[0, 0], [1, 0.5]]) for (let i = 0; i < 8; i++) { const a = ((i + k) / 8) * TAU, d: V3 = [Math.cos(a), Math.sin(a), 0]; crocket(b, [x + d[0] * r * 0.82, y + d[1] * r * 0.82, c + r * (0.1 + row * 0.85)], d, [0, 0, 1], r * (row ? 1.05 : 0.95), leaf, 8); } for (let i = 0; i < 4; i++) { const a = ((i + 0.5) / 4) * TAU, d: V3 = [Math.cos(a), Math.sin(a), 0]; crocket(b, [x + d[0] * r * 1.0, y + d[1] * r * 1.0, c + r * 1.75], d, [0, 0, 1], r * 0.72, leaf, 8); } }
  b.block([x - r * 1.35, y - r * 1.35, z + h - r * 0.28], [x + r * 1.35, y + r * 1.35, z + h], M.dressed);
}
/** A pointed or a round gable over the front, or two curves that stop short of one another. */
export function fronton(b: Builder, g: Rng, kind: 'pediment' | 'round' | 'swans', half: number, z: number, leaf: Material) {
  const h = half * (kind === 'pediment' ? g.range(0.42, 0.62) : 0.5), n = 25, line: P2[] = range(n).map((i) => { const q = (i / (n - 1)) * 2 - 1; return [q * half, kind === 'pediment' ? h * (1 - Math.abs(q)) : h * (Math.sqrt(1.5625 - q * q) - 0.75) * 2]; }), D = 0.34, lip = flat([[0, -0.06], [0.03, -0.055], [0.04, -0.02], [0.09, 0.01], [0.1, 0.05], [0, 0.055]]);
  if (kind === 'swans') for (const e of [-1, 1]) { const r = half * 0.15, f = new Builder(), path = [...range(20).map((i): P2 => { const q = i / 19; return [half * (1 - 0.74 * q), h * 1.05 * smooth(-0.15, 1, q) - 0.02]; }), ...curl([half * 0.26 - r * 0.1, h * 1.05 - r - 0.02], r, Math.PI / 2 - 0.15, 1.3)]; strap(f, path, 0, () => D / 2, (q) => lerp(0.13, 0.03, q)); flower(f, [-(half * 0.26 - r * 0.1), -D / 2 - 0.005, h * 1.05 - r - 0.02], r * 0.5, [0, -1, 0], leaf); b.place(f, e, [D / 2, 0, z]); }
  else { b.grid(n, 2, M.dressed, (i, j) => ({ p: [0.03, line[i][0], z + j * line[i][1]], n: [-1, 0, 0], u: 0, v: 0, open: 0.8 })); b.grid(n, 2, M.dressed, (i, j) => ({ p: [D, line[i][0], z + j * line[i][1]], n: [1, 0, 0], u: 0, v: 0, open: 1 }));
    // The moulding over it bends with the curve in one piece; a pointed one is two straight pieces that meet in a mitre.
    const edge = range(n - 1).map((i): P2 => { const [a, c] = [line[i], line[i + 1]], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(a[1] - c[1]) / l, (c[0] - a[0]) / l]; }), ups = range(n).map((i): P2 => { const a = edge[Math.max(0, i - 1)], c = edge[Math.min(n - 2, i)], k = 1 + a[0] * c[0] + a[1] * c[1]; return [(a[0] + c[0]) / k, (a[1] + c[1]) / k]; });
    for (const [from, to] of kind === 'round' ? [[0, n - 1]] : [[0, (n - 1) / 2], [(n - 1) / 2, n - 1]]) {
      const face = (i: number) => (kind === 'round' ? ups[i] : edge[from]), count = to - from + 1;
      for (const run of lip) b.grid(count, run.length, M.dressed, (k, j) => { const i = from + k, q = run[j], u = ups[i], f = face(i); return { p: [0.03 - q.p[0], line[i][0] + u[0] * q.p[1], z + line[i][1] + u[1] * q.p[1]], n: unit([-q.n[0], f[0] * q.n[1], f[1] * q.n[1]]), u: 0, v: 0, open: q.open, layer: 1 }; });
      b.grid(count, 2, M.dressed, (k, j) => { const i = from + k, u = ups[i], f = face(i); return { p: [j ? D : 0.03, line[i][0] + u[0] * 0.05, z + line[i][1] + u[1] * 0.05], n: [0, f[0], f[1]], u: 0, v: 0, open: 1, layer: 1 }; });
    }
    if (g.chance(0.5)) shield(b, g, 0, z + h * 0.42, h * 0.2, 0.03); else { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, r = h * (i % 2 ? 0.34 : 0.26); tube(b, [[0.02, 0, z + h * 0.4], [0.015, Math.cos(a) * r, z + h * 0.4 + Math.sin(a) * r]], (q) => 0.014 * (1 - 0.8 * q), leaf, 5); } } }
  return z + h;
}
/** Columns, with a cornice that follows the platform's plan and one of six things on it. */
function columns(t: Throne, g: Rng): Builder {
  const b = new Builder(), { half, reach, high, plan } = t.stage, { crown } = t.cover, w = Math.min(half - 0.08, 1.06), r = Math.min(reach - 0.1, 1.5), line = outline(plan, w, r), z = high + g.range(2.3, 2.75), leaf = t.cover.gilt ? M.brass : M.dressed, R = g.range(0.062, 0.085), base = g.chance(0.5) ? g.range(0.5, 0.9) : 0;
  const spots: P2[] = plan === 'square' ? [[r - 0.13, w - 0.13]] : plan === 'canted' ? [[r - 0.13 - Math.min(w, r) * 0.2, w - 0.13 - Math.min(w, r) * 0.12]] : [[r * 0.72, w * 0.74]]; if (g.chance(0.35)) spots.push([0.16, w - 0.13]);
  for (const [o, y] of spots) for (const e of [-1, 1]) { if (base) { b.block([-o - R * 1.6, e * y - R * 1.6, high], [-o + R * 1.6, e * y + R * 1.6, high + base], M.dressed); around(b, [[o - R * 1.6, e * y - R * 1.6], [o + R * 1.6, e * y - R * 1.6], [o + R * 1.6, e * y + R * 1.6], [o - R * 1.6, e * y + R * 1.6]], flat([[0, -0.05], [0.025, -0.02], [0.02, 0.0], [0, 0.01]]), high + base); } column(b, t, [-o, e * y, high + base], R, z - high - base, leaf); }
  // Beam, frieze and cornice, a ceiling, and a row of little blocks.
  const f = g.range(0.12, 0.2), c = f + 0.12; around(b, line, flat([[-0.02, 0], [0.0, 0], [0.0, 0.05], [0.014, 0.055], [0.014, 0.1], [0.03, 0.115], [0.0, 0.12], [0.0, c], [0.03, c + 0.02], [0.034, c + 0.06], [0.11, c + 0.085], [0.12, c + 0.12], [0.15, c + 0.16], [0.15, c + 0.18], [0, c + 0.19]]), z); lid(b, line, z + c + 0.189, 1); around(b, inset(line, 0.2), flat([[0, 0.12], [0, 0]]).map((q) => q.map((v) => ({ ...v, n: [-v.n[0], v.n[1]] as P2 }))), z); lid(b, line, z + 0.001, -1, M.dressed, 0.7);
  const sky = g.pick(['rays', 'stars', 'boards'] as const), mid = r * 0.5; if (sky === 'stars') { const q = inset(line, 0.16); b.grid(q.length, 2, M.starred, (i, j) => ({ p: [j ? -0.02 : -q[i][0], q[i][1], z - 0.004], n: [0, 0, -1], u: q[i][1] + 2, v: j ? 0 : q[i][0], open: 0.8 })); } if (sky === 'rays') for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, k = mid * (i % 2 ? 0.86 : 0.6); tube(b, [[-mid, 0, z - 0.012], [-mid + Math.cos(a) * k, Math.sin(a) * k, z - 0.005]], (q) => 0.022 * (1 - 0.85 * q), M.brass, 5); }
  const teeth = c + 0.055, long = plan !== 'round'; if (long) onEdges(b, line, z, (L, _, o) => { const n = Math.round(L / 0.075); for (let i = 0; i < n; i++) { const y = ((i + 0.5) / n - 0.5) * L; o.block([-0.075, y - 0.02, teeth - 0.03], [-0.02, y + 0.02, teeth + 0.022], M.dressed); } });
  if (g.chance(0.6)) onEdges(b, line, z, (L, _, o) => { if (plan === 'round' ? L > 0.5 : L > 0.35) swag(o, g, -L / 2 + 0.1, L / 2 - 0.1, 0.12 + f * 0.82, f * 0.5, 0.024, 0, leaf); });
  const over = z + c + 0.19, centre: V3 = [-r * 0.5, 0, over]; let tip = over;
  if (crown === 'pediment' || crown === 'round' || crown === 'swans') { const q = new Builder(), wide = plan === 'square' ? w + 0.08 : plan === 'canted' ? w * 0.7 : w * 0.66; tip = fronton(q, g, crown, wide, 0, leaf); b.place(q, 0, [-r - 0.02 + (plan === 'round' ? 0.12 : 0), 0, over]); tip += over; const at: V3 = [-r + 0.15, 0, crown === 'swans' ? over : tip + 0.03]; if (crown === 'swans') { b.block([at[0] - 0.09, -0.09, over], [at[0] + 0.09, 0.09, over + 0.12], M.dressed); mitre(b, [at[0], 0, over + 0.12], 0.42, leaf); } else if (g.chance(0.5)) mitre(b, at, 0.32, leaf); else knob(b, 'urn', at, 0.3, leaf); }
  if (crown === 'dome') { const n = 8, H = g.range(0.6, 1.0), Q = Math.min(w, r * 0.5) * 0.92, onion = g.chance(0.5), pts = range(15).map((i): P2 => { const q = i / 14; return onion ? [Q * (Math.cos(q * Math.PI * 0.5) ** 0.8 * (1 + 0.1 * Math.sin(q * Math.PI)) + 0.04), H * (0.65 * Math.sin(q * Math.PI * 0.5) + 0.35 * q * q * q)] : [Q * Math.cos(q * Math.PI * 0.485), H * Math.sin(q * Math.PI * 0.485)]; }), at: V3 = [centre[0], 0, over]; b.turn(rounded(pts, 1), at, M.dressed, 48); for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * TAU; tube(b, pts.map(([q, h]): V3 => [at[0] + Math.cos(a) * q, Math.sin(a) * q, at[2] + h]), () => 0.022, leaf, 6); } tip = over + pts[14][1]; mitre(b, [at[0], 0, tip - 0.01], 0.34, leaf); }
  if (crown === 'crown') { const n = plan === 'square' ? 4 : 8, H = g.range(0.8, 1.3), Q = Math.min(w, r * 0.5) * (n === 4 ? 1.25 : 0.95); for (let k = 0; k < n; k++) { const a = n === 4 ? (k + 0.5) / 4 * TAU : (k / n) * TAU, q = new Builder(); strap(q, [...curl([Q, 0.1], 0.09, -0.2, -0.85).reverse(), ...range(24).map((i): P2 => { const u = i / 23; return [lerp(Q - 0.02, 0.05, u ** 0.85) + 0.16 * Q * Math.sin(u * TAU) , 0.19 + (H - 0.19) * (0.25 * u + 0.75 * smooth(0, 1, u))]; })], 0, () => 0.04, (u) => lerp(0.06, 0.035, u)); crocket(q, [-Q * 0.62, 0, H * 0.4], [-0.7, 0, 0.7], [0.7, 0, 0.7], 0.12, leaf); b.place(q, (a / Math.PI) * 2 + 2, centre); } tip = over + H; spun(b, [centre[0], 0, tip - 0.06], [[0.03, 0], [0.12, 0.03], [0.12, 0.07], [0.03, 0.1]], leaf); mitre(b, [centre[0], 0, tip + 0.02], 0.4, leaf); }
  if (crown === 'flat' || g.chance(0.55)) { const k = plan === 'round' ? [5, 13] : range(line.length).slice(1, -1), q = inset(line, 0.02); for (const i of k) knob(b, 'urn', [-q[i][0] + 0.03, q[i][1] * 0.97, over], 0.32, leaf); if (crown === 'flat') { mitre(b, [-r + 0.2, 0, over], 0.4, leaf); } }
  return b;
}
/** A tower of open arches, each storey smaller than the last, and a spire on it. How many sides, how many storeys, what arches, what gables: all by lot. */
function spire(t: Throne, g: Rng): Builder {
  const b = new Builder(), { sides: n, storeys, arch, hung, gilt, crown } = t.cover, { high, half, reach } = t.stage, leaf = gilt ? M.brass : M.dressed, R0 = Math.min(half - 0.1, reach / 2 - 0.1, 1.0), mid = reach / 2 - 0.03, tan = Math.tan(Math.PI / n), straight = g.chance(0.5), parapet = g.pick(['cresting', 'teeth', 'none'] as const), flyers = g.chance(0.5), top0 = high + g.range(2.35, 2.75);
  const corner = (k: number, r: number): P2 => { const a = Math.PI + ((k + 0.5) / n) * TAU; return [mid * -1 + (Math.cos(a) * r) / Math.cos(Math.PI / n), (Math.sin(a) * r) / Math.cos(Math.PI / n)]; }, turned = (s: Builder, k: number, r: number, z: number) => { const a = (k / n) * TAU; b.place(s, k * (4 / n), [-mid - Math.cos(a) * r, -Math.sin(a) * r, z]); };
  // Posts: all of them, or only those at the back, with the front corners hanging free.
  for (let k = 0; k < n; k++) {
    const [x, y] = corner(k, R0 * 0.985), front = x < -mid - 0.01 && (hung || (n > 4 && x < -mid - R0 * 0.9)); if (front) { spun(b, [x, y, top0 - 0.24], [[0.001, 0], [0.025, 0.02], [0.05, 0.08], [0.03, 0.13], [0.05, 0.18], [0.05, 0.25]], leaf, 12); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; crocket(b, [x + Math.cos(a) * 0.03, y + Math.sin(a) * 0.03, top0 - 0.19], [Math.cos(a), Math.sin(a), 0], [0, 0, 1], 0.075, leaf, 7); } continue; }
    const q = new Builder(), w = 0.042; q.block([-w * 1.5, -w * 1.5, 0], [w * 1.5, w * 1.5, 0.3], M.dressed); q.block([-w, -w, 0.3], [w, w, top0 - high + 0.02], M.dressed); for (const h of [0.3, (top0 - high) * 0.55]) around(q, [[-w, -w], [w, -w], [w, w], [-w, w]], flat([[0, -0.03], [0.025, -0.01], [0.02, 0.012], [0, 0.03]]), h); for (const [e, f] of [[-1, 0], [0, 1], [0, -1]] as P2[]) q.shaft([e * w, f * w, 0.3], 0.014, top0 - high, M.dressed, 8); b.place(q, (k + 0.5) * (4 / n), [x, y, high]);
  }
  let z = top0, r = R0;
  for (let s = 0; s < storeys; s++) {
    const first = s === 0, a = r * tan, A = a * 0.92, rise = A * (arch === 'ogee' ? 1.5 : arch === 'pointed' ? 1.35 : 1.0), leg = first ? 0 : g.range(0.45, 1.0), h = leg + rise + 0.1, side = new Builder(), k = Math.min(1, 0.45 + a), D = 0.05;
    const line: P2[] = arch === 'ogee' ? ogee(A, rise, 8) : arch === 'pointed' ? pointed(0, A, A * 1.45, 0, 8) : trefoil(0, A, 0), peak = Math.max(...line.map((q) => q[1])), head = leg + peak + 0.07, wide: P2[] = [[-a, 0], ...line, [a, 0]], H = Math.max(h, head);
    for (const [x, m] of (first ? [[0, -1], [D, 1]] : [[0, -1]])) side.grid(wide.length, 2, M.dressed, (i, j) => ({ p: [x, wide[i][0], j ? H : leg + wide[i][1]], n: [m, 0, 0], u: 0, v: 0, open: 0.9 }));
    side.grid(wide.length, 2, M.dressed, (i, j) => ({ p: [j ? D : 0, wide[i][0], leg + wide[i][1]], n: unit([0, -Math.sign(wide[i][0]) * 0.5, -0.8]), u: 0, v: 0, open: 0.7 })); if (!first) { side.rect([D, -a, 0], [0, 2 * a, 0], [0, 0, H], [-1, 0, 0], gilt ? M.starred : M.dressed, 0.55); const m = Math.max(1, Math.round(a / 0.13)); lights(side, -A * 0.96, A * 0.96, 0.03, leg + peak * 0.45, m, 0.32, D); }
    follow(side, scaled(SLIM, 0.62 * k), line.map(([y, q]): V3 => [0, y, leg + q])); if (arch !== 'trefoil') { const c = cusped(line, A * 0.4); follow(side, scaled(SLIM, 0.45 * k), c.map(([y, q]): V3 => [0.008, y, leg + q])); if (first) for (const i of [9, 19, 41, 51]) flower(side, [-0.006, c[i][0], leg + c[i][1]], 0.03 * k, [-1, 0, 0], leaf, undefined, 4); }
    // A gable over the arch, straight or curved, with leaves up both sides.
    const G = Math.max(H - leg + 0.16, A * (straight ? 2.3 : 2.0)), gable: P2[] = straight ? [[-a * 0.98, leg + 0.08], [-a * 0.49, leg + 0.04 + G / 2], [0, leg + G], [a * 0.49, leg + 0.04 + G / 2], [a * 0.98, leg + 0.08]] : ogee(a * 0.98, G - 0.06, 7).map(([y, q]) => [y, q + leg + 0.06]); follow(side, scaled(SLIM, 0.62 * k), onWall(gable, 0.035)); dress(side, onWall(gable, 0.045), 0.1 * k, first ? 5 : 4, 0.15 * k, leaf);
    side.grid(gable.length, 2, M.dressed, (i, j) => ({ p: [-0.02, gable[i][0], j ? gable[i][1] : Math.min(gable[i][1], leg + (Math.abs(gable[i][0]) < A ? peak : 0) + 0.03)], n: [-1, 0, 0], u: 0, v: 0, open: 0.85 })); { const c = leg + peak + (G - peak) * 0.32, q = Math.min(0.09, (G - peak) * 0.22); if (q > 0.025) { follow(side, scaled(SLIM, 0.3), foiled([0, c], q, 4, Math.PI / 4).map(([y, v]): V3 => [-0.022, y, v])); } }
    side.run(flat([[0, -0.035], [0.03, -0.02], [0.035, 0.015], [0, 0.03]]), [0, -a * 1.01, H], [0, a * 1.01, H], [-1, 0, 0], [0, 0, 1]); if (parapet === 'cresting') for (const e of [-1, 1]) cresting(side, 0.02, e > 0 ? a * 0.42 : -a, e > 0 ? a : -a * 0.42, H + 0.02, 0.09, leaf); if (parapet === 'teeth') for (let i = 0; i < 5; i++) if (i !== 2) side.block([0, (i / 2.5 - 1) * a + a * 0.06, H], [0.03, (i / 2.5 - 1) * a + a * 0.3, H + 0.09], M.dressed);
    for (let i = 0; i < n; i++) turned(side, i, r, z); for (let i = 0; i < n; i++) { const [x, y] = corner(i, r * 1.03), q = new Builder(), w = lerp(0.034, 0.022, s / 2); pinnacle(q, [0, 0, 0], w, H + 0.18, g.range(0.34, 0.341) * k + 0.12, M.dressed, first ? 4 : 2); b.place(q, (i + 0.5) * (4 / n), [x, y, z - 0.03]); }
    const plan = [...range(n + 1)].map((i) => corner(i, r)), floor = z + H - 0.005; b.grid(n + 1, 2, M.dressed, (i, j) => ({ p: j ? [-mid, 0, floor] : [...plan[i], floor] as V3, n: [0, 0, 1], u: 0, v: 0, open: 0.8, layer: 1 }));
    if (first) { // From below: a little vault with ribs, painted if the Victorians had it.
      const cell = (q: number, i: number, u: number): V3 => { const p0 = plan[i], p1 = plan[(i + 1) % n], c = q * 0.985; return [-mid + (lerp(p0[0], p1[0], u) + mid) * c, lerp(p0[1], p1[1], u) * c, z + 0.03 + (H - 0.07) * Math.sqrt(Math.max(0, 1 - q * q))]; }; for (let i = 0; i < n; i++) { b.grid(8, 3, gilt ? M.starred : M.dressed, (j, l) => { const q = 1 - j / 7 , p = cell(q, i, l / 2), out = unit([-(p[0] + mid) * q, -p[1] * q, -0.35 - (1 - q)]); return { p, n: out, u: 1 + l * 0.3 + i, v: 1 + j * 0.13, open: 0.55 + 0.25 * (1 - q), layer: 4 }; }); tube(b, range(9).map((j) => { const p = cell(1 - j / 8, i, 0); return [p[0], p[1], p[2] - 0.012] as V3; }), () => 0.017, leaf, 6); } flower(b, [-mid, 0, z + H - 0.05], 0.12, [0, 0, -1], leaf); }
    const next = r * g.range(0.55, 0.7); if (flyers && s < storeys - 1) for (let i = 0; i < n; i++) { const [x0, y0] = corner(i, r), [x1, y1] = corner(i, next), z0 = z + H + 0.05; tube(b, range(9).map((j): V3 => { const q = j / 8; return [lerp(x0, x1, q), lerp(y0, y1, q), z0 + 0.42 * Math.sin((q * Math.PI) / 2)]; }), () => 0.016, M.dressed, 6); }
    z += H; if (s < storeys - 1) r = next;
  }
  const S = r * 0.78, tall = g.range(1.9, 3.3) * (0.55 + 0.6 * r), cone = (pts: P2[]) => { for (let k = 0; k < n; k++) { const a = Math.PI + (k / n) * TAU, d: V3 = [Math.cos(a), Math.sin(a), 0], e: V3 = [-Math.sin(a), Math.cos(a), 0]; b.grid(pts.length, 2, M.dressed, (i, j) => { const [q, h] = pts[i], w = q * tan * (j * 2 - 1), o = Math.min(pts.length - 1, i + 1), u = Math.max(0, i - 1), dz = pts[o][1] - pts[u][1], dq = pts[o][0] - pts[u][0]; return { p: [-mid + d[0] * q + e[0] * w, d[1] * q + e[1] * w, z + h], n: unit([d[0] * dz, d[1] * dz, -dq]), u: 0, v: 0, open: 0.95 }; }); } };
  if (crown === 'spire') { const bow = g.pick([0, 0, 0.12]), at = (q: number): P2 => [lerp(S, 0.012, q) * (1 - bow * Math.sin(q * Math.PI) * 1.8), q * tall]; cone(range(9).map((i) => at(i / 8))); const m = Math.round(tall / 0.24); for (let k = 0; k < n; k++) { const a = Math.PI + ((k + 0.5) / n) * TAU, d: V3 = [Math.cos(a), Math.sin(a), 0]; for (let i = 1; i <= m; i++) { const [q, h] = at((i - 0.4) / (m + 0.6)); crocket(b, [-mid + (d[0] * q) / Math.cos(Math.PI / n), (d[1] * q) / Math.cos(Math.PI / n), z + h], d, [0, 0, 1], lerp(0.11, 0.05, i / m) * (0.6 + 0.5 * r), leaf, 7); } } finial(b, [-mid, 0, z + tall - 0.02], 0.13, leaf); }
  else { const T = tall * 0.62; for (let k = 0; k < n; k++) { const a = ((k + 0.5) / n) * TAU, q = new Builder(), path = range(19).map((i): P2 => { const u = i / 18; return [r * 0.98 * (1 - u) ** 0.7 * (1 + 0.35 * Math.sin(u * Math.PI)) * (u > 0.98 ? 0.4 : 1) + 0.02, T * u]; }); strap(q, path, 0, () => 0.024, () => 0.05); for (let i = 3; i < 17; i += 3) { const c = path[i], e = path[i + 1], l = Math.hypot(e[0] - c[0], e[1] - c[1]); crocket(q, [-c[0] - 0.02, 0, c[1]], unit([-(e[1] - c[1]) / l, 0, (c[0] - e[0]) / l]), unit([-(e[0] - c[0]) / l, 0, (e[1] - c[1]) / l]), 0.09, leaf, 8); } b.place(q, (a / Math.PI) * 2 + 2, [-mid, 0, z]); } if (g.chance(0.5)) mitre(b, [-mid, 0, z + T - 0.02], 0.34, leaf); else finial(b, [-mid, 0, z + T], 0.2, leaf); }
  return b;
}
/** What is put over old chairs now. Each stands on something of its own, because nobody may drill into the pier. */
function aloft(t: Throne, g: Rng, seat: number): Builder {
  const b = new Builder(), { form, stuff } = t.cover, { high: z0, half, reach } = t.stage, H = Math.max(z0 + 2.6, seat + 0.75) + g.range(0, 0.5), mid = Math.min(0.95, reach * 0.5), w = Math.min(half - 0.1, 0.95), metal = stuff.m !== M.oak;
  if (form === 'ring') { const n = g.int(1, 3), R = Math.min(mid - 0.02, w), tip = g.range(0.08, 0.3), thick = metal ? 0.016 : 0.03; for (const e of [-1, 1]) tube(b, [[-0.05, e * 0.42, z0], [-0.05, e * 0.42, H + 0.9]], () => 0.018, metal ? M.dressed : M.steel, 10);
    for (let k = 0; k < n; k++) { const r = R * (1 - k * 0.24), h = H + k * g.range(0.14, 0.22), y = 0, tall = metal ? 0.09 : 0.14, at = (a: number, q: number, u: number): V3 => [-mid - 0.05 + Math.cos(a) * q, y + Math.sin(a) * q, h + u - tip * (Math.cos(a) * -1) * (q / R) * (k % 2 ? -1 : 1)]; for (const [q, s] of [[r + thick, 1], [r - thick, -1]]) b.grid(65, 2, M.dressed, (i, j) => { const a = (i / 64) * TAU; return { p: at(a, q, (j - 0.5) * tall), n: [Math.cos(a) * s, Math.sin(a) * s, 0], u: 0, v: 0, open: 0.95, layer: 1 }; }); for (const s of [-1, 1]) b.grid(65, 2, s < 0 && metal ? M.brass : M.dressed, (i, j) => { const a = (i / 64) * TAU; return { p: at(a, r + (j * 2 - 1) * thick, (s * tall) / 2), n: [0, 0, s], u: 0, v: 0, open: 1, layer: s < 0 && metal ? 0 : 1 }; }); for (const a of [0.55, -0.55, 2.4, -2.4]) { const p = at(a, r, tall / 2); tube(b, [p, [-0.05, Math.sign(a) * 0.42, H + 0.86]], () => 0.0035, M.steel, 5); } } return b; }
  if (form === 'reeds') { // Rods that hang from a plate, cut so that together they make a vault.
    const top = H + 1.0, plate = 0.03, kind = g.pick(['dome', 'ridge', 'saddle'] as const), step = g.range(0.085, 0.12); for (const e of [-1, 1]) b.block([-0.08, e * (w - 0.04) - 0.04, z0], [-0.02, e * (w - 0.04) + 0.04, top], M.dressed); b.block([-2 * mid, -w, top], [0, w, top + plate], M.dressed); for (let o = step / 2; o < 2 * mid; o += step) for (let y = -w + step / 2; y < w; y += step) { const a = o / mid - 1, e = y / w, rise = kind === 'dome' ? Math.sqrt(Math.max(0, 1 - Math.min(1, (a * a + e * e) / 1.3))) : kind === 'ridge' ? 1 - Math.abs(e) : 0.5 + 0.5 * (e * e - a * a), h = H - 0.15 + 0.75 * rise; if (o < 0.12 && Math.abs(e) > 0.9) continue; tube(b, [[-o, y, h], [-o, y, top]], () => 0.011, M.dressed, 6); b.turn(flat([[0.001, -0.004], [0.011, 0]]), [-o, y, h], M.brass, 6); } return b; }
  if (form === 'wave') { // Slats that rise behind the chair and bend over it.
    const n = g.int(9, 17), over = Math.min(reach - 0.05, g.range(1.2, 1.7)), sway = g.range(0.1, 0.4) * (g.chance(0.5) ? 1 : -1), pull = g.range(0.25, 0.6); for (let i = 0; i < n; i++) { const q = (i / (n - 1)) * 2 - 1, r = 0.55 + 0.12 * Math.cos(q * 3), up = H + 0.35 + sway * Math.sin(q * 1.6) , far = over * (1 - pull * q * q * 0.6), path: P2[] = [[0.05, z0], ...range(5).map((k): P2 => [0.05, lerp(z0, up - r, (k + 1) / 5)]), ...range(12).map((k): P2 => { const a = ((k + 1) / 12) * (Math.PI / 2); return [0.05 + r * (1 - Math.cos(a)), up - r + r * Math.sin(a)]; }), ...range(8).map((k): P2 => { const u = (k + 1) / 8; return [lerp(0.05 + r, far, u), up - 0.16 * u * u + 0.05 * Math.sin(u * 5 + q * 2)]; })]; strap(b, path, (u) => q * (w - 0.04) * lerp(1, 0.86 + 0.2 * Math.abs(sway), u), () => Math.min(0.036, (w / n) * 0.7), () => 0.03); } for (const z of [z0 + 0.7, z0 + 1.6]) b.block([-0.03, -w, z], [0.0, w, z + 0.05], M.dressed); return b; }
  if (form === 'hand') { // Boards that spread like fingers from behind the head.
    const n = g.pick([5, 7, 9, 11]), foot = seat - 0.35, spread = g.range(0.5, 0.8), long = H + 1.3 - foot; b.block([-0.07, -0.16, z0], [0.0, 0.16, foot + 0.3], M.dressed); for (let i = 0; i < n; i++) { const q = (i / (n - 1)) * 2 - 1, a = q * spread, L = long * (1 - 0.3 * q * q), half = 0.055, f = new Builder(), over = 0.75 * (1 - 0.35 * q * q); strap(f, range(25).map((k): P2 => { const u = k / 24; return [0.08 + (i % 2) * 0.022 + over * u ** 2.4, u * L]; }), 0, (u) => half * (0.6 + 1.1 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.1))) * Math.sqrt(1 - 0.92 * smooth(0.9, 1.02, u)), () => 0.02); const c = Math.cos(a), s = Math.sin(a), lim = w / 0.95; for (const v of f.verts) { const y = v.p[1] * c + v.p[2] * s, z = -v.p[1] * s + v.p[2] * c, m = v.n[1] * c + v.n[2] * s, k = -v.n[1] * s + v.n[2] * c; v.p = [v.p[0], y > lim ? lim + (y - lim) * 0.3 : y < -lim ? -lim + (y + lim) * 0.3 : y, z]; v.n = [v.n[0], m, k]; } b.place(f, 0, [0, 0, foot]); } return b; }
  // A mast with a cross at its head, and one board that leans out from it.
  const y = g.pick([-1, 1]) * g.range(0, 0.35), top = H + 1.7, r = 0.05; for (const e of [-1, 1]) tube(b, [[-0.06, y + e * 0.1, z0], [-0.06, y + e * 0.045, top]], () => r * 0.62, M.dressed, 12); b.block([-0.1, y - 0.3, top - 0.42], [-0.03, y + 0.3, top - 0.35], M.brass); b.block([-0.1, y - 0.035, top - 0.8], [-0.03, y + 0.035, top + 0.1], M.brass);
  const over = Math.min(reach, 1.65), tilt = g.range(0.12, 0.35); skin(b, M.dressed, 20, 16, (u, v) => { const e = v * 2 - 1, o = lerp(0.02, over, u); return [-o, e * w * (1 - 0.25 * u * u), H + 0.1 + tilt * u - 0.1 * e * e]; }, () => [-over / 2, 0, 9], () => 0.8, stuff.m === M.oak ? 0 : undefined); skin(b, M.dressed, 20, 16, (u, v) => { const e = v * 2 - 1, o = lerp(0.02, over, u); return [-o, e * w * (1 - 0.25 * u * u), H + 0.135 + tilt * u - 0.1 * e * e]; }, () => [-over / 2, 0, -9], () => 1, stuff.m === M.oak ? 0 : undefined);
  tube(b, range(33).map((i): V3 => { const v = i / 32, u = Math.min(1, v < 0.3 ? v / 0.3 : v > 0.7 ? (1 - v) / 0.3 : 1), e = v < 0.3 ? -1 : v > 0.7 ? 1 : (v - 0.5) / 0.2; return [-lerp(0.02, over, u), e * w * (1 - 0.25 * u * u), H + 0.117 + tilt * u - 0.1 * e * e]; }), () => 0.02, M.dressed, 8); for (const e of [-0.8, 0.8]) tube(b, [[-over * 0.75, e * w * 0.8, H + 0.12 + tilt * 0.75], [-0.06, y, top - 0.75]], () => 0.005, M.steel, 5); return b;
}
/** What the chair stands against, up to the height of the canopy. */
function backing(t: Throne, g: Rng, top: number, seat: number): Builder {
  const b = new Builder(), z0 = t.stage.high, w = Math.min(t.stage.half - 0.12, t.chair.half + 0.3), { behind } = t; if (behind === 'nothing') return b;
  if (behind === 'cloth') { const h = Math.min(top, seat + 0.6); for (const e of [-1, 1]) { b.block([-0.08, e * w - 0.035, z0], [-0.01, e * w + 0.035, h + 0.08], M.dressed); knob(b, t.fence.knob === 'none' ? 'ball' : t.fence.knob, [-0.045, e * w, h + 0.08], 0.2); } b.rect([-0.02, -w, z0], [0, 2 * w, 0], [0, 0, h - z0], [1, 0, 0], M.dressed); curtain(b, w - 0.04, z0 + 0.03, h, -0.03, t.chair.cloth < 0 ? g.int(0, 3) : t.chair.cloth); return b; }
  const kind = t.cover.form === 'columns' ? 'bare' : g.pick(['lights', 'foils', 'linen'] as const); b.block([-0.05, -w, z0], [0, w, top], M.dressed); if (kind === 'bare') { for (const [a, c] of [[z0 + 0.12, (z0 + top) / 2 - 0.05], [(z0 + top) / 2 + 0.05, top - 0.12]]) { follow(b, scaled(SLIM, 0.7), onWall([[-w + 0.12, a], [-w + 0.12, c], [w - 0.12, c], [w - 0.12, a], [-w + 0.12, a]], 0.05)); } } else filling(b, g, kind, -w + 0.05, w - 0.05, z0 + 0.1, top - 0.08, -0.05);
  if (t.cover.form === 'none') cresting(b, -0.03, -w, w, top, 0.12); return b;
}

/** How shut in each point is, from a few boxes that stand for the whole: looks out from points a hand's breadth apart. */
export function dimmed(b: Builder, boxes: [V3, V3][], high: number, lo: V3 = [-2.5, -1.3, 0], wide: [number, number] = [2.6, 2.6]) {
  const N = 0.13, size = [Math.ceil(wide[0] / N) + 1, Math.ceil(wide[1] / N) + 1, Math.ceil(high / N) + 1], sky = new Float32Array(size[0] * size[1] * size[2]), dirs = range(22).map((i): V3 => { const z = 1 - (2 * i + 1) / 22, a = i * 2.39996, r = Math.sqrt(1 - z * z); return [Math.cos(a) * r, Math.sin(a) * r, z]; });
  for (let i = 0; i < size[0]; i++) for (let j = 0; j < size[1]; j++) for (let k = 0; k < size[2]; k++) { const p = [lo[0] + i * N, lo[1] + j * N, k * N]; let free = 0; for (const d of dirs) { let near = d[2] < 0 ? p[2] / -d[2] : 9; for (const [a, c] of boxes) { let t0 = 0, t1 = near; for (let q = 0; q < 3 && t0 < t1; q++) { const u = (a[q] - p[q]) / d[q], v = (c[q] - p[q]) / d[q]; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } if (t0 < t1) near = t0; } free += Math.min(1, near / 1.6) ** 0.7; } sky[i + size[0] * (j + size[1] * k)] = free / dirs.length; }
  for (const v of b.verts) { const at = [0, 1, 2].map((q) => Math.min(size[q] - 1.001, Math.max(0, (v.p[q] + v.n[q] * 0.09 - lo[q]) / N))), f = at.map(Math.floor), u = at.map((x, q) => x - f[q]); let s = 0; for (let c = 0; c < 8; c++) { const e = [c & 1, (c >> 1) & 1, c >> 2]; s += sky[f[0] + e[0] + size[0] * (f[1] + e[1] + size[1] * (f[2] + e[2]))] * e.reduce((w, on, q) => w * (on ? u[q] : 1 - u[q]), 1); } v.open = Math.min(1, v.open * Math.min(1, 0.3 + 1.1 * s)); }
}
export function buildThrone(p: Plan): Bay {
  const t = throneOf(p), { throne: h } = p.history, b = new Builder(), { stage, chair, cover } = t, own = (name: string) => stream(p.salt, 'throne', 'made', name), age = (year: number) => Math.min(0.75, Math.max(0.05, (2030 - year) / 900)), young = Math.max(h.year, h.raised), z = stage.high;
  const put = (part: Builder, stuff: Stuff, wear: number, x = 0, up = 0) => { clad(part, stuff, wear); b.place(part, 0, [x, 0, up]); };
  put(platform(t), stage.stuff, age(young) * 0.8);
  { const f = fence(t, own('fence')); put(f, t.fence.kind === 'slats' || cover.stuff.m !== M.oak ? (stage.stuff.m === M.oak ? stage.stuff : { m: M.oak, layer: OAK }) : cover.stuff, age(young)); }
  const seat = new Builder(), g = own('chair'), high = chair.form === 'tub' || chair.form === 'block' ? ancient(seat, t, g) : chair.form === 'boxed' ? boxed(seat, t, g) : chair.form === 'scrolled' ? scrolled(seat, t, g) : chair.form === 'cross' ? crossed(seat, t, g) : modern(seat, t, g), from = t.behind === 'nothing' && cover.form === 'none' ? 0.16 : 0.12;
  if (chair.cloth >= 0 && !['cross', 'sail', 'blades'].includes(chair.form)) { const inner = chair.form === 'horseshoe' ? chair.half * 0.62 : chair.form === 'tub' ? chair.half * 0.68 : chair.half - 0.035; cushion(seat, chair.form === 'horseshoe' ? 0.2 : chair.form === 'tub' ? 0.27 : 0.15, chair.deep - 0.03, inner, SEAT - 0.005, 0.085, chair.cloth); }
  put(seat, chair.stuff, chair.form === 'tub' || chair.form === 'block' ? 0.95 : age(h.year), -from, z);
  const over = own('cover'), roof = cover.form === 'none' ? new Builder() : cover.form === 'spire' ? spire(t, over) : cover.form === 'columns' ? columns(t, over) : aloft(t, over, z + high); let under = Infinity; for (const v of roof.verts) if (v.n[2] < -0.9 && v.p[2] > z + 1.9) under = Math.min(under, v.p[2]); if (under === Infinity) under = z + 2.9;
  put(roof, cover.stuff, age(h.raised)); put(backing(t, own('behind'), cover.form === 'none' ? z + high + 0.55 : Math.max(under + (cover.form === 'spire' ? 0.35 : 0), z + 2.2), z + high), cover.form === 'none' ? (chair.stuff.m === M.oak ? chair.stuff : { m: M.oak, layer: OAK }) : cover.stuff, age(young));
  const s = chair.half, d = chair.deep + from; dimmed(b, [[[-from, -s, z], [0.02, s, z + high]], [[-d, -s, z], [-from, s, z + SEAT]], [[-d, -s - 0.06, z], [-from, -s, z + 0.7]], [[-d, s, z], [-from, s + 0.06, z + 0.7]], [[-stage.reach, -stage.half, 0], [0.1, stage.half, z - 0.02]], ...(cover.form === 'none' || cover.form === 'ring' ? [] : [[[-stage.reach + 0.1, -stage.half + 0.1, under + 0.25], [0, stage.half - 0.1, under + 0.6]] as [V3, V3]]), ...(t.behind === 'nothing' ? [] : [[[-0.05, -s - 0.3, z], [0.02, s + 0.3, z + 2.5]] as [V3, V3]])], Math.max(4, z + high + 1));
  // A tall candle on each side, without which he would sit in the dark: the windows are all behind him.
  const [x, y, top] = CANDLES(t); b.wear = 0.3; for (const e of [-1, 1]) { spun(b, [-x, e * y, 0], [[0.15, 0], [0.15, 0.025], [0.11, 0.05], [0.045, 0.1], [0.03, 0.16], [0.05, 0.2], [0.028, 0.25], [0.022, top * 0.5], [0.042, top * 0.53], [0.022, top * 0.56], [0.02, top - 0.12], [0.05, top - 0.06], [0.075, top - 0.01], [0.001, top]], M.brass, 24); candlestick(b, [-x, e * y, top], 0.62); }
  return { stone: b, blockers: new Builder(), sites: [] };
}
/** Where they stand: how far out, how far to each side, and how high the stick is without its candle. */
export const CANDLES = (t: Throne): V3 => [t.stage.foot + 0.13, 1.06, 1.05 + 0.13 * t.stage.steps];
/** How high it really comes, for whoever wants to look at it. */
export const topOf = (b: Builder) => b.verts.reduce((m, v) => Math.max(m, v.p[2]), 0);
