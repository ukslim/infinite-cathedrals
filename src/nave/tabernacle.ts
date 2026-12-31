/**
 * Ornament that later medieval masons made out of itself: a niche has a canopy, the canopy has gables and pinnacles, each of those has crockets up its
 * edges and a finial on top, and the canopy may carry a smaller canopy. Everything stands against a wall in the plane x = 0 that faces -x, with y along it.
 */
import type { V3 } from '../capital';
import { Builder, cross, dot, lerp, M, sub, unit, type Material } from '../geometry/mesh';
import type { Profile } from '../geometry/profile';
import { frame, tube } from './memorials';
import { foiled, trefoil } from './parts';
import { SLIM } from './profiles';

type P2 = [number, number];
const plus = (a: V3, ...more: [V3, number][]): V3 => { const r: V3 = [...a]; for (const [v, k] of more) for (let i = 0; i < 3; i++) r[i] += v[i] * k; return r; };
export const scaled = (p: Profile, k: number): Profile => p.map((run) => run.map((q) => ({ ...q, p: [q.p[0] * k, q.p[1] * k] as P2, along: q.along * k })));
/** A profile of straight pieces, listed upwards, with the stone on the left. */
export const flat = (pts: P2[], open = 1): Profile => pts.slice(1).map((q, i) => { const p = pts[i], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, n: P2 = [dy / l, -dx / l]; return [{ p, n, open, along: p[1] }, { p: q, n, open, along: q[1] }]; });
/** The same for something turned smooth: a curve through the points, without edges. */
export const rounded = (pts: P2[], fine = 4, open = 1): Profile => {
  const at = (i: number) => pts[Math.min(pts.length - 1, Math.max(0, i))], line: P2[] = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < fine; k++) { const t = k / fine, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; line.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)) as P2); } line.push(pts[pts.length - 1]);
  return [line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return { p: [Math.max(0.0005, p[0]), p[1]] as P2, n: [dy / l, -dx / l] as P2, open, along: p[1] }; })];
};
/** Points of a line drawn on the wall, `out` metres in front of it. */
export const onWall = (line: P2[], out = 0): V3[] => line.map(([y, z]) => [-out, y, z]);

