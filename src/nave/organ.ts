/**
 * The organ: a case of oak holding towers and rows of gilded pipes. It stands on the screen with a front to each side, or, where a cross has that place, over
 * the north stalls with one. Built about its own middle, a front facing -x with y along it.
 */
import type { V3 } from '../capital';
import { Builder, lerp, M, unit } from '../geometry/mesh';
import { stream } from '../rng';
import type { Bay } from './build';
import { ORGAN, organAt } from './choir';
import { tube } from './memorials';
import { foiled } from './parts';
import type { Plan } from './plan';
import { SLIM } from './profiles';
import { lights } from './stalls';
import { cresting, crocket, dress, flat, flower, follow, onWall, pinnacle, rounded, scaled } from './tabernacle';

type P2 = [number, number];
/** Mouldings, with x standing out and y up: a cornice, and the shelf that the pipes stand on. */
const CORNICE: P2[] = [[-0.03, -0.09], [0.012, -0.09], [0.016, -0.06], [0.035, -0.045], [0.04, -0.01], [0.085, 0.03], [0.095, 0.035], [0.095, 0.065], [0.105, 0.07], [0.105, 0.095], [-0.03, 0.1]], SHELF: P2[] = [[-0.03, -0.08], [0.02, -0.08], [0.05, -0.045], [0.055, -0.015], [0.075, -0.01], [0.075, 0.02], [0.03, 0.035], [-0.03, 0.035]];

/** A pipe standing on its foot, its mouth looking along `face` (an angle, π for -x). `paint` picks a pattern, 0 for plain gold. */
function pipe(b: Builder, [x, y, z]: V3, r: number, foot: number, top: number, face: number, paint: number) {
  const N = 20, ring = (rows: P2[], n: (i: number) => P2) => b.grid(rows.length, N + 1, M.brass, (i, j) => { const a = face + (j / N - 0.5) * 2 * Math.PI, [q, h] = rows[i], [out, up] = n(i); return { p: [x + Math.cos(a) * q, y + Math.sin(a) * q, z + h], n: unit([Math.cos(a) * out, Math.sin(a) * out, up]), u: j / N, v: h, open: 0.14 + 0.86 * Math.max(0, Math.cos((j / N - 0.5) * 2 * Math.PI)) ** 0.8, layer: paint }; });
  ring([[r * 0.26, 0], [r * 0.96, foot]], () => [1, -r / foot]); ring([[r, foot], [r, (foot + top) / 2], [r, top]], () => [1, 0]); ring([[r, top], [r * 0.9, top], [r * 0.9, top - 0.05]], (i) => (i < 2 ? [0, 1] : [-1, 0]));
  // The mouth: a slot, and over it the lip, pressed flat in the shape of a leaf.
  const on = (a: number, h: number, out: number): V3 => [x + Math.cos(face + a) * (r + out), y + Math.sin(face + a) * (r + out), z + h], w = 0.62, slot = r * 0.42;
  b.grid(2, 7, M.iron, (i, j) => { const a = lerp(-w, w, j / 6); return { p: on(a, foot + 0.004 + i * slot, 0.0012), n: [Math.cos(face + a), Math.sin(face + a), 0], u: 0, v: 0, open: 0.4 }; });
  for (const [h0, high, up] of [[foot + slot, r * 2.6, 1], [foot, foot * 0.42, -1]]) b.grid(9, 7, M.brass, (i, j) => { const t = i / 8, a = lerp(-w, w, j / 6) * Math.sqrt(Math.max(0, 1 - t ** 1.7)), q = up < 0 ? r * lerp(0.96, 0.62, t) - r : 0; return { p: on(a, h0 + up * t * high, q + 0.0035 * (1 - t) + 0.0012), n: unit([Math.cos(face + a * 0.35), Math.sin(face + a * 0.35), up * 0.12]), u: 0.5, v: 0, open: 1, layer: 4 }; });
}
/** Carving that hides the tops of the pipes: leaves in two scrolls, meeting in the middle. `at` puts a point across (-1 to 1) and up the board. */
function shade(b: Builder, half: number, z: number, drop: number, at: (s: number, z: number) => { p: V3; out: V3; side: V3 }) {
  const N = 20, low = (s: number) => z - drop * (0.42 + 0.58 * Math.abs(s) ** 1.6) - 0.02 * Math.cos(s * 14);
  for (const f of [1, -1]) b.grid(N + 1, 3, M.oak, (i, j) => { const s = f * lerp(-1, 1, i / N), o = at(s, lerp(low(s), z, j / 2)); return { p: f > 0 ? o.p : [o.p[0] - o.out[0] * 0.014, o.p[1] - o.out[1] * 0.014, o.p[2]], n: f > 0 ? o.out : [-o.out[0], -o.out[1], 0], u: 0, v: 0, open: 0.8, layer: 1 }; });
  const n = Math.max(2, Math.round(half / 0.1)); for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const s = e * (0.12 + (0.84 * (i + 0.5)) / n), q = at(s, lerp(low(s), z, 0.22)), k = Math.min(0.13, drop * 0.42); crocket(b, q.p, unit([q.side[0] * e * 0.8 + q.out[0] * 0.5, q.side[1] * e * 0.8 + q.out[1] * 0.5, 0]), [0, 0, i % 2 ? 1 : -1], k * (0.75 + 0.35 * Math.abs(s)), M.brass, 9); }
  const c = at(0, z - drop * 0.24); flower(b, c.p, drop * 0.15, c.out, M.brass, undefined, 6);
}

