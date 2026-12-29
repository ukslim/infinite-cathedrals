import { describe, expect, it } from 'vitest';
import { Builder, cross, M, sub, type Arch } from '../src/geometry/mesh';
import { chevron, cushion } from '../src/nave/parts';

/** Triangles are turned to agree with their normals, so where those are badly wrong a triangle faces inwards and leaves a hole. */
const torn = (b: Builder) => { let n = 0; for (let k = 0; k < b.index.length; k += 3) { const [p, q, r] = [0, 1, 2].map((i) => b.verts[b.index[k + i]]), f = cross(sub(q.p, p.p), sub(r.p, p.p)), l = Math.hypot(...f); if (l > 1e-7 && Math.min(...[p, q, r].map((v) => (v.n[0] * f[0] + v.n[1] * f[1] + v.n[2] * f[2]) / l)) < -0.05) n++; } return n; };

describe('ornament', () => {
  it('has no torn capitals', () => { for (const cones of [0, 4, 5, 6]) for (const half of [1.05, 1.42]) { const b = new Builder(); cushion(b, [0, 0, 0], 1, half, 0.5, M.dressed, cones); expect(torn(b), `${cones} cones, ${half}`).toBe(0); } });
  it('keeps zigzags inside their limit, and facing the room', () => {
    const b = new Builder(), arch: Arch = { a: 2, r: 2, spring: 5 }; chevron(b, arch, 0, 0, 0.6, 0.17, 0.044, 3, 2.7);
    for (const v of b.verts) { expect(Math.abs(v.p[1])).toBeLessThanOrEqual(2.7); expect(v.p[0]).toBeLessThan(0.01); expect(v.n[0]).toBeLessThanOrEqual(0); }
  });
});
