/** What was ordered: who makes the set, how it is framed, how it is numbered, and what colours it comes in. One salt gives one commission for each artist. */
import { stream, type Rng } from '../rng';
import type { Hand, Piece, Who } from './figure';
import { rgb, type RGB } from './raster';
import { SHORT, TITLES } from './story';

export type Artist = 'mosaic' | 'plaster' | 'stone' | 'enamel' | 'print' | 'oak' | 'paint' | 'cast' | 'cloth' | 'steel' | 'abstract';
export type Numerals = 'roman' | 'arabic' | 'none'; export type Words = 'full' | 'short' | 'none';
export interface Frame { kind: 'oak' | 'gothic' | 'gilt' | 'black' | 'stone' | 'steel' | 'none'; /** Width of the moulding and how far it stands off the wall, against the width of the picture. */ wide: number; deep: number }
export interface Plate { /** Part of the same slab, on a board of its own underneath, or on the top rail. */ at: 'joined' | 'under' | 'top'; ground: 'brass' | 'board' | 'stone' | 'oak' | 'paper' | 'enamel' | 'steel' | 'cloth' | 'cast' | 'white' | 'tiles'; ink: string; /** Letters stand up from the ground or are cut into it. */ cut: 'in' | 'up' | 'flat'; /** Its width and height, against the width of the picture. */ wide: number; tall: number; face: string; caps: boolean }
export interface Commission {
  salt: string; artist: Artist; /** In a few words, for the page. */ medium: string; /** The earliest and latest years such a thing would have been made. */ years: [number, number]; /** When this one was, which settles how worn it is. */ year: number;
  numerals: Numerals; words: Words; hand: Hand; /** Which way the whole story walks. */ dir: 1 | -1; /** Width over height of the picture. */ aspect: number; /** 0 shows the whole scene, 1 only what matters most. */ close: number; frame: Frame; plate: Plate; palette: Palette; /** Choices only this artist has. */ way: Record<string, number>; /** The small cross each must have, by custom. */ cross: 'oak' | 'gilt' | 'steel'
}
export type Palette = Record<Exclude<Who, 'none'> | 'mantleMary' | 'mantleJohn' | 'mantleSoldier' | 'mantle' | 'veil' | 'skin' | 'hair' | 'wood' | 'gold' | 'metal' | 'leather' | 'cloth' | 'stone' | 'dark' | 'ground' | 'sky' | 'accent', RGB>;

export const ARTISTS: { id: Artist; medium: string; years: [number, number] }[] = [
  { id: 'plaster', medium: 'Painted plaster on gold', years: [1862, 1910] }, { id: 'mosaic', medium: 'Glass mosaic', years: [1888, 1936] }, { id: 'stone', medium: 'Shallow carving in stone', years: [1912, 1939] }, { id: 'enamel', medium: 'Enamel on copper', years: [1905, 1938] },
  { id: 'print', medium: 'Woodcuts', years: [1922, 1966] }, { id: 'oak', medium: 'Carved oak', years: [1890, 1962] }, { id: 'paint', medium: 'Oil on board', years: [1946, 1985] }, { id: 'cast', medium: 'Cast relief', years: [1958, 1979] },
  { id: 'cloth', medium: 'Appliqué and embroidery', years: [1968, 2012] }, { id: 'steel', medium: 'Cut steel', years: [1994, 2024] }, { id: 'abstract', medium: 'Semi-abstract paintings', years: [1984, 2024] },
];
const SERIF = '"Hoefler Text", "Baskerville", "Palatino Linotype", Palatino, Georgia, serif', ROMAN = 'Optima, "Trajan Pro", "Palatino Linotype", Palatino, "Times New Roman", serif', SANS = '"Gill Sans", "Avenir Next", Futura, "Segoe UI", "Helvetica Neue", Arial, sans-serif', BLACK = '"Old English Text MT", Luminari, "UnifrakturMaguntia", "Apple Chancery", "Hoefler Text", Georgia, serif';

