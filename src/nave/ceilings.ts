/**
 * Ceilings of oak over an arm whose vault was never built, or never paid for: a barrel of boards between ribs, painted blue with gold stars as at Carlisle, or left bare;
 * and the low kind of the 15th century, beams on curved braces with a square pattern between them. Each is built for one bay, about its middle.
 * The angels who stand at the feet of the beams are things of their own: see `angel.ts`.
 */
import type { V3 } from '../capital';
import { box, circle, cut, join, once, trace, type Profile } from '../geometry/profile';
import { Builder, lerp, M, unit, type Material } from '../geometry/mesh';
import type { Site } from './build';
import type { Plan } from './plan';
import { rib, string } from './profiles';
import { flower, scaled } from './tabernacle';
import { clad } from './throne';
import { bent, carry, type Curve } from './vaults';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Gilded wood. */
const GILT = { m: M.brass, layer: 5 };
/** Half an oval from one wall to the other, by the length of its line: `s` runs from -1 at one wall through 0 at the crown to 1 at the other. */
function ovalOf(a: number, up: number) {
  const N = 400, along = [0]; for (let i = 1; i <= N; i++) { const p = ((i - 1) / N) * (Math.PI / 2), q = (i / N) * (Math.PI / 2); along.push(along[i - 1] + Math.hypot(a * (Math.cos(q) - Math.cos(p)), up * (Math.sin(q) - Math.sin(p)))); }
  const long = along[N], angle = (t: number) => { const l = Math.min(1, Math.max(0, t)) * long; let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (along[m] <= l) lo = m; else hi = m; } return ((lo + (l - along[lo]) / (along[hi] - along[lo])) / N) * (Math.PI / 2); };
  return { long, at: (s: number) => { const g = angle(1 - Math.abs(s)), e = s < 0 ? -1 : 1, c = Math.cos(g), k = Math.sin(g), l = Math.hypot(c / a, k / up); return { x: e * a * c, z: up * k, nx: (e * c) / a / l, nz: k / up / l }; } };
}
/** The runs of a rib's section, by how far they are from its middle: its keel, the hollows beside that, and its edges. */
const parted = (p: Profile): [Profile, Profile, Profile] => { const wide = Math.max(...p.flat().map((q) => Math.abs(q.p[0]))), of = (r: Profile[number]) => r.reduce((s, q) => s + Math.abs(q.p[0]), 0) / r.length / wide; return [p.filter((r) => of(r) < 0.36), p.filter((r) => of(r) >= 0.36 && of(r) < 0.7), p.filter((r) => of(r) >= 0.7)]; };
/** Changes what was built since `from` into something else. */
const turn = (b: Builder, from: number, m: Material, layer: number) => { for (let i = from; i < b.verts.length; i++) { b.mats[i] = m; b.verts[i].layer = layer; } };
/** A painted cornice on a wall at x = 0, from -h to h, its top at z: gold mouldings, and a flower in every hollow between them. */
export function cornice(h: number, z: number, blue: boolean, k = 1): Builder {
  const c = new Builder(), gap = 0.42 * k; let from = 0; const paint = (layer: number) => { turn(c, from, M.limned, layer); from = c.verts.length; };
  c.run(scaled(string, 1.5 * k), [0, -h, z + 0.02], [0, h, z + 0.02], [-1, 0, 0], [0, 0, 1]); paint(7);
  c.rect([-0.045, -h, z - 0.4 * k], [0, 2 * h, 0], [0, 0, 0.36 * k], [-1, 0, 0], M.dressed); c.rect([-0.045, -h, z - 0.4 * k], [0.05, 0, 0], [0, 2 * h, 0], [0, 0, -1], M.dressed); paint(blue ? 4 : 5);
  c.run(scaled(string, 0.8 * k), [0, -h, z - 0.4 * k], [0, h, z - 0.4 * k], [-1, 0, 0], [0, 0, 1]); paint(blue ? 5 : 4);
  const many = Math.round((2 * h) / gap); for (let i = 0; i < many; i++) flower(c, [-0.045, lerp(-h, h, (i + 0.5) / many), z - 0.215 * k], 0.095 * k); paint(7); return c;
}
/** Boards side by side, each running along y, with a dark line between them. `at` gives a point by its share of the way across, and which way is down. */
function boards(b: Builder, n: number, h: number, layer: number, at: (t: number) => { p: V3; n: V3 }) {
  for (const i of range(n)) { const e = 0.03; b.grid(4, 2, M.oak, (k, j) => { const q = at((i + [0, e, 1 - e, 1][k]) / n); return { p: [q.p[0], j ? h : -h, q.p[2] + (k % 3 ? 0 : 0.006)], n: q.n, u: 0, v: 0, open: k % 3 ? 1 : 0.25, layer, wear: 0.5 }; }); }
}

