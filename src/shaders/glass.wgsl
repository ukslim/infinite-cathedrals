// Paints the windows, once, into textures: what fraction of each colour gets through. Black where there is lead, iron or stone.
struct Design {
  rect: vec4f,        // half-width, bottom, top, what is drawn: 0 mosaic, 1 clerestory, 2 great windows, 3 weather, 4 medallions, 5 grisaille
  arch: vec4f,        // half-width, radius, springing, sill
  sub: vec4f,         // the same for each light under it (aisle), or: number of lights, gap, extra height of the middle one, 1 for a red ground (great windows)
  eye: vec4f,         // height and radius of the circle; seed; how much colour
}
@group(0) @binding(0) var<uniform> D: Design;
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
  return colour * leadLine(min(edge, r - 0.105), 0.0028) * (0.88 + 0.2 * noise(vec3f(p * 40.0, 5.0)));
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
    let c = potMetal(0.3 + 0.66 * rnd(k + step(0.0, mantle), 5.0), rnd(k, 6.0));
    return vec4f(c * mix(0.45, 1.0, fold), min(-body, abs(mantle)));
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
@fragment fn fs(in: Out) -> @location(0) vec4f {
  let p = vec2f((in.uv.x * 2.0 - 1.0) * D.rect.x, mix(D.rect.z, D.rect.y, in.uv.y));
  var c = vec3f(0.0);
  if (D.rect.w > 0.5 && D.rect.w < 2.5) {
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
