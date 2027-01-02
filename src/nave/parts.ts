/** Pieces that change with the style: piers, plain capitals, tracery, and ornament that is repeated and not carved one by one. */
import type { V3 } from '../capital';
import { box, circle, cut, join, trace, type Profile, type Shape } from '../geometry/profile';
import { type Arch, Builder, cross, crownOf, heightAt, lerp, M, onArch, sub, unit, type Material } from '../geometry/mesh';
import type { Style } from './history';
import { frame } from './memorials';
import { CUSP, TRACERY } from './profiles';
import type { Bars } from './plan';

// ---- capitals

/** Square slab with its lower edge cut away. Profile x is distance out from a square, y is height. */
const abacus = (h: number): Profile => trace((x, y) => Math.max(x, -y, y - h, (x - y + h * 0.42) * 0.707), -0.09, -0.01, 0.02, h + 0.01, 0.004, 0.0004);
/** From round below to square above, as if a cushion had been pressed between them. With `cones`, its faces are fluted into that many. */
export function cushion(b: Builder, at: V3, r: number, half: number, high: number, m: Material, cones = 0) {
  const N = cones ? cones * 10 : 12, T = cones ? 16 : 12, side = 1.004 * half, soft = cones ? 0.05 * half : 1e-6, least = (a: number, b: number) => { const h = Math.max(0, soft - Math.abs(a - b)) / soft; return Math.min(a, b) - h * h * soft * 0.25; }; // no hard crease, where triangles would disagree with their normals
  for (let f = 0; f < 4; f++) {
    const turn = (f * Math.PI) / 2, c = Math.cos(turn), s = Math.sin(turn);
    const p = (i: number, t: number): V3 => { const g = lerp(-Math.PI / 4, Math.PI / 4, i / N), flat = side / Math.cos(g), u = Math.tan(g), swell = cones ? 0.2 * r * Math.abs(Math.sin((u + 1) * 0.5 * cones * Math.PI)) * Math.sin(Math.PI * Math.min(1, t * 1.15)) : 0, q = least(flat, r + (half * 1.42 - r) * (cones ? t ** 1.15 : Math.sin((t * Math.PI) / 2) ** 0.9) + swell), x = Math.cos(g) * q, y = Math.sin(g) * q; return [at[0] + c * x - s * y, at[1] + s * x + c * y, at[2] + t * high]; };
    b.grid(N + 1, T + 1, m, (i, j) => { const t = j / T, e = cones ? 0.4 : 0.02, a = sub(p(Math.min(N, i + e), t), p(Math.max(0, i - e), t)), dt = cones ? 0.4 / T : e, d = sub(p(i, Math.min(1, t + dt)), p(i, Math.max(0, t - dt))); return { p: p(i, t), n: unit(cross(a, d)), u: 0, v: t * high, open: cones ? 0.35 + 0.65 * Math.abs(Math.sin((Math.tan(lerp(-Math.PI / 4, Math.PI / 4, i / N)) + 1) * 0.5 * cones * Math.PI)) ** 0.6 : 0.75 + 0.25 * (1 - t) }; });
  }
  b.turn(trace(circle(r + 0.004, 0, 0.1 * r + 0.012), r - 0.01, -0.1, r + 0.2, 0.1, 0.004, 0.0004), at, m, 40);
}
/** Capital of a single shaft of radius r, `high` tall with its slab. Early English ones are carved leaf by leaf instead: see `carvings.ts`. */
export function plainCapital(b: Builder, style: Style, at: V3, r: number, high: number, m: Material = M.dressed) {
  if (style === 'norman') { const half = r * 1.5; cushion(b, at, r, half, high * 0.66, m); frame(b, abacus(high * 0.34), [at[0], at[1], at[2] + high * 0.66], half * 1.14, half * 1.14, m); return; }
  const k = high / 0.22, bell: Shape = (x, y) => (x - r - 0.05 * k * (Math.max(0, y) / (0.13 * k)) ** 2.4) * 0.8;
  if (style === 'perp') { b.turn(trace(join((x, y) => Math.max(bell(x, y), y - 0.13 * k), box(-1, 0.125 * k, r + 0.05 * k, 0.155 * k), (x, y) => Math.max(x - r - 0.07 * k, 0.15 * k - y, y - high, (x - r - 0.05 * k - (y - 0.15 * k)) * 0.707), circle(r, 0.012, 0.018 * k)), r - 0.01, -0.03, r + 0.12 * k, high + 0.01, 0.003, 0.0003), at, m, 0, 8); return; }
  b.turn(trace(join((x, y) => Math.max(bell(x, y), y - 0.13 * k), circle(r + 0.002, 0.004, 0.017 * k), circle(r + 0.048 * k, 0.137 * k, 0.017 * k), box(-1, 0.13 * k, r + 0.055 * k, high - 0.001), circle(r + 0.06 * k, 0.178 * k, 0.026 * k)), r - 0.01, -0.03, r + 0.14 * k, high + 0.01, 0.003, 0.0003), at, m, 32);
}

