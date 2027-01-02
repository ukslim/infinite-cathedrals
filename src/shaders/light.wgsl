// Everything that reaches a point in the nave: sun through the glass, its shadows, and light that has bounced.
// The nave repeats every bay, so all of this is stored for one bay and wraps along y. The eastern arm does the same. If its style is
// another, its bay is stored after the nave's in the same textures (`stack`). The crossing and transepts have a volume and a shadow map of their own,
// and so has the chapter house, bound in the place of the crossing's for whatever stands there (`ASIDE`). The cloister has another (`WALK`), under the open sky.
/** What one bay holds that others do not. */
struct Things {
  lo0: vec4f, hi0: vec4f, lo1: vec4f, hi1: vec4f, // two solid boxes, in world space, for shade; far below the floor if there are none
  ledger: vec4f,                   // centre x, y, half its width (it is twice as long), and the picture of its lettering or -1
  candles: vec4f,                  // where the flames are, and how strong
  windows: vec4f,                  // pictures in the aisle windows, south and north; how worn the ledger is
}
struct Frame {
  view: mat4x4f,
  eye: vec3f, pixel: f32,          // pixel: size of a pixel at one metre
  right: vec3f, tanX: f32, up: vec3f, tanY: f32, back: vec3f, count: f32,
  sun: vec3f, bay: f32,            // towards the sun; its x is always positive
  sunColour: vec3f, wander: f32,   // wander: changes every frame, for noise
  shear: vec4f,                    // y and z per x along the sun, and the range of z covered by the shadow map
  planes: vec4f,                   // x of the aisle glass and of the clerestory glass, height that divides them, warmth of the stone
  aisle: array<vec4f, 3>, clere: array<vec4f, 3>, // by arm (nave, eastern arm, transepts): half-width, bottom, top; for the clerestory also its picture
  lo: vec4f, size: vec4f,          // box of the volumes; lo.w: height of the warm lamps, size.w: their strength
  endAt: vec4f,                    // y of the west and east walls; limewash; strength of the painting on the vault
  mirror: vec4f,                   // height of the plane being mirrored; how many pixels are shaded for each pixel of the picture, across; the first bay drawn; seconds, for flames
  stone: vec4f,                    // tint of the walls; pattern of the floor: 0 flags with some dark, 1 flags, 2 cornerwise squares, 3 squares with small black ones
  extra: vec4f,                    // 1 when drawing a reflection; day (0..1); width and height of the picture
  cross: vec4f,                    // middle of the crossing along y, half its length along y, x where the transept's own windows begin, x of the glass in its end walls
  sides: vec4f,                    // from the middle of the transept: glass of its lower windows, glass of its clerestory; from the middle of the crossing: glass of the tower; floor of the tower
  tower: vec4f,                    // height its pictures are raised above the clerestory's, their distance from the middle of a side; bays in each transept; bays east of the crossing
  gables: array<vec4f, 2>,         // north and south: half-width, bottom, top and layer of the picture
  crossLo: vec4f, crossSize: vec4f, // box of the crossing's bounced light, about the middle of the crossing
  crossStone: vec4f,               // size of its volume of distances, which holds the south half, both ways from the middle; w: how many arms have a store of their own
  wide: array<vec4f, 3>,           // rows of the matrix that takes a point to the crossing's shadow map: across, down, towards the sun
  wideScale: vec4f,                // metres to a whole map, across, down and in depth
  asideLo: vec4f, asideSize: vec4f, // box of the chapter house's light and distances; asideLo.w: how many sides it has. When the Lady chapel is drawn, all this up to `nook` is about that, and asideLo.w is the picture in every second window, as it is in a chapter house with four walls
  asideWide: array<vec4f, 3>, asideScale: vec4f, // as `wide`, for its own shadow map
  house: vec4f,                    // middle of the chapter house, and from there to its glass and to the faces of its walls
  housePane: vec4f,                // its windows: half-width, bottom, top and picture
  nook: array<vec4f, 2>,           // 1 in the Lady chapel, 2 in a chapter house with four walls, which runs along x instead of y, and 0 in any other; where its first bay starts, how long each is, and where the glass over its altar is; then that window: half-width, bottom, top and picture
  walkLo: vec4f, walkSize: vec4f,  // box of the cloister's light and distances
  walkWide: array<vec4f, 3>, walkScale: vec4f, // as `wide`, for the map that covers the cloister and what shows over it
  garth: vec4f,                    // middle of the garden, how far it reaches from there, and what is in it: 0 a cross, 1 a well, 2 a labyrinth
  lens: vec4f, lensOf: vec4f,      // the part of a window that has been painted again, as fractions of its picture; which picture, and the layer where that part is
  clock: vec4f,                    // the hour by the sun, 0 to 24; the age of the moon in days; the kind of dial, 0 for none (CLOCKS in clock.ts); a number that varies its colours
  pave: array<vec4f, 2>,           // the pavement of the eastern arm: where it starts between the stalls, where it widens, where it ends, and its kind (PAVINGS in pavement.ts, 0 none); half its width before and after it widens, its seed, and how worn it is
  trace: array<vec4f, 3>,          // what shows in the stone (traces.ts): middle of an old fire across and along, how far its heat reached and how high; then 1 if on both sides of the nave, where newer stone begins (west of there) and which, and a seed for the masons' marks; then where there are most of those
  places: array<vec4f, 160>,       // where each piece stands: cos and sin of its turn, then the move
  bays: array<Things, 23>,         // eleven of the nave, five of the eastern arm, seven across the transepts from north to south
  pages: array<vec4u, 64>,         // a byte for each inscription, then for each painted board: where in its texture it is
}
@group(0) @binding(0) var<uniform> F: Frame;
@group(0) @binding(1) var volume: texture_3d<f32>;      // colour of the nearest surface, and distance to it (negative inside stone)
@group(0) @binding(2) var bounceR: texture_3d<f32>;     // light arriving: mean, then its lean along x, y, z
@group(0) @binding(3) var bounceG: texture_3d<f32>;
@group(0) @binding(4) var bounceB: texture_3d<f32>;
@group(0) @binding(5) var wrapY: sampler;
@group(0) @binding(6) var shadowMap: texture_depth_2d;
@group(0) @binding(7) var compare: sampler_comparison;
@group(0) @binding(8) var glass: texture_2d_array<f32>; // see GLASS_LAYER in layout.ts
@group(0) @binding(9) var filtered: sampler;

