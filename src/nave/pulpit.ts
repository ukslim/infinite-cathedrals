/**
 * The pulpit, beside the last pier of the nave, where a preacher can be heard by everyone who is not under the tower. Four kinds: a goblet of stone or oak from
 * before the Reformation, a joiner's from the time of King James, one with inlay and a great sounding board from about 1700, and a Victorian one with saints.
 *
 * It is built about the upright line through its middle, with the nave on the side of -x and the aisle on that of +x. The pier is on the side of -y, or of +y
 * if `turn` is -1. The stair winds round the back, from a landing by the pier. Sides are drawn as if on a wall that faces -x, as everything in tabernacle.ts is.
 */
import type { V3 } from '../capital';
import { Builder, lerp, M, unit, type Material } from '../geometry/mesh';
import type { Profile } from '../geometry/profile';
import { stream, type Rng } from '../rng';
import type { PulpitKind } from './history';
import { tube } from './memorials';
import { POLISHED } from './mother';
import { foiled, plainCapital, pointed, trefoil } from './parts';
import type { Plan } from './plan';
import { base, SLIM } from './profiles';
import { localSaint, type Saint } from './saintly';
import { stand } from './statue';
import { crocket, dress, finial, flat, flower, follow, ogee, onWall, pinnacle, rounded, scaled } from './tabernacle';
import { lights } from './stalls';
import { clad, curl, cushion, dimmed, knob, spun, strap, swag, twist } from './throne';

type P2 = [number, number];
const add = (a: V3, v: V3, k: number): V3 => [a[0] + v[0] * k, a[1] + v[1] * k, a[2] + v[2] * k], TAU = 2 * Math.PI, range = (n: number) => Array.from({ length: n }, (_, i) => i), OAK = 0, DARK = 2, PALE = 4, N = 8, TAN = Math.tan(Math.PI / N);
/** From its middle to its sides, how high the sides stand over the floor in it, each step, and how wide the stair is. */
const R = 0.6, WALL = 1.02, RISE = 0.19, STAIR = 0.74, INNER = R + 0.05, OUTER = INNER + STAIR;
/** To the outside of everything, measured from the middle. */
export const REACH = OUTER + 0.07;

export interface Pulpit {
  kind: PulpitKind; year: number; side: -1 | 1; /** On which side of it the pier is. */ turn: -1 | 1; at: [number, number];
  steps: number; /** Heights: of the floor in it, the top of its sides, and the underside of the sounding board. */ floor: number; rim: number; board?: number; /** Whatever it is, it ends below this. */ top: number;
  oak: boolean; /** Who stands round it, by side. */ who: Map<number, Saint>;
}
const known = new WeakMap<object, Pulpit>();
export function pulpitOf(p: Plan): Pulpit {
  const was = known.get(p); if (was) return was; const { pulpit: h, saint } = p.history, g = stream(p.salt, 'pulpit', 'plan'), side = h.side, steps = g.int(6, 7), floor = (steps + 1) * RISE, rim = floor + WALL, board = h.board ? floor + 2.25 : undefined;
  // In the north the nave is to the south of it, so it is turned half round, and the pier comes on the other side.
  const turn = side > 0 ? 1 : -1, y = (p.reach - 0.5) * p.bay + p.pier.ring + REACH + 0.06, who = new Map<number, Saint>(), own = localSaint(saint), four = g.pick([['Peter', 'Paul', 'John', own], ['Andrew', own, 'Peter', 'James'], [own, 'Paul', 'John', 'Mary']] as Saint[][]);
  if (h.kind === 'gothic') [3, 4, 5, turn > 0 ? 2 : 6].forEach((k, i) => who.set(k, four[i]));
  const t: Pulpit = { kind: h.kind, year: h.year, side, turn, at: [side * (p.pier.x - 0.3), y], steps, floor, rim, board, top: (board ?? rim) + (h.board ? 1.6 : 0.35), oak: h.oak, who }; known.set(p, t); return t;
}

// ---- setting out

/** The side by the pier is left open. */
const door = (t: Pulpit) => (t.turn > 0 ? 6 : 2);
const corner = (r: number, k: number): P2 => { const a = ((k + 0.5) / N) * TAU; return [(Math.cos(a) * r) / Math.cos(Math.PI / N), (Math.sin(a) * r) / Math.cos(Math.PI / N)]; };
/** Mouldings carried round all sides, or those that are wanted. */
function sides(b: Builder, profile: Profile, z = 0, m: Material = M.dressed, which: (k: number) => boolean = () => true) {
  for (const k of range(N)) if (which(k)) { const a = (k / N) * TAU; b.sweep(profile, 1, m, (i, q) => { const c = a + (i * 2 - 1) * (Math.PI / N), r = q.p[0] / Math.cos(Math.PI / N); return { p: [Math.cos(c) * r, Math.sin(c) * r, z + q.p[1]], n: [Math.cos(a) * q.n[0], Math.sin(a) * q.n[0], q.n[1]], u: 0 }; }); }
}
/** Draws on each side, `r` from the middle. */
function faces(b: Builder, r: number, f: (o: Builder, k: number) => void, skip = -1) { for (const k of range(N)) if (k !== skip) { const o = new Builder(), a = (k / N) * TAU; f(o, k); b.place(o, (4 * k) / N + 2, [Math.cos(a) * r, Math.sin(a) * r]); } }
/** What was drawn facing -x, put on each corner instead. */
function corners(b: Builder, r: number, f: (o: Builder, k: number) => void) { for (const k of range(N)) { const o = new Builder(); f(o, k); b.place(o, 2 + (k + 0.5) / 2, corner(r, k)); } }
const roll = (b: Builder, line: P2[], r: number, out = 0, m: Material = M.dressed) => tube(b, onWall(line, out), () => r, m, 7);
const arcOf = (y: number, a: number, z: number, n = 14): P2[] => range(n + 1).map((i) => { const t = Math.PI * (1 - i / n); return [y + Math.cos(t) * a, z + Math.sin(t) * a]; });
const ringOf = (y: number, z: number, r: number, n = 24): P2[] => range(n + 1).map((i) => [y + Math.cos((i / n) * TAU) * r, z + Math.sin((i / n) * TAU) * r]);
const oblong = (y0: number, y1: number, z0: number, z1: number): P2[] => [[y0, z0], [y0, z1], [y1, z1], [y1, z0], [y0, z0]];
/** The box he stands in: `out` is its outside from the floor up, and the top and the inside follow. Where the door is there is only the floor. */
function tub(b: Builder, t: Pulpit, out: P2[], m: Material = M.dressed) {
  const top = out[out.length - 1][1], r = R - 0.06, k = door(t), low = out.filter(([, z]) => z < t.floor - 0.03);
  sides(b, flat([...out, [r, top], [r, t.floor], [0.001, t.floor]]), 0, m, (q) => q !== k); sides(b, flat([...low, [R, t.floor - 0.03], [R, t.floor], [0.001, t.floor]]), 0, m, (q) => q === k);
}

// ---- the stair

