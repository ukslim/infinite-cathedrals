/**
 * Canopies over tombs. Whoever could afford one lies under a small building of their own, as tall as the arch of the arcade allows: about 1270, pairs of gables on marble
 * shafts under a stone roof, after Bishop Bridport's at Salisbury; about 1330, one steep gable on each side with leaves up its edges; about 1450, a flat top with a row of
 * little canopies, and fans inside. Each is made of two long sides and two ends, drawn against the plane x = 0 like everything in `tabernacle.ts`, then set round the chest.
 */
import type { V3 } from '../capital';
import { BARE, Builder, crownOf, fourCentred, lerp, M, onArch, unit, type Arch } from '../geometry/mesh';
import { box, circle, cut, join, once, trace } from '../geometry/profile';
import { frame, heater, tube } from './memorials';
import { foiled, pointed, trefoil } from './parts';
import { SLIM, TRACERY } from './profiles';
import { buttress, canopy, cresting, cusped, dress, finial, flat, flower, follow, onWall, pinnacle, rounded, scaled } from './tabernacle';
import { fanRise } from './vaults';

export type Canopied = 'gables' | 'gable' | 'cage';
type P2 = [number, number];
/** The room inside, from its middle; how thick its sides are; and the height of the step it stands on. */
export const ROOM = { hx: 0.63, hy: 1.17, thick: 0.14, step: 0.11 };
const { hx: HX, hy: HY, thick: T, step: FOOT } = ROOM, LONG = HY + T, SHORT = HX + T;
/** How far the step comes forward: under the buttresses, and a little more. */
const EDGE = 0.22;
/** Half its length and half its width, step and all, and how high its solid part goes. */
export const SIZE = { half: LONG + EDGE, wide: SHORT + EDGE, solid: { gables: 2.8, gable: 3.05, cage: 3.5 } };

/** The edge of an opening, from one face of a side through to the other: a roll at each corner, with a hollow either side of it. */
export const THROUGH = once(() => trace(join(cut(box(0, 0, T, 1), circle(0.056, 0, 0.022), circle(0, 0.056, 0.022), circle(T - 0.056, 0, 0.022), circle(T, 0.056, 0.022)), circle(0.022, 0.022, 0.025), circle(T - 0.022, 0.022, 0.025)), -0.03, -0.03, T + 0.03, 0.078, 0.003, 0.0004)), /** How far that moulding spreads over the wall. */ OUT = 0.074;
/** One side: a wall with arches in it, both of its faces, from `z0` up to `top`. */
export function pierced(b: Builder, L: number, z0: number, top: number, arches: { y: number; arch: Arch }[], legs: boolean) {
  const holes = arches.map((q) => ({ ...q, out: OUT, sill: z0 })); b.wall(0, -1, -L, L, z0, top, holes, M.dressed); b.wall(T, 1, -L, L, z0, top, holes, M.dressed);
  for (const { y, arch } of arches) b.arch(THROUGH(), arch, 0, 1, y, M.dressed, legs ? z0 : undefined);
}
/** A gable on a side: what of it rises over the wall, its moulded edges with leaves up them, and a flower on its point. */
export function gabled(b: Builder, y: number, half: number, from: number, tip: number, top: number, leaf: number, count: number) {
  const w = (half * (tip - top)) / (tip - from), line = onWall([[y - half, from], [y, tip], [y + half, from]], 0.022);
  if (w > 0) for (const [x, n] of [[0, -1], [T * 0.7, 1]]) b.grid(3, 2, M.dressed, (i, j) => ({ p: [x, y + (i - 1) * w, j && i === 1 ? tip : top - 0.01], n: [n, 0, 0], u: 0, v: 0, open: 0.95 }));
  if (w > 0) for (const s of [-1, 1]) b.grid(2, 2, M.dressed, (i, j) => ({ p: [j ? T * 0.7 : 0, y + (i ? 0 : s * w), i ? tip : top], n: unit([0, s * (tip - from), half]), u: 0, v: 0, open: 0.95 }));
  follow(b, scaled(SLIM, 1.0), line); dress(b, line, leaf, count, leaf * 0.95); for (const s of [-1, 1]) flower(b, [-0.03, y + s * (half - 0.005), from - 0.005], 0.06, [-1, 0, 0], M.dressed, undefined, 5);
}
/** A slender shaft of marble with its base and capital. */
function post(b: Builder, x: number, y: number, r: number, z1: number, m = M.marble as typeof M.marble | typeof M.dressed) {
  b.turn(rounded([[r + 0.045, 0], [r + 0.05, 0.02], [r + 0.03, 0.045], [r + 0.012, 0.055], [r + 0.022, 0.075], [r, 0.095]], 3), [x, y, FOOT], M.marble, 16); b.shaft([x, y, FOOT + 0.05], r, z1 - 0.13, m, 14);
  b.turn(rounded([[r, -0.16], [r + 0.014, -0.15], [r + 0.003, -0.138], [r * 1.05, -0.11], [r * 1.35 + 0.012, -0.06], [r * 1.5 + 0.026, -0.045]], 3), [x, y, z1], M.dressed, 16); b.turn(rounded([[r * 1.5 + 0.026, -0.046], [r * 1.5 + 0.034, -0.028], [r * 1.5 + 0.026, -0.008], [0.001, 0]], 2), [x, y, z1], M.marble, 16);
}
/** A shield, its middle at `y`, `z`. */
export function coat(b: Builder, y: number, z: number, half: number, layer: number) {
  b.grid(15, 9, M.painted, (k, j) => { const v = k / 14, w = half * heater(v), s = (j / 4 - 1) * w, edge = j === 0 || j === 8 || k === 0 || k === 14; return { p: [edge ? -0.002 : -half * 0.3 * (1 - (s / half) ** 2 * 0.8), y + s, z + half * 1.265 - v * half * 2.53], n: unit([-1, (s / half) * 0.3, 0.08 - v * 0.15]), u: 0.5 - (s / half) * 0.5, v, open: 0.95, layer }; });
}