const colours = (o: Partial<Record<keyof Palette, string>>): Palette => Object.fromEntries(Object.entries({ jesus: '#efe6d3', mary: '#5b7fc0', john: '#4c7a4a', pilate: '#7c3a78', simon: '#a8713a', veronica: '#c47a63', soldier: '#a5372b', woman: '#8a7aa6', child: '#d0a24a', man: '#806346', servant: '#c3ab72', mantleMary: '#23417f', mantleJohn: '#a63a35', mantleSoldier: '#6e2320', mantle: '#d9c9a4', veil: '#ece2cd', skin: '#dfb08c', hair: '#4b301f', wood: '#75492a', gold: '#d8a83c', metal: '#97a0a6', leather: '#5e3d26', cloth: '#f4eee0', stone: '#b9ae98', dark: '#2a231e', ground: '#8d8358', sky: '#a9b7bd', accent: '#b3392c', ...o }).map(([k, v]) => [k, rgb(v)])) as Palette;
/** What colour a piece is. */
export function tint(p: Palette, q: Piece): RGB {
  switch (q.part) {
    case 'robe': return q.who === 'none' ? p.mantle : p[q.who]; case 'mantle': return q.who === 'mary' ? p.mantleMary : q.who === 'john' ? p.mantleJohn : q.who === 'soldier' ? p.mantleSoldier : p.mantle; case 'veil': return q.who === 'mary' ? p.mantleMary : p.veil;
    case 'halo': return p.gold; case 'thorns': return p.dark; case 'iron': return p.dark; case 'rope': return p.child; case 'crest': return p.accent; case 'water': return p.metal; case 'sun': return p.accent;
    default: return p[q.part];
  }
}
const ROMANS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV'];
/** What is written on station `n`, from 0: the number, the words, or both. */
export function caption(c: Commission, n: number): { mark: string; words: string } { return { mark: c.numerals === 'roman' ? ROMANS[n] : c.numerals === 'arabic' ? String(n + 1) : '', words: c.words === 'full' ? TITLES[n] : c.words === 'short' ? SHORT[n] : '' }; }

/** `year` is the one the history gives. Without it, for artists who have nothing in that cathedral, one is made up. */
export function commission(salt: string, artist: Artist, year?: number): Commission {
  const g = stream(salt, 'stations', artist), it = ARTISTS.find((a) => a.id === artist)!, own = MAKERS[artist](g);
  // Numbers in a style of the time; and where there are no words there must be a number, and the reverse.
  const old = it.years[0] < 1930, numerals: Numerals = own.numerals ?? (g.chance(old ? 0.85 : 0.5) ? 'roman' : 'arabic'), words: Words = own.words ?? g.pick(['full', 'full', 'none'] as const), silent = words !== 'none' && g.chance(0.22);
  const plate = { ...own.plate }; if (words === 'none' && plate.at !== 'joined') { plate.wide = 0.2; plate.tall = 0.12; } else if (words === 'short') plate.wide = Math.min(plate.wide, 0.62);
  return { salt, artist, medium: own.medium ?? it.medium, years: it.years, year: year ?? stream(salt, 'stations', artist, 'year').int(...it.years), numerals: silent ? 'none' : numerals, words, dir: g.chance(0.72) ? -1 : 1, palette: own.palette, hand: own.hand, aspect: own.aspect, close: own.close, frame: own.frame, plate, way: own.way ?? {}, cross: own.cross ?? 'oak' };
}
type Own = { medium?: string; numerals?: Numerals; words?: Words; hand: Hand; aspect: number; close: number; frame: Frame; plate: Plate; palette: Palette; way?: Record<string, number>; cross?: Commission['cross'] };
const hand = (g: Rng, head: [number, number], slim: [number, number], hands: [number, number], folds: [number, number]): Hand => ({ head: g.range(...head), slim: g.range(...slim), hands: g.range(...hands), folds: g.range(...folds) });

