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
const STRIDE = 96u;                 // per brick: count, far distance, then blade numbers
const ROOM = 94u;
fn smin(a: f32, b: f32, k: f32) -> f32 { let h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }

/** Distance to a ribbon that rolls up along a spiral. */
fn blade(p: vec3f, i: u32) -> f32 {
  let B = blades[i];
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
    let r = vec3f(P.bell.x, P.bell.x, P.bell.z);
    return (length(p / r) - 1.0) * min(r.x, r.z);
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
