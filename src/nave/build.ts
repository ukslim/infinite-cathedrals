/** Builds the stone of one bay, and lists the places where carving goes. */
import type { Shows, V3 } from '../capital';
import { box, circle, join, trace, type Profile } from '../geometry/profile';
import { Builder, crownOf, fourCentred, lerp, M, unit, type Arch, type Material } from '../geometry/mesh';
import { buds, chevron, clustered, cushion, drawTracery, drum, nookShaft, plainCapital, round, traceryOf } from './parts';
import type { Bars, Plan } from './plan';
import { archOf, base, EDGE, OUTER, rib, ring, slab, splay, string, TRACERY, triforiumSide } from './profiles';
import { wooden } from './ceilings';
import { highVault, vault } from './vaults';
import type { Rose, Side } from './history';
import { drawRose, linesOf, type RoseLines } from './rose';

export interface Site { address: string; kind: 'capital' | 'boss' | /** A boss that looks along `yaw` instead of down. */ 'relief'; at: V3; yaw: number; scale: number; marble: boolean; oak?: boolean; /** Oak under gold leaf. */ gilt?: boolean; /** What is carved there, when that is settled: otherwise the carver chooses. */ shows?: Shows; /** Centre and radius of the pier behind, in the capital's own frame; radius 0 for none. */ core: [number, number, number]; slab: number }

// ---- parts that several places share

