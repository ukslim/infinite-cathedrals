import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/capital';
import { altarAt, BACK, choirOf, PIECE } from '../src/nave/choir';
import { cellOf } from '../src/nave/layout';
import { planOf } from '../src/nave/plan';
import { buildThrone, signature, throneOf, topOf } from '../src/nave/throne';

const salts = Array.from({ length: 48 }, (_, i) => `throne ${i}`), cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
describe('the throne', () => {
  it('is hardly ever the same twice', () => {
    const all = Array.from({ length: 200 }, (_, i) => throneOf(planOf(`t${i}`))); expect(new Set(all.map(signature)).size).toBeGreaterThan(185);
    for (const of of [(t: (typeof all)[0]) => t.chair.form, (t: (typeof all)[0]) => t.cover.form]) { const n = new Map<string, number>(); for (const t of all) n.set(of(t), (n.get(of(t)) ?? 0) + 1); expect(n.size).toBeGreaterThan(7); expect(Math.max(...n.values())).toBeLessThan(120); }
  });
  it('is the same again for the same salt', () => { const [a, b] = [0, 1].map(() => buildThrone(planOf('wells')).stone); expect(a.verts.length).toBe(b.verts.length); expect(a.verts[999].p).toEqual(b.verts[999].p); });
  it.each([0, 1, 2, 3, 4, 5, 6, 7])('keeps to its place and is sound, group %i', (k) => {
    for (const salt of salts.filter((_, i) => i % 8 === k)) {
      const p = planOf(salt), t = throneOf(p), { stone } = buildThrone(p), said = `${salt}: ${signature(t)}`; let out = 0, wide = 0, back = 0, low = 0, odd = 0;
      for (const v of stone.verts) { out = Math.max(out, -v.p[0]); back = Math.max(back, v.p[0]); wide = Math.max(wide, Math.abs(v.p[1])); low = Math.min(low, v.p[2]); if (![...v.p, ...v.n, v.open, v.u, v.v].every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.01) odd++; }
      expect(odd, said).toBe(0); expect(out, said).toBeLessThan(2.6); expect(back, said).toBeLessThan(0.16); expect(wide, said).toBeLessThan(PIECE / 2 + 0.03); expect(low, said).toBeGreaterThan(-0.06); expect(topOf(stone), said).toBeLessThan(t.top);
      // Faces look the way they are lit. A few at sharp tips may not.
      const { index } = stone; let wrong = 0; for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [index[i], index[i + 1], index[i + 2]].map((j) => stone.verts[j]), n = cross([b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]], [c.p[0] - a.p[0], c.p[1] - a.p[1], c.p[2] - a.p[2]]); if (Math.hypot(...n) > 1e-6 && n[0] * a.n[0] + n[1] * a.n[1] + n[2] * a.n[2] < 0) wrong++; }
      expect(wrong / (index.length / 3), said).toBeLessThan(0.02); expect(index.length / 3, said).toBeLessThan(520e3);
    }
  }, 30000);
  it('stands clear of the altar, in a bay whose candles are its own', () => { for (const salt of salts) { const p = planOf(salt), t = throneOf(p); expect(t.y - PIECE / 2).toBeGreaterThan(choirOf(p).to - PIECE + 0.05); expect(altarAt(p) - 3.45).toBeGreaterThan(t.y + PIECE / 2); expect(cellOf(p, 0, t.y)).not.toBe(cellOf(p, 0, altarAt(p) - 0.3)); } expect(BACK).toBeGreaterThan(3); });
});
