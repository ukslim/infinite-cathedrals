/** Which piece of the building stands where, and which room it belongs to. */
import type { V3 } from '../capital';
import { ALTAR, altarAt, BACK, BACKED, choirOf, ORGAN, organAt, PIECE, REACH, STALL } from './choir';
import type { Arm } from './history';
import { faces } from './outside';
import type { Plan } from './plan';
import { SCISSORS } from './scissors';
import { firstOf } from './chapter';
import { fontOf } from './font';
import { throneOf } from './throne';

/** `quire` is a bay of the eastern arm, when its style is not the nave's. */
export type MeshName = 'bay' | 'quire' | 'junction' | 'free' | 'crossing' | 'west' | 'east' | 'sisters' | 'gable' | 'screen' | 'scissors' | 'stalls' | 'turned' | 'stallEnd' | 'throne' | 'font' | 'altar' | 'organ' | 'chapter' | 'chapterDoor' | 'chapterMiddle' | 'chapterEnd' | 'ladyBay' | 'ladyWest' | 'ladyEast'
  | 'walk' | 'walkDoor' | 'walkPier' | 'corner' | 'gate' | 'slype' | 'garth' | 'outBay' | 'outArm' | 'outJoin' | 'outGable' | 'outTower' | 'outHouse' | 'outWest' | 'sky';
/** Spaces that are only seen from one another through the arches of the crossing. The transepts belong to the crossing. The chapter house, with its passage, is seen only through its doorway in the south transept, and the cloister only through another in that passage. The Lady chapel is seen only through its doorway in the east wall. `walk` is all of the cloister and its garden. `outside` is what shows over its roofs: the backs of the same walls that stand round the other rooms, which would stick through them if it were ever drawn from there. */
export type Room = 'nave' | 'crossing' | 'quire' | 'chapter' | 'lady' | 'walk' | 'outside';
export interface Part {
  mesh: MeshName; kind: 'bay' | 'junction' | 'free' | 'crossing' | 'end' | 'gable' | 'screen' | 'scissors' | 'stalls' | 'throne' | 'font' | 'altar' | 'organ' | 'chapter' | 'lady' | 'walk' | 'outside' | 'sky'; arm: Arm; /** For the random streams of its carving. */ address: string; rooms: Room[];
  /** Quarter turns from x to y, then the move. Only a chapter house with ten sides has parts of a quarter: see `turned`. */ quarters: number; at: [number, number];
  /** Which entry of `Furniture.bays` describes what is in it. */ cell: number; box: [V3, V3];
}
/** Cosine and sine of some quarter turns, exact for whole ones. */
export const turned = (quarters: number): [number, number] => (Number.isInteger(quarters) ? [[1, 0, -1, 0][quarters & 3], [0, 1, 0, -1][quarters & 3]] : [Math.cos((quarters * Math.PI) / 2), Math.sin((quarters * Math.PI) / 2)]);
/** Bays are counted along the nave, then the eastern arm, then along the transepts from north to south. The shader does the same in `bayOf`. */
export const NAVE = 11, QUIRE = 5, ARM = 3, CELLS = NAVE + QUIRE + 2 * ARM + 1, MIDDLE = NAVE + QUIRE + ARM, ARM_END = CELLS - 1, PLACES = 160;
/** How far from the middle of the crossing its last stones reach into the nave. Beyond this, the crossing is seen only through the openings there. */
export const VERGE = 6.72;

/** Middle of a bay of the nave (0 is the middle one) or of the eastern arm (counting on from the nave). */
export const bayAt = (p: Plan, bay: number) => bay * p.bay + (bay > p.reach ? 2 * p.cross.half : 0);
/** Middle of a transept's bay: 1 is the one beside the crossing. */
export const armAt = (p: Plan, k: number) => (p.cross.ends[k - 1] + p.cross.ends[k]) / 2;
export const eastEnd = (p: Plan) => bayAt(p, p.reach + p.cross.quire) + p.bay / 2;

/** Which cell a place on the floor falls in. `bayOf` in light.wgsl does the same. */
export function cellOf(p: Plan, x: number, y: number): number {
  const c = p.cross, q = y - c.y, clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  if (Math.abs(q) >= c.half) return clamp(Math.floor((q > 0 ? y - 2 * c.half : y) / p.bay + 0.5) + p.reach, 0, NAVE + QUIRE - 1);
  const ax = Math.abs(x), k = ax < c.ends[0] ? 0 : ax < c.ends[1] ? 1 : Math.min(ARM, 2 + Math.floor((ax - c.ends[1]) / p.bay));
  return MIDDLE + Math.sign(x) * k;
}