// ---- piers

interface Shaft { x: number; y: number; r: number }
/** The section of a pier made of many shafts, `size` from its middle to the outermost. */
function sectionOf(style: Style, size: number): { shape: Shape; shafts: Shaft[]; /** The outline with its deep hollows filled, for mouldings to follow. */ filled?: Shape } {
  const shafts: Shaft[] = [], k = size / 0.7, put = (x: number, y: number, r: number) => { for (const [a, b] of [[x, y], [-y, x], [-x, -y], [y, -x]]) shafts.push({ x: a, y: b, r }); }, round = () => shafts.map((s) => circle(s.x, s.y, s.r));
  if (style === 'norman') {
    // A stepped square with half-round shafts on its faces and in its angles.
    const a = 0.42 * k, c = 0.56 * k; put(c, 0, 0.14 * k); put(c * 0.92, 0.3 * k, 0.075 * k); put(c * 0.92, -0.3 * k, 0.075 * k); put(a * 1.02, a * 1.02, 0.1 * k);
    return { shafts, shape: join(box(-c, -0.36 * k, c, 0.36 * k), box(-0.36 * k, -c, 0.36 * k, c), box(-a, -a, a, a), ...round()) };
  }
  if (style === 'perp') {
    put(0.6 * k, 0, 0.1 * k); put(0.335 * k, 0.335 * k, 0.06 * k); // these must overlap the body, or mouldings cannot follow the outline
    const body: Shape = (x, y) => (Math.abs(x) + Math.abs(y) - 0.63 * k) * 0.707, hollow = [1, -1].flatMap((s) => [1, -1].flatMap((t) => [circle(s * 0.5 * k, t * 0.21 * k, 0.095 * k), circle(s * 0.21 * k, t * 0.5 * k, 0.095 * k)]));
    return { shafts, shape: join(cut(body, ...hollow), ...round()), filled: join(body, ...round()) };
  }
  // Sixteen shafts set in a diamond, as at Exeter.
  for (let i = 0; i < 4; i++) { const t = i / 4, d = 0.59 * k; put(lerp(d, 0, t), lerp(0, d, t), (i ? 0.088 : 0.11) * k); }
  return { shafts, shape: join((x, y) => (Math.abs(x) + Math.abs(y) - 0.55 * k) * 0.707, ...round()) };
}
/** A pier whose shafts are all of a piece with it. Its mouldings follow its outline. */
export function clustered(b: Builder, style: Style, c: V3, size: number, top: number, high: number, marble: boolean) {
  const { shape, shafts, filled } = sectionOf(style, size), around = filled ?? shape, inside = filled ? 0.16 * (size / 0.7) : 0.004, k = size / 0.7, foot = style === 'perp' ? 0.72 : 0.5, z = top - high, m = marble ? M.marble : M.dressed;
  const outline = trace(shape, -size * 1.3, -size * 1.3, size * 1.3, size * 1.3, 0.008 * k, 0.0006 * k), joints = Math.ceil((z - foot) / 1.2);
  b.sweep(outline, joints, m, (i, q) => ({ p: [c[0] + q.p[0], c[1] + q.p[1], lerp(foot - 0.02, z + 0.02, i / joints)], n: [q.n[0], q.n[1], 0], u: 0 }));
  const base = trace(join(box(-1, -1, 0.16 * k, foot * 0.55), (x, y) => Math.max(x - 0.16 * k, (x - 0.1 * k + (y - foot * 0.55) * 1.4) * 0.58), cut(box(-1, -1, 0.1 * k, foot * 0.8), circle(0.115 * k, foot * 0.78, 0.05 * k)), circle(0.05 * k, foot * 0.84, 0.032 * k), circle(0.012 * k, foot * 0.97, 0.02 * k), box(-1, -1, 0.001, filled ? foot : foot + 0.05)), -inside, 0, 0.3 * k, foot + 0.03, 0.005, 0.0005);
  b.loft(around, base, [c[0], c[1], 0], M.dressed, 144);
  // The top, as a ring that follows the outline and a square inside it.
  lid(b, c, size * 0.45, top - 0.004); b.loft(shape, [[0.08, -0.25 * k].map((d) => ({ p: [d, 0] as P2, n: [0, 1] as P2, open: 1, along: d }))], [c[0], c[1], top - 0.002], M.dressed, 72);
  if (style === 'norman') {
    for (const s of shafts) cushion(b, [c[0] + s.x, c[1] + s.y, z], s.r, s.r * 1.42, high * 0.5, M.dressed);
    b.loft(shape, trace((x, y) => Math.max(x - 0.13 * k, -y, y - high * 0.5, (x - 0.02 * k - y * 1.1) * 0.67), -0.12, -0.01, 0.3 * k, high * 0.5 + 0.01, 0.005, 0.0005), [c[0], c[1], z + high * 0.5], M.dressed, 144); return;
  }
  const t = high / 0.4, d = k ** 0.5;
  const caps = trace(join(box(-1, filled ? 0 : -9, 0, high), circle(0.004, 0.02, 0.024 * d), (x, y) => Math.max(x - 0.002 - 0.09 * d * (Math.max(0, y) / (0.2 * t)) ** 2.2, y - 0.2 * t), circle(0.085 * d, 0.205 * t, 0.022 * d), cut(box(-1, 0.2 * t, 0.11 * d, high), circle(0.12 * d, 0.275 * t, 0.026 * d)), circle(0.1 * d, 0.335 * t, 0.042 * d)), -inside, -0.04, 0.24 * d, high + 0.01, 0.003, 0.0004);
  b.loft(around, caps, [c[0], c[1], z], M.dressed, 176);
}
/** A drum of stone under a square capital, its surface cut in the shader with zigzags, spirals or lozenges: see `incised` in nave.wgsl. `seed` shuffles them. */
export function drum(b: Builder, c: V3, r: number, top: number, high: number, seed: number) {
  const [x, y] = c, foot = 0.42, half = r * 1.07, z = top - high;
  frame(b, trace((u, v) => Math.max(u, v - 0.2, (u + v - 0.17) * 0.707), -0.2, 0, 0.02, 0.21, 0.004, 0.0004), [x, y, 0], r * 1.24, r * 1.24, M.dressed);
  b.turn(trace(join(box(-1, -1, r + 0.004, 1), box(-1, -1, r + 0.1, 0.2), circle(r + 0.075, 0.255, 0.06), circle(r + 0.03, 0.35, 0.035)), r - 0.01, 0.18, r + 0.2, foot, 0.005, 0.0005), [x, y, 0], M.dressed, 72);
  const n = 8, rows = Array.from({ length: n + 1 }, (_, i) => ({ p: [r, lerp(foot - 0.02, z, i / n)] as [number, number], n: [1, 0] as [number, number], open: 1, along: lerp(foot, z, i / n) }));
  b.sweep([rows], 72, M.incised, (i, q) => { const a = (i / 72) * 2 * Math.PI; return { p: [x + Math.cos(a) * r, y + Math.sin(a) * r, q.p[1]], n: [Math.cos(a), Math.sin(a), 0], u: i / 72 }; });
  for (let i = b.verts.length - 73 * (n + 1); i < b.verts.length; i++) b.verts[i].layer = seed;
  cushion(b, [x, y, z], r, half, high * 0.72, M.dressed, 6); frame(b, abacus(high * 0.28), [x, y, z + high * 0.72], half * 1.06, half * 1.06, M.dressed); lid(b, c, half * 1.06, top - 0.002);
}
/** Closes the top of a pier, under the arches: nobody sees it, but light would get in. */
const lid = (b: Builder, [x, y]: V3, half: number, z: number) => b.rect([x - half, y - half, z], [2 * half, 0, 0], [0, 2 * half, 0], [0, 0, 1], M.dressed);

