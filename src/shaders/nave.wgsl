// The stone, floor and glass of the nave.
@group(1) @binding(0) var mirrored: texture_2d<f32>;   // the room upside down, for the floor
@group(1) @binding(1) var inscription: texture_2d_array<f32>; // lettering: 1 where it is cut
@group(1) @binding(2) var pool: texture_2d<f32>;       // the room upside down, for the table of water
@group(1) @binding(3) var painting: texture_2d_array<f32>; // coats of arms and hatchments

struct In { @location(0) p: vec3f, @location(1) n: vec2f, @location(2) kind: u32, @location(3) uv: vec2f, @builtin(instance_index) i: u32 }
// Centroid: at the edge of a triangle smaller than a pixel, plain interpolation runs far outside the values at its corners.
struct Out { @builtin(position) @invariant clip: vec4f, @location(0) @interpolate(perspective, centroid) p: vec3f, @location(1) @interpolate(perspective, centroid) n: vec3f, @location(2) @interpolate(perspective, centroid) uv: vec2f, @location(3) @interpolate(perspective, centroid) open: f32, @location(4) @interpolate(flat) material: u32, @location(5) @interpolate(flat) layer: i32 }
fn unpack(e: vec2f) -> vec3f {
  let o = e * 2.0 - 1.0;
  var n = vec3f(o, 1.0 - abs(o.x) - abs(o.y));
  if (n.z < 0.0) { n = vec3f((1.0 - abs(n.yx)) * select(vec2f(-1.0), vec2f(1.0), n.xy >= vec2f(0.0)), n.z); }
  return normalize(n);
}
fn emit(v: In, p: vec3f) -> Out { return Out(F.view * vec4f(p, 1.0), p, unpack(v.n), v.uv, f32((v.kind >> 8u) & 255u) / 255.0, v.kind & 255u, i32((v.kind >> 16u) & 255u)); }
@vertex fn vs(v: In) -> Out { return emit(v, v.p + vec3f(0.0, (F.clere.w + f32(v.i)) * F.bay, 0.0)); }
@vertex fn vsOnce(v: In) -> Out { return emit(v, v.p); }

/** For the pass that lays down depth alone. */
@fragment fn fsNothing() -> @location(0) vec4f { return vec4f(0.0); }

