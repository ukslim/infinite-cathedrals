/**
 * Paintings on walls, as they were done in England in the 13th and 14th centuries: red and yellow earth, lime white and a little black on damp plaster, with an outline in dark red. They use the
 * same drawings as the glass (`cartoon.ts`). It is all done by hand here, without a canvas, as phones may hand out empty ones.
 */
import type { Saint } from '../nave/saintly';
import { distance, noiseOf } from '../stations/raster';
import { stream } from '../rng';
import { GLASS, saintly, SCENE, story, TALL, type Cartoon } from './cartoon';

/** Somebody, or one of the fourteen scenes of the Passion. `x` is the middle and `z` the foot, in metres from the lower left corner. `high` is the height of a person, or the side of a scene. */
export interface Subject { what: Saint | number; x: number; z: number; high: number }
export interface Mural {
  kind: 'mural'; /** In metres. */ wide: number; high: number; /** How many pictures of `PANEL` points it is cut into, across and up. */ across: number; up: number; subjects: Subject[];
  /** What fills the gaps: blocks of stone in red lines with a flower in each, flowers strewn about, or nothing. */ ground: 'blocks' | 'flowers' | 'plain'; /** St Christopher wades. */ river: boolean; seed: number;
}
/** One of its pieces, counted from the lower left. */
export interface Fresco extends Omit<Mural, 'kind'> { kind: 'fresco'; part: [number, number] }

type RGB = [number, number, number];
/** As a screen has them. */
export const LIME: RGB = [216, 203, 176];
const RED: RGB = [150, 66, 44], OCHRE: RGB = [198, 152, 82], WHITE: RGB = [226, 217, 196], ASH: RGB = [134, 136, 134], LEAF: RGB = [126, 132, 92], PLUM: RGB = [132, 78, 70], BROWN: RGB = [122, 80, 54], FLESH: RGB = [214, 180, 146];
const COLOUR: Partial<Record<number, RGB>> = { [GLASS.skin]: FLESH, [GLASS.hair]: BROWN, [GLASS.robe]: RED, [GLASS.mantle]: OCHRE, [GLASS.white]: WHITE, [GLASS.gold]: OCHRE, [GLASS.wood]: BROWN, [GLASS.steel]: ASH, [GLASS.book]: RED, [GLASS.green]: LEAF, [GLASS.halo]: OCHRE, [GLASS.ruby]: RED, [GLASS.grass]: LEAF, [GLASS.yellow]: OCHRE, [GLASS.murrey]: PLUM, [GLASS.clear]: WHITE, [GLASS.dark]: [74, 62, 54], [GLASS.sky]: ASH };
const blend = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], clamp = (v: number) => Math.min(1, Math.max(0, v));

