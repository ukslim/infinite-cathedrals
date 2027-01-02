// Pictures on gold leaf (`glass/gilt.ts`): panels in tempera, and mosaic. Beside its colours a picture keeps how far each point is from the nearest painted line, in points.
/** Whether a colour, as a screen has it, is that of gold. Nothing that is painted comes near it. */
fn golden(linear: vec3f) -> f32 { let c = pow(linear, vec3f(1.0 / 2.2)); return smoothstep(0.5, 0.38, c.b / max(c.r, 0.01)) * smoothstep(0.62, 0.68, c.g / max(c.r, 0.01)) * smoothstep(0.5, 0.64, c.r); }
fn leaf(p: vec3f) -> vec3f { return vec3f(1.0, 0.72, 0.3) * (0.9 + 0.12 * noise(p * 23.0) + 0.08 * noise(p.zyx * 71.0 + 40.0)); }
/** Below nothing, the second number says that it is metal. */
fn tempera(in: Out, n: vec3f, px: f32, foot: vec2f) -> Surface {
  let p = in.p; let size = f32(textureDimensions(painting).x); let texel = max(max(foot.x, foot.y) * size, 0.02); let page = pageOf(in.layer + 512);
  let t = select(vec4f(0.68, 0.35, 0.048, 1.0), textureSampleLevel(painting, filtered, in.uv, max(page, 0), log2(max(texel, 1.0))), page >= 0);
  let ink = clamp(0.5 - (t.a - 0.5) * 8.0 / max(texel, 0.35), 0.0, 1.0); let side = normalize(cross(vec3f(0.0, 0.0, 1.0), n)); let q = vec2f(dot(p, side), p.z);
  if (golden(t.rgb) > 0.5) {
    // A net of lozenges pressed into the ground with a wheel, and a ring of dots punched in each.
    let g = vec2f(q.x / 0.058 + q.y / 0.082, q.x / 0.058 - q.y / 0.082); let f = fract(g) - 0.5; let c = vec2f(f.x + f.y, (f.x - f.y) * 1.41) * 0.029; let r = length(c); let a = atan2(c.y, c.x) / 1.0471976; let bead = length(vec2f(r - 0.0105, (fract(a) - 0.5) * 1.0472 * 0.0105)); let near = min(0.5 - abs(f.x), 0.5 - abs(f.y)) * 0.047;
    let line = smoothstep(0.0022, 0.0006, near); let dot_ = smoothstep(0.0026, 0.0008, min(bead, r)); let press = max(line, dot_) * seen(0.005, px);
    let bend = (vec3f(noise(p * 9.0), noise(p * 9.0 + 7.0), noise(p * 9.0 + 19.0)) - 0.5) * 0.1; let c0 = leaf(p) * mix(vec3f(1.0), vec3f(0.9, 0.62, 0.45), smoothstep(0.62, 0.8, noise(p * 61.0)) * 0.5); // red clay shows where it is rubbed
    return Surface(mix(c0 * (1.0 - 0.45 * press), vec3f(0.09, 0.03, 0.02), ink * 0.75), -0.26, normalize(n + bend + side * press * 0.25 * sign(f.x)));
  }
  // Egg and colour, under old varnish, with fine cracks.
  let crack = smoothstep(0.035, 0.0, abs(noise(p * 57.0 + 1.3 * noise(p * 31.0)) - 0.5)) * smoothstep(0.4, 0.7, noise(p * 6.0 + 3.0)) * seen(0.008, px);
  var c = mix(t.rgb, vec3f(0.022, 0.01, 0.008), ink * 0.88) * (0.9 + 0.2 * noise(p * 17.0)) * vec3f(1.0, 0.95, 0.84); c = mix(c, c * 0.45 + 0.01, crack * 0.6);
  return Surface(c, 0.34, normalize(n + (vec3f(noise(p * 14.0), noise(p * 14.0 + 7.0), noise(p * 14.0 + 19.0)) - 0.5) * 0.03));
}
/** Cubes of glass, each of one colour and set by hand, so that no two catch the light alike. A board is a metre square, which lets each cube look up the picture at its own middle. */
fn cubes(in: Out, n: vec3f, px: f32, foot: vec2f) -> Surface {
  let p = in.p; let size = f32(textureDimensions(painting).x); let texel = max(max(foot.x, foot.y) * size, 0.02); let page = pageOf(in.layer + 512); let cube = 0.0085;
  // Rows that wander a little, as they do when laid by eye.
  let wander = vec2f(0.004 * sin(p.z * 9.0 + 2.0 * noise(p * 2.0)), 0.006 * sin(p.x * 5.0 + 3.0 * noise(p * 1.3 + 7.0))); let w = vec2f(p.x, p.z) + wander; let row = floor(w.y / cube); let g = vec2f(w.x / cube + 0.5 * hash3(vec3i(i32(row), 3, 1)) + row * 0.37, w.y / cube); let id = vec3i(vec2i(floor(g)), 5); let f = fract(g) - 0.5;
  let off = -f * cube; let far = smoothstep(0.35, 0.9, px / cube); let at = clamp(in.uv + vec2f(off.x, -off.y) * (1.0 - far), vec2f(0.002), vec2f(0.998));
  let t = select(vec4f(0.68, 0.35, 0.048, 1.0), textureSampleLevel(painting, filtered, at, max(page, 0), max(log2(max(texel, 1.0)), 0.9 * (1.0 - far))), page >= 0);
  let h = hash3(id); let h1 = hash3(id + vec3i(7, 1, 2)); let h2 = hash3(id + vec3i(3, 9, 4)); let near_ = 1.0 - far; let gap = smoothstep(0.5 - 0.06 - 0.5 * px / cube, 0.5, max(abs(f.x) + 0.03 * h1, abs(f.y) + 0.03 * h2)) * near_; let line = smoothstep(0.7, 0.62, t.a) * mix(0.6, 1.0, near_);
  let tilt = (vec3f(h, h1, h2) - 0.5) * 0.24 * near_; let m = normalize(n + tilt + vec3f(f.x, 0.0, f.y) * 0.1 * near_);
  if (golden(t.rgb) > 0.5 && line < 0.5 && gap < 0.5) { return Surface(leaf(p) * mix(1.0, 0.62 + 0.6 * h, near_) * mix(vec3f(1.0), vec3f(0.86, 0.9, 0.8), step(0.9, h1) * near_), mix(-0.4, -0.22, near_), m); }
  var c = t.rgb * mix(1.0, 0.7 + 0.55 * h, near_) * mix(vec3f(1.0), 0.88 + 0.24 * vec3f(h1, h2, h), near_); c = mix(c, vec3f(0.03, 0.02, 0.022) * (0.6 + h), line); c = mix(c, vec3f(0.3, 0.27, 0.22), gap * 0.8);
  return Surface(c, mix(0.22, 0.85, gap), m);
}
