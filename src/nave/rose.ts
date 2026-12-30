/**
 * Round windows. `linesOf` sets out the stonework as lines about the middle of the circle, in one of four designs. `cellsOf` then finds every opening those
 * lines leave, so that the glass painter can fit a picture to each: it works for any tracery, not only for these.
 */
import type { V3 } from '../capital';
import { Builder, backed, lerp, M, unit } from '../geometry/mesh';
import type { Profile } from '../geometry/profile';
import { stream } from '../rng';
import type { Rose, Side } from './history';
import { tube } from './memorials';
import { buds, foiled, pointed, trefoil } from './parts';
import { CUSP, TRACERY } from './profiles';
import type { Plan } from './plan';

export type P2 = [number, number];
/** Stonework in the plane of the glass, about the middle of the window: across, and up. */
export interface RoseLines { r: number; /** The bones of it, thicker than the rest. */ heavy: P2[][]; bars: P2[][]; cusps: P2[][]; /** Shafts in front of the spokes, each from its foot to its head. */ posts: [P2, P2][] }
/** Half the width of the stone along each kind of line. The glass is painted black under it. */
const HEAVY = 1.5, WIDE = { heavy: 0.085 * HEAVY - 0.03, bars: 0.055 };

const TAU = 2 * Math.PI, polar = (r: number, a: number): P2 => [Math.cos(a) * r, Math.sin(a) * r];
const ring = (c: P2, r: number, n = 48): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = ((i % n) / n) * TAU; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; });
/** Something drawn upright about x = 0, turned so that its up points outwards at angle `a`. */
const spun = (l: P2[], a: number): P2[] => l.map(([x, y]) => [Math.cos(a) * y + Math.sin(a) * x, Math.sin(a) * y - Math.cos(a) * x]);
const line = (a: P2, b: P2, n = 6): P2[] => Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]);
const gap = (p: P2, a: P2, b: P2) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t); };
/** The largest circle that fits between the lines with its middle on a ray at angle `a`, between two distances out. */
function fit(lines: P2[][], a: number, from: number, to: number): { c: P2; r: number } {
  const near = lines.map((l) => l.filter((q) => Math.abs(Math.atan2(Math.sin(Math.atan2(q[1], q[0]) - a), Math.cos(Math.atan2(q[1], q[0]) - a))) < 0.8)).filter((l) => l.length > 1); let best = { c: polar(from, a), r: 0 };
  for (let k = 0; k <= 60; k++) { const c = polar(lerp(from, to, k / 60), a); let r = Infinity; for (const l of near) for (let i = 1; i < l.length; i++) r = Math.min(r, gap(c, l[i - 1], l[i])); if (r > best.r) best = { c, r }; }
  return best;
}

