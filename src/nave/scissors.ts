/**
 * Scissor arches, as at Wells: built under a tower that had begun to sink, to hold its piers apart. In each great arch but the one over the screen stands another,
 * with a third on its head on top of it, and an eye at each side where the two bend away from each other. Each rib runs in one sweep from the floor on one side to the top on the other.
 */
import type { V3 } from '../capital';
import { Builder, lerp, M, unit } from '../geometry/mesh';
import { box, both, circle, cut, join, once, trace, type Profile } from '../geometry/profile';
import type { Plan } from './plan';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Half the gap between the middles of the ribs at the floor; half as wide and as deep as a rib; and half as thick as the wall that fills what is left. */
export const SCISSORS = { a: 3.44, wide: 0.37, deep: 0.64, wall: 0.33 };
/** The height where the arches meet, where the lower one leaves the upright, how round they are, and the eyes: how far off the middle, and how large. */
export function scissorsOf(p: Plan) {
  const { a } = SCISSORS, top = p.cross.top - 0.3, foot = 2.75, mid = (top + foot) / 2, rise = mid - foot, r = (rise * rise + a * a) / (2 * a), off = r - a, room = (e: number) => Math.hypot(e + off, rise) - r;
  let lo = 0.5, hi = a; for (let i = 0; i < 40; i++) { const e = (lo + hi) / 2; if (room(e) < a + 0.28 - e) lo = e; else hi = e; }
  return { top, foot, mid, rise, r, eye: { at: lo, ring: room(lo) - 0.27 } };
}
/** Steps down from a narrow face to a broad edge, on all four sides, with a roll or a hollow in each corner. x goes through the wall. */
const section = (wide: number, deep: number): Profile => {
  const f = both(cut(join(box(-deep, -wide * 0.34, deep, wide * 0.34), box(-deep * 0.74, -wide * 0.7, deep * 0.74, wide * 0.7), box(-deep * 0.45, -wide, deep * 0.45, wide)), ...[-1, 1].flatMap((s) => [circle(deep * 0.79, s * wide * 0.44, wide * 0.15), circle(deep * 0.52, s * wide * 0.8, wide * 0.16), circle(deep * 0.02, s * wide * 1.11, wide * 0.2)])));
  return trace(f, -deep - 0.05, -wide - 0.05, deep + 0.05, wide + 0.05, 0.006, 0.0008);
};
const RIB = once(() => section(SCISSORS.wide, SCISSORS.deep)), RING = once(() => section(0.25, 0.53));

