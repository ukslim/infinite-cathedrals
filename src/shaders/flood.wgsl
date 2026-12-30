// Distance from every voxel to the nearest stone surface, by jump flooding. Wraps along y if asked.
struct Job { dims: vec3u, step: u32, voxel: vec3f, wraps: f32, stone: vec4f } // stone: its tint, and how far up the texture to write
@group(0) @binding(0) var<uniform> J: Job;
@group(0) @binding(1) var<storage, read> cells: array<u32>;   // material + 1 where stone passes, or 0; bit 8: open air
@group(0) @binding(2) var<storage, read> was: array<u32>;
@group(0) @binding(3) var<storage, read_write> now: array<u32>;
@group(0) @binding(4) var result: texture_storage_3d<rgba16float, write>;
const NONE = 0xffffffffu;
fn at(c: vec3u) -> u32 { return c.x + J.dims.x * (c.y + J.dims.y * c.z); }
fn pack(c: vec3u) -> u32 { return c.x | (c.y << 10u) | (c.z << 20u); }
fn gap(c: vec3u, s: u32) -> f32 {
  var d = vec3f(vec3i(c) - vec3i(vec3u(s & 1023u, (s >> 10u) & 1023u, s >> 20u)));
  let n = f32(J.dims.y);
  if (J.wraps > 0.5) { d.y -= n * round(d.y / n); }
  return length(d * J.voxel);
}
@compute @workgroup_size(4, 4, 4) fn start(@builtin(global_invocation_id) c: vec3u) {
  if (any(c >= J.dims)) { return; }
  now[at(c)] = select(NONE, pack(c), (cells[at(c)] & 255u) != 0u);
}
@compute @workgroup_size(4, 4, 4) fn spread(@builtin(global_invocation_id) c: vec3u) {
  if (any(c >= J.dims)) { return; }
  var best = was[at(c)];
  var d = 1e9;
  if (best != NONE) { d = gap(c, best); }
  let n = vec3i(J.dims);
  for (var i = 0; i < 27; i++) {
    var q = vec3i(c) + (vec3i(i % 3, (i / 3) % 3, i / 9) - 1) * i32(J.step);
    if (q.x < 0 || q.z < 0 || q.x >= n.x || q.z >= n.z) { continue; }
    if (J.wraps > 0.5) { q.y = ((q.y % n.y) + n.y) % n.y; } else if (q.y < 0 || q.y >= n.y) { continue; }
    let s = was[at(vec3u(q))];
    if (s == NONE) { continue; }
    let e = gap(c, s);
    if (e < d) { d = e; best = s; }
  }
  now[at(c)] = best;
}
const COLOUR = array<vec3f, 9>(vec3f(0.55, 0.505, 0.44), vec3f(0.08, 0.078, 0.068), vec3f(0.55, 0.505, 0.44), vec3f(0.38, 0.35, 0.30), vec3f(0.6, 0.565, 0.505), vec3f(0.5, 0.455, 0.39), vec3f(0.7, 0.66, 0.58), vec3f(0.1, 0.057, 0.031), vec3f(0.055, 0.095, 0.022));
@compute @workgroup_size(4, 4, 4) fn finish(@builtin(global_invocation_id) c: vec3u) {
  if (any(c >= J.dims)) { return; }
  let s = was[at(c)];
  var colour = vec3f(0.0); var d = 4.0;
  if (s != NONE) {
    d = gap(c, s);
    let kind = min((cells[at(vec3u(s & 1023u, (s >> 10u) & 1023u, s >> 20u))] & 255u) - 1u, 8u);
    colour = COLOUR[kind];
    if (kind != 1u && kind != 3u && kind < 6u) { colour *= J.stone.rgb; } // not marble, floor, alabaster or oak
  }
  textureStore(result, c + vec3u(0u, 0u, u32(J.stone.w)), vec4f(colour, select(-d, d, (cells[at(c)] & 256u) != 0u)));
}