type Rail = 'wall' | 'balusters' | 'twisted' | 'iron';
/** A stair that winds from the landing by the pier, round the back, to the floor. It hangs on a string under the steps, with a pillar or a turned post where it is highest: standing on the ground, it was a blank wall to whoever came up the nave. */
function stair(t: Pulpit, rail: Rail, shaft: Material): Builder {
  const b = new Builder(), e = -t.turn, n = t.steps, half = Math.PI / N, wide = (20 * Math.PI) / 180, from = e * (Math.PI / 2 + half), L = 2 * half + n * wide;
  /** How far along, from the far edge of the landing, as an angle; and how high the steps are there. */
  const angle = (s: number) => from - e * s, height = (s: number) => t.floor - RISE * Math.max(0, (s - 2 * half) / wide), put = (s: number, r: number, z: number): V3 => [Math.cos(angle(s)) * r, Math.sin(angle(s)) * r, z], out = (s: number, k = 1): V3 => [Math.cos(angle(s)) * k, Math.sin(angle(s)) * k, 0], along = (s: number): V3 => [e * Math.sin(angle(s)), -e * Math.cos(angle(s)), 0];
  const soffit = (s: number) => Math.max(0, height(s + 0.4 * wide) - 0.34), stone = rail === 'wall' || rail === 'iron', nose = 0.02;
  for (let k = 0; k <= n; k++) {
    const s0 = k ? 2 * half + (k - 1) * wide : 0, s1 = k ? s0 + wide : 2 * half, z = t.floor - k * RISE, J = k ? 4 : 8, at = (j: number, over = 0) => lerp(s0, s1 + over, j / J), lip = nose / OUTER;
    b.grid(2, J + 1, M.dressed, (i, j) => ({ p: put(at(j, lip), i ? OUTER : INNER - 0.04, z), n: [0, 0, 1], u: 0, v: 0, open: 0.95, layer: 1 }));
    b.grid(2, 2, M.dressed, (i, j) => ({ p: put(s1 + lip, i ? OUTER : INNER - 0.04, z - j * 0.035), n: along(s1), u: 0, v: 0, open: 1, layer: 1 })); b.grid(2, 2, M.dressed, (i, j) => ({ p: put(s1 + lip * (1 - j), i ? OUTER : INNER - 0.04, z - 0.035), n: [0, 0, -1], u: 0, v: 0, open: 0.5, layer: 1 }));
    b.grid(2, 2, M.dressed, (i, j) => ({ p: put(s1, i ? OUTER : INNER - 0.04, j ? z - 0.035 : Math.max(0, z - RISE)), n: along(s1), u: 0, v: 0, open: 0.8 }));
    for (const [r, f] of [[OUTER, 1], [INNER - 0.04, -1]] as const) b.grid(J + 1, 3, M.dressed, (j, i) => ({ p: put(at(j), r, lerp(soffit(at(j)), z, i / 2)), n: out(at(j), f), u: 0, v: 0, open: 0.95 }));
  }
  // Its underside winds too, and is steeper towards the middle.
  { const J = 30; b.grid(J + 1, 5, M.dressed, (j, i) => { const s = (j / J) * L, r = lerp(INNER - 0.04, OUTER, i / 4), z = soffit(s), a = s > 1.6 * half ? -RISE / wide / r : 0, l = along(s); return { p: put(s, r, z), n: unit([l[0] * a, l[1] * a, -1]), u: 0, v: 0, open: 0.75 }; }); for (const [s, f] of [[0, -1]] as const) b.grid(2, 2, M.dressed, (i, j) => ({ p: put(s, i ? OUTER : INNER - 0.04, j ? t.floor : soffit(s)), n: along(s).map((v) => v * f) as V3, u: 0, v: 0, open: 0.9 })); }
  // Under the landing, near its outer corner.
  if (stone) for (const s of [half * 0.35, half * 1.75]) { const [x, y] = put(s, OUTER - 0.1, 0), z = t.floor - 0.34; b.turn(flat([[0.13, 0], [0.13, 0.07], [0.11, 0.09], [0.001, 0.1]]), [x, y, 0], M.dressed, 0, 8); b.turn(base(0.05, 0.3), [x, y, 0.09], M.dressed, 24); b.shaft([x, y, 0.17], 0.05, z - 0.15, shaft, 24); plainCapital(b, rail === 'wall' ? 'perp' : 'early', [x, y, z - 0.16], 0.05, 0.16); }
  else spun(b, put(half * 0.5, OUTER - 0.09, 0), ([[0.09, 0], [0.09, 0.05], [0.06, 0.09], [0.045, 0.14], [0.05, 0.3], [0.036, t.floor * 0.5], [0.055, t.floor * 0.52], [0.04, t.floor * 0.55], [0.05, t.floor - 0.33]] as P2[]), M.dressed, 18);
  // Mouldings along the string, and circles or lozenges on it where there is room: round the outside and over the end.
  for (const [z, r] of [[0.02, 0.014], [0.25, 0.011]]) tube(b, [put(0, R + 0.04, soffit(0) + z), ...range(41).map((i) => { const s = (i / 40) * (L - 0.3 * wide); return put(Math.max(-0.004, s), OUTER + 0.004, Math.min(soffit(s) + z, height(s) - (s > 2 * half ? RISE : 0) - 0.03)); })], () => r, M.dressed, 7);
  const on = (line: P2[], s: number): V3[] => line.map(([y, z]) => (s < 0 ? add(put(0, (INNER + OUTER) / 2 - s - 1 + y, soffit(0) + 0.145 + z), along(0), -0.004) : put(s + y / OUTER, OUTER + 0.004, soffit(s + y / OUTER) + 0.145 + z))), marks = [-1.22, -1.0, -0.78].map((s) => ({ s })).concat(range(Math.floor((L - wide) / 0.27)).map((i) => ({ s: 0.17 + i * 0.27 })));
  for (const { s } of marks) { const r = 0.086, line = stone ? ringOf(0, 0, r, 20) : ([[-r * 1.15, 0], [0, r * 0.9], [r * 1.15, 0], [0, -r * 0.9], [-r * 1.15, 0]] as P2[]); tube(b, on(line, s), () => 0.0085, M.dressed, 6); const out_ = s < 0 ? (along(0).map((v) => -v) as V3) : out(s); if (stone) tube(b, on(foiled([0, 0], r * 0.92, 4, Math.PI / 4), s), () => 0.006, M.dressed, 6); flower(b, on([[0, 0]], s)[0], r * (stone ? 0.3 : 0.42), out_, M.dressed, undefined, 5); }
  // The line of the handrail: round the outside, level at the landing, and back from its far edge to the pulpit.
  const q = OUTER - 0.055, slope = (s: number) => t.floor - RISE * Math.max(0, (s - 2 * half) / wide + (s > 2 * half ? 0.5 : 0.5 * Math.min(1, Math.max(0, (s - 2 * half + 0.12) / 0.12)))), high = rail === 'wall' ? 0.86 : 0.9, end = L - 0.03, line = (k: number): V3 => { if (k < 0) return [Math.cos(from) * lerp(q, R + 0.02, -k), Math.sin(from) * lerp(q, R + 0.02, -k), t.floor].map((v, i) => (i < 2 ? v + along(0)[i] * 0.05 : v)) as V3; const s = lerp(0.05, end, k); return put(s, q, slope(s)); };
  const path = (up: number, n0 = 6, n1 = 44): V3[] => [...range(n0).map((i) => line(-1 + i / n0)), ...range(n1 + 1).map((i) => line(i / n1))].map(([x, y, z]) => [x, y, z + up]);
  if (rail === 'wall') {
    const w = 0.05, pts = path(0), dir = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)]; return unit([-(c[1] - a[1]), c[0] - a[0], 0]); });
    for (const f of [-1, 1]) b.grid(pts.length, 2, M.dressed, (i, j) => ({ p: [pts[i][0] + dir[i][0] * f * w, pts[i][1] + dir[i][1] * f * w, pts[i][2] + (j ? high : -0.14)], n: [dir[i][0] * f, dir[i][1] * f, 0], u: 0, v: 0, open: 0.95 }));
    tube(b, path(high + 0.01), () => 0.072, M.dressed, 10); const tip = pts[pts.length - 1]; b.grid(2, 2, M.dressed, (i, j) => ({ p: [tip[0] + dir[pts.length - 1][0] * (i * 2 - 1) * w, tip[1] + dir[pts.length - 1][1] * (i * 2 - 1) * w, j ? tip[2] + high : 0], n: along(L), u: 0, v: 0, open: 1 }));
    { const [x, y] = put(L - 0.01, q, 0), h = tip[2] + high + 0.06; b.turn(flat([[0.1, 0], [0.1, 0.1], [0.085, 0.13], [0.085, h - 0.05], [0.11, h - 0.02], [0.11, h + 0.02], [0.001, h + 0.13]]), [x, y, 0], M.dressed, 0, 8); }
    // Pointed arches sunk in it, leaning with the stair.
    for (const i of range(7)) { const s = lerp(0.03, L - 0.16, (i + 0.5) / 7), a = 0.13, o = pointed(0, a, a * 1.5, 0.42, 6), frame: P2[] = [[-a, 0.04], ...o, [a, 0.04], [-a, 0.04]]; tube(b, frame.map(([y, z]) => put(s + y / q, q + w + 0.001, slope(s + y / q) + z)), () => 0.014, M.dressed, 7); }
    for (const r of [0.28, 0.58]) { const a = 0.12, o = pointed(0, a, a * 1.5, 0.42, 6), frame: P2[] = [[-a, 0.04], ...o, [a, 0.04], [-a, 0.04]]; tube(b, frame.map(([y, z]) => add(put(0, R + r * STAIR * 1.1 + y, t.floor + z), along(0), -0.002)), () => 0.014, M.dressed, 7); }
    return b;
  }
  const metal = rail === 'iron', foot = line(1), post = metal ? 0.02 : 0.04;
  if (metal) tube(b, path(high), () => 0.019, M.brass, 9); else { const pts = path(high), dir = pts.map((_, i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)]; return unit([-(c[1] - a[1]), c[0] - a[0], 0]); }), shape: P2[] = [[-0.03, -0.035], [0.03, -0.035], [0.042, -0.012], [0.034, 0.014], [0, 0.026], [-0.034, 0.014], [-0.042, -0.012], [-0.03, -0.035]]; for (const run of flat(shape)) b.grid(pts.length, run.length, M.dressed, (i, j) => { const v = run[j], d = dir[i]; return { p: [pts[i][0] + d[0] * v.p[0], pts[i][1] + d[1] * v.p[0], pts[i][2] + v.p[1]], n: unit([d[0] * v.n[0], d[1] * v.n[0], v.n[1]]), u: 0, v: 0, open: 1, layer: 1 }; }); }
  const count = metal ? 15 : 19, turned = rounded([[0.024, 0], [0.03, 0.02], [0.02, 0.05], [0.024, 0.09], [0.039, 0.2], [0.033, 0.3], [0.017, 0.47], [0.016, 0.6], [0.027, 0.64], [0.018, 0.68], [0.026, 0.78], [0.026, high - 0.03]], 3);
  for (const i of range(count)) {
    const k = i < 3 ? -1 + (i + 0.6) / 3.4 : (i - 2.4) / (count - 2.2), [x, y, z] = line(k), s = Math.max(0, lerp(0.05, end, k)), on = k < 0 ? t.floor : t.floor - RISE * Math.max(0, Math.ceil((s - 2 * half) / wide - 1e-6)), low = z - on;
    if (metal) { b.shaft([x, y, on], 0.008, z + high, M.iron, 8); const d: V3 = k < 0 ? out(0) : along(s), c: V3 = [x + d[0] * 0.05, y + d[1] * 0.05, z]; for (const u of [-1, 1]) tube(b, curl([0, 0], 0.045, u > 0 ? -Math.PI / 2 : Math.PI / 2, 1.25, 20).map(([a, w]): V3 => [c[0] + d[0] * a, c[1] + d[1] * a, c[2] + 0.44 + u * 0.05 + w]), () => 0.0055, M.iron, 6); flower(b, [x + out(s)[0] * 0.01, y + out(s)[1] * 0.01, z + 0.7], 0.026, out(s), M.brass, undefined, 4); }
    else if (rail === 'twisted') { spun(b, [x, y, on], [[0.022, 0], [0.027, 0.03], [0.018, 0.07], [0.022, low + 0.1], [0.033, low + 0.15], [0.02, low + 0.2]], M.dressed, 12); twist(b, [x, y, on + low + 0.19], 0.02, high - 0.22, 3.2 * (i % 2 ? 1 : -1)); }
    else { if (low > 0.01) b.shaft([x, y, on], 0.024, z + 0.01, M.dressed, 10); b.turn(turned, [x, y, z], M.dressed, 12); }
  }
  // Posts at the foot and at the turn by the door.
  for (const [[x, y, z], on] of [[foot, 0], [line(0), t.floor], [line(-0.97), t.floor]] as [V3, number][]) { const up = z + high + 0.05; if (metal) { spun(b, [x, y, on], [[0.05, 0], [0.05, 0.03], [0.022, 0.08], [0.018, 0.4], [0.032, 0.43], [0.018, 0.46], [0.018, up - on]], M.brass, 14); knob(b, 'ball', [x, y, up], 0.14, M.brass); } else { const o = new Builder(); o.block([-post, -post, 0], [post, post, up - on], M.dressed); for (const f of range(4)) { const c = new Builder(); follow(c, scaled(SLIM, 0.22), onWall(oblong(-post * 0.55, post * 0.55, up - on - 0.62, up - on - 0.14))); o.place(c, f, [-Math.cos((f * Math.PI) / 2) * post, -Math.sin((f * Math.PI) / 2) * post]); } o.turn(flat([[post * 0.9, -0.03], [post * 1.3, -0.012], [post * 1.3, 0.006], [0.001, 0.02]]), [0, 0, up - on], M.dressed, 0, 4); knob(o, rail === 'twisted' ? 'urn' : 'ball', [0, 0, up - on + 0.01], 0.17); b.place(o, (Math.atan2(y, x) / Math.PI) * 2, [x, y, on]); } }
  return b;
}

