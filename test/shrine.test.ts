import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/capital';
import { Builder } from '../src/geometry/mesh';
import { furnish } from '../src/nave/furnish';
import { historyOf } from '../src/nave/history';
import { cellOf, eastEnd } from '../src/nave/layout';
import { ALTAR, altarAt } from '../src/nave/choir';
import { planOf } from '../src/nave/plan';
import { BODY, shrine, shrineOf, type ShrineKind, type ShrineTop } from '../src/nave/shrine';
import { keepIn, piers } from '../src/nave/walk';

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const confine = (p: ReturnType<typeof planOf>, solid: Parameters<typeof keepIn>[2], x: number, y: number) => { const e: V3 = [x, y, 1.62]; keepIn(p, piers(p), solid, e); return e; };
const salts = Array.from({ length: 120 }, (_, i) => `shrine ${i}`);
describe('the shrine', () => {
  it('is there where there is room behind the altar, in every kind, and the history says so only then', () => {
    const seen = new Set<string>(); for (const s of salts) {
      const p = planOf(s), q = shrineOf(p), told = p.history.events.filter((e) => e.see === 'shrine'); expect(q !== undefined, s).toBe(p.cross.quire > 3 && p.history.work.kind !== 'rods'); expect(told.length > 0, s).toBe(q !== undefined); if (!q) continue;
      seen.add(q.kind).add(`top ${q.top}`); expect(told[0].year, s).toBeGreaterThan(historyOf(s).events[0].year); expect(told[0].year, s).toBeLessThan(1500); expect(q.at[1] - q.half, s).toBeGreaterThan(altarAt(p) + ALTAR.deep + 0.1); expect(eastEnd(p) - q.at[1] - q.half, s).toBeGreaterThan(1.05);
    } expect([...seen].sort()).toEqual(['gone', 'holes', 'marble', 'table', 'tiers', 'top bare', 'top coffer', 'top pall']);
  });
  it('can be walked round, and is lit and shaded where it stands', () => {
    for (const s of ['selby', 'ripon', '6', 'hexham', 'wells', 'salisbury', 'lincoln', '3']) {
      const p = planOf(s), q = shrineOf(p)!, f = furnish(p), cell = f.bays[cellOf(p, ...q.at)]; expect(f.spots.shrine, s).toBeDefined(); expect(cell.boxes.length, s).toBeLessThanOrEqual(2); expect(cell.candles?.strength, s).toBeGreaterThan(0); expect(Math.abs(cell.candles!.at[1] - q.at[1]), s).toBeLessThan(2.2); expect(f.bays[23].candles, s).toBeDefined();
      if (!q.gone) { const east = q.at[1] + q.half + 0.5, walk: [number, number][] = [[q.wide + 0.5, q.at[1]], [q.wide + 0.5, east], [0, east], [-q.wide - 0.5, east], [-q.wide - 0.5, q.at[1]]]; for (const [x, y] of walk) { const [a, b] = confine(p, f.solid, x, y); expect(Math.hypot(a - x, b - y), `${s} ${x} ${y}`).toBeLessThan(0.05); } const [a, b] = confine(p, f.solid, 0.2, q.at[1]); expect(Math.hypot(a - 0.2, b - q.at[1]), s).toBeGreaterThan(0.4); }
    }
  });
  it.each(Object.keys(BODY).concat('gone') as ShrineKind[])('is soundly made: %s', (kind) => {
    for (const top of ['pall', 'coffer'] as ShrineTop[]) { const h = historyOf('selby'), p = planOf('selby', { ...h, shrine: { kind, year: 1300, top } }), q = shrineOf(p)!; for (const part of kind === 'gone' ? (['body', 'candles'] as const) : (['body', 'top', 'candles'] as const)) {
      const b = new Builder(), said = `${kind} ${part} ${top}`; shrine(b, p, part); let odd = 0, wrong = 0; const { index } = b; for (const v of b.verts) { if (![...v.p, ...v.n, v.open].every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.01 || v.open < 0 || v.open > 1.001) odd++; expect(Math.abs(v.p[0]) < q.wide + 0.15 && Math.abs(v.p[1]) < q.half + 0.2 && v.p[2] > -0.02 && v.p[2] < 4.1, `${said} ${v.p}`).toBe(true); if (part === 'top') expect(v.p[2], said).toBeGreaterThan(q.body.high - 0.01); }
      for (let i = 0; i < index.length; i += 3) { const [a, c, d] = [0, 1, 2].map((k) => b.verts[index[i + k]]), n = cross(sub(c.p, a.p), sub(d.p, a.p)); if (Math.hypot(...n) > 1e-8 && n[0] * a.n[0] + n[1] * a.n[1] + n[2] * a.n[2] < 0) wrong++; } expect(odd, said).toBe(0); expect(wrong / (index.length / 3), said).toBeLessThan(0.03); expect(index.length / 3, said).toBeLessThan(220e3);
    } }
  });
});
