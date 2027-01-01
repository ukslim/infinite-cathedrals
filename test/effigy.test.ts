import { describe, expect, it } from 'vitest';
import { Builder, dot, M, type Vert } from '../src/geometry/mesh';
import { lay, type Estate } from '../src/nave/effigy';
import { furnish } from '../src/nave/furnish';
import { planOf } from '../src/nave/plan';
import { handOf, headOf, normalsOf, PRAYING, somebody, weather, type Kind } from '../src/people/face';
import { model } from '../src/people/clay';
import { stream } from '../src/rng';

const spread = (v: Vert[], c: number) => { let lo = Infinity, hi = -Infinity; for (const { p } of v) { lo = Math.min(lo, p[c]); hi = Math.max(hi, p[c]); } return [lo, hi]; };
describe('faces and hands', () => {
  it('are all different, and all the size of a face', () => {
    const seen = new Set<string>();
    for (const kind of ['man', 'old man', 'woman', 'old woman'] as Kind[]) for (let i = 0; i < 12; i++) {
      const { p } = headOf(somebody(stream('t', kind, i), kind)), x = p.filter((_, k) => k % 3 === 0), y = p.filter((_, k) => k % 3 === 1), wide = Math.max(...x) - Math.min(...x), tall = Math.max(...y); seen.add(wide.toFixed(5) + tall.toFixed(5));
      expect(wide, `${kind} ${i}`).toBeGreaterThan(0.13); expect(wide).toBeLessThan(0.22); expect(tall).toBeGreaterThan(0.08); expect(tall).toBeLessThan(0.17);
    }
    expect(seen.size).toBe(48);
  });
  it('wear down without falling apart', () => {
    const s = headOf({}), noses = () => Math.max(...s.p.filter((_, k) => k % 3 === 2)), before = noses(); weather(s, 8); expect(noses()).toBeLessThan(before); expect(noses()).toBeGreaterThan(before - 0.02); expect(normalsOf(s).every(Number.isFinite)).toBe(true); expect(handOf(PRAYING).p.every(Number.isFinite)).toBe(true);
  });
  it('soft lumps give a closed skin that faces outwards', () => {
    const s = model([{ a: [0, 0, 0], b: [0.1, 0, 0], ra: 0.05, rb: 0.04 }], 0.008), n = normalsOf(s), edges = new Map<string, number>(); for (let i = 0; i < n.length; i += 3) if (s.p[i] < 0) expect(dot([n[i], n[i + 1], n[i + 2]], [s.p[i], s.p[i + 1], s.p[i + 2]])).toBeGreaterThan(0);
    for (let f = 0; f < s.faces.length; f += 4) for (let k = 0; k < 4; k++) { const e = [s.faces[f + k], s.faces[f + ((k + 1) % 4)]].sort((a, b) => a - b).join(); edges.set(e, (edges.get(e) ?? 0) + 1); } expect([...edges.values()].every((v) => v === 2)).toBe(true);
  });
});
describe('effigies', () => {
  it('lie on their slabs, whoever they are', () => {
    for (const who of ['lady', 'knight', 'bishop'] as Estate[]) for (let i = 0; i < 4; i++) {
      const b = new Builder(); lay(b, stream('t', who, i), who, [5, 2, 1], 0.95, M.alabaster, 0.6, i / 3); const said = `${who} ${i}`, [x0, x1] = spread(b.verts, 0), [y0, y1] = spread(b.verts, 1), [z0, z1] = spread(b.verts, 2);
      expect(x0, said).toBeGreaterThan(5 - 0.5); expect(x1, said).toBeLessThan(5 + 0.5); expect(y0, said).toBeGreaterThan(2 - 1.06); expect(y1, said).toBeLessThan(2 + 1.06); expect(z0, said).toBeGreaterThan(0.96); expect(z1, said).toBeLessThan(1.6);
      for (const v of b.verts) { expect(Number.isFinite(v.p[0] + v.n[0] + v.open)).toBe(true); expect(v.open).toBeGreaterThan(0.05); expect(v.open).toBeLessThanOrEqual(1); } expect(b.verts.length).toBeLessThan(110000);
    }
  });
  it('are found in every building, over a chest', () => {
    const kinds = new Set<string>(); for (let i = 0; i < 30; i++) { const f = furnish(planOf(`e${i}`)), them = f.things.filter((t) => t.name.startsWith('effigy')); expect(them.length, `e${i}`).toBeGreaterThan(0); expect(f.spots.effigy).toBeDefined(); for (const t of them) { kinds.add(t.name); expect(f.things.some((q) => q.name === t.name.replace('effigy', 'tomb'))).toBe(true); } const { from } = f.spots.effigy; for (const s of f.solid) expect(from[0] < s.lo[0] - 0.2 || from[0] > s.hi[0] + 0.2 || from[1] < s.lo[1] - 0.2 || from[1] > s.hi[1] + 0.2, `e${i}`).toBe(true); }
  });
});
