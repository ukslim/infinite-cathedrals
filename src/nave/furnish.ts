/**
 * Everything that stands, hangs or lies in the building and differs from bay to bay: tombs, tablets, floor slabs, boards, candles, new works.
 *
 * `furnish` only plans: every thing is made with a `Blank` builder, which settles its size, place and lettering but carves nothing. `Thing.carve` then goes back to where its
 * random stream was, and makes the same thing in earnest: a worker calls it for the one that is wanted. So a thing must take all it needs from the stream it gives
 * to `thing`, in the same order whether it is carved or not: nothing random inside a `grid`, and no choice that depends on the vertices.
 */
import { tracesOf, walledDoor } from './traces';
import { PLATE, SLAB as STONE, type Brass } from '../glass/brass';
import type { Fresco } from '../glass/fresco';
import { giltFor, type Gilt } from '../glass/gilt';
import { leafAt, MOSAIC, WINGED } from './reredos';
import { localSaint, type Saint } from './saintly';
import type { V3 } from '../capital';
import { box, circle, cut, join, once, trace, type ProfilePoint } from '../geometry/profile';
import { Blank, Builder, lerp, M } from '../geometry/mesh';
import { stream, type Rng } from '../rng';
import { familiesOf, type Family } from './families';
import { brassText, ledgerText, monumentText, shrineText, mottoOf, passage, tabletText, type Board, type Hatchment, type Lettering } from './inscriptions';
import { chestTomb, copedStone, tube, type Box } from './memorials';
import type { Arm } from './history';
import { lay, type Estate } from './effigy';
import { grand, SIZE, type Canopied } from './grand';
import { CHANTRY, chantry, over, PARTS, SHAPES } from './chantry';
import { stand } from './statue';
import { buildClock, clockOf } from './clock';
import { angelsOf, carveAngel } from './angel';
import { flagsOf, FOOT, hangFlag, POLE } from './colours';
import { carveHead, headsOf } from './heads';
import type { Colour } from './regiment';
import { pavementOf } from './pavement';
import { shrine, shrineOf } from './shrine';
import { MONUMENT, monument, TALL } from './monument';
import { ALTAR, altarAt, nichesOf, BACK, choirOf, organAt, DESK, PIECE, REACH, STALL, BACKED } from './choir';
import { armAt, bayAt, CELLS, cellOf, MIDDLE } from './layout';
import type { Plan } from './plan';
import { fontOf } from './font';
import { buildLectern, lecternAt, WIDE } from './lectern';
import { buildPulpit, preachers, pulpitOf, REACH as AROUND } from './pulpit';
import { CANDLES, throneOf } from './throne';
import { SCISSORS } from './scissors';
import { SCREEN } from './screen';
import { NICHE, standsOf, TABLE } from './lady';
import { madeFor } from './modern';
import { bracket, seatMary } from './mary';
import { mother } from './mother';
import { muralOf, plaster } from './murals';
import { leftOf, saint } from './saints';
import { hang, orderOf, whereIs } from './hang';
import { Wall } from './wall';
import { picturesOf, type Pictures } from './windows';

/** After the cells of the church comes one for the candles of the Lady chapel. The shader knows it too. */
const LADY = CELLS;
export interface BayThings {
  /** Up to two solid things, for shade. */ boxes: Box[];
  /** Middle, half its width, and the picture of its lettering. */ ledger?: { x: number; y: number; half: number; layer: number; /** 0 to 1. */ wear: number };
  candles?: { at: V3; strength: number };
  /** Pictures in the lower windows. In a transept, the east side comes first. */ windows: [south: number, north: number];
}
export interface Spot { from: [number, number]; at: V3; zoom: number }
/** One thing that is carved by itself, when it is wanted. */
export interface Thing { name: string; /** Roughly its middle. */ at: V3; /** No part of it is further from there than this. */ reach: number; /** Whether it shows one of the pictures of the stations, which are kept apart from the rest. */ pictured?: boolean; /** Makes it. */ carve: (b: Builder) => void }
export interface Furniture {
  things: Thing[]; /** For each lettering and each board, whereabouts it is, so that the nearest can be written first. */ written: V3[]; hung: (V3 | undefined)[];
  /** By cell: see layout.ts. */ bays: BayThings[]; letterings: Lettering[]; boards: (Board | Hatchment | Colour | Fresco | Brass | Gilt)[]; families: Family[]; pictures: Pictures;
  /** Height, middle and half-length of the table of water, when there is one. */ pool?: { at: V3; long: number };
  /** What a visitor cannot walk through. */ solid: Box[];
  spots: Record<string, Spot>;
}

