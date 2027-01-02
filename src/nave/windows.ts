/** Which pictures the windows hold, and the panes that show them. Each arm needs its own, because the shape of its windows goes with its style. */
import { type Arch, Builder, crownOf, M } from '../geometry/mesh';
import { stream, type Rng } from '../rng';
import { END_DEPTH, endOf, eyeOf, gableOf, panesOf, type End } from './build';
import { ARMS, type Arm, type NewGlass } from './history';
import { altarAt } from './choir';
import { armsInGlass, familiesOf } from './families';
import type { Part } from './layout';
import { headMap, headOf } from './openings';
import type { Bars, Hall, Plan } from './plan';
import { cellsOf, MAP } from './rose';
import { localSaint, SAINTS, type Saint } from './saintly';

/** Half-width, bottom and top of the glass in each side of the chapter house. */
export const chapterPane = ({ window: w, sill }: Plan['chapter']): [number, number, number] => [w.a, sill + 0.1, crownOf(w)];
/** The same in the side windows of the Lady chapel, or of a chapter house that is a hall, and in the one at its end. */
export const ladyPanes = (l: Hall): Record<'side' | 'east', [number, number, number]> => ({ side: [l.window.a, l.sill + 0.1, crownOf(l.window)], east: [l.east.a, l.low + 0.1, crownOf(l.east)] });
/** What glass.wgsl can draw. The first six know the lancets and paired lights of the 13th century, and paint their stonework black; the rest leave that to the stone in front. */
export const DRAW = { mosaic: 0, lancets: 1, lights: 2, weather: 3, medallions: 4, grisaille: 5, bands: 6, canopies: 7, mosaicAll: 8, weatherAll: 9, roundels: 10, quarries: 11, rose: 12, star: 13, tree: 14 } as const;
/** Those with stories in them, in order from the bottom to the top. */
const TELLS: number[] = [DRAW.mosaic, DRAW.medallions, DRAW.mosaicAll, DRAW.roundels];
/** The first of the twelve stories about the saint of the place (`glass/miracles.ts`). A window that begins there tells no others: see `scene` in glass.wgsl. */
const LEGEND = 28;
/** Layers of the glass texture. */
export interface Pictures {
  /** The first eighteen numbers of `Design` in glass.wgsl, by layer. */ designs: number[][]; /** Maps of the openings in the stonework: of a round window (`cellsOf`), or of the head of one with several lights (`headMap`). They take a while, so a worker makes them. */ maps: OpeningMap[]; /** Which of them each layer needs, if any. */ mapOf: Record<number, number>;
  /** Where the map of a head lies, by layer: how high it begins, how wide and high it is, and the top of the lights. */ heads: Record<number, [number, number, number]>; /** The arms of the four families, as the shader reads them. */ arms: number[];
  /** For the lower windows of an arm: two kinds of old glass, the commonest first, and one of broken pieces. */ lower: Record<Arm, { whole: [number, number]; broken: number; /** If the Victorians filled some of them. */ victorian?: number }>;
  /** Whose cartoons the glaziers have: see `glass/cartoon.ts`. */ saints: Saint[];
  /** One window about the saint of the place, in the quire. */ legend: number; /** The window with the tree of Jesse, if there is one: the great one in the east, or the one in the Lady chapel. */ tree?: number;
  upper: Record<Arm, number>; west: number; east: number; gable: number; sisters: number; chapter: number; /** If that is a hall, in every second of its side windows, and in the one at its end. */ beside: number; head: number; /** In the side windows of the Lady chapel, by turns, and over its altar. */ lady: { sides: [number, number]; east: number }; /** Only if the building has a new window. */ weather?: number; /** The arm it is in. */ newIn: Arm;
}
/** How many points it has each way, and how many rows it has in all. */
export interface OpeningMap { round: boolean; size: (lean: boolean) => [number, number]; make: (lean: boolean) => Float32Array<ArrayBuffer> }
export function picturesOf(p: Plan): Pictures {
  const g = stream(p.salt, 'nave', 'glass'), rich = g.range(0.3, 1), WHEN = { norman: 0, early: 0, decorated: 1, perp: 2 } as const, VICTORIAN = 3, designs: number[][] = [], order = stream(p.salt, 'nave', 'cartoons'), /** `when` is how the glass was painted (`more` in `Design`). */ add = (d: number[], when: number) => designs.push([...d, when, first(d[3], order.int(0, 27))]) - 1, seed = () => g.range(1, 40), maps: OpeningMap[] = [], mapOf: Pictures['mapOf'] = {}, heads: Pictures['heads'] = {}, shared = new Map<string, number>(), /** Where a window full of stories begins: with Adam, the Annunciation or the Passion, so that it tells one. Saints begin with any of them. */ first = (kind: number, n: number) => (TELLS.includes(kind) ? [14, 21, 21, 0][n >> 3] : n), made = new Map<Plan, { lower: Pictures['lower'][Arm]; upper: number }>();
  /** Has the glass in the head of a window cut to fit its stonework. Windows alike share a map. */
  const headed = (layer: number, arch: Arch, bars: Bars) => {
    const h = headOf(arch, bars); if (!h) return layer; const key = JSON.stringify([arch, bars]), size = (lean: boolean): [number, number] => (lean ? [256, 257] : [384, 385]);
    if (!shared.has(key)) shared.set(key, maps.push({ round: false, size, make: (lean) => headMap(arch, bars, size(lean)[0]).map }) - 1); mapOf[layer] = shared.get(key)!; heads[layer] = [h.from, h.side, h.apex]; return layer;
  };
  const lower = (q: Plan, kind: 'mosaic' | 'first' | 'second' | 'weather', made?: NewGlass, when: number = made ? VICTORIAN : WHEN[q.style]) => {
    const r = panesOf(q).aisle, { window: w, bars, sill } = q.aisle, pitch = (2 * w.a) / bars.lights, D = DRAW;
    if (bars.kind === 'plate') { const eye = eyeOf(q); return add([r.a, r.z0, r.z1, { mosaic: D.mosaic, first: D.medallions, second: D.grisaille, weather: D.weather }[kind], w.a, w.r, w.spring, sill + 0.3, w.a / 2 - 0.02, (w.a / 2) * (w.r / w.a), w.spring - 0.12, p.ruby ? 0 : 1, eye.z, eye.r, seed(), rich], when); }
    const old = { norman: [D.roundels, D.quarries], decorated: [D.bands, D.quarries], perp: [D.canopies, D.canopies], early: [D.roundels, D.quarries] }[q.style];
    return headed(add([r.a, r.z0, r.z1, made ? (made.kind === 'saints' ? D.canopies : D.roundels) : { mosaic: D.mosaicAll, first: old[0], second: old[1], weather: D.weatherAll }[kind], w.a, pitch / 2, w.spring, sill + 0.3, bars.lights, pitch, bars.transoms?.[0] ?? 0, p.ruby ? 1 : 0, bars.transoms?.[1] ?? 0, 0, made ? order.range(1, 40) : seed(), rich], when), w, bars);
  };
  const upper = (q: Plan) => {
    const r = panesOf(q).clerestory, c = q.clerestory;
    if (c.bars.kind === 'none') return add([r.a, r.z0, r.z1, DRAW.lancets, c.arch.a, c.arch.r, c.arch.spring, c.sill + 0.09, c.lights, c.gap, c.taller, 0, 0, 0, seed(), 0], WHEN[q.style]);
    const pitch = (2 * c.arch.a) / c.bars.lights; return headed(add([r.a, r.z0, r.z1, q.style === 'perp' ? DRAW.canopies : DRAW.quarries, c.arch.a, pitch / 2, c.arch.spring, c.sill + 0.09, c.bars.lights, pitch, 0, 0, 0, 0, seed(), 0.2], WHEN[q.style]), c.arch, c.bars);
  };
  const end = (q: Plan, e: End, ruby: boolean, blank = false, made?: NewGlass, tree = false) => {
    const when = made ? VICTORIAN : WHEN[q.style], { spring } = e.rows[0].holes[0].arch, { sill } = e.rows[0].holes[0];
    if (e.rose) {
      // What the lights below hold: scenes, pale glass, or pieces.
      const { glass } = e.rose.made, layer = add([...e.picture, DRAW.rose, e.half, e.rows[0].holes[0].arch.r, spring, sill + 0.12, e.lights, e.pitch, (glass === 'broken' ? 4 : 0) + (blank ? 1 : 0), ruby ? 1 : 0, e.rose.z, e.rose.lines.r, seed(), 1], glass === 'new' ? VICTORIAN : when); const { lines } = e.rose; mapOf[layer] = maps.push({ round: true, size: () => [MAP, MAP], make: () => cellsOf(lines).map }) - 1; return layer;
    }
    if (tree && (q.style === 'early' || q.style === 'norman')) { // its loops have to fit windows that stand apart, in one row or two: the shader is told where they end
      const [low, high] = e.rows, last = (high ?? low).holes; return add([...e.picture, DRAW.tree, e.half * (2 * e.lights), e.half, crownOf(last[0].arch), sill + 0.05, e.lights, e.pitch, high ? high.holes[0].sill : 0, ruby ? 1 : 0, high ? crownOf(low.holes[0].arch) : 0, foot(sill), seed(), crownOf(last[(last.length - 1) / 2].arch)], when);
    }
    if (q.style === 'early') return add([...e.picture, blank ? DRAW.lancets : DRAW.lights, e.half, e.rows[0].holes[0].arch.r, spring, sill + 0.15, e.lights, e.pitch, e.middle, ruby ? 1 : 0, 0, 0, seed(), 1], when);
    return headed(add([...e.picture, tree ? DRAW.tree : made?.kind === 'saints' ? DRAW.canopies : made || q.style === 'norman' ? DRAW.roundels : q.style === 'perp' ? DRAW.canopies : DRAW.bands, e.picture[0], e.half, q.style === 'norman' ? 99 : spring, sill + 0.15, e.lights, e.pitch, e.bars.transoms?.[0] ?? 0, ruby ? 1 : 0, e.bars.transoms?.[1] ?? 0, tree ? foot(e.picture[1]) : 0, seed(), 1], when), e.rows[0].holes[0].arch, e.bars);
  };
  /** How much of the great east window the high altar hides from the choir, 17 m away. Jesse lies above that. */
  const foot = (sill: number) => { const top = { niches: 6.5, riddels: 4.3, ciborium: 10.6, classical: 7.6, winged: 4.6, mosaic: 5.0 }[p.history.altar.kind] + 0.15, gap = p.cross.y + p.cross.half + p.cross.quire * p.bay - altarAt(p); return Math.max(0, 1.6 + ((top - 1.6) * 17) / (17 - gap) - sill); };
  /** A window of several lights, up to its own stonework. */
  const lit = ([a, z0, z1]: [number, number, number], kind: number, w: Arch, sill: number, bars: Bars, red: boolean, h: Rng, rich: number | [number, number], when: number) => { const { lights, transoms = [] } = bars, pitch = (2 * w.a) / lights; return headed(add([a, z0, z1, kind, w.a, pitch / 2, w.spring, sill + 0.1, lights, pitch, transoms[0] ?? 0, red ? 1 : 0, transoms[1] ?? 0, 0, h.range(1, 40), typeof rich === 'number' ? rich : h.range(...rich)], when), w, bars); };
  // Pale glass for a room where people had to read, or stories in bands.
  const meeting = (): Pick<Pictures, 'chapter' | 'beside' | 'head'> => {
    const c = p.chapter, l = c.hall, h = stream(p.salt, 'chapter', 'glass'), pale = [DRAW.quarries, DRAW.roundels], kind = c.style === 'perp' ? DRAW.canopies : c.style === 'early' || c.style === 'norman' ? h.pick(pale) : h.pick([DRAW.quarries, DRAW.bands, DRAW.bands]), red = h.chance(0.4);
    if (!l) { const chapter = lit(chapterPane(c), kind, c.window, c.sill, c.bars, red, h, [0.3, 0.9], WHEN[c.style]); return { chapter, beside: chapter, head: chapter }; }
    const side = (red: boolean) => lit(ladyPanes(l).side, h.aside((r) => r.chance(0.5)) ? DRAW.quarries : kind, l.window, l.sill, l.bars, red, h, [0.2, 0.6], WHEN[c.style]);
    return { chapter: side(red), beside: side(!red), head: lit(ladyPanes(l).east, c.style === 'perp' ? DRAW.canopies : c.style === 'early' || c.style === 'norman' ? DRAW.roundels : DRAW.bands, l.east, l.low, l.eastBars, !red, h, 0.9, WHEN[c.style]) };
  };
  const hers = (): Pictures['lady'] => {
    const l = p.lady, h = stream(p.salt, 'lady', 'glass'), { glass, east } = p.history.lady, tree = p.history.jesse?.where === 'lady', D = DRAW, old = l.style === 'perp' ? D.canopies : l.style === 'early' ? D.roundels : D.bands, ruby = h.chance(0.5);
    const of = (z: [number, number, number], kind: number, w: Arch, sill: number, bars: Bars, red: boolean, rich: number, when: number = WHEN[l.style]) => lit(z, kind, w, sill, bars, red, h, rich, when);
    // In a window of clear glass there is still a little painting. Stories run on from one window to the next, so that no two neighbours are alike.
    const [first, second] = glass === 'clear' ? [D.quarries, D.quarries] : glass === 'broken' ? [D.mosaicAll, D.quarries] : [old, old], side = (kind: number, red: boolean) => of(ladyPanes(l).side, kind, l.window, l.sill, l.bars, red, glass === 'clear' ? 0.15 : h.range(0.4, 0.9));
    return { sides: [side(first, ruby), side(second, !ruby)], east: of(ladyPanes(l).east, tree ? D.tree : east === 'star' ? D.star : east === 'broken' ? D.mosaicAll : old, l.east, l.low, l.eastBars, false, 1, tree && p.history.jesse!.fresh ? VICTORIAN : WHEN[l.style]) };
  };
  const about = () => { const { fresh, year } = p.history.legend, layer = lower(p.arms.quire, 'first', { kind: 'stories', year }, fresh ? VICTORIAN : WHEN[p.arms.quire.style]); designs[layer][designs[layer].length - 1] = LEGEND; return layer; };
  for (const a of ARMS) { const q = p.arms[a]; if (!made.has(q)) made.set(q, { lower: { whole: [lower(q, 'first'), lower(q, 'second')], broken: lower(q, 'mosaic') }, upper: upper(q) }); }
  const by = <T>(f: (a: Arm) => T) => Object.fromEntries(ARMS.map((a) => [a, f(a)])) as Record<Arm, T>, { nave, quire, crossing } = p.arms, newIn: Arm = nave.style === 'norman' && quire.style !== 'norman' ? 'quire' : 'nave';
  const { glass, saint } = p.history, local = localSaint(saint), rest = (Object.keys(SAINTS) as Saint[]).filter((s) => !['Peter', 'Paul', 'Virgin', local].includes(s)).map((s) => [order.next(), s] as const).sort((a, b) => a[0] - b[0]).map(([, s]) => s);
  const { jesse } = p.history, all: Pictures = {
    designs, maps, mapOf, heads, arms: familiesOf(p.salt).map((f) => armsInGlass(f.arms)), newIn, /* Mary is always the third: glass.wgsl gives her a blue mantle. */ saints: ['Peter', local, 'Virgin', 'Paul', ...rest.slice(0, 6)], lower: by((a) => { const fresh = glass.lower[a]; return { ...made.get(p.arms[a])!.lower, ...(fresh && { victorian: lower(p.arms[a], 'first', fresh) }) }; }), upper: by((a) => made.get(p.arms[a])!.upper), west: end(nave, endOf(nave), p.ruby, false, glass.west), east: end(quire, endOf(quire), p.ruby, false, jesse?.where === 'east' && jesse.fresh ? { kind: 'stories', year: jesse.year } : undefined, jesse?.where === 'east'),
    gable: end(crossing, gableOf(crossing, 'south'), !p.ruby), sisters: end(crossing, gableOf(crossing, 'north'), false, true), weather: p.history.window ? lower(p.arms[newIn], 'weather') : undefined, ...meeting(), lady: hers(),
    // Last, so that it changes nothing in the others.
    legend: about(),
  };
  if (jesse) all.tree = jesse.where === 'east' ? all.east : all.lady.east; return all;
}

