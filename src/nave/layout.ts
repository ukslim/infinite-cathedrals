/** Which piece of the building stands where, and which room it belongs to. */
import type { V3 } from '../capital';
import type { Arm } from './history';
import type { Plan } from './plan';

/** `quire` is a bay of the eastern arm, when its style is not the nave's. */
export type MeshName = 'bay' | 'quire' | 'junction' | 'free' | 'crossing' | 'west' | 'east' | 'sisters' | 'gable' | 'screen';
/** Spaces that are only seen from one another through the arches of the crossing. The transepts belong to the crossing. */
export type Room = 'nave' | 'crossing' | 'quire';
export interface Part {
  mesh: MeshName; kind: 'bay' | 'junction' | 'free' | 'crossing' | 'end' | 'gable' | 'screen'; arm: Arm; /** For the random streams of its carving. */ address: string; rooms: Room[];
  /** Quarter turns from x to y, then the move. */ quarters: number; at: [number, number];
  /** Which entry of `Furniture.bays` describes what is in it. */ cell: number; box: [V3, V3];
}
/** Bays are counted along the nave, then the eastern arm, then along the transepts from north to south. The shader does the same in `bayOf`. */
export const NAVE = 11, QUIRE = 5, ARM = 3, CELLS = NAVE + QUIRE + 2 * ARM + 1, MIDDLE = NAVE + QUIRE + ARM, PLACES = 32;
/** How far from the middle of the crossing its last stones reach into the nave. Beyond this, the crossing is seen only through the openings there. */
export const VERGE = 6.72;

/** Middle of a bay of the nave (0 is the middle one) or of the eastern arm (counting on from the nave). */
export const bayAt = (p: Plan, bay: number) => bay * p.bay + (bay > p.reach ? 2 * p.cross.half : 0);
/** Middle of a transept's bay: 1 is the one beside the crossing. */
export const armAt = (p: Plan, k: number) => (p.cross.ends[k - 1] + p.cross.ends[k]) / 2;
export const eastEnd = (p: Plan) => bayAt(p, p.reach + p.cross.quire) + p.bay / 2;

/** Which cell a place on the floor falls in. `bayOf` in light.wgsl does the same. */
export function cellOf(p: Plan, x: number, y: number): number {
  const c = p.cross, q = y - c.y, clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  if (Math.abs(q) >= c.half) return clamp(Math.floor((q > 0 ? y - 2 * c.half : y) / p.bay + 0.5) + p.reach, 0, NAVE + QUIRE - 1);
  const ax = Math.abs(x), k = ax < c.ends[0] ? 0 : ax < c.ends[1] ? 1 : Math.min(ARM, 2 + Math.floor((ax - c.ends[1]) / p.bay));
  return MIDDLE + Math.sign(x) * k;
}

/** Whether neither the crossing nor any sunlight that comes through it can touch what is in a box, so that the plainer shaders will do. */
export function farFromCrossing(p: Plan, sun: V3, [lo, hi]: [V3, V3]): boolean {
  const c = p.cross, from = lo[1] - c.y, to = hi[1] - c.y, drift = ((p.aisle.glass - lo[0]) / sun[0]) * sun[1], clear = c.half + 3.2; // light fades from one store to the other over the first 2.6 m
  return to + Math.max(0, drift) < -clear || from + Math.min(0, drift) > clear;
}

export function layout(p: Plan): Part[] {
  const parts: Part[] = [], c = p.cross, wide = p.aisle.glass + 0.2, high = p.tall + 0.5, add = (q: Part) => parts.push(q);
  for (let b = -p.reach; b <= p.reach + c.quire; b++) {
    // Beyond the crossing, bays face the other way, so that every pier is on the side towards it.
    const east = b > p.reach, y = bayAt(p, b), beside = b === p.reach || b === p.reach + 1, m = p.bay / 2 + 1.05;
    add({ mesh: east && p.arms.quire !== p.arms.nave ? 'quire' : 'bay', kind: 'bay', arm: east ? 'quire' : 'nave', address: `bay ${b}`, rooms: [east ? 'quire' : 'nave', ...(beside ? ['crossing' as const] : [])], quarters: east ? 2 : 0, at: [0, y], cell: b + p.reach, box: [[-wide, y - m, 0], [wide, y + m, high]] });
  }
  const west = -(p.reach + 0.5) * p.bay, last = eastEnd(p);
  add({ mesh: 'west', kind: 'end', arm: 'nave', address: 'west wall', rooms: ['nave'], quarters: 0, at: [0, west], cell: 0, box: [[-wide, west - 0.7, 0], [wide, west + 1.1, high]] });
  add({ mesh: 'east', kind: 'end', arm: 'quire', address: 'east wall', rooms: ['quire'], quarters: 2, at: [0, last], cell: p.reach * 2 + c.quire, box: [[-wide, last - 1.1, 0], [wide, last + 0.7, high]] });
  add({ mesh: 'crossing', kind: 'crossing', arm: 'crossing', address: 'crossing', rooms: ['crossing'], quarters: 0, at: [0, c.y], cell: MIDDLE, box: [[-VERGE, c.y - VERGE, 0], [VERGE, c.y + VERGE, c.tower.ridge + 0.6]] });
  add({ mesh: 'screen', kind: 'screen', arm: 'crossing', address: 'screen', rooms: ['crossing', 'quire'], quarters: 0, at: [0, c.y], cell: MIDDLE, box: [[-4.8, c.y + 3.9, 0], [4.8, c.y + 6.1, 8.3]] });
  for (const [side, s] of [['north', -1], ['south', 1]] as const) {
    for (let k = 1; k < c.ends.length; k++) {
      const x = s * armAt(p, k), m = (c.ends[k] - c.ends[k - 1]) / 2 + 1.05, q = k === 1 ? VERGE : p.wall.aisle + 0.2;
      add({ mesh: k === 1 ? 'junction' : 'free', kind: k === 1 ? 'junction' : 'free', arm: 'crossing', address: `${side} transept ${k}`, rooms: ['crossing'], quarters: s > 0 ? 3 : 1, at: [x, c.y], cell: MIDDLE + s * k, box: [[x - m, c.y - q, 0], [x + m, c.y + q, high]] });
    }
    const x = s * c.gable;
    add({ mesh: s > 0 ? 'gable' : 'sisters', kind: 'gable', arm: 'crossing', address: `${side} gable`, rooms: ['crossing'], quarters: s > 0 ? 1 : 3, at: [x, c.y], cell: MIDDLE + s * (c.ends.length - 1), box: [[x - 0.8, c.y - 5.7, 0], [x + 0.8, c.y + 5.7, high]] });
  }
  return parts;
}
