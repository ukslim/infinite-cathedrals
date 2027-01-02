import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/capital';
import { Builder } from '../src/geometry/mesh';
import { gableOf } from '../src/nave/build';
import { buildClock, clockOf, CLOCKS, dialOf } from '../src/nave/clock';
import { furnish } from '../src/nave/furnish';
import { historyOf } from '../src/nave/history';
import { planOf } from '../src/nave/plan';

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
describe('the clock', () => {
  it('is in most buildings but not in all, in four forms, and no older than the wall behind it', () => {
    const n = new Map<string, number>(); for (let i = 0; i < 300; i++) { const h = historyOf(`c${i}`), c = h.clock; n.set(c?.kind ?? 'none', (n.get(c?.kind ?? 'none') ?? 0) + 1); expect(h.events.some((e) => e.see === 'clock')).toBe(!!c); if (c) expect(c.year, `c${i}`).toBeGreaterThan(h.arms.crossing.year); }
    for (const k of [...CLOCKS, 'none']) { expect(n.get(k) ?? 0, k).toBeGreaterThan(20); expect(n.get(k)!, k).toBeLessThan(130); }
  });
  it.each(CLOCKS)('is sound, and fits between the heads of visitors and the windows: %s', (kind) => {
    for (const salt of ['wells', 'lincoln', 'ely', '3', 'york', 'exeter', 'selby', '7']) for (const minutes of kind === 'planets' ? [undefined, 1760] : [undefined]) {
      const p = planOf(salt, { ...historyOf(salt), clock: { kind, year: 1480, ...(minutes && { minutes }) } }), c = clockOf(p)!, b = new Builder(), said = `${kind} ${salt} ${minutes}`; buildClock(b, p, 7); let odd = 0, wrong = 0, low = 99, high = 0, wide = 0, out = 0;
      for (const v of b.verts) { if (![...v.p, ...v.n, v.open, v.u, v.v].every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.01 || v.open < 0) odd++; low = Math.min(low, v.p[2]); high = Math.max(high, v.p[2]); wide = Math.max(wide, Math.abs(v.p[1] - c.at[1])); out = Math.max(out, v.p[0] - c.at[0]); }
      const { index } = b; for (let i = 0; i < index.length; i += 3) { const [q, r, s] = [0, 1, 2].map((k) => b.verts[index[i + k]]), n = cross(sub(r.p, q.p), sub(s.p, q.p)); if (Math.hypot(...n) > 1e-7 && n[0] * q.n[0] + n[1] * q.n[1] + n[2] * q.n[2] < 0) wrong++; }
      expect(odd, said).toBe(0); expect(wrong / (index.length / 3), said).toBeLessThan(0.02); expect(low, said).toBeGreaterThan(1.3); expect(high, said).toBeLessThan(gableOf(p, 'north').picture[1] - 0.25); expect(wide, said).toBeLessThan(c.half + 0.14); expect(out, said).toBeLessThan(c.deep + 0.16); expect(c.r, said).toBeGreaterThan(0.6); expect(dialOf(p)[0]).toBe(CLOCKS.indexOf(kind) + 1);
    }
  });
  it('hangs where a visitor can stand before it', () => {
    for (let i = 0; i < 60; i++) { const p = planOf(`clock ${i}`), q = furnish(p), c = clockOf(p); expect(!!q.spots.clock).toBe(!!c); for (const b of q.bays) expect(b.boxes.length).toBeLessThan(3); if (!c) continue; const { from } = q.spots.clock; for (const s of q.solid) expect(from[0] < s.lo[0] - 0.2 || from[0] > s.hi[0] + 0.2 || from[1] < s.lo[1] - 0.2 || from[1] > s.hi[1] + 0.2, `clock ${i}`).toBe(true); }
  }, 60000);
});
