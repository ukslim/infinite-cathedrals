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
import { buildBay, buildEnd, eyeOf, type Bay } from './build';
import { Carvings } from './carvings';
import { furnish, type Furniture } from './furnish';
import { drawBoard, drawLettering, PAGE, PANEL } from './inscriptions';
import { planOf, type Plan } from './plan';
import { stream } from '../rng';
import { voxelise, type Voxels } from './voxels';

export interface Look { eye: V3; /** From +y, towards +x. */ yaw: number; pitch: number; /** Upright angle of view. */ fov: number }
export interface Sun { dir: V3; colour: V3; day: number }

const HDR: GPUTextureFormat = 'rgba16float', DEPTH: GPUTextureFormat = 'depth32float', SHADOW: [number, number] = [2048, 4096], GLASS: [number, number] = [1536, 3072], FRAME = 2048, PANES = 9;
const VERTEX: GPUVertexBufferLayout = { arrayStride: VERTEX_BYTES, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'unorm16x2' }, { shaderLocation: 2, offset: 16, format: 'uint32' }, { shaderLocation: 3, offset: 20, format: 'float32x2' }] };
/** The picture that covers the three lights of an end wall: half-width, bottom, top. */
const END = [3.6, 5.9, 16.2];
const PROBES: [number, number, number] = [60, 12, 52];

interface Loaded { vertices: GPUBuffer; index: GPUBuffer; count: number }
/** How far, in metres, each coarser version of a bay may stray from the full one. */
const ERRORS = [0, 0.0025, 0.008, 0.025];

type Pipes = 'first' | 'firstOnce' | 'firstEnd' | 'end' | 'endR' | 'endGlass' | 'endGlassR' | 'stone' | 'once' | 'glass' | 'carved' | 'stoneR' | 'onceR' | 'glassR' | 'carvedR' | 'shadow' | 'haze' | 'gatherUp' | 'half' | 'widen' | 'show' | 'paint' | 'shrink' | 'shrinkLetters';

export class Nave {
  readonly plan: Plan;
  readonly bay: Bay;
  readonly furniture: Furniture;
  readonly end: ReturnType<typeof buildEnd>;
  carvings!: Carvings;
  private stone!: Loaded[]; private unseen!: Loaded; private things!: Loaded; private endMesh!: Loaded;
  private voxels: Voxels;
  private volume!: GPUTexture;
  private bounce: GPUTexture[][] = [];
  private shadow!: GPUTexture; private glass!: GPUTexture; private lettering!: GPUTexture; private painting!: GPUTexture;
  private frames: GPUBuffer[] = []; private groups: GPUBindGroup[][] = [];
  private probeGroups: GPUBindGroup[] = []; private probeJob!: GPUBuffer; private filmSettings!: GPUBuffer;
  private side = 0; private phase = 0; private count = 0; private accumulated = 0;
  private sizes = ''; private t: Record<string, GPUTexture> = {}; private post: Record<string, GPUBindGroup> = {}; private bloom: GPUTexture[] = [];
  private exposure = 6; private metering = false;
  private shadowFor = ''; private lastLook = '';
  readonly ms: Record<string, number> = {};

