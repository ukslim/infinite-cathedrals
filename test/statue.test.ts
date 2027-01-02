import { describe, expect, it } from 'vitest';
import { Builder, M } from '../src/geometry/mesh';
import { altarAt, ALTAR, nichesOf } from '../src/nave/choir';
import { furnish } from '../src/nave/furnish';
import { historyOf } from '../src/nave/history';
import { planOf } from '../src/nave/plan';
import { localSaint, SAINTS, type Saint } from '../src/nave/saintly';
import { stand } from '../src/nave/statue';
import { stream } from '../src/rng';

describe('saints', () => {
  it.each(Object.keys(SAINTS) as Saint[])('fit their niches, whoever they are: %s', (who) => {
    for (const i of [0, 1]) {
      const b = new Builder(), said = `${who} ${i}`, room = 0.28; stand(b, stream('t', who, i), who, [0, 5, 1], 0.96, room, M.dressed, i * 0.7); let top = 0;
      for (const v of b.verts) { expect(Number.isFinite(v.p[0] + v.p[1] + v.p[2] + v.n[0] + v.n[1] + v.open), said).toBe(true); expect(Math.abs(v.p[1] - 5), said).toBeLessThan(room); expect(v.p[0], said).toBeGreaterThan(-0.2); expect(v.p[0], said).toBeLessThan(0.24); expect(v.p[2], said).toBeGreaterThan(0.98); expect(v.open).toBeLessThanOrEqual(1); top = Math.max(top, v.p[2]); }
      expect(top, said).toBeGreaterThan(1.75); expect(top, said).toBeLessThan(1.99); expect(b.verts.length, said).toBeLessThan(who === 'Virgin' ? 130000 : 115000);
    }
  });
  it('are told of, and nobody has two places', () => {
    let filled = 0, seen = new Set<string>(); for (let i = 0; i < 60; i++) {
      const h = historyOf(`n${i}`), { spared, saints, restored } = h.altar, all = [...spared, ...(saints?.who ?? [])].map((q) => q.who); expect(spared.length > 0).toBe(h.altar.kind === 'niches'); expect(new Set(all).size).toBe(all.length); all.forEach((w) => seen.add(w));
      for (const row of [spared, saints?.who ?? []]) expect(new Set(row.map((q) => `${q.s}${q.i}`)).size).toBe(row.length);
      if (saints) { filled++; expect(restored).toBeDefined(); expect(saints.who.length).toBe(6); expect(saints.who.some((q) => q.who === localSaint(h.saint))).toBe(true); expect(h.events.some((e) => e.see === 'saints' && e.text.includes(`St ${h.saint}`))).toBe(true); }
    }
    expect(filled).toBeGreaterThan(5); expect(filled).toBeLessThan(28); expect(seen.size).toBeGreaterThan(12);
  });
  it('stand behind the altar, where a visitor can look at them', () => {
    for (let i = 0; i < 24; i++) { const p = planOf(`n${i}`), f = furnish(p), them = f.things.filter((t) => t.name.startsWith('saint ')), { altar } = p.history; expect(them.length).toBe(altar.spared.length + (altar.saints?.who.length ?? 0)); for (const t of them) { expect(Math.abs(t.at[0])).toBeLessThan(ALTAR.half - nichesOf(p).a); expect(t.at[1]).toBe(altarAt(p)); } if (altar.kind !== 'niches') { expect(f.spots.saints).toBeUndefined(); continue; } expect(f.spots.saints.from[1]).toBeLessThan(altarAt(p) - ALTAR.rail - 0.3); }
  });
});
