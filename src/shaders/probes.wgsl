// Gathers light at a grid of points: rays go out through the distance volume until they meet stone or glass. What they bring back
// includes the light gathered last time, so every pass adds another bounce.
struct Job { dims: vec3u, phase: u32, blend: f32, share: u32, spin: vec2f }
@group(1) @binding(0) var<uniform> J: Job;
@group(1) @binding(1) var outR: texture_storage_3d<rgba16float, write>;
@group(1) @binding(2) var outG: texture_storage_3d<rgba16float, write>;
@group(1) @binding(3) var outB: texture_storage_3d<rgba16float, write>;

fn incoming(start: vec3f, d: vec3f) -> vec3f {
  var t = 0.0;
  for (var i = 0; i < 64; i++) {
    let p = start + d * t;
    let upper = p.z > F.planes.z;
    let wall = select(F.planes.x, F.planes.y, upper) - 0.03;
    if (abs(p.x) > wall) { // out through a window
      let north = p.x < 0.0;
      let c = glassAt(p.y, p.z, upper, north, 0.5);
      return c * (outside(d) + select(F.sunColour * 0.02, vec3f(0.0), north)); // old glass scatters a little sun
    }
    let s = stoneNear(p);
    if (s.a < 0.05) {
      if (s.a < -0.25) { return vec3f(0.0); }
      let e = 0.09;
      var n = vec3f(stoneNear(p + vec3f(e, 0, 0)).a - stoneNear(p - vec3f(e, 0, 0)).a, stoneNear(p + vec3f(0, e, 0)).a - stoneNear(p - vec3f(0, e, 0)).a, stoneNear(p + vec3f(0, 0, e)).a - stoneNear(p - vec3f(0, 0, e)).a);
      n = normalize(n + vec3f(1e-5));
      let q = p + n * 0.08;
      var light = lamps(q, n) / PI;
      let c = dot(n, F.sun);
      if (c > 0.0) { light += F.sunColour * c / PI * unshadowed(q) * sunThrough(q); }
      return s.rgb * (light + along(bounceAt(q + n * 0.15), n, 0.6667));
    }
    t += max(s.a * 0.92, 0.04);
  }
  return along(bounceAt(start + d * t), d, 1.0);
}

@compute @workgroup_size(4, 4, 4) fn gather(@builtin(global_invocation_id) c: vec3u) {
  if (any(c >= J.dims)) { return; }
  let p = F.lo.xyz + (vec3f(c) + 0.5) / vec3f(J.dims) * F.size.xyz;
  var old = Bounce(textureLoad(bounceR, c, 0), textureLoad(bounceG, c, 0), textureLoad(bounceB, c, 0));
  if (stoneNear(p).a < 0.02) {
    // Inside stone: borrow from the neighbours, so that blending near a wall does not pick up black.
    var sum = Bounce(vec4f(0.0), vec4f(0.0), vec4f(0.0)); var n = 0.0;
    for (var i = 0; i < 27; i++) {
      var q = vec3i(c) + vec3i(i % 3, (i / 3) % 3, i / 9) - 1;
      q.y = (q.y + i32(J.dims.y)) % i32(J.dims.y);
      if (q.x < 0 || q.z < 0 || q.x >= i32(J.dims.x) || q.z >= i32(J.dims.z)) { continue; }
      if (stoneNear(F.lo.xyz + (vec3f(q) + 0.5) / vec3f(J.dims) * F.size.xyz).a < 0.02) { continue; }
      sum.r += textureLoad(bounceR, q, 0); sum.g += textureLoad(bounceG, q, 0); sum.b += textureLoad(bounceB, q, 0); n += 1.0;
    }
    if (n > 0.0) { old = Bounce(sum.r / n, sum.g / n, sum.b / n); }
  } else if ((c.x + c.y * 3u + c.z * 5u) % J.share == J.phase % J.share) {
    const N = 64;
    var r = vec4f(0.0); var g = vec4f(0.0); var b = vec4f(0.0);
    for (var i = 0; i < N; i++) {
      let z = 1.0 - (2.0 * f32(i) + 1.0 + (J.spin.x - 0.5)) / f32(N); let a = f32(i) * 2.399963 + J.spin.y * 6.283 + hash3(vec3i(c)) * 6.283;
      let k = sqrt(max(1.0 - z * z, 0.0));
      let d = vec3f(cos(a) * k, sin(a) * k, z);
      let l = min(incoming(p, d), vec3f(8.0));
      let w = vec4f(1.0, 3.0 * d) / f32(N);
      r += l.r * w; g += l.g * w; b += l.b * w;
    }
    old = Bounce(mix(old.r, r, J.blend), mix(old.g, g, J.blend), mix(old.b, b, J.blend));
  }
  textureStore(outR, c, old.r); textureStore(outG, c, old.g); textureStore(outB, c, old.b);
}
