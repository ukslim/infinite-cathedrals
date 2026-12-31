// Paints the windows, once, into textures: what fraction of each colour gets through. Black where there is lead, iron or stone.
struct Design {
  rect: vec4f,        // half-width, bottom, top, what is drawn: see `DRAW` in windows.ts
  arch: vec4f,        // half-width, radius, springing, sill
  sub: vec4f,         // the same for each light under it (aisle), or: number of lights, gap, extra height of the middle one, 1 for a red ground (great windows)
  eye: vec4f,         // height and radius of the circle; seed; how much colour
  // From 6 on, the stone in front hides whatever is outside the lights. Then arch is: half-width, half the width of a light, springing, sill;
  // and sub: number of lights, distance between them, height of the lowest bar across, 1 to start with a red ground. eye starts with the height of the second bar.
}
@group(0) @binding(0) var<uniform> D: Design;
@group(0) @binding(3) var openings: texture_2d<f32>; // see `cellsOf` in rose.ts
struct Out { @builtin(position) clip: vec4f, @location(0) uv: vec2f }
@vertex fn vs(@builtin(vertex_index) i: u32) -> Out { let q = vec2f(f32((i << 1u) & 2u), f32(i & 2u)); return Out(vec4f(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, 0.0, 1.0), q); }

/** Inside of a pointed opening: negative. */
fn pointed(p: vec2f, a: f32, r: f32, spring: f32, sill: f32) -> f32 {
  let x = abs(p.x);
  let head = length(vec2f(x + r - a, max(p.y - spring, 0.0))) - r;
  return max(select(x - a, head, p.y > spring), sill - p.y);
}
fn rnd(c: vec2f, k: f32) -> f32 { return hash3(vec3i(vec3f(c * 1.0, k + D.eye.z * 17.0))); }
fn turnBy(p: vec2f, a: f32) -> vec2f { return vec2f(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)); }

/** Colours a medieval glazier could buy. White glass was cheapest and there is most of it. */
fn potMetal(r: f32, q: f32) -> vec3f {
  let white = mix(vec3f(0.72, 0.80, 0.70), vec3f(0.86, 0.84, 0.70), q);
  if (r < 0.36 - 0.24 * D.eye.w) { return white; }
  if (r < 0.62) { return mix(vec3f(0.03, 0.10, 0.52), vec3f(0.10, 0.27, 0.72), q); }
  if (r < 0.77) { return mix(vec3f(0.52, 0.015, 0.02), vec3f(0.72, 0.06, 0.03), q); }
  if (r < 0.85) { return mix(vec3f(0.03, 0.27, 0.10), vec3f(0.22, 0.45, 0.12), q); }
  if (r < 0.94) { return mix(vec3f(0.85, 0.52, 0.08), vec3f(0.92, 0.72, 0.25), q); }
  return mix(vec3f(0.36, 0.14, 0.32), vec3f(0.66, 0.46, 0.36), q);
}
fn ink(d: f32, w: f32) -> f32 { return smoothstep(w, w + 0.0015, abs(d)); }
/** What was once part of a picture: folds, beading, diaper, script. Cut up and set at any angle. */
fn painted(p: vec2f, kind: f32, k: vec2f) -> f32 {
  if (kind < 0.26) { let y = p.y + 0.012 * sin(p.x * 60.0 + k.x * 6.0); return ink(fract(y / 0.021 + 0.3 * sin(p.x * 25.0)) * 0.021 - 0.0105, 0.0011) * (0.75 + 0.25 * smoothstep(0.0, 0.02, fract(y / 0.021) * 0.021)); }
  if (kind < 0.40) { let c = vec2f(fract(p.x / 0.017) - 0.5, p.y / 0.017); return max(smoothstep(0.32, 0.4, length(c)), 0.0) * step(abs(p.y), 0.013) * -0.86 + 1.0; }
  if (kind < 0.56) { let g = turnBy(p, 0.785) / 0.016; let c = fract(g) - 0.5; return mix(0.35, 1.0, min(ink(c.x * 0.016, 0.0009), 1.0) * 0.4 + 0.6 * smoothstep(0.17, 0.24, length(c))); }
  if (kind < 0.64) { let x = p.x / 0.013; let h = 0.013 * (0.7 + 0.6 * hash3(vec3i(vec3f(floor(x), k * 90.0)))); let s = max(smoothstep(0.0008, 0.0022, abs(fract(x) - 0.5) * 0.013 - 0.0014), step(h, abs(p.y))); return s; }
  if (kind < 0.72) { let r = length(p); return min(ink(r - 0.016, 0.0011), ink(r - 0.024, 0.0008)) * (1.0 - 0.6 * step(r, 0.006)); }
  return 1.0;
}
fn leadLine(d: f32, w: f32) -> f32 { return smoothstep(w, w + 0.0016, d); }