/** An upright sheet of glass: the middle of its picture at floor level, the way the picture runs and the way it faces, its half-width, bottom and top, and which picture it shows. */
export interface Pane { /** Which part of the building holds it. */ owner: number; mid: [number, number]; along: [number, number]; n: [number, number]; a: number; z0: number; z1: number; layer: number }
/** All the glass, as one mesh in the building's own place. `windows` gives the pictures in the lower windows of each cell. Each pane takes six indices. */
export function glazing(p: Plan, parts: Part[], windows: [number, number][], pictures: Pictures): { mesh: Builder; panes: Pane[] } {
  const b = new Builder(), panes: Pane[] = [], c = p.cross, t = c.tower, back = 0.012;
  /** An upright pane: `mid` is its middle at floor level, `along` the way its picture runs, `n` the way it faces. */
  const pane = (i: number, mid: [number, number], along: [number, number], n: [number, number], a: number, z0: number, z1: number, layer: number) => {
    // A little wider than its picture, so that nobody sees past its edge from one side.
    const w = a + 0.04; b.grid(2, 2, M.glass, (j, k) => ({ p: [mid[0] - n[0] * back + along[0] * w * (2 * j - 1), mid[1] - n[1] * back + along[1] * w * (2 * j - 1), k ? z1 : z0], n: [...n, 0], u: 0.5 + ((j - 0.5) * w) / a, v: 1 - k, open: 1, layer })); panes.push({ owner: i, mid, along, n, a, z0, z1, layer });
  };
  parts.forEach((q, i) => {
    const [x, y] = q.at, held = windows[q.cell], arm: Arm = q.arm, { aisle, clerestory } = panesOf(p.arms[arm]), upper = pictures.upper[arm];
    if (q.kind === 'bay') for (const s of [1, -1]) {
      pane(i, [s * aisle.x, y], [0, 1], [-s, 0], aisle.a, aisle.z0, aisle.z1, held[s > 0 ? 0 : 1]);
      pane(i, [s * clerestory.x, y], [0, 1], [-s, 0], clerestory.a, clerestory.z0, clerestory.z1, upper);
    }
    if (q.kind === 'junction' || q.kind === 'free') for (const s of [1, -1]) {
      const out: [number, number] = [Math.sign(x), 0]; // pictures run away from the crossing
      if (q.kind === 'free') pane(i, [x, y + s * c.glass], out, [0, -s], aisle.a, aisle.z0, aisle.z1, held[s > 0 ? 0 : 1]);
      pane(i, [x, y + s * clerestory.x], out, [0, -s], clerestory.a, clerestory.z0, clerestory.z1, upper);
    }
    if (q.kind === 'crossing') for (let k = 0; k < 4; k++) for (const s of [1, -1]) {
      const n: [number, number] = [[-1, 0], [0, -1], [1, 0], [0, 1]][k] as [number, number], l: [number, number] = [Math.abs(n[1]) * s, Math.abs(n[0]) * s];
      pane(i, [x - n[0] * t.glass + l[0] * t.apart, y - n[1] * t.glass + l[1] * t.apart], l, n, t.apart, clerestory.z0 + t.up, clerestory.z1 + t.up, upper);
    }
    if (q.kind === 'end') { const s = q.quarters ? -1 : 1; pane(i, [x, y - s * END_DEPTH], [1, 0], [0, s], ...endOf(p.arms[arm]).picture, s > 0 ? pictures.west : pictures.east); }
    if (q.kind === 'chapter' && p.chapter.hall) {
      const l = p.chapter.hall; if (q.mesh === 'chapter') { const k = Math.round((x - p.chapter.x + p.chapter.wall) / l.bay - 0.5) % 2; for (const s of [1, -1]) pane(i, [x, y + s * (l.half + l.deep)], [1, 0], [0, -s], ...ladyPanes(l).side, [pictures.chapter, pictures.beside][k]); }
      if (q.mesh === 'chapterEnd') pane(i, [x + l.deep, y], [0, 1], [-1, 0], ...ladyPanes(l).east, pictures.head);
    } else if (q.kind === 'chapter' && q.mesh !== 'chapterMiddle') for (const k of q.mesh === 'chapterDoor' ? [1] : [0, 1]) { const a = ((q.quarters * p.chapter.sides) / 4 + k) * ((2 * Math.PI) / p.chapter.sides), n: [number, number] = [Math.cos(a), Math.sin(a)], g = p.chapter.glass - back; pane(i, [x + n[0] * g, y + n[1] * g], [-n[1], n[0]], [-n[0], -n[1]], ...chapterPane(p.chapter), pictures.chapter); }
    if (q.mesh === 'ladyBay') { const k = Math.round((y - p.lady.y) / p.lady.bay - 0.5) % 2; for (const s of [1, -1]) pane(i, [x + s * (p.lady.half + p.lady.deep), y], [0, 1], [-s, 0], ...ladyPanes(p.lady).side, pictures.lady.sides[k]); }
    if (q.mesh === 'ladyEast') pane(i, [x, y + p.lady.deep], [1, 0], [0, -1], ...ladyPanes(p.lady).east, pictures.lady.east);
    if (q.mesh === 'gable') pane(i, [x + END_DEPTH, y], [0, 1], [-1, 0], ...gableOf(p.arms.crossing, 'south').picture, pictures.gable);
    if (q.mesh === 'sisters') pane(i, [x - END_DEPTH, y], [0, 1], [1, 0], ...gableOf(p.arms.crossing, 'north').picture, pictures.sisters);
  });
  return { mesh: b, panes };
}
