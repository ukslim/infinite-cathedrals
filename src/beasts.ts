/**
 * What carvers put on bosses and under seats when they were tired of leaves: dragons, birds, lions' faces, hares, shields, roses, and animals at each other's throats.
 * Everything is put together from rounded lumps (`Clay.lump`), hollows cut into them, and the blades that leaves are made of, which also serve for feathers, ears, fins and manes.
 * The picture faces +z, with x to the right and y up. It lies on a low dome, and is about 0.2 from the middle to the edge.
 */
import type { Blade, V3 } from './capital';
import type { Rng } from './rng';

export type Pelt = 'bare' | 'scales' | 'fur' | 'rings';
const PELT: Record<Pelt, number> = { bare: 0, scales: 1, fur: 2, rings: 3 };
type P2 = [number, number];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: V3, b: V3): V3 => add(a, b, -1), unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], TAU = 2 * Math.PI, range = (n: number) => Array.from({ length: n }, (_, i) => i);
const BLANK: Blade = { o: [0, 0, 0], t: [1, 0, 0], n: [0, 0, 1], r0: 0.01, r1: 0.01, turn: 1, bend: 0, w0: 0, w1: 0, widest: 1, t0: 0, t1: 0, flutes: 0, depth: 0, phase: 0, dome: 0, blend: 0.004, bead: 0, stalk: false };

interface Finish { /** How softly it runs into what is there. */ k?: number; pelt?: Pelt; /** Size of one scale or lock. */ size?: number; depth?: number; /** Flattened along `up`, to this share of its thickness. */ flat?: number; up?: V3 }
/** A place to work in: a point, the ways across, up and out, and a size. What is drawn in it may be turned, mirrored and shrunk. */
export interface Frame { o: V3; x: V3; y: V3; z: V3; k: number }
export const FLAT: Frame = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], k: 1 };
export const at = (f: Frame, [x, y, z]: V3): V3 => add(add(add(f.o, f.x, x * f.k), f.y, y * f.k), f.z, z * f.k), dirIn = (f: Frame, [x, y, z]: V3): V3 => unit(add(add([f.x[0] * x, f.x[1] * x, f.x[2] * x], f.y, y), f.z, z));
/** A frame inside another: turned by `a`, mirrored if `flip`, and nodding out of the picture by `out`. */
export const within = (f: Frame, o: V3, a: number, k = 1, flip = false, out = 0): Frame => { const c = Math.cos(a), s = Math.sin(a), co = Math.cos(out), so = Math.sin(out), x = dirIn(f, [c * co, s * co, so]), y = dirIn(f, flip ? [s, -c, 0] : [-s, c, 0]), z = dirIn(f, [-c * so, -s * so, co]); return { o: at(f, o), x, y, z, k: f.k * k }; };

export class Clay {
  blades: Blade[] = [];
  constructor(readonly g: Rng) {}
  /** A lump from `a` to `b`, `ra` thick at one end and `rb` at the other. */
  lump(f: Frame, a: V3, b: V3, ra: number, rb: number, { k = 0.008, pelt = 'bare', size = 0.014, depth = 0.0028, flat = 1, up }: Finish = {}, run: [number, number] = [0, Math.max(3, Math.round((Math.PI * (ra + rb)) / size))]) {
    const A = at(f, a), B = at(f, b); this.blades.push({ ...BLANK, o: A, t: B, n: up ? dirIn(f, up) : f.z, r0: ra * f.k, r1: rb * f.k, turn: flat, blend: k * f.k, lump: 1, pelt: [PELT[pelt], size * f.k, depth * f.k], run: [run[0] * f.k, run[1]] });
  }
  ball(f: Frame, a: V3, r: number, how?: Finish) { this.lump(f, a, [a[0] + 1e-4, a[1], a[2]], r, r, how); }
  /** Takes away what such a lump would have filled. */
  cut(f: Frame, a: V3, b: V3, ra: number, rb: number, k = 0.003, flat = 1, up?: V3) { this.lump(f, a, b, ra, rb, { k, flat, up }); this.blades[this.blades.length - 1].lump = -1; }
  /** Lumps end to end, as thick at each point as `r` says. */
  chain(f: Frame, pts: V3[], r: (t: number) => number, how?: Finish) { const n = pts.length - 1, size = how?.size ?? 0.014, thick = range(n + 1).map((i) => r(i / n)), round = Math.max(3, Math.round((TAU * thick.reduce((a, b) => a + b) / (n + 1)) / size)); let far = 0; for (let i = 0; i < n; i++) { this.lump(f, pts[i], pts[i + 1], thick[i], thick[i + 1], how, [far, round]); far += Math.hypot(...sub(pts[i + 1], pts[i])); } }
  /** A feather, a fin, an ear or a petal: sets off from `o` the way of `t`, and curls towards `n` by `turn` over its length. */
  blade(f: Frame, o: V3, t: V3, n: V3, long: number, wide: number, turn: number, more: Partial<Blade> = {}) {
    const T = dirIn(f, t), N0 = dirIn(f, n), N = unit(add(N0, T, -dot(N0, T))), r = (long * f.k) / Math.max(0.05, Math.abs(turn)), { w0 = 0.45, t0 = 0.0062, t1 = 0.004, bend = 0, blend = 0.003, bead = 0, ...rest } = more;
    this.blades.push({ ...BLANK, o: at(f, o), t: T, n: N, r0: r, r1: r * 0.86, turn: Math.max(0.05, turn), w0: wide * w0 * f.k, w1: wide * f.k, widest: 0.6, t0: t0 * f.k, t1: t1 * f.k, flutes: 2, depth: 0.5, dome: 0.12, bend: bend / f.k, blend: blend * f.k, bead: bead * f.k, ...rest });
  }
}
/** A smooth line through points. */
export function smoothly(pts: V3[], n: number): V3[] {
  const P = (i: number) => pts[Math.min(pts.length - 1, Math.max(0, i))]; return range(n + 1).map((i) => { const u = (i / n) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), t = u - k, [a, b, c, d] = [P(k - 1), P(k), P(k + 1), P(k + 2)]; return [0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) as V3; });
}

// ---- Parts of animals

export type Kind = 'lion' | 'hound' | 'fox' | 'hare' | 'boar' | 'ram' | 'ox' | 'cat' | 'dragon' | 'griffin' | 'horse' | 'bear';
interface Build { /** Muzzle: how long, how deep at its root and at its tip. */ muzzle: [number, number, number]; skull: number; ear: 'long' | 'point' | 'round' | 'drop' | 'none'; horn?: 'ram' | 'ox' | 'goat'; beak?: boolean; tusk?: boolean; mane?: boolean; crest?: boolean; pelt: Pelt; neck: number; girth: number; legs: number; foot: 'paw' | 'hoof' | 'claw'; tail: 'tuft' | 'brush' | 'scut' | 'curl' | 'leaf' | 'thin' | 'hair'; wings?: boolean }
const BUILDS: Record<Kind, Build> = {
  lion: { muzzle: [0.034, 0.026, 0.021], skull: 0.034, ear: 'round', mane: true, pelt: 'bare', neck: 0.05, girth: 0.042, legs: 0.095, foot: 'paw', tail: 'tuft' },
  hound: { muzzle: [0.048, 0.019, 0.013], skull: 0.026, ear: 'drop', pelt: 'bare', neck: 0.05, girth: 0.034, legs: 0.1, foot: 'paw', tail: 'thin' },
  fox: { muzzle: [0.048, 0.018, 0.008], skull: 0.026, ear: 'point', pelt: 'fur', neck: 0.042, girth: 0.032, legs: 0.08, foot: 'paw', tail: 'brush' },
  hare: { muzzle: [0.024, 0.02, 0.014], skull: 0.026, ear: 'long', pelt: 'fur', neck: 0.03, girth: 0.038, legs: 0.075, foot: 'paw', tail: 'scut' },
  boar: { muzzle: [0.058, 0.027, 0.017], skull: 0.033, ear: 'point', tusk: true, crest: true, pelt: 'fur', neck: 0.03, girth: 0.05, legs: 0.07, foot: 'hoof', tail: 'curl' },
  ram: { muzzle: [0.045, 0.022, 0.015], skull: 0.03, ear: 'drop', horn: 'ram', pelt: 'fur', neck: 0.045, girth: 0.046, legs: 0.08, foot: 'hoof', tail: 'scut' },
  ox: { muzzle: [0.046, 0.026, 0.022], skull: 0.033, ear: 'drop', horn: 'ox', pelt: 'bare', neck: 0.045, girth: 0.05, legs: 0.085, foot: 'hoof', tail: 'tuft' },
  cat: { muzzle: [0.016, 0.02, 0.014], skull: 0.03, ear: 'point', pelt: 'fur', neck: 0.035, girth: 0.034, legs: 0.075, foot: 'paw', tail: 'thin' },
  bear: { muzzle: [0.034, 0.024, 0.017], skull: 0.036, ear: 'round', pelt: 'fur', neck: 0.035, girth: 0.055, legs: 0.075, foot: 'paw', tail: 'scut' },
  horse: { muzzle: [0.06, 0.024, 0.017], skull: 0.028, ear: 'point', crest: true, pelt: 'bare', neck: 0.07, girth: 0.044, legs: 0.12, foot: 'hoof', tail: 'hair' },
  dragon: { muzzle: [0.052, 0.021, 0.014], skull: 0.028, ear: 'point', crest: true, pelt: 'scales', neck: 0.08, girth: 0.034, legs: 0.075, foot: 'claw', tail: 'leaf', wings: true },
  griffin: { muzzle: [0.034, 0.022, 0.012], skull: 0.03, ear: 'point', beak: true, pelt: 'scales', neck: 0.06, girth: 0.038, legs: 0.095, foot: 'claw', tail: 'tuft', wings: true },
};

