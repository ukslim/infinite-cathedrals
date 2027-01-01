/** Soft lumps that run together, for beasts, hair and whatever else has no name for its surface. The result is a skin like a face's, so it can be worn down in the same way. */
import type { V3 } from '../capital';
import type { Skin } from './face';

/** A limb from one point to another, its thickness at each end. `press` flattens it along one axis; `cut` takes it away instead. */
export interface Lump { a: V3; b: V3; ra: number; rb: number; /** How far it runs into what is there already. */ soft?: number; cut?: boolean }
const clamp = (t: number) => Math.min(1, Math.max(0, t));
function near(l: Lump, x: number, y: number, z: number) {
  const dx = l.b[0] - l.a[0], dy = l.b[1] - l.a[1], dz = l.b[2] - l.a[2], px = x - l.a[0], py = y - l.a[1], pz = z - l.a[2], t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz || 1)), ex = px - dx * t, ey = py - dy * t, ez = pz - dz * t;
  return Math.sqrt(ex * ex + ey * ey + ez * ez) - (l.ra + (l.rb - l.ra) * t);
}
/** A surface round the lumps, in squares about `step` across. `rough` adds to the distance: locks of hair, say. */
export function model(lumps: Lump[], step: number, rough?: (x: number, y: number, z: number, d: number) => number): Skin {
  const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity]; for (const l of lumps) if (!l.cut) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], l.a[c] - l.ra, l.b[c] - l.rb); hi[c] = Math.max(hi[c], l.a[c] + l.ra, l.b[c] + l.rb); }
  for (let c = 0; c < 3; c++) { lo[c] -= step * 2.5; hi[c] += step * 2.5; } const n = lo.map((v, c) => Math.ceil((hi[c] - v) / step) + 1), at = (i: number, j: number, k: number) => (i * n[1] + j) * n[2] + k, f = new Float32Array(n[0] * n[1] * n[2]);
  for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) {
    const x = lo[0] + i * step, y = lo[1] + j * step, z = lo[2] + k * step; let d = 1;
    for (const l of lumps) { const e = near(l, x, y, z), s = l.soft ?? 0.02; if (l.cut) { const h = Math.max(s - Math.abs(-e - d), 0) / s; d = Math.max(d, -e) + h * h * s * 0.25; } else { const h = Math.max(s - Math.abs(e - d), 0) / s; d = Math.min(d, e) - h * h * s * 0.25; } }
    f[at(i, j, k)] = rough && Math.abs(d) < step * 3 ? d + rough(x, y, z, d) : d;
  }
  // One point in every cell that the surface passes through, and a square across every edge that it cuts.
  const p: number[] = [], faces: number[] = [], id = new Int32Array(f.length).fill(-1);
  for (let i = 0; i < n[0] - 1; i++) for (let j = 0; j < n[1] - 1; j++) for (let k = 0; k < n[2] - 1; k++) {
    let m = 0, sx = 0, sy = 0, sz = 0; const v = (c: number) => f[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) if (!(a & bit)) { const b = a | bit, va = v(a), vb = v(b); if (va < 0 === vb < 0) continue; const t = va / (va - vb); m++; sx += (a & 1) + (bit === 1 ? t : 0); sy += ((a >> 1) & 1) + (bit === 2 ? t : 0); sz += (a >> 2) + (bit === 4 ? t : 0); }
    if (m) { id[at(i, j, k)] = p.length / 3; p.push(lo[0] + (i + sx / m) * step, lo[1] + (j + sy / m) * step, lo[2] + (k + sz / m) * step); }
  }
  for (let i = 1; i < n[0] - 1; i++) for (let j = 1; j < n[1] - 1; j++) for (let k = 1; k < n[2] - 1; k++) {
    const a = f[at(i, j, k)] < 0, square = (q: number[], out: boolean) => { if (q.every((v) => v >= 0)) faces.push(...(out ? q : q.reverse())); };
    if (a !== f[at(i + 1, j, k)] < 0) square([id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)]], a);
    if (a !== f[at(i, j + 1, k)] < 0) square([id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)]], a);
    if (a !== f[at(i, j, k + 1)] < 0) square([id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)]], a);
  }
  return { p: Float64Array.from(p), faces: Uint16Array.from(faces) };
}
