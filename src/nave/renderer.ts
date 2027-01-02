/**
 * Owns the GPU side of the building: volumes of light, shadow maps, windows, and the passes that make a frame.
 *
 * Nothing here is made up front. `tend`, called for every frame, looks at what shows and what could soon be reached, asks the yard for it (`works.ts`),
 * takes in what has come back, and lets light into each store once its stone stands. `ready` says whether all that shows from a place is there.
 */
import type { V3 } from '../capital';
import type { Baker } from '../bake';
import { type Piece, VERTEX_BYTES } from '../geometry/mesh';
import stoneCode from '../shaders/stone.wgsl?raw';
import lightCode from '../shaders/light.wgsl?raw';
import floodCode from '../shaders/flood.wgsl?raw';
import probeCode from '../shaders/probes.wgsl?raw';
import glassCode from '../shaders/glass.wgsl?raw';
import naveCode from '../shaders/nave.wgsl?raw';
import carvedCode from '../shaders/carved.wgsl?raw';
import giltCode from '../shaders/gilt.wgsl?raw';
import clockCode from '../shaders/clock.wgsl?raw';
import pavementCode from '../shaders/pavement.wgsl?raw';
import postCode from '../shaders/post.wgsl?raw';
import { END_DEPTH, gableOf, panesOf } from './build';
import { Carvings, type Placed } from './carvings';
import { Glazier } from './glazier';
import type { Furniture } from './furnish';
import { studio } from '../stations/studio';
import { overridesOf } from '../overrides';
import { orderOf } from './hang';
import { LIME } from '../glass/fresco';
import { GOLD } from '../glass/gilt';
import { drawBoard, drawLettering, PAGE, PANEL } from './inscriptions';
import { eastEnd, farFromCrossing, PLACES, turned, type MeshName, type Part, type Room } from './layout';
import { Pages, PAGES } from './pages';
import { ERRORS, fieldOf, FINE, LEAN, type Carved, type Cut } from './pieces';
import { dialOf } from './clock';
import { packPavement, pavementOf } from './pavement';
import { packTraces, tracesOf } from './traces';
import { overRoof } from './pentice';
import type { Plan } from './plan';
import { apart, meet, onLevel, Sight, type Eye } from './sight';
import { gridOf, type Shell, type Voxels } from './voxels';
import { APART, eyeOf, plainest, STORES, type Apart, type Item, type Look, type Store, type Survey, type Works } from './works';
import { chapterPane, glazing, ladyPanes, type Pane } from './windows';

export type { Look } from './works';
export interface Sun { dir: V3; colour: V3; day: number; /** For the clock: the hour, and how many days old the moon is. */ hour: number; moon: number }

/** The average colour of plain stone in daylight here, against its brightness. */
const WARM = [1.25, 0.93, 0.67];
const HDR: GPUTextureFormat = 'rgba16float', DEPTH: GPUTextureFormat = 'depth32float', /** Enough for the shadow maps, at half the memory. */ SHADE: GPUTextureFormat = 'depth16unorm', SHADOW: [number, number] = [2048, 4096], /** Bytes in `Frame`, of which the table of pages is the last. */ FRAME = 7248, WIDE = 4096, ASIDE = 2048;
const VERTEX: GPUVertexBufferLayout = { arrayStride: VERTEX_BYTES, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'unorm16x2' }, { shaderLocation: 2, offset: 16, format: 'uint32' }, { shaderLocation: 3, offset: 20, format: 'float32x2' }] };
/** Points at which bounced light is gathered: in one bay, in the crossing with its transepts, in the chapter house, in the cloister, and in the Lady chapel. */
const PROBES: Record<Store, [number, number, number]> = { bay: [60, 12, 52], cross: [76, 28, 54], aside: [44, 36, 28], walk: [52, 68, 12], lady: [26, 56, 28] };
const all = <T>(make: (s: Store) => T): Record<Store, T> => ({ bay: make('bay'), cross: make('cross'), aside: make('aside'), walk: make('walk'), lady: make('lady') });
interface Loaded { vertices: GPUBuffer; index: GPUBuffer; count: number }
/** A run of an index list that can be left out by itself: what it belongs to, and the box round it. */
interface Run { levels: { first: number; count: number }[]; rooms: Room[]; box: [V3, V3] }
/** A thing that is here, or asked for. `least` is the finest level it has, and `asking` the one that is on its way. */
interface Held { item: Item; mesh?: Loaded & { levels: Piece[]; box: [V3, V3]; bytes: number }; least: number; asking?: number; seen: number }
/** One store of light: `cold` until its room is wanted, then waiting for its `stone`, then for its map of the `air`, then `kindling` while light finds its way round, then `settling` while the graphics chip catches up, then `lit`. */
interface Light { state: 'cold' | 'stone' | 'air' | 'kindling' | 'settling' | 'lit'; round: number }
/** The last entry of `F.places` leaves whatever is drawn with it where it is. */
const HERE = PLACES - 1;
/** Rays from each point in the rounds of light before a store may be seen. The first few carry the light round corners, for which a few rays are enough, and the rest take out the mottling. More follow while the visitor looks. */
const ROUNDS = [16, 16, 16, 16, 24, 64, 64, 64, 64], BOUNCES = 5, /** And how many more are gathered while it is looked at, in eighths. */ LONG = 200;
/** Bytes of things that may be held before those out of sight are let go. */
const STOCK = { lean: 24e6, full: 240e6 };

type Pipes = 'first' | 'wide' | 'stone' | 'glass' | 'carved' | 'stoneFar' | 'carvedFar' | 'stoneEast' | 'carvedEast' | 'stoneAside' | 'glassAside' | 'carvedAside' | 'wideAside' | 'hazeAside' | 'stoneWalk' | 'carvedWalk' | 'wideWalk' | 'hazeWalk' | 'shadow' | 'haze' | 'resolve' | 'settle' | 'gatherUp' | 'half' | 'widen' | 'show' | 'paint' | 'shrink' | 'shrinkLetters';
type Jobs = 'start' | 'spread' | 'finish' | 'gather' | 'gatherAside' | 'gatherWalk';
/** `rest` is settled once the shaders that the first picture can do without are there too: until then, the general ones stand in for those that leave something out. */
export interface Shaders { draw: Partial<Record<Pipes, GPURenderPipeline>>; run: Partial<Record<Jobs, GPUComputePipeline>>; rest: Promise<unknown> }

/** The picture at one size, two of each thing that is remembered from frame to frame, and the glow round bright things. */
interface Film { size: [number, number]; seen: GPUTexture[]; far: GPUTexture[]; air: GPUTexture[]; whole: GPUTexture; bloom: GPUTexture[] }
/** While the camera moves, the picture is built up at no more than this many pixels: on a large screen, handling them costs as much as shading. */
export const MOVING = 4.2e6;
/** Inscriptions held at a time, and painted boards. */
const HELD = { full: 56, lean: 28 };

export class Nave {
  readonly plan: Plan;
  readonly furniture: Furniture;
  /** How many arms have a store of light of their own: the eastern arm shares the nave's if it is built alike. */ readonly stores: 1 | 2;
  readonly parts: Part[];
  /** How many pixels are shaded for each pixel of the moving picture, across and down. Earlier frames make up the rest. */ share = 1;
  /** Milliseconds the GPU needed for a recent frame. */ took = 0; private timing = false;
  /** Seconds, for flames. */ time = 0;
  /** For tests: draw everything on the screen, even what is hidden, and all of it with the full shaders. */ showAll = false;
  /** Whether to draw depths alone first, so that nothing hidden is shaded. Chips that sort a picture out tile by tile, as Apple's and those of phones do, gain nothing by it and lose 3 to 10%. */ depthFirst: boolean;
  /** How many pixels the picture may have while it moves. */ moving = MOVING;
  /** How far, in pixels, what is drawn may stray from its full shape. */ slack = 0.4;
  /** Set when something came to pieces while nobody was waiting for it. */ failed?: unknown;
  /** What the last frame drew of the room itself. */ readonly drawn = { parts: 0, triangles: 0, furnishings: 0, carvings: 0 };
  readonly carvings: Carvings;
  /** Each piece of the building that is here, from full detail to plain, and its roofs. */
  private stones: Partial<Record<MeshName, Loaded & Pick<Cut, 'levels' | 'blocks'>>> = {}; private roofs: Partial<Record<MeshName, Loaded>> = {}; private asked = new Set<MeshName>(); private shells: Partial<Record<MeshName, Shell>> = {};
  /** What has come from the yard and not been taken in yet: that is spread over frames. */ private arrived: { size: number; take: () => void }[] = [];
  private gables!: Record<'north' | 'south', ReturnType<typeof gableOf>>;
  private held: Map<string, Held>; private weight = 0; /** Whether something in view is still to come, or to be made finer. */ private lacking = true; private survey?: Survey; private surveyed = '';
  /** How many stations are still being painted, and how to stop that. */ private wet = 14; /** Pieces of murals. */ private drying = 0; private callOff = () => {}; private panes!: Loaded; private paneRuns: Run[] = []; private sheets: Pane[] = []; private glazier!: Glazier;
  /** Inscriptions and painted boards. */ private pages: Pages[] = []; private pending = true;
  private grids: Record<Store, Pick<Voxels, 'dims' | 'voxel' | 'lo' | 'size'>>;
  private lights = all((): Light => ({ state: 'cold', round: 0 })); private volumes: Partial<Record<Store, GPUTexture>> = {};
  private bounce: Partial<Record<Store, GPUTexture[][]>> = {};
  private maps: Partial<Record<Store, GPUTexture>> = {}; private lettering!: GPUTexture; private painting!: GPUTexture; private stations!: GPUTexture;
  private samplers!: { wrapY: GPUSampler; compare: GPUSampler; filtered: GPUSampler };
  private frames: GPUBuffer[] = []; /** The same for the Lady chapel, which uses the shaders of the chapter house, with its own numbers in the place of that one's. */ private ladyFrames: GPUBuffer[] = []; /** By which half of each store of light holds the latest, then by frame. */ private groups: GPUBindGroup[][][] = []; /** The same for the wings, whose stores take the place of the crossing's. */ private apartGroups: Partial<Record<Apart, GPUBindGroup[][]>> = {};
  private probeGroups: Partial<Record<Store, GPUBindGroup[]>> = {}; private probeJobs!: Record<Store, GPUBuffer>; private filmSettings!: GPUBuffer;
  private adapted = false; /** How much the eye makes of each colour: it gets used to the tint of coloured light, but not wholly. */ private balance: V3 = [1, 1, 1]; private metered = 0;
  private rounds = all(() => 0); private litFor = ''; /** Whether light is still finding its way round after the sun moved, so that older frames show it wrongly. */ private brightening = false;
  private side = all(() => 0); private phase = 0; /** Whose turn it is among the points of each store. */ private turns = all(() => 0); private count = 0; private accumulated = 0;
  private sizes = ''; private t: Record<string, GPUTexture> = {}; private post: Record<string, GPUBindGroup> = {};
  /** For when the camera moves, and, on a large screen, another for when it does not. */ private films: Film[] = []; private lastFilm = 0; private inner: [number, number] = [1, 1];
  private exposure = 6; /** Whether the visitor is in the cloister, where the eye closes further. */ private outdoors = false; private metering = false;
  /** The sun each shadow map was made for; '' when more has been built since. */ private castFor = all(() => ''); private sunFor = ''; /** The pieces that throw shade in each store, and the matrix of each map. */ private casters: Record<Store, number[]>; private aims = all((): number[] => []); private aimedFor = ''; private lastLook = ''; private lastSun = ''; private lastVersion = -1; private last?: Float32Array<ArrayBuffer>;
  /** When things were first done, in ms since this building was begun. */ readonly ms: Record<string, number> = {}; private since = performance.now();
  private mark(what: string) { this.ms[what] ??= Math.round(performance.now() - this.since); }

