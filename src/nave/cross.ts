/** Builds the crossing, its tower, and the bays of the transepts. The nave's own parts are used wherever they fit. */
import { Builder, lerp, M, riseOf } from '../geometry/mesh';
import { bothSides, lancets, marbleOf, navePier, pier, strings, upperWall, windowWall, type Bay, type Site } from './build';
import { clustered, impost, plainCapital } from './parts';
import { archOf, EDGE, OUTER, rib, ring, slab, string } from './profiles';
import { fan, vault } from './vaults';
import type { V3 } from '../capital';
import type { Plan } from './plan';

/** First bay of a transept, y pointing away from the crossing: an arch on each side opens into the aisles of the nave and of the eastern arm. */
export function buildJunction(p0: Plan): Bay {
  const { ends } = p0.cross, bay = ends[1] - ends[0], p: Plan = { ...p0, bay }, half = new Builder(), unseen = new Builder(), sites: Site[] = [], h = bay / 2, { spring } = p.arcade, z1 = p.strings[0];
  navePier(half, unseen, sites, p);
  // As wide as the aisle, but no higher than its vault.
  const a = h - 0.56, rise = p.aisle.across - 0.75 - spring, arch = { a, r: (rise * rise + a * a) / (2 * a), spring }, hole = [{ y: 0, arch, out: OUTER, sill: spring }];
  half.arch(archOf(p.style, p.arcade.depth, p.arcade.orders), arch, p.pier.x, 1, 0);
  half.wall(p.wall.nave, -1, -h, h, spring, z1, hole); half.wall(p.wall.aisle, 1, -h, h, spring, z1, hole);
  strings(half, p); upperWall(half, unseen, sites, p);
  return bothSides(half, unseen, sites, p, p.wall.aisle + 0.02, 'vault/boss');
}
/** The other bays of a transept, which has no aisles: a window on each side. */
export function buildFree(p: Plan): Bay {
  const half = new Builder(), unseen = new Builder(), sites: Site[] = [], h = p.bay / 2, x = p.wall.nave, out = p.cross.glass + 0.06, z1 = p.strings[0];
  windowWall(half, p, x, z1);
  strings(half, p); upperWall(half, unseen, sites, p);
  unseen.wall(out, 1, -h, h, -0.2, z1 + 0.1, [{ y: 0, arch: p.aisle.window, out: 0, sill: p.aisle.sill + 0.3 }], M.blocker);
  unseen.rect([out, -h, z1], [p.wall.aisle - out + 0.02, 0, 0], [0, p.bay, 0], [0, 0, 1], M.blocker);
  return bothSides(half, unseen, sites, p, x + 0.1, 'vault/boss');
}

