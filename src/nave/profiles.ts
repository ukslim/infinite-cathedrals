/** Moulding profiles, by where they are used. The shapes are drawn as solids and traced: see `src/geometry/profile.ts`. */
import { box, both, circle, cut, join, trace, type Profile, type Shape } from '../geometry/profile';
import type { Style } from './history';

/** A roll standing on a corner with a hollow cut on either side of it. */
export const corner = (x: number, y: number, r: number): { add: Shape; take: Shape } => ({ add: circle(x - r * 0.72, y + r * 0.72, r), take: join(circle(x - r * 2.75, y + r * 0.35, r * 1.02), circle(x - r * 0.35, y + r * 2.75, r * 1.02)) });
/** How far the arcade's moulding reaches from its opening: past the outermost hollow, so that it ends flush with the wall. */
export const OUTER = 0.69;
/** Arch of several orders, seen in section: x across the wall, y away from the opening. */
export function orders(half: number, n: number, roll: number): Profile {
  const steps = Array.from({ length: n }, (_, i) => ({ x: half - (i * (half - 0.13)) / n, y: 0.44 - (i * 0.44) / (n - 1 || 1) }));
  let solid: Shape = box(-half, 0.44, half, 2);
  for (const s of steps) solid = join(solid, box(-s.x, s.y, s.x, 2));
  const c = steps.map((s, i) => corner(s.x, s.y, roll * (1 - 0.1 * i)));
  const last = steps[n - 1].x, soffit = circle(0, -0.03, 0.055);
  return trace(both(join(cut(solid, ...c.map((k) => k.take), ...(last > 0.16 ? [soffit] : [])), ...c.map((k) => k.add))), -half - 0.05, -0.1, half + 0.05, OUTER);
}
/** Rib hanging below the vault: keeled roll, hollows and a square back. */
export function rib(w: number, deep: number): Profile {
  const r = w * 0.27, keel: Shape = (x, y) => (Math.abs(x) * 0.72 + Math.abs(y + deep - r) * 0.72) - r * 0.93;
  return trace(both(join(cut(join(box(-w / 2, -deep * 0.52, w / 2, 1), box(-w * 0.2, -deep * 0.85, w * 0.2, 0)), circle(w * 0.43, -deep * 0.63, w * 0.21)), circle(0, -deep + r, r), keel, circle(w * 0.4, -deep * 0.3, w * 0.12))), -w, -deep - 0.05, w, 0.04, 0.004, 0.0004);
}
/** String course: x stands out from the wall, y is height. */
export const string = trace(cut(join(box(-1, -0.05, 0.1, 0.045), circle(0.088, 0.0, 0.052), circle(0.02, -0.075, 0.03)), circle(0.075, -0.075, 0.034), (x, y) => (1.25 - x * 0.5 - y) * 0.9 - 1.14), -0.001, -0.14, 0.2, 0.12, 0.004, 0.0004);
/** Side of a window: splayed, with a roll at the inner edge. x goes outwards through the wall. */
export const splay = (deep: number, wide: number): Profile => trace(join(cut((x, y) => Math.max((wide * (1 - x / deep) - y) * 0.86, -x), circle(0.105, wide - 0.012, 0.045), circle(-0.008, wide + 0.088, 0.034)), circle(0.034, wide + 0.012, 0.045)), -0.06, -0.02, deep, wide + 0.12, 0.005, 0.0005);
export const triforiumSide = trace(join(cut(box(0, 0, 2, 2), circle(0.125, 0.0, 0.045), circle(0.0, 0.125, 0.045)), cut(circle(0.045, 0.045, 0.05)), box(0.2, -0.05, 0.36, 2), circle(0.2, -0.02, 0.04)), -0.06, -0.12, 0.6, 0.2, 0.005, 0.0005);
/** Mullion and tracery bar: x along the window, y through it. */
export const bar = trace(both(join(box(-0.04, -0.1, 0.04, 0.09), circle(0, -0.1, 0.045), (x, y) => (Math.abs(x) + Math.abs(y) * 0.55 - 0.085) * 0.85)), -0.12, -0.2, 0.12, 0.2, 0.004, 0.0004);
/** The big moulded slab over a pier; x is radius measured from its rim. */
const slabShape = (R: number, h: number): Shape => join(cut(box(-1, h * 0.52, R - 0.028, h), circle(R - 0.01, h * 0.5, 0.012)), circle(R - 0.034, h * 0.76, 0.034), cut(box(-1, 0.0, R - 0.05, h), circle(R - 0.03, h * 0.37, 0.034)), circle(R - 0.075, h * 0.14, 0.019));
export const slab = (R: number, h: number) => trace(slabShape(R, h), 0.02, -0.03, R + 0.05, h + 0.02, 0.004, 0.0004);
/** Water-holding base: two rolls with a deep channel between. */
export const base = (r: number, k: number) => trace(join(box(-1, -0.1, r + 0.004, 1), circle(r + 0.03 * k, 0.245 * k, 0.026 * k), cut(box(-1, -0.1, r + 0.075 * k, 0.2 * k), circle(r + 0.088 * k, 0.178 * k, 0.045 * k)), circle(r + 0.105 * k, 0.062 * k, 0.05 * k), box(-1, -0.2, r + 0.1 * k, 0.1 * k)), 0.01, 0.0, r + 0.3 * k, 0.36 * k, 0.004, 0.0004);
export const ring = (r: number) => trace(join(box(-1, -1, r, 1), circle(r + 0.012, 0, 0.026), circle(r, 0.034, 0.013), circle(r, -0.034, 0.013)), 0.001, -0.07, r + 0.1, 0.07, 0.003, 0.0003);
/** Turn a profile that was drawn along the wall into one that is swept round an opening: x goes through the wall, y away from the opening. */
export const across = (p: Profile): Profile => p.map((run) => run.map((q) => ({ ...q, p: [q.p[1], q.p[0]] as [number, number], n: [q.n[1], q.n[0]] as [number, number] })));
/** The bar of a window's stonework, ready to be bent into tracery, and a thinner one for the cusps within it. */
export const TRACERY = across(bar);
const cusp: Shape = both(join(box(-0.016, -0.06, 0.016, 0.06), circle(0, -0.06, 0.02), (x, y) => (Math.abs(x) + Math.abs(y) * 0.5 - 0.045) * 0.88));
export const CUSP = across(trace(cusp, -0.07, -0.13, 0.07, 0.13, 0.003, 0.0004));
/** The same with fewer points, for mouldings that are drawn small. It leaves out the back, which is in the wall. */
export const SLIM = across(trace(cusp, -0.07, -0.13, 0.07, 0.04, 0.003, 0.0016));
/** A small moulding round a shallow opening. */
export const EDGE = trace(join(cut(box(0, 0, 0.3, 1), circle(0.075, 0.0, 0.03), circle(0, 0.075, 0.03)), circle(0.03, 0.03, 0.034)), -0.03, -0.03, 0.17, 0.09, 0.003, 0.0004);

