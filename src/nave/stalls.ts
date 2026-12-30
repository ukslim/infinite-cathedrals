/**
 * The stalls of the choir: a row of tip-up seats against a panelled back with canopies over it, a desk and a bench in front of them, and another desk in
 * front of that. Everything is oak. A piece of the row is built once, against a wall at x = 0 that faces -x, and set down again and again.
 */
import type { V3 } from '../capital';
import { Builder, lerp, M, unit } from '../geometry/mesh';
import type { Rng } from '../rng';
import { stream } from '../rng';
import type { Bay, Site } from './build';
import { BACKED, DESK, ROW, STALL } from './choir';
import { tube } from './memorials';
import { foiled, pointed, trefoil } from './parts';
import type { Plan } from './plan';
import { SLIM } from './profiles';
import { buttress, canopy, cresting, crocket, cusped, dress, flat, flower, follow, onWall, pinnacle, scaled } from './tabernacle';

type P2 = [number, number];
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Heights of the two platforms, and of the elbows, the seat and the foot of the canopies over the upper one. */
const LOW = 0.16, HIGH = 0.32, ELBOW = HIGH + 0.98, SEAT = HIGH + 0.45, CANOPIES = 2.66;

/** A shape in section, carried along the row. Points are how far out it stands and how high, listed so that the wood is on the left. Grain runs along it. */
export function beam(b: Builder, pts: P2[], y0: number, y1: number) { const from = b.verts.length; b.run(flat([...pts, pts[0]]), [0, y0, 0], [0, y1, 0], [-1, 0, 0], [0, 0, 1]); for (let i = from; i < b.verts.length; i++) b.verts[i].layer = 1; }
/** A board standing across the row, from the wall or some way out, up to a height that depends on how far out. */
function board(b: Builder, y: number, half: number, out0: number, out1: number, top: (out: number) => number, foot: number, n = 16) {
  for (const s of [-1, 1]) b.grid(n + 1, 2, M.dressed, (i, j) => { const o = lerp(out0, out1, i / n); return { p: [-o, y + s * half, j ? top(o) : foot], n: [0, s, 0], u: o, v: 0, open: 1 }; });
  b.grid(n + 1, 2, M.dressed, (i, j) => { const o = lerp(out0, out1, i / n), e = 0.01, d = (top(o + e) - top(o - e)) / (2 * e); return { p: [-o, y + (j ? half : -half), top(o)], n: unit([d, 0, 1]), u: 0, v: 0, open: 1, layer: 1 }; });
  for (const o of [out0, out1]) b.rect([-o, y - half, foot], [0, 2 * half, 0], [0, 0, top(o) - foot], [o === out0 ? 1 : -1, 0, 0], M.dressed);
}
/** Draw on both faces of a board that stands across the row. `f` draws as if on a wall that faces -x, with y along it from the middle `out` metres away. */
function onBoard(b: Builder, y: number, half: number, out: number, f: (b: Builder) => void) { const face = new Builder(); f(face); b.place(face, 3, [-out, y + half]); b.place(face, 1, [-out, y - half]); }

