/**
 * A chantry: a stone room the size of a cupboard bed, built inside the church by someone who wanted Mass sung for them every day for ever. It stands against the east wall
 * of a transept, so that the window there is over its altar. The founder lies in the side towards the crossing, under an arch, where people going by could be reminded.
 * Made with the founder on the -x side, the door at y = 0 and the altar at y = DEEP, then mirrored if the crossing is on the other side.
 */
import type { V3 } from '../capital';
import { BARE, Builder, crownOf, fourCentred, lerp, M, onArch, type Arch } from '../geometry/mesh';
import { stream } from '../rng';
import { candlestick, hanging } from './altar';
import { coat, OUT, overhead, THROUGH, web } from './grand';
import type { Box } from './memorials';
import { drawTracery, foiled, traceryOf, trefoil } from './parts';
import type { Plan } from './plan';
import { leftOf, saint } from './saints';
import { stand } from './statue';
import { SLIM } from './profiles';
import { buttress, canopy, cresting, cusped, flat, flower, follow, hollow, onWall, pedestal, pinnacle, scaled } from './tabernacle';

type P2 = [number, number];
const T = 0.14;
export const CHANTRY = { wide: 1.5, deep: 3.6, top: 3.72, /** How far its buttresses and their foot stand out. */ foot: 0.22, door: 0.5,
  tomb: { from: 0.3, to: 2.25, in: 0.8, high: 1.0 }, table: { half: 0.92, front: 0.82, back: 0.2, high: 1.0 } };
const { wide: W, deep: D, top: TOP, foot: FOOT, door: DOOR, tomb, table } = CHANTRY, SILL = 1.03, HEAD = 3.04, LOW = 3.2, SPRING = 2.5;

