// The dial of the clock in the north transept (`clock.ts`), drawn at every pixel, so that it stays sharp under the binoculars and its hands can go round.
// F.clock: the hour by the sun outside, 0 to 24; the age of the moon in days; the kind of dial, from 1; a number that varies the colours.
// `uv` and `q` are how far a point lies to the right of the middle and above it, over the dial's own radius, and `wear` is half that radius in metres; angles run clockwise from the top.
struct Paint { c: vec3f, gold: f32, tilt: vec2f, px: f32 }
fn lay(d: f32, px: f32) -> f32 { return clamp(0.5 - d / px, 0.0, 1.0); }
fn coat(a: Paint, d: f32, c: vec3f) -> Paint { var b = a; let k = lay(d, a.px); b.c = mix(a.c, c, k); b.gold = mix(a.gold, 0.0, k); b.tilt *= 1.0 - k; return b; }
/** Gold leaf, its edge rounded over by `soft`, towards `away`. */
fn leafed(a: Paint, d: f32, away: vec2f, soft: f32) -> Paint { var b = a; let k = lay(d, a.px); b.c = mix(a.c, vec3f(1.0, 0.72, 0.3), k); b.gold = mix(a.gold, 1.0, k); b.tilt = mix(a.tilt, away * smoothstep(-soft, 0.0, d) * 0.7, k); return b; }
fn shaded(a: Paint, d: f32, soft: f32, k: f32) -> Paint { var b = a; b.c *= 1.0 - k * smoothstep(soft, -soft, d); return b; }
fn bar(p: vec2f, a: vec2f, b: vec2f, r: f32) -> f32 { let v = b - a; let w = p - a; return length(w - v * clamp(dot(w, v) / dot(v, v), 0.0, 1.0)) - r; }
fn slab(p: vec2f, half: vec2f) -> f32 { let d = abs(p) - half; return max(d.x, d.y); }
/** How far from a letter I, V or X, one unit high, about its middle. Thick and thin strokes, as a broad brush leaves them. */
fn romanLetter(p: vec2f, k: u32) -> f32 {
  let foot = abs(abs(p.y) - 0.475) - 0.025;
  if (k == 1u) { return min(slab(p, vec2f(0.062, 0.5)), max(foot, abs(p.x) - 0.14)); }
  if (k == 2u) { return min(min(max(abs(p.x + 0.13 + p.y * 0.26) - 0.068, abs(p.y) - 0.5), max(abs(p.x - 0.13 - p.y * 0.26) - 0.03, abs(p.y) - 0.5)), max(abs(p.y - 0.475) - 0.025, abs(abs(p.x) - 0.26) - 0.12)); }
  return min(min(max(abs(p.x + p.y * 0.52) - 0.072, abs(p.y) - 0.5), max(abs(p.x - p.y * 0.52) - 0.03, abs(p.y) - 0.5)), max(foot, abs(abs(p.x) - 0.26) - 0.11));
}
/** A number from 1 to 12, as clocks have it: IIII, not IV. Two bits for each letter, the last one lowest. */
fn roman(p: vec2f, n: u32) -> f32 {
  const SAID = array<u32, 13>(0u, 1u, 5u, 21u, 85u, 2u, 9u, 37u, 149u, 7u, 3u, 13u, 53u); const WIDE = array<f32, 4>(0.0, 0.3, 0.74, 0.76);
  var wide = 0.0; for (var i = 0u; i < 4u; i++) { wide += WIDE[(SAID[n] >> (2u * i)) & 3u]; }
  var at = wide * 0.5; var d = 9.0; for (var i = 0u; i < 4u; i++) { let k = (SAID[n] >> (2u * i)) & 3u; if (k > 0u) { at -= WIDE[k] * 0.5; d = min(d, romanLetter(p - vec2f(at, 0.0), k)); at -= WIDE[k] * 0.5; } }
  return d;
}
/** Ink of a number from the sheet of them that `inscriptions.ts` writes: 1 to 30, then 35 to 60 by fives. `p` is in heights of the figures. */
fn figure(p: vec2f, n: i32, sheet: i32, px: f32) -> f32 {
  let i = select(n - 1, 30 + (n - 35) / 5, n > 30); let cell = vec2f(f32(i % 6), f32(i / 6)); if (max(abs(p.x), abs(p.y)) > 0.8) { return 0.0; }
  return written((cell + 0.5 + vec2f(p.x, -p.y) * 0.6) * vec2f(1.0 / 6.0, 0.125), sheet, log2(max(px * 100.0 * f32(textureDimensions(inscription).x) / 1024.0, 1.0)));
}
/** Where the nearest of `n` marks round a circle is: its number, from 0 at the top, then the point as it stands there, outward being up. */
fn round_(q: vec2f, n: f32, r: f32) -> vec3f { let a = atan2(q.x, q.y); let i = round(a / TURN * n); let b = i / n * TURN; let s = sin(b); let c = cos(b); return vec3f(i - n * floor(i / n), q.x * c - q.y * s, q.x * s + q.y * c - r); }
const TURN = 6.2831853;
fn way(a: f32) -> vec2f { return vec2f(sin(a), cos(a)); }
fn turnedTo(q: vec2f, a: f32) -> vec2f { let d = way(a); return vec2f(q.x * d.y - q.y * d.x, dot(q, d)); }
fn petals(p: vec2f) -> f32 {
  let x = abs(p.x); let lens = length(vec2f(x + 0.62, p.y - 0.16)) - 0.77; // the middle leaf
  let v = vec2f(x, p.y) - vec2f(0.36, 0.08); let a = atan2(v.y, -v.x); let side = select(max(abs(length(v) - 0.235) - 0.09 * smoothstep(3.0, 0.3, a), 0.06 - length(v)), 0.2, a < -0.9 || a > 2.9); // one on each side, curling outwards
  return min(min(lens, side), min(slab(p + vec2f(0.0, 0.24), vec2f(0.3, 0.055)), length(vec2f(x + 0.2, p.y + 0.4)) - 0.3));
}
/** A star or a sun: straight and waving rays by turns, if `waves`. */
fn rays(p: vec2f, n: f32, inner: f32, outer: f32, waves: f32) -> f32 { let r = length(p); let a = atan2(p.x, p.y) + waves * 0.11 * sin(r / outer * 11.0); let f = abs(fract(a / TURN * n + 0.5) - 0.5) * 2.0; return (r - mix(outer, inner, pow(f, 0.72))) * 0.5; }
/** The moon as it stands tonight: a ball, half silver and half black. */
fn moon(a: Paint, p: vec2f, r: f32, age: f32) -> Paint {
  let e = p / r; let z = sqrt(max(0.0, 1.0 - dot(e, e))); let f = age / 29.5306 * TURN; let lit = e.x * sin(f) - z * cos(f); var b = shaded(a, length(p + vec2f(-0.018, 0.03)) - r, 0.03, 0.5); let k = lay(length(p) - r, a.px); let day = smoothstep(-0.02 - a.px / r, 0.02 + a.px / r, lit);
  b.c = mix(b.c, mix(vec3f(0.02, 0.022, 0.03), vec3f(0.78, 0.77, 0.72) * (1.0 - 0.22 * smoothstep(0.5, 0.75, noise(vec3f(e * 2.1, 4.0)))), day), k); b.gold = mix(b.gold, 0.0, k); b.tilt = mix(b.tilt, e * 0.95, k); return b;
}
fn planks(q: vec2f, px: f32) -> f32 { let f = abs(fract(q.y * 2.3 + 0.37) - 0.5); return (1.0 - 0.45 * smoothstep(0.494 - px * 2.3, 0.5, f)) * (0.94 + 0.12 * noise(vec3f(q.x * 3.0, q.y * 40.0, 3.0))); }
const CREAM = vec3f(0.66, 0.6, 0.45); const INK = vec3f(0.018, 0.015, 0.014); const RED = vec3f(0.36, 0.05, 0.03); const WHITE = vec3f(0.62, 0.6, 0.53);

