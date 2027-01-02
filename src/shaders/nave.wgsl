// The stone, floor and glass of the nave.
@group(1) @binding(0) var mirrored: texture_2d<f32>;   // the room upside down, for the floor
@group(1) @binding(1) var inscription: texture_2d_array<f32>; // lettering: 1 where it is cut
@group(1) @binding(2) var pool: texture_2d<f32>;       // the room upside down, for the table of water
@group(1) @binding(3) var painting: texture_2d_array<f32>; // coats of arms and hatchments

struct In { @location(0) p: vec3f, @location(1) n: vec2f, @location(2) kind: u32, @location(3) uv: vec2f, @builtin(instance_index) i: u32 }
// Centroid: at the edge of a triangle smaller than a pixel, plain interpolation runs far outside the values at its corners.
struct Out { @builtin(position) @invariant clip: vec4f, @location(0) @interpolate(perspective, centroid) p: vec3f, @location(1) @interpolate(perspective, centroid) n: vec3f, @location(2) @interpolate(perspective, centroid) uv: vec2f, @location(3) @interpolate(perspective, centroid) open: f32, @location(4) @interpolate(flat) material: u32, @location(5) @interpolate(flat) layer: i32, @location(6) @interpolate(flat) wear: f32 }
fn unpack(e: vec2f) -> vec3f {
  let o = e * 2.0 - 1.0;
  var n = vec3f(o, 1.0 - abs(o.x) - abs(o.y));
  if (n.z < 0.0) { n = vec3f((1.0 - abs(n.yx)) * select(vec2f(-1.0), vec2f(1.0), n.xy >= vec2f(0.0)), n.z); }
  return normalize(n);
}
fn emit(v: In, p0: vec3f) -> Out {
  var p = p0; let m = v.kind & 63u;
  if (m == 13u) { let t = F.mirror.w; let s = v.uv.y * v.uv.y; let a = p.x * 11.0 + p.y * 7.0; let gust = 0.6 + 0.4 * sin(t * 0.43 + p.x * 0.8 + p.y * 0.5); p += s * vec3f(gust * (0.0042 * sin(t * 1.5 + a) + 0.0011 * sin(t * 4.3 + 2.0 * a)), gust * 0.0036 * sin(t * 1.9 + 1.7 * a), 0.0034 * sin(t * 2.7 + 3.0 * a) - 0.001); } // flames lean and stretch in the draught
  return Out(F.view * vec4f(p, 1.0), p, unpack(v.n), v.uv, f32((v.kind >> 16u) & 255u) / 255.0, m, i32((v.kind >> 6u) & 1023u), f32(v.kind >> 24u) / 255.0);
}
/** Everything is drawn where its entry in `F.places` puts it. The last one leaves it where it is. */
fn put(p: vec3f, i: u32) -> vec3f { let t = F.places[i]; return vec3f(t.x * p.x - t.y * p.y + t.z, t.y * p.x + t.x * p.y + t.w, p.z); }
/**
 * In a mirror, what stands on the floor goes on down below it. The floor blurs what it reflects, so next to a wall it also looks a little past the wall's foot, and would
 * otherwise see windows on the far side. The floor itself faces away from that eye and is never drawn.
 */
fn rooted(p: vec3f) -> vec3f { return vec3f(p.xy, p.z - select(0.0, 0.4, F.extra.x > 0.5 && p.z < 0.001)); }
@vertex fn vs(v: In) -> Out { var o = emit(v, rooted(put(v.p, v.i))); let t = F.places[v.i]; o.n = vec3f(t.x * o.n.x - t.y * o.n.y, t.y * o.n.x + t.x * o.n.y, o.n.z); return o; }

/** For the pass that lays down depth alone. */
@fragment fn fsNothing() -> @location(0) vec4f { return vec4f(0.0); }

/** Mirrored rooms are drawn from right to left. */
fn turned(uv: vec2f) -> vec2f { return vec2f(1.0 - uv.x, uv.y); }

struct Surface { colour: vec3f, rough: f32, n: vec3f }
/** Which way along a wall its blocks are counted: 1 or -1 times `cross(up, normal)`. */
var<private> runs: f32;
/** From here to the middle of the block, along the wall and up. */
fn within(u: f32, z: f32, high: f32, wide: f32) -> vec2f { let row = floor(z / high); let r = hash3(vec3i(i32(row), 7, 1)); let w = wide * (0.8 + 0.5 * r); let s = u / w + r * 7.0; return vec2f((floor(s) + 0.5 - s) * w, (row + 0.5) * high - z); }
/** What happened here, as it shows in the stone: a tint. `y` is how far along the building the block lies. */
fn told(p: vec3f, y: f32, tone: f32) -> vec3f {
  var c = vec3f(1.0); let f = F.trace[0];
  if (y < F.trace[1].y) { let kind = i32(F.trace[1].z); c = select(select(vec3f(0.8, 0.87, 0.96), vec3f(1.0, 0.9, 0.75), kind == 1), vec3f(0.84, 0.93, 0.79), kind == 2); }
  if (f.z <= 0.0) { return c; }
  let x = select(p.x, abs(p.x), F.trace[1].x > 0.5); let d = length(vec3f(x - f.x, p.y - f.y, max(p.z - 1.0, 0.0) * f.z / f.w)) / f.z;
  // Iron in the stone turns pink at some 300 degrees, and the stone goes grey where it was hotter. Some blocks have been replaced since.
  if (d > 1.0 || tone < 0.12) { return c; }
  let lick = noise(vec3f(p.xy * 1.3, p.z * 0.55) + 31.0) * 0.6 + noise(p * 4.1) * 0.4; let heat = (1.0 - d) * 1.9 + (lick - 0.5) * 1.5 + (tone - 0.6) * 0.5;
  c *= mix(vec3f(1.0), vec3f(1.0, 0.76, 0.68), smoothstep(0.15, 1.1, heat)); c = mix(c, vec3f(0.74, 0.66, 0.62), 0.7 * smoothstep(1.15, 1.7, heat));
  return c * (1.0 - 0.45 * smoothstep(0.3, 0.9, p.z / f.w) * smoothstep(0.1, 0.5, heat) * lick * 1.5); // soot, where the smoke went
}
/** Three or four strokes each, on a square that runs from -1 to 1. */
const STROKES = array<vec4f, 40>(vec4f(0, -1, 0, 1), vec4f(0, 1, -0.6, 0.3), vec4f(0, 1, 0.6, 0.3), vec4f(0, 1, 0, 0), vec4f(-0.7, 1, 0.7, -1), vec4f(0.7, 1, -0.7, -1), vec4f(-0.7, 1, 0.7, 1), vec4f(-0.7, -1, 0.7, -1),
  vec4f(0, 1, 0, -1), vec4f(-0.6, 0.4, 0.6, 0.4), vec4f(-0.5, -1, 0.5, -1), vec4f(0, 1, 0, 0), vec4f(-0.9, 1, -0.45, -1), vec4f(-0.45, -1, 0, 0.6), vec4f(0, 0.6, 0.45, -1), vec4f(0.45, -1, 0.9, 1),
  vec4f(0, 1, 0, -1), vec4f(-0.87, 0.5, 0.87, -0.5), vec4f(-0.87, -0.5, 0.87, 0.5), vec4f(0, 1, 0, 0), vec4f(-0.7, -0.2, 0.7, -0.2), vec4f(0.7, -0.2, 0, 1), vec4f(0, 1, -0.7, -0.2), vec4f(0, -0.2, 0, -1),
  vec4f(-0.4, -1, -0.4, 1), vec4f(-0.4, 1, 0.6, 0.5), vec4f(0.6, 0.5, -0.4, 0), vec4f(-0.4, 1, -0.4, 0), vec4f(-0.7, 1, 0.7, 1), vec4f(0.7, 1, -0.7, -1), vec4f(-0.7, -1, 0.7, -1), vec4f(-0.4, 0, 0.4, 0),
  vec4f(0, -1, 0, 1), vec4f(0, -1, -0.8, 0.8), vec4f(0, -1, 0.8, 0.8), vec4f(0, 1, 0, 0), vec4f(-1, -0.6, 0.5, 0.6), vec4f(0.5, 0.6, 1, 0), vec4f(1, 0, 0.5, -0.6), vec4f(0.5, -0.6, -1, 0.6));