/** An eight-sided block on top of a pier, for the feet of four arches: `out` from its middle to its nearest sides, `slant` the greatest sum of x and y. */
export function impost(b: Builder, [x, y]: V3, out: number, slant: number, top: number, high: number) {
  const eight: Shape = (u, v) => Math.max(Math.max(Math.abs(u), Math.abs(v)) - out, (Math.abs(u) + Math.abs(v) - slant) * 0.707);
  b.loft(eight, trace(join(cut(box(-1, 0, 0, high), (u, v) => (v - high * 0.42 - u) * 0.707 - 0), box(-1, 0, -high * 0.42, high), circle(-high * 0.3, high * 0.2, high * 0.16)), -0.6, -0.01, 0.02, high + 0.01, 0.004, 0.0004), [x, y, top - high], M.dressed, 160);
  // Its top, seen only from high up, keeps the light out of the pier.
  b.loft(eight, [[0.001, -out * 0.95].map((d) => ({ p: [d, high] as P2, n: [0, 1] as P2, open: 1, along: d }))], [x, y, top - high - 0.002], M.dressed, 32);
}

// ---- tracery

type P2 = [number, number];
/** Lines of a window's stonework, as seen from inside: across from its middle, and up. */
export interface Lines { bars: P2[][]; cusps: P2[][] }
const arc = (c: P2, r: number, a0: number, a1: number, n = 14): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; });
/** Keep what lies inside the opening, ending each line exactly where it runs into the edge. */
function clip(line: P2[], arch: Arch, sill: number): P2[][] {
  const inside = ([y, z]: P2) => Math.abs(y) < arch.a && z > sill && z < heightAt(arch, y), out: P2[][] = []; let now: P2[] = [];
  const edge = (a: P2, b: P2): P2 => { let lo = a, hi = b; for (let i = 0; i < 18; i++) { const m: P2 = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2]; if (inside(m)) lo = m; else hi = m; } return lo; };
  line.forEach((p, i) => { const was = i > 0 && inside(line[i - 1]), is = inside(p); if (is) { if (!was && i) now.push(edge(p, line[i - 1])); now.push(p); } else if (was) { now.push(edge(line[i - 1], p)); out.push(now); now = []; } });
  if (now.length > 1) out.push(now);
  return out.filter((l) => l.length > 1);
}
/** Two arcs that meet in a point over an opening of half-width a. */
export const pointed = (mid: number, a: number, r: number, spring: number, n = 10): P2[] => { const half = Array.from({ length: n + 1 }, (_, i) => { const o = onArch({ a, r, spring }, i / n); return [o.y, spring + o.z] as P2; }); return [...half.map(([y, z]): P2 => [mid - y, z]), ...half.slice(0, -1).reverse().map(([y, z]): P2 => [mid + y, z])]; };
/** A foiled head within a pointed light: three lobes, whose points stand clear of the bar round them. */
export const trefoil = (mid: number, a: number, spring: number): P2[] => { const r = a * 0.62; return [...arc([mid - a + r * 0.86, spring], r * 0.86, Math.PI, 0.32 * Math.PI, 8), ...arc([mid, spring + a * 0.72], r * 0.72, 1.12 * Math.PI, -0.12 * Math.PI, 12), ...arc([mid + a - r * 0.86, spring], r * 0.86, 0.68 * Math.PI, 0, 8)]; };
export const foiled = (c: P2, r: number, n: number, turn = Math.PI / 2): P2[] => Array.from({ length: n * 10 + 1 }, (_, i) => { const a = turn + (i / (n * 10)) * 2 * Math.PI, q = r * (0.6 + 0.3 * Math.abs(Math.cos(((a - turn) * n) / 2)) ** 0.7); return [c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q]; });

