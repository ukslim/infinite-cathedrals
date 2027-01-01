/**
 * The new work: one in each building, made between about 1965 and now, and the history says which. Each has one idea and one or two materials, takes its size from the
 * building, and stands where something was lost or nothing was. All are our own: see research/07-modern-works.md.
 */
import type { V3 } from '../capital';
import { Builder, cross, lerp, M, sub, unit, type Material } from '../geometry/mesh';
import { box, circle, join, trace } from '../geometry/profile';
import { noise } from '../noise';
import { stream, type Rng } from '../rng';
import { ALTAR, altarAt } from './choir';
import type { Spot } from './furnish';
import { armAt, eastEnd } from './layout';
import { frame, tube, type Box } from './memorials';
import { BRONZE, skin } from './mother';
import type { Plan } from './plan';

type P2 = [number, number];
const TAU = 2 * Math.PI, range = (n: number) => Array.from({ length: n }, (_, i) => i), smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], plus = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** Shades of oak, as in throne.ts: pale, and its grain level. */
const PALE = 4;

export interface Made {
  /** What it is made of: each part is carved by itself, when it is wanted. */ parts: { name: string; at: V3; reach: number; carve: (b: Builder) => void }[];
  /** What a visitor walks round. */ solid: Box[]; /** What throws shade, if that is something else. */ shade?: Box[]; spot: Spot;
  /** The bay of the nave, or the transept's (north is -1), whose middle it takes. */ bay?: number; arm?: 1 | -1;
  pool?: { at: V3; long: number };
}
/** `bay` is the one in the nave that it may have. */
export function madeFor(p: Plan, bay: number): Made { return { water, birds, boat, rods, pilgrims, strings, cloths, tree }[p.history.work.kind](p, bay, stream(p.salt, 'nave', 'new work')); }

/** A plank or a bar: `across` is the way its width lies, and the grain runs along it. */
function plank(b: Builder, path: V3[], across: (i: number) => V3, wide: (t: number) => number, thick: (t: number) => number, m: Material, layer?: number) {
  const n = path.length - 1, at = range(n + 1).map((i) => { const d = unit(sub(path[Math.min(n, i + 1)], path[Math.max(0, i - 1)])), a0 = across(i), k = a0[0] * d[0] + a0[1] * d[1] + a0[2] * d[2], a = unit(plus(a0, d, -k)); return { d, a, u: cross(d, a), w: wide(i / n) / 2, t: thick(i / n) / 2 }; }), put = (i: number, x: number, y: number) => plus(plus(path[i], at[i].a, x * at[i].w), at[i].u, y * at[i].t), far = (k: 'a' | 'u', s: number) => (i: number) => { const v = at[i][k]; return [v[0] * s, v[1] * s, v[2] * s] as V3; };
  for (const s of [-1, 1]) { const u = far('u', s), a = far('a', s); b.grid(n + 1, 2, m, (i, j) => ({ p: put(i, j * 2 - 1, s), n: u(i), u: 0, v: 0, open: 1, layer })); b.grid(n + 1, 2, m, (i, j) => ({ p: put(i, s, j * 2 - 1), n: a(i), u: 0, v: 0, open: 1, layer })); }
  for (const [i, s] of [[0, -1], [n, 1]]) b.grid(2, 2, m, (j, k) => ({ p: put(i, j * 2 - 1, k * 2 - 1), n: [at[i].d[0] * s, at[i].d[1] * s, at[i].d[2] * s], u: 0, v: 0, open: 1, layer }));
}
/** A straight wire. */
const wire = (b: Builder, a: V3, c: V3, r: number, m: Material = M.steel, steps = 1) => tube(b, range(steps + 1).map((i) => mix(a, c, i / steps)), () => r, m, 5);

// ---- Level

/** "Level": a long dark table, filled so exactly to the brim that the water stands on its edge. Nothing on it but what is above it. */
function water(p: Plan, bay: number): Made {
  const at: V3 = [0, bay * p.bay, 0.8], long = 2.1, half = 0.42; return {
    parts: [{ name: 'table of water', at, reach: long + 0.6, carve: (b) => waterTable(b, at, half, long) }], pool: { at, long }, bay,
    solid: [{ lo: [-half, at[1] - long, 0], hi: [half, at[1] + long, 0.8] }], spot: { from: [-0.5, at[1] - 4.3], at: [0, at[1] + 0.6, 0.9], zoom: 1 },
  };
}
function waterTable(b: Builder, at: V3, hx: number, hy: number) {
  const z = at[2];
  // Water rolls over a rounded rim.
  const rim = trace(join(box(-1, -1, -0.012, 0), box(-1, -1, 0, -0.012), circle(-0.012, -0.012, 0.012)), -0.03, -0.14, 0.02, 0.01, 0.002, 0.0002);
  frame(b, rim, at, hx, hy, M.marble);
  b.rect([at[0] - hx + 0.012, at[1] - hy + 0.012, z], [2 * hx - 0.024, 0, 0], [0, 2 * hy - 0.024, 0], [0, 0, 1], M.water);
  const under = trace(box(-1, -1, 0, 1), -0.02, 0.0, 0.02, z - 0.13, 0.01, 0.001); frame(b, under, [at[0], at[1], 0], hx - 0.09, hy - 0.09, M.marble);
  b.rect([at[0] - hx, at[1] - hy, z - 0.14], [2 * hx, 0, 0], [0, 2 * hy, 0], [0, 0, -1], M.marble);
}

