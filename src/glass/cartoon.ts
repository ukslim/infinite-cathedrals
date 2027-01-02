/**
 * Cartoons: the full-size drawings that a glazier works from. Each says which glass goes where, how far every point is from the lead, how dark it is shaded and where the
 * painted lines run. `glass.wgsl` turns them into windows of any style and colour. Large saints are drawn from the statues (`nave/statue.ts`), and stories from the scenes
 * that the Stations of the Cross share (`stations/story.ts`). It is all done by hand here, without a canvas, since phones may hand out empty ones.
 */
import type { V3 } from '../capital';
import { M } from '../geometry/mesh';
import { carveSaint } from '../nave/statue';
import type { Saint } from '../nave/saintly';
import { Carver, shade, type Part } from '../people/carver';
import { stream, type Rng } from '../rng';
import type { Piece } from '../stations/figure';
import { blur, distance } from '../stations/raster';
import { COUNT as STATIONS, sceneOf } from '../stations/story';
import { KIN, kin } from './jesse';
import { deedOf, MIRACLES, type Kind } from './miracles';
import { COUNT as TALES, taleOf } from './tales';

/** Four bytes to a point: the glass (`GLASS`), light (0 dark to 255 clear), painted line (255 black), and distance from the nearest lead in eighths of a point. */
export interface Cartoon { w: number; h: number; data: Uint8Array<ArrayBuffer> }
type Dye = 'blue' | 'ruby' | 'grass' | 'yellow' | 'murrey' | 'clear' | 'dark' | 'sky';
/** What a piece is, as glass.wgsl knows it. The first lot takes its colours from the window, and the rest have their own. */
export const GLASS: Record<Part | Dye | 'none', number> = { blue: 12, ruby: 13, grass: 14, yellow: 15, murrey: 16, clear: 17, dark: 18, sky: 19, none: 0, skin: 1, hair: 2, robe: 3, mantle: 4, white: 5, gold: 6, wood: 7, steel: 8, book: 9, green: 10, halo: 11 };
/** A saint's cartoon: its size, and what part of the figure's own frame it covers (see `carveSaint`). */
export const TALL = { w: 512, h: 1024, x0: -0.49, y0: -0.03, metre: 1 / 522.45 };

