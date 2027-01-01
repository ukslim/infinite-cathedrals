/**
 * Tools for carving people out of stone: sheets, limbs, skins and folds, and what bishops wear on their heads. Everything is in the sitter's own frame:
 * x to their left, y up, z out in front, in metres. `effigy.ts` lays them on tombs and `statue.ts` stands them in niches.
 */
import type { V3 } from '../capital';
import { Builder, cross, dot, lerp, sub, unit, type Material } from '../geometry/mesh';
import type { Rng } from '../rng';
import { normalsOf, type Skin } from './face';

export const clamp = (x: number) => Math.min(1, Math.max(0, x)), smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, bell = (x: number, w: number) => Math.exp(-((x / w) ** 2));
const hash = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147482413); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const noise = (x: number, y: number, z = 0) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t: number) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), at = (a: number, b: number, c: number) => hash(i + a, j + b, k + c), plane = (c: number) => lerp(lerp(at(0, 0, c), at(1, 0, c), u), lerp(at(0, 1, c), at(1, 1, c), u), v); return lerp(plane(0), plane(1), w); };
/** Cloth: broad round crests with narrow valleys between them, 0 to 1. One fold for each step of `x`. */
export const fold = (x: number) => { const s = Math.sin(Math.PI * x) ** 2; return (Math.sqrt(s + 0.035) - 0.187) / 0.83; };
/** A smooth line through some points, given in order. */
export const line = (pts: [number, ...number[]][]) => (x: number): number[] => {
  let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i++; const q = (k: number) => pts[Math.min(pts.length - 1, Math.max(0, k))], [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], h = c[0] - b[0], t = clamp((x - b[0]) / h);
  return b.slice(1).map((v, n) => { const w = c[n + 1], m0 = ((w - a[n + 1]) / (c[0] - a[0])) * h, m1 = ((d[n + 1] - v) / (d[0] - b[0])) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * w + (t3 - t2) * m1; });
};
/** What something is made of in a picture. */
export type Part = 'skin' | 'hair' | 'robe' | 'mantle' | 'white' | 'gold' | 'wood' | 'steel' | 'book' | 'green' | 'halo';
export type Sheet = (u: number, v: number) => V3;


