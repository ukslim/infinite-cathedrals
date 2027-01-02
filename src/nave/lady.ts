/**
 * The Lady chapel: one tall room at the east end, nearly all window above and all carving below, as at Ely. Seats run round it under canopies that lean out,
 * with little figures between them that the reformers took the heads off. It is built from one bay and two ends about its own axis: x across, y from its west wall eastwards.
 */
import type { V3 } from '../capital';
import { type Arch, BARE, Builder, crownOf, heightAt, lerp, M, unit } from '../geometry/mesh';
import { candlestick, hanging } from './altar';
import type { Bay, Site } from './build';
import { BENCH, doorway, JAMB, passageOf, SEAT } from './chapter';
import { buds, drawTracery, foiled, plainCapital, round, traceryOf, trefoil } from './parts';
import type { Hall, Lady, Plan } from './plan';
import { base as baseOf, rib, ring, SLIM, slab, splay, string } from './profiles';
import { canopy, cresting, flat, flower, follow, nodding, ogee, onWall, pedestal, scaled, wheel } from './tabernacle';
import { toothed } from './norman';
import { arcOf, carry, fan, vault } from './vaults';

type P2 = [number, number];
/** Height of the string over the seats, and of the floor of a seat. */
const LINE = 3.95, FOOT = SEAT.high + 0.02, DEEP = 0.6, SPLAY = 0.3, TOP = 0.14, CAP = 0.262 * 0.8;
/** Where the arches over the seats spring, and how high they rise. */
const SEATED = { /** There are no Norman ones. */ norman: { spring: 2.9, rise: 0 }, early: { spring: 2.5, rise: 0 }, decorated: { spring: 2.12, rise: 0.98 }, perp: { spring: 2.62, rise: 0 } };
/** The altar: how far its steps come forward and half their width; the table; and half the width of the carved wall behind it. */
export const TABLE = { reach: 1.95, wide: 2.0, near: 0.34, deep: 0.78, half: 1.15, high: 1.0, step: 0.13, back: 2.05 };
/** The niche over it, for what stands there. */
export const NICHE = { a: 0.55, foot: 1.52, spring: 2.86, rise: 0.9, deep: 0.36 };