const MAKERS: Record<Artist, (g: Rng) => Own> = {
  plaster: (g) => ({
    hand: hand(g, [1.02, 1.14], [0.98, 1.12], [1.05, 1.2], [1.1, 1.6]), aspect: g.pick([0.8, 0.86, 1]), close: g.range(0.25, 0.6), way: { ground: g.int(0, 2), diaper: g.int(0, 3), hems: g.chance(0.8) ? 1 : 0 },
    frame: { kind: g.pick(['gothic', 'gothic', 'oak', 'gilt']), wide: g.range(0.07, 0.1), deep: 0.11 }, plate: { at: 'under', ground: 'board', ink: g.pick(['#e2b64c', '#f3e6c6']), cut: 'flat', wide: 0.96, tall: 0.115, face: g.chance(0.5) ? BLACK : SERIF, caps: false },
    palette: colours(g.pick([{}, { jesus: '#b5322f', john: '#58804a', mantleJohn: '#c08c38', soldier: '#5f7a4b', mantleSoldier: '#8a3428', ground: '#6e6a46' }, { jesus: '#e9dcc6', mary: '#a94747', mantleMary: '#2b58a0', soldier: '#3f6e6a', veronica: '#7a9a62', woman: '#b06a52' }, { jesus: '#7a3b6b', mary: '#8fa6c8', soldier: '#b07a32', simon: '#5e7a50' }])),
  }),
  mosaic: (g) => ({
    medium: undefined, hand: hand(g, [1.05, 1.22], [0.92, 1.05], [1.1, 1.3], [0.7, 1]), aspect: g.pick([0.86, 1, 1.12]), close: g.range(0.35, 0.75), way: { ground: g.pick([0, 0, 1, 2]), size: g.range(0.0125, 0.0165), rows: g.int(1, 3) },
    frame: { kind: 'stone', wide: g.range(0.05, 0.08), deep: 0.07 }, cross: g.pick(['gilt', 'oak']), plate: { at: 'joined', ground: 'tiles', ink: g.pick(['#d8a83c', '#efe4cc', '#23252e']), cut: 'flat', wide: 1, tall: 0.13, face: ROMAN, caps: true }, words: g.pick(['short', 'none', 'full'] as const),
    palette: colours(g.pick([{ jesus: '#f0e7d6', mary: '#3f6fb4', sky: '#27477c', ground: '#5d7a4c', stone: '#c7bba2' }, { jesus: '#a52f3a', mary: '#2f7f8c', mantleMary: '#1f3f78', soldier: '#7b8d4a', mantleSoldier: '#903024', sky: '#2f7377', ground: '#77693c' }, { jesus: '#dcd3e6', mary: '#6684c4', soldier: '#c06a30', woman: '#66508e', sky: '#1d2f5e', ground: '#3e6b58' }])),
  }),
  stone: (g) => ({
    medium: g.pick(['Shallow carving in Portland stone', 'Shallow carving in Ancaster stone', 'Shallow carving in Caen stone']), hand: hand(g, [1.0, 1.12], [0.82, 0.95], [1.1, 1.3], [0.8, 1.3]), aspect: g.pick([0.9, 1, 1.05]), close: g.range(0.45, 0.8), way: { gild: g.chance(0.65) ? 1 : 0, border: g.int(0, 2) },
    frame: { kind: 'none', wide: 0.03, deep: 0.06 }, plate: { at: 'joined', ground: 'stone', ink: g.pick(['#9c2f22', '#9c2f22', '#2c2623']), cut: 'in', wide: 1, tall: 0.135, face: ROMAN, caps: true }, words: g.pick(['full', 'full', 'none'] as const), palette: colours({ stone: g.pick(['#d9d2c0', '#cdbf9f', '#e0d8c6']) }),
  }),
  enamel: (g) => ({
    hand: hand(g, [1.1, 1.24], [0.95, 1.05], [1.15, 1.3], [0.55, 0.8]), aspect: 1, close: g.range(0.35, 0.6), way: { shape: g.int(0, 2), stars: g.int(0, 2) }, frame: { kind: g.pick(['oak', 'oak', 'gilt', 'black']), wide: g.range(0.08, 0.12), deep: 0.08 },
    plate: { at: g.pick(['under', 'top']), ground: 'enamel', ink: '#e4bb58', cut: 'up', wide: 0.7, tall: 0.105, face: ROMAN, caps: true }, words: g.pick(['none', 'none', 'short'] as const),
    palette: colours(g.pick([{ sky: '#173f8f', jesus: '#e9e6dc', mary: '#3aa0b8', mantleMary: '#0f2f6d', soldier: '#b3372e', mantleSoldier: '#6b1f4a', ground: '#1f7a6a', wood: '#7a3f22', woman: '#7a4fa0' }, { sky: '#0f6f78', jesus: '#f0ead8', mary: '#2f62b8', mantleMary: '#162e78', soldier: '#c2622a', ground: '#3f7d38', wood: '#5a2f38' }, { sky: '#6a1f2e', jesus: '#efe9dc', mary: '#2d6fb3', mantleMary: '#14327a', soldier: '#2f7d62', mantleSoldier: '#164a48', ground: '#3d2a5e', wood: '#a3662c' }])),
  }),
  print: (g) => ({
    medium: g.pick(['Woodcuts', 'Woodcuts', 'Linocuts']), hand: hand(g, [1.14, 1.34], [0.88, 1.08], [1.3, 1.65], [0.9, 1.5]), aspect: g.pick([0.8, 0.92, 1.05]), close: g.range(0.5, 0.95), way: { rays: g.int(0, 2), spot: g.int(0, 3), night: g.chance(0.4) ? 1 : 0 }, frame: { kind: g.pick(['black', 'black', 'oak']), wide: 0.035, deep: 0.045 },
    plate: { at: 'joined', ground: 'paper', ink: '#191512', cut: 'flat', wide: 1, tall: 0.12, face: g.pick([SANS, SERIF]), caps: g.chance(0.6) }, palette: colours({ accent: g.pick(['#b8321f', '#b8321f', '#b9822b', '#2f5f86']), cloth: g.pick(['#ece2c9', '#e6dfce', '#e9dcbf']), dark: '#191512' }),
  }),
  oak: (g) => ({
    medium: g.pick(['Carved oak', 'Carved oak', 'Carved limewood', 'Carved walnut']), hand: hand(g, [1.12, 1.26], [1.0, 1.15], [1.2, 1.45], [0.9, 1.3]), aspect: g.pick([0.78, 0.86, 1]), close: g.range(0.8, 1.15), way: { gild: g.int(0, 2), gouge: g.range(0.6, 1.3) }, frame: { kind: 'none', wide: 0.03, deep: 0.1 },
    plate: { at: g.pick(['top', 'under']), ground: 'oak', ink: '#dcae48', cut: 'in', wide: 0.8, tall: 0.115, face: ROMAN, caps: true }, words: g.pick(['none', 'none', 'full'] as const), palette: colours({ wood: g.pick(['#8a5a31', '#9c6b3c', '#6b4427']) }),
  }),
  paint: (g) => ({
    hand: hand(g, [1.0, 1.14], [0.98, 1.16], [1.25, 1.5], [0.8, 1.2]), aspect: g.pick([0.92, 1.12, 1.3]), close: g.range(0.5, 0.9), way: { brush: g.range(0.8, 1.25), cold: g.range(0.3, 1), sky: g.int(0, 2) }, frame: { kind: g.pick(['oak', 'gilt', 'black']), wide: 0.04, deep: 0.05 },
    plate: { at: 'under', ground: g.pick(['brass', 'white']), ink: '#1f1b18', cut: 'in', wide: 0.72, tall: 0.085, face: g.pick([SERIF, SANS]), caps: g.chance(0.5) },
    palette: colours(g.pick([{ jesus: '#e3c25a', mary: '#5a8fc0', mantleMary: '#2a4f9a', soldier: '#5f9a86', mantleSoldier: '#3f5f66', sky: '#2f4f8c', ground: '#5f7f78', stone: '#c08a5e', skin: '#d9a274', woman: '#9a6fae', gold: '#e6cf7a' }, { jesus: '#f0e2cf', mary: '#4a7ac8', soldier: '#b5492e', mantleSoldier: '#7a2430', sky: '#c78a3e', ground: '#7a5a3a', stone: '#a87a62', skin: '#d59a70', john: '#6a8f4c', gold: '#f0d27a' }, { jesus: '#c8423a', mary: '#6fa8c8', mantleMary: '#23588f', soldier: '#6a6f7e', mantleSoldier: '#39405a', sky: '#7f9fae', ground: '#8f8a5c', stone: '#9a93a0', skin: '#dba888', woman: '#b97f9a', gold: '#f0dc9a' }])),
  }),
  cast: (g) => ({
    medium: g.pick(['Cast in concrete', 'Cast in bronze', 'Cast in bronze', 'Cast in aluminium']), hand: hand(g, [1.12, 1.3], [1.05, 1.28], [1.4, 1.75], [0.45, 0.7]), aspect: g.pick([1, 1.15, 1.33]), close: g.range(0.55, 0.9), way: { facet: g.range(0.016, 0.028) }, frame: { kind: 'none', wide: 0.02, deep: 0.12 }, cross: 'steel',
    plate: { at: 'joined', ground: 'cast', ink: '#d9d2c4', cut: 'up', wide: 1, tall: 0.12, face: SANS, caps: true }, words: g.pick(['none', 'none', 'short'] as const), palette: colours({}),
  }),
  cloth: (g) => ({
    hand: hand(g, [1.2, 1.4], [1.05, 1.25], [1.35, 1.6], [0.35, 0.6]), aspect: g.pick([0.8, 0.88, 1]), close: g.range(0.4, 0.75), way: { thread: g.int(0, 2), prints: g.chance(0.75) ? 1 : 0 }, frame: { kind: g.pick(['oak', 'none', 'black']), wide: 0.035, deep: 0.04 },
    plate: { at: 'joined', ground: 'cloth', ink: g.pick(['#f1e6cf', '#d9a53a', '#8c2f2a']), cut: 'up', wide: 1, tall: 0.14, face: SANS, caps: g.chance(0.4) },
    palette: colours(g.pick([{ sky: '#d9b25a', ground: '#9a4f2e', jesus: '#f3eee2', mary: '#4f8fc0', mantleMary: '#235a9a', soldier: '#6a6a72', mantleSoldier: '#b23a30', stone: '#d08a4a', woman: '#8f5a9a', wood: '#5a3520', gold: '#f0c84a' }, { sky: '#5f8fa8', ground: '#4f6b3a', jesus: '#e8d9b8', mary: '#2f6fae', soldier: '#8a3a34', mantleSoldier: '#4a2f3a', stone: '#8fb0b4', wood: '#6a3f28', gold: '#f3d36a', veronica: '#e08a5a' }, { sky: '#7a3f5f', ground: '#3f2f4f', jesus: '#f6f0e4', mary: '#6fb0d8', mantleMary: '#2f6fb0', soldier: '#c0653a', mantleSoldier: '#8a3f2a', stone: '#a5637a', john: '#5f9a5a', wood: '#2f1f1f', gold: '#f2c650' }])),
  }),
  steel: (g) => ({
    medium: g.pick(['Cut from rusted steel, over gold leaf', 'Cut from rusted steel, over lime plaster', 'Cut from blackened steel, over gold leaf']), hand: hand(g, [1.08, 1.24], [0.85, 1.0], [1.3, 1.5], [0.4, 0.7]), aspect: g.pick([0.86, 1, 1.15]), close: g.range(0.45, 0.8), way: {}, frame: { kind: 'steel', wide: 0.018, deep: 0.05 }, cross: 'steel',
    plate: { at: 'joined', ground: 'steel', ink: '#e8d9b0', cut: 'in', wide: 1, tall: 0.115, face: SANS, caps: true }, palette: colours({}),
  }),
  abstract: (g) => ({
    hand: hand(g, [1.25, 1.5], [0.85, 1.05], [1.2, 1.4], [0.4, 0.6]), aspect: g.pick([0.84, 1, 1]), close: g.range(0.3, 0.6), way: { edge: g.range(0.3, 1), leaf: g.chance(0.6) ? 1 : 0 }, words: 'full', frame: { kind: g.pick(['none', 'none', 'black', 'oak']), wide: 0.02, deep: 0.045 }, plate: { at: 'under', ground: g.pick(['white', 'brass']), ink: '#26221f', cut: 'flat', wide: 0.72, tall: 0.085, face: SANS, caps: false },
    palette: colours(g.pick([{ sky: '#c9b48a', ground: '#6a4a34', jesus: '#f6f1e6', mary: '#2f5fb0', mantleMary: '#1f3f8a', soldier: '#3a3a42', mantleSoldier: '#7a2a24', stone: '#a98f68', wood: '#1f1816', gold: '#dcb04a', accent: '#c23a26' }, { sky: '#8fa6ae', ground: '#2f4450', jesus: '#fbf6ea', mary: '#3f74c8', mantleMary: '#274fa0', soldier: '#4a3f3a', mantleSoldier: '#a0442e', stone: '#6f8a92', wood: '#14181c', gold: '#e0bb5c', accent: '#d8602c' }, { sky: '#b5523a', ground: '#4a1f22', jesus: '#fdf3df', mary: '#3a6fb8', mantleMary: '#234a94', soldier: '#241c22', mantleSoldier: '#5a1a1c', stone: '#8f3a2e', wood: '#160f10', gold: '#e6b84c', accent: '#f0a03a' }])),
  }),
};
