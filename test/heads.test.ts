import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/capital';
import { Builder } from '../src/geometry/mesh';
import { furnish } from '../src/nave/furnish';
import { carveHead, FOLK, headsOf, type Head } from '../src/nave/heads';
import { planOf } from '../src/nave/plan';

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const KINDS = Object.keys(FOLK) as Head[];
describe('heads on the walls', () => {
  it('has one to each free pier, and as many kinds as there is room for', () => {
    for (const salt of ['wells', 'ely', 'salt 3', 'york', 'durham', 'exeter']) { const p = planOf(salt), all = headsOf(p), pairs = 2 * p.reach + p.cross.quire - 1; expect(all.length, salt).toBe(2 * pairs); expect(new Set(all.map((m) => m.who)).size, salt).toBeGreaterThan(10); expect(new Set(all.map((m) => m.name)).size).toBe(all.length); expect(headsOf(planOf(salt)).map((m) => m.who)).toEqual(all.map((m) => m.who)); expect(furnish(p).spots['carved head']).toBeDefined(); }
  });
  it.each(KINDS)('carves them soundly, over the heads of visitors and close to the wall: %s', (who) => {
    for (const [salt, style] of [['wells', 'norman'], ['ely', 'early'], ['salt 3', 'decorated'], ['york', 'perp']] as const) {
      const p = planOf(salt); expect(p.arms.nave.style).toBe(style); const m = { ...headsOf(p)[3], who }, b = new Builder(), said = `${who} ${salt}`; carveHead(b, p, m); let odd = 0, wrong = 0, wide = 0, low = 99, high = 0, out = 0;
      for (const v of b.verts) { if (![...v.p, ...v.n, v.open].every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.01 || v.open < 0 || v.open > 1) odd++; wide = Math.max(wide, Math.abs(v.p[1] - m.at[1])); low = Math.min(low, v.p[2]); high = Math.max(high, v.p[2]); out = Math.max(out, p.wall.nave - Math.abs(v.p[0])); }
      const { index } = b; for (let i = 0; i < index.length; i += 3) { const [q, r, s] = [0, 1, 2].map((k) => b.verts[index[i + k]]), n = cross(sub(r.p, q.p), sub(s.p, q.p)); if (Math.hypot(...n) > 1e-8 && n[0] * q.n[0] + n[1] * q.n[1] + n[2] * q.n[2] < 0) wrong++; }
      expect(odd, said).toBe(0); expect(wrong / (index.length / 3), said).toBeLessThan(0.03); expect(wide, said).toBeLessThan(0.36); expect(out, said).toBeLessThan(0.75); expect(low, said).toBeGreaterThan(4.5); expect(high, said).toBeLessThan(p.strings[0] + 0.4); expect(index.length / 3, said).toBeLessThan(70e3);
    }
  }, 60000);
});