struct Surface { colour: vec3f, rough: f32, n: vec3f }
fn joint(d: f32, px: f32) -> f32 { return (1.0 - smoothstep(0.0012, 0.0032 + px, d)) * min(0.006 / px, 1.0); }
/** Squared blocks in level courses. Returns tone, joint and a number for the block. */
fn courses(u: f32, z: f32, high: f32, wide: f32, px: f32) -> vec3f {
  let row = floor(z / high); let r = hash3(vec3i(i32(row), 7, 1));
  let w = wide * (0.8 + 0.5 * r); let s = u / w + r * 7.0; let k = floor(s);
  let id = hash3(vec3i(i32(row), i32(k), 3));
  let split = 0.5 + 0.12 * (id - 0.5);
  let d = min(min(fract(z / high), 1.0 - fract(z / high)) * high, min(fract(s), 1.0 - fract(s)) * w);
  return vec3f(id, joint(d, px), split);
}
fn lettering(in: Out, foot: vec2f) -> f32 { return textureSampleLevel(inscription, filtered, in.uv, in.layer, log2(max(max(foot.x * 1024.0, foot.y * 2048.0), 1.0))).r; }
fn surface(in: Out, n0: vec3f, px: f32, foot: vec2f) -> Surface {
  let p = in.p; let warmth = F.planes.w;
  let shift = 13.7; // so that noise cells do not line up with the axes
  var s = limestone(p + shift, px, warmth);
  var tone = 0.5; var gap = 0.0; var tooled = 0.5; var rough = 0.85;
  var n = n0;
  switch (in.material) {
    case 1u: { let m = marble(p + shift, px); return Surface(m.colour, 0.34, n); }
    case 0u: { let c = courses(in.uv.x, p.z, 0.29, 0.62, px); tone = c.x; gap = c.y; tooled = 0.8; }
    case 2u: {
      let k = floor(in.uv.x / 0.37 + 0.45); tone = hash3(vec3i(i32(k), i32(floor(p.x * 0.7)), 5));
      let f = abs(fract(in.uv.x / 0.37 + 0.45) - 0.5); gap = joint((0.5 - f) * 0.37, px); tooled = 0.3;
    }
    case 3u: {
      // Flagstones: rows across the nave, some of dark stone.
      let row = floor(p.y / 0.64 + 0.27); let r = hash3(vec3i(i32(row), 91, 2));
      let w = 0.62 + 0.36 * r; let t = p.x / w + r * 5.0; let k = floor(t); let id = hash3(vec3i(i32(row), i32(k), 17));
      var d = min(min(fract(p.y / 0.64 + 0.27), 1.0 - fract(p.y / 0.64 + 0.27)) * 0.64, min(fract(t), 1.0 - fract(t)) * w);
      var c = calm(s.colour) * mix(vec3f(1.0), F.stone.rgb, 0.5) * mix(vec3f(0.66, 0.65, 0.62), vec3f(0.9, 0.84, 0.76), id) * 0.86;
      if (F.stone.w < 0.5 && id > 0.92) { c = marble(p + shift, px).colour * 1.6 + 0.05; }
      if (F.stone.w > 1.5) {
        // Black and white marble laid cornerwise, or with small black squares at the corners of big pale ones.
        let g = select(vec2f(p.x + p.y, p.x - p.y) * 1.25, p.xy / 0.62, F.stone.w > 2.5); let cell = floor(g + 0.5); let f = abs(g - cell);
        let grey = mix(vec3f(0.5, 0.49, 0.46), vec3f(0.64, 0.62, 0.57), hash3(vec3i(vec2i(cell), 31))) * (0.88 + 0.2 * noise(vec3f(p.xy * 5.0 + 4.0 * noise(vec3f(p.xy * 2.0, 1.0)), 2.0)));
        let black = marble(p + shift, px).colour * 1.3 + 0.03;
        if (F.stone.w > 2.5) {
          let q = abs(fract(g) - 0.5); let corner = 1.0 - q.x - q.y; // zero at the corners of the squares
          c = select(grey, black, corner < 0.2); d = min(abs(corner - 0.2) * 0.44, select(9.0, (0.5 - max(q.x, q.y)) * 0.62, corner > 0.2));
        } else { c = select(grey, black, (i32(cell.x) + i32(cell.y)) % 2 != 0); d = (0.5 - max(f.x, f.y)) * 0.57; }
      }
      let worn = noise(vec3f(p.xy * 2.1, 4.0)) * 0.6 + noise(vec3f(p.xy * 9.0, 8.0)) * 0.4;
      rough = 0.2 + 0.22 * worn + 0.1 * id;
      n = normalize(n + vec3f((hash3(vec3i(i32(row), i32(k), 23)) - 0.5) * 0.007, (hash3(vec3i(i32(row), i32(k), 29)) - 0.5) * 0.007, 0.0) + (vec3f(noise(vec3f(p.xy * 5.0, 1.0)), noise(vec3f(p.xy * 5.0, 2.0)), 0.5) - 0.5) * 0.006);
      gap = joint(d, px);
      // A ledger stone, if this bay has one.
      let slab = F.bays[bayOf(p.y)].ledger; let hold_ = vec2f(slab.z, slab.z * 2.0);
      let q = (p.xy - slab.xy) / max(hold_, vec2f(0.01));
      if (slab.w >= 0.0 && all(abs(q) < vec2f(1.0))) {
        let at = vec2f(q.x, -q.y) * 0.5 + 0.5; let page = i32(slab.w);
        let l = log2(max(px * f32(textureDimensions(inscription).x) / (2.0 * slab.z), 1.0));
        let cut = textureSampleLevel(inscription, filtered, at, page, l).r;
        let e = vec2f(1.0 / 1024.0, 0.0);
        let gx = textureSampleLevel(inscription, filtered, at + e.xy, page, l).r - textureSampleLevel(inscription, filtered, at - e.xy, page, l).r;
        let gy = textureSampleLevel(inscription, filtered, at + e.yx, page, l).r - textureSampleLevel(inscription, filtered, at - e.yx, page, l).r;
        c = (vec3f(0.052, 0.054, 0.055) + 0.03 * noise(vec3f(p.xy * 6.0, 6.0 + slab.w))) * mix(1.0, 2.6, cut); // letters show paler
        rough = mix(0.22 + 0.12 * worn, 0.8, cut);
        n = normalize(vec3f(gx * 0.7, -gy * 0.7, 1.0));
        gap = joint(min((1.0 - abs(q.x)) * hold_.x, (1.0 - abs(q.y)) * hold_.y), px);
      }
      return Surface(mix(c, c * 0.3, gap * 0.8), mix(rough, 0.9, gap), n);
    }
    case 4u: {
      let c = courses(in.uv.x + 3.0, in.uv.y, 0.17, 0.42, px); tone = c.x; gap = c.y * 0.7; tooled = 0.5;
      // Limewash, thin and uneven; the stones show through.
      let wash = F.aisle.w * smoothstep(0.1, 0.5, noise(p * 1.3) * 0.6 + noise(p * 4.0) * 0.4);
      s.colour = mix(s.colour, vec3f(0.78, 0.745, 0.66), wash); gap *= 1.0 - 0.6 * wash; tone = mix(tone, 0.5, wash * 0.7);
      if (F.endAt.w > 0.0) {
        // Painted to look like finer masonry than it is: double red lines, and a flower on each block. Much of it has gone.
        let row = floor(in.uv.y / 0.36); let g = vec2f(in.uv.x / 0.78 + 0.5 * (row - 2.0 * floor(row * 0.5)), in.uv.y / 0.36);
        let f = (fract(g) - 0.5) * vec2f(0.78, 0.36); let e = min(0.39 - abs(f.x), 0.18 - abs(f.y));
        let thin = min(0.007 / px, 1.0);
        var paint = (1.0 - smoothstep(0.0025, 0.0045 + px, abs(e - 0.012))) * thin;
        let r = length(f); let petal = 0.034 + 0.016 * cos(atan2(f.y, f.x) * 5.0);
        paint = max(paint, (1.0 - smoothstep(0.0, 0.003 + px, r - petal)) * smoothstep(0.008, 0.012 + px, r));
        paint = max(paint, (1.0 - smoothstep(0.002, 0.004 + px, abs(f.x - 0.012 * sin(f.y * 40.0)))) * step(f.y, -0.03) * step(-0.12, f.y) * thin);
        let kept = smoothstep(0.42, 0.6, noise(p * 0.9 + 20.0) * 0.55 + noise(p * 5.0) * 0.3 + noise(p * 21.0) * 0.15);
        s.colour = mix(s.colour, vec3f(0.42, 0.1, 0.055), paint * kept * F.endAt.w);
      }
    }
    case 6u: {
      let v = noise(p * 7.0 + 3.0 * noise(p * 3.0)); let vein = smoothstep(0.05, 0.0, abs(v - 0.5)) * noise(p * 11.0);
      return Surface(mix(vec3f(0.74, 0.69, 0.6), vec3f(0.42, 0.25, 0.16), vein * 0.6), 0.42, n);
    }
    case 7u, 8u: {
      // White marble: nearly plain, with thin grey veins.
      let w = p + 0.12 * vec3f(noise(p * 6.0), noise(p * 6.0 + 30.0), noise(p * 6.0 + 60.0)); let v = noise(w * 5.0 + 9.0);
      var c = mix(vec3f(0.7, 0.69, 0.66), vec3f(0.42, 0.43, 0.44), smoothstep(0.035, 0.0, abs(v - 0.5)) * 0.5 * noise(p * 9.0)) * (0.94 + 0.1 * noise(p * 2.0));
      if (in.material == 8u) { c = mix(c, vec3f(0.035, 0.032, 0.03), lettering(in, foot) * (0.75 + 0.25 * noise(p * 160.0))); }
      return Surface(c, 0.42, n);
    }
    case 9u: { let cut = lettering(in, foot); return Surface(mix(vec3f(0.022, 0.022, 0.024), vec3f(0.62, 0.42, 0.13) * (0.7 + 0.5 * noise(p * 120.0)), cut), mix(0.26, 0.4, cut), n); }
    case 10u: { return Surface(vec3f(0.028, 0.027, 0.027) * (0.7 + 0.7 * noise(p * 90.0)), 0.48, n); }
    case 11u: { return Surface(vec3f(0.95, 0.66, 0.26), 0.3, n); }
    case 12u: { return Surface(vec3f(0.78, 0.72, 0.58), 0.45, n); }
    case 14u: { return Surface(vec3f(0.006, 0.007, 0.007), 0.05, n); }
    case 15u: {
      let l = log2(max(max(foot.x, foot.y) * f32(textureDimensions(painting).x), 1.0));
      let c = textureSampleLevel(painting, filtered, in.uv, in.layer, l).rgb;
      // Old paint: dulled, crazed, and flaked away in places to the wood or stone.
      let gone = smoothstep(0.7, 0.78, noise(p * 13.0 + 4.0) * 0.6 + noise(p * 55.0) * 0.4);
      return Surface(mix(c * vec3f(0.86, 0.82, 0.74) * (0.8 + 0.3 * noise(p * 30.0)), s.colour * 0.7, gone * 0.8), 0.55, n);
    }
    case 16u: { return Surface(vec3f(0.13, 0.12, 0.13), 0.18, n); }
    default: {}
  }
  s.colour = calm(s.colour) * F.stone.rgb;
  var c = s.colour * (0.9 + 0.22 * tone) * mix(vec3f(1.0), vec3f(1.03, 0.98, 0.9), hash3(vec3i(i32(tone * 997.0), 3, 3)));
  c *= 0.93 + 0.14 * noise(vec3f(p.xy * 0.9, p.z * 0.35)); // damp, soot and cleaning
  c = mix(c, c * vec3f(0.62, 0.58, 0.52), gap);
  if (px < 0.004) {
    let e = max(0.0004, px * 0.7); let q = p + shift;
    let h = relief(q, px, tooled);
    let g = vec3f(relief(q + vec3f(e, 0.0, 0.0), px, tooled), relief(q + vec3f(0.0, e, 0.0), px, tooled), relief(q + vec3f(0.0, 0.0, e), px, tooled)) - h;
    n = normalize(n - (g - n * dot(g, n)) / e);
  }
  return Surface(c, rough, n);
}