// ---- pulpits

interface Made { b: Builder; rail: Rail; /** What the stair is made of, if not of the same. */ treads?: { m: Material; layer?: number }; stuff: { m: Material; layer?: number }; wear: number }
type Maker = (t: Pulpit, g: Rng) => Made;
/** Hangs from a board or stands on it. */
const drop = (b: Builder, at: V3, k: number, m: Material = M.dressed) => spun(b, at, ([[0.001, -1.05], [0.1, -1.0], [0.14, -0.86], [0.08, -0.72], [0.2, -0.56], [0.26, -0.4], [0.14, -0.2], [0.2, -0.12], [0.2, 0.01]] as P2[]).map(([r, z]) => [r * k, z * k]), m, 14);

/** Like a wine glass: a thin stem that spreads into the sides, every face with lights and leaves in it. */
const chalice: Maker = (t, g) => {
  const b = new Builder(), { floor: F, rim } = t, w = R * TAN, stem = g.range(0.13, 0.17), bell = F - 0.06, neck = bell - g.range(0.42, 0.55), two = g.chance(0.6), painted = g.chance(t.oak ? 0.5 : 0.35), D = 0.02, hue = g.int(0, 1);
  sides(b, flat([[0.4, 0], [0.4, 0.06], [0.37, 0.1], [0.32, 0.12], [0.32, 0.17], [0.25, 0.24], [stem + 0.03, 0.27], [stem, 0.31], [stem, neck - 0.04], [stem + 0.035, neck - 0.02], [stem + 0.035, neck], [stem, neck + 0.015]]));
  faces(b, stem, (o) => follow(o, scaled(SLIM, 0.2), onWall([[-stem * TAN * 0.66, 0.33], ...trefoil(0, stem * TAN * 0.66, neck - 0.13), [stem * TAN * 0.66, 0.33], [-stem * TAN * 0.66, 0.33]])));
  // The bell of the glass, with a rib up each corner and a leaf where the ribs part.
  const spread = (u: number) => lerp(stem, R - 0.01, 1 - Math.sqrt(Math.max(0, 1 - u ** 1.7))), curve = range(13).map((i): P2 => [spread(i / 12), lerp(neck, bell, i / 12)]); sides(b, flat(curve));
  for (const k of range(N)) tube(b, curve.map(([r, z]): V3 => [...corner(r + 0.004, k), z]), (u) => lerp(0.011, 0.02, u), M.dressed, 8); faces(b, 0, (o) => { tube(o, curve.slice(2).map(([r, z]): V3 => [-r - 0.002, 0, z]), () => 0.009, M.dressed, 6); for (const e of [-1, 1]) tube(o, curve.slice(5).map(([r, z], i): V3 => [-r - 0.001, e * r * TAN * 0.5 * (i / 7), z]), () => 0.007, M.dressed, 6); flower(o, [-spread(0.72), 0, lerp(neck, bell, 0.72)], 0.036, unit([-1, 0, -1])); });
  tub(b, t, [[R - 0.01, bell - 0.005], [R + 0.03, bell + 0.015], [R + 0.03, bell + 0.035], [R + 0.008, bell + 0.055], [R - D, bell + 0.07], [R - D, rim - 0.13], [R, rim - 0.115], [R + 0.014, rim - 0.1], [R + 0.014, rim - 0.06], [R + 0.055, rim - 0.035], [R + 0.055, rim - 0.01], [R + 0.03, rim]]);
  faces(b, R - D, (o, k) => {
    const lo = bell + 0.1, hi = rim - 0.15, a = w * 0.86; if (painted) o.grid(2, 2, M.limned, (i, j) => ({ p: [-0.0015, (i * 2 - 1) * a, j ? hi : lo], n: [-1, 0, 0], u: 1 + (i * 2 * a) / 0.65, v: j * (hi - lo), open: 0.9, layer: 4 + ((k + hue) % 2 ? 0 : 2) }));
    if (two) { const row = lo + 0.2; lights(o, -a, a, row, hi, 2, 0.34, -0.004, true); for (const e of [-1, 1]) { const c: P2 = [e * a * 0.5, (lo + row) / 2 - 0.006]; follow(o, scaled(SLIM, 0.26), onWall(ringOf(...c, a * 0.42, 20), 0.004)); flower(o, [0, ...c], a * 0.25, [-1, 0, 0], painted ? M.brass : M.dressed, undefined, 5); } }
    else { const line: P2[] = [[-a * 0.8, lo], ...ogee(a * 0.8, 0.27, 7).map(([y, z]): P2 => [y, z + lo + 0.4]), [a * 0.8, lo]]; follow(o, scaled(SLIM, 0.4), onWall(line, 0.01)); follow(o, scaled(SLIM, 0.26), onWall(trefoil(0, a * 0.7, lo + 0.36), 0.0)); dress(o, onWall(line.slice(1, -1), 0.016), 0.034, 3, 0.05, painted ? M.brass : M.dressed); o.run(flat([[0, 0], [0.05, 0.02], [0.05, 0.05], [0, 0.06]]), [0, -a * 0.7, lo], [0, a * 0.7, lo], [-1, 0, 0], [0, 0, 1]); for (const e of [-1, 1]) follow(o, scaled(SLIM, 0.2), onWall(trefoil(e * a * 0.52, a * 0.3, hi - 0.1).concat([[e * a * 0.52 + a * 0.3, hi - 0.2]]), 0)); }
    for (const e of [-0.6, 0, 0.6]) flower(o, [-0.02, e * w, rim - 0.082], 0.019, [-1, 0, 0], painted ? M.brass : M.dressed, undefined, 5);
  }, door(t));
  for (const k of range(N)) { const q = new Builder(); pinnacle(q, [0, 0, 0], 0.017, WALL - 0.34, 0.15, M.dressed, 3); b.place(q, 0.5 + k / 2, [...corner(R - 0.005, k), bell + 0.05]); }
  return { b, rail: t.oak ? 'balusters' : 'wall', stuff: t.oak ? { m: M.oak, layer: OAK } : { m: M.dressed }, wear: t.oak ? 0.5 : 0.6 };
};

