import { describe, expect, it } from 'vitest';
import { Builder } from '../src/geometry/mesh';
import { fresco } from '../src/glass/fresco';
import { carveThing } from '../src/nave/pieces';
import { furnish } from '../src/nave/furnish';
import { historyOf } from '../src/nave/history';
import { muralOf, plaster } from '../src/nave/murals';
import { planOf } from '../src/nave/plan';
import { stream } from '../src/rng';
import type { V3 } from '../src/capital';

const KINDS = ['giant', 'passion', 'piers'] as const, flat = (s: number, z: number, d: number): { p: V3; n: V3 } => ({ p: [s, -d, z], n: [0, -1, 0] });

describe('wall paintings', () => {
  it.each(KINDS)('lose more plaster the more is lost, but never what matters most: %s', (kind) => {
    for (let i = 0; i < 3; i++) {
      const { dear, ...m } = muralOf(stream('m', kind, i), kind), pages = Array.from({ length: m.across * m.up }, (_, k) => k), left = [0.2, 0.75].map((lost) => {
        const b = new Builder(); plaster(b, m, flat, pages, lost, dear); let area = 0; const { verts, index } = b, near = dear.map(() => Infinity);
        for (let f = 0; f < index.length; f += 3) { const [a, c, d] = [0, 1, 2].map((k) => verts[index[f + k]]), x = (c.p[0] - a.p[0]) * (d.p[2] - a.p[2]) - (d.p[0] - a.p[0]) * (c.p[2] - a.p[2]); if (a.n[1] < -0.99) { expect(x).toBeGreaterThan(0); area += x / 2; } }
        for (const v of verts) { expect(Number.isFinite(v.p[0] + v.p[1] + v.p[2] + v.u + v.v)).toBe(true); expect(v.p[0]).toBeGreaterThanOrEqual(0); expect(v.p[0]).toBeLessThanOrEqual(m.wide); expect(Math.abs(v.p[1])).toBeLessThan(0.01); expect(v.u).toBeLessThanOrEqual(1); expect(pages).toContain(v.layer); dear.forEach(([x, z], k) => { near[k] = Math.min(near[k], Math.hypot(v.p[0] - x, v.p[2] - z)); }); }
        for (const d of near) expect(d).toBeLessThan(0.05); return area / (m.wide * m.high);
      });
      expect(left[0], `${kind} ${i}`).toBeGreaterThan(0.6); expect(left[1], `${kind} ${i}`).toBeLessThan(left[0]); expect(left[1], `${kind} ${i}`).toBeGreaterThan(0.3);
    }
  });
  it.each(KINDS)('are drawn with lines, in more than one colour: %s', (kind) => {
    const { dear: _, ...m } = muralOf(stream('m', kind), kind), d = fresco('a', { kind: 'fresco', ...m, part: [0, m.up - 1] }, 128); let ink = 0, red = 0, pale = 0;
    for (let o = 0; o < d.length; o += 4) { if (d[o + 3] < 128) ink++; if (d[o] > d[o + 2] * 2) red++; if (d[o + 2] > 150) pale++; } const n = d.length / 4; expect(ink / n).toBeGreaterThan(0.03); expect(ink / n).toBeLessThan(0.5); expect(red / n).toBeGreaterThan(0.05); expect(pale / n).toBeGreaterThan(0.1);
  });
  it('are in most buildings, and where the history says', () => {
    let some = 0; for (let i = 0; i < 200; i++) { const h = historyOf(`n${i}`); if (h.murals.length) { some++; expect(h.events.some((e) => e.text.includes('limewashed'))).toBe(true); } for (const q of h.murals) { expect(q.year).toBeGreaterThan(h.arms.nave.year); expect(q.year).toBeLessThan(1540); expect(q.found).toBeGreaterThan(1830); if (q.kind === 'piers') expect(h.arms.nave.style).toBe('norman'); } expect(new Set(h.murals.filter((q) => q.kind !== 'piers').map((q) => q.side)).size).toBe(h.murals.filter((q) => q.kind !== 'piers').length); }
    expect(some).toBeGreaterThan(120); expect(some).toBeLessThan(190);
  });
  it('lie on the wall or the pier they are painted on', () => {
    for (const s of ['wells', 'ely', '8', 'york']) { const p = planOf(s), f = furnish(p), them = f.things.filter((t) => t.name.startsWith('mural ')); expect(them.length, s).toBeGreaterThan(0);
      for (const t of them) { const { box: [lo, hi] } = carveThing(f, t.name, 1); if (t.name.includes('piers')) expect(lo[2], t.name).toBeGreaterThan(0.95); else { const wall = -(p.reach + 0.5) * p.bay; expect(lo[1], t.name).toBeGreaterThan(wall - 0.01); expect(hi[1], t.name).toBeLessThan(wall + 0.02); expect(hi[2], t.name).toBeLessThan(6.7); } } }
  });
});