/** Carry a moulding along a line in space. Its x runs into the wall, its y across the line. Corners are mitred. */
export function follow(b: Builder, profile: Profile, line: V3[], m: Material = M.dressed, layer?: number) {
  const n = line.length - 1, ring = Math.hypot(...sub(line[0], line[n])) < 1e-6;
  const frames = line.map((p, i) => {
    const t0 = unit(sub(p, line[i ? i - 1 : ring ? n - 1 : 0])), t1 = unit(sub(line[i < n ? i + 1 : ring ? 1 : n], p)), before = i || ring ? t0 : t1, after = i < n || ring ? t1 : t0, t = unit(plus(before, [after, 1])), deep = unit(plus([1, 0, 0], [t, -t[0]])), side = cross(deep, t);
    return { deep, side, wide: Math.min(2.2, 1 / Math.max(0.3, dot(t, after))) };
  });
  const from = b.verts.length;
  b.sweep(profile, n, m, (i, q) => { const { deep, side, wide } = frames[i]; return { p: plus(line[i], [deep, q.p[0]], [side, q.p[1] * wide]), n: unit(plus([0, 0, 0], [deep, q.n[0]], [side, q.n[1]])), u: 0 }; });
  if (layer !== undefined) for (let i = from; i < b.verts.length; i++) b.verts[i].layer = layer;
}
/** A closed lump: rings of points round a line through its middle. Which way it faces is worked out from the points. */
export function lump(b: Builder, rings: number, around: number, m: Material, middle: (t: number) => V3, point: (t: number, a: number) => V3, open: (t: number, a: number) => number, layer?: number) {
  b.grid(rings + 1, around + 1, m, (i, j) => {
    const t = i / rings, a = (j / around) * 2 * Math.PI, e = 0.02, t0 = Math.min(1 - 2 * e, Math.max(e, t)), n = unit(cross(sub(point(t0 + e, a), point(t0 - e, a)), sub(point(t0, a + 0.05), point(t0, a - 0.05)))), out = sub(point(t0, a), middle(t0));
    return { p: point(t, a), n: dot(n, out) < 0 ? [-n[0], -n[1], -n[2]] as V3 : n, u: 0, v: 0, open: open(t, a), layer };
  });
}
/** How big a metre will be in the end, for what is built large and then shrunk: small leaves need fewer points. */
let real = 1;
/** A leaf that swings out from an edge and curls over at the tip. `out` is away from the edge, `up` along it. */
export function crocket(b: Builder, at: V3, out: V3, up: V3, size: number, m: Material = M.dressed, fine = size * real > 0.08 ? 16 : size * real > 0.035 ? 9 : 6) {
  const side = cross(out, up), path = (t: number): P2 => [Math.sin(Math.PI * t * 0.7) * 0.86 - 0.08, 1.12 * Math.max(0, t) ** 1.5], mid = (t: number) => { const [x, z] = path(t); return plus(at, [out, x * size], [up, z * size]); };
  lump(b, fine, fine, m, mid, (t, a) => {
    const [x0, z0] = path(t - 0.02), [x1, z1] = path(t + 0.02), l = Math.hypot(x1 - x0, z1 - z0), tx = (x1 - x0) / l, tz = (z1 - z0) / l, close = Math.sqrt(Math.max(0, 1 - t ** 5)), c = Math.cos(a), s = Math.sin(a);
    const lobes = 1 + (fine < 9 ? 0.25 : 0.45) * Math.cos(6 * Math.PI * t + 0.6), wide = (0.17 + 0.52 * Math.sin(Math.PI * t ** 1.1) ** 0.9 * lobes) * close, thick = (0.13 + 0.25 * Math.sin(Math.PI * t ** 1.7) * (0.5 + 0.5 * lobes)) * close * (1 - (fine < 9 ? 0.2 : 0.42) * Math.exp(-((c / 0.22) ** 2)) - (fine < 9 ? 0 : 0.18) * Math.exp(-(((Math.abs(c) - 0.72) / 0.14) ** 2))); // a groove down the middle of both faces, and one beside each edge
    return plus(mid(t), [side, c * wide * size], [out, tz * s * thick * size], [up, -tx * s * thick * size]);
  }, (_, a) => 0.9 - 0.45 * Math.exp(-((Math.cos(a) / 0.25) ** 2)));
}
/** Four leaves round a stem with a bud on it. */
export function finial(b: Builder, at: V3, size: number, m: Material = M.dressed) {
  const up: V3 = [0, 0, 1], k = size;
  tube(b, [plus(at, [up, -0.2 * k]), plus(at, [up, 1.3 * k])], () => 0.13 * k, m, 6);
  for (const d of [[1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0]] as V3[]) crocket(b, plus(at, [d, 0.06 * k]), d, up, 0.72 * k, m);
  const c = plus(at, [up, 1.45 * k]); lump(b, 6, 8, m, () => c, (t, a) => { const g = Math.PI * t, r = 0.3 * k * Math.sin(g) * (1 - 0.35 * t); return plus(c, [[Math.cos(a), Math.sin(a), 0], r], [up, -Math.cos(g) * 0.42 * k]); }, () => 0.95);
}
/** A slender post set cornerwise, with a crocketed spire. `half` is from its middle to its sides. */
export function pinnacle(b: Builder, at: V3, half: number, shaft: number, spire: number, m: Material = M.dressed, leaves = 4) {
  const z = shaft, h = half; b.turn(flat([[h, 0], [h, z], [h * 1.4, z + h * 0.35], [h * 1.4, z + h * 0.7], [h * 0.95, z + h * 1.2], [h * 0.16, z + spire]]), at, m, 0, 4);
  for (let i = 1; i <= leaves; i++) { const t = i / (leaves + 0.7), r = lerp(h * 0.95, h * 0.16, t) * Math.SQRT2, up = z + lerp(h * 1.2, spire, t); for (const d of [[1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0]] as V3[]) crocket(b, plus(at, [d, r * 0.85], [[0, 0, 1], up]), d, [0, 0, 1], h * lerp(1.0, 0.6, t), m); }
  finial(b, plus(at, [[0, 0, 1], z + spire]), h * 1.05, m);
}
/** A square flower of four petals, on a wall that looks along `facing`. */
export function flower(b: Builder, at: V3, r: number, facing: V3 = [-1, 0, 0], m: Material = M.dressed, layer?: number, fine = 6) {
  const side = unit(Math.abs(facing[2]) > 0.8 ? [0, 1, 0] : cross(facing, [0, 0, 1])), up = cross(side, facing);
  const point = (q: number, a: number) => { const petal = Math.abs(Math.sin(2 * a)) ** 0.7, R = r * q * (0.86 + 0.34 * petal), h = r * (0.34 * Math.exp(-((q / 0.2) ** 2)) + 0.42 * Math.sin(Math.PI * Math.min(1, q ** 0.85)) * (0.35 + 0.65 * petal) - 0.06 * q); return plus(at, [side, R * Math.cos(a)], [up, R * Math.sin(a)], [facing, h]); };
  b.grid(fine + 1, 17, m, (i, j) => {
    const q = i / fine, a = (j / 16) * 2 * Math.PI, e = 0.03, n = unit(cross(sub(point(q + e, a), point(Math.max(0, q - e), a)), sub(point(Math.max(q, 0.1), a + 0.05), point(Math.max(q, 0.1), a - 0.05))));
    return { p: point(q, a), n: i ? (dot(n, facing) < 0 ? [-n[0], -n[1], -n[2]] as V3 : n) : facing, u: 0, v: 0, open: Math.min(0.95, 0.4 + 0.55 * Math.abs(Math.sin(2 * a)) + (i < 2 ? 0.3 : 0)), layer };
  });
}
/** The flower that stands in rows along the top of late screens: three lobes on a stem, both sides carved. */
function crestFlower(b: Builder, at: V3, size: number, m: Material) {
  const c = plus(at, [[0, 0, 1], size * 0.72]);
  for (const s of [-1, 1]) b.grid(5, 25, m, (i, j) => { const q = i / 4, a = (j / 24) * 2 * Math.PI, r = size * 0.42 * (0.52 + 0.48 * Math.abs(Math.cos(1.5 * (a - Math.PI / 2))) ** 0.7) * q, h = size * 0.13 * Math.sqrt(1 - q ** 4) * (1 - 0.45 * Math.exp(-((q / 0.25) ** 2))); return { p: [c[0] + s * h, c[1] + r * Math.cos(a), c[2] + r * Math.sin(a)], n: unit([s, Math.cos(a) * q ** 3 * 1.4, Math.sin(a) * q ** 3 * 1.4]), u: 0, v: 0, open: 0.6 + 0.35 * q }; });
  tube(b, [at, c], (t) => size * lerp(0.17, 0.08, t), m, 6);
}
/** Leaves standing in a row, large and small in turn, on a level line along y. */
export function cresting(b: Builder, x: number, y0: number, y1: number, z: number, size: number, m: Material = M.dressed) {
  const n = Math.round((y1 - y0) / size / 0.9), step = (y1 - y0) / n; for (let i = 0; i < n; i++) crestFlower(b, [x, y0 + (i + 0.5) * step, z - 0.01], i % 2 ? size * 0.62 : size, m);
}
/** An arch of two curves that swing out and then in again to a tall point: from (-a, 0) up to (0, h) and down. */
export function ogee(a: number, h: number, n = 9): P2[] {
  const curve = (p: P2[], t: number): P2 => { const s = 1 - t, w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]; return [0, 1].map((k) => w[0] * p[0][k] + w[1] * p[1][k] + w[2] * p[2][k] + w[3] * p[3][k]) as P2; };
  const low: P2[] = [[a, 0], [a * 1.02, 0.34 * h], [0.64 * a, 0.5 * h], [0.36 * a, 0.61 * h]], high: P2[] = [[0.36 * a, 0.61 * h], [0.15 * a, 0.69 * h], [0.03 * a, 0.83 * h], [0, h]];
  const half = [...Array.from({ length: n }, (_, i) => curve(low, i / n)), ...Array.from({ length: n + 1 }, (_, i) => curve(high, i / n))];
  return [...half.map(([y, z]): P2 => [-y, z]), ...half.slice(0, -1).reverse()];
}
/** Crockets up both sides of a line that rises to a point in its middle, and a finial there. The line may lean out from the wall. */
export function dress(b: Builder, line: V3[], size: number, count: number, top: number, m: Material = M.dressed) {
  const mid = (line.length - 1) / 2; let total = 0; const far = [0]; for (let i = 1; i <= mid; i++) far.push((total += Math.hypot(...sub(line[i], line[i - 1]))));
  for (let k = 1; k <= count; k++) {
    const d = (total * (k - 0.35)) / (count + 0.25); let i = 1; while (i < mid && far[i] < d) i++; const t = (d - far[i - 1]) / (far[i] - far[i - 1]);
    for (const s of [0, 1]) { const at = (j: number) => line[s ? line.length - 1 - j : j], A = at(i - 1), B = at(i), up = unit(sub(B, A)), away = cross(up, [-1, 0, 0]), out = unit(dot(away, [0, s ? 1 : -1, 0]) < 0 ? [-away[0], -away[1], -away[2]] : away); crocket(b, plus(A, [sub(B, A), t], [out, size * 0.12]), out, up, size, m); }
  }
  finial(b, line[mid], top, m);
}

