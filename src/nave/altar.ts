/**
 * The high altar on its three steps, the carved stone wall behind it, and the rail in front. Built against a wall at x = 0 that faces -x, with y along it,
 * then turned to face down the church. The niches of the lower row were within reach of a hammer; those above were not.
 */
import type { V3 } from '../capital';
import { BARE, Builder, lerp, M, unit } from '../geometry/mesh';
import { stream } from '../rng';
import type { Bay } from './build';
import { ALTAR, nichesOf } from './choir';
import { heater } from './memorials';
import { foiled, trefoil } from './parts';
import type { Plan } from './plan';
import { SLIM, string } from './profiles';
import { REREDOS } from './reredos';
import { designOf, gildedCross } from './rood';
import { leftOf, saint } from './saints';
import { beam, lights } from './stalls';
import { buttress, canopy, cresting, dress, flat, flower, follow, hollow, nodding, ogee, onWall, pedestal, rounded, scaled, vaultOver, wheel } from './tabernacle';

type P2 = [number, number];
const { half: W, deep: D, middle: C, steps, table } = ALTAR;
const COLUMNS = 3;

function niches(p: Plan, b: Builder) {
  const { altar, broken } = p.history, late = altar.style === 'perp', { sills: SILLS, pitch, R, a, deep, tall: TALL } = nichesOf(p), g = stream(p.salt, 'altar', 'reredos'), top = 4.62, coats = [0, 1, 2, 3].map((i) => (i + g.int(0, 3)) % 4), hues = g.pick([[0, 1], [1, 0], [0, 2]]);
  const wall = (y0: number, y1: number, z0: number, z1: number) => b.rect([0, y0, z0], [0, y1 - y0, 0], [0, 0, z1 - z0], [-1, 0, 0], M.dressed);
  const moulding = (y0: number, y1: number, z: number, k = 0.6) => b.run(string.map((q) => q.map((v) => ({ ...v, p: [v.p[0] * k, v.p[1] * k] as P2 }))), [0, y0, z], [0, y1, z], [-1, 0, 0], [0, 0, 1]);
  const tabs = late ? [canopy(0.17, false), canopy(0.17)] : undefined;
  for (const s of [-1, 1]) {
    for (let i = 0; i < COLUMNS; i++) {
      const y = s * (C + (i + 0.5) * pitch), l = y - pitch / 2, r = y + pitch / 2;
      wheel(b, y, 0.56, Math.min(0.3, pitch / 2 - 0.09)); wall(l, r, 0, SILLS[0]);
      const half = 0.075, z = 0.56; b.grid(11, 7, M.painted, (k, j) => { const v = k / 10, w = half * heater(v), q = (j / 3 - 1) * w; return { p: [-0.012 * (1 - (q / half) ** 2), y + q, z + half * 1.265 - v * half * 2.53], n: unit([-1, (q / half) * 0.3, 0]), u: 0.5 - (q / half) * 0.5, v, open: 0.95, layer: coats[(i + (s > 0 ? 0 : 2)) % 4] }; });
      SILLS.forEach((sill, row) => {
        const z0 = sill + TALL + 0.12, roof = row ? top : SILLS[1], own = stream(p.salt, 'altar', 'niche', s, i, row), whole = (row ? altar.spared : (altar.saints?.who ?? [])).some((q) => q.s === s && q.i === i), hue = hues[(i + row) % 2];
        hollow(b, y, a, deep, sill, late ? z0 + 0.05 : z0 + 0.5, hue); pedestal(b, [-0.02, y, sill + 0.02], a * 0.6); wall(l, y - a, sill, z0); wall(y + a, r, sill, z0); moulding(l, r, sill - 0.05, 0.45);
        // Most of those that could be reached are gone. Those that are whole are furnishings (`furnish.ts`), carved as finely as they are seen.
        if (!whole) { const left = row ? leftOf(own, broken) : own.chance(0.3) ? 'hem' : 'pin', from = b.verts.length, was = b.wear; b.wear = lerp(0.35, 0.7, broken); saint(b, own, [late ? 0.03 : 0.04, y, sill + 0.02], TALL, a, left); b.wear = was; for (let k = from; k < b.verts.length; k++) if (b.mats[k] === M.limned) b.verts[k].layer = BARE; }
        if (tabs) {
          wall(l, y - a, z0, roof); wall(y + a, r, z0, roof);
          b.grid(13, 2, M.dressed, (k, j) => { const q = lerp(-a, a, k / 12); return { p: [0, y + q, j ? roof : z0 + R * vaultOver(Math.abs(q) / (0.99 * R)) - 0.012], n: [-1, 0, 0], u: 0, v: 0, open: 0.8 }; }); b.place(tabs[row], 0, [0, y, z0], R);
        } else {
          const h = 0.62, head = ogee(a, h, 12), m = new Builder(); wall(l, y - a, z0, roof); wall(y + a, r, z0, roof); b.grid(head.length, 2, M.dressed, (k, j) => ({ p: [0, y + head[k][0], j ? roof : z0 + head[k][1] - 0.02], n: [-1, 0, 0], u: 0, v: 0, open: 0.9 }));
          nodding(m, a, h, 0.15, deep); b.place(m, 0, [0, y, z0]); for (const e of [-1, 1]) b.shaft([-0.024, y + e * (a + 0.012), sill], 0.017, z0 + 0.01, M.dressed, 10);
        }
      });
    }
    for (let i = 0; i <= COLUMNS; i++) { const y = s * (C + i * pitch); buttress(b, y, 0.3, [1.9, SILLS[1] + TALL], top + 0.02, i ? top + 0.62 : top + 1.2); }
    wall(Math.min(s * (W - 0.12), s * W), Math.max(s * (W - 0.12), s * W), 0, top); b.rect([0, s * W, 0], [D, 0, 0], [0, 0, top], [0, s, 0], M.dressed);
    moulding(s > 0 ? C : -W, s > 0 ? W : -C, top, 0.9); cresting(b, -0.02, s > 0 ? C + 0.05 : -W, s > 0 ? W : -C - 0.05, top + 0.09, 0.15);
  }
  // Over the altar: a gilded board, and above that the cross in an arch of its own, under a great gable.
  const lo = steps * 0.15 + table.high + 0.12, hi = lo + 0.78, A = 1.02, foot = hi + 0.2, spring = foot + 0.75, head = ogee(A, 1.3, 16), z = (q: number) => spring + q;
  wall(-C, C, 0, lo); wall(-C, C, hi, foot); for (const s of [-1, 1]) { wall(s > 0 ? A : -C, s > 0 ? C : -A, foot, spring); wall(s > 0 ? A : -C, s > 0 ? C : -A, spring, top + 0.5); }
  b.grid(head.length, 2, M.dressed, (k, j) => ({ p: [0, head[k][0], j ? Math.max(top + 0.5, z(head[k][1])) : z(head[k][1]) - 0.02], n: [-1, 0, 0], u: 0, v: 0, open: 0.95 })); moulding(-C, C, foot - 0.04, 0.6); moulding(-C, C, top + 0.5, 0.8);
  for (const s of [-1, 1]) lights(b, s > 0 ? A + 0.17 : -C + 0.07, s > 0 ? C - 0.07 : -A - 0.17, foot + 0.05, top + 0.34, 1, 0.45, 0); cresting(b, -0.02, -C + 0.1, C - 0.1, top + 0.58, 0.17);
  for (const s of [-1, 1]) { follow(b, scaled(SLIM, 0.5), onWall(foiled([s * 0.72, top + 0.12], 0.2, 4, Math.PI / 4))); flower(b, [0, s * 0.72, top + 0.12], 0.07); follow(b, scaled(SLIM, 0.4), onWall(foiled([s * 0.36, top + 0.31], 0.1, 3))); }
  retable(p, b, C - 0.08, lo, hi);
  const outer: P2[] = [[-A, foot - spring], ...head, [A, foot - spring]], inside = altar.restored ? M.limned : M.dressed;
  b.grid(2, 12, inside, (i, j) => { const y = lerp(-A, A, i); return { p: [0.2, y, lerp(foot, spring + 1.35, j / 11)], n: [-1, 0, 0], u: 1 + (i * 2 * A) / 0.65, v: lerp(foot, spring + 1.35, j / 11), open: 0.75, layer: 1 }; });
  b.grid(outer.length, 2, M.dressed, (i, j) => { const [y, q] = outer[i], n = i === 0 || i === outer.length - 1 ? [Math.sign(-y), 0] : (() => { const u = outer[Math.max(0, i - 1)], v = outer[Math.min(outer.length - 1, i + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[1] - u[1]) / l, -(v[0] - u[0]) / l]; })(); return { p: [j ? 0.21 : 0, y, z(q)], n: [0, n[0], n[1]], u: 0, v: 0, open: 0.7 }; });
  b.rect([0, -A, foot], [0.21, 0, 0], [0, 2 * A, 0], [0, 0, 1], M.dressed);
  follow(b, scaled(SLIM, 1.1), outer.map(([y, q]): V3 => [-0.005, y, z(q)])); const line = ogee(A + 0.13, 1.62, 16).map(([y, q]): V3 => [-0.03, y, z(q)]); follow(b, scaled(SLIM, 0.9), line); dress(b, line.map(([x, y, q]): V3 => [x - 0.03, y, q]), 0.12, 8, 0.17);
  follow(b, scaled(SLIM, 0.6), trefoil(0, A * 0.86, spring + 0.1).map(([y, q]): V3 => [0.012, y, q])); // cusps
  const own = new Builder(), crossed = stream(p.salt, 'altar', 'cross'), tall = designOf(stream(p.salt, 'altar', 'cross')).high; gildedCross(own, crossed, [0, 0, 0]); b.place(own, 3, [0.02, 0, foot], 1.42 / tall);
  // Behind: plain panels, for whoever goes round to look.
  const rear = new Builder(); rear.rect([0, -W, 0], [0, 2 * W, 0], [0, 0, top], [-1, 0, 0], M.ashlar); for (let i = 0; i < 6; i++) { const w = (2 * W) / 6, y = -W + (i + 0.5) * w; follow(rear, scaled(SLIM, 0.6), onWall([[y - w * 0.44, 0.5], [y - w * 0.44, 3.4], ...ogee(w * 0.44, 0.75, 6).map(([q, v]): P2 => [y + q, 3.4 + v]), [y + w * 0.44, 0.5], [y - w * 0.44, 0.5]])); follow(rear, scaled(SLIM, 0.5), onWall(foiled([y, 3.35], w * 0.3, 4))); }
  b.place(rear, 2, [D, 0]); b.rect([0, -W, top], [D, 0, 0], [0, 2 * W, 0], [0, 0, 1], M.dressed); b.rect([D, -C, top], [0, 2 * C, 0], [0, 0, 0.5], [1, 0, 0], M.dressed); b.rect([0, -C, top + 0.5], [D, 0, 0], [0, 2 * C, 0], [0, 0, 1], M.dressed); for (const s of [-1, 1]) b.rect([0, s * C, top], [D, 0, 0], [0, 0, 0.5], [0, s, 0], M.dressed);
}
/** A long board in a gilded frame: gold ground, with foils and flowers raised on it and glass in place of jewels. */
export function retable(p: Plan, b: Builder, half: number, z0: number, z1: number, /** How many pictures it is divided into. */ count?: number) {
  const g = stream(p.salt, 'altar', 'retable'), lot = g.pick([5, 7]), n = count ?? lot, w = (2 * half) / n, m = (z0 + z1) / 2, x = -0.05, from = b.verts.length, foils = g.pick([4, 6, 8]), hue = g.int(0, 2), r = Math.min(w, z1 - z0) * 0.42;
  { const N = 7 * n, H = 9; b.grid(N * 4 + 1, H * 4 + 1, M.brass, (i, j) => { const u = i / 4, v = j / 4, dent = (k: number) => Math.sin(k * Math.PI), h = 0.0035 * dent(u + v) * dent(u - v), nu = 0.0035 * Math.PI * Math.cos(2 * Math.PI * u), nv = -0.0035 * Math.PI * Math.cos(2 * Math.PI * v); return { p: [x - Math.abs(h), -half + (u / N) * 2 * half, z0 + (v / H) * (z1 - z0)], n: unit([-1, -nu * Math.sign(h || 1) * (N / (2 * half)), -nv * Math.sign(h || 1) * (H / (z1 - z0))]), u: 0, v: 0, open: 0.8 }; }); } // gold leaf over a ground pressed all over with little lozenges
  for (const s of [-1, 1]) b.rect([x, s * half, z0], [0.06, 0, 0], [0, 0, z1 - z0], [0, s, 0], M.brass); b.rect([x, -half, z1], [0.06, 0, 0], [0, 2 * half, 0], [0, 0, 1], M.brass); follow(b, scaled(SLIM, 0.8), [[x, -half, z0], [x, -half, z1], [x, half, z1], [x, half, z0], [x, -half, z0]], M.brass);
  for (let i = 0; i < n; i++) {
    const y = -half + (i + 0.5) * w; if (i) follow(b, scaled(SLIM, 0.6), [[x, y - w / 2, z0], [x, y - w / 2, z1]], M.brass);
    b.grid(2, 49, M.limned, (k, j) => { const a = (j / 48) * 2 * Math.PI, q = k * r * 0.97; return { p: [x - 0.004, y + Math.cos(a) * q, m + Math.sin(a) * q], n: [-1, 0, 0], u: 0, v: 0, open: 1, layer: 4 + ((hue + i) % 3) }; });
    follow(b, scaled(SLIM, 0.5), foiled([y, m], r * 1.05, foils).map(([s, v]): V3 => [x - 0.004, s, v]), M.brass); follow(b, scaled(SLIM, 0.4), Array.from({ length: 33 }, (_, k): V3 => { const a = (k / 32) * 2 * Math.PI; return [x - 0.004, y + Math.cos(a) * r, m + Math.sin(a) * r]; }), M.brass);
    flower(b, [x - 0.004, y, m], r * 0.36, [-1, 0, 0], M.brass, undefined, 8); for (let k = 0; k < foils; k++) { const a = Math.PI / 2 + (k / foils) * 2 * Math.PI; flower(b, [x - 0.004, y + Math.cos(a) * r * 0.62, m + Math.sin(a) * r * 0.62], r * 0.13, [-1, 0, 0], M.brass, undefined, 4); }
    for (const s of [-1, 1]) for (const t of [-1, 1]) flower(b, [x, y + s * (w / 2 - 0.055), m + t * ((z1 - z0) / 2 - 0.055)], 0.042, [-1, 0, 0], M.brass, undefined, 5);
  }
  for (let i = from; i < b.verts.length; i++) b.verts[i].wear = b.mats[i] === M.brass ? 0.5 : 0;
}
/** A cloth hanging against x, with a little sway at its foot. Its pattern is measured from `z`. */
export function hanging(b: Builder, x: number, y0: number, y1: number, z0: number, z1: number, layer: number, sway: number, z = z0) { const N = 48; b.grid(N + 1, 5, M.cloth, (i, j) => { const y = lerp(y0, y1, i / N), v = j / 4, s = sway * (1 - v), q = (k: number) => Math.sin(k * 9.1 + 1.3) * 0.6 + Math.sin(k * 21.7) * 0.4; return { p: [x - s * q(y), y, lerp(z0, z1, v)], n: unit([-1, -s * (q(y + 0.01) - q(y - 0.01)) * 50, 0]), u: y, v: lerp(z0, z1, v) - z, open: 0.95, layer }; }); }
const STICK: P2[] = [[0.1, 0], [0.1, 0.014], [0.082, 0.026], [0.04, 0.05], [0.022, 0.085], [0.034, 0.105], [0.02, 0.125], [0.015, 0.2], [0.032, 0.235], [0.036, 0.255], [0.016, 0.285], [0.014, 0.38], [0.026, 0.41], [0.05, 0.43], [0.052, 0.442], [0.02, 0.444]];
/** A tall brass candlestick, `k` times its usual size, with a lit candle. Returns the foot of the flame. */
export function candlestick(b: Builder, [x, y, top]: V3, k: number): V3 {
  const tall = 0.27, r = 0.017, base = top + 0.444 * k + 0.004, H = 0.04; b.turn(rounded(STICK, 3).map((run) => run.map((v) => ({ ...v, p: [v.p[0] * k, v.p[1] * k] as P2 }))), [x, y, top + 0.006], M.brass, 24);
  b.turn([[{ p: [r, 0], n: [1, 0], open: 1, along: tall }, { p: [r, tall], n: [1, 0], open: 1, along: 0 }], [{ p: [r, tall], n: [0, 1], open: 1, along: 0 }, { p: [0.0005, tall - 0.003], n: [0, 1], open: 1, along: 0 }]], [x, y, base], M.wax, 14);
  b.turn([Array.from({ length: 10 }, (_, i) => { const t = i / 9; return { p: [0.0062 * Math.sin(Math.PI * t ** 0.62) ** 0.9 + 0.0002, t * H] as P2, n: [1, 0] as P2, open: 1, along: t }; })], [x, y, base + tall + 0.004], M.flame, 10); return [x, y, base + tall];
}
/** Three steps, the stone table, its hangings, and what stands on it. */
function altar(p: Plan, b: Builder) {
  const g = stream(p.salt, 'altar', 'table'), hue = g.pick([0, 0, 1, 2, 3]), { near, deep, half, high } = table, z = steps * 0.15, top = z + high, F = near + deep;
  for (let i = 0; i < steps; i++) { const out = ALTAR.reach - i * 0.36, w = ALTAR.wide - i * 0.36, h = (i + 1) * 0.15; b.run(flat([[out - 0.012, i * 0.15], [out - 0.012, h - 0.045], [out + 0.012, h - 0.035], [out + 0.012, h - 0.008], [out, h]]), [0, -w, 0], [0, w, 0], [-1, 0, 0], [0, 0, 1]); for (const s of [-1, 1]) b.rect([-out, s * w, i * 0.15], [out, 0, 0], [0, 0, 0.15], [0, s, 0], M.dressed); b.rect([-out, -w, h], [out, 0, 0], [0, 2 * w, 0], [0, 0, 1], M.dressed); }
  // The slab is stone with a hollow edge. The cloth in front hangs a finger's breadth clear of it.
  b.block([-F + 0.06, -half + 0.05, z], [-near, half - 0.05, top - 0.12], M.dressed); b.block([-F, -half, top - 0.1], [-near + 0.02, half, top - 0.004], M.dressed);
  const cloth = (x: number, y0: number, y1: number, z0: number, z1: number, layer: number, sway: number) => hanging(b, x, y0, y1, z0, z1, layer, sway, z);
  cloth(-F - 0.022, -half + 0.01, half - 0.01, z + 0.03, top - 0.02, hue, 0.012); cloth(-F - 0.036, -half + 0.005, half - 0.005, top - 0.2, top, hue === 3 ? 0 : 3, 0.006); for (const y of [-half * 0.62, half * 0.62]) cloth(-F - 0.034, y - 0.075, y + 0.075, z + 0.03, top - 0.18, hue === 3 ? 0 : 3, 0.01);
  for (let i = 0; i < 120; i++) { const y = lerp(-half + 0.02, half - 0.02, (i + 0.5) / 120); b.rect([-F - 0.04, y - 0.008, top - 0.235], [0, 0.016, 0], [0, 0, 0.04], [-1, 0, 0], M.brass); } // a fringe
  // White linen along the top, hanging down at both ends.
  b.rect([-F - 0.03, -half - 0.02, top + 0.004], [deep + 0.02, 0, 0], [0, 2 * half + 0.04, 0], [0, 0, 1], M.cloth); for (const v of b.verts.slice(-4)) v.layer = 4;
  for (const s of [-1, 1]) b.grid(17, 7, M.cloth, (i, j) => { const q = i / 16, v = j / 6, wave = 0.016 * v * Math.sin(q * 16 + s); return { p: [lerp(-F - 0.03, -near - 0.01, q), s * (half + 0.022 + wave), top + 0.004 - v * 0.62], n: unit([-0.25 * v * Math.cos(q * 16 + s), s, 0]), u: q * deep, v: v * 0.62, open: 0.95, layer: 4 }; });
  // Candlesticks: two, or six.
  const six = ALTAR.six(p), spots = six ? [0.42, 0.74, 1.06] : [p.history.altar.kind === 'winged' ? 0.72 : 0.98], flames: V3[] = [];
  for (const s of [-1, 1]) for (const q of spots) {
    flames.push(candlestick(b, [-near - 0.24, s * q, top], six ? 1.12 : 1.35));
  }
  return flames;
}
/** Oak balusters, turned on a lathe, with a gap to go through in the middle. They kept the dogs out. */
function rails(b: Builder) {
  const out = ALTAR.rail, from = b.verts.length, foot = 0.0, high = 0.78, turned: P2[] = [[0.03, 0.12], [0.03, 0.17], [0.018, 0.185], [0.024, 0.2], [0.034, 0.27], [0.028, 0.35], [0.015, 0.47], [0.014, 0.5], [0.024, 0.515], [0.016, 0.53], [0.02, 0.58], [0.03, 0.6], [0.03, 0.66]];
  for (const s of [-1, 1]) {
    const y0 = 0.62, y1 = ALTAR.railed, at = (a: number, c: number): [number, number] => (s > 0 ? [a, c] : [-c, -a]), n = Math.round((y1 - y0) / 0.155), [l, r] = at(y0, y1);
    beam(b, [[out - 0.06, high - 0.1], [out + 0.05, high - 0.1], [out + 0.05, high - 0.06], [out + 0.085, high - 0.035], [out + 0.085, high - 0.01], [out + 0.05, high + 0.012], [out - 0.06, high + 0.012], [out - 0.095, high - 0.01], [out - 0.095, high - 0.035], [out - 0.06, high - 0.06]], l, r); beam(b, [[out - 0.05, foot + 0.05], [out + 0.05, foot + 0.05], [out + 0.05, foot + 0.12], [out - 0.05, foot + 0.12]], l, r);
    for (let i = 1; i < n; i++) b.turn(rounded(turned, 2), [-out, s * lerp(y0, y1, i / n), foot], M.dressed, 12);
    for (const y of [y0, y1]) { b.block([-out - 0.055, s * y - 0.055, 0], [-out + 0.055, s * y + 0.055, high + 0.06], M.dressed); b.turn(flat([[0.055, 0], [0.075, 0.012], [0.075, 0.03], [0.03, 0.05], [0.026, 0.062], [0.05, 0.095], [0.052, 0.12], [0.03, 0.15], [0.001, 0.158]]), [-out, s * y, high + 0.06], M.dressed, 16); }
    for (const e of [0, 1]) b.rect([-out - 0.06, s * (e ? y1 : y0), high - 0.1], [0.12, 0, 0], [0, 0, 0.1], [0, e ? s : -s, 0], M.dressed);
  }
  for (let i = from; i < b.verts.length; i++) if (b.mats[i] === M.dressed) { b.mats[i] = M.oak; b.verts[i].wear = 0.4; }
}
/** Where the flames are, about the altar's own place. */
export function buildAltar(p: Plan): Bay & { flames: V3[] } {
  const b = new Builder(); const { kind } = p.history.altar; b.wear = kind === 'niches' ? lerp(0.2, 0.5, p.history.broken) : 0.12; if (kind === 'niches') niches(p, b); else REREDOS[kind](p, b, (o, half, z0, z1) => retable(p, o, half, z0, z1));
  // Colour where it was given back, and bare stone where it was not.
  b.verts.forEach((v, i) => { if (b.mats[i] === M.limned && v.layer! < 4) v.layer = p.history.altar.restored ? v.layer! + 4 : BARE; });
  // Nothing here is in the stored light, so the shade in the hollows has to come with it.
  b.verts.forEach((v) => { v.open *= v.p[0] > 0.01 ? lerp(0.8, 0.42, Math.min(1, v.p[0] / 0.2)) : v.p[0] > -0.02 ? 0.72 : 1; });
  b.wear = 0.25; const flames = altar(p, b); b.wear = 0; rails(b);
  return { stone: b, blockers: new Builder(), sites: [], flames };
}
