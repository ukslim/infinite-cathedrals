/** How far a visitor has to walk before a room can show, so that it need not be there sooner. */
import type { V3 } from '../capital';
import { eastEnd, VERGE, type Room } from './layout';
import type { Plan } from './plan';

export type Place = 'nave' | 'crossing' | 'quire' | 'chapter' | 'walk' | 'lady';
/** Which room somebody stands in. `Sight` works it out in the same way. */
export function placeOf(p: Plan, [x, y]: V3): Place {
  if (y > eastEnd(p) + p.lady.thick) return 'lady';
  const c = p.cross, h = p.chapter, q = y - c.y, beyond = x - c.gable - h.thick, side = -h.narrow - h.thick;
  return beyond > 0 ? (q < -h.corner - 1.2 || (x < h.x - h.wall - h.thick && q < side) ? 'walk' : 'chapter') : q < -VERGE ? 'nave' : q > VERGE ? 'quire' : 'crossing';
}
/** From how far away the inside of the Lady chapel is worth showing. */
export const LADY_SHOWS = 16;
/** Metres on foot, at least, until any of a room comes into sight. 0 if it might show from here already. */
export function walkTo(p: Plan, eye: V3, room: Room): number {
  const here = placeOf(p, eye), c = p.cross, k = p.cloister, h = p.chapter, side = c.y - h.narrow - h.thick;
  // The doorway of the chapter house shows from anywhere in the crossing, and a little of it from the ends of the arms beside it.
  const door = Math.hypot(eye[0] - c.gable, eye[1] - c.y), gate = Math.hypot(eye[0] - k.mid, eye[1] - side), clear = (d: number, free: number) => Math.max(0, d - free);
  // The doorway of the Lady chapel is behind the high altar, if it is in the middle. In an aisle it shows from far off, but too small there to matter.
  if (room === 'lady') return here === 'lady' ? 0 : clear(Math.hypot(eye[0] - p.lady.x, eye[1] - eastEnd(p)), LADY_SHOWS);
  if (room === 'outside' || room === 'walk') return here === 'walk' || here === 'chapter' ? 0 : clear(door, 5);
  if (room === 'chapter') return here === 'nave' || here === 'quire' || here === 'lady' ? clear(Math.abs(eye[1] - c.y) - VERGE, 5) : 0;
  if (here === 'walk') return clear(gate, 3) + (room === 'crossing' ? 0 : 6);
  if (here === 'chapter') return room === 'crossing' ? 0 : clear(door, 3);
  return 0;
}
