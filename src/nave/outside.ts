/**
 * The cathedral from outside, as far as it can be seen from the cloister's garden: the upper parts of its south side, the tower, the south transept and the
 * chapter house, over the roof of the walks. Nothing below about 5 m is built, nor are the windows of the aisles: the walks hide them, and the chapter house's passage runs through there. Walls are built facing -x, like everything else, with x counted from the middle
 * line of the arm they belong to, so that turning a piece round puts it on the south side.
 */
import type { V3 } from '../capital';
import { type Arch, Builder, crownOf, lerp, M, unit } from '../geometry/mesh';
import { gableOf } from './build';
import { over } from './cloister';
import { frame } from './memorials';
import { buds, drawTracery, traceryOf } from './parts';
import type { Bars, Hall, Plan } from './plan';
import { SLIM, splay, string } from './profiles';
import { drawRose } from './rose';
import { crocket, finial, flat, follow, pinnacle, scaled } from './tabernacle';

/** Lowest that anything is built, and the faces of the walls outside: of an aisle, of the main vessel, of the end of a transept and of the tower, each from its middle line. */
const LOW = 5;
export const faces = (p: Plan) => ({ aisle: p.aisle.glass + 0.52, high: p.clerestory.glass + 0.5, gable: p.cross.gable + 1.1, tower: p.cross.tower.glass + 0.8 });
const DEEP = 0.42, SPLAY = 0.2, WIDEST = SPLAY + 0.12;
interface Hole { y: number; arch: Arch; sill: number; bars: Bars }
/** A wall with windows in it, from z0 to z1, its face at x. The glass is dark from here. */
function front(b: Builder, x: number, y0: number, y1: number, z0: number, z1: number, holes: Hole[], hood = true) {
  // Where windows stand in a row, their frames are narrow enough not to hang over one another.
  const row = [...holes].sort((p, q) => p.y - q.y), gap = row.slice(1).reduce((m, q, i) => Math.min(m, q.y - q.arch.a - row[i].y - row[i].arch.a), Infinity), OUT = Math.max(0.15, Math.min(WIDEST, gap / 2 - 0.01)), SPLAY = OUT - 0.12, close = gap < 1;
  b.wall(x, -1, y0, y1, z0, z1, holes.map((q) => ({ ...q, out: OUT })));
  for (const { y, arch, sill, bars } of holes) {
    b.arch(splay(DEEP, SPLAY), arch, x, 1, y, M.dressed, sill); drawTracery(b, traceryOf(arch, sill + 0.06, bars.kind === 'plate' ? { kind: 'geometric', lights: 2 } : bars), x + DEEP - 0.1, y);
    b.grid(2, 2, M.dressed, (i, j) => ({ p: [i ? x + DEEP : x - 0.04, y + (j ? 1 : -1) * (arch.a + OUT), sill + (i ? 0.2 : -0.06)], n: unit([-0.5, 0, 1]), u: i, v: j, open: 0.9 }));
    b.rect([x + DEEP, y - arch.a - 0.1, sill - 0.1], [0, 2 * arch.a + 0.2, 0], [0, 0, crownOf(arch) - sill + 0.3], [-1, 0, 0], M.leaded);
    if (hood) follow(b, scaled(SLIM, close ? 1.1 : 2.1), over(arch, close ? OUT - 0.045 : OUT + 0.07, y).map(([s, z]): V3 => [x, s, z]));
  }
}
/** What ends the top of a wall: battlements, a plain coping, or a row of brackets under one. */
function crest(b: Builder, p: Plan, x: number, y0: number, y1: number, z: number, high = 0.85) {
  const coping = flat([[0, -0.09], [0.09, -0.05], [0.09, 0.05], [0.05, 0.11], [-0.5, 0.17]]), run = (a: number, c: number, at: number) => b.run(coping, [x, a, at], [x, c, at], [-1, 0, 0], [0, 0, 1]), foot = p.style === 'perp' ? high * 0.5 : high;
  b.rect([x, y0, z], [0, y1 - y0, 0], [0, 0, foot], [-1, 0, 0], M.ashlar); b.rect([x + 0.35, y0, z], [0, y1 - y0, 0], [0, 0, foot], [1, 0, 0], M.ashlar); b.run(scaled(string, 1.7), [x, y0, z], [x, y1, z], [-1, 0, 0], [0, 0, 1]); run(y0, y1, z + foot);
  const n = Math.max(1, Math.round((y1 - y0) / 1.25)), step = (y1 - y0) / n;
  if (p.style === 'perp') for (let i = 0; i < n; i++) { const m = y0 + (i + 0.5) * step, q = step * 0.27; b.block([x, m - q, z + foot], [x + 0.35, m + q, z + high + 0.25], M.ashlar); run(m - q, m + q, z + high + 0.25); }
  if (p.style === 'norman') for (let i = 0; i < 2 * n; i++) { const m = y0 + ((i + 0.5) * step) / 2; b.block([x - 0.16, m - 0.11, z - 0.38], [x + 0.02, m + 0.11, z - 0.08], M.dressed); }
  if (p.style === 'decorated') buds(b, Array.from({ length: 3 * n }, (_, i): V3 => [x - 0.03, y0 + ((i + 0.5) * step) / 3, z - 0.2]), 0.085);
}
/** A pier of stone against a wall whose face is at x, getting thinner by steps, with a pinnacle if the style has them. */
function prop(b: Builder, p: Plan, x: number, y: number, deep: number, wide: number, top: number, steps: number[]) {
  if (p.style === 'norman') { frame(b, flat([[0, LOW], [0, top]]), [x - 0.1, y, 0], 0.3, wide * 0.75, M.ashlar); return; }
  const line: [number, number][] = [[0.28, LOW]]; steps.forEach((z, i) => { const w = 0.28 * (1 - (i + 1) / steps.length); line.push([line[line.length - 1][0], z], [w, z + 0.55]); }); line.push([0, top], [-0.06, top + 0.12]);
  frame(b, flat(line), [x - deep / 2 + 0.2, y, 0], deep / 2 + 0.2, wide / 2, M.ashlar); const half = Math.min(wide, deep) * 0.4;
  if (p.style === 'early') { b.turn(flat([[half * 1.1, 0], [half * 1.1, 0.9], [half * 1.3, 1.0], [0.03, 3.1]]), [x - deep / 2 + 0.1, y, top], M.dressed, 0, 8); finial(b, [x - deep / 2 + 0.1, y, top + 3.05], 0.16); }
  else pinnacle(b, [x - deep / 2 + 0.1, y, top], half, 1.3, 2.7, M.dressed, 5);
}
/** A sheet of lead between two level lines, each at a distance from the middle line and a height. */
const leads = (b: Builder, y0: number, y1: number, [xa, za]: [number, number], [xb, zb]: [number, number]) => { const n = unit([-(zb - za), 0, xb - xa]), long = Math.hypot(xb - xa, zb - za); b.grid(2, 2, M.lead, (i, j) => ({ p: [i ? xb : xa, j ? y1 : y0, i ? zb : za], n, u: j ? y1 : y0, v: i * long, open: 1 })); };
/** How high the roof of the main vessel rises over its walls. */
const pitch = (p: Plan) => (p.style === 'perp' ? 1.7 : p.style === 'norman' ? 5.0 : 5.6);
const upper = (p: Plan): Hole[] => { const { arch, lights, gap, taller, sill, bars } = p.clerestory; return Array.from({ length: lights }, (_, i) => ({ y: (i - (lights - 1) / 2) * gap, arch: { ...arch, spring: arch.spring + (lights === 3 && i === 1 ? taller : 0) }, sill, bars })); };

