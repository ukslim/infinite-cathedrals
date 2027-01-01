/**
 * The font: a bowl on a stem on steps, and often something over it to keep the water clean, which may be centuries younger. Every building has one. It stands
 * at the west end, in the middle or under an arch of the arcade, because it is where one comes in.
 *
 * Bowls are built about the upright line through their middle, with z = 0 on top of the steps. A side of one is drawn as if on a wall at x = 0 that faces -x, as
 * everything in tabernacle.ts is, and then turned into its place, or bent round.
 */
import type { Shows, V3 } from '../capital';
import { Builder, lerp, M, unit, type Arch, type Material } from '../geometry/mesh';
import { once, trace, type Profile } from '../geometry/profile';
import { noise } from '../noise';
import { stream, type Rng } from '../rng';
import type { Bay, Site } from './build';
import type { FontKind, Lid } from './history';
import { bayAt } from './layout';
import { frame, tube } from './memorials';
import { BRONZE, skin } from './mother';
import { cushion, drawTracery, foiled, plainCapital, pointed, traceryOf, trefoil } from './parts';
import type { Plan } from './plan';
import { base, SLIM } from './profiles';
import { saint } from './saints';
import { cusped, dress, finial, crocket, flat, flower, follow, ogee, onWall, pinnacle, rounded, scaled } from './tabernacle';
import { clad, dimmed, spun, swag } from './throne';

type P2 = [number, number];
const TAU = 2 * Math.PI, range = (n: number) => Array.from({ length: n }, (_, i) => i), OAK = 0, DARK = 2;
/** Each step's height and tread. */
const RISE = 0.16, TREAD = 0.33;

export interface Font {
  kind: FontKind; year: number; lid: Lid; raised: number;
  /** Middle of it on the floor, and whether that is under an arch of the arcade rather than in the middle of the nave. */ at: [number, number]; side: -1 | 0 | 1;
  /** How many sides the bowl has, or none if it is round, and how far it is from its middle to one of them. */ sides: 0 | 4 | 8; half: number;
  steps: { n: number; sides: 4 | 8; /** To the edge of the top one. */ inner: number; /** Black and white marble. */ chequered: boolean };
  /** Heights from the floor: top of the steps, and of the bowl. */ foot: number; rim: number; /** How far the lid hangs over it. */ lifted: number;
  /** To the edge of the lowest step. */ reach: number; /** Whatever it is, it ends below this, leaving out the chain. */ top: number; /** Where its chain is made fast. */ chain?: number;
  /** Water to the brim: how high, and how far across. */ pool?: { at: V3; long: number };
}
const FORM: Record<Exclude<FontKind, 'table'>, { sides: 0 | 4 | 8; half: number; high: number; inner: number; steps: [number, number]; shape: 4 | 8 }> = {
  tournai: { sides: 4, half: 0.5, high: 0.98, inner: 0.72, steps: [1, 2], shape: 4 }, tub: { sides: 0, half: 0.43, high: 0.92, inner: 0.66, steps: [1, 2], shape: 8 }, lead: { sides: 0, half: 0.4, high: 0.96, inner: 0.66, steps: [1, 2], shape: 8 },
  early: { sides: 8, half: 0.5, high: 0.98, inner: 0.72, steps: [1, 2], shape: 8 }, decorated: { sides: 8, half: 0.47, high: 1.06, inner: 0.76, steps: [1, 3], shape: 8 }, perp: { sides: 8, half: 0.48, high: 1.08, inner: 0.78, steps: [2, 3], shape: 8 },
  classical: { sides: 0, half: 0.44, high: 1.02, inner: 0.66, steps: [2, 2], shape: 4 }, gothic: { sides: 8, half: 0.47, high: 1.06, inner: 0.78, steps: [2, 3], shape: 8 },
  boulder: { sides: 0, half: 0.34, high: 0.86, inner: 0, steps: [0, 0], shape: 8 }, leaves: { sides: 0, half: 0.36, high: 0.96, inner: 0.7, steps: [0, 1], shape: 8 }, stack: { sides: 0, half: 0.36, high: 0.94, inner: 0, steps: [0, 0], shape: 8 },
};
const NEW: FontKind[] = ['boulder', 'leaves', 'stack'], HIGH: Record<Lid, number> = { none: 0.05, lid: 0.3, spire: 3.9, dome: 1.9 };

const known = new WeakMap<object, Font | null>();
/** What it is and where. Nothing where the table of water serves. */
export function fontOf(p: Plan): Font | undefined {
  const { font: h } = p.history, was = known.get(p); if (was !== undefined) return was ?? undefined; if (h.kind === 'table') { known.set(p, null); return undefined; }
  const g = stream(p.salt, 'font', 'plan'), form = FORM[h.kind], n = g.int(...form.steps), side = h.west ? 0 : g.pick([-1, 1] as const), wide = side ? Math.min(n, 2) : n, foot = wide * RISE, y = bayAt(p, side ? 1 - p.reach : -p.reach), modern = NEW.includes(h.kind);
  // Only a heavy lid needs a chain, and only the high vault has anywhere to hang one from.
  const hung = !side && (h.lid === 'dome' || h.lid === 'spire') && g.chance(0.6), lifted = hung ? g.range(0.5, 0.7) : 0, at: [number, number] = [side * p.pier.x, y], rim = foot + form.high, reach = (form.inner || 0.62) + Math.max(0, wide - 1) * TREAD;
  const f: Font = { ...h, at, side, sides: form.sides, half: form.half, steps: { n: wide, sides: form.shape, inner: form.inner, chequered: h.kind === 'classical' }, foot, rim, lifted, reach, top: rim + lifted + HIGH[h.lid] + 0.1, ...(hung && { chain: p.vault.ridge - 0.25 }), ...(modern && { pool: { at: [at[0], at[1], rim - 0.004], long: form.half } }) };
  known.set(p, f); return f;
}
export const signature = (f: Font) => `${f.kind}, ${f.lid}${f.chain ? ' on a chain' : ''}, ${f.steps.n} steps, ${f.side ? 'arcade' : 'west'}`;

// ---- setting out

