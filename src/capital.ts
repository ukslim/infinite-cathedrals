/**
 * Grows a stiff-leaf capital: decides the carver's habits and where every blade goes. A blade is a ribbon of stone that rolls up
 * along a spiral; stalks and lobes are both blades. The cutting itself happens on the GPU (`shaders/field.wgsl`).
 * Metres, z up, the ring at the top of the shaft at z = 0.
 */
import { at, Clay, dirIn, scene, SCENES, theme, type Frame, type Scene, type Theme } from './beasts';
import { Rng, stream } from './rng';

export type V3 = [number, number, number];
export interface Blade {
  /** Root; direction it sets off in; the side it rolls towards. */
  o: V3; t: V3; n: V3;
  /** Radius of the roll at the root and at the tip, and how far round it goes. */
  r0: number; r1: number; turn: number;
  /** Sideways drift, per metre along squared. */
  bend: number;
  /** Half-widths at the root and at the widest, and where that is (1: no rounded tip). */
  w0: number; w1: number; widest: number;
  /** Half-thickness at root and tip. */
  t0: number; t1: number;
  /** Hollows cut across the width, their depth, and whether an arris (0) or a hollow (0.5) runs down the middle. */
  flutes: number; depth: number; phase: number;
  /** Rise of the middle above the edges, as a share of the half-width. */
  dome: number;
  /** How softly it runs into what is there already. */
  blend: number;
  /** Radius of the bead at the tip. */
  bead: number;
  stalk: boolean;
  /** Not a ribbon but a rounded lump from `o` to `t`, a point here, `r0` thick at one end and `r1` at the other; `turn` is how far it is flattened along `n`. -1 takes away what it would fill. */
  lump?: 1 | -1;
  /** What is cut into a lump: 1 scales, 2 fur, 3 rings; the size of one; how deep. And how far along a longer run it starts, and how many go round. */
  pelt?: [number, number, number]; run?: [number, number];
}
export type Hand = 'scooped' | 'ribbed' | 'beaded';
export interface Carver {
  hand: Hand; stems: number; lobes: number; fan: number; roll: number; turn: number; tighten: number; flare: number;
  width: number; depth: number; dome: number; lean: number; spring: number; height: number; tiers: number; sprays: boolean; unevenness: number;
}
export interface Capital {
  carver: Carver;
  blades: Blade[];
  /** Radius at the ring, how much it opens, height, and how late it opens. */
  bell: { r: number; flare: number; h: number; power: number };
  /** Outline of the slab from its underside up, as radius and height; `sides` 0 for round. */
  slab: { sides: number; r: number; h: number; profile: [number, number][] };
  marble: boolean;
  /** A boss is the same carving laid on a low dome, z pointing at the viewer. */
  boss?: boolean;
  /** What a boss or a misericord shows. */
  shows?: Shows;
  /** Centre and radius of a pier standing behind, for shade. */
  core?: [number, number, number];
}

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mix2 = (a: V3, ka: number, b: V3, kb: number): V3 => [a[0] * ka + b[0] * kb, a[1] * ka + b[1] * kb, a[2] * ka + b[2] * kb];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Place and frame at a share `u` of the way along a blade. */
export function along(b: Blade, u: number): { p: V3; t: V3; n: V3 } {
  const a = u * b.turn, r = lerp(b.r0, b.r1, u), c = add(b.o, b.n, b.r0), out = mix2(b.t, Math.sin(a), b.n, -Math.cos(a));
  return { p: add(c, out, r), t: mix2(b.t, Math.cos(a), b.n, Math.sin(a)), n: mix2(out, -1, out, 0) };
}