/** Joiner's work, with round arches, bands of strapwork and brackets under the desk. */
const jacobean: Maker = (t, g) => {
  const b = new Builder(), { floor: F, rim } = t, w = R * TAN, low = F - 0.07, mid = F + 0.68, D = 0.022, plant = g.int(0, 2), band = g.int(0, 2), fat = g.chance(0.6);
  // One stout turned leg, and eight brackets that spring from it.
  sides(b, flat([[0.34, 0], [0.34, 0.09], [0.3, 0.13], [0.001, 0.13]])); spun(b, [0, 0, 0.12], ([[0.2, 0], [0.22, 0.04], [0.15, 0.09], [0.13, 0.13], ...(fat ? [[0.19, 0.3], [0.21, 0.42], [0.17, 0.55]] : [[0.1, 0.3], [0.11, 0.5]]), [0.11, low - 0.5], [0.15, low - 0.47], [0.11, low - 0.44], [0.12, low - 0.13]] as P2[]), M.dressed, 32);
  for (const k of range(N)) { const o = new Builder(); strap(o, [...curl([0.17, low - 0.36], 0.05, Math.PI / 2, 0.9).reverse(), ...range(14).map((i): P2 => { const u = i / 13; return [lerp(0.17, R - 0.07, u ** 1.3), low - 0.31 + 0.25 * u ** 0.7 + 0.03 * Math.sin(u * TAU)]; })], 0, () => 0.028, () => 0.035); b.place(o, 2 + (k + 0.5) / 2); }
  sides(b, flat([[0.1, low - 0.06], [R - 0.05, low - 0.05]]).map((run) => run.map((q) => ({ ...q, n: [0, -1] as P2 }))));
  tub(b, t, [[R - 0.05, low - 0.05], [R - 0.01, low - 0.045], [R + 0.025, low - 0.02], [R + 0.025, low + 0.02], [R, low + 0.04], [R, low + 0.14], [R + 0.016, low + 0.15], [R + 0.016, low + 0.17], [R - D, low + 0.18], [R - D, mid - 0.02], [R + 0.014, mid - 0.01], [R + 0.014, mid + 0.015], [R - D + 0.008, mid + 0.025], [R - D + 0.008, rim - 0.1], [R + 0.01, rim - 0.085], [R + 0.05, rim - 0.055], [R + 0.13, rim - 0.035], [R + 0.13, rim - 0.01], [R + 0.11, rim]]);
  faces(b, R - D, (o, k) => {
    const lo = low + 0.18, a = w * 0.56, spring = mid - 0.05 - a * 1.08, hi = mid - 0.03;
    // Two flat pillars and an arch of blocks, and something growing under it.
    for (const e of [-1, 1]) { o.block([-0.026, e * (a + 0.03) - 0.028, lo], [0, e * (a + 0.03) + 0.028, spring - 0.02], M.dressed); o.block([-0.036, e * (a + 0.03) - 0.036, spring - 0.022], [0, e * (a + 0.03) + 0.036, spring + 0.006], M.dressed); o.block([-0.036, e * (a + 0.03) - 0.036, lo], [0, e * (a + 0.03) + 0.036, lo + 0.05], M.dressed); for (const i of range(3)) o.turn(flat([[0.012, 0], [0.008, 0.008], [0.001, 0.01]]), [-0.026, e * (a + 0.03), lo + 0.1 + i * 0.06], M.dressed, 8); flower(o, [-0.002, e * w * 0.78, hi - 0.03], 0.026, [-1, 0, 0], M.dressed, undefined, 5); }
    for (const i of range(9)) { const q0 = Math.PI * (1 - (i + 0.06) / 9), q1 = Math.PI * (1 - (i + 0.94) / 9), key = i === 4, x = key ? 0.045 : i % 2 ? 0.03 : 0.022, r1 = a + (key ? 0.075 : 0.055); o.grid(2, 4, M.dressed, (m, j) => { const q = m ? q1 : q0, r = [a, a, r1, r1][j]; return { p: [j === 0 || j === 3 ? 0 : -x, Math.cos(q) * r, spring + Math.sin(q) * r], n: j === 0 || j === 3 ? unit([-0.4, Math.cos(q) * (j ? 1 : -1), Math.sin(q) * (j ? 1 : -1)]) : [-1, 0, 0], u: 0, v: 0, open: 0.9 }; }); }
    if (plant === 0) { for (const e of [-1, 1]) { tube(o, range(12).map((i): V3 => { const u = i / 11; return [-0.01, e * a * 0.62 * Math.sin(u * 2.6), lo + 0.03 + u * (spring - lo + a * 0.3)]; }), (u) => lerp(0.012, 0.005, u), M.dressed, 6); flower(o, [-0.004, e * a * 0.34, lo + 0.1], 0.036, [-1, 0, 0], M.dressed, undefined, 5); flower(o, [-0.004, e * a * 0.5, spring - 0.06], 0.045, [-1, 0, 0], M.dressed, undefined, 5); } flower(o, [-0.004, 0, spring + a * 0.42], 0.062); }
    else if (plant === 1) { const c = (lo + spring + a * 0.6) / 2, r = a * 0.72; follow(o, scaled(SLIM, 0.4), onWall([[0, c - r * 1.5], [-r, c], [0, c + r * 1.5], [r, c], [0, c - r * 1.5]], 0.004)); flower(o, [0, 0, c], r * 0.6); for (const e of [-1, 1]) for (const f of [-1, 1]) flower(o, [0, e * r * 0.85, c + f * r * 1.05], 0.02, [-1, 0, 0], M.dressed, undefined, 4); }
    else { spun(o, [-0.002, 0, lo + 0.02], [[0.05, 0], [0.03, 0.02], [0.02, 0.05], [0.05, 0.09], [0.06, 0.13], [0.045, 0.16]], M.dressed, 14); for (const i of range(5)) { const q = (i - 2) * 0.5, l = spring - lo - 0.12 + a * (i === 2 ? 0.55 : 0.2), tip: P2 = [Math.sin(q) * a * 0.95, lo + 0.16 + Math.cos(q * 0.7) * l]; tube(o, [[-0.008, 0, lo + 0.17], [-0.014, tip[0] * 0.4, lerp(lo + 0.17, tip[1], 0.55)], [-0.008, ...tip]], () => 0.006, M.dressed, 6); flower(o, [-0.004, ...tip], i === 2 ? 0.045 : 0.034, [-1, 0, 0], M.dressed, undefined, 5); } }
    // The band over it: rings that pass through each other, short arches, or scrolls back to back.
    const z = (mid + 0.02 + rim - 0.1) / 2, h = (rim - 0.12 - mid) / 2 - 0.02, x = -0.008, n = Math.round((2 * w) / (2 * h * 0.82));
    if (band === 0) for (const i of range(n)) { const y = ((i + 0.5) / n - 0.5) * 2 * w * 0.98; roll(o, ringOf(y, z, h * 0.86), 0.0085, 0.009 + (i % 2) * 0.004); flower(o, [x, y, z], h * 0.42, [-1, 0, 0], M.dressed, undefined, 5); }
    else if (band === 1) for (const i of range(n + 2)) { const s = (2 * w * 0.98) / (n + 2), y = (i + 0.5) * s - w * 0.98; roll(o, [[y - s * 0.42, z - h], [y - s * 0.42, z + h - s * 0.42], ...arcOf(y, s * 0.42, z + h - s * 0.42, 8), [y + s * 0.42, z - h]], 0.007, 0.01); flower(o, [x, y, z - h * 0.2], s * 0.3, [-1, 0, 0], M.dressed, undefined, 4); }
    else for (const e of [-1, 1]) { for (const f of [-1, 1]) roll(o, curl([e * w * 0.5 + f * w * 0.22, z], h * 0.85, f > 0 ? Math.PI : 0, f * e * 1.5), 0.0085, 0.01); flower(o, [x, e * w * 0.5, z], 0.018, [-1, 0, 0], M.dressed, undefined, 4); }
    for (const i of range(7)) { const y = ((i + 0.5) / 7 - 0.5) * 2 * w * 0.96, c = low + 0.09; o.grid(2, 5, M.dressed, (m, j) => { const q = (j / 4) * TAU; return { p: [m ? -D - 0.014 : -D, y + (m ? 0 : Math.cos(q) * 0.028), c + (m ? 0 : Math.sin(q) * 0.036)], n: unit([-1, Math.cos(q) * 0.5, Math.sin(q) * 0.5]), u: 0, v: 0, open: 1 }; }); } // lozenges along the foot
    void k;
  }, door(t));
  corners(b, R - 0.01, (o) => { spun(o, [0, 0, low + 0.18], ([[0.022, 0], [0.026, 0.03], [0.016, 0.06], [0.024, 0.14], [0.026, 0.22], [0.014, 0.36], [0.022, 0.4], [0.016, 0.44], [0.022, mid - low - 0.2]] as P2[]), M.dressed, 14); o.block([-0.02, -0.022, low + 0.03], [0.02, 0.022, low + 0.17], M.dressed); // half of a turned post, and a bracket under the desk
    strap(o, [...curl([0.036, mid + 0.06], 0.03, -Math.PI / 2, -0.8, 12).reverse(), ...range(9).map((i): P2 => { const u = i / 8; return [lerp(0.045, 0.115, u ** 2), lerp(mid + 0.1, rim - 0.055, u)]; })], 0, () => 0.019, () => 0.02); });
  return { b, rail: 'balusters', stuff: { m: M.oak, layer: g.pick([OAK, OAK, DARK]) }, wear: 0.45 };
};