@group(0) @binding(10) var half_: texture_3d<f32>;    // like volume, for the crossing
@group(0) @binding(11) var crossR: texture_3d<f32>;
@group(0) @binding(12) var crossG: texture_3d<f32>;
@group(0) @binding(13) var crossB: texture_3d<f32>;
@group(0) @binding(14) var wideMap: texture_depth_2d;

/** False in the shaders for things so far from the crossing that neither it nor light through it matters. Asking at every pixel made the nave half as slow again. */
override CROSSING: bool = true;
/** False in the shaders for the nave alone. The eastern arm is furnished, so its sunlight is checked against the crossing's shadow map, which has everything that stands there. */
override EAST: bool = true;
/** True in the shaders for the chapter house and the Lady chapel, each of which has a store of light to itself. It is bound where the crossing's would be. */
override ASIDE: bool = false;
/** True in the shaders for the cloister, its garden and the outside of the church, which have another. `ASIDE` is then true as well. */
override WALK: bool = false;
/** Distance along y from the middle of the crossing. */
fn past(y: f32) -> f32 { return y - F.cross.x; }
/** Bays east of the crossing carry on where the nave's stopped. */
fn along_(y: f32) -> f32 { return select(y, y - 2.0 * F.cross.y, y > F.cross.x); }
/** Middle of the bay of the transept that is `ax` from the middle of the crossing. */
fn armBay(ax: f32) -> f32 { return select(F.cross.z + (floor((ax - F.cross.z) / F.bay) + 0.5) * F.bay, 0.5 * (F.cross.y + F.cross.z), ax < F.cross.z); }
/** Which cell of `F.bays` a point is in. `cellOf` in layout.ts does the same. */
fn bayOf(p: vec3f) -> i32 {
  if (!CROSSING || abs(past(p.y)) >= F.cross.y) { return clamp(i32(floor(along_(p.y) / F.bay + 0.5) - F.mirror.z), 0, 15); }
  let ax = abs(p.x);
  let k = select(select(min(3, 2 + i32(floor((ax - F.cross.z) / F.bay))), 1, ax < F.cross.z), 0, ax < F.cross.y);
  return 19 + select(k, -k, p.x < 0.0);
}
/** 0 in the nave, 1 east of the crossing. */
fn armOf(y: f32) -> i32 { return select(0, 1, y > F.cross.x); }
/** Where a height (0..1) in one arm's store is in a texture that holds both, one after the other. `edge` is half a texel, to keep them apart. */
fn stack(z: f32, y: f32, edge: f32) -> f32 { if (F.crossStone.w < 1.5) { return z; } return 0.5 * (clamp(z, edge, 1.0 - edge) + f32(armOf(y))); }
fn inVolume(p: vec3f, edge: f32) -> vec3f { let v = (vec3f(p.x, along_(p.y), p.z) - F.lo.xyz) / F.size.xyz; return vec3f(v.xy, stack(v.z, p.y, edge)); }
/** Whether a place is outside the box that the cloister's light is stored for: high up, or beyond the walks; or over a roof of oak, which is too thin to keep what is stored above it from what is below. */
fn openAir(p: vec3f) -> bool { if (F.walkSize.w > 0.0) { let g = abs(p.xy - F.garth.xy); let in_ = max(g.x, g.y) - F.garth.z; if (in_ > -0.5 && p.z > F.walkLo.w + F.walkSize.w * in_) { return true; } } let v = (p - F.walkLo.xyz) / F.walkSize.xyz; return any(v < vec3f(0.0)) || any(v > vec3f(1.0)); }
fn stoneNear(p: vec3f) -> vec4f {
  if (WALK) { if (openAir(p)) { return vec4f(0.3, 0.28, 0.24, 4.0); } return textureSampleLevel(half_, filtered, (p - F.walkLo.xyz) / F.walkSize.xyz, 0.0); }
  if (ASIDE) { return textureSampleLevel(half_, filtered, (p - F.asideLo.xyz) / F.asideSize.xyz, 0.0); }
  let q = past(p.y);
  // The north wall has no doorway, so nothing there looks into the south wall's (END_DEPTH before the glass).
  if (CROSSING && abs(q) < F.cross.y + 1.6) { return textureSampleLevel(half_, filtered, vec3f(select(abs(p.x), min(-p.x, F.cross.w - 0.67), p.x < 0.0 && p.z < 4.4), q + 0.5 * F.crossStone.y, p.z - F.lo.z) / F.crossStone.xyz, 0.0); }
  return textureSampleLevel(volume, wrapY, inVolume(p, 0.002), 0.0);
}

