/**
 * The shrine of the saint the church was built over, behind the high altar, or what the year 1538 left of it. `marble`: a tall base of Purbeck marble, broken up, found in a wall
 * and put together again, as at St Albans. `table`: a slab on an open arcade, over a chest with mourners round it, as at Hereford. `holes`: low, with openings for an arm or a
 * head that hurt, as at Salisbury. `tiers`: a stone base with twisted columns and a wooden top in storeys, put up in a hurry, as at Westminster. `gone`: a candle on the floor.
 * Sides are drawn against the plane x = 0 that faces -x, then set round the middle. Its long side runs along the church.
 */
import type { V3 } from '../capital';
import { Builder, lerp, M, unit, type Arch, type Material } from '../geometry/mesh';
import { noise } from '../noise';
import { stream, type Rng } from '../rng';
import { retable } from './altar';
import { ALTAR, altarAt } from './choir';
import { OUT, pierced } from './grand';
import { frame, tube } from './memorials';
import { foiled, pointed, trefoil } from './parts';
import type { Plan } from './plan';
import { SLIM } from './profiles';
import { leftOf, saint } from './saints';
import { cresting, dress, flat, flower, follow, onWall, pinnacle, rounded, scaled, wheel } from './tabernacle';

export type ShrineKind = 'marble' | 'table' | 'holes' | 'tiers' | 'gone';
export type ShrineTop = 'bare' | 'pall' | 'coffer';
type P2 = [number, number];
const FOOT = 0.16;
/** Of each kind: half the length and half the width of its body, how high its stone goes, and the solid core of it that throws shade, from its middle. */
export const BODY: Record<Exclude<ShrineKind, 'gone'>, { hy: number; hx: number; high: number; core: [number, number, number, number] }> = {
  marble: { hy: 1.12, hx: 0.45, high: 2.52, core: [0.25, 0.92, 0, 2.44] }, table: { hy: 1.05, hx: 0.47, high: 1.86, core: [0.33, 0.91, 0, 0.9] }, holes: { hy: 1.02, hx: 0.43, high: 1.0, core: [0.4, 0.99, 0.9, 0.98] }, tiers: { hy: 1.1, hx: 0.48, high: 3.06, core: [0.28, 0.9, 0, 2.5] },
};
/** How far its step comes out from the body, and where the two candles stand on it. */
const STEP = 0.4;
export function shrineOf(p: Plan) {
  const s = p.history.shrine; if (!s) return; const gone = s.kind === 'gone', body = BODY[s.kind === 'gone' ? 'marble' : s.kind], half = body.hy + STEP, wide = body.hx + STEP + 0.06, y = altarAt(p) + ALTAR.deep + 0.24 + half;
  return { ...s, at: [0, y] as [number, number], half, wide, body, gone, candles: gone ? [[0, half + 0.02, 0.4] as V3] : [-1, 1].map((e): V3 => [e * (wide - 0.13), half - 0.13, FOOT + 1.34]) };
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i), bump = (x: number, w: number) => Math.exp(-((x / w) ** 2));
const ringed = (y: number, z: number, r: number, n = 32): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => { const a = (i / n) * 2 * Math.PI; return [y + Math.cos(a) * r, z + Math.sin(a) * r]; });
/** An opening sunk into a side: its edge from `x0` to `x1`, and the wall at the back of it. `line` goes up on one side and down on the other. */
function sunk(b: Builder, line: P2[], x0: number, x1: number, m: Material) {
  const n = line.length, sill = line[0][1], mid = (line[0][0] + line[n - 1][0]) / 2;
  b.grid(n, 2, m, (i, j) => { const [y, z] = line[i], u = line[Math.max(0, i - 1)], v = line[Math.min(n - 1, i + 1)], t = unit([0, v[0] - u[0], v[1] - u[1]]), q: V3 = [0, t[2], -t[1]], turn = q[1] * (mid - y) + q[2] * (sill + 0.1 - z) < 0 ? -1 : 1; return { p: [j ? x1 : x0, y, z], n: [0, q[1] * turn, q[2] * turn], u: 0, v: 0, open: j ? 0.35 : 0.8 }; });
  b.grid(n, 5, m, (i, j) => ({ p: [x1, lerp(line[i][0], mid, j / 4), lerp(line[i][1], sill, j / 4)], n: [-1, 0, 0], u: 0, v: 0, open: lerp(0.35, 0.62, Math.min(1, j / 2)) }));
  b.rect([x0, line[0][0], sill], [x1 - x0, 0, 0], [0, line[n - 1][0] - line[0][0], 0], [0, 0, 1], m, 0.6);
}
/** An arch as a line, from its sill up and over and down again. */
const doorway = (y: number, { a, r, spring }: Arch, sill: number): P2[] => [[y - a, sill], ...pointed(y, a, r, spring, 9), [y + a, sill]];
/** What is left of a side round openings of any shape: each has its own stretch of wall, `half` to either side. */
function around(b: Builder, line: P2[], y: number, half: number, z0: number, z1: number, m: Material) {
  const n = line.length; b.grid(n + 2, 2, m, (i, j) => { const e = i === 0 ? -1 : i === n + 1 ? 1 : 0, [s, z] = e ? [e < 0 ? line[0][0] : line[n - 1][0], line[0][1]] : line[i - 1]; return { p: [0, j && e ? y + e * half : s, j ? z1 : z], n: [-1, 0, 0], u: 0, v: 0, open: 0.92 }; });
  for (const e of [-1, 1]) { const [s, z] = e < 0 ? line[0] : line[n - 1]; b.grid(2, 2, m, (i, j) => ({ p: [0, i ? y + e * half : s, j ? z1 : z], n: [-1, 0, 0], u: 0, v: 0, open: 0.92 })); } b.rect([0, y - half, z0], [0, 2 * half, 0], [0, 0, line[0][1] - z0], [-1, 0, 0], m, 0.92);
}
const course = (b: Builder, L: number, z: number, k: number, m: Material) => b.run(flat([[0, -0.05 * k], [0.022 * k, -0.035 * k], [0.05 * k, -0.005 * k], [0.05 * k, 0.025 * k], [0.03 * k, 0.045 * k], [-0.01, 0.05 * k]]), [0, -L - 0.05 * k, z], [0, L + 0.05 * k, z], [-1, 0, 0], [0, 0, 1], m);
/** Mouldings and leaves are of dressed stone unless told otherwise. */
const made = (b: Builder, from: number, m: Material) => { for (let i = from; i < b.verts.length; i++) if (b.mats[i] === M.dressed) b.mats[i] = m; };