/** What divides one stall from the next: it swells at the seat, draws back to let the sitter in, and comes forward again to carry an elbow. */
const front = (z: number) => (z < 0.42 ? 0.44 : 0.44 + 0.035 * Math.sin(Math.PI * Math.min(1, (z - 0.42) / 0.1)) - 0.2 * smooth(0.5, 0.66, z) + 0.27 * smooth(0.7, 0.94, z));
function divider(b: Builder, y: number) {
  const h = 0.03, N = 26, top = ELBOW - HIGH, z = (i: number) => (i / N) * top;
  for (const s of [-1, 1]) b.grid(N + 1, 3, M.dressed, (i, j) => ({ p: [-front(z(i)) * (j / 2), y + s * h, HIGH + z(i)], n: [0, s, 0], u: 0, v: 0, open: 1 }));
  b.grid(N + 1, 7, M.dressed, (i, j) => { const a = ((j / 6) - 0.5) * Math.PI, d = (front(z(i) + 0.01) - front(z(i) - 0.01)) / 0.02; return { p: [-front(z(i)) - Math.cos(a) * h, y + Math.sin(a) * h, HIGH + z(i)], n: unit([-Math.cos(a), Math.sin(a), -d * Math.cos(a)]), u: 0, v: 0, open: 1 }; });
  crocket(b, [-0.255, y, HIGH + 0.55], [-1, 0, 0], [0, 0, 1], 0.085); // a leaf for the hand to rest on
}
/** The broad rail over the dividers, cut away in a curve behind each sitter. */
function rail(b: Builder, y: number) {
  const edge: P2[] = [[-0.03, 0], [0, 0.012], [0.004, 0.03], [-0.006, 0.05], [-0.022, 0.062]], out = (t: number) => 0.6 - 0.31 * (1 - smooth(0.42, 0.97, Math.abs(t))), N = 32, at = (i: number) => (i / N) * 2 - 1;
  const away = (t: number): V3 => { const e = 0.01; return unit([-1, ((out(t + e) - out(t - e)) / (2 * e * (STALL / 2))) || 0, 0]); };
  b.grid(N + 1, edge.length, M.dressed, (i, j) => { const t = at(i), n = away(t), [d, z] = edge[j]; return { p: [-out(t) + n[0] * d, y + (t * STALL) / 2, ELBOW + z], n: unit([n[0], n[1], (z - 0.028) * 40]), u: 0, v: 0, open: 1, layer: 1 }; });
  for (const [k, up] of [[4, 1], [0, -1]]) b.grid(N + 1, 2, M.dressed, (i, j) => { const t = at(i), n = away(t); return { p: [j ? -out(t) + n[0] * edge[k][0] : 0, y + (t * STALL) / 2, ELBOW + edge[k][1]], n: [0, 0, up], u: 0, v: 0, open: 1, layer: 1 }; });
}
/** A seat tipped up, as it was left for those who had to stand through a long service: on its underside is a ledge to lean on, and under that the carver did as he liked. */
function seat(b: Builder, sites: Site[], g: Rng, y: number, i: number) {
  const w = STALL / 2 - 0.045, z = HIGH + 0.8;
  beam(b, [[0.05, SEAT], [0.085, SEAT - 0.01], [0.145, SEAT + 0.4], [0.11, SEAT + 0.41]], y - w, y + w);
  beam(b, [[0, SEAT - 0.08], [0.13, SEAT - 0.08], [0.13, SEAT - 0.01], [0, SEAT - 0.01]], y - w, y + w);
  const out = (a: number) => 0.12 + 0.135 * Math.abs(Math.sin(a)) ** 0.6, N = 14, r = 0.165, rim: P2[] = [[-0.035, -0.032], [-0.01, -0.026], [0, -0.012], [0, 0.004], [-0.012, 0.014]];
  b.grid(N + 1, rim.length, M.dressed, (k, j) => { const a = (k / N) * Math.PI, [d, h] = rim[j]; return { p: [-out(a) - d * Math.sin(a), y + Math.cos(a) * (r + d), z + h], n: unit([-Math.sin(a) - 0.05, Math.cos(a), (h + 0.008) * 30]), u: 0, v: 0, open: 0.95, layer: 1 }; });
  for (const [e, up] of [[4, 1], [0, -1]]) b.grid(N + 1, 2, M.dressed, (k, j) => { const a = (k / N) * Math.PI, [d, h] = rim[e]; return { p: [j ? -out(a) - d * Math.sin(a) : -0.12, y + Math.cos(a) * (r + d), z + h], n: [0, 0, up], u: 0, v: 0, open: 0.9, layer: 1 }; });
  sites.push({ address: `misericord ${i}`, kind: 'relief', at: [-0.128, y, z - 0.115], yaw: Math.PI, scale: 0.5, marble: false, oak: true, core: [0, 0, 0], slab: 0 });
  for (const s of [-1, 1]) { flower(b, [-0.125, y + s * 0.215, z - 0.075], 0.052, [-1, 0, 0.12]); tube(b, [[-0.15, y + s * 0.16, z - 0.01], [-0.145, y + s * 0.2, z - 0.012], [-0.135, y + s * 0.218, z - 0.03]], () => 0.007, M.dressed, 6); }
}

