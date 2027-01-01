// Dust in the air, then everything that happens in the eye or the camera.
@group(1) @binding(0) var picture: texture_2d<f32>;
@group(1) @binding(1) var depth: texture_depth_2d;
@group(1) @binding(2) var dust: texture_2d<f32>;
@group(1) @binding(3) var before: texture_2d<f32>;
struct Film {
  exposure: f32, bloom: f32,       // bloom: how much of the glow is mixed in
  most: f32,                       // how many samples a pixel may remember
  still: f32,                      // frames since anything moved
  jitter: vec2f,                   // how far this frame was shifted, in its own pixels, x right and y down
  strict: f32, spare: f32,         // strict: 1 when the light has changed, so that memories must fit what is there now
  inner: vec2f, outer: vec2f,      // size of what is shaded, and of the picture. What is remembered may be of another size
  last: mat4x4f,                   // where things were on the screen in the last frame
  balance: vec4f,                  // what the eye makes of each colour, once used to the light
}
@group(1) @binding(4) var<uniform> C: Film;
@group(1) @binding(5) var distance_: texture_2d<f32>; // of each pixel of the picture, last frame or this one
struct Out { @builtin(position) clip: vec4f, @location(0) uv: vec2f }
@vertex fn vs(@builtin(vertex_index) i: u32) -> Out { let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return Out(vec4f(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, 0.0, 1.0), q); }
const NEAR = 0.05;
fn farAt(c: vec2i) -> f32 { return NEAR / max(textureLoad(depth, clamp(c, vec2i(0), vec2i(textureDimensions(depth)) - 1), 0), 1e-4); }

/** Sunlight caught by dust: at steps along the view, look back through the glass, exactly as the floor does. Half size. */
@fragment fn haze(in: Out) -> @location(0) vec4f {
  let q = vec2f(in.uv.x * 2.0 - 1.0, 1.0 - in.uv.y * 2.0);
  let ray = F.right * F.tanX * q.x + F.up * F.tanY * q.y - F.back;
  let z = min(farAt(vec2i(in.clip.xy * 2.0)), 70.0); let len = length(ray); let d = ray / len; let end = z * len;
  let N = 24; let j = fract(hash3(vec3i(vec2i(in.clip.xy), 5)) + F.wander);
  let thick = 0.0042;
  let c = dot(d, F.sun); let phase = 0.35 + 0.65 * 0.36 / pow(1.36 - 1.2 * c, 1.5) * 0.7;
  var sum = vec3f(0.0); var clear = 1.0;
  for (var i = 0; i < N; i++) {
    let a = pow((f32(i) + j) / f32(N), 1.6); let b = pow((f32(i) + 1.0 + j) / f32(N), 1.6);
    let p = F.eye + d * a * end; let step = (b - a) * end;
    if (p.z > 40.0 || p.z < 0.0 || (!WALK && select(p.x > F.cross.w, select(F.asideLo.x > p.x, F.asideLo.y > p.y, abs(F.nook[0].x - 1.0) < 0.5), ASIDE)) || (WALK && p.z < 5.2 && openAir(p))) { break; } // through the doorway of the chapter house the light is another store's
    let k = select(thick, select(0.0024, 0.0003, p.z > 5.2 || max(abs(p.x - F.garth.x), abs(p.y - F.garth.y)) < F.garth.z), WALK) * (0.85 + 0.3 * noise(p * vec3f(0.5, 0.5, 0.8)));
    var l = vec3f(0.0);
    let ray = sunRay(p); let g = ray.colour;
    if (max(g.r, max(g.g, g.b)) > 0.002) { l = F.sunColour * g * unshadowed(p, ray.wide) * phase * 0.32; }
    let glow = bounceAt(p); l += vec3f(glow.r.x, glow.g.x, glow.b.x) * 0.8;
    let t = exp(-k * step);
    sum += l * clear * (1.0 - t); clear *= t;
  }
  return vec4f(sum, clear);
}
/** Where a point at this distance along the view through `uv` was on the screen in the last frame, and how far away. */
fn wasAt(uv: vec2f, z: f32) -> vec3f {
  let q = vec2f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
  let c = C.last * vec4f(F.eye + (F.right * F.tanX * q.x + F.up * F.tanY * q.y - F.back) * z, 1.0);
  return vec3f(c.x / c.w * 0.5 + 0.5, 0.5 - c.y / c.w * 0.5, c.w);
}
/** A picture between its pixels, keeping it sharp: nine readings of a cubic curve done as five. */
fn sharply(t: texture_2d<f32>, uv: vec2f) -> vec4f {
  let size = vec2f(textureDimensions(t)); let at = uv * size; let c = floor(at - 0.5) + 0.5; let f = at - c;
  let w0 = f * (-0.5 + f * (1.0 - 0.5 * f)); let w1 = 1.0 + f * f * (-2.5 + 1.5 * f); let w2 = f * (0.5 + f * (2.0 - 1.5 * f)); let w3 = f * f * (-0.5 + 0.5 * f);
  let w12 = w1 + w2; let t0 = (c - 1.0) / size; let t3 = (c + 2.0) / size; let t12 = (c + w2 / w12) / size;
  var sum = textureSampleLevel(t, filtered, vec2f(t12.x, t12.y), 0.0) * w12.x * w12.y; var total = w12.x * w12.y;
  sum += textureSampleLevel(t, filtered, vec2f(t12.x, t0.y), 0.0) * w12.x * w0.y; total += w12.x * w0.y;
  sum += textureSampleLevel(t, filtered, vec2f(t0.x, t12.y), 0.0) * w0.x * w12.y; total += w0.x * w12.y;
  sum += textureSampleLevel(t, filtered, vec2f(t3.x, t12.y), 0.0) * w3.x * w12.y; total += w3.x * w12.y;
  sum += textureSampleLevel(t, filtered, vec2f(t12.x, t3.y), 0.0) * w12.x * w3.y; total += w12.x * w3.y;
  // The curve overshoots beside bright things, and would draw dark rims round them.
  var lo = vec4f(1e9); var hi = vec4f(0.0); let end = vec2i(size) - 1;
  for (var i = 0; i < 4; i++) { let v = textureLoad(t, clamp(vec2i(c) + vec2i(i & 1, i >> 1), vec2i(0), end), 0); lo = min(lo, v); hi = max(hi, v); }
  return clamp(sum / total, lo, hi);
}
struct Kept { @location(0) colour: vec4f, @location(1) far: f32 } // colour.a: how many samples it is the average of
/**
 * Adds this frame to what is remembered. Fewer pixels are shaded than shown, each time in slightly different places, so a full picture builds up
 * over a few frames. The building does not move, so a spot that was in view before is still right: its distance tells whether it was.
 */
