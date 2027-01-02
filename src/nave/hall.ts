/**
 * A chapter house with four walls, which is what most of them were: a long room with seats down both sides, its door in one end, and in the middle of the
 * other, under the great window, a better seat for whoever was in charge. Some have a vault, and some a wagon roof of oak ribs set out in stars, as at Canterbury.
 * It is built about its own axis, x across and y away from the door, and then turned so that it runs on from the transept.
 */
import type { V3 } from '../capital';
import { type Arch, Builder, crownOf, lerp, M, onArch, unit } from '../geometry/mesh';
import { stream } from '../rng';
import type { Bay, Site } from './build';
import { BENCH, gable, JAMB, passageOf, SEAT, seating, SPRING } from './chapter';
import { normanWall } from './norman';
import { both, ground, shafts, shut, upper, vaultBay } from './lady';
import { buds, chevron, nookShaft, plainCapital } from './parts';
import type { Chapter, Hall, Plan } from './plan';
import { base as baseOf, rib, SLIM, slab, string } from './profiles';
import { dress, finial, flat, flower, follow, onWall, pinnacle, scaled } from './tabernacle';
import { clad } from './throne';
import { arcOf, bent, carry, type Curve } from './vaults';

/** How far the step before the seats comes out from the wall, and the platform at the far end; and how high they are. */
export const STEP = { out: 0.76, far: 1.3, high: 0.15 };
/** Half the width of the seat in the middle of the far end. */
const BEST = 0.58;
/** Room left for the shafts that carry a vault. */
const SPARE = 0.27;
const hallOf = (p: Plan): [Chapter, Hall] => [p.chapter, p.chapter.hall!];
/** Seats side by side from y0 to y1. */
const row = (y0: number, y1: number): { at: number[]; step: number } => { const n = Math.max(1, Math.round((y1 - y0) / 0.93)), step = (y1 - y0) / n; return { step, at: Array.from({ length: n }, (_, i) => y0 + (i + 0.5) * step) }; };
/** A level step along the foot of a wall. */
const step = (b: Builder, out: number, y0: number, y1: number) => b.run(flat([[out, 0], [out, STEP.high - 0.015], [out - 0.015, STEP.high], [0.38, STEP.high]]), [0, y0, 0], [0, y1, 0], [-1, 0, 0], [0, 0, 1]);

