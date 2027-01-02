/**
 * Makes one piece of the building, one thing that stands in it, or one store's map of where stone is. Each follows from the salt alone, so any worker
 * can make any of them, in any order (see `yard.ts`). What comes back is plain numbers, ready for the graphics chip.
 */
import type { V3 } from '../capital';
import { Builder, VERTEX_BYTES, type Blocks, type Piece } from '../geometry/mesh';
import { sheetOf } from '../glass/cartoon';
import { brass } from '../glass/brass';
import { fresco } from '../glass/fresco';
import { buildAltar } from './altar';
import { buildBay, buildEnd, buildNaveEnd, gableOf, type Bay, type Site } from './build';
import { buildCentre, buildPair, halfDoorway, shutDoorway } from './chapter';
import { buildHallBay, buildHallDoor, buildHallEnd, buildHallWay } from './hall';
import { buildCorner, buildGarth, buildSlype, buildWalk, buildWalkPier, shutGate } from './cloister';
import { buildCrossing, buildFree, buildJunction } from './cross';
import { buildFont } from './font';
import { furnish, type Furniture } from './furnish';
import { gilt } from '../glass/gilt';
import { PANEL } from './inscriptions';
import { layout, type MeshName, type Part, turned } from './layout';
import { buildLadyBay, buildLadyEast, buildLadyWest } from './lady';
import { buildOrgan } from './organ';
import { buildSky, outArm, outBay, outGable, outHouse, outTower, outWest } from './outside';
import { planOf, type Plan } from './plan';
import { buildScissors } from './scissors';
import { buildScreen } from './screen';
import { buildThrone } from './throne';
import { buildStallEnd, buildStalls, buildTurned } from './stalls';
import { picturesOf } from './windows';
import { bayField, chapterField, crossField, ladyField, shellOf, voxelise, walkField, type Field, type Shell, type Voxels } from './voxels';

/** How far, in metres, each plainer version of a piece may stray from the full one. */
export const ERRORS = [0, 0.0025, 0.008, 0.025, 0.06], /** For phones and tablets, whose memory the finest version would fill to show what no one can see there; and everywhere for the outside of the church, which is never close. */ LEAN = [0.0015, 0.0035, 0.008, 0.025, 0.06], /** For things. */ FINE = [0, 0.0012, 0.004, 0.012, 0.035];

/** What has a map of distances to stone. `quire` shares a store with `bay`, and has one only where the two differ. */
export type Air = 'bay' | 'quire' | 'cross' | 'aside' | 'walk' | 'lady';
interface Mesh { vertices: ArrayBuffer; index: Uint32Array<ArrayBuffer>; count: number }
export interface Cut extends Mesh, Omit<Blocks, 'index'> { /** Never drawn: only throws shade. */ roof?: Mesh; sites: Site[]; /** For the stores of light. */ shell?: Shell }
export interface Carved extends Mesh { levels: Piece[]; /** The finest level that is really here. */ least: number; box: [V3, V3] }
export type Order = { salt: string; lean: boolean; /** For trials: see `furnish`. */ crowd: number } & ({ kind: 'stone'; name: MeshName } | { kind: 'thing'; name: string; least: number } | { kind: 'air'; name: Air; shells: Partial<Record<MeshName, Shell>> } | { kind: 'rose'; /** Which map of openings: see `picturesOf`. */ name: number } | { kind: 'cartoon'; /** Which layer. */ name: number } | { kind: 'fresco'; /** Which of the boards: a piece of a mural, or half a brass. */ name: number });
export type Made<K extends Order['kind']> = { stone: Cut; thing: Carved; air: Voxels; rose: Float32Array<ArrayBuffer>; cartoon: Uint8Array<ArrayBuffer>; fresco: Uint8Array<ArrayBuffer> }[K];