/** Lines on the face of a wall, and the same on its other face. */
const both = (b: Builder, f: (b: Builder, k: 1 | -1) => void) => { f(b, 1); const back = new Builder(); f(back, -1); b.place(back, 2, [T, 0]); };
/** A row of sunk panels with foiled heads. */
function panels(b: Builder, y: number, half: number, n: number, z0: number, z1: number) {
  const w = half / n; for (let i = 0; i < n; i++) { const c = y + (2 * i + 1 - n) * w, a = w - 0.012, top = z1 - a * 1.1; follow(b, scaled(SLIM, 0.32), onWall([[c - a, z0], ...trefoil(c, a, top), [c + a, z0], [c - a, z0]], 0.004)); }
}
/** One stretch of wall from y0 to y1 with an arched opening down to `sill`, both faces. */
function stretch(b: Builder, y0: number, y1: number, z0: number, z1: number, y: number, arch: Arch, sill: number) {
  const hole = [{ y, arch, out: OUT, sill }]; b.wall(0, -1, y0, y1, z0, z1, hole, M.dressed); b.wall(T, 1, y0, y1, z0, z1, hole, M.dressed); b.arch(THROUGH(), arch, 0, 1, y, M.dressed, sill);
  if (sill > 0.01) b.rect([0, y - arch.a - OUT, sill], [T, 0, 0], [0, 2 * (arch.a + OUT), 0], [0, 0, 1], M.dressed, 0.85);
}
/** A low, wide arch whose crown is at `crown`. */
const under = (a: number, crown: number): Arch => { const q = fourCentred(a, 0); return fourCentred(a, crown - crownOf(q)); };
/** Small tracery: made as for a great window, and shrunk. */
function lights(b: Builder, y: number, arch: Arch, sill: number, n: number, transom?: number) {
  const k = Math.min(0.36, arch.a / 1.15), own = new Builder(), big: Arch = { a: arch.a / k, r: arch.r / k, spring: arch.spring / k, flat: arch.flat, far: arch.far! / k };
  const lines = traceryOf(big, sill / k, { kind: 'panel', lights: n }); if (transom) lines.bars.push([[-big.a, transom / k], [big.a, transom / k]]); drawTracery(own, lines, 0, 0); for (const v of own.verts) v.p[0] *= 0.6; b.place(own, 0, [T / 2, y, 0], k); // flatter than in a window, where the cusps are deep: seen from the side they would look like ribbons
}
/** A bay of two lights over a panelled foot. */
function glazed(b: Builder, y0: number, y1: number, c = (y0 + y1) / 2, a = (y1 - y0) / 2 - 0.1) {
  const arch = under(a, HEAD); stretch(b, y0, y1, 0, LOW, c, arch, SILL); lights(b, c, arch, SILL, 2, 2.02); both(b, (q, k) => panels(q, k * c, (y1 - y0) / 2 - 0.06, 2, 0.24, SILL - 0.1));
}
/** What runs along the top of a side from y0 to y1: a band of foils and flowers, or a row of canopies, then leaves. */
function crown(b: Builder, y0: number, y1: number, rich: boolean, posts: number[]) {
  const L = y1 - y0; for (const [x, n] of [[0, -1], [T, 1]]) b.wall(x, n, y0, y1, LOW, TOP, [], M.dressed);
  const string = (z: number, out: number) => b.run(flat([[0, -0.055], [out, -0.015], [out, 0.03], [0, 0.06]]), [0, y0 - 0.02, z], [0, y1 + 0.02, z], [-1, 0, 0], [0, 0, 1]); string(LOW, 0.05); string(TOP - 0.03, 0.06);
  if (rich) { const n = Math.round(L / 0.76), pitch = L / n, R = pitch / 2 / 1.1, tab = canopy(R, false), row = new Builder(); for (let i = 0; i < n; i++) row.place(tab, 0, [-0.004, y0 + (i + 0.5) * pitch, LOW + 0.06], R); for (const v of row.verts) v.p[0] = Math.min(v.p[0], T * 0.7); /* or their backs would show inside */ b.append(row); }
  else { const r = 0.155, n = Math.floor(L / (2 * r + 0.07)), pitch = L / n, z = (LOW + TOP) / 2 + 0.01; for (let i = 0; i < n; i++) { const y = y0 + (i + 0.5) * pitch; if (posts.some((q) => Math.abs(q - y) < 0.1)) continue; follow(b, scaled(SLIM, 0.4), onWall(foiled([y, z], r * 1.12, 4, Math.PI / 4), 0.004)); flower(b, [0.0, y, z], 0.06); } }
  cresting(b, 0.02, y0, y1, TOP, 0.14); b.rect([0, y0, TOP], [T, 0, 0], [0, L, 0], [0, 0, 1], M.dressed);
}
/** The foot of a wall from y0 to y1, with a slope on top. Its ends show. */
function base(b: Builder, y0: number, y1: number) { const h = 0.12; b.run(flat([[FOOT, 0], [FOOT, h - 0.03], [FOOT - 0.03, h], [-0.01, h]]), [0, y0, 0], [0, y1, 0], [-1, 0, 0], [0, 0, 1]); for (const [y, n] of [[y0, -1], [y1, 1]]) b.rect([-FOOT, y, 0], [FOOT, 0, 0], [0, 0, h], [0, n, 0], M.dressed); }
const post = (b: Builder, y: number) => buttress(b, y, 0.11, [1.0, 2.3], LOW - 0.04, TOP + 1.0);

