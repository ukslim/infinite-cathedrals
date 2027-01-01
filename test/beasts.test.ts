import { expect, test } from 'vitest';
import { SCENES } from '../src/beasts';
import { carve, growBoss, growMisericord, packBlades, BLADE_FLOATS, type Shows } from '../src/capital';

const THEMES: Shows[] = ['leaves', 'rose', 'vine', 'lion', 'dragon', 'shield', 'eagle', 'ram', 'ox', 'sleeper', 'cat', 'bear', 'owl', 'pelican', 'hares', 'mouse'];
const ALL: Shows[] = [...THEMES, ...SCENES.map((s) => `under ${s}` as const)], salts = Array.from({ length: 25 }, (_, i) => `s${i}`);

test('every subject fits the block it is cut from, in every hand', () => {
  for (const shows of ALL) for (const salt of salts) {
    const { blades, bell, lumps = blades.filter((b) => b.lump === 1) } = carve(shows, salt, 'x') as ReturnType<typeof carve> & { lumps?: ReturnType<typeof carve>['blades'] };
    expect(blades.length, shows).toBeLessThanOrEqual(384);
    expect([...packBlades(blades)].every(Number.isFinite), shows).toBe(true);
    for (const b of lumps) for (const [p, r] of [[b.o, b.r0], [b.t, b.r1]] as const) {
      expect(Math.max(Math.abs(p[0]), Math.abs(p[1])) + r, `${shows} across`).toBeLessThan(0.335);
      expect(p[2] + r * b.turn, `${shows} high`).toBeLessThan(bell.h + 0.24);
    }
  }
});
test('blades and lumps take the same room', () => { for (const s of ['lion', 'leaves'] as const) { const c = carve(s, 'a'); expect(packBlades(c.blades).length).toBe(c.blades.length * BLADE_FLOATS); } });
test('most bosses are leaves, and everything turns up sooner or later', () => {
  const seen = new Map<string, number>(); for (let i = 0; i < 900; i++) { const s = growBoss('wells', `bay ${i}`, 'boss').shows!; seen.set(s, (seen.get(s) ?? 0) + 1); }
  expect([...seen.keys()].sort()).toEqual([...THEMES].sort()); expect(Math.max(...seen.values())).toBe(seen.get('leaves'));
});
test('no two seats side by side are alike', () => {
  for (const salt of salts) for (const where of ['stalls 1', 'stalls 2']) { const row = [0, 1, 2, 3].map((i) => growMisericord(salt, where, `misericord ${i}`).shows); expect(new Set(row).size).toBe(4); }
});
test('a carving is the same each time', () => expect(carve('dragon', 'a', 'b').blades).toEqual(carve('dragon', 'a', 'b').blades));
