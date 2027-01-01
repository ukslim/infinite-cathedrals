// Cuts the stone: finds which blades matter in each brick of 8 x 8 x 8 points, measures distances, and wraps a mesh round the result.
@group(0) @binding(2) var<storage, read_write> lists: array<u32>;
@group(0) @binding(3) var<storage, read_write> dist: array<f32>;
@group(0) @binding(4) var<storage, read_write> cellVertex: array<u32>;
@group(0) @binding(5) var<storage, read_write> verts: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> index: array<u32>;
struct Counts { verts: atomic<u32>, index: atomic<u32>, longest: atomic<u32>, bricks: atomic<u32> }
@group(0) @binding(7) var<storage, read_write> counts: Counts;
@group(1) @binding(0) var shade: texture_storage_3d<rgba16float, write>;

const FAR = 0xffffffffu;
fn bricks() -> vec3u { return P.dims / 8u; }
fn listAt(b: vec3u) -> u32 { let n = bricks(); return (b.x + n.x * (b.y + n.y * b.z)) * strideOf(); }
fn at(c: vec3u) -> u32 { return c.x + P.dims.x * (c.y + P.dims.y * c.z); }
fn place(c: vec3f) -> vec3f { return P.lo + c * P.voxel; }

@compute @workgroup_size(4, 4, 4) fn classify(@builtin(global_invocation_id) b: vec3u) {
  if (any(b >= bricks())) { return; }
  let p = place(vec3f(b * 8u) + 3.5);
  let h = P.voxel * 4.5 * 1.7321 * 1.15; // half a brick and a voxel to spare
  var near = bell(p);
  if (P.whole == 1u) { near = min(near, turned(p)); }
  var ds: array<f32, 384>;
  var cut = false; // something is taken away here, so what lies under the surface may show
  for (var i = 0u; i < P.blades; i++) { ds[i] = blade(p, i); if (blades[i].w.w < 2.5) { near = min(near, ds[i]); } else if (ds[i] < h + 0.004) { cut = true; } }
  let l = listAt(b);
  if (P.whole == 0u && near > h + 0.013) { lists[l] = FAR; lists[l + 1u] = bitcast<u32>(near); return; }
  var n = 0u; let room = strideOf() - 2u; let depth = select(max(near, -h), h, cut);
  for (var i = 0u; i < P.blades; i++) {
    if (ds[i] - h <= depth + h + blades[i].c.z) { if (n < room) { lists[l + 2u + n] = i; } n++; }
  }
  lists[l] = min(n, room);
  atomicMax(&counts.longest, n);
  atomicAdd(&counts.bricks, 1u);
}

fn field(p: vec3f, l: u32) -> f32 {
  var d = bell(p);
  let n = min(lists[l], strideOf() - 2u); // never trust a marker as a count
  for (var k = 0u; k < n; k++) { let i = lists[l + 2u + k]; let e = blade(p, i); if (blades[i].w.w > 2.5) { d = -smin(-d, e, blades[i].c.z); } else { d = smin(d, e, blades[i].c.z); } }
  d = max(d, -0.014 - p.z); // everything ends inside the ring
  if (P.whole == 1u) { d = min(d, turned(p)); }
  return d;
}

@compute @workgroup_size(8, 8, 4) fn measure(@builtin(global_invocation_id) c: vec3u) {
  let l = listAt(c / 8u);
  // Not select(): that works out both sides.
  if (lists[l] == FAR) { dist[at(c)] = 1.0; return; }
  dist[at(c)] = field(place(vec3f(c)), l);
}
@compute @workgroup_size(8, 8, 4) fn measureShade(@builtin(global_invocation_id) c: vec3u) {
  textureStore(shade, c, vec4f(field(place(vec3f(c)), listAt(c / 8u)), 0.0, 0.0, 0.0));
}

