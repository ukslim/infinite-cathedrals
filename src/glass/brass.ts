/**
 * Brasses: somebody cut out of a sheet of brass and engraved, let into a dark slab in the floor, with a canopy over them, shields at the corners and an inscription at their feet.
 * The people are drawn from the effigies (`nave/effigy.ts`), and the rest is set out here. Many were prised up and sold, and have left their shapes behind.
 */
import type { V3 } from '../capital';
import { M } from '../geometry/mesh';
import { carveWhole, type Estate } from '../nave/effigy';
import type { Arms } from '../nave/families';
import { Carver } from '../people/carver';
import { stream } from '../rng';
import { distance, noiseOf } from '../stations/raster';
import { drawnFrom, GLASS, TALL } from './cartoon';
import { REACH } from './fresco';

/** The slab, in metres. */
export const SLAB = { wide: 1.08, high: 2.36 };
/** Where the plate with the inscription goes: it is a thing of its own, so that its letters are sharp. */
export const PLATE = { x: 0.15, z: 0.13, wide: 0.78, high: 0.2 };
export interface Brass { kind: 'brass'; who: Estate; arms: Arms; /** What has been stolen: nothing, the shields and some of the canopy, or all of it. */ stolen: 0 | 1 | 2; seed: number; /** Which half, the lower or the upper. */ part: 0 | 1 }

