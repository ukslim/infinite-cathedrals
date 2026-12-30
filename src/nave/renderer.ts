/** Owns the GPU side of the nave: volumes of light, the shadow map, windows, and the passes that make a frame. */
import type { V3 } from '../capital';
import type { Baker } from '../bake';
import { type Blocks, Builder, type Piece, VERTEX_BYTES } from '../geometry/mesh';
import stoneCode from '../shaders/stone.wgsl?raw';
import lightCode from '../shaders/light.wgsl?raw';
import floodCode from '../shaders/flood.wgsl?raw';
import probeCode from '../shaders/probes.wgsl?raw';
import glassCode from '../shaders/glass.wgsl?raw';
import naveCode from '../shaders/nave.wgsl?raw';
import carvedCode from '../shaders/carved.wgsl?raw';
import postCode from '../shaders/post.wgsl?raw';
import { buildBay, buildEnd, buildNaveEnd, END_DEPTH, gableOf, panesOf, type Bay } from './build';
import { Carvings, type Placed } from './carvings';
import { buildCrossing, buildFree, buildJunction } from './cross';
import { buildAltar } from './altar';
import { buildCentre, buildQuadrant, halfDoorway, shutDoorway } from './chapter';
import { buildCorner, buildGarth, buildSlype, buildWalk, buildWalkPier, shutGate } from './cloister';
import { buildSky, outArm, outBay, outGable, outHouse, outTower, outWest } from './outside';
import { buildOrgan } from './organ';
import { buildScreen } from './screen';
import { buildStallEnd, buildStalls, buildTurned } from './stalls';
import { MAP } from './rose';
import { furnish, type Furniture } from './furnish';
import { studio } from '../stations/studio';
import { NAMES } from './history';
import { overridesOf } from '../overrides';
import { orderOf } from './hang';
import { drawBoard, drawLettering, PAGE, PANEL } from './inscriptions';
import { cellOf, eastEnd, farFromCrossing, layout, PLACES, type MeshName, type Part, type Room } from './layout';
import { planOf, type Plan } from './plan';
import { apart, onLevel, Sight, type Eye } from './sight';
import { bayField, chapterField, crossField, voxelise, walkField, type Piece as Shape, type Voxels } from './voxels';
import { chapterPane, glazing } from './windows';

export interface Look { eye: V3; /** From +y, towards +x. */ yaw: number; pitch: number; /** Upright angle of view. */ fov: number }
export interface Sun { dir: V3; colour: V3; day: number }

/** The average colour of plain stone in daylight here, against its brightness. */
const WARM = [1.25, 0.93, 0.67];
const HDR: GPUTextureFormat = 'rgba16float', DEPTH: GPUTextureFormat = 'depth32float', /** Enough for the shadow maps, at half the memory. */ SHADE: GPUTextureFormat = 'depth16unorm', SHADOW: [number, number] = [2048, 4096], GLASS: [number, number] = [1536, 3072], FRAME = 7168, WIDE = 4096, ASIDE = 2048;
const VERTEX: GPUVertexBufferLayout = { arrayStride: VERTEX_BYTES, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'unorm16x2' }, { shaderLocation: 2, offset: 16, format: 'uint32' }, { shaderLocation: 3, offset: 20, format: 'float32x2' }] };
/** Points at which bounced light is gathered: in one bay, in the crossing with its transepts, in the chapter house, and in the cloister. */
const PROBES: Record<Store, [number, number, number]> = { bay: [60, 12, 52], cross: [76, 28, 54], aside: [44, 36, 28], walk: [52, 68, 12] };
type Store = 'bay' | 'cross' | 'aside' | 'walk';
const STORES: Store[] = ['bay', 'cross', 'aside', 'walk'], all = <T>(make: (s: Store) => T): Record<Store, T> => ({ bay: make('bay'), cross: make('cross'), aside: make('aside'), walk: make('walk') });
/** The stores that take the place of the crossing's, by the room that uses each. */
type Apart = 'aside' | 'walk' | undefined;
const APART: Partial<Record<Room, Apart>> = { chapter: 'aside', walk: 'walk', outside: 'walk' };

interface Loaded { vertices: GPUBuffer; index: GPUBuffer; count: number }
/** A run of an index list that can be left out by itself: what it belongs to, and the box round it. */
interface Run { levels: { first: number; count: number }[]; rooms: Room[]; box: [V3, V3] }
/** How far, in metres, each coarser version of a bay may stray from the full one. */
const ERRORS = [0, 0.0025, 0.008, 0.025, 0.06], /** For phones and tablets, whose memory the finest version would fill to show what no one can see there; and everywhere for the outside of the church, which is never close. */ LEAN = [0.0015, 0.0035, 0.008, 0.025, 0.06], FINE = [0, 0.0012, 0.004, 0.012, 0.035];

type Pipes = 'first' | 'firstOnce' | 'wide' | 'stone' | 'once' | 'glass' | 'carved' | 'stoneR' | 'onceR' | 'glassR' | 'carvedR' | 'stoneFar' | 'onceFar' | 'carvedFar' | 'stoneRFar' | 'onceRFar' | 'carvedRFar' | 'stoneEast' | 'onceEast' | 'carvedEast' | 'stoneREast' | 'onceREast' | 'carvedREast' | 'stoneAside' | 'glassAside' | 'carvedAside' | 'stoneRAside' | 'glassRAside' | 'carvedRAside' | 'wideAside' | 'hazeAside' | 'stoneWalk' | 'carvedWalk' | 'wideWalk' | 'hazeWalk' | 'shadow' | 'haze' | 'resolve' | 'settle' | 'gatherUp' | 'half' | 'widen' | 'show' | 'paint' | 'shrink' | 'shrinkLetters';

/** The picture at one size, two of each thing that is remembered from frame to frame, and the glow round bright things. */
interface Film { size: [number, number]; seen: GPUTexture[]; far: GPUTexture[]; air: GPUTexture[]; whole: GPUTexture; bloom: GPUTexture[] }
/** While the camera moves, the picture is built up at no more than this many pixels: on a large screen, handling them costs as much as shading. */
const MOVING = 4.2e6;

