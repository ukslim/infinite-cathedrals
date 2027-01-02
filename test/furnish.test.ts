import { describe, expect, it } from 'vitest';
import { Builder, M } from '../src/geometry/mesh';
import { familiesOf, isMetal } from '../src/nave/families';
import { furnish, furnished } from '../src/nave/furnish';
import { chestTomb, SILL } from '../src/nave/memorials';
import { planOf } from '../src/nave/plan';
import { stream } from '../src/rng';

const salts = ['wells', ...Array.from({ length: 24 }, (_, i) => `salt ${i}`)], all = salts.map((s) => { const plan = planOf(s); return { s, plan, f: furnish(plan) }; });

describe('furnishing', () => {
  // One building at a time: all of them together are more than a test may hold in memory.
  it.each(all.map((q) => [q.s, q] as const))('is sound, with every part of a tomb under its lid, and every tablet under the sill, over the bench and clear of the shafts: %s', (_, { s, plan }) => {
    const f = furnished(plan, (t) => t.name !== 'walled-up door' /* older than the bench, and behind it: see traces.test.ts */ && !t.name.startsWith('monument') /* stands on the floor, in front of it: see monument.test.ts */ && !t.name.startsWith('colour ') /* on the shafts between windows: see colours.test.ts */), solid = f.solid.filter((q) => Math.abs(q.lo[0] + q.hi[0]) > 1 && q.hi[0] - q.lo[0] > 0.6), { x: lx, half } = plan.lady, last = plan.lady.y - 1;
    expect(f.letterings.length).toBeLessThan(200); expect(f.boards.length).toBeLessThan(200);
    f.mesh.verts.forEach((v, i) => {
      if (!v.p.every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.02) throw new Error(`${s}: bad vertex ${JSON.stringify(v)}`);
      const m = f.mesh.mats[i], stack = m === M.painted ? f.boards : m === M.lettered || m === M.gilded ? f.letterings : undefined, [x, y, z] = v.p;
      if (stack && !(v.layer! < stack.length && v.u >= -1e-6 && v.u <= 1 + 1e-6 && v.v >= -1e-6 && v.v <= 1 + 1e-6)) throw new Error(`${s}: picture out of range ${JSON.stringify(v)}`);
      if (z < 2.2) for (const q of solid) /* higher up, a branch may reach over a tomb */ if (x > q.lo[0] && x < q.hi[0] && y > q.lo[1] && y < q.hi[1] && z > q.hi[2] + 0.03) throw new Error(`${s}: ${v.p} over ${q.hi[2]}`);
      if (y > last) { if (Math.abs(x - lx) > half + 0.1) throw new Error(`${s}: ${v.p} is outside the Lady chapel`); return; }
      if (Math.abs(x) < plan.aisle.outer - 0.2 || Math.abs(y - plan.cross.y) < plan.cross.half) return;
      const from = y > plan.cross.y ? y - 2 * plan.cross.half : y;
      if (z < 0.48 || z > plan.aisle.sill - 0.2 || Math.abs(from - Math.round(from / plan.bay) * plan.bay) > plan.bay / 2 - 0.3) throw new Error(`${s}: a tablet reaches ${v.p}`);
    });
  });
  it('never puts two things in the same place, and shades everything solid', () => {
    for (const { s, f } of all) {
      f.solid.forEach((a, i) => f.solid.slice(i + 1).forEach((b) => expect([0, 1, 2].every((k) => a.lo[k] < b.hi[k] && b.lo[k] < a.hi[k]), s).toBe(false)));
      for (const b of f.bays) { expect(b.boxes.length, s).toBeLessThanOrEqual(2); for (const q of b.boxes) if (b.ledger) expect(Math.max(...[b.ledger.x, b.ledger.y].map((v, k) => Math.abs(v - (q.lo[k] + q.hi[k]) / 2) - b.ledger!.half * [1, 2][k] - (q.hi[k] - q.lo[k]) / 2)), s).toBeGreaterThan(0); }
    }
  });
  it('hangs every shield on a chest inside its panel', () => {
    for (let i = 0; i < 60; i++) {
      const b = new Builder(), lid = chestTomb(b, stream('shields', i), [0, 0, 0], [0, 1]).hi[2] - 0.13;
      b.verts.forEach((v, k) => { if (b.mats[k] === M.painted && (v.p[2] < SILL + 0.02 || v.p[2] > lid - 0.05)) throw new Error(`chest ${i}: shield at ${v.p[2]}, panel ${SILL} to ${lid}`); });
    }
  });
  it('always has a new work and a tomb, a new window if its history has one, and somewhere to see each from', () => {
    for (const { s, plan, f } of all) { const has = plan.history.window !== undefined; expect(f.bays.flatMap((b) => b.windows).filter((w) => w === f.pictures.weather).length, s).toBe(has ? 1 : 0); for (const name of ['tomb', 'ledger', 'tablet', 'candles', 'hatchment', 'sculpture', ...(has ? ['new window'] : [])]) expect(f.spots[name], `${s} ${name}`).toBeDefined(); }
  });
  it('depends only on the salt', () => { const a = furnished(planOf('a')), b = furnished(planOf('a')); expect(a.letterings).toEqual(b.letterings); expect(new Uint8Array(a.mesh.pack().vertices)).toEqual(new Uint8Array(b.mesh.pack().vertices)); });
});
it('arms never put metal on metal or colour on colour', () => {
  for (let i = 0; i < 100; i++) { const f = familiesOf(`${i}`); expect(new Set(f.map((q) => q.name)).size).toBe(4); for (const { arms: a } of f) for (const on of [a.bar, a.charges]) expect(isMetal(on)).toBe(!isMetal(a.field)); }
});