/** How many lobes the stonework within a circle has. */
export const lobesOf = (r: number, w: number) => (r > w * 0.6 ? 8 : r > w * 0.36 ? 6 : 4);
export function traceryOf(arch: Arch, sill: number, { kind, lights: n, transoms = [] }: Bars): Lines {
  const bars: P2[][] = [], cusps: P2[][] = [], w = (2 * arch.a) / n, { spring } = arch, crown = crownOf(arch), mid = (i: number) => -arch.a + (i + 0.5) * w, mullions = Array.from({ length: n - 1 }, (_, i) => -arch.a + (i + 1) * w);
  const add = (l: P2[]) => bars.push(...clip(l, arch, sill)), fine = (l: P2[]) => cusps.push(...clip(l, arch, sill)), rise = (y: number, z0: number, z1: number) => add(Array.from({ length: 9 }, (_, i) => [y, lerp(z0, z1, i / 8)]));
  if (kind === 'none' || kind === 'plate') return { bars, cusps };
  const rim = pointed(0, arch.a, arch.r, spring, 60);
  /** The place on an upright line that is furthest from stone, and how far; no further than `most` is needed. */
  const circles: { y: number; z: number; r: number }[] = [], room = (y: number, z0: number, z1: number, most = 9) => { let r = 0, z = z0; for (let q = z0; q < z1; q += 0.02) { if (q >= heightAt(arch, y)) break; if (circles.some((c) => Math.hypot(c.y - y, c.z - q) < c.r)) continue; let d = Infinity; for (const l of [...bars, rim]) for (const [a, b] of l) d = Math.min(d, Math.hypot(a - y, b - q)); d = Math.min(d, most); if (d > r + 1e-4) { r = d; z = q; } } return { z, r }; };
  if (kind === 'panel') {
    // Mullions go straight up until something stops them, and the head is divided again and again into upright panels.
    const heads = spring - w * 0.1, h = w * 0.5;
    for (const y of mullions) rise(y, sill, crown + 0.1);
    for (const z of [...transoms, heads]) for (let i = 0; i < n; i++) { fine(trefoil(mid(i), h * 0.9, z - h * 0.75)); if (z !== heads) add([[mid(i) - h, z + 0.12], [mid(i), z + 0.12], [mid(i) + h, z + 0.12]]); }
    for (let i = 0; i < n; i++) { add(pointed(mid(i), h, h * 1.5, heads - h * 0.55)); rise(mid(i), heads + h * 0.85, crown + 0.1); }
    for (let z = heads + w * 0.95; z < crown; z += w * 0.85) for (let i = 0; i < 2 * n; i++) { const y = -arch.a + (i + 0.5) * (w / 2); add(pointed(y, w / 4, w * 0.36, z - w * 0.2, 6)); }
    return { bars, cusps };
  }
  if (kind === 'intersecting') {
    // Every mullion splits, and its two halves carry on as arcs parallel to the sides of the window.
    for (const y of mullions) { rise(y, sill, spring); for (const s of [-1, 1]) add(arc([y + s * arch.r, spring], arch.r, s > 0 ? Math.PI : 0, s > 0 ? Math.PI * 0.45 : Math.PI * 0.55, 40)); }
    for (let i = 0; i < n; i++) fine(trefoil(mid(i), w * 0.44, spring + w * 0.08));
    for (let row = 1; row < n; row++) for (let i = 0; i + row < n; i++) { const y = (mid(i) + mid(i + row)) / 2, up = (k: number) => spring + Math.sqrt(Math.max(0, k * w * arch.r - (k * w * 0.5) ** 2)), o = room(y, up(row - 1), up(row + 1)); if (o.r > 0.15) fine(foiled([y, o.z], Math.min(w * 0.42, o.r - 0.03), 4)); }
    return { bars, cusps };
  }
  if (kind === 'reticulated') {
    // A net of cells like onions: lines swing from side to side, and each touches its neighbours in turn.
    const high = w * 1.02, start = spring - w * 0.1, rows = Math.ceil((crown - start) / high) + 1;
    for (const y of mullions) rise(y, sill, start);
    for (let k = 0; k <= n; k++) for (const s of [-1, 1]) { const y0 = -arch.a + k * w, line: P2[] = []; for (let j = 0; j < rows; j++) for (let i = j ? 1 : 0; i <= 12; i++) { const t = i / 12, side = j % 2 ? 1 - t : t; line.push([y0 + s * w * 0.5 * (0.5 - 0.5 * Math.cos(Math.PI * side)), start + (j + t) * high]); } add(line); }
    for (let i = 0; i < n; i++) fine(trefoil(mid(i), w * 0.44, start - w * 0.02));
    for (let j = 0; j < rows; j++) for (let k = 0; k <= n; k++) { const y = -arch.a + (k + (j % 2 ? 0.5 : 0)) * w, z = start + (j + 1) * high; if (Math.abs(y) > arch.a - 0.1) continue; const o = room(y, z - high * 0.35, z + high * 0.35, w * 0.45); if (o.r > w * 0.34) fine(foiled([y, o.r > w * 0.43 ? z : o.z], Math.min(w * 0.42, o.r - 0.02), 4)); }
    return { bars, cusps };
  }
  // Geometric: pointed lights, and circles as large as will fit in what is left over them.
  for (const y of mullions) rise(y, sill, spring);
  const r = w * 0.92; for (let i = 0; i < n; i++) { add(pointed(mid(i), w / 2, r * 0.75, spring - 0.02)); fine(trefoil(mid(i), w * 0.44, spring - w * 0.02)); }
  /** The top of the lights' heads: circles go over them, not in them. */
  const head = (y: number) => { const e = Math.abs(((((y + arch.a) % w) + w) % w) - w / 2); return spring - 0.02 + Math.sqrt(Math.max(0, (r * 0.75) ** 2 - (e + r * 0.75 - w / 2) ** 2)); };
  const ringed = (c: P2, r: number, plain = false) => { bars.push(arc(c, r, 0, 2 * Math.PI, 36)); if (!plain) fine(foiled(c, r - 0.015, lobesOf(r + 0.035, w))); };
  const circle = (y: number, most: number) => { const o = room(y, head(y), crown, most); if (o.r < Math.max(0.2, w * 0.23)) return 0; for (const s of y ? [-1, 1] : [1]) { const c: P2 = [s * y, o.z]; circles.push({ y: c[0], z: o.z, r: o.r }); const great = o.r > 0.95, q = (o.r - 0.035) / 3; ringed(c, o.r - 0.035, great);
    // The greatest hold seven more: six round one.
    if (great) { ringed(c, q); for (let k = 0; k < 6; k++) ringed([c[0] + Math.cos((k * Math.PI) / 3 + Math.PI / 6) * 2 * q, c[1] + Math.sin((k * Math.PI) / 3 + Math.PI / 6) * 2 * q], q); } } return o.r; };
  // Over three lights two alike and one above, otherwise the largest that fits in the middle. Then pairs, as long as there is room, the largest first.
  if (n === 3) circle(w / 2, w / 2); circle(0, 9);
  for (let pairs = 0; pairs < 5; pairs++) { let best = 0, at = 0; for (let y = w / 4; y < arch.a; y += w / 8) { const q = room(y, head(y), crown, y).r; if (q > best + 0.01) { best = q; at = y; } } if (!circle(at, at)) break; }
  return { bars, cusps };
}
/** Sweep tracery along its lines, in a wall that faces -x, with the middle of the glass at `x`, `y0`. */
export function drawTracery(b: Builder, { bars, cusps }: Lines, x: number, y0: number) {
  for (const [lines, profile] of [[bars, TRACERY], [cusps, CUSP]] as const) for (const l of lines) {
    const n = l.length - 1, ring = Math.hypot(l[0][0] - l[n][0], l[0][1] - l[n][1]) < 1e-6;
    b.sweep(profile, n, M.dressed, (i, q) => {
      const a = l[i ? i - 1 : ring ? n - 1 : 0], c = l[i < n ? i + 1 : ring ? 1 : n], d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, ny = -(c[1] - a[1]) / d, nz = (c[0] - a[0]) / d;
      return { p: [x + q.p[0], y0 + l[i][0] + ny * q.p[1], l[i][1] + nz * q.p[1]], n: unit([q.n[0], ny * q.n[1], nz * q.n[1]]), u: i * 0.1 };
    });
  }
}