/** The curve of a wagon roof, over its whole width: `s` runs from -1 at one wall to 1 at the other. */
const wagonOf = (l: Hall): Arch => { const up = l.ridge - l.spring; return { a: l.half, r: (l.half * l.half + up * up) / (2 * l.half), spring: l.spring }; };
/** One bay of a wagon roof: boards, and under them ribs along and across it, with more between them that make a star round every crossing. */
function wagon(stone: Builder, p: Plan, l: Hall) {
  const b = new Builder(), arch = wagonOf(l), h = l.bay / 2, blue = stream(p.salt, 'chapter', 'roof').chance(0.35), side = (s: number) => onArch(arch, 1 - Math.abs(s)), long = 2 * side(0).along, high = (s: number, out = 0): V3 => { const q = side(s), e = Math.sign(s); return [e * (q.y + q.ny * out), 0, l.spring + q.z + q.nz * out]; };
  /** Straight up through the boards, and a point under them. */
  const up = (s: number): V3 => { const q = side(s); return s ? [Math.sign(s) * q.ny, 0, q.nz] : [0, 0, 1]; }, at = (s: number, y: number, out = 0): V3 => { const q = s ? high(s, out) : [0, 0, l.ridge + out] as V3; return [q[0], y, q[2]]; };
  const N = 48; for (const e of [-1, 1]) b.grid(N / 2 + 1, 2, blue ? M.starred : M.oak, (i, j) => { const s = (e * i) / (N / 2), q = up(s); return { p: at(s, j ? h + 0.005 : -h - 0.005), n: i ? [-q[0], 0, -q[2]] : unit([-e * up(1e-4)[0], 0, -up(1e-4)[2]]), u: 1.2 + ((s + 1) * long) / 2, v: j * l.bay, open: 1, layer: 5 }; });
  const main = rib(0.13, 0.14), less = rib(0.085, 0.1), fine = rib(0.05, 0.06), n = 2 * Math.round(long / 2.5), m = Math.max(2, Math.round(l.bay / (long / n))), S = (i: number) => (2 * i) / n - 1, Y = (j: number) => lerp(-h, h, j / m);
  for (let i = 1; i < n; i++) bent(b, [at(S(i), -h), at(S(i), h)], i % 2 ? less : main, up(S(i)));
  for (let j = 0; j < m; j++) for (const e of [-1, 1]) { const c: Curve = { length: long / 2, at: (t) => at(e * (1 - t) || 0, Y(j)), up: (t) => up(e * (1 - t) || e * 1e-4) }; carry(b, c, j % 2 ? less : main); }
  const line = (i0: number, j0: number, i1: number, j1: number, q: typeof fine) => { const K = i0 === i1 ? 1 : 3, mid = (S(i0) + S(i1)) / 2; bent(b, Array.from({ length: K + 1 }, (_, k) => at(S(lerp(i0, i1, k / K)), Y(lerp(j0, j1, k / K)))), q, up(mid)); };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    line(i, j, i + 1, j + 1, less); line(i + 1, j, i, j + 1, less);
    // Eight short ribs that close the points of the stars.
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const c = (v: number, t: number) => v + lerp(0.5, t, 0.5); line(i + x, j + 0.5, c(i, x), c(j, y), fine); line(i + 0.5, j + y, c(i, x), c(j, y), fine); }
  }
  clad(b, { m: M.oak, layer: 4 }, 0.15); b.verts.forEach((v, i) => { if (b.mats[i] === M.oak) v.layer = 5; });
  // Gilded flowers where the ribs cross: large at the middle of each star, small in between.
  const gilt = (s: number, y: number, r: number) => { const q = up(s); flower(b, at(s, y, -0.1), r, [-q[0], 0, -q[2]], M.limned, 7); };
  for (let i = 1; i < n; i++) for (let j = 0; j < m; j++) gilt(S(i), Y(j), i % 2 || j % 2 ? 0.1 : 0.17); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) gilt(S(i + 0.5), Y(j + 0.5), 0.075);
  // At its foot a painted cornice, with a flower in every hollow.
  for (const e of [-1, 1]) {
    const c = new Builder(), z = l.spring, paint = (layer: number, from: number) => { for (let i = from; i < c.verts.length; i++) { c.mats[i] = M.limned; c.verts[i].layer = layer; } }; let from = 0;
    c.run(scaled(string, 1.5), [0, -h, z + 0.02], [0, h, z + 0.02], [-1, 0, 0], [0, 0, 1]); paint(7, from); from = c.verts.length;
    c.rect([-0.045, -h, z - 0.4], [0, 2 * h, 0], [0, 0, 0.36], [-1, 0, 0], M.dressed); c.rect([-0.045, -h, z - 0.4], [0.05, 0, 0], [0, 2 * h, 0], [0, 0, -1], M.dressed); paint(blue ? 4 : 5, from); from = c.verts.length;
    c.run(scaled(string, 0.8), [0, -h, z - 0.4], [0, h, z - 0.4], [-1, 0, 0], [0, 0, 1]); paint(blue ? 5 : 4, from); from = c.verts.length;
    const many = Math.round(l.bay / 0.42); for (let i = 0; i < many; i++) flower(c, [-0.045, lerp(-h, h, (i + 0.5) / many), z - 0.215], 0.095); paint(7, from);
    const turned = new Builder(); turned.place(c, 0, [l.half, 0]); b.append(turned, e < 0);
  }
  stone.append(b);
}
/** Slender shafts beside the windows, before tracery made them look old-fashioned. */
const beside = (b: Builder, l: Hall, w: Arch, sill: number) => { if (l.style === 'early') for (const s of [-1, 1]) nookShaft(b, 0.02, s * (w.a + 0.2), sill + 0.02, w.spring + 0.02, 0.055); };

