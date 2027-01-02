/**
 * Saints who stand in niches, whole. Everybody is known by what they hold, as in the Middle Ages: keys, a sword, a wheel. Set out like the effigies, in the sitter's
 * own frame (x to their left, y up, z in front, soles at y = 0), then put on a pedestal by `stand`. Hair, beards and drapery differ with who it is and with the salt.
 */
import type { V3 } from '../capital';
import { Builder, cross, lerp, unit, type Material } from '../geometry/mesh';
import { bell, Carver, clamp, fold, line, mitre, noise, shade, smooth, trunk } from '../people/carver';
import { BLESSING, type Blend, handOf, headOf, HOLDING, somebody, strokesOf, weather, type Pose } from '../people/face';
import type { Rng } from '../rng';
import { infant } from './mary';
import { veiled, vested } from './effigy';
import { SAINTS, type Carry, type Grip, type Looks, type Saint } from './saintly';

export const EYES: V3 = [0, 1.6, 0.035], NECK: V3 = [0, -0.13, -0.07], CARRY: Pose = { bend: [[0.2, 0.25], [0.12, 0.2], [0.1, 0.2], [0.12, 0.22], [0.18, 0.25]], lean: [-0.5, -0.06, 0, 0.06, 0.14] };
export const add = (...v: V3[]): V3 => [0, 1, 2].map((i) => v.reduce((s, q) => s + q[i], 0)) as V3, by = (v: V3, k: number): V3 => [v[0] * k, v[1] * k, v[2] * k];
/** A place to build in: where it is, and which ways its own x, y and z go. */
export type Frame = (p: V3) => V3;
export const frame = (o: V3, x: V3, y: V3, z: V3): Frame => (p) => add(o, by(x, p[0]), by(y, p[1]), by(z, p[2]));
export function box(c: Carver, f: Frame, lo: V3, hi: V3) {
  const mid = f([0, 1, 2].map((i) => (lo[i] + hi[i]) / 2) as V3);
  for (const i of [0, 1, 2]) for (const side of [lo, hi]) c.sheet(1, 1, (u, v) => { const p = [0, 0, 0] as V3; p[i] = side[i]; p[(i + 1) % 3] = u ? hi[(i + 1) % 3] : lo[(i + 1) % 3]; p[(i + 2) % 3] = v ? hi[(i + 2) % 3] : lo[(i + 2) % 3]; return f(p); }, () => mid);
}
/** Turned on a lathe about the frame's y: heights and radii. */
export function pot(c: Carver, f: Frame, keys: [number, number][], n = 20, sides?: number) { const at = (u: number) => { const k = u * (keys.length - 1), i = Math.min(keys.length - 2, Math.floor(k)); return [lerp(keys[i][0], keys[i + 1][0], k - i), lerp(keys[i][1], keys[i + 1][1], k - i)]; }; c.sheet((keys.length - 1) * (sides ? 1 : 2), sides ?? n, (u, v) => { const [y, r] = at(u), a = (v + (sides ? 0.5 / sides : 0)) * 2 * Math.PI; return f([Math.cos(a) * r, y, Math.sin(a) * r]); }, (u) => f([0, at(u)[0] - 0.001, 0])); }

/** A hand where it is wanted: `along` is the way its fingers go and `palm` the way its palm faces. */
export function hand(c: Carver, e: number, wrist: V3, along: V3, palm: V3, pose: Pose, size = 1) {
  const f = unit(along), p = unit(add(palm, by(f, -(palm[0] * f[0] + palm[1] * f[1] + palm[2] * f[2])))), t = e > 0 ? cross(p, f) : cross(f, p), s = handOf(pose); weather(s, Math.round(1 + c.wear * 4));
  c.skin(s, ([x, y, z]) => add(wrist, by(f, x * size), by(t, y * size), by(p, z * size)), e < 0, (q) => q[0] > -0.05);
}
/** The cloth of a robe, by height: half its width, and its depth. */
export const ROBE: [number, number, number, number?][] = [[0.0, 0.212, 0.142], [0.1, 0.19, 0.134], [0.5, 0.172, 0.126], [0.85, 0.176, 0.126], [1.02, 0.156, 0.114], [1.2, 0.17, 0.13], [1.33, 0.178, 0.108], [1.41, 0.13, 0.08], [1.452, 0.078, 0.066, -0.014], [1.47, 0.068, 0.062, -0.02]];
export const body = line(ROBE.map(([y, w, d, z]) => [y, w, d, z ?? 0]));
/** A point `out` from the robe, at a height and an angle from the front. */
export const on = (y: number, a: number, out: number): V3 => { const [w, d, z] = body(y), s = Math.sin(a), q = Math.cos(a), e = 0.88; return [Math.sign(s) * Math.abs(s) ** e * (w + out), y, z + Math.sign(q) * Math.abs(q) ** e * (d + out)]; };

