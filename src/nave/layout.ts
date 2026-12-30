/** Which piece of the building stands where, and which room it belongs to. */
import type { V3 } from '../capital';
import { ALTAR, altarAt, BACK, BACKED, choirOf, ORGAN, organAt, PIECE, REACH, STALL } from './choir';
import type { Arm } from './history';
import type { Plan } from './plan';

/** `quire` is a bay of the eastern arm, when its style is not the nave's. */
export type MeshName = 'bay' | 'quire' | 'junction' | 'free' | 'crossing' | 'west' | 'east' | 'sisters' | 'gable' | 'screen' | 'stalls' | 'turned' | 'stallEnd' | 'altar' | 'organ' | 'chapter' | 'chapterDoor' | 'chapterMiddle';
/** Spaces that are only seen from one another through the arches of the crossing. The transepts belong to the crossing. The chapter house, with its passage, is seen only through its doorway in the south transept. */
export type Room = 'nave' | 'crossing' | 'quire' | 'chapter';
export interface Part {
  mesh: MeshName; kind: 'bay' | 'junction' | 'free' | 'crossing' | 'end' | 'gable' | 'screen' | 'stalls' | 'altar' | 'organ' | 'chapter'; arm: Arm; /** For the random streams of its carving. */ address: string; rooms: Room[];
  /** Quarter turns from x to y, then the move. */ quarters: number; at: [number, number];
  /** Which entry of `Furniture.bays` describes what is in it. */ cell: number; box: [V3, V3];
}
/** Bays are counted along the nave, then the eastern arm, then along the transepts from north to south. The shader does the same in `bayOf`. */
export const NAVE = 11, QUIRE = 5, ARM = 3, CELLS = NAVE + QUIRE + 2 * ARM + 1, MIDDLE = NAVE + QUIRE + ARM, PLACES = 64;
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

