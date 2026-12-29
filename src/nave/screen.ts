/**
 * The stone screen under the eastern arch of the crossing: a wall with a passage through it, a loft on top, niches either side of the doorway, and over it
 * all, in some buildings, a gilded cross where the Rood once stood. It is a piece of the building, not a furnishing, so the crossing's light knows about it.
 */
import type { V3 } from '../capital';
import { Builder, crownOf, fourCentred, heightAt, lerp, M, onArch, unit, type Arch } from '../geometry/mesh';
import { box, circle, cut, join, trace } from '../geometry/profile';
import { stream } from '../rng';
import type { Bay, Site } from './build';
import { NICHES } from './history';
import { heater, tube } from './memorials';
import { foiled, trefoil } from './parts';
import { SLIM, string } from './profiles';
import type { Plan } from './plan';
import { buttress, canopy, CANOPY, cresting, dress, flat, flower, follow, hollow, nodding, ogee, onWall, pedestal, scaled, vaultOver, wheel } from './tabernacle';

type P2 = [number, number];
/** Its faces, from the middle of the crossing; half its length, which ends inside the piers; heights of the cornice, the loft and the top of the parapet. */
export const SCREEN = { front: 4.42, back: 5.64, half: 4.74, cornice: 4.36, loft: 4.78, top: 5.52, /** Half the width of the passage. */ way: 0.8 };
const DEEP = SCREEN.back - SCREEN.front, { half: W, cornice, loft, top, way } = SCREEN;
/** How far from the middle its front shows before the piers of the crossing hide it. */
const SHOWS = { norman: 4.12, early: 4.05, decorated: 4.5, perp: 4.42 };

/** Moulding of the doorway: x into the wall, y away from the opening. */
const DOOR = (() => { const on = (x: number, y: number, r: number) => ({ add: circle(x + r * 0.8, y + r * 0.8, r), take: join(circle(x + r * 2.7, y + r * 0.1, r * 0.95), circle(x + r * 0.1, y + r * 2.7, r * 0.95)) }), a = on(0.0, 0.36, 0.034), b = on(0.13, 0.2, 0.036), d = on(0.3, 0.02, 0.036); return trace(join(cut(join(box(0, 0.36, 2, 2), box(0.13, 0.2, 2, 2), box(0.3, 0.0, 2, 2)), a.take, b.take, d.take, circle(0.2, 0.2, 0.05)), a.add, b.add, d.add), -0.05, -0.05, 0.46, 0.52, 0.005, 0.0005); })();
/** x stands out from the wall, y is height over the string: a string, a deep hollow that swings out under the parapet, and another string. */
const CORNICE = trace(join(box(-1, -0.03, 0.05, 0.05), circle(0.05, 0.012, 0.032), cut(box(-1, 0, 0.27, 0.42), circle(0.315, 0.07, 0.262)), box(-1, 0.335, 0.3, 0.42), circle(0.292, 0.38, 0.034)), -0.001, -0.08, 0.36, 0.421, 0.005, 0.0005);
const PLINTH = trace(join(box(-1, -1, 0.17, 0.14), (x, y) => Math.max(x - 0.17, (x - 0.1 + (y - 0.14) * 1.4) * 0.58, y - 0.24), circle(0.085, 0.255, 0.03), cut(box(-1, -1, 0.07, 0.34), circle(0.085, 0.315, 0.03)), circle(0.015, 0.36, 0.022)), -0.001, 0, 0.3, 0.39, 0.005, 0.0005);

