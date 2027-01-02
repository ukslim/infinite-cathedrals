import { describe, expect, it } from 'vitest';
import type { V3 } from '../src/capital';
import { Builder, cross, dot, sub } from '../src/geometry/mesh';
import { seatsOf } from '../src/nave/chapter';
import { seatsRound } from '../src/nave/history';
import { layout, PLACES, turned, type MeshName } from '../src/nave/layout';
import { BUILD } from '../src/nave/pieces';
import { planOf } from '../src/nave/plan';
import { chapterField, voxelise } from '../src/nave/voxels';
import { keepIn, piers } from '../src/nave/walk';
import { stream } from '../src/rng';

const salts = ['wells', ...Array.from({ length: 23 }, (_, i) => `salt ${i}`), ...Array.from({ length: 40 }, (_, i) => `h${i}`)], plans = salts.map((s) => ({ s, p: planOf(s) }));
/** One of each style, with each number of sides, with and without a pier, and under each roof. */
const kinds = [...new Map(plans.map((q) => { const c = q.p.chapter; return [`${c.style} ${c.sides} ${c.hall ? (c.hall.vault === 'wagon' ? 'wagon' : 'vault') : c.pier}`, q]; })).entries()];

describe('chapter house', () => {
  it('is round inside in some of the oldest, with the wall as far from the pier all the way along', () => {
    const round = plans.filter((q) => q.p.chapter.round), { p } = round[0], c = p.chapter; expect(round.length).toBeGreaterThan(1); expect(round.every((q) => q.p.chapter.style === 'norman' && q.p.chapter.sides === 10 && q.p.chapter.pier)).toBe(true); expect(plans.filter((q) => q.p.chapter.style === 'norman' && q.p.chapter.hall).length).toBeGreaterThan(1);
    // The bench, which runs along every side: its front edge.
    const edge = BUILD.chapter(p).stone.verts.filter((v) => v.p[2] < 0.01 && Math.abs(v.n[2]) < 0.01).map((v) => Math.hypot(v.p[0], v.p[1])).filter((r) => r < c.wall - 0.38 && r > 2); expect(edge.length).toBeGreaterThan(40); expect(Math.max(...edge) - Math.min(...edge)).toBeLessThan(0.06);
  });
  it('comes in every style and shape, with a pier and without', () => { expect(kinds.length).toBeGreaterThan(13); for (const sides of [4, 8, 10]) expect(plans.filter((q) => q.p.chapter.sides === sides).length).toBeGreaterThan(5); });
  it('has as many seats as its story says', () => { for (const { s, p: { chapter: c } } of plans) if (!c.hall) expect((c.sides - 1) * seatsOf(c, false).at.length + seatsOf(c, true).at.length, s).toBe(seatsRound(c as never)); });
  it('stands clear of the transept, and within the list of places', () => { for (const { s, p } of plans) { expect(p.chapter.x + p.chapter.passage[0], s).toBeCloseTo(p.cross.gable + 2 * p.chapter.thick, 5); expect(layout(p).length, s).toBeLessThanOrEqual(PLACES); } });
  it.each(kinds.map(([k, q]) => [k, q] as const))('is sealed, and sound in every triangle: %s', (_, { p }) => {
    const c = p.chapter, parts = layout(p).filter((q) => q.kind === 'chapter'), made = new Map([...new Set(parts.map((q) => q.mesh))].map((m: MeshName) => [m, BUILD[m](p)]));
    for (const [name, { stone: b }] of made) {
      let bad = 0; for (const v of b.verts) if (![...v.p, ...v.n].every(Number.isFinite) || Math.abs(Math.hypot(...v.n) - 1) > 0.02) bad++;
      expect(bad, name).toBe(0);
      for (let i = 0; i < b.index.length; i += 3) { const [x, y, z] = [0, 1, 2].map((k) => b.verts[b.index[i + k]]), n = cross(sub(y.p, x.p), sub(z.p, x.p)); if (dot(n, x.n) + dot(n, y.n) + dot(n, z.n) < 0) bad++; }
      expect(bad, name).toBe(0);
    }
    const moved = (q: (typeof parts)[0], b: Builder) => { const [cos, sin] = turned(q.quarters), dx = q.at[0] - c.x, dy = q.at[1] - c.y; return { b, move: (v: V3): V3 => [cos * v[0] - sin * v[1] + dx, sin * v[0] + cos * v[1] + dy, v[2]] }; };
    // Nothing of a piece lies outside its box.
    for (const q of parts) { const { move } = moved(q, new Builder()); let far = 0; for (const v of made.get(q.mesh)!.stone.verts) { const at = move(v.p); far = Math.max(far, ...[0, 1, 2].map((k) => { const o = [c.x, c.y, 0][k]; return Math.max(q.box[0][k] - at[k] - o, at[k] + o - q.box[1][k]); })); } expect(far, q.address).toBeLessThan(0.06); }
    const v = voxelise(chapterField(c, (c.passage[0] + c.passage[1]) / 2), parts.flatMap((q) => { const m = made.get(q.mesh)!; return [{ ...moved(q, m.stone), index: m.stone.coarse(0.008) }, moved(q, m.blockers!)]; }));
    const at = ([x, y, z]: V3) => (v.cells[Math.floor((x - v.lo[0]) / v.voxel[0]) + v.dims[0] * (Math.floor((y - v.lo[1]) / v.voxel[1]) + v.dims[1] * Math.floor((z - v.lo[2]) / v.voxel[2]))] & 256) > 0, mid = (c.passage[0] + c.passage[1]) / 2, wide = c.corner - 1;
    expect([[5, 1, 3], [-5, -2, 9], [0, c.hall ? 3.5 : 6, 2], [mid, 0, 1], [c.passage[0] - 0.4, 0, 1]].map((q) => at(q as V3))).toEqual([true, true, true, true, true]);
    const shut: V3[] = [[1, 1, c.ridge + c.crown + 0.6], [mid, 3, 2], [mid, 0, 5.5], [-c.glass - 0.3, -3, 6], [c.glass + 0.3, 0, 7], [c.hall ? 1 : wide * 0.85, wide * 0.85 + (c.hall ? 2.5 : 0), 3], ...(c.pier ? [[0, 0, c.spring + 0.6] as V3] : [])];
    expect(shut.map(at)).toEqual(shut.map(() => false));
    console.log(`${c.style}, ${c.sides} sides${c.pier ? '' : ', no pier'}${c.hall ? `, ${c.hall.vault}` : ''}: ${Math.round(parts.reduce((n, q) => n + made.get(q.mesh)!.stone.index.length, 0) / 3e3)} thousand triangles, ${parts.reduce((n, q) => n + (made.get(q.mesh)!.sites?.length ?? 0), 0)} carvings, air ${Math.round(v.air)} m³`);
  }, 60000);
  it('can be walked into from the transept, and round, and out only by its two doors', () => {
    for (const { s, p } of plans) {
      const c = p.chapter, round = piers(p), e: V3 = [p.cross.gable - 2, c.y + 0.3, 1.65];
      for (let i = 0; i < 200; i++) { e[0] += 0.05; keepIn(p, round, [], e); }
      expect(e[0], s).toBeGreaterThan(c.x - c.wall + 0.8);
      const g = stream(s, 'stroll');
      for (let i = 0; i < 300; i++) { const a = g.range(0, 6.3); for (let k = 0; k < 10; k++) { e[0] += Math.cos(a) * 0.3; e[1] += Math.sin(a) * 0.3; keepIn(p, round, [], e); }
        const x = e[0] - c.x, y = e[1] - c.y; if (y < -c.corner - 1 || (e[0] > p.cross.gable && e[0] < c.x - c.wall && y < -0.6)) { expect(e[1] < p.cloister.slype[1] || Math.abs(e[0] - p.cloister.mid) < c.door.a, s).toBe(true); } else if (e[0] > c.x - c.wall + 0.8) { expect(c.hall ? Math.max(Math.abs(x) - c.wall, Math.abs(y) - c.hall.half) : Math.max(...Array.from({ length: c.sides }, (_, k) => x * Math.cos((2 * Math.PI * k) / c.sides) + y * Math.sin((2 * Math.PI * k) / c.sides))) - c.wall, s).toBeLessThan(-0.5); if (c.pier) expect(Math.hypot(x, y)).toBeGreaterThan(1.1); } else if (e[0] > p.cross.gable) expect(Math.abs(y), s).toBeLessThan(0.7); }
    }
  });
});
