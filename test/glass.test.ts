import { describe, expect, it, test } from 'vitest';
import { GLASS, layersOf, saintly, SCENE, sheetOf, STORIES, story, TALL } from '../src/glass/cartoon';
import { closest, holds, wider } from '../src/nave/glazier';
import { armsInGlass, familiesOf } from '../src/nave/families';
import { headMap, headOf } from '../src/nave/openings';
import { traceryOf } from '../src/nave/parts';
import { furnish } from '../src/nave/furnish';
import { historyOf } from '../src/nave/history';
import { planOf } from '../src/nave/plan';
import { SAINTS, type Saint } from '../src/nave/saintly';
import { DEEDS, deedOf, MIRACLES } from '../src/glass/miracles';
import { COUNT, NAMES, taleOf } from '../src/glass/tales';
import { eyeOf } from '../src/nave/works';
import { DRAW, picturesOf, type Pane } from '../src/nave/windows';
import { stream } from '../src/rng';

const count = (data: Uint8Array, what: number) => { let n = 0; for (let o = 0; o < data.length; o += 4) if (data[o] === what) n++; return n; };
const SALTS = ['wells', 'lincoln', 'ely', '3', 'york', 'durham', 'truro', 'c', 'e', 'j'];

test('every saint makes a cartoon that fits, with a face, hands and cloth', () => {
  for (const name of Object.keys(SAINTS) as Saint[]) {
    const { w, h, data } = saintly(stream('glass', name), name); expect([w, h], name).toEqual([TALL.w, TALL.h]);
    expect(count(data, GLASS.skin), name).toBeGreaterThan(2500); expect(count(data, GLASS.robe) + count(data, GLASS.mantle), name).toBeGreaterThan(60000);
    for (let y = 0; y < h; y++) for (const x of [0, w - 1]) expect(data[(y * w + x) * 4], `${name} at the edge`).toBe(0);
  }
}, 30000);
test('every scene stands on grass with all its people in it', () => {
  for (let n = 0; n < 14; n++) {
    const { data } = story(stream('glass', n), n), feet = Array.from({ length: SCENE }, (_, x) => data[((SCENE - 2) * SCENE + x) * 4]);
    expect(feet.filter((q) => q === GLASS.grass).length, `scene ${n}`).toBeGreaterThan(SCENE * 0.4); expect(count(data, GLASS.skin), `scene ${n}`).toBeGreaterThan(700); expect(count(data, GLASS.halo), `scene ${n}`).toBeGreaterThan(700);
    for (let x = 0; x < SCENE; x++) expect([0, GLASS.blue], `scene ${n}, top`).toContain(data[x * 4]);
  }
});
test('the older tales have people in them, all of them sound shapes, and each can be told by what it says', () => {
  expect(NAMES.length).toBe(COUNT); const told = new Set<string>();
  for (let n = 0; n < COUNT; n++) for (const hand of [1, 2]) {
    const t = taleOf(n, { head: 1.1, slim: 0.94, hands: 1.3, folds: hand }, stream('tale', hand, n)); told.add(t.reads);
    for (const q of t.pieces) for (const line of [...q.shape, ...(q.lines ?? [])]) for (const [x, y] of line) expect(Number.isFinite(x) && Number.isFinite(y), NAMES[n]).toBe(true);
  }
  expect(told.size).toBe(COUNT);
  for (let n = 0; n < COUNT; n++) { const { data } = story(stream('glass', n), 14 + n); expect(count(data, GLASS.skin), NAMES[n]).toBeGreaterThan(400); expect(count(data, GLASS.blue), NAMES[n]).toBeGreaterThan(SCENE * SCENE * 0.02); for (let x = 0; x < SCENE; x++) expect([0, GLASS.blue, GLASS.sky], `${NAMES[n]}, top`).toContain(data[x * 4]); }
}, 20000);
test('a window full of stories begins where a tale begins', () => {
  const tells: number[] = [DRAW.mosaic, DRAW.medallions, DRAW.mosaicAll, DRAW.roundels], begun = new Set<number>();
  for (const salt of SALTS) for (const d of picturesOf(planOf(salt)).designs) if (tells.includes(d[3])) begun.add(d[17]);
  expect([...begun].sort((a, b) => a - b)).toEqual([0, 14, 21, 28]);
});
test('the saint of the place has twelve stories, whoever it is, and is seen in all but one', () => {
  const told = new Set<string>(); expect(DEEDS.length).toBe(MIRACLES); expect(STORIES).toBe(28 + MIRACLES); expect(STORIES % 2).toBe(0);
  for (const kind of ['bishop', 'abbot', 'abbess', 'Sidwell'] as const) for (let n = 0; n < MIRACLES; n++) {
    const said = `${DEEDS[n]}, ${kind}`, t = deedOf(n, kind, { head: 1.1, slim: 0.94, hands: 1.3, folds: 1 }, stream('deed', n)); told.add(t.reads);
    for (const q of t.pieces) for (const line of [...q.shape, ...(q.lines ?? [])]) for (const [x, y] of line) expect(Number.isFinite(x) && Number.isFinite(y), said).toBe(true);
    const { data } = story(stream('glass', n), 28 + n, kind); if (DEEDS[n] !== 'The shrine') expect(count(data, GLASS.halo), said).toBeGreaterThan(250); /* there the saint is inside */ expect(count(data, GLASS.skin), said).toBeGreaterThan(400); for (let x = 0; x < SCENE; x++) expect([0, GLASS.blue, GLASS.sky], `${said}, top`).toContain(data[x * 4]);
  }
  expect(told.size).toBe(MIRACLES + 2); // Sidwell's purse and scythe
}, 30000);
test('one window in the quire tells them, and the history says so', () => {
  for (const salt of SALTS) { const p = planOf(salt), { bays, spots, pictures } = furnish(p), having = bays.flatMap((b) => b.windows).filter((w) => w === pictures.legend); expect(having.length, salt).toBe(1); expect(spots['saint\u2019s window'].at[1], salt).toBeGreaterThan(p.cross.y + p.cross.half); expect(p.history.events.some((e) => e.see === 'saint\u2019s window' && e.text.includes(p.history.saint)), salt).toBe(true); }
});
test('the sheets that go to the chip have the size it expects', () => {
  const { saints } = picturesOf(planOf('wells')); expect(new Set(saints).size).toBe(saints.length);
  for (const n of [0, saints.length, layersOf(saints.length) - 1]) { expect(sheetOf('wells', saints, n, false).length).toBe(TALL.w * TALL.h * 4); expect(sheetOf('wells', saints, n, true).length).toBe(TALL.w * TALL.h); }
});
test('each picture has all its numbers, and each Victorian window can be found', () => {
  let some = 0;
  for (const salt of SALTS) {
    const p = planOf(salt), f = furnish(p), { glass } = historyOf(salt); for (const d of f.pictures.designs) { expect(d.length, salt).toBe(18); expect(d.every(Number.isFinite), salt).toBe(true); }
    for (const { year } of [...Object.values(glass.lower), ...(glass.west ? [glass.west] : [])]) { some++; expect(year).toBeGreaterThan(1840); expect(year).toBeLessThan(1900); }
    expect(!!f.spots['victorian window'], salt).toBe(!!glass.lower.nave);
    if (glass.lower.nave) expect(f.bays.some((b) => b.windows.includes(f.pictures.lower.nave.victorian!)), salt).toBe(true);
  }
  expect(some).toBeGreaterThan(5);
});
test('the lens takes in what shows of the window in front, and only when it is close', () => {
  const pane: Pane = { owner: 0, mid: [0, 10], along: [1, 0], n: [0, -1], a: 1.5, z0: 2, z1: 8, layer: 4 }, look = (fov: number, yaw = 0) => eyeOf({ eye: [0, 0, 1.7], yaw, pitch: 0.32, fov }, 1.5), at = (fov: number, yaw = 0) => closest([pane], look(fov, yaw), 1536, (2 * Math.tan(fov / 2)) / 900, () => true);
  expect(at(1.1)).toBeUndefined(); expect(at(0.15, Math.PI)).toBeUndefined();
  const near = at(0.1)!; expect(near.layer).toBe(4); const [u, v, w, h] = near.cut; expect(u).toBeGreaterThanOrEqual(0); expect(u + w).toBeLessThanOrEqual(1); expect(u + w / 2).toBeCloseTo(0.5, 1); expect(h).toBeLessThan(0.45); expect(v).toBeGreaterThan(0);
  expect(holds(wider(near.cut), near.cut)).toBe(true); expect(holds(near.cut, wider(near.cut))).toBe(false);
  expect(closest([pane], look(0.1), 1536, 0.0002, () => false)).toBeUndefined();
});