/** A painted coat of arms on the wall. */
function shield(b: Builder, x: number, y: number, z: number, half: number, coat: number) {
  b.grid(15, 9, M.painted, (k, j) => { const v = k / 14, w = half * heater(v), s = (j / 4 - 1) * w, edge = j === 0 || j === 8 || k === 0 || k === 14; return { p: [edge ? x : x - half * 0.3 * (1 - (s / half) ** 2 * 0.8), y + s, z + half * 1.265 - v * half * 2.53], n: unit([-1, (s / half) * 0.3, 0.08 - v * 0.15]), u: 0.5 - (s / half) * 0.5, v, open: 0.95, layer: coat }; });
}
/** A moulded frame round an upright panel. */
const outline = (y: number, hw: number, z0: number, z1: number, out = 0): V3[] => onWall([[y - hw, z0], [y - hw, z1], [y + hw, z1], [y + hw, z0], [y - hw, z0]], out);
/** Tall blind lights side by side, each with a cusped head. */
function panels(b: Builder, y0: number, y1: number, z0: number, z1: number, n: number, k = 0.5, x = 0) {
  const w = (y1 - y0) / n;
  for (let i = 0; i <= n; i++) follow(b, scaled(SLIM, k), [[x, y0 + i * w, z0], [x, y0 + i * w, z1]]);
  for (let i = 0; i < n; i++) { const y = y0 + (i + 0.5) * w, a = w * 0.46, up = Math.min(a * 1.7, (z1 - z0) * 0.5); follow(b, scaled(SLIM, k * 0.8), ogee(a, up, 5).map(([s, z]): V3 => [x, y + s, z + z1 - up - 0.012])); follow(b, scaled(SLIM, k * 0.6), trefoil(y, a * 0.86, z1 - up - 0.012 + a * 0.1).map(([s, z]): V3 => [x + 0.004, s, z])); }
}

