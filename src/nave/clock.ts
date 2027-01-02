/**
 * The clock in the north transept, under the windows of its end wall. `clock.wgsl` draws the dial and its hands, which go by the sun outside; this builds the
 * case round it. Four kinds: the earth with the sun and the moon going round it, as at Exeter (`planets`); a sky of stars with the hours round it, as at Wells
 * (`stars`); a black face with gold figures (`georgian`); and what the Victorians thought the Middle Ages would have liked (`gothic`).
 *
 * All is made against a wall at x = 0 that faces -x, with the middle of the dial at y = z = 0. Someone who stands before it has -y on their right.
 */
import type { V3 } from '../capital';
import { Builder, lerp, M, unit, type Material } from '../geometry/mesh';
import { stream } from '../rng';
import { gableOf } from './build';
import type { ClockKind } from './history';
import { tube } from './memorials';
import { foiled, pointed, trefoil } from './parts';
import type { Plan } from './plan';
import { SLIM } from './profiles';
import { crocket, dress, finial, flat, flower, follow, ogee, onWall, pinnacle, scaled } from './tabernacle';
import { around, clad, curl, fronton, knob, spun, strap, swag } from './throne';

type P2 = [number, number];
const TAU = Math.PI * 2, range = (n: number) => Array.from({ length: n }, (_, i) => i), RED = 4, BLUE = 5, GREEN = 6, BLACK = 5; // layers: whole paint on M.limned, and black wood on M.iron
/** In the order of their numbers in `clock.wgsl`, from 1. */
export const CLOCKS: ClockKind[] = ['planets', 'stars', 'georgian', 'gothic'];
export interface Clock { kind: ClockKind; year: number; /** Middle of the dial, and its radius. */ at: V3; r: number; /** The case: half its width, how far it comes out, and its foot and its top, from the middle of the dial. */ half: number; deep: number; foot: number; top: number; /** Radius and height of the second dial, for minutes, if there is one. */ second?: { r: number; z: number } }
/** What the shader is told of it besides the time. */
export const dialOf = (p: Plan): [number, number] => { const { clock } = p.history; return clock ? [CLOCKS.indexOf(clock.kind) + 1, stream(p.salt, 'clock', 'colours').next()] : [0, 0]; };

export function clockOf(p: Plan): Clock | undefined {
  const { clock: h } = p.history; if (!h) return undefined;
  // From a little over the heads of visitors to the string under the windows.
  const low = 1.42, room = gableOf(p, 'north').picture[1] - 0.42 - low, { kind } = h, second = kind === 'planets' && !!h.minutes && room > 3;
  // Everything over and under the dial, in radii.
  const [under, over, wide] = { planets: [1.8, second ? 2.32 : 1.8, 1.42], stars: [1.62, 1.92, 1.3], georgian: [1.72, 1.86, 1.2], gothic: [1.74, 2.3, 1.34] }[kind], r = Math.min(1.02, room / (under + over));
  return { kind, year: h.year, at: [-p.cross.gable, p.cross.y, low + under * r + (room - (under + over) * r) * 0.5], r, half: wide * r, deep: kind === 'georgian' ? 0.2 : 0.3, foot: -under * r, top: over * r, ...(second && { second: { r: 0.4 * r, z: 1.88 * r } }) };
}

// ---- pieces