// ---- Murmuration

function birds(p: Plan): Made { const y = p.cross.y; return { parts: [{ name: 'flock', at: [0, y, 14], reach: 8, carve: (b) => flock(b, stream(p.salt, 'nave', 'flock'), y) }], solid: [], spot: { from: [-1.3, y - 8.6], at: [0, y, 14.2], zoom: 1.15 } }; }
/**
 * "Murmuration": a thousand or so small folded birds, gilded on one face and dark on the other,
 * hung in the shape of a flock as it turns, so that it flickers from gold to black as you walk under it. */
function flock(b: Builder, g: Rng, y0: number) {
  const phase = g.range(0, 6.28), hand = g.chance(0.5) ? 1 : -1, N = 1300;
  // The flock is a sheet that twists as it climbs across the crossing into the light of the tower, thick in the middle and drawn out to strings at its ends.
  const sheet = (u: number, v: number): V3 => {
    const a = hand * 0.75 * Math.sin(u * 4.4 + phase), wide = 0.25 + 2.75 * Math.sin(Math.PI * Math.min(1, Math.max(0, u * 0.94 + 0.03))) ** 1.3, x = 1.0 * Math.sin(u * 4.2 + phase), z = 11.2 + 1.2 * Math.sin(u * 5.1 + 1.3 + phase * 0.5) + 6.5 * u;
    return [x + Math.cos(a) * wide * v, y0 + lerp(-3.9, 3.7, u), z + Math.sin(a) * wide * v * 0.8 + 0.5 * v * v];
  };
  for (let i = 0; i < N; i++) {
    const u = Math.min(0.999, Math.max(0.001, 0.5 + 0.5 * Math.sin((g.next() - 0.5) * Math.PI) * (0.55 + 0.45 * g.next()))), v = Math.sign(g.next() - 0.5) * (g.next() ** 0.8) * (0.35 + 0.65 * g.next()), c = sheet(u, v), q = sheet(u + 0.02, v), side0 = sheet(u, v + 0.05);
    for (let k = 0; k < 3; k++) c[k] += g.wobble(k === 2 ? 0.4 : 0.16);
    const f = unit([q[0] - c[0] + g.wobble(0.12), q[1] - c[1], q[2] - c[2] + g.wobble(0.1)]), s = unit([side0[0] - c[0] + g.wobble(0.3), 0.001 + g.wobble(0.2), side0[2] - c[2] + g.wobble(0.2)]), up0 = unit([s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]]), r = unit([f[1] * up0[2] - f[2] * up0[1], f[2] * up0[0] - f[0] * up0[2], f[0] * up0[1] - f[1] * up0[0]]);
    const lit = Math.sin(u * 7 + v * 2.2 + phase) > g.wobble(0.7) ? -1 : 1, size = g.range(0.07, 0.115), lift = g.range(-0.35, 0.95), at = (a: number, e: number, h: number): V3 => [0, 1, 2].map((k) => c[k] + (f[k] * a + r[k] * e + up0[k] * h) * size) as V3;
    // Four folds: each wing breaks once, at the wrist.
    for (const w of [-1, 1]) {
      const nose = at(0.75, 0, 0), tail = at(-0.75, 0, 0.02), wristA = at(0.42, w * 0.62, lift * 0.5), wristB = at(-0.16, w * 0.55, lift * 0.42), tip = at(-0.3, w * 1.45, lift * 0.75);
      for (const [A, B, C] of [[nose, wristA, tail], [wristA, wristB, tail], [wristA, tip, wristB]] as const) {
        const e1 = B.map((x, k) => x - A[k]), e2 = C.map((x, k) => x - A[k]), n = unit([e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]);
        for (const d of [1, -1]) { const m: V3 = [n[0] * d, n[1] * d, n[2] * d], ids = [A, B, C].map((x) => b.add({ p: [...x] as V3, n: m, u: 0, v: 0, open: 1 }, m[2] * lit > 0 ? M.brass : M.steel)); b.tri(ids[0], ids[1], ids[2]); }
      }
    }
  }
}

// ---- Vessel

