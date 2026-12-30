import { describe, expect, it } from 'vitest';
import { Builder, cross, dot, sub } from '../src/geometry/mesh';
import { furnish } from '../src/nave/furnish';
import { layout } from '../src/nave/layout';
import { planOf } from '../src/nave/plan';
import { buildScreen, SCREEN } from '../src/nave/screen';
import { historyOf } from '../src/nave/history';
import { designOf, gildedCross } from '../src/nave/rood';
import { leftOf, saint } from '../src/nave/saints';
import { keepIn, piers } from '../src/nave/walk';
import { stream } from '../src/rng';

const plans = ['wells', 'ely', 'york', 'lincoln', 'salt 2', 'salt 3'].map((s) => ({ s, p: planOf(s) }));

describe('screen', () => {
  it('is built of sound points, within its box, and leaves the passage clear', () => {
    for (const { s, p } of plans) {
      const { stone, blockers } = buildScreen(p.arms.crossing), box = layout(p).find((q) => q.mesh === 'screen')!.box; let bad = 0, outside = 0, blocked = 0;
      for (const b of [stone, blockers]) for (const { p: [x, y0, z], n } of b.verts) {
        const y = y0 + p.cross.y; if (![x, y, z, ...n].every(Number.isFinite)) bad++;
        if (x < box[0][0] || x > box[1][0] || y < box[0][1] || y > box[1][1] || z < -0.1 || z > box[1][2]) outside++;
        if (z < 2 && Math.abs(x) < SCREEN.way - 0.06) blocked++;
      }
      expect({ s, bad, outside, blocked }).toEqual({ s, bad: 0, outside: 0, blocked: 0 });
    }
  });
  it('has triangles that agree with their normals', () => {
    for (const { s, p } of plans.slice(0, 2)) {
      const { stone: b } = buildScreen(p.arms.crossing); let torn = 0;
      for (let i = 0; i < b.index.length; i += 3) { const [A, B, C] = [0, 1, 2].map((k) => b.verts[b.index[i + k]]), n = cross(sub(B.p, A.p), sub(C.p, A.p)), l = Math.hypot(...n); if (l > 1e-7 && [A, B, C].some((v) => dot(n, v.n) / l < -0.35)) torn++; }
      expect(torn / (b.index.length / 3), s).toBeLessThan(0.01);
    }
  });
  it('is later than what it stands between, and lets a visitor through the middle but not through the stone', () => {
    for (const { s, p } of plans) {
      const { history: h } = p, round = piers(p), { solid } = furnish(p), y = p.cross.y + (SCREEN.front + SCREEN.back) / 2, at = (x: number) => { const e: [number, number, number] = [x, y, 1.65]; keepIn(p, round, solid, e); return e; };
      expect(h.screen.year, s).toBeGreaterThan(Math.max(h.arms.crossing.year, h.arms.quire.year));
      expect(at(0.1), s).toEqual([0.1, y, 1.65]); expect(Math.hypot(at(2.5)[0] - 2.5, at(2.5)[1] - y), s).toBeGreaterThan(0.5);
    }
  });
});

describe('what stands on the screen', () => {
  it('is never the same cross twice, nor the same row of saints', () => {
    const salts = Array.from({ length: 40 }, (_, i) => `salt ${i}`), crosses = new Set(salts.map((s) => JSON.stringify(designOf(stream(s, 'screen', 'cross'))))), kinds = new Set(salts.map((s) => { const d = designOf(stream(s, 'screen', 'cross')); return [d.end, d.middle, d.ring, d.leaves].join(); }));
    expect(crosses.size).toBe(40); expect(kinds.size).toBeGreaterThan(22);
    const rows = salts.map((s) => [0, 1, 2, 3].map((i) => leftOf(stream(s, 'row', i), historyOf(s).broken)).join()); expect(new Set(rows).size).toBeGreaterThan(20);
  });
  it('is sound, for many throws of the dice, and the saints fit their niches', () => {
    for (let i = 0; i < 24; i++) {
      const c = new Builder(), f = new Builder(); gildedCross(c, stream(`c${i}`), [0, 0, 5.4]); saint(f, stream(`f${i}`), [0.04, 0, 1.4], 1.2, 0.24, (['headless', 'waist', 'hem', 'pin'] as const)[i % 4]);
      for (const b of [c, f]) { let torn = 0; expect(b.verts.every((v) => [...v.p, ...v.n].every(Number.isFinite)), `${i}`).toBe(true); for (let k = 0; k < b.index.length; k += 3) { const [A, B, C] = [0, 1, 2].map((q) => b.verts[b.index[k + q]]), n = cross(sub(B.p, A.p), sub(C.p, A.p)), l = Math.hypot(...n); if (l > 1e-7 && [A, B, C].some((v) => dot(n, v.n) / l < -0.35)) torn++; } expect(torn / (b.index.length / 3), `${i}`).toBeLessThan(0.02); }
      expect(Math.max(...f.verts.map((v) => Math.abs(v.p[1]))), `${i}`).toBeLessThan(0.25); expect(Math.max(...c.verts.map((v) => v.p[2])), `${i}`).toBeLessThan(8.5);
    }
  });
});