/** `crowd` adds that many more things, wherever there is a floor or a wall, to see how the page bears it. */
export function furnish(p: Plan, crowd = 0): Furniture {
  const things: Thing[] = [], blank = new Blank(), written: V3[] = [], hung: (V3 | undefined)[] = []; let here: V3 = [0, 0, 0], given: number[] = [], again: number[] | undefined;
  const thing = <T>(name: string, at: V3, reach: number, r: Rng | undefined, make: (b: Builder) => T, pictured?: boolean): T => {
    const back = r?.mark(), letters: number[] = []; given = letters; here = at;
    things.push({ name, at, reach, ...(pictured && { pictured }), carve: (b) => { back?.(); again = [...letters]; make(b); again = undefined; } }); return make(blank);
  };
  const families = familiesOf(p.salt), letterings: Lettering[] = [], boards: (Board | Hatchment | Colour | Fresco | Brass | Gilt)[] = families.map((family) => ({ kind: 'arms', family })), solid: Box[] = [], spots: Record<string, Spot> = {};
  const bays: BayThings[] = Array.from({ length: CELLS + 1 }, () => ({ boxes: [], windows: [0, 0] })), at = (bay: number) => bays[bay + p.reach], g = stream(p.salt, 'nave', 'furnishing'), last = p.reach + p.cross.quire, cy = p.cross.y;
  const { history } = p, pictures = picturesOf(p), armOf = (bay: number): Arm => (bay > p.reach ? 'quire' : 'nave');
  const letter = (l: Lettering, at?: V3) => { if (!at && again) return again.shift()!; written.push(at ?? here); const n = letterings.push(l) - 1; if (!at) given.push(n); return n; }; for (const _ of boards) hung.push(undefined);

  // The new work comes first, since it gets the best place.
  const made = madeFor(p, g.pick([-2, -1, 1])), { bay: newBay, arm: newArm } = made; spots.sculpture = made.spot;
  for (const { name, at, reach, carve } of made.parts) thing(name, at, reach, undefined, (b) => { if (b !== blank) carve(b); });
  solid.push(...made.solid); for (const it of made.shade ?? made.solid) bays[cellOf(p, (it.lo[0] + it.hi[0]) / 2, (it.lo[1] + it.hi[1]) / 2)].boxes.push(it);

  // The font, by the west door. Its bowl and whatever is over it throw shade: as boxes inside them, or their corners would stripe the bowl itself. Nobody climbs its steps.
  const font = fontOf(p); if (!font) spots.font = made.spot; else {
    const { at: [x, y], reach, half, foot, rim, lifted, lid, side } = font, r = reach + 0.02, wide = half * (font.sides === 4 ? 0.95 : 0.64), low: Box = { lo: [x - wide, y - wide, font.kind === 'tub' || font.pool ? 0 : rim - 0.38], hi: [x + wide, y + wide, rim] }, lid_ = { none: 0, lid: 0, spire: 1.7, dome: 0.8 }[lid], cell = bays[cellOf(p, x, y)];
    solid.push({ lo: [x - r, y - r, 0], hi: [x + r, y + r, 1.3] }); cell.boxes.push(low); if (lid_ && cell.boxes.length < 2) cell.boxes.push({ lo: [x - half * 0.6, y - half * 0.6, rim + lifted], hi: [x + half * 0.6, y + half * 0.6, rim + lifted + lid_] });
    const far = lid === 'spire' ? 3.7 : lid === 'dome' ? 3.1 : 2.5, s = side || 1; spots.font = { from: [x - s * far * 0.72, y + far * 0.69], at: [x, y, lid === 'spire' ? foot + 1.55 : lid === 'dome' ? foot + 1.15 : foot + 0.52], zoom: 1 };
  }
  const pool = made.pool ?? font?.pool;

  // The pulpit, by the last pier of the nave, with its stair and the board over it, and the lectern across from it.
  {
    const t = pulpitOf(p), [x, y] = t.at, q = 0.44, cell = bays[cellOf(p, x, y)]; for (const part of ['pulpit', 'stair', ...(t.board ? ['board' as const] : [])] as const) thing(`pulpit${part === 'pulpit' ? '' : ` ${part}`}`, [x, y, part === 'board' ? t.board! + 0.3 : t.rim * 0.55], part === 'board' ? 2.3 : part === 'stair' ? 1.9 : 1.75, undefined, (b) => { if (b !== blank) buildPulpit(b, p, part); });
    for (const k of t.who.keys()) thing(`pulpit figure ${k}`, [x - t.side * 0.5, y, t.floor + 0.45], 0.8, undefined, (b) => { if (b !== blank) preachers(b, p, k); });
    cell.boxes.push({ lo: [x - q, y - q, t.floor - 0.05], hi: [x + q, y + q, t.rim - 0.05] }); if (t.board) cell.boxes.push({ lo: [x - 0.55, y - 0.55, t.board + 0.04], hi: [x + 0.55, y + 0.55, t.board + 0.18] }); solid.push({ lo: [x - AROUND * 0.9, y - AROUND, 0], hi: [x + AROUND * 0.9, y + AROUND, 2.5] });
    spots.pulpit = { from: [x - t.side * (t.board ? 4.1 : 3.3), y - (t.board ? 3.0 : 2.4)], at: [x, y, t.board ? 2.2 : t.rim * 0.56], zoom: 1 };
    const [u, v] = lecternAt(p), r = stream(p.salt, 'lectern', 'words'); thing('lectern', [u, v, 1], 1.15, r, (b) => { const words = letter(passage(r, families[0])); if (b !== blank) buildLectern(b, p, words); });
    solid.push({ lo: [u - WIDE, v - WIDE, 0], hi: [u + WIDE, v + WIDE, 1.8] }); const s = -Math.sign(u); spots.lectern = { from: [u + s * 1.15, v - 1.75], at: [u, v, 1.02], zoom: 1 }; spots.bible = { from: [u + 0.02, v + 0.98], at: [u, v + 0.16, 1.28], zoom: 1 };
  }

  // Windows: what is left of the old glass, and perhaps one of the new. The more was broken, the more windows are filled with pieces.
  const modern: [number, 0 | 1] = [pictures.newIn === 'nave' ? g.pick([-3, -2, 1, 2, 3]) : p.reach + g.int(1, p.cross.quire - 1), g.chance(0.5) ? 0 : 1], common = (arm: Arm) => { const { whole, broken } = pictures.lower[arm]; return history.broken > 0.75 ? broken : whole[0]; };
  const old = (arm: Arm, r: number, gift: number) => { const { whole, broken, victorian } = pictures.lower[arm]; if (victorian !== undefined && gift < 0.5) return victorian; const lost = 0.1 + 0.6 * history.broken; return r < lost ? broken : whole[r < lost + (1 - lost) * 0.6 ? 0 : 1]; };
  // One bay stands for a whole arm when bounced light is worked out: the middle one of the nave, and the last there could be of the quire. They keep the commonest kind.
  bays.forEach((b, i) => { b.windows = [0, 0].map(() => common(i < 11 ? 'nave' : i < 16 ? 'quire' : 'crossing')) as [number, number]; });
  for (let bay = -p.reach; bay <= last; bay++) for (const side of [0, 1] as const) if (bay && bay + p.reach !== 15) at(bay).windows[side] = old(armOf(bay), stream(p.salt, 'nave', `bay ${bay}`, side, 'glass').next(), stream(p.salt, 'nave', `bay ${bay}`, side, 'gift').next());
  for (const s of [-1, 1]) for (let k = 2; k < p.cross.ends.length; k++) for (const side of [0, 1] as const) bays[MIDDLE + s * k].windows[side] = old('crossing', stream(p.salt, 'transept', s, k, side, 'glass').next(), stream(p.salt, 'transept', s, k, side, 'gift').next());
  if (pictures.weather !== undefined) {
    const [bay, side] = modern, s = side ? -1 : 1; at(bay).windows[side] = pictures.weather;
    spots['new window'] = { from: [s * 7.0, bayAt(p, bay) - 1.0], at: [s * p.aisle.glass, bayAt(p, bay), 4.7], zoom: 1.05 };
  }

  // The saint of the place has one in the quire, on the north side if the new one leaves it free.
  { const bay = p.reach + 1, side = pictures.weather !== undefined && modern[0] === bay && modern[1] === 1 ? 0 : 1, s = side ? -1 : 1, y = bayAt(p, bay); at(bay).windows[side] = pictures.legend; spots['saint\u2019s window'] = { from: [s * 6.9, y - 1.0], at: [s * p.aisle.glass, y, 4.7], zoom: 1.05 }; }
  { const { victorian } = pictures.lower.nave; if (victorian !== undefined) { const near = [1, -1, 2, -2, 3, -3, 4, -4, 5, -5].filter((bay) => Math.abs(bay) <= p.reach).flatMap((bay) => [0, 1].map((side) => ({ bay, side }))); let it = near.find(({ bay, side }) => at(bay).windows[side] === victorian);
    if (!it) at((it = near.find(({ bay, side }) => at(bay).windows[side] !== pictures.weather)!).bay).windows[it.side as 0 | 1] = victorian; const s = it.side ? -1 : 1, y = bayAt(p, it.bay); spots['victorian window'] = { from: [s * 6.9, y - 1.1], at: [s * p.aisle.glass, y, 4.7], zoom: 1.05 }; } }

  // The window to look at: the nearest filled with broken pieces, if history says there are some.
  { const near = [0, -1, 1, -2, 2, -3, 3, -4, 4, -5].filter((bay) => Math.abs(bay) <= p.reach), bay = history.broken > 0.45 ? (near.find((n) => at(n).windows[0] === pictures.lower.nave.broken) ?? 0) : 0; spots.window = { from: [6.9, bayAt(p, bay) - 1.1], at: [p.aisle.glass, bayAt(p, bay), 4.7], zoom: 1.05 }; }

  // The stalls: a thin slab for the shade of their backs, in every bay they reach but the altar's, which has room for no more than two, and what a visitor cannot step into.
  const choir = choirOf(p);
  for (const s of [-1, 1]) {
    const row = choir.pieces - (s > 0 ? 1 : 0), to = choir.from + row * PIECE, at = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]), [x0, x1] = at(BACK - 0.02, BACK + 0.08);
    for (let k = 1; k <= p.cross.quire; k++) { const y = bayAt(p, p.reach + k); if (y - p.bay / 2 < to && p.reach * 2 + k !== cellOf(p, 0, altarAt(p) - 0.3)) bays[p.reach * 2 + k].boxes.push({ lo: [x0, choir.from, 0], hi: [x1, to, 3] }); }
    { const [a, b] = at(BACK - 0.62, BACK + 0.12); solid.push({ lo: [a, choir.from - 0.03, 0], hi: [b, to + 0.1, 4] }); }
    for (let i = 0; i < row; i++) { const [a, b] = at(BACK - REACH, BACK - 0.94), y = choir.from + (i + 0.5) * PIECE; solid.push({ lo: [a, y - DESK - 0.03, 0], hi: [b, y + DESK + 0.03, 1.3] }); }
    const w = (BACKED * STALL) / 2 + 0.09, [a, b] = at(choir.beside - w, choir.beside + w); solid.push({ lo: [a, cy + SCREEN.back + 0.2, 0], hi: [b, choir.turned + 1.38, 4] });
  }
  // The bishop's throne, at the end of the south row. Nobody else may go up to it.
  {
    const t = throneOf(p), { y, stage, top } = t, [out, , tall] = CANDLES(t); bays[cellOf(p, 0, y)].candles = { at: [BACK - out, y, tall + 0.6], strength: 5 }; solid.push({ lo: [BACK - stage.foot - 0.28, y - PIECE / 2 + 0.06, 0], hi: [BACK + 0.12, y + PIECE / 2 - 0.06, 4] });
    spots.throne = { from: [-1.2, y + 0.45], at: [BACK - 0.9, y, Math.min(3.0, top * 0.36)], zoom: top > 7 ? 0.85 : 1.15 };
  }
  // The high altar. Its wall shades the bays on both sides of it.
  {
    const y = altarAt(p), cell = (q: number) => bays[cellOf(p, 0, q)], wall: Box = { lo: [-ALTAR.half, y, 0], hi: [ALTAR.half, y + ALTAR.deep, ALTAR.wall(p) - 0.02] }, table: Box = { lo: [-ALTAR.table.half, y - ALTAR.table.near - ALTAR.table.deep, 0], hi: [ALTAR.table.half, y - ALTAR.table.near, 1.45] };
    for (const q of new Set([cell(y - 0.3), cell(y + ALTAR.deep + 0.3)])) q.boxes.push(wall); cell(y - 0.3).boxes.push(table);
    cell(y - 0.3).candles = { at: [0, y - 1.0, 2.5], strength: ALTAR.six(p) ? 5 : 3 };
    solid.push({ lo: [-ALTAR.half, y - 0.1, 0], hi: [ALTAR.half, y + ALTAR.deep, 5] }, { lo: [-ALTAR.wide, y - ALTAR.reach, 0], hi: [ALTAR.wide, y - 0.1, 5] }); for (const s of [-1, 1]) solid.push({ lo: [s > 0 ? 0.6 : -ALTAR.railed, y - ALTAR.rail - 0.05, 0], hi: [s > 0 ? ALTAR.railed : -0.6, y - ALTAR.rail + 0.05, 0.8] });
    spots.altar = history.altar.kind === 'ciborium' ? { from: [-0.9, y - 8.4], at: [0, y, 3.9], zoom: 0.85 } : { from: [-0.7, y - 6.6], at: [0, y, history.altar.kind === 'classical' ? 2.8 : 2.5], zoom: 1 };
    if (history.jesse?.where === 'east') { const end = cy + p.cross.half + p.cross.quire * p.bay; spots['tree of Jesse'] = { from: [0.45, end - 13], at: [0, end, p.arms.quire.style === 'norman' ? 9.6 : 8.9], zoom: 1.15 }; }
    // Whoever is still whole in its niches, or was put there since. The wall is built facing west along its own x, then turned (`layout.ts`).
    const { sills, tall, a, at: across } = nichesOf(p), { spared, saints } = history.altar;
    for (const [row, them] of [saints?.who ?? [], spared].entries()) for (const { s, i, who } of them) {
      const q = across(s, i), r = stream(p.salt, 'altar', 'statue', s, i, row); thing(`saint ${row}/${s}/${i}`, [-q, y, sills[row] + tall / 2], 0.6, r, (b) => { if (b === blank) return; const own = new Builder(); stand(own, r, who, [0.02, q, sills[row] + 0.02], tall, a, row ? M.dressed : M.alabaster, row ? lerp(0.45, 0.75, history.broken) : 0.08); for (const v of own.verts) v.open = (row ? lerp(0.25, 1, v.open) : v.open) * lerp(0.95, 0.6, Math.min(1, Math.max(0, v.p[0] + 0.1) / 0.24)); b.place(own, 1, [0, y, 0]); });
    }
    // Pictures on gold, a board at a time. Peter and Paul have the best places, and the saint of the house comes next.
    if (history.altar.kind === 'winged' || history.altar.kind === 'mosaic') {
      const r = stream(p.salt, 'altar', 'painted'), folds = history.altar.kind === 'winged', rest = (['John', 'Catherine', 'Edmund', 'Mary', 'Andrew', 'Edward', 'Barbara', 'James', 'Helena'] as Saint[]).map((v) => [r.next(), v] as const).sort((c, d) => c[0] - d[0]).map(([, v]) => v), own = localSaint(history.saint), { kind, ...f } = giltFor(folds ? 'tempera' : 'mosaic', r.int(0, 11), folds ? r.pick([['Peter', 'Paul'], [own, rest[0]], [rest[1], own]] as Saint[][]) : [rest[0], own, 'Peter', 'Paul', rest[1], rest[2]], r.next()), w = f.wide / f.across, h = f.high / f.up;
      for (let j = 0; j < f.up; j++) for (let i = 0; i < f.across; i++) {
        const s0 = i * w - f.wide / 2, half = folds && i % 3 ? 0 : 1, mid = s0 + w / 2, z = (folds ? WINGED.foot : MOSAIC.foot) + j * h, spot = (s: number, v: number) => (folds ? leafAt(-s, v, 0.001) : { p: [MOSAIC.x, -s, v] as V3, n: [-1, 0, 0] as V3 }), m = spot(mid, z + h / 2).p; hung.push([-m[1], y + m[0], m[2]]); const layer = boards.push({ kind, ...f, part: [i, j] }) - 1;
        // It is built facing -x, so what is on the left as one looks at it is on the side of +y.
        thing(`altarpiece ${i}/${j}`, [-m[1], y + m[0], m[2]], Math.hypot(w, h) / 2 + 0.05, undefined, (b) => { if (b === blank) return; const o = new Builder(), near = folds && half ? 0.012 : 0; o.grid(2, 2, folds ? M.tempera : M.mosaic, (k, l) => { const s = s0 + k * w, q = near && Math.abs(Math.abs(s) - WINGED.half) < 1e-6 ? s + Math.sign(mid) * 1e-5 : s, { p: at_, n } = spot(q, z + l * h); return { p: at_, n: near ? spot(mid, 0).n : n, u: k, v: 1 - l, open: 1, layer }; }); b.place(o, 1, [0, y, 0]); });
      }
      spots.altarpiece = folds ? { from: [-0.25, y - ALTAR.rail - 0.5], at: [0, y, WINGED.foot + 0.72], zoom: 2.0 } : { from: [-1.2, y - ALTAR.rail - 1.4], at: [-0.9, y, MOSAIC.foot + 0.95], zoom: 1.5 };
    }
    if (saints || spared.length) { const { s, i } = saints ? saints.who[2] : spared[0], x = -across(s, i); spots.saints = saints ? { from: [x * 0.86, y - ALTAR.rail - 0.75], at: [Math.sign(x) * (ALTAR.middle + 1.25), y, 1.7], zoom: 1.5 } : { from: [x * 0.7, y - ALTAR.rail - 1.2], at: [x, y, sills[1] + tall * 0.66], zoom: 3.4 }; }
  }
  // What is left of the shrine, in the room behind it. The candles burn at the end where people come from.
  const hallowed = shrineOf(p);
  if (hallowed) {
    const { at: [x, y], half, wide, body, gone, candles, top } = hallowed, cell = bays[cellOf(p, x, y)]; for (const part of ['body', ...(top === 'bare' ? [] : ['top' as const]), 'candles'] as const) thing(part === 'body' ? 'shrine' : `shrine ${part}`, [x, y + (gone && part === 'candles' ? half : 0), part === 'top' ? body.high + 0.5 : gone ? 0.3 : 1.3], part === 'top' ? 1.35 : gone ? (part === 'candles' ? 0.7 : 1.85) : 2.2, undefined, (b) => { if (b === blank) return; const own = new Builder(); shrine(own, p, part); b.place(own, 0, [x, y]); });
    if (gone) solid.push({ lo: [x - 0.15, y + half - 0.15, 0], hi: [x + 0.15, y + half + 0.2, 0.8] }); else { const [cx, cy, z0, z1] = body.core; cell.boxes.push({ lo: [x - cx, y - cy, z0], hi: [x + cx, y + cy, z1] }); solid.push({ lo: [x - wide, y - half, 0], hi: [x + wide, y + half, 3] }); }
    cell.candles = { at: [x, y + candles[0][1] + (gone ? 0 : 0.12), candles[0][2] + (gone ? 0.42 : 0.3)], strength: gone ? 2.5 : 4 }; spots.shrine = gone ? { from: [0.75, y - 1.75], at: [0, y + 0.55, 0.2], zoom: 0.95 } : { from: [3.15, y + 2.0], at: [0, y - 0.05, 1.45], zoom: 0.9 };
  }
  { const [x, y, z] = organAt(p), on = p.history.organ.place === 'screen'; spots.organ = on ? { from: [-1.5, y - 8.5], at: [0, y, z + 2.1], zoom: 1.25 } : { from: [1.1, y + 1.6], at: [x, y, z + 1.7], zoom: 1 }; }
  const carpet = pavementOf(p); if (carpet.kind !== 'plain') spots.pavement = { from: [0.35, Math.max(carpet.from + 0.4, carpet.wide - 3.4)], at: [0, carpet.wide + 0.5, 0], zoom: 0.9 };
  spots.stalls = { from: [-0.5, choir.from - 0.3], at: [BACK, choir.from + 4.4, 1.9], zoom: 1 };
  // Seen over the desks from the middle of the choir, a little to one side so as to look past the edge of the seat's ledge.
  spots.misericords = { from: [-0.1, choir.from + PIECE * 1.5 - 0.25], at: [-(BACK - 0.15), choir.from + PIECE * 1.5, 1.0], zoom: 2.6 };

  // Slabs in the main vessel have had the whole procession over them, and those in the aisles less.
  const worn = (r: Rng, busy: boolean) => (busy ? r.range(0.5, 1) : r.range(0.3, 0.7));

  // Tombs under the arcades. The middle bay always has one.
  const lying: { who: Estate; bay: number; side: number }[] = [], sheltered = shelter(p, newBay, font ? [1 - p.reach] : []);
  for (let bay = -p.reach + 1; bay < last; bay++) for (const side of [1, -1]) {
    if (bay === p.reach || sheltered.some((q) => q.bay === bay && q.side !== side)) continue; // a canopy is all the shade that a bay has room for
    const r = stream(p.salt, 'nave', `bay ${bay}`, side, 'tomb');
    const always = bay === 0 && side === 1;
    const under = sheltered.find((q) => q.bay === bay && q.side === side), chosen = r.chance(0.26);
    if (!(always || under || chosen) || bay === newBay || at(bay).boxes.length > 1 || (font && font.side === side && bay === 1 - p.reach)) continue;
    const where: V3 = [side * p.pier.x, bayAt(p, bay), 0], first = r.int(0, 3), it = thing(`tomb ${bay}/${side}`, [where[0], where[1], 0.5], 1.6, r, (b) => always || r.chance(0.68) || under ? chestTomb(b, r, where, [first, (first + r.int(1, 3)) % 4], r.range(0.55, 1)) : copedStone(b, r, where, r.range(0.7, 1)));
    at(bay).boxes.push(it); if (!under) solid.push(it);
    // Many have somebody lying on them. Bishops are nearer the altar.
    const e = stream(p.salt, 'nave', `bay ${bay}`, side, 'effigy'), chest = it.hi[2] > 0.8, top: V3 = [where[0], where[1], it.hi[2]];
    if (under) {
      const { wide, half, solid: high } = SIZE, { kind } = under, [x, y] = where, /* well inside its walls, or they would stand in their own shade */ roof: Box = { lo: [x - wide + 0.29, y - half + 0.29, high[kind] - 0.5], hi: [x + wide - 0.29, y + half - 0.29, high[kind] - 0.06] }; at(bay).boxes.push(roof); solid.push({ lo: [x - wide, y - half, 0], hi: [x + wide, y + half, 4] }); // the tomb is inside it
      thing(`canopy ${bay}/${side}`, [x, y, 2.3], 3.1, undefined, (b) => { if (b === blank) return; const own = new Builder(), lot = stream(p.salt, 'canopy', bay, side), one = lot.int(0, 3); own.wear = lot.range(0.35, 0.75); grand(own, kind, [0, 1, 2, 3].map((i) => (one + i) % 4)); b.place(own, 0, [x, y]); });
      spots['canopied tomb'] ??= { from: [x - side * 4.6, y - 2.7], at: [x, y, high[kind] * 0.58], zoom: 0.95 };
    }
    if (!chest || !(always || under || e.chance(0.72))) continue;
    const who: Estate = under?.kind === 'gables' ? 'bishop' : lying.length && e.chance(0.75) ? e.pick((['lady', 'knight', 'bishop'] as const).filter((q) => q !== lying[lying.length - 1].who)) : e.pick(bay > p.reach ? ['bishop', 'bishop', 'knight', 'lady'] : ['knight', 'knight', 'lady', 'lady', 'bishop']), stone = e.pick(who === 'bishop' ? [M.alabaster, M.dressed, M.marble] : [M.alabaster, M.alabaster, M.dressed]), worn_ = e.range(0.45, 0.95);
    lying.push({ who, bay, side }); thing(`effigy ${bay}/${side}`, [top[0], top[1], top[2] + 0.2], 1.2, e, (b) => { if (b !== blank) lay(b, e, who, top, (it.hi[1] - it.lo[1]) / 2 - 0.1, stone, worn_, history.broken); });
    if (!spots.effigy || (bay === 0 && side === 1)) spots.effigy = { from: [where[0] - side * 0.98, where[1] - 0.12], at: [where[0], where[1] - 0.58, top[2] + 0.14], zoom: 1.25 };
  }
  spots.tomb = { from: [2.6, -2.0], at: [p.pier.x, 0.1, 0.55], zoom: 1.6 };

  for (let bay = -p.reach; bay <= last; bay++) {
    const r = stream(p.salt, 'nave', `bay ${bay}`, 'ledger');
    if (bay !== 0 && !r.chance(0.6)) continue;
    // Clear of the piers, the tombs, and anything standing in the middle.
    const nave = bay === 0 || r.chance(0.6), x = nave ? (bay === newBay ? (r.chance(0.5) ? 1 : -1) * r.range(1.7, 2.6) : bay > p.reach ? r.range(-0.9, 0.9) : r.range(-1.8, 1.8)) : (r.chance(0.5) ? 1 : -1) * r.range(7.9, 9.4), y = bayAt(p, bay) + r.range(-0.6, 0.6);
    if (nave && font && !font.side && bay === -p.reach) continue; // under the font's
    if (nave && carpet.kind !== 'plain' && y + 1.2 > carpet.from && y - 1.2 < carpet.to) continue; // nobody was buried under so costly a floor
    if (nave && y + 1.2 > altarAt(p) - ALTAR.rail && y - 1.2 < altarAt(p) + ALTAR.deep) continue; // under the altar's steps
    if (hallowed && nave && bay === last) continue;
    at(bay).ledger = { x, y, half: r.range(0.46, 0.56), layer: letter(ledgerText(p.salt, `bay ${bay}`, families), [x, y, 0]), wear: worn(r, nave) };
  }
  if (hallowed?.gone) { const [x, y] = hallowed.at; at(last).ledger = { x, y: y + 0.1, half: 0.52, layer: letter(shrineText(p.history, families[0]), [x, y, 0]), wear: 0.3 }; }
  const slab = at(0).ledger!; spots.ledger = { from: [slab.x + 0.1, slab.y - 1.7], at: [slab.x, slab.y, 0], zoom: 1.25 };

  // The stations of the cross have the best of the aisle walls: the middle of seven bays on each side.
  const order = orderOf(p), taken = new Set<string>();
  for (let n = 0; n < 14; n++) {
    const { bay, side } = whereIs(order, n), y = bayAt(p, bay), { middle } = thing(`station ${n + 1}`, [side * p.aisle.outer, y, 1.5], 1.4, undefined, (b) => hang(new Wall(b, side, p.aisle.outer, y, 0, 0), order, n, 0.74, p.aisle.sill - 0.3), true); taken.add(`${bay}/${side}`);
    spots[`station ${n + 1}`] = { from: [side * (p.aisle.outer - 1.75), y + 0.02], at: [side * p.aisle.outer, y, middle], zoom: 1.15 };
  }

  // What can be read in the stone. Only the walled-up door needs making.
  const { fire, join, door, marks } = tracesOf(p), wallAt = p.aisle.outer;
  if (door) { const { side, y } = door; taken.add(`${door.bay}/${side}`); thing('walled-up door', [side * wallAt, y, 1.15], 1.5, stream(p.salt, 'quire', 'door'), (b) => { if (b === blank) return; const own = new Builder(); walledDoor(own, p, stream(p.salt, 'quire', 'door')); b.place(own, side > 0 ? 0 : 2, [side * wallAt, y, 0]); }); spots['walled-up door'] = { from: [side * (wallAt - 2.6), y - 0.9], at: [side * wallAt, y, 1.15], zoom: 1.1 }; }
  if (fire) { const [x, y] = fire.at, s = Math.sign(x), { where } = history.traces.fire!; spots['burned stone'] = where === 'arch' ? { from: [-1.6, y - 7.5], at: [x, y, 5.2], zoom: 1 } : where === 'aisle' ? { from: [s * (wallAt - 3.4), y - 2.9], at: [s * wallAt, y, 2.3], zoom: 0.9 } : { from: [x - s * 6.4, y - 1.2], at: [x, y, 3], zoom: 0.95 }; }
  if (join) spots.join = { from: [wallAt - 3.1, join.y - 1.1], at: [wallAt, join.y, 2.4], zoom: 0.95 };
  if (history.events.some((e) => e.see === 'mason marks')) { const [x, y] = marks.at, s = Math.sign(x); spots['mason marks'] = { from: [s * (wallAt - 1.7), y], at: [x, y, 1.5], zoom: 1.5 }; }

  // Marble monuments against the same walls, in bays without a station. They leave no room beside them for tablets.
  const stones = new Set<string>();
  {
    const r = stream(p.salt, 'monuments', 'places'), free = Array.from({ length: last + p.reach - 1 }, (_, i) => i + 1 - p.reach).flatMap((bay) => ([1, -1] as const).map((side) => ({ bay, side, rank: r.next() + (bay > p.reach ? 0.35 : 0) }))).filter((q) => !taken.has(`${q.bay}/${q.side}`) && ![door, marks].some((o) => o?.bay === q.bay && o.side === q.side)).sort((a, b) => a.rank - b.rank);
    for (const { kind, year } of history.monuments) {
      const { half, deep, core } = MONUMENT, n = free.findIndex((q) => { const y = bayAt(p, q.bay), x = q.side * (wallAt - deep / 2); return solid.every((o) => o.lo[0] - 0.6 > x + deep / 2 || o.hi[0] + 0.6 < x - deep / 2 || o.lo[1] - 0.6 > y + half || o.hi[1] + 0.6 < y - half); }); if (n < 0) break; // clear of the font, and of whatever else stands so far out
      const [{ bay, side }] = free.splice(n, 1), y = bayAt(p, bay), x = side * wallAt, sill = p.arms[bay > p.reach ? 'quire' : 'nave'].aisle.sill; stones.add(`${bay}/${side}`);
      const box = (a: number, d: number, z: number, lo = 0): Box => ({ lo: [side > 0 ? x - d : x, y - a, lo], hi: [side > 0 ? x : x - side * d, y + a, z] }), cell = at(bay); solid.push(box(half, deep, sill)); if (cell.boxes.length < 2) cell.boxes.push(box(...core));
      thing(`monument ${kind}`, [x, y, 1.4], 1.75, undefined, (b) => { const l = monumentText(p.salt, families, kind, year, TALL[kind]), words = { layer: letter(l), coat: families.indexOf(l.family) }; if (b === blank) return; const own = new Builder(); monument(own, p, kind, sill, words); b.place(own, side > 0 ? 0 : 2, [x, y, 0]); });
      spots[{ couple: 'kneeling couple', bust: 'bust', mourner: 'mourner' }[kind]] = { from: [side * (wallAt - 2.9), y - side * 0.4], at: [x - side * 0.2, y, 1.34], zoom: 1.05 };
    }
  }

  // Tablets along the aisle walls, between the bench and the sill, one or two to a bay, and to the sides of a station.
  for (let bay = -p.reach; bay <= last; bay++) for (const side of [1, -1] as const) {
    const r = stream(p.salt, 'nave', `bay ${bay}`, side, 'tablets'), n = bay === 0 && side === 1 ? 2 : stones.has(`${bay}/${side}`) || [door, marks].some((q) => q?.bay === bay && q.side === side) ? 0 : r.pick(bay > p.reach ? [0, 0, 1] : [0, 1, 1, 2, 2]);
    for (let i = 0; i < n; i++) {
      const beside = taken.has(`${bay}/${side}`), s = beside ? (n === 1 ? r.pick([-1, 1]) : i * 2 - 1) * r.range(1.14, 1.2) : n === 1 ? r.range(-0.6, 0.6) : (i - 0.5) * r.range(1.75, 1.95), z = r.range(1.24, 1.3);
      thing(`tablet ${bay}/${side}/${i}`, [side * p.aisle.outer, bayAt(p, bay) - side * s, z], 1.1, r, (b) => tablet(new Wall(b, side, p.aisle.outer, bayAt(p, bay), s, z), r, (form, tall) => { const l = tabletText(p.salt, `bay ${bay}/${side}/tablet ${i}`, families, form, tall); return { layer: letter(l), coat: families.indexOf(l.family) }; }));
      if (bay === 0 && side === 1 && !i) spots.tablet = { from: [p.aisle.outer - 1.75, bay * p.bay - side * s], at: [p.aisle.outer, bay * p.bay - side * s, z + 0.08], zoom: 1.15 };
    }
  }

  // The colours of the regiment, on the piers of an aisle wall.
  {
    const s = history.colours?.side, flags = flagsOf(p, pictures.weather !== undefined && (modern[1] ? -1 : 1) === s ? modern[0] : undefined);
    for (const f of flags) { const mid: V3 = [f.at[0] - f.side * 1.3, f.at[1] + f.side * f.lean * 1.3, FOOT + 0.6], faces: [number, number] = [boards.push(f.colour) - 1, boards.push({ ...f.colour, back: true }) - 1]; hung.push(mid, mid); thing(f.name, mid, 1.7, undefined, (b) => { if (b !== blank) hangFlag(b, p.salt, f, faces); }); }
    if (flags.length) { const mid = flags[flags.length > 4 ? 2 : 0].at, x = mid[0] - s! * POLE.long * 0.55; spots.colours = { from: [x - s! * 1.1, mid[1] - 3.4], at: [x + s! * 0.1, mid[1] + 0.4, FOOT + 0.35], zoom: 1.05 }; }
  }
  // Hatchments, high on the nave walls over the piers.
  for (let bay = -p.reach; bay < p.reach; bay++) for (const side of [1, -1] as const) {
    const r = stream(p.salt, 'nave', `pier ${bay}`, side, 'hatchment');
    if (!(bay === -2 && side === 1) && !r.chance(0.22)) continue;
    const man = r.int(0, 3), wife = (man + r.int(1, 3)) % 4, layer = boards.push({ kind: 'hatchment', man: families[man], wife: families[wife], died: r.chance(0.6) ? 'husband' : 'wife', seed: r.int(0, 1e6) }) - 1, x = p.wall.nave - (p.style === 'perp' ? 0.25 : 0), at: V3 = [side * x, (bay + 0.5) * p.bay, 7.75]; hung.push(at);
    thing(`hatchment ${bay}/${side}`, at, 1.1, undefined, (b) => { b.wear = 0.4; hatchment(new Wall(b, side, x, at[1], 0, at[2]), 0.66, layer); b.wear = 0; }); // hung over the shafts, where they run up from the floor
    if (bay === -2 && side === 1) spots.hatchment = { from: [-2.6, (bay - 0.35) * p.bay], at: [p.wall.nave, (bay + 0.5) * p.bay, 7.75], zoom: 3.2 };
  }

  // What is left of the paintings on the walls: at the west ends of the aisles, and on the plain piers of a Norman nave.
  for (const { kind, side, lost, who } of history.murals) {
    const far = -(p.reach + 0.5) * p.bay, plain = [-2, -3, -1, 0, -4, 1, 2, 3].filter((k) => ((k + p.cross.quire * 7 + Math.floor(p.warmth * 50)) & 1) === 1).slice(0, who.length), R = p.pier.core;
    for (const [n, k] of (kind === 'piers' ? plain : [0]).entries()) {
      const g = stream(p.salt, 'mural', kind, n), { dear, ...m } = muralOf(g, kind, who[n]), foot = kind === 'piers' ? 1.0 : 1.3, c: V3 = kind === 'piers' ? [side * p.pier.x, (k + 0.5) * p.bay, foot + m.high / 2] : [side * 8.4, far, foot + m.high / 2], lean = -side * 0.35;
      // On a wall one looks west at it, so that left is south. On a pier one looks east, and a little outwards.
      const at = (s: number, z: number, d: number): { p: V3; n: V3 } => { if (kind !== 'piers') return { p: [c[0] + m.wide / 2 - s, far + d, foot + z], n: [0, 1, 0] }; const t = (s - m.wide / 2) / R + lean, q: V3 = [Math.sin(t), -Math.cos(t), 0]; return { p: [c[0] + q[0] * (R + d), c[1] + q[1] * (R + d), foot + z], n: q }; };
      const pages: number[] = []; for (let j = 0; j < m.up; j++) for (let i = 0; i < m.across; i++) { pages.push(boards.push({ kind: 'fresco', ...m, part: [i, j] }) - 1); hung.push(at(((i + 0.5) * m.wide) / m.across, ((j + 0.5) * m.high) / m.up, 0).p); }
      thing(`mural ${kind} ${n}`, c, Math.hypot(m.wide, m.high) / 2 + 0.1, undefined, (b) => { if (b !== blank) plaster(b, m, at, pages, lost, dear); });
      if (!n) spots[{ giant: 'christopher', passion: 'passion', piers: 'painted pier' }[kind]] = kind === 'piers' ? { from: [c[0] - side * 1.9, c[1] - 3.2], at: [c[0] - side * 0.3, c[1] - R, 2.7], zoom: 1.25 } : { from: [c[0] - side * 0.5, far + 6.4], at: [c[0], far, 3.75], zoom: 1.05 };
    }
  }

  // Brasses, in the floor of the nave and its aisles, wherever nothing else lies or stands. Their feet are to the east, as everybody's were.
  {
    const r = stream(p.salt, 'nave', 'brasses'), places = Array.from({ length: p.reach * 2 + 1 }, (_, i) => i - p.reach).flatMap((bay) => [r.range(-1.3, 1.3), 8.4, -8.4].map((x) => ({ bay, x, y: bayAt(p, bay) + r.range(-0.5, 0.5), busy: Math.abs(x) < 4, rank: r.next() + (Math.abs(x) < 4 ? 0 : 0.35) }))).sort((a, b) => a.rank - b.rank), lain: { x: number; y: number }[] = [];
    const clear = ({ x, y }: { x: number; y: number }) => { const a = STONE.wide / 2 + 0.25, c = STONE.high / 2 + 0.3, off = (X: number, Y: number, w: number, l: number) => Math.abs(x - X) > a + w || Math.abs(y - Y) > c + l; return solid.every((q) => off((q.lo[0] + q.hi[0]) / 2, (q.lo[1] + q.hi[1]) / 2, (q.hi[0] - q.lo[0]) / 2, (q.hi[1] - q.lo[1]) / 2)) && bays.every(({ ledger: l }) => !l || off(l.x, l.y, l.half, l.half * 2)) && lain.every((l) => off(l.x, l.y, STONE.wide / 2, STONE.high / 2)) && y - c > -(p.reach + 0.5) * p.bay + 1.2; };
    for (const [n, { who, year, stolen }] of history.brasses.entries()) {
      const i = places.findIndex(clear); if (i < 0) break; const [{ x, y, busy }] = places.splice(i, 1), g = stream(p.salt, 'brass', n), family = g.pick(families), seed = g.int(0, 1e6), wear = worn(g, busy); lain.push({ x, y });
      const at: V3 = [x, y, 0], halves = ([0, 1] as const).map((part) => { hung.push([x, y + (0.5 - part) * (STONE.high / 2), 0]); return boards.push({ kind: 'brass', who, arms: family.arms, stolen, seed, part }) - 1; });
      thing(`brass ${n}`, at, 1.35, g, (b) => { const words = stolen < 2 ? letter(brassText(p.salt, `brass ${n}`, family, who, year)) : -1; if (b !== blank) { b.wear = wear; slabOf(b, x, y, halves, words); b.wear = 0; } });
      if (!n) spots.brass = { from: [x + 0.12, y + 1.75], at: [x, y - 0.05, 0], zoom: 1.05 };
    }
  }

  // The chantry, against the east wall of a transept, with whoever paid for it in the side towards the crossing.
  const sung = history.chantry && { s: history.chantry.side, k: stream(p.salt, 'chantry', 'place').chance(0.65) ? 2 : p.cross.ends.length - 1 };
  if (sung) {
    const { s, k } = sung, x0 = s * armAt(p, k), y0 = cy + p.wall.nave - CHANTRY.deep, lot = stream(p.salt, 'chantry', 'founder'), one = lot.int(0, 3), coats = [one, (one + lot.int(1, 3)) % 4, one], put = ({ lo, hi }: Box): Box => ({ lo: [x0 + (s > 0 ? lo[0] : -hi[0]), y0 + lo[1], lo[2]], hi: [x0 + (s > 0 ? hi[0] : -lo[0]), y0 + hi[1], hi[2]] }), cell = bays[MIDDLE + s * k];
    for (const part of PARTS) thing(`chantry ${part}`, part === 'altar' ? [x0, cy + p.wall.nave - 0.4, 1.3] : [x0, y0 + CHANTRY.deep / 2, 2.2], part === 'altar' ? 2 : 3.9, undefined, (b) => { if (b === blank) return; const own = new Builder(); chantry(own, p, part, coats); b.place(own, 0, [x0, y0]); });
    for (let i = 0; i < 5; i++) thing(`chantry figure ${i}`, [x0 - (i - 2) * 0.53, cy + p.wall.nave - 0.2, 1.6], 0.66, undefined, (b) => { if (b === blank) return; const own = new Builder(); over(own, p, i); b.place(own, 0, [x0, y0]); });
    cell.boxes.push(...SHAPES.shade.map(put)); solid.push(...SHAPES.solid.map(put)); cell.candles = { at: [x0, y0 + SHAPES.flames[1], SHAPES.flames[2]], strength: 3 };
    const { from, to, in: wide, high } = CHANTRY.tomb, bed = put({ lo: [-CHANTRY.wide + 0.14, from, 0], hi: [-CHANTRY.wide + 0.14 + wide, to, high] }), stone = lot.pick([M.alabaster, M.dressed]), worn_ = lot.range(0.35, 0.8);
    thing('chantry founder', [(bed.lo[0] + bed.hi[0]) / 2, (bed.lo[1] + bed.hi[1]) / 2, high + 0.2], 1.1, lot, (b) => { if (b !== blank) lay(b, lot, 'bishop', [(bed.lo[0] + bed.hi[0]) / 2, (bed.lo[1] + bed.hi[1]) / 2, high], (to - from) / 2 - 0.04, stone, worn_, history.broken); });
    spots['chantry chapel'] = { from: [x0 - s * 3.4, cy - 2.6], at: [x0 - s * 0.1, y0 + 0.9, 2.05], zoom: 0.95 }; spots['chantry altar'] = { from: [x0 + s * 0.3, y0 - 0.1], at: [x0 + s * 0.05, y0 + CHANTRY.deep, 1.75], zoom: 0.9 };
  }
  // The transepts: made as if beside a bay of the nave, then turned into place.
  for (const [name, s] of [['north', -1], ['south', 1]] as const) for (let k = 2; k < p.cross.ends.length; k++) {
    const r = stream(p.salt, 'transept', name, k), cell = bays[MIDDLE + s * k], quarters = s > 0 ? 3 : 1, x0 = s * armAt(p, k), full = sung?.s === s && sung.k === k, lot = r.chance(0.6) ? r.pick([1, -1]) : 0, tomb = full ? 0 : lot, turn = ([x, y, z]: V3): V3 => [x0 + s * y, cy - s * x, z];
    thing(`${name} transept ${k}`, [x0, cy, 1], 6, r, (b) => { const here = b === blank ? blank : new Builder(); if (tomb) {
      const first = r.int(0, 3), it = chestTomb(here, r, [tomb * 3.1, 0, 0], [first, (first + r.int(1, 3)) % 4], r.range(0.5, 0.95)), a = turn(it.lo), z = turn(it.hi), box: Box = { lo: [Math.min(a[0], z[0]), Math.min(a[1], z[1]), 0], hi: [Math.max(a[0], z[0]), Math.max(a[1], z[1]), it.hi[2]] };
      if (b === blank) { cell.boxes.push(box); solid.push(box); }
    }
    for (const side of [1, -1] as const) if (r.chance(0.5) && !(full && side === -s)) tablet(new Wall(here, side, p.wall.nave, 0, r.range(-0.6, 0.6), r.range(1.24, 1.3)), r, (form, tall) => { const l = tabletText(p.salt, `${name} transept ${k}/${side}`, families, form, tall); return { layer: letter(l), coat: families.indexOf(l.family) }; });
    b.place(here, quarters, [x0, cy]); });
    if (r.chance(0.6) && !(s === newArm && k === p.cross.ends.length - 1)) cell.ledger = { x: x0 + r.range(-0.8, 0.8), y: cy + (full ? -1 : s * tomb * 1.0) + r.range(-0.3, 0.3), half: r.range(0.46, 0.56), layer: letter(ledgerText(p.salt, `${name} transept ${k}`, families), [x0, cy, 0]), wear: worn(r, true) };
  }

  // Heads between the arches. The view goes to one that is pulling a face, in the nave if there is one.
  const faces = headsOf(p); for (const m of faces) thing(`head ${m.name}`, m.at, 0.62, undefined, (b) => { if (b !== blank) carveHead(b, p, m); });
  { const m = ['puller', 'tongue', 'fool', 'toothache', 'wind', 'king'].map((k) => faces.find((q) => q.who === k && Math.abs(q.at[1]) < 2.2 * p.bay)).find((q) => q) ?? faces[0]; spots['carved head'] = { from: history.work.kind === 'cloths' ? [m.side * 2.3, m.at[1] - 2.5] /* past the edge of the banner that hangs there */ : [-m.side * 1.6, m.at[1] - 0.8], at: [m.at[0], m.at[1], m.at[2] - 0.06], zoom: 7 }; }
  // A ceiling of oak, and the angels under it. The view goes to the nave if it has one, or else to the quire or a transept.
  if (history.ceiling) {
    const arm = (['nave', 'quire', 'crossing'] as const).find((a) => p.arms[a].style === history.ceiling!.style)!, { vault } = p.arms[arm], angels = angelsOf(p), cross = arm === 'crossing', y = arm === 'nave' ? 0 : cy + p.cross.half + 0.5 * p.bay, mid = vault.ridge - 1.2, way = arm === 'nave' && (newBay ?? 0) > 0 ? -1 : 1; /* away from the new work, which may hang there */ for (const a of angels) thing(`angel ${a.name}`, [a.at[0], a.at[1], a.at[2] - 0.6], 1.1, undefined, (b) => { if (b !== blank) carveAngel(b, p, a); });
    spots.ceiling = cross ? { from: [1.5, cy - 0.5], at: [p.cross.gable - 3, cy + 0.3, mid], zoom: 0.95 } : { from: [0.5, y - way * 0.3 * p.bay], at: [0, y + way * 2.5 * p.bay, mid], zoom: 0.8 };
    const near = angels.filter((a) => a.holds !== 'shield' && (cross ? a.name.startsWith('south') : Math.abs(a.at[1] - y - p.bay) < 1.4 * p.bay && Math.abs(a.at[0]) < 5)), a = near.find((a) => a.holds !== 'trumpet') ?? near[0] ?? angels[0]; if (a) { const s = a.quarters % 2 ? 0 : a.at[0] > 0 ? 1 : -1, t = a.at[1] > cy ? 1 : -1; spots.angels = { from: s ? [-s * (arm === 'quire' ? 0.8 /* between the stalls */ : 2.6), a.at[1] - 1.6] : [a.at[0] - 1.6, cy - t * 2.6], at: [a.at[0], a.at[1], a.at[2] - 0.55], zoom: 7 }; }
  }
  // The clock, under the windows at the north end.
  const clock = clockOf(p); if (clock) {
    const [x, y, z] = clock.at, { half, deep, foot, top, kind } = clock, r = stream(p.salt, 'clock', 'motto'), cell = bays[cellOf(p, x + 0.5, y)]; thing('clock', [x, y, z + (foot + top) / 2], Math.hypot(half, (top - foot) / 2) + 0.2, r, (b) => { const sheet = letter(mottoOf(r, families[0], kind !== 'gothic')); if (b !== blank) buildClock(b, p, sheet); });
    if (cell.boxes.length < 2) cell.boxes.push({ lo: [x, y - half * 0.92, z + foot * 0.66], hi: [x + deep * 0.7, y + half * 0.92, z + clock.r] });
    const far = Math.min(4.4, (top - foot) * 1.25 + 0.6); spots.clock = { from: [x + far, y - 0.5], at: [x, y, z + (foot + top) * 0.5], zoom: 1 };
  }
  // Candles by two of the tombs, or by a pier if tombs are scarce.
  const grandest = (q: Box) => q.hi[2] === 4, places = solid.filter((q) => (q.hi[0] - q.lo[0] < 1.2 || grandest(q)) && Math.abs(q.lo[0] + q.hi[0]) > 4 && Math.abs(q.lo[0] + q.hi[0]) < 19 /* not a monument on the wall */ && Math.abs((q.lo[1] + q.hi[1]) / 2 - cy) > p.cross.half).map((q): V3 => { const side = Math.sign(q.lo[0]); return [side * (p.pier.x - (grandest(q) ? SIZE.wide + 0.3 : 1.05)), q.hi[1] + (grandest(q) ? 0 : 0.12), 0]; });
  for (const c of [places.find((q) => Math.abs(q[1]) < 2), places.find((q) => q[1] > 4 && q[1] < cy), places.find((q) => q[1] < -4)]) {
    if (!c) continue;
    const bay = Math.round(c[1] / p.bay), r = stream(p.salt, 'nave', `bay ${bay}`, 'candles');
    const flames = thing(`candles ${bay}`, [c[0], c[1], 0.7], 1, r, (b) => candleStand(b, r, c));
    at(bay).candles = { at: [c[0], c[1], flames.high], strength: flames.count };
    solid.push({ lo: [c[0] - 0.24, c[1] - 0.24, 0], hi: [c[0] + 0.24, c[1] + 0.24, 1.3] });
    spots.candles ??= { from: [c[0] - Math.sign(c[0]) * 2.4, c[1] - 1.5], at: [c[0], c[1], 1.1], zoom: 1.5 };
  }
  // And one under the tower.
  const c0: V3 = [r0(p) * -1, cy - r0(p), 0], flames = thing('candles in the crossing', [c0[0], c0[1], 0.7], 1, undefined, (b) => candleStand(b, stream(p.salt, 'crossing', 'candles'), c0));
  bays[cellOf(p, c0[0], c0[1])].candles = { at: [c0[0], c0[1], flames.high], strength: flames.count };
  solid.push({ lo: [c0[0] - 0.24, c0[1] - 0.24, 0], hi: [c0[0] + 0.24, c0[1] + 0.24, 1.3] });
  // The screen, with its passage left free.
  for (const s of [-1, 1]) solid.push({ lo: [s > 0 ? SCREEN.way : -SCREEN.half, cy + SCREEN.front - 0.2, 0], hi: [s > 0 ? SCREEN.half : -SCREEN.way, cy + SCREEN.back + 0.2, SCREEN.top] });
  if (history.scissors) { const { a, wide, deep } = SCISSORS, x = p.pier.x; for (const s of [-1, 1]) { for (const t of [-1, 1]) solid.push({ lo: [s * x - deep, cy + t * a - wide, 0], hi: [s * x + deep, cy + t * a + wide, 4] }); solid.push({ lo: [s * a - wide, cy - x - deep, 0], hi: [s * a + wide, cy - x + deep, 4] }); } spots['scissor arches'] = { from: [-1.6, cy - x - 11.5], at: [0, cy - x, 6.9], zoom: 1 }; }
  spots.screen = { from: [-0.9, cy - 2.6], at: [0, cy + SCREEN.front, 2.95], zoom: 1 };
  // The round windows, from across the crossing.
  for (const [name, s] of [['north', -1], ['south', 1]] as const) if (p.history.roses[name]) spots[`${name} rose`] = { from: [-s * 3.2, cy - 0.9], at: [s * p.cross.gable, cy, 11.2], zoom: 1.5 };
  // The Lady chapel: the altar in the way, two candles on it, what is left of the figures round the walls, and what stands over the altar.
  {
    const l = p.lady, last = l.y + l.long, { broken } = history, foot = NICHE.foot + 0.02, middle: V3 = [l.x, last, foot + 0.9];
    solid.push({ lo: [l.x - TABLE.wide, last - TABLE.reach, 0], hi: [l.x + TABLE.wide, last, 4] });
    bays[LADY].candles = { at: [l.x, last - TABLE.near - 0.2, 1.95], strength: 3 };
    for (const { name, at, quarters, high, room, reachable } of standsOf(l)) {
      thing(`lady chapel ${name}`, [at[0], at[1], at[2] + high / 2], high * 0.72, undefined, (b) => { if (b === blank) return; const r = stream(p.salt, 'lady', name), left = leftOf(r, reachable ? 0.3 + 0.7 * broken : 0.6 * broken), own = new Builder(); own.wear = lerp(0.35, 0.75, broken); saint(own, r, [0, 0, 0], high, room, left, high < 0.6 ? 0.6 : 1); b.place(own, quarters, at); });
    }
    thing('mother and child', middle, 1.45, undefined, (b) => {
      if (b === blank) return; const r = stream(p.salt, 'lady', 'figure'), own = new Builder(), { kind, found } = history.lady.figure;
      if (kind === 'new') mother(own, r, [0.1, 0, 0], 1.72, NICHE.a - 0.1); else if (kind !== 'broken') {
        // Old ones are of stone or oak, and the Victorians' of whatever could be paid for.
        const m = found ? r.pick(kind === 'throne' ? [M.oak, M.oak, M.dressed] : [M.dressed, M.alabaster, M.oak]) : r.pick([M.alabaster, M.white, M.oak]), wear = found ? 0.55 : 0.12; if (kind === 'queen') stand(own, r, 'Virgin', [0.06, 0, 0], 1.68, NICHE.a - 0.1, m, wear); else seatMary(own, r, kind, [0, 0, 0], kind === 'pity' ? 1.4 : 1.44, NICHE.a - 0.06, m, wear);
        for (const v of own.verts) v.layer = m === M.oak ? (found ? 0 : 4) : undefined;
        if (kind !== 'queen') { const low = new Builder(); bracket(low, NICHE.a - 0.07, kind === 'pity' ? 0.47 : 0.5); low.wear = wear; b.place(low, 1, [l.x, last, foot]); }
      } else { own.wear = 0.6; saint(own, r, [0.1, 0, 0], 1.75, 0.42, 'headless'); } b.place(own, 1, [l.x, last, foot]);
    });
    if (history.lady.figure.kind !== 'broken') spots['mother and child'] = { from: [l.x - 0.9, last - 3.6], at: [l.x, last, foot + (['throne', 'pity'].includes(history.lady.figure.kind) ? 0.62 : 0.85)], zoom: 2.6 };
    if (history.jesse?.where === 'lady') spots['tree of Jesse'] = { from: [l.x + 0.5, last - 6.6], at: [l.x, last + 0.3, 6.5], zoom: 1.1 };
    spots['lady chapel'] = { from: [l.x - 1.1, l.y + 1.3], at: [l.x + 0.25, last, 4.1], zoom: 1 };
  }
  { const h = p.chapter; spots['chapter house'] = h.hall ? { from: [h.x - h.wall + 1.5, h.y - h.hall.half * 0.28], at: [h.x + h.wall, h.y + h.hall.half * 0.1, 5.2], zoom: 1 } : { from: [h.x - h.wall + 1.75, h.y - 3.5], at: [h.x + 3.6, h.y - 1.0, 4.7], zoom: 1 }; }
  { const k = p.cloister, m = k.half + k.wide * 0.42; spots.cloister = { from: [k.x - m, k.y + k.half - 0.6], at: [k.x - m + 0.75, k.y, 1.95], zoom: 1 }; spots.garden = { from: [k.x + k.half * 0.62, k.y - k.half * 0.74], at: [k.x - k.half * 0.55, k.y + k.half * 0.62, 8.6], zoom: 0.9 }; }
  for (let i = 0; i < crowd; i++) {
    const r = stream(p.salt, 'crowd', i), bay = r.int(-p.reach, last), side = r.chance(0.5) ? 1 : -1, y = bayAt(p, bay) + r.range(-0.5, 0.5) * p.bay, x = side * (r.chance(0.4) ? r.range(1.4, 4.6) : r.range(7.8, 9.6)), name = `one of the crowd ${i}`, first = r.int(0, 3);
    [() => thing(name, [x, y, 0.5], 1.6, r, (b) => chestTomb(b, r, [x, y, 0], [first, (first + 1) % 4], r.next())), () => thing(name, [x, y, 0.5], 1.6, r, (b) => copedStone(b, r, [x, y, 0], r.next())), () => thing(name, [x, y, 0.7], 1, r, (b) => candleStand(b, r, [x, y, 0])),
      () => { const z = r.range(1.2, 3), at: V3 = [side * p.aisle.outer, y, z]; thing(name, at, 1.1, r, (b) => tablet(new Wall(b, side, p.aisle.outer, y, 0, z), r, (form, tall) => { const l = tabletText(p.salt, name, families, form, tall); return { layer: letter(l), coat: families.indexOf(l.family) }; })); },
      () => { const at: V3 = [side * p.wall.nave, y, r.range(5.5, 9)], layer = boards.push({ kind: 'hatchment', man: families[first], wife: families[(first + 1) % 4], died: r.chance(0.6) ? 'husband' : 'wife', seed: r.int(0, 1e6) }) - 1; hung.push(at); thing(name, at, 1.1, undefined, (b) => hatchment(new Wall(b, side, p.wall.nave, y, 0, at[2]), 0.66, layer)); }][i % 5]();
  }
  return { things, written, hung, bays, letterings, boards, families, pictures, pool, solid, spots };
}