/** The face towards the nave, against the plane x = 0 and looking along -x. */
function front(p: Plan, arch: Arch): Builder {
  const b = new Builder(), late = p.history.screen.style === 'perp', g = stream(p.salt, 'screen', 'front'), n = NICHES[p.history.screen.style], shows = SHOWS[p.style], D = late ? 1.3 : 1.36, pitch = (shows - D) / n, crown = crownOf(arch), coats = [0, 1, 2, 3].map((i) => (i + g.int(0, 3)) % 4), colours = g.pick([[0, 3], [0, 1], [3, 0]]);
  const sill = 1.36, R = Math.min(0.29, pitch / 2 - 0.055), a = late ? R * 0.84 : Math.min(0.33, pitch / 2 - 0.12), deep = late ? 0.24 : 0.28, z0 = late ? cornice - 0.12 - R * CANOPY : 2.86, spots: P2[] = [];
  // The doorway, with a hollow full of flowers round it.
  b.arch(DOOR, arch, 0, 1, 0, M.dressed, 0);
  b.wall(0, -1, -D, D, 0, cornice + 0.02, [{ y: 0, arch, out: 0.47, sill: 0 }], M.dressed);
  { const N = 9, foot = 6, put = (y: number, z: number) => { for (const s of y ? [-1, 1] : [1]) flower(b, [0.1, s * y, z], 0.042, unit([-1, -s * 0.5, 0]), M.limned, 3, 5); }; for (let i = 0; i <= N; i++) { const o = onArch(arch, i / N, 0.265); if (i < N) put(o.y, arch.spring + o.z); else put(0, arch.spring + o.z); } for (let i = 0; i < foot; i++) put(arch.a + 0.265, lerp(0.45, arch.spring - 0.18, i / (foot - 1))); }
  if (late) {
    // A square frame round the arch, a foiled wheel and a shield in each corner, and a row of little panels up to the cornice.
    const hw = D - 0.13, label = crown + 0.6, L = scaled(SLIM, 0.95); follow(b, L, outline(0, hw, -0.05, label, 0.012));
    for (const s of [-1, 1]) {
      const r = 0.2, y = s * (hw - r - 0.045), z = label - r - 0.045; follow(b, scaled(SLIM, 0.5), onWall(Array.from({ length: 33 }, (_, i): P2 => { const t = (i / 32) * 2 * Math.PI; return [y + Math.cos(t) * r, z + Math.sin(t) * r]; }), 0.005)); follow(b, scaled(SLIM, 0.4), onWall(foiled([y, z], r * 0.97, 6), 0)); shield(b, -0.004, y, z - 0.005, 0.072, coats[s > 0 ? 0 : 1]);
      for (const [w, k] of [[0.62, 0.13], [0.42, 0.09]]) follow(b, scaled(SLIM, 0.36), onWall(foiled([s * w, label - 0.05 - k], k, 3, w > 0.5 ? Math.PI / 2 : -Math.PI / 2), 0));
    }
    panels(b, -hw, hw, label + 0.07, cornice - 0.09, 11, 0.42, -0.004);
  } else {
    // A great ogee over the arch, running up into the cornice, with leaves along it and a shield under its point.
    const from = arch.spring + 0.28, A = halfAt(arch, from) + 0.44, line = ogee(A, cornice + 0.12 - from, 14).map(([y, z]): V3 => [-0.03, y, z + from]);
    follow(b, scaled(SLIM, 1.15), line); dress(b, line.map(([x, y, z]): V3 => [x - 0.03, y, z]), 0.135, 7, 0.16);
    for (const s of [-1, 1]) flower(b, [-0.02, s * A, from - 0.03], 0.09);
    shield(b, -0.004, 0, (crown + 0.42 + cornice) / 2 - 0.12, 0.085, coats[0]);
  }
  // Niches either side. The lower wall has a wheel of foils under each.
  const tab = late ? canopy() : undefined;
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const y = s * (D + (i + 0.5) * pitch), l = y - pitch / 2, r = y + pitch / 2, high = z0 + 0.04;
      const wall = (y0: number, y1: number, lo: number, hi: number) => b.rect([0, y0, lo], [0, y1 - y0, 0], [0, 0, hi - lo], [-1, 0, 0], M.dressed);
      wall(l, r, 0.3, sill); wall(l, y - a, sill, high); wall(y + a, r, sill, high);
      hollow(b, y, a, deep, sill, late ? z0 + 0.05 : z0 + 0.72, colours[i % 2]); pedestal(b, [-0.02, y, sill + 0.02], a * 0.62);
      wheel(b, y, 0.8, Math.min(0.31, pitch / 2 - 0.085)); shield(b, -0.004, y, 0.79, 0.085, coats[(i + (s > 0 ? 1 : 2)) % 4]);
      follow(b, scaled(SLIM, 0.5), outline(y, pitch / 2 - 0.05, 0.42, 1.18));
      b.run(string.map((q) => q.map((v) => ({ ...v, p: [v.p[0] * 0.55, v.p[1] * 0.55] as P2 }))), [0, l, sill - 0.06], [0, r, sill - 0.06], [-1, 0, 0], [0, 0, 1]);
      if (tab) { wall(l, y - a, high, cornice + 0.02); wall(y + a, r, high, cornice + 0.02); b.grid(13, 2, M.dressed, (k, j) => { const s = lerp(-a, a, k / 12); return { p: [0, y + s, j ? cornice + 0.02 : z0 + R * vaultOver(Math.abs(s) / (0.99 * R)) - 0.012], n: [-1, 0, 0], u: 0, v: 0, open: 0.8 }; }); b.place(tab, 0, [0, y, z0], R); for (const e of [-1, 1]) panels(b, e < 0 ? l + 0.05 : y + R * 0.62, e < 0 ? y - R * 0.62 : r - 0.05, z0 + 2.1 * R, cornice - 0.09, 1, 0.34); }
      else {
        const h = 0.92, head = ogee(a, h, 12); // the wall over the arch starts at the arch
        b.grid(head.length, 2, M.dressed, (k, j) => ({ p: [0, y + head[k][0], j ? cornice + 0.02 : z0 + head[k][1] - 0.02], n: [-1, 0, 0], u: 0, v: 0, open: 0.9 })); wall(l, y - a, high, cornice + 0.02); wall(y + a, r, high, cornice + 0.02);
        const m = new Builder(); nodding(m, a, h, 0.2, deep); b.place(m, 0, [0, y, z0]);
        for (const e of [-1, 1]) { b.shaft([-0.028, y + e * (a + 0.012), sill], 0.02, z0 + 0.01, M.dressed, 10); flower(b, [-0.05, y + e * (a + 0.012), z0], 0.036, [-1, 0, 0]); }
        // The wall above is carved all over with square flowers.
        const step = 0.118; for (let j = 0; j < 12; j++) for (let k = -4; k <= 4; k++) { const u = k * step, z = 2.98 + j * step; if (Math.abs(u) > pitch / 2 - 0.105 || z > cornice - 0.09) continue; const f = (z - z0) / (h * 1.09), edge = f > 1.3 ? 0.02 : f > 1 ? 0.09 : Math.max(...head.filter((q) => q[1] >= f * h - 0.04).map((q) => q[0])) + 0.12; if (Math.abs(u) > edge + 0.035) spots.push([y + u, z]); }
      }
      if (i === n - 1) wall(Math.min(s * shows, s * W), Math.max(s * shows, s * W), 0.3, cornice + 0.02);
    }
    for (let i = 0; i <= n; i++) buttress(b, s * (D + i * pitch), 0.3, [1.24, z0 - 0.05], late ? z0 + 0.42 : z0 + 0.5, cornice - 0.03);
    b.run(PLINTH, [0, s * (D - 0.36), 0], [0, s * W, 0], [-1, 0, 0], [0, 0, 1]);
    b.rect([-0.18, s * (D - 0.36), 0], [0.2, 0, 0], [0, 0, 0.36], [0, -s, 0], M.dressed);
  }
  for (const [y, z] of spots) flower(b, [0.004, y, z], 0.057, [-1, 0, 0], M.dressed, undefined, 4);
  parapet(b, late);
  return b;
}
/** Half the width of an arch at a height over its springing. */
const halfAt = (arch: Arch, z: number) => { let lo = 0, hi = arch.a; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (heightAt(arch, m) > z) lo = m; else hi = m; } return (lo + hi) / 2; };