/** A slender column: its base, and a capital under `z1`. */
function column(b: Builder, [x, y, z0]: V3, r: number, z1: number, m: Material) {
  b.turn(rounded([[r * 2, 0], [r * 2.1, 0.014], [r * 1.6, 0.03], [r * 1.3, 0.036], [r * 1.5, 0.05], [r, 0.064]], 3), [x, y, z0], m, 14); b.shaft([x, y, z0 + 0.03], r, z1 - 0.07, m, 12);
  b.turn(rounded([[r, -0.085], [r * 1.35, -0.078], [r * 1.05, -0.07], [r * 1.15, -0.05], [r * 1.9, -0.02], [r * 2.1, -0.014], [r * 2.1, 0]], 3), [x, y, z1], m, 14);
}
/** Arches with leaves up their gables over wheels in squares, and a slim post with a spire before each pier. Where a piece was never found, there is plain new stone. */
function marble(L: number, end: boolean, g: Rng): Builder {
  const b = new Builder(), stone = M.marble, n = end ? 1 : 4, pitch = (2 * L) / n, a = end ? 0.27 : pitch / 2 - 0.085, sill = 0.94, arch: Arch = { a, r: a * 1.9, spring: 1.5 }, top = 2.42;
  for (const i of range(n)) {
    const y = -L + (i + 0.5) * pitch, lost = !end && g.chance(0.24), bare = g.chance(0.2), m = lost ? M.dressed : stone, line = doorway(y, arch, sill), from = b.verts.length, tip = Math.min(2.34, arch.spring + 0.56 + a * 0.9);
    b.rect([0, y - pitch / 2, 0.3], [0, pitch, 0], [0, 0, 0.58], [-1, 0, 0], bare ? M.dressed : stone, 0.9); if (!bare) for (const e of end ? [-1, 1] : [0]) wheel(b, y + e * pitch * 0.25, 0.585, Math.min(0.225, pitch / 2 - 0.05, end ? 0.19 : 1)); made(b, from, stone);
    around(b, line, y, pitch / 2, 0.86, top, m); sunk(b, line, 0, 0.17, stone); const kept = b.verts.length;
    follow(b, scaled(SLIM, 0.62), onWall(line)); follow(b, scaled(SLIM, 0.42), trefoil(y, a * 0.92, arch.spring).map(([s, z]): V3 => [0.03, s, z])); for (const e of [-1, 1]) column(b, [-0.005, y + e * (a + 0.012), sill - 0.02], 0.014, arch.spring, stone);
    if (!lost) {
      const from = arch.spring + 0.12, w = Math.min(pitch / 2 - 0.045, a + 0.06), rake = onWall([[y - w, from], [y, tip], [y + w, from]], 0.03); follow(b, scaled(SLIM, 0.62), rake); dress(b, rake, 0.062, 5, 0.06);
      const c = arch.spring + (tip - arch.spring) * 0.66; if (tip - c > 0.14) { follow(b, scaled(SLIM, 0.34), onWall(foiled([y, c - 0.01], 0.07, 3), 0.004)); flower(b, [-0.002, y, c - 0.01], 0.026, [-1, 0, 0], M.dressed, undefined, 4); }
      for (const e of [-1, 1]) for (const [dy, z, r] of [[0.36, 2.28, 0.05], [0.25, 2.33, 0.034], [0.42, 2.13, 0.042], [0.42, 1.98, 0.036]] as const) flower(b, [0.002, y + e * dy * pitch * (end ? 1.02 : 1), z], r, [-1, 0, 0], M.dressed, undefined, 5);
    }
    made(b, kept, stone);
  }
  const from = b.verts.length; course(b, L, 0.3, -1.1, stone); course(b, L, 0.9, 0.9, stone); course(b, L, top + 0.03, 1.5, stone); cresting(b, -0.05, -L - 0.04, L + 0.04, top + 0.1, 0.07);
  for (const i of range(n + 1)) { if (end && i % n === 0) continue; const y = -L + i * pitch; post(b, y); } if (!end) for (const e of [-1, 1]) post(b, e * (L + 0.02)); made(b, from, stone);
  return b;
}
/** A square post that stands clear of the wall, and is held to it by two little bars. */
function post(b: Builder, y: number) {
  const x = -0.19, h = 0.03; frame(b, flat([[0.035, 0], [0.035, 0.07], [0.012, 0.11], [0.012, 0.16], [0, 0.18]]), [x, y, FOOT], h, h, M.dressed); pinnacle(b, [x, y, FOOT + 0.1], h, 1.72, 0.52, M.dressed, 4); frame(b, flat([[0, -0.03], [0.022, -0.008], [0.022, 0.012], [0, 0.03]]), [x, y, 1.42], h, h, M.dressed);
  for (const [z, w] of [[1.42, 0.018], [2.02, 0.014]]) { b.block([x + h - 0.005, y - w, z - w], [0.01, y + w, z + w], M.dressed); }
}

