/**
 * The fourteen stations as scenes: who is there, what each does, and what makes that moment unlike the other thirteen. Every scene has choices left to
 * the random stream. Christ walks towards +x; artists turn the whole set round when it is to be read the other way.
 */
import type { Rng } from '../rng';
import { figure, ribbon, type Dress, type Figure, type Hand, type Part, type Piece, type Pose, type Who } from './figure';
import { bar, between, curve, less, oval, plus, round, turn, unit, type P2 } from './shape';

export interface Scene { /** Behind everything, and only for those who paint a background. */ far: Piece[]; pieces: Piece[]; /** What to keep if the picture is cropped close: x0, y0, x1, y1. */ focus: [number, number, number, number]; /** How this picture shows which station it is. */ reads: string }
export const TITLES = ['Jesus is condemned to death', 'Jesus takes up his cross', 'Jesus falls the first time', 'Jesus meets his mother', 'Simon of Cyrene helps to carry the cross', 'Veronica wipes the face of Jesus', 'Jesus falls the second time', 'Jesus speaks to the women of Jerusalem', 'Jesus falls the third time', 'Jesus is stripped of his garments', 'Jesus is nailed to the cross', 'Jesus dies on the cross', 'Jesus is taken down from the cross', 'Jesus is laid in the tomb'];
/** For those who cut few letters. */
export const SHORT = ['Condemned', 'The cross', 'The first fall', 'His mother', 'Simon', 'Veronica', 'The second fall', 'The women', 'The third fall', 'Stripped', 'Nailed', 'Death', 'Taken down', 'The tomb'];

export const JESUS: Dress = { who: 'jesus', head: 'thorns', halo: 'cross', long: true, beard: true }, MARY: Dress = { who: 'mary', head: 'veil', mantle: true, halo: 'plain' }, JOHN: Dress = { who: 'john', long: true, beard: false, mantle: true, halo: 'plain' };

