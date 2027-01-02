/**
 * The oldest kind of cloister, before anybody put a vault over one: a low wall, and on it rows of small round arches standing on pairs of shafts, under a roof of oak
 * that leans against the wall at the back. Of those in England only pieces are left, at Canterbury, Norwich and Reading. Everything is set out as in `cloister.ts`:
 * the garden towards -x, the inner face of the arcade at x = 0, and the wall at the back at x = `wide`.
 */
import type { V3 } from '../capital';
import { type Arch, Builder, cross, lerp, M, unit } from '../geometry/mesh';
import { box, both, cut, join, trace, type Profile } from '../geometry/profile';
import { BENCH, SEAT } from './chapter';
import { frame } from './memorials';
import { crossed, LEVELS, pillar } from './norman';
import { plainCapital } from './parts';
import type { Cloister } from './plan';
import { base as baseOf, corner, SLIM, string } from './profiles';
import { flat, follow, scaled } from './tabernacle';

type P2 = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Half a pier, at each end of a bay; how far the edge of an arch reaches from it; and the wall over the lowest part of the roof's under side. */
const PIER = 0.2, EDGE = 0.08, LOW = 3.0, EAVES = 0.34;
/** The under side of the boards, and the lead on top of them. */
export const underAt = (k: Cloister, x: number) => lerp(LOW, k.ridge, x / k.wide);
export const leadAt = (k: Cloister, x: number) => underAt(k, x) + 0.15;
/** Where the air over the roof begins, for the light: just over the lead at the outer face of the arcade, and how steeply it climbs from there. Any lower, and the tops of the walls inside look up their light in it. Nought if there is a vault. */
export const overRoof = (k: Cloister): [number, number] => (k.vault === 'oak' ? [leadAt(k, -k.thick) + 0.03, (k.ridge - LOW) / k.wide] : [0, 0]);
/** The edge of an arch all through the wall, with a roll on each side. */
const edgeOf = (thick: number): Profile => { const t = thick / 2, c = corner(t, 0, 0.024); return trace(both(join(cut(box(-t, 0, t, 1), c.take), c.add)), -t - 0.03, -0.03, t + 0.03, EDGE, 0.004, 0.0004); };