/** The vault, seen from below by whoever bends down to read a face: as many bays along it as `n`, groined, or with fans at every corner. */
export function overhead(b: Builder, n: number, spring: number, rise: number, fans: boolean, /** Half the width and half the length of the room. */ HX = ROOM.hx, HY = ROOM.hy) {
  const fine = HX > 1 ? 2 : 1, h = HY / n, line = (pts: V3[], r: number) => tube(b, pts, () => r, M.dressed, 6);
  for (let k = 0; k < n; k++) {
    const mid = -HY + (2 * k + 1) * h, up = (s: number, t: number) => (fans ? spring + rise * fanRise(Math.min(1, Math.hypot(1 - Math.abs(s), (1 - Math.abs(t)) * (h / HX)) / 0.98)) : spring + rise * Math.sqrt(Math.max(0, 1 - Math.min(Math.abs(s), Math.abs(t)) ** 2))), at = (s: number, t: number, lift = 0): V3 => [s * HX, mid + t * h, up(s, t) + lift], e = 0.01;
    const normal = (s: number, t: number): V3 => { const dx = (up(s + e, t) - up(s - e, t)) / (2 * e * HX), dy = (up(s, t + e) - up(s, t - e)) / (2 * e * h); return unit([dx, dy, -1]); };
    // Four webs that meet along the diagonals, so that the crease between them is where a rib runs.
    for (const [q, along] of [[1, true], [-1, true], [1, false], [-1, false]] as const) b.grid(12 * fine + 1, 14 * fine + 1, M.dressed, (i, j) => { const o = i / 12 / fine, c = (j / 7 / fine - 1) * o, [s, t] = along ? [q * o, c] : [c, q * o], m = 0.995; return { p: at(s, t), n: normal(Math.max(-m, Math.min(m, s * 0.99)), Math.max(-m, Math.min(m, t * 0.99))), u: s * HX, v: t * h, open: 0.5 }; });
    const N = 12 * fine * fine, run = (f: (t: number) => [number, number], r = 0.013) => line(Array.from({ length: N + 1 }, (_, i) => at(...f(i / N), -0.006)), r * (1 + 0.5 * (fine - 1)));
    if (fans) {
      for (const s of [-1, 1]) for (const t of [-1, 1]) for (let i = 0; i <= 6; i++) { const g = (i / 6) * (Math.PI / 2), far = Math.min(1 / Math.max(1e-6, Math.cos(g)), h / HX / Math.max(1e-6, Math.sin(g)), 0.98); run((q) => [s * (1 - Math.cos(g) * q * far), t * (1 - (Math.sin(g) * q * far * HX) / h)], 0.009); }
      for (const s of [-1, 1]) for (const t of [-1, 1]) for (const r of [0.45, 0.97]) run((q) => { const g = q * (Math.PI / 2); return [s * (1 - Math.min(1, Math.cos(g) * r)), t * (1 - Math.min(1, (Math.sin(g) * r * HX) / h))]; }, 0.009);
    } else { for (const s of [-1, 1]) run((q) => [lerp(-1, 1, q), s * lerp(-1, 1, q)]); run((q) => [lerp(-1, 1, q), 0], 0.01); run((q) => [0, lerp(-1, 1, q)], 0.01); }
    for (const t of [-1, 1]) run((q) => [lerp(-1, 1, q), t * 0.995], 0.015);
    flower(b, [0, mid, up(0, 0) - 0.012], fans ? 0.07 : 0.085, [0, 0, -1]); if (fans) for (const s of [-1, 1]) { const o = mid + s * (h - HX * 0.5); for (const r of [0.2, 0.11]) line(Array.from({ length: 25 }, (_, i): V3 => { const g = (i / 24) * 2 * Math.PI, q = r * (r < 0.15 ? 1 + 0.25 * Math.cos(g * 6) : 1); return [Math.cos(g) * q, o + Math.sin(g) * q, spring + rise - 0.008]; }), 0.009); }
  }
}