interface Niche { y: number; /** Half the width of wall it takes up, and of the opening. */ half: number; a: number; deep: number; foot: number; spring: number; rise: number; top: number }
/** A hollow in the wall at x = 0 with an arch over it of the chapel's own kind, and the wall round it up to `top`. */
function niche(b: Builder, l: Lady, { y, half, a, deep, foot, spring, rise, top }: Niche) {
  const wall = (y0: number, y1: number, z0: number, z1: number) => b.rect([0, y0, z0], [0, y1 - y0, 0], [0, 0, z1 - z0], [-1, 0, 0], M.dressed);
  if (l.style !== 'decorated') {
    const arch: Arch = { a, r: a * (l.style === 'early' ? 1.75 : 1.2), spring }, side = JAMB.map((run) => run.map((q) => ({ ...q, p: [q.p[0] * (deep / SEAT.deep), q.p[1]] as P2 })));
    b.wall(0, -1, y - half, y + half, foot, top, [{ y, arch, out: 0.094, sill: foot }], M.dressed); b.arch(side, arch, 0, 1, y, M.dressed, foot);
    b.rect([deep, y - half, foot - 0.05], [0, 2 * half, 0], [0, 0, crownOf(arch) + 0.15 - foot], [-1, 0, 0], M.ashlar); b.rect([-0.02, y - half, foot], [deep + 0.04, 0, 0], [0, 2 * half, 0], [0, 0, 1], M.dressed);
    if (l.style === 'perp') drawTracery(b, traceryOf(arch, foot, { kind: 'panel', lights: a > 0.3 ? 2 : 1, ...(spring - foot > 1.5 && { transoms: [lerp(foot, spring, 0.62)] }) }), deep - 0.06, y);
    else { follow(b, scaled(SLIM, 0.85), onWall([[y - a, foot], ...trefoil(y, a, spring + 0.02), [y + a, foot]], -0.13)); const q = round(arch, -0.05, y, 0.115, 0.08), n = (q.length + 1) / 2; follow(b, scaled(SLIM, 1.1), [...q.slice(0, n), ...q.slice(n).reverse()]); }
    return;
  }
  const head = ogee(a, rise, 12), m = new Builder(), up = spring + rise;
  wall(y - half, y - a, foot, top); wall(y + a, y + half, foot, top);
  b.grid(head.length, 2, M.dressed, (k, j) => ({ p: [0, y + head[k][0], j ? top : spring + head[k][1] - 0.02], n: [-1, 0, 0], u: 0, v: 0, open: 0.9 }));
  for (const s of [-1, 1]) b.rect([0, y + s * a, foot], [deep + 0.02, 0, 0], [0, 0, up - foot], [0, -s, 0], M.dressed, 0.75);
  b.rect([deep, y - a - 0.02, foot - 0.05], [0, 2 * a + 0.04, 0], [0, 0, up + 0.05 - foot], [-1, 0, 0], M.ashlar, 0.85); b.rect([-0.02, y - half, foot], [deep + 0.04, 0, 0], [0, 2 * half, 0], [0, 0, 1], M.dressed);
  nodding(m, a, rise, Math.min(0.3, a * 0.75), deep); b.place(m, 0, [0, y, spring]);
  for (const s of [-1, 1]) b.shaft([-0.024, y + s * (a + 0.012), foot], 0.018, spring + 0.01, M.dressed, 10);
}
/** Middles of the seats between two places, and half the width of each. */
export const seatsIn = (l: Lady, y0: number, y1: number): { at: number[]; half: number } => { const n = Math.max(1, Math.round(((y1 - y0) * l.seats) / l.bay)), half = (y1 - y0) / n / 2; return { half, at: Array.from({ length: n }, (_, i) => y0 + (2 * i + 1) * half) }; };
/** Where the little figures stand: between one seat and the next, over the shaft. */
export const LEDGE = 2.8;
/** The foot of a wall, from y0 to y1: a bench, and seats with shafts between them. */
function skirt(b: Builder, l: Lady, y0: number, y1: number) {
  const { at, half } = seatsIn(l, y0, y1), a = half - 0.095, { spring, rise } = SEATED[l.style], m = l.marble ? M.marble : M.dressed, r = 0.042; b.wear = 0.35;
  b.rect([-SEAT.out, y0, 0], [0, y1 - y0, 0], [0, 0, SEAT.high], [-1, 0, 0], M.ashlar); b.run(BENCH, [0, y0, SEAT.high], [0, y1, SEAT.high], [-1, 0, 0], [0, 0, 1]);
  for (const [e, s] of [[y0, -1], [y1, 1]]) b.rect([-SEAT.out - 0.02, e, 0], [SEAT.out + 0.05, 0, 0], [0, 0, SEAT.high + 0.034], [0, s, 0], M.dressed);
  for (const y of at) niche(b, l, { y, half: half + 0.001, a, deep: SEAT.deep, foot: FOOT, spring, rise, top: LINE });
  at.slice(1).forEach((q) => {
    const y = q - half; b.turn(baseOf(r, 0.42), [-0.045, y, FOOT], m, 20); b.shaft([-0.045, y, FOOT + 0.08], r, spring - 0.15, m, 16); plainCapital(b, l.style, [-0.045, y, spring - 0.15], r, 0.16);
    if (l.style === 'decorated') pedestal(b, [-0.06, y, LEDGE], 0.085); else if (l.style === 'early') buds(b, [[-0.01, y, spring + 0.86]], 0.085); else { pedestal(b, [-0.05, y, spring + 0.32], 0.07); flower(b, [0, y, spring + 0.78], 0.075); }
  });
  if (l.style === 'perp') { const z = LINE - 0.2; for (const y of at) { follow(b, scaled(SLIM, 0.45), onWall(foiled([y, z - 0.03], 0.15, 4, Math.PI / 4))); flower(b, [0, y, z - 0.03], 0.05); } }
  b.wear = 0;
}
/** From the string upwards: a band of ornament and one great window, or the same stonework with a wall behind it. Where `line` is given, the string and what goes with it are there already, at that height. */
export function upper(b: Builder, l: Hall, half: number, w: Arch, sill: number, bars: Hall['bars'], blind: boolean, line?: number, top = l.ridge + 0.28) {
  const out = SPLAY + 0.12, back = blind ? 0.34 : DEEP;
  if (line === undefined) { b.run(string, [0, -half, LINE], [0, half, LINE], [-1, 0, 0], [0, 0, 1]); const span = Math.min(half - 0.24, w.a + 0.3), n = Math.round((2 * span) / 0.46), step = (2 * span) / n, z = LINE + 0.29; if (l.style === 'decorated') for (let i = 0; i < n; i++) wheel(b, (i + 0.5) * step - span, z, 0.17); if (l.style === 'perp') cresting(b, -0.05, -span, span, LINE + 0.05, 0.15); }
  b.wall(0, -1, -half, half, (line ?? LINE) - 0.05, top, [{ y: 0, arch: w, out, sill }]); b.arch(splay(DEEP, SPLAY), w, 0, 1, 0, M.dressed, sill); drawTracery(b, traceryOf(w, sill + 0.08, bars), back, 0);
  b.grid(2, 2, M.dressed, (i, j) => ({ p: [i ? DEEP + 0.03 : 0, (j ? 1 : -1) * (w.a + out), sill + (i ? 0.22 : -0.02)], n: unit([-0.4, 0, 1]), u: i, v: j, open: 0.9 }));
  if (blind) b.rect([back + 0.03, -w.a - out, sill - 0.1], [0, 2 * (w.a + out), 0], [0, 0, top - sill], [-1, 0, 0], M.ashlar);
  if (l.style === 'decorated') buds(b, round(w, 0.02, 0, 0.2, 0.17), 0.04);
}
/** Three shafts that carry the vault, standing on the bench at `y` against a wall at x = 0 that faces -x. */
export function shafts(b: Builder, l: Hall, sites: Site[], x: number, y: number, name: string, line = LINE) {
  const cap = l.spring - TOP - CAP, m = l.marble ? M.marble : M.dressed, carved = l.style !== 'perp' && l.style !== 'norman';
  for (const k of [0, -1, 1]) {
    const r = k ? 0.052 : 0.08, at: V3 = [x - (k ? 0.065 : 0.13), y + k * 0.15, 0]; b.turn(baseOf(r, 0.62), [at[0], at[1], SEAT.high + 0.03], M.dressed, 28); b.shaft([at[0], at[1], SEAT.high + 0.15], r, cap + (k || !carved ? 0 : -0.012), k ? M.dressed : m);
    if (l.style !== 'norman') for (const z of [line, (line + l.spring) / 2 + 0.3]) b.turn(ring(r), [at[0], at[1], z], M.dressed, 28);
    if (k || !carved) plainCapital(b, l.style, [at[0], at[1], cap], r, CAP + 0.01); else sites.push({ address: `${name} capital`, kind: 'capital', at: [at[0], at[1], cap], yaw: Math.PI, scale: 0.8, marble: false, core: [0, 0, 0], slab: 0 });
  }
  b.turn(slab(0.36, TOP), [x - 0.05, y, l.spring - TOP], M.dressed, 48);
}
export const both = (sites: Site[]): Site[] => sites.flatMap((s) => [{ ...s, address: `south/${s.address}` }, { ...s, address: `north/${s.address}`, at: [-s.at[0], s.at[1], s.at[2]] as V3, yaw: Math.PI - s.yaw }]);
const boss = (at: V3, address: string, scale: number): Site => ({ address, kind: 'boss', at: [at[0], at[1], at[2] - 0.13 * scale - 0.02], yaw: 0, scale, marble: false, core: [0, 0, 0], slab: 0 });
export const ground = (b: Builder, l: Hall, y0: number, y1: number) => b.grid(3, 3, l.tiled ? M.tile : M.floor, (i, j) => { const x = (i - 1) * (l.half + 0.1), y = lerp(y0, y1, j / 2); return { p: [x, y, 0], n: [0, 0, 1], u: x, v: y, open: 1 }; });

