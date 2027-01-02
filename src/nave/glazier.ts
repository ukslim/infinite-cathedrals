/**
 * Keeps the pictures in the windows: one texture with a layer for each, painted by `glass.wgsl`. Windows are glazed at once, without their people, and painted again when the
 * masons have sent the cartoons. One more layer is a lens: the part of a window that the visitor is looking at closely, painted afresh as sharp as the screen.
 */
import type { V3 } from '../capital';
import { layersOf, TALL } from '../glass/cartoon';
import type { Eye } from './sight';
import type { Works } from './works';
import { DRAW, type Pane } from './windows';

/** How large each picture is; half of that on phones. */
const GLASS: [number, number] = [1536, 3072], LEVELS = 11;
/** A part of a picture: where it starts and how large it is, as fractions of the whole. */
export type Cut = [number, number, number, number];

/** The pane that fills most of the view, if it is so close that its picture would be blurred, and the part of it that shows. `texels` is how many points the picture has across, `pixel` the size of a pixel a metre away. */
export function closest(panes: Pane[], eye: Eye, texels: number, pixel: number, seen: (owner: number) => boolean): { layer: number; cut: Cut } | undefined {
  let best: { layer: number; cut: Cut } | undefined, most = 0.02; const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (const q of panes) {
    const { mid: [x, y], along: [ax, ay], n: [nx, ny], a, z0, z1 } = q; if ((eye.at[0] - x) * nx + (eye.at[1] - y) * ny < 0.05) continue;
    // Corners as they stand before the eye, cut off where the view ends. The fourth and fifth numbers say where in the picture each is.
    let shape = ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([u, v]) => { const s = (u * 2 - 1) * a, p: V3 = [x + ax * s - eye.at[0], y + ay * s - eye.at[1], z1 + (z0 - z1) * v - eye.at[2]]; return [dot(p, eye.right) / eye.tanX, dot(p, eye.up) / eye.tanY, -dot(p, eye.back), u, v]; });
    for (const side of [(p: number[]) => p[2] - 0.05, (p: number[]) => p[2] - p[0], (p: number[]) => p[2] + p[0], (p: number[]) => p[2] - p[1], (p: number[]) => p[2] + p[1]]) shape = shape.flatMap((p, i) => { const o = shape[(i + 1) % shape.length], s = side(p), t = side(o), on = s >= 0 ? [p] : []; if (s >= 0 !== t >= 0) { const k = s / (s - t); on.push(p.map((v, c) => v + (o[c] - v) * k)); } return on; });
    if (shape.length < 3 || !seen(q.owner)) continue;
    const at = shape.map((p) => [p[0] / p[2], p[1] / p[2]]), area = Math.abs(at.reduce((s, p, i) => { const o = at[(i + 1) % at.length]; return s + p[0] * o[1] - o[0] * p[1]; }, 0)) / 8; if (area <= most) continue;
    const near = Math.min(...shape.map((p) => p[2])); if ((2 * a) / texels < 1.15 * near * pixel) continue;
    const us = shape.map((p) => p[3]), vs = shape.map((p) => p[4]), u = Math.min(...us), v = Math.min(...vs); most = area; best = { layer: q.layer, cut: [u, v, Math.max(...us) - u, Math.max(...vs) - v] };
  }
  return best;
}
/** Somewhat more than is wanted, so that a small turn of the head does not need another. */
export const wider = ([u, v, w, h]: Cut, by = 0.18): Cut => { const u0 = Math.max(0, u - w * by), v0 = Math.max(0, v - h * by); return [u0, v0, Math.min(1, u + w * (1 + by)) - u0, Math.min(1, v + h * (1 + by)) - v0]; };
export const holds = (a: Cut, b: Cut) => a[0] <= b[0] + 1e-6 && a[1] <= b[1] + 1e-6 && a[0] + a[2] >= b[0] + b[2] - 1e-6 && a[1] + a[3] >= b[1] + b[3] - 1e-6;

export interface Tools { layout: GPUBindGroupLayout; pipe: () => GPURenderPipeline; shrink: (t: GPUTexture, layer: number, levels: number) => void; /** Something looks different now. */ changed: () => void; failed: (e: unknown) => void }
export class Glazier {
  readonly glass: GPUTexture; /** Round windows that wait for the map of their openings. */ bare = 0; /** Maps of the heads of other windows that have not come yet. */ private plain = 0;
  /** What the lens shows. */ lens?: { layer: number; cut: Cut };
  private cartoons: GPUTexture; private maps = new Map<number, GPUTexture>(); private none: GPUTexture; private soft: GPUSampler; private drawn = false; private waiting: number; private queue: number[] = []; private over = false; private lately = 0; private size: [number, number];