/** An eye: a socket, a ball in it, and lids. Medieval ones bulge, and have a drilled pupil. */
function eye(c: Clay, f: Frame, p: V3, r: number, out: V3) { const d = unit(out); c.cut(f, add(p, d, r * 0.9), add(p, d, r * 0.91), r * 1.45, r * 1.45, 0.003); c.ball(f, add(p, d, -r * 0.12), r, { k: 0.0008 }); c.cut(f, add(p, d, r * 0.95), add(p, d, r * 0.96), r * 0.3, r * 0.3, 0.0006); }
/** A head seen from the side, looking along x. `gape` is how far its mouth is open. */
export function head(c: Clay, f: Frame, b: Build, gape = 0.35) {
  const [long, deep, tip] = b.muzzle, s = b.skull, jaw = -0.12 - gape * 0.55, J: V3 = [s * 0.15, -s * 0.42, 0], pelt: Finish = b.pelt === 'fur' ? { pelt: 'fur', size: 0.008, depth: 0.0012 } : {};
  c.ball(f, [0, 0, 0], s, pelt); c.ball(f, [s * 0.25, -s * 0.2, s * 0.35], s * 0.62, { k: 0.01 }); // cheek
  if (b.beak) {
    c.lump(f, [s * 0.5, s * 0.05, 0], [s + long * 0.55, -s * 0.05, 0], deep * 0.9, tip * 1.3, { k: 0.006 }); c.lump(f, [s + long * 0.5, -s * 0.02, 0], [s + long * 0.98, -s * 0.75, 0], tip * 1.25, tip * 0.32, { k: 0.004 });
    c.lump(f, [s * 0.5, -s * 0.5, 0], [s + long * 0.55, -s * (0.55 + gape), 0], deep * 0.55, tip * 0.5, { k: 0.004 }); c.cut(f, [s * 0.7, -s * 0.34, 0.02], [s + long * 0.6, -s * (0.34 + gape * 0.5), 0.02], 0.0035, 0.0035 + gape * 0.008, 0.001);
  } else {
    const nose: V3 = [s * 0.55 + long, -s * 0.12, 0]; c.lump(f, [s * 0.4, 0, 0], nose, deep, tip, { k: 0.009 });
    c.lump(f, J, [J[0] + Math.cos(jaw) * (long + s * 0.15), J[1] + Math.sin(jaw) * (long + s * 0.2), 0], deep * 0.62, tip * 0.6, { k: 0.005 });
    // The mouth, with a row of teeth if it is open, and a tongue.
    const m = jaw * 0.5, root: V3 = [s * 0.45, -s * 0.34, 0], lip: V3 = [root[0] + Math.cos(m) * long * 1.4, root[1] + Math.sin(m) * long * 1.25, 0]; c.cut(f, [root[0], root[1], 0.02], [lip[0], lip[1], 0.02], 0.002 + gape * 0.003, 0.002 + gape * 0.014, 0.0015); c.cut(f, [root[0], root[1], -0.01], [lip[0], lip[1], -0.01], 0.002 + gape * 0.003, 0.002 + gape * 0.014, 0.0015);
    if (gape > 0.3) for (const i of range(4)) { const t = 0.35 + i * 0.17, q = mix(root, [nose[0], nose[1] - tip * 0.75, 0], t); c.lump(f, [q[0], q[1] + 0.003, deep * 0.45 * (1 - t * 0.4)], [q[0] + 0.001, q[1] - 0.009 * (i === 3 ? 1.5 : 1), deep * 0.45 * (1 - t * 0.4)], 0.0035, 0.001, { k: 0.001 }); }
    c.ball(f, [nose[0] + tip * 0.45, nose[1] + tip * 0.5, 0], tip * 0.5, { k: 0.003 }); c.cut(f, [nose[0] + tip * 0.72, nose[1] + tip * 0.3, tip * 0.55], [nose[0] + tip * 0.73, nose[1] + tip * 0.3, tip * 0.55], 0.0028, 0.0028, 0.001); // nostril
    if (b.tusk) for (const z of [0.35, -0.35]) c.lump(f, [nose[0] - 0.014, nose[1] - tip * 0.9, tip * (z + 0.5)], [nose[0] - 0.004, nose[1] + tip * 0.5, tip * (z + 0.9)], 0.0045, 0.0012, { k: 0.001 });
  }
  c.lump(f, [s * 0.28, s * 0.5, s * 0.5], [s * 0.85, s * 0.34, s * 0.42], 0.0085, 0.005, { k: 0.004 }); eye(c, f, [s * 0.52, s * 0.2, s * 0.62], 0.0068, [0.35, 0.1, 1]); // brow
  for (const z of [1, -1]) {
    const o: V3 = [-s * 0.35, s * 0.62, s * (z > 0 ? 0.42 : -0.15)];
    if (b.ear === 'long') c.blade(f, o, [-0.9, 0.55 + (z < 0 ? 0.35 : 0), 0.15], [0.2, 0.2, 1], 0.1, 0.0135, 0.35, { flutes: 1, phase: 0.5, depth: 0.75, w0: 0.5 });
    if (b.ear === 'point') c.blade(f, o, [-0.55, 1, 0.15 * z], [0.3, 0, 1], 0.036, 0.0125, 0.3, { flutes: 1, phase: 0.5, depth: 0.7, w0: 0.85, widest: 0.25 });
    if (b.ear === 'round') c.lump(f, o, add(o, [-0.008, 0.008, 0.002]), 0.0125, 0.011, { k: 0.004, flat: 0.55 });
    if (b.ear === 'drop') c.blade(f, [o[0], o[1] * 0.8, o[2] + 0.008 * z], [-0.9, -0.25, 0.5 * z], [0, -1, 0.3], 0.042, 0.012, 0.8, { flutes: 1, phase: 0.5, depth: 0.5, w0: 0.6 });
    if (b.horn === 'ram' && z > 0) { const n = 15; c.chain(f, range(n + 1).map((i): V3 => { const t = i / n, a = 1.9 + t * 7.2, r = lerp(0.036, 0.011, t); return [-s * 0.55 + Math.cos(a) * r, s * 0.18 + Math.sin(a) * r, s * 0.72 + 0.016 * t]; }), (t) => lerp(0.0125, 0.004, t), { k: 0.002, pelt: 'rings', size: 0.0065, depth: 0.0018 }); }
    if (b.horn === 'ox') c.chain(f, smoothly([[-s * 0.2, s * 0.75, s * 0.3 * z], [-s * 0.1, s * 1.5, s * 0.9 * z], [s * 0.7, s * 2.3, s * 1.0 * z]], 6), (t) => lerp(0.0085, 0.0025, t), { k: 0.002 });
  }
}
/** An eye seen from in front: almond-shaped, tilted, and heavy-lidded. */
function stare(c: Clay, f: Frame, [x, y, z]: V3, r: number, tilt: number) {
  const s = Math.sign(x), ring = range(13).map((i): V3 => { const a = (i / 12) * TAU, u = Math.cos(a) * r * 1.75, v = Math.sin(a) * r * (1 - 0.18 * Math.cos(a) * s); return [x + u, y + v + u * s * tilt, z - (u * u) / (r * 5) - s * u * 0.25]; });
  c.cut(f, [x - r * 0.8, y - r * 0.8 * s * tilt, z], [x + r * 0.8, y + r * 0.8 * s * tilt, z], r * 0.95, r * 0.95, 0.003); c.ball(f, [x, y, z - r * 0.55], r * 1.12, { k: 0.001 }); c.cut(f, [x, y, z + r * 0.5], [x, y, z + r * 0.51], r * 0.3, r * 0.3, 0.0008); c.chain(f, ring, () => r * 0.25, { k: 0.002 });
}
/** A head seen from in front, as large as a boss: lion, cat, ram, ox or bear. Leaves may grow out of its mouth, as they do from so many. The proportions must be an animal's: a low brow, eyes high up and wide, and most of the face a muzzle. */
export function mask(c: Clay, f: Frame, kind: 'lion' | 'cat' | 'ram' | 'ox' | 'bear', leaves: (o: V3, t: V3, size: number) => void) {
  const { g } = c, hoofed = kind === 'ram' || kind === 'ox', gape = g.chance(0.5) ? g.range(0.4, 1) : 0.1, fur: Finish = { pelt: 'fur', size: 0.0135, depth: 0.0021 };
  if (hoofed) {
    const ram = kind === 'ram', k = ram ? 0.88 : 1, top = 0.07, low = -0.085; // a long wedge of a face, eyes out at its sides
    c.lump(f, [0, 0.055, 0.07], [0, low + 0.03, 0.1], 0.064 * k, 0.04 * k, { k: 0.01, ...(ram ? fur : {}) }); c.lump(f, [0, 0.05, 0.1], [0, low + 0.022, 0.135], 0.034 * k, 0.029 * k, { k: 0.014 }); c.lump(f, [-0.013 * k, low + 0.008, 0.136], [0.013 * k, low + 0.008, 0.136], 0.0285 * k, 0.0285 * k, { k: 0.008 });
    for (const s of [-1, 1]) {
      c.lump(f, [s * 0.03 * k, 0.045, 0.118], [s * 0.062 * k, 0.03, 0.1], 0.014, 0.011, { k: 0.008 }); stare(c, f, [s * 0.05 * k, 0.018, 0.112], 0.0098, -0.3); c.lump(f, [s * 0.04 * k, -0.01, 0.1], [s * 0.026 * k, low + 0.02, 0.125], 0.014, 0.012, { k: 0.012 });
      c.cut(f, [s * 0.017 * k, low + 0.012, 0.166], [s * 0.03 * k, low + 0.022, 0.155], 0.0062, 0.0035, 0.003); c.blade(f, [s * 0.062 * k, top - 0.012, 0.075], [s, -0.28, 0.1], [0, 0.2, 1], 0.082, 0.02, 0.5, { flutes: 1, phase: 0.5, depth: 0.8, w0: 0.45, t0: 0.009, t1: 0.006 });
      if (ram) { const n = 20; c.chain(f, range(n + 1).map((i): V3 => { const t = i / n, a = 2.0 - t * 8.2, r = lerp(0.062, 0.018, t); return [s * (0.105 + Math.cos(a) * r), 0.045 + Math.sin(a) * r, 0.085 + 0.055 * t]; }), (t) => lerp(0.025, 0.006, t), { k: 0.003, pelt: 'rings', size: 0.0105, depth: 0.003 }); }
      else c.chain(f, smoothly([[s * 0.03, top + 0.022, 0.085], [s * 0.085, top + 0.032, 0.09], [s * 0.125, top + 0.055, 0.1], [s * 0.125, top + 0.1, 0.11]], 12), (t) => lerp(0.0195, 0.005, t), { k: 0.004, pelt: 'rings', size: 0.012, depth: 0.001 });
    }
    for (const s of [-1, 1]) c.chain(f, smoothly([[s * 0.02 * k, 0.062, 0.128], [s * 0.026 * k, 0.02, 0.136], [s * 0.016 * k, -0.03, 0.15], [s * 0.022 * k, low + 0.028, 0.154]], 8), (t) => 0.0085 + 0.002 * t, { k: 0.008 }); c.cut(f, [0, 0.03, 0.149], [0, -0.03, 0.158], 0.006, 0.004, 0.008); for (const i of range(4)) c.cut(f, [-0.014 * k, low + 0.036 + i * 0.007, 0.166], [0.014 * k, low + 0.036 + i * 0.007, 0.166], 0.0016, 0.0016, 0.003);
    c.cut(f, [-0.02 * k, low - 0.0095, 0.158], [0.02 * k, low - 0.0095, 0.158], 0.0028, 0.0028, 0.002); c.ball(f, [0, low - 0.018, 0.128], 0.021 * k, { k: 0.006 });
    for (const row of [0, 1]) for (const i of range(5 - row)) { const x = (i - (4 - row) / 2) * 0.016; c.blade(f, [x, top + 0.012 - row * 0.014, 0.115 + row * 0.01], [x * 9, -0.9, 0.5], [0, 0.3, 1], 0.036, 0.0095, 1.9, { flutes: 2, t0: 0.0065, bend: g.wobble(8), bead: 0.0045 }); }
    if (g.chance(0.45)) for (const s of [-1, 1]) leaves([s * 0.02, low - 0.01, 0.135], [s, -0.35, -0.2], 1.1); return;
  }
  const cat = kind === 'cat', lion = kind === 'lion', snout = cat ? 0.02 : lion ? 0.034 : 0.05, wide = cat ? 0.07 : 0.072, low = -0.03, z = 0.13 + snout * 0.55, pad = cat ? 0.019 : 0.0245;
  if (lion) for (const ring of [0, 1, 2]) { const n = [20, 17, 12][ring]; for (const i of range(n)) { const a = ((i + ring * 0.5) / n) * TAU + g.wobble(0.05), r = [0.085, 0.072, 0.058][ring]; if (ring === 2 && Math.sin(a) < -0.2) continue; c.blade(f, [Math.cos(a) * r, Math.sin(a) * r + 0.005, [0.05, 0.078, 0.1][ring]], [Math.cos(a), Math.sin(a), [0.05, 0.2, 0.35][ring]], [Math.cos(a) * -0.3, Math.sin(a) * -0.3, -1], [0.085, 0.07, 0.05][ring], 0.0155, 1.15, { bend: g.pick([-1, 1]) * g.range(5, 11), flutes: 2, depth: 0.5, t0: 0.0125, t1: 0.0105, bead: 0.006, w0: 0.75, widest: 0.45 }); } }
  const hair: Finish = lion ? {} : fur; c.lump(f, [0, 0.028, 0.072], [0, -0.022, 0.08], wide, wide * 0.86, { k: 0.014, flat: 0.76, ...hair });
  for (const s of [-1, 1]) {
    // A ridge runs from the nose up over each eye, which gives the scowl.
    c.chain(f, smoothly([[s * 0.009, -0.002, z - 0.014], [s * 0.016, 0.034, 0.132], [s * 0.04, 0.056, 0.126], [s * 0.066, 0.05, 0.104]], 7), (t) => 0.0125 - 0.003 * t, { k: 0.009 }); stare(c, f, [s * 0.034, 0.031, 0.1235], cat ? 0.0125 : 0.0098, cat ? 0.42 : 0.25);
    c.lump(f, [s * pad * 0.82, low - 0.006, z - 0.012], [s * pad * 1.25, low - 0.014, z - 0.03], pad, pad * 0.85, { k: 0.006 }); for (const i of range(3)) { const q = (i - 1) * 0.35; c.cut(f, [s * pad * 1.0, low - 0.006 - q * 0.011, z + pad * 0.86], [s * pad * 2.0, low - 0.01 - q * 0.03, z - pad * 0.1], 0.0013, 0.001, 0.001); }
    c.lump(f, [0, low + 0.016, z + 0.004], [s * 0.0135, low + 0.022, z - 0.001], 0.0085, 0.0072, { k: 0.003 }); c.cut(f, [s * 0.0095, low + 0.014, z + 0.013], [s * 0.0175, low + 0.02, z + 0.006], 0.0036, 0.002, 0.0015);
    if (cat) c.blade(f, [s * 0.044, 0.064, 0.085], [s * 0.3, 1, 0.1], [0, -0.1, 1], 0.07, 0.027, 0.35, { flutes: 1, phase: 0.5, depth: 0.9, w0: 1, widest: 0.1, t0: 0.014, t1: 0.007, blend: 0.006 });
    else { c.lump(f, [s * 0.056, 0.078, 0.092], [s * 0.061, 0.085, 0.09], 0.0225, 0.0205, { k: 0.004, flat: 0.62 }); c.cut(f, [s * 0.056, 0.079, 0.112], [s * 0.061, 0.085, 0.11], 0.0125, 0.011, 0.004); }
    if (!lion) for (const i of range(6)) { const a = -0.95 + i * 0.3; c.blade(f, [s * Math.cos(a) * 0.056, Math.sin(a) * 0.056 - 0.006, 0.088], [s * Math.cos(a), Math.sin(a) - 0.25, -0.1], [0, 0, -1], 0.046, 0.0125, 0.7, { flutes: 2, depth: 0.7, widest: 0.3, bend: g.wobble(6), t0: 0.0085 }); }
  }
  const my = low - pad * 0.95, drop = gape * 0.024; c.cut(f, [0, low + 0.004, z + pad * 0.75], [0, my, z + pad * 0.5], 0.0018, 0.0022, 0.0015); c.lump(f, [-0.012, my - 0.01 - drop, z - 0.03], [0.012, my - 0.01 - drop, z - 0.03], 0.017, 0.017, { k: 0.008, ...hair });
  if (gape > 0.3) { c.cut(f, [-0.024, my - 0.004 - drop * 0.3, z - 0.008], [0.024, my - 0.004 - drop * 0.3, z - 0.008], 0.005 + drop * 0.28, 0.005 + drop * 0.28, 0.002); for (const s of [-1, 1]) { c.lump(f, [s * 0.017, my + 0.005, z - 0.009], [s * 0.017, my - 0.012, z - 0.004], 0.0055, 0.0015, { k: 0.001 }); c.lump(f, [s * 0.013, my - 0.008 - drop, z - 0.012], [s * 0.013, my + 0.002 - drop, z - 0.009], 0.0042, 0.0014, { k: 0.001 }); } if (g.chance(0.5)) c.blade(f, [0, my - 0.007 - drop * 0.4, z - 0.03], [0, -0.25, 1], [0, -1, -0.3], 0.062, 0.0115, 1.3, { flutes: 1, phase: 0.5, depth: 0.35, w0: 0.9, widest: 0.7, t0: 0.006, t1: 0.005 }); else for (const s of [-1, 1]) leaves([s * 0.022, my - 0.008, z - 0.022], [s, -0.3, -0.25], 1.0); }
}