/** People are drawn smaller than they were carved, `SHRUNK`, so that helmet and mitre fit. */
const LOW = -0.06, SHRUNK = { lady: 0.96, knight: 0.94, bishop: 0.86 }, SIZE = 0.83, FOOT = 0.42, MID = SLAB.wide / 2;
interface Figure { /** Distance from the outline, from the nearest line, and from the coat that a knight wears his arms on, in metres; below nothing inside. */ rim: Float32Array; line: Float32Array; coat: Float32Array }
/** Wears a drawing down to lines a point wide, as Zhang and Suen do it, so that an engraver can follow them. */
function thinned(a: Uint8Array, w: number, h: number): Uint8Array {
  const out = a.slice(), ring = [-w, 1 - w, 1, 1 + w, w, w - 1, -1, -1 - w]; let live: number[] = []; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (out[y * w + x]) live.push(y * w + x);
  for (let more = true, n = 0; more && n < 40; n++) { more = false; for (const odd of [0, 1]) { const go: number[] = []; for (const o of live) { const q = ring.map((d) => out[o + d]), sum = q.reduce((t, v) => t + v, 0); if (sum < 2 || sum > 6) continue; let turns = 0; for (let i = 0; i < 8; i++) if (!q[i] && q[(i + 1) % 8]) turns++; if (turns === 1 && !(odd ? q[0] * q[2] * q[6] || q[0] * q[4] * q[6] : q[0] * q[2] * q[4] || q[2] * q[4] * q[6])) go.push(o); } for (const o of go) out[o] = 0; if (go.length) { more = true; live = live.filter((o) => out[o]); } } }
  return out;
}
const kept = new Map<string, Figure>();
function figure(salt: string, b: Brass): Figure {
  const key = `${salt}/${b.who}/${b.seed}`, had = kept.get(key); if (had) return had;
  const c = new Carver(M.dressed, stream(salt, 'brass', b.who, b.seed), 0, 0.85), k = SHRUNK[b.who]; carveWhole(c, b.who); for (const v of c.b.verts) v.p = v.p.map((x) => x * k) as V3; for (const s of c.strokes) { s.pts = s.pts.map((q) => q.map((x) => x * k) as V3); s.wide = Math.max(0.0021, s.wide * 0.8); }
  const { w, h, data } = drawnFrom(c, 0, LOW), n = w * h, per = TALL.metre * SIZE, on = new Uint8Array(n), ink = new Uint8Array(n), mail = (o: number) => b.who === 'knight' && data[o * 4] === GLASS.green; for (let o = 0; o < n; o++) { on[o] = data[o * 4] ? 1 : 0; ink[o] = data[o * 4 + 2] > 150 && !mail(o) ? 1 : 0; }
  // Crumbs of a line are left out below the face. On joined hands they once made a small sad face of their own.
  const seen = new Uint8Array(n); for (let o = w * Math.round(h - (1.42 * k - LOW) / TALL.metre); o < n - w; o++) { if (!ink[o] || seen[o]) continue; const all = [o]; seen[o] = 1; for (let i = 0; i < all.length; i++) for (const d of [1, -1, w, -w, w + 1, w - 1, 1 - w, -w - 1]) { const q = all[i] + d; if (q < n && ink[q] && !seen[q]) { seen[q] = 1; all.push(q); } } if (all.length < 24) for (const q of all) ink[q] = 0; }
  const no = (a: Uint8Array) => a.map((v) => 1 - v), signed = (a: Uint8Array) => { const d = distance(no(a), w, h), e = distance(a, w, h), out = new Float32Array(n); for (let o = 0; o < n; o++) out[o] = (a[o] ? 0.5 - e[o] : d[o] - 0.5) * per; return out; };
  // Folds are cut as strokes that swell where the shade is deepest. Then there is a line between one part and the next, and mail.
  const line = new Float32Array(n).fill(1), fine = thinned(ink, w, h);
  const depth = distance(ink, w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * w + x; if (!fine[o]) continue; const wide = 0.0006 + Math.min(0.0017, depth[o] * per * 0.28); for (let q = Math.max(0, y - 6); q <= Math.min(h - 1, y + 6); q++) for (let p = Math.max(0, x - 6); p <= Math.min(w - 1, x + 6); p++) line[q * w + p] = Math.min(line[q * w + p], Math.hypot(p - x, q - y) * per - wide); }
  for (let o = 0; o < n; o++) { line[o] = Math.min(line[o], (data[o * 4 + 3] / 8 - 0.9) * per); if (mail(o)) line[o] = Math.min(line[o], ringed((o % w) * per, Math.floor(o / w) * per)); }
  const coat = signed(on.map((_, o) => (b.who === 'knight' && data[o * 4] === GLASS.robe ? 1 : 0)));
  const made = { rim: signed(on), line, coat }; kept.set(key, made); if (kept.size > 2) kept.delete(kept.keys().next().value!); return made;
}
/** Mail, as an engraver cuts it: rows of small crescents. */
function ringed(x: number, y: number): number { const p = 0.0098, r = Math.floor(y / p), f = y - (r + 0.85) * p, q = x / p + (r & 1) * 0.5, g = (q - Math.floor(q) - 0.5) * p; return Math.abs(Math.hypot(g, f) - p * 0.42) + Math.max(0, f) - 0.0007; }
/** What they stand on: a low mound, with tufts of grass and a few flowers cut into it. */
function mound(x: number, z: number): [number, number] {
  const a = x - MID, top = FOOT + 0.035 - 0.5 * a * a * 2 + 0.006 * Math.sin(a * 90) + 0.004 * Math.sin(a * 37 + 1), rim = Math.max(z - top, FOOT - 0.07 - z, Math.abs(a) - 0.27); let line = Math.abs(rim + 0.005) - 0.0007;
  const p = 0.034, r = Math.floor(z / p), q = a / p + (r & 1) * 0.5, k = Math.floor(q), g = (q - k - 0.5) * p, f = z - (r + 0.2) * p; if (((k * 7 + r * 3) % 5 + 5) % 5 === 0) line = Math.min(line, Math.abs(Math.hypot(g, f - 0.009) - 0.0055 - 0.002 * Math.cos(Math.atan2(f - 0.009, g) * 5)) - 0.0007, Math.hypot(g, f - 0.009) - 0.0016); else for (const e of [-1, 0, 1]) line = Math.min(line, Math.max(Math.abs(g - e * (0.0025 + 70 * f * f * 0.5 + f * 0.2)) - 0.0008 * (1 - f / 0.02), -f, f - (e ? 0.014 : 0.019)));
  return [rim, line];
}
const at = (a: Float32Array, u: number, v: number) => { const i = Math.floor(u - 0.5), j = Math.floor(v - 0.5), f = u - 0.5 - i, g = v - 0.5 - j, o = j * TALL.w + i; return (a[o] * (1 - f) + a[o + 1] * f) * (1 - g) + (a[o + TALL.w] * (1 - f) + a[o + TALL.w + 1] * f) * g; };
const box = (x: number, y: number, hx: number, hy: number) => { const a = Math.abs(x) - hx, b = Math.abs(y) - hy; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0); };
/** A shield about the origin, half as wide as `s`. */
const heater = (x: number, y: number, s: number) => (y > -0.1 * s ? Math.max(Math.abs(x) - s, y - 1.05 * s) : Math.hypot(Math.abs(x) + s * 0.65, y + 0.1 * s) - s * 1.65);
function ordinary(x: number, y: number, s: number, kind: Arms['ordinary']): number {
  const w = s * 0.22; switch (kind) {
    case 'chevron': return Math.abs(y - 0.15 * s + Math.abs(x) * 0.9) * 0.74 - w * 0.85; case 'fess': return Math.abs(y - 0.1 * s) - w; case 'pale': return Math.abs(x) - w; case 'chief': return 0.62 * s - y;
    case 'bend': return Math.abs(x * 0.77 + (y - 0.05 * s) * 0.64) - w; case 'cross': return Math.min(Math.abs(x), Math.abs(y - 0.15 * s)) - w * 0.8; case 'saltire': return Math.min(Math.abs(x * 0.75 + (y - 0.1 * s) * 0.66), Math.abs(x * 0.75 - (y - 0.1 * s) * 0.66)) - w * 0.7;
  }
}
/** The canopy: two slender buttresses, and between them a gable over a cusped arch. Gives its outline and its lines. */
function canopy(x: number, z: number): [number, number] {
  const a = Math.abs(x - MID), W = 0.37, shaft = Math.min(box(a - W, z - 1.06, 0.021, 0.7), Math.max(Math.abs(a - W) - 0.021 * (1.98 - z) / 0.22, z - 1.98, 1.76 - z), Math.hypot(a - W, z - 1.985) - 0.014), spring = 1.66;
  // A pointed arch with small cusps, under a steep gable.
  const inner = z > spring ? Math.hypot(a + 0.02, z - spring) - 0.32 : a - 0.3, gable = (z - 2.19 + a * 1.22) * 0.634; let cusp = 9; for (const t of [0.5, 1.0]) { const cx = -0.02 + 0.305 * Math.cos(t), cz = spring + 0.305 * Math.sin(t); cusp = Math.min(cusp, Math.hypot(a - cx, z - cz) - 0.017, Math.hypot(a - cx + 0.016 * Math.cos(t), z - cz + 0.016 * Math.sin(t)) - 0.01); }
  const body = Math.min(Math.max(gable, -inner, spring + 0.02 - z, a - 0.36), cusp);
  let leaf = 9; for (let k = 1; k < 6; k++) { const t = k * 0.064, lx = t + 0.012, lz = 2.19 - t * 1.22 + 0.014; leaf = Math.min(leaf, Math.hypot(a - lx, z - lz) - 0.017, Math.hypot(a - lx - 0.014, z - lz + 0.006) - 0.01); } const top = Math.min(Math.hypot(a, z - 2.235) - 0.016, Math.hypot(a - 0.018, z - 2.215) - 0.012, box(a, z - 2.2, 0.006, 0.03)), rim = Math.min(shaft, body, leaf, top);
  const round = Math.hypot(a, z - 2.05) - 0.036, petals = round + 0.01 + 0.009 * Math.cos(Math.atan2(z - 2.05, a) * 4), lines = Math.min(Math.abs(gable + 0.016), body < 0 && cusp > 0 ? Math.abs(inner - 0.012) : 9, Math.abs(round), round < 0 ? Math.abs(petals) : 9, Math.max(Math.abs(Math.abs(a - W) - 0.008), box(a - W, z - 1.06, 0.03, 0.68)), ...[0.55, 0.85, 1.15, 1.45, 1.74].map((q) => Math.max(Math.abs(Math.abs(z - q) - 0.006), Math.abs(a - W) - 0.021)));
  return [rim, Math.min(lines - 0.0009, Math.abs(rim + 0.005) - 0.0007)];
}
/** From 0 to 1 as the chip will have it, in the 255 steps of a screen's colours. */
const packed = (v: number) => { const c = Math.min(1, Math.max(0, v)); return 255 * (c < 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055); };
/** One half of it, `size` points each way: how far each point is inside the metal, how dark its enamel is, whether its piece has gone, and how far the nearest line is. Distances are in points, from -4 to 4. */
export function brass(salt: string, b: Brass, size: number): Uint8Array<ArrayBuffer> {
  const data = new Uint8Array(size * size * 4), f = figure(salt, b), half = SLAB.high / 2, unit = half / size, n = noiseOf(b.seed * 977 + 3), red = ['#a3201b', '#6a2a6c'].includes(b.arms.field) || ['#a3201b', '#6a2a6c'].includes(b.arms.bar);
  // Thieves take the small pieces first, and a canopy comes up in lengths.
  const broke = 1.2 + 0.5 * n.at(3, 5), side = n.at(7, 1) > 0 ? 1 : -1, short = n.at(4, 9) > 0;
  for (let r = 0; r < size; r++) for (let q = 0; q < size; q++) {
    const x = ((q + 0.5) / size) * SLAB.wide, z = (b.part + 1 - (r + 0.5) / size) * half; let rim = 9, line = 9, dark = 0, gone = b.stolen === 2 ? 1 : 0;
    const take = (d: number, l: number, e: number, lost: boolean) => { if (d < rim) { rim = d; line = l; dark = e; gone = b.stolen === 2 || (b.stolen === 1 && lost) ? 1 : 0; } };
    const u = ((x - MID) / SIZE - TALL.x0) / TALL.metre, v = TALL.h - ((z - FOOT) / SIZE - LOW) / TALL.metre; if (u > 1.5 && v > 1.5 && u < TALL.w - 2 && v < TALL.h - 2) {
      // A knight has his arms on his coat as well.
      let l = at(f.line, u, v), e = 0; if (b.who === 'knight') { const o = Math.max(-ordinary(x - MID, z - FOOT - 0.9, 0.17, b.arms.ordinary), at(f.coat, u, v) + 0.004, FOOT + 0.74 - z); l = Math.min(l, Math.abs(o) - 0.0006); if (o < 0) e = red ? 1 : 0.5; } take(at(f.rim, u, v), l, e, false);
    }
    if (rim > 0) { const [d, l] = mound(x, z); take(d, l, 0, false); } // behind them
    { const [d, l] = canopy(x, z); take(d, l, 0, Math.abs(x - MID) < 0.345 ? short : (x - MID) * side > 0 && z < broke); }
    for (const [sx, sz] of [[-1, 2.14], [1, 2.14]]) { const a = x - MID - sx * 0.405, c = z - sz, s = 0.072, d = heater(a, c, s), o = ordinary(a, c, s * 0.86, b.arms.ordinary), lit = -(d + 0.007); take(d, Math.min(Math.abs(d + 0.006) - 0.0008, d < -0.006 ? Math.abs(o) - 0.0008 : 9), lit > 0 && o > 0 ? (red ? 1 : 0.5) : 0, sx === side || short); }
    take(box(x - PLATE.x - PLATE.wide / 2, z - PLATE.z - PLATE.high / 2, PLATE.wide / 2, PLATE.high / 2), 9, 0, false);
    const o = (r * size + q) * 4; data[o] = packed(0.5 + rim / unit / (2 * REACH)); data[o + 1] = packed(dark); data[o + 2] = packed(gone); data[o + 3] = 255 * Math.min(1, Math.max(0, 0.5 + line / unit / (2 * REACH)));
  }
  return data;
}
