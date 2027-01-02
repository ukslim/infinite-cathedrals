import { describe, expect, it } from 'vitest';
import { furnished } from '../src/nave/furnish';
import { historyOf } from '../src/nave/history';
import { orderOf, whereIs } from '../src/nave/hang';
import { planOf } from '../src/nave/plan';
import { M } from '../src/geometry/mesh';
import { stream } from '../src/rng';
import { ageOf } from '../src/stations/age';
import { ARTISTS, caption, commission } from '../src/stations/commission';
import { boxOf } from '../src/stations/shape';
import { COUNT, sceneOf, TITLES } from '../src/stations/story';

const salts = Array.from({ length: 24 }, (_, i) => `salt ${i}`), orders = salts.flatMap((s) => ARTISTS.map((a) => commission(s, a.id)));
const scenes = orders.filter((_, i) => i % 5 === 0).flatMap((c) => TITLES.map((_, n) => ({ n, c, scene: sceneOf(n, c.hand, stream(c.salt, 'stations', c.artist, n)) })));

describe('stations of the cross', () => {
  it('has fourteen, each with a name, and at least six artists who differ', () => { expect(COUNT).toBe(14); expect(TITLES.length).toBe(14); expect(ARTISTS.length).toBeGreaterThanOrEqual(6); expect(new Set(ARTISTS.map((a) => a.id)).size).toBe(ARTISTS.length); });
  it('always says which one it is, by a number or in words, and some sets do each', () => {
    const seen = new Set<string>();
    for (const c of orders) for (let n = 0; n < 14; n++) { const { mark, words } = caption(c, n); expect(mark + words, `${c.salt} ${c.artist}`).not.toBe(''); if (mark && c.numerals === 'arabic') expect(mark).toBe(String(n + 1)); seen.add(`${c.numerals} ${c.words !== 'none'}`); }
    for (const kind of ['roman true', 'roman false', 'arabic true', 'arabic false', 'none true']) expect(seen, kind).toContain(kind);
  });
  it('makes the same set again for the same salt, and another for the next', () => {
    const drawn = (salt: string) => JSON.stringify(sceneOf(5, commission(salt, 'oak').hand, stream(salt, 'stations', 'oak', 5))); expect(drawn('york')).toBe(drawn('york')); expect(drawn('york')).not.toBe(drawn('wells')); expect(commission('york', 'oak')).toEqual(commission('york', 'oak'));
  });
  it('draws nothing that is not a number, and keeps everyone near the ground they stand on', () => {
    for (const { n, c, scene } of scenes) { const all = scene.pieces.flatMap((p) => [...p.shape, ...p.folds, ...p.lines]); expect(all.flat(2).every(Number.isFinite), `${n} ${c.salt} ${c.artist}`).toBe(true); const [x0, y0, x1, y1] = boxOf(scene.pieces.flatMap((p) => p.shape)); expect(x0).toBeGreaterThan(-0.35); expect(x1).toBeLessThan(1.35); expect(y0).toBeGreaterThan(-0.06); expect(y1).toBeLessThan(1.15); }
  });
  it('shows in each what makes it that one and no other', () => {
    for (const { n, scene: { pieces, reads }, c } of scenes) {
      const at = `${n + 1} ${c.salt} ${c.artist}`, who = new Set(pieces.map((p) => p.who)), has = (part: string) => pieces.some((p) => p.part === part), jesus = pieces.filter((p) => p.who === 'jesus'), face = jesus.find((p) => p.is === 'face')!, height = face.shape[0].reduce((a, p) => a + p[1], 0) / face.shape[0].length, faces = pieces.filter((p) => p.who === 'jesus' && p.part === 'halo').length;
      expect(reads.length, at).toBeGreaterThan(40); expect(who.has('jesus'), at).toBe(true); expect(faces, at).toBe(1); // one of him, and never two haloes
      // The cross is there from the second to the thirteenth, but for the tenth, which is about the robe.
      const cross = pieces.some((p) => p.part === 'wood' && p.shape.length === 2 && p.rise < 1 && p.shape[0].length === 4); expect(cross, at).toBe(n > 0 && n < 13 && n !== 9);
      expect(who.has('pilate') && has('water'), at).toBe(n === 0); expect(who.has('mary'), at).toBe([3, 11, 12, 13].includes(n)); expect(who.has('simon'), at).toBe(n === 4); expect(who.has('veronica'), at).toBe(n === 5); expect(who.has('woman'), at).toBe(n === 7);
      // Three falls, each lower than the one before.
      if (n === 2) expect(height, at).toBeGreaterThan(0.38); if (n === 6) { expect(height, at).toBeGreaterThan(0.15); expect(height, at).toBeLessThan(0.38); } if (n === 8) expect(height, at).toBeLessThan(0.15);
      expect(jesus.some((p) => p.part === 'cloth'), at).toBe(n >= 9 && n < 13); // stripped at the tenth, and wound in white at the last
    }
  });
  it('hangs in every cathedral, round the aisles in order, clear of the tablets and under the windows', () => {
    const artists = new Set<string>();
    for (const s of salts.slice(0, 10)) {
      const p = planOf(s), f = furnished(p, (t) => !!t.pictured || (Math.abs(t.at[0]) + t.reach > p.aisle.outer - 0.2 && t.at[2] + t.reach > 0.7)), c = commission(s, p.history.stations.artist), v = f.stations.verts.filter((_, i) => f.stations.mats[i] === M.station); artists.add(c.artist);
      expect(new Set(v.map((q) => (q.layer ?? 0) & 15)).size, s).toBe(14); for (let n = 0; n < 14; n++) expect(f.spots[`station ${n + 1}`], s).toBeDefined();
      expect(Math.max(...f.stations.verts.map((q) => q.p[2])), s).toBeLessThan(p.aisle.sill - 0.2); expect(Math.min(...f.stations.verts.map((q) => q.p[2])), s).toBeGreaterThan(0.6);
      // Each is next to the one before, or across the nave from it.
      for (let n = 1; n < 14; n++) { const a = whereIs(c, n - 1), b = whereIs(c, n); expect(Math.abs(a.bay - b.bay) + (a.side === b.side ? 0 : 1), s).toBe(1); }
      const walls = f.mesh.verts.filter((q) => Math.abs(q.p[0]) > p.aisle.outer - 0.2 && q.p[2] > 0.7 && q.p[2] < 2.1); const taken = new Set(walls.flatMap((q) => [-1, 0, 1].map((d) => Math.sign(q.p[0]) * (10000 + Math.round(q.p[1] / 0.008) + d)))); for (const q of f.stations.verts.filter((_, i) => i % 7 === 0)) expect(taken.has(Math.sign(q.p[0]) * (10000 + Math.round(q.p[1] / 0.008))), `${s}: a tablet touches a station`).toBe(false);
    }
    expect(artists.size).toBeGreaterThan(3);
  });
  it('ages the old kinds, more the older they are, and leaves the recent ones as they were made', () => {
    for (const { id, years: [a, b] } of ARTISTS) { if (['paint', 'cast', 'cloth', 'steel', 'abstract'].includes(id)) expect(ageOf(id, a), id).toBe(0); else { expect(ageOf(id, b), id).toBeGreaterThan(0.4); expect(ageOf(id, a), id).toBeGreaterThan(ageOf(id, b)); expect(ageOf(id, a), id).toBeLessThanOrEqual(1.2); } }
    for (const s of salts.slice(0, 6)) { const p = planOf(s); expect(orderOf(p).year, s).toBe(p.history.stations.year); }
  });
  it('is dated when such things were made, and tells of it', () => { for (const s of salts) { const h = historyOf(s), [a, b] = ARTISTS.find((q) => q.id === h.stations.artist)!.years; expect(h.stations.year).toBeGreaterThanOrEqual(a); expect(h.stations.year).toBeLessThanOrEqual(b); expect(h.events.some((e) => e.see === 'stations' && e.year === h.stations.year)).toBe(true); } });
});
