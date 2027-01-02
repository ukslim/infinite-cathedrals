import { describe, expect, it } from 'vitest';
import { Builder, M } from '../src/geometry/mesh';
import { CHANTRY, SHAPES } from '../src/nave/chantry';
import { furnish } from '../src/nave/furnish';
import { planOf } from '../src/nave/plan';
import { keepIn, piers } from '../src/nave/walk';
import type { V3 } from '../src/capital';

const plans = Array.from({ length: 24 }, (_, i) => planOf(`chantry ${i}`)), with_ = plans.filter((p) => p.history.chantry);
describe('the chantry', () => {
  it('is in most buildings, younger than its transept, shut in 1548 and opened again', () => {
    expect(with_.length).toBeGreaterThan(12); expect(with_.length).toBeLessThan(24);
    for (const p of with_) { const c = p.history.chantry!; expect(c.year).toBeGreaterThan(p.arms.crossing === undefined ? 0 : p.history.arms.crossing.year); expect(c.restored).toBeGreaterThan(1800); expect(p.history.events.filter((e) => e.see === 'chantry chapel').map((e) => e.year)).toEqual([c.year, 1548, c.restored]); expect([0, 5]).toContain(c.saints.length); }
  });
  it('can be walked into, up to the altar, but not through its walls', () => {
    for (const p of with_) {
      const f = furnish(p), { side } = p.history.chantry!, at = f.spots['chantry altar'].at, x0 = at[0] - side * 0.05, y0 = at[1] - CHANTRY.deep, go = (from: V3, by: V3, n: number) => { const e: V3 = [...from]; for (let i = 0; i < n; i++) { e[0] += by[0]; e[1] += by[1]; keepIn(p, piers(p), f.solid, e); } return e; };
      const inside = go([x0, y0 - 1, 1.6], [0, 0.05, 0], 90); expect(Math.abs(inside[0] - x0), p.salt).toBeLessThan(1.1); expect(inside[1], p.salt).toBeGreaterThan(y0 + 2.2); expect(inside[1], p.salt).toBeLessThan(y0 + CHANTRY.deep - CHANTRY.table.front);
      const out = go([x0 + side * 0.9, y0 - 1, 1.6], [0, 0.05, 0], 30); expect(out[1], p.salt).toBeLessThan(y0);
    }
  });
  it('is sound, stands clear of everything else, and has its shade inside its stone', () => {
    for (const p of with_.slice(0, 6)) {
      const f = furnish(p), own = f.things.filter((t) => /chantry/.test(t.name)), at = f.spots['chantry altar'].at, x0 = at[0] - p.history.chantry!.side * 0.05, y1 = at[1]; expect(own.length).toBe(9);
      for (const t of own) { const b = new Builder(); t.carve(b); b.verts.forEach((v, i) => {
        if (!v.p.every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.02) throw new Error(`${p.salt} ${t.name}: bad vertex`); if (b.mats[i] === M.limned) expect(v.layer).toBe(8);
        if (Math.abs(v.p[0] - x0) > CHANTRY.wide + 0.45 || v.p[1] < y1 - CHANTRY.deep - 0.45 || v.p[1] > y1 + 0.1 /* into the wall */ || v.p[2] < -0.001) throw new Error(`${p.salt} ${t.name}: sticks out at ${v.p}`); if (Math.hypot(v.p[0] - t.at[0], v.p[1] - t.at[1], v.p[2] - t.at[2]) > t.reach) throw new Error(`${p.salt} ${t.name}: reaches too far, to ${v.p}`);
      }); }
    }
    for (const q of SHAPES.shade) { expect(q.hi[2]).toBeLessThan(CHANTRY.top); expect(Math.abs(q.lo[0])).toBeLessThan(CHANTRY.wide); }
  });
});
