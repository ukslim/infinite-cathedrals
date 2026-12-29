import { describe, expect, it } from 'vitest';
import { along, BLADE_FLOATS, growCapital, packBlades, type V3 } from '../src/capital';
import { turnedParts } from '../src/lathe';
import { stream } from '../src/rng';

const salts = Array.from({ length: 200 }, (_, i) => `salt ${i}`);
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

describe('streams', () => {
  it('depend on the address only', () => {
    const a = stream('x', 'pier', 1).next();
    stream('x', 'pier', 2).next();
    expect(stream('x', 'pier', 1).next()).toBe(a);
    expect(stream('x', 'pier', 2).next()).not.toBe(a);
    expect(stream('y', 'pier', 1).next()).not.toBe(a);
  });
  it('are spread evenly', () => {
    const n = 20000, bins = new Array(10).fill(0);
    for (let i = 0; i < n; i++) bins[Math.floor(stream('s', i).next() * 10)]++;
    for (const b of bins) expect(Math.abs(b - n / 10)).toBeLessThan(n / 100);
  });
});

describe('capital', () => {
  it('is the same for the same salt and differs for another', () => {
    expect(packBlades(growCapital('a').blades)).toEqual(packBlades(growCapital('a').blades));
    expect(packBlades(growCapital('a').blades)).not.toEqual(packBlades(growCapital('b').blades));
  });
  it('makes sound blades that fit the grid and the shader', () => {
    let most = 0;
    for (const s of salts) {
      const c = growCapital(s), f = packBlades(c.blades);
      most = Math.max(most, c.blades.length);
      expect(f.length).toBe(c.blades.length * BLADE_FLOATS);
      expect(f.every(Number.isFinite)).toBe(true);
      for (const b of c.blades) {
        expect(dot(b.t, b.t)).toBeCloseTo(1, 5);
        expect(dot(b.n, b.n)).toBeCloseTo(1, 5);
        expect(dot(b.t, b.n)).toBeCloseTo(0, 5);
        for (let u = 0; u <= 1; u += 0.1) {
          const { p } = along(b, u);
          expect(Math.max(Math.abs(p[0]), Math.abs(p[1])) + Math.max(b.t0, b.t1, u > 0.95 ? b.bead : 0), s).toBeLessThan(0.338); // the grid ends at 0.34
          expect(p[2], s).toBeGreaterThan(-0.04); // roots are cut off inside the ring, at -0.014
          expect(p[2], s).toBeLessThan(0.325);
        }
      }
    }
    expect(most).toBeLessThanOrEqual(256);
    console.log('most blades', most);
  });
  it('has turned parts that face outwards', () => {
    for (const s of salts.slice(0, 20)) {
      const { vertices: v, index } = turnedParts(growCapital(s));
      const bits = new Uint32Array(v.buffer), at = (i: number): V3 => [v[i * 4], v[i * 4 + 1], v[i * 4 + 2]];
      const normal = (i: number): V3 => {
        const b = bits[i * 4 + 3], x = ((b & 32767) / 32767) * 2 - 1, y = (((b >>> 15) & 32767) / 32767) * 2 - 1, z = 1 - Math.abs(x) - Math.abs(y);
        return z >= 0 ? [x, y, z] : [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1), z];
      };
      let wrong = 0, all = 0;
      for (let i = 0; i < index.length; i += 3) {
        const [a, b, c] = [at(index[i]), at(index[i + 1]), at(index[i + 2])], e = b.map((x, k) => x - a[k]), g = c.map((x, k) => x - a[k]);
        const n: V3 = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
        if (Math.hypot(...n) < 1e-9) continue;
        all++;
        if (dot(n, normal(index[i])) < 0) wrong++;
      }
      expect(wrong / all, s).toBeLessThan(0.001);
    }
  });
});
