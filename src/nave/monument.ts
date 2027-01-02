/**
 * Monuments against the walls of the aisles, from the time when people began to be remembered by what they had looked like. `couple`: two people kneel at one desk between columns,
 * as from about 1600 to the Civil War. `bust`: a head and shoulders before an obelisk of dark marble, about 1710 to 1775. `mourner`: a woman weeps at an urn, about 1780 to 1830.
 * Everything is drawn against the plane x = 0, which faces -x. Figures are carved standing in their own frame (`people/carver.ts`), turned, and then shaded as they are seen.
 */
import type { V3 } from '../capital';
import { Builder, lerp, M, type Material } from '../geometry/mesh';
import { bell, Carver, fold, line, noise, shade, smooth, trunk } from '../people/carver';
import { HOLDING } from '../people/face';
import { stream, type Rng } from '../rng';
import { praying } from './effigy';
import { arm, DOWN as SITS, facing, FLAT, seat, sitting } from './mary';
import { tube } from './memorials';
import type { Plan } from './plan';
import { add, hairy, hand, on, pot } from './statue';
import { flat, flower, rounded } from './tabernacle';
import { classicalColumn, knob, swag } from './throne';
import { Wall } from './wall';

export type MonumentKind = 'couple' | 'bust' | 'mourner';
export const MONUMENTS: MonumentKind[] = ['couple', 'bust', 'mourner'];
/** Half its width, how far it stands out from the wall, and the solid part of it that throws shade: half its width, how far out and how high. */
export const MONUMENT = { half: 0.84, deep: 0.62, core: [0.62, 0.4, 0.78] as [number, number, number] };
type P2 = [number, number];
const TAU = 2 * Math.PI, range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Words on a stone: the number of their picture, and of the family whose arms go with them. */
export interface Words { layer: number; coat: number }
/** How high the panel for them is, for its width. */
export const TALL: Record<MonumentKind, number> = { couple: 0.364, bust: 0.388, mourner: 0.25 };

/** Sets somebody down: `at` is how far along, how high and how far out; `yaw` turns them to their own left. Shaded as they are seen from in front, with the stone `rear` behind them. */
function place(w: Wall, c: Carver, [s, z, d]: V3, k: number, yaw: number, rear = -0.36, /** How black its hollows are. */ deep = 1.25) {
  const cs = Math.cos(yaw), sn = Math.sin(yaw), turn = ([x, y, q]: V3): V3 => [x * cs + q * sn, y, q * cs - x * sn]; for (const v of c.b.verts) { v.p = turn(v.p); v.n = turn(v.n); }
  shade(c.b, rear); for (const v of c.b.verts) { const [x, y, q] = v.p, [a, b, e] = v.n; v.p = w.p(d + q * k, s + x * k, z + y * k); v.n = w.n(e, a, b); v.open = Math.max(0.1, v.open ** deep); } w.b.append(c.b);
}
const LIP = flat([[0, -0.075], [0.014, -0.068], [0.02, -0.045], [0.05, -0.018], [0.056, 0], [0.066, 0.006], [0.066, 0.022], [0, 0.026]]), FOOT = flat([[0.05, 0], [0.05, 0.03], [0.036, 0.042], [0.03, 0.06], [0.012, 0.078], [0, 0.084]]), THIN = flat([[0, -0.03], [0.02, -0.014], [0.026, 0.004], [0.026, 0.014], [0, 0.018]]);
/** A block with a moulding at its foot and another at its head, which carries a level top. */
function stage(w: Wall, hs: number, z0: number, z1: number, d: number, m: Material, trim: Material, thin = false) {
  const head = thin ? THIN : LIP, out = thin ? 0.026 : 0.066, up = thin ? 0.018 : 0.026; w.block(-hs, hs, z0, z1, 0, d, m); w.shelf(FOOT, hs, z0, d, trim); w.shelf(head, hs, z1, d, trim); w.b.grid(2, 2, trim, (i, j) => ({ p: w.p(j ? d + out : 0, (i ? 1 : -1) * (hs + out), z1 + up - 0.001), n: [0, 0, 1], u: 0, v: 0, open: 0.95 })); return z1 + up;
}
/** What is made of dressed stone by helpers from elsewhere becomes this. */
function of(w: Wall, m: Material, f: (b: Builder) => void) { const o = new Builder(); o.wear = w.b.wear; f(o); for (let i = 0; i < o.mats.length; i++) if (o.mats[i] === M.dressed) o.mats[i] = m; w.b.append(o); }
/** The epitaph, sunk a little between two thin borders. */
function words(w: Wall, hs: number, z0: number, z1: number, d: number, gold: boolean, { layer, coat }: Words) { w.page(hs, (z1 - z0) / 2, (z0 + z1) / 2, d + 0.002, gold ? M.gilded : M.lettered, layer, false, (z1 - z0) / hs / 4); return coat; }

