/**
 * What is known of a building before any of it stands: its plan, where every piece goes, what will be in it. From that it works out what a visitor can see,
 * what they could reach soon, and in what order the yard should make things. Needs no graphics, so the masons can start before the graphics chip is ready.
 */
import type { V3 } from '../capital';
import { furnish, type Furniture, type Thing } from './furnish';
import { ARM_END, cellOf, layout, type MeshName, type Part, type Room } from './layout';
import { NAMES } from './history';
import { around, COST, FINE, type Air, type Carved, type Cut } from './pieces';
import { planOf, type Plan } from './plan';
import { placeOf, walkTo } from './reach';
import { apart, Sight, type Eye } from './sight';
import type { Shell, Voxels } from './voxels';
import type { Yard } from './yard';

export interface Look { eye: V3; /** From +y, towards +x. */ yaw: number; pitch: number; /** Upright angle of view. */ fov: number }
export type Store = 'bay' | 'cross' | 'aside' | 'walk' | 'lady';
export const STORES: Store[] = ['bay', 'cross', 'aside', 'walk', 'lady'];
/** The stores that take the place of the crossing's, by the room that uses each. */
export type Apart = 'aside' | 'walk' | 'lady';
export const APART: Partial<Record<Room, Apart>> = { chapter: 'aside', lady: 'lady', walk: 'walk', outside: 'walk' };
export interface Item extends Thing { rooms: Room[]; box: [V3, V3] }
/** What shows from one place: pieces, things with the level each needs, and stores of light. */
export interface Survey { sight: Sight; meshes: Set<MeshName>; things: Map<string, number>; stores: Set<Store> }

export function eyeOf(k: Look, aspect: number): Eye {
  const cy = Math.cos(k.yaw), sy = Math.sin(k.yaw), cp = Math.cos(k.pitch), sp = Math.sin(k.pitch), t = Math.tan(k.fov / 2);
  return { at: k.eye, right: [cy, -sy, 0], up: [-sy * sp, -cy * sp, cp], back: [-sy * cp, -cy * cp, -sp], tanX: t * aspect, tanY: t };
}
/** How plain something may be, `near` metres away: its error must stay under `slack` of a pixel, of which there is one in `scale` metres a metre away. */
export const plainest = (errors: number[], near: number, scale: number, slack: number) => { let i = errors.length - 1; while (i && errors[i] > Math.max(0.3, near) * scale * slack) i--; return i; };

export class Works {
  readonly plan: Plan; readonly parts: Part[]; readonly furniture: Furniture; readonly items: Item[]; readonly stores: 1 | 2;
  /** For tests: count everything on the screen as seen, even what is hidden. */ showAll = false;
  /** Where the visitor is, what shows from there, and which way they look. */ private eye: V3 = [0, 0, 1.65]; private seen?: Survey;
  private stones = new Map<string, Promise<Cut>>(); private rooms = new Map<MeshName, Room[]>();
  constructor(readonly salt: string, readonly lean: boolean, private yard: Yard, /** That many more things, for trials. */ private crowd = 0) {
    const plan = (this.plan = planOf(salt)); this.parts = layout(plan); this.furniture = furnish(plan, crowd); this.stores = plan.arms.quire === plan.arms.nave ? 1 : 2;
    for (const q of this.parts) { const r = this.rooms.get(q.mesh) ?? []; for (const x of q.rooms) if (!r.includes(x)) r.push(x); this.rooms.set(q.mesh, r); }
    const roomsAt = new Map<number, Room[]>(); for (const q of this.parts) if (!roomsAt.has(q.cell) && !APART[q.rooms[0]]) roomsAt.set(q.cell, q.rooms);
    this.items = this.furniture.things.map((t) => ({ ...t, rooms: placeOf(plan, t.at) === 'lady' ? ['lady'] : (roomsAt.get(Math.min(cellOf(plan, t.at[0], t.at[1]), ARM_END)) ?? ['crossing']), box: [t.at.map((x) => x - t.reach) as V3, t.at.map((x) => x + t.reach) as V3] }));
  }
  private get whose() { return { salt: this.salt, lean: this.lean, crowd: this.crowd }; }
  get names() { return [...this.rooms.keys()]; }
  /** What to say while a piece is made. */
  readonly words = (): Partial<Record<MeshName, string>> => {
    const { nave, crossing, quire } = this.plan.arms;
    return { bay: `Raising the ${NAMES[nave.style]} nave`, quire: `Raising the ${NAMES[quire.style]} quire`, junction: 'Joining the transepts to the nave', free: `Raising ${NAMES[crossing.style]} transepts`, crossing: 'Hoisting stone up the tower', screen: 'Carving the rood screen', scissors: 'Propping the tower', stalls: 'Fitting the choir stalls', turned: 'Turning the return stalls', stallEnd: 'Carving poppyheads', throne: 'Measuring the bishop for a throne', font: 'Filling the font', altar: 'Dressing the high altar', organ: 'Voicing the organ', west: 'Closing the west front', east: 'Setting out the great east window', chapter: 'Seating the chapter', chapterDoor: 'Cutting a door to the chapter house', chapterMiddle: 'Laying tiles in the chapter house', chapterEnd: 'Carving a good seat for the dean', ladyBay: 'Counting canopies in the Lady Chapel', ladyWest: 'Cutting a way through to the Lady Chapel', ladyEast: 'Dressing the altar of the Lady Chapel', walk: 'Vaulting the cloister walks', walkDoor: 'Opening doors to the garden', corner: 'Turning the corners of the cloister', slype: 'Roofing the slype', garth: 'Mowing the garden', outBay: 'Propping the nave with buttresses', outArm: 'Leading the roofs', outTower: this.plan.cloister.spire ? 'Raising the spire' : 'Topping out the tower', sky: 'Hanging the sky' };
  };

