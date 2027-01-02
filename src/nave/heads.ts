/**
 * Heads on the walls of nave and quire, where two arches come down together: kings and bishops, and, since nobody could see them from the floor, whoever the masons
 * felt like. Under a round arch they carry the shafts of the vault. In a Perpendicular building, where those shafts run down to the piers, there is a bust on them.
 *
 * All are in the sitter's own frame, as in `people/`: x to their left, y up, z in front, the middle between the eyes at the origin.
 */
import type { V3 } from '../capital';
import { Builder, lerp, M, onArch } from '../geometry/mesh';
import { bell, Carver, fold, line as smoothly, shade, smooth } from '../people/carver';
import type { Blend } from '../people/face';
import { stream } from '../rng';
import { bayAt } from './layout';
import type { Plan } from './plan';
import { archOf } from './profiles';
import type { Looks } from './saintly';
import { hairy, hand, type Frame } from './statue';

const TAU = Math.PI * 2, range = (n: number) => Array.from({ length: n }, (_, i) => i);
type Warp = (p: V3) => V3;
interface Folk { who: Pick<Looks, 'kind' | 'hair' | 'beard' | 'hat'>; mood?: Blend; /** Pulls the face about. */ warp?: Warp; /** What else there is to carve. */ more?: (c: Carver, head: Frame, wall: number) => void; /** How many there are of this kind, against the others. */ often: number }
const near = (p: V3, c: V3, w: number) => Math.exp(-((p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2) / (w * w));
/** Blown out, on both sides or on one. */
const puffed = (k: number, sides = [-1, 1]): Warp => ([x, y, z]) => { let q = 0; for (const e of sides) q += near([x, y, z], [e * 0.05, -0.052, 0.006], 0.034) * k; return [x + Math.sign(x) * q, y, z + q * 0.45]; };
/** A cap of linen that ties under the chin, as masons wore against the dust. */
function coif(c: Carver, head: Frame) {
  const edge = (a: number) => lerp(0.068, -0.075, smooth(0.75, 1.25, Math.abs(a))) - 0.02 * smooth(1.8, 2.6, Math.abs(a)), C = [0, 0.025, -0.072];
  const at = (u: number, a: number, o = 0): V3 => { const y = lerp(0.1315, edge(a), u ** 0.75), h = Math.max(-0.3, (y - C[1]) / 0.107), r = Math.sqrt(Math.max(0, 1 - h * h)); return head([Math.sin(a) * (0.097 * r + o), y, C[2] + Math.cos(a) * (0.112 * r + o)]); };
  c.sheet(36, 120, (u, v) => { const a = lerp(-Math.PI, Math.PI, v); return at(u, a, 0.002 + 0.006 * smooth(0.86, 0.9, u) - 0.022 * smooth(0.96, 1, u) + 0.007 * fold(a * 2.1 + 0.35 * Math.sin(u * 5 + a)) * smooth(0.25, 0.7, u) * smooth(0.9, 0.84, u) + 0.004 * bell(a, 0.05)); }, (u, v) => at(u, lerp(-Math.PI, Math.PI, v), -0.05)); c.limb([-1, 1].flatMap((e) => (e < 0 ? [0, 1, 2, 3] : [2, 1, 0]).map((k): [V3, number, number] => [head([[e * 0.088, -0.05, -0.035], [e * 0.076, -0.087, -0.014], [e * 0.046, -0.117, 0.002], [0, -0.128, 0.008]][k] as V3), 0.0045, 0.008])), 40, 8);
}
/** A cloth tied round the jaw, for the toothache, with its ends standing up on top. */
function bound(c: Carver, head: Frame) {
  c.limb(range(33).map((i): [V3, number, number] => { const a = (i / 32) * TAU + Math.PI / 2, s = Math.sin(a); return [head([Math.cos(a) * lerp(0.082, 0.117, smooth(-0.75, 0.25, s)), 0.005 + s * (s > 0 ? 0.143 : 0.128), -0.028 + 0.02 * Math.min(0, s) * -1]), 0.007, 0.021]; }), 96, 10, (_, a) => 0.0016 * Math.cos(a * 5)); c.ball(head([0, 0.15, -0.028]), [0.017, 0.014, 0.018]);
  for (const e of [-1, 1]) c.limb([[head([e * 0.01, 0.15, -0.028]), 0.006, 0.008], [head([e * 0.04, 0.178, -0.026]), 0.007, 0.018], [head([e * 0.062, 0.212, -0.02]), 0.004, 0.02]], 18, 12);
}
/** Two hands that pull the mouth wide. */
function pulling(c: Carver, head: Frame, /** How far behind is the wall, which the sleeves run back into. */ wall: number) {
  for (const e of [-1, 1]) { const wrist: V3 = [e * 0.076, -0.212, 0.022], turn = (d: V3): V3 => { const o = head([0, 0, 0]), q = head(d); return [q[0] - o[0], q[1] - o[1], q[2] - o[2]]; }; hand(c, e, head(wrist), turn([-e * 0.33, 0.93, 0.08]), turn([-e * 0.25, 0, -1]), { bend: [[0.5, 0.5], [0.02, 0.24], [1.3, 1.25], [1.35, 1.25], [1.35, 1.2]], lean: [-0.1, 0, 0, 0.02, 0.05] }); c.limb([[head([e * 0.078, -0.2, 0.018]), 0.031, 0.024], [head([e * 0.118, -0.27, -0.01]), 0.042, 0.036], [head([e * 0.115, -0.34, -0.1]), 0.05, 0.045], [head([e * 0.1, -0.36, -0.2]), 0.052, 0.05], [[e * 0.1, head([0, -0.34, -0.2])[1], wall], 0.052, 0.052]], 24, 20, (t, a) => 0.004 * Math.sin(t * 24 + a)); }
}
const tongue = (c: Carver, head: Frame) => c.limb([[head([0, -0.066, 0.012]), 0.014, 0.006], [head([0, -0.071, 0.041]), 0.015, 0.0065], [head([0.001, -0.09, 0.055]), 0.0155, 0.0065], [head([0.002, -0.112, 0.053]), 0.012, 0.005], [head([0.002, -0.121, 0.049]), 0.003, 0.003]], 26, 16, (_, a) => -0.002 * bell(a, 0.4));
/** Ears like a donkey's, on a fool's hood. */
function fool(c: Carver, head: Frame) {
  coif(c, head); for (const e of [-1, 1]) { c.limb([[head([e * 0.05, 0.12, -0.06]), 0.024, 0.018], [head([e * 0.085, 0.16, -0.055]), 0.027, 0.014], [head([e * 0.125, 0.215, -0.03]), 0.021, 0.01], [head([e * 0.15, 0.245, 0.0]), 0.004, 0.004]], 30, 16, (_, a) => -0.007 * bell(a, 0.6)); c.ball(head([e * 0.153, 0.243, 0.006]), [0.014, 0.014, 0.014]); }
}
export const FOLK = {
  king: { who: { kind: 'old man', hair: 'locks', beard: 'forked', hat: 'crown' }, often: 3 }, 'young king': { who: { kind: 'man', hair: 'locks', hat: 'crown' }, often: 2 }, queen: { who: { kind: 'woman', hair: 'veil', hat: 'crown' }, often: 3 }, bishop: { who: { kind: 'old man', hair: 'soft', hat: 'mitre' }, often: 3 },
  monk: { who: { kind: 'man', hair: 'tonsure' }, mood: { stout: 1.2 }, often: 2 }, prophet: { who: { kind: 'old man', hair: 'bald', beard: 'long' }, mood: { stern: 1 }, often: 2 }, lady: { who: { kind: 'woman', hair: 'veil' }, often: 2 }, widow: { who: { kind: 'old woman', hair: 'veil' }, mood: { sad: 1.1, hollow: 0.8 }, often: 1 }, youth: { who: { kind: 'man', hair: 'curls' }, mood: { smiling: 0.8 }, often: 2 }, burgess: { who: { kind: 'man', hair: 'curls', beard: 'short' }, often: 2 },
  mason: { who: { kind: 'man', hair: 'none' }, mood: { bones: 0.8 }, more: coif, often: 2 },
  toothache: { who: { kind: 'old man', hair: 'soft' }, mood: { grieving: 1.8, sad: 1.2, shut: 0.4 }, warp: puffed(0.02, [1]), more: bound, often: 2 }, wind: { who: { kind: 'man', hair: 'curls' }, mood: { stern: 0.6, stout: 1 }, warp: (p) => { const q = puffed(0.024)(p), k = near(p, [Math.sign(p[0]) * 0.022, -0.066, 0.03], 0.016); return [q[0] - Math.sign(p[0]) * 0.012 * k, q[1], q[2] + 0.007 * near(p, [0, -0.066, 0.038], 0.018)]; }, often: 1 },
  tongue: { who: { kind: 'man', hair: 'soft' }, mood: { parted: 2.4, snub: 0.8, wide: 0.6 }, more: tongue, often: 2 }, puller: { who: { kind: 'man', hair: 'soft' }, mood: { parted: 2.6, broad: 1, eyes: 0.6 }, warp: (p) => { const e = Math.sign(p[0]), k = near(p, [e * 0.026, -0.065, 0.028], 0.021); return [p[0] + e * 0.022 * k, p[1] + 0.004 * k, p[2] - 0.004 * k]; }, more: pulling, often: 2 },
  fool: { who: { kind: 'man', hair: 'none' }, mood: { smiling: 2, nosy: 0.9, chin: 1.1, parted: 0.8 }, more: fool, often: 2 },
} satisfies Record<string, Folk>;
export type Head = keyof typeof FOLK;

/** One of them in its place: how high the stone is that it grows from, and whether it has shoulders. */
export interface Mount { name: string; who: Head; at: V3; side: 1 | -1; /** Against life. */ size: number; bust: boolean }
const known = new WeakMap<object, Mount[]>();
export function headsOf(p: Plan): Mount[] {
  const was = known.get(p); if (was) return was; const all: Mount[] = [], g = stream(p.salt, 'heads'); let bag: Head[] = [];
  const draw = (): Head => { if (!bag.length) { const lots = (Object.keys(FOLK) as Head[]).flatMap((k) => range(FOLK[k].often).map(() => k)); while (lots.length) bag.push(lots.splice(g.int(0, lots.length - 1), 1)[0]); } return bag.pop()!; };
  for (const [arm, from, to] of [['nave', -p.reach, p.reach - 1], ['quire', p.reach + 1, p.reach + p.cross.quire - 1]] as const) {
    const q = p.arms[arm], size = 1.3, bust = q.style === 'perp', half = q.bay / 2; let z = q.arcade.spring, x = q.wall.nave;
    if (q.style === 'norman') { z = q.strings[0] - 0.23; x -= 0.1; } // in front of the corbel, whose foot it hides
    else if (bust) { z = q.pier.top + 0.47 * size; x -= 0.24; }
    else { const rim = Math.max(...archOf(q.style, q.arcade.depth, q.arcade.orders).flat().map((v) => v.p[1])); for (let i = 0; i <= 240; i++) { const o = onArch(q.arcade, i / 240, rim); if (half - o.y > 0.15) { z = q.arcade.spring + o.z + 0.12; break; } } }
    for (let bay = from; bay <= to; bay++) for (const side of [-1, 1] as const) all.push({ name: `${arm} ${bay}/${side}`, who: draw(), at: [side * x, bayAt(p, bay) + half, z], side, size, bust });
  }
  known.set(p, all); return all;
}

const REAR = -0.15;
/** Carves one and puts it on its wall. */
export function carveHead(b: Builder, p: Plan, m: Mount) {
  const g = stream(p.salt, 'heads', m.name), { who, mood, warp, more } = FOLK[m.who] as Folk, c = new Carver(M.dressed, g, g.range(0.25, 0.7), 0.62), seed = g.range(0, 50), down = g.range(0.24, 0.42), aside = g.range(-0.28, 0.28), cs = Math.cos(down), sn = Math.sin(down), ca = Math.cos(aside), sa = Math.sin(aside), O: V3 = [0, -0.05, -0.07], up = 0.42; // `shade` wants everything over the ground
  const head: Frame = (q0) => { const [x, y, z] = (warp ? warp(q0) : q0).map((v, i) => v - O[i]), x1 = x * ca + z * sa, z1 = z * ca - x * sa; return [O[0] + x1, O[1] + up + y * cs - z1 * sn, O[2] + y * sn + z1 * cs]; };
  hairy(c, head, who, seed, mood, 1, true); more?.(c, head, REAR - (m.bust ? 0.24 : 0.03));
  // What it grows from: shoulders, or a stop of stone that runs back to the wall under the neck.
  type Key = [number, number, number, number]; const bust = m.bust && m.who !== 'puller', veil = who.hair === 'veil', form = stream(p.salt, 'heads', 'stop', m.at[1] > p.cross.y ? 1 : 0).int(0, 2), flutes = [1.6, 0, 1.12][form], most = form === 1 ? 0 : form ? 0.03 : 0.016;
  const line = (keys: Key[]) => { const curve = smoothly(keys.map((k, i) => [i, ...k])), at = (u: number) => curve(u * (keys.length - 1)); c.sheet(40, 70, (u, v) => { const [y, w, d, z] = at(u), a = lerp(-Math.PI, Math.PI, v), f = bust ? 0.012 * fold(a * 2.2 + Math.sin(u * 3 + seed) * 0.4) * smooth(0.25, 0.6, u) : form === 1 ? 0.02 * (Math.sqrt(Math.abs(Math.sin(u * 15.7))) - 0.7) * smooth(0.36, 0.42, u) * smooth(1, 0.9, u) : most * fold(a * flutes + 0.5) * smooth(0.1, 0.5, u) * smooth(1, 0.8, u); return [Math.sin(a) * (w + f), up + y, z + Math.cos(a) * (d + f)]; }, (u) => { const [y, , , z] = at(u); return [0, up + y, z]; }, (u, v) => 0.6 + 0.4 * fold(lerp(-Math.PI, Math.PI, v) * (bust ? 2.2 : flutes) + 0.5) * smooth(0, 0.3, u)); };
  if (bust) line([[-0.07, 0.056, 0.05, -0.075], [-0.135, 0.062, 0.056, -0.08], [-0.17, 0.1, 0.072, -0.08], [-0.215, 0.165, 0.092, -0.075], [-0.275, 0.16, 0.1, -0.08], [-0.37, 0.085, 0.07, -0.11], [-0.455, 0.004, 0.004, -0.15]]); else if (veil) line([[-0.07, 0.056, 0.05, -0.075], [-0.14, 0.11, 0.07, -0.085], [-0.2, 0.166, 0.105, -0.07], [-0.245, 0.17, 0.105, -0.08], [-0.3, 0.1, 0.07, -0.11], [-0.38, 0.004, 0.004, -0.15]]);
  else line([[-0.07, 0.056, 0.05, -0.075], [-0.14, 0.064, 0.06, -0.085], [-0.16, 0.088, 0.082, -0.1], [-0.19, 0.084, 0.078, -0.115], [-0.25, 0.046, 0.046, -0.135], [-0.31, 0.004, 0.004, -0.15]]);
  c.ball([0, up, -0.17], [0.1, 0.13, 0.105], 16);
  // Pupils were drilled, so that whoever stood below could see where somebody looked.
  const first = c.b.verts.length; if (c.strokes.length > 5) for (const { pts } of c.strokes.slice(4, 6)) { const o = [0, 1, 2].map((i) => (pts[0][i] + pts[1][i]) / 2) as V3, [q, r, t] = [0, 1, 2].map((i) => head([0, 0, 1])[i] - head([0, 0, 0])[i]) as V3, e = [t, 0, -q], w = [r * e[2] - t * e[1], t * e[0] - q * e[2], q * e[1] - r * e[0]]; c.sheet(1, 12, (u, v) => { const a = v * TAU, k = u * 0.0042; return [o[0] + (e[0] * Math.cos(a) + w[0] * Math.sin(a)) * k - q * 0.0008, o[1] + (e[1] * Math.cos(a) + w[1] * Math.sin(a)) * k - r * 0.0008, o[2] + (e[2] * Math.cos(a) + w[2] * Math.sin(a)) * k - t * 0.0008]; }, () => [o[0] - q, o[1] - r, o[2] - t]); }
  shade(c.b, REAR); c.b.verts.forEach((v, i) => { v.open = i >= first ? 0.04 : Math.max(v.n[2] < -0.1 ? 0.38 : 0.06, v.open ** 1.9); }); const s = m.size, own = new Builder();
  for (const v of c.b.verts) { const [x, y, z] = v.p, [q, r, t] = v.n; v.p = [-(z - REAR) * s, -x * s, (y - up) * s]; v.n = [-t, -q, r]; }
  own.append(c.b); b.place(own, m.side > 0 ? 0 : 2, m.at);
}