const bare = (stone: Builder): Partial<Bay> & { stone: Builder } => ({ stone });
export const BUILD: Record<MeshName, (p: Plan) => Partial<Bay> & { stone: Builder }> = {
  bay: buildBay, quire: (p) => buildBay(p.arms.quire), junction: (p) => buildJunction(p.arms.crossing), free: (p) => buildFree(p.arms.crossing), crossing: (p) => buildCrossing(p.arms.crossing), west: (p) => buildNaveEnd(p, undefined, p.history.murals.filter((q) => q.kind !== 'piers').map((q) => q.side)), east: (p) => { const { door, reach, thick, x } = p.lady; return buildNaveEnd(p.arms.quire, { arch: door, reach, thick, sides: halfDoorway(p.lady, -1), ...(x && { aside: -x }) }); },
  screen: (p) => buildScreen(p.arms.crossing), scissors: buildScissors, stalls: (p) => buildStalls(p.arms.quire), turned: (p) => buildTurned(p.arms.quire), stallEnd: (p) => buildStallEnd(p.arms.quire), throne: buildThrone, font: buildFont, altar: (p) => buildAltar(p.arms.quire), organ: buildOrgan,
  sisters: (p) => bare(buildEnd(p.arms.crossing, gableOf(p.arms.crossing, 'north'), p.wall.nave, 5.6, 8)),
  gable: (p) => { const { door, reach, thick } = p.chapter; return bare(buildEnd(p.arms.crossing, gableOf(p.arms.crossing, 'south'), p.wall.nave, 5.6, 8, { arch: door, reach, thick, sides: halfDoorway(p.chapter, -1) })); },
  chapter: (p) => (p.chapter.hall ? buildHallBay(p) : buildPair(p)), chapterDoor: (p) => (p.chapter.hall ? buildHallDoor(p) : buildPair(p, true)), chapterMiddle: (p) => (p.chapter.hall ? buildHallWay(p) : buildCentre(p)), chapterEnd: buildHallEnd, ladyBay: buildLadyBay, ladyWest: buildLadyWest, ladyEast: buildLadyEast,
  walk: (p) => buildWalk(p), walkDoor: (p) => buildWalk(p, true), walkPier: buildWalkPier, corner: (p) => buildCorner(p), gate: (p) => buildCorner(p, true), slype: buildSlype, garth: buildGarth,
  outBay: (p) => bare(outBay(p)), outWest: (p) => bare(outWest(p)), outArm: (p) => bare(outArm(p.arms.crossing)), outJoin: (p) => bare(outArm(p.arms.crossing, p.cross.ends[1] - p.cross.ends[0], true)), outGable: (p) => bare(outGable(p.arms.crossing)), outTower: (p) => bare(outTower(p.arms.crossing)), outHouse: (p) => bare(outHouse(p)), sky: () => bare(buildSky()),
};
/** Milliseconds each takes on a fast computer, which is all that is known of a machine until it has made something. */
export const COST: Record<MeshName, number> = { bay: 300, quire: 200, junction: 130, free: 60, crossing: 330, west: 200, east: 90, screen: 700, scissors: 60, stalls: 220, turned: 160, stallEnd: 20, throne: 200, font: 250, altar: 430, organ: 110, sisters: 90, gable: 90, chapter: 260, chapterDoor: 260, chapterMiddle: 220, chapterEnd: 250, ladyBay: 300, ladyWest: 250, ladyEast: 300, walk: 170, walkDoor: 170, walkPier: 30, corner: 170, gate: 170, slype: 170, garth: 5, outBay: 60, outWest: 60, outArm: 60, outJoin: 60, outGable: 90, outTower: 100, outHouse: 150, sky: 5 };

const outdoors = (n: MeshName) => n.startsWith('out') || n === 'sky';
/** Numbers for the chip, without the points that none of the versions uses. */
function packed(b: Builder, index: Uint32Array<ArrayBuffer>): Mesh {
  let { vertices } = b.pack(); const place = new Uint32Array(b.verts.length).fill(0xffffffff); let n = 0; for (const i of index) if (place[i] === 0xffffffff) place[i] = n++;
  if (n < place.length * 0.9) { const w = VERTEX_BYTES / 4, from = new Uint32Array(vertices), to = new Uint32Array(n * w); place.forEach((at, i) => { if (at !== 0xffffffff) for (let k = 0; k < w; k++) to[at * w + k] = from[i * w + k]; }); vertices = to.buffer; for (let i = 0; i < index.length; i++) index[i] = place[index[i]]; }
  return { vertices, index, count: index.length };
}
export function cutStone(p: Plan, name: MeshName, lean: boolean): Cut {
  const { stone, blockers, sites = [] } = BUILD[name](p), far = outdoors(name), { index, levels, blocks } = stone.blocks(lean || far ? LEAN : ERRORS);
  const shell = far ? undefined : shellOf([{ b: stone, index: index.subarray(levels[2].first, levels[2].first + levels[2].count) }, ...(blockers ? [{ b: blockers }] : [])]);
  return { ...packed(stone, index), levels, blocks, sites, shell, ...(blockers?.index.length && { roof: packed(blockers, Uint32Array.from(blockers.index)) }) };
}
/** `least` is the finest level that is wanted: whatever is finer is left out, and the levels that stood for it show this one. */
export function carveThing(f: Furniture, name: string, least: number): Carved {
  const b = new Builder(), t = f.things.find((t) => t.name === name); if (!t) throw new Error(`Nothing here is called ${name}`); t.carve(b);
  const { index, levels, blocks } = b.blocks(FINE.slice(least), 1000), lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
  for (const { box } of blocks) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], box[0][k]); hi[k] = Math.max(hi[k], box[1][k]); }
  return { ...packed(b, index), levels: FINE.map((_, i) => levels[Math.max(0, i - least)]), least, box: [lo, hi] };
}

