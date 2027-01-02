import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/capital';
import { type Arch, Builder, cross, crownOf, dot, heightAt, sub } from '../src/geometry/mesh';
import { furnish } from '../src/nave/furnish';
import { eastEnd, layout, PLACES } from '../src/nave/layout';
import { buildLadyBay, buildLadyEast, buildLadyWest, clearOf, seatsIn, standsOf } from '../src/nave/lady';
import { planOf } from '../src/nave/plan';
import { placeOf, walkTo } from '../src/nave/reach';
import { Sight } from '../src/nave/sight';
import { ladyField, voxelise } from '../src/nave/voxels';
import { keepIn, piers } from '../src/nave/walk';
import { stream } from '../src/rng';

const salts = ['wells', 'ely', 'lincoln', 'norwich', ...Array.from({ length: 26 }, (_, i) => `salt ${i}`)], plans = salts.map((s) => ({ s, p: planOf(s) }));
/** One of each style and vault, in the middle and in an aisle. */
const kinds = [...new Map(plans.map((q) => [`${q.p.lady.style} ${q.p.lady.vault}`, q])).values()];
const moved = (b: Builder, y: number, mirror = false): { b: Builder; move: (v: V3) => V3 } => ({ b, move: (v) => [mirror ? -v[0] : v[0], v[1] + y, v[2]] });

