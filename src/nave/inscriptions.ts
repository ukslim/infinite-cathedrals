/** What the stones say, and how it is set out. */
import { stream, type Rng } from '../rng';
import { inscribe, lengthOf } from './blackletter';
import type { Estate } from './effigy';
import { impaled, shield, type Family } from './families';

export interface Line { size: number; text: string; gap?: number; italic?: boolean }
export interface Lettering { form: 'ledger' | 'tablet' | 'oval' | 'brass'; /** Height over width. */ tall: number; lines: Line[]; family: Family }
export interface Board { kind: 'arms'; family: Family }
export interface Hatchment { kind: 'hatchment'; man: Family; wife: Family; died: 'husband' | 'wife'; seed: number }
/** Sizes of the pictures the lettering and the painted boards are drawn into. */
export const PAGE: [number, number] = [1024, 2048], PANEL = 512;

const MEN = ['Thomas', 'William', 'Edmund', 'Josiah', 'Ambrose', 'Gervase', 'Nathaniel', 'Humphrey', 'Barnabas', 'Roger', 'Clement'], WOMEN = ['Margaret', 'Susanna', 'Honor', 'Dorothy', 'Philippa', 'Judith', 'Mercy', 'Lettice', 'Hester', 'Annis', 'Cecily'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const NUMBERS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven'];
const nth = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
const date = (g: Rng) => `${nth(g.int(1, 28))} of ${g.pick(MONTHS)}`;

export function ledgerText(salt: string, where: string, families: Family[]): Lettering {
  const g = stream(salt, 'nave', where, 'ledger text'), family = g.pick(families), man = g.chance(0.55), first = g.pick(man ? MEN : WOMEN), last = family.name, he = man ? 'he' : 'she', year = g.int(1662, 1794), age = g.int(27, 86);
  const role = man ? g.pick(['Prebendary of this Church', 'Master of the Choristers', 'Physician of this City', 'Verger here forty Years', 'Clerk of the Fabrick', 'Merchant and Alderman', 'Keeper of the Clock']) : g.pick([`Relict of ${g.pick(MEN)} ${last}`, 'a constant Friend to the Poor', `eldest Daughter of Sir ${g.pick(MEN)} ${last}`, 'Foundress of the Almshouse', 'who mended the Copes']);
  const verse = g.pick([['The Stone is worn,', 'the Hope is not.'], ['Tread softly, Friend:', 'I walked here too.'], [`What Light ${he} had`, `${he} left us by.`], ['Weary of Stairs,', 'and gone up higher.'], ['Say not too much.', 'The Bells said it.'], ['The Work was long.', 'The Rest is longer.']]);
  return { form: 'ledger', tall: 2, family, lines: [{ size: 62, text: 'Here lyeth the Body of' }, { size: 118, text: first.toUpperCase(), gap: 30 }, { size: 118, text: last.toUpperCase() }, { size: 58, text: role, gap: 24 }, { size: 58, text: 'who departed this Life', gap: 34 }, { size: 58, text: `the ${date(g)}` }, { size: 84, text: String(year), gap: 10 }, { size: 58, text: `Aged ${age} Years${g.chance(0.4) ? ` and ${NUMBERS[g.int(1, 10)]} Months` : ''}`, gap: 10 }, { size: 60, text: verse[0], gap: 70 }, { size: 60, text: verse[1] }] };
}
export function tabletText(salt: string, address: string, families: Family[], form: 'tablet' | 'oval', tall: number): Lettering {
  const g = stream(salt, 'nave', address, 'text'), family = g.pick(families), man = g.chance(0.6), first = g.pick(man ? MEN : WOMEN), last = family.name, year = g.int(1698, 1838), his = man ? 'his' : 'her', He = man ? 'He' : 'She';
  const opening = g.pick([['Near this Place', 'are deposited the Remains of'], ['Sacred to the Memory of'], ['In a Vault beneath', 'lies all that could die of'], ['To the Memory of']]);
  const role = man ? g.pick(['Canon Residentiary of this Church', 'Organist here for Thirty-one Years', 'Captain in His Majesty\u2019s Navy', 'Surgeon, of this Close', 'Clockmaker, of this City', 'late Surveyor of the Fabric']) : g.pick([`Wife of the Rev. ${g.pick(MEN)} ${last}`, `Widow of ${g.pick(MEN)} ${last}, Esq.`, `only Daughter of ${g.pick(MEN)} ${last}`, 'for many Years of this Close']);
  const praise = g.pick([
    [`${He} was exact without Severity,`, 'and generous without Noise.'], [`${He} bore a long Illness patiently,`, 'and a short Sermon gladly.'], ['Of plain Speech, open Hand,', 'and most uncertain Temper.'],
    [`${He} gave much, and told no one;`, 'the Poor have told it here.'], [`Those who knew ${man ? 'him' : 'her'} need no Stone.`, 'This is for the Rest.'], ['An honest Neighbour,', 'and an early Riser.'],
    man ? ['He kept the Roof from falling,', 'and asked no other Monument.'] : ['She planted the Limes', 'by which you came.'],
  ]);
  const lines: Line[] = [...opening.map((text) => ({ size: 50, text, italic: true })), { size: 100, text: `${first} ${last}`.toUpperCase(), gap: 26 }, { size: 48, text: role, italic: true, gap: 12 }, { size: 48, text: `who died the ${date(g)}, ${year},`, gap: 22 }, { size: 48, text: `aged ${g.int(24, 91)} Years.` }, ...praise.map((text, i) => ({ size: 50, text, gap: i ? 0 : 30 }))];
  if (tall > 0.95 && g.chance(0.7)) lines.push({ size: 44, text: g.pick([`This Tablet is placed by ${his} Children`, `Also of ${g.pick(man ? WOMEN : MEN)}, ${man ? 'Wife' : 'Husband'} of the above`, 'Erected by a few Friends']), gap: 30, italic: true });
  return { form, tall, lines, family };
}

const ROMAN: [number, string][] = [[100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']];
/** As clerks wrote it: 1438 is m cccc xxxviii. */
export const numeral = (year: number) => { let n = year % 100, tens = ''; for (const [v, s] of ROMAN.slice(1)) while (n >= v) { tens += s; n -= v; } return `m ${'c'.repeat(Math.floor((year % 1000) / 100))}${tens && ` ${tens}`}`; };
const small = (n: number) => { let s = ''; for (const [v, r] of ROMAN) while (n >= v) { s += r; n -= v; } return s; };
/** What a brass asks for, in Latin to begin with and then in English: a prayer. */
export function brassText(salt: string, where: string, family: Family, who: Estate, year: number): Lettering {
  const g = stream(salt, where, 'brass text'), day = small(g.int(1, 28)), latin = year < 1438, month = g.int(0, 11), i = g.int(0, 5), name = family.name;
  const lines = latin
    ? [who === 'bishop' ? `Hic iacet ${['Robertus', 'Willelmus', 'Thomas', 'Ricardus', 'Rogerus', 'Simon'][i]} ${name} quondam` : who === 'knight' ? `Hic iacet dominus ${['Robertus', 'Willelmus', 'Thomas', 'Ricardus', 'Rogerus', 'Simon'][i]} ${name} miles` : `Hic iacet domina ${['Margareta', 'Alicia', 'Isabella', 'Matilda', 'Elena', 'Petronilla'][i]} ${name}`, who === 'bishop' ? 'huius ecclesie episcopus qui obiit' : `${who === 'knight' ? 'qui' : 'que'} obiit ${day} die mensis ${['Ianuarii', 'Februarii', 'Marcii', 'Aprilis', 'Maii', 'Iunii', 'Iulii', 'Augusti', 'Septembris', 'Octobris', 'Nouembris', 'Decembris'][month]}`, `anno domini ${numeral(year)}`, 'cuius anime propicietur deus Amen']
    : ['Of your charite pray for the soule of', `${who === 'bishop' ? `${['Robert', 'William', 'Thomas', 'Richard', 'Roger', 'Simon'][i]} ${name} late bisshop here` : who === 'knight' ? `Sir ${['Robert', 'William', 'Thomas', 'Richard', 'Roger', 'Simon'][i]} ${name} knyght` : `dame ${['Margaret', 'Alice', 'Isabell', 'Maude', 'Elyn', 'Parnell'][i]} ${name}`} the which`, `decessed the ${day} day of ${['Ianuary', 'ffebruary', 'Marche', 'Aprill', 'May', 'Iune', 'Iuly', 'August', 'Septembre', 'Octobre', 'Nouembre', 'Decembre'][month]}`, `the yere of our lord ${numeral(year)}`, 'on whos soule ihesu haue mercy Amen'];
  return { form: 'brass', tall: 0.2 / 0.78, family, lines: lines.map((text) => ({ size: 50, text })) };
}

const FACE = '"Hoefler Text", "Baskerville", "Big Caslon", "Libre Caslon Text", Georgia, serif';
/** Letters come out white on black: white where the stone is cut or coloured. The whole picture is used, whatever the shape of the stone, except for a brass. */
export function drawLettering(c: HTMLCanvasElement, l: Lettering) {
  const x = c.getContext('2d')!, W = 1000, H = W * l.tall;
  x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, ...PAGE); x.setTransform(PAGE[0] / W, 0, 0, PAGE[1] / H, 0, 0);
  x.fillStyle = x.strokeStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  // So low a plate takes only the top of the picture, or it would be drawn eight times as sharp one way as the other, and smear.
  if (l.form === 'brass') { x.setTransform(PAGE[0] / W, 0, 0, PAGE[0] / W, 0, 0); const n = l.lines.length, step = (H - 22) / n, pen = Math.min(step / 9.6, 940 / Math.max(...l.lines.map((q) => lengthOf(q.text)))); l.lines.forEach((q, i) => inscribe(x, q.text, 30, 11 + step * (i + 0.5) + pen * 2.7, 940, pen)); return; }
  let top = H * 0.05, bottom = H * 0.95, room = (_: number) => W * 0.88;
  if (l.form === 'ledger') {
    x.lineWidth = 5; x.strokeRect(46, 46, W - 92, H - 92); x.lineWidth = 2; x.strokeRect(62, 62, W - 124, H - 124);
    const cy = 325, R = 190; x.lineWidth = 9; x.beginPath(); x.arc(W / 2, cy, R, 0, 7); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(W / 2, cy, R - 18, 0, 7); x.stroke();
    shield(x, l.family.arms, W / 2, cy - 10, 88, { ink: '#fff' });
    top = 620; bottom = H - 220; room = () => W - 190;
  } else if (l.form === 'oval') { top = H * 0.13; bottom = H * 0.89; room = (y) => 2 * Math.sqrt(Math.max(0.02, 0.25 - ((y / H - 0.5) * 0.98) ** 2)) * W * 0.9; }
  // Set at full size, then shrink everything together until it fits both ways.
  const font = (q: Line, size: number) => { x.font = `${q.italic ? 'italic ' : ''}${size}px ${FACE}`; };
  let k = l.form === 'ledger' ? 1 : 1.7, total = 0;
  for (let i = 0; i < 40; i++) {
    total = l.lines.reduce((s, q) => s + (q.size * 1.13 + (q.gap ?? 0)) * k, 0);
    let y = (top + bottom - total) / 2, fits = total <= bottom - top;
    for (const q of l.lines) { font(q, q.size * k); y += (q.size * 1.13 + (q.gap ?? 0)) * k; if (x.measureText(q.text).width > Math.min(room(y), room(y - q.size * k * 0.7)) && (l.form === 'oval' || q.size < 70)) fits = false; }
    if (fits) break;
    k *= 0.955;
  }
  let y = l.form === 'ledger' ? top : (top + bottom - total) / 2;
  for (const q of l.lines) {
    let size = q.size * k; font(q, size);
    const wide = x.measureText(q.text).width; if (wide > room(y)) { size *= room(y) / wide; font(q, size); }
    y += (q.size * 1.13 + (q.gap ?? 0)) * k; x.fillText(q.text, W / 2, y);
  }
}
/** Painted boards: a family's arms filling the square, or a hatchment, the lozenge hung up at a funeral. */
export function drawBoard(c: HTMLCanvasElement, b: Board | Hatchment) {
  const x = c.getContext('2d')!, S = PANEL; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over';
  if (b.kind === 'arms') { x.fillStyle = b.family.arms.field; x.fillRect(0, 0, S, S); x.save(); x.translate(S / 2, S * 0.455); x.scale(1, 0.79); shield(x, b.family.arms, 0, 0, S * 0.5, undefined, 0, true); x.restore(); return; }
  // The ground is black behind whoever has died, and white behind whoever is left.
  x.fillStyle = b.died === 'husband' ? '#14110f' : '#cfc7b4'; x.fillRect(0, 0, S / 2, S); x.fillStyle = b.died === 'wife' ? '#14110f' : '#cfc7b4'; x.fillRect(S / 2, 0, S / 2, S);
  const g = stream(String(b.seed), 'mantling'); x.lineCap = 'round';
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
    // Mantling: torn cloth, painted as fat curling strokes.
    const a = -1.2 + i * 0.32, r0 = S * 0.17, ex = S / 2 + side * (S * 0.13 + Math.cos(a) * S * g.range(0.1, 0.2)), ey = S * 0.46 + Math.sin(a) * S * g.range(0.24, 0.3), curl = g.range(12, 24);
    for (const [colour, w] of [['#5b1a12', 17], ['#b5472a', 11], ['#dba15a', 3]] as const) { x.strokeStyle = colour; x.lineWidth = w; x.beginPath(); x.moveTo(S / 2 + side * r0 * 0.8, S * 0.46 + Math.sin(a) * r0); x.quadraticCurveTo(S / 2 + side * S * 0.24, S * 0.46 + Math.sin(a) * S * 0.12, ex, ey); x.arc(ex, ey - curl * 0.6, curl * 0.6, Math.PI / 2, Math.PI / 2 - side * 4.2, side > 0); x.stroke(); }
  }
  impaled(x, b.man.arms, b.wife.arms, S / 2, S * 0.47, S * 0.165);
  x.fillStyle = '#d8ccb0'; x.strokeStyle = '#3a2a1c'; x.lineWidth = 2; x.beginPath(); x.moveTo(S * 0.33, S * 0.735); x.quadraticCurveTo(S / 2, S * 0.8, S * 0.67, S * 0.735); x.lineTo(S * 0.67, S * 0.775); x.quadraticCurveTo(S / 2, S * 0.845, S * 0.33, S * 0.775); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#2a1a12'; x.font = `600 ${S * 0.037}px ${FACE}`; x.textAlign = 'center';
  // Each letter stands square to the curve of the scroll.
  const motto = [...'RESURGAM'], wide = motto.map((c) => x.measureText(c).width + S * 0.004), all = wide.reduce((a, c) => a + c, 0), curve = (t: number) => [S * (0.33 + 0.34 * t), S * ((1 - t) ** 2 * 0.767 + 2 * t * (1 - t) * 0.836 + t * t * 0.767)]; let run = (S * 0.34 - all) / 2;
  motto.forEach((c, i) => { const t = (run + wide[i] / 2) / (S * 0.34), [a, h] = curve(t - 0.01), [e, k] = curve(t + 0.01), [mx, my] = curve(t); x.save(); x.translate(mx, my); x.rotate(Math.atan2(k - h, e - a)); x.fillText(c, 0, 0); x.restore(); run += wide[i]; });
}
