struct View {
  world: mat4x4f,
  eye: vec3f, pixel: f32,           // pixel: size of a pixel at one metre
  lo: vec3f, offset: f32,           // box of the shade volume; offset: which part of the quarry this block came from
  size: vec3f, tint: f32,
  sun: vec3f, clay: f32,
  slab: vec4f,                      // underside, radius, height, sides
}
@group(0) @binding(0) var<uniform> V: View;
@group(0) @binding(1) var volume: texture_3d<f32>;
@group(0) @binding(2) var smooth3: sampler;

struct Out { @builtin(position) clip: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) @interpolate(flat) material: u32 }
@vertex fn vs(@location(0) p: vec3f, @location(1) packed: u32) -> Out {
  let o = vec2f(f32(packed & 32767u), f32((packed >> 15u) & 32767u)) / 32767.0 * 2.0 - 1.0;
  var n = vec3f(o, 1.0 - abs(o.x) - abs(o.y));
  if (n.z < 0.0) { n = vec3f((1.0 - abs(n.yx)) * select(vec2f(-1.0), vec2f(1.0), n.xy >= vec2f(0.0)), n.z); }
  return Out(V.world * vec4f(p, 1.0), p, normalize(n), packed >> 30u);
}

fn distanceAt(p: vec3f) -> f32 {
  let q = (p - V.lo) / V.size;
  let c = clamp(q, vec3f(0.004), vec3f(0.996));
  return textureSampleLevel(volume, smooth3, c, 0.0).x + length((q - c) * V.size);
}
fn inside(p: vec3f) -> bool { let q = (p - V.lo) / V.size; return all(q > vec3f(0.0)) && all(q < vec3f(1.0)); }

/** Sun through a window: the edge of a shadow widens with distance. */
fn sunlight(p: vec3f, n: vec3f, jitter: f32) -> f32 {
  let voxel = V.size.x / f32(textureDimensions(volume).x);
  let start = p + n * voxel * 0.9;
  var t = voxel * (0.4 + 0.6 * jitter);
  var lit = 1.0;
  for (var i = 0; i < 48; i++) {
    let q = start + V.sun * t;
    if (!inside(q)) { break; }
    let d = distanceAt(q);
    lit = min(lit, 0.5 + 0.5 * d / (0.0016 + 0.02 * t));
    if (lit <= 0.0) { return 0.0; }
    t += clamp(d * 0.8, voxel * 0.35, 0.05);
  }
  return smoothstep(0.0, 1.0, lit);
}

/** Light arriving from a direction inside the building: cool windows on the sunny side, warm stone elsewhere, floor lit from above. */
fn surroundings(d: vec3f) -> vec3f {
  let window = pow(max(dot(d, normalize(vec3f(V.sun.xy, 0.25))), 0.0), 3.0);
  let far = pow(max(dot(d, normalize(vec3f(-V.sun.y, V.sun.x, 0.1))), 0.0), 4.0);
  var c = vec3f(0.115, 0.105, 0.095);
  c += window * vec3f(0.62, 0.72, 0.88) * 0.95 + far * vec3f(0.5, 0.6, 0.78) * 0.3;
  c += max(-d.z, 0.0) * vec3f(0.36, 0.29, 0.21) * 0.8;
  return c;
}
fn ambient(p: vec3f, n: vec3f, albedo: vec3f, spin: f32) -> vec3f {
  let t = normalize(select(cross(n, vec3f(0.0, 0.0, 1.0)), vec3f(1.0, 0.0, 0.0), abs(n.z) > 0.99));
  let b = cross(n, t);
  var sum = vec3f(0.0);
  for (var i = 0; i < 6; i++) {
    let a = f32(i) * 2.0 * PI / 5.0 + spin;
    let d = select(normalize(n * 0.55 + (t * cos(a) + b * sin(a)) * 0.835), n, i == 5);
    let w = select(0.15, 0.25, i == 5);
    var open = 1.0;
    var r = 0.004;
    for (var k = 0; k < 7; k++) {
      open = min(open, distanceAt(p + n * 0.0025 + d * r) / (r * 0.55));
      r *= 1.75;
    }
    open = clamp(open, 0.0, 1.0);
    // What is blocked still sends back a little of the light that falls on it.
    sum += w * (surroundings(d) * open + albedo * vec3f(0.115, 0.1, 0.085) * (1.0 - open) * 0.75);
  }
  return sum;
}

