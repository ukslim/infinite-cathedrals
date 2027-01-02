// Gathers light at a grid of points: rays go out through the distance volume until they meet stone or glass. What they bring back
// includes the light gathered last time, so every pass adds another bounce.
struct Job { dims: vec3u, phase: u32, blend: f32, share: u32, spin: vec2f, store: u32, rays: u32 } // store: 0 the bay's, 1 the crossing's, 2 the chapter house's, 3 the cloister's, 4 the Lady chapel's
@group(1) @binding(0) var<uniform> J: Job;
@group(1) @binding(1) var outR: texture_storage_3d<rgba16float, write>;
@group(1) @binding(2) var outG: texture_storage_3d<rgba16float, write>;
@group(1) @binding(3) var outB: texture_storage_3d<rgba16float, write>;

fn incoming(start: vec3f, d: vec3f) -> vec3f {
  var t = 0.0;
  for (var i = 0; i < 64; i++) {
    let p = start + d * t;
    let q = past(p.y); let ax = abs(p.x);
    if (WALK) {
      if (p.y > F.walkLo.y + F.walkSize.y - 0.45 && p.z < 4.5) { return vec3f(0.13, 0.118, 0.1) * F.extra.y; } // through the doorway: the passage to the chapter house
      // Out over the roofs: to the north stands the church, with the sun on it, and everywhere else the sky.
      if (openAir(p)) { if (d.x < 0.0 && d.z < 0.75 * -d.x + 0.12) { return vec3f(0.5, 0.45, 0.36) * F.stone.rgb * (skyMean() * 0.45 + F.sunColour * F.sun.x * 0.75 / PI); } return mix(vec3f(0.7, 0.78, 0.9), vec3f(0.42, 0.6, 0.95), clamp(d.z * 1.3, 0.0, 1.0)) * 0.9 * (0.25 + 0.75 * F.extra.y); }
    } else if (ASIDE && F.nook[0].x > 0.0) {
      if (laid(p.xy).y < laid(F.asideLo.xy).y + 0.05) { return vec3f(0.085, 0.077, 0.063) * F.extra.y; } // through the doorway: the end of the church
      if (laid(p.xy).y > F.nook[0].w - 0.03 || abs(laid(p.xy - F.house.xy).x) > F.house.z - 0.03) { return houseGlass(p, 0.5) * (outside(d) + F.sunColour * 0.01); }
    } else if (ASIDE) {
      if (p.x < F.asideLo.x + 0.05) { return vec3f(0.075, 0.068, 0.057) * F.extra.y; } // through the doorway: the transept, not very bright
      let r = p.xy - F.house.xy; if (r.x > -F.house.w && facet(r).z > F.house.z - 0.03) { return houseGlass(p, 0.5) * (outside(d) + F.sunColour * 0.01); }
    } else if (abs(q) < F.cross.y) { // in the crossing, a transept or the tower
      let gone = select(ax > F.cross.w - 0.03 || (ax > F.cross.y && abs(q) > select(select(9.0, F.sides.x, ax > F.cross.z && p.z < F.aisle[2].z + 0.4), F.sides.y, p.z > F.planes.z) - 0.03), max(ax, abs(q)) > F.sides.z - 0.03, p.z > F.sides.w);
      if (gone) { return crossGlass(p, 0.5) * (outside(d) + F.sunColour * 0.01); }
    } else {
      let upper = p.z > F.planes.z;
      if (ax > select(F.planes.x, F.planes.y, upper) - 0.03) { // out through a window
        let north = p.x < 0.0;
        return glassAt(p, upper, north, 0.5) * (outside(d) + select(F.sunColour * 0.02, vec3f(0.0), north)); // old glass scatters a little sun
      }
      if (J.store > 0u && abs(q) > F.crossSize.y * 0.5 + 0.5) { return along(bounceAt(p), d, 1.0); }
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
      if (c > 0.0) { let ray = sunRay(q); light += F.sunColour * c / PI * unshadowed(q, ray.wide) * ray.colour; }
      return s.rgb * (light + along(bounceAt(q + n * 0.15), n, 0.6667));
    }
    t += max(s.a * 0.92, 0.04);
  }
  return along(bounceAt(start + d * t), d, 1.0);
}

