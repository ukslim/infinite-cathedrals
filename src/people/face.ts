/**
 * Faces and hands for whoever needs one: stone figures now, glass and paint later. They are blended from one head and thirty ways to change it (`shapes.ts`),
 * never modelled here. In metres: x to the sitter's left, y up, z out of the face, and the middle between the eyes at the origin.
 */
import type { V3 } from '../capital';
import type { Rng } from '../rng';
import { DATA, INDEX } from './shapes';

export type Shape = keyof typeof INDEX.shapes;
export type Blend = Partial<Record<Shape, number>>;
/** Points, three numbers each, and faces of four corners each. */
export interface Skin { p: Float64Array; faces: Uint16Array }

let store: { head: Skin; hand: Skin; shapes: Record<string, Int8Array> } | undefined;
const SCALE = 0.1 / 4096;
function unpacked() {
  if (store) return store;
  const text = atob(DATA), all = new Uint8Array(text.length); for (let i = 0; i < text.length; i++) all[i] = text.charCodeAt(i);
  let at = 0; const take = (n: number) => all.slice(at, (at += n)).buffer, shapes: Record<string, Int8Array> = {};
  const skin = ({ verts, faces }: { verts: number; faces: number }, then = () => {}): Skin => { const f = new Uint16Array(take(faces * 8)), p = Float64Array.from(new Int16Array(take(verts * 6)), (v) => v * SCALE); then(); return { p, faces: f }; };
  const head = skin(INDEX.head, () => { for (const k of Object.keys(INDEX.shapes)) shapes[k] = new Int8Array(take(INDEX.head.verts * 3)); at += at % 2; });
  return (store = { head, hand: skin(INDEX.hand), shapes });
}
export function headOf(blend: Blend): Skin {
  const { head, shapes } = unpacked(), p = head.p.slice();
  for (const [k, w] of Object.entries(blend)) { const d = shapes[k], s = INDEX.shapes[k as Shape] * 0.1 * w!; for (let i = 0; i < p.length; i++) p[i] += d[i] * s; }
  return { p, faces: head.faces };
}
/** Where the strokes go when somebody draws this face: lids, pupils, brows, nose and mouth. `s` must come from `headOf`; each point is found on the plain head, and goes where that went. */
const STROKES: { at: [number, number][]; wide: number; twice: boolean }[] = [
  { at: [[0.0165, -0.001], [0.022, 0.0045], [0.03, 0.0075], [0.038, 0.006], [0.0455, 0.0005]], wide: 0.0032, twice: true }, { at: [[0.021, -0.004], [0.03, -0.007], [0.04, -0.0045]], wide: 0.0014, twice: true }, { at: [[0.0305, 0.0035], [0.0305, -0.0025]], wide: 0.0072, twice: true },
  { at: [[0.012, 0.0175], [0.022, 0.0225], [0.036, 0.0225], [0.05, 0.0145]], wide: 0.0034, twice: true }, { at: [[0.0095, 0.012], [0.0085, -0.006], [0.0105, -0.026]], wide: 0.0014, twice: false }, { at: [[0.017, -0.034], [0.012, -0.0385], [0.005, -0.0395], [0, -0.0415]], wide: 0.0026, twice: true },
  { at: [[-0.0235, -0.064], [-0.012, -0.0615], [0, -0.0635], [0.012, -0.0615], [0.0235, -0.064]], wide: 0.0028, twice: false }, { at: [[-0.011, -0.0735], [0, -0.0755], [0.011, -0.0735]], wide: 0.0018, twice: false },
];
export function strokesOf(s: Skin, /** Whether the eyes are. */ closed = false): { pts: V3[]; wide: number }[] {
  const { p } = unpacked().head, near = (x: number, y: number): V3 => { let best = 0, least = Infinity; for (let i = 0; i < p.length; i += 3) { if (p[i + 2] < -0.03) continue; const d = (p[i] - x) ** 2 + (p[i + 1] - y) ** 2; if (d < least) { least = d; best = i; } } return [s.p[best] + x - p[best], s.p[best + 1] + y - p[best + 1], s.p[best + 2] + 0.002]; };
  return STROKES.filter((_, i) => !closed || (i !== 0 && i !== 2)).flatMap(({ at, wide, twice }, i) => (twice ? [1, -1] : [1]).map((e) => ({ wide: closed && !i ? 0.0034 : wide, pts: at.map(([x, y]) => near(x * e, y)) })));
}
/** How a hand is held. Angles are in radians. */
export interface Pose { /** How far each finger is bent, from the thumb: at its knuckle, and at each of the two joints beyond. */ bend: [number, number][]; /** Turns each finger towards the thumb, in the plane of the palm. */ lean: number[] }
/** Flat and closed, as in prayer; or with two fingers raised and two folded, as in blessing. */
export const PRAYING: Pose = { bend: [[-0.6, -0.12], [-0.05, -0.12], [-0.08, -0.13], [-0.09, -0.13], [-0.05, -0.12]], lean: [-0.34, -0.15, -0.02, 0.17, 0.31] }, BLESSING: Pose = { bend: [[0.25, 0.1], [-0.12, -0.1], [-0.15, -0.1], [1.15, 1.1], [1.2, 1.1]], lean: [-0.2, 0.0, 0.05, 0.1, 0.16] }, HOLDING: Pose = { bend: [[1.0, 0.75], [1.05, 1.0], [1.1, 1.0], [1.15, 1.0], [1.2, 1.0]], lean: [-0.75, 0, 0, 0.05, 0.1] };
/** The sitter's left hand: x along the fingers from the wrist, y towards the thumb, z out of the palm. */
export function handOf({ bend, lean }: Pose): Skin {
  const { p: was, faces } = unpacked().hand, p = was.slice(), joints = INDEX.hand.joints as unknown as V3[][], clamp = (t: number) => Math.min(1, Math.max(0, t)), soft = (t: number) => { const c = clamp(t); return c * c * (3 - 2 * c); };
  const near = (q: V3, a: V3, b: V3) => { const d = [0, 1, 2].map((c) => b[c] - a[c]), t = clamp(d.reduce((s, v, c) => s + v * (q[c] - a[c]), 0) / d.reduce((s, v) => s + v * v, 0)); return Math.hypot(...d.map((v, c) => a[c] + v * t - q[c])); };
  for (let i = 0; i < p.length; i += 3) {
    let q: V3 = [p[i], p[i + 1], p[i + 2]], least = Infinity, f = 0; joints.forEach((j, k) => { const d = Math.min(near(q, j[0], j[1]), near(q, j[1], j[2]), near(q, j[2], j[3])); if (d < least) { least = d; f = k; } });
    const j = joints[f].map((v) => [...v] as V3), long = (k: number): V3 => { const d = [0, 1, 2].map((c) => j[k + 1][c] - j[k][c]), l = Math.hypot(...d); return d.map((v) => v / l) as V3; };
    // Joint by joint, each bends whatever lies beyond it, and softly where it lies close.
    for (let k = 0; k < 3; k++) {
      const d = long(k), s = d.reduce((t, v, c) => t + v * (q[c] - j[k][c]), 0), w = soft((s + 0.009) / 0.018); if (w <= 0) break;
      const turn = (v: V3, o: V3, a: number, b: number): V3 => { let [x, y, z] = [v[0] - o[0], v[1] - o[1], v[2] - o[2]]; const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); [x, y] = [x * cb - y * sb, x * sb + y * cb]; [x, z] = [x * ca - z * sa, x * sa + z * ca]; return [o[0] + x, o[1] + y, o[2] + z]; };
      const a = bend[f][k ? 1 : 0], b = k ? 0 : lean[f], o = [...j[k]] as V3; q = turn(q, o, a * w, b * w); for (let m = k + 1; m < 4; m++) j[m] = turn(j[m], o, a, b);
    }
    p[i] = q[0]; p[i + 1] = q[1]; p[i + 2] = q[2];
  }
  return { p, faces };
}