struct Bounce { r: vec4f, g: vec4f, b: vec4f }
/** What the sky gives, on average, and what comes back up from sunlit ground and roofs. */
fn skyMean() -> vec3f { return vec3f(0.56, 0.68, 0.88) * (0.25 + 0.75 * F.extra.y); }
fn groundMean() -> vec3f { return vec3f(0.2, 0.19, 0.14) * (skyMean() + F.sunColour * max(F.sun.z, 0.0) / PI); }
/** Light in the open, high above the garden. Sunlit walls to the north of everything add some from that side. */
fn aloft() -> Bounce {
  let s = skyMean(); let g = groundMean(); let mean = (s + g) * 0.5; let lean = (s - g) * 0.75; let wall = F.sunColour * F.sun.x * 0.018;
  return Bounce(vec4f(mean.r + wall.r, -1.5 * wall.r, 0.0, lean.r), vec4f(mean.g + wall.g, -1.5 * wall.g, 0.0, lean.g), vec4f(mean.b + wall.b, -1.5 * wall.b, 0.0, lean.b));
}
fn bounceAt(p: vec3f) -> Bounce {
  if (WALK) {
    let v = (p - F.walkLo.xyz) / F.walkSize.xyz; let up = aloft(); let w = smoothstep(0.8, 1.0, v.z); if (w >= 1.0 || openAir(p)) { return up; }
    return Bounce(mix(textureSampleLevel(crossR, filtered, v, 0.0), up.r, w), mix(textureSampleLevel(crossG, filtered, v, 0.0), up.g, w), mix(textureSampleLevel(crossB, filtered, v, 0.0), up.b, w));
  }
  if (ASIDE) { let v = (p - F.asideLo.xyz) / F.asideSize.xyz; return Bounce(textureSampleLevel(crossR, filtered, v, 0.0), textureSampleLevel(crossG, filtered, v, 0.0), textureSampleLevel(crossB, filtered, v, 0.0)); }
  // The two stores of light overlap for a couple of metres, and one fades into the other.
  let q = past(p.y); let w = smoothstep(F.cross.y + 0.4, F.cross.y + 2.6, abs(q));
  var b = Bounce(vec4f(0.0), vec4f(0.0), vec4f(0.0));
  if (!CROSSING || w > 0.0) {
    let v = inVolume(p, 0.0097);
    b = Bounce(textureSampleLevel(bounceR, wrapY, v, 0.0), textureSampleLevel(bounceG, wrapY, v, 0.0), textureSampleLevel(bounceB, wrapY, v, 0.0));
    if (!CROSSING || w >= 1.0) { return b; }
  }
  let v = (vec3f(p.x, q, p.z) - F.crossLo.xyz) / F.crossSize.xyz;
  let r = textureSampleLevel(crossR, filtered, v, 0.0); let g = textureSampleLevel(crossG, filtered, v, 0.0); let c = textureSampleLevel(crossB, filtered, v, 0.0);
  return Bounce(mix(r, b.r, w), mix(g, b.g, w), mix(c, b.b, w));
}
fn along(b: Bounce, d: vec3f, k: f32) -> vec3f { let v = vec4f(1.0, d * k); return max(vec3f(dot(b.r, v), dot(b.g, v), dot(b.b, v)), vec3f(0.0)); }

