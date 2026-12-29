// Dust in the air, then everything that happens in the eye or the camera.
@group(1) @binding(0) var picture: texture_2d<f32>;
@group(1) @binding(1) var depth: texture_depth_multisampled_2d;
@group(1) @binding(2) var dust: texture_2d<f32>;
@group(1) @binding(3) var before: texture_2d<f32>;
@group(1) @binding(4) var<uniform> C: vec4f; // exposure, share of the new frame, bloom, spare
struct Out { @builtin(position) clip: vec4f, @location(0) uv: vec2f }
@vertex fn vs(@builtin(vertex_index) i: u32) -> Out { let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return Out(vec4f(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, 0.0, 1.0), q); }
const NEAR = 0.05;
fn farAt(c: vec2i) -> f32 { return NEAR / max(textureLoad(depth, clamp(c, vec2i(0), vec2i(textureDimensions(depth)) - 1), 0), 1e-4); }

/** Sunlight caught by dust: at steps along the view, look back through the glass, exactly as the floor does. Half size. */
@fragment fn haze(in: Out) -> @location(0) vec4f {
  let q = vec2f(in.uv.x * 2.0 - 1.0, 1.0 - in.uv.y * 2.0);
  let ray = F.right * F.tanX * q.x + F.up * F.tanY * q.y - F.back;
  let z = min(farAt(vec2i(in.clip.xy * 2.0)), 70.0); let len = length(ray); let d = ray / len; let end = z * len;
  let N = 40; let j = fract(hash3(vec3i(vec2i(in.clip.xy), 5)) + F.wander);
  let thick = 0.0042;
  let c = dot(d, F.sun); let phase = 0.35 + 0.65 * 0.36 / pow(1.36 - 1.2 * c, 1.5) * 0.7;
  var sum = vec3f(0.0); var clear = 1.0;
  for (var i = 0; i < N; i++) {
    let a = pow((f32(i) + j) / f32(N), 1.6); let b = pow((f32(i) + 1.0 + j) / f32(N), 1.6);
    let p = F.eye + d * a * end; let step = (b - a) * end;
    if (p.z > F.lo.z + F.size.z || p.z < 0.0) { break; }
    let k = thick * (0.85 + 0.3 * noise(p * vec3f(0.5, 0.5, 0.8)));
    var l = vec3f(0.0);
    let g = sunThrough(p);
    if (max(g.r, max(g.g, g.b)) > 0.002) { l = F.sunColour * g * unshadowed(p) * phase * 0.32; }
    let v = inVolume(p);
    l += vec3f(textureSampleLevel(bounceR, wrapY, v, 0.0).x, textureSampleLevel(bounceG, wrapY, v, 0.0).x, textureSampleLevel(bounceB, wrapY, v, 0.0).x) * 0.8;
    let t = exp(-k * step);
    sum += l * clear * (1.0 - t); clear *= t;
  }
  return vec4f(sum, clear);
}
@fragment fn gatherUp(in: Out) -> @location(0) vec4f {
  let at = vec2i(in.clip.xy);
  let held = textureLoad(picture, at, 0).rgb;
  let c = held / max(1.0 - max(held.r, max(held.g, held.b)), 0.002);
  // Smooth the grain of the haze, but not across edges in depth.
  let z = farAt(at); var sum = vec4f(0.0); var total = 0.0; let size = vec2i(textureDimensions(dust));
  for (var y = -2; y <= 2; y++) { for (var x = -2; x <= 2; x++) {
    let h = clamp(at / 2 + vec2i(x, y), vec2i(0), size - 1);
    let w = exp(-abs(farAt(h * 2) - z) / (0.06 * z)) * exp(-f32(x * x + y * y) * 0.22) + 1e-4;
    sum += textureLoad(dust, h, 0) * w; total += w;
  } }
  let f = sum / total;
  let now = vec4f(c * f.a + f.rgb, 1.0);
  return mix(textureLoad(before, at, 0), now, C.y);
}
@fragment fn half(in: Out) -> @location(0) vec4f {
  let e = 1.0 / vec2f(textureDimensions(picture)); var s = vec3f(0.0);
  for (var i = 0; i < 4; i++) { s += min(textureSampleLevel(picture, filtered, in.uv + (vec2f(f32(i & 1), f32(i >> 1u)) * 2.0 - 1.0) * e, 0.0).rgb, vec3f(40.0)); }
  return vec4f(s * 0.25, 1.0);
}
@fragment fn widen(in: Out) -> @location(0) vec4f {
  let e = 1.0 / vec2f(textureDimensions(before)); var s = vec3f(0.0);
  for (var i = 0; i < 8; i++) { let a = f32(i) * 0.7854; s += textureSampleLevel(before, filtered, in.uv + vec2f(cos(a), sin(a)) * e * 1.2, 0.0).rgb; }
  return vec4f(textureSampleLevel(picture, filtered, in.uv, 0.0).rgb * 0.45 + s / 8.0 * 0.62, 1.0);
}
fn film(c: vec3f) -> vec3f {
  let x = max(c, vec3f(0.0)) * vec3f(0.76, 0.8, 0.86); // the eye partly discounts the warmth of the room
  // Very bright colours lose their colour, as they do on film.
  let l = max(x.r, max(x.g, x.b)); let y = mix(x, vec3f(l), smoothstep(1.5, 12.0, l) * 0.6);
  let t = (y * (2.51 * y + 0.03)) / (y * (2.43 * y + 0.59) + 0.14);
  return pow(clamp(t, vec3f(0.0), vec3f(1.0)), vec3f(1.0 / 2.2));
}
@fragment fn show(in: Out) -> @location(0) vec4f {
  var c = textureSampleLevel(picture, filtered, in.uv, 0.0).rgb;
  c = mix(c, textureSampleLevel(before, filtered, in.uv, 0.0).rgb, C.z);
  let q = in.uv - 0.5;
  c *= C.x * (1.0 - 0.45 * dot(q, q));
  return vec4f(film(c) + (hash3(vec3i(vec2i(in.clip.xy), 1)) - 0.5) / 255.0, 1.0);
}