/** "Vessel": the ribs of a boat, hung in the nave, whose name means ship. Seen from below it is a small vault the other way up. Its planks give out one by one towards the bow. */
function boat(p: Plan, bay: number, g: Rng): Made {
  const long = g.range(3.9, 4.6), beam = g.range(1.25, 1.55), deep = g.range(1.25, 1.55), low = g.range(7.2, 8.4), y0 = bay * p.bay, bow = g.chance(0.75) ? 1 : -1, full = g.range(0.62, 0.85), ribs = 2 * g.int(13, 17) + 1, kept = range(7).map(() => g.range(-0.75, 0.55)), at: V3 = [0, y0, low + 1.2], roof = p.vault.ridge - 0.12;
  /** A point of the hull: s from stern to bow, a from the keel up to the edge. */
  const hull = (s: number, a: number, side: number): V3 => {
    const e = Math.abs(s), broad = beam * (1 - e ** 2.5) ** 0.72 * (s > 0 ? 1 - 0.1 * s : 1), top = deep + 0.42 * e ** 2.6 + (s > 0 ? 0.14 * s ** 4 : 0), keel = 0.95 * deep * Math.max(0, (e - 0.55) / 0.45) ** 2.6, c = (a * Math.PI) / 2;
    return [side * broad * Math.sin(c) ** full, y0 + bow * s * long, low + keel + (top - keel) * (1 - Math.cos(c)) ** 1.05];
  };
  const carve = (b: Builder) => {
    const m = M.oak, N = 40, level = (s: number, a: number, side: number): V3 => { const q = hull(s, Math.min(1, a + 0.05), side), r = hull(s, Math.max(0, a - 0.05), side); return sub(q, r); };
    for (const k of range(ribs)) { const s = lerp(-0.94, 0.94, k / (ribs - 1)); for (const side of [-1, 1]) plank(b, range(15).map((i) => hull(s, 0.02 + 0.98 * (i / 14), side)), () => [0, 1, 0], () => 0.032, (t) => lerp(0.07, 0.036, t), m, PALE); }
    // Keel and stems in one sweep, and the edge.
    plank(b, range(N + 1).map((i) => { const s = lerp(-1, 1, i / N), q = hull(s, 0, 1); return [0, q[1], q[2] - 0.035] as V3; }), () => [1, 0, 0], () => 0.07, () => 0.11, m, PALE + 1);
    for (const e of [-1, 1]) plank(b, range(9).map((i): V3 => { const t = i / 8, q = hull(e, 0, 1), up = e > 0 ? 0.95 : 0.6; return [0, q[1] + e * bow * (0.05 + 0.18 * t ** 1.6), lerp(q[2] - 0.09, low + deep + 0.42 + up * 0.55, t)]; }), () => [1, 0, 0], (t) => lerp(0.07, 0.045, t), (t) => lerp(0.13, 0.07, t), m, PALE);
    for (const side of [-1, 1]) {
      plank(b, range(N + 1).map((i) => hull(lerp(-0.995, 0.995, i / N), 1, side)), () => [1, 0, 0], () => 0.075, () => 0.04, m, PALE + 1);
      const strakes = 7; for (const k of range(strakes)) {
        // Planks lie outside the ribs, each from the stern to where it was left off; a thin batten runs on from there.
        const a = 0.12 + (k / strakes) * 0.86, until = side > 0 ? kept[k] : kept[(k + 3) % 7] - 0.1, mid = a + 0.43 / strakes, steps = Math.max(4, Math.round(((until + 0.97) / 1.94) * N));
        plank(b, range(steps + 1).map((i) => { const s = lerp(-0.97, until, i / steps), q = hull(s, mid, side); return [q[0] * 1.02, q[1], q[2] - 0.03]; }), (i) => level(lerp(-0.97, until, i / steps), mid, side), (t) => { const s = lerp(-0.97, until, t), d = sub(hull(s, a + 0.8 / strakes, side), hull(s, a, side)); return Math.hypot(...d) * 1.06; }, () => 0.014, m, PALE + 1);
        if (k % 2) plank(b, range(N + 1).map((i) => { const s = lerp(until - 0.03, 0.985, i / N); return plus(hull(s, mid, side), [0, 0, -0.03]); }), (i) => level(lerp(until, 0.985, i / N), mid, side), () => 0.045, () => 0.016, m, PALE + 1);
      }
    }
    for (const s of [-0.55, -0.12, 0.3]) { const q = hull(s, 0.8, 1); plank(b, [[-q[0], q[1], q[2]], [0, q[1], q[2]], [q[0], q[1], q[2]]], () => [0, 1, 0], () => 0.2, () => 0.03, m, PALE + 1); }
    for (const e of [-1, 1]) for (const side of [-1, 1]) wire(b, hull(e * 0.55, 1, side), [0, y0 + e * long * 0.42, roof], 0.004, M.steel, 4);
  };
  return { parts: [{ name: 'boat', at: [0, y0, (low + roof) / 2], reach: Math.max(long + 0.6, (roof - low) / 2 + 0.4) + 0.3, carve }], solid: [], spot: { from: [-1.5, y0 - bow * long * 2.1], at, zoom: 1.1 } };
}

