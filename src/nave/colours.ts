/**
 * Regimental colours laid up in an aisle of the nave: silk flags on poles, a pair to each pier of the wall, hanging straight down because nothing moves them, and in tatters.
 * What is painted on them is in `regiment.ts`.
 */
import type { V3 } from '../capital';
import { Builder, cross, lerp, M, unit } from '../geometry/mesh';
import { stream } from '../rng';
import { bayAt } from './layout';
import { tube } from './memorials';
import type { Plan } from './plan';
import type { Colour } from './regiment';
import { noise, smooth } from '../people/carver';

const range = (n: number) => Array.from({ length: n }, (_, i) => i), TAU = 2 * Math.PI;
export interface Flag { name: string; at: V3; /** Half turns round to the north wall, and then how far to one side it leans. */ side: 1 | -1; lean: number; colour: Colour; /** How far gone it is, 0 to 1. */ torn: number }
/** How long a pole is, how steep it stands, and where along it the silk begins and ends; and how far the silk hangs. */
export const POLE = { long: 2.5, rise: 0.66, from: 1.3, to: 2.3 }, FLY = 1.12;
/** How high on the wall they are fixed: clear of the head of anybody who walks under. */
export const FOOT = 3.25;
/** Where the colours hang, a pair at a time, along one aisle. `shy` is a bay whose window nothing should cover. */
export function flagsOf(p: Plan, shy?: number): Flag[] {
  const h = p.history.colours; if (!h) return []; const g = stream(p.salt, 'colours'), n = h.made.length, starts = range(2 * p.reach - n - 1).map((i) => i + 1 - p.reach).filter((b) => shy === undefined || b > shy || b + n - 1 < shy - 1), first = starts.length ? g.pick(starts) : -1;
  return h.made.flatMap((made, i) => [0, 1].map((k): Flag => ({ name: `colour ${i}/${k}`, at: [h.side * (p.aisle.outer - 0.29), bayAt(p, first + i) + p.bay / 2, FOOT], side: h.side, lean: (k ? 1 : -1) * 0.44, colour: { kind: 'colour', union: !k, number: h.number, facing: h.facing, made, back: false, seed: g.int(0, 1e6) }, torn: Math.min(1, Math.max(0.12, (1905 - made) / 115)) })));
}
/** One flag, its pole fixed at the origin to a wall behind it that faces -x. */
function flag(b: Builder, salt: string, f: Flag, faces: [number, number]) {
  const g = stream(salt, 'colours', f.name), c = Math.cos(POLE.rise), s = Math.sin(POLE.rise), d: V3 = [-c, 0, s], on = (t: number): V3 => [d[0] * t, 0, d[2] * t], seed = g.range(0, 90), { long, from, to } = POLE;
  tube(b, range(9).map((i) => on((i / 8) * long)), () => 0.0165, M.oak, 10);
  // A socket of iron on the wall, and a spearhead of brass.
  tube(b, [on(-0.03), on(0.16)], () => 0.027, M.iron, 12); tube(b, [on(0.15), on(0.17)], () => 0.032, M.iron, 12); b.block([0.01, -0.03, -0.085], [0.1, 0.03, 0.075], M.iron); tube(b, [on(long - 0.01), on(long + 0.05)], (t) => lerp(0.024, 0.014, t), M.brass, 10);
  for (const e of [-1, 1]) b.grid(11, 7, M.brass, (i, j) => { const t = i / 10, w = 0.034 * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI) ** 0.8 * (1 - 0.3 * t), q = (j / 6) * 2 - 1, o = on(long + 0.05 + t * 0.2); return { p: [o[0] + s * q * w, e * 0.009 * (1 - Math.abs(q)) * (1 - t * 0.6), o[2] + c * q * w], n: unit([s * q * 0.4, e, c * q * 0.4]), u: 0, v: 0, open: 0.95 }; });
  // The silk. It hangs from its own edge on the pole, gathers into folds as it falls, and has come away in strips from the far end.
  const N = 144, K = 34, folds = g.range(2.4, 3.6), slits = range(Math.round(f.torn * 9)).map(() => ({ at: g.range(0.03, 0.97), up: g.range(0.25, 0.75) * f.torn, wide: g.range(0.008, 0.022) })), loss = (t: number) => { let l = f.torn * (0.05 + 0.34 * smooth(0.42, 0.78, noise(t * 6 + seed, 1)) + 0.12 * noise(t * 24, seed) + 0.07 * noise(t * 90, seed + 5)); for (const q of slits) l = Math.max(l, q.up * (1 - Math.abs(t - q.at) / q.wide)); return Math.min(0.85, l); };
  const spot = (t: number, u: number): V3 => { const o = on(lerp(from, to, t)), mid = on((from + to) / 2), fall = u * FLY, k = smooth(0, 0.55, u), a = folds * TAU * (t + 0.05 * Math.sin(u * 3 + seed)) + seed, deep = 0.052 * k * (0.6 + 0.8 * noise(t * 4 + seed, 7)), hang = lerp(1, 0.84, k); return [lerp(mid[0], o[0], hang) + 0.018 * k * Math.sin(2 * a), deep * Math.sin(a) + 0.02 * k * Math.sin(u * 5 + seed), o[2] - 0.012 - fall * (1 - 0.05 * k * Math.sin(a * 0.5) ** 2)]; };
  for (const e of [1, -1]) b.grid(N + 1, K + 1, M.silk, (i, j) => { const t = i / N, u = (j / K) * (1 - loss(t)), p = spot(t, u), q = 0.004, a = spot(t + q, u), c0 = spot(t - q, u), v = spot(t, u + q), w = spot(t, Math.max(0, u - q)), n = unit(cross([a[0] - c0[0], a[1] - c0[1], a[2] - c0[2]], [v[0] - w[0], v[1] - w[1], v[2] - w[2]])), m = -e, high = Math.sin(folds * TAU * (t + 0.05 * Math.sin(u * 3 + seed)) + seed) * e; /* `n` is the same way out all over, towards -y */ return { p: [p[0] + n[0] * m * 0.0012, p[1] + n[1] * m * 0.0012, p[2] + n[2] * m * 0.0012], n: [n[0] * m, n[1] * m, n[2] * m], u, v: 1 - t, open: 0.72 + 0.26 * high * smooth(0, 0.4, u), layer: faces[e > 0 ? 0 : 1], wear: f.torn }; });
  // Its sleeve, and a cord with two tassels tied under the spear.
  const sleeve = b.verts.length; tube(b, [on(from - 0.005), on((from + to) / 2), on(to + 0.005)], () => 0.0205, M.silk, 12); for (let i = sleeve; i < b.verts.length; i++) { const v = b.verts[i], t = Math.min(1, Math.max(0, (Math.hypot(v.p[0], v.p[2]) - from) / (to - from))); v.u = 0.01; v.v = 1 - t; v.layer = faces[0]; v.wear = f.torn; }
  const tie = on(to + 0.07); tube(b, [on(to + 0.055), on(to + 0.085)], () => 0.022, M.brass, 10);
  for (const e of [-1, 1]) { const end: V3 = [tie[0] + 0.03 * e, e * 0.03, tie[2] - g.range(0.5, 0.66)]; tube(b, range(7).map((i): V3 => { const t = i / 6; return [lerp(tie[0], end[0], t), lerp(tie[1] + e * 0.02, end[1], t) + e * 0.02 * Math.sin(t * Math.PI), lerp(tie[2], end[2], t)]; }), () => 0.0036, M.brass, 6); tube(b, range(6).map((i): V3 => [end[0], end[1], end[2] - i * 0.018]), (t) => [0.006, 0.013, 0.0105, 0.014, 0.017, 0.018][Math.round(t * 5)], M.brass, 10); }
}
/** Hangs one where it belongs. */
export function hangFlag(b: Builder, salt: string, f: Flag, faces: [number, number]) {
  const o = new Builder(), from = b.verts.length; flag(o, salt, f, faces); b.place(o, (f.side > 0 ? 0 : 2) + f.lean / (Math.PI / 2), f.at);
  for (let i = from; i < b.verts.length; i++) { const v = b.verts[i], m = b.mats[i]; v.layer ??= m === M.brass ? 5 : m === M.oak ? 2 : 0; v.wear ??= 0.5; }
}
