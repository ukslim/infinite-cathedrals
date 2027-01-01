import { describe, expect, it } from 'vitest';
import { ALTAR, altarAt } from '../src/nave/choir';
import { furnish } from '../src/nave/furnish';
import { historyOf } from '../src/nave/history';
import { packPavement, pavementOf, PAVINGS } from '../src/nave/pavement';
import { planOf } from '../src/nave/plan';

describe('the pavement of the quire', () => {
  it('comes in every kind, and none older than the walls round it', () => {
    const n = new Map<string, number>();
    for (let i = 0; i < 400; i++) {
      const h = historyOf(`p${i}`), { kind, year } = h.pavement; n.set(kind, (n.get(kind) ?? 0) + 1); if (kind === 'plain') continue;
      expect(year, `p${i}`).toBeGreaterThan(h.arms.quire.year); if (kind === 'cosmati') expect(year).toBeLessThan(1300); if (kind === 'revived' || kind === 'encaustic') expect(year).toBeGreaterThan(1840);
      expect(h.events.some((e) => e.see === 'pavement' && e.year === year)).toBe(true);
    }
    for (const k of PAVINGS) expect(n.get(k) ?? 0, k).toBeGreaterThan(20);
  });
  it('fits between the stalls and the altar, with room to stand and nobody buried under it', () => {
    for (let i = 0; i < 60; i++) {
      const p = planOf(`p${i}`), v = pavementOf(p), q = furnish(p); expect(v.wide - v.from, `p${i}`).toBeGreaterThan(5); expect(v.to - v.wide).toBeGreaterThan(1.5); expect(v.to).toBeLessThanOrEqual(altarAt(p) - ALTAR.reach); expect(packPavement(v).every(Number.isFinite)).toBe(true);
      if (v.kind === 'plain') { expect(q.spots.pavement).toBeUndefined(); continue; }
      const { from } = q.spots.pavement; expect(from[1]).toBeGreaterThan(v.from); for (const s of q.solid) expect(from[0] < s.lo[0] - 0.2 || from[0] > s.hi[0] + 0.2 || from[1] < s.lo[1] - 0.2 || from[1] > s.hi[1] + 0.2, `p${i}`).toBe(true);
      for (const b of q.bays) if (b.ledger && Math.abs(b.ledger.x) < v.broad) expect(b.ledger.y + 1.1 < v.from || b.ledger.y - 1.1 > v.to, `p${i}`).toBe(true);
    }
  });
});
