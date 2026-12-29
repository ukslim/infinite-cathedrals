/** Draws capitals, each in its own part of the screen. */
import type { Capital, V3 } from './capital';
import type { Baker, Cut, Shade } from './bake';
import { turnedParts } from './lathe';
import stoneCode from './shaders/stone.wgsl?raw';
import drawCode from './shaders/draw.wgsl?raw';

export interface Camera { yaw: number; pitch: number; away: number; fov: number; target: V3 }
export interface Piece { salt: string; capital: Capital; cut: Cut; shade: Shade; turned: { vertices: GPUBuffer; index: GPUBuffer; count: number }; uniform: GPUBuffer; bind: GPUBindGroup }
const UNIFORM = 144;

export const eyeOf = (c: Camera): V3 => [c.target[0] + Math.cos(c.yaw) * Math.cos(c.pitch) * c.away, c.target[1] + Math.sin(c.yaw) * Math.cos(c.pitch) * c.away, c.target[2] + Math.sin(c.pitch) * c.away];

/** Column-major view and projection, z up, depth 0..1. */
export function matrix(c: Camera, aspect: number): Float32Array {
  const e = eyeOf(c), f = [Math.cos(c.yaw) * Math.cos(c.pitch), Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch)]; // backwards
  const r = [-Math.sin(c.yaw), Math.cos(c.yaw), 0], u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  const dot = (a: number[]) => a[0] * e[0] + a[1] * e[1] + a[2] * e[2], s = 1 / Math.tan(c.fov / 2), near = Math.max(0.05, c.away - 1.5), far = c.away + 3, k = far / (near - far);
  const x = s / aspect;
  return Float32Array.from([x * r[0], s * u[0], k * f[0], -f[0], x * r[1], s * u[1], k * f[1], -f[1], x * r[2], s * u[2], k * f[2], -f[2], -x * dot(r), -s * dot(u), -k * dot(f) + near * k, dot(f)]);
}

export class Viewer {
  private pipe: GPURenderPipeline;
  private back: GPURenderPipeline;
  private sampler: GPUSampler;
  private layout: GPUBindGroupLayout;
  private colour?: GPUTexture;
  private depth?: GPUTexture;
  sun: V3 = [0.55, -0.62, 0.42];
  clay = false;

  constructor(private device: GPUDevice, private context: GPUCanvasContext, format: GPUTextureFormat) {
    const module = device.createShaderModule({ code: stoneCode + drawCode, label: 'draw' }), F = GPUShaderStage.FRAGMENT;
    this.layout = device.createBindGroupLayout({ entries: [
      { binding: 0, visibility: F | GPUShaderStage.VERTEX, buffer: { type: 'uniform' } },
      { binding: 1, visibility: F, texture: { viewDimension: '3d' } }, { binding: 2, visibility: F, sampler: {} },
    ] });
    const layout = device.createPipelineLayout({ bindGroupLayouts: [this.layout] }), multisample = { count: 4 };
    this.pipe = device.createRenderPipeline({
      layout, multisample, vertex: { module, entryPoint: 'vs', buffers: [{ arrayStride: 16, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'uint32' }] }] },
      fragment: { module, entryPoint: 'fs', targets: [{ format }] }, primitive: { cullMode: 'back' }, depthStencil: { format: 'depth32float', depthCompare: 'less', depthWriteEnabled: true },
    });
    this.back = device.createRenderPipeline({
      layout: device.createPipelineLayout({ bindGroupLayouts: [] }), multisample, vertex: { module, entryPoint: 'vsBack' }, fragment: { module, entryPoint: 'fsBack', targets: [{ format }] },
      depthStencil: { format: 'depth32float', depthCompare: 'always', depthWriteEnabled: false },
    });
    this.sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
  }

  async piece(baker: Baker, salt: string, capital: Capital, across: number, shadeAcross: number): Promise<Piece & { ms: { cut: number; shade: number } }> {
    const { device } = this, [cut, shade] = await Promise.all([baker.cut(capital, across), baker.shade(capital, shadeAcross)]), mesh = turnedParts(capital);
    const load = (data: Float32Array<ArrayBuffer> | Uint32Array<ArrayBuffer>, usage: number) => { const b = device.createBuffer({ size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST }); device.queue.writeBuffer(b, 0, data); return b; };
    const uniform = device.createBuffer({ size: UNIFORM, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const bind = device.createBindGroup({ layout: this.layout, entries: [{ binding: 0, resource: { buffer: uniform } }, { binding: 1, resource: shade.texture.createView() }, { binding: 2, resource: this.sampler }] });
    return { salt, capital, cut, shade, uniform, bind, turned: { vertices: load(mesh.vertices, GPUBufferUsage.VERTEX), index: load(mesh.index, GPUBufferUsage.INDEX), count: mesh.index.length }, ms: { cut: cut.ms, shade: shade.ms } };
  }
  static freeCut(c: Cut) { c.vertices.destroy(); c.index.destroy(); }
  static free(p: Piece) { Viewer.freeCut(p.cut); p.shade.texture.destroy(); p.turned.vertices.destroy(); p.turned.index.destroy(); p.uniform.destroy(); }

  draw(pieces: Piece[], columns: number, cam: Camera) {
    const { device } = this, target = this.context.getCurrentTexture(), { width, height } = target, rows = Math.ceil(pieces.length / columns) || 1;
    if (this.colour?.width !== width || this.colour.height !== height) {
      this.colour?.destroy(); this.depth?.destroy();
      const make = (format: GPUTextureFormat) => device.createTexture({ size: [width, height], sampleCount: 4, format, usage: GPUTextureUsage.RENDER_ATTACHMENT });
      this.colour = make(target.format); this.depth = make('depth32float');
    }
    const w = Math.floor(width / columns), h = Math.floor(height / rows), l = Math.hypot(...this.sun), data = new Float32Array(UNIFORM / 4);
    data.set(matrix(cam, w / h), 0);
    pieces.forEach((p, i) => {
      const k = [...p.salt].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7);
      data.set([...eyeOf(cam), (2 * Math.tan(cam.fov / 2)) / h, ...p.shade.lo, (k % 97) + i * 0.37, ...p.shade.size, (k % 10) / 10, ...this.sun.map((x) => x / l), this.clay ? 1 : 0, p.capital.bell.h, p.capital.slab.r, p.capital.slab.h, p.capital.slab.sides], 16);
      device.queue.writeBuffer(p.uniform, 0, data);
    });
    const enc = device.createCommandEncoder(), pass = enc.beginRenderPass({
      colorAttachments: [{ view: this.colour!.createView(), resolveTarget: target.createView(), loadOp: 'clear', storeOp: 'discard', clearValue: [0, 0, 0, 1] }],
      depthStencilAttachment: { view: this.depth!.createView(), depthLoadOp: 'clear', depthStoreOp: 'discard', depthClearValue: 1 },
    });
    pieces.forEach((p, i) => {
      pass.setViewport((i % columns) * w, Math.floor(i / columns) * h, w, h, 0, 1);
      pass.setScissorRect((i % columns) * w, Math.floor(i / columns) * h, w, h);
      pass.setPipeline(this.back); pass.draw(3);
      pass.setPipeline(this.pipe); pass.setBindGroup(0, p.bind);
      for (const m of [{ ...p.cut, count: p.cut.indexCount }, ...(p.capital.boss ? [] : [p.turned])]) { pass.setVertexBuffer(0, m.vertices); pass.setIndexBuffer(m.index, 'uint32'); pass.drawIndexed(m.count); }
    });
    pass.end();
    device.queue.submit([enc.finish()]);
  }
}
