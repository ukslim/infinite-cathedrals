/** Where things stand in the eastern arm: the stalls of the choir in its first bays, and beyond them the sanctuary, which is left clear up to the altar. */
import type { Plan } from './plan';

/** Width of one stall, how many make a piece of the row, and how many are turned back against the screen on each side of its doorway. */
export const STALL = 0.66, ROW = 4, BACKED = 3;
export const PIECE = STALL * ROW;
/** How far the back of the stalls is from the middle of the church, and how far they reach out from it to the front of the last desk. */
export const BACK = 3.98, REACH = 2.37;
/** Half the length of a desk: visitors can step in between one and the next. */
export const DESK = PIECE / 2 - 0.41;

export interface Choir { /** Where the rows begin and end along the church, and of how many pieces. */ from: number; to: number; pieces: number; /** The back of those that face east, and the middle of each group across the church. */ turned: number; beside: number; /** Bays of the eastern arm that they take up. */ bays: number }
export function choirOf(p: Plan): Choir {
  const c = p.cross, bays = c.quire > 3 ? c.quire - 2 : 2, from = c.y + 7.32, pieces = Math.floor((c.half + bays * p.bay + 0.25 - 7.32) / PIECE);
  return { from, to: from + pieces * PIECE, pieces, turned: c.y + 5.9, beside: 2.4, bays };
}

/** The high altar and the carved wall behind it: half its width and its depth, half the width of its middle part; the steps, how far they come forward and half their width; the table; and the rail. */
export const ALTAR = { half: 4.0, deep: 0.5, middle: 1.42, steps: 3, reach: 2.3, wide: 2.55, table: { near: 0.2, deep: 0.82, half: 1.3, high: 1.0 }, rail: 3.15, railed: 3.45, /** How high the wall behind it is where it has no niches. */ low: 3.98, /** And in any building. */ wall: (p: Plan) => (p.history.altar.kind === 'niches' ? 4.62 : ALTAR.low), /** Whether it has six candles, or two. */ six: (p: Plan) => p.history.altar.restored !== undefined || p.history.altar.kind === 'ciborium' || p.history.altar.kind === 'mosaic' };
/** The face of that wall. In a long eastern arm it stands a bay short of the end, with room behind it; in a short one, against the end wall. */
export const altarAt = (p: Plan) => p.cross.y + p.cross.half + p.cross.quire * p.bay - (p.cross.quire > 3 ? p.bay + ALTAR.deep / 2 : ALTAR.deep + 0.02);

/** The niches in that wall, three on each side of the middle and two rows of them: how far apart, half the width of each and how deep it is, the floors of both rows, and how tall a figure may be. */
export const nichesOf = (p: Plan) => { const late = p.history.altar.style === 'perp', pitch = (ALTAR.half - 0.12 - ALTAR.middle) / 3, R = pitch / 2 - 0.075; return { pitch, R, a: late ? R * 0.84 : pitch / 2 - 0.13, deep: late ? 0.22 : 0.26, sills: late ? [1.0, 2.86] : [1.0, 2.72], tall: 0.96, at: (s: number, i: number) => s * (ALTAR.middle + (i + 0.5) * pitch) }; };

/** The organ: its depth, how high its pipes stand over its floor, half its width and its height, in each of the two places it may have. */
export const ORGAN = { deep: 0.95, foot: 1.3, half: { screen: 2.15, north: 1.72 }, high: { screen: 5.1, north: 4.5 } };
export const organAt = (p: Plan): [number, number, number] => { const c = p.cross; return p.history.organ.place === 'screen' ? [0, c.y + 5.03, 4.77] : [-4.44 + ORGAN.deep / 2, c.y + c.half + 1.5 * p.bay, 4.86]; };