/** Colour of a picture: r is its half-width, bottom and top, w the distance from its middle. `blur` is the width to average over, in metres. */
fn pane(w: f32, z: f32, r: vec3f, layer: i32, blur: f32) -> vec3f {
  let uv = vec2f(w / (2.0 * r.x) + 0.5, (r.z - z) / (r.z - r.y));
  if (any(uv <= vec2f(0.0)) || any(uv >= vec2f(1.0))) { return vec3f(0.0); }
  return textureSampleLevel(glass, filtered, uv, layer, log2(max(blur * f32(textureDimensions(glass).y) / (r.z - r.y), 1.0))).rgb;
}
/** Colour of the glass at a point on the side walls of the nave or the eastern arm. */
fn glassAt(p: vec3f, upper: bool, north: bool, blur: f32) -> vec3f {
  let y = along_(p.y); let w = y - F.bay * floor(y / F.bay + 0.5);
  let r = F.clere[armOf(p.y)]; if (upper) { return pane(w, p.z, r.xyz, i32(r.w), blur); }
  let held = F.bays[bayOf(p)].windows; // each lower window has its own picture
  return pane(w, p.z, F.aisle[armOf(p.y)].xyz, i32(select(held.x, held.y, north)), blur);
}
/** The same for the walls of the transepts and the tower. p lies on the glass, or nearly. */
fn crossGlass(p: vec3f, blur: f32) -> vec3f {
  let q = past(p.y); let ax = abs(p.x); let aq = abs(q);
  if (p.z > F.sides.w) {
    let onX = ax > aq; let w = select(ax, aq, onX) - F.tower.y;
    return pane(w, p.z - F.tower.x, vec3f(F.tower.y, F.clere[2].yz), i32(F.clere[2].w), blur);
  }
  if (ax > F.cross.w - 0.1) { let g = F.gables[select(0, 1, p.x > 0.0)]; return pane(q, p.z, g.xyz, i32(g.w), blur); }
  let w = ax - armBay(ax);
  if (p.z > F.planes.z) { return pane(w, p.z, F.clere[2].xyz, i32(F.clere[2].w), blur); }
  if (ax < F.cross.z) { return vec3f(0.0); }
  let held = F.bays[bayOf(vec3f(p.x, F.cross.x, 0.0))].windows;
  return pane(w, p.z, F.aisle[2].xyz, i32(select(held.x, held.y, q < 0.0)), blur);
}
/** In a room with four walls: how far across it a place is, and how far along. */
fn laid(v: vec2f) -> vec2f { return select(v, v.yx, F.nook[0].x > 1.5); }
/** Which side of the chapter house a place faces: the way out through it, and how far from the middle the place is in that direction. */
fn facet(r: vec2f) -> vec3f { let turn = 6.2831853 / F.asideLo.w; let a = round(atan2(r.y, r.x) / turn) * turn; let n = vec2f(cos(a), sin(a)); return vec3f(n, dot(n, r)); }
/** Colour of the glass in its walls. p lies on the glass, or nearly. */
fn houseGlass(p: vec3f, blur: f32) -> vec3f {
  if (F.nook[0].x > 0.0) {
    let q = laid(p.xy); let end = F.nook[1]; if (q.y > F.nook[0].w - 0.1) { return pane(q.x - laid(F.house.xy).x, p.z, end.xyz, i32(end.w), blur); }
    let u = (q.y - F.nook[0].y) / F.nook[0].z; let k = floor(u); if (u < 0.0) { return vec3f(0.0); }
    return pane((u - k - 0.5) * F.nook[0].z, p.z, F.housePane.xyz, i32(select(F.housePane.w, F.asideLo.w, fract(k * 0.5) > 0.25)), blur);
  }
  let r = p.xy - F.house.xy; let n = facet(r); return pane(dot(vec2f(-n.y, n.x), r), p.z, F.housePane.xyz, i32(F.housePane.w), blur);
}
fn houseRay(p: vec3f) -> Ray {
  if (F.nook[0].x > 0.0) {
    let q = laid(p.xy); let s = laid(F.sun.xy); let side = (sign(s.x) * F.house.z + laid(F.house.xy).x - q.x) / select(s.x, 1e-4, abs(s.x) < 1e-4); let t = select(side, min(side, (F.nook[0].w - q.y) / max(s.y, 1e-4)), s.y > 1e-4);
    return Ray(houseGlass(p + F.sun * t, max(t, 0.0) / 107.0), true);
  }
  // Out through the nearest of the sides that face the sun: the one that faces it most, and two on either hand.
  let r = p.xy - F.house.xy; let turn = 6.2831853 / F.asideLo.w; let first = facet(F.sun.xy).xy; let w = vec2f(cos(turn), sin(turn)); var n = first; var t = 1e5;
  for (var k = 0; k < 5; k++) {
    if (k == 3) { n = first; } if (k > 0) { let y = select(-w.y, w.y, k < 3); n = vec2f(n.x * w.x - n.y * y, n.x * y + n.y * w.x); }
    let c = dot(n, F.sun.xy); if (c > 1e-4) { t = min(t, (F.house.z - dot(n, r)) / c); }
  }
  return Ray(houseGlass(p + F.sun * t, max(t, 0.0) / 107.0), true);
}
/** What the sun shines through on its way to a point, and which shadow map tells whether anything is in the way. */
struct Ray { colour: vec3f, wide: bool }
/** Set where an arm is taken to go on for ever: when light is gathered for its store, which stands for all its bays. */
var<private> endless: bool = false;
fn dark(wide: bool) -> Ray { return Ray(vec3f(0.0), wide); }
/** The sun is a disc, so the picture blurs by 1/107 of the distance. */
fn sunRay(p: vec3f) -> Ray {
  if (WALK) { return Ray(vec3f(1.0), true); } // nothing coloured in the way
  if (ASIDE) { return houseRay(p); }
  let c = (F.planes.y - p.x) / F.sun.x; let a = (F.planes.x - p.x) / F.sun.x;
  // Where the ray would leave a building that was all nave.
  let upper = c > 0.0 && p.z + F.sun.z * c > F.planes.z; let t = select(a, c, upper); let out = p + F.sun * t; let q = past(p.y); let far = past(out.y);
  let nave = Ray(glassAt(out, upper, false, max(t, 0.0) / 107.0), EAST && !endless && q >= F.cross.y);
  if (!CROSSING || (abs(q) >= F.cross.y && q * far > 0.0 && abs(far) >= F.cross.y)) { if (!endless && (out.y < F.endAt.x || out.y > F.endAt.y)) { return dark(false); } return nave; }
  // Otherwise it passes through the crossing. First, the tower.
  let sy = select(-1.0, 1.0, F.sun.y > 0.0); let dy = sy * max(abs(F.sun.y), 1e-4);
  let up = min((F.sides.z - p.x) / F.sun.x, (sy * F.sides.z - q) / dy); let high = p + F.sun * up;
  if (up > 0.0 && high.z > F.sides.w) { return Ray(crossGlass(high, up / 107.0), true); }
  // Then the end of the south transept, or its sides.
  let end = (F.cross.w - p.x) / F.sun.x;
  var side = (sy * F.sides.y - q) / dy;
  let over = p.z + F.sun.z * side > F.planes.z;
  if (!over) { side = (sy * F.sides.x - q) / dy; }
  if (end < side) { return Ray(crossGlass(vec3f(F.cross.w, (p + F.sun * end).yz), max(end, 0.0) / 107.0), true); }
  let at = p + F.sun * side;
  if (side > 0.0 && abs(at.x) > select(F.cross.z, F.cross.y, over)) { return Ray(crossGlass(at, side / 107.0), true); }
  // Or it goes on into the nave or the eastern arm, and out through a window there.
  if (abs(far) < F.cross.y || abs(far) > F.cross.y + 4.0 * F.bay || out.y > F.endAt.y || at.x > F.planes.x) { return dark(true); }
  return Ray(nave.colour, true);
}
fn onShadow(p: vec3f) -> vec3f { return vec3f((p.y - p.x * F.shear.x) / F.bay, (p.z - p.x * F.shear.y - F.shear.z) / (F.shear.w - F.shear.z), (p.x + 13.0) / 26.0); }
fn onWide(p: vec3f) -> vec3f { let v = vec4f(p, 1.0); if (WALK) { return vec3f(dot(F.walkWide[0], v), dot(F.walkWide[1], v), dot(F.walkWide[2], v)); } if (ASIDE) { return vec3f(dot(F.asideWide[0], v), dot(F.asideWide[1], v), dot(F.asideWide[2], v)); } return vec3f(dot(F.wide[0], v), dot(F.wide[1], v), dot(F.wide[2], v)); }
fn wideSize() -> vec3f { if (WALK) { return F.walkScale.xyz; } if (ASIDE) { return F.asideScale.xyz; } return F.wideScale.xyz; }
fn unshadowed(p0: vec3f, wide: bool) -> f32 {
  if (ASIDE || ((CROSSING || EAST) && wide)) { let q = onWide(p0); if (WALK && any(abs(q - 0.5) >= vec3f(0.5))) { return 1.0; } return textureSampleCompareLevel(wideMap, compare, q.xy, q.z + 0.03 / wideSize().z); }
  let q = onShadow(vec3f(p0.x, along_(p0.y), p0.z)); return textureSampleCompareLevel(shadowMap, compare, vec2f(q.x, stack(q.y, p0.y, 0.0003)), q.z + 0.0008);
}
/** Shadow whose edge widens with the distance to whatever casts it. */
fn sunShadow(p0: vec3f, wide: bool, jitter: f32) -> f32 {
  if (ASIDE || ((CROSSING || EAST) && wide)) { return wideShadow(p0, jitter); }
  let p = vec3f(p0.x, along_(p0.y), p0.z); let q = onShadow(p);
  let size = vec2i(textureDimensions(shadowMap));
  let metre = vec2f(1.0 / F.bay, 1.0 / (F.shear.w - F.shear.z)) / max(F.sun.x, 0.3);
  var sum = 0.0; var n = 0.0;
  for (var i = 0; i < 9; i++) {
    let a = 2.4 * f32(i) + jitter * 6.283; let r = sqrt((f32(i) + 0.5) / 9.0) * 0.06;
    let uv = q.xy + vec2f(cos(a), sin(a)) * r * metre;
    let d = textureLoad(shadowMap, vec2i(i32(floor(fract(uv.x) * f32(size.x))), clamp(i32(stack(uv.y, p0.y, 0.0003) * f32(size.y)), 0, size.y - 1)), 0);
    if (d > q.z + 0.0012) { sum += d; n += 1.0; }
  }
  if (n < 0.5) { return unshadowed(p0, false); }
  let far = (sum / n - q.z) * 26.0 / F.sun.x;
  let soft = clamp(far * 0.0047, 0.0025, 0.12);
  var lit = 0.0;
  for (var i = 0; i < 14; i++) {
    let a = 2.4 * f32(i) + jitter * 6.283; let r = sqrt((f32(i) + 0.5) / 14.0) * soft;
    let at = q.xy + vec2f(cos(a), sin(a)) * r * metre; lit += textureSampleCompareLevel(shadowMap, compare, vec2f(at.x, stack(at.y, p0.y, 0.0003)), q.z + 0.0008 + r * 0.02);
  }
  return lit / 14.0;
}
/** The same in the crossing's map, which looks straight along the sun and does not wrap. */
fn wideShadow(p: vec3f, jitter: f32) -> f32 {
  let q = onWide(p); if (WALK && any(abs(q - 0.5) >= vec3f(0.499))) { return 1.0; } let size = vec2f(textureDimensions(wideMap)); let whole = wideSize(); let metre = 1.0 / whole.xy; let slack = 0.03 / whole.z;
  var sum = 0.0; var n = 0.0;
  for (var i = 0; i < 9; i++) {
    let a = 2.4 * f32(i) + jitter * 6.283; let r = sqrt((f32(i) + 0.5) / 9.0) * 0.08;
    let d = textureLoad(wideMap, vec2i(clamp((q.xy + vec2f(cos(a), sin(a)) * r * metre) * size, vec2f(0.0), size - 1.0)), 0);
    if (d > q.z + slack) { sum += d; n += 1.0; }
  }
  if (n < 0.5) { return unshadowed(p, true); }
  let soft = clamp((sum / n - q.z) * whole.z * 0.0047, 0.012, 0.16);
  var lit = 0.0;
  for (var i = 0; i < 14; i++) {
    let a = 2.4 * f32(i) + jitter * 6.283; let r = sqrt((f32(i) + 0.5) / 14.0) * soft;
    lit += textureSampleCompareLevel(wideMap, compare, q.xy + vec2f(cos(a), sin(a)) * r * metre, q.z + slack + r * 0.5 / whole.z);
  }
  return lit / 14.0;
}