export class Stage {
  pieces: Piece[] = []; far: Piece[] = []; private ids = 0;
  constructor(readonly hand: Hand, readonly g: Rng) {}
  person(d: Dress, p: Omit<Pose, 'id'>) { return figure(this.hand, d, { ...p, id: ++this.ids }); }
  put(...lists: (Piece[] | Piece | undefined)[]) { for (const l of lists) if (l) this.pieces.push(...(Array.isArray(l) ? l : [l])); }
  all(f: Figure) { this.put(f.back, f.body, f.head, f.arm); return f; }
  thing(part: Part, shape: P2[][], folds: P2[][] = [], rise = 0.5, who: Who = 'none'): Piece { return { who, part, shape, folds, lines: [], rise, id: 0 }; }
  /** A cross from its foot to its top, with the beam at `at` of the way down from the top. */
  cross(foot: P2, top: P2, half = 0.2, at = 0.24, wide = 0.052, rise = 0.55): Piece {
    const u = unit(less(foot, top)), n: P2 = [-u[1], u[0]], c = between(top, foot, at), a = plus(c, n, half), b = plus(c, n, -half), grain = [-0.24, 0.12, 0.3].flatMap((k): P2[][] => [[plus(plus(top, n, wide * k), u, 0.02), plus(plus(foot, n, wide * k), u, -0.02)]]).concat([-0.2, 0.2].flatMap((k): P2[][] => [[plus(plus(a, u, wide * k), n, -0.01), plus(plus(c, u, wide * k), n, wide * 0.5)], [plus(plus(b, u, wide * k), n, 0.01), plus(plus(c, u, wide * k), n, -wide * 0.5)]]));
    return this.thing('wood', [bar(foot, top, wide), bar(a, b, wide)], grain, rise);
  }
  soldier(x: number, face: number, p: Partial<Pose> & { spear?: P2; lean?: number }, mantle = this.g.chance(0.6)) {
    const f = this.person({ who: 'soldier', head: 'helmet', short: true, mantle, beard: this.g.chance(0.5) }, { hip: [x, 0.345], lean: 0, face, hands: [undefined, undefined], feet: [[x + 0.05, 0.02], [x - 0.06, 0.02]], h: 0.71, ...p });
    if (p.spear) this.spear(p.spear); return f;
  }
  spear([x, lean]: P2) { const a: P2 = [x, 0.01], b: P2 = [x + lean, 0.97], u = unit(less(b, a)); this.put(this.thing('leather', [bar(a, b, 0.012)], [], 0.4), this.thing('iron', [[plus(b, turn(u, Math.PI / 2), 0.016), plus(b, u, 0.075), plus(b, turn(u, -Math.PI / 2), 0.016), plus(b, u, -0.012)]], [], 0.42)); }
  /** Walls and towers, or hills, far behind. */
  distance(kind: 'city' | 'hill' | 'bare') {
    const g = this.g;
    if (kind === 'city') for (let x = -0.3; x < 1.3;) { const w = g.range(0.1, 0.24), top = g.range(0.42, 0.72), q: P2[] = [[x, 0.1], [x, top]]; if (g.chance(0.4)) q.push([x + w / 2, top + g.range(0.06, 0.12)]); else for (let k = 0; k < 5; k++) q.push([x + (w * k) / 5, top + (k % 2 ? 0 : 0.03)], [x + (w * (k + 1)) / 5, top + (k % 2 ? 0 : 0.03)]); q.push([x + w, top], [x + w, 0.1]); this.far.push(this.thing('stone', [q], [], 0.06), this.thing('dark', [[[x + w * 0.4, top - 0.16], [x + w * 0.4, top - 0.1], [x + w * 0.5, top - 0.08], [x + w * 0.6, top - 0.1], [x + w * 0.6, top - 0.16]]], [], 0.03)); x += w * g.range(0.85, 1.25); }
    if (kind === 'hill') for (const [h, k] of [[0.46, 0.3], [0.3, 0.8]] as const) this.far.push(this.thing('ground', [[[-0.4, 0], ...curve(Array.from({ length: 6 }, (_, i): P2 => [-0.4 + i * 0.36, h + g.wobble(0.09)])), [1.4, 0]]], [], 0.04 + k * 0.03));
    this.far.push(this.thing('ground', [[[-0.5, -0.4], [-0.5, 0.055], ...curve([[-0.5, 0.055], [0.1, 0.045 + g.wobble(0.02)], [0.6, 0.06 + g.wobble(0.02)], [1.5, 0.05]]), [1.5, -0.4]]], [], 0.1));
  }
  /** Christ on his way under the cross, which rests on his shoulder and trails behind. */
  bearing(x: number, o: { lean?: number; slope?: number; far?: P2; near?: P2; face?: number; nod?: number; long?: number; foot?: P2 } = {}) {
    const lean = o.lean ?? 0.27, hip: P2 = [x, 0.325], s: P2 = plus(hip, [Math.sin(lean), Math.cos(lean)], 0.205), a = o.slope ?? 0.66, c = plus(s, [0.075, 0.05]), u: P2 = [Math.cos(a), Math.sin(a)], tail = Math.min(o.long ?? 0.62, (c[1] - 0.03) / Math.sin(a)), foot = o.foot ?? plus(c, u, -tail), v = unit(less(c, foot)), down: P2 = [v[1], -v[0]];
    const f = this.person(JESUS, { hip, lean, face: o.face ?? 1, nod: o.nod ?? 0.12, hands: [o.near ?? plus(c, down, 0.115), o.far ?? plus(plus(c, v, 0.05), down, -0.02)], feet: [[x + 0.11, 0.025], [x - 0.13, 0.04]] });
    return { f, cross: this.cross(foot, plus(c, v, 0.16), 0.2, 0.16 / (0.16 + Math.hypot(...less(c, foot)))), foot, middle: c, u: v };
  }
  /** Him, with the wood behind his head and under his hand. */
  walk(b: ReturnType<Stage['bearing']>) { this.put(b.f.back, b.cross, b.f.body, b.f.head, b.f.arm); }
}