/** A mason's mark in the middle of some blocks: which way it is to the nearest stroke, and how far, in metres. `m` is from the middle of the block. */
fn signed(m: vec2f, block: f32, often: f32) -> vec3f {
  let draw_ = fract(block * 91.7); if (draw_ > often) { return vec3f(0.0, 0.0, 1.0); }
  let who = fract(block * 37.3); let which = (i32(who * who * 6.99) * 3 + i32(F.trace[1].w)) % 10; let turn = (fract(block * 53.1) - 0.5) * 0.7 + select(0.0, 1.5708, fract(block * 71.9) < 0.2); let size = 0.034 * (0.85 + 0.4 * fract(block * 13.7));
  let c = cos(turn); let s = sin(turn); let q = vec2f(c * m.x + s * m.y, -s * m.x + c * m.y) / size - vec2f(fract(block * 17.0) - 0.5, fract(block * 29.0) - 0.5) * 1.2; var best = vec2f(9.0);
  if (dot(q, q) < 4.0) { for (var i = 0; i < 4; i++) { let l = STROKES[which * 4 + i]; let a = q - l.xy; let b = l.zw - l.xy; let e = a - b * clamp(dot(a, b) / dot(b, b), 0.0, 1.0); if (dot(e, e) < dot(best, best)) { best = e; } } }
  return vec3f(vec2f(c * best.x - s * best.y, s * best.x + c * best.y) * size, length(best) * size);
}
fn joint(d: f32, px: f32) -> f32 { return (1.0 - smoothstep(0.0012, 0.0032 + px, d)) * min(0.006 / px, 1.0); }
/** Squared blocks in level courses. Returns tone, joint and a number for the block. */
fn courses(u: f32, z: f32, high: f32, wide: f32, px: f32) -> vec3f {
  let row = floor(z / high); let r = hash3(vec3i(i32(row), 7, 1));
  let w = wide * (0.8 + 0.5 * r); let s = u / w + r * 7.0; let k = floor(s);
  let id = hash3(vec3i(i32(row), i32(k), 3));
  let split = 0.5 + 0.12 * (id - 0.5);
  let d = min(min(fract(z / high), 1.0 - fract(z / high)) * high, min(fract(s), 1.0 - fract(s)) * w);
  return vec3f(id, joint(d, px), split);
}
/** Where in its texture an inscription is just now, or a painted board (from 512 up), and -1 if it is not here: see `pages.ts`. */
fn pageOf(k: i32) -> i32 { let slot = (F.pages[k >> 4u][(k >> 2u) & 3] >> (u32(k & 3) * 8u)) & 255u; return select(i32(slot), -1, slot == 255u); }
/** 1 where something is cut, 0 where it is not, or not yet. */
fn written(uv: vec2f, k: i32, l: f32) -> f32 { let page = pageOf(k); return select(0.0, textureSampleLevel(inscription, filtered, uv, max(page, 0), l).r, page >= 0); }
fn lettering(in: Out, foot: vec2f) -> f32 { return written(in.uv, in.layer, log2(max(max(foot.x, foot.y * 2.0) * f32(textureDimensions(inscription).x), 1.0))); }
/** How deep a drum is cut, 0 to 1. u runs round it from 0 to 1. Every other pier is left plain, and the rest take turns. */
fn incised(u: f32, z: f32, kind: i32) -> f32 {
  let on = smoothstep(0.95, 1.0, z) * smoothstep(4.62, 4.57, z); if (kind == 0 || on <= 0.0) { return 0.0; }
  var f = z / 0.37 + abs(fract(u * 8.0) - 0.5) * 1.9;
  if (kind == 2) { f = z / 0.5 + u * 7.0; }
  if (kind == 4) { f = u * 22.0; }
  var d = abs(fract(f) - 0.5);
  if (kind == 3) { d = min(abs(fract(z / 0.62 + u * 7.0) - 0.5), abs(fract(z / 0.62 - u * 7.0) - 0.5)); }
  return on * smoothstep(0.2, 0.05, d);
}
/** A painted timber ceiling: lozenges within lozenges, zigzag borders, and a device in the middle of each. */
fn lozenges(p: vec2f, px: f32, bay: i32) -> vec3f {
  // Two to a bay, so that the bays join.
  let g = vec2f(p.x / 3.1 + p.y * 2.0, p.x / 3.1 - p.y * 2.0); let id = floor(g); let f = fract(g) - 0.5; let d = 0.5 - max(abs(f.x), abs(f.y));
  let side = select(g.y, g.x, abs(f.x) < abs(f.y)); let tooth = abs(fract(side * 11.0) - 0.5) * 0.07; let blur = 0.4 * px + 0.002;
  let black = vec3f(0.035, 0.03, 0.032); let cream = vec3f(0.6, 0.49, 0.32); let r = hash3(vec3i(vec2i(id), bay));
  let field = select(select(vec3f(0.36, 0.07, 0.04), vec3f(0.09, 0.15, 0.1), r > 0.5), vec3f(0.07, 0.09, 0.17), r > 0.78);
  var c = cream;
  c = mix(c, black, smoothstep(0.02 - blur, 0.02 + blur, d)); c = mix(c, cream, smoothstep(0.075 - blur, 0.075 + blur, d)); c = mix(c, field * 0.7, smoothstep(0.1 - blur, 0.1 + blur, d));
  c = mix(c, cream, smoothstep(0.17 - blur, 0.17 + blur, d)); c = mix(c, black, smoothstep(-blur, blur, d - 0.2 - tooth)); c = mix(c, cream, smoothstep(0.29 - blur, 0.29 + blur, d)); c = mix(c, field, smoothstep(0.305 - blur, 0.305 + blur, d));
  // The device: a flower, a cross or a star in gold.
  let q = vec2f(f.x + f.y, f.x - f.y); let l = length(q); let n = 4.0 + 2.0 * floor(r * 2.99); let petal = 0.1 + 0.05 * cos(atan2(q.y, q.x) * n);
  c = mix(c, vec3f(0.62, 0.42, 0.13), smoothstep(blur, -blur, l - petal)); return mix(c, field * 1.4, smoothstep(blur, -blur, l - 0.045));
}
/** Marks of age on a monument: 0 where it is sound, 1 where it is rubbed, stained or bruised. */
fn aged(p: vec3f, wear: f32) -> f32 { return wear * smoothstep(0.42, 0.72, noise(p * 7.0) * 0.5 + noise(p * 19.0 + 5.0) * 0.32 + noise(p * 61.0) * 0.18); }
/** Knocks and scratches too small to be worth cutting in the mesh. */
fn scarred(p: vec3f, n: vec3f, px: f32, wear: f32) -> vec3f {
  if (px > 0.012) { return n; }
  let e = max(0.0012, px); let h = pock(p, px); let g = vec3f(pock(p + vec3f(e, 0.0, 0.0), px), pock(p + vec3f(0.0, e, 0.0), px), pock(p + vec3f(0.0, 0.0, e), px)) - h;
  return normalize(n - (g - n * dot(g, n)) / e * wear);
}
fn pock(p: vec3f, px: f32) -> f32 { return (noise(p * 11.0) - 0.5) * 0.007 - pow(smoothstep(0.58, 1.0, noise(p * 31.0 + 3.0 + 1.5 * noise(p * 23.0))), 1.5) * 0.0026 * seen(0.03, px) + (noise(p * 130.0) - 0.5) * 0.0006 * seen(0.008, px); }
/** How far it is to the edge of a figure inlaid in clay, one of eight; negative inside it. `c` runs from -1 to 1 over four tiles, and `f` from -0.5 to 0.5 over one. */
fn inlaid(kind: i32, c: vec2f, f: vec2f) -> f32 {
  let l = length(c); let a = atan2(c.y, c.x); let fl = length(f); let fa = atan2(f.y, f.x); var d = 1.0;
  switch (kind) {
    case 0: { d = min(abs(l - 0.82) - 0.055, max(l - 0.62 * abs(cos(a * 2.0)), 0.12 - l)); d = min(d, length(abs(c) - 0.86) - 0.09); }        // a flower in a ring
    case 1: { d = min(abs(abs(c.x) + abs(c.y) - 0.86) - 0.05, max(l - 0.3 - 0.24 * cos(a * 8.0), 0.1 - l)); d = min(d, abs(length(abs(c) - 1.0) - 0.36) - 0.045); } // a star in a lozenge
    case 2: { let u = length(abs(c) - vec2f(0.4)); d = min(abs(u - 0.4) - 0.05, l - 0.13); d = max(d, 0.32 - max(abs(c.x), abs(c.y)) - 0.24); }                              // four foils
    case 3: { d = min(max(fl - 0.36 * pow(abs(cos(fa * 2.0 + 0.785)), 0.6), 0.06 - fl), abs(max(abs(f.x), abs(f.y)) - 0.42) - 0.022); }                         // a leaf cross on every tile
    case 4: { let u = fract(vec2f(c.x + 0.5 * f32(i32(floor(c.y * 2.0 + 8.0)) & 1), c.y * 2.0)) - vec2f(0.5, 0.0); d = min(abs(length(u * vec2f(1.0, 0.62)) - 0.46) - 0.05, abs(length(u * vec2f(1.0, 0.62)) - 0.24) - 0.045); }                // fish scales
    case 5: { let k = abs(fract((c.x + c.y) * 1.0) - 0.5); let m = abs(fract((c.x - c.y) * 1.0) - 0.5); d = min(max(abs(k - 0.25) - 0.07, 0.1 - m), max(abs(m - 0.25) - 0.07, 0.1 - k)); d = min(d, l - 0.1); }                            // a lattice of straps
    case 6: { let w = abs(c); d = min(abs(max(w.x, w.y) - 0.86) - 0.05, max(l - 0.7, 0.5 - l) ); d = min(d, max(min(w.x, w.y) - 0.07, l - 0.52)); d = min(d, length(w - 0.66) - 0.08); }                                                       // a wheel cross
    default: { d = min(abs(l - 0.9) - 0.05, abs(l - 0.68) - 0.03); let fleur = max(abs(c.x) - 0.075 - 0.2 * smoothstep(-0.1, 0.35, c.y) * smoothstep(0.62, 0.3, c.y), abs(c.y) - 0.52); d = min(d, max(fleur, l - 0.58)); d = min(d, max(abs(c.y + 0.12) - 0.05, abs(c.x) - 0.24)); } // a lily
  }
  return d;
}
/** Clay tiles inlaid with white clay under a yellow glaze, set cornerwise in panels, with borders of plain dark ones. Feet have taken off the glaze, and then the pattern. */
fn tiles(p: vec3f, n0: vec3f, px: f32) -> Surface {
  let r = p.xy - F.house.xy; return laidTiles(r, fract(dot(F.house, vec4f(13.71, 57.31, 91.17, 3.33))), smoothstep(0.95, 0.35, abs(length(r) - 0.62 * F.house.w) / 1.6), n0, px);
}
/** `r` is measured from where the tiler began, and `paths` is how many feet went there, 0 to 1. */
fn laidTiles(r: vec2f, seed: f32, paths: f32, n0: vec3f, px: f32) -> Surface {
  let own = i32(abs(seed) * 9973.0) * 31;
  // Every chapter bought other tiles, and laid them its own way: square or cornerwise, in larger or smaller panels, of a few patterns or of many.
  let across = select(8.0, select(6.0, 12.0, hash3(vec3i(own, 2, 1)) > 0.55), hash3(vec3i(own, 1, 1)) > 0.45); let square_ = hash3(vec3i(own, 3, 1)) > 0.6; let few = hash3(vec3i(own, 4, 1)) > 0.4;
  let g = select(vec2f(r.x + r.y, r.x - r.y) * 0.70711, r, square_) / 0.152 + 0.5; let id = floor(g); let f = fract(g) - 0.5; let blur = px / 0.152 + 0.012;
  let block = floor((id + 0.5) / (across + 1.0)); let q = id - block * (across + 1.0); let h = hash3(vec3i(vec2i(id), 7 + own)); let first = hash3(vec3i(own, 5, 1)) * 7.99; let which = select(hash3(vec3i(vec2i(block), 11 + own)) * 7.99, first + 3.0 * f32((i32(block.x) + i32(block.y)) & 1), few); let kind = i32(floor(which)) % 8;
  let border = q.x < 0.5 || q.y < 0.5; let joint_ = (0.5 - max(abs(f.x), abs(f.y))) * 0.152;
  // Panels are an even number of tiles across, and four tiles together make one figure.
  let c = (q - 1.0) - 2.0 * floor((q - 1.0) * 0.5) + f + 0.5 - 1.0; let d = inlaid(kind, c, f);
  let worn = clamp(0.36 + 0.5 * paths + 0.5 * (noise(vec3f(r * 1.3, 3.0)) - 0.5) + 0.3 * (h - 0.5), 0.0, 1.0); let rubbed = smoothstep(0.98 - 0.62 * worn, 1.12 - 0.62 * worn, noise(vec3f(r * 17.0, 1.0)) * 0.62 + noise(vec3f(r * 61.0, 2.0)) * 0.38 + 0.12);
  let clay = mix(vec3f(0.2, 0.062, 0.034), vec3f(0.3, 0.115, 0.055), h) * (0.8 + 0.35 * noise(vec3f(r * 23.0, 5.0))); let slip = mix(vec3f(0.58, 0.4, 0.17), vec3f(0.62, 0.52, 0.36), worn);
  var colour = mix(clay, slip, smoothstep(blur, -blur, d) * (1.0 - 0.9 * rubbed) * min(0.09 / px, 1.0)); if (px > 0.09) { colour = mix(clay, slip, 0.3); }
  if (border) { colour = select(select(vec3f(0.032, 0.036, 0.03), vec3f(0.035, 0.07, 0.03), hash3(vec3i(own, 6, 1)) > 0.6), vec3f(0.34, 0.24, 0.1), q.x < 0.5 && q.y < 0.5) * (0.8 + 0.5 * h); colour = mix(colour, clay, rubbed * 0.8); }
  let gap = joint(joint_, px); let tilt = vec3f(hash3(vec3i(vec2i(id), 23)) - 0.5, hash3(vec3i(vec2i(id), 29)) - 0.5, 0.0) * 0.022;
  let dip = (vec3f(noise(vec3f(r * 9.0, 1.0)), noise(vec3f(r * 9.0, 2.0)), 0.5) - 0.5) * 0.02;
  return Surface(mix(colour, vec3f(0.12, 0.1, 0.08), gap * 0.85), mix(0.2 + 0.3 * worn + 0.12 * rubbed, 0.9, gap), normalize(n0 + tilt + dip));
}
/** The pavement of the choir, in the kind that the history chose. See pavement.wgsl. */
fn paved(p: vec3f, n0: vec3f, px: f32) -> Surface {
  let kind = i32(F.pave[0].w + 0.5); if (kind == 2) {
    // Two rows of plain dark tiles go round the edge.
    let before = p.y > F.pave[0].y; let e = min(min(select(F.pave[1].x, F.pave[1].y, before) - abs(p.x), F.pave[0].z - p.y), select(p.y - F.pave[0].x, max(p.y - F.pave[0].y, F.pave[1].x - abs(p.x)), before)); let along = select(p.y, p.x, e == F.pave[0].z - p.y || e == p.y - F.pave[0].x || e == p.y - F.pave[0].y);
    if (e < 0.16) { let k = floor(along / 0.16); let h = hash3(vec3i(i32(k), i32(p.x > 0.0), 77)); let rub = smoothstep(0.5, 0.72, noise(vec3f(p.xy * 13.0, 4.0)) * 0.6 + noise(vec3f(p.xy * 47.0, 4.0)) * 0.4); let gap = joint(min(min(e, 0.16 - e), (0.5 - abs(along / 0.16 - k - 0.5)) * 0.16), px); return Surface(mix(mix(vec3f(0.034, 0.04, 0.03) * (0.7 + 0.8 * h), vec3f(0.22, 0.085, 0.045), rub * 0.85), vec3f(0.12, 0.1, 0.08), gap * 0.85), mix(0.3 + 0.25 * rub, 0.9, gap), normalize(n0 + vec3f(h - 0.5, fract(h * 7.0) - 0.5, 0.0) * 0.02)); }
    return laidTiles(vec2f(p.x, p.y - F.pave[0].y), F.pave[1].z, smoothstep(1.0, 0.2, abs(p.x)) * F.pave[1].w, n0, px); }
  if (kind == 3) { return encaustic(p, n0, px); } return mosaic(p, n0, px, kind == 4);
}
/** Flags of the cloister: rows of mixed width, some of them old gravestones, worn hollow and never polished. */
fn flags(p: vec3f, n0: vec3f, px: f32) -> Surface {
  let g = p.xy - F.garth.xy; let across = select(g.x, g.y, abs(g.x) > abs(g.y)); let along_walk = select(g.y, g.x, abs(g.x) > abs(g.y)); // rows run across each walk
  let row = floor(across / 0.72 + 0.4); let r = hash3(vec3i(i32(row), 57, 9)); let w = 0.52 + 0.5 * r; let t = along_walk / w + r * 7.0; let k = floor(t); let id = hash3(vec3i(i32(row), i32(k), 41));
  let d = min(min(min(fract(across / 0.72 + 0.4), 1.0 - fract(across / 0.72 + 0.4)) * 0.72, min(fract(t), 1.0 - fract(t)) * w), abs(abs(g.x) - abs(g.y)) * 0.707); let q = vec3f(p.xy, 2.0); // two walks meet along a joint
  var c = calm(limestone(p + 13.7, px, F.planes.w).colour) * mix(vec3f(1.0), F.stone.rgb, 0.5) * mix(vec3f(0.5, 0.49, 0.47), vec3f(0.86, 0.8, 0.71), id) * 0.8;
  if (id > 0.9) { c = marble(p + 13.7, px).colour * 1.5 + 0.045; }
  let worn = noise(q * 2.3) * 0.6 + noise(q * 11.0) * 0.4; c *= 0.75 + 0.4 * worn; c = mix(c, vec3f(0.09, 0.105, 0.055), 0.4 * smoothstep(0.5, 0.75, noise(q * 1.1 + 9.0) * 0.6 + noise(q * 7.0) * 0.4) * smoothstep(1.6, 0.2, max(abs(g.x), abs(g.y)) - F.garth.z)); // green where the rain drives in
  let gap = joint(d - 0.004 * noise(q * 13.0), px); let tilt = vec3f(hash3(vec3i(i32(row), i32(k), 23)) - 0.5, hash3(vec3i(i32(row), i32(k), 29)) - 0.5, 0.0) * 0.03;
  return Surface(mix(c, c * 0.32, gap * 0.85), 0.62 + 0.2 * worn, scarred(p, normalize(n0 + tilt), px, 0.6));
}
/** One turn of a labyrinth: 1 on its path, 0 on the grass between. Rings of stone, joined where the way turns back. */
fn labyrinth(g: vec2f, px: f32) -> f32 {
  let r = length(g); let pitch = 0.78; let n = 8.0; let k = r / pitch - 0.9; if (k < 0.0) { return step(r, 0.72); } if (k > n) { return 0.0; }
  let ring = floor(k); let f = (fract(k) - 0.5) * pitch; let blur = px * 0.5 + 0.012; let half_ = 0.25;
  // Walls stand on the lines between rings, and one more runs out from the middle to the edge, along +x. Each ring's path stops short of it, and gets by to the next at alternate sides.
  let a = atan2(g.y, g.x); let off = a * r; let gate = select(-1.0, 1.0, (i32(ring) & 1) == 0);
  var on = smoothstep(half_ + blur, half_ - blur, abs(f));
  let across = off * gate; let near = smoothstep(0.62 + blur, 0.62 - blur, abs(across - 0.62) + 0.33); // a short way between this ring and the next one out
  if (g.x > 0.0) { on *= smoothstep(0.14 - blur, 0.14 + blur, abs(off)); if (across > 0.0 && f > 0.0 && ring < n - 0.5) { on = max(on, near); } let below = off * -gate; if (below > 0.0 && f < 0.0) { on = max(on, smoothstep(0.62 + blur, 0.62 - blur, abs(below - 0.62) + 0.33)); } }
  return on;
}
/** The garden: a lawn mown in stripes, paths to whatever stands in the middle, or a labyrinth of stone let into the grass. */
fn lawn(p: vec3f, n0: vec3f, px: f32) -> Surface {
  let g = p.xy - F.garth.xy; let q = vec3f(p.xy, 1.0); let away = max(abs(g.x), abs(g.y)); let r = length(g); var stone = 0.0; let edge = 0.03 * (noise(q * 9.0) - 0.5) + 0.012 * (noise(q * 37.0) - 0.5); let blur = px * 0.5 + 0.01;
  if (F.garth.w > 1.5) { stone = labyrinth(g + edge, px); if (r > 6.9) { stone = max(stone, smoothstep(0.55 + blur, 0.55 - blur, min(abs(g.x), abs(g.y)) + edge)); } }
  else { let wide = select(0.72, 0.6, F.garth.w > 0.5); stone = max(smoothstep(wide + blur, wide - blur, min(abs(g.x), abs(g.y)) + edge), smoothstep(2.75 + blur, 2.75 - blur, r + edge)); }
  stone = max(stone, smoothstep(F.garth.z - 0.42 - blur, F.garth.z - 0.42 + blur, away + edge)); // a gutter of stone along the walls
  // Grass: blades are far smaller than a pixel from anywhere but one's own feet, so mostly tufts, stripes and the odd daisy.
  let stripe = smoothstep(-0.12, 0.12, sin((g.x + g.y) * 0.70711 * PI / 0.62)); let tuft = noise(q * 5.0) * 0.4 + noise(q * 23.0) * 0.35 + noise(q * vec3f(190.0, 90.0, 1.0)) * 0.5 * seen(0.008, px);
  var c = mix(vec3f(0.032, 0.062, 0.012), vec3f(0.075, 0.125, 0.026), clamp(tuft, 0.0, 1.0)) * mix(0.82, 1.18, stripe); c = mix(c, vec3f(0.12, 0.115, 0.04), 0.5 * smoothstep(0.55, 0.8, noise(q * 0.7 + 3.0) * 0.6 + noise(q * 3.1) * 0.4));
  let cell = floor(p.xy / 0.23); let at = (fract(p.xy / 0.23) - 0.5) * 0.23 - (vec2f(hash3(vec3i(vec2i(cell), 3)), hash3(vec3i(vec2i(cell), 4))) - 0.5) * 0.16; let daisy = step(0.9 - 0.25 * smoothstep(0.5, 0.7, noise(q * 0.6 + 30.0)), hash3(vec3i(vec2i(cell), 5))) * smoothstep(0.011 + px * 0.5, 0.008, length(at)) * min(0.02 / px, 1.0);
  c = mix(c, mix(vec3f(0.75, 0.74, 0.68), vec3f(0.7, 0.45, 0.04), smoothstep(0.004, 0.003, length(at))), daisy);
  var n = normalize(n0 + (vec3f(noise(q * 31.0), noise(q * 31.0 + 7.0), 0.5) - 0.5) * 0.5 * seen(0.03, px));
  if (stone > 0.01) {
    let s = flags(p, n0, px); let moss = 0.45 * smoothstep(0.45, 0.7, noise(q * 3.0 + 5.0) * 0.5 + noise(q * 17.0) * 0.5); c = mix(c, mix(s.colour * 1.1, vec3f(0.06, 0.085, 0.025), moss), stone); n = normalize(mix(n, s.n, stone));
  }
  return Surface(c, 0.9, n);
}
/** Clouds of a fair day, drawn on a ceiling far overhead, and the sun. */
fn heavens(d: vec3f, sharp: bool) -> vec3f {
  let up = max(d.z, 0.02); let own = fract(dot(F.house, vec4f(13.71, 57.31, 91.17, 3.33))); let high = d.xy / (up + 0.12) * 1.5 + vec2f(7.0 + 60.0 * own, 7.0 + 37.0 * fract(own * 17.0)); // every building has a sky of its own
  let lit = 0.25 + 0.75 * F.extra.y;
  var c = mix(vec3f(0.66, 0.77, 0.92), vec3f(0.2, 0.38, 0.8), pow(clamp(d.z, 0.0, 1.0), 0.55)) * 0.95 * lit;
  // Heaps of cloud, eaten away at the edges by finer and finer noise. Their undersides are greyer the thicker they are.
  let warp = vec2f(noise(vec3f(high * 0.7, 3.0)), noise(vec3f(high * 0.7, 8.0))) * 1.1; let heap = noise(vec3f((high + warp) * 0.62, 1.0));
  var f = 0.0; var a = 0.5; var q = (high + warp * 0.6) * 1.9; let N = select(2, 6, sharp); for (var i = 0; i < N; i++) { f += a * noise(vec3f(q, 1.0 + f32(i))); q = mat2x2f(1.68, 1.26, -1.26, 1.68) * q; a *= 0.58; }
  let g = max(dot(d, F.sun), 0.0); let thick = heap * 0.62 + f / select(0.79, 1.14, sharp) * 0.42 - 0.46 - 0.1 * fract(own * 41.0); let body = smoothstep(0.0, 0.11, thick) * smoothstep(0.02, 0.2, d.z); let shade = smoothstep(0.05, 0.24, thick);
  let cloud = (mix(vec3f(3.0, 2.95, 2.85), vec3f(1.15, 1.22, 1.36), shade * 0.85) * (0.86 + 0.3 * f) + F.sunColour * 0.07 * pow(g, 5.0) * (1.0 - shade)) * lit;
  c = mix(c, cloud, body * 0.92); c += F.sunColour * (0.02 * pow(g, 8.0) + 0.12 * pow(g, 90.0) + 25.0 * smoothstep(0.99995, 0.99998, g)) * (1.0 - body * 0.8);
  return c;
}
/** One hour of nine, woven: bands of weather that run on from each cloth to the next, a sun or a moon that climbs and sinks along the row, and its light broken on the water below. */
fn woven(in: Out, n: vec3f, px: f32) -> Surface {
  let k = f32(in.layer & 15); let hue = (in.layer >> 4) & 3; let seed = f32(in.layer >> 6) * 7.3; let t = (k + 0.5) / 9.0; let u = in.uv.x; let v = in.uv.y; let along = u + k * 1.72;
  // The weaver works in rows a few millimetres high, so every edge is a flight of small steps.
  let row = select(0.006, px, px > 0.006); let vq = (floor(v / row) + 0.5) * row; let uq = (floor(along / (row * 0.6)) + 0.5) * row * 0.6;
  let day = smoothstep(0.08, 0.5, t) * smoothstep(1.06, 0.8, t); let dusk = smoothstep(0.62, 0.95, t); let dawn = smoothstep(0.1, 0.24, t) * smoothstep(0.48, 0.3, t);
  let sea = 1.15 + 0.1 * noise(vec3f(along * 0.5, seed, 2.0)); let high = (vq - sea) / 3.2;
  let drift = noise(vec3f(uq * 0.55 + seed, vq * 0.5, 3.0)) * 0.7 + noise(vec3f(uq * 1.7, vq * 1.6 + seed, 5.0)) * 0.3; let f = select(high * 7.0, (vq / sea) * 6.0, high < 0.0) + (drift - 0.5) * 3.4; let band = floor(f); let pick = hash3(vec3i(i32(band) + 40, in.layer >> 4, select(1, 2, high < 0.0)));
  let nights = array<vec3f, 4>(vec3f(0.012, 0.022, 0.075), vec3f(0.03, 0.014, 0.06), vec3f(0.008, 0.035, 0.05), vec3f(0.02, 0.02, 0.03)); let days = array<vec3f, 4>(vec3f(0.3, 0.45, 0.58), vec3f(0.62, 0.5, 0.36), vec3f(0.34, 0.5, 0.42), vec3f(0.58, 0.55, 0.48)); let fires = array<vec3f, 4>(vec3f(0.62, 0.15, 0.05), vec3f(0.55, 0.08, 0.12), vec3f(0.66, 0.3, 0.07), vec3f(0.5, 0.07, 0.03));
  var c = mix(nights[hue], days[hue], day); c = mix(c, fires[hue], clamp((0.75 * dawn + 0.9 * dusk) * smoothstep(1.0, 0.0, abs(high) * 1.1 + 0.35 * (pick - 0.5)), 0.0, 1.0));
  c *= 0.55 + 0.9 * pick; if (pick > 0.82) { c = mix(c, fires[(hue + 1) & 3] * 0.8, 0.5 * (day + dusk)); } if (high < 0.0) { c = mix(c * 0.55, nights[hue] * 1.6, 0.35); }
  // Sun or moon.
  let up = sin(t * PI); let middle = vec2f(0.28 * cos(t * PI * 1.1 + seed), sea + 0.25 + 2.0 * up); let q = vec2f(u, vq) - middle; let size = mix(0.3, 0.42, day); let disc = select(vec3f(0.95, 0.66, 0.2), vec3f(0.8, 0.78, 0.68), t < 0.2); let edge = length(q) - size + 0.01 * (noise(vec3f(uq * 22.0, vq * 22.0, seed)) - 0.5);
  if (edge < 0.0) { c = mix(disc, disc * vec3f(0.85, 0.6, 0.5), f32((i32(floor((q.y + 4.0) / 0.055)) & 1)) * smoothstep(0.1, -0.4, q.y)); } else if (edge < 0.035) { c = mix(c, nights[hue], 0.6); }
  if (high < 0.0) { let wide = size * (0.35 + 0.9 * hash3(vec3i(i32(floor(vq / 0.06)), in.layer, 8))) * smoothstep(-0.1, sea * 0.9, vq); if (abs(u - middle.x + 0.08 * (noise(vec3f(vq * 9.0, seed, 1.0)) - 0.5)) < wide && hash3(vec3i(i32(floor(vq / 0.06)), 3, in.layer)) > 0.35) { c = mix(c, disc, 0.8); } }
  // Hems, and the thread itself: each row a little different from the last, ribbed over the warp.
  let yarn = hash3(vec3i(i32(floor(v / 0.006)), i32(floor(along / 0.35 + 3.0 * hash3(vec3i(i32(floor(v / 0.006)), 1, 1)))), 4)); c *= mix(1.0, 0.72 + 0.56 * yarn, seen(0.02, px)); c *= 0.82 + 0.36 * noise(vec3f(along * 3.0, v * 40.0, 6.0));
  let rib = seen(0.0024, px); let warp = sin(along / 0.0048 * 2.0 * PI + select(0.0, PI, (i32(floor(v / 0.003)) & 1) == 1)); c *= 1.0 + 0.22 * rib * warp;
  return Surface(c, 0.95, normalize(n + vec3f(0.0, 0.35 * rib * cos(along / 0.0048 * 2.0 * PI), 0.25 * rib * sin(v / 0.003 * 2.0 * PI))));
}
/** A painting on old plaster. Its colours are soft, and its lines are kept as distances (`glass/fresco.ts`), so that they stay sharp through the binoculars. Paint has come away in flecks, and faded in patches. */
fn fresco(in: Out, n: vec3f, px: f32, foot: vec2f) -> Surface {
  let p = in.p; let size = f32(textureDimensions(painting).x); let texel = max(max(foot.x, foot.y) * size, 0.02); let page = pageOf(in.layer + 512); let lime = vec3f(0.5, 0.435, 0.32);
  let t = select(vec4f(lime, 1.0), textureSampleLevel(painting, filtered, in.uv, max(page, 0), log2(max(texel, 1.0))), page >= 0);
  let cloud = noise(p * 1.7 + 3.0) * 0.6 + noise(p * 5.3) * 0.4;
  // Turned, a different way each time, so that flecks do not show the grid that noise is made on.
  let p1 = vec3f(p.x * 0.8 + p.z * 0.6, p.y * 0.8 + p.z * 0.37, p.z * 0.8 - (p.x + p.y) * 0.6); let p2 = vec3f(p.x * 0.42 - p.z * 0.91, p.y * 0.42 - p.z * 0.63, p.z * 0.42 + (p.x + p.y) * 0.91) + 0.012 * noise(p1 * 47.0); let fine = seen(0.012, px); let finest = seen(0.004, px);
  let grain = noise(p1 * 31.0) * 0.5 + mix(0.5, noise(p2 * 83.0 + 5.0), fine) * 0.34 + mix(0.5, noise(p1 * 240.0), finest) * 0.16;
  // The line was put on with a brush that ran dry now and then.
  let ink = clamp(0.5 - (t.a - 0.5) * 8.0 / max(texel, 0.35), 0.0, 1.0) * mix(0.62, 1.0, smoothstep(0.3, 0.55, grain + 0.25 * (cloud - 0.5)));
  var wall = lime * (0.86 + 0.24 * cloud) * (0.9 + 0.2 * noise(p * 13.0)); wall = mix(wall, wall * vec3f(0.72, 0.62, 0.5), smoothstep(0.55, 0.8, noise(p * vec3f(3.0, 3.0, 1.1) + 9.0)) * 0.6); // damp has run down it
  let rough = noise(p2 * 11.0 + 31.0); let faded = clamp(0.1 + 0.3 * in.wear + 0.35 * in.wear * smoothstep(0.4, 0.7, cloud), 0.0, 0.7); var c = mix(mix(t.rgb, vec3f(0.085, 0.027, 0.016), ink * 0.9) * (wall / lime), wall, faded);
  let gone = smoothstep(0.0, 0.06, grain * 0.42 + rough * 0.26 + cloud * 0.75 - 0.93 + 0.3 * in.wear); c = mix(c, wall, gone * 0.85);
  // Laid by hand, and crazed.
  let crack = smoothstep(0.03, 0.0, abs(noise(p1 * 39.0 + 1.5 * noise(p2 * 21.0)) - 0.5)) * smoothstep(0.55, 0.75, noise(p * 4.7 + 12.0)) * fine * 0.16; c *= 1.0 - crack;
  let bend = (vec3f(noise(p * 6.0 + 1.0), noise(p * 6.0 + 21.0), noise(p * 6.0 + 41.0)) - 0.5) * 0.09 + (vec3f(noise(p * 37.0), noise(p * 37.0 + 8.0), noise(p * 37.0 + 16.0)) - 0.5) * 0.06 * seen(0.027, px);
  return Surface(c, 0.92, normalize(n + bend));
}
/** Brass where it has been walked on for centuries: yellow and smooth in the middle of things, browner at the edges. Below 0, the second number says it is metal. */
fn trodden(p: vec3f, n: vec3f, px: f32, worn: f32) -> Surface {
  let q = vec3f(p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6, 3.0); let dull = smoothstep(0.35, 0.75, noise(q * 5.0) * 0.5 + noise(q * 19.0) * 0.3 + noise(q * 71.0) * 0.2);
  let scratch = smoothstep(0.78, 0.9, noise(vec3f(q.x * 9.0, q.y * 420.0, 1.0))) + smoothstep(0.78, 0.9, noise(vec3f(p.x * 380.0 + p.y * 90.0, p.y * 7.0, 5.0)));
  let bend = vec3f(noise(q * 8.0) - 0.5, noise(q * 8.0 + 30.0) - 0.5, 0.0) * 0.07 + vec3f(noise(q * 55.0) - 0.5, noise(q * 55.0 + 30.0) - 0.5, 0.0) * 0.05 * seen(0.02, px);
  return Surface(mix(vec3f(0.6, 0.43, 0.2), vec3f(0.36, 0.25, 0.12), clamp(dull * 0.8 - 0.25 * worn, 0.0, 1.0)) * (1.0 + 0.18 * scratch * seen(0.004, px)), -0.35, normalize(n + bend));
}
/** How much feet have rubbed away here, 0 to 1. */
fn rubbed(p: vec3f, wear: f32) -> f32 { return wear * smoothstep(0.35, 0.72, noise(vec3f(p.xy * 2.7, 21.0)) * 0.6 + noise(vec3f(p.xy * 8.0, 4.0)) * 0.4); }
/** A slab with somebody in brass let into it. Outlines and lines are kept as distances (`glass/brass.ts`). Where a piece has been stolen, its bed is left, a finger deep, with the holes of its rivets. */
fn brassed(in: Out, n: vec3f, px: f32, foot: vec2f) -> Surface {
  let p = in.p; let size = f32(textureDimensions(painting).x); let texel = max(max(foot.x, foot.y) * size, 0.02); let page = pageOf(in.layer + 512);
  let t = select(vec4f(1.0, 0.0, 0.0, 1.0), textureSampleLevel(painting, filtered, in.uv, max(page, 0), log2(max(texel, 1.0))), page >= 0); let blur = max(texel, 0.25);
  let rim = (t.r - 0.5) * 8.0; let inside = clamp(0.5 - rim / blur, 0.0, 1.0); let gone = step(0.5, t.b); let trod = rubbed(p, in.wear);
  // The stone: Purbeck, nearly black where it keeps its polish, grey and pitted where it does not.
  let shells = smoothstep(0.58, 0.74, noise(vec3f(p.x * 77.0 + p.y * 51.0, p.y * 77.0 - p.x * 51.0, 2.0)) * 0.6 + noise(vec3f(p.x * 130.0 - p.y * 110.0, p.y * 130.0 + p.x * 110.0, 7.0)) * 0.4) * seen(0.02, px);
  var c = (vec3f(0.052, 0.054, 0.055) + 0.03 * noise(vec3f(p.xy * 6.0, 6.0))) * (1.0 + 0.5 * shells); c = mix(c, vec3f(0.135, 0.128, 0.115) * (0.8 + 0.4 * noise(vec3f(p.x * 41.0 + p.y * 23.0, p.y * 41.0 - p.x * 23.0, 1.4))), 0.1 + 0.6 * trod);
  let m = vec3f(noise(vec3f(p.xy * 7.0, 11.0)) - 0.5, noise(vec3f(p.xy * 7.0, 17.0)) - 0.5, 0.0) * 0.05; var s = Surface(c, 0.26 + 0.3 * trod, normalize(n + m));
  if (inside <= 0.0 && rim > 1.2) { return s; }
  // Pitch holds the metal down, and shows as a thin dark line all round it.
  let pitch = clamp(0.5 - (rim - 0.45) / blur, 0.0, 1.0);
  if (gone > 0.5) {
    let bed = vec3f(0.17, 0.158, 0.135) * (0.66 + 0.5 * noise(vec3f(p.xy * 37.0, 3.0)) + 0.3 * (noise(vec3f(p.xy * 160.0, 3.0)) - 0.5) * seen(0.01, px));
    // The side nearest the light is in shade.
    let wall = clamp(1.0 + rim * 0.55, 0.0, 1.0); let cell = floor(p.xy / 0.17); let hole = length(p.xy - (cell + 0.3 + 0.4 * vec2f(hash3(vec3i(vec2i(cell), 4)), hash3(vec3i(vec2i(cell), 5)))) * 0.17); let plug = smoothstep(0.0062 + px, 0.005, hole);
    return Surface(mix(s.colour, mix(bed, vec3f(0.02), max(wall * 0.75, plug * 0.9)), inside), mix(s.rough, 0.92, inside), normalize(n + m + vec3f(noise(vec3f(p.xy * 29.0, 1.0)) - 0.5, noise(vec3f(p.xy * 29.0, 9.0)) - 0.5, 0.0) * 0.3 * inside));
  }
  if (inside < 0.5) { return Surface(mix(s.colour, vec3f(0.012, 0.011, 0.01), pitch), mix(s.rough, 0.7, pitch), s.n); }
  // Lines thinner than a point of the picture would break up, so they are all cut a little wider.
  let ink = clamp(0.5 - ((t.a - 0.5) * 8.0 - 0.26) / max(texel, 0.3), 0.0, 1.0) * (1.0 - 0.72 * trod); let b = trodden(p, n, px, trod);
  if (t.g > 0.25) { let lost = smoothstep(0.6, 0.66, noise(vec3f(p.x * 120.0 + p.y * 90.0, p.y * 120.0 - p.x * 90.0, 2.0)) * 0.55 + noise(vec3f(p.x * 31.0 - p.y * 21.0, p.y * 31.0 + p.x * 21.0, 2.0)) * 0.45); return Surface(mix(select(vec3f(0.018, 0.017, 0.018), vec3f(0.2, 0.022, 0.014), t.g > 0.75), vec3f(0.16, 0.13, 0.085), lost * 0.8), 0.45 + 0.3 * lost, n); }
  if (ink > 0.5) { return Surface(mix(b.colour * 0.25, vec3f(0.016, 0.013, 0.01), ink), 0.6, n); }
  return Surface(b.colour * (1.0 - ink), b.rough, b.n);
}
fn surface(in: Out, n0: vec3f, px: f32, foot: vec2f) -> Surface {
  let p = in.p; let warmth = F.planes.w;
  let shift = 13.7; // so that noise cells do not line up with the axes
  var s = limestone(p + shift, px, warmth);
  var lies = p.y; var tone = 0.5; var gap = 0.0; var tooled = 0.5; var rough = 0.85;
  var n = n0;
  switch (in.material) {
    case 1u: {
      var m = marble(p + shift, px).colour; var r = 0.34;
      if (in.wear > 0.0) {
        // Purbeck loses its polish and goes grey, first where it is touched.
        let a = aged(p, in.wear); let top = smoothstep(0.7, 1.0, n.z) * in.wear; m = mix(m, vec3f(0.17, 0.165, 0.15) * (0.7 + 0.6 * noise(p * 40.0)), clamp(a * 0.75 + top * 0.25, 0.0, 0.85)); r = mix(0.36, 0.62, smoothstep(0.0, 0.4, in.wear)) + 0.14 * clamp(a + top * 0.4, 0.0, 1.0); // dull all over: patches that kept their polish would mirror the windows
        n = scarred(p, n, px, in.wear);
      }
      if (in.layer == 1) { // broken up and left in a damp wall for three centuries: grey and brown all over, and dark only where a little of the polish is left
        let kept = smoothstep(0.52, 0.7, noise(p * 3.1 + 4.0) * 0.6 + noise(p * 11.0) * 0.4); let stain = noise(p * 2.3 + 20.0) * 0.6 + noise(p * 8.0 + 2.0) * 0.4;
        m = mix(mix(vec3f(0.27, 0.255, 0.225), vec3f(0.19, 0.165, 0.125), stain) * (0.82 + 0.36 * noise(p * 45.0)) + 0.35 * m, m * 1.25 + 0.03, kept * 0.55); r = mix(0.72, 0.5, kept);
      }
      return Surface(m, r, n);
    }
    case 18u: {
      // A drum of coursed blocks, cut with a pattern that takes no notice of the joints.
      let R = 0.78 * 2.0 * PI; let k = i32(round(along_(p.y) / F.bay - 0.5)) + in.layer; let turn = k & 7; let kind = select(0, turn / 2 + 1, (turn & 1) == 0); let e = max(0.0025, px);
      let c = courses(in.uv.x * R, p.z, 0.34, 0.7, px); tone = c.x; gap = c.y; tooled = 0.9;
      let cut = incised(in.uv.x, p.z, kind);
      if (kind > 0) {
        let gu = (incised(in.uv.x + e / R, p.z, kind) - incised(in.uv.x - e / R, p.z, kind)) / (2.0 * e); let gz = (incised(in.uv.x, p.z + e, kind) - incised(in.uv.x, p.z - e, kind)) / (2.0 * e);
        n = normalize(n + (vec3f(-n0.y, n0.x, 0.0) * gu + vec3f(0.0, 0.0, 1.0) * gz) * 0.05);
        s.colour *= 1.0 - 0.3 * cut; gap *= 1.0 - cut;
      }
    }
    case 19u: {
      let along = in.uv.y * F.bay; let grain = noise(vec3f(in.uv.x * 9.0, along * 70.0, p.x + p.y)); let wood = mix(vec3f(0.13, 0.085, 0.05), vec3f(0.24, 0.165, 0.1), grain);
      if (in.layer > 0) { return Surface(wood * 0.75, 0.6, n); }
      let kept = smoothstep(0.34, 0.5, noise(vec3f(in.uv.x * 3.0, along * 11.0, p.y * 0.3)) * 0.6 + noise(vec3f(in.uv.x * 17.0, along * 60.0, p.y * 0.3)) * 0.4);
      let board = abs(fract(along / 0.27) - 0.5); let crack = smoothstep(0.004 + px, 0.0, (0.5 - board) * 0.27) * min(0.006 / px, 1.0);
      return Surface(mix(wood, lozenges(in.uv, px, bayOf(p)) * (0.75 + 0.3 * grain), kept * 0.92) * (1.0 - 0.7 * crack), 0.6, n);
    }
    case 0u: {
      if (in.layer > 0) { let c = courses(in.uv.x, p.z + 0.02 * noise(vec3f(in.uv.x * 2.0, 3.0, 1.0)), 0.15, 0.27, px); tone = c.x; gap = min(c.y * 1.3, 1.0); tooled = 1.2; s.colour *= 0.82 + 0.3 * fract(tone * 7.7); break; }
      let c = courses(in.uv.x, p.z, 0.29, 0.62, px); tone = c.x; gap = c.y; tooled = 0.8;
      if (!ASIDE && in.wear == 0.0) {
        let m = within(in.uv.x, p.z, 0.29, 0.62); let t = vec3f(-n0.y, n0.x, 0.0) * runs; lies = p.y + t.y * m.x;
        if (px < 0.006 && abs(n0.z) < 0.3) { let near_ = length(vec2f(p.x - F.trace[2].x, p.y - F.trace[2].y)); let k = signed(-m, tone, select(0.05, 0.6, near_ < 2.4)); let cut = smoothstep(0.0042, 0.0014, k.z) * seen(0.012, px); s.colour *= 1.0 - 0.42 * cut; if (k.z > 0.0004) { n = normalize(n + (t * k.x + vec3f(0.0, 0.0, 1.0) * k.y) / k.z * 0.9 * cut); } }
      }
    }
    case 2u: {
      let k = floor(in.uv.x / 0.37 + 0.45); tone = hash3(vec3i(i32(k), i32(floor(p.x * 0.7)), 5));
      let f = abs(fract(in.uv.x / 0.37 + 0.45) - 0.5); gap = joint((0.5 - f) * 0.37, px); tooled = 0.3;
    }
    case 3u: {
      if (WALK) { return flags(p, n, px); }
      if (EAST && !ASIDE && F.pave[0].w > 0.5 && p.y > F.pave[0].x && p.y < F.pave[0].z && abs(p.x) < select(F.pave[1].x, F.pave[1].y, p.y > F.pave[0].y)) { return paved(p, n, px); }
      // Flagstones: rows across the nave, some of dark stone.
      let row = floor(p.y / 0.64 + 0.27); let r = hash3(vec3i(i32(row), 91, 2));
      let w = 0.62 + 0.36 * r; let t = p.x / w + r * 5.0; let k = floor(t); let id = hash3(vec3i(i32(row), i32(k), 17));
      var d = min(min(fract(p.y / 0.64 + 0.27), 1.0 - fract(p.y / 0.64 + 0.27)) * 0.64, min(fract(t), 1.0 - fract(t)) * w);
      var c = calm(s.colour) * mix(vec3f(1.0), F.stone.rgb, 0.5) * mix(vec3f(0.66, 0.65, 0.62), vec3f(0.9, 0.84, 0.76), id) * 0.86;
      if (F.stone.w < 0.5 && id > 0.92) { c = marble(p + shift, px).colour * 1.6 + 0.05; }
      if (F.stone.w > 1.5) {
        // Black and white marble laid cornerwise, or with small black squares at the corners of big pale ones.
        let g = select(vec2f(p.x + p.y, p.x - p.y) * 1.25, p.xy / 0.62, F.stone.w > 2.5); let cell = floor(g + 0.5); let f = abs(g - cell);
        let grey = mix(vec3f(0.5, 0.49, 0.46), vec3f(0.64, 0.62, 0.57), hash3(vec3i(vec2i(cell), 31))) * (0.88 + 0.2 * noise(vec3f(p.xy * 5.0 + 4.0 * noise(vec3f(p.xy * 2.0, 1.0)), 2.0)));
        let black = marble(p + shift, px).colour * 1.3 + 0.03;
        if (F.stone.w > 2.5) {
          let q = abs(fract(g) - 0.5); let corner = 1.0 - q.x - q.y; // zero at the corners of the squares
          c = select(grey, black, corner < 0.2); d = min(abs(corner - 0.2) * 0.44, select(9.0, (0.5 - max(q.x, q.y)) * 0.62, corner > 0.2));
        } else { c = select(grey, black, (i32(cell.x) + i32(cell.y)) % 2 != 0); d = (0.5 - max(f.x, f.y)) * 0.57; }
      }
      let worn = noise(vec3f(p.xy * 2.1, 4.0)) * 0.6 + noise(vec3f(p.xy * 9.0, 8.0)) * 0.4;
      rough = 0.2 + 0.22 * worn + 0.1 * id;
      n = normalize(n + vec3f((hash3(vec3i(i32(row), i32(k), 23)) - 0.5) * 0.007, (hash3(vec3i(i32(row), i32(k), 29)) - 0.5) * 0.007, 0.0) + (vec3f(noise(vec3f(p.xy * 5.0, 1.0)), noise(vec3f(p.xy * 5.0, 2.0)), 0.5) - 0.5) * 0.006);
      gap = joint(d, px);
      // A ledger stone, if this bay has one.
      let slab = F.bays[bayOf(p)].ledger; let hold_ = vec2f(slab.z, slab.z * 2.0);
      let q = (p.xy - slab.xy) / max(hold_, vec2f(0.01));
      if (slab.w >= 0.0 && all(abs(q) < vec2f(1.0))) {
        let at = vec2f(q.x, -q.y) * 0.5 + 0.5; let page = i32(slab.w);
        let l = log2(max(px * f32(textureDimensions(inscription).x) / (2.0 * slab.z), 1.0));
        // Feet have rubbed it away in patches, most along the middle, and taken the corners off.
        let age = F.bays[bayOf(p)].windows.z; let trod = smoothstep(0.35, 0.75, noise(vec3f(p.xy * 2.3, 40.0 + slab.w)) * 0.55 + noise(vec3f(p.xy * 6.0, 9.0)) * 0.25 + 0.3 * (1.0 - abs(q.x))) * age;
        let cut = written(at, page, l) * (1.0 - 0.88 * trod);
        // Some have cracked across.
        let lean = hash3(vec3i(page, 3, 8)) - 0.5; let crack = select(9.0, abs(q.y - lean - 0.35 * lean * q.x - 0.05 * (noise(vec3f(p.xy * 5.0, 2.0)) - 0.5) - 0.012 * noise(vec3f(p.xy * 40.0, 2.0))) * hold_.y, hash3(vec3i(page, 1, 8)) < age * 0.6);
        let bitten = noise(vec3f(p.xy * 21.0, 5.0)) * 0.05 * age;
        let e = vec2f(1.0 / 1024.0, 0.0);
        let gx = written(at + e.xy, page, l) - written(at - e.xy, page, l);
        let gy = written(at + e.yx, page, l) - written(at - e.yx, page, l);
        c = (vec3f(0.052, 0.054, 0.055) + 0.03 * noise(vec3f(p.xy * 6.0, 6.0 + slab.w))) * mix(1.0, 2.6, cut); // letters show paler
        c = mix(c, vec3f(0.135, 0.128, 0.115) * (0.82 + 0.2 * noise(vec3f(p.x * 41.0 + p.y * 23.0, p.y * 41.0 - p.x * 23.0, 1.4)) + 0.16 * noise(vec3f(p.x * 71.0 - p.y * 97.0, p.y * 71.0 + p.x * 97.0, 1.6)) * seen(0.02, px)), trod * 0.75 + 0.12 * age);
        rough = mix(0.22 + 0.12 * worn + 0.25 * age * noise(vec3f(p.xy * 14.0, 3.0)), 0.8, cut);
        n = normalize(vec3f(gx * 0.7, -gy * 0.7, 1.0) * vec3f(1.0 - 0.85 * trod, 1.0 - 0.85 * trod, 1.0) + vec3f(noise(vec3f(p.xy * 7.0, 11.0)) - 0.5, noise(vec3f(p.xy * 7.0, 17.0)) - 0.5, 0.0) * 0.05 * age);
        let rim = min((1.0 - abs(q.x)) * hold_.x, (1.0 - abs(q.y)) * hold_.y); let corner = (1.0 - abs(q.x)) * hold_.x + (1.0 - abs(q.y)) * hold_.y;
        gap = max(joint(min(rim, crack), px), max(smoothstep(0.0, -0.004, rim - max(bitten - 0.026, 0.0) * 0.9), smoothstep(0.0, -0.004, corner - bitten * 2.0 + 0.02)) * 0.8);
      }
      return Surface(mix(c, c * 0.3, gap * 0.8), mix(rough, 0.9, gap), n);
    }
    case 4u: {
      let c = courses(in.uv.x + 3.0, in.uv.y, 0.17, 0.42, px); tone = c.x; gap = c.y * 0.7; tooled = 0.5;
      // Limewash, thin and uneven; the stones show through.
      let wash = F.endAt.z * smoothstep(0.1, 0.5, noise(p * 1.3) * 0.6 + noise(p * 4.0) * 0.4);
      s.colour = mix(s.colour, vec3f(0.78, 0.745, 0.66), wash); gap *= 1.0 - 0.6 * wash; tone = mix(tone, 0.5, wash * 0.7);
      if (F.endAt.w > 0.0) {
        // Painted to look like finer masonry than it is: double red lines, and a flower on each block. Much of it has gone.
        let row = floor(in.uv.y / 0.36); let g = vec2f(in.uv.x / 0.78 + 0.5 * (row - 2.0 * floor(row * 0.5)), in.uv.y / 0.36);
        let f = (fract(g) - 0.5) * vec2f(0.78, 0.36); let e = min(0.39 - abs(f.x), 0.18 - abs(f.y));
        let thin = min(0.007 / px, 1.0);
        var paint = (1.0 - smoothstep(0.0025, 0.0045 + px, abs(e - 0.012))) * thin;
        let r = length(f); let petal = 0.034 + 0.016 * cos(atan2(f.y, f.x) * 5.0);
        paint = max(paint, (1.0 - smoothstep(0.0, 0.003 + px, r - petal)) * smoothstep(0.008, 0.012 + px, r));
        paint = max(paint, (1.0 - smoothstep(0.002, 0.004 + px, abs(f.x - 0.012 * sin(f.y * 40.0)))) * step(f.y, -0.03) * step(-0.12, f.y) * thin);
        let kept = smoothstep(0.42, 0.6, noise(p * 0.9 + 20.0) * 0.55 + noise(p * 5.0) * 0.3 + noise(p * 21.0) * 0.15);
        s.colour = mix(s.colour, vec3f(0.42, 0.1, 0.055), paint * kept * F.endAt.w);
      }
    }
    case 6u: {
      let v = noise(p * 7.0 + 3.0 * noise(p * 3.0)); let vein = smoothstep(0.05, 0.0, abs(v - 0.5)) * noise(p * 11.0);
      return Surface(mix(vec3f(0.74, 0.69, 0.6), vec3f(0.42, 0.25, 0.16), vein * 0.6) * (1.0 - 0.45 * aged(p, in.wear)) * mix(vec3f(1.0), vec3f(0.42, 0.35, 0.27), in.wear * clamp(1.0 - in.open, 0.0, 1.0)), mix(0.42, 0.65, in.wear), scarred(p, n, px, in.wear * 0.8));
    }
    case 7u, 8u: {
      // White marble: nearly plain, with thin grey veins.
      let w = p + 0.12 * vec3f(noise(p * 6.0), noise(p * 6.0 + 30.0), noise(p * 6.0 + 60.0)); let v = noise(w * 5.0 + 9.0);
      var c = mix(vec3f(0.7, 0.69, 0.66), vec3f(0.42, 0.43, 0.44), smoothstep(0.035, 0.0, abs(v - 0.5)) * 0.5 * noise(p * 9.0)) * (0.94 + 0.1 * noise(p * 2.0));
      let lost = in.wear * smoothstep(0.5, 0.68, noise(p * 9.0 + 7.0) * 0.6 + noise(p * 37.0) * 0.4);
      if (in.material == 8u) { let l = lettering(in, foot); c = mix(c, vec3f(0.035, 0.032, 0.03), l * (0.75 + 0.25 * noise(p * 160.0)) * (1.0 - 0.8 * lost)); n = select(n, normalize(n + (noise(p * 90.0) - 0.5) * 0.06 * l), px < 0.004); }
      if (in.wear > 0.0) {
        // Yellowed, with soot run down from every ledge and settled in the corners.
        let run = noise(vec3f(p.xy * 26.0, p.z * 1.7)) * 0.6 + noise(vec3f(p.xy * 70.0, p.z * 4.0)) * 0.4;
        c *= mix(vec3f(1.0), vec3f(0.86, 0.76, 0.58), in.wear * (0.45 + 0.4 * noise(p * 5.0))); c *= 1.0 - in.wear * 0.5 * smoothstep(0.45, 0.8, run); c = mix(c, c * vec3f(0.36, 0.32, 0.27), in.wear * clamp(1.0 - in.open, 0.0, 1.0) * 1.1);
        let vein = abs(noise(p * vec3f(2.6, 2.6, 2.1) + 0.25 * noise(p * 21.0)) - 0.5); c *= 1.0 - in.wear * 0.65 * smoothstep(0.004 + px * 0.6, 0.0, vein) * step(0.5, noise(p * 1.9 + 60.0)); // hairline cracks
        n = scarred(p, n, px, in.wear * 0.55);
      }
      return Surface(c, mix(0.42, 0.7, in.wear), n);
    }
    case 9u: { let cut = lettering(in, foot); return Surface(mix(vec3f(0.022, 0.022, 0.024), vec3f(0.62, 0.42, 0.13) * (0.7 + 0.5 * noise(p * 120.0)), cut), mix(0.26, 0.4, cut), n); }
    case 10u: {
      if (in.layer == 5) { // wood stained black, brown again along its knocks
        let q = mat3x3f(0.8, 0.36, 0.48, -0.6, 0.48, 0.64, 0.0, -0.8, 0.6) * p; let worn = noise(q * 6.0 + 6.0) * 0.2 + noise(q * 43.0) * 0.36 + noise(q * 160.0) * 0.3 + noise(q * 430.0) * 0.14; let at = 0.74 - 0.09 * in.wear;
        return Surface(mix(vec3f(0.03, 0.026, 0.022) * (0.8 + 0.7 * noise(p * vec3f(150.0, 150.0, 30.0))) + 0.03 * in.wear * smoothstep(0.45, 0.75, noise(q * 5.0)), vec3f(0.17, 0.095, 0.05), smoothstep(at, at + 0.05, worn)), 0.42, scarred(p, n, px, in.wear * 0.7));
      }
      return Surface(vec3f(0.028, 0.027, 0.027) * (0.7 + 0.7 * noise(p * 90.0)), 0.48, n);
    }
    case 11u: {
      // Gilding over beaten metal: never quite flat, and dull brown where the dust lies or the gold has rubbed thin.
      let turned = mat3x3f(0.8, 0.36, 0.48, -0.6, 0.48, 0.64, 0.0, -0.8, 0.6) * p; let dull = smoothstep(0.42, 0.85, noise(turned * 7.0 + 2.0) * 0.5 + noise(turned * 29.0) * 0.3 + noise(turned * 90.0) * 0.2); let e = max(0.002, px); let q = mat3x3f(0.8, 0.36, 0.48, -0.6, 0.48, 0.64, 0.0, -0.8, 0.6) * p * 34.0; let g = vec3f(noise(q + vec3f(e * 34.0, 0.0, 0.0)), noise(q + vec3f(0.0, e * 34.0, 0.0)), noise(q + vec3f(0.0, 0.0, e * 34.0))) - noise(q);
      if (in.layer == 5) {
        // Gold leaf on a wooden frame: rubbed through to red clay, and in places down to the white ground.
        let worn = noise(turned * 6.0 + 4.0) * 0.2 + noise(turned * 41.0) * 0.36 + noise(turned * 150.0) * 0.3 + noise(turned * 420.0) * 0.14 + 0.1 * (in.open - 0.9); let at = 0.745 - 0.11 * in.wear; let clay = smoothstep(at, at + 0.03, worn); let ground = smoothstep(at + 0.075, at + 0.09, worn); let dirt = in.wear * clamp(0.35 + 0.9 * (1.0 - in.open) + 0.5 * dull, 0.0, 1.0);
        let c = mix(mix(vec3f(0.9, 0.6, 0.22), vec3f(0.27, 0.075, 0.035), clay * 0.85), vec3f(0.5, 0.44, 0.34), ground);
        return Surface(c * mix(vec3f(1.0), vec3f(0.5, 0.42, 0.3), dirt), select(0.36, 0.8, clay > 0.5), scarred(p, normalize(n - (g - n * dot(g, n)) / e * 0.0011 * seen(0.03, px)), px, in.wear * 0.6));
      }
      if (in.layer == 6) {
        // Bronze from a modern foundry: brown, even, brighter where hands or the light have been, and gone a little green where it is shut in.
        let mottle = noise(turned * 5.0) * 0.6 + noise(turned * 23.0) * 0.4; let green = smoothstep(0.75, 0.35, in.open) * smoothstep(0.35, 0.65, mottle);
        return Surface(mix(mix(vec3f(0.23, 0.135, 0.068), vec3f(0.4, 0.25, 0.125), smoothstep(0.35, 0.75, mottle)), vec3f(0.13, 0.17, 0.12), 0.6 * green), 0.42, normalize(n - (g - n * dot(g, n)) / e * 0.00022 * seen(0.03, px)));
      }
      if (in.layer == 7) {
        // Cast brass, turned and polished: even and bright where the cloth goes, brown where it does not.
        let mottle = noise(turned * 9.0) * 0.6 + noise(turned * 37.0) * 0.4; let shut = smoothstep(0.8, 0.35, in.open + 0.25 * (mottle - 0.5)); let old = clamp(in.wear * 1.5, 0.0, 1.0); let tarnish = clamp(0.8 * shut + old * (0.25 + 0.5 * smoothstep(0.4, 0.75, mottle)), 0.0, 0.92);
        return Surface(mix(vec3f(0.84, 0.59, 0.25), mix(vec3f(0.2, 0.125, 0.05), vec3f(0.17, 0.14, 0.07), old), tarnish), 0.27 + 0.2 * tarnish + 0.06 * mottle, scarred(p, normalize(n - (g - n * dot(g, n)) / e * 0.00007 * seen(0.03, px)), px, in.wear * 0.5));
      }
      if (in.layer > 0) {
        // Organ pipes: smooth, streaked with dust, and from 1 to 3 painted with chevrons, lozenges or leaves climbing in turn.
        let streak = noise(vec3f(p.xy * 60.0, p.z * 2.0)); let gold = mix(vec3f(0.93, 0.6, 0.2), vec3f(0.5, 0.31, 0.11), clamp(0.55 * dull + 0.5 * streak - 0.1, 0.0, 1.0)); var c = gold;
        if (in.layer < 4) {
          let g = vec2f(in.uv.x * 8.0, in.uv.y / 0.085); var f = g.y + 1.2 * abs(fract(g.x) - 0.5); if (in.layer == 2) { f = abs(fract(g.x) - 0.5) + abs(fract(g.y * 0.6) - 0.5) + floor(g.y * 0.6) + 1.3 * floor(g.x); } if (in.layer == 3) { f = g.y + 0.35 * sin(g.x * 3.1416) + 0.5 * abs(sin(g.y * 3.1416 + g.x * 6.2832)); }
          let k = i32(floor(f)) & 3; let edge = min(fract(f), 1.0 - fract(f)); let blur = px / 0.085 + 0.02; let paints = array<vec3f, 4>(vec3f(0.3, 0.035, 0.022), gold, select(vec3f(0.03, 0.07, 0.19), vec3f(0.035, 0.13, 0.075), in.layer == 2), gold);
          c = mix(gold, paints[k], smoothstep(0.13 - blur, 0.13 + blur, edge) * smoothstep(0.72, 0.6, noise(turned * 9.0) * 0.6 + noise(turned * 41.0) * 0.4));
        }
        return Surface(c, 0.26, normalize(n + 0.05 * (vec3f(noise(p * vec3f(9.0, 9.0, 2.5)), noise(p * vec3f(9.0, 9.0, 2.5) + 7.0), 0.5) - 0.5)));
      }
      return Surface(mix(vec3f(1.0, 0.72, 0.28), vec3f(0.55, 0.36, 0.15), clamp(dull * (0.65 + 0.6 * in.wear) + 0.45 * in.wear, 0.0, 1.0)) * (1.0 - 0.3 * in.wear * (1.0 - in.open)), 0.3, normalize(n - (g - n * dot(g, n)) / e * 0.0045 * seen(0.03, px)));
    }
    case 12u: { return Surface(vec3f(0.78, 0.72, 0.58), 0.45, n); }
    case 14u: { return Surface(vec3f(0.006, 0.007, 0.007), 0.05, n); }
    case 15u: {
      let l = log2(max(max(foot.x, foot.y) * f32(textureDimensions(painting).x), 1.0));
      let page = pageOf(in.layer + 512); let c = select(s.colour * 0.7, textureSampleLevel(painting, filtered, in.uv, max(page, 0), l).rgb, page >= 0);
      // Old paint: dulled, crazed, and flaked away in places to the wood or stone.
      let bare = 0.7 - 0.2 * in.wear; let gone = smoothstep(bare, bare + 0.08, noise(p * 13.0 + 4.0) * 0.6 + noise(p * 55.0) * 0.4);
      return Surface(mix(mix(c, vec3f(dot(c, vec3f(0.35))), 0.3 * in.wear) * vec3f(0.86, 0.82, 0.74) * (0.8 + 0.3 * noise(p * 30.0)) * (1.0 - 0.25 * in.wear), s.colour * 0.7, gone * 0.85), 0.55, n);
    }
    case 20u: {
      // Paint on stone: gone from wherever a hand or a rag could reach, and still bright in the hollows.
      let hues = array<vec3f, 4>(vec3f(0.43, 0.075, 0.045), vec3f(0.06, 0.13, 0.3), vec3f(0.09, 0.2, 0.09), vec3f(0.68, 0.45, 0.13)); let fresh = in.layer > 3 && in.layer < 8; var hue = hues[in.layer & 3]; // from 4 on, Victorian paint, which has hardly been touched
      let grime = select(in.wear, 0.0, fresh); let bare = calm(s.colour) * F.stone.rgb * (0.88 + 0.2 * noise(p * 3.0)) * mix(vec3f(1.0), vec3f(0.62, 0.56, 0.47), aged(p, grime) * 0.8) * mix(vec3f(1.0), vec3f(0.4, 0.35, 0.29), grime * clamp(1.0 - in.open, 0.0, 1.0)); let reach = select(0.3 + 0.32 * in.open, 0.16, fresh);
      let q = mat3x3f(0.8, 0.36, 0.48, -0.6, 0.48, 0.64, 0.0, -0.8, 0.6) * p + 0.03 * (vec3f(noise(p * 31.0), noise(p * 31.0 + 9.0), noise(p * 31.0 + 23.0)) - 0.5); // off the axes, or flakes come out square
      let kept = smoothstep(reach - 0.04, reach + 0.1, noise(q * 5.0 + 3.0) * 0.4 + noise(q.zxy * 17.0) * 0.34 + noise(q.yzx * 47.0) * 0.26);
      // The backs of niches were sown with gold flowers, five across.
      if (in.uv.x > 0.5) { let g = vec2f(in.uv.x * 5.0, in.uv.y / 0.13 + 0.5 * f32(i32(floor(in.uv.x * 5.0)) & 1)); let f = (fract(g) - 0.5) * vec2f(0.13, 0.13); let r = length(f); hue = mix(hue, hues[3], smoothstep(0.002 + px, 0.0, r - 0.017 - 0.013 * cos(atan2(f.y, f.x) * 4.0)) * min(0.03 / px, 1.0)); }
      let faded = mix(hue, vec3f(dot(hue, vec3f(0.33))), 0.12) * (0.75 + 0.45 * noise(p * 41.0)) + 0.012;
      return Surface(mix(bare, faded, select(kept * 0.9, 0.0, in.layer > 7)), select(0.8, 0.45, (in.layer & 3) == 3), scarred(p, n, px, 0.35)); // 8 is bare stone
    }
    case 21u, 22u: {
      let level = normalize(vec3f(-n0.y, n0.x, 0.0) + vec3f(0.0, 1e-3, 0.0)); let grain = select(vec3f(0.0, 0.0, 1.0), select(level, vec3f(0.0, 1.0, 0.0), abs(n0.z) > 0.97), (in.layer & 1) == 1); let o = oak(p, grain, px, abs(dot(n0, grain)));
      let dust = in.wear * clamp(1.0 - in.open, 0.0, 1.0); var c = o.colour * mix(1.0, 0.5, dust) * (0.85 + 0.35 * noise(p * 2.3)); var r = o.rough + 0.2 * dust;
      if (in.material == 22u && in.layer == 9) {
        // A whole ceiling of it, seen from far below: large stars and small ones in turn, `uv` counting them.
        let id = floor(in.uv); let f = (fract(in.uv) - 0.5) * 0.52; let l = length(f); let big = ((i32(id.x) + i32(id.y)) & 1) == 0; let ray = pow(abs(cos(atan2(f.y, f.x) * 4.0)), 5.0); let star = select(0.05, 0.1, big) * (0.34 + 0.66 * ray);
        c = mix(vec3f(0.022, 0.062, 0.27) * (0.75 + 0.3 * noise(p * 1.7) + 0.25 * noise(p * 19.0)), vec3f(0.78, 0.53, 0.17) * (0.85 + 0.3 * noise(p * 31.0)), smoothstep(0.003 + px, 0.0, l - star) * min(0.1 / px, 1.0)); r = 0.6;
      } else if (in.material == 22u) {
        let g = vec2f(in.uv.x * 5.0, in.uv.y / 0.13 + 0.5 * f32(i32(floor(in.uv.x * 5.0)) & 1)); let f = (fract(g) - 0.5) * 0.13; let l = length(f); let star = 0.012 + 0.015 * pow(abs(cos(atan2(f.y, f.x) * 3.0)), 3.0);
        c = mix(vec3f(0.035, 0.085, 0.27) * (0.8 + 0.4 * noise(p * 17.0)), vec3f(0.72, 0.48, 0.15), smoothstep(0.002 + px, 0.0, l - star) * min(0.03 / px, 1.0)) * (0.7 + 0.3 * in.open); r = 0.55;
      }
      else if (in.layer == 6) { c = vec3f(0.36, 0.215, 0.105) * clamp(0.55 + dot(c, vec3f(2.4)), 0.5, 1.2); } // the colour of honey, as carvings are that were never handled
      else if (in.layer > 3) { c = vec3f(0.52, 0.4, 0.27) * clamp(0.62 + dot(c, vec3f(1.6)), 0.6, 1.15); r = 0.5; } // pale, and only oiled
      else if (in.layer > 1) { c *= vec3f(0.5, 0.34, 0.27); r = 0.3 + 0.25 * dust; } // dark, and polished by three centuries of vergers
      return Surface(c, r, scarred(p, n, px, in.wear * 0.5));
    }
    case 23u: {
      let weave = seen(0.0016, px) * (0.5 + 0.5 * sin(in.uv.x * 4200.0) * sin(in.uv.y * 4200.0));
      if (in.layer == 4) { return Surface(vec3f(0.74, 0.72, 0.67) * (0.9 + 0.12 * noise(p * 60.0)) * (0.9 + 0.1 * weave), 0.9, n); }
      let hues = array<vec3f, 4>(vec3f(0.3, 0.018, 0.022), vec3f(0.03, 0.12, 0.05), vec3f(0.03, 0.05, 0.19), vec3f(0.5, 0.37, 0.15)); let ground = hues[in.layer & 3]; let thread = select(vec3f(0.62, 0.45, 0.17), vec3f(0.33, 0.12, 0.05), in.layer == 3);
      // Damask: ogee bands that part and meet, and a flower in every space between.
      let g = in.uv / vec2f(0.24, 0.36); let edge = 0.012 + 1.6 * px; let fx = abs(fract(g.x + 0.5) - 0.5); let swing = 0.25 + 0.25 * cos(2.0 * PI * g.y); let band = abs(fx - swing) * 0.24;
      var figure = smoothstep(edge * 0.5 + 0.006, 0.006, band) * (0.55 + 0.45 * step(0.25, fract(g.y * 9.0))); let inside = fx < swing; let c = vec2f(fract(g.x + select(0.0, 0.5, inside)) - 0.5, fract(g.y + select(0.0, 0.5, inside)) - 0.5) * vec2f(0.24, 0.36); let r = length(c); let a = atan2(c.y, c.x);
      figure = max(figure, smoothstep(edge * 0.5, 0.0, r - 0.05 * (0.62 + 0.38 * abs(cos(a * 4.0)))) * smoothstep(0.004, 0.012, abs(r - 0.022))); figure = max(figure, smoothstep(edge * 0.4, 0.0, abs(c.x) - 0.022 * sin(clamp((abs(c.y) - 0.055) / 0.06, 0.0, 1.0) * PI)) * step(0.055, abs(c.y)) * step(abs(c.y), 0.115));
      return Surface(mix(ground, thread, figure * 0.8) * (0.82 + 0.3 * noise(p * vec3f(90.0, 90.0, 8.0))) * (0.85 + 0.15 * weave), mix(0.9, 0.55, figure), n);
    }
    case 24u: {
      // A station of the cross: its colours, with the height of its relief where other pictures keep transparency. See src/stations.
      let size = vec2f(textureDimensions(painting)); let k = in.layer & 15; let l = max(log2(max(foot.x * size.x, foot.y * size.y)), 0.0); let t = textureSampleLevel(painting, filtered, in.uv, k, l);
      // Gold is known by its colour, as `golden` in artists.ts knows it. Those numbers are for colours as a screen has them.
      let gilt = in.wear > 0.499; let c = pow(t.rgb, vec3f(1.0 / 2.2)); let gold = gilt && smoothstep(0.5, 0.38, c.b / max(c.r, 0.01)) * smoothstep(0.62, 0.68, c.g / max(c.r, 0.01)) * smoothstep(0.5, 0.64, c.r) > 0.5;
      let deep = (in.wear - select(0.0, 0.5, gilt)) * 0.2 * size.x; let e = max(exp2(l), select(1.0, 2.5, gold)); let x = vec2f(e / size.x, 0.0); let y = vec2f(0.0, e / size.y); // in the picture's own pixels
      let hx = textureSampleLevel(painting, filtered, in.uv + x, k, l).a - textureSampleLevel(painting, filtered, in.uv - x, k, l).a; let hy = textureSampleLevel(painting, filtered, in.uv + y, k, l).a - textureSampleLevel(painting, filtered, in.uv - y, k, l).a;
      let up = vec3f(0.0, 0.0, 1.0); let right = normalize(cross(up, n0)); let flat_ = select(1.0, smoothstep(0.006, 0.02, abs(hx) + abs(hy)), gold); // heights come in steps of 1/255, and gold would show each of them
      let m = normalize(n0 - (right * hx - up * hy) * flat_ * deep / (2.0 * e));
      if (gold) { return Surface(vec3f(1.0, 0.72, 0.3) * (t.r / 0.71) * (0.92 + 0.1 * noise(p * 23.0) + 0.06 * noise(p.zyx * 71.0 + p.yxz * 40.0)), -0.3, m); } // below nothing: metal
      // The stored light is too even to show carving. In an aisle most of it comes from above, over one's shoulder.
      return Surface(t.rgb * clamp(1.0 + 1.1 * dot(m, up * 0.85 - right * 0.4), 0.35, 1.8), array<f32, 4>(0.8, 0.2, 0.36, 0.46)[(in.layer >> 4) & 3], m);
    }
    case 25u: { return tiles(p, n, px); }
    case 26u: {
      // Sheets of lead, dressed over a roll of wood wherever two meet, and grey with age.
      let sheet = in.uv.x / 0.62; let k = floor(sheet); let f = (fract(sheet) - 0.5) * 0.62; let edge = 0.31 - abs(f); let drip = fract(in.uv.y / 2.1 + 0.37 * hash3(vec3i(i32(k), 2, 6))) * 2.1; let side = normalize(cross(vec3f(0.0, 0.0, 1.0), n0) + vec3f(1e-5));
      let streak = noise(vec3f(in.uv.x * 9.0, in.uv.y * 0.6, 4.0)) * 0.6 + noise(vec3f(in.uv.x * 41.0, in.uv.y * 1.9, 5.0)) * 0.4; var c = mix(vec3f(0.15, 0.158, 0.17), vec3f(0.36, 0.37, 0.38), streak) * (0.88 + 0.24 * hash3(vec3i(i32(k), i32(floor(in.uv.y / 2.1)), 7)));
      c *= 1.0 - 0.45 * smoothstep(0.05 + px, 0.03, abs(edge - 0.05)) - 0.4 * smoothstep(0.012 + px, 0.0, drip) * min(0.03 / px, 1.0);
      return Surface(c, 0.55, normalize(n0 + side * sign(f) * -0.9 * smoothstep(0.05, 0.02, edge) * smoothstep(0.0, 0.02, edge) * seen(0.05, px) + (vec3f(noise(p * 5.0), noise(p * 5.0 + 9.0), 0.5) - 0.5) * 0.12));
    }
    case 27u: { return lawn(p, n, px); }
    case 29u: {
      // Windows by day, from outside: dark, crossed with lead, each quarry leaning its own way.
      let g = vec2f(p.x + p.y, p.z) / vec2f(0.17, 0.24); let u = vec2f(g.x + g.y, g.x - g.y); let id = floor(u); let f = 0.5 - abs(fract(u) - 0.5); let lead = smoothstep(0.045 + px * 2.0, 0.03, min(f.x, f.y)) * min(0.03 / px, 1.0);
      let bend = vec3f(hash3(vec3i(vec2i(id), 11)) - 0.5, hash3(vec3i(vec2i(id), 12)) - 0.5, hash3(vec3i(vec2i(id), 13)) - 0.5) * 0.14 * seen(0.3, px);
      return Surface(mix(vec3f(0.012, 0.015, 0.017) * (0.6 + 0.9 * hash3(vec3i(vec2i(id), 14))), vec3f(0.05, 0.052, 0.055), lead), mix(0.12, 0.7, lead), normalize(n0 + bend));
    }
    case 16u: { return Surface(vec3f(0.13, 0.12, 0.13), 0.18, n); }
    case 30u: { return woven(in, n, px); }
    case 31u: { return fresco(in, n, px, foot); }
    case 32u: { return brassed(in, n, px, foot); }
    case 34u: { return tempera(in, n, px, foot); }
    case 35u: { return cubes(in, n, px, foot); }
    // A leaf of a book, browner towards its edges, with the heading in red.
    case 36u: { let ink = lettering(in, foot); let q = vec2f(in.uv.x, fract(in.uv.y * 2.0)); let edge = max(smoothstep(0.1, 0.0, min(min(q.x, 1.0 - q.x), min(q.y, 1.0 - q.y) * 1.4)), 0.0); let sheet = mix(vec3f(0.69, 0.63, 0.5), vec3f(0.5, 0.4, 0.26), 0.55 * edge + 0.25 * (noise(p * 31.0) - 0.4)); let red = step(q.y, 0.112); return Surface(mix(sheet, mix(vec3f(0.03, 0.026, 0.024), vec3f(0.42, 0.05, 0.03), red), ink * 0.94), 0.85, n); }
    case 33u: { let trod = rubbed(p, in.wear); let cut = lettering(in, foot) * (1.0 - 0.7 * trod); let b = trodden(p, n, px, trod); if (cut > 0.5) { return Surface(mix(b.colour * 0.25, vec3f(0.016, 0.013, 0.01), cut), 0.6, n); } return Surface(b.colour * (1.0 - cut), b.rough, b.n); }
    case 37u: { return dial(in, n, px); }
    case 38u: {
      // Old silk: faded most where the light has been, brown with dust in its folds, and split into threads.
      let l = log2(max(max(foot.x, foot.y) * f32(textureDimensions(painting).x), 1.0)); let page = pageOf(in.layer + 512); var c = select(vec3f(0.24, 0.2, 0.15), textureSampleLevel(painting, filtered, in.uv, max(page, 0), l).rgb, page >= 0);
      let blotch = noise(vec3f(in.uv * 5.0, f32(in.layer))) * 0.6 + noise(vec3f(in.uv * 17.0, f32(in.layer) + 4.0)) * 0.4; let fade = clamp(0.14 + in.wear * (0.3 + 0.7 * blotch), 0.0, 0.85);
      c = mix(c, vec3f(dot(c, vec3f(0.3, 0.5, 0.2))) * vec3f(0.95, 0.8, 0.58) + vec3f(0.13, 0.1, 0.062), fade); c *= mix(vec3f(1.0), vec3f(0.78, 0.67, 0.52), in.wear * smoothstep(0.45, 0.8, noise(vec3f(in.uv * 9.0, 2.0))));
      let thread = seen(0.003, px) * (noise(vec3f(in.uv.x * 30.0, in.uv.y * 900.0, 1.0)) - 0.5);
      return Surface(c * (1.0 + 0.7 * thread) * (0.75 + 0.25 * in.open), 0.75, n);
    }
    default: {}
  }
  s.colour = calm(s.colour) * F.stone.rgb; if (!ASIDE && in.wear == 0.0) { s.colour *= told(p, lies, tone); }
  if (in.wear > 0.0) {
    let a = aged(p, in.wear); s.colour *= mix(vec3f(1.0), vec3f(0.62, 0.56, 0.47), a * 0.8); s.colour = mix(s.colour, s.colour * vec3f(0.34, 0.29, 0.23), in.wear * clamp(1.0 - in.open, 0.0, 1.0));
    s.colour = mix(s.colour, s.colour * 0.55, in.wear * smoothstep(0.35, 0.0, p.z) * 0.6); n = scarred(p, n, px, in.wear); // boots and mops along the foot
  }
  var c = s.colour * (0.9 + 0.22 * tone) * mix(vec3f(1.0), vec3f(1.03, 0.98, 0.9), hash3(vec3i(i32(tone * 997.0), 3, 3)));
  c *= 0.93 + 0.14 * noise(vec3f(p.xy * 0.9, p.z * 0.35)); // damp, soot and cleaning
  if (WALK) {
    // Out of doors: lichen in spots, black where rain never washes, and green low down and wherever it stays wet.
    let coat = noise(p * 1.7 + 11.0) * 0.55 + noise(p * 8.0) * 0.3 + noise(p * 33.0) * 0.15; let away_ = max(abs(p.x - F.garth.x), abs(p.y - F.garth.y)) - F.garth.z; let bare_ = smoothstep(0.75, 0.05, away_) + smoothstep(4.75, 5.0, p.z);
    let old = clamp(bare_, 0.0, 1.0); let run = noise(vec3f(p.xy * 2.3, p.z * 0.22) + 5.0) * 0.55 + noise(vec3f(p.xy * 11.0, p.z * 0.7)) * 0.3 + noise(vec3f(p.xy * 43.0, p.z * 3.0)) * 0.15;
    c *= mix(1.0, 0.8 + 0.4 * coat, old); c = mix(c, vec3f(dot(c, vec3f(0.33))) * vec3f(1.02, 1.0, 0.95), 0.4 * old); // weathered grey
    c *= 1.0 - old * (0.34 * smoothstep(0.46, 0.76, run) + 0.5 * (1.0 - clamp(in.open, 0.0, 1.0)));
    let wet = smoothstep(1.15, 0.0, p.z + 0.5 * (noise(p * 2.7) - 0.5)) * smoothstep(0.36, 0.62, coat); c = mix(c, c * vec3f(0.5, 0.66, 0.34), wet * mix(0.55, 0.9, clamp(bare_, 0.0, 1.0)));
    if (bare_ > 0.5) { let spot = smoothstep(0.71, 0.76, noise(p * 19.0 + 2.0) * 0.6 + noise(p * 5.0 + 40.0) * 0.4); c = mix(c, vec3f(0.5, 0.47, 0.32), spot * 0.55 * seen(0.12, px)); }
  }
  c = mix(c, c * vec3f(0.62, 0.58, 0.52), gap);
  if (px < 0.004) {
    let e = max(0.0004, px * 0.7); let q = p + shift;
    let h = relief(q, px, tooled);
    let g = vec3f(relief(q + vec3f(e, 0.0, 0.0), px, tooled), relief(q + vec3f(0.0, e, 0.0), px, tooled), relief(q + vec3f(0.0, 0.0, e), px, tooled)) - h;
    n = normalize(n - (g - n * dot(g, n)) / e);
  }
  return Surface(c, rough, n);
}