/** The same with everything carved, or `only` what is asked for, which is far quicker: the things with stations' pictures in one mesh, and the rest in another. */
export function furnished(p: Plan, only: (t: Thing) => boolean = () => true): Furniture & { mesh: Builder; stations: Builder; /** Whoever lies on the tombs. */ figures: Builder } { const mesh = new Builder(), stations = new Builder(), figures = new Builder(), f = furnish(p); for (const t of f.things) if (only(t)) t.carve(t.pictured ? stations : t.name.startsWith('effigy') ? figures : mesh); return { ...f, mesh, stations, figures }; }

/** Which of the tombs stand under canopies: in the nave, between piers, clear of the new work and the font, and not in the middle bay, where one can walk round a plain one. */
function shelter(p: Plan, newBay: number | undefined, not: number[]) {
  const g = stream(p.salt, 'nave', 'canopies'), free = Array.from({ length: 2 * p.reach - 2 }, (_, i) => i - p.reach + 1).filter((bay) => bay && bay !== newBay && !not.includes(bay)).flatMap((bay) => [1, -1].map((side) => ({ bay, side, rank: g.next() + Math.abs(bay - 1) * 0.12 }))).sort((a, b) => a.rank - b.rank), got: { bay: number; side: number; kind: Canopied }[] = [];
  for (const { kind } of p.history.grand) { const it = free.find((q) => got.every((o) => o.bay !== q.bay)); if (it) got.push({ bay: it.bay, side: it.side, kind }); } return got;
}

