/** Where a visitor can stand: within the walls, and clear of piers and furnishings. */
import type { V3 } from '../capital';
import { SEAT } from './chapter';
import { STEP } from './hall';
import { TABLE } from './lady';
import { MIDST } from './cloister';
import { eastEnd } from './layout';
import type { Plan } from './plan';

interface Block { lo: [number, number] | V3; hi: [number, number] | V3 }
/** Circles to keep out of: x, y and radius. */
export function piers(p: Plan): V3[] {
  const c = p.cross, out: V3[] = [], room = (q: Plan) => q.pier.ring + 0.62, r = room(p.arms.nave), last = p.reach + 0.5;
  for (const s of [-1, 1]) {
    for (let k = -last; k <= last; k++) out.push([s * p.pier.x, k * p.bay, r]);
    for (let k = 0; k <= c.quire; k++) out.push([s * p.pier.x, c.y + c.half + k * p.bay, room(p.arms.quire)]);
    for (const t of [-1, 1]) out.push([s * p.pier.x, c.y + t * p.pier.x, c.rim + 0.35], [s * c.ends[1], c.y + t * p.pier.x, room(p.arms.crossing)]);
  }
  { const k = p.cloister, r = MIDST[p.history.cloister.garth]; if (r) out.push([k.x, k.y, r]); }
  if (p.chapter.pier) out.push([p.chapter.x, p.chapter.y, 1.12]);
  return out;
}
/** The nearest place on the floor of the chapter house, which keeps clear of the bench round its walls. */
function inChapter({ x, y, wall, sides, hall, round }: Plan['chapter'], e: V3): [number, number] {
  let u = e[0] - x, v = e[1] - y; const most = wall - 0.85, turn = (2 * Math.PI) / sides;
  if (hall) { const side = hall.half - STEP.out - 0.3; return [x + Math.min(wall - STEP.far - 0.3, Math.max(STEP.out + 0.3 - wall, u)), y + Math.min(side, Math.max(-side, v))]; }
  for (let again = 0; again < 3; again++) for (let k = 0; k < sides; k++) { const c = Math.cos(k * turn), s = Math.sin(k * turn), over = u * c + v * s - most; if (over > 0) { u -= over * c; v -= over * s; } }
  if (round) { const k = Math.min(1, most / Math.hypot(u, v)); u *= k; v *= k; }
  return [x + u, y + v];
}
/** The floors of the cloister: from the passage through the slype, round four walks, and out through the middle of each side to the grass. */
function inCloister({ cloister: k, chapter: h }: Plan): number[][] {
  const near = k.half + 0.4, far = k.half + k.wide - SEAT.out - 0.35, grass = k.half - k.thick - 0.35, side = SEAT.out + 0.35, gap = k.arch.a - 0.3, out = h.y - h.narrow;
  return [
    [k.mid - h.door.a + 0.36, k.mid + h.door.a - 0.36, k.slype[1] - 0.6, out + 0.9], [k.mid - k.wide / 2 + side, k.mid + k.wide / 2 - side, k.y + near, k.slype[1] - 0.35],
    [k.x - far, k.x + far, k.y + near, k.y + far], [k.x - far, k.x + far, k.y - far, k.y - near], [k.x + near, k.x + far, k.y - far, k.y + far], [k.x - far, k.x - near, k.y - far, k.y + far],
    [k.x - grass, k.x + grass, k.y - grass, k.y + grass], [k.x - near - 0.1, k.x + near + 0.1, k.y - gap, k.y + gap], [k.x - gap, k.x + gap, k.y - near - 0.1, k.y + near + 0.1],
  ];
}
/** Through the doorway in the east wall to the Lady chapel, and the floor of that, up to the steps of its altar. */
const inLady = ({ lady: l }: Plan, last: number): number[][] => { const way = l.door.a - 0.36, side = l.half - SEAT.out - 0.35; return [[l.x - way, l.x + way, last - 0.6, l.y + 1], [l.x - side, l.x + side, l.y + SEAT.out + 0.35, l.y + l.long - TABLE.reach - 0.35]]; };
/** Move a point to the nearest place where a visitor can stand. */
export function keepIn(p: Plan, round: V3[], solid: Block[], e: V3) {
  const c = p.cross, h = p.chapter, side = p.aisle.outer - 0.75, m = 0.35;
  // The nave with its aisles runs the whole length, and the transepts cross it. Then come the passage to the chapter house, the cloister, and the Lady chapel.
  const floors = [[-side, side, -(p.reach + 0.5) * p.bay + 0.5, eastEnd(p) - 0.5], [-c.gable + 0.5, c.gable - 0.5, c.y - p.wall.nave + 0.75, c.y + p.wall.nave - 0.75], [c.gable - 0.6, h.x - h.wall + 1.2, c.y - h.door.a + 0.36, c.y + h.door.a - 0.36], ...inCloister(p), ...inLady(p, eastEnd(p))];
  // More than once, since what pushes you off a pier may push you into a tomb.
  for (let again = 0; again < 4; again++) {
    const near = floors.map(([x0, x1, y0, y1]) => [Math.min(x1, Math.max(x0, e[0])), Math.min(y1, Math.max(y0, e[1]))]).concat([inChapter(h, e)]), far = near.map(([x, y]) => Math.hypot(x - e[0], y - e[1])), at = near[far.indexOf(Math.min(...far))];
    e[0] = at[0]; e[1] = at[1];
    for (const [x, y, r] of round) { const dx = e[0] - x, dy = e[1] - y, d = Math.hypot(dx, dy) || 1e-3; if (d < r) { e[0] = x + (dx / d) * r; e[1] = y + (dy / d) * r; } }
    for (const { lo, hi } of solid) if (e[0] > lo[0] - m && e[0] < hi[0] + m && e[1] > lo[1] - m && e[1] < hi[1] + m) {
      const out = [e[0] - lo[0] + m, hi[0] + m - e[0], e[1] - lo[1] + m, hi[1] + m - e[1]], i = out.indexOf(Math.min(...out));
      if (i < 2) e[0] += (i ? 1 : -1) * out[i]; else e[1] += (i === 3 ? 1 : -1) * out[i];
    }
  }
}
