/** Turned stone: shaft, ring and slab, as meshes in the format of `bake.wgsl` (position, packed normal and material). */
import type { Capital, V3 } from './capital';

export interface Mesh { vertices: Float32Array<ArrayBuffer>; index: Uint32Array<ArrayBuffer> }
/** Carved limestone (0) comes from `bake.wgsl`; turned and dressed stone is smoother. */
export const MARBLE = 1, DRESSED = 2;

/** Two 15-bit octahedral coordinates and a 2-bit material, as an integer. */
export function packNormal([x, y, z]: V3, material: number): number {
  const s = Math.abs(x) + Math.abs(y) + Math.abs(z);
  let a = x / s, b = y / s;
  if (z < 0) [a, b] = [(1 - Math.abs(b)) * (a >= 0 ? 1 : -1), (1 - Math.abs(a)) * (b >= 0 ? 1 : -1)];
  const q = (k: number) => Math.round((k * 0.5 + 0.5) * 32767);
  return (q(a) | (q(b) << 15) | (material << 30)) >>> 0;
}

type P2 = [number, number];
export function turnedParts(c: Capital): Mesh {
  // Written as integers, because some packed normals are not numbers when read as floats.
  const v: number[] = [], bits: number[] = [], index: number[] = [];
  const revolve = (profile: P2[], z0: number, sides: number, material: number, crease = 0.6) => {
    const around = sides ? sides * 2 : 144;
    // Each stretch between two creases gets its own vertices, so that arrises stay sharp.
    const segs = profile.slice(1).map((q, i) => { const p = profile[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l] as P2; });
    const rows: { p: P2; n: P2; cut: boolean }[] = [];
    segs.forEach((n, i) => {
      const before = segs[i - 1], after = segs[i + 1], soft = (m?: P2) => m && m[0] * n[0] + m[1] * n[1] > crease;
      const mean = (m: P2): P2 => { const s: P2 = [m[0] + n[0], m[1] + n[1]], l = Math.hypot(...s); return [s[0] / l, s[1] / l]; };
      if (!soft(before)) rows.push({ p: profile[i], n, cut: true });
      rows.push({ p: profile[i + 1], n: soft(after) ? mean(after) : n, cut: false });
    });
    for (let s = 0; s < (sides || 1); s++) {
      const n0 = sides ? 2 : around + 1, first = v.length / 3;
      for (const { p, n } of rows) for (let j = 0; j < n0; j++) {
        const a = sides ? ((s + j - 0.5) / sides) * 2 * Math.PI : (j / around) * 2 * Math.PI, face = sides ? (s / sides) * 2 * Math.PI : a;
        const r = sides ? p[0] / Math.cos(Math.PI / sides) : p[0];
        v.push(Math.cos(a) * r, Math.sin(a) * r, z0 + p[1]);
        bits.push(packNormal([Math.cos(face) * n[0], Math.sin(face) * n[0], n[1]], material));
      }
      for (let i = 1; i < rows.length; i++) if (!rows[i].cut) for (let j = 0; j < n0 - 1; j++) {
        const a = first + (i - 1) * n0 + j, b = first + i * n0 + j;
        index.push(a, a + 1, b + 1, a, b + 1, b);
      }
    }
  };
  revolve([[0.09, -1.6], [0.09, -0.021]], 0, 0, c.marble ? MARBLE : DRESSED);
  const ring: P2[] = [[0.09, -0.021]];
  for (let i = 0; i <= 20; i++) { const a = -Math.PI * 0.6 + (i / 20) * Math.PI * 1.15; ring.push([0.1 + Math.cos(a) * 0.0135, -0.008 + Math.sin(a) * 0.0135]); }
  revolve(ring, 0, 0, DRESSED);
  revolve(c.slab.profile, c.bell.h, c.slab.sides, DRESSED);
  const vertices = new Float32Array((v.length / 3) * 4), raw = new Uint32Array(vertices.buffer);
  for (let i = 0; i < bits.length; i++) { vertices.set([v[i * 3], v[i * 3 + 1], v[i * 3 + 2]], i * 4); raw[i * 4 + 3] = bits[i]; }
  return { vertices, index: Uint32Array.from(index) };
}
