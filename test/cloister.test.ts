import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/capital';
import { Builder, cross, dot, sub } from '../src/geometry/mesh';
import { buildCorner, buildGarth, buildSlype, buildWalk, buildWalkPier, shutGate } from '../src/nave/cloister';
import { layout, type MeshName } from '../src/nave/layout';
import { outArm, outBay, outGable, outHouse, outTower, outWest } from '../src/nave/outside';
import { planOf } from '../src/nave/plan';
import { Sight } from '../src/nave/sight';
import { voxelise, walkField } from '../src/nave/voxels';

const plans = ['wells', 'york', 'lincoln', 'ely', '1', '2', '3', '4', '5', '7', '8', '11', '12'].map((s) => ({ s, p: planOf(s) }));
/** One of each style and vault. */
const kinds = [...new Map(plans.map((q) => [`${q.p.cloister.style} ${q.p.cloister.vault}`, q])).values()];
const sound = (b: Builder) => {
  let bad = 0; for (const v of b.verts) if (![...v.p, ...v.n].every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.02) bad++;
  for (let i = 0; i < b.index.length; i += 3) { const [x, y, z] = [0, 1, 2].map((k) => b.verts[b.index[i + k]]), n = cross(sub(y.p, x.p), sub(z.p, x.p)); if (dot(n, x.n) + dot(n, y.n) + dot(n, z.n) < 0) bad++; }
  return bad;
};
const moved = (q: { quarters: number; at: [number, number] }) => { const c = [1, 0, -1, 0][q.quarters], s = [0, 1, 0, -1][q.quarters]; return ([x, y, z]: V3): V3 => [c * x - s * y + q.at[0], s * x + c * y + q.at[1], z]; };