/** Between the cusps and the arch the stone is filled in, and thin. */
export function web(b: Builder, line: P2[], inner: P2[]) {
  const on = (i: number): P2 => { const u = (i / (inner.length - 1)) * (line.length - 1), k = Math.min(line.length - 2, Math.floor(u)), f = u - k; return [lerp(line[k][0], line[k + 1][0], f), lerp(line[k][1], line[k + 1][1], f)]; };
  for (const [x, n] of [[0.035, -1], [T - 0.035, 1]]) b.grid(inner.length, 2, M.dressed, (i, j) => { const [y, z] = j ? inner[i] : on(i); return { p: [x, y, z], n: [n, 0, 0], u: 0, v: 0, open: 0.75 }; });
}
const SIDES: Record<Canopied, (L: number, end: boolean, coats: number[]) => Builder> = {
  gables(L, end, coats) {
    const b = new Builder(), spring = 1.66, top = SIZE.solid.gables, n = end ? 1 : 2, pitch = (2 * L - 0.1) / n, a = Math.min(0.48, pitch / 2 - 0.1), arch: Arch = { a, r: a * 1.5, spring };
    const mids = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * pitch); pierced(b, L, spring, top, mids.map((y) => ({ y, arch })), false);
    b.rect([0, -L, spring], [T, 0, 0], [0, 2 * L, 0], [0, 0, -1], M.dressed, 0.7);
    for (const y of mids) {
      // Two lights and a wheel over them, on a shaft thin enough to lift.
      const k = scaled(TRACERY, 0.36), x = T / 2, half = a / 2; for (const e of [-1, 1]) follow(b, k, pointed(y + e * half, half - 0.006, half * 1.5, spring, 7).map(([s, z]): V3 => [x, s, z])); const z = spring + a * 0.98, r = a * 0.36; follow(b, k, Array.from({ length: 29 }, (_, i): V3 => { const t = (i / 28) * 2 * Math.PI; return [x, y + Math.cos(t) * r, z + Math.sin(t) * r]; })); follow(b, scaled(TRACERY, 0.24), foiled([y, z], r, 4, Math.PI / 4).map(([s, q]): V3 => [x, s, q])); post(b, x, y, 0.017, spring);
      gabled(b, y, pitch / 2 - 0.035, spring + 0.2, top + 0.3, top, 0.085, 6); coat(b, y, crownOf(arch) + 0.31, 0.06, coats[end ? 1 : y > 0 ? 2 : 0]);
      for (const e of [-1, 1]) { const s = y + e * pitch * 0.36; for (const [dy, zz, q] of [[0, top - 0.13, 0.06], [-e * 0.11, top - 0.1, 0.035], [e * 0.045, top - 0.28, 0.045]]) flower(b, [0.002, s + dy, zz], q, [-1, 0, 0]); }
    }
    for (const e of [-1, 1]) if (!end) post(b, T / 2, e * (L - T / 2), 0.03, spring);
    for (const y of n > 1 ? [-pitch / 2 - a - 0.035, 0, pitch / 2 + a + 0.035] : [-a - 0.035, a + 0.035]) { post(b, T / 2, y, 0.034, spring); for (const x of [0.012, T - 0.012]) if (Math.abs(y) < 0.3 && !end) for (const e of [-1, 1]) post(b, x, y + e * 0.03, 0.016, spring, M.dressed); }
    b.run(flat([[0, -0.05], [0.03, -0.02], [0.05, 0.02], [0.05, 0.05], [-0.06, 0.07]]), [0, -L - 0.02, top - 0.02], [0, L + 0.02, top - 0.02], [-1, 0, 0], [0, 0, 1]);
    return b;
  },
  gable(L, end, coats) {
    const b = new Builder(), top = SIZE.solid.gable, a = L - 0.2, arch: Arch = { a, r: end ? a * 1.75 : a * 1.06, spring: end ? 1.86 : 1.72 }, crown = crownOf(arch), line = pointed(0, a, arch.r, arch.spring, 12);
    pierced(b, L, FOOT, top, [{ y: 0, arch }], true);
    const inner = cusped(line, a * (end ? 0.3 : 0.24)); for (const x of [0.03, T - 0.03]) follow(b, scaled(SLIM, 0.6), inner.map(([y, z]): V3 => [x, y, z])); if (!end) for (const k of [9, 19, 41, 51]) flower(b, [0.0, ...inner[k]], 0.038, [-1, 0, 0]);
    // Between the cusps and the arch the stone is filled in, and thin.
    web(b, line, inner);
    const tip = end ? 3.5 : 4.2, from = arch.spring + 0.22; gabled(b, 0, L - 0.11, from, tip, top, end ? 0.085 : 0.12, end ? 6 : 9);
    // In the gable, a wheel with a shield in it. Over the haunches, flowers.
    const r = end ? 0.13 : 0.23, mid = lerp(crown, tip, end ? 0.34 : 0.3); follow(b, scaled(SLIM, 0.6), onWall(Array.from({ length: 41 }, (_, i): P2 => { const t = (i / 40) * 2 * Math.PI; return [Math.cos(t) * r, mid + Math.sin(t) * r]; }), 0.004)); follow(b, scaled(SLIM, 0.5), onWall(foiled([0, mid], r, end ? 3 : 5), 0.002)); coat(b, 0, mid, r * 0.36, coats[end ? 1 : 0]);
    const slope = (L - 0.11) / (tip - from), step = 0.105; for (let j = 0; j < 14; j++) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const y = L - 0.1 - i * step, z = top - 0.085 - j * step; if (y > (tip - z) * slope + 0.1) flower(b, [0.003, s * y, z], 0.044, [-1, 0, 0], M.dressed, undefined, 4); }
    b.run(flat([[0, -0.03], [0.025, 0], [0.025, 0.03], [-0.02, 0.05]]), [0, -L, top - 0.02], [0, L, top - 0.02], [-1, 0, 0], [0, 0, 1]);
    for (const s of [-1, 1]) buttress(b, s * (L - 0.05), FOOT, [1.0, 2.2], top - 0.05, end ? top + 0.5 : top + 0.85);
    return b;
  },
  cage(L, end, coats) {
    const b = new Builder(), top = SIZE.solid.cage, a = L - 0.19, arch = end ? fourCentred(a, 2.02) : fourCentred(a, 1.98, a * 0.5, 1.0, a * 2.5), crown = crownOf(arch), low = Math.max(crown + 0.14, 2.62);
    pierced(b, L, FOOT, top, [{ y: 0, arch }], true);
    // A square label round the arch, with a foiled wheel and a shield in each corner.
    const w = L - 0.1; follow(b, scaled(SLIM, 0.7), onWall([[-w, FOOT + 0.35], [-w, low - 0.04], [w, low - 0.04], [w, FOOT + 0.35]], 0.012)); const r = end ? 0.095 : 0.14; for (const s of [-1, 1]) { const y = s * (w - r - 0.035), z = low - 0.07 - r; follow(b, scaled(SLIM, 0.42), onWall(foiled([y, z], r * 1.08, 4, Math.PI / 4))); coat(b, y, z, r * 0.38, coats[s > 0 ? 2 : 3]); }
    for (const s of [-1, 1]) for (const [z0, z1] of [[FOOT + 0.3, 1.02], [1.1, 1.96]]) follow(b, scaled(SLIM, 0.3), onWall([[s * (L - 0.05) - 0.036, z0], ...trefoil(s * (L - 0.05), 0.036, z1 - 0.06), [s * (L - 0.05) + 0.036, z0], [s * (L - 0.05) - 0.036, z0]], 0.004));
    const half = Array.from({ length: 13 }, (_, i) => onArch(arch, i / 12)), line: P2[] = [...half.map(({ y, z }): P2 => [-y, arch.spring + z]), ...half.slice(0, -1).reverse().map(({ y, z }): P2 => [y, arch.spring + z])], inner = cusped(line, a * 0.17); for (const x of [0.03, T - 0.03]) follow(b, scaled(SLIM, 0.5), inner.map(([y, z]): V3 => [x, y, z])); web(b, line, inner);
    // The row of canopies, each over a space for a figure that is no longer there, and leaves along the top.
    const n = end ? 2 : 3, pitch = (2 * L) / n, R = pitch / 2 / 1.1, tab = canopy(R, false), z = low + 0.1; for (let i = 0; i < n; i++) b.place(tab, 0, [-0.004, -L + (i + 0.5) * pitch, z], R); for (let i = 0; i <= n; i++) pinnacle(b, [-0.02, -L + i * pitch, low], 0.03, top - low - 0.08, 0.34, M.dressed, 4);
    b.run(flat([[0, -0.05], [0.05, -0.015], [0.05, 0.03], [0, 0.06]]), [0, -L, low], [0, L, low], [-1, 0, 0], [0, 0, 1]); b.run(flat([[0, -0.06], [0.055, -0.02], [0.055, 0.04], [-0.05, 0.07]]), [0, -L - 0.03, top - 0.05], [0, L + 0.03, top - 0.05], [-1, 0, 0], [0, 0, 1]); cresting(b, 0.0, -L, L, top, 0.13);
    return b;
  },
};