/** One bay of the south side of the nave. */
export function outBay(p: Plan): Builder {
  const b = new Builder(), h = p.bay / 2, { aisle, high } = faces(p), top = p.aisle.ridge + 0.75, foot = p.strings[1] + 0.15, wall = p.tall + 0.25; b.wear = 0.5;
  front(b, -aisle, -h, h, LOW, top, []); crest(b, p, -aisle, -h, h, top);
  prop(b, p, -aisle, h, 1.5, 0.85, top + 1.0, [6.3, 8.9]);
  leads(b, -h, h, [-aisle + 0.3, top + 0.35], [-high, foot]);
  front(b, -high, -h, h, foot - 0.4, wall, upper(p)); crest(b, p, -high, -h, h, wall); b.run(scaled(string, 1.4), [-high, -h, foot + 0.25], [-high, h, foot + 0.25], [-1, 0, 0], [0, 0, 1]);
  prop(b, p, -high, h, 0.4, 0.62, wall + 0.75, [foot + 3]);
  leads(b, -h, h, [-high + 0.4, wall + 0.35], [0.05, wall + 0.35 + pitch(p)]);
  if (p.style !== 'norman') {
    // A flying buttress: half an arch that leans on the wall, over the roof of the aisle.
    const x0 = -aisle - 0.2, x1 = -high + 0.05, z0 = top + 0.4, z1 = lerp(foot, wall, 0.72), w = 0.2, N = 14, under = (t: number) => lerp(z0 - 0.6, z1 - 0.75, Math.sqrt(Math.max(0, 1 - (1 - t) ** 2))), above = (t: number) => Math.max(under(t) + 0.35, lerp(z0 + 1.0, z1 + 0.35, t)), at = (i: number) => (i / N) ** 1.4;
    for (const s of [-1, 1]) b.grid(N + 1, 3, M.ashlar, (i, j) => { const t = at(i), z = lerp(under(t), above(t), j / 2); return { p: [lerp(x0, x1, t), h + s * w, z], n: [0, s, 0], u: t * 6, v: z, open: 0.95 }; });
    b.grid(N + 1, 2, M.dressed, (i, j) => { const t = at(i), e = 0.01, d = unit([-(under(Math.min(1, t + e)) - under(t)) / e, 0, x1 - x0]); return { p: [lerp(x0, x1, t), h + (j ? w : -w), under(t)], n: [-d[0], 0, -d[2]], u: t * 6, v: j, open: 0.8 }; });
    b.grid(N + 1, 2, M.dressed, (i, j) => { const t = at(i), n = unit([-(z1 + 0.35 - z0 - 1), 0, x1 - x0]); return { p: [lerp(x0, x1, t), h + (j ? w + 0.05 : -w - 0.05), above(t) + 0.05], n, u: t * 6, v: j, open: 1 }; });
  }
  b.wear = 0; return b;
}
/** A bay of the transept's side, `wide` long. Next to the nave only its upper windows are clear of the aisle. */
export function outArm(p: Plan, wide = p.bay, joins = false): Builder {
  const b = new Builder(), h = wide / 2, { high } = faces(p), foot = p.strings[1] + 0.15, wall = p.tall + 0.25; b.wear = 0.5;
  front(b, -high, -h, h, joins ? 9 : LOW, foot, []); front(b, -high, -h, h, foot, wall, upper(p)); crest(b, p, -high, -h, h, wall); b.run(scaled(string, 1.4), [-high, -h, foot], [-high, h, foot], [-1, 0, 0], [0, 0, 1]);
  if (!joins) prop(b, p, -high, h, 1.1, 0.85, wall - 1.6, [7.6, foot + 2.4]); leads(b, -h, h, [-high + 0.4, wall + 0.35], [0.05, wall + 0.35 + pitch(p)]);
  b.wear = 0; return b;
}
/** The end of the south transept, its face at x = 0. */
export function outGable(p: Plan): Builder {
  const b = new Builder(), { high: H } = faces(p), e = gableOf(p, 'south'), wall = p.tall + 0.25, tip = wall + 0.35 + pitch(p) + 0.5, z0 = e.rose ? p.strings[0] : wall; b.wear = 0.5;
  e.rows.forEach(({ z0: from, holes }, i) => front(b, 0, -H, H, i ? from : LOW, e.rows[i + 1]?.z0 ?? z0, holes.map((q) => ({ ...q, bars: e.bars }))));
  if (e.rose) { const { lines, made, z } = e.rose; drawRose(b, lines, made.kind, z, DEEP + 0.08, splay(DEEP + 0.08, SPLAY), WIDEST, H, z0, wall); b.rect([DEEP + 0.1, -lines.r - 0.2, z - lines.r - 0.2], [0, 2 * lines.r + 0.4, 0], [0, 0, 2 * lines.r + 0.4], [-1, 0, 0], M.leaded); }
  b.run(scaled(string, 1.7), [0, -H, wall], [0, H, wall], [-1, 0, 0], [0, 0, 1]);
  // The triangle over it, with a small window to light the roof, and a cross on its point.
  const slope = (y: number) => lerp(wall, tip, 1 - Math.abs(y) / H), eye: Arch = { a: 0.42, r: 0.8, spring: wall + (tip - wall) * 0.3 }, N = 12;
  if (tip - wall > 4) b.rect([-0.004, -0.42, wall + 0.5], [0, 0.84, 0], [0, 0, eye.spring - wall - 0.5], [-1, 0, 0], M.leaded);
  b.grid(2 * N + 1, 2, M.ashlar, (i, j) => { const y = ((i - N) / N) * H; return { p: [0, y, j ? slope(y) : wall], n: [-1, 0, 0], u: y, v: j, open: 1 }; });
  for (const s of [-1, 1]) { b.run(flat([[-0.55, 0.14], [0.12, 0.14], [0.12, -0.08], [0, -0.14]].reverse() as [number, number][]), [0, s * H, wall], [0, 0, tip], [-1, 0, 0], unit([0, s * (tip - wall), H])); if (p.style !== 'norman') for (let i = 1; i < 7; i++) { const t = i / 7; crocket(b, [-0.05, s * H * (1 - t), lerp(wall, tip, t) + 0.12], [0, s * 0.6, 0.8], [0, -s * 0.8, 0.6], 0.26); } }
  b.block([0.02, -0.09, tip], [0.2, 0.09, tip + 1.5], M.dressed); b.block([0.03, -0.5, tip + 0.85], [0.19, 0.5, tip + 1.03], M.dressed);
  for (const s of [-1, 1]) turret(b, p, [0.45, s * (H + 0.05), LOW], 0.98, wall + 1.5);
  b.wear = 0; return b;
}
/** An eight-sided turret with a stair in it, and a spire on top. */
function turret(b: Builder, p: Plan, [x, y, z]: V3, r: number, top: number) {
  const spire = p.style === 'norman' ? 2.2 : p.style === 'perp' ? 2.6 : 4.4, line: [number, number][] = [[r, 0]]; for (const h of [p.strings[0], p.strings[1] + 0.15, p.tall + 0.25]) line.push([r, h - z - 0.1], [r + 0.11, h - z - 0.02], [r + 0.11, h - z + 0.07], [r, h - z + 0.16]);
  line.push([r, top - z], [r * 1.16, top - z + 0.22], [r * 1.16, top - z + 0.5], [r * 0.9, top - z + 0.55], [0.05, top - z + spire]); b.turn(flat(line), [x, y, z], M.dressed, 0, 8); finial(b, [x, y, top + spire], 0.26);
  for (let k = 0; k < 8; k++) { const a = ((k + 0.5) * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a), side = new Builder(), w = r * 0.24; side.wear = 0.5; side.rect([-0.006, -w, top - 1.75], [0, 2 * w, 0], [0, 0, 1.0], [-1, 0, 0], M.leaded); follow(side, scaled(SLIM, 1.4), ([[-w, top - 1.8], ...over({ a: w, r: w * 1.7, spring: top - 0.85 }, 0, 0, 6), [w, top - 1.8]] as [number, number][]).map(([q, z]): V3 => [0, q, z])); b.place(side, (a / Math.PI) * 2 + 2, [x + c * r, y + s * r]); if (p.style === 'decorated' || p.style === 'early') for (let i = 1; i < 6; i++) { const t = i / 6, e = ((k + 0.5) * Math.PI) / 4 + Math.PI / 8, q = (lerp(r * 0.9, 0.05, t) / Math.cos(Math.PI / 8)) * 0.96; crocket(b, [x + Math.cos(e) * q, y + Math.sin(e) * q, lerp(top + 0.55, top + spire, t)], [Math.cos(e), Math.sin(e), 0], [0, 0, 1], 0.17 * (1 - 0.4 * t), M.dressed, 6); } }
}
/** The tower over the crossing: the lantern's windows, a stage for the bells over them, and whatever stands on top. */
export function outTower(p: Plan): Builder {
  const all = new Builder(), b = new Builder(), T = p.cross.tower, { tower: H } = faces(p), z0 = p.tall - 0.4, z1 = T.ridge + 1.3, z2 = z1 + 8.4, q = H - 0.55; b.wear = all.wear = 0.5;
  const lamps = [-1, 1].flatMap((s) => upper(p).map((o) => ({ ...o, y: s * T.apart + o.y * (o.arch.a + Math.abs(o.y) > 1.7 ? 0.62 : 1), sill: o.sill + T.up, arch: { ...o.arch, a: Math.min(o.arch.a, p.clerestory.lights > 1 ? 0.4 : 1.55), r: o.arch.r * Math.min(1, (p.clerestory.lights > 1 ? 0.4 : 1.55) / o.arch.a), spring: o.arch.spring + T.up } }))).map((o) => (o.arch.flat === undefined ? o : { ...o, arch: { ...o.arch, far: o.arch.far! * (o.arch.r / p.clerestory.arch.r) } }));
  front(b, -H, -q, q, z0, z1, lamps);
  const bell: Arch = p.style === 'norman' ? { a: 0.85, r: 0.85, spring: z1 + 5.1 } : { a: 1.15, r: 2.1, spring: z1 + 4.6 }, bells = [-1, 1].map((s) => ({ y: s * 2.1, arch: bell, sill: z1 + 1.3, bars: { kind: p.style === 'norman' ? 'none' : p.style === 'perp' ? 'panel' : 'geometric', lights: 2, ...(p.style === 'perp' && { transoms: [z1 + 3.2] }) } as Bars }));
  front(b, -H, -q, q, z1, z2, bells); for (const o of bells) for (let z = o.sill + 0.2; z < crownOf(o.arch); z += 0.34) b.grid(2, 2, M.oak, (i, j) => ({ p: [-H + DEEP - 0.04 - i * 0.17, o.y + (j ? 1 : -1) * o.arch.a, z - i * 0.2], n: unit([-0.76, 0, 0.65]), u: j, v: i, open: 0.8, layer: 1 })); // boards that let the sound out and keep the rain from coming in
  for (const z of [T.base + 0.4, z1, z1 + 0.9]) b.run(scaled(string, 1.8), [-H, -q, z], [-H, q, z], [-1, 0, 0], [0, 0, 1]); crest(b, p, -H, -q, q, z2, 1.15);
  if (p.style !== 'norman') prop(b, p, -H, 0, 0.45, 0.5, z2 + 0.9, [z1]);
  for (let k = 0; k < 4; k++) { all.place(b, k); const c = (k * Math.PI) / 2 + Math.PI / 4, x = Math.cos(c) * Math.SQRT2 * (H - 0.35), y = Math.sin(c) * Math.SQRT2 * (H - 0.35);
    // The corners are clasped by square piers, each with a pinnacle.
    frame(all, flat([[0.16, z0], [0.16, z1 - 0.3], [0.08, z1 + 0.2], [0.08, z2 - 0.4], [0, z2 + 0.1], [0, z2 + 1.4]]), [x, y, 0], 0.78, 0.78, M.ashlar); const tall = p.style === 'perp' ? 4.6 : p.style === 'norman' ? 1.6 : 5.4;
    if (p.style === 'norman') { all.turn(flat([[0.95, -0.1], [0.95, 0.12], [0.03, tall]]), [x, y, z2 + 1.4], M.dressed, 0, 4); } else { pinnacle(all, [x, y, z2 + 1.3], 0.5, 1.5, tall, M.dressed, 7); for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pinnacle(all, [x + i * 0.62, y + j * 0.62, z2 + 1.3], 0.13, 0.7, 1.1, M.dressed, 3); } }
  if (p.cloister.spire) {
    // Eight sides of stone, with bands of ornament and small windows, and the weathercock's rod.
    const r = H - 1.0, high = 27, z = z2 + 0.4, line: [number, number][] = [[r, 0]]; for (const t of [0.24, 0.48, 0.7]) { const q = r * (1 - t); line.push([q + 0.05, t * high - 0.35], [q + 0.2, t * high - 0.25], [q + 0.16, t * high + 0.3], [q - 0.06, t * high + 0.42]); } line.push([0.07, high]); all.turn(flat(line), [0, 0, z], M.ashlar, 0, 8);
    for (let k = 0; k < 8; k++) { const e = ((k + 0.5) * Math.PI) / 4 + Math.PI / 8, a = ((k + 0.5) * Math.PI) / 4; for (let i = 1; i < 26; i++) { const t = i / 26, q = ((r * (1 - t) + 0.07) / Math.cos(Math.PI / 8)) * 0.985; crocket(all, [Math.cos(e) * q, Math.sin(e) * q, z + t * high], [Math.cos(e), Math.sin(e), 0], [0, 0, 1], 0.34 * (1 - 0.5 * t), M.dressed, 6); }
      if (k % 2) for (const [t, s] of [[0.05, 1], [0.32, 0.62]]) { const q = r * (1 - t) - 0.1, w = 0.5 * s, box = new Builder(); box.wear = 0.5; front(box, -0.75 * s, -w * 1.7, w * 1.7, 0, 3.0 * s, [{ y: 0, arch: { a: w, r: w * 1.8, spring: 1.5 * s }, sill: 0.2, bars: { kind: 'none', lights: 1 } }], false); for (const e of [-1, 1]) box.rect([-0.75 * s, e * w * 1.7, 0], [1.6 * s, 0, 0], [0, 0, 3.0 * s], [0, e, 0], M.ashlar); for (const e of [-1, 1]) box.grid(2, 2, M.dressed, (i, j) => ({ p: [i ? 1.4 * s : -0.8 * s, e * w * 1.85 * (1 - j), 3.0 * s + j * 1.4 * s], n: unit([0, e * 1.4, 1.85 * 0.5]), u: i, v: j, open: 1 })); box.grid(3, 2, M.ashlar, (i, j) => ({ p: [-0.75 * s, (i - 1) * w * 1.75, 3.0 * s + (j && i === 1 ? 1.35 * s : 0)], n: [-1, 0, 0], u: i, v: j, open: 1 })); all.place(box, (a / Math.PI) * 2 + 2, [Math.cos(a) * q, Math.sin(a) * q, z + t * high]); } }
    all.shaft([0, 0, z + high - 0.2], 0.05, z + high + 2.2, M.iron, 8); all.block([-0.02, -0.55, z + high + 1.2], [0.02, 0.55, z + high + 1.3], M.brass); all.turn(flat([[0.001, 0], [0.2, 0.15], [0.24, 0.3], [0.15, 0.46], [0.001, 0.5]]), [0, 0, z + high + 0.3], M.brass, 12);
  } else { const r = H - 0.4, cap = p.style === 'perp' ? 1.3 : 4.2; for (let k = 0; k < 4; k++) { const side = new Builder(); side.grid(3, 2, M.lead, (i, j) => ({ p: [lerp(-r, 0, j), (i - 1) * r * (1 - j), z2 + 0.5 + j * cap], n: unit([-cap, 0, r]), u: (i - 1) * r, v: j * r, open: 1 })); all.place(side, k); } }
  b.wear = 0; return all;
}
/** A chapter house with four walls: the long side that faces the cloister, both ends, and a steep roof. */
function outHall(p: Plan, l: Hall): Builder {
  const all = new Builder(), q = { ...p, style: l.style } as Plan, X = l.half + 1.12, L = l.long / 2 + 1.05, top = l.vault === 'wagon' ? l.spring + 1.2 : l.ridge + 0.5, tip = top + 0.4 + X * (l.style === 'perp' ? 0.75 : 1.35), b = new Builder(); b.wear = all.wear = 0.5;
  const mid = (k: number) => (k + 0.5) * l.bay - l.long / 2; front(b, -X, -L, L, LOW, top, Array.from({ length: l.bays }, (_, k) => ({ y: mid(k), arch: l.window, sill: l.sill, bars: l.bars }))); b.run(scaled(string, 1.5), [-X, -L, l.sill - 0.4], [-X, L, l.sill - 0.4], [-1, 0, 0], [0, 0, 1]); crest(b, q, -X, -L, L, top);
  for (let k = 0; k <= l.bays; k++) prop(b, q, -X - 0.36, k ? (k === l.bays ? L - 0.45 : k * l.bay - l.long / 2) : 0.45 - L, 0.85, 0.85, top + 0.9, [8.3]);
  leads(b, -L + 0.3, L - 0.3, [-X + 0.4, top + 0.35], [0.02, tip]); all.place(b, 1); { const far = new Builder(); leads(far, -L + 0.3, L - 0.3, [-X + 0.4, top + 0.35], [0.02, tip]); all.place(far, 3); }
  // The ends, whose walls go on up in front of the roof.
  for (const k of [0, 2]) {
    const e = new Builder(), N = 10, rise = tip + 0.5 - top, edge = (y: number) => lerp(top, tip + 0.5, 1 - Math.abs(y) / X); e.wear = 0.5; front(e, -L, -X, X, LOW, top, k ? [{ y: 0, arch: l.east, sill: l.low, bars: l.eastBars }].filter(() => crownOf(l.east) < top - 0.3) : []); e.run(scaled(string, 1.5), [-L, -X, top], [-L, X, top], [-1, 0, 0], [0, 0, 1]);
    e.grid(2 * N + 1, 2, M.ashlar, (i, j) => { const y = ((i - N) / N) * X; return { p: [-L, y, j ? edge(y) : top], n: [-1, 0, 0], u: y, v: j, open: 1 }; }); e.grid(2 * N + 1, 2, M.ashlar, (i, j) => { const y = ((i - N) / N) * X; return { p: [-L + 0.4, y, j ? edge(y) : top], n: [1, 0, 0], u: y, v: j, open: 1 }; });
    for (const s of [-1, 1]) { e.run(flat([[0, -0.14], [0.12, -0.08], [0.12, 0.14], [-0.5, 0.14]]), [-L, s * X, top], [-L, 0, tip + 0.5], [-1, 0, 0], unit([0, s * rise, X])); if (l.style !== 'perp') for (let i = 1; i < 6; i++) { const t = i / 6; crocket(e, [-L - 0.03, s * X * (1 - t), lerp(top, tip + 0.5, t) + 0.12], [0, s * 0.6, 0.8], [0, -s * 0.8, 0.6], 0.22); } }
    e.block([-L + 0.05, -0.08, tip + 0.5], [-L + 0.21, 0.08, tip + 1.7], M.dressed); e.block([-L + 0.06, -0.4, tip + 1.15], [-L + 0.2, 0.4, tip + 1.31], M.dressed); all.place(e, k);
  }
  b.wear = 0; return all;
}
/** Those sides of the chapter house that face the cloister, and its roof. */
export function outHouse(p: Plan): Builder {
  if (p.chapter.hall) return outHall(p, p.chapter.hall);
  const c = p.chapter, half = Math.PI / c.sides, quarter = 4 / c.sides, all = new Builder(), b = new Builder(), q = { ...p, style: c.style } as Plan, x = c.wall + 1.12, h = x * Math.tan(half), top = c.ridge + 0.5, R = x / Math.cos(half); b.wear = all.wear = 0.5;
  front(b, -x, -h, h, LOW, top, [{ y: 0, arch: c.window, sill: c.sill, bars: c.bars }]); b.run(scaled(string, 1.5), [-x, -h, c.sill - 0.4], [-x, h, c.sill - 0.4], [-1, 0, 0], [0, 0, 1]); crest(b, q, -x, -h, h, top);
  const tip = top + (c.style === 'perp' || c.style === 'norman' ? 3.4 : 8.5), slope = tip - top - 0.4; b.grid(5, 7, M.lead, (i, j) => { const t = j / 6, w = (x - 0.4) * (1 - t); return { p: [-w, ((i - 2) / 2) * w * Math.tan(half), top + 0.4 + t * slope], n: unit([-slope, 0, x - 0.4]), u: ((i - 2) / 2) * w * Math.tan(half), v: t * slope, open: 1 }; });
  // Only the sides that show from the garden, which lies to the west and south.
  const n = c.sides; for (let k = -1; k < n / 2; k++) all.place(b, k * quarter);
  for (let k = Math.ceil(n / 4 - 0.5); k < n; k++) { const a = (k + 0.5) * 2 * half, one = new Builder(); one.wear = 0.5; prop(one, { ...q, style: c.style } as Plan, 0, 0, 1.25, 0.95, top + 0.9, [8.3]); all.place(one, (a / Math.PI) * 2 + 2, [Math.cos(a) * (R - 0.15), Math.sin(a) * (R - 0.15)]); }
  finial(all, [0, 0, tip], 0.6); b.wear = 0; return all;
}
/** The turrets that end the nave at the west. */
export function outWest(p: Plan): Builder {
  const b = new Builder(), { aisle, high } = faces(p); b.wear = 0.5; turret(b, p, [-high - 0.1, 0, LOW], 1.25, p.tall + 4.2); turret(b, p, [-aisle + 0.4, 0, LOW], 1.1, p.aisle.ridge + 4.2);
  // The gable between them, from behind.
  b.wear = 0; return b;
}
/** The sky, a dome with the garden in the middle of it. */
export function buildSky(): Builder { const b = new Builder(); b.grid(33, 12, M.sky, (i, j) => { const a = (i / 32) * 2 * Math.PI, g = lerp(-0.08, 1, j / 11) * (Math.PI / 2), n: V3 = [Math.cos(g) * Math.cos(a), Math.cos(g) * Math.sin(a), Math.sin(g)]; return { p: [n[0] * 400, n[1] * 400, n[2] * 400], n: [-n[0], -n[1], -n[2]], u: 0, v: 0, open: 1 }; }); return b; }

