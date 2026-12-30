/** Hangs the stations of the cross: seven under the windows of each aisle, in their frames, with the small cross each must have and a plate for the writing. */
import { box, circle, cut, join, once, trace, type Profile } from '../geometry/profile';
import { M, type Material } from '../geometry/mesh';
import { gilded, RELIEF } from '../stations/finish';
import { ageOf } from '../stations/age';
import { commission, type Commission } from '../stations/commission';
import type { Plan } from './plan';
import type { Wall } from './wall';

/** Which bay and side station `n`, from 0, hangs in. A story that walks to the left starts at the east end of the north aisle and goes round by the west, and the other sort the opposite way. Either way he faces the station to come. */
export function whereIs(c: Commission, n: number): { bay: number; side: 1 | -1 } { const first = n < 7; return { bay: first ? 3 - n : n - 10, side: (first ? c.dir : -c.dir) as 1 | -1 }; }
export const orderOf = (p: Plan) => commission(p.salt, p.history.stations.artist, p.history.stations.year);

const MOULD = trace(join(box(-0.02, -1, 0.045, 0.02), circle(0.022, 0.022, 0.017), cut(box(0.0, -1, 0.045, 0.034), circle(0.012, 0.036, 0.013))), -0.012, 0, 0.09, 0.07, 0.002, 0.0002), FLAT = trace(box(-0.02, -1, 0.045, 0.045), -0.012, 0, 0.09, 0.07, 0.002, 0.0002), ROD = once(() => trace(circle(0, 0, 0.011), -0.02, -0.02, 0.02, 0.02, 0.002, 0.0002));
const fit = (m: Profile, wide: number, deep: number, off = 0): Profile => m.map((run) => run.map((q) => ({ ...q, p: [(q.p[0] / 0.045) * wide + off, (q.p[1] / 0.048) * deep] as [number, number] })));
/** How rough each medium is, as the shader counts it: matt, glassy, metal, waxed. */
const SHEEN: Record<Commission['artist'], number> = { plaster: 0, mosaic: 1, stone: 0, enamel: 1, print: 0, oak: 3, paint: 3, cast: 2, cloth: 0, steel: 3, abstract: 0 };

/** Brass that is really gold leaf on wood, and iron that is really wood stained black: both show what is under them where they are rubbed. */
const WORN = 5;

