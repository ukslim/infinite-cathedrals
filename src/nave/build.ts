/** Builds the stone of one bay, and lists the places where carving goes. */
import type { V3 } from '../capital';
import { box, both, circle, cut, join, trace, type Profile, type Shape } from '../geometry/profile';
import { Builder, cross, dot, lerp, M, mix, sub, unit, type Material } from '../geometry/mesh';
import type { Plan } from './plan';

export interface Site { address: string; kind: 'capital' | 'boss'; at: V3; yaw: number; scale: number; marble: boolean; /** Centre and radius of the pier behind, in the capital's own frame; radius 0 for none. */ core: [number, number, number]; slab: number }

// ---- profiles

/** A roll standing on a corner with a hollow cut on either side of it. */
const corner = (x: number, y: number, r: number): { add: Shape; take: Shape } => ({ add: circle(x - r * 0.72, y + r * 0.72, r), take: join(circle(x - r * 2.75, y + r * 0.35, r * 1.02), circle(x - r * 0.35, y + r * 2.75, r * 1.02)) });
/** How far the arcade's moulding reaches from its opening: past the outermost hollow, so that it ends flush with the wall. */
export const OUTER = 0.69;
/** Arch of several orders, seen in section: x across the wall, y away from the opening. */
function orders(half: number, n: number, roll: number): Profile {
  const steps = Array.from({ length: n }, (_, i) => ({ x: half - (i * (half - 0.13)) / n, y: 0.44 - (i * 0.44) / (n - 1 || 1) }));
  let solid: Shape = box(-half, 0.44, half, 2);
  for (const s of steps) solid = join(solid, box(-s.x, s.y, s.x, 2));
  const c = steps.map((s, i) => corner(s.x, s.y, roll * (1 - 0.1 * i)));
  const last = steps[n - 1].x, soffit = circle(0, -0.03, 0.055);
  return trace(both(join(cut(solid, ...c.map((k) => k.take), ...(last > 0.16 ? [soffit] : [])), ...c.map((k) => k.add))), -half - 0.05, -0.1, half + 0.05, OUTER);
}
/** Rib hanging below the vault: keeled roll, hollows and a square back. */
function rib(w: number, deep: number): Profile {
  const r = w * 0.27, keel: Shape = (x, y) => (Math.abs(x) * 0.72 + Math.abs(y + deep - r) * 0.72) - r * 0.93;
  return trace(both(join(cut(join(box(-w / 2, -deep * 0.52, w / 2, 1), box(-w * 0.2, -deep * 0.85, w * 0.2, 0)), circle(w * 0.43, -deep * 0.63, w * 0.21)), circle(0, -deep + r, r), keel, circle(w * 0.4, -deep * 0.3, w * 0.12))), -w, -deep - 0.05, w, 0.04, 0.004, 0.0004);
}
/** String course: x stands out from the wall, y is height. */
const string = trace(cut(join(box(-1, -0.05, 0.1, 0.045), circle(0.088, 0.0, 0.052), circle(0.02, -0.075, 0.03)), circle(0.075, -0.075, 0.034), (x, y) => (1.25 - x * 0.5 - y) * 0.9 - 1.14), -0.001, -0.14, 0.2, 0.12, 0.004, 0.0004);
/** Side of a window: splayed, with a roll at the inner edge. x goes outwards through the wall. */
const splay = (deep: number, wide: number): Profile => trace(join(cut((x, y) => Math.max((wide * (1 - x / deep) - y) * 0.86, -x), circle(0.105, wide - 0.012, 0.045), circle(-0.008, wide + 0.088, 0.034)), circle(0.034, wide + 0.012, 0.045)), -0.06, -0.02, deep, wide + 0.12, 0.005, 0.0005);
const triforiumSide = trace(join(cut(box(0, 0, 2, 2), circle(0.125, 0.0, 0.045), circle(0.0, 0.125, 0.045)), cut(circle(0.045, 0.045, 0.05)), box(0.2, -0.05, 0.36, 2), circle(0.2, -0.02, 0.04)), -0.06, -0.12, 0.6, 0.2, 0.005, 0.0005);
/** Mullion and tracery bar. */
const bar = trace(both(join(box(-0.04, -0.1, 0.04, 0.09), circle(0, -0.1, 0.045), (x, y) => (Math.abs(x) + Math.abs(y) * 0.55 - 0.085) * 0.85)), -0.12, -0.2, 0.12, 0.2, 0.004, 0.0004);
/** The big moulded slab over a pier; x is radius measured from its rim. */
const slabShape = (R: number, h: number): Shape => join(cut(box(-1, h * 0.52, R - 0.028, h), circle(R - 0.01, h * 0.5, 0.012)), circle(R - 0.034, h * 0.76, 0.034), cut(box(-1, 0.0, R - 0.05, h), circle(R - 0.03, h * 0.37, 0.034)), circle(R - 0.075, h * 0.14, 0.019));
const slab = (R: number, h: number) => trace(slabShape(R, h), 0.02, -0.03, R + 0.05, h + 0.02, 0.004, 0.0004);
/** Water-holding base: two rolls with a deep channel between. */
const base = (r: number, k: number) => trace(join(box(-1, -0.1, r + 0.004, 1), circle(r + 0.03 * k, 0.245 * k, 0.026 * k), cut(box(-1, -0.1, r + 0.075 * k, 0.2 * k), circle(r + 0.088 * k, 0.178 * k, 0.045 * k)), circle(r + 0.105 * k, 0.062 * k, 0.05 * k), box(-1, -0.2, r + 0.1 * k, 0.1 * k)), 0.01, 0.0, r + 0.3 * k, 0.36 * k, 0.004, 0.0004);
const ring = (r: number) => trace(join(box(-1, -1, r, 1), circle(r + 0.012, 0, 0.026), circle(r, 0.034, 0.013), circle(r, -0.034, 0.013)), 0.001, -0.07, r + 0.1, 0.07, 0.003, 0.0003);