/** Rays of light and dark wood let into a panel. */
function sunburst(b: Builder, y: number, z: number, ry: number, rz: number, n: number, out: number, up = false) {
  const put = (a: number, k: number): V3 => (up ? [y + Math.cos(a) * ry * k, Math.sin(a) * rz * k, z] : [-out, y + Math.cos(a) * ry * k, z + Math.sin(a) * rz * k]), nrm: V3 = up ? [0, 0, -1] : [-1, 0, 0];
  for (const i of range(n)) for (const e of [0, 1]) { const a = (i / n) * TAU, c = ((i + (e ? 0.5 : -0.5)) / n) * TAU, far = i % 2 ? 0.74 : 0.97, near = 0.16; b.grid(2, 2, M.oak, (k, j) => ({ p: k ? put(a, far) : put(j ? a : c, near), n: nrm, u: 0, v: 0, open: 0.95, layer: e ? PALE : PALE + 1 })); }
  b.grid(2, 21, M.oak, (i, j) => ({ p: put((j / 20) * TAU, i * 0.17), n: nrm, u: 0, v: 0, open: 0.95, layer: DARK })); const band = up ? 0.045 : 0.05; b.grid(2, 41, M.oak, (i, j) => ({ p: put((j / 40) * TAU, 1 + i * band), n: nrm, u: 0, v: 0, open: 0.95, layer: PALE }));
}
/** Walnut and limewood, about 1700: a bowl on a slender stem, panels with the sun inlaid, fruit hung over them. */
const classical: Maker = (t, g) => {
  const b = new Builder(), { floor: F, rim } = t, w = R * TAN, low = F - 0.05, neck = low - g.range(0.32, 0.42), D = 0.014, hung = g.chance(0.6), tall = g.chance(0.5), gilt = g.chance(0.4) ? M.brass : M.dressed;
  sides(b, flat([[0.3, 0], [0.3, 0.1], [0.27, 0.13], [0.001, 0.13]])); spun(b, [0, 0, 0.12], [[0.2, 0], [0.22, 0.035], [0.16, 0.07], [0.12, 0.1], [0.13, 0.14], [0.1, 0.18], [0.115, 0.34], [0.085, neck - 0.3], [0.08, neck - 0.24], [0.12, neck - 0.21], [0.08, neck - 0.18], [0.1, neck - 0.12]], M.dressed, 36);
  // The bowl bulges before it meets the sides, with a leaf up each corner.
  const curve = range(15).map((i): P2 => { const u = i / 14; return [lerp(0.09, R - 0.02, Math.sin((u * Math.PI) / 2) ** 0.75), lerp(neck, low, u ** 1.5)]; }); sides(b, flat(curve)); for (const k of range(N)) tube(b, curve.map(([r, z]): V3 => [...corner(r + 0.003, k), z]), (u) => lerp(0.008, 0.016, u), gilt, 7);
  tub(b, t, [[R - 0.02, low - 0.003], [R + 0.02, low + 0.005], [R + 0.035, low + 0.025], [R + 0.02, low + 0.045], [R + 0.008, low + 0.05], [R + 0.008, low + 0.1], [R - D, low + 0.115], [R - D, rim - 0.12], [R, rim - 0.11], [R + 0.01, rim - 0.09], [R + 0.05, rim - 0.07], [R + 0.06, rim - 0.05], [R + 0.1, rim - 0.03], [R + 0.1, rim - 0.012], [R + 0.08, rim]]);
  faces(b, R - D, (o) => {
    const a = w * 0.78, lo = low + 0.17, hi = rim - 0.17, line = oblong(-a, a, lo, hi); follow(o, scaled(SLIM, 0.42), onWall(line, 0.004)); const s = 0.035, x0 = 0.001, x1 = 0.014; // raised in the middle, with a slope all round
    for (const e of [-1, 1]) { o.grid(2, 2, M.dressed, (i, j) => ({ p: [j ? -x1 : -x0, e * (a - 0.022 - j * s), i ? hi - 0.022 - j * s : lo + 0.022 + j * s], n: unit([-1, e * 0.4, 0]), u: 0, v: 0, open: 0.9 })); o.grid(2, 2, M.dressed, (i, j) => ({ p: [j ? -x1 : -x0, (i * 2 - 1) * (a - 0.022 - j * s), (e > 0 ? hi : lo) - e * (0.022 + j * s)], n: unit([-1, 0, e * 0.4]), u: 0, v: 0, open: 0.9, layer: 1 })); }
    o.rect([-x1, -a + 0.022 + s, lo + 0.022 + s], [0, 2 * (a - 0.022 - s), 0], [0, 0, hi - lo - 0.044 - 2 * s], [-1, 0, 0], M.dressed); const c = lerp(lo, hi, hung ? 0.44 : 0.5), q = a - 0.022 - s - 0.022; sunburst(o, 0, c, q, tall ? q * 1.45 : q, 16, x1 + 0.0012);
    if (hung) swag(o, g, -w * 0.72, w * 0.72, rim - 0.16, 0.07, 0.017, -0.012, gilt); for (const i of range(7)) o.block([-0.05, ((i + 0.5) / 7 - 0.5) * 2 * w - 0.014, rim - 0.088], [-0.012, ((i + 0.5) / 7 - 0.5) * 2 * w + 0.014, rim - 0.062], M.dressed);
  }, door(t));
  corners(b, R - 0.008, (o) => { o.block([-0.012, -0.024, low + 0.11], [0.02, 0.024, rim - 0.11], M.dressed); follow(o, scaled(SLIM, 0.16), onWall(oblong(-0.012, 0.012, low + 0.2, rim - 0.2), 0.012)); flower(o, [-0.01, 0, rim - 0.15], 0.02, [-1, 0, 0], gilt, undefined, 5); });
  return { b, rail: 'twisted', stuff: { m: M.oak, layer: DARK }, wear: 0.25 };
};

