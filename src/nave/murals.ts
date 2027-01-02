/**
 * Paintings on the walls: a thin coat of plaster, broken away in places down to the stone, with a picture on it (`glass/fresco.ts`). The holes are real ones, cut in the mesh, so that what
 * shows through is the wall itself. The history says which a building has (`History.murals`). They were under limewash from 1548, and have been found again.
 */
import type { V3 } from '../capital';
import { type Builder, M, unit } from '../geometry/mesh';
import type { Mural } from '../glass/fresco';
import { noise } from '../noise';
import type { Rng } from '../rng';
import type { Painted } from './history';
import type { Saint } from './saintly';

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** What is painted where. */
export function muralOf(g: Rng, kind: Painted['kind'], who: Saint = 'Virgin'): Omit<Mural, 'kind'> & { /** What is spared. */ dear: [number, number, number][] } {
  const seed = g.next();
  if (kind === 'giant') return { wide: 2.9, high: 5.3, across: 1, up: 2, river: true, ground: g.pick(['blocks', 'blocks', 'flowers']), seed, subjects: [{ what: 'Christopher', x: 1.45, z: 0.28, high: 4.75 }], dear: [[1.45, 4.5, 0.75], [1.95, 4.1, 0.5]] };
  if (kind === 'passion') return { wide: 3.5, high: 5.2, across: 2, up: 3, river: false, ground: 'flowers', seed, subjects: [0, 1, 4, 11, 12, 13].map((what, k) => ({ what, x: [0.96, 2.54][k % 2], z: [3.44, 1.82, 0.2][k >> 1], high: 1.56 })), dear: [[2.54, 2.7, 0.55], [0.96, 1.1, 0.4], [0.96, 4.2, 0.35], [2.54, 4.2, 0.35]] };
  return { wide: 1.42, high: 3.46, across: 1, up: 2, river: false, ground: g.pick(['flowers', 'plain']), seed, subjects: [{ what: 11, x: 0.71, z: 2.17, high: 1.2 }, { what: who, x: 0.71, z: 0.12, high: 1.92 }], dear: [[0.71, 2.85, 0.45], [0.71, 1.7, 0.4]] };
}
/** How thick the plaster is. */
const COAT = 0.007;
/**
 * Lays it on. `at` gives the point of the wall `s` metres along from the left and `z` up, and which way it faces there. `pages` has the number of each piece's picture, from the lower left.
 * `lost` is how much has gone, 0 to 1. What matters most is spared: `dear` lists places and how far round each.
 */
export function plaster(b: Builder, { wide, high, across, up, seed }: Pick<Mural, 'wide' | 'high' | 'across' | 'up' | 'seed'>, at: (s: number, z: number, d: number) => { p: V3; n: V3 }, pages: number[], lost: number, dear: [number, number, number][], cell = 0.04) {
  const spared = (s: number, z: number) => dear.reduce((m, [x, y, r]) => Math.max(m, 1 - smooth(r * 0.7, r * 1.5, Math.hypot(s - x, z - y))), 0), q = seed * 71, field = (s: number, z: number) => {
    // Above nothing, there is plaster. It goes first along the edges, and lower down, where it is damp and people lean.
    const e = Math.min(s, wide - s, z, high - z), big = noise(s * 1.1 + q, z * 1.1, q), mid = noise(s * 3.1, z * 3.1 + q, q + 7), fine = noise(s * 11, z * 11, q + 3) * 0.6 + noise(s * 29, z * 29, q + 5) * 0.4, keep = spared(s, z);
    return Math.min(0.66 - lost * 0.72 - 0.22 * lost * smooth(high * 0.4, 0, z) + 0.7 * keep + big * 0.6 + mid * 0.32 + fine * 0.13, (e - 0.01) * 4.5 + 0.9 * big * lost + 0.75 * mid + 0.4 * fine - 0.1 - 0.35 * lost);
  };
  const edge = (a: { p: V3; n: V3 }, c: { p: V3; n: V3 }, along: V3, u: [number, number], v: [number, number], layer: number, wear: number) => {
    // The broken edge of the coat, a few millimetres deep. It faces the hole.
    const n = unit(along), i = [0, 1].flatMap((k) => [a, c].map((w, j) => b.add({ p: k ? w.p : ([0, 1, 2].map((m) => w.p[m] - w.n[m] * (COAT + 0.003)) as V3), n, u: u[j], v: v[j], open: k ? 0.95 : 0.5, layer, wear }, M.mural))); b.tri(i[0], i[1], i[2]); b.tri(i[1], i[3], i[2]);
  };
  for (let i = 0; i < across; i++) for (let j = 0; j < up; j++) {
    const w = wide / across, h = high / up, nx = Math.round(w / cell), nz = Math.round(h / cell), layer = pages[j * across + i], ids = new Map<string, number>(), values = new Float32Array((nx + 1) * (nz + 1)), wear = lost;
    for (let y = 0; y <= nz; y++) for (let x = 0; x <= nx; x++) values[y * (nx + 1) + x] = field((i + x / nx) * w, (j + y / nz) * h);
    const put = (x: number, y: number) => { const key = `${x.toFixed(4)}/${y.toFixed(4)}`, had = ids.get(key); if (had !== undefined) return had; const s = (i + x / nx) * w, z = (j + y / nz) * h, { p, n } = at(s, z, COAT), id = b.add({ p, n, u: x / nx, v: 1 - y / nz, open: 1, layer, wear: wear * (1 - 0.75 * spared(s, z)) }, M.mural); ids.set(key, id); return id; };
    for (let y = 0; y < nz; y++) for (let x = 0; x < nx; x++) {
      const c = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([dx, dy]) => ({ x: x + dx, y: y + dy, f: values[(y + dy) * (nx + 1) + x + dx] })), shape: { x: number; y: number; cut: boolean }[] = [];
      if (c.every((k) => k.f <= 0)) continue;
      c.forEach((k, m) => { const l = c[(m + 1) % 4]; if (k.f > 0) shape.push({ x: k.x, y: k.y, cut: false }); if (k.f > 0 !== l.f > 0) { const t = k.f / (k.f - l.f); shape.push({ x: k.x + (l.x - k.x) * t, y: k.y + (l.y - k.y) * t, cut: true }); } });
      const v = shape.map((k) => put(k.x, k.y)); for (let m = 2; m < v.length; m++) b.tri(v[0], v[m - 1], v[m]);
      // Two cuts that follow each other are a piece of the edge of a hole.
      shape.forEach((k, m) => { const l = shape[(m + 1) % shape.length]; if (!k.cut || !l.cut || (shape.length === 4 && c.every((a) => a.f > 0))) return; const a = at((i + k.x / nx) * w, (j + k.y / nz) * h, COAT), d = at((i + l.x / nx) * w, (j + l.y / nz) * h, COAT), t = [0, 1, 2].map((o) => d.p[o] - a.p[o]) as V3, out: V3 = [t[1] * a.n[2] - t[2] * a.n[1], t[2] * a.n[0] - t[0] * a.n[2], t[0] * a.n[1] - t[1] * a.n[0]]; if (Math.hypot(...out) > 1e-7) edge(a, d, out, [k.x / nx, l.x / nx], [1 - k.y / nz, 1 - l.y / nz], layer, wear); });
    }
  }
}