/** A flat leaf with curling sides, on the end of a bench. */
export function poppyhead(b: Builder, at: V3, k: number) {
  const up = (z: number): V3 => [at[0], at[1], at[2] + z * k];
  b.turn(flat([[0.24, -0.02], [0.24, 0.08], [0.15, 0.16], [0.13, 0.3], [0.2, 0.36], [0.2, 0.44], [0.11, 0.52], [0.12, 0.95]]).map((run) => run.map((q) => ({ ...q, p: [q.p[0] * k, q.p[1] * k] as P2 }))), at, M.dressed, 12);
  for (const s of [-1, 1]) { crocket(b, [at[0] + s * 0.07 * k, at[1], at[2] + 0.46 * k], [s, 0, 0], [0, 0, 1], 0.7 * k, M.dressed, 20); crocket(b, [at[0] + s * 0.05 * k, at[1], at[2] + 0.86 * k], [s, 0, 0], [0, 0, 1], 0.46 * k, M.dressed, 14); }
  for (const s of [-1, 1]) crocket(b, [at[0], at[1] + s * 0.03 * k, at[2] + 0.5 * k], [0, s, 0], [0, 0, 1], 0.3 * k);
  const bud = Array.from({ length: 9 }, (_, i): P2 => { const a = (i / 8) * Math.PI; return [0.002 + 0.17 * k * Math.sin(a) * (1 - 0.3 * (i / 8)), (1.14 - 0.3 * Math.cos(a)) * k]; }); b.turn([bud.map(([x, y], i) => { const a = (i / 8) * Math.PI; return { p: [x, y], n: [Math.sin(a), -Math.cos(a)], open: 0.95, along: 0 }; })], up(0), M.dressed, 12);
}
/** Lights side by side with cusped heads, on the wall or in front of it. */
export function lights(b: Builder, y0: number, y1: number, z0: number, z1: number, n: number, k: number, x: number, leaves = false) {
  const w = (y1 - y0) / n; follow(b, scaled(SLIM, k), [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], [x, y0, z0]]);
  for (let i = 0; i < n; i++) {
    const y = y0 + (i + 0.5) * w, a = w * 0.45, s = z1 - a * 1.75; if (i) follow(b, scaled(SLIM, k * 0.85), [[x, y0 + i * w, z0], [x, y0 + i * w, z1]]);
    follow(b, scaled(SLIM, k * 0.75), pointed(y, a, a * 1.7, s, 5).map(([q, z]): V3 => [x, q, z])); follow(b, scaled(SLIM, k * 0.55), trefoil(y, a * 0.88, s - a * 0.1).map(([q, z]): V3 => [x + 0.004, q, z]));
    if (leaves) for (const e of [-1, 1]) flower(b, [x, y + e * a * 0.72, z1 - a * 0.32], a * 0.26, [-1, 0, 0], M.dressed, undefined, 4);
  }
}

/** The desks and the bench: `y0` to `y1`. The clergy at the back have no bench in front of them, only a desk. */
function desks(b: Builder, y0: number, y1: number, both: boolean, late: boolean) {
  const E = 0.035, l = y0 + E, r = y1 - E, desk = (o: number, floor: number, n: number, low: number) => {
    // Sloping top with a lip, a shelf under it, and the panelled front that the next row sees.
    const z = floor + 0.97; beam(b, [[o - 0.34, z - 0.15], [o + 0.03, z - 0.03], [o + 0.045, z + 0.022], [o + 0.01, z + 0.03], [o - 0.005, z + 0.004], [o - 0.345, z - 0.118]], l, r); beam(b, [[o - 0.3, z - 0.34], [o - 0.03, z - 0.34], [o - 0.03, z - 0.318], [o - 0.3, z - 0.318]], l, r); beam(b, [[o - 0.055, floor], [o, floor], [o, z - 0.02], [o - 0.055, z - 0.02]], l, r);
    beam(b, [[o - 0.01, z - 0.1], [o + 0.022, z - 0.085], [o + 0.03, z - 0.05], [o - 0.01, z - 0.02]], l, r); lights(b, l + 0.03, r - 0.03, low, z - 0.12, n, 0.42, -o, late);
  };
  const end = (y: number, o: number, reach: number, floor: number, high: number, arm: number) => {
    const top = (q: number) => floor + lerp(high, arm, smooth(o + 0.07, o + 0.24, q)) + (reach > 0.1 ? 0.03 * Math.exp(-(((q - o - reach + 0.03) / 0.035) ** 2)) : 0), mid = o - 0.15;
    board(b, y, E, o - 0.37, o + Math.max(0.07, reach), top, floor, reach > 0.1 ? 30 : 6); poppyhead(b, [-mid, y, floor + high - 0.005], 0.2);
    onBoard(b, y, E, mid, (f) => { follow(f, scaled(SLIM, 0.42), onWall([[-0.18, floor + 0.12], [-0.18, floor + high - 0.09], [0.18, floor + high - 0.09], [0.18, floor + 0.12], [-0.18, floor + 0.12]])); lights(f, -0.15, 0.15, floor + 0.16, floor + high - 0.13, 2, 0.4, 0); follow(f, scaled(SLIM, 0.34), onWall(foiled([0, floor + high - 0.2], 0.0, 4))); });
  };
  desk(1.31, LOW, 5, LOW + 0.56);
  for (const y of [y0, y1]) end(y, 1.31, both ? 0.38 : 0, LOW, 1.22, 0.72);
  if (!both) return;
  beam(b, [[1.3, LOW + 0.42], [1.65, LOW + 0.42], [1.668, LOW + 0.44], [1.655, LOW + 0.465], [1.3, LOW + 0.465]], l, r); beam(b, [[1.46, LOW], [1.5, LOW], [1.5, LOW + 0.42], [1.46, LOW + 0.42]], l, r);
  desk(2.3, 0.0, 6, 0.2); for (const y of [y0, y1]) end(y, 2.3, 0, 0, 1.17, 1.17);
  beam(b, [[2.2, 0], [2.36, 0], [2.36, 0.1], [2.3, 0.17], [2.2, 0.17]], l, r);
}

