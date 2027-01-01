/** The pavement of the eastern arm: a carpet of small pieces laid between the stalls and before the high altar. `pavement.wgsl` draws it; this says where it lies and how it is set out. */
import { stream } from '../rng';
import { ALTAR, BACK, REACH, altarAt, choirOf } from './choir';
import type { Plan } from './plan';

export const PAVINGS = ['plain', 'cosmati', 'inlaid', 'encaustic', 'revived'] as const;
export interface Pavement {
  kind: (typeof PAVINGS)[number];
  /** Where it begins between the stalls, where it widens in front of the altar, and where it ends at the altar's steps. */ from: number; wide: number; to: number;
  /** Half its width between the stalls, and beyond them. */ half: number; broad: number;
  /** Whatever differs between one pavement and the next follows from this, 0 to 1. */ seed: number; /** 0 as good as new, 1 worn hollow. */ wear: number;
}
export function pavementOf(p: Plan): Pavement {
  const { kind, year } = p.history.pavement, c = choirOf(p), g = stream(p.salt, 'quire', 'pavement'), desks = BACK - REACH;
  return { kind, from: c.from + 0.05, wide: c.to + 0.12, to: altarAt(p) - ALTAR.reach - 0.03, half: desks - 0.03, broad: BACK, seed: g.next(), wear: year > 1700 ? g.range(0.12, 0.3) : g.range(0.6, 1) };
}
/** As the shader has it: see `pave` in light.wgsl. */
export const packPavement = (v: Pavement) => [v.from, v.wide, v.to, PAVINGS.indexOf(v.kind), v.half, v.broad, v.seed, v.wear];
