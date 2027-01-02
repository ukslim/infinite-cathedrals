// Capitals and bosses. Their close shade comes from their own small volume of distances, the rest from the nave.
struct Piece { a: vec4f, b: vec4f, c: vec4f, lo: vec4f, size: vec4f, look: vec4f } // look.x: 1 for oak, 2 for dark marble, 3 for gold leaf; rows of the placing matrix; box of the volume; lo.w offset, size.w scale
@group(1) @binding(0) var<uniform> Q: Piece;
@group(1) @binding(1) var close: texture_3d<f32>;
struct Out { @builtin(position) clip: vec4f, @location(0) @interpolate(perspective, centroid) p: vec3f, @location(1) @interpolate(perspective, centroid) n: vec3f, @location(2) @interpolate(perspective, centroid) l: vec3f }
fn rotate(v: vec3f) -> vec3f { return vec3f(dot(Q.a.xyz, v), dot(Q.b.xyz, v), dot(Q.c.xyz, v)); }
fn unrotate(v: vec3f) -> vec3f { return Q.a.xyz * v.x + Q.b.xyz * v.y + Q.c.xyz * v.z; }
@vertex fn vs(@location(0) p: vec3f, @location(1) packed: u32) -> Out {
  let o = vec2f(f32(packed & 32767u), f32((packed >> 15u) & 32767u)) / 32767.0 * 2.0 - 1.0;
  var n = vec3f(o, 1.0 - abs(o.x) - abs(o.y));
  if (n.z < 0.0) { n = vec3f((1.0 - abs(n.yx)) * select(vec2f(-1.0), vec2f(1.0), n.xy >= vec2f(0.0)), n.z); }
  let w = rotate(p) * Q.size.w + vec3f(Q.a.w, Q.b.w, Q.c.w);
  return Out(F.view * vec4f(w, 1.0), w, rotate(normalize(n)), p);
}
fn gapAt(p: vec3f) -> f32 {
  let q = (p - Q.lo.xyz) / Q.size.xyz; let c = clamp(q, vec3f(0.01), vec3f(0.99));
  return textureSampleLevel(close, filtered, c, 0.0).x + length((q - c) * Q.size.xyz);
}
fn hold(e: vec3f) -> vec4f { let c = clamp(e, vec3f(0.0), vec3f(4000.0)); return vec4f(c / (1.0 + max(c.r, max(c.g, c.b))), 1.0); }
@fragment fn fs(in: Out) -> @location(0) vec4f {
  let away = F.eye - in.p; let far = length(away); let v = away / far; let px = F.pixel * far;
  let q = in.l * Q.size.w + Q.lo.w;
  var n = normalize(in.n); let n0 = n; let nl0 = unrotate(n0);
  let wood = Q.look.x == 1.0; let black = Q.look.x == 2.0; let gold = Q.look.x == 3.0;
  var st = Stone(vec3f(0.0), 0.0); if (wood) { let grain = rotate(vec3f(1.0, 0.0, 0.0)); st = oak(in.p, grain, px, abs(dot(n, grain))); } else if (black) { st = marble(in.p + 13.7, px); st.colour = mix(st.colour, vec3f(0.17, 0.165, 0.15) * (0.7 + 0.6 * noise(in.p * 40.0)), 0.3); } else { st = limestone(q, px, F.planes.w); }
  if (px < 0.004 && !wood && !black) {
    let e = max(0.0002, px * 0.7); let h = relief(q, px, 1.0);
    let g = rotate(vec3f(relief(q + vec3f(e, 0.0, 0.0), px, 1.0), relief(q + vec3f(0.0, e, 0.0), px, 1.0), relief(q + vec3f(0.0, 0.0, e), px, 1.0)) - h);
    n = normalize(n - (g - n * dot(g, n)) / e);
  }
  let j = fract(hash3(vec3i(vec2i(in.clip.xy), 0)) + F.wander);
  let voxel = Q.size.x / f32(textureDimensions(close).x);
  let sheltered = clamp(1.0 - gapAt(in.l + nl0 * 0.014) / 0.014, 0.0, 1.0);
  let albedo = select(select(calm(st.colour) * F.stone.rgb, st.colour, wood || black), vec3f(0.5, 0.31, 0.1) * (0.8 + 0.4 * noise(in.p * 23.0)), gold) * mix(vec3f(1.04), vec3f(0.68, 0.62, 0.55), sheltered * 0.75);
  // Light from all round.
  let b = bounceAt(in.p + n0 * 0.2 + vec3f(0.0, 0.0, 0.0));
  let t = normalize(select(cross(n, vec3f(0.0, 0.0, 1.0)), vec3f(1.0, 0.0, 0.0), abs(n.z) > 0.99)); let s = cross(n, t);
  var sum = vec3f(0.0);
  for (var i = 0; i < 6; i++) {
    let a = f32(i) * 2.0 * PI / 5.0 + j * 1.2566;
    let d = select(normalize(n * 0.55 + (t * cos(a) + s * sin(a)) * 0.835), n, i == 5);
    let dl = unrotate(d);
    var open = 1.0; var r = max(0.004, voxel * 0.6);
    for (var k = 0; k < 6; k++) { open = min(open, (gapAt(in.l + nl0 * max(0.0025, voxel * 0.4) + dl * r)) / (r * 0.55)); r *= 1.8; }
    open = clamp(open, 0.0, 1.0);
    let l = along(b, d, 1.0);
    sum += select(0.15, 0.25, i == 5) * (l * open + albedo * l * (1.0 - open) * 0.5);
  }
  var c = albedo * (sum + lamps(in.p, n) / PI);
  if (gold) { let r = reflect(-v, n); c = c * 0.45 + vec3f(0.95, 0.62, 0.22) * along(b, r, 0.8) * (1.0 - 0.75 * sheltered); }
  if (wood || black) { let r = reflect(-v, n); c += along(b, r, 1.0) * min(0.04 + 0.96 * pow(1.0 - max(dot(n, v), 0.0), 5.0), 0.1) * (1.0 - sheltered) * 0.4; } // rubbed smooth by hands and robes
  let nl = dot(n, F.sun);
  if (nl > 0.0 && dot(n0, F.sun) > -0.05) {
    let ray = sunRay(in.p); let g = ray.colour * sunShadow(in.p + F.sun * 0.16, ray.wide, j);
    if (max(g.r, max(g.g, g.b)) > 0.001) {
      let d = unrotate(F.sun); let start = in.l + nl0 * voxel * 0.9; var u = voxel * (0.4 + 0.6 * j); var lit = 1.0;
      for (var i = 0; i < 40; i++) {
        let at = start + d * u; let w = (at - Q.lo.xyz) / Q.size.xyz;
        if (any(w < vec3f(0.0)) || any(w > vec3f(1.0))) { break; }
        let e = gapAt(at); lit = min(lit, 0.5 + 0.5 * e / (0.0016 + 0.01 * u));
        if (lit <= 0.0) { break; }
        u += clamp(e * 0.8, voxel * 0.35, 0.05);
      }
      c += albedo / PI * F.sunColour * g * nl * smoothstep(0.0, 1.0, max(lit, 0.0));
    }
  }
  return hold(c);
}