/** Spokes from a hub, arches from each to the next, and circles in what is left under the rim. */
function wheel(R: number, n: number, foot: number, head: number, o: { round: boolean; double: boolean; hub: number }): RoseLines {
  const s: RoseLines = { r: R, heavy: [], bars: [], cusps: [], posts: [] }, step = TAU / n, up = Math.PI / 2 + step / 2, hub = ring([0, 0], foot * R);
  s.heavy.push(hub); s.cusps.push(foiled([0, 0], foot * R - 0.05, o.hub));
  const row = (count: number, r0: number, r1: number, turn: number) => {
    const w = r1 * Math.sin(Math.PI / count), base = r1 * Math.cos(Math.PI / count);
    for (let i = 0; i < count; i++) { const a = turn + (i * TAU) / count, mid = a + Math.PI / count; s.bars.push(line(polar(r0, a), polar(r1, a))); s.posts.push([polar(r0 + 0.03, a), polar(r1, a)]); s.bars.push(spun(pointed(0, w, o.round ? w * 1.001 : w * 1.5, base, 9), mid)); s.cusps.push(spun(trefoil(0, w * 0.86, base + (o.round ? -0.06 : 0) * w), mid)); }
  };
  if (o.double) { const mid = lerp(foot, head, 0.42) * R; row(n / 2, foot * R, mid * 0.86, up); s.heavy.push(ring([0, 0], mid * 1.12, 72)); row(n, mid * 1.12, head * R, up); } else row(n, foot * R, head * R, up);
  const edge = [ring([0, 0], R, 96), ...s.bars];
  for (let i = 0; i < n; i++) { const { c, r } = fit(edge, up + i * step, head * R, R); if (r > 0.13) { s.bars.push(ring(c, r - 0.03, 28)); if (r > 0.22) s.cusps.push(foiled(c, r - 0.06, r > 0.42 ? 6 : 4, up + i * step)); } }
  return s;
}
/** Circles round the rim, great petals about a small middle, and foiled openings wherever there is room: the north rose at Lincoln was made like this in the 1220s. */
function eye(R: number, count: number, petals: number): RoseLines {
  const s: RoseLines = { r: R, heavy: [], bars: [], cusps: [], posts: [] }, k = Math.sin(Math.PI / count), c = (R * k) / (1 + k), Q = R - 2 * c, up = Math.PI / 2;
  for (let i = 0; i < count; i++) { const m = polar(R - c, up + (i * TAU) / count); s.bars.push(ring(m, c - 0.05, 32)); }
  s.heavy.push(ring([0, 0], Q, 96));
  const heart = 0.17 * Q, d = 0.61 * Q, w = Math.min(0.345 * Q, d * Math.sin(Math.PI / petals) - 0.04);
  s.heavy.push(ring([0, 0], heart, 32)); s.cusps.push(foiled([0, 0], heart - 0.03, 4));
  for (let i = 0; i < petals; i++) {
    // A drop: most of a circle, drawn down to a point towards the middle.
    const a = up + (i * TAU) / petals, open = 0.62, tip = heart + 0.06, far = Array.from({ length: 41 }, (_, j): P2 => { const g = lerp(-Math.PI / 2 + open, 1.5 * Math.PI - open, j / 40); return [Math.cos(g) * w, d + Math.sin(g) * w]; }), from = far[0], to = far[40], side = (e: P2, back: boolean) => { const l = Array.from({ length: 7 }, (_, j): P2 => { const t = (j + (back ? 1 : 0)) / 7; return [e[0] * (1 - t) ** 1.25, lerp(e[1], tip, t)]; }); return back ? l : l.reverse(); };
    s.heavy.push(spun([[0, tip], ...side(from, false).slice(1), ...far.slice(1), ...side(to, true)], a));
  }
  for (let i = 0; i < petals; i++) {
    const a = up + ((i + 0.5) * TAU) / petals, hold = () => [...s.heavy, ...s.bars], main = fit(hold(), a, heart, Q);
    if (main.r > 0.14) { s.bars.push(ring(main.c, main.r - 0.04, 32)); s.cusps.push(foiled(main.c, main.r - 0.07, 3, a)); }
    for (const e of [-1, 1]) { const { c: m, r } = fit(hold(), a + (e * 0.4 * Math.PI) / petals, 0.6 * Q, Q); if (r > 0.1) { s.bars.push(ring(m, r - 0.03, 24)); if (r > 0.16) s.cusps.push(foiled(m, r - 0.05, 4, a)); } }
  }
  return s;
}
/**
 * Two leaves back to back, each with a midrib and veins, after the south rose at Lincoln of about 1330. A leaf is drawn on a square, t from the midrib to
 * its edge and v from its foot to its tip, and then bent to its shape. The cusps go wherever the lines have left room for them.
 */