/** The side with the founder in it: a wide arch over the tomb, and lights beside the altar. */
function founders(b: Builder, rich: boolean, coats: number[]) {
  const mid = (tomb.from + tomb.to) / 2, a = (tomb.to - tomb.from) / 2 - 0.02, split = tomb.to + 0.1, arch = fourCentred(a, 2.2, a * 0.5, 1.0, a * 2.5), lift = HEAD - 0.02 - crownOf(arch); arch.spring += lift;
  stretch(b, 0, split, 0, LOW, mid, arch, SILL);
  const half = Array.from({ length: 13 }, (_, i) => onArch(arch, i / 12)), line: P2[] = [...half.map(({ y, z }): P2 => [mid - y, arch.spring + z]), ...half.slice(0, -1).reverse().map(({ y, z }): P2 => [mid + y, arch.spring + z])], inner = cusped(line, a * 0.2); for (const x of [0.03, T - 0.03]) follow(b, scaled(SLIM, 0.5), inner.map(([y, z]): V3 => [x, y, z])); web(b, line, inner); for (const k of [9, 19, 41, 51]) flower(b, [0, ...inner[k]], 0.035);
  // Wheels with shields along the foot, as on a chest: this is the outside of the tomb.
  const n = 4, r = 0.2; for (let i = 0; i < n; i++) { const y = mid + (i - (n - 1) / 2) * 0.47, z = 0.56; follow(b, scaled(SLIM, 0.5), onWall([[y - r - 0.02, z - r - 0.08], [y - r - 0.02, z + r + 0.08], [y + r + 0.02, z + r + 0.08], [y + r + 0.02, z - r - 0.08], [y - r - 0.02, z - r - 0.08]], 0.002)); follow(b, scaled(SLIM, 0.45), onWall(foiled([y, z], r * 1.06, 4, Math.PI / 4), 0.004)); coat(b, y, z, 0.075, coats[i % coats.length]); }
  glazed(b, split, D, (split + 0.05 + D) / 2); base(b, -FOOT, D); crown(b, 0, D, rich, [0.06, split]); for (const y of [0.06, split]) post(b, y);
}
/** The other side, all lights. */
function open(b: Builder) { const n = 3, pitch = (D - 0.06) / n; for (let i = 0; i < n; i++) glazed(b, i ? -D + i * pitch : -D, -D + (i + 1) * pitch + (i === n - 1 ? 0.06 : 0), -D + (i + 0.5) * pitch); base(b, -D, FOOT); const posts = [1, 2].map((i) => -D + i * pitch).concat(-0.06); crown(b, -D, 0, false, posts); for (const y of posts) post(b, y); }
/** The front: a doorway with a window over it, and lights either side. */
function front(b: Builder, rich: boolean, coats: number[]) {
  const edge = DOOR + 0.12, lintel = 2.42; for (const s of [-1, 1]) { const [y0, y1] = s > 0 ? [edge, W] : [-W, -edge]; glazed(b, y0, y1, s * (edge + W) / 2, (W - edge) / 2 - 0.12); base(b, s > 0 ? DOOR + 0.03 : -W - 0.001, s > 0 ? W + 0.001 : -DOOR - 0.03); }
  const door = under(DOOR, lintel - 0.16); stretch(b, -edge, edge, 0, lintel, 0, door, 0); const top = under(DOOR - 0.04, HEAD); stretch(b, -edge, edge, lintel, LOW, 0, top, lintel + 0.12); lights(b, 0, top, lintel + 0.12, 3);
  // A square frame round the arch of the door, with a shield in each corner.
  const w = DOOR + 0.045; follow(b, scaled(SLIM, 0.62), onWall([[-w, 0.9], [-w, lintel - 0.03], [w, lintel - 0.03], [w, 0.9]], 0.014)); for (const s of [-1, 1]) coat(b, s * (w - 0.1), lintel - 0.135, 0.046, coats[s > 0 ? 0 : 1]);
  crown(b, -W, W, rich, [-W + 0.06, -edge, edge, W - 0.06]); for (const y of [-W + 0.06, -edge, edge, W - 0.06]) post(b, y);
}