fn gloss(n: vec3f, v: vec3f, l: vec3f, rough: f32) -> f32 {
  let h = normalize(v + l); let a = rough * rough; let nh = max(dot(n, h), 0.0); let k = nh * nh * (a * a - 1.0) + 1.0;
  return (0.04 + 0.96 * pow(1.0 - max(dot(h, v), 0.0), 5.0)) * a * a / (PI * k * k) * 0.25;
}
/** Bright pixels are held back before samples are averaged, or edges against windows would stay jagged. Undone in `post.wgsl`. */
fn hold(c: vec3f) -> vec4f { let e = clamp(c, vec3f(0.0), vec3f(4000.0)); return vec4f(e / (1.0 + max(e.r, max(e.g, e.b))), 1.0); }

@fragment fn fs(in: Out) -> @location(0) vec4f {
  let foot = fwidth(in.uv); // before any branch, as derivatives must be
  if (F.extra.x > 0.5 && in.p.z < F.endGlass.w + 0.004) { discard; }
  if (in.material == 13u) { return hold(mix(vec3f(5.0, 2.6, 0.9), vec3f(3.2, 1.1, 0.22), in.uv.y) * (0.35 + 0.65 * smoothstep(0.0, 0.3, in.uv.y))); }
  let away = F.eye - in.p; let far = length(away); let v = away / far; let px = F.pixel * far;
  let n0 = normalize(in.n);
  let s = surface(in, n0, px / max(abs(dot(n0, v)), 0.25), foot);
  let j = fract(hash3(vec3i(vec2i(in.clip.xy), 0)) + F.wander);
  var c = s.colour * (ambient(in.p, n0, s.colour, in.open, j) * (0.82 + 0.18 * dot(s.n, n0)) + lamps(in.p, s.n) / PI * mix(in.open, 1.0, 0.4));
  let near = candleLight(in.p, s.n);
  c += s.colour * near / PI * mix(clamp(in.open, 0.0, 1.0), 1.0, 0.3);
  let metal = in.material == 11u || in.material == 16u;
  if (metal) { // no colour of its own, only what it reflects
    let r = reflect(-v, s.n); let hall = bounceAt(in.p + n0 * 0.2);
    c = s.colour * (along(hall, r, 0.95) * 1.1 + near * 0.12);
  }
  if (in.material == 12u) { c += vec3f(1.0, 0.45, 0.13) * 0.55 * exp(-in.uv.y / 0.022); } // wax glows below its flame
  let nl = dot(s.n, F.sun);
  if (nl > 0.0 && dot(n0, F.sun) > -0.05) {
    let q = in.p + n0 * 0.012;
    let g = sunThrough(q);
    if (max(g.r, max(g.g, g.b)) > 0.001) {
      let e = F.sunColour * g * sunShadow(q, j) * tombSun(q) * nl;
      c += e * select(s.colour / PI + gloss(s.n, v, F.sun, s.rough), s.colour * gloss(s.n, v, F.sun, 0.3) * 8.0, metal);
    }
  }
  let f = 0.04 + 0.96 * pow(1.0 - max(dot(s.n, v), 0.0), 5.0);
  if (in.material == 3u && F.extra.x < 0.5) {
    // The floor is polished by feet, not by machines: reflections stretch and soften.
    let uv = in.clip.xy / F.extra.zw + (s.n.xy) * vec2f(0.9, 1.6) * vec2f(dot(F.right.xy, vec2f(1.0)), 1.0) * 0.5;
    let lod = clamp(1.6 + s.rough * 9.0, 0.0, 6.0);
    var r = vec3f(0.0);
    for (var i = 0; i < 4; i++) { let a = (f32(i) + j) * 1.5708; let out = sqrt((f32(i) + fract(j * 7.31)) * 0.25) * 1.3; r += textureSampleLevel(mirrored, filtered, uv + vec2f(cos(a), sin(a) * 1.8) * out * s.rough * 0.018, lod * 0.6).rgb; }
    c += r * 0.25 * f * (1.0 - s.rough * 0.8);
  } else if (in.material == 14u) {
    if (F.extra.x < 0.5) {
      // Water, all but still. What it shows is the hall drawn a second time from under its surface.
      let ripple = (vec2f(noise(vec3f(in.p.xy * 3.0, 1.0)), noise(vec3f(in.p.xy * 3.0, 7.0))) - 0.5) * 0.0012;
      c = c * 0.5 + textureSampleLevel(pool, filtered, in.clip.xy / F.extra.zw + ripple, 0.0).rgb * f;
    }
  } else if (s.rough < 0.5 && !metal) { let r = reflect(-v, s.n); c += along(bounceAt(in.p + n0 * 0.25), r, 1.0) * min(f, 0.35) * in.open; }
  return hold(c);
}

