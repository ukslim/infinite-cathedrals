/** Marks which voxels of one bay, or of the crossing, hold stone, and which are open air that a visitor could reach. */
import { M, type Builder } from '../geometry/mesh';
import { END_DEPTH } from './build';
import type { Plan } from './plan';

export interface Voxels { dims: [number, number, number]; voxel: [number, number, number]; lo: [number, number, number]; size: [number, number, number]; cells: Uint32Array<ArrayBuffer>; air: number }

type P3 = [number, number, number];
/** A box to mark, whether it wraps along y, where a visitor stands in it, and what lies beyond the glass. */
interface Field { lo: P3; size: P3; rough: number; wraps: boolean; from: P3; beyond: (x: number, y: number, z: number) => boolean }
export const bayField = (p: Plan, rough = 0.085): Field => ({
  lo: [-12.6, -p.bay / 2, -0.35], size: [25.2, p.bay, p.tall + 0.9], rough, wraps: true, from: [0, 0, 1.6],
  beyond: (x, _, z) => Math.abs(x) > p.aisle.glass + 0.03 || (z > p.strings[1] + 0.1 && Math.abs(x) > p.clerestory.glass + 0.03),
});
/** Half of the crossing, since the north mirrors the south: x along the south transept, y both ways from the middle. */
export const crossField = (p: Plan, rough = 0.125): Field => {
  const c = p.cross, t = c.tower, nave = bayField(p).beyond, reach = 8.7;
  return {
    lo: [0, -reach, -0.35], size: [c.gable + END_DEPTH + 0.5, 2 * reach, t.ridge + 1.3], rough, wraps: false, from: [0.3, 0.3, 1.6],
    beyond: (x, y0, z) => { const y = Math.abs(y0); return z > t.base ? Math.max(x, y) > t.glass + 0.03 : y > c.half ? nave(x, y, z) : x > c.gable + END_DEPTH + 0.03 || (x > c.half && ((z > p.strings[1] + 0.1 && y > p.clerestory.glass + 0.03) || (x > c.ends[1] && z < p.strings[0] && y > c.glass + 0.03))); },
  };
};
/** The chapter house and its passage, about the middle of the room. */
export const chapterField = ({ glass, passage, thick, narrow, ridge, crown }: Plan['chapter'], mid: number, rough = 0.15): Field => {
  const west = passage[0] - 2 * thick, slant = Math.SQRT1_2;
  return {
    lo: [west, -glass - 0.5, -0.35], size: [glass + 0.5 - west, 2 * glass + 1, ridge + crown + 0.9], rough, wraps: false, from: [2.5, 1.5, 1.6],
    beyond: (x, y0, z) => { const y = Math.abs(y0), ax = Math.abs(x); return x < -glass ? (y0 > 0 ? y > narrow + 0.3 : y > (Math.abs(x - mid) < 1.3 ? narrow + 2 * thick + 0.03 : narrow + 0.03)) || z > 4.6 : Math.max(ax, y, (ax + y) * slant) > glass + 0.03; },
  };
};
/** The cloister with its garden and slype, about the middle of the garden. The sky over the garden counts as air. */
export const walkField = ({ cloister: k, chapter: h }: Plan, rough = 0.15): Field => {
  const out = k.half + k.wide + 0.5, end = k.slype[1] - k.y + 2 * h.thick;
  return {
    lo: [-out, -out, -0.35], size: [2 * out, out + end + 0.3, k.back + 0.75], rough, wraps: false, from: [3, 3, 1.6],
    beyond: (x, y, z) => x < -out + 0.22 || x > out - 0.22 || y < -out + 0.22 || (y > out - 0.22 && (x > -k.half + 0.25 || y > end + 0.03 || z > k.ridge + 0.4)),
  };
};
/** The materials that `COLOUR` in flood.wgsl knows: the first seven as they are, then oak and grass. The rest pass for one of these. */
const OAK = 7, GRASS = 8, kindOf = (m: number) => (m === M.incised ? M.ashlar : m === M.timber || m === M.tile ? M.floor : m === M.limned ? M.dressed : m === M.oak || m === M.starred ? OAK : m === M.garth ? GRASS : m === M.lead || m === M.leaded ? M.floor : Math.min(m, M.alabaster));
/** Part of the building, with the triangles to use and where it is moved to. */
export interface Piece { b: Builder; index?: ArrayLike<number>; move?: (v: P3) => P3 }

