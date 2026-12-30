/**
 * Moulding profiles. A profile is drawn as a 2D solid (negative inside the stone), and its outline is traced from that, so rolls and
 * hollows can be combined freely. Each point also knows how much of the sky it can see from within its groove.
 */
export type P2 = [number, number];
export type Shape = (x: number, y: number) => number;
export interface ProfilePoint { p: P2; n: P2; /** 0 shut in, 1 open */ open: number; along: number }
/** Runs of points with smooth normals; a new run starts at every arris. */
export type Profile = ProfilePoint[][];

export const circle = (cx: number, cy: number, r: number): Shape => (x, y) => Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) - r;
export const box = (x0: number, y0: number, x1: number, y1: number): Shape => (x, y) => {
  const dx = Math.max(x0 - x, x - x1), dy = Math.max(y0 - y, y - y1);
  return dx > 0 ? (dy > 0 ? Math.sqrt(dx * dx + dy * dy) : dx) : dy > 0 ? dy : Math.max(dx, dy);
};
export const join = (...s: Shape[]): Shape => (x, y) => { let d = Infinity; for (const f of s) d = Math.min(d, f(x, y)); return d; };
export const cut = (a: Shape, ...s: Shape[]): Shape => (x, y) => { let d = a(x, y); for (const f of s) d = Math.max(d, -f(x, y)); return d; };
/** The same shape on both sides of x = 0. */
export const both = (f: Shape): Shape => (x, y) => f(Math.abs(x), y);

const slope = (f: Shape, x: number, y: number, e = 2e-4): P2 => {
  const a = f(x + e, y) - f(x - e, y), b = f(x, y + e) - f(x, y - e), l = Math.sqrt(a * a + b * b) || 1;
  return [a / l, b / l];
};

