import { describe, expect, it } from 'vitest';
import { cross, dot, sub } from '../src/geometry/mesh';
import { buildAltar } from '../src/nave/altar';
import type { Bay } from '../src/nave/build';
import { ALTAR, altarAt, choirOf, organAt } from '../src/nave/choir';
import { furnish } from '../src/nave/furnish';
import { historyOf } from '../src/nave/history';
import { layout, type MeshName } from '../src/nave/layout';
import { buildOrgan } from '../src/nave/organ';
import { type Plan, planOf } from '../src/nave/plan';
import { buildStallEnd, buildStalls, buildTurned } from '../src/nave/stalls';
import { keepIn, piers } from '../src/nave/walk';

const plans = ['wells', 'ely', 'york', 'durham', 'salt 6', 'salt 7'].map((s) => ({ s, p: planOf(s) }));
const made: [MeshName, (p: Plan) => Bay][] = [['stalls', buildStalls], ['turned', buildTurned], ['stallEnd', buildStallEnd], ['altar', buildAltar], ['organ', buildOrgan]];

describe('the eastern arm', () => {
  for (const [mesh, build] of made) it(`${mesh}: sound, inside its box, with triangles that agree with their normals`, () => {
    for (const { s, p } of plans) {
      const { stone: b, blockers } = build(mesh === 'organ' ? p : { ...p.arms.quire, history: p.history, cross: p.cross }), at = layout(p).find((q) => q.mesh === mesh)!, [lo, hi] = at.box, c = [1, 0, -1, 0][at.quarters], n = [0, 1, 0, -1][at.quarters]; let bad = 0, outside = 0, torn = 0;
      for (const q of [b, blockers]) for (const v of q.verts) {
        const w = [c * v.p[0] - n * v.p[1] + at.at[0], n * v.p[0] + c * v.p[1] + at.at[1], v.p[2]];
        if (![...w, ...v.n].every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.02) bad++;
        if (w.some((x, k) => x < lo[k] - 0.02 || x > hi[k] + 0.02)) outside++;
      }
      for (let i = 0; i < b.index.length; i += 3) { const [A, B, C] = [0, 1, 2].map((k) => b.verts[b.index[i + k]]), m = cross(sub(B.p, A.p), sub(C.p, A.p)), l = Math.hypot(...m); if (l > 1e-7 && [A, B, C].some((v) => dot(m, v.n) / l < -0.35)) torn++; }
      expect({ s, bad, outside, torn: torn / (b.index.length / 3) < 0.01 || torn }).toEqual({ s, bad: 0, outside: 0, torn: true });
    }
  });
  it('lets a visitor walk between the stalls to the altar rail, but not over it', () => {
    for (const { s, p } of [...plans, ...Array.from({ length: 12 }, (_, i) => ({ s: `salt ${i + 30}`, p: planOf(`salt ${i + 30}`) }))]) {
      const round = piers(p), { solid } = furnish(p), rail = altarAt(p) - ALTAR.rail, at = (x: number, y: number) => { const e: [number, number, number] = [x, y, 1.65]; keepIn(p, round, solid, e); return e; };
      for (let y = p.cross.y; y < rail - 0.6; y += 0.4) expect(at(0, y), s).toEqual([0, y, 1.65]);
      expect(at(0, altarAt(p) - ALTAR.reach + 0.1)[1], s).toBeLessThan(altarAt(p) - ALTAR.reach); expect(at(1.5, rail - 0.1)[1], s).toBeLessThan(rail - 0.15); expect(Math.abs(at(3.4, choirOf(p).from + 2)[0]), s).not.toBeCloseTo(3.4, 2);
    }
  });
  it('gives every building an organ, on the screen only where no cross stands', () => {
    const all = Array.from({ length: 60 }, (_, i) => historyOf(`salt ${i}`)); expect(new Set(all.map((h) => `${h.organ.style} ${h.organ.place}`)).size).toBe(4);
    for (const h of all) { expect(h.organ.place === 'screen').toBe(!h.rood); for (const see of ['organ', 'stalls', 'altar']) expect(h.events.some((e) => e.see === see)).toBe(true); }
    for (const { p } of plans) expect(organAt(p).every(Number.isFinite)).toBe(true);
  });
});