// ---- vaults

interface Curve { at: (t: number) => V3; up: (t: number) => V3; length: number }
/** An arc in the upright plane over the line from s to e, level with its centre at the springing (the "chord" method, see research/03). */
function arcOf(s: V3, e: V3): Curve {
  const dx = e[0] - s[0], dy = e[1] - s[1], a = Math.hypot(dx, dy), b = e[2] - s[2], r = (a * a + b * b) / (2 * a), end = Math.atan2(b, r - a), d: V3 = [dx / a, dy / a, 0];
  const at = (t: number): V3 => { const g = t * end, q = r - r * Math.cos(g); return [s[0] + d[0] * q, s[1] + d[1] * q, s[2] + r * Math.sin(g)]; };
  return { at, up: (t) => { const g = t * end; return [-d[0] * Math.cos(g), -d[1] * Math.cos(g), Math.sin(g)]; }, length: r * end };
}
/** Four-part vault over a rectangle: arches on the sides, two crossing diagonals, and webs between them. */
function vault(b: Builder, x0: number, x1: number, bay: number, spring: number, ridge: number, across: number, along: number, big: Profile, small: Profile, sides: { x0: boolean; x1: boolean }, ridgeRib = false) {
  const y0 = -bay / 2, y1 = bay / 2, cx = (x0 + x1) / 2, top: V3 = [cx, 0, ridge];
  const ribAlong = (c: Curve, p: Profile) => {
    const N = Math.ceil(c.length * 4), side = unit(cross(c.up(0), [0, 0, 1]));
    b.sweep(p, N, M.dressed, (i, q) => { const t = i / N, o = c.at(t), u = c.up(t); return { p: [0, 1, 2].map((k) => o[k] + side[k] * q.p[0] + u[k] * q.p[1]) as V3, n: unit([0, 1, 2].map((k) => side[k] * q.n[0] + u[k] * q.n[1]) as V3), u: t * c.length }; });
  };
  const web = (A: Curve, B: Curve) => {
    const N = 36, K = 10, middle: V3 = [cx, 0, spring + (ridge - spring) * 0.3];
    // Straight up at the ridge, so that the two sides still meet there.
    const bulge = 0.035 * (B.length + A.length) * 0.5;
    const f = (t: number, s: number): V3 => { const p = mix(A.at(t), B.at(t), s), g = Math.max(0, t * 2 - 1), u = unit(mix(unit(mix(A.up(t), B.up(t), s)), [0, 0, 1], g * g * (3 - 2 * g))), k = bulge * 4 * s * (1 - s) * Math.sin(Math.PI * 0.5 * Math.min(1, t * 2)); return [p[0] + u[0] * k, p[1] + u[1] * k, p[2] + u[2] * k]; };
    b.grid(N + 1, K + 1, M.web, (i, j) => {
      const t = i / N, s = j / K, e = 1e-3, p = f(t, s), t0 = Math.max(0.02, Math.min(1 - e, t));
      let n = unit(cross(sub(f(t0 + e, s), f(t0 - e, s)), sub(f(t0, s + e), f(t0, s - e))));
      if (dot(n, sub(middle, p)) < 0) n = [-n[0], -n[1], -n[2]];
      return { p, n, u: (s - 0.5) * Math.hypot(...sub(A.at(t), B.at(t))), v: t * (A.length + B.length) * 0.5, open: 1 };
    });
  };
  // Along the crown, following the edge where two webs meet.
  if (ridgeRib) for (const s of [-1, 1]) {
    const N = 10, deep = 0.035 * (arcOf([x0, y1, spring], top).length + arcOf([x0, y1, spring], [cx, y1, across]).length) * 0.5;
    b.sweep(small, N, M.dressed, (i, q) => { const t = i / N; return { p: [cx + q.p[0], s * bay / 2 * (1 - t), lerp(across, ridge, t) + deep * 4 * t * (1 - t) + q.p[1]], n: [q.n[0], 0, q.n[1]], u: t * bay / 2 }; });
  }
  for (const y of [y0, y1]) for (const x of [x0, x1]) {
    const s: V3 = [x, y, spring], diagonal = arcOf(s, top), over = arcOf(s, [cx, y, across]), wall = arcOf(s, [x, 0, along]);
    ribAlong(diagonal, small);
    if (y === y1) ribAlong(over, big); // the next bay brings the other one
    if (x === x0 ? sides.x0 : sides.x1) ribAlong(wall, small);
    web(over, diagonal); web(diagonal, wall);
  }
}

