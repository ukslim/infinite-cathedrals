/**
 * The angels of an oak ceiling (`ceilings.ts`): each stands on a bracket over a window, under the foot of a beam, and leans out to look down. Carved like the saints, in the sitter's
 * own frame (x to their left, y up, z in front), with wings of single feathers, and something in their hands.
 */
import type { V3 } from '../capital';
import { Builder, lerp, M, unit } from '../geometry/mesh';
import { bell, Carver, fold, shade, smooth } from '../people/carver';
import { HOLDING, type Pose } from '../people/face';
import { stream, type Rng } from '../rng';
import { LESS } from './ceilings';
import { armAt, bayAt } from './layout';
import { heater } from './memorials';
import { add, box, by, EYES, frame, type Frame, hairy, hand, NECK, robe } from './statue';
import type { Plan } from './plan';

export const PLAYING = ['shield', 'scroll', 'lute', 'harp', 'trumpet', 'shield'] as const;
export type Playing = (typeof PLAYING)[number];
export interface Angel { name: string; at: V3; /** Which way the wall is that it stands against, in quarter turns from +x. */ quarters: number; holds: Playing; /** Whose arms are on a shield. */ coat: number }
/** How high they stand, in metres, and how far they lean. */
const HIGH = 1.12, LEAN = 0.3;
/** One on each side of every bay under beams. */
export function angelsOf(p: Plan): Angel[] {
  const all: Angel[] = [], g = stream(p.salt, 'ceiling', 'angels'); let bag: Playing[] = [];
  const put = (q: Plan, name: string, quarters: number, place: (x: number) => [number, number]) => { if (q.vault.kind !== 'beams') return; for (const s of [-1, 1] as const) { if (!bag.length) { const left = [...PLAYING]; while (left.length) bag.push(left.splice(g.int(0, left.length - 1), 1)[0]); } const [x, y] = place(s * (q.vault.x - 0.02)); all.push({ name: `${name}/${s}`, at: [x, y, q.vault.along - LESS - 0.14], quarters: quarters + (s > 0 ? 0 : 2), holds: bag.pop()!, coat: g.int(0, 3) }); } };
  for (let b = -p.reach; b <= p.reach + p.cross.quire; b++) put(p.arms[b > p.reach ? 'quire' : 'nave'], `${b}`, 0, (x) => [x, bayAt(p, b)]);
  for (const s of [-1, 1]) for (let k = 1; k < p.cross.ends.length; k++) put(p.arms.crossing, `${s > 0 ? 'south' : 'north'} ${k}`, 1, (x) => [s * armAt(p, k), p.cross.y + x]);
  return all;
}