/** Broken medieval glass set back anyhow, as in the great west window at Winchester. */
fn mosaic(p: vec2f) -> vec3f {
  let size = 0.088;
  let s = p / size + 40.0 + 0.35 * vec2f(noise(vec3f(p * 5.0, 3.0)), noise(vec3f(p * 5.0, 9.0)));
  let i = floor(s);
  var near = 9.0; var id = vec2f(0.0); var at = vec2f(0.0);
  for (var k = 0; k < 9; k++) { let c = i + vec2f(f32(k % 3), f32(k / 3)) - 1.0; let q = c + 0.08 + 0.84 * vec2f(rnd(c, 1.0), rnd(c, 2.0)); let d = length(s - q); if (d < near) { near = d; id = c; at = q; } }
  var edge = 9.0;
  for (var k = 0; k < 25; k++) { let c = id + vec2f(f32(k % 5), f32(k / 5)) - 2.0; if (all(c == id)) { continue; } let q = c + 0.08 + 0.84 * vec2f(rnd(c, 1.0), rnd(c, 2.0)); edge = min(edge, dot(0.5 * (at + q) - s, normalize(q - at))); }
  var piece = id * 2.0;
  // Some pieces have cracked again and been leaded across.
  let a = rnd(id, 5.0) * 3.14159; let split = dot(s - at, vec2f(cos(a), sin(a))) - (rnd(id, 6.0) - 0.5) * 0.3;
  if (rnd(id, 4.0) < 0.5) { edge = min(edge, abs(split)); piece += step(0.0, split); }
  let c = potMetal(rnd(piece, 7.0), rnd(piece, 8.0));
  let local = turnBy((s - at) * size, rnd(piece, 9.0) * 6.283);
  let streak = 0.84 + 0.32 * noise(vec3f(local.x * 55.0, local.y * 9.0, rnd(piece, 10.0) * 50.0));
  let seed = 1.0 - 0.25 * smoothstep(0.78, 0.9, noise(vec3f(local * 420.0, 4.0)));
  let old = 0.78 + 0.22 * smoothstep(0.0, 0.16, edge) ;
  return c * streak * seed * old * painted(local, rnd(piece, 11.0), vec2f(rnd(piece, 12.0), rnd(piece, 13.0))) * leadLine(edge * size, 0.0033);
}
/** Pale quarries with a painted sprig, a coloured border, and a small boss of colour here and there. */
fn grisaille(p: vec2f, inside: f32, c: vec2f) -> vec3f {
  let border = 0.062;
  if (-inside < border) {
    let t = p.y / 0.13; let k = floor(t); let r = rnd(vec2f(k, c.x), 21.0);
    let colour = select(select(vec3f(0.05, 0.15, 0.6), vec3f(0.62, 0.03, 0.03), fract(k * 0.5) < 0.25), vec3f(0.82, 0.82, 0.66), fract(k / 3.0) < 0.3);
    return colour * (0.8 + 0.3 * r) * leadLine(min(abs(fract(t) - 0.5) * -0.13 + 0.065, border + inside), 0.003) * leadLine(-inside, 0.004);
  }
  let g = vec2f(p.x / 0.115 + p.y / 0.165, p.x / 0.115 - p.y / 0.165);
  let i = floor(g); let f = fract(g) - 0.5;
  let edge = (0.5 - max(abs(f.x), abs(f.y))) * 0.094;
  let v = vec2f((f.x + f.y) * 0.0575, (f.x - f.y) * 0.0825);
  var colour = mix(vec3f(0.70, 0.79, 0.70), vec3f(0.84, 0.85, 0.74), rnd(i, 22.0)) * (0.82 + 0.25 * rnd(i, 23.0));
  // A sprig of three leaves.
  let stem = select(1.0, ink(v.x - 0.004 * sin(v.y * 60.0), 0.0009), v.y < 0.012 && v.y > -0.045);
  let leaf = min(min(length(v - vec2f(0.0, 0.022)), length(v - vec2f(0.012, 0.008))), length(v - vec2f(-0.012, 0.008)));
  colour *= stem * ink(leaf - 0.0085, 0.0008) * mix(0.72, 1.0, step(0.0085, leaf));
  let y = p.y / 0.86; let m = vec2f(p.x, (fract(y) - 0.5) * 0.86); let r = length(m);
  if (r < 0.105) {
    let a = atan2(m.y, m.x); let petal = 0.052 + 0.02 * cos(a * 4.0);
    colour = select(vec3f(0.55, 0.03, 0.03), vec3f(0.06, 0.18, 0.62), fract(floor(y) * 0.5) < 0.25);
    if (r < petal) { colour = vec3f(0.88, 0.70, 0.22); }
    if (r < 0.018) { colour = vec3f(0.8, 0.85, 0.75); }
    return colour * leadLine(min(min(abs(r - petal), abs(r - 0.018)), 0.105 - r), 0.003) * (0.8 + 0.3 * noise(vec3f(p * 60.0, 2.0)));
  }
  return colour * 0.62 * leadLine(min(edge, r - 0.105), 0.0028) * (0.88 + 0.2 * noise(vec3f(p * 40.0, 5.0)));
}
/** One figure of a scene, standing at x = 0 with its feet at y = 0: robe, mantle, face, halo. w is the distance to the nearest lead. */
fn figure(p: vec2f, high: f32, k: vec2f) -> vec4f {
  let head = p - vec2f(0.0, high * 0.87);
  let lean = p.x - 0.05 * (rnd(k, 1.0) - 0.5) * p.y / high;
  let t = clamp(p.y / (high * 0.8), 0.0, 1.0);
  let wide = high * mix(0.21, 0.115, smoothstep(0.0, 1.0, t)) * (1.0 + 0.12 * sin(p.y * 40.0 + k.x));
  let body = max(abs(lean) - wide, max(-p.y, p.y - high * 0.79));
  let face = length(head * vec2f(1.15, 1.0)) - high * 0.075; let halo = length(head) - high * 0.135;
  let mantle = lean - high * 0.14 * (rnd(k, 2.0) - 0.4) - (p.y - high * 0.45) * (rnd(k, 3.0) - 0.5) * 1.4;
  if (face < 0.0) {
    let f = head / (high * 0.075); // eyes, nose and mouth in a few strokes
    let eyes = min(length((abs(f.x) - 0.38) * vec2f(1.0, 0.0) + vec2f(0.0, (f.y - 0.15) * 1.8)), 9.0);
    let lines = step(0.17, eyes) * step(0.1, abs(f.x) + step(0.12, f.y) * 9.0 + step(f.y, -0.3) * 9.0) * step(0.09, abs(f.y + 0.52) + step(0.32, abs(f.x)) * 9.0);
    return vec4f(vec3f(0.78, 0.6, 0.5) * mix(0.3, 1.0, lines), -face);
  }
  if (halo < 0.0) { return vec4f(select(vec3f(0.92, 0.66, 0.14), vec3f(0.62, 0.03, 0.03), rnd(k, 4.0) < 0.3), min(-halo, face)); }
  if (body < 0.0) {
    let fold = ink(sin(lean * 210.0 / (0.6 + high) + 2.5 * sin(p.y * 14.0 + k.x * 3.0)) * 0.004, 0.0008);
    let dye = rnd(k + step(0.0, mantle), 5.0); let c = potMetal(select(0.62 + 0.37 * dye, 0.0, dye < 0.22), rnd(k, 6.0)); // never blue, which is what stands behind them
    return vec4f(c * mix(0.45, 1.0, fold), min(-body, abs(mantle)));
  }
  return vec4f(0.0, 0.0, 0.0, min(body, halo));
}
/** A tall saint for a canopy, swaying a little: a robe seen between the edges of a mantle, and something held. Same terms as `figure`. */
fn saint(p0: vec2f, high: f32, k: vec2f) -> vec4f {
  let side = select(-1.0, 1.0, rnd(k, 1.0) > 0.5); let t = p0.y / high; let p = vec2f((p0.x - side * high * 0.022 * sin(t * 5.2)) * side, p0.y) / high; let u = abs(p.x);
  let head = p - vec2f(0.008, 0.875); let face = (length(head * vec2f(1.22, 1.0)) - 0.056) * high; let halo = (length(head) - 0.102) * high;
  if (face < 0.0) {
    let f = head / 0.056; let eyes = length(vec2f(abs(f.x + 0.1) - 0.33, (f.y - 0.12) * 1.9)); let beard = rnd(k, 14.0) > 0.4 && f.y < -0.28 - 0.5 * (0.5 - abs(f.x)) * step(abs(f.x), 0.5) + 0.2 * abs(f.x);
    let lines = step(0.15, eyes) * step(0.07, abs(f.x + 0.12) + step(0.1, f.y) * 9.0 + step(f.y, -0.25) * 9.0) * step(0.08, abs(f.y + 0.45) + step(0.28, abs(f.x)) * 9.0) * step(0.07, abs(f.y - 0.36) + step(0.62, abs(f.x)) * 9.0 + step(abs(f.x), 0.14) * 9.0);
    let hair = f.y > 0.52 - 0.35 * f.x * f.x || abs(f.x) > 0.68; let skin = vec3f(0.74, 0.58, 0.47);
    return vec4f(select(select(skin, skin * 0.42 * ink(fract(f.x * 3.0 + 0.4 * f.y) - 0.5, 0.12), beard), vec3f(0.5, 0.3, 0.1) * (0.6 + 0.4 * ink(fract(f.x * 3.5) - 0.5, 0.14)), hair) * mix(0.25, 1.0, lines), -face);
  }
  // What they carry: a book, or a staff with a cross, a key or a sword's hilt at its head.
  let staff = rnd(k, 15.0) > 0.45; let hand = length((p - vec2f(select(0.03, 0.135, staff), 0.575)) * vec2f(1.0, 1.25)) - 0.024;
  if (hand < 0.0) { return vec4f(vec3f(0.74, 0.58, 0.47) * ink(fract((p.y - 0.575) / 0.012) * 0.012 * high - 0.006 * high, 0.0007), -hand * high); }
  if (staff) {
    let rod = max(abs(p.x - 0.15) - 0.008, abs(p.y - 0.48) - 0.45); let top = min(max(abs(p.x - 0.15) - 0.036, abs(p.y - 0.865) - 0.009), abs(length(p - vec2f(0.15, 0.93)) - 0.02) - 0.008);
    let d = select(rod, min(rod, top), true); if (d < 0.0) { return vec4f(vec3f(0.9, 0.66, 0.16), -d * high * 1.6); }
  } else {
    let q = turnBy(p - vec2f(-0.035, 0.6), 0.2); let d = max(abs(q.x) - 0.042, abs(q.y) - 0.056); if (d < 0.0) { return vec4f(mix(vec3f(0.62, 0.05, 0.03), vec3f(0.9, 0.66, 0.16), step(-0.012, d) + step(length(q), 0.014)), -d * high); }
  }
  if (halo < 0.0) { return vec4f(select(vec3f(0.9, 0.62, 0.12), vec3f(0.6, 0.04, 0.03), rnd(k, 4.0) < 0.25) * mix(0.6, 1.0, ink(abs(halo) - 0.016 * high, 0.0012)), min(-halo, face)); }
  // Shoulders, waist and a hem that spreads on the ground.
  let wide = 0.125 + 0.05 * smoothstep(0.42, 0.0, t) + 0.018 * exp(-pow((t - 0.56) / 0.09, 2.0)) - 0.115 * pow(clamp((t - 0.68) / 0.13, 0.0, 1.0), 2.2) + 0.005 * sin(t * 70.0 + k.x * 9.0) * smoothstep(0.5, 0.1, t);
  let body = max(u - wide, max(0.022 - t, t - 0.81)) * high;
  if (body < 0.0) {
    let open = 0.024 + 0.06 * smoothstep(0.74, 0.1, t) + 0.012 * sin(t * 24.0 + k.y); let within = p.x + 0.02 - 0.07 * smoothstep(0.5, 0.2, t);
    let robe = abs(within) < open && t < 0.76; let border = abs(abs(within) - open); let c = potMetal(0.38 + 0.58 * fract(rnd(k, 5.0) + select(0.0, 0.41, robe)), rnd(k, 6.0));
    // Folds hang straight in the robe, and swing across from the raised arm in the mantle.
    let s = select(p.x * 46.0 - side * 3.0 * t + 9.0 * p.x * smoothstep(0.65, 0.0, t) + 13.0 * pow(abs(t - 0.56), 1.4) * sign(p.x), within * 62.0 + 0.5 * sin(t * 13.0 + k.x), robe);
    let f = abs(fract(s) - 0.5) * 2.0; let shade = 0.5 + 0.5 * smoothstep(0.0, 0.75, f); let line = smoothstep(0.05, 0.14, f);
    if (!robe && border < 0.013 && t < 0.77) { return vec4f(vec3f(0.9, 0.66, 0.16) * mix(0.35, 1.0, ink((fract(t * 60.0) - 0.5) * 0.016 * high, 0.0016)), min(-body, abs(border - 0.013) * high)); }
    return vec4f(c * shade * mix(0.3, 1.0, line), min(-body, select(9.0, border * high, robe)));
  }
  return vec4f(0.0, 0.0, 0.0, min(body, halo));
}
/** Early medieval window: roundels with small scenes on deep blue, a red trellis between, leafy borders. */
fn medallions(p: vec2f, inside: f32, light: f32) -> vec3f {
  let lead = 0.0042; let grain = 0.8 + 0.35 * noise(vec3f(p * 30.0, light)); let border = 0.115;
  if (-inside < border) {
    let y = p.y / 0.15; let t = (-inside) / border; let q = vec2f(t - 0.5, fract(y) - 0.5); let r = length(q * vec2f(0.75, 1.0));
    if (t < 0.12 || t > 0.88) { return vec3f(0.86, 0.84, 0.7) * grain * leadLine(min(abs(t - 0.12), abs(t - 0.88)) * border, lead); }
    let leaf = r - 0.27 - 0.07 * cos(atan2(q.y, q.x) * 4.0);
    var c = select(vec3f(0.03, 0.09, 0.5), vec3f(0.55, 0.02, 0.02), fract(floor(y) * 0.5) < 0.25);
    if (leaf < 0.0) { c = select(vec3f(0.85, 0.6, 0.14), vec3f(0.14, 0.42, 0.13), fract(floor(y) / 3.0) < 0.34); }
    return c * grain * leadLine(min(abs(leaf) * 0.13, (0.5 - abs(fract(y) - 0.5)) * 0.15), lead);
  }
  let every = 1.42; let k = floor(p.y / every); let m = vec2f(p.x, p.y - (k + 0.5) * every); let id = vec2f(k, light * 7.0 + 1.0);
  let square = fract(k * 0.5) > 0.25; // roundels take turns with quatrefoils
  let R = 0.62;
  let shape = select(length(m) - R, min(length(abs(m) - vec2f(0.27, 0.0)) - 0.35, length(abs(m) - vec2f(0.0, 0.27)) - 0.35), square);
  if (shape > 0.0) {
    let g = vec2f(p.x + p.y, p.x - p.y) / 0.21; let f = abs(fract(g) - 0.5); let bar = 0.5 - max(f.x, f.y);
    let dot_ = length(fract(g) - 0.5) - 0.1;
    let red = D.sub.w > 0.5;
    var c = mix(vec3f(0.02, 0.07, 0.46), vec3f(0.07, 0.2, 0.66), rnd(floor(g), 3.0));
    if (red) { c = mix(vec3f(0.42, 0.012, 0.012), vec3f(0.66, 0.05, 0.03), rnd(floor(g), 3.0)); }
    if (bar < 0.045) { c = select(vec3f(0.55, 0.02, 0.02), vec3f(0.04, 0.12, 0.55), red); } // thin, or the red and blue mix to purple from afar
    if (dot_ < 0.0) { c = vec3f(0.85, 0.8, 0.6); }
    return c * grain * leadLine(min(min(abs(bar - 0.045) * 0.15, abs(dot_) * 0.15), shape), lead);
  }
  return roundel(p, m, shape, id, grain, 1.0);
}
/** What fills a shape round m = 0, a little over a metre across: a beaded border, a red one, and a scene. `size` is how large it will be, so that lead stays as wide as lead is. */
fn roundel(p: vec2f, m: vec2f, shape: f32, id: vec2f, grain: f32, size: f32) -> vec3f {
  let lead = 0.0042 / size;
  if (shape > -0.03) { return vec3f(0.88, 0.86, 0.72) * grain * smoothstep(0.004, 0.006, length(vec2f(fract(atan2(m.y, m.x) * 22.0) * 0.028 - 0.014, shape + 0.015))) * leadLine(min(-shape, shape + 0.03), lead * 0.7); }
  if (shape > -0.075) { return vec3f(0.6, 0.02, 0.02) * grain * leadLine(min(-shape - 0.03, shape + 0.075), lead); }
  // The scene: two to four people, on a strip of ground, against blue.
  var c = mix(vec3f(0.025, 0.08, 0.5), vec3f(0.08, 0.24, 0.7), noise(vec3f(p * 9.0, 7.0))); var edge = shape + 0.075; edge = -edge;
  let ground = -0.33;
  if (m.y < ground) { c = select(vec3f(0.12, 0.38, 0.12), vec3f(0.8, 0.55, 0.14), m.y < ground - 0.09); edge = min(edge, min(abs(m.y - ground), abs(m.y - ground + 0.09))); }
  let n = 2.0 + floor(rnd(id, 8.0) * 2.99);
  for (var i = 0.0; i < n; i += 1.0) {
    let who = id + vec2f(i * 13.0, i * 5.0 + 2.0);
    let x = (i - (n - 1.0) * 0.5) * 0.72 / n + (rnd(who, 9.0) - 0.5) * 0.05;
    let high = 0.6 + 0.16 * rnd(who, 10.0) - 0.05 * n * abs(i - (n - 1.0) * 0.5) * 0.6;
    let f = figure(vec2f(m.x - x, m.y - ground + 0.03), high, who);
    if (any(f.rgb > vec3f(0.0))) { c = f.rgb; edge = min(f.w, -(shape + 0.075)); } else { edge = min(edge, f.w); }
  }
  // Bigger areas are made of several pieces.
  let cell = abs(fract(vec2f(m.x * 3.1 + 0.3 * sin(m.y * 9.0), m.y * 2.7)) - 0.5);
  if (c.b > c.r * 2.0 && m.y > ground) { edge = min(edge, (0.5 - max(cell.x, cell.y)) * 0.34); }
  return c * grain * leadLine(edge, lead);
}
/** One opening of a round window: `d` from its nearest stone, q from its middle, r the radius that fits in it. Large ones hold scenes, and small ones flowers. */
fn opening(p: vec2f, q: vec2f, d: f32, r: f32, code: f32) -> vec3f {
  let grain = 0.8 + 0.35 * noise(vec3f(p * 30.0, code)); let odd = fract(code * 0.5) > 0.25; let lead = 0.0042; let id = vec2f(code, 3.0); let a = atan2(q.y, q.x); let l = length(q);
  let blue = mix(vec3f(0.025, 0.08, 0.5), vec3f(0.08, 0.24, 0.7), noise(vec3f(p * 7.0, 3.0))); let red = mix(vec3f(0.44, 0.012, 0.012), vec3f(0.68, 0.05, 0.03), noise(vec3f(p * 7.0, 4.0))); let gold = vec3f(0.9, 0.66, 0.16); let white = vec3f(0.86, 0.84, 0.7);
  let ground = select(blue, red, odd); let other = select(red, blue, odd);
  if (r < 0.085) { return select(select(ground, white * 0.8, rnd(id, 2.0) > 0.7), gold, l < r * 0.35) * grain * leadLine(abs(l - r * 0.35), 0.002); }
  // Beads of white against the stone, then a strip of colour cut into short lengths.
  let bead = min(0.026, r * 0.16); if (d < bead) { return white * grain * mix(0.25, 1.0, smoothstep(0.3, 0.42, length(vec2f(fract((p.x + p.y * 1.3) / 0.03) - 0.5, d / bead - 0.5)))) * leadLine(bead - d, 0.002); }
  let strip = bead + min(0.055, r * 0.2); if (d < strip && r > 0.13) { let k = a * max(l, 0.05) / 0.11; let c = i32(floor(k)) & 3; let edge = 0.5 - abs(fract(k) - 0.5); return select(select(other, gold, c == 1), white, c == 3) * grain * leadLine(min(edge * 0.11, strip - d), lead * 0.8); }
  let w = r - strip;
  if (r > 0.27) {
    // One scene, or four in the largest.
    let four = r > 0.62; let R = select(w * 0.97, w * 0.43, four); let o = select(q, abs(q) - vec2f(w * 0.47), four); let m = select(q, q - sign(q) * w * 0.47, four); let k = 0.62 / R; let shape = length(o) - R; let which = id + select(vec2f(0.0), vec2f(17.0, 29.0) * step(vec2f(0.0), q) + 1.0, four);
    if (shape < 0.0) { return roundel(m * k, m * k, shape * k, which, grain, 1.0 / k); }
    // Between scene and border, leaves on the ground colour.
    // Lozenges on edge, every other one with a leaf in it, and a thin line of the other colour along the leads between.
    let g = vec2f(p.x + p.y, p.x - p.y) / 0.19; let f = fract(g) - 0.5; let e = 0.5 - max(abs(f.x), abs(f.y)); let v = vec2f(f.x + f.y, f.x - f.y); let k2 = floor(g); let leafy = ((i32(k2.x) + i32(k2.y)) & 1) == 0; let leaf = min(min(length(v * vec2f(1.6, 1.0) - vec2f(0.0, 0.12)) - 0.13, length(vec2f(abs(v.x), v.y) * vec2f(1.0, 1.5) - vec2f(0.16, -0.02)) - 0.1), max(abs(v.x) - 0.02, abs(v.y + 0.18) - 0.14));
    var c = ground * (0.8 + 0.4 * rnd(k2, 9.0)); var lines = 9.0; if (leafy) { lines = abs(leaf) * 0.13; if (leaf < 0.0) { c = select(vec3f(0.2, 0.46, 0.16), select(gold, white, rnd(k2, 5.0) < 0.5), rnd(k2, 6.0) < 0.4); } } if (e < 0.05) { c = other; }
    return c * grain * leadLine(min(min(lines, shape), min(abs(e - 0.05) * 0.13, d - strip)), lead * 0.7);
  }
  // A flower on the ground colour, its petals and heart in other glass.
  let n = 4.0 + 2.0 * floor(rnd(id, 7.0) * 2.99); let petal = w * (0.68 + 0.22 * cos(a * n)); let heart = w * 0.24; let vein = abs(fract(a * n / 6.2832 + 0.5) - 0.5) * l;
  var c = ground; if (l < petal) { c = select(select(white, gold, odd), other, rnd(id, 8.0) < 0.3) * mix(0.45, 1.0, ink(vein, 0.0012)); } if (l < heart) { c = select(gold, white, odd); }
  return c * grain * leadLine(min(min(abs(l - petal) * 0.8, abs(l - heart)), select(9.0, (0.5 - abs(fract(a * n / 6.2832) - 0.5)) * l * 6.2832 / n, l > petal)), lead * 0.8);
}
/** A round window, with a row of lights below it. */
fn rose(p: vec2f) -> vec3f {
  let R = D.eye.y; let o = vec2f(p.x, p.y - D.eye.x); let broken = D.sub.z > 3.5;
  if (length(o) < R) {
    let n = i32(textureDimensions(openings).x); let g = (o / R * 0.5 + 0.5) * f32(n) - 0.5; let i = vec2i(floor(g)); let f = g - floor(g); var d = 0.0; var here = vec4f(0.0, 0.0, 0.0, -1.0); var top = 0.0;
    for (var k = 0; k < 4; k++) { let e = vec2i(k & 1, k >> 1); let t = textureLoad(openings, clamp(i + e, vec2i(0), vec2i(n - 1)), 0); let w = select(1.0 - f.x, f.x, e.x == 1) * select(1.0 - f.y, f.y, e.y == 1); d += t.x * w; if (t.w >= 0.0 && w >= top) { here = t; top = w; } }
    if (d <= 0.0 || here.w < 0.0) { return vec3f(0.0); }
    let r = fract(here.w) * 4.0;
    if (broken) { return mosaic(p) * leadLine(d, 0.004); }
    return opening(p, o - here.yz, d, r, floor(here.w)) * leadLine(d, 0.003);
  }
  for (var i = 0.0; i < D.sub.x; i += 1.0) {
    let q = vec2f(p.x - (i - (D.sub.x - 1.0) * 0.5) * D.sub.y, p.y); let d = pointed(q, D.arch.x, D.arch.y, D.arch.z, D.arch.w); if (d >= 0.0) { continue; }
    if (broken && rnd(vec2f(i, 2.0), 31.0) < 0.6) { return mosaic(p) * leadLine(-d, 0.004); }
    if (fract(D.sub.z * 0.5) > 0.25) { return grisaille(q, d, vec2f(i, 0.0)); }
    let k = 0.76 / D.arch.x; return medallions((q - vec2f(0.0, D.arch.w)) * k, d * k, i);
  }
  return vec3f(0.0);
}
/** A new window: weather coming in over the sea, in large pieces drawn out along the wind. No figures, and no lead but what holds it. */
fn weather(p: vec2f) -> vec3f {
  let k = D.eye.z;
  let w = vec2f(noise(vec3f(p * 0.9 + 3.0, k)), noise(vec3f(p * 0.9 + 11.0, k))) - 0.5;
  let flow = p + w * 1.3 + 0.16 * (vec2f(noise(vec3f(p * 3.1, k + 5.0)), noise(vec3f(p * 3.1, k + 9.0))) - 0.5);
  let a = 0.42 + 0.3 * (rnd(vec2f(1.0, 2.0), 3.0) - 0.5); let s = turnBy(flow, a) * vec2f(3.0, 10.5) + 50.0;
  let i = floor(s); var near = 9.0; var id = vec2f(0.0); var at = vec2f(0.0);
  for (var j = 0; j < 9; j++) { let c = i + vec2f(f32(j % 3), f32(j / 3)) - 1.0; let q = c + 0.1 + 0.8 * vec2f(rnd(c, 1.0), rnd(c, 2.0)); let d = length(s - q); if (d < near) { near = d; id = c; at = q; } }
  var edge = 9.0;
  for (var j = 0; j < 25; j++) { let c = id + vec2f(f32(j % 5), f32(j / 5)) - 2.0; if (all(c == id)) { continue; } let q = c + 0.1 + 0.8 * vec2f(rnd(c, 1.0), rnd(c, 2.0)); let g = normalize(q - at); edge = min(edge, dot(0.5 * (at + q) - s, g) / length(g * vec2f(3.0, 10.5))); }
  // Dark sea at the foot, a band of light breaking through, and heavy blue over it.
  let h = (p.y - D.arch.w) / (D.rect.z - D.arch.w) + 0.34 * w.y + 0.16 * (rnd(id, 5.0) - 0.5);
  var c = mix(vec3f(0.006, 0.05, 0.12), vec3f(0.02, 0.24, 0.42), smoothstep(-0.05, 0.28, h));
  c = mix(c, vec3f(0.35, 0.72, 0.74), smoothstep(0.24, 0.4, h)); c = mix(c, vec3f(0.95, 0.88, 0.62), smoothstep(0.38, 0.5, h));
  c = mix(c, vec3f(0.96, 0.52, 0.1), smoothstep(0.5, 0.58, h) * (0.4 + 0.6 * rnd(id, 6.0))); c = mix(c, vec3f(0.1, 0.24, 0.72), smoothstep(0.58, 0.7, h)); c = mix(c, vec3f(0.018, 0.035, 0.3), smoothstep(0.68, 1.0, h));
  if (rnd(id, 7.0) > 0.93) { c = mix(vec3f(0.75, 0.05, 0.03), vec3f(0.96, 0.8, 0.4), step(0.5, rnd(id, 8.0))); }
  // Acid has eaten the flashed colour back in streaks along the wind.
  let etched = smoothstep(0.55, 0.8, noise(vec3f(s * vec2f(1.6, 7.0), 3.0)) * 0.7 + 0.3 * noise(vec3f(s * vec2f(5.0, 21.0), 8.0)));
  return mix(c * (0.8 + 0.35 * rnd(id, 9.0)), vec3f(0.75, 0.85, 0.88), etched * 0.35) * leadLine(edge, 0.0035);
}
/** A saint under a canopy, in a panel `half` wide each way from the middle and `high` tall. `pale` glass is mostly silvery white with yellow stain; before that it was all colour. */
fn niche(q: vec2f, half: f32, high: f32, id: vec2f, red: bool, pale: bool) -> vec3f {
  let lead = 0.0036; let grain = 0.84 + 0.28 * noise(vec3f(q * 35.0, id.y)); let white = mix(vec3f(0.44, 0.5, 0.45), vec3f(0.56, 0.56, 0.45), rnd(floor(q * 9.0), 3.0)) * (0.75 + 0.4 * noise(vec3f(q * 11.0, id.x))); let gold = vec3f(0.92, 0.7, 0.2);
  let ground = select(mix(vec3f(0.03, 0.09, 0.5), vec3f(0.08, 0.22, 0.68), rnd(floor(q * 7.0), 4.0)), mix(vec3f(0.42, 0.012, 0.012), vec3f(0.64, 0.05, 0.03), rnd(floor(q * 7.0), 4.0)), red);
  let edge = half - abs(q.x); let t = q.y / high;
  // Side shafts.
  let shaft = min(half * 0.17, 0.055);
  if (edge < shaft) { let y = q.y / 0.21; return select(gold, white, pale) * grain * (0.72 + 0.28 * step(0.25, fract(y))) * leadLine(min(edge, shaft - edge), lead * 0.6) * leadLine(abs(fract(y) - 0.5) * 0.21, 0.002); }
  let w = half - shaft; let x = abs(q.x);
  // A stepped gable, with a pinnacle over it.
  let spring = high * 0.6; let arch = q.y - spring - sqrt(max(0.0, 1.0 - (x / w) * (x / w))) * w * 0.75; let gable = q.y - (high * 0.93 - x / w * high * 0.17);
  if (arch > 0.0 && pale) {
    // A tabernacle: a tall turret between two shorter ones, each with a gable, crockets, a finial, and rows of tiny windows.
    let y0 = spring; let room = high * 0.985 - y0; let middle = x < w * 0.44; let mid = select(w * 0.72, 0.0, middle); let u = abs(x - mid); let wide = select(w * 0.19, w * 0.36, middle); let top = y0 + room * select(0.66, 0.78, middle); let peak = wide * 1.7;
    let slope = q.y - top + (u / wide) * peak * 0.75; let turret = max(u - wide, slope); let beads = length(vec2f(u - wide * clamp((top - q.y) / (peak * 0.75), 0.0, 1.0) - 0.008, (fract((q.y - top) / 0.055) - 0.5) * 0.055)) - 0.013;
    if (turret < 0.0) {
      if (min(-slope, 9.0) < 0.03) { return gold * grain * leadLine(-turret, lead * 0.7); }
      let c = u - wide * 0.5 * step(wide * 0.12, u); let cell = wide * 1.5; let v = fract((q.y - y0) / cell) * cell; let lancet = max(abs(c) - wide * 0.26, max(cell * 0.16 - v, v - cell * 0.82 + abs(c) * 1.5));
      if (slope < -peak * 0.5 && lancet < 0.0) { return mix(gold * 0.8, vec3f(0.06, 0.06, 0.05), step(0.35, rnd(floor(vec2f(q.y / cell, x / wide)), 9.0)) * 0.75) * grain * leadLine(-lancet, 0.0022); }
      return white * grain * leadLine(-turret, lead) * ink(min(v, cell - v) - 0.006, 0.0014) * ink(lancet - 0.012, 0.0011);
    }
    if (beads < 0.0 && q.y < top && q.y > top - peak * 0.75) { return gold * grain * leadLine(-beads, 0.002); }
    let finial = min(length(vec2f(u, q.y - top - 0.05) * vec2f(1.0, 0.75)) - 0.02, max(u - 0.007, max(top - 0.05 - q.y, q.y - top - 0.05)));
    if (finial < 0.0) { return gold * grain * leadLine(-finial, 0.002); }
    return ground * grain * mix(1.0, painted(q, 0.5, id), 0.5) * leadLine(min(min(turret, arch), high - q.y), lead);
  }
  if (arch > 0.0 && gable < 0.0) {
    let rib_ = min(abs(gable), abs(arch)); let eyes = length(vec2f(q.x, q.y - spring - w * 0.75 - (high * 0.93 - spring - w * 0.75) * 0.32)) - w * 0.17;
    var c = select(select(vec3f(0.12, 0.36, 0.12), vec3f(0.55, 0.03, 0.03), red), white, pale); if (rib_ < 0.026) { c = gold; } if (eyes < 0.0) { c = select(ground, gold, pale); }
    return c * grain * leadLine(min(abs(rib_ - 0.026), abs(eyes)), lead) * mix(1.0, ink(fract(x / 0.03) * 0.03 - 0.015, 0.0012), select(0.0, 0.7, pale && rib_ >= 0.026));
  }
  if (gable >= 0.0) {
    let spire = x - w * 0.12 * clamp((high - q.y) / (high * 0.2), 0.0, 1.0); let side = abs(x - w * 0.8) - w * 0.1;
    if (spire < 0.0) { return gold * grain * leadLine(-spire, lead); }
    if (side < 0.0) { return select(gold, white, pale) * grain * leadLine(-side, lead) * ink(fract(q.y / 0.05) * 0.05 - 0.025, 0.0012); }
    return select(ground, white * 0.85, pale) * grain * painted(q, 0.5, id) * leadLine(min(min(spire, side), gable), lead);
  }
  if (t < 0.09) { let k = vec2f(q.x, q.y) / 0.075; let f = abs(fract(k) - 0.5); return select(select(vec3f(0.12, 0.36, 0.13), gold, (i32(floor(k.x)) + i32(floor(k.y))) % 2 == 0), white, pale) * grain * leadLine((0.5 - max(f.x, f.y)) * 0.075, lead * 0.6); }
  let f = saint(vec2f(q.x, q.y - high * 0.085), min(high * 0.6, w * 4.6), id);
  if (any(f.rgb > vec3f(0.0))) { let c = select(f.rgb, mix(f.rgb, white * max(f.r, max(f.g, f.b)) * 1.15, 0.45), pale); return c * grain * leadLine(f.w, lead); }
  return ground * grain * mix(1.0, painted(q, 0.5, id), 0.5) * leadLine(min(f.w, min(abs(arch), min(abs(t - 0.09) * high, w - x))), lead);
}
/** Above the lights: small panes round roundels, in all the colours. */
fn tracery(p: vec2f) -> vec3f {
  let size = D.sub.y * 0.5; let g = p / size; let id = floor(g); let f = (fract(g) - 0.5) * size; let r = length(f); let petal = size * (0.27 + 0.08 * cos(atan2(f.y, f.x) * 4.0)); let grain = 0.8 + 0.3 * noise(vec3f(p * 40.0, 3.0));
  let red = (i32(id.x) + i32(id.y)) % 2 == 0; let deep = select(vec3f(0.05, 0.14, 0.6), vec3f(0.56, 0.03, 0.03), red);
  if (r < size * 0.1) { return vec3f(0.92, 0.7, 0.2) * grain * leadLine(size * 0.1 - r, 0.003); }
  if (r < petal) { return mix(vec3f(0.8, 0.83, 0.7), deep, 0.25 + 0.5 * D.eye.w * step(0.5, rnd(id, 5.0))) * grain * leadLine(min(petal - r, r - size * 0.1), 0.003); }
  return deep * grain * leadLine(min(r - petal, (0.5 - max(abs(fract(g.x) - 0.5), abs(fract(g.y) - 0.5))) * size), 0.003);
}
/** Windows of any number of lights. */
fn lights(p: vec2f) -> vec3f {
  let n = D.sub.x; let i = clamp(floor(p.x / D.sub.y + n * 0.5), 0.0, n - 1.0); let q = vec2f(p.x - (i - (n - 1.0) * 0.5) * D.sub.y, p.y - D.arch.w); let half = D.arch.y; let k = D.rect.w; let red0 = D.sub.w > 0.5;
  if (k > 9.5 && k < 10.5) { return medallions(q * (0.76 / half), (abs(q.x) - half) * (0.76 / half), i); }
  if (k > 10.5) { return grisaille(q, abs(q.x) - half, vec2f(i, 0.0)); }
  if (p.y > D.arch.z - half * 0.2) { return tracery(p); }
  let tall = D.arch.z - half * 0.2 - D.arch.w;
  if (k > 6.5) {
    // Tiers of saints, filling the window.
    // Each tier starts at a bar of stone, or halfway between two that are far apart.
    let b1 = select(0.0, D.sub.z - D.arch.w + 0.1, D.sub.z > 0.0); let b2 = select(0.0, D.eye.x - D.arch.w + 0.1, D.eye.x > 0.0);
    var lo = 0.0; var hi = tall; var t = 0.0; if (b1 > 0.0) { if (q.y >= b1) { lo = b1; t = 2.0; } else { hi = b1; } } if (b2 > 0.0) { if (q.y >= b2) { lo = b2; t = 4.0; } else { hi = min(hi, b2); } }
    let parts = max(1.0, round((hi - lo) / (half * 9.0))); let high = (hi - lo) / parts; let k_ = floor((q.y - lo) / high); t += k_;
    return niche(vec2f(q.x, q.y - lo - k_ * high), half, high, vec2f(i + 3.0, t * 5.0 + 1.0), (i32(i) + i32(t)) % 2 == select(1, 0, red0), true);
  }
  // Bands of saints in strong colour, with pale patterned glass between to let in the day.
  let tiers = max(1.0, round(tall / 3.3)); let every = tall / tiers; let t = floor(q.y / every); let y = q.y - t * every; let high = min(every * 0.68, half * 8.0);
  if (y > every * 0.14 && y < every * 0.14 + high) { return niche(vec2f(q.x, y - every * 0.14), half, high, vec2f(i + 2.0, t * 5.0 + 2.0), (i32(i) + i32(t)) % 2 == select(1, 0, red0), false); }
  return grisaille(q, abs(q.x) - half, vec2f(i, 0.0)) * leadLine(min(abs(y - every * 0.14), abs(y - every * 0.14 - high)), 0.004);
}
/**
 * "Stella Maris", a modern window for a Lady chapel: one star over dark water. The glass is cut in rings round the star, each ring in pieces that grow with it,
 * from white at the middle through every blue there is. A pale shape like an almond stands under the star, which may be a figure or only its light, and a path of light comes over the waves.
 */