/** Turned, or with flat sides, the first of which looks along x. */
function sided(b: Builder, n: number, profile: Profile, z = 0, m: Material = M.dressed, around = 72) { if (!n) { b.turn(profile, [0, 0, z], m, around); return; } const o = new Builder(); o.turn(profile, [0, 0, z], m, 0, n); b.place(o, 2 / n); }
/** What is carved on a side: a place on it, and how big. */
type Carved = { y: number; z: number; x?: number; scale: number; shows: Shows };
/** Draws each side, `r` from the middle. What `f` gives back is carved there from a distance field. */
function faces(b: Builder, n: number, r: number, f: (o: Builder, k: number) => Carved[] | void, sites?: Site[], stuff: { marble: boolean } = { marble: false }) {
  for (const k of range(n)) {
    const o = new Builder(), a = (k / n) * TAU, c = Math.cos(a), s = Math.sin(a), carved = f(o, k) ?? []; b.place(o, (4 * k) / n + 2, [c * r, s * r]);
    for (const [i, q] of carved.entries()) { const out = r - (q.x ?? 0); sites?.push({ address: `font ${k}/${i}`, kind: 'relief', at: [c * out + s * q.y, s * out - c * q.y, q.z], yaw: a, scale: q.scale, marble: stuff.marble, core: [0, 0, 0], slab: 0, shows: q.shows }); }
  }
}
/** Bends what was drawn on a flat wall round something `r(z)` from its middle. */
function bent(b: Builder, strip: Builder, r: (z: number) => number) {
  for (const v of strip.verts) { const [x, y, z] = v.p, [nx, ny, nz] = v.n, R = r(1), a = Math.PI - y / R, c = Math.cos(a), s = Math.sin(a), q = r(z) - x, lean = (r(z + 0.01) - r(z - 0.01)) / 0.02; v.p = [c * q, s * q, z]; v.n = unit([-nx * c + ny * s, -nx * s - ny * c, nz + nx * lean]); }
  b.append(strip);
}
/** The top of a bowl, from its edge to the basin, and the basin itself, lined with lead. */
function basin(b: Builder, n: number, R: number, r: number, z: number, deep: number, m: Material = M.dressed) {
  const N = 64, edge = (a: number) => (n ? R / Math.cos(((((a + Math.PI / n) % (TAU / n)) + TAU / n) % (TAU / n)) - Math.PI / n) : R);
  b.grid(2, N + 1, m, (i, j) => { const a = (j / N) * TAU, q = i ? r : edge(a); return { p: [Math.cos(a) * q, Math.sin(a) * q, z], n: [0, 0, 1], u: 0, v: 0, open: 1 }; });
  b.grid(9, N + 1, M.lead, (i, j) => { const t = (i / 8) * (Math.PI / 2), a = (j / N) * TAU, q = r * Math.cos(t) ** 0.6, h = -deep * Math.sin(t); return { p: [Math.cos(a) * q, Math.sin(a) * q, z + h], n: unit([-Math.cos(a) * Math.cos(t), -Math.sin(a) * Math.cos(t), 0.15 + Math.sin(t)]), u: 0.31 + 0.15 * Math.sin(3 * a), v: 0.4 + 0.3 * h, open: 0.95 - 0.45 * (i / 8) }; });
}
/** Two strands wound into a rope, round a ring. */
function cable(b: Builder, R: number, z: number, r: number, strands: number, m: Material = M.dressed) {
  const N = strands * 8, K = 10; b.grid(N + 1, K + 1, m, (i, j) => {
    const a = (i / N) * TAU, f = (j / K) * TAU, w = Math.abs(Math.sin((strands * a) / 2 + f / 2 + 0.3)), q = r * (0.74 + 0.3 * w ** 0.7), dip = 0.8 * Math.cos((strands * a) / 2 + f / 2 + 0.3) * Math.sign(Math.sin((strands * a) / 2 + f / 2 + 0.3)), out = Math.cos(f), up = Math.sin(f);
    return { p: [Math.cos(a) * (R + out * q), Math.sin(a) * (R + out * q), z + up * q], n: unit([Math.cos(a) * out + Math.sin(a) * dip * 0.7, Math.sin(a) * out - Math.cos(a) * dip * 0.7, up]), u: 0, v: 0, open: 0.35 + 0.6 * w };
  });
}
/** A half-round moulding along a line on the wall. */
const roll = (b: Builder, line: P2[], r: number, out = 0, m: Material = M.dressed) => tube(b, onWall(line, out), () => r, m, 7);
const arcOf = (y: number, a: number, z: number, n = 14): P2[] => range(n + 1).map((i) => { const t = Math.PI * (1 - i / n); return [y + Math.cos(t) * a, z + Math.sin(t) * a]; });
const ringOf = (y: number, z: number, r: number, n = 32): P2[] => range(n + 1).map((i) => [y + Math.cos((i / n) * TAU) * r, z + Math.sin((i / n) * TAU) * r]);
/** A column with a spiral cut in it, or a plain one, from z0 to z1. */
function pillar(b: Builder, x: number, y: number, r: number, z0: number, z1: number, m: Material, twist = 0) {
  if (!twist) { b.shaft([x, y, z0], r, z1, m, 20); return; }
  const N = 40, K = 24; b.grid(N + 1, K + 1, m, (i, j) => { const t = i / N, a = (j / K) * TAU, w = 4 * a + twist * TAU * t, q = r * (1 - 0.14 * (0.5 - 0.5 * Math.cos(w)) ** 2), d = 0.35 * Math.sin(w) * (0.5 - 0.5 * Math.cos(w)); return { p: [x + Math.cos(a) * q, y + Math.sin(a) * q, lerp(z0, z1, t)], n: unit([Math.cos(a) - Math.sin(a) * d * 2, Math.sin(a) + Math.cos(a) * d * 2, d * 0.5]), u: 0, v: 0, open: 0.6 + 0.4 * (0.5 + 0.5 * Math.cos(w)) }; });
}
/** What it stands on. The Victorians liked black and white, and so did the age before them. */
function steps(f: Font, g: Rng): Builder {
  const b = new Builder(), { n, sides, inner, chequered } = f.steps, panelled = (f.kind === 'perp' || f.kind === 'gothic') && g.chance(0.6);
  for (const k of range(n)) {
    const r = inner + (n - 1 - k) * TREAD, z = k * RISE, last = k === n - 1, in_ = last ? 0.001 : r - TREAD - 0.02;
    if (chequered) {
      // Tiles as wide as a tread is deep, so that they meet at the corners.
      sided(b, 4, flat([[r, 0], [r, RISE - 0.05], [r + 0.02, RISE - 0.035], [r + 0.02, RISE - 0.008], [r + 0.012, RISE]]), z, M.white); const c = Math.round((2 * r) / TREAD), s = (2 * r + 0.024) / c;
      for (const i of range(c)) for (const j of range(c)) { const edge = Math.min(i, j, c - 1 - i, c - 1 - j); if (last || edge === 0) b.rect([-r - 0.012 + i * s, -r - 0.012 + j * s, z + RISE], [s, 0, 0], [0, s, 0], [0, 0, 1], (i + j + k) % 2 ? M.marble : M.white); }
      continue;
    }
    sided(b, sides, flat([[r, 0], [r, RISE - 0.045], [r + 0.018, RISE - 0.03], [r + 0.018, RISE - 0.01], [r + 0.008, RISE], [in_, RISE]]), z);
    if (panelled && last) faces(b, sides, r, (o) => { const w = r * Math.tan(Math.PI / sides), m = Math.max(2, Math.round((2 * w) / 0.16)); for (const i of range(m)) { const y = ((i + 0.5) / m - 0.5) * 2 * w * 0.96; follow(o, scaled(SLIM, 0.24), onWall(foiled([y, z + 0.06], 0.052, 4, Math.PI / 4))); } });
  }
  return b;
}

// ---- bowls