/** Tombs and the like stand in one bay only, so they are not in the repeating volumes. These give their shadows. */
fn boxSun(p: vec3f, lo: vec3f, hi: vec3f) -> f32 {
  let a = (lo - p) / F.sun; let b = (hi - p) / F.sun;
  let near = max(max(min(a.x, b.x), min(a.y, b.y)), min(a.z, b.z)); let far = min(min(max(a.x, b.x), max(a.y, b.y)), max(a.z, b.z));
  return 1.0 - smoothstep(-0.02, 0.02, far - max(near, 0.002)) * step(0.002, far);
}
fn tombSun(p: vec3f) -> f32 {
  if (ASIDE || p.z > 1.3) { return 1.0; }
  let k = bayOf(p); let t = F.bays[k];
  return boxSun(p, t.lo0.xyz, t.hi0.xyz) * boxSun(p, t.lo1.xyz, t.hi1.xyz);
}
fn boxGap(p: vec3f, lo: vec3f, hi: vec3f) -> f32 { let q = max(lo - p, p - hi); return length(max(q, vec3f(0.0))) + min(max(q.x, max(q.y, q.z)), 0.0); }
fn tombGap(p: vec3f, k: i32) -> f32 { return min(boxGap(p, F.bays[k].lo0.xyz, F.bays[k].hi0.xyz), boxGap(p, F.bays[k].lo1.xyz, F.bays[k].hi1.xyz)); }

