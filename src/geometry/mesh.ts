/** Builds meshes for architecture from sweeps, turned pieces and walls. Faces are always wound to agree with their normals. */
import type { V3 } from '../capital';
import type { Profile, ProfilePoint, Shape } from './profile';

/** What a surface is made of; the shader draws the joints and grain. */
export const M = { ashlar: 0, marble: 1, dressed: 2, floor: 3, web: 4, blocker: 5, alabaster: 6, white: 7, lettered: 8, gilded: 9, iron: 10, brass: 11, wax: 12, flame: 13, water: 14, painted: 15, steel: 16, glass: 17, incised: 18, timber: 19, /** Stone with what is left of its paint; `layer` picks the colour: red, blue, green, gold, and from 4 the same again, but whole. See `BARE`. */ limned: 20, /** `layer` 1 where the grain runs level, 0 where it runs upright; 6 is pale and warm, for figures. */ oak: 21, /** Boards painted blue, with gold stars: `u` counts them across from 1, `v` is metres up. */ starred: 22, /** Damask, `layer` 0 to 3: red, green, blue, gold. 4 is white linen. */ cloth: 23, /** A station of the cross. `layer` is its number from 0, and 16 for each step of sheen; `wear` says how deep its relief is, and, from a half up, that it has gold on it. */ station: 24, /** Inlaid clay tiles, set out from the middle of the chapter house. */ tile: 25, /** Sheets of lead on a roof: `u` runs along the eaves. */ lead: 26, /** The cloister's garden: grass and paths. */ garth: 27, sky: 28, /** A window from outside, dark, with the sky in it. */ leaded: 29, /** One of a row of cloths, woven for one building. `u` is metres from its middle and `v` metres from its foot; `layer` is its place in the row, 16 for each set of colours and 64 for each design. */ woven: 30, /** A painting on plaster: a piece of a mural (`glass/fresco.ts`). `layer` is its board, and `wear` how much has gone. */ mural: 31, /** A dark slab with somebody in brass let into it (`glass/brass.ts`). `layer` is its board. */ brassed: 32, /** A plate of brass with words cut into it. `layer` is its lettering. */ inscribed: 33, /** A picture on gold leaf (`glass/gilt.ts`), in tempera. `layer` is its board. */ tempera: 34, /** The same in cubes of glass. Its boards are a metre square. */ mosaic: 35, /** A leaf of an open book. `layer` is its lettering, which has one page over the other. */ paper: 36, /** The dial of a clock, see `clock.wgsl`: `u` and `v` in radii from its middle, `layer` the sheet of figures, `wear` half its radius in metres. */ dial: 37, /** A flag of old silk. `layer` is its board, `u` runs from the pole and `v` down; `wear` is how faded. */ silk: 38 } as const;
/** The `layer` of limned stone that has no paint left on it. */
export const BARE = 8;
export type Material = (typeof M)[keyof typeof M];
export interface Vert { p: V3; n: V3; u: number; v: number; open: number; /** Which picture it carries: `u` and `v` then run from 0 to 1 across it. */ layer?: number; /** How worn it is, 0 to 1. */ wear?: number; /** Left out of the stored light: for what stands on one side of the crossing only, since the store is mirrored from south to north. */ alone?: boolean }
/** Position (3 floats), octahedral normal (2 x 16 bits), material (6 bits), picture (10), openness and wear (8 each), and distances along and across (2 floats). */
export const VERTEX_BYTES = 28;