/** The toe of a shoe, showing under the hem. */
export function shoe(c: Carver, s: number, /** How far in front of where somebody stands. */ z0 = 0) { c.sheet(24, 24, (u, v) => { const a = v * 2 * Math.PI, t = u * 1.57, k = Math.cos(t) ** 0.8, l = Math.sin(t); return [s * (0.066 + 0.036 * l) + Math.cos(a) * 0.037 * k, 0.018 + Math.sin(a) * lerp(0.034, 0.017, l) * k - 0.004 * l, z0 + 0.06 + 0.155 * l]; }, (u) => [s * 0.08, 0.018, z0 + 0.05 + 0.1 * u]); }
/** Robes to the ground, drawn in by a belt. The weight is on one leg, and the other knee shows through. `e` is the side of the free leg. */
export function robe(c: Carver, seed: number, e: number, belted: boolean, /** How far in it is kept, where a mantle covers it. */ under: (y: number, a: number) => number = () => 0) {
  const { g } = c, n = g.range(3.2, 4.4), belt = g.range(0.98, 1.06), knee = (y: number, a: number) => bell(y - 0.5, 0.17) * bell(a - e * 0.5, 0.42);
  c.mark('robe'); trunk(c, ROBE, (a) => 0.012 + 0.01 * noise(a * 3 + seed, 1), 1.47, (y, a) => {
    const k = smooth(belt, 0.5, y), q = knee(y, a), w = fold(a * n + 0.45 * (noise(a * 1.5 + seed, y * 2.1) - 0.5) + 0.16 * Math.sin(y * 20 + a * 3) * smooth(0.24, 0.03, y)), up = fold(a * n * 1.7 + 0.4 * noise(a * 2, y * 5 + seed)) * smooth(1.34, 1.1, y) * (1 - k);
    return { d: (0.04 * w - 0.02) * k * (1 - 0.75 * q) + 0.04 * q + 0.009 * up + 0.014 * bell(y - belt - 0.035, 0.03) - 0.008 * bell(y - belt, 0.016) - under(y, a), v: lerp(1, w, k * (1 - q)) * (1 - 0.3 * bell(y - belt, 0.012)) };
  }, 130, 170, 2.5);
  c.mark('gold'); if (belted) { c.limb(Array.from({ length: 15 }, (_, i): [V3, number, number] => [on(belt, lerp(-1.9, 1.9, i / 14), 0.003), 0.013, 0.007]), 60, 10, () => 0, [0, 1, 0]); c.limb([[[0.01, belt - 0.02, 0.125], 0.009, 0.006], [[0.014, belt - 0.2, 0.142], 0.009, 0.006], [[0.018, belt - 0.33, 0.15], 0.011, 0.007]], 20, 10); }
  c.mark('wood'); for (const s of [-1, 1]) shoe(c, s);
  c.mark('gold'); c.limb(Array.from({ length: 19 }, (_, i): [V3, number, number] => { const a = (i / 18 + 0.5) * 2 * Math.PI; return [[Math.sin(a) * 0.071, 1.468 - 0.014 * Math.cos(a), -0.02 + Math.cos(a) * 0.066], 0.0085, 0.011]; }), 60, 10, (t) => 0.001 * Math.sin(t * 190), [0, 1, 0]);
}
/** How a mantle lies: how many folds, how low it dips, how low it starts, and how it bows. */
interface Drape { N: number; dip: number; low: number; bow: number }
const level = ({ dip, low, bow }: Drape, s: number, q: number): [number, number] => { const a = lerp(-2.3, 1.02, q), y0 = lerp(1.1, low, s), y1 = lerp(1.17, 1.01, s); return [a, lerp(y0, y1, q ** lerp(1, bow, s)) - lerp(0.03, dip, s) * 4 * q * (1 - q) * (1 - 0.35 * q)]; };
/** Columns crowd together near an edge that slants, which would otherwise come out as a row of teeth. */
const close = (v: number) => lerp(v * v, v, 0.22);
/** A mantle thrown over one shoulder, brought round under the other arm and across the front, where the hand on side `e` holds it up. Its folds all run to that hand. */
function wrapped(c: Carver, seed: number, e: number, drape: Drape) {
  const { g } = c, { N } = drape;
  const cloth = (s: number, q: number) => { const [a, y] = level(drape, s, q), space = Math.abs(level(drape, Math.min(1, s + 0.05), q)[1] - level(drape, Math.max(0, s - 0.05), q)[1]) / (0.1 * N), w = fold(s * N + 0.55 * (noise(q * 3 + seed, s * 2.5) - 0.5) + 0.25 * Math.sin(q * 7 + seed)), knee = bell(y - 0.52, 0.17) * bell(a + 0.5, 0.45), k = Math.min(0.036, space * 0.34) * (1 - 0.6 * knee); return { a, y, w, d: 0.028 + k * (w - 0.45) + 0.036 * knee + 0.02 * bell(s - 0.03, 0.035) + 0.055 * smooth(0.72, 1, q) - 0.034 * smooth(0.975, 1, s) - 0.03 * smooth(0.02, 0, s) }; };
  c.mark('mantle'); c.sheet(150, 110, (s, q) => { const { a, y, d } = cloth(s, q); return on(y, a * e, d); }, (s, q) => { const [a, y] = level(drape, lerp(0.12, 0.88, s), q); return on(y, a * e, -0.03); }, (s, q) => 0.4 + 0.6 * cloth(s, q).w);
  // Over the shoulder, down the back, and down in front as far as the forearm.
  const front = (y: number) => lerp(0.95, 0.24, smooth(1.02, 1.4, y)), foot = (v: number) => lerp(1.0, 0.2, smooth(0.36, 0.5, v)), over = (y: number, v: number) => { const w = fold(v * 4.6 + 0.3 * (noise(v * 4, y * 3 + seed) - 0.5) + (1.4 - y) * 0.5), edge = smooth(0, 0.05, v); return { w, d: 0.03 + 0.022 * (w - 0.5) * smooth(1.43, 1.3, y) * edge - 0.034 * (1 - edge) + 0.01 * bell(v - 0.06, 0.03) - 0.02 * smooth(1.41, 1.45, y) }; };
  c.sheet(84, 76, (u, k) => { const v = close(k), y = lerp(foot(v), 1.45, u); return on(y, lerp(front(y), 2.6, v) * e, over(y, v).d); }, (u, k) => { const v = close(k), y = lerp(foot(v), 1.45, u); return on(y, (lerp(front(y), 2.6, v) + 0.25) * e, -0.03); }, (u, k) => 0.45 + 0.55 * over(lerp(foot(close(k)), 1.45, u), close(k)).w);
  // What is left over falls from the hand, to and fro, and its hem steps down with it. It has a back, as it hangs clear of the robe.
  const turns = g.pick([2.5, 3.5]), zig = (v: number) => 1 - Math.abs((((v * turns) % 1) + 1) % 1 - 0.5) * 2, end = g.range(0.36, 0.5), fall = (u: number, v: number, back = 0): V3 => { const y = lerp(1.06, end + 0.2 * v + 0.07 * zig(v), u), a = lerp(lerp(0.9, 0.66, u), lerp(1.3, 1.75, smooth(0, 0.6, u)), v), side = Math.min(smooth(0, 0.04, v), smooth(1, 0.96, v)); return on(y, a * e, 0.022 + 0.04 * smooth(0.75, 1, y) + (1 - back) * (0.008 + side * (0.012 + 0.036 * smooth(0, 1, zig(v)) * smooth(0, 0.3, u)))); };
  c.sheet(70, 72, (u, v) => fall(u, v), (u) => [0, lerp(1.05, end, u), -0.02], (_, v) => 0.4 + 0.6 * smooth(0, 1, zig(v))); c.sheet(3, 72, (u, v) => { const p = fall(1, v), q = fall(1, v, 0.9); return [lerp(p[0], q[0], u), lerp(p[1], q[1], u), lerp(p[2], q[2], u)]; }, () => [0, 2, 0], () => 0.6); for (const v of [0, 1]) c.sheet(40, 2, (u, k) => fall(u, v, k * 0.9), () => [0, 0.8, v ? 0.2 : -0.2], () => 0.6);
}
/** A mantle that hangs from both shoulders, open in front, with a clasp. */
export function opened(c: Carver, seed: number, /** How low it reaches. */ hem = 0.012) {
  c.mark('mantle'); const { g } = c, n = g.range(3, 4.2), wide = g.range(0.85, 1.1), edge = line([[0, wide], [0.5, wide + 0.06], [1.0, wide + 0.2], [1.2, 0.95], [1.36, 0.55], [1.44, 0.4]]);
  for (const e of [-1, 1]) {
    const lap = (y: number, v: number) => { const a = lerp(edge(y)[0], 2.6, v), w = fold(v * n + 0.5 * (noise(v * 3 + seed, y * 2.4, e + 5) - 0.5) + 0.25), k = smooth(1.38, 0.9, y); return { a, w: lerp(1, w, k), d: 0.026 - 0.02 * smooth(1.4, 1.45, y) + (0.036 * w - 0.01) * k * smooth(0, 0.16, v) + 0.013 * bell(v - 0.05, 0.04) - 0.036 * smooth(0.03, 0, v) + 0.035 * bell(y - 1.12, 0.14) * smooth(0.05, 0.3, v) - 0.04 * smooth(hem, hem - 0.012, y) }; };
    c.sheet(130, 76, (u, v) => { const y = lerp(hem, 1.45, u), { a, d } = lap(y, close(v)); return on(y, a * e, d); }, (u, v) => { const y = lerp(hem, 1.45, u); return on(y, (lap(y, close(v)).a + 0.25) * e, -0.03); }, (u, v) => 0.45 + 0.55 * lap(lerp(hem, 1.45, u), close(v)).w);
  }
  c.mark('gold'); const clasp = on(1.385, 0, 0.022); c.ball(clasp, [0.03, 0.03, 0.012]); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; c.ball(add(clasp, [Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0.002]), [0.01, 0.01, 0.009], 6); }
  c.limb(Array.from({ length: 9 }, (_, i): [V3, number] => [on(1.4 - 0.016 * (1 - (i / 4 - 1) ** 2), (i / 4 - 1) * 0.5, 0.012), 0.008]), 20, 8);
}

