import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/capital';
import { buildBay, buildNaveEnd } from '../src/nave/build';
import { buildCrossing, buildFree, buildJunction } from '../src/nave/cross';
import { armAt, bayAt, CELLS, cellOf, layout, MIDDLE, PLACES } from '../src/nave/layout';
import { planOf } from '../src/nave/plan';

const salts = ['wells', ...Array.from({ length: 11 }, (_, i) => `salt ${i}`)], plans = salts.map((s) => ({ s, p: planOf(s) }));

describe('layout', () => {
  it('finds every part by the cell it stands in, and has room for them all', () => {
    for (const { s, p } of plans) {
      const parts = layout(p); expect(parts.length, s).toBeLessThanOrEqual(PLACES);
      for (const q of parts) { expect(q.cell, `${s} ${q.address}`).toBeLessThan(CELLS); if (!['end', 'gable'].includes(q.kind)) expect(cellOf(p, ...q.at), `${s} ${q.address}`).toBe(q.cell); }
      expect(cellOf(p, 0, bayAt(p, p.reach) + p.bay / 2 - 0.1)).toBe(10); expect(cellOf(p, 0, bayAt(p, p.reach + 1) - p.bay / 2 + 0.1)).toBe(11); expect(cellOf(p, armAt(p, 1), p.cross.y)).toBe(MIDDLE + 1);
    }
  });
  it('gives every part a box that holds it', () => {
    for (const { s, p } of plans.slice(0, 5)) {
      const c0 = p.arms.crossing, made = { bay: buildBay(p).stone, quire: buildBay(p.arms.quire).stone, junction: buildJunction(c0).stone, free: buildFree(c0).stone, crossing: buildCrossing(c0).stone, west: buildNaveEnd(p).stone, east: buildNaveEnd(p.arms.quire).stone };
      for (const q of layout(p)) {
        const b = made[q.mesh as keyof typeof made]; if (!b) continue;
        const c = [1, 0, -1, 0][q.quarters], n = [0, 1, 0, -1][q.quarters], [lo, hi] = q.box, inside = (x: number, k: number) => x > lo[k] - 0.02 && x < hi[k] + 0.02;
        // The backs of the end walls are never seen.
        for (const { p: v } of b.verts) { const at: V3 = [c * v[0] - n * v[1] + q.at[0], n * v[0] + c * v[1] + q.at[1], v[2]]; if (q.kind !== 'end' && !(inside(at[0], 0) && inside(at[1], 1) && at[2] < hi[2] + 0.35)) throw new Error(`${s} ${q.address}: ${at} outside ${lo} to ${hi}`); }
      }
    }
  }, 60000);
});