/** One side of a canopy whose sides are a metre from its middle: an arch with cusps, a crocketed gable, panels and little battlements. */
const HALF = Math.tan(Math.PI / 8), HEAD = 1.95;
function canopySide(plain: boolean): Builder {
  const u = new Builder(), h = HALF, arch = ogee(h * 0.88, 0.95, 5), top = HEAD, rake = ogee(h * 0.98, 1.15, 5).map(([y, z]): P2 => [y, z + 0.72]);
  follow(u, scaled(SLIM, 0.95), onWall(arch, 0.0)); if (!plain) follow(u, scaled(SLIM, 0.55), onWall(trefoil(0, h * 0.8, 0.12), -0.02));
  u.grid(arch.length + 2, 2, M.dressed, (i, j) => { const e = i === 0 || i === arch.length + 1, [y, z] = e ? [(i ? 1 : -1) * h, 0] : arch[i - 1]; return { p: [0.03, y, j ? top : z], n: [-1, 0, 0], u: 0, v: z, open: j ? 0.9 : 0.75 }; });
  u.grid(arch.length + 2, 2, M.dressed, (i, j) => { const e = i === 0 || i === arch.length + 1, [y, z] = e ? [(i ? 1 : -1) * h, 0] : arch[i - 1]; return { p: [j ? 0.22 : 0.03, y, z], n: [0, 0, -1], u: 0, v: 0, open: 0.6 }; });
  follow(u, scaled(SLIM, 0.75), onWall(rake, 0.06)); dress(u, onWall(rake, 0.07), plain ? 0.15 : 0.19, plain ? 2 : 3, 0.17);
  for (const e of [-1, 1]) follow(u, scaled(SLIM, 0.5), onWall(trefoil(e * h * 0.5, h * 0.42, 1.72).concat([[e * h * 0.5 + h * 0.42, 1.0]]), 0.0)); // panels behind the gable
  u.run(flat([[0, -0.07], [0.07, -0.03], [0.07, 0.05], [0, 0.08]]), [0.03, -h * 1.06, top], [0.03, h * 1.06, top], [-1, 0, 0], [0, 0, 1]);
  for (const e of [-0.66, 0, 0.66]) u.block([-0.03, (e - 0.17) * h, top + 0.06], [0.04, (e + 0.17) * h, top + 0.2], M.dressed);
  return u;
}
/** How tall a canopy is for each metre from its middle to its sides. */
export const CANOPY = 5.1;
/** Height of its little vault at a distance from its middle. The wall behind has to end where the vault does. */
export const vaultOver = (q: number) => 0.02 + 0.42 * Math.sqrt(Math.max(0, 1 - q * q));
/** A canopy in two storeys and a spire. Its middle is on the wall, so half of it shows. Built once at a size of one metre; `size` is what it will be shrunk to. Without its spire it is only the lower storey, for where something stands above. */
export function canopy(size = 0.27, spired = true): Builder {
  real = size; const all = new Builder(), storey = (plain: boolean) => {
    const s = new Builder(), side = canopySide(plain), post = new Builder();
    for (let k = -2; k <= 2; k++) { const a = (k * Math.PI) / 4; s.place(side, k / 2, [-Math.cos(a), -Math.sin(a)]); }
    post.turn(flat([[0.001, -0.42], [0.06, -0.34], [0.085, -0.24], [0.06, -0.16], [0.075, -0.1], [0.075, 0]]), [0, 0, 0], M.dressed, 8); pinnacle(post, [0, 0, 0], 0.072, 1.55, 0.95, M.dressed, plain ? 0 : 2);
    for (let k = -2; k <= 1; k++) { const a = ((k + 0.5) * Math.PI) / 4, r = 1.1; s.place(post, 0, [-Math.cos(a) * r, -Math.sin(a) * r]); }
    s.grid(9, 2, M.dressed, (i, j) => { const a = (i / 8) * 2 * Math.PI + Math.PI / 8; return { p: [Math.cos(a) * 1.05 * j, Math.sin(a) * 1.05 * j, HEAD + 0.06], n: [0, 0, 1], u: 0, v: 0, open: 0.9 }; });
    return s;
  };
  all.place(storey(false), 0);
  // The little vault seen from below: eight cells rising to a flower, with ribs between.
  const at = (q: number, a: number): V3 => [Math.cos(a) * q * 0.99, Math.sin(a) * q * 0.99, vaultOver(q)];
  all.grid(8, 33, M.limned, (i, j) => { const q = i / 7, a = (j / 32) * 2 * Math.PI; return { p: at(q, a), n: unit([-Math.cos(a) * q * 0.8, -Math.sin(a) * q * 0.8, -1]), u: 0, v: 0, open: 0.45 + 0.3 * q, layer: 1 }; });
  for (let k = 0; k < 8; k++) { const a = ((k + 0.5) * Math.PI) / 4; tube(all, Array.from({ length: 7 }, (_, i) => { const p = at(i / 6, a); return [p[0], p[1], p[2] - 0.01] as V3; }), () => 0.032, M.dressed, 6); }
  flower(all, [0, 0, 0.43], 0.17, [0, 0, -1], M.limned, 3);
  if (!spired) { real = 1; return all; }
  const up = 1.86, k = 0.58; real *= k; all.place(storey(true), 0, [0, 0, up], k);
  const z = up + HEAD * k, r = 0.42; all.turn(flat([[r * 1.08, 0], [r * 1.08, 0.12], [r * 0.9, 0.2], [0.05, 1.75]]), [0, 0, z], M.dressed, 0, 8);
  for (let i = 1; i <= 5; i++) { const t = i / 5.8, q = (lerp(r * 0.9, 0.05, t) / Math.cos(Math.PI / 8)) * 0.94; for (let e = 2; e <= 5; e++) { const a = ((e + 0.5) * Math.PI) / 4, d: V3 = [Math.cos(a), Math.sin(a), 0]; crocket(all, [d[0] * q, d[1] * q, z + lerp(0.2, 1.75, t)], d, [0, 0, 1], lerp(0.17, 0.1, t), M.dressed, 6); } }
  finial(all, [0, 0, z + 1.75], 0.17); real = 1;
  return all;
}