function carverOf(g: Rng): Carver {
  const hand = g.pick<Hand>(['scooped', 'ribbed', 'beaded']), by = <T>(a: T, b: T, c: T) => (hand === 'scooped' ? a : hand === 'ribbed' ? b : c);
  return {
    hand,
    stems: g.int(6, 9),
    lobes: by(g.pick([5, 5, 7]), g.pick([5, 7]), 5),
    fan: by(g.range(1.15, 1.5), g.range(0.7, 1.0), g.range(1.0, 1.35)),
    roll: by(g.range(0.04, 0.05), g.range(0.038, 0.047), g.range(0.034, 0.044)),
    turn: by(g.range(3.2, 3.9), g.range(3.3, 4.0), g.range(2.8, 3.5)),
    tighten: g.range(0.78, 0.96),
    flare: by(g.range(1.0, 2.2), g.range(0.3, 1.2), g.range(0.8, 1.8)),
    width: g.range(0.85, 1.15),
    depth: by(g.range(0.62, 0.8), g.range(0.45, 0.65), g.range(0.3, 0.5)),
    dome: by(g.range(-0.12, 0.08), g.range(0.25, 0.45), g.range(0.3, 0.5)),
    lean: g.chance(0.4) ? g.range(0.16, 0.34) * (g.chance(0.5) ? 1 : -1) : g.wobble(0.05),
    spring: g.range(0.74, 0.98),
    height: g.range(0.86, 1),
    tiers: g.chance(0.45) ? 2 : 1,
    sprays: g.chance(0.6),
    unevenness: g.range(0.3, 1),
  };
}

/** The lobes at the head of a stalk: a fan of blades that all roll over the same way. */
function head(out: Blade[], g: Rng, c: Carver, at: { p: V3; t: V3; n: V3 }, size: number, lobes: number, fan: number) {
  const side = cross(at.t, at.n), half = (lobes - 1) / 2, j = c.unevenness;
  // The carver leaves a solid knob and cuts the lobes on it. This is a wire that winds in to the middle of the roll and ends in a ball.
  const roll = c.roll * size;
  out.push({ o: add(at.p, at.t, -0.01 * size), t: at.t, n: at.n, r0: roll, r1: 0.001, turn: 1.2, bend: 0, w0: 0.004, w1: 0.004, widest: 0.5, t0: 0.004, t1: 0.004, flutes: 0, depth: 0, phase: 0, dome: 0, blend: 0.004, bead: roll * (lobes > 3 ? 0.74 : 0.6), stalk: false });
  // Outer lobes first, so that the middle one lies over them.
  const order = Array.from({ length: lobes }, (_, i) => i - half).sort((a, b) => Math.abs(b) - Math.abs(a));
  for (const i of order) {
    const k = half ? i / half : 0, a = k * fan * (lobes > 3 ? 1 : 0.86) + g.wobble(0.07 * j), t = unit(mix2(at.t, Math.cos(a), side, Math.sin(a)));
    // Side lobes break off lower down, roll less and flare away. If they went as far round as the middle one, they would all meet
    // again on the far side, like the segments of a melon.
    const e = Math.abs(k), s = size * (1 - 0.18 * e) * (1 + g.wobble(0.09 * j)), r0 = roll * (1.05 - 0.1 * e) * (1 + g.wobble(0.03 * j));
    const wide = c.width * s * (c.hand === 'ribbed' ? 0.0185 : c.hand === 'scooped' ? 0.0225 : 0.024) * (lobes > 5 ? 0.86 : lobes > 3 ? 1 : 1.42);
    out.push({
      o: add(add(at.p, side, k * 0.009 * size), at.t, (-0.014 - 0.02 * e) * size), t, n: at.n,
      r0, r1: r0 * c.tighten, turn: c.turn * (1 - 0.26 * e) * (1 + g.wobble(0.1 * j)), bend: (k * c.flare) / size + g.wobble(0.9 * j),
      w0: wide * 0.45, w1: wide, widest: c.hand === 'beaded' ? 0.7 : 0.6, t0: (c.hand === 'scooped' ? 0.0125 : 0.0095) * s, t1: 0.007 * s,
      flutes: c.hand === 'scooped' ? 1 : 2, depth: c.depth, phase: c.hand === 'scooped' ? 0.5 : 0, dome: c.dome,
      blend: 0.0028, bead: c.hand === 'beaded' ? 0.0115 * s : c.hand === 'scooped' ? 0.007 * s : 0, stalk: false,
    });
  }
}