interface Pose { /** The line of the back: rump, loins, shoulders; then the neck's end. */ spine: V3[]; head: number; /** Joints of each leg, from hip or shoulder to foot. The far pair comes second. */ hind: V3[][]; fore: V3[][]; tail: V3[]; wing?: [V3, number] }
/** Ways of standing, for an animal that looks along x, with its middle at the origin. */
const POSES: Record<'walking' | 'sitting' | 'running' | 'lying' | 'rearing', (b: Build) => Pose> = {
  walking: ({ neck: n, legs: l }) => ({ spine: [[-0.085, 0.0, 0], [-0.02, -0.004, 0.006], [0.06, 0.006, 0], [0.085 + n * 0.55, 0.02 + n * 0.85, 0.01]], head: 0, hind: [[[-0.085, -0.004, 0.02], [-0.062, -l * 0.5, 0.026], [-0.098, -l * 0.75, 0.024], [-0.088, -l, 0.03]], [[-0.085, 0, -0.012], [-0.1, -l * 0.5, -0.01], [-0.13, -l * 0.72, -0.01], [-0.125, -l, -0.006]]], fore: [[[0.064, -0.004, 0.02], [0.058, -l * 0.52, 0.03], [0.066, -l, 0.03]], [[0.066, 0, -0.01], [0.105, -l * 0.42, -0.006], [0.1, -l * 0.8, -0.004], [0.112, -l * 0.84, 0]]], tail: [[-0.1, 0.015, 0], [-0.145, 0.03, 0.0], [-0.15, 0.085, 0.012], [-0.11, 0.1, 0.03], [-0.085, 0.07, 0.04]], wing: [[0.045, 0.02, 0.032], 2.35] }),
  sitting: ({ neck: n, legs: l }) => ({ spine: [[-0.05, -0.065, 0], [-0.035, -0.01, 0.008], [0.015, 0.045, 0.004], [0.032 + n * 0.3, 0.06 + n * 0.95, 0.01]], head: -0.08, hind: [[[-0.04, -0.06, 0.03], [0.022, -0.06, 0.042], [-0.022, -0.108, 0.036], [0.03, -0.115, 0.036]], [[-0.04, -0.062, -0.01], [0.03, -0.07, -0.004], [0.0, -0.108, 0], [0.05, -0.113, 0]]], fore: [[[0.022, 0.03, 0.022], [0.05, 0.03 - l * 0.6, 0.03], [0.056, -0.11, 0.03]], [[0.024, 0.03, -0.01], [0.075, 0.03 - l * 0.45, -0.004], [0.088, -0.105, 0]]], tail: [[-0.065, -0.085, 0], [-0.115, -0.1, 0.01], [-0.13, -0.05, 0.02], [-0.1, -0.01, 0.03], [-0.125, 0.035, 0.03]], wing: [[0.0, 0.035, 0.03], 2.1] }),
  running: ({ neck: n, legs: l }) => ({ spine: [[-0.08, -0.004, 0], [-0.015, 0.016, 0.008], [0.06, 0.0, 0], [0.095 + n * 0.8, 0.02 + n * 0.4, 0.01]], head: 0.05, hind: [[[-0.08, -0.004, 0.02], [-0.11, -l * 0.42, 0.026], [-0.155, -l * 0.5, 0.02], [-0.185, -l * 0.66, 0.02]], [[-0.08, 0, -0.01], [-0.085, -l * 0.5, -0.01], [-0.13, -l * 0.72, -0.01], [-0.15, -l * 0.95, -0.01]]], fore: [[[0.065, -0.008, 0.02], [0.105, -l * 0.5, 0.03], [0.155, -l * 0.52, 0.02], [0.172, -l * 0.6, 0.02]], [[0.065, 0, -0.008], [0.09, -l * 0.68, -0.004], [0.13, -l * 0.85, -0.004], [0.145, -l * 0.95, 0]]], tail: [[-0.1, 0.008, 0], [-0.14, 0.03, 0.004], [-0.18, 0.03, 0.006], [-0.21, 0.052, 0.0]], wing: [[0.04, 0.018, 0.03], 2.5] }),
  lying: ({ neck: n }) => ({ spine: [[-0.08, -0.03, 0], [-0.02, -0.012, 0.01], [0.05, -0.02, 0.004], [0.07 + n * 0.35, 0.0 + n * 0.8, 0.012]], head: -0.05, hind: [[[-0.075, -0.035, 0.026], [-0.015, -0.03, 0.04], [-0.06, -0.072, 0.036], [-0.005, -0.08, 0.036]], [[-0.075, -0.04, -0.01], [-0.03, -0.06, -0.01], [-0.04, -0.075, 0], [0, -0.08, 0]]], fore: [[[0.052, -0.03, 0.024], [0.03, -0.072, 0.034], [0.095, -0.08, 0.034], [0.112, -0.079, 0.034]], [[0.055, -0.03, -0.01], [0.06, -0.07, 0], [0.12, -0.078, 0.004], [0.135, -0.076, 0.006]]], tail: [[-0.095, -0.04, 0], [-0.14, -0.06, 0.01], [-0.12, -0.09, 0.03], [-0.06, -0.095, 0.05], [-0.02, -0.06, 0.06]], wing: [[0.03, 0.0, 0.034], 2.3] }),
  rearing: ({ neck: n, legs: l }) => ({ spine: [[-0.045, -0.05, 0], [-0.025, 0.0, 0.008], [0.02, 0.055, 0.004], [0.045 + n * 0.5, 0.07 + n * 0.85, 0.01]], head: -0.05, hind: [[[-0.045, -0.052, 0.022], [-0.0, -0.06 - l * 0.35, 0.03], [-0.045, -0.06 - l * 0.6, 0.026], [-0.02, -0.06 - l * 0.8, 0.03]], [[-0.045, -0.05, -0.01], [-0.045, -0.06 - l * 0.4, -0.008], [-0.085, -0.06 - l * 0.6, -0.006], [-0.065, -0.06 - l * 0.8, 0]]], fore: [[[0.028, 0.045, 0.02], [0.075, 0.03, 0.032], [0.1, 0.06, 0.03], [0.118, 0.056, 0.03]], [[0.03, 0.04, -0.008], [0.07, 0.0, 0], [0.105, 0.01, 0.004], [0.122, 0.004, 0.006]]], tail: [[-0.06, -0.065, 0], [-0.11, -0.075, 0.004], [-0.125, -0.02, 0.012], [-0.09, 0.015, 0.024], [-0.11, 0.06, 0.03]], wing: [[0.005, 0.045, 0.03], 2.0] }),
};
export type Stance = keyof typeof POSES;