/** Builds station `n` on a wall. `foot` and `head` are the heights it has to fit between. Gives its half-width, and the height of its middle. */
export function hang(w: Wall, c: Commission, n: number, foot: number, head: number): { half: number; middle: number; tall: number } {
  const { frame: f, plate: q } = c, gothic = f.kind === 'gothic', slab = f.kind === 'none', joined = q.at === 'joined', gable = gothic ? 0.17 : 0, share = 1 / c.aspect + 2 * f.wide + q.tall + (joined ? 0 : 0.035) + gable, crown = 0.165, W = Math.min(0.84, (head - foot - crown) / share), hs = W / 2, high = W / c.aspect, tall = high + (joined ? W * q.tall : 0), wide = f.wide * W, deep = f.deep * W, spare = head - foot - crown - W * share;
  const under = q.at === 'under' ? W * (q.tall + 0.035) : 0, z0 = foot + spare / 2 + under + wide, mid = z0 + tall / 2, all = 1 / c.aspect + q.tall, cutAt = 1 / c.aspect / all, wood: Material = { oak: M.oak, gothic: M.oak, gilt: M.brass, black: M.iron, stone: M.white, steel: M.iron, none: c.artist === 'oak' ? M.oak : c.artist === 'stone' || /concrete/.test(c.medium) ? M.dressed : c.artist === 'cast' ? M.iron : M.cloth }[f.kind];
  const layer = n + 16 * (/concrete/.test(c.medium) ? 0 : SHEEN[c.artist]), wear = (RELIEF[c.artist] / 0.1) * 0.5 + (gilded(c) ? 0.5 : 0), front = w.n(1, 0, 0);
  /** Part of the sheet, on the wall. u and v are its corners there. */
  const sheet = (s0: number, s1: number, lo: number, hi: number, d: number, u0: number, u1: number, v0: number, v1: number) => { const was = w.b.wear; w.b.wear = 0; w.b.grid(2, 2, M.station, (i, j) => ({ p: w.p(d, i ? s1 : s0, j ? lo : hi), n: front, u: i ? u1 : u0, v: j ? v1 : v0, open: 1, layer, wear })); w.b.wear = was; };
  const old = ageOf(c.artist, c.year); w.b.wear = old ? 0.3 + 0.65 * old : 0.35; w.layer = 0; const face = slab ? deep : deep * 0.42;
  if (slab) { w.layer = wood === M.cloth ? 4 : 0; w.block(-hs - wide * 0.2, hs + wide * 0.2, z0 - wide * 0.2, z0 + tall + wide * 0.2, 0, deep - 0.0015, wood); w.layer = 0; }
  else {
    w.block(-hs, hs, z0, z0 + tall, 0, face - 0.002, M.iron); w.frame(fit(f.kind === 'black' || f.kind === 'steel' ? FLAT : MOULD, wide, deep), hs, tall / 2, mid, wood, f.kind === 'steel' ? 0 : WORN);
    if (gothic) w.frame(fit(FLAT, W * 0.012, deep * 0.62, -W * 0.004), hs - W * 0.003, tall / 2 - W * 0.003, mid, M.brass, WORN);
  }
  sheet(-hs, hs, z0, z0 + tall, face, 0, 1, 0, joined ? 1 : cutAt);
  let top = z0 + tall + (slab ? wide * 0.2 : wide);
  if (gothic) { const H = gable * W, e = hs + wide; w.prism([[-e * 0.98, top - 0.002], [e * 0.98, top - 0.002], [0, top + H]], 0, deep * 0.5, M.oak); w.layer = WORN; for (const s of [-1, 1]) w.prism([[s * e, top - 0.004], [0, top + H - 0.004], [0, top + H + 0.018], [s * (e + 0.012), top + 0.012]], 0, deep * 0.8, M.brass); w.prism([[-0.032, top + H * 0.42], [0, top + H * 0.42 - 0.032], [0.032, top + H * 0.42], [0, top + H * 0.42 + 0.032]], deep * 0.4, deep * 0.62, M.brass); w.layer = 0; top += H + 0.012; }
  if (c.artist === 'cloth' && slab) { w.b.sweep(ROD(), 1, M.iron, (i, p) => ({ p: w.p(0.02 + p.p[1], (i ? 1 : -1) * (hs + 0.05), top + 0.004 + p.p[0]), n: w.n(p.n[1], 0, p.n[0]), u: 0 })); top += 0.012; } // hung from a rod
  // The plate shows the lower part of the sheet, of which only its own width has anything on it.
  if (!joined) {
    const ph = W * q.tall, pw = hs * q.wide, thick = 0.014, at = q.at === 'under' ? z0 - wide - W * 0.035 - ph : top + W * 0.012, u0 = 0.5 - q.wide / 2, back: Material = q.ground === 'oak' || q.ground === 'board' ? M.oak : M.iron;
    w.layer = 1; w.block(-pw - 0.004, pw + 0.004, at - 0.004, at + ph + 0.004, 0, thick, back); w.layer = 0; sheet(-pw, pw, at, at + ph, thick + 0.0012, u0, 1 - u0, cutAt, 1); if (q.at === 'top') top = at + ph + 0.006;
  }
  const m: Material = { oak: M.oak, gilt: M.brass, steel: M.iron }[c.cross], t = 0.011, over = m === M.brass ? WORN : 1; if (m === M.brass) w.layer = WORN;
  w.block(-t, t, top - 0.012, top + 0.125, 0, 0.026, m); w.layer = over; w.block(-0.042, 0.042, top + 0.07, top + 0.07 + 2 * t, 0, 0.0262, m); w.layer = undefined; w.b.wear = 0;
  return { half: hs + wide, middle: mid, tall };
}