fn gloss(n: vec3f, v: vec3f, l: vec3f, rough: f32) -> f32 {
  let h = normalize(v + l); let a = rough * rough; let nh = max(dot(n, h), 0.0); let k = nh * nh * (a * a - 1.0) + 1.0;
  return (0.04 + 0.96 * pow(1.0 - max(dot(h, v), 0.0), 5.0)) * a * a / (PI * k * k) * 0.25;
}
/** Bright pixels are held back before samples are averaged, or edges against windows would stay jagged. Undone in `post.wgsl`. */
/** The last number tells `resolve` whether to trust the same spot in earlier frames: 0 for things that change as you walk past them. */
fn hold(c: vec3f) -> vec4f { let e = clamp(c, vec3f(0.0), vec3f(4000.0)); return vec4f(e / (1.0 + max(e.r, max(e.g, e.b))), 1.0); }

@fragment fn fs(in: Out) -> @location(0) vec4f {
  let foot = fwidth(in.uv) * F.mirror.y; // before any branch, as derivatives must be
  let level = vec3f(-in.n.y, in.n.x, 0.0); runs = select(-1.0, 1.0, dot(vec2f(dpdx(in.uv.x), dpdy(in.uv.x)), vec2f(dot(dpdx(in.p), level), dot(dpdy(in.p), level))) > 0.0);
  if (WALK && in.material == 28u) { return hold(heavens(normalize(in.p - F.eye), true)); }
  if (in.material == 13u) { return vec4f(hold(mix(vec3f(5.0, 2.6, 0.9), vec3f(3.2, 1.1, 0.22), in.uv.y) * (0.35 + 0.65 * smoothstep(0.0, 0.3, in.uv.y)) * (0.96 + 0.04 * sin(F.mirror.w * 3.7 + in.p.x * 30.0))).rgb, 0.3); }
  let away = F.eye - in.p; let far = length(away); let v = away / far; let px = F.pixel * far;
  let n0 = normalize(in.n);
  let s = surface(in, n0, px / max(abs(dot(n0, v)), 0.25), foot);
  let j = fract(hash3(vec3i(vec2i(in.clip.xy), 0)) + F.wander);
  var c = s.colour * (ambient(in.p, n0, s.colour, in.open, j) * (0.82 + 0.18 * dot(s.n, n0)) + lamps(in.p, s.n) / PI * mix(in.open, 1.0, 0.4));
  let near = candleLight(in.p, s.n);
  c += s.colour * near / PI * mix(clamp(in.open, 0.0, 1.0), 1.0, 0.3);
  let metal = (in.material == 11u && s.rough < 0.6) || in.material == 16u || s.rough < 0.0;
  if (metal) { // no colour of its own, only what it reflects
    let r = reflect(-v, s.n); let hall = bounceAt(in.p + n0 * 0.2);
    // The stored light is too smooth to be a reflection, so the piers and windows it lacks are made up. What is shut in reflects its neighbours.
    let bars = 0.45 + 1.1 * smoothstep(0.3, 0.7, noise(vec3f(r.xy * 4.5, r.z * 1.6) + 3.0));
    c = s.colour * (along(hall, r, 0.95) * 1.1 * bars * clamp(in.open, 0.0, 1.0) + near * 0.12);
  }
  if (in.material == 12u) { c += vec3f(1.0, 0.45, 0.13) * 0.55 * exp(-in.uv.y / 0.022); } // wax glows below its flame
  if (in.material == 38u) { c += s.colour * sqrt(s.colour) * (ambient(in.p - n0 * 0.01, -n0, s.colour, in.open, j) + lamps(in.p, -s.n) / PI) * 0.9; } // silk lets through what falls on the back of it, in a deeper colour
  let nl = select(dot(s.n, F.sun), abs(dot(s.n, F.sun)) * 0.8, in.material == 38u && dot(n0, F.sun) < 0.0);
  if (nl > 0.0 && (dot(n0, F.sun) > -0.05 || in.material == 38u)) {
    let q = in.p + n0 * select(0.012, -0.012, dot(n0, F.sun) <= -0.05);
    let ray = sunRay(q); let g = ray.colour;
    if (max(g.r, max(g.g, g.b)) > 0.001) {
      let e = F.sunColour * g * sunShadow(q + n0 * select(0.0, 0.02, ray.wide), ray.wide, j) * tombSun(q) * nl;
      c += e * select(s.colour / PI + gloss(s.n, v, F.sun, s.rough), s.colour * gloss(s.n, v, F.sun, 0.3) * 8.0, metal);
    }
  }
  let f = 0.04 + 0.96 * pow(1.0 - max(dot(s.n, v), 0.0), 5.0);
  if (WALK) { if (in.material == 29u && s.rough < 0.5) { let r = reflect(-v, s.n); c += select(groundMean() * 0.7, heavens(r, false), r.z > 0.0) * f * 0.9; } return hold(c); }
  let laid_ = in.material == 32u || in.material == 33u; // brasses, which lie in the floor and shine as it does
  if ((in.material == 3u || in.material == 25u || laid_) && F.extra.x < 0.5) {
    // The floor is polished by feet, not by machines: reflections stretch and soften.
    let rough = abs(s.rough);
    let uv = in.clip.xy / F.extra.zw + (s.n.xy) * vec2f(0.9, 1.6) * vec2f(dot(F.right.xy, vec2f(1.0)), 1.0) * 0.5;
    let lod = clamp(1.6 + rough * 9.0, 0.0, 6.0);
    var r = vec3f(0.0);
    for (var i = 0; i < 4; i++) { let a = (f32(i) + j) * 1.5708; let out = sqrt((f32(i) + fract(j * 7.31)) * 0.25) * 1.3; r += textureSampleLevel(mirrored, filtered, turned(uv + vec2f(cos(a), sin(a) * 1.8) * out * rough * 0.018), lod * 0.6).rgb; }
    c += r * select(vec3f(0.25 * f * (1.0 - rough * 0.8)), s.colour * 0.3, metal);
  } else if (in.material == 14u) {
    if (F.extra.x < 0.5) {
      // Water, all but still. What it shows is the hall drawn a second time from under its surface.
      let ripple = (vec2f(noise(vec3f(in.p.xy * 3.0, 1.0)), noise(vec3f(in.p.xy * 3.0, 7.0))) - 0.5) * 0.0012;
      c = c * 0.5 + textureSampleLevel(pool, filtered, turned(in.clip.xy / F.extra.zw + ripple), 0.0).rgb * f;
    }
  } else if ((s.rough < 0.5 || in.material == 21u) && !metal) { let r = reflect(-v, s.n); c += along(bounceAt(in.p + n0 * 0.25), r, 1.0) * min(f, select(0.35, 0.14, in.material == 21u)) * in.open * select(1.0, 1.1 - 1.2 * s.rough, in.material == 21u); } // oak shines a little, less where the grain is open
  return vec4f(hold(c).rgb, select(1.0, 0.0, in.material == 3u || in.material == 25u || in.material == 14u || laid_));
}

