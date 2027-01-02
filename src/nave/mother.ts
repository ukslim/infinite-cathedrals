/**
 * A mother and child for the altar of the Lady chapel, made in our own time. They have no faces: what they are is told by a large shape that leans over a small one.
 * There are three sculptors: one hollows out a cloak and sets the child in it, one bends two sheets, and one lays smooth stones together.
 */
import type { V3 } from '../capital';
import { Builder, cross, dot, lerp, M, sub, unit, type Material } from '../geometry/mesh';
import type { Rng } from '../rng';

type P2 = [number, number];
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp3 = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
type Skin = (u: number, v: number) => V3;
/** A smooth surface, u and v from 0 to 1. `out` gives a point it faces away from. */
export function skin(b: Builder, m: Material, nu: number, nv: number, f: Skin, out: (u: number, v: number) => V3, open: (u: number, v: number) => number = () => 0.95, layer?: number) {
  const e = 0.002; b.grid(nu + 1, nv + 1, m, (i, j) => {
    const u = i / nu, v = j / nv, p = f(u, v), a = Math.min(1 - 2 * e, Math.max(2 * e, u)), c = Math.min(1 - 2 * e, Math.max(2 * e, v)), n = unit(cross(sub(f(a + e, c), f(a - e, c)), sub(f(a, c + e), f(a, c - e)))), away = dot(n, sub(f(a, c), out(a, c))) < 0 ? -1 : 1;
    return { p, n: [n[0] * away, n[1] * away, n[2] * away], u: 0, v: 0, open: open(u, v), ...(layer !== undefined && { layer }) };
  });
}
/** A pebble: its middle, its three half-sizes, and how it leans (about x, then y). */
function pebble(b: Builder, m: Material, c: V3, [rx, ry, rz]: V3, roll: number, tip: number, egg = 0.15) {
  const cr = Math.cos(roll), sr = Math.sin(roll), ct = Math.cos(tip), st = Math.sin(tip), put = (x: number, y: number, z: number): V3 => { const y1 = y * cr - z * sr, z1 = y * sr + z * cr; return [c[0] + x * ct + z1 * st, c[1] + y1, c[2] - x * st + z1 * ct]; };
  skin(b, m, 40, 56, (u, v) => { const a = u * Math.PI, t = v * 2 * Math.PI, z = -Math.cos(a), s = Math.sin(a) * (1 - egg * z); return put(rx * s * Math.cos(t), ry * s * Math.sin(t), rz * z); }, () => c);
}