function leaves(R: number, rows: number): RoseLines {
  const s: RoseLines = { r: R, heavy: [], bars: [], cusps: [], posts: [] }, tall = 0.885 * R, away = 0.46 * R, bow = (tall * tall + away * away) / (2 * away), inner = (z: number) => bow - Math.sqrt(bow * bow - z * z), rim = (z: number) => Math.sqrt(Math.max(0, R * R - z * z));
  /** Veins on one side of a midrib, and between each and the next a line that parts the space in two. */
  const veined = (put: (t: number, v: number) => P2, count: number, rise: number) => {
    const vein = (j: number, t: number): P2 => put(t, (j + rise * (t + 0.15 * Math.sin(TAU * t))) / count), wide = (v: number) => { const a = put(0, v), b = put(1, v); return Math.hypot(a[0] - b[0], a[1] - b[1]); }, part = (run: P2[]) => { if (run.length > 2) s.bars.push(run); };
    for (let j = -Math.ceil(rise); j < count; j++) {
      const inside = (t: number, k = j) => { const v = (k + rise * (t + 0.15 * Math.sin(TAU * t))) / count; return v >= 0 && v <= 1 && wide(v) > 0.3; };
      let run: P2[] = []; for (let i = 0; i <= 20; i++) { if (inside(i / 20)) run.push(vein(j, i / 20)); else { part(run); run = []; } } part(run);
      const bend = (i: number) => 0.44 + 0.2 * (0.5 - 0.5 * Math.cos((Math.PI * i) / 12)); if (wide((j + 0.5 + rise * 0.5) / count) < 0.62) continue;
      run = []; for (let i = 0; i <= 12; i++) { const t = bend(i); if (inside(t, j + i / 12)) run.push(vein(j + i / 12, t)); else { part(run); run = []; } } part(run);
    }
  };
  for (const e of [-1, 1]) {
    const middle = (z: number) => lerp(inner(z), rim(z), 0.47), put = (h: number) => (t: number, v: number): P2 => { const z = lerp(-tall, tall, v), m = middle(z); return [e * lerp(m, h < 0 ? inner(z) : rim(z), t), z]; };
    s.heavy.push(Array.from({ length: 41 }, (_, i): P2 => { const z = lerp(-tall, tall, i / 40); return [e * inner(z), z]; }), Array.from({ length: 33 }, (_, i) => put(1)(0, i / 32)));
    for (const h of [-1, 1]) veined(put(h), rows, 1.15);
    // Above and below, between the leaves and the rim.
    for (const u of [-1, 1]) veined((t, v) => { const z = lerp(0.3, 1, v) * R; return [e * t * Math.min(inner(Math.min(z, tall)), rim(z)), u * z]; }, 3, 0.9);
  }
  for (const u of [-1, 1]) s.bars.push(line([0, 0.2 * R * u], [0, R * u], 12));
  for (const { x, y, r } of cellsOf(s, 240).cells) if (r > 0.09) s.cusps.push(foiled([x, y], Math.min(r * 1.16, 0.4), r > 0.2 ? 4 : 3, Math.PI / 2));
  return s;
}

/** Radius of the glass. A fan vault leaves less room on the wall. */
export const reachOf = (p: Plan) => (p.style === 'perp' ? 3.1 : 3.55);
export function linesOf(p: Plan, side: Side, { kind, year }: Rose): RoseLines {
  const g = stream(p.salt, 'rose', side), R = reachOf(p);
  if (kind === 'eye') return eye(R, g.pick([12, 14, 16, 16]), g.pick([4, 4, 6]));
  if (kind === 'leaves') return leaves(R, g.pick([5, 6]));
  if (kind === 'petals') return wheel(R, g.pick([8, 10, 12]), g.range(0.13, 0.17), g.range(0.5, 0.56), { round: false, double: false, hub: g.pick([4, 6]) });
  const n = g.pick([10, 12, 12, 16]); return wheel(R, n, g.range(0.15, 0.2), g.range(0.68, 0.73), { round: year < 1190, double: year > 1190 && g.chance(0.6), hub: g.pick([4, 5, 6]) });
}