  /** What shows from here, on a picture `h` pixels high. */
  survey(k: Look, aspect: number, h: number, boxes?: (i: Item) => [V3, V3]): Survey {
    const sight = new Sight(eyeOf(k, aspect), this.plan, undefined, this.showAll), scale = (Math.tan(k.fov / 2) * 2) / h, meshes = new Set<MeshName>(), things = new Map<string, number>(), { rooms: r } = sight, stores = new Set<Store>();
    if (this.lean && walkTo(this.plan, k.eye, 'lady') > 0) sight.shut(['lady']); // a dark doorway, a finger wide
    for (const q of this.parts) if (!meshes.has(q.mesh) && sight.sees(q.rooms, q.box)) meshes.add(q.mesh);
    for (const i of this.items) { const box = boxes?.(i) ?? i.box; if (sight.sees(i.rooms, box)) things.set(i.name, plainest(FINE, apart(k.eye, box), scale, 0.4)); }
    if (r.nave.length || r.quire.length) stores.add('bay'); if (r.crossing.length) stores.add('cross'); if (r.chapter.length) stores.add('aside'); if (r.lady.length) stores.add('lady'); if (r.walk.length || r.outside.length) stores.add('walk');
    this.eye = k.eye; this.seen = { sight, meshes, things, stores };
    return this.seen;
  }
  /** Metres on foot until any of a piece could show. */
  walk(name: MeshName): number { return Math.min(...this.rooms.get(name)!.map((r) => walkTo(this.plan, this.eye, r))); }
  /** Seconds until some pieces could be made, at the speed this machine has shown. */
  takes(names: MeshName[]): number { return (names.reduce((s, n) => s + COST[n], 0) * this.yard.slowness) / 1000 / this.yard.hands; }

  // What is made first: maps of the air, since much waits for them; then what shows, the longest jobs first; then the rest by how far away it is on foot.
  private order = (name: MeshName) => () => (this.seen?.meshes.has(name) ? 1 : 10 + this.walk(name)) - COST[name] / 1000;
  stone(name: MeshName): Promise<Cut> {
    let made = this.stones.get(name); if (!made) this.stones.set(name, (made = this.yard.ask<'stone'>({ ...this.whose, kind: 'stone', name }, this.order(name), COST[name]))); return made;
  }
  /** The answer has been used, and will be wanted again only if the piece has been taken down meanwhile. */
  forget(name: MeshName) { this.stones.delete(name); }
  thing(i: Item, least: number): Promise<Carved> { return this.yard.ask<'thing'>({ ...this.whose, kind: 'thing', name: i.name, least }, () => { const d = Math.hypot(i.at[0] - this.eye[0], i.at[1] - this.eye[1]); return this.seen?.things.has(i.name) ? 1 + d / 100 : 12 + d; }); }
  air(name: Air, shells: Partial<Record<MeshName, Shell>>): Promise<Voxels> { return this.yard.ask<'air'>({ ...this.whose, kind: 'air', name, shells }, () => (this.seen?.stores.has(name === 'quire' ? 'bay' : name) ? -10 : 9)); }
  rose(name: number): Promise<Float32Array<ArrayBuffer>> { return this.yard.ask<'rose'>({ ...this.whose, kind: 'rose', name }, () => 0); }

  /** The glaziers' drawings. Windows are glazed without their people first, so these wait until what shows has been built. */
  cartoon(name: number): Promise<Uint8Array<ArrayBuffer>> { return this.yard.ask<'cartoon'>({ ...this.whose, kind: 'cartoon', name }, () => 1.5 + name / 100); }

  /** A piece of a mural, or half a brass. It is wanted once the visitor is near it, so it does not wait for anything. */
  fresco(name: number): Promise<Uint8Array<ArrayBuffer>> { return this.yard.ask<'fresco'>({ ...this.whose, kind: 'fresco', name }, () => 1); }

  /** The pieces whose stone a store's map takes in. */
  needs(s: Store): MeshName[] { return [...new Set((s === 'bay' ? (['bay', ...(this.stores > 1 ? ['quire'] : [])] as Air[]) : [s]).flatMap((a) => around(this.plan, this.parts, a).map((q) => q.mesh)))]; }
  /** Set the masons to work on what will be seen first. */
  begin(k: Look, aspect: number, h: number) { const { meshes, stores } = this.survey(k, aspect, h); for (const n of new Set([...[...stores].flatMap((s) => this.needs(s)), ...meshes])) void this.stone(n).catch(() => {}); }
  /** Stop working on it. */
  stop() { this.yard.clear(this.salt); }
}
