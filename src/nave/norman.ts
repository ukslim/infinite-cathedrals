/**
 * The walls of a Norman hall, after the chapter house at Bristol (about 1160), where nothing was left plain: over the seats a row of round arches that cross one another,
 * on shafts by turns smooth and twisted, and above that the whole wall woven like a basket, or cut in zigzags. Everything is drawn against a wall at x = 0 that faces -x.
 */
import type { V3 } from '../capital';
import { type Arch, Builder, crownOf, heightAt, lerp, M, unit, cross, sub } from '../geometry/mesh';
import type { Hall } from './plan';
import { chevron, nookShaft, plainCapital } from './parts';
import { base as baseOf, splay, string } from './profiles';
import { scaled } from './tabernacle';
import type { Curve } from './vaults';

type P2 = [number, number];
const TAU = 2 * Math.PI, range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Heights, for a wall whose seats end at `line`: the foot of the shafts, where the arches stand on them, and where the pattern begins. */
export const LEVELS = (line: number) => ({ foot: line + 0.11, cap: line + 1.2, top: line + 1.98 });

/** A column with a spiral cut in it, or a plain one, from z0 to z1. */
export function pillar(b: Builder, x: number, y: number, r: number, z0: number, z1: number, m = M.dressed as Parameters<Builder['shaft']>[3], twist = 0) {
  if (!twist) { b.shaft([x, y, z0], r, z1, m, 20); return; }
  const N = r > 0.2 ? 110 : 40, K = r > 0.2 ? 72 : 24; b.grid(N + 1, K + 1, m, (i, j) => { const t = i / N, a = (j / K) * TAU, w = 4 * a + twist * TAU * t, q = r * (1 - 0.14 * (0.5 - 0.5 * Math.cos(w)) ** 2), d = 0.35 * Math.sin(w) * (0.5 - 0.5 * Math.cos(w)); return { p: [x + Math.cos(a) * q, y + Math.sin(a) * q, lerp(z0, z1, t)], n: unit([Math.cos(a) - Math.sin(a) * d * 2, Math.sin(a) + Math.cos(a) * d * 2, d * 0.5]), u: 0, v: 0, open: 0.6 + 0.4 * (0.5 + 0.5 * Math.cos(w)) }; });
}
/** Two strands wound into a rope, level along the wall. */
function rope(b: Builder, y0: number, y1: number, z: number, r: number, x: number) {
  const strands = Math.round((y1 - y0) / 0.11), N = strands * 6, K = 10; b.grid(N + 1, K + 1, M.dressed, (i, j) => {
    const t = i / N, f = (j / K) * TAU, h = (strands * TAU * t) / 2 + f / 2 + 0.3, w = Math.abs(Math.sin(h)), q = r * (0.74 + 0.3 * w ** 0.7), dip = 0.55 * Math.cos(h) * Math.sign(Math.sin(h)), out = Math.cos(f), up = Math.sin(f);
    return { p: [x - out * q, lerp(y0, y1, t), z + up * q], n: unit([-out, -dip, up]), u: 0, v: 0, open: 0.35 + 0.6 * w };
  });
}
/** Across a band of `rolls` rolls: how far each point is from its middle, and how far it stands out. */
const rollsOf = (rolls: number, r: number, fine = 5) => range(rolls * fine + 1).map((i) => { const f = (i % fine) / fine - 0.5, up = i % fine ? Math.sqrt(1 - (2 * f) ** 2) : 0; return { w: (i / fine - rolls / 2) * 2.3 * r, up: up * r * 1.15, open: 0.4 + 0.6 * up }; });
/** A band of rolls along a smooth line on the wall, `out` metres from it at each point. */
function band(b: Builder, line: P2[], rolls: number, r: number, out: (i: number) => number) {
  const across = rollsOf(rolls, r), last = line.length - 1, sides = line.map((_, i): P2 => { const a = line[Math.max(0, i - 1)], c = line[Math.min(last, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]; });
  const point = (i: number, j: number): V3 => { const { w, up } = across[j]; return [-out(i) - up, line[i][0] + sides[i][0] * w, line[i][1] + sides[i][1] * w]; };
  b.grid(line.length, across.length, M.dressed, (i, j) => { const n = unit(cross(sub(point(Math.min(last, i + 1), j), point(Math.max(0, i - 1), j)), sub(point(i, Math.min(across.length - 1, j + 1)), point(i, Math.max(0, j - 1))))); return { p: point(i, j), n: n[0] > 0 ? [-n[0], -n[1], -n[2]] : n, u: 0, v: 0, open: across[j].open }; });
}
/** The stretches of a line that lie inside a shape, cut off just where they leave it. `at` takes metres along it. */
function stretches(at: (t: number) => P2, t0: number, t1: number, step: number, inside: (q: P2) => boolean): number[][] {
  const found: number[][] = [], n = Math.ceil((t1 - t0) / step), edge = (a: number, c: number) => { for (let k = 0; k < 9; k++) { const m = (a + c) / 2; if (inside(at(m)) === inside(at(a))) a = m; else c = m; } return (a + c) / 2; }; let now: number[] | undefined;
  for (let i = 0; i <= n; i++) { const t = t0 + i * step, here = inside(at(t)), was = t - step; if (here) { if (!now) { found.push((now = [])); if (i) now.push(edge(was, t)); } now.push(t); } else if (now) { now.push(edge(was, t)); now = undefined; } }
  return found.filter((q) => q[q.length - 1] - q[0] > step * 0.6);
}
/** Bands of two rolls, woven over and under one another. */
function woven(b: Builder, half: number, z0: number, z1: number, pitch: number, inside: (q: P2) => boolean) {
  const k = pitch * Math.SQRT2, n = Math.ceil((half + z1 - z0) / k) + 1, long = (z1 - z0) / k;
  // Two families of slanting lines. Along each, the other family crosses at every whole number.
  for (const s of [-1, 1]) for (let i = -n; i <= n; i++) { const at = (t: number): P2 => [s * (i + t) * k, z0 + (t) * k]; for (const q of stretches(at, 0, long, 0.125, inside)) { const line = q.map(at); band(b, line, 2, pitch * 0.14, (j) => 0.012 + 0.017 * (1 + s * Math.cos(Math.PI * (i + 2 * q[j])))); } }
}
/** Level rows of zigzag, one over another, each a row of two rolls. */
function zigzags(b: Builder, half: number, z0: number, z1: number, inside: (q: P2) => boolean) {
  const r = 0.021, tall = 0.085, wide = 0.15, row = 0.125, across = rollsOf(2, r), K = Math.ceil(half / wide);
  for (let z = z0 + tall / 2 + 0.05; z < z1; z += row) for (let k = -K; k < K; k++) {
    const A: P2 = [k * wide, z + (k % 2 ? tall : -tall) / 2], B: P2 = [(k + 1) * wide, z + (k % 2 ? -tall : tall) / 2]; if (!inside(A) || !inside(B)) continue;
    const along: V3 = [0, B[0] - A[0], B[1] - A[1]], point = (i: number, j: number): V3 => { const q = i ? B : A; return [-across[j].up, q[0], q[1] + across[j].w]; };
    b.grid(2, across.length, M.dressed, (i, j) => { const n = unit(cross(along, sub(point(i, Math.min(across.length - 1, j + 1)), point(i, Math.max(0, j - 1))))); return { p: point(i, j), n: n[0] > 0 ? [-n[0], -n[1], -n[2]] : n, u: 0, v: 0, open: across[j].open }; });
  }
}
/** Round arches that cross, from y0 to y1, each from one shaft to the next but one. At the ends half arches run into whatever is there; or they `meet` those of the next bay, whose first shaft is then the last of this one; or only `whole` ones are made. */
export function crossed(b: Builder, y0: number, y1: number, { foot, cap }: ReturnType<typeof LEVELS>, ends: 'cut' | 'meet' | 'whole' = 'cut') {
  const n = ends === 'meet' ? 2 * Math.round((y1 - y0) / 1.1) : Math.max(2, Math.round((y1 - y0) / 0.56)), q = (y1 - y0) / n, r = 0.05, x = -0.085;
  for (const i of range(ends === 'meet' ? n : n + 1)) { const y = y0 + i * q; b.turn(baseOf(r, 0.5), [x, y, foot - 0.06], M.dressed, 20); b.block([x - 0.1, y - 0.1, foot - 0.2], [0.01, y + 0.1, foot - 0.05], M.dressed); pillar(b, x, y, r, foot + 0.1, cap - 0.17, M.dressed, i % 2 ? (i % 4 > 1 ? 2.5 : -2.5) : 0); plainCapital(b, 'norman', [x, y, cap - 0.17], r, 0.17); }
  // Each goes over the one on its left and under the one on its right.
  for (const i of range(n + 1)) { if (ends === 'whole' && (!i || i === n)) continue; const at = (t: number): P2 => { const a = Math.PI * (1 - t); return [y0 + i * q + Math.cos(a) * q, cap + Math.sin(a) * q]; }; for (const s of stretches(at, 0, 1, 1 / 24, ([y]) => y > y0 - 0.03 && y < y1 + 0.03)) band(b, s.map(at), 3, 0.021, (j) => 0.022 + 0.024 * (1 + Math.max(-1, Math.min(1, (0.5 - s[j]) * 6)))); }
}
/** A wall `half` metres each way, from the seats up: `rise` is the arch that the vault makes on it, and `w` its window, if it has one. */
export function normanWall(b: Builder, l: Pick<Hall, 'ridge' | 'deep'>, half: number, line: number, rise: Arch, w: Arch | undefined, sill: number, pattern: 'woven' | 'zigzag', clear: number) {
  const at = LEVELS(line), top = l.ridge + 0.28, out = 0.42, ring = out + 0.2, low = w && sill < at.top; b.wear = 0.2;
  b.wall(0, -1, -half, half, line - 0.05, top, w ? [{ y: 0, arch: w, out, sill }] : []);
  b.run(scaled(string, 2.1), [0, -half, line + 0.17], [0, half, line + 0.17], [-1, 0, 0], [0, 0, 1]); rope(b, -half, half, line - 0.1, 0.05, -0.025);
  // A great window comes down between the arches; a small one has the whole row under it.
  const spans: P2[] = low ? [[-half + clear, -w.a - ring - 0.07], [w.a + ring + 0.07, half - clear]] : [[-half + clear, half - clear]];
  for (const [y0, y1] of spans) { crossed(b, y0, y1, at); b.run(string, [0, y0 - 0.06, at.top - 0.02], [0, y1 + 0.06, at.top - 0.02], [-1, 0, 0], [0, 0, 1]); }
  const inside = ([y, z]: P2) => z >= at.top && Math.abs(y) < rise.a - 0.02 && z < heightAt(rise, y) - 0.03 && !(w && Math.abs(y) < w.a + ring && z > sill - 0.27 && (z < w.spring || z < heightAt(w, y, ring)));
  if (pattern === 'woven') woven(b, half, at.top, crownOf(rise), 0.27, inside); else zigzags(b, half, at.top, crownOf(rise), inside);
  if (w) {
    b.arch(splay(l.deep, 0.3), w, 0, 1, 0, M.dressed, sill); b.grid(2, 2, M.dressed, (i, j) => ({ p: [i ? l.deep + 0.03 : 0, (j ? 1 : -1) * (w.a + out), sill + (i ? 0.22 : -0.02)], n: unit([-0.4, 0, 1]), u: i, v: j, open: 0.9 }));
    chevron(b, w, 0, 0, out + 0.1, 0.1, 0.027, 2); const e = w.a + out + 0.24; b.run(scaled(string, 1.5), [0, -e, sill + 0.05], [0, e, sill + 0.05], [-1, 0, 0], [0, 0, 1]); for (const s of [-1, 1]) { nookShaft(b, -0.02, s * (w.a + out + 0.1), sill + 0.01, w.spring, 0.05); b.rect([0.02, s * e, sill - 0.13], [-0.16, 0, 0], [0, 0, 0.13], [0, s, 0], M.dressed); }
  }
  b.wear = 0;
}
/** Zigzags along the under side of a rib that hangs `deep` metres down. */
export function toothed(b: Builder, c: Curve, deep: number, wide = 0.13) {
  const n = Math.round(c.length / 0.15), across = rollsOf(2, 0.034), side = unit(cross(c.up(0), [0, 0, 1]));
  const point = (k: number, j: number): V3 => { const t = Math.min(0.9999, Math.max(0.0001, k / n + across[j].w / c.length)), o = c.at(t), u = c.up(t), s = k % 2 ? wide : -wide, d = -deep + 0.004 - across[j].up; return [0, 1, 2].map((i) => o[i] + side[i] * s + u[i] * d) as V3; };
  for (let k = 1; k < n - 1; k++) b.grid(2, across.length, M.dressed, (i, j) => { const u = c.up((k + i) / n), a = unit(cross(sub(point(k + 1, j), point(k, j)), sub(point(k + i, Math.min(across.length - 1, j + 1)), point(k + i, Math.max(0, j - 1))))), s = a[0] * u[0] + a[1] * u[1] + a[2] * u[2] > 0 ? -1 : 1; return { p: point(k + i, j), n: [s * a[0], s * a[1], s * a[2]], u: 0, v: 0, open: across[j].open }; });
}
