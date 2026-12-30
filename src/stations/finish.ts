/** What those who show a picture need to know of it. Kept apart from `artists.ts`, which is large and works out of sight. */
import type { Commission } from './commission';
import { golden, clamp, mix } from './raster';

export interface Art { w: number; h: number; /** Where the picture ends and the strip with the writing starts, in rows. */ picture: number; /** Colour as seen in even light, with the height, 0 to 255, in place of transparency. */ data: Uint8ClampedArray; reads: string }
export const gilded = (c: Commission) => c.artist !== 'print' && c.artist !== 'paint' && c.artist !== 'cloth';
/** How high the relief stands, as a share of the picture's width, when the height is 1. */
export const RELIEF: Record<Commission['artist'], number> = { plaster: 0.034, mosaic: 0.008, stone: 0.02, enamel: 0.01, print: 0.0015, oak: 0.05, paint: 0.005, cast: 0.06, cloth: 0.009, steel: 0.02, abstract: 0.005 };
/** The same picture with light on it, for a flat page. `from` is the direction to the lamp: x to the right, y up, z towards us. */
export function lit(c: Commission, a: Art, from: [number, number, number]): ImageData {
  const { w, h, data } = a, out = new ImageData(w, h), l = Math.hypot(...from), [lx, ly, lz] = from.map((q) => q / l), k = (RELIEF[c.artist] * w) / 255 / 2, gilt = gilded(c), shiny = c.artist === 'enamel' ? 0.5 : c.artist === 'cast' ? (/concrete/.test(c.medium) ? 0.02 : 0.28) : c.artist === 'mosaic' ? 0.3 : 0.06, hx = lx, hy = ly, hz = lz + 1, hl = Math.hypot(hx, hy, hz), level = lz * 0.62 + 0.42;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const at = (X: number, Y: number) => data[(clamp(Y, 0, h - 1) * w + clamp(X, 0, w - 1)) * 4 + 3], dx = (at(x + 1, y) - at(x - 1, y)) * k, dy = (at(x, y + 1) - at(x, y - 1)) * k, n = 1 / Math.hypot(dx, dy, 1), nx = -dx * n, ny = dy * n, d = Math.max(0, nx * lx + ny * ly + n * lz), s = Math.max(0, (nx * hx + ny * hy + n * hz) / hl), r = data[i * 4] / 255, g = data[i * 4 + 1] / 255, b = data[i * 4 + 2] / 255, au = gilt ? golden([r, g, b]) : 0;
    const base = (0.42 + 0.62 * d) / level, glint = au ? 0.5 + 1.1 * s ** 14 : 0, e = mix(base, glint * (0.35 + 0.65 * base), au * 0.75), spec = shiny * s ** 40 * (1 - au); out.data[i * 4] = 255 * (r * e + spec); out.data[i * 4 + 1] = 255 * (g * e + spec); out.data[i * 4 + 2] = 255 * (b * e + spec); out.data[i * 4 + 3] = 255;
  }
  return out;
}