export const fieldOf = (p: Plan, a: Air): Field => ({ bay: () => bayField(p), quire: () => bayField(p.arms.quire), cross: () => crossField(p), aside: () => chapterField(p.chapter, p.cloister.mid - p.chapter.x), walk: () => walkField(p), lady: () => ladyField(p.lady) })[a]();
/** Where the middle of a store's box stands. */
const middleOf = (p: Plan, a: Air): [number, number] => (a === 'cross' ? [0, p.cross.y] : a === 'aside' ? [p.chapter.x, p.chapter.y] : a === 'walk' ? [p.cloister.x, p.cloister.y] : a === 'lady' ? [p.lady.x, p.lady.y] : [0, 0]);
const indoors = (q: Part) => !['chapter', 'lady', 'walk', 'outside', 'sky'].includes(q.kind);
/** The pieces of stone that a store's map takes in. The crossing's holds the half that runs south, with the first bays of the nave and the eastern arm. */
export function around(p: Plan, parts: Part[], a: Air): Part[] {
  const c = p.cross;
  return a === 'bay' || a === 'quire' ? [parts.find((q) => q.mesh === a)!] : a === 'cross' ? parts.filter((q) => q.box[1][0] > 0 && q.box[1][1] > c.y - 9 && q.box[0][0] < c.gable + 1 && q.box[0][1] < c.y + 9 && q.mesh !== 'sisters' && indoors(q)) : parts.filter((q) => q.kind === (a === 'aside' ? 'chapter' : a));
}
export function mapAir(p: Plan, a: Air, shells: Partial<Record<MeshName, Shell>>): Voxels {
  const [x, y] = middleOf(p, a), k = p.cloister, h = p.chapter, single = a === 'bay' || a === 'quire';
  const stone = around(p, layout(p), a).map((q) => { const [cos, sin] = turned(single ? 0 : q.quarters), dx = single ? 0 : q.at[0] - x, dy = single ? 0 : q.at[1] - y; return { b: shells[q.mesh]!, move: (v: V3): V3 => [cos * v[0] - sin * v[1] + dx, sin * v[0] + cos * v[1] + dy, v[2]] }; });
  // Doorways between one store and the next are walled up, or light would leak through where the other room should be.
  const shut = a === 'cross' ? [{ b: shutDoorway(p) }] : a === 'aside' ? [{ b: shutGate(p), move: ([u, v, z]: V3): V3 => [k.mid - h.x + u, -h.narrow - v, z] }] : a === 'walk' ? [{ b: shutGate(p), move: ([u, v, z]: V3): V3 => [k.mid - k.x + u, k.slype[1] - k.y + v, z] }] : [];
  return voxelise(fieldOf(p, a), [...stone, ...shut]);
}

let last: Plan | undefined, inside: { p: Plan; crowd: number; f: Furniture } | undefined;
const paintWall = ({ boards }: Furniture, salt: string, name: number) => { const f = boards[name]; if (f.kind === 'brass') return brass(salt, f, PANEL); if (f.kind === 'gilt') return gilt(salt, f, PANEL); if (f.kind !== 'fresco') throw new Error(`Board ${name} is painted on the page`); return fresco(salt, f, PANEL); };
const within = (p: Plan, crowd: number) => (inside?.p === p && inside.crowd === crowd ? inside : (inside = { p, crowd, f: furnish(p, crowd) })).f;
export function fulfil(o: Order): Made<Order['kind']> {
  const p = last?.salt === o.salt ? last : (last = planOf(o.salt));
  return o.kind === 'stone' ? cutStone(p, o.name, o.lean) : o.kind === 'thing' ? carveThing(within(p, o.crowd), o.name, o.least) : o.kind === 'rose' ? picturesOf(p).maps[o.name].make(o.lean) : o.kind === 'fresco' ? paintWall(within(p, o.crowd), o.salt, o.name) : o.kind === 'cartoon' ? sheetOf(o.salt, picturesOf(p).saints, o.name, o.lean) : mapAir(p, o.name, o.shells);
}
/** The blocks of memory in an answer, which can be handed over instead of copied. */
export function buffersOf(x: unknown, found: ArrayBuffer[] = []): ArrayBuffer[] {
  if (x instanceof ArrayBuffer) { if (!found.includes(x)) found.push(x); } else if (ArrayBuffer.isView(x)) buffersOf(x.buffer, found); else if (x && typeof x === 'object') for (const v of Object.values(x)) buffersOf(v, found);
  return found;
}