/** Scott and his rivals: an arcade with saints in it on columns of every marble that could be had, and a rail of iron and brass. */
const gothic: Maker = (t, g) => {
  const b = new Builder(), { floor: F, rim } = t, w = R * TAN, low = F - 0.1, D = 0.1, [body, shafts, ground] = g.pick([[M.alabaster, M.marble, M.dressed], [M.dressed, M.marble, M.dressed], [M.white, M.marble, M.dressed]] as [Material, Material, Material][]), a = w * 0.72, lo = F + 0.1, head = rim - 0.17, rise = a * 1.45, spring = head - rise, hue = 4 + g.int(0, 3), C = 0.37;
  sides(b, flat([[0.54, 0], [0.54, 0.08], [0.5, 0.12], [0.5, 0.17], [0.47, 0.2], [0.001, 0.2]]), 0, ground); b.turn(base(0.15, 0.5), [0, 0, 0.19], M.dressed, 32); b.shaft([0, 0, 0.3], 0.15, low - 0.1, ground, 32);
  for (const k of range(N)) { const [x, y] = corner(C, k); b.turn(base(0.042, 0.3), [x, y, 0.19], M.dressed, 20); b.shaft([x, y, 0.27], 0.042, low - 0.19, shafts, 18); plainCapital(b, 'early', [x, y, low - 0.2], 0.042, 0.13); }
  sides(b, flat([[0.14, low - 0.075], [C + 0.1, low - 0.07], [C + 0.12, low - 0.045], [R - 0.05, low - 0.005], [R - 0.03, low]]));
  // Behind each arch a flat ground, in colour, and the floor of a niche before it.
  tub(b, t, [[R - 0.03, low - 0.002], [R + 0.03, low + 0.015], [R + 0.03, low + 0.04], [R + 0.004, low + 0.06], [R + 0.004, lo - 0.03], [R + 0.025, lo - 0.02], [R + 0.025, lo - 0.002], [R - D, lo], [R - D, head + 0.02], [R, head + 0.021], [R, rim - 0.12], [R + 0.02, rim - 0.11], [R + 0.02, rim - 0.075], [R + 0.06, rim - 0.05], [R + 0.07, rim - 0.03], [R + 0.07, rim - 0.008], [R + 0.05, rim]]);
  faces(b, R, (o, k) => {
    const line = pointed(0, a, a * 1.7, spring, 9), all: P2[] = [[-w, spring], ...line, [w, spring]]; o.grid(all.length, 2, M.dressed, (i, j) => ({ p: [0, all[i][0], j ? head + 0.022 : all[i][1]], n: [-1, 0, 0], u: 0, v: 0, open: 1 })); o.grid(line.length, 2, M.dressed, (i, j) => { const [y, z] = line[i]; return { p: [j ? D : 0, y, z], n: unit([0, -y, -a * 0.9]), u: 0, v: 0, open: j ? 0.4 : 0.8 }; }); for (const e of [-1, 1]) { o.grid(2, 2, M.dressed, (i, j) => ({ p: [0, e * lerp(a, w, i), j ? spring : lo], n: [-1, 0, 0], u: 0, v: 0, open: 1 })); o.grid(2, 2, M.dressed, (i, j) => ({ p: [i * D, e * a, j ? spring : lo], n: [0, -e, 0], u: 0, v: 0, open: 0.6 })); }
    o.rect([D - 0.001, -w, lo], [0, 2 * w, 0], [0, 0, head - lo + 0.02], [-1, 0, 0], M.limned, 0.6); const from = o.verts.length - 4; for (let i = from; i < o.verts.length; i++) { o.verts[i].layer = hue; o.verts[i].u = 1 + o.verts[i].u / 0.65; }
    follow(o, scaled(SLIM, 0.42), onWall(line, 0.012)); follow(o, scaled(SLIM, 0.28), onWall(trefoil(0, a * 0.96, spring - 0.01), -0.02)); dress(o, onWall(line.map(([y, z]): P2 => [y * 1.12, z + 0.01]), 0.014), 0.026, 3, 0.03);
    for (const e of [-1, 1]) { const y = e * (a + 0.006); o.turn(base(0.018, 0.25), [-0.016, y, lo], M.dressed, 14); o.shaft([-0.016, y, lo + 0.03], 0.018, spring - 0.05, shafts, 14); plainCapital(o, 'early', [-0.016, y, spring - 0.055], 0.018, 0.055); flower(o, [0, e * w * 0.76, head - 0.045], 0.024, [-1, 0, 0], M.brass, undefined, 5); }
    for (const e of [-0.72, -0.24, 0.24, 0.72]) flower(o, [-0.018, e * w, rim - 0.092], 0.02, [-1, 0, 0], M.dressed, undefined, 5); for (const e of [-0.5, 0.5]) { const r = 0.032; o.grid(2, 21, e > 0 === (k % 2 > 0) ? M.marble : M.limned, (i, j) => { const q = (j / 20) * TAU; return { p: [-0.006, e * w + Math.cos(q) * r * i, lo - 0.056 + Math.sin(q) * r * i], n: [-1, 0, 0], u: 0, v: 0, open: 1, layer: 5 }; }); }
    if (!t.who.has(k)) { const z = (lo + spring) / 2; for (const i of range(4)) for (const j of range(6)) flower(o, [D - 0.002, ((i + 0.5 + (j % 2 ? 0.25 : -0.25)) / 4 - 0.5) * 2 * a * 0.9, z + (j - 2.2) * 0.085], 0.022, [-1, 0, 0], M.brass, undefined, 4); }
  }, door(t));
  corners(b, R + 0.002, (o) => { o.turn(flat([[0.024, low + 0.05], [0.024, rim - 0.11]]), [0, 0, 0], shafts, 14); });
  b.mats.forEach((m, i) => { if (m === M.dressed && b.verts[i].p[2] > low) b.mats[i] = body; });
  return { b, rail: 'iron', treads: { m: M.dressed }, stuff: { m: M.dressed }, wear: 0.12 };
};
const MAKERS: Record<PulpitKind, Maker> = { chalice, jacobean, classical, gothic };

// ---- sounding boards, which throw his voice forward instead of up into the vault