const r0 = (p: Plan) => p.pier.x - p.cross.rim - 0.75;

// ---- things on walls

const PICTURE = trace(join(box(-0.02, -1, 0.045, 0.02), circle(0.022, 0.022, 0.017), cut(box(0.0, -1, 0.045, 0.034), circle(0.012, 0.036, 0.013))), -0.012, 0, 0.09, 0.07, 0.002, 0.0002);
const CORNICE = trace(join(box(-1, 0, 0.012, 0.075), cut(box(-1, 0.02, 0.05, 0.05), circle(0.05, 0.018, 0.022)), box(-1, 0.05, 0.062, 0.066), circle(0.05, 0.058, 0.012)), -0.03, -0.01, 0.09, 0.09, 0.002, 0.0002);
const URN = trace(join(box(-1, 0, 0.055, 0.018), circle(0.02, 0.045, 0.014), (x, y) => (Math.hypot(x / 0.075, (y - 0.135) / 0.075) - 1) * 0.07, box(-1, 0.185, 0.06, 0.197), circle(0.056, 0.191, 0.008), (x, y) => (Math.hypot(x / 0.045, (y - 0.197) / 0.04) - 1) * 0.036, circle(0, 0.245, 0.013)), 0.0005, -0.005, 0.12, 0.28, 0.002, 0.0002);
const OVAL = once(() => trace(join(box(-1, -1, 0.0, 0.03), circle(-0.012, 0.022, 0.012)), -0.09, 0, 0.03, 0.05, 0.002, 0.0002)), KNOP = once(() => trace(circle(0.012, 0, 0.02), 0.001, -0.03, 0.05, 0.03, 0.002, 0.0002)), DISH = once(() => trace(join(box(-1, 0, 0.21, 0.006), box(0.21 - 0.006, 0, 0.21, 0.028), circle(0.21 - 0.003, 0.028, 0.006)), 0.001, -0.004, 0.21 + 0.02, 0.04, 0.0015, 0.0002));

