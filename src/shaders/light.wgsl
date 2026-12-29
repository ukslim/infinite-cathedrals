// Everything that reaches a point in the nave: sun through the glass, its shadows, and light that has bounced.
// The nave repeats every bay, so all of this is stored for one bay and wraps along y.
/** What one bay holds that others do not. */
struct Things {
  lo0: vec4f, hi0: vec4f, lo1: vec4f, hi1: vec4f, // two solid boxes, in world space, for shade; far below the floor if there are none
  ledger: vec4f,                   // centre x, y, half its width (it is twice as long), and the picture of its lettering or -1
  candles: vec4f,                  // where the flames are, and how strong
  windows: vec4f,                  // pictures in the aisle windows, south and north
}
struct Frame {
  view: mat4x4f,
  eye: vec3f, pixel: f32,          // pixel: size of a pixel at one metre
  right: vec3f, tanX: f32, up: vec3f, tanY: f32, back: vec3f, count: f32,
  sun: vec3f, bay: f32,            // towards the sun; its x is always positive
  sunColour: vec3f, wander: f32,   // wander: changes every frame, for noise
  shear: vec4f,                    // y and z per x along the sun, and the range of z covered by the shadow map
  planes: vec4f,                   // x of the aisle glass and of the clerestory glass, height that divides them, warmth of the stone
  aisle: vec4f, clere: vec4f,      // half-width, bottom, top; for aisle also the limewash, for clerestory the first bay drawn
  lo: vec4f, size: vec4f,          // box of the volumes; lo.w: height of the warm lamps, size.w: their strength
  ends: array<vec4f, 3>,           // lights in the end walls: middle, half-width, bottom, top
  endAt: vec4f,                    // y of the end wall ahead and behind; depth of the glass in them; strength of the painting on the vault
  endGlass: vec4f,                 // half-width, bottom and top of the picture that fills them; height of the plane being mirrored
  stone: vec4f,                    // tint of the walls; pattern of the floor: 0 flags with some dark, 1 flags, 2 cornerwise squares, 3 squares with small black ones
  extra: vec4f,                    // 1 when drawing a reflection; day (0..1); width and height of the picture
  bays: array<Things, 11>,
}
@group(0) @binding(0) var<uniform> F: Frame;
@group(0) @binding(1) var volume: texture_3d<f32>;      // colour of the nearest surface, and distance to it (negative inside stone)
@group(0) @binding(2) var bounceR: texture_3d<f32>;     // light arriving: mean, then its lean along x, y, z
@group(0) @binding(3) var bounceG: texture_3d<f32>;
@group(0) @binding(4) var bounceB: texture_3d<f32>;
@group(0) @binding(5) var wrapY: sampler;
@group(0) @binding(6) var shadowMap: texture_depth_2d;
@group(0) @binding(7) var compare: sampler_comparison;
@group(0) @binding(8) var glass: texture_2d_array<f32>; // aisle south, aisle north, clerestory south, clerestory north
@group(0) @binding(9) var filtered: sampler;

fn bayOf(y: f32) -> i32 { return clamp(i32(floor(y / F.bay + 0.5) - F.clere.w), 0, 10); }
fn inVolume(p: vec3f) -> vec3f { return (p - F.lo.xyz) / F.size.xyz; }
fn stoneNear(p: vec3f) -> vec4f { return textureSampleLevel(volume, wrapY, inVolume(p), 0.0); }

struct Bounce { r: vec4f, g: vec4f, b: vec4f }
fn bounceAt(p: vec3f) -> Bounce {
  let q = inVolume(p);
  return Bounce(textureSampleLevel(bounceR, wrapY, q, 0.0), textureSampleLevel(bounceG, wrapY, q, 0.0), textureSampleLevel(bounceB, wrapY, q, 0.0));
}
fn along(b: Bounce, d: vec3f, k: f32) -> vec3f { let v = vec4f(1.0, d * k); return max(vec3f(dot(b.r, v), dot(b.g, v), dot(b.b, v)), vec3f(0.0)); }

