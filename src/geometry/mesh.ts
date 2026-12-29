/** Builds meshes for architecture from sweeps, turned pieces and walls. Faces are always wound to agree with their normals. */
import type { V3 } from '../capital';
import type { Profile, ProfilePoint } from './profile';

/** What a surface is made of; the shader draws the joints and grain. */
export const M = { ashlar: 0, marble: 1, dressed: 2, floor: 3, web: 4, blocker: 5, alabaster: 6, white: 7, lettered: 8, gilded: 9, iron: 10, brass: 11, wax: 12, flame: 13, water: 14, painted: 15, steel: 16, glass: 17 } as const;
export type Material = (typeof M)[keyof typeof M];
export interface Vert { p: V3; n: V3; u: number; v: number; open: number; /** Which picture it carries: `u` and `v` then run from 0 to 1 across it. */ layer?: number }
/** Position (3 floats), octahedral normal (2 x 16 bits), material and openness (bytes), and distances along and across (2 floats). */
export const VERTEX_BYTES = 28;

export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export interface Arch { /** Half-width at the soffit, radius of each side, height of the springing. */ a: number; r: number; spring: number }
export const riseOf = (a: number, r: number) => Math.sqrt(r * r - (r - a) * (r - a));
/** Height of an arch's outline, `out` metres outside the soffit, at a distance from its middle. Undefined beyond its width. */
export function heightAt({ a, r, spring }: Arch, y: number, out = 0): number {
  const q = Math.abs(y) + r - a, R = r + out;
  return spring + Math.sqrt(Math.max(0, R * R - q * q));
}

/** A stretch of an index. */
export interface Piece { first: number; count: number }
export interface Blocks { index: Uint32Array<ArrayBuffer>; /** The whole mesh, at each level. */ levels: Piece[]; blocks: { box: [V3, V3]; levels: Piece[] }[] }
export class Builder {
  verts: Vert[] = []; mats: Material[] = []; index: number[] = [];
  /** Nearly every surface is a grid of points. Remembering them lets `coarse` leave rows and columns out. */
  private grids: { at: number; ni: number; nj: number }[] = [];
  /** Triangles that belong to no grid, which `coarse` keeps as they are. */ private loose: number[] = [];