/** How much light gets in among the seats and desks: worked out once in section, for points a hand's breadth apart, by looking out from each in every direction. */
export function sheltered(blocks: [number, number, number, number][], [w, h]: P2, step = 0.05): (out: number, z: number) => number {
  const nx = Math.ceil(w / step) + 1, nz = Math.ceil(h / step) + 1, solid = (o: number, z: number) => z < 0 || blocks.some((q) => o > q[0] && o < q[2] && z > q[1] && z < q[3]), sky = new Float32Array(nx * nz), D = 24;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { let free = 0; for (let k = 0; k < D; k++) { const a = ((k + 0.5) / D) * 2 * Math.PI, c = Math.cos(a) * step, s = Math.sin(a) * step; let o = i * step, z = j * step, n = 0; for (; n < 70; n++) { o += c; z += s; if (solid(o, z)) break; if (o > w || z > h) { n = 70; break; } } free += Math.min(1, (n / 70) ** 0.5 * (n >= 70 ? 1 : 0.55)); } sky[i + nx * j] = free / D; }
  return (out, z) => { const x = Math.min(nx - 1.001, Math.max(0, out / step)), y = Math.min(nz - 1.001, Math.max(0, z / step)), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; return lerp(lerp(sky[i + nx * j], sky[i + 1 + nx * j], u), lerp(sky[i + nx * (j + 1)], sky[i + 1 + nx * (j + 1)], u), v); };
}
/** Makes oak of whatever was built with the mason's tools, and works out how shut in each point of it is. */
export function oaken(b: Builder, inside: (out: number, z: number) => number, wear: number) {
  b.mats = b.mats.map((m) => (m === M.dressed || m === M.limned ? M.oak : m));
  b.verts.forEach((v) => { v.open = Math.min(1, v.open * Math.min(1, 0.12 + 1.5 * inside(-v.p[0] - v.n[0] * 0.07, v.p[2] + v.n[2] * 0.07))); v.wear = wear; });
}