/** As at Exeter: the sun goes round the earth once a day, and the moon once a month. */
fn planets(q: vec2f, px: f32, sheet: i32) -> Paint {
  let blue = select(vec3f(0.045, 0.2, 0.42), select(vec3f(0.035, 0.17, 0.12), vec3f(0.03, 0.07, 0.24), F.clock.w < 0.25), F.clock.w < 0.5); var a = Paint(blue * planks(q, px), 0.0, vec2f(0.0), px); let r = length(q); let out = q / max(r, 1e-4);
  let hours = F.clock.x / 24.0 * TURN + PI; let age = F.clock.y; let month = PI + age / 30.0 * TURN;
  // Two rings with numbers on them, and a plain one round the earth.
  for (var i = 0; i < 3; i++) { let at = array<f32, 3>(1.0, 0.63, 0.3)[i]; let w = array<f32, 3>(0.042, 0.036, 0.036)[i]; a = shaded(a, abs(length(q + vec2f(-0.012, 0.02)) - at) - w, 0.02, 0.4); a = coat(a, abs(r - at) - w, RED); a = leafed(a, abs(r - at) - w * 0.42, out * sign(r - at), 0.012); if (i < 2) { let t = round_(q, array<f32, 2>(96.0, 30.0)[i], at); a = coat(a, max(abs(t.y) - 0.004, abs(t.z) - w * 0.42), INK); } }
  let h = round_(q, 24.0, 1.0); a = shaded(a, length(h.yz + vec2f(0.0, 0.01)) - 0.078, 0.014, 0.4); a = coat(a, length(h.yz) - 0.074, INK); a = coat(a, length(h.yz) - 0.07, CREAM); a = coat(a, roman(h.yz / 0.066, u32((i32(h.x) + 11) % 12 + 1)) * 0.066, INK);
  let d = round_(-q, 30.0, 0.63); let day = select(i32(d.x), 30, i32(d.x) == 0); let own = vec2f(d.y, d.z); a = coat(a, length(own) - 0.054, INK); a = coat(a, length(own) - 0.051, CREAM); a.c = mix(a.c, INK, figure(own / 0.062, day, sheet, px / 0.062));
  // The earth, which stays where it is, and a pointer from it to the day of the moon.
  let m = turnedTo(q, month); a = coat(a, max(bar(m, vec2f(0.0), vec2f(0.0, 0.56), 0.008), 0.0 - r + 0.1), INK); a = shaded(a, length(q + vec2f(-0.02, 0.035)) - 0.1, 0.03, 0.5); a = leafed(a, r - 0.1, vec2f(0.0), 0.1); a.tilt = mix(a.tilt, q / 0.1 * 0.9, lay(r - 0.1, px));
  a = moon(a, q - way(month) * 0.46, 0.085, age);
  // The sun, with a lily that points to the hour.
  let s = turnedTo(q, hours) - vec2f(0.0, 0.795); a = shaded(a, length(s + vec2f(0.0, 0.02)) - 0.13, 0.03, 0.5); a = coat(a, length(s) - 0.13, INK); a = leafed(a, abs(length(s) - 0.124) - 0.005, vec2f(0.0), 0.01); let lily = petals((s + vec2f(0.0, 0.01)) / 0.17) * 0.17; return leafed(a, lily, vec2f(0.0), 0.02);
}
/** As at Wells: a sky full of stars, with the hours round it, then the minutes, and in the middle the moon and her age. */
fn stars(q: vec2f, px: f32, sheet: i32) -> Paint {
  let r = length(q); let out = q / max(r, 1e-4); let hours = F.clock.x / 24.0 * TURN + PI; let minute = fract(F.clock.x) * TURN; let age = F.clock.y; let month = PI + age / 30.0 * TURN; let deep = select(vec3f(0.02, 0.035, 0.1), vec3f(0.03, 0.05, 0.055), F.clock.w < 0.35);
  var a = Paint(select(RED, vec3f(0.05, 0.12, 0.05), F.clock.w > 0.6) * planks(q, px), 0.0, vec2f(0.0), px); a = coat(a, r - 1.0, vec3f(0.028, 0.03, 0.032));
  // Wisps in the corners, as if the wind blew from each.
  if (r > 1.0) { let c = abs(q) - 0.9; a = leafed(a, rays(c - 0.03, 8.0, 0.035, 0.1, 0.0), vec2f(0.0), 0.02); a = coat(a, length(c - 0.03) - 0.018, RED); }
  let h = round_(q, 24.0, 0.885); let n = u32((i32(h.x) + 11) % 12 + 1); a = leafed(a, roman(h.yz / 0.125, n) * 0.125, vec2f(0.0), 0.008); let half = round_(turnedTo(q, TURN / 48.0), 24.0, 0.885); a = leafed(a, rays(half.yz, 4.0, 0.006, 0.022, 0.0), vec2f(0.0), 0.006);
  a = coat(a, abs(r - 0.735) - 0.062, CREAM * vec3f(0.9, 0.82, 0.62)); let t = round_(q, 60.0, 0.78); a = coat(a, max(abs(t.y) - 0.005, abs(t.z) - 0.014), INK); let five = round_(q, 12.0, 0.722); let m = select(i32(five.x) * 5, 60, i32(five.x) == 0); a.c = mix(a.c, INK, figure(five.yz / 0.07, m, sheet, px / 0.07));
  // The sky.
  a = coat(a, r - 0.66, deep); if (r < 0.66) { for (var k = 0; k < 2; k++) { let size = array<f32, 2>(0.115, 0.06)[k]; let g = q / size + f32(k) * 3.3; let id = vec3i(vec2i(floor(g)), k); let j = vec2f(hash3(id), hash3(id + 7)) * 0.5 - 0.25; let big = (0.16 + 0.24 * hash3(id + 13)) * size; if (hash3(id + 31) > 0.35) { a = leafed(a, rays((fract(g) - 0.5 - j) * size, 6.0, big * 0.34, big, 0.0), vec2f(0.0), 0.004); } } }
  // A plate that turns with the moon: her age on the rim, and a round window.
  a = shaded(a, length(q + vec2f(-0.012, 0.02)) - 0.44, 0.02, 0.5); a = coat(a, r - 0.44, CREAM); let d = round_(-q, 30.0, 0.392); let day = select(i32(d.x), 30, i32(d.x) == 0); a.c = mix(a.c, INK, figure(d.yz / 0.055, day, sheet, px / 0.055)); a = coat(a, r - 0.345, RED * 0.8);
  let w = turnedTo(q, month); a = leafed(a, max(abs(w.x) - (0.425 - w.y) * 0.35, 0.33 - w.y), vec2f(0.0), 0.01); let p = round_(turnedTo(q, month + PI / 6.0), 6.0, 0.24); a = leafed(a, rays(p.yz, 5.0, 0.014, 0.04, 0.0), vec2f(0.0), 0.01); a = coat(a, length(w - vec2f(0.0, 0.17)) - 0.135, deep * 0.6); a = moon(a, w_(q, month), 0.118, age); a = leafed(a, abs(length(w - vec2f(0.0, 0.17)) - 0.135) - 0.008, vec2f(0.0), 0.01); a = leafed(a, rays(w + vec2f(0.0, 0.16), 12.0, 0.05, 0.11, 1.0), vec2f(0.0), 0.02);
  for (var i = 0; i < 4; i++) { let at = array<f32, 4>(0.995, 0.805, 0.665, 0.44)[i]; a = leafed(a, abs(r - at) - 0.0085, out * sign(r - at), 0.008); }
  // A sun for the hour and a star for the minute.
  let star = turnedTo(q, minute) - vec2f(0.0, 0.735); a = shaded(a, length(star + vec2f(0.0, 0.01)) - 0.035, 0.02, 0.4); a = leafed(a, rays(star, 8.0, 0.02, 0.06, 0.0), vec2f(0.0), 0.02); let s = turnedTo(q, hours) - vec2f(0.0, 0.885); a = coat(a, length(s) - 0.122, deep * 0.5); a = leafed(a, abs(length(s) - 0.12) - 0.005, vec2f(0.0), 0.006); a = leafed(a, rays(s, 16.0, 0.065, 0.112, 1.0), vec2f(0.0), 0.02); a = coat(a, abs(length(s) - 0.056) - 0.004, RED); return a;
}
fn w_(q: vec2f, month: f32) -> vec2f { return q - way(month) * 0.17; }
/** A black face with gold on it, and two hands: a clock to be on time by. */
fn georgian(q: vec2f, px: f32, sheet: i32) -> Paint {
  let r = length(q); let ground = select(vec3f(0.016, 0.016, 0.018), vec3f(0.018, 0.035, 0.085), F.clock.w < 0.3); var a = Paint(ground * planks(q, px), 0.0, vec2f(0.0), px); let h = round_(q, 12.0, 0.69); a = leafed(a, roman(h.yz / 0.21, select(u32(h.x), 12u, h.x < 0.5)) * 0.21, vec2f(0.0), 0.008);
  let t = round_(q, 60.0, 0.855); a = leafed(a, max(abs(t.y) - 0.0045, abs(t.z) - 0.018), vec2f(0.0), 0.004); a = leafed(a, abs(abs(t.z) - 0.02) - 0.003, vec2f(0.0), 0.004); let m = select(i32(h.x) * 5, 60, h.x < 0.5); let f = figure((h.yz - vec2f(0.0, 0.245)) / 0.075, m, sheet, px / 0.075); a.c = mix(a.c, vec3f(1.0, 0.72, 0.3), f); a.gold = max(a.gold, f); let g = round_(turnedTo(q, TURN / 24.0), 12.0, 0.69); a = leafed(a, rays(g.yz, 4.0, 0.006, 0.026, 0.0), vec2f(0.0), 0.006);
  a = leafed(a, abs(r - 0.545) - 0.003, vec2f(0.0), 0.004); a = leafed(a, max(rays(q, 32.0, 0.17, 0.3, 0.0), 0.0), vec2f(0.0), 0.02); a = coat(a, r - 0.15, ground); return hands(a, q, 0.0);
}
/** Two gilded hands, and the shade they throw: a spade and a long leaf, or, later, trefoils. */
fn hands(a0: Paint, q: vec2f, late: f32) -> Paint {
  var a = a0; for (var pass_ = 0; pass_ < 2; pass_++) {
    let hour = turnedTo(q + vec2f(-0.012, 0.022) * f32(1 - pass_), F.clock.x / 12.0 * TURN); let minute = turnedTo(q + vec2f(-0.016, 0.03) * f32(1 - pass_), fract(F.clock.x) * TURN);
    let heart = vec2f(abs(hour.x), hour.y - 0.4); var d = min(bar(hour, vec2f(0.0, -0.12), vec2f(0.0, 0.36), 0.017), select(max(length(heart - vec2f(0.034, 0.0)) - 0.05, 0.0 - heart.y - 0.3), min(length(heart - vec2f(0.045, 0.0)) - 0.036, length(heart - vec2f(0.0, 0.05)) - 0.04), late > 0.5)); d = min(d, max(heart.x - (0.17 - heart.y) * 0.42, 0.0 - heart.y + 0.02)); d = max(d, 0.016 - length(heart - vec2f(0.0, 0.03)) * 1.0);
    let n = vec2f(abs(minute.x), minute.y); let long = min(max(n.x - mix(0.026, 0.006, clamp(n.y / 0.8, 0.0, 1.0)), abs(n.y - 0.3) - 0.5), min(length(n - vec2f(0.0, -0.17)) - 0.05, max(n.x - 0.01, abs(n.y + 0.1) - 0.1))); let knot = select(9.0, min(length(n - vec2f(0.032, 0.56)) - 0.028, length(n - vec2f(0.0, 0.6)) - 0.03), late > 0.5);
    let e = min(min(d, min(long, knot)), length(q) - 0.045); if (pass_ == 0) { a = shaded(a, e, 0.014, 0.6); } else { a = leafed(a, d, vec2f(0.0), 0.012); a = shaded(a, min(long, knot), 0.014, 0.3); a = leafed(a, min(min(long, knot), length(q) - 0.045), vec2f(0.0), 0.012); a = coat(a, abs(length(q) - 0.045) - 0.003, vec3f(0.12, 0.07, 0.02)); }
  } return a;
}
/** Enamel and gold, in the colours of a Victorian's Middle Ages. */
fn gothic(q: vec2f, px: f32, sheet: i32) -> Paint {
  let r = length(q); let warm = F.clock.w < 0.5; let inner = select(vec3f(0.03, 0.08, 0.25), vec3f(0.3, 0.035, 0.025), warm); let outer = select(vec3f(0.3, 0.035, 0.025), vec3f(0.025, 0.07, 0.22), warm); var a = Paint(outer, 0.0, vec2f(0.0), px);
  // Twelve lobes in the middle, sown with flowers.
  let h = round_(q, 12.0, 0.72); a = coat(a, r - 0.9, WHITE); a = coat(a, length(h.yz) - 0.172, outer); a = leafed(a, abs(length(h.yz) - 0.172) - 0.006, vec2f(0.0), 0.006); a = coat(a, length(h.yz) - 0.15, WHITE); a = coat(a, roman(h.yz / 0.148, select(u32(h.x), 12u, h.x < 0.5)) * 0.148, INK);
  let g = round_(q, 12.0, 0.455); let lobe = min(length(g.yz) - 0.1, r - 0.43); a = leafed(a, lobe - 0.016, vec2f(0.0), 0.01); a = coat(a, lobe, inner); if (lobe < 0.0) { let c = q / 0.105; let f = (fract(vec2f(c.x + c.y, c.x - c.y)) - 0.5) * 0.074; a = leafed(a, rays(f, 4.0, 0.008, 0.026, 0.0), vec2f(0.0), 0.006); } a = leafed(a, rays(q, 12.0, 0.1, 0.24, 0.0), vec2f(0.0), 0.02); a = coat(a, r - 0.1, inner);
  let t = round_(q, 60.0, 0.945); let five = i32(t.x) % 5 == 0; a = leafed(a, select(length(t.yz) - 0.01, rays(t.yz, 4.0, 0.01, 0.032, 0.0), five), vec2f(0.0), 0.006); a = leafed(a, abs(r - 0.9) - 0.007, vec2f(0.0), 0.008); a = leafed(a, abs(r - 0.99) - 0.012, vec2f(0.0), 0.008); return hands(a, q, 1.0);
}
/** The second, smaller dial over the first, for minutes only: nobody had asked for them before. */
fn minutes(q: vec2f, px: f32, sheet: i32) -> Paint {
  let r = length(q); let blue = select(vec3f(0.045, 0.2, 0.42), select(vec3f(0.035, 0.17, 0.12), vec3f(0.03, 0.07, 0.24), F.clock.w < 0.25), F.clock.w < 0.5); var a = Paint(blue * planks(q, px), 0.0, vec2f(0.0), px); let h = round_(q, 12.0, 0.79); let m = select(i32(h.x) * 5, 60, h.x < 0.5);
  a = coat(a, length(h.yz) - 0.118, INK); a = coat(a, length(h.yz) - 0.11, CREAM); a.c = mix(a.c, INK, figure(h.yz / 0.13, m, sheet, px / 0.13)); let t = round_(q, 60.0, 0.62); a = coat(a, abs(r - 0.62) - 0.026, INK); a = coat(a, max(abs(t.y) - 0.024, abs(t.z) - 0.018), CREAM); let g = round_(turnedTo(q, TURN / 8.0), 4.0, 0.72); a = leafed(a, rays(g.yz, 8.0, 0.016, 0.045, 0.0), vec2f(0.0), 0.01); a = coat(a, abs(r - 0.965) - 0.04, RED);
  let p = turnedTo(q, fract(F.clock.x) * TURN); let hand = min(max(abs(p.x) - mix(0.055, 0.012, clamp(p.y / 0.66, 0.0, 1.0)), abs(p.y - 0.33) - 0.33), rays(p - vec2f(0.0, 0.4), 8.0, 0.04, 0.095, 0.0)); a = shaded(a, hand + 0.01, 0.03, 0.4); a = leafed(a, hand, vec2f(0.0), 0.02); return leafed(a, r - 0.09, q * 6.0, 0.03);
}
fn dial(in: Out, n: vec3f, px: f32) -> Surface {
  let p = in.p; let side = normalize(cross(vec3f(0.0, 0.0, 1.0), n)); var a: Paint; var q = in.uv; let kind = i32(F.clock.z); let old = select(0.35, 1.0, kind < 3); let R = max(in.wear, 0.05) * 2.0;
  if (q.x > 15.0) { q -= vec2f(20.0, 0.0); a = minutes(q, px / R, in.layer); }
  else if (q.x > 5.0) { // the motto, its two halves one under the other at the foot of the sheet
    let u = clamp(q.x - 10.0, 0.0, 1.0); let second = u > 0.5; let ink = written(vec2f(fract(min(u, 0.9999) * 2.0), select(0.75, 0.875, second) + 0.125 * clamp(q.y, 0.0, 1.0)), in.layer, log2(max(px * 1100.0, 1.0))); a = Paint(mix(INK, vec3f(1.0, 0.72, 0.3), ink), ink, vec2f(0.0), px);
  } else { switch (kind) { case 1: { a = planets(q, px / R, in.layer); } case 2: { a = stars(q, px / R, in.layer); } case 3: { a = georgian(q, px / R, in.layer); } default: { a = gothic(q, px / R, in.layer); } } }
  // Varnish gone brown, cracks, and places where the paint has come away.
  let crack = smoothstep(0.03, 0.0, abs(noise(p * 43.0 + 1.3 * noise(p * 27.0)) - 0.5)) * smoothstep(0.45, 0.7, noise(p * 5.0 + 3.0)) * seen(0.008, px) * old; let t = mat3x3f(0.8, 0.36, 0.48, -0.6, 0.48, 0.64, 0.0, -0.8, 0.6) * p; let gone = smoothstep(0.7, 0.72, noise(t * 7.0 + 4.0) * 0.42 + noise(t.zxy * 31.0) * 0.3 + noise(t.yzx * 83.0) * 0.18 + noise(t * 190.0) * 0.1) * old; // turned, or flakes come out square
  let m = normalize(n + side * a.tilt.x + vec3f(0.0, 0.0, a.tilt.y) + (vec3f(noise(p * 21.0), noise(p * 21.0 + 7.0), noise(p * 21.0 + 19.0)) - 0.5) * 0.1);
  if (a.gold > 0.5 && gone < 0.5) { return Surface(a.c * (0.86 + 0.16 * noise(p * 23.0) + 0.08 * noise(p.zyx * 71.0 + 40.0)) * (1.0 - 0.3 * crack), -0.32, m); }
  var c = a.c * (0.84 + 0.3 * noise(p * 13.0)) * mix(vec3f(1.0), vec3f(0.95, 0.88, 0.72), old); c = mix(c, c * 0.45, crack); c = mix(c, vec3f(0.12, 0.075, 0.04) * (0.7 + 0.6 * noise(p * vec3f(9.0, 9.0, 90.0))), gone); return Surface(c, 0.45, m);
}
