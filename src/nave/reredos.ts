/**
 * What may stand behind and over the high altar in place of the medieval wall of niches (`altar.ts`), which most buildings lost: a canopy of stone on four marble columns, as the
 * Victorians built at Peterborough; curtains between gilded posts with angels on them, as they were liked about 1900 to 1935; or oak columns under a pediment, of about 1700.
 * Built like the altar itself: against a wall at x = 0 that faces -x, with y along it.
 */
import type { V3 } from '../capital';
import { type Arch, Builder, lerp, M, unit, type Material } from '../geometry/mesh';
import { stream } from '../rng';
import { ALTAR } from './choir';
import { coat, gabled, overhead, pierced, ROOM, web } from './grand';
import { tube } from './memorials';
import { foiled, pointed } from './parts';
import type { Plan } from './plan';
import { SLIM, string } from './profiles';
import { designOf, gildedCross } from './rood';
import { lights } from './stalls';
import { stand } from './statue';
import { cresting, crocket, cusped, flat, flower, follow, onWall, pinnacle, scaled } from './tabernacle';
import { around, clad, classicalColumn, fronton, knob, spun, swag } from './throne';

type P2 = [number, number];
const { half: W, deep: D, steps, table } = ALTAR, TAU = 2 * Math.PI, range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Top of the steps, top of the table, and how high the wall behind goes. */
const FOOT = steps * 0.15, TABLE = FOOT + table.high, WALL = ALTAR.low;
const moulding = (b: Builder, y0: number, y1: number, z: number, k = 0.6, x = 0) => b.run(string.map((q) => q.map((v) => ({ ...v, p: [v.p[0] * k, v.p[1] * k] as P2 }))), [x, y0, z], [x, y1, z], [-1, 0, 0], [0, 0, 1]);

