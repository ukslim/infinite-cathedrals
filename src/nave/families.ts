/** Four families bury their dead here. Their names and arms turn up on tombs, tablets, floor slabs and boards all over the building. */
import { stream, type Rng } from '../rng';

const METALS = ['#d9a636', '#e4ddca'], COLOURS = ['#a3201b', '#1f3f8f', '#246b35', '#17161a', '#6a2a6c'];
const ORDINARIES = ['chevron', 'fess', 'bend', 'cross', 'saltire', 'chief', 'pale'] as const, CHARGES = ['roundel', 'lozenge', 'mullet', 'crescent', 'billet'] as const;
export interface Arms { field: string; ordinary: (typeof ORDINARIES)[number]; bar: string; charge: (typeof CHARGES)[number]; charges: string }
export interface Family { name: string; arms: Arms }

const NAMES = ['Hallowes', 'Penhallam', 'Thornbury', 'Aldersey', 'Wraxall', 'Fairclough', 'Mompesson', 'Lydiard', 'Quarrell', 'Stukeley', 'Ashcombe', 'Brome', 'Tregarth', 'Verrall', 'Oglethorne', 'Sallowfield'];
/** The one firm rule of heraldry: never metal on metal, or colour on colour. */
function armsOf(g: Rng): Arms {
  const dark = g.chance(0.6), [field, on] = dark ? [COLOURS, METALS] : [METALS, COLOURS];
  return { field: g.pick(field), ordinary: g.pick(['chevron', 'chevron', 'fess', 'bend', 'cross', 'saltire', 'chief', 'pale'] as const), bar: g.pick(on), charge: g.pick(CHARGES), charges: g.pick(on) };
}
export function familiesOf(salt: string): Family[] {
  const g = stream(salt, 'families'), left = [...NAMES];
  return Array.from({ length: 4 }, (_, i) => ({ name: left.splice(g.int(0, left.length - 1), 1)[0], arms: armsOf(stream(salt, 'families', i)) }));
}
/** A shield as one number, for `heraldry` in glass.wgsl: field, ordinary, its colour, charge, its colour, seven of each at most. */
export const armsInGlass = (a: Arms) => { const dye = [...METALS, ...COLOURS]; return [dye.indexOf(a.field), ORDINARIES.indexOf(a.ordinary), dye.indexOf(a.bar), CHARGES.indexOf(a.charge), dye.indexOf(a.charges)].reduce((n, d) => n * 7 + d, 0); };
export const isMetal = (tincture: string) => METALS.includes(tincture);

type Draw = CanvasRenderingContext2D;
const outline = (x: Draw, s: number) => { x.beginPath(); x.moveTo(-s, -s * 1.15); x.lineTo(s, -s * 1.15); x.lineTo(s, 0); x.bezierCurveTo(s, s * 0.7, s * 0.45, s * 1.1, 0, s * 1.38); x.bezierCurveTo(-s * 0.45, s * 1.1, -s, s * 0.7, -s, 0); x.closePath(); };
function chargeAt(x: Draw, kind: Arms['charge'], cx: number, cy: number, r: number) {
  x.beginPath();
  if (kind === 'roundel') x.arc(cx, cy, r, 0, 7);
  else if (kind === 'lozenge') { x.moveTo(cx, cy - r * 1.25); x.lineTo(cx + r * 0.85, cy); x.lineTo(cx, cy + r * 1.25); x.lineTo(cx - r * 0.85, cy); }
  else if (kind === 'billet') x.rect(cx - r * 0.55, cy - r, r * 1.1, r * 2);
  else if (kind === 'mullet') for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.48 : r * 1.2; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
  else { x.arc(cx, cy, r * 1.1, -0.35, Math.PI + 0.35, false); x.arc(cx, cy - r * 0.42, r * 0.86, Math.PI + 0.02, -0.02, true); }
  x.closePath(); x.fill();
}
/** Paint a shield about the middle of the canvas's own axes, `s` being half its width. With `plain`, only what would be cut into stone: one colour. */
export function shield(x: Draw, arms: Arms, cx: number, cy: number, s: number, plain?: { ink: string }, /** Which way to push the shield's contents, for half of a divided one. */ half = 0, /** Fill the whole square, for a shield whose own shape will cut it out. */ whole = false) {
  x.save(); x.translate(cx, cy);
  outline(x, s);
  if (half) { x.clip(); x.beginPath(); x.rect(half < 0 ? -s : 0, -2 * s, s, 4 * s); x.clip(); x.translate(half * s * 0.5, 0); x.scale(0.52, 1); x.fillStyle = arms.field; x.fillRect(-s, -2 * s, 2 * s, 4 * s); s *= 0.98; }
  else if (!plain && !whole) { x.fillStyle = arms.field; x.fill(); }
  x.save(); if (!half && !whole) { outline(x, s); x.clip(); }
  const w = s * 0.46; x.fillStyle = x.strokeStyle = plain?.ink ?? arms.bar; x.lineWidth = w; x.lineCap = 'butt';
  const line = (...p: [number, number][]) => { x.beginPath(); p.forEach((q, i) => (i ? x.lineTo(q[0] * s, q[1] * s) : x.moveTo(q[0] * s, q[1] * s))); x.stroke(); };
  let spots: [number, number][] = [[-0.52, -0.66], [0.52, -0.66], [0, 0.72]];
  switch (arms.ordinary) {
    case 'chevron': x.lineJoin = 'miter'; line([-1.3, 0.75], [0, -0.3], [1.3, 0.75]); spots = [[-0.55, -0.55], [0.55, -0.55], [0, 0.72]]; break;
    case 'fess': line([-1.2, 0], [1.2, 0]); break;
    case 'bend': line([-1.3, -1.4], [1.3, 1.1]); spots = [[0.45, -0.62], [-0.42, 0.45]]; break;
    case 'cross': line([-1.2, -0.05], [1.2, -0.05]); line([0, -1.3], [0, 1.5]); spots = [[-0.6, -0.68], [0.6, -0.68]]; break;
    case 'saltire': line([-1.2, -1.25], [1.2, 1.2]); line([1.2, -1.25], [-1.2, 1.2]); spots = [[0, -0.78], [0, 0.85]]; break;
    case 'chief': x.fillRect(-s, -s * 1.2, 2 * s, s * 0.72); spots = [[-0.45, 0.02], [0.45, 0.02], [0, 0.75]]; break;
    case 'pale': line([0, -1.3], [0, 1.5]); spots = [[-0.64, -0.35], [0.64, -0.35]]; break;
  }
  x.fillStyle = plain?.ink ?? arms.charges;
  for (const [a, b] of spots) chargeAt(x, arms.charge, a * s, b * s, s * 0.19);
  x.restore();
  if (!half && !whole) { outline(x, s); x.lineWidth = s * 0.06; x.strokeStyle = plain?.ink ?? '#1a1512'; x.stroke(); }
  x.restore();
}
/** Arms of husband and wife side by side on one shield. */
export function impaled(x: Draw, a: Arms, b: Arms, cx: number, cy: number, s: number) {
  shield(x, a, cx, cy, s, undefined, -1); shield(x, b, cx, cy, s, undefined, 1);
  x.save(); x.translate(cx, cy); outline(x, s); x.lineWidth = s * 0.06; x.strokeStyle = '#1a1512'; x.stroke(); x.lineWidth = s * 0.03; x.beginPath(); x.moveTo(0, -s * 1.15); x.lineTo(0, s * 1.36); x.stroke(); x.restore();
}