const around = new WeakMap<Uint16Array, number[][]>();
/** Which points are joined to each. */
function neighbours({ p, faces }: Skin): number[][] {
  let n = around.get(faces); if (n) return n; const s = Array.from({ length: p.length / 3 }, () => new Set<number>());
  for (let f = 0; f < faces.length; f += 4) for (let k = 0; k < 4; k++) { const a = faces[f + k], b = faces[f + ((k + 1) % 4)]; if (a !== b) { s[a].add(b); s[b].add(a); } }
  around.set(faces, (n = s.map((q) => [...q]))); return n;
}
/** Wears it down, as hands and weather do: what sticks out goes first, and small things before large. `how` says how much each point has to bear, 0 to 1. */
export function weather(s: Skin, rounds: number, how: (x: number, y: number, z: number) => number = () => 1) {
  const near = neighbours(s), { p } = s, next = new Float64Array(p.length), k = near.map((_, i) => Math.min(1, how(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])) * 0.5);
  for (let r = 0; r < rounds; r++) {
    for (let i = 0; i < near.length; i++) for (let c = 0; c < 3; c++) { let m = 0; for (const j of near[i]) m += p[j * 3 + c]; next[i * 3 + c] = p[i * 3 + c] + (m / near[i].length - p[i * 3 + c]) * k[i]; }
    p.set(next);
  }
}
/** Which way each point faces. */
export function normalsOf({ p, faces }: Skin): Float64Array {
  const n = new Float64Array(p.length);
  for (let f = 0; f < faces.length; f += 4) {
    const [a, b, c, d] = [0, 1, 2, 3].map((k) => faces[f + k] * 3), ux = p[c] - p[a], uy = p[c + 1] - p[a + 1], uz = p[c + 2] - p[a + 2], vx = p[d] - p[b], vy = p[d + 1] - p[b + 1], vz = p[d + 2] - p[b + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const q of [a, b, c, d]) { n[q] += x; n[q + 1] += y; n[q + 2] += z; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return n;
}
/** Each face cut in four, and rounded. */
export function finer(s: Skin): Skin {
  const { p, faces } = s, near = neighbours(s), n = p.length / 3, out: number[] = Array.from(p), quads: number[] = [], edges = new Map<number, number>(), sums = new Map<number, number[]>(), mid = (...ids: number[]): V3 => [0, 1, 2].map((c) => ids.reduce((t, i) => t + p[i * 3 + c], 0) / ids.length) as V3, add = (v: V3) => (out.push(...v), out.length / 3 - 1);
  const centres: number[] = []; for (let f = 0; f < faces.length; f += 4) { const q = [0, 1, 2, 3].map((k) => faces[f + k]), c = mid(...q); centres.push(add(c)); q.forEach((a, k) => { const b = q[(k + 1) % 4], key = Math.min(a, b) * n + Math.max(a, b), t = sums.get(key) ?? [0, 0, 0, 0]; for (let i = 0; i < 3; i++) t[i] += c[i]; t[3]++; sums.set(key, t); }); }
  const edge = (a: number, b: number) => { const key = Math.min(a, b) * n + Math.max(a, b); let e = edges.get(key); if (e === undefined) { const m = mid(a, b), t = sums.get(key)!; edges.set(key, (e = add(t[3] < 2 ? m : (m.map((v, c) => (v + t[c] / t[3]) / 2) as V3)))); } return e; };
  for (let f = 0; f < faces.length; f += 4) { const q = [0, 1, 2, 3].map((k) => faces[f + k]); q.forEach((a, k) => quads.push(a, edge(a, q[(k + 1) % 4]), centres[f / 4], edge(q[(k + 3) % 4], a))); }
  for (let i = 0; i < n; i++) { const k = near[i].length; for (let c = 0; c < 3; c++) { let m = 0; for (const j of near[i]) m += p[j * 3 + c]; out[i * 3 + c] = p[i * 3 + c] * 0.75 + (m / k) * 0.25; } }
  return { p: Float64Array.from(out), faces: Uint16Array.from(quads) };
}

/** Who it is a likeness of, or was meant to be. */
export type Kind = 'man' | 'old man' | 'woman' | 'old woman';
/** Somebody in particular. The same random numbers give the same person. */
export function somebody(g: Rng, kind: Kind): Blend {
  const b: Blend = {}, age = kind.startsWith('old') ? g.range(0.55, 1) : g.range(0, 0.35), she = kind.endsWith('woman'), some = (k: Shape, most: number, least = 0) => { const v = g.range(least, most); b[k] = (b[k] ?? 0) + v; };
  if (she) { b.woman = 1 - age; b.crone = age; } else b.aged = age;
  some('thin', 0.5); some(g.pick(['oval', 'square', 'narrow', 'long'] as const), 0.8, 0.1); some(g.pick(['hump', 'beak', 'broad', 'nosy', 'snub'] as const), she ? 0.45 : 0.8, 0.1); some(g.pick(['chin', 'jaw', 'deep'] as const), she ? 0.4 : 0.8); some(g.pick(['bones', 'hollow'] as const), 0.8); some('lips', 0.5, -0.4); some('wide', 0.4, -0.5); some('eyes', 0.5, 0); some('close', 0.4, -0.4); if (age > 0.5) some('bags', 0.8);
  return b;
}
