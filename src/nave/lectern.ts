/**
 * The lectern, which holds the Bible: an eagle on a globe, as if it were to carry the words to the ends of the earth; a pelican that feeds her young from her own breast;
 * or a desk with two slopes, of oak, from before anybody had thought of birds. It stands under the western arch of the crossing, on the side where the pulpit is not.
 *
 * All is built about the upright line through its middle, with the bird looking along -x at the people, and the reader on the side of +x.
 */
import type { V3 } from '../capital';
import { Builder, cross, dot, lerp, M, sub, unit, type Material } from '../geometry/mesh';
import { Carver } from '../people/carver';
import { model, type Lump } from '../people/clay';
import { stream, type Rng } from '../rng';
import { tube } from './memorials';
import { POLISHED } from './mother';
import { foiled, trefoil } from './parts';
import type { Plan } from './plan';
import { SLIM } from './profiles';
import { flat, flower, follow, onWall, pinnacle, rounded, scaled } from './tabernacle';
import { clad, curl, dimmed, knob, spun, strap } from './throne';

type P2 = [number, number];
const TAU = 2 * Math.PI, range = (n: number) => Array.from({ length: n }, (_, i) => i), smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const add = (a: V3, ...more: [V3, number][]): V3 => { const r: V3 = [...a]; for (const [v, k] of more) for (let i = 0; i < 3; i++) r[i] += v[i] * k; return r; }, mixed = (a: V3, c: V3, t: number): V3 => [lerp(a[0], c[0], t), lerp(a[1], c[1], t), lerp(a[2], c[2], t)];
/** How far anything of it is from its middle, along the floor. */
export const WIDE = 0.44;
/** A curve through points, by the way along. */
const through = (pts: number[][]) => (t: number): number[] => { const n = pts.length - 1, s = Math.min(n - 1e-6, Math.max(0, t * n)), k = Math.floor(s), f = s - k, at = (i: number) => pts[Math.min(n, Math.max(0, i))], [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)]; return b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f ** 3)); };

/** Where it stands: in the crossing, opposite the pulpit. */
export const lecternAt = (p: Plan): [number, number] => [-p.history.pulpit.side * 2.3, (p.reach + 0.5) * p.bay + 0.95];

// ---- feathers

/** One feather, from its root to its tip: bowed, with a quill down its middle and a round or a pointed end. `out` is the way its outside looks. */
function feather(b: Builder, root: V3, tip: V3, out: V3, half: number, m: Material, o: { nu?: number; point?: number; bow?: number; lift?: number; back?: boolean } = {}) {
  const { nu = 7, point = 0.5, bow = 0.25, lift = 0.15, back = false } = o, long = sub(tip, root), l = Math.hypot(...long), way = unit(long), side = unit(cross(out, way)), up = cross(way, side), at = (u: number, v: number): V3 => {
    const w = half * Math.min(1, 0.55 + u * 1.6) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - (1 - point)) / point) ** 2)), q = v * 2 - 1; return add(root, [way, u * l], [side, q * w], [up, half * (bow * (1 - q * q) + 0.2 * Math.exp(-((q / 0.16) ** 2)) * (1 - 0.6 * u)) + lift * half * u * u]);
  };
  const nv = 6; for (const s of back ? [1, -1] : [1]) b.grid(nu + 1, nv + 1, m, (i, j) => { const u = i / nu, v = j / nv, p = at(u, v), e = 0.03, u0 = Math.min(0.9, Math.max(0.05, u)), v0 = Math.min(0.94, Math.max(0.06, v)), n = unit(cross(sub(at(u0 + e, v0), at(u0 - e, v0)), sub(at(u0, v0 + e), at(u0, v0 - e)))), k = (dot(n, up) < 0 ? -1 : 1) * s; return { p: s > 0 ? p : add(p, [up, -half * 0.12]), n: [n[0] * k, n[1] * k, n[2] * k], u: 0, v: 0, open: s > 0 ? 0.45 + 0.55 * smooth(0, 0.6, u) : 0.5 }; });
}
/** A wing, half spread, its back turned to the reader so that the book may lie on it. `s` is -1 or 1. */
function wing(b: Builder, s: number, m: Material, k: { high: number; wide: number }) {
  const shoulder: V3 = [-0.01, s * 0.065, 0.335], wrist: V3 = [-0.035, s * k.wide, k.high], tip: V3 = [0.335, s * (k.wide + 0.055), 0.075], inner: V3 = [0.2, s * 0.07, 0.085];
  // The bone runs up from the shoulder to the wrist, and then a little way down the outer edge. Feathers fan out from it.
  const bone = through([shoulder, [-0.05, s * lerp(0.065, k.wide, 0.45), lerp(0.335, k.high, 0.62)], wrist, mixed(wrist, tip, 0.13)].map((p) => [...p])), ends = through([inner, [0.27, s * 0.14, 0.02], [0.33, s * 0.22, 0.015], tip].map((p) => [...p])), root = (f: number) => bone(f) as V3, end = (f: number) => ends(f) as V3;
  const facing = (f: number, d: number): V3 => { const e = 0.04, p = (q: number, r: number) => mixed(root(q), end(q), r), n = unit(cross(sub(p(Math.min(1, f + e), d), p(Math.max(0, f - e), d)), sub(end(f), root(f)))); return n[0] * -1 + n[1] * s * 0.6 < 0 ? [-n[0], -n[1], -n[2]] : n; };
  // Row by row, the long ones first. Each row lies over the one below, and the wing is fullest near the bone.
  for (const [n, d0, d1, w, lift, point] of [[10, 0.3, 1, 0.026, 0, 0.3], [10, 0.2, 0.7, 0.027, 0.006, 0.42], [11, 0.12, 0.47, 0.024, 0.011, 0.5], [12, 0.05, 0.32, 0.021, 0.015, 0.55], [13, -0.01, 0.2, 0.018, 0.018, 0.6], [14, -0.05, 0.1, 0.015, 0.019, 0.6]]) for (const i of range(n)) {
    const f = (i + 0.5) / n, o = facing(f, (d0 + d1) / 2), swell = (d: number) => lift + 0.035 * Math.sin(Math.PI * Math.min(1, Math.max(0, d * 0.9 + 0.1))) ** 1.2, a = add(mixed(root(f), end(f), d0), [o, swell(d0)]), c = add(mixed(root(f), end(f), d1 - (d1 === 1 ? 0.05 * ((i * 7) % 3) * 0.5 : 0)), [o, swell(d1) + 0.002 * (i % 2)]); feather(b, a, c, o, w * (d1 === 1 ? 0.9 + 0.25 * (1 - f) : 1), m, { nu: d1 > 0.6 ? 12 : 7, point, back: d1 > 0.6 });
  }
  const pts = range(15).map((i) => root(i / 14)); tube(b, pts.map((p, i) => add(p, [facing(i / 14, 0), 0.01])), (t) => 0.021 - 0.009 * t + 0.01 * Math.exp(-(((t - 0.68) / 0.16) ** 2)), m, 10); { const e = pts[14], c = new Carver(m, stream('', 'x'), 0); c.ball(add(e, [facing(1, 0), 0.008]), [0.012, 0.012, 0.012], 6); b.append(c.b); }
  // Seen from behind, where there is no book, the wing is one smooth sheet.
  b.grid(12, 12, m, (i, j) => { const f = j / 11, d = i / 11 * 0.86, o = facing(f, d); return { p: add(mixed(root(f), end(f), d), [o, 0.012 * Math.sin(Math.PI * d)]), n: [-o[0], -o[1], -o[2]], u: 0, v: 0, open: 0.55 }; });
}

