/**
 * People in stone who lie on their tombs: a lady, a knight and a bishop. Everything is set out as if they stood: x to their left, y up, z out in front, with the slab
 * at their backs. `lay` puts them down. Faces and hands come from `people/face.ts`, and are worn down as real ones are; the rest is cloth, mail and plate, a grid for each.
 */
import type { V3 } from '../capital';
import { Builder, cross, dot, lerp, sub, unit, type Material } from '../geometry/mesh';
import { model, type Lump } from '../people/clay';
import { BLESSING, handOf, headOf, HOLDING, normalsOf, PRAYING, somebody, weather, type Kind, type Skin } from '../people/face';
import type { Rng } from '../rng';

const clamp = (x: number) => Math.min(1, Math.max(0, x)), smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, bell = (x: number, w: number) => Math.exp(-((x / w) ** 2));
const hash = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147482413); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x: number, y: number, z = 0) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t: number) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), at = (a: number, b: number, c: number) => hash(i + a, j + b, k + c), plane = (c: number) => lerp(lerp(at(0, 0, c), at(1, 0, c), u), lerp(at(0, 1, c), at(1, 1, c), u), v); return lerp(plane(0), plane(1), w); };
/** Cloth: broad round crests with narrow valleys between them, 0 to 1. One fold for each step of `x`. */
const fold = (x: number) => { const s = Math.sin(Math.PI * x) ** 2; return (Math.sqrt(s + 0.035) - 0.187) / 0.83; };
/** A smooth line through some points, given in order. */
export const line = (pts: [number, ...number[]][]) => (x: number): number[] => {
  let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i++; const q = (k: number) => pts[Math.min(pts.length - 1, Math.max(0, k))], [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], h = c[0] - b[0], t = clamp((x - b[0]) / h);
  return b.slice(1).map((v, n) => { const w = c[n + 1], m0 = ((w - a[n + 1]) / (c[0] - a[0])) * h, m1 = ((d[n + 1] - v) / (d[0] - b[0])) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * w + (t3 - t2) * m1; });
};
type Sheet = (u: number, v: number) => V3;

/** Where the slab is, behind their backs, and how tall they are. */
export const SLAB = -0.092, TALL = 1.74;
/** The middle between the eyes, standing. */
const EYES: V3 = [0, 1.6, 0.035];

/** Shapes stone, in the sitter's own frame. */
class Carver {
  readonly b = new Builder();
  constructor(readonly m: Material, readonly g: Rng, readonly wear: number) { this.b.wear = wear; }
  /** A sheet, u and v from 0 to 1. `core` gives a point it faces away from, `valley` how open each point is. */
  sheet(nu: number, nv: number, f: Sheet, core: Sheet, valley: (u: number, v: number) => number = () => 1) {
    const rows = nu + 1, cols = nv + 1, p = Array.from({ length: rows * cols }, (_, n) => f(Math.floor(n / cols) / nu, (n % cols) / nv)), near = (i: number, j: number) => p[Math.min(nu, Math.max(0, i)) * cols + Math.min(nv, Math.max(0, j))];
    this.b.grid(rows, cols, this.m, (i, j) => { let n = unit(cross(sub(near(i + 1, j), near(i - 1, j)), sub(near(i, j + 1), near(i, j - 1)))); const q = near(i, j), u = i / nu, v = j / nv; if (dot(n, sub(q, core(u, v))) < 0) n = [-n[0], -n[1], -n[2]]; return { p: q, n, u: 0, v: 0, open: valley(u, v) }; });
  }
  /** A limb: points with a radius each, and whatever `bump` adds to it (by the way along it, and round it from the front). */
  limb(pts: [V3, number, number?][], nu = 40, nv = 28, bump: (t: number, a: number) => number = () => 0, front: V3 = [0, 0, 1]) {
    const path = line(pts.map(([p, r, s], i) => [i / (pts.length - 1), ...p, r, s ?? r] as [number, ...number[]])), at = (u: number) => path(u);
    const f: Sheet = (u, v) => { const q = at(u), e = 0.01, c = at(Math.max(0, u - e)), d = at(Math.min(1, u + e)), way = unit([d[0] - c[0], d[1] - c[1], d[2] - c[2]]), side = unit(cross(way, front)), up = cross(side, way), a = v * 2 * Math.PI, k = bump(u, a > Math.PI ? a - 2 * Math.PI : a), x = Math.sin(a) * (q[3] + k), z = Math.cos(a) * (q[4] + k); return [0, 1, 2].map((i) => q[i] + side[i] * x + up[i] * z) as V3; };
    this.sheet(nu, nv, f, (u) => at(u).slice(0, 3) as V3);
    for (const e of [0, 1]) this.sheet(3, nv, (u, v) => { const o = at(e), q = f(e, v); return [0, 1, 2].map((i) => lerp(o[i], q[i], u)) as V3; }, () => { const o = at(e), c = at(e ? 0.97 : 0.03); return [0, 1, 2].map((i) => o[i] * 2 - o[i] * 1 + (c[i] - o[i]) * 5) as V3; });
  }
  /** A mesh from elsewhere, each point moved by `put`; faces for which `keep` says no are left out. */
  skin(s: Skin, put: (p: V3) => V3, mirrored = false, keep: (p: V3) => boolean = () => true) {
    const p = new Float64Array(s.p.length); for (let i = 0; i < p.length; i += 3) p.set(put([s.p[i], s.p[i + 1], s.p[i + 2]]), i); const n = normalsOf({ p, faces: s.faces }), id = new Int32Array(p.length / 3).fill(-1), { b } = this, k = mirrored ? -1 : 1;
    const use = (i: number) => (id[i] >= 0 ? id[i] : (id[i] = b.add({ p: [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], n: [n[i * 3] * k, n[i * 3 + 1] * k, n[i * 3 + 2] * k], u: 0, v: 0, open: 1 }, this.m)));
    for (let f = 0; f < s.faces.length; f += 4) { const q = [0, 1, 2, 3].map((c) => s.faces[f + c]), mid = [0, 1, 2].map((c) => q.reduce((t, i) => t + s.p[i * 3 + c], 0) / 4) as V3; if (!keep(mid)) continue; const [a, c, d, e] = q.map(use); b.tri(a, c, d); if (e !== d) b.tri(a, d, e); }
  }
  /** Where something was knocked off: a rough end, looking along `way`. */
  break_(at: V3, way: V3, rx: number, ry: number) {
    const side = unit(cross(way, [0, 0.3, 1])), up = cross(side, way), seed = this.g.range(0, 90); this.sheet(10, 26, (u, v) => { const a = v * 2 * Math.PI, r = Math.sin(u * 1.5), x = Math.cos(a) * r * rx * 0.9, y = Math.sin(a) * r * ry * 0.9, h = -0.02 * (1 - Math.cos(u * 1.5)) + 0.016 * (noise(x * 75 + seed, y * 75) - 0.3) * (1 - u ** 3) + 0.006; return [0, 1, 2].map((i) => at[i] + side[i] * x + up[i] * y + way[i] * h) as V3; }, () => [0, 1, 2].map((i) => at[i] - way[i] * 0.1) as V3);
  }
  /** A round lump. */
  ball(c: V3, r: V3, n = 12) { this.sheet(n, n * 2, (u, v) => { const a = u * Math.PI, t = v * 2 * Math.PI; return [c[0] + r[0] * Math.sin(a) * Math.cos(t), c[1] + r[1] * Math.cos(a), c[2] + r[2] * Math.sin(a) * Math.sin(t)]; }, () => c); }
}