const scaled = (p: Profile, k: number): Profile => p.map((run) => run.map((q) => ({ ...q, p: [q.p[0] * k, q.p[1] * k] as P2, along: q.along * k })));
/** The window in a wall whose face is the plane x = 0, looking along -x: its stonework at `glass` metres behind the face, the moulding of its rim, and the wall round it from z0 to z1 and as far as `half` each way. */
export function drawRose(b: Builder, { r: R, heavy, bars, cusps, posts }: RoseLines, kind: Rose['kind'], z: number, glass: number, side: Profile, out: number, half: number, z0: number, z1: number) {
  const N = 96, w = R + out - 0.012;
  b.sweep(backed(side), N, M.dressed, (i, q) => { const a = (i / N) * TAU, c = Math.cos(a), s = Math.sin(a), r = R + q.p[1]; return { p: [q.p[0], c * r, z + s * r], n: [q.n[0], c * q.n[1], s * q.n[1]], u: a * R }; });
  for (const e of [-1, 1]) b.rect([0, e < 0 ? -half : w, z0], [0, half - w, 0], [0, 0, z1 - z0], [-1, 0, 0], M.ashlar);
  for (const e of [-1, 1]) b.grid(49, 2, M.ashlar, (i, j) => { const a = (i / 48) * Math.PI, y = -w * Math.cos(a), v = j ? (e < 0 ? z0 : z1) : z + e * w * Math.sin(a); return { p: [0, y, v], n: [-1, 0, 0], u: y, v, open: 1 }; });
  const draw = (lines: P2[][], profile: Profile, back = 0) => { for (const l of lines) {
    const n = l.length - 1, shut = Math.hypot(l[0][0] - l[n][0], l[0][1] - l[n][1]) < 1e-6; if (n < 1) continue;
    b.sweep(profile, n, M.dressed, (i, q) => { const a = l[i ? i - 1 : shut ? n - 1 : 0], c = l[i < n ? i + 1 : shut ? 1 : n], d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, ny = -(c[1] - a[1]) / d, nz = (c[0] - a[0]) / d; return { p: [glass + back + q.p[0], l[i][0] + ny * q.p[1], z + l[i][1] + nz * q.p[1]], n: unit([q.n[0], ny * q.n[1], nz * q.n[1]]), u: i * 0.1 }; });
  } };
  draw(heavy, scaled(TRACERY, HEAVY), 0.02); draw(bars, TRACERY); draw(cusps, CUSP);
  // Each spoke has a shaft before it, with a base and a capital.
  const swell = (t: number, l: number) => { const u = t * l, v = (1 - t) * l, bump = (d: number, at: number, w: number) => Math.exp(-(((d - at) / w) ** 2)); return 0.036 + 0.022 * bump(u, 0.03, 0.03) + 0.014 * bump(u, 0.085, 0.018) + 0.05 * Math.max(0, 1 - v / 0.13) ** 1.6 + 0.012 * bump(v, 0.15, 0.014); };
  for (const [a, c] of posts) { const l = Math.hypot(c[0] - a[0], c[1] - a[1]), T = 34, at = (t: number): V3 => [glass - 0.13, lerp(a[0], c[0], t), z + lerp(a[1], c[1], t)], ease = (i: number) => { const t = i / T; return t < 0.35 ? (t / 0.35) * Math.min(0.3, 0.14 / l) : t > 0.65 ? 1 - ((1 - t) / 0.35) * Math.min(0.3, 0.2 / l) : lerp(Math.min(0.3, 0.14 / l), 1 - Math.min(0.3, 0.2 / l), (t - 0.35) / 0.3); }; tube(b, Array.from({ length: T + 1 }, (_, i) => at(ease(i))), (t) => swell(ease(Math.round(t * T)), l), M.dressed, 12); }
  // Ornament round the rim: a zigzag for the oldest, and buds for the rest.
  const O = R + out + 0.11;
  if (kind === 'wheel') { const teeth = Math.round((TAU * O) / 0.3), zig: V3[] = Array.from({ length: teeth * 2 + 1 }, (_, i) => { const [y, v] = polar(O + (i % 2 ? 0.06 : -0.06), ((i % (teeth * 2)) / (teeth * 2)) * TAU); return [0.004, y, z + v]; }); for (let i = 1; i < zig.length; i++) tube(b, [zig[i - 1], zig[i]], () => 0.032, M.dressed, 8); }
  else buds(b, Array.from({ length: 96 }, (_, i): V3 => { const [y, v] = polar(O, (i / 96) * TAU); return [-0.012, y, z + v]; }), 0.042);
}

/** An opening: its middle and the radius that fits in it, which ring about the middle of the window it belongs to, and where on that ring. */
interface Cell { x: number; y: number; r: number; ring: number; a: number; odd: number }
/** Points along each side of a map of openings. */
export const MAP = 576;
/**
 * A square map of the openings, `MAP` points each way over the circle: for each point, how far it is from stone, the middle of the opening it lies in, and a
 * number: twice the opening's place in the list, plus 1 for every other one round its ring, plus a quarter of the radius of the largest circle that fits in it.
 */