/** A round core with shafts standing clear of it, and one slab over all. */
export function pier(b: Builder, unseen: Builder, sites: Site[], c: V3, s: { core: number; ring: number; rim: number; scale: number; capital: number; top: number; marble: Material; /** Where the shafts stand. */ angles: number[]; rings: number[]; address: string }) {
  const { scale: k } = s, [px, h] = c, shaftR = 0.09 * k, capTop = s.capital + 0.262 * k, foot = 0.34;
  b.turn(trace((x, y) => Math.max(box(-1, -1, s.ring + 0.3, foot)(x, y), (x + y - (s.ring + 0.24 + foot)) * 0.707), 0.01, 0.0, s.ring + 0.4, foot + 0.02, 0.006), [px, h, 0], M.dressed, 0, 8);
  b.turn(base(s.core, 1.1), [px, h, foot], M.dressed, 64);
  b.shaft([px, h, foot + 0.35], s.core, s.capital, M.ashlar, 64);
  b.turn(trace(join(box(-1, -1, s.core, 0.0), circle(s.core + 0.004, -0.03, 0.03), (x, y) => (x - s.core - 0.06 * (Math.max(0, y) / 0.22) ** 2) * 0.9), 0.01, -0.08, s.core + 0.2, 0.262 * k, 0.005), [px, h, s.capital], M.dressed, 64);
  b.turn(slab(s.rim, s.top - capTop), [px, h, capTop], M.dressed, 96);
  for (const z of s.rings) b.turn(ring(s.core), [px, h, z], M.dressed, 64);
  s.angles.forEach((a, i) => {
    const at: V3 = [px + Math.cos(a) * s.ring, h + Math.sin(a) * s.ring, 0];
    b.turn(base(shaftR, 0.72), [at[0], at[1], foot], M.dressed, 32);
    b.shaft([at[0], at[1], foot + 0.2], shaftR, s.capital - 0.015, s.marble);
    for (const z of s.rings) b.turn(ring(shaftR), [at[0], at[1], z], s.marble, 32);
    sites.push({ address: `${s.address}/capital ${i}`, kind: 'capital', at: [at[0], at[1], s.capital], yaw: a, scale: k, marble: s.marble === M.marble, core: [-s.ring / k, 0, s.core / k], slab: s.rim / k });
  });
  // The foliage itself is not in the light volume: a plain cone stands in for it.
  unseen.turn([[{ p: [s.ring + 0.1, 0], n: [1, 0], open: 1, along: 0 }, { p: [s.ring + 0.15, 0.262 * k], n: [1, 0], open: 1, along: 1 }]], [px, h, s.capital], M.blocker, 24);
}
export const marbleOf = (p: Plan): Material => (p.pier.marble ? M.marble : M.dressed);
/** The capital of a shaft that stands alone or in a small group. Those of the 13th century are carved one by one, so they are only listed here. */
function head(b: Builder, sites: Site[], p: Plan, at: V3, k: number, yaw: number, address: string, marble = false) {
  if (p.style === 'early') sites.push({ address, kind: 'capital', at, yaw, scale: k, marble, core: [0, 0, 0], slab: 0 });
  else plainCapital(b, p.style, at, 0.09 * k, 0.262 * k + 0.02, M.dressed);
}
/** The pier of the arcade, at the far end of a bay. */
export function navePier(half: Builder, unseen: Builder, sites: Site[], p: Plan) {
  const { x, ring: r, shafts, core, top, capital } = p.pier, at: V3 = [x, p.bay / 2, 0];
  if (p.style === 'norman') { drum(half, at, core, top, top - capital, p.cross.quire * 7 + Math.floor(p.warmth * 50)); return; }
  if (p.style !== 'early') { clustered(half, p.style, at, r, top, top - capital, p.pier.marble); return; }
  pier(half, unseen, sites, at, { ...p.pier, rim: r + 0.3, marble: marbleOf(p), angles: Array.from({ length: shafts }, (_, i) => ((i + 0.5) / shafts) * 2 * Math.PI), rings: [(0.34 + p.pier.capital) / 2], address: 'pier' });
}
/** The stonework of a window with more than one light, in the plane of its glass. */
function fill(half: Builder, arch: Arch, sill: number, bars: Bars, glass: number, y0: number) { drawTracery(half, traceryOf(arch, sill, bars), glass, y0); }
/** Two strings along the wall. */
export function strings(half: Builder, p: Plan) { const h = p.bay / 2; for (const z of p.strings) half.run(string, [p.wall.nave, -h, z], [p.wall.nave, h, z], [-1, 0, 0], [0, 0, 1]); }
/** Rows of lancets high in a wall whose face is at x, their glass `deep` behind it. `at` are the middles of the groups, `up` how far they are raised above the clerestory's. */
export function lancets(half: Builder, unseen: Builder, p: Plan, x: number, deep: number, wide: number, at: number[], up: number, z0: number, z1: number) {
  const cl = p.clerestory, open = 0.13, glass = x + deep, sill = cl.sill + up;
  const holes = at.flatMap((c) => Array.from({ length: cl.lights }, (_, i) => ({ y: c + (i - (cl.lights - 1) / 2) * cl.gap, arch: { ...cl.arch, spring: cl.arch.spring + up + (cl.lights === 3 && i === 1 ? cl.taller : 0) }, out: open + 0.12, sill })));
  half.wall(x, -1, -wide, wide, z0, z1, holes);
  const out = glass + 0.04;
  let from = -wide;
  for (const q of holes) {
    const w = q.arch.a + open + 0.12;
    half.arch(splay(deep, open), q.arch, x, 1, q.y, M.dressed, sill); fill(half, q.arch, sill + 0.06, cl.bars, glass, q.y);
    half.grid(2, 2, M.dressed, (i, j) => ({ p: [i ? glass + 0.02 : x, q.y + (j ? w : -w), sill + (i ? 0.1 : -0.02)], n: unit([-0.2, 0, 1]), u: i, v: j, open: 0.8 }));
    const over = crownOf(q.arch, open + 0.12) + 0.06;
    unseen.wall(glass + 0.03, 1, q.y - w, q.y + w, sill - 0.1, over + 0.1, [{ y: q.y, arch: q.arch, out: 0.0, sill: sill + 0.1 }], M.blocker);
    // Round the windows, the outer face of the wall, to keep the sun out.
    const a = q.y - w;
    if (a > from) unseen.rect([out, from, z0], [0, a - from, 0], [0, 0, z1 - z0], [1, 0, 0], M.blocker);
    from = q.y + w;
    unseen.rect([out, a, z0], [0, from - a, 0], [0, 0, sill - z0], [1, 0, 0], M.blocker); unseen.rect([out, a, over], [0, from - a, 0], [0, 0, z1 - over], [1, 0, 0], M.blocker);
    if (p.style === 'norman') chevron(half, q.arch, x, q.y, open + 0.27, 0.12, 0.03, 2);
  }
  if (from < wide) unseen.rect([out, from, z0], [0, wide - from, 0], [0, 0, z1 - z0], [1, 0, 0], M.blocker);
}
/** Everything above the first string: triforium, clerestory, and the shafts that carry the vault. */
export function upperWall(half: Builder, unseen: Builder, sites: Site[], p: Plan) {
  const h = p.bay / 2, [z1, z2] = p.strings;

  // Triforium: openings in front of a dark passage. By the 15th century the passage has gone, and there are only panels.
  const tri = p.triforium, step = p.bay / tri.count, x = p.wall.nave, blind = p.style === 'perp', edge = blind ? EDGE : triforiumSide, back = blind ? x + 0.15 : tri.back, holes = Array.from({ length: tri.count }, (_, i) => ({ y: (i + 0.5) * step - h, arch: tri.arch, out: blind ? 0.09 : 0.2, sill: tri.sill }));
  half.wall(x, -1, -h, h, z1, z2, holes);
  for (const q of holes) {
    half.arch(edge, tri.arch, x, 1, q.y, M.dressed, tri.sill);
    if (p.style === 'decorated') fill(half, tri.arch, tri.sill, { kind: 'intersecting', lights: 1 }, x + 0.2, q.y);
    if (blind) fill(half, tri.arch, tri.sill, { kind: 'panel', lights: 1, transoms: [tri.sill + 1.15] }, x + 0.13, q.y);
  }
  if (p.style === 'norman') {
    // One wide arch over two small ones, which share a shaft in the middle.
    const { a, spring } = tri.arch, w = a / 2 - 0.13, small = { a: w, r: w, spring }, mid = w + 0.13, d = x + 0.24;
    half.wall(d, -1, -a - 0.1, a + 0.1, spring - 0.01, z2, [-mid, mid].map((y) => ({ y, arch: small, out: 0.09, sill: spring - 0.01 })));
    for (const y of [-mid, mid]) half.arch(EDGE, small, d, 1, y, M.dressed); half.rect([d + 0.2, -a - 0.1, spring], [0, 0.2 + 2 * a, 0], [0, 0, 0.001], [1, 0, 0], M.dressed);
    half.rect([d, -a - 0.1, spring], [0.24, 0, 0], [0, 2 * a + 0.2, 0], [0, 0, -1], M.dressed);
    for (const y of [-a + 0.02, 0, a - 0.02]) { half.shaft([d + 0.11, y, tri.sill], 0.095, spring - 0.3, M.dressed); cushion(half, [d + 0.11, y, spring - 0.3], 0.095, 0.145, 0.2, M.dressed); half.turn(base(0.095, 0.6), [d + 0.11, y, tri.sill], M.dressed, 32); half.block([d - 0.05, y - 0.17, spring - 0.1], [d + 0.27, y + 0.17, spring], M.dressed); }
    chevron(half, tri.arch, x, 0, 0.32, 0.14, 0.036, 2);
  }
  half.rect([back, -h, z1], [0, p.bay, 0], [0, 0, z2 - z1], [-1, 0, 0], M.ashlar);
  half.rect([x, -h, tri.sill], [back - x, 0, 0], [0, p.bay, 0], [0, 0, 1], M.ashlar);
  half.rect([x, -h, z2], [back - x, 0, 0], [0, p.bay, 0], [0, 0, -1], M.ashlar);
  if (!blind) half.wall(x + 0.6, 1, -h, h, tri.sill, z2, holes.map((q) => ({ ...q, out: 0 })));
  if (p.style === 'decorated') buds(half, Array.from({ length: 16 }, (_, i): V3 => [x - 0.045, ((i + 0.5) / 16 - 0.5) * p.bay, z2 - 0.13]), 0.042);

  lancets(half, unseen, p, p.wall.nave, p.clerestory.glass - p.wall.nave, h, [0], 0, z2, p.vault.ridge + 0.2);
  unseen.rect([p.wall.aisle + 0.02, -h, z1 - 0.2], [0, p.bay, 0], [0, 0, z2 - z1 + 0.6], [1, 0, 0], M.blocker);

  vaultShafts(half, sites, p);
}
/** Three shafts that carry the vault, each with a capital: at the far end of a bay. They stand on a corbel at the string, or in the 15th century run up from the floor. */
function vaultShafts(half: Builder, sites: Site[], p: Plan) {
  const h = p.bay / 2, [z1, z2] = p.strings, marble = marbleOf(p), tall = p.style === 'perp', from = tall ? p.pier.top - 0.05 : z1 + 0.12;
  const vk = p.style === 'norman' ? 1 : 0.72, high = 0.262 * vk, vs = p.vault.kind === 'timber' ? p.vault.along - 0.12 : p.vault.spring, vcap = vs - high - 0.17, vx = p.wall.nave - 0.05;
  const cluster: [number, number][] = [[-0.12 * (vk / 0.72), 0], [0, -0.15 * (vk / 0.72)], [0, 0.15 * (vk / 0.72)]];
  cluster.forEach(([dx, dy], i) => {
    half.shaft([vx + dx, h + dy, from], 0.09 * vk, vcap + (p.style === 'early' ? -0.012 : 0), i ? M.dressed : marble);
    for (const z of tall ? [z1, z2] : [z2]) half.turn(ring(0.09 * vk), [vx + dx, h + dy, z], M.dressed, 32);
    head(half, sites, p, [vx + dx, h + dy, vcap], vk, i ? (i === 1 ? -Math.PI / 2 : Math.PI / 2) : Math.PI, `vault shaft/capital ${i}`);
  });
  half.turn(slab(0.36, 0.16), [vx - 0.03, h, vcap + high], M.dressed, 48);
  if (tall) { half.turn(trace(box(-1, -0.03, 0.2, 0.05), 0.01, -0.06, 0.3, 0.08, 0.01), [vx, h, from], M.dressed, 32); return; }
  half.turn(trace(join(circle(0.2, 0.1, 0.035), (x, y) => (x - 0.045 - 0.17 * Math.sqrt(Math.max(0, (y + 0.42) / 0.5))) * 0.8, circle(0.0, -0.42, 0.06)), 0.001, -0.5, 0.4, 0.13, 0.004), [vx - 0.06, h, z1 + 0.02], M.dressed, 40);
}
/** A wall, its face at x, with a window of two lights and a circle, and a bench along its foot. */
export function windowWall(half: Builder, p: Plan, x: number, top: number) {
  const h = p.bay / 2, ai = p.aisle, w = ai.window, aDeep = ai.glass - ai.outer, aWide = p.style === 'norman' ? 0.5 : 0.36, glass = x + aDeep;
  half.wall(x, -1, -h, h, 0, top, [{ y: 0, arch: w, out: aWide + 0.12, sill: ai.sill }]);
  half.arch(splay(aDeep, aWide), w, x, 1, 0, M.dressed, ai.sill);
  half.grid(2, 2, M.dressed, (i, j) => ({ p: [i ? glass + 0.02 : x, (j ? 1 : -1) * (w.a + aWide + 0.12), ai.sill + (i ? 0.32 : -0.02)], n: unit([-0.55, 0, 1]), u: i, v: j, open: 0.9 }));
  half.run(string, [x, -h, ai.sill - 0.16], [x, h, ai.sill - 0.16], [-1, 0, 0], [0, 0, 1]);
  if (ai.bars.kind !== 'plate') { fill(half, w, ai.sill + 0.25, ai.bars, glass, 0); if (p.style === 'norman') { const out = aWide + 0.36; chevron(half, w, x, 0, out, 0.15, 0.04); for (const s of [-1, 1]) nookShaft(half, x - 0.03, s * (w.a + out), ai.sill - 0.12, w.spring + 0.02, 0.075); } }
  else {
    const sub2 = { a: w.a / 2 - 0.02, r: (w.a / 2) * (w.r / w.a), spring: w.spring - 0.12 }, eye = eyeOf(p);
    half.arch(TRACERY, sub2, glass, 1, -w.a / 2, M.dressed); half.arch(TRACERY, sub2, glass, 1, w.a / 2, M.dressed);
    drawTracery(half, { bars: [[[0, ai.sill + 0.25], [0, sub2.spring]]], cusps: [] }, glass, 0);
    half.sweep(TRACERY, 72, M.dressed, (i, q) => { const a = (i / 72) * 2 * Math.PI, r = eye.r + q.p[1]; return { p: [glass + q.p[0], Math.cos(a) * r, eye.z + Math.sin(a) * r], n: [q.n[0], Math.cos(a) * q.n[1], Math.sin(a) * q.n[1]], u: a * eye.r }; });
  }
  // A bench runs along the wall.
  half.rect([x - 0.42, -h, 0], [0, p.bay, 0], [0, 0, 0.44], [-1, 0, 0], M.ashlar);
  half.run(trace(join(box(-1, -0.03, 0.43, 0.03), circle(0.43, 0, 0.03)), 0.001, -0.06, 0.5, 0.05, 0.004), [x, -h, 0.45], [x, h, 0.45], [-1, 0, 0], [0, 0, 1]);
}