describe('the heads of windows', () => {
  const styles = ['york', 'salt 3', 'lincoln', 'exeter'].flatMap((salt) => { const p = planOf(salt); return [...Object.values(p.arms).map((q) => [q.aisle.window, q.aisle.bars] as const), [p.lady.window, p.lady.bars] as const, [p.lady.east, p.lady.eastBars] as const]; });
  it('have every opening found, alike on both sides, with no light lost', () => {
    for (const [arch, bars] of styles) {
      const head = headOf(arch, bars); if (!head) continue; const { cells, map } = headMap(arch, bars, 192);
      expect(cells.filter((c) => c.light).length, `${bars.kind} ${bars.lights}`).toBe(bars.lights); expect(cells.length).toBeLessThan(192); expect(map.length).toBe(192 * 193 * 4);
      for (const c of cells) if (c.r > 0.1 && !c.light) { expect(Math.abs(c.x) + c.r).toBeLessThan(arch.a + 0.05); expect(cells.some((o) => Math.hypot(o.x + c.x, o.y - c.y) < 0.12), `${bars.kind} ${bars.lights} at ${c.x.toFixed(2)}, ${c.y.toFixed(2)}`).toBe(true); }
    }
  });
  it('have no circle inside a light', () => {
    for (const lights of [2, 3, 4, 7]) { const arch = { a: 0.55 * lights, r: 0.55 * lights * 1.42, spring: 4 }, w = 1.1, { bars } = traceryOf(arch, 1, { kind: 'geometric', lights }); const rings = bars.filter((l) => Math.hypot(l[0][0] - l.at(-1)![0], l[0][1] - l.at(-1)![1]) < 1e-6); expect(rings.length).toBeGreaterThan(0); for (const l of rings) expect(Math.min(...l.map((p) => p[1]))).toBeGreaterThan(4 + w * 0.2); }
  });
  it('write the arms of a family as one number that a float can hold', () => { for (const f of familiesOf('york')) { const n = armsInGlass(f.arms); expect(Number.isInteger(n) && n >= 0 && n < 7 ** 5).toBe(true); } });
});
