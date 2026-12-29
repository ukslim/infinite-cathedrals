/** Which piece of the building stands where, and which room it belongs to. */
import { Builder, M } from '../geometry/mesh';
import type { V3 } from '../capital';
import { END_DEPTH, GREAT, panesOf, SISTERS, type Lights } from './build';
import type { Plan } from './plan';

export type MeshName = 'bay' | 'junction' | 'free' | 'crossing' | 'end' | 'sisters' | 'gable';
/** Spaces that are only seen from one another through the arches of the crossing. The transepts belong to the crossing. */
export type Room = 'nave' | 'crossing' | 'quire';
export interface Part {
  mesh: MeshName; /** For the random streams of its carving. */ address: string; rooms: Room[];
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
  const parts: Part[] = [], c = p.cross, wide = p.aisle.glass + 0.2, high = p.vault.ridge + 0.5, add = (q: Part) => parts.push(q);
  for (let b = -p.reach; b <= p.reach + c.quire; b++) {
    // Beyond the crossing, bays face the other way, so that every pier is on the side towards it.
    const east = b > p.reach, y = bayAt(p, b), beside = b === p.reach || b === p.reach + 1, m = p.bay / 2 + 1.05;
    add({ mesh: 'bay', address: `bay ${b}`, rooms: [east ? 'quire' : 'nave', ...(beside ? ['crossing' as const] : [])], quarters: east ? 2 : 0, at: [0, y], cell: b + p.reach, box: [[-wide, y - m, 0], [wide, y + m, high]] });
  }
  const west = -(p.reach + 0.5) * p.bay, last = eastEnd(p);
  add({ mesh: 'end', address: 'west wall', rooms: ['nave'], quarters: 0, at: [0, west], cell: 0, box: [[-wide, west - 0.7, 0], [wide, west + 1.1, high]] });
  add({ mesh: 'end', address: 'east wall', rooms: ['quire'], quarters: 2, at: [0, last], cell: p.reach * 2 + c.quire, box: [[-wide, last - 1.1, 0], [wide, last + 0.7, high]] });
  add({ mesh: 'crossing', address: 'crossing', rooms: ['crossing'], quarters: 0, at: [0, c.y], cell: MIDDLE, box: [[-VERGE, c.y - VERGE, 0], [VERGE, c.y + VERGE, c.tower.ridge + 0.6]] });
  for (const [side, s] of [['north', -1], ['south', 1]] as const) {
    for (let k = 1; k < c.ends.length; k++) {
      const x = s * armAt(p, k), m = (c.ends[k] - c.ends[k - 1]) / 2 + 1.05, q = k === 1 ? VERGE : p.wall.aisle + 0.2;
      add({ mesh: k === 1 ? 'junction' : 'free', address: `${side} transept ${k}`, rooms: ['crossing'], quarters: s > 0 ? 3 : 1, at: [x, c.y], cell: MIDDLE + s * k, box: [[x - m, c.y - q, 0], [x + m, c.y + q, high]] });
    }
    const x = s * c.gable;
    add({ mesh: s > 0 ? 'gable' : 'sisters', address: `${side} gable`, rooms: ['crossing'], quarters: s > 0 ? 1 : 3, at: [x, c.y], cell: MIDDLE + s * (c.ends.length - 1), box: [[x - 0.8, c.y - 5.7, 0], [x + 0.8, c.y + 5.7, high]] });
  }
  return parts;
}

/** Pictures painted for the windows, by layer of the glass texture. */
export const GLASS_LAYER = { mosaicSouth: 0, mosaicNorth: 1, upperSouth: 2, upperNorth: 3, west: 4, east: 5, weather: 6, medallions: 7, grisaille: 8, sisters: 9, gable: 10 } as const;
export const PANES = 11;

/** All the glass, as one mesh in the building's own place. `windows` gives the pictures in the lower windows of each cell. Returns which part each run of six indices belongs to. */
export function glazing(p: Plan, parts: Part[], windows: [number, number][]): { mesh: Builder; owner: number[] } {
  const b = new Builder(), owner: number[] = [], { aisle, clerestory } = panesOf(p), c = p.cross, t = c.tower, G = GLASS_LAYER, back = 0.012;
  /** An upright pane: `mid` is its middle at floor level, `along` the way its picture runs, `n` the way it faces. */
  const pane = (i: number, mid: [number, number], along: [number, number], n: [number, number], a: number, z0: number, z1: number, layer: number) => {
    b.grid(2, 2, M.glass, (j, k) => ({ p: [mid[0] - n[0] * back + along[0] * a * (2 * j - 1), mid[1] - n[1] * back + along[1] * a * (2 * j - 1), k ? z1 : z0], n: [...n, 0], u: j, v: 1 - k, open: 1, layer })); owner.push(i);
  };
  const lights = (i: number, l: Lights, mid: [number, number], along: [number, number], n: [number, number], layer: number) => pane(i, mid, along, n, ...l.picture, layer);
  parts.forEach((q, i) => {
    const [x, y] = q.at, held = windows[q.cell];
    if (q.mesh === 'bay') for (const s of [1, -1]) {
      pane(i, [s * aisle.x, y], [0, 1], [-s, 0], aisle.a, aisle.z0, aisle.z1, held[s > 0 ? 0 : 1]);
      pane(i, [s * clerestory.x, y], [0, 1], [-s, 0], clerestory.a, clerestory.z0, clerestory.z1, s > 0 ? G.upperSouth : G.upperNorth);
    }
    if (q.mesh === 'junction' || q.mesh === 'free') for (const s of [1, -1]) {
      const out: [number, number] = [Math.sign(x), 0]; // pictures run away from the crossing
      if (q.mesh === 'free') pane(i, [x, y + s * c.glass], out, [0, -s], aisle.a, aisle.z0, aisle.z1, held[s > 0 ? 0 : 1]);
      pane(i, [x, y + s * clerestory.x], out, [0, -s], clerestory.a, clerestory.z0, clerestory.z1, s > 0 ? G.upperSouth : G.upperNorth);
    }
    if (q.mesh === 'crossing') for (let k = 0; k < 4; k++) for (const s of [1, -1]) {
      const n: [number, number] = [[-1, 0], [0, -1], [1, 0], [0, 1]][k] as [number, number], l: [number, number] = [Math.abs(n[1]) * s, Math.abs(n[0]) * s];
      pane(i, [x - n[0] * t.glass + l[0] * t.apart, y - n[1] * t.glass + l[1] * t.apart], l, n, t.apart, clerestory.z0 + t.up, clerestory.z1 + t.up, k < 2 ? G.upperSouth : G.upperNorth);
    }
    if (q.mesh === 'end') { const s = q.quarters ? -1 : 1; lights(i, GREAT, [x, y - s * END_DEPTH], [1, 0], [0, s], s > 0 ? G.west : G.east); }
    if (q.mesh === 'gable') lights(i, GREAT, [x + END_DEPTH, y], [0, 1], [-1, 0], G.gable);
    if (q.mesh === 'sisters') lights(i, SISTERS, [x - END_DEPTH, y], [0, 1], [1, 0], G.sisters);
  });
  return { mesh: b, owner };
}