/** The cornice, with flowers and gilding in its hollow, and the parapet of the loft. */
function parapet(b: Builder, late: boolean) {
  b.run(CORNICE, [0, -W, cornice], [0, W, cornice], [-1, 0, 0], [0, 0, 1]);
  const N = 2 * Math.round(W / 0.33) + 1, x = -0.225, z0 = loft, z1 = top - 0.1; for (let i = 0; i < N; i++) { const y = -W + ((i + 0.5) * 2 * W) / N; if (late && i % 2) { for (const [dy, dz, r] of [[0, 0, 0.05], [-0.07, 0.01, 0.026], [0.07, 0.01, 0.026]]) flower(b, [-0.085 - dz, y + dy, cornice + 0.185 + dz], r, unit([-1, 0, -0.55]), M.dressed, undefined, 4); } else flower(b, [-0.09, y, cornice + 0.19], 0.082, unit([-1, 0, -0.55]), M.limned, 3); }
  b.rect([x, -W, z0 - 0.01], [0, 2 * W, 0], [0, 0, z1 - z0 + 0.02], [-1, 0, 0], M.dressed);
  b.run(flat([[0, 0], [0.045, 0], [0.045, 0.05], [0, 0.08]]), [x, -W, z0], [x, W, z0], [-1, 0, 0], [0, 0, 1]); b.run(flat([[0, -0.06], [0.05, -0.02], [0.05, 0.06], [-0.2, 0.09]]), [x, -W, z1], [x, W, z1], [-1, 0, 0], [0, 0, 1]);
  cresting(b, x - 0.01, -W, W, z1 + 0.06, 0.165);
  if (late) { panels(b, -W, W, z0 + 0.08, z1 - 0.05, Math.round((2 * W) / 0.215), 0.4, x); }
  else {
    // Two waves that cross and cross again, with a flower of four foils in every eye.
    const n = 2 * Math.round(W / 0.48), w = (2 * W) / n, mid = (z0 + 0.08 + z1 - 0.05) / 2, h = (z1 - z0 - 0.17) / 2; for (const s of [-1, 1]) follow(b, scaled(SLIM, 0.5), Array.from({ length: n * 10 + 1 }, (_, i): V3 => { const t = i / 10; return [x, -W + t * w, mid + s * h * Math.sin(t * Math.PI)]; }));
    for (let i = 0; i < n; i++) { const y = -W + (i + 0.5) * w; follow(b, scaled(SLIM, 0.32), foiled([y, mid], h * 0.72, 4, Math.PI / 4).map(([s, z]): V3 => [x, s, z])); flower(b, [x, y, mid], 0.05, [-1, 0, 0], M.limned, i % 2 ? 0 : 3, 4); }
    for (let i = 1; i < n; i++) for (const s of [-1, 1]) follow(b, scaled(SLIM, 0.28), foiled([-W + i * w, mid + s * h * 0.62], h * 0.36, 3, (s * Math.PI) / 2).map(([q, z]): V3 => [x + 0.004, q, z]));
  }
}