/** Thickness of the painted moulding at the foot of a barrel. */
const FOOT = 1.45;
function barrel(b: Builder, p: Plan, blue: boolean) {
  const { x: a, along: foot, ridge, spring } = p.vault, h = p.bay / 2, { long, at } = ovalOf(a, ridge - foot), up = (s: number): V3 => { const q = at(s); return [q.nx, 0, q.nz]; }, on = (s: number, y: number, out = 0): V3 => { const q = at(s); return [q.x + q.nx * out, y, foot + q.z + q.nz * out]; };
  // Four squares from wall to crown, and as many along the bay as keep them square.
  const n = Math.round(long / 1.5), m = Math.max(2, Math.round(p.bay / (long / n))), S = (i: number) => i / n - 1, Y = (j: number) => lerp(-h, h, j / m), down = (s: number): V3 => { const q = up(s); return [-q[0], 0, -q[2]]; };
  if (blue) for (const e of [-1, 1]) b.grid(33, 2, M.starred, (i, j) => { const s = (e * i) / 32; return { p: on(s, j ? h + 0.005 : -h - 0.005), n: i ? down(s) : [0, 0, -1], u: (s + 1) * n * 3, v: j * m * 3, open: 1, layer: 9 }; });
  else for (const e of [-1, 1]) boards(b, 4 * n, h + 0.005, 1, (t) => ({ p: on(e * t, 0), n: t ? down(e * t) : [0, 0, -1] }));
  const main = rib(0.34, 0.3), less = rib(0.19, 0.17), middle = rib(0.26, 0.24);
  /** Gold along the edge that hangs down, red in the hollows, and the rest the colour of stone. */
  const draw = (q: Profile, make: (q: Profile) => void) => { if (!blue) { make(q); return; } parted(q).forEach((runs, i) => { const from = b.verts.length; make(runs); turn(b, from, M.limned, [7, 4, 7][i]); if (i === 2) turn(b, from, M.white, 0); }); };
  for (const e of [-1, 1]) {
    // The great ribs come down in front of the cornice to the shafts in the wall.
    const leg = foot - spring, all = leg + long, c: Curve = { length: all * 0.8, at: (t) => { const l = t * all; return l < leg ? [e * a, 0, spring + l] : on(e * (1 - (l - leg) / long) || 0, 0); }, up: (t) => { const l = t * all; return l < leg ? [e, 0, 0] : up(e * (1 - (l - leg) / long) || e * 1e-5); } };
    for (const y of [-h, h]) draw(main, (q) => carry(b, { ...c, at: (t) => { const v = c.at(t); return [v[0], y, v[2]]; } }, q));
    const thin: Curve = { length: long * 0.8, at: (t) => on(e * (1 - t) || 0, 0), up: (t) => up(e * (1 - t) || e * 1e-5) };
    for (let j = 1; j < m; j++) draw(less, (q) => carry(b, { ...thin, at: (t) => { const v = thin.at(t); return [v[0], Y(j), v[2]]; } }, q));
  }
  for (let i = 1; i < 2 * n; i++) draw(i === n ? middle : less, (q) => bent(b, [on(S(i), -h), on(S(i), h)], q, up(S(i))));
  // A gilded flower wherever two ribs cross, with leaves round those on the great ones.
  for (let i = 1; i < 2 * n; i++) if (i !== n) for (let j = 1; j <= m; j++) { const s = S(i), big = j === m; for (const k of big ? [0, 1] : [0]) flower(b, on(s, Y(j), (big ? -0.26 : -0.145) - k * 0.05), (big ? 0.26 : 0.19) * (k ? 0.55 : 1), down(s), GILT.m, GILT.layer, 8); }
  for (const e of [false, true]) { const c = new Builder(); c.place(cornice(h, foot, blue, FOOT), 0, [a, 0]); b.append(c, e); }
  if (!blue) { clad(b, { m: M.oak, layer: 0 }, 0.4); b.verts.forEach((v, i) => { if (b.mats[i] === M.oak) v.layer = 1; else if (b.mats[i] === M.limned && v.layer !== 7) { b.mats[i] = M.oak; v.layer = 1; } }); }
  for (const v of b.verts) v.wear ??= 0.3;
}

