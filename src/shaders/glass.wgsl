// Paints the windows, once, into textures: what fraction of each colour gets through. Black where there is lead, iron or stone.
struct Design {
  rect: vec4f,        // half-width, bottom, top, what is drawn: see `DRAW` in windows.ts
  arch: vec4f,        // half-width, radius, springing, sill
  sub: vec4f,         // the same for each light under it (aisle), or: number of lights, gap, extra height of the middle one, 1 for a red ground (great windows)
  eye: vec4f,         // height and radius of the circle; seed; how much colour
  more: vec4f,        // when it was made: 0 about 1200, 1 about 1320, 2 about 1420, 3 by the Victorians; the saint or scene it begins with; how many saints have been drawn, 0 until they have; samples to a point, each way
  part: vec4f,        // the part of the picture that is wanted: where it starts, and its size, as fractions
  head: vec4f,        // for a window with stonework in its head: how high the map of that begins, how wide and high it is, and the top of the lights; otherwise 0
  arms: vec4f,        // of the four families: see `heraldry`
  // From 6 on, the stone in front hides whatever is outside the lights. Then arch is: half-width, half the width of a light, springing, sill;
  // and sub: number of lights, distance between them, height of the lowest bar across, 1 to start with a red ground. eye starts with the height of the second bar.
}
@group(0) @binding(0) var<uniform> D: Design;
@group(0) @binding(3) var openings: texture_2d<f32>; // see `cellsOf` in rose.ts, and `headMap` in openings.ts
/** Cartoons of saints, one to a layer, and after them those of the 40 stories, two to a layer: 28 for any window, and 12 of the saint of the place for a window of its own (`glass/cartoon.ts`). Last come the five layers of a tree of Jesse, if there is one (`glass/jesse.ts`). */
@group(0) @binding(4) var cartoons: texture_2d_array<f32>;
/** Distance to the nearest iron bar. Windows told in panels have theirs between the panels. */
var<private> iron: f32 = 9.0;
/** In a window with stonework in its head: how high above their foot the lights are still wide, or 0. */
var<private> straight: f32 = 0.0;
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
  let local = turnBy((s - at) * size, rnd(piece, 9.0) * 6.283);
  // Most pieces were part of somebody: a sleeve, a hand, now and then a whole face.
  var c = potMetal(rnd(piece, 7.0) * 0.86, rnd(piece, 8.0)); var drawing = 1.0;
  if (D.more.z > 0.5 && rnd(piece, 14.0) < 0.7) {
    let face = rnd(piece, 15.0) < 0.07; let from_ = select(vec2f(0.3 + 0.4 * rnd(piece, 16.0), 0.14 + 0.78 * rnd(piece, 17.0)), vec2f(0.5, 0.168), face);
    let d = cartoon(from_ + local * select(1.0, 1.7, face) * vec2f(1.0, -0.5), i32(rnd(piece, 18.0) * 0.999 * D.more.z), 0.0, 1.0, 1.0); drawing = drawn(d, 1.0);
    if (d.code == 1u) { c = vec3f(0.66, 0.5, 0.38); } else if (d.code == 2u) { c = vec3f(0.5, 0.3, 0.08); }
    if (d.code == 0u) { drawing = 1.0; } drawing *= smoothstep(0.001, 0.003, d.edge + 0.0006);
  } else { drawing = painted(local, rnd(piece, 11.0), vec2f(rnd(piece, 12.0), rnd(piece, 13.0))); }
  let streak = 0.84 + 0.32 * noise(vec3f(local.x * 55.0, local.y * 9.0, rnd(piece, 10.0) * 50.0));
  let seed = 1.0 - 0.25 * smoothstep(0.78, 0.9, noise(vec3f(local * 420.0, 4.0)));
  let old = 0.78 + 0.22 * smoothstep(0.0, 0.16, edge) ;
  return pow(c, vec3f(1.15)) * streak * seed * old * drawing * leadLine(edge * size, 0.0033);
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
/** What a cartoon says of one place: the glass (`GLASS` in cartoon.ts, 0 for what is behind everybody), how light, how much paint, and how many metres to the nearest lead. */
struct Drawn { code: u32, light: f32, line: f32, edge: f32 }
/** Looks in the part of a layer between `lo` and `hi`; `metre` is how many metres of window one point of the cartoon covers. */
fn cartoon(uv: vec2f, layer: i32, lo: f32, hi: f32, metre: f32) -> Drawn {
  let n = vec2f(textureDimensions(cartoons)); let q = clamp(vec2f(uv.x, mix(lo, hi, uv.y)), vec2f(0.5, lo * n.y + 0.5) / n, vec2f(n.x - 0.5, hi * n.y - 0.5) / n);
  let t = textureSampleLevel(cartoons, soft, q, layer, 0.0); let c = textureLoad(cartoons, vec2i(q * n), layer, 0);
  return Drawn(u32(c.r * 255.0 + 0.5), t.g, t.b, t.a * 31.9 * metre);
}
/** How much light the paint lets through. Early painters drew lines, and later ones shaded. */
fn drawn(d: Drawn, when: f32) -> f32 { let soft_ = smoothstep(0.32, 0.78, d.light); return mix(select(mix(0.6, 1.0, soft_), mix(0.24, 1.0, soft_), when > 0.5), 0.05, smoothstep(0.25, 0.75, d.line)); }
fn blueGlass(r: f32) -> vec3f { return mix(vec3f(0.016, 0.06, 0.46), vec3f(0.06, 0.2, 0.7), r); }
fn rubyGlass(r: f32) -> vec3f { return mix(vec3f(0.42, 0.010, 0.010), vec3f(0.66, 0.045, 0.025), r); }
/** Cloth that stands out from both blue and ruby, from among the dyes a glazier had. */
fn cloth(r: f32, when: f32) -> vec3f {
  if (when > 1.5 && when < 2.5 && r < 0.55) { return vec3f(0.66, 0.7, 0.6); }
  let k = fract(r * 5.999); let n = i32(r * 5.999);
  if (n == 0) { return vec3f(0.05, 0.3, 0.09) * (0.9 + 0.5 * k); } if (n == 1) { return vec3f(0.86, 0.55, 0.09); } if (n == 2) { return vec3f(0.34, 0.09, 0.26) * (0.9 + 0.5 * k); } if (n == 3) { return rubyGlass(k); } if (n == 4) { return blueGlass(k); }
  return vec3f(0.74, 0.76, 0.62);
}
/** The colour of a piece of a figure. */
fn stuff(code: u32, robe: vec3f, mantle: vec3f, id: vec2f, when: f32) -> vec3f {
  let late = when > 1.5 && when < 2.5; let stain = vec3f(0.9, 0.62, 0.12); let white = vec3f(0.74, 0.77, 0.66);
  switch (code) {
    case 1u: { return select(vec3f(0.74, 0.42, 0.26), select(vec3f(0.86, 0.53, 0.36), vec3f(0.78, 0.68, 0.53), late), when > 0.5); }
    case 2u: { return select(vec3f(0.42, 0.2, 0.05), stain * 0.85, late); } case 3u: { return robe; } case 4u: { return mantle; } case 5u, 17u: { return white; } case 6u, 11u: { return stain; }
    case 7u: { return select(vec3f(0.46, 0.22, 0.07), stain * 0.6, late); } case 8u: { return select(vec3f(0.42, 0.56, 0.68), white * 0.85, late); } case 9u, 13u: { return rubyGlass(0.7); } case 10u, 14u: { return vec3f(0.05, 0.28, 0.07); }
    case 15u: { return vec3f(0.88, 0.58, 0.08); } case 16u: { return vec3f(0.36, 0.09, 0.27); } case 18u: { return vec3f(0.03, 0.025, 0.03); } case 19u: { return vec3f(0.2, 0.42, 0.76); } default: { return blueGlass(0.4); }
  }
}
/** A saint on a pedestal, `high` metres tall, with the feet at y = 0. Gives the colour, or nothing outside the figure, and the distance to the nearest lead. */
fn saint(p: vec2f, high: f32, which: f32, id: vec2f, red: bool, when: f32) -> vec4f {
  if (D.more.z < 0.5) { return vec4f(0.0, 0.0, 0.0, 9.0); }
  let s = high / 1.78; var q = p / s; let side = select(-1.0, 1.0, rnd(id, 31.0) > 0.5);
  // Everybody leaned into a long curve about 1320.
  if (when > 0.5 && when < 1.5) { q.x -= side * 0.05 * sin(q.y * 3.3); } q.x *= side;
  let uv = vec2f((q.x + 0.49) / 0.98, 1.0 - (q.y + 0.03) / 1.96); var d = Drawn(0u, 1.0, 0.0, 9.0);
  if (all(uv > vec2f(0.0)) && all(uv < vec2f(1.0))) { d = cartoon(uv, i32(which) % i32(D.more.z), 0.0, 1.0, s * 0.001914); }
  if (d.code == 0u) {
    let r = length(q - vec2f(0.0, 1.6)) - 0.155; if (r > 0.0) { return vec4f(0.0, 0.0, 0.0, min(d.edge, r * s)); }
    let rim = ink((r + 0.022) * s, 0.0016); let c = select(vec3f(0.9, 0.6, 0.1), select(rubyGlass(0.5), blueGlass(0.6), red), when < 0.5 && rnd(id, 4.0) < 0.5);
    return vec4f(c * mix(0.3, 1.0, rim * ink(abs(fract(atan2(q.x, q.y - 1.6) * 3.183) - 0.5) * 0.04 * s * step(r, -0.03) + step(-0.03, r), 0.001)), min(d.edge, -r * s));
  }
  // Never the colour of what is behind. The mantle and the robe differ.
  let a = rnd(id, 5.0); var robe = cloth(a, when); var mantle = cloth(fract(a + 0.2 + 0.55 * rnd(id, 6.0)), when); let ground = select(blueGlass(0.5), rubyGlass(0.5), red); let other = select(rubyGlass(0.6), blueGlass(0.6), red);
  if (distance(normalize(robe), normalize(ground)) < 0.35) { robe = other; } if (distance(normalize(mantle), normalize(ground)) < 0.35) { mantle = vec3f(0.74, 0.76, 0.62); } if (distance(mantle, robe) < 0.12) { mantle = select(vec3f(0.86, 0.55, 0.09), other, distance(other, robe) > 0.2); }
  // The third of them is always Mary (`picturesOf`), and her mantle is blue, whatever is behind her.
  if (i32(which) % i32(D.more.z) == 2) { mantle = select(vec3f(0.17, 0.34, 0.72), blueGlass(0.45), red); robe = select(rubyGlass(0.55), vec3f(0.74, 0.74, 0.62), red); }
  var edge = d.edge;
  // Cloth is too large for one piece of glass.
  if (d.code == 3u || d.code == 4u) { let j = select(0.3, 0.37, d.code == 4u); edge = min(edge, abs(fract(q.y / j + 0.35 * sin(q.x * 5.0 + id.x) * 0.3 + rnd(id, 33.0) + f32(d.code) * 0.4) - 0.5) * j * s); }
  var c = stuff(d.code, robe, mantle, id, when) * drawn(d, when) * (0.86 + 0.26 * noise(vec3f(q * 9.0, id.x + f32(d.code))));
  if (when > 1.5 && d.code == 4u && d.edge < 0.022 * s) { c = mix(c, vec3f(0.9, 0.62, 0.12) * drawn(d, when), 0.75); } // a hem of yellow stain
  return vec4f(max(c, vec3f(0.0005)), edge);
}
/** A scene of a story. m runs from -1 to 1 over its square, `half` metres each way. What is beyond the square goes on as it was at its edge. */
fn scene(m: vec2f, half: f32, which: f32, when: f32) -> vec4f {
  var d = Drawn(0u, 1.0, 0.0, 9.0); let n = select(i32(which) % 28, 28 + (i32(which) - 28) % 12, D.more.y > 27.5);
  if (D.more.z > 0.5) { let lower = f32(n & 1) * 0.5; d = cartoon(m * vec2f(0.5, -0.5) + 0.5, i32(D.more.z) + n / 2, lower, lower + 0.5, half / 256.0); }
  let id = vec2f(f32(n), 5.0); var c = stuff(d.code, vec3f(0.5), vec3f(0.5), id, select(0.0, 3.0, when > 2.5)); var edge = d.edge;
  if (d.code == 0u || d.code == 12u) {
    // Bigger areas are made of several pieces.
    let g = vec2f(m.x * 1.15 + 0.2 * sin(m.y * 2.6 + id.x), m.y * 1.05 + 0.2 * sin(m.x * 2.1 + id.x)); let f = abs(fract(g) - 0.5); edge = min(edge, (0.5 - max(f.x, f.y)) * 0.9 * half);
    c = blueGlass(rnd(floor(g) + id, 3.0) * 0.8 + select(0.0, 0.3, d.code == 12u)); if (when > 2.5) { c = mix(c, vec3f(0.22, 0.3, 0.74), 0.5); }
  }
  // Faces, hair and haloes this small are painted on one piece of glass: a line round them, and no lead.
  if (d.code == 1u || d.code == 2u || d.code == 11u) { edge = edge * 2.6 + 0.0008; }
  return vec4f(c * drawn(d, when), edge);
}
/** A scene in its frame: beads, a strip of colour, then the story. p is in metres from its middle, `shape` metres from its outline (negative inside), R half its width. */
fn medal(p: vec2f, shape: f32, R: f32, which: f32, round_: bool, red: bool, when: f32) -> vec3f {
  let bead = min(0.024, R * 0.075); let strip = bead + min(0.032, R * 0.09); let grain = 0.82 + 0.32 * noise(vec3f(p * 30.0, which)); let lead = 0.0038;
  if (shape > -bead) { let along_ = select(select(p.x, p.y, abs(p.x) > abs(p.y)), atan2(p.y, p.x) * R, round_) / (bead * 1.15); return vec3f(0.8, 0.79, 0.62) * grain * mix(0.14, 1.0, smoothstep(0.46, 0.36, length(vec2f(fract(along_) - 0.5, (shape + bead * 0.5) / bead)))) * leadLine(min(-shape, shape + bead), lead * 0.6); }
  if (shape > -strip) { return select(rubyGlass(0.6), vec3f(0.05, 0.28, 0.08), red) * grain * leadLine(min(-shape - bead, shape + strip), lead * 0.7); }
  let half = (R - strip) * select(0.97, 0.86, round_); let c = scene((p + vec2f(0.0, select(0.0, 0.03 * R, round_))) / half, half, which, when);
  return c.rgb * grain * leadLine(min(c.w, -shape - strip), lead);
}
/** A border of leaves on a winding stem. t runs across it, y along it, both in metres, and b is its width. */
fn leafage(t: f32, y: f32, b: f32, when: f32) -> vec3f {
  let fillet = b * 0.13; let side = min(t, b - t); let grain = 0.8 + 0.35 * noise(vec3f(t * 30.0, y * 30.0, 2.0));
  if (side < fillet) { return vec3f(0.8, 0.79, 0.62) * grain * mix(0.2, 1.0, smoothstep(0.46, 0.36, length(vec2f(fract(y / (fillet * 1.2)) - 0.5, side / fillet - 0.5)))) * leadLine(min(side, fillet - side), 0.0022); }
  let wide = b * 0.37; let long = b * 1.9; let u = (t - b * 0.5) / wide; let v = y / long; let k = floor(v * 2.0); let odd = fract(k * 0.5) > 0.25; let sgn = select(-1.0, 1.0, odd);
  let ground = select(blueGlass(0.5), rubyGlass(0.5), (i32(k) & 3) < 2); let stem = abs(u - 0.82 * sin(v * 6.2832)) * wide * 0.66;
  // One leaf of five lobes in every bend, and a bud across from it.
  let q = vec2f((u + sgn * 0.16) * wide, (fract(v * 2.0) - 0.5) * long * 0.5) / (b * 0.5); let a = atan2(q.x * sgn, q.y); let r = length(q); let leaf = (r - 0.47 - 0.13 * cos(a * 5.0)) * b * 0.5; let heart = (r - 0.14) * b * 0.5;
  let vein = ink(abs(fract(a * 0.7958 + 0.5) - 0.5) * r * b * 0.5, 0.0011);
  var c = ground; var edge = min(stem - b * 0.035, side - fillet); 
  if (stem < b * 0.045) { c = vec3f(0.78, 0.78, 0.62); edge = b * 0.045 - stem; }
  if (leaf < 0.0) { let n = (i32(k) + 64) % 4; c = select(select(select(vec3f(0.05, 0.3, 0.08), vec3f(0.88, 0.56, 0.08), n == 1), vec3f(0.06, 0.34, 0.14), n == 2), vec3f(0.36, 0.09, 0.27), n == 3) * mix(0.35, 1.0, vein); edge = -leaf; if (heart < 0.0) { c = select(rubyGlass(0.7), vec3f(0.9, 0.62, 0.12), n == 3 || n == 0); edge = -heart; } else { edge = min(edge, heart); } } else { edge = min(abs(edge), leaf); }
  let bar = min(fract(v), 1.0 - fract(v)) * long; if (leaf > 0.0) { edge = min(edge, bar); }
  return c * grain * leadLine(edge, 0.0026);
}
/** How far outside a shape of four lobes: circles of 0.56, 0.44 from the middle. Deep inside, the nearest point of its outline may be a corner between two of them. */
fn fourLobes(p: vec2f) -> f32 {
  let q = select(p, p.yx, p.y > p.x); let v = q - vec2f(0.44, 0.0); return select(-length(q - vec2f(0.5492)), length(v) - 0.56, v.x * 0.5492 > v.y * 0.1092);
}
/** A window told in panels, to be read from the bottom up. q is in metres from the middle of its foot, `inside` from its edge (negative inside), and `half` its half-width. */
fn storied(q: vec2f, inside: f32, half: f32, i: f32) -> vec3f {
  let when = D.more.x; let modern = when > 2.5; let b = clamp(half * select(0.24, 0.34, modern), 0.05, select(0.2, 0.3, modern)); let around = D.sub.w > 0.5;
  if (-inside < b) { iron = abs(fract(q.y / 0.8) - 0.5) * 0.8; return leafage(-inside, select(q.y, q.x, q.y < b && -inside > q.y - 0.001), b, when); }
  let h = half - b; /* A window of one light has to hold many of the saint's stories. */ let crowded = D.more.y > 27.5 && D.rect.w > 9.5 && D.sub.x < 1.5; let cols = max(select(1.0, 2.0, crowded), round(2.0 * h / select(0.86, 1.3, modern))); let w = 2.0 * h / cols; var tall = w * select(1.0, 1.12, cols < 1.5); let room = straight - b + half * select(0.3, 0.85, cols < 1.5); let fits = max(1.0, round(room / tall)); if (straight > 0.0) { tall = room / fits; }
  let g = vec2f((q.x + h) / w, (q.y - b) / tall); let cell = floor(g); let m = (fract(g) - 0.5) * vec2f(w, tall);
  iron = (0.5 - abs(fract(g.y) - 0.5)) * tall; if (cols > 1.5) { iron = min(iron, (0.5 - abs(fract(g.x) - 0.5)) * w + step(h - 0.01, abs(q.x))); }
  let kind = i32(floor(rnd(vec2f(3.0, 3.0), 51.0) * 2.999)); let odd = ((i32(cell.x) + i32(cell.y) + i32(i)) & 1) == 1; let R = min(w, tall) * 0.475; let rows = select(max(1.0, floor((D.rect.z - D.arch.w) / tall)), fits, straight > 0.0);
  // Circles all the way, circles by turns with squares, or with shapes of four lobes.
  let circle = kind == 0 || !odd || modern; let lobed = !circle && kind == 2; let lobes = fourLobes(abs(m) / R) * R;
  var shape = select(select(max(abs(m.x), abs(m.y)) - R * 0.96, lobes, lobed), length(m) - R, circle);
  if (straight > 0.0 && cell.y > fits - 0.5) { shape = 0.05; } // only leaves where the light grows narrow
  if (shape < 0.0) { return medal(m, shape, R, D.more.y + cell.y * cols + cell.x + i * rows * cols, circle || lobed, around != odd, when); }
  // What is left over: leaves that grow from the corners, and a flower where four panels meet.
  let v = vec2f(w, tall) * 0.5 - abs(m); let r = length(v); let a = atan2(v.y, v.x); let grain = 0.8 + 0.35 * noise(vec3f(q * 30.0, i)); let ground = select(blueGlass(0.3 + 0.4 * rnd(cell, 3.0)), rubyGlass(0.3 + 0.5 * rnd(cell, 3.0)), around);
  let boss = w * 0.075; let petals = boss * (1.0 + 0.28 * cos(a * 8.0)); if (r < boss * 0.4) { return rubyGlass(0.7) * grain * leadLine(boss * 0.4 - r, 0.002); } if (r < petals) { return vec3f(0.9, 0.62, 0.12) * grain * leadLine(min(petals - r, r - boss * 0.4), 0.0028); }
  let n = vec2f(cos(a), sin(a)) * r - vec2f(w * 0.115); let spray = length(n * mat2x2f(0.707, -0.707, 0.707, 0.707) * vec2f(1.0, 0.62)) - w * 0.045; if (spray < 0.0) { return select(vec3f(0.06, 0.32, 0.09), vec3f(0.78, 0.78, 0.62), (i32(cell.y) & 1) == 1) * grain * mix(0.4, 1.0, ink(n.x - n.y, 0.0014)) * leadLine(-spray, 0.0028); }
  return ground * grain * mix(0.72, 1.0, painted(q, 0.5, cell)) * leadLine(min(min(shape, spray), min(r - petals, min(v.x, v.y) + 0.004)), 0.0036);
}
/** Lozenges on edge, every other one with a leaf in it, and a thin line of the other colour along the leads between. The fourth number is how far the nearest lead is. */
fn trellis(p: vec2f, ground: vec3f, other: vec3f, odd: bool) -> vec4f {
  let g = vec2f(p.x + p.y, p.x - p.y) / 0.19; let f = fract(g) - 0.5; let e = 0.5 - max(abs(f.x), abs(f.y)); let v = vec2f(f.x + f.y, f.x - f.y); let k = floor(g); let leafy = ((i32(k.x) + i32(k.y)) & 1) == 0; let leaf = min(min(length(v * vec2f(1.6, 1.0) - vec2f(0.0, 0.12)) - 0.13, length(vec2f(abs(v.x), v.y) * vec2f(1.0, 1.5) - vec2f(0.16, -0.02)) - 0.1), max(abs(v.x) - 0.02, abs(v.y + 0.18) - 0.14));
  var c = ground * (0.8 + 0.4 * rnd(k, 9.0)); var lines = 9.0; if (leafy) { lines = abs(leaf) * 0.13; if (leaf < 0.0) { c = select(vec3f(0.2, 0.46, 0.16), select(vec3f(0.9, 0.66, 0.16), vec3f(0.86, 0.84, 0.7), rnd(k, 5.0) < 0.5), rnd(k, 6.0) < 0.4); } } if (e < 0.05) { c = other; }
  return vec4f(c, min(lines, abs(e - 0.05) * 0.13));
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
    let four = r > 0.62; let R = select(w * 0.97, w * 0.43, four); let o = select(q, abs(q) - vec2f(w * 0.47), four); let m = select(q, q - sign(q) * w * 0.47, four); let shape = length(o) - R; let which = D.more.y + code + select(0.0, dot(step(vec2f(0.0), q), vec2f(1.0, 2.0)), four);
    if (shape < 0.0) { return medal(m, shape, R, which, true, odd, D.more.x); }
    // Between scene and border, leaves on the ground colour.
    let t = trellis(p, ground, other, odd); return t.rgb * grain * leadLine(min(min(t.w, shape), d - strip), lead * 0.7);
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
    return storied(q - vec2f(0.0, D.arch.w), d, D.arch.x, i);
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
fn niche(q: vec2f, half: f32, high: f32, id: vec2f, which: f32, red: bool, pale: bool) -> vec3f {
  let when = D.more.x; let rich = when > 2.5;
  let lead = 0.0036; let grain = 0.84 + 0.28 * noise(vec3f(q * 35.0, id.y)); let white = mix(vec3f(0.44, 0.5, 0.45), vec3f(0.56, 0.56, 0.45), rnd(floor(q * 9.0), 3.0)) * (0.75 + 0.4 * noise(vec3f(q * 11.0, id.x))); let gold = vec3f(0.92, 0.7, 0.2);
  let ground = select(mix(vec3f(0.03, 0.09, 0.5), vec3f(0.08, 0.22, 0.68), rnd(floor(q * 7.0), 4.0)), mix(vec3f(0.42, 0.012, 0.012), vec3f(0.64, 0.05, 0.03), rnd(floor(q * 7.0), 4.0)), red);
  let edge = half - abs(q.x); let t = q.y / high;
  // Side shafts.
  let shaft = select(min(half * 0.17, 0.055), min(half * 0.24, 0.11), pale);
  if (edge < shaft) { let y = q.y / 0.21; return select(gold, white, pale) * grain * (0.72 + 0.28 * step(0.25, fract(y))) * leadLine(min(edge, shaft - edge), lead * 0.6) * leadLine(abs(fract(y) - 0.5) * 0.21, 0.002); }
  let w = half - shaft; let x = abs(q.x);
  // A stepped gable, with a pinnacle over it.
  let spring = high * select(0.6, 0.55, pale || rich); let arch = q.y - spring - sqrt(max(0.0, 1.0 - (x / w) * (x / w))) * w * 0.75; let gable = q.y - (high * 0.93 - x / w * high * 0.17);
  if (arch > 0.0 && (pale || rich)) {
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
  // The Victorians wrote under each who it was.
  if (t < 0.075 && rich) { return select(vec3f(0.84, 0.8, 0.6), vec3f(0.9, 0.62, 0.12), abs(t - 0.0375) > 0.03) * grain * mix(0.1, 1.0, select(1.0, painted(vec2f(q.x, q.y - high * 0.0375) * 0.5, 0.6, id), x < w * 0.86 && abs(t - 0.0375) < 0.03)) * leadLine(min(min(t, 0.075 - t) * high, w - x), lead); }
  if (t < 0.09) { let k = vec2f(q.x, q.y) / 0.075; let f = abs(fract(k) - 0.5); return select(select(vec3f(0.12, 0.36, 0.13), gold, (i32(floor(k.x)) + i32(floor(k.y))) % 2 == 0), white, pale) * grain * leadLine((0.5 - max(f.x, f.y)) * 0.075, lead * 0.6); }
  let f = saint(vec2f(q.x, q.y - high * 0.088), min(high * select(0.62, 0.56, pale || rich), w * 5.0), which, id, red, when);
  if (any(f.rgb > vec3f(0.0))) { return f.rgb * grain * leadLine(f.w, lead); }
  // A hanging behind the saint, with a pattern and a fringe.
  if (when > 1.5) { let u = q / 0.11; let j = floor(u.x); let v = vec2f(fract(u.x) - 0.5, fract(u.y * 0.7 + 0.5 * (j - 2.0 * floor(j * 0.5))) - 0.5); let pome = min(abs(abs(v.x) - 0.25 * (1.0 + cos(6.2832 * v.y))) * 0.8, min(max(abs(length(v * vec2f(2.4, 1.0) - vec2f(0.0, 0.04)) - 0.2), 0.0), length(vec2f(abs(v.x) - 0.14, v.y + 0.08) * vec2f(1.0, 0.7)) - 0.02)); let cut_ = abs(fract(q.y / 0.42 + id.y * 0.3) - 0.5) * 0.42;
    return ground * grain * mix(select(0.66, 1.45, rich), 1.0, smoothstep(0.03, 0.06, pome)) * leadLine(min(min(f.w, cut_), min(abs(arch), min(abs(t - 0.09) * high, w - x))), lead); }
  return ground * grain * mix(1.0, painted(q, 0.5, id), 0.5) * leadLine(min(f.w, min(abs(arch), min(abs(t - 0.09) * high, w - x))), lead);
}
/** Above the lights: small panes round roundels, in all the colours. */
fn tracery(p: vec2f) -> vec3f {
  let late = D.more.x > 1.5 && D.more.x < 2.5; let size = D.sub.y * select(0.34, 0.5, late); let g = p / size; let id = floor(g); let f = (fract(g) - 0.5) * size; let r = length(f); let petal = size * (0.27 + 0.08 * cos(atan2(f.y, f.x) * 4.0)); let grain = 0.8 + 0.3 * noise(vec3f(p * 40.0, 3.0));
  let red = (i32(id.x) + i32(id.y)) % 2 == 0; var deep = select(vec3f(0.03, 0.1, 0.55), vec3f(0.52, 0.02, 0.02), red);
  // By 1400 it was mostly white, with yellow stain and a little colour.
  let pale = late && rnd(id, 6.0) < 0.72; if (pale) { deep = vec3f(0.6, 0.64, 0.56) * ink(abs(fract((f.x + f.y) / 0.05) - 0.5) * 0.05, 0.0012) * ink(abs(fract((f.x - f.y) / 0.05) - 0.5) * 0.05, 0.0012); }
  if (r < size * 0.1) { return vec3f(0.92, 0.7, 0.2) * grain * leadLine(size * 0.1 - r, 0.003); }
  if (r < petal) { return select(mix(vec3f(0.74, 0.77, 0.64), deep, 0.1), vec3f(0.9, 0.64, 0.14), pale || rnd(id, 5.0) < 0.25) * mix(0.35, 1.0, ink(min(abs(f.x), abs(f.y)), 0.0014)) * grain * leadLine(min(petal - r, r - size * 0.1), 0.003); }
  return deep * grain * leadLine(min(r - petal, (0.5 - max(abs(fract(g.x) - 0.5), abs(fract(g.y) - 0.5))) * size), 0.003);
}
/** What the map says of a place in the head of a window. kind: -1 stone, 0 an opening, 1 the head of a light. */
struct Hole { d: f32, mid: vec2f, r: f32, code: f32, kind: i32 }
fn hole(p: vec2f) -> Hole {
  let n = i32(textureDimensions(openings).x); let g = vec2f(p.x / D.head.y + 0.5, (p.y - D.head.x) / D.head.y) * f32(n) - 0.5; let i = vec2i(floor(g)); let f = g - floor(g);
  var d = 0.0; var lit = vec2f(0.0); var here = vec4f(0.0, 0.0, 0.0, -1.0); var top = -1.0; var open = 0.0; var stone = -1.0;
  for (var k = 0; k < 4; k++) {
    let e = vec2i(k & 1, k >> 1); let t = textureLoad(openings, clamp(i + e, vec2i(0), vec2i(n - 1)), 0); let w = select(1.0 - f.x, f.x, e.x == 1) * select(1.0 - f.y, f.y, e.y == 1);
    if (t.w < -1.5) { lit += vec2f(t.x, 1.0) * w; } else { d += t.x * w; open += w; if (t.w >= 0.0 && w > top) { here = t; top = w; } }
  }
  if (lit.y > 0.5) { return Hole(lit.x / lit.y, vec2f(0.0), 0.0, 0.0, 1); }
  d /= max(open, 0.001); if (d <= 0.0 || here.w < 0.0) { return Hole(0.0, vec2f(0.0), 0.0, 0.0, -1); }
  return Hole(d, here.yz, fract(here.w) * 4.0, floor(here.w), 0);
}
/** Glass for the colours of `armsInGlass` in families.ts: gold, silver, red, blue, green, black, purple. */
fn tincture(i: i32) -> vec3f { switch (i) { case 0: { return vec3f(0.92, 0.66, 0.12); } case 1: { return vec3f(0.8, 0.82, 0.72); } case 2: { return rubyGlass(0.6); } case 3: { return blueGlass(0.5); } case 4: { return vec3f(0.05, 0.3, 0.09); } case 5: { return vec3f(0.035, 0.03, 0.035); } default: { return vec3f(0.34, 0.08, 0.34); } } }
/** What a shield bears beside its stripe: disc, lozenge, star, crescent or block, r in size. Negative inside. */
fn bearing(kind: i32, v: vec2f, r: f32) -> f32 {
  switch (kind) {
    case 0: { return length(v) - r; } case 1: { return (abs(v.x) / 0.85 + abs(v.y) / 1.25 - r) * 0.7; }
    case 2: { let a = abs(fract((atan2(v.x, v.y)) * 0.79577 + 0.5) - 0.5) * 2.0; return (length(v) - r * mix(1.2, 0.48, a)) * 0.75; }
    case 3: { return max(length(v) - 1.1 * r, 0.86 * r - length(v - vec2f(0.0, 0.42 * r))); } default: { return max(abs(v.x) - 0.55 * r, abs(v.y) - r); }
  }
}
/** The arms of a family, as in `shield` in families.ts. v runs from -1 to 1 across, y upwards, and s is half the width in metres. The fourth number is how far the nearest lead is, negative outside the shield. */
fn heraldry(v: vec2f, s: f32, arms: f32) -> vec4f {
  var n = i32(arms + 0.5); let c2 = n % 7; n /= 7; let kind = n % 7; n /= 7; let c1 = n % 7; n /= 7; let way = n % 7; let field = n / 7;
  let y = v.y; let x = v.x; let edge = -max(abs(x) - select(1.0, 1.0 - pow(clamp(-y / 1.38, 0.0, 1.0), 1.9), y < 0.0), y - 1.15) * 0.8; if (edge < 0.0) { return vec4f(0.0, 0.0, 0.0, edge * s); }
  var o = 0.0; var at = array<vec2f, 3>(vec2f(-0.52, 0.66), vec2f(0.52, 0.66), vec2f(0.0, -0.72));
  switch (way) {
    case 0: { o = abs(y - 0.3 + 0.8077 * abs(x)) * 0.778 - 0.23; at[0] = vec2f(-0.55, 0.62); at[1] = vec2f(0.55, 0.62); } case 1: { o = abs(y) - 0.23; }
    case 2: { o = abs(y - 0.15 + 0.9615 * x) * 0.721 - 0.23; at = array<vec2f, 3>(vec2f(0.45, 0.62), vec2f(-0.42, -0.45), vec2f(9.0)); }
    case 3: { o = min(abs(y - 0.05), abs(x)) - 0.23; at = array<vec2f, 3>(vec2f(-0.6, 0.68), vec2f(0.6, 0.68), vec2f(9.0)); }
    case 4: { o = min(abs(y - 0.025 + 1.02 * x), abs(y - 0.025 - 1.02 * x)) * 0.7 - 0.23; at = array<vec2f, 3>(vec2f(0.0, 0.78), vec2f(0.0, -0.85), vec2f(9.0)); }
    case 5: { o = 0.48 - y; at = array<vec2f, 3>(vec2f(-0.45, -0.02), vec2f(0.45, -0.02), vec2f(0.0, -0.75)); } default: { o = abs(x) - 0.23; at = array<vec2f, 3>(vec2f(-0.64, 0.35), vec2f(0.64, 0.35), vec2f(9.0)); }
  }
  var b = 9.0; for (var i = 0; i < 3; i++) { b = min(b, bearing(kind, v - at[i], 0.19)); }
  let c = select(select(tincture(field), tincture(c1), o < 0.0), tincture(c2), b < 0.0); return vec4f(c, min(edge, min(abs(o), abs(b) * 1.6 + 0.01)) * s);
}
/** Small pale panes set on edge, with a line of paint along them. */
fn quarries(p: vec2f, id: vec2f) -> vec3f {
  let g = vec2f(p.x / 0.085 + p.y / 0.12, p.x / 0.085 - p.y / 0.12); let i = floor(g); let f = abs(fract(g) - 0.5); let e = 0.5 - max(f.x, f.y); let v = vec2f(fract(g.x) - 0.5 + fract(g.y) - 0.5, fract(g.x) - fract(g.y)); let r = length(v);
  var c = mix(vec3f(0.56, 0.64, 0.56), vec3f(0.72, 0.72, 0.58), rnd(i + id, 22.0)) * (0.8 + 0.25 * rnd(i + id, 23.0)); let star_ = r - 0.2 - 0.07 * cos(atan2(v.y, v.x) * 6.0); if (star_ < 0.0 && rnd(i + id, 24.0) > 0.45) { c = mix(c, vec3f(0.88, 0.62, 0.13), 0.75); }
  return c * mix(0.45, 1.0, ink(star_ * 0.06, 0.0011)) * leadLine(e * 0.069, 0.0026);
}
/** A disc R wide each way in the middle of an opening: a story if it is large, otherwise a family's shield, the head of a saint, or a flower. */
fn device(v: vec2f, R: f32, id: vec2f, which: f32, red: bool, when: f32) -> vec3f {
  let l = length(v); let late = when > 1.5 && when < 2.5; let h = rnd(id, 12.0); let grain = 0.84 + 0.3 * noise(vec3f(v * 34.0, id.x)); let gold = vec3f(0.92, 0.66, 0.14); let white = vec3f(0.8, 0.8, 0.66);
  if (R > 0.19 && !late && h > 0.3) { return medal(v, l - R, R, which, true, red, when); }
  let rim = min(R * 0.14, 0.02); let w = R - rim; let ground = select(blueGlass(0.25 + 0.4 * h), rubyGlass(0.3 + 0.4 * h), red);
  if (l > w) { return select(white, gold, late) * grain * mix(0.25, 1.0, smoothstep(0.46, 0.34, length(vec2f(fract(atan2(v.y, v.x) * R / rim * 0.8) - 0.5, (l - w) / rim - 0.5)))) * leadLine(min(l - w, R - l), 0.0024); }
  let back = ground * grain * mix(0.55, 1.0, painted(v, 0.5, id));
  if (h < 0.36) { let s = w * 0.64; let c = heraldry(v / s - vec2f(0.0, 0.1), s, D.arms[i32(rnd(id, 13.0) * 3.999)]); if (c.w > 0.0) { return c.rgb * grain * leadLine(c.w, 0.0024); } return back * leadLine(min(-c.w, w - l), 0.003); }
  if (h < 0.74 && D.more.z > 0.5 && R < 0.26) { let s = w / 0.168; let c = saint(v + vec2f(0.0, 1.6 * s), 1.78 * s, which, id, red, when); if (any(c.rgb > vec3f(0.0))) { return c.rgb * grain * leadLine(min(w - l, c.w * 2.0), 0.0026); } return back * leadLine(min(w - l, c.w), 0.0026); }
  let n = 5.0 + floor(rnd(id, 7.0) * 3.99); let a = atan2(v.x, v.y); let petal = w * (0.7 + 0.2 * cos(a * n)); let heart = w * 0.25; let vein = abs(fract(a * n / 6.2832 + 0.5) - 0.5) * l;
  if (l < heart) { return select(gold, white, late) * grain * mix(0.4, 1.0, ink(fract(l / 0.011) * 0.011 - 0.0055, 0.0011)) * leadLine(heart - l, 0.0026); }
  if (l < petal) { return select(select(white, gold, h > 0.87), gold, late) * grain * mix(0.4, 1.0, ink(vein, 0.0012)) * leadLine(min(petal - l, l - heart), 0.0026); } return ground * grain * leadLine(min(l - petal, w - l), 0.0026);
}
/** One opening in the head of a window, filled to its edges. A border follows the stone. Tall openings hold a small saint; in the others leaves grow into the lobes round a disc. By 1420 what is behind was mostly white. */
fn openwork(p: vec2f, e: Hole) -> vec3f {
  let when = D.more.x; let late = when > 1.5 && when < 2.5; let odd = fract(e.code * 0.5) > 0.25; let about = textureLoad(openings, vec2i(i32(e.code * 0.5), i32(textureDimensions(openings).x)), 0); let id = vec2f(floor(e.code * 0.5), 7.0);
  let q = p - e.mid; let l = length(q); let r = e.r; let red = odd != (D.sub.w > 0.5); let grain = 0.82 + 0.32 * noise(vec3f(p * 30.0, id.x)); let gold = vec3f(0.9, 0.64, 0.14); let white = select(vec3f(0.78, 0.79, 0.64), vec3f(0.62, 0.68, 0.58), late);
  let ground = select(blueGlass(0.2 + 0.5 * noise(vec3f(p * 6.0, 3.0))), rubyGlass(0.2 + 0.5 * noise(vec3f(p * 6.0, 4.0))), red);
  if (r < 0.06) { return select(select(ground, white, rnd(id, 2.0) < 0.4), select(white, gold, rnd(id, 2.0) < 0.3), late) * grain; }
  let bead = min(0.02, r * 0.14);
  if (e.d < bead) { return select(white, gold, late) * grain * mix(0.25, 1.0, smoothstep(0.3, 0.42, length(vec2f(fract((p.x + p.y * 1.3) / 0.026) - 0.5, e.d / bead - 0.5)))) * leadLine(bead - e.d, 0.0022); }
  let in_ = e.d - bead; let high = about.y - about.x;
  if (about.z < 0.5 && high > 3.1 * r && r > 0.085 && when > 0.5) {
    // Whole rows are alike: saints, or pale glass with a flower in it.
    let y = p.y - about.x - bead; let w = r - bead; let figures = rnd(vec2f(about.w, 3.0), 14.0) < 0.35 + 0.6 * D.eye.w;
    if (figures) {
      let foot = min(0.05, high * 0.09); let stand_ = min(high - bead * 2.0 - foot - w * 0.75, w * 4.2); let x = abs(q.x); let arch = y - foot - stand_ + w * 0.1 - sqrt(max(0.0, 1.0 - (x / w) * (x / w))) * w * 0.8;
      if (y < foot) { return select(vec3f(0.06, 0.3, 0.1), gold, (i32(floor(q.x / 0.035)) & 1) == 0) * grain * leadLine(min(foot - y, 9.0), 0.0026); }
      if (arch > 0.0) { let g = min(abs(arch - 0.016), 9.0); return select(select(select(vec3f(0.06, 0.3, 0.1), ground, when < 1.5), white, late), gold, arch < 0.016) * grain * mix(0.45, 1.0, ink(fract(p.y / 0.03) * 0.03 - 0.015, 0.001) * select(1.0, 1.0, late)) * leadLine(min(arch, g), 0.0026); }
      let s = saint(vec2f(q.x, y - foot), stand_, D.more.y + id.x * 3.0, id, red, when); if (any(s.rgb > vec3f(0.0))) { return s.rgb * grain * leadLine(s.w, 0.0026); }
      return ground * grain * mix(0.6, 1.0, painted(q, 0.5, id)) * leadLine(min(min(s.w, -arch), min(in_, y - foot)), 0.0026);
    }
    let v = vec2f(q.x, p.y - (about.x + about.y) * 0.5 + w * 0.2); if (length(v) < w * 0.82) { return device(v, w * 0.82, id, D.more.y + id.x, red, when); } return quarries(p, id) * leadLine(min(in_, length(v) - w * 0.82), 0.0028);
  }
  let R = select(r * 0.58, r - bead, r < 0.11); if (l < R) { return device(q, R, id, D.more.y + id.x * 5.0, !red, when); }
  // Leaves, one to a lobe, on stems from the disc.
  let k = max(about.z, 4.0); let s = (atan2(q.y, q.x) / 6.2832 - 0.25) * k; let n = floor(s + 0.5); let t = (s - n) * 6.2832 / k; let to = r - bead * 0.5; let long = (to - R) * 0.5; let g = vec2f(l * sin(t), l * cos(t) - R - long * 1.02) / long;
  let a = atan2(g.x, g.y); let leaf = (length(g) - 0.66 - 0.2 * cos(a * 5.0)) * long * 0.8; let stem = max(abs(g.x) * long - 0.006, l - R - long); let veins = min(abs(g.x), abs(abs(g.x) - 0.75 * (g.y + 0.35))) * long;
  let pale = quarries(p, id); var c = ground * grain * mix(0.6, 1.0, painted(q, 0.5, id)); if (late) { c = pale; }
  if (leaf < 0.0 && r > 0.11) { return select(select(vec3f(0.06, 0.32, 0.1), gold, (i32(n + 64.0) & 1) == 0), gold, late) * grain * mix(0.35, 1.0, ink(veins, 0.0012)) * leadLine(min(-leaf, in_), 0.0028); }
  if (!late && l > r * 1.03) { let t2 = trellis(p, ground, select(rubyGlass(0.5), blueGlass(0.5), red), red); return t2.rgb * grain * leadLine(min(min(in_, t2.w), l - r * 1.03), 0.0028); }
  if (stem < 0.0) { c = white * grain; } return c * leadLine(min(min(in_, l - R), min(select(9.0, leaf, r > 0.11), abs(stem) + 0.0015)), 0.0028);
}
/** What one of the family wears and is made of (`glass/jesse.ts`). Robe and mantle are never the colour of what is behind. */
fn relative(d: Drawn, v: vec2f, s: f32, who: i32, id: vec2f, red: bool, when: f32) -> vec4f {
  let a = rnd(id, 5.0); var robe = cloth(a, when); var mantle = cloth(fract(a + 0.2 + 0.55 * rnd(id, 6.0)), when); let ground = select(blueGlass(0.5), rubyGlass(0.5), red); let other = select(rubyGlass(0.6), blueGlass(0.6), red);
  if (distance(normalize(robe), normalize(ground)) < 0.35) { robe = other; } if (distance(normalize(mantle), normalize(ground)) < 0.35) { mantle = vec3f(0.74, 0.76, 0.62); } if (distance(mantle, robe) < 0.12) { mantle = select(vec3f(0.86, 0.55, 0.09), vec3f(0.06, 0.32, 0.1), distance(vec3f(0.86, 0.55, 0.09), robe) < 0.2); }
  if (who == 6) { mantle = select(vec3f(0.17, 0.34, 0.72), blueGlass(0.45), red); robe = select(rubyGlass(0.55), vec3f(0.74, 0.74, 0.62), red); } if (who == 7) { mantle = select(rubyGlass(0.6), vec3f(0.05, 0.3, 0.09), red); robe = vec3f(0.74, 0.76, 0.62); } if (who == 8) { robe = vec3f(0.74, 0.76, 0.62); mantle = vec3f(0.05, 0.3, 0.09); }
  var edge = d.edge; if (d.code == 3u || d.code == 4u) { let j = select(0.3, 0.37, d.code == 4u); edge = min(edge, abs(fract(v.y / j + 0.1 * sin(v.x * 5.0 + id.x) + rnd(id, 33.0) + f32(d.code) * 0.4) - 0.5) * j * s); }
  if (d.code == 1u || d.code == 2u) { edge = edge * 1.8 + 0.0006; } // a face this small is painted on one piece
  var c = stuff(d.code, robe, mantle, id, when) * drawn(d, when) * (0.86 + 0.26 * noise(vec3f(v * 9.0, id.x + f32(d.code))));
  if (when > 1.5 && d.code == 4u && d.edge < 0.022 * s) { c = mix(c, vec3f(0.9, 0.62, 0.12) * drawn(d, when), 0.75); }
  return vec4f(max(c, vec3f(0.0005)), edge);
}
/** One of the eight who sit in the branches, `s` times their own size, with the feet at 0. Gives nothing where nobody is, and how far the nearest lead is. */
fn sitter(q: vec2f, s: f32, who: i32, id: vec2f, red: bool, when: f32) -> vec4f {
  if (D.more.z < 0.5) { return vec4f(0.0, 0.0, 0.0, 9.0); }
  var v = q / s; if (who < 6 && rnd(id, 31.0) > 0.5) { v.x = -v.x; } let uv = vec2f((v.x + 0.74) / 1.48, 1.0 - (v.y + 0.05) / 1.48); var d = Drawn(0u, 1.0, 0.0, 9.0);
  if (all(uv > vec2f(0.0)) && all(uv < vec2f(1.0))) { let lower = f32(who & 1) * 0.5; d = cartoon(uv, i32(D.more.z) + 20 + who / 2, lower, lower + 0.5, s * 0.00289); }
  if (d.code != 0u) { return relative(d, v, s, who, id, red, when); }
  let o = v - vec2f(0.0, 1.19); let r = length(o) - 0.17; if (who < 6 || r > 0.0) { return vec4f(0.0, 0.0, 0.0, select(d.edge, min(d.edge, r * s), who > 5)); }
  let cross_ = who == 7 && min(abs(o.x), abs(o.y)) < 0.026 + 0.05 * length(o); return vec4f(select(vec3f(0.9, 0.62, 0.12), rubyGlass(0.6), cross_) * mix(0.3, 1.0, ink((r + 0.024) * s, 0.0016)), min(d.edge, -r * s));
}
/** A vine leaf about the origin, its tip towards +y: how far outside it. And how far from its veins. */
fn vineLeaf(v: vec2f, R: f32) -> vec2f {
  let r = length(v); let a = atan2(v.x, v.y); let k = a * 0.7958; let t = k - floor(k + 0.5); let big = 1.0 - 0.16 * abs(a) / 3.1416;
  return vec2f((r - R * big * (0.66 + 0.26 * cos(a * 5.0) + 0.05 * cos(a * 20.0))) * 0.72, min(abs(sin(t * 1.2566)) * r, select(9.0, abs(v.x), a * a > 9.0)));
}
/** A bunch of grapes that hangs from the origin, `R` wide each way: how far outside the nearest grape. */
fn grapes(v: vec2f, R: f32) -> f32 {
  let g = R * 0.3; var best = 9.0; let row0 = floor(-v.y / (g * 0.86));
  for (var i = -1.0; i < 2.0; i += 1.0) { let row = row0 + i; if (row < 0.0 || row > 5.0) { continue; } let many = select(4.0 - row * 0.7, 3.0, row < 0.5); let off = 0.5 * (row - 2.0 * floor(row * 0.5)); let x = floor(v.x / g - off + 0.5) + off; for (var j = -1.0; j < 2.0; j += 1.0) { let c = x + j; if (abs(c) > many * 0.5) { continue; } best = min(best, length(v - vec2f(c * g, -(row + 0.5) * g * 0.86)) - g * 0.54); } }
  return best;
}
/** Leaf or grapes, whichever is here; nothing where neither is. The fourth number is how far the nearest lead is. */
fn fruit(v: vec2f, R: f32, grape: bool, id: vec2f, late: bool) -> vec4f {
  if (grape) { let d = grapes(v + vec2f(0.0, -R * 0.75), R * 0.92); if (d < 0.0) { return vec4f(mix(vec3f(0.3, 0.06, 0.3), vec3f(0.5, 0.16, 0.44), smoothstep(0.0, -R * 0.14, d)) * mix(0.3, 1.0, smoothstep(0.0, 0.006, -d)), 0.004 - d); } return vec4f(0.0, 0.0, 0.0, d); }
  let l = vineLeaf(v, R); if (l.x > 0.0) { return vec4f(0.0, 0.0, 0.0, l.x); } let k = rnd(id, 12.0); let c = select(select(vec3f(0.05, 0.32, 0.08), vec3f(0.16, 0.42, 0.1), k < 0.4), vec3f(0.88, 0.6, 0.12), k > select(0.72, 0.45, late)); return vec4f(c * mix(0.3, 1.0, ink(l.y, 0.0016)) * mix(0.7, 1.0, smoothstep(0.0, R * 0.2, -l.x)), -l.x);
}
/**
 * A tree of Jesse. He lies asleep across the foot of the middle lights; a vine grows from his side, runs along over all of them, and climbs each in loops, with one of the family
 * in every loop: David over him, then kings, Mary and Christ in the middle, and kings and prophets at the sides. Stone that stands in front of him hides what it hides.
 */
fn tree(p: vec2f, q0: vec2f, inside: f32, half: f32, i: f32, top0: f32) -> vec3f {
  // What the high altar hides is left to those who paid: their arms, one to a light.
  let foot = select(0.0, D.eye.y, D.eye.y > 0.12); let q = q0 - vec2f(0.0, foot); let top = select(top0, D.eye.w - D.arch.w, D.sub.y > half * 2.6) - foot; // where lights stand apart, the picture is taller than they are
  let when = D.more.x; let late = when > 1.5 && when < 2.5; let n = D.sub.x; let red0 = D.sub.w > 0.5; let grain = 0.84 + 0.28 * noise(vec3f(p * 33.0, 2.0)); let lead = 0.0036; let gold = vec3f(0.9, 0.62, 0.12); let white = vec3f(0.76, 0.78, 0.64);
  let edge = -inside; let b = clamp(half * 0.11, 0.035, 0.07); let red = ((i32(i) & 1) == 1) != red0; let odd = (i32(n) & 1) == 1;
  // A border of short pieces, by turns white with a flower and coloured.
  if (edge < b) { let k = q.y / (b * 2.6); let c = (i32(floor(k)) & 1) == 0; let f = vec2f((edge / b - 0.5) * b, (fract(k) - 0.5) * b * 2.6); return select(select(blueGlass(0.5), rubyGlass(0.6), !red), select(white, gold, late) * mix(0.3, 1.0, ink(length(f) - b * 0.26, 0.0012)), c) * grain * leadLine(min(min(b - edge, edge + 0.004), (0.5 - abs(fract(k) - 0.5)) * b * 2.6), 0.0026); }
  if (q.y < 0.0) {
    let w = half - b; let r = min(w * 0.72, foot * 0.4); let v = vec2f(q.x, q.y + foot * 0.5); let a = heraldry(v / r, r, D.arms[i32(i) & 3]); if (a.w > 0.0) { return a.rgb * grain * leadLine(a.w, lead); }
    let t = trellis(p, select(blueGlass(0.5), rubyGlass(0.5), red), select(rubyGlass(0.5), blueGlass(0.5), red), red); return t.rgb * grain * leadLine(min(min(t.w, -a.w), min(-q.y, edge - b)), lead);
  }
  // How large he is, and how high the vine runs over him. Lights far apart have him in the middle one only.
  let apart = D.sub.y > half * 2.6; let wide = select(min(3.1 * D.sub.y, 2.0 * D.arch.x), 2.0 * half * 0.93, apart); let s = min(wide * 0.5, (0.31 * top - 0.05) / 1.08); let bough = 0.05 + 1.08 * s; let w = half - b; let stem = clamp(half * 0.045, 0.014, 0.032); let bark = select(vec3f(0.5, 0.66, 0.22), vec3f(0.74, 0.74, 0.5), late);
  let wave = bough + 0.05 * s * sin(p.x * 4.2 / max(s, 0.4)) * f32(!apart); let middle = select(abs(i - (n - 1.0) * 0.5) < 0.6, i == floor(n * 0.5), odd); let own = select(p.x, q.x, apart);
  if (q.y < bough + stem * 1.5) {
    let along_ = abs(q.y - wave) - stem * 1.25; let here = select(abs(i - (n - 1.0) * 0.5) * D.sub.y < s * 1.15, middle && odd, apart);
    if (here) {
      // He lies with his head on the left, a little raised.
      let m = vec2f(own, q.y - 0.05 - 0.47 * s); let up = vec2f(-0.9888, 0.1494); let v = vec2f(dot(m, vec2f(0.1494, 0.9888)), dot(m, up)) / s + vec2f(0.0, 0.86); let uv = vec2f((v.x + 0.49) / 0.98, 1.0 - (v.y + 0.03) / 1.96); var d = Drawn(0u, 1.0, 0.0, 9.0);
      if (D.more.z > 0.5 && all(uv > vec2f(0.0)) && all(uv < vec2f(1.0))) { d = cartoon(uv, i32(D.more.z) + 24, 0.0, 1.0, s * 0.001914); }
      // The trunk comes out of his side, in front of him.
      let root = select(vec2f(0.06 * s, 0.47 * s), vec2f(0.5 * D.sub.y, 0.47 * s), !odd && !apart); let climb = clamp((q.y - root.y) / (bough - root.y), 0.0, 1.0); let trunk = abs(own - root.x * (1.0 - climb * select(0.0, 1.0, odd || apart)) - 0.05 * s * sin(climb * 5.0)) - stem * mix(2.3, 1.5, climb);
      if (q.y > root.y && trunk < 0.0) { return bark * grain * mix(0.5, 1.0, ink(trunk + stem * 0.9 + 0.3 * stem * sin(q.y * 60.0), 0.0014)) * leadLine(-trunk, lead); }
      if (d.code != 0u) { let c = relative(d, v, s, 8, vec2f(1.0, 77.0), true, when); return c.rgb * grain * leadLine(min(c.w, select(9.0, trunk, q.y > root.y)), lead); }
      if (along_ < 0.0) { return bark * grain * leadLine(-along_, lead); }
      let e = vec2f((own + s * 0.83) * 0.97 + m.y * 0.24, (m.y - 0.02 * s) * 0.97 - (own + s * 0.83) * 0.24); let pillow = length(max(abs(e) - vec2f(0.1, 0.2) * s, vec2f(0.0))) - 0.06 * s; let bed = max(q.y - 0.05 - 0.19 * s + 0.03 * s * (own / s), abs(own) - s * 1.02);
      if (bed < 0.0) { let k = fract((own + 0.4 * q.y) / (s * 0.15)); let fold_ = q.y - 0.05 - 0.05 * s; return select(select(white, gold, k < 0.36), vec3f(0.05, 0.3, 0.09), fold_ < 0.0) * grain * mix(0.45, 1.0, ink(k - 0.68, 0.03)) * leadLine(min(min(-bed, abs(fold_)), min(d.edge, select(9.0, min(abs(k - 0.36), min(k, 1.0 - k)) * s * 0.15, fold_ > 0.0))), lead); }
      if (pillow < 0.0) { return white * grain * mix(0.4, 1.0, ink(pillow + 0.03 * s, 0.0016)) * leadLine(min(-pillow, min(d.edge, bed)), lead); }
      // A hanging behind him, with stars.
      let g = vec2f(own, q.y) / (0.17 * s); let f = (fract(g) - 0.5) * 0.17 * s; let r = length(f); let star_ = r - 0.03 * s * (1.0 + 0.35 * cos(atan2(f.y, f.x) * 6.0)); let cut_ = min(abs(fract(own / (0.5 * s)) - 0.5) * 0.5 * s, 9.0);
      return select(rubyGlass(0.35 + 0.4 * rnd(floor(vec2f(own / (0.5 * s) + 0.5, 1.0)), 3.0)), gold, star_ < 0.0) * grain * leadLine(min(min(min(d.edge, bed), min(pillow, along_)), min(cut_ + max(0.0, 0.01 - star_), select(9.0, trunk, q.y > root.y))), lead) * mix(0.5, 1.0, ink(star_, 0.0012));
    }
    if (along_ < 0.0) { return bark * grain * leadLine(-along_, lead); }
    // Beside him a shoot curls down, round one great leaf.
    let o = vec2f(q.x, q.y - bough * 0.5); let R = min(w, bough * 0.5) * 0.86; /* on a stalk from the bough */ let ring = min(abs(length(o) - R) - stem, max(abs(o.x - 0.1 * R * sin(o.y / R * 3.1416)) - stem, R - o.y)); let f = fruit(o, R * 0.84, false, vec2f(i, 91.0), late); if (ring < 0.0) { return bark * grain * leadLine(-ring, lead); } if (any(f.rgb > vec3f(0.0))) { return f.rgb * grain * leadLine(f.w, lead); }
    return select(blueGlass(0.3 + 0.5 * noise(vec3f(p * 3.0, 1.0))), rubyGlass(0.3 + 0.5 * noise(vec3f(p * 3.0, 1.0))), red == (length(o) < R)) * grain * mix(0.6, 1.0, painted(q, 0.5, vec2f(i, 2.0))) * leadLine(min(min(ring, f.w), along_), lead);
  }
  // Rows of loops. They start afresh above each bar of stone.
  let b1 = select(0.0, D.sub.z - D.arch.w + 0.1 - foot, D.sub.z > 0.0); let b2 = select(0.0, D.eye.x - D.arch.w + 0.1 - foot, D.eye.x > 0.0 && !apart); let sides = select(top, D.arch.z - D.arch.w - foot, apart && !middle); var at = array<f32, 4>(bough, top, top, top); var parts = 1; if (b1 > bough + half) { at[parts] = b1; parts++; } if (b2 > bough + half) { at[parts] = b2; parts++; }
  var t = 0.0; var rows = 0.0; var lo = bough; var high = 1.0; for (var k = 0; k < parts; k++) { /* clear of the cusps over them */ var hi = select(at[k + 1], top, k == parts - 1) - half * select(0.62, 0.5, k == parts - 1); if (apart) { hi = select(D.eye.x - D.arch.w - foot, sides, k == parts - 1) - half * 0.2; } let many = max(1.0, round((hi - at[k]) / (half * 3.0))); if (q.y >= at[k]) { high = (hi - at[k]) / many; let j = min(floor((q.y - at[k]) / high), many - 1.0); t = rows + j; lo = at[k] + j * high; } rows += many; }
  let y = q.y - lo; let id = vec2f(i + 3.0, t * 5.0 + 1.0); let left = rows - 1.0 - t; var who = 0;
  if (middle) { who = select(select(select(1 + i32(t) % 3, 0, t < 0.5), 6, left < 1.5), 7, left < 0.5); if (!odd) { if (left < 0.5) { who = select(7, 6, q.x + 0.0 > 9.0 || i < n * 0.5 - 0.5); } else { who = select(1 + i32(t + i) % 3, 0, t < 0.5 && i < n * 0.5 - 0.5); } } else if (rows < 1.5) { who = 6; } }
  else { let k = i32(t) + i32(abs(i - (n - 1.0) * 0.5)); who = select(1 + (k + i32(i)) % 3, 4 + (i32(t) + i32(i > n * 0.5)) % 2, (k & 1) == 0); }
  // The loop: two shoots that part and meet again.
  let a = clamp(y / high, 0.0, 1.0); let sn = sin(a * 3.14159); let A = w * 0.93 - stem; let x = A * pow(max(sn, 0.0), 0.72); let slope = A * 0.72 * pow(max(sn, 0.02), -0.28) * cos(a * 3.14159) * 3.14159 / high; let round_ = abs(abs(q.x) - x) / sqrt(1.0 + slope * slope); let within = abs(q.x) < x; let vine = round_ - stem;
  let size = min(high * 0.77 / 1.42, w * 2.0 / 0.84); let f = sitter(vec2f(q.x, y - high * 0.105), size, who, id, red, when); if (any(f.rgb > vec3f(0.0))) { return f.rgb * grain * leadLine(f.w, lead); }
  let bind = max(abs(y - high * select(0.0, 1.0, a > 0.5)) - stem * 1.3, abs(q.x) - stem * 2.6); if (bind < 0.0) { return gold * grain * leadLine(-bind, lead); }
  if (vine < 0.0) { return bark * grain * mix(0.55, 1.0, ink(vine + stem * 0.8, 0.0012)) * leadLine(min(-vine, f.w), lead); }
  // Leaves and grapes in the corners between the loops.
  let corner = vec2f(abs(q.x) - w * 0.62, y - high * select(select(0.0, 0.15, lo < bough + 0.01), 1.0, a > 0.5)); let k = vec2f(i * 2.0 + f32(q.x > 0.0), t + f32(a > 0.5)); let l = fruit(vec2f(corner.x, corner.y), min(w * 0.4, high * 0.17), rnd(k, 8.0) < 0.36, k, late);
  if (!within && any(l.rgb > vec3f(0.0))) { return l.rgb * grain * leadLine(min(l.w, vine), lead); }
  let shade = 0.25 + 0.55 * rnd(vec2f(i * 3.0 + f32(q.x > 0.0), floor(q.y / 0.34)), 7.0); let cut_ = abs(fract(q.y / 0.34) - 0.5) * 0.34;
  return select(blueGlass(shade), rubyGlass(shade), red == within) * grain * mix(0.62, 1.0, painted(q, 0.5, id)) * leadLine(min(min(min(vine, bind), f.w), min(select(l.w, 9.0, within), min(cut_, edge - b))), lead);
}
/** Windows of any number of lights. */
fn lights(p: vec2f) -> vec3f {
  let n = D.sub.x; let i = clamp(floor(p.x / D.sub.y + n * 0.5), 0.0, n - 1.0); let q = vec2f(p.x - (i - (n - 1.0) * 0.5) * D.sub.y, p.y - D.arch.w); let half = D.arch.y; let k = D.rect.w; let red0 = D.sub.w > 0.5;
  // A single light has no stone to round off its head.
  let single = n < 1.5; var inside = select(abs(q.x) - half, pointed(p, D.arch.x, half, D.arch.z, D.arch.w), single && D.arch.z < 90.0);
  // Glass cut to the stonework, once the map of that has come.
  let cut_ = D.head.y > 0.0 && textureDimensions(openings).x > 1u; if (cut_) { straight = D.arch.z - D.arch.w; if (p.y > D.head.x) { let e = hole(p); if (e.kind < 0) { return vec3f(0.0); } if (e.kind == 0) { iron = 9.5; return openwork(p, e) * leadLine(e.d, 0.003); } inside = -e.d; } }
  if (k > 13.5) { return tree(p, q, inside, half, i, min(select(D.rect.z, D.head.z, cut_), D.rect.z) - D.arch.w); }
  if (k > 9.5 && k < 10.5) { return storied(q, inside, half, i); }
  if (k > 10.5) { return grisaille(q, select(abs(q.x) - half, inside, cut_), vec2f(i, 0.0)); }
  if (p.y > D.arch.z - half * 0.2 && !single && !cut_) { return tracery(p); }
  let tall = select(select(D.arch.z - half * 0.2, D.head.z, cut_), D.rect.z, single) - D.arch.w;
  if (single && half > 0.55) {
    // As wide as it is, it holds several saints side by side, in a border of leaves.
    let b = clamp(half * 0.16, 0.08, 0.2); if (-inside < b) { return leafage(-inside, select(q.y, q.x, q.y < b && -inside > q.y - 0.001), b, D.more.x); }
    let h = half - b; let many = max(2.0, round(h / 0.46)); let w = h / many; let j = clamp(floor((q.x + h) / (2.0 * w)), 0.0, many - 1.0); let tiers = max(1.0, round((tall - b) / (w * 6.6))); let high = (tall - b) / tiers; let t = floor((q.y - b) / high);
    return niche(vec2f(q.x + h - (2.0 * j + 1.0) * w, q.y - b - t * high), w, high, vec2f(j + 3.0, t * 5.0 + 1.0), D.more.y + j + t * many, (i32(j) + i32(t)) % 2 == select(1, 0, red0), D.more.x > 1.5 && D.more.x < 2.5);
  }
  if (k > 6.5) {
    // Tiers of saints, filling the window.
    // Each tier starts at a bar of stone, or halfway between two that are far apart.
    let b1 = select(0.0, D.sub.z - D.arch.w + 0.1, D.sub.z > 0.0); let b2 = select(0.0, D.eye.x - D.arch.w + 0.1, D.eye.x > 0.0);
    var lo = 0.0; var hi = tall; var t = 0.0; if (b1 > 0.0) { if (q.y >= b1) { lo = b1; t = 2.0; } else { hi = b1; } } if (b2 > 0.0) { if (q.y >= b2) { lo = b2; t = 4.0; } else { hi = min(hi, b2); } }
    let parts = max(1.0, round((hi - lo) / (half * 7.8))); let high = (hi - lo) / parts; let k_ = floor((q.y - lo) / high); t += k_;
    return niche(vec2f(q.x, q.y - lo - k_ * high), half, high, vec2f(i + 3.0, t * 5.0 + 1.0), D.more.y + i + t * n, (i32(i) + i32(t)) % 2 == select(1, 0, red0), D.more.x < 2.5);
  }
  // Bands of saints in strong colour, with pale patterned glass between to let in the day.
  let long = select(tall, min(tall, D.arch.z - D.arch.w + half * 1.4), cut_); let tiers = max(1.0, round(long / 3.3)); let every = long / tiers; let t = min(floor(q.y / every), tiers - 1.0); let y = q.y - t * every; let high = min(every * 0.68, half * 8.0);
  if (y > every * 0.14 && y < every * 0.14 + high) { return niche(vec2f(q.x, y - every * 0.14), half, high, vec2f(i + 2.0, t * 5.0 + 2.0), D.more.y + i + t * n, (i32(i) + i32(t)) % 2 == select(1, 0, red0), false); }
  return grisaille(q, select(abs(q.x) - half, inside, cut_), vec2f(i, 0.0)) * leadLine(min(abs(y - every * 0.14), abs(y - every * 0.14 - high)), 0.004);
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
/** The whole window, at a place given in metres. */
fn window(p: vec2f) -> vec3f {
  iron = 9.0; straight = 0.0;
  var c = vec3f(0.0);
  if (D.rect.w > 12.5 && D.rect.w < 13.5) { c = star(p); } else if (D.rect.w > 11.5 && D.rect.w < 12.5) { c = rose(p); } else if (D.rect.w > 5.5) {
    if (D.rect.w > 7.5 && D.rect.w < 8.5) { c = mosaic(p); } else if (D.rect.w > 8.5 && D.rect.w < 9.5) { c = weather(p); } else { c = lights(p); }
  } else if (D.rect.w > 0.5 && D.rect.w < 2.5) {
    for (var i = 0.0; i < D.sub.x; i += 1.0) {
      let q = vec2f(p.x - (i - (D.sub.x - 1.0) * 0.5) * D.sub.y, p.y);
      let d = pointed(q, D.arch.x, D.arch.y, D.arch.z + select(0.0, D.sub.z, i == 1.0 && D.sub.x > 2.5), D.arch.w);
      if (d < 0.0) { if (D.rect.w > 1.5) { c = storied(q - vec2f(0.0, D.arch.w), d, D.arch.x, i); } else { c = grisaille(q, d, vec2f(i, 0.0)); } }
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
        if (light < 0.0) { c = storied(q - vec2f(0.0, D.arch.w), light, D.sub.x, side * 0.5 + 0.5); }
      } else if (D.rect.w > 2.5) { c = weather(p); } else { c = mosaic(p); }
      c *= smoothstep(0.03, 0.034, bars) * smoothstep(0.03, 0.034, mullion);
    }
  }
  // Iron bars that hold the panels.
  if (iron > 8.0 && iron < 9.2) { iron = abs(fract(p.y / 0.56) - 0.5) * 0.56; }
  return c * smoothstep(0.007, 0.009, iron);
}
@fragment fn fs(in: Out) -> @location(0) vec4f {
  let step_ = vec2f(dpdx(in.uv.x), dpdy(in.uv.y)); let n = i32(D.more.w); var c = vec3f(0.0);
  for (var i = 0; i < n * n; i++) { let uv = D.part.xy + (in.uv + (vec2f(f32(i % n), f32(i / n)) + 0.5 - 0.5 * f32(n)) / f32(n) * step_) * D.part.zw; c += window(vec2f((uv.x * 2.0 - 1.0) * D.rect.x, mix(D.rect.z, D.rect.y, uv.y))); }
  return vec4f(c / f32(n * n), 1.0);
}

@group(0) @binding(1) var above: texture_2d<f32>;
@group(0) @binding(2) var soft: sampler;
@fragment fn shrink(in: Out) -> @location(0) vec4f { return textureSampleLevel(above, soft, in.uv, 0.0); }