/** How much is left of what sticks out. */
interface Harm { nose: boolean; hands: boolean; eyes: boolean }
/** Puts the head in its place: nodding a little, because there is a cushion under it. */
const NOD = 0.16, NECK: V3 = [0, -0.13, -0.07], head = (p: V3): V3 => { const c = Math.cos(NOD), s = Math.sin(NOD), y = p[1] - NECK[1], z = p[2] - NECK[2]; return [p[0], EYES[1] + NECK[1] + y * c - z * s + 0.012, EYES[2] + NECK[2] + y * s + z * c]; };
function face(c: Carver, kind: Kind, harm: Harm, keep: (p: V3) => boolean) {
  const { g } = c, who = somebody(g, kind); who.shut = g.chance(0.62) ? 1 : g.range(0, 0.35); who.grieving = g.range(0, 0.45); who.smiling = g.range(0, 0.3);
  const s = headOf(who), { p } = s, seed = g.range(0, 90);
  // Whoever passed has touched the nose. Some did it with a hammer.
  let tip = -1; for (let i = 0; i < p.length; i += 3) if (tip < 0 || p[i + 2] > p[tip + 2]) tip = i; const flat = p[tip + 2] - 0.021, [nx, ny] = [p[tip], p[tip + 1] + 0.008];
  weather(s, Math.round(1 + c.wear * 5), (x, y, z) => 0.35 + 0.65 * smooth(-0.02, 0.04, z) + 0 * x * y);
  if (harm.nose) for (let i = 0; i < p.length; i += 3) { const d = Math.hypot(p[i] - nx, (p[i + 1] - ny) * 0.62), top = flat + 0.006 * (noise(p[i] * 160 + seed, p[i + 1] * 160) - 0.5) + 0.25 * (p[i + 1] - ny); if (d < 0.026 && p[i + 2] > top) p[i + 2] = lerp(top, p[i + 2], smooth(0.016, 0.026, d)); }
  c.skin(s, head, false, keep);
}
/** Two hands, joined at the breast and pointing up from it; or the stumps of them. */
const WRIST: V3 = [0.021, 1.19, 0.185], UP = unit([0, 0.5, 0.87]);
function praying(c: Carver, harm: Harm) {
  const s = handOf(PRAYING), thumb: V3 = [0, UP[2], -UP[1]], left = harm.hands ? c.g.range(0.012, 0.05) : 1; weather(s, Math.round(1 + c.wear * 3));
  for (const e of [1, -1]) { c.skin(s, ([f, t, n]) => [e * (WRIST[0] + 0.001 - n * 0.92 - 0.004), WRIST[1] + UP[1] * f + thumb[1] * t, WRIST[2] + UP[2] * f + thumb[2] * t], e < 0, (p) => p[0] > -0.045 && p[0] < left); if (left < 1) c.break_([e * (WRIST[0] - 0.005), WRIST[1] + UP[1] * (left - 0.004), WRIST[2] + UP[2] * (left - 0.004)], UP, 0.03, 0.044); }
}
/** A body of cloth or plate: its half-width and depth by height, and how folds push it out (by height and angle from the front). */
function trunk(c: Carver, keys: [number, number, number, number?][], y0: (a: number) => number, y1: number, folds: (y: number, a: number) => { d: number; v: number }, nu: number, nv: number, S = 2.65, from = -S, to = S) {
  const shape = line(keys.map(([y, w, d, z]) => [y, w, d, z ?? 0])), mid = (y: number): V3 => [0, y, shape(y)[2] - 0.02], point = (y: number, a: number): V3 => { const [w, d, z] = shape(y), k = folds(y, a).d, s = Math.sin(a), q = Math.cos(a), e = 0.88; return [Math.sign(s) * Math.abs(s) ** e * (w + k), y, z + Math.sign(q) * Math.abs(q) ** e * (d + k)]; };
  c.sheet(nu, nv, (u, v) => { const a = lerp(from, to, v); return point(lerp(y0(a), y1, u), a); }, (u) => mid(lerp(y0(0), y1, u)), (u, v) => { const a = lerp(from, to, v); return 0.45 + 0.55 * folds(lerp(y0(a), y1, u), a).v; });
  // A hem has an underside, which shows from the foot of the tomb.
  c.sheet(4, nv, (u, v) => { const a = lerp(from, to, v), q = point(y0(a), a), o = mid(y0(a)); return [lerp(o[0], q[0], u), q[1] + 0.012 * (1 - u), lerp(SLAB, q[2], u)]; }, () => [0, 9, 0], (u) => 0.35 + 0.5 * u); return point;
}
/** Cushions under the head: square, plump, with a tassel at each corner. The upper one is often set cornerwise. */
function cushions(c: Carver, two: boolean) {
  const one = (z: number, half: number, thick: number, turn: number, y: number) => {
    const ct = Math.cos(turn), st = Math.sin(turn), seed = c.g.range(0, 50), put = (x: number, q: number, h: number): V3 => [x * ct - q * st, y + x * st + q * ct, z + h];
    c.sheet(30, 60, (u, v) => { const a = v * 2 * Math.PI, r = Math.sin((u * Math.PI) / 2), k = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), sq = 1 / k ** 0.82, e = r * (1 - 0.07 * (1 - Math.abs(Math.sin(2 * a))) * r ** 4), pinch = 0.004 * fold(a * 7) * r ** 6; return put(Math.cos(a) * half * sq * e, Math.sin(a) * half * sq * e, thick * Math.sqrt(Math.max(0, 1 - r ** 3.2)) * (0.92 + 0.12 * noise(Math.cos(a) * r * 2 + seed, Math.sin(a) * r * 2)) - pinch); }, () => put(0, 0, -0.1), (u) => 1 - 0.35 * smooth(0.8, 1, u));
    for (let i = 0; i < 4; i++) { const a = (i + 0.5) * (Math.PI / 2), r = half * 1.33, d = put(Math.cos(a) * r, Math.sin(a) * r, 0.016), t = put(Math.cos(a) * (r + 0.05), Math.sin(a) * (r + 0.05), 0.008); c.ball(d, [0.013, 0.013, 0.013], 8); c.limb([[d, 0.008], [[lerp(d[0], t[0], 0.4), lerp(d[1], t[1], 0.4), d[2] - 0.002], 0.013], [t, 0.015, 0.009]], 8, 14, (s, q) => 0.0025 * s * Math.cos(q * 7)); }
  };
  if (two) { one(SLAB, 0.2, 0.05, 0, EYES[1] - 0.005); one(SLAB + 0.042, 0.145, 0.05, Math.PI / 4, EYES[1] - 0.01); } else one(SLAB, 0.19, 0.085, 0, EYES[1] - 0.01);
}
/** They are carved from one block with the stone they lie on. */
function plinth(c: Carver) {
  const w = 0.385, y0 = -0.19, y1 = TALL + 0.1, t = 0.045, side = [[0.012, -t], [0.012, -0.022], [0.006, -0.012], [-0.006, 0]];
  c.sheet(90, 36, (u, v) => [lerp(-w, w, v), lerp(y0, y1, u), SLAB], () => [0, 1, -9]);
  for (const e of [-1, 1]) { c.sheet(3, 2, (u, v) => { const [o, z] = side[Math.round(u * 3)]; return [e * (w + o), lerp(y0 - o, y1 + o, v), SLAB + z]; }, () => [0, 1, -0.5]); c.sheet(3, 2, (u, v) => { const [o, z] = side[Math.round(u * 3)]; return [lerp(-w - o, w + o, v), e > 0 ? y1 + o : y0 - o, SLAB + z]; }, () => [0, 0.8, -0.5]); }
}
/** What lies at the feet: a lion, for courage; or a small dog, with bells on its collar if its mistress was fond of it. Its back is to them, and it looks up. */
function beast(c: Carver, lion: boolean, foot: number) {
  const k = lion ? 1 : 0.72, { g } = c, turn = g.chance(0.5) ? 1 : -1, seed = g.range(0, 50), L = (a: V3, b: V3, ra: number, rb: number, soft = 0.03, cut = false): Lump => ({ a, b, ra, rb, soft, cut }), lumps: Lump[] = [
    L([-0.13, 0, 0.055], [0.02, 0.005, 0.062], 0.056, 0.05), L([0.02, 0.005, 0.062], [0.11, 0, 0.075], 0.05, 0.06), // body
    L([-0.15, -0.035, 0.045], [-0.1, -0.06, 0.03], 0.045, 0.026), L([-0.1, -0.06, 0.03], [-0.03, -0.075, 0.016], 0.022, 0.015), L([-0.15, 0.04, 0.045], [-0.1, 0.06, 0.03], 0.045, 0.026), L([-0.1, 0.06, 0.03], [-0.03, 0.075, 0.016], 0.022, 0.015), // haunches
    L([0.12, -0.04, 0.05], [0.16, -0.05, 0.017], 0.032, 0.02), L([0.16, -0.05, 0.017], [0.235, -0.05, 0.014], 0.019, 0.019), L([0.12, 0.04, 0.05], [0.16, 0.05, 0.017], 0.032, 0.02), L([0.16, 0.05, 0.017], [0.235, 0.05, 0.014], 0.019, 0.019), // forelegs
    L([0.11, 0, 0.085], [0.145, 0, 0.14], 0.055, lion ? 0.062 : 0.042), L([0.15, 0, 0.15], [0.185, 0, 0.152], 0.046, 0.036, 0.02), L([0.19, 0, 0.14], [0.225, 0, 0.134], 0.027, lion ? 0.023 : 0.017, 0.015), L([0.2, 0, 0.118], [0.222, 0, 0.114], 0.017, 0.013, 0.006), // neck, skull, muzzle, jaw
    ...[-1, 1].flatMap((e) => [lion ? L([0.15, e * 0.038, 0.19], [0.146, e * 0.044, 0.197], 0.014, 0.011, 0.008) : L([0.15, e * 0.04, 0.178], [0.16, e * 0.055, 0.125], 0.014, 0.017, 0.006), L([0.205, e * 0.03, 0.168], [0.212, e * 0.034, 0.168], 0.008, 0.007, 0.004, true), L([0.2, e * 0.021, 0.163], [0.203, e * 0.022, 0.163], 0.0075, 0.007, 0.003)]), L([0.232, 0, 0.143], [0.24, 0, 0.142], 0.011, 0.007, 0.005), // ears, eyes, nose
    L([-0.19, 0, 0.05], [-0.2, 0.05, 0.03], 0.012, 0.009), L([-0.2, 0.05, 0.03], [-0.12, 0.1, 0.02], 0.009, 0.009), L([-0.12, 0.1, 0.02], [-0.06, 0.1, 0.018], lion ? 0.012 : 0.008, lion ? 0.022 : 0.005), // tail
  ];
  const s = model(lumps, 0.0068, (x, y, z) => { const mane = lion ? smooth(0.19, 0.15, x) * smooth(0.03, 0.09, x) * smooth(0.03, 0.08, z) : 0; return -mane * 0.009 * fold(Math.atan2(y, z - 0.13) * 3.2 + 2.4 * Math.sin((x + z) * 26 + seed)) - 0.0016 * (1 - mane) * noise(x * 70, y * 70, z * 70); });
  if (c.wear > 0.4) weather(s, Math.round(c.wear * 2)); c.skin(s, ([x, y, z]) => [turn * (x - 0.02) * k, foot - 0.07 * k - y * k, SLAB + z * k], turn > 0);
  if (!lion) c.limb(Array.from({ length: 13 }, (_, i): [V3, number] => { const a = (i / 12) * 2 * Math.PI, r = 0.05; return [[turn * (0.118 + 0.018 * Math.cos(a)) * k, foot - 0.07 * k - Math.sin(a) * r * k, SLAB + (0.112 + Math.cos(a) * r * 0.9) * k], 0.0065]; }), 24, 8);
}
/** A lady of about 1360: a veil with a goffered edge, a wimple, a mantle tied across the breast over a long gown. */
function lady(c: Carver, harm: Harm) {
  const { g } = c, seed = g.range(0, 90), n = g.range(3.4, 4.6), high = g.range(0.96, 1.1), widow = g.chance(0.5);
  const gown: [number, number, number][] = [[-0.03, 0.24, 0.13], [0.1, 0.222, 0.13], [0.5, 0.2, 0.125], [0.85, 0.185, 0.125], [1.0, 0.17, 0.118], [1.12, 0.145, 0.1], [1.25, 0.16, 0.118], [1.35, 0.178, 0.096], [1.42, 0.13, 0.075], [1.48, 0.075, 0.06]];
  trunk(c, gown, (a) => 0.0 + 0.012 * noise(a * 3 + seed, 1), 1.48, (y, a) => { const k = smooth(high + 0.04, 0.45, y), w = fold(a * n + 0.35 * (noise(a * 1.5 + seed, y * 2.2) - 0.5) + 0.12 * Math.sin(y * 4 + seed) + 0.16 * Math.sin(y * 21 + a * 3) * smooth(0.22, 0.03, y)); return { d: (0.034 * w - 0.018) * k + 0.01 * smooth(0.16, 0, y) * noise(a * 6 + seed, y * 16), v: lerp(1, w, k) }; }, 110, 150);
  // A belt low on the hips, with a long end.
  c.limb(Array.from({ length: 15 }, (_, i): [V3, number, number] => { const a = lerp(-1.9, 1.9, i / 14), w = 0.19; return [[Math.sin(a) * w, high - 0.05 - 0.035 * Math.cos(a), Math.cos(a) * 0.136], 0.011, 0.007]; }), 70, 10, (t) => 0.0022 * (Math.abs(((t * 34) % 1) - 0.5) < 0.3 ? 1 : 0), [0, 1, 0]);
  c.limb([[[0.012, high - 0.09, 0.143], 0.009, 0.006], [[0.016, high - 0.25, 0.15], 0.009, 0.006], [[0.02, high - 0.42, 0.153], 0.01, 0.006], [[0.021, high - 0.46, 0.15], 0.015, 0.009]], 30, 10);
  // The mantle hangs from the shoulders and is turned back at its edges.
  for (const e of [-1, 1]) {
    const edge = line([[-0.02, 0.98], [0.5, 1.05], [0.95, 1.16], [1.2, 1.02], [1.36, 0.62], [1.43, 0.42]]), body = line(gown), lap = (y: number, v: number) => { const a = lerp(edge(y)[0], 2.6, v), w = fold(v * 3.4 + 0.5 * (noise(v * 3 + seed, y * 2.4, 5) - 0.5) + 0.25), k = smooth(1.36, 0.9, y), roll = bell(v - 0.05, 0.045); return { a, d: 0.024 * smooth(1.435, 1.38, y) - 0.02 * smooth(1.4, 1.435, y) + (0.032 * w - 0.008) * k * smooth(0, 0.16, v) + 0.014 * roll - 0.034 * smooth(0.03, 0, v) + 0.045 * bell(y - 1.14, 0.13) * smooth(0.1, 0.4, v), v: lerp(1, w, k) }; };
    c.sheet(84, 60, (u, v) => { const y = lerp(0.005, 1.435, u), { a, d } = lap(y, v), [w, q] = body(y); return [e * Math.sin(a) ** 0.9 * (w + d), y, (Math.cos(a) < 0 ? -1 : 1) * Math.abs(Math.cos(a)) ** 0.9 * (q + d)]; }, (u) => [0, lerp(0, 1.435, u), 0], (u, v) => 0.45 + 0.55 * lap(lerp(0.005, 1.435, u), v).v);
  }
  c.limb(Array.from({ length: 9 }, (_, i): [V3, number] => { const t = i / 8 - 0.5; return [[t * 0.19, 1.335 + 0.11 * t * t * 4 * 0.25, 0.117 + 0.006 - 0.05 * t * t], 0.0055]; }), 24, 10, (t, a) => 0.0012 * Math.sin(t * 160 + a)); for (const e of [-1, 1]) c.ball([e * 0.097, 1.362, 0.11], [0.017, 0.017, 0.01]);
  for (const e of [-1, 1]) c.limb([[[e * 0.16, 1.32, -0.01], 0.045], [[e * 0.19, 1.2, 0.015], 0.046], [[e * 0.198, 1.1, 0.065], 0.048], [[e * 0.12, 1.13, 0.14], 0.041], [[e * 0.05, 1.17, 0.178], 0.033], [[e * 0.027, 1.185, 0.189], 0.031]], 34, 24, (t, a) => 0.0035 * fold(t * 9 + 0.6 * Math.sin(a + e)) + 0.005 * bell(t - 0.97, 0.02)); praying(c, harm);
  if (!harm.hands) { /* Buttons down the sleeves. */ } for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const t = i / 5; c.ball([e * lerp(0.15, 0.053, t), lerp(1.07, 1.135, t), lerp(0.125, 0.186, t)], [0.006, 0.006, 0.006], 6); }
  face(c, g.chance(0.35) ? 'old woman' : 'woman', harm, (p) => p[1] < 0.075 && Math.abs(p[0]) < (p[1] < -0.07 ? 0.066 : 0.083) && p[2] > -0.07);
  // The wimple goes round the throat from just under the chin, or over it if she was a widow, and the veil falls over its sides.
  const chin = widow ? -0.088 : -0.113, mid = widow ? 0.034 : 0.012, wraps = g.range(2.2, 3.2), low = (a: number): V3 => [0.17 * Math.sin(a), -0.185 - 0.06 * Math.cos(a), -0.05 + 0.135 * Math.cos(a)], jaw = (a: number): V3 => [0.078 * Math.sin(a), chin + 0.1 * (1 - Math.cos(a * 0.8)), mid - 0.075 * (1 - Math.cos(a))];
  c.sheet(46, 90, (u, v) => { const a = lerp(-1.9, 1.9, v), p = jaw(a), q = low(a), w = fold(u * wraps + 0.25 * Math.cos(a * 1.7 + seed) + 0.1), k = -0.014 * Math.sin(u * Math.PI) + 0.009 * w * smooth(0, 0.12, u) + 0.004 * smooth(0.05, 0, u); return head([lerp(p[0], q[0], u) + Math.sin(a) * k, lerp(p[1], q[1], u), lerp(p[2], q[2], u) + Math.cos(a) * k]); }, () => head([0, -0.13, -0.08]), (u, v) => 0.6 + 0.4 * fold(u * wraps + 0.25 * Math.cos(lerp(-1.9, 1.9, v) * 1.7 + seed) + 0.1));
  // Over the forehead just below the hair, down past the cheeks, and out over the cushion and the shoulders.
  const S = 1, rim: (t: number) => number[] = line([[0, 0, 0.056, 0.03], [0.3, 0.05, 0.043, 0.016], [0.5, 0.078, 0.005, -0.016], [0.7, 0.083, -0.06, -0.028], [0.85, 0.1, -0.13, -0.026], [1, 0.135, -0.215, 0.0]]), back: (t: number) => number[] = line([[0, 0, 0.125, -0.09], [0.3, 0.085, 0.1, -0.1], [0.5, 0.125, 0.02, -0.12], [0.7, 0.15, -0.08, -0.13], [0.85, 0.18, -0.17, -0.13], [1, 0.215, -0.26, -0.11]]), ruff = g.pick([0.0032, 0.0045, 0]);
  const veil = (u: number, v: number): V3 => { const t = Math.abs(v), e = Math.sign(v) || 1, p = rim(t), q = back(t), x = lerp(p[0], q[0], u), y = lerp(p[1], q[1], u), z = lerp(p[2], q[2], u), w = unit([x * 1.3 + 0.004, (y + 0.03) * smooth(0.8, 0.2, t), 0.05]), k = lerp(0.036, 0.012, smooth(0.3, 0.9, t)) * Math.sin(Math.min(1, u) * Math.PI) + 0.011 * (fold(t * 5.2 + u * 0.7 + seed) - 0.4) * smooth(0.15, 0.6, u) * smooth(0.15, 0.5, t) + 0.005; return head([e * (x + w[0] * k), y + w[1] * k, z + w[2] * k]); };
  c.sheet(44, 140, (u, v) => veil(u, lerp(-S, S, v)), () => head([0, -0.05, -0.16]), (u, v) => 0.7 + 0.3 * fold(Math.abs(lerp(-S, S, v)) * 5.2 + u * 0.7 + seed));
  for (const row of ruff ? [0, 1, 2] : [0]) c.limb(Array.from({ length: 41 }, (_, i): [V3, number, number] => { const v = lerp(-S, S, i / 40), p = veil(0.01 + row * 0.055, v); return [[p[0], p[1], p[2] + 0.001], 0.0065, 0.0055]; }), 280, 10, (t) => ruff * Math.sin(t * 2 * Math.PI * 38 + row * Math.PI));
  for (const e of [-1, 1]) c.limb([[[e * 0.05, 0.035, 0.05], 0.034], [[e * 0.055, 0.008, 0.11], 0.03, 0.028], [[e * 0.058, -0.012, 0.155], 0.012]], 16, 16);
}
/** Rings of mail, seen from far enough off that only their rows show. */
const mail = (x: number, y: number) => { const p = 0.0125, r = Math.floor(y / p), f = y / p - r - 0.5, q = x / p + (r & 1) * 0.5, g = q - Math.floor(q) - 0.5, d = Math.hypot(f * 1.05, g); return 0.0021 * bell(d - 0.33, 0.15); };
/** A knight of about 1370: a pointed helmet laced to a cape of mail, a tight coat with a scalloped hem, a jewelled belt on the hips, and plate on his limbs. */
function knight(c: Carver, harm: Harm) {
  const { g } = c, seed = g.range(0, 90), whiskers = g.chance(0.75), hem = (a: number) => 0.765 + 0.016 * Math.abs(Math.sin(a * 7)), belt = 0.885, gems = g.pick([9, 11, 13]), round = g.chance(0.4);
  const coat: [number, number, number][] = [[0.72, 0.19, 0.118], [0.88, 0.178, 0.116], [1.0, 0.152, 0.104], [1.08, 0.146, 0.106], [1.2, 0.172, 0.14], [1.3, 0.184, 0.138], [1.38, 0.168, 0.1], [1.46, 0.09, 0.07]];
  trunk(c, [[0.66, 0.183, 0.1], [0.8, 0.184, 0.108]], (a) => 0.7 + 0.012 * Math.abs(Math.sin(a * 9 + 1)), 0.8, (y, a) => ({ d: mail(a * 0.17, y) + 0.003, v: 0.6 }), 30, 170);
  trunk(c, coat, hem, 1.46, (y, a) => ({ d: 0.005 * smooth(0.79, 0.77, y) + 0.0045 * bell(a, 0.06) * smooth(1.42, 1.3, y) * smooth(0.92, 1.0, y) - 0.002 * bell(Math.abs(a) - 1.15, 0.04) * smooth(0.95, 1.05, y), v: 1 }), 96, 110);
  trunk(c, coat, () => belt - 0.03, belt + 0.03, (y, a) => { const q = (a / (2 * 1.75)) * gems, f = q - Math.round(q), k = Math.abs(y - belt), on = smooth(0.0295, 0.027, k), x = Math.abs(f) * ((2 * 1.75 * 0.17) / gems), gem = round ? smooth(0.021, 0.018, Math.hypot(x, k)) : smooth(0.02, 0.017, Math.max(x, k)), boss = bell(Math.hypot(x, k), 0.008); return { d: 0.007 * on + 0.006 * gem + 0.006 * boss - 0.004, v: 1 - 0.3 * (1 - gem) }; }, 22, 250);
  for (const e of [-1, 1]) {
    // Each leg: plates over the thigh, a cap on the knee with a wing to it, and greaves with an edge down the shin.
    const lame = (t: number, at: number) => 0.004 * smooth(at - 0.006, at, t) * smooth(at + 0.03, at + 0.006, t);
    c.limb([[[e * 0.098, 0.8, -0.032], 0.083, 0.088], [[e * 0.096, 0.62, -0.036], 0.077, 0.08], [[e * 0.09, 0.47, -0.045], 0.06, 0.066], [[e * 0.086, 0.34, -0.052], 0.058, 0.06], [[e * 0.083, 0.2, -0.062], 0.05, 0.052], [[e * 0.08, 0.06, -0.066], 0.041, 0.045]], 130, 44, (t, a) => 0.009 * bell(t - 0.4, 0.035) + lame(t, 0.31) + lame(t, 0.34) + lame(t, 0.45) + lame(t, 0.48) + 0.006 * bell(a, 0.16) * smooth(0.46, 0.6, t) + 0.004 * bell(Math.abs(a) - 1.45, 0.05) + 0.004 * smooth(0.96, 0.99, t));
    c.sheet(10, 30, (u, v) => { const a = v * 2 * Math.PI, r = u * (0.042 + 0.006 * Math.cos(a * 3)), h = 0.016 * (1 - u * u); return [e * (0.166 + h), 0.472 + r * Math.cos(a) * 1.1, -0.04 + r * Math.sin(a)]; }, () => [0, 0.47, -0.04]);
    c.limb([[[e * 0.08, 0.085, -0.066], 0.043, 0.047], [[e * 0.081, 0.04, -0.045], 0.046, 0.05], [[e * 0.086, 0.012, 0.0], 0.044, 0.046], [[e * 0.094, -0.004, 0.05], 0.042, 0.034], [[e * 0.1, -0.018, 0.09], 0.03, 0.022], [[e * 0.105, -0.03, 0.122], 0.013, 0.011], [[e * 0.107, -0.036, 0.14], 0.004, 0.004]], 70, 26, (t) => 0.0016 * smooth(0, 0.8, (t * 10) % 1) * smooth(1, 0.9, (t * 10) % 1) * smooth(0.25, 0.35, t) * smooth(0.98, 0.8, t) + 0.003 * bell(t - 0.22, 0.03), [0, 1, 0]);
    // Each arm: a stepped shoulder, a disc at the elbow, and a gauntlet with a wide cuff.
    c.limb([[[e * 0.165, 1.39, -0.02], 0.05], [[e * 0.205, 1.34, -0.01], 0.064], [[e * 0.226, 1.24, 0.005], 0.055], [[e * 0.236, 1.12, 0.02], 0.05], [[e * 0.222, 1.065, 0.05], 0.049], [[e * 0.16, 1.1, 0.11], 0.047], [[e * 0.085, 1.15, 0.155], 0.04], [[e * 0.036, 1.184, 0.182], 0.036]], 130, 32, (t) => lame(t, 0.16) + lame(t, 0.21) + lame(t, 0.26) + 0.01 * bell(t - 0.57, 0.04) + 0.015 * smooth(0.76, 0.84, t) * smooth(0.97, 0.9, t) + 0.004 * bell(t - 0.84, 0.01));
    c.sheet(10, 36, (u, v) => { const a = v * 2 * Math.PI, r = u * (0.04 + 0.005 * Math.cos(a * 6)), h = 0.018 * (1 - u * u); return [e * (0.275 + h * 0.8), 1.07 + r * Math.cos(a), 0.05 + h * 0.3 + r * Math.sin(a)]; }, () => [0, 1.1, 0.02]);
  }
  praying(c, harm);
  // The helmet. Its edge runs above the brows and down past the cheeks.
  const brim = (a: number) => lerp(0.046, -0.1, smooth(0.62, 1.02, Math.abs(a))), peak = 0.205, egg = (y: number, a: number, out = 0): V3 => { const t = clamp(y / peak), s = Math.max(0, 1 - t ** 1.75) ** 0.62; return head([Math.sin(a) * (0.1 * s + out), y, -0.066 - 0.022 * t + Math.cos(a) * (0.1 * s + out)]); };
  c.sheet(70, 110, (u, v) => { const a = lerp(-2.4, 2.4, v), y = lerp(brim(a), peak, u), up = y - brim(a); return egg(y, a, 0.0055 * smooth(0.022, 0.016, up) + 0.003 * bell(a, 0.035) * smooth(0.02, 0.05, up)); }, () => head([0, 0.02, -0.07]));
  c.sheet(3, 110, (u, v) => { const a = lerp(-2.4, 2.4, v); return egg(brim(a), a, lerp(-0.02, 0.0055, u)); }, () => head([0, 0.1, -0.07]), () => 0.7); for (let i = 0; i < 18; i++) { const a = lerp(-1.6, 1.6, i / 17), p = egg(brim(a) + 0.028, a, 0.002); c.ball(p, [0.0045, 0.0045, 0.0045], 5); }
  // Mail from the helmet to the shoulders, close under the lip and round the jaw.
  const throat = (a: number): V3 => { const k = Math.abs(a), s = smooth(1.0, 0.3, k); return [Math.sin(a) * lerp(0.1, 0.074, s), lerp(-0.085, -0.083, s) - 0.0 * k, lerp(-0.066 + Math.cos(a) * 0.1, 0.026, s)]; }, body = line(coat), cape = (a: number): V3 => { const y = 1.335 - 0.05 * Math.cos(a) + 0.006 * Math.abs(Math.sin(a * 9)), [w, d] = body(y); return [Math.sin(a) * (w + 0.03), y, Math.cos(a) * (d + 0.014)]; };
  const drape = (u: number, a: number): V3 => { const p = head(throat(a)), q = cape(a), m = [lerp(p[0], q[0], u ** 0.8), lerp(p[1], q[1], u), lerp(p[2], q[2], u ** 0.75)], r = mail(a * 0.16, u * 0.19) + 0.005 * smooth(0.06, 0, u) + 0.004 * bell(u - 0.4, 0.2) * fold(a * 2 + seed), w = unit([Math.sin(a), 0.35, Math.cos(a)]); return [m[0] + w[0] * r, m[1] + w[1] * r, m[2] + w[2] * r + 0.012 * bell(u - 0.14, 0.12) * bell(a, 0.7)]; };
  c.sheet(60, 210, (u, v) => drape(u, lerp(-2.1, 2.1, v)), (u) => head([0, -0.08 - 0.15 * u, -0.1]), () => 0.85);
  const cheek = (e: number) => c.sheet(26, 24, (u, v) => { const y = lerp(-0.1, 0.05, u), a = e * lerp(0.62, 1.04, v), o = [Math.sin(a) * 0.094, y, -0.068 + Math.cos(a) * 0.092], q = mail(v * 0.05, y); return head([o[0] + Math.sin(a) * q - e * 0.012 * (1 - v), o[1], o[2] + Math.cos(a) * q - 0.008 * (1 - v)]); }, () => head([0, 0, -0.1]), () => 0.8); cheek(1); cheek(-1);
  face(c, g.chance(0.4) ? 'old man' : 'man', harm, (p) => Math.abs(p[0]) < 0.069 && p[1] < 0.07 && p[1] > -0.1 && p[2] > -0.06);
  if (whiskers) for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const o = i * 0.006, pt = (x: number, y: number, z: number): V3 => head([e * x, y, z]); c.limb([[pt(0.003, -0.056 - o * 0.5, 0.032 + o * 0.2), 0.004], [pt(0.016, -0.06 - o, 0.034), 0.0062], [pt(0.029, -0.076 - o, 0.026), 0.006], [pt(0.036 + o, -0.1 - o, 0.022), 0.0055], [pt(0.034 + o * 1.6, -0.128 - o * 2, 0.03), 0.002]], 22, 10); }
  // His sword at his left side, and a dagger at his right.
  const hang = 0.9, sword = g.chance(0.8), sx = 0.232; if (sword) { const y = hang + 0.03; c.limb([[[sx, y, 0.012], 0.019, 0.011], [[sx + 0.006, y - 0.4, -0.03], 0.017, 0.01], [[sx + 0.01, y - 0.75, -0.07], 0.012, 0.009], [[sx + 0.01, y - 0.79, -0.075], 0.009, 0.007]], 60, 12, (t) => 0.003 * (bell(t - 0.12, 0.012) + bell(t - 0.3, 0.012) + bell(t - 0.96, 0.02))); c.limb([[[sx - 0.072, y + 0.004, 0.016], 0.008], [[sx, y + 0.008, 0.016], 0.011], [[sx + 0.07, y + 0.004, 0.014], 0.008]], 14, 10); c.limb([[[sx, y, 0.015], 0.011], [[sx - 0.002, y + 0.13, 0.03], 0.0115]], 30, 12, (t, a) => 0.0016 * Math.sin(t * 70 + a)); c.ball([sx - 0.003, y + 0.15, 0.032], [0.023, 0.023, 0.014]); }
  c.limb([[[-0.21, 0.87, 0.02], 0.014, 0.01], [[-0.214, 0.72, 0.006], 0.011, 0.008], [[-0.216, 0.62, -0.004], 0.006]], 20, 10); c.limb([[[-0.208, 0.88, 0.022], 0.009], [[-0.204, 0.98, 0.034], 0.011]], 12, 10); c.ball([-0.208, 0.885, 0.024], [0.017, 0.012, 0.014]);
}
/** A bishop: a mitre, a chasuble drawn up over his arms into folds like a row of Vs, and the robes under it, each a little longer. He prays, or blesses with one hand and holds his staff with the other. */
function bishop(c: Carver, harm: Harm) {
  const { g } = c, seed = g.range(0, 90), blesses = g.chance(0.5), n = g.range(3.6, 4.6), beard = g.chance(0.35), band = (y: number, lo: number, hi: number) => smooth(lo - 0.003, lo, y) * smooth(hi + 0.003, hi, y);
  const under: [number, number, number][] = [[-0.03, 0.225, 0.118], [0.1, 0.208, 0.118], [0.5, 0.192, 0.116], [0.8, 0.185, 0.116]];
  const falls = (y: number, a: number, more: number) => fold(a * (n + more) + 0.4 * (noise(a * 1.4 + seed + more, y * 2) - 0.5) + 0.18 * Math.sin(y * 19 + a * 2) * smooth(0.2, 0.02, y));
  trunk(c, under, () => 0, 0.5, (y, a) => { const w = falls(y, a, 0.8); return { d: 0.03 * w - 0.018 + 0.006 * band(y, 0.05, 0.19) * bell(a, 0.35) * 1.4, v: w }; }, 42, 150); // the alb, with an oblong of needlework on its hem
  trunk(c, under.map(([y, w, d]) => [y, w + 0.012, d + 0.01]), (a) => 0.3 + 0.01 * noise(a * 4, seed), 1.25, (y, a) => { const w = falls(y, a, 0); return { d: 0.02 * w - 0.008 + 0.005 * band(y, 0.3, 0.335), v: w }; }, 40, 140);
  const vest: [number, number, number][] = [[0.38, 0.17, 0.13], [0.6, 0.2, 0.14], [0.85, 0.225, 0.142], [1.05, 0.25, 0.14], [1.2, 0.24, 0.142], [1.32, 0.205, 0.122], [1.41, 0.13, 0.088], [1.47, 0.075, 0.068]], hem = (a: number) => 0.44 + 0.62 * smooth(0.1, 1.75, Math.abs(a)) ** 1.15;
  const vees = (y: number, a: number) => fold((y + 0.34 * Math.min(1, Math.abs(a) / 1.5) ** 1.25 * -1 + 0.02 * Math.sin(a * 2 + seed)) * 9.5 + 0.3 * (noise(a * 2 + seed, y * 3) - 0.5)), strip = (a: number, y: number) => { const fork = smooth(1.17, 1.38, y) * 0.62, k = Math.abs(Math.abs(a) - fork * smooth(1.15, 1.25, y)); return smooth(0.17, 0.155, k * (0.7 + 0.5 * smooth(0.5, 1.0, y))); };
  const point = trunk(c, vest, hem, 1.47, (y, a) => { const k = smooth(1.33, 1.1, y) * smooth(1.75, 1.3, Math.abs(a)), on = strip(a, y), w = vees(y, a) * (1 - 0.55 * on), up = y - hem(a), jewel = on * (Math.abs(((y * 16) % 1) - 0.5) < 0.3 ? 0.0025 : 0); return { d: 0.02 + (0.03 * w - 0.014) * k + 0.006 * on + jewel + 0.006 * smooth(0.03, 0.022, up), v: lerp(1, w, k) }; }, 130, 150);
  // The amice, a thick collar with its own border.
  c.limb(Array.from({ length: 25 }, (_, i): [V3, number, number] => { const a = (i / 24 + 0.5) * 2 * Math.PI; return [[Math.sin(a) * 0.084, 1.492 - 0.03 * Math.cos(a), -0.014 + Math.cos(a) * 0.086], 0.027, 0.034]; }), 90, 18, (t, a) => 0.004 * fold(a * 1.1 + Math.sin(t * 12 + seed)), [0, 1, 0]);
  const sleeve = (e: number, to: V3[], wide = 0.055) => c.limb([[[e * 0.17, 1.3, 0.0], 0.05], [[e * 0.215, 1.2, 0.04], 0.052], [[e * 0.215, 1.12, 0.1], wide * 1.1, wide * 1.2], ...to.map((p, i): [V3, number, number] => [p, wide * lerp(0.95, 0.66, i / Math.max(1, to.length - 1)), wide * lerp(1.15, 0.72, i / Math.max(1, to.length - 1))])], 40, 30, (t, a) => 0.006 * fold(t * 8 + 0.5 * Math.sin(a * 2 + seed)) + 0.005 * smooth(0.93, 0.95, t));
  if (!blesses) { for (const e of [-1, 1]) sleeve(e, [[e * 0.12, 1.135, 0.158], [e * 0.045, 1.172, 0.18]]); praying(c, harm); } else {
    // His right hand is raised, and his left closed round the staff.
    const right = handOf(BLESSING), f = unit([0.12, 0.8, 0.58]), palm = unit(cross([1, 0, 0], f)), th = cross(palm, f), o: V3 = [-0.135, 1.24, 0.195]; weather(right, Math.round(1 + c.wear * 3)); const left_ = harm.hands ? g.range(0.02, 0.06) : 1; if (harm.hands) c.break_(o.map((x, i) => x + f[i] * left_) as V3, f, 0.032, 0.03);
    sleeve(-1, [[-0.18, 1.14, 0.155], [-0.145, 1.215, 0.188]]); { const out = palm[2] > 0 ? 1 : -1, side = dot(th, [1, 0, 0]) > 0 ? 1 : -1; c.skin(right, ([x, y, z]) => [0, 1, 2].map((i) => o[i] + f[i] * x + th[i] * side * y + palm[i] * out * z) as V3, dot(cross(f, [th[0] * side, th[1] * side, th[2] * side]), [palm[0] * out, palm[1] * out, palm[2] * out]) < 0, (p) => p[0] > -0.05 && p[0] < left_); }
    const left = handOf(HOLDING), q: V3 = [0.215, 1.1, 0.152]; weather(left, Math.round(1 + c.wear * 3)); sleeve(1, [[0.2, 1.07, 0.15], [0.19, 1.05, 0.168]]); const fl = unit([0.25, 0.25, 0.3]), tl = unit(cross([0.7, 0, -0.5], fl)), pl = cross(fl, tl), ty = tl[1] > 0 ? 1 : -1; c.skin(left, ([x, y, z]) => [0, 1, 2].map((i) => [0.165, 1.04, 0.15][i] + fl[i] * x + tl[i] * ty * y - pl[i] * ty * z * -1) as V3, false, (p) => p[0] > -0.03); void q;
  }
  // The staff lies along his left side. Its head is a curl with a leaf in it.
  { const x = blesses ? 0.235 : 0.262, z = blesses ? 0.13 : 0.02, top = 1.5, knop = top + 0.02; c.limb([[[x - 0.03, 0.06, SLAB + 0.03], 0.008], [[x - 0.012, 0.6, lerp(SLAB, z, 0.6)], 0.0125], [[x, 1.1, z], 0.0125], [[x + 0.012, top, z * 0.5], 0.013]], 60, 12); c.ball([x + 0.013, knop, z * 0.5], [0.026, 0.02, 0.022]);
    c.limb(Array.from({ length: 30 }, (_, i): [V3, number] => { const t = i / 29, a = Math.PI - t * 8.2, r = 0.066 * (1 - t) ** 0.72 + 0.008, cx = x + 0.013 + 0.058, cy = knop + 0.1; return t < 0.1 ? [[x + 0.013, lerp(knop, cy, t / 0.1), z * 0.5], 0.0125] : [[cx + Math.cos(a + 0.82) * r, cy + Math.sin(a + 0.82) * r, z * 0.5], lerp(0.0125, 0.008, t)]; }), 110, 12, (t, a) => 0.005 * bell(((t * 15) % 1) - 0.5, 0.16) * smooth(0.2, 0.3, t) * smooth(0, 1, Math.cos(a) ** 2)); }
  face(c, g.chance(0.6) ? 'old man' : 'man', harm, (p) => p[1] < 0.07 && p[1] > -0.15);
  // Hair in locks, curled at their ends, and perhaps a beard of the same.
  const lock = (pts: V3[], r: number) => c.limb(pts.map((p, i): [V3, number] => [head(p), r * [0.7, 1, 1, 0.85, 0.3][Math.min(4, Math.round((i / (pts.length - 1)) * 4))]]), 26, 10, (t, a) => 0.0009 * Math.sin(a * 5));
  for (const e of [-1, 1]) for (let i = 0; i < 6; i++) for (const k of [0, 1]) { const z = -0.012 - i * 0.017 - k * 0.008, x = 0.083 + 0.006 * k + (i > 1 ? 0.004 : -0.002), y = k ? 0.0 : 0.05, w = 0.007 * (i % 2 ? 1 : -1); lock([[e * x, y, z], [e * (x + 0.005), y - 0.022, z + w], [e * (x + 0.006), y - 0.045, z - w], [e * (x + 0.012), y - 0.062, z + w * 0.3], [e * (x + 0.014), y - 0.05, z + w * 1.6]], 0.0092); }
  if (beard) { for (const e of [-1, 1]) { for (let i = 0; i < 7; i++) { const t = i / 6, x = lerp(0.006, 0.072, t), y = lerp(-0.088, -0.03, t ** 1.4), z = lerp(0.032, -0.02, t ** 1.3), w = 0.005 * (i % 2 ? 1 : -1), l = lerp(0.075, 0.05, t); lock([[e * x, y, z], [e * (x + w), y - l * 0.3, z + 0.008], [e * (x - w * 0.8), y - l * 0.62, z + 0.008], [e * (x + w - 0.003), y - l * 0.9, z + 0.006], [e * (x - 0.008), y - l, z + 0.012]], 0.0082); } for (let i = 0; i < 2; i++) lock([[e * 0.004, -0.05 - i * 0.004, 0.034], [e * 0.018, -0.055 - i * 0.005, 0.035], [e * 0.032, -0.07 - i * 0.004, 0.026], [e * 0.04, -0.09, 0.018], [e * 0.046, -0.1, 0.02]], 0.006); } }
  // The mitre: two stiff shields of cloth, back and front, with a band round and another up the middle.
  const brow = 0.05, tall = g.range(0.17, 0.25), rx = 0.097, rz = 0.112, crown = (a: number) => brow + 0.035 + tall * Math.max(0, 1 - Math.abs(Math.sin(a)) * 1.02) ** 0.9 * (Math.cos(a) > 0 ? 1 : 0.96), mitre = (u: number, a: number, o = 0): V3 => { const y = lerp(brow, crown(a), u), h = y - brow, lean = 0.02 * h, s = 1 + 0.25 * h; return head([Math.sin(a) * (rx * s + o), y, -0.066 + Math.cos(a) * (rz * (1 - 0.74 * (h / (tall + 0.035)) ** 1.25) + o) - lean * 0.6]); };
  const trim = (u: number, a: number) => { const h = u * (crown(a) - brow), up = crown(a) - brow - h, x = Math.sin(a) * rx, on = Math.max(smooth(0.036, 0.033, h), smooth(0.021, 0.018, Math.abs(x)) * (Math.cos(a) > 0 ? 1 : 0), smooth(0.014, 0.011, up)); const f = ((a * 3.4 + 0.5) % 1 + 1) % 1, q = ((h * 26) % 1 + 1) % 1, gem = h < 0.033 ? bell(Math.hypot((f - 0.5) * 0.03, h - 0.017), 0.008) : Math.abs(x) < 0.016 && up > 0.015 ? bell(Math.hypot(x, (q - 0.5) * 0.038), 0.008) : 0; return 0.004 * on + 0.0055 * gem; };
  c.sheet(56, 160, (u, v) => { const a = lerp(-Math.PI, Math.PI, v); return mitre(u, a, trim(u, a)); }, (u, v) => { const p = mitre(u, lerp(-Math.PI, Math.PI, v), -0.05); return p; }); c.sheet(20, 120, (u, v) => mitre(lerp(0.3, 1, u), lerp(-Math.PI, Math.PI, v), -0.006), (u, v) => mitre(lerp(0.3, 1, u), lerp(-Math.PI, Math.PI, v), 0.1), () => 0.35);
  c.sheet(2, 160, (u, v) => { const a = lerp(-Math.PI, Math.PI, v); return mitre(1, a, lerp(-0.006, trim(1, a), u)); }, (_, v) => mitre(0.8, lerp(-Math.PI, Math.PI, v)));
  for (const e of [-1, 1]) c.limb([[[e * 0.055, 0.045, 0.04], 0.034], [[e * 0.058, 0.012, 0.1], 0.03, 0.026], [[e * 0.06, 0.0, 0.14], 0.014]], 16, 16); void point;
}

