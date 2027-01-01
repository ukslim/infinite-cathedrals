// The capital as a distance field. Shared by every pass that cuts or measures it.
struct Blade { o: vec4f, t: vec4f, n: vec4f, b: vec4f, w: vec4f, h: vec4f, c: vec4f }
struct Params {
  dims: vec3u, voxel: f32,          // points of the grid, a multiple of 8 each way
  lo: vec3f, blades: u32,
  bell: vec4f,                      // radius, flare, height, power
  slab: vec4f,                      // underside, radius, height, sides
  whole: u32, maxVerts: u32, maxIndex: u32, kind: u32, // whole: with shaft and slab, and true distances far from the stone; kind: 0 capital, 1 boss
  core: vec4f,                      // of the pier behind: centre, and radius or 0
}
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> blades: array<Blade>;

const PI = 3.14159265;
/** Per brick: count, far distance, then blade numbers. A coarse grid has few bricks, and a large share of the blades in each. `strideOf` in `bake.ts` must agree. */
fn strideOf() -> u32 { return select(96u, 258u, P.dims.x <= 128u); }
fn smin(a: f32, b: f32, k: f32) -> f32 { let h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }

/** What a carver does to a hide, from 0 in the cuts to 1 on the ridges. `u` runs along it, `v` across; both count scales, locks or rings. */
fn pelt(kind: f32, u: f32, v: f32) -> f32 {
  if (kind < 1.5) { // scales or feathers: each row lies over the one behind it, and stands up at its free edge
    for (var i = 1; i >= -1; i--) {
      let row = floor(u * 2.0) + f32(i); let x = fract(v + 0.5 * (row - 2.0 * floor(row * 0.5))) - 0.5; let y = u - row * 0.5; let d = length(vec2f(x * 1.02, y - 0.02));
      if (y > -0.03 && d < 0.56) { return smoothstep(0.56, 0.47, d) * (0.45 + 0.55 * d / 0.5) * (1.0 - 0.35 * smoothstep(0.1, 0.0, abs(x)) * smoothstep(0.5, 0.2, y)); }
    }
    return 0.0;
  }
  if (kind < 2.5) { // fur: locks that overlap, each ending in a point
    let w = v + 0.28 * sin(u * 1.35 + 1.7 * sin(v * 0.9)); let lane = floor(w); let x = abs(fract(w) - 0.5) * 2.0; let t = fract(u * 0.3 + 0.382 * lane);
    return sqrt(max(1.0 - x * x, 0.0)) * (0.5 + 0.5 * smoothstep(0.0, 0.25, t) * (1.0 - 0.45 * t));
  }
  return sqrt(abs(sin(PI * u))); // rings
}
/** Distance to a rounded lump between two points, which may be flattened one way, with a hide cut into it. */
fn lump(p: vec3f, i: u32) -> f32 {
  let B = blades[i]; let flat = B.n.w;
  var q = p - B.o.xyz; var ba = B.t.xyz - B.o.xyz;
  if (flat < 0.999) { let k = 1.0 / flat - 1.0; q += B.n.xyz * dot(q, B.n.xyz) * k; ba += B.n.xyz * dot(ba, B.n.xyz) * k; }
  let long = max(length(ba), 1e-5); let axis = ba / long; let y = dot(q, axis); let x = length(q - axis * y);
  let r0 = B.o.w; let r1 = B.t.w; let b = clamp((r0 - r1) / long, -0.999, 0.999); let a = sqrt(1.0 - b * b); let k = a * y - b * x;
  var d: f32;
  if (k < 0.0) { d = length(vec2f(x, y)) - r0; } else if (k > a * long) { d = length(vec2f(x, y - long)) - r1; } else { d = a * x + b * y - r0; }
  if (B.h.x > 0.5 && abs(d) < 0.02) {
    let fine = clamp(1.7 - 3.2 * P.voxel / B.h.y, 0.0, 1.0);
    if (fine > 0.0) { let s = cross(axis, B.n.xyz); let v = atan2(dot(q, s), dot(q, cross(s, axis))) / (2.0 * PI) * B.w.y; d += B.h.z * fine * (1.0 - pelt(B.h.x, (B.w.x + clamp(y, -r0, long + r1)) / B.h.y, v)); }
  }
  return d * min(flat, 1.0);
}

