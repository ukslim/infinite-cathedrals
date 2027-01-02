import { describe, expect, it } from 'vitest';
import { layout } from '../src/nave/layout';
import { planOf } from '../src/nave/plan';
import { buildScissors, SCISSORS, scissorsOf } from '../src/nave/scissors';
import { furnish } from '../src/nave/furnish';

const all = Array.from({ length: 120 }, (_, i) => planOf(`scissors ${i}`)), some = all.filter((p) => p.history.scissors);
describe('scissor arches', () => {
  it('prop about one tower in five, after it was built, and never a late one', () => {
    expect(some.length).toBeGreaterThan(10); expect(some.length).toBeLessThan(40);
    for (const p of some) { expect(p.arms.crossing.style).not.toBe('perp'); expect(p.history.scissors).toBeGreaterThan(p.history.arms.crossing.year + 5); expect(p.history.events.filter((e) => e.see === 'scissor arches')).toHaveLength(2); }
  });
  it('stand in three of the great arches', () => { for (const p of all) expect(layout(p).filter((q) => q.mesh === 'scissors')).toHaveLength(p.history.scissors ? 3 : 0); });
  it('are sound, and fit the great arch', () => {
    const p = some[0], b = buildScissors(p).stone, { eye, mid, top } = scissorsOf(p); expect(eye.ring).toBeGreaterThan(0.7); expect(mid).toBeGreaterThan(6.5); expect(top).toBeLessThan(p.cross.top);
    for (const v of b.verts) { if (!v.p.every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.02) throw new Error(`bad vertex ${JSON.stringify(v)}`); if (Math.abs(v.p[0] - p.pier.x) > SCISSORS.deep + 0.1 || Math.abs(v.p[1]) > p.pier.x - 0.8 || v.p[2] > p.cross.top + 0.7) throw new Error(`${v.p} is outside`); }
  });
  it('leave the furniture alone', () => {
    for (const p of some.slice(0, 12)) { const { solid } = furnish(p), x = p.pier.x, legs = [-1, 1].flatMap((s) => [-1, 1].map((t) => [s * x, p.cross.y + t * SCISSORS.a])).concat([-1, 1].map((s) => [s * SCISSORS.a, p.cross.y - x])); for (const [a, b] of legs) expect(solid.filter((q) => q.lo[0] < a && q.hi[0] > a && q.lo[1] < b && q.hi[1] > b), `${p.salt} ${a} ${b}`).toHaveLength(1); }
  });
});
