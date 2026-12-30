import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/capital';
import { Builder, cross, dot, sub } from '../src/geometry/mesh';
import { buildCentre, buildQuadrant, seatsOf } from '../src/nave/chapter';
import { SEATED } from '../src/nave/history';
import { layout, PLACES } from '../src/nave/layout';
import { planOf } from '../src/nave/plan';
import { chapterField, voxelise } from '../src/nave/voxels';
import { keepIn, piers } from '../src/nave/walk';
import { stream } from '../src/rng';

const salts = ['wells', ...Array.from({ length: 23 }, (_, i) => `salt ${i}`)], plans = salts.map((s) => ({ s, p: planOf(s) }));
/** One of each style, with and without a pier. */
const kinds = [...new Map(plans.map((q) => [`${q.p.chapter.style} ${q.p.chapter.pier}`, q])).values()];
const turned = (b: Builder, k: number): { b: Builder; move: (v: V3) => V3 } => { const c = [1, 0, -1, 0][k], s = [0, 1, 0, -1][k]; return { b, move: (v) => [c * v[0] - s * v[1], s * v[0] + c * v[1], v[2]] }; };

describe('chapter house', () => {
  it('comes in every style, with a pier and without', () => { expect(kinds.length).toBeGreaterThan(4); });
  it('has as many seats as its story says', () => { for (const { p } of plans) expect(7 * seatsOf(p.chapter, false).at.length + seatsOf(p.chapter, true).at.length).toBe(SEATED); });
  it('stands clear of the transept, and within the list of places', () => { for (const { s, p } of plans) { expect(p.chapter.x + p.chapter.passage[0], s).toBeCloseTo(p.cross.gable + 2 * p.chapter.thick, 5); expect(layout(p).length, s).toBeLessThanOrEqual(PLACES); } });
  it.each(kinds.map((q) => [q.s, q] as const))('is sealed, and sound in every triangle: %s', (_, { p }) => {
    const c = p.chapter, plain = buildQuadrant(p), door = buildQuadrant(p, true), middle = buildCentre(p), pieces = [0, 1, 3].map((k) => [plain, k] as const).concat([[door, 2], [middle, 0]]);
    for (const { stone: b } of [plain, door, middle]) {
      let bad = 0; for (const v of b.verts) if (![...v.p, ...v.n].every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.02) bad++;
      expect(bad).toBe(0);
      for (let i = 0; i < b.index.length; i += 3) { const [x, y, z] = [0, 1, 2].map((k) => b.verts[b.index[i + k]]), n = cross(sub(y.p, x.p), sub(z.p, x.p)); if (dot(n, x.n) + dot(n, y.n) + dot(n, z.n) < 0) bad++; }
      expect(bad).toBe(0);
    }
    const v = voxelise(chapterField(c, (c.passage[0] + c.passage[1]) / 2), pieces.flatMap(([m, k]) => [{ ...turned(m.stone, k), index: m.stone.coarse(0.008) }, turned(m.blockers, k)]));
    const at = ([x, y, z]: V3) => (v.cells[Math.floor((x - v.lo[0]) / v.voxel[0]) + v.dims[0] * (Math.floor((y - v.lo[1]) / v.voxel[1]) + v.dims[1] * Math.floor((z - v.lo[2]) / v.voxel[2]))] & 256) > 0, mid = (c.passage[0] + c.passage[1]) / 2;
    expect([[5, 1, 3], [-5, -2, 9], [0, 6, 2], [mid, 0, 1], [c.passage[0] - 0.4, 0, 1]].map((q) => at(q as V3))).toEqual([true, true, true, true, true]);
    expect([[1, 1, c.ridge + c.crown + 0.6], [mid, 3, 2], [mid, 0, 5.5], [-c.glass - 0.3, -3, 6], [c.glass + 0.3, 0, 7], [6.5, 6.5, 3], ...(c.pier ? [[0, 0, c.spring + 0.6]] : [])].map((q) => at(q as V3))).toEqual(Array(c.pier ? 7 : 6).fill(false));
    console.log(`${c.style}${c.pier ? '' : ', no pier'}: ${Math.round((plain.stone.index.length * 3 + door.stone.index.length + middle.stone.index.length) / 3e3)} thousand triangles, ${plain.sites.length * 3 + door.sites.length + middle.sites.length} carvings, air ${Math.round(v.air)} m³`);
  }, 40000);
  it('can be walked into from the transept, and round, and out only by its two doors', () => {
    for (const { s, p } of plans) {
      const c = p.chapter, round = piers(p), e: V3 = [p.cross.gable - 2, c.y + 0.3, 1.65];
      for (let i = 0; i < 200; i++) { e[0] += 0.05; keepIn(p, round, [], e); }
      expect(e[0], s).toBeGreaterThan(c.x - c.wall + 0.8);
      const g = stream(s, 'stroll');
      for (let i = 0; i < 300; i++) { const a = g.range(0, 6.3); for (let k = 0; k < 10; k++) { e[0] += Math.cos(a) * 0.3; e[1] += Math.sin(a) * 0.3; keepIn(p, round, [], e); }
        const x = e[0] - c.x, y = e[1] - c.y; if (y < -c.corner - 1 || (e[0] > p.cross.gable && e[0] < c.x - c.wall && y < -0.6)) { expect(e[1] < p.cloister.slype[1] || Math.abs(e[0] - p.cloister.mid) < c.door.a, s).toBe(true); } else if (e[0] > c.x - c.wall + 0.8) { expect(Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) * Math.SQRT1_2), s).toBeLessThan(c.wall - 0.5); if (c.pier) expect(Math.hypot(x, y)).toBeGreaterThan(1.1); } else if (e[0] > p.cross.gable) expect(Math.abs(y), s).toBeLessThan(0.7); }
    }
  });
});