/** A chest with a row of mourners, each in a little arch. Nobody knows who they are, and nobody did after their heads went. */
function table(L: number, end: boolean, g: Rng, broken: number): Builder {
  const b = new Builder(), n = end ? 2 : 5, pitch = (2 * L) / n, a = pitch / 2 - 0.04, sill = 0.33, top = 0.92, arch: Arch = { a, r: a * 1.6, spring: 0.66 }, m = M.dressed;
  for (const i of range(n)) {
    const y = -L + (i + 0.5) * pitch, line = doorway(y, arch, sill); around(b, line, y, pitch / 2, 0.2, top, m); sunk(b, line, 0, 0.11, m); follow(b, scaled(SLIM, 0.5), onWall(line)); follow(b, scaled(SLIM, 0.34), trefoil(y, a * 0.96, arch.spring - 0.01).map(([s, z]): V3 => [0.02, s, z]));
    saint(b, g, [0.035, y, sill], 0.45, a * 0.9, leftOf(g, broken * 0.6), 0.4); for (const e of [-1, 1]) for (const [dy, z, r] of [[pitch / 2 - 0.035, 0.87, 0.036], [pitch / 2 - 0.1, 0.885, 0.024], [pitch / 2 - 0.03, 0.79, 0.027]]) flower(b, [0.003, y + e * dy, z], r, [-1, 0, 0], m, undefined, 5);
  }
  course(b, L, 0.2, -1.2, m); course(b, L, top + 0.02, 1.1, m);
  // The open arcade that carries the slab. It was there so that pilgrims could creep in under the saint.
  const k = end ? 1 : 3, step = (2 * L - 0.04) / k, z0 = top + 0.06, half = Math.min(0.29, step / 2 - OUT - 0.01), over: Arch = { a: half, r: half * 1.35, spring: 1.4 }, mids = range(k).map((i) => ({ y: (i - (k - 1) / 2) * step, arch: over })), high = BODY.table.high - 0.12; pierced(b, L, over.spring, high, mids, false); b.rect([0, -L, over.spring], [0.14, 0, 0], [0, 2 * L, 0], [0, 0, -1], m, 0.7);
  for (const { y } of mids) { follow(b, scaled(SLIM, 0.4), trefoil(y, half * 0.97, over.spring).map(([s, z]): V3 => [0.07, s, z])); for (const e of [-1, 1]) flower(b, [0.002, y + e * (step / 2 - 0.045), high - 0.055], 0.04); }
  const feet = end ? [-half - 0.05, half + 0.05] : [-L + 0.06, ...range(k - 1).map((i) => (i - (k - 2) / 2) * step), L - 0.06]; for (const y of feet) for (const x of end ? [0.07] : [0.03, 0.11]) column(b, [x, y, z0], end ? 0.02 : 0.023, over.spring, M.marble);
  return b;
}
/** Walls with three holes, open to the hollow inside. Their edges are smooth with use. */
function holes(L: number, end: boolean, T: number): Builder {
  const b = new Builder(), m = M.dressed, z0 = 0.24, z1 = 0.9; if (end) { b.rect([0, -L, z0], [0, 2 * L, 0], [0, 0, z1 - z0], [-1, 0, 0], m, 0.92); follow(b, scaled(SLIM, 0.5), onWall(ringed(0, 0.57, 0.21))); follow(b, scaled(SLIM, 0.5), onWall(foiled([0, 0.57], 0.21, 4, Math.PI / 4))); b.rect([T, -L, z0], [0, 2 * L, 0], [0, 0, z1 - z0], [1, 0, 0], m, 0.3); } else {
    const n = 3, pitch = (2 * L) / n, r = 0.205, N = 48, z = 0.56; for (const i of range(n)) {
      const y = -L + (i + 0.5) * pitch, hole = (k: number, q: number): P2 => { const t = (k / N) * 2 * Math.PI; return [y + Math.cos(t) * r * 1.06 * q, z + Math.sin(t) * r * 1.12 * q]; }, rim = (k: number): P2 => { const t = (k / N) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), f = Math.min(pitch / 2 / Math.max(1e-6, Math.abs(c)), (s > 0 ? z1 - z : z - z0) / Math.max(1e-6, Math.abs(s))); return [y + c * f, z + s * f]; };
      // The corners of each square are where the line from the middle turns: take in the nearest point.
      const square = (k: number): P2 => { const [s, h] = rim(k); for (const e of [-1, 1]) for (const c of [z0, z1]) if (Math.hypot(s - y - (e * pitch) / 2, h - c) < 0.028) return [y + (e * pitch) / 2, c]; return [s, h]; };
      for (const [x, d] of [[0, -1], [T, 1]]) b.grid(N + 1, 4, m, (k, j) => { const [p, q] = [hole(k, 1.13), square(k)], f = j / 3; return { p: [x, lerp(p[0], q[0], f), lerp(p[1], q[1], f)], n: [d, 0, 0], u: 0, v: 0, open: d < 0 ? 0.92 : 0.35 }; });
      b.grid(N + 1, 13, m, (k, j) => { const a = (j / 12) * Math.PI, t = (k / N) * 2 * Math.PI, q = 1.13 - 0.13 * Math.sin(a) ** 0.8, [s, h] = hole(k, q); return { p: [T / 2 - Math.cos(a) * (T / 2), s, h], n: unit([-Math.cos(a), -Math.cos(t) * Math.sin(a), -Math.sin(t) * Math.sin(a)]), u: 0, v: 0, open: lerp(0.9, 0.4, j / 12) }; });
      follow(b, scaled(SLIM, 0.4), onWall(range(N + 1).map((k) => hole(k, 1.24)), 0.002)); if (i) follow(b, scaled(SLIM, 0.45), onWall([[y - pitch / 2, z0], [y - pitch / 2, z1]]));
    }
  }
  course(b, L, z0, -1.3, m); return b;
}
/** Steps and arches of stone below, with what is left of the coloured glass and marble set into it. */
function stone(L: number, end: boolean, g: Rng): Builder {
  const b = new Builder(), m = M.dressed, n = end ? 1 : 3, pitch = (2 * L - 0.16) / n, a = pitch / 2 - 0.08, sill = 0.36, top = 1.72, arch: Arch = { a, r: a * 1.3, spring: 1.0 }; for (const e of [-1, 1]) b.rect([0, e * (L - 0.04) - 0.04, 0.2], [0, 0.08, 0], [0, 0, top - 0.2], [-1, 0, 0], m, 0.9);
  const inlay = (y: number, z: number, r: number, hue: number) => { const lost = g.chance(0.34); b.grid(2, 33, lost ? M.dressed : M.limned, (i, j) => { const t = (j / 32) * 2 * Math.PI; return { p: [lost ? 0.004 : -0.002, y + Math.cos(t) * r * i, z + Math.sin(t) * r * i], n: [-1, 0, 0], u: 0, v: 0, open: lost ? 0.7 : 1, ...(!lost && { layer: 4 + hue }) }; }); follow(b, scaled(SLIM, 0.3), onWall(ringed(y, z, r), 0.002), M.brass); };
  for (const i of range(n)) {
    const y = (i - (n - 1) / 2) * pitch, line = doorway(y, arch, sill); around(b, line, y, pitch / 2, 0.2, top, m); sunk(b, line, 0, 0.17, m); follow(b, scaled(SLIM, 0.62), onWall(line)); follow(b, scaled(SLIM, 0.5), trefoil(y, a * 0.95, arch.spring).map(([s, z]): V3 => [0.03, s, z]));
    // A great disc on the back of the recess, four small ones round it, and a band of them over the arch.
    const was = b.verts.length; inlay(y, 0.72, a * 0.46, i % 3); for (const e of [-1, 1]) for (const z of [0.72 - a * 0.72, 0.72 + a * 0.72]) inlay(y + e * a * 0.66, z, a * 0.19, (i + 2) % 3); for (let k = was; k < b.verts.length; k++) b.verts[k].p[0] += 0.166;
    const w = pitch / 5; for (const k of range(5)) inlay(y + (k - 2) * w, 1.6, k % 2 ? w * 0.26 : w * 0.38, (k + i) % 3); for (const e of [-1, 1]) inlay(y + e * (pitch / 2 - 0.05), 1.36, 0.034, 1);
  }
  course(b, L, 0.2, -1.2, m); course(b, L, 1.5, 0.5, m); course(b, L, top + 0.02, 1.3, m); return b;
}
/** One storey of the wooden top: arches between flat columns, as they were doing it in Italy. */
function storey(L: number, n: number, z0: number, high: number): Builder {
  const b = new Builder(), m = M.oak, pitch = (2 * L) / n, a = pitch / 2 - 0.062, spring = z0 + high - 0.15 - a, sill = z0 + 0.1, top = z0 + high;
  for (const i of range(n)) { const y = -L + (i + 0.5) * pitch, line: P2[] = [[y - a, sill], ...range(17).map((k): P2 => { const t = Math.PI * (1 - k / 16); return [y + Math.cos(t) * a, spring + Math.sin(t) * a]; }), [y + a, sill]]; around(b, line, y, pitch / 2, z0, top, m); sunk(b, line, 0, 0.045, m); follow(b, scaled(SLIM, 0.34), onWall(line), M.brass, 5); b.block([-0.014, y - 0.02, spring + a - 0.012], [0.005, y + 0.02, spring + a + 0.045], m); }
  for (const i of range(n + 1)) { const y = Math.min(L - 0.03, Math.max(-L + 0.03, -L + i * pitch)), w = 0.03; b.block([-0.022, y - w, z0 + 0.04], [0.004, y + w, top - 0.06], m); b.block([-0.034, y - w - 0.01, z0], [0.004, y + w + 0.01, z0 + 0.06], m); b.block([-0.034, y - w - 0.01, top - 0.085], [0.004, y + w + 0.01, top - 0.055], m); }
  const from = b.verts.length; b.run(flat([[0.0, -0.06], [0.034, -0.055], [0.034, -0.02], [0.05, -0.01], [0.072, 0.02], [0.072, 0.036], [-0.02, 0.045]]), [0, -L - 0.07, top], [0, L + 0.07, top], [-1, 0, 0], [0, 0, 1], m); b.run(flat([[0.0, -0.02], [0.03, -0.015], [0.03, 0.02], [0, 0.03]]), [0, -L - 0.03, z0], [0, L + 0.03, z0], [-1, 0, 0], [0, 0, 1], m); for (let i = from; i < b.verts.length; i++) b.verts[i].layer = 3; for (const v of b.verts) v.layer ??= 2; return b;
}

