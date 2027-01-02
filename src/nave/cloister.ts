/**
 * The cloister: four vaulted walks round a garden, and the slype, a dark walk that leads to them from the chapter house's passage. One bay is built with the garden
 * towards -x, its arcade's inner face at x = 0 and the wall at the back of the walk at x = `wide`, and then turned into place. In the corner piece, one walk
 * arrives at y = 0 and the next leaves from x = 0.
 */
import type { V3 } from '../capital';
import { both, cut, join, trace, box, type Profile } from '../geometry/profile';
import { type Arch, Builder, lerp, M, onArch, unit } from '../geometry/mesh';
import { noise } from '../noise';
import type { Bay, Site } from './build';
import { BENCH, halfDoorway, JAMB, SEAT } from './chapter';
import { frame } from './memorials';
import { drawTracery, foiled, plainCapital, traceryOf, trefoil } from './parts';
import type { Cloister, Plan } from './plan';
import { base as baseOf, corner, rib, slab, SLIM, string } from './profiles';
import { arcade, backWall, oakRoof, valley } from './pentice';
import { crocket, flat, follow, onWall, pinnacle, scaled } from './tabernacle';
import { fan, vault } from './vaults';

type P2 = [number, number];
/** How far the moulding of an opening reaches from it, and how much of the walls is above the vault. */
const REACH = 0.13, OVER = 0.24;
/** The side of an opening, all through the wall: a roll on each edge, between hollows. */
const sideOf = (thick: number): Profile => { const t = thick / 2, c = corner(t, 0, 0.032); return trace(both(join(cut(box(-t, 0, t, 1), c.take), c.add)), -t - 0.03, -0.03, t + 0.03, REACH, 0.004, 0.0004); };
const COPING = flat([[0, -0.05], [0.05, -0.03], [0.05, 0.03], [0.03, 0.06], [-0.4, 0.1]]);
/** A line round the head of an arch, from one springing over to the other. */
export const over = (arch: Arch, out: number, y0 = 0, n = 14): P2[] => { const half = Array.from({ length: n + 1 }, (_, i) => { const o = onArch(arch, i / n, out); return [o.y, arch.spring + o.z] as P2; }); return [...half.map(([y, z]): P2 => [y0 - y, z]), ...half.slice(0, -1).reverse().map(([y, z]): P2 => [y0 + y, z])]; };
/** Turned to face the other way, on a wall in the plane x = `x`. */
const facingBack = (b: Builder, x: number, draw: (on: Builder) => void) => { const on = new Builder(); on.wear = b.wear; draw(on); b.place(on, 2, [x, 0]); };