// Glass: the sky behind it, coloured. Lead and paint are in the picture; the surface has a faint shine of its own.
/** The sky as old glass shows it: bent and mottled, never flat. */
fn behindGlass(d: vec3f, p: vec3f) -> vec3f {
  let wave = vec3f(noise(p * 9.0 + 80.0), noise(p * 9.0), noise(p * 9.0 + 40.0)) - 0.5;
  return outside(normalize(d + wave * 0.25)) * (0.62 + 0.3 * noise(p * 30.0)) * 0.75;
}
@fragment fn fsGlass(in: Out) -> @location(0) vec4f {
  let foot = fwidth(in.uv) * vec2f(textureDimensions(glass)) * F.mirror.y; let n = normalize(in.n);
  var c = textureSampleLevel(glass, filtered, in.uv, in.layer, log2(max(0.8 * sqrt(foot.x * foot.y), 1.0))).rgb;
  let near = (in.uv - F.lens.xy) / F.lens.zw;
  if (f32(in.layer) == F.lensOf.x && all(near > vec2f(0.001)) && all(near < vec2f(0.999))) { let f = foot / F.lens.zw; c = textureSampleLevel(glass, filtered, near, i32(F.lensOf.y), clamp(log2(max(0.8 * sqrt(f.x * f.y), 1.0)), 0.0, 2.0)).rgb; }
  // The eye is used to the dark of the room, so plain sky would dazzle it and bleach every colour. Old glass is seen best by those who shade their eyes, as is done here: darker, and deeper in colour.
  let l = pow(c, vec3f(1.18)) * behindGlass(normalize(in.p - F.eye), in.p) * 0.4;
  return hold(l + vec3f(0.012) * along(bounceAt(in.p + n * 0.4), n, 0.6667) * 3.0);
}

struct Shade { @builtin(position) clip: vec4f }
/** Looking along the sun, squashed so that one bay fills the width of the map and wraps. */
@vertex fn vsShadow(v: In) -> Shade {
  let q = onShadow(v.p + vec3f(0.0, (f32(v.i) - 6.0) * F.bay, 0.0));
  return Shade(vec4f(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, q.z, 1.0));
}
/** The same for the crossing, where nothing repeats. */
@vertex fn vsWide(v: In) -> Shade { let q = onWide(put(v.p, v.i)); return Shade(vec4f(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, q.z, 1.0)); }
