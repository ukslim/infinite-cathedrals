/**
 * The people of a tree of Jesse, which was how the 12th century drew a family tree: he lies asleep along the foot of the window, a vine grows out of him, and in its branches sit
 * the kings who came after him, the prophets who had said so, Mary and her son. They are carved like the statues, and drawn from in front (`cartoon.ts`). `tree` in glass.wgsl
 * puts them in the window, and grows the vine.
 */
import type { V3 } from '../capital';
import { lerp, M, unit } from '../geometry/mesh';
import { arm, DOWN, facing, FLAT, infant, sitting } from '../nave/mary';
import { add, by, CARRY, carried, frame, hairy, hand, held, opened, robe } from '../nave/statue';
import { Carver, shade, smooth } from '../people/carver';
import { BLESSING, HOLDING } from '../people/face';
import { stream } from '../rng';
import { drawnFrom, TALL } from './cartoon';

/** Eight who sit, two to a layer, in the order that glass.wgsl knows them by; and after them Jesse, who has one to himself. */
export const SEATED = ['David', 'Solomon', 'king', 'young king', 'Isaiah', 'Jeremiah', 'Mary', 'Christ'] as const;
export type Seated = (typeof SEATED)[number];
/** How many layers they fill. */
export const KIN = SEATED.length / 2 + 1;
/** What part of the figure's own frame the drawing of somebody seated covers. The shader has the same numbers. */
export const SAT = { w: 512, h: 512, x0: -0.74, y0: -0.05, metre: 1.48 / 512 }; // `cartoon.ts` and this file need each other, so nothing of its may be asked for up here