/**
 * The older kind: a single ogee arch that nods, leaning out from the wall as it rises and back again to its tip. `a` is half the opening, `h` the height
 * of the arch over its springing at z = 0. Its hollow is the head of the niche, `deep` metres into the wall.
 */
export function nodding(b: Builder, a: number, h: number, nod: number, deep: number, m: Material = M.dressed) {
  const line = ogee(a, h, 12), out = (z: number) => 0.03 + nod * Math.sin(Math.PI * Math.min(1, z / h) ** 0.85), rim = line.map(([y, z]): V3 => [-out(z), y, z]), n = line.length - 1;
  follow(b, scaled(SLIM, 0.62), rim, m);
  const edge = ogee(a + 0.055, h * 1.09, 12).map(([y, z]): V3 => [-out(z / 1.09) - 0.012, y, z]); follow(b, scaled(SLIM, 0.5), edge, m); dress(b, edge, 0.1, 5, 0.125, m);
  // Between the two mouldings, and from the outer one back to the wall.
  const facing = (i: number): V3 => { const t = unit(sub(edge[Math.min(n, i + 1)], edge[Math.max(0, i - 1)])), v = cross(t, [1, 0, 0]); return unit(v[2] < 0 ? [-v[0], -v[1], -v[2]] : v); };
  b.grid(n + 1, 2, m, (i, j) => ({ p: j ? edge[i] : rim[i], n: [-1, 0, 0], u: 0, v: 0, open: 0.6 }));
  b.grid(n + 1, 2, m, (i, j) => { const e = edge[i]; return { p: j ? [0.02, e[1] * 1.02, e[2]] : e, n: facing(i), u: 0, v: 0, open: j ? 0.5 : 0.95 }; });
  // Four cusps, each tipped with a flower.
  const inner = cusped(line, a * 0.42); follow(b, scaled(SLIM, 0.42), inner.map(([y, z]): V3 => [-out(Math.max(0, z)) + 0.02, y, z]), m); for (const k of [9, 19, 41, 51]) flower(b, [-out(inner[k][1]) - 0.004, ...inner[k]], 0.026, [-1, 0, 0], m, undefined, 4);
  // Inside, the head closes over the niche like half a shell, painted blue, with ribs.
  const shell = (i: number, q: number): V3 => { const [y, z] = line[i], g = (q * Math.PI) / 2; return [lerp(-out(z), deep * 1.12 * Math.sqrt(Math.max(0, 1 - (y / a) ** 2)), Math.sin(g)), y * lerp(1, 0.96, q), z * lerp(1, 0.72, 1 - Math.cos(g))]; };
  b.grid(n + 1, 7, M.limned, (i, j) => { const q = j / 6, p = shell(i, q); return { p, n: unit([-0.35 - 0.6 * q, -line[i][0] * 1.5, -0.75]), u: 0, v: 0, open: 0.7 - 0.35 * q, layer: 1 }; });
  for (const i of [4, 9, 15, 20].map((k) => Math.round((k / 24) * n))) tube(b, Array.from({ length: 6 }, (_, k) => plus(shell(i, k / 5), [[0, 0, -1], 0.004])), () => 0.011, m, 6);
}
/** The inner line of an arch with cusps: it follows the arch, and four times comes away from it to a point. */
export const cusped = (line: P2[], reach: number): P2[] => { const mid = (line.length - 1) / 2, at = (u: number): P2 => { const i = Math.min(line.length - 2, Math.floor(u)), f = u - i; return [lerp(line[i][0], line[i + 1][0], f), lerp(line[i][1], line[i + 1][1], f)]; }, N = 60; return Array.from({ length: N + 1 }, (_, k): P2 => { const u = (k / N) * (line.length - 1), t = 1 - Math.abs(u / mid - 1), far = [0.3, 0.62].reduce((m, c, i) => Math.max(m, (i ? 0.72 : 1) * Math.max(0, 1 - Math.abs(t - c) / 0.16) ** 1.7), 0) * reach, p = at(u), a = at(Math.max(0, u - 0.4)), b = at(Math.min(line.length - 1, u + 0.4)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] + ((b[1] - a[1]) / l) * far, p[1] - ((b[0] - a[0]) / l) * far]; }); };

