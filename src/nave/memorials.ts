/** Tombs that stand under the arcades. */
import type { V3 } from '../capital';
import { box, circle, cut, join, once, trace, type Profile } from '../geometry/profile';
import { Builder, cross, lerp, M, riseOf, sub, unit, type Material } from '../geometry/mesh';
import { noise } from '../noise';
import type { Rng } from '../rng';

/** Sweep a profile round a rectangle, mitred at the corners. Profile x is distance outwards, y is height. */
export function frame(b: Builder, profile: Profile, c: V3, hx: number, hy: number, m: Material, /** Longest stretch without a joint. */ step = Infinity) {
  for (const [nx, ny, half, off] of [[1, 0, hy, hx], [-1, 0, hy, hx], [0, 1, hx, hy], [0, -1, hx, hy]] as const) { const n = Math.max(1, Math.ceil((2 * half) / step)); b.sweep(profile, n, m, (i, q) => {
    const s = ((2 * i) / n - 1) * (half + q.p[0]), o = off + q.p[0];
    return { p: [c[0] + nx * o + ny * s, c[1] + ny * o + nx * s, c[2] + q.p[1]], n: [nx * q.n[0], ny * q.n[0], q.n[1]], u: 0 };
  }); }
}
/** Knocks, and centuries of settling: bites taken out of the edges of a chest, one corner a little lower than the rest. Moves what was built since `from`. */
function batter(b: Builder, g: Rng, from: number, at: V3, hx: number, hy: number, high: number, wear: number) {
  const tx = g.wobble(0.006) * wear, ty = g.wobble(0.004) * wear, drop = Math.abs(tx) * hx + Math.abs(ty) * hy, o = g.range(0, 90), ledges: [number, number][] = [[0.1, high + 0.13], [0.1, high + 0.02], [0.16, 0.12], [0, 0.3]];
  for (let i = from; i < b.verts.length; i++) {
    const { p } = b.verts[i], x = p[0] - at[0], y = p[1] - at[1], z = p[2];
    // How near the point is to an arris, and how big a bite there is here.
    let bite = 0; if (b.mats[i] !== M.painted) for (const [out, h] of ledges) { const e = [Math.abs(hx + out - Math.abs(x)), Math.abs(hy + out - Math.abs(y)), Math.abs(h - z)].sort((c, d) => c - d), near = Math.exp(-(((e[0] ** 2 + e[1] ** 2) / 0.045 ** 2))), corner = Math.exp(-((e[2] / 0.12) ** 2)), k = noise(x * 13 + o, y * 13, h * 40) + 0.5 * noise(x * 31, y * 31 + o, z * 31) + corner * 0.55; bite = Math.max(bite, near * Math.max(0, k - 0.42) * 0.05 * wear * (1 + corner)); }
    const l = Math.hypot(x * 0.4, y * 0.4, 0.3) || 1; p[0] -= (Math.sign(x) * Math.min(1, Math.abs(x) / hx) * bite) / 1.2; p[1] -= (Math.sign(y) * Math.min(1, Math.abs(y) / hy) * bite) / 1.2; p[2] -= (z > high * 0.5 ? bite * 0.7 : 0) * Math.min(1, 0.6 / l) + (drop + x * tx + y * ty) * Math.min(1, z / 0.05);
  }
}

/** Half the width of a shield at a share of the way down it, 1 at the top: straight sides, then two arcs that meet in a point. Its height is 2.53 times half its width. */
export const heater = (v: number) => { const high = 2.53, from = 0.3, drop = (1 - from) * high, r = (drop * drop + 1) / 2; return v <= from ? 1 : Math.max(0, Math.sqrt(Math.max(0, r * r - ((v - from) * high) ** 2)) - (r - 1)); };
export interface Box { lo: V3; hi: V3 }

const PLINTH = once(() => trace(join(box(-1, -1, 0.16, 0.12), cut(box(-1, -1, 0.1, 0.24), circle(0.115, 0.235, 0.05)), circle(0.045, 0.225, 0.022), box(-1, -1, 0.0, 0.3)), -0.02, 0, 0.3, 0.29, 0.004, 0.0004)), LID = once(() => trace(join(cut(box(-9, 0.0, 0.1, 0.13), circle(0.105, 0.004, 0.055)), circle(0.032, 0.006, 0.014)), -0.05, -0.02, 0.2, 0.15, 0.003, 0.0003)),
  RIM = once(() => trace(join(cut(box(0.0, 0.0, 0.035, 0.2), circle(0.0, 0.0, 0.02)), circle(0.006, 0.03, 0.012)), -0.03, -0.01, 0.034, 0.05, 0.002, 0.0003)), STEP = once(() => trace(join(box(-1, -1, 0.07, 0.15), circle(0.07, 0.115, 0.03)), -0.06, 0, 0.12, 0.17, 0.004, 0.0004));

