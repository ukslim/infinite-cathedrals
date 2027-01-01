/** Runs the cutting on the GPU: a capital goes in, a mesh and a shade volume come out. */
import { packBlades, type Capital } from './capital';
import fieldCode from './shaders/field.wgsl?raw';
import bakeCode from './shaders/bake.wgsl?raw';

export interface Cut { vertices: GPUBuffer; index: GPUBuffer; indexCount: number; vertexCount: number; voxel: number; ms: number; longest: number }
export interface Shade { texture: GPUTexture; lo: [number, number, number]; size: [number, number, number] }

/**
 * `tidy` frees what the cutting needed; call it once the commands have been submitted. The length of the index is known on the GPU first, in `draw`,
 * and a moment later here, in `count`. Use that as soon as it is there: the browser checks every indirect draw in a job of its own, which made
 * 500 small carvings cost 7 ms a frame.
 */
export interface Made { vertices: GPUBuffer; index: GPUBuffer; draw: GPUBuffer; count?: number; shade: Shade; tidy: () => void; /** Thrown away. */ gone?: boolean }
export const free = (m: Made) => { m.gone = true; m.vertices.destroy(); m.index.destroy(); m.draw.destroy(); m.shade.texture.destroy(); };

const REACH = 0.34;
/** Numbers kept for each brick; `strideOf` in `field.wgsl` must agree. `lists` has room for either kind of grid. */
const listsOf = (points: number) => Math.max(Math.ceil(points / 512) * 96, Math.ceil(Math.min(points, 128 * 128 * 80) / 512) * 258) * 4;
/** Grid sizes across the capital, from far away to close. */
export const LEVELS = [64, 128, 256, 384] as const;
const MAX_VERTS = 900_000, MAX_INDEX = 5_400_000;
const up8 = (n: number) => Math.ceil(n / 8) * 8;

/** Room for the leaves above the block they are cut from. */
const above = (c: Capital) => (c.boss ? 0.25 : 0.045);
/** Points in the tallest grid that is this far across. */
const pointsOf = (across: number) => across * across * up8(across * 0.6);
interface Room { points: number; verts: number; index: number }
export class Baker {
  private layout: GPUBindGroupLayout;
  private shadeLayout: GPUBindGroupLayout;
  private pipes: Record<'classify' | 'measure' | 'vertices' | 'faces' | 'measureShade', GPUComputePipeline>;
  /** What the cutting is done in. It takes 24 times as much memory at the finest grid as at the usual one, so it is made when needed and let go soon after. */
  private work?: Record<'lists' | 'dist' | 'cells' | 'verts' | 'index' | 'counts', GPUBuffer>; private holds: Room = { points: 0, verts: 0, index: 0 }; private used = 0;
  private queue: Promise<unknown> = Promise.resolve();

  private constructor(private device: GPUDevice, /** The finest grid there is room for. */ readonly top: number, layouts: [GPUBindGroupLayout, GPUBindGroupLayout], pipes: Baker['pipes']) {
    [this.layout, this.shadeLayout] = layouts;
    this.pipes = pipes;
  }
  /** Makes sure there is room to work in. The old buffers may still be named in commands that have not been sent, so what this returns must be called once they have. */
  private room(want: Room): () => void {
    this.used = performance.now(); const { holds: h, work: old, device } = this; if (old && h.points >= want.points && h.verts >= want.verts && h.index >= want.index) return () => {};
    const { points, verts, index } = (this.holds = { points: Math.max(h.points, want.points), verts: Math.max(h.verts, want.verts), index: Math.max(h.index, want.index) }), S = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST;
    const make = (size: number, label: string) => device.createBuffer({ size, usage: S, label });
    this.work = { lists: make(listsOf(points), 'lists'), dist: make(points * 4, 'dist'), cells: make(points * 4, 'cells'), verts: make(verts * 16, 'verts'), index: make(index * 4, 'index'), counts: make(16, 'counts') };
    return () => { if (old) for (const b of Object.values(old)) b.destroy(); };
  }
  /** Call this now and then: lets the room go if nothing has been cut for a few seconds. */
  rest() { if (!this.work || this.busy || performance.now() - this.used < 4000) return; for (const b of Object.values(this.work)) b.destroy(); this.work = undefined; this.holds = { points: 0, verts: 0, index: 0 }; }
  private busy = 0;

