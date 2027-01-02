/**
 * Older stories than the Stations of the Cross, for the windows: seven from the Old Testament and seven from the childhood and youth of Christ. They are posed with the
 * same people (`stations/figure.ts`), and the animals are a few rounded shapes each. As with the Stations, whoever knows the stories must be able to tell each from the
 * picture alone: `reads` says how.
 */
import type { Rng } from '../rng';
import { ribbon, type Dress, type Figure, type Hand, type Piece, type Pose } from '../stations/figure';
import { bar, between, curve, less, oval, plus, round, turn, unit, type P2 } from '../stations/shape';
import { JESUS, Stage, type Scene } from '../stations/story';

type Dye = NonNullable<Piece['dye']>;
const CHRIST: Dress = { ...JESUS, head: 'bare' }, MARY: Dress = { who: 'mary', head: 'veil', mantle: true, halo: 'plain' }, OLD: Dress = { who: 'man', beard: true, long: true, mantle: true };
export const ANGEL: Dress = { who: 'man', beard: false, long: true, halo: 'plain' };

/** The same person in other colours. */
function dyed(f: Figure, robe?: Dye, mantle?: Dye, hair?: Dye): Figure { for (const q of f.all()) { if (robe && q.part === 'robe') q.dye = robe; if (mantle && q.part === 'mantle') q.dye = mantle; if (hair && q.part === 'hair') q.dye = hair; } return f; }
export class Loft extends Stage {
  one(dye: Dye, shape: P2[][], folds: P2[][] = [], lines: P2[][] = []): Piece { return { ...this.thing('cloth', shape, folds), lines, dye }; }
  crown(f: Figure, k = 0.7) { const u = unit(less(f.crown, f.neck)), n: P2 = [u[1], -u[0]], at = (x: number, y: number): P2 => plus(plus(f.crown, n, x * k), u, (y - 0.03) * k); this.put(this.one('yellow', [[at(-0.05, -0.012), at(-0.058, 0.05), at(-0.03, 0.022), at(0, 0.06), at(0.03, 0.022), at(0.058, 0.05), at(0.05, -0.012)]], [[at(-0.048, 0.004), at(0.048, 0.004)]])); }
  /** Two wings from the shoulders, each of three rows of feathers; `s` is the way the angel looks. */
  wings(f: Figure, s: number, up: number, dye: Dye, tip: Dye, k = 1) {
    for (const [i, a] of [up + 0.35, up].entries()) {
      const root = plus(f.shoulder, [-s * 0.02, 0.0]), at = (x: number, y: number): P2 => plus(root, turn([-s * x * k, y * k], s * a)), feather = (x0: number, n: number, long: number): P2[] => [at(x0, 0.03), ...curve([at(x0, 0.03), at(x0 + long * 0.5, 0.045), at(x0 + long, 0.0)]), ...Array.from({ length: n * 2 }, (_, j): P2 => at(x0 + long * (1 - (j + 1) / (n * 2 + 1)), -0.02 - 0.05 * Math.sin((Math.PI * (j + 1)) / (n * 2 + 1)) - (j % 2 ? 0.022 : 0))), at(x0, -0.035)];
      void i; this.put(this.one(tip, [feather(0.06, 6, 0.36)], Array.from({ length: 5 }, (_, j): P2[] => [at(0.14 + j * 0.05, 0.025), at(0.11 + j * 0.05, -0.06)])), this.one(dye, [feather(0.0, 3, 0.19)], [[at(0.05, 0.03), at(0.03, -0.04)], [at(0.11, 0.03), at(0.09, -0.045)]]));
    }
  }
  /** An animal standing at `x`, looking along `s`, `k` times as large as an ass. */
  beast(kind: 'ass' | 'ox' | 'sheep' | 'ram' | 'lion', x: number, y: number, s: number, k: number, o: { head?: number } = {}): Piece[] {
    const at = (a: number, b: number): P2 => [x + s * a * k, y + b * k], disc = (a: number, b: number, r: number): [P2, number] => [at(a, b), r * k], dip = o.head ?? 0, out: Piece[] = [];
    const hd = (a: number, b: number): P2 => { const p = turn([a, b], dip); return at(0.2 + p[0], (kind === 'lion' ? 0.36 : kind === 'sheep' || kind === 'ram' ? 0.33 : 0.4) + p[1]); }, hdisc = (a: number, b: number, r: number): [P2, number] => [hd(a, b), r * k];
    const look = { ass: ['steel', 0.064, 0.056], ox: ['wood', 0.078, 0.072], sheep: ['clear', 0.082, 0.078], ram: ['clear', 0.08, 0.075], lion: ['yellow', 0.058, 0.066] }[kind] as [Dye, number, number], [dye, rear, fore] = look, woolly = kind === 'sheep' || kind === 'ram', paw = kind === 'lion' ? 0.02 : 0.013;
    const leg = (a: number, f: number, back: number): P2[][] => [round(disc(a, 0.24, woolly ? 0.03 : 0.036), disc(a + back, 0.125, 0.017)), round(disc(a + back, 0.13, 0.017), disc(a + f, 0.015, 0.013)), round(disc(a + f, 0.014, paw), disc(a + f + 0.018, 0.012, paw * 0.9))];
    out.push(this.one(dye, [...leg(-0.1, -0.075, -0.035), ...leg(0.15, 0.16, 0.012)])); // the far legs
    if (kind === 'lion') out.push(this.one(dye, [ribbon(curve([at(-0.16, 0.28), at(-0.25, 0.24), at(-0.27, 0.36), at(-0.2, 0.44)]), 0.018 * k), round(disc(-0.2, 0.44, 0.02), disc(-0.17, 0.48, 0.012))]));
    else if (!woolly) out.push(this.one(dye, [ribbon(curve([at(-0.17, 0.3), at(-0.215, 0.24), at(-0.21, 0.14)]), 0.016 * k), round(disc(-0.21, 0.14, 0.014), disc(-0.205, 0.09, 0.008))]));
    const wool: P2[] = Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * 2 * Math.PI, r = 1 + 0.07 * Math.abs(Math.sin(a * 7)); return at(0.0 + Math.cos(a) * 0.185 * r, 0.275 + Math.sin(a) * 0.092 * r); });
    out.push(this.one(dye, woolly ? [wool, ...leg(-0.14, -0.15, -0.03), ...leg(0.12, 0.12, 0.0)] : [round(disc(-0.125, 0.285, rear), disc(0.13, 0.29, fore), disc(0, 0.27, 0.06)), round(disc(0.11, 0.3, fore), disc(0.19, 0.385, kind === 'ox' ? 0.046 : 0.036)), ...leg(-0.14, -0.145, -0.035), ...leg(0.12, 0.105, 0.0)], woolly ? [-0.1, -0.03, 0.04, 0.1].flatMap((a, i): P2[][] => [0.3, 0.25].map((b) => curve([at(a - 0.02, b + (i % 2) * 0.02), at(a, b - 0.015 + (i % 2) * 0.02), at(a + 0.02, b + (i % 2) * 0.02)]))) : [curve([at(-0.1, 0.34), at(-0.07, 0.28), at(-0.09, 0.24)]), curve([at(0.1, 0.33), at(0.085, 0.28), at(0.1, 0.23)]), ...(kind === 'ox' ? [curve([at(0.16, 0.33), at(0.19, 0.28), at(0.15, 0.24)])] : [])]));
    if (kind === 'lion') out.push(this.one('wood', [Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * 2 * Math.PI; return hd(Math.cos(a) * (i % 2 ? 0.1 : 0.082) - 0.012, Math.sin(a) * (i % 2 ? 0.1 : 0.082)); })], Array.from({ length: 9 }, (_, i): P2[] => { const a = (i / 9) * 2 * Math.PI; return [hd(Math.cos(a) * 0.06 - 0.012, Math.sin(a) * 0.06), hd(Math.cos(a) * 0.084 - 0.012, Math.sin(a) * 0.084)]; })));
    if (kind === 'ox' || kind === 'ram') out.push(this.one(kind === 'ox' ? 'clear' : 'yellow', kind === 'ox' ? [ribbon(curve([hd(-0.01, 0.035), hd(-0.01, 0.075), hd(0.025, 0.1)]), 0.016 * k, 0.004 * k), ribbon(curve([hd(0.02, 0.035), hd(0.035, 0.07), hd(0.07, 0.085)]), 0.016 * k, 0.004 * k)] : [ribbon(curve([hd(0, 0.03), hd(-0.03, 0.06), hd(-0.065, 0.03), hd(-0.05, -0.015), hd(-0.015, -0.01)]), 0.022 * k, 0.008 * k)]));
    const face = kind === 'lion' ? [round(hdisc(0, 0.005, 0.045), hdisc(0.042, -0.018, 0.028))] : woolly ? [round(hdisc(-0.01, 0.01, 0.032), hdisc(0.06, -0.025, 0.018)), round(hdisc(-0.02, 0.02, 0.012), hdisc(-0.055, 0.005, 0.008))] : [round(hdisc(0, 0, kind === 'ox' ? 0.042 : 0.035), hdisc(0.085, -0.05, kind === 'ox' ? 0.03 : 0.022)), ...(kind === 'ass' ? [round(hdisc(-0.01, 0.02, 0.014), hdisc(-0.035, 0.1, 0.006)), round(hdisc(0.008, 0.025, 0.013), hdisc(0.01, 0.108, 0.006))] : [round(hdisc(-0.02, 0.018, 0.014), hdisc(-0.07, 0.012, 0.008))])];
    out.push(this.one(woolly ? 'yellow' : dye, face, [], [oval(hd(kind === 'lion' ? 0.022 : 0.018, 0.01), 0.005 * k), kind === 'lion' ? curve([hd(0.066, -0.012), hd(0.05, -0.022), hd(0.056, -0.036)]) : [hd(0.082, -0.066), hd(0.062, -0.048)], ...(kind === 'lion' ? [[hd(-0.01, 0.035), hd(0.0, 0.05), hd(0.012, 0.042)]] : [])])); return out;
  }
  /** Water from x0 to x1, its top at `y`, with waves drawn on it. */
  water(x0: number, x1: number, y: number, low = -0.02): Piece { const n = Math.round((x1 - x0) / 0.09), crest = (z: number, a: number): P2[] => curve(Array.from({ length: n * 2 + 1 }, (_, i): P2 => [x0 + ((x1 - x0) * i) / (n * 2), z + (i % 2 ? a : -a)])); return this.one('sky', [[[x0, low], ...crest(y, 0.012), [x1, low]]], Array.from({ length: Math.max(1, Math.round((y - low) / 0.045) - 1) }, (_, i) => crest(y - 0.045 * (i + 1), 0.008))); }
  dove(x: number, y: number, s: number, k = 1, down = false): Piece[] { const at = (a: number, b: number): P2 => plus([x, y], down ? turn([s * a * k, b * k], -1.57 * s) : [s * a * k, b * k]); return [this.one('clear', [round([at(-0.03, 0), 0.018 * k], [at(0.03, 0.012), 0.016 * k]), round([at(0.04, 0.022), 0.014 * k], [at(0.055, 0.02), 0.006 * k]), [at(-0.03, 0.01), at(-0.085, 0.02), at(-0.08, -0.018), at(-0.03, -0.012)], curve([at(0.02, 0.01), at(0.0, 0.07), at(-0.05, 0.095), at(-0.035, 0.05), at(-0.025, 0.01)], true), curve([at(0.02, 0.0), at(0.015, -0.055), at(-0.03, -0.08), at(-0.03, -0.035), at(-0.02, 0.0)], true)], [[at(0.0, 0.03), at(-0.03, 0.07)], [at(0.0, -0.02), at(-0.02, -0.055)]])]; }
  /** With rays thick enough to hold glass between their leads. */
  star(x: number, y: number, r: number): Piece { return this.one('yellow', [Array.from({ length: 16 }, (_, i) => plus([x, y], turn([0, i % 2 ? r * 0.5 : i % 4 ? r * 0.85 : r * 1.25], (i / 16) * 2 * Math.PI)))]); }
  /** A tree of leaves in clumps. */
  tree(x: number, y0: number, y1: number, r: number, fruit?: Dye): Piece[] { const g = this.g, n = 7, blobs = Array.from({ length: n }, (_, i): P2 => [x + Math.cos((i / n) * 6.283) * r * 0.62, y1 + Math.sin((i / n) * 6.283) * r * 0.5]); return [this.one('wood', [[[x - 0.03, y0], [x - 0.018, (y0 + y1) / 2], [x - 0.03, y1], [x + 0.03, y1], [x + 0.018, (y0 + y1) / 2], [x + 0.035, y0]]], [[[x - 0.006, y0 + 0.02], [x + 0.002, y1 - 0.06]]]), this.one('grass', [...blobs.map((c) => oval(c, r * 0.42, r * 0.36)), oval([x, y1], r * 0.6, r * 0.5)], blobs.flatMap((c) => [curve([plus(c, [-r * 0.2, 0]), plus(c, [0, r * 0.14]), plus(c, [r * 0.2, 0])]), curve([plus(c, [-r * 0.1, -r * 0.12]), plus(c, [r * 0.05, -r * 0.02]), plus(c, [r * 0.2, -r * 0.12])])])), ...(fruit ? blobs.filter((_, i) => i % 2 === 0).map((c) => this.one(fruit, [oval(plus(c, [g.wobble(0.02), -r * 0.1]), 0.019)])) : [])]; }
  /** A child wrapped in bands, from head to foot along `a`. */
  swaddled([x, y]: P2, a: number, k = 1): Piece[] { const at = (p: number, q: number): P2 => plus([x, y], turn([p * k, q * k], a)); return [{ ...this.thing('halo', [oval(at(0.0, 0), 0.06 * k)], [[at(-0.052, 0), at(-0.03, 0)], [at(0, 0.052), at(0, 0.03)], [at(0, -0.052), at(0, -0.03)]]) }, this.one('clear', [round([at(0.05, 0), 0.036 * k], [at(0.11, 0), 0.04 * k], [at(0.215, 0), 0.02 * k])], [0.075, 0.11, 0.145, 0.18].map((p, i) => [at(p, 0.036 - i * 0.004), at(p + 0.02, -0.036 + i * 0.004)])), { ...this.thing('skin', [oval(at(0, 0), 0.032 * k)]), lines: [oval(at(0.002, 0.012), 0.004 * k), oval(at(0.002, -0.012), 0.004 * k)], is: 'face' as const }]; }
  flames(x: number, y: number, k: number): Piece[] { const tongue = (a: number, b: number, h: number, w: number): P2[] => curve([[x + (a - w) * k, y + b * k], [x + (a - w * 0.7) * k, y + (b + h * 0.45) * k], [x + (a + w * 0.15) * k, y + (b + h) * k], [x + (a + w * 0.6) * k, y + (b + h * 0.4) * k], [x + (a + w) * k, y + b * k]], true); return [this.one('ruby', [tongue(-0.1, 0, 0.2, 0.05), tongue(-0.03, 0.04, 0.28, 0.06), tongue(0.06, 0.02, 0.24, 0.055), tongue(0.13, -0.02, 0.17, 0.045)]), this.one('yellow', [tongue(-0.09, -0.01, 0.12, 0.028), tongue(-0.02, 0.03, 0.18, 0.034), tongue(0.065, 0.01, 0.15, 0.03)])]; }
  staff(a: P2, b: P2, crook = false) { const u = unit(less(b, a)), n: P2 = [u[1], -u[0]]; this.put(this.one('wood', [bar(a, b, 0.024), ...(crook ? [ribbon(curve([b, plus(plus(b, u, 0.05), n, 0.012), plus(plus(b, u, 0.06), n, 0.045), plus(plus(b, u, 0.025), n, 0.06)]), 0.022)] : [])])); }
  man(d: Dress, p: Omit<Pose, 'id'>, robe?: Dye, mantle?: Dye, hair?: Dye) { return dyed(this.person(d, p), robe, mantle, hair); }
}
export const stand = (x: number, hands: Pose['hands'], face: number, more: Partial<Pose> = {}): Omit<Pose, 'id'> => ({ hip: [x, 0.345], lean: 0, face, hands, feet: [[x + 0.045 * (face || 1), 0.02], [x - 0.05 * (face || 1), 0.02]], ...more });