/** A feather from `root`, `long` by 2 `wide`, in the plane of the wing; `a` is its way, from straight out (0) to straight down. */
function feather(c: Carver, e: number, root: V3, a: number, long: number, wide: number, back: number) {
  const d: V3 = [e * Math.cos(a), -Math.sin(a), 0], w: V3 = [e * Math.sin(a), Math.cos(a), 0], half = (u: number) => wide * (0.55 + 0.45 * smooth(0, 0.3, u)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.72) / 0.28) ** 2));
  c.sheet(11, 12, (u, v) => { const t = v * 2 * Math.PI, x = Math.cos(t), k = half(u), q = Math.sin(t), shaft = bell(x, 0.16) * 0.004; return add(root, by(d, u * long), by(w, x * k), [0, 0, back * u * u + 0.05 * Math.sin(u * 2.6) * long + Math.sign(q) * ((1 - x * x) * 0.006 + shaft + 0.001)]); }, (u) => add(root, by(d, u * long), [0, 0, back * u * u + 0.05 * Math.sin(u * 2.6) * long]), (_, v) => 0.62 + 0.38 * Math.abs(Math.sin(v * 2 * Math.PI)));
}
/** Two wings, raised and spread. */
function wings(c: Carver, g: Rng) {
  const lift = g.range(-0.1, 0.16), spread = g.range(0.9, 1.08);
  for (const e of [-1, 1]) {
    // The arm of the wing: up from the shoulder, and out to the tip.
    const S: V3 = [e * 0.09, 1.3, -0.12], W: V3 = [e * 0.5 * spread, 1.66 + lift, -0.2], T: V3 = [e * 0.72 * spread, 1.6 + lift, -0.2], arm = (t: number): V3 => (t < 0.7 ? add(by(S, 1 - t / 0.7), by(W, t / 0.7), [0, 0.07 * Math.sin((t / 0.7) * Math.PI), 0]) : add(by(W, 1 - (t - 0.7) / 0.3), by(T, (t - 0.7) / 0.3)));
    const row = (n: number, t0: number, t1: number, a0: number, a1: number, l0: number, l1: number, wide: number, z: number) => { for (let i = 0; i < n; i++) { const t = i / (n - 1); feather(c, e, add(arm(lerp(t0, t1, t)), [0, 0, z + 0.0035 * (i % 2)]), lerp(a0, a1, t), lerp(l0, l1, t ** 0.8), wide, -0.05); } };
    row(9, 0.72, 1, 1.38, -0.12, 0.84, 0.5, 0.05, 0); row(8, 0.1, 0.7, 1.62, 1.42, 0.5, 0.8, 0.052, 0.002);
    row(13, 0.12, 0.99, 1.6, 0.3, 0.3, 0.36, 0.044, 0.018); row(14, 0.1, 0.98, 1.6, 0.55, 0.16, 0.2, 0.036, 0.032);
    c.limb([0, 0.2, 0.45, 0.7, 0.85, 1].map((t, i): [V3, number, number] => [add(arm(t), [0, 0, 0.03]), [0.05, 0.05, 0.046, 0.05, 0.036, 0.012][i], [0.03, 0.034, 0.034, 0.034, 0.026, 0.01][i]]), 30, 16, (t, a) => 0.003 * Math.sin(t * 60 + 3 * Math.sin(a * 3)));
  }
}
/** A sleeve from the shoulder to a wrist. */
const sleeve = (c: Carver, e: number, wrist: V3, elbow: V3, seed: number) => { c.mark('robe'); c.limb([[[e * 0.1, 1.37, -0.012], 0.03], [[e * 0.155, 1.345, -0.01], 0.05], [[e * 0.2, 1.24, 0], 0.055], [elbow, 0.055, 0.058], [add(by(elbow, 0.45), by(wrist, 0.55)), 0.052, 0.062], [wrist, 0.04, 0.046]], 46, 28, (t, a) => 0.007 * fold(t * 8 + 0.6 * Math.sin(a * 2 + seed)) * smooth(0.02, 0.2, t) + 0.005 * smooth(0.95, 0.97, t)); };
const OVER: Pose = { bend: [[0.3, 0.3], [0.5, 0.5], [0.6, 0.55], [0.7, 0.6], [0.8, 0.6]], lean: [-0.3, -0.04, 0, 0.05, 0.1] };