/** Where the stone behind them is. */
export const SLAB = -0.092;
/** Shapes stone, in the sitter's own frame. */
export class Carver {
  readonly b = new Builder();
  /** What each run of points is part of, from which point on, and the finer strokes of a face. Only those who draw from the carving ask. */ readonly parts: [number, Part][] = []; readonly strokes: { pts: V3[]; wide: number }[] = [];
  constructor(readonly m: Material, readonly g: Rng, readonly wear: number, /** How finely sheets are made, against the usual. */ readonly grain = 1) { this.b.wear = wear; }
  /** What is made from here on is part of this. */
  mark(p: Part) { this.parts.push([this.b.verts.length, p]); }
  /** A sheet, u and v from 0 to 1. `core` gives a point it faces away from, `valley` how open each point is. */
  sheet(nu: number, nv: number, f: Sheet, core: Sheet, valley: (u: number, v: number) => number = () => 1) {
    if (this.grain < 1) { if (nu > 12) nu = Math.ceil(nu * this.grain); if (nv > 12) nv = Math.ceil(nv * this.grain); }
    const rows = nu + 1, cols = nv + 1, p = Array.from({ length: rows * cols }, (_, n) => f(Math.floor(n / cols) / nu, (n % cols) / nv)), near = (i: number, j: number) => p[Math.min(nu, Math.max(0, i)) * cols + Math.min(nv, Math.max(0, j))];
// Which side is out is settled once for the whole sheet. Point by point, an edge that turns under would be taken for the other side, and leave holes.
    let out = 0; const ways = p.map((q, k) => { const i = Math.floor(k / cols), j = k % cols, n = unit(cross(sub(near(i + 1, j), near(i - 1, j)), sub(near(i, j + 1), near(i, j - 1)))), from = unit(sub(q, core(i / nu, j / nv))), good = Math.hypot(...n) > 0.5; if (good) out += dot(n, from); return good ? { n, good } : { n: from, good }; }), turn = out < 0 ? -1 : 1;
    this.b.grid(rows, cols, this.m, (i, j) => { const { n, good } = ways[i * cols + j], k = good ? turn : 1; return { p: near(i, j), n: [n[0] * k, n[1] * k, n[2] * k], u: 0, v: 0, open: valley(i / nu, j / nv) }; });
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

/** A body of cloth or plate: its half-width and depth by height, and how folds push it out (by height and angle from the front). */
export function trunk(c: Carver, keys: [number, number, number, number?][], y0: (a: number) => number, y1: number, folds: (y: number, a: number) => { d: number; v: number }, nu: number, nv: number, S = 2.65, from = -S, to = S, /** How far back the hem reaches. */ rear = SLAB) {
  const shape = line(keys.map(([y, w, d, z]) => [y, w, d, z ?? 0])), mid = (y: number): V3 => [0, y, shape(y)[2] - 0.02], point = (y: number, a: number): V3 => { const [w, d, z] = shape(y), k = folds(y, a).d, s = Math.sin(a), q = Math.cos(a), e = 0.88; return [Math.sign(s) * Math.abs(s) ** e * (w + k), y, z + Math.sign(q) * Math.abs(q) ** e * (d + k)]; };
  c.sheet(nu, nv, (u, v) => { const a = lerp(from, to, v); return point(lerp(y0(a), y1, u), a); }, (u) => mid(lerp(y0(0), y1, u)), (u, v) => { const a = lerp(from, to, v); return 0.45 + 0.55 * folds(lerp(y0(a), y1, u), a).v; });
  // A hem has an underside, which shows from the foot of the tomb.
  c.sheet(4, nv, (u, v) => { const a = lerp(from, to, v), q = point(y0(a), a), o = mid(y0(a)); return [lerp(o[0], q[0], u), q[1] + 0.012 * (1 - u), lerp(rear, q[2], u)]; }, () => [0, 9, 0], (u) => 0.35 + 0.5 * u); return point;
}
/** A mitre: two stiff shields of cloth, back and front, with a band round and another up the middle. `head` puts a point of the head in its place. */
export function mitre(c: Carver, head: (p: V3) => V3, tall: number) {
  const brow = 0.05, rx = 0.097, rz = 0.112, crown = (a: number) => brow + 0.035 + tall * Math.max(0, 1 - Math.abs(Math.sin(a)) * 1.02) ** 0.9 * (Math.cos(a) > 0 ? 1 : 0.96), at = (u: number, a: number, o = 0): V3 => { const y = lerp(brow, crown(a), u), h = y - brow, lean = 0.02 * h, s = 1 + 0.25 * h; return head([Math.sin(a) * (rx * s + o), y, -0.066 + Math.cos(a) * (rz * (1 - 0.74 * (h / (tall + 0.035)) ** 1.25) + o) - lean * 0.6]); };
  const trim = (u: number, a: number) => { const h = u * (crown(a) - brow), up = crown(a) - brow - h, x = Math.sin(a) * rx, on = Math.max(smooth(0.036, 0.033, h), smooth(0.021, 0.018, Math.abs(x)) * (Math.cos(a) > 0 ? 1 : 0), smooth(0.014, 0.011, up)); const f = ((a * 3.4 + 0.5) % 1 + 1) % 1, q = ((h * 26) % 1 + 1) % 1, gem = h < 0.033 ? bell(Math.hypot((f - 0.5) * 0.03, h - 0.017), 0.008) : Math.abs(x) < 0.016 && up > 0.015 ? bell(Math.hypot(x, (q - 0.5) * 0.038), 0.008) : 0; return 0.004 * on + 0.0055 * gem; };
  c.sheet(56, 160, (u, v) => { const a = lerp(-Math.PI, Math.PI, v); return at(u, a, trim(u, a)); }, (u, v) => { const p = at(u, lerp(-Math.PI, Math.PI, v), -0.05); return p; }); c.sheet(20, 120, (u, v) => at(lerp(0.3, 1, u), lerp(-Math.PI, Math.PI, v), -0.006), (u, v) => at(lerp(0.3, 1, u), lerp(-Math.PI, Math.PI, v), 0.1), () => 0.35);
  c.sheet(2, 160, (u, v) => { const a = lerp(-Math.PI, Math.PI, v); return at(1, a, lerp(-0.006, trim(1, a), u)); }, (_, v) => at(0.8, lerp(-Math.PI, Math.PI, v)));
}
/** How open each point is to what is in front of it, which for somebody who lies on their back is the sky: the walls of a dent hide it. */
export function shade(b: Builder, /** How far back the stone behind them is. */ rear = SLAB) {
  const cell = 0.009, W = 118, H = 236, x0 = -0.53, y0 = -0.24, top = new Float32Array(W * H).fill(rear), { verts, index } = b, put = (x: number, y: number, z: number) => { const i = Math.round((x - x0) / cell), j = Math.round((y - y0) / cell); if (i >= 0 && j >= 0 && i < W && j < H && z > top[i * H + j]) top[i * H + j] = z; };
  for (const { p } of verts) put(...p); for (let t = 0; t < index.length; t += 3) { const [p, q, r] = [0, 1, 2].map((k) => verts[index[t + k]].p), n = Math.ceil(Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[0] - r[0]), Math.abs(p[1] - r[1]), Math.abs(r[0] - q[0]), Math.abs(r[1] - q[1])) / cell); if (n > 1) for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) put((p[0] * i + q[0] * j + r[0] * (n - i - j)) / n, (p[1] * i + q[1] * j + r[1] * (n - i - j)) / n, (p[2] * i + q[2] * j + r[2] * (n - i - j)) / n); }
  // Softened, or the edge of whatever throws the shade would show its steps.
  for (const d of [1, H]) { const was = top.slice(); for (let i = d; i < W * H - d; i++) top[i] = was[i] * 0.5 + (was[i - d] + was[i + d]) * 0.25; }
  const at = (x: number, y: number) => { const u = Math.min(W - 1.001, Math.max(0, (x - x0) / cell)), v = Math.min(H - 1.001, Math.max(0, (y - y0) / cell)), i = Math.floor(u), j = Math.floor(v), k = i * H + j; return lerp(lerp(top[k], top[k + 1], v - j), lerp(top[k + H], top[k + H + 1], v - j), u - i); };
  const ways = Array.from({ length: 10 }, (_, i) => [Math.cos((i * Math.PI) / 5), Math.sin((i * Math.PI) / 5)]), far = [1.5, 3, 5, 8, 13, 20];
  for (const v of verts) {
    let open = 0, under = 0, all = 0; const [x, y, z] = [v.p[0] + v.n[0] * 0.006, v.p[1] + v.n[1] * 0.006, v.p[2] + v.n[2] * 0.006];
    for (const [cx, cy] of ways) { let rise = 0; for (const d of far) { const h = at(x + cx * d * cell, y + cy * d * cell) - z - 0.003; if (h > 0) rise = Math.max(rise, h / (d * cell)); if (d < 8) under += smooth(0.02, 0.09, h) / (ways.length * 3); } const w = Math.max(0, v.n[0] * cx + v.n[1] * cy) + 0.55 * Math.max(0, v.n[2]) + 0.08; open += w * (1 - rise / Math.hypot(1, rise)); all += w; }
    v.open = Math.min(1, Math.max(0.12, v.open * (open / all) * lerp(1, 0.6, under)));
  }
}
