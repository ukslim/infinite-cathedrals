import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/capital';
import { furnish } from '../src/nave/furnish';
import { cellOf, layout } from '../src/nave/layout';
import { planOf } from '../src/nave/plan';
import { keepIn, piers } from '../src/nave/walk';

const salts = ['wells', ...Array.from({ length: 11 }, (_, i) => `salt ${i}`)], plans = salts.map((s) => ({ s, p: planOf(s) }));

describe('walking', () => {
  // Since the cloister came there is three times as much floor, so each building is a test of its own.
  it.each(plans.slice(0, 6).map((q) => [q.s, q] as const))('keeps a visitor out of the stone, but lets them go everywhere else: %s', (_, { s, p }) => {
    {
      const f = furnish(p), round = piers(p), reached = new Set<number>(), step = 0.3, seen = new Set(['0,0']), todo: [number, number][] = [[0, 0]];
      while (todo.length) {
        const [i, j] = todo.pop()!;
        reached.add(cellOf(p, i * step, j * step));
        for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]] as [number, number][]) {
          const e: V3 = [a * step, b * step, 1.65]; keepIn(p, round, f.solid, e);
          for (const [x, y, r] of round) if (Math.hypot(e[0] - x, e[1] - y) < r - 0.35) throw new Error(`${s}: in a pier at ${e}`);
          if (Math.abs(e[1] - p.cross.y) < p.cross.half && Math.abs(e[0]) > p.cross.ends[1] && e[0] < p.cross.gable && Math.abs(e[1] - p.cross.y) > p.wall.nave - 0.3) throw new Error(`${s}: in a transept wall at ${e}`);
          if (Math.hypot(e[0] - a * step, e[1] - b * step) < 0.02 && !seen.has(`${a},${b}`)) { seen.add(`${a},${b}`); todo.push([a, b]); }
        }
      }
      { const k = p.cloister, w = (k.half + k.wide / 2); for (const [x, y, what] of [[k.x - w, k.y, 'north walk'], [k.x + w, k.y, 'south walk'], [k.x, k.y + w, 'east walk'], [k.x, k.y - w, 'west walk'], [k.x + 5, k.y + 5, 'garden'], [k.mid, (k.slype[0] + k.slype[1]) / 2, 'slype']] as const) expect(seen.has(`${Math.round(x / step)},${Math.round(y / step)}`), `${s} ${what}`).toBe(true); }
      for (const q of layout(p)) expect(reached.has(q.cell), `${s} ${q.address}`).toBe(true);
      for (const [name, { from }] of Object.entries(f.spots)) { const e: V3 = [...from, 1.65]; keepIn(p, round, f.solid, e); expect(Math.hypot(e[0] - from[0], e[1] - from[1]), `${s} ${name}`).toBeLessThan(0.6); }
    }
  }, 20000);
});