/** The sides, the top and the back of a wall behind the altar, `top` high. Whoever goes round to look finds plain panels. */
export function rear(b: Builder, top: number) {
  const own = new Builder(), h = Math.min(3.4, top - 1.0), ogee = (w: number): P2[] => range(13).map((i) => { const q = (i / 12) * 2 - 1, a = 1 - Math.abs(q); return [q * w, 0.75 * (a < 0.5 ? 1.5 * a : 0.75 + 0.5 * (a - 0.5) ** 2 * 2)]; }); own.rect([0, -W, 0], [0, 2 * W, 0], [0, 0, top], [-1, 0, 0], M.ashlar);
  for (let i = 0; i < 6; i++) { const w = (2 * W) / 6, y = -W + (i + 0.5) * w; follow(own, scaled(SLIM, 0.6), onWall([[y - w * 0.44, 0.5], [y - w * 0.44, h - 0.35], ...ogee(w * 0.44).map(([q, v]): P2 => [y + q, h - 0.35 + v]), [y + w * 0.44, 0.5], [y - w * 0.44, 0.5]])); }
  b.place(own, 2, [D, 0]); b.rect([0, -W, top], [D, 0, 0], [0, 2 * W, 0], [0, 0, 1], M.dressed); for (const s of [-1, 1]) b.rect([0, s * W, 0], [D, 0, 0], [0, 0, top], [0, s, 0], M.dressed);
}
/** A low stone screen, panelled all along. */
function screen(b: Builder) {
  b.rect([0, -W, 0], [0, 2 * W, 0], [0, 0, WALL], [-1, 0, 0], M.dressed); moulding(b, -W, W, 0.5, 0.7); moulding(b, -W, W, WALL, 0.9); cresting(b, -0.02, -W + 0.03, W - 0.03, WALL + 0.08, 0.14);
  lights(b, -W + 0.12, W - 0.12, 0.56, WALL - 0.56, 14, 0.62, 0); moulding(b, -W, W, WALL - 0.5, 0.6); rear(b, WALL);
  for (let i = 0; i < 28; i++) { const y = -W + 0.12 + ((i + 0.5) / 28) * (2 * W - 0.24), z = WALL - 0.26; follow(b, scaled(SLIM, 0.4), onWall(foiled([y, z], 0.125, 4, Math.PI / 4), 0.002)); flower(b, [-0.004, y, z], 0.05, [-1, 0, 0]); }
}
/** Cloth gathered on a rail from one point of the floor to another, with deep folds. */
function gathered(b: Builder, [x0, y0]: P2, [x1, y1]: P2, z0: number, z1: number, layer: number, folds: number, deep: number) {
  const long = Math.hypot(x1 - x0, y1 - y0), d: P2 = [(x1 - x0) / long, (y1 - y0) / long], n: P2 = [-d[1], d[0]], N = folds * 12;
  const off = (t: number, v: number) => deep * lerp(1, 0.55, v) * (Math.sin(t * folds * TAU) + 0.25 * Math.sin(t * folds * 2.37 * TAU + 1)), at = (t: number, v: number): V3 => { const o = off(t, v), slip = 0.35 * deep * Math.sin(2 * t * folds * TAU); return [x0 + d[0] * (t * long + slip) + n[0] * o, y0 + d[1] * (t * long + slip) + n[1] * o, lerp(z0, z1, v)]; };
  for (const s of [1, -1]) b.grid(N + 1, 7, M.cloth, (i, j) => { const t = i / N, v = j / 6, e = 0.002, a = at(t - e, v), c = at(t + e, v), l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, m: V3 = [(-(c[1] - a[1]) / l) * s, ((c[0] - a[0]) / l) * s, 0], p = at(t, v); return { p: [p[0] + m[0] * 0.002, p[1] + m[1] * 0.002, p[2]], n: m, u: t * long * 1.5, v: p[2] - z0, open: 0.55 + 0.4 * (0.5 + 0.5 * s * Math.sin(t * folds * TAU)), layer }; });
}
/** Two wings on somebody `h` tall who stands at `at` and looks along -x. */
function wings(b: Builder, [x, y, z]: V3, h: number, m: Material) {
  const fore: P2[] = [[0.05, 0.8], [0.13, 0.98], [0.24, 1.06], [0.33, 0.96], [0.36, 0.72], [0.31, 0.32]], aft: P2[] = [[0.04, 0.72], [0.08, 0.72], [0.12, 0.64], [0.15, 0.52], [0.19, 0.38], [0.3, 0.31]];
  const along = (l: P2[], t: number): P2 => { const u = t * (l.length - 1), k = Math.min(l.length - 2, Math.floor(u)), f = u - k; return [lerp(l[k][0], l[k + 1][0], f), lerp(l[k][1], l[k + 1][1], f)]; };
  for (const s of [-1, 1]) for (const e of [-1, 1]) b.grid(41, 9, m, (i, j) => { const t = i / 40, v = j / 8, [a0, a1] = along(fore, t), [c0, c1] = along(aft, t), cut = 1 - 0.13 * Math.abs(Math.sin(t * 12 * Math.PI)) * v, ridge = 0.5 * Math.cos(t * 24 * Math.PI) * v, q = v * cut; return { p: [x + h * (0.1 + 0.07 * Math.sin(t * Math.PI) - 0.05 * v) + e * 0.006, y + s * h * lerp(a0, c0, q), z + h * lerp(a1, c1, q)], n: unit([e, s * (0.3 + ridge) * e, ridge * e]), u: 0, v: 0, open: 0.9 }; });
}
/** The cross over the altar, `high` metres tall, standing at x, z. */
function cross(p: Plan, b: Builder, x: number, z: number, high: number) { const own = new Builder(), tall = designOf(stream(p.salt, 'altar', 'cross')).high; gildedCross(own, stream(p.salt, 'altar', 'cross'), [0, 0, 0]); b.place(own, 3, [x, 0, z], high / tall); }

/** Curtains on three sides of the altar, hung between four gilded posts. An angel stands on each. */
function riddels(p: Plan, b: Builder, board: Board) {
  screen(b); const g = stream(p.salt, 'altar', 'riddels'), hue = g.pick([0, 1, 1, 2]), y0 = 1.66, near = -0.13, far = -1.42, top = 3.3, rail = top - 0.16;
  for (const s of [-1, 1]) for (const x of [near, far]) {
    const at: V3 = [x, s * y0, FOOT]; b.turn(flat([[0.095, 0], [0.095, 0.05], [0.07, 0.07], [0.07, 0.13], [0.05, 0.16]]), at, M.brass, 0, 8); b.turn(flat([[0.034, 0.14], [0.034, top - FOOT]]), at, M.brass, 0, 8);
    for (const z of [0.95, 1.85]) spun(b, [x, s * y0, FOOT + z], [[0.034, -0.05], [0.05, -0.03], [0.058, 0], [0.05, 0.03], [0.034, 0.05]], M.brass, 16);
    spun(b, [x, s * y0, top], [[0.034, -0.1], [0.045, -0.085], [0.04, -0.06], [0.085, 0.01], [0.1, 0.02], [0.1, 0.045], [0.001, 0.05]], M.brass, 16); for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + TAU / 8; crocket(b, [x + Math.cos(a) * 0.045, s * y0 + Math.sin(a) * 0.045, top - 0.05], [Math.cos(a), Math.sin(a), 0], [0, 0, 1], 0.05, M.brass, 6); }
    const h = 0.56, own = new Builder(); stand(own, stream(p.salt, 'altar', 'angel', s, x === near ? 0 : 1), 'John', [0, 0, 0], h, 0.4, M.brass, 0.1); wings(own, [0, 0, 0], h * 0.97, M.brass); b.place(own, 0, [x, s * y0, top + 0.05]);
  }
  const bar = (a: V3, c: V3) => tube(b, [a, c], () => 0.011, M.brass, 8); bar([near, -y0, rail], [near, y0, rail]);
  for (const s of [-1, 1]) { bar([near, s * y0, rail], [far, s * y0, rail]); gathered(b, [near - 0.05, s * y0], [far + 0.05, s * y0], FOOT + 0.025, rail + 0.02, hue, 11, 0.034); }
  gathered(b, [near + 0.06, -y0 + 0.03], [near + 0.06, y0 - 0.03], FOOT + 0.05, rail + 0.02, hue, 26, 0.024);
  const from = b.verts.length; board(b, 1.28, TABLE + 0.05, TABLE + 0.72); for (let i = from; i < b.verts.length; i++) b.verts[i].p[0] -= 0.13; cross(p, b, near - 0.02, TABLE + 0.72, 0.9);
}