/** Those in the south arch, about the middle of the crossing. */
export function buildScissors(p: Plan): { stone: Builder } {
  const b = new Builder(), x = p.pier.x, { a, wall } = SCISSORS, { top, foot, mid, rise, r, eye } = scissorsOf(p), N = 30, legs = 4;
  type At = { p: [number, number]; t: [number, number] };
  const sweep = (profile: Profile, line: At[]) => { const far = [0]; for (let i = 1; i < line.length; i++) far.push(far[i - 1] + Math.hypot(line[i].p[0] - line[i - 1].p[0], line[i].p[1] - line[i - 1].p[1])); b.sweep(profile, line.length - 1, M.dressed, (i, q) => { const { p: [y, z], t: [ty, tz] } = line[i], [d, out] = q.p; return { p: [x + d, y - tz * out, z + ty * out], n: unit([q.n[0], -tz * q.n[1], ty * q.n[1]]), u: far[i] }; }); };
  // Four arms from the floor and from the top, each line of a rib running on until it meets its twin: on the plane up the middle under the crossing, and on the level one at its sides.
  for (const s of [1, -1]) for (const e of [1, -1]) b.sweep(RIB(), legs + N, M.dressed, (i, q) => {
    const [d, out] = q.p, R = r + out, end = Math.min(Math.acos(Math.min(1, (r - a) / R)), Math.asin(Math.min(1, rise / R))), w = i < legs ? 0 : ((i - legs) / N) * end, leg = i < legs ? lerp(-0.02, foot, i / legs) : foot, y = a - r + Math.cos(w) * R, z = leg + Math.sin(w) * R;
    return { p: [x + d, s * y, e > 0 ? z : 2 * mid - Math.max(z, foot)], n: unit([q.n[0], s * Math.cos(w) * q.n[1], e * Math.sin(w) * q.n[1]]), u: i < legs ? leg - foot : w * r };
  });
  for (const s of [1, -1]) sweep(RING(), range(49).map((i): At => { const w = (i / 48) * 2 * Math.PI; return { p: [s * eye.at + Math.cos(w) * eye.ring, mid + Math.sin(w) * eye.ring], t: [-Math.sin(w), Math.cos(w)] }; }));
  // The wall between: in upright strips, which part at the eye, and behind the legs the whole way up.
  const low = (y: number) => foot + Math.sqrt(Math.max(0, r * r - (y + r - a) ** 2)), gap = (y: number) => Math.sqrt(Math.max(0, eye.ring ** 2 - (y - eye.at) ** 2)), end = p.pier.x - 0.95, ys = [...new Set([...range(25).map((i) => (i / 24) * (eye.at - eye.ring)), ...range(25).map((i) => eye.at - eye.ring * Math.cos((i / 24) * Math.PI)), ...range(5).map((i) => lerp(eye.at + eye.ring, a, (i + 1) / 5))].map((y) => +y.toFixed(5)))].sort((c, d) => c - d);
  for (const s of [1, -1]) for (const e of [1, -1]) {
    for (const up of [1, -1]) b.grid(ys.length, 5, M.ashlar, (i, j) => { const y = ys[i], from = gap(y), to = mid - low(y), d = lerp(from, Math.max(from, to), j / 4); return { p: [x + e * wall, s * y, mid + up * d], n: [e, 0, 0], u: s * y, v: mid + up * d, open: 0.9 }; });
    b.rect([x + e * wall, s > 0 ? a : -end, 0], [0, end - a, 0], [0, 0, top], [e, 0, 0], M.ashlar, 0.85);
  }
  // The front face of a rib has no line down its middle, so the four leave a diamond open where they meet: one stone fills it, a hair further in.
  { const e = SCISSORS.wide * 0.36, up = rise - Math.sqrt((r - e) ** 2 - (r - a) ** 2), to = Math.sqrt((r + e) ** 2 - rise * rise) - (r - a), k = [[0, -up], [to, 0], [-to, 0], [0, up]]; for (const q of [1, -1]) b.grid(2, 2, M.dressed, (i, j) => { const [y, z] = k[i * 2 + j]; return { p: [x + q * (SCISSORS.deep - 0.001), y, mid + z], n: [q, 0, 0], u: y + 0.4, v: z, open: 1 }; }); }
  // A plinth, sloping off at the top.
  for (const s of [1, -1]) { const w = SCISSORS.wide + 0.07, d = SCISSORS.deep + 0.07, h = 0.42, up = 0.09, side = (o: V3, u: V3, n: V3) => { b.rect(o, u, [0, 0, h], n, M.dressed); b.grid(2, 2, M.dressed, (i, j) => { const t = lerp(j ? 0.07 : 0, j ? 0.93 : 1, i), k = j * up; return { p: [o[0] + u[0] * t - n[0] * k, o[1] + u[1] * t - n[1] * k, h + k], n: unit([n[0], n[1], 1]), u: i, v: k, open: 1 }; }); }; for (const e of [1, -1]) { side([x + e * d, s * a - w, 0], [0, 2 * w, 0], [e, 0, 0]); side([x - d, s * a + e * w, 0], [2 * d, 0, 0], [0, e, 0]); } }
  // Where the upper one ends against the pier: a weathered top, dying into the great arch over it.
  for (const s of [1, -1]) {
    const w = SCISSORS.wide + 0.04, d = SCISSORS.deep + 0.04, y0 = a - w, y1 = a + w + 0.2, z = top - 0.02, h = 0.15, up = 0.75, c = (q: number, y: number, zz: number): V3 => [x + q, s * y, zz];
    const face = (pts: [V3, V3, V3, V3], n: V3) => b.grid(2, 2, M.dressed, (i, j) => ({ p: pts[i * 2 + j], n: unit(n), u: i * 0.5, v: j * 0.3, open: 1 }));
    face([c(-d, y0, z), c(-d, y0, z + h), c(d, y0, z), c(d, y0, z + h)], [0, -s, 0]); for (const e of [1, -1]) face([c(e * d, y0, z), c(e * d, y0, z + h), c(e * d, y1, z), c(e * d, y1, z + h)], [e, 0, 0]); face([c(-d, y0, z), c(d, y0, z), c(-d, y1, z), c(d, y1, z)], [0, 0, -1]);
    face([c(-d, y0, z + h), c(-0.1, y1, z + h + up), c(d, y0, z + h), c(0.1, y1, z + h + up)], [0, -s * up, y1 - y0]); for (const e of [1, -1]) face([c(e * d, y0, z + h), c(e * d, y0, z + h), c(e * 0.1, y1, z + h + up), c(e * d, y1, z + h)], [e * up, 0, d]);
  }
  return { stone: b };
}