/** Which of the plainer shaders will do for what is in a box, because neither the crossing nor any sunlight that comes through it can touch it: `Far` in the nave, `East` in the eastern arm. */
export function farFromCrossing(p: Plan, sun: V3, [lo, hi]: [V3, V3]): '' | 'Far' | 'East' {
  const c = p.cross, from = lo[1] - c.y, to = hi[1] - c.y, drift = ((p.aisle.glass - lo[0]) / sun[0]) * sun[1], clear = c.half + 3.2; // light fades from one store to the other over the first 2.6 m
  return to + Math.max(0, drift) < -clear ? 'Far' : from + Math.min(0, drift) > clear ? 'East' : '';
}

export function layout(p: Plan): Part[] {
  const parts: Part[] = [], c = p.cross, wide = p.aisle.glass + 0.2, high = p.tall + 0.5, add = (q: Part) => parts.push(q);
  for (let b = -p.reach; b <= p.reach + c.quire; b++) {
    // Beyond the crossing, bays face the other way, so that every pier is on the side towards it.
    const east = b > p.reach, y = bayAt(p, b), beside = b === p.reach || b === p.reach + 1, m = p.bay / 2 + 1.05;
    add({ mesh: east && p.arms.quire !== p.arms.nave ? 'quire' : 'bay', kind: 'bay', arm: east ? 'quire' : 'nave', address: `bay ${b}`, rooms: [east ? 'quire' : 'nave', ...(beside ? ['crossing' as const] : [])], quarters: east ? 2 : 0, at: [0, y], cell: b + p.reach, box: [[-wide, y - m, 0], [wide, y + m, high]] });
  }
  const west = -(p.reach + 0.5) * p.bay, last = eastEnd(p);
  add({ mesh: 'west', kind: 'end', arm: 'nave', address: 'west wall', rooms: ['nave'], quarters: 0, at: [0, west], cell: 0, box: [[-wide, west - 0.7, 0], [wide, west + 1.1, high]] });
  add({ mesh: 'east', kind: 'end', arm: 'quire', address: 'east wall', rooms: ['quire'], quarters: 2, at: [0, last], cell: p.reach * 2 + c.quire, box: [[-wide, last - 1.1, 0], [wide, last + 0.7, high]] });
  add({ mesh: 'crossing', kind: 'crossing', arm: 'crossing', address: 'crossing', rooms: ['crossing'], quarters: 0, at: [0, c.y], cell: MIDDLE, box: [[-VERGE, c.y - VERGE, 0], [VERGE, c.y + VERGE, c.tower.ridge + 0.6]] });
  add({ mesh: 'screen', kind: 'screen', arm: 'crossing', address: 'screen', rooms: ['crossing', 'quire'], quarters: 0, at: [0, c.y], cell: MIDDLE, box: [[-4.8, c.y + 3.9, 0], [4.8, c.y + 6.1, 8.6]] });
  if (p.history.scissors) for (const [q, side] of [[0, 'south'], [2, 'north'], [3, 'west']] as const) {
    const { deep } = SCISSORS, d = deep + 0.1, x = p.pier.x, w = x - 0.9, high = c.top + 0.7, [u, v] = [[1, 0], [0, 1], [-1, 0], [0, -1]][q], at = [u * x, c.y + v * x], half = [u ? d : w, u ? w : d];
    add({ mesh: 'scissors', kind: 'scissors', arm: 'crossing', address: `${side} scissor arches`, rooms: ['crossing', ...(q === 3 ? ['nave' as const] : [])], quarters: q, at: [0, c.y], cell: MIDDLE, box: [[at[0] - half[0], at[1] - half[1], 0], [at[0] + half[0], at[1] + half[1], high]] });
  }
  // The stalls: a row down each side, and a few turned back against the screen.
  const q = choirOf(p), tall = 4.6, seats = (mesh: MeshName, address: string, quarters: number, at: [number, number], half: number, deep: number, middle = 0) => {
    const turned = quarters === 3, s = quarters ? -1 : 1, box: [V3, V3] = turned ? [[at[0] - half, at[1] - 0.29, 0], [at[0] + half, at[1] + deep, tall]] : [[s > 0 ? at[0] - deep : at[0] - 0.29, at[1] - half, 0], [s > 0 ? at[0] + 0.29 : at[0] + deep, at[1] + half, tall]];
    add({ mesh, kind: 'stalls', arm: 'quire', address, rooms: ['quire', ...(at[1] < c.y + c.half + 9 ? ['crossing' as const] : [])], quarters, at, cell: cellOf(p, 0, Math.max(middle || at[1], c.y + c.half + 0.1)), box });
  };
  for (const [side, s] of [['north', -1], ['south', 1]] as const) {
    // The last piece on the south side makes way for the bishop.
    const row = q.pieces - (s > 0 ? 1 : 0), end = q.from + row * PIECE;
    for (let i = 0; i < row; i++) seats('stalls', `${side} stalls ${i}`, s > 0 ? 0 : 2, [s * BACK, q.from + (i + 0.5) * PIECE], PIECE / 2 + 0.1, REACH + 0.1);
    for (const y of [q.from - 0.045, end + 0.045]) seats('stallEnd', `${side} stalls end ${y.toFixed(1)}`, s > 0 ? 0 : 2, [s * BACK, y], 0.2, 0.9);
    const w = (BACKED * STALL) / 2; seats('turned', `${side} turned stalls`, 3, [s * q.beside, q.turned], w + 0.1, 1.6);
    for (const e of [-1, 1]) seats('stallEnd', `${side} turned stalls end ${e}`, 3, [s * q.beside + e * (w + 0.045), q.turned], 0.2, 0.9);
  }
  { const { y, top } = throneOf(p); add({ mesh: 'throne', kind: 'throne', arm: 'quire', address: 'throne', rooms: ['quire', ...(y < c.y + c.half + 9 ? ['crossing' as const] : [])], quarters: 0, at: [BACK, y], cell: cellOf(p, 0, Math.max(y, c.y + c.half + 0.1)), box: [[BACK - 2.5, y - PIECE / 2 - 0.1, 0], [BACK + 0.15, y + PIECE / 2 + 0.1, top]] }); }
  { const f = fontOf(p), m = f && f.reach * (f.steps.sides === 8 ? 1.09 : 1) + 0.05; if (f && m) add({ mesh: 'font', kind: 'font', arm: 'nave', address: 'font', rooms: ['nave'], quarters: 0, at: f.at, cell: cellOf(p, ...f.at), box: [[f.at[0] - m, f.at[1] - m, 0], [f.at[0] + m, f.at[1] + m, f.chain ?? f.top]] }); }
  { const at = organAt(p), { place } = p.history.organ, w = ORGAN.half[place] + 0.2, d = ORGAN.deep / 2 + 0.5, on = place === 'screen'; add({ mesh: 'organ', kind: 'organ', arm: on ? 'crossing' : 'quire', address: 'organ', rooms: on ? ['crossing', 'quire'] : ['quire', 'crossing'], quarters: on ? 1 : 2, at: [at[0], at[1]], cell: cellOf(p, 0, at[1]), box: on ? [[-w, at[1] - d, at[2] - 0.1], [w, at[1] + d, at[2] + ORGAN.high[place] + 1.3]] : [[at[0] - d, at[1] - w, at[2] - 0.6], [at[0] + d, at[1] + w, at[2] + ORGAN.high[place] + 1.3]] }); }
  { const y = altarAt(p); add({ mesh: 'altar', kind: 'altar', arm: 'quire', address: 'altar', rooms: ['quire'], quarters: 1, at: [0, y], cell: cellOf(p, 0, y - 0.3), box: [[-ALTAR.half - 0.1, y - ALTAR.rail - 0.2, 0], [ALTAR.half + 0.1, y + ALTAR.deep + 0.1, { niches: 6.5, riddels: 4.3, ciborium: 10.6, classical: 7.6, winged: 4.6, mosaic: 5.0 }[p.history.altar.kind]]] }); }
  for (const [side, s] of [['north', -1], ['south', 1]] as const) {
    for (let k = 1; k < c.ends.length; k++) {
      const x = s * armAt(p, k), m = (c.ends[k] - c.ends[k - 1]) / 2 + 1.05, q = k === 1 ? VERGE : p.wall.aisle + 0.2;
      add({ mesh: k === 1 ? 'junction' : 'free', kind: k === 1 ? 'junction' : 'free', arm: 'crossing', address: `${side} transept ${k}`, rooms: ['crossing'], quarters: s > 0 ? 3 : 1, at: [x, c.y], cell: MIDDLE + s * k, box: [[x - m, c.y - q, 0], [x + m, c.y + q, high]] });
    }
    const x = s * c.gable;
    add({ mesh: s > 0 ? 'gable' : 'sisters', kind: 'gable', arm: 'crossing', address: `${side} gable`, rooms: ['crossing'], quarters: s > 0 ? 1 : 3, at: [x, c.y], cell: MIDDLE + s * (c.ends.length - 1), box: [[x - 0.8, c.y - 5.7, 0], [x + 0.8, c.y + 5.7, high]] });
  }
  // The chapter house, with its passage. It keeps its light in a store of its own.
  const h = p.chapter, out = h.glass + 0.2, up = h.ridge + h.crown + 0.4, house = (mesh: MeshName, address: string, quarters: number, x: number, lo: [number, number], hi: [number, number]) => add({ mesh, kind: 'chapter', arm: 'crossing', address: `chapter house ${address}`, rooms: ['chapter'], quarters, at: [h.x + x, h.y], cell: CELLS - 1, box: [[h.x + lo[0], h.y + lo[1], 0], [h.x + hi[0], h.y + hi[1], up]] });
  if (h.hall) {
    // A door end, some bays and a far end, all turned to run on from the transept.
    const { bay, bays, half, deep } = h.hall, w = half + deep + 0.2; house('chapterDoor', 'door', 3, -h.wall, [-h.wall - 0.65, -w], [-h.wall + 0.9, w]); house('chapterEnd', 'end', 3, h.wall, [h.wall - 1.5, -w], [out, w]);
    for (let k = 0; k < bays; k++) house('chapter', `${k}`, 3, (k + 0.5) * bay - h.wall, [k * bay - h.wall - 0.25, -w], [(k + 1) * bay - h.wall + 0.45, w]);
    house('chapterMiddle', 'middle', 0, 0, [h.passage[0] - 2 * h.thick, -h.narrow - 2 * h.thick - 0.1], [-h.wall + 0.2, h.narrow + 0.7]);
  } else {
    // Pairs of sides, then the middle.
    for (let k = 0; k < h.sides / 2; k++) {
      // From a little before the first side to a little past the second, from the middle outwards.
      const quarters = (firstOf(h, k) * 4) / h.sides, [c, s] = turned(quarters), ends = [[-0.8, -h.half - 0.4], [-0.8, out], [out, -h.half - 0.4], [out, out]].map(([x, y]) => [c * x - s * y, s * x + c * y]), xs = ends.map((e) => e[0]), ys = ends.map((e) => e[1]), R = h.corner + 1, near = (v: number) => Math.max(-R, Math.min(R, v));
      house(k === 2 ? 'chapterDoor' : 'chapter', `${k}`, quarters, 0, [near(Math.min(...xs)), near(Math.min(...ys))], [near(Math.max(...xs)), near(Math.max(...ys))]);
    }
    house('chapterMiddle', 'middle', 0, 0, [h.passage[0] - 2 * h.thick, -out], [out, out]);
  }
  // The Lady chapel, beyond the east wall, with a store of light to itself as well.
  const l = p.lady, broad = l.half + l.deep + 0.2, roof = l.ridge + 0.4, lady = (mesh: MeshName, address: string, y: number, y0: number, y1: number) => add({ mesh, kind: 'lady', arm: 'quire', address, rooms: ['lady'], quarters: 0, at: [l.x, y], cell: cellOf(p, l.x, y), box: [[l.x - broad, y0, 0], [l.x + broad, y1, roof]] });
  lady('ladyWest', 'lady chapel west', l.y, l.y + l.passage[0] - 2 * l.thick, l.y + 0.6); lady('ladyEast', 'lady chapel east', l.y + l.long, l.y + l.long - 2.4, l.y + l.long + l.deep + 0.2);
  for (let k = 0; k < l.bays; k++) lady('ladyBay', `lady chapel ${k}`, l.y + (k + 0.5) * l.bay, l.y + k * l.bay - 0.05, l.y + (k + 1) * l.bay + 0.45);
  cloister(p, add);
  return parts;
}