export class Nave {
  readonly plan: Plan;
  bay!: Bay;
  furniture!: Furniture;
  /** How many arms have a store of light of their own: the eastern arm shares the nave's if it is built alike. */ readonly stores: 1 | 2;
  readonly parts: Part[];
  /** How many pixels are shaded for each pixel of the moving picture, across and down. Earlier frames make up the rest. */ share = 1;
  /** Milliseconds the GPU needed for a recent frame. */ took = 0; private timing = false;
  /** Seconds, for flames. */ time = 0;
  /** For tests: draw everything on the screen, even what is hidden, and all of it with the full shaders. */ showAll = false;
  /** What the last frame drew of the room itself. */ readonly drawn = { parts: 0, triangles: 0, furnishings: 0, carvings: 0 };
  carvings!: Carvings;
  /** Each piece of the building once, from full detail to plain, and its roofs. */
  private stones = {} as Record<MeshName, Loaded & Omit<Blocks, 'index'>>; private roofs: Partial<Record<MeshName, Loaded>> = {};
  private gables!: Record<'north' | 'south', ReturnType<typeof gableOf>>;
  private things!: Loaded; private thingRuns: Run[] = []; /** The stations of the cross, how many are still being painted, and how to stop that. */ private stationed!: Loaded; private stationRuns: Run[] = []; private wet = 14; private callOff = () => {}; private panes!: Loaded; private paneRuns: Run[] = [];
  private voxels!: Record<Store, Voxels> & { quire?: Voxels };
  private volumes!: Record<Store, GPUTexture>;
  private bounce!: Record<Store, GPUTexture[][]>;
  private shadow!: GPUTexture; private wideMap!: GPUTexture; private asideMap!: GPUTexture; private walkMap!: GPUTexture; private glass!: GPUTexture; private lettering!: GPUTexture; private painting!: GPUTexture; private stations!: GPUTexture;
  private frames: GPUBuffer[] = []; /** By which half of each store of light holds the latest, then by frame. */ private groups: GPUBindGroup[][][] = []; /** The same for the chapter house and the cloister, whose stores take the place of the crossing's. */ private apartGroups!: Record<'aside' | 'walk', GPUBindGroup[][]>;
  private probeGroups!: Record<Store, GPUBindGroup[]>; private probeJobs!: Record<Store, GPUBuffer>; private filmSettings!: GPUBuffer;
  private adapted = false; /** How much the eye makes of each colour: it gets used to the tint of coloured light, but not wholly. */ private balance: V3 = [1, 1, 1]; private metered = 0;
  private rounds = all(() => 0); private litFor = ''; /** Whether light is still finding its way round after the sun moved, so that older frames show it wrongly. */ private brightening = false;
  private side = all(() => 0); private phase = 0; /** Whose turn it is among the points of each store. */ private turns = all(() => 0); private count = 0; private accumulated = 0;
  private sizes = ''; private t: Record<string, GPUTexture> = {}; private post: Record<string, GPUBindGroup> = {};
  /** For when the camera moves, and, on a large screen, another for when it does not. */ private films: Film[] = []; private lastFilm = 0; private inner: [number, number] = [1, 1];
  private exposure = 6; /** Whether the visitor is in the cloister, where the eye closes further. */ private outdoors = false; private metering = false;
  private shadowFor = ''; private wideFor = ''; private asideFor = ''; private wide: number[] = []; private wideParts: number[] = []; private asideWide: number[] = []; private asideParts: number[] = []; private walkFor = ''; private walkWide: number[] = []; private walkParts: number[] = []; private lastLook = ''; private lastSun = ''; private lastVersion = -1; private last?: Float32Array<ArrayBuffer>;
  readonly ms: Record<string, number> = {};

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
      paint: d.createBindGroupLayout({ entries: [{ binding: 0, visibility: F, buffer: {} }, { binding: 3, visibility: F, texture: { sampleType: 'unfilterable-float' } }] }),
      shrink: d.createBindGroupLayout({ entries: [tex(1, F), { binding: 2, visibility: F, sampler: {} }] }),
    };
  }
  /** Shaders are the same for every salt, so they are made once. */
  static async pipes(d: GPUDevice, l: ReturnType<typeof Nave.layouts>, screen: GPUTextureFormat) {
    const sources = new Map<GPUShaderModule, string>(), module = (label: string, ...code: string[]) => { const m = d.createShaderModule({ label, code: code.join('\n') }); sources.set(m, code.join('\n')); return m; }, light = module('nave', stoneCode, lightCode, naveCode), carved = module('carved', stoneCode, lightCode, carvedCode), film = module('post', stoneCode, lightCode, postCode), paint = module('glass', stoneCode, glassCode), flood = module('flood', floodCode), probes = module('probes', stoneCode, lightCode, probeCode);
    /** Only the switches that an entry point uses: see `overridesOf`. */
    const switches = (m: GPUShaderModule, entryPoint: string, all: Record<string, number>) => { const used = overridesOf(sources.get(m)!, entryPoint); return { module: m, entryPoint, constants: Object.fromEntries(Object.entries(all).filter(([k]) => used.has(k))) }; };
    const lay = (...g: GPUBindGroupLayout[]) => d.createPipelineLayout({ bindGroupLayouts: g }), depth = (format = DEPTH): GPUDepthStencilState => ({ format, depthCompare: 'greater-equal', depthWriteEnabled: true });
    // Depth alone, drawn first, so that the costly shading is done only once for each pixel.
    const first = (entryPoint: string) => d.createRenderPipelineAsync({ label: `first ${entryPoint}`, layout: lay(l.frame), vertex: { module: light, entryPoint, buffers: [VERTEX] }, fragment: { module: light, entryPoint: 'fsNothing', targets: [{ format: HDR, writeMask: 0 }] }, primitive: { cullMode: 'back' }, depthStencil: depth() });
    const solid = (m: GPUShaderModule, vs: string, fs: string, g: GPUBindGroupLayout, buffers: GPUVertexBufferLayout[], mirrored: boolean, where: '' | 'Far' | 'East' | 'Aside' | 'Walk' = '') => d.createRenderPipelineAsync({
      label: vs + fs, layout: lay(l.frame, g), vertex: { module: m, entryPoint: vs, buffers }, fragment: { ...switches(m, fs, { CROSSING: where ? 0 : 1, EAST: where === '' || where === 'East' ? 1 : 0, ASIDE: where === 'Aside' || where === 'Walk' ? 1 : 0, WALK: where === 'Walk' ? 1 : 0 }), targets: [{ format: HDR }] },
      primitive: { cullMode: mirrored ? 'front' : 'back' }, depthStencil: depth(),
    });
    const flat = (m: GPUShaderModule, entryPoint: string, layout: GPUPipelineLayout, ...formats: GPUTextureFormat[]) => d.createRenderPipelineAsync({ label: entryPoint, layout, vertex: { module: m, entryPoint: 'vs' }, fragment: { module: m, entryPoint, targets: formats.map((format) => ({ format })) } }), aside = { CROSSING: 0, EAST: 0, ASIDE: 1, WALK: 0 }, walk = { ...aside, WALK: 1 };
    const small: GPUVertexBufferLayout = { arrayStride: 16, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'uint32' }] }, p = lay(l.frame, l.post);
    const jobs: Record<Pipes, Promise<GPURenderPipeline>> = {
      first: first('vs'), firstOnce: first('vsOnce'),
      stone: solid(light, 'vs', 'fs', l.room, [VERTEX], false), once: solid(light, 'vsOnce', 'fs', l.room, [VERTEX], false), glass: solid(light, 'vsOnce', 'fsGlass', l.room, [VERTEX], false), carved: solid(carved, 'vs', 'fs', l.carved, [small], false),
      stoneFar: solid(light, 'vs', 'fs', l.room, [VERTEX], false, 'Far'), onceFar: solid(light, 'vsOnce', 'fs', l.room, [VERTEX], false, 'Far'), carvedFar: solid(carved, 'vs', 'fs', l.carved, [small], false, 'Far'),
      stoneEast: solid(light, 'vs', 'fs', l.room, [VERTEX], false, 'East'), onceEast: solid(light, 'vsOnce', 'fs', l.room, [VERTEX], false, 'East'), carvedEast: solid(carved, 'vs', 'fs', l.carved, [small], false, 'East'),
      stoneR: solid(light, 'vs', 'fs', l.room, [VERTEX], true), onceR: solid(light, 'vsOnce', 'fs', l.room, [VERTEX], true), glassR: solid(light, 'vsOnce', 'fsGlass', l.room, [VERTEX], true), carvedR: solid(carved, 'vs', 'fs', l.carved, [small], true),
      stoneRFar: solid(light, 'vs', 'fs', l.room, [VERTEX], true, 'Far'), onceRFar: solid(light, 'vsOnce', 'fs', l.room, [VERTEX], true, 'Far'), carvedRFar: solid(carved, 'vs', 'fs', l.carved, [small], true, 'Far'),
      stoneREast: solid(light, 'vs', 'fs', l.room, [VERTEX], true, 'East'), onceREast: solid(light, 'vsOnce', 'fs', l.room, [VERTEX], true, 'East'), carvedREast: solid(carved, 'vs', 'fs', l.carved, [small], true, 'East'),
      stoneAside: solid(light, 'vs', 'fs', l.room, [VERTEX], false, 'Aside'), glassAside: solid(light, 'vsOnce', 'fsGlass', l.room, [VERTEX], false, 'Aside'), carvedAside: solid(carved, 'vs', 'fs', l.carved, [small], false, 'Aside'),
      stoneRAside: solid(light, 'vs', 'fs', l.room, [VERTEX], true, 'Aside'), glassRAside: solid(light, 'vsOnce', 'fsGlass', l.room, [VERTEX], true, 'Aside'), carvedRAside: solid(carved, 'vs', 'fs', l.carved, [small], true, 'Aside'),
      wideAside: d.createRenderPipelineAsync({ label: 'shadow in the chapter house', layout: lay(l.only), vertex: { ...switches(light, 'vsWide', aside), buffers: [VERTEX] }, depthStencil: depth(SHADE) }),
      hazeAside: d.createRenderPipelineAsync({ label: 'haze in the chapter house', layout: p, vertex: { module: film, entryPoint: 'vs' }, fragment: { ...switches(film, 'haze', aside), targets: [{ format: HDR }] } }),
      // Nothing in the cloister is mirrored, as no floor there is polished.
      stoneWalk: solid(light, 'vs', 'fs', l.room, [VERTEX], false, 'Walk'), carvedWalk: solid(carved, 'vs', 'fs', l.carved, [small], false, 'Walk'),
      wideWalk: d.createRenderPipelineAsync({ label: 'shadow in the cloister', layout: lay(l.only), vertex: { ...switches(light, 'vsWide', walk), buffers: [VERTEX] }, depthStencil: depth(SHADE) }),
      hazeWalk: d.createRenderPipelineAsync({ label: 'haze in the cloister', layout: p, vertex: { module: film, entryPoint: 'vs' }, fragment: { ...switches(film, 'haze', walk), targets: [{ format: HDR }] } }),
      shadow: d.createRenderPipelineAsync({ label: 'shadow', layout: lay(l.only), vertex: { module: light, entryPoint: 'vsShadow', buffers: [VERTEX] }, depthStencil: depth(SHADE) }),
      wide: d.createRenderPipelineAsync({ label: 'wide shadow', layout: lay(l.only), vertex: { module: light, entryPoint: 'vsWide', buffers: [VERTEX] }, depthStencil: depth(SHADE) }),
      haze: flat(film, 'haze', p, HDR), resolve: flat(film, 'resolve', p, HDR, 'r32float'), settle: flat(film, 'settle', p, HDR), gatherUp: flat(film, 'gatherUp', p, HDR), half: flat(film, 'half', p, HDR), widen: flat(film, 'widen', p, HDR), show: flat(film, 'show', p, screen),
      paint: flat(paint, 'fs', lay(l.paint), 'rgba8unorm-srgb'), shrink: flat(paint, 'shrink', lay(l.shrink), 'rgba8unorm-srgb'), shrinkLetters: flat(paint, 'shrink', lay(l.shrink), 'r8unorm'),
    };
    const compute = (m: GPUShaderModule, entryPoint: string, layout: GPUPipelineLayout, all: Record<string, number> = {}) => d.createComputePipelineAsync({ label: entryPoint, layout, compute: switches(m, entryPoint, all) });
    const names = Object.keys(jobs) as Pipes[], made = await Promise.all(names.map((n) => jobs[n].catch((e: Error) => { throw new Error(`${e.message} (shader: ${n})`); }))), [start, spread, finish, gather, gatherAside, gatherWalk] = await Promise.all([compute(flood, 'start', lay(l.flood)), compute(flood, 'spread', lay(l.flood)), compute(flood, 'finish', lay(l.flood)), compute(probes, 'gather', lay(l.frame, l.probes)), compute(probes, 'gather', lay(l.frame, l.probes), aside), compute(probes, 'gather', lay(l.frame, l.probes), walk)]);
    return { draw: Object.fromEntries(names.map((n, i) => [n, made[i]])) as Record<Pipes, GPURenderPipeline>, start, spread, finish, gather, gatherAside, gatherWalk };
  }

  /** Only settles what will be built: `raise` builds it. */
  constructor(private d: GPUDevice, private l: ReturnType<typeof Nave.layouts>, private p: Awaited<ReturnType<typeof Nave.pipes>>, private baker: Baker, private salt: string, /** For phones and tablets, which have less memory: pictures of glass and lettering half as wide and high. */ private lean = false) {
    const plan = (this.plan = planOf(salt));
    this.parts = layout(plan);
    if (this.parts.length > PLACES) throw new Error('More pieces than places for them');
    this.stores = plan.arms.quire === plan.arms.nave ? 1 : 2;
  }
  /** Builds it all. `say` is told before each step what comes next, and may take a moment to show it: the page can draw nothing while a step runs. */
  async raise(say: (doing?: string) => Promise<void> = async () => {}) {
    const { d, l, plan, baker, salt } = this, c = plan.cross;
    const time = <T>(name: string, f: () => T) => { const t = performance.now(), r = f(); this.ms[name] = (this.ms[name] ?? 0) + performance.now() - t; return r; };
    /** Several things one after another, each with what to say first. */
    const inTurn = async <K extends string, T>(name: string, jobs: Record<K, [string, () => T]>) => { const made = {} as Record<K, T>; for (const k of Object.keys(jobs) as K[]) { await say(jobs[k][0]); made[k] = time(name, jobs[k][1]); } return made; };
    await say(`Raising the ${NAMES[plan.arms.nave.style]} nave`);
    this.bay = time('stone', () => buildBay(plan));
    this.gables = { north: gableOf(plan.arms.crossing, 'north'), south: gableOf(plan.arms.crossing, 'south') };
    const { crossing, quire } = plan.arms, more = {
      ...(this.stores > 1 && (await inTurn('crossing', { quire: [`Raising the ${NAMES[quire.style]} quire`, () => buildBay(quire)] }))),
      ...(await inTurn('crossing', {
        junction: ['Joining the transepts to the nave', () => buildJunction(crossing)], free: [`Raising ${NAMES[crossing.style]} transepts`, () => buildFree(crossing)], crossing: ['Hoisting stone up the tower', () => buildCrossing(crossing)],
        screen: ['Carving the rood screen', () => buildScreen(crossing)], stalls: ['Fitting the choir stalls', () => buildStalls(quire)], turned: ['Turning the return stalls', () => buildTurned(quire)], stallEnd: ['Carving poppyheads', () => buildStallEnd(quire)],
        altar: ['Dressing the high altar', () => buildAltar(quire)], organ: ['Voicing the organ', () => buildOrgan(plan)], west: ['Closing the west front', () => buildNaveEnd(plan)], east: ['Setting out the great east window', () => buildNaveEnd(quire)],
      })),
    }, house = await inTurn('chapter house', { chapter: ['Seating the chapter', () => buildQuadrant(plan)], chapterDoor: ['Cutting a door to the chapter house', () => buildQuadrant(plan, true)], chapterMiddle: ['Laying tiles in the chapter house', () => buildCentre(plan)] }), { door, reach, thick } = plan.chapter, ends = { sisters: buildEnd(crossing, this.gables.north, plan.wall.nave, 5.6, 8), gable: buildEnd(crossing, this.gables.south, plan.wall.nave, 5.6, 8, { arch: door, reach, thick, sides: halfDoorway(plan.chapter, -1) }) }, cloister = await inTurn('cloister', { walk: ['Vaulting the cloister walks', () => buildWalk(plan)], walkDoor: ['Opening doors to the garden', () => buildWalk(plan, true)], walkPier: ['', () => buildWalkPier(plan)], corner: ['Turning the corners of the cloister', () => buildCorner(plan)], gate: ['', () => buildCorner(plan, true)], slype: ['Roofing the slype', () => buildSlype(plan)], garth: ['Mowing the garden', () => buildGarth(plan)] }),
      outside = await inTurn('outside', { outBay: ['Propping the nave with buttresses', () => outBay(plan)], outWest: ['', () => outWest(plan)], outArm: ['Leading the roofs', () => outArm(crossing)], outJoin: ['', () => outArm(crossing, c.ends[1] - c.ends[0], true)], outGable: ['', () => outGable(crossing)], outTower: [plan.cloister.spire ? 'Raising the spire' : 'Topping out the tower', () => outTower(crossing)], outHouse: ['', () => outHouse(plan)], sky: ['Hanging the sky', () => buildSky()] });
    const bays: Partial<Record<MeshName, Bay>> = { bay: this.bay, ...more, ...house, ...cloister }, stone = { ...Object.fromEntries(Object.entries(bays).map(([n, b]) => [n, b.stone])), ...ends, ...outside } as Record<MeshName, Builder>;
    await say('Burying the great and the good');
    this.furniture = time('furniture', () => furnish(plan));
    const names = Object.keys(stone) as MeshName[], plain = await inTurn('plainer', Object.fromEntries(names.map((n) => [n, ['', () => stone[n].blocks(this.lean || n in outside ? LEAN : ERRORS)]])) as unknown as Record<MeshName, [string, () => Blocks]>);
    const shut = shutDoorway(plan), indoors = (q: Part) => !['chapter', 'walk', 'outside', 'sky'].includes(q.kind), k = plan.cloister, h = plan.chapter;
    const placed = (q: Part, [x, y]: [number, number], level: number) => { const cos = [1, 0, -1, 0][q.quarters], sin = [0, 1, 0, -1][q.quarters], move = (v: V3): V3 => [cos * v[0] - sin * v[1] + q.at[0] - x, sin * v[0] + cos * v[1] + q.at[1] - y, v[2]], roof = bays[q.mesh]?.blockers; return [{ b: stone[q.mesh], index: plain[q.mesh].index.subarray(plain[q.mesh].levels[level].first, plain[q.mesh].levels[level + 1].first), move }, ...(roof ? [{ b: roof, move }] : [])]; };
    const { quire: apart } = more as { quire?: Bay }, field = (f: () => Voxels, doing: string): [string, () => Voxels] => [doing, f];
    this.voxels = {
      ...(await inTurn('voxels', { bay: field(() => voxelise(bayField(plan), [{ b: this.bay.stone }, { b: this.bay.blockers }]), 'Looking for draughts') })), ...(apart && (await inTurn('voxels', { quire: field(() => voxelise(bayField(quire), [{ b: apart.stone }, { b: apart.blockers }]), 'Looking for draughts in the quire') }))),
      // The half that runs south, with the first bays of the nave and the eastern arm.
      ...(await inTurn('voxels', { cross: field(() => voxelise(crossField(plan), this.parts.filter((q) => q.box[1][0] > 0 && q.box[1][1] > c.y - 9 && q.box[0][0] < c.gable + 1 && q.box[0][1] < c.y + 9 && q.mesh !== 'sisters' && indoors(q)).flatMap((q): Shape[] => placed(q, [0, c.y], 2)).concat([{ b: shut }])), 'Measuring the gloom under the tower'),
      aside: field(() => voxelise(chapterField(h, k.mid - h.x), this.parts.filter((q) => q.kind === 'chapter').flatMap((q): Shape[] => placed(q, [h.x, h.y], 2)).concat([{ b: shutGate(plan), move: ([x, y, z]) => [k.mid - h.x + x, -h.narrow - y, z] }])), 'Airing the chapter house'),
      walk: field(() => voxelise(walkField(plan), this.parts.filter((q) => q.kind === 'walk').flatMap((q): Shape[] => placed(q, [k.x, k.y], 2)).concat([{ b: shutGate(plan), move: ([x, y, z]) => [k.mid - k.x + x, k.slype[1] - k.y + y, z] }])), 'Letting the weather into the cloister') })),
    };
    await say('Glazing the windows');
    time('upload', () => {
      for (const n of names) { const { index, levels, blocks } = plain[n]; this.stones[n] = { ...this.load(stone[n], index), levels, blocks }; if (bays[n]) this.roofs[n] = this.load(bays[n].blockers); }
      const rooms = (cell: number): Room[] => this.parts.find((q) => q.cell === cell)!.rooms;
      this.thingRuns = sortByCell(this.furniture.mesh, plan, rooms); this.things = this.load(this.furniture.mesh); this.stationRuns = sortByCell(this.furniture.stations, plan, rooms); this.stationed = this.load(this.furniture.stations);
      const g = glazing(plan, this.parts, this.furniture.bays.map((b) => b.windows), this.furniture.pictures); this.panes = this.load(g.mesh);
      g.owner.forEach((o, i) => { const last = this.paneRuns.at(-1), part = this.parts[o]; if (last && last.box === part.box) last.levels[0].count += 6; else this.paneRuns.push({ levels: [{ first: i * 6, count: 6 }], rooms: part.rooms, box: part.box }); });
      this.volumes = { bay: this.flood([this.voxels.bay, ...(this.voxels.quire ? [this.voxels.quire] : [])], true), cross: this.flood([this.voxels.cross], false), aside: this.flood([this.voxels.aside], false), walk: this.flood([this.voxels.walk], false) }; this.windows();
    });
    await say('Cutting the epitaphs'); time('writing', () => this.write());
    await say(`Commissioning Stations of the Cross`); time('writing', () => this.commission());
    const A = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING;
    this.shadow = d.createTexture({ size: [SHADOW[0], SHADOW[1] * this.stores], format: SHADE, usage: A }); this.wideMap = d.createTexture({ size: [WIDE, WIDE], format: SHADE, usage: A }); this.walkMap = d.createTexture({ size: this.lean ? [WIDE / 2, WIDE / 2] : [WIDE, WIDE], format: SHADE, usage: A }); this.asideMap = d.createTexture({ size: [ASIDE, ASIDE], format: SHADE, usage: A });
    // Whatever might stand between the sun and the crossing or the eastern arm.
    this.wideParts = this.parts.flatMap((q, i) => (!indoors(q) ? [] : q.rooms.includes('crossing') || q.at[1] - c.y > -c.half - 4 * plan.bay ? [i] : [])); this.asideParts = this.parts.flatMap((q, i) => (q.kind === 'chapter' ? [i] : [])); this.walkParts = this.parts.flatMap((q, i) => (['walk', 'outside', 'chapter'].includes(q.kind) ? [i] : [])); // the chapter house too, or the sun would come in at the doorway between them
    this.bounce = all((s) => [0, 1].map(() => [0, 1, 2].map(() => d.createTexture({ size: this.probes(s), dimension: '3d', format: HDR, usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING }))));
    const U = GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST;
    this.frames = [0, 1, 2].map(() => d.createBuffer({ size: FRAME, usage: U })); this.probeJobs = all(() => d.createBuffer({ size: 48, usage: U })); this.filmSettings = d.createBuffer({ size: 128, usage: U });
    const wrapY = d.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeV: 'repeat' }), compare = d.createSampler({ compare: 'greater-equal', magFilter: 'linear', minFilter: 'linear', addressModeU: 'repeat' }), filtered = d.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' });
    const many = (first: number, list: GPUTexture[]) => list.map((t, i) => ({ binding: first + i, resource: t.createView() }));
    const bound = (buffer: GPUBuffer, b: GPUTexture[], apart: GPUTexture[]) => d.createBindGroup({ layout: l.frame, entries: [{ binding: 0, resource: { buffer } }, ...many(1, [this.volumes.bay, ...b]), { binding: 5, resource: wrapY }, ...many(6, [this.shadow]), { binding: 7, resource: compare }, ...many(8, [this.glass]), { binding: 9, resource: filtered }, ...many(10, apart)] });
    this.groups = this.bounce.bay.map((b) => this.bounce.cross.map((x) => this.frames.map((buffer) => bound(buffer, b, [this.volumes.cross, ...x, this.wideMap]))));
    const apartOf = (s: 'aside' | 'walk', map: GPUTexture) => this.bounce[s].map((x) => this.frames.map((buffer) => bound(buffer, this.bounce.bay[0], [this.volumes[s], ...x, map]))); this.apartGroups = { aside: apartOf('aside', this.asideMap), walk: apartOf('walk', this.walkMap) };
    this.probeGroups = all((s) => this.bounce[s].map((b) => d.createBindGroup({ layout: l.probes, entries: [{ binding: 0, resource: { buffer: this.probeJobs[s] } }, ...many(1, b)] })));
    const sites = this.parts.flatMap((q, part): Placed[] => {
      const cos = [1, 0, -1, 0][q.quarters], sin = [0, 1, 0, -1][q.quarters];
      return (bays[q.mesh]?.sites ?? []).map((site) => ({ site, where: q.address, part, at: [cos * site.at[0] - sin * site.at[1] + q.at[0], sin * site.at[0] + cos * site.at[1] + q.at[1], site.at[2]], yaw: site.yaw + (q.quarters * Math.PI) / 2 }));
    });
    this.carvings = new Carvings(d, baker, l.carved, salt, sites);
  }

  /** Points at which bounced light is gathered. */
  private probes(s: Store): [number, number, number] { const [x, y, z] = PROBES[s]; return [x, y, s === 'bay' ? z * this.stores : z]; }
  /** Draw the inscriptions and painted boards, one after another on the same canvas, into stacks of pictures. */
  private write() {
    const { d } = this, { letterings, boards } = this.furniture, use = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT, page = document.createElement('canvas'), panel = document.createElement('canvas');
    [page.width, page.height] = PAGE; panel.width = panel.height = PANEL;
    for (const c of [page, panel]) c.getContext('2d', { willReadFrequently: false });
    const small = document.createElement('canvas'), held: [number, number] = this.lean ? [PAGE[0] / 2, PAGE[1] / 2] : PAGE; [small.width, small.height] = held;
    this.lettering = d.createTexture({ size: [...held, Math.max(2, letterings.length)], mipLevelCount: 9, format: 'r8unorm', usage: use });
    this.painting = d.createTexture({ size: [PANEL, PANEL, Math.max(2, boards.length)], mipLevelCount: 8, format: 'rgba8unorm-srgb', usage: use });
    letterings.forEach((l, i) => { drawLettering(page, l); if (this.lean) small.getContext('2d')!.drawImage(page, 0, 0, ...held); d.queue.copyExternalImageToTexture({ source: this.lean ? small : page }, { texture: this.lettering, origin: [0, 0, i] }, held); this.shrink(this.lettering, i, 9, 'shrinkLetters'); });
    boards.forEach((b, i) => { drawBoard(panel, b); d.queue.copyExternalImageToTexture({ source: panel }, { texture: this.painting, origin: [0, 0, i] }, [PANEL, PANEL]); this.shrink(this.painting, i, 8); });
  }
  /** The stations take a second or two to paint, so they are done to one side and hung as they are ready. */
  private commission() {
    const { d } = this, c = orderOf(this.plan), wide = this.lean ? 384 : 768, size: [number, number] = [wide, Math.round(wide / c.aspect) + Math.round(wide * c.plate.tall)], levels = Math.floor(Math.log2(Math.min(...size))) - 1;
    this.stations = d.createTexture({ size: [...size, 14], mipLevelCount: levels, format: 'rgba8unorm-srgb', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
    // Until its picture comes, each shows a bare primed board. An empty texture is black, like a hole in the wall.
    const enc = d.createCommandEncoder(); for (let n = 0; n < 14; n++) for (let k = 0; k < levels; k++) enc.beginRenderPass({ colorAttachments: [{ view: this.stations.createView({ dimension: '2d', baseArrayLayer: n, arrayLayerCount: 1, baseMipLevel: k, mipLevelCount: 1 }), loadOp: 'clear', storeOp: 'store', clearValue: [0.3, 0.255, 0.19, 0.5] }] }).end();
    d.queue.submit([enc.finish()]);
    this.callOff = studio(c, wide, ({ n, w, h, data }) => { d.queue.writeTexture({ texture: this.stations, origin: [0, 0, n] }, data, { bytesPerRow: w * 4 }, [w, h]); this.shrink(this.stations, n, levels); this.wet--; this.lastLook = ''; }, (e, n) => { this.wet--; console.error(`Station ${n + 1} could not be painted: ${(e as Error).message}`); }, this.lean ? { hands: 2 } : {});
  }
  private load(b: Builder, sorted?: Blocks['index']): Loaded {
    let { vertices, index = sorted! } = { ...b.pack(), ...(sorted && { index: sorted }) };
    // Leave out points that none of the versions kept uses.
    const place = new Uint32Array(b.verts.length).fill(0xffffffff); let n = 0; for (const i of index) if (place[i] === 0xffffffff) place[i] = n++;
    if (n < place.length * 0.9) { const w = VERTEX_BYTES / 4, from = new Uint32Array(vertices), to = new Uint32Array(n * w); place.forEach((at, i) => { if (at !== 0xffffffff) for (let k = 0; k < w; k++) to[at * w + k] = from[i * w + k]; }); vertices = to.buffer; index = index.map((i) => place[i]); }
    return { vertices: this.buffer(vertices, GPUBufferUsage.VERTEX), index: this.buffer(index, GPUBufferUsage.INDEX), count: index.length };
  }
  private buffer(data: ArrayBuffer | Uint32Array<ArrayBuffer>, usage: number) { const g = this.d.createBuffer({ size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST }); this.d.queue.writeBuffer(g, 0, data); return g; }
  /** Turn marked voxels into distances. More than one field goes into the same volume, one above the other. */
  private flood(fields: Voxels[], wraps: boolean): GPUTexture {
    const { d, l, p } = this, [{ dims }] = fields, S = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST, volume = d.createTexture({ size: [dims[0], dims[1], dims[2] * fields.length], dimension: '3d', format: HDR, usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING });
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
      run(p.start, 0);
      for (const step of [128, 64, 32, 16, 8, 4, 2, 1, 1]) run(p.spread, step);
      run(p.finish, 0);
      pass.end(); d.queue.submit([enc.finish()]);
      temp.forEach((b) => b.destroy());
    });
    return volume;
  }
  private windows() {
    const { d, l, p } = this, { designs, maps } = this.furniture.pictures, levels = 11, temp: GPUTexture[] = [];
    this.glass = d.createTexture({ size: [...GLASS.map((n) => (this.lean ? n / 2 : n)), designs.length], mipLevelCount: levels, format: 'rgba8unorm-srgb', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
    const enc = d.createCommandEncoder();
    designs.forEach((data, i) => {
      const buffer = d.createBuffer({ size: 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
      d.queue.writeBuffer(buffer, 0, Float32Array.from(data));
      const map = maps[i], side = map ? MAP : 1, cells = d.createTexture({ size: [side, side], format: 'rgba32float', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST }); temp.push(cells);
      if (map) d.queue.writeTexture({ texture: cells }, map, { bytesPerRow: side * 16 }, [side, side]);
      const pass = enc.beginRenderPass({ colorAttachments: [{ view: this.glass.createView({ dimension: '2d', baseArrayLayer: i, arrayLayerCount: 1, baseMipLevel: 0, mipLevelCount: 1 }), loadOp: 'clear', storeOp: 'store' }] });
      pass.setPipeline(p.draw.paint); pass.setBindGroup(0, d.createBindGroup({ layout: l.paint, entries: [{ binding: 0, resource: { buffer } }, { binding: 3, resource: cells.createView() }] })); pass.draw(3); pass.end();
    });
    d.queue.submit([enc.finish()]);
    designs.forEach((_, i) => this.shrink(this.glass, i, levels)); temp.forEach((t) => t.destroy());
  }
  private shrink(t: GPUTexture, layer: number, levels: number, name: Pipes = 'shrink') {
    const { d, l, p } = this, enc = d.createCommandEncoder(), soft = d.createSampler({ magFilter: 'linear', minFilter: 'linear' }), view = (k: number) => t.createView({ dimension: '2d', baseArrayLayer: layer, arrayLayerCount: 1, baseMipLevel: k, mipLevelCount: 1 });
    for (let k = 1; k < levels; k++) {
      const pass = enc.beginRenderPass({ colorAttachments: [{ view: view(k), loadOp: 'clear', storeOp: 'store' }] });
      pass.setPipeline(p.draw[name]); pass.setBindGroup(0, d.createBindGroup({ layout: l.shrink, entries: [{ binding: 1, resource: view(k - 1) }, { binding: 2, resource: soft }] })); pass.draw(3); pass.end();
    }
    d.queue.submit([enc.finish()]);
  }

  /** Textures the size of the picture (`films`), and of what is shaded in each frame (`inner`). */
  private resize(w: number, h: number) {
    const cap = Math.min(1, Math.sqrt(MOVING / (w * h))), size = (k: number): [number, number] => [Math.max(2, Math.ceil(w * k)), Math.max(2, Math.ceil(h * k))], inner = size(this.share * cap), sizes = [w, h, ...inner].join();
    if (this.sizes === sizes) return;
    const { d, l } = this, A = GPUTextureUsage.RENDER_ATTACHMENT, T = GPUTextureUsage.TEXTURE_BINDING, make = ([w, h]: [number, number], format: GPUTextureFormat, usage: number, k = 1) => d.createTexture({ size: [Math.max(1, Math.ceil(w / k)), Math.max(1, Math.ceil(h / k))], format, usage });
    if (!this.sizes.startsWith(`${w},${h},`)) {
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

  private basis(k: Look) {
    const cy = Math.cos(k.yaw), sy = Math.sin(k.yaw), cp = Math.cos(k.pitch), sp = Math.sin(k.pitch);
    return { right: [cy, -sy, 0] as V3, up: [-sy * sp, -cy * sp, cp] as V3, back: [-sy * cp, -cy * cp, -sp] as V3 };
  }
  /** Where a point falls on the screen: 0..1 each way, with its distance; undefined if behind. */
  onScreen(k: Look, aspect: number, p: V3) {
    const b = this.basis(k), v = p.map((x, i) => x - k.eye[i]), at = (a: V3) => v[0] * a[0] + v[1] * a[1] + v[2] * a[2], z = -at(b.back), t = Math.tan(k.fov / 2);
    return { z, x: at(b.right) / (Math.max(z, 1e-3) * t * aspect), y: at(b.up) / (Math.max(z, 1e-3) * t) };
  }
  /** The matrix of a shadow map for some pieces of the building: straight along the sun, and just large enough. */
  private aimWide(sun: V3, parts: number[], /** Leave out what is higher. */ top = Infinity): number[] {
    const l = Math.hypot(sun[0], sun[1]), r: V3 = [-sun[1] / l, sun[0] / l, 0], u: V3 = [-r[1] * sun[2], r[0] * sun[2], r[1] * sun[0] - r[0] * sun[1]], corners = parts.flatMap((i) => { const [lo, hi] = this.parts[i].box; return Array.from({ length: 8 }, (_, k): V3 => [k & 1 ? hi[0] : lo[0], k & 2 ? hi[1] : lo[1], Math.min(top, k & 4 ? hi[2] : lo[2])]); }), size: number[] = [];
    return [r, u, sun].flatMap((a) => { const d = corners.map((c) => c[0] * a[0] + c[1] * a[1] + c[2] * a[2]), lo = Math.min(...d) - 0.5, s = Math.max(...d) + 0.5 - lo; size.push(s); return [a[0] / s, a[1] / s, a[2] / s, -lo / s]; }).concat(size, 0);
  }
  /** Takes a point to the screen. Depth runs from 1 at the eye to 0 far away, which keeps it exact down the whole nave. The shift is in halves of the screen. */
  private matrix(eye: V3, r: V3, u: V3, z: V3, tx: number, ty: number, jx = 0, jy = 0): number[] {
    const dot = (a: V3) => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2], row = (a: V3, s: number, j: number) => [a[0] * s - z[0] * j, a[1] * s - z[1] * j, a[2] * s - z[2] * j, -dot(a) * s + dot(z) * j], X = row(r, 1 / tx, jx), Y = row(u, 1 / ty, jy);
    return [0, 1, 2, 3].flatMap((i) => [X[i], Y[i], i === 3 ? 0.05 : 0, i === 3 ? dot(z) : -z[i]]);
  }
  /** `film` is the size of the picture, `inner` of what is shaded, and `jitter` how far to shift it, in its own pixels. */
  private writeFrame(which: number, k: Look, sun: Sun, aspect: number, film: [number, number], inner: [number, number], jitter: [number, number]) {
    if (!which) { this.wide = this.aimWide(sun.dir, this.wideParts); this.asideWide = this.aimWide(sun.dir, this.asideParts); this.walkWide = this.aimWide(sun.dir, this.walkParts, this.plan.cross.tower.ridge + 11); }
    const { plan } = this, v = this.voxels.bay, x = this.voxels.cross, o = this.voxels.aside, y = this.voxels.walk, g0 = plan.cloister, h = plan.chapter, c = plan.cross, m = which ? -1 : 1, plane = which === 2 ? this.furniture.pool!.at[2] : 0, b = this.basis(k), flip = (a: V3): V3 => [a[0], a[1], a[2] * m], eye: V3 = which ? [k.eye[0], k.eye[1], 2 * plane - k.eye[2]] : k.eye, r = flip(b.right), u = flip(b.up), z = flip(b.back), ty = Math.tan(k.fov / 2), tx = ty * aspect, f = new Float32Array(FRAME / 4);
    f.set(this.matrix(eye, r, u, z, tx, ty, (jitter[0] / inner[0]) * 2, (jitter[1] / inner[1]) * 2));
    const s = sun.dir, ky = s[1] / s[0], kz = s[2] / s[0], arms = [plan, plan.arms.quire, plan.arms.crossing].map((q) => panesOf(q)), g = arms[0], { pictures } = this.furniture, names = ['nave', 'quire', 'crossing'] as const, gable = this.gables.south, sisters = this.gables.north;
    f.set([...eye, (2 * ty) / film[1], ...r, tx, ...u, ty, ...z, this.count, ...s, plan.bay, ...sun.colour, (this.count * 0.61803) % 1, ky, kz, -13 * kz - 1, 13 * kz + plan.tall + 1], 16);
    f.set([g.aisle.x, g.clerestory.x, plan.strings[1] + 0.3, plan.warmth, ...arms.flatMap(({ aisle: a }) => [a.a, a.z0, a.z1, 0]), ...arms.flatMap(({ clerestory: a }, i) => [a.a, a.z0, a.z1, pictures.upper[names[i]]]), ...v.lo, plan.strings[1] + 0.12, ...v.size, 0.8, (-plan.reach - 0.5) * plan.bay, eastEnd(plan), plan.limewash, plan.painted, plane, inner[0] / film[0], -plan.reach, this.time, ...plan.stone, plan.floor, which ? 1 : 0, sun.day, ...inner,
      c.y, c.half, c.ends[1], c.gable + END_DEPTH, c.glass, g.clerestory.x, c.tower.glass, c.tower.base, c.tower.up, c.tower.apart, c.ends.length - 2, c.quire, ...sisters.picture, pictures.sisters, ...gable.picture, pictures.gable,
      -x.size[0], -c.half - 2.7, x.lo[2], 0, 2 * x.size[0], 2 * c.half + 5.4, x.size[2], 0, ...x.size, this.stores, ...this.wide,
      o.lo[0] + h.x, o.lo[1] + h.y, o.lo[2], 0, ...o.size, 0, ...this.asideWide, h.x, h.y, h.glass, h.wall, ...chapterPane(h), pictures.chapter,
      y.lo[0] + g0.x, y.lo[1] + g0.y, y.lo[2], 0, ...y.size, 0, ...this.walkWide, g0.x, g0.y, g0.half - g0.thick, ['cross', 'well', 'maze'].indexOf(plan.history.cloister.garth), ...Array.from({ length: PLACES }, (_, i) => { const q = this.parts[i]; return q ? [[1, 0, -1, 0][q.quarters], [0, 1, 0, -1][q.quarters], ...q.at] : [1, 0, 0, 0]; }).flat(),
      ...this.furniture.bays.flatMap((b) => [...[0, 1].flatMap((i) => { const q = b.boxes[i]; return q ? [...q.lo, 0, ...q.hi, 0] : [0, 0, -60, 0, 0, 0, -59, 0]; }), ...(b.ledger ? [b.ledger.x, b.ledger.y, b.ledger.half, b.ledger.layer] : [0, 0, 0, -1]), ...(b.candles ? [...b.candles.at, b.candles.strength] : [0, 0, 0, 0]), ...b.windows, b.ledger?.wear ?? 0, 0])], 44);
    this.d.queue.writeBuffer(this.frames[which], 0, f);
  }

  private frameGroup(which: number, apart?: Apart) { return apart ? this.apartGroups[apart][this.side[apart]][which] : this.groups[this.side.bay][this.side.cross][which]; }
  /** Let light bounce, in one of the stores: a round that covers 1/`share` of the points. */
  private light(enc: GPUCommandEncoder, store: Store, share: number, blend: number) {
    const raw = new ArrayBuffer(48), dims = this.probes(store); new Uint32Array(raw).set([...dims, this.turns[store]++]); this.phase++; new Float32Array(raw)[4] = blend; new Uint32Array(raw)[5] = share; new Float32Array(raw).set([(this.phase * 0.7548) % 1, (this.phase * 0.5698) % 1], 6); new Uint32Array(raw)[8] = STORES.indexOf(store);
    this.d.queue.writeBuffer(this.probeJobs[store], 0, raw);
    const pass = enc.beginComputePass();
    pass.setPipeline(store === 'walk' ? this.p.gatherWalk : store === 'aside' ? this.p.gatherAside : this.p.gather); pass.setBindGroup(0, this.frameGroup(0, store === 'walk' || store === 'aside' ? store : undefined)); pass.setBindGroup(1, this.probeGroups[store][1 - this.side[store]]);
    pass.dispatchWorkgroups(...(dims.map((n) => Math.ceil(n / 4)) as V3)); pass.end();
    this.side[store] = 1 - this.side[store];
  }

  /** Bring the bounced light up to date before the first frame. */
  async settle(k: Look, sun: Sun, w: number, h: number) {
    this.writeFrame(0, k, sun, w / h, [w, h], [w, h], [0, 0]);
    for (let i = 0; i < 14; i++) {
      const enc = this.d.createCommandEncoder();
      if (!i) this.castShadows(enc, sun, true, true, true);
      for (const s of STORES) this.light(enc, s, 1, i < 6 ? 1 : 1 / (i - 4));
      this.d.queue.submit([enc.finish()]);
    }
    await this.d.queue.onSubmittedWorkDone();
  }
  /** Redraw the shadow maps if the sun has moved. The crossing's can wait while the crossing is out of sight, until the sun stops, and so can the others. */
  private castShadows(enc: GPUCommandEncoder, sun: Sun, crossing: boolean, house: boolean, walk: boolean) {
    const key = sun.dir.join(), moved = key !== this.shadowFor, into = (map: GPUTexture, name: Pipes, draw: (put: (m: Loaded, count: number, first: number, level?: Piece) => void, pass: GPURenderPassEncoder) => void) => {
      const pass = enc.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: map.createView(), depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 0 } });
      pass.setPipeline(this.p.draw[name]); pass.setBindGroup(0, this.d.createBindGroup({ layout: this.l.only, entries: [{ binding: 0, resource: { buffer: this.frames[0] } }] }));
      draw((m, count, first, level = { first: 0, count: m.count }) => { if (!level.count) return; pass.setVertexBuffer(0, m.vertices); pass.setIndexBuffer(m.index, 'uint32'); pass.drawIndexed(level.count, count, level.first, 0, first); }, pass);
      pass.end();
    };
    this.shadowFor = key;
    if (moved) into(this.shadow, 'shadow', (put, pass) => { (['bay', 'quire'] as const).slice(0, this.stores).forEach((n, i) => { pass.setViewport(0, i * SHADOW[1], ...SHADOW, 0, 1); put(this.stones[n], 13, 0, this.stones[n].levels[1]); put(this.roofs[n]!, 13, 0); }); });
    const each = (map: GPUTexture, name: Pipes, parts: number[]) => into(map, name, (put) => { for (const i of parts) { const { mesh } = this.parts[i], roof = this.roofs[mesh]; put(this.stones[mesh], 1, i, this.stones[mesh].levels[2]); if (roof) put(roof, 1, i); } });
    if (key !== this.wideFor && (crossing || !moved)) { this.wideFor = key; each(this.wideMap, 'wide', this.wideParts); }
    if (key !== this.asideFor && (house || !moved)) { this.asideFor = key; each(this.asideMap, 'wideAside', this.asideParts); }
    if (key !== this.walkFor && (walk || !moved)) { this.walkFor = key; each(this.walkMap, 'wideWalk', this.walkParts); }
    return moved;
  }

  /** Draw a frame. Each adds to what earlier ones have shown, so the picture keeps getting cleaner, even while walking. */
  draw(target: GPUTexture, k: Look, sun: Sun) {
    const { d, p } = this, { width: w, height: h } = target, aspect = w / h;
    this.resize(w, h);
    const { inner } = this, bright = sun.dir.join(), here = JSON.stringify([k, bright]);
    if (here !== this.lastLook) { this.accumulated = 0; this.lastLook = here; }
    const still = this.accumulated, halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r - 0.5; };
    this.count++;
    const roll = this.accumulated > 1 ? this.films.length - 1 : 0, film = this.films[roll], held = roll === this.lastFilm ? still : 0; // a film of another size has to be fitted to this one, as after a move
    const turn = (this.count % 1024) + 1, jitter: [number, number] = [halton(turn, 2), halton(turn, 3)];
    for (const which of this.furniture.pool ? [0, 1, 2] : [0, 1]) this.writeFrame(which, k, sun, aspect, film.size, inner, jitter);
    const b = this.basis(k), eye: Eye = { at: k.eye, ...b, tanX: Math.tan(k.fov / 2) * aspect, tanY: Math.tan(k.fov / 2) }, { plan, parts } = this, sight = new Sight(eye, plan, undefined, this.showAll);
    const enc = d.createCommandEncoder(), crossing = sight.rooms.crossing.length > 0, house = sight.rooms.chapter.length > 0, walk = sight.rooms.walk.length > 0, moved = this.castShadows(enc, sun, crossing || sight.rooms.quire.length > 0, house, walk);
    // Bounced light is gathered only where it shows, one store at a time, and only until it has settled after the sun moved.
    if (sun.dir.join() !== this.litFor) { this.litFor = sun.dir.join(); const from = this.last ? 0 : 100; this.rounds = all(() => from); } // `settle` has done most of it for the first frame
    { const aisled = sight.rooms.nave.length + sight.rooms.quire.length > 0, wanted = STORES.filter((s) => ({ cross: crossing, bay: aisled, aside: house, walk }[s]) && this.rounds[s] < 160).sort((x, y) => this.rounds[x] - this.rounds[y])[0]; this.brightening = !!wanted && this.rounds[wanted] < 90; if (this.brightening) this.accumulated = 0; if (wanted) {
      // Quickly at first, to be rid of the light from where the sun was, then averaging to be rid of the mottling.
      const over = this.rounds[wanted]++ / 8; this.light(enc, wanted, moved ? 2 : 8, moved ? 0.35 : over < 3 ? 0.6 : over < 8 ? 0.3 : 1 / (over - 4));
    } }
    const scale = (Math.tan(k.fov / 2) * 2) / h, ball = (c: V3, r: number): [V3, V3] => [c.map((x) => x - r) as V3, c.map((x) => x + r) as V3];
    this.carvings.update((c) => { const { rooms } = parts[c.part]; return { mm: Math.max(0.4, Math.hypot(c.at[0] - k.eye[0], c.at[1] - k.eye[1], c.at[2] - k.eye[2]) - 0.3) * scale, seen: sight.sees(rooms, ball(c.at, 0.5)), near: rooms.some((r) => sight.rooms[r].length) }; });
    const far = (c: { at: V3 }) => Math.hypot(c.at[0] - k.eye[0], c.at[1] - k.eye[1]), tidy = this.carvings.cut(enc, this.count < 30 ? 6e6 : 2.5e6), near = this.carvings.all.sort((x, y) => far(x) - far(y));

    // How plain each piece may be: its error must stay under a pixel.
    const plain = (near: number, slack: number, errors = this.lean ? LEAN : ERRORS) => { let i = errors.length - 1; while (i && errors[i] > Math.max(0.3, near) * scale * slack) i--; return i; };
    const inView = (s: Sight, mirror?: number) => parts.flatMap((q, i) => ((mirror === undefined || APART[q.rooms[0]] !== 'walk') && s.sees(q.rooms, q.box) ? [{ i, q, near: apart(mirror === undefined ? k.eye : [k.eye[0], k.eye[1], 2 * mirror - k.eye[2]], q.box) }] : [])).sort((x, y) => x.near - y.near);
    // Reflections are drawn only where the floor and the table of water show.
    const { pool } = this.furniture, c = plan.cross, { x: hx, y: hy, wall } = plan.chapter, floors = [(sight.inside || sight.inWalk) && !this.showAll ? undefined : onLevel(eye, [-c.gable, -(plan.reach + 0.5) * plan.bay], [c.gable, eastEnd(plan)], 0), house ? onLevel(eye, [c.gable, hy - wall], [hx + wall, hy + wall], 0) : undefined].filter((r) => r), level = [undefined, floors.length ? floors.reduce((a, b) => [Math.min(a![0], b![0]), Math.min(a![1], b![1]), Math.max(a![2], b![2]), Math.max(a![3], b![3])]) : undefined, pool && k.eye[2] > pool.at[2] && sight.sees(['nave'], ball(pool.at, pool.long + 0.3)) ? onLevel(eye, [pool.at[0] - 0.45, pool.at[1] - pool.long], [pool.at[0] + 0.45, pool.at[1] + pool.long], pool.at[2]) : undefined];

    /** 0: the room itself. 1: upside down, for the floor. 2: the same, for the table of water. */
    const scene = (which: 0 | 1 | 2) => {
      const mirrored = which > 0, s = mirrored ? 'R' : '', plane = which === 2 ? pool!.at[2] : 0, eyes = mirrored ? new Sight(eye, plan, plane, this.showAll, level[which]) : sight, shown = inView(eyes, mirrored ? plane : undefined), pass = enc.beginRenderPass({
        colorAttachments: [mirrored ? { view: (which === 1 ? this.t.mirror : this.t.pool).createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] } : { view: this.t.one.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }],
        depthStencilAttachment: { view: (which === 1 ? this.t.mirrorDepth : which ? this.t.poolDepth : this.t.depth).createView(), depthLoadOp: 'clear', depthStoreOp: mirrored ? 'discard' : 'store', depthClearValue: 0 },
      });
      if (mirrored) { const r = level[which]!, { width: a, height: b } = which === 1 ? this.t.mirror : this.t.pool, x = Math.floor(((r[0] + 1) / 2) * a), y = Math.floor(((1 - r[3]) / 2) * b); pass.setScissorRect(x, y, Math.min(a, Math.ceil(((r[2] + 1) / 2) * a)) - x, Math.min(b, Math.ceil(((1 - r[1]) / 2) * b)) - y); }
      // Things far from the crossing are drawn without the part of the shader that deals with it.
      let set = '', held: Apart; const use = (name: string, box: [V3, V3], rooms: Room[]) => { const apart = APART[rooms[0]], plainer = `${name}${apart === 'walk' ? 'Walk' : apart ? 'Aside' : this.showAll ? '' : farFromCrossing(plan, sun.dir, box)}` as Pipes, want = plainer in p.draw ? plainer : (name as Pipes); if (want !== set) pass.setPipeline(p.draw[want]); if (apart !== held) pass.setBindGroup(0, this.frameGroup(which, apart)); set = want; held = apart; };
      const stones = (name: Pipes) => { let n = 0; for (const { i, q, pieces } of picked) { use(name, q.box, q.rooms); const m = this.stones[q.mesh]; pass.setVertexBuffer(0, m.vertices); pass.setIndexBuffer(m.index, 'uint32'); for (const p of pieces) { if (p.count) pass.drawIndexed(p.count, 1, p.first, 0, i); n += p.count / 3; } } return n; };
      const runs = (name: Pipes, m: Loaded, list: Run[]) => { let n = 0; pass.setVertexBuffer(0, m.vertices); pass.setIndexBuffer(m.index, 'uint32'); for (const r of list) if (eyes.sees(r.rooms, r.box)) { use(name, r.box, r.rooms); const l = r.levels[Math.min(r.levels.length - 1, plain(apart(from, r.box), slack, FINE))]; if (l.count) pass.drawIndexed(l.count, 1, l.first); n += l.count / 3; } return n; };
      const from: V3 = mirrored ? [k.eye[0], k.eye[1], 2 * plane - k.eye[2]] : k.eye, slack = which === 1 ? 2 : 0.4;
      // Each block of stone as plainly as its own distance allows. Neighbours in the index go in one draw.
      const picked = shown.map(({ i, q, near }) => {
        const { levels, blocks } = this.stones[q.mesh], least = plain(near, slack);
        if (least > 2) return { i, q, pieces: [levels[least]] };
        const pieces: Piece[] = [], cos = [1, 0, -1, 0][q.quarters], sin = [0, 1, 0, -1][q.quarters];
        for (const b of blocks) {
          const [a, c] = b.box.map((v): V3 => [cos * v[0] - sin * v[1] + q.at[0], sin * v[0] + cos * v[1] + q.at[1], v[2]]), box: [V3, V3] = [[Math.min(a[0], c[0]), Math.min(a[1], c[1]), a[2]], [Math.max(a[0], c[0]), Math.max(a[1], c[1]), c[2]]];
          if (!this.showAll && !eyes.sees(q.rooms, box)) continue;
          const p = b.levels[plain(apart(from, box), slack)], last = pieces.at(-1);
          if (last && last.first + last.count === p.first) last.count += p.count; else pieces.push({ ...p });
        }
        return { i, q, pieces };
      });
      pass.setBindGroup(0, this.frameGroup(which));
      if (!mirrored) { this.drawn.furnishings = runs('firstOnce', this.things, this.thingRuns) + runs('firstOnce', this.stationed, this.stationRuns); this.drawn.triangles = stones('first'); this.drawn.parts = shown.length; this.drawn.carvings = 0; }
      for (const c of near) {
        if ((mirrored && (parts[c.part].kind === 'walk' || far(c) > 4 * plan.bay || k.pitch > 0.5)) || !eyes.sees(parts[c.part].rooms, ball(c.at, 0.5))) continue;
        if (!mirrored) this.drawn.carvings++;
        use(`carved${s}`, ball(c.at, 0.5), parts[c.part].rooms); pass.setBindGroup(1, c.bind!); pass.setVertexBuffer(0, c.made!.vertices); pass.setIndexBuffer(c.made!.index, 'uint32'); if (c.made!.count === undefined) pass.drawIndexedIndirect(c.made!.draw, 0); else pass.drawIndexed(c.made!.count);
      }
      pass.setBindGroup(1, mirrored ? this.post.hungR : this.post.hung); runs(`once${s}`, this.stationed, this.stationRuns);
      pass.setBindGroup(1, mirrored ? this.post.roomR : this.post.room);
      runs(`once${s}`, this.things, this.thingRuns); stones(`stone${s}`); runs(`glass${s}`, this.panes, this.paneRuns);
      pass.end();
    };
    if (level[1]) scene(1);
    if (level[2]) scene(2);
    scene(0);

    const flat = (name: Pipes, group: GPUBindGroup, ...to: GPUTexture[]) => { const pass = enc.beginRenderPass({ colorAttachments: to.map((t) => ({ view: t.createView(), loadOp: 'clear', storeOp: 'store' })) }); pass.setPipeline(p.draw[name]); pass.setBindGroup(0, this.frameGroup(0, name === 'hazeWalk' ? 'walk' : name === 'hazeAside' ? 'aside' : undefined)); pass.setBindGroup(1, group); pass.draw(3); pass.end(); };
    // How much to trust what was seen before: less when the light changes or a carving has just been cut finer.
    const n = this.count % 2, from = `from ${this.lastFilm}${1 - n}`, dimmed = bright !== this.lastSun, cut = this.carvings.version !== this.lastVersion, most = !this.last ? 0 : dimmed ? 4 : cut ? 6 : this.brightening ? 8 : still ? 400 : 12;
    const view = this.matrix(k.eye, b.right, b.up, b.back, eye.tanX, eye.tanY);
    d.queue.writeBuffer(this.filmSettings, 0, Float32Array.from([this.exposure, 0.055, most, this.last ? held : 0, jitter[0], -jitter[1], dimmed ? 1 : 0, 0, ...inner, ...film.size, ...(this.last ?? view), ...this.balance, 0]));
    this.last = Float32Array.from(view); this.lastSun = bright; this.lastVersion = this.carvings.version; this.lastFilm = roll;
    this.outdoors = sight.inWalk; flat(sight.inWalk ? 'hazeWalk' : sight.inside ? 'hazeAside' : 'haze', this.post.haze, this.t.dust);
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
  /** Start averaging afresh. */
  again() { this.accumulated = 0; this.last = undefined; }
  /** Nothing in view still to be cut, the eye used to the light, and enough frames averaged to be free of grain. */
  get settled() { return !this.wet && this.adapted && this.samples > 15 && !this.carvings.waitingInView; }
  /** Drawing more would change nothing worth seeing. */
  get finished() { return !this.wet && this.adapted && this.samples > 48 && this.accumulated > 60 && !this.carvings.waiting; }
  /** Whether a candle flame shows large enough, in a picture `h` pixels high, for its movement to be seen. */
  flickers(k: Look, h: number): boolean {
    const b = this.basis(k), scale = (Math.tan(k.fov / 2) * 2) / h;
    return this.furniture.bays.some(({ candles: c }) => { if (!c) return false; const d = c.at.map((x, i) => x - k.eye[i]), on = (a: V3) => d[0] * a[0] + d[1] * a[1] + d[2] * a[2], away = -on(b.back), half = (scale * h * away) / 2 + 0.4; return away > 0.2 && 0.03 / (away * scale) > 3 && Math.abs(on(b.up)) < half && Math.abs(on(b.right)) < half * 2.4; });
  }
  /** How often each pixel of the picture has been shaded since anything moved. */
  private get samples() { return this.films.length ? this.accumulated * (this.inner[0] / this.films[this.films.length - 1].size[0]) ** 2 : 0; }
  destroy() {
    this.callOff(); this.carvings.destroy();
    for (const m of [...Object.values(this.stones).flat(), ...Object.values(this.roofs), this.things, this.stationed, this.panes]) { m.vertices.destroy(); m.index.destroy(); }
    for (const t of [...Object.values(this.volumes), this.shadow, this.wideMap, this.asideMap, this.walkMap, this.glass, this.lettering, this.painting, this.stations, ...Object.values(this.bounce).flat(2), ...Object.values(this.t)]) t.destroy();
    for (const f of this.films) dropFilm(f);
    for (const b of [...this.frames, ...Object.values(this.probeJobs), this.filmSettings]) b.destroy();
  }
}
const dropFilm = (f: Film) => { for (const t of [...f.seen, ...f.far, ...f.air, f.whole, ...f.bloom]) t.destroy(); };
/** Put a mesh's triangles in order of the cell they stand in, so that each cell's can be drawn, or not, by itself, and as plainly as its distance allows. */
function sortByCell(b: Builder, p: Plan, rooms: (cell: number) => Room[]): Run[] {
  const lists = FINE.map((e) => { const cells = new Map<number, number[]>(), index = e ? b.coarse(e) : b.index; for (let t = 0; t < index.length; t += 3) { const v = b.verts[index[t]].p, c = cellOf(p, v[0], v[1]); let list = cells.get(c); if (!list) cells.set(c, (list = [])); list.push(index[t], index[t + 1], index[t + 2]); } return cells; });
  b.index = [];
  return [...lists[0]].sort((x, y) => x[0] - y[0]).map(([cell, full]) => {
    const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
    for (const i of full) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], b.verts[i].p[k]); hi[k] = Math.max(hi[k], b.verts[i].p[k]); }
    const levels = lists.map((l) => { const list = l.get(cell) ?? [], first = b.index.length; for (const i of list) b.index.push(i); return { first, count: list.length }; });
    return { levels, rooms: rooms(cell), box: [lo, hi] };
  });
}
