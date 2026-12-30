/** From outlines to pixels: which piece is on top at each point, how far that is from the piece's edge, how high it stands, and where lines are cut. */
import type { Piece } from './figure';
import type { P2 } from './shape';

export type Canvas = OffscreenCanvas; export type Pen = OffscreenCanvasRenderingContext2D;
export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export type RGB = [number, number, number];
export const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as RGB;
export const blend = (a: RGB, b: RGB, t: number): RGB => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const shade = (a: RGB, k: number): RGB => (k < 1 ? [a[0] * k, a[1] * k, a[2] * k] : blend(a, [1, 0.98, 0.93], k - 1));
export const grey = (a: RGB) => a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11;
export const css = (a: RGB, alpha = 1) => `rgba(${a.map((v) => Math.round(clamp(v) * 255)).join(',')},${alpha})`;

/** Gold is told from paint by its colour alone, here and in nave.wgsl, so nothing else may come close to it. Keep the two alike. */
export const golden = ([r, g, b]: RGB) => smooth(0.5, 0.38, b / Math.max(r, 0.01)) * smooth(0.62, 0.68, g / Math.max(r, 0.01)) * smooth(0.5, 0.64, r);
/** For paint that must not pass for gold. */
export const matt = (c: RGB): RGB => (golden(c) > 0.05 ? [c[0] * 0.96, c[1] * 0.93, Math.max(c[2], c[0] * 0.52)] : c);

/** Smooth noise, about -1 to 1, the same for the same seed. */
export function noiseOf(seed: number) {
  const at = (x: number, y: number) => { let h = Math.imul(x | 0, 0x1f1f1f1f) ^ Math.imul(y | 0, 0x27d4eb2d) ^ seed; h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h ^= h >>> 13; return ((h >>> 0) / 4294967296) * 2 - 1; };
  const one = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b); };
  return { at, one, many: (x: number, y: number, n = 4) => { let s = 0, k = 0.5; for (let i = 0; i < n; i++) { s += one(x, y) * k; x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; k /= 2; } return s; } };
}

/** Distance of every point from the nearest where `inside` is 0, in pixels, up to `most`. Exact, by two passes of parabolas. */
export function distance(inside: ArrayLike<number>, w: number, h: number): Float32Array {
  const BIG = 1e9, f = new Float32Array(w * h), n = Math.max(w, h), v = new Int32Array(n), z = new Float32Array(n + 1), g = new Float32Array(n);
  for (let i = 0; i < f.length; i++) f[i] = inside[i] ? BIG : 0;
  const pass = (from: number, step: number, len: number) => {
    let k = 0; v[0] = 0; z[0] = -BIG; z[1] = BIG; for (let q = 0; q < len; q++) g[q] = f[from + q * step];
    for (let q = 1; q < len; q++) { let s = 0; for (;;) { const p = v[k]; s = (g[q] + q * q - g[p] - p * p) / (2 * q - 2 * p); if (s > z[k] || k === 0) break; k--; } if (s <= z[k]) { v[0] = q; z[0] = -BIG; z[1] = BIG; k = 0; } else { v[++k] = q; z[k] = s; z[k + 1] = BIG; } }
    k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; f[from + q * step] = Math.min(BIG, (q - v[k]) ** 2 + g[v[k]]); }
  };
  for (let x = 0; x < w; x++) pass(x, w, h);
  for (let y = 0; y < h; y++) pass(y * w, 1, w);
  for (let i = 0; i < f.length; i++) f[i] = Math.sqrt(f[i]);
  return f;
}
/** A soft blur, by three box blurs each way. */
export function blur(a: Float32Array, w: number, h: number, r: number): Float32Array {
  const k = Math.max(1, Math.round(r)), t = new Float32Array(a.length), out = a.slice(), run = (s: Float32Array, d: Float32Array, from: number, step: number, n: number) => { let sum = 0; for (let i = -k; i <= k; i++) sum += s[from + Math.min(n - 1, Math.max(0, i)) * step]; for (let i = 0; i < n; i++) { d[from + i * step] = sum / (2 * k + 1); sum += s[from + Math.min(n - 1, i + k + 1) * step] - s[from + Math.max(0, i - k) * step]; } };
  for (let i = 0; i < 2; i++) { for (let y = 0; y < h; y++) run(out, t, y * w, 1, w); for (let x = 0; x < w; x++) run(t, out, x, w, h); }
  return out;
}

