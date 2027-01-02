/**
 * The saint of the place, in twelve pictures: six from a life, and six of what happened afterwards to people who asked for help. York and Canterbury have windows like it.
 * Nothing is known for certain about most of these saints, and their lives were much alike when they were written down, so the twelve serve for all of them, except that Sidwell
 * was killed with a scythe. The saint always wears the same colours, which is how one finds them in each picture.
 */
import type { Rng } from '../rng';
import { ribbon, type Dress, type Figure, type Hand, type Piece, type Pose } from '../stations/figure';
import { bar, curve, less, oval, plus, round, unit, type P2 } from '../stations/shape';
import type { Scene } from '../stations/story';
import { ANGEL, Loft, stand } from './tales';

/** What `localSaint` makes of the name. */
export type Kind = 'bishop' | 'abbot' | 'abbess' | 'Sidwell';

class Shrine extends Loft {
  constructor(hand: Hand, g: Rng, readonly kind: Kind) { super(hand, g); }
  mitre(f: Figure) { const u = unit(less(f.crown, f.neck)), n: P2 = [u[1], -u[0]], at = (x: number, y: number): P2 => plus(plus(f.crown, n, x * 0.72), u, (y - 0.034) * 0.72); this.put(this.one('yellow', [[at(-0.054, -0.014), at(-0.064, 0.05), at(-0.035, 0.1), at(0, 0.145), at(0.035, 0.1), at(0.064, 0.05), at(0.054, -0.014)]], [[at(-0.052, 0.008), at(0.052, 0.008)], [at(0, 0.012), at(0, 0.125)]])); }
  /** The saint. `part` leaves out what a cloud hides. */
  holy(p: Omit<Pose, 'id'>, part: 'all' | 'half' = 'all', between_?: () => void): Figure {
    const d: Dress = { bishop: { who: 'man', beard: true, mantle: true, halo: 'plain' }, abbot: { who: 'man', beard: false, mantle: true, halo: 'plain' }, abbess: { who: 'woman', head: 'veil', mantle: true, halo: 'plain' }, Sidwell: { who: 'woman', long: true, mantle: true, halo: 'plain' } }[this.kind] as Dress;
    const f = this.man(d, p, 'clear', this.kind === 'Sidwell' ? 'grass' : this.kind === 'bishop' ? 'ruby' : 'murrey', this.kind === 'Sidwell' ? 'yellow' : undefined); this.put(f.back, part === 'half' ? f.body.filter((q) => q.is !== 'leg') : f.body, f.head); if (this.kind === 'bishop') this.mitre(f); between_?.(); this.put(f.arm); return f;
  }
  cloud(x: number, y: number, k = 1) { const puffs: [number, number, number][] = [[-0.19, 0.0, 0.055], [-0.1, -0.02, 0.07], [0.0, -0.01, 0.075], [0.1, -0.02, 0.07], [0.19, 0.0, 0.055], [-0.05, 0.035, 0.06], [0.06, 0.035, 0.06]]; this.put(this.one('sky', puffs.map(([a, b, r]) => oval([x + a * k, y + b * k], r * k, r * 0.8 * k)), puffs.slice(0, 5).map(([a, b, r]) => curve([[x + (a - r * 0.5) * k, y + (b - 0.01) * k], [x + a * k, y + (b + r * 0.35) * k], [x + (a + r * 0.5) * k, y + (b - 0.01) * k]])))); }
  crook(a: P2, b: P2, s = 1) { const u = unit(less(b, a)), n: P2 = [u[1] * s, -u[0] * s]; this.put(this.one('yellow', [bar(a, b, 0.024), ribbon(curve([b, plus(plus(b, u, 0.06), n, -0.008), plus(plus(b, u, 0.115), n, 0.03), plus(plus(b, u, 0.09), n, 0.08), plus(plus(b, u, 0.04), n, 0.075), plus(plus(b, u, 0.045), n, 0.04)]), 0.026)])); }
  /** A wall of dressed stone, with its joints. */
  wall(x0: number, x1: number, y0: number, y1: number, ragged = false): Piece { const n = Math.max(2, Math.round((x1 - x0) / 0.08)), w = (x1 - x0) / n, top: P2[] = ragged ? Array.from({ length: n }, (_, i) => i).flatMap((i): P2[] => { const y = y1 + [0, 0.05, 0.02, 0.07][i % 4]; return [[x0 + i * w, y], [x0 + (i + 1) * w, y]]; }) : [[x0, y1], [x1, y1]], rows = Math.round((y1 - y0) / 0.1); return this.one('clear', [[[x0, y0], ...top, [x1, y0]]], Array.from({ length: rows }, (_, j) => j + 1).flatMap((j): P2[][] => { const y = y0 + ((y1 - y0) * j) / rows, out: P2[][] = [[[x0 + 0.01, y], [x1 - 0.01, y]]]; for (let i = j % 2 ? 1 : 0.5; i < n; i++) out.push([[x0 + i * w, y], [x0 + i * w, y - (y1 - y0) / rows + 0.01]]); return out; })); }
  arch(x: number, y0: number, spring: number, a: number): Piece { return this.one('dark', [[[x - a, y0], ...Array.from({ length: 13 }, (_, i): P2 => [x - Math.cos((i / 12) * Math.PI) * a, spring + Math.sin((i / 12) * Math.PI) * a]), [x + a, y0]]]); }
  /** A bed seen from the side, with its head at x0. Whoever lies in it goes in between. */
  bed(x0: number, x1: number, y: number, dye: 'ruby' | 'grass' | 'yellow', who: () => void) {
    this.put(this.one('wood', [bar([x0, 0], [x0, y + 0.2], 0.04), bar([x1, 0], [x1, y + 0.1], 0.04), [[x0, y - 0.09], [x0, y - 0.03], [x1, y - 0.03], [x1, y - 0.09]]]), this.one('clear', [round([[x0 + 0.05, y + 0.03], 0.04], [[x0 + 0.17, y + 0.02], 0.035]), [[x0 + 0.02, y - 0.03], [x0 + 0.02, y + 0.01], [x1 - 0.02, y + 0.01], [x1 - 0.02, y - 0.03]]])); who();
    const a = x0 + (x1 - x0) * 0.42; this.put(this.one(dye, [curve([[a, y + 0.075], [a + 0.12, y + 0.105], [x1 - 0.12, y + 0.085], [x1 - 0.02, y + 0.05]]).concat([[x1 - 0.015, y - 0.15], ...curve([[x1 - 0.015, y - 0.15], [(a + x1) / 2, y - 0.17], [a - 0.02, y - 0.14]])])], [0.15, 0.38, 0.6, 0.82].map((t) => curve([[lerp_(a, x1, t), y + 0.08], [lerp_(a, x1, t) + 0.015, y - 0.02], [lerp_(a, x1, t) - 0.01, y - 0.13]]))));
  }
}
const lerp_ = (a: number, b: number, t: number) => a + (b - a) * t, lying = (x: number, y: number, h: number, hands: Pose['hands']): Omit<Pose, 'id'> => ({ hip: [x, y], lean: -1.42, face: 1, nod: 0.1, h, hands, feet: [[x + h * 0.48, y], [x + h * 0.48, y - 0.01]] });
const knelt = (x: number, s: number, hands: Pose['hands'], more: Partial<Pose> = {}): Omit<Pose, 'id'> => ({ hip: [x, 0.2], lean: 0.08 * s, face: s, nod: -0.06, hands, feet: [[x - 0.15 * s, 0.03], [x - 0.17 * s, 0.035]], knees: [s, s], h: 0.68, ...more });
const MAN: Dress = { who: 'man', beard: true }, LAD: Dress = { who: 'man', beard: false, short: true }, WIFE: Dress = { who: 'woman', head: 'veil', mantle: true };