/** Which of the plainer shaders will do for what is in a box, because neither the crossing nor any sunlight that comes through it can touch it: `Far` in the nave, `East` in the eastern arm. */
export function farFromCrossing(p: Plan, sun: V3, [lo, hi]: [V3, V3]): '' | 'Far' | 'East' {
  const c = p.cross, from = lo[1] - c.y, to = hi[1] - c.y, drift = ((p.aisle.glass - lo[0]) / sun[0]) * sun[1], clear = c.half + 3.2; // light fades from one store to the other over the first 2.6 m
  return to + Math.max(0, drift) < -clear ? 'Far' : from + Math.min(0, drift) > clear ? 'East' : '';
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
  add({ mesh: 'screen', kind: 'screen', arm: 'crossing', address: 'screen', rooms: ['crossing', 'quire'], quarters: 0, at: [0, c.y], cell: MIDDLE, box: [[-4.8, c.y + 3.9, 0], [4.8, c.y + 6.1, 8.6]] });
  // The stalls: a row down each side, and a few turned back against the screen.
  const q = choirOf(p), tall = 4.6, seats = (mesh: MeshName, address: string, quarters: number, at: [number, number], half: number, deep: number, middle = 0) => {
    const turned = quarters === 3, s = quarters ? -1 : 1, box: [V3, V3] = turned ? [[at[0] - half, at[1] - 0.29, 0], [at[0] + half, at[1] + deep, tall]] : [[s > 0 ? at[0] - deep : at[0] - 0.29, at[1] - half, 0], [s > 0 ? at[0] + 0.29 : at[0] + deep, at[1] + half, tall]];
    add({ mesh, kind: 'stalls', arm: 'quire', address, rooms: ['quire', ...(at[1] < c.y + c.half + 9 ? ['crossing' as const] : [])], quarters, at, cell: cellOf(p, 0, Math.max(middle || at[1], c.y + c.half + 0.1)), box });
  };
  for (const [side, s] of [['north', -1], ['south', 1]] as const) {
    for (let i = 0; i < q.pieces; i++) seats('stalls', `${side} stalls ${i}`, s > 0 ? 0 : 2, [s * BACK, q.from + (i + 0.5) * PIECE], PIECE / 2 + 0.1, REACH + 0.1);
    for (const y of [q.from - 0.045, q.to + 0.045]) seats('stallEnd', `${side} stalls end ${y.toFixed(1)}`, s > 0 ? 0 : 2, [s * BACK, y], 0.2, 0.9);
    const w = (BACKED * STALL) / 2; seats('turned', `${side} turned stalls`, 3, [s * q.beside, q.turned], w + 0.1, 1.6);
    for (const e of [-1, 1]) seats('stallEnd', `${side} turned stalls end ${e}`, 3, [s * q.beside + e * (w + 0.045), q.turned], 0.2, 0.9);
  }
  { const at = organAt(p), { place } = p.history.organ, w = ORGAN.half[place] + 0.2, d = ORGAN.deep / 2 + 0.5, on = place === 'screen'; add({ mesh: 'organ', kind: 'organ', arm: on ? 'crossing' : 'quire', address: 'organ', rooms: on ? ['crossing', 'quire'] : ['quire', 'crossing'], quarters: on ? 1 : 2, at: [at[0], at[1]], cell: cellOf(p, 0, at[1]), box: on ? [[-w, at[1] - d, at[2] - 0.1], [w, at[1] + d, at[2] + ORGAN.high[place] + 1.3]] : [[at[0] - d, at[1] - w, at[2] - 0.6], [at[0] + d, at[1] + w, at[2] + ORGAN.high[place] + 1.3]] }); }
  { const y = altarAt(p); add({ mesh: 'altar', kind: 'altar', arm: 'quire', address: 'altar', rooms: ['quire'], quarters: 1, at: [0, y], cell: cellOf(p, 0, y - 0.3), box: [[-ALTAR.half - 0.1, y - ALTAR.rail - 0.2, 0], [ALTAR.half + 0.1, y + ALTAR.deep + 0.1, 6.5]] }); }
  for (const [side, s] of [['north', -1], ['south', 1]] as const) {
    for (let k = 1; k < c.ends.length; k++) {
      const x = s * armAt(p, k), m = (c.ends[k] - c.ends[k - 1]) / 2 + 1.05, q = k === 1 ? VERGE : p.wall.aisle + 0.2;
      add({ mesh: k === 1 ? 'junction' : 'free', kind: k === 1 ? 'junction' : 'free', arm: 'crossing', address: `${side} transept ${k}`, rooms: ['crossing'], quarters: s > 0 ? 3 : 1, at: [x, c.y], cell: MIDDLE + s * k, box: [[x - m, c.y - q, 0], [x + m, c.y + q, high]] });
    }
    const x = s * c.gable;
    add({ mesh: s > 0 ? 'gable' : 'sisters', kind: 'gable', arm: 'crossing', address: `${side} gable`, rooms: ['crossing'], quarters: s > 0 ? 1 : 3, at: [x, c.y], cell: MIDDLE + s * (c.ends.length - 1), box: [[x - 0.8, c.y - 5.7, 0], [x + 0.8, c.y + 5.7, high]] });
  }
  // The chapter house: four pieces of two sides each, then its middle and the passage. It keeps its light in a store of its own.
  const h = p.chapter, out = h.glass + 0.2, up = h.ridge + h.crown + 0.4;
  for (let k = 0; k < 4; k++) {
    // From a little before the first side to a little past the second, from the middle outwards.
    const lo: V3 = [-0.8, -h.half - 0.4, 0], hi: V3 = [out, out, up], turn = ([x, y, z]: V3): V3 => [[x, -y, -x, y][k] + h.x, [y, x, -y, -x][k] + h.y, z], a = turn(lo), b = turn(hi);
    add({ mesh: k === 2 ? 'chapterDoor' : 'chapter', kind: 'chapter', arm: 'crossing', address: `chapter house ${k}`, rooms: ['chapter'], quarters: k, at: [h.x, h.y], cell: CELLS - 1, box: [[Math.min(a[0], b[0]), Math.min(a[1], b[1]), 0], [Math.max(a[0], b[0]), Math.max(a[1], b[1]), up]] });
  }
  add({ mesh: 'chapterMiddle', kind: 'chapter', arm: 'crossing', address: 'chapter house middle', rooms: ['chapter'], quarters: 0, at: [h.x, h.y], cell: CELLS - 1, box: [[h.x + h.passage[0] - 2 * h.thick, h.y - out, 0], [h.x + out, h.y + out, up]] });
  return parts;
}
