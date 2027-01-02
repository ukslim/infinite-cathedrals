/** Things that hang on walls are built as someone facing the wall would see them. */
import type { V3 } from '../capital';
import type { Profile } from '../geometry/profile';
import { M, unit, type Builder, type Material } from '../geometry/mesh';
import { heater } from './memorials';

/** Builds against an aisle or nave wall, as seen by someone facing it: `s` runs to their right, `d` out towards them. */
export class Wall {
  /** For wood: which way the grain of flat pieces runs, 0 upright and 1 level. */ layer?: number;
  constructor(readonly b: Builder, private side: 1 | -1, private x: number, private y: number, private s0: number, private z0: number) {}
  p(d: number, s: number, z: number): V3 { return [this.side * (this.x - d), this.y - this.side * (this.s0 + s), this.z0 + z]; }
  n(d: number, s: number, z: number): V3 { return unit([-this.side * d, -this.side * s, z]); }
  /** A flat solid with straight edges: the outline goes round once, in any direction. */
  prism(outline: [number, number][], d0: number, d1: number, m: Material) {
    const mid = outline.reduce((a, q) => [a[0] + q[0] / outline.length, a[1] + q[1] / outline.length], [0, 0]), front = this.n(1, 0, 0);
    const c = this.b.add({ p: this.p(d1, mid[0], mid[1]), n: front, u: 0, v: 0, open: 1, layer: this.layer }, m), ring = outline.map(([s, z]) => this.b.add({ p: this.p(d1, s, z), n: front, u: 0, v: 0, open: 1, layer: this.layer }, m));
    outline.forEach((q, i) => {
      const r = outline[(i + 1) % outline.length], out: [number, number] = [r[1] - q[1], q[0] - r[0]], sign = out[0] * (q[0] - mid[0]) + out[1] * (q[1] - mid[1]) < 0 ? -1 : 1;
      this.b.tri(c, ring[i], ring[(i + 1) % outline.length]);
      this.b.grid(2, 2, m, (j, k) => { const e = j ? r : q; return { p: this.p(k ? d1 : d0, e[0], e[1]), n: this.n(0, out[0] * sign, out[1] * sign), u: 0, v: 0, open: k ? 1 : 0.6, layer: this.layer }; });
    });
  }
  block(s0: number, s1: number, z0: number, z1: number, d0: number, d1: number, m: Material) { this.prism([[s0, z0], [s1, z0], [s1, z1], [s0, z1]], d0, d1, m); }
  /** Moulding round a rectangle. Profile x is distance outwards along the wall, y is height off it. */
  frame(profile: Profile, hs: number, hz: number, z: number, m: Material, layer = this.layer) {
    for (const [a, c, half, off] of [[1, 0, hz, hs], [-1, 0, hz, hs], [0, 1, hs, hz], [0, -1, hs, hz]] as const) this.b.sweep(profile, 1, m, (i, q) => { const e = (i ? 1 : -1) * (half + q.p[0]), o = off + q.p[0]; return { p: this.p(q.p[1], a * o + c * e, z + c * o + a * e), n: this.n(q.n[1], a * q.n[0], c * q.n[0]), u: 0, layer: m === M.oak ? Math.abs(c) : layer }; });
  }
  ring(profile: Profile, rs: number, rz: number, z: number, m: Material) {
    this.b.sweep(profile, 72, m, (i, q) => { const a = (i / 72) * 2 * Math.PI, l = Math.hypot(Math.cos(a) / rs, Math.sin(a) / rz), ns = Math.cos(a) / rs / l, nz = Math.sin(a) / rz / l; return { p: this.p(q.p[1], rs * Math.cos(a) + ns * q.p[0], z + rz * Math.sin(a) + nz * q.p[0]), n: this.n(q.n[1], ns * q.n[0], nz * q.n[0]), u: 0 }; });
  }
  page(hs: number, hz: number, z: number, d: number, m: Material, layer: number, oval = false, /** How much of the picture it has, from the top. */ part = 1) {
    const n = this.n(1, 0, 0);
    if (oval) this.b.grid(2, 73, m, (i, j) => { const a = (j / 72) * 2 * Math.PI, s = i * Math.cos(a), t = i * Math.sin(a); return { p: this.p(d, s * hs, z + t * hz), n, u: 0.5 + s / 2, v: 0.5 - t / 2, open: 1, layer }; });
    else this.b.grid(2, 2, m, (i, j) => ({ p: this.p(d, (i * 2 - 1) * hs, z + (1 - j * 2) * hz), n, u: i, v: j * part, open: 1, layer }));
  }
  /** A shelf with its moulding carried round both ends. Profile x is how far it stands out, y is height. */
  shelf(profile: Profile, hs: number, z: number, deep: number, m: Material) {
    this.b.sweep(profile, 1, m, (i, q) => ({ p: this.p(deep + q.p[0], (i ? 1 : -1) * (hs + q.p[0]), z + q.p[1]), n: this.n(q.n[0], 0, q.n[1]), u: 0 }));
    for (const e of [-1, 1]) this.b.sweep(profile, 1, m, (i, q) => ({ p: this.p(i ? deep + q.p[0] : 0, e * (hs + q.p[0]), z + q.p[1]), n: this.n(0, e * q.n[0], q.n[1]), u: 0 }));
  }
  /** A shield hung on the wall, slightly bowed, painted with a coat of arms. */
  shield(half: number, z: number, d: number, coat: number) {
    this.b.grid(23, 9, M.painted, (k, j) => {
      const v = k / 22, w = half * heater(v), s = (j / 4 - 1) * w, edge = j === 0 || j === 8 || k === 0 || k === 22;
      return { p: this.p(edge ? d : d + half * 0.28 * (1 - (s / half) ** 2 * 0.8), s, z + half * 1.265 - v * half * 2.53), n: this.n(1, (s / half) * 0.3, 0.08 - v * 0.15), u: 0.5 + (s / half) * 0.5, v, open: 0.95, layer: coat };
    });
  }
  /** Turned, standing against the wall. */
  turned(profile: Profile, s: number, z: number, d: number, m: Material) { this.b.turn(profile, this.p(d, s, z), m, 32); }
}