const grasp = (c: Carver, ...q: [number, V3, V3, V3, Pose]) => { c.mark('skin'); hand(c, ...q); };
/** What each of them has, and where its hands go for it. Gold parts go to `gilt`. */
const HOLDS: Record<Playing, (c: Carver, gilt: Carver, seed: number, g: Rng) => void> = {
  shield: (c, _, seed) => { for (const e of [-1, 1]) { const w: V3 = [e * 0.215, 1.0, 0.14]; sleeve(c, e, w, [e * 0.27, 1.05, -0.01], seed); grasp(c, e, w, [-e * 0.25, 0.1, 0.9], [-e, 0, 0], HOLDING); } },
  scroll: (c, gilt, seed) => {
    void gilt; for (const e of [-1, 1]) { const w: V3 = [e * 0.2, 1.06, 0.16]; sleeve(c, e, w, [e * 0.26, 1.08, 0.0], seed); grasp(c, e, w, [-e * 0.1, 0.06, 1], [-e * 0.3, -1, 0.1], HOLDING); }
    c.mark('white'); const at = (t: number): V3 => { const x = Math.abs(t), s = Math.sign(t), over = Math.max(0, x - 0.56); return [s * (Math.min(x, 0.56) * 0.43 + 0.06 * Math.sin(over * 9)), 1.07 - 0.1 * (1 - (Math.min(x, 0.56) / 0.56) ** 2) - over * 0.95, 0.255 + 0.02 * Math.sin(t * 7) + 0.03 * Math.sin(over * 11)]; };
    for (const s of [1, -1]) c.sheet(70, 4, (u, v) => { const t = lerp(-1, 1, u), q = at(t), side = smooth(0.56, 0.64, Math.abs(t)); return add(q, [Math.sign(t) * (v - 0.5) * 0.15 * side, (v - 0.5) * 0.15 * (1 - side), s * 0.004]); }, (u) => add(at(lerp(-1, 1, u)), [0, 0, -s * 0.1]), () => 0.9);
  },
  lute: (c, gilt, seed, g) => {
    c.mark('wood');    const e = g.chance(0.5) ? 1 : -1, tip = 0.5, x: V3 = unit([e * Math.cos(tip), Math.sin(tip), 0.05]), y: V3 = unit([-e * Math.sin(tip), Math.cos(tip), 0.1]), z: V3 = unit([x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]].map((v) => v * e) as V3), f = frame([-e * 0.04, 1.02, 0.21], x, y, z), wide = (u: number) => 0.125 * Math.sin(Math.PI * (1 - (1 - u) ** 0.72)) ** 0.62 * lerp(1, 0.5, u ** 3) + 0.018 * smooth(0.8, 1, u), X = (u: number) => lerp(-0.16, 0.17, u);
    c.sheet(26, 26, (u, v) => { const a = v * Math.PI; return f([X(u), Math.cos(a) * wide(u), -Math.sin(a) * wide(u) * 0.75]); }, (u) => f([X(lerp(0.15, 0.85, u)), 0, 0])); c.sheet(26, 8, (u, v) => f([X(u), (2 * v - 1) * wide(u), 0.001]), (u) => f([X(u), 0, -1]), (u, v) => (Math.hypot(u - 0.52, (v - 0.5) * 0.8) < 0.1 ? 0.25 : 1));
    box(c, f, [0.15, -0.018, -0.02], [0.4, 0.018, 0.008]); box(c, (p) => f([0.4 + p[2] * 0.25, p[1], p[2]]), [-0.01, -0.02, -0.15], [0.02, 0.02, 0.006]); for (const k of [0, 1, 2]) for (const s of [-1, 1]) c.limb([[f([0.39, 0, -0.04 - k * 0.04]), 0.004], [f([0.39, s * 0.045, -0.04 - k * 0.04]), 0.006]], 3, 6);
    for (const k of [-1.5, -0.5, 0.5, 1.5]) gilt.limb([[f([-0.12, k * 0.011, 0.01]), 0.0018], [f([0.4, k * 0.007, 0.014]), 0.0018]], 2, 5); box(gilt, f, [-0.128, -0.035, 0], [-0.116, 0.035, 0.009]);
    const neck = f([0.3, -0.05, 0.03]), pluck = f([-0.02, 0.1, 0.055]), up = add(neck, by(y, -0.035)); sleeve(c, e, up, [e * 0.3, 1.02, 0.04], seed); grasp(c, e, up, add(y, by(z, 0.25)), by(z, -1), OVER); const w = add(pluck, [-e * 0.05, 0.05, 0]); sleeve(c, -e, w, [-e * 0.3, 1.1, 0.06], seed + 3); grasp(c, -e, w, unit([e * 0.75, -0.6, 0.1]), by(z, -1), OVER);
  },
  harp: (c, gilt, seed, g) => {
    c.mark('wood');    const e = g.chance(0.5) ? 1 : -1, f: Frame = frame([e * 0.02, 1.0, 0.24], unit([-e, 0, 0.3]), [0, 1, 0], unit([0.3 * e, 0, 1])), low: V3 = [0.02, -0.14, 0], far: V3 = [0.25, 0.24, 0], near: V3 = [-0.06, 0.3, 0];
    c.limb([[f(low), 0.026], [f([-0.03, 0.08, 0]), 0.034], [f(near), 0.022]], 24, 14); c.limb([[f(near), 0.018], [f([0.06, 0.25, 0]), 0.02], [f([0.16, 0.27, 0]), 0.018], [f(far), 0.022]], 24, 12); c.limb([[f(low), 0.02], [f([0.19, 0.02, 0]), 0.019], [f([0.26, 0.14, 0]), 0.018], [f(far), 0.02]], 30, 12); c.ball(f([0.27, 0.26, 0]), [0.03, 0.03, 0.026]);
    for (let i = 1; i < 9; i++) { const t = i / 9, a = lerp(0.24, 0.02, t); gilt.limb([[f([lerp(-0.045, 0.0, t), lerp(0.22, -0.1, t), 0.0]), 0.0018], [f([lerp(0.02, 0.22, t), lerp(0.26, 0.255, t) - a * 0.0, 0]), 0.0018]], 2, 5); }
    const a = f([0.06, 0.1, 0.06]), q = f([0.1, 0.02, -0.07]); sleeve(c, -e, add(a, [-e * 0.07, -0.03, 0]), [-e * 0.28, 1.04, 0.08], seed); grasp(c, -e, add(a, [-e * 0.07, -0.03, 0]), [e * 0.9, 0.3, 0.1], [0, 0.1, -1], OVER); sleeve(c, e, add(q, [e * 0.09, -0.05, 0]), [e * 0.27, 1.06, 0.0], seed + 2); grasp(c, e, add(q, [e * 0.09, -0.05, 0]), [-e * 0.9, 0.35, 0.15], [0, 0, 1], OVER);
  },
  trumpet: (c, gilt, seed, g) => {
    const e = g.chance(0.5) ? 1 : -1, from: V3 = [0, 1.525, 0.125], way = unit([e * 0.5, -0.6, 0.62]), at = (t: number) => add(from, by(way, t)); gilt.limb([[at(0), 0.014], [at(0.02), 0.008], [at(0.3), 0.0095], [at(0.6), 0.013], [at(0.72), 0.022], [at(0.79), 0.042], [at(0.815), 0.06]], 60, 18, (t) => 0.006 * (bell(t - 0.3, 0.02) + bell(t - 0.55, 0.02)), [0, 1, 0]);
    for (const s of [e, -e]) { const t = s === e ? 0.3 : 0.14, w = add(at(t), [s * 0.075, -0.045, -0.035]); sleeve(c, s, w, [s * 0.29, 1.08, 0.03], seed + s); grasp(c, s, w, [-s * 0.5, 0.3, 0.75], [-s * 0.9, -0.1, -0.2], HOLDING); }
  },
};
/** Carves one, and puts it up. Oak, with what gold is left on its wings and its hair left to the dust. `coat` is the board with the arms. */
export function carveAngel(b: Builder, p: Plan, a: Angel) {
  const g = stream(p.salt, 'ceiling', 'angel', a.name), c = new Carver(M.oak, g, 0.35, 0.75), gilt = new Carver(M.brass, g, 0.3, 0.75), seed = g.range(0, 60), blown = a.holds === 'trumpet', nod = blown ? 0.02 : g.range(0.12, 0.3), yaw = blown ? 0 : g.range(-0.3, 0.3), cs = Math.cos(nod), sn = Math.sin(nod), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const head: Frame = (q) => { const [x, y, z] = q.map((v, i) => v - NECK[i]), k = smooth(-0.1, 0.02, y), cw = lerp(1, cy, k), sw = lerp(0, sy, k), x1 = x * cw + z * sw, z1 = z * cw - x * sw; return [NECK[0] + EYES[0] + x1, NECK[1] + EYES[1] + y * cs - z1 * sn, NECK[2] + EYES[2] + y * sn + z1 * cs]; };
  robe(c, seed, g.chance(0.5) ? 1 : -1, true); hairy(c, head, { kind: g.chance(0.6) ? 'woman' : 'man', hair: g.pick(['curls', 'curls', 'locks']) }, seed, blown ? { stout: 0.9, shut: 0.2 } : { smiling: g.range(0.1, 0.6) }); HOLDS[a.holds](c, gilt, seed, g); wings(gilt, g);
  // A band round the hair, with a cross on it.
  gilt.limb(Array.from({ length: 25 }, (_, i): [V3, number, number] => { const t = (i / 24) * 2 * Math.PI; return [head([Math.sin(t) * 0.108, 0.072 - 0.01 * Math.cos(t), -0.07 + Math.cos(t) * 0.122]), 0.006, 0.01]; }), 60, 8, () => 0, [0, 1, 0]); const brow = head([0, 0.09, 0.056]); box(gilt, (q) => add(brow, q), [-0.006, -0.02, -0.006], [0.006, 0.045, 0.006]); box(gilt, (q) => add(brow, q), [-0.022, 0.012, -0.005], [0.022, 0.024, 0.005]);
  shade(c.b, -0.24); const own = new Builder(); own.append(c.b); own.append(gilt.b);
  // Gilded hair, as they all had, and paler faces and hands.
  c.parts.forEach(([from, part], i) => { for (let k = from, to = c.parts[i + 1]?.[0] ?? c.b.verts.length; k < to; k++) if (part === 'hair') own.mats[k] = M.brass; else own.verts[k].layer = part === 'skin' || part === 'white' ? 4 : 6; });
  if (a.holds === 'shield') {
    const w = 0.19, high = 2.53 * w, top = 1.2, bow = (t: number) => 0.245 - 0.05 * t * t, at = (i: number, j: number, out = 0): V3 => { const v = i / 20, t = (2 * j) / 12 - 1; return [t * w * heater(v), top - v * high, bow(t * heater(v)) + out]; };
    own.grid(21, 13, M.painted, (i, j) => { const t = (2 * j) / 12 - 1; return { p: at(i, j, 0.004), n: unit([t * 0.5, 0, 1]), u: 0.5 + (t * heater(i / 20)) / 2, v: (i / 20) * 1.0, open: 0.95, layer: a.coat, wear: 0.3 }; }); own.grid(21, 13, M.oak, (i, j) => ({ p: at(i, j, -0.018), n: [0, 0, -1], u: 0, v: 0, open: 0.5 }));
    const e = new Carver(M.brass, g, 0.3); for (const j of [0, 12]) e.limb(Array.from({ length: 11 }, (_, i): [V3, number] => [at(i * 2, j, -0.004), 0.009]), 24, 8); e.limb([0, 3, 6, 9, 12].map((j): [V3, number] => [at(0, j, -0.004), 0.009]), 12, 8); own.append(e.b);
  }
  // What it stands on: a fluted bracket with two gilded rings.
  const foot = new Builder(), lines: [number, number][] = [[0.003, -0.62], [0.03, -0.6], [0.045, -0.565], [0.03, -0.535], [0.05, -0.5], [0.085, -0.4], [0.13, -0.28], [0.185, -0.17], [0.205, -0.12], [0.19, -0.095], [0.215, -0.07], [0.215, -0.02], [0.003, -0.02]], n = 72, flute = (i: number, t: number) => (i > 3 && i < 9 ? 0.016 * Math.sin(((i - 3) / 6) * Math.PI) * (Math.abs(Math.cos(t * 6)) - 0.6) : 0), ring = (i: number, t: number): V3 => { const [r, z] = lines[i], q = r + flute(i, t); return [Math.cos(t) * q, Math.sin(t) * q, z]; };
  foot.grid(lines.length, n + 1, M.oak, (i, j) => { const t = (j / n) * 2 * Math.PI, a = ring(Math.max(0, i - 1), t), c = ring(Math.min(lines.length - 1, i + 1), t), dz = c[2] - a[2], dr = Math.hypot(c[0], c[1]) - Math.hypot(a[0], a[1]), l = Math.hypot(dz, dr) || 1, e = 0.02, side = i > 3 && i < 9 ? -(flute(i, t + e) - flute(i, t - e)) / (2 * e) / lines[i][0] : 0; return { p: ring(i, t), n: unit([(Math.cos(t) - Math.sin(t) * side) * (dz / l), (Math.sin(t) + Math.cos(t) * side) * (dz / l), -dr / l]), u: 0, v: 0, open: 0.7 + 0.3 * Math.abs(Math.cos(t * 6)), layer: 6 }; });
  for (const [r, z] of [[0.215, -0.045], [0.03, -0.535]]) foot.turn([Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * 2 * Math.PI; return { p: [r + Math.cos(t) * 0.014, z - Math.sin(t) * 0.014] as [number, number], n: [Math.cos(t), -Math.sin(t)] as [number, number], open: 0.9, along: i }; })], [0, 0, 0], M.brass, 28); for (const v of foot.verts) v.wear = 0.35;
  // Their left is to the right of whoever looks at them. They lean out from the ankles.
  const k = HIGH / 1.74, co = Math.cos(LEAN), si = Math.sin(LEAN), out = new Builder(), lean = (x: number, z: number): [number, number] => [x * co - z * si, z * co + x * si];
  for (const v of own.verts) { const [x, y, z] = v.p, [q, r, t] = v.n, [px, pz] = lean(-(z + 0.1), y), [nx, nz] = lean(-t, r); v.p = [px * k - 0.16, -x * k, pz * k]; v.n = [nx, -q, nz]; } out.append(own); const stand_ = new Builder(); stand_.place(foot, 0, [-0.16, 0, 0.012], 0.8); out.append(stand_);
  out.verts.forEach((v, i) => { if (out.mats[i] === M.brass) v.layer = 5; else if (out.mats[i] === M.oak) v.layer ??= 6; }); b.place(out, a.quarters, [a.at[0], a.at[1], a.at[2] - HIGH * co - 0.04]);
}