/** One bay, about its middle: both walls, the shafts at its east end, and the vault. */
export function buildLadyBay(p: Plan): Bay {
  const l = p.lady, h = l.bay / 2, stone = new Builder(), blockers = new Builder(), side = new Builder(), sites: Site[] = [], own: Site[] = [];
  skirt(side, l, -h + 0.2, h - 0.2); for (const s of [-1, 1]) side.rect([0, s > 0 ? h - 0.2 : -h - 0.01, 0], [0, 0.21, 0], [0, 0, LINE], [-1, 0, 0], M.ashlar);
  for (const s of [-1, 1]) { side.rect([-SEAT.out, s > 0 ? h - 0.2 : -h - 0.01, 0], [0, 0.21, 0], [0, 0, SEAT.high], [-1, 0, 0], M.ashlar); side.run(BENCH, [0, s > 0 ? h - 0.21 : -h - 0.01, SEAT.high], [0, s > 0 ? h + 0.01 : -h + 0.21, SEAT.high], [-1, 0, 0], [0, 0, 1]); }
  upper(side, l, h + 0.01, l.window, l.sill, l.bars, false); shafts(side, l, own, 0, h, 'shaft');
  { const at = new Builder(); at.place(side, 0, [l.half, 0]); stone.append(at); stone.append(at, true); } sites.push(...both(own.map((s) => ({ ...s, at: [s.at[0] + l.half, s.at[1], s.at[2]] as V3 }))));
  sites.push(...vaultBay(stone, l)); ground(stone, l, -h, h); shut(blockers, l);
  return { stone, blockers, sites };
}
/** The vault over one bay, and the bosses on it. */
export function vaultBay(stone: Builder, l: Hall): Site[] {
  if (l.style === 'norman') { const r = rib(0.42, 0.3); vault(stone, -l.half, l.half, l.bay, l.spring, l.ridge, l.across, l.along, rib(0.5, 0.34), r, { x0: true, x1: true }, false, 'none', (c) => toothed(stone, c, 0.3)); return []; }
  const big = rib(0.24, 0.24), small = rib(0.17, 0.19), sides = { x0: true, x1: true };
  const joints = l.vault === 'fan' ? fan(stone, -l.half, l.half, l.bay, l.spring, l.ridge, big, sides) : vault(stone, -l.half, l.half, l.bay, l.spring, l.ridge, l.across, l.along, big, small, sides, true, l.vault === 'star' || l.vault === 'net' ? l.vault : 'none');
  return joints.map((q, i) => boss(q, `boss ${i}`, i ? (Math.abs(q[0]) < 0.1 ? 0.85 : 0.65) : 1.15));
}
/** What keeps the sun out of a bay, but for its windows. */
export function shut(blockers: Builder, l: Hall) {
  const h = l.bay / 2, x = l.half + l.deep, top = l.ridge + 0.28;
  for (const s of [-1, 1]) { const o = new Builder(); o.wall(x, 1, -h - 0.02, h + 0.02, -0.2, top, [{ y: 0, arch: l.window, out: 0, sill: l.sill + 0.1 }], M.blocker); blockers.append(o, s < 0); }
  blockers.rect([-x, -h - 0.02, top], [2 * x, 0, 0], [0, 2 * h + 0.04, 0], [0, 0, 1], M.blocker);
}
/** What both ends have: a wall facing -x at x = 0 with its middle at y = 0, shafts in the corners, and an arch of the vault on it. */
function end(l: Lady, own: Site[], blind: boolean): Builder {
  const b = new Builder(), w = l.half; upper(b, l, w + 0.01, l.east, l.low, l.eastBars, blind); for (const s of [-1, 1]) shafts(b, l, own, -0.02, s * (w - 0.14), s > 0 ? 'left' : 'right');
  for (const s of [-1, 1]) if (l.vault !== 'fan') carry(b, arcOf([-0.01, s * w, l.spring], [-0.01, 0, l.across]), rib(0.24, 0.24)); return b;
}
/** The west wall with its door, and the passage beyond it from the church. */
export function buildLadyWest(p: Plan): Bay {
  const l = p.lady, stone = new Builder(), blockers = new Builder(), own: Site[] = [], b = end(l, own, true), gap = l.door.a + l.reach + 0.12, x = l.half + l.deep, top = l.ridge + 0.28;
  for (const s of [-1, 1]) { const [y0, y1] = s > 0 ? [gap, l.half - 0.25] : [-l.half + 0.25, -gap]; skirt(b, l, y0, y1); b.rect([0, s > 0 ? l.half - 0.25 : -l.half - 0.01, 0], [0, 0.26, 0], [0, 0, LINE], [-1, 0, 0], M.ashlar); }
  b.wall(0, -1, -gap, gap, 0, LINE, [{ y: 0, arch: l.door, out: l.reach, sill: 0 }]); b.arch(doorway(l), l.door, l.thick, 1, 0, M.dressed, 0);
  stone.place(b, 3); const sites: Site[] = own.map((s) => ({ ...s, at: [s.at[1], -s.at[0], s.at[2]], yaw: s.yaw - Math.PI / 2 }));
  const way = passageOf(l, l.tiled ? M.tile : M.floor, false, 2.62); stone.place(way.stone, 1); blockers.place(way.blockers, 1); sites.push(...way.sites.map((s): Site => ({ ...s, at: [-s.at[1], s.at[0], s.at[2]], yaw: s.yaw + Math.PI / 2 })));
  stone.grid(3, 3, l.tiled ? M.tile : M.floor, (i, j) => { const u = (i - 1) * (l.narrow + 0.1), v = lerp(l.passage[0] - 2 * l.thick - 0.02, 0.05, j / 2); return { p: [u, v, 0], n: [0, 0, 1], u, v, open: 1 }; });
  blockers.wall(-0.5, 1, -x, x, 4.4, top, [], M.blocker); { const turned = new Builder(); turned.wall(-0.62, -1, -x, x, 4.4, top, [], M.blocker); const all = new Builder(); all.place(turned, 1); blockers.append(all); }
  return { stone, blockers, sites };
}
/** The east wall: the great window, two large figures' places beside it, and the altar under it. Its inner face is at y = 0. Also gives the feet of the flames. */
export function buildLadyEast(p: Plan): Bay & { flames: V3[] } {
  const l = p.lady, stone = new Builder(), blockers = new Builder(), own: Site[] = [], b = end(l, own, false), x = l.half + l.deep, top = l.ridge + 0.28, C = TABLE.back;
  for (const s of [-1, 1]) { const [y0, y1] = s > 0 ? [C + 0.1, l.half - 0.25] : [-l.half + 0.25, -C - 0.1]; skirt(b, l, y0, y1); b.rect([0, s > 0 ? l.half - 0.25 : -l.half - 0.01, 0], [0, 0.26, 0], [0, 0, LINE], [-1, 0, 0], M.ashlar); b.rect([0, s > 0 ? C - 0.01 : -C - 0.11, 0], [0, 0.12, 0], [0, 0, LINE], [-1, 0, 0], M.dressed); }
  // The carved wall behind the altar: a tall niche in the middle, and two each side whose saints are gone.
  const { a, foot, spring, rise, deep } = NICHE, wide = a + 0.12, half = (C - wide) / 4; b.wear = 0.25;
  b.rect([0, -C, 0], [0, 2 * C, 0], [0, 0, foot], [-1, 0, 0], M.dressed); niche(b, l, { y: 0, half: wide, a, deep, foot, spring, rise, top: LINE });
  for (const s of [-1, 1]) for (const i of [0, 1]) { const y = s * (wide + (2 * i + 1) * half); niche(b, l, { y, half: half + 0.001, a: half - 0.085, deep: 0.26, foot, spring: 2.62, rise: 0.66, top: LINE }); pedestal(b, [-0.02, y, foot + 0.02], (half - 0.085) * 0.6); }
  for (const s of [-1, 1]) for (const i of [0, 1, 2]) { const y = s * (wide + 2 * i * half); follow(b, scaled(SLIM, 0.7), onWall([[y, foot], [y, LINE - 0.1]], 0.01)); }
  b.run(string.map((run) => run.map((q) => ({ ...q, p: [q.p[0] * 0.6, q.p[1] * 0.6] as P2 }))), [0, -C, foot - 0.04], [0, C, foot - 0.04], [-1, 0, 0], [0, 0, 1]);
  // Beside the window, a stand for a figure under a canopy of its own.
  if (l.style !== 'early') { const tab = canopy(0.26); for (const s of [-1, 1]) { const y = s * beside(l); pedestal(b, [-0.05, y, STAND], 0.17); b.place(tab, 0, [0, y, STAND + 1.3], 0.26); } }
  b.wear = 0; const flames = altar(b, l);
  b.verts.forEach((v, i) => { if (b.mats[i] === M.limned && (v.layer ?? 0) < 4) v.layer = BARE; });
  stone.place(b, 1); const sites: Site[] = own.map((s) => ({ ...s, at: [-s.at[1], s.at[0], s.at[2]], yaw: s.yaw + Math.PI / 2 })); ground(stone, l, -0.05, 0.4);
  { const o = new Builder(), whole = new Builder(); o.wall(l.deep, 1, -x, x, -0.2, top, [{ y: 0, arch: l.east, out: 0, sill: l.low + 0.1 }], M.blocker); whole.place(o, 1); blockers.append(whole); }
  blockers.rect([-x, -0.05, top], [2 * x, 0, 0], [0, l.deep + 0.1, 0], [0, 0, 1], M.blocker);
  return { stone, blockers, sites, flames: flames.map(([x, y, z]): V3 => [-y, x, z]) };
}
/** How far from the axis the figures beside the great window stand, and at what height. */
export const beside = (l: Lady) => (l.east.a + SPLAY + 0.12 + l.half - 0.3) / 2, STAND = 4.95;
/** Two steps and a table with a blue frontal, for that is her colour. */
function altar(b: Builder, l: Lady): V3[] {
  const { reach, wide, near, deep, half, high, step } = TABLE, z = 2 * step, top = z + high, F = near + deep;
  for (let i = 0; i < 2; i++) { const out = reach - i * 0.36, w = wide - i * 0.36, h = (i + 1) * step; b.run(flat([[out, i * step], [out, h - 0.012], [out - 0.012, h]]), [0, -w, 0], [0, w, 0], [-1, 0, 0], [0, 0, 1]); for (const s of [-1, 1]) b.rect([-out, s * w, i * step], [out, 0, 0], [0, 0, step], [0, s, 0], M.dressed); b.rect([-out, -w, h], [out, 0, 0], [0, 2 * w, 0], [0, 0, 1], M.dressed); }
  b.block([-F + 0.06, -half + 0.05, z], [-near, half - 0.05, top - 0.1], M.dressed); b.block([-F, -half, top - 0.09], [-near + 0.02, half, top - 0.004], M.dressed);
  hanging(b, -F - 0.022, -half + 0.01, half - 0.01, z + 0.03, top - 0.02, 2, 0.012, z); hanging(b, -F - 0.036, -half + 0.005, half - 0.005, top - 0.16, top, 4, 0.006, z); for (const s of l.style === 'perp' ? [-0.7, 0, 0.7] : [-0.62, 0.62]) hanging(b, -F - 0.034, s * half - 0.05, s * half + 0.05, z + 0.03, top - 0.15, 3, 0.01, z);
  b.rect([-F - 0.03, -half - 0.02, top + 0.004], [deep + 0.02, 0, 0], [0, 2 * half + 0.04, 0], [0, 0, 1], M.cloth); for (const v of b.verts.slice(-4)) v.layer = 4;
  for (const s of [-1, 1]) b.grid(17, 7, M.cloth, (i, j) => { const q = i / 16, v = j / 6, wave = 0.014 * v * Math.sin(q * 15 + s); return { p: [lerp(-F - 0.03, -near - 0.01, q), s * (half + 0.022 + wave), top + 0.004 - v * 0.55], n: unit([-0.25 * v * Math.cos(q * 15 + s), s, 0]), u: q * deep, v: v * 0.55, open: 0.95, layer: 4 }; });
  return [-1, 1].map((s) => candlestick(b, [-near - 0.2, s * 0.86, top], 0.95));
}
/** Room under the vault at `y` from the middle of a wall `half` wide, for the windows to keep clear of. */
export const clearOf = (l: Lady, half: number, y: number, top: number) => { if (l.vault === 'fan') { const u = Math.min(1, (half - Math.abs(y)) / l.half); return l.spring + (l.ridge - l.spring) * Math.sqrt(1 - (1 - u) ** 2.3); } const up = top - l.spring; return heightAt({ a: half, r: (half * half + up * up) / (2 * half), spring: l.spring }, y); };
/** Places for broken figures: which way each looks (quarter turns from -x), how high it was, and half the room it has. */
export function standsOf(l: Lady): { name: string; at: V3; quarters: number; high: number; room: number; reachable: boolean }[] {
  const out: ReturnType<typeof standsOf> = [], put = (name: string, quarters: number, from: [number, number], y: number, x: number, z: number, high: number, room: number, reachable = true) => { const c = [1, 0, -1, 0][quarters], s = [0, 1, 0, -1][quarters]; out.push({ name, quarters, high, room, reachable, at: [l.x + from[0] + c * x - s * y, l.y + from[1] + s * x + c * y, z] }); };
  if (l.style === 'decorated') {
    const row = (name: string, quarters: number, from: [number, number], y0: number, y1: number) => { const { at, half } = seatsIn(l, y0, y1); at.slice(1).forEach((y, i) => put(`${name} ${i}`, quarters, from, y - half, -0.075, LEDGE + 0.005, 0.5, 0.075)); }, h = l.bay / 2;
    for (let k = 0; k < l.bays; k++) for (const s of [1, -1]) row(`${s > 0 ? 'south' : 'north'} seats ${k}`, s > 0 ? 0 : 2, [s * l.half, (k + 0.5) * l.bay], -h + 0.2, h - 0.2);
  }
  const { a, foot } = NICHE, wide = a + 0.12, half = (TABLE.back - wide) / 4;
  for (const s of [-1, 1]) for (const i of [0, 1]) put(`altar ${s} ${i}`, 1, [0, l.long], s * (wide + (2 * i + 1) * half), 0.05, foot + 0.02, 0.92, half - 0.09);
  if (l.style !== 'early') for (const s of [-1, 1]) put(`window ${s}`, 1, [0, l.long], s * beside(l), -0.09, STAND, 1.16, 0.21, false);
  return out;
}
