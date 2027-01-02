/** The dimensions and choices of the building, from the salt. Metres; x across (south is +x), y along (east is +y), z up; y = 0 is the middle of the nave's middle bay. */
import { stream } from '../rng';
import { crownOf, fourCentred, type Arch } from '../geometry/mesh';
import { ARMS, historyOf, unshrined, type Arm, type History, type Style } from './history';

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
/** A vaulted or roofed room without aisles, built from bays and two ends. Heights and widths are from its own axis: x across, y along. */
export interface Hall {
  style: Style; /** Half its width between the walls, the length of a bay and how many, and from one end wall to the other. */ half: number; bay: number; bays: number; long: number;
  /** As in `Plan.vault`; or a wagon roof of oak, where `across` and `along` say nothing. */ vault: 'four' | 'star' | 'net' | 'fan' | 'wagon'; spring: number; ridge: number; across: number; along: number;
  /** One window to a bay on each side, and the great one in the end wall, a little wider than it is a wall. */ window: Arch; sill: number; bars: Bars; east: Arch; low: number; eastBars: Bars; /** From the face of a wall to its glass. */ deep: number;
  marble: boolean; /** Whether its floor is of patterned tiles. */ tiled: boolean;
}
/** The chapter house: eight or ten sides about its middle, one of them facing the transept, with a passage between. Or a hall, whose door is in one end; then `wall` is half its length and `corner` half its width. */
export interface Chapter {
  sides: 4 | 8 | 10; hall?: Hall; /** Norman, and round within its ten sides, as at Worcester. */ round: boolean;
  style: Style; /** Its middle. */ x: number; y: number;
  /** From the middle to the face of a wall, to a corner, to the glass, and half the length of a side. */ wall: number; corner: number; glass: number; half: number;
  /** The doorway, the same at both ends of the passage, how far its mouldings reach, and half the thickness of the walls it pierces. */ door: Arch; reach: number; thick: number;
  /** Ends of the passage, from the middle, and half its width. */ passage: [number, number]; narrow: number;
  /** Whether a pier stands in the middle, and how far from its middle, or from a corner, the ribs begin. */ pier: boolean; root: number;
  spring: number; ridge: number; /** How much higher the vault is in the middle, where no pier holds it. */ crown: number;
  sill: number; window: Arch; bars: Bars; ribs: number; /** Round the pier. */ shafts: number; seats: number; marble: boolean;
}
/** The cloister: four vaulted walks round a square garden, south of the nave. It is reached from the chapter house's passage by way of a slype, a dark walk with walls on both sides. */
export interface Cloister {
  /** The Norman one has an arcade on pairs of shafts and a roof of oak: see `pentice.ts`. */ style: Style; /** Middle of the garden. */ x: number; y: number;
  /** Width of a walk, which is also the length of its bays; how many bays to a side; from the middle to the inner face of the arcade; and how thick that is. */ wide: number; bays: number; half: number; thick: number;
  /** The slype: ends along y, and where along x it and the doorway to it have their middle. */ slype: [number, number]; mid: number;
  /** Openings to the garden: the arch, the low wall under it, and the stonework in it. */ arch: Arch; sill: number; bars: Bars;
  /** With a vault of `oak` there is none, but a roof that leans on the wall at the back, where it is `ridge` high. */ vault: 'four' | 'star' | 'net' | 'fan' | 'oak'; spring: number; ridge: number; /** Only under oak: small arches to a bay, whether those on the back wall cross, and whether the shafts are of marble. */ arches: number; crossed: boolean; marble: boolean; /** Foot of the parapet, and top of the wall at the back, where the roof ends. */ eaves: number; back: number;
  /** Whether a spire stands on the tower, which can be seen from the garden. */ spire: boolean;
}
/** The Lady chapel: one vaulted room without aisles, beyond the east wall and joined to it by a low passage, so that the great window over the altar keeps its light. Heights and widths are from its own axis. */
export interface Lady extends Hall {
  /** Its axis, and the inner face of its west wall. */ x: number; y: number;
  /** As in the chapter house: the doorway at both ends of the passage, how far its mouldings reach, half the thickness of the walls it pierces, the ends of the passage measured along the axis, and half its width. */ door: Arch; reach: number; thick: number; passage: [number, number]; narrow: number;
  vault: Exclude<Hall['vault'], 'wagon'>; /** Seats to a bay. */ seats: number;
}
/** Stonework that fills a window: how it is set out, how many lights, and the heights of any bars across them. */
export interface Bars { kind: 'none' | 'plate' | 'geometric' | 'intersecting' | 'reticulated' | 'panel'; lights: number; transoms?: number[] }
/**
 * One arm of the building. Whatever its style, an arm keeps to the same frame as the others, so that they meet: the length of a bay, the planes of the walls
 * and the glass, the heights of the strings, and where the high vault springs.
 */