/** The walls and their tops. */
function walls(b: Builder, rich: boolean, coats: number[]) {
  const [l, r, f] = [new Builder(), new Builder(), new Builder()]; founders(l, rich, coats); open(r); front(f, rich, coats); b.place(l, 0, [-W, 0]); b.place(r, 2, [W, 0]); b.place(f, 1, [0, 0]);
  for (const s of [-1, 1]) b.rect([s > 0 ? W - T : -W, D - 0.004, 0.4], [T, 0, 0], [0, 0, TOP - 0.4], [0, 1, 0], M.dressed);
}
/** The vault, and the tomb as it shows from inside. */
function inside(b: Builder, coats: number[]) {
  const v = new Builder(), hy = (D - T) / 2; overhead(v, 1, SPRING, 1.1, true, W - T, hy); b.place(v, 0, [0, T + hy]); b.rect([-W + T / 2, T / 2, TOP - 0.01], [2 * W - T, 0, 0], [0, D - T / 2, 0], [0, 0, 1], M.dressed);
  // A slender shaft in each corner for the fans to stand on.
  for (const s of [-1, 1]) for (const y of [T + 0.015, D - 0.015]) { b.shaft([s * (W - T - 0.015), y, 0], 0.035, SPRING + 0.1, M.dressed, 12); b.turn(flat([[0.035, -0.12], [0.06, -0.07], [0.05, -0.05], [0.085, 0], [0.085, 0.04], [0.001, 0.05]]), [s * (W - T - 0.015), y, SPRING - 0.02], M.dressed, 0, 8); }
  const { from, to, in: wide, high } = tomb, x1 = -W + T + wide, long = to - from, n = 4, r = 0.19, face = new Builder(); b.block([-W + T - 0.01, from, 0], [x1, to, high - 0.1], M.dressed);
  for (let i = 0; i < n; i++) { const y = (i - (n - 1) / 2) * (long / n), z = 0.5; follow(face, scaled(SLIM, 0.45), onWall(foiled([y, z], r * 1.1, 4, Math.PI / 4), 0.004)); follow(face, scaled(SLIM, 0.42), onWall([[y - r - 0.03, z - r - 0.1], [y - r - 0.03, z + r + 0.1], [y + r + 0.03, z + r + 0.1], [y + r + 0.03, z - r - 0.1], [y - r - 0.03, z - r - 0.1]], 0.002)); coat(face, y, z, 0.07, coats[(i + 1) % coats.length]); } b.place(face, 2, [x1, (from + to) / 2]);
  const slab = flat([[-0.01, high - 0.1], [0.03, high - 0.075], [0.03, high - 0.03], [0.012, high - 0.01], [-0.02, high]]); b.run(slab, [x1, from, 0], [x1, to, 0], [1, 0, 0], [0, 0, 1], M.marble); for (const [y, e] of [[from, -1], [to, 1]]) b.run(slab, [-W + T, y, 0], [x1, y, 0], [0, e, 0], [0, 0, 1], M.marble); b.rect([-W + T - 0.05, from - 0.005, high], [wide + 0.05, 0, 0], [0, long + 0.01, 0], [0, 0, 1], M.marble);
}
/** The niches over the altar, under a window whose sill is at `sill`: where the wall with them ends, how many, half the distance between them, the size of their canopies, half their width, and their floor and head. */
const nichesIn = (sill: number) => { const top = Math.min(2.5, sill - 0.17), n = 5, half3 = (W - T - 0.04) / n, R = half3 / 1.1, a = R * 0.9, z0 = table.high + 0.13; return { top, n, half3, R, a, z0, head: top - 1.95 * R - 0.05 }; };
/** The altar, drawn against the wall at x = 0 that faces -x, and then turned to stand under the window. */
function altar(b: Builder, sill: number, layer: number) {
  const { half, front, back, high } = table, { top, n, half3, R, a, z0, head } = nichesIn(sill), x = -back, tab = canopy(R, false);
  // The wall behind, with three niches under canopies.
  const L = W - T - 0.02, strip = (y0: number, y1: number, lo: number, hi: number) => b.rect([x, y0, lo], [0, y1 - y0, 0], [0, 0, hi - lo], [-1, 0, 0], M.dressed, 0.9); strip(-L, L, 0, z0); strip(-L, L, head + 0.3, top); b.rect([x, -L, top], [back, 0, 0], [0, 2 * L, 0], [0, 0, 1], M.dressed); let y0 = -L;
  for (let i = 0; i < n; i++) { const y = (2 * i - (n - 1)) * half3; strip(y0, y - a, z0, head + 0.3); y0 = y + a; const own = new Builder(); hollow(own, y, a, back - 0.02, z0, head + 0.3, 0); b.place(own, 0, [x, 0]); b.place(tab, 0, [x - 0.004, y, head], R); pedestal(b, [x + 0.03, y, z0 + 0.05], a * 0.62); } strip(y0, L, z0, head + 0.3);
  for (let i = 1; i < n; i++) { const y = (2 * i - n) * half3; pinnacle(b, [x - 0.03, y, z0 - 0.05], 0.022, head - z0 - 0.02, 0.01, M.dressed, 0); }
  b.run(flat([[0, -0.05], [0.045, -0.015], [0.045, 0.02], [0, 0.05]]), [x, -L, z0 - 0.03], [x, L, z0 - 0.03], [-1, 0, 0], [0, 0, 1]); b.run(flat([[0, -0.05], [0.05, -0.01], [0.05, 0.03], [-0.02, 0.05]]), [x, -L, top], [x, L, top], [-1, 0, 0], [0, 0, 1]);
  // The table: stone, with a hanging in front, and linen on it.
  b.block([-front + 0.05, -half + 0.04, 0], [x, half - 0.04, high - 0.1], M.dressed); b.block([-front, -half, high - 0.1], [x + 0.01, half, high], M.dressed); hanging(b, -front + 0.018, -half + 0.03, half - 0.03, 0.03, high - 0.1, layer, 0.006, 0.03);
  const linen = (o: V3, u: V3, v: V3, n: V3) => { b.rect(o, u, v, n, M.cloth, 0.95); for (const q of b.verts.slice(-4)) q.layer = 4; }, e = half + 0.008; linen([-front - 0.01, -e, high + 0.004], [front - back, 0, 0], [0, 2 * e, 0], [0, 0, 1]); linen([-front - 0.01, -e, high - 0.06], [0, 2 * e, 0], [0, 0, 0.064], [-1, 0, 0]); for (const s of [-1, 1]) linen([-front - 0.01, s * e, high - 0.5], [front - back, 0, 0], [0, 0, 0.504], [0, s, 0]);
  for (const s of [-1, 1]) candlestick(b, [-front + 0.3, s * (half - 0.16), high], 0.62);
  const c: V3 = [-front + 0.34, 0, high], m = M.brass; b.turn(flat([[0.085, 0], [0.085, 0.015], [0.05, 0.04], [0.016, 0.075], [0.016, 0.1]]), c, m, 0, 8); b.block([c[0] - 0.009, -0.011, high + 0.08], [c[0] + 0.009, 0.011, high + 0.44], m); b.block([c[0] - 0.0085, -0.1, high + 0.315], [c[0] + 0.0085, 0.1, high + 0.337], m);
}