/** Light of the candle stands, which reaches a few metres. */
fn candleLight(p: vec3f, n: vec3f) -> vec3f {
  if (ASIDE && (WALK || abs(F.nook[0].x - 1.0) > 0.5)) { return vec3f(0.0); }
  var e = 0.0; let k = select(bayOf(p), 15, ASIDE); let more = select(1, 0, ASIDE); // the last cell of the eastern arm holds the candles of the Lady chapel
  for (var i = max(k - more, 0); i <= min(k + more, 22); i++) {
    let c = F.bays[i].candles;
    if (c.w <= 0.0) { continue; }
    let v = c.xyz - p; let d2 = dot(v, v);
    if (d2 > 30.0) { continue; }
    e += c.w * (0.15 + 0.85 * max(dot(n, v) / sqrt(d2 + 0.0001), 0.0)) / (d2 + 0.05) * smoothstep(30.0, 6.0, d2);
  }
  return vec3f(1.0, 0.56, 0.22) * e * 0.022;
}

/** Small lamps hidden on the ledges below the clerestory, two to a bay, aimed at the vault. Four more stand at the foot of the tower. */
fn lamp(v: vec3f, n: vec3f) -> f32 { let d2 = dot(v, v) + 0.4; return max(dot(n, v) / sqrt(d2), 0.0) * smoothstep(0.0, 1.5, -v.z) / d2; }
fn lamps(p: vec3f, n: vec3f) -> vec3f {
  if (ASIDE) { return vec3f(0.0); }
  var e = 0.0; let q = past(p.y); let ledge = F.planes.y - 1.05;
  if (!CROSSING || abs(q) >= F.cross.y) {
    let y = along_(p.y); let v = y - F.bay * floor(y / F.bay + 0.5);
    for (var s = -1.0; s < 2.0; s += 2.0) { e += lamp(vec3f(s * ledge - p.x, -v, F.lo.w - p.z), n); }
  } else if (p.z > F.sides.w) {
    for (var i = 0u; i < 4u; i++) { e += lamp(vec3f(3.7 * select(1.0, -1.0, (i & 1u) == 1u) - p.x, 3.7 * select(1.0, -1.0, i > 1u) - q, F.sides.w + 0.1 - p.z), n); }
  } else {
    let ax = max(abs(p.x), F.cross.y); let x = select(1.0, -1.0, p.x < 0.0) * armBay(min(ax, F.cross.w - 1.0));
    for (var s = -1.0; s < 2.0; s += 2.0) { e += lamp(vec3f(x - p.x, s * ledge - q, F.lo.w - p.z), n); }
  }
  return vec3f(1.0, 0.74, 0.48) * e * F.size.w;
}