/** Hair, a beard and the face among them, all put in place by `head`. */
export function hairy(c: Carver, head: Frame, who: Pick<Looks, 'kind' | 'hair' | 'beard' | 'hat'>, seed: number, /** What shows in the face. */ mood: Blend = {}, size = 1, plain = false) {
  const { g } = c, lock = (pts: V3[], r: number, n = 24) => c.limb(pts.map((p, i): [V3, number] => [p, size * r * line([[0, 0.7], [0.3, 1], [0.7, 0.9], [1, 0.25]])(i / (pts.length - 1))[0]]), n, 9, (_, a) => 0.1 * r * size * Math.sin(a * 5)), at = (p: V3[]) => p.map(head);
  c.mark('hair'); // A cap of hair, from `top` down to its edge, both by the angle round the head from the front.
  const C: V3 = [0, 0.025, -0.072], R: V3 = [0.092, 0.1, 0.108], cap = (top: (a: number) => number, edge: (a: number) => number, strands: number, curl: number, /** Where it ends, towards the front. */ from = 0, /** Whether the top of the head is bare. */ bare = from > 0) => {
    const spot = (u: number, a: number, out: number): V3 => { const y = lerp(top(a), edge(a), u), h = (y - C[1]) / R[1], r = h > 0 ? Math.sqrt(Math.max(0, 1 - h * h)) : 1 - 0.1 * h * h; return head([C[0] + Math.sin(a) * (R[0] * r + out * Math.max(0.3, r)), y + out * Math.max(0, h), C[2] + Math.cos(a) * (R[2] * r + out * Math.max(0.3, r))]); };
    const thick = (u: number, a: number) => { const fade = smooth(0, 0.3, u) * smooth(1, 0.86, u), w = curl ? 0.5 + 0.5 * Math.sin(a * strands * 1.3 + 2.2 * Math.sin(u * 17 + seed)) * Math.sin(u * 15 + 2 * Math.sin(a * strands * 0.8)) : fold(a * strands + 0.5 * Math.sin(u * 9 + seed + a) * u); return { w: lerp(0.8, w, fade), d: 0.012 + (curl ? 0.013 : 0.008) * w * fade + 0.004 * smooth(0.6, 0.9, u) - 0.042 * smooth(0.95, 1, u) - (bare ? 0.032 * smooth(0.12, 0, u) : 0) - (from ? 0.022 * smooth(from + 0.12, from, Math.abs(a)) : 0) }; };
    const way = (v: number) => (from ? lerp(from, 2 * Math.PI - from, v) : lerp(-Math.PI, Math.PI, v)), near = (a: number) => (a > Math.PI ? a - 2 * Math.PI : a);
    c.sheet(44, 150, (u, v) => { const a = near(way(v)); return spot(u ** 0.7, a, thick(u ** 0.7, a).d); }, (u, v) => spot(u ** 0.7, near(way(v)), -0.05), (u, v) => 0.55 + 0.45 * thick(u ** 0.7, near(way(v))).w);
  };
  const crown = C[1] + R[1] - 0.0005, brow = who.kind.endsWith('woman') ? 0.07 : 0.066, sides = (front: number, ear: number, nape: number) => { const f = line([[0, front], [0.5, front - 0.008], [0.85, lerp(front, ear, 0.45)], [1.15, ear], [1.8, ear - 0.02], [2.4, nape], [3.15, nape]]); return (a: number) => f(Math.abs(a))[0]; };
  const parted = (front: number, ear: number, nape: number) => { const low = sides(front, ear, nape), part = g.range(0.01, 0.022); return (a: number) => low(a) + part * bell(a, 0.32) - 0.016 * bell(Math.abs(a) - 0.72, 0.22); };
  if (who.hair === 'curls') cap(() => crown, sides(brow, -0.045, -0.1), 9, 1);
  if (who.hair === 'soft') cap(() => crown, sides(brow - 0.012, -0.025, -0.09), 7, 1);
  if (who.hair === 'locks' || who.hair === 'loose') cap(() => crown, parted(brow, -0.05, -0.12), who.hair === 'loose' ? 8 : 7, 0);
  if (who.hair === 'bald') cap((a) => lerp(0.085, 0.05, smooth(1.7, 1.1, Math.abs(a))), sides(0.04, -0.045, -0.1), 8, 1, 1.0);
  if (who.hair === 'tonsure') cap(() => 0.1, sides(0.055, -0.03, -0.08), 11, 0, 0, true);
  if (who.hair === 'curls' || who.hair === 'bald') for (const e of [-1, 1]) for (let i = 0; i < 11; i++) { const a = e * lerp(who.hair === 'bald' ? 1.15 : 0.12, 2.2, i / 10), y = sides(brow + 0.012, -0.035, -0.09)(a), r = 0.0125, o: V3 = [Math.sin(a) * 0.1, y, C[2] + Math.cos(a) * (R[2] + 0.004)], s = unit([Math.cos(a), 0, -Math.sin(a)]), turn = g.chance(0.5) ? 1 : -1; lock(at(Array.from({ length: 9 }, (_, k): V3 => { const t = (k / 8) * 8, q = r * (1 - k / 11); return add(o, by(s, Math.cos(t) * q * turn), [0, Math.sin(t) * q, 0], by(unit([Math.sin(a), 0, Math.cos(a)]), 0.003 + k * 0.0008)); })), 0.0062, 26); }
  if (who.hair === 'locks') for (const e of [-1, 1]) for (let i = 0; i < 7; i++) for (const k of [0, 1]) { const z = -0.015 - i * 0.02 - k * 0.008, x = 0.084 + 0.008 * k, w = 0.009 * (i % 2 ? 1 : -1), y = k ? -0.02 : 0.02; lock(at([[e * x, y, z], [e * (x + 0.008), y - 0.03, z + w], [e * (x + 0.006), y - 0.062, z - w], [e * (x + 0.014), y - 0.09, z + w * 0.5], [e * (x + 0.02), y - 0.085, z + w * 2]]), 0.0115); }
  // Long hair falls over the shoulders, before and behind.
  if (who.hair === 'loose') for (const e of [-1, 1]) for (let i = 0; i < 12; i++) { const t = i / 11, w = 0.008 * (i % 2 ? 1 : -1), a = lerp(0.5, 1.9, t), low = lerp(1.13, 1.2, t) + g.range(-0.03, 0.02), to = (y: number, o: number) => on(y, e * (a + o), 0.016); lock([head([e * (0.088 + 0.004 * (i % 2)), 0.0, -0.02 - t * 0.085]), head([e * 0.1, -0.055, -0.018 - t * 0.09]), head([e * (0.098 + 0.01 * t), -0.115, -0.01 - t * 0.085]), add(to(1.4, 0), [0, 0.02, 0]), to(1.33, w * 9), to(1.26, -w * 9), to(low, w * 5)], 0.0125, 40); }
  if (who.beard) {
    const long = { short: 0.05, long: 0.15, forked: 0.12 }[who.beard], forks = who.beard === 'forked' ? 1 : 0, S = 1.22, root = (v: number): V3 => { const k = Math.abs(v) / S; return [0.071 * Math.sin(v * 1.28), lerp(-0.079, -0.012, k ** 2.2), lerp(0.031, -0.03, k ** 1.9)]; }, wave = (u: number, v: number) => fold(v * 5.4 + 0.5 + 0.3 * Math.sin(u * (long * 55) + seed + Math.abs(v) * 2) * Math.sign(v)), down = (v: number) => { const k = Math.abs(v) / S; return lerp(0.028 + long, 0.02, smooth(0, 0.8, Math.abs(k - forks * 0.3) * (1 + forks * 0.25))) - forks * 0.035 * bell(k, 0.09); };
    const at = (u: number, v: number): V3 => { const r = root(v), l = down(v), w = wave(u, v), k = Math.abs(v) / S, out = 0.017 * Math.sin(Math.min(1, u * 2.2) * Math.PI * 0.5) * (1 - 0.35 * k) + 0.007 * w * smooth(0, 0.15, u) - 0.02 * smooth(0.9, 1, u) - 0.008 * smooth(0.06, 0, u) - 0.022 * smooth(0.9, 1, k), dir = unit([Math.sin(v * 0.9), 0, Math.cos(v * 0.9)]); return head([r[0] * (1 - 0.34 * u * (long * 6)) + dir[0] * out, r[1] - l * u, r[2] + dir[2] * out - 0.02 * u * (1 - k) * (long < 0.1 ? 1 : 0.2)]); };
    c.sheet(50, 110, (u, v) => at(u, lerp(-S, S, v)), (u, v) => { const r = root(lerp(-S, S, v)); return head([r[0] * 0.3, r[1] - 0.05 * u, -0.06]); }, (u, v) => 0.5 + 0.5 * wave(u, lerp(-S, S, v)));
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) lock([head([e * 0.003, -0.049 - i * 0.003, 0.037]), head([e * 0.016, -0.053 - i * 0.004, 0.038]), head([e * 0.03, -0.066 - i * 0.004, 0.03]), head([e * 0.038, -0.086, 0.025]), head([e * (0.04 + i * 0.004), -0.103, 0.025])], 0.0058);
  }
  c.mark('skin'); const s = headOf({ ...somebody(g, who.kind), shut: g.range(0.05, 0.4), grieving: g.range(0, 0.5), smiling: g.range(0, 0.25), ...mood }); weather(s, Math.round(1 + c.wear * 6), (_, __, z) => 0.35 + 0.65 * smooth(-0.02, 0.04, z)); c.strokes.push(...strokesOf(s, (mood.shut ?? 0) > 0.95).map((q) => ({ ...q, pts: q.pts.map(head) }))); c.skin(s, head, false, who.hair === 'veil' ? (p) => p[1] < 0.075 && Math.abs(p[0]) < (p[1] < -0.07 ? 0.066 : 0.083) && p[2] > -0.07 : undefined);
  c.mark('white'); if (who.hair === 'veil') c.sheet(20, 60, (u, v) => { const a = lerp(0.95, 2 * Math.PI - 0.95, v), y = lerp(0.1, -0.14, u), h = Math.max(0, y - C[1]) / R[1], r = 0.97 * Math.sqrt(1 - h * h); return head([Math.sin(a) * R[0] * r, y, C[2] + Math.cos(a) * R[2] * r]); }, (u) => head([0, lerp(0.1, -0.14, u), C[2]]), () => 0.7); // a cap under the veil
  if (who.hair === 'veil') veiled(c, head, seed, g.chance(0.5), plain);
  if (who.hat === 'mitre') mitre(c, head, g.range(0.17, 0.25));
  c.mark('gold'); if (who.hat === 'crown') {
    const veil = who.hair === 'veil' ? 0.012 : 0, y0 = 0.072, rx = 0.098 + veil, rz = 0.112 + veil, n = g.pick([8, 10]), leaf = (_: number) => 0.027, at = (u: number, a: number, o: number): V3 => { const y = u * leaf(a), f = 1 + y * 1.3; return head([Math.sin(a) * (rx * f + o), y0 + y - 0.012 * Math.cos(a), -0.072 + Math.cos(a) * (rz * f + o)]); };
    const gem = (u: number, a: number) => { const y = u * leaf(a), q = ((((a / (2 * Math.PI)) * n * 2) % 1) + 1) % 1 - 0.5; return 0.004 * (bell(y - 0.003, 0.003) + bell(y - 0.024, 0.003)) + 0.007 * bell(Math.hypot(q * 0.032, y - 0.0135), 0.005); };
    c.sheet(16, 240, (u, v) => { const a = v * 2 * Math.PI; return at(u, a, 0.004 + gem(u, a)); }, (u, v) => at(u, v * 2 * Math.PI, -0.05)); c.sheet(3, 240, (u, v) => at(u, v * 2 * Math.PI, -0.004), (u, v) => at(u, v * 2 * Math.PI, 0.05), () => 0.5); c.sheet(1, 240, (u, v) => { const a = v * 2 * Math.PI; return at(1, a, lerp(-0.004, 0.004 + gem(1, a), u)); }, () => head([0, -0.2, -0.07]));
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, side = (k: number, y: number, o = 0) => at(y / 0.027, a + k, o), tall = 0.03; c.limb([[side(0, 0.022), 0.007, 0.004], [side(0, 0.022 + tall * 0.5), 0.0055, 0.004], [side(0, 0.022 + tall), 0.0115, 0.005], [side(0, 0.022 + tall * 1.5), 0.008, 0.004], [side(0, 0.022 + tall * 1.85), 0.001]], 16, 12); for (const s of [-1, 1]) c.limb([[side(0, 0.028), 0.005, 0.004], [side(s * 0.11, 0.04), 0.0065, 0.004], [side(s * 0.17, 0.052), 0.007, 0.004], [side(s * 0.2, 0.046), 0.003]], 12, 8); const b = a + Math.PI / n; c.ball(at(1.25, b, 0), [0.006, 0.006, 0.006], 7); }
  }
  c.mark('wood'); if (who.hat === 'brim') {
    // A traveller's hat, turned up in front, with a shell on it.
    const at = (r: number, a: number, o: number): V3 => { const up = smooth(0.1, 0.19, r) * (0.05 * smooth(0.9, 0.2, Math.abs(a)) - 0.018 * smooth(0.6, 1.6, Math.abs(a))); return head([Math.sin(a) * r, 0.072 + up + o, -0.068 + Math.cos(a) * r * (1.05 - 0.1 * smooth(0.12, 0.19, r) * bell(a, 0.8))]); };
    c.sheet(16, 90, (u, v) => at(lerp(0.09, 0.185, u), lerp(-Math.PI, Math.PI, v), 0.008 * Math.sqrt(1 - u * u)), () => head([0, -1, -0.07])); c.sheet(10, 90, (u, v) => at(lerp(0.08, 0.185, u), lerp(-Math.PI, Math.PI, v), -0.008 * Math.sqrt(1 - u * u)), () => head([0, 1, -0.07]), () => 0.6);
    c.sheet(24, 60, (u, v) => { const a = v * 2 * Math.PI, t = u * 1.57; return head([Math.sin(a) * 0.103 * Math.cos(t) ** 0.7, 0.072 + 0.1 * Math.sin(t) + 0.003 * noise(u * 5, Math.cos(a) * 3 + seed), -0.07 + Math.cos(a) * 0.113 * Math.cos(t) ** 0.7]); }, () => head([0, 0.05, -0.07]));
    const o = head([0, 0.118, 0.065]); shell(c, o, 0.03);
  }
}
/** A scallop, facing forwards. */
function shell(c: Carver, o: V3, r: number) { c.sheet(12, 60, (u, v) => { const a = lerp(-1.25, 1.25, v), q = u * r * (1 + 0.05 * Math.abs(Math.sin(a * 9))); return [o[0] + Math.sin(a) * q * 1.9 * 0.62, o[1] - r * 0.6 + Math.cos(a) * q * 1.2, o[2] + 0.35 * r * (1 - (2 * u - 1) ** 2) + 0.002 * Math.cos(a * 18) * u]; }, () => [o[0], o[1], o[2] - 1]); }

