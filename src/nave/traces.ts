/**
 * What happened to the building, as it shows in the stone itself: where a fire turned it pink, where work stopped for years and went on in stone from another quarry,
 * a door that was walled up, and the marks by which masons claimed their pay. All but the door is drawn by `told` and `signed` in nave.wgsl.
 */
import type { V3 } from '../capital';
import { Builder, heightAt, M, onArch, type Arch } from '../geometry/mesh';
import type { Rng } from '../rng';
import { bayAt } from './layout';
import { chevron, buds, nookShaft } from './parts';
import type { Plan } from './plan';
import { SLIM } from './profiles';
import { follow, onWall, scaled } from './tabernacle';

export interface Traces {
  /** Where the fire was, how far its heat reached along the floor and how high, and whether it did the same on the other side of the nave. */ fire?: { at: [number, number]; reach: number; high: number; both: boolean };
  /** West of here the stone is from another quarry, and which. */ join?: { y: number; stone: number };
  door?: { side: 1 | -1; bay: number; y: number };
  /** Where the masons who signed most of their stones were at work, and a seed for what they drew. */ marks: { at: [number, number]; bay: number; side: 1 | -1; seed: number };
}
export function tracesOf(p: Plan): Traces {
  const { fire, join, door, marks } = p.history.traces, pier = (p.wall.nave + p.wall.aisle) / 2, { y: cy, half, ends } = p.cross, among = (t: number, a: number, b: number) => a + Math.min(b - a, Math.floor(t * (b - a + 1))), bay = (t: number) => among(t, 2 - p.reach, p.reach - 2), last = ends[ends.length - 1];
  const beside = p.reach + among(marks.along, 1, Math.max(1, p.cross.quire - 1)), free = door ? (-door.side as 1 | -1) : marks.side;
  return {
    ...(fire && { fire: fire.where === 'arch' ? { at: [pier, cy + half], reach: 3.5, high: 11, both: true } : fire.where === 'aisle' ? { at: [fire.side * (p.aisle.outer - 0.5), bayAt(p, bay(fire.along)) + p.bay / 2], reach: 3.5, high: 6.5, both: false } : { at: [fire.side * (last - 0.6), cy + (fire.along - 0.5) * 3], reach: 4.6, high: 8, both: false } }),
    ...(join && { join: { y: bayAt(p, among(join.along, -2, 2)) + p.bay * 0.36, stone: join.stone } }),
    ...(door && (() => { const k = p.reach + among(door.along, 1, Math.max(1, p.cross.quire - 1)); return { door: { side: door.side, bay: k, y: bayAt(p, k) } }; })()),
    marks: { at: [free * p.aisle.outer, bayAt(p, beside)], bay: beside, side: free, seed: marks.seed },
  };
}
/** As the shader has it: see `trace` in light.wgsl. */
export const packTraces = (t: Traces) => [...(t.fire ? [...t.fire.at, t.fire.reach, t.fire.high] : [0, 0, 0, 1]), t.fire?.both ? 1 : 0, t.join?.y ?? -1e5, t.join?.stone ?? 0, t.marks.seed, ...t.marks.at, 0, 0];

/** How tall the door was, to its crown, and half its width, moulding left out. */
export const DOOR = { a: 0.6, top: 1.8, out: 0.24 };
/** A door that leads nowhere: its moulding, and inside that a wall of smaller stones. Against a wall at x = 0 that faces -x. The bench along the wall is later than the door. */
export function walledDoor(b: Builder, p: Plan, g: Rng) {
  const { a, top } = DOOR, style = p.history.arms.quire.style, r = style === 'norman' ? a : style === 'perp' ? a * 1.02 : a * g.range(1.25, 1.6), arch: Arch = { a, r, spring: 0 }; arch.spring = top - heightAt(arch, 0);
  b.wear = g.range(0.35, 0.6);
  const line = (out: number, n = 14): V3[] => { const head = Array.from({ length: n + 1 }, (_, i) => { const q = onArch(arch, i / n, out); return [q.y, arch.spring + q.z] as [number, number]; }); return onWall([[a + out, 0.3], ...head, ...head.slice(0, -1).reverse().map(([y, z]): [number, number] => [-y, z]), [-a - out, 0.3]]); };
  if (style === 'norman') { chevron(b, arch, -0.03, 0, 0.13, 0.085, 0.022, 3); follow(b, scaled(SLIM, 0.5), line(0.01)); for (const s of [-1, 1]) nookShaft(b, -0.05, s * (a + 0.12), 0.42, arch.spring, 0.055); follow(b, scaled(SLIM, 0.4), line(0.25).slice(1, -1)); }
  else { follow(b, scaled(SLIM, 0.95), line(0.03)); follow(b, scaled(SLIM, 0.6), line(0.115)); follow(b, scaled(SLIM, style === 'perp' ? 1.25 : 1.05), line(0.2)); if (style === 'decorated') buds(b, line(0.06, 9).slice(1, -1).map(([x, y, z]): V3 => [x - 0.03, y, z]), 0.024); }
  { const inner = line(-0.02), outer = line(0.27); b.grid(2, inner.length, M.dressed, (i, j) => { const [, y, z] = (i ? outer : inner)[j]; return { p: [-0.024, y, z], n: [-1, 0, 0], u: z, v: i * 0.29, open: 0.45 }; }); } // plain stone behind it, or the wall shows through the gaps
  // The stones that fill it were put in by somebody in a hurry.
  const N = 25, lean = g.range(-0.012, 0.012); b.grid(2, N, M.ashlar, (i, j) => { const y = ((j / (N - 1)) * 2 - 1) * a, z = i ? heightAt(arch, Math.abs(y) * 0.9999) : 0.3; return { p: [-0.012 - 0.01 * Math.cos((y / a) * 1.4) + lean * (y / a) * 0.5, y, z], n: [-1, 0, 0], u: y + 7.3, v: z, open: 0.9 - 0.35 * Math.max(0, Math.abs(y) / a - 0.85) / 0.15, layer: 1 }; });
  b.wear = 0;
}