fn tone(c: vec3f) -> vec3f {
  let x = c * 0.92;
  let y = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
  return pow(clamp(y, vec3f(0.0), vec3f(1.0)), vec3f(1.0 / 2.2));
}

@fragment fn fs(in: Out) -> @location(0) vec4f {
  let away = V.eye - in.p;
  let px = V.pixel * length(away);
  let v = normalize(away);
  var stone = limestone(in.p + V.offset, px, V.tint);
  if (in.material == 1u) { stone = marble(in.p + V.offset, px); }
  if (V.clay > 0.5) { stone = Stone(vec3f(0.42), 0.9); }
  var n = normalize(in.n);
  let geometric = n;
  if (in.material != 1u && V.clay < 0.5) {
    let q = in.p + V.offset;
    let e = max(0.0002, px * 0.7);
    let tooled = select(0.25, 1.0, in.material == 0u);
    let h = relief(q, px, tooled);
    let g = vec3f(relief(q + vec3f(e, 0.0, 0.0), px, tooled), relief(q + vec3f(0.0, e, 0.0), px, tooled), relief(q + vec3f(0.0, 0.0, e), px, tooled)) - h;
    n = normalize(n - (g - n * dot(g, n)) / e);
  }

  let j = hash3(vec3i(vec2i(in.clip.xy), 0));
  // Dust settles where it is sheltered and fingers do not reach; edges stay pale.
  let sheltered = clamp(1.0 - distanceAt(in.p + geometric * 0.012) / 0.012, 0.0, 1.0);
  let worn = clamp(distanceAt(in.p - geometric * 0.006) / -0.006, 0.0, 1.0);
  var albedo = stone.colour;
  if (V.clay < 0.5 && in.material != 1u) {
    albedo *= mix(vec3f(1.0), vec3f(0.66, 0.60, 0.53), sheltered * 0.75);
    albedo = mix(albedo * 1.12, albedo, smoothstep(0.2, 0.9, worn));
  }
  let sun = vec3f(1.0, 0.86, 0.66) * 1.55;
  let nl = max(dot(n, V.sun), 0.0) * smoothstep(-0.05, 0.12, dot(geometric, V.sun));
  var lit = 0.0;
  if (nl > 0.0) { lit = sunlight(in.p, geometric, j); }
  let around = ambient(in.p, n, albedo, j * 1.2566);
  var c = albedo * (sun * nl * lit + around * PI * 0.34);
  // Gloss
  let h = normalize(v + V.sun);
  let a = stone.rough * stone.rough;
  let nh = max(dot(n, h), 0.0);
  let k = nh * nh * (a * a - 1.0) + 1.0;
  let f0 = 0.04 + 0.96 * pow(1.0 - max(dot(h, v), 0.0), 5.0);
  c += sun * nl * lit * f0 * a * a / (PI * k * k) * 0.25;
  if (in.material == 1u) {
    let r = reflect(-v, n);
    let f = 0.04 + 0.96 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
    c += surroundings(r) * f * 1.2 * clamp(distanceAt(in.p + r * 0.05) / 0.03, 0.0, 1.0);
  }
  return vec4f(tone(c), 1.0);
}

// Behind: a dim aisle, out of focus.
struct Sky { @builtin(position) clip: vec4f, @location(0) q: vec2f }
@vertex fn vsBack(@builtin(vertex_index) i: u32) -> Sky {
  let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0;
  return Sky(vec4f(q, 1.0, 1.0), q);
}
@fragment fn fsBack(in: Sky) -> @location(0) vec4f {
  let g = mix(vec3f(0.05, 0.045, 0.04), vec3f(0.018, 0.018, 0.021), smoothstep(-0.2, 1.3, length(in.q * vec2f(0.8, 1.0) - vec2f(0.35, 0.1))));
  let j = (hash3(vec3i(vec2i(in.clip.xy), 3)) - 0.5) / 255.0;
  return vec4f(tone(g) + j, 1.0);
}