fn outside(d: vec3f) -> vec3f { // sky, brighter towards the sun
  let g = max(dot(d, F.sun), 0.0);
  return (mix(vec3f(0.75, 0.83, 0.95), vec3f(0.42, 0.6, 0.95), clamp(d.z * 1.3, 0.0, 1.0)) * 0.9 + F.sunColour * (0.035 * pow(g, 6.0) + 0.5 * pow(g, 220.0))) * (0.25 + 0.75 * F.extra.y);
}

/** Light from all round, less what nearby stone blocks. `open` is how much a groove lets in. */
fn ambient(p: vec3f, n: vec3f, albedo: vec3f, shut_in: f32, jitter: f32) -> vec3f {
  let open = clamp(shut_in, 0.0, 1.0);
  let b = bounceAt(p + n * 0.22);
  let t = normalize(select(cross(n, vec3f(0.0, 0.0, 1.0)), vec3f(1.0, 0.0, 0.0), abs(n.z) > 0.99));
  let s = cross(n, t);
  var sum = vec3f(0.0); var total = 0.0;
  let start = p + n * 0.07; let k_ = bayOf(p);
  for (var i = 0; i < 5; i++) {
    let a = f32(i) * 0.5 * PI + jitter * 1.5708;
    let d = select(normalize(n * 0.6 + (t * cos(a) + s * sin(a)) * 0.8), n, i == 4);
    let w = select(0.18, 0.28, i == 4);
    var clear = 1.0;
    var r = 0.09;
    for (var k = 0; k < 4; k++) { clear = min(clear, (stoneNear(start + d * r).a + 0.03) / (r * 0.62)); r *= 1.9; }
    clear = clamp(clear, 0.0, 1.0);
    if (!ASIDE && (p.z < 1.7 || (EAST && p.z < 4.5 && past(p.y) > F.cross.y))) { clear *= clamp((tombGap(p + d * 0.35, k_) + 0.05) / 0.25, 0.25, 1.0); }
    sum += w * along(b, d, 1.0) * clear; total += w * clear;
  }
  // Light also bounces about inside grooves and corners, so they are not as dark as they are shut in.
  let shut = open * mix(1.0, 1.0 / max(1.0 - 0.4 * (1.0 - total), 0.5), 0.6);
  return sum * shut / (1.0 - albedo * (1.0 - open) * 0.8);
}
