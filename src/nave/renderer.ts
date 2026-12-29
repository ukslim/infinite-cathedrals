/** Owns the GPU side of the nave: volumes of light, the shadow map, windows, and the passes that make a frame. */
import type { V3 } from '../capital';
import type { Baker } from '../bake';
import { Builder, VERTEX_BYTES } from '../geometry/mesh';
import stoneCode from '../shaders/stone.wgsl?raw';
import lightCode from '../shaders/light.wgsl?raw';
import floodCode from '../shaders/flood.wgsl?raw';
import probeCode from '../shaders/probes.wgsl?raw';
import glassCode from '../shaders/glass.wgsl?raw';
import naveCode from '../shaders/nave.wgsl?raw';
import carvedCode from '../shaders/carved.wgsl?raw';
import postCode from '../shaders/post.wgsl?raw';
import { buildBay, buildEnd, buildNaveEnd, END_DEPTH, eyeOf, GREAT, panesOf, SISTERS, type Bay, type Lights } from './build';
import { Carvings, type Placed } from './carvings';
import { buildCrossing, buildFree, buildJunction } from './cross';
import { furnish, type Furniture } from './furnish';
import { drawBoard, drawLettering, PAGE, PANEL } from './inscriptions';
import { cellOf, eastEnd, farFromCrossing, GLASS_LAYER, glazing, layout, PANES, PLACES, type MeshName, type Part, type Room } from './layout';
import { planOf, type Plan } from './plan';
import { apart, Sight, type Eye } from './sight';
import { stream } from '../rng';
import { bayField, crossField, voxelise, type Voxels } from './voxels';

export interface Look { eye: V3; /** From +y, towards +x. */ yaw: number; pitch: number; /** Upright angle of view. */ fov: number }
export interface Sun { dir: V3; colour: V3; day: number }

const HDR: GPUTextureFormat = 'rgba16float', DEPTH: GPUTextureFormat = 'depth32float', SHADOW: [number, number] = [2048, 4096], GLASS: [number, number] = [1536, 3072], FRAME = 4096, WIDE = 4096;
const VERTEX: GPUVertexBufferLayout = { arrayStride: VERTEX_BYTES, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'unorm16x2' }, { shaderLocation: 2, offset: 16, format: 'uint32' }, { shaderLocation: 3, offset: 20, format: 'float32x2' }] };
/** Points at which bounced light is gathered: in one bay, and in the crossing with its transepts. */
const PROBES: Record<Store, [number, number, number]> = { bay: [60, 12, 52], cross: [76, 28, 54] };
type Store = 'bay' | 'cross';
const STORES: Store[] = ['bay', 'cross'];

interface Loaded { vertices: GPUBuffer; index: GPUBuffer; count: number }
/** A run of an index list that can be left out by itself: what it belongs to, and the box round it. */
interface Run { first: number; count: number; rooms: Room[]; box: [V3, V3] }
/** How far, in metres, each coarser version of a bay may stray from the full one. */
const ERRORS = [0, 0.0025, 0.008, 0.025];

type Pipes = 'first' | 'firstOnce' | 'wide' | 'stone' | 'once' | 'glass' | 'carved' | 'stoneR' | 'onceR' | 'glassR' | 'carvedR' | 'stoneFar' | 'onceFar' | 'carvedFar' | 'stoneRFar' | 'onceRFar' | 'carvedRFar' | 'shadow' | 'haze' | 'gatherUp' | 'half' | 'widen' | 'show' | 'paint' | 'shrink' | 'shrinkLetters';

export class Nave {
  readonly plan: Plan;
  readonly bay: Bay;
  readonly furniture: Furniture;
  readonly parts: Part[];
  /** For tests: draw everything on the screen, even what is hidden, and all of it with the full shaders. */ showAll = false;
  /** What the last frame drew of the room itself. */ readonly drawn = { parts: 0, triangles: 0, furnishings: 0, carvings: 0 };
  carvings!: Carvings;
  /** Each piece of the building once, from full detail to plain, and its roofs. */
  private stones = {} as Record<MeshName, Loaded[]>; private roofs: Partial<Record<MeshName, Loaded>> = {};
  private things!: Loaded; private thingRuns: Run[] = []; private panes!: Loaded; private paneRuns: Run[] = [];
  private voxels: Record<Store, Voxels>;
  private volumes!: Record<Store, GPUTexture>;
  private bounce!: Record<Store, GPUTexture[][]>;
  private shadow!: GPUTexture; private wideMap!: GPUTexture; private glass!: GPUTexture; private lettering!: GPUTexture; private painting!: GPUTexture;
  private frames: GPUBuffer[] = []; /** By which half of each store of light holds the latest, then by frame. */ private groups: GPUBindGroup[][][] = [];
  private probeGroups!: Record<Store, GPUBindGroup[]>; private probeJobs!: Record<Store, GPUBuffer>; private filmSettings!: GPUBuffer;
  private adapted = false; private metered = 0;
  private side: Record<Store, number> = { bay: 0, cross: 0 }; private phase = 0; private count = 0; private accumulated = 0;
  private sizes = ''; private t: Record<string, GPUTexture> = {}; private post: Record<string, GPUBindGroup> = {}; private bloom: GPUTexture[] = [];
  private exposure = 6; private metering = false;
  private shadowFor = ''; private wideFor = ''; private wide: number[] = []; private wideParts: number[] = []; private lastLook = '';
  readonly ms: Record<string, number> = {};

