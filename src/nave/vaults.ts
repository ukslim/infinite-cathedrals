/** The kinds of vault, and the painted ceiling that is not one. */
import type { V3 } from '../capital';
import { box, trace, type Profile } from '../geometry/profile';
import { Builder, cross, dot, lerp, M, mix, sub, unit } from '../geometry/mesh';
import { rib } from './profiles';
import type { Plan } from './plan';

export interface Curve { at: (t: number) => V3; up: (t: number) => V3; length: number }
/** An arc in the upright plane over the line from s to e, level with its centre at the springing (the "chord" method, see research/03). */
export function arcOf(s: V3, e: V3): Curve {
  const dx = e[0] - s[0], dy = e[1] - s[1], a = Math.hypot(dx, dy), b = e[2] - s[2], r = (a * a + b * b) / (2 * a), end = Math.atan2(b, r - a), d: V3 = [dx / a, dy / a, 0];
  const at = (t: number): V3 => { const g = t * end, q = r - r * Math.cos(g); return [s[0] + d[0] * q, s[1] + d[1] * q, s[2] + r * Math.sin(g)]; };
  return { at, up: (t) => { const g = t * end; return [-d[0] * Math.cos(g), -d[1] * Math.cos(g), Math.sin(g)]; }, length: r * end };
}
/** The same for a line that may be longer than the rise: then an arc would lean outwards at its foot, so half an oval takes its place. */
export function risen(s: V3, e: V3): Curve {
  const dx = e[0] - s[0], dy = e[1] - s[1], a = Math.hypot(dx, dy), b = e[2] - s[2], d: V3 = [dx / a, dy / a, 0]; if (b >= a) return arcOf(s, e);
  return { at: (t) => { const g = (t * Math.PI) / 2, q = a * (1 - Math.cos(g)); return [s[0] + d[0] * q, s[1] + d[1] * q, s[2] + b * Math.sin(g)]; }, up: (t) => { const g = (t * Math.PI) / 2; return unit([(-d[0] * Math.cos(g)) / a, (-d[1] * Math.cos(g)) / a, Math.sin(g) / b]); }, length: ((a + b) / 2) * 1.6 };
}
/** Sweep a rib along a curve. */
export function carry(b: Builder, c: Curve, p: Profile) {
  const N = Math.ceil(c.length * 4), side = unit(cross(c.up(0), [0, 0, 1]));
  b.sweep(p, N, M.dressed, (i, q) => { const t = i / N, o = c.at(t), u = c.up(t); return { p: [0, 1, 2].map((k) => o[k] + side[k] * q.p[0] + u[k] * q.p[1]) as V3, n: unit([0, 1, 2].map((k) => side[k] * q.n[0] + u[k] * q.n[1]) as V3), u: t * c.length }; });
}
/** The thin stone between two ribs, bulging a little away from `middle`, a point in the air below. Returns where its surface is, along the ribs and then across. */
export function webOf(b: Builder, A: Curve, B: Curve, middle: V3, share: number, K: number) {
  const N = 36;
  // Straight up at the ridge, so that the two sides still meet there.
  const bulge = 0.035 * (B.length + A.length) * 0.5 * share;
  const f = (t: number, s: number): V3 => { const p = mix(A.at(t), B.at(t), s), g = Math.max(0, t * 2 - 1), u = unit(mix(unit(mix(A.up(t), B.up(t), s)), [0, 0, 1], g * g * (3 - 2 * g))), k = bulge * 4 * s * (1 - s) * Math.sin(Math.PI * 0.5 * Math.min(1, t * 2)); return [p[0] + u[0] * k, p[1] + u[1] * k, p[2] + u[2] * k]; };
  const e = 1e-3, across = (t: number, s: number): V3 => unit(cross(sub(f(t + e, s), f(t - e, s)), sub(f(t, s + e), f(t, s - e))));
  // Which way it faces is settled once, high up: at its foot it is so nearly upright that the question has no clear answer.
  const way = dot(across(0.75, 0.5), sub(middle, f(0.75, 0.5))) < 0 ? -1 : 1;
  b.grid(N + 1, K + 1, M.web, (i, j) => {
    const t = i / N, s = j / K, p = f(t, s), q = across(Math.max(0.02, Math.min(1 - e, t)), s), n: V3 = [way * q[0], way * q[1], way * q[2]];
    return { p, n, u: (s - 0.5) * Math.hypot(...sub(A.at(t), B.at(t))), v: t * (A.length + B.length) * 0.5, open: 1 };
  });
  return f;
}
interface Sides { x0: boolean; x1: boolean; /** Both cross ribs, for a vault that stands alone. */ alone?: boolean }
/**
 * Ribbed vault over a rectangle: arches on the sides, two crossing diagonals, and webs between them. `star` adds a rib to the middle of each half of the
 * crown (tiercerons), and `net` short ribs that link those (liernes). Returns the places where ribs meet at the crown, the middle first.
 */