/** What the closed hand holds. Its own y runs up through the fist, and z looks outwards. `tall` is how far the hand is above the ground. */
export function held(c: Carver, what: Grip, f: Frame, e: number, tall: number) {
  const { g } = c, rod = (y0: number, y1: number, r: number, bump?: (t: number, a: number) => number) => c.limb([[f([0, y0, 0]), r], [f([0, (y0 + y1) / 2, 0]), r], [f([0, y1, 0]), r]], 24, 12, bump);
  if (what === 'keys') for (const s of [0, 1]) {
    const tip = s ? 0.24 : -0.12, q = frame(f([0, 0, s * 0.018]), unit(add(f([Math.cos(tip), -Math.sin(tip), 0]), by(f([0, 0, 0]), -1))), unit(add(f([Math.sin(tip), Math.cos(tip), 0]), by(f([0, 0, 0]), -1))), unit(add(f([0, 0, 1]), by(f([0, 0, 0]), -1))));
    c.limb([[q([0, -0.06, 0]), 0.008], [q([0, 0.1, 0]), 0.008], [q([0, 0.26, 0]), 0.008]], 24, 10, (t) => 0.003 * (bell(t - 0.25, 0.02) + bell(t - 0.7, 0.02))); c.limb(Array.from({ length: 15 }, (_, i): [V3, number] => { const a = (i / 14) * 2 * Math.PI; return [q([Math.sin(a) * 0.03, -0.09 + Math.cos(a) * 0.03, 0]), 0.0075]; }), 36, 10);
    for (const [y0, y1, w] of [[0.18, 0.25, 0.022], [0.18, 0.2, 0.05], [0.23, 0.25, 0.05], [0.207, 0.222, 0.042]]) box(c, q, s ? [0, y0, -0.006] : [-w, y0, -0.006], s ? [w, y1, 0.006] : [0, y1, 0.006]);
  }
  if (what === 'sword' || what === 'knife') {
    const up = what === 'knife', long = up ? 0.25 : tall - 0.03, w = up ? 0.021 : 0.025, d = up ? 1 : -1, y0 = d * 0.055; rod(-0.06, 0.06, 0.013, (t, a) => 0.0016 * Math.sin(t * 60 + a));
    c.sheet(30, 20, (u, v) => { const a = v * 2 * Math.PI, k = up ? w * (1 - 0.1 * u) * smooth(1, 0.72, u) ** 0.6 : w * lerp(1, 0.7, u) * smooth(1, 0.94, u) ** 0.7, x = Math.cos(a), z = Math.sin(a); return f([k * x + (up ? 0.007 * u : 0), y0 + d * long * u, Math.sign(z) * (1 - Math.abs(x)) * 0.0085]); }, (u) => f([0, y0 + d * long * u, 0]));
    if (!up) { c.limb([[f([-0.1, y0, 0]), 0.012], [f([0, y0 + 0.006, 0]), 0.014], [f([0.1, y0, 0]), 0.012]], 24, 12, (t) => 0.005 * (bell(t, 0.05) + bell(t - 1, 0.05))); c.ball(f([0, 0.085, 0]), [0.028, 0.028, 0.018]); } else c.ball(f([0, -0.065, 0]), [0.016, 0.014, 0.016], 8);
  }
  if (what === 'staff' || what === 'crozier' || what === 'cross' || what === 'scythe') {
    const top = { staff: 0.5, crozier: 0.42, cross: 0.55, scythe: 0.56 }[what]; rod(-tall + 0.012, top, 0.0135, what === 'staff' ? (t) => 0.004 * bell(t - 0.84, 0.012) : undefined);
    if (what === 'staff') { c.ball(f([0, top, 0]), [0.024, 0.024, 0.024]); c.ball(f([0, top - 0.1, 0]), [0.021, 0.017, 0.021]); }
    if (what === 'crozier') { const s = -e; c.ball(f([0, top, 0]), [0.027, 0.021, 0.027]); c.limb(Array.from({ length: 30 }, (_, i): [V3, number] => { const t = i / 29, a = Math.PI - t * 8.2, r = 0.07 * (1 - t) ** 0.72 + 0.008, cy = top + 0.1; return t < 0.1 ? [f([0, lerp(top, cy, t / 0.1), 0]), 0.0125] : [f([s * (0.062 + Math.cos(a + 0.82) * r), cy + Math.sin(a + 0.82) * r, 0]), lerp(0.0125, 0.008, t)]; }), 110, 12, (t) => 0.005 * bell(((t * 15) % 1) - 0.5, 0.16) * smooth(0.2, 0.3, t)); }
    if (what === 'cross') { box(c, f, [-0.0175, top - 0.06, -0.0125], [0.0175, top + 0.14, 0.0125]); box(c, f, [-0.1, top + 0.02, -0.012], [0.1, top + 0.055, 0.012]); }
    if (what === 'scythe') c.sheet(40, 12, (u, v) => { const a = v * 2 * Math.PI, q = u * 1.35, r = 0.23, w = 0.022 * (1 - u) ** 0.6 + 0.001; return f([e * Math.sin(q) * r, top - 0.01 - r * (1 - Math.cos(q)) + Math.cos(a) * w, Math.sin(a) * 0.005]); }, (u) => { const q = u * 1.35; return f([e * Math.sin(q) * 0.23, top - 0.01 - 0.23 * (1 - Math.cos(q)), 0]); });
  }
  if (what === 'arrows') for (const s of [-1, 0, 1]) { const x = (y: number) => s * (0.006 + 0.13 * Math.abs(y)) * (y < 0 ? -1 : 1), z = s * 0.006; c.limb([[f([x(-0.2), -0.2, z]), 0.006], [f([x(0.02), 0, z]), 0.006], [f([x(0.3), 0.3, z]), 0.006]], 16, 8); for (const r of [0, 1, 2]) { const a = (r * 2 * Math.PI) / 3, y = 0.2; c.sheet(12, 6, (u, v) => { const q = v * 2 * Math.PI, w = 0.014 * Math.sin(lerp(0.15, 2.95, u)) ** 0.6; return f([x(y + u * 0.1) + Math.cos(a) * (w * (0.5 + 0.5 * Math.cos(q))) + 0.0018 * Math.sin(q) * Math.sin(a), y + u * 0.1, z + Math.sin(a) * (w * (0.5 + 0.5 * Math.cos(q)))]); }, (u) => f([x(y + u * 0.1), y + u * 0.1, z - 0.001])); } pot(c, frame(f([x(-0.2), -0.2, z]), [1, 0, 0], [0, -1, 0], [0, 0, 1]), [[-0.005, 0.014], [0.035, 0.0005]], 10); }
  if (what === 'sceptre') { rod(-0.2, 0.3, 0.0095, (t) => 0.004 * (bell(t - 0.1, 0.02) + bell(t - 0.72, 0.02))); c.ball(f([0, -0.2, 0]), [0.015, 0.015, 0.015], 8); for (const s of [-1, 0, 1]) c.limb([[f([0, 0.3, 0]), 0.009], [f([s * 0.02, 0.335, 0]), 0.012], [f([s * 0.034, 0.36 + (s ? 0 : 0.02), 0]), 0.009], [f([s * 0.046, (s ? 0.35 : 0.41), 0]), 0.003]], 18, 8); c.ball(f([0, 0.31, 0]), [0.018, 0.01, 0.016], 8); }
  if (what === 'palm') { const mid = (t: number): V3 => [e * 0.15 * t * t, lerp(-0.14, 0.4, t), -0.05 * t * t]; c.limb(Array.from({ length: 8 }, (_, i): [V3, number] => [f(mid(i / 7)), lerp(0.009, 0.003, i / 7)]), 30, 8); for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const t = lerp(0.36, 0.99, i / 14), o = mid(t), l = 0.085 * Math.sin(lerp(0.9, 2.5, i / 14)), a = lerp(0.95, 0.35, i / 14) * s, tip: V3 = [Math.sin(a) * l, Math.cos(a) * l, 0.006]; c.limb([[f(o), 0.003, 0.003], [f(add(o, by(tip, 0.5))), 0.0075, 0.004], [f(add(o, tip)), 0.001, 0.001]], 10, 8); } }
  void g;
}
/** What rests on the open hand. The palm is at the origin. */
export function carried(c: Carver, what: Carry, f: Frame, e: number) {
  const { g } = c, gable = (x0: number, x1: number, y: number, w: number, h: number) => { const m = f([(x0 + x1) / 2, y - 0.05, 0]); for (const s of [-1, 1]) c.sheet(8, 12, (u, v) => f([lerp(x0, x1, v), y + h * u + 0.0012 * (Math.round(u * 8) % 2), s * (w * (1 - u) + 0.004)]), () => m); for (const x of [x0, x1]) c.sheet(1, 2, (u, v) => f([x, y + h * u * (1 - Math.abs(2 * v - 1)), (2 * v - 1) * w]), () => m); }, arches = (x0: number, x1: number, n: number, y0: number, y1: number, z: number) => { for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + 0.5) / n), w = ((x1 - x0) / n) * 0.27; for (const s of [-1, 1]) c.limb(([[-1, 0], [-1, 0.62], [-0.6, 0.88], [0, 1], [0.6, 0.88], [1, 0.62], [1, 0]] as [number, number][]).map(([k, t]): [V3, number] => [f([x + k * w, lerp(y0, y1, t), s * z]), 0.0032]), 16, 6); } };
  if (what === 'book') { // Upright on the palm, leaning against the chest, with its clasps to the outside.
    const t = -0.25, q = (p: V3) => f([p[0], p[1] * Math.cos(t) - p[2] * Math.sin(t), p[1] * Math.sin(t) + p[2] * Math.cos(t)]), w = 0.068, h = 0.195, f0 = f; f = (p) => f0([p[0], p[1] + 0.004, p[2] - 0.03]); for (const z of [-0.022, 0.022]) { box(c, q, [-w, 0, z - 0.005], [w, h, z + 0.005]); } box(c, q, [-w * 0.95, 0.006, -0.018], [w * 0.95, h - 0.006, 0.018]);
    for (const [x0, y0, x1, y1] of [[-1, 0, -1, 1], [1, 0, 1, 1], [-1, 0, 1, 0], [-1, 1, 1, 1]]) c.limb([0, 0.5, 1].map((k): [V3, number] => [q([lerp(x0, x1, k) * w * 0.72, 0.03 + lerp(y0, y1, k) * (h - 0.06), 0.0265]), 0.0032]), 4, 6); for (const [x, y] of [[0, 0.5], [-0.72, 0.0], [0.72, 0], [-0.72, 1], [0.72, 1]]) c.ball(q([x * w, 0.03 + y * (h - 0.06), 0.027]), [0.011, 0.011, 0.007], 8);
  }
  if (what === 'church') {
    const q = frame(f([0, 0, 0]), unit([0.94 * e, 0, 0.34]), [0, 1, 0], unit([-0.34 * e, 0, 0.94])), g2 = f; f = q; box(c, f, [-0.1, 0, -0.038], [0.06, 0.07, 0.038]); gable(-0.1, 0.06, 0.07, 0.04, 0.045); arches(-0.095, 0.055, 4, 0.012, 0.058, 0.039); box(c, f, [0.05, 0, -0.032], [0.114, 0.15, 0.032]); arches(0.056, 0.108, 1, 0.09, 0.138, 0.033); box(c, f, [0.046, 0.15, -0.036], [0.118, 0.158, 0.036]); pot(c, frame(f([0.082, 0.158, 0]), [1, 0, 0], [0, 1, 0], [0, 0, 1]), [[0, 0.03], [0.14, 0.001]], 8, 8); box(c, f, [-0.112, -0.012, -0.046], [0.124, 0.002, 0.046]); f = g2;
  }
  if (what === 'tower') { pot(c, f, [[0, 0.055], [0.012, 0.055], [0.014, 0.046], [0.1, 0.044], [0.104, 0.05], [0.112, 0.05], [0.114, 0.04], [0.19, 0.038], [0.2, 0.05], [0.235, 0.05]], 8, 8); c.sheet(1, 8, (u, v) => { const a = (v + 0.0625) * 2 * Math.PI; return f([Math.cos(a) * 0.05 * u, 0.235, Math.sin(a) * 0.05 * u]); }, () => f([0, 0, 0])); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * Math.PI, o: V3 = [Math.cos(a) * 0.044, 0.235, Math.sin(a) * 0.044]; box(c, (p) => f(add(o, p)), [-0.009, 0, -0.009], [0.009, 0.022, 0.009]); } for (const x of [-0.016, 0, 0.016]) c.limb(([[-1, 0], [-1, 0.7], [0, 1], [1, 0.7], [1, 0]] as [number, number][]).map(([k, t]): [V3, number] => [f([x + k * 0.0055, lerp(0.035, 0.085, t), 0.0425]), 0.0026]), 12, 6); } // three windows, for the Trinity
  if (what === 'jar') { pot(c, f, [[0, 0.036], [0.01, 0.038], [0.018, 0.022], [0.03, 0.026], [0.06, 0.046], [0.09, 0.05], [0.115, 0.043], [0.128, 0.034], [0.134, 0.04], [0.142, 0.041], [0.152, 0.03], [0.168, 0.016], [0.176, 0.006], [0.184, 0.01], [0.192, 0.009], [0.198, 0.001]], 28); }
  if (what === 'chalice') { pot(c, f, [[0, 0.046], [0.006, 0.046], [0.014, 0.028], [0.03, 0.012], [0.05, 0.01], [0.058, 0.019], [0.068, 0.019], [0.076, 0.01], [0.088, 0.012], [0.1, 0.03], [0.12, 0.043], [0.15, 0.047], [0.15, 0.044], [0.13, 0.04], [0.125, 0.001]], 28); }
  if (what === 'child') infant(c, frame(f([e * 0.035, 0.065, -0.055]), unit([1, 0, e * 0.42]), [0, 1, 0], unit([-e * 0.42, 0, 1])), -e);
  if (what === 'orb') { c.ball(f([0, 0.04, 0]), [0.046, 0.046, 0.046], 14); c.limb(Array.from({ length: 13 }, (_, i): [V3, number] => { const a = (i / 12) * 2 * Math.PI; return [f([Math.cos(a) * 0.046, 0.04, Math.sin(a) * 0.046]), 0.005]; }), 30, 6, () => 0, [0, 1, 0]); box(c, f, [-0.005, 0.08, -0.005], [0.005, 0.145, 0.005]); box(c, f, [-0.022, 0.112, -0.0045], [0.022, 0.123, 0.0045]); }
  void g;
}

