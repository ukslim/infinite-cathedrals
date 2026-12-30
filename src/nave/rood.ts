/** The gilded cross that the Victorians put where the Rood had been. No figures; everything else about it varies: the shape of its arms, how they end, what lies behind the middle, and whether it is painted. */
import type { V3 } from '../capital';
import { Builder, lerp, M, unit, type Material } from '../geometry/mesh';
import type { Rng } from '../rng';
import { crocket } from './tabernacle';

type P2 = [number, number];
/** Which way an arm points, seen from the nave: x is to the right. */
const ARMS: P2[] = [[0, 1], [1, 0], [0, -1], [-1, 0]];
export type End = 'trefoil' | 'quatrefoil' | 'lily' | 'disc' | 'plain';
export interface Design { high: number; reach: number; cross: number; /** Half the width of an arm at the middle, its waist and its end. */ arm: [number, number, number]; end: End; middle: 'foils' | 'rays' | 'boss' | 'lozenge'; ring: 'none' | 'thin' | 'broad' | 'beads'; leaves: boolean; painted: -1 | 0 | 1 | 2}
export function designOf(g: Rng): Design {
  const shape = g.pick(['straight', 'straight', 'flared', 'waisted'] as const), w = g.range(0.045, 0.065), high = g.range(2.55, 2.85), painted = g.pick([-1, 0, 0, 1, 1, 2] as const), ring = g.pick(['none', 'thin', 'broad', 'beads'] as const);
  return { high, reach: g.range(0.62, 0.8), cross: g.range(0.62, 0.68), arm: shape === 'straight' ? [w, w, w] : shape === 'flared' ? [w * 0.8, w * 1.1, w * 2.1] : [w * 1.5, w * 0.8, w * 1.4], end: shape === 'flared' ? g.pick(['plain', 'disc', 'trefoil', 'lily'] as const) : g.pick(['trefoil', 'quatrefoil', 'lily', 'lily', 'disc'] as const), middle: ring === 'none' ? g.pick(['rays', 'rays', 'lozenge', 'foils'] as const) : g.pick(['foils', 'boss', 'lozenge'] as const), ring, leaves: shape !== 'flared' && g.chance(0.45), painted };
}