/** The flames on the altar, the boxes that stand for it all when shade is worked out, and what a visitor walks round: in its own place, with the founder on the -x side. */
export const SHAPES: { shade: Box[]; solid: Box[]; flames: V3 } = {
  shade: [{ lo: [-W + T + 0.02, tomb.from + 0.02, 0], hi: [-W + T + tomb.in - 0.02, tomb.to - 0.02, tomb.high - 0.03] }, { lo: [-W + 0.3, 0.3, TOP - 0.1], hi: [W - 0.3, D, TOP - 0.05] }],
  solid: ([[-W, -FOOT, -DOOR - 0.2, T], [DOOR + 0.2, -FOOT, W, T], [-W, T, -W + T + tomb.in, tomb.to], [-W, tomb.to, -W + T, D - table.front], [W - T, T, W, D - table.front], [-W, D - table.front, W, D]] as const).map(([x0, y0, x1, y1]) => ({ lo: [x0, y0, 0], hi: [x1, y1, 4] })), flames: [0, D - table.front + 0.3, table.high + 0.72] };

/** The parts of it, each by itself because there is so much of it. */
export const PARTS = ['walls', 'room', 'altar'] as const;
export function chantry(b: Builder, p: Plan, part: (typeof PARTS)[number], coats: number[]) {
  const { rich, side } = p.history.chantry!, g = stream(p.salt, 'chantry', part), own = new Builder(); own.wear = part === 'altar' ? 0.25 : lerp(0.35, 0.65, g.next());
  if (part === 'walls') walls(own, rich, coats); else if (part === 'room') inside(own, coats); else {
    const q = new Builder(), sill = p.arms.crossing.aisle.sill; q.wear = own.wear; altar(q, sill, g.pick([0, 1, 2, 3]));
    own.place(q, 1, [0, D]);
  }
  // Turned round for the other side of the church, its shields would be too.
  const turned = side < 0 && part !== 'altar'; own.verts.forEach((v, i) => { if (own.mats[i] === M.limned) v.layer = BARE; if (turned && own.mats[i] === M.painted) v.u = 1 - v.u; }); b.append(own, turned);
}

/** One of the figures over the altar, counted from the founder's side: a new one, or what is left of an old one. */
export function over(b: Builder, p: Plan, i: number) {
  const { saints } = p.history.chantry!, { n, half3, a, z0, head } = nichesIn(p.arms.crossing.aisle.sill), g = stream(p.salt, 'chantry', 'figure', i), one = new Builder(), at: V3 = [-table.back + 0.035, (2 * i - (n - 1)) * half3, z0 + 0.055], high = head - z0 + 0.06;
  if (saints.length) stand(one, g, saints[i], at, high, a * 0.92, M.alabaster, 0.1); else { one.wear = 0.6; saint(one, g, at, high, a * 0.92, leftOf(g, 0.4 + 0.6 * p.history.broken), 0.6); } for (const v of one.verts) v.open *= 0.8; b.place(one, 1, [0, D]);
}