interface Bird { b: Builder; /** Where the book lies: the foot of its slope, its top, and how far to each side the wings hold it. */ foot: V3; head: V3; half: number }
/** An eagle that looks over people's heads, or a pelican that bends to her own breast. It stands on z = 0, with its feet on a globe of radius `globe` just below. */
function bird(g: Rng, kind: 'eagle' | 'pelican', m: Material, globe: number): Bird {
  const b = new Builder(), c = new Carver(m, g, 0), eagle = kind === 'eagle', turn = g.range(-0.7, 0.7) * (eagle ? 1 : 0.3), high = g.range(0.45, 0.52), wide = g.range(0.215, 0.255);
  // The line through its body: rump, belly, breast, neck, head, with its half-width and its depth.
  const line = through(eagle ? [[0.1, 0.1, 0.04, 0.045], [0.055, 0.17, 0.07, 0.075], [0.0, 0.26, 0.09, 0.088], [-0.035, 0.345, 0.083, 0.078], [-0.045, 0.42, 0.054, 0.056], [-0.05, 0.475, 0.041, 0.044]] : [[0.1, 0.1, 0.04, 0.045], [0.055, 0.17, 0.072, 0.075], [-0.005, 0.26, 0.094, 0.092], [-0.03, 0.34, 0.08, 0.072], [-0.03, 0.415, 0.043, 0.043], [-0.045, 0.475, 0.032, 0.034]]), at = (t: number, a: number): { p: V3; n: V3 } => {
    const [x, z, w, d] = line(t), [x1, z1] = line(Math.min(1, t + 0.02)), [x0, z0] = line(Math.max(0, t - 0.02)), way = unit([x1 - x0, 0, z1 - z0]), up: V3 = unit([-way[2], 0, way[0]]), n = unit(add([0, 0, 0], [up, Math.cos(a) * w], [[0, 1, 0], Math.sin(a) * d])); return { p: add([x, 0, z], [up, Math.cos(a) * d], [[0, 1, 0], Math.sin(a) * w]), n };
  };
  b.grid(25, 29, m, (i, j) => { const { p, n } = at(i / 24, (j / 28) * TAU); return { p, n, u: 0, v: 0, open: 0.5 }; });
  // Feathers over all of it, small and pointed on the neck and broad on the breast, every one pointing down.
  const rows = 19; for (const r of range(rows)) { const t = 0.985 - (r / (rows - 1)) * 0.95, [, , w, d] = line(t), size = lerp(0.0105, 0.021, smooth(0.95, 0.45, t)), n = Math.max(8, Math.round((Math.PI * (w + d)) / (size * 1.55))), dt = (size * 2.9) / 0.52; for (const i of range(n)) { const a = ((i + (r % 2) * 0.5) / n) * TAU, { p, n: o } = at(t, a), q = at(Math.max(0, t - dt), a + g.wobble(0.04)); feather(b, add(p, [o, 0.0015]), add(q.p, [q.n, 0.0055]), o, size, m, { nu: 5, point: t > 0.7 ? 0.8 : 0.6, lift: 0.3 }); } }
  for (const s of [-1, 1]) wing(b, s, m, { high, wide });
  for (const r of [0, 1]) for (const i of range(7 - r)) { const f = (i - (6 - r) / 2) / 3.4, a = 0.13 - r * 0.02; feather(b, [a, f * 0.03, 0.115 + r * 0.012], [0.2 - r * 0.045, f * 0.115, -0.045 + 0.02 * Math.abs(f) + r * 0.055], unit([-0.75, 0, -0.5]), 0.021, m, { nu: 9, point: 0.35, back: true }); } // the tail, behind the globe
  // Head: made of lumps, and turned to look to one side.
  const neck = line(1), hub: V3 = [neck[0], 0, neck[1]], head: Lump[] = [], rel = (x: number, y: number, z: number): V3 => [x, y, z];
  if (eagle) {
    head.push({ a: rel(0.014, 0, -0.03), b: rel(0.0, 0, 0.012), ra: 0.042, rb: 0.038, soft: 0.02 }, { a: rel(-0.012, 0, 0.022), b: rel(-0.03, 0, 0.018), ra: 0.032, rb: 0.024, soft: 0.02 }, { a: rel(-0.04, 0, 0.016), b: rel(-0.066, 0, 0.013), ra: 0.0165, rb: 0.0135, soft: 0.01 }, { a: rel(-0.066, 0, 0.013), b: rel(-0.083, 0, 0.001), ra: 0.0125, rb: 0.0085, soft: 0.008 }, { a: rel(-0.083, 0, 0.001), b: rel(-0.085, 0, -0.016), ra: 0.0078, rb: 0.003, soft: 0.006 }, { a: rel(-0.036, 0, 0.0), b: rel(-0.066, 0, -0.005), ra: 0.0105, rb: 0.0055, soft: 0.006 });
    for (const s of [-1, 1]) head.push({ a: rel(-0.03, s * 0.0235, 0.018), b: rel(-0.02, s * 0.0285, 0.018), ra: 0.009, rb: 0.009, soft: 0.003, cut: true }, { a: rel(-0.0255, s * 0.0225, 0.0175), b: rel(-0.025, s * 0.0225, 0.0175), ra: 0.0062, rb: 0.0062, soft: 0.001 }, { a: rel(-0.046, s * 0.014, 0.0275), b: rel(-0.008, s * 0.0285, 0.0315), ra: 0.0052, rb: 0.0068, soft: 0.006 }, { a: rel(-0.042, s * 0.0125, 0.0035), b: rel(-0.062, s * 0.0085, 0.002), ra: 0.0016, rb: 0.0012, soft: 0.0015, cut: true }, { a: rel(-0.05, s * 0.0145, 0.018), b: rel(-0.053, s * 0.0145, 0.018), ra: 0.0024, rb: 0.0016, soft: 0.001, cut: true });
  } else {
    head.push({ a: rel(0.0, 0, -0.02), b: rel(-0.014, 0, 0.012), ra: 0.032, rb: 0.03, soft: 0.02 }, { a: rel(-0.02, 0, 0.012), b: rel(-0.04, 0, 0.0), ra: 0.027, rb: 0.018, soft: 0.02 }, { a: rel(-0.042, 0, -0.002), b: rel(-0.088, 0, -0.085), ra: 0.0125, rb: 0.007, soft: 0.01 }, { a: rel(-0.088, 0, -0.085), b: rel(-0.082, 0, -0.1), ra: 0.0066, rb: 0.003, soft: 0.005 });
    for (const s of [-1, 1]) head.push({ a: rel(-0.03, s * 0.021, 0.012), b: rel(-0.024, s * 0.025, 0.012), ra: 0.007, rb: 0.007, soft: 0.002, cut: true }, { a: rel(-0.0265, s * 0.0195, 0.0115), b: rel(-0.026, s * 0.0195, 0.0115), ra: 0.005, rb: 0.005, soft: 0.001 }, { a: rel(-0.05, s * 0.0105, -0.022), b: rel(-0.083, s * 0.0068, -0.082), ra: 0.0012, rb: 0.001, soft: 0.001, cut: true });
  }
  const cs = Math.cos(turn), sn = Math.sin(turn), put = ([x, y, z]: V3): V3 => [hub[0] + x * cs - y * sn, y * cs + x * sn, hub[2] + 0.02 + z]; c.skin(model(head, 0.0021, (x, y, z, d) => (Math.abs(d) < 0.01 && x > -0.022 ? 0.0011 * Math.abs(Math.sin(Math.atan2(y, z + 0.06) * 19 + Math.sin(x * 300) * 0.5)) : 0)), put);
  for (const r of range(3)) for (const i of range(11)) { const a = ((i + (r % 2) * 0.5) / 11) * TAU, k = 0.0385 + 0.002 * r, z0 = 0.012 - r * 0.014, q = (rad: number, z: number): V3 => put([0.008 + Math.cos(a) * rad * 0.95, Math.sin(a) * rad, z]); if (Math.cos(a) < -0.55 && r < 2) continue; feather(b, q(k - 0.006 - (r ? 0 : 0.002), z0), q(k + 0.005, z0 - 0.034), unit(sub(q(1, 0), q(0, 0))), 0.0095, m, { nu: 5, point: 0.85, lift: 0.3 }); } // so that it does not show where the head was put on
  // Thighs, legs, and claws that close on the globe.
  const on = (x: number, y: number, up = 0): V3 => { const q = Math.hypot(x, y), R = globe + up, z = Math.sqrt(Math.max(0, R * R - q * q)); return [x, y, z - globe]; };
  for (const s of [-1, 1]) {
    const hip: V3 = [0.02, s * 0.05, 0.16], ankle = add(on(0.01, s * 0.04), [[0, 0, 1], 0.022]), knee = mixed(hip, ankle, 0.6); c.limb([[hip, 0.045], [mixed(hip, knee, 0.6), 0.038], [knee, 0.02], [ankle, 0.0115]], 14, 16); for (const r of range(5)) for (const i of range(9)) { const a = ((i + (r % 2) / 2) / 9) * TAU, t = r / 5, o: V3 = [Math.cos(a), Math.sin(a), 0], w = lerp(0.043, 0.02, t); feather(b, add(mixed(hip, knee, t), [o, w]), add(mixed(hip, knee, t + 0.36), [o, w * 0.82 + 0.005]), o, 0.0135, m, { nu: 5, point: 0.7, lift: 0.3 }); }
    for (const [a, l] of [[Math.PI - 0.55 * s, 0.062], [Math.PI, 0.072], [Math.PI + 0.55 * s, 0.062], [0, 0.045]]) { const o: P2 = [Math.cos(a), Math.sin(a)], path = range(8).map((i) => { const u = i / 7; return add(on(0.01 + o[0] * l * u, s * 0.04 + o[1] * l * u, 0.006 + 0.008 * Math.sin(u * Math.PI)), [[0, 0, 1], 0.012 * (1 - u) ** 2]); }); tube(b, path, (u) => (0.0105 - 0.003 * u) * (1 + 0.16 * Math.cos(u * 19)), m, 9); const e = path[7], f = on(0.01 + o[0] * (l + 0.014), s * 0.04 + o[1] * (l + 0.014), 0.011), h = on(0.01 + o[0] * (l + 0.022), s * 0.04 + o[1] * (l + 0.022), 0.0); tube(b, [e, f, h], (u) => 0.0068 * (1 - 0.88 * u), m, 8); }
  }
  if (!eagle) for (const [x, y, t] of [[-0.085, 0.0, 0], [-0.07, 0.062, 0.7], [-0.07, -0.062, -0.7]]) { // three of her young, with their mouths open
    const o = on(x * 0.95, y), up: V3 = [0, 0, 1]; c.limb([[add(o, [up, -0.005]), 0.024], [add(o, [up, 0.03]), 0.026], [add(o, [up, 0.055], [[1, 0, 0], 0.004]), 0.0135], [add(o, [up, 0.075], [[1, 0, 0], 0.008]), 0.015], [add(o, [up, 0.085], [[1, 0, 0], 0.009]), 0.008]], 18, 14); for (const e of [-1, 1]) { tube(b, [add(o, [up, 0.076], [[1, 0, 0], 0.012]), add(o, [up, 0.1 + e * 0.004], [[1, 0, 0], 0.03 - e * 0.008])], (u) => 0.0065 * (1 - 0.85 * u), m, 7); feather(b, add(o, [up, 0.042], [[0, e, 0], 0.021]), add(o, [up, 0.0], [[0, e, 0], 0.03], [[1, 0, 0], 0.018]), [0, e, 0], 0.014, m, { nu: 5 }); } void t;
  }
  b.append(c.b); return { b, foot: [0.335, 0, 0.078], head: [0.0, 0, high - 0.005], half: wide };
}