/** A canopy about the origin, for the chest that stands there. `coats` are the pictures of the arms on it. */
export function grand(b: Builder, kind: Canopied, coats: number[]) {
  const long = SIDES[kind](LONG, false, coats), short = SIDES[kind](SHORT, true, coats), top = SIZE.solid[kind]; for (const q of [long, short]) q.verts.forEach((v, i) => { if (q.mats[i] === M.limned) v.layer = BARE; });
  for (const s of [0, 1]) { b.place(long, s * 2, [s ? SHORT : -SHORT, 0]); b.place(short, 1 + s * 2, [0, s ? LONG : -LONG]); }
  frame(b, flat([[EDGE, 0], [EDGE, FOOT - 0.03], [EDGE - 0.03, FOOT], [-0.3, FOOT]]), [0, 0, 0], SHORT, LONG, M.dressed, 0.4); b.rect([-HX, -HY, FOOT - 0.002], [2 * HX, 0, 0], [0, 2 * HY, 0], [0, 0, 1], M.dressed, 0.6);
  if (kind === 'gables') {
    overhead(b, 2, 1.72, 0.62, false);
    // A stone roof with rolls along it, and a tall flower at each end of its ridge and in the middle.
    const ridge = top + 0.42, W = SHORT + 0.05, E = LONG + 0.03, tilt = unit([ridge - top, 0, W]); for (const s of [-1, 1]) { b.grid(2, 2, M.dressed, (i, j) => ({ p: [s * (i ? 0 : W), (j ? 1 : -1) * E, i ? ridge : top], n: [s * tilt[0], 0, tilt[2]], u: 0, v: 0, open: 1 })); for (let k = 1; k < 5; k++) { const t = k / 5; tube(b, [[s * W * t, -E, lerp(ridge, top, t)], [s * W * t, E, lerp(ridge, top, t)]], () => 0.02, M.dressed, 8); } b.grid(3, 2, M.dressed, (i, j) => ({ p: [(i - 1) * W, s * E, j && i === 1 ? ridge : top - 0.005], n: [0, s, 0], u: 0, v: 0, open: 1 })); }
    tube(b, [[0, -E, ridge], [0, E, ridge]], () => 0.034, M.dressed, 10); for (const y of [-E + 0.05, 0, E - 0.05]) finial(b, [0, y, ridge + 0.04], 0.13);
  } else { if (kind === 'cage') overhead(b, 1, 1.98, 0.72, true); else overhead(b, 1, 1.76, 1.26, false); b.rect([-SHORT, -LONG, top], [2 * SHORT, 0, 0], [0, 2 * LONG, 0], [0, 0, 1], M.dressed); }
}
