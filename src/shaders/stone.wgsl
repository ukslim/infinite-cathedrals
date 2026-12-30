// Noise, and the look of plain stone. Positions are in metres; `px` is the size of a pixel on the surface.
const PI = 3.14159265;
fn hash3(c: vec3i) -> f32 {
  var h = (bitcast<u32>(c.x) * 0x8da6b343u) ^ (bitcast<u32>(c.y) * 0xd8163841u) ^ (bitcast<u32>(c.z) * 0xcb1ab31fu);
  h = (h ^ (h >> 15u)) * 0x2c1b3c6du; h = (h ^ (h >> 12u)) * 0x297a2d39u;
  return f32(h ^ (h >> 15u)) / 4294967295.0;
}
fn noise(p: vec3f) -> f32 {
  let i = vec3i(floor(p)); let f = fract(p); let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  let a = mix(mix(hash3(i), hash3(i + vec3i(1, 0, 0)), u.x), mix(hash3(i + vec3i(0, 1, 0)), hash3(i + vec3i(1, 1, 0)), u.x), u.y);
  let b = mix(mix(hash3(i + vec3i(0, 0, 1)), hash3(i + vec3i(1, 0, 1)), u.x), mix(hash3(i + vec3i(0, 1, 1)), hash3(i + vec3i(1, 1, 1)), u.x), u.y);
  return mix(a, b, u.z);
}
/** Detail of a given size, gone before it is smaller than two pixels. */
fn seen(size: f32, px: f32) -> f32 { return smoothstep(1.2, 3.5, size / px); }

struct Stone { colour: vec3f, rough: f32 }
/** A few small holes, turned about so that the noise does not show its grid. */
fn pits(q: vec3f) -> f32 {
  let r = vec3f(0.36 * q.x + 0.48 * q.y - 0.8 * q.z, -0.8 * q.x + 0.6 * q.y, 0.48 * q.x + 0.64 * q.y + 0.6 * q.z);
  return smoothstep(0.74, 0.92, noise(r * 260.0 + 31.0)) * smoothstep(0.45, 0.7, noise(r * 60.0));
}
/** Height of the grain and pits of limestone, in metres. */
fn relief(q: vec3f, px: f32, tooled: f32) -> f32 {
  var grain = 0.0;
  if (px < 0.0009) { grain = (noise(q * 900.0) - 0.5) * seen(0.0011, px) * 0.00016; }
  if (px < 0.0025) { grain += (noise(q * 330.0) - 0.5) * seen(0.003, px) * 0.0005; }
  // The chisel leaves shallow facets a few millimetres across.
  let facet = (noise(q * vec3f(95.0, 95.0, 60.0)) - 0.5) * seen(0.01, px) * 0.0012 * tooled;
  if (px > 0.0033) { return grain + facet; }
  return grain + facet - pits(q) * seen(0.004, px) * 0.0004;
}
fn limestone(q: vec3f, px: f32, warmth: f32) -> Stone {
  let cloud = noise(q * 9.0) * 0.6 + noise(q * 23.0 + 7.0) * 0.4;
  let bed = noise(vec3f(q.xy * 6.0, q.z * 60.0 + noise(q * 14.0) * 3.0));
  // Everything finer than this is skipped once it is too small to see: noise is the dearest part of a pixel.
  var grain = 0.0; var pit = 0.0; var shell = 0.0;
  if (px < 0.0009) { grain = (noise(q * 900.0) - 0.5) * seen(0.0011, px); }
  if (px < 0.005) {
    grain += (noise(q * 330.0) - 0.5) * seen(0.003, px);
    pit = pits(q) * seen(0.004, px);
    shell = smoothstep(0.03, 0.0, abs(noise(q * 120.0) - 0.5)) * smoothstep(0.62, 0.75, noise(q * 38.0 + 9.0)) * seen(0.006, px);
  }
  var c = mix(vec3f(0.56, 0.465, 0.335), vec3f(0.67, 0.595, 0.465), cloud);
  c = mix(c, c * vec3f(0.98, 0.93, 0.87), warmth) * (0.93 + 0.12 * bed);
  c *= 1.0 + grain * 0.2 - pit * 0.2;
  return Stone(mix(c, vec3f(0.74, 0.68, 0.57), shell * 0.4), 0.85);
}
/** Purbeck: a dark limestone, packed with freshwater snails, that takes a polish. */
fn marble(q: vec3f, px: f32) -> Stone {
  var c = mix(vec3f(0.036, 0.038, 0.036), vec3f(0.085, 0.078, 0.064), noise(q * 13.0) * 0.6 + noise(q * 45.0) * 0.4);
  if (px > 0.005) { return Stone(c * 1.08, 0.32); }
  let s = q * 105.0;
  let i = vec3i(floor(s));
  var near = 9.0; var id = 0.0;
  for (var k = 0; k < 27; k++) {
    let o = i + vec3i(k % 3, (k / 3) % 3, k / 9) - 1;
    let d = length(s - vec3f(o) - vec3f(hash3(o), hash3(o + 57), hash3(o + 113)));
    if (d < near) { near = d; id = hash3(o + 211); }
  }
  let shell = smoothstep(0.52, 0.42, near) * (0.55 + 0.45 * cos(near * 26.0)) * step(0.35, id) * seen(0.006, px);
  c = mix(c, vec3f(0.24, 0.225, 0.19), shell * 0.5);
  return Stone(c, 0.32);
}

/** Old oak: nearly black in the pores, brown where hands have kept it clean. `along` is the way of the grain, and `end` how nearly the surface cuts across it. */
fn oak(p: vec3f, along: vec3f, px: f32, end: f32) -> Stone {
  let a = dot(p, along); let q = p - along * a; let bend = 0.02 * (noise(q * 2.6 + along * a * 0.8) - 0.5);
  // Yearly rings, cut nearly square, show as fine lines that wander together; each board has a colour of its own.
  let ring = noise((q + bend) * 62.0 + along * a * 0.5); let broad = noise((q + bend) * 11.0 + along * a * 0.35 + 40.0); let tone = hash3(vec3i(floor(q / 0.19 + 100.3)));
  var c = mix(vec3f(0.05, 0.025, 0.012), vec3f(0.2, 0.108, 0.052), clamp((ring - 0.5) * 0.9 * seen(0.02, px) + (broad - 0.5) * 1.1 + 0.5, 0.0, 1.0)) * (0.8 + 0.4 * tone); var r = 0.42 + 0.14 * broad;
  if (px < 0.005) {
    let pore = smoothstep(0.52, 0.85, noise(q * 380.0 + along * a * 5.0)) * seen(0.005, px); let fleck = smoothstep(0.7, 0.88, noise(q * 120.0 + along * a * 17.0 + 9.0)) * smoothstep(0.45, 0.7, noise(q * 5.0 + 3.0)) * seen(0.01, px);
    let side = 1.0 - smoothstep(0.15, 0.6, end); c *= 1.0 - (0.12 + 0.36 * side) * pore; c = mix(c, vec3f(0.27, 0.165, 0.085), fleck * 0.4 * side); r += 0.14 * pore;
  }
  return Stone(c, r);
}
/** In a building where light bounces from stone to stone, a slight tint is multiplied each time. Start paler. */
fn calm(c: vec3f) -> vec3f { return mix(vec3f(dot(c, vec3f(0.3, 0.59, 0.11))) * vec3f(1.035, 1.0, 0.93), c, 0.42); }
