/**
 * Pictures on gold: panels painted in tempera, and mosaic. Both come from here, painted from the same drawings as the windows and the walls, on a ground of gold leaf. The shader
 * (`gilt.wgsl`) makes them what they are: it knows gold by its colour, tools a pattern into it or not, and cuts a mosaic into cubes of glass.
 */
import type { Saint } from '../nave/saintly';
import { GLASS } from './cartoon';
import { insideOf, REACH, type Subject } from './fresco';

/** A whole picture, in metres, and how many square boards it is cut into. `bands` are the upright lines, in metres from the left, that part one piece of it from the next. */
export interface Gilt { kind: 'gilt'; wide: number; high: number; across: number; up: number; subjects: Subject[]; bands: number[]; manner: 'tempera' | 'mosaic'; /** Which colours each of its people wears. */ seed: number; part: [number, number] }
type RGB = [number, number, number];
/** As `golden` in gilt.wgsl knows it. Nothing else may come near: see `COLOUR`. */
export const GOLD: RGB = [214, 160, 62];
const COLOUR: Partial<Record<number, RGB>> = { [GLASS.skin]: [226, 188, 158], [GLASS.hair]: [96, 62, 44], [GLASS.white]: [230, 224, 210], [GLASS.gold]: GOLD, [GLASS.halo]: GOLD, [GLASS.wood]: [116, 78, 54], [GLASS.steel]: [140, 150, 160], [GLASS.book]: [150, 32, 38], [GLASS.green]: [42, 96, 62], [GLASS.ruby]: [168, 30, 34], [GLASS.grass]: [72, 104, 58], [GLASS.yellow]: [224, 190, 132], [GLASS.murrey]: [118, 46, 84], [GLASS.clear]: [226, 220, 208], [GLASS.dark]: [44, 36, 40], [GLASS.sky]: [84, 124, 166] };
/** A robe and the mantle over it. */
const DRESS: [RGB, RGB][] = [[[168, 30, 34], [34, 60, 132]], [[36, 84, 62], [170, 34, 40]], [[40, 62, 128], [176, 92, 108]], [[122, 46, 88], [46, 104, 70]], [[226, 218, 202], [150, 28, 40]], [[70, 104, 150], [196, 104, 44]]];
const blend = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Where the halo of somebody of ordinary height is, and how large. */
const HALO = { y: 1.6, r: 0.18 };