describe('the Lady chapel', () => {
  it('comes in every style, in the middle and at the end of an aisle', () => { expect(new Set(plans.map((q) => q.p.lady.style)).size).toBe(3); expect(new Set(plans.map((q) => Math.sign(q.p.lady.x))).size).toBe(3); expect(kinds.length).toBeGreaterThan(4); });
  it('has windows that keep clear of the vault, and room for every piece', () => {
    for (const { s, p } of plans) {
      const l = p.lady, under = (w: Arch, half: number, top: number) => { for (let i = 0; i <= 20; i++) { const y = (w.a * i) / 20; expect(clearOf(l, half, y, top) - heightAt(w, y), `${s}: ${y.toFixed(2)} of ${w.a.toFixed(2)}`).toBeGreaterThan(0.2); } };
      under(l.window, l.bay / 2, l.along); under(l.east, l.half, l.across); expect(crownOf(l.door) + l.reach, s).toBeLessThan(3.95); expect(layout(p).length, s).toBeLessThan(PLACES);
      expect(l.y + l.passage[0] - 2 * l.thick, s).toBeCloseTo(eastEnd(p), 5); const seats = seatsIn(l, -l.bay / 2 + 0.2, l.bay / 2 - 0.2).at.length; expect(Math.abs(seats - l.seats), s).toBeLessThan(2);
      const n = standsOf(l).length; expect(n, s).toBe({ norman: 0, early: 4, decorated: 6 + 2 * l.bays * (seats - 1), perp: 6 }[l.style]);
    }
  });
  it.each(kinds.map((q) => [`${q.p.lady.style}, ${q.p.lady.vault}: ${q.s}`, q] as const))('is sealed, and sound in every triangle: %s', (_, { p }) => {
    const l = p.lady, bay = buildLadyBay(p), west = buildLadyWest(p), east = buildLadyEast(p);
    for (const { stone: b } of [bay, west, east]) {
      let bad = 0; for (const v of b.verts) if (![...v.p, ...v.n].every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.02) bad++; expect(bad).toBe(0);
      const x = b.index; for (let i = 0; i < x.length; i += 3) { const [a, c, d] = [0, 1, 2].map((k) => b.verts[x[i + k]]), n = cross(sub(c.p, a.p), sub(d.p, a.p)); if (dot(n, a.n) + dot(n, c.n) + dot(n, d.n) < 0) bad++; } expect(bad).toBe(0);
    }
    const pieces = [[west, 0], [east, l.long], ...Array.from({ length: l.bays }, (_, k) => [bay, (k + 0.5) * l.bay] as const)] as (readonly [typeof bay, number])[];
    const v = voxelise(ladyField(l), pieces.flatMap(([m, y]) => [{ ...moved(m.stone, y), index: m.stone.coarse(0.008) }, moved(m.blockers, y)]));
    const at = ([x, y, z]: V3) => (v.cells[Math.floor((x - v.lo[0]) / v.voxel[0]) + v.dims[0] * (Math.floor((y - v.lo[1]) / v.voxel[1]) + v.dims[1] * Math.floor((z - v.lo[2]) / v.voxel[2]))] & 256) > 0, way = (l.passage[0] + l.passage[1]) / 2;
    expect([[1, 3, 2], [-2, l.long - 3, 6], [0, way, 1], [0, l.passage[0] - 0.4, 1], [0, 0.5, l.spring]].map((q) => at(q as V3))).toEqual(Array(5).fill(true));
    expect([[1, 3, l.ridge + 0.45], [3, way, 2], [0, way, 5.6], [l.half + l.deep + 0.2, 3, 6], [0, l.long + l.deep + 0.2, 7], [2.5, -0.4, 2], [2.5, way, 8]].map((q) => at(q as V3))).toEqual(Array(7).fill(false));
    const room = 2 * l.half * l.long * l.ridge; expect(v.air).toBeGreaterThan(room * 0.75); expect(v.air).toBeLessThan(room * 1.15);
    console.log(`${l.style}, ${l.vault}: ${[bay, west, east].map((m) => Math.round(m.stone.index.length / 3e3)).join(' + ')} thousand triangles, ${bay.sites.length * l.bays + west.sites.length + east.sites.length} carvings, air ${Math.round(v.air)} m³`);
  }, 40000);
  it('is walked into through one door, and out by the same', () => {
    for (const { s, p } of plans) {
      const l = p.lady, round = piers(p), { solid } = furnish(p), last = eastEnd(p), e: V3 = [l.x + 0.2, last - 0.8 /* between it and the shrine */, 1.65];
      for (let i = 0; i < 240; i++) { e[1] += 0.05; keepIn(p, round, solid, e); } expect(e[1], s).toBeGreaterThan(l.y + 3); expect(placeOf(p, e), s).toBe('lady'); expect(walkTo(p, e, 'lady'), s).toBe(0);
      const g = stream(s, 'stroll');
      for (let i = 0; i < 120; i++) { const a = g.range(0, 6.3); for (let k = 0; k < 10; k++) { e[0] += Math.cos(a) * 0.3; e[1] += Math.sin(a) * 0.3; keepIn(p, round, solid, e); } if (e[1] > l.y + 0.7) { expect(Math.abs(e[0] - l.x), s).toBeLessThan(l.half - 0.7); expect(e[1], s).toBeLessThan(l.y + l.long - 2); } else if (e[1] > last - 0.4) expect(Math.abs(e[0] - l.x), s).toBeLessThan(0.7); }
    }
  });
  it('is hidden by the high altar from the west, and shows from behind it', () => {
    for (const { s, p } of plans) {
      const l = p.lady, last = eastEnd(p), look = (x: number, y: number, yaw: number) => { const a = (yaw * Math.PI) / 180, sy = Math.sin(a), cy = Math.cos(a); return new Sight({ at: [x, y, 1.65], right: [cy, -sy, 0], up: [0, 0, 1], back: [-sy, -cy, 0], tanX: 0.6, tanY: 0.45 }, p); };
      const near = look(l.x, last - 3, 0); expect([near.rooms.lady.length, near.inLady], s).toEqual([1, false]); expect(near.rooms.quire.length, s).toBe(1);
      if (!l.x) for (const [x, y] of [[0, 0], [3, p.cross.y], [-2, last - 14]]) expect(look(x, y, 0).rooms.lady.length, `${s} from ${x}, ${y}`).toBe(0);
      const back = look(l.x, l.y + 6, 180); expect([back.inLady, back.rooms.quire.length], s).toEqual([true, 1]); expect(look(l.x, l.y + 6, 0).rooms.quire.length, s).toBe(0);
    }
  });
});