// ---- Where he lay

/** "Where he lay": dark rods hung close together over the place of the broken shrine, and gilded only where it stood. Where the altar leaves no room behind it, they hang in the north transept. */
function rods(p: Plan, _: number, g: Rng): Made {
  const behind = p.cross.quire > 3, last = p.cross.ends.length - 1, c: V3 = behind ? [0, (altarAt(p) + ALTAR.deep + eastEnd(p)) / 2 + 0.1, 0] : [-armAt(p, last), p.cross.y, 0], z0 = g.range(2.25, 2.4), top = z0 + g.range(3.9, 4.4), pitch = g.range(0.118, 0.13), hx = behind ? 1.25 : 1.6, hy = behind ? 1.55 : 1.25, [lx, ly] = behind ? [0.5, 1.1] : [1.1, 0.5], foot = z0 + 0.5, high = g.range(0.8, 1.0), steep = g.range(1.2, 1.7), wall = g.range(0.4, 0.5);
  /** Whether a point was inside the shrine: a base with a step under it, and on that a coffer with a steep roof. `a` is how far along it from the middle and `o` how far across. */
  const held = (a: number, o: number, z: number, L: number, W: number) => { const h = z - foot; return h > 0 && (h < 0.16 ? a < L + 0.14 && o < W + 0.14 : h < high ? a < L && o < W : h < high + 0.14 ? a < L + 0.1 && o < W + 0.1 : a < L - 0.1 && o < W - 0.08 && h - high - 0.14 < wall + (W - 0.08 - o) * steep); };
  const carve = (b: Builder) => {
    const r = stream(p.salt, 'nave', 'rods'), nx = Math.round((2 * hx) / pitch), ny = Math.round((2 * hy) / pitch), steel = 0.0032, gold = 0.0095;
    for (const i of range(nx + 1)) for (const j of range(ny + 1)) {
      const x = -hx + i * pitch + (j % 2 ? pitch / 2 : 0) + r.wobble(0.016), y = -hy + j * pitch + r.wobble(0.016), foot0 = z0 + 0.5 * ((x / hx) ** 2 + (y / hy) ** 2) * 0.35 + r.range(0, 0.1), [a, o] = behind ? [y, Math.abs(x)] : [x, Math.abs(y)], spans: P2[] = []; let from: number | undefined;
      for (let z = foot0; z < top; z += 0.02) { const on = held(a < 0 ? -a : a, o, z, behind ? ly : lx, behind ? lx : ly); if (on && from === undefined) from = z; if (!on && from !== undefined) { spans.push([from, z]); from = undefined; } } if (from !== undefined) spans.push([from, top]);
      wire(b, [c[0] + x, c[1] + y, foot0], [c[0] + x, c[1] + y, top], steel); for (const [u, v] of spans) tube(b, [[c[0] + x, c[1] + y, u], [c[0] + x, c[1] + y, v]], () => gold, M.brass, 6);
    }
    for (const s of [-1, 1]) { b.block([c[0] - hx - 0.06, c[1] + s * (hy + 0.03) - 0.02, top - 0.03], [c[0] + hx + 0.06, c[1] + s * (hy + 0.03) + 0.02, top + 0.03], M.iron); b.block([c[0] + s * (hx + 0.06) - 0.02, c[1] - hy, top - 0.03], [c[0] + s * (hx + 0.06) + 0.02, c[1] + hy, top + 0.03], M.iron); for (const e of [-1, 1]) wire(b, [c[0] + s * hx, c[1] + e * hy, top], [c[0] + s * 0.5, c[1] + e * 0.5, roofOf(p, behind) - 0.1], 0.005, M.steel, 4); }
    for (const k of range(7)) { const y = c[1] + lerp(-hy, hy, (k + 0.5) / 7); b.block([c[0] - hx, y - 0.008, top], [c[0] + hx, y + 0.008, top + 0.02], M.iron); }
  };
  const roof = roofOf(p, behind); return { parts: [{ name: 'rods', at: [c[0], c[1], (z0 + roof) / 2], reach: (roof - z0) / 2 + 1.2, carve }], solid: [], spot: behind ? { from: [c[0] + 3.6, c[1] - 1.9], at: [c[0], c[1], foot + 0.9], zoom: 0.8 } : { from: [c[0] + 6.2, c[1] - 2.6], at: [c[0], c[1], foot + 0.9], zoom: 1 } };
}
const roofOf = (p: Plan, behind: boolean) => p.arms[behind ? 'quire' : 'crossing'].vault.ridge;

// ---- One place left

