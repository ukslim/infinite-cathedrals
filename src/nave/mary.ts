/**
 * Mary as she was carved before our own time. Standing and crowned with the child on her arm she is one of the saints (`Virgin` in `saintly.ts`). Here she sits: upright on a
 * throne with the child on her knees, as she was carved about 1150, or with her dead son across them, as from about 1400. Set out like the saints, soles at y = 0.
 */
import type { V3 } from '../capital';
import { type Builder, cross, lerp, M, unit, type Material } from '../geometry/mesh';
import { bell, Carver, fold, line, noise, shade, smooth, trunk } from '../people/carver';
import { BLESSING, type Pose } from '../people/face';
import type { Rng } from '../rng';
import { add, box, by, CARRY, type Frame, frame, hairy, hand, opened, pot, ROBE, shoe } from './statue';

export const LIMP: Pose = { bend: [[0.3, 0.2], [0.35, 0.3], [0.4, 0.32], [0.45, 0.35], [0.5, 0.35]], lean: [-0.35, -0.04, 0, 0.05, 0.1] }, FLAT: Pose = { bend: [[0.1, 0.15], [0.1, 0.16], [0.1, 0.16], [0.12, 0.18], [0.16, 0.2]], lean: [-0.45, -0.06, 0, 0.06, 0.14] };
/** A child of about a year, who sits at the origin of `f` in a long shirt, looking along its z. `e` is the side of the hand that blesses; the other holds an apple. */
export function infant(c: Carver, f: Frame, e: number, size = 1) {
  const { g } = c, seed = g.range(0, 90), F: Frame = (p) => f(by(p, size)), limb = (pts: [V3, number, number?][], nu: number, nv: number, bump?: (t: number, a: number) => number, front?: V3) => c.limb(pts.map(([p, r, s]): [V3, number, number] => [F(p), r * size, (s ?? r) * size]), nu, nv, bump && ((t, a) => size * bump(t, a)), front);
  c.mark('white'); limb([[[0, -0.035, 0], 0.088, 0.078], [[0, 0.05, 0.004], 0.08, 0.072], [[0, 0.14, 0.004], 0.08, 0.066], [[0, 0.2, -0.004], 0.07, 0.05], [[0, 0.232, -0.01], 0.03, 0.03]], 40, 48, (t, a) => 0.009 * (fold(a * 2.6 + 0.5 * noise(t * 4 + seed, a)) - 0.5) * smooth(0.95, 0.7, t));
  // One long shirt goes over both his knees, and sags between them. His feet show under it.
  limb([[[0, -0.01, 0.0], 0.094, 0.06], [[0, 0.0, 0.07], 0.108, 0.056], [[0, -0.006, 0.128], 0.106, 0.05], [[0, -0.066, 0.148], 0.1, 0.042], [[0, -0.138, 0.132], 0.108, 0.046]], 60, 64, (t, a) => (-0.02 * bell(a, 0.45) * smooth(0.15, 0.4, t) + 0.006 * (fold(t * 6.5 + 0.9 * Math.cos(a * 2) + 0.3 * Math.sin(a + seed)) - 0.5) * smooth(0, 0.2, t) * smooth(0.95, 0.6, t) + 0.007 * (fold(a * 2.9 + seed) - 0.5) * smooth(0.55, 0.85, t)), (([o, q]: V3[]) => [q[0] - o[0], q[1] - o[1], q[2] - o[2]] as V3)([f([0, 0, 0]), f([0, 0.8, 0.5])]));
  for (const s of [-1, 1]) {
    c.mark('skin'); limb([[[s * 0.05, -0.12, 0.125], 0.02], [[s * 0.05, -0.16, 0.13], 0.019], [[s * 0.053, -0.176, 0.155], 0.018, 0.014], [[s * 0.056, -0.186, 0.185], 0.015, 0.009]], 20, 14); c.mark('white');
  }
  // A large head for so small a body.
  const k = 0.72 * size, tilt = g.range(-0.08, 0.08), head: Frame = ([x, y, z]) => f([(x + tilt * y) * k, 0.326 * size + y * k * (y < -0.02 ? 0.8 : 1), 0.05 * size + z * k]);
  hairy(c, head, { kind: 'woman', hair: 'soft' }, seed, { thin: 0, hump: 0, beak: 0, bones: 0, hollow: 0, snub: 0.7, smiling: 0.35, grieving: 0, shut: 0 }, k); c.mark('skin'); limb([[[0, 0.2, -0.008], 0.03], [[0, 0.285, 0.012], 0.03]], 6, 16);
  c.mark('white'); const wrist: V3 = [e * 0.1, 0.165, 0.125], other: V3 = [-e * 0.07, 0.085, 0.125]; for (const [s, w, elbow] of [[e, wrist, [e * 0.118, 0.1, 0.04]], [-e, other, [-e * 0.118, 0.09, 0.02]]] as [number, V3, V3][]) limb([[[s * 0.05, 0.195, -0.005], 0.028], [[s * 0.082, 0.18, 0], 0.033], [elbow, 0.03], [w, 0.024]], 30, 20, (t, a) => 0.004 * (fold(t * 6 + 0.4 * Math.sin(a * 2)) - 0.5));
  c.mark('skin'); const way = (v: V3): V3 => { const o = f([0, 0, 0]), q = f(v); return [q[0] - o[0], q[1] - o[1], q[2] - o[2]]; };
  hand(c, e, F(wrist), way([0.05 * e, 0.95, 0.3]), way([-e * 0.1, -0.3, 0.95]), BLESSING, 0.5 * size); hand(c, -e, F(other), way([e * 0.5, 0.1, 0.8]), way([0, 1, 0]), CARRY, 0.5 * size);
  c.mark('gold'); c.ball(F(add(other, [e * 0.022, 0.026, 0.036])), [0.024 * size, 0.023 * size, 0.024 * size]);
}