/** Round arch: two square steps, each with a fat roll on its corner, and another along the soffit. */
function normanOrders(half: number): Profile {
  const inner = half * 0.56, r = 0.085, on = (x: number, y: number) => ({ take: join(circle(x - 2.35 * r, y - 0.012, r * 0.5), circle(x + 0.012, y + 2.35 * r, r * 0.5)), add: circle(x - r * 0.9, y + r * 0.9, r) }), a = on(half, 0.4), b = on(inner, 0.0);
  return trace(both(join(cut(join(box(-half, 0.4, half, 2), box(-inner, 0, inner, 2)), a.take, b.take), a.add, b.add, circle(0, 0.0, 0.1))), -half - 0.05, -0.13, half + 0.05, OUTER);
}
/** Perpendicular arch: broad shallow waves either side of one deep hollow, so that it looks folded, not carved. */
function waves(half: number): Profile {
  const face: Shape = (x, y) => Math.max(Math.abs(x) - half, (0.5 * (Math.abs(x) - 0.13) - (half - 0.13) * y) / Math.hypot(0.5, half - 0.13), -y), k = half * 0.6;
  return trace(both(join(cut(face, circle(k, 0.5 * ((k - 0.13) / (half - 0.13)) - 0.05, 0.125)), circle(half * 0.33, 0.075, 0.05), circle(half * 0.86, 0.4, 0.05), circle(0, 0.03, 0.09))), -half - 0.05, -0.1, half + 0.05, OUTER);
}
/** The moulding of a great arch or an arcade, in each style. */
export const archOf = (style: Style, half: number, n: number, roll = 0.055): Profile => (style === 'norman' ? normanOrders(half) : style === 'perp' ? waves(half) : orders(half, n, style === 'decorated' ? roll * 0.78 : roll));