  static layouts(d: GPUDevice) {
    const F = GPUShaderStage.FRAGMENT, C = GPUShaderStage.COMPUTE, V = GPUShaderStage.VERTEX, tex = (binding: number, visibility: number, viewDimension: GPUTextureViewDimension = '2d', sampleType: GPUTextureSampleType = 'float', multisampled = false): GPUBindGroupLayoutEntry => ({ binding, visibility, texture: { viewDimension, sampleType, multisampled } });
    return {
      frame: d.createBindGroupLayout({ entries: [{ binding: 0, visibility: F | C | V, buffer: {} }, ...[1, 2, 3, 4].map((b) => tex(b, F | C, '3d')), { binding: 5, visibility: F | C, sampler: {} }, tex(6, F | C, '2d', 'depth'), { binding: 7, visibility: F | C, sampler: { type: 'comparison' } }, tex(8, F | C, '2d-array'), { binding: 9, visibility: F | C, sampler: {} }] }),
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
    const solid = (m: GPUShaderModule, vs: string, fs: string, g: GPUBindGroupLayout, buffers: GPUVertexBufferLayout[], mirrored: boolean, topology: GPUPrimitiveTopology = 'triangle-list') => d.createRenderPipelineAsync({
      label: vs + fs, layout: lay(l.frame, g), vertex: { module: m, entryPoint: vs, buffers }, fragment: { module: m, entryPoint: fs, targets: [{ format: HDR }] },
      primitive: { topology, cullMode: topology === 'triangle-strip' ? 'none' : mirrored ? 'front' : 'back' }, depthStencil: depth(), multisample: { count: mirrored ? 1 : 4 },
    });
    const flat = (m: GPUShaderModule, entryPoint: string, layout: GPUPipelineLayout, format: GPUTextureFormat) => d.createRenderPipelineAsync({ label: entryPoint, layout, vertex: { module: m, entryPoint: 'vs' }, fragment: { module: m, entryPoint, targets: [{ format }] } });
    const small: GPUVertexBufferLayout = { arrayStride: 16, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'uint32' }] }, p = lay(l.frame, l.post);
    const jobs: Record<Pipes, Promise<GPURenderPipeline>> = {
      first: first('vs'), firstOnce: first('vsOnce'), firstEnd: first('vsEnd'),
      stone: solid(light, 'vs', 'fs', l.room, [VERTEX], false), once: solid(light, 'vsOnce', 'fs', l.room, [VERTEX], false), glass: solid(light, 'vsGlass', 'fsGlass', l.room, [], false, 'triangle-strip'), carved: solid(carved, 'vs', 'fs', l.carved, [small], false),
      end: solid(light, 'vsEnd', 'fs', l.room, [VERTEX], false), endR: solid(light, 'vsEnd', 'fs', l.room, [VERTEX], true), endGlass: solid(light, 'vsEndGlass', 'fsEndGlass', l.room, [], false, 'triangle-strip'), endGlassR: solid(light, 'vsEndGlass', 'fsEndGlass', l.room, [], true, 'triangle-strip'),
      stoneR: solid(light, 'vs', 'fs', l.room, [VERTEX], true), onceR: solid(light, 'vsOnce', 'fs', l.room, [VERTEX], true), glassR: solid(light, 'vsGlass', 'fsGlass', l.room, [], true, 'triangle-strip'), carvedR: solid(carved, 'vs', 'fs', l.carved, [small], true),
      shadow: d.createRenderPipelineAsync({ label: 'shadow', layout: lay(l.only), vertex: { module: light, entryPoint: 'vsShadow', buffers: [VERTEX] }, depthStencil: depth() }),
      haze: flat(film, 'haze', p, HDR), gatherUp: flat(film, 'gatherUp', p, HDR), half: flat(film, 'half', p, HDR), widen: flat(film, 'widen', p, HDR), show: flat(film, 'show', p, screen),
      paint: flat(paint, 'fs', lay(l.paint), 'rgba8unorm-srgb'), shrink: flat(paint, 'shrink', lay(l.shrink), 'rgba8unorm-srgb'), shrinkLetters: flat(paint, 'shrink', lay(l.shrink), 'r8unorm'),
    };
    const compute = (m: GPUShaderModule, entryPoint: string, layout: GPUPipelineLayout) => d.createComputePipelineAsync({ label: entryPoint, layout, compute: { module: m, entryPoint } });
    const names = Object.keys(jobs) as Pipes[], made = await Promise.all(names.map((n) => jobs[n])), [start, spread, finish, gather] = await Promise.all([compute(flood, 'start', lay(l.flood)), compute(flood, 'spread', lay(l.flood)), compute(flood, 'finish', lay(l.flood)), compute(probes, 'gather', lay(l.frame, l.probes))]);
    return { draw: Object.fromEntries(names.map((n, i) => [n, made[i]])) as Record<Pipes, GPURenderPipeline>, start, spread, finish, gather };
  }

  constructor(private d: GPUDevice, private l: ReturnType<typeof Nave.layouts>, private p: Awaited<ReturnType<typeof Nave.pipes>>, baker: Baker, salt: string) {
    const time = <T>(name: string, f: () => T) => { const t = performance.now(), r = f(); this.ms[name] = performance.now() - t; return r; };
    this.plan = planOf(salt);
    this.bay = time('stone', () => buildBay(this.plan));
    this.furniture = time('furniture', () => furnish(this.plan));
    this.end = buildEnd(this.plan);
    this.voxels = time('voxels', () => voxelise(this.plan, [this.bay.stone, this.bay.blockers]));
    time('upload', () => {
      const full = this.load(this.bay.stone);
      this.stone = ERRORS.map((e) => { if (!e) return full; const index = Uint32Array.from(this.bay.stone.coarse(e)); return { vertices: full.vertices, index: this.buffer(index, GPUBufferUsage.INDEX), count: index.length }; });
      this.unseen = this.load(this.bay.blockers); this.things = this.load(this.furniture.mesh); this.endMesh = this.load(this.end.stone);
      this.flood(); this.windows();
    });
    time('writing', () => this.write());
    this.shadow = d.createTexture({ size: SHADOW, format: DEPTH, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
    this.bounce = [0, 1].map(() => [0, 1, 2].map(() => d.createTexture({ size: PROBES, dimension: '3d', format: HDR, usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING })));
    const U = GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST;
    this.frames = [0, 1, 2].map(() => d.createBuffer({ size: FRAME, usage: U })); this.probeJob = d.createBuffer({ size: 32, usage: U }); this.filmSettings = d.createBuffer({ size: 16, usage: U });
    const wrapY = d.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeV: 'repeat' }), compare = d.createSampler({ compare: 'greater-equal', magFilter: 'linear', minFilter: 'linear', addressModeU: 'repeat' }), filtered = d.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' });
    this.groups = this.bounce.map((b) => this.frames.map((buffer) => d.createBindGroup({ layout: l.frame, entries: [{ binding: 0, resource: { buffer } }, { binding: 1, resource: this.volume.createView() }, ...b.map((t, i) => ({ binding: 2 + i, resource: t.createView() })), { binding: 5, resource: wrapY }, { binding: 6, resource: this.shadow.createView() }, { binding: 7, resource: compare }, { binding: 8, resource: this.glass.createView() }, { binding: 9, resource: filtered }] })));
    this.probeGroups = this.bounce.map((b) => d.createBindGroup({ layout: l.probes, entries: [{ binding: 0, resource: { buffer: this.probeJob } }, ...b.map((t, i) => ({ binding: 1 + i, resource: t.createView() }))] }));
    this.carvings = new Carvings(d, baker, l.carved, this.plan, this.bay.sites);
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
  private flood() {
    const { d, l, p, voxels: v } = this, n = v.cells.byteLength, S = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST;
    const cells = d.createBuffer({ size: n, usage: S }), two = [0, 1].map(() => d.createBuffer({ size: n, usage: S })), temp: GPUBuffer[] = [cells, ...two];
    d.queue.writeBuffer(cells, 0, v.cells);
    this.volume = d.createTexture({ size: v.dims, dimension: '3d', format: HDR, usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING });
    const enc = d.createCommandEncoder(), pass = enc.beginComputePass(), groups = v.dims.map((x) => Math.ceil(x / 4)) as [number, number, number];
    let from = 0;
    const run = (pipe: GPUComputePipeline, step: number) => {
      const job = d.createBuffer({ size: 48, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }), raw = new ArrayBuffer(48);
      new Uint32Array(raw).set([...v.dims, step]); new Float32Array(raw).set([...v.voxel, 0, ...this.plan.stone], 4); d.queue.writeBuffer(job, 0, raw); temp.push(job);
      pass.setPipeline(pipe); pass.setBindGroup(0, d.createBindGroup({ layout: l.flood, entries: [job, cells, two[from], two[1 - from]].map((buffer, binding): GPUBindGroupEntry => ({ binding, resource: { buffer } })).concat([{ binding: 4, resource: this.volume.createView() }]) }));
      pass.dispatchWorkgroups(...groups); from = 1 - from;
    };
    run(p.start, 0);
    for (const step of [64, 32, 16, 8, 4, 2, 1, 1]) run(p.spread, step);
    run(p.finish, 0);
    pass.end(); d.queue.submit([enc.finish()]);
    temp.forEach((b) => b.destroy());
  }
  private windows() {
    const { d, l, p, plan, bay } = this, levels = 11, a = plan.aisle, c = plan.clerestory, eye = eyeOf(plan), g = stream(plan.salt, 'nave', 'glass');
    this.glass = d.createTexture({ size: [...GLASS, PANES], mipLevelCount: levels, format: 'rgba8unorm-srgb', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
    const enc = d.createCommandEncoder(), rich = g.range(0.3, 1);
    for (let i = 0; i < PANES; i++) {
      const r = bay.glass.aisle, q = bay.glass.clerestory, w = a.window, seed = g.range(1, 40);
      const e = this.end.lights, data = i === 4 || i === 5 ? [END[0], END[1], END[2], 2, e[0][1], 2.35, 11.6, e[0][2], 3, 2.62, 2, plan.ruby ? 1 : 0, 0, 0, seed, 1] : i < 2 || i > 5 ? [r.a, r.z0, r.z1, i < 2 ? 0 : i - 3, w.a, w.r, w.spring, a.sill + 0.3, w.a / 2 - 0.02, (w.a / 2) * (w.r / w.a), w.spring - 0.12, plan.ruby ? 0 : 1, eye.z, eye.r, seed, rich] : [q.a, q.z0, q.z1, 1, c.arch.a, c.arch.r, c.arch.spring, c.sill + 0.09, c.lights, c.gap, c.taller, 0, 0, 0, seed, 0];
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
  private writeFrame(which: number, k: Look, sun: Sun, w: number, h: number, jitter: [number, number]) {
    const { plan, voxels: v, bay } = this, m = which ? -1 : 1, plane = which === 2 ? this.furniture.pool!.at[2] : 0, b = this.basis(k), flip = (a: V3): V3 => [a[0], a[1], a[2] * m], eye: V3 = which ? [k.eye[0], k.eye[1], 2 * plane - k.eye[2]] : k.eye, r = flip(b.right), u = flip(b.up), z = flip(b.back), ty = Math.tan(k.fov / 2), tx = (ty * w) / h;
    const dot = (a: V3) => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2], jx = jitter[0] / w * 2, jy = jitter[1] / h * 2, near = 0.05, f = new Float32Array(FRAME / 4);
    // Depth runs from 1 at the eye to 0 far away, which keeps it exact down the whole nave.
    const row = (a: V3, s: number, j: number) => [a[0] * s - z[0] * j, a[1] * s - z[1] * j, a[2] * s - z[2] * j, -dot(a) * s + dot(z) * j], X = row(r, 1 / tx, jx), Y = row(u, 1 / ty, jy);
    for (let i = 0; i < 4; i++) { f[i * 4] = X[i]; f[i * 4 + 1] = Y[i]; f[i * 4 + 2] = i === 3 ? near : 0; f[i * 4 + 3] = i === 3 ? dot(z) : -z[i]; }
    const s = sun.dir, ky = s[1] / s[0], kz = s[2] / s[0], g = bay.glass;
    f.set([...eye, (2 * ty) / h, ...r, tx, ...u, ty, ...z, this.count, ...s, plan.bay, ...sun.colour, (this.count * 0.61803) % 1, ky, kz, -13 * kz - 1, 13 * kz + plan.vault.ridge + 1], 16);
    f.set([g.aisle.x, g.clerestory.x, plan.strings[1] + 0.3, plan.warmth, g.aisle.a, g.aisle.z0, g.aisle.z1, plan.limewash, g.clerestory.a, g.clerestory.z0, g.clerestory.z1, -plan.reach, ...v.lo, plan.strings[1] + 0.12, ...v.size, 0.8, ...this.end.lights.flatMap((x) => x), (-plan.reach - 0.5) * plan.bay, (plan.reach + 0.5) * plan.bay, 0.62, plan.painted, ...END, plane, ...plan.stone, plan.floor, which ? 1 : 0, sun.day, w, h,
      ...this.furniture.bays.flatMap((b) => [...[0, 1].flatMap((i) => { const q = b.boxes[i]; return q ? [...q.lo, 0, ...q.hi, 0] : [0, 0, -60, 0, 0, 0, -59, 0]; }), ...(b.ledger ? [b.ledger.x, b.ledger.y, b.ledger.half, b.ledger.layer] : [0, 0, 0, -1]), ...(b.candles ? [...b.candles.at, b.candles.strength] : [0, 0, 0, 0]), ...b.windows, 0, 0])], 44);
    this.d.queue.writeBuffer(this.frames[which], 0, f);
  }

  /** Let light bounce: `passes` rounds, each covering 1/`share` of the points. */
  private light(enc: GPUCommandEncoder, share: number, blend: number) {
    const raw = new ArrayBuffer(32); new Uint32Array(raw).set([...PROBES, this.phase++]); new Float32Array(raw)[4] = blend; new Uint32Array(raw)[5] = share; new Float32Array(raw).set([(this.phase * 0.7548) % 1, (this.phase * 0.5698) % 1], 6);
    this.d.queue.writeBuffer(this.probeJob, 0, raw);
    const pass = enc.beginComputePass();
    pass.setPipeline(this.p.gather); pass.setBindGroup(0, this.groups[this.side][0]); pass.setBindGroup(1, this.probeGroups[1 - this.side]);
    pass.dispatchWorkgroups(...(PROBES.map((n) => Math.ceil(n / 4)) as [number, number, number])); pass.end();
    this.side = 1 - this.side;
  }

  /** Bring the bounced light up to date before the first frame. */
  async settle(k: Look, sun: Sun, w: number, h: number) {
    this.writeFrame(0, k, sun, w, h, [0, 0]);
    for (let i = 0; i < 14; i++) {
      const enc = this.d.createCommandEncoder();
      if (!i) this.castShadows(enc, sun);
      this.light(enc, 1, i < 6 ? 1 : 1 / (i - 4));
      this.d.queue.submit([enc.finish()]);
    }
    await this.d.queue.onSubmittedWorkDone();
  }
  private castShadows(enc: GPUCommandEncoder, sun: Sun) {
    const key = sun.dir.join();
    if (key === this.shadowFor) return false;
    this.shadowFor = key;
    const pass = enc.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: this.shadow.createView(), depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 0 } });
    pass.setPipeline(this.p.draw.shadow); pass.setBindGroup(0, this.d.createBindGroup({ layout: this.l.only, entries: [{ binding: 0, resource: { buffer: this.frames[0] } }] }));
    for (const m of [this.stone[1], this.unseen]) { pass.setVertexBuffer(0, m.vertices); pass.setIndexBuffer(m.index, 'uint32'); pass.drawIndexed(m.count, 13); }
    pass.end();
    return true;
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
    const enc = d.createCommandEncoder(), moved = this.castShadows(enc, sun);
    if (still < 200) this.light(enc, moved ? 2 : 4, moved ? 0.35 : 0.1);
    const scale = Math.tan(k.fov / 2) * 2 / h, middle = Math.round(k.eye[1] / this.plan.bay);
    const seen = (c: V3, r: number) => { const q = this.onScreen(k, aspect, c), m = 1 + r / (Math.max(q.z, 0.3) * Math.tan(k.fov / 2)); return q.z > -r && Math.abs(q.x) < m && Math.abs(q.y) < m; };
    this.carvings.update(-this.plan.reach, this.plan.reach, middle, (c) => ({ mm: Math.max(0.4, Math.hypot(c[0] - k.eye[0], c[1] - k.eye[1], c[2] - k.eye[2]) - 0.3) * scale, seen: seen(c, 0.5) }));
    const tidy = this.carvings.cut(enc, this.count < 8 ? 3e7 : 2.5e6), near = this.carvings.all.sort((a, b) => Math.abs(a.at[1] - k.eye[1]) - Math.abs(b.at[1] - k.eye[1]));

    // Which bays are in view, and how plain each may be: its error must stay well under a pixel.
    const { bay, reach, aisle, vault } = this.plan, inView = (from: number, to: number) => { const bays: { b: number; near: number }[] = []; for (let b = -reach; b <= reach; b++) {
      const near = Math.max(0.3, Math.abs(b * bay - k.eye[1]) - bay / 2), box: { z: number; x: number; y: number }[] = [];
      for (const x of [-aisle.glass, aisle.glass]) for (const y of [-0.5, 0.5]) for (const z of [from, to]) box.push(this.onScreen(k, aspect, [x, (b + y) * bay, z]));
      // Points behind the eye come out clamped, so judge by the planes themselves.
      const out = (f: (q: { z: number; x: number; y: number }) => boolean) => box.every(f), X = (q: { z: number; x: number }) => q.x * Math.max(q.z, 1e-3), Y = (q: { z: number; y: number }) => q.y * Math.max(q.z, 1e-3);
      if (out((q) => q.z < 0) || out((q) => X(q) > q.z) || out((q) => X(q) < -q.z) || out((q) => Y(q) > q.z) || out((q) => Y(q) < -q.z)) continue;
      bays.push({ b, near });
    } return bays.sort((x, y) => x.near - y.near); }, upright = inView(0, vault.ridge + 0.3), below = inView(-vault.ridge - 0.3, 0), pool = this.furniture.pool, poolInView = !!pool && k.eye[2] > pool.at[2] && seen(pool.at, pool.long + 0.3);
    const plain = (near: number, slack: number) => { let i = ERRORS.length - 1; while (i && ERRORS[i] > near * scale * slack) i--; return i; };
    const floorInView = k.pitch - Math.atan(Math.tan(k.fov / 2) * Math.hypot(1, aspect)) < 0;

    /** 0: the room itself. 1: upside down, for the floor. 2: the same, for the table of water. */
    const scene = (which: 0 | 1 | 2) => {
      const mirrored = which > 0, s = mirrored ? 'R' : '', pass = enc.beginRenderPass({
        colorAttachments: [mirrored ? { view: (which === 1 ? this.t.mirror : this.t.pool).createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] } : { view: this.t.many.createView(), resolveTarget: this.t.one.createView(), loadOp: 'clear', storeOp: 'discard', clearValue: [0, 0, 0, 1] }],
        depthStencilAttachment: { view: (which === 1 ? this.t.mirrorDepth : which ? this.t.poolDepth : this.t.depth).createView(), depthLoadOp: 'clear', depthStoreOp: mirrored ? 'discard' : 'store', depthClearValue: 0 },
      });
      const draw = (m: Loaded, name: Pipes, count = 1) => { pass.setPipeline(p.draw[name]); pass.setVertexBuffer(0, m.vertices); pass.setIndexBuffer(m.index, 'uint32'); pass.drawIndexed(m.count, count); };
      const stones = (name: Pipes) => { pass.setPipeline(p.draw[name]); pass.setVertexBuffer(0, this.stone[0].vertices); for (const { b, near } of mirrored ? below : upright) { const m = this.stone[plain(near, which === 1 ? 1.5 : 0.5)]; pass.setIndexBuffer(m.index, 'uint32'); pass.drawIndexed(m.count, 1, 0, 0, b + reach); } };
      pass.setBindGroup(0, this.groups[this.side][which]);
      if (!mirrored) { draw(this.things, 'firstOnce'); stones('first'); draw(this.endMesh, 'firstEnd', 2); }
      pass.setPipeline(p.draw[`carved${s}`]);
      for (const c of near) {
        if (mirrored ? Math.abs(c.at[1] - k.eye[1]) > 4 * this.plan.bay || k.pitch > 0.5 : !seen(c.at, 0.5)) continue;
        pass.setBindGroup(1, c.bind!); pass.setVertexBuffer(0, c.made!.vertices); pass.setIndexBuffer(c.made!.index, 'uint32'); pass.drawIndexedIndirect(c.made!.draw, 0);
      }
      pass.setBindGroup(1, mirrored ? this.post.roomR : this.post.room);
      draw(this.things, `once${s}`); stones(`stone${s}`); draw(this.endMesh, `end${s}`, 2);
      pass.setPipeline(p.draw[`glass${s}`]); pass.draw(4, (2 * this.plan.reach + 1) * 4);
      pass.setPipeline(p.draw[`endGlass${s}`]); pass.draw(4, 6);
      pass.end();
    };
    if (floorInView) scene(1);
    if (poolInView) scene(2);
    scene(0);

    const flat = (name: Pipes, to: GPUTextureView, group: GPUBindGroup, load: GPULoadOp = 'clear') => { const pass = enc.beginRenderPass({ colorAttachments: [{ view: to, loadOp: load, storeOp: 'store' }] }); pass.setPipeline(p.draw[name]); pass.setBindGroup(0, this.groups[this.side][0]); pass.setBindGroup(1, group); pass.draw(3); pass.end(); };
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
      if (Number.isFinite(want)) this.exposure *= (want / this.exposure) ** (this.count < 30 ? 0.7 : 0.09);
      buffer.destroy(); this.metering = false;
    }).catch(() => { this.metering = false; });
  }
  /** Nothing in view still to be cut, and enough frames averaged to be free of grain. */
  get settled() { return this.accumulated > 15 && !this.carvings.waitingInView; }
  destroy() {
    this.carvings.destroy();
    for (const m of [...this.stone, this.unseen, this.things, this.endMesh]) { m.vertices.destroy(); m.index.destroy(); }
    for (const t of [this.volume, this.shadow, this.glass, this.lettering, this.painting, ...this.bounce.flat(), ...Object.values(this.t), ...this.bloom]) t.destroy();
    for (const b of [...this.frames, this.probeJob, this.filmSettings]) b.destroy();
  }
}