/** A wing, from the shoulder: a strong arm along its front edge, and two or three rows of feathers, each lying over the one behind. */
export function wing(c: Clay, f: Frame, o: V3, a: number, size: number, skin = false) {
  const arm: V3[] = [o, add(o, [Math.cos(a) * 0.05 * size, Math.sin(a) * 0.05 * size, 0.01]), add(o, [Math.cos(a - 0.5) * 0.1 * size, Math.sin(a - 0.5) * 0.1 * size, 0.012])]; const line = smoothly(arm, 6);
  if (skin) { for (const i of range(5)) { const d = a + 0.15 + i * 0.34; c.blade(f, line[Math.min(6, 6 - i)], [Math.cos(d), Math.sin(d), 0.05], [0, 0, 1], (0.12 - i * 0.011) * size, 0.024 * size, 0.55, { flutes: 1, phase: 0.5, depth: 0.85, w0: 0.5, widest: 0.5, t0: 0.006, t1: 0.0035, bead: 0.003 }); } }
  else for (const row of [0, 1, 2]) { const n = [8, 7, 5][row]; for (const i of range(n)) { const t = i / (n - 1), q = line[Math.round((1 - t) * 6)], d = a - 0.12 + t * (1.15 + row * 0.12); c.blade(f, [q[0], q[1], q[2] - 0.006 + row * 0.005], [Math.cos(d), Math.sin(d), 0.02], [0, 0, 1], [0.125, 0.078, 0.042][row] * size * (1 - 0.32 * t), 0.0115 * size, 0.3, { flutes: 2, depth: 0.6, w0: 0.7, widest: 0.72, t0: 0.0055, t1: 0.004 }); } }
  c.chain(f, line, (t) => lerp(0.0165, 0.0085, t) * size, { k: 0.006, pelt: skin ? 'bare' : 'scales', size: 0.011, depth: 0.002 });
}
function foot(c: Clay, f: Frame, p: V3, from: V3, kind: Build['foot']) {
  const d = unit([Math.max(0.2, p[0] - from[0]), (p[1] - from[1]) * 0.25, 0.1]); if (kind === 'hoof') { c.lump(f, add(p, [0, 0.006, 0]), add(p, [0.003, -0.006, 0]), 0.009, 0.0115, { k: 0.0015 }); c.cut(f, add(p, [0.012, -0.012, 0.012]), add(p, [0.012, 0.004, 0.012]), 0.0016, 0.001, 0.0006); return; }
  c.lump(f, p, add(p, d, 0.01), 0.0105, 0.0095, { k: 0.004 }); for (const i of [-1, 0, 1]) { const q = add(p, [d[0] * 0.014, d[1] * 0.014 + i * 0.0035, 0.004 + i * 0.006]), e = add(q, [d[0] * 0.014 + 0.002, d[1] * 0.012 - 0.003 + i * 0.003, i * 0.003]); c.lump(f, q, e, 0.0052, 0.0046, { k: 0.0015 }); if (kind === 'claw') c.lump(f, e, add(e, [0.009, -0.009, 0]), 0.0036, 0.0009, { k: 0.0015 }); }
}
/** A whole animal, seen from the side. */
export function animal(c: Clay, f: Frame, kind: Kind, stance: Stance, leaf: (f: Frame, o: V3, t: V3, size: number) => void, more: { gape?: number; /** Turns its head back over its shoulder. */ back?: boolean } = {}) {
  const b = BUILDS[kind], { g } = c, pose = POSES[stance](b), G = b.girth, fur: Finish = b.pelt === 'bare' ? {} : { pelt: b.pelt, size: b.pelt === 'scales' ? 0.0125 : 0.0105, depth: b.pelt === 'scales' ? 0.0026 : 0.0016 }, [rump, loin, chest, crown] = pose.spine, far = (pts: V3[]) => pts.map((q): V3 => [q[0], q[1], q[2] - 0.006]);
  const leg = (pts: V3[], near: boolean, hind: boolean) => { const p = near ? pts : far(pts), line = smoothly(p, 7), thick = (t: number) => lerp(hind ? G * 0.62 : G * 0.46, 0.0085, Math.min(1, t * 1.9)) * (1 + 0.12 * Math.sin(t * 9)); c.chain(f, line, thick, { k: 0.007 }); foot(c, f, p[p.length - 1], line[5], b.foot); };
  leg(pose.hind[1], false, true); leg(pose.fore[1], false, false);
  // Tail first, so that it lies behind.
  const tail = smoothly(pose.tail, 12), T = b.tail, end = tail[12], dir = unit(sub(end, tail[10]));
  if (T === 'scut') c.ball(f, add(rump, [-G * 0.95, 0.012, 0.006]), 0.014, { k: 0.004, pelt: 'fur', size: 0.008, depth: 0.0016 });
  else { c.chain(f, tail, (t) => (T === 'brush' ? 0.007 + 0.017 * Math.sin(Math.min(1, t * 1.1) * Math.PI) ** 0.8 : T === 'hair' ? 0.012 + 0.008 * Math.sin(t * 3) : T === 'leaf' ? lerp(G * 0.5, 0.006, t) : lerp(0.0105, 0.0055, t)), { k: 0.004, ...(T === 'brush' || T === 'hair' ? { pelt: 'fur' as const, size: 0.008, depth: 0.0022 } : T === 'leaf' ? fur : {}) }); if (T === 'tuft') for (const i of [-1, 0, 1]) c.blade(f, end, [dir[0] - dir[1] * i * 0.5, dir[1] + dir[0] * i * 0.5, 0.1], [0, 0, 1], 0.036, 0.0085, 0.9, { bead: 0.003 }); if (T === 'leaf') leaf(f, end, dir, 0.62); }
  c.chain(f, smoothly([rump, loin, chest], 8), (t) => G * (kind === 'hound' || kind === 'griffin' ? 0.82 - 0.16 * Math.sin(t * Math.PI) + 0.18 * t : 0.9 + 0.1 * Math.sin(t * Math.PI)), { k: 0.012, ...fur });
  const nape = more.back ? ([chest[0] - 0.01, crown[1] + 0.01, crown[2] + 0.02] as V3) : crown; c.chain(f, smoothly([chest, mix(chest, nape, 0.5).map((v, i) => v + (i === 0 ? -0.006 : 0)) as V3, nape], 5), (t) => lerp(G * 0.85, b.skull * 0.86, t ** 0.7), { k: 0.012, ...fur });
  if (b.crest) { const ridge = [...smoothly([rump, loin, chest], 7).map((q) => add(q, [0, G * 0.92, 0.004])), ...smoothly([chest, nape], 5).slice(1).map((q) => add(q, [-b.skull * 0.72, b.skull * 0.42, 0.004]))]; for (const [i, q] of ridge.entries()) if (i) c.blade(f, q, [-0.75, 0.75, 0], [-0.4, -0.6, 0.5], kind === 'horse' ? 0.034 : 0.02, 0.0085, 1, { w0: 0.8, widest: 0.3, flutes: 1 }); }
  const H = within(f, nape, (more.back ? Math.PI - 0.1 : pose.head) + g.wobble(0.1), 1, !!more.back, 0.22);
  if (b.mane) for (const ring of [0, 1, 2]) for (const i of range(6)) { const a = 1.1 + (i / 5) * 3.6, r = 0.026 + ring * 0.004; c.blade(H, [-0.008 - ring * 0.014 + Math.cos(a) * r * 0.4, Math.sin(a) * r, 0.016 - ring * 0.002], [-0.75 + Math.cos(a) * 0.5, Math.sin(a) * 0.9, 0.2], [0.1, 0, 1], 0.046, 0.0115, 1.5, { bend: g.wobble(8), flutes: 2, bead: 0.0035 }); }
  head(c, H, b, more.gape ?? g.pick([0, 0.2, 0.5, 0.9]));
  leg(pose.hind[0], true, true); leg(pose.fore[0], true, false);
  if (b.wings && pose.wing) wing(c, f, pose.wing[0], pose.wing[1], 1.08, kind === 'dragon');
}