/** Where the vault comes down to a wall: a shaft between two thinner ones. `way` is which way they stand out, in quarter turns from +x. */
function post(b: Builder, k: Cloister, x: number, y: number, way: number, foot: number) {
  const c = [1, 0, -1, 0][way & 3], s = [0, 1, 0, -1][way & 3], cap = 0.17, top = k.spring - 0.07;
  for (const [out, along, r] of [[0.075, 0, 0.062], [0.03, 0.125, 0.04], [0.03, -0.125, 0.04]]) {
    const at: V3 = [x + c * out - s * along, y + s * out + c * along, foot]; b.turn(baseOf(r, 0.5), at, M.dressed, 24); b.shaft([at[0], at[1], foot + 0.09], r, top - cap, M.dressed, 18); plainCapital(b, k.style, [at[0], at[1], top - cap], r, cap);
  }
  b.turn(slab(0.235, 0.08), [x + c * 0.03, y + s * 0.03, top - 0.005], M.dressed, 40);
}
/** The wall at the back of a walk, in the plane x = 0 and facing it, with a bench along its foot. Damp has been at it. */
function blind(b: Builder, k: Cloister, h: number) {
  const top = k.ridge + OVER, foot = SEAT.high + 0.02, w = k.wide; b.wear = 0.4;
  b.rect([-SEAT.out, -h, 0], [0, 2 * h, 0], [0, 0, SEAT.high], [-1, 0, 0], M.ashlar); b.run(BENCH, [0, -h, SEAT.high], [0, h, SEAT.high], [-1, 0, 0], [0, 0, 1]);
  b.rect([-0.02, -h, foot], [SEAT.deep + 0.04, 0, 0], [0, 2 * h, 0], [0, 0, 1], M.dressed); b.rect([SEAT.deep, -h, foot - 0.1], [0, 2 * h, 0], [0, 0, top - foot], [-1, 0, 0], M.ashlar);
  const small = w / 4 - 0.13, arches = k.style === 'early' ? [-w / 4, w / 4].map((y) => ({ y, arch: { a: small, r: small * 1.9, spring: 2.3 } as Arch })) : [{ y: 0, arch: k.arch }];
  b.wall(0, -1, -h, h, 0, top, arches.map((q) => ({ ...q, out: 0.0945, sill: foot })));
  for (const { y, arch } of arches) { b.arch(JAMB, arch, 0, 1, y, M.dressed, foot); if (k.style === 'early') follow(b, scaled(SLIM, 0.95), onWall([[y - arch.a, foot], ...trefoil(y, arch.a, arch.spring + 0.02), [y + arch.a, foot]], -0.13)); }
  if (k.style === 'early') for (const [r, n] of [[0.25, 0], [0.22, 4]]) follow(b, scaled(SLIM, 1.0), onWall(n ? foiled([0, 3.55], r, n) : Array.from({ length: 33 }, (_, i): P2 => [r * Math.sin((i / 32) * 2 * Math.PI), 3.55 + r * Math.cos((i / 32) * 2 * Math.PI)]), 0.01));
  else drawTracery(b, traceryOf(k.arch, foot, k.style === 'perp' ? { ...k.bars, transoms: [1.75] } : { kind: k.bars.kind, lights: 2 }), SEAT.deep - 0.07, 0);
  b.wear = 0;
}
/** The vault of a walk, `wide` each way about (wide / 2, 0), and its bosses. */
function vaulted(b: Builder, k: Cloister, sites: Site[], alone = false, plain = false) {
  const w = k.wide, big = rib(0.16, 0.17), small = rib(0.13, 0.15), sides = { x0: true, x1: true, alone };
  if (k.vault === 'fan' && !plain) { fan(b, 0, w, w, k.spring, k.ridge, small, sides, 0); sites.push(bossAt([w / 2, 0, k.ridge + 0.03], 'boss', 0.72)); return; }
  const more = plain || k.vault === 'four' ? 'none' : k.vault === 'star' ? 'star' : 'net', joints = vault(b, 0, w, w, k.spring, k.ridge, k.ridge - 0.04, k.ridge - 0.04, more === 'none' ? big : small, more === 'none' ? big : small, sides, more !== 'none', more);
  // The largest where all the ribs meet, and small ones round it.
  joints.filter((_, i) => !i || more !== 'none').forEach((p, i) => sites.push(bossAt(p, i ? `boss ${i}` : 'boss', i ? 0.5 : more === 'none' ? 0.72 : 0.85)));
}
const bossAt = (p: V3, address: string, scale: number): Site => ({ address, kind: 'boss', at: [p[0], p[1], p[2] - 0.12 * scale - 0.03], yaw: 0, scale, marble: false, core: [0, 0, 0], slab: 0 });
const paving = (b: Builder, x0: number, x1: number, y0: number, y1: number) => b.grid(4, 4, M.floor, (i, j) => { const x = lerp(x0, x1, i / 3), y = lerp(y0, y1, j / 3); return { p: [x, y, 0], n: [0, 0, 1], u: x, v: y, open: 1 }; });
/** Slope of the lead, from the parapet to the wall at the back. */
/** The slype always has a vault. Where the walks have none, its walls are theirs all the same. */
const old = (k: Cloister) => k.vault === 'oak';
const roofAt = (k: Cloister, x: number) => lerp(k.eaves + 0.06, k.back, (x + k.thick - 0.2) / (k.wide + 0.3 + k.thick - 0.2));