/** Where the scene falls on the sheet: `k` pixels to a unit, the scene's origin at ox, oy, and turned round if `dir` is -1. */
export interface View { w: number; h: number; k: number; ox: number; oy: number; dir: 1 | -1 }
export const place = (v: View, [x, y]: P2): P2 => [v.ox + v.dir * x * v.k, v.oy - y * v.k];
export function placed(v: View, list: Piece[]): Piece[] {
  return list.map((q) => { const go = (l: P2[]) => l.map((p) => place(v, p)); if (!q.text || v.dir > 0) return { ...q, shape: q.shape.map(go), folds: q.folds.map(go), lines: q.lines.map(go) }; const xs = q.shape.flat().map((p) => p[0]), mid = Math.min(...xs) + Math.max(...xs); return { ...q, shape: q.shape.map(go), folds: q.folds.map(go), lines: q.lines.map((l) => l.map(([x, y]) => place(v, [mid - x, y]))) }; });
}
export const trail = (x: Pen, l: P2[], closed = false) => { l.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); if (closed) x.closePath(); };
/** Every canvas handed out since the last `tidy`. Phones allow only so much memory for them, and may be slow to take back what nobody uses. */
const used: Canvas[] = [];
export const tidy = () => { for (const c of used.splice(0)) c.width = c.height = 1; };
export const canvas = (w: number, h: number) => { const c = new OffscreenCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h))); used.push(c); const x = c.getContext('2d', { willReadFrequently: true })!; x.lineJoin = x.lineCap = 'round'; return x; };

export interface Sheet { w: number; h: number; /** The piece on top, or -1. */ id: Int16Array; /** How far inside that piece, in pixels, as if nothing lay over it. */ deep: Float32Array; /** Height, 0 to about 1. */ high: Float32Array; /** Folds, soft, 0 to 1. */ fold: Float32Array; /** Faces, fingers and writing, 0 to 1. */ line: Float32Array; pieces: Piece[] }
export interface Carve { /** Over how many pixels an edge rounds off. */ round: number; /** How much of the height is in the rounding, against the steps between pieces. */ swell: number; fold: number; line: number; /** How flat the top is: 1 a dome, larger flatter. */ flat?: number; gap?: number }