// ---- the bay

export interface Bay { stone: Builder; /** Never drawn: roofs, and stand-ins for carving. Only for shadow and bounced light. */ blockers: Builder; sites: Site[]; glass: { aisle: { x: number; a: number; z0: number; z1: number }; clerestory: { x: number; a: number; z0: number; z1: number } } }

export function buildBay(p: Plan): Bay {
  const half = new Builder(), unseen = new Builder(), sites: Site[] = [], h = p.bay / 2, { x: px, ring: pr, scale: k } = p.pier;
  const shaftR = 0.09 * k, marble: Material = p.pier.marble ? M.marble : M.dressed, capTop = p.pier.capital + 0.262 * k;

  // Pier: a round core, shafts standing clear of it, and one slab over all.
  const foot = 0.34;
  const at: V3 = [px, h, 0];
  half.turn(trace((x, y) => Math.max(box(-1, -1, pr + 0.3, foot)(x, y), (x + y - (pr + 0.24 + foot)) * 0.707), 0.01, 0.0, pr + 0.4, foot + 0.02, 0.006), at, M.dressed, 0, 8);
  half.turn(base(p.pier.core, 1.1), [px, h, foot], M.dressed, 64);
  half.shaft([px, h, foot + 0.35], p.pier.core, p.pier.capital, M.ashlar, 64);
  half.turn(trace(join(box(-1, -1, p.pier.core, 0.0), circle(p.pier.core + 0.004, -0.03, 0.03), (x, y) => (x - p.pier.core - 0.06 * (Math.max(0, y) / 0.22) ** 2) * 0.9), 0.01, -0.08, p.pier.core + 0.2, 0.262 * k, 0.005), [px, h, p.pier.capital], M.dressed, 64);
  half.turn(slab(pr + 0.3, p.pier.top - capTop), [px, h, capTop], M.dressed, 96);
  const mid = (foot + p.pier.capital) / 2;
  half.turn(ring(p.pier.core), [px, h, mid], M.dressed, 64);
  for (let i = 0; i < p.pier.shafts; i++) {
    const a = ((i + 0.5) / p.pier.shafts) * 2 * Math.PI, c: V3 = [px + Math.cos(a) * pr, h + Math.sin(a) * pr, 0];
    half.turn(base(shaftR, 0.72), [c[0], c[1], foot], M.dressed, 32);
    half.shaft([c[0], c[1], foot + 0.2], shaftR, p.pier.capital - 0.015, marble);
    half.turn(ring(shaftR), [c[0], c[1], mid], marble, 32);
    sites.push({ address: `pier/capital ${i}`, kind: 'capital', at: [c[0], c[1], p.pier.capital], yaw: a, scale: k, marble: p.pier.marble, core: [-pr / k, 0, p.pier.core / k], slab: (pr + 0.3) / k });
  }
  // The foliage itself is not in the light volume: a plain cone stands in for it.
  unseen.turn([[{ p: [pr + 0.1, 0], n: [1, 0], open: 1, along: 0 }, { p: [pr + 0.15, 0.262 * k], n: [1, 0], open: 1, along: 1 }]], [px, h, p.pier.capital], M.blocker, 24);

  // Arcade and the wall over it.
  const arc = p.arcade, prof = orders(arc.depth, arc.orders, 0.055), z1 = p.strings[0], z2 = p.strings[1];
  half.arch(prof, arc, px, 1, 0);
  const hole = [{ y: 0, arch: arc, out: OUTER, sill: arc.spring }];
  half.wall(p.wall.nave, -1, -h, h, arc.spring, z1, hole);
  half.wall(p.wall.aisle, 1, -h, h, arc.spring, z1, hole);
  for (const z of [z1, z2]) half.run(string, [p.wall.nave, -h, z], [p.wall.nave, h, z], [-1, 0, 0], [0, 0, 1]);

  // Triforium: a row of lancets in front of a dark passage.
  const tri = p.triforium, step = p.bay / tri.count, holes = Array.from({ length: tri.count }, (_, i) => ({ y: (i + 0.5) * step - h, arch: tri.arch, out: 0.2, sill: tri.sill }));
  half.wall(p.wall.nave, -1, -h, h, z1, z2, holes);
  for (const q of holes) { half.arch(triforiumSide, tri.arch, p.wall.nave, 1, q.y, M.dressed, tri.sill); }
  half.rect([tri.back, -h, z1], [0, p.bay, 0], [0, 0, z2 - z1], [-1, 0, 0], M.ashlar);
  half.rect([p.wall.nave, -h, tri.sill], [tri.back - p.wall.nave, 0, 0], [0, p.bay, 0], [0, 0, 1], M.ashlar);
  half.rect([p.wall.nave, -h, z2], [tri.back - p.wall.nave, 0, 0], [0, p.bay, 0], [0, 0, -1], M.ashlar);
  half.wall(p.wall.nave + 0.6, 1, -h, h, tri.sill, z2, holes.map((q) => ({ ...q, out: 0 })));

  // Clerestory.
  const cl = p.clerestory, deep = cl.glass - p.wall.nave, wide = 0.13, lights = Array.from({ length: cl.lights }, (_, i) => (i - (cl.lights - 1) / 2) * cl.gap), tall = (i: number) => (cl.lights === 3 && i === 1 ? cl.taller : 0);
  const wallTop = p.vault.ridge + 0.2;
  const cHoles = lights.map((y, i) => ({ y, arch: { ...cl.arch, spring: cl.arch.spring + tall(i) }, out: wide + 0.12, sill: cl.sill }));
  half.wall(p.wall.nave, -1, -h, h, z2, wallTop, cHoles);
  for (const q of cHoles) {
    half.arch(splay(deep, wide), q.arch, p.wall.nave, 1, q.y, M.dressed, cl.sill);
    const w = q.arch.a + wide + 0.12;
    half.grid(2, 2, M.dressed, (i, j) => ({ p: [i ? cl.glass + 0.02 : p.wall.nave, q.y + (j ? w : -w), cl.sill + (i ? 0.1 : -0.02)], n: unit([-0.2, 0, 1]), u: i, v: j, open: 0.8 }));
    unseen.wall(cl.glass + 0.03, 1, q.y - w, q.y + w, cl.sill - 0.1, q.arch.spring + 2.2, [{ y: q.y, arch: q.arch, out: 0.0, sill: cl.sill + 0.1 }], M.blocker);
  }

  // Vaulting shafts: three, on a corbel at the string, each with a capital.
  const vs = p.vault.spring, vk = 0.72, vcap = vs - 0.36, vx = p.wall.nave - 0.05;
  const cluster: [number, number][] = [[-0.12, 0], [0, -0.15], [0, 0.15]];
  cluster.forEach(([dx, dy], i) => {
    half.shaft([vx + dx, h + dy, z1 + 0.12], 0.09 * vk, vcap - 0.012, i ? M.dressed : marble);
    half.turn(ring(0.09 * vk), [vx + dx, h + dy, z2], M.dressed, 32);
    sites.push({ address: `vault shaft/capital ${i}`, kind: 'capital', at: [vx + dx, h + dy, vcap], yaw: i ? (i === 1 ? -Math.PI / 2 : Math.PI / 2) : Math.PI, scale: vk, marble: false, core: [0, 0, 0], slab: 0 });
  });
  half.turn(slab(0.36, 0.16), [vx - 0.03, h, vcap + 0.262 * vk], M.dressed, 48);
  half.turn(trace(join(circle(0.2, 0.1, 0.035), (x, y) => (x - 0.045 - 0.17 * Math.sqrt(Math.max(0, (y + 0.42) / 0.5))) * 0.8, circle(0.0, -0.42, 0.06)), 0.001, -0.5, 0.4, 0.13, 0.004), [vx - 0.06, h, z1 + 0.02], M.dressed, 40);

  // Aisle: outer wall, window with two lights and a circle, responds, and its own vault.
  const ai = p.aisle, w = ai.window, aDeep = ai.glass - ai.outer, aWide = 0.36, headTop = Math.max(ai.along, ai.ridge) + 0.3;
  half.wall(ai.outer, -1, -h, h, 0, headTop, [{ y: 0, arch: w, out: aWide + 0.12, sill: ai.sill }]);
  half.arch(splay(aDeep, aWide), w, ai.outer, 1, 0, M.dressed, ai.sill);
  half.grid(2, 2, M.dressed, (i, j) => ({ p: [i ? ai.glass + 0.02 : ai.outer, (j ? 1 : -1) * (w.a + aWide + 0.12), ai.sill + (i ? 0.32 : -0.02)], n: unit([-0.55, 0, 1]), u: i, v: j, open: 0.9 }));
  half.run(string, [ai.outer, -h, ai.sill - 0.16], [ai.outer, h, ai.sill - 0.16], [-1, 0, 0], [0, 0, 1]);
  const sub2 = { a: w.a / 2 - 0.02, r: (w.a / 2) * (w.r / w.a), spring: w.spring - 0.12 };
  half.run(bar, [ai.glass, 0, ai.sill + 0.25], [ai.glass, 0, sub2.spring], [0, 1, 0], [1, 0, 0]);
  const turned = bar.map((run) => run.map((q) => ({ ...q, p: [q.p[1], q.p[0]] as [number, number], n: [q.n[1], q.n[0]] as [number, number] })));
  for (const s of [-1, 1]) half.arch(turned, sub2, ai.glass, 1, s * (w.a / 2), M.dressed);
  const eye = eyeOf(p);
  half.sweep(turned, 72, M.dressed, (i, q) => { const a = (i / 72) * 2 * Math.PI, r = eye.r + q.p[1]; return { p: [ai.glass + q.p[0], Math.cos(a) * r, eye.z + Math.sin(a) * r], n: [q.n[0], Math.cos(a) * q.n[1], Math.sin(a) * q.n[1]], u: a * eye.r }; });
  // A bench runs along the wall.
  half.rect([ai.outer - 0.42, -h, 0], [0, p.bay, 0], [0, 0, 0.44], [-1, 0, 0], M.ashlar);
  half.run(trace(join(box(-1, -0.03, 0.43, 0.03), circle(0.43, 0, 0.03)), 0.001, -0.06, 0.5, 0.05, 0.004), [ai.outer, -h, 0.45], [ai.outer, h, 0.45], [-1, 0, 0], [0, 0, 1]);

  ([[-0.14, 0], [0.02, -0.19], [0.02, 0.19]] as [number, number][]).forEach(([dx, dy], i) => {
    const c: V3 = [ai.outer - 0.06 + dx, h + dy, 0.48];
    half.turn(base(shaftR, 0.72), c, M.dressed, 32);
    half.shaft([c[0], c[1], 0.66], shaftR, p.pier.capital - 0.015, marble);
    sites.push({ address: `respond/capital ${i}`, kind: 'capital', at: [c[0], c[1], p.pier.capital], yaw: i ? (i === 1 ? -Math.PI / 2 : Math.PI / 2) : Math.PI, scale: k, marble: p.pier.marble, core: [0, 0, 0], slab: 0 });
  });
  half.turn(slab(0.46, p.pier.top - capTop), [ai.outer - 0.06, h, capTop], M.dressed, 64);
  vault(half, ai.inner, ai.outer, p.bay, p.pier.top, ai.ridge, ai.across, ai.along, rib(0.26, 0.24), rib(0.2, 0.2), { x0: false, x1: true });
  sites.push({ address: 'aisle vault/boss', kind: 'boss', at: [(ai.inner + ai.outer) / 2, 0, ai.ridge - 0.2], yaw: 0, scale: 1.25, marble: false, core: [0, 0, 0], slab: 0 });

  // Roofs and outer walls, to keep the sun out.
  const roof = headTop, out = ai.glass + 0.06;
  unseen.rect([p.wall.aisle, -h, roof], [out - p.wall.aisle, 0, 0], [0, p.bay, 0], [0, 0, 1], M.blocker);
  unseen.wall(out, 1, -h, h, -0.2, roof, [{ y: 0, arch: w, out: 0, sill: ai.sill + 0.3 }], M.blocker);
  unseen.rect([p.wall.aisle + 0.02, -h, z1 - 0.2], [0, p.bay, 0], [0, 0, z2 - z1 + 0.6], [1, 0, 0], M.blocker);
  const cOut = cl.glass + 0.04;
  let from = -h;
  for (const q of cHoles) { const a = q.y - q.arch.a - wide - 0.12; if (a > from) unseen.rect([cOut, from, z2], [0, a - from, 0], [0, 0, wallTop - z2], [1, 0, 0], M.blocker); from = q.y + q.arch.a + wide + 0.12; unseen.rect([cOut, a, z2], [0, from - a, 0], [0, 0, cl.sill - z2], [1, 0, 0], M.blocker); unseen.rect([cOut, a, q.arch.spring + 2.1], [0, from - a, 0], [0, 0, wallTop - q.arch.spring - 2.1], [1, 0, 0], M.blocker); }
  if (from < h) unseen.rect([cOut, from, z2], [0, h - from, 0], [0, 0, wallTop - z2], [1, 0, 0], M.blocker);

  // Both sides, then what crosses the middle.
  const stone = new Builder(), blockers = new Builder(), all: Site[] = [];
  for (const [side, mirror] of [['south', false], ['north', true]] as const) {
    stone.append(half, mirror); blockers.append(unseen, mirror);
    for (const s of sites) all.push({ ...s, address: `${side}/${s.address}`, at: mirror ? [-s.at[0], s.at[1], s.at[2]] : s.at, yaw: mirror ? Math.PI - s.yaw : s.yaw });
  }
  vault(stone, -p.vault.x, p.vault.x, p.bay, vs, p.vault.ridge, p.vault.across, p.vault.along, rib(0.34, 0.3), rib(0.25, 0.25), { x0: true, x1: true }, p.vault.ridgeRib);
  all.push({ address: 'nave vault/boss', kind: 'boss', at: [0, 0, p.vault.ridge - 0.25], yaw: 0, scale: 1.9, marble: false, core: [0, 0, 0], slab: 0 });
  stone.grid(27, 6, M.floor, (i, j) => { const x = lerp(-ai.outer - 0.1, ai.outer + 0.1, i / 26), y = lerp(-h, h, j / 5); return { p: [x, y, 0], n: [0, 0, 1], u: x, v: y, open: 1 }; });
  blockers.rect([-6, -h, wallTop], [12, 0, 0], [0, p.bay, 0], [0, 0, 1], M.blocker);
  return { stone, blockers, sites: all, glass: {
    aisle: { x: ai.glass, a: w.a, z0: ai.sill + 0.2, z1: w.spring + Math.sqrt(w.r ** 2 - (w.r - w.a) ** 2) },
    clerestory: { x: cl.glass, a: h, z0: cl.sill, z1: cl.sill + 5 },
  } };
}
/** The wall that closes each end of the nave, at y = 0 and facing +y: three tall lancets over a blind arcade. */
export function buildEnd(p: Plan): { stone: Builder; /** Middle, half-width, bottom and top of each light. */ lights: [number, number, number, number][] } {
  // Built facing -x like the side walls, then turned a quarter.
  const b = new Builder(), wide = 13, top = p.vault.ridge + 0.4, deep = 0.62, sill = 5.9, lights: [number, number, number, number][] = [];
  const holes = [-1, 0, 1].map((i) => ({ y: i * 2.62, arch: { a: 0.86, r: 2.35, spring: i ? 11.6 : 13.6 }, out: 0.36, sill }));
  for (const [x0, x1] of [[-wide, -p.pier.x], [p.pier.x, wide]]) b.wall(0, -1, x0, x1, 0, top, []);
  b.wall(0, -1, -p.pier.x, p.pier.x, sill - 0.3, top, holes);
  for (const h of holes) {
    b.arch(splay(deep, 0.24), h.arch, 0, 1, h.y, M.dressed, sill);
    const w = h.arch.a + 0.36;
    b.grid(2, 2, M.dressed, (i, j) => ({ p: [i ? deep + 0.02 : 0, h.y + (j ? w : -w), sill + (i ? 0.2 : -0.02)], n: unit([-0.35, 0, 1]), u: i, v: j, open: 0.9 }));
    lights.push([h.y, h.arch.a, sill + 0.15, h.arch.spring + Math.sqrt(h.arch.r ** 2 - (h.arch.r - h.arch.a) ** 2)]);
  }
  b.run(string, [0, -wide, sill - 0.3], [0, wide, sill - 0.3], [-1, 0, 0], [0, 0, 1]);
  // Blind arcade: shallow arches on the wall below.
  const n = 9, step = (2 * p.pier.x) / n, a = step / 2 - 0.09, niches = Array.from({ length: n }, (_, i) => ({ y: (i + 0.5) * step - p.pier.x, arch: { a, r: a * 1.9, spring: 3.3 }, out: 0.09, sill: 0.8 }));
  b.wall(0, -1, -p.pier.x, p.pier.x, 0, sill - 0.3, niches);
  const edge = trace(join(cut(box(0, 0, 0.3, 1), circle(0.075, 0.0, 0.03), circle(0, 0.075, 0.03)), circle(0.03, 0.03, 0.034)), -0.03, -0.03, 0.17, 0.09, 0.003, 0.0004);
  for (const q of niches) b.arch(edge, q.arch, 0, 1, q.y, M.dressed, 0.8);
  b.rect([0.16, -p.pier.x, 0.7], [0, 2 * p.pier.x, 0], [0, 0, 5], [-1, 0, 0], M.ashlar);
  b.rect([0, -p.pier.x, 0.8], [0.2, 0, 0], [0, 2 * p.pier.x, 0], [0, 0, 1], M.dressed);
  const turned = new Builder(), q = (v: V3): V3 => [v[1], -v[0], v[2]];
  b.verts.forEach((v, i) => turned.add({ ...v, p: q(v.p), n: q(v.n) }, b.mats[i])); turned.index = b.index;
  return { stone: turned, lights };
}
/** The circle that fills the head of the aisle window, touching the two lights below and the arch above. */
export function eyeOf(p: Plan) {
  const w = p.aisle.window, sr = (w.a / 2) * (w.r / w.a), spring = w.spring - 0.12, sa = w.a / 2 - 0.02;
  // Found by sliding a circle up the middle until its gap to the lights equals its gap to the arch.
  let lo = w.spring, hi = w.spring + Math.sqrt(w.r ** 2 - (w.r - w.a) ** 2), r = 0;
  for (let i = 0; i < 40; i++) {
    const z = (lo + hi) / 2, toArch = w.r - Math.hypot(w.r - w.a, z - w.spring), c = w.a / 2 + sr - sa, toLight = Math.hypot(c, z - spring) - sr;
    // The light's inner side is struck from a centre beyond the light, so its crown is the nearest point.
    const crown = Math.hypot(w.a / 2, z - (spring + Math.sqrt(sr ** 2 - (sr - sa) ** 2))), low = Math.min(crown, Math.abs(toLight) + 0.02);
    r = Math.min(toArch, low);
    if (low < toArch) lo = z; else hi = z;
  }
  return { z: (lo + hi) / 2, r: r - 0.03 };
}