const plan = (out: number, w: number): P2[] => [[0, -w], [out, -w], [out, w], [0, w]];
/** A ring of mouldings round a point on the wall: each point of the profile is how far from the middle and how far out. */
function hoop(b: Builder, [cy, cz]: P2, profile: P2[], m: Material = M.dressed, layer?: number, n = 72) {
  for (const run of flat(profile)) b.grid(n + 1, run.length, m, (i, j) => { const a = (i / n) * TAU, q = run[j], c = Math.cos(a), s = Math.sin(a); return { p: [-q.p[1], cy + c * q.p[0], cz + s * q.p[0]], n: [q.n[1] > 0 ? -q.n[1] : -q.n[1], c * q.n[0], s * q.n[0]], u: 0, v: 0, open: 1, layer }; });
}
const shut = (w: number, z0: number, z1: number): P2[] => [[-w, z0], [-w, z1], [w, z1], [w, z0], [-w, z0]];
const panel = (b: Builder, x: number, y0: number, y1: number, z0: number, z1: number, m: Material, layer?: number, open = 1) => b.grid(2, 2, m, (i, j) => ({ p: [x, i ? y1 : y0, j ? z1 : z0], n: [-1, 0, 0], u: i * (y1 - y0), v: j * (z1 - z0), open, layer }));
/** The dial itself, square or round. */
function face(b: Builder, c: Clock, x: number, reach: number, sheet: number, round: boolean) {
  const wear = c.r / 2; if (!round) { b.grid(2, 2, M.dial, (i, j) => ({ p: [x, (i * 2 - 1) * reach * c.r, (j * 2 - 1) * reach * c.r], n: [-1, 0, 0], u: -(i * 2 - 1) * reach, v: (j * 2 - 1) * reach, open: 0.97, layer: sheet, wear })); return; }
  b.grid(2, 73, M.dial, (i, j) => { const a = (j / 72) * TAU, q = i * reach; return { p: [x, Math.cos(a) * q * c.r, Math.sin(a) * q * c.r], n: [-1, 0, 0], u: -Math.cos(a) * q, v: Math.sin(a) * q, open: 0.97, layer: sheet, wear }; });
}
const motto = (b: Builder, c: Clock, x: number, w: number, z0: number, z1: number, sheet: number) => b.grid(2, 2, M.dial, (i, j) => ({ p: [x, lerp(w, -w, i), lerp(z1, z0, j)], n: [-1, 0, 0], u: 10 + i, v: j, open: 0.97, layer: sheet, wear: c.r / 2 }));
/** Gold flowers, set along a line. */
const row = (b: Builder, x: number, y0: number, y1: number, z: number, n: number, r: number) => { for (const i of range(n)) flower(b, [x, lerp(y0, y1, (i + 0.5) / n), z], r, [-1, 0, 0], M.brass, undefined, 5); };
/** What carries it: mouldings that step back to the wall, with a band of flowers between two of them. */
function bracket(b: Builder, out: number, w: number, top: number, foot: number, band: number) {
  const h = top - foot, step = (k: number): [number, number] => [out * (1 - 0.72 * k), w - w * 0.2 * k];
  for (const [k, z, high] of [[0, 1, 0.16], [0.28, 0.72, 0.1], [0.62, 0.36, 0.1], [1, 0.12, 0.12]] as const) { const [o, v] = step(k), t = foot + z * h, q = high * h; around(b, plan(o, v), flat([[-0.06, t - q], [0.0, t - q * 0.7], [0.018, t - q * 0.35], [0.018, t], [-0.14, t]]), 0); }
  for (const [k0, k1, z0, z1, layer] of [[0.28, 0, 0.72, 0.87, BLACK], [0.62, 0.28, 0.36, 0.64, -1], [1, 0.62, 0.12, 0.28, -1]] as const) { const [, v0] = step(k0), [o1, v1] = step(k1); around(b, [[0, -v1], [o1 - 0.04, -v1], [o1 - 0.04, v1], [0, v1]], flat([[(v0 - v1) * 0.6, foot + z0 * h], [0, foot + z1 * h]]), 0, layer < 0 ? M.dressed : M.iron); }
  for (let i = b.verts.length - 1; i >= 0 && i > b.verts.length - 400; i--) if (b.mats[i] === M.iron) b.verts[i].layer = BLACK;
  row(b, -out + 0.06, -w * 0.92, w * 0.92, foot + 0.79 * h, band, h * 0.07);
}

// ---- the four kinds