export function gildedCross(b: Builder, g: Rng, [x0, y0, z0]: V3) {
  const d = designOf(g), mid = z0 + d.high * d.cross, T = 0.042, put = (u: number, v: number, out: number): V3 => [x0 + u, y0 + out, mid + v];
  /** A flat piece with a softened edge, the same on both faces: `at(i, j)` gives its outline from one side (j = 0) to the other (j = 1). */
  const slab = (steps: number, at: (t: number) => [P2, P2], thick: number, m: Material, layer?: number) => {
    const pts = Array.from({ length: steps + 1 }, (_, i) => at(i / steps)), bevel = 0.012, inset = ([p, q]: [P2, P2], e: number): P2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = Math.min(0.45, bevel / l); return [lerp(p[0], q[0], e ? 1 - k : k), lerp(p[1], q[1], e ? 1 - k : k)]; };
    for (const s of [-1, 1]) {
      // Metal is beaten into a low ridge, which catches the light; paint lies flat.
      const flat = m === M.limned, C = flat ? 1 : 4; b.grid(steps + 1, C + 1, m, (i, j) => { const e = j / C, a = inset(pts[i], 0), c = inset(pts[i], 1), w = Math.hypot(c[0] - a[0], c[1] - a[1]), h = flat ? 0 : Math.min(0.022, w * 0.2) * (1 - Math.abs(2 * e - 1)), tilt = flat ? 0 : (e < 0.5 ? -1 : e > 0.5 ? 1 : 0) * 0.42; return { p: put(lerp(a[0], c[0], e), lerp(a[1], c[1], e), s * (thick + h)), n: unit([((c[0] - a[0]) / (w || 1)) * tilt, s, ((c[1] - a[1]) / (w || 1)) * tilt]), u: 0, v: 0, open: 1, layer }; });
      for (const e of [0, 1]) b.grid(steps + 1, 3, m === M.limned ? M.brass : m, (i, j) => { const o = pts[i][e], q = inset(pts[i], e), wide = Math.hypot(o[0] - q[0], o[1] - q[1]), away = [(o[0] - q[0]) / wide, 0, (o[1] - q[1]) / wide]; const p = j === 0 ? put(q[0], q[1], s * thick) : put(o[0], o[1], j === 1 ? s * (thick - bevel) : 0); return { p, n: wide < 1e-6 ? [0, s, 0] : unit([away[0], j === 0 ? s * 1.2 : j === 1 ? s * 0.5 : 0, away[2]]), u: 0, v: 0, open: 1 }; });
    }
  };
  const disc = (c: P2, outline: (a: number) => number, dome: number, m: Material = M.brass, n = 48, layer?: number) => { for (const s of [-1, 1]) b.grid(7, n + 1, m, (i, j) => { const q = i / 6, a = (j / n) * 2 * Math.PI, r = outline(a) * q; return { p: put(c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), s * (dome * Math.sqrt(Math.max(0, 1 - q ** 4)))), n: unit([Math.cos(a) * q ** 3, s * 0.8, Math.sin(a) * q ** 3]), u: 0, v: 0, open: 1, layer }; }); };
  const loop = (r: number, thick: number, deep: number) => b.grid(65, 9, M.brass, (i, j) => { const a = (j / 8) * 2 * Math.PI, f = ((i % 64) / 64) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), n: V3 = [Math.cos(f) * c, s, Math.sin(f) * c]; return { p: put(Math.cos(f) * (r + c * thick), Math.sin(f) * (r + c * thick), s * deep), n: unit([n[0] / thick, n[1] / deep, n[2] / thick]), u: 0, v: 0, open: 1 }; });
  ARMS.forEach(([ux, uz], k) => {
    const long = k === 0 ? d.high * (1 - d.cross) : k === 2 ? d.high * d.cross : d.reach, side: P2 = [uz, -ux], wide = (t: number) => { const [a, c, e] = d.arm, far = Math.min(1, (t * long) / d.reach); return far < 0.5 ? lerp(a, c, Math.sin(far * Math.PI)) : lerp(c, k === 2 ? c : e, (2 * far - 1) ** 2); }, at = (t: number, w: number): P2 => [ux * t * long + side[0] * w, uz * t * long + side[1] * w];
    slab(14, (t) => [at(t, -wide(t)), at(t, wide(t))], T + k * 0.0005, M.brass);
    if (d.painted >= 0) slab(10, (t) => { const u = lerp(0.12, 0.93, t); return [at(u, -wide(u) * 0.55), at(u, wide(u) * 0.55)]; }, T + 0.024, M.limned, 4 + d.painted);
    if (d.leaves) for (const s of [-1, 1]) { const n = Math.round(long / 0.19); for (let i = 1; i < n; i++) { const t = (i + 0.15) / n, p = at(t, s * wide(t)); if (t * long < (d.ring === 'none' ? 0.18 : 0.44) || (k === 2 && t > 0.9)) continue; crocket(b, put(p[0], p[1], 0), [side[0] * s, 0, side[1] * s], k === 2 ? [0, 0, 1] : [ux, 0, uz], 0.075, M.brass, 9); } }
    if (k === 2) { // the foot: two steps
      b.block([x0 - 0.16, y0 - 0.09, z0], [x0 + 0.16, y0 + 0.09, z0 + 0.12], M.brass); b.block([x0 - 0.105, y0 - 0.068, z0 + 0.12], [x0 + 0.105, y0 + 0.068, z0 + 0.21], M.brass); return;
    }
    const tip = at(1, 0), turn = Math.atan2(uz, ux), foils = (n: number, r: number) => (a: number) => r * (0.58 + 0.42 * Math.abs(Math.cos(((a - turn) * n) / 2)) ** 0.6);
    if (d.end === 'trefoil') disc(tip, foils(3, 0.14), 0.07); if (d.end === 'quatrefoil') disc(tip, foils(4, 0.14), 0.07);
    if (d.end === 'disc') { disc(tip, () => 0.115, 0.06); disc(tip, () => 0.05, 0.085, d.painted >= 0 ? M.limned : M.brass, 24, 4 + ((Math.max(0, d.painted) + 1) % 3)); }
    if (d.end === 'lily') { const out: V3 = [ux, 0, uz]; for (const s of [-1, 1]) { const sd: V3 = [side[0] * s, 0, side[1] * s]; crocket(b, put(tip[0] + sd[0] * 0.02, tip[1] + sd[2] * 0.02, 0), sd, out, 0.17, M.brass, 14); } disc(at(1 + 0.1 / long, 0), (a) => 0.055 + 0.075 * Math.abs(Math.cos(a - turn)) ** 3, 0.045); }
  });
  // Behind and before the middle.
  if (d.ring === 'thin') loop(0.36, 0.022, 0.03); if (d.ring === 'broad') { loop(0.3, 0.018, 0.034); loop(0.43, 0.018, 0.034); slab(64, (t) => { const a = t * 2 * Math.PI; return [[Math.cos(a) * 0.3, Math.sin(a) * 0.3], [Math.cos(a) * 0.43, Math.sin(a) * 0.43]]; }, 0.016, d.painted >= 0 ? M.limned : M.brass, d.painted >= 0 ? 4 + ((d.painted + 1) % 3) : undefined); }
  if (d.ring === 'beads') { loop(0.35, 0.014, 0.022); for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * 2 * Math.PI; disc([Math.cos(a) * 0.35, Math.sin(a) * 0.35], () => 0.03, 0.034, M.brass, 12); } }
  if (d.middle === 'rays') for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * 2 * Math.PI, far = i % 2 ? 0.44 : 0.32, w = 0.024; if (Math.min(...ARMS.map(([x, z]) => Math.hypot(Math.cos(a) - x, Math.sin(a) - z))) < 0.12) continue; slab(2, (t) => { const r = lerp(0.05, far, t), h = w * (1 - t) + 0.003; return [[Math.cos(a) * r - Math.sin(a) * h, Math.sin(a) * r + Math.cos(a) * h], [Math.cos(a) * r + Math.sin(a) * h, Math.sin(a) * r - Math.cos(a) * h]]; }, 0.018, M.brass); }
  if (d.middle === 'lozenge') { slab(8, (t) => { const h = 0.16 * (1 - Math.abs(2 * t - 1)); return [[-h, 0.32 * (t - 0.5)], [h, 0.32 * (t - 0.5)]]; }, 0.058, M.brass); disc([0, 0], () => 0.06, 0.08, M.brass, 24); }
  else disc([0, 0], (a) => (d.middle === 'foils' ? 0.15 * (0.58 + 0.42 * Math.abs(Math.cos(2 * a + Math.PI / 2)) ** 0.6) : 0.1), 0.082);
}