// ---- Birds

/** A bird from the side: pelican, goose, cock or crow. */
export function bird(c: Clay, f: Frame, kind: 'pelican' | 'goose' | 'cock' | 'crow', small = false) {
  const neck: V3[] = { pelican: [[0.045, 0.03, 0], [0.075, 0.085, 0.01], [0.055, 0.12, 0.02], [0.082, 0.1, 0.03]], goose: [[0.045, 0.025, 0], [0.07, 0.07, 0.006], [0.062, 0.115, 0.01], [0.08, 0.135, 0.012]], cock: [[0.04, 0.03, 0], [0.055, 0.07, 0.004], [0.06, 0.1, 0.008]], crow: [[0.045, 0.02, 0], [0.065, 0.045, 0.006], [0.078, 0.058, 0.01]] }[kind] as V3[], tip = neck[neck.length - 1], down = kind === 'pelican' ? -1.35 : kind === 'goose' ? -0.25 : -0.1, s = small ? 0.021 : 0.0195, H = within(f, tip, down, 1, false, 0.15), long = { pelican: 0.066, goose: 0.032, cock: 0.02, crow: 0.034 }[kind], skin: Finish = { pelt: 'scales', size: 0.011, depth: 0.0022 };
  for (const i of range(5)) { const a = Math.PI + (kind === 'cock' ? -0.95 : -0.1) + (i - 2) * (kind === 'cock' ? 0.3 : 0.16); c.blade(f, [-0.05, 0.0, -0.004 + i * 0.002], [Math.cos(a), Math.sin(a), 0], kind === 'cock' ? [Math.sin(a) * -1, -1, 0.2] : [0, 0, 1], kind === 'cock' ? 0.1 : 0.06, 0.0115, kind === 'cock' ? 1.7 : 0.3, { w0: 0.7, widest: 0.7 }); }
  for (const [x, z] of [[0.004, 0.012], [-0.012, -0.006]]) { c.lump(f, [x, -0.03, z], [x + 0.004, -0.062, z], 0.011, 0.0055, { k: 0.005 }); c.lump(f, [x + 0.004, -0.062, z], [x + 0.008, -0.092, z], 0.0046, 0.0042, { k: 0.002, pelt: 'rings', size: 0.005, depth: 0.0008 }); for (const i of [-1, 0, 1, 2]) { const a = i === 2 ? Math.PI : i * 0.5; c.lump(f, [x + 0.008, -0.092, z], [x + 0.008 + Math.cos(a) * 0.02, -0.097, z + 0.004 + Math.sin(a) * 0.012], 0.0042, 0.002, { k: 0.002 }); } }
  c.chain(f, smoothly([[-0.055, 0.0, 0], [-0.005, -0.004, 0.006], [0.045, 0.02, 0]], 5), (t) => 0.018 + 0.024 * Math.sin(Math.PI * (0.18 + t * 0.66)), { k: 0.01, ...skin }); c.chain(f, smoothly(neck, 7), (t) => lerp(kind === 'goose' ? 0.021 : 0.026, kind === 'goose' ? 0.0115 : 0.0135, t ** 0.7), { k: 0.008, ...skin });
  c.ball(H, [0, 0, 0], s, { k: 0.006 }); c.lump(H, [s * 0.6, 0, 0], [s + long, -s * 0.15, 0], s * 0.5, kind === 'goose' ? 0.006 : 0.0026, { k: 0.003, flat: kind === 'goose' ? 0.7 : 1, up: [0, 1, 0] }); c.lump(H, [s * 0.6, -s * 0.35, 0], [s + long * 0.86, -s * 0.42, 0], s * 0.34, 0.002, { k: 0.002 }); c.cut(H, [s * 0.85, -s * 0.24, 0.01], [s + long * 1.1, -s * 0.3, 0.01], 0.0012, 0.0012, 0.0006); eye(c, H, [s * 0.3, s * 0.2, s * 0.72], 0.0052, [0.2, 0, 1]);
  if (kind === 'cock') { for (const i of range(4)) c.ball(H, [-s * 0.6 + i * 0.009, s * 1.02 + Math.sin(i) * 0.002, 0], 0.0072, { k: 0.002 }); c.ball(H, [s * 0.75, -s * 0.95, 0.002], 0.0075, { k: 0.002 }); }
  wing(c, f, [0.03, 0.022, 0.03], kind === 'pelican' ? 2.3 : 2.75, 0.8);
}
/** A bird from in front, with its wings out: an eagle that looks aside, or an owl that looks at you. */
export function spread(c: Clay, f: Frame, owl: boolean) {
  for (const s of [-1, 1]) { const w: Frame = { ...f, x: [f.x[0] * s, f.x[1] * s, f.x[2] * s], y: owl ? f.y : [-f.y[0], -f.y[1], -f.y[2]] }; wing(c, w, owl ? [0.03, 0.04, 0.085] : [0.024, -0.03, 0.09], owl ? -0.62 : -0.5, owl ? 0.82 : 1.08); }
  for (const i of range(5)) { const a = -Math.PI / 2 + (i - 2) * 0.24; c.blade(f, [(i - 2) * 0.006, -0.045, 0.078], [Math.cos(a), Math.sin(a), -0.12], [0, 0, 1], 0.095, 0.0145, 0.35, { w0: 0.6, widest: 0.72 }); }
  c.lump(f, [0, 0.03, 0.088], [0, -0.045, 0.082], owl ? 0.045 : 0.036, 0.022, { k: 0.01, pelt: 'scales', size: 0.014, depth: 0.003 });
  for (const s of [-1, 1]) { c.lump(f, [s * 0.02, -0.04, 0.1], [s * 0.03, -0.074, 0.106], 0.014, 0.007, { k: 0.005 }); for (const i of [-1, 0, 1]) c.chain(f, [[s * 0.03, -0.078, 0.106], [s * 0.03 + i * 0.011, -0.086, 0.12], [s * 0.03 + i * 0.013, -0.1, 0.112]], (t) => lerp(0.0052, 0.0018, t), { k: 0.002 }); }
  if (!owl) { c.lump(f, [0, 0.045, 0.095], [0.006, 0.092, 0.1], 0.026, 0.018, { k: 0.008, pelt: 'scales', size: 0.011, depth: 0.0022 }); head(c, within(f, [0.008, 0.104, 0.104], 0.05, 0.86, false, 0.3), { ...BUILDS.griffin, ear: 'none' }, 0.5); return; }
  c.lump(f, [0, 0.083, 0.1], [0, 0.088, 0.1], 0.047, 0.046, { k: 0.008, flat: 0.8 });
  for (const s of [-1, 1]) { c.cut(f, [s * 0.0205, 0.087, 0.142], [s * 0.0206, 0.087, 0.142], 0.019, 0.019, 0.003, 0.5); for (const i of range(13)) { const a = (i / 13) * TAU; c.blade(f, [s * 0.0205 + Math.cos(a) * 0.011, 0.087 + Math.sin(a) * 0.011, 0.131], [Math.cos(a), Math.sin(a), 0.22], [0, 0, 1], 0.0125, 0.0036, 0.25, { flutes: 1, t0: 0.003, t1: 0.002, blend: 0.001 }); } c.ball(f, [s * 0.0205, 0.087, 0.132], 0.0098, { k: 0.001 }); c.cut(f, [s * 0.0205, 0.087, 0.143], [s * 0.0206, 0.087, 0.143], 0.0034, 0.0034, 0.0006); c.blade(f, [s * 0.02, 0.116, 0.1], [s * 0.45, 1, 0.1], [0, 0, 1], 0.038, 0.011, 0.3, { w0: 0.9, widest: 0.2 }); c.lump(f, [s * 0.004, 0.103, 0.143], [s * 0.034, 0.116, 0.126], 0.0062, 0.0038, { k: 0.003 }); }
  c.lump(f, [0, 0.084, 0.142], [0, 0.064, 0.147], 0.0068, 0.0018, { k: 0.002 });
}

