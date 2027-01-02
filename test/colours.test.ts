import { describe, expect, it } from 'vitest';
import { Builder, M } from '../src/geometry/mesh';
import { flagsOf, hangFlag } from '../src/nave/colours';
import { planOf } from '../src/nave/plan';
import { numeral, ordinal } from '../src/nave/regiment';

const plans = Array.from({ length: 60 }, (_, i) => planOf(`colours ${i}`)), with_ = plans.filter((p) => p.history.colours);
describe('the colours of the regiment', () => {
  it('hang in about two buildings out of three, in pairs, in the nave', () => {
    expect(with_.length).toBeGreaterThan(28); expect(with_.length).toBeLessThan(52);
    for (const p of with_) { const f = flagsOf(p); expect(f.length, p.salt).toBe(2 * p.history.colours!.made.length); for (const q of f) { expect(Math.abs(q.at[0])).toBeGreaterThan(p.aisle.outer - 0.5); expect(q.at[1], p.salt).toBeLessThan(p.cross.y - p.cross.half - 1); } }
  });
  it('were made before they were laid up, and the history says so', () => { for (const p of with_) { const told = p.history.events.filter((e) => e.see === 'colours'); expect(told).toHaveLength(2); for (const e of told) expect(e.year).toBeGreaterThan(p.history.colours!.made[0] + 10); } });
  it('are whole, over the heads of visitors and under the vault', () => {
    for (const p of with_.slice(0, 8)) for (const f of flagsOf(p)) {
      const b = new Builder(); hangFlag(b, p.salt, f, [0, 1]); expect(b.verts.length).toBeGreaterThan(1000);
      b.verts.forEach((v, i) => { if (!v.p.every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.02) throw new Error(`${p.salt}: bad vertex ${JSON.stringify(v)}`); if (v.p[2] < 2.6 || v.p[2] > 5.6) throw new Error(`${p.salt}: ${v.p}`); if (b.mats[i] === M.silk && (v.u < 0 || v.u > 1 || v.v < 0 || v.v > 1)) throw new Error(`${p.salt}: off the picture`); });
    }
  });
  it('are numbered as soldiers number them', () => { expect([numeral(49), numeral(94), numeral(38)]).toEqual(['XLIX', 'XCIV', 'XXXVIII']); expect([31, 42, 63, 54].map(ordinal)).toEqual(['31st', '42nd', '63rd', '54th']); });
});
