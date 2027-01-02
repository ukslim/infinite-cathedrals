/**
 * What can be seen from where the visitor stands. Rooms are seen from one another only through openings, so each room is given the parts of the
 * screen in which it can show, and anything that falls outside them need not be drawn. Errs on the side of drawing too much.
 */
import type { V3 } from '../capital';
import { crownOf, heightAt } from '../geometry/mesh';
import type { Room } from './layout';
import { eastEnd, VERGE } from './layout';
import { ALTAR, altarAt } from './choir';
import type { Plan } from './plan';

/** Left, bottom, right, top; the screen runs from -1 to 1 each way. */
export type Rect = [number, number, number, number];
export interface Eye { at: V3; right: V3; up: V3; back: V3; /** Tangents of half the angle of view. */ tanX: number; tanY: number }
const SCREEN: Rect = [-1, -1, 1, 1], NEAR = 0.05;
export const meet = (a: Rect, b: Rect): Rect | undefined => { const r: Rect = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]; return r[0] < r[2] && r[1] < r[3] ? r : undefined; };

/** Smallest rectangle on the screen round some points joined by edges. Parts behind the eye are cut away first. */
export function bounds(e: Eye, points: V3[], edges: [number, number][]): Rect | undefined {
  const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], q = points.map((p): V3 => { const v: V3 = [p[0] - e.at[0], p[1] - e.at[1], p[2] - e.at[2]]; return [dot(v, e.right) / e.tanX, dot(v, e.up) / e.tanY, -dot(v, e.back)]; }), r: Rect = [Infinity, Infinity, -Infinity, -Infinity];
  const take = (x: number, y: number, z: number) => { r[0] = Math.min(r[0], x / z); r[1] = Math.min(r[1], y / z); r[2] = Math.max(r[2], x / z); r[3] = Math.max(r[3], y / z); };
  for (const [x, y, z] of q) if (z >= NEAR) take(x, y, z);
  for (const [i, j] of edges) { const a = q[i], b = q[j]; if (a[2] >= NEAR === b[2] >= NEAR) continue; const t = (NEAR - a[2]) / (b[2] - a[2]); take(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR); }
  return r[0] <= r[2] ? r : undefined;
}
const BOX: [number, number][] = []; for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) BOX.push([i, i | b]);
const RING: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 0]];

/** The part of the screen a level rectangle covers, with a little to spare; undefined if it is out of view. */
export function onLevel(e: Eye, [x0, y0]: [number, number], [x1, y1]: [number, number], z: number): Rect | undefined {
  const r = bounds(e, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], RING), m = 0.06;
  return r && meet([r[0] - m, r[1] - m, r[2] + m, r[3] + m], SCREEN);
}

