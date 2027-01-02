/** The colours of the county's regiment: what is on each of the silks that hang in an aisle, and how they are painted. `colours.ts` hangs them. */
import { stream } from '../rng';

/** What the cuffs and collars of the regiment were faced with, which is also the ground of its own flag. */
export const FACINGS = { yellow: '#c79a3a', green: '#2d5a3c', buff: '#c9ad7c', blue: '#22335f', white: '#d8d0bc', black: '#2a2724' } as const;
export type Facing = keyof typeof FACINGS;
/** `union` for the one with the King's flag all over it, which each regiment had besides its own. */
export interface Colour { kind: 'colour'; union: boolean; number: number; facing: Facing; /** When it was made: before 1801 the flag had no red saltire, and honours were added as they were won. */ made: number; /** The other face of the silk: the same but for its writing, which reads from there too. */ back: boolean; seed: number }
const ROMAN: [number, string][] = [[90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
export const numeral = (n: number) => { let s = ''; for (const [v, r] of ROMAN) while (n >= v) { s += r; n -= v; } return s; };
export const ordinal = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;
const HONOURS: [number, string][] = [[1801, 'EGYPT'], [1806, 'MAIDA'], [1809, 'CORUNNA'], [1810, 'TALAVERA'], [1812, 'BADAJOZ'], [1813, 'SALAMANCA'], [1813, 'VITTORIA'], [1814, 'NIVELLE'], [1815, 'WATERLOO'], [1826, 'AVA'], [1843, 'CABOOL'], [1846, 'SOBRAON'], [1855, 'ALMA'], [1855, 'INKERMAN'], [1855, 'SEVASTOPOL'], [1858, 'LUCKNOW'], [1879, 'AFGHANISTAN'], [1882, 'EGYPT 1882']];

type Draw = CanvasRenderingContext2D;
/** Writes a line in the middle of something, turned over on the back of the silk. */
function write(x: Draw, words: string, cx: number, y: number, wide: number, back: boolean) { x.save(); x.translate(cx, y); if (back) x.scale(-1, 1); x.fillText(words, 0, 0, wide); x.restore(); }
/** The flag of the union, `w` by `h` from the corner. The red saltire came in with Ireland, and is set a little to one side of the white. */
function union(x: Draw, w: number, h: number, irish: boolean) {
  x.save(); x.beginPath(); x.rect(0, 0, w, h); x.clip(); x.fillStyle = '#26335c'; x.fillRect(0, 0, w, h); const line = (colour: string, wide: number, pts: [number, number][]) => { x.strokeStyle = colour; x.lineWidth = wide; x.beginPath(); pts.forEach(([a, b], i) => (i % 2 ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); }, white = '#d9d0b8', red = '#9c2a22', o = h * 0.034;
  line(white, h * 0.2, [[0, 0], [w, h], [0, h], [w, 0]]); if (irish) { const c = w / 2, m = h / 2; line(red, h * 0.066, [[0 - o, 0 + o], [c - o, m + o], [c + o, m - o], [w + o, h - o], [0 + o, h + o], [c + o, m + o], [c - o, m - o], [w - o, 0 - o]]); }
  x.fillStyle = white; x.fillRect(w / 2 - h / 6, 0, h / 3, h); x.fillRect(0, h / 3, w, h / 3); x.fillStyle = red; x.fillRect(w / 2 - h / 10, 0, h / 5, h); x.fillRect(0, h * 0.4, w, h / 5); x.restore();
}
/** A wreath of roses, thistles and shamrocks round the number of the regiment, under a crown. */
function badge(x: Draw, cx: number, cy: number, r: number, c: Colour) {
  const g = stream(String(c.seed), 'wreath'), ball = (a: number, b: number, k: number, colour: string) => { x.fillStyle = colour; x.beginPath(); x.arc(a, b, k, 0, 7); x.fill(); };
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const a = Math.PI / 2 - s * (0.12 + (i / 25) * 2.75), out = i % 2 ? 1.14 : 0.9, q = r * out; x.save(); x.translate(cx + Math.cos(a) * q, cy + Math.sin(a) * q); x.rotate(a - s * 1.1 + (i % 2 ? 0.5 : -0.5) * s); x.fillStyle = ['#4d6134', '#66763c', '#3c5230'][g.int(0, 2)]; x.beginPath(); x.ellipse(0, 0, r * 0.19, r * 0.075, 0, 0, 7); x.fill(); x.restore(); }
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.62 - i * 0.28) - 0.05, px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; if (Math.sin(a) < -0.8) continue; if (i % 3 === 0) { ball(px, py, r * 0.13, '#a8322c'); ball(px, py, r * 0.05, '#e0b04c'); } else if (i % 3 === 1) { ball(px, py, r * 0.09, '#5b7044'); ball(px, py - r * 0.08, r * 0.075, '#8d4a72'); } else for (const k of [0, 2.1, 4.2]) ball(px + Math.cos(k) * r * 0.06, py + Math.sin(k) * r * 0.06, r * 0.062, '#557a3c'); }
  ball(cx, cy, r * 0.72, '#c79b42'); ball(cx, cy, r * 0.67, '#8e231d'); const words = numeral(c.number); x.fillStyle = '#e2b655'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${r * 0.56}px Georgia, serif`; write(x, words, cx, cy - r * 0.04, r * 1.16, c.back); x.font = `600 ${r * 0.16}px Georgia, serif`; write(x, 'REGIMENT', cx, cy + r * 0.4, r * 0.9, c.back); x.textBaseline = 'alphabetic';
  // The crown.
  const y = cy - r * 1.0, w = r * 0.42; x.fillStyle = '#8e231d'; x.beginPath(); x.ellipse(cx, y - w * 0.55, w * 0.9, w * 0.6, 0, Math.PI, 0); x.fill(); x.strokeStyle = '#dba947'; x.lineWidth = r * 0.07; for (const s of [-1, 0, 1]) { x.beginPath(); x.moveTo(cx + s * w, y - w * 0.3); x.quadraticCurveTo(cx + s * w * 1.25, y - w * 1.25, cx, y - w * 1.15); x.stroke(); } x.fillStyle = '#dba947'; x.fillRect(cx - w, y - w * 0.45, 2 * w, w * 0.4); ball(cx, y - w * 1.3, r * 0.065, '#dba947'); for (const s of [-1, -0.5, 0, 0.5, 1]) ball(cx + s * w * 0.9, y - w * 0.25, r * 0.035, s % 1 ? '#c9d0c8' : '#3a5f43');
}
/** A scroll with the name of a battle on it. */
function scroll(x: Draw, cx: number, cy: number, w: number, h: number, words: string, back: boolean) {
  const sag = h * 0.35; for (const s of [-1, 1]) { x.fillStyle = '#9a7430'; x.beginPath(); x.moveTo(cx + s * w * 0.4, cy + sag * 0.3); x.lineTo(cx + s * w * 0.6, cy - h * 0.1); x.lineTo(cx + s * w * 0.55, cy + h * 0.35); x.lineTo(cx + s * w * 0.6, cy + h * 0.8); x.lineTo(cx + s * w * 0.4, cy + h * 1.0); x.fill(); }
  x.fillStyle = '#d3ab55'; x.beginPath(); x.moveTo(cx - w / 2, cy); x.quadraticCurveTo(cx, cy - sag * 2, cx + w / 2, cy); x.lineTo(cx + w / 2, cy + h); x.quadraticCurveTo(cx, cy + h - sag * 2, cx - w / 2, cy + h); x.fill(); x.fillStyle = '#2b2119'; x.textAlign = 'center'; x.font = `700 ${h * 0.68}px Georgia, serif`; write(x, words, cx, cy + h * 0.55, w * 0.9, back);
}
/** Paints one over a square of side S: the pole would be at the left. */
export function drawColour(x: Draw, S: number, c: Colour) {
  x.save(); const irish = c.made > 1800; if (c.union) union(x, S, S, irish); else { x.fillStyle = FACINGS[c.facing]; x.fillRect(0, 0, S, S); if (c.facing === 'white' || c.facing === 'black') { x.fillStyle = '#9c2a22'; x.fillRect(S * 0.42, 0, S * 0.16, S); x.fillRect(0, S * 0.42, S, S * 0.16); } union(x, S * 0.36, S * 0.34, irish); }
  const won = HONOURS.filter(([y]) => y <= c.made), g = stream(String(c.number), 'honours'), mine = won.map((h) => [g.next(), h] as const).sort((a, b) => a[0] - b[0]).slice(0, 8).sort((a, b) => a[1][0] - b[1][0]).map(([, [, w]]) => w), cx = S * 0.53, cy = S * 0.52;
  mine.forEach((w, i) => { const s = i % 2 ? 1 : -1, row = Math.floor(i / 2), y = c.union ? S * (0.27 + row * 0.15) : S * (0.44 + row * 0.125); scroll(x, s < 0 ? S * 0.165 : S * 0.858, y, S * 0.21, S * 0.055, w, c.back); }); badge(x, cx, cy, S * 0.19, c);
  // A fringe of gold thread, on those made after the Crimean war.
  if (c.made > 1856) { x.strokeStyle = '#b98f3a'; x.lineWidth = 2; for (let i = 0; i < S; i += 5) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, S * 0.022); x.moveTo(i, S); x.lineTo(i, S * 0.978); x.moveTo(S, i); x.lineTo(S * 0.978, i); x.stroke(); } }
  x.restore();
}