/** A vaulted canopy on four columns, over the altar and not behind it. */
function ciborium(p: Plan, b: Builder, board: Board) {
  screen(b); const g = stream(p.salt, 'altar', 'canopy'), k = 1.7, mid = -0.97, dx = 0.775, dy = 1.98, up = 3.75, foot = 0.3, T = ROOM.thick, body = g.pick([M.dressed, M.alabaster, M.alabaster]), wound = g.chance(0.5), R = 0.115;
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    const x = mid + s * dx, y = e * dy; b.block([x - 0.18, y - 0.18, foot], [x + 0.18, y + 0.18, foot + 0.13], body); spun(b, [x, y, foot + 0.13], [[0.165, 0], [0.172, 0.025], [0.15, 0.05], [0.128, 0.065], [0.14, 0.09], [0.128, 0.115], [R, 0.13]], body, 32); b.shaft([x, y, foot + 0.24], R, up - 0.36, M.marble, 32);
    if (wound) for (const q of [0, 0.5]) tube(b, range(121).map((i): V3 => { const t = i / 120, a = (t * 4 + q) * TAU; return [x + Math.cos(a) * (R + 0.001), y + Math.sin(a) * (R + 0.001), lerp(foot + 0.34, up - 0.46, t)]; }), () => 0.0085, M.brass, 6);
    spun(b, [x, y, up - 0.4], [[R, 0], [R + 0.018, 0.02], [R, 0.04]], M.brass, 32); spun(b, [x, y, up - 0.38], [[R - 0.005, 0.03], [R, 0.16], [0.15, 0.27], [0.185, 0.31]], body, 24); b.block([x - 0.185, y - 0.185, up - 0.075], [x + 0.185, y + 0.185, up + 0.004], body);
    for (const [row, n] of [[0, 8], [1, 8]]) for (let i = 0; i < n; i++) { const a = ((i + row / 2) / n) * TAU; crocket(b, [x + Math.cos(a) * R * 0.96, y + Math.sin(a) * R * 0.96, up - 0.33 + row * 0.11], [Math.cos(a), Math.sin(a), 0], [0, 0, 1], row ? 0.125 : 0.105, M.brass, 8); }
  }
  const own = new Builder(), SHORT = dx / k + T / 2, LONG = dy / k + T / 2, top = 1.34, coats = [0, 1, 2, 3].map((i) => (i + g.int(0, 3)) % 4);
  const side = (L: number, end: boolean) => {
    const o = new Builder(), a = L - 0.17, arch: Arch = { a, r: a * (end ? 2.2 : 1.06), spring: 0 }, line = pointed(0, a, arch.r, 0, 14), crown = line[14][1], inner = cusped(line, a * (end ? 0.3 : 0.22)), tip = end ? 2.0 : 2.45;
    pierced(o, L, 0, top, [{ y: 0, arch }], false); for (const s of [-1, 1]) o.rect([0, s > 0 ? a - 0.01 : -L, 0], [T, 0, 0], [0, L - a + 0.01, 0], [0, 0, -1], M.dressed, 0.8);
    for (const x of [0.03, T - 0.03]) follow(o, scaled(SLIM, 0.6), inner.map(([y, z]): V3 => [x, y, z]), x < 0.05 ? M.brass : M.dressed); web(o, line, inner); gabled(o, 0, L - 0.1, end ? 0.3 : 0.22, tip, top, end ? 0.085 : 0.11, end ? 5 : 9);
    const z = lerp(crown, tip, end ? 0.42 : 0.36), r = end ? 0.11 : 0.23; follow(o, scaled(SLIM, 0.6), onWall(range(41).map((i): P2 => [Math.cos((i / 40) * TAU) * r, z + Math.sin((i / 40) * TAU) * r]), 0.004)); follow(o, scaled(SLIM, 0.5), onWall(foiled([0, z], r, end ? 4 : 6), 0.002)); if (end) flower(o, [-0.01, 0, z], 0.06, [-1, 0, 0], M.brass); else coat(o, 0, z, r * 0.36, coats[0]);
    if (!end) for (const s of [-1, 1]) { const q: P2 = [s * (L - 0.27), top - 0.27]; follow(o, scaled(SLIM, 0.5), onWall(foiled(q, 0.15, 4, Math.PI / 4), 0.002)); flower(o, [-0.005, ...q], 0.06, [-1, 0, 0], M.brass); }
    o.run(flat([[0, -0.03], [0.025, 0], [0.025, 0.03], [-0.02, 0.05]]), [0, -L, top - 0.02], [0, L, top - 0.02], [-1, 0, 0], [0, 0, 1]); return o;
  };
  const long = side(LONG, false), short = side(SHORT, true); for (const s of [0, 1]) { own.place(long, s * 2, [s ? SHORT : -SHORT, 0]); own.place(short, 1 + s * 2, [0, s ? LONG : -LONG]); }
  // Blue and gold inside, with gilded ribs.
  const sky = new Builder(); overhead(sky, 1, 0.03, 1.1, false, SHORT - T, LONG - T); sky.verts.forEach((v, i) => { if (v.u || v.v) { sky.mats[i] = M.starred; v.u = v.p[1] * k + 3; v.v = v.p[0] * k + 3; v.open = 0.8; } else sky.mats[i] = M.brass; }); own.append(sky);
  own.rect([-SHORT, -LONG, top], [2 * SHORT, 0, 0], [0, 2 * LONG, 0], [0, 0, 1], M.dressed); for (const s of [-1, 1]) for (const e of [-1, 1]) pinnacle(own, [s * (SHORT - 0.07), e * (LONG - 0.07), 0.9], 0.065, 0.75, 0.75);
  pinnacle(own, [0, 0, top], 0.15, 0.75, 1.5, M.dressed, 8); for (const s of [-1, 1]) pinnacle(own, [0, s * 0.42, top], 0.07, 0.6, 0.7);
  for (let i = 0; i < own.verts.length; i++) if (own.mats[i] === M.dressed) own.mats[i] = body; b.place(own, 0, [mid, 0, up], k);
  board(b, 1.34, TABLE + 0.08, TABLE + 0.8); cross(p, b, 0.0 - 0.06, TABLE + 0.8, 1.05);
}