export interface Plan {
  cross: Cross; chapter: Chapter; cloister: Cloister; lady: Lady;
  salt: string; history: History; style: Style; arms: Record<Arm, Plan>;
  /** Ridge of the tallest high vault in the building. */ tall: number;
  /** Length of a bay, and how many there are each way from the middle one. */
  bay: number; reach: number;
  /** Centre of the pier across the nave, faces of the wall above it, and the walls of the aisle. */
  pier: { x: number; core: number; ring: number; shafts: number; scale: number; marble: boolean; capital: number; top: number };
  wall: { nave: number; aisle: number };
  arcade: Arch & { depth: number; orders: number };
  strings: [number, number];
  triforium: { count: number; arch: Arch; sill: number; back: number };
  clerestory: { bars: Bars; arch: Arch; sill: number; glass: number; lights: 1 | 2 | 3; gap: number; /** How much the middle one of three stands above the others. */ taller: number };
  vault: { kind: 'four' | 'star' | 'net' | 'fan' | 'timber' | 'barrel' | 'beams'; /** Whether a barrel is painted. */ blue?: boolean; spring: number; ridge: number; across: number; along: number; x: number; /** A rib along the crown, as at Lincoln, or none, as at Wells and Salisbury. */ ridgeRib: boolean };
  aisle: { inner: number; outer: number; glass: number; ridge: number; across: number; along: number; window: Arch; bars: Bars; sill: number };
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

/** What the styles do differently. `h` is half a bay, `low` the height of the lower string. */
type Choice = Pick<Plan, 'pier' | 'arcade' | 'triforium' | 'clerestory' | 'vault'> & { aisle: Pick<Plan['aisle'], 'ridge' | 'across' | 'along' | 'window' | 'bars' | 'sill'> };
const PIER_X = 5.1;
const STYLES: Record<Style, (salt: string, bay: number) => (low: number) => Choice> = {
  norman: (salt, bay) => {
    const g = stream(salt, 'style', 'norman'), h = bay / 2, a = h - 0.68, top = 5.32, ta = h * 0.6, timber = g.chance(0.5), wa = g.range(0.78, 0.92), ridge = g.range(18.2, 18.7);
    return (low) => ({
      pier: { x: PIER_X, core: 0.78, ring: 0.82, shafts: 0, scale: 1, marble: false, capital: 4.78, top },
      arcade: { a, r: a, spring: top, depth: 0.62, orders: 2 },
      triforium: { count: 1, sill: low + 0.3, back: PIER_X + 0.5, arch: { a: ta, r: ta, spring: low + 1.42 } },
      clerestory: { lights: 1, gap: 0, taller: 0, sill: low + 4.75, glass: PIER_X + 0.28, bars: { kind: 'none', lights: 1 }, arch: { a: 0.62, r: 0.62, spring: low + 6.1 } },
      vault: timber ? { kind: 'timber', ridgeRib: false, spring: 13, ridge: 19.2, across: 19.2, along: 18.0, x: PIER_X - 0.63 } : { kind: 'four', ridgeRib: false, spring: 13, ridge, across: ridge - 0.4, along: ridge - 0.9, x: PIER_X - 0.63 },
      aisle: { ridge: 9.0, across: 8.75, along: 8.3, sill: 2.6, bars: { kind: 'none', lights: 1 }, window: { a: wa, r: wa, spring: g.range(5.3, 5.7) } },
    });
  },
  early: (salt, bay) => {
    const g = stream(salt, 'nave', 'plan'), look = stream(salt, 'nave', 'look'), a = bay / 2 - 0.56, top = 4.62, r = a * g.range(2.0, 2.5), count = g.pick([2, 3, 3, 4]), ta = (bay / count) * 0.29, lights = g.pick([1, 2, 3, 3] as const), ca = lights === 1 ? 1.05 : lights === 2 ? 0.52 : 0.42, wa = g.range(1.15, 1.35), wr = wa * g.range(1.8, 2.3);
    const vault: Plan['vault'] = { kind: 'four', ridgeRib: look.chance(0.5), spring: 13.0, ridge: g.range(20.0, 20.6), across: g.range(19.7, 20.2), along: g.range(19.2, 19.6), x: PIER_X - 0.63 }, tr = ta * g.range(2.2, 3.2), cr = ca * g.range(2.2, 2.8), marble = g.chance(0.75), ws = g.range(4.7, 5.1), shafts = look.pick([4, 6, 8, 8]);
    return (low) => ({
      pier: { x: PIER_X, core: 0.5, ring: 0.65, shafts, scale: 0.84, marble, capital: 4.2, top },
      arcade: { a, r, spring: top, depth: 0.62, orders: 3 },
      triforium: { count, sill: low + 0.3, back: PIER_X + 0.5, arch: { a: ta, r: tr, spring: low + 1.85 } },
      clerestory: { lights, gap: 2 * (ca + 0.25), taller: 0.95, sill: low + 4.75, glass: PIER_X + 0.28, bars: { kind: 'none', lights: 1 }, arch: { a: ca, r: cr, spring: low + (lights === 1 ? 6.9 : 6.05) } },
      vault, aisle: { ridge: 9.0, across: 8.75, along: 8.85, sill: 2.35, bars: { kind: 'plate', lights: 2 }, window: { a: wa, r: wr, spring: ws } },
    });
  },
  decorated: (salt, bay) => {
    const g = stream(salt, 'style', 'decorated'), h = bay / 2, a = h - 0.6, wa = h - 0.92, ca = h - 1.05, kinds = ['geometric', 'intersecting', 'reticulated', 'reticulated'] as const, ridge = g.range(20.0, 20.5), low_ = { kind: g.pick(kinds), lights: 3 }, high = { kind: g.pick(kinds), lights: g.pick([3, 4]) };
    return (low) => ({
      pier: { x: PIER_X, core: 0.62, ring: 0.7, shafts: 0, scale: 0.8, marble: false, capital: 4.22, top: 4.62 },
      arcade: { a, r: a * 1.95, spring: 4.62, depth: 0.62, orders: 4 },
      triforium: { count: 4, sill: low + 0.3, back: PIER_X + 0.5, arch: { a: bay / 8 - 0.17, r: (bay / 8 - 0.17) * 1.7, spring: low + 2.1 } },
      clerestory: { lights: 1, gap: 0, taller: 0, sill: low + 4.2, glass: PIER_X + 0.28, bars: high, arch: { a: ca, r: ca * 1.75, spring: low + 5.75 } },
      vault: { kind: 'star', ridgeRib: true, spring: 13, ridge, across: ridge - 0.15, along: ridge - 0.35, x: PIER_X - 0.63 },
      aisle: { ridge: 9.0, across: 8.75, along: 8.85, sill: 2.35, bars: low_, window: { a: wa, r: wa * 1.75, spring: 4.95 } },
    });
  },
  perp: (salt, bay) => {
    const g = stream(salt, 'style', 'perp'), h = bay / 2, a = h - 0.56, wa = h - 0.85, ca = h - 0.8, fan = g.chance(0.5), ridge = fan ? g.range(19.2, 19.7) : g.range(19.8, 20.3);
    return (low) => ({
      pier: { x: PIER_X, core: 0.62, ring: 0.7, shafts: 0, scale: 0.7, marble: false, capital: 4.72, top: 5.0 },
      arcade: { a, r: a * 1.3, spring: 5.0, depth: 0.62, orders: 2 },
      triforium: { count: 5, sill: low + 0.3, back: PIER_X + 0.5, arch: { a: bay / 10 - 0.09, r: (bay / 10 - 0.09) * 1.25, spring: low + 2.65 } },
      clerestory: { lights: 1, gap: 0, taller: 0, sill: low + 3.95, glass: PIER_X + 0.28, bars: { kind: 'panel', lights: 5 }, arch: fourCentred(ca, low + 5.75) },
      vault: { kind: fan ? 'fan' : 'net', ridgeRib: !fan, spring: 13, ridge, across: ridge - (fan ? 0 : 0.1), along: ridge - (fan ? 0.6 : 0.3), x: PIER_X - 0.63 },
      aisle: { ridge: 9.0, across: 8.75, along: 8.85, sill: 2.35, bars: { kind: 'panel', lights: 4, transoms: [3.95] }, window: fourCentred(wa, 5.45) },
    });
  },
};

/** The same arm with a ceiling of oak (`ceilings.ts`) in place of its vault, as high above its windows as it has to be. */
function ceiled(q: Choice, { kind, painted }: NonNullable<History['ceiling']>): Choice {
  const foot = crownOf(q.clerestory.arch) + (kind === 'barrel' ? 0.95 : 1.62), ridge = foot + (kind === 'barrel' ? 3.1 : 1.35); return { ...q, vault: { kind, blue: painted !== undefined, ridgeRib: false, spring: foot - (kind === 'barrel' ? 0.66 : 2.3), ridge, across: ridge, along: foot, x: q.vault.x } };
}
/** An arch that follows another, `by` inside it. */
const inside = (half: number, rise: number, by: number, spring: number): Arch => { const R = (half * half + rise * rise) / (2 * half); return { a: half - by, r: R - by, spring }; };
/** A chapter house with four walls, as at Canterbury, Exeter and Gloucester. */
function hallOf(salt: string, { style, oak }: History['chapter']): Hall {
  if (style === 'norman') {
    // Two wide bays, as at Bristol, which has no windows in its sides. Ours has a small one in each, to read by.
    const g = stream(salt, 'chapter', 'norman hall'), half = g.range(4.3, 4.8), bay = g.range(6.3, 6.9), spring = 5.55, a = 0.5; return { style, half, bay, bays: 2, long: 2 * bay, vault: 'four', spring, ridge: spring + g.range(4.15, 4.4), across: spring + half * 0.88, along: spring + bay * 0.49, window: { a, r: a, spring: 7.45 }, sill: 6.55, bars: { kind: 'none', lights: 1 }, east: { a: 1.3, r: 1.3, spring: 7.0 }, low: 4.75, eastBars: { kind: 'none', lights: 1 }, deep: 0.6, marble: false, tiled: g.chance(0.3) };
  }
  const g = stream(salt, 'chapter', 'hall'), half = g.range(4.3, 5.0), bays = g.pick([3, 3, 4]), bay = g.range(4.4, 5.0) * (bays > 3 ? 0.93 : 1), h = bay / 2, perp = style === 'perp', fan = perp && g.chance(0.5), by = g.range(1.25, 1.5);
  const kind = perp ? ('panel' as const) : style === 'early' ? ('geometric' as const) : g.pick(['reticulated', 'intersecting', 'geometric'] as const), sill = 4.5, low = 4.65, transoms = perp && { transoms: [6.2] };
  const spring = oak ? g.range(9.5, 10.3) : g.range(7.0, 7.7), rise = oak ? half * g.range(1, 1.1) : half * (perp ? g.range(1.0, 1.12) : g.range(1.2, 1.36)), ridge = spring + rise, across = ridge - (fan ? 0 : 0.12), along = ridge - (fan ? 0.6 : 0.35), a = h - 0.72;
  // Under a wagon roof the walls stop where it starts, so the windows have to end below that.
  const window: Arch = oak ? (perp ? fourCentred(a, 0) : { a, r: a * 1.7, spring: 0 }) : perp ? fourCentred(a, spring + 0.75) : inside(h, along - spring, 0.72, spring); if (oak) window.spring = spring - 0.55 - crownOf(window);
  const east = perp ? fourCentred(half - by, spring + rise * 0.3) : inside(half, across - spring, by, spring);
  return { style, half, bay, bays, long: bays * bay, vault: oak ? 'wagon' : style === 'early' ? 'four' : fan ? 'fan' : style === 'decorated' ? g.pick(['star', 'net'] as const) : 'net', spring, ridge, across, along, window, sill, bars: { kind, lights: perp ? 4 : style === 'early' ? 2 : g.pick([2, 3]), ...transoms }, east, low, eastBars: { kind, lights: perp ? 7 : style === 'early' ? 4 : g.pick([5, 6]), ...transoms }, deep: 0.6, marble: !perp && g.chance(0.6), tiled: g.chance(0.6) };
}
function chapterOf(salt: string, history: History['chapter'], c: Cross): Chapter {
  const { style, pier, sides } = history, hall = sides === 4 ? hallOf(salt, history) : undefined, turn = Math.PI / (hall ? 8 : sides), ten = sides === 10;
  const g = stream(salt, 'chapter', 'plan'), wall = g.range(7.7, 8.3) * (ten ? 1.03 : 1), half = wall * Math.tan(turn), root = 0.34, thick = 0.3, long = g.range(3.2, 3.6), spring = g.range(7.3, 7.9), rise = Math.max(g.range(4.9, 5.4), wall * 0.62), across = half - root;
  // The window follows the arch that the vault makes on the wall, a little way inside it.
  const outer = (across * across + rise * rise) / (2 * across), a = across - 0.62, lights = style === 'perp' ? (ten ? 4 : 5) : style === 'early' ? (ten ? 2 : 4) : g.pick([4, 5]) - (ten ? 1 : 0), kind = style === 'perp' ? 'panel' : style === 'early' ? 'geometric' : g.pick(['reticulated', 'geometric', 'intersecting', 'reticulated'] as const), deep = hall ? hall.long / 2 : wall;
  // The oldest are lower, and have a small window on each side with a round head.
  const old = style === 'norman' && !hall, low = g.aside((r) => ({ spring: r.range(6.7, 7.1), rise: r.range(4.1, 4.5), a: r.range(0.72, 0.9) }));
  return {
    round: old, sides, hall, style, x: c.gable + 4 * thick + long + deep, y: c.y, wall: deep, corner: hall ? hall.half : wall / Math.cos(turn), glass: deep + 0.6, half, door: style === 'norman' ? { a: 0.92, r: 0.92, spring: 2.5 } : { a: 0.92, r: 1.5, spring: 2.15 }, reach: 0.334, thick, passage: [-(deep + 2 * thick + long), -(deep + 2 * thick)], narrow: 1.32,
    pier, root, spring, ridge: hall ? hall.ridge : spring + rise, crown: pier ? 0 : g.range(1.1, 1.7) * (hall ? 0 : 1), sill: 4.5, window: { a, r: a + outer - across, spring }, bars: { kind, lights, ...(style === 'perp' && { transoms: [6.2] }) }, ribs: g.pick([1, 1, 2]), shafts: ten ? 10 : g.pick([8, 10, 12]), seats: ten ? 5 : 6, marble: style !== 'perp' && style !== 'norman' && g.chance(0.8),
    ...(old && { spring: low.spring, ridge: low.spring + low.rise, sill: 6.35, window: { a: low.a, r: low.a, spring: 8.0 }, bars: { kind: 'none' as const, lights: 1 }, ribs: 1 }),
  };
}
function cloisterOf(salt: string, { style, fan }: History['cloister'], h: Chapter, spired: boolean): Cloister {
  // The passage of the chapter house is one bay of the grid: the slype runs on from it, and the north walk from that.
  const g = stream(salt, 'cloister', 'plan'), [x0, x1] = h.passage.map((x) => x + h.x), wide = x1 - x0, bays = 7, half = (bays * wide) / 2, thick = 0.42, end = h.y - h.narrow - 2 * h.thick, start = end - 3 * wide, spring = 2.25, rise = wide * 0.72 + 0.04, ridge = spring + rise;
  // The openings keep clear of the walls that meet them in the corners of the garden. Their arches run side by side with those of the vault.
  const old = style === 'norman', lots = g.aside((r) => ({ arches: r.pick([3, 3, 2]), crossed: r.chance(0.7), marble: r.chance(0.3) })), a = wide / 2 - thick - 0.1, R = ((wide / 2) ** 2 + rise ** 2) / wide, arch: Arch = old ? { a: 0.76, r: 0.76, spring: 1.74 } : style === 'perp' ? fourCentred(a, spring + 0.62) : { a, r: R - (wide / 2 - a), spring };
  const bars: Bars = style === 'perp' ? { kind: 'panel', lights: g.pick([4, 4, 3]) } : style === 'early' ? { kind: 'geometric', lights: g.pick([4, 4, 2]) } : { kind: g.pick(['reticulated', 'intersecting', 'geometric', 'reticulated'] as const), lights: 3 };
  return { style, x: x1 + half, y: start - wide - half, wide, bays, half, thick, slype: [start, end], mid: (x0 + x1) / 2, arch, sill: old ? 0.6 : 0.72, bars, ...lots, vault: old ? 'oak' : style === 'early' ? 'four' : style === 'decorated' ? 'star' : fan ? 'fan' : 'net', spring, ridge, eaves: ridge + 0.32, back: ridge + 1.75, spire: spired };
}
function ladyOf(salt: string, { style, side }: History['lady'], /** The inner face of the east wall. */ wall: number, /** Whether the altar leaves room to walk behind it. */ free: boolean, aisle: number): Lady {
  const g = stream(salt, 'lady', 'plan'), half = g.range(4.1, 4.8), bays = g.pick([3, 3, 4]), bay = g.range(4.5, 5.1), thick = 0.3, long = g.range(2.6, 3.3), fan = style === 'perp' && g.chance(0.55), h = bay / 2, spring = g.range(6.9, 7.6), rise = half * (style === 'perp' ? g.range(1.0, 1.12) : g.range(1.26, 1.42)), ridge = spring + rise, across = ridge - (fan ? 0 : 0.12), along = ridge - (fan ? 0.6 : 0.35);
  // The windows follow the arches that the vault makes on the walls, a little way inside them.
  const perp = style === 'perp', window: Arch = perp ? fourCentred(h - 0.66, spring + 0.75) : inside(h, along - spring, 0.66, spring), east: Arch = perp ? fourCentred(half - 1.4, spring + rise * 0.33) : inside(half, across - spring, 1.4, spring);
  const kind = perp ? ('panel' as const) : style === 'early' ? ('geometric' as const) : g.pick(['reticulated', 'reticulated', 'intersecting', 'geometric'] as const), low = 4.6;
  return {
    style, x: free ? 0 : side * aisle, y: wall + 4 * thick + long, half, bay, bays, long: bays * bay, door: { a: 1.0, r: 1.5, spring: 2.1 }, reach: 0.334, thick, passage: [-(2 * thick + long), -2 * thick], narrow: 1.42,
    vault: style === 'early' ? 'four' : fan ? 'fan' : style === 'decorated' ? g.pick(['star', 'net', 'net'] as const) : 'net', spring, ridge, across, along,
    window, sill: 4.5, bars: { kind, lights: perp ? 5 : style === 'early' ? g.pick([2, 4]) : g.pick([4, 4, 5]), ...(perp && { transoms: [6.0] }) }, east, low, eastBars: { kind, lights: perp ? 7 : style === 'early' ? 4 : g.pick([5, 7]), ...(perp && { transoms: [6.2] }) }, deep: 0.6,
    seats: Math.round(bay / (perp ? 0.82 : 0.96)), marble: !perp && g.chance(0.75), tiled: g.chance(0.45),
  };
}
/** The nave, from which the crossing and the quire can be reached by `arms`. Arms of one style are built alike, and share one plan. */
export function planOf(salt: string, history = historyOf(salt)): Plan {
  const look = stream(salt, 'nave', 'look'), bay = stream(salt, 'nave', 'plan').range(4.7, 5.25), reach = 5, styles = [...new Set(ARMS.map((a) => history.arms[a].style))], made = styles.map((s) => STYLES[s](salt, bay)), first = made.map((m) => m(0));
  const low = Math.max(9.05, ...first.map((c) => crownOf(c.arcade) + 0.89)), choices = made.map((m, i) => (history.ceiling?.style === styles[i] ? ceiled(m(low), history.ceiling) : m(low))), tall = Math.max(...choices.map((c) => c.vault.ridge)), least = Math.min(...choices.map((c) => Math.min(c.vault.across, c.vault.ridge)));
  // The nave's last pier is half buried in the pier of the crossing, and carries the last arch. The transept meets it the same way.
  const c = stream(salt, 'crossing', 'plan'), lap = 0.59, half = PIER_X + lap, aisleEnd = 11.6 + 0.56, bays = c.pick([1, 2, 2]), ends = [half, aisleEnd, ...Array.from({ length: bays }, (_, i) => aisleEnd + (i + 1) * bay)], base = tall + 0.7, wide = 3.75, rise = least - 0.85 - 13, own = choices[styles.indexOf(history.arms.crossing.style)];
  const cross: Cross = {
    y: (reach + 0.5) * bay + half, half, thick: 0.75, core: 0.95, ring: 1.15, rim: 1.5, scale: 1.1, capital: 12.27, top: 13.0,
    arch: { a: wide, r: Math.max(wide, (rise * rise + wide * wide) / (2 * wide)), spring: 13.0 }, ends, gable: ends[ends.length - 1], glass: PIER_X - 0.1,
    tower: { base, string: base + 2.5, up: base + 2.9 - own.clerestory.sill, apart: 2.1, glass: PIER_X + 0.15, spring: base + 5.6, ridge: base + c.range(11, 12) }, quire: c.pick([3, 4, 4, 5]),
  };
  const g = stream(salt, 'nave', 'surface'), white = history.events.some((e) => e.year === 1548) && !history.scraped, stone = look.pick([0, 0, 1, 1, 2, 2, 3, 4, 5].map((i) => STONES[i])), floor = history.tiled ? look.pick([2, 3] as const) : look.pick([0, 1, 1] as const);
  const chapter = chapterOf(salt, history.chapter, cross), cloister = cloisterOf(salt, history.cloister, chapter, history.spire !== undefined), lady = ladyOf(salt, history.lady, cross.y + half + cross.quire * bay, cross.quire > 3, (PIER_X + 0.66 + 11.6) / 2);
  const shared = { cross, chapter, cloister, lady, salt, history: cross.quire > 3 ? history : unshrined(history), bay, reach, tall, warmth: g.next(), limewash: white ? g.range(0.5, 0.9) : g.range(0, 0.25), stone, floor, ruby: look.chance(0.3), painted: look.chance(0.5) ? look.range(0.55, 0.95) : 0, wall: { nave: PIER_X - 0.62, aisle: PIER_X + 0.62 }, strings: [low, low + 3.55] as [number, number], arms: {} as Plan['arms'] };
  const plans = choices.map((q, i): Plan => ({ ...shared, ...q, style: styles[i], aisle: { ...q.aisle, inner: PIER_X + 0.66, outer: 11.6, glass: 12.12 } }));
  for (const a of ARMS) shared.arms[a] = plans[styles.indexOf(history.arms[a].style)];
  return shared.arms.nave;
}