/** What carries it, at his back: a board as wide as a side, with scrolls to its edges. */
function back(t: Pulpit, g: Rng, late: boolean): Builder {
  const b = new Builder(), z0 = t.rim - 0.02, z1 = t.board! + 0.04, w = R * TAN * 0.96, x = R - 0.045, a = w * 0.72, mid = z1 - 0.2 - a; b.block([x, -w, z0], [x + 0.045, w, z1], M.dressed);
  for (const e of [-1, 1]) { const o = new Builder(); strap(o, [...curl([0.07, z0 + 0.16], 0.06, -Math.PI / 2, 0.9).reverse(), ...range(16).map((i): P2 => { const u = i / 15; return [0.075 + 0.05 * Math.sin(u * Math.PI) - 0.055 * u, lerp(z0 + 0.1, z1 - 0.16, u)]; }), ...curl([0.06, z1 - 0.11], 0.045, -2.4, 0.8)], 0, () => 0.016, () => 0.022); b.place(o, e > 0 ? 3 : 1, [x + 0.022, e * (w - 0.02)]); }
  for (const [f, s] of [[2, 0.045], [0, 0]]) { const o = new Builder(); if (late) { follow(o, scaled(SLIM, 0.45), onWall(oblong(-a, a, z0 + 0.1, z1 - 0.1))); sunburst(o, 0, (z0 + z1) / 2, a * 0.8, a * 1.3, 16, 0.0015); } else { follow(o, scaled(SLIM, 0.45), onWall([[-a, z0 + 0.12], ...arcOf(0, a, mid), [a, z0 + 0.12], [-a, z0 + 0.12]])); flower(o, [0, 0, mid + a * 0.3], a * 0.42); for (const e of [-1, 1]) tube(o, curl([e * a * 0.42, z0 + 0.3], a * 0.34, e > 0 ? Math.PI : 0, e * 1.3).map(([y, z]): V3 => [-0.004, y, z]), () => 0.009, M.dressed, 6); } b.place(o, f, [x + s, 0]); }
  void g; return b;
}
function jacobeanBoard(t: Pulpit, g: Rng): Builder {
  const b = new Builder(), z = t.board!, Q = R + 0.2, w = Q * TAN, high = 0.17, open = g.chance(0.6), spike = g.chance(0.5);
  sides(b, flat([[Q - 0.05, z - 0.005], [Q, z], [Q, z + 0.03], [Q - 0.012, z + 0.04], [Q - 0.012, z + high], [Q + 0.01, z + high + 0.015], [Q + 0.05, z + high + 0.04], [Q + 0.06, z + high + 0.065], [0.001, z + high + 0.07]])); sides(b, flat([[0.001, z + 0.012], [Q - 0.04, z + 0.012]]).map((run) => run.map((q) => ({ ...q, n: [0, -1] as P2, open: 0.6 }))));
  // Under it ribs meet in a boss that hangs down, and drops hang from the corners.
  for (const k of range(N)) { const [x, y] = corner(Q - 0.06, k); tube(b, [[0, 0, z + 0.004], [x, y, z + 0.004]], () => 0.014, M.dressed, 7); drop(b, [...corner(Q - 0.03, k), z], 0.16); } sides(b, flat([[Q * 0.5, z + 0.014], [Q * 0.5, z - 0.012], [Q * 0.5 + 0.03, z - 0.012], [Q * 0.5 + 0.03, z + 0.014]]).map((run, i) => run.map((q) => ({ ...q, n: ([[-1, 0], [0, -1], [1, 0]] as P2[])[i] })))); drop(b, [0, 0, z + 0.01], 0.24); flower(b, [0, 0, z - 0.002], 0.14, [0, 0, -1]);
  faces(b, Q - 0.012, (o) => {
    for (const i of range(5)) { const y = ((i + 0.5) / 5 - 0.5) * 2 * w * 0.96; roll(o, ringOf(y, z + 0.1, 0.043), 0.008, 0.006); flower(o, [0, y, z + 0.1], 0.021, [-1, 0, 0], M.dressed, undefined, 4); } // and a fringe cut from thin board
    const s = (2 * w) / 6; for (const i of range(6)) { const y = (i + 0.5) * s - w; o.grid(9, 2, M.dressed, (k, j) => { const q = (k / 4 - 1) * s * 0.5; return { p: [0.002, y + q, j ? z + 0.005 : z - 0.07 * Math.sqrt(Math.max(0, 1 - (q / (s * 0.5)) ** 2)) - 0.01], n: [-1, 0, 0], u: 0, v: 0, open: 1 }; }); o.grid(9, 2, M.dressed, (k, j) => { const q = (k / 4 - 1) * s * 0.5; return { p: [0.016, y + q, j ? z + 0.005 : z - 0.07 * Math.sqrt(Math.max(0, 1 - (q / (s * 0.5)) ** 2)) - 0.01], n: [1, 0, 0], u: 0, v: 0, open: 0.7 }; }); }
    // On top, strapwork that rises to a point in the middle of each side.
    const top = z + high + 0.065; for (const e of [-1, 1]) { const o2 = new Builder(); strap(o2, [...curl([w * 0.72, 0.06], 0.05, -Math.PI / 2, -0.9).reverse(), ...range(12).map((i): P2 => { const u = i / 11; return [lerp(w * 0.72, 0.02, u), 0.01 + 0.2 * u ** 1.6]; })], 0, () => 0.014, (u) => lerp(0.03, 0.02, u)); o.place(o2, e > 0 ? 3 : 1, [0.0, 0, top]); } if (open) roll(o, ringOf(0, top + 0.09, 0.05), 0.011, 0); knob(o, 'ball', [0, 0, top + 0.2], 0.1);
  });
  for (const k of range(N)) { const at: V3 = [...corner(Q - 0.005, k), z + high + 0.065]; if (spike) b.turn(flat([[0.03, 0], [0.03, 0.03], [0.02, 0.04], [0.026, 0.06], [0.004, 0.3], [0.001, 0.305]]), at, M.dressed, 0, 4); else knob(b, 'ball', at, 0.24); }
  return b;
}
function classicalBoard(t: Pulpit, g: Rng): Builder {
  const b = new Builder(), z = t.board!, Q = R + 0.3, w = Q * TAN, c = 0.12, gilt = g.chance(0.6) ? M.brass : M.dressed, form = g.pick(['ogee', 'ogee', 'scrolls', 'flat'] as const), top = z + c + 0.145;
  sides(b, flat([[Q - 0.06, z - 0.004], [Q - 0.012, z], [Q, z + 0.01], [Q, z + 0.03], [Q - 0.014, z + 0.036], [Q - 0.014, z + c], [Q, z + c + 0.012], [Q + 0.006, z + c + 0.05], [Q + 0.07, z + c + 0.075], [Q + 0.08, z + c + 0.11], [Q + 0.1, z + c + 0.13], [Q + 0.1, z + c + 0.142], [0.001, top]])); sides(b, flat([[0.001, z + 0.008], [Q - 0.05, z + 0.008]]).map((run) => run.map((q) => ({ ...q, n: [0, -1] as P2, open: 0.65 }))));
  sunburst(b, 0, z + 0.0065, Q * 0.72, Q * 0.72, 24, 0, true);
  faces(b, Q - 0.014, (o) => { const n = Math.round((2 * w) / 0.06); for (const i of range(n)) o.block([-0.045, ((i + 0.5) / n - 0.5) * 2 * w - 0.015, z + c + 0.02], [-0.008, ((i + 0.5) / n - 0.5) * 2 * w + 0.015, z + c + 0.056], M.dressed); swag(o, g, -w * 0.84, w * 0.84, z + c - 0.012, 0.055, 0.015, -0.004, gilt); });
  let tip = top; if (form === 'ogee') { const H = g.range(0.55, 0.75), pts = range(17).map((i): P2 => { const u = i / 16; return [lerp(Q - 0.02, 0.05, 0.5 - 0.5 * Math.cos(Math.PI * u ** 0.8)) * (1 - 0.1 * Math.sin(u * Math.PI)), top - 0.003 + H * u]; }); sides(b, flat(pts)); for (const k of range(N)) tube(b, pts.map(([r, h]): V3 => [...corner(r + 0.002, k), h]), (u) => lerp(0.016, 0.009, u), gilt, 7); tip += H - 0.01; }
  if (form === 'scrolls') { const H = g.range(0.6, 0.8); for (const k of range(N)) { const o = new Builder(); strap(o, [...curl([Q - 0.06, 0.075], 0.07, -0.3, -0.85).reverse(), ...range(20).map((i): P2 => { const u = i / 19; return [lerp(Q - 0.08, 0.05, u ** 0.8), 0.145 + (H - 0.145) * (0.3 * u + 0.7 * u * u * (3 - 2 * u))]; })], 0, () => 0.026, (u) => lerp(0.05, 0.03, u)); crocket(o, [-Q * 0.55, 0, H * 0.45], [-0.7, 0, 0.7], [0.7, 0, 0.7], 0.09, gilt); b.place(o, 2 + (k + 0.5) / 2, [0, 0, top]); } tip += H - 0.02; }
  if (form !== 'flat') { spun(b, [0, 0, tip - 0.02], [[0.07, 0], [0.08, 0.03], [0.04, 0.06]], gilt, 20); knob(b, 'urn', [0, 0, tip + 0.03], 0.36, gilt); } else knob(b, 'urn', [0, 0, top], 0.5, gilt); if (form !== 'scrolls') for (const k of range(N)) knob(b, 'urn', [...corner(Q + 0.02, k), top - 0.002], 0.2, gilt);
  return b;
}
function gothicBoard(t: Pulpit): Builder {
  const b = new Builder(), z = t.board!, Q = R + 0.1, w = Q * TAN; sides(b, flat([[Q - 0.05, z + 0.1], [Q, z + 0.11], [Q, z + 0.36], [Q + 0.03, z + 0.38], [Q + 0.03, z + 0.42], [Q * 0.8, z + 0.45], [0.02, z + 1.4]])); b.grid(7, 33, M.starred, (i, j) => { const q = i / 6, a = (j / 32) * TAU; return { p: [Math.cos(a) * q * Q, Math.sin(a) * q * Q, z + 0.11 + 0.2 * Math.sqrt(1 - q * q * 0.98)], n: unit([-Math.cos(a) * q * 0.6, -Math.sin(a) * q * 0.6, -1]), u: 1.5 + Math.cos(a) * q * 0.5, v: 0.6 + Math.sin(a) * q * 0.5, open: 0.6 }; });
  faces(b, Q, (o) => { const line = ogee(w * 0.92, 0.3, 7).map(([y, h]): P2 => [y, h + z]); follow(o, scaled(SLIM, 0.5), onWall(line, 0.012)); follow(o, scaled(SLIM, 0.34), onWall(trefoil(0, w * 0.82, z - 0.01), 0)); dress(o, onWall(line, 0.02), 0.045, 4, 0.06, M.brass); o.grid(line.length, 2, M.dressed, (i, j) => ({ p: [0, line[i][0], j ? z + 0.37 : line[i][1]], n: [-1, 0, 0], u: 0, v: 0, open: 1 })); o.grid(line.length, 2, M.dressed, (i, j) => ({ p: [0.05, line[i][0], j ? z + 0.37 : line[i][1]], n: [1, 0, 0], u: 0, v: 0, open: 0.7 })); });
  for (const k of range(N)) { const q = new Builder(); q.turn(flat([[0.001, -0.14], [0.03, -0.09], [0.02, -0.05], [0.026, 0]]), [0, 0, 0], M.dressed, 8); pinnacle(q, [0, 0, 0], 0.024, 0.42, 0.28, M.dressed, 3); b.place(q, 0.5 + k / 2, [...corner(Q + 0.01, k), z]); for (const i of range(7)) { const u = (i + 0.5) / 7.5; crocket(b, [...corner(lerp(Q * 0.8, 0.02, u), k), lerp(z + 0.45, z + 1.4, u)], unit([...corner(1, k), 0]), [0, 0, 1], lerp(0.06, 0.03, u), M.brass, 7); } }
  finial(b, [0, 0, z + 1.39], 0.07, M.brass); return b;
}
/** An hour's sand, in a cage of iron on the edge of the desk. He was expected to turn it. */
function hourglass(b: Builder, at: V3) {
  const [x, y, z] = at; tube(b, [[x + 0.1, y, z - 0.14], [x + 0.02, y, z - 0.1], [x, y, z]], () => 0.007, M.iron, 7); for (const h of [0, 0.1, 0.2]) tube(b, ringOf(0, 0, 0.052, 18).map(([c, s]): V3 => [x + c, y + s, z + h]), () => 0.005, M.iron, 6); for (const k of range(4)) { const a = (k / 4) * TAU + 0.5; tube(b, [[x + Math.cos(a) * 0.052, y + Math.sin(a) * 0.052, z], [x + Math.cos(a) * 0.052, y + Math.sin(a) * 0.052, z + 0.2]], () => 0.004, M.iron, 6); }
  for (const e of [0.006, 0.186]) b.turn(flat([[0.001, 0], [0.04, 0.001], [0.04, 0.01], [0.001, 0.011]]), [x, y, z + e], M.oak, 20); b.turn(rounded([[0.034, 0.018], [0.038, 0.05], [0.022, 0.085], [0.005, 0.1], [0.022, 0.115], [0.038, 0.15], [0.034, 0.185]], 4), [x, y, z], M.white, 20);
}