interface Made { b: Builder; sites: Site[]; /** What it would take to shade it: boxes round its parts. */ solid: [V3, V3][]; wear: number }
type Maker = (f: Font, g: Rng, p: Plan) => Made;
const around = (r: number, z0: number, z1: number): [V3, V3] => [[-r, -r, z0], [r, r, z1]];
/** A box that fits inside something round: if its corners stuck out, they would darken the surface in stripes. */
const inside = (r: number, z0: number, z1: number) => around(r * 0.72, z0, z1);
const BEASTS: Shows[] = ['dragon', 'lion', 'eagle', 'ram', 'ox', 'owl', 'pelican', 'cat', 'bear', 'hares'];
const shuffled = <T>(g: Rng, list: readonly T[]): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = g.int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Blue-black stone from the Scheldt: a square block, beasts in rings on two of its sides and arches on the others, standing on a drum and four columns. */
const tournai: Maker = (f, g) => {
  const b = new Builder(), sites: Site[] = [], R = f.half, H = FORM.tournai.high, z0 = H - 0.4, m = M.marble, beasts = shuffled(g, BEASTS), laced = g.chance(0.5), spirals = g.pick([0, 1, 2]);
  sided(b, 4, flat([[0.56, 0], [0.56, 0.05], [0.53, 0.1], [0.47, 0.14], [0.001, 0.14]]), 0, m);
  sided(b, 0, rounded([[0.33, 0.13], [0.34, 0.17], [0.3, 0.2], [0.27, 0.24], [0.27, 0.3], [0.3, 0.33], [0.27, 0.36], [0.27, 0.42], [0.3, 0.45], [0.27, 0.48], [0.27, 0.53], [0.34, z0 + 0.01]]), 0, m);
  for (const x of [-1, 1]) for (const y of [-1, 1]) { const c = 0.375; b.turn(base(0.062, 0.35), [x * c, y * c, 0.13], m, 20); pillar(b, x * c, y * c, 0.064, 0.2, 0.49, m, (x === y ? 1 : 2) === spirals ? 1.3 * x : 0); cushion(b, [x * c, y * c, 0.475], 0.064, 0.1, z0 - 0.47, m); }
  sided(b, 4, flat([[0.3, z0 - 0.015], [0.46, z0], [R, z0 + 0.045], [R, H - 0.008], [R - 0.008, H]]), 0, m); sided(b, 4, flat([[0.47, z0 - 0.002], [0.001, z0 - 0.002]]), 0, m); basin(b, 4, R - 0.008, 0.36, H, 0.28, m);
  const mid = z0 + 0.222;
  faces(b, 4, R, (o, k) => {
    for (const z of [H - 0.03, z0 + 0.062]) roll(o, [[-R * 0.97, z], [R * 0.97, z]], 0.011, 0, m); for (const e of [-1, 1]) roll(o, [[e * R * 0.965, z0 + 0.05], [e * R * 0.965, H - 0.02]], 0.011, 0, m);
    if (k % 2 === 0) {
      for (const i of [-1, 0, 1]) { const y = i * 0.314; roll(o, ringOf(y, mid, 0.147), 0.0095, 0.004, m); for (const a of range(28)) { const t = (a / 28) * TAU; o.turn(DOT(), [-0.001, y + Math.cos(t) * 0.131, mid + Math.sin(t) * 0.131 - 0.004], m, 6); } }
      for (const y of [-0.157, 0.157]) for (const e of [-1, 1]) flower(o, [0.002, y, mid + e * 0.128], 0.034, [-1, 0, 0], m, undefined, 5);
      return [-1, 0, 1].map((i) => ({ y: i * 0.314, z: mid, x: 0.02, scale: 0.63, shows: beasts[(k / 2) * 3 + i + 1] }));
    }
    // Round arches, which cross where the carver felt like it.
    const n = 6, w = (2 * R * 0.93) / n, top = H - 0.055, a = laced ? w : w / 2 - 0.006, spring = top - a - 0.02; arcade(o, -n * w / 2, n, w, z0 + 0.085, spring, laced, 0.0095, m);
  }, sites, { marble: true });
  return { b, sites, solid: [around(R, z0, H), inside(0.27, 0, z0), around(0.56, 0, 0.12)], wear: 0.7 };
};
const DOT = once(() => trace((x, y) => Math.hypot(x, (y - 0.004)) - 0.0062, 0.0005, -0.004, 0.012, 0.014, 0.0015, 0.0003));
/** A row of round arches on little columns. Laced ones are two bays wide, and pass over and under each other. */
function arcade(o: Builder, from: number, n: number, w: number, z0: number, spring: number, laced: boolean, r: number, m: Material, closed = false) {
  for (const i of range(closed ? n : n + 1)) { const y = from + i * w; roll(o, [[y, z0], [y, spring]], r, 0, m); for (const [z, k] of [[z0 + r, 1.7], [spring, 1.6]]) tube(o, range(7).map((j): V3 => [-r * 0.15, y + (j / 3 - 1) * r * 2, z]), (t) => r * k * (0.3 + 0.55 * Math.sin(Math.PI * lerp(0.08, 0.92, t)) ** 0.6), m, 8); }
  for (const i of range(laced ? (closed ? n : n - 1) : n)) { const y = from + (laced ? i + 1 : i + 0.5) * w, a = laced ? w : w / 2, line = arcOf(y, a, spring, laced ? 18 : 12); tube(o, line.map(([q, z], k): V3 => [-(laced ? r * 0.55 * (1 + Math.sin((k / (line.length - 1)) * TAU)) : 0), q, z]), () => r, m, 7); }
}

/** A tub, which is what most of them were: round, a little narrower at the foot, with a rope round it and a band of ornament. */
const tub: Maker = (f, g) => {
  const b = new Builder(), R = f.half, H = FORM.tub.high, foot = R * g.range(0.84, 0.94), r = (z: number) => lerp(foot, R, Math.min(1, Math.max(0, (z - 0.1) / (H - 0.2)))), band = g.pick(['laced', 'laced', 'arches', 'chevrons'] as const), high = g.chance(0.5);
  sided(b, 0, flat([[foot + 0.1, 0], [foot + 0.1, 0.06], [foot + 0.06, 0.1], [foot, 0.115]])); b.turn([range(13).map((i) => { const z = lerp(0.1, H - 0.012, i / 12); return { p: [r(z), z] as P2, n: [1, 0] as P2, open: 1, along: z }; })], [0, 0, 0], M.dressed, 72); b.turn(rounded([[r(H) - 0.001, H - 0.014], [r(H) - 0.006, H - 0.003], [r(H) - 0.02, H]], 3), [0, 0, 0], M.dressed, 72); basin(b, 0, R - 0.02, R - 0.1, H, 0.3);
  cable(b, foot + 0.012, 0.145, 0.026, 44); cable(b, R + 0.004, H - 0.055, 0.024, 48); const lo = 0.2, hi = H - 0.1, strip = new Builder(), long = TAU * r(1), n = band === 'laced' ? g.int(14, 18) : g.int(10, 13), w = long / n;
  if (band !== 'chevrons') { const top = high ? hi - 0.17 : hi, a = band === 'laced' ? w : w / 2 - 0.004; arcade(strip, -long / 2, n, w, lo, top - a - 0.02, band === 'laced', 0.0135, M.dressed, true);
    if (high) { const c = (top + hi) / 2, m = n + 2, v = long / m; for (const z of [top + 0.012, hi - 0.008]) roll(strip, [...range(37)].map((i): P2 => [(i / 36 - 0.5) * long, z]), 0.008); // a stem that waves, with a leaf in each bend
      tube(strip, range(m * 8 + 1).map((i): V3 => [-0.004, (i / (m * 8) - 0.5) * long, c + 0.045 * Math.sin((i / 8) * Math.PI)]), () => 0.011, M.dressed, 7); for (const i of range(m)) { const y = (i + 0.5) * v - long / 2, e = i % 2 ? 1 : -1; flower(strip, [0.004, y, c + e * 0.022], 0.042, [-1, 0, 0], M.dressed, undefined, 5); } } }
  else for (const k of range(4)) { const m = 16, z = lerp(lo + 0.05, hi - 0.05, k / 3), v = long / m; roll(strip, range(2 * m + 1).map((i): P2 => [(i / 2) * v - long / 2, z + (i % 2 ? 0.042 : -0.042)]), 0.021); }
  bent(b, strip, r); return { b, sites: [], solid: [inside(R * 0.93, 0, H)], wear: 0.85 };
};

/** Cast in one sheet and bent round, with its pattern pressed in the sand: arches and flowers by turns. It stands on a drum of stone. */
const lead: Maker = (f, g) => {
  const b = new Builder(), R = f.half, H = FORM.lead.high, z0 = H - 0.42, t = new Builder(), r = (z: number) => R - 0.02 * Math.min(1, Math.max(0, (H - z) / 0.42)), n = g.int(9, 12), long = TAU * r(1), w = long / n, s = new Builder(), flowers = g.int(0, 1);
  sided(b, 0, rounded([[0.46, 0], [0.46, 0.06], [0.4, 0.1], [0.35, 0.16], [0.34, 0.2]])); sided(b, 0, flat([[0.34, 0.19], [0.34, z0 - 0.1], [0.39, z0 - 0.04], [0.43, z0 - 0.03], [0.43, z0], [0.001, z0]])); cable(b, 0.345, 0.2, 0.022, 38);
  t.turn(flat([[r(z0), z0], [r(H - 0.02), H - 0.01], [R + 0.006, H - 0.004], [R - 0.004, H + 0.004], [R - 0.022, H]]), [0, 0, 0], M.dressed, 72); basin(b, 0, R - 0.02, R - 0.03, H, 0.34);
  for (const z of [z0 + 0.025, z0 + 0.055, H - 0.03, H - 0.075]) roll(s, range(49).map((i): P2 => [(i / 48 - 0.5) * long, z]), 0.007);
  for (const i of range(n)) { const y = (i + 0.5) * w - long / 2, top = H - 0.105, a = w / 2 - 0.012; roll(s, [[y - a, z0 + 0.06], ...arcOf(y, a, top - a, 10), [y + a, z0 + 0.06]], 0.0085); const c = (z0 + 0.06 + top) / 2;
    if (i % 2 === flowers) { tube(s, range(9).map((k): V3 => [-0.003, y + 0.014 * Math.sin((k / 8) * TAU), lerp(z0 + 0.06, c + 0.05, k / 8)]), () => 0.006, M.dressed, 6); for (const [e, z] of [[-0.03, -0.07], [0.03, -0.02], [-0.03, 0.03], [0, 0.07]]) flower(s, [0.003, y + e, c + z], 0.029, [-1, 0, 0], M.dressed, undefined, 5); }
    else { roll(s, ringOf(y, c + 0.03, a * 0.62, 20), 0.006); flower(s, [0.003, y, c + 0.03], a * 0.55, [-1, 0, 0], M.dressed, undefined, 6); for (const e of [-1, 0, 1]) roll(s, [[y + e * a * 0.5, z0 + 0.06], [y + e * a * 0.5, c - a * 0.66]], 0.005); } }
  bent(t, s, r); t.verts.forEach((v, i) => { t.mats[i] = M.lead; const a = Math.atan2(v.p[1], v.p[0]); v.u = 0.31 + 0.17 * Math.sin(2 * a); v.v = 0.45 + 0.2 * (v.p[2] - z0); }); b.append(t); return { b, sites: [], solid: [inside(R * 0.93, z0, H), inside(0.34, 0, z0)], wear: 0.6 };
};