export function growCapital(salt: string, ...address: (string | number)[]): Capital {
  const g = stream(salt, ...address, 'capital'), c = carverOf(stream(salt, ...address, 'carver'));
  const bell = { r: 0.098, flare: g.range(0.05, 0.068), h: 0.262, power: g.range(2.2, 3.2) }, blades: Blade[] = [], heads: (() => void)[] = [];
  const stalk = (name: string, angle: number, high: number, size: number, lobes: number, second: boolean) => {
    const r = stream(salt, ...address, name), j = c.unevenness, a = angle + r.wobble(0.03 * j), lean = c.lean + r.wobble(0.05 * j);
    const turn = c.spring * (1 + r.wobble(0.05 * j)) * (second ? 1.05 : 1), rise = high * (1 + r.wobble(0.025 * j)), radius = rise / Math.sin(Math.min(turn, 1.5)), room = (Math.PI * bell.r) / c.stems;
    const outward: V3 = [Math.cos(a), Math.sin(a), 0], round: V3 = [-Math.sin(a), Math.cos(a), 0], mid = a + lean * 0.55, n: V3 = [Math.cos(mid), Math.sin(mid), 0];
    const t = unit(add([0, 0, Math.cos(lean)], [-Math.sin(mid), Math.cos(mid), 0], Math.sin(lean)));
    const b: Blade = {
      o: add(mix2(outward, bell.r + (second ? 0.001 : 0.003), round, 0), t, -0.012 - Math.abs(lean) * room), t, n, r0: radius, r1: radius, turn, bend: 0,
      w0: room * (second ? 0.6 : 0.96), w1: 0.024 * size, widest: 1, t0: 0.0095, t1: 0.0095 * size,
      flutes: 3, depth: 0.55, phase: 0, dome: -0.12, blend: second ? 0.008 : 0.012, bead: 0, stalk: true,
    };
    blades.push(b);
    // Lobes go after every stalk: they are joined on, not melted in.
    heads.push(() => {
      head(blades, r, c, along(b, 1), size, lobes, c.fan);
      if (!c.sprays || second) return;
      for (const s of [-1, 1]) {
        const at = along(b, 0.7 + r.wobble(0.05 * j)), side = cross(at.t, at.n), q = 1.0 * s;
        const dir = unit(mix2(at.t, Math.cos(q), side, Math.sin(q)));
        const twig: Blade = { ...b, o: add(at.p, side, s * 0.008), t: dir, n: at.n, r0: 0.075, r1: 0.05, turn: 0.75, bend: -s * 3, w0: 0.008, w1: 0.0065, t0: 0.006, t1: 0.0055, flutes: 1, depth: 0.3, dome: 0.1, blend: 0.004 };
        blades.push(twig);
        head(blades, r, c, along(twig, 1), size * 0.5, 3, c.fan * 0.85);
      }
    });
  };
  const start = g.range(0, 6.28), step = (2 * Math.PI) / c.stems, tall = 0.226 * c.height;
  const grand = 1.16 * Math.min(1.1, 7.6 / c.stems);
  if (c.tiers === 2) for (let i = 0; i < c.stems; i++) stalk(`low ${i}`, start + (i + 0.5) * step, tall * 0.56, grand * 0.6, Math.min(5, c.lobes), true);
  for (let i = 0; i < c.stems; i++) stalk(`high ${i}`, start + i * step, tall, grand, c.lobes, false);
  for (const h of heads) h();
  return { carver: c, blades, bell, slab: slabOf(g), marble: g.chance(0.6) };
}

