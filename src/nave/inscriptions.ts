/** What the stones say, and how it is set out. */
import { drawColour, type Colour } from './regiment';
import type { History } from './history';
import { stream, type Rng } from '../rng';
import { inscribe, lengthOf } from './blackletter';
import type { Estate } from './effigy';
import type { MonumentKind } from './monument';
import { impaled, shield, type Family } from './families';

export interface Line { size: number; text: string; gap?: number; italic?: boolean }
export interface Lettering { form: 'ledger' | 'tablet' | /** A wide panel, which has only the top of the picture. */ 'low' | 'oval' | 'brass' | 'book' | 'figures'; /** Height over width. */ tall: number; lines: Line[]; family: Family }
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
/** Where the shrine stood: these words are on the floor at Canterbury, more or less. */
export const shrineText = (h: History, family: Family): Lettering => ({ form: 'ledger', tall: 2, family, lines: [{ size: 62, text: 'In this Place stood' }, { size: 62, text: 'the Shrine of' }, { size: 74, text: 'SAINT', gap: 40 }, { size: 128, text: h.saint.toUpperCase() }, { size: 62, text: `from ${h.shrine!.year}`, gap: 44 }, { size: 62, text: 'until it was destroyed' }, { size: 62, text: 'by Order of the King' }, { size: 96, text: '1538', gap: 24 }, { size: 58, text: 'The Candle is lit', gap: 80 }, { size: 58, text: 'every Morning.' }] });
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