/** The light of last time, straight from the store. */
fn stored(c: vec3i) -> Bounce {
  if (J.store > 0u) { return Bounce(textureLoad(crossR, c, 0), textureLoad(crossG, c, 0), textureLoad(crossB, c, 0)); }
  return Bounce(textureLoad(bounceR, c, 0), textureLoad(bounceG, c, 0), textureLoad(bounceB, c, 0));
}
fn placeOf(c: vec3i) -> vec3f {
  var t = (vec3f(c) + 0.5) / vec3f(J.dims);
  if (WALK) { return F.walkLo.xyz + t * F.walkSize.xyz; }
  if (ASIDE) { return F.asideLo.xyz + t * F.asideSize.xyz; }
  if (J.store > 0u) { return F.crossLo.xyz + vec3f(0.0, F.cross.x, 0.0) + t * F.crossSize.xyz; }
  // The second half is for the eastern arm: a bay so far down it that no ray can reach the crossing.
  var far = 0.0; if (F.crossStone.w > 1.5) { t.z *= 2.0; if (t.z > 1.0) { t.z -= 1.0; far = 2.0 * F.cross.y + 30.0 * F.bay; } }
  return F.lo.xyz + t * F.size.xyz + vec3f(0.0, far, 0.0);
}
/** Over a roof of oak. The light there is never looked up, but it would be blended with what is under the boards. */
fn above(p: vec3f) -> bool { return WALK && F.walkSize.w > 0.0 && openAir(p); }
@compute @workgroup_size(4, 4, 4) fn gather(@builtin(global_invocation_id) c: vec3u) {
  if (any(c >= J.dims)) { return; }
  endless = J.store == 0u;
  let p = placeOf(vec3i(c)); let open = select(stoneNear(p).a, 0.0, above(p));
  var old = stored(vec3i(c));
  if (open < -1.2) { old = Bounce(vec4f(0.0), vec4f(0.0), vec4f(0.0)); } // out of reach of any light
  else if (open < 0.02) {
    // Inside stone: borrow from the neighbours, so that blending near a wall does not pick up black.
    var sum = Bounce(vec4f(0.0), vec4f(0.0), vec4f(0.0)); var n = 0.0;
    for (var i = 0; i < 27; i++) {
      var q = vec3i(c) + vec3i(i % 3, (i / 3) % 3, i / 9) - 1;
      if (J.store == 0u) { q.y = (q.y + i32(J.dims.y)) % i32(J.dims.y); }
      if (q.x < 0 || q.y < 0 || q.z < 0 || q.y >= i32(J.dims.y) || q.x >= i32(J.dims.x) || q.z >= i32(J.dims.z)) { continue; }
      let there = placeOf(q); if ((abs(there.y - p.y) > 9.0 && J.store == 0u) || stoneNear(there).a < 0.02 || above(there)) { continue; }
      let b = stored(q); sum.r += b.r; sum.g += b.g; sum.b += b.b; n += 1.0;
    }
    if (n > 0.0) { old = Bounce(sum.r / n, sum.g / n, sum.b / n); }
  } else if ((c.x + c.y * 3u + c.z * 5u) % J.share == J.phase % J.share) {
    // Among the close ribs of the chapter house a point may stand in a cleft, and would darken a patch far wider than the cleft: look out from its mouth.
    var from_ = p; if (ASIDE) {
      for (var i = 0; i < 4; i++) {
        let e = 0.28; if (stoneNear(from_).a > 0.4) { break; }
        let up = vec3f(stoneNear(from_ + vec3f(e, 0, 0)).a - stoneNear(from_ - vec3f(e, 0, 0)).a, stoneNear(from_ + vec3f(0, e, 0)).a - stoneNear(from_ - vec3f(0, e, 0)).a, stoneNear(from_ + vec3f(0, 0, e)).a - stoneNear(from_ - vec3f(0, 0, e)).a);
        let next = from_ + normalize(up + 1e-5) * 0.13; if (stoneNear(next).a < 0.03) { break; } from_ = next;
      }
    }
    let N = i32(J.rays);
    var r = vec4f(0.0); var g = vec4f(0.0); var b = vec4f(0.0);
    for (var i = 0; i < N; i++) {
      let z = 1.0 - (2.0 * f32(i) + 1.0 + (J.spin.x - 0.5)) / f32(N); let a = f32(i) * 2.399963 + J.spin.y * 6.283 + hash3(vec3i(c)) * 6.283;
      let k = sqrt(max(1.0 - z * z, 0.0));
      let d = vec3f(cos(a) * k, sin(a) * k, z);
      let l = min(incoming(from_, d), vec3f(8.0));
      let w = vec4f(1.0, 3.0 * d) / f32(N);
      r += l.r * w; g += l.g * w; b += l.b * w;
    }
    old = Bounce(mix(old.r, r, J.blend), mix(old.g, g, J.blend), mix(old.b, b, J.blend));
  }
  textureStore(outR, c, old.r); textureStore(outG, c, old.g); textureStore(outB, c, old.b);
}
