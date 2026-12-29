/** Smooth random numbers over space, -1 to 1: for shapes that should be uneven but not jagged. */
const at = (x: number, y: number, z: number) => { let h = Math.imul(x, 0x8da6b343) ^ Math.imul(y, 0xd8163841 | 0) ^ Math.imul(z, 0xcb1ab31f | 0); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 2147483648 - 1; };
const ease = (t: number) => t * t * (3 - 2 * t), lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export function noise(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = ease(x - i), v = ease(y - j), w = ease(z - k), row = (b: number, c: number) => lerp(at(i, b, c), at(i + 1, b, c), u);
  return lerp(lerp(row(j, k), row(j + 1, k), v), lerp(row(j, k + 1), row(j + 1, k + 1), v), w);
}
