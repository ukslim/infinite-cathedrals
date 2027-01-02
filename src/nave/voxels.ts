/** Marks which voxels of one bay, or of the crossing, hold stone, and which are open air that a visitor could reach. */
import { Builder, M } from '../geometry/mesh';
import { END_DEPTH } from './build';
import { overRoof } from './pentice';
import type { Plan } from './plan';

export interface Voxels { dims: [number, number, number]; voxel: [number, number, number]; lo: [number, number, number]; size: [number, number, number]; cells: Uint32Array<ArrayBuffer>; air: number }

type P3 = [number, number, number];
/** A box to mark, whether it wraps along y, where a visitor stands in it, and what lies beyond the glass. */
export interface Field { lo: P3; size: P3; rough: number; wraps: boolean; from: P3; beyond: (x: number, y: number, z: number) => boolean }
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
export const chapterField = ({ sides, hall, glass, passage, thick, narrow, ridge, crown }: Plan['chapter'], mid: number, rough = 0.15): Field => {
  const west = passage[0] - 2 * thick, wide = hall ? hall.half + hall.deep : glass / Math.cos(Math.PI / sides), ways = Array.from({ length: sides / 2 + 1 }, (_, k) => [Math.cos((k * 2 * Math.PI) / sides), Math.sin((k * 2 * Math.PI) / sides)]), out = (x: number, y: number) => (hall ? Math.max(Math.abs(x) - glass, y - wide) : Math.max(...ways.map(([c, s]) => x * c + y * s)) - glass);
  return {
    lo: [west, -wide - 0.5, -0.35], size: [glass + 0.5 - west, 2 * wide + 1, ridge + crown + 0.9], rough, wraps: false, from: [2.5, 1.5, 1.6],
    beyond: (x, y0, z) => { const y = Math.abs(y0); return x < -glass ? (y0 > 0 ? y > narrow + 0.3 : y > (Math.abs(x - mid) < 1.3 ? narrow + 2 * thick + 0.03 : narrow + 0.03)) || z > 4.6 : out(x, y) > 0.03; },
  };
};
/** The cloister with its garden and slype, about the middle of the garden. The sky over the garden counts as air. */
export const walkField = ({ cloister: k, chapter: h }: Plan, rough = 0.15): Field => {
  const out = k.half + k.wide + 0.5, end = k.slype[1] - k.y + 2 * h.thick, [over, slope] = overRoof(k);
  return {
    lo: [-out, -out, -0.35], size: [2 * out, out + end + 0.3, k.back + 0.75], rough, wraps: false, from: [3, 3, 1.6],
    beyond: (x, y, z) => (slope > 0 && Math.max(Math.abs(x), Math.abs(y)) > k.half - k.thick - 0.5 && z > over - 0.02 + slope * (Math.max(Math.abs(x), Math.abs(y)) - k.half + k.thick)) || x < -out + 0.22 || x > out - 0.22 || y < -out + 0.22 || (y > out - 0.22 && (x > -k.half + 0.25 || y > end + 0.03 || z > k.ridge + 0.4)),
  };
};
/** The Lady chapel and its passage, from the middle of the foot of its west wall. */
export const ladyField = ({ half, deep, long, passage, thick, narrow, ridge, door, reach }: Plan['lady'], rough = 0.15): Field => {
  const west = passage[0] - 2 * thick, out = half + deep;
  return {
    lo: [-out - 0.4, west, -0.35], size: [2 * out + 0.8, long + deep + 0.4 - west, ridge + 0.9], rough, wraps: false, from: [0.5, 2.5, 1.6],
    beyond: (x, y, z) => { const ax = Math.abs(x); return y < -0.62 ? ax > (y < passage[0] ? door.a + reach : narrow + 0.3) || z > 4.7 : // the far half of the first doorway belongs to the church, and is not here to close it
      ax > out + 0.03 || y > long + deep + 0.03; },
  };
};
/** The materials that `COLOUR` in flood.wgsl knows: the first seven as they are, then oak and grass. The rest pass for one of these. */
const OAK = 7, GRASS = 8, kindOf = (m: number) => (m === M.incised ? M.ashlar : m === M.timber || m === M.tile ? M.floor : m === M.limned ? M.dressed : m === M.oak || m === M.starred ? OAK : m === M.garth ? GRASS : m === M.lead || m === M.leaded ? M.floor : Math.min(m, M.alabaster));
/** The triangles of a piece as plain numbers, which can be sent from one worker to another. `mats` has one for each triangle. */
export interface Shell { points: Float32Array<ArrayBuffer>; index: Uint32Array<ArrayBuffer>; mats: Uint8Array<ArrayBuffer> }
/** Part of the building, with the triangles to use and where it is moved to. */
export interface Piece { b: Builder | Shell; index?: ArrayLike<number>; move?: (v: P3) => P3 }

