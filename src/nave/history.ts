/**
 * What happened to the building. The salt picks a founding and a handful of events, in order of date, and everything else follows from them: the style
 * of each arm, how much old glass is left, how worn the monuments are, and which new works have been added.
 */
import type { MonumentKind } from './monument';
import { ordinal, type Facing } from './regiment';
import type { ShrineKind, ShrineTop } from './shrine';
import { localSaint, type Saint } from './saintly';
import { stream, type Rng } from '../rng';
import { ARTISTS, type Artist } from '../stations/commission';

/** Norman (about 1070 to 1175), Early English (to 1265), Decorated (to 1355) and Perpendicular. */
export type Style = 'norman' | 'early' | 'decorated' | 'perp';
/** The parts that were built, and rebuilt, in one go. The transepts belong to the crossing. */
export type Arm = 'nave' | 'crossing' | 'quire';
export const ARMS: Arm[] = ['nave', 'crossing', 'quire'];
export interface Happening { year: number; text: string; /** Name of the view that shows what is left of it. */ see?: string }
export interface History {
  saint: string; events: Happening[];
  /** What stands today: its style, and when it was built. */ arms: Record<Arm, { style: Style; year: number }>;
  /** How much was broken at the Reformation and in the Civil War, 0 to 1. */ broken: number;
  /** The year of the new window, if there is one, and of the new work on the floor or in the air. */ window?: number; work: { kind: Work; year: number };
  /** The stone screen before the quire, always later than what stands either side of it, and the year a cross was put back where the Rood had been, if it was. */ screen: { style: 'decorated' | 'perp'; year: number; /** When its niches were painted afresh, if they were. Otherwise they are bare stone. */ painted?: number }; rood?: number;
  /** The oak stalls of the choir, and when the wall behind them was painted with stars, if it was. */ stalls: { style: 'decorated' | 'perp'; year: number; painted?: number };
  /** The carved wall behind the high altar, and when it was put right, if it was: its niches are painted again then, and it has more candles. */ altar: { /** The medieval wall of niches, or what came in its place: curtains between gilded posts, a stone canopy on columns, oak with columns and a pediment, a painted panel with wings, or a wall of mosaic. */ kind: 'niches' | 'riddels' | 'ciborium' | 'classical' | 'winged' | 'mosaic'; style: 'decorated' | 'perp'; year: number; restored?: number; /** Old saints in the upper row that were missed: which side of the middle, how far along, and who. */ spared: Niche[]; /** New ones for the lower row, and when they came. */ saints?: { year: number; who: Niche[] } };
  /** The organ, and where it stands: on the screen, unless a cross has that place. */ organ: { style: 'classical' | 'gothic'; year: number; place: 'screen' | 'north' };
  /** The house where the canons met, beyond the south transept. */ chapter: { style: Style; year: number; /** Whether its vault stands on a pier in the middle. */ pier: boolean; /** Eight, or ten as at Lincoln, or four: a long hall, as most of them were. */ sides: 4 | 8 | 10; /** Over a hall: a vault, or a wagon roof of oak. */ oak: boolean };
  /** The cloister, whether its vault is made of fans, and what lies in the middle of its garden: the stump of a cross, a well, or a labyrinth in the grass. */ cloister: { style: Style; year: number; fan: boolean; garth: 'cross' | 'well' | 'maze' };
  /** The year a spire was put on the tower, if it has one still. */ spire?: number;
  /** The chapel of Our Lady, beyond the east wall: what is in its side windows and in the one over its altar, and what stands over the altar: a new work, what was left of the old, or Mary as she used to be carved: crowned, with the child on her arm, on a throne, or with her dead son. Some of those are old, and were `found` again. */ lady: { style: 'early' | 'decorated' | 'perp'; year: number; glass: 'clear' | 'old' | 'broken'; east: 'star' | 'old' | 'broken'; figure: { kind: 'new' | 'broken' | 'queen' | 'throne' | 'pity'; year: number; found?: number }; /** Which aisle it opens from, where the altar leaves no way through the middle. */ side: 1 | -1 };
  /** The bishop's throne: a seat, and what is over it, which may be centuries younger. */ throne: { seat: Seat; year: number; over: Cover; raised: number };
  /** The font: its kind, when it was made, what keeps the dust out of it and since when, and whether it stands in the middle at the west end or under an arch. */ font: { kind: FontKind; year: number; lid: Lid; raised: number; west: boolean };
  /** The pulpit: its kind and when it was made, whether that is of oak, on which side of the nave it stands (1 for the south), and the board over it that throws his voice forward, which may be younger. */ pulpit: { kind: PulpitKind; year: number; oak: boolean; side: -1 | 1; board?: { style: 'jacobean' | 'classical' | 'gothic'; year: number } };
  /** What the Bible lies on: an eagle, a pelican or a desk with two slopes, and whether it is of brass or of oak. */ lectern: { kind: 'eagle' | 'pelican' | 'desk'; metal: boolean; year: number };
  /** A clock in the north transept, in two buildings out of three, and the year when it was given a second dial, for minutes. */ clock?: { kind: ClockKind; year: number; minutes?: number };
  /** What is underfoot between the stalls and before the high altar: cut stone in the Roman manner, tiles of inlaid clay, a Victorian factory's tiles or a Victorian's copy of the Roman manner, or the same as everywhere else. */ pavement: { kind: 'plain' | 'cosmati' | 'inlaid' | 'encaustic' | 'revived'; year: number };
  /** What is left of the paintings on its walls. */ murals: Painted[]; /** Brasses in its floor, the best kept first. */ brasses: Brassy[]; /** Tombs under canopies, the oldest first. */ grand: Grand[];
  /** A stone room in a transept, south (1) or north, where priests sang for whoever lies in it: when it was built, whether it has canopies along the top, when its altar was put back, and who stands over that now, if they are new. */ chantry?: { side: 1 | -1; year: number; rich: boolean; restored: number; saints: Saint[] };
  /** A window with a tree of Jesse, in six buildings out of ten: the great one in the east, or the one over the altar of the Lady chapel. `fresh` is for the Victorians. */ jesse?: { where: 'east' | 'lady'; year: number; fresh: boolean };
  /** Marble against the walls of the aisles, the oldest first: somebody and their wife on their knees, a bust, or a woman weeping at an urn. */ monuments: { kind: MonumentKind; year: number }[];
  /** What shows in the stone itself: see `traces.ts`. `along` is how far along the place where it may be, 0 to 1. */ traces: {
    /** Before the quire, where a fire there came through the arch; or in an aisle of the nave, or at the end of a transept. */ fire?: { where: 'arch' | 'aisle' | 'transept'; side: 1 | -1; along: number; year: number };
    /** Work on the nave stopped, and began again in another `stone`. */ join?: { stopped: number; year: number; along: number; stone: number };
    /** A door in an aisle of the quire, and when it was walled up. */ door?: { side: 1 | -1; along: number; year: number };
    marks: { side: 1 | -1; along: number; seed: number };
  };
  /** An arm whose stone vault came to nothing has oak overhead instead, in about a third of the buildings that have a late one: a `barrel` of boards, perhaps `painted` blue by the Victorians, or `beams` with angels at their feet. Arms of one style are alike. */ ceiling?: { style: 'decorated' | 'perp'; kind: 'barrel' | 'beams'; year: number; painted?: number };
  /** The colours of the county's regiment, in two buildings out of three: its number, in which aisle of the nave they hang, and when each pair was made, the oldest first. */ colours?: { side: 1 | -1; number: number; facing: Facing; made: number[] };
  /** The year the sinking tower was propped with arches set tip to tip, if it was. */ scissors?: number;
  /** What stands where the shrine of the saint was, in the room behind the high altar, if there is one: when it was made, and what is on top. Where the new work marks the place, nothing else does. */ shrine?: { kind: ShrineKind; year: number; top: ShrineTop };
  /** What the Victorians put in the windows: in some of those along one or two arms, and perhaps in the great one at the west end. */ glass: { lower: Partial<Record<Arm, NewGlass>>; west?: NewGlass };
  /** When the window was made that tells the life of the saint, in an aisle of the quire, and whether the Victorians made it. */ legend: { year: number; fresh: boolean };
  /** The stations of the cross: who made them, and when they went up. */ stations: { artist: Artist; year: number };
  /** Round windows in the transepts. */ roses: Partial<Record<Side, Rose>>;
  /** Whether the Victorians scraped the walls and relaid the floor. */ scraped: boolean; tiled: boolean;
}

/** The new works: see modern.ts. */
export type Work = 'water' | 'birds' | 'boat' | 'rods' | 'pilgrims' | 'strings' | 'cloths' | 'tree';
/** Something painted on a wall: St Christopher as a `giant` or the `passion` in six scenes, at the west end of an aisle, or the Crucifixion with a saint under it on each of two or three piers. `side` is 1 for the south. */
export interface Painted { kind: 'giant' | 'passion' | 'piers'; side: 1 | -1; year: number; /** When the limewash came off. */ found: number; /** How much is lost, 0 to 1. */ lost: number; who: Saint[] }
/** A tomb in the nave under a canopy of its own: `gables` in pairs on marble shafts, one tall `gable` on each side, or a `cage` with a flat top. */
export interface Grand { kind: 'gables' | 'gable' | 'cage'; year: number }
/** Somebody in brass, let into a slab in the floor, and how much has been stolen: nothing, a few pieces, or all of it. */
export interface Brassy { who: 'lady' | 'knight' | 'bishop'; year: number; stolen: 0 | 1 | 2 }
/** Windows of the 19th century: stories in large medallions, or saints, each with a name underneath. */
export interface NewGlass { kind: 'stories' | 'saints'; year: number }
/** A round window in the gable of a transept, and how much of its glass is still as it was made: pieces put back anyhow, if it was broken. */
export interface Rose { /** Spokes like a cart's; circles round great petals; pointed petals; or two leaves with their veins. */ kind: 'wheel' | 'eye' | 'petals' | 'leaves'; year: number; glass: 'old' | 'broken' | 'new' }
export type Side = 'north' | 'south';
/** A block of stone older than the church; a seat of stone, or of oak, with tracery; one with columns, scrolls and swags; the Victorians' idea of the second; or something of our own time. */
export type Seat = 'ancient' | 'stone' | 'oak' | 'classical' | 'gothic' | 'modern';
/** Nothing at all; a spire of oak in storeys; a flat top on columns, a dome, or a shell; a spire again, by a Victorian; or one of the things that are done now. */
export type Cover = 'none' | 'spire' | 'classical' | 'gothic' | 'modern';
/** Black stone from Tournai, a round tub or one of lead, all Norman; the three that came after; marble, from after the Civil War; the Victorians' idea of the fifth; then ours: a rock, leaves of bronze, a pile of slabs, or the table of water that is there anyway. */
export type FontKind = 'tournai' | 'tub' | 'lead' | 'early' | 'decorated' | 'perp' | 'classical' | 'gothic' | 'boulder' | 'leaves' | 'stack' | 'table';
/** Like a wine glass, from before the Reformation; a joiner's, from the time of King James; with inlay, about 1700; or with an arcade of saints, by a Victorian. */
export type ClockKind = 'planets' | 'stars' | 'georgian' | 'gothic';
export type PulpitKind = 'chalice' | 'jacobean' | 'classical' | 'gothic';
/** Boards, a spire of oak, or a dome with gilding on it. */
export type Lid = 'none' | 'lid' | 'spire' | 'dome';
/** A place in the wall behind the high altar, and who stands in it: `s` is -1 or 1, and `i` counts outwards from the middle. */
export interface Niche { s: 1 | -1; i: number; who: Saint }
/** Niches on each side of the screen's doorway. */
export const NICHES = { decorated: 3, perp: 4 };
export const NAMES: Record<Style, string> = { norman: 'Norman', early: 'Early English', decorated: 'Decorated', perp: 'Perpendicular' };
const LOOK: Record<Style, string> = { norman: 'round arches on drum piers', early: 'lancets and stiff-leaf', decorated: 'clustered shafts and flowing tracery', perp: 'tall panelled windows' };
const PLACE: Record<Arm, string> = { nave: 'nave', crossing: 'crossing and transepts', quire: 'quire' };
const SAINTS = ['Osyth', 'Wendreda', 'Eadburh', 'Birinus', 'Frideswide', 'Aldhelm', 'Wulfram', 'Sidwell', 'Egwin', 'Mildburh', 'Botolph', 'Cuthburh'];
const BISHOPS = ['Walkelin', 'Osbern', 'Remigius', 'Jocelin', 'Hugh', 'Reginald', 'Savaric', 'Gilbert', 'Robert', 'Walter', 'Ralph', 'Simon', 'Thomas', 'Nicholas'], TOWNS = ['de Wraxall', 'of Ely', 'Thrale', 'de Marisco', 'Peverel', 'de Lyle', 'Blunt', 'of Thame', 'Foxe', 'Langley'];

/** Fashion changed slowly, and not everywhere at once. */
const styleAt = (year: number, lag: number): Style => (year < 1175 + lag ? 'norman' : year < 1265 + lag ? 'early' : year < 1355 + lag ? 'decorated' : 'perp');