/** Stands on `at` and looks along -x. `high` is its height, and `room` how far it may reach to each side. */
/** The `layer` of brass that has been let go brown. */
export const BRONZE = 6, /** Cast brass, polished every week. */ POLISHED = 7;
export function mother(b: Builder, g: Rng, at: V3, high: number, room: number): string {
  const form = g.pick(['cloak', 'cloak', 'sheets', 'stones'] as const), side = g.chance(0.5) ? 1 : -1, m: Material = form === 'cloak' ? g.pick([M.brass, M.oak, M.white, M.alabaster, M.marble]) : form === 'sheets' ? g.pick([M.steel, M.brass, M.brass]) : g.pick([M.white, M.alabaster, M.marble]);
  const [x, y, z] = at, h = high, layer = m === M.brass ? BRONZE : m === M.oak ? 4 : undefined, plinth: Material = m === M.marble ? M.white : M.marble, p0 = 0.07; b.block([x - 0.15, y - Math.min(room, 0.24), z], [x + 0.13, y + Math.min(room, 0.24), z + p0], plinth);
  const at_ = (a: number, c: number, t: number): V3 => [x + a, y + side * c, z + p0 + t * (h - p0)];
  if (form === 'cloak') {
    // A cloak, open in front. It is broad at the hem, draws in, and closes over the top as a hood that bends towards the child.
    const wide = Math.min(room, 0.3) * g.range(0.82, 0.98), waist = g.range(0.5, 0.66), hood = g.range(0.42, 0.52), gap = g.range(0.42, 0.6), bend = g.range(0.05, 0.1), thick = 0.016, top = 0.985;
    const half = (t: number) => wide * (lerp(1, waist, smooth(0, 0.42, t)) + (0.92 - waist) * Math.exp(-(((t - 0.62) / 0.13) ** 2)) * 0.8) * lerp(1, hood / Math.max(0.3, waist), smooth(0.68, 0.84, t)) * Math.sqrt(Math.max(0.0004, 1 - smooth(0.84, 1.02, t) ** 2)), axis = (t: number): [number, number] => [-0.02 - 0.07 * smooth(0.6, 1, t), bend * Math.sin(t * 2.6) ** 2 * lerp(0.8, 1.2, smooth(0.45, 0.75, t))];
    const lip = (t: number) => Math.PI * (1 - gap * (0.72 + 0.4 * Math.exp(-(((t - 0.6) / 0.2) ** 2)) - 0.5 * smooth(0.18, 0, t)) * (1 - 0.35 * smooth(0.82, 1, t))), wall = (d: number): Skin => (u, v) => { const t = u * top, a = lerp(-lip(t), lip(t), v), r = Math.max(0.002, half(t) - d), [ax, ay] = axis(t), q = 0.03 * Math.sin(a * 2 + t * 5) * (1 - t); return at_(ax + Math.cos(a) * r * (0.72 + q), ay + Math.sin(a) * r, t); };
    const core = (u: number): V3 => { const t = u * top, [ax, ay] = axis(t); return at_(ax, ay, t); }, outer = wall(0), inner = wall(thick);
    skin(b, m, 90, 72, outer, core, () => 1, layer); skin(b, m, 90, 72, inner, outer, (_, v) => 0.4 + 0.5 * Math.abs(v * 2 - 1) ** 2, layer);
    for (const v of [0, 1]) skin(b, m, 90, 4, (u, w) => { const p = outer(u, v), q = inner(u, v), k = Math.sin(w * Math.PI) * 0.006, o = core(u); const d = unit([p[0] - o[0] - 0.5, 0, 0]); return [lerp(p[0], q[0], w) + d[0] * k, lerp(p[1], q[1], w), lerp(p[2], q[2], w)]; }, (u) => lerp3(outer(u, v ? 0.94 : 0.06), inner(u, v ? 0.94 : 0.06)), () => 1, layer);
    // Inside it a smooth body with a bowed head, and the child held high against her.
    const body = (t: number) => half(t) * 0.62 * smooth(0.81, 0.69, t) + 0.026 * smooth(0.86, 0.82, t); skin(b, m, 72, 40, (u, v) => { const t = u * 0.86, a = v * 2 * Math.PI, [ax, ay] = axis(t), r = body(t); return at_(ax - 0.012 + Math.cos(a) * r * 0.75, ay + Math.sin(a) * r, t); }, (u) => core(Math.max(0, u * 0.86 / top - 0.14)), () => 0.7, layer);
    const head = axis(0.845), k = h * 0.062, child = axis(0.55); /* In bronze, the heads and the child are left bright. */ pebble(b, m, at_(head[0] - 0.035, head[1] + 0.008, 0.835), [k * 0.82, k * 0.76, k * 1.12], -side * 0.24, -0.2);
    const cx = child[0] - half(0.55) * 0.6, cy = child[1] + half(0.55) * 0.12; pebble(b, m, at_(cx, cy, 0.525), [0.055, 0.052, h * 0.082], side * 0.32, -0.1, 0.25); pebble(b, m, at_(cx - 0.02, cy - 0.04, 0.64), [0.036, 0.034, 0.042], side * 0.3, -0.25);
    return form;
  }
  if (form === 'sheets') {
    // Two sheets, each cut to a long leaf and bent once. The tall one leans over, and the small one stands in its shelter.
    const wide = Math.min(room, 0.3) * g.range(0.62, 0.8), over = g.range(0.1, 0.17), twist = g.range(0.3, 0.7), bow = g.range(0.13, 0.2), sheet = (long: number, w: number, foot: P2, lean: number, turn: number, hollow: number, bent: number, high: number) => {
      // Narrow at the foot, broad at the shoulder, and round at the head, which nods to one side.
      const half = (t: number) => w * (0.4 + 0.6 * smooth(0.0, 0.6, t) - 0.3 * Math.exp(-(((t - high) / 0.055) ** 2)) * smooth(0, 0.1, high)) * lerp(1, 0.62, smooth(high - 0.06, high + 0.05, t)) * Math.sqrt(Math.max(0.0009, 1 - smooth(0.86, 1, t) ** 2.4)), thick = 0.0045;
      const face = (d: number): Skin => (u, v) => { const t = u, s = v * 2 - 1, r = half(t), a = turn * (t - 0.35), c = hollow * r * (s * s - 0.45) - d; return at_(foot[0] - lean * t ** 2.2 * long - Math.cos(a) * c - Math.sin(a) * s * r, foot[1] + bent * (t ** 2.6 - 0.35 * Math.sin(Math.PI * t)) + Math.cos(a) * s * r - Math.sin(a) * c, t * long); };
      const f = face(-thick), k = face(thick), behind = (o: number) => (u: number, v: number): V3 => { const p = face(0)(u, v); return [p[0] + o, p[1], p[2]]; };
      skin(b, m, 80, 30, f, behind(0.2), () => 0.95, layer); skin(b, m, 80, 30, k, behind(-0.2), () => 0.95, layer);
      for (const e of [0, 1]) skin(b, m, 80, 3, (u, w) => { const p = f(u, e), q = k(u, e); return [lerp(p[0], q[0], w), lerp(p[1], q[1], w) + side * (e ? 1 : -1) * 0.003 * Math.sin(w * Math.PI), lerp(p[2], q[2], w)]; }, (u) => face(0)(u, 0.5), () => 1, layer);
    };
    sheet(0.985, wide, [0.05, -0.09], over, twist, 0.6, bow, 0.78); sheet(g.range(0.42, 0.5), wide * 0.52, [-0.07, 0.09], over * 0.4, -twist * 0.8, 0.5, -0.05, 0.72);
    return form;
  }
  // Stones: one long one for her, with another for her head, and a small one that rests in the hollow between them.
  const w = Math.min(room, 0.3) * g.range(0.62, 0.76), lean = side * g.range(0.05, 0.12), headed = g.range(0.115, 0.135) * h;
  pebble(b, m, at_(0, -0.02, 0.33), [w * 0.72, w * 0.95, h * 0.33], lean, 0, 0.34); pebble(b, m, at_(-0.01, -0.035, 0.6), [w * 0.58, w * 0.8, h * 0.21], -lean * 2, -0.08, -0.1); pebble(b, m, at_(-0.03, -0.005, 0.84), [headed * 0.62, headed * 0.6, headed * 0.86], -side * g.range(0.25, 0.4), -0.2, 0.12);
  pebble(b, m, at_(-w * 0.55, 0.06, 0.55), [w * 0.42, w * 0.44, h * 0.105], side * g.range(0.5, 0.8), 0, 0.3); pebble(b, m, at_(-w * 0.62, 0.02, 0.675), [w * 0.29, w * 0.28, w * 0.34], side * 0.3, -0.1, 0.1);
  return form;
}