/** Purbeck, polished: a shallow bowl with plain arches sunk in each side, on one stout shaft with eight thin ones round it. */
const early: Maker = (f, g) => {
  const b = new Builder(), R = f.half, H = FORM.early.high, z0 = H - 0.3, m = M.marble, two = g.chance(0.7), tan = Math.tan(Math.PI / 8), D = 0.022, pale = g.chance(0.35), shafts = pale ? M.dressed : m, c = 0.335;
  sided(b, 8, flat([[0.56, 0], [0.56, 0.06], [0.52, 0.1], [0.001, 0.1]]), 0, m); b.turn(base(0.15, 0.55), [0, 0, 0.09], m, 40); b.shaft([0, 0, 0.2], 0.15, z0 - 0.06, shafts, 40);
  for (const k of range(8)) { const a = ((k + 0.5) / 8) * TAU, x = Math.cos(a) * c, y = Math.sin(a) * c; b.turn(base(0.032, 0.3), [x, y, 0.09], m, 16); b.shaft([x, y, 0.17], 0.032, z0 - 0.1, shafts, 14); plainCapital(b, 'early', [x, y, z0 - 0.11], 0.032, 0.115, m); }
  // The underside swells out from the shafts to the sides. The sides themselves stand behind their arches.
  sided(b, 8, flat([[0.1, z0 - 0.005], [0.42, z0], [0.455, z0 + 0.018], [0.455, z0 + 0.03], [R - 0.005, z0 + 0.045], [R, z0 + 0.055], [R, z0 + 0.065], [R - D, z0 + 0.07]]), 0, m); sided(b, 8, flat([[R - D, z0 + 0.06], [R - D, H - 0.05]]), 0, m); sided(b, 8, flat([[R - D, H - 0.052], [R, H - 0.05], [R, H - 0.008], [R - 0.008, H]]), 0, m); basin(b, 8, R - 0.008, R - 0.1, H, 0.2, m);
  faces(b, 8, R, (o) => {
    const w = R * tan, n = two ? 2 : 3, s = (2 * w) / n, a = s / 2 - 0.016, arch = pointed(0, a, a * 1.7, 0, 7), lo = z0 + 0.06, hi = H - 0.045, rise = Math.max(...arch.map((q) => q[1])), spring = hi - 0.02 - rise;
    for (const i of range(n)) { const y = (i + 0.5) * s - w, line: P2[] = arch.map(([q, z]) => [y + q, spring + z]), all: P2[] = [[y - s / 2, lo], [y - a, lo], ...line, [y + a, lo], [y + s / 2, lo]];
      o.grid(all.length, 2, m, (k, j) => ({ p: [0, all[k][0], j ? hi : all[k][1]], n: [-1, 0, 0], u: 0, v: 0, open: 1 })); const edge: P2[] = [[y - a, lo], ...line, [y + a, lo]];
      o.grid(edge.length, 2, m, (k, j) => { const p = edge[Math.max(0, k - 1)], q = edge[Math.min(edge.length - 1, k + 1)], t = unit([0, q[0] - p[0], q[1] - p[1]]); return { p: [j ? D : 0, edge[k][0], edge[k][1]], n: [0, t[2], -t[1]], u: 0, v: 0, open: j ? 0.5 : 0.85 }; }); }
  });
  return { b, sites: [], solid: [inside(R * 0.95, z0, H), inside(0.2, 0, z0), inside(0.5, 0, 0.1)], wear: 0.75 };
};

/** Every side is a window of its own design under a gable, as if the mason wanted a sample of each to show. */
const decorated: Maker = (f, g) => gabled(f, g, { bowl: M.dressed, shafts: M.dressed, leaves: false });
function gabled(f: Font, g: Rng, { bowl, shafts, leaves }: { bowl: Material; shafts: Material; leaves: boolean }): Made {
  const own = new Builder(), b = new Builder(), R = f.half, H = FORM.decorated.high, z0 = H - 0.46, w = R * Math.tan(Math.PI / 8), D = 0.03, straight = g.chance(0.5), a = w * 0.73, kinds = shuffled(g, ['geometric', 'intersecting', 'reticulated', 'geometric', 'intersecting', 'reticulated', 'geometric', 'reticulated'] as const), lights = shuffled(g, [2, 3, 3, 4, 2, 3, 4, 2]), corner = (r: number, k: number): P2 => { const t = ((k + 0.5) / 8) * TAU; return [(Math.cos(t) * r) / Math.cos(Math.PI / 8), (Math.sin(t) * r) / Math.cos(Math.PI / 8)]; };
  // Stem: eight shafts round a core.
  sided(b, 8, flat([[0.5, 0], [0.5, 0.05], [0.47, 0.08], [0.44, 0.09], [0.44, 0.13], [0.39, 0.165], [0.001, 0.165]])); sided(b, 8, flat([[0.235, 0.16], [0.235, z0 - 0.09], [0.27, z0 - 0.05], [0.36, z0 - 0.012], [0.4, z0]]));
  for (const k of range(8)) { const [x, y] = corner(0.265, k); b.turn(base(0.036, 0.28), [x, y, 0.155], M.dressed, 16); b.shaft([x, y, 0.22], 0.036, z0 - 0.14, shafts, 16); plainCapital(b, 'decorated', [x, y, z0 - 0.145], 0.036, 0.1); }
  faces(b, 8, 0.235, (o) => { follow(o, scaled(SLIM, 0.3), onWall([[-0.05, 0.19], ...trefoil(0, 0.05, z0 - 0.2), [0.05, 0.19], [-0.05, 0.19]])); });
  sided(own, 8, flat([[0.4, z0 - 0.002], [0.43, z0 + 0.012], [0.43, z0 + 0.03], [R + 0.004, z0 + 0.055], [R + 0.004, z0 + 0.075], [R - D, z0 + 0.085], [R - D, H - 0.055], [R - 0.005, H - 0.04], [R + 0.006, H - 0.03], [R + 0.006, H - 0.01], [R - 0.006, H]])); basin(own, 8, R - 0.006, R - 0.11, H, 0.3);
  faces(own, 8, R - D, (o, k) => {
    // Each window is drawn as big as a real one and then shrunk.
    const big = new Builder(), arch: Arch = { a: 1, r: 1.3, spring: 0.75 }, size = a, sill = z0 + 0.09; drawTracery(big, traceryOf(arch, 0, { kind: kinds[k], lights: lights[k] }), 0, 0); o.place(big, 0, [-0.012, 0, sill], size);
    const line: P2[] = [[-a, sill], ...pointed(0, a, a * 1.3, sill + 0.75 * size, 12), [a, sill]], top = H - 0.04, foot = sill + 0.68 * size; follow(o, scaled(SLIM, 0.55), onWall(line, 0.014));
    const gable: P2[] = straight ? [[-w * 0.97, foot], [-w * 0.48, lerp(foot, top, 0.52)], [0, top], [w * 0.48, lerp(foot, top, 0.52)], [w * 0.97, foot]] : ogee(w * 0.97, top - foot, 7).map(([y, z]) => [y, z + foot]);
    follow(o, scaled(SLIM, 0.42), onWall(gable, 0.03)); dress(o, onWall(gable, 0.036), 0.03, 4, 0.034, leaves ? M.brass : M.dressed); for (const e of [-1, 1]) flower(o, [-0.004, e * w * 0.7, H - 0.1], 0.026, [-1, 0, 0], M.dressed, undefined, 5);
  });
  for (const k of range(8)) { const [x, y] = corner(R - 0.012, k), q = new Builder(); pinnacle(q, [0, 0, 0], 0.016, H - z0 - 0.19, 0.13, M.dressed, 2); own.place(q, 0.5 + k / 2, [x, y, z0 + 0.06]); }
  faces(own, 8, 0.43, (o) => { for (const e of [-0.62, 0, 0.62]) flower(o, [0, e * 0.178, z0 + 0.05], 0.02, unit([-1, 0, -0.7]), leaves ? M.brass : M.dressed, undefined, 5); }); // ball-flowers under the edge
  own.mats.forEach((m, i) => { if (m === M.dressed) own.mats[i] = bowl; }); b.append(own);
  return { b, sites: [], solid: [inside(R * 0.95, z0, H), inside(0.27, 0, z0), inside(0.47, 0, 0.13)], wear: 0.6 };
}