  static layouts(d: GPUDevice) {
    const F = GPUShaderStage.FRAGMENT, C = GPUShaderStage.COMPUTE, V = GPUShaderStage.VERTEX, tex = (binding: number, visibility: number, viewDimension: GPUTextureViewDimension = '2d', sampleType: GPUTextureSampleType = 'float', multisampled = false): GPUBindGroupLayoutEntry => ({ binding, visibility, texture: { viewDimension, sampleType, multisampled } });
    return {
      frame: d.createBindGroupLayout({ entries: [{ binding: 0, visibility: F | C | V, buffer: {} }, ...[1, 2, 3, 4].map((b) => tex(b, F | C, '3d')), { binding: 5, visibility: F | C, sampler: {} }, tex(6, F | C, '2d', 'depth'), { binding: 7, visibility: F | C, sampler: { type: 'comparison' } }, tex(8, F | C, '2d-array'), { binding: 9, visibility: F | C, sampler: {} }, ...[10, 11, 12, 13].map((b) => tex(b, F | C, '3d')), tex(14, F | C, '2d', 'depth')] }),
      only: d.createBindGroupLayout({ entries: [{ binding: 0, visibility: F | V, buffer: {} }] }),
      room: d.createBindGroupLayout({ entries: [tex(0, F), tex(1, F, '2d-array'), tex(2, F), tex(3, F, '2d-array')] }),
      carved: d.createBindGroupLayout({ entries: [{ binding: 0, visibility: F | V, buffer: {} }, tex(1, F, '3d')] }),
      post: d.createBindGroupLayout({ entries: [tex(0, F), tex(1, F, '2d', 'depth', true), tex(2, F), tex(3, F), { binding: 4, visibility: F, buffer: {} }] }),
      flood: d.createBindGroupLayout({ entries: [{ binding: 0, visibility: C, buffer: {} }, { binding: 1, visibility: C, buffer: { type: 'read-only-storage' } }, { binding: 2, visibility: C, buffer: { type: 'read-only-storage' } }, { binding: 3, visibility: C, buffer: { type: 'storage' } }, { binding: 4, visibility: C, storageTexture: { format: HDR, viewDimension: '3d' } }] }),
      probes: d.createBindGroupLayout({ entries: [{ binding: 0, visibility: C, buffer: {} }, ...[1, 2, 3].map((binding): GPUBindGroupLayoutEntry => ({ binding, visibility: C, storageTexture: { format: HDR, viewDimension: '3d' } }))] }),
      paint: d.createBindGroupLayout({ entries: [{ binding: 0, visibility: F, buffer: {} }] }),
      shrink: d.createBindGroupLayout({ entries: [tex(1, F), { binding: 2, visibility: F, sampler: {} }] }),
    };
  }
  /** Shaders are the same for every salt, so they are made once. */
  static async pipes(d: GPUDevice, l: ReturnType<typeof Nave.layouts>, screen: GPUTextureFormat) {
    const module = (label: string, ...code: string[]) => d.createShaderModule({ label, code: code.join('\n') }), light = module('nave', stoneCode, lightCode, naveCode), carved = module('carved', stoneCode, lightCode, carvedCode), film = module('post', stoneCode, lightCode, postCode), paint = module('glass', stoneCode, glassCode), flood = module('flood', floodCode), probes = module('probes', stoneCode, lightCode, probeCode);
    const lay = (...g: GPUBindGroupLayout[]) => d.createPipelineLayout({ bindGroupLayouts: g }), depth = (): GPUDepthStencilState => ({ format: DEPTH, depthCompare: 'greater-equal', depthWriteEnabled: true });
    // Depth alone, drawn first, so that the costly shading is done only once for each pixel.
    const first = (entryPoint: string) => d.createRenderPipelineAsync({ label: `first ${entryPoint}`, layout: lay(l.frame), vertex: { module: light, entryPoint, buffers: [VERTEX] }, fragment: { module: light, entryPoint: 'fsNothing', targets: [{ format: HDR, writeMask: 0 }] }, primitive: { cullMode: 'back' }, depthStencil: depth(), multisample: { count: 4 } });
    const solid = (m: GPUShaderModule, vs: string, fs: string, g: GPUBindGroupLayout, buffers: GPUVertexBufferLayout[], mirrored: boolean, crossing = true) => d.createRenderPipelineAsync({
      label: vs + fs, layout: lay(l.frame, g), vertex: { module: m, entryPoint: vs, buffers }, fragment: { module: m, entryPoint: fs, targets: [{ format: HDR }], constants: { CROSSING: crossing ? 1 : 0 } },
      primitive: { cullMode: mirrored ? 'front' : 'back' }, depthStencil: depth(), multisample: { count: mirrored ? 1 : 4 },
    });
    const flat = (m: GPUShaderModule, entryPoint: string, layout: GPUPipelineLayout, format: GPUTextureFormat) => d.createRenderPipelineAsync({ label: entryPoint, layout, vertex: { module: m, entryPoint: 'vs' }, fragment: { module: m, entryPoint, targets: [{ format }] } });
    const small: GPUVertexBufferLayout = { arrayStride: 16, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'uint32' }] }, p = lay(l.frame, l.post);
    const jobs: Record<Pipes, Promise<GPURenderPipeline>> = {
      first: first('vs'), firstOnce: first('vsOnce'),
      stone: solid(light, 'vs', 'fs', l.room, [VERTEX], false), once: solid(light, 'vsOnce', 'fs', l.room, [VERTEX], false), glass: solid(light, 'vsOnce', 'fsGlass', l.room, [VERTEX], false), carved: solid(carved, 'vs', 'fs', l.carved, [small], false),
      stoneFar: solid(light, 'vs', 'fs', l.room, [VERTEX], false, false), onceFar: solid(light, 'vsOnce', 'fs', l.room, [VERTEX], false, false), carvedFar: solid(carved, 'vs', 'fs', l.carved, [small], false, false),
      stoneR: solid(light, 'vs', 'fs', l.room, [VERTEX], true), onceR: solid(light, 'vsOnce', 'fs', l.room, [VERTEX], true), glassR: solid(light, 'vsOnce', 'fsGlass', l.room, [VERTEX], true), carvedR: solid(carved, 'vs', 'fs', l.carved, [small], true),
      stoneRFar: solid(light, 'vs', 'fs', l.room, [VERTEX], true, false), onceRFar: solid(light, 'vsOnce', 'fs', l.room, [VERTEX], true, false), carvedRFar: solid(carved, 'vs', 'fs', l.carved, [small], true, false),
      shadow: d.createRenderPipelineAsync({ label: 'shadow', layout: lay(l.only), vertex: { module: light, entryPoint: 'vsShadow', buffers: [VERTEX] }, depthStencil: depth() }),
      wide: d.createRenderPipelineAsync({ label: 'wide shadow', layout: lay(l.only), vertex: { module: light, entryPoint: 'vsWide', buffers: [VERTEX] }, depthStencil: depth() }),
      haze: flat(film, 'haze', p, HDR), gatherUp: flat(film, 'gatherUp', p, HDR), half: flat(film, 'half', p, HDR), widen: flat(film, 'widen', p, HDR), show: flat(film, 'show', p, screen),
      paint: flat(paint, 'fs', lay(l.paint), 'rgba8unorm-srgb'), shrink: flat(paint, 'shrink', lay(l.shrink), 'rgba8unorm-srgb'), shrinkLetters: flat(paint, 'shrink', lay(l.shrink), 'r8unorm'),
    };
    const compute = (m: GPUShaderModule, entryPoint: string, layout: GPUPipelineLayout) => d.createComputePipelineAsync({ label: entryPoint, layout, compute: { module: m, entryPoint } });
    const names = Object.keys(jobs) as Pipes[], made = await Promise.all(names.map((n) => jobs[n])), [start, spread, finish, gather] = await Promise.all([compute(flood, 'start', lay(l.flood)), compute(flood, 'spread', lay(l.flood)), compute(flood, 'finish', lay(l.flood)), compute(probes, 'gather', lay(l.frame, l.probes))]);
    return { draw: Object.fromEntries(names.map((n, i) => [n, made[i]])) as Record<Pipes, GPURenderPipeline>, start, spread, finish, gather };
  }

  constructor(private d: GPUDevice, private l: ReturnType<typeof Nave.layouts>, private p: Awaited<ReturnType<typeof Nave.pipes>>, baker: Baker, salt: string) {
    const time = <T>(name: string, f: () => T) => { const t = performance.now(), r = f(); this.ms[name] = performance.now() - t; return r; };
    const plan = (this.plan = planOf(salt)), c = plan.cross;
    this.parts = layout(plan);
    if (this.parts.length > PLACES) throw new Error('More pieces than places for them');
    this.bay = time('stone', () => buildBay(plan));
    const more = time('crossing', () => ({ junction: buildJunction(plan), free: buildFree(plan), crossing: buildCrossing(plan), end: buildNaveEnd(plan) })), ends = { sisters: buildEnd(plan, SISTERS, plan.wall.nave, 5.6, 8), gable: buildEnd(plan, GREAT, plan.wall.nave, 5.6, 8) };
    const bays: Partial<Record<MeshName, Bay>> = { bay: this.bay, ...more }, stone: Record<MeshName, Builder> = { bay: this.bay.stone, junction: more.junction.stone, free: more.free.stone, crossing: more.crossing.stone, end: more.end.stone, ...ends };
    this.furniture = time('furniture', () => furnish(plan));
    const names = Object.keys(stone) as MeshName[], plain = time('plainer', () => Object.fromEntries(names.map((n) => [n, ERRORS.map((e) => (e ? stone[n].coarse(e) : stone[n].index))])) as Record<MeshName, number[][]>);
    this.voxels = time('voxels', () => ({
      bay: voxelise(bayField(plan), [{ b: this.bay.stone }, { b: this.bay.blockers }]),
      // The quarter that runs south and east, with the first bays of the eastern arm.
      cross: voxelise(crossField(plan), this.parts.filter((q) => q.box[1][0] > 0 && q.box[1][1] > c.y && q.box[0][0] < c.gable + 1 && q.box[0][1] < c.y + 9 && q.mesh !== 'sisters').flatMap((q) => {
        const cos = [1, 0, -1, 0][q.quarters], sin = [0, 1, 0, -1][q.quarters], move = (v: V3): V3 => [cos * v[0] - sin * v[1] + q.at[0], sin * v[0] + cos * v[1] + q.at[1] - c.y, v[2]], roof = bays[q.mesh]?.blockers;
        return [{ b: stone[q.mesh], index: plain[q.mesh][2], move }, ...(roof ? [{ b: roof, move }] : [])];
      })),
    }));
    time('upload', () => {
      for (const n of names) { const full = this.load(stone[n]); this.stones[n] = plain[n].map((list, i) => { if (!i) return full; const index = Uint32Array.from(list); return { vertices: full.vertices, index: this.buffer(index, GPUBufferUsage.INDEX), count: index.length }; }); if (bays[n]) this.roofs[n] = this.load(bays[n].blockers); }
      const rooms = (cell: number): Room[] => this.parts.find((q) => q.cell === cell)!.rooms;
      this.thingRuns = sortByCell(this.furniture.mesh, plan, rooms); this.things = this.load(this.furniture.mesh);
      const g = glazing(plan, this.parts, this.furniture.bays.map((b) => b.windows)); this.panes = this.load(g.mesh);
      g.owner.forEach((o, i) => { const last = this.paneRuns.at(-1), part = this.parts[o]; if (last && last.box === part.box) last.count += 6; else this.paneRuns.push({ first: i * 6, count: 6, rooms: part.rooms, box: part.box }); });
      this.volumes = { bay: this.flood(this.voxels.bay, true), cross: this.flood(this.voxels.cross, false) }; this.windows();
    });
    time('writing', () => this.write());
    const A = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING, pair = <T>(make: (s: Store) => T) => ({ bay: make('bay'), cross: make('cross') });
    this.shadow = d.createTexture({ size: SHADOW, format: DEPTH, usage: A }); this.wideMap = d.createTexture({ size: [WIDE, WIDE], format: DEPTH, usage: A });
    // Whatever might stand between the crossing and the sun.
    this.wideParts = this.parts.flatMap((q, i) => (q.rooms.includes('crossing') || Math.abs(q.at[1] - c.y) < c.half + 4 * plan.bay ? [i] : []));
    this.bounce = pair((s) => [0, 1].map(() => [0, 1, 2].map(() => d.createTexture({ size: PROBES[s], dimension: '3d', format: HDR, usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING }))));
    const U = GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST;
    this.frames = [0, 1, 2].map(() => d.createBuffer({ size: FRAME, usage: U })); this.probeJobs = pair(() => d.createBuffer({ size: 48, usage: U })); this.filmSettings = d.createBuffer({ size: 16, usage: U });
    const wrapY = d.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeV: 'repeat' }), compare = d.createSampler({ compare: 'greater-equal', magFilter: 'linear', minFilter: 'linear', addressModeU: 'repeat' }), filtered = d.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' });
    const many = (first: number, list: GPUTexture[]) => list.map((t, i) => ({ binding: first + i, resource: t.createView() }));
    this.groups = this.bounce.bay.map((b) => this.bounce.cross.map((x) => this.frames.map((buffer) => d.createBindGroup({ layout: l.frame, entries: [{ binding: 0, resource: { buffer } }, ...many(1, [this.volumes.bay, ...b]), { binding: 5, resource: wrapY }, ...many(6, [this.shadow]), { binding: 7, resource: compare }, ...many(8, [this.glass]), { binding: 9, resource: filtered }, ...many(10, [this.volumes.cross, ...x, this.wideMap])] }))));
    this.probeGroups = pair((s) => this.bounce[s].map((b) => d.createBindGroup({ layout: l.probes, entries: [{ binding: 0, resource: { buffer: this.probeJobs[s] } }, ...many(1, b)] })));
    const sites = this.parts.flatMap((q, part): Placed[] => {
      const cos = [1, 0, -1, 0][q.quarters], sin = [0, 1, 0, -1][q.quarters];
      return (bays[q.mesh]?.sites ?? []).map((site) => ({ site, where: q.address, part, at: [cos * site.at[0] - sin * site.at[1] + q.at[0], sin * site.at[0] + cos * site.at[1] + q.at[1], site.at[2]], yaw: site.yaw + (q.quarters * Math.PI) / 2 }));
    });
    this.carvings = new Carvings(d, baker, l.carved, salt, sites);
  }

  /** Draw the inscriptions and painted boards, one after another on the same canvas, into stacks of pictures. */
  private write() {
    const { d } = this, { letterings, boards } = this.furniture, use = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT, page = document.createElement('canvas'), panel = document.createElement('canvas');
    [page.width, page.height] = PAGE; panel.width = panel.height = PANEL;
    for (const c of [page, panel]) c.getContext('2d', { willReadFrequently: false });
    this.lettering = d.createTexture({ size: [...PAGE, Math.max(2, letterings.length)], mipLevelCount: 9, format: 'r8unorm', usage: use });
    this.painting = d.createTexture({ size: [PANEL, PANEL, Math.max(2, boards.length)], mipLevelCount: 8, format: 'rgba8unorm-srgb', usage: use });
    letterings.forEach((l, i) => { drawLettering(page, l); d.queue.copyExternalImageToTexture({ source: page }, { texture: this.lettering, origin: [0, 0, i] }, PAGE); this.shrink(this.lettering, i, 9, 'shrinkLetters'); });
    boards.forEach((b, i) => { drawBoard(panel, b); d.queue.copyExternalImageToTexture({ source: panel }, { texture: this.painting, origin: [0, 0, i] }, [PANEL, PANEL]); this.shrink(this.painting, i, 8); });
  }
  private load(b: Builder): Loaded {
    const { vertices, index } = b.pack();
    return { vertices: this.buffer(vertices, GPUBufferUsage.VERTEX), index: this.buffer(index, GPUBufferUsage.INDEX), count: index.length };
  }
  private buffer(data: ArrayBuffer | Uint32Array<ArrayBuffer>, usage: number) { const g = this.d.createBuffer({ size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST }); this.d.queue.writeBuffer(g, 0, data); return g; }
  private flood(v: Voxels, wraps: boolean): GPUTexture {
    const { d, l, p } = this, n = v.cells.byteLength, S = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST;
    const cells = d.createBuffer({ size: n, usage: S }), two = [0, 1].map(() => d.createBuffer({ size: n, usage: S })), temp: GPUBuffer[] = [cells, ...two];
    d.queue.writeBuffer(cells, 0, v.cells);
    const volume = d.createTexture({ size: v.dims, dimension: '3d', format: HDR, usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING });
    const enc = d.createCommandEncoder(), pass = enc.beginComputePass(), groups = v.dims.map((x) => Math.ceil(x / 4)) as [number, number, number];
    let from = 0;
    const run = (pipe: GPUComputePipeline, step: number) => {
      const job = d.createBuffer({ size: 48, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }), raw = new ArrayBuffer(48);
      new Uint32Array(raw).set([...v.dims, step]); new Float32Array(raw).set([...v.voxel, wraps ? 1 : 0, ...this.plan.stone], 4); d.queue.writeBuffer(job, 0, raw); temp.push(job);
      pass.setPipeline(pipe); pass.setBindGroup(0, d.createBindGroup({ layout: l.flood, entries: [job, cells, two[from], two[1 - from]].map((buffer, binding): GPUBindGroupEntry => ({ binding, resource: { buffer } })).concat([{ binding: 4, resource: volume.createView() }]) }));
      pass.dispatchWorkgroups(...groups); from = 1 - from;
    };
    run(p.start, 0);
    for (const step of [128, 64, 32, 16, 8, 4, 2, 1, 1]) run(p.spread, step);
    run(p.finish, 0);
    pass.end(); d.queue.submit([enc.finish()]);
    temp.forEach((b) => b.destroy());
    return volume;
  }
  private windows() {
    const { d, l, p, plan } = this, panes = panesOf(plan), levels = 11, a = plan.aisle, c = plan.clerestory, eye = eyeOf(plan), g = stream(plan.salt, 'nave', 'glass');
    this.glass = d.createTexture({ size: [...GLASS, PANES], mipLevelCount: levels, format: 'rgba8unorm-srgb', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
    const enc = d.createCommandEncoder(), rich = g.range(0.3, 1);
    for (let i = 0; i < PANES; i++) {
      const r = panes.aisle, q = panes.clerestory, w = a.window, seed = g.range(1, 40), G = GLASS_LAYER, great: Record<number, [Lights, boolean]> = { [G.west]: [GREAT, plan.ruby], [G.east]: [GREAT, plan.ruby], [G.gable]: [GREAT, !plan.ruby], [G.sisters]: [SISTERS, false] };
      const e = great[i], data = e ? [...e[0].picture, i === G.sisters ? 1 : 2, e[0].a, e[0].r, e[0].spring, e[0].sill + 0.15, e[0].count, e[0].gap, e[0].middle, e[1] ? 1 : 0, 0, 0, seed, 1] : i < 2 || i > 5 ? [r.a, r.z0, r.z1, i < 2 ? 0 : i - 3, w.a, w.r, w.spring, a.sill + 0.3, w.a / 2 - 0.02, (w.a / 2) * (w.r / w.a), w.spring - 0.12, plan.ruby ? 0 : 1, eye.z, eye.r, seed, rich] : [q.a, q.z0, q.z1, 1, c.arch.a, c.arch.r, c.arch.spring, c.sill + 0.09, c.lights, c.gap, c.taller, 0, 0, 0, seed, 0];
      const buffer = d.createBuffer({ size: 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
      d.queue.writeBuffer(buffer, 0, Float32Array.from(data));
      const pass = enc.beginRenderPass({ colorAttachments: [{ view: this.glass.createView({ dimension: '2d', baseArrayLayer: i, arrayLayerCount: 1, baseMipLevel: 0, mipLevelCount: 1 }), loadOp: 'clear', storeOp: 'store' }] });
      pass.setPipeline(p.draw.paint); pass.setBindGroup(0, d.createBindGroup({ layout: l.paint, entries: [{ binding: 0, resource: { buffer } }] })); pass.draw(3); pass.end();
    }
    d.queue.submit([enc.finish()]);
    for (let i = 0; i < PANES; i++) this.shrink(this.glass, i, levels);
  }
  private shrink(t: GPUTexture, layer: number, levels: number, name: Pipes = 'shrink') {
    const { d, l, p } = this, enc = d.createCommandEncoder(), soft = d.createSampler({ magFilter: 'linear', minFilter: 'linear' }), view = (k: number) => t.createView({ dimension: '2d', baseArrayLayer: layer, arrayLayerCount: 1, baseMipLevel: k, mipLevelCount: 1 });
    for (let k = 1; k < levels; k++) {
      const pass = enc.beginRenderPass({ colorAttachments: [{ view: view(k), loadOp: 'clear', storeOp: 'store' }] });
      pass.setPipeline(p.draw[name]); pass.setBindGroup(0, d.createBindGroup({ layout: l.shrink, entries: [{ binding: 1, resource: view(k - 1) }, { binding: 2, resource: soft }] })); pass.draw(3); pass.end();
    }
    d.queue.submit([enc.finish()]);
  }

  private resize(w: number, h: number) {
    if (this.sizes === `${w}x${h}`) return;
    this.sizes = `${w}x${h}`;
    for (const t of [...Object.values(this.t), ...this.bloom]) t.destroy();
    const { d, l } = this, A = GPUTextureUsage.RENDER_ATTACHMENT, T = GPUTextureUsage.TEXTURE_BINDING, make = (k: number, format: GPUTextureFormat, usage: number, sampleCount = 1, mipLevelCount = 1) => d.createTexture({ size: [Math.max(1, Math.ceil(w / k)), Math.max(1, Math.ceil(h / k))], format, usage, sampleCount, mipLevelCount });
    this.t = { many: make(1, HDR, A, 4), depth: make(1, DEPTH, A | T, 4), one: make(1, HDR, A | T), dust: make(2, HDR, A | T), old: make(1, HDR, A | T), fresh: make(1, HDR, A | T), mirror: make(2, HDR, A | T), mirrorDepth: make(2, DEPTH, A), pool: make(this.furniture.pool ? 1 : 8, HDR, A | T), poolDepth: make(this.furniture.pool ? 1 : 8, DEPTH, A) };
    this.bloom = Array.from({ length: 6 }, (_, i) => make(2 ** (i + 1), HDR, A | T | GPUTextureUsage.COPY_SRC));
    this.bloom.push(...Array.from({ length: 5 }, (_, i) => make(2 ** (i + 1), HDR, A | T)));
    const group = (picture: GPUTexture, before: GPUTexture, dust = this.t.dust) => d.createBindGroup({ layout: l.post, entries: [{ binding: 0, resource: picture.createView() }, { binding: 1, resource: this.t.depth.createView() }, { binding: 2, resource: dust.createView() }, { binding: 3, resource: before.createView() }, { binding: 4, resource: { buffer: this.filmSettings } }] });
    this.post = { haze: group(this.t.one, this.t.old, this.t.old), add0: group(this.t.one, this.t.old), add1: group(this.t.one, this.t.fresh) };
    for (const [k, src] of [['0', this.t.fresh], ['1', this.t.old]] as const) { this.post[`half${k}`] = group(src, this.t.one); this.post[`show${k}`] = group(src, this.bloom[6]); }
    for (let i = 1; i < 6; i++) this.post[`down${i}`] = group(this.bloom[i - 1], this.t.one);
    for (let i = 4; i >= 0; i--) this.post[`up${i}`] = group(this.bloom[i], i === 4 ? this.bloom[5] : this.bloom[7 + i]);
    // While a mirror is being drawn it cannot be read, so something else is bound in its place.
    const room = (mirror: GPUTexture, pool: GPUTexture) => d.createBindGroup({ layout: l.room, entries: [mirror, this.lettering, pool, this.painting].map((t, binding) => ({ binding, resource: t.createView({ dimension: binding % 2 ? '2d-array' : '2d' }) })) });
    this.post.room = room(this.t.mirror, this.t.pool); this.post.roomR = room(this.t.one, this.t.one);
    this.accumulated = 0;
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
  /** The matrix of the crossing's shadow map: straight along the sun, and just large enough. */
  private aimWide(sun: V3) {
    const l = Math.hypot(sun[0], sun[1]), r: V3 = [-sun[1] / l, sun[0] / l, 0], u: V3 = [-r[1] * sun[2], r[0] * sun[2], r[1] * sun[0] - r[0] * sun[1]], corners = this.wideParts.flatMap((i) => { const [lo, hi] = this.parts[i].box; return Array.from({ length: 8 }, (_, k): V3 => [k & 1 ? hi[0] : lo[0], k & 2 ? hi[1] : lo[1], k & 4 ? hi[2] : lo[2]]); }), size: number[] = [];
    this.wide = [r, u, sun].flatMap((a) => { const d = corners.map((c) => c[0] * a[0] + c[1] * a[1] + c[2] * a[2]), lo = Math.min(...d) - 0.5, s = Math.max(...d) + 0.5 - lo; size.push(s); return [a[0] / s, a[1] / s, a[2] / s, -lo / s]; }).concat(size, 0);
  }
  private writeFrame(which: number, k: Look, sun: Sun, w: number, h: number, jitter: [number, number]) {
    if (!which) this.aimWide(sun.dir);
    const { plan } = this, v = this.voxels.bay, x = this.voxels.cross, c = plan.cross, m = which ? -1 : 1, plane = which === 2 ? this.furniture.pool!.at[2] : 0, b = this.basis(k), flip = (a: V3): V3 => [a[0], a[1], a[2] * m], eye: V3 = which ? [k.eye[0], k.eye[1], 2 * plane - k.eye[2]] : k.eye, r = flip(b.right), u = flip(b.up), z = flip(b.back), ty = Math.tan(k.fov / 2), tx = (ty * w) / h;
    const dot = (a: V3) => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2], jx = jitter[0] / w * 2, jy = jitter[1] / h * 2, near = 0.05, f = new Float32Array(FRAME / 4);
    // Depth runs from 1 at the eye to 0 far away, which keeps it exact down the whole nave.
    const row = (a: V3, s: number, j: number) => [a[0] * s - z[0] * j, a[1] * s - z[1] * j, a[2] * s - z[2] * j, -dot(a) * s + dot(z) * j], X = row(r, 1 / tx, jx), Y = row(u, 1 / ty, jy);
    for (let i = 0; i < 4; i++) { f[i * 4] = X[i]; f[i * 4 + 1] = Y[i]; f[i * 4 + 2] = i === 3 ? near : 0; f[i * 4 + 3] = i === 3 ? dot(z) : -z[i]; }
    const s = sun.dir, ky = s[1] / s[0], kz = s[2] / s[0], g = panesOf(plan);
    f.set([...eye, (2 * ty) / h, ...r, tx, ...u, ty, ...z, this.count, ...s, plan.bay, ...sun.colour, (this.count * 0.61803) % 1, ky, kz, -13 * kz - 1, 13 * kz + plan.vault.ridge + 1], 16);
    f.set([g.aisle.x, g.clerestory.x, plan.strings[1] + 0.3, plan.warmth, g.aisle.a, g.aisle.z0, g.aisle.z1, plan.limewash, g.clerestory.a, g.clerestory.z0, g.clerestory.z1, -plan.reach, ...v.lo, plan.strings[1] + 0.12, ...v.size, 0.8, (-plan.reach - 0.5) * plan.bay, eastEnd(plan), 0, plan.painted, plane, 0, 0, 0, ...plan.stone, plan.floor, which ? 1 : 0, sun.day, w, h,
      c.y, c.half, c.ends[1], c.gable + END_DEPTH, c.glass, g.clerestory.x, c.tower.glass, c.tower.base, c.tower.up, c.tower.apart, c.ends.length - 2, c.quire, ...SISTERS.picture, GLASS_LAYER.sisters, ...GREAT.picture, GLASS_LAYER.gable,
      -x.size[0], -c.half - 2.7, x.lo[2], 0, 2 * x.size[0], 2 * c.half + 5.4, x.size[2], 0, ...x.size, 0, ...this.wide, ...Array.from({ length: PLACES }, (_, i) => { const q = this.parts[i]; return q ? [[1, 0, -1, 0][q.quarters], [0, 1, 0, -1][q.quarters], ...q.at] : [1, 0, 0, 0]; }).flat(),
      ...this.furniture.bays.flatMap((b) => [...[0, 1].flatMap((i) => { const q = b.boxes[i]; return q ? [...q.lo, 0, ...q.hi, 0] : [0, 0, -60, 0, 0, 0, -59, 0]; }), ...(b.ledger ? [b.ledger.x, b.ledger.y, b.ledger.half, b.ledger.layer] : [0, 0, 0, -1]), ...(b.candles ? [...b.candles.at, b.candles.strength] : [0, 0, 0, 0]), ...b.windows, 0, 0])], 44);
    this.d.queue.writeBuffer(this.frames[which], 0, f);
  }

  private frameGroup(which: number) { return this.groups[this.side.bay][this.side.cross][which]; }
  /** Let light bounce, in one of the two stores: a round that covers 1/`share` of the points. */
  private light(enc: GPUCommandEncoder, store: Store, share: number, blend: number) {
    const raw = new ArrayBuffer(48), dims = PROBES[store]; new Uint32Array(raw).set([...dims, this.phase++]); new Float32Array(raw)[4] = blend; new Uint32Array(raw)[5] = share; new Float32Array(raw).set([(this.phase * 0.7548) % 1, (this.phase * 0.5698) % 1], 6); new Uint32Array(raw)[8] = store === 'cross' ? 1 : 0;
    this.d.queue.writeBuffer(this.probeJobs[store], 0, raw);
    const pass = enc.beginComputePass();
    pass.setPipeline(this.p.gather); pass.setBindGroup(0, this.frameGroup(0)); pass.setBindGroup(1, this.probeGroups[store][1 - this.side[store]]);
    pass.dispatchWorkgroups(...(dims.map((n) => Math.ceil(n / 4)) as V3)); pass.end();
    this.side[store] = 1 - this.side[store];
  }

  /** Bring the bounced light up to date before the first frame. */
  async settle(k: Look, sun: Sun, w: number, h: number) {
    this.writeFrame(0, k, sun, w, h, [0, 0]);
    for (let i = 0; i < 14; i++) {
      const enc = this.d.createCommandEncoder();
      if (!i) this.castShadows(enc, sun, true);
      for (const s of STORES) this.light(enc, s, 1, i < 6 ? 1 : 1 / (i - 4));
      this.d.queue.submit([enc.finish()]);
    }
    await this.d.queue.onSubmittedWorkDone();
  }
  /** Redraw the shadow maps if the sun has moved. The crossing's can wait while the crossing is out of sight, until the sun stops. */
  private castShadows(enc: GPUCommandEncoder, sun: Sun, crossing: boolean) {
    const key = sun.dir.join(), moved = key !== this.shadowFor, into = (map: GPUTexture, name: Pipes, draw: (put: (m: Loaded, count: number, first: number) => void) => void) => {
      const pass = enc.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: map.createView(), depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 0 } });
      pass.setPipeline(this.p.draw[name]); pass.setBindGroup(0, this.d.createBindGroup({ layout: this.l.only, entries: [{ binding: 0, resource: { buffer: this.frames[0] } }] }));
      draw((m, count, first) => { pass.setVertexBuffer(0, m.vertices); pass.setIndexBuffer(m.index, 'uint32'); pass.drawIndexed(m.count, count, 0, 0, first); });
      pass.end();
    };
    this.shadowFor = key;
    if (moved) into(this.shadow, 'shadow', (put) => { put(this.stones.bay[1], 13, 0); put(this.roofs.bay!, 13, 0); });
    if (key !== this.wideFor && (crossing || !moved)) { this.wideFor = key; into(this.wideMap, 'wide', (put) => { for (const i of this.wideParts) { const { mesh } = this.parts[i], roof = this.roofs[mesh]; put(this.stones[mesh][2], 1, i); if (roof) put(roof, 1, i); } }); }
    return moved;
  }

  /** Draw a frame. While nothing moves, frames are averaged, so the picture keeps getting cleaner. */
  draw(target: GPUTexture, k: Look, sun: Sun) {
    const { d, p } = this, { width: w, height: h } = target, aspect = w / h;
    this.resize(w, h);
    const here = JSON.stringify([k, sun, this.carvings.version]);
    if (here !== this.lastLook) { this.accumulated = 0; this.lastLook = here; }
    const still = this.accumulated, halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r - 0.5; };
    this.count++;
    const jitter: [number, number] = still ? [halton(still, 2), halton(still, 3)] : [0, 0];
    this.writeFrame(0, k, sun, w, h, jitter); this.writeFrame(1, k, sun, w, h, jitter); if (this.furniture.pool) this.writeFrame(2, k, sun, w, h, jitter);
    const b = this.basis(k), eye: Eye = { at: k.eye, ...b, tanX: Math.tan(k.fov / 2) * aspect, tanY: Math.tan(k.fov / 2) }, { plan, parts } = this, sight = new Sight(eye, plan, undefined, this.showAll);
    const enc = d.createCommandEncoder(), crossing = sight.rooms.crossing.length > 0, moved = this.castShadows(enc, sun, crossing);
    // Light is kept up to date only where it shows, one store at a time.
    if (still < 200) { const aisled = sight.rooms.nave.length + sight.rooms.quire.length > 0, s: Store = crossing && (!aisled || this.count % 2) ? 'cross' : 'bay'; this.light(enc, s, moved ? 2 : 4, moved ? 0.35 : 0.1); }
    const scale = (Math.tan(k.fov / 2) * 2) / h, ball = (c: V3, r: number): [V3, V3] => [c.map((x) => x - r) as V3, c.map((x) => x + r) as V3];
    this.carvings.update((c) => { const { rooms } = parts[c.part]; return { mm: Math.max(0.4, Math.hypot(c.at[0] - k.eye[0], c.at[1] - k.eye[1], c.at[2] - k.eye[2]) - 0.3) * scale, seen: sight.sees(rooms, ball(c.at, 0.5)), near: rooms.some((r) => sight.rooms[r].length) }; });
    const far = (c: { at: V3 }) => Math.hypot(c.at[0] - k.eye[0], c.at[1] - k.eye[1]), tidy = this.carvings.cut(enc, this.count < 8 ? 3e7 : 2.5e6), near = this.carvings.all.sort((x, y) => far(x) - far(y));

    // How plain each piece may be: its error must stay well under a pixel.
    const plain = (near: number, slack: number) => { let i = ERRORS.length - 1; while (i && ERRORS[i] > Math.max(0.3, near) * scale * slack) i--; return i; };
    const inView = (s: Sight, mirror?: number) => parts.flatMap((q, i) => (s.sees(q.rooms, q.box) ? [{ i, q, near: apart(mirror === undefined ? k.eye : [k.eye[0], k.eye[1], 2 * mirror - k.eye[2]], q.box) }] : [])).sort((x, y) => x.near - y.near);
    const floorInView = k.pitch - Math.atan(Math.tan(k.fov / 2) * Math.hypot(1, aspect)) < 0, pool = this.furniture.pool, poolInView = !!pool && k.eye[2] > pool.at[2] && sight.sees(['nave'], ball(pool.at, pool.long + 0.3));

    /** 0: the room itself. 1: upside down, for the floor. 2: the same, for the table of water. */
    const scene = (which: 0 | 1 | 2) => {
      const mirrored = which > 0, s = mirrored ? 'R' : '', plane = which === 2 ? pool!.at[2] : 0, eyes = mirrored ? new Sight(eye, plan, plane, this.showAll) : sight, shown = inView(eyes, mirrored ? plane : undefined), pass = enc.beginRenderPass({
        colorAttachments: [mirrored ? { view: (which === 1 ? this.t.mirror : this.t.pool).createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] } : { view: this.t.many.createView(), resolveTarget: this.t.one.createView(), loadOp: 'clear', storeOp: 'discard', clearValue: [0, 0, 0, 1] }],
        depthStencilAttachment: { view: (which === 1 ? this.t.mirrorDepth : which ? this.t.poolDepth : this.t.depth).createView(), depthLoadOp: 'clear', depthStoreOp: mirrored ? 'discard' : 'store', depthClearValue: 0 },
      });
      // Things far from the crossing are drawn without the part of the shader that deals with it.
      let set = ''; const use = (name: string, box: [V3, V3]) => { const far = `${name}Far` as Pipes, want = !this.showAll && far in p.draw && farFromCrossing(plan, sun.dir, box) ? far : (name as Pipes); if (want !== set) pass.setPipeline(p.draw[want]); set = want; };
      const stones = (name: Pipes) => { let n = 0; for (const { i, q, near } of shown) { use(name, q.box); const m = this.stones[q.mesh][plain(near, which === 1 ? 1.5 : 0.5)]; pass.setVertexBuffer(0, m.vertices); pass.setIndexBuffer(m.index, 'uint32'); pass.drawIndexed(m.count, 1, 0, 0, i); n += m.count / 3; } return n; };
      const runs = (name: Pipes, m: Loaded, list: Run[]) => { let n = 0; pass.setVertexBuffer(0, m.vertices); pass.setIndexBuffer(m.index, 'uint32'); for (const r of list) if (eyes.sees(r.rooms, r.box)) { use(name, r.box); pass.drawIndexed(r.count, 1, r.first); n += r.count / 3; } return n; };
      pass.setBindGroup(0, this.frameGroup(which));
      if (!mirrored) { this.drawn.furnishings = runs('firstOnce', this.things, this.thingRuns); this.drawn.triangles = stones('first'); this.drawn.parts = shown.length; this.drawn.carvings = 0; }
      for (const c of near) {
        if ((mirrored && (far(c) > 4 * plan.bay || k.pitch > 0.5)) || !eyes.sees(parts[c.part].rooms, ball(c.at, 0.5))) continue;
        if (!mirrored) this.drawn.carvings++;
        use(`carved${s}`, ball(c.at, 0.5)); pass.setBindGroup(1, c.bind!); pass.setVertexBuffer(0, c.made!.vertices); pass.setIndexBuffer(c.made!.index, 'uint32'); pass.drawIndexedIndirect(c.made!.draw, 0);
      }
      pass.setBindGroup(1, mirrored ? this.post.roomR : this.post.room);
      runs(`once${s}`, this.things, this.thingRuns); stones(`stone${s}`); runs(`glass${s}`, this.panes, this.paneRuns);
      pass.end();
    };
    if (floorInView) scene(1);
    if (poolInView) scene(2);
    scene(0);

    const flat = (name: Pipes, to: GPUTextureView, group: GPUBindGroup, load: GPULoadOp = 'clear') => { const pass = enc.beginRenderPass({ colorAttachments: [{ view: to, loadOp: load, storeOp: 'store' }] }); pass.setPipeline(p.draw[name]); pass.setBindGroup(0, this.frameGroup(0)); pass.setBindGroup(1, group); pass.draw(3); pass.end(); };
    const odd = this.count % 2, now = odd ? this.t.old : this.t.fresh;
    d.queue.writeBuffer(this.filmSettings, 0, Float32Array.from([this.exposure, 1 / (still + 1), 0.055, 0]));
    flat('haze', this.t.dust.createView(), odd ? this.post.haze : this.post.haze);
    flat('gatherUp', now.createView(), odd ? this.post.add1 : this.post.add0);
    flat('half', this.bloom[0].createView(), this.post[`half${odd}`]);
    for (let i = 1; i < 6; i++) flat('half', this.bloom[i].createView(), this.post[`down${i}`]);
    for (let i = 4; i >= 0; i--) flat('widen', this.bloom[6 + i].createView(), this.post[`up${i}`]);
    flat('show', target.createView(), this.post[`show${odd}`]);
    this.meter(enc);
    tidy.forEach((f) => f());
    this.accumulated = Math.min(this.accumulated + 1, 255);
  }
  /** The eye adapts: measure the picture a few times a second, and open or close the exposure. */
  private meter(enc: GPUCommandEncoder) {
    const t = this.bloom[5], { width: w, height: h } = t;
    if (this.metering) { this.d.queue.submit([enc.finish()]); return; }
    this.metering = true;
    const row = Math.ceil((w * 8) / 256) * 256, buffer = this.d.createBuffer({ size: row * h, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
    enc.copyTextureToBuffer({ texture: t }, { buffer, bytesPerRow: row }, [w, h]);
    this.d.queue.submit([enc.finish()]);
    buffer.mapAsync(GPUMapMode.READ).then(() => {
      const half = new Uint16Array(buffer.getMappedRange()), read = (x: number) => { const e = (x >> 10) & 31, m = x & 1023; return e ? 2 ** (e - 15) * (1 + m / 1024) : (2 ** -14 * m) / 1024; };
      let sum = 0, n = 0;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * row) / 2 + i * 4, l = 0.3 * read(half[k]) + 0.59 * read(half[k + 1]) + 0.11 * read(half[k + 2]), c = 1 - 0.7 * Math.hypot((i / w - 0.5) * 2, (j / h - 0.5) * 2) / 1.41; sum += Math.log(Math.min(l, 0.8) + 1e-4) * c; n += c; }
      const want = Math.min(40, Math.max(0.5, 0.15 / Math.exp(sum / n)));
      if (Number.isFinite(want)) { this.adapted = Math.abs(want / this.exposure - 1) < 0.03; this.exposure *= (want / this.exposure) ** (this.count < 30 ? 0.7 : Math.min(0.7, 1 - Math.exp((this.metered - performance.now()) / 280))); this.metered = performance.now(); }
      buffer.destroy(); this.metering = false;
    }).catch(() => { this.metering = false; });
  }
  /** Start averaging afresh. */
  again() { this.accumulated = 0; }
  /** Nothing in view still to be cut, the eye used to the light, and enough frames averaged to be free of grain. */
  get settled() { return this.adapted && this.accumulated > 15 && !this.carvings.waitingInView; }
  destroy() {
    this.carvings.destroy();
    for (const m of [...Object.values(this.stones).flat(), ...Object.values(this.roofs), this.things, this.panes]) { m.vertices.destroy(); m.index.destroy(); }
    for (const t of [...Object.values(this.volumes), this.shadow, this.wideMap, this.glass, this.lettering, this.painting, ...Object.values(this.bounce).flat(2), ...Object.values(this.t), ...this.bloom]) t.destroy();
    for (const b of [...this.frames, ...Object.values(this.probeJobs), this.filmSettings]) b.destroy();
  }
}
/** Put a mesh's triangles in order of the cell they stand in, so that each cell's can be drawn, or not, by itself. */
function sortByCell(b: Builder, p: Plan, rooms: (cell: number) => Room[]): Run[] {
  const cells = new Map<number, number[]>();
  for (let t = 0; t < b.index.length; t += 3) { const v = b.verts[b.index[t]].p, c = cellOf(p, v[0], v[1]); let list = cells.get(c); if (!list) cells.set(c, (list = [])); list.push(b.index[t], b.index[t + 1], b.index[t + 2]); }
  const runs: Run[] = []; let first = 0; b.index = [];
  for (const [cell, list] of [...cells].sort((x, y) => x[0] - y[0])) {
    const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
    for (const i of list) { b.index.push(i); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], b.verts[i].p[k]); hi[k] = Math.max(hi[k], b.verts[i].p[k]); } }
    runs.push({ first, count: list.length, rooms: rooms(cell), box: [lo, hi] }); first += list.length;
  }
  return runs;
}