describe('cloister', () => {
  it('comes with every kind of vault', () => { expect(kinds.map(({ p }) => p.cloister.vault).sort()).toEqual(['fan', 'four', 'net', 'star']); });
  it('stands clear of the church and the chapter house', () => { for (const { s, p } of plans) { const k = p.cloister, h = p.chapter; expect(k.x - k.half - k.wide - 0.5, s).toBeGreaterThan(p.cross.gable - 0.5); expect(k.slype[1], s).toBeCloseTo(h.y - h.narrow - 2 * h.thick, 5); expect(k.y + k.half + k.wide + 0.5, s).toBeLessThan(h.y - h.corner - 1.2); } });
  it.each(kinds.map((q) => [q.s, q] as const))('is sound in every triangle, keeps the weather out, and lets light in: %s', (_, { s, p }) => {
    const k = p.cloister, made: Partial<Record<MeshName, { stone: Builder; blockers: Builder }>> = { walk: buildWalk(p), walkDoor: buildWalk(p, true), walkPier: buildWalkPier(p), corner: buildCorner(p), gate: buildCorner(p, true), slype: buildSlype(p), garth: buildGarth(p) }, parts = layout(p).filter((q) => q.kind === 'walk');
    for (const [name, b] of Object.entries(made)) expect(sound(b.stone), `${s} ${name}`).toBe(0);
    for (const q of parts) { const move = moved(q), [lo, hi] = q.box; for (const v of made[q.mesh]!.stone.verts) { const at = move(v.p); if (at.some((x, i) => x < lo[i] - 0.02 || x > hi[i] + 0.02) && at[2] > -0.2) throw new Error(`${s} ${q.address}: ${at} outside ${lo} to ${hi}`); } }
    const about = (q: Parameters<typeof moved>[0]) => { const move = moved(q); return (v: V3): V3 => { const [x, y, z] = move(v); return [x - k.x, y - k.y, z]; }; };
    const plain = Object.fromEntries(Object.entries(made).map(([n, b]) => [n, b.stone.coarse(0.008)]));
    const v = voxelise(walkField(p), parts.flatMap((q) => [{ b: made[q.mesh]!.stone, index: plain[q.mesh], move: about(q) }, { b: made[q.mesh]!.blockers, move: about(q) }]).concat([{ b: shutGate(p), index: shutGate(p).index, move: ([x, y, z]) => [k.mid - k.x + x, k.slype[1] - k.y + y, z] }]));
    const at = ([x, y, z]: V3) => (v.cells[Math.floor((x - v.lo[0]) / v.voxel[0]) + v.dims[0] * (Math.floor((y - v.lo[1]) / v.voxel[1]) + v.dims[1] * Math.floor((z - v.lo[2]) / v.voxel[2]))] & 256) > 0, w = k.half + k.wide / 2, slype = (k.slype[0] + k.slype[1]) / 2 - k.y;
    expect([[w, 0, 2], [-w, 0, 2], [0, w, 2], [0, -w, 2], [-w, w, 2], [w, -w, 2], [-w, slype, 2], [k.mid - k.x, k.slype[1] - k.y + 0.3, 1], [5, 5, 6]].map((q) => at(q as V3)), s).toEqual(Array(9).fill(true));
    expect([[w, 0, k.ridge + 0.4], [0, w, k.ridge + 0.4], [-w, slype, k.ridge + 0.4], [k.half + k.wide + 0.42, 3, 2], [-w - k.wide / 2 - 0.42, slype, 2], [k.mid - k.x, k.slype[1] - k.y + 0.75, 1]].map((q) => at(q as V3)), s).toEqual(Array(6).fill(false));
  }, 40000);
  it.each(plans.slice(0, 6).map((q) => [q.s, q] as const))('shows a church over its roofs that is sound and stays within its boxes: %s', (_, { s, p }) => {
    const c = p.arms.crossing, made: Partial<Record<MeshName, Builder>> = { outBay: outBay(p), outWest: outWest(p), outArm: outArm(c), outJoin: outArm(c, c.cross.ends[1] - c.cross.ends[0], true), outGable: outGable(c), outTower: outTower(c), outHouse: outHouse(p) };
    for (const [name, b] of Object.entries(made)) expect(sound(b), `${s} ${name}`).toBe(0);
    for (const q of layout(p)) { const b = made[q.mesh]; if (!b) continue; const move = moved(q), [lo, hi] = q.box; for (const v of b.verts) { const at = move(v.p); if (at.some((x, i) => x < lo[i] - 0.02 || x > hi[i] + 0.02)) throw new Error(`${s} ${q.address}: ${at} outside ${lo} to ${hi}`); } }
  }, 40000);
  it('is seen only through its doorway, and shows the rest of the building only through the same', () => {
    for (const { s, p } of plans) {
      const k = p.cloister, h = p.chapter, look = (x: number, y: number, yaw: number) => { const a = (yaw * Math.PI) / 180, sy = Math.sin(a), cy = Math.cos(a); return new Sight({ at: [x, y, 1.65], right: [cy, -sy, 0], up: [0, 0, 1], back: [-sy, -cy, 0], tanX: 0.6, tanY: 0.45 }, p); };
      const garden = look(k.x, k.y - 4, 0); expect([garden.inWalk, garden.inside, garden.rooms.walk.length, garden.rooms.nave.length], s).toEqual([true, false, 1, 0]);
      const slype = look(k.mid, k.slype[0], 0); expect([slype.inWalk, slype.rooms.chapter.length], s).toEqual([true, 1]); expect(look(k.mid, k.slype[0], 180).rooms.chapter.length, s).toBe(0);
      const passage = look(k.mid, h.y + 0.3, 180); expect([passage.inside, passage.inWalk, passage.rooms.walk.length], s).toEqual([true, false, 1]);
      expect(look(0, 0, 0).rooms.walk.length + look(0, 0, 90).rooms.walk.length + look(h.x, h.y, 90).rooms.walk.length, s).toBe(0);
      const door = look(p.cross.gable - 1, h.y + 0.5, 110); expect(door.rooms.outside.length, s).toBe(0); expect(garden.rooms.outside.length, s).toBe(1);
    }
  });
});