/** The face towards the quire, where the stalls of the clergy will turn against it: rows of plain panels. */
function back(arch: Arch): Builder {
  const b = new Builder(), D = 1.36, crown = crownOf(arch), n = 7;
  b.arch(DOOR, arch, 0, 1, 0, M.dressed, 0); b.wall(0, -1, -D, D, 0, cornice + 0.02, [{ y: 0, arch, out: 0.47, sill: 0 }], M.dressed);
  follow(b, scaled(SLIM, 0.9), outline(0, D - 0.1, -0.05, crown + 0.6, 0.01)); panels(b, -D + 0.1, D - 0.1, crown + 0.68, cornice - 0.09, 9, 0.42);
  for (const s of [-1, 1]) { const y0 = Math.min(s * D, s * W), y1 = Math.max(s * D, s * W); b.rect([0, y0, 0], [0, y1 - y0, 0], [0, 0, cornice + 0.02], [-1, 0, 0], M.dressed); panels(b, y0, y1, 0.42, 1.5, n, 0.5); panels(b, y0, y1, 1.62, cornice - 0.09, n, 0.5); b.run(string, [0, y0, 1.58], [0, y1, 1.58], [-1, 0, 0], [0, 0, 1]); b.run(PLINTH, [0, s * (D - 0.36), 0], [0, s * W, 0], [-1, 0, 0], [0, 0, 1]); b.rect([-0.18, s * (D - 0.36), 0], [0.2, 0, 0], [0, 0, 0.36], [0, -s, 0], M.dressed); }
  parapet(b, true);
  return b;
}

/** The screen, about the middle of the crossing. */
export function buildScreen(p: Plan): Bay {
  const stone = new Builder(), blockers = new Builder(), sites: Site[] = [], { history } = p, late = history.screen.style === 'perp', arch: Arch = late ? fourCentred(way, 2.3) : { a: way, r: way * 1.62, spring: 1.98 }, crown = crownOf(arch), { front: y0, back: y1 } = SCREEN;
  stone.wear = lerp(0.35, 0.75, history.broken); // hands and shoulders, and a few hammers
  const faces = [front(p, arch), back(arch)];
  stone.place(faces[0], 1, [0, y0]); stone.place(faces[1], 3, [0, y1]);
  // The passage: a tunnel with ribs, and a boss where they cross.
  const in0 = 0.42, wide = { ...arch, a: arch.a - 0.002, r: arch.r - 0.002 }, N = 14, at = (t: number, d: number, off = 0): V3 => { const s = t < 0 ? -1 : 1, o = onArch(wide, 1 - Math.abs(t), -off); return [s * o.y, lerp(y0 + in0, y1 - in0, d), wide.spring + o.z]; };
  for (const s of [-1, 1]) {
    stone.rect([s * wide.a, y0 + in0, 0], [0, DEEP - 2 * in0, 0], [0, 0, wide.spring], [-s, 0, 0], M.ashlar);
    stone.grid(N + 1, 2, M.limned, (i, j) => { const o = onArch(wide, i / N), q = at(s * (1 - i / N + 1e-9), j); return { p: i === N ? [0, q[1], crown - 0.002] : q, n: [-s * o.ny, 0, -o.nz], u: 0, v: 0, open: 0.8, layer: 1 }; });
  }
  const ribs = (f: (t: number) => V3, r = 0.028) => tube(stone, Array.from({ length: 25 }, (_, i) => f(i / 24)), () => r, M.dressed, 10);
  for (const e of [0, 0.5, 1]) ribs((t) => at(1 - 2 * t || 1e-9, lerp(0.06, 0.94, e), 0.004)); for (const e of [0, 1]) ribs((t) => at(1 - 2 * t || 1e-9, lerp(0.06, 0.94, e ? 1 - t : t), 0.004)); ribs((t) => [0, lerp(y0 + in0, y1 - in0, t), crown - 0.004]);
  sites.push({ address: 'passage/boss', kind: 'boss', at: [0, (y0 + y1) / 2, crown - 0.02], yaw: 0, scale: 0.62, marble: false, core: [0, 0, 0], slab: 0 });
  // The loft, and the ends, which are buried in the piers.
  const f = y0 - 0.225, k = y1 + 0.225; stone.rect([-W, f, loft], [2 * W, 0, 0], [0, k - f, 0], [0, 0, 1], M.floor);
  for (const s of [-1, 1]) stone.rect([s * W, y0, 0], [0, DEEP, 0], [0, 0, loft], [s, 0, 0], M.dressed);
  for (const [a, c] of [[f, f + 0.16], [k - 0.16, k]]) { stone.rect([-W, a + (a === f ? 0.16 : 0), loft], [2 * W, 0, 0], [0, 0, top - 0.1 - loft], [0, a === f ? 1 : -1, 0], M.dressed); stone.rect([-W, a, top - 0.03], [2 * W, 0, 0], [0, c - a, 0], [0, 0, 1], M.dressed); }
  stone.wear = 0; if (history.rood) cross(stone, y0 + 0.02);
  for (const s of [-1, 1]) blockers.block([Math.min(s * (way + 0.55), s * (W - 0.1)), y0 + 0.4, 0], [Math.max(s * (way + 0.55), s * (W - 0.1)), y1 - 0.1, loft - 0.1], M.blocker);
  return { stone, blockers, sites };
}