const SCENES: ((s: Stage, g: Rng) => { focus: Scene['focus']; reads: string; far?: 'city' | 'hill' | 'bare' })[] = [
  // 1. Pilate washes his hands.
  (s, g) => {
    const px = 0.16, seat = 0.3, jx = 0.72, looks = g.chance(0.5) ? -1 : 0;
    s.put(s.thing('stone', [[[px - 0.17, 0], [px - 0.17, 0.74], [px - 0.13, 0.8], [px - 0.09, 0.74], [px - 0.09, 0.24], [px + 0.09, 0.24], [px + 0.09, 0.09], [px + 0.2, 0.09], [px + 0.2, 0]]], [[[px - 0.13, 0.04], [px - 0.13, 0.72]], [[px - 0.08, 0.2], [px + 0.08, 0.2]]], 0.3));
    if (g.chance(0.7)) s.all(s.soldier(jx + 0.2, -1, { spear: [jx + 0.3, 0.0], hands: [[jx + 0.045, 0.47], [jx + 0.3, 0.52]], rise: 0.4 }));
    const p = s.person({ who: 'pilate', head: 'laurel', mantle: true, beard: false }, { hip: [px, seat], lean: 0.06, face: 1, nod: 0.1, hands: [[px + 0.24, 0.46], [px + 0.225, 0.49]], feet: [[px + 0.17, 0.11], [px + 0.13, 0.11]], knees: [1, 1], sits: true }); s.put(p.back, p.body, p.head);
    const bx = px + 0.3, boy = s.person({ who: 'servant', short: true }, { hip: [bx + 0.1, 0.24], lean: 0.02, face: -1, nod: 0.1, h: 0.5, hands: [[bx + 0.04, 0.36], [bx + 0.03, 0.53]], feet: [[bx + 0.08, 0.015], [bx + 0.14, 0.015]] });
    s.put(boy.back, s.thing('water', [ribbon(curve([[bx - 0.025, 0.565], [bx - 0.04, 0.52], [bx - 0.045, 0.4]]), 0.014)], [], 0.45), p.arm, boy.body, boy.head, boy.arm, s.thing('metal', [curve([[bx - 0.12, 0.392], [bx - 0.09, 0.345], [bx - 0.04, 0.33], [bx + 0.01, 0.345], [bx + 0.04, 0.392]])], [], 0.85), s.thing('metal', [curve([[bx - 0.02, 0.575], [bx + 0.015, 0.6], [bx + 0.055, 0.585], [bx + 0.06, 0.54], [bx + 0.03, 0.52], [bx + 0.005, 0.54]], true)], [], 0.8));
    const j = s.person(JESUS, { hip: [jx, 0.36], lean: 0, face: looks, nod: looks ? 0.08 : 0.05, hands: looks ? [[jx - 0.1, 0.375], [jx - 0.09, 0.39]] : [[jx + 0.0, 0.385], [jx + 0.0, 0.37]], feet: [[jx - 0.045, 0.02], [jx + 0.045, 0.02]], elbows: looks ? undefined : [-1, 1] }); s.all(j);
    const w: P2 = looks ? [jx - 0.105, 0.385] : [jx, 0.378]; s.put(s.thing('rope', [oval(w, 0.019, 0.026), ribbon(curve([w, plus(w, [0.012, -0.08]), plus(w, [-0.006, -0.15])]), 0.01)], [], 0.95));
    return { focus: [0, 0.18, 1, 0.86], reads: 'Pilate, crowned and seated, has water poured over his hands. Christ stands before him with his own hands tied.', far: 'city' };
  },
  // 2. The cross is given to him, still upright.
  (s, g) => {
    const x = 0.32, lean = g.range(0.16, 0.24), foot: P2 = [0.6, 0.02], top: P2 = plus(foot, [Math.sin(lean) * -0.9, Math.cos(lean) * 0.93]), on = (t: number) => between(foot, top, t);
    const m = s.soldier(0.86, -1, { hands: [plus(on(0.5), [0.045, 0]), plus(on(0.72), [0.1, 0])], lean: -0.1, feet: [[0.82, 0.02], [0.93, 0.02]] });
    const j = s.person(JESUS, { hip: [x, 0.345], lean: 0.06, face: 1, nod: -0.05, hands: [plus(on(0.5), [-0.045, 0]), plus(on(0.63), [-0.05, 0])], feet: [[x + 0.06, 0.02], [x - 0.06, 0.03]] });
    s.put(m.back, j.back, m.body, m.head, s.cross(foot, top, 0.21), j.body, j.head, j.arm, m.arm);
    if (g.chance(0.6)) { const k = s.soldier(0.1, 1, { hands: [[0.24, 0.46], undefined], rise: 0.35, spear: [0.02, 0.02] }); s.pieces.splice(0, 0, ...k.back, ...k.body, ...k.head, ...k.arm); }
    return { focus: [0.1, 0.2, 0.95, 1], reads: 'The cross stands upright and is being handed over. He reaches out with both arms to take it: from here on he carries it.', far: 'city' };
  },
  // 3. One knee.
  (s, g) => {
    const x = 0.42, hip: P2 = [x, 0.225], c: P2 = [x + 0.17, 0.455], a = g.range(0.42, 0.56), u: P2 = [Math.cos(a), Math.sin(a)], foot = plus(c, u, -Math.min(0.6, (c[1] - 0.05) / Math.sin(a)));
    const j = s.person(JESUS, { hip, lean: 0.62, face: 1, nod: 0.14, hands: [[x + 0.31, 0.055], plus(c, [0.07, -0.02])], feet: [[x + 0.13, 0.03], [x - 0.22, 0.03]], knees: [1, 1], elbows: [0, 0] });
    if (g.chance(0.75)) { const m = s.soldier(0.86, -1, { hands: [[0.71, 0.5], [0.7, 0.62]], lean: -0.1, rise: 0.4 }); s.all(m); }
    s.put(j.back, s.cross(foot, plus(c, u, 0.17), 0.2, 0.17 / (0.17 + Math.hypot(...less(c, foot)))), j.body, j.head, j.arm);
    return { focus: [0.12, 0, 0.92, 0.72], reads: 'He is down on one knee, with one hand on the ground and the other still on the cross. The first fall is the least: he is half way up again.', far: g.pick(['hill', 'city']) };
  },
  // 4. His mother.
  (s, g) => {
    const b = s.bearing(0.34, { lean: 0.17, nod: 0.02, far: [0.57, 0.5] }), touch = g.chance(0.5), mx = 0.75;
    const m = s.person(MARY, { hip: [mx, 0.325], lean: -0.08, face: -1, nod: -0.02, h: 0.67, hands: touch ? [[0.565, 0.585], [0.6, 0.5]] : [[0.6, 0.47], [0.59, 0.52]], feet: [[mx - 0.05, 0.02], [mx + 0.05, 0.02]] });
    if (g.chance(0.55)) s.all(s.person({ ...JOHN, halo: undefined }, { hip: [mx + 0.17, 0.335], lean: -0.04, face: -1, nod: 0.1, hands: [[mx + 0.04, 0.46], undefined], feet: [[mx + 0.13, 0.02], [mx + 0.21, 0.02]], rise: 0.35 }));
    s.put(m.back); s.walk(b); s.put(m.body, m.head, m.arm);
    return { focus: [0.18, 0.26, 0.97, 0.84], reads: 'A woman in blue with a halo stands face to face with him, and they reach for each other. Nobody else in the story stands so close.', far: g.pick(['city', 'hill']) };
  },
  // 5. Simon.
  (s, g) => {
    const foot: P2 = [0.1, 0.36], b = s.bearing(0.6, { foot, lean: 0.3 }), x = 0.2, q = between(foot, b.middle, 0.2), r = between(foot, b.middle, 0.42);
    const m = s.person({ who: 'simon', head: g.chance(0.6) ? 'turban' : 'bare', beard: true, short: true }, { hip: [x, 0.325], lean: 0.2, face: 1, nod: 0.04, hands: [plus(r, [-0.01, -0.03]), plus(q, [0.02, -0.03])], feet: [[x + 0.1, 0.02], [x - 0.1, 0.035]] });
    if (g.chance(0.5)) s.all(s.soldier(0.93, -1, { hands: [[0.8, 0.56], [0.97, 0.5]], spear: [0.985, 0.0], rise: 0.35 }));
    s.put(m.back, m.body, m.head, b.f.back, b.cross, b.f.body, b.f.head, b.f.arm, m.arm);
    return { focus: [0.02, 0.24, 1, 0.86], reads: 'A second man walks behind and lifts the foot of the cross off the ground, in a short working tunic. It takes two now.', far: g.pick(['hill', 'city']) };
  },
  // 6. Veronica.
  (s, g) => {
    const b = s.bearing(0.3, { lean: 0.2, nod: -0.02 }), kneels = g.chance(0.5), vx = 0.83, cy = kneels ? 0.3 : 0.38, cx = 0.62, w = 0.115, h = 0.135;
    const v = s.person({ who: 'veronica', head: 'veil', halo: g.chance(0.4) ? 'plain' : undefined }, kneels ? { hip: [vx, 0.2], lean: -0.12, face: -1, nod: -0.08, h: 0.67, hands: [[cx + w, cy + h + 0.005], [cx - w + 0.05, cy + h + 0.015]], feet: [[vx + 0.18, 0.03], [vx + 0.16, 0.03]], knees: [-1, -1] } : { hip: [vx, 0.325], lean: -0.1, face: -1, h: 0.67, hands: [[cx + w, cy + h + 0.005], [cx - w + 0.06, cy + h + 0.012]], feet: [[vx - 0.03, 0.02], [vx + 0.07, 0.02]] });
    s.walk(b); s.put(v.back, v.body, v.head);
    const edge: P2[] = curve([[cx - w, cy + h], [cx - w * 0.4, cy + h * 0.9], [cx + w * 0.4, cy + h * 0.9], [cx + w, cy + h], [cx + w * 0.96, cy], [cx + w * 1.02, cy - h * 0.95], [cx + w * 0.4, cy - h * 1.06], [cx - w * 0.4, cy - h * 0.98], [cx - w * 1.02, cy - h * 1.04], [cx - w * 0.95, cy]], true);
    s.put(s.thing('cloth', [edge], [curve([[cx - w * 0.82, cy + h * 0.85], [cx - w * 0.86, cy - h * 0.9]]), curve([[cx + w * 0.82, cy + h * 0.85], [cx + w * 0.88, cy - h * 0.9]])], 0.85));
    const face = s.person({ ...JESUS, halo: undefined }, { hip: [cx, cy - 0.41], lean: 0, face: 0, h: 0.86, hands: [], feet: [[0, 0], [0, 0]] }); s.put(face.head.filter((q) => q.part !== 'skin' || q.lines.length).map((q) => ({ ...q, rise: 0.93 })), v.arm);
    return { focus: [0.14, 0.12, 0.98, 0.84], reads: 'A woman holds up a cloth, and his face is printed on it, crown and all.', far: g.pick(['city', 'hill']) };
  },
  // 7. Hands and knees.
  (s, g) => {
    const x = 0.36, hip: P2 = [x, 0.225], c: P2 = [x + 0.15, 0.36], a = g.range(0.26, 0.38), u: P2 = [Math.cos(a), Math.sin(a)], foot = plus(c, u, -Math.min(0.55, (c[1] - 0.06) / Math.sin(a)));
    const j = s.person(JESUS, { hip, lean: 1.28, face: 1, nod: -0.3, hands: [[x + 0.24, 0.05], [x + 0.31, 0.055]], feet: [[x - 0.2, 0.03], [x - 0.15, 0.03]], knees: [1, 1], elbows: [-1, -1] });
    const pull = g.chance(0.6), m = s.soldier(0.87, -1, pull ? { hands: [[0.75, 0.42], [0.79, 0.45]], lean: 0.16, feet: [[0.8, 0.02], [0.95, 0.02]] } : { hands: [[0.76, 0.56], [0.94, 0.82]], lean: -0.12, elbows: [0, 0] });
    s.put(m.back, m.body, m.head, j.back, j.body, j.head, s.cross(foot, plus(c, u, 0.24), 0.2, 0.24 / (0.24 + Math.hypot(...less(c, foot))), 0.052, 0.8), j.arm);
    s.put(s.thing('rope', [ribbon(pull ? curve([[0.76, 0.42], [0.69, 0.33], [x + 0.21, 0.26]]) : curve([[0.93, 0.84], [0.84, 0.94], [0.72, 0.9], [0.64, 0.78]]), 0.011)], [], 0.85), m.arm);
    return { focus: [0.06, 0, 0.98, 0.78], reads: `He is on his hands and knees with the cross across his back, and a soldier ${pull ? 'hauls him on by a rope' : 'raises a lash'}. Lower than the first fall, but not yet flat.`, far: g.pick(['hill', 'city']) };
  },
  // 8. The women.
  (s, g) => {
    const b = s.bearing(0.27, { lean: 0.08, nod: 0.06, slope: 0.86, far: [0.5, 0.66] }), kid = g.chance(0.75), n = g.int(2, 3);
    for (let i = n - 1; i >= 0; i--) { const x = 0.68 + i * 0.13, low = i === 0 && g.chance(0.5), h = 0.65 - (i % 2) * 0.03, weep = g.chance(0.5) || i > 0; s.all(s.person({ who: 'woman', head: 'veil', mantle: i % 2 === 0 }, { hip: [x, low ? 0.2 : 0.315], lean: low ? -0.12 : -0.06, face: -1, nod: low ? -0.16 : 0.14, h, hands: weep ? [[x - 0.075, low ? 0.41 : 0.545], [x - 0.07, low ? 0.4 : 0.535]] : [[x - 0.17, 0.47], [x - 0.15, 0.5]], feet: low ? [[x + 0.17, 0.03], [x + 0.15, 0.03]] : [[x - 0.04, 0.02], [x + 0.05, 0.02]], knees: low ? [-1, -1] : undefined, rise: 0.65 - i * 0.14 })); }
    s.walk(b);
    if (kid) s.all(s.person({ who: 'child' }, { hip: [0.56, 0.2], lean: -0.05, face: -1, nod: -0.2, h: 0.4, hands: [[0.47, 0.32], [0.65, 0.26]], feet: [[0.54, 0.015], [0.59, 0.015]], rise: 0.7 }));
    return { focus: [0.14, 0.14, 0.98, 0.84], reads: `He has stopped and lifts his hand to speak. ${n === 2 ? 'Two' : 'Three'} women${kid ? ' and a child' : ''} face him, weeping.`, far: 'city' };
  },
  // 9. Flat.
  (s, g) => {
    const x = 0.36, a = g.range(0.1, 0.18), c: P2 = [x + 0.13, 0.215], u: P2 = [Math.cos(a), Math.sin(a)], j = s.person(JESUS, { hip: [x, 0.095], lean: Math.PI / 2 + 0.06, face: 1, nod: g.range(-0.3, -0.1), hands: [[x + 0.42, 0.035], [x + 0.44, 0.06]], feet: [[x - 0.34, 0.03], [x - 0.33, 0.05]], knees: [1, 1] });
    const n = g.int(1, 2); for (let i = 0; i < n; i++) { const mx = i ? 0.17 : 0.94; s.all(s.soldier(mx, i ? 1 : -1, { spear: i ? undefined : [1.02, 0], hands: i ? [[0.31, 0.3], [0.34, 0.33]] : [[0.81, 0.44], [1.01, 0.5]], lean: i ? 0.32 : -0.12, rise: 0.35 })); }
    s.put(j.back, j.body, j.head, j.arm, s.cross(plus(c, u, -0.44), plus(c, u, 0.24), 0.2, 0.24 / 0.68, 0.054, 0.9));
    return { focus: [0, -0.03, 1, 0.62], reads: 'He lies full length, face down, with the whole cross on top of him. The third fall is the lowest.', far: 'hill' };
  },
  // 10. Stripped.
  (s, g) => {
    const x = 0.5, j = s.person({ ...JESUS, bare: 'all' }, { hip: [x, 0.366], lean: 0, face: 0, nod: g.pick([-0.14, 0.14]), hands: [[x + 0.02, 0.43], [x - 0.02, 0.415]], feet: [[x - 0.035, 0.02], [x + 0.035, 0.02]] });
    const l = s.soldier(0.13, 1, { hands: [[0.3, 0.6], [0.3, 0.42]], lean: -0.08, feet: [[0.2, 0.02], [0.06, 0.02]] }, false), r = s.soldier(0.87, -1, { hands: [[0.7, 0.62], [0.71, 0.4]], lean: 0.08, feet: [[0.8, 0.02], [0.94, 0.02]] }, false);
    const robe = s.thing('robe', [curve([[0.25, 0.63], [0.36, 0.57], [0.5, 0.52], [0.64, 0.57], [0.75, 0.65], [0.77, 0.5], [0.74, 0.36], [0.69, 0.13], [0.6, 0.17], [0.5, 0.12], [0.4, 0.17], [0.31, 0.12], [0.26, 0.34], [0.23, 0.5]], true)], [[0.31, 0.28], [0.38, 0.34], [0.62, 0.64], [0.69, 0.71]].map(([a, b]) => curve([[b, 0.58], [(a + b) / 2, 0.36], [a, 0.17]])), 0.3, 'jesus');
    s.put(l.back, r.back, l.body, r.body, l.head, r.head, robe, l.arm, r.arm); s.all(j);
    if (g.chance(0.75)) for (const [dx, t] of [[0.3, 0.3], [0.36, 0.9]]) { const c: P2 = [dx, 0.035]; s.put(s.thing('cloth', [[0, 1, 2, 3].map((k) => plus(c, turn([0.02, 0.02], t + (k * Math.PI) / 2)))], [], 0.8), ...[0, 1].map((k) => s.thing('dark', [oval(plus(c, turn([0.008, 0.006], t + k * 3.1)), 0.0042, 0.0042, 0, 8)], [], 0.82))); }
    return { focus: [0.08, 0.1, 0.92, 0.84], reads: 'Two soldiers drag his robe away from either side, and he stands naked but for a cloth. The dice they will throw for it are on the ground.', far: 'hill' };
  },
  // 11. Nailed.
  (s, g) => {
    const a = g.range(0.1, 0.17), u: P2 = [Math.cos(a), Math.sin(a)], on = (t: number, up = 0): P2 => plus(plus([0.06, 0.06], u, t), [-u[1], u[0]], up), two = g.chance(0.55), hand = on(0.86, 0.045);
    const wood = s.cross(on(0), on(0.92), 0.17, 0.28, 0.056, 0.3);
    const j = s.person({ ...JESUS, bare: 'all' }, { hip: on(0.4, 0.075), lean: Math.PI / 2 - a, face: -1, nod: -0.14, hands: [on(0.83, 0.05), undefined], feet: [on(0.06, 0.06), on(0.05, 0.05)], knees: [1, 1] });
    const m = s.person({ who: 'man', head: g.chance(0.5) ? 'turban' : 'bare', beard: true, short: true }, { hip: [0.92, 0.29], lean: -0.34, face: -1, nod: 0.24, hands: [[0.775, 0.66], plus(hand, [0.01, 0.085])], elbows: [1, 0], feet: [[0.83, 0.05], [1.0, 0.03]], knees: [-1, -1], rise: 0.75 });
    if (two) s.all(s.soldier(0.2, 1, { hands: [[0.32, 0.5], undefined], spear: [0.09, 0], rise: 0.35 }));
    s.put(m.back, m.body, m.head, wood, j.all(), s.thing('iron', [bar(plus(hand, [-0.004, -0.02]), plus(hand, [0.004, 0.085]), 0.007, 0.016)], [], 0.95), m.arm);
    const h: P2 = [0.765, 0.72]; s.put(s.thing('wood', [bar([0.79, 0.62], [0.755, 0.78], 0.016)], [], 0.9), s.thing('iron', [bar(plus(h, [-0.07, 0.035]), plus(h, [0.04, 0.062]), 0.05)], [], 0.95));
    return { focus: [0.24, 0, 1.02, 0.84], reads: 'The cross lies on the ground with him stretched along it. A man bends over his hand with a nail, and the hammer is raised.', far: 'hill' };
  },
  // 12. Death.
  (s, g) => {
    const x = 0.5, y = 0.86, sun = g.pick(['sun', 'both', 'none']);
    if (sun !== 'none') { s.put({ ...s.thing('sun', [oval([0.2, 0.93], 0.055)], [oval([0.2, 0.93], 0.036)], 0.12) }); if (sun === 'both') s.put(s.thing('sun', [curve([[0.8, 0.985], [0.835, 0.96], [0.84, 0.92], [0.81, 0.885], [0.77, 0.885], [0.805, 0.92], [0.812, 0.95]], true)], [], 0.12)); }
    s.put(s.thing('stone', [curve([[0.28, 0.02], [0.36, 0.09], [0.5, 0.12], [0.64, 0.09], [0.74, 0.02]])], [], 0.15), s.cross([x, 0.05], [x, 1.03], 0.3, (1.03 - y) / 0.98, 0.056, 0.3));
    const board: P2 = [x, 0.985]; s.put({ text: true, ...s.thing('cloth', [bar(plus(board, [-0.06, 0]), plus(board, [0.06, 0]), 0.045)], [], 0.4), lines: [-0.042, -0.016, 0.012, 0.038].flatMap((d, i): P2[][] => { const q = (a: number, b: number): P2 => plus(board, [d + a * 0.012, b * 0.013]); return i === 0 || i === 3 ? [[q(0, -1), q(0, 1)]] : i === 1 ? [[q(-0.6, -1), q(-0.6, 1), q(0.7, -1), q(0.7, 1)]] : [[q(-0.6, -1), q(-0.6, 1), q(0.5, 0.8), q(0.5, 0.2), q(-0.6, 0), q(0.7, -1)]]; }) });
    const j = s.person({ ...JESUS, bare: 'all' }, { hip: [x + 0.006, 0.52], lean: -0.03, face: 0, nod: -0.36, hands: [[x - 0.235, y - 0.012], [x + 0.235, y - 0.012]], elbows: [1, -1], feet: [[x - 0.012, 0.19], [x + 0.014, 0.185]], knees: [1, 1], h: 0.72 }); s.all(j);
    s.put(...([[x - 0.262, y], [x + 0.262, y], [x, 0.175]] as P2[]).map((q) => s.thing('iron', [oval(q, 0.0085, 0.0085, 0, 10)], [], 0.95)));
    const grief = g.chance(0.5), m = s.person(MARY, { hip: [0.15, 0.315], lean: 0.05, face: 1, nod: -0.12, h: 0.65, hands: grief ? [[0.235, 0.555], [0.225, 0.545]] : [[0.27, 0.45], [0.265, 0.47]], feet: [[0.19, 0.02], [0.11, 0.02]] }), o = s.person(JOHN, { hip: [0.86, 0.33], lean: -0.04, face: -1, nod: -0.16, h: 0.68, hands: g.chance(0.5) ? [[0.78, 0.57], [0.76, 0.42]] : [[0.72, 0.52], [0.74, 0.47]], feet: [[0.82, 0.02], [0.9, 0.02]] }); s.all(m); s.all(o);
    return { focus: [0.12, 0.4, 0.88, 1.05], reads: `He hangs on the cross, his head fallen to one side, between his mother and John.${sun === 'none' ? '' : ' The sun has gone dark.'}`, far: 'hill' };
  },
  // 13. In her lap.
  (s, g) => {
    const x = 0.5, y = 0.84, ladder = g.chance(0.65); s.put(s.cross([x, 0.05], [x, 1.02], 0.29, (1.02 - y) / 0.97, 0.054, 0.2));
    if (ladder) { const a: P2 = [0.88, 0.04], b: P2 = [0.64, 0.95], n = 9; s.put(s.thing('leather', [bar(a, b, 0.016), bar(plus(a, [0.085, 0.01]), plus(b, [0.075, 0.01]), 0.016), ...Array.from({ length: n }, (_, i) => bar(plus(between(a, b, (i + 0.7) / n), [-0.006, 0]), plus(between(a, b, (i + 0.7) / n), [0.088, 0.01]), 0.013))], [], 0.25)); }
    s.put(s.thing('cloth', [curve([[0.24, 0.87], [0.3, 0.885], [0.5, 0.8], [0.7, 0.885], [0.765, 0.87], [0.775, 0.62], [0.735, 0.58], [0.7, 0.63], [0.69, 0.8], [0.5, 0.745], [0.31, 0.8], [0.3, 0.6], [0.26, 0.55], [0.225, 0.6]], true)], [curve([[0.27, 0.86], [0.265, 0.6]]), curve([[0.73, 0.86], [0.74, 0.62]]), curve([[0.32, 0.845], [0.5, 0.775], [0.68, 0.845]])], 0.3));
    if (!ladder || g.chance(0.4)) s.all(s.person(JOHN, { hip: [0.17, 0.31], lean: 0.12, face: 1, nod: 0.3, hands: [[0.3, 0.42], [0.31, 0.38]], feet: [[0.2, 0.02], [0.12, 0.02]], rise: 0.4 }));
    // She sits facing us, with him across her knees, his head towards the left.
    const m = s.person(MARY, { hip: [0.5, 0.25], lean: -0.08, face: 0, nod: -0.3, h: 0.72, hands: [[0.33, 0.33], [0.6, 0.3]], elbows: [-1, 1], feet: [[0.42, 0.03], [0.6, 0.03]], knees: [-1, 1] });
    const lap = s.thing('mantle', [curve([[0.36, 0.3], [0.5, 0.33], [0.66, 0.29], [0.74, 0.2], [0.76, 0.03], [0.62, 0.02], [0.5, 0.035], [0.36, 0.02], [0.25, 0.03], [0.3, 0.2]], true)], [[0.34, 0.3], [0.44, 0.42], [0.55, 0.56], [0.64, 0.7]].map(([a, b]) => curve([[a + 0.04, 0.27], [(a + b) / 2, 0.15], [b, 0.05]])), 0.66, 'mary'); lap.id = m.body[0].id;
    const j = s.person({ ...JESUS, bare: 'all', head: 'bare' }, { hip: [0.53, 0.275], lean: -1.12, face: 1, nod: -0.5, hands: [[0.4, 0.075], [0.55, 0.33]], feet: [[0.9, 0.06], [0.88, 0.05]], knees: [1, 1], h: 0.7, rise: 0.85 });
    s.put(m.back, m.body, m.head, m.arm[2], m.arm[3], lap, j.all(), m.arm[0], m.arm[1]);
    return { focus: [0.12, 0, 0.94, 0.92], reads: `The cross is empty${ladder ? ', with a ladder against it' : ''} and a winding cloth hangs from its arms. His body lies across his mother's knees.`, far: 'hill' };
  },
  // 14. The tomb.
  (s, g) => {
    const carved = g.chance(0.5), top = 0.27;
    s.put(s.thing('stone', [[[-0.08, 0], [-0.08, 0.7], ...curve([[-0.08, 0.7], [0.1, 0.93], [0.5, 1.0], [0.9, 0.93], [1.08, 0.7]]), [1.08, 0]]], [], 0.1), s.thing('dark', [[[0.04, 0], [0.04, 0.55], ...Array.from({ length: 15 }, (_, i): P2 => [0.5 - Math.cos((i / 14) * Math.PI) * 0.46, 0.55 + Math.sin((i / 14) * Math.PI) * 0.33]), [0.96, 0.55], [0.96, 0]]], [], 0.0));
    const l = s.person({ who: 'man', beard: true, head: 'turban' }, { hip: [0.15, 0.345], lean: 0.24, face: 1, nod: 0.16, hands: [[0.34, 0.33], [0.36, 0.4]], feet: [[0.17, 0.02], [0.09, 0.02]], rise: 0.45 }), r = s.person({ ...JOHN, halo: undefined }, { hip: [0.87, 0.34], lean: -0.26, face: -1, nod: 0.14, hands: [[0.72, 0.37], [0.71, 0.41]], feet: [[0.85, 0.02], [0.93, 0.02]], rise: 0.45 });
    const m = s.person(MARY, { hip: [0.55, 0.36], lean: -0.1, face: -1, nod: 0.26, h: 0.66, hands: [[0.42, 0.44], [0.46, 0.45]], feet: [[0.52, 0.05], [0.58, 0.05]], rise: 0.35 }); s.all(m); s.put(l.back, r.back, l.body, r.body, l.head, r.head, l.arm);
    s.put(s.thing('stone', [[[0.14, 0], [0.14, top - 0.05], [0.11, top - 0.04], [0.11, top], [0.89, top], [0.89, top - 0.04], [0.86, top - 0.05], [0.86, 0]]], carved ? [0.24, 0.38, 0.52, 0.66].flatMap((x): P2[][] => [[[x, 0.03], [x, 0.14], [x + 0.05, 0.19], [x + 0.1, 0.14], [x + 0.1, 0.03], [x, 0.03]]]) : [[[0.17, 0.11], [0.5, 0.105]], [[0.55, 0.16], [0.82, 0.155]]], 0.7));
    // Him, wound in the cloth from the neck down.
    const body = round([[0.33, 0.37], 0.05], [[0.45, 0.375], 0.058], [[0.58, 0.36], 0.047], [[0.74, 0.355], 0.03]), j = s.person({ ...JESUS, head: 'bare' }, { hip: [0.5, 0.365], lean: -1.5, face: 1, nod: 0.12, hands: [], feet: [[0.8, 0.36], [0.8, 0.36]], rise: 0.85 });
    s.put(j.back.filter((q) => q.part === 'halo'), j.head, s.thing('cloth', [body, round([[0.74, 0.355], 0.028], [[0.79, 0.375], 0.022])], [0.36, 0.43, 0.5, 0.57, 0.64, 0.71].flatMap((x): P2[][] => [curve([[x, 0.42 - (x - 0.36) * 0.1], [x + 0.025, 0.37], [x + 0.01, 0.325 + (x - 0.36) * 0.03]])]), 0.86), r.arm);
    return { focus: [0.05, 0.02, 0.95, 0.84], reads: 'Under the arch of a cave, his body is let down into a stone tomb, wound in white cloth. Nobody carries a cross any more.', far: 'bare' };
  },
];
export const COUNT = SCENES.length;
/** The scene for station `n`, counted from 0. */
export function sceneOf(n: number, hand: Hand, g: Rng): Scene {
  const s = new Stage(hand, g), { focus, reads, far } = SCENES[n](s, g); s.distance(far ?? 'bare');
  return { far: s.far, pieces: s.pieces, focus, reads };
}