// ---- the book

/** An open Bible on a slope, from the middle of its foot to the middle of its head. What it says is in two halves: the left page above the right one. */
function bible(b: Builder, foot: V3, head: V3, layer: number, hue: number) {
  const way = unit(sub(head, foot)), side: V3 = [0, 1, 0], up = unit(cross(side, way)), out: V3 = up[2] < 0 ? [-up[0], -up[1], -up[2]] : up, tall = 0.4, half = 0.275, rest = 0.02, at = (s: number, v: number, d: number) => add(foot, [way, rest + v * tall], [side, s], [out, d]);
  const thick = 0.05, page = (q: number) => 0.012 + thick * Math.sin(Math.PI * Math.min(1, 0.06 + q * 0.94) ** 0.62) ** 0.75 * (1 - 0.32 * q), N = 14; // how high the paper is above the board, from the gutter outwards
  // The reader looks along -x, so that what is on the left is on the side of -y.
  for (const e of [-1, 1]) {
    b.grid(N + 1, 2, M.paper, (i, j) => { const q = i / N, h = 0.015, d = (page(Math.min(1, q + h)) - page(Math.max(0, q - h))) / (2 * h * half); return { p: at(e * q * half, j, page(q) + 0.008), n: unit(add([0, 0, 0], [out, 1], [side, -e * d])), u: e < 0 ? 1 - q : q, v: (e < 0 ? 0 : 0.5) + (1 - j) * 0.5, open: lerp(0.55, 1, smooth(0, 0.14, q)), layer }; });
    b.grid(2, 2, M.paper, (i, j) => ({ p: at(e * (half - 0.001), j, i ? page(1) + 0.008 : 0.008), n: [0, e, 0], u: 0.001, v: 0.001, open: 0.9, layer })); for (const j of [0, 1]) b.grid(N + 1, 2, M.paper, (i, k) => ({ p: at((e * i * half) / N, j, k ? page(i / N) + 0.008 : 0.006), n: way.map((v) => v * (j ? 1 : -1)) as V3, u: 0.001, v: 0.001, open: 0.9, layer })); // the edges of its leaves
    const c = half + 0.012; for (const [d, s] of [[0.007, 1], [0, -1]]) b.grid(2, 2, M.cloth, (i, j) => ({ p: at(e * i * c, j * 1.05 - 0.025, d), n: out.map((v) => v * s) as V3, u: 0.06, v: 0.036, open: 0.85, layer: hue })); b.grid(2, 2, M.cloth, (i, j) => ({ p: at(e * c, j * 1.05 - 0.025, i * 0.007), n: [0, e, 0], u: 0.06, v: 0.036, open: 0.9, layer: hue })); for (const j of [0, 1]) b.grid(2, 2, M.cloth, (i, k) => ({ p: at(e * i * c, j * 1.05 - 0.025, k * 0.007), n: way.map((v) => v * (j ? 1 : -1)) as V3, u: 0.06, v: 0.036, open: 0.9, layer: hue }));
  }
  // Ribbons to keep the place, hanging over the lower edge.
  for (const [s, l, h] of [[-0.022, 0.2, 0], [0.006, 0.15, 3], [0.03, 0.23, 1]]) { const line: V3[] = [at(s * 0.2, 0.1, page(Math.abs(s * 0.2) / half) + 0.0095), at(s * 0.7, 0.03, page(Math.abs(s * 0.7) / half) + 0.0105), at(s, -0.03, page(Math.abs(s) / half) + 0.009), ...range(7).map((i): V3 => { const e = at(s, -0.045, 0.03); return [e[0] + 0.006 * Math.sin(i), s * (1 + 0.04 * i) + 0.004 * Math.sin(i * 1.7), e[2] - ((i + 0.6) / 6) * l]; })]; for (const f of [1, -1]) b.grid(line.length, 2, M.cloth, (i, j) => { const a = line[Math.max(0, i - 1)], c = line[Math.min(line.length - 1, i + 1)], n = unit(cross([0, 1, 0], sub(c, a))), k = (n[0] + n[2] > 0 ? 1 : -1) * f; return { p: [line[i][0], line[i][1] + (j - 0.5) * 0.015, line[i][2]], n: [n[0] * k, n[1] * k, n[2] * k], u: 0.06, v: 0.036, open: 0.95, layer: h }; }); }
}
/** What it rests on at the bottom: a shelf that the wings carry. */
function ledge(b: Builder, foot: V3, head: V3, half: number, m: Material) {
  const way = unit(sub(head, foot)), up = unit(cross([0, 1, 0], way)), out: V3 = up[2] < 0 ? [-up[0], -up[1], -up[2]] : up, L = (p: number, q: number, s: number): V3 => add(foot, [way, p], [out, q], [[0, 1, 0], s]), w = half + 0.045;
  const shape: P2[] = [[-0.012, -0.012], [0.006, -0.012], [0.006, 0.05], [-0.004, 0.062], [-0.014, 0.05], [-0.012, -0.012]]; for (const k of range(shape.length - 1)) { const [a, c] = [shape[k], shape[k + 1]], n2 = unit([c[1] - a[1], 0, -(c[0] - a[0])]); b.grid(2, 2, m, (i, j) => { const q = j ? c : a; return { p: L(q[0], q[1], (i * 2 - 1) * w), n: unit(add([0, 0, 0], [way, n2[0]], [out, n2[2]])), u: 0, v: 0, open: 0.95, layer: m === M.oak ? 1 : undefined }; }); }
  for (const e of [-1, 1]) tube(b, curl([0, 0], 0.022, e > 0 ? Math.PI : 0, e * 1.1, 20).map(([a, c]) => L(-0.004 + c * 0.7, 0.025 + c * 0.7, e * (w + 0.014) + a)), () => 0.006, m, 7); for (const s of range(5)) flower(b, L(-0.014, 0.02, ((s + 0.5) / 5 - 0.5) * 2 * w * 0.92), 0.013, way.map((v) => -v) as V3, m, undefined, 4);
}