/** Canopies of the older kind: a gable to each stall, standing out from the wall on thin shafts, with stars on the wall behind if the Victorians had their way. */
function gables(b: Builder, count: number, y0: number, painted: boolean) {
  const F = 0.44, spring = 2.12, a = STALL / 2 - 0.02, tip = 3.72, foot = spring + 0.34;
  for (let i = 0; i < count; i++) {
    const y = y0 + (i + 0.5) * STALL, arch = pointed(y, a, a * 1.75, spring, 9), rake: P2[] = [[y - a * 1.02, foot], [y - a * 0.5, (foot + tip) / 2], [y, tip], [y + a * 0.5, (foot + tip) / 2], [y + a * 1.02, foot]];
    follow(b, scaled(SLIM, 0.75), arch.map(([s, z]): V3 => [-F, s, z])); const inner = cusped(arch, a * 0.44); follow(b, scaled(SLIM, 0.5), inner.map(([s, z]): V3 => [-F + 0.004, s, z])); for (const k of [9, 19, 41, 51]) flower(b, [-F - 0.012, ...inner[k]], 0.022, [-1, 0, 0], M.dressed, undefined, 4);
    const over = (s: number) => foot + (tip - foot) * (1 - Math.abs(s - y) / (a * 1.02)), wide = [[y - STALL / 2, spring] as P2, ...arch, [y + STALL / 2, spring] as P2];
    b.grid(wide.length, 2, M.dressed, (k, j) => { const [s, z] = wide[k]; return { p: [-F + 0.02, s, j ? Math.max(foot + 0.02, over(s)) : z], n: [-1, 0, 0], u: 0, v: 0, open: 0.9 }; });
    b.grid(wide.length, 2, M.dressed, (k, j) => { const [s, z] = wide[wide.length - 1 - k]; return { p: [-F + 0.05, s, j ? Math.max(foot + 0.02, over(s)) : z], n: [1, 0, 0], u: 0, v: 0, open: 0.7 }; });
    follow(b, scaled(SLIM, 0.7), rake.map(([s, z]): V3 => [-F, s, z])); dress(b, rake.map(([s, z]): V3 => [-F - 0.01, s, z]), 0.075, 7, 0.1);
    const c: P2 = [y, foot + 0.42]; follow(b, scaled(SLIM, 0.42), Array.from({ length: 25 }, (_, k): V3 => { const t = (k / 24) * 2 * Math.PI; return [-F, c[0] + 0.125 * Math.cos(t), c[1] + 0.125 * Math.sin(t)]; })); follow(b, scaled(SLIM, 0.32), foiled(c, 0.12, i % 2 ? 4 : 3).map(([s, z]): V3 => [-F + 0.004, s, z])); flower(b, [-F + 0.01, ...c], 0.035);
    // A coved ceiling from the wall up to the back of the gable.
    b.grid(9, 2, painted ? M.starred : M.dressed, (k, j) => { const t = (k / 8) * (Math.PI / 2); return { p: [-(F - 0.03) * (1 - Math.cos(t)), y + (j - 0.5) * STALL, 2.42 + 0.44 * Math.sin(t)], n: unit([-Math.cos(t), 0, -Math.sin(t)]), u: 1 + (j ? 1 : 0) * 0.8, v: 2.4 + 0.6 * (k / 8), open: 0.75, layer: 5 }; });
  }
  for (let i = 0; i <= count; i++) {
    const y = y0 + i * STALL; b.shaft([-F, y, ELBOW + 0.05], 0.017, spring, M.dressed, 10); for (const [z, r] of [[ELBOW + 0.07, 0.03], [ELBOW + 0.1, 0.024], [spring - 0.015, 0.032], [spring - 0.045, 0.024]]) b.turn(flat([[r * 0.6, -0.012], [r, 0], [r * 0.6, 0.012]]), [-F, y, z], M.dressed, 10);
    pinnacle(b, [-F, y, spring], 0.026, 0.92, 0.55, M.dressed, 4);
  }
}

