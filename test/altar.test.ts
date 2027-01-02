import { describe, expect, it } from 'vitest';
import { buildAltar } from '../src/nave/altar';
import { cross, dot, sub } from '../src/geometry/mesh';
import { ALTAR, altarAt } from '../src/nave/choir';
import { furnish } from '../src/nave/furnish';
import { historyOf } from '../src/nave/history';
import { layout } from '../src/nave/layout';
import { planOf } from '../src/nave/plan';

const KINDS = ['niches', 'riddels', 'ciborium', 'classical'] as const, salts = Array.from({ length: 60 }, (_, i) => `n${i}`), of = (k: string, n: number) => salts.filter((s) => historyOf(s).altar.kind === k).slice(0, n);

describe('high altars', () => {
  it('are of four kinds, the old wall most often, and the history tells of each', () => {
    const count: Record<string, number> = {};
    for (const s of salts) {
      const h = historyOf(s), told = h.events.filter((e) => e.see === 'altar'); count[h.altar.kind] = (count[h.altar.kind] ?? 0) + 1; expect(told.length, s).toBeGreaterThan(1);
      expect(h.events.map((e) => e.year), s).toEqual(h.events.map((e) => e.year).sort((a, b) => a - b));
      if (h.altar.kind !== 'niches') { expect(told.some((e) => e.text.includes('pulled down')), s).toBe(true); expect(told[told.length - 1].year, s).toBeGreaterThan(1660); expect(h.altar.saints, s).toBeUndefined(); }
    }
    for (const k of KINDS) expect(count[k], k).toBeGreaterThan(2); expect(count.niches).toBeGreaterThan(18);
  });
  it.each(KINDS)('are sound, and lie in the box that says when to draw them: %s', (kind) => {
    for (const s of of(kind, kind === 'niches' ? 1 : 5)) {
      const p = planOf(s), y = altarAt(p), { stone: b } = buildAltar({ ...p.arms.quire, history: p.history, cross: p.cross }), { box: [lo, hi] } = layout(p).find((q) => q.mesh === 'altar')!; let top = 0, bad = 0, out = 0, torn = 0;
      // Built facing -x, then turned to face west: what is at x, y stands at -y, x.
      for (const { p: [vx, vy, vz], n } of b.verts) { if (!Number.isFinite(vx + vy + vz) || Math.abs(Math.hypot(...n) - 1) > 0.02) bad++; if (-vy < lo[0] || -vy > hi[0] || y + vx < lo[1] || y + vx > hi[1] || vz > hi[2]) out++; top = Math.max(top, vz); }
      for (let i = 0; i < b.index.length; i += 3) { const [A, B, C] = [0, 1, 2].map((k) => b.verts[b.index[i + k]]), m = cross(sub(B.p, A.p), sub(C.p, A.p)), l = Math.hypot(...m); if (l > 1e-7 && [A, B, C].some((v) => dot(m, v.n) / l < -0.35)) torn++; }
      expect({ s, bad, out, torn: torn / (b.index.length / 3) < 0.01 || torn }).toEqual({ s, bad: 0, out: 0, torn: true }); expect(top, s).toBeGreaterThan(ALTAR.wall(p)); expect(b.verts.length, s).toBeLessThan(620000);
    }
  });
  it('can be looked at from in front', () => { for (const k of KINDS) for (const s of of(k, 2)) { const p = planOf(s), { spots } = furnish(p); expect(spots.altar.from[1], s).toBeLessThan(altarAt(p) - ALTAR.railed - 0.3); } });
});
