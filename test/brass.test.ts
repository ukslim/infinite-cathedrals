import { describe, expect, it } from 'vitest';
import { brass, PLATE, SLAB, type Brass } from '../src/glass/brass';
import { LETTERS, lengthOf } from '../src/nave/blackletter';
import { familiesOf } from '../src/nave/families';
import { furnish } from '../src/nave/furnish';
import { historyOf } from '../src/nave/history';
import { brassText, numeral } from '../src/nave/inscriptions';
import { carveThing } from '../src/nave/pieces';
import { planOf } from '../src/nave/plan';

const SALTS = ['wells', 'york', 'ely', 'lincoln', '3', '7', '8', 'norwich', 'truro', 'salisbury'];

describe('brasses', () => {
  it('have somebody engraved on them, and leave their shape behind when they are stolen', () => {
    const arms = familiesOf('a')[0].arms;
    for (const who of ['knight', 'lady', 'bishop'] as const) {
      const b: Brass = { kind: 'brass', who, arms, stolen: 0, seed: 4, part: 1 }, size = 256, whole = brass('a', b, size), robbed = brass('a', { ...b, stolen: 2 }, size); let metal = 0, ink = 0, gone = 0, odd = 0;
      for (let o = 0; o < whole.length; o += 4) { const inside = whole[o] < 188; if (inside) metal++; if (inside && whole[o + 3] < 128) ink++; if (robbed[o + 2] > 128 && inside) gone++; if (robbed[o] !== whole[o]) odd++; }
      const all = size * size; expect(metal / all, who).toBeGreaterThan(0.15); expect(metal / all, who).toBeLessThan(0.6); expect(ink / metal, who).toBeGreaterThan(0.05); expect(ink / metal, who).toBeLessThan(0.6); expect(gone, who).toBe(metal); expect(odd, who).toBe(0);
    }
  });
  it('can be read: every letter is known, and the year is written as clerks wrote it', () => {
    expect(numeral(1383)).toBe('m ccc lxxxiii'); expect(numeral(1400)).toBe('m cccc'); expect(numeral(1505)).toBe('m ccccc v'); expect(numeral(1494)).toBe('m cccc xciv');
    for (const family of [...new Set(SALTS.flatMap((s) => familiesOf(s)))]) for (const who of ['knight', 'lady', 'bishop'] as const) for (const year of [1380, 1460]) for (const { text } of brassText('a', family.name, family, who, year).lines) { for (const ch of text) expect(LETTERS.has(ch), `${ch} in ${text}`).toBe(true); expect(lengthOf(text), text).toBeLessThan(190); }
  });
  it('lie flat in the nave, clear of whatever stands or lies there', () => {
    for (const s of SALTS) {
      const p = planOf(s), f = furnish(p), them = f.things.filter((t) => t.name.startsWith('brass ')); expect(them.length, s).toBeGreaterThan(0); expect(f.spots.brass, s).toBeDefined();
      for (const t of them) {
        const { box: [lo, hi] } = carveThing(f, t.name, 1); expect(hi[2], s).toBeLessThan(0.01); expect(hi[0] - lo[0]).toBeCloseTo(SLAB.wide, 2); expect(hi[1] - lo[1]).toBeCloseTo(SLAB.high, 2);
        const off = (a: number, b: number, c: number, d: number) => a > hi[0] || b < lo[0] || c > hi[1] || d < lo[1];
        for (const q of f.solid) expect(off(q.lo[0], q.hi[0], q.lo[1], q.hi[1]), `${s} ${t.name}`).toBe(true); for (const { ledger: l } of f.bays) if (l) expect(off(l.x - l.half, l.x + l.half, l.y - l.half * 2, l.y + l.half * 2), `${s} ${t.name}`).toBe(true);
      }
      for (let i = 0; i < them.length; i++) for (let j = 0; j < i; j++) expect(Math.abs(them[i].at[0] - them[j].at[0]) > SLAB.wide || Math.abs(them[i].at[1] - them[j].at[1]) > SLAB.high, s).toBe(true);
    }
    expect(PLATE.x * 2 + PLATE.wide).toBeCloseTo(SLAB.wide, 3);
  });
  it('are as old as the history says, and the first is never wholly lost', () => {
    for (let i = 0; i < 200; i++) { const h = historyOf(`n${i}`); expect(h.brasses.length).toBeGreaterThan(1); expect(h.brasses[0].stolen).toBeLessThan(2); for (const q of h.brasses) { expect(q.year).toBeGreaterThan(h.arms.nave.year); expect(q.year).toBeLessThan(1545); } expect(h.events.some((e) => e.see === 'brass')).toBe(true); }
  });
});