// ---- what they stand on

/** A lion that lies at the foot, looking outwards along -x. */
function lion(b: Builder, m: Material, k: number) {
  const c = new Carver(m, stream('', 'lion'), 0), L = (a: V3, e: V3, ra: number, rb: number, soft = 0.25, cut = false): Lump => ({ a: a.map((v) => v * k) as V3, b: e.map((v) => v * k) as V3, ra: ra * k, rb: rb * k, soft: soft * k, cut }), two = (f: (s: number) => Lump[]) => [-1, 1].flatMap(f);
  c.skin(model([L([0.9, 0, 0.5], [-0.2, 0, 0.62], 0.42, 0.4), L([-0.25, 0, 0.85], [-0.4, 0, 1.1], 0.5, 0.46), L([-0.62, 0, 1.12], [-0.86, 0, 0.98], 0.32, 0.22, 0.12), L([-0.86, 0, 0.84], [-0.96, 0, 0.84], 0.16, 0.12, 0.08), ...two((s) => [L([-0.4, s * 0.3, 0.25], [-1.1, s * 0.32, 0.14], 0.2, 0.15, 0.12), L([0.8, s * 0.42, 0.35], [0.35, s * 0.5, 0.15], 0.3, 0.17, 0.12), L([-0.52, s * 0.38, 1.42], [-0.54, s * 0.4, 1.5], 0.12, 0.08, 0.05), L([-0.83, s * 0.17, 1.17], [-0.9, s * 0.17, 1.17], 0.08, 0.07, 0.03, true), L([-0.84, s * 0.15, 1.15], [-0.845, s * 0.15, 1.15], 0.065, 0.065, 0.01), L([-1.08, s * 0.22, 0.12], [-1.12, s * 0.22, 0.12], 0.02, 0.02, 0.01, true)]), L([-0.92, -0.14, 0.86], [-0.92, 0.14, 0.86], 0.02, 0.02, 0.02, true), L([-1.02, 0, 1.03], [-1.06, 0, 1.03], 0.07, 0.05, 0.03)], 0.055 * k, (x, y, z) => { const a = Math.atan2(y, z - 1.05 * k), q = x / k; return q > -0.62 && q < 0.25 && z > 0.5 * k ? 0.055 * k * Math.sin(a * 11 + q * 5) : 0; }), (p) => p); b.append(c.b);
}
/** Cast brass, on lions or on a foot with sides, with knops up its stem. Gives how high the globe's top is. */
function stem(b: Builder, g: Rng, old: boolean, m: Material, globe: number): number {
  const form = old ? 'lions' : g.pick(['lions', 'sides', 'sides'] as const), shaft = old ? 'plain' : g.pick(['plain', 'twisted', 'twisted', 'reeded'] as const), high = 0.98, z0 = form === 'lions' ? 0.34 : 0.36, top = high - 2 * globe - 0.055, mid = (z0 + top) / 2;
  if (form === 'lions') { for (const k of range(3)) { const o = new Builder(); lion(o, m, 0.085); b.place(o, (k * 4) / 3 + 0.0, [-Math.cos((k * TAU) / 3) * 0.285, -Math.sin((k * TAU) / 3) * 0.285]); } spun(b, [0, 0, 0], [[0.27, 0.085], [0.285, 0.09], [0.285, 0.115], [0.255, 0.135], [0.245, 0.16], [0.185, 0.195], [0.17, 0.22], [0.175, 0.24], [0.11, 0.27], [0.075, 0.3], [0.06, z0]], m, 48); b.turn(flat([[0.001, 0.084], [0.27, 0.085]]).map((r) => r.map((q) => ({ ...q, n: [0, -1] as P2, open: 0.4 }))), [0, 0, 0], m, 48); }
  else { const n = g.pick([6, 8]); b.turn(flat([[0.34, 0], [0.34, 0.04], [0.325, 0.05], [0.325, 0.065], [0.29, 0.08], [0.29, 0.11], [0.275, 0.12], [0.11, 0.26], [0.11, 0.275], [0.001, 0.28]]), [0, 0, 0], m, 0, n); for (const k of range(n)) { const a = (k / n) * TAU + (n === 6 ? Math.PI / 6 : Math.PI / 8) * 2 * 0.5, o: V3 = [Math.cos(a), Math.sin(a), 0]; flower(b, [o[0] * 0.195, o[1] * 0.195, 0.19], 0.034, unit([o[0], o[1], 1.15]), m, undefined, 6); } spun(b, [0, 0, 0], [[0.1, 0.275], [0.105, 0.29], [0.07, 0.305], [0.085, 0.325], [0.06, 0.345], [0.055, z0]], m, 40); }
  const knop = (z: number, k = 1) => spun(b, [0, 0, z], ([[0.042, -0.05], [0.055, -0.04], [0.047, -0.028], [0.075, -0.008], [0.08, 0.002], [0.072, 0.012], [0.047, 0.03], [0.055, 0.04], [0.042, 0.05]] as P2[]).map(([r, y]) => [r * k, y * k]), m, 40), r = 0.041, part = (a: number, c: number, way: number) => {
    if (shaft === 'plain') { b.shaft([0, 0, a], r, c, m, 32); return; } const N2 = shaft === 'twisted' ? 40 : 6, n = 48, strands = shaft === 'twisted' ? 6 : 12; b.grid(N2 + 1, n + 1, m, (i, j) => { const t = i / N2, u = (j / n) * TAU, w = shaft === 'twisted' ? way * t * (c - a) * 11 : 0, f = Math.abs(Math.cos(((u - w) * strands) / 2)), s = Math.sin((u - w) * strands) * 0.9, q = r * (0.86 + 0.24 * f ** 0.8); return { p: [Math.cos(u) * q, Math.sin(u) * q, lerp(a, c, t)], n: unit([Math.cos(u) - Math.sin(u) * s * -0.6, Math.sin(u) + Math.cos(u) * s * -0.6, shaft === 'twisted' ? s * 0.35 * way : 0]), u: 0, v: 0, open: 0.45 + 0.55 * f }; });
  };
  part(z0 - 0.01, mid, 1); part(mid, top + 0.01, -1); knop(z0 + 0.02); knop(mid); knop(top - 0.01, 1.1);
  const c = high - globe; b.turn(rounded(range(19).map((i): P2 => { const a = ((i / 18) - 0.5) * Math.PI; return [Math.max(0.0005, globe * Math.cos(a)), globe * Math.sin(a)]; }), 1), [0, 0, c], m, 48); b.turn(rounded([[globe - 0.004, -0.012], [globe + 0.007, -0.009], [globe + 0.007, 0.009], [globe - 0.004, 0.012]], 2), [0, 0, c], m, 48); spun(b, [0, 0, c - globe - 0.005], [[0.045, -0.035], [0.05, -0.018], [0.042, -0.004], [0.056, 0.012], [0.05, 0.02], [0.03, 0.018]], m, 32);
  return high;
}
/** The same of oak: eight sides with lights in them, or a turned leg. */
function post(b: Builder, g: Rng, globe: number, late: boolean): number {
  const high = 0.98, n = 8, tan = Math.tan(Math.PI / 8), R = 0.1, neck = high - 2 * globe + 0.012, side = (r: number, f: (o: Builder) => void) => { for (const k of range(n)) { const o = new Builder(); f(o); const a = (k / n) * TAU; b.place(o, (4 * k) / n + 2, [Math.cos(a) * r, Math.sin(a) * r]); } };
  if (late) { b.turn(flat([[0.34, 0], [0.34, 0.06], [0.31, 0.09], [0.27, 0.1], [0.24, 0.16], [R + 0.05, 0.2], [R + 0.03, 0.24], [R, 0.26], [R, neck - 0.1], [R + 0.02, neck - 0.08], [R + 0.05, neck - 0.03], [R + 0.05, neck - 0.01], [0.001, neck]]), [0, 0, 0], M.dressed, 0, 8); side(R, (o) => { const a = R * tan * 0.8; follow(o, scaled(SLIM, 0.24), onWall([[-a, 0.3], ...trefoil(0, a, neck - 0.17), [a, 0.3], [-a, 0.3]])); }); for (const k of range(4)) { const a = ((k + 0.5) * Math.PI) / 2, o = new Builder(), q = new Builder(); pinnacle(o, [0, 0, 0], 0.019, 0.36, 0.17, M.dressed, 3); b.place(o, k + 0.5, [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.15]); strap(q, [[R * 0.95, 0.56], [0.15, 0.55], [0.185, 0.5], [0.2, 0.43]], 0, () => 0.011, () => 0.02); b.place(q, k + 2.5, [0, 0, 0]); } }
  else { b.turn(flat([[0.3, 0], [0.3, 0.07], [0.27, 0.1], [0.001, 0.11]]), [0, 0, 0], M.dressed, 0, 8); const fat = g.range(0.09, 0.13); spun(b, [0, 0, 0.1], [[0.19, 0], [0.2, 0.03], [0.12, 0.06], [0.09, 0.1], [0.11, 0.13], [0.07, 0.17], [fat, 0.3], [fat * 0.85, 0.38], [0.055, neck - 0.3], [0.05, neck - 0.24], [0.08, neck - 0.21], [0.05, neck - 0.18], [0.09, neck - 0.11]], M.dressed, 40); }
  const c = high - globe; b.turn(rounded(range(19).map((i): P2 => { const a = ((i / 18) - 0.5) * Math.PI; return [Math.max(0.0005, globe * Math.cos(a)), globe * Math.sin(a)]; }), 1), [0, 0, c], M.dressed, 48); return high;
}
/** Two slopes back to back between gables, which turn about a post, so that one book could be read while the next was being found. */
function desk(b: Builder, g: Rng, layer: number) {
  const o = new Builder(), R = 0.11, n = 8, tan = Math.tan(Math.PI / n), z0 = 0.98, half = 0.33, slope: [V3, V3] = [[0.29, 0, z0 + 0.07], [0.03, 0, z0 + 0.45]], spiked = g.chance(0.6);
  for (const k of range(2)) for (const e of [-1, 1]) { const f = new Builder(); f.run(flat([[-0.06, 0], [0.06, 0], [0.06, 0.1], [-0.06, 0.1], [-0.06, 0]]), [0.0, -0.4, 0], [0, 0.4, 0], [-1, 0, 0], [0, 0, 1]); if (e > 0) o.place(f, k); for (const s of [-1, 1]) { const q = new Builder(); strap(q, [[0.37, 0.1], [0.3, 0.13], [0.22, 0.2], [0.16, 0.3], [0.1, 0.42]], 0, () => 0.03, () => 0.045); if (e > 0) o.place(q, k + (s > 0 ? 0 : 2)); } } // a cross of beams, with braces
  o.turn(flat([[R + 0.03, 0.1], [R + 0.03, 0.2], [R, 0.24], [R, z0 - 0.16], [R + 0.025, z0 - 0.14], [R + 0.025, z0 - 0.11], [R + 0.01, z0 - 0.1], [R + 0.07, z0 - 0.02], [R + 0.07, z0], [0.001, z0 + 0.001]]), [0, 0, 0], M.dressed, 0, n); for (const k of range(n)) { const f = new Builder(), a = R * tan * 0.8; follow(f, scaled(SLIM, 0.26), onWall([[-a, 0.3], ...trefoil(0, a, z0 - 0.3), [a, 0.3], [-a, 0.3]])); o.place(f, (4 * k) / n + 2, [Math.cos((k / n) * TAU) * R, Math.sin((k / n) * TAU) * R]); }
  // Gables with a wheel of four leaves cut in each, boards between them, a ledge for each book.
  const edge: P2[] = [[-0.33, z0 + 0.0], [-0.33, z0 + 0.05], [-0.03, z0 + 0.49], [0, z0 + 0.51], [0.03, z0 + 0.49], [0.33, z0 + 0.05], [0.33, z0 + 0.0]];
  for (const e of [-1, 1]) { const f = new Builder(); for (const [x, s] of [[-0.035, -1], [0, 1]]) f.grid(edge.length, 2, M.dressed, (i, j) => ({ p: [x, edge[i][0], j ? edge[i][1] : z0], n: [s, 0, 0], u: 0, v: 0, open: 0.95 })); for (const i of range(edge.length - 1)) { const [a, c] = [edge[i], edge[i + 1]], m = unit([0, a[1] - c[1], c[0] - a[0]]); f.grid(2, 2, M.dressed, (k, j) => ({ p: [j ? 0 : -0.035, (k ? c : a)[0], (k ? c : a)[1]], n: m, u: 0, v: 0, open: 1, layer: 1 })); } const c: P2 = [0, z0 + 0.2]; follow(f, scaled(SLIM, 0.4), onWall(range(33).map((i): P2 => [c[0] + Math.cos((i / 32) * TAU) * 0.13, c[1] + Math.sin((i / 32) * TAU) * 0.13]), 0.035)); follow(f, scaled(SLIM, 0.3), onWall(foiled(c, 0.125, 4, Math.PI / 4), 0.035)); flower(f, [-0.035, ...c], 0.035); for (const s of [-1, 1]) flower(f, [-0.035, s * 0.19, z0 + 0.06], 0.026, [-1, 0, 0], M.dressed, undefined, 5); flower(f, [-0.035, 0, z0 + 0.39], 0.03); o.place(f, e > 0 ? 3 : 1, [0, e * half]); knob(o, spiked ? 'pinnacle' : 'poppyhead', [0, e * (half + 0.017), z0 + 0.5], spiked ? 0.16 : 0.2); }
  for (const s of [-1, 1]) { const f = new Builder(), [a, c] = slope, q = unit(sub(c, a)), nn: V3 = [-q[2], 0, q[0]].map((v) => -v) as V3; f.grid(2, 2, M.dressed, (i, j) => ({ p: add(j ? c : a, [[0, 1, 0], (i * 2 - 1) * half]), n: nn, u: 0, v: 0, open: 0.9, layer: 1 })); f.run(flat([[-0.02, -0.03], [0.06, -0.03], [0.065, 0.02], [0.045, 0.035], [0.035, 0.0], [-0.02, 0.0]]), [a[0], -half, a[2]], [a[0], half, a[2]], [1, 0, 0], [0, 0, 1]); f.rect([0, -half, z0 + 0.001], [0.3, 0, 0], [0, 2 * half, 0], [0, 0, -1], M.dressed, 0.5); f.rect([0.27, -half, z0], [0, 2 * half, 0], [0, 0, 0.07], [1, 0, 0], M.dressed); o.place(f, s > 0 ? 0 : 2); }
  clad(o, { m: M.oak, layer }, 0.6); b.append(o); return slope;
}

