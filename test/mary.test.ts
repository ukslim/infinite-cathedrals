import { describe, expect, it } from 'vitest';
import { Builder, M } from '../src/geometry/mesh';
import { furnish } from '../src/nave/furnish';
import { historyOf } from '../src/nave/history';
import { NICHE } from '../src/nave/lady';
import { seatMary } from '../src/nave/mary';
import { planOf } from '../src/nave/plan';
import { stand } from '../src/nave/statue';
import { stream } from '../src/rng';

describe('Mary over her altar', () => {
  it.each(['queen', 'throne', 'pity'] as const)('fits the niche: %s', (kind) => {
    for (let i = 0; i < 4; i++) {
      const b = new Builder(), g = stream('mary', kind, i), said = `${kind} ${i}`; let top = 0, low = 1;
      if (kind === 'queen') stand(b, g, 'Virgin', [0.06, 0, 0], 1.68, NICHE.a - 0.1, M.dressed, 0.5); else seatMary(b, g, kind, [0, 0, 0], 1.44, NICHE.a - 0.06, M.dressed, 0.5);
      for (const v of b.verts) { expect(Number.isFinite(v.p[0] + v.p[1] + v.p[2] + v.open), said).toBe(true); expect(Math.hypot(...v.n), said).toBeCloseTo(1, 1); expect(Math.abs(v.p[1]), said).toBeLessThan(NICHE.a - 0.03); expect(v.p[0], said).toBeLessThan(NICHE.deep); expect(v.p[0], said).toBeGreaterThan(-0.5); top = Math.max(top, v.p[2]); low = Math.min(low, v.p[2]); }
      expect(top, said).toBeGreaterThan(0.85); expect(top, said).toBeLessThan(1.75); expect(low, said).toBeGreaterThan(-0.03); expect(b.verts.length, said).toBeLessThan(140000);
    }
  });
  it('comes in every kind, more often old in manner than modern, and the visitor can find her', () => {
    const n: Record<string, number> = {}; for (let i = 0; i < 300; i++) { const h = historyOf(`n${i}`), { kind, year, found } = h.lady.figure; n[kind] = (n[kind] ?? 0) + 1; if (kind !== 'broken') expect(h.events.some((e) => e.see === 'mother and child'), `n${i}`).toBe(true); if (found) { expect(year).toBeLessThan(1540); expect(found).toBeGreaterThan(1800); } }
    for (const k of ['queen', 'throne', 'pity', 'new', 'broken']) expect(n[k], k).toBeGreaterThan(20); expect(n.queen + n.throne + n.pity).toBeGreaterThan(n.new);
    for (let i = 0; i < 12; i++) { const p = planOf(`n${i}`); expect('mother and child' in furnish(p).spots, `n${i}`).toBe(p.history.lady.figure.kind !== 'broken'); }
  });
});