// Glass: the sky behind it, coloured. Lead and paint are in the picture; the surface has a faint shine of its own.
struct Pane { @builtin(position) clip: vec4f, @location(0) p: vec3f, @location(1) @interpolate(flat) which: u32 }
@vertex fn vsGlass(@builtin(vertex_index) k: u32, @builtin(instance_index) i: u32) -> Pane {
  let which = i % 4u; let upper = which >= 2u; let side = select(1.0, -1.0, (which & 1u) == 1u);
  let r = select(F.aisle, F.clere, upper);
  let q = vec2f(f32(k & 1u), f32((k >> 1u) & 1u)); // a strip
  let p = vec3f(side * (select(F.planes.x, F.planes.y, upper) + 0.012), (q.x * 2.0 - 1.0) * r.x + (F.clere.w + f32(i / 4u)) * F.bay, mix(r.y, r.z, q.y));
  return Pane(F.view * vec4f(p, 1.0), p, which);
}
/** The sky as old glass shows it: bent and mottled, never flat. */
fn behindGlass(d: vec3f, p: vec3f) -> vec3f {
  let wave = vec3f(noise(p * 9.0 + 80.0), noise(p * 9.0), noise(p * 9.0 + 40.0)) - 0.5;
  return outside(normalize(d + wave * 0.25)) * (0.62 + 0.3 * noise(p * 30.0)) * 0.75;
}
@fragment fn fsGlass(in: Pane) -> @location(0) vec4f {
  let away = F.eye - in.p; let far = length(away); let d = -away / far;
  let upper = in.which >= 2u; let north = (in.which & 1u) == 1u;
  let slant = max(abs(d.x), 0.2);
  let c = glassAt(in.p.y, in.p.z, upper, north, F.pixel * far * 0.8 / sqrt(slant));
  var l = c * behindGlass(d, in.p);
  l += vec3f(0.012) * along(bounceAt(in.p - vec3f(sign(in.p.x) * 0.4, 0.0, 0.0)), vec3f(-sign(in.p.x), 0.0, 0.0), 0.6667) * 3.0;
  return hold(l);
}