/** Colour of the glass at a height and distance along a wall. `blur` is the width to average over, in metres. */
fn glassAt(y: f32, z: f32, upper: bool, north: bool, blur: f32) -> vec3f {
  let r = select(F.aisle, F.clere, upper);
  let w = y - F.bay * floor(y / F.bay + 0.5);
  let uv = vec2f(w / (2.0 * r.x) + 0.5, (r.z - z) / (r.z - r.y));
  if (any(uv <= vec2f(0.0)) || any(uv >= vec2f(1.0))) { return vec3f(0.0); }
  let lod = log2(max(blur * f32(textureDimensions(glass).y) / (r.z - r.y), 1.0));
  let held = F.bays[bayOf(y)].windows; // each aisle window has its own picture
  let layer = select(i32(select(held.x, held.y, north)), select(2, 3, north), upper);
  return textureSampleLevel(glass, filtered, uv, layer, lod).rgb;
}
/** What the sun shines through on its way to p. The sun is a disc, so the picture blurs by 1/107 of the distance. */
fn sunThrough(p: vec3f) -> vec3f {
  let c = (F.planes.y - p.x) / F.sun.x;
  let a = (F.planes.x - p.x) / F.sun.x;
  // The end walls are not in the shadow map, which holds one bay, so what they block is worked out here.
  let last = p.y + F.sun.y * select(a, c, p.z + F.sun.z * c > F.planes.z);
  if (last < F.endAt.x || last > F.endAt.y) { return vec3f(0.0); }
  if (c > 0.0 && p.z + F.sun.z * c > F.planes.z) { return glassAt(p.y + F.sun.y * c, p.z + F.sun.z * c, true, false, c / 107.0); }
  return glassAt(p.y + F.sun.y * a, p.z + F.sun.z * a, false, false, max(a, 0.0) / 107.0);
}
fn onShadow(p: vec3f) -> vec3f { return vec3f((p.y - p.x * F.shear.x) / F.bay, (p.z - p.x * F.shear.y - F.shear.z) / (F.shear.w - F.shear.z), (p.x + 13.0) / 26.0); }
fn unshadowed(p: vec3f) -> f32 { let q = onShadow(p); return textureSampleCompareLevel(shadowMap, compare, q.xy, q.z + 0.0008); }
/** Shadow whose edge widens with the distance to whatever casts it. */
fn sunShadow(p: vec3f, jitter: f32) -> f32 {
  let q = onShadow(p);
  let size = vec2i(textureDimensions(shadowMap));
  let metre = vec2f(1.0 / F.bay, 1.0 / (F.shear.w - F.shear.z)) / max(F.sun.x, 0.3);
  var sum = 0.0; var n = 0.0;
  for (var i = 0; i < 9; i++) {
    let a = 2.4 * f32(i) + jitter * 6.283; let r = sqrt((f32(i) + 0.5) / 9.0) * 0.06;
    let uv = q.xy + vec2f(cos(a), sin(a)) * r * metre;
    let d = textureLoad(shadowMap, vec2i(i32(floor(fract(uv.x) * f32(size.x))), clamp(i32(uv.y * f32(size.y)), 0, size.y - 1)), 0);
    if (d > q.z + 0.0012) { sum += d; n += 1.0; }
  }
  if (n < 0.5) { return unshadowed(p); }
  let far = (sum / n - q.z) * 26.0 / F.sun.x;
  let wide = clamp(far * 0.0047, 0.0025, 0.12);
  var lit = 0.0;
  for (var i = 0; i < 14; i++) {
    let a = 2.4 * f32(i) + jitter * 6.283; let r = sqrt((f32(i) + 0.5) / 14.0) * wide;
    lit += textureSampleCompareLevel(shadowMap, compare, q.xy + vec2f(cos(a), sin(a)) * r * metre, q.z + 0.0008 + r * 0.02);
  }
  return lit / 14.0;
}

/** Tombs and the like stand in one bay only, so they are not in the repeating volumes. These give their shadows. */
fn boxSun(p: vec3f, lo: vec3f, hi: vec3f) -> f32 {
  let a = (lo - p) / F.sun; let b = (hi - p) / F.sun;
  let near = max(max(min(a.x, b.x), min(a.y, b.y)), min(a.z, b.z)); let far = min(min(max(a.x, b.x), max(a.y, b.y)), max(a.z, b.z));
  return 1.0 - smoothstep(-0.02, 0.02, far - max(near, 0.002)) * step(0.002, far);
}
fn tombSun(p: vec3f) -> f32 {
  if (p.z > 1.3) { return 1.0; }
  let k = bayOf(p.y); let t = F.bays[k];
  return boxSun(p, t.lo0.xyz, t.hi0.xyz) * boxSun(p, t.lo1.xyz, t.hi1.xyz);
}
fn boxGap(p: vec3f, lo: vec3f, hi: vec3f) -> f32 { let q = max(lo - p, p - hi); return length(max(q, vec3f(0.0))) + min(max(q.x, max(q.y, q.z)), 0.0); }
fn tombGap(p: vec3f, k: i32) -> f32 { return min(boxGap(p, F.bays[k].lo0.xyz, F.bays[k].hi0.xyz), boxGap(p, F.bays[k].lo1.xyz, F.bays[k].hi1.xyz)); }