/** A head and shoulders, in a Roman's cloak, as if he had been one. Some had their wigs on all the same. */
function bust(c: Carver, kind: 'man' | 'woman', wig: boolean) {
  const { g } = c, seed = g.range(0, 60), old = kind === 'man' && g.chance(0.5), head = facing(g.range(-0.02, 0.06), g.range(0.2, 0.42) * (g.chance(0.5) ? 1 : -1), g.range(-0.05, 0.05));
  hairy(c, head, { kind: old ? 'old man' : kind, hair: kind === 'woman' ? 'soft' : wig ? 'locks' : g.pick(['curls', 'curls', 'bald'] as const) }, seed, { shut: 0, grieving: 0, smiling: 0.15, stout: g.range(0, 0.9) }, 1, true);
  if (wig) for (const e of [-1, 1]) for (const [n, row] of [[15, 0], [13, 1], [10, 2]] as const) for (const i of range(n)) { // parted in the middle, high on both sides, and down to the shoulders in locks that curl
    const q = (i + 0.5 * (row % 2)) / (n - 0.5), a = lerp(0.72 + row * 0.12, 3.05, q), long = lerp(0.235, 0.17, smooth(0.35, 1, q)) - row * 0.055 + g.range(-0.014, 0.014), out = 0.008 + row * 0.011, turn = (i % 2 ? 1 : -1) * (row % 2 ? 1 : -1), start = g.range(0, 1.5), from: V3 = [0.007, 0.128, lerp(0.005, -0.115, q)], ear: V3 = [Math.sin(a) * (0.094 + out), 0.05 - 0.02 * q, -0.066 + Math.cos(a) * (0.103 + out)], peak: V3 = [Math.sin(a) * 0.066, 0.142 - 0.016 * q + row * 0.004, -0.06 + Math.cos(a) * 0.078];
    c.limb(range(26).map((k): [V3, number] => { const t = k / 25, over = Math.min(1, t / 0.34), h = Math.max(0, (t - 0.34) / 0.66), s = start + h * 10.5 * turn, w = 0.0125 * smooth(0, 0.3, h), b = (m: 0 | 1 | 2) => (1 - over) ** 2 * from[m] + 2 * over * (1 - over) * peak[m] + over * over * ear[m], full = 1 + 0.3 * Math.sin(Math.min(1, h * 1.3) * 2.2); return [head([e * (b(0) * full + Math.cos(s) * w * Math.sin(a + 0.6)), b(1) - long * h, (b(2) + 0.066) * lerp(1, full, 0.5) - 0.066 + Math.sin(s) * w]), (0.0125 + 0.0045 * smooth(0, 0.4, h)) * line([[0, 0.5], [0.15, 1], [0.85, 1], [1, 0.35]])(t)[0]]; }), 64, 11, (t, v) => 0.0013 * Math.sin(v * 4 + t * 16 * turn));
  }
  // The chest is cut off in a curve, and the cloak lies across it from one shoulder.
  const side = g.chance(0.5) ? 1 : -1, keys = line([[0, 1.085, 0.03, 0.03, 0.01], [0.1, 1.1, 0.1, 0.07, 0.008], [0.3, 1.19, 0.168, 0.105, 0.004], [0.55, 1.3, 0.198, 0.11, -0.004], [0.68, 1.365, 0.19, 0.095, -0.012], [0.8, 1.41, 0.135, 0.075, -0.018], [0.9, 1.447, 0.073, 0.064, -0.022], [1, 1.5, 0.06, 0.06, -0.03]]);
  const cloth = (u: number, a: number) => { const [y] = keys(u), q = y - 1.34 - side * 0.5 * Math.sin(a) * 0.32, on_ = smooth(0.03, -0.02, q + (Math.abs(a) > 1.9 ? -0.3 : 0)), w = fold(q * 17 + 0.5 * Math.sin(a * 2 + seed) + 0.5 * noise(a * 2 + seed, y * 9)); return { on: on_, w, d: on_ * (0.012 + 0.016 * w) + 0.01 * bell(q - 0.012, 0.018) }; };
  c.sheet(160, 240, (u, v) => { const a = lerp(-Math.PI, Math.PI, v), [y, wide, deep, z] = keys(u), { d } = cloth(u, a), s = Math.sin(a), q = Math.cos(a), k = smooth(0, 0.12, u); return [Math.sign(s) * Math.abs(s) ** 0.9 * (wide + d * k), y, z + Math.sign(q) * Math.abs(q) ** 0.9 * (deep * (q < 0 ? 0.75 : 1) + d * k)]; }, (u) => { const [y, , , z] = keys(u); return [0, y, z]; }, (u, v) => { const { on: o, w } = cloth(u, lerp(-Math.PI, Math.PI, v)); return lerp(1, 0.45 + 0.55 * w, o); });
  const pin = on(1.36, side * 0.95, 0.018); c.ball(add(pin, [0, 0.01, 0]), [0.024, 0.024, 0.014]);
  pot(c, (p) => [p[0], p[1] + 0.93, p[2]], [[0, 0.1], [0.018, 0.102], [0.03, 0.085], [0.045, 0.06], [0.075, 0.047], [0.11, 0.05], [0.13, 0.068], [0.15, 0.07], [0.165, 0.05], [0.18, 0.04]], 36); c.sheet(1, 36, (u, v) => { const a = v * TAU; return [Math.cos(a) * 0.1 * u, 0.93, Math.sin(a) * 0.1 * u]; }, () => [0, 2, 0]);
}
/** Somebody on their knees, in a gown to the ground and a ruff, praying. What they stand on is at y = 0. */
const KNEES = 0.47;
function kneeling(c: Carver, kind: 'man' | 'woman') {
  const { g } = c, seed = g.range(0, 60), head = facing(g.range(0.06, 0.16), 0, 0), n = g.range(3.4, 4.2), man = kind === 'man';
  trunk(c, [[KNEES, 0.2, 0.34, -0.2], [0.53, 0.198, 0.325, -0.185], [0.6, 0.19, 0.25, -0.115], [0.7, 0.18, 0.18, -0.05], [0.85, man ? 0.172 : 0.19, 0.145, -0.01], [1.0, man ? 0.16 : 0.15, 0.12], [1.06, man ? 0.156 : 0.126, man ? 0.114 : 0.095], [1.2, 0.166, 0.122], [1.33, 0.176, 0.106], [1.41, 0.13, 0.08], [1.452, 0.078, 0.066, -0.014], [1.47, 0.068, 0.062, -0.02]], () => KNEES + 0.002, 1.47,
    (y, a) => { const low = smooth(1.03, 0.7, y), w = fold(a * n + 0.4 * (noise(a * 2 + seed, y * 3) - 0.5)), up = fold(a * n * 1.6 + seed) * smooth(1.05, 1.12, y) * smooth(1.38, 1.25, y); return { d: (0.03 * w - 0.012) * low + 0.006 * up + 0.014 * bell(y - 1.055, 0.016) * (man ? 1 : 0.4), v: lerp(1, w, low) }; }, 110, 170, Math.PI, -Math.PI, Math.PI, -0.2);
  for (const e of [-1, 1]) c.limb([[[e * 0.08, KNEES + 0.05, -0.44], 0.05, 0.04], [[e * 0.085, KNEES + 0.045, -0.53], 0.045, 0.036], [[e * 0.09, KNEES + 0.04, -0.58], 0.03, 0.025]], 14, 16, () => 0, [0, 1, 0]); // the soles of their shoes
  for (const e of [-1, 1]) { c.limb([[[e * 0.13, 1.385, -0.015], 0.05], [[e * 0.185, 1.33, 0], 0.062, 0.06], [[e * 0.215, 1.2, 0.02], 0.056], [[e * 0.2, 1.1, 0.065], 0.054], [[e * 0.12, 1.13, 0.135], 0.045], [[e * 0.032, 1.185, 0.182], 0.03, 0.034]], 60, 30, (t, a) => 0.006 * (fold(t * 9 + 0.5 * Math.sin(a * 2 + seed)) - 0.4) * smooth(0, 0.1, t) + 0.006 * bell(t - 0.97, 0.02)); }
  praying(c, { nose: false, hands: false, eyes: false });
  // The ruff: starched linen, in and out all the way round.
  const R = g.range(0.15, 0.178), turns = 24, tilt = 0.2, edge = line([[0, 0.058, 0.02], [0.2, R - 0.012, 0.036], [0.3, R, 0.032], [0.7, R, -0.032], [0.8, R - 0.012, -0.036], [1, 0.058, -0.02]]); c.sheet(40, turns * 10, (u, v) => { const a = v * TAU, [r, y] = edge(u), deep = smooth(0.1, 0.25, u) * smooth(0.9, 0.75, u), w = 0.5 + 0.5 * Math.sin(a * turns + 1.35 * Math.sin((u - 0.5) * 5.2)), q = r - 0.024 * deep * w; return [Math.sin(a) * q, 1.474 + y - tilt * Math.cos(a) * q, -0.018 + Math.cos(a) * q]; }, (u, v) => { const a = v * TAU; return [Math.sin(a) * 0.11, 1.474 - tilt * Math.cos(a) * 0.11, -0.018 + Math.cos(a) * 0.11]; }, (u, v) => 0.4 + 0.6 * (0.5 - 0.5 * Math.sin(v * TAU * turns + 1.35 * Math.sin((u - 0.5) * 5.2))));
  hairy(c, head, man ? { kind: g.pick(['man', 'old man'] as const), hair: 'soft', beard: g.pick(['short', 'forked', 'short'] as const) } : { kind: g.pick(['woman', 'old woman'] as const), hair: 'soft' }, seed, { shut: 0.15, grieving: 0.1, smiling: 0 }, 1, true);
  if (!man) { // a hood set back on her hair, with a tail of cloth down her back
    c.limb(range(17).map((i): [V3, number, number] => { const a = lerp(-1.75, 1.75, i / 16); return [head([Math.sin(a) * 0.108, 0.02 + Math.cos(a) * 0.108, -0.045 - 0.03 * Math.cos(a)]), 0.014, 0.012]; }), 60, 12, (t) => 0.002 * Math.sin(t * 130)); const a0 = (v: number) => lerp(-1.9, 1.9, v), rim = (a: number) => head([Math.sin(a) * 0.1, 0.02 + Math.cos(a) * 0.1, -0.15]);
    c.sheet(50, 60, (u, v) => { const a = a0(v); if (u < 0.3) { const q = u / 0.3; return head([Math.sin(a) * 0.107 * (1 - 0.06 * q * q), 0.02 + Math.cos(a) * 0.106 * (1 - 0.06 * q * q), -0.06 - q * 0.09]); } const q = (u - 0.3) / 0.7, o = rim(a), y = lerp(o[1], 0.98, q), A = a * 0.82, out = smooth(0, 0.3, q), w = fold(v * 7 + 0.5 * q), r = lerp(0.2, 0.172, smooth(1.4, 1.1, y)) - 0.016 * w; return [lerp(o[0], Math.sin(A) * r, out), y, lerp(o[2], -0.018 - Math.cos(A) * r, out)]; }, (u, v) => { const o = rim(a0(v)); return u < 0.3 ? head([0, 0.02, -0.06 - u * 0.2]) : [0, lerp(o[1] - 0.04, 0.96, (u - 0.3) / 0.7), 0]; }, (u, v) => lerp(1, 0.5 + 0.5 * fold(v * 7 + 0.5 * (u - 0.3) / 0.7), smooth(0.3, 0.5, u))); }
  for (const v of c.b.verts) v.p = [v.p[0], v.p[1] - KNEES, v.p[2]];
}
/** A woman in the robes of no particular time sits with her head on her hand. Her elbow comes down at `elbow`. */
const ELBOW: V3 = [0.33, 0.9, 0.13];
function weeping(c: Carver) {
  const { g } = c, seed = g.range(0, 60), head = facing(g.range(0.26, 0.36), g.range(0.1, 0.25), g.range(-0.34, -0.26)); sitting(c, seed, head, false, { grieving: 1, sad: 1, shut: 0.7, smiling: 0 }, 0.13, false); seat(c, false);
  const low = (p: V3): V3 => [p[0], p[1] - SITS, p[2]], brow = low(head([0.075, 0.0, 0.012])), wrist: V3 = [brow[0] + 0.07, brow[1] - 0.125, brow[2] + 0.035]; arm(c, 1, ELBOW, wrist, seed, 0.047); hand(c, 1, wrist, [-0.35, 0.93, -0.12], [-0.75, 0.05, -0.65], FLAT);
  const lap: V3 = [-0.06, 0.66, 0.32]; arm(c, -1, [-0.27, 0.72, 0.08], lap, seed + 4, 0.05); hand(c, -1, lap, [0.75, -0.1, 0.55], [0, -1, 0.1], HOLDING);
  // A wreath hangs from it, for somebody who no longer has a head to put it on.
  const o: V3 = [0.03, 0.55, 0.445], r = 0.092; for (const i of range(20)) { const a = (i / 20) * TAU, d: V3 = [Math.cos(a), Math.sin(a), 0.12], t: V3 = [-Math.sin(a), Math.cos(a), 0.2 * (i % 2 ? 1 : -1)], e = add(o, [d[0] * r, d[1] * r, 0.01]), q = i % 2 ? 1 : -1; c.limb([[e, 0.005, 0.004], [add(e, [t[0] * 0.022 + d[0] * 0.012 * q, t[1] * 0.022 + d[1] * 0.012 * q, t[2] * 0.02]), 0.0115, 0.005], [add(e, [t[0] * 0.05 + d[0] * 0.018 * q, t[1] * 0.05 + d[1] * 0.018 * q, t[2] * 0.04]), 0.001, 0.001]], 10, 8); }
}
/** An urn, half covered by a cloth, with its foot at `z`. */
function urn(w: Wall, s: number, z: number, d: number, k: number, m: Material, g: Rng) {
  const keys: P2[] = [[0.12, 0], [0.12, 0.03], [0.085, 0.05], [0.045, 0.085], [0.045, 0.11], [0.075, 0.135], [0.15, 0.2], [0.185, 0.3], [0.19, 0.38], [0.165, 0.45], [0.125, 0.485], [0.12, 0.51], [0.15, 0.535], [0.15, 0.55], [0.1, 0.575], [0.06, 0.61], [0.035, 0.63], [0.045, 0.66], [0.02, 0.7], [0.001, 0.71]], o = w.p(d, s, z); w.b.turn(rounded(keys.map(([r, h]): P2 => [r * k, h * k]), 3), o, m, 40);
  for (const i of range(18)) { const a = (i / 18) * TAU; if (Math.cos(a) > -0.2) tube(w.b, range(5).map((j): V3 => { const t = j / 4, r = lerp(0.085, 0.186, Math.sin(t * 1.5)) * k; return [o[0] - Math.cos(a) * r, o[1] + Math.sin(a) * r, z + lerp(0.14, 0.29, t) * k]; }), (t) => 0.014 * k * Math.sin(lerp(0.4, 2.7, t)), m, 8); } // petals round its foot
  const seed = g.range(0, 50), /* It lies on the lid and the rim, then hangs clear. */ prof = line([[0, 0.2], [0.3, 0.198], [0.42, 0.194], [0.5, 0.176], [0.555, 0.152], [0.6, 0.085], [0.64, 0.034], [0.7, 0.001]]), side = g.chance(0.5) ? 1 : -1, own = new Carver(m, g, w.b.wear); // the cloth lies over its lid and hangs down one side
  own.sheet(70, 90, (u, v) => { const a = lerp(-1.5, 1.5, v), long = lerp(0.3, 0.62, smooth(-1, 1, side * Math.sin(a) + 0.25 * Math.sin(a * 3 + seed))), h = 0.64 - u * long, w_ = fold(a * 2.6 + seed + 0.5 * u), R = prof(h)[0] + 0.007 + 0.024 * w_ * smooth(0.64, 0.4, h); return [Math.sin(a) * R, h, Math.cos(a) * R]; }, (u) => [0, 0.5 - u * 0.4, -0.05], (_, v) => 0.45 + 0.55 * fold(lerp(-1.5, 1.5, v) * 2.6 + seed));
  for (const v of own.b.verts) { const [x, y, q] = v.p, [a, b, e] = v.n; v.p = w.p(d + q * k, s + x * k, z + y * k); v.n = w.n(e, a, b); } w.b.append(own.b);
}

