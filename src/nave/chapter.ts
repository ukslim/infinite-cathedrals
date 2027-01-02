/**
 * The chapter house: a room with eight or ten sides beyond the south transept, reached by a passage. Seats run round its walls under a row of small arches, a great
 * window fills every side but the door's, and the vault spreads from the corners, and usually from a pier in the middle. One side is built facing -x and
 * then turned into place, like everything else here; its middle is at (0, 0). Those with four walls are in `hall.ts`, which takes the seats and the passage from here.
 */
import type { V3 } from '../capital';
import { box, circle, cut, join, trace, type Profile } from '../geometry/profile';
import { type Arch, Builder, cross, heightAt, lerp, M, mix, unit } from '../geometry/mesh';
import { archOf, base as baseOf, rib, ring, SLIM, slab, splay, string } from './profiles';
import { pier, type Bay, type Site } from './build';
import { buds, clustered, drawTracery, foiled, nookShaft, plainCapital, round, traceryOf, trefoil } from './parts';
import type { Chapter, Plan } from './plan';
import { normanWall, pillar } from './norman';
import { cresting, dress, flower, follow, onWall, pinnacle, rounded as rounded_, scaled } from './tabernacle';
import { bent, carry, risen, vault, webOf, type Curve } from './vaults';

/** The turn from one side to the next. */
const turnOf = (c: Chapter) => (2 * Math.PI) / c.sides;
/** Height of the bench, how far it stands out, how deep the seats are let into the wall, and the string that runs over them. */
export const SEAT = { high: 0.5, out: 0.42, deep: 0.3, string: 4.12 };
/** Where the arches over the seats spring: low if gables stand on them, and high where there is only a row of flowers to come. */
export const SPRING = { norman: 3.06, early: 2.55, decorated: 2.25, perp: 2.95 };
const DEEP = 0.6, SPLAY = 0.3, CAP = 0.262 * 0.78, TOP = 0.16;
/** The side of a small opening, deep enough to sit under. The hollow on its face must come back to the wall before it ends (0.0965), or there is a crack to look through. */
export const JAMB = trace(join(cut(box(0, 0, 1, 1), circle(0.088, 0, 0.036), circle(0, 0.052, 0.036)), circle(0.036, 0.036, 0.04)), -0.04, -0.04, SEAT.deep + 0.03, 0.0965, 0.004, 0.0004);
export const BENCH = trace(join(box(-1, -0.035, SEAT.out + 0.01, 0.035), circle(SEAT.out + 0.01, 0, 0.035)), 0.001, -0.07, 0.6, 0.06, 0.004);
type Walled = Pick<Chapter, 'style' | 'thick'>;
/** Mouldings of a doorway, right through its wall. */
export const doorway = (c: Walled): Profile => scaled(archOf(c.style, 0.62, 3), c.thick / 0.62);
/** What shuts the doorway in the crossing's store of light, which would otherwise have a second one on the north side: a box round and behind the half of it that is in the gable. `y` is measured from the middle of the crossing. */
export function shutDoorway(p: Plan): Builder {
  const c = p.chapter, b = new Builder(), x0 = p.cross.gable, x1 = p.cross.gable + 2 * c.thick, w = 1.4, h = 4.2, y = c.y - p.cross.y;
  b.rect([x1, y - w, 0], [0, 2 * w, 0], [0, 0, h], [-1, 0, 0], M.ashlar); b.rect([x0, y - w, h], [x1 - x0, 0, 0], [0, 2 * w, 0], [0, 0, -1], M.ashlar); b.rect([x0, y - w, -0.02], [x1 - x0, 0, 0], [0, 2 * w, 0], [0, 0, 1], M.floor);
  for (const s of [-1, 1]) b.rect([x0, y + s * w, 0], [x1 - x0, 0, 0], [0, 0, h], [0, -s, 0], M.ashlar);
  return b;
}
/** Half of them. The wall between the transept and the passage stands between two stores of light, and each lights the half that faces it: `end` is -1 for the transept's, 1 for the passage's. */
export const halfDoorway = (c: Walled, end: 1 | -1): Profile => doorway(c).map((run) => run.flatMap((q, i) => {
  const before = run[i - 1], out: Profile[number] = []; if (before && before.p[0] * q.p[0] < 0) { const t = before.p[0] / (before.p[0] - q.p[0]); out.push({ p: [0, lerp(before.p[1], q.p[1], t)], n: [lerp(before.n[0], q.n[0], t), lerp(before.n[1], q.n[1], t)], open: lerp(before.open, q.open, t), along: lerp(before.along, q.along, t) }); }
  if (q.p[0] * end >= 0) out.push(q); return out;
})).filter((run) => run.length > 1);