const clamp = (v: number) => Math.min(1, Math.max(0, v)), smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Darkens `line` along a stroke, in points. */
function draw(line: Float32Array, w: number, h: number, pts: [number, number][], wide: number, far?: Float32Array, at?: number[]) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], r = wide / 2 + 1, l = (bx - ax) ** 2 + (by - ay) ** 2 || 1e-6;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - r)); y <= Math.min(h - 1, Math.ceil(Math.max(ay, by) + r)); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - r)); x <= Math.min(w - 1, Math.ceil(Math.max(ax, bx) + r)); x++) {
      const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l), d = Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t), o = y * w + x; if (far && at && far[o] > at[i] + 0.02) continue; line[o] = Math.max(line[o], clamp(wide / 2 + 0.5 - d));
    }
  }
}
/** Somebody standing, seen from in front, turned a little by `yaw`. */
export function saintly(g: Rng, name: Saint, yaw = 0): Cartoon { const c = new Carver(M.dressed, g, 0, 0.75); carveSaint(c, name); shade(c.b, -0.24); return drawnFrom(c, yaw); }
/** Draws whatever has been carved, as it looks from in front. `y0` is the height at the foot of the drawing. */
export function drawnFrom(c: Carver, yaw = 0, y0 = TALL.y0, sheet: Omit<typeof TALL, 'y0'> = TALL): Cartoon {
  const { w, h, x0, metre } = sheet, { b } = c, { verts, index } = b, n = w * h, far = new Float32Array(n).fill(-9), part = new Uint8Array(n), nx = new Float32Array(n), ny = new Float32Array(n), light = new Float32Array(n).fill(1), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const of = new Uint8Array(verts.length); c.parts.forEach(([from, p], i) => of.fill(GLASS[p], from, c.parts[i + 1]?.[0] ?? verts.length));
  const turned = (p: V3): V3 => [p[0] * cy + p[2] * sy, p[1], p[2] * cy - p[0] * sy], X = verts.map((v) => turned(v.p)), N = verts.map((v) => turned(v.n)), px = (x: number) => (x - x0) / metre, py = (y: number) => h - (y - y0) / metre;
  for (let f = 0; f < index.length; f += 3) {
    const [i, j, k] = [index[f], index[f + 1], index[f + 2]], ax = px(X[i][0]), ay = py(X[i][1]), bx = px(X[j][0]), by = py(X[j][1]), ex = px(X[k][0]), ey = py(X[k][1]), area = (bx - ax) * (ey - ay) - (ex - ax) * (by - ay); if (Math.abs(area) < 1e-9) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, ey))); y <= Math.min(h - 1, Math.floor(Math.max(ay, by, ey))); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, ex))); x <= Math.min(w - 1, Math.floor(Math.max(ax, bx, ex))); x++) {
      const u = ((bx - x) * (ey - y) - (ex - x) * (by - y)) / area, v = ((ex - x) * (ay - y) - (ax - x) * (ey - y)) / area, t = 1 - u - v; if (u < -1e-6 || v < -1e-6 || t < -1e-6) continue;
      const z = u * X[i][2] + v * X[j][2] + t * X[k][2], o = y * w + x; if (z <= far[o]) continue; far[o] = z; part[o] = of[i]; nx[o] = u * N[i][0] + v * N[j][0] + t * N[k][0]; ny[o] = u * N[i][1] + v * N[j][1] + t * N[k][1]; light[o] = u * verts[i].open + v * verts[j].open + t * verts[k].open;
    }
  }
  return finish(w, h, part, (line) => {
    // A line wherever the cloth turns in on itself, and where one fold stands in front of another.
    const sx = blur(nx, w, h, 1.5), sz = blur(ny, w, h, 1.5);
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
      const o = y * w + x, p = part[o]; if (!p || part[o - 2] !== p || part[o + 2] !== p || part[o - 2 * w] !== p || part[o + 2 * w] !== p) continue;
      const turn = sx[o + 2] - sx[o - 2] - (sz[o + 2 * w] - sz[o - 2 * w]), step = Math.max(Math.abs(far[o + 1] - far[o - 1]), Math.abs(far[o + w] - far[o - w])); if (p !== GLASS.skin) line[o] = Math.max(line[o], smooth(0.1, 0.3, -turn) * 0.95); line[o] = Math.max(line[o], smooth(0.02, 0.04, step));
    }
    for (const s of c.strokes) { const q = s.pts.map(turned); draw(line, w, h, q.map((v) => [px(v[0]), py(v[1])]), s.wide / metre, far, q.map((v) => v[2] + 0.01)); }
  }, (o) => { const nz = Math.sqrt(Math.max(0, 1 - nx[o] ** 2 - ny[o] ** 2)); return light[o] * 0.45 + 0.6 * Math.max(0, -0.42 * nx[o] + 0.4 * ny[o] + 0.82 * nz); });
}
/** What the people of a story wear. The ground behind them is blue, so nobody wears that but his mother, whose blue is paler. */
function dyeOf(q: Piece, crowd: Dye[]): number {
  const G = GLASS, other = crowd[q.id % crowd.length]; if (q.dye) return G[q.dye];
  switch (q.part) {
    case 'skin': return G.skin; case 'hair': return G.hair; case 'halo': return G.halo; case 'thorns': return G.green; case 'wood': case 'leather': return G.wood; case 'metal': case 'water': return G.steel; case 'iron': case 'dark': return G.dark; case 'rope': return G.yellow; case 'crest': case 'sun': return G.ruby;
    case 'ground': return G.grass; case 'stone': case 'cloth': return G.clear; case 'veil': return q.who === 'mary' ? G.sky : G.clear;
    case 'robe': return q.who === 'jesus' ? G.murrey : q.who === 'mary' ? G.ruby : q.who === 'john' ? G.grass : q.who === 'pilate' ? G.yellow : G[other]; case 'mantle': return q.who === 'mary' ? G.sky : q.who === 'john' ? G.ruby : q.who === 'pilate' ? G.murrey : G[crowd[(q.id + 1) % crowd.length]];
  }
}
const spanOf = (all: [number, number][], k: 0 | 1): [number, number] => { let lo = Infinity, hi = -Infinity; for (const p of all) { lo = Math.min(lo, p[k]); hi = Math.max(hi, p[k]); } return [lo, hi]; };
/** How large the cartoon of a scene is, each way. */
export const SCENE = 512;
/** How many stories the glaziers know: the fourteen Stations, and after them the older ones of `tales.ts` and the saint of the place. */
export const STORIES = STATIONS + TALES + MIRACLES;
/** Story `n`, as it would be drawn about the year 1200: large hands and heads, few folds, and everybody on a strip of grass with hills of blue behind. */
export function story(g: Rng, n: number, kind: Kind = 'bishop'): Cartoon {
  const w = SCENE, h = SCENE, size = w * h, hand = { head: 1.16, slim: 0.94, hands: 1.35, folds: 1.3 }, { far, pieces } = n < STATIONS ? sceneOf(n, hand, g) : n < STATIONS + TALES ? taleOf(n - STATIONS, hand, g) : deedOf(n - STATIONS - TALES, kind, hand, g), own = pieces.filter((q) => q.part !== 'ground' && !q.spread).flatMap((q) => q.shape.flat()), [x0, x1] = spanOf(own, 0), [y0, y1] = spanOf(own, 1), k = w / (Math.max(x1 - x0, y1 - y0) * 1.08), ox = w / 2 - ((x0 + x1) / 2) * k, oy = h * 0.965 + y0 * k, at = ([x, y]: [number, number]): [number, number] => [ox + x * k, oy - y * k];
  const near = Math.round(h * 0.88), part = new Uint8Array(size), whose = new Int16Array(size).fill(-1), line = new Float32Array(size), crowd = (['ruby', 'grass', 'yellow', 'murrey', 'clear'] as Dye[]).map((d) => [g.next(), d] as const).sort((a, b) => a[0] - b[0]).map(([, d]) => d), list = [...far.filter((q) => q.part === 'ground'), ...pieces];
  list.forEach((q, i) => {
    const dye = dyeOf(q, crowd), mine: number[] = [];
    for (const shape of q.shape) {
      const s = shape.map(at); let lo = h, hi = 0; for (const [, y] of s) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
      for (let y = Math.max(0, Math.ceil(lo)); y <= Math.min(h - 1, Math.floor(hi)); y++) { const cuts: [number, number][] = []; s.forEach((a, j) => { const b = s[(j + 1) % s.length]; if (a[1] <= y !== b[1] <= y) cuts.push([a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), a[1] < b[1] ? 1 : -1]); }); cuts.sort((a, b) => a[0] - b[0]); let turns = 0; for (let j = 0; j + 1 < cuts.length; j++) { turns += cuts[j][1]; if (turns) for (let x = Math.max(0, Math.ceil(cuts[j][0])); x <= Math.min(w - 1, Math.floor(cuts[j + 1][0])); x++) mine.push(y * w + x); } }
    }
    const hill = q.part === 'ground'; for (const o of mine) { const far = hill && o < near * w; part[o] = far ? GLASS.blue : dye; whose[o] = far ? i + 500 : i; line[o] = 0; }
    const own = new Float32Array(q.folds.length + q.lines.length ? size : 0); for (const f of q.folds) draw(own, w, h, f.map(at), 0.0085 * k); for (const f of q.lines) draw(own, w, h, f.map(at), 0.0042 * k); if (own.length) for (const o of mine) line[o] = own[o];
  });
  // The glass goes on below the picture as its last row, where a painted line would become a stripe.
  line.fill(0, size - 3 * w); const deep = finish(w, h, part, (l) => l.set(line), () => 1, whose), most = new Map<number, number>(), own_ = (o: number) => part[o] && part[o] !== GLASS.skin && part[o] !== GLASS.hair && part[o] !== GLASS.halo;
  // Lead as wide as everywhere else would swallow a dove or a staff: the thinner a piece, the finer its lead. Faces, hair and haloes get theirs in the shader.
  for (let o = 0; o < size; o++) most.set(whose[o], Math.max(most.get(whose[o]) ?? 0, deep.data[o * 4 + 3])); for (let o = 0; o < size; o++) if (own_(o)) deep.data[o * 4 + 3] = Math.min(255, deep.data[o * 4 + 3] * Math.min(3.2, Math.max(1, 88 / most.get(whose[o])!)));
  for (let o = 0; o < size; o++) deep.data[o * 4 + 1] = part[o] ? 255 * (0.55 + 0.45 * smooth(1, 11, deep.data[o * 4 + 3] / 8)) : 255; return deep;
}
/** What both kinds share: distances from the lead, and packing. */
function finish(w: number, h: number, part: Uint8Array, lines: (line: Float32Array) => void, light: (o: number) => number, /** Which piece each point is in, if the glass alone does not say. */ piece: ArrayLike<number> = part): Cartoon {
  const n = w * h, line = new Float32Array(n), same = new Uint8Array(n).fill(1); lines(line);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * w + x; if ((x + 1 < w && piece[o] !== piece[o + 1]) || (y + 1 < h && piece[o] !== piece[o + w])) same[o] = 0; }
  const deep = blur(distance(same, w, h), w, h, 1), data = new Uint8Array(n * 4);
  for (let o = 0; o < n; o++) { data[o * 4] = part[o]; data[o * 4 + 1] = 255 * clamp(part[o] ? light(o) : 1); data[o * 4 + 2] = 255 * clamp(line[o]); data[o * 4 + 3] = Math.min(255, deep[o] * 8); }
  return { w, h, data };
}