const LIFE: ((s: Shrine, g: Rng) => { reads: string; focus?: Scene['focus'] })[] = [
  // Over the sea.
  (s) => {
    s.put({ ...s.water(-1, 2, 0.17, -0.5), spread: true }); const row = s.man(LAD, { hip: [0.2, 0.27], lean: -0.22, face: 1, nod: 0.1, h: 0.62, hands: [[0.38, 0.42], [0.37, 0.38]], feet: [[0.38, 0.2], [0.36, 0.2]], sits: true, knees: [1, 1] }, 'yellow'); s.all(row);
    s.holy({ hip: [0.64, 0.47], lean: 0.02, face: 1, nod: -0.04, h: 0.68, hands: [[0.86, 0.66], [0.79, 0.52]], feet: [[0.68, 0.17], [0.6, 0.17]] }); if (s.kind !== 'Sidwell') s.crook([0.795, 0.2], [0.82, 0.86]);
    s.put(s.one('wood', [curve([[-0.06, 0.36], [0.0, 0.25], [0.2, 0.21], [0.5, 0.2], [0.8, 0.21], [0.98, 0.26], [1.07, 0.42], [1.04, 0.2], [0.9, 0.07], [0.5, 0.03], [0.12, 0.07], [-0.02, 0.18]], true)], [curve([[0.0, 0.19], [0.2, 0.15], [0.5, 0.14], [0.8, 0.15], [1.02, 0.22]]), curve([[0.08, 0.12], [0.3, 0.09], [0.7, 0.09], [0.94, 0.13]])]), s.one('yellow', [bar([0.42, 0.45], [0.26, 0.04], 0.026), round([[0.26, 0.05], 0.028], [[0.235, -0.02], 0.036])]));
    s.put({ ...s.water(-1, 2, 0.075, -0.5), spread: true }); s.put(...s.dove(1.0, 0.86, 1, 1.15)); return { reads: 'The saint crosses the sea in a small boat, standing, and follows a white bird. A lad rows.' };
  },
  // The crook; for Sidwell, the purse.
  (s) => {
    if (s.kind === 'Sidwell') {
      const scythe = (x: number, lean: number) => { const a: P2 = [x, 0.02], b: P2 = [x + lean, 0.86]; s.put(s.one('wood', [bar(a, b, 0.024)]), s.one('steel', [curve([b, plus(b, [0.1, 0.05]), plus(b, [0.24, -0.02]), plus(b, [0.1, 0.0]), plus(b, [0, -0.04])], true)])); };
      scythe(0.97, 0.0); s.all(s.man(LAD, stand(0.9, [[0.96, 0.5], [0.78, 0.42]], -1), 'grass')); scythe(0.72, 0.01); s.all(s.man({ ...LAD, beard: true }, stand(0.62, [[0.46, 0.5], [0.72, 0.46]], -1, { lean: -0.06 }), 'yellow'));
      s.all(s.man({ who: 'woman', head: 'veil', mantle: true }, stand(0.24, [[0.42, 0.53], [0.3, 0.42]], 1, { nod: 0.05 }), 'ruby', 'yellow')); s.put(s.one('yellow', [curve([[0.41, 0.52], [0.385, 0.45], [0.43, 0.41], [0.475, 0.45], [0.45, 0.52]], true)], [[[0.405, 0.495], [0.455, 0.495]]]));
      s.holy({ ...stand(-0.12, [[-0.02, 0.5], [-0.04, 0.47]], -1, { nod: 0.14 }) }); return { reads: 'A woman in yellow gives a purse to two reapers with scythes. Her stepdaughter, behind her, has turned away to pray.' };
    }
    s.all(s.man({ ...LAD, short: false }, stand(1.02, [[0.93, 0.56], [0.94, 0.52]], -1, { h: 0.64, hip: [1.02, 0.315] }), 'clear', undefined, 'wood')); s.put(s.one('clear', [bar([0.93, 0.5], [0.93, 0.76], 0.026)]), s.one('yellow', [curve([[0.915, 0.77], [0.93, 0.83], [0.945, 0.77]], true)]));
    const b = s.man({ ...MAN, mantle: true }, stand(0.74, [[0.53, 0.5], [0.56, 0.66]], -1, { lean: -0.07, nod: 0.08 }), 'yellow', 'grass', 'clear'); s.put(b.back, b.body, b.head); s.mitre(b); s.holy(knelt(0.27, 1, [[0.49, 0.38], [0.48, 0.42]])); s.crook([0.52, 0.04], [0.52, 0.84], -1); s.put(b.arm);
    return { reads: 'The saint kneels, and an old bishop hands over the crook of office. A boy holds a candle.' };
  },
  // Bread.
  (s, g) => {
    s.put(s.wall(-0.12, 0.16, 0, 0.9), s.arch(0.02, 0, 0.5, 0.1)); s.holy(stand(0.26, [[0.48, 0.5], [0.4, 0.4]], 1, { nod: 0.1 })); s.put(s.one('yellow', [oval([0.505, 0.52], 0.045, 0.032)], [[[0.48, 0.525], [0.53, 0.525]], [[0.505, 0.5], [0.505, 0.54]]]));
    s.all(s.man(MAN, { ...stand(0.72, [[0.57, 0.52], [0.84, 0.44]], -1, { lean: -0.16, nod: -0.04 }) }, g.pick(['grass', 'yellow']), undefined, 'clear')); s.put(s.one('wood', [bar([0.9, 0.0], [0.83, 0.46], 0.026), bar([0.79, 0.45], [0.875, 0.475], 0.026)]));
    s.all(s.man({ who: 'child', beard: false }, stand(0.55, [[0.48, 0.42], [0.47, 0.37]], -1, { h: 0.42, hip: [0.55, 0.21], nod: -0.2 }), 'ruby')); s.all(s.man({ who: 'child', beard: false }, stand(1.0, [[0.92, 0.33], [0.94, 0.3]], -1, { h: 0.45, hip: [1.0, 0.22], nod: -0.1 }), 'yellow'));
    s.put(s.one('wood', [[[0.27, 0.0], [0.24, 0.13], [0.45, 0.13], [0.42, 0.0]]], [[[0.25, 0.09], [0.44, 0.09]], [[0.26, 0.045], [0.43, 0.045]]]), s.one('yellow', [oval([0.29, 0.145], 0.035, 0.028), oval([0.36, 0.155], 0.036, 0.03), oval([0.42, 0.14], 0.03, 0.026)])); return { reads: 'At a gate the saint gives a loaf to a man on a crutch. Two children are next, and there is a basket with more.' };
  },
  // The church is built.
  (s) => {
    s.put(s.wall(0.56, 1.1, 0, 0.58, true), s.arch(0.85, 0, 0.26, 0.1)); s.put(s.one('dark', [[[0.64, 0.3], [0.64, 0.42], [0.665, 0.47], [0.69, 0.42], [0.69, 0.3]], [[1.0, 0.3], [1.0, 0.42], [1.025, 0.47], [1.05, 0.42], [1.05, 0.3]]]));
    s.all(s.man(LAD, { hip: [0.9, 0.76], lean: -0.3, face: -1, nod: 0.2, h: 0.5, hands: [[0.72, 0.8], [0.8, 0.98]], feet: [[0.84, 0.63], [0.98, 0.66]], knees: [-1, -1], elbows: [0, 1] }, 'yellow')); s.put(s.one('wood', [bar([0.8, 0.94], [0.79, 1.05], 0.022)]), s.one('steel', [bar([0.755, 1.04], [0.825, 1.06], 0.034)]), s.one('clear', [[[0.66, 0.66], [0.66, 0.745], [0.77, 0.745], [0.77, 0.66]]]));
    s.put(s.one('wood', [bar([0.36, 0], [0.585, 0.72], 0.022), bar([0.46, 0], [0.685, 0.72], 0.022), ...Array.from({ length: 8 }, (_, i): P2[] => { const t = 0.07 + i * 0.12; return bar([0.36 + 0.225 * t, 0.72 * t], [0.46 + 0.225 * t, 0.72 * t], 0.02); })]));
    const m = s.man({ ...LAD, beard: true }, { hip: [0.47, 0.42], lean: 0.2, face: 1, nod: -0.05, h: 0.5, hands: [[0.56, 0.6], [0.47, 0.67]], feet: [[0.48, 0.24], [0.42, 0.16]], knees: [1, 1], elbows: [0, 1] }, 'grass'); s.put(m.back, m.body, m.head); s.put(s.one('clear', [[[0.35, 0.63], [0.33, 0.73], [0.46, 0.76], [0.48, 0.66]]])); s.put(m.arm);
    s.holy(stand(0.12, [[0.34, 0.56], [0.18, 0.42]], 1, { nod: -0.06 })); return { reads: 'A church goes up. One man sets a stone with his hammer, another climbs the ladder with the next, and the saint points.' };
  },
  // The blind man.
  (s) => {
    s.all(s.man({ who: 'child', beard: false }, stand(0.96, [[0.82, 0.44], [0.84, 0.4]], -1, { h: 0.52, hip: [0.96, 0.255] }), 'yellow')); const b = s.man(MAN, knelt(0.655, -1, [[0.52, 0.3], [0.53, 0.34]], { nod: -0.16 }), 'grass', undefined, 'wood'); s.put(b.back, b.body, b.head, b.arm); s.put(s.one('wood', [bar([0.45, 0.0], [0.545, 0.42], 0.024)]));
    s.holy(stand(0.3, [[0.585, 0.475], [0.4, 0.42]], 1, { lean: 0.16, nod: 0.12 })); return { reads: 'A man with a stick kneels, and the saint lays a hand on his eyes. The boy who leads him about stands behind.' };
  },
  // The death.
  (s) => {
    if (s.kind === 'Sidwell') {
      s.put({ ...s.one('sky', [curve([[0.3, 0.13], [0.42, 0.06], [0.5, 0.05], [0.62, 0.0], [0.7, -0.06], [0.1, -0.06], [0.2, 0.03]], true)], [curve([[0.3, 0.08], [0.38, 0.04], [0.5, 0.0]])]) }); for (const a of [-0.35, 0, 0.35]) s.put(s.one('sky', [ribbon(curve([[0.3, 0.1], [0.3 + a * 0.3, 0.26], [0.3 + a * 0.75, 0.2]]), 0.024)]));
      s.holy(knelt(0.3, -1, [[0.14, 0.42], [0.15, 0.46]], { nod: 0.12 })); const r = s.man({ ...LAD, beard: true }, stand(0.82, [[0.66, 0.62], [0.78, 0.72]], -1, { lean: -0.14, feet: [[0.72, 0.02], [0.93, 0.02]] }), 'yellow'); s.put(r.back, r.body, r.head); s.put(s.one('wood', [bar([1.0, 0.68], [0.52, 0.78], 0.024)]), s.one('steel', [curve([[0.53, 0.79], [0.47, 0.72], [0.47, 0.56], [0.43, 0.66], [0.45, 0.78], [0.51, 0.82]], true)])); s.put(r.arm);
      const a = s.man(ANGEL, { hip: [0.28, 0.99], lean: 0.9, face: 1, nod: 0.1, h: 0.42, hands: [[0.44, 0.86], [0.42, 0.88]], feet: [[0.08, 1.0], [0.07, 1.03]] }, 'murrey', undefined, 'yellow'); s.wings(a, 1, -0.7, 'ruby', 'clear', 0.65); s.all(a); return { reads: 'A girl kneels at her prayers, and a reaper lifts his scythe behind her. A spring breaks out of the ground, and an angel comes.' };
    }
    for (const [x, f, dye] of [[0.44, -1, 'grass'], [0.78, -1, 'yellow']] as const) s.all(s.man(f && dye === 'grass' ? { ...MAN, head: 'hood' } : WIFE, { ...stand(x, [[x - 0.1, 0.49], [x - 0.08, 0.46]], f, { nod: 0.2 }) }, dye)); s.bed(0.02, 1.0, 0.27, 'ruby', () => s.holy(lying(0.44, 0.33, 0.66, [[0.4, 0.38], [0.42, 0.37]])));
    for (const e of [-1, 1]) { const a = s.man(ANGEL, { hip: [0.5 + e * 0.38, 0.99], lean: -e * 0.5, face: -e, nod: 0.05, h: 0.42, hands: [[0.5 + e * 0.17, 1.0], [0.5 + e * 0.19, 0.97]], feet: [[0.5 + e * 0.52, 0.86], [0.5 + e * 0.54, 0.88]] }, e < 0 ? 'murrey' : 'grass', undefined, 'yellow'); s.wings(a, -e, -0.6, 'ruby', 'clear', 0.65); s.all(a); }
    s.all(s.man({ who: 'child', beard: false, bare: 'all' }, { hip: [0.5, 0.97], lean: 0, face: 0, h: 0.34, hands: [[0.49, 1.04], [0.51, 1.04]], elbows: [-1, 1], feet: [[0.49, 0.86], [0.51, 0.86]] })); s.put(s.one('clear', [curve([[0.32, 1.02], [0.36, 0.91], [0.5, 0.86], [0.64, 0.91], [0.68, 1.02], [0.6, 0.97], [0.5, 0.945], [0.4, 0.97]], true)], [curve([[0.36, 0.97], [0.43, 0.915], [0.5, 0.9]]), curve([[0.64, 0.97], [0.57, 0.915], [0.5, 0.9]])]));
    return { reads: 'The saint dies in bed, with friends beside it. Two angels carry the soul up in a cloth, as a small child.' };
  },
  // The shrine.
  (s) => {
    const x0 = 0.52, x1 = 1.08; s.put(s.one('clear', [[[x0, 0], [x0, 0.34], [x1, 0.34], [x1, 0]]], [[[x0, 0.3], [x1, 0.3]]]), s.arch(0.66, 0.04, 0.17, 0.09), s.arch(0.94, 0.04, 0.17, 0.09));
    s.put(s.one('yellow', [[[x0 + 0.02, 0.34], [x0 + 0.02, 0.58], [x1 - 0.02, 0.58], [x1 - 0.02, 0.34]]], [0.64, 0.75, 0.86, 0.97].map((x): P2[] => [[x, 0.36], [x, 0.56]])), s.one('ruby', [[[x0 - 0.02, 0.58], [x0 + 0.1, 0.76], [x1 - 0.1, 0.76], [x1 + 0.02, 0.58]]], [0.66, 0.74, 0.82, 0.9, 0.98].map((x): P2[] => [[x, 0.6], [lerp_(x, 0.8, 0.25), 0.74]])), s.one('yellow', [bar([x0 + 0.08, 0.77], [x1 - 0.08, 0.77], 0.03), ...[0.64, 0.8, 0.96].map((x) => oval([x, 0.805], 0.024))]), ...[0.59, 0.7, 0.81, 0.92, 1.0].map((x, i) => s.one(i % 2 ? 'grass' : 'ruby', [oval([x, 0.47], 0.024, 0.04)])));
    const c = s.man(MAN, { hip: [0.5, 0.17], lean: 0.75, face: 1, nod: -0.3, h: 0.5, hands: [[0.72, 0.1], [0.7, 0.13]], feet: [[0.32, 0.02], [0.3, 0.03]], knees: [1, 1] }, 'yellow'); s.all(c);
    s.all(s.man({ ...LAD, beard: true }, { ...stand(0.22, [[0.4, 0.68], [0.36, 0.72]], 1, { lean: -0.05, nod: -0.16 }), feet: [[0.33, 0.02], [0.1, 0.04]] }, 'grass')); for (const [a, b] of [[[-0.12, 0.0], [0.06, 0.34]], [[-0.02, 0.02], [-0.12, 0.38]]] as [P2, P2][]) { const u = unit(less(b, a)), n: P2 = [u[1], -u[0]]; s.put(s.one('wood', [bar(a, b, 0.026), bar(plus(b, n, -0.05), plus(b, n, 0.05), 0.028)])); }
    return { reads: 'A man walks up to a golden shrine with his hands in the air, and his crutches lie behind him. Another creeps into an arch below it.' };
  },
  // The ship.
  (s) => {
    s.put({ ...s.water(-1, 2, 0.2, -0.5), spread: true }); s.put(s.one('wood', [bar([0.42, 0.2], [0.36, 1.02], 0.03)]), s.one('yellow', [curve([[0.08, 0.9], [0.38, 0.97], [0.64, 0.86]]).concat(curve([[0.64, 0.86], [0.56, 0.74], [0.6, 0.58], [0.5, 0.66], [0.4, 0.56], [0.3, 0.68], [0.2, 0.58], [0.15, 0.74], [0.08, 0.9]]))], [curve([[0.24, 0.92], [0.27, 0.8], [0.25, 0.68]]), curve([[0.5, 0.9], [0.46, 0.8], [0.48, 0.7]])]));
    s.all(s.man({ ...LAD, beard: true }, { hip: [0.16, 0.3], lean: 0.1, face: 1, nod: -0.3, h: 0.52, hands: [[0.3, 0.54], [0.28, 0.51]], feet: [[0.1, 0.16], [0.08, 0.16]], knees: [1, 1] }, 'grass')); s.all(s.man({ ...LAD }, { hip: [0.56, 0.28], lean: 0.1, face: 1, nod: -0.34, h: 0.52, hands: [[0.7, 0.55], [0.68, 0.51]], feet: [[0.5, 0.14], [0.48, 0.14]], knees: [1, 1] }, 'ruby'));
    s.put(s.one('wood', [curve([[-0.08, 0.46], [-0.02, 0.32], [0.2, 0.25], [0.45, 0.21], [0.68, 0.18], [0.84, 0.2], [0.93, 0.3], [0.9, 0.1], [0.76, -0.01], [0.4, 0.02], [0.08, 0.1], [-0.04, 0.24]], true)], [curve([[-0.04, 0.27], [0.2, 0.17], [0.45, 0.13], [0.72, 0.1], [0.9, 0.17]])]));
    s.holy({ hip: [0.93, 0.74], lean: -0.2, face: -1, nod: 0.16, h: 0.66, hands: [[0.66, 0.8], [0.78, 0.74]], feet: [[1.0, 0.69], [1.02, 0.7]], knees: [-1, -1] }, 'half'); s.cloud(0.95, 0.66, 1.15);
    const wave = (x: number, y: number, k: number) => curve([[x - 0.3 * k, y - 0.14 * k], [x - 0.1 * k, y], [x + 0.06 * k, y + 0.09 * k], [x + 0.17 * k, y + 0.05 * k], [x + 0.13 * k, y + 0.01 * k], [x + 0.16 * k, y - 0.06 * k], [x + 0.34 * k, y - 0.14 * k]], true); s.put(s.one('sky', [wave(0.08, 0.1, 1), wave(0.62, 0.06, 1.05), wave(0.98, 0.12, 0.8)], [curve([[-0.1, 0.06], [0.05, 0.12], [0.16, 0.13]]), curve([[0.44, 0.02], [0.6, 0.08], [0.72, 0.09]])]), { ...s.water(-1, 2, 0.045, -0.5), spread: true });
    return { reads: 'A ship with a torn sail is about to go under. Two sailors pray, and the saint comes out of a cloud and stills the sea.' };
  },
  // The mason.
  (s) => {
    s.put(s.wall(-0.1, 0.24, 0, 0.86, true)); s.put(s.one('dark', [[[0.02, 0.4], [0.02, 0.6], [0.07, 0.68], [0.12, 0.6], [0.12, 0.4]]])); s.put(s.one('wood', [bar([0.3, 0], [0.3, 0.9], 0.026), bar([0.5, 0], [0.5, 0.42], 0.026), bar([0.2, 0.72], [0.44, 0.79], 0.03), bar([0.2, 0.4], [0.54, 0.4], 0.03)]));
    const m = s.man({ ...LAD, beard: true }, { hip: [0.6, 0.6], lean: 2.7, face: 1, nod: -0.2, h: 0.62, hands: [[0.84, 0.36], [0.5, 0.3]], feet: [[0.66, 0.85], [0.47, 0.8]], knees: [1, 1], elbows: [1, 0] }, 'grass'); s.all(m); s.put(s.one('steel', [bar([0.35, 0.18], [0.42, 0.23], 0.036)]), s.one('wood', [bar([0.39, 0.2], [0.44, 0.1], 0.022)]));
    s.holy({ hip: [0.93, 0.9], lean: -0.45, face: -1, nod: 0.18, h: 0.64, hands: [[0.655, 0.875], [0.68, 0.93]], feet: [[1.0, 0.86], [1.02, 0.87]], knees: [-1, -1] }, 'half'); s.cloud(0.96, 0.835, 1.12);
    s.all(s.man({ ...MAN, short: true }, stand(0.98, [[0.86, 0.5], [0.95, 0.56]], -1, { h: 0.5, hip: [0.98, 0.25], nod: -0.34, lean: 0.08, elbows: [1, 1] }), 'yellow')); return { reads: 'A mason falls head first from his scaffold, hammer and all. The saint leans out of a cloud and has him by the foot.' };
  },
  // The prisoner.
  (s) => {
    s.put(s.wall(0.48, 1.1, 0, 0.84), s.one('clear', [[[0.44, 0.84], [0.44, 0.97], [0.55, 0.97], [0.55, 0.91], [0.63, 0.91], [0.63, 0.97], [0.74, 0.97], [0.74, 0.91], [0.84, 0.91], [0.84, 0.97], [0.95, 0.97], [0.95, 0.91], [1.03, 0.91], [1.03, 0.97], [1.14, 0.97], [1.14, 0.84]]]), s.arch(0.76, 0.03, 0.5, 0.2));
    s.all(s.man(MAN, { hip: [0.78, 0.26], lean: -0.14, face: -1, nod: -0.06, h: 0.64, hands: [[0.54, 0.42], [0.66, 0.5]], feet: [[0.62, 0.05], [0.66, 0.05]], sits: true, knees: [-1, -1] }, 'yellow', undefined, 'wood')); s.put(s.one('steel', [oval([0.62, 0.085], 0.036, 0.026), ...[0, 1, 2].map((i) => oval([0.55 - i * 0.055, 0.035 + (i % 2) * 0.02], 0.03, 0.018, 0.5 - i * 0.6)), ...[0, 1, 2, 3].map((i) => oval([0.9 + (i % 2) * 0.012, 0.42 - i * 0.055], 0.018, 0.032))]));
    s.holy(stand(0.24, [[0.5, 0.44], [0.34, 0.4]], 1, { lean: 0.08, nod: 0.05 })); s.all(s.man({ who: 'soldier', head: 'helmet', short: true, beard: true }, { hip: [-0.04, 0.16], lean: 0.25, face: 1, nod: 0.55, h: 0.6, hands: [[0.1, 0.28], [0.12, 0.3]], feet: [[0.16, 0.02], [0.14, 0.02]], sits: true, knees: [1, 1] }, 'ruby')); return { reads: 'The saint takes a prisoner by the hand and leads him out of a tower. His chains lie broken, and the guard is asleep.' };
  },
  // The child in the well.
  (s) => {
    const a = s.man(WIFE, knelt(0.86, -1, [[0.66, 0.5], [0.68, 0.44]], { nod: 0.02 }), 'grass', 'yellow'); s.put(a.back, a.body, a.head); s.put(s.one('dark', [oval([0.5, 0.29], 0.19, 0.05)])); s.all(s.man({ who: 'child', beard: false, bare: 'all' }, { hip: [0.5, 0.31], lean: 0, face: 0, nod: -0.05, h: 0.46, hands: [[0.35, 0.58], [0.64, 0.57]], elbows: [1, -1], feet: [[0.48, 0.1], [0.52, 0.1]] })); s.put(a.arm);
    s.put(s.one('clear', [[[0.29, 0], [0.29, 0.29], ...curve([[0.29, 0.29], [0.38, 0.25], [0.5, 0.235], [0.62, 0.25], [0.71, 0.29]]), [0.71, 0]]], [[[0.3, 0.13], [0.7, 0.13]], [[0.42, 0.13], [0.42, 0.24]], [[0.58, 0.13], [0.58, 0.24]], [[0.36, 0], [0.36, 0.12]], [[0.5, 0], [0.5, 0.12]], [[0.64, 0], [0.64, 0.12]]]), s.one('sky', [[0.34, 0.2], [0.66, 0.18], [0.3, 0.1]].map(([x, y]) => round([[x, y], 0.016], [[x, y + 0.035], 0.006]))));
    s.holy(stand(0.1, [[0.38, 0.72], [0.2, 0.44]], 1, { lean: 0.06, nod: 0.04 })); return { reads: 'A child who fell into a well comes up alive, with arms in the air. The mother kneels to take hold, and the saint blesses them.' };
  },
  // The dream.
  (s) => {
    s.put(s.one('yellow', [[...curve([[-0.06, 0.62], [0.08, 0.9], [0.5, 1.02], [0.92, 0.9], [1.06, 0.62]]), ...curve([[1.0, 0.62], [0.88, 0.84], [0.5, 0.95], [0.12, 0.84], [0.0, 0.62]])]]), s.one('clear', [bar([-0.03, 0.0], [-0.03, 0.63], 0.05), bar([1.03, 0.0], [1.03, 0.63], 0.05)])); s.put(s.one('steel', [bar([0.28, 0.94], [0.28, 0.82], 0.012), curve([[0.23, 0.81], [0.25, 0.76], [0.28, 0.745], [0.31, 0.76], [0.33, 0.81]], true)]), s.one('ruby', [curve([[0.265, 0.815], [0.28, 0.865], [0.295, 0.815]], true)]));
    s.holy(stand(0.7, [[0.46, 0.56], [0.56, 0.44]], -1, { lean: -0.1, nod: 0.12, hip: [0.7, 0.37] })); s.put(s.one('steel', [curve([[0.425, 0.56], [0.4, 0.49], [0.44, 0.455], [0.48, 0.49], [0.455, 0.56]], true), bar([0.44, 0.55], [0.44, 0.6], 0.024)]));
    s.bed(0.06, 0.96, 0.24, 'grass', () => s.all(s.man(WIFE, { ...lying(0.42, 0.3, 0.62, [[0.36, 0.42], [0.38, 0.35]]), lean: -1.2 }, 'ruby', 'clear'))); return { reads: 'A sick woman dreams that the saint stands at her bed with a flask, under a lamp. In the morning she is well.' };
  },
];
export const MIRACLES = LIFE.length;
export const DEEDS = ['Over the sea', 'The crook', 'Bread', 'Building the church', 'The blind man', 'The death', 'The shrine', 'The ship', 'The mason', 'The prisoner', 'The child in the well', 'The dream'];
/** Picture `n` of the twelve, for a saint of this kind. */
export function deedOf(n: number, kind: Kind, hand: Hand, g: Rng): Scene { const s = new Shrine(hand, g, kind), { reads, focus } = LIFE[n](s, g); s.distance('hill'); return { far: s.far, pieces: s.pieces, focus: focus ?? [0, 0, 1, 1], reads }; }