const turnBy = (v: V3, a: number): V3 => [Math.cos(a) * v[0] - Math.sin(a) * v[1], Math.sin(a) * v[0] + Math.cos(a) * v[1], v[2]];
/** Towards the corner beside the side that faces +x. */
const cornerWay = (c: Chapter): V3 => [Math.cos(turnOf(c) / 2), Math.sin(turnOf(c) / 2), 0];
/** Which side each pair of sides begins with, counting from the one that faces the middle from +x. The third pair begins with the door's. */
export const firstOf = (c: Chapter, pair: number) => 2 * pair + ((c.sides / 2) % 2);

/** Middles of the seats along a side, and their width. Beside the door only the outermost are left. */
export function seatsOf(c: Chapter, door: boolean): { at: number[]; step: number } {
  const u = c.half - 0.4, step = (2 * u) / c.seats, all = Array.from({ length: c.seats }, (_, i) => (i + 0.5) * step - u);
  return { step, at: door ? all.filter((y) => Math.abs(y) - step / 2 > c.door.a + c.reach) : all };
}
/** The flat of a gable over a seat, standing a little way out from the wall, open below round the arch, and its sloping top. */
export function gable(b: Builder, y: number, w: number, foot: number, tip: number, arch: Arch, out = 0.1) {
  const N = 24, under = (t: number) => Math.max(foot, heightAt(arch, t, 0.045)), over = (t: number) => lerp(foot, tip, 1 - Math.abs(t) / w), at = (i: number) => ((i / N) * 2 - 1) * w;
  b.grid(N + 1, 5, M.dressed, (i, j) => { const t = at(i), z = lerp(under(t), Math.max(under(t), over(t)), j / 4); return { p: [-out, y + t, z], n: [-1, 0, 0], u: t, v: z, open: 0.9 }; });
  for (const s of [-1, 1]) b.grid(2, 2, M.dressed, (i, j) => ({ p: [i ? 0.02 : -out, y + s * w * (1 - j), lerp(foot, tip, j)], n: unit([0, s * (tip - foot), w]), u: i, v: j, open: 0.85 }));
  b.grid(N + 1, 2, M.dressed, (i, j) => { const t = at(i), e = 0.004, lean = (under(Math.min(w, t + e)) - under(Math.max(-w, t - e))) / (2 * e); return { p: [j ? 0.02 : -out, y + t, under(t)], n: unit([0, lean, -1]), u: t, v: j * 0.12, open: 0.6 }; });
}
type Seated = Pick<Chapter, 'sides' | 'style' | 'marble' | 'door' | 'reach' | 'thick'>;
/** The lower part of a wall from -h to h in the plane x = 0, with a seat at each of the places `at`. `on`: the seats run on past both ends, into the next piece. `best` is an opening in the middle for a better seat. */
export function seating(b: Builder, c: Seated, h: number, at: number[], step: number, door: boolean, on = false, best?: Arch) {
  const norman = c.style === 'norman', a = step / 2 - (norman ? 0.055 : 0.075), k = norman ? 1 : c.style === 'early' ? 1.75 : c.style === 'decorated' ? 1.45 : 1.2, S = { ...SEAT, spring: SPRING[c.style] }, arch: Arch = { a, r: a * k, spring: S.spring }, foot = S.high + 0.02;
  // Seven centuries of backs have rubbed it.
  b.wear = 0.3;
  const holes = at.map((y) => ({ y, arch, out: 0.094, sill: foot })), gate = best ? { y: 0, arch: best, out: 0.094, sill: foot } : { y: 0, arch: c.door, out: c.reach, sill: 0 };
  b.wall(0, -1, -h, h, 0, S.string, door || best ? [...holes.filter((q) => q.y < 0), gate, ...holes.filter((q) => q.y > 0)] : holes);
  if (door) b.arch(doorway(c), c.door, c.thick, 1, 0, M.dressed, 0);
  const edges: [number, number][] = door ? [[-h, -(c.door.a + c.reach + 0.12)], [c.door.a + c.reach + 0.12, h]] : [[-h, h]];
  for (const [y0, y1] of edges) {
    b.rect([-S.out, y0, 0], [0, y1 - y0, 0], [0, 0, S.high], [-1, 0, 0], M.ashlar); b.run(BENCH, [0, y0, S.high], [0, y1, S.high], [-1, 0, 0], [0, 0, 1]);
    if (door) { const e = y0 < 0 ? y1 : y0, s = y0 < 0 ? 1 : -1; b.rect([-S.out - 0.02, e, 0], [S.out + 0.05, 0, 0], [0, 0, S.high + 0.034], [0, s, 0], M.dressed); }
    b.rect([-0.02, y0, foot], [S.deep + 0.04, 0, 0], [0, y1 - y0, 0], [0, 0, 1], M.dressed);
  }
  for (const y of at) {
    b.arch(JAMB, arch, 0, 1, y, M.dressed, foot); b.rect([S.deep, y - step / 2, foot - 0.1], [0, step, 0], [0, 0, S.string - foot], [-1, 0, 0], M.ashlar);
    if (c.style === 'perp') drawTracery(b, traceryOf(arch, foot, { kind: 'panel', lights: 2, transoms: [1.95] }), S.deep - 0.06, y);
    else if (!norman) follow(b, scaled(SLIM, 0.85), onWall([[y - a, foot], ...trefoil(y, a, S.spring + 0.02), [y + a, foot]], -0.13));
  }
  // The oldest have nothing but the roll round each of them.
  if (norman) { b.wear = 0; return; }
  // Shafts between the seats, on the bench.
  const posts = [...new Set(at.flatMap((y) => [y - step / 2, y + step / 2]).map((y) => +y.toFixed(4)))].slice(on ? 1 : 0), m = c.marble ? M.marble : M.dressed, r = 0.042;
  for (const y of posts) {
    b.turn(baseOf(r, 0.42), [-0.045, y, foot], m, 20); b.shaft([-0.045, y, foot + 0.08], r, S.spring - 0.15, m, 16); plainCapital(b, c.style, [-0.045, y, S.spring - 0.15], r, 0.16);
    if (c.style === 'decorated') pinnacle(b, [-0.11, y, S.spring + 0.02], 0.05, 0.78, 0.66, M.dressed, 3);
  }
  for (const y of at) {
    // A gable over each seat, with leaves climbing it; before those came in, a plain hood; and after, a row of flowers along the top.
    const w = step / 2 - 0.05;
    if (c.style === 'decorated') { const rake = [0, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25, 0].map((t, i): [number, number] => [y + (i < 4 ? -1 : 1) * w * (1 - t), lerp(S.spring + 0.3, S.string - 0.5, t)]); gable(b, y, w, S.spring + 0.3, S.string - 0.5, arch); follow(b, scaled(SLIM, 1.15), onWall(rake, 0.13)); dress(b, onWall(rake, 0.15), 0.125, 4, 0.15); follow(b, scaled(SLIM, 0.8), onWall(foiled([y, S.spring + 0.86], 0.125, 3), 0.1)); }
    if (c.style === 'early') { const q = round(arch, -0.05, y, 0.115, 0.08), n = (q.length + 1) / 2; follow(b, scaled(SLIM, 1.1), [...q.slice(0, n), ...q.slice(n).reverse()]); } // up one side and down the other, or a stray moulding crosses the arch
  }
  // In a long row they need something broader between them.
  if (c.style === 'early') { const over = (on ? posts : posts.slice(1, -1)).map((y): V3 => [-0.01, y, S.spring + 0.84]); if (c.sides > 4) buds(b, over, 0.09); else for (const at of over) { flower(b, at, 0.13); follow(b, scaled(SLIM, 0.55), onWall(foiled([at[1], at[2]], 0.21, 4, Math.PI / 4))); } }
  if (c.style === 'perp') cresting(b, -0.04, on ? -h : 0.3 - h, on ? h : h - 0.3, S.string + 0.05, 0.13);
  b.run(string, [0, -h, S.string], [0, h, S.string], [-1, 0, 0], [0, 0, 1]);

  b.wear = 0;
}
/** One side, its wall in the plane x = 0. */
function sideOf(c: Chapter, door: boolean, woven = false): Builder {
  const b = new Builder(), h = c.half + 0.015, { at, step } = seatsOf(c, door), S = SEAT, top = c.ridge + c.crown + 0.3; seating(b, c, h, at, step, door);
  if (c.round) { const a = c.half - 0.12, rise = c.ridge - c.spring; normanWall(b, { ridge: c.ridge, deep: DEEP }, h, S.string, { a, r: (a * a + rise * rise) / (2 * a), spring: c.spring }, door ? undefined : c.window, c.sill, woven ? 'woven' : 'zigzag', 0.34); return b; }
  // The window, or over the door the same stonework with a wall behind it.
  const w = c.window, out = SPLAY + 0.12, back = door ? 0.34 : DEEP;
  b.wall(0, -1, -h, h, S.string - 0.05, top, [{ y: 0, arch: w, out, sill: c.sill }]); b.arch(splay(DEEP, SPLAY), w, 0, 1, 0, M.dressed, c.sill);
  drawTracery(b, traceryOf(w, c.sill + 0.08, c.bars), back, 0);
  b.grid(2, 2, M.dressed, (i, j) => ({ p: [i ? DEEP + 0.03 : 0, (j ? 1 : -1) * (w.a + out), c.sill + (i ? 0.22 : -0.02)], n: unit([-0.4, 0, 1]), u: i, v: j, open: 0.9 }));
  if (door) b.rect([back + 0.03, -w.a - out, c.sill - 0.1], [0, 2 * (w.a + out), 0], [0, 0, top - c.sill], [-1, 0, 0], M.ashlar);
  if (c.style === 'decorated') buds(b, round(w, 0.02, 0, 0.2, 0.17), 0.04);
  if (c.style === 'early') for (const s of [-1, 1]) nookShaft(b, 0.02, s * (w.a + 0.2), c.sill + 0.02, w.spring + 0.02, 0.055);
  return b;
}
/** The shafts in the corner beside the side that faces +x. Their capitals are carved, except in the 15th century. */
function cornerOf(c: Chapter, b: Builder, sites: Site[]) {
  const HALF = turnOf(c) / 2, way = cornerWay(c), at = (q: number, a: number): [number, number] => { const v = turnBy([-1, 0, 0], HALF + a); return [way[0] * c.corner + v[0] * q, way[1] * c.corner + v[1] * q]; }, r = 0.075, cap = c.spring - TOP - CAP, m = c.marble ? M.marble : M.dressed;
  [0, 1, -1].forEach((k) => {
    const [x, y] = at(k ? 0.3 : 0.42, k * 0.95);
    b.turn(baseOf(r, 0.62), [x, y, SEAT.high + 0.03], M.dressed, 28); b.shaft([x, y, SEAT.high + 0.15], r, cap - (c.style === 'perp' ? 0 : 0.012), k ? M.dressed : m); for (const z of [SEAT.string, (SEAT.string + c.spring) / 2]) b.turn(ring(r), [x, y, z], M.dressed, 28);
    if (c.style === 'perp' || c.round) plainCapital(b, c.style, [x, y, cap], r, CAP + 0.01); else sites.push({ address: `corner capital ${k}`, kind: 'capital', at: [x, y, cap], yaw: HALF + Math.PI + k * 0.95, scale: 0.78, marble: false, core: [0, 0, 0], slab: 0 });
  });
  const [x, y] = at(0, 0); b.turn(slab(0.68, TOP), [x, y, c.spring - TOP], M.dressed, 72);
}
/** The part of the vault over one side: from the middle to the wall, and out to both corners. */
function vaultOf(c: Chapter, b: Builder, sites: Site[]) {
  const small = c.round ? rib(0.36, 0.28) : rib(0.17, 0.19), R = c.corner, HALF = turnOf(c) / 2, way = cornerWay(c), z = (x: number) => c.ridge + c.crown * (1 - x / c.wall), end = (x: number, y = 0): V3 => [x, y, c.pier ? c.ridge : z(Math.hypot(x, y))];
  const from = (s: V3, e: V3): Curve => { const d = unit([e[0] - s[0], e[1] - s[1], 0]); return risen([s[0] + d[0] * c.root, s[1] + d[1] * c.root, c.spring], e); };
  const boss = (p: V3, name: string, scale: number) => sites.push({ address: `boss ${name}`, kind: 'boss', at: [p[0], p[1], p[2] - 0.13 * scale - 0.02], yaw: 0, scale, marble: false, core: [0, 0, 0], slab: 0 });
  /** Stone between the ribs that spread from one springing to points along the crown. Ribs marked `drawn` are built here, the rest by a neighbour. */
  const spread = (s: V3, ends: V3[], drawn: (i: number) => boolean, crown: (i: number) => boolean) => {
    const curves = ends.map((e) => from(s, e));
    curves.forEach((q, i) => { if (drawn(i)) carry(b, q, small); });
    // Where two webs meet without a rib, their edges part by a hair when they are made plainer for a distance. A narrow strip lies behind the seam.
    if (c.round) curves.forEach((q, i) => { if (i % 2) b.grid(25, 2, M.web, (k, j) => { const t = k / 24, o = q.at(t), u = q.up(t), e = unit(cross(q.up(0), [0, 0, 1])), w = (j * 2 - 1) * 0.05; return { p: [0, 1, 2].map((a) => o[a] + u[a] * 0.014 + e[a] * w) as V3, n: [-u[0], -u[1], -u[2]], u: w, v: t * q.length, open: 0.8 }; }); });
    curves.slice(1).forEach((q, i) => {
      const e = mix(ends[i], ends[i + 1], 0.5), f = webOf(b, curves[i], q, [e[0], e[1], c.spring - 1], 0.5, 6), over = (t0: number, t1: number) => bent(b, Array.from({ length: 7 }, (_, k) => f(lerp(t0, t1, k / 6), k / 6)), small);
      if (crown(i) && !c.round) over(1, 1);
      // The oldest vaults have no ribs along the top to cover the seam, so a strip of stone lies over it.
      if (crown(i) && c.round) { const line = Array.from({ length: 7 }, (_, k) => f(1, k / 6)), a = line[0], z = line[6], l = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1, n = [-(z[1] - a[1]) / l, (z[0] - a[0]) / l]; b.grid(7, 3, M.web, (k, j) => ({ p: [line[k][0] + n[0] * (j - 1) * 0.22, line[k][1] + n[1] * (j - 1) * 0.22, line[k][2] + 0.012], n: [0, 0, -1], u: line[k][0], v: line[k][1], open: 0.8 })); }
      if (c.style === 'perp') { if (i % 2) { over(1, 0.8); over(0.64, 0.8); } else { over(0.8, 1); over(0.8, 0.64); } } // short ribs that draw stars
    });
  };
  const n = c.ribs, middle = [...Array(n + 1).keys()].map((i) => i / n);
  for (const s of [1, -1]) {
    const flip = ([x, y, z]: V3): V3 => [x, s * y, z], C = flip([way[0] * R, way[1] * R, c.spring]), wall = end(c.wall);
    if (c.pier) {
      // The crown over the pier has as many sides, as far from it as from the corners.
      const M0 = flip(end(way[0] * R * 0.5, way[1] * R * 0.5)), V = end(R / 2 / Math.cos(HALF)), arc = [...middle.slice(0, -1).map((t) => mix(M0, V, t)), V], line = middle.slice(1).map((t) => mix(V, wall, t));
      if (n === 1) arc.splice(1, 0, mix(M0, V, 0.5)), line.unshift(mix(V, wall, 0.5));
      // The oldest have few ribs, and broad ones: every second is left out.
      const last = arc.length - 1, bare = (i: number) => c.round && i % 2 === 1; spread([0, 0, c.spring], arc, (i) => !bare(i) && (i ? i < last || s > 0 : s > 0), () => true);
      spread(C, [...arc, ...line], (i) => !bare(i) && (i > 0 || s > 0), (i) => i >= last && s > 0);
      arc.forEach((p, i) => { if (!bare(i) && (i ? i < last || s > 0 : s > 0)) boss(p, `${s > 0 ? 'left' : 'right'} ring ${i}`, i === last ? 1.25 : i ? 0.8 : 1.0); }); if (s > 0 && !c.round) line.slice(0, -1).forEach((p, i) => boss(p, `line ${i}`, 0.85));
    } else {
      const ends = [end(0.02), end(c.wall * 0.27), end(c.wall * 0.5), end(c.wall * 0.73), wall];
      spread(C, ends, (i) => i > 0 || s > 0, () => s > 0);
      if (s > 0) ends.slice(1, -1).forEach((p, i) => boss(p, `line ${i}`, i === 1 ? 1.2 : 0.85));
    }
  }
}
/** Bends the flat sides of the room into one round wall. Nothing moves in the middle, nor where the glass is, or where a doorway meets its passage. */
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const intoRound = (c: Chapter, door: boolean) => ([x, y, z]: V3): V3 => {
  const turn = turnOf(c), a = Math.atan2(y, x), off = a - Math.round(a / turn) * turn, r = Math.hypot(x, y), deep = r * Math.cos(off) - c.wall, far = door ? 0.24 : 0.5;
  const k = 1 - (1 - Math.cos(off)) * smooth(-0.7 * c.wall, -0.15 * c.wall, deep) * (1 - smooth(0.04, far, deep)); return [x * k, y * k, z];
};
function rounded(b: Builder, c: Chapter, door: boolean): Builder {
  const f = intoRound(c, door), e = 1e-4;
  for (const v of b.verts) { const { p, n } = v, o = f(p), px = f([p[0] + e, p[1], 0]), py = f([p[0], p[1] + e, 0]), [a, c_, b_, d] = [(px[0] - o[0]) / e, (px[1] - o[1]) / e, (py[0] - o[0]) / e, (py[1] - o[1]) / e]; v.p = o; v.n = unit([d * n[0] - c_ * n[1], a * n[1] - b_ * n[0], (a * d - b_ * c_) * n[2]]); }
  return b;
}
/** Two neighbouring sides, the first facing the middle from +x. Four of these make a room, or five. */
export function buildPair(p: Plan, door = false): Bay {
  const c = p.chapter, stone = new Builder(), blockers = new Builder(), sites: Site[] = [], sector = new Builder(), own: Site[] = [], glass = DEEP + 0.03, turn = turnOf(c), quarter = 4 / c.sides;
  cornerOf(c, sector, own); vaultOf(c, sector, own);
  // Outside walls, to keep the sun out.
  const h = (c.wall + glass) * Math.tan(turn / 2) + 0.02, top = c.ridge + c.crown + 0.3, wall = (open: boolean) => { const b = new Builder(); b.wall(c.wall + glass, 1, -h, h, open ? -0.2 : 4.4, top, open ? [{ y: 0, arch: c.window, out: 0, sill: c.sill + 0.1 }] : [], M.blocker); return b; };
  for (const k of [0, 1]) {
    const side = sideOf(c, door && !k, !k), flat = new Builder(); /* The vault is fine enough, and its webs would come apart if each were cut up in its own way. */ flat.place(c.round ? side.finer(0.12) : side, 0, [c.wall, 0]); flat.append(sector);
    const whole = c.round ? rounded(flat, c, door && !k) : flat; stone.place(whole, k * quarter);
    blockers.place(wall(!(door && !k)), k * quarter);
    for (const s of own) sites.push({ ...s, address: `side ${k}/${s.address}`, at: turnBy(c.round ? intoRound(c, false)(s.at) : s.at, k * turn), yaw: s.yaw + k * turn });
  }
  return { stone, blockers, sites };
}
/** A low passage from one room to another, along x: walls with small blind arches, a vault of its own, and the backs of the walls it joins. Each end has half a doorway, and the room it leads to has the rest. */
export function passageOf(c: Walled & Pick<Chapter, 'door' | 'reach' | 'narrow' | 'marble' | 'passage'>, floor: typeof M.tile | typeof M.floor, /** Whether there is a doorway in the north side too. */ way: boolean, /** Where its vault springs. */ k = 2.55): Bay {
  const stone = new Builder(), blockers = new Builder(), sites: Site[] = [], [x0, x1] = c.passage, long = x1 - x0, mid = (x0 + x1) / 2, m = c.marble ? M.marble : M.dressed, tile = (at: [number, number]) => ({ p: [at[0], at[1], 0] as V3, n: [0, 0, 1] as V3, u: at[0], v: at[1], open: 1 });
  const w = c.narrow, side = new Builder(), half = long / 2 + 0.01, count = Math.round(long / 1.05), step = long / count, a = step / 2 - 0.1, arch: Arch = { a, r: a * (c.style === 'norman' ? 1 : 1.6), spring: 1.95 }, high = k + 1.95;
  const holes = Array.from({ length: count }, (_, i) => ({ y: (i + 0.5) * step - long / 2, arch, out: 0.09, sill: 0.5 }));
  side.wall(0, -1, -half, half, 0, high, holes); for (const q of holes) { side.arch(JAMB, arch, 0, 1, q.y, M.dressed, 0.5); if (c.style !== 'norman') follow(side, scaled(SLIM, 0.8), onWall([[q.y - a, 0.5], ...trefoil(q.y, a, 1.97), [q.y + a, 0.5]], -0.12)); }
  side.rect([0.2, -half, 0.4], [0, 2 * half, 0], [0, 0, high - 0.5], [-1, 0, 0], M.ashlar); side.rect([-0.01, -half, 0.5], [0.25, 0, 0], [0, 2 * half, 0], [0, 0, 1], M.dressed);
  { const at = new Builder(); at.place(side, 0, [w, 0]); stone.place(at, 1, [mid, 0]); }
  // On the other side, the same, or the way to the cloister.
  if (!way) { const at = new Builder(); at.place(side, 0, [w, 0]); stone.place(at, -1, [mid, 0]); } else { const at = new Builder(); at.wall(w, -1, -half, half, 0, high, [{ y: 0, arch: c.door, out: c.reach, sill: 0 }]); at.arch(halfDoorway(c, -1), c.door, w + c.thick, 1, 0, M.dressed, 0); stone.place(at, -1, [mid, 0]); stone.grid(3, 2, floor, (i, j) => tile([mid + (i - 1) * (c.door.a + 0.05), -w - j * (c.thick + 0.01)])); }
  for (const [x, n] of [[x0, 1], [x1, -1]] as const) stone.wall(x, n, -w - 0.02, w + 0.02, 0, high, [{ y: 0, arch: c.door, out: c.reach, sill: 0 }]);
  stone.arch(halfDoorway(c, 1), c.door, x0 - c.thick, 1, 0, M.dressed, 0);
  const v = new Builder(); vault(v, -long / 2, long / 2, 2 * w, k, k + 1.77, k + 1.69, k + 1.65, rib(0.15, 0.15), rib(0.13, 0.14), { x0: true, x1: true, alone: true }); stone.place(v, 0, [mid, 0]);
  sites.push({ address: 'passage/boss', kind: 'boss', at: [mid, 0, k + 1.63], yaw: 0, scale: 0.85, marble: false, core: [0, 0, 0], slab: 0 });
  for (const s of [-1, 1]) for (const [x, e] of [[x0, 1], [x1, -1]] as const) { const at: V3 = [x + e * 0.09, s * (w - 0.09), 0], r = 0.05; stone.turn(baseOf(r, 0.5), at, M.dressed, 24); stone.shaft([at[0], at[1], 0.1], r, k - 0.17, m, 18); plainCapital(stone, c.style, [at[0], at[1], k - 0.17], r, 0.17); }
  blockers.rect([x0 - 0.1, -w - 0.4, high], [long + 0.2, 0, 0], [0, 2 * w + 0.8, 0], [0, 0, 1], M.blocker); for (const s of [-1, 1]) blockers.rect([x0 - 0.1, s * (w + (s > 0 || !way ? 0.36 : 0.66)), -0.2], [long + 0.2, 0, 0], [0, 0, high + 0.2], [0, s, 0], M.blocker);
  return { stone, blockers, sites };
}
/** What stands in the middle, the floor, and the passage from the transept. */
export function buildCentre(p: Plan): Bay {
  const c = p.chapter, stone = new Builder(), blockers = new Builder(), sites: Site[] = [], [x0] = c.passage, top = c.ridge + c.crown + 0.28, m = c.marble ? M.marble : M.dressed, turn = turnOf(c);
  if (c.pier) {
    if (c.round) {
      // One drum with a spiral round it, and a broad round capital.
      const r = 0.38, cap = c.spring - 0.42; stone.turn(baseOf(r, 1.2), [0, 0, 0], M.dressed, 48); pillar(stone, 0, 0, r, 0.14, cap, M.dressed, 3.5); stone.turn(rounded_([[r - 0.02, -0.06], [r + 0.05, -0.03], [r + 0.05, 0.02], [r + 0.02, 0.05], [r + 0.08, 0.14], [0.66, 0.27], [0.7, 0.28]]), [0, 0, cap], M.dressed, 64); stone.turn(slab(0.76, 0.16), [0, 0, c.spring - 0.16], M.dressed, 72);
    } else if (c.style === 'perp') clustered(stone, c.style, [0, 0, 0], 0.56, c.spring, 0.36, false);
    else pier(stone, blockers, sites, [0, 0, 0], { core: 0.36, ring: 0.49, rim: 0.74, scale: 0.8, capital: c.spring - 0.36, top: c.spring, marble: m, angles: Array.from({ length: c.shafts }, (_, i) => ((i + 0.5) * 2 * Math.PI) / c.shafts), rings: [c.spring * 0.5], address: 'pier' });
  } else sites.push({ address: 'boss middle', kind: 'boss', at: [0, 0, c.ridge + c.crown - 0.24], yaw: 0, scale: 1.8, marble: false, core: [0, 0, 0], slab: 0 });
  const R = (c.wall + 0.1) / Math.cos(turn / 2), tile = (at: [number, number]) => ({ p: [at[0], at[1], 0] as V3, n: [0, 0, 1] as V3, u: at[0], v: at[1], open: 1 });
  for (let k = 0; k < c.sides; k++) stone.grid(5, 5, M.tile, (i, j) => { const a = (k - 0.5) * turn, r = (R * i) / 4, t = j / 4; return tile([r * lerp(Math.cos(a), Math.cos(a + turn), t), r * lerp(Math.sin(a), Math.sin(a + turn), t)]); });
  stone.grid(5, 3, M.tile, (i, j) => tile([lerp(x0 - 2 * c.thick, -c.wall + 0.15, i / 4), (j - 1) * (c.narrow + 0.1)]));
  for (let k = 0; k < c.sides; k++) blockers.grid(2, 2, M.blocker, (i, j) => { const a = (k - 0.5 + j) * turn, r = (i * (c.wall + DEEP + 0.1)) / Math.cos(turn / 2); return { p: [r * Math.cos(a), r * Math.sin(a), top], n: [0, 0, 1], u: 0, v: 0, open: 1 }; });

  const way = passageOf(c, M.tile, true); stone.append(way.stone); blockers.append(way.blockers); sites.push(...way.sites);
  return { stone, blockers, sites };
}
