/**
 * The openings that stonework leaves, so that the glass painter can fit a picture to each. `spread` works out how far every point of a map is from stone, and
 * `gather` which points belong together. `cellsOf` in `rose.ts` uses them for round windows, and `headMap` for the heads of all the others.
 */
import { type Arch, crownOf, heightAt, lerp } from '../geometry/mesh';
import { lobesOf, traceryOf } from './parts';
import type { Bars } from './plan';

export type P2 = [number, number];
/** A line of stone, and half its width. */
export type Seg = [P2, P2, number];
/** A square map: points each way, where it starts, and how far apart the points are. */
export interface Grid { n: number; x0: number; y0: number; step: number }
const gap = (p: P2, a: P2, b: P2) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t); };
export const segsOf = (lines: P2[][], wide: number): Seg[] => lines.flatMap((l) => l.slice(1).map((p, i): Seg => [l[i], p, wide]));

/** How far each point is from stone, negative within it, and which line is the nearest. */
export function spread(segs: Seg[], { n, x0, y0, step }: Grid): { far: Float32Array<ArrayBuffer>; who: Int32Array<ArrayBuffer> } {
  const far = new Float32Array(n * n).fill(1e9), who = new Int32Array(n * n).fill(-1);
  const near = (k: number, i: number, j: number) => { const [a, b, w] = segs[k], d = gap([x0 + (i + 0.5) * step, y0 + (j + 0.5) * step], a, b) - w, c = i + n * j; if (d < far[c]) { far[c] = d; who[c] = k; } };
  segs.forEach(([a, b], k) => { const m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let q = 0; q <= m; q++) { const x = Math.floor((lerp(a[0], b[0], q / m) - x0) / step), y = Math.floor((lerp(a[1], b[1], q / m) - y0) / step); for (let e = -1; e <= 1; e++) for (let f = -1; f <= 1; f++) { const i = x + e, j = y + f; if (i >= 0 && j >= 0 && i < n && j < n) near(k, i, j); } } });
  // The nearest line spreads from each point to the next, twice over the map each way.
  const ask = (i: number, j: number, x: number, y: number) => { if (x < 0 || y < 0 || x >= n || y >= n) return; const k = who[x + n * y]; if (k >= 0 && k !== who[i + n * j]) near(k, i, j); };
  for (let turn = 0; turn < 2; turn++) {
    for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { ask(i, j, i - 1, j); ask(i, j, i, j - 1); ask(i, j, i - 1, j - 1); ask(i, j, i + 1, j - 1); } for (let i = n - 1; i >= 0; i--) ask(i, j, i + 1, j); }
    for (let j = n - 1; j >= 0; j--) { for (let i = n - 1; i >= 0; i--) { ask(i, j, i + 1, j); ask(i, j, i, j + 1); ask(i, j, i + 1, j + 1); ask(i, j, i - 1, j + 1); } for (let i = 0; i < n; i++) ask(i, j, i - 1, j); }
  }
  return { far, who };
}
/** An opening: its middle, the radius of the largest circle that fits in it, and the points it has. */
export interface Found { x: number; y: number; r: number; own: number[] }
/** Openings: points joined to one another without crossing stone. `of` says which one each point belongs to. */
export function gather(far: Float32Array, { n, x0, y0, step }: Grid): { of: Int32Array<ArrayBuffer>; found: Found[] } {
  const of = new Int32Array(n * n).fill(-1), found: Found[] = [], stack: number[] = [], X = (c: number) => x0 + ((c % n) + 0.5) * step, Y = (c: number) => y0 + (Math.floor(c / n) + 0.5) * step;
  for (let s = 0; s < n * n; s++) {
    if (of[s] >= 0 || far[s] <= 0) continue; const id = found.length, own: number[] = []; stack.push(s); of[s] = id;
    while (stack.length) { const c = stack.pop()!, i = c % n; own.push(c); for (const [d, ok] of [[-1, i > 0], [1, i < n - 1], [-n, c >= n], [n, c < n * (n - 1)]] as const) if (ok && of[c + d] < 0 && far[c + d] > 0) { of[c + d] = id; stack.push(c + d); } }
    let top = own[0]; for (const c of own) if (far[c] > far[top]) top = c; let x = 0, y = 0, m = 0; for (const c of own) if (far[c] > far[top] * 0.93 && Math.hypot((c % n) - (top % n), Math.floor(c / n) - Math.floor(top / n)) * step < far[top] * 0.5) { x += X(c); y += Y(c); m++; }
    found.push({ x: x / m, y: y / m, r: far[top], own });
  }
  return { of, found };
}