/** The kind most churches have: eight sides with something carved in each, a stem with figures or panels round it, and steps to raise it all. */
const perp: Maker = (f, g, p) => {
  const b = new Builder(), sites: Site[] = [], R = f.half, H = FORM.perp.high, z0 = H - 0.36, w = R * Math.tan(Math.PI / 8), D = 0.028, mid = z0 + 0.185, q = 0.158, held = g.chance(0.5), S = 0.235, top = z0 - 0.1, people = g.chance(0.6), { broken } = p.history;
  const others = shuffled(g, ['lion', 'eagle', 'ox', 'vine', 'pelican', 'dragon', 'leaves'] as Shows[]), shows = range(8).map((k): Shows => (k % 2 ? (held ? 'shield' : 'rose') : held && k % 4 === 0 ? 'rose' : others[k / 2]));
  sided(b, 8, flat([[0.5, 0], [0.5, 0.045], [0.475, 0.075], [0.43, 0.085], [0.43, 0.12], [0.37, 0.16], [0.001, 0.16]])); sided(b, 8, flat([[S, 0.15], [S, top]]));
  sided(b, 8, rounded([[S, top], [S + 0.02, top + 0.012], [S + 0.06, top + 0.045], [S + 0.13, top + 0.078], [0.415, z0 - 0.012], [0.44, z0 - 0.004]], 3)); sided(b, 8, flat([[0.435, z0 - 0.006], [0.445, z0 + 0.008], [R, z0 + 0.02], [R, z0 + 0.034], [R - D, z0 + 0.046], [R - D, H - 0.052], [R, H - 0.04], [R + 0.008, H - 0.03], [R + 0.008, H - 0.008], [R, H]])); basin(b, 8, R, R - 0.11, H, 0.28);
  faces(b, 8, R - D, (o, k) => {
    // A square with four leaves drawn in it, and a small flower in each corner that is left.
    const line = foiled([0, mid], q * 1.1, 4, Math.PI / 4); follow(o, scaled(SLIM, 0.62), onWall(line, 0.012)); follow(o, scaled(SLIM, 0.4), onWall([[-w * 0.9, z0 + 0.05], [-w * 0.9, H - 0.055], [w * 0.9, H - 0.055], [w * 0.9, z0 + 0.05], [-w * 0.9, z0 + 0.05]], 0.012));
    for (const [y, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) flower(o, [0.006, y * q * 0.93, mid + z * q * 0.83], 0.021, [-1, 0, 0], M.dressed, undefined, 5); return [{ y: 0, z: mid, x: 0.018, scale: 0.53, shows: shows[k] }];
  }, sites);
  for (const k of range(8)) { const t = ((k + 0.5) / 8) * TAU, r = (R - 0.006) / Math.cos(Math.PI / 8); tube(b, [[Math.cos(t) * r, Math.sin(t) * r, z0 + 0.03], [Math.cos(t) * r, Math.sin(t) * r, H - 0.03]], () => 0.017, M.dressed, 8); }
  faces(b, 8, 0.36, (o) => { for (const e of [-0.5, 0.5]) flower(o, [-0.002, e * 0.155, top + 0.07], 0.036, unit([-1, 0, -1.1]), M.dressed, undefined, 6); });
  faces(b, 8, S, (o, k) => {
    const a = S * Math.tan(Math.PI / 8) * 0.78, head = top - a * 1.3; if (people) { follow(o, scaled(SLIM, 0.34), onWall([[-a, 0.17], ...trefoil(0, a, head), [a, 0.17]], 0.002)); const who = new Builder(), r = stream(p.salt, 'font', 'figure', k); who.wear = 0.75; saint(who, r, [0, 0, 0], head - 0.13, a * 0.9, broken > 0.3 || r.chance(0.5) ? 'headless' : 'waist', 0.6); o.place(who, 0, [-0.035, 0, 0.165]); }
    else for (const e of [-0.5, 0.5]) follow(o, scaled(SLIM, 0.26), onWall([[e * a - a * 0.42, 0.18], ...trefoil(e * a, a * 0.42, head + 0.02), [e * a + a * 0.42, 0.18], [e * a - a * 0.42, 0.18]], 0.002));
  });
  for (const k of range(8)) { const t = ((k + 0.5) / 8) * TAU, r = S / Math.cos(Math.PI / 8), o = new Builder(); frame(o, flat([[0.012, 0], [0.012, 0.13], [0, 0.155], [0, 0.25], [-0.008, 0.275], [-0.008, top - 0.16]]), [0, 0, 0], 0.05, 0.018, M.dressed); b.place(o, 2 + (k + 0.5) / 2, [Math.cos(t) * (r + 0.01), Math.sin(t) * (r + 0.01), 0.155]); }
  return { b, sites, solid: [inside(R * 0.95, z0, H), inside(S, 0, z0), inside(0.46, 0, 0.12)], wear: 0.65 };
};

/** Marble, from the years after the war: a bowl like a melon on a baluster, with fruit hung round it if there was money left. */
const classical: Maker = (f, g) => {
  const b = new Builder(), R = f.half, H = FORM.classical.high, z0 = H - 0.34, pale = g.chance(0.7), bowl = pale ? M.white : M.alabaster, stem = g.chance(0.6) ? M.marble : bowl, n = g.int(18, 26), hung = g.chance(0.5), fat = g.chance(0.5), t = new Builder();
  sided(b, 4, flat([[0.3, 0], [0.3, 0.1], [0.001, 0.1]]), 0, stem); b.turn(rounded(([[0.27, 0.095], [0.285, 0.125], [0.27, 0.155], [0.22, 0.165], [0.2, 0.19], [0.215, 0.215], [0.17, 0.24], ...(fat ? [[0.1, 0.29], [0.13, 0.38], [0.165, 0.45], [0.15, 0.52], [0.09, 0.6]] : [[0.12, 0.28], [0.1, 0.36], [0.085, 0.5], [0.09, 0.6]]), [0.12, 0.615], [0.125, 0.635], [0.09, 0.655], [0.11, z0 + 0.005]] as P2[]), 4), [0, 0, 0], stem, 48);
  // Swelling ribs, which shrink to nothing at the foot and under the rim.
  const shape: P2[] = [[0.1, 0], [0.19, 0.012], [0.29, 0.05], [0.365, 0.105], [0.395, 0.155], [0.385, 0.195], [0.375, 0.21]], at = (u: number): P2 => { const k = Math.min(shape.length - 2, Math.floor(u * (shape.length - 1))), s = u * (shape.length - 1) - k, q = [Math.max(0, k - 1), k, k + 1, Math.min(shape.length - 1, k + 2)].map((i) => shape[i]); return [0, 1].map((i) => 0.5 * (2 * q[1][i] + (q[2][i] - q[0][i]) * s + (2 * q[0][i] - 5 * q[1][i] + 4 * q[2][i] - q[3][i]) * s * s + (3 * q[1][i] - q[0][i] - 3 * q[2][i] + q[3][i]) * s ** 3)) as P2; };
  skin(t, M.dressed, 26, n * 8, (u, v) => { const [r, z] = at(u), a = v * TAU, s = Math.abs(Math.cos((a * n) / 2)) ** 0.6, k = r * (1 + 0.065 * (s - 0.5) * Math.sin(Math.PI * Math.min(1, u * 1.04)) ** 0.5); return [Math.cos(a) * k, Math.sin(a) * k, z0 + z]; }, (u) => [0, 0, z0 + 0.1 + 0.1 * u]);
  t.turn(rounded([[0.374, 0.205], [0.392, 0.215], [0.395, 0.23], [0.378, 0.24], [0.382, 0.262], [0.41, 0.285], [R - 0.005, 0.292], [R + 0.006, 0.305], [R + 0.004, 0.328], [R - 0.012, 0.34]], 4).map((run) => run.map((q) => ({ ...q, p: [q.p[0], q.p[1] + z0] as P2 }))), [0, 0, 0], M.dressed, 72); basin(t, 0, R - 0.012, R - 0.09, H, 0.24);
  if (hung) { const s = new Builder(), r = 0.395, long = TAU * r, m = g.pick([4, 5, 6]); for (const i of range(m)) swag(s, g, (i / m - 0.5) * long + 0.02, ((i + 1) / m - 0.5) * long - 0.02, z0 + 0.222, 0.06, 0.017, -0.006); bent(t, s, () => r); }
  clad(t, { m: bowl }, 0.35); b.append(t); return { b, sites: [], solid: [inside(R * 0.9, z0 + 0.1, H), inside(0.13, 0, z0 + 0.1), inside(0.3, 0, 0.2)], wear: 0.35 };
};

/** The Victorians' idea of the one before last, in as many kinds of stone as would fit. */
const gothic: Maker = (f, g) => gabled(f, g, { bowl: g.pick([M.alabaster, M.white, M.dressed]), shafts: M.marble, leaves: g.chance(0.5) });

/** Still water, to the very edge. */
function water(b: Builder, r: number, z: number) { b.grid(2, 49, M.water, (i, j) => { const a = (j / 48) * TAU; return { p: [Math.cos(a) * r * i, Math.sin(a) * r * i, z], n: [0, 0, 1], u: 0, v: 0, open: 1 }; }); }
/** A rock as it was found: split along flat planes, then left out in the weather. Its top is sliced off and polished, and has a round hollow filled to the brim. */
const boulder: Maker = (f, g) => {
  const b = new Builder(), H = FORM.boulder.high, s = g.range(5, 90), dark = g.chance(0.5), N = 150, K = 80, m = dark ? M.marble : M.dressed, r = f.half;
  // No plane comes nearer to the hollow than a hand's breadth.
  const split = range(17).map((k) => { const a = (k * 2.39996 + g.wobble(0.5)) % TAU, up = k < 6 ? g.range(0.02, 0.3) : k < 12 ? g.range(-0.5, 0.1) : g.range(0.25, 0.7), c = Math.cos(up); return { x: Math.cos(a) * c, y: Math.sin(a) * c, z: Math.sin(up), d: Math.max((r + 0.075) * c + (H - 0.42) * Math.sin(up), g.range(0.46, 0.58)) }; });
  const at = (u: number, v: number): V3 => {
    const a = v * TAU, z = H * u, x = Math.cos(a), y = Math.sin(a); let q = 0.66 - 0.1 * Math.max(0, 1 - z / 0.2) ** 2; for (const p of split) { const c = p.x * x + p.y * y; if (c > 0.05) q = Math.min(q, (p.d - p.z * (z - 0.42)) / c); }
    const n = (k: number, o: number) => noise(x * q * k + s, y * q * k + o, z * k) - 0.5, pits = Math.max(0, n(19, 40) - 0.16); return [0, 1].map((i) => [x, y][i] * (q + 0.05 * n(4, 9) + 0.022 * n(13, 20) + 0.009 * n(37, 30) - 0.05 * pits)).concat(z) as V3;
  };
  skin(b, m, K, N, at, (u) => [0, 0, H * u], (u) => 0.55 + 0.45 * Math.min(1, u * 5));
  b.grid(4, N + 1, M.marble, (i, j) => { const a = ((j % N) / N) * TAU, q = at(1, (j % N) / N), t = i / 3; return { p: [lerp(q[0], Math.cos(a) * r, t), lerp(q[1], Math.sin(a) * r, t), H], n: [0, 0, 1], u: 0, v: 0, open: 1, wear: 0.001 }; });
  water(b, r + 0.004, H - 0.003); return { b, sites: [], solid: [inside(0.4, 0, H)], wear: dark ? 0.8 : 0.3 };
};
/** Bronze leaves that open one behind another, and hold the water where they meet. */
const leaves: Maker = (f, g) => {
  const b = new Builder(), H = FORM.leaves.high, n = g.pick([7, 9, 11]), R = f.half, lean = g.range(0.25, 0.6) * (g.chance(0.5) ? 1 : -1), side = (z: number) => lerp(0.1, R, Math.max(0, (z - 0.12) / (H - 0.12)) ** 1.7) + 0.16 * Math.max(0, 1 - z / 0.16) ** 2;
  for (const k of range(n)) for (const s of [1, -1]) skin(b, M.brass, 30, 12, (u, v) => {
    const q = v * 2 - 1, tip = H + 0.1, z = u * tip, half = (TAU / n) * (0.3 + 0.62 * Math.sin(Math.PI * Math.min(1, 0.16 + u * 0.66))) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.72) / 0.28) ** 2.2)), a = (k / n) * TAU + lean * u * u + q * half, over = 0.012 + 0.024 * q * (1 - 0.3 * u) + 0.15 * Math.max(0, u - 0.86) ** 1.1, r = side(Math.min(H, z)) + over + 0.012 * Math.cos(q * Math.PI * 0.5) * (1 - u) + s * 0.0035; return [Math.cos(a) * r, Math.sin(a) * r, z];
  }, (u, v) => { const a = (k / n) * TAU + lean * u * u + (v * 2 - 1) * 0.3, r = side(Math.min(H, u * (H + 0.1))) + 0.02 - s * 0.35; return [Math.cos(a) * r, Math.sin(a) * r, u * (H + 0.1)]; }, () => 0.9, BRONZE);
  b.turn(rounded([[0.08, 0], ...range(9).map((i): P2 => { const z = lerp(0.14, H - 0.01, i / 8); return [side(z) - 0.008, z]; })], 2), [0, 0, 0], M.brass, 48); b.verts.forEach((v, i) => { if (b.mats[i] === M.brass) v.layer = BRONZE; }); water(b, R + 0.012, H - 0.004);
  return { b, sites: [], solid: [inside(0.16, 0, 0.5), inside(R * 0.75, 0.55, H)], wear: 0.2 };
};
/** Slabs of pale stone laid one on another, each turned a little from the one beneath, with a pool cut through the topmost. */
const stack: Maker = (f, g) => {
  const b = new Builder(), H = FORM.stack.high, n = g.int(17, 23), h = H / n, sides = g.pick([3, 4, 5] as const), turn = (g.range(0.55, 1.1) * (g.chance(0.5) ? 1 : -1)) / n, waist = g.range(0.28, 0.4), pale = g.pick([M.dressed, M.white, M.alabaster]), from = g.range(0, 1);
  const shape = (x: number, y: number) => { let d = -9; for (const k of range(sides)) { const a = (k / sides) * TAU; d = Math.max(d, x * Math.cos(a) + y * Math.sin(a)); } return Math.max(d * (sides === 3 ? 1.35 : 1.08), Math.hypot(x, y) * 0.94) - 0.5; };
  for (const k of range(n)) { const t = (k + 0.5) / n, size = 1 - waist * Math.sin(Math.PI * t ** 0.8) ** 1.3 - (k === n - 1 ? 0 : 0.02 * ((k * 7) % 3)), o = new Builder(), last = k === n - 1; o.loft(shape, flat([[-0.006, 0.0015], [0, 0.005], [0, h - 0.005], [-0.006, h - 0.001]]), [0, 0, 0], pale, 90);
    for (const up of last ? [] : [1]) o.grid(2, 61, pale, (i, j) => { const a = (j / 60) * TAU; let lo = 0.1, hi = 1; for (let e = 0; e < 18; e++) { const m = (lo + hi) / 2; if (shape(Math.cos(a) * m, Math.sin(a) * m) < -0.005) lo = m; else hi = m; } return { p: [Math.cos(a) * (i ? lo : 0.05), Math.sin(a) * (i ? lo : 0.05), h - 0.001], n: [0, 0, up], u: 0, v: 0, open: i ? 0.8 : 0.3 }; });
    if (last) o.grid(2, 91, pale, (i, j) => { const a = (j / 90) * TAU; let lo = 0.1, hi = 1; for (let e = 0; e < 18; e++) { const m = (lo + hi) / 2; if (shape(Math.cos(a) * m, Math.sin(a) * m) < -0.006) lo = m; else hi = m; } const q = i ? f.half : lo; return { p: [Math.cos(a) * q, Math.sin(a) * q, h - 0.001], n: [0, 0, 1], u: 0, v: 0, open: 1 }; });
    // The joints are left open, and dark.
    o.verts.forEach((v) => { if (Math.abs(v.n[2]) < 0.5 && (v.p[2] < 0.004 || v.p[2] > h - 0.003)) v.open = 0.4; }); b.place(o, from + k * turn * 4, [0, 0, k * h], size); }
  water(b, f.half + 0.004, H - 0.003); return { b, sites: [], solid: [inside(0.36, 0, H)], wear: 0.15 };
};
const MAKERS: Record<Exclude<FontKind, 'table'>, Maker> = { tournai, tub, lead, early, decorated, perp, classical, gothic, boulder, leaves, stack };