/** Four sides set round the middle. */
const set = (b: Builder, side: (L: number, end: boolean) => Builder, hx: number, hy: number) => { for (const e of [0, 1]) { b.place(side(hy, false), e * 2, [e ? hx : -hx, 0]); b.place(side(hx, true), 1 + e * 2, [0, e ? hy : -hy]); } };
/** The step it stands on, hollowed by all who have knelt there. */
function step(b: Builder, wide: number, half: number, dips: Rng) {
  const o = dips.range(0, 40), low = (x: number, y: number) => { const s = Math.abs(x) / wide, e = Math.abs(y) / half; return 0.026 * s ** 4 * (bump(Math.abs(y) - 0.42, 0.26) + 0.1 * noise(x * 3 + o, y * 3, 1)) + 0.02 * e ** 5 * bump(x, 0.25) + 0.006 * noise(x * 3, y * 3, o); }, nx = 30, ny = 56, X = (i: number) => lerp(-wide, wide, i / nx), Y = (j: number) => lerp(-half, half, j / ny), d = 0.01;
  b.grid(nx + 1, ny + 1, M.dressed, (i, j) => { const x = X(i), y = Y(j); return { p: [x, y, FOOT - low(x, y)], n: unit([(low(x + d, y) - low(x - d, y)) / (2 * d), (low(x, y + d) - low(x, y - d)) / (2 * d), 1]), u: 0, v: 0, open: 0.95 }; });
  for (const s of [-1, 1]) { b.grid(ny + 1, 4, M.dressed, (i, j) => { const y = Y(i), h = FOOT - low(wide, y); return { p: [s * (wide + [0, 0.014, 0.014, 0.014][j]), y, [h, h - 0.014, h / 2, 0][j]], n: j ? [s, 0, 0] : unit([s, 0, 1]), u: 0, v: 0, open: j > 2 ? 0.6 : 0.95 }; }); b.grid(nx + 1, 4, M.dressed, (i, j) => { const x = X(i), h = FOOT - low(x, half); return { p: [x, s * (half + [0, 0.014, 0.014, 0.014][j]), [h, h - 0.014, h / 2, 0][j]], n: j ? [0, s, 0] : unit([0, s, 1]), u: 0, v: 0, open: j > 2 ? 0.6 : 0.95 }; }); }
}