export function vault(b: Builder, x0: number, x1: number, bay: number, spring: number, ridge: number, across: number, along: number, big: Profile, small: Profile, sides: Sides, ridgeRib = false, more: 'none' | 'star' | 'net' = 'none', /** Ornament for the ribs that cross the room. */ also?: (c: Curve) => void): V3[] {
  const y0 = -bay / 2, y1 = bay / 2, cx = (x0 + x1) / 2, top: V3 = [cx, 0, ridge], joints: V3[] = [top], extra = more !== 'none';
  const ribAlong = (c: Curve, p: Profile) => carry(b, c, p);
  /** A short rib over the surface, through some points. */
  const over = (pts: V3[], p: Profile) => bent(b, pts, p);
  const web = (A: Curve, B: Curve, share = 1) => webOf(b, A, B, [cx, 0, spring + (ridge - spring) * 0.3], share, extra ? 6 : 10);
  // Along the crown, following the edge where two webs meet.
  if (ridgeRib && !extra) for (const s of [-1, 1]) {
    const N = 10, deep = 0.035 * (arcOf([x0, y1, spring], top).length + arcOf([x0, y1, spring], [cx, y1, across]).length) * 0.5;
    b.sweep(small, N, M.dressed, (i, q) => { const t = i / N; return { p: [cx + q.p[0], s * bay / 2 * (1 - t), lerp(across, ridge, t) + deep * 4 * t * (1 - t) + q.p[1]], n: [q.n[0], 0, q.n[1]], u: t * bay / 2 }; });
  }
  for (const y of [y0, y1]) for (const x of [x0, x1]) {
    const s: V3 = [x, y, spring], diagonal = arcOf(s, top), cross_ = arcOf(s, [cx, y, across]), wall = arcOf(s, [x, 0, along]);
    ribAlong(diagonal, small); also?.(diagonal);
    if (y === y1 || sides.alone) ribAlong(cross_, big); // the next bay brings the other one
    if (x === x0 ? sides.x0 : sides.x1) ribAlong(wall, small);
    if (!extra) { web(cross_, diagonal); web(diagonal, wall); continue; }
    // From the cross rib round to the wall. The ends on the crown lie on straight lines between the three heights.
    const mid = (a: V3, c: V3, t: number) => mix(a, c, t), wide = Math.abs(x - cx), on = wide > bay * 0.75 ? [0.36, 0.7] : [0.5], ends: V3[] = [...(more === 'net' ? [0.5] : [0.5]).map((t) => mid([cx, y, across], top, t)), ...[top], ...on.map((t) => mid(top, [x, 0, along], t))], curves = [cross_, ...ends.map((e) => arcOf(s, e)), wall];
    const webs = curves.slice(1).map((c, i) => web(curves[i], c, 0.5));
    ends.forEach((e, i) => { if (i !== 1) { ribAlong(curves[i + 1], small); if (y === y1 && (i === 0 || x === x0)) joints.push(e); if (i === 0 && x === x0 && y === y0) joints.push(e); if (i > 1 && y === y1 && x === x1) joints.push(e); } });
    if (y === y1 && x === x0) joints.push([cx, y1, across]);
    // Ribs along the two lines of the crown, each half built once.
    webs.forEach((f, i) => { const crown = i < 2 ? x === x0 : y === y0; if (ridgeRib && crown && i < 2 + on.length + 1) over(Array.from({ length: 7 }, (_, k) => f(1, k / 6)), small); });
    if (more === 'net') {
      const step = (f: (t: number, s: number) => V3, a: number, c: number) => over(Array.from({ length: 7 }, (_, k) => f(lerp(a, c, k / 6), k / 6)), small);
      // Zigzags between the long ribs: with their mirror images they draw stars round the middle of each bay, and lozenges between.
      webs.forEach((f, i) => { if (i % 2) { step(f, 1, 0.8); step(f, 0.66, 0.8); } else { step(f, 0.8, 1); step(f, 0.8, 0.66); } });
    }
  }
  return joints.filter((j, i) => joints.findIndex((k) => Math.hypot(...sub(j, k)) < 0.05) === i);
}
/** A rib that follows some points, hanging straight down from them. */
export function bent(b: Builder, pts: V3[], p: Profile, up: V3 = [0, 0, 1]) {
  const n = pts.length - 1;
  b.sweep(p, n, M.dressed, (i, q) => {
    const d = unit(sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)])), side = unit(cross(d, up)), u = cross(side, d);
    return { p: [0, 1, 2].map((k) => pts[i][k] + side[k] * q.p[0] + u[k] * q.p[1]) as V3, n: unit([0, 1, 2].map((k) => side[k] * q.n[0] + u[k] * q.n[1]) as V3), u: i * 0.2 };
  });
}

