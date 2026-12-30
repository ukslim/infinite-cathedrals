import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/capital';
import { bayAt, eastEnd, type Room } from '../src/nave/layout';
import { planOf } from '../src/nave/plan';
import { Sight, type Eye } from '../src/nave/sight';
import { keepIn, piers } from '../src/nave/walk';
import { stream } from '../src/rng';

const salts = ['wells', ...Array.from({ length: 11 }, (_, i) => `salt ${i}`)], plans = salts.map((s) => ({ s, p: planOf(s) }));

describe('the chapter house', () => {
  it('is seen through its doorway from the transept, and from nowhere that faces away; and from inside, the rest only through the same doorway', () => {
    for (const { s, p } of plans) {
      const h = p.chapter, look = (x: number, y: number, yaw: number): Sight => { const a = (yaw * Math.PI) / 180, sy = Math.sin(a), cy = Math.cos(a); return new Sight({ at: [x, y, 1.65], right: [cy, -sy, 0], up: [0, 0, 1], back: [-sy, -cy, 0], tanX: 0.6, tanY: 0.45 }, p); };
      const a = look(p.cross.gable - 6, h.y, 90); expect([a.rooms.chapter.length, a.inside], s).toEqual([1, false]); expect(a.rooms.chapter[0][2] - a.rooms.chapter[0][0], s).toBeLessThan(1);
      expect(look(p.cross.gable - 6, h.y, -90).rooms.chapter.length, s).toBe(0); expect(look(0, 0, 0).rooms.chapter.length, s).toBe(0);
      const b = look(h.x, h.y - 2, 90); expect([b.inside, b.rooms.crossing.length, b.rooms.nave.length], s).toEqual([true, 0, 0]);
      const c = look(h.x, h.y - 2, -80); expect([c.inside, c.rooms.crossing.length], s).toEqual([true, 1]);
    }
  });
});
describe('sight', () => {
  it.each(['plain view', 'the reflections in the floor'])('never hides anything in %s', (how) => {
    const mirrored = how !== 'plain view';
    let hidden = 0, tried = 0;
    for (const { s, p } of plans.slice(0, 6)) {
      const g = stream(s, 'sight'), c = p.cross, round = piers(p), high = p.vault.ridge;
      // Open air, roughly: never where there is stone, so any line that stays in it is clear.
      const air = ([x, y, z]: V3) => { const q = Math.abs(y - c.y), ax = Math.abs(x), aisles = ax < p.aisle.outer && z < p.aisle.along && (ax < p.wall.nave || ax > p.wall.aisle || (z < p.pier.capital && q > c.half)); return z > 0 && (q < p.wall.nave - 0.3 && ax < c.gable ? z < p.vault.along : ax < p.wall.nave - 0.3 ? z < p.vault.along - 0.5 && (q > c.half + 1 || z < c.capital || Math.hypot(ax, z - c.arch.spring) < c.arch.a) : aisles && (q > c.half + 1 || z < p.pier.capital)); };
      for (let i = 0; i < 150; i++) {
        const at: V3 = [g.range(-12, 12), g.range(-27, eastEnd(p)), 1.65]; keepIn(p, round, [], at);
        const yaw = g.range(0, 2 * Math.PI), pitch = g.range(-0.3, 1.2), zoom = g.range(1, 5), sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), right: V3 = [cy, -sy, 0], up: V3 = [-sy * sp, -cy * sp, cp], back: V3 = [-sy * cp, -cy * cp, -sp];
        const eye: Eye = { at, right, up, back, tanX: 0.8 / zoom, tanY: 0.55 / zoom }, sight = new Sight(eye, p, mirrored ? 0 : undefined), rooms = sight.rooms;
        for (let k = 0; k < 60; k++) {
          const u = g.range(-1, 1), v = g.range(-1, 1), d = right.map((r, n) => r * u * eye.tanX + up[n] * v * eye.tanY - back[n]) as V3; let to: V3 = at;
          for (let t = 0.2; t < 90; t += 0.2) {
            const next = d.map((x, n) => at[n] + x * t) as V3, below = next[2] < 0; if (mirrored) next[2] = Math.abs(next[2]); if (!air(next) || next[2] > high || next[1] > eastEnd(p) || next[1] < bayAt(p, -p.reach) - p.bay / 2) break; to = next;
            if (mirrored && !below) continue; // not reflected yet
            const q = to[1] - c.y, room: Room = q < -6.72 ? 'nave' : q > 6.72 ? 'quire' : 'crossing'; tried++;
            if (!sight.sees([room], [to.map((x) => x - 0.01) as V3, to.map((x) => x + 0.01) as V3])) throw new Error(`${s}: from ${at} cannot see ${to} in the ${room}`);
          }
        }
        hidden += (['nave', 'crossing', 'quire'] as const).filter((r) => !rooms[r].length).length;
      }
    }
    console.log(`${tried} points in view; ${(hidden / 900).toFixed(2)} of 3 rooms hidden on average`);
    expect(hidden).toBeGreaterThan(300);
  }, 20000);
});
