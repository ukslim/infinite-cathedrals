import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/capital';
import { Builder } from '../src/geometry/mesh';
import { furnish } from '../src/nave/furnish';
import { historyOf, type PulpitKind } from '../src/nave/history';
import { passage } from '../src/nave/inscriptions';
import { buildLectern, lecternAt, WIDE } from '../src/nave/lectern';
import { planOf } from '../src/nave/plan';
import { buildPulpit, preachers, pulpitOf, REACH } from '../src/nave/pulpit';
import { stream } from '../src/rng';

const KINDS: PulpitKind[] = ['chalice', 'jacobean', 'classical', 'gothic'];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** How far it goes from the middle, where it begins and ends in height, and how much of it is unsound. */
const measured = (b: Builder, at: readonly number[]) => {
  let out = 0, low = 9, high = 0, odd = 0, wrong = 0; for (const v of b.verts) { out = Math.max(out, Math.hypot(v.p[0] - at[0], v.p[1] - at[1])); low = Math.min(low, v.p[2]); high = Math.max(high, v.p[2]); if (![...v.p, ...v.n, v.open, v.u, v.v].every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.01 || v.open < 0) odd++; }
  const { index } = b; for (let i = 0; i < index.length; i += 3) { const [p, q, r] = [0, 1, 2].map((k) => b.verts[index[i + k]]), n = cross(sub(q.p, p.p), sub(r.p, p.p)); if (Math.hypot(...n) > 1e-7 && n[0] * p.n[0] + n[1] * p.n[1] + n[2] * p.n[2] < 0) wrong++; }
  return { out, low, high, odd, wrong: wrong / (index.length / 3), many: index.length / 3 };
};
describe('the pulpit and the lectern', () => {
  it('are in every building, in every form', () => {
    const n = new Map<string, number>(); for (let i = 0; i < 300; i++) { const { pulpit: p, lectern: l, events } = historyOf(`p${i}`); for (const k of [p.kind, `${l.kind} ${l.metal ? 'brass' : 'oak'}`]) n.set(k, (n.get(k) ?? 0) + 1); for (const see of ['pulpit', 'lectern']) expect(events.some((e) => e.see === see), `p${i} ${see}`).toBe(true); }
    for (const k of [...KINDS, 'eagle brass', 'eagle oak', 'pelican brass', 'desk oak']) expect(n.get(k) ?? 0, k).toBeGreaterThan(10); for (const k of KINDS) expect(n.get(k)!, k).toBeLessThan(130);
  });
  it.each(KINDS)('pulpits are sound and keep to their place: %s', (kind) => {
    for (const salt of ['a', 'b', 'c', 'd']) for (const side of [-1, 1] as const) {
      const h = historyOf(`${kind} ${salt}`), year = { chalice: 1480, jacobean: 1620, classical: 1710, gothic: 1870 }[kind], p = planOf(`${kind} ${salt}`, { ...h, pulpit: { kind, year, oak: kind === 'chalice' ? side > 0 : kind !== 'gothic', side, board: { style: kind === 'classical' ? 'classical' : kind === 'gothic' ? 'gothic' : 'jacobean', year } as typeof h.pulpit.board } }), t = pulpitOf(p), said = `${kind} ${salt} ${side}`;
      for (const part of ['pulpit', 'stair', 'board'] as const) { const b = new Builder(); buildPulpit(b, p, part); const m = measured(b, t.at); expect(m.odd, `${said} ${part}`).toBe(0); expect(m.out, `${said} ${part}`).toBeLessThan(REACH + 0.05); expect(m.low, `${said} ${part}`).toBeGreaterThan(part === 'board' ? 2 : -0.04); expect(m.high, `${said} ${part}`).toBeLessThan(t.top); expect(m.wrong, `${said} ${part}`).toBeLessThan(0.04); expect(m.many).toBeLessThan(420e3); if (part === 'pulpit') expect(Math.max(...b.verts.map((v) => v.p[2]))).toBeLessThan(t.board! - 0.5); }
      for (const k of t.who.keys()) { const b = new Builder(); preachers(b, p, k); const m = measured(b, t.at); expect(m.odd, said).toBe(0); expect(m.out, said).toBeLessThan(1); expect(m.low, said).toBeGreaterThan(t.floor - 0.2); expect(m.high, said).toBeLessThan(t.rim); }
    }
  }, 60000);
  it('lecterns are sound and keep to their place', () => {
    for (const [kind, metal] of [['eagle', true], ['eagle', false], ['pelican', true], ['desk', false]] as const) for (const year of metal ? [1490, 1880] : [1480]) for (const salt of ['a', 'b', 'c']) {
      const h = historyOf(salt), p = planOf(salt, { ...h, lectern: { kind, metal, year } }), b = new Builder(), said = `${kind} ${year} ${salt}`; buildLectern(b, p, 0); const m = measured(b, lecternAt(p)); expect(m.odd, said).toBe(0); expect(m.out, said).toBeLessThan(WIDE * 1.42); expect(m.low, said).toBeGreaterThan(-0.01); expect(m.high, said).toBeLessThan(2); expect(m.wrong, said).toBeLessThan(0.02); expect(m.many, said).toBeLessThan(420e3);
    }
  }, 60000);
  it('have places to themselves', () => {
    for (let i = 0; i < 80; i++) {
      const p = planOf(`pulpit ${i}`), q = furnish(p), t = pulpitOf(p), [u, v] = lecternAt(p); expect(Math.sign(u)).toBe(-t.side);
      const meets = (x: number, y: number, r: number) => q.solid.filter((b) => b.lo[0] < x + r && b.hi[0] > x - r && b.lo[1] < y + r && b.hi[1] > y - r);
      // Whatever else a visitor bumps into keeps clear of both.
      const own = meets(...t.at, 0.4), near = meets(...t.at, REACH * 0.9); expect(near.every((b) => own.includes(b) || b.lo[2] > 2 || Math.hypot((b.lo[0] + b.hi[0]) / 2 - t.at[0], (b.lo[1] + b.hi[1]) / 2 - t.at[1]) < REACH), `pulpit ${i}`).toBe(true); expect(meets(u, v, WIDE).length, `pulpit ${i}`).toBe(1);
      for (const b of q.bays) { expect(b.boxes.length, `pulpit ${i}`).toBeLessThan(3); if (b.ledger) expect(Math.abs(b.ledger.x - u) > WIDE + 0.4 || Math.abs(b.ledger.y - v) > WIDE + 0.9, `pulpit ${i}`).toBe(true); }
      for (const k of ['pulpit', 'lectern', 'bible']) { const { from } = q.spots[k]; for (const s of q.solid) expect(from[0] < s.lo[0] - 0.2 || from[0] > s.hi[0] + 0.2 || from[1] < s.lo[1] - 0.2 || from[1] > s.hi[1] + 0.2, `pulpit ${i} ${k}`).toBe(true); }
    }
  }, 60000);
  it('open the Bible at passages that have a heading and a text', () => { const family = { name: 'Vere' } as Parameters<typeof passage>[1]; for (let i = 0; i < 20; i++) { const { lines } = passage(stream('x', i), family); expect(lines.length).toBe(2); expect(lines[1].text.length).toBeGreaterThan(300); } });
});