/** The end walls are one mesh, drawn twice; the second is turned to face it. */
@vertex fn vsEnd(v: In) -> Out {
  let s = select(1.0, -1.0, v.i == 1u);
  var o = emit(v, vec3f(v.p.x * s, F.endAt[v.i] + v.p.y * s, v.p.z));
  o.n = vec3f(o.n.xy * s, o.n.z);
  return o;
}
@vertex fn vsEndGlass(@builtin(vertex_index) k: u32, @builtin(instance_index) i: u32) -> Pane {
  let r = F.ends[i % 3u]; let end = i / 3u; let s = select(1.0, -1.0, end == 1u);
  let q = vec2f(f32(k & 1u), f32((k >> 1u) & 1u));
  let p = vec3f(r.x + (q.x * 2.0 - 1.0) * r.y, F.endAt[end] - s * (F.endAt.z + 0.01), mix(r.z, r.w, q.y));
  return Pane(F.view * vec4f(p, 1.0), p, 4u + i);
}
@fragment fn fsEndGlass(in: Pane) -> @location(0) vec4f {
  let away = F.eye - in.p; let far = length(away); let d = -away / far; let end = (in.which - 4u) / 3u;
  let uv = vec2f(in.p.x / (2.0 * F.endGlass.x) + 0.5, (F.endGlass.z - in.p.z) / (F.endGlass.z - F.endGlass.y));
  let lod = log2(max(F.pixel * far * 0.8 * f32(textureDimensions(glass).y) / (F.endGlass.z - F.endGlass.y), 1.0));
  return hold(textureSampleLevel(glass, filtered, uv, 4 + i32(end), lod).rgb * behindGlass(d, in.p));
}

struct Shade { @builtin(position) clip: vec4f }
/** Looking along the sun, squashed so that one bay fills the width of the map and wraps. */
@vertex fn vsShadow(v: In) -> Shade {
  let q = onShadow(v.p + vec3f(0.0, (f32(v.i) - 6.0) * F.bay, 0.0));
  return Shade(vec4f(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, q.z, 1.0));
}