  static layouts(d: GPUDevice) {
    const F = GPUShaderStage.FRAGMENT, C = GPUShaderStage.COMPUTE, V = GPUShaderStage.VERTEX, tex = (binding: number, visibility: number, viewDimension: GPUTextureViewDimension = '2d', sampleType: GPUTextureSampleType = 'float'): GPUBindGroupLayoutEntry => ({ binding, visibility, texture: { viewDimension, sampleType } });
    return {
      frame: d.createBindGroupLayout({ entries: [{ binding: 0, visibility: F | C | V, buffer: {} }, ...[1, 2, 3, 4].map((b) => tex(b, F | C, '3d')), { binding: 5, visibility: F | C, sampler: {} }, tex(6, F | C, '2d', 'depth'), { binding: 7, visibility: F | C, sampler: { type: 'comparison' } }, tex(8, F | C, '2d-array'), { binding: 9, visibility: F | C, sampler: {} }, ...[10, 11, 12, 13].map((b) => tex(b, F | C, '3d')), tex(14, F | C, '2d', 'depth')] }),
      only: d.createBindGroupLayout({ entries: [{ binding: 0, visibility: F | V, buffer: {} }] }),
      room: d.createBindGroupLayout({ entries: [tex(0, F), tex(1, F, '2d-array'), tex(2, F), tex(3, F, '2d-array')] }),
      carved: d.createBindGroupLayout({ entries: [{ binding: 0, visibility: F | V, buffer: {} }, tex(1, F, '3d')] }),
      post: d.createBindGroupLayout({ entries: [tex(0, F), tex(1, F, '2d', 'depth'), tex(2, F), tex(3, F), { binding: 4, visibility: F, buffer: {} }, tex(5, F, '2d', 'unfilterable-float')] }),
      flood: d.createBindGroupLayout({ entries: [{ binding: 0, visibility: C, buffer: {} }, { binding: 1, visibility: C, buffer: { type: 'read-only-storage' } }, { binding: 2, visibility: C, buffer: { type: 'read-only-storage' } }, { binding: 3, visibility: C, buffer: { type: 'storage' } }, { binding: 4, visibility: C, storageTexture: { format: HDR, viewDimension: '3d' } }] }),
      probes: d.createBindGroupLayout({ entries: [{ binding: 0, visibility: C, buffer: {} }, ...[1, 2, 3].map((binding): GPUBindGroupLayoutEntry => ({ binding, visibility: C, storageTexture: { format: HDR, viewDimension: '3d' } }))] }),
      paint: d.createBindGroupLayout({ entries: [{ binding: 0, visibility: F, buffer: {} }, { binding: 2, visibility: F, sampler: {} }, { binding: 3, visibility: F, texture: { sampleType: 'unfilterable-float' } }, tex(4, F, '2d-array')] }),
      shrink: d.createBindGroupLayout({ entries: [tex(1, F), { binding: 2, visibility: F, sampler: {} }] }),
    };
  }
  /** Shaders are the same for every salt, so they are made once. */
  static async pipes(d: GPUDevice, l: ReturnType<typeof Nave.layouts>, screen: GPUTextureFormat): Promise<Shaders> {
    const sources = new Map<GPUShaderModule, string>(), module = (label: string, ...code: string[]) => { const m = d.createShaderModule({ label, code: code.join('\n') }); sources.set(m, code.join('\n')); return m; }, light = module('nave', stoneCode, lightCode, pavementCode, giltCode, clockCode, naveCode), carved = module('carved', stoneCode, lightCode, carvedCode), film = module('post', stoneCode, lightCode, postCode), paint = module('glass', stoneCode, glassCode), flood = module('flood', floodCode), probes = module('probes', stoneCode, lightCode, probeCode);
    /** Only the switches that an entry point uses: see `overridesOf`. */
    const switches = (m: GPUShaderModule, entryPoint: string, all: Record<string, number>) => { const used = overridesOf(sources.get(m)!, entryPoint); return { module: m, entryPoint, constants: Object.fromEntries(Object.entries(all).filter(([k]) => used.has(k))) }; };
    const lay = (...g: GPUBindGroupLayout[]) => d.createPipelineLayout({ bindGroupLayouts: g }), depth = (format = DEPTH): GPUDepthStencilState => ({ format, depthCompare: 'greater-equal', depthWriteEnabled: true });
    // Depth alone, drawn first, so that the costly shading is done only once for each pixel.
    const first = (entryPoint: string) => d.createRenderPipelineAsync({ label: `first ${entryPoint}`, layout: lay(l.frame), vertex: { module: light, entryPoint, buffers: [VERTEX] }, fragment: { module: light, entryPoint: 'fsNothing', targets: [{ format: HDR, writeMask: 0 }] }, primitive: { cullMode: 'back' }, depthStencil: depth() });
    const solid = (m: GPUShaderModule, vs: string, fs: string, g: GPUBindGroupLayout, buffers: GPUVertexBufferLayout[], where: '' | 'Far' | 'East' | 'Aside' | 'Walk' = '') => d.createRenderPipelineAsync({
      label: vs + fs, layout: lay(l.frame, g), vertex: { module: m, entryPoint: vs, buffers }, fragment: { ...switches(m, fs, { CROSSING: where ? 0 : 1, EAST: where === '' || where === 'East' ? 1 : 0, ASIDE: where === 'Aside' || where === 'Walk' ? 1 : 0, WALK: where === 'Walk' ? 1 : 0 }), targets: [{ format: HDR }] },
      primitive: { cullMode: 'back' }, depthStencil: depth(),
    });
    const flat = (m: GPUShaderModule, entryPoint: string, layout: GPUPipelineLayout, ...formats: GPUTextureFormat[]) => d.createRenderPipelineAsync({ label: entryPoint, layout, vertex: { module: m, entryPoint: 'vs' }, fragment: { module: m, entryPoint, targets: formats.map((format) => ({ format })) } }), aside = { CROSSING: 0, EAST: 0, ASIDE: 1, WALK: 0 }, walk = { ...aside, WALK: 1 };
    const small: GPUVertexBufferLayout = { arrayStride: 16, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'uint32' }] }, p = lay(l.frame, l.post);
    const wide = (label: string, all?: Record<string, number>) => d.createRenderPipelineAsync({ label, layout: lay(l.only), vertex: { ...(all ? switches(light, 'vsWide', all) : { module: light, entryPoint: 'vsWide' }), buffers: [VERTEX] }, depthStencil: depth(SHADE) }), haze = (label: string, all: Record<string, number>) => d.createRenderPipelineAsync({ label, layout: p, vertex: { module: film, entryPoint: 'vs' }, fragment: { ...switches(film, 'haze', all), targets: [{ format: HDR }] } });
    const compute = (m: GPUShaderModule, entryPoint: string, layout: GPUPipelineLayout, all: Record<string, number> = {}) => d.createComputePipelineAsync({ label: entryPoint, layout, compute: switches(m, entryPoint, all) });
    const made: Shaders = { draw: {}, run: {}, rest: Promise.resolve() };
    const all = <K extends string, T>(into: Partial<Record<K, T>>, jobs: Partial<Record<K, () => Promise<T>>>) => (Object.keys(jobs) as K[]).map((n) => jobs[n]!().then((x) => { into[n] = x; }, (e: Error) => { throw new Error(`${e.message} (shader: ${n})`); }));
    // A browser may take half a second over each of these, so there is one for each surface and place and no more. A mirrored room is drawn with the same ones: see `matrix`.
    await Promise.all([...all(made.draw, {
      first: () => first('vs'), stone: () => solid(light, 'vs', 'fs', l.room, [VERTEX]), glass: () => solid(light, 'vs', 'fsGlass', l.room, [VERTEX]), carved: () => solid(carved, 'vs', 'fs', l.carved, [small]),
      shadow: () => d.createRenderPipelineAsync({ label: 'shadow', layout: lay(l.only), vertex: { module: light, entryPoint: 'vsShadow', buffers: [VERTEX] }, depthStencil: depth(SHADE) }), wide: () => wide('wide shadow'),
      haze: () => flat(film, 'haze', p, HDR), resolve: () => flat(film, 'resolve', p, HDR, 'r32float'), settle: () => flat(film, 'settle', p, HDR), gatherUp: () => flat(film, 'gatherUp', p, HDR), half: () => flat(film, 'half', p, HDR), widen: () => flat(film, 'widen', p, HDR), show: () => flat(film, 'show', p, screen),
      paint: () => flat(paint, 'fs', lay(l.paint), 'rgba8unorm-srgb'), shrink: () => flat(paint, 'shrink', lay(l.shrink), 'rgba8unorm-srgb'), shrinkLetters: () => flat(paint, 'shrink', lay(l.shrink), 'r8unorm'),
    }), ...all(made.run, { start: () => compute(flood, 'start', lay(l.flood)), spread: () => compute(flood, 'spread', lay(l.flood)), finish: () => compute(flood, 'finish', lay(l.flood)), gather: () => compute(probes, 'gather', lay(l.frame, l.probes)) })]);
    made.rest = Promise.all([...all(made.draw, {
      stoneFar: () => solid(light, 'vs', 'fs', l.room, [VERTEX], 'Far'), carvedFar: () => solid(carved, 'vs', 'fs', l.carved, [small], 'Far'), stoneEast: () => solid(light, 'vs', 'fs', l.room, [VERTEX], 'East'), carvedEast: () => solid(carved, 'vs', 'fs', l.carved, [small], 'East'),
      stoneAside: () => solid(light, 'vs', 'fs', l.room, [VERTEX], 'Aside'), glassAside: () => solid(light, 'vs', 'fsGlass', l.room, [VERTEX], 'Aside'), carvedAside: () => solid(carved, 'vs', 'fs', l.carved, [small], 'Aside'), wideAside: () => wide('shadow in the chapter house', aside), hazeAside: () => haze('haze in the chapter house', aside),
      stoneWalk: () => solid(light, 'vs', 'fs', l.room, [VERTEX], 'Walk'), carvedWalk: () => solid(carved, 'vs', 'fs', l.carved, [small], 'Walk'), wideWalk: () => wide('shadow in the cloister', walk), hazeWalk: () => haze('haze in the cloister', walk),
    }), ...all(made.run, { gatherAside: () => compute(probes, 'gather', lay(l.frame, l.probes), aside), gatherWalk: () => compute(probes, 'gather', lay(l.frame, l.probes), walk) })]);
    return made;
  }

  constructor(private d: GPUDevice, private l: ReturnType<typeof Nave.layouts>, private p: Shaders, baker: Baker, readonly works: Works) {
    const { plan, parts, furniture, lean } = works, c = plan.cross; if (lean) this.slack = 1; // a phone's pixels are small, and at the few it shades in each frame, triangles cost more than anything else
    this.depthFirst = !lean && d.adapterInfo?.vendor !== 'apple';
    this.plan = plan; this.parts = parts; this.furniture = furniture; this.stores = works.stores;
    if (parts.length >= PLACES) throw new Error('More pieces than places for them');
    this.gables = { north: gableOf(plan.arms.crossing, 'north'), south: gableOf(plan.arms.crossing, 'south') };
    this.grids = all((s) => gridOf(fieldOf(plan, s))); this.held = new Map(works.items.map((item) => [item.name, { item, least: Infinity, seen: 0 }]));
    // Whatever might stand between the sun and the crossing or the eastern arm. The chapter house counts for the cloister too, or the sun would come in at the doorway between them.
    const pick = (f: (q: Part) => boolean) => parts.flatMap((q, i) => (f(q) ? [i] : [])), wing = (q: Part) => ['chapter', 'lady', 'walk', 'outside', 'sky'].includes(q.kind);
    this.casters = { bay: pick((q) => q.mesh === 'bay' || q.mesh === 'quire'), cross: pick((q) => !wing(q) && (q.rooms.includes('crossing') || q.at[1] - c.y > -c.half - 4 * plan.bay)), aside: pick((q) => q.kind === 'chapter'), walk: pick((q) => ['walk', 'outside', 'chapter'].includes(q.kind)), lady: pick((q) => q.kind === 'lady') };
    const U = GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST;
    [this.frames, this.ladyFrames] = [0, 1].map(() => [0, 1, 2].map(() => d.createBuffer({ size: FRAME, usage: U }))); this.probeJobs = all(() => d.createBuffer({ size: 48, usage: U })); this.filmSettings = d.createBuffer({ size: 128, usage: U });
    this.samplers = { wrapY: d.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeV: 'repeat' }), compare: d.createSampler({ compare: 'greater-equal', magFilter: 'linear', minFilter: 'linear', addressModeU: 'repeat' }), filtered: d.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' }) };
    this.carvings = new Carvings(d, baker, l.carved, works.salt, lean);
    const g = glazing(plan, parts, furniture.bays.map((b) => b.windows), furniture.pictures); this.panes = this.load(g.mesh.pack()); this.sheets = g.panes;
    g.panes.forEach(({ owner: o }, i) => { const last = this.paneRuns.at(-1), part = parts[o]; if (last && last.box === part.box) last.levels[0].count += 6; else this.paneRuns.push({ levels: [{ first: i * 6, count: 6 }], rooms: part.rooms, box: part.box }); });
    this.glazier = new Glazier(d, works, { layout: l.paint, pipe: () => this.p.draw.paint!, shrink: (t, i, n) => this.shrink(t, i, n), changed: () => { this.lastLook = ''; this.idle = false; }, failed: (e) => { this.failed ??= e; } }); this.write(); this.commission();
    this.open('bay'); this.open('cross');
    const { bay, cross } = this.bounce;
    this.groups = bay!.map((b) => cross!.map((x) => this.frames.map((buffer) => this.bound(buffer, b, [this.volumes.cross!, ...x, this.maps.cross!]))));
  }
  private many(first: number, list: GPUTexture[]) { return list.map((t, i) => ({ binding: first + i, resource: t.createView() })); }
  private bound(buffer: GPUBuffer, b: GPUTexture[], apart: GPUTexture[]) { const { wrapY, compare, filtered } = this.samplers; return this.d.createBindGroup({ layout: this.l.frame, entries: [{ binding: 0, resource: { buffer } }, ...this.many(1, [this.volumes.bay!, ...b]), { binding: 5, resource: wrapY }, ...this.many(6, [this.maps.bay!]), { binding: 7, resource: compare }, ...this.many(8, [this.glazier.glass]), { binding: 9, resource: filtered }, ...this.many(10, apart)] }); }
  /** Find room for a store of light. Those of the wings come and go. */
  private open(s: Store) {
    const { d, l } = this, { lean } = this.works, [x, y, z] = this.grids[s].dims, A = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING, V = GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING;
    this.volumes[s] = d.createTexture({ size: [x, y, s === 'bay' ? z * this.stores : z], dimension: '3d', format: HDR, usage: V });
    this.maps[s] = d.createTexture({ size: { bay: [SHADOW[0], SHADOW[1] * this.stores], cross: [WIDE, WIDE], aside: [ASIDE, ASIDE], lady: [ASIDE, ASIDE], walk: lean ? [WIDE / 2, WIDE / 2] : [WIDE, WIDE] }[s], format: SHADE, usage: A });
    const b = (this.bounce[s] = [0, 1].map(() => [0, 1, 2].map(() => d.createTexture({ size: this.probes(s), dimension: '3d', format: HDR, usage: V }))));
    this.probeGroups[s] = b.map((t) => d.createBindGroup({ layout: l.probes, entries: [{ binding: 0, resource: { buffer: this.probeJobs[s] } }, ...this.many(1, t)] })); this.side[s] = 0; this.castFor[s] = '';
    if (s === 'aside' || s === 'walk' || s === 'lady') this.apartGroups[s] = b.map((t) => (s === 'lady' ? this.ladyFrames : this.frames).map((buffer) => this.bound(buffer, this.bounce.bay![0], [this.volumes[s]!, ...t, this.maps[s]!])));
  }
  /** Take down a wing that is far away, to make room. */
  private close(stores: Apart[]) {
    const gone = (q: Part) => { const s = APART[q.rooms[0]]; return !!s && stores.includes(s); };
    for (const s of stores) { for (const t of [this.volumes[s], this.maps[s], ...(this.bounce[s] ?? []).flat()]) t?.destroy(); delete this.volumes[s]; delete this.maps[s]; delete this.bounce[s]; delete this.probeGroups[s]; delete this.apartGroups[s]; this.lights[s] = { state: 'cold', round: 0 }; }
    for (const n of new Set(this.parts.filter(gone).map((q) => q.mesh))) { for (const m of [this.stones[n], this.roofs[n]]) { m?.vertices.destroy(); m?.index.destroy(); } delete this.stones[n]; delete this.roofs[n]; delete this.shells[n]; this.asked.delete(n); this.works.forget(n); }
    this.carvings.drop((i) => gone(this.parts[i]));
  }

  /** Ask for a piece of the building, once. */
  private want(n: MeshName) {
    if (this.asked.has(n)) return;
    this.asked.add(n); const { works } = this;
    works.stone(n).then((c) => { if (this.over || !this.asked.has(n) || this.stones[n]) return; this.arrived.push({ size: c.vertices.byteLength + c.index.byteLength, take: () => this.receive(n, c) }); }, (e) => { this.failed ??= e; });
  }
  private receive(n: MeshName, c: Cut) {
    this.stones[n] = { ...this.load(c), levels: c.levels, blocks: c.blocks }; if (c.roof) this.roofs[n] = this.load(c.roof); if (c.shell) this.shells[n] = c.shell; this.works.forget(n);
    const mine = this.parts.flatMap((q, i) => (q.mesh === n ? [i] : []));
    this.carvings.add(mine.flatMap((part): Placed[] => { const q = this.parts[part], [cos, sin] = turned(q.quarters); return c.sites.map((site) => ({ site, where: q.address, part, at: [cos * site.at[0] - sin * site.at[1] + q.at[0], sin * site.at[0] + cos * site.at[1] + q.at[1], site.at[2]], yaw: site.yaw + (q.quarters * Math.PI) / 2 })); }));
    for (const s of STORES) if (mine.some((i) => this.casters[s].includes(i))) this.castFor[s] = ''; // its shade is missing
    this.lastLook = '';
  }
  /** Ask for a thing, as fine as `least`. What is here already stays until the answer comes. */
  private fetch(h: Held, least: number) {
    if (h.asking !== undefined && h.asking <= least) return;
    h.asking = least;
    this.works.thing(h.item, least).then((c) => { if (this.over || h.asking !== least) return; this.arrived.push({ size: c.vertices.byteLength + c.index.byteLength, take: () => { h.asking = undefined; this.part(h); this.stock(h, c); } }); }, (e) => { this.failed ??= e; });
  }
  private stock(h: Held, c: Carved) { const bytes = c.vertices.byteLength + c.index.byteLength; h.mesh = { ...this.load(c), levels: c.levels, box: c.box, bytes }; h.least = c.least; this.weight += bytes; this.lastLook = ''; }
  private part(h: Held) { if (!h.mesh) return; h.mesh.vertices.destroy(); h.mesh.index.destroy(); this.weight -= h.mesh.bytes; h.mesh = undefined; h.least = Infinity; }

  /** What shows from a place, worked out again only when something has changed. */
  private see(k: Look, w: number, h: number): Survey {
    const key = JSON.stringify([k, w, h, this.showAll]); if (this.survey && key === this.surveyed) return this.survey;
    this.surveyed = key; this.idle = false; this.works.showAll = this.showAll; return (this.survey = this.works.survey(k, w / h, h, (i) => this.held.get(i.name)!.mesh?.box ?? i.box));
  }
  /** Whether everything that shows from here is there, with light on it. */
  ready(k: Look, w: number, h: number): boolean {
    const { meshes, things, stores } = this.see(k, w, h);
    return !this.glazier.bare && [...stores].every((s) => this.lights[s].state === 'lit') && [...meshes].every((n) => this.stones[n]) && [...things.keys()].every((n) => this.held.get(n)!.mesh);
  }
  /** Whether somebody may walk into a room yet. */
  opened(room: Room) { const s = APART[room]; return !s || this.lights[s].state === 'lit'; }
  /** Something that is being made for what shows from here, to tell the visitor. */
  doing(): string | undefined {
    const { meshes = new Set<MeshName>(), stores = new Set<Store>() } = this.survey ?? {}, words = this.works.words(), left = [...this.asked].filter((n) => !this.stones[n] && meshes.has(n) && words[n]);
    if (left.length) return words[left[Math.floor(Math.random() * left.length)]];
    return [...stores].some((s) => ['stone', 'air'].includes(this.lights[s].state)) ? 'Looking for draughts' : 'Letting in the light';
  }
  /** Nothing left to make that is wanted from here. */
  private idle = false; get building() { return !this.idle; }

  /**
   * Called for every frame. `hurry` is for when the visitor is waiting and nothing is drawn: then as much is done as fits, and otherwise so little that no frame is late.
   * On a computer the whole building is made in the end, nearest first. On a phone, whose memory is short, a room is begun only when the walk there takes about as long as making it.
   */
  tend(k: Look, sun: Sun, w: number, h: number, hurry = false) {
    const { works } = this, { lean } = works, { meshes, things, stores } = this.see(k, w, h), t0 = performance.now(), time = hurry ? 12 : 3;
    this.carvings.rest(); if (this.idle) return;
    // Take in what has come. One piece a frame, or a frame would be late.
    for (let n = 0; this.arrived.length && (n === 0 || performance.now() - t0 < (hurry ? time : 0.5)); n++) { let i = 0; if (!hurry) this.arrived.forEach((a, j) => { if (a.size < this.arrived[i].size) i = j; }); this.arrived.splice(i, 1)[0].take(); }

    const wanted = new Set(meshes), light = new Set(stores), far = (n: MeshName) => works.walk(n);
    if (stores.has('walk')) { for (const q of this.parts) if (q.kind === 'chapter') wanted.add(q.mesh); }
    const calm = ![...meshes].some((n) => !this.stones[n]);
    if (calm || !hurry) for (const s of STORES) {
      const names = [...works.needs(s), ...(s === 'walk' ? works.names.filter((n) => n.startsWith('out') || n === 'sky') : [])], away = Math.min(...names.map(far)), missing = names.filter((n) => !this.stones[n]);
      // At a run, and with something to spare for the light, which has to find its way about.
      if (light.has(s) || !lean || away / 3.2 < 2 * works.takes(missing) + 2) { light.add(s); for (const n of names) wanted.add(n); }
    }
    if (!lean || calm) for (const n of works.names) if (!this.parts.some((q) => q.mesh === n && APART[q.rooms[0]])) wanted.add(n);
    for (const s of light) for (const n of works.needs(s)) wanted.add(n);
    for (const n of wanted) this.want(n);
    if (lean && this.lights.aside.state !== 'cold' && !light.has('aside') && far('chapter') > 14) this.close(['aside', 'walk']);
    if (lean && this.lights.lady.state !== 'cold' && !light.has('lady') && far('ladyBay') > 14) this.close(['lady']);

    // Light, one store at a time, those that show first.
    let burning = false;
    for (const s of [...light].sort((a, b) => Number(stores.has(b)) - Number(stores.has(a)))) {
      const l = this.lights[s];
      if (l.state === 'cold' && (s === 'bay' || s === 'cross' || this.p.run.gatherWalk)) { if (!this.volumes[s]) this.open(s); l.state = 'stone'; }
      if (l.state === 'stone' && works.needs(s).every((n) => this.shells[n])) { l.state = 'air'; this.mark(`${s} stone`); this.map(s, l); }
      if (l.state === 'kindling' && !burning) { burning = true; this.kindle(s, l, k, sun, w, h, hurry && stores.has(s)); }
    }

    // Things: each as fine as it looks from here, and a step finer, so that it need not be made again at once.
    this.lacking = false; let short = false;
    for (const [name, level] of things) { const x = this.held.get(name)!; x.seen = this.count; if (!x.mesh || x.least > level) { this.lacking = true; this.fetch(x, Math.max(0, level - 1)); } }
    if (calm && works.items.length) { const near = (x: Held) => Math.hypot(x.item.at[0] - k.eye[0], x.item.at[1] - k.eye[1]); let n = 0; for (const x of this.held.values()) if (!x.mesh) { short = true; if (x.asking === undefined && n < 6 && (!lean || near(x) < 25)) { n++; this.fetch(x, 1); } } }
    if (this.weight > (lean ? STOCK.lean : STOCK.full)) { const old = [...this.held.values()].filter((x) => x.mesh && !things.has(x.item.name)).sort((a, b) => a.seen - b.seen)[0]; if (old) this.part(old); }

    // The nearest inscription, a few milliseconds of work each.
    let blank = this.pending;
    if (hurry || !burning) for (const eye = eyeOf(k, w / h); (blank = this.pages.some((q) => q.next(eye))); ) { this.lastLook = ''; if (performance.now() - t0 > time) break; }
    this.idle = !this.arrived.length && [...wanted].every((n) => this.stones[n]) && [...light].every((s) => this.lights[s].state === 'lit') && !(this.pending = blank) && !this.glazier.bare && !(short && !lean) && !this.lacking;
  }
  /** For the tools: wait until all of it is made, whether it shows or not. */
  async whole(k: Look, sun: Sun, w: number, h: number) { while (this.building) { this.tend(k, sun, w, h, true); await new Promise((r) => setTimeout(r, 4)); } }
  /** Have the map of the air made for a store, then let it settle into distances. */
  private map(s: Store, l: Light) {
    const { works } = this, fields = s === 'bay' && this.stores > 1 ? (['bay', 'quire'] as const) : ([s] as const);
    Promise.all(fields.map((a) => works.air(a, Object.fromEntries(works.needs(s).map((n) => [n, this.shells[n]]))))).then((made) => {
      if (this.over || this.lights[s] !== l) return;
      this.flood(this.volumes[s]!, made, s === 'bay'); l.state = 'kindling'; l.round = 0; this.mark(`${s} air`);
      const left = STORES.filter((o) => ['cold', 'stone'].includes(this.lights[o].state)).flatMap((o) => works.needs(o)); for (const n of works.needs(s)) if (!left.includes(n)) delete this.shells[n]; // no other store needs these
    }, (e) => { this.failed ??= e; });
  }
  /** Let light find its way round a store before anybody sees it: at once, or a little in each frame. */
  private kindle(s: Store, l: Light, k: Look, sun: Sun, w: number, h: number, hurry: boolean) {
    const share = hurry ? 1 : this.works.lean ? 12 : 6; this.writeFrame(0, k, sun, w / h, [w, h], [w, h], [0, 0]);
    do {
      const enc = this.d.createCommandEncoder(), i = Math.floor(l.round + 1e-6);
      if (!l.round) this.castShadows(enc, sun, all((o) => o === s || (o === 'bay' && s === 'cross') || (o === 'cross' && s === 'bay')));
      this.light(enc, s, share, i <= BOUNCES ? 1 : 1 / (i - BOUNCES + 1), ROUNDS[i]); this.d.queue.submit([enc.finish()]); l.round += 1 / share;
    } while (hurry && l.round < ROUNDS.length - 1e-6);
    if (l.round < ROUNDS.length - 1e-6) return;
    this.rounds[s] = 72; this.lastLook = '';
    if (hurry) { l.state = 'settling'; void this.d.queue.onSubmittedWorkDone().then(() => { l.state = 'lit'; this.mark(`${s} light`); }); } else { l.state = 'lit'; this.mark(`${s} light`); }
  }

  /** Points at which bounced light is gathered. */
  private probes(s: Store): [number, number, number] { const [x, y, z] = PROBES[s]; return [x, y, s === 'bay' ? z * this.stores : z]; }
  /** Finds room for the inscriptions and painted boards. They are drawn later, one after another on the same canvas and the nearest first (`tend`), and are blank until then. */
  private write() {
    const { d } = this, { letterings, boards } = this.furniture, use = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT, page = document.createElement('canvas'), panel = document.createElement('canvas');
    [page.width, page.height] = PAGE; panel.width = panel.height = PANEL;
    for (const c of [page, panel]) c.getContext('2d', { willReadFrequently: false });
    const small = document.createElement('canvas'), held: [number, number] = this.works.lean ? [PAGE[0] / 2, PAGE[1] / 2] : PAGE; [small.width, small.height] = held;
    const { lean } = this.works, room = (all: number, most: number) => Math.min(most, Math.max(2, all)), rows = room(letterings.length, lean ? HELD.lean : HELD.full), sets = room(boards.length, lean ? HELD.lean : HELD.full);
    this.lettering = d.createTexture({ size: [...held, rows], mipLevelCount: 9, format: 'r8unorm', usage: use });
    this.painting = d.createTexture({ size: [PANEL, PANEL, sets], mipLevelCount: 8, format: 'rgba8unorm-srgb', usage: use });
    this.pages = [new Pages(rows, this.furniture.written, (i, slot) => { drawLettering(page, letterings[i]); if (lean) small.getContext('2d')!.drawImage(page, 0, 0, ...held); d.queue.copyExternalImageToTexture({ source: lean ? small : page }, { texture: this.lettering, origin: [0, 0, slot] }, held); this.shrink(this.lettering, slot, 9, 'shrinkLetters'); }),
      new Pages(sets, this.furniture.hung, (i, slot) => { const board = boards[i]; if (board.kind === 'fresco' || board.kind === 'brass' || board.kind === 'gilt') { this.fresco(i, slot, board.kind === 'brass' ? [255, 0, 0, 255] : board.kind === 'gilt' ? [...GOLD, 255] : [...LIME, 255]); return; } drawBoard(panel, board); d.queue.copyExternalImageToTexture({ source: panel }, { texture: this.painting, origin: [0, 0, slot] }, [PANEL, PANEL]); this.shrink(this.painting, slot, 8); })];
  }
  /** A piece of a mural or a brass is drawn by a mason, and is bare plaster or stone until it comes. By then the visitor may have gone elsewhere, and its place been given away. */
  private fresco(i: number, slot: number, blank: number[]) {
    const put = (data: Uint8Array<ArrayBuffer>) => { this.d.queue.writeTexture({ texture: this.painting, origin: [0, 0, slot] }, data, { bytesPerRow: PANEL * 4 }, [PANEL, PANEL]); this.shrink(this.painting, slot, 8); this.lastLook = ''; }, bare = new Uint8Array(PANEL * PANEL * 4); for (let o = 0; o < bare.length; o++) bare[o] = blank[o & 3]; put(bare); this.drying++;
    this.works.fresco(i).then((data) => { if (!this.over && this.pages[1].slots[i] === slot) put(data); }, (e) => console.error(`A wall could not be painted: ${(e as Error).message}`)).finally(() => { this.drying--; });
  }
  /** The stations take a second or two to paint, so they are done to one side and hung as they are ready. */
  private commission() {
    const { d } = this, c = orderOf(this.plan), wide = this.works.lean ? 384 : 768, size: [number, number] = [wide, Math.round(wide / c.aspect) + Math.round(wide * c.plate.tall)], levels = Math.floor(Math.log2(Math.min(...size))) - 1;
    this.stations = d.createTexture({ size: [...size, 14], mipLevelCount: levels, format: 'rgba8unorm-srgb', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
    // Until its picture comes, each shows a bare primed board. An empty texture is black, like a hole in the wall.
    const enc = d.createCommandEncoder(); for (let n = 0; n < 14; n++) for (let k = 0; k < levels; k++) enc.beginRenderPass({ colorAttachments: [{ view: this.stations.createView({ dimension: '2d', baseArrayLayer: n, arrayLayerCount: 1, baseMipLevel: k, mipLevelCount: 1 }), loadOp: 'clear', storeOp: 'store', clearValue: [0.3, 0.255, 0.19, 0.5] }] }).end();
    d.queue.submit([enc.finish()]);
    this.callOff = studio(c, wide, ({ n, w, h, data }) => { d.queue.writeTexture({ texture: this.stations, origin: [0, 0, n] }, data, { bytesPerRow: w * 4 }, [w, h]); this.shrink(this.stations, n, levels); this.wet--; this.lastLook = ''; }, (e, n) => { this.wet--; console.error(`Station ${n + 1} could not be painted: ${(e as Error).message}`); }, this.works.lean ? { hands: 2 } : {});
  }
  private load({ vertices, index }: { vertices: ArrayBuffer; index: Uint32Array<ArrayBuffer> }): Loaded { return { vertices: this.buffer(vertices, GPUBufferUsage.VERTEX), index: this.buffer(index, GPUBufferUsage.INDEX), count: index.length }; }
  private buffer(data: ArrayBuffer | Uint32Array<ArrayBuffer>, usage: number) { const g = this.d.createBuffer({ size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST }); this.d.queue.writeBuffer(g, 0, data); return g; }
  /** Turn marked voxels into distances. More than one field goes into the same volume, one above the other. */
  private flood(volume: GPUTexture, fields: Voxels[], wraps: boolean) {
    const { d, l, p } = this, [{ dims }] = fields, S = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST;
    fields.forEach((v, layer) => {
      const n = v.cells.byteLength, cells = d.createBuffer({ size: n, usage: S }), two = [0, 1].map(() => d.createBuffer({ size: n, usage: S })), temp: GPUBuffer[] = [cells, ...two];
      d.queue.writeBuffer(cells, 0, v.cells);
      const enc = d.createCommandEncoder(), pass = enc.beginComputePass(), groups = v.dims.map((x) => Math.ceil(x / 4)) as [number, number, number];
      let from = 0;
      const run = (pipe: GPUComputePipeline, step: number) => {
        const job = d.createBuffer({ size: 48, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }), raw = new ArrayBuffer(48);
        new Uint32Array(raw).set([...v.dims, step]); new Float32Array(raw).set([...v.voxel, wraps ? 1 : 0, ...this.plan.stone, layer * dims[2]], 4); d.queue.writeBuffer(job, 0, raw); temp.push(job);
        pass.setPipeline(pipe); pass.setBindGroup(0, d.createBindGroup({ layout: l.flood, entries: [job, cells, two[from], two[1 - from]].map((buffer, binding): GPUBindGroupEntry => ({ binding, resource: { buffer } })).concat([{ binding: 4, resource: volume.createView() }]) }));
        pass.dispatchWorkgroups(...groups); from = 1 - from;
      };
      run(p.run.start!, 0);
      for (const step of [128, 64, 32, 16, 8, 4, 2, 1, 1]) run(p.run.spread!, step);
      run(p.run.finish!, 0);
      pass.end(); d.queue.submit([enc.finish()]);
      temp.forEach((b) => b.destroy());
    });
  }
  private shrink(t: GPUTexture, layer: number, levels: number, name: Pipes = 'shrink') {
    const { d, l, p } = this, enc = d.createCommandEncoder(), soft = d.createSampler({ magFilter: 'linear', minFilter: 'linear' }), view = (k: number) => t.createView({ dimension: '2d', baseArrayLayer: layer, arrayLayerCount: 1, baseMipLevel: k, mipLevelCount: 1 });
    for (let k = 1; k < levels; k++) {
      const pass = enc.beginRenderPass({ colorAttachments: [{ view: view(k), loadOp: 'clear', storeOp: 'store' }] });
      pass.setPipeline(p.draw[name]!); pass.setBindGroup(0, d.createBindGroup({ layout: l.shrink, entries: [{ binding: 1, resource: view(k - 1) }, { binding: 2, resource: soft }] })); pass.draw(3); pass.end();
    }
    d.queue.submit([enc.finish()]);
  }

  /** Textures the size of the picture (`films`), and of what is shaded in each frame (`inner`). */
  private resize(w: number, h: number) {
    const cap = Math.min(1, Math.sqrt(this.moving / (w * h))), size = (k: number): [number, number] => [Math.max(2, Math.ceil(w * k)), Math.max(2, Math.ceil(h * k))], inner = size(this.share * cap), screen = `${w},${h},${cap.toFixed(3)},`, sizes = screen + inner.join();
    if (this.sizes === sizes) return;
    const { d, l } = this, A = GPUTextureUsage.RENDER_ATTACHMENT, T = GPUTextureUsage.TEXTURE_BINDING, make = ([w, h]: [number, number], format: GPUTextureFormat, usage: number, k = 1) => d.createTexture({ size: [Math.max(1, Math.ceil(w / k)), Math.max(1, Math.ceil(h / k))], format, usage });
    if (!this.sizes.startsWith(screen)) {
      for (const f of this.films) dropFilm(f);
      this.films = (cap < 1 ? [size(cap), size(1)] : [size(1)]).map((size) => {
        const pair = (format: GPUTextureFormat, k = 1) => [0, 1].map(() => make(size, format, A | T, k));
        return { size, seen: pair(HDR), far: pair('r32float'), air: pair(HDR, 2), whole: make(size, HDR, A | T), bloom: [...Array.from({ length: 6 }, (_, i) => make(size, HDR, A | T | GPUTextureUsage.COPY_SRC, 2 ** (i + 1))), ...Array.from({ length: 5 }, (_, i) => make(size, HDR, A | T, 2 ** (i + 1)))] };
      });
      this.last = undefined; this.accumulated = 0; this.lastFilm = 0;
    }
    this.sizes = sizes; this.inner = inner;
    for (const t of Object.values(this.t)) t.destroy();
    const pool = this.furniture.pool ? 1 : 8;
    this.t = { one: make(inner, HDR, A | T), depth: make(inner, DEPTH, A | T), dust: make(inner, HDR, A | T, 2), mirror: make(inner, HDR, A | T, 2), mirrorDepth: make(inner, DEPTH, A, 2), pool: make(inner, HDR, A | T, pool), poolDepth: make(inner, DEPTH, A, pool) };
    const { one, depth, dust } = this.t, group = (picture: GPUTexture, before: GPUTexture, air = dust, far = this.films[0].far[0]) => d.createBindGroup({ layout: l.post, entries: [{ binding: 0, resource: picture.createView() }, { binding: 1, resource: depth.createView() }, { binding: 2, resource: air.createView() }, { binding: 3, resource: before.createView() }, { binding: 4, resource: { buffer: this.filmSettings } }, { binding: 5, resource: far.createView() }] });
    this.post = { haze: group(one, one, one) };
    this.films.forEach((f, i) => {
      // Two copies of whatever is remembered take turns: one is read while the other is written. The one read may belong to the other film.
      for (const n of [0, 1]) { this.post[`resolve from ${i}${n}`] = group(one, f.seen[n], dust, f.far[n]); this.post[`settle from ${i}${n}`] = group(one, f.air[n]); this.post[`gatherUp${i}${n}`] = group(f.seen[n], one, f.air[n], f.far[n]); }
      this.post[`half${i}`] = group(f.whole, one); this.post[`show${i}`] = group(f.whole, f.bloom[6]);
      for (let k = 1; k < 6; k++) this.post[`down${i}${k}`] = group(f.bloom[k - 1], one);
      for (let k = 4; k >= 0; k--) this.post[`up${i}${k}`] = group(f.bloom[k], k === 4 ? f.bloom[5] : f.bloom[7 + k]);
    });
    // While a mirror is being drawn it cannot be read, so something else is bound in its place.
    const room = (mirror: GPUTexture, pool: GPUTexture, pictures = this.painting) => d.createBindGroup({ layout: l.room, entries: [mirror, this.lettering, pool, pictures].map((t, binding) => ({ binding, resource: t.createView({ dimension: binding % 2 ? '2d-array' : '2d' }) })) });
    this.post.room = room(this.t.mirror, this.t.pool); this.post.roomR = room(one, one); this.post.hung = room(this.t.mirror, this.t.pool, this.stations); this.post.hungR = room(one, one, this.stations);
  }

  /** Where a point falls on the screen: 0..1 each way, with its distance; undefined if behind. */
  onScreen(k: Look, aspect: number, p: V3) {
    const b = eyeOf(k, aspect), v = p.map((x, i) => x - k.eye[i]), at = (a: V3) => v[0] * a[0] + v[1] * a[1] + v[2] * a[2], z = -at(b.back), t = Math.tan(k.fov / 2);
    return { z, x: at(b.right) / (Math.max(z, 1e-3) * t * aspect), y: at(b.up) / (Math.max(z, 1e-3) * t) };
  }
  /** The matrix of a shadow map for some pieces of the building: straight along the sun, and just large enough. */
  private aimWide(sun: V3, parts: number[], /** Leave out what is higher. */ top = Infinity): number[] {
    const l = Math.hypot(sun[0], sun[1]), r: V3 = [-sun[1] / l, sun[0] / l, 0], u: V3 = [-r[1] * sun[2], r[0] * sun[2], r[1] * sun[0] - r[0] * sun[1]], corners = parts.flatMap((i) => { const [lo, hi] = this.parts[i].box; return Array.from({ length: 8 }, (_, k): V3 => [k & 1 ? hi[0] : lo[0], k & 2 ? hi[1] : lo[1], Math.min(top, k & 4 ? hi[2] : lo[2])]); }), size: number[] = [];
    return [r, u, sun].flatMap((a) => { const d = corners.map((c) => c[0] * a[0] + c[1] * a[1] + c[2] * a[2]), lo = Math.min(...d) - 0.5, s = Math.max(...d) + 0.5 - lo; size.push(s); return [a[0] / s, a[1] / s, a[2] / s, -lo / s]; }).concat(size, 0);
  }
  /**
   * Takes a point to the screen. Depth runs from 1 at the eye to 0 far away, which keeps it exact down the whole nave. The shift is in halves of the screen.
   * `floor` is for a mirrored room, seen from under the floor: whatever is below that height falls outside the depths that are drawn. That keeps `discard` out of the
   * shaders, with which many chips would have to shade what is hidden. The picture then runs from right to left, so that triangles are still wound the usual way.
   */
  private matrix(eye: V3, r: V3, u: V3, z: V3, tx: number, ty: number, jx = 0, jy = 0, floor?: number): number[] {
    const dot = (a: V3) => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2], row = (a: V3, s: number, j: number) => [a[0] * s - z[0] * j, a[1] * s - z[1] * j, a[2] * s - z[2] * j, -dot(a) * s + dot(z) * j], under = floor !== undefined, X = row(r, (under ? -1 : 1) / tx, under ? -jx : jx), Y = row(u, 1 / ty, jy), k = 0.95 / Math.hypot(1, tx, ty);
    return [0, 1, 2, 3].flatMap((i) => { const w = i === 3 ? dot(z) : -z[i]; return [X[i], Y[i], under ? w - (i === 2 ? k : i === 3 ? -k * floor : 0) : i === 3 ? 0.05 : 0, w]; });
  }
  /** `film` is the size of the picture, `inner` of what is shaded, and `jitter` how far to shift it, in its own pixels. */
  private writeFrame(which: number, k: Look, sun: Sun, aspect: number, film: [number, number], inner: [number, number], jitter: [number, number]) {
    const { plan, grids } = this, key = sun.dir.join(); if (key !== this.aimedFor) { this.aimedFor = key; this.aims = all((s) => (s === 'bay' ? [] : this.aimWide(sun.dir, this.casters[s], s === 'walk' ? plan.cross.tower.ridge + 11 : Infinity))); }
    const [over, slope] = overRoof(plan.cloister), v = grids.bay, x = grids.cross, y = grids.walk, g0 = plan.cloister, h = plan.chapter, c = plan.cross, m = which ? -1 : 1, plane = which === 2 ? this.furniture.pool!.at[2] : 0, b = eyeOf(k, aspect), flip = (a: V3): V3 => [a[0], a[1], a[2] * m], eye: V3 = which ? [k.eye[0], k.eye[1], 2 * plane - k.eye[2]] : k.eye, r = flip(b.right), u = flip(b.up), z = flip(b.back), ty = Math.tan(k.fov / 2), tx = ty * aspect, f = new Float32Array(FRAME / 4);
    f.set(this.matrix(eye, r, u, z, tx, ty, (jitter[0] / inner[0]) * 2, (jitter[1] / inner[1]) * 2, which === 1 ? -0.4 : which ? plane + 0.004 : undefined));
    const s = sun.dir, ky = s[1] / s[0], kz = s[2] / s[0], arms = [plan, plan.arms.quire, plan.arms.crossing].map((q) => panesOf(q)), g = arms[0], { pictures } = this.furniture, names = ['nave', 'quire', 'crossing'] as const, gable = this.gables.south, sisters = this.gables.north;
    f.set([...eye, (2 * ty) / film[1], ...r, tx, ...u, ty, ...z, this.count, ...s, plan.bay, ...sun.colour, (this.count * 0.61803) % 1, ky, kz, -13 * kz - 1, 13 * kz + plan.tall + 1], 16);
    const head = [g.aisle.x, g.clerestory.x, plan.strings[1] + 0.3, plan.warmth, ...arms.flatMap(({ aisle: a }) => [a.a, a.z0, a.z1, 0]), ...arms.flatMap(({ clerestory: a }, i) => [a.a, a.z0, a.z1, pictures.upper[names[i]]]), ...v.lo, plan.strings[1] + 0.12, ...v.size, 0.8, (-plan.reach - 0.5) * plan.bay, eastEnd(plan), plan.limewash, plan.painted, plane, inner[0] / film[0], -plan.reach, this.time, ...plan.stone, plan.floor, which ? 1 : 0, sun.day, ...inner,
      c.y, c.half, c.ends[1], c.gable + END_DEPTH, c.glass, g.clerestory.x, c.tower.glass, c.tower.base, c.tower.up, c.tower.apart, c.ends.length - 2, c.quire, ...sisters.picture, pictures.sisters, ...gable.picture, pictures.gable,
      -x.size[0], -c.half - 2.7, x.lo[2], 0, 2 * x.size[0], 2 * c.half + 5.4, x.size[2], 0, ...x.size, this.stores, ...this.aims.cross];
    /** A room with a store to itself: where that is, and `other`, a picture for every second window. */
    const apart = (s: 'aside' | 'lady', [ax, ay]: [number, number], other: number, house: number[], pane: number[], nook: number[]) => { const { lo, size } = grids[s]; return [lo[0] + ax, lo[1] + ay, lo[2], other, ...size, 0, ...this.aims[s], ...house, ...pane, ...nook]; }, e = plan.lady, panes = ladyPanes(e), aside = h.hall ? apart('aside', [h.x, h.y], pictures.beside, [h.x, h.y, h.hall.half + h.hall.deep, h.wall], [...ladyPanes(h.hall).side, pictures.chapter], [2, h.x - h.wall, h.hall.bay, h.x + h.wall + h.hall.deep, ...ladyPanes(h.hall).east, pictures.head])
      : apart('aside', [h.x, h.y], h.sides, [h.x, h.y, h.glass, h.wall], [...chapterPane(h), pictures.chapter], Array(8).fill(0));
    f.set([...head, ...aside,
      y.lo[0] + g0.x, y.lo[1] + g0.y, y.lo[2], over, ...y.size, slope, ...this.aims.walk, g0.x, g0.y, g0.half - g0.thick, ['cross', 'well', 'maze'].indexOf(plan.history.cloister.garth), ...this.glazier.numbers, sun.hour, sun.moon, ...dialOf(plan), ...this.fixed], 44); const from = 44 + head.length;
    this.pages.forEach(({ slots }, i) => new Uint8Array(f.buffer).set(slots, FRAME - (2 - i) * PAGES));
    this.d.queue.writeBuffer(this.frames[which], 0, f);
    if (this.volumes.lady) { f.set(apart('lady', [e.x, e.y], pictures.lady.sides[1], [e.x, e.y + e.long / 2, e.half + e.deep, e.half], [...panes.side, pictures.lady.sides[0]], [1, e.y, e.bay, e.y + e.long + e.deep, ...panes.east, pictures.lady.east]), from); this.d.queue.writeBuffer(this.ladyFrames[which], 0, f); }
  }

  /** What never changes in a frame: where each piece stands, and what is in each bay. */
  private standing?: number[]; private get fixed(): number[] { return (this.standing ??= [...packPavement(pavementOf(this.plan)), ...packTraces(tracesOf(this.plan)), ...Array.from({ length: PLACES }, (_, i) => { const q = this.parts[i]; return q ? [...turned(q.quarters), ...q.at] : [1, 0, 0, 0]; }).flat(),
      ...this.furniture.bays.flatMap((b) => [...[0, 1].flatMap((i) => { const q = b.boxes[i]; return q ? [...q.lo, 0, ...q.hi, 0] : [0, 0, -60, 0, 0, 0, -59, 0]; }), ...(b.ledger ? [b.ledger.x, b.ledger.y, b.ledger.half, b.ledger.layer] : [0, 0, 0, -1]), ...(b.candles ? [...b.candles.at, b.candles.strength] : [0, 0, 0, 0]), ...b.windows, b.ledger?.wear ?? 0, 0])]); }

  private frameGroup(which: number, apart?: Apart) { return apart ? this.apartGroups[apart]![this.side[apart]][which] : this.groups[this.side.bay][this.side.cross][which]; }
  /** Let light bounce, in one of the stores: a round that covers 1/`share` of the points. */
  private light(enc: GPUCommandEncoder, store: Store, share: number, blend: number, rays = 64) {
    const raw = new ArrayBuffer(48), dims = this.probes(store); new Uint32Array(raw).set([...dims, this.turns[store]++]); this.phase++; new Float32Array(raw)[4] = blend; new Uint32Array(raw)[5] = share; new Float32Array(raw).set([(this.phase * 0.7548) % 1, (this.phase * 0.5698) % 1], 6); new Uint32Array(raw)[8] = STORES.indexOf(store); new Uint32Array(raw)[9] = rays;
    this.d.queue.writeBuffer(this.probeJobs[store], 0, raw);
    const pass = enc.beginComputePass();
    pass.setPipeline(this.p.run[store === 'walk' ? 'gatherWalk' : store === 'aside' || store === 'lady' ? 'gatherAside' : 'gather']!); pass.setBindGroup(0, this.frameGroup(0, store === 'walk' || store === 'aside' || store === 'lady' ? store : undefined)); pass.setBindGroup(1, this.probeGroups[store]![1 - this.side[store]]);
    pass.dispatchWorkgroups(...(dims.map((n) => Math.ceil(n / 4)) as V3)); pass.end();
    this.side[store] = 1 - this.side[store];
  }

  /** Redraw the shadow maps for which the sun has moved or more has been built. Those that do not show can wait until the sun stops. */
  private castShadows(enc: GPUCommandEncoder, sun: Sun, shows: Record<Store, boolean>) {
    const key = sun.dir.join(), moved = key !== this.sunFor, into = (map: GPUTexture, name: Pipes, draw: (put: (m: Loaded, count: number, first: number, level?: Piece) => void, pass: GPURenderPassEncoder) => void, buffer = this.frames[0]) => {
      const pass = enc.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: map.createView(), depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 0 } });
      pass.setPipeline(this.p.draw[name]!); pass.setBindGroup(0, this.d.createBindGroup({ layout: this.l.only, entries: [{ binding: 0, resource: { buffer } }] }));
      draw((m, count, first, level = { first: 0, count: m.count }) => { if (!level.count) return; pass.setVertexBuffer(0, m.vertices); pass.setIndexBuffer(m.index, 'uint32'); pass.drawIndexed(level.count, count, level.first, 0, first); }, pass);
      pass.end();
    };
    this.sunFor = key; const due = (s: Store) => { if (!this.maps[s] || this.castFor[s] === key || !(shows[s] || !moved)) return false; this.castFor[s] = key; return true; };
    if (due('bay')) into(this.maps.bay!, 'shadow', (put, pass) => { (['bay', 'quire'] as const).slice(0, this.stores).forEach((n, i) => { const m = this.stones[n], roof = this.roofs[n]; pass.setViewport(0, i * SHADOW[1], ...SHADOW, 0, 1); if (m) put(m, 13, 0, m.levels[1]); if (roof) put(roof, 13, 0); }); });
    for (const [s, name] of [['cross', 'wide'], ['aside', 'wideAside'], ['lady', 'wideAside'], ['walk', 'wideWalk']] as const) if (this.p.draw[name] && due(s)) into(this.maps[s]!, name, (put) => { for (const i of this.casters[s]) { const { mesh } = this.parts[i], m = this.stones[mesh], roof = this.roofs[mesh]; if (m) put(m, 1, i, m.levels[2]); if (roof) put(roof, 1, i); } }, (s === 'lady' ? this.ladyFrames : this.frames)[0]);
    return moved;
  }

  /** Draw a frame. Each adds to what earlier ones have shown, so the picture keeps getting cleaner, even while walking. */
  draw(target: GPUTexture, k: Look, sun: Sun) {
    const { d, p } = this, { width: w, height: h } = target, aspect = w / h, { lean } = this.works;
    this.resize(w, h);
    const { inner } = this, bright = sun.dir.join(), here = JSON.stringify([k, bright]);
    if (here !== this.lastLook) { this.accumulated = 0; this.lastLook = here; }
    const still = this.accumulated, halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r - 0.5; };
    this.count++;
    const roll = this.accumulated > 1 ? this.films.length - 1 : 0, film = this.films[roll], held = roll === this.lastFilm ? still : 0; // a film of another size has to be fitted to this one, as after a move
    const turn = (this.count % 1024) + 1, jitter: [number, number] = [halton(turn, 2), halton(turn, 3)];
    for (const which of this.furniture.pool ? [0, 1, 2] : [0, 1]) this.writeFrame(which, k, sun, aspect, film.size, inner, jitter);
    const eye: Eye = eyeOf(k, aspect), b = eye, { plan, parts } = this, sight = new Sight(eye, plan, undefined, this.showAll), dark = (['chapter', 'walk', 'outside', 'lady'] as const).filter((room) => !this.opened(room)); sight.shut(dark);
    this.glazier.tend(this.sheets, eye, (2 * eye.tanY) / h, (o) => sight.sees(parts[o].rooms, parts[o].box));
    const enc = d.createCommandEncoder(), crossing = sight.rooms.crossing.length > 0, house = sight.rooms.chapter.length > 0, walk = sight.rooms.walk.length > 0, lady = sight.rooms.lady.length > 0, moved = this.castShadows(enc, sun, { bay: true, cross: crossing || sight.rooms.quire.length > 0, aside: house, walk, lady });
    // Bounced light is gathered only where it shows, one store at a time, and only until it has settled after the sun moved.
    if (sun.dir.join() !== this.litFor) { this.litFor = sun.dir.join(); const from = this.last ? 0 : 100; this.rounds = all(() => from); } // `kindle` has done most of it for the first frame
    { const aisled = sight.rooms.nave.length + sight.rooms.quire.length > 0, wanted = STORES.filter((s) => ({ cross: crossing, bay: aisled, aside: house, walk, lady }[s]) && this.lights[s].state === 'lit' && this.rounds[s] < LONG).sort((x, y) => this.rounds[x] - this.rounds[y])[0]; this.brightening = !!wanted && this.rounds[wanted] < 90; if (this.brightening) this.accumulated = 0; if (wanted) {
      // Quickly at first, to be rid of the light from where the sun was, then averaging to be rid of the mottling.
      const share = moved ? 2 : still > 3 ? 3 : 8, over = this.rounds[wanted] / 8; this.rounds[wanted] += 8 / share; this.light(enc, wanted, share * (lean ? 2 : 1), // faster while nothing moves, and there is time to spare
        moved ? 0.35 : over < 3 ? 0.6 : over < 8 ? 0.3 : 1 / (over - 4));
    } }
    const scale = (Math.tan(k.fov / 2) * 2) / h, ball = (c: V3, r: number): [V3, V3] => [c.map((x) => x - r) as V3, c.map((x) => x + r) as V3];
    this.carvings.update((c) => { const { rooms } = parts[c.part]; return { mm: Math.max(0.4, Math.hypot(c.at[0] - k.eye[0], c.at[1] - k.eye[1], c.at[2] - k.eye[2]) - 0.3) * scale, seen: sight.sees(rooms, ball(c.at, 0.5)), near: rooms.some((r) => sight.rooms[r].length) }; });
    const far = (c: { at: V3 }) => Math.hypot(c.at[0] - k.eye[0], c.at[1] - k.eye[1]), tidy = this.carvings.cut(enc, (this.count < 30 ? 6e6 : 2.5e6) / (lean ? 3 : 1)), near = this.carvings.all.sort((x, y) => far(x) - far(y));

    // How plain each piece may be: its error must stay under a pixel.
    const plain = (near: number, slack: number, errors = lean ? LEAN : ERRORS) => plainest(errors, near, scale, slack);
    const inView = (s: Sight, mirror?: number) => parts.flatMap((q, i) => ((mirror === undefined || APART[q.rooms[0]] !== 'walk') && this.stones[q.mesh] && s.sees(q.rooms, q.box) ? [{ i, q, near: apart(mirror === undefined ? k.eye : [k.eye[0], k.eye[1], 2 * mirror - k.eye[2]], q.box) }] : [])).sort((x, y) => x.near - y.near);
    // Reflections are drawn only where the floor and the table of water show.
    const { pool } = this.furniture, c = plan.cross, { x: hx, y: hy, wall, hall } = plan.chapter, across = hall?.half ?? wall, n0 = plan.lady, away = (sight.inside || sight.inWalk || sight.inLady) && !this.showAll, church = onLevel(eye, [-c.gable, -(plan.reach + 0.5) * plan.bay], [c.gable, eastEnd(plan)], 0), floors = [...(away ? [...sight.rooms.crossing, ...sight.rooms.quire, ...sight.rooms.nave].map((r) => church && meet(r, church)) : [church]), house ? onLevel(eye, [c.gable, hy - across], [hx + wall, hy + across], 0) : undefined, lady ? onLevel(eye, [n0.x - n0.half, eastEnd(plan)], [n0.x + n0.half, n0.y + n0.long], 0) : undefined].filter((r) => r), level = [undefined, floors.length ? floors.reduce((a, b) => [Math.min(a![0], b![0]), Math.min(a![1], b![1]), Math.max(a![2], b![2]), Math.max(a![3], b![3])]) : undefined, pool && k.eye[2] > pool.at[2] && sight.sees(['nave'], ball(pool.at, pool.long + 0.3)) ? onLevel(eye, [pool.at[0] - 0.45, pool.at[1] - pool.long], [pool.at[0] + 0.45, pool.at[1] + pool.long], pool.at[2]) : undefined];

    /** 0: the room itself. 1: upside down, for the floor. 2: the same, for the table of water. */
    const scene = (which: 0 | 1 | 2) => {
      const mirrored = which > 0, plane = which === 2 ? pool!.at[2] : 0, eyes = mirrored ? new Sight(eye, plan, plane, this.showAll, level[which]) : sight; if (mirrored) eyes.shut(dark); const shown = inView(eyes, mirrored ? plane : undefined), pass = enc.beginRenderPass({
        colorAttachments: [mirrored ? { view: (which === 1 ? this.t.mirror : this.t.pool).createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] } : { view: this.t.one.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }],
        depthStencilAttachment: { view: (which === 1 ? this.t.mirrorDepth : which ? this.t.poolDepth : this.t.depth).createView(), depthLoadOp: 'clear', depthStoreOp: mirrored ? 'discard' : 'store', depthClearValue: 0 },
      });
      if (mirrored) { const r = level[which]!, { width: a, height: b } = which === 1 ? this.t.mirror : this.t.pool, x = Math.floor(((1 - r[2]) / 2) * a), y = Math.floor(((1 - r[3]) / 2) * b); pass.setScissorRect(x, y, Math.min(a, Math.ceil(((1 - r[0]) / 2) * a)) - x, Math.min(b, Math.ceil(((1 - r[1]) / 2) * b)) - y); }
      // Things far from the crossing are drawn without the part of the shader that deals with it.
      let set = '', held: Apart | undefined; const use = (name: string, box: [V3, V3], rooms: Room[]) => { const apart = APART[rooms[0]], plainer = `${name}${apart === 'walk' ? 'Walk' : apart ? 'Aside' : this.showAll ? '' : farFromCrossing(plan, sun.dir, box)}` as Pipes, want = p.draw[plainer] ? plainer : (name as Pipes); if (want !== set) pass.setPipeline(p.draw[want]!); if (apart !== held) pass.setBindGroup(0, this.frameGroup(which, apart)); set = want; held = apart; };
      const stones = (name: Pipes) => { let n = 0; for (const { i, q, pieces } of picked) { use(name, q.box, q.rooms); const m = this.stones[q.mesh]!; pass.setVertexBuffer(0, m.vertices); pass.setIndexBuffer(m.index, 'uint32'); for (const p of pieces) { if (p.count) pass.drawIndexed(p.count, 1, p.first, 0, i); n += p.count / 3; } } return n; };
      const panes = () => { pass.setVertexBuffer(0, this.panes.vertices); pass.setIndexBuffer(this.panes.index, 'uint32'); for (const r of this.paneRuns) if (eyes.sees(r.rooms, r.box)) { use('glass', r.box, r.rooms); pass.drawIndexed(r.levels[0].count, 1, r.levels[0].first, 0, HERE); } };
      /** Things too small or too far away to cover a pixel or two are left out. */
      const things = (name: Pipes, pictured: boolean) => { let n = 0; for (const { item, mesh: m } of items) if (!item.pictured === !pictured) { use(name, m!.box, item.rooms); pass.setVertexBuffer(0, m!.vertices); pass.setIndexBuffer(m!.index, 'uint32'); const l = m!.levels[plain(apart(from, m!.box), slack, FINE)]; if (l.count) pass.drawIndexed(l.count, 1, l.first, 0, HERE); n += l.count / 3; } return n; };
      const from: V3 = mirrored ? [k.eye[0], k.eye[1], 2 * plane - k.eye[2]] : k.eye, slack = this.slack * (which === 1 ? 5 : 1);
      const items = [...this.held.values()].filter(({ item, mesh: m }) => m && item.reach > apart(from, m.box) * scale * (mirrored ? 4 : 1) && eyes.sees(item.rooms, m.box));
      // Each block of stone as plainly as its own distance allows. Neighbours in the index go in one draw.
      const picked = shown.map(({ i, q, near }) => {
        const { levels, blocks } = this.stones[q.mesh]!, least = plain(near, slack);
        if (least > 2) return { i, q, pieces: [levels[least]] };
        const pieces: Piece[] = [], [cos, sin] = turned(q.quarters);
        for (const b of blocks) {
          const [a, c] = b.box.map((v): V3 => [cos * v[0] - sin * v[1] + q.at[0], sin * v[0] + cos * v[1] + q.at[1], v[2]]), box: [V3, V3] = [[Math.min(a[0], c[0]), Math.min(a[1], c[1]), a[2]], [Math.max(a[0], c[0]), Math.max(a[1], c[1]), c[2]]];
          if (!this.showAll && !eyes.sees(q.rooms, box)) continue;
          const p = b.levels[plain(apart(from, box), slack)], last = pieces.at(-1);
          if (last && last.first + last.count === p.first) last.count += p.count; else pieces.push({ ...p });
        }
        return { i, q, pieces };
      });
      pass.setBindGroup(0, this.frameGroup(which));
      if (!mirrored) { if (this.depthFirst) { things('first', false); things('first', true); stones('first'); } this.drawn.parts = shown.length; this.drawn.carvings = 0; }
      for (const c of near) {
        if ((mirrored && (parts[c.part].kind === 'walk' || far(c) > 4 * plan.bay || k.pitch > 0.5)) || !eyes.sees(parts[c.part].rooms, ball(c.at, 0.5))) continue;
        if (!mirrored) this.drawn.carvings++;
        use('carved', ball(c.at, 0.5), parts[c.part].rooms); pass.setBindGroup(1, c.bind!); pass.setVertexBuffer(0, c.made!.vertices); pass.setIndexBuffer(c.made!.index, 'uint32'); if (c.made!.count === undefined) pass.drawIndexedIndirect(c.made!.draw, 0); else pass.drawIndexed(c.made!.count);
      }
      pass.setBindGroup(1, mirrored ? this.post.hungR : this.post.hung); const hung = things('stone', true);
      pass.setBindGroup(1, mirrored ? this.post.roomR : this.post.room);
      const stood = things('stone', false), stone = stones('stone'); if (!mirrored) { this.drawn.furnishings = hung + stood; this.drawn.triangles = stone; } panes();
      pass.end();
    };
    if (level[1]) scene(1);
    if (level[2]) scene(2);
    scene(0);

    const flat = (name: Pipes, group: GPUBindGroup, ...to: GPUTexture[]) => { const pass = enc.beginRenderPass({ colorAttachments: to.map((t) => ({ view: t.createView(), loadOp: 'clear', storeOp: 'store' })) }); pass.setPipeline(p.draw[name]!); pass.setBindGroup(0, this.frameGroup(0, name === 'hazeWalk' ? 'walk' : name === 'hazeAside' ? (sight.inLady ? 'lady' : 'aside') : undefined)); pass.setBindGroup(1, group); pass.draw(3); pass.end(); };
    // How much to trust what was seen before: less when the light changes or a carving has just been cut finer.
    const n = this.count % 2, from = `from ${this.lastFilm}${1 - n}`, dimmed = bright !== this.lastSun, cut = this.carvings.version !== this.lastVersion, most = !this.last ? 0 : dimmed ? 4 : cut ? 6 : this.brightening ? 8 : still ? 400 : 12;
    const view = this.matrix(k.eye, b.right, b.up, b.back, eye.tanX, eye.tanY);
    d.queue.writeBuffer(this.filmSettings, 0, Float32Array.from([this.exposure, 0.055, most, this.last ? held : 0, jitter[0], -jitter[1], dimmed ? 1 : 0, 0, ...inner, ...film.size, ...(this.last ?? view), ...this.balance, 0]));
    this.last = Float32Array.from(view); this.lastSun = bright; this.lastVersion = this.carvings.version; this.lastFilm = roll;
    this.outdoors = sight.inWalk; flat(sight.inWalk ? 'hazeWalk' : sight.inside || sight.inLady ? 'hazeAside' : 'haze', this.post.haze, this.t.dust);
    flat('resolve', this.post[`resolve ${from}`], film.seen[n], film.far[n]);
    flat('settle', this.post[`settle ${from}`], film.air[n]);
    flat('gatherUp', this.post[`gatherUp${roll}${n}`], film.whole);
    flat('half', this.post[`half${roll}`], film.bloom[0]);
    for (let i = 1; i < 6; i++) flat('half', this.post[`down${roll}${i}`], film.bloom[i]);
    for (let i = 4; i >= 0; i--) flat('widen', this.post[`up${roll}${i}`], film.bloom[6 + i]);
    flat('show', this.post[`show${roll}`], target);
    this.meter(enc, film.bloom[5]);
    if (!this.timing) { this.timing = true; const t = performance.now(); d.queue.onSubmittedWorkDone().then(() => { this.took = performance.now() - t; this.timing = false; }).catch(() => {}); }
    tidy.forEach((f) => f());
    this.accumulated = this.accumulated + 1;
  }
  /** The eye adapts: measure the picture a few times a second, and open or close the exposure. */
  private meter(enc: GPUCommandEncoder, t: GPUTexture) {
    const { width: w, height: h } = t;
    if (this.metering) { this.d.queue.submit([enc.finish()]); return; }
    this.metering = true; const { outdoors } = this;
    const row = Math.ceil((w * 8) / 256) * 256, buffer = this.d.createBuffer({ size: row * h, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
    enc.copyTextureToBuffer({ texture: t }, { buffer, bytesPerRow: row }, [w, h]);
    this.d.queue.submit([enc.finish()]);
    buffer.mapAsync(GPUMapMode.READ).then(() => {
      const half = new Uint16Array(buffer.getMappedRange()), read = (x: number) => { const e = (x >> 10) & 31, m = x & 1023; return e ? 2 ** (e - 15) * (1 + m / 1024) : (2 ** -14 * m) / 1024; };
      // Dark furniture is dark: the eye does not open all the way up for it.
      const dark = 0.045 / this.exposure; let sum = 0, n = 0; const tint = [0, 0, 0];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * row) / 2 + i * 4, rgb = [0, 1, 2].map((q) => read(half[k + q])), l = Math.max(0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2], dark), c = 1 - 0.7 * Math.hypot((i / w - 0.5) * 2, (j / h - 0.5) * 2) / 1.41; sum += Math.log(Math.min(l, outdoors ? 6 : 0.8) + 1e-4) * c; n += c; rgb.forEach((x, q) => { tint[q] += Math.log(x + 1e-4) * c; }); }
      const want = Math.min(40, Math.max(outdoors ? 0.06 : 0.5, (outdoors ? 0.19 : 0.15) / Math.exp(sum / n)));
      if (Number.isFinite(want)) {
        // Warm stone and candles are meant to look warm, so only what goes beyond that is taken for a tint, and only part of it is taken out.
        const at = tint.map((x) => Math.exp((x - sum) / n));
        const g = at.map((x, q) => Math.min(q === 2 ? 1.06 : 1.5, Math.max(0.6, outdoors ? [1.01, 1, 1.03][q] : (WARM[q] / x) ** 0.55))), bright = (0.3 * g[0] * at[0] + 0.59 * g[1] * at[1] + 0.11 * g[2] * at[2]) / (0.3 * at[0] + 0.59 * at[1] + 0.11 * at[2]), ease = this.count < 30 ? 0.7 : Math.min(0.5, 1 - Math.exp((this.metered - performance.now()) / 700));
        this.balance = this.balance.map((x, q) => x + (g[q] / bright - x) * ease) as V3;
        this.adapted = Math.abs(want / this.exposure - 1) < 0.03; this.exposure *= (want / this.exposure) ** (this.count < 30 ? 0.7 : Math.min(0.7, 1 - Math.exp((this.metered - performance.now()) / 280))); this.metered = performance.now(); }
      buffer.destroy(); this.metering = false;
    }).catch(() => { this.metering = false; });
  }
  /** Whether the light that shows has been gathered for long enough to have no blotches. */
  private get calm() { return ![...(this.survey?.stores ?? [])].some((s) => this.lights[s].state === 'lit' && this.rounds[s] < LONG); }
  /** Start averaging afresh. */
  again() { this.accumulated = 0; this.last = undefined; }
  /** Nothing in view still to be cut, the eye used to the light, and enough frames averaged to be free of grain. */
  get settled() { return !this.wet && !this.drying && !this.glazier.busy && !this.lacking && !this.pending && this.calm && this.adapted && this.samples > 15 && !this.carvings.waitingInView; }
  /** Drawing more would change nothing worth seeing. */
  get finished() { return !this.wet && !this.drying && !this.glazier.busy && !this.lacking && this.calm && this.adapted && this.samples > 48 && this.accumulated > 60 && !this.carvings.waiting; }
  /** Whether a candle flame shows large enough, in a picture `h` pixels high, for its movement to be seen. */
  flickers(k: Look, h: number): boolean {
    const b = eyeOf(k, 1), scale = (Math.tan(k.fov / 2) * 2) / h;
    return this.furniture.bays.some(({ candles: c }) => { if (!c) return false; const d = c.at.map((x, i) => x - k.eye[i]), on = (a: V3) => d[0] * a[0] + d[1] * a[1] + d[2] * a[2], away = -on(b.back), half = (scale * h * away) / 2 + 0.4; return away > 0.2 && 0.03 / (away * scale) > 3 && Math.abs(on(b.up)) < half && Math.abs(on(b.right)) < half * 2.4; });
  }
  /** How often each pixel of the picture has been shaded since anything moved. */
  private get samples() { return this.films.length ? this.accumulated * (this.inner[0] / this.films[this.films.length - 1].size[0]) ** 2 : 0; }
  private over = false;
  destroy() {
    this.over = true; this.works.stop(); this.callOff(); this.glazier.destroy(); this.carvings.destroy(); this.arrived = [];
    for (const m of [...Object.values(this.stones), ...Object.values(this.roofs), ...[...this.held.values()].map((h) => h.mesh), this.panes]) { m?.vertices.destroy(); m?.index.destroy(); }
    for (const t of [...Object.values(this.volumes), ...Object.values(this.maps), this.lettering, this.painting, this.stations, ...Object.values(this.bounce).flat(2), ...Object.values(this.t)]) t.destroy();
    for (const f of this.films) dropFilm(f);
    for (const b of [...this.frames, ...this.ladyFrames, ...Object.values(this.probeJobs), this.filmSettings]) b.destroy();
  }
}
const dropFilm = (f: Film) => { for (const t of [...f.seen, ...f.far, ...f.air, f.whole, ...f.bloom]) t.destroy(); };
