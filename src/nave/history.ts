/**
 * What happened to the building. The salt picks a founding and a handful of events, in order of date, and everything else follows from them: the style
 * of each arm, how much old glass is left, how worn the monuments are, and which new works have been added.
 */
import { stream, type Rng } from '../rng';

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
  /** The stone screen before the quire, always later than what stands either side of it, and the year a cross was put back where the Rood had been, if it was. */ screen: { style: 'decorated' | 'perp'; year: number }; rood?: number;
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
  for (let i = 0; ; i++) { const h = tell(stream(salt, 'history', i)); if (i > 30 || new Set(ARMS.map((a) => h.arms[a].style)).size > 1) return rounded(screened(h, stream(salt, 'history', 'screen')), stream(salt, 'history', 'rose')); }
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
  return { saint, events, arms, broken, window, work, scraped, tiled, roses: {}, screen: { style: 'perp', year: 0 } }; // the screen comes last: see `screened`
}