/** "One Place Left": people going up the nave in file, each hewn from a single baulk of oak with an adze and two saw cuts for a neck. Somebody is missing from the line, and the gap is as wide as a visitor. */
function pilgrims(p: Plan, bay: number, g: Rng): Made {
  const y0 = bay * p.bay, shade = g.pick([0, 0, PALE]), n = g.int(6, 7), gap = g.int(1, n - 3), pitch = g.range(0.58, 0.64), room = 0.86, turn = g.range(0, 6), y = (i: number) => y0 - ((n - 1) * pitch + room) / 2 + i * pitch + (i > gap ? room : 0);
  const all = range(n).map((i) => ({ at: [0.2 * Math.sin(i * 1.3 + turn) + g.wobble(0.05), y(i), 0] as V3, high: g.pick([1.0, 1.0, 0.96, 1.05, 0.91, 0.64]) * 1.74, lean: g.range(0.05, 0.2), broad: g.range(0.85, 1.12), deep: g.range(0.85, 1.15), look: g.wobble(0.45), nod: g.range(0, 0.07), skew: g.wobble(0.22), slope: g.wobble(0.035), staff: g.chance(0.35), seed: g.range(0, 99) }));
  const one = (b: Builder, q: (typeof all)[0]) => {
    const { at, high: h, lean, broad, deep, look, nod, skew, slope, seed } = q, k = h / 1.74, N = 150, A = 72, cuts: P2[] = [[0, 0.15], [0.02, 0.165], [0.4, 0.178], [0.7, 0.212], [0.775, 0.222], [0.8, 0.205], [0.829, 0.165], [0.832, 0.074], [0.862, 0.071], [0.865, 0.096], [0.9, 0.105], [0.97, 0.1], [0.988, 0.085], [1, 0.05]];
    const wide = (t: number) => { let i = 1; while (i < cuts.length - 1 && cuts[i][0] < t) i++; const [u, v] = [cuts[i - 1], cuts[i]]; return lerp(u[1], v[1], Math.min(1, (t - u[0]) / (v[0] - u[0]))); }, step = (x: number) => Math.floor(x) + smooth(0.8, 1, x - Math.floor(x));
    const put = (t: number, a: number): V3 => {
      // Square with its corners taken off, and cut all over in flat strokes, none quite like the next.
      const head = smooth(0.84, 0.86, t), c = Math.cos(a), s = Math.sin(a), r = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** -0.2, w = wide(t) * k, d = w * lerp(0.68 * deep, 1.08, smooth(0.82, 0.84, t)) * (1 - 0.16 * smooth(0.5, 0, t)), facet = step((a / TAU) * 14 + 0.6 * noise(t * 6, seed, 1)), stroke = step(t * 17 + 0.9 * noise(facet * 3.1, seed, t * 2)), cut = 1 - 0.055 * (0.5 + 0.5 * noise(facet * 7.7 + seed, stroke * 5.3, 2)) - 0.02 * noise(a * 3, t * 11, seed);
      // A cleft down the front, where a cloak would meet, and a shake in the wood behind.
      const cleft = 0.1 * Math.exp(-(((a - Math.PI / 2 - 0.1 * Math.sin(t * 5 + seed)) / 0.05) ** 2)) * smooth(0.8, 0.72, t) * smooth(-0.1, 0.1, t) + 0.07 * Math.exp(-(((a - 4.4 - 0.15 * noise(t * 5, seed, 0)) / 0.03) ** 2)) * smooth(0.6, 0.45, t) * smooth(0.02, 0.2, t);
      const x0 = c * r * w * broad ** (1 - head) * cut * (1 - cleft), y1 = s * r * d * cut * (1 - cleft * 2), f = lerp(skew * t, skew + look, head), co = Math.cos(f), si = Math.sin(f);
      return [at[0] + x0 * co - y1 * si, at[1] + lean * t ** 1.4 * k - 0.3 * lean + nod * head + x0 * si + y1 * co, h * t + (slope * x0 * 2) * smooth(0.7, 0.8, t)];
    };
    const core = (t: number): V3 => [at[0], at[1] + lean * t ** 1.4 * k - 0.3 * lean + nod * smooth(0.84, 0.86, t), h * (t + (t > 0.845 && t < 0.872 ? 0.06 : -0.06))]; // the shoulders look up, and the underside of the head looks down
    skin(b, M.oak, N, A, (u, v) => put(u, v * TAU), core, (u, v) => 1 - 0.75 * Math.exp(-(((v * TAU - Math.PI / 2 - 0.1 * Math.sin(u * 5 + seed)) / 0.07) ** 2)) * smooth(0.8, 0.72, u) - 0.5 * Math.exp(-(((u - 0.847) / 0.016) ** 2)), shade);
    b.grid(2, A + 1, M.oak, (i, j) => { const e = put(1, (j / A) * TAU), c = core(1); return { p: i ? e : [c[0], c[1], h], n: [0, 0, 1], u: 0, v: 0, open: 1, layer: shade + 1 }; });
    if (q.staff) tube(b, range(11).map((i): V3 => [at[0] + 0.3 * k - 0.04 * (i / 10), at[1] + lean + 0.13 - 0.05 * (i / 10) + 0.008 * Math.sin(i * 1.7 + seed), (i / 10) * h * 1.06]), () => 0.011, M.iron, 8);
  };
  const ends = (half: number, high: number) => ([[0, gap], [gap + 1, n - 1]] as P2[]).map(([a, c]): Box => ({ lo: [-half, y(a) - 0.3, 0], hi: [half, y(c) + 0.42, high] })), spare: V3 = [0, (y(gap) + y(gap + 1)) / 2 + 0.05, 0];
  return {
    // Two plates in the floor, where somebody could stand.
    parts: [...all.map((q, i) => ({ name: `pilgrim ${i}`, at: [q.at[0], q.at[1] + 0.05, q.high / 2] as V3, reach: 1.15, carve: (b: Builder) => { b.wear = 0.45; one(b, q); b.wear = 0; } })), { name: 'the place left', at: spare, reach: 0.3, carve: (b) => { for (const s of [-1, 1]) b.turn([[[0.001, 0.004], [0.046, 0.004]].map(([r, z]) => ({ p: [r, z] as P2, n: [0, 1] as P2, open: 1, along: r }))], [s * 0.11, spare[1], 0], M.brass, 28); } }],
    solid: ends(0.5, 2.2), shade: ends(0.24, 1.6), bay, spot: { from: [-2.3, y(n - 1) + 1.5], at: [0, y0 + 0.2, 0.95], zoom: 1 },
  };
}