export class Sight {
  /** Whether the visitor is in the chapter house. */ readonly inside: boolean; /** Or in the cloister. */ readonly inWalk: boolean; /** Or in the Lady chapel. */ readonly inLady: boolean;
  readonly rooms: Record<Room, Rect[]> = { nave: [], crossing: [], quire: [], chapter: [], lady: [], walk: [], outside: [] };
  /** `mirror`: height of a level mirror in which the building is seen upside down. */
  constructor(private e: Eye, p: Plan, private mirror?: number, /** Draw whatever is on the screen, hidden or not. */ all = false, /** The part of the screen that matters. */ within: Rect = SCREEN) {
    const c = p.cross, q = e.at[1] - c.y, order: Room[] = ['nave', 'crossing', 'quire'], at = q < -VERGE ? 0 : q > VERGE ? 2 : 1;
    // The doorway of the chapter house, where it is narrowest: in the middle of the wall.
    const { door, thick } = p.chapter, x = c.gable + thick, beyond = e.at[0] - x, h = p.chapter, side = -h.narrow - thick, inWalk = (this.inWalk = beyond > 0 && (q < -h.corner - 1.2 || (e.at[0] < h.x - h.wall - thick && q < side))), inside = (this.inside = beyond > 0 && !inWalk);
    // The doorway of the Lady chapel, in the middle of the wall as well.
    const l = p.lady, last = eastEnd(p) + l.thick, inLady = (this.inLady = e.at[1] > last);
    if (all) { for (const r of [...order, 'chapter' as const, 'walk' as const, 'lady' as const]) this.rooms[r] = [within]; if (beyond > 0) this.rooms.outside = [within]; return; }
    const hole = this.opening([[x, c.y - door.a - 0.02], [x, c.y + door.a + 0.02]], crownOf(door) + 0.02);
    // And its other doorway, on the way to the cloister.
    const mid = p.cloister.mid, gap = this.opening([[mid - door.a - 0.02, c.y + side], [mid + door.a + 0.02, c.y + side]], crownOf(door) + 0.02);
    const through = (a: Room, b: Room, hole: Rect | undefined) => { if (hole && !this.rooms[b].includes(within)) for (const w of this.rooms[a]) { const m = meet(w, hole); if (m) this.rooms[b].push(m); } };
    const sides = [l.x - l.door.a - 0.02, l.x + l.door.a + 0.02], porch = inLady || !this.screened(p, sides, last) ? this.opening([[sides[0], last], [sides[1], last]], crownOf(l.door) + 0.02) : undefined;
    this.rooms[inWalk ? 'walk' : inside ? 'chapter' : inLady ? 'lady' : order[at]] = [within];
    if (Math.abs(e.at[1] - last) < 0.6 && Math.abs(e.at[0] - l.x) < 1.6) this.rooms.quire = this.rooms.lady = [within];
    if (inLady) through('lady', 'quire', porch);
    if (Math.abs(beyond) < 0.6 && Math.abs(q) < 1.6) this.rooms.crossing = this.rooms.chapter = [within];
    if (beyond > 0 && Math.abs(q - side) < 0.6 && Math.abs(e.at[0] - mid) < 1.6) this.rooms.walk = this.rooms.chapter = [within];
    if (inWalk) through('walk', 'chapter', gap);
    if (inside || inWalk) through('chapter', 'crossing', hole);
    // Standing in an opening, or nearly, both sides of it count as here.
    const gate = Math.abs(Math.abs(q) - VERGE) < 0.6;
    if (gate) for (const r of ['crossing', q < 0 ? 'nave' : 'quire'] as const) this.rooms[r] = [within];
    // The openings at each side of the crossing: the main vessel, two aisles, and between them the start of the last arches of the arcade. Slightly generous.
    const high = p.tall + 0.4, low = p.aisle.ridge + 0.4, arch = Math.max(...Object.values(p.arms).map((q) => heightAt(q.arcade, p.bay / 2 - (VERGE - c.half), 0))) + 0.3, holes: [number, number, number][] = [[-p.wall.nave - 0.1, p.wall.nave + 0.1, high], [p.wall.aisle - 0.1, p.aisle.outer + 0.1, low], [-p.aisle.outer - 0.1, -p.wall.aisle + 0.1, low], [p.wall.nave - 0.1, p.wall.aisle + 0.1, arch], [-p.wall.aisle - 0.1, -p.wall.nave + 0.1, arch]];
    const pass = (from: number, to: number) => {
      const y = c.y + (from + to < 2 ? -VERGE : VERGE);
      for (const [x0, x1, z] of holes) {
        const r = this.opening([[x0, y], [x1, y]], z);
        if (r && !this.rooms[order[to]].includes(within)) for (const w of this.rooms[order[from]]) { const m = meet(w, r); if (m) this.rooms[order[to]].push(m); }
      }
    };
    for (let i = at; i > 0; i--) pass(i, i - 1);
    for (let i = at; i < 2; i++) pass(i, i + 1);
    if (!inside && !inWalk) through('crossing', 'chapter', hole);
    if (!inWalk) through('chapter', 'walk', gap);
    if (!inLady) through('quire', 'lady', porch);
    if (beyond > 0) this.rooms.outside = this.rooms.walk;
  }
  /** Whether the wall behind the high altar hides all of a doorway in the middle of the east wall. The floor's reflection of it is hidden just as well. */
  private screened(p: Plan, sides: number[], y: number): boolean {
    const wall = altarAt(p), [x, from, z] = this.e.at; if (p.lady.x || from > wall - 0.1) return false; const t = (wall - from) / (y - from), most = Math.max(z, crownOf(p.lady.door));
    return z + (most - z) * t < ALTAR.wall(p) - 0.12 && sides.every((s) => Math.abs(x + (s - x) * t) < ALTAR.half - 0.05);
  }
  /** Nothing can be shown of these rooms yet. */
  shut(rooms: Room[]) { for (const r of rooms) this.rooms[r] = []; }
  /** The part of the screen an upright opening takes up, from the floor to z. In a mirror, a line of sight may pass through it before it is reflected or after, so both the opening and its image count. */
  private opening([a, b]: [[number, number], [number, number]], z: number): Rect | undefined { const z0 = this.mirror === undefined ? 0 : 2 * this.mirror - z; return bounds(this.e, [[...a, z0], [...b, z0], [...b, z], [...a, z]], RING); }
  /** Whether any of a box may show. Asked some thousand times a frame, so it makes nothing new. */
  sees(rooms: Room[], [lo, hi]: [V3, V3]): boolean {
    let open = false; for (const r of rooms) if (this.rooms[r].length) { open = true; break; }
    if (!open) return false;
    const { at, right: r, up: u, back: b, tanX, tanY } = this.e, m = this.mirror; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, behind = 0;
    const take = (x: number, y: number, z: number) => { const a = x / z, c = y / z; if (a < x0) x0 = a; if (a > x1) x1 = a; if (c < y0) y0 = c; if (c > y1) y1 = c; };
    for (let i = 0; i < 8; i++) {
      const x = (i & 1 ? hi[0] : lo[0]) - at[0], y = (i & 2 ? hi[1] : lo[1]) - at[1], z0 = i & 4 ? hi[2] : lo[2], z = (m === undefined ? z0 : 2 * m - z0) - at[2], k = i * 3;
      CORNERS[k] = (x * r[0] + y * r[1] + z * r[2]) / tanX; CORNERS[k + 1] = (x * u[0] + y * u[1] + z * u[2]) / tanY; const far = (CORNERS[k + 2] = -(x * b[0] + y * b[1] + z * b[2]));
      if (far >= NEAR) take(CORNERS[k], CORNERS[k + 1], far); else behind++;
    }
    if (behind === 8) return false;
    // Parts behind the eye are cut away: see `bounds`.
    if (behind) for (const [i, j] of BOX) { const p = i * 3, q = j * 3, za = CORNERS[p + 2], zb = CORNERS[q + 2]; if (za >= NEAR === zb >= NEAR) continue; const t = (NEAR - za) / (zb - za); take(CORNERS[p] + (CORNERS[q] - CORNERS[p]) * t, CORNERS[p + 1] + (CORNERS[q + 1] - CORNERS[p + 1]) * t, NEAR); }
    for (const n of rooms) for (const w of this.rooms[n]) if (Math.max(w[0], x0) < Math.min(w[2], x1) && Math.max(w[1], y0) < Math.min(w[3], y1)) return true;
    return false;
  }
}
const CORNERS = new Float64Array(24);
/** Shortest distance from a point to a box. */
export const apart = (p: V3, [lo, hi]: [V3, V3]) => { const x = Math.max(0, lo[0] - p[0], p[0] - hi[0]), y = Math.max(0, lo[1] - p[1], p[1] - hi[1]), z = Math.max(0, lo[2] - p[2], p[2] - hi[2]); return Math.sqrt(x * x + y * y + z * z); };