/** Trace the outline within a window. Returns the longest line found. `fine` is the largest error allowed, in metres. */
export function trace(f: Shape, x0: number, y0: number, x1: number, y1: number, step = 0.006, fine = 0.0005): Profile {
  const w = Math.ceil((x1 - x0) / step), h = Math.ceil((y1 - y0) / step), sx = (x1 - x0) / w, sy = (y1 - y0) / h;
  const v = new Float64Array((w + 1) * (h + 1));
  // A shape gives the distance to its outline, or less, so all points nearer than that are on the same side. Their own distances are never needed.
  for (let j = 0; j <= h; j++) for (let i = 0, k = j * (w + 1); i <= w; ) { const d = f(x0 + i * sx, y0 + j * sy) || 1e-12, end = Math.min(w + 1, i + Math.max(1, Math.floor((0.7 * Math.abs(d)) / sx))); for (; i < end; i++) v[k++] = d; }
  // Marching squares. A crossing is named by its grid edge, and each segment links two of them.
  const points = new Map<number, P2>(), links = new Map<number, number[]>();
  const edge = (i: number, j: number, up: boolean) => {
    const id = (j * (w + 1) + i) * 2 + (up ? 1 : 0);
    if (!points.has(id)) {
      const a = v[j * (w + 1) + i], b = up ? v[(j + 1) * (w + 1) + i] : v[j * (w + 1) + i + 1], t = a / (a - b);
      points.set(id, [x0 + (i + (up ? 0 : t)) * sx, y0 + (j + (up ? t : 0)) * sy]);
    }
    return id;
  };
  const tie = (p: number, q: number) => { const l = links.get(p); if (l) l.push(q); else links.set(p, [q]); }, link = (a: number, b: number) => { tie(a, b); tie(b, a); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * (w + 1) + i, a = v[k] < 0, b = v[k + 1] < 0, c = v[k + w + 2] < 0, d = v[k + w + 1] < 0; if (a === b && b === c && c === d) continue;
    const s = [a, b, c, d], hits: number[] = [];
    if (s[0] !== s[1]) hits.push(edge(i, j, false));
    if (s[1] !== s[2]) hits.push(edge(i + 1, j, true));
    if (s[2] !== s[3]) hits.push(edge(i, j + 1, false));
    if (s[3] !== s[0]) hits.push(edge(i, j, true));
    for (let q = 0; q + 1 < hits.length; q += 2) link(hits[q], hits[q + 1]);
  }
  let best: number[] = [];
  const seen = new Set<number>(), walk = (from: number) => {
    const line = [from];
    seen.add(from);
    for (let at = from; ;) { const next = links.get(at)!.find((q) => !seen.has(q)); if (next === undefined) break; seen.add(next); line.push(next); at = next; }
    if (line.length > 2 && links.get(line[line.length - 1])!.includes(from)) line.push(from);
    if (line.length > best.length) best = line;
  };
  for (const [id, l] of links) if (l.length === 1 && !seen.has(id)) walk(id);
  for (const id of links.keys()) if (!seen.has(id)) walk(id);
  if (best.length < 2) throw new Error('This profile has no outline in its window');

  const line = best.map((id): P2 => { let [x, y] = points.get(id)!; for (let q = 0; q < 2; q++) { const g = slope(f, x, y), d = f(x, y); x -= g[0] * d; y -= g[1] * d; } return [x, y]; });
  // Arrises: places where the outline turns sharply between one side and the other.
  const turn = (i: number) => {
    const a = line[Math.max(0, i - 2)], b = line[i], c = line[Math.min(line.length - 1, i + 2)], u = [b[0] - a[0], b[1] - a[1]], q = [c[0] - b[0], c[1] - b[1]];
    return Math.abs(Math.atan2(u[0] * q[1] - u[1] * q[0], u[0] * q[0] + u[1] * q[1]));
  };
  const turns = line.map((_, i) => (i > 1 && i < line.length - 2 ? turn(i) : 0)), keep = new Set([0, line.length - 1]), sharp = new Set<number>();
  turns.forEach((t, i) => { if (t > 0.62 && t >= Math.max(...turns.slice(Math.max(0, i - 3), i + 4)) && ![...sharp].some((s) => Math.abs(s - i) < 4)) { sharp.add(i); keep.add(i); } });
  const simplify = (a: number, b: number) => {
    const p = line[a], q = line[b], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy);
    let far = 0, at = -1;
    for (let i = a + 1; i < b; i++) { const d = l < 1e-9 ? Math.hypot(line[i][0] - p[0], line[i][1] - p[1]) : Math.abs((line[i][0] - p[0]) * dy - (line[i][1] - p[1]) * dx) / l; if (d > far) { far = d; at = i; } }
    if (far > fine) { keep.add(at); simplify(a, at); simplify(at, b); }
  };
  const stops = [...keep].sort((a, b) => a - b);
  for (let i = 1; i < stops.length; i++) simplify(stops[i - 1], stops[i]);

  const order = [...keep].sort((a, b) => a - b), runs: Profile = [[]];
  let along = 0;
  order.forEach((i, k) => {
    const p = line[i];
    if (k) along += Math.hypot(p[0] - line[order[k - 1]][0], p[1] - line[order[k - 1]][1]);
    const normalNear = (j: number) => { const q = line[Math.min(line.length - 1, Math.max(0, j))]; return slope(f, q[0], q[1]); };
    const make = (n: P2): ProfilePoint => ({ p, n, along, open: openness(f, p, n) });
    if (sharp.has(i) && k && k < order.length - 1) { runs[runs.length - 1].push(make(normalNear(i - 2))); runs.push([make(normalNear(i + 2))]); }
    else runs[runs.length - 1].push(make(normalNear(i)));
  });
  return runs;
}

/** Share of light that reaches a point in a long groove: exact for a straight moulding under an even sky. */
function openness(f: Shape, p: P2, n: P2, reach = 0.3): number {
  const N = 24;
  let sum = 0;
  for (let i = 0; i < N; i++) {
    const s = ((i + 0.5) / N) * 2 - 1, c = Math.sqrt(1 - s * s), d: P2 = [n[0] * c - n[1] * s, n[1] * c + n[0] * s]; // even steps in sine: cosine-weighted
    let t = 0.004, clear = 1;
    while (t < reach) { const q = f(p[0] + n[0] * 0.001 + d[0] * t, p[1] + n[1] * 0.001 + d[1] * t); if (q < 0.0004) { clear = 0; break; } t += Math.max(q, 0.0015); }
    sum += clear;
  }
  return sum / N;
}

/** Works something out the first time it is asked for, and remembers it: for mouldings that are always the same, which take longer to trace than to sweep. */
export function once<T>(make: () => T): () => T { let made: T | undefined; return () => (made ??= make()); }
