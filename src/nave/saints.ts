/**
 * What the reformers left of the figures on the screen: robes without heads, a hem and two feet, or only the iron pin that held one. No face is modelled, and
 * none is needed. A figure is a tube of cloth from its hem (t = 0) to its neck (t = 1), pushed in and out by folds; `turn` runs round it, 0 at the front.
 */
import type { V3 } from '../capital';
import { BARE, Builder, cross, dot, lerp, M, sub, unit } from '../geometry/mesh';
import type { Rng } from '../rng';
import { tube } from './memorials';

const clamp = (x: number) => Math.min(1, Math.max(0, x)), smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1234567); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Smooth noise, 0 to 1. */
const noise = (x: number, y: number, z = 0) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t: number) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), at = (a: number, b: number, c: number) => hash(i + a, j + b, k + c); return lerp(lerp(lerp(at(0, 0, 0), at(1, 0, 0), u), lerp(at(0, 1, 0), at(1, 1, 0), u), v), lerp(lerp(at(0, 0, 1), at(1, 0, 1), u), lerp(at(0, 1, 1), at(1, 1, 1), u), v), w); };
/** Cloth: broad round crests with narrow valleys between them, 0 to 1. One fold for each step of `x`. */
const fold = (x: number) => { const s = Math.sin(Math.PI * x) ** 2; return (Math.sqrt(s + 0.035) - 0.187) / 0.83; }; // valleys wide enough for the mesh to follow
/** How much of a figure is left. */
export type Left = 'headless' | 'waist' | 'hem' | 'pin';
/** The likelier to have been spared, the less was broken. */
export const leftOf = (g: Rng, broken: number): Left => { const r = g.next() * (0.75 + 0.45 * broken); return r < 0.5 ? 'headless' : r < 0.62 ? 'waist' : r < 0.8 ? 'hem' : 'pin'; };

