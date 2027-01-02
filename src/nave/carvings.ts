/** Capitals and bosses: made when they come near or are zoomed in on, at the detail their size on screen calls for. */
import { carve, growBoss, growCapital, growMisericord, type Capital } from '../capital';
import { free, type Baker, type Made } from '../bake';
import type { Site } from './build';

/** Grid across a carving, and the grid of the shade volume that goes with it. */
const LEVELS: [number, number][] = [[40, 24], [64, 32], [128, 64], [256, 96], [384, 160]];
/** A piece in its place in the building. `where` names the bay, for the random stream; `part` is its place in the layout. */
export interface Placed { site: Site; where: string; part: number; at: [number, number, number]; yaw: number }
export interface Carving extends Placed { capital: Capital; level: number; made?: Made; uniform: GPUBuffer; bind?: GPUBindGroup }

export class Carvings {
  private made = new Map<string, Carving>();
  private todo: { c: Carving; want: number; seen: boolean; rank: number }[] = [];
  /** Pieces still waiting for the detail they need. */
  get waiting() { return this.todo.length; }
  get waitingInView() { return this.todo.some((t) => t.seen && t.want > t.c.level); }
  constructor(private device: GPUDevice, private baker: Baker, private layout: GPUBindGroupLayout, private salt: string, /** Make nothing before it shows, and keep nothing that is far from showing: for phones. */ private lean = false) {}
  private sites: Placed[] = [];
  /** The pieces they belong to come and go. */
  add(sites: Placed[]) { this.sites.push(...sites); }
  drop(gone: (part: number) => boolean) { this.sites = this.sites.filter((s) => !gone(s.part)); for (const [key, c] of this.made) if (gone(c.part)) { this.end(c); this.made.delete(key); } }

  get all() { return [...this.made.values()].filter((c) => c.bind); }

  /** Work out what is wanted from here. `size` gives metres per pixel at a piece, whether it is in view, and whether it is in a room that shows. */
  update(size: (c: Placed) => { mm: number; seen: boolean; near: boolean }): void {
    this.todo = [];
    for (const s of this.sites) {
      const key = `${s.where}/${s.site.address}`;
      let c = this.made.get(key);
      const { mm, seen, near } = size(c ?? s);
      if (this.lean && !seen && (!near || !c)) { if (c && !near) { this.end(c); this.made.delete(key); } continue; }
      if (!c) this.made.set(key, (c = this.start(s)));
      const voxel = (n: number) => (0.68 * s.site.scale) / n;
      let want = LEVELS.findIndex(([n]) => voxel(n) < 1.4 * mm);
      if (want < 0 || LEVELS[want][0] > this.baker.top) want = LEVELS.findLastIndex(([n]) => n <= this.baker.top);
      if (!seen) want = 0;
      // A little slack, so that it does not flicker between two levels.
      if (want === c.level || (want < c.level && c.level - want < 2)) continue;
      this.todo.push({ c, want, seen, rank: (seen ? 1000 : near ? 1 : 0.01) * (want > c.level ? 1 : 0.01) * (c.level < 0 ? 3 : 1) / (0.002 + mm) });
    }
    this.todo.sort((x, y) => x.rank - y.rank);
  }
  /** Call this at every frame. */
  rest() { this.baker.rest(); }
  /** Cut the most wanted pieces, up to about this many grid points. Always at least one, and few of those out of view. */
  cut(enc: GPUCommandEncoder, points = 2.5e6): (() => void)[] {
    const tidy: (() => void)[] = [];
    for (let left = points; left > 0 && this.todo.length;) { const { c, want, seen } = this.todo.pop()!; if (seen) this.version++; else left -= points * 0.6; left -= LEVELS[want][0] ** 3 * 0.6 + LEVELS[want][1] ** 3 + 3e4; tidy.push(this.make(enc, c, want)); }
    return tidy;
  }
  private start(s: Placed): Carving {
    const { site } = s, capital = site.shows ? carve(site.shows, this.salt, s.where, site.address) : site.kind === 'relief' ? growMisericord(this.salt, s.where, site.address) : (site.kind === 'capital' ? growCapital : growBoss)(this.salt, 'nave', s.where, site.address);
    if (site.kind === 'capital') { capital.core = site.core; capital.slab.r = site.slab || 0.3; capital.slab.sides = 0; }
    const uniform = this.device.createBuffer({ size: 96, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    return { ...s, capital, level: -1, uniform };
  }
  private make(enc: GPUCommandEncoder, c: Carving, level: number) {
    const old = c.made, made = (c.made = this.baker.make(enc, c.capital, ...LEVELS[level])), { shade } = made;
    c.level = level;
    const cos = Math.cos(c.yaw), sin = Math.sin(c.yaw), f = c.site.kind === 'boss' ? -1 : 1, turn = c.site.kind === 'relief' ? [-sin, 0, cos, cos, 0, sin, 0, 1, 0] : [cos, -sin * f, 0, sin, cos * f, 0, 0, 0, f]; // a boss is turned over
    this.device.queue.writeBuffer(c.uniform, 0, Float32Array.from([...turn.slice(0, 3), c.at[0], ...turn.slice(3, 6), c.at[1], ...turn.slice(6), c.at[2], ...shade.lo, (c.at[0] * 7.3 + c.at[1] * 3.1) % 50 + 60, ...shade.size, c.site.scale, c.site.gilt ? 3 : c.site.oak ? 1 : c.site.kind === 'relief' && c.site.marble ? 2 : 0, 0, 0, 0]));
    c.bind = this.device.createBindGroup({ layout: this.layout, entries: [{ binding: 0, resource: { buffer: c.uniform } }, { binding: 1, resource: shade.texture.createView() }] });
    return () => { made.tidy(); if (old) free(old); };
  }
  version = 0;
  private end(c: Carving) { if (c.made) free(c.made); c.uniform.destroy(); }
  destroy() { for (const c of this.made.values()) this.end(c); this.made.clear(); }
}