const MAKERS: Record<MonumentKind, (w: Wall, g: Rng, sill: number, write: Words) => void> = {
  couple(w, g, sill, write) {
    const pale = M.alabaster, dark = M.marble, d = 0.48, base = stage(w, 0.76, 0, 0.84, d, pale, pale), H = Math.min(1.16, sill + 0.06 - base - 0.28), top = base + H; w.block(-0.8, 0.8, 0, 0.12, 0, d + 0.05, dark); w.b.wear = 0.2;
    w.block(-0.62, 0.62, 0.25, 0.72, 0, d + 0.012, dark); const coat = words(w, 0.59, 0.27, 0.7, d + 0.012, true, write); w.b.wear = 0.45;
    // Two arches at the back, and the three columns before them that carry a beam.
    w.block(-0.72, 0.72, base - 0.01, top, 0, 0.05, pale); const a = 0.27; for (const e of [-1, 1]) { const o = e * 0.345, spring = top - a - 0.1; w.b.grid(26, 2, dark, (i, j) => { const t = i / 25, p: P2 = i === 0 ? [-a, base] : i === 25 ? [a, base] : [Math.cos(Math.PI * (1 - (t * 25 - 1) / 23)) * a, spring + Math.sin(Math.PI * (1 - (t * 25 - 1) / 23)) * a]; return { p: w.p(0.053, o + (j ? p[0] : 0), j ? p[1] : base), n: w.n(1, 0, 0), u: 0, v: 0, open: 0.7 }; }); tube(w.b, [[-a, base], ...range(25).map((i): P2 => [-Math.cos((i / 24) * Math.PI) * a, spring + Math.sin((i / 24) * Math.PI) * a]), [a, base]].map(([s, z]) => w.p(0.058, o + s, z)), () => 0.016, pale, 8); of(w, M.brass, (b) => flower(b, w.p(0.055, o, spring + a * 0.62), 0.042)); }
    const order = g.pick(['corinthian', 'ionic'] as const); of(w, dark, (b) => { for (const e of [-1, 1]) classicalColumn(b, 'plain', order, [-d + 0.07, e * 0.69, base], 0.045, H, M.brass); });
    w.block(-0.78, 0.78, top, top + 0.03, 0, d, pale); w.block(-0.76, 0.76, top + 0.03, top + 0.13, 0, d - 0.03, dark); of(w, M.brass, (b) => { for (const i of range(9)) flower(b, [-(d - 0.029), lerp(-0.66, 0.66, i / 8), top + 0.08], 0.032); }); w.shelf(LIP, 0.76, top + 0.19, d - 0.03, pale); w.block(-0.76, 0.76, top + 0.13, top + 0.2, 0, d - 0.03, pale); const z = top + 0.216;
    w.b.grid(2, 2, pale, (i, j) => ({ p: w.p(j ? d + 0.036 : 0, (i ? 1 : -1) * 0.826, z), n: [0, 0, 1], u: 0, v: 0, open: 1 }));
    // Arms in a round frame on the top, and an obelisk at each end, which is how they thought that Rome had looked.
    w.turned(flat([[0.15, 0], [0.15, 0.03], [0.1, 0.05], [0.1, 0.06]]), 0, z, 0.18, pale); const R = 0.155, mid = z + 0.06 + R; w.b.grid(2, 49, dark, (i, j) => { const t = (j / 48) * TAU; return { p: w.p(0.2, Math.cos(t) * R * i, mid + Math.sin(t) * R * i), n: w.n(1, 0, 0), u: 0, v: 0, open: 1 }; }); w.b.grid(2, 49, pale, (i, j) => { const t = (j / 48) * TAU; return { p: w.p(i ? 0.2 : 0.08, Math.cos(t) * R, mid + Math.sin(t) * R), n: w.n(0, Math.cos(t), Math.sin(t)), u: 0, v: 0, open: 0.8 }; }); tube(w.b, range(49).map((j) => { const t = (j / 48) * TAU; return w.p(0.2, Math.cos(t) * R, mid + Math.sin(t) * R); }), () => 0.02, pale, 10); w.shield(0.078, mid, 0.203, coat);
    for (const e of [-1, 1]) { const q = w.p(0.3, e * 0.66, z); w.b.turn(flat([[0.055, 0], [0.055, 0.06], [0.065, 0.07], [0.065, 0.08], [0.04, 0.085], [0.036, 0.1], [0.012, 0.36], [0.001, 0.385]]), q, dark, 0, 4); w.b.turn(rounded([[0.001, 0.37], [0.022, 0.385], [0.022, 0.405], [0.001, 0.42]], 3), q, M.brass, 14); }
    // The desk, with a book for each of them, and then the two themselves, on cushions.
    w.block(-0.075, 0.075, base, base + 0.4, 0.05, 0.36, pale); w.block(-0.095, 0.095, base, base + 0.03, 0.05, 0.38, pale); w.block(-0.1, 0.1, base + 0.4, base + 0.43, 0.05, 0.38, pale); for (const e of [-1, 1]) { const at = (s: number, d_: number, h: number): V3 => w.p(d_, e * s, base + h); w.b.grid(7, 2, pale, (i, j) => { const t = i / 6, h = 0.475 + 0.012 * Math.sin(Math.abs(t - 0.5) * 2 * Math.PI) - 0.05 * (j ? 1 : 0); return { p: at(j ? 0.1 : 0.012, lerp(0.13, 0.31, t), h), n: w.n(0.1 * Math.cos(t * TAU), e * 0.5, 0.85), u: 0, v: 0, open: 1 }; }); w.b.grid(2, 2, pale, (i, j) => ({ p: at(0.1, lerp(0.13, 0.31, i), j ? 0.43 : 0.428), n: w.n(0, e, 0), u: 0, v: 0, open: 0.7 })); }
    const k = Math.min(0.66, (H - 0.1) / 1.26); for (const e of [-1, 1]) {
      const c = new Carver(pale, stream(`${g.next()}`, 'kneeling'), 0.35), s = e * 0.43; kneeling(c, e < 0 ? 'man' : 'woman'); place(w, c, [s + e * 0.02, base + 0.055, 0.235], k, e < 0 ? Math.PI / 2 : -Math.PI / 2, -0.28);
      w.b.grid(9, 25, dark, (i, j) => { const u = (i / 8) * Math.PI - Math.PI / 2, v = (j / 24) * TAU, r = Math.cos(u) ** 0.4, sq = 1 / Math.max(Math.abs(Math.cos(v)), Math.abs(Math.sin(v))) ** 0.75; return { p: w.p(0.235 + Math.sin(v) * r * sq * 0.13, s + e * 0.02 + Math.cos(v) * r * sq * 0.19, base + 0.03 + Math.sin(u) * 0.03), n: w.n(Math.sin(v) * Math.cos(u), Math.cos(v) * Math.cos(u), Math.sin(u) + 0.01), u: 0, v: 0, open: 0.8 }; });
    }
  },
  bust(w, g, sill, write) {
    const pale = g.chance(0.75) ? M.white : M.alabaster, dark = M.marble, d = 0.48, base = stage(w, 0.7, 0.1, 0.8, d, pale, pale), coffin = g.chance(0.55); w.block(-0.78, 0.78, 0, 0.11, 0, d + 0.1, dark);
    const coat = words(w, 0.58, 0.23, 0.68, d, false, write); w.b.wear = 0.15;
    // The obelisk stands for what lasts.
    const tip = sill + 0.24, foot = base + 0.02, low = 0.47, high = 0.17; w.prism([[-low, foot], [low, foot], [high, tip - 0.13], [0, tip], [-high, tip - 0.13]], 0, 0.06, dark); for (const e of [-1, 1]) tube(w.b, [[e * (low + 0.006), foot], [e * (high + 0.006), tip - 0.13], [0, tip + 0.006]].map(([s, z]) => w.p(0.05, s, z)), () => 0.012, pale, 8);
    let z = base; if (coffin) {
      // A coffin that nobody is in, on lion's feet.
      const hs = 0.4, side: P2[] = [[-0.1, 0.05], [-0.03, 0.055], [0.015, 0.1], [0.03, 0.17], [0.02, 0.24], [-0.005, 0.27], [0.03, 0.29], [0.045, 0.31], [0.045, 0.33], [0, 0.345], [-0.06, 0.38]]; w.shelf(rounded(side, 3), hs, z, 0.28, dark); w.block(-hs + 0.06, hs - 0.06, z + 0.36, z + 0.382, 0.02, 0.225, dark); for (const e of [-1, 1]) for (const o of [0.1, 0.25]) { w.turned(rounded([[0.03, 0], [0.042, 0.02], [0.034, 0.045], [0.026, 0.06], [0.03, 0.08]], 3), e * 0.31, z, o, M.brass); } of(w, pale, (b) => swag(b, g, -0.26, 0.26, z + 0.235, 0.06, 0.02, -0.312)); z += 0.381;
    } else { z = stage(w, 0.2, z, z + 0.34, 0.32, pale, pale, true); w.shield(0.08, z - 0.19, 0.322, coat); }
    if (coffin) w.shield(0.07, tip - 0.36, 0.062, coat); w.b.wear = 0.2; const c = new Carver(pale, stream(`${g.next()}`, 'bust'), 0.18), k = Math.min(1.0, (sill - 0.08 - z) / 0.79); bust(c, 'man', g.chance(0.5)); for (const v of c.b.verts) v.p[1] -= 0.93; place(w, c, [0, z - 0.001, 0.17], k, 0, -0.1);
    for (const e of [-1, 1]) of(w, coffin ? pale : M.brass, (b) => knob(b, 'urn', w.p(0.26, e * 0.58, base), 0.34));
  },
  mourner(w, g, sill, write) {
    const pale = M.white, dark = M.marble, d = 0.56, base = stage(w, 0.72, 0.08, 0.6, d, pale, pale); w.block(-0.78, 0.78, 0, 0.09, 0, d + 0.1, dark); const coat = words(w, 0.6, 0.19, 0.49, d, false, write); w.b.wear = 0.12;
    // A dark slab behind them with a low gable, as on a Greek tomb, and a white edge.
    const top = sill - 0.02, W = 0.68, tip = top + 0.2; w.prism([[-W, base], [W, base], [W, top], [0, tip], [-W, top]], 0, 0.09, dark); for (const e of [-1, 1]) { w.prism([[e * (W + 0.02), top - 0.01], [0, tip - 0.01], [0, tip + 0.04], [e * (W + 0.02), top + 0.04]], 0, 0.125, pale); w.prism([[e * (W - 0.02), top - 0.03], [e * (W + 0.05), top - 0.03], [e * (W + 0.05), top + 0.12], [e * (W + 0.01), top + 0.14]], 0, 0.13, pale); } w.shield(0.058, top + 0.045, 0.092, coat);
    // She sits on one side of him or the other.
    const all = w; w = new Wall(new Builder(), 1, 0, 0, 0, 0); const k = Math.min(0.9, (top - base - 0.1) / 1.33), yaw = g.range(0.12, 0.28), s0 = -0.27, d0 = 0.18, reach = ELBOW[0] * Math.cos(yaw) + ELBOW[2] * Math.sin(yaw), stand = base + (ELBOW[1] - 0.055) * k - 0.018, c = new Carver(pale, stream(`${g.next()}`, 'weeping'), 0.15); weeping(c); place(w, c, [s0, base, d0], k, yaw, -0.13, 0.95);
    // The pedestal, as high as her elbow, and the urn on it.
    const mid = s0 + reach * k + 0.13, hs = 0.19, own = new Builder(), p = new Wall(own, 1, 0, 0, mid, 0); stage(p, hs, base, stand, 0.34, pale, pale, true); own.wear = 0.15; w.b.append(own); of(w, pale, (b) => { for (const q of [-1, 1]) flower(b, w.p(0.342, mid + q * 0.13, stand - 0.075), 0.026); }); const high = Math.min(0.9, (top + 0.05 - stand - 0.02) / 0.71); urn(w, mid + 0.03, stand + 0.017, 0.17, high, pale, g);
    if (g.chance(0.5)) { const other = new Builder(); other.append(w.b, true); all.b.place(other, 2, [0, 0, 0]); } else all.b.append(w.b);
  },
};

/** One monument about the middle of its foot, against the plane x = 0. `sill` is where the window over it begins. */
export function monument(b: Builder, p: Plan, kind: MonumentKind, sill: number, write: Words) { b.wear = 0.3; MAKERS[kind](new Wall(b, 1, 0, 0, 0, 0), stream(p.salt, 'monument', kind), sill, write); b.wear = 0; }