/** Several meshes as one shell, without what is `alone`. */
export function shellOf(parts: { b: Builder; index?: ArrayLike<number> }[]): Shell {
  const points: number[] = [], index: number[] = [], mats: number[] = [];
  for (const { b, index: list = b.index } of parts) {
    const place = new Int32Array(b.verts.length).fill(-1);
    for (let t = 0; t < list.length; t += 3) { if (b.verts[list[t]].alone) continue; mats.push(b.mats[list[t]]); for (let k = 0; k < 3; k++) { const i = list[t + k]; if (place[i] < 0) { place[i] = points.length / 3; const { p } = b.verts[i]; points.push(p[0], p[1], p[2]); } index.push(place[i]); } }
  }
  return { points: Float32Array.from(points), index: Uint32Array.from(index), mats: Uint8Array.from(mats) };
}
/** The box of a field in whole voxels, before anything is marked in it. */
export function gridOf({ lo, size, rough }: Field): Pick<Voxels, 'dims' | 'voxel' | 'lo' | 'size'> { const dims = size.map((s) => Math.round(s / rough)) as P3; return { dims, voxel: size.map((s, i) => s / dims[i]) as P3, lo, size }; }

export function voxelise(field: Field, parts: Piece[]): Voxels {
  const { rough, wraps, from, beyond } = field, { dims, voxel, lo, size } = gridOf(field), [nx, ny, nz] = dims, cells = new Uint32Array(nx * ny * nz), step = rough * 0.6, [vx, vy, vz] = voxel, [x0, y0, z0] = lo, x1 = x0 + size[0], y1 = y0 + size[1], z1 = z0 + size[2];
  for (const { b, index, move } of parts) {
    const s = b instanceof Builder ? shellOf([{ b, index }]) : b, at = move ? new Float32Array(s.points.length) : s.points;
    if (move) for (let i = 0; i < at.length; i += 3) at.set(move([s.points[i], s.points[i + 1], s.points[i + 2]]), i);
    for (let t = 0; t < s.index.length; t += 3) {
      const A = s.index[t] * 3, B = s.index[t + 1] * 3, C = s.index[t + 2] * 3, ax = at[A], ay = at[A + 1], az = at[A + 2], bx = at[B] - ax, by = at[B + 1] - ay, bz = at[B + 2] - az, cx = at[C] - ax, cy = at[C + 1] - ay, cz = at[C + 2] - az;
      if (ax + Math.max(0, bx, cx) < x0 || ax + Math.min(0, bx, cx) > x1 || az + Math.max(0, bz, cz) < z0 || az + Math.min(0, bz, cz) > z1 || (!wraps && (ay + Math.max(0, by, cy) < y0 || ay + Math.min(0, by, cy) > y1))) continue;
      // Rows of points along the longest side.
      const kind = kindOf(s.mats[t / 3]) + 1, n1 = Math.max(1, Math.ceil(Math.sqrt(Math.max(bx * bx + by * by + bz * bz, cx * cx + cy * cy + cz * cz)) / step)), n2 = Math.ceil(Math.sqrt((cx - bx) ** 2 + (cy - by) ** 2 + (cz - bz) ** 2) / step);
      for (let i = 0; i <= n1; i++) {
        const f = i / n1, w = Math.max(1, Math.ceil(n2 * f));
        for (let j = 0; j <= w; j++) {
          const e = (f * j) / w, d = f - e, I = Math.floor((ax + bx * d + cx * e - x0) / vx), K = Math.floor((az + bz * d + cz * e - z0) / vz); let J = Math.floor((ay + by * d + cy * e - y0) / vy);
          if (wraps) J = ((J % ny) + ny) % ny;
          if (I >= 0 && J >= 0 && K >= 0 && I < nx && J < ny && K < nz) cells[I + nx * (J + ny * K)] = kind;
        }
      }
    }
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
  // A few voxels shut in between a broad rib and the web beside it are air as well. Taken for the inside of the stone, they leave a black smudge.
  if (!wraps) for (let c = nx * ny; c < cells.length - nx * ny; c++) {
    if (cells[c]) continue;
    const pocket = [c];
    for (let n = 0; n < pocket.length && pocket.length <= 4; n++) for (const d of [1, -1, nx, -nx, nx * ny, -nx * ny]) { const q = pocket[n] + d; if (cells[q] === 0 && !pocket.includes(q)) pocket.push(q); }
    if (pocket.length <= 4) for (const q of pocket) cells[q] = AIR;
  }
  // A surface voxel beside air counts as air too, so that light just off a wall is not taken for the inside of it.
  const near = [1, -1, nx * ny, -nx * ny], edge: number[] = [];
  for (let c = nx * ny; c < cells.length - nx * ny; c++) if (cells[c] && cells[c] < AIR && near.some((d) => cells[c + d] === AIR)) edge.push(c);
  for (const c of edge) cells[c] |= AIR;
  return { dims, voxel, lo, size, cells, air: air * voxel[0] * voxel[1] * voxel[2] };
}
export const isStone = (c: number) => (c & 255) !== 0 && (c & 255) !== M.blocker + 1;