// ---- Bosses

/** What may be on a boss, apart from a whorl of leaves. */
export type Theme = 'dragon' | 'eagle' | 'owl' | 'lion' | 'cat' | 'ram' | 'ox' | 'bear' | 'hares' | 'rose' | 'shield' | 'vine' | 'sleeper' | 'pelican' | 'mouse';
type Leaf = (c: Clay, f: Frame, o: V3, t: V3, size: number) => void;
/** A rim of leaves to fill the ground round whatever is in the middle. */
function rim(c: Clay, leaf: Leaf, n: number, r: number, size: number, from = 0) { for (const i of range(n)) { const a = from + ((i + c.g.wobble(0.06)) / n) * TAU, q = a + 0.45, z = 0.085 * Math.sqrt(1 - (r / 0.185) ** 2); leaf(c, FLAT, [Math.cos(a) * r, Math.sin(a) * r, z + 0.012], [Math.cos(q), Math.sin(q), -0.42 * (r / z) * 0.5], size); } }

export function theme(c: Clay, kind: Theme, leaf: Leaf) {
  const { g } = c, hand = g.chance(0.5), F: Frame = within(FLAT, [0, 0, 0], g.wobble(0.08), 1), own = (f: Frame, o: V3, t: V3, size: number) => leaf(c, f, o, t, size), side: Frame = { ...F, x: hand ? F.x : [-F.x[0], -F.x[1], -F.x[2]] };
  if (kind === 'dragon') {
    // Round and round: the body lies along the edge, the neck comes in over it, and the jaws close on the tail.
    const N = 26, turn = g.range(5.2, 5.45), R = 0.128, line = range(N + 1).map((i): V3 => { const t = i / N, a = 0.9 + t * turn, r = t < 0.72 ? R : lerp(R, 0.088, (t - 0.72) / 0.28); return [Math.cos(a) * r, Math.sin(a) * r, 0.078 + 0.055 * Math.max(0, (t - 0.66) / 0.34)]; }), girth = (t: number) => (t < 0.55 ? lerp(0.008, 0.041, (t / 0.55) ** 0.8) : lerp(0.041, 0.022, (t - 0.55) / 0.45)), f = side;
    c.chain(f, line, girth, { k: 0.005, pelt: 'scales', size: 0.0145, depth: 0.0034 });
    for (const i of range(N - 3)) { const q = line[i + 2], out = unit([q[0], q[1], 0]); if (i % 2) c.blade(f, add(q, [out[0] * girth((i + 2) / N) * 0.7, out[1] * girth((i + 2) / N) * 0.7, girth((i + 2) / N) * 0.62]), [out[0] * 0.6 - out[1] * -0.6, out[1] * 0.6 + out[0] * -0.6, 0.45], [-out[1], out[0], 0.2], 0.022, 0.0085, 0.8, { w0: 0.9, widest: 0.25, flutes: 1 }); }
    const s = line[Math.round(N * 0.56)], sa = Math.atan2(s[1], s[0]); wing(c, f, [s[0] * 0.95, s[1] * 0.95, 0.12], sa - 1.75, 0.9, g.chance(0.6));
    for (const [k, out] of [[0.5, 0.2], [0.68, 0.9]]) { const q = line[Math.round(N * k)], a = Math.atan2(q[1], q[0]), e: V3 = [Math.cos(a + out) * 0.172, Math.sin(a + out) * 0.172, 0.085]; c.chain(f, smoothly([[q[0], q[1], 0.1], [Math.cos(a + out * 0.4) * 0.165, Math.sin(a + out * 0.4) * 0.165, 0.11], e], 4), (t) => lerp(0.018, 0.0085, t), { k: 0.006 }); foot(c, within(f, e, a + out + 1.2), [0, 0, 0], [-0.02, 0, 0], 'claw'); }
    const tip = line[N], before = line[N - 2]; head(c, within(f, [tip[0], tip[1], tip[2] + 0.008], Math.atan2(tip[1] - before[1], tip[0] - before[0]) + 0.02, 1.2, false, 0.02), BUILDS.dragon, 0.9); leaf(c, f, [line[0][0], line[0][1], 0.08], [line[0][1], -line[0][0], 0.1], 0.72);
    return;
  }
  if (kind === 'eagle' || kind === 'owl') { if (kind === 'owl') rim(c, leaf, 6, 0.1, 1.0, 0.3); spread(c, { ...side, o: [0, kind === 'owl' ? -0.01 : 0.004, 0], k: kind === 'owl' ? 1.1 : 0.93 }, kind === 'owl'); return; }
  if (kind === 'lion' || kind === 'cat' || kind === 'ram' || kind === 'ox' || kind === 'bear') { if (kind !== 'lion') rim(c, leaf, 9, 0.118, 0.95, g.range(0, 6)); mask(c, { ...side, o: [0, 0, kind === 'lion' ? -0.022 : 0], k: kind === 'lion' ? 1.28 : 1.06 }, kind, (o, t, size) => leaf(c, side, o, t, size)); return; }
  if (kind === 'hares') {
    // Three hares run in a ring, and have only three ears between them, yet each has two.
    for (const i of range(3)) {
      const f = within(side, [0, 0, 0.082], (i / 3) * TAU, 1), arc = (t: number, r: number, z = 0): V3 => [Math.cos(t) * r, Math.sin(t) * r, z], fur: Finish = { pelt: 'fur', size: 0.0095, depth: 0.0016, k: 0.008 }, H0 = 1.34;
      // An ear lies along each side of the triangle in the middle, from one head to the next.
      const p = arc(H0 + 0.1, 0.074, 0.03), q = arc(H0 + 0.1 + TAU / 3, 0.07, 0.034), d = sub(q, p); c.blade(f, p, d, [0, 0, 1], Math.hypot(...d) * 1.0, 0.0165, 0.25, { flutes: 1, phase: 0.5, depth: 0.85, w0: 0.5, widest: 0.5, t0: 0.0085, t1: 0.0065 });
      for (const [t, r, l, near] of [[0.1, 0.13, -0.5, 1], [0.16, 0.122, -0.36, 0], [0.92, 0.128, 0.42, 1], [0.98, 0.12, 0.56, 0]]) c.chain(f, smoothly([arc(t, r, near * 0.014), arc(t + l * 0.3, r + 0.026, near * 0.016), arc(t + l * 0.75, r + 0.024, 0.006), arc(t + l, r + 0.032, 0)], 6), (u) => lerp(t < 0.5 ? 0.02 : 0.0125, 0.0068, Math.min(1, u * 1.5)), { k: 0.005 });
      c.chain(f, range(7).map((k) => arc(0.08 + (k / 6) * 0.95, 0.122 + 0.008 * Math.sin((k / 6) * Math.PI), 0.01)), (t) => 0.0235 + 0.0085 * Math.cos(t * Math.PI * 1.15), fur); const h = arc(H0, 0.106, 0.018); c.chain(f, [arc(1.03, 0.122, 0.01), h], (t) => lerp(0.0185, 0.0165, t), fur); head(c, within(f, h, H0 + Math.PI / 2 - 0.35, 0.92, false, 0.1), { ...BUILDS.hare, ear: 'none' }, 0); c.ball(f, arc(-0.14, 0.13, 0.014), 0.0135, { k: 0.003, pelt: 'fur', size: 0.007, depth: 0.0018 });
    }
    return;
  }
  if (kind === 'rose') {
    // Petals in rings, each over the gap between two of the ring outside it, and little leaves between the outermost.
    const n = g.pick([5, 5, 6]), rings = g.int(2, 3); for (const i of range(n)) { const a = ((i + 0.5) / n) * TAU; c.blade(F, [Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0.075], [Math.cos(a), Math.sin(a), 0], [0, 0, 1], 0.1, 0.021, 0.35, { w0: 0.8, widest: 0.3, flutes: 2, t0: 0.01 }); }
    for (const r of range(rings)) {
      // Cupped petals: a flattened lump for each, then a shallow hollow in it, so that its edge stands up and turns over.
      const k = 1 - r * (rings === 2 ? 0.42 : 0.3), z = 0.07 + r * 0.02, spot = range(n).map((i) => { const a = ((i + (r % 2 ? 0.5 : 0)) / n) * TAU; return [Math.cos(a), Math.sin(a)]; }), R = 0.066 * k * (5 / n) ** 0.8;
      for (const [x, y] of spot) { const up: V3 = [-x * 0.28, -y * 0.28, 1]; c.lump(F, [x * 0.05 * k, y * 0.05 * k, z], [x * 0.084 * k, y * 0.084 * k, z + 0.012], R * 0.8, R, { k: 0.002, flat: 0.34, up }); }
      for (const [x, y] of spot) { const up: V3 = [-x * 0.28, -y * 0.28, 1], lift = R * 0.34 * 0.92; c.cut(F, [x * 0.045 * k - x * 0.28 * lift, y * 0.045 * k - y * 0.28 * lift, z + lift], [x * 0.08 * k - x * 0.28 * lift, y * 0.08 * k - y * 0.28 * lift, z + 0.012 + lift], R * 0.55, R * 0.72, 0.004, 0.42, up); c.lump(F, [x * 0.03 * k, y * 0.03 * k, z + R * 0.1], [x * 0.1 * k, y * 0.1 * k, z + 0.012 + R * 0.08], 0.004, 0.0015, { k: 0.006 }); }
    }
    const z = 0.078 + rings * 0.02; c.ball(F, [0, 0, z - 0.008], 0.028, { k: 0.002 }); for (const i of range(19)) { const a = i * 2.39996, r = 0.0062 * Math.sqrt(i + 0.3); c.ball(F, [Math.cos(a) * r, Math.sin(a) * r, z + 0.02 - r * r * 12], 0.0044, { k: 0.0008 }); }
    return;
  }
  if (kind === 'shield') {
    rim(c, leaf, 7, 0.105, 1.1, g.range(0, 6)); const S = within(FLAT, [0, 0.004, 0], 0, 1); c.blade(S, [0, 0.098, 0.105], [0, -1, 0.1], [0, 0, -1], 0.195, 0.082, 0.22, { r1: 0.9, w0: 1, widest: 0.34, flutes: 0, depth: 0, t0: 0.014, t1: 0.011, dome: 0.1, blend: 0.002 }); const z = 0.132, raise: Finish = { k: 0.002, flat: 0.7 }, charge = g.pick(['lion', 'cross', 'chevron', 'bend', 'roundels', 'fess'] as const);
    if (charge === 'lion') animal(c, within(S, [-0.006, 0.02, z - 0.004], 0, 0.56), 'lion', 'rearing', own); if (charge === 'cross') { c.lump(S, [0, 0.088, z], [0, -0.07, z], 0.0125, 0.0125, raise); c.lump(S, [-0.066, 0.034, z - 0.002], [0.066, 0.034, z - 0.002], 0.0125, 0.0125, raise); }
    if (charge === 'chevron' || charge === 'fess') { const d = charge === 'fess' ? 0 : 0.044; for (const s of [-1, 1]) c.lump(S, [0, 0.03, z], [s * 0.064, 0.03 - d, z - 0.002], 0.013, 0.013, raise); for (const p of [[-0.038, 0.072], [0.038, 0.072], [0, -0.034]] as P2[]) for (const k of range(5)) c.ball(S, [p[0] + Math.cos(k * 1.2566) * 0.009, p[1] + Math.sin(k * 1.2566) * 0.009, z], 0.0078, { k: 0.002 }); }
    if (charge === 'bend') { c.lump(S, [-0.06, 0.078, z - 0.002], [0.05, -0.03, z - 0.002], 0.0135, 0.0135, raise); for (const k of [-1, 0, 1]) c.ball(S, [-0.004 + k * 0.034, 0.024 - k * 0.034, z + 0.005], 0.0085, { k: 0.001 }); } if (charge === 'roundels') for (const p of [[-0.036, 0.062], [0.036, 0.062], [0, 0.0], [0, 0.062], [-0.02, 0.03], [0.02, 0.03]].slice(0, g.pick([3, 6])) as P2[]) c.ball(S, [p[0], p[1], z], 0.0145, { k: 0.001, flat: 0.5 });
    return;
  }
  if (kind === 'vine') {
    // A stem tied in a ring, with leaves outside it and bunches of grapes within.
    const n = 24, R = 0.088; c.chain(F, range(n + 1).map((i): V3 => { const a = (i / n) * TAU; return [Math.cos(a) * R * (1 + 0.06 * Math.sin(a * 5)), Math.sin(a) * R * (1 + 0.06 * Math.sin(a * 5)), 0.088 + 0.008 * Math.sin(a * 5)]; }), () => 0.0095, { k: 0.004, pelt: 'fur', size: 0.008, depth: 0.0012 }); rim(c, leaf, g.int(6, 7), 0.092, 1.25, g.range(0, 6));
    const m = g.int(2, 3); for (const i of range(m)) { const a = (i / m) * TAU + 0.5, o: V3 = [Math.cos(a) * 0.056, Math.sin(a) * 0.056, 0.092]; for (const k of range(24)) { const t = k / 23, r = 0.029 * (1 - t) ** 0.6, b = k * 2.4; c.ball(F, [o[0] - Math.cos(a) * t * 0.062 - Math.sin(a) * Math.cos(b) * r, o[1] - Math.sin(a) * t * 0.062 + Math.cos(a) * Math.cos(b) * r, o[2] + 0.012 + Math.sin(b) * r * 0.6], 0.0105, { k: 0.0012 }); } }
    return;
  }
  if (kind === 'pelican') { rim(c, leaf, 6, 0.108, 0.95, g.range(0, 6)); bird(c, within(side, [-0.006, 0.002, 0.1], 0, 1.02), 'pelican'); for (const i of range(3)) { const f = within(side, [0.052 + i * 0.03 - 0.01 * i, -0.075 + i * 0.012, 0.112 + (i % 2) * 0.01], 0.7, 0.36); bird(c, f, 'crow', true); } c.chain(side, range(9).map((i): V3 => [lerp(-0.04, 0.12, i / 8), -0.103 - 0.01 * Math.sin((i / 8) * Math.PI), 0.1]), () => 0.011, { k: 0.003, pelt: 'fur', size: 0.006, depth: 0.0026 }); return; }
  if (kind === 'mouse') { rim(c, leaf, 7, 0.088, 1.3, g.range(0, 6)); const f = within(side, [0.004, 0.0, 0.125], g.wobble(0.5), 0.86); c.chain(f, smoothly([[-0.06, 0, 0], [0.0, 0.006, 0.01], [0.055, 0, 0]], 5), (t) => 0.026 + 0.022 * Math.sin(Math.PI * (0.25 + 0.5 * (1 - t))), { k: 0.01, pelt: 'fur', size: 0.01, depth: 0.0014 }); head(c, within(f, [0.07, 0.006, 0.006], -0.15, 0.9), { ...BUILDS.bear, muzzle: [0.05, 0.019, 0.005], ear: 'none' }, 0); for (const z of [1, -0.6]) c.lump(f, [0.052, 0.034, 0.024 * z + 0.006], [0.05, 0.042, 0.026 * z + 0.006], 0.02, 0.018, { k: 0.002, flat: 0.4, up: [1, 0, 0.5] }); c.chain(f, smoothly([[-0.085, -0.004, 0], [-0.14, 0.02, -0.02], [-0.17, -0.03, -0.05], [-0.13, -0.08, -0.05]], 18), (t) => lerp(0.0085, 0.0035, t), { k: 0.002, pelt: 'rings', size: 0.007, depth: 0.0008 }); for (const x of [-0.04, 0.04]) foot(c, f, [x + 0.018, -0.03, 0.03], [x, 0, 0], 'paw'); return; }
  // Something asleep, nose to tail: a hound, a fox or a cat.
  const what = g.pick(['hound', 'fox', 'cat'] as const), b = BUILDS[what], f = side, fur: Finish = { k: 0.012, ...(b.pelt === 'fur' ? { pelt: 'fur' as const, size: 0.0125, depth: 0.0019 } : {}) }, ring = (a: number, r: number, z: number): V3 => [Math.cos(a) * r, Math.sin(a) * r, z];
  rim(c, leaf, 9, 0.132, 0.8, g.range(0, 6)); c.chain(f, range(10).map((i) => ring(3.0 - (i / 9) * 3.25, 0.078, 0.088)), (t) => lerp(0.043, 0.036, t) + 0.007 * Math.sin(t * Math.PI), fur);
  c.chain(f, smoothly([ring(3.1, 0.076, 0.1), [-0.05, -0.005, 0.118], [-0.012, 0.012, 0.11]], 5), (t) => lerp(0.04, 0.02, t), fur); foot(c, f, [0.004, 0.014, 0.112], [-0.03, 0, 0.11], 'paw'); // haunch
  c.chain(f, smoothly([ring(3.2, 0.09, 0.08), [-0.1, -0.07, 0.085], [-0.045, -0.118, 0.095], [0.03, -0.128, 0.1], [0.078, -0.1, 0.105]], 14), (t) => (what === 'fox' ? 0.011 + 0.017 * Math.sin(t * Math.PI) : lerp(0.0125, 0.007, t)), { k: 0.004, ...(what === 'fox' ? { pelt: 'fur' as const, size: 0.008, depth: 0.0024 } : {}) });
  for (const [x, y] of [[-0.045, -0.052], [-0.036, -0.088]]) { c.chain(f, smoothly([[0.06, -0.035, 0.095], [0.02, y * 1.05, 0.11], [x, y, 0.108]], 5), (t) => lerp(0.02, 0.0095, t), { k: 0.006 }); foot(c, within(f, [x, y, 0.108], Math.PI), [0, 0, 0], [-0.02, 0, 0], 'paw'); }
  const h: V3 = [0.026, -0.062, 0.138]; c.chain(f, smoothly([ring(-0.2, 0.08, 0.1), [0.066, -0.05, 0.122], h], 4), (t) => lerp(0.037, 0.03, t), fur); head(c, within(f, h, Math.PI + 0.06, 1.25, true, -0.12), b, 0);
}