function tablet(w: Wall, g: Rng, write: Write) { w.b.wear = g.range(0.4, 0.9); tabletOn(w, g, write); w.b.wear = 0; }
type Write = (form: 'tablet' | 'oval', tall: number) => { layer: number; coat: number };
function tabletOn(w: Wall, g: Rng, write: Write) {
  const kind = g.pick(['temple', 'temple', 'oval', 'plain', 'dark'] as const), hs = g.range(0.33, 0.4), pale = g.chance(0.75) ? M.white : M.alabaster;
  if (kind === 'oval') {
    const rs = hs * 0.92, rz = rs * 1.22, { layer, coat } = write('oval', rz / rs);
    // A dark oval stone, a pale moulding, and the inscription a little proud of both.
    w.b.sweep(OVAL(), 72, M.marble, (i, q) => { const a = (i / 72) * 2 * Math.PI, R = 0.11; return { p: w.p(q.p[1], (rs + R + q.p[0]) * Math.cos(a), (rz + R + q.p[0]) * Math.sin(a)), n: w.n(q.n[1], q.n[0] * Math.cos(a), q.n[0] * Math.sin(a)), u: 0 }; });
    w.ring(PICTURE.map((run) => run.map((q) => ({ ...q, p: [q.p[0], q.p[1] + 0.018] as [number, number] }))), rs, rz, 0, pale);
    w.page(rs, rz, 0, 0.034, M.lettered, layer, true);
    w.shield(0.075, -rz - 0.12, 0.03, coat);
    return;
  }
  const tall = kind === 'plain' ? g.range(0.95, 1.15) : g.range(0.88, 1.05), hz = hs * tall, { layer, coat } = write('tablet', tall), dark = kind === 'dark', stone = dark ? pale : M.marble;
  w.block(-hs - 0.1, hs + 0.1, -hz - 0.1, hz + 0.07, 0, 0.022, stone);
  w.page(hs, hz, 0, 0.03, dark ? M.gilded : M.lettered, layer);
  const top = hz + 0.05;
  if (kind === 'temple') {
    for (const e of [-1, 1]) { // flat columns
      w.block(e * (hs + 0.045) - 0.036, e * (hs + 0.045) + 0.036, -hz - 0.01, hz, 0, 0.05, pale); w.block(e * (hs + 0.045) - 0.046, e * (hs + 0.045) + 0.046, hz - 0.035, hz + 0.052, 0, 0.062, pale); w.block(e * (hs + 0.045) - 0.046, e * (hs + 0.045) + 0.046, -hz - 0.05, -hz - 0.005, 0, 0.062, pale);
    }
    w.shelf(CORNICE, hs + 0.09, top, 0.06, pale);
    const W = hs + 0.15, H = W * 0.36, t = 0.04, z = top + 0.064; // gable
    w.prism([[-W + 0.03, z], [W - 0.03, z], [0, z + H]], 0, 0.045, M.marble);
    for (const e of [-1, 1]) w.prism([[e * W, z], [0, z + H], [0, z + H + t], [e * (W + 0.02), z + t * 0.75]], 0, 0.115, pale);
    w.shield(0.062, z + H * 0.42, 0.045, coat);
  } else {
    w.frame(PICTURE, hs, hz, 0, pale);
    w.shelf(CORNICE, hs + 0.06, top + 0.01, 0.045, pale);
    if (g.chance(0.6)) w.turned(URN, 0, top + 0.085, 0.09, dark ? M.brass : pale); else w.shield(0.085, top + 0.21, 0.004, coat);
  }
  // Shelf and brackets below.
  w.shelf(CORNICE, hs + 0.075, -hz - 0.115, 0.05, pale);
  for (const e of [-1, 1]) w.prism([[e * hs - 0.03, -hz - 0.115], [e * hs + 0.03, -hz - 0.115], [e * hs + 0.02, -hz - 0.21], [e * hs - 0.02, -hz - 0.21]], 0, 0.05, pale);
}
function hatchment(w: Wall, r: number, layer: number) {
  const n = w.n(1, 0, 0), R = r + 0.085;
  w.b.grid(2, 2, M.painted, (i, j) => { const s = i + j - 1, t = i - j; return { p: w.p(0.045, s * r, t * r), n, u: 0.5 + s / 2, v: 0.5 - t / 2, open: 0.95, layer }; });
  const corners: [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  corners.forEach((a, i) => { const c = corners[(i + 1) % 4]; w.prism([[a[0] * (r - 0.012), a[1] * (r - 0.012)], [c[0] * (r - 0.012), c[1] * (r - 0.012)], [c[0] * R, c[1] * R], [a[0] * R, a[1] * R]], 0, 0.075, M.iron); });
}

// ---- things on the floor

/** A slab with a brass in it, a few millimetres proud of the floor. Whoever reads it stands at its foot, looking west, so what is on their left is to the south. */
function slabOf(b: Builder, x: number, y: number, [low, high]: number[], words: number) {
  const { wide: w, high: h } = STONE, half = h / 2, top = 0.005, put = (s: number, z: number): V3 => [x + w / 2 - s, y + half - z, top], n: V3 = [0, 0, 1];
  const part = (s0: number, s1: number, z0: number, z1: number) => { const k = z0 >= half ? 1 : 0; b.grid(2, 2, M.brassed, (i, j) => { const s = j ? s1 : s0, z = i ? z1 : z0; return { p: put(s, z), n, u: s / w, v: k + 1 - z / half, open: 1, layer: k ? high : low }; }); };
  if (words < 0) part(0, w, 0, half); else {
    const { x: a, z: c, wide, high: tall } = PLATE; part(0, w, 0, c); part(0, a, c, c + tall); part(a + wide, w, c, c + tall); part(0, w, c + tall, half);
    b.grid(2, 2, M.inscribed, (i, j) => ({ p: put(a + j * wide, c + i * tall), n, u: j, v: ((1 - i) * tall) / wide / 2, open: 1, layer: words }));
  }
  part(0, w, half, h);
  for (const e of [-1, 1]) { b.grid(2, 2, M.marble, (i, j) => ({ p: [x + e * (w / 2), y + (i * 2 - 1) * half, j ? top : -0.01], n: [e, 0, 0], u: 0, v: 0, open: 0.6 })); b.grid(2, 2, M.marble, (i, j) => ({ p: [x + (i * 2 - 1) * (w / 2), y + e * half, j ? top : -0.01], n: [0, e, 0], u: 0, v: 0, open: 0.6 })); }
}

function candleStand(b: Builder, g: Rng, at: V3): { high: number; count: number } {
  const high = g.range(1.0, 1.12);
  for (let i = 0; i < 3; i++) { // three feet, curling
    const a = (i / 3) * 2 * Math.PI + 0.4, pts = Array.from({ length: 13 }, (_, k): V3 => { const t = k / 12, r = 0.25 * (1 - t) ** 1.6 + 0.012, z = 0.012 + 0.3 * t ** 1.7 + 0.05 * Math.sin(t * Math.PI); return [at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r, z]; });
    tube(b, pts, (t) => lerp(0.013, 0.01, t), M.iron, 10);
  }
  b.shaft([at[0], at[1], 0.26], 0.014, high, M.iron, 12);
  for (const z of [0.34, 0.68, high - 0.07]) b.turn(KNOP(), [at[0], at[1], z], M.iron, 16);
  b.turn(DISH(), [at[0], at[1], high], M.iron, 40);
  let count = 0;
  const candle = (x: number, y: number, tall: number) => {
    const r = 0.0105, z = high + 0.006, line = (pts: [number, number, number, number][], v = 0): ProfilePoint[] => pts.map(([a, c, nx, ny]) => ({ p: [a, c], n: [nx, ny], open: 1, along: v + tall - c }));
    b.turn([line([[r, 0, 1, 0], [r, tall * 0.5, 1, 0], [r, tall - 0.002, 1, 0]]), line([[r, tall - 0.002, 0.2, 1], [0.0005, tall - 0.004, 0, 1]])], [x, y, z], M.wax, 14);
    // A flame is a drop: narrow at the wick, widest a third of the way up.
    const F = 9, H = g.range(0.026, 0.036); b.turn([Array.from({ length: F + 1 }, (_, i): ProfilePoint => { const t = i / F; return { p: [0.0052 * Math.sin(Math.PI * t ** 0.62) ** 0.9 + 0.0002, t * H], n: [1, 0], open: 1, along: t }; })], [x, y, z + tall + 0.004], M.flame, 10);
    count++;
  };
  candle(at[0], at[1], 0.2);
  for (const [r, n] of [[0.09, 5], [0.17, 10]] as const) for (let i = 0; i < n; i++) if (g.chance(0.82)) { const a = ((i + 0.3 * r) / n) * 2 * Math.PI; candle(at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r, g.range(0.05, 0.17)); }
  return { high: high + 0.16, count };
}