export type ShrinePart = 'body' | 'top' | 'candles';
/** One part of the shrine about its own middle. */
export function shrine(b: Builder, p: Plan, part: ShrinePart) {
  const s = shrineOf(p)!, { kind, body: { hx, hy, high } } = s, { broken } = p.history, g = stream(p.salt, 'shrine', part), flag = (z: number, out: number, m: Material, face = 1) => b.rect([-hx - out, -hy - out, z], [2 * (hx + out), 0, 0], [0, 2 * (hy + out), 0], [0, 0, face], m, face > 0 ? 1 : 0.4);
  if (part === 'candles') { for (const at of s.candles) light(b, at, s.gone); return; }
  if (part === 'top') { if (s.top === 'pall') pall(b, hx - 0.01, hy - 0.05, high + 0.01, g); else coffer(b, p, high + 0.006); return; }
  if (kind === 'gone') {
    // A band of dark marble in the floor, as long and as wide as the shrine was.
    for (const e of [-1, 1]) { b.block([e * 0.72 - 0.035, -s.half + 0.24, -0.01], [e * 0.72 + 0.035, s.half - 0.16, 0.003], M.marble); b.block([-0.685, e > 0 ? s.half - 0.23 : -s.half + 0.24, -0.01], [0.685, e > 0 ? s.half - 0.16 : -s.half + 0.31, 0.003], M.marble); } return;
  }
  b.wear = lerp(0.35, 0.7, broken); step(b, s.wide, s.half, g);
  if (kind === 'marble') { const from = b.verts.length; set(b, (L, end) => marble(L, end, g), hx, hy); flag(high, 0.02, M.marble); for (let i = from; i < b.verts.length; i++) if (b.mats[i] === M.marble) { const v = b.verts[i]; v.layer = 1; v.open = Math.max(0.1, v.open ** 1.9); } }
  if (kind === 'table') { set(b, (L, end) => table(L, end, g, broken), hx, hy); flag(0.994, 0.012, M.dressed); frame(b, rounded([[0.0, -0.125], [0.05, -0.1], [0.07, -0.07], [0.055, -0.05], [0.085, -0.035], [0.085, -0.01], [0.07, 0]], 3), [0, 0, high], hx, hy, M.marble, 0.06); flag(high, 0.07, M.marble); flag(high - 0.123, 0, M.marble, -1); }
  if (kind === 'holes') { const T = 0.13; set(b, (L, end) => holes(L, end, T), hx, hy); flag(0.245, -0.02, M.dressed); flag(0.9, 0, M.dressed, -1); frame(b, rounded([[0, -0.1], [0.05, -0.085], [0.04, -0.06], [0.075, -0.04], [0.085, -0.02], [0.07, -0.002], [0.055, 0]], 3), [0, 0, high], hx, hy, M.marble, 0.05); flag(high, 0.055, M.marble); }
  if (kind === 'tiers') {
    set(b, (L, end) => stone(L, end, g), hx, hy); flag(1.78, 0.03, M.dressed);
    // Columns at the corners, twisted like rope.
    for (const e of [-1, 1]) for (const f of [-1, 1]) { const c: V3 = [e * (hx + 0.035), f * (hy + 0.035), 0], r = 0.05, z0 = 0.3, z1 = 1.62, R = (z: number, a: number) => r * (1 + 0.16 * Math.cos(3 * a - (z - z0) * 17 * e)); b.grid(81, 31, M.dressed, (i, j) => { const z = lerp(z0, z1, i / 80), a = (j / 30) * 2 * Math.PI, q = R(z, a), da = (R(z, a + 0.02) - R(z, a - 0.02)) / 0.04, dz = (R(z + 0.002, a) - R(z - 0.002, a)) / 0.004, C = Math.cos(a), S = Math.sin(a); return { p: [c[0] + C * q, c[1] + S * q, z], n: unit([C * q + S * da, S * q - C * da, -dz * q]), u: 0, v: 0, open: 0.5 + 0.5 * Math.max(0, Math.cos(3 * a - (z - z0) * 17 * e) * 0.5 + 0.5) }; }); b.turn(rounded([[0.085, 0], [0.09, 0.03], [0.07, 0.06], [0.06, 0.075], [0.07, 0.1], [0.05, 0.13]], 3), [c[0], c[1], 0.18], M.dressed, 20); b.turn(rounded([[0.05, 0], [0.065, 0.012], [0.052, 0.024], [0.06, 0.05], [0.09, 0.1], [0.09, 0.12]], 3), [c[0], c[1], 1.6], M.dressed, 20); }
    const wood = new Builder(); wood.wear = 0.5; let z = 1.79; for (const [i, k] of [[0, 1], [1, 0.8]] as const) { const tall = i ? 0.44 : 0.6, x = (hx - 0.06) * k, y = (hy - 0.06) * k; set(wood, (L, end) => storey(L, end ? 2 - i : 5 - i, z, tall), x, y); z += tall + 0.045; for (const q of [0]) wood.grid(2, 2, M.oak, (a, c) => ({ p: [lerp(-x - 0.05, x + 0.05, a), lerp(-y - 0.05, y + 0.05, c), z + q], n: [0, 0, 1], u: 0, v: 0, open: 0.9, layer: 3 })); }
    b.append(wood);
  }
}
/** A cloth over a frame like the roof of a small house, with gold along its edges. */
function pall(b: Builder, hx: number, hy: number, z0: number, g: Rng) {
  const hue = g.pick([0, 0, 2, 1]), wall = 0.44, ridge = 0.94, N = 40, sag = (t: number, q: number) => 0.012 * Math.sin(Math.PI * q) * (0.6 + 0.4 * Math.sin(t * 9)), tilt = unit([ridge - wall, 0, hx]), gold: V3[][] = [];
  for (const s of [-1, 1]) {
    b.grid(N + 1, 7, M.cloth, (i, j) => { const y = lerp(-hy, hy, i / N), v = j / 6, x = hx - 0.006 * Math.sin(y * 13) * (1 - v) + 0.004; return { p: [s * x, y, z0 + 0.006 + v * (wall - 0.006)], n: unit([s, 0.06 * Math.cos(y * 13) * (1 - v), 0]), u: y, v: v * wall, open: 0.95, layer: hue }; });
    b.grid(N + 1, 9, M.cloth, (i, j) => { const y = lerp(-hy, hy, i / N), q = j / 8, d = sag(y, q); return { p: [s * (lerp(hx + 0.004, 0, q) - d * tilt[0]), y, z0 + lerp(wall, ridge, q) - d * tilt[2]], n: [s * tilt[0], 0, tilt[2]], u: y, v: wall + q * Math.hypot(hx, ridge - wall), open: 1, layer: hue }; });
    b.grid(9, 7, M.cloth, (i, j) => { const x = lerp(-hx, hx, i / 8), v = (j / 6) * lerp(wall, ridge, 1 - Math.abs(x) / hx); return { p: [x, s * (hy + 0.003), z0 + 0.006 + v], n: [0, s, 0], u: x, v, open: 0.95, layer: hue }; });
    gold.push([[-hx, s * hy, z0 + 0.01], [-hx, s * hy, z0 + wall], [0, s * hy, z0 + ridge], [hx, s * hy, z0 + wall], [hx, s * hy, z0 + 0.01]], [[s * hx, -hy, z0 + wall], [s * hx, hy, z0 + wall]], [[-hx, s * hy, z0 + 0.012], [hx, s * hy, z0 + 0.012]], [[s * hx, -hy, z0 + 0.012], [s * hx, hy, z0 + 0.012]]);
    // A tree of gold thread on each end, and a row of points along the sides.
    const end = new Builder(), x = -0.006, stem = (pts: P2[], r: number) => tube(end, pts.map(([y, z]): V3 => [x, y, z0 + z]), (t) => r * (1 - 0.5 * t), M.brass, 6); stem(range(13).map((i): P2 => [0.05 * Math.sin(i * 0.8), 0.06 + i * 0.054]), 0.006);
    for (const i of range(6)) { const z = 0.15 + i * 0.09, e = i % 2 ? 1 : -1, w = (0.235 - i * 0.022) * e, y0 = 0.05 * Math.sin(((z - 0.06) / 0.054) * 0.8); stem(range(9).map((k): P2 => { const t = k / 8; return [y0 + w * t, z + 0.085 * Math.sin(t * 2.3)]; }), 0.0045); flower(end, [x, y0 + w, z0 + z + 0.066], 0.032, [-1, 0, 0], M.brass, undefined, 5); flower(end, [x, y0 + w * 0.5, z0 + z + 0.1], 0.02, [-1, 0, 0], M.brass, undefined, 4); } flower(end, [x, 0, 0.76 + z0], 0.045, [-1, 0, 0], M.brass); b.place(end, s > 0 ? 3 : 1, [0, s * (hy + 0.003)]);
    const side = new Builder(), n = 11, w = (2 * hy) / n; for (const i of range(n)) { const y = -hy + (i + 0.5) * w; side.grid(3, 2, M.brass, (k, j) => ({ p: [-0.007, y + (k - 1) * w * 0.4, z0 + (j ? (k === 1 ? 0.24 : 0.05) : 0.03)], n: [-1, 0, 0], u: 0, v: 0, open: 0.95 })); flower(side, [-0.008, y, z0 + 0.09], 0.03, [-1, 0, 0], M.brass, undefined, 5); } b.place(side, s > 0 ? 2 : 0, [s * (hx + 0.004), 0]);
  }
  gold.push([[0, -hy, z0 + ridge + 0.002], [0, hy, z0 + ridge + 0.002]]); for (const line of gold) tube(b, line, () => 0.0085, M.brass, 6); for (let i = 0; i < b.verts.length; i++) if (b.mats[i] === M.brass) b.verts[i].wear = 0.3;
}
/** The chest for the bones: a small church of gold, with enamel on its walls and leaves along its ridge. */
function coffer(b: Builder, p: Plan, z0: number) {
  const hy = 0.7, hx = 0.25, wall = 0.4, ridge = 0.74, long = new Builder(), from = b.verts.length, tilt = unit([ridge - wall, 0, hx]); retable(p, long, hy, z0 + 0.05, z0 + wall); const short = new Builder(); retable(p, short, hx, z0 + 0.05, z0 + wall, 2);
  for (const e of [0, 1]) { const s = e ? 1 : -1; b.place(long, e * 2, [s * (hx - 0.05), 0]); b.place(short, 1 + e * 2, [0, s * (hy - 0.05)]);
    b.grid(85, 21, M.brass, (i, j) => { const u = i / 4, v = j / 4, k = (q: number) => Math.sin(q * Math.PI), h = 0.006 * Math.abs(k(u + v) * k(u - v)), q = j / 20; return { p: [s * (lerp(hx + 0.03, 0.004, q) + tilt[0] * h), lerp(-hy - 0.02, hy + 0.02, i / 84), z0 + lerp(wall - 0.02, ridge, q) + tilt[2] * h], n: unit([s * tilt[0], 0.3 * k(2 * u) * k(2 * v), tilt[2]]), u: 0, v: 0, open: 0.7 + 50 * h }; });
    const gable = new Builder(), w = hx + 0.02; gable.grid(3, 2, M.brass, (i, j) => ({ p: [0, (i - 1) * w, z0 + (j && i === 1 ? ridge : wall - 0.02)], n: [-1, 0, 0], u: 0, v: 0, open: 0.9 })); follow(gable, scaled(SLIM, 0.5), onWall([[-w - 0.02, z0 + wall - 0.02], [0, z0 + ridge + 0.03], [w + 0.02, z0 + wall - 0.02]], 0.012), M.brass); gable.grid(2, 33, M.limned, (i, j) => { const a = (j / 32) * 2 * Math.PI; return { p: [-0.003, Math.cos(a) * 0.075 * i, z0 + wall + 0.1 + Math.sin(a) * 0.075 * i], n: [-1, 0, 0], u: 0, v: 0, open: 1, layer: 5 }; }); follow(gable, scaled(SLIM, 0.34), onWall(ringed(0, z0 + wall + 0.1, 0.078), 0.003), M.brass); flower(gable, [-0.004, 0, z0 + wall + 0.1], 0.05, [-1, 0, 0], M.brass, undefined, 7); b.place(gable, 1 + e * 2, [0, s * (hy + 0.02)]);
  }
  frame(b, flat([[0.07, 0], [0.07, 0.025], [0.045, 0.035], [0.03, 0.05], [-0.02, 0.055]]), [0, 0, z0], hx, hy, M.brass); frame(b, flat([[0, -0.01], [0.03, 0], [0.03, 0.012], [0, 0.022]]), [0, 0, z0 + wall - 0.01], hx, hy, M.brass); for (const e of [-1, 1]) for (const f of [-1, 1]) b.turn(rounded([[0.03, 0], [0.034, 0.03], [0.02, 0.05], [0.02, wall - 0.05], [0.034, wall - 0.02], [0.03, wall], [0.036, wall + 0.03], [0.012, wall + 0.06], [0.014, wall + 0.085], [0.001, wall + 0.1]], 3), [e * (hx + 0.015), f * (hy + 0.015), z0], M.brass, 14);
  cresting(b, 0, -hy, hy, z0 + ridge - 0.005, 0.07, M.brass); for (let i = from; i < b.verts.length; i++) b.verts[i].wear = b.mats[i] === M.brass ? 0.35 : 0;
}
/** A thick candle on an iron stand, whose top is at `at`. */
function light(b: Builder, [x, y, z]: V3, low: boolean) {
  const foot = low ? 0 : FOOT - 0.012, r = low ? 0.035 : 0.021, tall = low ? 0.34 : 0.24, H = 0.045; for (const i of range(3)) { const a = (i / 3) * 2 * Math.PI + 0.5, R = low ? 0.16 : 0.13; tube(b, range(10).map((k): V3 => { const t = k / 9, q = R * (1 - t) ** 1.5 + 0.008; return [x + Math.cos(a) * q, y + Math.sin(a) * q, foot + 0.01 + 0.16 * t ** 1.6 + 0.02 * Math.sin(t * Math.PI)]; }), () => 0.009, M.iron, 8); }
  b.shaft([x, y, foot + 0.14], 0.011, z, M.iron, 10); for (const q of low ? [0.26] : [0.26, 0.62, 0.98]) b.turn(rounded([[0.011, 0], [0.024, 0.016], [0.024, 0.024], [0.011, 0.04]], 3), [x, y, foot + q], M.iron, 14); b.turn(rounded([[0.012, -0.03], [0.03, -0.018], [0.064, -0.004], [0.068, 0.012], [0.06, 0.012], [0.03, 0.002], [0.001, 0]], 3), [x, y, z], M.iron, 24);
  b.turn([[{ p: [r, 0], n: [1, 0], open: 1, along: tall }, { p: [r, tall], n: [1, 0], open: 1, along: 0 }], [{ p: [r, tall], n: [0, 1], open: 1, along: 0 }, { p: [0.0005, tall - 0.005], n: [0, 1], open: 1, along: 0 }]], [x, y, z], M.wax, 18); b.turn([range(10).map((i) => { const t = i / 9; return { p: [0.007 * Math.sin(Math.PI * t ** 0.62) ** 0.9 + 0.0002, t * H] as P2, n: [1, 0] as P2, open: 1, along: t }; })], [x, y, z + tall + 0.003], M.flame, 10);
}
