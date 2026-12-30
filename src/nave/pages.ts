/**
 * Inscriptions and painted boards take far more memory than the stone they are on, so only so many are held at a time: those nearest to the visitor. The rest are
 * blank until they are walked up to, or looked at through the zoom. So a building may have hundreds. Each has its number for good, which is what the
 * vertices carry; `slots` says where in the texture that one is just now, and the shader looks it up (`pageOf` in `nave.wgsl`).
 */
import type { V3 } from '../capital';
import type { Eye } from './sight';

/** Numbers there are for each sort. Together they make the table in `Frame`. */
export const PAGES = 512;
/** In the table: not here. */ const NONE = 255;

export class Pages {
  readonly slots = new Uint8Array(PAGES).fill(NONE);
  private held: number[] = [];
  /** `where` has the place of each, or nothing for those that are always needed. `write` draws one into a slot. */
  constructor(/** How many fit. */ readonly room: number, private where: (V3 | undefined)[], private write: (page: number, slot: number) => void) { if (where.length > PAGES || room > NONE) throw new Error(`${where.length} pictures, ${room} at a time: too many`); }
  /** How far off each seems. Zooming in brings what is in view closer. */
  private ranks({ at, back, tanY }: Eye): number[] {
    return this.where.map((p) => { if (!p) return -1; const x = p[0] - at[0], y = p[1] - at[1], z = p[2] - at[2], d = Math.sqrt(x * x + y * y + z * z); return -(x * back[0] + y * back[1] + z * back[2]) > d * Math.min(0.97, 1 - tanY * tanY) ? d * Math.min(1, 2 * tanY) : d; });
  }
  /** Writes the one most wanted of those that are not here. Says whether there was one. */
  next(eye: Eye): boolean {
    const { where, room, held, slots } = this; if (held.length === where.length) return false;
    const rank = this.ranks(eye), wanted = [...rank.keys()].sort((a, b) => rank[a] - rank[b]).slice(0, room), page = wanted.find((i) => slots[i] === NONE); if (page === undefined) return false;
    let slot = held.length;
    if (slot === room) { slot = 0; held.forEach((p, i) => { if (rank[p] > rank[held[slot]]) slot = i; }); slots[held[slot]] = NONE; }
    held[slot] = page; slots[page] = slot; this.write(page, slot); return true;
  }
}