fn slopeAt(p: vec3f, l: u32) -> vec3f {
  let e = vec2f(1.0, -1.0) * 0.0005;
  return (e.xyy * field(p + e.xyy, l) + e.yyx * field(p + e.yyx, l) + e.yxy * field(p + e.yxy, l) + e.xxx * field(p + e.xxx, l)) / (4.0 * 0.0005 * 0.0005);
}
fn packNormal(n: vec3f, material: u32) -> u32 {
  var o = n.xy / (abs(n.x) + abs(n.y) + abs(n.z));
  if (n.z < 0.0) { o = (1.0 - abs(o.yx)) * select(vec2f(-1.0), vec2f(1.0), o >= vec2f(0.0)); }
  let q = vec2u(round((clamp(o, vec2f(-1.0), vec2f(1.0)) * 0.5 + 0.5) * 32767.0));
  return q.x | (q.y << 15u) | (material << 30u);
}

const CORNER = array<vec3u, 8>(vec3u(0, 0, 0), vec3u(1, 0, 0), vec3u(0, 1, 0), vec3u(1, 1, 0), vec3u(0, 0, 1), vec3u(1, 0, 1), vec3u(0, 1, 1), vec3u(1, 1, 1));
const EDGE = array<vec2u, 12>(vec2u(0, 1), vec2u(2, 3), vec2u(4, 5), vec2u(6, 7), vec2u(0, 2), vec2u(1, 3), vec2u(4, 6), vec2u(5, 7), vec2u(0, 4), vec2u(1, 5), vec2u(2, 6), vec2u(3, 7));

/** One vertex in every cell that the surface passes through, moved on to the true surface. */
@compute @workgroup_size(8, 8, 4) fn vertices(@builtin(global_invocation_id) c: vec3u) {
  if (any(c + 1u >= P.dims)) { return; }
  var d: array<f32, 8>;
  var mask = 0u;
  for (var i = 0u; i < 8u; i++) { d[i] = dist[at(c + CORNER[i])]; if (d[i] < 0.0) { mask |= 1u << i; } }
  if (mask == 0u || mask == 255u) { return; }
  var sum = vec3f(0.0);
  var n = 0.0;
  for (var i = 0u; i < 12u; i++) {
    let e = EDGE[i];
    if ((d[e.x] < 0.0) != (d[e.y] < 0.0)) { sum += mix(vec3f(CORNER[e.x]), vec3f(CORNER[e.y]), d[e.x] / (d[e.x] - d[e.y])); n += 1.0; }
  }
  let first = place(vec3f(c) + sum / n);
  var p = first;
  var l = listAt(c / 8u);
  if (lists[l] == FAR) { l = listAt((c + 1u) / 8u); }
  if (lists[l] == FAR) { return; }
  var g = slopeAt(p, l);
  for (var k = 0; k < 2; k++) {
    p -= g * field(p, l) / max(dot(g, g), 0.2);
    p = clamp(p, first - 0.6 * P.voxel, first + 0.6 * P.voxel);
    g = slopeAt(p, l);
  }
  let id = atomicAdd(&counts.verts, 1u);
  if (id >= P.maxVerts) { return; }
  verts[id] = vec4f(p, bitcast<f32>(packNormal(normalize(g + vec3f(1e-9)), 0u)));
  cellVertex[at(c)] = id;
}

/** A quad across every edge of the grid that the surface cuts. */
@compute @workgroup_size(8, 8, 4) fn faces(@builtin(global_invocation_id) c: vec3u) {
  if (any(c + 1u >= P.dims) || any(c == vec3u(0u))) { return; }
  let a = dist[at(c)] < 0.0;
  let X = array<vec3u, 3>(vec3u(1, 0, 0), vec3u(0, 1, 0), vec3u(0, 0, 1));
  for (var i = 0u; i < 3u; i++) {
    if ((dist[at(c + X[i])] < 0.0) == a) { continue; }
    let u = X[(i + 1u) % 3u];
    let v = X[(i + 2u) % 3u];
    let q = vec4u(cellVertex[at(c - u - v)], cellVertex[at(c - v)], cellVertex[at(c)], cellVertex[at(c - u)]);
    let k = atomicAdd(&counts.index, 6u);
    if (k + 6u > P.maxIndex) { return; }
    let o = select(q.xwzy, q, a);
    index[k] = o.x; index[k + 1u] = o.y; index[k + 2u] = o.z; index[k + 3u] = o.x; index[k + 4u] = o.z; index[k + 5u] = o.w;
  }
}
