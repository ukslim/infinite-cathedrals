import { expect, test } from 'vitest';
import { Builder } from '../src/geometry/mesh';
import { furnish } from '../src/nave/furnish';
import { historyOf } from '../src/nave/history';
import { planOf } from '../src/nave/plan';
import { DOOR, packTraces, tracesOf, walledDoor } from '../src/nave/traces';
import { stream } from '../src/rng';

const all = Array.from({ length: 300 }, (_, i) => `n${i}`);
test('each trace is later than what it is on, and told of once', () => {
  const n = { fire: 0, join: 0, door: 0 };
  for (const s of all) {
    const h = historyOf(s), { fire, join, door } = h.traces, told = (see: string) => h.events.filter((e) => e.see === see).length;
    if (fire) { n.fire++; expect(fire.year, s).toBeGreaterThan(h.arms[fire.where === 'aisle' ? 'nave' : 'crossing'].year); if (fire.where === 'transept' && fire.side > 0) expect(fire.year, s).toBeGreaterThan(h.chapter.year); } expect(told('burned stone'), s).toBe(fire ? 1 : 0);
    if (join) { n.join++; expect(join.year, s).toBeLessThan(h.arms.nave.year); expect(join.year - join.stopped, s).toBeGreaterThan(2); } expect(told('join'), s).toBe(join ? 2 : 0);
    if (door) { n.door++; expect(door.year, s).toBeGreaterThan(h.arms.quire.year); } expect(told('walled-up door'), s).toBe(door ? 1 : 0);
  }
  for (const k of Object.values(n)) { expect(k).toBeGreaterThan(60); expect(k).toBeLessThan(240); }
});
test('everything lies where it should, and every event can be seen', () => {
  for (const s of [...all.slice(0, 30), 'wells', 'ely', 'lincoln', 'york']) {
    const p = planOf(s), t = tracesOf(p), f = furnish(p), west = -(p.reach + 0.5) * p.bay, arch = p.cross.y - p.cross.half; expect(packTraces(t), s).toHaveLength(12); expect(packTraces(t).every(Number.isFinite), s).toBe(true);
    if (t.join) { expect(t.join.y, s).toBeGreaterThan(west + p.bay); expect(t.join.y, s).toBeLessThan(arch - p.bay); }
    for (const b of [t.door, t.marks]) if (b) { expect(b.bay, s).toBeGreaterThan(p.reach); expect(b.bay, s).toBeLessThanOrEqual(p.reach + p.cross.quire); expect(f.things.some((q) => q.name.startsWith(`tablet ${b.bay}/${b.side}/`)), s).toBe(false); }
    if (t.door) expect(t.door.side, s).not.toBe(t.marks.side);
    for (const e of p.history.events) if (e.see && /stone|join|door|marks/.test(e.see)) expect(f.spots[e.see], `${s}: ${e.see}`).toBeDefined();
  }
});
test('a walled-up door fits under the sill, in every style', () => {
  for (const s of ['wells', 'lincoln', 'ely', '7', '3', 'york']) {
    const p = planOf(s), b = new Builder(); walledDoor(b, p, stream(s, 'door'));
    for (const v of b.verts) { expect(v.p.every(Number.isFinite), s).toBe(true); expect(v.p[2], s).toBeLessThan(p.aisle.sill - 0.15); expect(Math.abs(v.p[1]), s).toBeLessThan(DOOR.a + 0.45); expect(v.p[0], s).toBeGreaterThan(-0.3); expect(Math.hypot(...v.n), s).toBeCloseTo(1, 2); }
  }
});