/** All of it, standing with its middle at the origin. */
export function buildPulpit(b: Builder, p: Plan, part: 'pulpit' | 'stair' | 'board') {
  const t = pulpitOf(p), own = (name: string) => stream(p.salt, 'pulpit', 'made', name), made = MAKERS[t.kind](t, own('body')), all = new Builder(), late = t.kind === 'classical', { board } = p.history.pulpit;
  if (part === 'pulpit') {
    clad(made.b, made.stuff, made.wear); all.append(made.b); const g = own('desk'), c = new Builder(), hue = g.pick([0, 0, 0, 1, 2]);
    // A velvet cushion for his book, in front, with a tassel at each corner.
    cushion(c, R - 0.13, R + 0.1, R * TAN * 0.86, t.rim + 0.002, 0.07, hue); all.append(c); if (t.kind === 'jacobean' && g.chance(0.6)) hourglass(all, [-Math.SQRT1_2 * (R + 0.17), Math.SQRT1_2 * (R + 0.17) * t.turn, t.rim + 0.03]);
  } else if (part === 'stair') { const s = stair(t, made.rail, t.kind === 'gothic' ? M.marble : M.dressed); clad(s, made.treads ?? made.stuff, made.wear + (made.treads ? 0.1 : 0)); s.verts.forEach((v, i) => { if (s.mats[i] === M.brass) v.layer = POLISHED; }); all.append(s); }
  else if (t.board && board) { const style = board.style, s = new Builder(), stuff = { m: M.oak, layer: made.stuff.m === M.oak ? made.stuff.layer! : late ? DARK : OAK }; if (style !== 'gothic' || !late) s.append(back(t, own('back'), style === 'classical')); s.append(style === 'classical' ? classicalBoard(t, own('board')) : style === 'gothic' ? gothicBoard(t) : jacobeanBoard(t, own('board'))); clad(s, stuff, style === 'jacobean' ? 0.4 : 0.2); all.append(s); }
  const q = R * 0.7, boxes: [V3, V3][] = [[[-q, -q, t.floor - 0.1], [q, q, t.floor]], [[-q * 1.1, -q * 1.1, t.floor], [-q * 0.95, q * 1.1, t.rim - 0.05]], [[-0.14, -0.14, 0], [0.14, 0.14, t.floor]], [[0.5, -OUTER * 0.5, t.floor * 0.3], [OUTER * 0.8, OUTER * 0.5, t.floor * 0.5]], ...(t.board ? [[[-q * 1.25, -q * 1.25, t.board + 0.05], [q * 1.25, q * 1.25, t.board + 0.2]], [[R - 0.05, -0.2, t.rim], [R, 0.2, t.board]]] as [V3, V3][] : [])];
  dimmed(all, boxes, t.top + 0.3, [-1.55, -1.55, 0], [3.1, 3.1]); b.place(all, t.side > 0 ? 0 : 2, t.at);
}
/** Whoever stands under the arch on side `k`. */
export function preachers(b: Builder, p: Plan, k: number) {
  const t = pulpitOf(p), own = new Builder(), g = stream(p.salt, 'pulpit', 'figure', k), low = t.floor + 0.1, tall = t.rim - 0.17 - low - 0.05, a = (k / N) * TAU, o = new Builder(); stand(own, g, t.who.get(k)!, [-0.045, 0, 0], tall, 0.15, M.alabaster, 0.08); for (const v of own.verts) v.open *= lerp(1, 0.6, Math.min(1, Math.max(0, v.p[0] + 0.1) / 0.14)); o.place(own, (4 * k) / N + 2, [Math.cos(a) * (R - 0.0), Math.sin(a) * (R - 0.0), low]); b.place(o, t.side > 0 ? 0 : 2, t.at);
}