// ---- lids, with z = 0 where they rest on the bowl

/** Oak boards, bound with iron, and a ring to lift them by. Fonts were to be kept locked, against witches. */
function boards(f: Font, g: Rng): Builder {
  const b = new Builder(), own = new Builder(), { sides: n, half: R } = f, r = R - 0.015, peak = g.chance(0.5) ? g.range(0.08, 0.16) : 0.0; sided(own, n, flat([[r - 0.02, 0.001], [r, 0.008], [r, 0.032], [r - 0.012, 0.045], [r - 0.03, 0.05], [0.001, 0.05 + peak]]));
  clad(own, { m: M.oak, layer: 1 }, 0.5); b.append(own); const up = (q: number) => 0.056 + peak * (1 - q / r), straps = n === 4 || !n ? 2 : g.pick([2, 4]);
  for (const k of range(straps)) { const a = (k / straps) * Math.PI, c = Math.cos(a), s = Math.sin(a), N = 10; for (const e of [-1, 1]) b.grid(N + 1, 4, M.iron, (i, j) => { const q = (i / N) * (r - 0.01), w = [-1, -1, 1, 1][j] * 0.017 * (1 + 0.5 * Math.exp(-(((i / N - 0.86) / 0.07) ** 2))), h = up(q) + (j === 1 || j === 2 ? 0.006 : -0.004); return { p: [c * q * e - s * w, s * q * e + c * w, h], n: unit([j === 1 || j === 2 ? 0 : -s * Math.sign(w), j === 1 || j === 2 ? 0 : c * Math.sign(w), 1]), u: 0, v: 0, open: 1 }; }); }
  spun(b, [0, 0, up(0) - 0.004], [[0.05, 0], [0.045, 0.01], [0.02, 0.018], [0.014, 0.03], [0.001, 0.036]], M.iron); tube(b, ringOf(0, 0, 0.05, 20).map(([y, z]): V3 => [0.012 * (z / 0.05), y, up(0) + 0.07 + z]), () => 0.0065, M.iron, 7); return b;
}
/** Oak pierced and piled up like the top of a tower: one storey or two of open arches, then a spire with leaves up its edges. */
function steeple(f: Font, g: Rng): Builder {
  const all = new Builder(), b = new Builder(), R = f.half - 0.01, n = 8, tan = Math.tan(Math.PI / n), storeys = g.pick([1, 2, 2]), gold = f.raised > 1800 && g.chance(0.5), leaf = gold ? M.brass : M.dressed, tall = g.range(1.3, 1.9), post = (r: number, k: number): P2 => { const t = ((k + 0.5) / n) * TAU; return [(Math.cos(t) * r) / Math.cos(Math.PI / n), (Math.sin(t) * r) / Math.cos(Math.PI / n)]; };
  sided(b, n, flat([[0.001, 0], [R - 0.02, 0.001], [R, 0.012], [R, 0.05], [R - 0.014, 0.066], [R - 0.014, 0.1], [R - 0.005, 0.11], [R - 0.005, 0.125], [R - 0.05, 0.14], [0.001, 0.145]])); if (f.sides !== 8) sided(b, f.sides, flat([[0.001, -0.002], [f.half - 0.02, -0.001], [f.half - 0.012, 0.004], [f.half - 0.012, 0.03], [f.half - 0.03, 0.04], [0.001, 0.042]])); faces(b, n, R - 0.014, (o) => { for (const e of [-0.6, 0, 0.6]) flower(o, [0.002, e * R * tan, 0.083], 0.017, [-1, 0, 0], leaf, undefined, 5); });
  let z = 0.14, r = R - 0.06;
  for (const s of range(storeys)) {
    const a = r * tan, A = a * 0.86, leg = s ? g.range(0.16, 0.24) : g.range(0.28, 0.42), rise = A * 1.6, H = leg + rise + 0.06, back = r - 0.05;
    sided(b, n, flat([[back, z], [back, z + H]]), 0, M.dressed); faces(b, n, r, (o) => {
      const line = ogee(A, rise, 8), wide: P2[] = [[-a, 0], ...line, [a, 0]]; o.grid(wide.length, 2, M.dressed, (i, j) => ({ p: [0, wide[i][0], j ? z + H : z + leg + wide[i][1]], n: [-1, 0, 0], u: 0, v: 0, open: 0.95 })); o.grid(wide.length, 2, M.dressed, (i, j) => ({ p: [j ? 0.05 : 0, wide[i][0], z + leg + wide[i][1]], n: unit([0, -Math.sign(wide[i][0]) * 0.5, -0.8]), u: 0, v: 0, open: 0.6 }));
      follow(o, scaled(SLIM, 0.36), line.map(([y, q]): V3 => [0, y, z + leg + q])); follow(o, scaled(SLIM, 0.24), cusped(line, A * 0.42).map(([y, q]): V3 => [0.006, y, z + leg + q])); roll(o, [[0, z], [0, z + leg + rise * 0.45]], 0.006, -0.006); for (const e of [-1, 1]) follow(o, scaled(SLIM, 0.2), onWall(trefoil(e * A * 0.5, A * 0.46, z + leg - 0.02), -0.008));
      const gable = ogee(a * 0.98, rise * 1.55, 7).map(([y, q]): P2 => [y, z + leg + 0.03 + q]); follow(o, scaled(SLIM, 0.34), onWall(gable, 0.018)); dress(o, onWall(gable, 0.024), 0.034, 4, 0.045, leaf); o.run(flat([[0, -0.016], [0.014, -0.008], [0.014, 0.008], [0, 0.014]]), [0, -a * 1.01, z + H], [0, a * 1.01, z + H], [-1, 0, 0], [0, 0, 1]);
    });
    for (const k of range(n)) { const [x, y] = post(r + 0.004, k), q = new Builder(); pinnacle(q, [0, 0, 0], s ? 0.013 : 0.017, H + 0.04, s ? 0.14 : 0.2, M.dressed, 3); b.place(q, 0.5 + k / 2, [x, y, z - 0.005]); }
    sided(b, n, flat([[r, z + H], [0.001, z + H + 0.002]])); z += H; const next = r * g.range(0.58, 0.7); if (s < storeys - 1) for (const k of range(n)) { const [x0, y0] = post(r, k), [x1, y1] = post(next, k); tube(b, range(8).map((j): V3 => [lerp(x0, x1, j / 7), lerp(y0, y1, j / 7), z + 0.02 + 0.2 * Math.sin((j / 7) * (Math.PI / 2))]), () => 0.008, M.dressed, 6); } if (s < storeys - 1) r = next;
  }
  const foot = r * 0.82; sided(b, n, flat([[foot, z], [foot, z + 0.05], [foot * 0.9, z + 0.07], [0.014, z + tall]])); for (const k of range(n)) { const c = (t: number): P2 => post(lerp(foot * 0.9, 0.014, t), k); tube(b, [[...c(0), z + 0.07], [...c(1), z + tall]], (t) => lerp(0.011, 0.005, t), M.dressed, 6); for (const i of range(9)) { const t = (i + 0.6) / 9.6, [x, y] = c(t); crocket(b, [x, y, lerp(z + 0.07, z + tall, t)], unit([x, y, 0]), [0, 0, 1], lerp(0.05, 0.026, t), M.dressed, 7); } }
  finial(b, [0, 0, z + tall - 0.01], 0.07, leaf); clad(b, { m: M.oak, layer: f.raised > 1800 ? DARK : g.pick([OAK, OAK, DARK]) }, f.raised > 1800 ? 0.2 : 0.55); all.append(b); return all;
}
/** A joiner's dome of eight swelling sides, with gilded ribs, and a flaming urn or a pineapple on top. */
function cupola(f: Font, g: Rng): Builder {
  const b = new Builder(), R = f.half + 0.01, n = 8, own = new Builder(), bell = g.chance(0.55), gold = M.brass, H = bell ? g.range(0.62, 0.8) : g.range(0.45, 0.6), blue = g.chance(0.3), from = 0.2, prof = (t: number): P2 => (bell ? [(R - 0.07) * (1 - t) ** 0.75 * (1 - 0.42 * Math.sin(Math.PI * t) ** 1.2 * (t > 0.3 ? 1 : 0.9)) + 0.03, from + H * t] : [(R - 0.07) * Math.cos((t * Math.PI) / 2) ** 0.8 + 0.03, from + H * Math.sin((t * Math.PI) / 2)]), pts = range(19).map((i) => prof(i / 18));
  if (f.sides) sided(own, f.sides, flat([[0.001, -0.002], [f.half - 0.02, -0.001], [f.half - 0.012, 0.004], [f.half - 0.012, 0.018], [f.half - 0.03, 0.026], [0.001, 0.028]])); own.turn(flat([[0.001, 0.001], [R - 0.025, 0.002]]), [0, 0, 0], M.dressed, 64); own.turn(rounded([[R - 0.03, 0.002], [R - 0.005, 0.01], [R - 0.005, 0.03], [R - 0.03, 0.045], [R - 0.035, 0.12], [R - 0.02, 0.14], [R + 0.01, 0.155], [R + 0.01, 0.175], [R - 0.02, 0.19], [R - 0.05, 0.205]], 3), [0, 0, 0], M.dressed, 64);
  const s = new Builder(), long = TAU * (R - 0.035); for (const i of range(n)) swag(s, g, (i / n - 0.5) * long + 0.016, ((i + 1) / n - 0.5) * long - 0.016, 0.118, 0.03, 0.0115, 0.0, gold); bent(b, s, () => R - 0.035);
  sided(own, n, rounded(pts, 1), 0, blue ? M.starred : M.dressed); if (blue) own.verts.forEach((v, i) => { if (own.mats[i] === M.starred) { v.u = 1 + Math.atan2(v.p[1], v.p[0]) * 0.3; v.v = v.p[2]; } });
  for (const k of range(n)) { const a = ((k + 0.5) / n) * TAU, q = 1 / Math.cos(Math.PI / n); tube(b, pts.map(([r, z]): V3 => [Math.cos(a) * r * q, Math.sin(a) * r * q, z]), (t) => lerp(0.0135, 0.007, t), gold, 7); }
  const [, top] = pts[18]; spun(b, [0, 0, top - 0.02], g.pick([[[0.06, 0], [0.07, 0.02], [0.035, 0.05], [0.03, 0.07], [0.08, 0.13], [0.09, 0.19], [0.06, 0.24], [0.07, 0.26], [0.05, 0.3], [0.03, 0.36], [0.001, 0.42]], [[0.06, 0], [0.065, 0.02], [0.03, 0.05], [0.055, 0.08], [0.078, 0.14], [0.07, 0.21], [0.04, 0.27], [0.03, 0.29], [0.045, 0.34], [0.001, 0.4]]] as P2[][]), gold, 24);
  clad(own, { m: M.oak, layer: DARK }, 0.25); b.append(own); b.verts.forEach((v, i) => { if (b.mats[i] === M.brass) v.layer = 5; }); return b;
}