interface Field { y: number; half: number; tower: boolean; high: number }
/** One face of the case, on the plane x = 0. */
function front(b: Builder, p: Plan, w: number, high: number) {
  const { style } = p.history.organ, old = style === 'classical', g = stream(p.salt, 'organ'), { foot } = ORGAN, tall = g.pick([0, 1]), mid = old ? 0.36 : 0.4, end = old ? 0.3 : 0.34, flatHalf = (w - mid - 2 * end - 0.16) / 2, coat = old ? 4 : g.int(1, 3), many = g.pick([7, 9]);
  // The middle tower stands above the others, or they above it.
  const fields: Field[] = [{ y: 0, half: mid, tower: true, high: high - (tall ? 0 : 0.75) }]; for (const s of [-1, 1]) fields.push({ y: s * (mid + 0.08 + flatHalf), half: flatHalf, tower: false, high: high - 1.45 }, { y: s * (w - end), half: end, tower: true, high: high - (tall ? 0.75 : 0) });
  for (const f of fields) {
    const { y, half, tower, high: top } = f, toe = foot + (tower ? 0.0 : 0.12), roof = top - 0.1;
    // Darkness behind the pipes.
    b.rect([0.12, y - half, foot], [0, 2 * half, 0], [0, 0, top - foot], [-1, 0, 0], M.oak, 0.12);
    if (tower && old) {
      // A round tower: pipes in half a circle, on a corbel like half a turnip, under a crown or a mitre.
      const R = half - 0.02, n = 7, r = ((Math.PI * R) / n / 2) * 0.93, ring = (pts: P2[], z: number, gold = false) => { const make = () => b.turn(flat(pts.map(([x, h]): P2 => [R + x, h])), [0, y, z], gold ? M.brass : M.oak, 40); if (gold) make(); else level(b, make); };
      for (let i = 0; i < n; i++) { const a = Math.PI * (0.5 + (i + 0.5) / n), e = Math.abs(i - (n - 1) / 2); pipe(b, [Math.cos(a) * (R - r * 0.6), y + Math.sin(a) * (R - r * 0.6), toe + 0.035], r, 0.3 + 0.055 * e, roof - toe - 0.02, a, coat); }
      ring(SHELF, toe); ring(CORNICE, top);
      b.turn(rounded([[0.012, -0.72], [0.045, -0.7], [0.05, -0.65], [0.03, -0.61], [0.06, -0.55], [R * 0.62, -0.4], [R * 0.95, -0.22], [R, -0.08]]), [0, y, toe], M.oak, 32); ring([[0.0, -0.3], [0.03, -0.29], [0.035, -0.265], [0.02, -0.24], [0, -0.23]].map(([q, h]): P2 => [q - 0.02, h]), toe + 0.11, true); for (let i = 0; i < 7; i++) { const a = Math.PI * (0.5 + (i + 0.5) / 7), d: V3 = [Math.cos(a), Math.sin(a), 0]; crocket(b, [d[0] * R * 0.36, y + d[1] * R * 0.36, toe - 0.47], unit([d[0] * 0.8, d[1] * 0.8, 0.5]), [0, 0, 1], 0.14, M.oak, 12); }
      shade(b, half, roof, 0.4, (s, z) => { const a = Math.PI + s * 1.42, o: V3 = [Math.cos(a), Math.sin(a), 0]; return { p: [o[0] * (R + 0.018), y + o[1] * (R + 0.018), z], out: o, side: [-o[1], o[0], 0].map((v) => -v) as V3 }; });
      b.grid(2, 33, M.oak, (i, j) => { const a = (j / 32) * 2 * Math.PI, q = i * (R + 0.09); return { p: [Math.cos(a) * q, y + Math.sin(a) * q, top + 0.098], n: [0, 0, 1], u: 0, v: 0, open: 1 }; });
      b.turn(rounded([[0.2, 0], [0.21, 0.04], [0.13, 0.1], [0.1, 0.22], [0.15, 0.3], [0.19, 0.33], [0.19, 0.36], [0.001, 0.365]]), [-0.12, y, top + 0.095], M.oak, 24); if (y) mitre(b, [-0.12, y, top + 0.45], 0.19); else crown(b, [-0.12, y, top + 0.45], 0.25);
    } else {
      const deep = tower ? 0.16 : 0, n = tower ? 5 : many, r = (half / n) * 0.95, x = -deep, foot0 = (i: number) => 0.3 + (tower ? 0.05 : 0.07) * Math.abs(i - (n - 1) / 2), line = (pts: P2[], z: number) => level(b, () => { b.run(flat(pts), [x, y - half - 0.03, z], [x, y + half + 0.03, z], [-1, 0, 0], [0, 0, 1], M.oak); if (tower) for (const s of [-1, 1]) b.run(flat(pts), [0.05, y + s * (half + 0.03), z], [x, y + s * (half + 0.03), z], [0, s, 0], [0, 0, 1], M.oak); });
      const rows: [number, number][] = tower ? [[toe, top]] : [[toe, lerp(toe, top, 0.56)], [lerp(toe, top, 0.56), top]];
      for (const [z0, z1] of rows) {
        for (let i = 0; i < n; i++) pipe(b, [x + r * 0.4, y + ((i + 0.5) / n - 0.5) * 2 * half, z0 + 0.035], r, foot0(i) * (z1 - z0 > 1.6 ? 1 : 0.7), z1 - z0 - 0.16, Math.PI, coat);
        line(SHELF, z0); shade(b, half, z1 - 0.09, tower ? 0.42 : 0.3, (s, z) => ({ p: [x - r * 0.7, y + s * half, z], out: [-1, 0, 0], side: [0, 1, 0] }));
      }
      line(CORNICE, top); b.rect([x - 0.09, y - half - 0.03, top + 0.098], [0.4 + deep, 0, 0], [0, 2 * half + 0.06, 0], [0, 0, 1], M.oak);
      if (tower) {
        for (const s of [-1, 1]) { b.rect([x, y + s * half, toe], [0.3, 0, 0], [0, 0, top - toe], [0, s, 0], M.oak); b.rect([x, y + s * (half + 0.03), toe], [0.3, 0, 0], [0, 0, top - toe], [0, s, 0], M.oak); b.block([x - 0.035, y + s * half - (s > 0 ? 0 : 0.045), toe], [x + 0.03, y + s * half + (s > 0 ? 0.045 : 0), top - 0.05], M.oak); studs(b, x - 0.035, y + s * (half - 0.0225), toe + 0.05, top - 0.1, 0.017); pinnacle(b, [x, y + s * (half + 0.01), top + 0.09], 0.036, 0.3, 0.5, M.oak, 4); }
        const gable: V3[] = [[x - 0.02, y - half, top + 0.1], [x - 0.02, y - half * 0.5, top + 0.52], [x - 0.02, y, top + 0.94], [x - 0.02, y + half * 0.5, top + 0.52], [x - 0.02, y + half, top + 0.1]]; follow(b, scaled(SLIM, 0.8), gable, M.oak); dress(b, gable, 0.1, 6, 0.14, M.brass); b.grid(3, 2, M.oak, (i, j) => ({ p: [x + 0.01, y + (i - 1) * half, i === 1 && j ? top + 0.92 : top + 0.1], n: [-1, 0, 0], u: 0, v: 0, open: 0.9 }));
        for (const f of [1, -1]) follow(b, scaled(SLIM, 0.5), foiled([y, top + 0.38], half * 0.42, 4).map(([s, z]): V3 => [x + (f > 0 ? 0 : 0.004), s, z]), M.brass); flower(b, [x, y, top + 0.38], 0.05, [-1, 0, 0], M.brass);
        // Brackets under what stands forward.
        b.grid(9, 2, M.oak, (i, j) => { const t = (i / 8) * (Math.PI / 2); return { p: [x * Math.sin(t), y + (j - 0.5) * 2 * half, toe - 0.06 - 0.34 * (1 - Math.sin(t))], n: unit([-Math.cos(t), 0, -0.7]), u: 0, v: 0, open: 0.7, layer: 1 }; });
      } else if (old) {
        // Two scrolls that rise towards an urn.
        for (const s of [-1, 1]) { const c: P2 = [half * 0.7, 0.13]; tube(b, Array.from({ length: 41 }, (_, i): V3 => { const t = i / 40, turn = Math.min(1, t / 0.6), a = -Math.PI * 0.5 - 2.6 * Math.PI * (1 - turn), r = 0.035 + 0.075 * turn, k = Math.max(0, (t - 0.6) / 0.4), u = c[0] + (k ? 0 : Math.cos(a) * r) - k * (half * 0.55), h = k ? c[1] - 0.11 + 0.3 * k ** 1.6 : c[1] + Math.sin(a) * r; return [-0.02, y + s * u, top + 0.115 + h]; }), (t) => 0.022 * (0.75 + 0.5 * Math.sin(Math.PI * t)), M.brass, 8); flower(b, [-0.03, y + s * c[0], top + 0.245], 0.035, [-1, 0, 0], M.brass); }
        b.turn(rounded([[0.07, 0], [0.075, 0.03], [0.03, 0.07], [0.03, 0.1], [0.09, 0.2], [0.105, 0.29], [0.07, 0.33], [0.08, 0.35], [0.04, 0.39], [0.015, 0.45], [0.02, 0.48], [0.001, 0.51]]), [0, y, top + 0.095], M.brass, 24);
      }
      else { const c = new Builder(); cresting(c, -0.03, y - half, y + half, top + 0.09, 0.14, M.oak); b.place(c, 0); }
    }
  }
  // Posts between them, from the shelf to the lower of the two cornices they part.
  for (const s of [-1, 1]) for (const y of [mid + 0.04, w - 2 * end - 0.04]) { const top = high - 1.45; b.block([-0.05, s * y - 0.045, foot - 0.02], [0.12, s * y + 0.045, top + 0.08], M.oak); if (!old) { studs(b, -0.05, s * y, foot + 0.12, top - 0.1, 0.03); continue; } follow(b, scaled(SLIM, 0.35), onWall([[s * y - 0.022, foot + 0.12], [s * y - 0.022, top - 0.1], [s * y + 0.022, top - 0.1], [s * y + 0.022, foot + 0.12], [s * y - 0.022, foot + 0.12]], 0.05), M.brass); flower(b, [-0.05, s * y, foot + 0.05], 0.03, [-1, 0, 0], M.brass); }
}
/** Whatever oak `make` adds has its grain running level, as in a beam. */
function level(b: Builder, make: () => void) { const from = b.verts.length; make(); for (let i = from; i < b.verts.length; i++) b.verts[i].layer = 1; }
/** Squares of red and blue up a post, with a gold flower on each, as the Victorians liked. */
function studs(b: Builder, x: number, y: number, z0: number, z1: number, half: number) {
  const n = Math.round((z1 - z0) / (half * 2.6)), step = (z1 - z0) / n; for (let i = 0; i < n; i++) { const z = z0 + i * step; b.grid(2, 2, M.limned, (k, j) => ({ p: [x - 0.002, y + (2 * j - 1) * half, z + 0.006 + k * (step - 0.012)], n: [-1, 0, 0], u: 0, v: 0, open: 0.95, layer: 4 + (i % 2) })); flower(b, [x - 0.002, y, z + step / 2], half * 0.72, [-1, 0, 0], M.brass, undefined, 3); }
}
/** A king's crown: the organ came back with him. */
function crown(b: Builder, [x, y, z]: V3, r: number) {
  b.turn(rounded([[r * 0.94, 0], [r * 1.05, r * 0.06], [r, r * 0.16], [r, r * 0.3], [r * 1.05, r * 0.38], [r * 0.96, r * 0.44], [r * 0.9, r * 0.4]]), [x, y, z], M.brass, 32);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * Math.PI, d: V3 = [Math.cos(a), Math.sin(a), 0]; if (i % 2) crocket(b, [x + d[0] * r, y + d[1] * r, z + r * 0.4], d, [0, 0, 1], r * 0.42, M.brass, 9); else tube(b, Array.from({ length: 11 }, (_, k): V3 => { const t = (k / 10) * (Math.PI / 2), q = r * (Math.cos(t) * (1 + 0.55 * Math.sin(2 * t))); return [x + d[0] * q, y + d[1] * q, z + r * (0.4 + 1.05 * Math.sin(t))]; }), () => r * 0.07, M.brass, 8); }
  b.turn(rounded([[0.001, 0], [r * 0.14, r * 0.04], [r * 0.2, r * 0.18], [r * 0.14, r * 0.34], [0.004, r * 0.4]]), [x, y, z + r * 1.4], M.brass, 16); b.block([x - r * 0.04, y - r * 0.04, z + r * 1.78], [x + r * 0.04, y + r * 0.04, z + r * 2.2], M.brass); b.block([x - r * 0.04, y - r * 0.15, z + r * 1.94], [x + r * 0.04, y + r * 0.15, z + r * 2.03], M.brass);
}
/** A bishop's mitre, seen from the front: two horns, with a band and jewels. */
function mitre(b: Builder, [x, y, z]: V3, r: number) {
  const N = 28, high = (a: number) => r * (1.0 + 1.25 * Math.abs(Math.cos(a)) ** 0.9), at = (a: number, t: number): V3 => { const q = r * (1 + 0.22 * Math.sin(t * 2.4) - 0.42 * t ** 3 * Math.abs(Math.cos(a))); return [x + Math.cos(a) * q * 0.7, y + Math.sin(a) * q, z + 0.02 + t * high(a)]; };
  for (const f of [1, -1]) b.grid(9, N + 1, M.brass, (i, j) => { const a = (j / N) * 2 * Math.PI, t = i / 8; return { p: at(a, t), n: unit([f * Math.cos(a) * 1.3, f * Math.sin(a), f * 0.25 * t]), u: 0, v: 0, open: f > 0 ? 1 : 0.4 }; });
  tube(b, Array.from({ length: N + 1 }, (_, j) => at((j / N) * 2 * Math.PI, 0.05)), () => r * 0.1, M.brass, 8); tube(b, Array.from({ length: 9 }, (_, i) => { const q = at(Math.PI, i / 8); return [q[0] - 0.004, q[1], q[2]] as V3; }), () => r * 0.07, M.brass, 8);
}

