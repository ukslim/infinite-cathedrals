import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/capital';
import { Builder } from '../src/geometry/mesh';
import { buildCrossing, buildFree, buildJunction } from '../src/nave/cross';
import { buildBay, buildEnd, buildNaveEnd, GREAT } from '../src/nave/build';
import { furnish } from '../src/nave/furnish';
import { armAt, bayAt, CELLS, cellOf, eastEnd, layout, MIDDLE, PLACES, type Room } from '../src/nave/layout';
import { planOf } from '../src/nave/plan';
import { Sight, type Eye } from '../src/nave/sight';
import { crossField, voxelise } from '../src/nave/voxels';
import { keepIn, piers } from '../src/nave/walk';
import { stream } from '../src/rng';

const salts = ['wells', ...Array.from({ length: 11 }, (_, i) => `salt ${i}`)], plans = salts.map((s) => ({ s, p: planOf(s) }));

describe('layout', () => {
  it('finds every part by the cell it stands in, and has room for them all', () => {
    for (const { s, p } of plans) {
      const parts = layout(p); expect(parts.length, s).toBeLessThanOrEqual(PLACES);
      for (const q of parts) { expect(q.cell, `${s} ${q.address}`).toBeLessThan(CELLS); if (!['end', 'gable', 'sisters'].includes(q.mesh)) expect(cellOf(p, ...q.at), `${s} ${q.address}`).toBe(q.cell); }
      expect(cellOf(p, 0, bayAt(p, p.reach) + p.bay / 2 - 0.1)).toBe(10); expect(cellOf(p, 0, bayAt(p, p.reach + 1) - p.bay / 2 + 0.1)).toBe(11); expect(cellOf(p, armAt(p, 1), p.cross.y)).toBe(MIDDLE + 1);
    }
  });
  it('gives every part a box that holds it', () => {
    for (const { s, p } of plans.slice(0, 4)) {
      const made = { bay: buildBay(p).stone, junction: buildJunction(p).stone, free: buildFree(p).stone, crossing: buildCrossing(p).stone, end: buildNaveEnd(p).stone };
      for (const q of layout(p)) {
        const b = made[q.mesh as keyof typeof made]; if (!b) continue;
        const c = [1, 0, -1, 0][q.quarters], n = [0, 1, 0, -1][q.quarters], [lo, hi] = q.box, inside = (x: number, k: number) => x > lo[k] - 0.02 && x < hi[k] + 0.02;
        // The backs of the end walls are never seen.
        for (const { p: v } of b.verts) { const at: V3 = [c * v[0] - n * v[1] + q.at[0], n * v[0] + c * v[1] + q.at[1], v[2]]; if (q.mesh !== 'end' && !(inside(at[0], 0) && inside(at[1], 1) && at[2] < hi[2] + 0.35)) throw new Error(`${s} ${q.address}: ${at} outside ${lo} to ${hi}`); }
      }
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

describe('crossing', () => {
  it('is sealed: its air reaches the tower, the transept and the aisles, and stays inside', () => {
    for (const { s, p } of plans.slice(0, 4)) {
      const c = p.cross, parts = layout(p).filter((q) => q.at[0] >= 0 && Math.abs(q.at[1] - c.y) < c.half + p.bay && q.at[1] > c.y - 0.1 && !['sisters', 'end'].includes(q.mesh)), made = { gable: { stone: buildEnd(p, GREAT, p.wall.nave, 5.6, 8), blockers: new Builder() }, bay: buildBay(p), junction: buildJunction(p), free: buildFree(p), crossing: buildCrossing(p) };
      const v = voxelise(crossField(p, 0.15), parts.flatMap((q) => { const m = made[q.mesh as keyof typeof made], cos = [1, 0, -1, 0][q.quarters], sin = [0, 1, 0, -1][q.quarters], move = (w: V3): V3 => [cos * w[0] - sin * w[1] + q.at[0], sin * w[0] + cos * w[1] + q.at[1] - c.y, w[2]]; return [{ b: m.stone, index: m.stone.coarse(0.008), move }, { b: m.blockers, move }]; }));
      const at = (x: number, y: number, z: number) => (v.cells[Math.floor((x - v.lo[0]) / v.voxel[0]) + v.dims[0] * (Math.floor((y - v.lo[1]) / v.voxel[1]) + v.dims[1] * Math.floor((z - v.lo[2]) / v.voxel[2]))] & 256) > 0, far = c.gable - 2;
      expect([[1, 1, 30], [1, 1, 15], [far, 1, 5], [far, 1, 16], [9, 7.5, 3], [1, 7.5, 12]].map((q) => at(q[0], q[1], q[2])), s).toEqual([true, true, true, true, true, true]);
      expect([[1, 1, c.tower.ridge + 1.0], [far, 1, p.vault.ridge + 0.7], [far, 6.5, 3], [far, 7, 15], [8, 1, 24], [7, 7, 24], [9, 7.5, 12], [5.1, 5.1, 5]].map((q) => at(q[0], q[1], q[2])), s).toEqual([false, false, false, false, false, false, false, false]);
    }
  });
});

describe('walking', () => {
  it('keeps a visitor out of the stone, but lets them go everywhere else', () => {
    for (const { s, p } of plans.slice(0, 6)) {
      const f = furnish(p), round = piers(p), reached = new Set<number>(), step = 0.3, seen = new Set(['0,0']), todo: [number, number][] = [[0, 0]];
      while (todo.length) {
        const [i, j] = todo.pop()!;
        reached.add(cellOf(p, i * step, j * step));
        for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]] as [number, number][]) {
          const e: V3 = [a * step, b * step, 1.65]; keepIn(p, round, f.solid, e);
          for (const [x, y, r] of round) if (Math.hypot(e[0] - x, e[1] - y) < r - 0.35) throw new Error(`${s}: in a pier at ${e}`);
          if (Math.abs(e[1] - p.cross.y) < p.cross.half && Math.abs(e[0]) > p.cross.ends[1] && Math.abs(e[1] - p.cross.y) > p.wall.nave - 0.3) throw new Error(`${s}: in a transept wall at ${e}`);
          if (Math.hypot(e[0] - a * step, e[1] - b * step) < 0.02 && !seen.has(`${a},${b}`)) { seen.add(`${a},${b}`); todo.push([a, b]); }
        }
      }
      for (const q of layout(p)) expect(reached.has(q.cell), `${s} ${q.address}`).toBe(true);
      for (const [name, { from }] of Object.entries(f.spots)) { const e: V3 = [...from, 1.65]; keepIn(p, round, f.solid, e); expect(Math.hypot(e[0] - from[0], e[1] - from[1]), `${s} ${name}`).toBeLessThan(0.6); }
    }
  }, 20000);
});