/** Paints one board, `size` points each way. What is kept beside the colours is the distance to the nearest line, as in `fresco`. */
export function gilt(salt: string, f: Gilt, size: number): Uint8Array<ArrayBuffer> {
  const { wide, high, across, up, part: [i, j], bands, manner } = f, data = new Uint8Array(size * size * 4), w = wide / across, h = high / up, unit = Math.max(w, h) / size, edge = manner === 'mosaic' ? 0.16 : 0.035, band = manner === 'mosaic' ? 0.1 : 0.022;
  // Only who can be seen on this board is drawn.
  const all = f.subjects.map((s, k) => ({ s, k })).filter(({ s }) => { const r = typeof s.what === 'string' ? s.high * 0.4 : s.high / 2; return s.x + r > i * w && s.x - r < (i + 1) * w && s.z < (j + 1) * h && s.z + s.high * 1.05 > j * h; }).map(({ s, k }) => ({ ...insideOf(salt, s), dress: DRESS[(k * 5 + Math.floor(f.seed * 97)) % DRESS.length] }));
  /** In the small scenes only faces and hands have lines of their own. Folds lie so close there that they would run together, and are shaded instead. */
  const drawn = (code: number) => code === GLASS.skin || code === GLASS.hair;
  /** The colour of one point of a drawing, or nothing where the ground shows. */
  const tint = (q: (typeof all)[number], o: number): RGB | undefined => {
    const code = q.d.data[o * 4]; if (!code || code === GLASS.blue) return undefined; const light = (q.d.data[o * 4 + 1] / 255) * (q.tall || drawn(code) ? 1 : 1 - (0.3 * q.d.data[o * 4 + 2]) / 255), mary = q.s.what === 'Virgin', dye: RGB = code === GLASS.robe ? (mary ? DRESS[0][0] : q.dress[0]) : code === GLASS.mantle ? (mary ? DRESS[0][1] : q.dress[1]) : COLOUR[code] ?? [200, 180, 160];
    // Modelled with the brush: darker and warmer in the folds, and nearly white on the ridges.
    const flat = code === GLASS.gold || code === GLASS.halo, lit = blend(blend(dye, [dye[0] * 0.34, dye[1] * 0.26, dye[2] * 0.3], clamp((0.78 - light) * (manner === 'mosaic' ? 0.9 : 1.35))), [248, 238, 220], flat ? 0 : 0.34 * clamp((light - 0.8) * 5));
    return manner === 'mosaic' && !flat ? [Math.min(250, lit[0] * 1.16 + 10), Math.min(250, lit[1] * 1.16 + 10), Math.min(250, lit[2] * 1.16 + 10)] : lit; // it is seen from far away, by candles
  };
  for (let b = 0; b < size; b++) for (let a = 0; a < size; a++) {
    const x = (i + (a + 0.5) / size) * w, z = (j + 1 - (b + 0.5) / size) * h; let c: RGB = GOLD, line = 9;
    for (const q of all) {
      const { s, d, tall, scale } = q, [u, v, per] = q.at(x, z); if (!tall && (Math.abs(x - s.x) > s.high / 2 || z < s.z || z > s.z + s.high)) continue;
      if (tall) { const r = Math.hypot((x - s.x) / scale, (z - s.z) / scale - HALO.y); if (r < HALO.r + 0.02) { c = r > HALO.r - 0.022 && r < HALO.r ? DRESS[0][0] : GOLD; line = Math.min(line, (Math.min(Math.abs(r - HALO.r), Math.abs(r - HALO.r + 0.022)) * scale - 0.002) / unit); } }
      if (u < 1 || v < 1 || u > d.w - 2 || v > d.h - 2) continue;
      const u0 = Math.floor(u - 0.5), v0 = Math.floor(v - 0.5), fu = u - 0.5 - u0, fv = v - 0.5 - v0, o = v0 * d.w + u0, e = (d.edge[o] * (1 - fu) + d.edge[o + 1] * fu) * (1 - fv) + (d.edge[o + d.w] * (1 - fu) + d.edge[o + d.w + 1] * fu) * fv, near = Math.floor(v) * d.w + Math.floor(u), here = tint(q, near), lead = (m: number) => d.data[m * 4 + 3] / 8, rim_ = (lead(o) * (1 - fu) + lead(o + 1) * fu) * (1 - fv) + (lead(o + d.w) * (1 - fu) + lead(o + d.w + 1) * fu) * fv - 1.5;
      const fine = e + (manner === 'mosaic' ? 0.6 : 0.5), dist = ((tall ? fine : drawn(d.data[near * 4]) ? Math.min(fine, rim_) : rim_) * per) / unit;
      // On the ground nothing is drawn but the outer half of an outline: no hills and no clouds.
      if (!here) { if (dist < 2 && [-3, 3, -3 * d.w, 3 * d.w].some((m) => near + m > 0 && near + m < d.w * d.h && tint(q, near + m))) line = Math.min(line, dist); continue; }
      // Between four points of the drawing, those that are ground left out.
      let sum: RGB = [0, 0, 0], total = 0; for (const [m, t] of [[o, (1 - fu) * (1 - fv)], [o + 1, fu * (1 - fv)], [o + d.w, (1 - fu) * fv], [o + d.w + 1, fu * fv]]) { const k = q.d.data[m * 4] === q.d.data[near * 4] ? tint(q, m) : undefined; if (k) { sum = [sum[0] + k[0] * t, sum[1] + k[1] * t, sum[2] + k[2] * t]; total += t; } }
      c = total > 0.05 ? [sum[0] / total, sum[1] / total, sum[2] / total] : here; line = dist;
    }
    // Everybody has ground to stand on, and every piece a border.
    const rim = Math.min(x, wide - x, z, high - z), part = bands.reduce((m, q) => Math.min(m, Math.abs(x - q)), 9), out = Math.min(rim - edge, part - band / 2 - (manner === 'mosaic' ? 0 : edge));
    if (out < 0) {
      const mid = part - band / 2 < 0 && rim > edge, t = mid || Math.min(x, wide - x) < Math.min(z, high - z) ? z : x;
      if (manner === 'tempera') { c = GOLD; line = Math.min(Math.abs(out + 0.004) - 0.0012, Math.abs(out + 0.016) - 0.0012) / unit; }
      else {
        // Lozenges of white and green in blue, between lines of red and white.
        const half = mid ? band / 2 : edge / 2, across_ = mid ? part : Math.abs(rim - half), l = ((t / (half * 2.2)) % 1 + 1) % 1, gem = Math.abs(l - 0.5) * 2.2 * half * 2 + across_; c = across_ > half - 0.014 ? [224, 216, 200] : across_ > half - 0.032 ? [160, 30, 36] : gem < half * 0.3 ? [232, 226, 210] : gem < half * 0.62 ? [40, 104, 76] : [30, 50, 118]; line = 9;
      }
    }
    const o = (b * size + a) * 4; data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255 * clamp(0.5 + line / (2 * REACH));
  }
  return data;
}
/** What is painted on those that stand at high altars. The left of a picture is the north, where the gospel was read. */
export function giltFor(manner: Gilt['manner'], lot: number, them: Saint[], seed: number): Omit<Gilt, 'part'> {
  if (manner === 'mosaic') { const scene = [11, 24, 11, 22][lot % 4], z = 0.2; return { kind: 'gilt', wide: 8, high: 2, across: 8, up: 2, manner, seed, bands: [3.14, 4.86], subjects: [{ what: scene, x: 4, z, high: 1.62 }, ...them.slice(0, 6).map((what, k) => ({ what, x: k < 3 ? 0.68 + k * 0.88 : 5.56 + (k - 3) * 0.88, z: z + 0.02, high: 1.56 }))] }; }
  const scene = [11, 11, 24, 22, 21, 13][lot % 6]; return { kind: 'gilt', wide: 3, high: 1.5, across: 4, up: 2, manner, seed, bands: [0.75, 2.25], subjects: [{ what: scene, x: 1.5, z: 0.06, high: 1.38 }, ...them.slice(0, 2).map((what, k) => ({ what, x: k ? 2.625 : 0.375, z: 0.07, high: 1.3 }))] };
}
