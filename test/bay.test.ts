import { describe, expect, it } from 'vitest';
import { box, circle, join, trace } from '../src/geometry/profile';
import { heightAt, M } from '../src/geometry/mesh';
import { planOf } from '../src/nave/plan';
import { buildBay, eyeOf } from '../src/nave/build';
import { OUTER } from '../src/nave/profiles';

describe('profiles', () => {
  it('trace a circle closely, with outward normals', () => {
    const pts = trace(circle(0, 0, 0.05), -0.1, -0.1, 0.1, 0.1).flat();
    expect(pts.length).toBeGreaterThan(12);
    for (const q of pts) { expect(Math.hypot(...q.p)).toBeCloseTo(0.05, 4); expect(q.n[0] * q.p[0] + q.n[1] * q.p[1]).toBeGreaterThan(0.049); expect(q.open).toBeGreaterThan(0.95); }
  });
  it('end flush with the wall, leaving no gap beside an arch', () => {
    for (const s of ['wells', 'salt 3']) {
      const p = planOf(s), b = buildBay(p).stone, edge = p.arcade.a + OUTER, near = b.verts.filter((v, i) => b.mats[i] === M.dressed && Math.abs(v.p[2] - p.arcade.spring) < 1e-6 && Math.abs(v.p[1] - edge) < 0.002 && v.p[0] > 0 && v.p[0] < 7);
      const x = near.map((v) => v.p[0]);
      for (const face of [p.wall.nave, p.wall.aisle]) expect(Math.min(...x.map((q) => Math.abs(q - face))), s).toBeLessThan(0.0015);
    }
  });
  it('split at an arris, and find a groove dark', () => {
    const groove = trace(join(box(-1, -1, -0.02, 0), box(0.02, -1, 1, 0), box(-1, -1, 1, -0.1)), -0.2, -0.2, 0.2, 0.1);
    expect(groove.length).toBe(5);
    const bottom = groove.flat().filter((q) => q.p[1] < -0.09).map((q) => q.open);
    expect(Math.min(...bottom)).toBeLessThan(0.45);
  });
});

describe('bay', () => {
  it('is sound for many salts', () => {
    for (let i = 0; i < 12; i++) {
      const plan = planOf(`salt ${i}`), t = performance.now(), b = buildBay(plan), eye = eyeOf(plan), s = `salt ${i}`;
      if (!i) console.log(`${(performance.now() - t).toFixed(0)} ms, ${b.stone.index.length / 3} triangles, ${b.sites.length} carvings`);
      expect(eye.r, s).toBeGreaterThan(0.15);
      for (const v of b.stone.verts) if (!v.p.every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.02 || !(v.open >= 0 && v.open <= 1)) throw new Error(`${s}: bad vertex ${JSON.stringify(v)}`);
      // The strings, arches and vaults must stack up without running into each other.
      expect(plan.strings[1], s).toBeLessThan(plan.vault.spring + 0.2);
      expect(plan.clerestory.arch.spring, s).toBeLessThan(plan.vault.along - 1.5);
      // No window may rise into the curve of the vault beside it.
      const c = plan.clerestory, a = plan.bay / 2, rise = plan.vault.along - plan.vault.spring, r = (a * a + rise * rise) / (2 * a), vaultAt = (y: number) => plan.vault.spring + Math.sqrt(r * r - (r - (a - y)) ** 2);
      for (let k = 0; k < c.lights; k++) { const mid = (k - (c.lights - 1) / 2) * c.gap, arch = { ...c.arch, spring: c.arch.spring + (c.lights === 3 && k === 1 ? c.taller : 0) }; for (let y = -1; y <= 1; y += 0.1) { const at = y * (c.arch.a + 0.25); expect(heightAt(arch, at, 0.25), `${s} light ${k}`).toBeLessThan(vaultAt(Math.abs(mid + at)) + 0.02); } }
      expect(b.stone.mats.filter((m) => m === M.floor).length).toBeGreaterThan(0);
    }
  });
  it('can be sorted into blocks that together are the whole of it, each inside its box', () => {
    const { stone } = buildBay(planOf('wells')), sorted = stone.blocks([0, 0.008]), key = (list: ArrayLike<number>) => { const k: string[] = []; for (let i = 0; i < list.length; i += 3) k.push(`${list[i]},${list[i + 1]},${list[i + 2]}`); return k.sort().join(' '); };
    sorted.levels.forEach((l, i) => {
      expect(key(sorted.index.subarray(l.first, l.first + l.count)) === key(i ? stone.coarse(0.008) : stone.index)).toBe(true);
      expect(sorted.blocks.reduce((n, b) => n + b.levels[i].count, 0)).toBe(l.count);
      for (const { box: [lo, hi], levels } of sorted.blocks) for (let k = levels[i].first; k < levels[i].first + levels[i].count; k++) if (stone.verts[sorted.index[k]].p.some((x, a) => x < lo[a] - 1e-9 || x > hi[a] + 1e-9)) throw new Error('outside its box');
    });
  });
  it('depends only on the salt', () => {
    expect(buildBay(planOf('a')).stone.pack().index.length).toBe(buildBay(planOf('a')).stone.pack().index.length);
    expect(new Uint8Array(buildBay(planOf('a')).stone.pack().vertices)).toEqual(new Uint8Array(buildBay(planOf('a')).stone.pack().vertices));
  });
});

describe('light volume', () => {
  it('is sealed: the air of a bay stays inside its walls, and reaches the aisles', async () => {
    const { bayField, voxelise } = await import('../src/nave/voxels');
    for (const s of ['salt 1', 'salt 2', 'wells']) {
      const plan = planOf(s), b = buildBay(plan), v = voxelise(bayField(plan, 0.1), [{ b: b.stone }, { b: b.blockers }]);
      const at = (x: number, y: number, z: number) => v.cells[Math.floor((x - v.lo[0]) / v.voxel[0]) + v.dims[0] * (Math.floor((y - v.lo[1]) / v.voxel[1]) + v.dims[1] * Math.floor((z - v.lo[2]) / v.voxel[2]))] & 256;
      const seen = [[0, 0, 15], [9, 0, 2], [-9, 0, 2], [5.1, 0, 3], [0, 0, 19]].map((q) => at(q[0], q[1], q[2]) > 0), hidden = [[0, 0, plan.vault.ridge + 0.6], [9, 0, 12], [-9, 0, 12], [plan.pier.x, plan.bay / 2 - 0.06, 2], [12.4, 0, 1]].map((q) => at(q[0], q[1], q[2]) > 0);
      expect(seen, s).toEqual([true, true, true, true, true]);
      expect(hidden, s).toEqual([false, false, false, false, false]);
    }
  });
});