/** Two periods should always be in view of each other, so a history that leaves only one is told again. */
export function historyOf(salt: string): History {
  for (let i = 0; ; i++) { const h = tell(stream(salt, 'history', i)); if (i > 30 || new Set(ARMS.map((a) => h.arms[a].style)).size > 1) return propped(laidUp(roofed(rooted(lamented(enshrined(watched(timed(preached(remembered(marked(endowed(sheltered(engraved(frescoed(glazed(peopled(paved(christened(commissioned(enthroned(blessed(enclosed(housed(walked(rounded(piped(served(seated(coloured(screened(h, stream(salt, 'history', 'screen')), stream(salt, 'history', 'screen', 'paint')), stream(salt, 'history', 'stalls')), stream(salt, 'history', 'altar')), stream(salt, 'history', 'organ')), stream(salt, 'history', 'rose')), stream(salt, 'history', 'stations')), stream(salt, 'history', 'chapter')), stream(salt, 'history', 'cloister')), stream(salt, 'history', 'lady')), stream(salt, 'history', 'throne')), stream(salt, 'history', 'work')), stream(salt, 'history', 'font')), stream(salt, 'history', 'pavement')), stream(salt, 'history', 'saints')), stream(salt, 'history', 'glass')), stream(salt, 'history', 'murals')), stream(salt, 'history', 'brasses')), stream(salt, 'history', 'canopies')), stream(salt, 'history', 'chantry')), stream(salt, 'history', 'traces')), stream(salt, 'history', 'legend')), stream(salt, 'history', 'pulpit')), stream(salt, 'history', 'clock')), stream(salt, 'history', 'heads')), stream(salt, 'history', 'shrine')), stream(salt, 'history', 'monuments')), stream(salt, 'history', 'jesse')), stream(salt, 'history', 'ceiling')), stream(salt, 'history', 'colours')), stream(salt, 'history', 'scissors')); }
}
/** Then the screen went in, and lost its saints. */
function screened(h: History, g: Rng): History {
  const ready = Math.max(h.arms.crossing.year, h.arms.quire.year) + 6, early = ready < 1340 && g.chance(0.6), year = early ? g.int(Math.max(ready, 1314), 1347) : g.int(Math.max(ready, 1385), Math.max(1498, ready + 8)), style = early ? ('decorated' as const) : ('perp' as const), n = 2 * NICHES[style], many = { 6: 'six', 8: 'eight' }[n];
  h.screen = { style, year };
  h.events.push({ year, see: 'screen', text: early ? `A stone screen shuts off the quire, with ${many} saints on it and the Rood above. The clergy can now be heard, but not seen to yawn.` : `A new stone screen shuts off the quire. It has room for ${many} saints, chosen by those who paid.` });
  const burned = g.int(1547, 1550);
  if (g.chance(0.6)) { h.rood = g.int(1868, 1911); h.events.push({ year: h.rood, see: 'screen', text: 'A gilded cross goes up where the Rood had been, after eleven meetings.' }); }
  h.events.push({ year: burned, see: 'screen', text: `The Rood is burned in the market place. ${g.pick(['A mason is paid two shillings to take the heads off', 'A man with a ladder and a hammer is sent to see to', 'It takes one afternoon to deal with'])} the ${many} saints on the screen.` });
  h.events.sort((a, b) => a.year - b.year);
  return h;
}
/** Perhaps the Victorians painted the backs of its niches again. They left the broken saints as they were. */
function coloured(h: History, g: Rng): History {
  if (!g.chance(0.5)) return h;
  h.screen.painted = g.int(1851, 1894); h.events.push({ year: h.screen.painted, see: 'screen', text: g.pick(['The niches of the screen are painted again, after a scrap of colour found behind a hymn board. Nobody likes to touch the saints.', 'The screen gets its colours back, or somebody\'s idea of them. The saints are left bare.', 'A lady of the close pays for red, blue and gold leaf in the niches of the screen.']) });
  h.events.sort((a, b) => a.year - b.year);
  return h;
}
/** The choir gets seats worth sitting in, once its walls are done with. */
function seated(h: History, g: Rng): History {
  const ready = h.arms.quire.year + 3, early = ready < 1335 && g.chance(0.55), year = early ? g.int(Math.max(ready, 1296), 1346) : g.int(Math.max(ready, 1362), Math.max(1490, ready + 9)), carver = g.pick(['a carver from Lincoln', 'William Lyngwode', 'a carver whose name nobody wrote down', 'Hugh Herland\'s nephew', 'two brothers from the fens']);
  h.stalls = { style: early ? 'decorated' : 'perp', year };
  h.events.push({ year, see: 'stalls', text: g.pick([`Oak stalls for the choir, by ${carver}. The seats tip up, and what is carved beneath them is not discussed.`, `${carver[0].toUpperCase()}${carver.slice(1)} is paid for stalls of oak, felled in the bishop's own wood. The canopies take ${g.int(5, 11)} years.`, `The choir complain of the cold and are given stalls with high backs, the work of ${carver}.`]) });
  if (early && g.chance(0.55)) { h.stalls.painted = g.int(1848, 1890); h.events.push({ year: h.stalls.painted, see: 'stalls', text: 'The wall behind the stalls is painted blue, with gold stars. The dean had wanted green.' }); }
  h.events.sort((a, b) => a.year - b.year);
  return h;
}
const shuffled = <T>(g: Rng, all: T[]): T[] => all.map((v) => [g.next(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
/** Who stands behind the high altar. One or two of the old saints were too high up to be worth a longer ladder, and the Victorians may have filled the lower niches again. */
function peopled(h: History, g: Rng): History {
  if (h.altar.kind !== 'niches') return h;
  const local = localSaint(h.saint), rest = shuffled(g, ['Andrew', 'John', 'James', 'Bartholomew', 'Catherine', 'Barbara', 'Mary', 'Helena', 'Edmund', 'Edward'] as Saint[]), named = (w: Saint) => (w === local ? `St ${h.saint}` : w === 'Mary' ? 'St Mary Magdalene' : `St ${w}`), list = (w: Saint[]) => { const n = w.map(named); return n.length < 2 ? n[0] : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`; };
  const places = shuffled(g, [-1, 1].flatMap((s) => [0, 1, 2].map((i) => ({ s: s as 1 | -1, i })))), n = g.chance(0.35 + 0.4 * h.broken) ? 1 : 2; h.altar.spared = places.slice(0, n).map((at) => ({ ...at, who: rest.pop()! }));
  const fall = h.events.find((e) => e.see === 'altar' && e.text.includes('ladder reaches'))!; fall.text += ` ${list(h.altar.spared.map((q) => q.who))} ${n > 1 ? 'are' : 'is'} ${g.pick(['above it, and left', 'missed', 'too high up, and let off'])}.`;
  if (h.altar.restored === undefined || !g.chance(0.8)) return h;
  const year = h.altar.restored + g.int(1, 9), who: Niche[] = []; for (const [k, w] of (['Peter', 'Paul'] as const).entries()) who.push({ s: k ? 1 : -1, i: 0, who: w }); const side = g.chance(0.5) ? 1 : -1; who.push({ s: side, i: 1, who: local }, { s: -side as 1 | -1, i: 1, who: rest.pop()! }, { s: -1, i: 2, who: rest.pop()! }, { s: 1, i: 2, who: rest.pop()! });
  h.altar.saints = { year, who }; const others = list(who.slice(3).map((q) => q.who)); h.events.push({ year, see: 'saints', text: g.pick([`Six new saints are carved for the lower niches behind the altar: St Peter, St Paul, ${named(local)}, and with them ${others}. ${g.pick(['The mason uses his brother-in-law for St Paul.', 'The old ones above look no better for it.', 'A letter to the newspaper calls them idols, and another calls them overdue.'])}`, `The empty niches within reach are filled again, with St Peter, St Paul, ${named(local)}, ${others}. ${g.pick(['Nobody has come for these with a hammer so far.', 'The bishop is asked which is meant to be him.', 'They are paid for by a brewer, who is not among them.'])}`]) });
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** The wall behind the high altar: carved, broken, hidden, and found again. */
function served(h: History, g: Rng): History {
  const ready = h.arms.quire.year + 5, early = ready < 1338 && g.chance(0.4), year = early ? g.int(Math.max(ready, 1310), 1348) : g.int(Math.max(ready, 1390), Math.max(1508, ready + 9));
  /** In half the buildings nothing was left to put right, and each time had its own idea of what should stand there. */
  const other = g.aside((r) => { const lot = r.next(), kind = lot < 0.5 ? 'niches' : lot < 0.68 ? 'riddels' : lot < 0.84 ? 'ciborium' : 'classical', was = { first: r.int(0, 2), last: r.int(0, 2), riddels: r.int(1902, 1937), ciborium: r.int(1868, 1899), classical: r.int(1664, 1728) }, newer = r.next(), now = kind === 'niches' || newer > 0.4 ? kind : newer < 0.2 ? 'winged' : 'mosaic'; return { kind: now, first: was.first, last: was.last, year: { niches: 0, riddels: was.riddels, ciborium: was.ciborium, classical: was.classical, winged: r.int(1884, 1933), mosaic: r.int(1866, 1896) }[now] } as const; });
  h.altar = { kind: other.kind, style: early ? 'decorated' : 'perp', year, spared: [] };
  h.events.push({ year, see: 'altar', text: g.pick(['A wall of saints goes up behind the high altar, in two rows, with the lesser ones below.', `Twelve saints in white stone are set behind the high altar. ${g.pick(['Several donors ask to be told which is theirs', 'The mason is asked to make one of them smile less'])}.`, 'The high altar is given a carved wall behind it, so that it can be seen from the nave, or at least pointed towards.']) });
  const down = g.int(1548, 1551);
  if (other.kind !== 'niches') {
    const said = { riddels: ['The high altar gets curtains on three sides, between gilded posts with an angel on each. This is called the English manner, by the architect, who is Scottish.', 'Blue and gold come back to the high altar: four posts, four angels, and enough curtain for a theatre. The canons pretend not to have thought of that.', 'New curtains are hung round the high altar. They are lovely, and have to be taken down every spring to be beaten.'], ciborium: ['A stone canopy goes up over the high altar, on four columns of marble. The bishop calls it early Christian. The newspaper calls it the bandstand.', 'A widow gives the high altar a vaulted canopy with pinnacles, in memory of her husband, a maker of boilers.', 'Four marble columns arrive by railway, and one goes on to Carlisle by mistake. A month later the high altar has its canopy.'], classical: ['A joiner from London puts oak columns and a pediment behind the altar, with a gilded sun in the middle. The dean likes it because it is not a saint.', 'The place behind the altar is filled at last, in oak, with columns, urns and a great deal of fruit. It costs more than the roof.', 'The chapter orders something handsome in oak for the east end. The carver is paid by the swag, which explains it.'], winged: ['A painted panel with two wings is set up on the high altar, all gold, and much older in manner than the painter, who has a motor car.', 'The high altar is given a painting on gold leaf that folds. It is shut in Lent, and the choirboys bet on whether it will open again.', 'A lady of the town spends six years painting a panel for the high altar. The saints on its wings look like two of the canons, and nobody can say so.'], mosaic: ['The wall behind the high altar is covered with mosaic. It comes from Venice in crates, face down, and two men put it up in a winter.', 'Gold mosaic goes up behind the high altar: three hundred thousand cubes of glass, according to the man who was paid for each.', 'Saints of glass and gold are set on the wall behind the altar. A letter to the newspaper asks whether this is a cathedral or a railway hotel.'] }[other.kind][other.first];
    h.events.push({ year: down, see: 'altar', text: `The high altar is taken out. The wall of saints behind it is pulled down, and ${['mends the road to the mill', 'is sold by the cartload', 'goes into a barn, where some of the faces can still be made out'][other.last]}.` }, { year: other.year, see: 'altar', text: said });
    if (other.kind === 'classical') h.events.push({ year: other.year + 150 + other.last * 11, see: 'altar', text: ['An architect wants the oak behind the altar out, as pagan. The chapter keeps it, by one vote.', 'The gilded sun behind the altar is regilded, after a letter that asks whether it has set.', 'A canon offers to pay for a Gothic altar if the oak one is burned. He is thanked.'][other.last] });
    h.events.sort((a, b) => a.year - b.year); return h;
  }
  h.events.push({ year: down, see: 'altar', text: 'The high altar is taken out. The saints behind it are broken as far up as the ladder reaches.' });
  if (g.chance(0.55)) { h.altar.restored = g.int(1852, 1897); h.events.push({ year: h.altar.restored, see: 'altar', text: `${g.pick(['Plaster is picked off the wall behind the altar, and the niches are found', 'The niches behind the altar are cleaned out'])}. They are painted, and the altar gets six candles, over the objections of ${g.pick(['a colonel', 'the organist', 'two canons and a colonel'])}.` }); }
  else h.events.push({ year: g.int(1903, 1936), see: 'altar', text: 'The high altar is put back in its old place, in front of the empty niches.' });
  h.events.sort((a, b) => a.year - b.year);
  return h;
}
/** An organ, after the one that was broken up or the one that wheezed. */
function piped(h: History, g: Rng): History {
  const old = g.chance(0.6), year = old ? g.int(1662, 1709) : g.int(1846, 1889), place = h.rood ? 'north' : 'screen', where = place === 'screen' ? 'on the screen' : 'over the north stalls';
  h.organ = { style: old ? 'classical' : 'gothic', year, place };
  if (old && h.broken > 0.5) h.events.push({ year: g.int(1642, 1646), text: 'The old organ is pulled down. Boys go about the town blowing on its pipes.' });
  h.events.push({ year, see: 'organ', text: old ? g.pick([`A new organ goes up ${where}, with a crown on it, in case anyone doubts whose side the canons were on.`, `The organ builder asks for three hundred pounds, and is paid most of it. The case stands ${where}.`]) : g.pick([`A new organ in an oak case, its pipes painted like a fairground, is raised ${where}.`, `The organ is rebuilt ${where}. A man is hired to pump it, and found asleep in the first week.`]) });
  h.events.sort((a, b) => a.year - b.year);
  return h;
}
/** Fourteen stations of the cross. No English cathedral had them before the Victorians, and in most of them somebody has been against it since. */
function walked(h: History, g: Rng): History {
  const it = g.pick(ARTISTS), year = g.int(...it.years), who = g.pick(['a canon who had been to Rome', 'the widow of a brewer', 'an aunt of the organist', 'a churchwarden who wished to be thanked, and was', 'nobody would say whom']), against = g.pick(['A petition against them gets nine names, four of them in one hand.', 'The dean asks whether they could be smaller.', 'A colonel changes his seat so as not to see them.', 'Two of the canons walk round the other way.']);
  h.stations = { artist: it.id, year };
  const text: Record<Artist, string> = {
    plaster: `Fourteen stations of the cross in painted plaster come by rail from Munich, the gift of ${who}. ${against}`, mosaic: `Stations of the cross are laid in glass mosaic along the aisles, by men from ${g.pick(['Venice', 'Battersea'])}. They are still finding pieces in the bench.`,
    stone: `A carver sits in the aisles for ${g.pick(['three winters', 'two years'])} and cuts fourteen stations of the cross. He asks not to be spoken to before noon.`, enamel: `Fourteen stations of the cross in enamel, blue as a kingfisher, are given by ${who}. ${against}`,
    print: `Fourteen woodcuts of the stations of the cross are framed and hung in the aisles for one Lent. No one takes them down.`, oak: `The stations of the cross are carved in oak by ${g.pick(['the head verger, over nine winters', 'a wheelwright from the next village', 'two brothers, who disagreed about the seventh'])}.`,
    paint: `A painter is asked for fourteen stations of the cross, and told to keep them cheerful. The chapter is pleased with the frames.`, cast: `New stations of the cross, cast in a shed behind the bus station, are bolted to the aisle walls. They took six men each, and some explaining.`,
    cloth: `The Guild of Needlewomen finish fourteen stations of the cross, sewn from ${g.pick(['old curtains, choir robes and one wedding dress', 'whatever came', 'two hundred donated skirts'])}.`, steel: `Stations of the cross, cut from steel plate, are hung in the aisles. It is some years before anyone is sure that the rust is meant.`,
    abstract: `Fourteen paintings of the stations of the cross go up in the aisles. The titles are added in the second week, by request.`,
  };
  h.events.push({ year, see: 'stations', text: text[it.id] }); h.events.sort((a, b) => a.year - b.year);
  return h;
}
/** Seats round the walls of a chapter house with eight sides or ten, and two beside the door. */
export const seatsRound = ({ sides }: History['chapter']) => (sides === 10 ? 9 * 5 : 7 * 6) + 2;
/** The canons built themselves somewhere to meet. Many such houses of the years about 1300 have eight sides, which were the fashion; the rest are mostly plain halls. */
function housed(h: History, g: Rng): History {
  let style: Style = g.pick(['early', 'early', 'decorated', 'decorated', 'decorated', 'perp'] as const), year = style === 'early' ? g.int(1246, 1271) : style === 'decorated' ? g.int(1286, 1346) : g.int(1372, 1466), stands = g.chance(0.7);
  const [sides, oak, which, first, when] = g.aside((r) => [r.pick([8, 8, 8, 8, 10, 10, 4, 4, 4] as const), r.chance(0.55), r.pick([0, 1, 2]), r.chance(0.55), r.int(1142, 1168)] as const), pier = stands && sides !== 4;
  // Some of the first builders had one at once, and it was never replaced: it was the best room they had.
  if ((sides === 4 || sides === 10) && first && h.events[0].year < 1135) { style = 'norman'; year = when; }
  h.chapter = { style, year, pier: pier || (sides === 10 && style === 'norman'), sides, oak: oak && style !== 'norman' };
  const text = g.pick([
    `The canons build themselves a house with ${sides === 10 ? 'ten' : 'eight'} sides to meet in, so that nobody can be said to sit at the bottom of the table.`,
    `A chapter house is finished beyond the south transept. It has ${seatsRound(h.chapter)} seats and an echo, and no one can now claim not to have heard.`,
    `The chapter, tired of meeting in the damp, moves into a new house of its own. ${pier ? 'One pier holds up the whole roof. Several canons decline to sit near it.' : 'Its vault has no pier under it. Several canons decline to sit near the middle.'}`,
  ]), hall = [
    `The canons build themselves a long room to meet in. There is one good seat, at the far end, and it is clear to everyone whose it is.`,
    `A chapter house is finished beyond the south transept. A man at one end of it can be heard at the other, and it is asked whether this can be put right.`,
    `The chapter, tired of meeting in the damp, moves into a new house of its own. ${oak ? 'The roof is all oak stars. Whoever is being told off is found to be counting them.' : 'It is the same width all the way along, which the mason is asked to explain, and does.'}`,
  ][which], norman = [
    `The canons have a room to meet in, and its mason cannot leave a wall alone. Every stone of it is cut in zigzags or woven like a basket, and the canons sit in the middle of this and try to attend.`,
    `A chapter house is finished beyond the south transept. The mason who carved its walls is asked what he would do if he were given more money, and asks where the ceiling is.`,
    `The chapter moves into a house of its own, with seats like a row of pigeon-holes. Above them no hand\u2019s breadth of wall is plain, for the mason is paid by the day.`,
  ][which], round = [
    `The canons build themselves a round room to meet in, so that nobody can be said to sit at the bottom of the table. There is no table. There is a pier, and everybody is behind it to somebody.`,
    `A chapter house is finished beyond the south transept. It is round, which has not been tried before in these parts, and the man who laid the benches charges for it twice.`,
    `The chapter moves into a house of its own, round as a cheese, with ${seatsRound(h.chapter)} seats and one pier in the middle. What is whispered on one side is heard on the other, and this is found out too late.`,
  ][which];
  h.events.push({ year, see: 'chapter house', text: style === 'norman' && sides === 10 ? round : style === 'norman' ? norman : sides === 4 ? hall : text });
  if (g.chance(0.45)) h.events.push({ year: g.int(1651, 1658), see: 'chapter house', text: g.pick(['The chapter house is let to a man who keeps hay in it.', 'There being no chapter, the chapter house is used for drilling the militia, and the tiles suffer.', 'The chapter house is a school for three winters. Names are cut in the seats.']) });
  h.events.sort((a, b) => a.year - b.year);
  return h;
}
/** And somewhere to walk when it rained. */
function enclosed(h: History, g: Rng): History {
  let style: Style = g.pick(['early', 'decorated', 'decorated', 'perp', 'perp', 'perp'] as const), year = style === 'early' ? g.int(1262, 1284) : style === 'decorated' ? g.int(1292, 1347) : g.int(1364, 1488), fan = style === 'perp' && g.chance(0.5);
  // In a few, the first one still stands, oak roof and all.
  const [kept, when, which] = g.aside((r) => [r.chance(0.25), r.int(1138, 1172), r.int(0, 2)] as const), old = kept && h.events[0].year < 1135; if (old) { style = 'norman'; year = when; fan = false; }
  const garth = g.pick(['cross', 'cross', 'well', 'maze'] as const);
  h.cloister = { style, year, fan, garth };
  const first = [
    `A cloister is built, with small round arches on pairs of shafts and a roof of oak. It is meant to do until there is money for a better one.`,
    `The monks are given a covered walk round a garden, so low that the abbot has to take his hat off. The roof leans on the church, and the church, some say, on the roof.`,
    `Masons set up ${g.aside((r) => r.int(7, 9)) * 20} small shafts round a garden, no two capitals quite alike and all of them paid for by the piece.`,
  ][which], text = g.pick([
    `A cloister is finished on the south side, after ${g.int(9, 31)} years. ${fan ? 'Its vault opens like fans, and visitors walk into one another looking up.' : 'The carvers are told that they may put what they like on the vault, and do.'}`,
    `The canons are given a covered walk on four sides of a garden. They are asked not to grow vegetables in it, or to run.`,
    `A cloister is built where the ${g.pick(['fish pond', 'bishop\'s orchard', 'masons\' yard'])} was. ${fan ? 'The vault is of a new sort, and nobody can say what holds it up.' : 'The garden is for contemplation, and the north walk, which gets the sun, is for everything else.'}`,
  ]);
  h.events.push({ year, see: 'cloister', text: old ? first : text });
  if (old) h.events.push({ year: 1380 + (when % 97), see: 'cloister', text: ['There is talk of pulling the old cloister down and building one with a vault. The money goes on the tower.', 'A new cloister is drawn on parchment, with fans. The parchment is later used to mend a drum.', 'The bishop calls the cloister a cow-shed and offers to replace it. Nothing comes of this.'][which] });
  if (garth === 'cross') h.events.push({ year: g.int(1643, 1646), see: 'garden', text: g.pick(['The cross in the cloister garden is pulled down with a rope. The rope breaks twice.', 'The top of the garden cross is knocked off. The steps are left, being useful to sit on.']) });
  if (garth === 'well') h.events.push({ year: g.int(1702, 1788), see: 'garden', text: g.pick(['The well in the cloister garden is given a lid, after the business with the precentor\'s dog.', 'The garden well is tasted by a physician, who recommends it for the gout, and is not seen again.']) });
  if (garth === 'maze') h.events.push({ year: g.int(1996, 2019), see: 'garden', text: g.pick(['A labyrinth of stone is laid in the grass of the cloister. It has one path and no wrong turnings, which some find a relief.', 'A labyrinth is set in the cloister lawn. The gardener asks who will be mowing it.']) });
  if (g.chance(0.4)) h.events.push({ year: g.int(1650, 1659), see: 'cloister', text: g.pick(['The cloister is let for the drying of washing.', 'Two boys are fined for playing at bowls in the cloister. The bowls are listed among the chapter\'s goods.', 'The plumber takes the lead off one side of the cloister, and is some time putting it back.']) });
  // A tower that never fell might carry a spire. Those of wood and lead burned or were sold; a few of stone are still there.
  const { style: tower, year: raised } = h.arms.crossing;
  if (tower !== 'norman' && g.chance(tower === 'perp' ? 0.25 : 0.5)) { h.spire = raised + g.int(4, 12); h.events.push({ year: h.spire, see: 'garden', text: g.pick(['A spire of stone is raised on the tower. The last mason up leaves his hammer there, and it is still reckoned as missing.', 'The tower gets its spire. It leans, but less than the one at the next place.']) }); }
  h.events.sort((a, b) => a.year - b.year);
  return h;
}
/** A chapel for Our Lady, which nearly every great church added in these years. The reformers took more trouble over it than over any other room. */
function blessed(h: History, g: Rng): History {
  const style = g.pick(['early', 'decorated', 'decorated', 'decorated', 'perp', 'perp'] as const), year = style === 'early' ? g.int(1224, 1268) : style === 'decorated' ? g.int(1296, 1348) : g.int(1378, 1496), many = g.int(40, 160), lost = h.broken > 0.3;
  const glass = h.broken > 0.72 ? g.pick(['clear', 'clear', 'broken'] as const) : h.broken > 0.4 ? g.pick(['clear', 'broken', 'old'] as const) : g.pick(['old', 'old', 'clear'] as const), gift = g.chance(0.62) ? g.int(1953, 2016) : undefined, given = g.aside((r) => r.chance(0.35)) ? gift : undefined, made = g.chance(0.6) ? g.int(1955, 2019) : undefined;
  h.lady = { style, year, glass, east: given ? 'star' : h.broken > 0.5 ? 'broken' : 'old', figure: { kind: made ? 'new' : 'broken', year: made ?? year }, side: g.chance(0.5) ? 1 : -1 };
  h.events.push({ year, see: 'lady chapel', text: g.pick([
    `A chapel for Our Lady is finished beyond the high altar. ${style === 'decorated' ? `The carver, asked for something plain, delivers ${many} canopies.` : 'The mason says it is mostly window, and that the rest is hope.'}`,
    `The Lady Chapel is done, after ${g.int(9, 28)} years. The monk in charge of it dug the first trench himself, and has not been able to stand up straight since.`,
    `Our Lady is given a house of her own at the east end, with more glass in it than wall. The sacrist asks who is going to clean it.`,
  ]) });
  h.events.push({ year: g.int(1547, 1550), see: 'lady chapel', text: g.pick([`The statues in the Lady Chapel are broken. ${lost ? 'It is done with care, one head at a time, and none is missed.' : 'The men are paid by the day, and leave the high ones for a tomorrow that does not come.'}`, 'A commissioner spends two days in the Lady Chapel with a hammer, and signs for it.']) });
  if (g.chance(0.5)) h.events.push({ year: g.int(1662, 1790), see: 'lady chapel', text: g.pick(['The Lady Chapel is lent to a parish that has mislaid its own church. It stays for two hundred years.', 'The Lady Chapel is fitted up as a library. The damp is the only regular reader.', 'The Lady Chapel becomes a school. The boys leave their names, and one tooth.', 'The plaster in the Lady Chapel is made good, in the sense that nothing can be seen of what was wrong.']) });
  if (given) h.events.push({ year: given, see: 'lady chapel', text: g.pick(['A new east window for the Lady Chapel: a star over dark water. A letter to the newspaper asks which way up it goes.', 'The Lady Chapel has a new window, blue from end to end, with one star. People are found sitting in front of it who had only come in out of the rain.']) });
  // Most have something older than that, or what the Victorians thought was.
  const classic = g.aside((r) => (r.chance(made ? 0.64 : 0.55) ? { kind: r.pick(['queen', 'queen', 'throne', 'pity'] as const), found: r.chance(0.3), year: r.int(1868, 1934), tale: r.int(0, 2) } : undefined));
  if (classic) {
    const { kind, found, tale } = classic, old = kind === 'throne' ? 1150 : kind === 'queen' ? 1340 : 1430; h.lady.figure = found ? { kind, year: kind === 'throne' ? old : Math.min(1530, Math.max(year + 2, old)), found: classic.year } : { kind, year: classic.year };
    const what = { queen: 'a crowned Mary with the child on her arm', throne: 'Mary on a throne, with the child on her knees', pity: 'Mary with her dead son across her lap' }[kind];
    h.events.push({ year: classic.year, see: 'mother and child', text: found ? [`Workmen open a walled-up cupboard in the Lady Chapel and find ${what}. Somebody had put her there in 1547, and told nobody.`, `A farmer gives back ${what}. It had been in his family's barn for three hundred years, where it was known as the Old Lady.`, `A drain is dug in the close. Under it lies ${what}, face down, with great care, in sand. She goes over the altar in the Lady Chapel.`][tale]
      : [`The Lady Chapel has ${what}, by a carver from Exeter. A letter to the newspaper says that it is the thin end of something.`, `${what[0].toUpperCase()}${what.slice(1)}, is carved for the altar of the Lady Chapel. The carver says that he has made her look like his aunt, who is pleased.`, `The sisters of a colonel give the Lady Chapel ${what}. The bishop has doubts, and is taken to see it, and has none.`][tale] });
  } else if (made) h.events.push({ year: made, see: 'mother and child', text: g.pick(['A mother and child, without faces, is set over the altar of the Lady Chapel. The sculptor says that everyone knows whose they are.', 'A new figure for the Lady Chapel. The committee had asked for something traditional, and is surprised to like it.', 'The empty niche over the altar in the Lady Chapel is filled, after some four hundred years. It takes two men twenty minutes.']) });
  h.events.sort((a, b) => a.year - b.year);
  return h;
}
/** Somewhere for the bishop to sit. It is what makes a church a cathedral, so there has always been one, and every age has had its own idea of what was fitting. */
function enthroned(h: History, g: Rng): History {
  // Most bishops still sit in an old one.
  const ready = h.arms.quire.year + 2, drawn = g.pick(['ancient', 'stone', 'oak', 'oak', 'oak', 'classical', 'classical', 'gothic', 'gothic', 'modern', 'modern'] as const), seat = drawn === 'modern' ? g.aside((r) => r.pick(['modern', 'ancient', 'stone', 'oak', 'oak', 'oak', 'classical', 'gothic'] as const)) : drawn, old = ready < 1345 && g.chance(0.6);
  const year = { ancient: g.int(680, 1040), stone: Math.max(ready, old ? g.int(1300, 1347) : g.int(1365, 1420)), oak: Math.max(ready, old ? g.int(1305, 1347) : g.int(1370, 1490)), classical: g.int(1662, 1733), gothic: g.int(1846, 1899), modern: g.int(1957, 2018) }[seat];
  // A seat may have been given its canopy later, or again.
  const fits: Record<Seat, readonly Cover[]> = { ancient: ['none', 'none', 'spire', 'modern', 'gothic'], stone: ['spire', 'spire', 'none', 'gothic', 'modern'], oak: ['spire', 'spire', 'spire', 'spire', 'classical'], classical: ['classical'], gothic: ['gothic', 'gothic', 'gothic', 'none'], modern: ['modern', 'modern', 'modern', 'none', 'spire'] }, over = g.pick(fits[seat]);
  const same = over === 'none' || (over === 'spire' && ['stone', 'oak'].includes(seat)) || over === (seat as string), raised = same ? year : { none: year, spire: Math.max(ready, old ? g.int(1308, 1347) : g.int(1372, 1492)), classical: g.int(1662, 1725), gothic: g.int(1848, 1899), modern: g.int(Math.max(1960, year), 2021) }[over];
  h.throne = { seat, year, over, raised };
  const feet = g.int(17, 41), say = (year: number, text: string) => h.events.push({ year, see: 'throne', text });
  if (seat === 'ancient') say(ready, g.pick([`The bishop's seat from the old church is carried into the new one. It is one block of stone, and nobody has ever called it comfortable.`, `A stone chair is dug up near the grave of St ${h.saint}, and the bishop sits in it. It is so cold that he is brought a cushion, which is recorded as a miracle.`]));
  if (seat === 'stone') say(year, g.pick(['The bishop has a throne of stone built between the piers, a little higher than anyone had agreed to.', 'A stone throne is made for the bishop. It is measured against the one at the next cathedral, and then made taller.']));
  if (seat === 'oak') say(year, over === 'spire' ? g.pick([`The bishop's throne is finished: oak, ${feet} feet high, and held together with pegs alone. The carpenter offers to take it apart to prove it.`, `A throne for the bishop, with a spire on it ${feet} feet high. The timber is chosen by the bishop in person, on horseback.`]) : 'The bishop is given a new seat of oak, with arms wide enough to fall asleep in.');
  if (seat === 'classical') say(year, g.pick(['The old throne having been burned to boil a pot in the war, the bishop has a new one, with columns. He says that he could be sitting in Rome, and is asked not to.', 'A joiner from London makes the bishop a throne with cherubs on it. He is asked to take off the cherubs, and charges for that too.', 'The bishop\'s new throne has fruit carved on it, so lifelike that a verger is seen to dust it for wasps.']));
  if (seat === 'gothic') say(year, g.pick(['A new throne for the bishop, in the style of 1320, by an architect who held that nothing good had been done since.', 'The bishop\'s throne is replaced. The old one is found, some years later, in a summer house.', 'The bishop\'s new throne is so tall that the workmen take out a window to get it in.']));
  if (seat === 'modern') say(year, g.pick(['The bishop has a new throne. It has no carving on it, which is pointed out by everyone who sees it, starting with the bishop.', 'A maker of boats builds the bishop a throne. It is the first in which a bishop has been seen to lean back.', 'A new throne for the bishop is unveiled. Someone asks when the rest of it is coming.']));
  if (!same) say(raised, { none: '', spire: `A canopy of oak is raised over the bishop's old seat. It has ${g.int(18, 70)} little windows in it, and no glass.`, classical: 'The bishop\'s seat is given a canopy on columns, to keep off the draught and, it is said, the choir.', gothic: 'The architect finds the bishop\'s seat too plain, and puts a spire over it.', modern: g.pick(['A canopy is hung over the bishop\'s old seat, so light that it moves when the organ is played.', 'The bishop\'s old seat is given something new to stand under. It is generally agreed that the seat was there first.']) }[over]);
  h.events.sort((a, b) => a.year - b.year);
  return h;
}
/** And lastly, something of our own time, from a competition, a legacy or a row. */
function commissioned(h: History, g: Rng): History {
  const kind = g.pick(['water', 'water', 'birds', 'boat', 'rods', 'pilgrims', 'strings', 'cloths', 'tree'] as const), year = { water: g.int(2003, 2024), birds: g.int(2003, 2024), boat: g.int(1988, 2023), rods: g.int(1994, 2022), pilgrims: g.int(1968, 2014), strings: g.int(1966, 2012), cloths: g.int(1974, 2019), tree: g.int(1984, 2021) }[kind];
  h.work = { kind, year };
  h.events.push({ year, see: 'sculpture', text: {
    water: ['A long table of still water is placed in the nave. Some visitors leave coins, until asked not to.', 'A table of water is set in the nave. It shows the vault so well that people stoop to look up.'],
    birds: ['A flock of metal birds is hung under the tower.', 'A flock of metal birds is hung under the tower. A real one gets in within the week, and looks put out.'],
    boat: ['The ribs of a boat are hung in the nave. The builder is asked when it will be finished, and says that it is.', 'A boat of oak ribs goes up in the nave, by a man who used to make them for the sea. It is the first he has been asked to keep dry.'],
    rods: [`Rods are hung where the shrine of St ${h.saint} is thought to have stood, gilded where it was and dark where it was not. Two historians would have had it eleven yards to the left.`, `The place of St ${h.saint}'s shrine is marked with hanging rods, and a shape of gold in them. It took thirty cartloads to remove, and now weighs less than the dean.`],
    pilgrims: ['A file of figures, hewn from one oak that fell in a gale, is set going up the nave with one place left empty. It is seldom empty for long.', 'A line of people in rough oak is placed in the nave, with a gap in it. A steward is asked, most days, what they are queuing for.'],
    strings: ['Some hundreds of straight threads are stretched under the tower, and make a curve. A mathematician writes to say why.', 'A work of threads is strung under the tower. The organist is the first to ask whether it can be played.'],
    cloths: ['Nine cloths, woven by nine people, are hung down the nave, from midnight at the west door to evening at the tower.', 'Woven cloths are hung in the arches of the nave, an hour to each. They are taken down for cleaning once, and put back in the right order at the second try.'],
    tree: ['A tree made out of one bundle of wires is planted in the north transept. It has not been watered, whatever the notice says.', 'A wire tree goes up in the north transept, for the family tree of Jesse. The dusting of it is offered as a penance.'],
  }[kind][g.int(0, 1)] });
  h.events.sort((a, b) => a.year - b.year);
  return h;
}
/** Everyone who belonged to the place was carried to the font first, so it is often the oldest thing in the building. */
function christened(h: History, g: Rng): History {
  const water = h.work.kind === 'water', lots: [FontKind, number][] = [['tournai', 1.4], ['tub', 1.7], ['lead', 0.8], ['early', 2], ['decorated', 2], ['perp', 4], ['classical', 1.8], ['gothic', 2.4], ...(water ? [['table', 7] as [FontKind, number]] : (['boulder', 'leaves', 'stack'] as const).map((k): [FontKind, number] => [k, 0.5]))];
  let left = g.range(0, lots.reduce((n, [, w]) => n + w, 0)); const kind = lots.find(([, w]) => (left -= w) < 0)?.[0] ?? 'perp', { nave } = h.arms, say = (year: number, text: string) => h.events.push({ year, see: 'font', text });
  const year = { tournai: g.int(1138, 1172), tub: g.int(1085, 1160), lead: g.int(1135, 1178), early: g.int(1195, 1258), decorated: g.int(1285, 1346), perp: g.int(1385, 1519), classical: g.int(1662, 1725), gothic: g.int(1847, 1896), boulder: g.int(1968, 2021), leaves: g.int(1972, 2019), stack: g.int(1985, 2022), table: h.work.year }[kind];
  const old: Lid[] = ['none', 'none', 'none', 'lid', 'lid', 'lid', 'spire', 'spire', 'dome'], lid = g.pick(({ perp: ['none', 'none', 'lid', 'lid', 'spire', 'spire', 'spire', 'spire', 'dome'], classical: ['dome', 'dome', 'dome', 'none'], gothic: ['spire', 'spire', 'spire', 'lid', 'none'], boulder: ['none'], leaves: ['none'], stack: ['none'], table: ['none'] } as Partial<Record<FontKind, Lid[]>>)[kind] ?? old);
  const late = year > 1600, raised = lid === 'none' ? year : late ? year + g.int(0, 3) : lid === 'lid' ? Math.max(1237, year) + g.int(0, 30) : lid === 'dome' ? g.int(1662, 1710) : g.chance(0.7) ? Math.max(year + g.int(0, 20), g.int(1420, 1520)) : g.int(1850, 1897), feet = g.int(6, 9);
  h.font = { kind, year, lid, raised, west: g.chance(0.68) };
  const town = `St ${h.saint}`, told: Record<FontKind, string[]> = {
    tournai: ['A font of black stone comes from Tournai, by sea and then by ox. The carver had never seen a lion, and had been told about them by someone in a hurry.', 'The bishop buys a font from Tournai, already carved. It is the heaviest thing ever to have come up the river, and for an hour was the heaviest thing in it.'],
    tub: ['A mason cuts a font out of one block, and is paid in barley.', `A round font is made, deep enough to put a child right under. The first is named after ${town}, and objects.`],
    lead: ['A font is cast in lead, flat on a bed of sand, and bent round afterwards. The seam is at the back, where the plumber says nobody will look.', 'The plumbers make a font of lead. Two of its arches are upside down in the accounts, but not on the font.'],
    early: ['A font of Purbeck marble is carried up from the quarry in straw. It is polished until the canons can see their chins in it.', 'The new font has nothing carved on it but arches. The mason calls this restraint, and charges the same.'],
    decorated: ['A font is made with a different window on each of its sides. Masons come to copy them, and are made to pay.', 'The font is replaced by one with eight little windows round it. People say that it is the only part of the church with no draught.'],
    perp: ['A new font, with eight sides and something carved on each. The mason was told what to put on seven of them.', `A wool merchant gives a font, on steps, so that the whole parish can see whose child it is. His own is the first, at ${g.int(6, 11)} weeks, and bites the bishop.`],
    classical: ['The old font having served the garrison as a trough, a new one of marble is given, with black and white steps.', 'A font in the Roman taste is set up. The mason is asked whether it is a font or a vase, and says that it depends on what you put in it.'],
    gothic: ['The architect finds the font too plain, and designs another, in four kinds of stone. The old one is given to a village, which is very pleased with it.', 'A font is shown at an exhibition in London, wins a medal, and is then bought for the nave by people who had not measured it.'],
    boulder: ['A boulder is brought down from a hillside to be the new font. The farmer is asked if it will be missed, and says that it was in the way.', 'The new font is a rock with a hollow in it. It is half a million times as old as the church, and looks the newer of the two.'],
    leaves: ['A font of bronze leaves is set at the west end, filled to the brim. It is emptied for winter once, and nobody does that again.', 'A new font, in bronze, like something about to flower. Bees have been found in it.'],
    stack: ['A font is built out of slabs, each turned a little further than the last. Children walk round it until they are stopped.', 'The new font is a pile of thin stones, in no danger of falling. Notices to that effect are put up, and make people nervous.'],
    table: ['The table of water is blessed, and serves as the font. The old one had been lost so long ago that nobody could say what it was like.', 'The first child is christened at the table of water, which turns out to be just the right height for it.'],
  };
  say(year, g.pick(told[kind]));
  if (!late && nave.year > year + 4) say(nave.year, g.pick(['The font is carried into the new nave. Nobody will take the blame for the chip in it.', 'The font is set up again in the new nave, on ground that had been measured for a tomb.']));
  if (!late && h.broken > 0.65 && lid !== 'spire') say(g.int(1643, 1646), g.pick(['A horse is watered at the font, and a captain who should have known better is heard to laugh.', 'The font is thrown out into the yard, where hens make use of it until the King comes back.']));
  if (lid !== 'none' && raised !== year) say(raised, { lid: 'The font is given a lid and a lock, by order, in case witches should come for the water.', spire: late ? `The font has a new cover of oak, ${feet} feet high. It takes one person to lift it and two to let it down.` : g.pick([`A spire of oak is made to go over the font, ${feet} feet and ${g.int(1, 11)} inches high. It has to be lifted for every child, so it hangs by a weight.`, 'The font has a cover like the top of a tower. The carpenter had wanted to build a tower.']), dome: 'A cover with gilding on it is made for the font, in the new taste. The font, which is a good deal older, says nothing.', none: '' }[lid]);
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** Where the word was preached from, and where it was read. */
function preached(h: History, g: Rng): History {
  const kind = g.pick(['chalice', 'chalice', 'chalice', 'jacobean', 'jacobean', 'jacobean', 'classical', 'classical', 'gothic', 'gothic', 'gothic'] as const), { nave } = h.arms, say = (year: number, see: string, text: string) => h.events.push({ year, see, text });
  const year = { chalice: Math.max(nave.year + 2, g.int(1436, 1529)), jacobean: g.int(1604, 1639), classical: g.int(1676, 1738), gothic: g.int(1856, 1896) }[kind], oak = kind === 'chalice' ? g.chance(0.42) : kind !== 'gothic', side = g.chance(0.68) ? -1 : 1, lot = g.next(), late = g.int(1610, 1638), hours = g.int(2, 5), feet = g.int(3, 9), thrown = g.int(1642, 1645), tale = g.int(0, 2), other = g.int(0, 2), when = g.next();
  const board = kind === 'jacobean' ? (lot < 0.9 ? { style: 'jacobean' as const, year } : undefined) : kind === 'classical' ? (lot < 0.94 ? { style: 'classical' as const, year } : undefined) : kind === 'gothic' ? (lot < 0.35 ? { style: 'gothic' as const, year } : undefined) : lot < 0.3 ? { style: 'jacobean' as const, year: late } : undefined;
  h.pulpit = { kind, year, oak, side, ...(board && { board }) };
  say(year, 'pulpit', { chalice: [`A pulpit is made, ${oak ? 'of oak' : 'of one stone'}, on so thin a stem that the first preacher goes up it on his knees.`, 'The friars draw such crowds that the canons pay for a pulpit of their own. The crowds stay with the friars.', `A merchant leaves money for a pulpit, on condition that he is mentioned from it. He has not been mentioned for ${g.int(4, 5)} hundred years.`],
    jacobean: [`A pulpit is ordered by the King's command, with a board over it to keep the sermon from going up into the vault. The dean says that it would do no harm there.`, `The new pulpit has an hourglass on it. The dean turns it over, and preaches for ${hours} hours.`, 'A joiner makes a pulpit with more arches on it than the nave. He says that his are straighter.'],
    classical: ['A pulpit of walnut, with the sun let into every side of it in limewood. Sermons are said to be warmer.', 'The new pulpit has so great a board over it that nobody will sit on the front bench.', `The pulpit is raised by ${feet} feet, so that the dean can see who is asleep. It is lowered again within the year, at the request of everybody.`],
    gothic: ['A pulpit of five kinds of marble is given in memory of a general. None of the five is the one he asked for.', 'The architect designs a pulpit, and then the preacher\'s hat.', 'The old pulpit goes to a mission in the docks. The new one has saints round it, who face the other way from the preacher.'] }[kind][tale]);
  if (board && board.year !== year) say(board.year, 'pulpit', 'The pulpit is given a board to throw the voice forward. It works so well that the verger asks for it to be taken down.');
  // Most eagles are Victorian. A few are old, and have been in hiding.
  const bird = g.pick(['new', 'new', 'new', 'new', 'old', 'old', 'oak', 'oak', 'pelican', 'desk', 'desk'] as const), made = { new: g.int(1848, 1899), old: g.int(1470, 1519), oak: when < 0.5 ? g.int(1661, 1702) : g.int(1858, 1904), pelican: when < 0.4 ? g.int(1440, 1510) : g.int(1866, 1898), desk: g.int(1385, 1496) }[bird];
  h.lectern = { kind: bird === 'pelican' ? 'pelican' : bird === 'desk' ? 'desk' : 'eagle', metal: bird !== 'oak' && bird !== 'desk', year: made };
  if (bird === 'new') say(made, 'lectern', ['An eagle of brass is given to hold the Bible. The choristers name it, and are beaten, and the name stays.', `An eagle arrives by railway from Birmingham. It is the same as ${g.int(40, 90)} others, and is thought to have a noble and individual expression.`, 'An eagle is given for the Bible. Its feet hold the world, and its back needs polishing every Friday.'][other]);
  if (bird === 'old') { say(made, 'lectern', ['The brass founder is asked for an eagle. He has never seen one, but he has a hen.', 'A great eagle of brass is bought to read from, with three lions to hold it up. The lions look worried.', 'An eagle is cast for the quire, with a slot in its beak for Peter\'s pence. What goes in comes out at the tail.'][other]); if (h.broken > 0.35) { say(thrown, 'lectern', 'The brass eagle is thrown into the fishpond by the canons themselves, so that nobody else can have it.'); say(thrown + g.int(106, 190), 'lectern', 'The fishpond is dredged. The eagle comes up with the title deeds still inside it, and is put back where it was, a little green.'); } }
  if (bird === 'oak') say(made, 'lectern', ['An eagle is carved in oak to hold the Bible, by a ship\'s carpenter who had done several for the sterns of frigates.', 'The old desk having been lost, an eagle is carved from one of the beams of the roof. The roof is mended the year after.', 'A wooden eagle is given by a widow, who says that her husband would have liked it. It looks a good deal like him.'][other]);
  if (bird === 'pelican') say(made, 'lectern', ['The Bible is laid on a pelican that feeds her young with her own blood. Children are moved to tears, and have to be taken out.', 'The chapter orders a pelican of brass, after a vote. The eagle had lost by one.', 'A brass pelican is given for the readings. The chicks are loose, and there used to be four.'][other]);
  if (bird === 'desk') say(made, 'lectern', ['A desk is made with two slopes that turns on its post, so that two can sing from it. They sing different things.', 'The chained books being too heavy to hold, the carpenter makes a desk for them. It is sat on by a visiting abbot, and mended.', 'A new oak desk is made for the great book. Somebody has cut a ship into it by the following Easter.'][other]);
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** A tower was often more than its footings could bear. Few were saved in so handsome a way. */
function propped(h: History, g: Rng): History {
  const has = g.chance(0.3), { style, year } = h.arms.crossing, when = Math.max(g.int(1315, 1350), year + g.int(9, 28)), inches = g.int(4, 11), tale = g.int(0, 2), look = g.int(0, 2); if (!has || style === 'perp' || when > 1420) return h;
  h.scissors = when; const say = (year: number, text: string) => h.events.push({ year, see: 'scissor arches', text });
  say(when - g.int(2, 5), [`The tower is found to have sunk ${inches} inches at one corner. The services are kept short.`, `Cracks are seen in the tower. A candle is stood in one to see whether it moves. It moves.`, 'Something falls out of the tower during the sermon. It is agreed that it was only mortar.'][tale]);
  say(when, ['The master mason props the tower with great arches, each with another on its head. He is asked whether he has done this before, and changes the subject.', 'Arches like scissors are built under the tower to hold its piers apart. The monks think them very ugly, and then notice that they are alive.', 'The tower is saved by three pairs of arches, set tip to tip. The mason explains how they work, and everybody nods.'][look]);
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** Soldiers gave their worn-out flags to the church, where they were left to fall to pieces. */
function laidUp(h: History, g: Rng): History {
  const has = g.chance(0.66), side = g.chance(0.5) ? 1 : -1, number = g.int(26, 97), facing = g.pick(['yellow', 'yellow', 'green', 'buff', 'blue', 'white', 'black'] as const), made = [g.int(1786, 1799), g.int(1807, 1816), g.int(1826, 1844), g.int(1858, 1872), g.int(1881, 1892)], first = g.int(0, 2), n = g.pick([2, 2, 3]), tale = g.int(0, 3), k = g.int(3, 9), again = g.int(0, 2), lag = g.int(17, 26); if (!has) return h;
  const mine = made.slice(first, first + n), old = mine[0] + lag, late = mine[mine.length - 1] + lag + 4, name = `${ordinal(number)} Foot`; h.colours = { side, number, facing, made: mine };
  h.events.push({ year: old, see: 'colours', text: [`The ${name} bring their old colours to be hung in the nave. They were carried in ${k} battles, and have been round the world twice. They arrive in a laundry basket.`, `The colours of the ${name} are laid up in the cathedral. The colonel makes a speech about them until the light goes.`, `Two flags of the ${name} are put up in the aisle. Nobody is to mend them. The holes were expensive.`, `The ${name} leave their colours with the dean. One of them was carried home under somebody\u2019s shirt, and he comes to see it every year.`][tale] },
    { year: late, see: 'colours', text: [`The ${name} lay up another pair of colours beside the first. Moths are seen in the procession.`, `The flags in the aisle are counted for the insurance. It is not agreed how much has to be left for it to be a flag.`, `A piece of flag falls into the font. The regiment asks for it back.`][again] });
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** Stone overhead was the dearest thing in a church, and not everybody got it. */
function roofed(h: History, g: Rng): History {
  const late = [...new Set(ARMS.map((a) => h.arms[a].style))].filter((s): s is 'decorated' | 'perp' => s === 'decorated' || s === 'perp'), lot = g.next(), which = g.next(), lag = g.int(3, 11), blue = g.chance(0.65), paint = g.int(1849, 1879), tale = g.int(0, 2), n = g.int(3, 9); if (!late.length || lot > 0.42) return h;
  const style = late[Math.floor(which * late.length)], arms = ARMS.filter((a) => h.arms[a].style === style), year = Math.max(...arms.map((a) => h.arms[a].year)) + lag, kind = style === 'decorated' ? 'barrel' : 'beams', where = arms.length > 1 ? `${arms.slice(0, -1).map((a) => PLACE[a]).join(', ')} and ${PLACE[arms[arms.length - 1]]}` : PLACE[arms[0]]; h.ceiling = { style, kind, year, ...(kind === 'barrel' && blue && { painted: paint }) };
  const say = (year: number, text: string) => h.events.push({ year, see: 'ceiling', text });
  if (kind === 'barrel') say(year, [`There is no money for a vault over the ${where}, so the carpenters are sent for. They make one of boards, and nobody looks up until it is finished.`, `The masons want ${n + 4} years for a vault over the ${where}. The carpenters want ${n} months. The masons say that it will burn, and are still saying so.`, `The ${where} is given a ceiling of oak, round like the inside of a boat. The man who made it had only ever made boats.`][tale]);
  else say(year, [`The ${where} is ceiled in oak, with an angel at the foot of every beam. Each of them was paid for by somebody, and has that person's chin.`, `Oak beams go up over the ${where}, with angels under them. One has been given a lute with too few strings. The carver says that it is how angels like it.`, `The bishop asks for a vault over the ${where} like the King's. He is shown the price, and then shown a drawing of some beams.`][tale]);
  if (h.ceiling.painted) say(paint, ['The ceiling is painted blue, with gold stars. The dean lies down on the floor to look at it, and has to be helped up.', `An architect paints the ceiling as the sky at night. An astronomer writes to say that there are ${n}00 stars too many.`, 'The boards overhead are found to have been blue once, and are made so again, only more.'][tale]);
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** A family tree in glass. A high altar that is tall would hide the sleeper, without whom it is only a row of kings: then it goes to the Lady chapel. */
function rooted(h: History, g: Rng): History {
  const has = g.chance(0.66), great = g.chance(0.7), tale = g.int(0, 3), n = g.int(3, 9), late = g.int(1848, 1887), lag = g.int(3, 14), again = g.chance(0.3), { quire } = h.arms, room = { east: ['riddels', 'winged', 'mosaic'].includes(h.altar.kind) && h.work.kind !== 'rods' /* which hang before it */, lady: h.lady.east !== 'star' }, where = room.east && (great || !room.lady) ? 'east' : room.lady ? 'lady' : undefined; if (!has || !where) return h;
  const fresh = where === 'lady' ? h.lady.east === 'broken' || again : again, year = fresh ? late : Math.max(1146 + n, where === 'lady' ? h.lady.year + lag : quire.year + lag); h.jesse = { where, year, fresh }; const place = where === 'east' ? 'the great east window' : 'the east window of the Lady Chapel';
  h.events.push({ year, see: 'tree of Jesse', text: (fresh
    ? [`The family tree of Our Lord is put in ${place}, in glass from Birmingham. David is given the nose of the man who paid for him.`, `A firm from London fills ${place} with a tree of Jesse. The dean counts the kings, and finds one too many. It is the founder of the firm.`, `A tree of Jesse is made for ${place}, out of a book. The artist has never seen a vine, and asks to be sent one. He is sent ${n} bottles.`, `The Archdeacon preaches on the new glass in ${place}, and goes through the whole family, one by one. It takes until Advent.`]
    : [`The glaziers fill ${place} with a tree that grows out of a man asleep. A child asks whether it hurts.`, `Jesse and all his descendants go into ${place}. There are ${n} kings more in the Bible than there is room for, and lots are drawn.`, `${where === 'east' ? 'The great east window' : 'The window over Our Lady\u2019s altar'} is glazed with the forefathers of Christ. The monks are asked to sit for them, and there is some feeling about who is to have a crown.`, `A vine is painted in ${place}, with kings for grapes. The cellarer says that it will never bear.`])[tale] });
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** And how people were remembered once it was no longer by asking for prayers: one to three monuments, no two of a kind. */
function lamented(h: History, g: Rng): History {
  const n = g.pick([1, 2, 2, 3]), tale = g.int(0, 3), k = g.int(3, 9), all = (['couple', 'bust', 'mourner'] as const).map((kind) => ({ kind, rank: g.next(), year: { couple: g.int(1598, 1639), bust: g.int(1712, 1774), mourner: g.int(1784, 1831) }[kind] }));
  h.monuments = all.sort((a, b) => a.rank - b.rank).slice(0, n).map(({ kind, year }) => ({ kind, year })).sort((a, b) => a.year - b.year);
  for (const { kind, year } of h.monuments) h.events.push({ year, see: { couple: 'kneeling couple', bust: 'bust', mourner: 'mourner' }[kind], text: {
    couple: ['An alderman has himself and his wife carved on their knees, face to face. Those who knew them say that it is the longest they ever went without a word.', `A monument is ordered from Southwark for a man who is still alive. He comes to look at it every Sunday for ${k + 8} years, and has the nose done again.`, 'A widow sets up a monument to her husband, with herself on the other side of the desk. She leaves a space for the date, and then marries twice more.', 'A merchant and his wife are put up in alabaster, in the ruffs of ten years before. She had said that they would date.'],
    bust: [`A doctor is remembered by a bust in the dress of ancient Rome. He had been there once, for ${k} days, and was ill.`, 'The bust of a canon is unveiled. His sister says that it is very like, and that nobody need have gone so far.', `A sculptor is paid ${k}0 guineas for a bust. He is asked about the cloak, and says that buttons are for the living.`, 'A judge leaves money for an obelisk with his head before it, and the words to go under it, and a list of people who are to be sent to read them.'],
    mourner: ['A lady in marble is put up to weep for a banker. No member of the family can say who she is.', `The heirs of a captain choose an urn with a woman leaning on it, out of a book. It is number ${k + 20}. There is another like it at Chichester.`, 'A monument is put up with a lady weeping at an urn. The urn is empty. The captain is in the sea off Lisbon.', `A mourning figure comes from London by canal, and is ${k} weeks on the way. By then the widow is engaged.`],
  }[kind][tale] });
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** What became of the shrine after 1538, when every one of them was robbed, and nearly every one broken up. */
function enshrined(h: History, g: Rng): History {
  const kind = g.pick(['marble', 'marble', 'marble', 'table', 'table', 'holes', 'holes', 'tiers', 'tiers', 'gone', 'gone'] as const), made = { marble: g.int(1296, 1346), table: g.int(1268, 1302), holes: g.int(1198, 1246), tiers: g.int(1252, 1282), gone: g.int(1196, 1320) }[kind], ready = h.events[0].year + 20, lot = g.next(), tale = g.int(0, 1), n = g.int(3, 9), later = g.int(1858, 1889), cloth = g.int(1926, 1994), gilt = g.int(1872, 1934), candle = g.int(1921, 1978);
  if (h.work.kind === 'rods') return h; const year = Math.max(ready, made), say = (year: number, text: string) => h.events.push({ year, see: 'shrine', text }), saint = `St ${h.saint}`;
  const top: ShrineTop = kind === 'marble' ? (lot < 0.6 ? 'pall' : lot < 0.85 ? 'coffer' : 'bare') : kind === 'table' ? (lot < 0.45 ? 'coffer' : 'bare') : 'bare'; h.shrine = { kind, year, top };
  say(year, { marble: [`The bones of ${saint} are moved into a shrine of polished marble, behind the high altar. Eight canons carry them, and all eight afterwards say that they had the heavy end.`, `A shrine is made for ${saint}, higher than a man can reach. This is to stop people taking some of ${saint} home.`], table: [`${saint} is given a new tomb, with room underneath for pilgrims to lie in. Some of them snore.`, `${saint} is moved into a tomb like a table, with knights weeping round it. They were carved by somebody who had seen knights, but not weeping.`],
    holes: [`The shrine of ${saint} is made with three holes in each side, so that people can put in whatever hurts. In ${year + n} a man puts in his head, and is there until Tuesday.`, `${saint} gets a tomb with holes in it, for the sick to reach through. The sacrist asks that they take out again whatever they have put in.`], tiers: [`A shrine is made for ${saint} by a man from Rome, with coloured glass and twisted columns. The masons walk round it, and say that it will never last.`, `Work on the shrine of ${saint} is finished. It has steps worn ready into it, so that nobody need wait.`], gone: [`The bones of ${saint} are put in a golden shrine behind the high altar. It can be seen from the west door when the sun is on it, and the sacrist charges for the sun.`, `${saint} is moved to a shrine of gold behind the high altar. Two watchmen sleep beside it every night, and a dog who does not.`] }[kind][tale]);
  if (kind === 'marble') say(later, [`A wall is taken down by the north door, and ${n}00 pieces of carved marble come out of it. They are the shrine of ${saint}. The clerk of works puts them together in his evenings, and has one left over.`, `The shrine of ${saint} is found, in ${n}00 pieces, holding up a cupboard. It takes the clerk of works ${n + 2} winters to put it together again.`][tale]);
  if (kind === 'table') say(1539, `The King\u2019s men take the gold from the shrine of ${saint}. Of what is left, the dean says that it is a table. They write down that it is a table.`);
  if (kind === 'holes') say(1539, `What was under the gold of ${saint}\u2019s shrine is so plain that it is taken for a cupboard, and left.`);
  if (kind === 'tiers') say(1557, `Under Queen Mary the shrine of ${saint} is put together again. There is not enough stone, so the top is made of wood, in the new Italian manner. A year later there is another queen. Nobody has been told to take it down.`);
  if (kind === 'gone') say(candle, `A candle is lit on the floor where the shrine of ${saint} was. It has burned ever since, though the verger says that it is not the same candle.`);
  if (top === 'pall') say(cloth, 'The top of the shrine is given a cloth, with gold thread. Fourteen ladies work on it for two years, and two of them still speak.');
  if (top === 'coffer') say(Math.max(gilt, later + 2), `A gilded chest is made for the top of the shrine, like a small church. A bone is found to put in it. The doctor says that it is certainly somebody\u2019s.`);
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** The same history for a church whose altar stands against its east wall, with no room for a shrine behind it. */
export const unshrined = ({ shrine: _, ...h }: History): History => ({ ...h, events: h.events.filter((e) => e.see !== 'shrine') });
/** Who looks down from between the arches. */
function watched(h: History, g: Rng): History {
  const n = g.int(3, 8), tale = g.int(0, 4); h.events.push({ year: h.arms.nave.year + 1, see: 'carved head', text: ['The masons are told to put kings and bishops between the arches. They do the kings first, and after that they do each other.', `One of the heads in the nave is of the cellarer. He asks for ${n} years which one it is, and nobody will say.`, 'The dean goes up the scaffold to see the new heads, and comes down again without a word. By then it is too late to change them.', 'A mason has the toothache while the nave is building. He is up there still.', `The heads between the arches are paid for at ${n} pence each, and a penny more for anybody with a beard.`][tale] });
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** How they knew what time it was. The oldest clocks that still go in English cathedrals are of the fourteenth century. */
function timed(h: History, g: Rng): History {
  const kind = g.pick(['planets', 'planets', 'planets', 'stars', 'stars', 'georgian', 'georgian', 'gothic', 'gothic', undefined, undefined, undefined, undefined] as const), ready = h.arms.crossing.year + 2, tale = g.int(0, 2), n = g.int(3, 9), when = { planets: g.int(Math.max(ready, 1376), Math.max(1484, ready + 9)), stars: g.int(Math.max(ready, 1386), Math.max(1424, ready + 9)), georgian: g.int(1704, 1788), gothic: g.int(1858, 1893) }, more = g.int(1740, 1772), second = g.chance(0.75);
  if (!kind) return h; const year = when[kind], say = (year: number, text: string) => h.events.push({ year, see: 'clock', text });
  h.clock = { kind, year, ...(kind === 'planets' && second && { minutes: more }) };
  say(year, { planets: ['A clock is set up that shows the sun and the moon going round the earth. It goes on doing so, whatever anybody may have proved since.', `A monk makes a clock with the moon on it. It takes him ${n + 11} years, and is ${n} minutes slow.`, 'The sacrist buys a clock that gives the age of the moon. He is asked what it is for, and says that it is for knowing the age of the moon.'],
    stars: ['A clock is made with all the hours of the day on it, and the stars, and the moon. The bell-ringers go on ringing when they feel like it.', `A clock comes from Flanders in ${n + 20} boxes, with a man to put it together. He marries here.`, 'The prior has a clock put up with four and twenty hours on it. He is told that twelve would do, and says that it depends how early one gets up.'],
    georgian: ['A plain clock with two hands is bought, so that sermons can be seen to end.', `The chapter orders a clock from London, and pays for it ${n} years later, when the maker's widow comes and stands under it.`, 'A new clock is put up, with a black face. It is the first in the building to agree with the one in the market, and the dean has words with the market.'],
    gothic: ['The architect designs a clock such as the Middle Ages would have had, if they had had it from him.', `A clock is given in memory of a stationmaster. It is right to ${n} seconds a week, as he was.`, 'A clock in the medieval taste is put up by subscription. The works are from Clerkenwell, and the angels from a catalogue.'] }[kind][tale]);
  if (h.clock.minutes) say(more, 'The old clock is given a second dial, for the minutes. Until then there had been no demand for them.');
  if (year < 1700 && tale === 1) say(1752, 'Eleven days are taken out of September by Act of Parliament. Nobody has told the moon on the clock, and the verger has to turn her by hand.'); h.events.sort((a, b) => a.year - b.year); return h;
}
/** And what the clergy walked on. A pavement older than the walls round it would not have survived their building. */
function paved(h: History, g: Rng): History {
  const ready = h.arms.quire.year + 3, lots: [History['pavement']['kind'], number][] = [['plain', 1.6], ['encaustic', 3.2], ['revived', 1.8], ...(ready < 1288 ? [['cosmati', 4.4] as [History['pavement']['kind'], number]] : []), ...(ready < 1400 ? [['inlaid', 3] as [History['pavement']['kind'], number]] : [])];
  let left = g.range(0, lots.reduce((n, [, w]) => n + w, 0)); const kind = lots.find(([, w]) => (left -= w) < 0)?.[0] ?? 'plain', say = (year: number, text: string) => h.events.push({ year, see: 'pavement', text });
  const year = { plain: 0, cosmati: g.int(Math.max(ready, 1264), 1295), inlaid: g.int(Math.max(ready, 1248), Math.max(1352, ready + 12)), encaustic: g.int(1846, 1889), revived: g.int(1866, 1884) }[kind], loads = g.int(6, 19), tale = g.int(0, 2), later = g.chance(0.6), when = g.int(1648, 1710), what = g.int(0, 1), crates = g.int(90, 340);
  h.pavement = { kind, year }; if (kind === 'plain') return h;
  say(year, {
    cosmati: [`The bishop comes home from Rome with ${loads} cartloads of broken marble and a man who knows what to do with it. The quire is shut for two years.`, `A Roman called Odoricus lays a floor before the high altar, of purple and green stone in circles. He says that it shows how long the world will last. It is not the sort of thing one likes to ask twice.`, `The quire is paved with small pieces of old columns from Rome. The bishop knows which temple each of them came from, and tells people.`],
    inlaid: [`The quire is laid with tiles of red clay, with patterns of white let into them. ${h.saint === 'Osyth' ? 'A dog' : 'A cat'} had walked over one before it was fired, and it was used all the same.`, 'A tiler sets up his kiln in the close, and paves the quire. The dean complains of the smoke for a year, and of the pattern for longer.', 'New tiles are laid from the stalls to the altar. The tiler had eight stamps, and lost his temper with anyone who asked for a ninth.'],
    encaustic: [`The quire is paved with patterned tiles from Stoke, in ${crates} crates. They are guaranteed for a hundred years, by a man who is seventy.`, 'A manufacturer gives tiles for the quire, in six colours, and a book to choose the border from. The chapter chooses all of them.', 'The old flags of the quire are taken up, and bright tiles put down. An antiquary weeps, and is asked to do it in the nave, where there is less to match.'],
    revived: ['The architect gives the quire a floor like those he had seen in Rome, but level.', 'Marble in circles is laid in the quire, after the Roman manner. The pieces were cut by steam, and all fit, which is how one can tell.', 'The quire is given a pavement of small marbles. The architect asks for porphyry, is shown the price, and finds that he had meant something else.'],
  }[kind][tale]);
  if (year < 1600 && later) say(when, kind === 'cosmati' ? ['A gentleman on his travels puts a piece of the quire floor in his pocket, and writes of it in his journal as a kindness.', 'The pieces missing from the quire floor are made good with mortar. Some had been found to fit backgammon.'][what] : ['The best of the quire tiles are laid again where people look, and the worst where they kneel.', 'Carpet is laid over the tiles in the quire, to be decent. It is forgotten what is under it for ninety years.'][what]);
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** The Victorians could not look at plain glass without thinking of somebody to remember. */
function glazed(h: History, g: Rng): History {
  const say = (year: number, see: string, text: string) => h.events.push({ year, see, text }), { arms, broken } = h, lives = shuffled(g, ['a colonel who died of fever in the Crimea', 'a canon who kept bees', 'the inventor of a valve', 'two sisters who taught half the town to read', 'a brewer, by his widow, who chose the saints', 'a dean, by people who had disagreed with him', 'an engineer who had brought the railway within a mile']);
  const made = (y0: number, y1: number): NewGlass => ({ kind: g.chance(0.5) ? 'stories' : 'saints', year: g.int(y0, y1) });
  if (g.chance(0.84)) {
    const arm: Arm = g.chance(0.66) ? 'nave' : 'quire', first = made(1847, 1868); h.glass.lower[arm] = first;
    say(first.year, arm === 'nave' ? 'victorian window' : 'quire', g.pick([`A window in the ${arm} is filled in memory of ${lives[0]}. Others ask for the same, and by ${first.year + g.int(9, 20)} the firm in Birmingham knows the measurements by heart.`, `New glass for the ${arm}, ${first.kind === 'saints' ? 'with saints in rich colours and their names underneath' : 'with stories in round frames, after the oldest windows in Canterbury'}. The first is for ${lives[0]}.`, `Coloured glass is put in windows of the ${arm}, one family at a time. The first is for ${lives[0]}, and the second is a little larger.`]));
    const next = (['quire', 'nave', 'crossing'] as Arm[]).filter((a) => a !== arm && arms[a] !== arms[arm])[g.int(0, 1)]; if (g.chance(0.4)) { const more = made(1866, 1893); more.kind = first.kind === 'saints' ? 'stories' : 'saints'; h.glass.lower[next] = more; say(more.year, next === 'nave' ? 'victorian window' : next, `Another firm, from Camden Town, is asked for windows in the ${next === 'crossing' ? 'transepts' : next}, for ${lives[1]}. They are not to look like the others, and do not.`); }
  }
  if (g.chance(0.22 + 0.25 * broken)) { h.glass.west = made(1858, 1889); say(h.glass.west.year, 'west window', g.pick([`The great west window is made again, for ${lives[2]}. It takes ${g.int(3, 6)} years and faces the sunset, which the glazier had not been told.`, `New glass for the west window, paid for by ${g.int(212, 960)} people, whose names are in a book in the library.`])); }
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** The saint of the place has a window too, though little is known of most of them. */
function remembered(h: History, g: Rng): History {
  const fresh = g.chance(0.3), { saint } = h, year = fresh ? g.int(1849, 1897) : h.arms.quire.year + g.int(3, 30); h.legend = { year, fresh };
  h.events.push({ year, see: 'saint\u2019s window', text: g.pick(fresh ? [`A window in the quire tells the life of St ${saint}, out of a book by the dean. Where nothing was known, he has asked his sister.`, `The life and miracles of St ${saint} are put in a window, in fresh colours. The firm in Birmingham has most of the figures in stock.`, `St ${saint} gets a window in the quire. A letter in the newspaper asks which of it is true, and is answered by another.`] : [`A window by the quire tells the life of St ${saint}, and what happened to those who asked for help. The sick are brought to look at it.`, `The glaziers put St ${saint} in a window of the quire, healing everybody. The monk who keeps the shrine has given them a list.`, `The miracles of St ${saint} are set out in glass, where pilgrims queue. The offerings go up by a third.`]) });
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** Paintings on the walls, all of them hidden under limewash and found again. Piers were painted only where they are broad and round. */
function frescoed(h: History, g: Rng): History {
  const say = (year: number, see: string | undefined, text: string) => h.events.push({ year, text, ...(see && { see }) }), { style, year: built } = h.arms.nave, side = g.chance(0.5) ? 1 : -1, where = (s: number) => (s > 0 ? 'south' : 'north');
  const put = (kind: Painted['kind'], s: 1 | -1, year: number, who: Saint[] = []) => { const q = { kind, side: s, year: Math.max(year, built + g.int(3, 20)), found: g.int(1842, 1931), lost: g.range(0.2, 0.75), who }; h.murals.push(q); return q; };
  if (g.chance(0.5)) { const q = put('giant', side, g.int(1290, 1440)); say(q.year, 'christopher', g.pick([`St Christopher is painted at the end of the ${where(side)} aisle, as large as the wall allows. Whoever sees him will not die that day, which brings people in.`, `A painter spends a summer on St Christopher, in the ${where(side)} aisle. He is paid by the yard.`])); say(q.found, 'christopher', g.pick(['A workman scraping off limewash finds an eye, looking at him. The rest of St Christopher takes a year to uncover.', 'Limewash falls off the west wall in a wet winter, and there is a fish under it. Behind the fish is St Christopher.'])); }
  if (g.chance(0.45)) { const q = put('passion', -side as 1 | -1, g.int(1225, 1330)); say(q.year, 'passion', `The Passion is painted at the end of the ${where(-side)} aisle, in six scenes, for those who cannot read. ${g.pick(['Those who can are seen to look at it too.', 'The painter has never seen a Roman, and says so.', 'It costs less than a window.'])}`); say(q.found, 'passion', g.pick(['Six painted scenes come to light under eleven coats of limewash. The dean has them varnished, which is later regretted, and later still taken off.', `The limewash at the west end is taken off with bone knives and bread. ${g.int(3, 5)} hundredweight of it is carried out.`])); }
  if (style === 'norman' && g.chance(0.66)) { const q = put('piers', g.chance(0.6) ? -1 : 1, g.int(1180, 1290), shuffled(g, ['Virgin', 'Catherine', 'Edward', 'Edmund', 'Peter', 'Paul'] as Saint[]).slice(0, 3)); say(q.year, 'painted pier', `The ${where(q.side)} piers of the nave are painted, each with the Crucifixion and a saint below it, and an altar is set before every one. ${g.pick(['Six masses can be said at once, and are.', 'On feast days nobody can hear which is which.'])}`); say(q.found, 'painted pier', 'Paintings are found on the piers of the nave, when a verger leans a ladder against one and takes off a piece of the limewash.'); }
  if (h.murals.length && !h.events.some((e) => e.text.startsWith('The walls are limewashed'))) say(1548, undefined, 'The walls are limewashed, over paintings that nobody thinks to record.');
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** Those who could pay for it lie under a small building of their own. */
function sheltered(h: History, g: Rng): History {
  const ready = h.arms.nave.year + 3, span = { gables: [1255, 1290], gable: [1300, 1352], cage: [1405, 1512] } as const, fit = (['gables', 'gable', 'cage'] as const).filter((k) => ready < span[k][1] - 6), kinds = shuffled(g, fit.length ? fit : (['cage'] as const)).slice(0, g.chance(0.45) ? 2 : 1);
  h.grand = kinds.map((kind) => { const low = Math.max(span[kind][0], ready); return { kind, year: g.int(low, Math.max(span[kind][1], low + 9)) }; }).sort((a, b) => a.year - b.year);
  for (const { kind, year } of h.grand) h.events.push({ year, see: 'canopied tomb', text: {
    gables: g.pick(['A bishop is buried in the nave, in a little house of stone with gables and a roof. People ask whether it is a shrine, and nobody says that it is not.', 'The bishop\u2019s tomb is finished, with marble shafts and a stone roof. He has been dead for two years, and has waited in a side chapel.']),
    gable: g.pick(['A canopy goes up over a tomb in the nave, with a gable on every side. The mason has counted the leaves on it, and charges for each.', 'The family asks for a canopy no taller than the one at the next abbey. It is taller by a hand.']),
    cage: g.pick(['A tomb in the nave is given a stone cage, with fans inside and a fringe of small canopies. The money was meant for the roof.', 'Masons spend three years on a canopy over one tomb. It has more vaulting in it, by weight, than the cloister.']) }[kind] });
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** Masses for one soul, every day for ever, which was about ninety years. */
function endowed(h: History, g: Rng): History {
  if (!g.chance(0.8)) return h;
  const low = Math.max(1385, h.arms.crossing.year + 4), year = g.int(low, Math.max(1522, low + 6)), lot = g.chance(0.5) ? 1 : -1, side = h.work.kind === 'tree' ? 1 : lot /* the tree fills the north transept */, shut = 1548, restored = g.int(1868, 1934), fresh = g.chance(0.6), say = (year: number, text: string) => h.events.push({ year, see: 'chantry chapel', text });
  h.chantry = { side, year, rich: g.chance(0.45), restored, saints: fresh ? shuffled(g, ['Andrew', 'John', 'Catherine', 'Barbara', 'Mary', 'Helena', 'Edmund', 'Edward', 'Peter', 'Paul'] as Saint[]).slice(0, 5) : [] };
  const where = side > 0 ? 'south' : 'north', years = shut - year;
  say(year, g.pick([`A bishop leaves money for two priests to sing for his soul every day, for ever, and for a stone room in the ${where} transept to do it in.`, `A stone chapel the size of a cart is built in the ${where} transept. The bishop who pays for it lies in the wall, where he can hear.`, `The bishop has his own chapel built in the ${where} transept, and is seen to lie down in it, to try the length.`]));
  say(shut, `Chantries are forbidden. The priests have sung for the bishop every day for ${years} years, and stop on a ${g.pick(['Tuesday', 'Thursday', 'Saturday'])}. ${g.pick(['Their chapel is found to be the right size for brooms.', 'Coal is kept in the chapel.', 'The schoolmaster asks for the chapel, for his canes and his coat.'])}`);
  say(restored, `The chapel in the ${where} transept is cleared out, and has an altar again. ${fresh ? g.pick(['Five new saints are carved for it.', 'The five saints over it are new, and look it.']) : g.pick(['What is left of the saints over it is left as it is.', 'Nobody can say who the broken figures were, so they stay.'])}`);
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** What can be read in the stone. */
function marked(h: History, g: Rng): History {
  const say = (year: number, see: string, text: string) => h.events.push({ year, see, text }), { nave, crossing, quire } = h.arms, side = () => (g.chance(0.5) ? 1 : -1) as 1 | -1, t = h.traces, word = (s: 1 | -1) => (s > 0 ? 'south' : 'north');
  // A fire that the history knows of already, if what it came near is still there.
  const great = h.events.find((e) => /^Fire takes the quire|^A plumber/.test(e.text) && e.year > crossing.year && e.year < quire.year);
  if (great) { t.fire = { where: 'arch', side: 1, along: 0, year: great.year }; great.see = 'burned stone'; great.text += ' The great piers before it turn pink with the heat, and stay so.'; }
  else if (g.chance(0.45)) {
    const where = g.chance(0.6) ? 'aisle' : 'transept', s = where === 'transept' && h.chantry ? (-h.chantry.side as 1 | -1) : side(), from = (where === 'aisle' ? nave : crossing).year + 20, war = h.broken > 0.5 && from < 1600 && g.chance(0.5), low = where === 'transept' && s > 0 ? Math.max(from, h.chapter.year + 10) : from /* the door to the chapter house is as pink as the rest */, year = war ? g.int(1643, 1646) : g.int(low, Math.max(low + 30, 1620)), place = `${word(s)} ${where}`;
    t.fire = { where, side: s, along: g.next(), year };
    say(year, 'burned stone', war ? g.pick([`Soldiers light a fire in the ${place}, to cook a sheep. The stone is pink there still, and the sheep was the dean\u2019s.`, `Prisoners are kept in the ${place} for a winter, and burn what there is. Some of it was the choir stalls, and the wall behind is pink to this day.`])
      : g.pick([`A candle is left burning in the ${place}, among the hangings. The stone there turns pink, and nobody will say whose candle it was.`, `Straw in the ${place} takes fire on the eve of a feast. The walls stand, but have blushed ever since.`, `Plumbers let hot lead fall into the ${place}, where the old benches are stacked. The stone goes the colour of ham.`]));
  }
  // The nave took longest, and money was the first thing to run out.
  const before = Math.max(crossing.year < nave.year ? crossing.year : 0, ...h.events.filter((e) => e.year < nave.year && /nave/i.test(e.text)).map((e) => e.year)), spare = nave.year - before;
  if (spare > 11 && g.chance(0.6)) {
    const stopped = before + g.int(3, Math.floor(spare * 0.45)), year = nave.year - g.int(2, 4), n = year - stopped; t.join = { stopped, year, along: g.next(), stone: g.int(0, 2) };
    say(stopped, 'join', g.pick(['Money runs out with half of the nave built. The west end is a wall of planks.', 'The quarry and the bishop fall out over a bill. Work on the nave stops in the middle of a bay.', 'The masons are sent for to build a castle, and go, leaving their ladders. Half of the nave is standing.']));
    say(year, 'join', `After ${n} years the nave is taken up again, in stone from another quarry. The mason is told that nobody will see the join.`);
  }
  if (g.chance(0.6)) {
    const s = side(), low = Math.max(quire.year + 15, 1290), year = g.int(low, Math.max(low + 20, 1690)); t.door = { side: s, along: g.next(), year };
    say(year, 'walled-up door', g.pick([`A door in the ${word(s)} aisle of the quire is walled up, because of the draught.`, `The ${word(s)} door of the quire is walled up, with eight loads of stone and, it is said, a cat.`, `The monks\u2019 door by the quire is walled up. It was used for going out at night, and then for coming back.`, `A door is walled up on the ${word(s)} side of the quire. By the time anyone asks where it led, nobody knows.`].filter((q) => year < 1538 || !q.startsWith('The monks'))));
  }
  t.marks = { side: side(), along: g.next(), seed: g.int(1, 900) };
  if (quire.style !== 'perp') say(quire.year - 1, 'mason marks', g.pick(['The masons are paid by the stone, and each cuts his own mark on what he has squared. One of them cuts it on other people\u2019s.', 'Every mason signs his stones with a few strokes of the chisel, for the clerk to count on Saturday. The clerk cannot tell two of them apart.', 'A mason who signs with an arrow is found to have been paid for stones that were already there.']));
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** Brasses in the floor. They were worth something as metal, and most were sold when nobody prayed for the dead any more. */
function engraved(h: History, g: Rng): History {
  const say = (year: number, see: string | undefined, text: string) => h.events.push({ year, text, ...(see && { see }) }), ready = h.arms.nave.year + 4, span = { knight: [1345, 1412], lady: [1340, 1470], bishop: [1325, 1525] } as const, grim = 0.25 + 0.6 * h.broken;
  for (let i = 0, n = g.int(2, 4); i < n; i++) { const who = g.pick((['knight', 'lady', 'bishop'] as const).filter((q) => q === 'bishop' || (ready < span[q][1] - 8 && h.brasses[i - 1]?.who !== q))), [a, b] = span[who], low = Math.max(a, ready); h.brasses.push({ who, year: g.int(low, Math.max(b, low + 12)), stolen: g.chance(grim) ? (g.chance(0.5) ? 2 : 1) : 0 }); }
  h.brasses.sort((a, b) => a.stolen - b.stolen); if (h.brasses[0].stolen > 1) h.brasses[0].stolen = 1;
  const [first] = h.brasses, them = { knight: 'A knight', lady: 'A lady', bishop: 'A bishop' }[first.who], taken = h.brasses.filter((q) => q.stolen).length, shillings = g.int(9, 48), rubbed = g.int(1841, 1878);
  say(first.year, 'brass', g.pick([`${them} is laid under a slab of Purbeck marble, with a likeness in brass. It comes from a workshop in London, where nobody had asked what the face was like.`, `${them} is buried in the nave, under brass. The price includes the canopy, and the prayers are extra.`, `The first of the brasses is laid in the floor. ${them}, engraved in London, comes down by cart between two mattresses.`]));
  if (taken) say(g.int(1644, 1651), 'brass', g.pick([`Brass is taken up from the floor and sold by weight. It fetches ${shillings} shillings, and part of it is later a kettle.`, `A tinker is let in with a crowbar, and pays ${shillings} shillings for what he can lift. What he cannot is still there.`]));
  if (g.chance(0.5)) say(rubbed, 'brass', g.pick(['A curate is found on his knees in the nave, and is asked whether he is unwell. He is rubbing the brasses with cobbler\u2019s wax, and soon others are too.', 'Visitors who wish to rub the brasses are to ask the verger for a mat, which will be sixpence.']));
  h.events.sort((a, b) => a.year - b.year); return h;
}
/** Round windows. A transept may have been given one when it was built, or later, and the Victorians liked them too. */
function rounded(h: History, g: Rng): History {
  const { style, year: built } = h.arms.crossing, both = g.chance(0.45), first: Side = g.chance(0.6) ? 'south' : 'north', other: Side = first === 'south' ? 'north' : 'south', works = h.events.find((e) => e.text.startsWith('The architect'))?.year;
  const put = (side: Side, kind: Rose['kind'], year: number, text: string) => {
    const glass = year > 1800 ? 'new' : g.chance(0.15 + h.broken * 0.75) ? 'broken' : 'old'; h.roses[side] = { kind, year, glass };
    h.events.push({ year, see: `${side} rose`, text }); if (glass === 'broken') h.events.push({ year: g.int(1661, 1690), see: `${side} rose`, text: `The glass of the ${side} rose is put back by someone who had never seen it whole.` });
  };
  const old = () => g.pick(['wheel', 'wheel', 'eye'] as const), late = () => g.pick(['petals', 'leaves'] as const);
  if (style === 'perp') { if (works && g.chance(0.35)) put(first, g.pick(['petals', 'wheel']), works + g.int(1, 9), `A rose window for the ${first} transept, after one the architect had sketched in France.`); }
  else if (g.chance(0.48)) { // about half the great churches have one
    const early = style !== 'decorated', year = early ? Math.max(built, g.int(1150, 1172)) : built;
    put(first, style === 'norman' ? 'wheel' : early ? old() : late(), year, g.pick([`A round window is set in the gable of the ${first} transept. People come from other towns to look at it.`, `The ${first} transept is given a round window, as wide as the wall will bear.`, `The mason of the ${first} transept draws a circle eleven paces wide, and asks for glass.`]));
    if (both) { const again = early && year < 1300 && g.chance(0.6), then = again ? g.int(1312, 1347) : year; put(other, again || !early ? late() : style === 'norman' ? 'wheel' : old(), then, again ? `The ${other} transept, not to be outdone, has its gable opened up for a rose of its own.` : `The ${other} transept has a round window to match.`); }
  }
  h.events.sort((a, b) => a.year - b.year);
  return h;
}
function tell(g: Rng): History {
  const saint = g.pick(SAINTS), events: Happening[] = [], lag = g.int(-8, 10), bishops = [...BISHOPS], towns = [...TOWNS];
  const say = (year: number, text: string, see?: string) => { events.push({ year, text, see }); }, take = (list: string[]) => list.splice(g.int(0, list.length - 1), 1)[0], bishop = () => `Bishop ${take(bishops)} ${take(towns)}`;
  // Built from the east, since the altar was wanted first.
  const old = g.chance(0.78), founded = old ? g.int(1079, 1132) : g.int(1178, 1212), quire = founded + g.int(8, 18), crossing = quire + g.int(8, 20), nave = crossing + g.int(14, 44);
  const arms = {} as History['arms'], raise = (arm: Arm, year: number) => { const was = arms[arm]?.style; arms[arm] = { year, style: styleAt(year, lag) }; return was !== arms[arm].style; };
  raise('quire', quire); raise('crossing', crossing); raise('nave', nave);
  say(founded, `${bishop()} begins a ${old ? 'Norman' : 'new'} church over the grave of St ${saint}, starting at the east end.`);
  if (arms.nave.style !== arms.quire.style) say(nave, `The nave is finished at last, in a style the founder never saw: ${LOOK[arms.nave.style]}.`); else say(nave, `The nave is finished: ${LOOK[arms.nave.style]}.`);

  // Then the trouble, and the money. Each is dated first and applied in order, so that a later one can undo an earlier.
  type Turn = { year: number; go: () => void };
  const turns: Turn[] = [], rebuild = (arm: Arm, from: number, why: string) => { const year = from + g.int(6, 22), fresh = raise(arm, year); say(from, why); say(year, `The ${PLACE[arm]} ${arm === 'crossing' ? 'stand' : 'stands'} again${fresh ? `, now ${NAMES[arms[arm].style]}: ${LOOK[arms[arm].style]}` : ', much as before'}.`, arm); };
  const chances: [number, () => Turn][] = [
    [old ? 0.4 : 0.1, () => { const year = g.int(1180, 1290); return { year, go: () => rebuild('quire', year, g.pick(['Fire takes the quire roof, and the stone under it cracks.', 'An earthquake. The quire vault comes down in the night.', 'A plumber leaves a brazier in the roof. The quire burns for two days.'])) }; }],
    [0.32, () => { const year = g.int(1235, 1335); return { year, go: () => rebuild('quire', year, `Miracles at the tomb of St ${saint}. Pilgrims pay for a grander quire.`) }; }],
    [0.45, () => { const year = g.int(1215, 1410); return { year, go: () => rebuild('crossing', year, g.pick(['The tower falls, on a night without wind.', 'The tower, never happy on its footings, falls into the crossing.'])) }; }],
    [0.24, () => { const year = g.int(1262, 1330); return { year, go: () => rebuild('nave', year, `The nave, ${g.pick(['cracked by its own weight', 'damp and out of fashion', 'too dark to read in'])}, is taken down bay by bay.`) }; }],
    [0.28, () => { const year = g.int(1362, 1470); return { year, go: () => rebuild('nave', year, `${bishop()}, finding the nave gloomy, has it taken down to the walls.`) }; }],
    [0.25, () => { const year = g.int(1345, 1470); return { year, go: () => rebuild('quire', year, `${bishop()} leaves his wool money to the quire, on condition that it is noticed.`) }; }],
  ];
  for (const [p, make] of chances) if (g.chance(p)) turns.push(make());
  for (const t of turns.sort((a, b) => a.year - b.year)) t.go();
  if (g.chance(0.6)) say(1349, 'The Great Pestilence. Half the clergy die, and no mason works here for ten years.');
  const reform = g.range(0.1, 1), war = g.chance(0.6) ? g.range(0.3, 1) : 0, broken = Math.max(reform * 0.6, war);
  say(1538, `The shrine of St ${saint} is broken up, and ${g.int(11, 26)} cartloads leave for London.`);
  if (reform > 0.5) say(1548, 'The walls are limewashed, over paintings that nobody thinks to record.');
  if (war) say(g.int(1642, 1646), war > 0.65 ? 'Soldiers stable horses in the nave and shoot at the glass.' : 'Soldiers pass through, and break what they can reach.');
  if (broken > 0.45) say(g.int(1661, 1668), 'Broken glass is gathered up and set back in the windows, in no order at all.', 'window');
  say(g.int(1690, 1730), 'The best families begin to bury their dead indoors, and to say so at length.', 'tablet');
  const scraped = g.chance(0.6), tiled = g.chance(0.45), restored = g.int(1846, 1884);
  if (scraped || tiled) say(restored, `The architect${scraped ? ' scrapes the walls' : ''}${scraped && tiled ? ' and' : ''}${tiled ? ' relays the floor in marble' : ''}, and calls it a restoration.`, tiled ? 'floor' : undefined);
  // The new window went in where old glass was lost, so it depends on there having been a loss.
  const bombed = g.chance(0.4), window = bombed || g.chance(0.35) ? g.int(1958, 1998) : undefined;
  if (bombed) say(1942, 'A stick of bombs falls across the close. The church stands, but loses a window.');
  if (window) say(window, bombed ? 'The gap is filled with a window of weather coming in over the sea.' : 'A new window is given in memory of a sailor: weather coming in over the sea.', 'new window');
  events.sort((a, b) => a.year - b.year);
  return { saint, events, arms, broken, window, work: { kind: 'water', year: 0 }, scraped, tiled, roses: {}, murals: [], monuments: [], brasses: [], grand: [], traces: { marks: { side: 1, along: 0, seed: 1 } }, glass: { lower: {} }, legend: { year: 0, fresh: false }, screen: { style: 'perp', year: 0 }, stalls: { style: 'perp', year: 0 }, altar: { kind: 'niches', style: 'perp', year: 0, spared: [] }, organ: { style: 'gothic', year: 0, place: 'screen' }, stations: { artist: 'stone', year: 0 }, chapter: { style: 'decorated', year: 0, pier: true, sides: 8, oak: false }, cloister: { style: 'perp', year: 0, fan: false, garth: 'cross' }, lady: { style: 'perp', year: 0, glass: 'clear', east: 'old', figure: { kind: 'broken', year: 0 }, side: 1 }, throne: { seat: 'oak', year: 0, over: 'spire', raised: 0 }, font: { kind: 'perp', year: 0, lid: 'none', raised: 0, west: true }, pulpit: { kind: 'jacobean', year: 0, oak: true, side: -1 }, lectern: { kind: 'eagle', metal: true, year: 0 }, pavement: { kind: 'plain', year: 0 } }; // these come last: see `screened` and the others after it
}