/** A niche's hollow, from its floor at z0 to z1: five upright faces with a rib where they meet, painted. */
export function hollow(b: Builder, y: number, a: number, deep: number, z0: number, z1: number, layer: number) {
  const at = (k: number): P2 => { const g = (k / 5) * Math.PI; return [deep * Math.sin(g) ** 0.8, y - a * Math.cos(g)]; }, mid: P2 = [0, y];
  for (let k = 0; k < 5; k++) {
    const p = at(k), q = at(k + 1), n = unit([-(q[1] - p[1]), q[0] - p[0], 0]), face: V3 = n[0] * (mid[0] - p[0]) + n[1] * (mid[1] - p[1]) < 0 ? [-n[0], -n[1], 0] : n;
    b.grid(2, 5, M.limned, (i, j) => { const z = lerp(z0, z1, j / 4); return { p: [(i ? q : p)[0], (i ? q : p)[1], z], n: face, u: (k + i) / 5 + 1, v: z, open: 0.62, layer }; });
    if (k) tube(b, [[p[0] - 0.004, p[1], z0], [p[0] - 0.004, p[1], z1]], () => 0.013, M.dressed, 6);
  }
  b.grid(6, 2, M.dressed, (k, j) => { const p = at(k); return { p: j ? [p[0], p[1], z0] : [-0.02, y, z0], n: [0, 0, 1], u: 0, v: 0, open: 0.7 }; });
}
/** A stand for a figure, swelling out from the wall over a ring of leaves. Its top is at z = 0. */
export function pedestal(b: Builder, at: V3, r: number) {
  b.turn(flat([[r * 0.1, -r * 1.9], [r * 0.4, -r * 1.65], [r * 0.34, -r * 1.5], [r * 0.5, -r * 1.1], [r * 0.95, -r * 0.55], [r * 1.05, -r * 0.5], [r * 1.05, -r * 0.3], [r * 0.9, -r * 0.2], [r * 0.9, 0], [0.001, 0]]), at, M.dressed, 0, 8);
  for (let i = 0; i < 5; i++) { const a = Math.PI * (0.5 + (i + 0.5) / 5), d: V3 = [Math.cos(a), Math.sin(a), 0]; crocket(b, plus(at, [d, r * 0.42], [[0, 0, 1], -r * 1.25]), d, [0, 0, 1], r * 0.62); }
}
/** A slim buttress in three steps with a pinnacle on it, set against the wall. */
export function buttress(b: Builder, y: number, foot: number, steps: [number, number], top: number, tip: number) {
  const w = 0.05; frame(b, flat([[0.03, foot], [0.03, steps[0]], [0.0, steps[0] + 0.1], [0.0, steps[1]], [-0.016, steps[1] + 0.09], [-0.016, top]]), [0, y, 0], 0.15, w, M.dressed);
  for (const [x, z0, z1] of [[0.183, foot + 0.12, steps[0] - 0.08], [0.153, steps[0] + 0.2, steps[1] - 0.1]]) follow(b, scaled(SLIM, 0.22), onWall([[y - 0.028, z0], ...trefoil(y, 0.03, z1 - 0.05), [y + 0.028, z0], [y - 0.028, z0]], x)); // a little panel on each face
  const g = ogee(w * 1.15, 0.2, 4).map(([s, z]): V3 => [-0.155, y + s, z + steps[1] - 0.1]); follow(b, scaled(SLIM, 0.28), g); dress(b, g, 0.035, 2, 0.04);
  pinnacle(b, [-0.085, y, top - 0.01], 0.042, (tip - top) * 0.42, (tip - top) * 0.5, M.dressed, 5);
}
/** A wheel of four foils in a sunk square, for the foot of a wall. */
export function wheel(b: Builder, y: number, z: number, r: number) {
  const c: P2 = [y, z]; follow(b, scaled(SLIM, 0.5), onWall(Array.from({ length: 37 }, (_, i): P2 => { const a = (i / 36) * 2 * Math.PI; return [y + Math.cos(a) * r, z + Math.sin(a) * r]; }))); follow(b, scaled(SLIM, 0.36), onWall(foiled(c, r * 0.98, 4, Math.PI / 4), -0.008));
  for (const a of [0, 1, 2, 3]) { const g = ((a + 0.5) * Math.PI) / 2; flower(b, [0.022, y + Math.cos(g) * r * 1.2, z + Math.sin(g) * r * 1.2], r * 0.14, [-1, 0, 0], M.dressed, undefined, 4); }
}