/** All of it, standing with its middle at the origin. */
export function buildFont(p: Plan): Bay {
  const f = fontOf(p); if (!f) return { stone: new Builder(), blockers: new Builder(), sites: [] };
  const all = new Builder(), own = (name: string) => stream(p.salt, 'font', 'made', name), put = (b: Builder, wear: number, z = 0) => { for (const v of b.verts) v.wear ??= wear; all.place(b, 0, [0, 0, z]); }, age = (year: number) => Math.min(0.75, Math.max(0.05, (2030 - year) / 900));
  if (f.steps.n) put(steps(f, own('steps')), Math.max(0.2, age(f.year)));
  const { b, sites, solid, wear } = MAKERS[f.kind as Exclude<FontKind, 'table'>](f, own('bowl'), p); put(b, f.kind === 'gothic' ? 0.2 : wear, f.foot);
  const over = f.rim + f.lifted; let top = over; const lids = { none: undefined, lid: boards, spire: steeple, dome: cupola }[f.lid];
  if (lids) { const b = lids(f, own('lid')); put(b, 0.3, over); top = topOf(all); }
  if (f.chain) { const z = top - 0.02; for (const k of range(5)) tube(all, ringOf(0, 0, 0.026, 12).map(([y, q]): V3 => (k % 2 ? [y * 0.6, 0, z + 0.026 + k * 0.038 + q] : [0, y * 0.6, z + 0.026 + k * 0.038 + q])), () => 0.005, M.iron, 6); tube(all, [[0, 0, z + 0.19], [0, 0, lerp(z, f.chain, 0.5)], [0, 0, f.chain]], () => 0.0085, M.iron, 7); }
  const up = ([a, c]: [V3, V3]): [V3, V3] => [[a[0], a[1], a[2] + f.foot], [c[0], c[1], c[2] + f.foot]], far = f.reach * (f.steps.sides === 8 ? 1.09 : 1.42) + 0.1;
  dimmed(all, [...solid.map(up), ...range(f.steps.n).map((k) => (f.steps.sides === 4 ? around : inside)(f.steps.inner + (f.steps.n - 1 - k) * TREAD - 0.03, k * RISE, (k + 1) * RISE - 0.03)), ...(f.lid === 'none' ? [] : [inside(f.half, over + 0.05, over + 0.5)])], f.rim + f.lifted + 0.8, [-far, -far, 0], [2 * far, 2 * far]);
  return { stone: all, blockers: new Builder(), sites: sites.map((s) => ({ ...s, at: [s.at[0], s.at[1], s.at[2] + f.foot] })) };
}
export const topOf = (b: Builder) => b.verts.reduce((m, v) => Math.max(m, v.p[2]), 0);
