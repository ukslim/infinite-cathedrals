import { describe, expect, it } from 'vitest';
import { buildAltar } from '../src/nave/altar';
import { Builder, cross, dot, sub } from '../src/geometry/mesh';
import { gilt, GOLD } from '../src/glass/gilt';
import { ALTAR, altarAt } from '../src/nave/choir';
import { furnish } from '../src/nave/furnish';
import { historyOf } from '../src/nave/history';
import { layout } from '../src/nave/layout';
import { planOf } from '../src/nave/plan';

const KINDS = ['niches', 'riddels', 'ciborium', 'classical', 'winged', 'mosaic'] as const, salts = Array.from({ length: 90 }, (_, i) => `n${i}`), of = (k: string, n: number) => salts.filter((s) => historyOf(s).altar.kind === k).slice(0, n);

describe('high altars', () => {
  it('are of six kinds, the old wall most often, and the history tells of each', () => {
    const count: Record<string, number> = {};
    for (const s of salts) {
      const h = historyOf(s), told = h.events.filter((e) => e.see === 'altar'); count[h.altar.kind] = (count[h.altar.kind] ?? 0) + 1; expect(told.length, s).toBeGreaterThan(1);
      expect(h.events.map((e) => e.year), s).toEqual(h.events.map((e) => e.year).sort((a, b) => a - b));
      if (h.altar.kind !== 'niches') { expect(told.some((e) => e.text.includes('pulled down')), s).toBe(true); expect(told[told.length - 1].year, s).toBeGreaterThan(1660); expect(h.altar.saints, s).toBeUndefined(); }
    }
    for (const k of KINDS) expect(count[k], k).toBeGreaterThan(2); expect(count.niches).toBeGreaterThan(30);
  });
  it.each(KINDS)('are sound, and lie in the box that says when to draw them: %s', (kind) => {
    for (const s of of(kind, kind === 'niches' ? 1 : 4)) {
      const p = planOf(s), y = altarAt(p), { stone: b } = buildAltar({ ...p.arms.quire, history: p.history, cross: p.cross }), { box: [lo, hi] } = layout(p).find((q) => q.mesh === 'altar')!; let top = 0, bad = 0, out = 0, torn = 0;
      // Built facing -x, then turned to face west: what is at x, y stands at -y, x.
      for (const { p: [vx, vy, vz], n } of b.verts) { if (!Number.isFinite(vx + vy + vz) || Math.abs(Math.hypot(...n) - 1) > 0.02) bad++; if (-vy < lo[0] || -vy > hi[0] || y + vx < lo[1] || y + vx > hi[1] || vz > hi[2]) out++; top = Math.max(top, vz); }
      for (let i = 0; i < b.index.length; i += 3) { const [A, B, C] = [0, 1, 2].map((k) => b.verts[b.index[i + k]]), m = cross(sub(B.p, A.p), sub(C.p, A.p)), l = Math.hypot(...m); if (l > 1e-7 && [A, B, C].some((v) => dot(m, v.n) / l < -0.35)) torn++; }
      expect({ s, bad, out, torn: torn / (b.index.length / 3) < 0.01 || torn }).toEqual({ s, bad: 0, out: 0, torn: true }); expect(top, s).toBeGreaterThan(ALTAR.wall(p)); expect(b.verts.length, s).toBeLessThan(620000);
    }
  });
  it('have their paintings where the frames are, each board a picture of its own, mostly gold', () => {
    for (const kind of ['winged', 'mosaic'] as const) for (const s of of(kind, 2)) {
      const p = planOf(s), { things, boards, hung, spots } = furnish(p), y = altarAt(p), all = things.filter((t) => t.name.startsWith('altarpiece')), used = new Set<number>(); expect(all.length, s).toBe(kind === 'winged' ? 8 : 16); expect(spots.altarpiece, s).toBeDefined();
      for (const t of all) {
        const b = new Builder(); t.carve(b); expect(b.verts.length).toBe(4); const n = b.verts[0].layer!, f = boards[n]; used.add(n); if (f.kind !== 'gilt') throw new Error(`${t.name} shows ${f.kind}`);
        for (const v of b.verts) { expect(Math.hypot(...sub(v.p, t.at)), t.name).toBeLessThan(t.reach); expect(v.n[1], t.name).toBeLessThan(-0.8); expect(v.p[1]).toBeLessThan(y); expect(v.p[2]).toBeGreaterThan(1.5); }
        // Whoever looks at it sees the left of the picture on the left, which is north.
        const left = b.verts.filter((v) => v.u === 0), right = b.verts.filter((v) => v.u === 1); expect(Math.max(...left.map((v) => v.p[0]))).toBeLessThan(Math.min(...right.map((v) => v.p[0]))); expect(hung[n]).toEqual(t.at);
      }
      expect(used.size).toBe(all.length);
      // Something is painted in the middle, and the ground is gold.
      const f = boards[[...used][kind === 'winged' ? 1 : 3]]; if (f.kind !== 'gilt') continue; const data = gilt(s, f, 96); let gold = 0, paint = 0; for (let o = 0; o < data.length; o += 4) { const d = Math.hypot(data[o] - GOLD[0], data[o + 1] - GOLD[1], data[o + 2] - GOLD[2]); if (d < 3) gold++; else if (d > 40) paint++; } expect(gold / (96 * 96), s).toBeGreaterThan(0.15); expect(paint / (96 * 96), s).toBeGreaterThan(0.1);
    }
  });
  it('can be looked at from in front', () => { for (const k of KINDS) for (const s of of(k, 2)) { const p = planOf(s), { spots } = furnish(p); expect(spots.altar.from[1], s).toBeLessThan(altarAt(p) - ALTAR.railed - 0.3); } });
});