/** Light of the candle stands, which reaches a few metres. */
fn candleLight(p: vec3f, n: vec3f) -> vec3f {
  var e = 0.0; let k = bayOf(p.y);
  for (var i = max(k - 1, 0); i <= min(k + 1, 10); i++) {
    let c = F.bays[i].candles;
    if (c.w <= 0.0) { continue; }
    let v = c.xyz - p; let d2 = dot(v, v);
    if (d2 > 30.0) { continue; }
    e += c.w * (0.15 + 0.85 * max(dot(n, v) / sqrt(d2 + 0.0001), 0.0)) / (d2 + 0.05) * smoothstep(30.0, 6.0, d2);
  }
  return vec3f(1.0, 0.56, 0.22) * e * 0.022;
}

/** Two small lamps hidden on the ledge below the clerestory, aimed at the vault. */
fn lamps(p: vec3f, n: vec3f) -> vec3f {
  var e = 0.0;
  let y = p.y - F.bay * floor(p.y / F.bay + 0.5);
  for (var s = -1.0; s < 2.0; s += 2.0) {
    let v = vec3f(s * (F.planes.y - 1.05), 0.0, F.lo.w) - vec3f(p.x, y, p.z);
    let d2 = dot(v, v) + 0.4;
    e += max(dot(n, v) / sqrt(d2), 0.0) * smoothstep(0.0, 1.5, -v.z) / d2;
  }
  return vec3f(1.0, 0.74, 0.48) * e * F.size.w;
}

fn outside(d: vec3f) -> vec3f { // sky, brighter towards the sun
  let g = max(dot(d, F.sun), 0.0);
  return (mix(vec3f(0.75, 0.83, 0.95), vec3f(0.42, 0.6, 0.95), clamp(d.z * 1.3, 0.0, 1.0)) * 0.9 + F.sunColour * (0.035 * pow(g, 6.0) + 0.5 * pow(g, 220.0))) * (0.25 + 0.75 * F.extra.y);
}

/** Light from all round, less what nearby stone blocks. `open` is how much a groove lets in. */
fn ambient(p: vec3f, n: vec3f, albedo: vec3f, shut_in: f32, jitter: f32) -> vec3f {
  let open = clamp(shut_in, 0.0, 1.0);
  let b = bounceAt(p + n * 0.22);
  let t = normalize(select(cross(n, vec3f(0.0, 0.0, 1.0)), vec3f(1.0, 0.0, 0.0), abs(n.z) > 0.99));
  let s = cross(n, t);
  var sum = vec3f(0.0); var total = 0.0;
  let start = p + n * 0.07; let k_ = bayOf(p.y);
  for (var i = 0; i < 5; i++) {
    let a = f32(i) * 0.5 * PI + jitter * 1.5708;
    let d = select(normalize(n * 0.6 + (t * cos(a) + s * sin(a)) * 0.8), n, i == 4);
    let w = select(0.18, 0.28, i == 4);
    var clear = 1.0;
    var r = 0.09;
    for (var k = 0; k < 4; k++) { clear = min(clear, (stoneNear(start + d * r).a + 0.03) / (r * 0.62)); r *= 1.9; }
    clear = clamp(clear, 0.0, 1.0);
    if (p.z < 1.7) { clear *= clamp((tombGap(p + d * 0.35, k_) + 0.05) / 0.25, 0.25, 1.0); }
    sum += w * along(b, d, 1.0) * clear; total += w * clear;
  }
  // Light also bounces about inside grooves and corners, so they are not as dark as they are shut in.
  let shut = open * mix(1.0, 1.0 / max(1.0 - 0.4 * (1.0 - total), 0.5), 0.6);
  return sum * shut / (1.0 - albedo * (1.0 - open) * 0.8);
}