export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => { const l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** Half-width at the soffit, radius of each side, height of the springing. A round arch has r = a, and a pointed one a longer radius. A four-centred arch starts with a short radius, and after `flat` radians goes on nearly straight, with a radius of `far`. */
export interface Arch { a: number; r: number; spring: number; flat?: number; far?: number }
/** The low, wide arch of the 15th century. */
export const fourCentred = (a: number, spring: number, r = a * 0.62, flat = 1.02, far = a * 2.9): Arch => ({ a, r, spring, flat, far });
export const riseOf = (a: number, r: number) => Math.sqrt(r * r - (r - a) * (r - a));
/** Centre of the second curve of a four-centred arch, about the middle of the springing. */
const second = ({ a, r, flat, far }: Arch): [number, number] => [a - r - (far! - r) * Math.cos(flat!), -(far! - r) * Math.sin(flat!)];
/** A point on one side of an arch's outline, `out` metres outside the soffit: t runs from 0 at the springing to 1 at the crown. Gives the distance from the middle, the height over the springing, and which way it faces. */
export function onArch(arch: Arch, t: number, out = 0): { y: number; z: number; ny: number; nz: number; along: number } {
  const { a, r, flat, far } = arch;
  if (flat === undefined) { const g = t * Math.acos(Math.min(1, (r - a) / (r + out))), c = Math.cos(g), k = Math.sin(g); return { y: (r + out) * c - (r - a), z: (r + out) * k, ny: c, nz: k, along: g * r }; }
  const [cy, cz] = second(arch), end = Math.acos(Math.min(1, -cy / (far! + out))), first = 0.5; // half the steps go to the tight curve
  if (t <= first) { const g = (t / first) * flat, c = Math.cos(g), k = Math.sin(g); return { y: (r + out) * c + a - r, z: (r + out) * k, ny: c, nz: k, along: g * r }; }
  const g = flat + ((t - first) / (1 - first)) * (end - flat), c = Math.cos(g), k = Math.sin(g); return { y: cy + (far! + out) * c, z: cz + (far! + out) * k, ny: c, nz: k, along: flat * r + (g - flat) * far! };
}
/** Height of an arch's outline, `out` metres outside the soffit, at a distance from its middle. The springing, beyond its width. */
export function heightAt(arch: Arch, y: number, out = 0): number {
  const { a, r, spring, flat, far } = arch, w = Math.abs(y);
  if (flat !== undefined && w < a - r + (r + out) * Math.cos(flat)) { const [cy, cz] = second(arch), R = far! + out; return spring + cz + Math.sqrt(Math.max(0, R * R - (w - cy) ** 2)); }
  const q = w + r - a, R = r + out;
  return spring + Math.sqrt(Math.max(0, R * R - (flat !== undefined ? Math.max(0, q) : q) ** 2));
}
/** Height of the crown. */
export const crownOf = (arch: Arch, out = 0) => heightAt(arch, 0, out);

/** A moulding with plain stone just behind its seams. Seen from afar, each strip of it is thinned by itself, and hairline cracks open between them: this hides them. */
export function backed(profile: Profile): Profile {
  const runs = profile.filter((run) => run.length > 1);
  if (runs.length < 3) return profile;
  const seams = [runs[0][0], ...runs.map((run) => run[run.length - 1])].filter((q, i, all) => !i || Math.hypot(q.p[0] - all[i - 1].p[0], q.p[1] - all[i - 1].p[1]) > 1e-4), last = seams.length - 1;
  // Square to the strip at each corner, so that there is no doubt which way its triangles face.
  const across = seams.map((_, i): [number, number] => { const n = [Math.max(1, i), Math.min(last, i + 1)].map((k) => { const x = seams[k].p[0] - seams[k - 1].p[0], y = seams[k].p[1] - seams[k - 1].p[1], l = Math.hypot(x, y); return [y / l, -x / l]; }), x = n[0][0] + n[1][0], y = n[0][1] + n[1][1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }), side = Math.sign(across.reduce((t, n) => t - n[1], 0)) || 1;
  return [...profile, seams.map((q, i): ProfilePoint => ({ ...q, p: [q.p[0], q.p[1] + 0.03], n: [side * across[i][0], side * across[i][1]] }))];
}

/** A surface that is a grid of points, row after row from `at`. */
interface Grid { at: number; ni: number; nj: number }
/** For each row and column of a grid, how far the surface would stray if that and all that matter less were left out. */
interface Weights { rows: Float64Array; cols: Float64Array; /** Its longest side: if that is less than the error, the whole surface may go. */ size: number }
/** A list of numbers that grows. */
class List {
  private a = new Uint32Array(1 << 14); length = 0;
  push(v: number) { if (this.length === this.a.length) { const b = new Uint32Array(this.a.length * 2); b.set(this.a); this.a = b; } this.a[this.length++] = v; }
  done(): Uint32Array<ArrayBuffer> { return this.a.slice(0, this.length); }
}
/** Makes triangles between the points of grids. Works on plain numbers, because every piece of the building goes through here once for each level of detail. */
class Knitter {
  readonly p: Float64Array; private n: Float64Array;
  constructor(verts: Vert[]) {
    const p = (this.p = new Float64Array(verts.length * 3)), n = (this.n = new Float64Array(verts.length * 3));
    for (let i = 0, k = 0; i < verts.length; i++, k += 3) { const v = verts[i]; p[k] = v.p[0]; p[k + 1] = v.p[1]; p[k + 2] = v.p[2]; n[k] = v.n[0]; n[k + 1] = v.n[1]; n[k + 2] = v.n[2]; }
  }
  /** The line that strays furthest is kept first, then each side of it is looked at in turn. One pass serves every level: those that stray less than `least` count as 0. */
  weigh({ at, ni, nj }: Grid, least: number): Weights {
    const { p } = this, one = (n: number, lines: number, step: number, across: number) => {
      const w = new Float64Array(n); w[0] = w[n - 1] = Infinity;
      const tries = [...new Set([0, lines >> 2, lines >> 1, (lines * 3) >> 2, lines - 1])];
      const split = (a: number, b: number, limit: number) => {
        if (b - a < 2) return;
        let far = least, mid = -1;
        for (const l of tries) {
          const o = (at + l * across) * 3, A = o + a * step * 3, B = o + b * step * 3, ax = p[A], ay = p[A + 1], az = p[A + 2], dx = p[B] - ax, dy = p[B + 1] - ay, dz = p[B + 2] - az, len = dx * dx + dy * dy + dz * dz;
          for (let i = a + 1; i < b; i++) {
            const Q = o + i * step * 3, qx = p[Q] - ax, qy = p[Q + 1] - ay, qz = p[Q + 2] - az, t = len < 1e-12 ? 0 : Math.min(1, Math.max(0, (qx * dx + qy * dy + qz * dz) / len)), ex = qx - dx * t, ey = qy - dy * t, ez = qz - dz * t, e = Math.sqrt(ex * ex + ey * ey + ez * ez);
            if (e > far) { far = e; mid = i; }
          }
        }
        if (mid > 0) { const k = Math.min(limit, far); w[mid] = k; split(a, mid, k); split(mid, b, k); }
      };
      split(0, n - 1, Infinity);
      return w;
    };
    let size = 0; for (let c = 0; c < 3; c++) { let lo = Infinity, hi = -Infinity; for (let v = at * 3 + c, end = (at + ni * nj) * 3; v < end; v += 3) { if (p[v] < lo) lo = p[v]; if (p[v] > hi) hi = p[v]; } size = Math.max(size, hi - lo); }
    return { rows: one(ni, nj, nj, 1), cols: one(nj, ni, 1, nj), size };
  }
  knit({ at, nj }: Grid, { rows, cols, size }: Weights, error: number, out: List) {
    if (size < error) return;
    const keep = (w: Float64Array) => { const k: number[] = []; for (let i = 0; i < w.length; i++) if (!error || w[i] > error) k.push(i); return k; }, R = keep(rows), C = keep(cols);
    for (let r = 1; r < R.length; r++) for (let c = 1; c < C.length; c++) { const a = at + R[r - 1] * nj, b = at + R[r] * nj, j = C[c - 1], k = C[c]; this.face(a + j, a + k, b + k, out); this.face(a + j, b + k, b + j, out); }
  }
  private face(a: number, b: number, c: number, out: List) {
    const { p, n } = this, A = a * 3, B = b * 3, C = c * 3, ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], vx = p[C] - p[A], vy = p[C + 1] - p[A + 1], vz = p[C + 2] - p[A + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (x * x + y * y + z * z < 1e-20) return;
    out.push(a); if (x * (n[A] + n[B] + n[C]) + y * (n[A + 1] + n[B + 1] + n[C + 1]) + z * (n[A + 2] + n[B + 2] + n[C + 2]) >= 0) { out.push(b); out.push(c); } else { out.push(c); out.push(b); }
  }
}
/** A stretch of an index. */
export interface Piece { first: number; count: number }
export interface Blocks { index: Uint32Array<ArrayBuffer>; /** The whole mesh, at each level. */ levels: Piece[]; blocks: { box: [V3, V3]; levels: Piece[] }[] }
export class Builder {
  verts: Vert[] = []; mats: Material[] = [];
  /** Nearly every surface is a grid of points. Remembering them lets `coarse` leave rows and columns out. */
  private grids: Grid[] = [];
  /** Triangles that belong to no grid, which `coarse` keeps as they are. */ private loose: number[] = [];

  /** Given to whatever is added next. */ wear = 0;
  private whole?: { index: Uint32Array<ArrayBuffer>; of: number };
  /** Every triangle there is. Worked out when asked for, because hardly anything asks: what is drawn comes from `blocks`. */
  get index(): Uint32Array<ArrayBuffer> { const of = this.grids.length + this.loose.length; if (this.whole?.of !== of) this.whole = { index: this.thinned(0), of }; return this.whole.index; }
  add(v: Vert, m: Material) { this.mats.push(m); if (this.wear && v.wear === undefined) v.wear = this.wear; return this.verts.push(v) - 1; }
  tri(a: number, b: number, c: number) {
    const [A, B, C] = [this.verts[a], this.verts[b], this.verts[c]], n = cross(sub(B.p, A.p), sub(C.p, A.p));
    if (dot(n, n) < 1e-20) return;
    if (dot(n, A.n) + dot(n, B.n) + dot(n, C.n) >= 0) this.loose.push(a, b, c); else this.loose.push(a, c, b);
  }
  /** The same, with extra rows wherever two points of a grid are more than `most` metres apart to the side (along y), so that it can be bent. */
  finer(most: number): Builder {
    const b = new Builder(); if (this.loose.length) throw new Error('only grids can be made finer');
    for (const { at, ni, nj } of this.grids) {
      const V = (i: number, j: number) => this.verts[at + i * nj + j], split = (n: number, m: number, v: (i: number, j: number) => Vert) => { const out: number[] = []; for (let i = 0; i + 1 < n; i++) { let gap = 0; for (let j = 0; j < m; j++) gap = Math.max(gap, Math.abs(v(i, j).p[1] - v(i + 1, j).p[1])); const k = Math.ceil(gap / most - 1e-6) || 1; for (let q = 0; q < k; q++) out.push(i + q / k); } return [...out, n - 1]; };
      const is = split(ni, nj, V), js = split(nj, ni, (j, i) => V(i, j)), two = (a: Vert, c: Vert, t: number): Vert => (t ? { ...a, p: mix(a.p, c.p, t), n: unit(mix(a.n, c.n, t)), u: lerp(a.u, c.u, t), v: lerp(a.v, c.v, t), open: lerp(a.open, c.open, t) } : a);
      b.grid(is.length, js.length, this.mats[at], (i, j) => { const I = Math.floor(is[i]), J = Math.floor(js[j]), s = is[i] - I, t = js[j] - J, row = (i: number) => two(V(i, J), t ? V(i, J + 1) : V(i, J), t); return two(row(I), s ? row(I + 1) : row(I), s); });
    }
    return b;
  }
  grid(ni: number, nj: number, m: Material, f: (i: number, j: number) => Vert) {
    this.grids.push({ at: this.verts.length, ni, nj });
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) this.add(f(i, j), m);
  }
  /** The same surface with fewer triangles: an index into the same points, never further than about `error` metres from the full one. */
  coarse(error: number): number[] { return Array.from(this.thinned(error)); }
  private thinned(error: number) {
    const k = new Knitter(this.verts), out = new List(); for (const v of this.loose) out.push(v);
    for (const g of this.grids) k.knit(g, k.weigh(g, error), error, out);
    return out.done();
  }
  /**
   * The triangles sorted into blocks about `size` metres across, so that each can be as plain as its own distance allows. `index` holds the whole
   * mesh once for each of `errors`, block by block. A surface is never divided between blocks, or cracks would open across it.
   */
  blocks(errors: number[], size = 6): Blocks {
    type Block = { key: string; box: [V3, V3]; grids: { g: Grid; weights: Weights }[]; loose: number[] };
    const k = new Knitter(this.verts), sorted = new Map<string, Block>(), least = Math.min(...errors), lo: V3 = [0, 0, 0], hi: V3 = [0, 0, 0];
    const clear = () => { lo.fill(Infinity); hi.fill(-Infinity); }, take = (v: number) => { for (let c = 0; c < 3; c++) { const x = k.p[v * 3 + c]; if (x < lo[c]) lo[c] = x; if (x > hi[c]) hi[c] = x; } };
    const put = (): Block => {
      const key = lo.map((x, c) => Math.floor((x + hi[c]) / 2 / size + (c < 2 ? 0.5 : 0)) + 50).reverse().join(); let block = sorted.get(key);
      if (!block) sorted.set(key, (block = { key, box: [[...lo], [...hi]], grids: [], loose: [] }));
      for (let c = 0; c < 3; c++) { block.box[0][c] = Math.min(block.box[0][c], lo[c]); block.box[1][c] = Math.max(block.box[1][c], hi[c]); }
      return block;
    };
    for (const g of this.grids) { clear(); for (let v = g.at; v < g.at + g.ni * g.nj; v++) take(v); put().grids.push({ g, weights: k.weigh(g, least) }); }
    for (let i = 0; i < this.loose.length; i += 3) { clear(); for (let j = 0; j < 3; j++) take(this.loose[i + j]); put().loose.push(this.loose[i], this.loose[i + 1], this.loose[i + 2]); }
    const out = new List(), list = [...sorted.values()].sort((a, b) => (a.key < b.key ? -1 : 1)), blocks = list.map(({ box }) => ({ box, levels: [] as Piece[] })), levels = errors.map((error) => {
      const start = out.length;
      list.forEach((b, i) => { const first = out.length; for (const v of b.loose) out.push(v); for (const { g, weights } of b.grids) k.knit(g, weights, error, out); blocks[i].levels.push({ first, count: out.length - first }); });
      return { first: start, count: out.length - start };
    });
    return { index: out.done(), levels, blocks };
  }
  /** Sweep a profile: `place` puts a profile point at step i of `steps`. */
  sweep(profile: Profile, steps: number, m: Material, place: (i: number, q: ProfilePoint) => { p: V3; n: V3; u: number }) {
    for (const run of profile) if (run.length > 1) this.grid(steps + 1, run.length, m, (i, j) => { const q = run[j], w = place(i, q); return { p: w.p, n: w.n, u: w.u, v: q.along, open: q.open, layer: undefined, wear: undefined, alone: undefined }; });
  }
  /** Straight run from a to b. The profile's x lies along `u` and its y along `w`. */
  run(profile: Profile, a: V3, b: V3, u: V3, w: V3, m: Material = M.dressed) {
    const len = Math.hypot(...sub(b, a)), steps = Math.max(1, Math.ceil(len / 1.2));
    this.sweep(profile, steps, m, (i, q) => { const t = i / steps, [x, y] = q.p, [f, g] = q.n; return { p: [lerp(a[0], b[0], t) + u[0] * x + w[0] * y, lerp(a[1], b[1], t) + u[1] * x + w[1] * y, lerp(a[2], b[2], t) + u[2] * x + w[2] * y], n: unit([u[0] * f + w[0] * g, u[1] * f + w[1] * g, u[2] * f + w[2] * g]), u: t * len }; });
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
  arch(profile: Profile, arch: Arch, x0: number, side: number, y0: number, m: Material = M.dressed, foot?: number, axis: 'y' | 'x' = 'y') {
    profile = backed(profile);
    const { a, r, spring } = arch, legs = foot === undefined ? 0 : Math.max(1, Math.ceil((spring - foot) / 1.2)), arc = arch.flat === undefined ? Math.max(8, Math.ceil(Math.min(r, 2.2 * a) * 7)) : 2 * Math.max(8, Math.ceil(a * 5)), half = legs + arc, put = (across: number, along: number, z: number): V3 => (axis === 'y' ? [across, along, z] : [along, across, z]);
    for (const s of [-1, 1]) this.sweep(profile, half, m, (i, q) => {
      const x = x0 + side * q.p[0], out = q.p[1];
      if (i < legs) { const z = lerp(foot!, spring, i / legs); return { p: put(x, y0 + s * (a + out), z), n: put(side * q.n[0], s * q.n[1], 0), u: z - spring }; }
      // Each line of the profile runs on until it meets its twin from the other side, which makes the mitre at the top.
      const o = onArch(arch, (i - legs) / arc, out);
      return { p: put(x, y0 + s * o.y, spring + o.z), n: put(side * q.n[0], s * q.n[1] * o.ny, q.n[1] * o.nz), u: o.along };
    });
  }
  /**
   * A moulding carried round an outline: `shape` is the section of a pier about its middle, and the profile's x is how far to stand outside it (negative
   * for inside), its y the height. Only for outlines that a line from the middle crosses once.
   */
  loft(shape: Shape, profile: Profile, at: V3, m: Material = M.dressed, around = 120) {
    const rays = Array.from({ length: around + 1 }, (_, i) => { const a = (i / around) * 2 * Math.PI; return [Math.cos(a), Math.sin(a)] as const; });
    const reach = (c: number, s: number, d: number) => { let lo = 0.02, hi = 3; for (let k = 0; k < 26; k++) { const q = (lo + hi) / 2; if (shape(c * q, s * q) < d) lo = q; else hi = q; } return (lo + hi) / 2; };
    this.sweep(profile, around, m, (i, q) => { const [c, s] = rays[i], r = reach(c, s, q.p[0]), x = c * r, y = s * r, e = 2e-3, gx = shape(x + e, y) - shape(x - e, y), gy = shape(x, y + e) - shape(x, y - e), l = Math.hypot(gx, gy) || 1; return { p: [at[0] + x, at[1] + y, at[2] + q.p[1]], n: unit([(gx / l) * q.n[0], (gy / l) * q.n[0], q.n[1]]), u: i / 10 }; });
  }
  /** A flat rectangle: corner o, sides u and v. */
  rect(o: V3, u: V3, v: V3, n: V3, m: Material, open = 1) {
    const wide = Math.sqrt(dot(u, u)), high = Math.sqrt(dot(v, v));
    this.grid(2, 2, m, (a, b) => ({ p: [o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + u[2] * a + v[2] * b], n, u: a * wide, v: b * high, open, layer: undefined, wear: undefined, alone: undefined }));
  }
  /** A plain block. */
  block(lo: V3, hi: V3, m: Material) {
    for (let k = 0; k < 3; k++) for (const e of [0, 1]) { const o = [...lo] as V3, u: V3 = [0, 0, 0], v: V3 = [0, 0, 0], n: V3 = [0, 0, 0], a = (k + 1) % 3, c = (k + 2) % 3; o[k] = e ? hi[k] : lo[k]; u[a] = hi[a] - lo[a]; v[c] = hi[c] - lo[c]; n[k] = e ? 1 : -1; this.rect(o, u, v, n, m); }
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
      const N = 24, ts = [l, q];
      for (let i = 0; i <= N; i++) for (const s of i < N ? [-1, 1] : [1]) { const t = y + s * onArch(arch, i / N, out).y; if (t > l + 1e-4 && t < q - 1e-4) ts.push(t); }
      ts.sort((a, b) => a - b);
      this.grid(ts.length, 2, m, (i, j) => { const t = ts[i], z = j ? z1 : Math.min(z1, heightAt(arch, t - y, out)); return { p: [x, t, z], n, u: t, v: z, open: 1 }; });
      from = q;
    }
    r(from, y1, z0, z1);
  }
  /** Add another builder's mesh, optionally reflected in x = 0. */
  append(o: Builder, mirror = false) {
    const at = this.verts.length;
    for (const { at: from, ni, nj } of o.grids) this.grids.push({ at: at + from, ni, nj }); for (let i = 0; i < o.loose.length; i += 3) this.loose.push(at + o.loose[i], at + o.loose[i + (mirror ? 2 : 1)], at + o.loose[i + (mirror ? 1 : 2)]);
    o.verts.forEach((v, i) => this.add(mirror ? { p: [-v.p[0], v.p[1], v.p[2]], n: [-v.n[0], v.n[1], v.n[2]], u: v.u, v: v.v, open: v.open, layer: v.layer, wear: v.wear, alone: v.alone } : v, o.mats[i]));
  }
  /** Add another builder's mesh, made `size` times as big, turned about the upright axis by some quarter turns (x towards y), and moved. */
  place(o: Builder, quarters: number, [x, y, z = 0]: [number, number, number?] = [0, 0], size = 1) {
    const whole = Number.isInteger(quarters), turn = (quarters * Math.PI) / 2, c = whole ? [1, 0, -1, 0][quarters & 3] : Math.cos(turn), s = whole ? [0, 1, 0, -1][quarters & 3] : Math.sin(turn), at = this.verts.length;
    for (const { at: from, ni, nj } of o.grids) this.grids.push({ at: at + from, ni, nj }); for (const i of o.loose) this.loose.push(at + i);
    o.verts.forEach((v, i) => this.add({ p: [(c * v.p[0] - s * v.p[1]) * size + x, (s * v.p[0] + c * v.p[1]) * size + y, v.p[2] * size + z], n: [c * v.n[0] - s * v.n[1], s * v.n[0] + c * v.n[1], v.n[2]], u: v.u, v: v.v, open: v.open, layer: v.layer, wear: v.wear, alone: v.alone }, o.mats[i]));
  }
  /** The points as the chip wants them. */
  pack(): { vertices: ArrayBuffer; index: Uint32Array<ArrayBuffer> } {
    const out = new ArrayBuffer(this.verts.length * VERTEX_BYTES), f = new Float32Array(out), u = new Uint32Array(out);
    this.verts.forEach((v, i) => {
      const k = i * 7, s = Math.abs(v.n[0]) + Math.abs(v.n[1]) + Math.abs(v.n[2]) || 1;
      let a = v.n[0] / s, b = v.n[1] / s;
      if (v.n[2] < 0) [a, b] = [(1 - Math.abs(b)) * (a >= 0 ? 1 : -1), (1 - Math.abs(a)) * (b >= 0 ? 1 : -1)];
      const q = (t: number) => Math.round((t * 0.5 + 0.5) * 65535);
      f[k] = v.p[0]; f[k + 1] = v.p[1]; f[k + 2] = v.p[2];
      u[k + 3] = (q(a) | (q(b) << 16)) >>> 0;
      u[k + 4] = this.mats[i] | ((v.layer ?? 0) << 6) | (Math.round(Math.min(1, Math.max(0, v.open)) * 255) << 16) | (Math.round((v.wear ?? 0) * 255) << 24);
      f[k + 5] = v.u; f[k + 6] = v.v;
    });
    const all = () => this.index; return { vertices: out, get index() { return all(); } };
  }
}
/** Keeps nothing. Whatever is built with it still makes all its choices, and says where it stands and how large it is, at next to no cost: the way to plan a thing without carving it. */
export class Blank extends Builder {
  add() { return 0; } tri() {} grid() {} append() {} place() {}
}
