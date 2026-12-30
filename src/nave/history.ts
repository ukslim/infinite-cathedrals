/**
 * What happened to the building. The salt picks a founding and a handful of events, in order of date, and everything else follows from them: the style
 * of each arm, how much old glass is left, how worn the monuments are, and which new works have been added.
 */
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
  /** The year of the new window, if there is one, and of the new work on the floor or in the air. */ window?: number; work: { kind: 'water' | 'birds'; year: number };
  /** The stone screen before the quire, always later than what stands either side of it, and the year a cross was put back where the Rood had been, if it was. */ screen: { style: 'decorated' | 'perp'; year: number; /** When its niches were painted afresh, if they were. Otherwise they are bare stone. */ painted?: number }; rood?: number;
  /** The oak stalls of the choir, and when the wall behind them was painted with stars, if it was. */ stalls: { style: 'decorated' | 'perp'; year: number; painted?: number };
  /** The carved wall behind the high altar, and when it was put right, if it was: its niches are painted again then, and it has more candles. */ altar: { style: 'decorated' | 'perp'; year: number; restored?: number };
  /** The organ, and where it stands: on the screen, unless a cross has that place. */ organ: { style: 'classical' | 'gothic'; year: number; place: 'screen' | 'north' };
  /** The eight-sided house where the canons met, beyond the south transept. */ chapter: { style: 'early' | 'decorated' | 'perp'; year: number; /** Whether its vault stands on a pier in the middle. */ pier: boolean };
  /** The cloister, whether its vault is made of fans, and what lies in the middle of its garden: the stump of a cross, a well, or a labyrinth in the grass. */ cloister: { style: 'early' | 'decorated' | 'perp'; year: number; fan: boolean; garth: 'cross' | 'well' | 'maze' };
  /** The year a spire was put on the tower, if it has one still. */ spire?: number;
  /** The stations of the cross: who made them, and when they went up. */ stations: { artist: Artist; year: number };
  /** Round windows in the transepts. */ roses: Partial<Record<Side, Rose>>;
  /** Whether the Victorians scraped the walls and relaid the floor. */ scraped: boolean; tiled: boolean;
}