export type Estate = 'lady' | 'knight' | 'bishop';
/** How open each point is to the sky, for somebody who lies on their back: the walls of a dent hide it. */
function shade(b: Builder) {
  const cell = 0.009, W = 118, H = 236, x0 = -0.53, y0 = -0.24, top = new Float32Array(W * H).fill(SLAB), { verts, index } = b, put = (x: number, y: number, z: number) => { const i = Math.round((x - x0) / cell), j = Math.round((y - y0) / cell); if (i >= 0 && j >= 0 && i < W && j < H && z > top[i * H + j]) top[i * H + j] = z; };
  for (const { p } of verts) put(...p); for (let t = 0; t < index.length; t += 3) { const [p, q, r] = [0, 1, 2].map((k) => verts[index[t + k]].p), n = Math.ceil(Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[0] - r[0]), Math.abs(p[1] - r[1]), Math.abs(r[0] - q[0]), Math.abs(r[1] - q[1])) / cell); if (n > 1) for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) put((p[0] * i + q[0] * j + r[0] * (n - i - j)) / n, (p[1] * i + q[1] * j + r[1] * (n - i - j)) / n, (p[2] * i + q[2] * j + r[2] * (n - i - j)) / n); }
  const at = (x: number, y: number) => { const u = Math.min(W - 1.001, Math.max(0, (x - x0) / cell)), v = Math.min(H - 1.001, Math.max(0, (y - y0) / cell)), i = Math.floor(u), j = Math.floor(v), k = i * H + j; return lerp(lerp(top[k], top[k + 1], v - j), lerp(top[k + H], top[k + H + 1], v - j), u - i); };
  const ways = Array.from({ length: 10 }, (_, i) => [Math.cos((i * Math.PI) / 5), Math.sin((i * Math.PI) / 5)]), far = [1.5, 3, 5, 8, 13, 20];
  for (const v of verts) {
    let open = 0, under = 0, all = 0; const [x, y, z] = [v.p[0] + v.n[0] * 0.006, v.p[1] + v.n[1] * 0.006, v.p[2] + v.n[2] * 0.006];
    for (const [cx, cy] of ways) { let rise = 0; for (const d of far) { const h = at(x + cx * d * cell, y + cy * d * cell) - z - 0.003; if (h > 0) rise = Math.max(rise, h / (d * cell)); if (d < 8) under += smooth(0.02, 0.09, h) / (ways.length * 3); } const w = Math.max(0, v.n[0] * cx + v.n[1] * cy) + 0.55 * Math.max(0, v.n[2]) + 0.08; open += w * (1 - rise / Math.hypot(1, rise)); all += w; }
    v.open = Math.min(1, Math.max(0.12, v.open * (open / all) * lerp(1, 0.6, under)));
  }
}
/** Lays somebody on a slab: `at` is the middle of its top, and their heads are to the west. `half` is half its length. */
export function lay(b: Builder, g: Rng, who: Estate, at: V3, half: number, m: Material, wear: number, harm: number) {
  const c = new Carver(m, g, wear), hurt: Harm = { nose: g.chance(0.25 + 0.5 * harm), hands: g.chance(0.15 + 0.55 * harm), eyes: false }, two = g.chance(0.6), lion = who === 'knight' || (who === 'bishop' && g.chance(0.6));
  ({ lady, knight, bishop })[who](c, hurt); plinth(c); cushions(c, two); beast(c, lion, who === 'knight' ? 0 : -0.01); shade(c.b);
  // From the crown of the head, with the cushion beyond it, to the far side of the beast.
  const hat = who === 'bishop' ? 0.18 : 0.06, long = TALL + hat + 0.15, k = Math.min(1, (2 * half - 0.03) / long), put = (p: V3): V3 => [at[0] - p[0] * k, at[1] + (long / 2 - 0.15 - p[1]) * k, at[2] + (p[2] - SLAB + 0.042) * k];
  // Turned about so that the face looks up and the feet are to the east; a turn, not a reflection.
  for (const v of c.b.verts) { v.p = put(v.p); v.n = [-v.n[0], -v.n[1], v.n[2]]; } b.append(c.b);
}
