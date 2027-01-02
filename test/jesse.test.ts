import { describe, expect, it } from 'vitest';
import { GLASS, layersOf, sheetOf, TALL } from '../src/glass/cartoon';
import { kin, KIN, SEATED } from '../src/glass/jesse';
import { furnish } from '../src/nave/furnish';
import { historyOf } from '../src/nave/history';
import { planOf } from '../src/nave/plan';
import { DRAW, picturesOf } from '../src/nave/windows';

const { w, h } = TALL;
describe('tree of Jesse', () => {
  it('draws everybody whole, with what they are known by', () => {
    for (const salt of ['wells', '5']) for (let n = 0; n < KIN; n++) {
      const data = kin(salt, n); expect(data.length).toBe(w * h * 4);
      for (const k of n === KIN - 1 ? [0] : [0, 1]) {
        const who = n === KIN - 1 ? 'Jesse' : SEATED[n * 2 + k], y0 = k * (h / 2), tall = n === KIN - 1 ? h : h / 2, seen = new Map<number, number>(); let edge = 0;
        for (let y = 0; y < tall; y++) for (let x = 0; x < w; x++) { const c = data[((y + y0) * w + x) * 4]; if (!c) continue; seen.set(c, (seen.get(c) ?? 0) + 1); if (x === 0 || x === w - 1 || y === 0 || y === tall - 1) edge++; }
        const has = (c: keyof typeof GLASS, least: number) => expect(seen.get(GLASS[c]) ?? 0, `${salt} ${who} ${c}`).toBeGreaterThan(least); expect(edge, `${salt} ${who} runs off the sheet`).toBe(0);
        has('skin', 500); has('robe', 3000); has('mantle', 3000); if (who === 'Mary' || who.startsWith('I') || who === 'Jeremiah' || who === 'David') has('white', 800); if (/David|Solomon|king|Mary/.test(who)) has('gold', 600); if (who === 'young king') has('steel', 300);
      }
    }
  }, 60000);
  it('comes after all the other cartoons', () => { const saints = ['Peter', 'Cuthbert'] as unknown as Parameters<typeof sheetOf>[1], n = layersOf(2); expect(layersOf(2, true)).toBe(n + KIN); expect(sheetOf('wells', saints, n, false)).toEqual(kin('wells', 0)); expect(sheetOf('wells', saints, n + KIN - 1, true).length).toBe((w * h * 4) / 4); });
  it('is in more than half of the buildings, in one window, where nothing hides him', () => {
    let has = 0; const where = new Set<string>(); for (let i = 0; i < 80; i++) {
      const salt = `tree ${i}`, history = historyOf(salt), { jesse } = history; if (!jesse) { expect(history.events.some((e) => e.see === 'tree of Jesse')).toBe(false); continue; } has++; where.add(jesse.where);
      expect(history.events.filter((e) => e.see === 'tree of Jesse').map((e) => e.year), salt).toEqual([jesse.year]); expect(jesse.year).toBeGreaterThan(1145); if (jesse.fresh) expect(jesse.year).toBeGreaterThan(1840);
      if (i > 24) continue; const p = planOf(salt), pictures = picturesOf(p), drawn = pictures.designs.map((d, n) => [d[3], n]).filter(([d]) => d === DRAW.tree).map(([, n]) => n); expect(drawn, salt).toEqual([jesse.where === 'east' ? pictures.east : pictures.lady.east]); expect(pictures.tree).toBe(drawn[0]); expect(furnish(p).spots['tree of Jesse'], salt).toBeDefined();
      const d = pictures.designs[drawn[0]]; expect(d[13], `${salt}: the arms under him`).toBeLessThan(1.7); if (jesse.where === 'lady') expect(d[13]).toBe(0);
    }
    expect(has).toBeGreaterThan(36); expect(has).toBeLessThan(66); expect(where).toEqual(new Set(['east', 'lady']));
  }, 60000);
});