/** `count` stalls side by side, about y = 0. */
function row(p: Plan, count: number, both: boolean): Bay {
  const { stalls } = p.history, late = stalls.style === 'perp', b = new Builder(), sites: Site[] = [], g = stream(p.salt, 'stalls', both ? 'side' : 'turned'), L = count * STALL, y0 = -L / 2, reach = both ? 2.27 : 1.35, top = late ? CANOPIES + 0.5 : 3.0;
  // Platforms, and the back, which is panelled on both sides.
  beam(b, [[-0.02, 0.0], [reach, 0], [reach, LOW], [-0.02, LOW]], y0, -y0); beam(b, [[-0.02, LOW], [1.27, LOW], [1.27, HIGH], [-0.02, HIGH]], y0, -y0);
  for (const s of [-1, 1]) { b.rect([-reach, s * y0, 0], [reach, 0, 0], [0, 0, LOW], [0, -s, 0], M.dressed); b.rect([-1.27, s * y0, LOW], [1.27, 0, 0], [0, 0, HIGH - LOW], [0, -s, 0], M.dressed); }
  b.rect([0, y0, HIGH], [0, L, 0], [0, 0, top - HIGH], [-1, 0, 0], M.dressed); b.rect([0.08, y0, 0], [0, L, 0], [0, 0, top], [1, 0, 0], M.dressed); b.rect([0, y0, top], [0.08, 0, 0], [0, L, 0], [0, 0, 1], M.dressed);
  { const rear = new Builder(); lights(rear, y0, -y0, 0.35, 1.5, count, 0.5, 0); lights(rear, y0, -y0, 1.6, top - 0.1, count * 2, 0.45, 0); b.place(rear, 2, [0.08, 0]); }
  for (let i = 0; i < count; i++) {
    const y = y0 + (i + 0.5) * STALL, w = STALL / 2 - 0.05; seat(b, sites, g, y, i); rail(b, y); divider(b, y0 + i * STALL);
    // Two lights behind each head, and a flower in a ring where they meet.
    if (late) { lights(b, y - w, y + w, ELBOW + 0.12, CANOPIES - 0.32, 2, 0.45, 0); follow(b, scaled(SLIM, 0.36), onWall(foiled([y, CANOPIES - 0.18], 0.1, 4, Math.PI / 4))); flower(b, [0, y, CANOPIES - 0.18], 0.045); for (const s of [-1, 1]) follow(b, scaled(SLIM, 0.3), onWall(foiled([y + s * 0.17, CANOPIES - 0.18], 0.06, 3))); }
    else { lights(b, y - w, y + w, ELBOW + 0.12, 1.98, 2, 0.45, 0, true); if (stalls.painted) b.grid(2, 2, M.starred, (k, j) => ({ p: [-0.004, y - w + 2 * w * k, j ? 2.44 : 2.06], n: [-1, 0, 0], u: 1 + k * 0.8, v: 2.0 + 0.4 * j, open: 0.9, layer: 5 })); }
  }
  if (late) {
    const tab = canopy(), R = STALL / 2 - 0.055; for (let i = 0; i < count; i++) b.place(tab, 0, [0, y0 + (i + 0.5) * STALL, CANOPIES], R);
    for (let i = 0; i < count; i++) buttress(b, y0 + i * STALL, ELBOW + 0.06, [1.95, CANOPIES - 0.05], CANOPIES + 0.42, 4.2);
    cresting(b, 0.04, y0, -y0, top, 0.09);
  } else gables(b, count, y0, !!stalls.painted);
  if (both) desks(b, -DESK, DESK, true, late); else desks(b, y0 + 0.04, -y0 - 0.04, false, late);
  const inside = sheltered([[-0.2, 0, 0, top], [0, 0, both ? 2.26 : 1.34, LOW], [0, LOW, 1.27, HIGH], [0, SEAT - 0.05, 0.13, SEAT + 0.38], [0.02, ELBOW, 0.35, ELBOW + 0.05], [1.0, 1.0, 1.31, 1.12], [1.25, LOW, 1.31, 1.12], ...(both ? [[1.3, LOW + 0.42, 1.65, LOW + 0.46], [2.0, 0.84, 2.3, 0.95], [2.24, 0, 2.3, 0.95]] as [number, number, number, number][] : []), [0, CANOPIES + 0.1, late ? 0.24 : 0.42, CANOPIES + 0.3]], [2.9, 4.5]);
  oaken(b, inside, 0.5);
  return { stone: b, blockers: new Builder(), sites };
}
export const buildStalls = (p: Plan): Bay => row(p, ROW, true);
/** Those that face east, with their backs to the screen. */
export const buildTurned = (p: Plan): Bay => row(p, BACKED, false);

/** What closes a row at either end: a tall board, panelled on both sides, about y = 0. */
export function buildStallEnd(p: Plan): Bay {
  const b = new Builder(), late = p.history.stalls.style === 'perp', h = 0.045, high = late ? CANOPIES + 0.3 : 2.5, F = late ? 0.4 : 0.47;
  board(b, 0, h, -0.08, 0.6, (o) => lerp(high, ELBOW + 0.07, smooth(F, F + 0.012, o)), 0, 60);
  onBoard(b, 0, h, 0.2, (f) => { lights(f, -0.24, 0.24, 0.3, ELBOW - 0.1, 2, 0.5, 0, true); follow(f, scaled(SLIM, 0.5), onWall([[-0.26, ELBOW], [0.26, ELBOW]])); });
  onBoard(b, 0, h, 0.16, (f) => { lights(f, -0.2, 0.2, ELBOW + 0.12, high - 0.32, 2, 0.5, 0); follow(f, scaled(SLIM, 0.45), onWall(foiled([0, high - 0.17], 0.12, 4))); flower(f, [0, 0, high - 0.17], 0.05); });
  poppyhead(b, [-0.53, 0, ELBOW + 0.06], 0.17);
  const c = new Builder(); cresting(c, 0, -0.3, 0.02, high - 0.02, 0.12); b.place(c, 1, [-0.12, 0]);
  pinnacle(b, [-F + 0.05, 0, high - 0.02], 0.045, late ? 0.72 : 0.6, 0.62, M.dressed, 5); pinnacle(b, [0.02, 0, high - 0.02], 0.045, 0.5, 0.5, M.dressed, 4);
  oaken(b, () => 1, 0.5);
  return { stone: b, blockers: new Builder(), sites: [] };
}
