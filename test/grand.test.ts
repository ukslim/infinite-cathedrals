import { describe, expect, it } from 'vitest';
import { Builder } from '../src/geometry/mesh';
import { furnish } from '../src/nave/furnish';
import { grand, ROOM, SIZE, type Canopied } from '../src/nave/grand';
import { historyOf } from '../src/nave/history';
import { bayAt } from '../src/nave/layout';
import { carveThing } from '../src/nave/pieces';
import { planOf } from '../src/nave/plan';

describe('canopies over tombs', () => {
  it('stand where they should, leave room for the chest, and are not too heavy', () => {
    for (const kind of ['gables', 'gable', 'cage'] as Canopied[]) {
      const b = new Builder(); grand(b, kind, [0, 1, 2, 3]); expect(b.verts.length, kind).toBeLessThan(330000); let low = 9, high = 0;
      for (const { p, n } of b.verts) { for (const v of [...p, ...n]) if (!Number.isFinite(v)) throw new Error(kind); low = Math.min(low, p[2]); high = Math.max(high, p[2]); if (p[2] > ROOM.step + 0.11 && p[2] < 1.5 && Math.abs(p[0]) < ROOM.hx - 0.05 && Math.abs(p[1]) < ROOM.hy - 0.05) throw new Error(`${kind} is in the way at ${p.map((v) => v.toFixed(2))}`); if (p[2] < 1.9 && (Math.abs(p[0]) > SIZE.wide + 0.001 || Math.abs(p[1]) > SIZE.half + 0.001)) throw new Error(`${kind} sticks out at ${p.map((v) => v.toFixed(2))}`); }
      expect(low, kind).toBeGreaterThan(-0.01); expect(high, kind).toBeGreaterThan(3); expect(high, kind).toBeLessThan(4.7);
    }
  });
  it('are built where the history says, over somebody, with two boxes of shade at most', () => {
    const seen = new Set<string>();
    for (const s of ['wells', 'york', 'ely', 'lincoln', '3', '7', 'h', 'norwich', 'truro', 'durham', 'e']) {
      const p = planOf(s), f = furnish(p), them = f.things.filter((t) => t.name.startsWith('canopy ')); expect(them.length, s).toBe(p.history.grand.length); expect(f.spots['canopied tomb'], s).toBeDefined(); for (const b of f.bays) expect(b.boxes.length, s).toBeLessThan(3);
      for (const t of them) {
        const where = t.name.slice(7), lies = f.things.find((q) => q.name === `effigy ${where}`), { box: [lo, hi] } = carveThing(f, t.name, 4), [bay] = where.split('/').map(Number); expect(lies, `${s} ${where}`).toBeDefined();
        for (const c of [lo, hi]) expect(Math.hypot(c[0] - t.at[0], c[1] - t.at[1], c[2] - t.at[2]), s).toBeLessThan(t.reach + 0.35);
        // Clear of the piers at both ends of the bay, except for the foot of the step.
        expect(Math.abs(t.at[1] - bayAt(p, bay)), s).toBeLessThan(0.01); expect(p.bay / 2 - p.pier.core - SIZE.half, s).toBeGreaterThan(0); seen.add(p.history.grand.map((q) => q.kind).join());
      }
    }
    expect(seen.size).toBeGreaterThan(3);
  });
  it('are as old as the history says', () => {
    for (let i = 0; i < 200; i++) { const h = historyOf(`n${i}`); expect(h.grand.length).toBeGreaterThan(0); for (const q of h.grand) { expect(q.year).toBeGreaterThan(h.arms.nave.year); expect(q.year).toBeLessThan(1545); } expect(h.events.filter((e) => e.see === 'canopied tomb').length).toBe(h.grand.length); }
  });
});