/** What is on a monument: longer than on a tablet, and less to the point. */
export function monumentText(salt: string, families: Family[], kind: MonumentKind, year: number, tall: number): Lettering {
  const g = stream(salt, 'monument', kind, 'text'), i = g.int(0, families.length - 1), family = families[i], other = families[(i + g.int(1, families.length - 1)) % families.length], last = family.name, man = g.pick(MEN), wife = g.pick(WOMEN), age = g.int(44, 79), small = (text: string, gap = 0, italic = false): Line => ({ size: 50, text, gap, italic });
  const lines: Line[] = kind === 'couple'
    ? [small('HERE KNEELETH IN HOPE'), { size: 78, text: `${man} ${last}`.toUpperCase(), gap: 8 }, small(`Alderman of this Citie, & ${wife} his Wife, Daughter of ${g.pick(MEN)} ${other.name}, Gent.`, 8), small(`by whom he had ${NUMBERS[g.int(1, 4)]} Sonnes & ${NUMBERS[g.int(2, 7)]} Daughters, & very little Peace.`), small(`He dyed the ${date(g)} ${year}, being of the Age of ${age} Yeares.`), ...g.pick([['Goe, Reader, & be quick about thy Prayers:', 'We had more Time than thou, & all is theirs.'], ['Our Knees are Stone that once were stiff with Cold:', 'So may all Christians kneel, & not grow old.'], ['Two Candles once did light one little Room:', 'One Draught put out the both, & made this Gloom.'], ['She had the last Word ever, all agree:', 'Here it is cut, & here it still shall be.'], ['In Life we seldome of one Mind were found:', 'Now see us both agreed, & on one Ground.']]).map((t, n) => small(t, n ? 0 : 20, true))]
    : kind === 'bust'
      ? [small('Near this Marble lies', 0, true), { size: 84, text: `${man} ${last}, ${g.pick(['M.D.', 'Esq.', 'D.D.', 'LL.D.'])}`, gap: 10 }, ...g.pick([['whose Learning was equalled only by his Readiness to part with it;', 'who was consulted by three Bishops, and contradicted two;'], ['who travelled through Italy, and lived to describe it;', 'whose Library was open to his Friends, and was the smaller for it;'], ['who read Greek before he was seven, and little else afterwards;', 'whose Table was open to all Parties, and quieted most of them;'], ['who drained the lower Meadows, and was drained by them;', 'whose Patience was tried by four Sons, and acquitted;'], ['who never altered an Opinion, nor held one in Secret;', 'whose Charities were large, and whose Letters were longer;']]).map((t, n) => small(t, n ? 0 : 10)), small(g.pick(['as a Father just, as a Neighbour punctual, as a Singer sincere.', 'in Argument invincible, in Debt never, in Church always.', 'an Ornament to his Profession, and a Warning to his Horses.', 'moderate in Wine, constant in Snuff, and never known to hurry.', 'loved by his Tenants, who have been asked to say so.'])), small(`He died the ${date(g)}, ${year}, in the ${nth(age)} Year of his Age.`, 10), small(g.pick(['This he composed himself, that it might be accurate.', `${wife}, his Relict, caused this to be made, and then had it made smaller.`, 'His Nephew, to whom he left the Whole, has erected this with Part.']), 10, true)]
      : [small('Sacred to the Memory of', 0, true), { size: 84, text: `${man} ${last}`.toUpperCase(), gap: 8 }, small(`${g.pick(['Banker, of this City', 'Captain in the Royal Navy', 'of the Honourable East India Company', 'for many Years Member for this Borough'])}, who died the ${date(g)}, ${year}, aged ${age}.`, 8), ...g.pick([['She who weeps here was not acquainted with him.', 'Those who were are inconsolable.'], ['His Virtues were such as Marble can record,', 'and his Friends such as will read it.'], ['Mild at Home, resolute Abroad, and seldom at either,', 'he was everywhere spoken of.'], ['His Widow, who cannot be comforted,', 'will be at Bath until the Spring.'], ['After forty Years of Usefulness he sat down,', 'and did not get up.'], ['He wished for no Monument. His Family,', 'who never agreed with him, have raised this.']]).map((t, n) => small(t, n ? 0 : 8, true))];
  return { form: 'low', tall, lines, family };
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

/** Where the Bible has been left open. The first line of each is its heading. */
const PASSAGES: [string, string][] = [
  ['THE GOSPEL ACCORDING TO St. JOHN', 'IN the beginning was the Word, and the Word was with God, and the Word was God. The same was in the beginning with God. All things were made by him; and without him was not any thing made that was made. In him was life; and the life was the light of men. And the light shineth in darkness; and the darkness comprehended it not. There was a man sent from God, whose name was John. The same came for a witness, to bear witness of the Light, that all men through him might believe. He was not that Light, but was sent to bear witness of that Light. That was the true Light, which lighteth every man that cometh into the world. He was in the world, and the world was made by him, and the world knew him not. He came unto his own, and his own received him not. But as many as received him, to them gave he power to become the sons of God, even to them that believe on his name.'],
  ['THE FIRST BOOK OF MOSES, CALLED GENESIS', 'IN the beginning God created the heaven and the earth. And the earth was without form, and void; and darkness was upon the face of the deep. And the Spirit of God moved upon the face of the waters. And God said, Let there be light: and there was light. And God saw the light, that it was good: and God divided the light from the darkness. And God called the light Day, and the darkness he called Night. And the evening and the morning were the first day. And God said, Let there be a firmament in the midst of the waters, and let it divide the waters from the waters. And God made the firmament, and divided the waters which were under the firmament from the waters which were above the firmament: and it was so. And God called the firmament Heaven. And the evening and the morning were the second day.'],
  ['ECCLESIASTES, OR, THE PREACHER', 'TO every thing there is a season, and a time to every purpose under the heaven: A time to be born, and a time to die; a time to plant, and a time to pluck up that which is planted; A time to kill, and a time to heal; a time to break down, and a time to build up; A time to weep, and a time to laugh; a time to mourn, and a time to dance; A time to cast away stones, and a time to gather stones together; a time to embrace, and a time to refrain from embracing; A time to get, and a time to lose; a time to keep, and a time to cast away; A time to rend, and a time to sew; a time to keep silence, and a time to speak; A time to love, and a time to hate; a time of war, and a time of peace. What profit hath he that worketh in that wherein he laboureth?'],
  ['THE BOOK OF PSALMS', 'HOW amiable are thy tabernacles, O LORD of hosts! My soul longeth, yea, even fainteth for the courts of the LORD: my heart and my flesh crieth out for the living God. Yea, the sparrow hath found an house, and the swallow a nest for herself, where she may lay her young, even thine altars, O LORD of hosts, my King, and my God. Blessed are they that dwell in thy house: they will be still praising thee. Selah. Blessed is the man whose strength is in thee; in whose heart are the ways of them. Who passing through the valley of Baca make it a well; the rain also filleth the pools. They go from strength to strength, every one of them in Zion appeareth before God. For a day in thy courts is better than a thousand. I had rather be a doorkeeper in the house of my God, than to dwell in the tents of wickedness.'],
];
export const passage = (g: Rng, family: Family): Lettering => ({ form: 'book', tall: 2, family, lines: g.pick(PASSAGES).map((text) => ({ size: 50, text })) });

const FACE = '"Hoefler Text", "Baskerville", "Big Caslon", "Libre Caslon Text", Georgia, serif';
/** Letters come out white on black: white where the stone is cut or coloured. The whole picture is used, whatever the shape of the stone, except for a brass. */
export function drawLettering(c: HTMLCanvasElement, l: Lettering) {
  const x = c.getContext('2d')!, W = 1000, H = W * l.tall;
  x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, ...PAGE); x.setTransform(PAGE[0] / W, 0, 0, PAGE[1] / H, 0, 0);
  x.fillStyle = x.strokeStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  // So low a plate takes only the top of the picture, or it would be drawn eight times as sharp one way as the other, and smear.
  if (l.form === 'brass' || l.form === 'low') x.setTransform(PAGE[0] / W, 0, 0, PAGE[0] / W, 0, 0);
  if (l.form === 'brass') { const n = l.lines.length, step = (H - 22) / n, pen = Math.min(step / 9.6, 940 / Math.max(...l.lines.map((q) => lengthOf(q.text)))); l.lines.forEach((q, i) => inscribe(x, q.text, 30, 11 + step * (i + 0.5) + pen * 2.7, 940, pen)); return; }
  if (l.form === 'figures') { figures(x, l.lines[0].text); return; }
  if (l.form === 'book') { printed(x, l.lines[0].text, l.lines[1].text); return; }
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
/** What a clock may say of itself: in Latin, or for the Victorians in English. */
export const mottoOf = (g: Rng, family: Family, latin: boolean): Lettering => ({ form: 'figures', tall: 2, family, lines: [{ size: 50, text: g.pick(latin ? ['PEREUNT ET IMPUTANTUR', 'UT HORA SIC VITA', 'TEMPUS FUGIT', 'ULTIMA LATET'] : ['REDEEMING THE TIME', 'WATCH THEREFORE', 'MY TIMES ARE IN THY HAND']) }] });
/** The numbers on a clock's dial: 1 to 30, then 35 to 60 by fives, six to a row. `figure` in clock.wgsl reads them, and the motto in the last quarter, half of it on each line. */
function figures(x: CanvasRenderingContext2D, motto: string) {
  x.textBaseline = 'alphabetic'; x.textAlign = 'center';
  for (let i = 0; i < 36; i++) { const n = i < 30 ? i + 1 : 35 + (i - 30) * 5; x.save(); x.translate(((i % 6) + 0.5) * (1000 / 6), (Math.floor(i / 6) + 0.5) * 250); x.scale(1, 1.5); x.font = `600 142px ${FACE}`; x.fillText(String(n), 0, 48, 142); x.restore(); }
  for (const half of [0, 1]) { x.save(); x.beginPath(); x.rect(0, 1500 + half * 250, 1000, 250); x.clip(); x.translate(1000 - half * 1000, 1500 + half * 250 + 196); x.scale(1, 1.55); x.font = `600 138px ${FACE}`; const wide = x.measureText(motto).width; if (wide < 1500) x.letterSpacing = `${Math.min(40, (1500 - wide) / motto.length)}px`; x.fillText(motto, 0, 0, 1880); x.restore(); }
}
/** Two pages, the left one in the upper half of the picture, each about as high as 1.45 times its width. The type is made as large as lets the text fill both. */
function printed(x: CanvasRenderingContext2D, heading: string, text: string) {
  const wide = 1000, high = 1000, tall = 1.45, in_ = 110, out = 90, top = 150, foot = 90, words = text.split(' '); x.textAlign = 'left'; x.save(); x.scale(1, 1 / tall); const H = high * tall, width = wide - in_ - out, room = H - (top + foot) * 1.2;
  const set = (size: number) => { x.font = `${size}px ${FACE}`; x.font = `${size * 2.75}px ${FACE}`; const cap = Math.min(size * 2.3, x.measureText(text[0]).width) + size * 0.14; x.font = `${size}px ${FACE}`; const gap = x.measureText(' ').width, lead = size * 1.2, per = Math.floor(room / lead), lines: { w: string[]; wide: number; page: number; row: number; last: boolean; from: number }[] = []; let now: string[] = [], n = 0, i = 0; const from = () => (i < 2 ? cap : 0), put = (last: boolean) => { lines.push({ w: now, wide: n, page: Math.floor(i / per), row: i % per, last, from: from() }); i++; now = []; n = 0; };
    for (const [k, w] of words.entries()) { const v = x.measureText(k ? w : w.slice(1)).width; if (now.length && n + v + now.length * gap * 0.85 > width - from()) put(false); now.push(k ? w : w.slice(1)); n += v; } put(true); return { lines, lead, per, gap }; };
  let size = 70, all = set(size); while (size > 20 && all.lines.length > all.per * 2) { size *= 0.97; all = set(size); }
  for (const page of [0, 1]) { const left = page ? in_ : out, y0 = page * H + top * 1.2; x.font = `${size * 0.72}px ${FACE}`; x.textAlign = 'center'; x.fillText(page ? heading.replace(/^THE /, '') : heading, left + width / 2, page * H + top * 0.78, width * 0.96); x.textAlign = 'left'; x.fillRect(left, page * H + top * 0.98, width, 2.5); x.font = `${size}px ${FACE}`;
    for (const l of all.lines) if (l.page === page) { const space = l.last ? all.gap : (width - l.from - l.wide) / Math.max(1, l.w.length - 1); let at = left + l.from; for (const w of l.w) { x.fillText(w, at, y0 + (l.row + 0.8) * all.lead); at += x.measureText(w).width + space; } }
    if (!page) { x.font = `${size * 2.75}px ${FACE}`; x.fillText(text[0], left - size * 0.05, y0 + all.lead * 1.8, size * 2.3); } }
  x.restore();
}
/** Painted boards: a family's arms filling the square, or a hatchment, the lozenge hung up at a funeral. */
export function drawBoard(c: HTMLCanvasElement, b: Board | Hatchment | Colour) {
  const x = c.getContext('2d')!, S = PANEL; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over';
  if (b.kind === 'colour') { drawColour(x, S, b); return; }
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