/** Half the width of a bar, as the glass painter sees it. */
export const BAR = 0.055;
/** The head of a window of several lights: where its map begins, how wide and high that is, and the top of the lights in it. */
export interface Head { from: number; side: number; apex: number }
export function headOf(arch: Arch, { kind, lights: n }: Bars): Head | undefined {
  if (n < 2 || kind === 'none' || kind === 'plate') return undefined;
  const w = (2 * arch.a) / n, h = w / 2, up = { panel: h * 0.664, geometric: w * 0.663 - 0.02, intersecting: Math.sqrt(Math.max(0, 2 * h * arch.r - h * h)), reticulated: w * 0.92 }[kind], from = arch.spring - w * 0.5;
  return { from, side: Math.max(2 * arch.a, crownOf(arch) - from) + 0.02, apex: arch.spring + up };
}
/** What an opening over the lights is like: its lowest and highest point, how many lobes its stonework has, 0 for an upright panel, and its row from the bottom up. */
export interface Opening extends Omit<Found, 'own'> { light: boolean; y0: number; y1: number; lobes: number; row: number; odd: number }
/**
 * A map of the openings in the head of a window, `n` points each way, from the middle of its foot. For each point: how far it is from stone, the middle of its opening, and a
 * number, made as in `cellsOf`, or -1 for stone and -2 for the head of a light, where the distance is to the middle of the bars. One row more says of each opening: lowest point, highest, lobes, row.
 */
export function headMap(arch: Arch, bars: Bars, n: number): { map: Float32Array<ArrayBuffer>; cells: Opening[] } {
  const { from, side } = headOf(arch, bars)!, step = side / n, grid: Grid = { n, x0: -side / 2, y0: from, step }, w = (2 * arch.a) / bars.lights, rim: P2[] = [[-arch.a, from - 0.4], ...Array.from({ length: 161 }, (_, i): P2 => { const y = arch.a * Math.sin(((i / 80 - 1) * Math.PI) / 2); return [y, Math.max(arch.spring, heightAt(arch, y))]; }), [arch.a, from - 0.4]];
  const segs = [...segsOf([rim], 0.005), ...segsOf(traceryOf(arch, from - 0.3, bars).bars, BAR)], { far, who } = spread(segs, grid);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = grid.x0 + (i + 0.5) * step, y = from + (j + 0.5) * step; if (Math.abs(x) >= arch.a || y >= Math.max(arch.spring, heightAt(arch, x))) far[i + n * j] = -Math.abs(far[i + n * j]) - 0.005; }
  const { of, found } = gather(far, grid), cells = found.map(({ own, ...c }): Opening => {
    let lo = n, hi = 0; for (const k of own) { const j = Math.floor(k / n); lo = Math.min(lo, j); hi = Math.max(hi, j); }
    const row = Math.max(0, Math.round((c.y - arch.spring) / (w * 0.5))), r = c.r + 0.09;
    return { ...c, light: lo === 0, y0: from + lo * step, y1: from + (hi + 1) * step, lobes: bars.kind === 'geometric' ? lobesOf(r, w) : bars.kind === 'panel' ? 0 : 4, row, odd: (Math.round(Math.abs(c.x) / (w * 0.5)) + row) % 2 };
  });
  // The lights reach a little way under the stone, which hides where they end.
  for (let turn = 0; turn < 2; turn++) { const was = of.slice(); for (let c = 0; c < n * n; c++) if (was[c] < 0) for (const d of [-1, 1, -n, n]) if (cells[was[c + d]]?.light) of[c] = was[c + d]; }
  const map = new Float32Array(n * (n + 1) * 4);
  for (let c = 0; c < n * n; c++) { const o = cells[of[c]]; map.set(!o ? [far[c], 0, 0, -1] : o.light ? [far[c] + segs[who[c]][2], 0, 0, -2] : [far[c], o.x, o.y, 2 * of[c] + o.odd + Math.min(0.99, o.r / 4)], c * 4); }
  cells.slice(0, n).forEach((o, i) => map.set([o.y0, o.y1, o.lobes, o.row], (n * n + i) * 4));
  return { map, cells };
}
