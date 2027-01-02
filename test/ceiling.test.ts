import { describe, expect, it } from 'vitest';
import { Builder, crownOf, M } from '../src/geometry/mesh';
import { angelsOf, carveAngel, PLAYING } from '../src/nave/angel';
import { buildBay } from '../src/nave/build';
import { buildFree, buildJunction } from '../src/nave/cross';
import { ARMS, historyOf } from '../src/nave/history';
import { planOf } from '../src/nave/plan';
import { bayField, voxelise } from '../src/nave/voxels';

const salts = Array.from({ length: 80 }, (_, i) => `roof ${i}`), made = salts.map((s) => [s, historyOf(s)] as const).filter(([, h]) => h.ceiling);
const one = (kind: 'barrel' | 'beams', painted?: boolean) => planOf(made.find(([, h]) => h.ceiling!.kind === kind && (painted === undefined || !!h.ceiling!.painted === painted))![0]);
describe('ceilings of oak', () => {
  it('are in some buildings and not in others, over an arm of their own time, and the history says so', () => {
    expect(made.length).toBeGreaterThan(15); expect(made.length).toBeLessThan(50);
    for (const [s, { ceiling: c, arms, events }] of made) {
      expect(c!.kind === 'barrel', s).toBe(c!.style === 'decorated'); const own = ARMS.filter((a) => arms[a].style === c!.style); expect(own.length, s).toBeGreaterThan(0); for (const a of own) expect(c!.year, s).toBeGreaterThan(arms[a].year);
      expect(events.filter((e) => e.see === 'ceiling').map((e) => e.year), s).toEqual(c!.painted ? [c!.year, c!.painted] : [c!.year]);
      const p = planOf(s); for (const a of ARMS) { const q = p.arms[a], oak = q.vault.kind === 'barrel' || q.vault.kind === 'beams'; expect(oak, s).toBe(q.style === c!.style); if (oak) { expect(q.vault.along, s).toBeGreaterThan(crownOf(q.clerestory.arch) + 0.8); expect(q.vault.ridge, s).toBeLessThan(22.6); expect(p.tall, s).toBeGreaterThanOrEqual(q.vault.ridge); } }
      expect(angelsOf(p).length > 0, s).toBe(c!.kind === 'beams');
    }
  });
  it('are whole, and keep the dark above them out', () => {
    for (const p of [one('barrel', true), one('barrel', false), one('beams')]) {
      const q = ARMS.map((a) => p.arms[a]).find((q) => q.style === p.history.ceiling!.style)!, t = performance.now(), b = buildBay(q); if (performance.now() - t > 1500) console.log('slow', performance.now() - t);
      for (const r of [b, buildFree(q), buildJunction(q)]) for (const v of r.stone.verts) if (!v.p.every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.02 || !(v.open >= 0 && v.open <= 1)) throw new Error(`bad vertex ${JSON.stringify(v)}`);
      const v = voxelise(bayField(q, 0.1), [{ b: b.stone }, { b: b.blockers }]), at = (x: number, y: number, z: number) => (v.cells[Math.floor((x - v.lo[0]) / v.voxel[0]) + v.dims[0] * (Math.floor((y - v.lo[1]) / v.voxel[1]) + v.dims[1] * Math.floor((z - v.lo[2]) / v.voxel[2]))] & 256) > 0, foot = q.vault.along;
      expect([at(0.6, 0.7, q.vault.ridge - 0.7), at(3.4, 0.7, foot - 0.3), at(-3.4, 0.7, foot - 0.3)]).toEqual([true, true, true]); expect([at(0.6, 0.7, q.vault.ridge + 0.5), at(4.2, 0.7, q.vault.ridge - 0.15), at(-4.2, 0.7, q.vault.ridge - 0.15)]).toEqual([false, false, false]);
      if (q.vault.kind === 'barrel') expect(b.stone.mats.includes(M.starred)).toBe(!!p.history.ceiling!.painted);
    }
  });
  it('have angels who differ, each over a window and clear of its arch', () => {
    const p = one('beams'), all = angelsOf(p); expect(new Set(all.map((a) => a.name)).size).toBe(all.length); expect(new Set(all.map((a) => a.holds)).size).toBe(new Set(PLAYING).size);
    for (const holds of new Set(PLAYING)) {
      const a = all.find((a) => a.holds === holds)!, b = new Builder(); carveAngel(b, p, a); let low = Infinity, high = -Infinity; for (const v of b.verts) { if (!v.p.every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.02) throw new Error(`${holds}: bad vertex ${JSON.stringify(v)}`); low = Math.min(low, v.p[2]); high = Math.max(high, v.p[2]); }
      const q = ARMS.map((n) => p.arms[n]).find((q) => q.vault.kind === 'beams')!; expect(low, holds).toBeGreaterThan(crownOf(q.clerestory.arch) - 0.75); expect(high, holds).toBeLessThan(q.vault.along + 0.35);
    }
  });
});