/** Carves somebody, standing at the origin and looking along z. Returns how high they reach. */
export function carveSaint(c: Carver, name: Saint): number {
  const who: Looks = SAINTS[name], { g } = c, seed = g.range(0, 90), e = g.chance(0.3) ? -1 : 1, free_ = g.chance(0.5) ? 1 : -1, free = who.carry === 'child' ? e : free_; // `e` is the side of the hand that carries
  let nod = g.range(0.06, 0.2), yaw = g.range(0.08, 0.34) * (g.chance(0.5) ? 1 : -1), tilt = g.range(-0.1, 0.1); const child = who.carry === 'child'; if (child) { nod += 0.08; yaw = e * (Math.abs(yaw) + 0.12); tilt = -e * 0.07; }
  const rot = (a: number, x: number, y: number): [number, number] => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const head: Frame = (p) => { let [x, y, z] = [p[0] - NECK[0], p[1] - NECK[1], p[2] - NECK[2]]; const turn = smooth(-0.1, 0.02, y); [y, z] = rot(nod, y, z); [z, x] = rot(yaw * turn, z, x); [x, y] = rot(tilt * turn, x, y); return [x + NECK[0], y + NECK[1] + EYES[1], z + NECK[2] + EYES[2]]; };
  const drape: Drape = { N: g.range(6.2, 8.2), dip: g.range(0.1, 0.2), low: g.range(0.14, 0.24), bow: g.range(1.9, 2.5) };
  if (who.dress === 'chasuble') { vested(c, seed, g.range(3.6, 4.6)); for (const s of [-1, 1]) shoe(c, s); } else { robe(c, seed, who.dress === 'wrapped' ? -e : free, who.dress === 'open', who.dress === 'wrapped' ? (y, a) => { const q = (a * e + 2.3) / 3.32; return q > 1 ? 0 : 0.034 * smooth(-0.01, 0.05, y - level(drape, 1, clamp(q))[1]) * smooth(1.1, 1.02, y) * smooth(1, 0.93, q); } : undefined); if (who.dress === 'wrapped') wrapped(c, seed, e, drape); else opened(c, seed); }
  hairy(c, head, who, seed);
  // Arms. What they hold is straight, but the body sways, so everything so far is bent first and the hands are brought to where it went.
  const low = !['keys', 'knife', 'arrows', 'palm', 'sceptre', 'blessing'].includes(who.grip), robed = who.dress === 'chasuble', grip: V3 = who.grip === 'sword' ? [-e * 0.17, 0.97, 0.205] : low ? [-e * 0.245, 1.1, 0.17] : who.grip === 'blessing' ? [-e * 0.15, 1.2, 0.2] : [-e * 0.125, 1.16, 0.215], palm: V3 = name === 'Christopher' ? [e * 0.2, 1.19, 0.16] : [e * 0.13, 1.04, 0.215]; // he has the child nearly on his shoulder
  const fist = unit([e * 0.55, 0, 0.85]), inward: V3 = unit([e * 0.85, 0, -0.55]), wristG: V3 = who.grip === 'blessing' ? grip : add(grip, by(fist, -0.083), by(inward, -0.03)), flat = unit([-e * 0.55, 0.04, 0.8]), wristC = add(palm, by(flat, -0.075), [0, -0.03, 0]);
  const sleeve = (s: number, to: V3, elbow: V3, wide: number) => c.limb([[[s * 0.1, 1.37, -0.012], 0.03], [[s * 0.155, 1.345, -0.01], 0.05], [[s * 0.2, 1.24, 0.0], wide * 1.05], [elbow, wide * 1.05, wide * 1.1], [add(by(elbow, 0.45), by(to, 0.55)), wide * 0.95, wide * 1.15], [to, wide * 0.72, wide * 0.82]], 54, 34, (t, a) => 0.007 * fold(t * 8 + 0.6 * Math.sin(a * 2 + seed)) * smooth(0.02, 0.2, t) + 0.005 * smooth(0.95, 0.97, t));
  c.mark(robed ? 'white' : 'robe'); const wide = robed ? 0.056 : g.range(0.045, 0.055); sleeve(-e, wristG, low ? [-e * 0.245, 1.1, 0.0] : [-e * 0.235, 1.07, 0.04], wide); sleeve(e, wristC, [e * 0.232, 1.08, 0.03], wide);
  const sway = free * g.range(0.012, 0.03), S = (y: number) => sway * (smooth(0.15, 0.95, y) - 1.5 * smooth(0.95, 1.45, y) + 0.6 * smooth(1.45, 1.7, y)), bent = (p: V3): V3 => [p[0] + S(p[1]), p[1], p[2]];
  for (const v of c.b.verts) { const d = (S(v.p[1] + 0.01) - S(v.p[1] - 0.01)) * 50; v.n = unit([v.n[0], v.n[1] - d * v.n[0], v.n[2]]); v.p = bent(v.p); }
  for (const s of c.strokes) s.pts = s.pts.map(bent);
  const gripped = bent(grip), at = frame(gripped, [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  c.mark('skin'); if (who.grip === 'blessing') hand(c, -e, gripped, [e * 0.12, 0.9, 0.42], [e * 0.2, -0.42, 0.9], BLESSING); else { hand(c, -e, bent(wristG), fist, inward, HOLDING); c.mark(who.grip === 'sword' || who.grip === 'knife' ? 'steel' : who.grip === 'palm' ? 'green' : who.grip === 'staff' || who.grip === 'scythe' || who.grip === 'arrows' ? 'wood' : 'gold'); held(c, who.grip, at, -e, gripped[1]); }
  c.mark('skin'); hand(c, e, bent(wristC), flat, [0, 1, 0], CARRY); const rest = bent(palm); c.mark(who.carry === 'book' ? 'book' : who.carry === 'church' || who.carry === 'tower' || who.carry === 'jar' ? 'white' : 'gold'); if (child) c.mark('white'); carried(c, who.carry, frame(add(rest, [0, -0.005, 0]), [1, 0, 0], [0, 1, 0], [0, 0, 1]), e);
  c.mark('wood'); if (who.by === 'saltire') for (const s of [-1, 1]) { const d = unit([s * 0.62, 1.42, 0]), f = frame([0, 0.98, -0.135 - 0.02 * s], unit([d[1], -d[0], 0]), d, [0, 0, 1]); box(c, f, [-0.045, -0.84, -0.02], [0.045, 0.84, 0.02]); }
  if (who.by === 'wheel') {
    const r = 0.2, o: V3 = [e * 0.2, r + 0.015, 0.16], q = frame(o, unit([1, 0, -e * 0.45]), [0, 1, 0], unit([e * 0.45, 0, 1])), lost = g.range(0, 6); c.limb(Array.from({ length: 25 }, (_, i): [V3, number, number] => { const a = lost + (i / 24) * 5.2; return [q([Math.cos(a) * (r - 0.02), Math.sin(a) * (r - 0.02), 0]), 0.018, 0.022]; }), 70, 12); c.ball(q([0, 0, 0]), [0.034, 0.034, 0.03], 10);
    for (let i = 0; i < 8; i++) { const a = lost + (i / 8) * 5.9 + 0.1, l = i === 7 ? 0.5 : 0.95; c.limb([[q([0, 0, 0]), 0.011], [q([Math.cos(a) * r * l * 0.5, Math.sin(a) * r * l * 0.5, 0]), 0.013], [q([Math.cos(a) * r * l, Math.sin(a) * r * l, 0]), 0.01]], 12, 8); if (i < 7) c.limb([[q([Math.cos(a + 0.3) * r * 0.97, Math.sin(a + 0.3) * r * 0.97, 0]), 0.011], [q([Math.cos(a + 0.36) * (r + 0.02), Math.sin(a + 0.36) * (r + 0.02), 0]), 0.008], [q([Math.cos(a + 0.5) * (r + 0.035), Math.sin(a + 0.5) * (r + 0.035), 0]), 0.002]], 10, 8); } // broken, as the story says
  }
  return who.hat === 'mitre' ? 1.97 : who.hat === 'crown' || who.hat === 'brim' ? 1.8 : 1.74;
}
/** Stands somebody on `at`, no more than `high`, looking along -x. */
export function stand(b: Builder, g: Rng, name: Saint, at: V3, high: number, /** Half the width of its niche. */ room: number, m: Material, wear: number) {
  const c = new Carver(m, g, wear), top = carveSaint(c, name), base = 0.035; c.sheet(1, 40, (u, v) => { const a = v * 2 * Math.PI; return [Math.cos(a) * 0.25, -base * (1 - u), Math.sin(a) * 0.19 + 0.03]; }, () => [0, -0.02, 0.03]); c.sheet(6, 40, (u, v) => { const a = v * 2 * Math.PI; return [Math.cos(a) * 0.25 * u, 0, Math.sin(a) * 0.19 * u + 0.03]; }, () => [0, -1, 0]);
  shade(c.b, -0.24); let most = 0; for (const v of c.b.verts) most = Math.max(most, Math.abs(v.p[0])); const k = Math.min(high / (top + base), (room - 0.008) / most);
  // Their left is to the right of whoever looks at them; x becomes -y.
  for (const v of c.b.verts) { const [x, y, z] = v.p, [p, q, r] = v.n; v.p = [at[0] - z * k, at[1] + x * k * -1, at[2] + (y + base) * k]; v.n = [-r, -p, q]; }
  b.append(c.b);
}