/** A strip of parchment along `path`, as wide as `wide` across `side`, with lines of writing on it. */
function scroll(c: Carver, path: (t: number) => V3, side: V3, wide: number) {
  const at = (t: number, k: number): V3 => add(path(t), by(side, k * wide)), rows = 26; c.mark('white'); c.sheet(60, 6, (u, v) => add(at(u, v - 0.5), [0, 0, 0.004]), (u) => add(path(u), [0, 0, -1]), () => 1);
  for (let i = 1; i < rows; i++) { const t = i / rows; c.strokes.push({ pts: [-0.3, -0.1, 0.12, 0.32].map((k, j) => add(at(t + (j % 2 ? 0.004 : -0.004), k), [0, 0, 0.012])), wide: 0.007 }); }
}
/** Carves one of them, with the soles of their feet at y = 0. */
export function seated(c: Carver, who: Seated) {
  const { g } = c, seed = g.range(0, 90), e = g.chance(0.5) ? 1 : -1, old = who === 'David' || who === 'king' || who === 'Isaiah', king = who !== 'Isaiah' && who !== 'Jeremiah' && who !== 'Mary' && who !== 'Christ', prophet = who === 'Isaiah' || who === 'Jeremiah';
  const looks: Parameters<typeof hairy>[2] = who === 'Mary' ? { kind: 'woman', hair: 'veil', hat: 'crown' } : { kind: old ? 'old man' : 'man', hair: who === 'Jeremiah' ? 'bald' : 'locks', ...(who !== 'young king' && { beard: who === 'Christ' || who === 'Solomon' ? 'forked' as const : old ? 'long' as const : 'short' as const }), ...(king && { hat: 'crown' as const }) };
  const turn = who === 'Christ' || who === 'Mary' ? 0 : who === 'David' ? 0.3 : g.range(0.15, 0.4) * e; sitting(c, seed, facing(g.range(0.08, 0.16), turn, 0), false, { shut: 0, grieving: 0, smiling: 0.15 }, 0.15, false, looks);
  const reach = (s: number, wrist: V3, elbow: V3) => { arm(c, s, elbow, wrist, seed + s, 0.05); c.mark('skin'); };
  if (who === 'Mary') {
    infant(c, frame([0.03, 0.668, 0.28], [1, 0, 0], [0, 1, 0], [0, 0, 1]), -1, 0.9); for (const s of [-1, 1]) { const w: V3 = [s * 0.15, 0.7, 0.24]; reach(s, w, [s * 0.265, 0.68, 0.06]); hand(c, s, w, [-s * 0.22, 0.12, 0.9], [-s, -0.1, -0.1], FLAT); } return;
  }
  if (who === 'David') {
    // His harp, without which nobody would know him.
    const o = (x: number, y: number, z = 0): V3 => [0.13 + x, 0.66 + y, 0.33 + z], bow: V3[] = [[0, 0, 0], [0.0, 0.17, 0], [0.02, 0.34, 0], [0.07, 0.43, 0]].map(([x, y]) => o(x - 0.05, y)), neck: V3[] = [[0.02, 0.43, 0], [0.1, 0.36, 0], [0.19, 0.35, 0], [0.24, 0.4, 0]].map(([x, y]) => o(x, y)), box: V3[] = [[-0.05, 0, 0], [0.06, 0.12, 0], [0.16, 0.25, 0], [0.24, 0.4, 0]].map(([x, y]) => o(x, y));
    c.mark('white'); c.sheet(20, 20, (u, v) => { const a = bow[0], low = [0, 1, 2].map((i) => lerp(a[i], box[3][i], u)) as V3, top = [0, 1, 2].map((i) => lerp(a[i], bow[3][i], u) * (1 - u) + lerp(bow[3][i], neck[3][i], u) * u) as V3; return [lerp(low[0], top[0], v), lerp(low[1], top[1], v), 0.322]; }, () => [0, 0.8, -1], () => 1);
    for (let i = 1; i < 9; i++) { const t = i / 9; c.strokes.push({ pts: [o(lerp(-0.04, 0.22, t), lerp(0.02, 0.37, t), 0.012), o(lerp(-0.03, 0.22, t) + 0.01 * (1 - t), 0.36 + 0.02 * Math.cos(t * 5), 0.012)], wide: 0.0055 }); }
    c.mark('gold'); for (const [line, r] of [[bow, 0.019], [neck, 0.019], [box, 0.027]] as const) c.limb(line.map((p): [V3, number] => [p, r]), 30, 12); c.ball(bow[3], [0.028, 0.028, 0.028]);
    const near: V3 = [0.02, 0.8, 0.345], far: V3 = [0.33, 0.83, 0.27]; reach(-1, near, [-0.27, 0.7, 0.08]); hand(c, -1, near, [0.85, 0.32, 0.2], [0.1, -0.2, 1], CARRY); reach(1, far, [0.31, 0.68, 0.04]); hand(c, 1, far, [-0.55, 0.5, 0.45], [-0.3, 0, 1], CARRY); return;
  }
  if (prophet) {
    // One hand points to what he has written, which floats up beside him and over his knees.
    const w: V3 = [e * 0.24, 0.86, 0.25], p: V3 = [-e * 0.1, 0.84, 0.3]; scroll(c, (t) => [e * (0.02 + 0.33 * smooth(0, 0.4, t) + 0.07 * Math.sin(t * 7.5) * t), lerp(0.56, 1.26, t) + 0.06 * Math.sin(t * 5), lerp(0.45, 0.26, t)], unit([0.96, 0.22 * e, 0]), 0.125);
    reach(e, w, [e * 0.285, 0.7, 0.05]); hand(c, e, w, [e * 0.35, 0.45, 0.6], [-e * 0.3, 0.2, 0.9], HOLDING); reach(-e, p, [-e * 0.275, 0.7, 0.07]); hand(c, -e, p, [e * 0.75, 0.3, 0.35], [e * 0.2, -0.3, 0.9], { bend: [[0.25, 0.3], [0.05, 0.05], [1.2, 1.4], [1.3, 1.5], [1.3, 1.5]], lean: [-0.3, 0, 0, 0, 0] }); return;
  }
  if (who === 'Christ') {
    const w: V3 = [-0.235, 0.9, 0.2], b: V3 = [0.15, 0.74, 0.3]; reach(-1, w, [-0.3, 0.7, 0.07]); hand(c, -1, w, [-0.08, 0.95, 0.2], [0.1, -0.1, 1], BLESSING); reach(1, b, [0.285, 0.7, 0.08]); hand(c, 1, b, [-0.45, 0.05, 0.85], [0, 1, 0], CARRY); c.mark('gold'); carried(c, 'orb', frame(add(b, [-0.035, 0.035, 0.075]), [1, 0, 0], [0, 1, 0], [0, 0, 1]), 1); return;
  }
  // Kings have a sceptre or a sword, and the other hand on a knee or about an orb.
  const grip: V3 = [-e * 0.22, 0.86, 0.29], fist = unit([e * 0.55, 0, 0.85]), inward: V3 = unit([e * 0.85, 0, -0.55]), wrist = add(grip, by(fist, -0.083), by(inward, -0.03)), lean = frame(grip, unit([1, e * 0.16, 0]), unit([-e * 0.16, 1, 0]), [0, 0, 1]), rest: V3 = [e * 0.15, 0.69, 0.3];
  reach(-e, wrist, [-e * 0.29, 0.7, 0.07]); hand(c, -e, wrist, fist, inward, HOLDING); c.mark(who === 'young king' ? 'steel' : 'gold'); held(c, who === 'young king' ? 'sword' : 'sceptre', who === 'young king' ? frame(grip, [1, 0, 0], [0, 1, 0], [0, 0, 1]) : lean, -e, grip[1]);
  reach(e, rest, [e * 0.285, 0.69, 0.06]); hand(c, e, rest, [-e * 0.2, -0.05, 0.95], who === 'Solomon' ? [0, 1, 0] : [0, -1, 0.1], who === 'Solomon' ? CARRY : FLAT); if (who === 'Solomon') { c.mark('gold'); carried(c, 'orb', frame(add(rest, [0, 0.03, 0.08]), [1, 0, 0], [0, 1, 0], [0, 0, 1]), e); }
}
/** Jesse asleep, set out as if he stood: his head is propped on his right hand, and that side goes down. */
export function sleeper(c: Carver) {
  const { g } = c, seed = g.range(0, 90), head = facing(0.1, 0.12, -0.2); arm(c, -1, [-0.31, 1.3 - DOWN, 0.1], [-0.15, 1.5 - DOWN, 0.1], seed, 0.05); arm(c, 1, [0.25, 0.68, 0.06], [0.13, 0.5, 0.2], seed + 2, 0.05);
  for (const v of c.b.verts) v.p = [v.p[0], v.p[1] + DOWN, v.p[2]];
  robe(c, seed, 1, true); opened(c, seed); hairy(c, head, { kind: 'old man', hair: 'locks', beard: 'long' }, seed, { shut: 1, grieving: 0, smiling: 0.2 }); c.mark('skin'); hand(c, -1, [-0.15, 1.5, 0.1], [0.25, 0.95, -0.05], [0.75, 0, -0.6], FLAT); hand(c, 1, [0.13, 0.92, 0.2], [-0.75, -0.3, 0.35], [-0.1, 0, -1], FLAT);
}
/** Layer `n` of them, as large as that of a saint. */
export function kin(salt: string, n: number): Uint8Array<ArrayBuffer> {
  const make = (who: string, f: (c: Carver) => void) => { const c = new Carver(M.dressed, stream(salt, 'glass', 'jesse', who), 0, 0.75); f(c); shade(c.b, -0.24); return c; };
  if (n === KIN - 1) return drawnFrom(make('Jesse', sleeper)).data;
  const { w, h } = TALL, data = new Uint8Array(w * h * 4); for (const k of [0, 1]) { const who = SEATED[n * 2 + k]; data.set(drawnFrom(make(who, (c) => seated(c, who)), 0, SAT.y0, SAT).data, k * w * (h / 2) * 4); } return data;
}