// ---- the bay

export interface Bay { stone: Builder; /** Never drawn: roofs, and stand-ins for carving. Only for shadow and bounced light. */ blockers: Builder; sites: Site[] }

/** Shafts on the aisle wall, opposite a pier. */
function aisleShafts(half: Builder, sites: Site[], p: Plan) {
  const h = p.bay / 2, ai = p.aisle, k = p.pier.scale, shaftR = 0.09 * k, marble = marbleOf(p), cap = p.style === 'early' ? p.pier.capital : p.pier.top - 0.18 - 0.262 * k, capTop = cap + 0.262 * k;
  ([[-0.14, 0], [0.02, -0.19], [0.02, 0.19]] as [number, number][]).forEach(([dx, dy], i) => {
    const c: V3 = [ai.outer - 0.06 + dx, h + dy, 0.48];
    half.turn(base(shaftR, 0.72), c, M.dressed, 32);
    half.shaft([c[0], c[1], 0.66], shaftR, cap + (p.style === 'early' ? -0.015 : 0), marble);
    head(half, sites, p, [c[0], c[1], cap], k, i ? (i === 1 ? -Math.PI / 2 : Math.PI / 2) : Math.PI, `respond/capital ${i}`, p.pier.marble);
  });
  half.turn(slab(0.46, p.pier.top - capTop), [ai.outer - 0.06, h, capTop], M.dressed, 64);
}
/** Upright panels on the wall over a Perpendicular arch, cut off where they meet it. */
function spandrels(half: Builder, p: Plan) {
  const x = p.wall.nave - 0.006, h = p.bay / 2, top = p.strings[0] - 0.16, d = 0.49, arch = { ...p.arcade, a: p.arcade.a + d, r: p.arcade.r + d }, n = 10, bead = trace(join(circle(0, 0, 0.026), box(-0.014, -0.045, 0.014, 0.2)), -0.05, -0.06, 0.05, 0.03, 0.003, 0.0004);
  for (let i = 1; i < n; i++) { const y = lerp(-h, h, i / n), foot = Math.abs(y) < arch.a ? Math.max(arch.spring, crownAt(arch, y)) : arch.spring; if (foot < top - 0.2) half.run(bead, [x, y, foot], [x, y, top], [0, 1, 0], [1, 0, 0]); }
  half.run(bead, [x, -h, top], [x, h, top], [0, 0, 1], [1, 0, 0]);
}
const crownAt = (arch: Arch, y: number) => arch.spring + Math.sqrt(Math.max(0, arch.r ** 2 - (Math.abs(y) + arch.r - arch.a) ** 2));
export function buildBay(p: Plan): Bay {
  const half = new Builder(), unseen = new Builder(), sites: Site[] = [], h = p.bay / 2, { x: px } = p.pier;
  navePier(half, unseen, sites, p);

  // Arcade and the wall over it.
  const arc = p.arcade, prof = archOf(p.style, arc.depth, arc.orders), z1 = p.strings[0], x = p.wall.nave;
  half.arch(prof, arc, px, 1, 0);
  if (p.style === 'norman') chevron(half, arc, x, 0, 0.62, 0.17, 0.044, 3, h);
  if (p.style === 'decorated') buds(half, round(arc, x - 0.02, 0, 0.66, 0.19), 0.046);
  if (p.style === 'perp') spandrels(half, p);
  const hole = [{ y: 0, arch: arc, out: OUTER, sill: arc.spring }];
  half.wall(p.wall.nave, -1, -h, h, arc.spring, z1, hole);
  half.wall(p.wall.aisle, 1, -h, h, arc.spring, z1, hole);
  strings(half, p);

  upperWall(half, unseen, sites, p);

  // Aisle: outer wall, responds, and its own vault.
  const ai = p.aisle, w = ai.window, headTop = Math.max(ai.along, ai.ridge) + 0.3;
  windowWall(half, p, ai.outer, headTop);

  aisleShafts(half, sites, p);
  const heavy = p.style === 'norman'; vault(half, ai.inner, ai.outer, p.bay, p.pier.top, ai.ridge, ai.across, ai.along, heavy ? rib(0.46, 0.26) : rib(0.26, 0.24), heavy ? rib(0.34, 0.24) : rib(0.2, 0.2), { x0: false, x1: true }, p.style === 'decorated' || p.style === 'perp', p.style === 'decorated' ? 'star' : p.style === 'perp' ? 'net' : 'none');
  if (!heavy) sites.push({ address: 'aisle vault/boss', kind: 'boss', at: [(ai.inner + ai.outer) / 2, 0, ai.ridge - 0.2], yaw: 0, scale: 1.25, marble: false, core: [0, 0, 0], slab: 0 });

  // Roofs and outer walls, to keep the sun out.
  const roof = headTop, out = ai.glass + 0.06;
  unseen.rect([p.wall.aisle, -h, roof], [out - p.wall.aisle, 0, 0], [0, p.bay, 0], [0, 0, 1], M.blocker);
  unseen.wall(out, 1, -h, h, -0.2, roof, [{ y: 0, arch: w, out: 0, sill: ai.sill + 0.3 }], M.blocker);
  return bothSides(half, unseen, sites, p, ai.outer + 0.1, 'nave vault/boss');
}
/** Half a bay and its mirror image, then what crosses the middle: vault, floor and roof. */
export function bothSides(half: Builder, unseen: Builder, sites: Site[], p: Plan, wide: number, boss: string): Bay {
  const stone = new Builder(), blockers = new Builder(), all: Site[] = [], h = p.bay / 2, v = p.vault;
  for (const [side, mirror] of [['south', false], ['north', true]] as const) {
    stone.append(half, mirror); blockers.append(unseen, mirror);
    for (const s of sites) all.push({ ...s, address: `${side}/${s.address}`, at: mirror ? [-s.at[0], s.at[1], s.at[2]] : s.at, yaw: mirror ? Math.PI - s.yaw : s.yaw });
  }
  // A Norman vault has no bosses, and a ceiling has nowhere for them.
  const oak = v.kind === 'barrel' || v.kind === 'beams', joints = oak ? [] : highVault(stone, p); if (oak) all.push(...wooden(stone, p, boss));
  if (p.style !== 'norman') joints.forEach(([x, y, z], i) => all.push({ address: i ? `${boss} ${i}` : boss, kind: 'boss', at: [x, y, z - (i ? 0.17 : 0.25)], yaw: 0, scale: i ? 0.95 : 1.9, marble: false, core: [0, 0, 0], slab: 0 }));
  const across = Math.ceil(wide * 2.2);
  stone.grid(across + 1, 6, M.floor, (i, j) => { const x = lerp(-wide, wide, i / across), y = lerp(-h, h, j / 5); return { p: [x, y, 0], n: [0, 0, 1], u: x, v: y, open: 1 }; });
  blockers.rect([-6, -h, v.ridge + 0.2], [12, 0, 0], [0, p.bay, 0], [0, 0, 1], M.blocker);
  return { stone, blockers, sites: all };
}
/** Half-width, bottom and top of the pictures that fill the windows of the aisles and of the clerestory. */
export function panesOf(p: Plan) {
  const { window: w, sill, glass } = p.aisle, c = p.clerestory;
  return { aisle: { x: glass, a: w.a, z0: sill + 0.2, z1: crownOf(w) }, clerestory: { x: c.glass, a: p.bay / 2, z0: c.sill, z1: c.sill + 5 } };
}
/** Windows that fill an end wall, in rows from the bottom up. `picture` is the half-width, bottom and top of the glass that covers them all, and `lights` and `pitch` say how that is divided. */
export interface End { rows: { z0: number; holes: { y: number; arch: Arch; sill: number }[] }[]; splay: number; bars: Bars; picture: [number, number, number]; lights: number; pitch: number; half: number; /** How far the middle light stands above the others. */ middle: number; /** A round window over them, and the height of its middle. */ rose?: { side: Side; made: Rose; z: number; lines: RoseLines } }
const lancetEnd = (count: number, pitch: number, a: number, r: number, spring: number, middle: number, sill: number, splay: number, picture: End['picture']): End => ({ rows: [{ z0: 0, holes: Array.from({ length: count }, (_, i) => ({ y: (i - (count - 1) / 2) * pitch, arch: { a, r, spring: spring + (i === (count - 1) / 2 ? middle : 0) }, sill })) }], splay, bars: { kind: 'none', lights: 1 }, picture, lights: count, pitch, half: a, middle });
/** What fills the end wall of an arm. With `narrow`, five tall lights all alike, as in the north transept at York. */
export function endOf(p: Plan, narrow = false): End {
  const none: Bars = { kind: 'none', lights: 1 };
  if (p.style === 'early') return narrow ? lancetEnd(5, 1.62, 0.5, 1.4, 13.3, 0, 5.2, 0.17, [3.9, 5.2, 14.6]) : lancetEnd(3, 2.62, 0.86, 2.35, 11.6, 2, 5.9, 0.24, [3.6, 5.9, 16.2]);
  if (p.style === 'norman') return { rows: [{ z0: 0, holes: [-1, 0, 1].map((i) => ({ y: i * 2.7, arch: { a: 0.68, r: 0.68, spring: 8.3 }, sill: 5.6 })) }, { z0: 10.0, holes: [-1, 0, 1].map((i) => ({ y: i * 2.7, arch: { a: 0.68, r: 0.68, spring: i ? 12.6 : 13.6 }, sill: 10.7 })) }], splay: 0.38, bars: none, picture: [3.6, 5.6, 14.4], lights: 3, pitch: 2.7, half: 0.68, middle: 0 };
  // One great window, as wide as the wall allows.
  const a = 3.3, perp = p.style === 'perp', arch: Arch = perp ? fourCentred(a, 12.0) : { a, r: a * 1.42, spring: 10.4 }, sill = perp ? 4.6 : 5.0, lights = perp ? (narrow ? 6 : 8) : narrow ? 5 : 7, bars: Bars = perp ? { kind: 'panel', lights, transoms: [7.0, 9.4] } : { kind: narrow ? 'reticulated' : p.aisle.bars.kind, lights };
  return { rows: [{ z0: 0, holes: [{ y: 0, arch, sill }] }], splay: 0.3, bars, picture: [a, sill, crownOf(arch)], lights, pitch: (2 * a) / lights, half: a / lights, middle: 0 };
}
/** The end of a transept: like any other, unless history put a round window in its gable. Then short lights stand in a row below it. */
export function gableOf(p: Plan, side: Side): End {
  const made = p.history.roses[side]; if (!made) return endOf(p, side === 'north');
  const lines = linesOf(p, side, made), z = p.strings[0] + 0.42 + ROSE_SPLAY + lines.r, [count, pitch, a, r, spring] = { norman: [3, 2.3, 0.6, 0.6, 7.7], early: [5, 1.6, 0.48, 1.3, 7.5], decorated: [5, 1.6, 0.56, 1.05, 7.45], perp: [6, 1.36, 0.52, 0.72, 7.75] }[p.style], sill = 5.2;
  return { ...lancetEnd(count, pitch, a, r, spring, 0, sill, 0.15, [Math.max(lines.r, ((count - 1) / 2) * pitch + a) + 0.02, sill, z + lines.r + 0.02]), bars: { kind: p.style === 'decorated' || p.style === 'perp' ? 'intersecting' : 'none', lights: 1 }, rose: { side, made, z, lines } };
}
const ROSE_SPLAY = 0.26;
export const END_DEPTH = 0.62;
/** The wall that closes an arm of the building, at y = 0 and facing +y: tall windows over a blind arcade. `inner` is half the width of the main vessel, `wide` of the whole wall. */
export function buildEnd(p: Plan, l: End = endOf(p), inner = p.pier.x, wide = 13, n = 9, /** A doorway through the foot of it, and the mouldings round that. */ door?: { arch: Arch; reach: number; thick: number; sides: Profile; /** Not in the middle, but in the wall of an aisle. */ aside?: number }, /** Aisles whose end is painted, so that no moulding may cross it. */ painted: number[] = []): Builder {
  // Built facing -x like the side walls, then turned a quarter.
  const b = new Builder(), top = p.tall + 0.4, deep = END_DEPTH, sill = l.rows[0].holes[0].sill, out = l.splay + 0.12;
  const far = door?.aside, middle = far === undefined ? door : undefined;
  for (const [x0, x1] of [[-wide, -inner], [inner, wide]]) b.wall(0, -1, x0, x1, 0, top, door && far !== undefined && x0 < far && far < x1 ? [{ y: far, arch: door.arch, out: door.reach, sill: 0 }] : []);
  l.rows.forEach(({ z0, holes }, i) => {
    b.wall(0, -1, -inner, inner, i ? z0 : sill - 0.3, l.rows[i + 1]?.z0 ?? (l.rose ? p.strings[0] : top), holes.map((q) => ({ ...q, out })));
    for (const h of holes) {
      b.arch(splay(deep, l.splay), h.arch, 0, 1, h.y, M.dressed, h.sill); fill(b, h.arch, h.sill + 0.1, l.bars, deep, h.y);
      const w = h.arch.a + out;
      b.grid(2, 2, M.dressed, (i, j) => ({ p: [i ? deep + 0.02 : 0, h.y + (j ? w : -w), h.sill + (i ? 0.2 : -0.02)], n: unit([-0.35, 0, 1]), u: i, v: j, open: 0.9 }));
      if (p.style === 'norman') chevron(b, h.arch, 0, h.y, out + 0.2, 0.13, 0.036, 2);
    }
  });
  if (l.rose) { drawRose(b, l.rose.lines, l.rose.made.kind, l.rose.z, deep, splay(deep, ROSE_SPLAY), ROSE_SPLAY + 0.12, inner, p.strings[0], top); b.run(string, [0, -inner, p.strings[0]], [0, inner, p.strings[0]], [-1, 0, 0], [0, 0, 1]); }
  b.run(string, [0, painted.includes(-1) ? -inner : -wide, sill - 0.3], [0, painted.includes(1) ? inner : wide, sill - 0.3], [-1, 0, 0], [0, 0, 1]);
  // Blind arcade: shallow arches on the wall below.
  const step = (2 * inner) / n, a = step / 2 - 0.09, shape: Arch = p.style === 'norman' ? { a, r: a, spring: 3.0 } : p.style === 'perp' ? { a, r: a * 1.2, spring: 3.3 } : { a, r: a * 1.9, spring: 3.1 }, niches = Array.from({ length: n }, (_, i) => ({ y: (i + 0.5) * step - inner, arch: shape, out: 0.09, sill: 0.8 })).filter((q) => !middle || Math.abs(q.y) - step / 2 > middle.arch.a + middle.reach);
  b.wall(0, -1, -inner, inner, 0, sill - 0.3, middle ? [...niches.filter((q) => q.y < 0), { y: 0, arch: middle.arch, out: middle.reach, sill: 0 }, ...niches.filter((q) => q.y > 0)] : niches);
  if (door) b.arch(door.sides, door.arch, door.thick, 1, far ?? 0, M.dressed, 0);
  for (const q of niches) { b.arch(EDGE, q.arch, 0, 1, q.y, M.dressed, 0.8); if (p.style === 'perp') fill(b, q.arch, 0.8, { kind: 'panel', lights: 2, transoms: [2.0] }, 0.14, q.y); if (p.style === 'decorated') fill(b, q.arch, 0.8, { kind: 'intersecting', lights: 1 }, 0.13, q.y); }
  const gap = middle ? middle.arch.a + middle.reach + 0.05 : 0; // behind the niches, but not across a doorway
  for (const [y0, y1] of middle ? [[-inner, -gap], [gap, inner]] : [[-inner, inner]]) { b.rect([0.16, y0, 0.7], [0, y1 - y0, 0], [0, 0, sill - 1.1], [-1, 0, 0], M.ashlar); b.rect([0, y0, 0.8], [0.2, 0, 0], [0, y1 - y0, 0], [0, 0, 1], M.dressed); }
  const turned = new Builder(); turned.place(b, 3);
  return turned;
}
/** The west or east wall, with half a pier on each side to carry the last arch, and half the shafts for the vaults. */
export function buildNaveEnd(p: Plan, door?: Parameters<typeof buildEnd>[5], painted?: number[]): Bay {
  const at = { ...p, bay: 0 }, half = new Builder(), unseen = new Builder(), sites: Site[] = [], stone = new Builder(), blockers = new Builder(), all: Site[] = [];
  navePier(half, unseen, sites, at); vaultShafts(half, sites, at); aisleShafts(half, sites, at);
  for (const [side, mirror] of [['south', false], ['north', true]] as const) {
    stone.append(half, mirror); blockers.append(unseen, mirror);
    for (const s of sites) if (s.at[1] > -0.05) all.push({ ...s, address: `${side}/${s.address}`, at: mirror ? [-s.at[0], s.at[1], s.at[2]] : s.at, yaw: mirror ? Math.PI - s.yaw : s.yaw });
  }
  stone.append(buildEnd(p, endOf(p), p.pier.x, 13, 9, door, painted), false);
  return { stone, blockers, sites: all };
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