fn star(p: vec2f) -> vec3f {
  let high = D.rect.z - D.rect.y; let seed = D.eye.z; let at = vec2f((fract(seed * 7.31) - 0.5) * 0.5 * D.rect.x, D.rect.y + high * (0.66 + 0.07 * fract(seed * 3.7)));
  let points = 7.0 + floor(fract(seed * 5.3) * 6.0); let turn = seed * 1.7;
  // The water: long waves, closer together the further away they are.
  let shore = D.rect.y + high * (0.2 + 0.05 * fract(seed * 2.9)) + 0.05 * sin(p.x * 1.3 + seed); let deep = shore - p.y;
  if (deep > 0.0) {
    let wave = 0.045 * sin(p.x * 2.1 + seed + deep * 3.0) + 0.02 * sin(p.x * 5.3 - deep * 7.0); let t = sqrt(max(deep + wave, 0.0) / high) * 15.0; let row = floor(t); let r0 = rnd(vec2f(row, 3.0), 41.0);
    let long = 0.22 + 0.035 * row + 0.16 * r0; let u = (p.x + 0.12 * sin(p.y * 6.0 + row)) / long + r0 * 9.0; let k = vec2f(floor(u), row); let r = rnd(k, 42.0); let q = rnd(k, 43.0);
    let lead = min(min(fract(t), 1.0 - fract(t)) * 0.1333 * sqrt(max(deep, 0.02) * high), min(fract(u), 1.0 - fract(u)) * long);
    let path = exp(-pow((k.x + 0.5 - r0 * 9.0) * long - at.x, 2.0) / (0.012 + 0.05 * deep)); var w = mix(vec3f(0.004, 0.02, 0.1), vec3f(0.01, 0.13, 0.26), r); w = mix(w, vec3f(0.03, 0.26, 0.24), step(0.8, q));
    if (rnd(k, 44.0) < path * 0.75) { w = mix(vec3f(0.3, 0.5, 0.66), vec3f(0.8, 0.68, 0.4), q); }
    return w * leadLine(lead, 0.0045) * (0.8 + 0.35 * noise(vec3f(p * 11.0, seed)));
  }
  // The sky: rings round the star, out of true like rings in a tree.
  let v = p - at; let a = atan2(v.x, v.y); let r = length(v); let bent = r * (1.0 + 0.05 * sin(a * 3.0 + seed) + 0.03 * sin(a * 5.0 - seed * 2.0)); let step_ = 0.22; let ring = floor(pow(bent / step_, 0.86)); let inner = pow(ring, 1.0 / 0.86) * step_; let outer = pow(ring + 1.0, 1.0 / 0.86) * step_;
  let cuts = max(points, floor(outer * 6.283 / (0.3 + 0.035 * ring))); let off = rnd(vec2f(ring, 1.0), 45.0); let u = (a / 6.283 + 0.5) * cuts + off; let i = floor(u) % cuts; let id = vec2f(i, ring); let h = rnd(id, 46.0); let g = rnd(id, 47.0);
  var lead = min(min(bent - inner, outer - bent), min(fract(u), 1.0 - fract(u)) * 6.283 * r / cuts);
  let mid = (inner + outer) * 0.5; let am = ((i + 0.5 - off) / cuts - 0.5) * 6.283; let far = clamp(mid / (high * 0.62), 0.0, 1.0);
  // Judged piece by piece, as a glazier would, so that each piece has one colour.
  var c = mix(mix(vec3f(0.42, 0.62, 0.86), vec3f(0.05, 0.22, 0.74), smoothstep(0.05, 0.4, far)), vec3f(0.008, 0.03, 0.26), smoothstep(0.3, 1.0, far)); c *= 0.7 + 0.65 * h; c = mix(c, vec3f(0.2, 0.08, 0.42), 0.5 * step(0.87, g) * far); c = mix(c, vec3f(0.55, 0.7, 0.8), step(0.965, h) * 0.6);
  let place = at + vec2f(sin(am), cos(am)) * mid; let low = shore; let tall = (at.y - low) * 0.5; let e = vec2f((place.x - at.x * 0.8) / (0.21 * tall * 1.45), (place.y - low - tall * 0.92) / (tall * 0.92)); let form = abs(e.x) + e.y * e.y;
  if (form < 1.0) { c = mix(mix(vec3f(0.5, 0.66, 0.86), vec3f(0.84, 0.86, 0.84), h), vec3f(0.3, 0.5, 0.84), smoothstep(0.35, 1.0, form) * 0.8); }
  // Its rays, cut across the rings.
  let s = (a + turn) / 6.283 * points; let n = floor(s + 0.5); let long = high * (0.17 + 0.2 * rnd(vec2f((n + points) % points, 9.0), 48.0)); let half = 0.07 * (1.0 - r / long) + 0.004; let across = abs(sin((s - n) * 6.283 / points)) * r;
  if (r < long && cos((s - n) * 6.283 / points) > 0.0 && r > 0.1) { let edge = across - half; if (edge < 0.0) { c = mix(vec3f(0.94, 0.86, 0.6), vec3f(0.86, 0.56, 0.1), clamp(r / long + 0.2 * (h - 0.5), 0.0, 1.0)); lead = min(lead, -edge); } else { lead = min(lead, edge); } }
  if (r < 0.2) { c = vec3f(0.95, 0.93, 0.84); lead = abs(r - 0.2); }
  return c * leadLine(lead, 0.0045) * (0.82 + 0.3 * noise(vec3f(p * 13.0, seed)));
}
@fragment fn fs(in: Out) -> @location(0) vec4f {
  let p = vec2f((in.uv.x * 2.0 - 1.0) * D.rect.x, mix(D.rect.z, D.rect.y, in.uv.y));
  var c = vec3f(0.0);
  if (D.rect.w > 12.5) { c = star(p); } else if (D.rect.w > 11.5) { c = rose(p); } else if (D.rect.w > 5.5) {
    if (D.rect.w > 7.5 && D.rect.w < 8.5) { c = mosaic(p); } else if (D.rect.w > 8.5 && D.rect.w < 9.5) { c = weather(p); } else { c = lights(p); }
  } else if (D.rect.w > 0.5 && D.rect.w < 2.5) {
    for (var i = 0.0; i < D.sub.x; i += 1.0) {
      let q = vec2f(p.x - (i - (D.sub.x - 1.0) * 0.5) * D.sub.y, p.y);
      let d = pointed(q, D.arch.x, D.arch.y, D.arch.z + select(0.0, D.sub.z, i == 1.0 && D.sub.x > 2.5), D.arch.w);
      if (d < 0.0) { if (D.rect.w > 1.5) { c = medallions(q, d, i); } else { c = grisaille(q, d, vec2f(i, 0.0)); } }
    }
  } else {
    let d = pointed(p, D.arch.x, D.arch.y, D.arch.z, D.arch.w);
    let one = abs(pointed(vec2f(abs(p.x) - D.arch.x * 0.5, p.y), D.sub.x, D.sub.y, D.sub.z, D.arch.w));
    let bars = min(one, abs(length(vec2f(p.x, p.y - D.eye.x)) - D.eye.y));
    let mullion = select(9.0, abs(p.x), p.y < D.sub.z);
    if (d < 0.0) {
      let side = select(-1.0, 1.0, p.x > 0.0); let q = vec2f(p.x - side * D.arch.x * 0.5, p.y);
      let light = pointed(q, D.sub.x, D.sub.y, D.sub.z, D.arch.w); let circle = length(vec2f(p.x, p.y - D.eye.x)) - D.eye.y;
      if (D.rect.w > 4.5) {
        c = grisaille(q - vec2f(0.0, D.arch.w), select(-9.0, light, light < 0.0), vec2f(side, 0.0));
        if (circle < 0.0) { let o = vec2f(p.x, p.y - D.eye.x); let r = length(o) / D.eye.y; let petal = 0.62 + 0.2 * cos(atan2(o.y, o.x) * 6.0);
          c = select(vec3f(0.05, 0.15, 0.6), select(vec3f(0.62, 0.03, 0.03), vec3f(0.88, 0.7, 0.22), r < 0.2), r < petal) * leadLine(min(abs(r - petal), abs(r - 0.2)) * D.eye.y, 0.0035) * (0.75 + 0.4 * noise(vec3f(o * 40.0, 1.0))); }
      } else if (D.rect.w > 3.5) {
        c = mosaic(p);
        if (light < 0.0) { c = medallions((q - vec2f(0.0, D.arch.w)) * 1.42, light * 1.42, side + 3.0); }
      } else if (D.rect.w > 2.5) { c = weather(p); } else { c = mosaic(p); }
      c *= smoothstep(0.03, 0.034, bars) * smoothstep(0.03, 0.034, mullion);
    }
  }
  // Iron bars that hold the panels.
  c *= smoothstep(0.007, 0.009, abs(fract(p.y / 0.56) - 0.5) * 0.56);
  return vec4f(c, 1.0);
}

@group(0) @binding(1) var above: texture_2d<f32>;
@group(0) @binding(2) var soft: sampler;
@fragment fn shrink(in: Out) -> @location(0) vec4f { return textureSampleLevel(above, soft, in.uv, 0.0); }