type Maker = (b: Builder, c: Clock, sheet: number, g: ReturnType<typeof stream>) => void;
/** Painted boards, red gables along the top with gold on them, and perhaps a second dial over those. */
const planets: Maker = (b, c, sheet, g) => {
  const { r, deep: D, half: W } = c, q = 1.13 * r, low = -q - 0.25 * r, high = q + 0.05 * r, trim = g.pick([RED, RED, GREEN]), x = -D + 0.07;
  b.block([-D + 0.08, -W + 0.01, low - 0.02], [0, W - 0.01, high + 0.1], M.dressed); face(b, c, x - 0.004, q / r, sheet, false); motto(b, c, x - 0.012, q, low + 0.05 * r, -q - 0.065 * r, sheet);
  follow(b, scaled(SLIM, 1.25), onWall(shut(q + 0.014, -q, q), -x + 0.008)); follow(b, scaled(SLIM, 0.4), onWall(shut(q - 0.014, -q + 0.028, q - 0.028), -x + 0.01), M.limned, RED); 
  // A tall panel on each side, black, with gold in it: an arch with cusps, and a chain.
  for (const e of [-1, 1]) { const y = e * (q + W) * 0.5, w = (W - q) * 0.5 - 0.03, o = -D; b.block([o, y - w - 0.026, low], [x, y + w + 0.026, high], M.dressed); for (const [z0, z1] of [[low + 0.04, -0.03], [0.03, high - 0.04]]) { panel(b, o - 0.002, y - w, y + w, z0, z1, M.iron, BLACK); follow(b, scaled(SLIM, 0.35), onWall([[y - w, z0], [y - w, z1], [y + w, z1], [y + w, z0], [y - w, z0]], D + 0.004), M.brass); tube(b, onWall(trefoil(y, w * 0.86, z1 - w * 1.5).concat([[y + w * 0.86, z0 + 0.03]]), D + 0.006), () => 0.006, M.brass, 6);
    const n = Math.round((z1 - z0 - w * 2.4) / (w * 1.7)); for (const i of range(n)) { const z = lerp(z0 + w * 0.8, z1 - w * 2.5, (i + 0.5) / n); if (i % 2) flower(b, [o - 0.005, y, z], w * 0.52, [-1, 0, 0], M.brass, undefined, 5); else tube(b, range(17).map((k): V3 => { const a = (k / 16) * TAU; return [o - 0.008, y + Math.cos(a) * w * 0.34, z + Math.sin(a) * w * 0.7]; }), () => 0.0075, M.brass, 6); } } }
  // The cornice: a black band with gold flowers under a ledge.
  around(b, plan(D, W), flat([[0, high - 0.01], [0.012, high], [0.012, high + 0.02], [-0.005, high + 0.03], [-0.005, high + 0.12], [0.05, high + 0.15], [0.07, high + 0.18], [0.07, high + 0.21], [-0.1, high + 0.23]]), 0); panel(b, -D + 0.004, -W + 0.01, W - 0.01, high + 0.03, high + 0.12, M.iron, BLACK); row(b, -D + 0.002, -W, W, high + 0.075, 16, 0.034);
  const n = 9, z = high + 0.2, step = (2 * W + 0.06) / n, tall = (c.second ? 0.27 : 0.3) * r; for (const i of range(n)) { const y = -W - 0.03 + (i + 0.5) * step, line = onWall(ogee(step * 0.42, tall, 6).map(([s, h]): P2 => [y + s, z + h]), D + 0.03); follow(b, scaled(SLIM, 0.5), line, M.limned, trim); for (const t of [0.3, 0.55]) for (const e of [-1, 1]) { const a = line[Math.round(lerp(e < 0 ? 0 : line.length - 1, (line.length - 1) / 2, t))]; crocket(b, a, [0, e, 0], [0, 0, 1], 0.045, M.brass, 6); } finial(b, [-D - 0.03, y, z + tall - 0.01], 0.035, M.brass); }
  bracket(b, D, W, low, c.foot, 14);
  const s = c.second; if (!s) return; b.block([-D * 0.55, -0.05, high + 0.2], [0, 0.05, s.z], M.dressed);
  b.grid(2, 73, M.dial, (i, j) => { const a = (j / 72) * TAU; return { p: [-D * 0.62, Math.cos(a) * i * s.r, s.z + Math.sin(a) * i * s.r], n: [-1, 0, 0], u: 20 - Math.cos(a) * i, v: Math.sin(a) * i, open: 0.97, layer: sheet, wear: s.r / 2 }; }); hoop(b, [0, s.z], [[s.r + 0.035, 0], [s.r + 0.035, D * 0.62], [s.r + 0.025, D * 0.62 + 0.028], [s.r, D * 0.62 + 0.032], [s.r - 0.012, D * 0.62 - 0.002]]);
};
/** A stone case, like the gatehouse of a small castle. */
const stars: Maker = (b, c, sheet) => {
  const { r, deep: D, half: W } = c, q = 1.06 * r, low = -q - 0.06, high = q + 0.06, x = -D + 0.08;
  b.block([x + 0.01, -W + 0.02, low], [0, W - 0.02, high], M.dressed); face(b, c, x, q / r, sheet, false); follow(b, scaled(SLIM, 1.5), onWall(shut(q + 0.02, -q - 0.02, q + 0.02), -x + 0.01)); follow(b, scaled(SLIM, 0.34), onWall(shut(q - 0.012, -q + 0.012, q - 0.012), -x + 0.008), M.brass);
  for (const e of [-1, 1]) { // a turret at each side, with panels one over another
    const y = e * (q + W) * 0.5, w = (W - q) * 0.5 - 0.02; b.block([-D, y - w, low], [0, y + w, high + 0.05], M.dressed); const n = 3; for (const i of range(n)) { const z0 = lerp(low + 0.03, high - 0.03, i / n) + 0.02, z1 = lerp(low + 0.03, high - 0.03, (i + 1) / n) - 0.02, a = w * 0.68; follow(b, scaled(SLIM, 0.32), onWall([[y - a, z0], ...trefoil(y, a, z1 - a * 1.5), [y + a, z0], [y - a, z0]], D + 0.002)); panel(b, -D - 0.001, y - a, y + a, z0, z1 - a * 1.6, M.limned, i % 2 ? RED : GREEN); flower(b, [-D - 0.004, y, (z0 + z1) * 0.5 - a * 0.4], a * 0.42, [-1, 0, 0], M.brass, undefined, 5); }
    pinnacle(b, [-D + w, y, high + 0.24], w * 0.66, r * 0.12, r * 0.3, M.dressed, 4); }
  around(b, plan(D, W), flat([[0, high], [0.03, high + 0.03], [0.03, high + 0.05], [0.0, high + 0.07], [0.0, high + 0.14], [0.05, high + 0.18], [0.05, high + 0.22], [-0.12, high + 0.23]]), 0); row(b, -D + 0.001, -W, W, high + 0.105, 13, 0.03);
  const n = 7, v = (W - (W - q) - 0.02) / n; for (const i of range(n)) { const y = (i * 2 - n + 1) * v; b.block([-D - 0.03, y - v * 0.55, high + 0.22], [-D + 0.05, y + v * 0.55, high + 0.34], M.dressed); b.run(flat([[-0.006, 0], [0.012, 0.012], [0.012, 0.024], [-0.05, 0.05]]), [-D - 0.03, y - v * 0.62, high + 0.33], [-D - 0.03, y + v * 0.62, high + 0.33], [-1, 0, 0], [0, 0, 1]); }
  bracket(b, D, W, low + 0.02, c.foot, 11);
};
/** A round face in a gilded rim, with a gable over it and two scrolls under it. */
const georgian: Maker = (b, c, sheet, g) => {
  const { r, deep: D, half: W } = c, x = -D + 0.03, q = 1.0;
  face(b, c, x, q, sheet, true); hoop(b, [0, 0], [[r + 0.12, 0], [r + 0.12, D - 0.05], [r + 0.095, D - 0.02], [r + 0.085, D + 0.01], [r + 0.055, D + 0.035], [r + 0.03, D + 0.035]]); hoop(b, [0, 0], [[r + 0.034, D + 0.03], [r + 0.03, D + 0.046], [r + 0.012, D + 0.05], [r - 0.002, D + 0.03], [r - 0.006, D - 0.032]], M.brass);
  // The board behind it, its shoulders, and the mouldings above and below.
  const low = -r * 1.16, high = r * 1.2; b.block([-D * 0.45, -W + 0.02, low], [0, W - 0.02, high], M.dressed); follow(b, scaled(SLIM, 0.5), onWall(shut(W - 0.05, low + 0.03, high - 0.03), D * 0.45 + 0.004)); for (const e of [-1, 1]) for (const f of [-1, 1]) { const at: P2 = [e * (W - 0.17 * r), f * 0.99 * r]; flower(b, [-D * 0.45 - 0.004, ...at], r * 0.075, [-1, 0, 0], M.brass, undefined, 6); }
  for (const [z, f] of [[high, 1], [low, -1]] as const) around(b, plan(D * 0.45, W), flat(([[0, -0.04], [0.02, -0.03], [0.03, 0.0], [0.075, 0.025], [0.085, 0.055], [-0.05, 0.065]] as P2[]).map(([o, h]): P2 => [o, z + h * f]).sort((a, d) => (f > 0 ? 0 : d[1] - a[1]) * -1)), 0);
  const top = new Builder(), kind = g.pick(['pediment', 'round', 'swans'] as const); fronton(top, g, kind, W * 0.96, 0, M.brass); const size = Math.min(1, (c.top - high - 0.08) / Math.max(0.2, top.verts.reduce((m, v) => Math.max(m, v.p[2]), 0)));
  for (const v of top.verts) { v.p = [(v.p[0] - 0.34) * 0.36, v.p[1], v.p[2] * size + high + (kind === 'swans' ? 0.025 : 0.065)]; const m = unit([v.n[0] / 0.36, v.n[1], v.n[2] / size]); v.n = m; } b.append(top); if (kind === 'swans') knob(b, 'ball', [-0.06, 0, high + 0.06], r * 0.3, M.brass);
  for (const e of [-1, 1]) { const h = low - 0.05 - c.foot, y = e * W * 0.78, line: P2[] = [...curl([0.105, low - 0.05 - h * 0.24], h * 0.2, Math.PI / 2, -0.95, 20).reverse(), ...range(12).map((i): P2 => { const u = i / 11; return [lerp(0.1, 0.035, u) * (1 - 0.25 * Math.sin(u * Math.PI)), lerp(low - 0.05 - h * 0.05, c.foot + h * 0.16, u)]; }), ...curl([0.052, c.foot + h * 0.13], h * 0.1, Math.PI, 0.9, 14)]; strap(b, line, y, () => 0.055, () => 0.026); b.block([-0.05, y - 0.05, c.foot + h * 0.12], [0, y + 0.05, low - 0.04], M.dressed); }
  swag(b, g, -W * 0.68, W * 0.68, low - 0.1, r * 0.17, 0.026, -0.02, M.brass); flower(b, [-0.02, 0, low - 0.1], r * 0.1, [-1, 0, 0], M.brass, undefined, 7);
};
/** Oak with a pointed gable between two pinnacles, and a good deal of gold. */
const gothic: Maker = (b, c, sheet) => {
  const { r, deep: D, half: W } = c, x = -D + 0.05, q = 1.08 * r, low = -q - 0.05, spring = q * 0.25;
  face(b, c, x, 1, sheet, true); hoop(b, [0, 0], [[r + 0.055, D - 0.06], [r + 0.05, D - 0.015], [r + 0.03, D + 0.012], [r + 0.008, D + 0.0], [r - 0.004, D - 0.052]]); hoop(b, [0, 0], [[r + 0.012, D + 0.004], [r + 0.006, D + 0.014], [r - 0.004, D + 0.01], [r - 0.008, D - 0.045]], M.brass);
  // Behind it a blue ground with gold on it, and trefoils where there is room.
  const arch = pointed(0, W - 0.14, (W - 0.14) * 1.5, spring, 12), peak = Math.max(...arch.map(([, z]) => z)), ground = (y0: number, y1: number, z0: number, z1: number) => b.grid(2, 2, M.limned, (i, j) => ({ p: [x + 0.02, i ? y1 : y0, j ? z1 : z0], n: [-1, 0, 0], u: 1 + (i * (y1 - y0)) / 0.65, v: j * (z1 - z0), open: 0.85, layer: BLUE })); ground(-W + 0.1, W - 0.1, low, spring);
  b.grid(arch.length, 2, M.limned, (i, j) => { const [y, z] = arch[i]; return { p: [x + 0.02, y, j ? z : spring], n: [-1, 0, 0], u: 1 + (y + W) / 0.65, v: (j ? z : spring) - low, open: 0.85, layer: BLUE }; });
  for (const e of [-1, 1]) { const at: P2 = [e * (q - 0.13 * r), low + 0.19 * r]; tube(b, onWall(foiled(at, 0.17 * r, 3, Math.PI / 2), -x), () => 0.012, M.brass, 6); flower(b, [x, ...at], 0.05 * r, [-1, 0, 0], M.brass, undefined, 5); } { const at: P2 = [0, lerp(r, peak, 0.5) + 0.03]; flower(b, [x, ...at], Math.max(0.03, (peak - r) * 0.2), [-1, 0, 0], M.brass, undefined, 6); }
  follow(b, scaled(SLIM, 1.1), onWall(arch, -x + 0.05)); follow(b, scaled(SLIM, 0.4), onWall(arch.map(([y, z]): P2 => [y * 0.965, spring + (z - spring) * 0.965]), -x + 0.03), M.brass);
  // The gable: two straight slopes, crocketed, with cusps in the corner over the arch.
  const t = c.top - 0.16 * r, rake: P2[] = [[-W + 0.05, spring + 0.12], [0, t], [W - 0.05, spring + 0.12]], fine = range(13).map((i): P2 => { const u = i / 6; return u <= 1 ? [lerp(rake[0][0], 0, u), lerp(rake[0][1], t, u)] : [lerp(0, rake[2][0], u - 1), lerp(t, rake[2][1], u - 1)]; });
  const under = (y: number) => { let z = spring; for (let i = 1; i < arch.length; i++) { const [a, d] = [arch[i - 1], arch[i]]; if (y >= Math.min(a[0], d[0]) && y <= Math.max(a[0], d[0]) && a[0] !== d[0]) z = Math.max(z, lerp(a[1], d[1], (y - a[0]) / (d[0] - a[0]))); } return z; }, roof = (y: number) => lerp(t, rake[0][1], Math.abs(y) / (W - 0.05));
  for (const [xx, s] of [[-D + 0.03, -1]] as const) b.grid(41, 2, M.dressed, (i, j) => { const y = lerp(-W + 0.06, W - 0.06, i / 40), a = under(y) - 0.02; return { p: [xx, y, j ? Math.max(a, roof(y)) : a], n: [s, 0, 0], u: 0, v: 0, open: 0.97 }; });
  for (const e of [-1, 1]) b.grid(2, 2, M.dressed, (i, j) => ({ p: [j ? 0 : -D - 0.01, e * (i ? 0 : W - 0.05), i ? t : rake[0][1]], n: unit([0, e * (t - rake[0][1]), W - 0.05]), u: 0, v: 0, open: 1 })); follow(b, scaled(SLIM, 0.9), onWall(fine, D - 0.01)); dress(b, onWall(fine, D - 0.005), 0.1 * r, 6, 0.1 * r, M.brass); { const z = lerp(peak, t, 0.42), k = (t - peak) * 0.24; if (k > 0.03) { tube(b, onWall(foiled([0, z], k, 3, Math.PI / 2), D - 0.028), () => 0.009, M.brass, 6); panel(b, -D + 0.029, -k * 0.5, k * 0.5, z - k * 0.5, z + k * 0.5, M.limned, RED); } }
  for (const e of [-1, 1]) { const y = e * (W - 0.055), w = 0.055; b.block([-D - 0.02, y - w, low], [0, y + w, spring + 0.1], M.dressed); for (const [z0, z1] of [[low + 0.05, lerp(low, spring, 0.5)], [lerp(low, spring, 0.5) + 0.05, spring + 0.04]]) { follow(b, scaled(SLIM, 0.28), onWall([[y - 0.033, z0], ...trefoil(y, 0.033, z1 - 0.06), [y + 0.033, z0], [y - 0.033, z0]], D + 0.022)); panel(b, -D - 0.021, y - 0.03, y + 0.03, z0, z1 - 0.06, M.limned, RED); }
    around(b, plan(D + 0.02, W), flat([[0, 0], [0, 0.001]]), spring + 0.1); pinnacle(b, [-D + 0.05, y, spring + 0.09], 0.05, 0.28 * r, 0.42 * r, M.dressed, 4); }
  for (const e of [-1, 1]) b.block([-D + 0.06, e > 0 ? W - 0.115 : -W + 0.02, low], [0, e > 0 ? W - 0.02 : -W + 0.115, spring + 0.12], M.dressed);
  // The motto on its foot, over the brackets.
  const sill = low - 0.17 * r; around(b, plan(D, W), flat([[0.0, sill - 0.02], [0.03, sill], [0.03, sill + 0.02], [0.0, sill + 0.035], [0.0, low - 0.01], [0.035, low + 0.012], [0.035, low + 0.03], [-0.12, low + 0.045]]), 0); motto(b, c, -D - 0.003, Math.min(W - 0.06, 0.9 * r), sill + 0.05, low - 0.012, sheet);
  bracket(b, D, W, sill, c.foot, 9); for (const e of [-1, 0, 1]) spun(b, [-D * 0.55, e * W * 0.62, c.foot + 0.02], [[0.001, -0.06], [0.03, -0.03], [0.035, 0.01], [0.02, 0.04], [0.02, 0.06]], M.brass, 12);
};
const MAKERS: Record<ClockKind, Maker> = { planets, stars, georgian, gothic };

/** Builds it where it stands. `sheet` is the number of the sheet of figures, see `mottoOf`. */
export function buildClock(b: Builder, p: Plan, sheet: number) {
  const c = clockOf(p)!, own = new Builder(), g = stream(p.salt, 'clock', 'case'); MAKERS[c.kind](own, c, sheet, g);
  clad(own, c.kind === 'stars' ? { m: M.dressed } : { m: M.oak, layer: c.kind === 'georgian' ? 2 : c.kind === 'gothic' ? 4 : g.pick([0, 0, 2]) }, { planets: 0.5, stars: 0.5, georgian: 0.3, gothic: 0.12 }[c.kind]); // the dial has its own
  // Darker towards the wall, and under the ledges.
  for (const [i, v] of own.verts.entries()) if (own.mats[i] !== M.dial) v.open *= lerp(1, 0.55, Math.max(0, Math.min(1, 1 + v.p[0] / c.deep)) ** 2) * (v.n[2] < -0.5 ? 0.7 : 1);
  b.place(own, 2, c.at);
}