/** A branch of palm lying on the wall, with leaves to both sides that get shorter towards its tip. */
function branch(b: Builder, line: P2[], long: number, m: Material) {
  const at = onWall(line, -0.03), n = line.length - 1; tube(b, at, (t) => 0.014 * (1 - 0.7 * t), m, 6);
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const [y, z] = line[i], d = [line[i + 1][0] - y, line[i + 1][1] - z], l = Math.hypot(d[0], d[1]), t = i / n, a = Math.atan2(d[1], d[0]) + s * 0.55, L = long * lerp(1, 0.45, t) * (0.75 + 0.25 * Math.min(1, i / 3)), c = Math.cos(a), e = Math.sin(a), w = Math.min(0.03, l * 0.36);
    b.grid(9, 7, m, (k, j) => { const q = k / 8, v = (j / 6) * 2 - 1, h = w * Math.sin(Math.PI * Math.min(1, 0.06 + q * 0.94)) ** 0.7, out = 0.02 + 0.03 * Math.sin(q * 2.4) + 0.012 * (1 - Math.abs(v)); return { p: [-out, y + c * q * L - e * v * h, z + e * q * L + c * v * h], n: unit([-1, -e * v * 0.9, c * v * 0.9]), u: 0, v: 0, open: 0.9 }; }); }
}
/** Oak, with columns, a pediment, and the sun in the middle where the saints used to be. */
function classical(p: Plan, b: Builder) {
  const g = stream(p.salt, 'altar', 'columns'), o = new Builder(), C = 2.12, base = TABLE + 0.1, cap = 4.5, top = cap + 0.52, crown = g.pick(['pediment', 'round', 'swans', 'swans'] as const), kind = g.pick(['plain', 'fluted', 'fluted', 'twisted'] as const), order = g.pick(['corinthian', 'corinthian', 'ionic'] as const), gilt = M.brass;
  const level = (f: () => void) => { const from = o.verts.length; f(); for (let i = from; i < o.verts.length; i++) o.verts[i].layer = 1; }, line = (pts: P2[], k: number, x = 0, m: Material = M.dressed) => follow(o, scaled(SLIM, k), pts.map(([y, z]): V3 => [x, y, z]), m), framed = (l: number, r: number, z0: number, z1: number, k = 0.7, x = 0, m: Material = M.dressed) => line([[l, z0], [l, z1], [r, z1], [r, z0], [l, z0]], k, x, m);
  // Panelling to both sides, in two heights, with a cornice and an urn at each end.
  o.rect([0, -W, 0], [0, 2 * W, 0], [0, 0, WALL], [-1, 0, 0], M.dressed);
  for (const s of [-1, 1]) {
    const n = 2, wide = (W - C - 0.1) / n; for (let i = 0; i < n; i++) { const l = s > 0 ? C + 0.05 + i * wide : -C - 0.05 - (i + 1) * wide, r = l + wide; for (const [z0, z1] of [[0.25, 1.1], [1.35, WALL - 0.42]]) { framed(l + 0.07, r - 0.07, z0, z1); o.rect([-0.028, l + 0.17, z0 + 0.1], [0, wide - 0.34, 0], [0, 0, z1 - z0 - 0.2], [-1, 0, 0], M.dressed); framed(l + 0.17, r - 0.17, z0 + 0.1, z1 - 0.1, 0.35, -0.014, gilt); } swag(o, g, l + 0.16, r - 0.16, WALL - 0.3, 0.1, 0.022, 0, gilt); }
    level(() => { const [l, r] = s > 0 ? [C - 0.02, W] : [-W, -C + 0.02]; o.run(flat([[0, -0.12], [0.03, -0.1], [0.035, -0.05], [0.1, -0.02], [0.12, 0.03], [0.15, 0.06], [0.15, 0.08], [0, 0.09]]), [0, l, WALL - 0.05], [0, r, WALL - 0.05], [-1, 0, 0], [0, 0, 1]); o.run(flat([[0, 0], [0.05, 0], [0.05, 0.14], [0.02, 0.18], [0, 0.19]]), [0, l, 0], [0, r, 0], [-1, 0, 0], [0, 0, 1]); });
    for (const q of [C + 0.3, W - 0.2]) knob(o, 'urn', [-0.02, s * q, WALL + 0.035], 0.44, gilt);
  }
  // The middle stands forward on a base as high as the altar.
  const x = -0.2; for (const s of [-1, 1]) o.rect([x, s * C, 0], [-x, 0, 0], [0, 0, top], [0, s, 0], M.dressed); o.rect([x, -C, 0], [0, 2 * C, 0], [0, 0, top], [-1, 0, 0], M.dressed);
  // Its back, above the wall, where whoever has come to the shrine will see it: three plain panels.
  { const back = new Builder(), w = (2 * C) / 3; back.rect([0, -C, WALL - 0.02], [0, 2 * C, 0], [0, 0, top - WALL + 0.02], [-1, 0, 0], M.dressed); for (const i of [-1, 0, 1]) follow(back, scaled(SLIM, 0.6), ([[i * w - w * 0.42, WALL + 0.1], [i * w - w * 0.42, top - 0.14], [i * w + w * 0.42, top - 0.14], [i * w + w * 0.42, WALL + 0.1], [i * w - w * 0.42, WALL + 0.1]] as P2[]).map(([y, z]): V3 => [0, y, z])); o.place(back, 2, [0, 0]); }
  const pairs = [1.3, 1.92], R = 0.12; level(() => { const pro = flat([[0, -0.08], [0.02, -0.07], [0.05, -0.02], [0.05, 0], [0, 0.005]]); o.run(pro, [x, -C, base], [x, C, base], [-1, 0, 0], [0, 0, 1]); });
  for (const s of [-1, 1]) {
    const [l, r] = s > 0 ? [pairs[0] - 0.2, pairs[1] + 0.2] : [-pairs[1] - 0.2, -pairs[0] + 0.2]; o.block([x - 0.34, l, 0.45], [x, r, base], M.dressed); framed(l + 0.08, r - 0.08, 0.62, base - 0.16, 0.6, x - 0.34); flower(o, [x - 0.345, (l + r) / 2, (0.62 + base - 0.16) / 2], 0.13, [-1, 0, 0], gilt);
    for (const q of pairs) classicalColumn(o, kind, order, [x - 0.18, s * q, base], R, cap - base, gilt);
    // Between the columns, a drop of fruit and flowers on a ribbon.
    const mid = (s * (pairs[0] + pairs[1])) / 2; for (let i = 0; i < 13; i++) { const t = i / 12, r1 = 0.05 * (0.6 + 0.7 * Math.sin(Math.PI * (0.15 + 0.8 * t))); flower(o, [x - 0.03, mid + g.wobble(0.02), lerp(cap - 0.45, base + 0.6, t)], r1 * 1.3, unit([-1, g.wobble(0.5), g.wobble(0.4)]), gilt, undefined, 5); }
    o.block([x - 0.34, l, cap], [x, r, top - 0.1], M.dressed);
  }
  // Beam, frieze and cornice run round in one piece. Under a whole gable the cornice goes straight across, and what is below it lies back.
  const inner = pairs[0] - 0.2, out = 0.34 - x, bent: P2[] = [[0, -C], [out, -C], [out, -inner], [-x, -inner], [-x, inner], [out, inner], [out, C], [0, C]], straight: P2[] = [[0, -C], [out, -C], [out, C], [0, C]];
  around(o, bent, flat([[0, 0], [0.012, 0.0], [0.012, 0.06], [0.03, 0.08], [0.0, 0.09], [0.0, 0.3]]), cap); around(o, crown === 'swans' ? bent : straight, flat([[0, 0.26], [0.03, 0.28], [0.035, 0.33], [0.11, 0.36], [0.13, 0.42], [0.16, 0.46], [0.16, 0.5], [0, 0.52]]), cap);
  if (crown !== 'swans') { const l = pairs[0] - 0.2; o.block([x - 0.34, -l, cap + 0.3], [x, l, top - 0.05], M.dressed); for (let i = 0; i < 15; i++) flower(o, [x - 0.17, lerp(-l + 0.08, l - 0.08, i / 14), cap + 0.299], 0.05, [0, 0, -1], gilt); }
  for (const s of [-1, 1]) { const mid = (s * (pairs[0] + pairs[1])) / 2; swag(o, g, mid - 0.42, mid + 0.42, cap + 0.22, 0.07, 0.022, x - 0.34, gilt); }
  for (const [l, r] of crown === 'swans' ? [[-C, -inner], [inner, C]] : [[-C, C]]) o.rect([-out - 0.16, l - 0.16, top - 0.001], [out + 0.16, 0, 0], [0, r - l + 0.32, 0], [0, 0, 1], M.dressed); o.rect([x - 0.16, -inner, top - 0.002], [0.16 - x, 0, 0], [0, 2 * inner, 0], [0, 0, 1], M.dressed);
  swag(o, g, -0.95, 0.95, cap + 0.22, 0.09, 0.03, x, gilt);
  const gable = new Builder(), tip = fronton(gable, g, crown, C + 0.06, 0, gilt);
  // Two branches of palm fill the gable, or lie along the two curves.
  if (crown !== 'swans') for (const s of [-1, 1]) branch(gable, range(15).map((i): P2 => { const t = i / 14; return [s * lerp(0.44, C * 0.76, t), 0.13 + 0.2 * Math.sin(Math.PI * t * 0.8) * (tip / 1.1)]; }), 0.3, gilt);
  o.place(gable, 0, [x - 0.36, 0, top]); if (crown === 'swans') { o.block([x - 0.3, -0.16, top], [x, 0.16, top + 0.3], M.dressed); knob(o, 'urn', [x - 0.15, 0, top + 0.3], 0.66, gilt); } else for (const s of [-1, 1]) knob(o, 'urn', [x - 0.15, s * (C - 0.14), top + 0.05], 0.5, gilt);
  // An arch of crimson in the middle, with a gilded sun breaking out of it.
  const A = 0.92, z0 = base + 0.1, spring = cap - 0.3 - A, arch = range(25).map((i): P2 => { const a = Math.PI * (1 - i / 24); return [Math.cos(a) * A, spring + Math.sin(a) * A]; }), loop: P2[] = [[-A, z0], ...arch, [A, z0], [-A, z0]]; line(loop, 1.5, x); line(loop.map(([y, z]): P2 => [y * 0.93, z === z0 ? z + 0.06 : spring + (z - spring) * 0.93]), 0.5, x - 0.01, gilt);
  const hue = g.pick([0, 0, 1]); o.grid(25, 2, M.cloth, (i, j) => ({ p: [x - 0.006, arch[i][0] * 0.98, j ? arch[i][1] - 0.01 : z0], n: [-1, 0, 0], u: arch[i][0], v: j ? arch[i][1] : z0, open: 0.9, layer: hue }));
  const c = spring + 0.02; for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU + 0.03, r = [0.86, 0.5, 0.68, 0.5][i % 4] * g.range(0.92, 1.04); tube(o, [[x - 0.05, Math.cos(a) * 0.2, c + Math.sin(a) * 0.2], [x - 0.02, Math.cos(a) * r, c + Math.sin(a) * r]], (t) => 0.019 * (1 - 0.85 * t), gilt, 5); }
  for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, r = 0.235; o.grid(7, 9, gilt, (u, v) => { const e = (u / 6) * Math.PI, f = (v / 8) * TAU, q = 0.055 + 0.018 * Math.sin(i * 2.4), n: V3 = [-Math.cos(f) * Math.sin(e), Math.cos(e), Math.sin(f) * Math.sin(e)]; return { p: [x - 0.05 + n[0] * q, Math.cos(a) * r + n[1] * q, c + Math.sin(a) * r + n[2] * q], n, u: 0, v: 0, open: 0.85 }; }); } // a ring of cloud
  o.grid(9, 33, gilt, (i, j) => { const q = i / 8, a = (j / 32) * TAU; return { p: [x - 0.05 - 0.05 * Math.sqrt(1 - q * q * 0.98), Math.cos(a) * q * 0.2, c + Math.sin(a) * q * 0.2], n: unit([-1, Math.cos(a) * q * 0.8, Math.sin(a) * q * 0.8]), u: 0, v: 0, open: 1 }; });
  clad(o, { m: M.oak, layer: g.pick([0, 0, 2]) }, 0.35); b.append(o); rear(b, WALL);
}
/** How large the painted panel with wings is, by its middle part, and which way its wings are turned; and where a mosaic begins. */
export const WINGED = { half: 0.75, high: 1.5, foot: TABLE + 0.17, x: -0.16, turn: 0.42 }, MOSAIC = { foot: 1.86, x: -0.012 };
/** A line of moulding round something, gilded: across, then up, in a plane turned about an upright line. */
type Plane = (s: number, z: number, out?: number) => V3;
const edged = (b: Builder, at: Plane, pts: P2[], k: number) => follow(b, scaled(SLIM, k), pts.map(([s, z]) => at(s, z)), M.brass);
/** The plane of each part of the winged panel: `s` runs from left to right as one looks at it, across all three, from -1.5 to 1.5. */
export function leafAt(s: number, z: number, out = 0): { p: V3; n: V3 } {
  const { half, x, turn } = WINGED, side = Math.sign(s), over = Math.abs(s) - half; if (over <= 0) return { p: [x - out, s, z], n: [-1, 0, 0] };
  const c = Math.cos(turn), q = Math.sin(turn); return { p: [x - over * q - out * c, side * (half + over * c - out * q), z], n: [-c, -side * q, 0] };
}
/** A panel painted on gold, with a wing on each side, in a gilded frame. The paintings themselves are things (`furnish.ts`). */
function winged(p: Plan, b: Builder) {
  screen(b); const g = stream(p.salt, 'altar', 'panel'), { half, high, foot } = WINGED, top = foot + high, head = g.pick(['flat', 'gable', 'ogee'] as const), from = b.verts.length, paint = g.int(0, 1);
  // What it stands on: a low chest of gold with flowers along it.
  b.block([WINGED.x - 0.03, -half - 0.06, TABLE], [0.0, half + 0.06, foot - 0.03], M.dressed); for (let i = 0; i < 11; i++) flower(b, [WINGED.x - 0.032, lerp(-half, half, (i + 0.5) / 11), (TABLE + foot - 0.03) / 2], 0.05, [-1, 0, 0], M.brass); moulding(b, -half - 0.06, half + 0.06, TABLE + 0.015, 0.4, WINGED.x - 0.03); moulding(b, -half - 0.06, half + 0.06, foot - 0.035, 0.45, WINGED.x - 0.03);
  for (const part of [-1, 0, 1]) {
    const l = part ? half + 0.012 : -half, r = part ? 2 * half : half, at = (s: number, z: number, out = 0) => leafAt(part ? part * s : s, z, out).p, n = leafAt(part ? part * 1.1 : 0, 0).n, back = [-n[0], -n[1], 0] as V3;
    // Board behind, with an edge all round, and a moulded frame in front.
    const deep = -0.045, face = (out: number, m: V3, z0 = foot - 0.03, z1 = top + 0.03) => { const a = at(l - 0.03, z0, out), c = at(r + 0.03, z0, out); b.rect(a, [c[0] - a[0], c[1] - a[1], 0], [0, 0, z1 - z0], m, M.dressed); }; face(deep, back);
    for (const s of [l - 0.03, r + 0.03]) { const a = at(s, foot - 0.03), c = at(s, foot - 0.03, deep), e = at(s + (s < (l + r) / 2 ? -1 : 1), 0), o = at(s, 0); b.rect(a, [c[0] - a[0], c[1] - a[1], 0], [0, 0, high + 0.06], unit([e[0] - o[0], e[1] - o[1], 0]), M.dressed); }
    for (const z of [foot - 0.03, top + 0.03]) { const a = at(l - 0.03, z), c = at(r + 0.03, z), e = at(l - 0.03, z, deep); b.rect(a, [c[0] - a[0], c[1] - a[1], 0], [e[0] - a[0], e[1] - a[1], 0], [0, 0, z > top ? 1 : -1], M.dressed); }
    const box = (d: number): P2[] => [[l - d, foot - d], [l - d, top + d], [r + d, top + d], [r + d, foot - d], [l - d, foot - d]]; edged(b, at, box(0.014), 1.1); edged(b, at, box(-0.006), 0.45);
    // Tracery over the head of each picture, and a crest on top.
    const m = (l + r) / 2, w = (r - l) / 2 - 0.02, n_ = part ? 1 : 2; for (let k = 0; k < n_; k++) { const c = m + (n_ > 1 ? (k - 0.5) * w : 0), a = w / n_; const rise = 0.3 * Math.min(1, a / 0.36); for (const s of [-1, 1]) edged(b, (q, z) => at(q, z, 0.006), range(13).map((i): P2 => { const t = i / 12; return [c + s * a * (1 - t), top - rise + rise * 0.82 * Math.sin(t * 1.35)]; }), 0.5); }
    if (head === 'flat') { const count = Math.round((2 * w) / 0.085); for (let k = 0; k <= count; k++) crocket(b, at(l + ((r - l) * k) / count, top + 0.035, -0.02), [0, 0, 1], n, 0.075, M.brass, 6); }
    else { const tip = (part ? 0.2 : 0.34) * (head === 'ogee' ? 1.15 : 1), slope = range(17).map((i): P2 => { const t = i / 8 - 1, q = 1 - Math.abs(t); return [m + t * (w + 0.04), top + 0.035 + tip * (head === 'ogee' ? 0.55 * Math.sin((q * Math.PI) / 2) + 0.45 * q ** 4 : q)]; });
      for (const e of [0, deep]) b.grid(17, 2, M.dressed, (i, j) => ({ p: at(slope[i][0], j ? slope[i][1] : top + 0.02, e), n: e ? back : n, u: 0, v: 0, open: 0.95 })); edged(b, at, slope, 0.9); for (let k = 1; k < 16; k += 2) if (k !== 7 && k !== 9) crocket(b, at(slope[k][0], slope[k][1], -0.01), unit([0, Math.sign(k - 8) * (part || 1) * 0.5, 0.85]), n, 0.08, M.brass, 6);
      flower(b, at(m, top + 0.035 + tip * 0.36, 0.005), tip * 0.26, n, M.brass); crocket(b, at(m, top + 0.02 + tip, -0.01), [0, 0, 1], n, 0.15, M.brass, 8); }
  }
  for (let i = from; i < b.verts.length; i++) if (b.mats[i] === M.dressed) { b.mats[i] = M.limned; b.verts[i].layer = paint ? 4 : 5; }
}
/** A wall covered with mosaic, over a lining of marble, in a frame of stone. */
function mosaic(p: Plan, b: Builder, board: Board) {
  const g = stream(p.salt, 'altar', 'cubes'), { foot } = MOSAIC, top = foot + 2, body = g.pick([M.alabaster, M.dressed]); b.rect([0, -W, 0], [0, 2 * W, 0], [0, 0, WALL], [-1, 0, 0], M.dressed); rear(b, WALL);
  // Slabs of marble below, pale ones and dark by turns.
  const n = 12, step = (2 * W) / n; for (let i = 0; i < n; i++) { const y = -W + i * step; b.rect([-0.014, y + 0.05, 0.34], [0, step - 0.1, 0], [0, 0, foot - 0.52], [-1, 0, 0], i % 2 ? M.marble : M.alabaster); follow(b, scaled(SLIM, 0.5), onWall([[y + 0.05, 0.34], [y + 0.05, foot - 0.18], [y + step - 0.05, foot - 0.18], [y + step - 0.05, 0.34], [y + 0.05, 0.34]], -0.01), body); }
  moulding(b, -W, W, 0.3, 1.1); moulding(b, -W, W, foot - 0.05, 1.3); moulding(b, -W, W, top + 0.02, 1.0); cresting(b, -0.03, -W + 0.03, W - 0.03, top + 0.12, 0.2);
  for (const s of [-1, 1]) { b.block([-0.1, s > 0 ? W - 0.1 : -W, 0], [0, s > 0 ? W : -W + 0.1, top + 0.1], body); pinnacle(b, [-0.05, s * (W - 0.05), top + 0.1], 0.05, 0.2, 0.45); }
  board(b, 1.28, TABLE + 0.04, TABLE + 0.38);
}
/** Puts a gilded board on the altar: its half-width, and from where to where. */
export type Board = (b: Builder, half: number, z0: number, z1: number) => void;
export const REREDOS: Record<Exclude<Plan['history']['altar']['kind'], 'niches'>, (p: Plan, b: Builder, board: Board) => void> = { riddels, ciborium, classical, winged, mosaic };