@fragment fn resolve(in: Out) -> Kept {
  let s = in.uv * C.inner; let i0 = vec2i(floor(s + C.jitter)); let most = vec2i(C.inner) - 1; let k = C.outer.x / C.inner.x;
  var sharp = vec3f(0.0); var ws = 0.0; var wide = vec3f(0.0); var square = vec3f(0.0); var ww = 0.0; var nearest = 0.0; var farthest = 1.0; var fixed_ = 1.0; var alight = false;
  for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) {
    let at = clamp(i0 + vec2i(x, y), vec2i(0), most); let c = textureLoad(picture, at, 0);
    let d = vec2f(i0 + vec2i(x, y)) + 0.5 - C.jitter - s; let r = dot(d, d);
    let a = exp(-1.9 * r * k * k); let b = exp(-1.9 * r);
    sharp += c.rgb * a; ws += a; wide += c.rgb * b; square += c.rgb * c.rgb * b; ww += b;
    let e = textureLoad(depth, at, 0); nearest = max(nearest, e); farthest = min(farthest, e); if (b > 0.1) { fixed_ = min(fixed_, c.a); } alight = alight || (c.a > 0.2 && c.a < 0.5);
  } }
  wide /= ww; let spread = sqrt(max(square / ww - wide * wide, vec3f(0.0)));
  let z = NEAR / max(nearest, 1e-4); let sure = min(ws, 1.0);
  var old = vec4f(0.0);
  if (C.still > 0.5) { old = textureLoad(before, vec2i(in.clip.xy), 0); }
  else {
    let was = wasAt(in.uv, z); var outline = nearest > farthest * 1.12;
    if (was.z > 0.0 && all(was.xy > vec2f(0.0)) && all(was.xy < vec2f(1.0))) {
      // Outlines wander by a shaded pixel from frame to frame, so look that far round about.
      let held = vec2f(textureDimensions(distance_)); let at = was.xy * held; let end = vec2i(held) - 1; let reach = held.x / C.inner.x; var lo = 1e9; var hi = 0.0; var same = false;
      for (var i = 0; i < 5; i++) {
        let o = select(vec2f(f32(i & 1), f32(i >> 1)) * 2.0 - 1.0, vec2f(0.0), i == 4) * reach;
        let far = textureLoad(distance_, clamp(vec2i(at + o), vec2i(0), end), 0).r; lo = min(lo, far); hi = max(hi, far); same = same || abs(far - was.z) < 0.02 + 0.02 * was.z;
      }
      if (same || (was.z > lo && was.z < hi)) { old = sharply(before, was.xy); }
      outline = outline || hi > lo * 1.12;
    }
    // At outlines, in reflections, and when the light changes, what is remembered must fit what is there now.
    if (fixed_ < 0.5 || C.strict > 0.5) { old.a = min(old.a, 5.0); }
    if (fixed_ < 0.5 || C.strict > 0.5 || outline) { old = vec4f(clamp(old.rgb, wide - spread * 1.3, wide + spread * 1.3), old.a); }
  }
  // Flames move by themselves, even when nothing else does. What is remembered of them counts for so little that they leave no trail.
  if (alight) { return Kept(vec4f(mix(old.rgb, wide, select(1.0, 0.65, old.a > 0.02)), 0.25), z); }
  let n = min(old.a, C.most);
  if (n < 0.02) { return Kept(vec4f(wide, max(sure * 0.5, 0.03)), z); }
  return Kept(vec4f(mix(old.rgb, sharp / max(ws, 1e-9), sure / (n + sure)), n + sure), z);
}
/** The same for the dust, at half the size of the picture. It hangs between here and the wall, so it is followed at a middling distance. */
@fragment fn settle(in: Out) -> @location(0) vec4f {
  let size = vec2i(textureDimensions(dust)); let at = vec2i(floor(in.uv * vec2f(size))); let z = farAt(vec2i(in.uv * C.inner));
  var sum = vec4f(0.0); var total = 0.0; var mean = vec4f(0.0); var square = vec4f(0.0);
  for (var y = -2; y <= 2; y++) { for (var x = -2; x <= 2; x++) {
    let h = clamp(at + vec2i(x, y), vec2i(0), size - 1); let c = textureLoad(dust, h, 0);
    let w = exp(-abs(farAt(h * 2) - z) / (0.06 * z)) * exp(-f32(x * x + y * y) * 0.3) + 1e-4;
    sum += c * w; total += w; mean += c; square += c * c;
  } }
  let now = sum / total; mean /= 25.0; let spread = sqrt(max(square / 25.0 - mean * mean, vec4f(0.0)));
  if (C.still > 0.5) { return mix(textureLoad(before, vec2i(in.clip.xy), 0), now, 1.0 / (C.still + 10.0)); }
  let was = wasAt(in.uv, min(z, 70.0) * 0.55);
  if (was.z <= 0.0 || any(was.xy <= vec2f(0.0)) || any(was.xy >= vec2f(1.0)) || C.most < 0.5) { return now; }
  return mix(clamp(textureSampleLevel(before, filtered, was.xy, 0.0), mean - spread * 1.5, mean + spread * 1.5), now, 0.1);
}
/** Puts the dust in front of the picture. */
@fragment fn gatherUp(in: Out) -> @location(0) vec4f {
  let at = vec2i(in.clip.xy); let held = textureLoad(picture, at, 0).rgb;
  let c = held / max(1.0 - max(held.r, max(held.g, held.b)), 0.002);
  let z = textureLoad(distance_, at, 0).r; let size = vec2i(textureDimensions(dust)); let end = vec2i(C.outer) - 1;
  let q = in.uv * vec2f(size) - 0.5; let i = vec2i(floor(q)); let f = q - floor(q); var sum = vec4f(0.0); var total = 0.0;
  for (var k = 0; k < 4; k++) {
    let o = vec2i(k & 1, k >> 1); let h = clamp(i + o, vec2i(0), size - 1); let b = mix(1.0 - f, f, vec2f(o));
    let w = b.x * b.y * exp(-abs(textureLoad(distance_, min(h * 2, end), 0).r - z) / (0.06 * z)) + 1e-4;
    sum += textureLoad(dust, h, 0) * w; total += w;
  }
  let d = sum / total;
  return vec4f(c * d.a + d.rgb, 1.0);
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
  c = mix(c, textureSampleLevel(before, filtered, in.uv, 0.0).rgb, C.bloom);
  let q = in.uv - 0.5;
  c *= C.balance.rgb * C.exposure * (1.0 - 0.45 * dot(q, q));
  return vec4f(film(c) + (hash3(vec3i(vec2i(in.clip.xy), 1)) - 0.5) / 255.0, 1.0);
}