/** How far lower somebody is who sits. */
export const DOWN = 0.42;
const SEAT = DOWN + 0.5;
/** Where the cloth over her knees runs, from the waist to the ground: height, how far in front, which way it faces there (height, front), and half its width. */
const LAP = line([[0, 0.6, 0.11, 0.55, 0.8, 0.16], [0.16, 0.565, 0.16, 0.97, 0.22, 0.2], [0.42, 0.575, 0.36, 0.95, 0.3, 0.225], [0.54, 0.53, 0.435, 0.55, 0.83, 0.23], [0.66, 0.4, 0.43, 0.06, 1, 0.225], [0.86, 0.17, 0.425, -0.03, 1, 0.24], [1, 0.012, 0.45, -0.1, 1, 0.262]]);
/** Somebody in robes, a mantle and a veil, sitting. `apart` is how far her knees are from each other, and `old` has the folds lie in rings, as they did in the 12th century. */
export function sitting(c: Carver, seed: number, head: Frame, crowned: boolean, mood: Parameters<typeof hairy>[4], apart: number, old: boolean, /** Somebody else than her. */ who: Parameters<typeof hairy>[2] = { kind: 'woman', hair: 'veil', ...(crowned && { hat: 'crown' as const }) }) {
  const { g } = c, n = g.range(3.2, 4.2);
  c.mark('robe'); trunk(c, ROBE, () => SEAT - 0.02, 1.47, (y, a) => { const w = fold(a * n * 1.5 + 0.4 * noise(a * 2, y * 5 + seed)); return { d: 0.01 * w * smooth(1.36, 1.12, y) + 0.012 * bell(y - 1.06, 0.03) - 0.008 * bell(y - 1.02, 0.016), v: 0.5 + 0.5 * w }; }, 50, 130, 2.5);
  opened(c, seed, SEAT - 0.06); hairy(c, head, who, seed, mood, 1, true);
  for (const v of c.b.verts) v.p = [v.p[0], v.p[1] - DOWN, v.p[2]]; for (const s of c.strokes) s.pts = s.pts.map(([x, y, z]): V3 => [x, y - DOWN, z]);
  // The mantle over her knees. Each leg stands out; the cloth sags between them, and falls from the knees to the ground.
  const cloth = (u: number, a: number): { p: V3; w: number } => {
    const [y, z, ny, nz, half] = LAP(u), s = Math.sin(a), q = Math.cos(a), x = Math.sign(s) * Math.abs(s) ** 0.82 * half, shin = smooth(0.5, 0.66, u), thigh = smooth(0.06, 0.2, u), leg = bell(Math.abs(x) - apart, 0.062), sag = bell(x, apart * 0.62), long = u * 1.5;
    const ring = fold(long * (old ? 15 : 10) + (1 - (Math.hypot(x, 0.03) / apart - 1) ** 2) * (old ? 2.1 : 1.3) * (1 - 0.3 * shin) + 0.25 * noise(x * 9, long * 3 + seed)), fall = fold(x * 21 + 0.8 * (noise(x * 7 + seed, u * 4) - 0.5) + seed), straight = shin * smooth(old ? 0.75 : 0.56, 0.95, u), w = lerp(ring, fall, straight), deep = lerp(0.011 + 0.014 * sag, 0.03, straight) * thigh * (1 - 0.5 * leg * (1 - straight));
    const out = 0.036 * leg * thigh * (1 - 0.6 * straight) - 0.04 * sag * thigh * (1 - 0.5 * straight) + deep * (w - 0.5), back = 0.19 * (1 - Math.max(0, q) ** 0.75) + (q < 0 ? -q * 0.1 : 0); return { p: [x + Math.sign(s) * s * s * (w - 0.5) * 0.012, y + ny * (out - back), z + nz * (out - back)], w };
  };
  c.mark('mantle'); c.sheet(150, 150, (u, v) => cloth(u, lerp(-1.75, 1.75, v)).p, (u, v) => { const [y, z, ny, nz] = LAP(u), x = cloth(u, lerp(-1.75, 1.75, v)).p[0]; return [x * 0.6, y - ny * 0.15, z - nz * 0.15]; }, (u, v) => 0.45 + 0.55 * cloth(u, lerp(-1.75, 1.75, v)).w);
  c.sheet(3, 150, (u, v) => { const { p } = cloth(1, lerp(-1.75, 1.75, v)); return [p[0], p[1] + 0.008 * u, lerp(p[2], 0.2, u)]; }, () => [0, 9, 0], () => 0.4);
  c.mark('wood'); for (const s of [-1, 1]) shoe(c, s, 0.33);
}
/** Sleeve, from the shoulder of somebody sitting to the wrist. */
export const arm = (c: Carver, s: number, elbow: V3, to: V3, seed: number, wide = 0.05) => { c.mark('robe'); c.limb([[[s * 0.1, 1.37 - DOWN, -0.012], 0.03], [[s * 0.155, 1.345 - DOWN, -0.01], 0.05], [lerpV([s * 0.19, 1.3 - DOWN, 0], elbow, 0.4), wide * 1.05], [elbow, wide * 1.05, wide * 1.1], [lerpV(elbow, to, 0.55), wide * 0.95, wide * 1.12], [to, wide * 0.72, wide * 0.8]], 54, 34, (t, a) => 0.007 * fold(t * 8 + 0.6 * Math.sin(a * 2 + seed)) * smooth(0.02, 0.2, t) + 0.005 * smooth(0.95, 0.97, t)); };
const lerpV = (a: V3, b: V3, t: number): V3 => [0, 1, 2].map((i) => lerp(a[i], b[i], t)) as V3;
/** A head that turns on its neck: how far it nods, turns to her left, and leans to her right. Eyes at the height they have when standing. */
export const facing = (nod: number, yaw: number, tilt: number): Frame => (p) => { const rot = (a: number, x: number, y: number): [number, number] => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; let [x, y, z] = [p[0], p[1] + 0.13, p[2] + 0.07]; const turn = smooth(-0.1, 0.02, y); [y, z] = rot(nod, y, z); [z, x] = rot(yaw * turn, z, x); [x, y] = rot(tilt * turn, x, y); return [x, y + 1.47, z - 0.035]; };
/** What she sits on: a box with arches along it, and posts with knobs where it is a throne. */
export function seat(c: Carver, grand: boolean) {
  c.mark('wood'); const f: Frame = (p) => p, x = grand ? 0.34 : 0.3, top = 0.47; box(c, f, [-x + 0.03, 0.04, -0.2], [x - 0.03, top - 0.03, 0.2]); box(c, f, [-x, 0, -0.215], [x, 0.045, 0.235]); box(c, f, [-x, top - 0.035, -0.215], [x, top, 0.225]);
  if (!grand) return;
  for (const s of [-1, 1]) for (const z of [-0.19, 0.2]) { const high = z < 0 ? 0.98 : 0.74, o = (y: number): Frame => frame([s * (x - 0.005), y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1]); pot(c, o(0.04), [[0, 0.036], [0.03, 0.036], [0.04, 0.024], [0.2, 0.027], [0.21, 0.035], [0.235, 0.035], [0.245, 0.025], [high - 0.13, 0.023], [high - 0.12, 0.034], [high - 0.1, 0.034], [high - 0.09, 0.016], [high - 0.075, 0.034], [high - 0.05, 0.04], [high - 0.025, 0.034], [high - 0.006, 0.014], [high, 0.001]], 20); }
  box(c, f, [-x + 0.02, top, -0.205], [x - 0.02, 0.84, -0.18]); for (const s of [-1, 1]) { box(c, f, [s * (x - 0.005) - 0.014, 0.66, -0.18], [s * (x - 0.005) + 0.014, 0.69, 0.19]); for (let i = 0; i < 3; i++) pot(c, frame([s * (x - 0.005), top, -0.09 + i * 0.095], [1, 0, 0], [0, 1, 0], [0, 0, 1]), [[0, 0.016], [0.03, 0.01], [0.16, 0.01], [0.19, 0.016]], 12); }
}
/** Carves her, and returns how high she reaches. */
export function carveMary(c: Carver, form: 'throne' | 'pity'): number {
  const { g } = c, seed = g.range(0, 90);
  if (form === 'throne') {
    // She looks straight ahead, and so does he: she is the seat, and he the one who sits in judgement.
    sitting(c, seed, facing(g.range(0.1, 0.17), 0, 0), true, { shut: 0, grieving: 0, smiling: 0.1, long: 0.5 }, 0.13, true); seat(c, true);
    infant(c, frame([0, 0.668, 0.28], [1, 0, 0], [0, 1, 0], [0, 0, 1]), -1, 0.82); // small enough for her face to be seen over him from the floor
    for (const s of [-1, 1]) { const w: V3 = s < 0 ? [s * 0.13, 0.735, 0.21] : [s * 0.145, 0.68, 0.25]; arm(c, s, [s * 0.262, 0.67, 0.06], w, seed + s); c.mark('skin'); hand(c, s, w, [-s * 0.22, 0.12, 0.9], [-s, -0.1, -0.1], FLAT); }
    return crownOf(c);
  }
  // Her head is bent to his, which lies at her right.
  sitting(c, seed, facing(g.range(0.34, 0.46), -g.range(0.3, 0.45), g.range(0.1, 0.2)), false, { grieving: 1, sad: 0.9, shut: 0.55, smiling: 0, parted: 0.2, aged: 0.2 }, 0.15, false); seat(c, false);
  const skin = (pts: [V3, number, number?][], nu: number, nv: number, bump: (t: number, a: number) => number = () => 0, front: V3 = [0, 1, 0.45]) => c.limb(pts, nu, nv, bump, front);
  c.mark('skin');
  // Thin, with his ribs showing, and bent at the waist over her knees.
  const ribs = (t: number, a: number) => 0.0085 * Math.sin(t * 78 - 1.6 * Math.abs(a)) * smooth(0.28, 0.4, t) * smooth(0.66, 0.56, t) * smooth(0.25, 0.6, Math.abs(a)) * smooth(2.2, 1.5, Math.abs(a)) + 0.011 * (bell(t - 0.33, 0.07) * bell(Math.abs(a) - 0.55, 0.4)) - 0.007 * bell(a, 0.13) * smooth(0.2, 0.35, t) * smooth(0.95, 0.7, t) - 0.012 * bell(t - 0.72, 0.09) * bell(a, 0.9);
  skin([[[-0.375, 0.775, 0.235], 0.048, 0.05], [[-0.325, 0.755, 0.25], 0.075, 0.06], [[-0.27, 0.735, 0.262], 0.15, 0.08], [[-0.17, 0.705, 0.28], 0.148, 0.1], [[-0.06, 0.675, 0.295], 0.125, 0.09], [[0.03, 0.655, 0.31], 0.104, 0.07], [[0.12, 0.655, 0.32], 0.125, 0.084], [[0.19, 0.65, 0.325], 0.105, 0.08]], 120, 60, ribs);
  const calf = (t: number) => 0.011 * bell(t - 0.72, 0.1) - 0.004 * bell(t - 0.5, 0.05) + 0.006 * bell(t - 0.47, 0.03);
  for (const s of [-1, 1]) { const z = 0.325 + s * 0.062, y = s > 0 ? -0.012 : 0.012, x = s > 0 ? 0 : 0.03; skin([[[0.14, 0.65 + y, z], 0.078, 0.07], [[0.26, 0.672 + y, z + 0.006], 0.07, 0.064], [[0.375 + x, 0.668 + y, z + 0.012], 0.05, 0.05], [[0.43 + x, 0.57 + y, z + 0.012], 0.046, 0.046], [[0.447 + x, 0.4 + y, z + 0.006], 0.04, 0.041], [[0.455 + x, 0.25 + y, z], 0.025, 0.029]], 80, 26, calf, [1, 0.3, 0.2]);
    skin([[[0.452 + x, 0.265 + y, z], 0.027], [[0.462 + x, 0.222 + y, z + 0.004], 0.032, 0.028], [[0.492 + x, 0.17 + y, z + 0.012], 0.034, 0.022], [[0.518 + x, 0.12 + y, z + 0.018], 0.036, 0.016], [[0.53 + x, 0.088 + y, z + 0.02], 0.028, 0.01]], 30, 18, () => 0, [1, 0.4, 0]); }
  c.mark('white'); skin([[[0.075, 0.658, 0.315], 0.125, 0.086], [[0.14, 0.66, 0.322], 0.143, 0.095], [[0.22, 0.668, 0.328], 0.14, 0.088], [[0.275, 0.67, 0.33], 0.128, 0.078]], 50, 60, (t, a) => 0.014 * (fold(t * 4.6 + 0.5 * Math.sin(a * 1.5 + seed) + 0.3 * a) - 0.4)); // the cloth about him
  // One arm hangs to the ground, and the other lies along him.
  c.mark('skin'); const hang: V3 = [-0.222, 0.335, 0.452], lies: V3 = [0.04, 0.752, 0.345];
  skin([[[-0.275, 0.735, 0.345], 0.05], [[-0.27, 0.69, 0.392], 0.049], [[-0.252, 0.585, 0.43], 0.041], [[-0.24, 0.525, 0.44], 0.037], [[-0.23, 0.44, 0.448], 0.036], [hang, 0.022, 0.026]], 60, 22, (t) => 0.004 * bell(t - 0.35, 0.12), [0, 0, 1]); hand(c, -1, hang, [0.06, -1, 0.06], [0.5, 0, -0.85], LIMP);
  skin([[[-0.27, 0.765, 0.2], 0.048], [[-0.22, 0.79, 0.19], 0.046], [[-0.12, 0.785, 0.2], 0.039], [[-0.085, 0.782, 0.215], 0.036], [[-0.02, 0.77, 0.28], 0.034], [lies, 0.022, 0.026]], 60, 22, () => 0, [0, 1, 0]); hand(c, 1, lies, [0.75, -0.12, 0.55], [0, -1, -0.12], LIMP);
  // His head has fallen back on her arm, and a little towards whoever looks.
  const up = unit([-0.86, 0.3, -0.05]), look0 = unit([0.22, 0.8, 0.62]), side = unit(cross(up, look0)), look = cross(side, up), his = frame(add([-0.385, 0.79, 0.245], by(up, 0.125), by(look, 0.062)), side, up, look);
  hairy(c, his, { kind: 'man', hair: 'locks', beard: 'forked' }, seed + 7, { shut: 1, grieving: 0.6, parted: 0.5, thin: 0.9, hollow: 0.6, smiling: 0, long: 0.4 });
  const under: V3 = [-0.3, 0.655, 0.2], held: V3 = [0.225, 0.775, 0.235]; arm(c, -1, [-0.285, 0.72, 0.02], under, seed, 0.054); c.mark('skin'); hand(c, -1, under, [-0.5, 0.25, 0.75], [0, 1, 0.2], FLAT); arm(c, 1, [0.262, 0.78, 0.06], held, seed + 3, 0.054); c.mark('skin'); hand(c, 1, held, [-0.35, -0.12, 0.85], [-0.05, -1, -0.1], FLAT);
  return crownOf(c);
}
const crownOf = (c: Carver) => c.b.verts.reduce((m, v) => Math.max(m, v.p[1]), 0);
/** Sets her on `at`, looking along -x, no more than `high` and no wider than `room` each way. */
export function seatMary(b: Builder, g: Rng, form: 'throne' | 'pity', at: V3, high: number, room: number, m: Material, wear: number) {
  const c = new Carver(m, g, wear), top = carveMary(c, form); shade(c.b, -0.24); let most = 0; for (const v of c.b.verts) most = Math.max(most, Math.abs(v.p[0])); const k = Math.min(high / top, (room - 0.008) / most);
  for (const v of c.b.verts) { const [x, y, z] = v.p, [p, q, r] = v.n; v.p = [at[0] - (z - 0.1) * k, at[1] - x * k, at[2] + y * k]; v.n = [-r, -p, q]; } b.append(c.b);
}
/** What she sits on where the ledge is too narrow for her: a moulded bracket of stone, half round, standing out `reach` from the wall at x = 0 with its top at z = 0. */
export function bracket(b: Builder, half: number, reach: number) {
  // How wide it is at each depth: a flat edge, a hollow, a roll, and a long curve down to a small knop.
  const run: [number, number, number][] = [[0, 1, 1], [-0.05, 1, 1], [-0.056, 0.985, 0.8], [-0.064, 0.95, 0.6], [-0.085, 0.915, 0.55], [-0.1, 0.915, 0.7], [-0.112, 0.94, 0.95], [-0.128, 0.945, 1], [-0.144, 0.925, 0.9], [-0.152, 0.89, 0.6], [-0.18, 0.84, 0.75], [-0.23, 0.72, 0.8], [-0.28, 0.56, 0.78], [-0.33, 0.37, 0.7], [-0.36, 0.25, 0.6], [-0.37, 0.25, 0.7], [-0.385, 0.27, 0.9], [-0.4, 0.25, 0.9], [-0.415, 0.17, 0.8], [-0.425, 0.01, 0.8]];
  const at = (i: number, a: number): V3 => { const [z, k] = run[Math.min(run.length - 1, Math.max(0, i))], n = 2.6, c = Math.cos(a), s = Math.sin(a), r = 1 / (Math.abs(c) ** n + Math.abs(s) ** n) ** (1 / n); return [-c * r * reach * k, s * r * half * k, z]; };
  b.grid(run.length, 65, M.dressed, (i, j) => { const a = (j / 64 - 0.5) * Math.PI, e = 0.01, p = at(i, a), u = at(i - 1, a), d = at(i + 1, a), l = at(i, a - e), r = at(i, a + e), n = unit(cross([r[0] - l[0], r[1] - l[1], r[2] - l[2]], [u[0] - d[0], u[1] - d[1], u[2] - d[2]])), out = -n[0] * Math.cos(a) + n[1] * Math.sin(a) < 0 ? -1 : 1; return { p, n: [n[0] * out, n[1] * out, n[2] * out], u: a * half, v: p[2], open: run[i][2] }; });
  b.grid(2, 65, M.dressed, (i, j) => { const [x, y] = at(0, (j / 64 - 0.5) * Math.PI); return { p: [x * i, y * i, 0], n: [0, 0, 1], u: x * i, v: y * i, open: 0.9 }; });
}