/** A drawing with the distance of each point from the nearest painted line, in points; below nothing inside one. Kept, as the pieces of one mural are mostly asked for in turn. */
interface Drawing extends Cartoon { edge: Float32Array }
const kept = new Map<string, Drawing>();
function drawing(salt: string, what: Saint | number): Drawing {
  const key = `${salt}/${what}`, had = kept.get(key); if (had) return had;
  const c = typeof what === 'number' ? story(stream(salt, 'mural', 'scene', what), what) : saintly(stream(salt, 'mural', what), what), n = c.w * c.h, out = new Uint8Array(n), edge = new Float32Array(n);
  for (let o = 0; o < n; o++) out[o] = c.data[o * 4 + 2] > 127 ? 0 : 1;
  const d = distance(out, c.w, c.h), deep = distance(out.map((v) => 1 - v), c.w, c.h); for (let o = 0; o < n; o++) edge[o] = Math.min(out[o] ? d[o] - 0.5 : 0.5 - deep[o], c.data[o * 4 + 3] / 8 - 1.3);
  const made = { ...c, edge }; kept.set(key, made); if (kept.size > 3) kept.delete(kept.keys().next().value!); return made;
}
/** A subject's drawing, and where a point of the picture is in it, with how much of the picture one point of that covers. */
export function insideOf(salt: string, s: Subject) {
  const d = drawing(salt, s.what), tall = typeof s.what === 'string', scale = tall ? s.high * (1 / 1.78) : s.high / SCENE;
  return { s, d, tall, scale, at: (x: number, z: number): [number, number, number] => (tall ? [((x - s.x) / scale - TALL.x0) / TALL.metre, TALL.h - ((z - s.z) / scale - TALL.y0) / TALL.metre, TALL.metre * scale] : [(x - s.x + s.high / 2) / scale, SCENE - (z - s.z) / scale, scale]) };
}
/** How far lines are from each point is kept with the colours, in points, from -4 to 4: so the shader can draw them sharp at any distance. */
export const REACH = 4;
/** Of somebody of ordinary height. */
const HALO = { y: 1.6, r: 0.175 };
/** Paints one piece, `size` points each way. */
export function fresco(salt: string, f: Fresco, size: number): Uint8Array<ArrayBuffer> {
  const { wide, high, across, up, part: [i, j], river, ground } = f, data = new Uint8Array(size * size * 4), w = wide / across, h = high / up, mx = w / size, mz = h / size, unit = Math.max(mx, mz), n = noiseOf(Math.round(f.seed * 9973)), border = Math.min(0.13, wide * 0.05);
  const all = f.subjects.map((s) => insideOf(salt, s));
  const scenes = all.filter((q) => !q.tall).map(({ s }) => ({ x0: s.x - s.high / 2, x1: s.x + s.high / 2, z0: s.z, z1: s.z + s.high }));
  /** How far the wall is clear round a point: a flower is painted whole or not at all. */
  const gaps = new Map<string, boolean>(), clear = (x: number, z: number, r: number): boolean => { const key = `${x.toFixed(2)}/${z.toFixed(2)}`; let ok = gaps.get(key); if (ok !== undefined) return ok; ok = Math.min(x, wide - x, z, high - z) > border + 0.05 + r && !(river && z < 0.62 + r) && scenes.every((q) => Math.min(Math.abs(x - q.x0), Math.abs(x - q.x1)) > r + 0.03 && Math.min(Math.abs(z - q.z0), Math.abs(z - q.z1)) > r + 0.03);
    for (const q of all) for (let k = 0; ok && k < 9; k++) { const t = k * 0.785, [u, v] = q.at(x + (k < 8 ? Math.cos(t) * r : 0), z + (k < 8 ? Math.sin(t) * r : 0)); if (u > 1 && v > 1 && u < q.d.w - 2 && v < q.d.h - 2) { const code = q.d.data[(Math.floor(v) * q.d.w + Math.floor(u)) * 4]; if (code && code !== GLASS.blue) ok = false; } if (q.tall && Math.hypot((x - q.s.x) / q.scale, (z - q.s.z) / q.scale - HALO.y) < HALO.r + r / q.scale) ok = false; }
    gaps.set(key, ok); return ok; };
  for (let b = 0; b < size; b++) for (let a = 0; a < size; a++) {
    const x = (i + (a + 0.5) / size) * w, z = (j + 1 - (b + 0.5) / size) * h; let c: RGB = LIME, line = 9, taken = false, near = 9;
    for (const q of all) {
      const { s, d, tall, scale } = q, [u, v, per] = q.at(x, z);
      if (tall) { const r = Math.hypot((x - s.x) / scale, (z - s.z) / scale - HALO.y); if (r < HALO.r) { c = r > HALO.r - 0.022 ? RED : OCHRE; taken = true; near = 0; line = (Math.min(Math.abs(r - HALO.r), Math.abs(r - HALO.r + 0.022)) * scale - 0.0045) / unit; } }
      if (u < 1 || v < 1 || u > d.w - 2 || v > d.h - 2) continue;
      // Colours from the nearest point, and distances smoothly from four.
      const u0 = Math.floor(u - 0.5), v0 = Math.floor(v - 0.5), fu = u - 0.5 - u0, fv = v - 0.5 - v0, o = v0 * d.w + u0, e = (d.edge[o] * (1 - fu) + d.edge[o + 1] * fu) * (1 - fv) + (d.edge[o + d.w] * (1 - fu) + d.edge[o + d.w + 1] * fu) * fv, at = Math.floor(v) * d.w + Math.floor(u), code = d.data[at * 4], dist = ((e + (scale > 1.5 ? 0.55 : 0)) * per) / unit; // a giant's lines are not as much thicker as he is larger
      near = Math.min(near, code && code !== GLASS.blue ? 0 : (d.data[at * 4 + 3] / 8) * per);
      // Hills and sky are left as plaster, with only an outline where the ground ends.
      if (!code || code === GLASS.blue) { if (code !== GLASS.blue || dist < 1.2) line = Math.min(line, dist); continue; }
      const light = d.data[at * 4 + 1] / 255, dye = COLOUR[code] ?? WHITE; line = dist; taken = true;
      // Shaded in three steps: deep folds darker, and the ridges left pale.
      c = blend(blend(dye, [70, 40, 30], 0.35 * clamp((0.62 - light) * 3)), WHITE, 0.3 * clamp((light - 0.8) * 5));
    }
    const edgeX = Math.min(x, wide - x), edgeZ = Math.min(z, high - z), rim = Math.min(edgeX, edgeZ) - 0.05, along = edgeX < edgeZ ? z : x;
    if (rim < border) {
      // A band of red between two lines, with a waving stem and leaves in it.
      taken = true; c = LIME; line = 9; if (rim > 0) {
        const mid = (rim / border - 0.5) * 2, t = along / (border * 2.6), stem = 0.55 * Math.sin(t * 2 * Math.PI), leaf = Math.hypot((((t * 2 + 0.5) % 1) - 0.5) * 1.5, mid + 0.42 * (Math.floor(t * 2 + 0.5) % 2 ? 1 : -1)) - 0.36; c = RED;
        if (Math.abs(mid - stem) < 0.16 || leaf < 0) c = leaf < -0.16 ? OCHRE : WHITE; if (Math.abs(mid) > 0.84) c = WHITE; line = (Math.min(rim, border - rim, Math.abs(Math.abs(mid) - 0.84) * border * 0.5) - 0.004) / unit;
      }
    } else for (const q of scenes) { const e = Math.min(x - q.x0, q.x1 - x, z - q.z0, q.z1 - z); if (e > -0.03 && e < 0.03) { c = RED; taken = true; line = (0.03 - Math.abs(e) - 0.003) / unit; } }
    if (river && z < 0.62 && rim >= border) {
      // Water to his knees, in waving lines, with fish.
      const wave = z + 0.02 * Math.sin(x * 9 + Math.floor(z / 0.085) * 2.1), row = Math.floor(wave / 0.085), fx = ((x + row * 0.37 + 9) % 0.8) - 0.4, fz = wave - (row + 0.5) * 0.085, fish = row % 2 ? Math.max(Math.abs(fz) - 0.032 * Math.sqrt(clamp(1 - (fx / 0.13) ** 2)), Math.abs(fx) - 0.13) : 9, tail = row % 2 ? Math.max(Math.abs(fz) - (fx - 0.11) * 0.75, fx - 0.16, 0.11 - fx) : 9, body = Math.min(fish, tail), lap = Math.abs(wave / 0.085 - Math.round(wave / 0.085)) * 0.085;
      if (body < 0.004 && wave < 0.58) { c = WHITE; line = Math.min(Math.abs(body), Math.hypot(fx + 0.085, fz - 0.006) - 0.004) / unit - 0.7; taken = true; } else { c = blend(taken ? c : LIME, ASH, taken ? 0.45 : 0.62); line = Math.min(taken ? line : 9, (lap - 0.004) / unit); taken = true; }
    }
    if (!taken && near > 0.05) {
      // What is behind: stones drawn in red, or flowers.
      const gw = ground === 'blocks' ? 0.46 : 0.5, gh = ground === 'blocks' ? 0.27 : 0.42, row = Math.floor(z / gh), gx = x / gw + (row & 1) * 0.5, fx = (gx - Math.floor(gx) - 0.5) * gw, fz = (z / gh - row - 0.5) * gh, r = Math.hypot(fx, fz), big = ground === 'blocks' ? 0.052 : 0.06, petal = r - big * (0.66 + 0.34 * Math.abs(Math.cos(Math.atan2(fz, fx) * 2.5 + row)));
      if (ground === 'blocks') { const e = Math.min(gw / 2 - Math.abs(fx), gh / 2 - Math.abs(fz)); if (Math.abs(e - 0.009) < 0.0055 + 0.002 * n.one(x * 7, z * 7)) c = blend(RED, LIME, 0.25); }
      if (ground !== 'plain' && petal < 0.02 + gh && clear(x - fx, z - fz, big * 1.3)) { if (petal < 0) c = r < big * 0.24 ? LIME : blend(RED, LIME, 0.12); else if (ground === 'blocks' && fx > -0.004 && fx < 0.004 && fz < 0 && fz > -gh / 2 + 0.014) c = blend(RED, LIME, 0.3); }
    }
    // Thin paint, brushed on: uneven in every patch.
    const brush = 0.08 * n.many(x * 3.1, z * 3.1, 3) + 0.05 * n.one(x * 31, z * 9), o = (b * size + a) * 4, e = blend(c, LIME, clamp((taken ? 0.1 : 0.05) + brush * 1.6));
    data[o] = e[0]; data[o + 1] = e[1]; data[o + 2] = e[2]; data[o + 3] = 255 * clamp(0.5 + line / (2 * REACH));
  }
  // A little softer: the colours are only a wash between the lines.
  const soft = data.slice(); for (let b = 1; b < size - 1; b++) for (let a = 1; a < size - 1; a++) for (let k = 0; k < 3; k++) { const o = (b * size + a) * 4 + k, r = size * 4; soft[o] = (4 * data[o] + 2 * (data[o - 4] + data[o + 4] + data[o - r] + data[o + r]) + data[o - r - 4] + data[o - r + 4] + data[o + r - 4] + data[o + r + 4]) / 16; }
  return soft;
}