/** Distance to a ribbon that rolls up along a spiral. */
fn blade(p: vec3f, i: u32) -> f32 {
  let B = blades[i];
  if (B.w.w > 1.5) { return lump(p, i); }
  let q = p - B.o.xyz;
  let v = vec2f(dot(q, B.t.xyz), B.o.w - dot(q, B.n.xyz)); // in the plane of the roll, from its centre
  let turn = B.n.w;
  var a = atan2(v.x, v.y);
  if (a < -(PI - 0.5 * turn)) { a += 2.0 * PI; }
  let u = clamp(a / turn, 0.0, 1.0);
  let r = mix(B.o.w, B.t.w, u);
  let dir = vec2f(sin(u * turn), cos(u * turn));
  let e = v - r * dir;
  let height = dot(e, dir);         // positive on the outside of the roll
  let past = dot(e, vec2f(dir.y, -dir.x));
  let s = u * turn * 0.5 * (B.o.w + r);
  let x = dot(q, B.b.xyz) - B.b.w * s * s;

  let stalk = B.w.w > 0.5;
  var w: f32;
  if (stalk) { w = mix(B.w.x, B.w.y, smoothstep(0.0, 1.0, u)); }
  else if (u < B.w.z) { w = mix(B.w.x, B.w.y, smoothstep(0.0, B.w.z, u)); }
  else { let k = (u - B.w.z) / (1.0 - B.w.z); w = B.w.y * sqrt(max(1.0 - k * k, 0.0)); }
  let xi = clamp(x / max(w, 1e-4), -1.0, 1.0);
  let thick = mix(B.h.x, B.h.y, u);
  // Hollows meet in sharp ridges, as a gouge leaves them.
  let wave = sin(PI * (xi * B.h.z * 0.5 + B.c.x));
  let cut = thick * B.h.w * 1.3 * (sqrt(wave * wave + 0.035) - 0.187) * smoothstep(0.0, 0.004, w); // ridges a little worn
  let rise = height - B.c.y * w * (1.0 - xi * xi);
  let outer = select(cut, cut * 0.35, stalk);
  let inner = select(0.0, cut, stalk);
  let half = thick - select(inner, outer, rise > 0.0);
  let R = 0.0026;
  let m = vec2f(abs(x) - w, abs(rise) - half) + R;
  var d = min(max(m.x, m.y), 0.0) + length(max(m, vec2f(0.0))) - R;
  if (abs(past) > 1e-5) { d = length(vec2f(max(d, 0.0), past)); }
  if (B.c.w > 0.0) {
    let tip = v - B.t.w * vec2f(sin(turn), cos(turn));
    d = smin(d, length(vec3f(tip, x)) - B.c.w, 0.003);
  }
  return d * 0.9;
}

fn bell(p: vec3f) -> f32 {
  if (P.kind == 1u) { // a boss: the block under the leaves is a low dome
    let r = vec3f(P.bell.x, P.bell.y, P.bell.z);
    return (length(p / r) - 1.0) * min(min(r.x, r.y), r.z);
  }
  let z = clamp(p.z / P.bell.z, 0.0, 1.0);
  let r = P.bell.x + P.bell.y * pow(z, P.bell.w);
  let slope = P.bell.y * P.bell.w * pow(max(z, 1e-3), P.bell.w - 1.0) / P.bell.z;
  return max((length(p.xy) - r) / sqrt(1.0 + slope * slope), max(-0.012 - p.z, p.z - P.bell.z - 0.012));
}

/** Distance from the axis, measured so that a regular polygon has a constant value along its sides. */
fn sided(p: vec2f, sides: f32) -> f32 {
  if (sides < 3.0) { return length(p); }
  let s = 2.0 * PI / sides;
  let a = atan2(p.y, p.x);
  return length(p) * cos(a - s * floor(a / s + 0.5));
}
/** Shaft, ring and slab, roughly: for shade only. Their surfaces are turned meshes. */
fn turned(p: vec3f) -> f32 {
  if (P.kind == 1u) { return p.z + 0.03; }
  let r = length(p.xy);
  var d = max(r - 0.09, p.z);
  d = min(d, length(vec2f(r - 0.1, p.z + 0.008)) - 0.0135);
  let z = p.z - P.slab.x;
  let R = sided(p.xy - P.core.xy, P.slab.w);
  if (P.core.z > 0.0) { d = min(d, length(p.xy - P.core.xy) - P.core.z); }
  let big = P.slab.z * 0.24;
  d = min(d, max(R - (P.slab.y - 0.055), abs(z - 0.03) - 0.03));
  d = min(d, length(max(vec2f(R - (P.slab.y - big), abs(z - (P.slab.z - big)) - 0.001), vec2f(0.0))) - big);
  return d;
}