/** The crossing and the tower over it, about its middle. Each side is the same, so one is built and turned. */
export function buildCrossing(p: Plan): Bay {
  const c = p.cross, t = c.tower, side = new Builder(), unseen = new Builder(), sites: Site[] = [], px = p.pier.x, inner = px - c.thick, outer = px + c.thick, marble = marbleOf(p), top = t.ridge + 0.6, moulding = archOf(p.style, c.thick, 4, 0.062);
  // Shafts only where the pier stands clear of the walls that run into it: the half that faces the crossing.
  if (p.style !== 'early') { const feet = moulding.flat().map((q) => [px - c.arch.a - q.p[1], Math.abs(q.p[0])]), out = Math.max(...feet.map((q) => q[0])) + 0.02, slant = Math.max(...feet.map((q) => q[0] + q[1])) + 0.03, foot = px - c.arch.a + 0.03, high = 0.2; clustered(side, p.style, [px, px, 0], foot - 0.1, c.top - high + 0.01, 0.62, p.pier.marble); impost(side, [px, px, 0], out, slant, c.top, high); }
  else pier(side, unseen, sites, [px, px, 0], { ...c, marble, angles: Array.from({ length: 9 }, (_, i) => Math.PI * (1.25 + (i - 4) / 8)), rings: [4.41, 8.4], address: 'crossing pier' });

  // Great arch, with the wall over it inside and out.
  const hole = [{ y: 0, arch: c.arch, out: OUTER, sill: c.top }], reach = c.arch.spring + riseOf(c.arch.a, c.arch.r);
  if (reach + OUTER > Math.min(...Object.values(p.arms).map((q) => q.vault.across)) + 0.6) throw new Error('The great arch is too tall for the vault behind it');
  side.arch(moulding, c.arch, px, 1, 0);
  side.wall(inner, -1, -inner, inner, c.top, t.base, hole);
  side.wall(outer, 1, -outer, outer, c.top, p.tall + 0.3, hole);
  side.run(string, [inner, -inner, t.base], [inner, inner, t.base], [-1, 0, 0], [0, 0, 1]);

  // Tower: a blind arcade, then windows.
  const k0 = p.style === 'norman' ? 1 : p.style === 'perp' ? 1.25 : 2.1, n = p.style === 'norman' ? 5 : Math.min(9, p.triforium.count * 2 + 1), step = (2 * inner) / n, a = step / 2 - 0.1, floor = t.base + 0.35, niches = Array.from({ length: n }, (_, i) => ({ y: (i + 0.5) * step - inner, arch: { a, r: a * k0, spring: t.string - 0.4 - riseOf(a, a * k0) }, out: 0.09, sill: floor }));
  side.wall(inner, -1, -inner, inner, t.base, t.string, niches);
  for (const q of niches) side.arch(EDGE, q.arch, inner, 1, q.y, M.dressed, floor);
  side.rect([inner + 0.16, -inner, floor - 0.1], [0, 2 * inner, 0], [0, 0, t.string - floor], [-1, 0, 0], M.ashlar);
  side.rect([inner, -inner, floor], [0.2, 0, 0], [0, 2 * inner, 0], [0, 0, 1], M.dressed);
  side.run(string, [inner, -inner, t.string], [inner, inner, t.string], [-1, 0, 0], [0, 0, 1]);
  lancets(side, unseen, p, inner, t.glass - inner, inner, [-t.apart, t.apart], t.up, t.string, top);
  unseen.rect([t.glass + 0.04, -outer, p.tall], [0, 2 * outer, 0], [0, 0, t.string - p.tall + 0.1], [1, 0, 0], M.blocker);

  // Shafts in the corners, for the tower's vault.
  const k = 0.8, cap = t.spring - 0.36, at = inner - 0.06;
  ([[-0.1, -0.1], [0.02, -0.2], [-0.2, 0.02]] as const).forEach(([dx, dy], i) => {
    side.shaft([at + dx, at + dy, t.base + 0.05], 0.09 * k, cap - 0.012, i ? M.dressed : marble);
    side.turn(ring(0.09 * k), [at + dx, at + dy, t.string], M.dressed, 32);
    if (p.style !== 'early') plainCapital(side, p.style, [at + dx, at + dy, cap], 0.09 * k, 0.262 * k + 0.02); else sites.push({ address: `tower shaft/capital ${i}`, kind: 'capital', at: [at + dx, at + dy, cap], yaw: Math.PI * (1.25 + [0, 0.25, -0.25][i]), scale: k, marble: false, core: [0, 0, 0], slab: 0 });
  });
  side.turn(slab(0.42, 0.16), [at - 0.04, at - 0.04, cap + 0.262 * k], M.dressed, 48);

  const stone = new Builder(), blockers = new Builder(), all: Site[] = [];
  for (let q = 0; q < 4; q++) {
    stone.place(side, q); blockers.place(unseen, q);
    const turn = (v: V3): V3 => { let r = v; for (let i = 0; i < q; i++) r = [-r[1], r[0], r[2]]; return r; };
    for (const s of sites) all.push({ ...s, address: `${['south', 'east', 'north', 'west'][q]}/${s.address}`, at: turn(s.at), yaw: s.yaw + (q * Math.PI) / 2 });
  }
  const v = inner + 0.01;
  const sides = { x0: true, x1: true, alone: true };
  if (p.style === 'perp') fan(stone, -v, v, 2 * v, t.spring, t.ridge, rib(0.34, 0.3), sides); else vault(stone, -v, v, 2 * v, t.spring, t.ridge, t.ridge - 0.5, t.ridge - 0.5, rib(0.34, 0.3), rib(0.27, 0.27), sides, p.style !== 'norman', p.style === 'decorated' ? 'star' : 'none');
  all.push({ address: 'tower vault/boss', kind: 'boss', at: [0, 0, t.ridge - 0.28], yaw: 0, scale: 2.6, marble: false, core: [0, 0, 0], slab: 0 });
  stone.grid(25, 25, M.floor, (i, j) => { const x = lerp(-c.half, c.half, i / 24), y = lerp(-c.half, c.half, j / 24); return { p: [x, y, 0], n: [0, 0, 1], u: x, v: y, open: 1 }; });
  blockers.rect([-6, -6, top], [12, 0, 0], [0, 12, 0], [0, 0, 1], M.blocker);
  return { stone, blockers, sites: all };
}
