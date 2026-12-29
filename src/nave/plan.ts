/** The dimensions and choices of the building, from the salt. Metres; x across (south is +x), y along (east is +y), z up; y = 0 is the middle of the nave's middle bay. */
import { stream } from '../rng';
import { riseOf, type Arch } from '../geometry/mesh';

/** Where the nave meets the transepts, and what lies beyond. Distances along the transepts are measured from the middle of the crossing. */
export interface Cross {
  /** Middle of the crossing along the nave, and half the length it takes up between the nave and the eastern arm. */ y: number; half: number;
  /** The four great arches, half the thickness of the walls they pierce, and the piers. */ arch: Arch; thick: number; core: number; ring: number; rim: number; scale: number; capital: number; top: number;
  /** Ends of the transept's bays: the first is as wide as the aisles that open into it. */ ends: number[]; gable: number;
  /** x across the transept of the glass in its lower windows. */ glass: number;
  /** Tower: floor of its lowest stage, string over that, height its windows are raised above the clerestory's, their distance from its middle, springing and ridge of its vault. */
  tower: { base: number; string: number; up: number; apart: number; glass: number; spring: number; ridge: number };
  /** Bays east of the crossing. */ quire: number;
}
export interface Plan {
  cross: Cross;
  salt: string;
  /** Length of a bay, and how many there are each way from the middle one. */
  bay: number; reach: number;
  /** Centre of the pier across the nave, faces of the wall above it, and the walls of the aisle. */
  pier: { x: number; core: number; ring: number; shafts: number; scale: number; marble: boolean; capital: number; top: number };
  wall: { nave: number; aisle: number };
  arcade: Arch & { depth: number; orders: number };
  strings: [number, number];
  triforium: { count: number; arch: Arch; sill: number; back: number };
  clerestory: { arch: Arch; sill: number; glass: number; lights: 1 | 2 | 3; gap: number; /** How much the middle one of three stands above the others. */ taller: number };
  vault: { spring: number; ridge: number; across: number; along: number; x: number; /** A rib along the crown, as at Lincoln, or none, as at Wells and Salisbury. */ ridgeRib: boolean };
  aisle: { inner: number; outer: number; glass: number; ridge: number; across: number; along: number; window: Arch; sill: number };
  /** 0..1: colour of the stone, from grey to warm. */
  warmth: number;
  limewash: number;
  /** Tint of the building stone, multiplied into its colour. */
  stone: [number, number, number];
  /** Floor: 0 flags with some dark ones, 1 plain flags, 2 marble squares laid cornerwise, 3 squares with small black ones at the corners. */
  floor: 0 | 1 | 2 | 3;
  /** Whether the great windows have a red ground instead of a blue one. */
  ruby: boolean;
  /** How strong the painting on the vault still is; 0 for a vault that never had any. */
  painted: number;
}
/** Roughly the main building stones of English cathedrals: cream, honey and grey limestones, then buff, pink and red sandstones. */
const STONES: [number, number, number][] = [[1.04, 1.02, 0.97], [1.08, 1.0, 0.84], [0.94, 0.98, 0.98], [1.02, 0.95, 0.83], [1.06, 0.91, 0.83], [1.0, 0.76, 0.66]];

export function planOf(salt: string): Plan {
  const look = stream(salt, 'nave', 'look'), g = stream(salt, 'nave', 'plan'), bay = g.range(4.7, 5.25), pierX = 5.1, top = 4.62, a = bay / 2 - 0.56, r = a * g.range(2.0, 2.5);
  const count = g.pick([2, 3, 3, 4]), ta = (bay / count) * 0.29, lights = g.pick([1, 2, 3, 3] as const), ca = lights === 1 ? 1.05 : lights === 2 ? 0.52 : 0.42, gap = 2 * (ca + 0.25);
  const arcTop = top + riseOf(a, r) + 0.69, low = Math.max(9.05, arcTop + 0.2), wa = g.range(1.15, 1.35), wr = wa * g.range(1.8, 2.3);
  const vault = { ridgeRib: look.chance(0.5), spring: 13.0, ridge: g.range(20.0, 20.6), across: g.range(19.7, 20.2), along: g.range(19.2, 19.6), x: pierX - 0.63 }, sill = low + 4.75, reach = 5;
  // The nave's last pier is half buried in the pier of the crossing, and carries the last arch. The transept meets it the same way.
  const c = stream(salt, 'crossing', 'plan'), lap = 0.59, half = pierX + lap, aisleEnd = 11.6 + 0.56, bays = c.pick([1, 2, 2]), ends = [half, aisleEnd, ...Array.from({ length: bays }, (_, i) => aisleEnd + (i + 1) * bay)], base = vault.ridge + 0.7, wide = 3.75, rise = Math.min(vault.across, vault.ridge) - 0.85 - vault.spring;
  const cross: Cross = {
    y: (reach + 0.5) * bay + half, half, thick: 0.75, core: 0.95, ring: 1.15, rim: 1.5, scale: 1.1, capital: 12.27, top: 13.0,
    arch: { a: wide, r: (rise * rise + wide * wide) / (2 * wide), spring: 13.0 }, ends, gable: ends[ends.length - 1], glass: pierX - 0.1,
    tower: { base, string: base + 2.5, up: base + 2.9 - sill, apart: 2.1, glass: pierX + 0.15, spring: base + 5.6, ridge: base + c.range(11, 12) }, quire: c.pick([3, 4, 4, 5]),
  };
  return {
    cross, salt, bay, reach,
    pier: { x: pierX, core: 0.5, ring: 0.65, shafts: look.pick([4, 6, 8, 8]), scale: 0.84, marble: g.chance(0.75), capital: 4.2, top },
    wall: { nave: pierX - 0.62, aisle: pierX + 0.62 },
    arcade: { a, r, spring: top, depth: 0.62, orders: 3 },
    strings: [low, low + 3.55],
    triforium: { count, sill: low + 0.3, back: pierX + 0.5, arch: { a: ta, r: ta * g.range(2.2, 3.2), spring: low + 1.85 } },
    clerestory: { lights, gap, taller: 0.95, sill, glass: pierX + 0.28, arch: { a: ca, r: ca * g.range(2.2, 2.8), spring: low + (lights === 1 ? 6.9 : 6.05) } },
    vault,
    aisle: { inner: pierX + 0.66, outer: 11.6, glass: 12.12, ridge: 9.0, across: 8.75, along: 8.85, window: { a: wa, r: wr, spring: g.range(4.7, 5.1) }, sill: 2.35 },
    warmth: g.next(), limewash: g.chance(0.5) ? g.range(0.5, 0.9) : g.range(0, 0.25),
    stone: look.pick([0, 0, 1, 1, 2, 2, 3, 4, 5].map((i) => STONES[i])), floor: look.pick([0, 1, 1, 2, 3] as const), ruby: look.chance(0.3), painted: look.chance(0.5) ? look.range(0.55, 0.95) : 0,
  };
}