const TALES: ((s: Loft, g: Rng) => { reads: string; focus?: Scene['focus'] })[] = [
  // Adam and Eve.
  (s) => {
    const x = 0.5; s.put(...s.tree(x, 0, 0.72, 0.25, 'ruby'));
    s.put(s.one('yellow', [ribbon(curve([[x + 0.05, 0.03], [x - 0.05, 0.1], [x + 0.05, 0.2], [x - 0.05, 0.3], [x + 0.045, 0.4], [x - 0.02, 0.49], [x + 0.05, 0.56], [x + 0.11, 0.55]], false, 10), 0.016, 0.03), round([[x + 0.11, 0.55], 0.018], [[x + 0.145, 0.545], 0.008])], [], [oval([x + 0.118, 0.556], 0.004)]));
    const leaves = (f: Figure) => { for (const q of f.all()) if (q.part === 'cloth') q.dye = 'grass'; return f; };
    s.all(leaves(s.man({ who: 'man', bare: 'all', beard: true }, stand(0.2, [[0.17, 0.4], [0.37, 0.56]], 1, { nod: 0.05 })))); const eve = leaves(s.man({ who: 'woman', bare: 'all', beard: false, long: true }, stand(0.8, [[0.65, 0.6], [0.8, 0.39]], -1, { h: 0.67, hip: [0.8, 0.335] }), undefined, undefined, 'yellow')); s.all(eve); s.put(s.one('ruby', [oval([0.625, 0.625], 0.021)]), s.one('ruby', [oval([0.395, 0.585], 0.021)]));
    return { reads: 'A man and a woman, naked but for leaves, stand either side of a tree with red fruit. A snake is wound round it, and looks at her.' };
  },
  // Noah.
  (s) => {
    const noah = s.man(OLD, { hip: [0.44, 0.38], lean: 0.1, face: 1, nod: -0.16, h: 0.56, hands: [[0.66, 0.66], [0.62, 0.62]], feet: [[0.44, 0.1], [0.4, 0.1]] }, 'ruby', 'yellow', 'clear');
    s.put(s.one('wood', [[[0.02, 0.36], [0.02, 0.52], [0.3, 0.52], [0.3, 0.36]], [[0.66, 0.36], [0.66, 0.46], [0.92, 0.46], [0.92, 0.36]]], [[[0.04, 0.44], [0.28, 0.44]]]), s.one('ruby', [[[-0.02, 0.51], [0.05, 0.63], [0.27, 0.63], [0.34, 0.51]]], [0.1, 0.16, 0.22].map((x): P2[] => [[x, 0.52], [x, 0.62]])), s.one('dark', [[[0.1, 0.36], [0.1, 0.45], [0.16, 0.49], [0.22, 0.45], [0.22, 0.36]]])); s.all(noah);
    s.put(...s.beast('ass', 0.1, 0.13, 1, 0.7).slice(-1), ...s.beast('lion', 0.72, 0.1, 1, 0.85).slice(-2), ...s.beast('ox', 0.5, 0.15, 1, 0.75).slice(-2));
    s.put(s.one('wood', [curve([[-0.08, 0.44], [0.0, 0.36], [0.25, 0.33], [0.5, 0.325], [0.75, 0.34], [0.98, 0.38], [1.09, 0.48], [1.05, 0.28], [0.95, 0.12], [0.75, 0.06], [0.25, 0.06], [0.05, 0.13]], true)], [0.27, 0.21, 0.15].map((y, i) => curve([[0.0 + i * 0.03, y + 0.04], [0.25, y], [0.75, y], [1.0 - i * 0.04, y + 0.05]])))); s.put({ ...s.water(-1, 2, 0.13, -0.5), spread: true }); s.put(...s.dove(0.83, 0.74, -1, 1.25), s.one('grass', [ribbon(curve([[0.755, 0.77], [0.72, 0.75], [0.69, 0.75]]), 0.008), oval([0.715, 0.768], 0.018, 0.008, 0.5), oval([0.7, 0.736], 0.018, 0.008, -0.4)]));
    return { reads: 'An old man in a ship full of animals holds out his hands to a white bird, which brings him a green twig.' };
  },
  // Abraham and Isaac.
  (s) => {
    s.put(s.one('clear', [[[0.56, 0], [0.56, 0.2], [0.53, 0.2], [0.53, 0.25], [0.93, 0.25], [0.93, 0.2], [0.9, 0.2], [0.9, 0]]], [[[0.56, 0.1], [0.9, 0.1]], [[0.7, 0.1], [0.7, 0.19]], [[0.8, 0.0], [0.8, 0.1]], [[0.64, 0.0], [0.64, 0.1]]]), s.one('wood', [bar([0.55, 0.27], [0.91, 0.28], 0.03), bar([0.57, 0.3], [0.89, 0.295], 0.028)], [[[0.57, 0.285], [0.9, 0.285]]]));
    const boy = s.man({ who: 'child' }, { hip: [0.73, 0.4], lean: -0.05, face: 1, nod: 0.24, h: 0.46, hands: [[0.66, 0.42], [0.67, 0.4]], feet: [[0.63, 0.33], [0.62, 0.33]], knees: [1, 1], elbows: [-1, -1] }, 'clear'), old = s.man(OLD, stand(0.34, [[0.28, 0.83], [0.66, 0.61]], 1, { lean: 0.12, nod: -0.1, elbows: [1, 0] }), 'ruby', 'grass', 'clear'); s.put(old.back, old.body, old.head); s.all(boy); s.put(s.one('steel', [bar([0.27, 0.87], [0.03, 0.99], 0.03, 0.012)], [[[0.25, 0.88], [0.06, 0.975]]]), s.one('yellow', [bar([0.25, 0.83], [0.295, 0.91], 0.014), bar([0.27, 0.87], [0.31, 0.85], 0.014)])); s.put(old.arm);
    const angel = s.man(ANGEL, { hip: [0.66, 0.99], lean: -1.0, face: -1, nod: 0.3, h: 0.5, hands: [[0.34, 0.9], [0.36, 0.98]], feet: [[0.9, 1.02], [0.9, 1.06]] }, 'murrey', undefined, 'yellow'); s.wings(angel, -1, -0.75, 'ruby', 'clear', 0.8); s.all(angel);
    s.put(...s.beast('ram', 0.06, 0.0, 1, 0.62, { head: -0.2 }), s.one('grass', [oval([0.2, 0.1], 0.05, 0.07), oval([0.24, 0.06], 0.05, 0.06), oval([0.17, 0.05], 0.06, 0.05)], [[[0.2, 0.05], [0.2, 0.13]], [[0.235, 0.03], [0.25, 0.09]]]));
    return { reads: 'An old man lifts a sword over a boy who kneels on an altar, on firewood. An angel takes hold of the blade, and a ram is waiting in a bush.' };
  },
  // The burning bush.
  (s) => {
    s.put(s.one('wood', [bar([0.75, 0], [0.75, 0.25], 0.03)]), ...[[0.64, 0.3], [0.75, 0.36], [0.86, 0.3], [0.68, 0.44], [0.82, 0.45], [0.75, 0.52]].map(([x, y]) => s.one('grass', [oval([x, y], 0.085, 0.075)], [curve([[x - 0.04, y], [x, y + 0.03], [x + 0.04, y]])]))); s.put(...s.flames(0.735, 0.47, 1.25), ...s.flames(0.62, 0.3, 0.7), ...s.flames(0.87, 0.31, 0.7));
    s.put(...s.beast('sheep', 0.05, 0.05, -1, 0.6), ...s.beast('sheep', -0.05, 0, 1, 0.66, { head: -0.5 })); const m = s.man(OLD, { hip: [0.3, 0.215], lean: 0.08, face: 1, nod: 0.05, hands: [[0.45, 0.56], [0.44, 0.47]], feet: [[0.38, 0.03], [0.14, 0.04]], knees: [1, 1] }, 'yellow', 'ruby', 'clear'); s.all(m);
    s.put(s.one('wood', [bar([0.1, 0.0], [0.6, 0.02], 0.024)]), s.one('clear', [round([[0.47, 0.07], 0.022], [[0.53, 0.06], 0.017]), round([[0.57, 0.1], 0.022], [[0.63, 0.09], 0.017])]));
    return { reads: 'A shepherd kneels with his shoes off before a bush that is on fire, and still green.' };
  },
  // David and Goliath.
  (s) => {
    const G = s.man({ who: 'soldier', head: 'helmet', short: true, mantle: true, beard: true }, { hip: [0.72, 0.46], lean: -0.04, face: -1, nod: -0.02, h: 0.97, hands: [[0.56, 0.5], [0.9, 0.62]], feet: [[0.62, 0.02], [0.82, 0.02]] }, 'ruby', 'yellow'); s.staff([0.93, 0.01], [0.96, 0.97]); s.put(s.one('steel', [[[0.935, 0.95], [0.963, 1.07], [0.985, 0.95]]])); s.all(G);
    s.put(s.one('yellow', [oval([0.55, 0.47], 0.085, 0.13)], [oval([0.55, 0.47], 0.06, 0.1)]), s.one('ruby', [oval([0.55, 0.47], 0.03, 0.045)])); const d = s.man({ who: 'child', short: true, beard: false }, { hip: [0.17, 0.27], lean: -0.12, face: 1, h: 0.54, nod: -0.22, hands: [[0.27, 0.39], [0.06, 0.66]], feet: [[0.28, 0.02], [0.06, 0.03]], elbows: [0, 1] }, 'clear', undefined, 'yellow'); s.all(d);
    s.put(s.one('wood', [ribbon(curve([[0.05, 0.69], [-0.03, 0.78], [0.02, 0.89], [0.12, 0.88], [0.16, 0.82]]), 0.022), round([[0.15, 0.82], 0.016], [[0.17, 0.79], 0.014])]), s.one('clear', [oval([0.475, 0.83], 0.017)], [], []), s.one('yellow', [round([[0.12, 0.25], 0.03], [[0.13, 0.2], 0.026])]));
    return { reads: 'A boy whirls a sling at a giant in armour twice his height. The stone is already in the air.' };
  },
  // Jonah.
  (s) => {
    s.put({ ...s.water(-1, 2, 0.24, -0.5), spread: true }); s.put(s.one('steel', [curve([[0.4, 0.5], [0.52, 0.56], [0.72, 0.56], [0.92, 0.44], [1.02, 0.34], [1.06, 0.5], [1.0, 0.66], [1.12, 0.6], [1.2, 0.66], [1.17, 0.5], [1.15, 0.3], [1.04, 0.12], [0.8, 0.02], [0.56, 0.03], [0.4, 0.12], [0.43, 0.2], [0.6, 0.27], [0.58, 0.34], [0.45, 0.4]], true)], [curve([[0.62, 0.1], [0.8, 0.1], [0.98, 0.2]]), curve([[0.6, 0.16], [0.78, 0.17], [0.94, 0.26]]), [[1.02, 0.56], [1.07, 0.52]]], [oval([0.6, 0.46], 0.017), oval([0.6, 0.46], 0.006)]), s.one('ruby', [[[0.6, 0.27], [0.5, 0.235], [0.5, 0.385], [0.58, 0.34]]]));
    const j = s.man({ who: 'man', beard: true, long: true, bare: 'all' }, { hip: [0.5, 0.3], lean: -1.1, face: -1, nod: 0.75, h: 0.66, hands: [[0.08, 0.5], [0.06, 0.44]], feet: [[0.78, 0.3], [0.78, 0.28]] }, undefined, undefined, 'clear'); s.put(j.back, j.body.filter((q) => q.is !== 'leg'), j.head, j.arm); s.put(s.one('clear', [0, 1, 2, 3].map((i): P2[] => [[0.42 + i * 0.045, 0.2 + i * 0.008], [0.442 + i * 0.045, 0.262 + i * 0.008], [0.464 + i * 0.045, 0.2 + i * 0.008]])), s.one('steel', [curve([[0.36, 0.17], [0.4, 0.215], [0.6, 0.245], [0.74, 0.25], [0.78, 0.12], [0.6, 0.05], [0.44, 0.08]], true)], [curve([[0.42, 0.13], [0.56, 0.12], [0.7, 0.17]])]));
    s.put({ ...s.water(-1, 2, 0.1, -0.5), spread: true }, { ...s.one('grass', [curve([[-1, -0.5], [-1, 0.34], [-0.12, 0.3], [-0.04, 0.31], [0.06, 0.25], [0.14, 0.14], [0.2, -0.05], [0.2, -0.5]], true)], [[[-0.06, 0.24], [0.0, 0.2]]]), spread: true });
    return { reads: 'A great fish gives up a man out of its mouth, and he reaches for the shore.' };
  },
  // Daniel.
  (s) => {
    s.put(s.one('clear', [[[-0.12, -0.02], [-0.12, 0.66], ...curve([[-0.12, 0.66], [0.08, 0.94], [0.5, 1.06], [0.92, 0.94], [1.12, 0.66]]), [1.12, -0.02]]], [[[-0.1, 0.4], [-0.02, 0.42]], [[1.02, 0.42], [1.1, 0.4]], [[0.05, 0.84], [0.1, 0.8]], [[0.9, 0.8], [0.95, 0.84]]]), s.one('dark', [[[0.0, 0], [0.0, 0.6], ...Array.from({ length: 17 }, (_, i): P2 => [0.5 - Math.cos((i / 16) * Math.PI) * 0.5, 0.6 + Math.sin((i / 16) * Math.PI) * 0.37]), [1.0, 0.6], [1.0, 0]]]));
    const d = s.man({ who: 'man', beard: false, long: true, mantle: true, halo: 'plain' }, { hip: [0.5, 0.35], lean: 0, face: 0, nod: 0.06, hands: [[0.3, 0.64], [0.7, 0.64]], elbows: [1, -1], feet: [[0.46, 0.04], [0.54, 0.04]] }, 'ruby', 'grass', 'yellow'); s.all(d); s.put(...s.beast('lion', 0.12, 0.0, 1, 0.9, { head: -0.1 }), ...s.beast('lion', 0.88, 0.0, -1, 0.9, { head: 0.3 }));
    return { reads: 'A man stands unhurt with his hands raised in a dark pit, and a lion sits quietly on either side.' };
  },
  // The Annunciation.
  (s, g) => {
    const a = s.man(ANGEL, stand(0.22, [[0.46, 0.6], [0.38, 0.45]], 1, { lean: 0.1 }), 'clear', undefined, 'yellow'); s.wings(a, 1, -0.5, g.pick(['ruby', 'grass']), 'yellow', 1); s.all(a); s.put(s.one('clear', [ribbon(curve([[0.38, 0.5], [0.47, 0.42], [0.45, 0.32], [0.53, 0.26]]), 0.05)], [curve([[0.4, 0.48], [0.47, 0.41], [0.455, 0.34]])]));
    s.put(s.one('wood', [[[0.97, 0], [0.97, 0.45], [1.04, 0.45], [1.04, 0]], [[0.9, 0.45], [1.06, 0.53], [1.06, 0.48], [0.92, 0.41]]])); s.all(s.man(MARY, stand(0.8, [[0.72, 0.58], [0.74, 0.44]], -1, { h: 0.67, hip: [0.8, 0.325], nod: 0.16 }))); s.put(s.one('yellow', [curve([[0.52, 0.02], [0.49, 0.1], [0.53, 0.17], [0.52, 0.2], [0.6, 0.2], [0.59, 0.17], [0.63, 0.1], [0.6, 0.02]], true)], [curve([[0.5, 0.11], [0.56, 0.1], [0.62, 0.11]])]), s.one('grass', [ribbon([[0.56, 0.2], [0.56, 0.42]], 0.01), ribbon(curve([[0.56, 0.22], [0.52, 0.3], [0.52, 0.36]]), 0.01), ribbon(curve([[0.56, 0.22], [0.61, 0.3], [0.61, 0.35]]), 0.01)]), ...([[0.56, 0.44], [0.52, 0.37], [0.61, 0.36]] as P2[]).map(([x, y]) => s.one('clear', [[-0.5, 0, 0.5].map((q): P2 => [x + q * 0.07, y + 0.045 - Math.abs(q) * 0.03]).concat([[x + 0.008, y - 0.01], [x - 0.008, y - 0.01]])])));
    s.put(s.one('yellow', [-0.1, 0, 0.1].map((d) => bar([0.56, 0.96], [0.74 + d * 0.5, 0.78 + d * 0.5], 0.01, 0.026))), ...s.dove(0.56, 0.93, 1, 1.0));
    return { reads: 'An angel with a scroll greets a woman in blue who was reading. A white lily stands between them, and a dove comes down.' };
  },
  // The Nativity.
  (s) => {
    s.put(s.one('wood', [bar([0.14, 0.0], [0.14, 0.78], 0.03), bar([0.9, 0.0], [0.9, 0.78], 0.03)]), s.one('yellow', [[[0.02, 0.74], [0.52, 1.0], [1.02, 0.74], [1.02, 0.8], [0.52, 1.07], [0.02, 0.8]]], [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map((t): P2[] => { const x = 0.02 + t, y = 0.77 + (0.5 - Math.abs(t - 0.5)) * 0.53; return [[x, y + 0.02], [x + 0.012, y - 0.02]]; }))); s.put(s.star(0.52, 0.86, 0.075));
    s.put(...s.beast('ox', 0.29, 0.2, 1, 0.85, { head: -0.25 }), ...s.beast('ass', 0.87, 0.2, -1, 0.85, { head: 0.15 }));
    s.put(s.one('wood', [[[0.36, 0.14], [0.33, 0.33], [0.75, 0.33], [0.72, 0.14]], bar([0.38, 0.16], [0.33, 0.0], 0.025), bar([0.7, 0.16], [0.75, 0.0], 0.025)], [[[0.36, 0.24], [0.73, 0.24]]]), s.one('yellow', [curve([[0.33, 0.32], [0.38, 0.37], [0.5, 0.355], [0.62, 0.37], [0.75, 0.32]], true)], [[[0.4, 0.33], [0.44, 0.355]], [[0.6, 0.355], [0.65, 0.33]]])); s.put(...s.swaddled([0.45, 0.405], -0.02, 1.0));
    s.all(s.man(MARY, { hip: [0.15, 0.2], lean: 0.12, face: 1, nod: 0.16, h: 0.67, hands: [[0.33, 0.42], [0.31, 0.45]], feet: [[0.02, 0.03], [0.0, 0.03]], knees: [1, 1] })); s.all(s.man({ who: 'man', head: 'hood', beard: true }, { hip: [0.95, 0.24], lean: -0.1, face: -1, nod: 0.24, h: 0.66, hands: [[0.86, 0.52], [0.8, 0.3]], feet: [[0.86, 0.02], [0.8, 0.02]], sits: true, knees: [-1, -1] }, 'grass', undefined, 'clear'));
    return { reads: 'A child wrapped in bands lies in a manger under a star, and an ox and an ass look over the edge.' };
  },
  // The shepherds.
  (s) => {
    const a = s.man(ANGEL, { hip: [0.62, 0.93], lean: -0.5, face: -1, nod: 0.3, h: 0.52, hands: [[0.36, 1.0], [0.42, 0.86]], feet: [[0.84, 0.86], [0.85, 0.9]] }, 'murrey', undefined, 'yellow'); s.wings(a, -1, -0.7, 'clear', 'yellow', 0.85); s.all(a); s.put(s.one('clear', [[...curve([[0.5, 0.76], [0.56, 0.83], [0.66, 0.82], [0.74, 0.88], [0.84, 0.84], [0.94, 0.9], [1.0, 0.82]]), ...curve([[1.0, 0.82], [0.94, 0.78], [0.84, 0.79], [0.74, 0.76], [0.64, 0.77], [0.5, 0.76]])]], [curve([[0.6, 0.79], [0.66, 0.805], [0.72, 0.79]]), curve([[0.8, 0.81], [0.86, 0.825], [0.92, 0.81]])]), s.star(0.1, 1.02, 0.06));
    s.staff([0.02, 0.01], [0.05, 0.62], true); s.all(s.man({ who: 'man', head: 'hood', short: true, beard: true }, stand(0.14, [[0.05, 0.46], [0.3, 0.64]], 1, { nod: -0.3, lean: -0.06, hip: [0.14, 0.33], h: 0.66 }), 'grass')); s.staff([0.96, 0.01], [0.9, 0.58], true); s.all(s.man({ who: 'man', short: true, beard: false, mantle: true }, stand(0.82, [[0.9, 0.42], [0.68, 0.66]], -1, { nod: -0.34, lean: 0.06, hip: [0.82, 0.33], h: 0.65 }), 'ruby', 'yellow'));
    s.put(...s.beast('sheep', 0.5, 0.06, 1, 0.62, { head: 0.3 }), ...s.beast('sheep', 0.4, 0.0, -1, 0.66, { head: 0.6 }), ...s.beast('sheep', 0.62, 0.0, 1, 0.6, { head: -0.7 }));
    return { reads: 'Two men with crooks look up from their sheep at an angel in a cloud.' };
  },
  // The Magi.
  (s) => {
    s.put(s.star(0.66, 0.97, 0.075)); s.put(s.one('yellow', [[[0.74, 0], [0.74, 0.3], [0.92, 0.3], [0.92, 0.84], [0.96, 0.9], [1.0, 0.84], [1.0, 0]]], [[[0.96, 0.05], [0.96, 0.8]], [[0.78, 0.05], [0.78, 0.25]]]));
    const late = s.man({ who: 'man', beard: false, mantle: true }, stand(0.02, [[0.14, 0.5], [0.12, 0.47]], 1, { hip: [0.02, 0.36] }), 'yellow', 'ruby'), mid = s.man({ who: 'man', beard: true, mantle: true }, stand(0.25, [[0.37, 0.53], [0.36, 0.76]], 1, { hip: [0.25, 0.36] }), 'clear', 'grass'); s.all(late); s.crown(late); s.put(s.one('yellow', [[[0.14, 0.53], [0.15, 0.6], [0.17, 0.64], [0.19, 0.6], [0.2, 0.53]]], [[[0.15, 0.565], [0.19, 0.565]]])); s.all(mid); s.crown(mid); s.put(s.one('yellow', [curve([[0.38, 0.55], [0.37, 0.61], [0.4, 0.64], [0.43, 0.61], [0.42, 0.55]], true), bar([0.4, 0.64], [0.4, 0.68], 0.012)], [[[0.375, 0.59], [0.425, 0.59]]]));
    const mary = s.man(MARY, { hip: [0.83, 0.34], lean: -0.03, face: -1, nod: 0.1, h: 0.66, hands: [[0.73, 0.45], [0.7, 0.4]], feet: [[0.7, 0.03], [0.74, 0.03]], sits: true, knees: [-1, -1] }); s.put(mary.back, mary.body, mary.head); s.all(s.man({ who: 'jesus', beard: false, long: false, halo: 'cross' }, { hip: [0.735, 0.43], lean: 0, face: -1, nod: 0.1, h: 0.33, hands: [[0.62, 0.52], [0.66, 0.47]], feet: [[0.67, 0.36], [0.66, 0.38]], sits: true, knees: [-1, -1] }, 'yellow')); s.put(mary.arm);
    const first = s.man({ who: 'man', beard: true, long: true, mantle: true }, { hip: [0.42, 0.2], lean: 0.2, face: 1, nod: -0.02, hands: [[0.6, 0.36], [0.58, 0.33]], feet: [[0.24, 0.03], [0.22, 0.04]], knees: [1, 1] }, 'murrey', 'sky', 'clear'); s.all(first); s.put(s.one('yellow', [[[0.57, 0.37], [0.57, 0.42], [0.66, 0.42], [0.66, 0.37]], [[0.57, 0.425], [0.6, 0.465], [0.66, 0.43]]], [[[0.58, 0.395], [0.65, 0.395]]])); const c: P2 = [0.4, 0.04]; void c; s.put(s.one('yellow', [[[0.44, 0.02], [0.43, 0.08], [0.455, 0.06], [0.475, 0.09], [0.495, 0.06], [0.52, 0.08], [0.51, 0.02]]], [[[0.44, 0.035], [0.51, 0.035]]]));
    return { reads: 'Three kings bring gifts to a child on his mother\u2019s knee. The first has knelt, and put his crown on the ground.' };
  },
  // The flight into Egypt.
  (s) => {
    s.put(s.one('wood', [ribbon(curve([[1.02, 0], [1.0, 0.3], [1.05, 0.66]]), 0.035)], [0.15, 0.3, 0.45].map((y): P2[] => [[0.99, y], [1.03, y + 0.01]])), ...[-1.2, -0.5, 0.2, 0.9, 1.6, 2.5, 3.4, 4.2].map((a) => s.one('grass', [curve([[1.05, 0.66], plus([1.05, 0.66], turn([0.1, 0.035], a)), plus([1.05, 0.66], turn([0.21, -0.02], a)), plus([1.05, 0.66], turn([0.1, -0.012], a))], true)], [[plus([1.05, 0.66], turn([0.03, 0.005], a)), plus([1.05, 0.66], turn([0.17, 0.0], a))]])));
    const m = s.man(MARY, { hip: [0.34, 0.5], lean: 0.02, face: 1, nod: 0.14, h: 0.62, hands: [[0.43, 0.6], [0.45, 0.56]], feet: [[0.42, 0.18], [0.37, 0.17]], sits: true, knees: [1, 1] }), ass = s.beast('ass', 0.35, 0.0, 1, 1.28, { head: -0.1 }); s.put(...ass, m.back, m.body, m.head); s.put(...s.swaddled([0.45, 0.68], -1.95, 0.92)); s.put(m.arm);
    const o = s.man({ who: 'man', head: 'hood', short: true, beard: true }, { hip: [0.86, 0.33], lean: 0.1, face: 1, nod: -0.02, h: 0.68, hands: [[0.97, 0.56], [0.74, 0.44]], feet: [[0.96, 0.02], [0.75, 0.04]] }, 'grass', undefined, 'clear'); s.put(s.one('wood', [bar([0.7, 0.62], [1.02, 0.56], 0.024)]), s.one('ruby', [curve([[0.68, 0.62], [0.63, 0.55], [0.65, 0.48], [0.72, 0.48], [0.74, 0.55], [0.71, 0.62]], true)], [[[0.69, 0.6], [0.68, 0.52]]])); s.all(o); s.put(s.one('yellow', [ribbon(curve([[0.73, 0.43], [0.71, 0.4], [0.7, 0.45]]), 0.009)]));
    return { reads: 'A man with a bundle on a stick leads an ass, and a woman in blue rides on it with a child in her arms.' };
  },
  // The baptism.
  (s) => {
    s.all(s.man({ ...CHRIST, bare: 'all' }, { hip: [0.5, 0.36], lean: 0, face: 0, nod: -0.08, hands: [[0.47, 0.5], [0.53, 0.49]], elbows: [-1, 1], feet: [[0.47, 0.02], [0.53, 0.02]] })); s.put({ ...s.water(-1, 2, 0.33, -0.5), spread: true });
    s.put({ ...s.one('grass', [curve([[-1, -0.5], [-1, 0.24], [-0.12, 0.2], [0.06, 0.19], [0.27, 0.13], [0.33, 0.0], [0.34, -0.5]], true), curve([[2, -0.5], [2, 0.24], [1.12, 0.2], [0.94, 0.19], [0.78, 0.12], [0.72, -0.05], [0.68, -0.5]], true)]), spread: true });
    const a = s.man(ANGEL, { ...stand(0.9, [[0.74, 0.5], [0.76, 0.42]], -1, { nod: 0.14, h: 0.66 }), hip: [0.9, 0.47], feet: [[0.87, 0.16], [0.95, 0.16]] }, 'grass', undefined, 'yellow'); s.wings(a, -1, -0.55, 'ruby', 'clear', 0.85); s.all(a); s.put(s.one('murrey', [curve([[0.7, 0.53], [0.8, 0.5], [0.83, 0.38], [0.81, 0.24], [0.75, 0.27], [0.69, 0.23], [0.67, 0.4]], true)], [[[0.73, 0.48], [0.72, 0.28]], [[0.78, 0.47], [0.78, 0.28]]]));
    const j = s.man({ who: 'man', beard: true, long: true, short: true, mantle: true, halo: 'plain' }, { hip: [0.2, 0.5], lean: 0.14, face: 1, h: 0.68, nod: 0.06, hands: [[0.48, 0.86], [0.34, 0.56]], feet: [[0.28, 0.13], [0.12, 0.19]] }, 'yellow', 'ruby'); s.all(j); s.put(s.one('yellow', [round([[0.462, 0.868], 0.022], [[0.49, 0.862], 0.014])]), s.one('sky', [ribbon(curve([[0.495, 0.865], [0.507, 0.835], [0.505, 0.785]]), 0.014)])); s.put(...s.dove(0.56, 1.06, 1, 1.1, true));
    return { reads: 'A man in a river, up to his waist, has water poured over his head by another in a rough coat. A dove comes straight down, and an angel holds his clothes.' };
  },
  // Palm Sunday.
  (s) => {
    s.put(s.one('clear', [[[0.9, 0], [0.9, 0.86], [0.94, 0.86], [0.94, 0.81], [0.99, 0.81], [0.99, 0.86], [1.05, 0.86], [1.05, 0.81], [1.1, 0.81], [1.1, 0.86], [1.15, 0.86], [1.15, 0]]], [[[0.91, 0.6], [1.14, 0.6]], [[0.91, 0.74], [1.14, 0.74]]]), s.one('dark', [[[0.96, 0], [0.96, 0.36], ...curve([[0.96, 0.36], [1.025, 0.48], [1.09, 0.36]]), [1.09, 0]]]));
    const m = s.man({ ...CHRIST, mantle: true }, { hip: [0.3, 0.5], lean: 0.02, face: 1, nod: 0.02, h: 0.66, hands: [[0.5, 0.74], [0.43, 0.56]], feet: [[0.38, 0.14], [0.33, 0.15]], sits: true, knees: [1, 1] }, undefined, 'ruby'); s.put(...s.beast('ass', 0.3, 0.0, 1, 1.28, { head: -0.15 })); s.all(m);
    s.all(s.man({ who: 'man', beard: true, short: true }, stand(0.86, [[0.73, 0.8], [0.76, 0.56]], -1, { nod: -0.1 }), 'grass')); const palm = (a: P2, b: P2) => { const u = unit(less(b, a)), n: P2 = [-u[1], u[0]]; s.put(s.one('grass', [ribbon([a, b], 0.012, 0.004), ...Array.from({ length: 7 }, (_, i) => [1, -1].map((e): P2[] => { const c = between(a, b, 0.25 + i * 0.11); return [c, plus(plus(c, u, 0.045), n, e * 0.045), plus(c, u, 0.022)]; })).flat()])); }; palm([0.73, 0.78], [0.62, 1.02]);
    s.all(s.man({ who: 'child', beard: false }, { hip: [0.7, 0.14], lean: -0.5, face: -1, nod: 0.05, h: 0.46, hands: [[0.57, 0.09], [0.55, 0.12]], feet: [[0.82, 0.02], [0.8, 0.02]], knees: [-1, -1] }, 'yellow')); s.put(s.one('ruby', [curve([[0.3, 0.02], [0.4, 0.035], [0.52, 0.03], [0.6, 0.09], [0.62, 0.04], [0.58, 0.0], [0.45, -0.015], [0.32, -0.01]], true)], [[[0.36, 0.01], [0.56, 0.015]]])); palm([0.06, 0.05], [-0.06, 0.3]);
    return { reads: 'He rides on an ass towards the gate of a city. People hold palm branches, and a child spreads a coat on the road.' };
  },
];
export const COUNT = TALES.length;
/** What each shows, in a word or two. */
export const NAMES = ['Adam and Eve', 'Noah', 'Abraham and Isaac', 'The burning bush', 'David and Goliath', 'Jonah', 'Daniel', 'The Annunciation', 'The Nativity', 'The shepherds', 'The Magi', 'The flight into Egypt', 'The baptism', 'Palm Sunday'];
/** Story `n`, counted from 0. */
export function taleOf(n: number, hand: Hand, g: Rng): Scene { const s = new Loft(hand, g), { reads, focus } = TALES[n](s, g); s.distance('hill'); return { far: s.far, pieces: s.pieces, focus: focus ?? [0, 0, 1, 1], reads }; }