/** How many layers a building's cartoons fill: one for each saint, one for every two stories, and those of a tree of Jesse if it has one. */
export const layersOf = (saints: number, tree = false) => saints + STORIES / 2 + (tree ? KIN : 0);
/** Layer `n`, ready for the chip: a saint, or two scenes one above the other. Phones get them at half the size. */
export function sheetOf(salt: string, saints: Saint[], n: number, lean: boolean): Uint8Array<ArrayBuffer> {
  const { w, h } = TALL; let data: Uint8Array<ArrayBuffer>;
  if (n < saints.length) ({ data } = saintly(stream(salt, 'glass', saints[n]), saints[n])); else if (n >= layersOf(saints.length)) data = kin(salt, n - layersOf(saints.length)); else { data = new Uint8Array(w * h * 4); for (const k of [0, 1]) data.set(story(stream(salt, 'glass', 'scene', (n - saints.length) * 2 + k), (n - saints.length) * 2 + k, /* the saint of the place comes second */ saints[1] as Kind).data, k * w * (h / 2) * 4); }
  if (!lean) return data;
  const small = new Uint8Array(data.length / 4); for (let y = 0; y < h / 2; y++) for (let x = 0; x < w / 2; x++) { const o = (y * w * 2 + x * 2) * 4, to = (y * (w / 2) + x) * 4; small[to] = data[o]; for (let c = 1; c < 4; c++) small[to + c] = (data[o + c] + data[o + 4 + c] + data[o + w * 4 + c] + data[o + w * 4 + 4 + c]) >> 2; }
  return small;
}