export function voxelise({ lo, size, rough, wraps, from, beyond }: Field, parts: Piece[]): Voxels {
  const dims = size.map((s) => Math.round(s / rough)) as P3;
  const voxel = size.map((s, i) => s / dims[i]) as [number, number, number], [nx, ny, nz] = dims, cells = new Uint32Array(nx * ny * nz), step = rough * 0.6;
  const mark = (x: number, y: number, z: number, m: number) => {
    const i = Math.floor((x - lo[0]) / voxel[0]), k = Math.floor((z - lo[2]) / voxel[2]);
    let j = Math.floor((y - lo[1]) / voxel[1]);
    if (wraps) j = ((j % ny) + ny) % ny;
    if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return;
    cells[i + nx * (j + ny * k)] = kindOf(m) + 1;
  };
  const hi = lo.map((x, i) => x + size[i]);
  for (const { b, index = b.index, move = (v: P3) => v } of parts) for (let t = 0; t < index.length; t += 3) {
    if (b.verts[index[t]].alone) continue;
    const a = move(b.verts[index[t]].p), q = move(b.verts[index[t + 1]].p), r = move(b.verts[index[t + 2]].p), m = b.mats[index[t]];
    if ([0, 1, 2].some((i) => (i !== 1 || !wraps) && (Math.max(a[i], q[i], r[i]) < lo[i] || Math.min(a[i], q[i], r[i]) > hi[i]))) continue;
    // Rows of points along the longest side.
    const side = (u: number[], v: number[]) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]), n1 = Math.max(1, Math.ceil(Math.max(side(a, q), side(a, r)) / step)), n2 = Math.ceil(side(q, r) / step);
    for (let i = 0; i <= n1; i++) { const s = i / n1, w = Math.max(1, Math.ceil(n2 * s)); for (let j = 0; j <= w; j++) { const e = (s * j) / w, d = s - e; mark(a[0] + (q[0] - a[0]) * d + (r[0] - a[0]) * e, a[1] + (q[1] - a[1]) * d + (r[1] - a[1]) * e, a[2] + (q[2] - a[2]) * d + (r[2] - a[2]) * e, m); } }
  }
  // Air: everything that can be reached from the middle of the nave without crossing stone or glass.
  const AIR = 256, at = (n: number, i: number) => lo[i] + (n + 0.5) * voxel[i];
  const stack: number[] = [], visit = (i: number, j: number, k: number) => { if (wraps) j = (j + ny) % ny; if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return; const c = i + nx * (j + ny * k); if (cells[c] || beyond(at(i, 0), at(j, 1), at(k, 2))) return; cells[c] = AIR; stack.push(c); };
  visit(...(from.map((v, i) => Math.floor((v - lo[i]) / voxel[i])) as P3));
  let air = 0;
  while (stack.length) {
    const c = stack.pop()!, i = c % nx, j = Math.floor(c / nx) % ny, k = Math.floor(c / (nx * ny));
    air++;
    visit(i - 1, j, k); visit(i + 1, j, k); visit(i, j - 1, k); visit(i, j + 1, k); visit(i, j, k - 1); visit(i, j, k + 1);
  }
  // A surface voxel beside air counts as air too, so that light just off a wall is not taken for the inside of it.
  const near = [1, -1, nx * ny, -nx * ny], edge: number[] = [];
  for (let c = nx * ny; c < cells.length - nx * ny; c++) if (cells[c] && cells[c] < AIR && near.some((d) => cells[c + d] === AIR)) edge.push(c);
  for (const c of edge) cells[c] |= AIR;
  return { dims, voxel, lo, size, cells, air: air * voxel[0] * voxel[1] * voxel[2] };
}
export const isStone = (c: number) => (c & 255) !== 0 && (c & 255) !== M.blocker + 1;