/** Height of a fan at a distance from its springing, as a share of the way up: steep, then nearly flat. */
export const fanRise = (u: number) => Math.sqrt(1 - (1 - Math.min(1, Math.max(0, u))) ** 2.3);
/** Fan vault: from each corner a trumpet of equal ribs, cut off where it meets its neighbours, with rings of small arches across them. */
export function fan(b: Builder, x0: number, x1: number, bay: number, spring: number, ridge: number, big: Profile, sides: Sides, /** How far from the wall the ribs begin. A small vault rises so fast there that it would leave a gap over the shaft. */ R0 = 0.02): V3[] {
  const y1 = bay / 2, cx = (x0 + x1) / 2, X = (x1 - x0) / 2, H = ridge - spring, small = rib(0.15, 0.14), fine = rib(0.07, 0.07), SPLIT = 8, z = (r: number) => spring + H * fanRise(r / X);
  for (const sy of [-1, 1]) for (const sx of [-1, 1]) {
    const at = (g: number, r: number, lift = 0): V3 => { const w = z(r); return [cx + sx * (X - Math.cos(g) * r), sy * (y1 - Math.sin(g) * r), w + lift]; }, edge = (g: number) => Math.min(X / Math.max(1e-6, Math.cos(g)), y1 / Math.max(1e-6, Math.sin(g))), corner = Math.atan2(y1, X);
    const pts = (n: number, f: (t: number) => [number, number]) => Array.from({ length: n + 1 }, (_, i) => at(...f(i / n)));
    // The surface, in two parts either side of the corner so that its edge is straight.
    for (const [g0, g1, n] of [[0, corner, 7], [corner, Math.PI / 2, 12]] as const) b.grid(29, n + 1, M.web, (i, j) => {
      const g = lerp(g0, g1, j / n), r = lerp(R0, edge(g), (i / 28) ** 1.6), e = 0.004, dz = (z(Math.max(e, r) + e) - z(Math.max(e, r) - e)) / (2 * e), l = Math.hypot(dz, 1);
      return { p: at(g, r), n: [-sx * Math.cos(g) * dz / l, -sy * Math.sin(g) * dz / l, -1 / l], u: g * r, v: r + H * fanRise(r / X), open: 1 };
    });
    // Ribs hang square to the surface, which is nearly upright at the foot.
    const along = (g: number, from: number, p: Profile) => { const N = 18, end = edge(g), side: V3 = [sx * Math.sin(g), -sy * Math.cos(g), 0]; b.sweep(p, N, M.dressed, (i, q) => { const r = lerp(from, end, (i / N) ** 1.6), e = 0.004, dz = (z(Math.max(e, r) + e) - z(Math.max(e, r) - e)) / (2 * e), l = Math.hypot(dz, 1), u: V3 = [sx * Math.cos(g) * dz / l, sy * Math.sin(g) * dz / l, 1 / l], o = at(g, r); return { p: [0, 1, 2].map((k) => o[k] + side[k] * q.p[0] + u[k] * q.p[1]) as V3, n: unit([0, 1, 2].map((k) => side[k] * q.n[0] + u[k] * q.n[1]) as V3), u: r }; }); };
    for (let i = 1; i < SPLIT; i++) along((i / SPLIT) * Math.PI / 2, R0, small);
    for (let i = 0; i < SPLIT; i++) along(((i + 0.5) / SPLIT) * Math.PI / 2, X * 0.42, fine);
    if (sy > 0 || sides.alone) along(0, R0, big);
    if (sx < 0 ? sides.x0 : sides.x1) along(Math.PI / 2, R0, small);
    const up = (g: number, r: number): V3 => { const e = 0.004, dz = (z(r + e) - z(Math.max(1e-3, r - e))) / (2 * e), l = Math.hypot(dz, 1); return [sx * Math.cos(g) * dz / l, sy * Math.sin(g) * dz / l, 1 / l]; };
    [0.2, 0.42, 0.72, 1].forEach((k, ring) => {
      const r = X * k * (ring === 3 ? 0.995 : 1), n = ring > 1 ? SPLIT * 2 : SPLIT, w = Math.PI / 2 / n;
      for (let i = 0; i < n; i++) {
        const a = i * w, m = a + w / 2; if (r > edge(m)) continue;
        bent(b, pts(2, (t) => [a + t * w, r]), ring === 3 ? small : fine, up(m, r));
        // A small pointed arch under each stretch of ring.
        const drop = Math.min(0.36, w * r * 0.9); if (ring) for (const s of [0, 1]) bent(b, pts(4, (t) => [s ? a + w - t * w / 2 : a + t * w / 2, r - 0.02 - drop * (1 - t) ** 2]), fine, up(m, r));
      }
    });
  }
  // Where four fans leave a gap at the crown, a wheel.
  for (const [r, n] of [[0.62, 32], [0.36, 24]] as const) bent(b, Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / n) * 2 * Math.PI, q = r * (r < 0.5 ? 1 + 0.32 * Math.cos(a * 6) : 1); return [cx + Math.cos(a) * q, Math.sin(a) * q, ridge - 0.004]; }), fine);
  return [[cx, 0, ridge], [cx, y1, ridge]];
}