export function cellsOf({ r: R, heavy, bars }: RoseLines, n = MAP): { map: Float32Array<ArrayBuffer>; cells: Cell[] } {
  const step = (2 * R) / n, at = (i: number) => (i + 0.5) * step - R, segs: [P2, P2, number][] = [], far = new Float32Array(n * n).fill(1e9), who = new Int32Array(n * n).fill(-1);
  for (const [lines, wide] of [[[ring([0, 0], R, 160)], 0.02], [heavy, WIDE.heavy], [bars, WIDE.bars]] as const) for (const l of lines) for (let i = 1; i < l.length; i++) segs.push([l[i - 1], l[i], wide]);
  const near = (k: number, i: number, j: number) => { const [a, b, w] = segs[k], d = gap([at(i), at(j)], a, b) - w, c = i + n * j; if (d < far[c]) { far[c] = d; who[c] = k; } };
  segs.forEach(([a, b], k) => { const m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let q = 0; q <= m; q++) { const x = Math.floor((lerp(a[0], b[0], q / m) + R) / step), y = Math.floor((lerp(a[1], b[1], q / m) + R) / step); for (let e = -1; e <= 1; e++) for (let f = -1; f <= 1; f++) { const i = x + e, j = y + f; if (i >= 0 && j >= 0 && i < n && j < n) near(k, i, j); } } });
  // The nearest line spreads from each point to the next, twice over the map each way.
  const ask = (i: number, j: number, x: number, y: number) => { if (x < 0 || y < 0 || x >= n || y >= n) return; const k = who[x + n * y]; if (k >= 0 && k !== who[i + n * j]) near(k, i, j); };
  for (let turn = 0; turn < 2; turn++) {
    for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { ask(i, j, i - 1, j); ask(i, j, i, j - 1); ask(i, j, i - 1, j - 1); ask(i, j, i + 1, j - 1); } for (let i = n - 1; i >= 0; i--) ask(i, j, i + 1, j); }
    for (let j = n - 1; j >= 0; j--) { for (let i = n - 1; i >= 0; i--) { ask(i, j, i + 1, j); ask(i, j, i, j + 1); ask(i, j, i + 1, j + 1); ask(i, j, i - 1, j + 1); } for (let i = 0; i < n; i++) ask(i, j, i - 1, j); }
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (Math.hypot(at(i), at(j)) > R) far[i + n * j] = -Math.abs(far[i + n * j]) - 0.02;
  // Openings: points joined to one another without crossing stone.
  const of = new Int32Array(n * n).fill(-1), cells: Cell[] = [], stack: number[] = [];
  for (let s = 0; s < n * n; s++) {
    if (of[s] >= 0 || far[s] <= 0) continue; const id = cells.length, own: number[] = []; stack.push(s); of[s] = id;
    while (stack.length) { const c = stack.pop()!, i = c % n; own.push(c); for (const [d, ok] of [[-1, i > 0], [1, i < n - 1], [-n, c >= n], [n, c < n * (n - 1)]] as const) if (ok && of[c + d] < 0 && far[c + d] > 0) { of[c + d] = id; stack.push(c + d); } }
    let top = own[0]; for (const c of own) if (far[c] > far[top]) top = c; let x = 0, y = 0, m = 0; for (const c of own) if (far[c] > far[top] * 0.93 && Math.hypot((c % n) - (top % n), Math.floor(c / n) - Math.floor(top / n)) * step < far[top] * 0.5) { x += at(c % n); y += at(Math.floor(c / n)); m++; }
    x /= m; y /= m; cells.push({ x, y, r: far[top], ring: Math.round(Math.hypot(x, y) / 0.22), a: Math.atan2(y, x), odd: 0 });
  }
  const rings = new Map<number, typeof cells>(); for (const c of cells) rings.set(c.ring, [...(rings.get(c.ring) ?? []), c]); for (const [k, list] of rings) list.sort((a, b) => a.a - b.a).forEach((c, i) => { c.odd = (i + k) % 2; });
  const map = new Float32Array(n * n * 4); for (let c = 0; c < n * n; c++) { const o = cells[of[c]]; map.set(o ? [far[c], o.x, o.y, 2 * of[c] + o.odd + Math.min(0.99, o.r / 4)] : [far[c], 0, 0, -1], c * 4); }
  return { map, cells };
}