// ---- Under the seats

export type Scene = 'griffin and hare' | 'dragon and lion' | 'hound and hare' | 'fox and goose' | 'pelican' | 'owl' | 'boar' | 'two rams' | 'cat and mice' | 'lion' | 'horse' | 'cocks' | 'bear' | 'dragon' | 'ox';
export const SCENES: Scene[] = ['griffin and hare', 'dragon and lion', 'hound and hare', 'fox and goose', 'pelican', 'owl', 'boar', 'two rams', 'cat and mice', 'lion', 'horse', 'cocks', 'bear', 'dragon', 'ox'];
/** A scene for a seat, about 0.6 wide and 0.34 high before it is shrunk to fit, with a branch of leaves wherever it would be empty. */
export function scene(c: Clay, kind: Scene, leaf: Leaf) {
  const { g } = c, flip = g.chance(0.5), W: Frame = { ...FLAT, x: flip ? [-1, 0, 0] : [1, 0, 0] }, own = (f: Frame, o: V3, t: V3, size: number) => leaf(c, f, o, t, size), put = (x: number, y: number, k: number, a = 0, back = false): Frame => { const f = within(W, [x, y, 0.032], a, k); return back ? { ...f, x: [-f.x[0], -f.x[1], -f.x[2]] } : f; }, any = (...s: Stance[]) => g.pick(s);
  const spray = (x: number, y: number, a: number, size: number) => leaf(c, W, [x, y, 0.03], [Math.cos(a), Math.sin(a), 0.1], size), branch = (pts: V3[], r = 0.008) => c.chain(W, smoothly(pts, 12), () => r, { k: 0.004, pelt: 'fur', size: 0.007, depth: 0.001 }), ground = () => c.chain(W, range(13).map((i): V3 => [lerp(-0.22, 0.22, i / 12), -0.117 + 0.006 * Math.sin(i * 2.1), 0.03]), () => 0.017, { k: 0.008, pelt: 'fur', size: 0.012, depth: 0.002 });
  const tree = (x: number) => { branch([[x, -0.11, 0.035], [x + 0.01, -0.03, 0.035], [x - 0.006, 0.05, 0.035]], 0.0095); for (const [a, y] of [[0.5, 0.02], [2.5, 0.0], [1.5, 0.05], [0.9, 0.05], [2.2, 0.05]]) spray(x, y, a, 0.8); };
  if (kind === 'griffin and hare') { animal(c, put(-0.07, 0.012, 1.08), 'griffin', 'walking', own, { gape: 0.7 }); animal(c, put(0.14, -0.05, 0.82, 0.5), 'hare', 'rearing', own, { gape: 0.3 }); spray(0.18, 0.06, 0.6, 0.8); }
  else if (kind === 'dragon and lion') { ground(); animal(c, put(-0.105, -0.005, 0.88), 'dragon', 'rearing', own, { gape: 0.9 }); animal(c, put(0.11, -0.005, 0.88, 0, true), 'lion', 'rearing', own, { gape: 0.9 }); }
  else if (kind === 'hound and hare') { animal(c, put(-0.085, -0.02, 0.88), 'hound', 'running', own, { gape: 0.6 }); animal(c, put(0.145, 0.0, 0.6), 'hare', 'running', own); branch([[-0.24, 0.075, 0.03], [-0.05, 0.1, 0.03], [0.1, 0.085, 0.03], [0.23, 0.11, 0.03]]); for (const x of [-0.16, -0.04, 0.08, 0.18]) spray(x, 0.09, x > 0 ? -0.9 : -2.2, 0.6); }
  else if (kind === 'fox and goose') { ground(); animal(c, put(-0.05, -0.01, 1.05), 'fox', 'walking', own, { gape: 0.5 }); bird(c, put(0.135, 0.03, 0.72, 0.9, true), 'goose'); spray(0.0, 0.085, 1.2, 0.8); spray(-0.03, 0.085, 2.1, 0.8); }
  else if (kind === 'pelican') { bird(c, put(-0.01, 0.0, 1.2), 'pelican'); for (const i of range(3)) bird(c, put(0.06 + i * 0.036, -0.09 + (i % 2) * 0.01, 0.4, 0.7), 'crow', true); branch([[-0.1, -0.12, 0.04], [0.04, -0.132, 0.055], [0.16, -0.11, 0.05]], 0.013); for (const s of [-1, 1]) for (const a of [0.1, 0.9]) spray(s * 0.15, 0.0, s > 0 ? a : Math.PI - a, 0.95); }
  else if (kind === 'owl') { spread(c, { ...W, o: [0, -0.005, -0.03] }, true); for (const s of [-1, 1]) { bird(c, put(s * 0.165, 0.02, 0.52, 0, s > 0), 'crow'); branch([[s * 0.06, -0.1, 0.03], [s * 0.15, -0.045, 0.04], [s * 0.235, -0.05, 0.03]]); spray(s * 0.22, -0.05, s > 0 ? -0.4 : Math.PI + 0.4, 0.65); } }
  else if (kind === 'two rams') { ground(); for (const s of [-1, 1]) animal(c, put(s * 0.118, -0.01, 0.92, s * 0.1, s > 0), 'ram', 'rearing', own); }
  else if (kind === 'cat and mice') { ground(); animal(c, put(-0.06, 0.0, 1.05), 'cat', any('sitting', 'walking'), own); for (const [x, y] of [[0.12, -0.085], [0.19, -0.08], [0.15, 0.03]]) { const f = put(x, y, 0.42, y > 0 ? -1.2 : 0); c.chain(f, smoothly([[-0.05, 0, 0], [0, 0.006, 0.01], [0.05, 0, 0]], 4), (t) => 0.044 - 0.016 * t, { k: 0.01, pelt: 'fur', size: 0.01, depth: 0.0014 }); head(c, within(f, [0.065, 0.0, 0.008], -0.1, 0.85), { ...BUILDS.bear, muzzle: [0.032, 0.02, 0.006], ear: 'round' }, 0); c.chain(f, smoothly([[-0.085, -0.01, 0], [-0.15, 0.02, 0], [-0.19, -0.01, 0]], 6), (t) => lerp(0.008, 0.004, t), { k: 0.002 }); } tree(0.235); }
  else if (kind === 'cocks') { ground(); for (const s of [-1, 1]) bird(c, put(s * 0.105, -0.012, 1.0, 0, s > 0), 'cock'); }
  else { const what = kind as Kind; ground(); const how = what === 'bear' ? any('sitting', 'walking') : what === 'horse' ? any('walking', 'rearing') : any('walking', 'sitting', 'lying'); animal(c, put(-0.01, what === 'horse' ? 0.012 : 0.0, what === 'horse' ? (how === 'rearing' ? 0.84 : 0.96) : how === 'sitting' && BUILDS[what].wings ? 1.0 : 1.15), what, how, own, { back: g.chance(0.25) }); tree(-0.205); tree(0.21); }
}