/** Height of the bottom of a chest's panels. */
export const SILL = 0.33;
/** A chest with sunk panels, each holding a painted shield. `coats` are the pictures of the arms. */
export function chestTomb(b: Builder, g: Rng, at: V3, coats: number[], wear = 0): Box {
  const from = b.verts.length, was = b.wear; b.wear = wear;
  const hx = g.range(0.36, 0.46), hy = g.range(0.92, 1.06), high = g.range(0.78, 0.98), body: Material = g.pick([M.dressed, M.dressed, M.alabaster]), top: Material = g.pick([M.marble, M.marble, M.alabaster]), along = g.int(3, 6);
  frame(b, PLINTH(), at, hx, hy, body, 0.05);
  frame(b, LID(), [at[0], at[1], high], hx, hy, top, 0.035);
  b.grid(20, 46, top, (i, j) => ({ p: [at[0] + ((2 * i) / 19 - 1) * (hx + 0.1), at[1] + ((2 * j) / 45 - 1) * (hy + 0.1), high + 0.1295], n: [0, 0, 1], u: 0, v: 0, open: 1 }));
  // Sides: sunk panels with pointed heads, each with a shield.
  const side = (across: number, least: number, axis: 'x' | 'y', face: number, dir: number) => {
    // As many panels as it takes for an arch to spring above the sill and still end under the lid.
    const z0 = SILL, room = high - 0.03, wide = (n: number) => across / n - 0.045, rise = (n: number) => riseOf(wide(n) + 0.05, wide(n) * 1.75 + 0.05);
    let n = least; while (room - rise(n) < z0 + 0.05) n++;
    const step = (2 * across) / n, a = wide(n), r = a * 1.75, arch = { a, r, spring: Math.min(0.3 + (high - 0.36) * 0.5, room - rise(n)) };
    for (let i = 0; i < n; i++) {
      const mid = (axis === 'y' ? at[1] : at[0]) - across + (i + 0.5) * step, put = (depth: number, s: number, z: number): V3 => (axis === 'y' ? [face - dir * depth, mid + s, z] : [mid + s, face - dir * depth, z]), nn: V3 = axis === 'y' ? [dir, 0, 0] : [0, dir, 0];
      b.arch(RIM(), arch, face, -dir, mid, body, z0, axis);
      // Face of the chest round the panel, and the back of the panel.
      // It laps a little way over the moulding, so that no crack is left.
      const lap = 0.045, inside = (s: number) => arch.spring + riseTo(arch.a + lap, arch.r + lap, s), N = 32;
      b.grid(N + 1, 2, body, (k, j) => { const s = -step / 2 + (step * k) / N, z = j ? high : Math.abs(s) < arch.a + lap ? Math.min(high, inside(s)) : z0; return { p: put(0, s, z), n: nn, u: 0, v: z, open: 1 }; });
      for (const e of [-1, 1]) b.grid(2, 2, body, (k, j) => ({ p: put(0, e * (arch.a + lap + (k ? step / 2 - arch.a - lap : 0)), j ? arch.spring : 0.28), n: nn, u: 0, v: 0, open: 1 }));
      b.grid(2, 2, body, (k, j) => ({ p: put(0, (k ? 1 : -1) * step * 0.5, j ? z0 + 0.004 : 0.27), n: nn, u: 0, v: 0, open: 1 }));
      b.grid(2, 2, body, (k, j) => ({ p: put(0.034, (k ? 1 : -1) * (arch.a + 0.02), j ? high - 0.02 : z0 - 0.02), n: nn, u: 0, v: 0, open: 0.75 }));
      b.grid(2, 2, body, (k, j) => ({ p: put(j ? 0.04 : 0, (k ? 1 : -1) * step * 0.5, z0 + 0.003), n: [0, 0, 1], u: 0, v: 0, open: 0.8 })); // the sill
      // Shield, gently bowed, in the middle of the panel.
      const coat = coats[(i + (dir > 0 ? 0 : 1)) % coats.length], S = 22, w = Math.min(a * 0.62, 0.095), t = w * 2.53, crown = z0 + (arch.spring + riseOf(a, r) - z0) * 0.45 + t / 2;
      b.grid(S + 1, 9, M.painted, (k, j) => {
        const v = k / S, half = w * heater(v), s = (j / 4 - 1) * half, bow = 0.02 * (1 - (s / w) ** 2 * 0.8), edge = j === 0 || j === 8 || k === 0 || k === S;
        return { p: put(edge ? 0.034 : 0.026 - bow, s, crown - v * t), n: unit([nn[0] + (axis === 'y' ? 0 : (s / w) * 0.3), nn[1] + (axis === 'y' ? (s / w) * 0.3 : 0), 0.08 - v * 0.15]), u: 0.5 - (axis === 'y' ? dir : -dir) * (s / w) * 0.5, v, open: 0.95, layer: coat };
      });
    }
  };
  for (const d of [-1, 1]) { side(hy, along, 'y', at[0] + d * hx, d); side(hx, 2, 'x', at[1] + d * hy, d); }
  if (wear) batter(b, g, from, at, hx, hy, high, wear);
  b.wear = was;
  return { lo: [at[0] - hx - 0.1, at[1] - hy - 0.1, 0], hi: [at[0] + hx + 0.1, at[1] + hy + 0.1, high + 0.13] };
}
/** An older kind of stone: a low coffin lid, tapering to the foot, ridged like a roof, with a cross along it. */
export function copedStone(b: Builder, g: Rng, at: V3, wear = 0): Box {
  const was = b.wear; b.wear = wear;
  const head = g.range(0.36, 0.42), foot = head * 0.68, L = 0.98, z0 = 0.16, eave = 0.34, ridge = eave + g.range(0.1, 0.16), m: Material = g.pick([M.marble, M.dressed]), turn = 1;
  const half = (t: number) => lerp(foot, head, t), y = (t: number) => at[1] + turn * lerp(-L, L, t);
  for (const s of [-1, 1]) {
    const slope = unit([s * (ridge - eave), 0, head]);
    b.grid(9, 5, m, (i, j) => { const t = i / 8, q = j / 4; return { p: [at[0] + s * half(t) * q, y(t), lerp(ridge, eave, q)], n: slope, u: 0, v: 0, open: 1 }; });
    b.grid(2, 2, m, (i, j) => ({ p: [at[0] + s * half(i), y(i), j ? eave : z0], n: [s, 0, 0], u: 0, v: 0, open: 1 }));
    // The arms of the cross, lying on the slopes.
    b.grid(2, 5, m, (i, j) => { const q = (j / 4) * 0.72, t = 0.7 + (i - 0.5) * 0.06 * (1 + 0.8 * (j / 4) ** 3); return { p: [at[0] + s * half(0.7) * q, y(t), lerp(ridge, eave, q) + 0.022], n: slope, u: 0, v: 0, open: 1 }; });
    for (const e of [-1, 1]) b.grid(2, 5, m, (i, j) => { const q = (j / 4) * 0.72, t = 0.7 + e * 0.03 * (1 + 0.8 * (j / 4) ** 3); return { p: [at[0] + s * half(0.7) * q, y(t), lerp(ridge, eave, q) + (i ? 0.022 : -0.002)], n: [0, e, 0], u: 0, v: 0, open: 0.9 }; });
  }
  for (const t of [0, 1]) { const n: V3 = [0, t ? 1 : -1, 0]; b.grid(3, 2, m, (i, j) => ({ p: [at[0] + (i - 1) * half(t), y(t), j ? (i === 1 ? ridge : eave) : z0], n, u: 0, v: 0, open: 1 })); }
  const roll: V3[] = [[at[0], y(0) + 0.01, ridge + 0.004], [at[0], y(1) - 0.01, ridge + 0.004]]; tube(b, roll, () => 0.024, m, 12);
  frame(b, STEP(), at, head + 0.02, L + 0.02, M.dressed);
  b.rect([at[0] - head - 0.05, at[1] - L - 0.05, 0.151], [2 * head + 0.1, 0, 0], [0, 2 * L + 0.1, 0], [0, 0, 1], M.dressed);
  b.wear = was;
  return { lo: [at[0] - head - 0.1, at[1] - L - 0.1, 0], hi: [at[0] + head + 0.1, at[1] + L + 0.1, ridge] };
}
/** A round bar through some points, its radius given along the way (0 to 1). */
export function tube(b: Builder, pts: V3[], r: (t: number) => number, m: Material, around = 8) {
  const n = pts.length - 1;
  b.grid(n + 1, around + 1, m, (i, j) => {
    const p = pts[i], d = unit(sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)])), side = unit(Math.abs(d[2]) > 0.9 ? cross(d, [1, 0, 0]) : cross(d, [0, 0, 1])), up = cross(side, d), a = (j / around) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), q = r(i / n);
    const normal = unit([0, 1, 2].map((k) => side[k] * c + up[k] * s) as V3);
    return { p: [p[0] + normal[0] * q, p[1] + normal[1] * q, p[2] + normal[2] * q], n: normal, u: 0, v: 0, open: 1 };
  });
}
const riseTo = (a: number, r: number, s: number) => (Math.abs(s) >= a ? 0 : Math.min(riseOf(a, r), Math.sqrt(Math.max(0, r * r - (Math.abs(s) + r - a) ** 2))));

