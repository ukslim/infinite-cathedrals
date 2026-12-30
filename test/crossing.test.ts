import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/capital';
import { Builder } from '../src/geometry/mesh';
import { halfDoorway, shutDoorway } from '../src/nave/chapter';
import { type Bay, buildBay, buildEnd, gableOf } from '../src/nave/build';
import { buildCrossing, buildFree, buildJunction } from '../src/nave/cross';
import { layout } from '../src/nave/layout';
import { buildScreen } from '../src/nave/screen';
import { planOf } from '../src/nave/plan';
import { crossField, voxelise } from '../src/nave/voxels';

const salts = ['wells', ...Array.from({ length: 11 }, (_, i) => `salt ${i}`)], plans = salts.map((s) => ({ s, p: planOf(s) }));

describe('crossing', () => {
  it('is sealed: its air reaches the tower, the transept and the aisles, and stays inside', () => {
    for (const { s, p } of plans.slice(0, 4)) {
      const c = p.cross, parts = layout(p).filter((q) => q.kind !== 'chapter' && q.at[0] >= 0 && Math.abs(q.at[1] - c.y) < c.half + p.bay && q.mesh !== 'sisters' && q.kind !== 'end'), c0 = p.arms.crossing, made = { gable: { stone: buildEnd(c0, gableOf(c0, 'south'), p.wall.nave, 5.6, 8, { arch: p.chapter.door, reach: p.chapter.reach, thick: p.chapter.thick, sides: halfDoorway(p.chapter, -1) }), blockers: new Builder() }, bay: buildBay(p), quire: buildBay(p.arms.quire), junction: buildJunction(c0), free: buildFree(c0), crossing: buildCrossing(c0), screen: buildScreen(c0) };
      const v = voxelise(crossField(p, 0.15), parts.flatMap((q) => { const m = made[q.mesh as keyof typeof made] as Bay | undefined, cos = [1, 0, -1, 0][q.quarters], sin = [0, 1, 0, -1][q.quarters], move = (w: V3): V3 => [cos * w[0] - sin * w[1] + q.at[0], sin * w[0] + cos * w[1] + q.at[1] - c.y, w[2]]; return !m ? [] : [{ b: m.stone, index: m.stone.coarse(0.008), move }, { b: m.blockers, move }]; }).concat([{ b: shutDoorway(p) }] as never[]));
      const at = (x: number, y: number, z: number) => (v.cells[Math.floor((x - v.lo[0]) / v.voxel[0]) + v.dims[0] * (Math.floor((y - v.lo[1]) / v.voxel[1]) + v.dims[1] * Math.floor((z - v.lo[2]) / v.voxel[2]))] & 256) > 0, far = c.gable - 2;
      expect([[1, 1, 30], [1, 1, 15], [far, 1, 5], [far, 1, 16], [9, 7.5, 3], [1, 7.5, 12]].map((q) => at(q[0], q[1], q[2])), s).toEqual([true, true, true, true, true, true]);
      expect([[1, 1, c.tower.ridge + 1.0], [far, 1, p.tall + 0.7], [far, 6.5, 3], [far, 7, 15], [8, 1, 24], [7, 7, 24], [9, 7.5, 12], [5.1, 5.1, 5]].map((q) => at(q[0], q[1], q[2])), s).toEqual([false, false, false, false, false, false, false, false]);
    }
  });
});
