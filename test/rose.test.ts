import { describe, expect, it } from 'vitest';
import { cross, dot, sub } from '../src/geometry/mesh';
import { buildEnd, gableOf } from '../src/nave/build';
import { historyOf } from '../src/nave/history';
import { planOf } from '../src/nave/plan';
import { cellsOf } from '../src/nave/rose';

const salts = Array.from({ length: 60 }, (_, i) => `salt ${i}`), found = salts.flatMap((s) => (['north', 'south'] as const).flatMap((side) => (historyOf(s).roses[side] ? [{ s, side, rose: historyOf(s).roses[side]! }] : [])));
/** Two of each kind. */
const some = ['wheel', 'eye', 'petals', 'leaves'].flatMap((k) => found.filter((q) => q.rose.kind === k).slice(0, 2));

describe('rose windows', () => {
  it('come in every kind, and none is older than the wall it is in', () => {
    expect(new Set(found.map((q) => q.rose.kind)).size).toBe(4);
    for (const { s, rose } of found) { const h = historyOf(s); expect(rose.year, s).toBeGreaterThanOrEqual(h.arms.crossing.year); expect(h.events.some((e) => e.year === rose.year && e.see?.endsWith('rose')), s).toBe(true); }
  });
  it('divide into openings that a glazier could fill', () => {
    for (const { s, side, rose } of some) {
      const { lines } = gableOf(planOf(s).arms.crossing, side).rose!, { map, cells } = cellsOf(lines), big = cells.filter((c) => c.r > 0.08); let open = 0, all = 0;
      for (let i = 0; i < map.length; i += 4) if (map[i + 3] >= 0) open++; for (let i = 0; i < map.length; i += 4) all++;
      expect(big.length, `${s} ${rose.kind}`).toBeGreaterThan(18); expect(big.length, s).toBeLessThan(260); expect(map.every(Number.isFinite), s).toBe(true);
      expect(open / all / (Math.PI / 4), `${s} ${rose.kind}: share of glass`).toBeGreaterThan(0.45); expect(open / all / (Math.PI / 4), s).toBeLessThan(0.85);
      for (const c of cells) expect(Math.hypot(c.x, c.y) + c.r, s).toBeLessThan(lines.r + 0.02);
    }
  });
  it('are sound stone, inside the wall', () => {
    for (const { s, side } of some) {
      const p = planOf(s), b = buildEnd(p.arms.crossing, gableOf(p.arms.crossing, side), p.wall.nave, 5.6, 8); let torn = 0, bad = 0;
      for (const { p: q, n } of b.verts) if (![...q, ...n].every(Number.isFinite) || Math.abs(q[0]) > 5.7 || q[1] < -0.95 || q[1] > 0.35) bad++;
      for (let i = 0; i < b.index.length; i += 3) { const [A, B, C] = [0, 1, 2].map((k) => b.verts[b.index[i + k]]), n = cross(sub(B.p, A.p), sub(C.p, A.p)), l = Math.hypot(...n); if (l > 1e-7 && [A, B, C].some((v) => dot(n, v.n) / l < -0.35)) torn++; }
      expect(bad, s).toBe(0); expect(torn / (b.index.length / 3), s).toBeLessThan(0.025); // the sharp tips of cusps, as in every window
    }
  });
});
