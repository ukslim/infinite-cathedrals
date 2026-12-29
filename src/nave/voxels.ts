/** Marks which voxels of one bay hold stone, and which are open air that a visitor could reach. */
import { M, type Builder } from '../geometry/mesh';
import type { Plan } from './plan';

export interface Voxels { dims: [number, number, number]; voxel: [number, number, number]; lo: [number, number, number]; size: [number, number, number]; cells: Uint32Array<ArrayBuffer>; air: number }

export function voxelise(p: Plan, parts: Builder[], rough = 0.085): Voxels {
  const lo: [number, number, number] = [-12.6, -p.bay / 2, -0.35], size: [number, number, number] = [25.2, p.bay, p.vault.ridge + 0.9], dims = size.map((s) => Math.round(s / rough)) as [number, number, number];
  const voxel = size.map((s, i) => s / dims[i]) as [number, number, number], [nx, ny, nz] = dims, cells = new Uint32Array(nx * ny * nz), step = rough * 0.6;
  const mark = (x: number, y: number, z: number, m: number) => {
    const i = Math.floor((x - lo[0]) / voxel[0]), k = Math.floor((z - lo[2]) / voxel[2]);
    if (i < 0 || k < 0 || i >= nx || k >= nz) return;
    const j = ((Math.floor((y - lo[1]) / voxel[1]) % ny) + ny) % ny;
    cells[i + nx * (j + ny * k)] = m + 1;
  };
  for (const b of parts) for (let t = 0; t < b.index.length; t += 3) {
    const a = b.verts[b.index[t]].p, q = b.verts[b.index[t + 1]].p, r = b.verts[b.index[t + 2]].p, m = b.mats[b.index[t]];
    // Rows of points along the longest side.
    const side = (u: number[], v: number[]) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]), n1 = Math.max(1, Math.ceil(Math.max(side(a, q), side(a, r)) / step)), n2 = Math.ceil(side(q, r) / step);
    for (let i = 0; i <= n1; i++) { const s = i / n1, w = Math.max(1, Math.ceil(n2 * s)); for (let j = 0; j <= w; j++) { const e = (s * j) / w, d = s - e; mark(a[0] + (q[0] - a[0]) * d + (r[0] - a[0]) * e, a[1] + (q[1] - a[1]) * d + (r[1] - a[1]) * e, a[2] + (q[2] - a[2]) * d + (r[2] - a[2]) * e, m); } }
  }
  // Air: everything that can be reached from the middle of the nave without crossing stone or glass.
  const AIR = 256, beyond = (i: number, k: number) => { const x = Math.abs(lo[0] + (i + 0.5) * voxel[0]), z = lo[2] + (k + 0.5) * voxel[2]; return x > p.aisle.glass + 0.03 || (z > p.strings[1] + 0.1 && x > p.clerestory.glass + 0.03); };
  const stack: number[] = [], visit = (i: number, j: number, k: number) => { if (i < 0 || k < 0 || i >= nx || k >= nz) return; const c = i + nx * (((j + ny) % ny) + ny * k); if (cells[c] || beyond(i, k)) return; cells[c] = AIR; stack.push(c); };
  visit(nx >> 1, ny >> 1, Math.floor((1.6 - lo[2]) / voxel[2]));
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