/** What is on a boss: most often leaves, and then whatever the carver had a mind to. */
export type Shows = 'leaves' | Theme | `under ${Scene}`;
const LOTS: [Shows, number][] = [['leaves', 9], ['rose', 2.5], ['vine', 2.5], ['lion', 2], ['dragon', 2], ['shield', 2], ['eagle', 1.5], ['ram', 1], ['ox', 1], ['sleeper', 1.2], ['cat', 1], ['bear', 0.8], ['owl', 1], ['pelican', 1], ['hares', 0.8], ['mouse', 0.5]];
export function growBoss(salt: string, ...address: (string | number)[]): Capital {
  const g = stream(salt, ...address, 'shows'); let left = g.range(0, LOTS.reduce((n, [, w]) => n + w, 0)); const shows = LOTS.find(([, w]) => (left -= w) < 0)?.[0] ?? 'leaves';
  return shows === 'leaves' ? { ...leafBoss(salt, ...address), shows } : carve(shows, salt, ...address);
}
/** What is under a seat. Neighbours differ: each seat takes the next scene from a shuffled list. */
export function growMisericord(salt: string, where: string, address: string): Capital {
  const g = stream(salt, 'misericords'), list = [...SCENES]; for (let i = list.length - 1; i > 0; i--) { const j = g.int(0, i); [list[i], list[j]] = [list[j], list[i]]; }
  const seat = Number(/\d+/.exec(address)?.[0] ?? 0); return carve(`under ${list[(stream(salt, where, 'row').int(0, list.length - 1) + seat) % list.length]}`, salt, where, address);
}
/** Carves the named thing, on a round boss or on the wider block under a seat. */
export function carve(shows: Shows, salt: string, ...address: (string | number)[]): Capital {
  if (shows === 'leaves') return leafBoss(salt, ...address);
  const c: Carver = { ...carverOf(stream(salt, ...address, 'carver')), lobes: 3 }, clay = new Clay(stream(salt, ...address, 'beast')), wide = shows.startsWith('under '), dome = wide ? 0.022 : 0.085;
  // Flat leaves, each with its lobes spread and its tips turned down: the stiff-leaf of a capital would crowd out what it surrounds.
  const habit = stream(salt, ...address, 'leaf'), lobes = habit.pick([3, 5, 5]), fan = habit.range(1.1, 1.5), sharp = habit.range(0.36, 0.6), ribs = habit.pick([2, 2, 1]), berry = habit.chance(0.35);
  const leaf = (k: Clay, f: Frame, o: V3, t: V3, size: number) => {
    const s = size * f.k, T = dirIn(f, t), up = unit(add(f.z, T, -(f.z[0] * T[0] + f.z[1] * T[1] + f.z[2] * T[2]))), side = cross(T, up), down = mix2(up, -1, up, 0), O = at(f, o), half = (lobes - 1) / 2;
    k.blades.push({ o: add(O, T, -0.02 * s), t: T, n: down, r0: 0.3 * s, r1: 0.3 * s, turn: 0.16, bend: k.g.wobble(4) / s, w0: 0.005 * s, w1: 0.006 * s, widest: 1, t0: 0.006 * s, t1: 0.006 * s, flutes: 0, depth: 0, phase: 0, dome: 0, blend: 0.006 * s, bead: 0, stalk: true });
    for (const i of Array.from({ length: lobes }, (_, j) => j - half).sort((x, y) => Math.abs(y) - Math.abs(x))) {
      const e = Math.abs(i / half), a = (i / half) * fan + k.g.wobble(0.07), d = unit(add(mix2(T, Math.cos(a), side, Math.sin(a)), up, 0.28)), n = unit(add(down, d, -(down[0] * d[0] + down[1] * d[1] + down[2] * d[2]))), long = 0.072 * s * (1 - 0.3 * e) * (1 + k.g.wobble(0.06)), turn = 1.25 + k.g.wobble(0.15);
      k.blades.push({ o: add(add(O, T, (0.016 - 0.012 * e) * s), up, (0.004 - 0.003 * e) * s), t: d, n, r0: long / turn, r1: (long / turn) * 0.9, turn, bend: ((i / half) * 4 + k.g.wobble(2)) / s, w0: 0.011 * s, w1: 0.0185 * s * (lobes > 3 ? 0.92 : 1.15), widest: sharp, t0: 0.0085 * s, t1: 0.005 * s, flutes: ribs, depth: 0.75, phase: ribs === 1 ? 0.5 : 0, dome: 0.12, blend: 0.0025 * s, bead: 0, stalk: false });
    }
    if (berry) k.ball(f, add(add(o, unit(t), 0.01 * size), [0, 0, 1], 0.009 * size), 0.0072 * size, { k: 0.001 });
  };
  if (wide) scene(clay, shows.slice(6) as Scene, leaf); else theme(clay, shows as Theme, leaf);
  return { carver: c, blades: clay.blades, bell: { r: wide ? 0.29 : 0.185, flare: wide ? 0.15 : 0.185, h: dome, power: 1 }, slab: { sides: 0, r: 0, h: 0, profile: [] }, marble: false, boss: true, shows };
}