export function buildOrgan(p: Plan): Bay {
  const { organ } = p.history, both = organ.place === 'screen', b = new Builder(), { deep, foot } = ORGAN, w = ORGAN.half[organ.place], high = ORGAN.high[organ.place], face = new Builder(), low = w - 0.42;
  b.wear = 0.3; face.wear = 0.3; front(face, p, w, high);
  // The lower case, narrower, with panels; on the screen most of it is behind the parapet.
  face.rect([0.1, -low, 0], [0, 2 * low, 0], [0, 0, foot], [-1, 0, 0], M.oak); { const q = new Builder(); lights(q, -low, low, 0.1, foot - 0.36, Math.round(low * 3.4), 1.1, 0.1, true); q.mats = q.mats.map((m) => (m === M.dressed ? M.oak : m)); face.place(q, 0); }
  face.grid(9, 2, M.oak, (i, j) => { const t = (i / 8) * (Math.PI / 2); return { p: [0.1 - 0.1 * Math.sin(t), (j - 0.5) * 2 * w, foot - 0.07 - 0.26 * Math.cos(t)], n: unit([-1, 0, -0.8]), u: 0, v: 0, open: 0.7, layer: 1 }; });
  b.place(face, 0, [-deep / 2, 0]); if (both) b.place(face, 2, [deep / 2, 0]);
  // Sides, a roof, and a plain back for the kind that has only one front.
  const top = high - 1.45, x0 = -deep / 2 + 0.1; for (const s of [-1, 1]) { b.rect([x0, s * w, foot - 0.1], [deep - 0.2, 0, 0], [0, 0, top - foot + 0.1], [0, s, 0], M.oak); b.rect([x0, s * low, 0], [deep - 0.2, 0, 0], [0, 0, foot], [0, s, 0], M.oak); const q = new Builder(); lights(q, -deep / 2 + 0.14, deep / 2 - 0.14, foot + 0.05, top - 0.1, 2, 1, 0); q.mats = q.mats.map((m) => (m === M.dressed ? M.oak : m)); b.place(q, s > 0 ? 3 : 1, [0, s * w]); level(b, () => b.run(flat(CORNICE), [-deep / 2, s * w, top], [deep / 2, s * w, top], [0, s, 0], [0, 0, 1], M.oak)); }
  b.rect([x0, -w, foot - 0.1], [deep - 0.2, 0, 0], [0, 2 * w, 0], [0, 0, -1], M.oak); b.rect([x0, -w, top + 0.05], [deep - 0.2, 0, 0], [0, 2 * w, 0], [0, 0, 1], M.oak);
  // Whatever stands above the roof has a back of its own.
  if (!both) { const q = new Builder(); q.rect([0, -w, foot - 0.1], [0, 2 * w, 0], [0, 0, top - foot + 0.1], [-1, 0, 0], M.oak); q.rect([0, -low, 0], [0, 2 * low, 0], [0, 0, foot], [-1, 0, 0], M.oak); b.place(q, 2, [deep / 2 - 0.1, 0]); }
  const back = new Builder(); { const mid = 0.36, end = 0.32; for (const [y, h] of [[0, mid], [w - end, end], [-(w - end), end]] as P2[]) { back.rect([0, y - h, top], [0, 2 * h, 0], [0, 0, high - 0.75 - top], [-1, 0, 0], M.oak); } } if (!both) b.place(back, 2, [-deep / 2 + 0.2, 0]);
  if (!both) {
    // It hangs out over the stalls on a coved floor with ribs.
    const from = deep / 2 - 0.02, reach = deep, cove = (t: number, y: number): V3 => [from - reach * Math.sin(t), y, -0.02 - 0.42 * (Math.cos(t))]; b.grid(11, 2, M.oak, (i, j) => { const t = (i / 10) * (Math.PI / 2); return { p: cove(t, (j - 0.5) * 2 * low), n: unit([-Math.cos(t) * 0.6, 0, -Math.sin(t) - 0.2]), u: 0, v: 0, open: 0.7, layer: 1 }; });
    for (let i = 0; i <= 6; i++) tube(b, Array.from({ length: 11 }, (_, k) => cove((k / 10) * (Math.PI / 2), lerp(-low, low, i / 6))), () => 0.03, M.oak, 8); level(b, () => b.run(flat(SHELF), [-deep / 2 + 0.03, -low, 0], [-deep / 2 + 0.03, low, 0], [-1, 0, 0], [0, 0, 1], M.oak));
    for (const s of [-1, 1]) b.grid(11, 2, M.oak, (i, j) => { const t = (i / 10) * (Math.PI / 2), q = cove(t, s * low); return { p: j ? q : [q[0], q[1], 0], n: [0, s, 0], u: 0, v: 0, open: 0.9 }; });
  }
  const up = new Builder(); up.place(b, 0, [0, 0, organAt(p)[2]]);
  return { stone: up, blockers: new Builder(), sites: [] };
}