// ---- Chord

/** "Chord": straight threads, every one, drawn between two rings under the tower, so that the whole of them makes a curve. */
function strings(p: Plan, _: number, g: Rng): Made {
  const y = p.cross.y, n = g.int(180, 240), low = g.range(5.4, 6.2), high = Math.min(p.cross.tower.ridge - 3, low + g.range(13, 16)), r0 = g.range(1.7, 2.5), r1 = g.range(2.7, 3.3), twist = g.range(1.5, 2.4) * (g.chance(0.5) ? 1 : -1), tilt = g.range(0.1, 0.34), turn = g.range(0, TAU), lobes = g.pick([0, 0, 2, 3]), wave = lobes ? g.range(0.5, 1.1) : 0, both = g.chance(0.5), squash = g.range(0.6, 1), dyed = g.pick([[0, 0], [2, 2], [0, 2], [0, 3]]);
  const lower = (a: number): V3 => [Math.cos(a) * r0, y + Math.sin(a) * r0 * squash, low + r0 * tilt * Math.cos(a - turn)], upper = (a: number): V3 => [Math.cos(a) * r1, y + Math.sin(a) * r1, high + wave * Math.cos(a * lobes + turn) - r1 * tilt * Math.cos(a - turn)];
  const ring = (b: Builder, f: (a: number) => V3, r: number, m: Material) => tube(b, range(97).map((i) => f((i / 96) * TAU)), () => r, m, 10);
  const carve = (b: Builder) => { ring(b, lower, 0.022, M.brass); ring(b, upper, 0.022, M.brass); for (const k of range(both ? 2 : 1)) for (const i of range(n)) { const a = ((i + k / 2) / n) * TAU; const from = b.verts.length; wire(b, lower(a), upper(a + (k ? -twist : twist)), 0.0062, M.cloth, 6); for (let v = from; v < b.verts.length; v++) Object.assign(b.verts[v], { layer: dyed[both ? k : i % 12 < 6 ? 0 : 1], u: 0.06, v: 0.036 }); /* a spot with none of the damask's figure on it */ } for (const i of range(4)) { const a = (i / 4) * TAU + 0.785; wire(b, upper(a), [Math.cos(a) * 3.9, y + Math.sin(a) * 3.9, p.cross.tower.ridge - 1.6], 0.005, M.steel, 2); } };
  return { parts: [{ name: 'strings', at: [0, y, (low + p.cross.tower.ridge) / 2], reach: (p.cross.tower.ridge - low) / 2 + 2.6, carve }], solid: [], spot: { from: [-1.5, y - 8.8], at: [0, y, low + 5.6], zoom: 0.95 } };
}

// ---- Hours