/** A round window in the gable of a transept, and how much of its glass is still as it was made: pieces put back anyhow, if it was broken. */
export interface Rose { /** Spokes like a cart's; circles round great petals; pointed petals; or two leaves with their veins. */ kind: 'wheel' | 'eye' | 'petals' | 'leaves'; year: number; glass: 'old' | 'broken' | 'new' }
export type Side = 'north' | 'south';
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
  for (let i = 0; ; i++) { const h = tell(stream(salt, 'history', i)); if (i > 30 || new Set(ARMS.map((a) => h.arms[a].style)).size > 1) return enclosed(housed(walked(rounded(piped(served(seated(coloured(screened(h, stream(salt, 'history', 'screen')), stream(salt, 'history', 'screen', 'paint')), stream(salt, 'history', 'stalls')), stream(salt, 'history', 'altar')), stream(salt, 'history', 'organ')), stream(salt, 'history', 'rose')), stream(salt, 'history', 'stations')), stream(salt, 'history', 'chapter')), stream(salt, 'history', 'cloister')); }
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
/** The wall behind the high altar: carved, broken, hidden, and found again. */
function served(h: History, g: Rng): History {
  const ready = h.arms.quire.year + 5, early = ready < 1338 && g.chance(0.4), year = early ? g.int(Math.max(ready, 1310), 1348) : g.int(Math.max(ready, 1390), Math.max(1508, ready + 9));
  h.altar = { style: early ? 'decorated' : 'perp', year };
  h.events.push({ year, see: 'altar', text: g.pick(['A wall of saints goes up behind the high altar, in two rows, with the lesser ones below.', `Twelve saints in white stone are set behind the high altar. ${g.pick(['Several donors ask to be told which is theirs', 'The mason is asked to make one of them smile less'])}.`, 'The high altar is given a carved wall behind it, so that it can be seen from the nave, or at least pointed towards.']) });
  h.events.push({ year: g.int(1548, 1551), see: 'altar', text: 'The high altar is taken out. The saints behind it are broken as far up as the ladder reaches.' });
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
/** Seats round the walls of the chapter house: six to a side, and two beside the door. */
export const SEATED = 44;
/** The canons built themselves somewhere to meet. Most such houses are of the years about 1300, when eight sides were the fashion. */
function housed(h: History, g: Rng): History {
  const style = g.pick(['early', 'early', 'decorated', 'decorated', 'decorated', 'perp'] as const), year = style === 'early' ? g.int(1246, 1271) : style === 'decorated' ? g.int(1286, 1346) : g.int(1372, 1466), pier = g.chance(0.7);
  h.chapter = { style, year, pier };
  h.events.push({ year, see: 'chapter house', text: g.pick([
    'The canons build themselves a house with eight sides to meet in, so that nobody can be said to sit at the bottom of the table.',
    `A chapter house is finished beyond the south transept. It has ${SEATED} seats and an echo, and no one can now claim not to have heard.`,
    `The chapter, tired of meeting in the damp, moves into a new house of its own. ${pier ? 'One pier holds up the whole roof. Several canons decline to sit near it.' : 'Its vault has no pier under it. Several canons decline to sit near the middle.'}`,
  ]) });
  if (g.chance(0.45)) h.events.push({ year: g.int(1651, 1658), see: 'chapter house', text: g.pick(['The chapter house is let to a man who keeps hay in it.', 'There being no chapter, the chapter house is used for drilling the militia, and the tiles suffer.', 'The chapter house is a school for three winters. Names are cut in the seats.']) });
  h.events.sort((a, b) => a.year - b.year);
  return h;
}
/** And somewhere to walk when it rained. */
function enclosed(h: History, g: Rng): History {
  const style = g.pick(['early', 'decorated', 'decorated', 'perp', 'perp', 'perp'] as const), year = style === 'early' ? g.int(1262, 1284) : style === 'decorated' ? g.int(1292, 1347) : g.int(1364, 1488), fan = style === 'perp' && g.chance(0.5), garth = g.pick(['cross', 'cross', 'well', 'maze'] as const);
  h.cloister = { style, year, fan, garth };
  h.events.push({ year, see: 'cloister', text: g.pick([
    `A cloister is finished on the south side, after ${g.int(9, 31)} years. ${fan ? 'Its vault opens like fans, and visitors walk into one another looking up.' : 'The carvers are told that they may put what they like on the vault, and do.'}`,
    `The canons are given a covered walk on four sides of a garden. They are asked not to grow vegetables in it, or to run.`,
    `A cloister is built where the ${g.pick(['fish pond', 'bishop\'s orchard', 'masons\' yard'])} was. ${fan ? 'The vault is of a new sort, and nobody can say what holds it up.' : 'The garden is for contemplation, and the north walk, which gets the sun, is for everything else.'}`,
  ]) });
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
/** Round windows. A transept may have been given one when it was built, or later, and the Victorians liked them too. */
function rounded(h: History, g: Rng): History {
  const { style, year: built } = h.arms.crossing, both = g.chance(0.45), first: Side = g.chance(0.6) ? 'south' : 'north', other: Side = first === 'south' ? 'north' : 'south', works = h.events.find((e) => e.text.startsWith('The architect'))?.year;
  const put = (side: Side, kind: Rose['kind'], year: number, text: string) => {
    const glass = year > 1800 ? 'new' : g.chance(0.15 + h.broken * 0.75) ? 'broken' : 'old'; h.roses[side] = { kind, year, glass };
    h.events.push({ year, see: `${side} rose`, text }); if (glass === 'broken') h.events.push({ year: g.int(1661, 1690), see: `${side} rose`, text: `The glass of the ${side} rose is put back by someone who had never seen it whole.` });
  };
  const old = () => g.pick(['wheel', 'wheel', 'eye'] as const), late = () => g.pick(['petals', 'leaves'] as const);
  if (style === 'perp') { if (works && g.chance(0.55)) put(first, g.pick(['petals', 'wheel']), works + g.int(1, 9), `A rose window for the ${first} transept, after one the architect had sketched in France.`); }
  else if (g.chance(0.85)) {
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
  const work = { kind: g.chance(0.5) ? ('water' as const) : ('birds' as const), year: g.int(2003, 2024) };
  say(work.year, work.kind === 'water' ? 'A long table of still water is placed in the nave. Some visitors leave coins, until asked not to.' : 'A flock of metal birds is hung under the tower.', 'sculpture');
  events.sort((a, b) => a.year - b.year);
  return { saint, events, arms, broken, window, work, scraped, tiled, roses: {}, screen: { style: 'perp', year: 0 }, stalls: { style: 'perp', year: 0 }, altar: { style: 'perp', year: 0 }, organ: { style: 'gothic', year: 0, place: 'screen' }, stations: { artist: 'stone', year: 0 }, chapter: { style: 'decorated', year: 0, pier: true }, cloister: { style: 'perp', year: 0, fan: false, garth: 'cross' } }; // these come last: see `screened`, `seated`, `served`, `piped`, `walked`, `housed` and `enclosed`
}