/** A beam `w` wide and `d` deep that hangs below a line, with rolls along its lower edges. */
const beamOf = (w: number, d: number): Profile => { const r = Math.min(w, d) * 0.15, x = w / 2 - r, half = w / 2; return trace(join(cut(box(-half, -d, half, 0.3), circle(half, -d + r * 2.9, r * 0.95), circle(-half, -d + r * 2.9, r * 0.95), circle(x - r * 1.9, -d, r * 0.8), circle(-x + r * 1.9, -d, r * 0.8)), circle(x, -d + r, r), circle(-x, -d + r, r)), -half - 0.03, -d - 0.03, half + 0.03, 0.03, 0.005, 0.0006); };
const BEAMS = once(() => ({ great: beamOf(0.44, 0.5), less: beamOf(0.32, 0.36), fine: rib(0.14, 0.13), brace: beamOf(0.22, 0.2) }));
/** How far the angels' beams reach below the boards, and how far out from the wall the braces come. */
export const LESS = 0.36; const BRACE = 2.3;
function beams(b: Builder, p: Plan) {
  const { x: a, along: foot, ridge, spring } = p.vault, h = p.bay / 2, { great, less, fine, brace } = BEAMS(), top = (x: number) => lerp(ridge, foot, Math.abs(x) / a), line = (y: number): V3[] => [-a - 0.05, 0, a + 0.05].map((x) => [x, y, top(x)]), slope = unit([ridge - foot, 0, a] as V3), up = (e: number): V3 => [e * slope[0], 0, slope[2]];
  for (const e of [-1, 1]) boards(b, 16, h + 0.005, 1, (t) => ({ p: [e * t * (a + 0.05), 0, top(t * (a + 0.05))], n: [-e * slope[0], 0, -slope[2]] }));
  for (const y of [-h, h]) bent(b, line(y), great); bent(b, line(0), less); bent(b, [[0, -h, ridge], [0, h, ridge]], less);
  for (const e of [-1, 1]) {
    const X = (i: number) => (e * a * i) / 6, hung = (i: number, q: Profile) => bent(b, [[X(i), -h, top(X(i))], [X(i), h, top(X(i))]], q, up(e)); hung(3, less); for (const i of [1, 2, 4, 5]) hung(i, fine);
    for (const s of [-1, 1]) for (const k of [1, 2]) bent(b, [[0, s * h * k / 3, ridge], [e * a, s * h * k / 3, foot]], fine);
    // Flowers: large and square where beams meet, small on the ribs between.
    const gold = (i: number, y: number, drop: number, r: number) => { const w = up(e), q: V3 = [X(i) - w[0] * drop, y, top(X(i)) - w[2] * drop]; flower(b, q, r, [-w[0], 0, -w[2]], GILT.m, GILT.layer, 8); };
    for (const y of [0, h]) gold(3, y, y ? 0.47 : 0.34, y ? 0.27 : 0.22); for (const i of [1, 2, 4, 5]) for (const s of [-1, 1]) for (const k of [1, 2]) gold(i, (s * h * k) / 3, 0.11, 0.115);
    // A curved brace from the shaft in the wall to the under side of the great beam, and boards between them cut into narrow lights.
    const N = 20, z1 = (x: number) => top(x) - 0.46, curve = (t: number): V3 => { const g = (t * Math.PI) / 2, x = a - 0.1 - (BRACE - 0.1) * (1 - Math.cos(g)); return [e * x, 0, lerp(spring, z1(a - BRACE) + 0.02, Math.sin(g))]; }, out = (t: number): V3 => unit([e * Math.cos((t * Math.PI) / 2) * 0.9, 0, Math.sin((t * Math.PI) / 2) * 0.9 + 1e-4]);
    for (const y of [-h, h]) {
      carry(b, { length: 5, at: (t) => { const q = curve(t); return [q[0], y, q[2]]; }, up: out }, brace);
      for (const s of [-1, 1]) b.grid(N + 1, 2, M.dressed, (i, j) => { const q = curve(i / N); return { p: [q[0], y + s * 0.035, j ? z1(q[0]) + 0.03 : q[2] - 0.03], n: [0, s, 0], u: 0, v: 0, open: j ? 0.6 : 0.75 }; });
      for (let k = 0; k < 7; k++) { const x = a - 0.2 - k * 0.26, c = Math.acos(Math.max(-1, 1 - (a - 0.1 - x) / (BRACE - 0.1))), low = lerp(spring, z1(a - BRACE), Math.sin(c)), high = z1(x); if (high - low > 0.12) b.block([e * x - 0.024, y - 0.075, low], [e * x + 0.024, y + 0.075, high + 0.02], M.dressed); }
      b.block([e > 0 ? a - 0.16 : -a - 0.03, y - 0.13, spring], [e > 0 ? a + 0.03 : -a + 0.16, y + 0.13, foot], M.dressed);
    }
    const c = new Builder(); c.run(scaled(string, 2), [0, -h, foot - 0.1], [0, h, foot - 0.1], [-1, 0, 0], [0, 0, 1]); c.run(scaled(string, 1.2), [0, -h, foot - 0.5], [0, h, foot - 0.5], [-1, 0, 0], [0, 0, 1]); c.rect([-0.06, -h, foot - 0.5], [0, 2 * h, 0], [0, 0, 0.4], [-1, 0, 0], M.dressed);
    const many = Math.round(p.bay / 0.55); for (let i = 0; i < many; i++) flower(c, [-0.06, lerp(-h, h, (i + 0.5) / many), foot - 0.31], 0.11, [-1, 0, 0], GILT.m, GILT.layer); const on = new Builder(); on.place(c, 0, [a, 0]); b.append(on, e < 0);
  }
  for (const y of [0, h]) for (const k of [0, 1]) flower(b, [0, y, ridge - (y ? 0.5 : 0.36) - k * 0.06], (y ? 0.34 : 0.26) * (k ? 0.55 : 1), [0, 0, -1], GILT.m, GILT.layer, 8);
  clad(b, { m: M.oak, layer: 0 }, 0.45); b.verts.forEach((v, i) => { if (b.mats[i] === M.oak) v.layer = 1; });
}

/** The ceiling of an arm, and the carvings that hang from it. */
export function wooden(stone: Builder, p: Plan, name: string): Site[] {
  const b = new Builder(), { kind, blue } = p.vault; if (kind === 'beams') beams(b, p); else barrel(b, p, !!blue); stone.append(b); if (kind === 'beams') return [];
  const h = p.bay / 2, n = Math.max(2, Math.round(p.bay / 1.5)), site = (i: number): Site => ({ address: `${name} ${i}`, kind: 'boss', at: [0, lerp(-h, h, i / n), p.vault.ridge - (i === n ? 0.28 : 0.2)], yaw: 0, scale: i === n ? 1.5 : 0.95, marble: false, gilt: true, core: [0, 0, 0], slab: 0 }); return range(n).map((i) => site(i + 1));
}