/** A timber along a line of points, `wide` and `deep`, with the edges taken off below. `side` is level and square to it, and its top runs along the line. */
function timber(b: Builder, line: V3[], side: V3, wide: number, deep: number) {
  const w = wide / 2, c = Math.min(wide, deep) * 0.16, section = flat([[-w, 0], [w, 0], [w, c - deep], [w - c, -deep], [c - w, -deep], [-w, c - deep], [-w, 0]]), last = line.length - 1;
  const up = line.map((_, i): V3 => { const a = line[Math.max(0, i - 1)], z = line[Math.min(last, i + 1)], n = unit(cross([z[0] - a[0], z[1] - a[1], z[2] - a[2]], side)); return n[2] < 0 || (Math.abs(n[2]) < 1e-3 && n[0] < 0) ? [-n[0], -n[1], -n[2]] : n; });
  b.sweep(section, last, M.oak, (i, { p: [x, y], n: [f, g] }) => { const o = line[i], u = up[i]; return { p: [0, 1, 2].map((q) => o[q] + side[q] * x + u[q] * y) as V3, n: unit([0, 1, 2].map((q) => side[q] * f + u[q] * g) as V3), u: i }; });
  for (const i of [0, last]) { const o = line[i], a = line[i ? last - 1 : 1], u = up[i], n = unit([o[0] - a[0], o[1] - a[1], o[2] - a[2]]), at = (x: number, y: number): V3 => [0, 1, 2].map((q) => o[q] + side[q] * x + u[q] * y) as V3; b.grid(2, 2, M.oak, (s, t) => ({ p: at(s ? w : -w, t ? -deep + c : 0), n, u: s, v: t, open: 1 })); }
}
/** Gives the oak that `make` adds a level grain. */
function level(b: Builder, make: () => void) { const from = b.verts.length; make(); for (let i = from; i < b.verts.length; i++) if (b.mats[i] === M.oak) b.verts[i].layer = 1; }
/** A bracket of stone under the foot of a timber, its top at z: `x` is the wall's face and `way` where it looks. */
function bracket(b: Builder, x: number, y: number, z: number, way: number, size = 1) {
  const s = size, line: P2[] = [[0, -0.3], [0.03, -0.27], [0.05, -0.2], [0.13, -0.11], [0.15, -0.09], [0.15, 0], [0, 0]];
  const along = (q: number): V3 => [0, q, 0], pts = line.map(([o, h]): P2 => [o * s, h * s]), w = 0.085 * s;
  b.run(flat(pts), [x, y - w, z], [x, y + w, z], [way, 0, 0], [0, 0, 1]);
  for (const e of [-1, 1]) for (let i = 1; i < pts.length - 1; i++) b.grid(2, 2, M.dressed, (a, c) => { const q = a ? pts[i + (c ? 1 : 0)] : ([0, pts[i + (c ? 1 : 0)][1]] as P2); return { p: [x + way * q[0], y + e * w, z + q[1]], n: along(e), u: q[0], v: q[1], open: 0.9 }; });
}
/** A curved timber from a wall up to the under side of the roof. */
const brace = (b: Builder, k: Cloister, y: number, x0: number, z0: number, x1: number) => { const z1 = underAt(k, x1) - 0.24, bend: P2 = [x0, lerp(z0, z1, 0.8)]; timber(b, range(9).map((i): V3 => { const t = i / 8, q = (a: number, c: number, e: number) => (1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * e; return [q(x0, bend[0], x1), y, q(z0, bend[1], z1)]; }), [0, 1, 0], 0.11, 0.14); };
/** One pair of rafters and a brace at each wall. */
function truss(b: Builder, k: Cloister, y: number) {
  const w = k.wide; level(b, () => { timber(b, [[-0.1, y, underAt(k, -0.1)], [w, y, underAt(k, w)]], [0, 1, 0], 0.16, 0.26); brace(b, k, y, w - 0.01, 2.86, w - 1.15); brace(b, k, y, 0.01, 2.3, 0.72); });
  bracket(b, w, y, 2.84, -1); bracket(b, 0, y, 2.29, 1, 0.9);
}
const RAFTERS = 6;
/** The roof over one bay, seen from below and from above. */
export function oakRoof(b: Builder, blockers: Builder, k: Cloister, ends: number[]) {
  const w = k.wide, h = w / 2, x0 = -k.thick - EAVES, slope = (k.ridge - LOW) / w, down = unit([slope, 0, -1]), up = unit([-slope, 0, 1]), x1 = w + 0.3, outer = underAt(k, x0);
  level(b, () => {
    b.grid(9, 2, M.oak, (i, j) => { const x = lerp(x0, w, i / 8); return { p: [x, j ? h : -h, underAt(k, x)], n: down, u: j ? h : -h, v: x, open: 0.9 }; });
    for (const i of range(RAFTERS)) { const y = lerp(-h, h, (i + 0.5) / RAFTERS); timber(b, [[x0 + 0.04, y, underAt(k, x0 + 0.04)], [w, y, underAt(k, w)]], [0, 1, 0], 0.085, 0.11); }
    for (const [x, wide, deep] of [[w * 0.5, 0.15, 0.17], [-0.06, 0.16, 0.13], [w - 0.07, 0.13, 0.16]]) timber(b, [[x, -h, underAt(k, x) - 0.1], [x, h, underAt(k, x) - 0.1]], [1, 0, 0], wide, deep);
    b.block([x0 - 0.02, -h, outer - 0.07], [x0 + 0.02, h, outer + 0.13], M.oak);
  });
  for (const y of ends) truss(b, k, y);
  for (const y of [-h / 3, h / 3]) bracket(b, w, y, underAt(k, w) - 0.3, -1, 0.8);
  b.grid(2, 2, M.lead, (i, j) => ({ p: [i ? x1 : x0 - 0.05, j ? h : -h, leadAt(k, i ? x1 : x0 - 0.05)], n: up, u: j ? h : -h, v: i * (x1 - x0), open: 1 }));
  b.rect([x0 - 0.05, -h, leadAt(k, x0 - 0.05) - 0.07], [0, 2 * h, 0], [0, 0, 0.07], [-1, 0, 0], M.lead);
  behind(b, k, -h, h); blockers.grid(2, 2, M.blocker, (i, j) => { const x = i ? w + 0.4 : x0; return { p: [x, j ? h : -h, leadAt(k, x) + 0.03], n: up, u: 0, v: 0, open: 1 }; });
}
/** The wall at the back where it shows over the roof, with a row of brackets that once held a higher one. */
function behind(b: Builder, k: Cloister, y0: number, y1: number) {
  const x = k.wide + 0.28, z = leadAt(k, x), was = b.wear; b.wear = 0.5; b.rect([x, y0, z - 0.1], [0, y1 - y0, 0], [0, 0, k.back - z + 0.1], [-1, 0, 0], M.ashlar); b.run(scaled(string, 1.3), [x, y0, z + 0.12], [x, y1, z + 0.12], [-1, 0, 0], [0, 0, 1]);
  const n = Math.max(1, Math.round((y1 - y0) / 0.72)); for (const i of range(n)) bracket(b, x, lerp(y0, y1, (i + 0.5) / n), k.back - 0.13, -1, 0.75); b.block([x - 0.16, y0, k.back - 0.13], [x + 0.25, y1, k.back + 0.05], M.dressed); b.wear = was;
}
/** The roof over a corner, where two of them meet over a timber on the slant. */
export function valley(b: Builder, blockers: Builder, k: Cloister) {
  const w = k.wide, slope = (k.ridge - LOW) / w, swap = (s: number, [x, y, z]: V3): V3 => (s ? [y, x, z] : [x, y, z]);
  level(b, () => {
    for (const s of [0, 1]) {
      b.grid(9, 2, M.oak, (i, j) => { const x = (w * i) / 8; return { p: swap(s, [x, j * x, underAt(k, x)]), n: unit(swap(s, [slope, 0, -1])), u: j * x, v: x, open: 0.9 }; });
      for (const i of range(RAFTERS)) { const y = (w * (i + 0.5)) / RAFTERS; timber(b, [swap(s, [y, y, underAt(k, y)]), swap(s, [w, y, underAt(k, w)])], swap(s, [0, 1, 0]), 0.085, 0.11); }
      const x = w - 0.07; timber(b, [swap(s, [x, 0, underAt(k, x) - 0.1]), swap(s, [x, w, underAt(k, x) - 0.1])], swap(s, [1, 0, 0]), 0.13, 0.16);
      timber(b, [swap(s, [w / 2, 0, underAt(k, w / 2) - 0.1]), swap(s, [w / 2, w / 2, underAt(k, w / 2) - 0.1])], swap(s, [1, 0, 0]), 0.15, 0.17);
    }
    timber(b, [[-0.08, -0.08, underAt(k, -0.08)], [w, w, underAt(k, w)]], [Math.SQRT1_2, -Math.SQRT1_2, 0], 0.2, 0.3);
  });
  for (const [m, far, lift, into] of [[M.lead, w + 0.3, 0, b], [M.blocker, w + 0.4, 0.03, blockers]] as const) for (const s of [0, 1]) into.grid(2, 2, m, (i, j) => { const x = i * far; return { p: swap(s, [x, j * x, leadAt(k, x) + lift]), n: unit(swap(s, [-slope, 0, 1])), u: j * x, v: x, open: 1 }; });
  const wall = new Builder(); behind(wall, k, 0, w + 0.28); b.place(wall, 0); const other = new Builder(); behind(other, k, -w - 0.28, 0); b.place(other, 1);
}
/** A low wall, and on it small round arches on pairs of shafts. With `door`, one wider arch in the middle goes down to the grass. */
export function arcade(b: Builder, k: Cloister, door: boolean, side: Profile, reach: number) {
  const w = k.wide, h = w / 2, t = k.thick, { spring } = k.arch, sill = k.sill, outer = underAt(k, -t) + 0.02, top = underAt(k, 0) + 0.02;
  const faces = (z0: number, holes: Parameters<Builder['wall']>[6]) => { b.wear = 0.3; b.wall(0, 1, -h, h, z0, top, holes); b.wear = 0.55; b.wall(-t, -1, -h, h, z0, outer, holes); };
  const hood = (arch: Arch, y: number, out: number) => { const line = range(25).map((i): P2 => { const a = Math.PI * (i / 24), r = arch.a + out; return [y - Math.cos(a) * r, arch.spring + Math.sin(a) * r]; }); follow(b, scaled(SLIM, 1.2), line.map(([q, z]): V3 => [-t, q, z])); };
  if (door) { faces(0, [{ y: 0, arch: k.arch, out: reach, sill: 0 }]); b.arch(side, k.arch, -t / 2, 1, 0, M.dressed, 0); hood(k.arch, 0, reach + 0.04); }
  else {
    const n = k.arches, pitch = (w - 2 * PIER) / n, arch: Arch = { a: pitch / 2 - EDGE - 0.002, r: pitch / 2 - EDGE - 0.002, spring }, r = 0.058, at = range(n).map((i) => (i - (n - 1) / 2) * pitch), low = spring - 0.08;
    faces(spring, at.map((y) => ({ y, arch, out: EDGE, sill: spring }))); for (const y of at) { b.arch(edgeOf(t), arch, -t / 2, 1, y, M.dressed, spring); hood(arch, y, EDGE - 0.006); }
    // The low wall, rubbed smooth on top by those who sat there.
    b.rect([0, -h, 0], [0, 2 * h, 0], [0, 0, sill], [1, 0, 0], M.ashlar); b.rect([-t, -h, 0], [0, 2 * h, 0], [0, 0, sill], [-1, 0, 0], M.ashlar); b.rect([-t, -h, sill], [t, 0, 0], [0, 2 * h, 0], [0, 0, 1], M.dressed);
    for (const [x, s] of [[0, 1], [-t, -1]]) b.run(flat([[0, -0.09], [0.045, -0.07], [0.045, -0.015], [0.02, 0.012], [-0.06, 0.012]]), [x, -h, sill], [x, h, sill], [s, 0, 0], [0, 0, 1]);
    b.wear = 0.3; for (const i of range(n - 1)) {
      const y = at[i] + pitch / 2, twist = k.marble ? 0 : (i + n) % 2 ? 2.2 : 0;
      b.block([-t / 2 - 0.2, y - 0.1, sill], [-t / 2 + 0.2, y + 0.1, sill + 0.05], M.dressed);
      for (const s of [-1, 1]) { const x = -t / 2 + s * 0.11; b.turn(baseOf(r, 0.5), [x, y, sill + 0.045], M.dressed, 24); pillar(b, x, y, r, sill + 0.13, low - 0.18, k.marble ? M.marble : M.dressed, s * twist); plainCapital(b, 'norman', [x, y, low - 0.18], r, 0.18); }
      frame(b, flat([[-0.02, 0], [-0.02, 0.01], [0.015, 0.045], [0.015, 0.08], [-0.3, 0.081]]), [-t / 2, y, low], 0.225, 0.11, M.dressed);
    }
    for (const s of [-1, 1]) { const q = (a: number, c: number): [number, number] => [Math.min(s * a, s * c), Math.max(s * a, s * c)], put = (out: number, z0: number, z1: number, m: typeof M.ashlar | typeof M.dressed) => { const [y0, y1] = q(h - PIER - out, h); b.block([-t - out, y0, z0], [out, y1, z1], m); }; put(0, sill, low + 0.01, M.ashlar); put(0.015, low, low + 0.04, M.dressed); put(0.04, low + 0.035, spring, M.dressed); }
  }
  // Under the eaves, a row of small brackets.
  b.wear = 0.6; const many = Math.round(w / 0.42); for (const i of range(many)) bracket(b, -t, lerp(-h, h, (i + 0.5) / many), outer - 0.03, -1, 0.5); b.wear = 0;
}
/** The wall at the back, in the plane x = 0 and facing it, with a bench along its foot and, in most, round arches that cross one another. */
export function backWall(b: Builder, k: Cloister, h: number, top: number, slype = false) {
  b.wear = 0.4; b.rect([-SEAT.out, -h, 0], [0, 2 * h, 0], [0, 0, SEAT.high], [-1, 0, 0], M.ashlar); b.run(BENCH, [0, -h, SEAT.high], [0, h, SEAT.high], [-1, 0, 0], [0, 0, 1]); b.rect([0, -h, 0], [0, 2 * h, 0], [0, 0, top], [-1, 0, 0], M.ashlar);
  const at = LEVELS(SEAT.high - 0.05); if (k.crossed) crossed(b, slype ? 0.3 - h : -h, slype ? h - 0.3 : h, at, slype ? 'whole' : 'meet'); if (!slype) b.run(scaled(string, 1.3), [0, -h, at.top + 0.03], [0, h, at.top + 0.03], [-1, 0, 0], [0, 0, 1]); b.wear = 0;
}
