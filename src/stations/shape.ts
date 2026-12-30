/** Flat shapes for the stations. Scenes are set out with x to the right and y up from the ground, about one unit high. */
export type P2 = [number, number];
export const TAU = Math.PI * 2;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const between = (a: P2, b: P2, t: number): P2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
export const plus = (a: P2, b: P2, k = 1): P2 => [a[0] + b[0] * k, a[1] + b[1] * k];
export const less = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
export const far = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const turn = ([x, y]: P2, a: number): P2 => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
export const unit = (a: P2): P2 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l]; };

export const oval = (c: P2, rx: number, ry = rx, tilt = 0, n = 28): P2[] => Array.from({ length: n }, (_, i) => plus(c, turn([Math.cos((i / n) * TAU) * rx, Math.sin((i / n) * TAU) * ry], tilt)));
/** What a cloth pulled tight round these discs would look like from the side. */
export function round(...discs: [P2, number][]): P2[] {
  const all = discs.flatMap(([c, r]) => oval(c, r, r, 0, 18)).sort((a, b) => a[0] - b[0] || a[1] - b[1]), side = (pts: P2[]) => { const h: P2[] = []; for (const p of pts) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (p[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (p[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return [...side(all), ...side(all.slice().reverse())];
}
/** A smooth line through points, closed or open. */
export function curve(pts: P2[], closed = false, fine = 6): P2[] {
  const n = pts.length, at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.min(n - 1, Math.max(0, i))]), out: P2[] = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < fine; k++) { const t = k / fine, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)) as P2); }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
/** A straight piece of something: a board, a spear. */
export const bar = (a: P2, b: P2, wide: number, end = wide): P2[] => { const [x, y] = unit(less(b, a)), n: P2 = [-y, x]; return [plus(a, n, wide / 2), plus(b, n, end / 2), plus(b, n, -end / 2), plus(a, n, -wide / 2)]; };
/** Where a limb of two bones bends, on the way from `a` towards `to`, and where it ends. `side` picks one of the two ways. */
export function limb(a: P2, to: P2, l1: number, l2: number, side: number): [P2, P2] {
  const d = Math.min(l1 + l2 - 1e-4, Math.max(Math.abs(l1 - l2) + 1e-4, far(a, to))), u = unit(less(to, a)), k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)) * side;
  return [[a[0] + u[0] * k - u[1] * h, a[1] + u[1] * k + u[0] * h], plus(a, u, d)];
}
export const boxOf = (polys: P2[][]) => { let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9]; for (const p of polys) for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, y0, x1, y1] as [number, number, number, number]; };