/** All of it, with its middle at the origin. `words` is what the book says. */
export function buildLectern(b: Builder, p: Plan, words: number) {
  const { kind, metal, year } = p.history.lectern, g = stream(p.salt, 'lectern', 'made'), all = new Builder(), m: Material = metal ? M.brass : M.dressed, hue = g.pick([0, 0, 1, 2]), step = !metal || kind === 'desk' ? 0 : year > 1700 ? 0.14 : 0;
  if (step) { all.turn(flat([[0.52, 0], [0.52, 0.1], [0.535, 0.11], [0.535, 0.13], [0.525, 0.14], [0.001, 0.14]]), [0, 0, 0], g.chance(0.5) ? M.marble : M.dressed, 0, 8); }
  if (kind === 'desk') { const own = new Builder(), [foot, head] = desk(own, g, 0), book = new Builder(); bible(book, add(foot, [[0, 0, 1], 0.008]), head, words, hue); own.append(book); own.place(book, 2); all.append(own); }
  else {
    const own = new Builder(), globe = metal ? 0.095 : 0.1, z = metal ? stem(own, g, year < 1600, m, globe) : post(own, g, globe, year > 1800), q = bird(g, kind, m, globe), up = (v: V3): V3 => [v[0], v[1], v[2] + z]; own.place(q.b, 0, [0, 0, z]); const foot = up(q.foot), head = up(q.head), way = unit(sub(head, foot)), out: V3 = [-way[2], 0, way[0]].map((v) => -v) as V3, off = 0.012; ledge(own, add(foot, [out, off]), add(head, [out, off]), 0.25, m);
    if (!metal) clad(own, { m: M.oak, layer: year > 1800 ? 0 : 2 }, year > 1800 ? 0.15 : 0.4); else own.verts.forEach((v, i) => { v.wear ??= year > 1800 ? 0.1 : 0.4; if (own.mats[i] === M.brass) v.layer = POLISHED; }); bible(own, add(foot, [out, off]), add(head, [out, off]), words, hue); all.place(own, 0, [0, 0, step]);
  }
  dimmed(all, [[[-0.08, -0.08, 0], [0.08, 0.08, 1]], [[-0.2, -0.2, 0], [0.2, 0.2, 0.14 + step]], [[0.05, -0.2, 1.1 + step], [0.2, 0.2, 1.25 + step]]], 2.1, [-0.7, -0.7, 0], [1.4, 1.4]); b.place(all, 1, lecternAt(p));
}