/** A plain gilded cross, its arms ending in three foils, with a wheel of light where they meet. No figures. */
function cross(b: Builder, y: number) {
  const z0 = top - 0.14, high = 2.75, arm = z0 + high * 0.64, t = 0.042, w = 0.045, gold = (lo: V3, hi: V3) => { b.block(lo, hi, M.brass); };
  gold([-w, y - t, z0], [w, y + t, z0 + high]); gold([-0.72, y - t + 0.002, arm - w], [0.72, y + t - 0.002, arm + w]);
  for (const e of [[0, z0 + high], [-0.72, arm], [0.72, arm]] as P2[]) plate(b, [e[0], y, e[1]], 0.135, 3, e[0] ? (e[0] > 0 ? 0 : Math.PI) : Math.PI / 2);
  plate(b, [0, y, arm], 0.15, 4, Math.PI / 4);
  const ring: V3[] = Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * 2 * Math.PI; return [Math.cos(a) * 0.34, y, arm + Math.sin(a) * 0.34]; });
  b.grid(41, 9, M.brass, (i, j) => { const a = (j / 8) * 2 * Math.PI, g = (i / 40) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), q = ring[i], n: V3 = [Math.cos(g) * c, s, Math.sin(g) * c]; return { p: [q[0] + n[0] * 0.022, q[1] + n[1] * 0.03, q[2] + n[2] * 0.022], n, u: 0, v: 0, open: 1 }; });
}
/** A foiled boss, the same on both sides. */
function plate(b: Builder, c: V3, r: number, foils: number, turn: number) {
  for (const s of [-1, 1]) b.grid(6, 33, M.brass, (i, j) => { const q = i / 5, a = (j / 32) * 2 * Math.PI, R = r * (0.6 + 0.4 * Math.abs(Math.cos(((a - turn) * foils) / 2)) ** 0.6) * q, h = 0.075 * Math.sqrt(1 - q ** 4); return { p: [c[0] + R * Math.cos(a), c[1] + s * h, c[2] + R * Math.sin(a)], n: unit([Math.cos(a) * q ** 3, s * 0.8, Math.sin(a) * q ** 3]), u: 0, v: 0, open: 1 }; });
}
