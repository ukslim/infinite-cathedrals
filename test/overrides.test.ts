import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { overridesOf } from '../src/overrides';

const code = (...files: string[]) => files.map((f) => readFileSync(`src/shaders/${f}.wgsl`, 'utf8')).join('\n'), list = (c: string, entry: string) => [...overridesOf(c, entry)].join(' ');

describe('switches of the shaders', () => {
  it('are found only where an entry point can reach them', () => {
    const small = 'override A: bool; /* fn no() { B } */ override B: bool = true; // B\nfn deep() -> f32 { if (A) { return 1.0; } return 0.0; }\nfn mid() { deep(); }\n@fragment fn one() { mid(); }\n@fragment fn two() { }';
    expect([list(small, 'one'), list(small, 'two')]).toEqual(['A', '']); expect(() => overridesOf(small, 'none')).toThrow();
  });
  it('are not all used by the glass, or by the shadow map: setting the rest stops the page on an older iPad', () => {
    const light = code('stone', 'light', 'nave');
    expect(list(light, 'fs')).toBe('CROSSING EAST ASIDE WALK'); expect(list(light, 'fsGlass')).toBe('CROSSING ASIDE WALK'); expect(list(light, 'vsWide')).toBe('ASIDE WALK'); expect(list(code('stone', 'light', 'post'), 'haze')).toBe('CROSSING EAST ASIDE WALK'); expect(list(code('stone', 'light', 'probes'), 'gather')).toBe('CROSSING EAST ASIDE WALK');
  });
  it('are never set on a pipeline by hand', () => { expect(readFileSync('src/nave/renderer.ts', 'utf8').match(/constants:/g)).toHaveLength(1); });
});
