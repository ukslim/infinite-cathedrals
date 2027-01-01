import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/capital';
import { Builder } from '../src/geometry/mesh';
import { historyOf, type Work } from '../src/nave/history';
import { madeFor } from '../src/nave/modern';
import { planOf } from '../src/nave/plan';

const KINDS: Work[] = ['water', 'birds', 'boat', 'rods', 'pilgrims', 'strings', 'cloths', 'tree'], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
describe('the new work', () => {
  it('differs from building to building, and is the last thing but for what came after it', () => {
    const n = new Map<Work, number>(); for (let i = 0; i < 300; i++) { const { work, events } = historyOf(`m${i}`); n.set(work.kind, (n.get(work.kind) ?? 0) + 1); expect(events.filter((e) => e.see === 'sculpture').map((e) => e.year)).toEqual([work.year]); expect(work.year).toBeGreaterThan(1960); }
    for (const k of KINDS) expect(n.get(k), k).toBeGreaterThan(12);
  });
  it.each(KINDS)('is sound whatever building it is put in: %s', (kind) => {
    for (const salt of ['wells', 'york', 'salt 3', 'ely', 'a7']) {
      const p = planOf(salt, { ...historyOf(salt), work: { kind, year: 2000 } }), { parts, solid, shade = solid } = madeFor(p, 1), said = `${kind} in ${salt}`; let all = 0, wrong = 0; expect(shade.length, said).toBeLessThanOrEqual(2); expect(new Set(parts.map((q) => q.name)).size).toBe(parts.length);
      for (const { at, reach, carve, name } of parts) {
        const b = new Builder(), again = new Builder(); carve(b); carve(again); expect(again.verts.length, said).toBe(b.verts.length); expect(again.verts[7].p, said).toEqual(b.verts[7].p);
        for (const v of b.verts) { if (![...v.p, ...v.n, v.open, v.u, v.v].every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.02) throw new Error(`${said}, ${name}: bad vertex ${JSON.stringify(v)}`); if (v.p.some((x, i) => Math.abs(x - at[i]) > reach) || v.p[2] < -0.05 || v.open > 1) throw new Error(`${said}, ${name}: ${v.p} is out of place`); }
        const { index } = b; for (let i = 0; i < index.length; i += 3) { const [q, r, s] = [index[i], index[i + 1], index[i + 2]].map((j) => b.verts[j]), n = cross([r.p[0] - q.p[0], r.p[1] - q.p[1], r.p[2] - q.p[2]], [s.p[0] - q.p[0], s.p[1] - q.p[1], s.p[2] - q.p[2]]); if (Math.hypot(...n) > 1e-7 && n[0] * q.n[0] + n[1] * q.n[1] + n[2] * q.n[2] < 0) wrong++; } all += index.length / 3;
      }
      expect(wrong / all, said).toBeLessThan(0.03); // thin wires are pinched where they turn upright expect(all, said).toBeLessThan(600e3); if (salt === 'wells') console.log(kind, Math.round(all / 1000), 'thousand triangles');
    }
  }, 30000);
});
