import { expect, it } from 'vitest';
import { push, strideOf } from '../src/sticks';

it('a thumb stick ignores a resting thumb, never goes past its edge, and points where it is pushed', () => {
  expect(push(3, -4, 50)).toEqual([0, 0]); expect(push(0, 0, 50)).toEqual([0, 0]);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * Math.PI, [x, y] = push(Math.cos(a) * 400, Math.sin(a) * 400, 50); expect(Math.hypot(x, y)).toBeCloseTo(1); expect(Math.atan2(-y, x)).toBeCloseTo(Math.atan2(Math.sin(a), Math.cos(a))); }
  expect(push(0, -50, 50)[1]).toBeGreaterThan(0); // up is forwards
});
it('a stick walks as slowly as wanted and as fast as the keyboard', () => { let was = -1; for (let m = 0; m <= 1.0001; m += 0.05) { const v = strideOf(m); expect(v).toBeGreaterThan(was); was = v; } expect(strideOf(0)).toBe(0); expect(strideOf(1)).toBeCloseTo(4.2); });