/** One bay. In the middle of each side the opening goes down to the ground. */
export function buildWalk({ cloister: k }: Plan, door = false): Bay {
  if (old(k)) {
    const b = new Builder(), blockers = new Builder(), w = k.wide, h = w / 2, wall = new Builder(); arcade(b, k, door, sideOf(k.thick), REACH); backWall(wall, k, h, k.ridge + OVER); b.place(wall, 0, [w, 0]);
    oakRoof(b, blockers, k, [h]); paving(b, -k.thick - (door ? 0.02 : -0.1), w, -h, h); blockers.rect([w + 0.36, -h, -0.2], [0, w, 0], [0, 0, k.back], [1, 0, 0], M.blocker); blockers.rect([-k.thick, -h, -0.12], [w + k.thick + 0.4, 0, 0], [0, w, 0], [0, 0, -1], M.blocker);
    return { stone: b, blockers, sites: [] };
  }
  const b = new Builder(), blockers = new Builder(), sites: Site[] = [], w = k.wide, h = w / 2, t = k.thick, sill = door ? 0 : k.sill, hole = [{ y: 0, arch: k.arch, out: REACH, sill }], wall = new Builder();
  b.wear = 0.35; b.wall(0, 1, -h, h, 0, k.ridge + OVER, hole); b.wear = 0.55; b.wall(-t, -1, -h, h, 0, k.eaves, hole);
  b.arch(sideOf(t), k.arch, -t / 2, 1, 0, M.dressed, sill);
  if (!door) {
    const a = k.arch.a + REACH - 0.01; b.rect([-t, -a, sill], [t, 0, 0], [0, 2 * a, 0], [0, 0, 1], M.dressed); // rubbed by seven centuries of people sitting on it
    for (const [x, n] of [[0, 1], [-t, -1]]) b.run(flat([[0, -0.09], [0.045, -0.07], [0.045, -0.015], [0.02, 0.012], [-0.06, 0.012]]), [x, -h, sill], [x, h, sill], [n, 0, 0], [0, 0, 1]);
    b.wear = 0.04; drawTracery(b, traceryOf(k.arch, sill - 0.01, k.bars), -t / 2, 0); b.wear = 0.55; // knocks as deep as the wall's would leave little of bars so thin
  }
  follow(b, scaled(SLIM, 1.25), over(k.arch, REACH + 0.045).map(([y, z]): V3 => [-t, y, z])); // a moulding that throws the rain off
  parapet(b, k, -h, h);
  post(b, k, 0, h, 0, 0); b.wear = 0.4; post(b, k, w, h, 2, SEAT.high + 0.03); b.wear = 0;
  blind(wall, k, h); b.place(wall, 0, [w, 0]);
  vaulted(b, k, sites); paving(b, -t - (door ? 0.02 : -0.1), w, -h, h);
  const x0 = -t + 0.2, x1 = w + 0.3, lean = unit([roofAt(k, x0) - roofAt(k, x1), 0, x1 - x0]); b.grid(2, 2, M.lead, (i, j) => ({ p: [i ? x1 : x0, j ? h : -h, roofAt(k, i ? x1 : x0)], n: lean, u: j ? h : -h, v: i * (x1 - x0), open: 1 }));
  b.block([w + 0.1, -h, k.back - 0.12], [w + 0.5, h, k.back + 0.08], M.dressed);
  lid(blockers, k, -t, w + 0.4, -h, h); blockers.rect([w + 0.36, -h, -0.2], [0, w, 0], [0, 0, k.back], [1, 0, 0], M.blocker);
  return { stone: b, blockers, sites };
}
const lid = (b: Builder, k: Cloister, x0: number, x1: number, y0: number, y1: number) => { b.rect([x0, y0, k.ridge + OVER], [x1 - x0, 0, 0], [0, y1 - y0, 0], [0, 0, 1], M.blocker); b.rect([x0, y0, -0.12], [x1 - x0, 0, 0], [0, y1 - y0, 0], [0, 0, -1], M.blocker); };
/** The low wall along the edge of the roof, on the side of the garden. */
function parapet(b: Builder, k: Cloister, y0: number, y1: number) {
  const x = -k.thick, top = k.eaves + (k.style === 'perp' ? 0.3 : 0.62), run = (z: number) => b.run(COPING, [x, y0, z], [x, y1, z], [-1, 0, 0], [0, 0, 1]);
  b.wear = 0.6; b.rect([x, y0, k.eaves], [0, y1 - y0, 0], [0, 0, top - k.eaves], [-1, 0, 0], M.ashlar); b.rect([x + 0.24, y0, k.eaves], [0, y1 - y0, 0], [0, 0, top - k.eaves], [1, 0, 0], M.ashlar); b.run(string, [x, y0, k.eaves], [x, y1, k.eaves], [-1, 0, 0], [0, 0, 1]); run(top);
  if (k.style === 'perp') { const n = 3, step = (y1 - y0) / n; for (let i = 0; i < n; i++) { const m = y0 + (i + 0.5) * step, q = step * 0.29; b.block([x, m - q, top], [x + 0.24, m + q, top + 0.42], M.ashlar); b.run(COPING, [x, m - q, top + 0.42], [x, m + q, top + 0.42], [-1, 0, 0], [0, 0, 1]); } }
  if (k.style === 'decorated') { const n = 4, step = (y1 - y0) / n; for (let i = 0; i < n; i++) follow(b, scaled(SLIM, 1.1), onWall(foiled([y0 + (i + 0.5) * step, k.eaves + 0.34], 0.2, 4, Math.PI / 4), 0).map(([, y, z]): V3 => [x, y, z])); }
  b.wear = 0;
}
/** A buttress between two bays, on the side of the garden. */
export function buildWalkPier({ cloister: k }: Plan): Bay {
  if (old(k)) { const b = new Builder(); b.wear = 0.6; frame(b, flat([[0.06, 0], [0.06, 0.24], [0, 0.34], [0, 2.3], [-0.07, 2.42], [-0.3, 2.44]]), [-k.thick, 0, 0], 0.13, 0.17, M.ashlar); return { stone: b, blockers: new Builder(), sites: [] }; }
  const b = new Builder(), top = k.eaves - 0.35, x = -k.thick - 0.12; b.wear = 0.6;
  frame(b, flat([[0.12, 0], [0.12, 0.42], [0.06, 0.52], [0.06, k.spring - 0.1], [0, k.spring + 0.2], [0, top - 0.3], [-0.14, top + 0.25]]), [x, 0, 0], 0.26, 0.17, M.ashlar);
  if (k.style === 'perp') pinnacle(b, [x + 0.12, 0, top - 0.1], 0.1, 0.85, 0.75, M.dressed, 3);
  if (k.style === 'decorated') for (const s of [-1, 1]) crocket(b, [x - 0.18, s * 0.04, top + 0.06], [-0.8, s * 0.3, 0.2], [0, 0, 1], 0.12);
  b.wear = 0; return { stone: b, blockers: new Builder(), sites: [] };
}
/** The same without a vault: where the slype comes in, its own begins behind an arch. */
function oldCorner(k: Cloister, through: boolean): Bay {
  const b = new Builder(), blockers = new Builder(), w = k.wide, h = w / 2, t = k.thick, top = k.ridge + OVER, wall = new Builder(); backWall(wall, k, h, top); if (!through) b.place(wall, 0, [w, h]); b.place(wall, 1, [h, w]);
  valley(b, blockers, k); paving(b, -0.1, w, -0.1, w); b.wear = 0.4; b.block([-t + 0.02, -t + 0.02, 0], [0.03, 0.03, 2.9], M.dressed);
  if (through) {
    const a = h - REACH - 0.02, arch: Arch = { a, r: a, spring: 2.05 }, thick = 0.38, hole = [{ y: h, arch, out: REACH, sill: 0 }]; stub(b, w); /* far enough out to hide the first rib of the slype */ b.wall(w - 0.11, -1, 0, w, 0, top, hole); b.wall(w - 0.11 + thick, 1, 0, w, 0, top, hole); b.arch(sideOf(thick), arch, w - 0.11 + thick / 2, 1, h, M.dressed, 0);
    blockers.rect([w + 0.36, 0, 3.6], [0, w, 0], [0, 0, k.back - 3.6], [1, 0, 0], M.blocker);
  } else blockers.rect([w + 0.36, 0, -0.2], [0, w + 0.4, 0], [0, 0, k.back], [1, 0, 0], M.blocker);
  blockers.rect([0, w + 0.36, -0.2], [w + 0.4, 0, 0], [0, 0, k.back], [0, 1, 0], M.blocker); blockers.rect([-t, -t, -0.12], [w + t + 0.4, 0, 0], [0, w + t + 0.4, 0], [0, 0, -1], M.blocker); b.wear = 0;
  return { stone: b, blockers, sites: [] };
}
/** Where the slype comes in, the benches of two walls meet round a corner that stands out into the room. */
function stub(b: Builder, w: number) {
  const { out, high } = SEAT, x = w - out; b.rect([x, 0, 0], [0, out, 0], [0, 0, high], [-1, 0, 0], M.ashlar); b.rect([x, out, 0], [out, 0, 0], [0, 0, high], [0, 1, 0], M.ashlar);
  b.sweep(BENCH, 1, M.dressed, (i, { p: [q, z], n: [f, g] }) => ({ p: [w - q, i ? q : 0, high + z], n: [-f, 0, g], u: i * q })); b.sweep(BENCH, 1, M.dressed, (i, { p: [q, z], n: [f, g] }) => ({ p: [i ? w : w - q, q, high + z], n: [0, f, g], u: i * q }));
}
/** A corner. With `through`, the way straight on is open: there the slype comes in. */
export function buildCorner({ cloister: k }: Plan, through = false): Bay {
  const b = new Builder(), blockers = new Builder(), sites: Site[] = [], w = k.wide, h = w / 2, wall = new Builder(), v = new Builder(), own: Site[] = [], foot = SEAT.high + 0.03;
  if (old(k)) return oldCorner(k, through);
  blind(wall, k, h); if (!through) b.place(wall, 0, [w, h]); b.place(wall, 1, [h, w]);
  vaulted(v, k, own, true); b.place(v, 0, [0, h]); sites.push(...own.map((s) => ({ ...s, at: [s.at[0], s.at[1] + h, s.at[2]] as V3 })));
  post(b, k, 0, 0, 1, 0); b.wear = 0.4; post(b, k, 0, w, 3, foot);
  if (through) stub(b, w);
  // In the angle between two walls, one shaft on the slant.
  { const at: V3 = [w - 0.07, w - 0.07, foot], r = 0.062, top = k.spring - 0.07; b.turn(baseOf(r, 0.5), at, M.dressed, 24); b.shaft([at[0], at[1], foot + 0.09], r, top - 0.17, M.dressed, 18); plainCapital(b, k.style, [at[0], at[1], top - 0.17], r, 0.17); b.turn(slab(0.2, 0.08), [at[0] + 0.03, at[1] + 0.03, top - 0.005], M.dressed, 40); }
  b.wear = 0; paving(b, -0.1, w, -0.1, w);
  const x1 = w + 0.3; for (const s of [0, 1]) b.grid(2, 2, M.lead, (i, j) => { const x = i ? x1 : 0, y = j * x, n = unit([roofAt(k, 0) - roofAt(k, x1), 0, x1]), p: V3 = [x, y, roofAt(k, x)]; return { p: s ? [p[1], p[0], p[2]] : p, n: s ? [0, n[0], n[2]] : n, u: y, v: x, open: 1 }; });
  b.block([w + 0.1, 0, k.back - 0.12], [w + 0.5, w + 0.5, k.back + 0.08], M.dressed); b.block([0, w + 0.1, k.back - 0.12], [w + 0.5, w + 0.5, k.back + 0.08], M.dressed);
  lid(blockers, k, -k.thick, w + 0.4, -k.thick, w + 0.4); if (!through) blockers.rect([w + 0.36, 0, -0.2], [0, w + 0.4, 0], [0, 0, k.back], [1, 0, 0], M.blocker); else blockers.rect([w + 0.36, 0, k.ridge + 0.1], [0, w, 0], [0, 0, 1.6], [1, 0, 0], M.blocker);
  blockers.rect([0, w + 0.36, -0.2], [w + 0.4, 0, 0], [0, 0, k.back], [0, 1, 0], M.blocker);
  return { stone: b, blockers, sites };
}
/** The slype: three bays with a wall on either side, from the north-east corner at y = 0 to the doorway in the chapter house's passage. x runs across it, away from the church. */
export function buildSlype(p: Plan): Bay {
  const { cloister: k, chapter: c } = p, b = new Builder(), blockers = new Builder(), sites: Site[] = [], w = k.wide, h = w / 2, long = k.slype[1] - k.slype[0], n = Math.round(long / w), foot = SEAT.high + 0.03, one = new Builder(), own: Site[] = [], top = k.ridge + OVER;
  const wall = new Builder(); if (old(k)) backWall(wall, k, h, top, true); else blind(wall, k, h); one.place(wall, 0, [w, 0]); facingBack(one, 0, (on) => on.append(wall)); vaulted(one, k, own, false, true);
  for (let i = 0; i < n; i++) { const y = (i + 0.5) * w; b.place(one, 0, [0, y]); sites.push(...own.map((s) => ({ ...s, address: `slype ${i}/${s.address}`, at: [s.at[0], s.at[1] + y, s.at[2]] as V3 }))); }
  b.wear = 0.35; for (let i = 1; i <= n; i++) { const y = i * w - (i === n ? 0.13 : 0); post(b, k, 0, y, 0, foot); post(b, k, w, y, 2, foot); }
  const end = new Builder(); end.wear = 0.3; end.wall(0, -1, -h - 0.02, h + 0.02, 0, top, [{ y: 0, arch: c.door, out: c.reach, sill: 0 }]); end.arch(halfDoorway(c, -1), c.door, c.thick, 1, 0, M.dressed, 0); b.place(end, 1, [h, long]); b.wear = 0;
  paving(b, 0, w, 0, long); paving(b, h - c.door.a - c.reach - 0.02, h + c.door.a + c.reach + 0.02, long, long + c.thick); // as far as the mouldings spread, or the sky shows under them
  lid(blockers, k, -0.4, w + 0.4, 0, long + 0.1); for (const x of [-0.36, w + 0.36]) blockers.rect([x, 0, -0.2], [0, long + 0.4, 0], [0, 0, top + 0.2], [Math.sign(x), 0, 0], M.blocker);
  return { stone: b, blockers, sites };
}
/** Closes a doorway in one of the two stores of light it stands between: a box round the half that belongs to the other. From the wall's face at y = 0 towards +y. */
export function shutGate({ chapter: c }: Plan): Builder {
  const b = new Builder(), d = 2 * c.thick, w = 1.4, h = 4.2; b.rect([-w, d, 0], [2 * w, 0, 0], [0, 0, h], [0, -1, 0], M.ashlar); b.rect([-w, 0, h], [2 * w, 0, 0], [0, d, 0], [0, 0, -1], M.ashlar); b.rect([-w, 0, -0.02], [2 * w, 0, 0], [0, d, 0], [0, 0, 1], M.floor); for (const s of [-1, 1]) b.rect([s * w, 0, 0], [0, d, 0], [0, 0, h], [-s, 0, 0], M.ashlar);
  return b;
}
/** Radius of what stands in the middle of the garden, for keeping off it. */
export const MIDST = { cross: 1.95, well: 1.3, maze: 0 };
/** The garden, about its middle. Grass, paths and labyrinth are painted by `garth` in nave.wgsl. */
export function buildGarth(p: Plan): Bay {
  const { cloister: k, history: { cloister: { garth } } } = p, b = new Builder(), r = k.half - k.thick + 0.02;
  b.grid(9, 9, M.garth, (i, j) => { const x = lerp(-r, r, i / 8), y = lerp(-r, r, j / 8); return { p: [x, y, -0.01], n: [0, 0, 1], u: x, v: y, open: 1 }; });
  const from = b.verts.length; b.wear = 0.8;
  if (garth === 'cross') {
    // Three steps, a block, and what the soldiers left of the shaft.
    b.turn(flat([[1.62, -0.05], [1.62, 0.2], [1.24, 0.205], [1.24, 0.42], [0.86, 0.425], [0.86, 0.64], [0.3, 0.645]]), [0, 0, 0], M.dressed, 0, 8);
    frame(b, flat([[0, 0.6], [0, 1.02], [-0.06, 1.12], [-0.2, 1.2]]), [0, 0, 0], 0.36, 0.36, M.dressed);
    b.grid(33, 22, M.dressed, (i, j) => { const a = (i / 32) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), eight = 0.15 / Math.max(Math.abs(c), Math.abs(s), (Math.abs(c) + Math.abs(s)) * 0.7071), rough = 1.98 + 0.16 * noise(c * 1.4 + 3, s * 1.4, 1) + 0.1 * noise(c * 5, s * 5, 2) + 0.2 * c, cap = j > 15, q = cap ? 1 - (j - 15) / 6 : 1, z = cap ? rough + 0.05 * noise(c * q * 6, s * q * 6, 5) - 0.03 * (1 - q) : lerp(1.12, rough, j / 15), R = eight * q * lerp(1.06, 0.92, Math.min(1, j / 15)); return { p: [c * R, s * R, z], n: cap ? unit([c * 0.35, s * 0.35, 1]) : [c, s, 0], u: a * 0.15, v: z, open: cap ? 1 : 0.9 }; });
  }
  if (garth === 'well') {
    b.turn(flat([[1.3, -0.05], [1.3, 0.13], [0.8, 0.135]]), [0, 0, 0], M.dressed, 0, 8); b.turn(flat([[0.86, 0.1], [0.86, 0.22], [0.78, 0.3], [0.78, 0.76], [0.86, 0.82], [0.88, 0.94], [0.84, 0.98], [0.6, 0.985], [0.6, 0.88]]), [0, 0, 0], M.dressed, 0, 8);
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * Math.PI) / 4, side = new Builder(); side.wear = 0.8; follow(side, scaled(SLIM, 0.8), onWall(foiled([0, 0.53], 0.19, 4, Math.PI / 4), 0)); b.place(side, (a / Math.PI) * 2 + 2, [Math.cos(a) * 0.78, Math.sin(a) * 0.78]); }
    b.wear = 0.5; for (let i = -3; i <= 3; i++) { const y = i * 0.172, half = Math.sqrt(0.62 ** 2 - (Math.abs(y) * 0.94) ** 2); b.block([-half, y - 0.083, 0.9], [half, y + 0.083, 0.96 + 0.004 * (i & 1)], M.oak); } for (const s of [-1, 1]) b.block([s * 0.3 - 0.03, -0.55, 0.955], [s * 0.3 + 0.03, 0.55, 0.972], M.iron);
    for (let i = from; i < b.verts.length; i++) if (b.mats[i] === M.oak) b.verts[i].layer = 1;
  }
  if (garth === 'maze') b.turn(flat([[0.62, -0.02], [0.62, 0.02], [0.001, 0.025]]), [0, 0, 0], M.dressed, 48);
  b.wear = 0; const blockers = new Builder(); blockers.rect([-r, -r, -0.14], [2 * r, 0, 0], [0, 2 * r, 0], [0, 0, -1], M.blocker);
  return { stone: b, blockers, sites: [] };
}