/** The cloister: four sides round a garden, turned from one bay, one corner and one buttress. Then the slype, and the parts of the church that show over the roofs. */
function cloister(p: Plan, add: (q: Part) => void) {
  const k = p.cloister, c = p.cross, h = p.chapter, w = k.wide, top = k.back + 0.2;
  /** `lo` and `hi` are the piece's own box, before it is turned. */
  const put = (mesh: MeshName, kind: Part['kind'], address: string, quarters: number, at: [number, number], lo: V3, hi: V3) => {
    const cos = [1, 0, -1, 0][quarters], sin = [0, 1, 0, -1][quarters], a = [cos * lo[0] - sin * lo[1] + at[0], sin * lo[0] + cos * lo[1] + at[1]], b = [cos * hi[0] - sin * hi[1] + at[0], sin * hi[0] + cos * hi[1] + at[1]];
    add({ mesh, kind, arm: 'crossing', address, rooms: [kind === 'walk' ? 'walk' : 'outside'], quarters, at, cell: cellOf(p, ...at), box: [[Math.min(a[0], b[0]), Math.min(a[1], b[1]), lo[2]], [Math.max(a[0], b[0]), Math.max(a[1], b[1]), hi[2]]] });
  };
  for (const [q, side] of ['south', 'east', 'north', 'west'].entries()) {
    const cos = [1, 0, -1, 0][q], sin = [0, 1, 0, -1][q], from = (x: number, y: number): [number, number] => [k.x + cos * x - sin * y, k.y + sin * x + cos * y], n = (k.bays - 1) / 2;
    for (let i = -n; i <= n; i++) {
      put(i ? 'walk' : 'walkDoor', 'walk', `${side} walk ${i}`, q, from(k.half, i * w), [-k.thick - 0.45, -w / 2 - 0.3, 0], [w + 0.55, w / 2 + 0.3, top]);
      if (i < n) put('walkPier', 'walk', `${side} walk buttress ${i}`, q, from(k.half, (i + 0.5) * w), [-k.thick - 0.6, -0.4, 0], [-k.thick + 0.3, 0.4, top]);
    }
    put(q === 1 ? 'gate' : 'corner', 'walk', `${side} corner`, q, from(k.half, k.half), [-k.thick - 0.1, -k.thick - 0.1, 0], [w + 0.55, w + 0.55, top]);
  }
  put('slype', 'walk', 'slype', 0, [h.x + h.passage[0], k.slype[0]], [-0.5, -0.3, 0], [w + 0.5, k.slype[1] - k.slype[0] + 0.5, k.ridge + 0.4]);
  put('garth', 'walk', 'garth', 0, [k.x, k.y], [-k.half, -k.half, -0.1], [k.half, k.half, 2.4]);
  const f = faces(p), low = 5, roof = p.tall + 7.5, spires = p.tall + 11;
  for (let b = -p.reach; b <= p.reach; b++) put('outBay', 'outside', `outside of bay ${b}`, 2, [0, bayAt(p, b)], [-f.aisle - 1.9, -p.bay / 2 - 0.6, low], [0.2, p.bay / 2 + 0.8, roof]);
  put('outWest', 'outside', 'outside of the west front', 2, [0, -(p.reach + 0.5) * p.bay], [-f.aisle - 1.4, -1.6, low], [0, 1.6, spires]);
  for (let i = 1; i < c.ends.length; i++) { const m = (c.ends[i] - c.ends[i - 1]) / 2 + 0.5; put(i > 1 ? 'outArm' : 'outJoin', 'outside', `outside of the transept ${i}`, 1, [armAt(p, i), c.y], [-f.high - 1.5, -m, low], [0.2, m + 0.3, roof]); }
  put('outGable', 'outside', 'outside of the south gable', 2, [f.gable, c.y], [-1, -f.high - 1.4, low - 0.3], [2, f.high + 1.4, spires]);
  put('outTower', 'outside', 'outside of the tower', 0, [0, c.y], [-f.tower - 1.2, -f.tower - 1.2, low], [f.tower + 1.2, f.tower + 1.2, c.tower.ridge + (k.spire ? 42 : 20)]);
  { const r = (h.wall + 1.12) / Math.cos(Math.PI / h.sides) + 1.45, [x, y] = h.hall ? [h.wall + 2.4, h.corner + 3.2] : [r, r]; put('outHouse', 'outside', 'outside of the chapter house', 0, [h.x, h.y], [-x, -y, low - 1.3], [x, y, h.ridge + (h.style === 'norman' ? 10.5 : h.hall ? 9 : 11)]); }
  put('sky', 'sky', 'sky', 0, [k.x, k.y], [-400, -400, -60], [400, 400, 401]);
}
