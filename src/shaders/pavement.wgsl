// The pavement of the eastern arm, set out by pavement.ts and laid over the flags by `floor` in nave.wgsl.
// Cut stone in the Roman manner: bands of small pieces that twist round discs of marble. Or tiles: old ones, with the pattern half trodden off, or a Victorian factory's.

/** One small piece: its colour, how far it is to the edge, a number of its own, and how dull it is. */
struct Bit { colour: vec3f, d: f32, id: f32, rough: f32, size: f32 }
/** Purple porphyry, green porphyry, white, yellow, black, blue glass. */
fn rock(k: i32, id: f32, p: vec2f, px: f32) -> vec3f {
  let t = vec2f(p.x * 0.83 + p.y * 0.56, p.y * 0.83 - p.x * 0.56) * 310.0; let fine = (noise(vec3f(t, t.x * 0.6 + p.y * 190.0)) * 0.6 + noise(vec3f(p.y * 430.0 + p.x * 170.0, p.x * 410.0 - p.y * 160.0, t.y * 0.7)) * 0.4 - 0.5) * seen(0.006, px); let vein = noise(vec3f(p * 9.0 + 3.0 * noise(vec3f(p * 4.0, id)), id * 40.0));
  switch (k) {
    case 0: { return mix(vec3f(0.088, 0.026, 0.03), vec3f(0.17, 0.05, 0.048), id) * (0.9 + 0.3 * vein) + vec3f(0.2, 0.13, 0.12) * smoothstep(0.13, 0.27, fine); }
    case 1: { return mix(vec3f(0.022, 0.05, 0.038), vec3f(0.06, 0.1, 0.07), id) * (0.85 + 0.35 * vein) + vec3f(0.1, 0.155, 0.1) * smoothstep(0.12, 0.26, fine); }
    case 2: { return mix(vec3f(0.5, 0.44, 0.34), vec3f(0.64, 0.6, 0.52), id) * (0.82 + 0.26 * vein); }
    case 3: { return mix(vec3f(0.44, 0.27, 0.09), vec3f(0.56, 0.4, 0.18), id) * (0.8 + 0.34 * vein); }
    case 4: { return mix(vec3f(0.024, 0.024, 0.025), vec3f(0.06, 0.055, 0.05), id) * (0.8 + 0.5 * vein); }
    default: { return mix(vec3f(0.015, 0.035, 0.13), vec3f(0.03, 0.1, 0.24), id); }
  }
}
/** Which three stones a panel is made of: two dark, and the pale one that shows them up. */
fn stones(seed: f32) -> vec3i {
  let k = i32(floor(seed * 7.99));
  if (k < 3) { return vec3i(0, 1, 2); } if (k == 3) { return vec3i(1, 0, 3); } if (k == 4) { return vec3i(0, 4, 3); } if (k == 5) { return vec3i(4, 0, 2); } if (k == 6) { return vec3i(1, 4, 2); } return vec3i(0, 1, 3);
}
/** Small pieces fitted together over the plane, `s` across, in one of seven ways. Far off they run together into one colour. */
fn fitted(q: vec2f, s: f32, kind: i32, seed: f32, px: f32) -> Bit {
  let trio = stones(seed); var role = 2; var d = 1.0; var id = vec3i(0); let g = q / s; let far = smoothstep(0.3, 0.9, px / s);
  if (kind == 0) { // a chessboard set cornerwise
    let h = vec2f(g.x + g.y, g.x - g.y) * 0.70711; let c = floor(h); let f = abs(h - c - 0.5); id = vec3i(vec2i(c), 0); role = select(2, select(0, 1, (id.x & 2) == 0), ((id.x + id.y) & 1) == 0); d = (0.5 - max(f.x, f.y)) * s;
  } else if (kind == 1) { // squares stood on their corners inside squares
    let c = floor(g); let f = g - c - 0.5; let m = abs(f.x) + abs(f.y); id = vec3i(vec2i(c), 0); d = min(abs(0.5 - m) * 0.7, 0.5 - max(abs(f.x), abs(f.y))) * s;
    if (m < 0.5) { role = (id.x + id.y) & 1; } else { id.z = 1 + select(0, 1, f.x > 0.0) + select(0, 2, f.y > 0.0); }
  } else if (kind == 2) { // squares cut across
    let c = floor(g); var f = g - c; id = vec3i(vec2i(c), 0); if (((id.x + id.y) & 1) == 1) { f.x = 1.0 - f.x; } let u = f.x + f.y - 1.0; d = min(abs(u) * 0.7, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y))) * s;
    if (u < 0.0) { role = id.y & 1; } else { id.z = 1; }
  } else if (kind == 5) { // large squares with their corners cut off, and small ones between
    let c = floor(g); let f = abs(g - c - 0.5); let m = 1.0 - f.x - f.y; id = vec3i(vec2i(c), 0); if (m < 0.3) { id = vec3i(vec2i(floor(g + 0.5)), 1); role = 2; d = (0.3 - m) * 0.7 * s; } else { role = (id.x + id.y) & 1; d = min((m - 0.3) * 0.7, 0.5 - max(f.x, f.y)) * s; }
  } else if (kind == 6) { // lozenges
    let h = vec2f(g.x + g.y * 0.57735, g.x - g.y * 0.57735); let c = floor(h); let f = abs(h - c - 0.5); id = vec3i(vec2i(c), 0); let k = ((id.x - id.y) % 3 + 3) % 3; role = k; d = (0.5 - max(f.x, f.y)) * 0.866 * s;
  } else { // triangles, or large ones with smaller ones let into them, and smaller again
    let size = select(1.0, 3.4, kind == 4); let a = (g.x - g.y * 0.57735) / size; let b = g.y * 1.1547 / size; let c = floor(vec2f(a, b)); let f = vec2f(a, b) - c; let up = f.x + f.y < 1.0; id = vec3i(vec2i(c), select(1, 0, up));
    var w = select(vec3f(1.0 - f, f.x + f.y - 1.0), vec3f(f, 1.0 - f.x - f.y), up); var k = 0.866 * s * size; d = min(w.x, min(w.y, w.z)) * k;
    if (kind == 4) {
      for (var i = 0; i < 2; i++) {
        let m = max(w.x, max(w.y, w.z)); d = min(d, abs(m - 0.5) * k); if (m < 0.5) { role = select(1, 0, (i == 0) == up); id.z += 2 + i; break; }
        let top = vec3f(select(0.0, 1.0, w.x == m), select(0.0, 1.0, w.x != m && w.y == m), select(0.0, 1.0, w.x != m && w.y != m)); w = w * 2.0 - top; k *= 0.5; id += vec3i(vec3f(top.x + 2.0 * top.y, top.z * 3.0, 0.0) * f32(7 + 30 * i));
      }
    } else if (up) { role = select(1, 0, (((id.x - id.y) % 3 + 3) % 3) == 0); }
  }
  let own = hash3(id + vec3i(0, 0, i32(seed * 977.0))); var k = trio[role]; if (own > 0.985) { k = 5; }
  let mean = (rock(trio.x, 0.5, q, 1.0) + rock(trio.y, 0.5, q, 1.0)) * 0.25 + rock(trio.z, 0.5, q, 1.0) * 0.5;
  return Bit(mix(rock(k, own, q, px), mean, far), mix(d, 1.0, far), own, select(0.16, 0.34, k >= 2), s);
}
/** The dark stone that holds it all together, in long pieces; or, in a Victorian copy, white marble. */
fn strap(q: vec3f, along: f32, d: f32, fresh: bool, px: f32) -> Bit {
  let k = floor(along / 0.83); let id = hash3(vec3i(i32(k), i32(floor(q.x * 0.7)), 5)); let e = min(d, (0.5 - abs(along / 0.83 - k - 0.5)) * 0.83);
  if (fresh) { return Bit(vec3f(0.5, 0.485, 0.45) * (0.86 + 0.22 * noise(q * 7.0 + 3.0 * noise(q * 3.0))), e, id, 0.2, 1.0); }
  return Bit(marble(q, px).colour * 1.25 + vec3f(0.03, 0.028, 0.022) * (0.5 + id) + 0.035 * noise(q * 5.0), e, id, 0.36, 1.0);
}
/** What fills a disc of the given size: one slab, a hexagon of small pieces, rays, or petals. */
fn disc(q: vec2f, size: f32, seed: f32, at: vec3f, fresh: bool, px: f32) -> Bit {
  let r = length(q); let a = atan2(q.y, q.x); let k = fract(seed * 7.0); let trio = stones(fract(seed * 31.0)); let rim = size - r; let edge = size * 0.13;
  if (k < 0.26) {
    if (rim < edge) { let n = round(size * 42.0); let t = (a / TAU + 0.5) * n; let c = floor(t); let own = hash3(vec3i(i32(c), i32(seed * 977.0), 8)); return Bit(rock(select(trio.z, trio.y, (i32(c) & 1) == 0), own, q, px), min(min(rim, edge - rim), (0.5 - abs(t - c - 0.5)) * TAU * r / n), own, 0.3, 0.05); }
    return Bit(rock(select(trio.x, 3, k > 0.18), 0.6 * seed + 0.2, q, px), rim - edge, seed, 0.14, 1.0);
  }
  if (k < 0.56) {
    let h = size * 0.82 - max(abs(q.y), abs(q.y) * 0.5 + abs(q.x) * 0.866); let t = (a / TAU) * 6.0; let c = round(t);
    if (h > 0.035) { var b = fitted(q, max(0.04, size * 0.095), select(3, select(4, 0, k > 0.48), k > 0.37), seed, px); b.d = min(b.d, h - 0.035); return b; }
    if (h > 0.0) { return Bit(rock(3, seed, q, px), min(h, 0.035 - h), seed, 0.3, 1.0); }
    return Bit(rock(select(2, 1, seed > 0.5), hash3(vec3i(i32(c), 3, i32(seed * 977.0))), q, px), min(rim, -h), seed, 0.3, 1.0);
  }
  if (k < 0.84) {
    let heart = size * 0.15; if (r < heart) { return Bit(rock(trio.x, seed, q, px), heart - r, seed, 0.16, 1.0); }
    let rings = 4.0; let n = select(16.0, 12.0, size < 0.4); let t = (r - heart) / (size - heart) * rings; let ring = min(floor(t), rings - 1.0); let f = t - ring; let u = (a / TAU) * n + 0.5 * f32(i32(ring) & 1); let c = round(u); let v = (abs(u - c) * 2.0 - (1.0 - f));
    let own = hash3(vec3i(i32(c + n) % i32(n), i32(ring) + select(0, 9, v > 0.0), i32(seed * 977.0))); let wide = TAU * r / n; let cell = (size - heart) / rings;
    let far = smoothstep(0.3, 0.9, px / wide); let col = rock(select(trio[i32(ring) & 1], trio.z, v > 0.0), own, q, px);
    return Bit(mix(col, rock(trio.z, 0.4, q, 1.0) * 0.6, far), mix(min(abs(v) * 0.5 * wide * cell / length(vec2f(cell, wide * 0.5)), min(f, 1.0 - f) * cell), 1.0, far), own, 0.28, 0.1);
  }
  let t = a / (TAU / 6.0); let b = (t - round(t)) * TAU / 6.0; let l = size * 0.92; let w = vec2f(cos(b), abs(sin(b))) * r; let petal = length(w - vec2f(0.5, -0.52) * l) - 0.7214 * l; let gore = floor(t);
  if (petal < 0.0) { var s = strap(at, 0.3, 1.0, fresh, px); s.d = min(-petal, rim); return s; }
  return Bit(rock(select(trio.x, 3, seed > 0.7), hash3(vec3i(i32(gore), 4, i32(seed * 977.0))), q, px), min(petal, rim), seed, 0.2, 1.0);
}
const TAU = 6.2831853;
/** A disc and the band of small pieces that goes round it: middle, size. */
struct Loop { at: vec2f, size: f32, id: f32 }
/** Width of a band between its two straps, and of a strap. */
const LACE = 0.115; const STRAP = 0.05; const BAND = 0.215;
fn around(q: vec2f, l: Loop) -> f32 { return length(q - l.at) - l.size; }
/** A band round a disc. `t` is how far out in it we are. */
fn band(q: vec2f, l: Loop, t: f32, at: vec3f, fresh: bool, seed: f32, px: f32) -> Bit {
  let v = q - l.at; let mid = l.size + BAND * 0.5; let a = atan2(v.y, v.x) / TAU + 0.5;
  if (t < STRAP || t > BAND - STRAP) { let e = select(t, BAND - t, t > BAND * 0.5); return strap(at, a * round(TAU * mid / 0.83) * 0.83, min(e, STRAP - e), fresh, px); }
  let s = LACE / (1.0 + floor(seed * 1.99)); let n = 2.0 * round(TAU * mid / s * 0.5); var b = fitted(vec2f(a * n * s, t - STRAP), s, 1 + i32(floor(fract(seed * 13.0) * 1.99)), fract(seed * 5.0), px); b.d = min(b.d, min(t - STRAP, BAND - STRAP - t)); return b;
}
/** Two neighbouring discs whose bands cross between them. They change places halfway, so each goes over and then under. */
fn laced(q: vec2f, a: Loop, b: Loop, both: bool, seed: f32, at: vec3f, fresh: bool, px: f32) -> Bit {
  let da = around(q, a); let db = select(9.0, around(q, b), both); if (da < 0.0) { return disc(q - a.at, a.size, fract(seed + a.id * 0.618034), at, fresh, px); } if (db < 0.0) { return disc(q - b.at, b.size, fract(seed + b.id * 0.618034), at, fresh, px); }
  let w = b.at - a.at; let v = q - a.at; let first = !both || w.x * v.y - w.y * v.x < 0.0; let ina = da < BAND; let inb = db < BAND;
  if (ina && (first || !inb)) { return band(q, a, da, at, fresh, seed, px); } if (inb) { return band(q, b, db, at, fresh, seed, px); }
  var f = fitted(q, 0.062, i32(floor(fract(seed * 17.0) * 6.99)), fract(seed * 3.0), px); f.d = min(f.d, min(da, db) - BAND); return f;
}
/** Discs in rows, each tied to those beside it. `h` is half the field. */
fn rows(q: vec2f, h: vec2f, cell: vec2f, seed: f32, at: vec3f, fresh: bool, px: f32) -> Bit {
  let n = max(vec2f(1.0), floor(2.0 * h / cell + 0.01)); let g = q / cell + n * 0.5; let c = clamp(floor(g), vec2f(0.0), n - 1.0); let size = (min(cell.x, cell.y) - BAND) * 0.5; let f = g - c - 0.5;
  let side = select(vec2f(0.0, sign(f.y)), vec2f(sign(f.x), 0.0), abs(f.x) > abs(f.y)); let o = c + side; let both = all(o > vec2f(-0.5)) && all(o < n - 0.5) && abs(dot(cell, abs(side)) - min(cell.x, cell.y)) < 0.02;
  return laced(q, Loop((c + 0.5 - n * 0.5) * cell, size, c.x * 3.0 + c.y + 1.0), Loop((o + 0.5 - n * 0.5) * cell, size, o.x * 3.0 + o.y + 1.0), both, seed, at, fresh, px);
}
/** One great disc with four about it, all in one band. */
fn five(q: vec2f, h: f32, seed: f32, at: vec3f, fresh: bool, px: f32) -> Bit {
  let k = select(0.55, 0.72, fract(seed * 23.0) > 0.5); let big = (h - 1.7071 * BAND) / ((1.0 + k) * 0.70711 + k); let small = k * big; let out = (big + small + BAND) * 0.70711; let s = select(vec2f(-1.0), vec2f(1.0), q > vec2f(0.0));
  return laced(q, Loop(vec2f(0.0), big, 0.0), Loop(s * out, small, 2.0), true, seed, at, fresh, px);
}
/** A field with a border of its own: strap, small pieces, strap. Gives what is in it for the border, and says how far inside the rest is. */
fn bordered(q: vec2f, h: vec2f, seed: f32, at: vec3f, fresh: bool, px: f32) -> Bit {
  let e = h - abs(q); let d = min(e.x, e.y); let u = select(q.x, q.y, e.x < e.y); if (d < STRAP) { return strap(at, u, min(d, STRAP - d), fresh, px); } if (d > STRAP + 0.08) { return strap(at, u, min(d - STRAP - 0.08, 2.0 * STRAP + 0.08 - d), fresh, px); }
  var b = fitted(vec2f(u, d - STRAP), 0.08, 1 + i32(floor(fract(seed * 11.0) * 1.99)), fract(seed * 29.0), px); b.d = min(b.d, min(d - STRAP, STRAP + 0.08 - d)); return b;
}
const EDGE = 0.18;
/** The whole pavement in cut stone. */
fn cosmati(p: vec2f, at: vec3f, fresh: bool, px: f32) -> Bit {
  let begin = F.pave[0].x; let wide = F.pave[0].y; let to = F.pave[0].z; let half_ = F.pave[1].x; let broad = F.pave[1].y; let seed = F.pave[1].z;
  if (p.y > wide) { // before the altar: a square with five discs, and a field on each side of it
    let h = (to - wide) * 0.5; let y = p.y - wide - h; let m = min(h, broad * 0.58); let q = vec2f(abs(p.x), y); var b: Bit; var c = vec2f(0.0); var e = vec2f(m, h); if (q.x > m) { c.x = (m + broad) * 0.5 * sign(p.x); e.x = (broad - m) * 0.5; }
    let v = vec2f(p.x, y) - c; let own = fract(seed * 3.7 + select(0.0, 0.31, q.x > m)); let i = e - EDGE; let inner = i - abs(v); if (min(inner.x, inner.y) < 0.0) { return bordered(v, e, own, at, fresh, px); }
    if (q.x <= m) { b = five(v, min(i.x, i.y), own, at, fresh, px); } else { let n = max(vec2f(1.0), round(2.0 * i / 1.1)); let cell = vec2f(min(2.0 * i.x / n.x, 2.0 * i.y / n.y)); b = rows(v, i, cell, own, at, fresh, px); }
    b.d = min(b.d, min(inner.x, inner.y)); return b;
  }
  // Between the stalls: a chain of discs up the middle, and panels on both sides.
  let long = wide - begin; let n = round(long / 1.42); let cell = long / n; let chain = cell * 0.5 + BAND * 0.5; let y = p.y - begin; let x = abs(p.x);
  if (x < chain) { return rows(vec2f(p.x, y - long * 0.5), vec2f(cell * 0.5, long * 0.5), vec2f(cell), seed, at, fresh, px); }
  let k = floor(y / cell); let v = vec2f(p.x - sign(p.x) * (chain + half_) * 0.5, y - (k + 0.5) * cell); let e = vec2f((half_ - chain) * 0.5, cell * 0.5); let inner = e - STRAP - abs(v); let d = min(inner.x, inner.y);
  if (d < 0.0) { let w = e - abs(v); return strap(at, select(v.x, v.y, w.x < w.y), min(min(w.x, w.y), -d), fresh, px); }
  let own = hash3(vec3i(i32(k), select(1, 2, fract(seed * 41.0) > 0.5 && p.x > 0.0), i32(seed * 9973.0))); var b = fitted(v, 0.05 + 0.024 * own, i32(floor(own * 6.99)), fract(own * 53.0), px); b.d = min(b.d, d); return b;
}
/** Cut stone as it is now: sunk, patched, and here and there with a piece gone. */
fn mosaic(p: vec3f, n0: vec3f, px: f32, fresh: bool) -> Surface {
  // Old pieces were cut by eye, and the whole floor has settled since.
  let wear = F.pave[1].w; let sway = (vec2f(noise(vec3f(p.xy * 21.0, 6.0)), noise(vec3f(p.xy * 21.0, 7.0))) - 0.5) * 0.011 + (vec2f(noise(vec3f(p.xy * 1.9, 6.0)), noise(vec3f(p.xy * 1.9, 7.0))) - 0.5) * 0.03;
  let b = cosmati(p.xy + sway * select(wear, 0.0, fresh), p, fresh, px); let path = smoothstep(1.1, 0.25, abs(p.x)); let trod = noise(vec3f(p.xy * 1.7, 3.0)) * 0.6 + noise(vec3f(p.xy * 8.0, 5.0)) * 0.4; let hurt = wear * (0.35 + 0.65 * trod);
  var c = b.colour * (0.9 + 0.25 * trod); c = mix(c, vec3f(dot(c, vec3f(0.3, 0.55, 0.15))) * vec3f(1.12, 1.0, 0.84) * 0.9 + 0.012, hurt * (0.45 + 0.3 * path)); c *= mix(1.0, 0.62 + 0.55 * noise(vec3f(p.xy * 47.0, 9.0)) + 0.2 * (fract(b.id * 17.3) - 0.5), 0.75 * wear);
  if (!fresh && b.size > 0.5) { let bend = noise(vec3f(p.xy * 3.1, 11.0)) + 0.12 * noise(vec3f(p.xy * 27.0, 12.0)); let split = smoothstep(0.0028 + px, 0.0004, abs(bend - 0.52) / 3.5) * min(0.005 / px, 1.0) * step(0.45, fract(b.id * 57.1)); c *= 1.0 - 0.7 * split; }
  let gone = select(0.0, 1.0, !fresh && fract(b.id * 91.7) < wear * 0.16 * smoothstep(0.42, 0.66, trod) && b.size < 0.12) * smoothstep(0.05, 0.02, px); let mortar = vec3f(0.2, 0.185, 0.155) * (0.75 + 0.4 * noise(vec3f(p.xy * 90.0, 2.0)));
  c = mix(c, mortar, gone); let gap = joint(b.d - 0.0016 * hurt * noise(vec3f(p.xy * 70.0, 1.0)), px);
  let lean = vec3f(fract(b.id * 37.3) - 0.5, fract(b.id * 73.1) - 0.5, 0.0) * 0.03 * (0.3 + wear) * smoothstep(0.03, 0.008, px); let dip = (vec3f(noise(vec3f(p.xy * 2.6, 1.0)), noise(vec3f(p.xy * 2.6, 2.0)), 0.5) - 0.5) * 0.02 * wear;
  return Surface(mix(c, mortar * 0.55, gap * 0.8), mix(b.rough + 0.2 * hurt + 0.3 * gone, 0.9, gap), normalize(n0 + lean + dip));
}
/** Plain glazed colours from a factory: red, buff, black, cream, blue, green, chocolate. */
fn glaze(k: i32) -> vec3f { switch (k) { case 0: { return vec3f(0.27, 0.07, 0.04); } case 1: { return vec3f(0.53, 0.37, 0.18); } case 2: { return vec3f(0.022, 0.022, 0.024); } case 3: { return vec3f(0.66, 0.6, 0.46); } case 4: { return vec3f(0.035, 0.065, 0.19); } case 5: { return vec3f(0.045, 0.13, 0.075); } default: { return vec3f(0.1, 0.04, 0.026); } } }
/** What the Victorians put down, by the crate: patterned tiles framed in strips of plain ones, and borders like a carpet's. */
fn encaustic(p: vec3f, n0: vec3f, px: f32) -> Surface {
  let T = 0.1524; let seed = F.pave[1].z; let own = i32(seed * 9973.0); let sanctuary = p.y > F.pave[0].y; let begin = select(F.pave[0].x, F.pave[0].y, sanctuary); let to = select(F.pave[0].y, F.pave[0].z, sanctuary); let half_ = select(F.pave[1].x, F.pave[1].y, sanctuary);
  let across = half_; let along = to - begin; let bays = max(1.0, round(along / select(2.64, 9.0, sanctuary))); let long = along / bays; let t = (p.y - begin) / long; let k = floor(t); let q = vec2f(p.x, (t - k - 0.5) * long); // Borders are counted in whole tiles from the corners, so that each corner is one tile.
  let h2 = vec2f(across, long * 0.5); let e = (h2 - abs(q)) * max(vec2f(1.0), round(h2 / T)) / h2; let d = min(e.x, e.y) * T; let u = max(select(e.x, e.y, e.x < e.y), 0.0) * T;
  let ground = select(0, 6, hash3(vec3i(own, 1, 2)) > 0.7); let bright = select(4, 5, hash3(vec3i(own, 2, 2)) > 0.5); let pale = select(1, 3, hash3(vec3i(own, 3, 2)) > 0.55);
  var tone = 0; var gap = 1.0; var figure = 9.0; var ink = pale; var id = vec3i(0, 0, 0); let blur = px + 0.0012;
  if (d < T * 2.5) { // the border: a plain strip, a row of points, a row of patterned tiles, and a strip again
    let r = d / T; let n = floor(u / T); let f = vec2f(u / T - n - 0.5, 0.0); id = vec3i(i32(n), i32(floor(r * 2.0)), 1 + select(0, 20, q.x > 0.0) + select(0, 40, q.y > 0.0));
    if (r < 0.5) { tone = 2; gap = min(r, 0.5 - r) * T; } else if (r < 1.0) { let s = u / T * 2.0; let m = abs(fract(s) - 0.5) * 2.0 - (r - 0.5) * 2.0; tone = select(pale, ground, m < 0.0); gap = min(abs(m) * 0.22 * T, min(r - 0.5, 1.0 - r) * T); id.x = i32(floor(s)); }
    else if (r < 2.0) { tone = select(ground, 2, hash3(vec3i(own, 4, 2)) > 0.6); let v = vec2f(f.x, r - 1.5); figure = inlaid(3, v * 2.0, v) * T; gap = (0.5 - max(abs(v.x), abs(v.y))) * T; }
    else { tone = bright; gap = min(r - 2.0, 2.5 - r) * T; }
  } else { // the field: squares of four patterned tiles set cornerwise, with strips between, and a small tile where those cross
    let big = select(2.5, 1.5, hash3(vec3i(own, 5, 2)) > 0.6); let g = vec2f(q.x + q.y, q.x - q.y) * 0.70711 / (T * big) + 0.5; let c = floor(g); let f = (g - c - 0.5) * big; let m = abs(f); let strip = 0.25; let i = big * 0.5 - strip; id = vec3i(vec2i(c), 2);
    let edge = (d / T - 2.5) * T;
    if (m.x < i && m.y < i) {
      let style = i32(floor(hash3(vec3i(own, 6, 2)) * 7.99)); let other = ((i32(c.x) + i32(c.y)) & 1) == 1; tone = select(ground, select(2, bright, hash3(vec3i(own, 7, 2)) > 0.5), other); let v = f / i; figure = inlaid((style + select(0, 3, other)) % 8, v, fract(v) - 0.5) * i * T * 0.98;
      gap = min(i - max(m.x, m.y), select(9.0, min(m.x, m.y), big > 2.0)) * T; id += vec3i(0, 0, select(0, 1, f.x > 0.0) + select(0, 2, f.y > 0.0));
    } else if (m.x > i && m.y > i) { tone = bright; gap = (min(m.x, m.y) - i) * T; id.z = 7; id += vec3i(vec2i(f > vec2f(0.0)), 0); }
    else { let w = select(m.x, m.y, m.y > i) - i; tone = select(pale, 2, w > strip * 0.5); gap = min(min(w, abs(w - strip * 0.5)), 9.0) * T; id.z = 8; }
    gap = min(gap, edge);
  }
  let h = hash3(id + own); let wear = F.pave[1].w * smoothstep(1.4, 0.2, abs(p.x)) * (0.5 + noise(vec3f(p.xy * 1.6, 2.0))); var c = glaze(tone) * (0.86 + 0.26 * h); c = mix(c, glaze(ink) * (0.92 + 0.14 * h), smoothstep(blur, -blur, figure));
  c = mix(c, c * 0.8 + 0.03, clamp(wear * 1.5, 0.0, 1.0)) * (0.94 + 0.12 * noise(vec3f(p.xy * 30.0, 4.0))); let g2 = joint(gap, px);
  let lean = vec3f(fract(h * 37.3) - 0.5, fract(h * 73.1) - 0.5, 0.0) * 0.009;
  return Surface(mix(c, vec3f(0.14, 0.13, 0.115), g2 * 0.75), mix(0.13 + 0.3 * wear, 0.8, g2), normalize(n0 + lean));
}