/** "Hours": woven cloths that stand out from the piers of the nave like flags, first on one side and then on the other, and go from night in the west to broad day and on to evening. `woven` in nave.wgsl draws them. */
function cloths(p: Plan, _: number, g: Rng): Made {
  const first = g.chance(0.5) ? 1 : -1, hue = g.int(0, 3), seed = g.int(0, 15), half = 0.72, root = p.wall.nave - 0.34, foot = g.range(4.5, 5), tall = g.range(5.2, 5.8), top = foot + tall, N = 9;
  const hang = (b: Builder, r: Rng, k: number, side: number, y: number) => {
    const sway = r.range(0.02, 0.045), phase = r.range(0, TAU), folds = r.int(2, 3), layer = k + (hue << 4) + (seed << 6), x = side * (root - half - 0.06), bow = (s: number, z: number) => sway * Math.sin(s * folds * Math.PI + phase + z * 0.25) * (0.25 + 0.75 * (1 - z)) + 0.03 * Math.sin(z * 3 + phase) * (1 - z), put = (s: number, z: number, d: number): V3 => [x + s * half * (1 - 0.012 * (1 - z)), y + bow(s, z) + d, foot + z * tall];
    for (const e of [-1, 1]) b.grid(49, 33, M.woven, (i, j) => { const z = i / 48, s = (j / 32) * 2 - 1, h = 0.01, dx = (bow(s + h, z) - bow(s - h, z)) / (2 * h * half), dz = (bow(s, z + h) - bow(s, z - h)) / (2 * h * tall); return { p: put(s, z, e * 0.004), n: unit([-e * dx, e, -e * dz]), u: s * half, v: z * tall, open: 0.95, layer }; });
    // A bar at the top let into the pier, with a stay, and a lighter one in the hem.
    tube(b, [[side * (p.wall.nave + 0.1), y + bow(0, 1), top], [side * (root - 2 * half - 0.16), y + bow(0, 1), top]], () => 0.016, M.iron, 10); wire(b, [side * (root - 2 * half), y, top], [side * (p.wall.nave + 0.1), y, top + 0.95], 0.004, M.iron); tube(b, range(9).map((i) => put((i / 4 - 1) * 1.02, 0, 0)), () => 0.01, M.iron, 8);
  };
  return {
    parts: range(N).map((k) => { const side = first * (k % 2 ? -1 : 1), y = (k - p.reach + 0.5) * p.bay; return { name: `cloth ${k}`, at: [side * (root - half), y, (top + foot) / 2] as V3, reach: tall / 2 + 1.1, carve: (b: Builder) => hang(b, stream(p.salt, 'nave', 'cloth', k), k, side, y) }; }),
    solid: [], spot: { from: [-0.9 * first, -(p.reach + 0.28) * p.bay], at: [0.2 * first, 0, 5.6], zoom: 1 },
  };
}

// ---- Jesse

