import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/capital';
import { Builder, M } from '../src/geometry/mesh';
import { furnish } from '../src/nave/furnish';
import { monumentText } from '../src/nave/inscriptions';
import { familiesOf } from '../src/nave/families';
import { MONUMENT, monument, MONUMENTS, TALL } from '../src/nave/monument';
import { planOf } from '../src/nave/plan';

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const SALTS = ['wells', 'ely', 'salt 3', 'york', 'exeter', 'durham'];
describe('monuments on the walls', () => {
  it('gives every building one to three, each of its own time, in bays of their own', () => {
    const counts = new Set<number>(), kinds = new Set<string>();
    for (const salt of [...SALTS, ...Array.from({ length: 24 }, (_, i) => `m ${i}`)]) {
      const p = planOf(salt), f = furnish(p), all = f.things.filter((t) => t.name.startsWith('monument ')), { monuments } = p.history; counts.add(all.length); expect(all.length, salt).toBe(monuments.length);
      for (const { kind, year } of monuments) { kinds.add(kind); const [a, b] = { couple: [1598, 1639], bust: [1712, 1774], mourner: [1784, 1831] }[kind]; expect(year).toBeGreaterThanOrEqual(a); expect(year).toBeLessThanOrEqual(b); const see = { couple: 'kneeling couple', bust: 'bust', mourner: 'mourner' }[kind]; expect(f.spots[see], `${salt} ${see}`).toBeDefined(); expect(p.history.events.some((e) => e.see === see)).toBe(true); }
      for (const m of all) for (const t of f.things) if (t !== m && /^(station|tablet|monument|walled)/.test(t.name) && Math.sign(t.at[0]) === Math.sign(m.at[0]) && Math.abs(t.at[0]) > 11) expect(Math.abs(t.at[1] - m.at[1]), `${salt} ${m.name} ${t.name}`).toBeGreaterThan(1.9);
      expect(f.bays.every((b) => b.boxes.length < 3)).toBe(true);
    }
    expect(counts).toEqual(new Set([1, 2, 3])); expect(kinds.size).toBe(3);
  });
  it.each(MONUMENTS)('builds it soundly, within its bounds: %s', (kind) => {
    for (const salt of SALTS) for (const sill of [2.35, 2.6]) {
      const b = new Builder(), said = `${kind} ${salt} ${sill}`; monument(b, planOf(salt), kind, sill, { layer: 3, coat: 1 }); let odd = 0, wrong = 0, wide = 0, low = 9, high = 0, out = 0, back = 9; const page: V3[] = [];
      b.verts.forEach((v, i) => { if (![...v.p, ...v.n, v.open].every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.01 || v.open < 0 || v.open > 1.001) odd++; wide = Math.max(wide, Math.abs(v.p[1])); low = Math.min(low, v.p[2]); high = Math.max(high, v.p[2]); out = Math.max(out, -v.p[0]); back = Math.min(back, -v.p[0]); if ([M.lettered, M.gilded].includes(b.mats[i] as never)) page.push(v.p); });
      const { index } = b; for (let i = 0; i < index.length; i += 3) { const [q, r, s] = [0, 1, 2].map((k) => b.verts[index[i + k]]), n = cross(sub(r.p, q.p), sub(s.p, q.p)); if (Math.hypot(...n) > 1e-8 && n[0] * q.n[0] + n[1] * q.n[1] + n[2] * q.n[2] < 0) wrong++; }
      expect(odd, said).toBe(0); expect(wrong / (index.length / 3), said).toBeLessThan(0.02); expect(wide, said).toBeLessThan(MONUMENT.half + 0.08); expect(out, said).toBeLessThan(MONUMENT.deep + 0.1); expect(low, said).toBeGreaterThan(-0.01); expect(high, said).toBeLessThan(sill + 0.55); expect(high, said).toBeGreaterThan(sill); expect(back, said).toBeGreaterThan(-0.12); expect(index.length / 3, said).toBeLessThan(260e3);
      const ys = page.map((q) => q[1]), zs = page.map((q) => q[2]); expect((Math.max(...zs) - Math.min(...zs)) / (Math.max(...ys) - Math.min(...ys)), said).toBeCloseTo(TALL[kind], 2); expect(Math.max(...page.map((q) => -q[0]))).toBeGreaterThan(0.47); // in front of the bench
    }
  }, 120000);
  it('has words for everybody', () => { for (const salt of SALTS) for (const kind of MONUMENTS) { const l = monumentText(salt, familiesOf(salt), kind, 1700, TALL[kind]); expect(l.form).toBe('low'); expect(l.lines.length).toBeGreaterThan(4); expect(l.lines.every((q) => q.text && !/undefined|NaN/.test(q.text))).toBe(true); } });
});