  constructor(private d: GPUDevice, private works: Works, private t: Tools) {
    const { lean } = works, { designs, maps, mapOf, saints, tree } = works.furniture.pictures, sheets = layersOf(saints.length, tree !== undefined), T = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST, w = lean ? TALL.w / 2 : TALL.w, h = lean ? TALL.h / 2 : TALL.h;
    this.size = lean ? [GLASS[0] / 2, GLASS[1] / 2] : GLASS; this.soft = d.createSampler({ magFilter: 'linear', minFilter: 'linear' });
    this.glass = d.createTexture({ size: [...this.size, designs.length + 1], mipLevelCount: LEVELS, format: 'rgba8unorm-srgb', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
    this.cartoons = d.createTexture({ size: [w, h, sheets], format: 'rgba8unorm', usage: T }); this.none = d.createTexture({ size: [1, 1], format: 'rgba32float', usage: T });
    // A round window waits for its map. The others show a plain pattern in their heads until theirs has come.
    designs.forEach((_, i) => { if (!maps[mapOf[i]]?.round) this.paint(i); });
    maps.forEach(({ size, round }, k) => {
      const layers = designs.map((_, i) => i).filter((i) => mapOf[i] === k); if (round) this.bare++; else this.plain++;
      works.rose(k).then((map) => { if (this.over) return; const [w, h] = size(lean), cells = d.createTexture({ size: [w, h], format: 'rgba32float', usage: T }); d.queue.writeTexture({ texture: cells }, map, { bytesPerRow: w * 16 }, [w, h]); this.maps.set(k, cells); if (round) { layers.forEach((i) => this.paint(i)); this.bare--; } else this.plain--; if (this.drawn) this.queue.push(...layers); t.changed(); }, t.failed);
    });
    const done = () => { if (--this.waiting || this.over) return; this.drawn = true; this.queue = designs.map((_, i) => i).filter((i) => !(i in mapOf) || this.maps.has(mapOf[i])); t.changed(); };
    this.waiting = sheets;
    for (let n = 0; n < sheets; n++) works.cartoon(n).then((data) => { if (this.over) return; d.queue.writeTexture({ texture: this.cartoons, origin: [0, 0, n] }, data, { bytesPerRow: w * 4 }, [w, h]); done(); }, (e) => { console.error(`A cartoon could not be drawn: ${(e as Error).message}`); done(); });
  }
  /** Whether any window is still to be painted for good. */
  get busy() { return this.bare > 0 || this.plain > 0 || this.waiting > 0 || this.queue.length > 0; }

  /** Once in every frame: paints one window that waits for it, or moves the lens. */
  tend(panes: Pane[], eye: Eye, pixel: number, seen: (owner: number) => boolean) {
    const next = this.queue.shift(), { lean } = this.works, { maps, mapOf } = this.works.furniture.pictures, round = (layer: number) => maps[mapOf[layer]]?.round;
    // Phones have no room to keep the maps of round windows, so the lens does without those. The other maps are smaller, and several windows share each.
    if (next !== undefined) { this.paint(next); if (lean && round(next)) { this.maps.get(mapOf[next])?.destroy(); this.maps.delete(mapOf[next]); } if (this.lens?.layer === next) this.lens = undefined; this.t.changed(); return; }
    if (!this.drawn) return;
    const want = closest(lean ? panes.filter((q) => !round(q.layer)) : panes, eye, this.size[0], pixel, seen), { lens } = this; if (!want || want.cut[2] * want.cut[3] > 0.7 || performance.now() - this.lately < 180) return;
    const cut = wider(want.cut); if (lens?.layer === want.layer && holds(lens.cut, want.cut) && lens.cut[2] * lens.cut[3] < 2.2 * cut[2] * cut[3]) return;
    this.lens = { layer: want.layer, cut }; this.paint(want.layer, cut); this.lately = performance.now(); this.t.changed();
  }
  /** What the shaders need to know of the lens (`lens` and `lensOf` in `Frame`). */
  get numbers(): number[] { const { lens } = this; return lens ? [...lens.cut, lens.layer, this.glass.depthOrArrayLayers - 1, 0, 0] : [0, 0, 1, 1, -1, 0, 0, 0]; }

  private paint(i: number, cut?: Cut) {
    const { d, t } = this, { designs, saints, heads, arms, mapOf } = this.works.furniture.pictures, design = designs[i], to = cut ? designs.length : i, pieces = design[3] === DRAW.mosaic || design[3] === DRAW.mosaicAll, samples = !this.drawn || (pieces && this.works.lean) ? 1 : 2;
    const buffer = d.createBuffer({ size: 128, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }), enc = d.createCommandEncoder(); d.queue.writeBuffer(buffer, 0, Float32Array.from([...design, this.drawn ? saints.length : 0, samples, ...(cut ?? [0, 0, 1, 1]), ...(heads[i] ?? [0, 0, 0]), 0, ...arms]));
    const pass = enc.beginRenderPass({ colorAttachments: [{ view: this.glass.createView({ dimension: '2d', baseArrayLayer: to, arrayLayerCount: 1, baseMipLevel: 0, mipLevelCount: 1 }), loadOp: 'clear', storeOp: 'store' }] });
    pass.setPipeline(t.pipe()); pass.setBindGroup(0, d.createBindGroup({ layout: t.layout, entries: [{ binding: 0, resource: { buffer } }, { binding: 2, resource: this.soft }, { binding: 3, resource: (this.maps.get(mapOf[i]) ?? this.none).createView() }, { binding: 4, resource: this.cartoons.createView({ dimension: '2d-array' }) }] })); pass.draw(3); pass.end();
    d.queue.submit([enc.finish()]); t.shrink(this.glass, to, cut ? 3 : LEVELS); buffer.destroy();
  }
  destroy() { this.over = true; for (const t of [this.glass, this.cartoons, this.none, ...this.maps.values()]) t.destroy(); }
}