  /** Grids go up to `most`, or less where the device allows only smaller buffers, as many phones do: 384 across needs 137 MB, and WebGPU promises 134. */
  static async create(device: GPUDevice, most: number = LEVELS[LEVELS.length - 1]): Promise<Baker> {
    const top = Math.max(...LEVELS.filter((n) => n === LEVELS[0] || (n <= most && pointsOf(n) * 4 <= device.limits.maxStorageBufferBindingSize)));
    const module = device.createShaderModule({ code: fieldCode + bakeCode, label: 'bake' }), C = GPUShaderStage.COMPUTE;
    const layout = device.createBindGroupLayout({ entries: [
      { binding: 0, visibility: C, buffer: { type: 'uniform' } }, { binding: 1, visibility: C, buffer: { type: 'read-only-storage' } },
      ...[2, 3, 4, 5, 6, 7].map((binding): GPUBindGroupLayoutEntry => ({ binding, visibility: C, buffer: { type: 'storage' } })),
    ] });
    const shadeLayout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: C, storageTexture: { access: 'write-only', format: 'rgba16float', viewDimension: '3d' } }] });
    const one = (entryPoint: string, extra: GPUBindGroupLayout[] = []) => device.createComputePipelineAsync({ label: entryPoint, layout: device.createPipelineLayout({ bindGroupLayouts: [layout, ...extra] }), compute: { module, entryPoint } });
    const [classify, measure, vertices, faces, measureShade] = await Promise.all([one('classify'), one('measure'), one('vertices'), one('faces'), one('measureShade', [shadeLayout])]);
    return new Baker(device, top, [layout, shadeLayout], { classify, measure, vertices, faces, measureShade });
  }

  private group(c: Capital, dims: number[], voxel: number, lo: number[], whole: boolean, maxVerts = MAX_VERTS, maxIndex = MAX_INDEX) {
    const { device } = this, work = this.work!, blades = packBlades(c.blades), raw = new ArrayBuffer(96), u = new Uint32Array(raw), f = new Float32Array(raw);
    if (c.blades.length > 384) throw new Error(`${c.blades.length} blades: classify() has room for 384`);
    u.set(dims, 0); f[3] = voxel; f.set(lo, 4); u[7] = c.blades.length;
    f.set([c.bell.r, c.bell.flare, c.bell.h, c.bell.power], 8);
    f.set([c.bell.h, c.slab.r, c.slab.h, c.slab.sides], 12);
    u.set([whole ? 1 : 0, maxVerts, maxIndex, c.boss ? 1 : 0], 16);
    f.set([...(c.core ?? [0, 0, 0]), 0], 20);
    const params = device.createBuffer({ size: 96, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }), store = device.createBuffer({ size: blades.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(params, 0, raw);
    device.queue.writeBuffer(store, 0, blades);
    const bind = device.createBindGroup({ layout: this.layout, entries: [params, store, work.lists, work.dist, work.cells, work.verts, work.index, work.counts].map((buffer, binding) => ({ binding, resource: { buffer } })) });
    return { bind, free: () => { params.destroy(); store.destroy(); } };
  }

  /**
   * Cut a carving and its shade volume as part of a frame, without waiting to learn how large the mesh is. The buffers have room for
   * any carving at this grid (a surface grows with the square of it), and the GPU writes the size of the draw into `draw`.
   */
  make(enc: GPUCommandEncoder, c: Capital, across: number, shadeAcross: number): Made {
    const { device, pipes } = this, voxel = (2 * REACH) / (across - 1), verts = Math.min(MAX_VERTS, Math.ceil(6 * across * across)), index = Math.min(MAX_INDEX, Math.ceil(36 * across * across)), sixth = Math.floor(index / 6) * 6;
    const dims = [across, across, Math.min(up8(across * 0.6), up8((c.bell.h + above(c)) / voxel))], size = 0.76, sv = size / shadeAcross, sd = [shadeAcross, shadeAcross, up8((c.bell.h + 0.24) / sv)], volume = (d: number[]) => d[0] * d[1] * d[2];
    const spare = this.room({ points: Math.max(volume(dims), volume(sd)), verts, index: sixth }), work = this.work!, cut = this.group(c, dims, voxel, [-REACH, -REACH, -0.02], false, verts, sixth);
    const run = (names: (keyof Baker['pipes'])[], bind: GPUBindGroup, d: number[], extra?: GPUBindGroup) => {
      enc.clearBuffer(work.counts);
      const pass = enc.beginComputePass(), b = d.map((n) => n / 8);
      pass.setBindGroup(0, bind); if (extra) pass.setBindGroup(1, extra);
      for (const n of names) { pass.setPipeline(pipes[n]); if (n === 'classify') pass.dispatchWorkgroups(...(b.map((x) => Math.ceil(x / 4)) as [number, number, number])); else pass.dispatchWorkgroups(b[0], b[1], b[2] * 2); }
      pass.end();
    };
    run(['classify', 'measure', 'vertices', 'faces'], cut.bind, dims);
    const own = (size: number, usage: number) => device.createBuffer({ size, usage: usage | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC }), made = { vertices: own(verts * 16, GPUBufferUsage.VERTEX), index: own(sixth * 4, GPUBufferUsage.INDEX), draw: own(20, GPUBufferUsage.INDIRECT) };
    enc.copyBufferToBuffer(work.verts, 0, made.vertices, 0, verts * 16); enc.copyBufferToBuffer(work.index, 0, made.index, 0, sixth * 4);
    device.queue.writeBuffer(made.draw, 0, Uint32Array.from([0, 1, 0, 0, 0]));
    enc.copyBufferToBuffer(work.counts, 4, made.draw, 0, 4);
    const count = device.createBuffer({ size: 8, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }); enc.copyBufferToBuffer(work.counts, 0, count, 0, 8);
    const half = size / 2, shade = this.group(c, sd, sv, [-half + sv / 2, -half + sv / 2, -0.1 + sv / 2], true);
    const texture = device.createTexture({ size: sd, dimension: '3d', format: 'rgba16float', usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING });
    run(['classify', 'measureShade'], shade.bind, sd, device.createBindGroup({ layout: this.shadeLayout, entries: [{ binding: 0, resource: texture.createView() }] }));
    const done: Made = { ...made, shade: { texture, lo: [-half, -half, -0.1], size: [size, size, sd[2] * sv] }, tidy: () => {
      cut.free(); shade.free(); spare();
      count.mapAsync(GPUMapMode.READ).then(() => {
        const [v, i] = new Uint32Array(count.getMappedRange()); count.destroy(); if (done.gone) return; done.count = i;
        // The buffers had room for the most there could be. Now that it is known how much there is, move it to some that fit.
        const { vertices, index } = done; if (!i || v > verts || i > sixth) return;
        done.vertices = own(v * 16, GPUBufferUsage.VERTEX); done.index = own(i * 4, GPUBufferUsage.INDEX);
        const move = device.createCommandEncoder(); move.copyBufferToBuffer(vertices, 0, done.vertices, 0, v * 16); move.copyBufferToBuffer(index, 0, done.index, 0, i * 4); device.queue.submit([move.finish()]); vertices.destroy(); index.destroy();
      }).catch(() => {});
    } };
    return done;
  }

  /** The work buffers are shared, so only one capital is cut at a time. */
  private turn<T>(f: () => Promise<T>): Promise<T> {
    this.busy++; const p = this.queue.then(f).finally(() => { this.busy--; });
    this.queue = p.catch(() => {});
    return p;
  }

  cut(c: Capital, across: number): Promise<Cut> {
    return this.turn(async () => {
      const { device, pipes } = this, t0 = performance.now(), voxel = (2 * REACH) / (across - 1), lo = [-REACH, -REACH, -0.02];
      const dims = [across, across, Math.min(up8(across * 0.6), up8((c.bell.h + above(c)) / voxel))]; this.room({ points: dims[0] * dims[1] * dims[2], verts: MAX_VERTS, index: MAX_INDEX })(); const work = this.work!, { bind, free } = this.group(c, dims, voxel, lo, false);
      const enc = device.createCommandEncoder();
      enc.clearBuffer(work.counts);
      const pass = enc.beginComputePass(), b = dims.map((n) => n / 8);
      pass.setBindGroup(0, bind);
      pass.setPipeline(pipes.classify); pass.dispatchWorkgroups(...(b.map((n) => Math.ceil(n / 4)) as [number, number, number]));
      for (const p of ['measure', 'vertices', 'faces'] as const) { pass.setPipeline(pipes[p]); pass.dispatchWorkgroups(b[0], b[1], b[2] * 2); }
      pass.end();
      const read = device.createBuffer({ size: 16, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
      enc.copyBufferToBuffer(work.counts, 0, read, 0, 16);
      device.queue.submit([enc.finish()]);
      await read.mapAsync(GPUMapMode.READ);
      const [vertexCount, indexCount, longest] = new Uint32Array(read.getMappedRange().slice(0));
      read.destroy(); free();
      if (vertexCount > MAX_VERTS || indexCount > MAX_INDEX) throw new Error(`Mesh too large: ${vertexCount} vertices, ${indexCount} indices`);
      const vertices = device.createBuffer({ size: Math.max(16, vertexCount * 16), usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC });
      const index = device.createBuffer({ size: Math.max(16, indexCount * 4), usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC });
      const copy = device.createCommandEncoder();
      if (vertexCount) { copy.copyBufferToBuffer(work.verts, 0, vertices, 0, vertexCount * 16); copy.copyBufferToBuffer(work.index, 0, index, 0, indexCount * 4); }
      device.queue.submit([copy.finish()]);
      return { vertices, index, vertexCount, indexCount, voxel, longest, ms: performance.now() - t0 };
    });
  }

  /** Distances all round the capital, with its shaft and slab, for tracing shadow and ambient light. */
  shade(c: Capital, across: number): Promise<Shade & { ms: number; longest: number }> {
    return this.turn(async () => {
      const { device, pipes } = this, t0 = performance.now(), size = 0.76, voxel = size / across, dims = [across, across, up8((c.bell.h + 0.24) / voxel)];
      const lo: [number, number, number] = [-size / 2 + voxel / 2, -size / 2 + voxel / 2, -0.1 + voxel / 2]; this.room({ points: dims[0] * dims[1] * dims[2], verts: MAX_VERTS, index: MAX_INDEX })(); const work = this.work!, { bind, free } = this.group(c, dims, voxel, lo, true);
      const texture = device.createTexture({ size: dims, dimension: '3d', format: 'rgba16float', usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING });
      const enc = device.createCommandEncoder();
      enc.clearBuffer(work.counts);
      const pass = enc.beginComputePass(), b = dims.map((n) => n / 8);
      pass.setBindGroup(0, bind);
      pass.setPipeline(pipes.classify); pass.dispatchWorkgroups(...(b.map((n) => Math.ceil(n / 4)) as [number, number, number]));
      pass.setPipeline(pipes.measureShade);
      pass.setBindGroup(1, device.createBindGroup({ layout: this.shadeLayout, entries: [{ binding: 0, resource: texture.createView() }] }));
      pass.dispatchWorkgroups(b[0], b[1], b[2] * 2);
      pass.end();
      const read = device.createBuffer({ size: 16, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
      enc.copyBufferToBuffer(work.counts, 0, read, 0, 16);
      device.queue.submit([enc.finish()]);
      await read.mapAsync(GPUMapMode.READ);
      const longest = new Uint32Array(read.getMappedRange())[2];
      read.destroy(); free();
      return { texture, lo: [-size / 2, -size / 2, -0.1], size: [size, size, dims[2] * voxel], ms: performance.now() - t0, longest };
    });
  }
}