/** "Jesse": a tree made of one bundle of wires. They come up out of the floor together, part, and part again, until each ends alone in a few gold leaves. */
function tree(p: Plan, _: number, g: Rng): Made {
  const last = p.cross.ends.length - 1, at: V3 = [-armAt(p, last), p.cross.y, 0], high = g.range(4.3, 5.0), n = g.int(150, 190), r = 0.0062, hand = g.chance(0.5) ? 1 : -1, wide = g.range(0.8, 1.05), droop = g.chance(0.35) ? 1 : 0;
  const carve = (b: Builder) => {
    const q = stream(p.salt, 'nave', 'tree'), lines: V3[][] = range(n).map((i): V3[] => { const a = i * 2.39996, d = 0.16 + 0.62 * Math.sqrt((i + 0.5) / n) * q.range(0.75, 1.1); return [[at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d, 0.004]]; });
    /** Carries some wires from `a` the way of `d`, twisting, then shares them out. `side` keeps the twist even from one length to the next. */
    const grow = (a: V3, d: V3, side: V3, who: number[], from: number, turn: number) => {
      const k = who.length, t0 = Math.sqrt(k / n), trunk = from === 0, long = trunk ? high * q.range(0.3, 0.36) : high * (0.1 + 0.3 * t0) * q.range(0.8, 1.25), steps = Math.max(4, Math.round(long / 0.075)), pack = r * 1.08; let c = a, dir = d, s = side;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps; dir = unit(plus(dir, [q.wobble(0.05), q.wobble(0.05), (trunk || c[2] < 2.8 ? 0.12 : droop && k < 12 ? -0.1 : 0.05) + q.wobble(0.04)])); c = plus(c, dir, long / steps); const m = s[0] * dir[0] + s[1] * dir[1] + s[2] * dir[2]; s = unit(plus(s, dir, -m)); const o = cross(dir, s); turn += (hand * 0.09) / Math.max(0.35, t0);
        who.forEach((w, j) => { const e = pack * Math.sqrt(j + (k > 1 ? 0.5 : 0)) * 1.06 * (1 + (trunk ? 1.3 * (1 - t) ** 3 : 0) + 0.25 * (1 - t)), f = j * 2.39996 + turn, x = Math.cos(f) * e, y = Math.sin(f) * e; lines[w].push([c[0] + s[0] * x + o[0] * y, c[1] + s[1] * x + o[1] * y, c[2] + s[2] * x + o[2] * y]); });
      }
      if (k <= 1 || (k < 3 && q.chance(0.4))) return; const parts = k > 24 && q.chance(0.4) ? 3 : 2, order = [...who].sort((u, v) => lines[u][lines[u].length - 1][0] * Math.cos(turn) + lines[u][lines[u].length - 1][1] * Math.sin(turn) - lines[v][lines[v].length - 1][0] * Math.cos(turn) - lines[v][lines[v].length - 1][1] * Math.sin(turn)), spin = q.range(0, TAU);
      let used = 0; for (const e of range(parts)) { const left = k - used, take = e === parts - 1 ? left : Math.max(1, Math.round((left / (parts - e)) * q.range(0.55, 1.3))), mine = order.slice(used, used + Math.min(left - (parts - e - 1), take)); used += mine.length; if (!mine.length) continue; const f = spin + (e / parts) * TAU, o = cross(dir, s), part = (0.5 + 0.5 * (1 - mine.length / k)) * wide * (trunk ? 0.95 : 0.8), out: V3 = [s[0] * Math.cos(f) + o[0] * Math.sin(f), s[1] * Math.cos(f) + o[1] * Math.sin(f), s[2] * Math.cos(f) + o[2] * Math.sin(f)]; grow(c, unit(plus(dir, out, part)), s, mine, 1, turn); }
    };
    grow([at[0], at[1], 0.16], [0, 0, 1], [1, 0, 0], range(n), 0, 0);
    // However it grew, it is drawn in to keep clear of the walls, and to the height that was asked for.
    const far = Math.max(...lines.flatMap((l) => l.map((c) => Math.hypot(c[0] - at[0], c[1] - at[1])))), tall = Math.max(...lines.map((l) => Math.max(...l.map((c) => c[2])))), draw = Math.min(1, 2.15 / far), rise = (high * 1.3) / tall; for (const l of lines) for (const c of l) { const k = lerp(1, draw, smooth(1, 2.4, c[2])); c[0] = at[0] + (c[0] - at[0]) * k; c[1] = at[1] + (c[1] - at[1]) * k; c[2] *= lerp(1, rise, smooth(0.3, 1.5, c[2])); }
    for (const l of lines) { // the wires lie along the floor first, like roots
      const [root, ...rest] = l, knee = plus(mix(root, rest[0], 0.72), [0, 0, 0]); knee[2] = 0.03; const path = [root, mix(root, knee, 0.5), knee, ...rest]; path[1][2] = 0.006; tube(b, path, () => r, M.brass, 5); for (let v = b.verts.length - path.length * 6; v < b.verts.length; v++) b.verts[v].layer = BRONZE;
      const tip = path[path.length - 1], dir = unit(sub(tip, path[path.length - 3])); for (const k of range(9)) { const c = mix(path[path.length - 1 - (k >> 1)], path[path.length - 2 - (k >> 1)], k & 1 ? 0.5 : 0), f = k * 2.4 + tip[0] * 9, side = unit(cross(dir, [Math.cos(f), Math.sin(f), 0.3])), d = unit(plus(plus(dir, side, 0.9), [0, 0, -0.25])), w = unit(cross(d, [Math.sin(f * 3), Math.cos(f * 2), 0.8])), len = q.range(0.055, 0.09); leaf(b, c, d, w, len); }
    }
  };
  return { parts: [{ name: 'tree', at: [at[0], at[1], high * 0.65], reach: high * 0.65 + 0.7, carve }], solid: [{ lo: [at[0] - 0.55, at[1] - 0.55, 0], hi: [at[0] + 0.55, at[1] + 0.55, 9] }], shade: [{ lo: [at[0] - 0.1, at[1] - 0.1, 0], hi: [at[0] + 0.1, at[1] + 0.1, 3] }], arm: -1, spot: { from: [at[0] + Math.min(7.5, -at[0] - 2), at[1] - 2.0], at: [at[0], at[1], high * 0.62], zoom: 0.72 } };
}
/** A leaf cut from sheet and folded along its rib: `d` is the way it points and `w` the way it lies. */
function leaf(b: Builder, c: V3, d: V3, w: V3, long: number) {
  const up = cross(d, w), at = (a: number, s: number, h: number) => plus(plus(plus(c, d, a * long), w, s * long), up, h * long), base = at(0, 0, 0), tip = at(1, 0, -0.1);
  for (const s of [-1, 1]) { const e = at(0.34, s * 0.3, 0.12), f = at(0.68, s * 0.2, 0.06), mid = at(0.5, 0, 0.0); for (const [A, B, C] of [[base, e, mid], [e, f, mid], [f, tip, mid]] as const) { const k = unit(cross(sub(B, A), sub(C, A))); for (const o of [1, -1]) { const ids = [A, B, C].map((q) => b.add({ p: [...q] as V3, n: [k[0] * o, k[1] * o, k[2] * o], u: 0, v: 0, open: 1 }, M.brass)); b.tri(ids[0], ids[1], ids[2]); } } }
}
