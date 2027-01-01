import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/capital';
import { buildFont, fontOf, signature, topOf } from '../src/nave/font';
import { furnish } from '../src/nave/furnish';
import { historyOf, type FontKind, type Lid } from '../src/nave/history';
import { planOf } from '../src/nave/plan';

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const KINDS: FontKind[] = ['tournai', 'tub', 'lead', 'early', 'decorated', 'perp', 'classical', 'gothic', 'boulder', 'leaves', 'stack'], LIDS: Lid[] = ['none', 'lid', 'spire', 'dome'];
const within = (salt: string, kind: FontKind, lid: Lid, west = true) => { const h = historyOf(salt); return planOf(salt, { ...h, font: { kind, lid, year: 1500, raised: 1500, west } }); };
describe('the font', () => {
  it('is in every building, in many forms, and mostly old', () => {
    const n = new Map<string, number>(), all = Array.from({ length: 300 }, (_, i) => historyOf(`f${i}`)); for (const h of all) { n.set(h.font.kind, (n.get(h.font.kind) ?? 0) + 1); expect(h.font.raised).toBeGreaterThanOrEqual(h.font.year); expect(h.events.some((e) => e.see === 'font')).toBe(true); expect(h.font.kind === 'table').toBe(h.font.kind === 'table' && h.work.kind === 'water'); }
    for (const k of [...KINDS, 'table']) expect(n.get(k) ?? 0, k).toBeGreaterThan(0); expect(Math.max(...n.values())).toBeLessThan(100); expect(['boulder', 'leaves', 'stack'].reduce((s, k) => s + n.get(k)!, 0)).toBeLessThan(45);
  });
  it('is the same again for the same salt', () => { const [a, b] = [0, 1].map(() => buildFont(within('wells', 'perp', 'spire'))); expect(a.stone.verts.length).toBe(b.stone.verts.length); expect(a.stone.verts[999].p).toEqual(b.stone.verts[999].p); expect(a.sites).toEqual(b.sites); });
  it.each(KINDS)('is sound and keeps to its place: %s', (kind) => {
    for (const [i, lid] of LIDS.entries()) for (const salt of ['a', 'b', 'c'].map((s) => `${kind} ${s}${i}`)) {
      const p = within(salt, kind, lid, i % 2 === 0), f = fontOf(p)!, { stone, sites } = buildFont(p), said = `${salt}: ${signature(f)}`, corner = f.steps.sides === 8 ? 1.1 : 1.45; let out = 0, low = 0, odd = 0;
      for (const v of stone.verts) { out = Math.max(out, Math.hypot(v.p[0], v.p[1])); low = Math.min(low, v.p[2]); if (![...v.p, ...v.n, v.open, v.u, v.v].every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.01 || v.open < 0) odd++; }
      expect(odd, said).toBe(0); expect(out, said).toBeLessThan(f.reach * corner + 0.03); expect(low, said).toBeGreaterThan(-0.01); if (!f.chain) expect(topOf(stone), said).toBeLessThan(f.top); expect(f.reach).toBeLessThan(1.75);
      // Faces look the way they are lit. A few at sharp tips may not.
      const { index } = stone; let wrong = 0; for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [index[i], index[i + 1], index[i + 2]].map((j) => stone.verts[j]), n = cross([b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]], [c.p[0] - a.p[0], c.p[1] - a.p[1], c.p[2] - a.p[2]]); if (Math.hypot(...n) > 1e-7 && n[0] * a.n[0] + n[1] * a.n[1] + n[2] * a.n[2] < 0) wrong++; }
      expect(wrong / (index.length / 3), said).toBeLessThan(0.02); expect(index.length / 3, said).toBeLessThan(420e3);
      // Carvings stand on the side that they look out from.
      for (const s of sites) { const r = Math.hypot(s.at[0], s.at[1]); expect(s.at[0] * Math.cos(s.yaw) + s.at[1] * Math.sin(s.yaw), said).toBeGreaterThan(r * 0.7); expect(s.at[2]).toBeLessThan(f.rim); }
    }
  }, 60000);
  it('has a place to itself', () => {
    for (let i = 0; i < 80; i++) {
      const p = planOf(`font ${i}`), f = fontOf(p), q = furnish(p); expect(q.spots.font).toBeDefined(); if (!f) { expect(q.pool).toBeDefined(); continue; }
      const [x, y] = f.at, near = q.solid.filter((b) => b.lo[0] < x + f.reach && b.hi[0] > x - f.reach && b.lo[1] < y + f.reach && b.hi[1] > y - f.reach); expect(near.length, `font ${i}`).toBe(1);
      for (const b of q.bays) { expect(b.boxes.length, `font ${i}`).toBeLessThan(3); if (b.ledger) expect(Math.abs(b.ledger.x - x) > f.reach + 0.4 || Math.abs(b.ledger.y - y) > f.reach + 0.9, `font ${i}`).toBe(true); }
      const { from } = q.spots.font; for (const s of q.solid) expect(from[0] < s.lo[0] - 0.2 || from[0] > s.hi[0] + 0.2 || from[1] < s.lo[1] - 0.2 || from[1] > s.hi[1] + 0.2, `font ${i}`).toBe(true);
    }
  });
});
