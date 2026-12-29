import { describe, expect, it } from 'vitest';
import { ARMS, historyOf } from '../src/nave/history';
import { planOf } from '../src/nave/plan';

const salts = Array.from({ length: 400 }, (_, i) => `salt ${i}`);

describe('history', () => {
  it('tells its events in order, and leaves at least two styles standing', () => {
    for (const s of salts) {
      const h = historyOf(s), years = h.events.map((e) => e.year);
      expect(years, s).toEqual([...years].sort((a, b) => a - b));
      expect(new Set(ARMS.map((a) => h.arms[a].style)).size, s).toBeGreaterThan(1);
      for (const a of ARMS) expect(h.arms[a].year, s).toBeLessThan(1500);
      expect(h.events.some((e) => e.see === 'new window'), s).toBe(!!h.window);
    }
  });
  it('is the same each time', () => { for (const s of salts.slice(0, 20)) expect(historyOf(s)).toEqual(historyOf(s)); });
  it('gives every arm every style in some building, and shares one plan between arms of a kind', () => {
    const count: Record<string, number> = {};
    for (const s of salts) { const h = historyOf(s); for (const a of ARMS) count[`${a} ${h.arms[a].style}`] = (count[`${a} ${h.arms[a].style}`] ?? 0) + 1; }
    console.log(JSON.stringify(count));
    for (const a of ARMS) for (const style of ['norman', 'early', 'decorated', 'perp']) expect(count[`${a} ${style}`], `${a} ${style}`).toBeGreaterThan(10);
    for (const s of salts.slice(0, 20)) { const { arms } = planOf(s); expect(arms.nave === arms.quire, s).toBe(arms.nave.style === arms.quire.style); }
  });
});