/** What covers the walls of a Norman one: each has both, one on its sides and the other at its ends. */
const patternOf = (p: Plan) => (stream(p.salt, 'chapter', 'pattern').chance(0.65) ? 'woven' : 'zigzag');
/** One bay, about its middle. */
export function buildHallBay(p: Plan): Bay {
  const [c, l] = hallOf(p), h = l.bay / 2, stone = new Builder(), blockers = new Builder(), side = new Builder(), own: Site[] = [], sites: Site[] = [], oak = l.vault === 'wagon', { at, step: wide } = oak ? row(-h, h) : row(-h + SPARE, h - SPARE);
  seating(side, { ...c, marble: l.marble }, h + 0.005, at, wide, false, oak); step(side, STEP.out, -h - 0.005, h + 0.005);
  if (l.style === 'norman') normanWall(side, l, h + 0.005, SEAT.string, { a: h, r: (h * h + (l.along - l.spring) ** 2) / (2 * h), spring: l.spring }, l.window, l.sill, patternOf(p), 0.42); else upper(side, l, h + 0.005, l.window, l.sill, l.bars, false, SEAT.string, oak ? l.spring + 0.1 : undefined); beside(side, l, l.window, l.sill); if (!oak) shafts(side, l, own, 0, h, 'shaft', SEAT.string);
  { const moved = new Builder(); moved.place(side, 0, [l.half, 0]); stone.append(moved); stone.append(moved, true); } sites.push(...both(own.map((s) => ({ ...s, at: [s.at[0] + l.half, s.at[1], s.at[2]] as V3 }))));
  if (oak) wagon(stone, p, l); else sites.push(...vaultBay(stone, l)); ground(stone, l, -h, h); shut(blockers, l);
  return { stone, blockers, sites };
}
/** What both ends have above their seats. The wall faces -x at x = 0, with its middle at y = 0. */
function head(b: Builder, p: Plan, l: Hall, own: Site[], blind: boolean) {
  const w = l.half, oak = l.vault === 'wagon'; if (l.style === 'norman') normanWall(b, l, w + 0.01, SEAT.string, { a: w, r: (w * w + (l.across - l.spring) ** 2) / (2 * w), spring: l.spring }, blind ? undefined : l.east, l.low, patternOf(p) === 'woven' ? 'zigzag' : 'woven', 0.45); else upper(b, l, w + 0.01, l.east, l.low, l.eastBars, blind, SEAT.string); beside(b, l, l.east, l.low);
  for (const s of [-1, 1]) { if (!oak) shafts(b, l, own, -0.02, s * (w - 0.14), s > 0 ? 'left' : 'right', SEAT.string); if (l.vault !== 'fan' && !oak) carry(b, arcOf([-0.01, s * w, l.spring], [-0.01, 0, l.across]), rib(0.24, 0.24)); }
  // The roof ends on a rib against the wall.
  if (oak) { const from = new Builder(), arch = wagonOf(l); for (const s of [-1, 1]) carry(from, { length: onArch(arch, 1).along, at: (t) => { const q = onArch(arch, t); return [-0.02, s * q.y, l.spring + q.z]; }, up: (t) => { const q = onArch(arch, Math.min(t, 0.9999)); return [0, s * q.ny, q.nz]; } }, rib(0.18, 0.18)); clad(from, { m: M.oak, layer: 4 }, 0.15); b.append(from); }
}
const turned = (own: Site[], quarters: 1 | 3): Site[] => { const s = quarters === 1 ? 1 : -1; return own.map((q) => ({ ...q, at: [-s * q.at[1], s * q.at[0], q.at[2]], yaw: q.yaw + (s * Math.PI) / 2 })); };
/** The wall with the door in it, its inner face at y = 0. */
export function buildHallDoor(p: Plan): Bay {
  const [c, l] = hallOf(p), stone = new Builder(), blockers = new Builder(), b = new Builder(), own: Site[] = [], gap = c.door.a + c.reach + 0.17, { at, step: wide } = row(gap, l.half - 0.42), x = l.half + l.deep, top = l.ridge + 0.28;
  seating(b, { ...c, marble: l.marble }, l.half + 0.01, [...at.map((y) => -y).reverse(), ...at], wide, true); for (const s of [-1, 1]) step(b, STEP.out, s > 0 ? gap - 0.05 : -l.half, s > 0 ? l.half : 0.05 - gap);
  for (const s of [-1, 1]) b.rect([-STEP.out, s * (gap - 0.05), 0], [STEP.out - SEAT.out, 0, 0], [0, 0, STEP.high], [0, -s, 0], M.dressed);
  head(b, p, l, own, true); stone.place(b, 3);
  { const o = new Builder(), near = new Builder(); o.wall(-0.62, -1, -x, x, 4.4, top, [], M.blocker); near.place(o, 1); blockers.append(near); blockers.rect([-x, -0.62, top], [2 * x, 0, 0], [0, 0.66, 0], [0, 0, 1], M.blocker); for (const s of [-1, 1]) blockers.rect([s * (x + 0.005), -0.62, -0.2], [0, 0.66, 0], [0, 0, top + 0.2], [s, 0, 0], M.blocker); }
  return { stone, blockers, sites: turned(own, 3) };
}
/** The far wall, its inner face at y = 0: the great window, and under it a row of seats with a better one in the middle. */
export function buildHallEnd(p: Plan): Bay {
  const [c, l] = hallOf(p), stone = new Builder(), blockers = new Builder(), b = new Builder(), own: Site[] = [], { at, step: wide } = row(BEST + 0.03, l.half - 0.42), x = l.half + l.deep, top = l.ridge + 0.28, m = l.marble ? M.marble : M.dressed;
  const a = BEST - 0.13, spring = SPRING[c.style] + 0.02, arch: Arch = { a, r: a * (c.style === 'norman' ? 1 : c.style === 'early' ? 1.75 : c.style === 'decorated' ? 1.45 : 1.2), spring }, foot = SEAT.high + 0.02, w = BEST + 0.07, tip = SEAT.string + 0.62, from = spring + 0.34, out = 0.24;
  seating(b, { ...c, marble: l.marble }, l.half + 0.01, [...at.map((y) => -y).reverse(), ...at], wide, false, false, arch); step(b, STEP.far, -l.half, l.half);
  // The good seat: deeper, higher, and under a gable that comes forward.
  b.wear = 0.35; b.arch(JAMB, arch, 0, 1, 0, M.dressed, foot); b.rect([SEAT.deep, -a - 0.1, foot - 0.1], [0, 2 * a + 0.2, 0], [0, 0, crownOf(arch) + 0.2 - foot], [-1, 0, 0], M.ashlar);
  b.block([-0.34, -a + 0.02, foot], [SEAT.deep + 0.02, a - 0.02, foot + 0.11], M.dressed); b.run(scaled(BENCH, 0.8), [0, -a, foot + 0.12], [0, a, foot + 0.12], [-1, 0, 0], [0, 0, 1]);
  if (c.style === 'norman') { chevron(b, arch, -0.02, 0, 0.16, 0.1, 0.03, 2); for (const s of [-1, 1]) nookShaft(b, -0.06, s * (a + 0.14), foot, spring, 0.055); } else {
    const rake = [0, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25, 0].map((t, i): [number, number] => [(i < 4 ? -1 : 1) * w * (1 - t), lerp(from, tip, t)]); gable(b, 0, w, from, tip, arch, out);
    follow(b, scaled(SLIM, 1.2), onWall(rake, out + 0.03)); dress(b, onWall(rake, out + 0.05), 0.13, 5, 0.19); flower(b, [-out, 0, lerp(crownOf(arch), tip, 0.42)], 0.11);
    for (const s of [-1, 1]) { const y = s * w, q = -out + 0.07; b.turn(baseOf(0.05, 0.45), [q, y, foot], m, 20); b.shaft([q, y, foot + 0.08], 0.05, from - 0.2, m, 16); plainCapital(b, c.style, [q, y, from - 0.2], 0.05, 0.2); b.turn(slab(0.09, 0.05), [q, y, from - 0.01], M.dressed, 24); pinnacle(b, [q, y, from + 0.03], 0.06, 0.62, 0.6, M.dressed, 3); }
    if (c.style === 'early') buds(b, [-1, 1].map((s): V3 => [-out, s * 0.24, crownOf(arch) + 0.12]), 0.06); finial(b, [-out + 0.02, 0, tip + 0.1], 0.14);
  }
  b.wear = 0;
  head(b, p, l, own, false); stone.place(b, 1); ground(stone, l, -0.05, 0.4);
  { const o = new Builder(), whole = new Builder(); o.wall(l.deep, 1, -x, x, -0.2, top, [{ y: 0, arch: l.east, out: 0, sill: l.low + 0.1 }], M.blocker); whole.place(o, 1); blockers.append(whole); }
  blockers.rect([-x, -0.05, top], [2 * x, 0, 0], [0, l.deep + 0.1, 0], [0, 0, 1], M.blocker); for (const s of [-1, 1]) blockers.rect([s * x, -0.05, -0.2], [0, l.deep + 0.1, 0], [0, 0, top + 0.2], [s, 0, 0], M.blocker);
  return { stone, blockers, sites: turned(own, 1) };
}
/** The passage from the transept, already turned, and measured from the middle of the room. */
export function buildHallWay(p: Plan): Bay {
  const c = p.chapter, m = c.hall!.tiled ? M.tile : M.floor, way = passageOf(c, m, true); way.stone.grid(5, 3, m, (i, j) => { const x = lerp(c.passage[0] - 2 * c.thick, -c.wall + 0.15, i / 4), y = (j - 1) * (c.narrow + 0.1); return { p: [x, y, 0], n: [0, 0, 1], u: x, v: y, open: 1 }; }); return way;
}