/** A leaf boss: a whorl of stiff-leaf round a knot, on a low dome. Same axes as a capital, but hung upside down. */
function leafBoss(salt: string, ...address: (string | number)[]): Capital {
  const g = stream(salt, ...address, 'boss'), c = { ...carverOf(stream(salt, ...address, 'carver')), lobes: g.pick([3, 5]) }, blades: Blade[] = [], heads: (() => void)[] = [];
  const n = g.int(5, 7), start = g.range(0, 6.28), swirl = g.range(0.2, 0.6) * (g.chance(0.5) ? 1 : -1), size = 1.62 * Math.min(1, 6 / n), dome = 0.085;
  // Each leaf runs out over the dome from the middle and then rolls up towards the viewer, so that its lobes face down into the church.
  const leaf = (name: string, a: number, from: number, long: number, turn: number, high: number, s: number, lobes: number) => {
    const r = stream(salt, ...address, name), b = a + swirl + r.wobble(0.05), t: V3 = unit([Math.cos(b), Math.sin(b), -0.22]);
    const up: V3 = unit(add([0, 0, 1], t, -t[2])), radius = long / turn;
    const stem: Blade = { o: [Math.cos(a) * from, Math.sin(a) * from, high], t, n: up, r0: radius, r1: radius * 0.8, turn, bend: swirl * 1.2, w0: 0.012 * s, w1: 0.022 * s, widest: 1, t0: 0.011, t1: 0.0095, flutes: 3, depth: 0.5, phase: 0, dome: 0.1, blend: 0.006, bead: 0, stalk: true };
    blades.push(stem);
    heads.push(() => head(blades, r, { ...c, roll: Math.min(c.roll, 0.042) }, along(stem, 0.95), s, lobes, c.fan));
  };
  for (let i = 0; i < n; i++) leaf(`outer ${i}`, start + (i / n) * 2 * Math.PI, 0.05, 0.17, 0.75, dome * 0.92, size, c.lobes);
  const m = g.int(3, 4);
  for (let i = 0; i < m; i++) leaf(`inner ${i}`, start + ((i + 0.5) / m) * 2 * Math.PI, 0.012, 0.062, 0.8, dome * 1.05, 0.85, 3);
  for (const h of heads) h();
  return { carver: c, blades, bell: { r: 0.185, flare: 0.185, h: dome, power: 1 }, slab: { sides: 0, r: 0, h: 0, profile: [] }, marble: false, boss: true };
}

/** Moulded slab: neck, roll, deep hollow, big roll, top. */
function slabOf(g: Rng): Capital['slab'] {
  const sides = g.pick([0, 0, 8]), r = g.range(0.25, 0.27), h = g.range(0.075, 0.092), p: [number, number][] = [[0.1, 0]];
  const arc = (cr: number, cz: number, rad: number, a0: number, a1: number, n = 14) => { for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); p.push([cr + Math.cos(a) * rad, cz + Math.sin(a) * rad]); } };
  const inner = r - 0.055, small = 0.0105, big = h * 0.24;
  p.push([inner - 0.012, 0]);
  arc(inner, small, small, -Math.PI / 2, Math.PI / 2.2);
  p.push([inner - 0.002, small * 2 + 0.003]);
  // The hollow is what throws the black line under the edge.
  const hz = small * 2 + 0.003, top = h - 2 * big - 0.006;
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * (Math.PI / 2); p.push([lerp(inner - 0.004, r - big * 1.05, 1 - Math.cos(a)), lerp(hz, top, Math.sin(a))]); }
  p.push([r - big, top + 0.004]);
  arc(r - big, top + 0.006 + big, big, -Math.PI / 2, Math.PI / 2, 22);
  p.push([r - big - 0.004, h + 0.002], [0, h + 0.002]);
  return { sides, r, h, profile: p };
}

export const BLADE_FLOATS = 28;
/** Layout of `Blade` in `field.wgsl`. */
export function packBlades(blades: Blade[]): Float32Array<ArrayBuffer> {
  const f = new Float32Array(blades.length * BLADE_FLOATS);
  blades.forEach((b, i) => f.set(b.lump ? [...b.o, b.r0, ...b.t, b.r1, ...b.n, b.turn, 0, 0, 0, 0, ...(b.run ?? [0, 1]), 0, b.lump > 0 ? 2 : 3, ...(b.pelt ?? [0, 1, 0]), 0, 0, 0, b.blend, 0] : [
    ...b.o, b.r0, ...b.t, b.r1, ...b.n, b.turn, ...cross(b.t, b.n), b.bend,
    b.w0, b.w1, b.widest, b.stalk ? 1 : 0, b.t0, b.t1, b.flutes, b.depth, b.phase, b.dome, b.blend, b.bead,
  ], i * BLADE_FLOATS));
  return f;
}