/** A figure that stood `high` to its crown, on the point `at`, looking along -x. `room` is half the width of its niche. */
export function saint(b: Builder, g: Rng, at: V3, high: number, room: number, left: Left, /** How closely it is carved: small ones need fewer points. */ grain = 1) {
  if (left === 'pin') { tube(b, [[at[0] + 0.01, at[1], at[2] - 0.02], [at[0] + 0.004, at[1] + 0.004, at[2] + 0.05], [at[0] - 0.006, at[1] + 0.012, at[2] + 0.085]], () => 0.008, M.iron, 8); return; }
  const body = high * 0.85, k = Math.min(high / 1.3, room / 0.235), side = g.chance(0.5) ? 1 : -1, seed = g.range(0, 90), sway = side * g.range(0.012, 0.03) * k, folds = g.int(8, 11), lean = g.range(-0.3, 0.3), low = g.range(0.2, 0.34), rise = g.range(0.12, 0.3), sag = g.range(0.16, 0.26), swags = g.range(9, 13), arms = [g.chance(0.55), g.chance(0.55)], book = left === 'headless' && g.chance(0.4), staff = left !== 'hem' && !book && g.chance(0.45);
  /** Half the width of the body, and its depth for that. */
  const wide = (t: number) => k * (0.135 + 0.05 * smooth(0.45, 0, t) + 0.022 * Math.exp(-(((t - 0.6) / 0.12) ** 2)) + 0.034 * Math.exp(-(((t - 0.86) / 0.13) ** 2)) - 0.105 * smooth(0.885, 0.985, t) ** 0.9 + 0.013 * Math.exp(-(((t - 0.955) / 0.016) ** 2))), deep = (t: number) => 0.68 + 0.14 * smooth(0.4, 0, t) + 0.1 * smooth(0.85, 1, t);
  const hem = (a: number) => low + rise * side * Math.sin(a * 0.9) + 0.02 * Math.sin(a * 7 + seed), over = (t: number, a: number) => smooth(-0.009, 0.01, t - hem(a)); // where the mantle covers the robe
  const cloth = (t: number, a: number) => {
    const n = noise(t * 5 + seed, a * 1.6 + 9), up = over(t, a), front = smooth(1.35, 0.75, Math.abs(a));
    // The robe falls straight, and breaks where it meets the ground. The mantle hangs in loops between the hands, and in long pleats at the sides.
    const robe = fold((a * folds) / Math.PI + lean * t * 3 + 0.5 * (n - 0.5) + 0.22 * Math.sin(t * 9 + a * 2) * smooth(0.35, 0, t)), loops = fold((t + sag * (1 - Math.min(1, Math.abs(a + 0.25 * side) / 1.15) ** 1.8)) * swags + 0.35 * (n - 0.5)), pleats = fold(a * 2.7 + 0.2 * Math.abs(((t * 6 + seed) % 2) - 1) + 0.3 * n), chest = smooth(0.95, 0.74, t);
    const lower = { d: 0.03 * (robe - 0.7) * smooth(0.95, 0.3, t), v: robe }, upper = lerp(0.026 * (pleats - 0.7), 0.026 * (loops - 0.7) * chest, front), v = lerp(pleats, lerp(1, loops, chest), front);
    return { d: k * (lerp(lower.d, 0.014 + upper, up) + 0.012 * smooth(0.05, 0, t) * robe - 0.007 * Math.exp(-(((t - 0.895 + 0.055 * Math.exp(-((a / 0.5) ** 2))) / 0.012) ** 2))), v: lerp(lower.v, v, up) * (1 - 0.6 * Math.exp(-(((t - hem(a)) / 0.012) ** 2))) };
  };
  const mid = (t: number): V3 => [at[0] - k * 0.018 * Math.sin(Math.PI * t), at[1] + sway * Math.sin(t * 5.2), at[2] + t * body];
  const point = (t: number, a: number): V3 => { const w = wide(t) + cloth(t, a).d, c = Math.cos(a), s = Math.sin(a), e = 0.86, m = mid(t), chip = 0.006 * k * smooth(0.6, 0.85, noise(t * 14 + seed, a * 5)); return [m[0] - Math.sign(c) * Math.abs(c) ** e * (w * deep(t) - chip), m[1] + Math.sign(s) * Math.abs(s) ** e * (w - chip), m[2]]; };
  const facing = (p: (u: number, v: number) => V3, u: number, v: number, out: V3): V3 => { const e = 0.006, n = unit(cross(sub(p(u + e, v), p(u - e, v)), sub(p(u, v + e), p(u, v - e)))); return dot(n, out) < 0 ? [-n[0], -n[1], -n[2]] : n; };
  // Where it was broken off: never level, and never smooth.
  const cut = { headless: 0.992, waist: g.range(0.5, 0.64), hem: g.range(0.1, 0.24) }[left], tilt = (left === 'headless' ? 0.012 : 0.05) * g.range(0.5, 1), way = g.range(0, 6), top = (a: number) => cut + tilt * Math.cos(a - way) + (left === 'headless' ? 0.022 : 0.03) * (noise(Math.cos(a) * 3 + seed, Math.sin(a) * 3) - 0.5), S = 2.2, rows = Math.ceil(130 * cut * grain) + 6, cols = Math.round(120 * grain);
  // Which way each point faces follows from its neighbours, which is far cheaper than asking the cloth again.
  const place = Array.from({ length: (rows + 1) * (cols + 1) }, (_, n) => { const a = lerp(-S, S, (n % (cols + 1)) / cols); return point((Math.floor(n / (cols + 1)) / rows) * top(a), a); }), near = (i: number, j: number) => place[Math.min(rows, Math.max(0, i)) * (cols + 1) + Math.min(cols, Math.max(0, j))];
  b.grid(rows + 1, cols + 1, M.limned, (i, j) => { const a = lerp(-S, S, j / cols), t = (i / rows) * top(a), p = near(i, j), n = unit(cross(sub(near(i + 1, j), near(i - 1, j)), sub(near(i, j + 1), near(i, j - 1)))), out = dot(n, sub(p, mid(t))) < 0 ? -1 : 1; return { p, n: [n[0] * out, n[1] * out, n[2] * out], u: 0, v: 0, open: 0.42 + 0.58 * cloth(t, a).v, layer: BARE }; });
  const rough = (q: number, a: number): V3 => { const p = point(top(a), a), m = mid(cut), r = 1 - q; return [lerp(m[0], p[0], r), lerp(m[1], p[1], r), lerp(m[2], p[2], r) + (left === 'headless' ? 0.014 : 0.03) * k * (noise((p[0] - m[0]) * r * 70 + seed, (p[1] - m[1]) * r * 70, 3) - 0.35) * smooth(0, 0.2, q)]; };
  b.grid(9, 49, M.dressed, (i, j) => { const q = i / 8, a = lerp(-S, S, j / 48); return { p: rough(q, a), n: facing(rough, Math.min(0.97, Math.max(0.02, q)), a, [0, 0, 1]), u: 0, v: 0, open: 0.95 }; });
  // Toes under the hem.
  for (const e of [-1, 1]) { const y = at[1] + e * 0.055 * k + sway * 0.4, x = at[0] - wide(0) * deep(0) - 0.012 * k; b.grid(9, 13, M.dressed, (i, j) => { const u = (i / 8) * Math.PI, v = (j / 12) * 2 * Math.PI, n: V3 = [-Math.cos(u), Math.sin(u) * Math.cos(v), Math.sin(u) * Math.sin(v)]; return { p: [x + n[0] * 0.05 * k, y + n[1] * 0.026 * k + e * 0.01 * n[0] * -k, at[2] + 0.012 * k + n[2] * 0.022 * k], n, u: 0, v: 0, open: 0.8 }; }); }
  if (left === 'hem') return;
  // Forearms, in wide sleeves, bent across the front. Hands were the next thing to go after heads.
  if (cut > 0.75) [-1, 1].forEach((e, i) => {
    const t = 0.665 + 0.03 * e * side, y = e * 0.125 * k, from: V3 = [mid(t)[0] - 0.035 * k, mid(t)[1] + y, mid(t)[2] - 0.03 * k], reach = arms[i] ? 0.86 : 0.56, to: V3 = [mid(t)[0] - 0.17 * k, mid(t)[1] + e * 0.045 * k, mid(t)[2] + 0.03 * k], axis = unit(sub(to, from)), across = unit(cross(axis, [0, 0, 1])), up = cross(across, axis), long = Math.hypot(...sub(to, from));
    const sleeve = (u: number, v: number): V3 => { const s = u * reach, r = k * (0.05 - 0.02 * s) * (1 + 0.1 * (fold((v * 5) / (2 * Math.PI) + s * 1.7 + seed) - 0.6)), c = Math.cos(v), z = Math.sin(v), drop = z < 0 ? 1.25 + 2.4 * s : 1; return [0, 1, 2].map((q) => from[q] + axis[q] * long * s + across[q] * c * r + up[q] * z * r * drop) as V3; };
    b.grid(21, 41, M.limned, (p, q) => { const u = p / 20, v = (q / 40) * 2 * Math.PI, w = sleeve(u, v), m = [0, 1, 2].map((q) => from[q] + axis[q] * long * u * reach) as V3; return { p: w, n: facing(sleeve, u, v, sub(w, m)), u: 0, v: 0, open: 0.6 + 0.3 * fold((v * 5) / (2 * Math.PI) + u * reach * 1.7 + seed), layer: BARE }; });
    const stub = (q: number, v: number): V3 => { const w = sleeve(1, v), m = [0, 1, 2].map((c) => from[c] + axis[c] * long * reach) as V3, h = 0.022 * k * (noise(Math.cos(v) * q * 3 + seed, Math.sin(v) * q * 3 + 5) - 0.2) * (1 - q ** 4); return [0, 1, 2].map((c) => lerp(m[c], w[c], q) + axis[c] * h) as V3; };
    b.grid(6, 25, M.dressed, (p, q) => { const u = p / 5, v = (q / 24) * 2 * Math.PI; return { p: stub(u, v), n: facing(stub, Math.max(0.05, u), v, axis), u: 0, v: 0, open: 0.95 }; });
  });
  if (book) {
    // Held against the ribs, and leaning: two boards with the leaves between them.
    const c = mid(0.7), roll = side * g.range(0.2, 0.45), tip = -0.22, own = new Builder(), h = 0.07 * k, w = 0.05 * k, d = 0.017 * k, put = (v: V3): V3 => { const y = v[1] * Math.cos(roll) - v[2] * Math.sin(roll), z = v[1] * Math.sin(roll) + v[2] * Math.cos(roll); return [v[0] * Math.cos(tip) + z * Math.sin(tip), y, -v[0] * Math.sin(tip) + z * Math.cos(tip)]; };
    own.wear = b.wear; for (const s of [-1, 1]) own.block([s * d - 0.004 * k, -w, -h], [s * d + 0.004 * k, w, h], M.limned); own.block([-d, -w * 0.94, -h * 0.93], [d, w * 0.88, h * 0.93], M.dressed);
    for (const v of own.verts) { v.layer = BARE; v.p = put(v.p); v.n = put(v.n); } b.place(own, 0, [c[0] - 0.125 * k, c[1] - side * 0.035 * k, c[2] + 0.055 * k]);
  }
  if (staff) { const y = at[1] + side * 0.15 * k, x = at[0] - 0.13 * k, to = cut > 0.75 ? g.range(0.35, 0.72) : cut * 0.9; tube(b, Array.from({ length: 9 }, (_, i): V3 => [x + 0.004 * Math.sin(i), y - side * 0.012 * k * (i / 8), at[2] + (i / 8) * to * body]), (t) => 0.0125 * k * (t > 0.99 ? 0.5 : 1), M.dressed, 10); }
}