/** Boards painted with lozenges, flat along the middle and sloping at the sides, as at Peterborough. The pattern is in the shader. */
export function ceiling(b: Builder, x: number, bay: number, eaves: number, ridge: number): V3[] {
  const h = bay / 2, flat = x * 0.62, slope = Math.hypot(x - flat, ridge - eaves), n = unit([ridge - eaves, 0, -(x - flat)] as V3);
  b.grid(2, 2, M.timber, (i, j) => ({ p: [i ? flat : -flat, j ? h : -h, ridge], n: [0, 0, -1], u: i ? flat : -flat, v: j ? 0.5 : -0.5, open: 1 }));
  for (const s of [-1, 1]) {
    b.grid(2, 2, M.timber, (i, j) => ({ p: [s * (i ? x + 0.05 : flat), j ? h : -h, i ? eaves - 0.05 : ridge], n: [-s * n[0], 0, n[2]], u: s * (i ? flat + slope : flat), v: j ? 0.5 : -0.5, open: 1 }));
    const from = b.verts.length, bead = trace(box(-0.05, -0.07, 0.05, 0.5), -0.08, -0.1, 0.08, 0.1, 0.01, 0.001);
    b.run(bead, [s * flat, -h, ridge], [s * flat, h, ridge], [1, 0, 0], [0, 0, 1], M.timber); b.run(trace(box(-1, -0.12, 0.09, 0.12), -0.05, -0.2, 0.2, 0.2, 0.01, 0.001), [s * x, -h, eaves], [s * x, h, eaves], [-s, 0, 0], [0, 0, 1], M.timber);
    for (let i = from; i < b.verts.length; i++) b.verts[i].layer = 1; // plain oak
  }
  return [[0, 0, ridge]];
}

/** The high vault of an arm. */
export function highVault(b: Builder, p: Plan): V3[] {
  const v = p.vault, heavy = p.style === 'norman', big = heavy ? rib(0.62, 0.34) : rib(0.34, 0.3), small = heavy ? rib(0.42, 0.28) : v.kind === 'four' ? rib(0.25, 0.25) : rib(0.2, 0.22), sides = { x0: true, x1: true };
  if (v.kind === 'timber') return ceiling(b, v.x, p.bay, v.along, v.ridge);
  if (v.kind === 'barrel' || v.kind === 'beams') throw new Error('made by ceilings.ts');
  if (v.kind === 'fan') return fan(b, -v.x, v.x, p.bay, v.spring, v.ridge, big, sides);
  return vault(b, -v.x, v.x, p.bay, v.spring, v.ridge, v.across, v.along, big, small, sides, v.ridgeRib, v.kind === 'four' ? 'none' : v.kind);
}