// ---- ornament

/**
 * Zigzag round an arch, on a wall whose face is at x and looks along -x. `rolls` rolls of radius r lie side by side, with hollows between, all carved from one band
 * whose middle is `out` metres outside the soffit. Corners stay sharp, because each stretch is a surface of its own.
 * Nothing goes further than `limit` from the middle, so that two arches side by side meet in a clean line.
 */
export function chevron(b: Builder, arch: Arch, x: number, y0: number, out: number, tall: number, r: number, rolls = 3, limit = Infinity) {
  const n = 2 * Math.round((Math.PI * 0.5 * (arch.a + out)) / tall / 2) + 1, gap = 2.9 * r, S = 8, cols = rolls * S;
  // Across the band: how far it stands out, and how shut in it is.
  const rows = Array.from({ length: cols + 1 }, (_, i) => { const w = (i / S - rolls / 2) * gap, f = (i % S) / S - 0.5, up = i % S ? Math.sqrt(Math.max(0, 1 - (2 * f) ** 2)) : 0; return { w, up: up * r * 1.25 - 0.004, open: 0.4 + 0.6 * up }; });
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) {
    const at = (i: number) => { const o = onArch(arch, i / n, out + (i % 2 ? tall : -tall) * 0.5); return { p: [s * o.y, o.z] as P2, e: [s * o.ny, o.nz] as P2 }; }, A = at(k), B = at(k + 1), point = (j: number, i: number): V3 => { const q = j ? B : A, { w, up } = rows[i]; return [x - up, y0 + Math.max(-limit, Math.min(limit, q.p[0] + q.e[0] * w)), arch.spring + q.p[1] + q.e[1] * w]; };
    b.grid(2, cols + 1, M.dressed, (j, i) => {
      const along = sub(point(1, i), point(0, i)), over = sub(point(j, Math.min(cols, i + 1)), point(j, Math.max(0, i - 1))), m = unit(cross(along, over));
      return { p: point(j, i), n: m[0] > 0 ? [-m[0], -m[1], -m[2]] as V3 : m, u: 0, v: rows[i].w, open: rows[i].open };
    });
  }
}
/** A shaft in the angle beside an opening, from its sill up to where an ornament round its head begins. */
export function nookShaft(b: Builder, x: number, y: number, foot: number, top: number, r: number) {
  b.shaft([x, y, foot + 0.1], r, top - 0.3, M.dressed); b.turn(trace(join(box(-1, -1, r + 0.004, 1), circle(r + 0.012, 0.12, 0.022), circle(r + 0.03, 0.05, 0.04)), r - 0.01, 0, r + 0.1, 0.2, 0.004, 0.0004), [x, y, foot], M.dressed, 28);
  cushion(b, [x, y, top - 0.3], r, r * 1.6, 0.2, M.dressed); frame(b, abacus(0.1), [x, y, top - 0.1], r * 2.3, r * 2.3, M.dressed);
}
/** Small round buds along a line: the ballflower of about 1320. Each holds a ball in three petals. */
export function buds(b: Builder, at: V3[], r: number, facing: V3 = [-1, 0, 0]) {
  const side = unit(cross(facing, [0, 0, 1])), up = cross(side, facing);
  for (const c of at) b.grid(13, 7, M.dressed, (i, j) => {
    const a = (i / 12) * 2 * Math.PI, g = (j / 6) * Math.PI * 0.62, petal = 1 - 0.3 * Math.exp(-(((g - 0.55) / 0.2) ** 2)) - 0.12 * (0.5 + 0.5 * Math.cos(3 * a)) * Math.sin(g), k = r * petal, d = [Math.cos(g), Math.sin(g) * Math.cos(a), Math.sin(g) * Math.sin(a)], n = [0, 1, 2].map((q) => facing[q] * d[0] + side[q] * d[1] + up[q] * d[2]) as V3;
    return { p: [0, 1, 2].map((q) => c[q] + n[q] * k) as V3, n: unit(n), u: 0, v: 0, open: Math.abs(g - 0.55) < 0.2 ? 0.45 : 0.9 };
  });
}
/** Points spaced evenly round an arch, outside its soffit. */
export const round = (arch: Arch, x: number, y0: number, out: number, gap: number): V3[] => { const n = Math.max(3, Math.round(onArch(arch, 1, out).along / gap)); return [-1, 1].flatMap((s) => Array.from({ length: s < 0 ? n + 1 : n }, (_, i): V3 => { const o = onArch(arch, i / n, out); return [x, y0 + s * o.y, arch.spring + o.z]; })); };