  add(v: Vert, m: Material) { this.mats.push(m); return this.verts.push(v) - 1; }
  tri(a: number, b: number, c: number) { const at = this.index.length; this.face(a, b, c, this.index); this.loose.push(...this.index.slice(at)); }
  private face(a: number, b: number, c: number, index: number[]) {
    const [A, B, C] = [this.verts[a], this.verts[b], this.verts[c]], n = cross(sub(B.p, A.p), sub(C.p, A.p));
    if (Math.hypot(...n) < 1e-10) return;
    if (n[0] * (A.n[0] + B.n[0] + C.n[0]) + n[1] * (A.n[1] + B.n[1] + C.n[1]) + n[2] * (A.n[2] + B.n[2] + C.n[2]) >= 0) index.push(a, b, c); else index.push(a, c, b);
  }
  grid(ni: number, nj: number, m: Material, f: (i: number, j: number) => Vert) {
    const at = this.verts.length, all = (n: number) => Array.from({ length: n }, (_, i) => i), g = { at, ni, nj };
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) this.add(f(i, j), m);
    this.grids.push(g);
    this.knit(g, all(ni), all(nj), this.index);
  }
  private knit({ at, nj }: { at: number; nj: number }, rows: number[], cols: number[], index: number[]) {
    for (let r = 1; r < rows.length; r++) for (let c = 1; c < cols.length; c++) {
      const a = at + rows[r - 1] * nj, b = at + rows[r] * nj, j = cols[c - 1], k = cols[c];
      this.face(a + j, a + k, b + k, index); this.face(a + j, b + k, b + j, index);
    }
  }
  /** The same surface with fewer triangles: an index into the same points, never further than about `error` metres from the full one. */
  coarse(error: number): number[] {
    const index = [...this.loose];
    for (const g of this.grids) this.thinned(g, error, index);
    return index;
  }
  private thinned(g: { at: number; ni: number; nj: number }, error: number, index: number[]) {
    const { at, ni, nj } = g, thin = (n: number, lines: number, point: (i: number, line: number) => V3) => {
      if (!error) return Array.from({ length: n }, (_, i) => i);
      const keep = new Set([0, n - 1]), tries = [...new Set([0, lines >> 2, lines >> 1, (lines * 3) >> 2, lines - 1])];
      const split = (a: number, b: number) => {
        let far = error, mid = -1;
        for (const l of tries) { const A = point(a, l), d = sub(point(b, l), A), len = dot(d, d); for (let i = a + 1; i < b; i++) { const q = sub(point(i, l), A), t = len < 1e-12 ? 0 : Math.min(1, Math.max(0, dot(q, d) / len)), e = Math.hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t); if (e > far) { far = e; mid = i; } } }
        if (mid > 0) { keep.add(mid); split(a, mid); split(mid, b); }
      };
      split(0, n - 1);
      return [...keep].sort((a, b) => a - b);
    };
    this.knit(g, thin(ni, nj, (i, j) => this.verts[at + i * nj + j].p), thin(nj, ni, (j, i) => this.verts[at + i * nj + j].p), index);
  }
  /**
   * The triangles sorted into blocks about `size` metres across, so that each can be as plain as its own distance allows. `index` holds the whole
   * mesh once for each of `errors`, block by block. A surface is never divided between blocks, or cracks would open across it.
   */
  blocks(errors: number[], size = 6): Blocks {
    const sorted = new Map<string, { box: [V3, V3]; grids: { at: number; ni: number; nj: number }[]; loose: number[] }>(), put = (points: V3[]) => {
      const lo = [0, 1, 2].map((k) => points.reduce((m, p) => Math.min(m, p[k]), Infinity)) as V3, hi = [0, 1, 2].map((k) => points.reduce((m, p) => Math.max(m, p[k]), -Infinity)) as V3;
      const key = lo.map((x, k) => Math.floor((x + hi[k]) / 2 / size + (k < 2 ? 0.5 : 0)) + 50).reverse().join(); let block = sorted.get(key);
      if (!block) sorted.set(key, (block = { box: [lo, hi], grids: [], loose: [] }));
      block.box = [block.box[0].map((x, k) => Math.min(x, lo[k])) as V3, block.box[1].map((x, k) => Math.max(x, hi[k])) as V3];
      return block;
    };
    for (const g of this.grids) put(this.verts.slice(g.at, g.at + g.ni * g.nj).map((v) => v.p)).grids.push(g);
    for (let i = 0; i < this.loose.length; i += 3) { const t = this.loose.slice(i, i + 3); put(t.map((v) => this.verts[v].p)).loose.push(...t); }
    const index: number[] = [], list = [...sorted].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([, b]) => b), blocks = list.map(({ box }) => ({ box, levels: [] as Piece[] })), levels = errors.map((error) => {
      const start = index.length;
      list.forEach((b, i) => { const first = index.length; for (const v of b.loose) index.push(v); for (const g of b.grids) this.thinned(g, error, index); blocks[i].levels.push({ first, count: index.length - first }); });
      return { first: start, count: index.length - start };
    });
    return { index: Uint32Array.from(index), levels, blocks };
  }
  /** Sweep a profile: `place` puts a profile point at step i of `steps`. */
  sweep(profile: Profile, steps: number, m: Material, place: (i: number, q: ProfilePoint) => { p: V3; n: V3; u: number }) {
    for (const run of profile) if (run.length > 1) this.grid(steps + 1, run.length, m, (i, j) => { const q = run[j], w = place(i, q); return { ...w, v: q.along, open: q.open }; });
  }
  /** Straight run from a to b. The profile's x lies along `u` and its y along `w`. */
  run(profile: Profile, a: V3, b: V3, u: V3, w: V3, m: Material = M.dressed) {
    const len = Math.hypot(...sub(b, a)), steps = Math.max(1, Math.ceil(len / 1.2));
    this.sweep(profile, steps, m, (i, q) => { const o = mix(a, b, i / steps); return { p: [0, 1, 2].map((k) => o[k] + u[k] * q.p[0] + w[k] * q.p[1]) as V3, n: unit([0, 1, 2].map((k) => u[k] * q.n[0] + w[k] * q.n[1]) as V3), u: (i / steps) * len }; });
  }
  /** Turned on a lathe about a vertical line: profile x is radius, y is height. `sides` gives a polygon. */
  turn(profile: Profile, at: V3, m: Material, around = 48, sides = 0) {
    if (sides) {
      for (let s = 0; s < sides; s++) {
        const mid = ((s + 0.5) / sides) * 2 * Math.PI, half = Math.PI / sides;
        this.sweep(profile, 1, m, (i, q) => {
          const a = mid + (i ? half : -half), r = q.p[0] / Math.cos(half);
          return { p: [at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r, at[2] + q.p[1]], n: [Math.cos(mid) * q.n[0], Math.sin(mid) * q.n[0], q.n[1]], u: 0 };
        });
      }
      return;
    }
    this.sweep(profile, around, m, (i, q) => { const a = (i / around) * 2 * Math.PI; return { p: [at[0] + Math.cos(a) * q.p[0], at[1] + Math.sin(a) * q.p[0], at[2] + q.p[1]], n: [Math.cos(a) * q.n[0], Math.sin(a) * q.n[0], q.n[1]], u: m === M.ashlar ? a * q.p[0] : 0 }; });
  }
  shaft(at: V3, r: number, z1: number, m: Material, around = 24) {
    const pt = (z: number): ProfilePoint => ({ p: [r, z], n: [1, 0], open: 1, along: z });
    const n = Math.max(1, Math.ceil((z1 - at[2]) / 2));
    this.turn([Array.from({ length: n + 1 }, (_, i) => pt(((z1 - at[2]) * i) / n))], at, m, around);
  }
  /**
   * Sweep a profile round a pointed arch that stands in the plane x = x0. Profile x is depth into the wall (times `side`), profile y is
   * distance outside the soffit. With `foot`, the sides carry on straight down to that height.
   */
  arch(profile: Profile, { a, r, spring }: Arch, x0: number, side: number, y0: number, m: Material = M.dressed, foot?: number, axis: 'y' | 'x' = 'y') {
    const legs = foot === undefined ? 0 : Math.max(1, Math.ceil((spring - foot) / 1.2)), arc = Math.max(8, Math.ceil(r * 7)), half = legs + arc, put = (across: number, along: number, z: number): V3 => (axis === 'y' ? [across, along, z] : [along, across, z]);
    for (const s of [-1, 1]) this.sweep(profile, half, m, (i, q) => {
      const x = x0 + side * q.p[0], out = q.p[1];
      if (i < legs) { const z = lerp(foot!, spring, i / legs); return { p: put(x, y0 + s * (a + out), z), n: put(side * q.n[0], s * q.n[1], 0), u: z - spring }; }
      // Each line of the profile runs on until it meets its twin from the other side, which makes the mitre at the top.
      const end = Math.acos(Math.min(1, (r - a) / (r + out))), g = ((i - legs) / arc) * end, c = Math.cos(g), k = Math.sin(g);
      return { p: put(x, y0 + s * ((r + out) * c - (r - a)), spring + (r + out) * k), n: put(side * q.n[0], s * q.n[1] * c, q.n[1] * k), u: g * r };
    });
  }
  /** A flat rectangle: corner o, sides u and v. */
  rect(o: V3, u: V3, v: V3, n: V3, m: Material, open = 1) {
    const at = (a: number, b: number): Vert => ({ p: [0, 1, 2].map((k) => o[k] + u[k] * a + v[k] * b) as V3, n, u: a * Math.hypot(...u), v: b * Math.hypot(...v), open });
    this.grid(2, 2, m, (i, j) => at(i, j));
  }
  /** A wall in the plane x = x from y0 to y1 and z0 to z1, facing nx, with arched openings side by side. */
  wall(x: number, nx: number, y0: number, y1: number, z0: number, z1: number, holes: { y: number; arch: Arch; out: number; sill: number }[], m: Material = M.ashlar) {
    const n: V3 = [nx, 0, 0], r = (a: number, b: number, c: number, d: number) => { if (b - a > 1e-5 && d - c > 1e-5) this.rect([x, a, c], [0, b - a, 0], [0, 0, d - c], n, m); };
    let from = y0;
    // The wall runs a little way over the moulding, so that no crack is left between them.
    for (const { y, arch, out: outside, sill } of holes) {
      const out = outside - 0.012, w = arch.a + out, l = Math.max(y0, y - w), q = Math.min(y1, y + w);
      r(from, l, z0, z1); r(l, q, z0, sill);
      // Points spaced evenly round the curve: spaced evenly along the wall, they would cut the corner where it springs.
      const R = arch.r + out, end = Math.acos(Math.min(1, (arch.r - arch.a) / R)), N = 24, ts = [l, q];
      for (let i = 0; i <= N; i++) for (const s of i < N ? [-1, 1] : [1]) { const t = y + s * (R * Math.cos((i / N) * end) - (arch.r - arch.a)); if (t > l + 1e-4 && t < q - 1e-4) ts.push(t); }
      ts.sort((a, b) => a - b);
      this.grid(ts.length, 2, m, (i, j) => { const t = ts[i], z = j ? z1 : Math.min(z1, heightAt(arch, t - y, out)); return { p: [x, t, z], n, u: t, v: z, open: 1 }; });
      from = q;
    }
    r(from, y1, z0, z1);
  }
  /** Add another builder's mesh, optionally reflected in x = 0. */
  append(o: Builder, mirror = false) {
    const at = this.verts.length;
    this.grids.push(...o.grids.map((g) => ({ ...g, at: g.at + at }))); for (let i = 0; i < o.loose.length; i += 3) this.loose.push(at + o.loose[i], at + o.loose[i + (mirror ? 2 : 1)], at + o.loose[i + (mirror ? 1 : 2)]);
    o.verts.forEach((v, i) => this.add(mirror ? { ...v, p: [-v.p[0], v.p[1], v.p[2]], n: [-v.n[0], v.n[1], v.n[2]] } : v, o.mats[i]));
    for (let i = 0; i < o.index.length; i += 3) this.index.push(at + o.index[i], at + o.index[i + (mirror ? 2 : 1)], at + o.index[i + (mirror ? 1 : 2)]);
  }
  /** Add another builder's mesh, moved, and turned about the upright axis by some quarter turns (x towards y). */
  place(o: Builder, quarters: number, [x, y]: [number, number] = [0, 0]) {
    const c = [1, 0, -1, 0][quarters & 3], s = [0, 1, 0, -1][quarters & 3], at = this.verts.length;
    this.grids.push(...o.grids.map((g) => ({ ...g, at: g.at + at }))); for (const i of o.loose) this.loose.push(at + i);
    o.verts.forEach((v, i) => this.add({ ...v, p: [c * v.p[0] - s * v.p[1] + x, s * v.p[0] + c * v.p[1] + y, v.p[2]], n: [c * v.n[0] - s * v.n[1], s * v.n[0] + c * v.n[1], v.n[2]] }, o.mats[i]));
    for (const i of o.index) this.index.push(at + i);
  }
  pack(): { vertices: ArrayBuffer; index: Uint32Array<ArrayBuffer> } {
    const out = new ArrayBuffer(this.verts.length * VERTEX_BYTES), f = new Float32Array(out), u = new Uint32Array(out);
    this.verts.forEach((v, i) => {
      const k = i * 7, s = Math.abs(v.n[0]) + Math.abs(v.n[1]) + Math.abs(v.n[2]) || 1;
      let a = v.n[0] / s, b = v.n[1] / s;
      if (v.n[2] < 0) [a, b] = [(1 - Math.abs(b)) * (a >= 0 ? 1 : -1), (1 - Math.abs(a)) * (b >= 0 ? 1 : -1)];
      const q = (t: number) => Math.round((t * 0.5 + 0.5) * 65535);
      f[k] = v.p[0]; f[k + 1] = v.p[1]; f[k + 2] = v.p[2];
      u[k + 3] = (q(a) | (q(b) << 16)) >>> 0;
      u[k + 4] = this.mats[i] | (Math.round(Math.min(1, Math.max(0, v.open)) * 255) << 8) | ((v.layer ?? 0) << 16);
      f[k + 5] = v.u; f[k + 6] = v.v;
    });
    return { vertices: out, index: Uint32Array.from(this.index) };
  }
}