/** Lays the pieces, already in pixels, one on another. */
export function lay(pieces: Piece[], w: number, h: number, c: Carve): Sheet {
  const n = w * h, s: Sheet = { w, h, id: new Int16Array(n).fill(-1), deep: new Float32Array(n), high: new Float32Array(n), fold: new Float32Array(n), line: new Float32Array(n), pieces }, pen = canvas(w, h), half = canvas(w / 2 + 2, h / 2 + 2), ink = canvas(w, h);
  pieces.forEach((q, i) => {
    let x0 = w, y0 = h, x1 = 0, y1 = 0; for (const o of q.shape) for (const [x, y] of o) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    x0 = Math.max(0, Math.floor(x0 / 2) * 2 - 4); y0 = Math.max(0, Math.floor(y0 / 2) * 2 - 4); x1 = Math.min(w, Math.ceil(x1) + 4); y1 = Math.min(h, Math.ceil(y1) + 4); const bw = x1 - x0, bh = y1 - y0; if (bw < 2 || bh < 2) return;
    const fill = (p: Pen, k: number) => { p.setTransform(1, 0, 0, 1, 0, 0); p.clearRect(0, 0, bw * k + 2, bh * k + 2); p.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); p.fillStyle = '#fff'; for (const o of q.shape) { p.beginPath(); trail(p, o, true); p.fill(); } };
    fill(pen, 1); const mask = pen.getImageData(0, 0, bw, bh).data; fill(half, 0.5);
    // Distances are worked out on a grid of half the size, with a margin so that the edge of the sheet does not count as an edge.
    const hw = Math.ceil(bw / 2) + 1, hh = Math.ceil(bh / 2) + 1, small = half.getImageData(0, 0, hw, hh).data, solid = new Uint8Array(hw * hh); for (let k = 0; k < solid.length; k++) solid[k] = small[k * 4 + 3] > 127 ? 1 : 0;
    const d = distance(solid, hw, hh), at = (x: number, y: number) => { const u = Math.min(hw - 1.001, x / 2), v = Math.min(hh - 1.001, y / 2), a = u | 0, b = v | 0, p = b * hw + a, e = u - a, f = v - b; return 2 * mix(mix(d[p], d[p + 1], e), mix(d[p + hw], d[p + hw + 1], e), f); };
    let cut: Uint8ClampedArray | undefined, fine: Uint8ClampedArray | undefined;
    const strokes = (list: P2[][], wide: number, soft: number) => { ink.setTransform(1, 0, 0, 1, 0, 0); ink.clearRect(0, 0, bw + 2, bh + 2); ink.setTransform(1, 0, 0, 1, -x0, -y0); for (const [k, a] of soft ? [[1, 0.28], [0.55, 0.4], [0.2, 0.7]] : [[1, 1]]) { ink.strokeStyle = `rgba(255,255,255,${a})`; ink.lineWidth = wide * k; for (const l of list) { ink.beginPath(); trail(ink, l); ink.stroke(); } } return ink.getImageData(0, 0, bw, bh).data; };
    if (q.folds.length) cut = strokes(q.folds, c.fold, 1); if (q.lines.length) fine = strokes(q.lines, c.line, 0);
    const r = c.round, p = c.flat ?? 1;
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const j = y * bw + x, m = mask[j * 4 + 3] / 255; if (m === 0) continue;
      const o = (y + y0) * w + x + x0, deep = at(x, y), t = 1 - Math.min(1, deep / r), up = q.rise * (1 - c.swell) + c.swell * Math.pow(1 - Math.pow(t, 1 + p), 1 / 2);
      s.high[o] = mix(s.high[o], up, m); if (m > 0.5) { s.id[o] = i; s.deep[o] = deep; }
      s.fold[o] = mix(s.fold[o], cut ? cut[j * 4 + 3] / 255 : 0, m); s.line[o] = mix(s.line[o], fine ? fine[j * 4 + 3] / 255 : 0, m);
    }
  });
  return s;
}
/** Distance of every point from the nearest line between two visible pieces. `same` says which count as one. */
export function borders(s: Sheet, same: (a: number, b: number) => boolean = (a, b) => a === b): Float32Array {
  const { w, h, id } = s, f = new Uint8Array(w * h).fill(1); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if ((x + 1 < w && !same(id[i], id[i + 1])) || (y + 1 < h && !same(id[i], id[i + w]))) f[i] = 0; }
  return distance(f, w, h);
}
/** Darkening where a point lies lower than what is around it. */
export function hollow(high: Float32Array, w: number, h: number, r: number): Float32Array { const b = blur(high, w, h, r), out = new Float32Array(high.length); for (let i = 0; i < out.length; i++) out[i] = clamp((b[i] - high[i]) * 2); return out; }
/** The lines where `d` equals `level`, as chains of points. */
export function contour(d: Float32Array, w: number, h: number, level: number, step = 2): P2[][] {
  const links = new Map<number, number[]>(), where = new Map<number, P2>(), gw = Math.floor((w - 1) / step), gh = Math.floor((h - 1) / step), v = (x: number, y: number) => d[y * step * w + x * step] - level, key = (x: number, y: number, side: number) => (y * (gw + 2) + x) * 2 + side;
  const link = (a: number, b: number) => { (links.get(a) ?? links.set(a, []).get(a)!).push(b); (links.get(b) ?? links.set(b, []).get(b)!).push(a); };
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const a = v(x, y), b = v(x + 1, y), c = v(x + 1, y + 1), e = v(x, y + 1), hit: number[] = [];
    if (a > 0 !== b > 0) { const k = key(x, y, 0); where.set(k, [(x + a / (a - b)) * step, y * step]); hit.push(k); } if (b > 0 !== c > 0) { const k = key(x + 1, y, 1); where.set(k, [(x + 1) * step, (y + b / (b - c)) * step]); hit.push(k); }
    if (e > 0 !== c > 0) { const k = key(x, y + 1, 0); where.set(k, [(x + e / (e - c)) * step, (y + 1) * step]); hit.push(k); } if (a > 0 !== e > 0) { const k = key(x, y, 1); where.set(k, [x * step, (y + a / (a - e)) * step]); hit.push(k); }
    for (let i = 0; i + 1 < hit.length; i += 2) link(hit[i], hit[i + 1]);
  }
  const out: P2[][] = [], seen = new Set<number>(); const ends = [...links.keys()].sort((a, b) => links.get(a)!.length - links.get(b)!.length);
  for (const s of ends) { if (seen.has(s)) continue; const line: P2[] = []; let at: number | undefined = s; while (at !== undefined && !seen.has(at)) { seen.add(at); line.push(where.get(at)!); at = links.get(at)!.find((q) => !seen.has(q)); } if (line.length > 2) { if (links.get(s)!.length > 1) line.push(line[0]); out.push(line); } }
  return out;
}
/** Points at even steps along a line, with its direction there. */
export function along(line: P2[], step: number): { p: P2; a: number }[] {
  const out: { p: P2; a: number }[] = []; let left = step / 2;
  for (let i = 0; i + 1 < line.length; i++) { const [x0, y0] = line[i], [x1, y1] = line[i + 1], l = Math.hypot(x1 - x0, y1 - y0); while (left <= l && l > 0) { const t = left / l; out.push({ p: [mix(x0, x1, t), mix(y0, y1, t)], a: Math.atan2(y1 - y0, x1 - x0) }); left += step; } left -= l; }
  return out;
}
