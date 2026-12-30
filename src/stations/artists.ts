/**
 * Eleven ways of making a picture from the same fourteen scenes. Each artist gets the pieces of a scene and fills a sheet with colour and height; the
 * light is left to whoever shows it, so that gold glints and carving casts its shade as you walk by.
 */
import { stream, type Rng } from '../rng';
import { caption, tint, type Commission } from './commission';
import type { Piece } from './figure';
import { ageOf, weather } from './age';
import { along, blend, blur, borders, canvas, clamp, contour, css, distance, golden, grey, hollow, lay, matt, mix, noiseOf, placed, rgb, shade, smooth, trail, type RGB, type Sheet, type View } from './raster';
import { round, type P2 } from './shape';
import { sceneOf, type Scene } from './story';

export interface Art { w: number; h: number; /** Where the picture ends and the strip with the writing starts, in rows. */ picture: number; /** Colour as seen in even light, with the height, 0 to 255, in place of transparency. */ data: Uint8ClampedArray; reads: string }
/** Everything an artist needs for one station. `u` is how many pixels a scene's unit takes. */
interface Job { c: Commission; n: number; g: Rng; scene: Scene; v: View; w: number; h: number; u: number; noise: ReturnType<typeof noiseOf>; put: (i: number, colour: RGB, high: number) => void; far: Piece[]; near: Piece[] }

const GOLD: RGB = rgb('#dca63c');
export const gilded = (c: Commission) => c.artist !== 'print' && c.artist !== 'paint' && c.artist !== 'cloth';
/** Like `matt`, for wood, which must stay warm. */
const wooden = (c: RGB): RGB => [c[0], Math.min(c[1], c[0] * 0.65), Math.max(c[2], c[0] * 0.46)];
/** How high the relief stands, as a share of the picture's width, when the height is 1. */
export const RELIEF: Record<Commission['artist'], number> = { plaster: 0.034, mosaic: 0.008, stone: 0.02, enamel: 0.01, print: 0.0015, oak: 0.05, paint: 0.005, cast: 0.06, cloth: 0.009, steel: 0.02, abstract: 0.005 };

const isFlesh = (q: Piece) => q.part === 'skin', person = (s: Sheet, i: number) => (s.id[i] < 0 ? undefined : s.pieces[s.id[i]]);
/** Pieces of the same person and colour count as one. */
const alike = (s: Sheet) => { const key = s.pieces.map((q) => `${q.id}/${q.part}/${q.who}`); return (a: number, b: number) => a === b || (a >= 0 && b >= 0 && key[a] === key[b] && s.pieces[a].part !== 'skin'); };

/** Whoever works in something that ages hands back the sheet, to show where the faces are. */
const PAINT: Record<Commission['artist'], (j: Job) => Sheet | void> = {
  plaster(j) {
    const { c, w, h, u, noise } = j, plain = c.way.ground, s = lay([...j.far.filter((q) => q.part === 'ground'), ...j.near], w, h, { round: 0.019 * u, swell: 0.34, fold: 0.0085 * u, line: 0.003 * u, flat: 1.5 }), dark = hollow(s.high, w, h, 0.014 * u), p = 0.105 * u;
    const field = [GOLD, GOLD, c.palette.accent][plain];
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const q = person(s, i), old = noise.many(x / 60, y / 60), fine = noise.at(x, y);
      if (!q || (q.part === 'ground' && plain < 2 && s.deep[i] < 0)) {
        // Stamped while soft, then gilded.
        const a = (x + y) / p, b = (x - y) / p, fa = Math.abs(a - Math.round(a)), fb = Math.abs(b - Math.round(b)), net = Math.min(fa, fb), da = a - Math.floor(a) - 0.5, db = b - Math.floor(b) - 0.5, r = Math.hypot(da, db), t = Math.atan2(db, da);
        const star = [r < 0.1 + 0.08 * Math.abs(Math.cos(t * 2)), r < 0.06 || Math.abs(r - 0.17) < 0.025, r < 0.19 * Math.abs(Math.cos(t * 2 + Math.PI / 4)) + 0.03, false][c.way.diaper], bump = (net < 0.035 ? -0.05 : 0) + (star ? 0.05 : 0);
        let col = plain === 2 && !star && net > 0.035 ? shade(field, 0.62 + old * 0.12) : shade(GOLD, 1 + fine * 0.03); col = blend(col, [0.42, 0.24, 0.12], smooth(0.32, 0.6, old + fine * 0.12) * 0.75); // red clay shows where gold has rubbed away
        j.put(i, shade(col, 1 - 0.4 * dark[i]), 0.12 + bump); continue;
      }
      let col = tint(c.palette, q); const d = s.deep[i] / u, up = s.high[i];
      if (q.part === 'halo') { const ring = Math.abs(d - 0.012) < 0.003 || s.line[i] > 0.5; col = shade(GOLD, ring ? 0.8 : 1.02); }
      else {
        const hem = (q.part === 'mantle' || q.part === 'veil' || (q.part === 'robe' && q.who === 'jesus')) && c.way.hems && d > 0.0045 && d < 0.0105; if (hem) col = GOLD;
        else { col = shade(col, 0.8 + 0.3 * up - 0.5 * s.fold[i] + old * 0.1); if (q.part === 'wood') col = shade(col, 1 + 0.12 * noise.one(x / 3, y / 40)); if (isFlesh(q)) col = blend(col, [0.75, 0.38, 0.28], 0.18 * smooth(0.3, 0.7, noise.one(x / (0.02 * u), y / (0.02 * u)))); }
        col = blend(matt(hem ? shade(col, 1) : col), [0.23, 0.13, 0.08], s.line[i] * 0.85); if (hem) col = GOLD;
        const lost = smooth(0.4, 0.47, old * 0.8 + noise.many(x / 9, y / 9) * 0.35 + (up - 0.7) * 0.25 - s.fold[i]); col = blend(col, [0.88, 0.85, 0.78], lost * 0.9);
      }
      const soot = clamp(dark[i] * 1.2 + s.fold[i] * 0.35); j.put(i, blend(col, [0.13, 0.09, 0.06], soot * 0.62), 0.16 + 0.8 * up - 0.14 * s.fold[i] - 0.02 * s.line[i]);
    }
    return s;
  },

  mosaic(j) {
    const { c, w, h, u, noise, g } = j, s = lay([...(c.way.ground === 2 ? j.far : j.far.filter((q) => q.part === 'ground')), ...j.near], w, h, { round: 0.03 * u, swell: 0.5, fold: 0.012 * u, line: 0.0045 * u }), same = alike(s), edge = borders(s, same), size = Math.max(5, c.way.size * u), old = ageOf(c.artist, c.year);
    const out = new Float32Array(w * h * 4), grout: RGB = [0.3, 0.27, 0.23], taken = new Uint8Array(w * h);
    const colour = (i: number, x: number, y: number): RGB => {
      const q = person(s, i);
      if (!q) return c.way.ground === 0 ? GOLD : c.way.ground === 1 ? (y < h * 0.3 + noise.one(x / 90, 0) * 20 ? shade(c.palette.sky, 0.8) : c.palette.sky) : blend(c.palette.sky, [0.85, 0.72, 0.5], smooth(0.35, 0.85, y / h) * 0.7);
      let col = tint(c.palette, q); if (q.part === 'halo') return s.line[i] > 0.4 || s.deep[i] < size * 0.62 ? rgb('#8c2a22') : GOLD;
      if (s.line[i] > 0.45) return shade(col, 0.32);
      // Glass comes in so many colours and no more.
      const tone = 0.62 + 0.55 * s.high[i] - 0.5 * s.fold[i] + noise.one(x / 14, y / 14) * 0.08; col = shade(col, Math.round(tone * 6) / 6); return matt(col);
    };
    // The bed first, a little of the colour in it, so that a gap does not shout.
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const b = blend(grout, colour(i, x, y), 0.3); out.set([b[0] * 0.75, b[1] * 0.75, b[2] * 0.75, 0.25], i * 4); }
    const tile = (x: number, y: number, a: number, wide: number, tall: number) => {
      const X = Math.round(x), Y = Math.round(y); if (X < 0 || Y < 0 || X >= w || Y >= h) return; if (taken[Y * w + X]) return;
      const fell = wide > size * 0.55 && noise.many((X / w) * 7 + 50, (Y / w) * 7) * 0.8 + noise.many((X / w) * 23, (Y / w) * 23) * 0.3 + 0.2 * smooth(0.08, 0, Math.min(X, Y, w - X, h - Y) / w) > 0.53 - 0.13 * old || g.chance(0.006 * old), dull = g.chance(0.13 * old);
      let col = shade(colour(Y * w + X, X, Y), 1 + g.wobble(0.13)); if (dull && golden(col) > 0.5) col = shade([0.4, 0.29, 0.15], 0.8 + g.next() * 0.4); if (fell) col = shade([0.5, 0.45, 0.37], 0.72 + g.next() * 0.3);
      const co = Math.cos(a), si = Math.sin(a), r = Math.ceil(Math.hypot(wide, tall) / 2), tx = g.wobble(0.35), ty = g.wobble(0.35), home = s.id[Y * w + X], hue = golden(col) > 0.5 ? 0.5 : 1;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const px = X + dx, py = Y + dy; if (px < 0 || py < 0 || px >= w || py >= h) continue; const lx = (dx * co + dy * si) / wide, ly = (-dx * si + dy * co) / tall, e = Math.max(Math.abs(lx), Math.abs(ly)); if (e > 0.5) continue; const i = py * w + px; if (taken[i] || !(same(home, s.id[i]))) continue;
        taken[i] = 1; const k = e > 0.42 ? 0.86 : 1; out[i * 4] = col[0] * k; out[i * 4 + 1] = col[1] * k * (1 + (1 - hue) * 0.02); out[i * 4 + 2] = col[2] * k; out[i * 4 + 3] = fell ? 0.12 + 0.05 * noise.at(px, py) : 0.72 + (lx * tx + ly * ty) * 0.8;
      }
    };
    // Rows that follow every outline inwards, then level rows across what is left of the ground.
    const finer = new Float32Array(w * h); for (let i = 0; i < finer.length; i++) finer[i] = edge[i];
    const small = (i: number) => { const q = person(s, i); return !!q && (isFlesh(q) || q.part === 'hair' || q.part === 'thorns' || q.part === 'halo'); };
    for (let k = 0; k < 24; k++) for (const line of contour(finer, w, h, size * 0.5 * (k + 0.5) + 0.5, 2)) for (const { p, a } of along(line, size * 0.54)) { const i = clamp(Math.round(p[1]), 0, h - 1) * w + clamp(Math.round(p[0]), 0, w - 1); if (small(i)) tile(p[0], p[1], a + g.wobble(0.07), size * 0.48, size * 0.46); }
    const rows = Math.min(26, Math.ceil(Math.max(...sample(edge, 997)) / size)), limit = 2 + c.way.rows;
    for (let k = 0; k < rows; k++) for (const line of contour(finer, w, h, size * (k + 0.5) + 0.5, 2)) for (const { p, a } of along(line, size * 1.03)) { const i = clamp(Math.round(p[1]), 0, h - 1) * w + clamp(Math.round(p[0]), 0, w - 1); if (s.id[i] < 0 && k >= limit) continue; tile(p[0], p[1], a + g.wobble(0.07), size * g.range(0.84, 0.95), size * 0.88); }
    for (let y = size / 2, r = 0; y < h; y += size, r++) for (let x = (r % 2) * size * 0.5; x < w; x += size * 1.03) { const i = Math.min(h - 1, Math.round(y)) * w + Math.min(w - 1, Math.round(x)); if (s.id[i] < 0 && edge[i] > size * (limit - 0.1)) tile(x + g.wobble(1), y + g.wobble(0.6), g.wobble(0.06), size * g.range(0.84, 0.95), size * 0.88); }
    // Whatever is still bare is filled with broken pieces.
    for (let k = 0; k < (w * h) / (size * size) * 1.6; k++) { const x = g.range(0, w), y = g.range(0, h); tile(x, y, g.range(0, 3), size * g.range(0.4, 0.7), size * g.range(0.35, 0.6)); }
    // Faces and hands are drawn on top in the finest pieces, or nobody would have eyes.
    for (let i = 0; i < w * h; i++) { const q = person(s, i); if (q && s.line[i] > 0.5 && (isFlesh(q) || q.text)) { const k = [0.24, 0.14, 0.1]; out[i * 4] = k[0]; out[i * 4 + 1] = k[1]; out[i * 4 + 2] = k[2]; } j.put(i, [out[i * 4], out[i * 4 + 1], out[i * 4 + 2]], out[i * 4 + 3]); }
    return s;
  },

  stone(j) {
    const { c, w, h, u, noise } = j, s = lay(j.near, w, h, { round: 0.017 * u, swell: 0.4, fold: 0.0075 * u, line: 0.0032 * u, flat: 1.6 }), dark = hollow(s.high, w, h, 0.012 * u), base = c.palette.stone, rim = 0.026 * u, cut = 0.009 * u;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const q = person(s, i), e = Math.min(x, y, w - x, h - y), old = noise.many(x / 70, y / 40), grain = noise.at(x, y) * 0.035 + noise.one(x / 2.5, y / 2.5) * 0.03;
      // A raised border, plain, corded or with a line in it.
      const inB = e < rim, twist = Math.sin(((x + y) / (0.03 * u)) * Math.PI * 2) * 0.5 + 0.5, border = c.way.border === 1 ? 0.35 + 0.35 * twist * Math.sin((e / rim) * Math.PI) : c.way.border === 2 && Math.abs(e - rim / 2) < cut / 3 ? 0.35 : 0.62;
      const up = inB ? border * smooth(rim, rim - 3, e) + 0.12 : 0.12 + 0.84 * s.high[i] - 0.17 * s.fold[i] - 0.14 * s.line[i];
      let col = shade(base, 1 + old * 0.1 + grain); if (noise.at(x >> 1, y >> 1) > 0.972) col = shade(col, 0.86); // shell and pores
      if (q?.part === 'halo' && c.way.gild && !inB) col = s.line[i] > 0.5 || Math.abs(s.deep[i] / u - 0.012) < 0.002 ? shade(GOLD, 0.7) : blend(GOLD, col, smooth(0.25, 0.5, noise.many(x / 14, y / 14)));
      const dirt = clamp(dark[i] * 1.3 + s.fold[i] * 0.42 + s.line[i] * 0.7); j.put(i, blend(q || inB ? col : blend(col, [0.42, 0.36, 0.28], 0.42), [0.3, 0.23, 0.16], dirt * 0.72 * (inB ? 0.4 : 1)), up);
    }
    return s;
  },

  oak(j) {
    const { c, w, h, u, noise } = j, s = lay(j.near, w, h, { round: 0.045 * u, swell: 0.55, fold: 0.012 * u, line: 0.0045 * u }), soft = blur(s.high, w, h, 0.0022 * u), dark = hollow(soft, w, h, 0.022 * u), cell = 0.034 * u * c.way.gouge, pale = grey(c.palette.wood);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const q = person(s, i), ground = !q;
      // The gouge leaves shallow scoops, running with the grain on the ground and across the forms.
      const gx = x / cell + noise.one(x / 40, y / 40) * 0.5, gy = y / (cell * 2.3) + noise.at(Math.floor(gx), 7) * 0.5, fx = gx - Math.floor(gx) - 0.5, fy = gy - Math.floor(gy) - 0.5, scoop = (fx * fx * 1.5 + fy * fy * 0.5) * (ground ? 0.17 : 0.085);
      const warp = noise.one(x / 90, y / 260) * 16, ring = noise.one((x + warp) / 5.5, y / 230) * 0.6 + noise.one((x + warp) / 1.7, y / 90) * 0.4, pore = noise.at(Math.floor((x + warp) / 1.3), Math.floor(y / 11)) > 0.86 ? 0.82 : 1;
      let col: RGB = [pale * 1.55, pale * 1.0, pale * 0.56]; col = blend(col, c.palette.wood, 0.7); col = wooden(shade(col, (0.94 + ring * 0.16 + noise.many(x / 120, y / 120) * 0.14) * pore));
      if ((q?.part === 'halo' && c.way.gild > 0) || (q?.part === 'thorns' && c.way.gild > 1)) col = blend(GOLD, col, smooth(0.3, 0.55, noise.many(x / 12, y / 12) + dark[i] * 0.4));
      const deep = clamp(dark[i] * 1.5 + s.fold[i] * 0.4 + s.line[i] * 0.75); const wood = golden(col) > 0.5; j.put(i, blend(wood ? col : wooden(shade(col, 0.86 + 0.24 * soft[i])), [0.1, 0.055, 0.03], clamp(deep * 0.72 + (ground ? 0.3 : 0))), 0.12 + 0.86 * soft[i] - 0.1 * s.fold[i] - 0.05 * s.line[i] + scoop);
    }
    return s;
  },

  cast(j) {
    const { c, w, h, u, noise, g } = j, bronze = /bronze/.test(c.medium), metal = !/concrete/.test(c.medium);
    // Planes instead of curves: every outline loses its smaller corners.
    const plane = (l: P2[], t: number): P2[] => { if (l.length < 6) return l; const a = l[0], b = l.reduce((m, p) => (Math.hypot(p[0] - a[0], p[1] - a[1]) > Math.hypot(m[0] - a[0], m[1] - a[1]) ? p : m), a), k = l.indexOf(b); return [...thin(l.slice(0, k + 1), t).slice(0, -1), ...thin([...l.slice(k), a], t).slice(0, -1)]; };
    const cutting = c.way.facet * u, pieces = j.near.map((q) => ({ ...q, shape: q.shape.map((l) => plane(l, isFlesh(q) || q.part === 'hair' || q.part === 'thorns' || q.part === 'iron' ? cutting * 0.22 : cutting * 0.7)), folds: q.folds.map((l) => thin(l, cutting)) }));
    const s = lay(pieces, w, h, { round: 0.05 * u, swell: 0.5, fold: 0.016 * u, line: 0.006 * u, flat: 0.15 }), soft = blur(s.high, w, h, 0.003 * u), dark = hollow(soft, w, h, 0.03 * u), shards = Array.from({ length: 16 }, () => ({ x: g.range(0, w), y: g.range(0, h), a: g.range(-0.5, 0.5), b: g.range(-0.5, 0.5), k: g.range(0, 0.22) }));
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const q = person(s, i); let ground = 0;
      if (!q) { let best = 1e9, n = shards[0]; for (const t of shards) { const d = (t.x - x) ** 2 + (t.y - y) ** 2; if (d < best) { best = d; n = t; } } ground = n.k + ((x - n.x) * n.a + (y - n.y) * n.b) / w; }
      const back = q ? 1 : 0.72, rough = noise.many(x / 6, y / 6) * 0.014 + noise.many(x / 30, y / 30) * 0.05, up = 0.12 + ground * 0.5 + 0.8 * soft[i] - 0.13 * s.fold[i] - 0.1 * s.line[i] + rough, old = noise.many(x / 50, y / 90);
      let col: RGB;
      if (bronze) { const rub = smooth(0.62, 0.98, up + old * 0.12), green = smooth(0.12, 0.6, dark[i] + old * 0.55 + (0.3 - up) * 0.5); col = blend(blend([0.4, 0.285, 0.185], [0.8, 0.6, 0.38], rub), [0.36, 0.53, 0.46], green * 0.65); }
      else if (metal) col = shade([0.62, 0.63, 0.64], 0.78 + 0.3 * up + old * 0.12);
      else { const board = Math.abs((x / (0.16 * u)) % 1) < 0.012 && !q ? 0.8 : 1; col = shade([0.68, 0.65, 0.59], (0.94 + old * 0.18 + noise.at(x, y) * 0.05) * board); if (noise.at((x / 3) | 0, (y / 3) | 0) > 0.985) col = shade(col, 0.55); }
      j.put(i, shade(col, back * (1 - 0.62 * clamp(dark[i] * 1.4 + s.fold[i] * 0.45 + s.line[i] * 0.75))), up);
    }
  },

  enamel(j) {
    const { c, w, h, u, noise } = j, stars = (x: number, y: number) => { const p = 0.085 * u, r = Math.floor(y / p), a = x / p + (r % 2) * 0.5, fx = a - Math.floor(a) - 0.5, fy = y / p - r - 0.5, d = Math.hypot(fx, fy), t = Math.atan2(fy, fx); return c.way.stars === 0 ? d < 0.05 + 0.08 * Math.abs(Math.cos(t * 2.5)) ** 3 : c.way.stars === 1 ? Math.abs(d - 0.17 - 0.06 * Math.cos(t * 4)) < 0.022 || d < 0.05 : false; };
    const s = lay([...j.far.filter((q) => q.part === 'ground'), ...j.near], w, h, { round: 0.022 * u, swell: 0.6, fold: 0.0062 * u, line: 0.0036 * u }), same = alike(s), edge = borders(s, same), wire = 0.0026 * u, r = Math.min(w, h) / 2;
    const inside = (x: number, y: number) => { const X = (x - w / 2) / r, Y = (y - h / 2) / r; if (c.way.shape === 2) return Math.min(0.985 - Math.abs(X), 0.985 - Math.abs(Y)); if (c.way.shape === 1) return 0.985 - Math.hypot(X, Y); return Math.max(...[[0.34, 0.34], [-0.34, 0.34], [0.34, -0.34], [-0.34, -0.34]].map(([a, b]) => 0.62 - Math.hypot(X - a, Y - b)), 0.62 - Math.max(Math.abs(X), Math.abs(Y))); };
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const e = inside(x, y) * r;
      if (e < 0) { const leaf = Math.min(x, y, w - x, h - y) < 0.012 * u; j.put(i, leaf ? shade(GOLD, 0.75) : shade(c.frame.kind === 'gilt' ? GOLD : [0.2, 0.12, 0.075], (c.frame.kind === 'gilt' ? 1 : 1 + 0.25 * noise.one(x / 3, y / 70)) + 0.05 * noise.at(x, y)), 0.95 + smooth(0, -6, e) * 0.05); continue; }
      const q = person(s, i), pool = smooth(0, 0.02, edge[i] / u), blot = noise.many(x / 26, y / 26), spark = noise.one((x + y) / 4, (x - y) / 60);
      if (e < 0.012 * u || edge[i] < wire || s.fold[i] > 0.62 || (q?.text && s.line[i] > 0.5)) { j.put(i, shade(GOLD, 0.93 + 0.1 * noise.one(x / 5, y / 5)), e < 0.012 * u ? 0.9 : 0.66); continue; }
      let col: RGB;
      if (!q) { if (stars(x, y)) { j.put(i, GOLD, 0.6); continue; } col = blend(c.palette.sky, shade(c.palette.sky, 0.45), smooth(0.2, 1, Math.hypot(x - w / 2, y - h / 2) / r)); } else if (q.part === 'halo') { j.put(i, s.line[i] > 0.4 ? rgb('#9c2c22') : GOLD, 0.55); continue; } else col = tint(c.palette, q);
      // Thin over the copper, so the light comes back up through the colour.
      col = shade(col, 0.72 + 0.34 * pool + blot * 0.22 + spark * 0.05); if (q && isFlesh(q)) col = blend(col, [0.93, 0.86, 0.76], 0.45); col = blend(matt(col), [0.17, 0.08, 0.06], s.line[i] * 0.95); if (noise.at(x >> 1, y >> 1) > 0.991) col = shade(col, 0.5);
      j.put(i, col, 0.5 + pool * 0.06 + blot * 0.02);
    }
    return s;
  },

  print(j) {
    const { c, w, h, u, noise, g } = j, night = c.way.night, s = lay([...j.far.filter((q) => q.part === 'ground' || !night), ...j.near], w, h, { round: 0.04 * u, swell: 1, fold: 0.0105 * u, line: 0.0042 * u }), same = alike(s), edge = borders(s, same), paper = c.palette.cloth, ink = c.palette.dark, spot = c.palette.accent;
    const halo = j.near.find((q) => q.part === 'halo' && q.who === 'jesus'), focus: P2 = halo ? middle(halo) : [w / 2, h / 4], pitch = Math.max(5, 0.013 * u), clear = distance(Uint8Array.from(s.id, (v) => (v < 0 || s.pieces[v].rise < 0.16 ? 1 : 0)), w, h), dx = Math.round(g.wobble(2.4)), dy = Math.round(g.wobble(2.4)), dims = (q: Piece) => q.part === 'hair' || q.part === 'dark' || q.part === 'iron' || q.part === 'thorns' || q.part === 'crest' || (q.who === 'soldier' && (q.part === 'mantle' || q.part === 'robe')) || (q.who === 'mary' && q.part !== 'skin' && q.part !== 'halo') || (q.part === 'wood' && !night);
    const red = (i: number) => { const q = person(s, i); return !!q && (c.way.spot === 0 ? q.part === 'halo' : c.way.spot === 1 ? q.who === 'jesus' && q.part === 'robe' : c.way.spot === 2 ? q.part === 'wood' : q.part === 'halo' || q.part === 'crest'); };
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const q = person(s, i), e = edge[i] / u, wob = noise.one(x / 7, y / 7), e0 = 0.0042 + 0.0016 * noise.one(x / 30, y / 30), at = Math.hypot(x - focus[0], y - focus[1]), turn = Math.atan2(y - focus[1], x - focus[0]);
      // Light comes from him, or from the upper left where he is not.
      const gx = (s.deep[Math.min(i + 3, w * h - 1)] - s.deep[Math.max(0, i - 3)]) / 6, gy = (s.deep[Math.min(i + 3 * w, w * h - 1)] - s.deep[Math.max(0, i - 3 * w)]) / 6, lit = gx * 0.7 + gy * 0.7, slope = 1 - smooth(0, 0.036, s.deep[i] / u); let black = 0;
      const lines = (a: number, wide: number) => { const f = a - Math.floor(a); return Math.abs(f - 0.5) * 2 < wide ? 1 : 0; };
      if (!q) {
        const m = 190, ray = c.way.rays === 0 ? lines((turn / (Math.PI * 2)) * m + wob * 0.25, clamp(at / (0.95 * u) + 0.12 + noise.one(turn * 60, at / 40) * 0.3)) : c.way.rays === 1 ? lines(y / pitch + wob * 0.3 + noise.one(x / 90, y / 90), clamp(0.85 - (y / h) * 0.75 + noise.one(x / 30, y / 6) * 0.3)) : 0;
        black = night ? (c.way.rays === 0 ? ray : lines(at / (pitch * 1.25) + wob * 0.2, clamp(0.35 + at / (1.1 * u)))) : ray * (c.way.rays === 0 && at < 0.12 * u ? 0 : 1);
      } else if (dims(q)) { black = 1; if (s.fold[i] > 0.42) black = 0; if (q.part !== 'dark' && lit > 0.22 && slope > 0.2 && lines((x - y) / pitch + wob * 0.2, 0.42 * slope + 0.1)) black = 0; if (q.part === 'wood' && lines(noise.one(x / 60, y / 60) * 3 + (x + y) / (pitch * 1.7), 0.16)) black = 0; if (q.part === 'mantle' && q.who === 'mary' && lines(y / (pitch * 1.5) + wob * 0.2, 0.2 + 0.25 * lit)) black = 0; }
      else { black = s.fold[i] > 0.46 ? 1 : 0; if (lit < -0.12 && lines((x + y) / pitch + wob * 0.25, 0.95 * slope * clamp(-lit * 1.6))) black = 1; if (q.part === 'ground' && lines(y / (pitch * 1.4) + noise.one(x / 50, y / 20) * 1.6, 0.3 + noise.one(x / 20, y / 9) * 0.35)) black = 1; if (q.part === 'stone' && lines(x / pitch + wob * 0.3, 0.24)) black = 1; if (q.part === 'wood' && s.fold[i] < 0.4 && lines((x + y) / (pitch * 1.6) + wob, 0.2)) black = 1; }
      if ((!q || q.rise < 0.16) && clear[i] < 0.011 * u) black = 0; // the knife clears a little room round every figure
      if (s.line[i] > 0.5) black = q && dims(q) ? 0 : 1; if (e < e0) black = q && dims(q) && e < e0 * 0.55 && s.deep[i] > 0 ? 0 : q && s.id[i] >= 0 && dims(q) ? 0 : 1;
      if (q && dims(q) && s.deep[i] < 0.0035 * u) black = 0; // a white line round what is dark, so that black never runs into black
      const worn = noise.many(x / 3, y / 3) * 0.6 + noise.many(x / 40, y / 40), inked = black && worn < 0.52 && noise.at(x, y) < 0.93, fibre = 1 + noise.one(x / 2, y / 2) * 0.02 + noise.many(x / 90, y / 90) * 0.05, under = red(clamp(i + dx + dy * w, 0, w * h - 1) | 0) && noise.at(x, y) < 0.8;
      let col = shade(paper, fibre * 0.97); if (under) col = blend(col, spot, 0.9); if (inked) col = blend(ink, col, 0.04 + 0.05 * Math.max(0, wob)); j.put(i, col, inked ? 0.35 : 0.5);
    }
    return s;
  },

  paint(j) {
    const { c, w, h, u, noise, g } = j, s = lay([...j.far, ...j.near], w, h, { round: 0.045 * u, swell: 1, fold: 0.016 * u, line: 0.0042 * u }), soft = blur(s.high, w, h, 0.004 * u), base = new Float32Array(w * h * 3), cold: RGB = blend([0.25, 0.22, 0.42], [0.12, 0.3, 0.36], c.way.cold), light: RGB = [1, 0.93, 0.74], [lx, ly] = [-0.62 * c.dir, -0.78];
    const at = (x: number, y: number) => soft[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)], step = Math.max(2, Math.round(0.006 * u)), flow = new Float32Array(w * h), away = distance(Uint8Array.from(s.id, (v) => (v < 0 || s.pieces[v].rise < 0.13 ? 1 : 0)), w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const q = person(s, i), gx = at(x + step, y) - at(x - step, y), gy = at(x, y + step) - at(x, y - step); let col: RGB;
      if (!q) { const t = y / h; col = c.way.sky === 0 ? blend(shade(c.palette.sky, 0.6), shade(c.palette.sky, 1.25), smooth(0, 0.8, t)) : c.way.sky === 1 ? blend(c.palette.sky, c.palette.accent, smooth(0.45, 0.8, t + noise.one(x / 200, y / 60) * 0.15) * 0.55) : shade(c.palette.sky, 0.75 + 0.3 * noise.one(x / 160 + y / 90, y / 50)); col = shade(col, 1 - 0.3 * smooth(0.06 * u, 0, away[i])); flow[i] = noise.one(x / 180, y / 90) * 0.8; }
      else {
        const m = -(gx * lx + gy * ly) * -2.6 * (isFlesh(q) ? 0.55 : 1), lit = clamp(0.5 + m); col = tint(c.palette, q); if (q.part === 'halo') { col = shade(col, s.deep[i] / u < 0.012 ? 1.12 : 0.95); flow[i] = Math.atan2(gy, gx) + Math.PI / 2; } else if (q.rise < 0.13) { col = shade(col, 0.85 + 0.25 * noise.one(x / 60, y / 30)); flow[i] = q.part === 'ground' ? noise.one(x / 90, y / 60) * 0.5 : Math.PI / 2; }
        else { col = lit > 0.5 ? blend(col, [clamp(col[0] * 1.3 + 0.08) * light[0], clamp(col[1] * 1.3 + 0.08) * light[1], clamp(col[2] * 1.25 + 0.04)], smooth(0.52, 0.95, lit)) : blend(col, [col[0] * cold[0] * 1.5 + 0.02, col[1] * cold[1] * 1.5 + 0.02, col[2] * cold[2] * 1.25 + 0.07], smooth(0.5, 0.05, lit) * 0.9); col = blend(col, shade(cold, 0.6), s.fold[i] * 0.62); flow[i] = Math.hypot(gx, gy) > 0.012 ? Math.atan2(gy, gx) + Math.PI / 2 : Math.PI / 2 + noise.one(x / 50, y / 50) * 0.7; }
      }
      base[i * 3] = col[0]; base[i * 3 + 1] = col[1]; base[i * 3 + 2] = col[2];
    }
    // Large brushes first, then smaller ones only where the last left something out.
    const wet = canvas(w, h), body = canvas(w, h), first = blend(c.palette.accent, [0.3, 0.2, 0.15], 0.6); wet.fillStyle = css(first); wet.fillRect(0, 0, w, h); body.fillStyle = '#707070'; body.fillRect(0, 0, w, h); wet.lineCap = body.lineCap = 'butt';
    for (const [r, gap, keep] of [[0.03, 0.62, 0], [0.016, 0.62, 0.05], [0.0085, 0.75, 0.075], [0.0048, 0.95, 0.1]]) {
      const now = keep ? wet.getImageData(0, 0, w, h).data : undefined, size = r * u * c.way.brush, spots: P2[] = []; for (let y = 0; y < h; y += size * gap) for (let x = 0; x < w; x += size * gap) spots.push([x + g.wobble(size * 0.5), y + g.wobble(size * 0.5)]); for (let i = spots.length - 1; i > 0; i--) { const k = g.int(0, i); [spots[i], spots[k]] = [spots[k], spots[i]]; }
      for (const [x, y] of spots) {
        const X = clamp(Math.round(x), 0, w - 1), Y = clamp(Math.round(y), 0, h - 1), i = Y * w + X, col: RGB = [base[i * 3], base[i * 3 + 1], base[i * 3 + 2]]; if (now && Math.abs(now[i * 4] / 255 - col[0]) + Math.abs(now[i * 4 + 1] / 255 - col[1]) + Math.abs(now[i * 4 + 2] / 255 - col[2]) < keep * 3) continue;
        // Follow the form for a few steps, and stop where the colour changes.
        let a = flow[i], px = x, py = y; const line: P2[] = [[x, y]], long = keep > 0.08 ? 3 : 5; for (let k = 0; k < long; k++) { px += Math.cos(a) * size * 0.9; py += Math.sin(a) * size * 0.9; if (px < 0 || py < 0 || px >= w || py >= h) break; const o = (py | 0) * w + (px | 0); if (Math.abs(base[o * 3] - col[0]) + Math.abs(base[o * 3 + 1] - col[1]) + Math.abs(base[o * 3 + 2] - col[2]) > 0.22) break; line.push([px, py]); let b = flow[o]; if (Math.cos(b - a) < 0) b += Math.PI; a = b; } if (line.length < 2) line.push([x + Math.cos(a) * size * 0.5, y + Math.sin(a) * size * 0.5]);
        const k = 1 + g.wobble(0.1), hue = g.wobble(0.035), dab: RGB = [clamp(col[0] * k + hue), clamp(col[1] * k), clamp(col[2] * k - hue)], stroke = (pen: typeof wet, style: string, wide: number, off: number) => { pen.strokeStyle = style; pen.lineWidth = wide; pen.beginPath(); trail(pen, off ? line.map(([p, q]) => [p - Math.sin(a) * off, q + Math.cos(a) * off]) : line); pen.stroke(); }, load = 95 + g.next() * 70;
        stroke(wet, css(dab, 0.93), size, 0); stroke(wet, css(shade(dab, 1.13), 0.5), size * 0.16, size * 0.27); stroke(wet, css(shade(dab, 0.84), 0.45), size * 0.14, -size * 0.3); stroke(body, `rgba(${load},${load},${load},.9)`, size, 0); stroke(body, `rgba(235,235,235,.5)`, size * 0.12, size * 0.42); stroke(body, 'rgba(20,20,20,.3)', size * 0.12, size * 0.1);
      }
    }
    // Last, a thin brush for faces, hands and the edges that matter.
    const edge = borders(s, alike(s)), a = wet.getImageData(0, 0, w, h).data, b = body.getImageData(0, 0, w, h).data;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const q = person(s, i), near = q && q.rise > 0.13 ? 1 - smooth(0.0022, 0.0058 + 0.0026 * noise.one(x / 25, y / 25), edge[i] / u) : 0, k = Math.max(s.line[i] * 0.9, near * (0.72 + 0.35 * noise.one(x / 40, y / 40))); j.put(i, matt(blend([a[i * 4] / 255, a[i * 4 + 1] / 255, a[i * 4 + 2] / 255], [0.12, 0.08, 0.14], k)), b[i * 4] / 255); }
  },

  cloth(j) {
    const { c, w, h, u, noise, g } = j, bold = j.near.map((q) => (q.part === 'skin' ? { ...q, lines: q.lines.slice(0, 1) } : q)), s = lay([...j.far.filter((q) => q.part !== 'dark'), ...bold], w, h, { round: 0.02 * u, swell: 1, fold: 0.007 * u, line: 0.005 * u }), same = alike(s), edge = borders(s, same), prints = s.pieces.map((q) => { const r = stream(c.salt, 'cloth', `${q.who}/${q.part}`); return { kind: c.way.prints && (q.part === 'robe' || q.part === 'mantle' || q.part === 'ground' || q.part === 'stone') && q.who !== 'jesus' ? r.int(0, 5) : 9, p: r.range(0.02, 0.034) * u, k: r.pick([0.74, 0.82, 1.22, 1.32]), a: r.range(-0.5, 0.5), warp: r.range(-0.3, 0.3) }; });
    const seam = canvas(w, h); seam.lineCap = 'round'; const thread: RGB = [[0.95, 0.9, 0.78], [0.12, 0.1, 0.12], [0.88, 0.66, 0.24]][c.way.thread] as RGB;
    for (const line of contour(edge, w, h, Math.max(2.5, 0.0072 * u), 2)) { let on = 0; const pts = along(line, 0.0135 * u); for (const { p, a } of pts) { const i = clamp(Math.round(p[1]), 0, h - 1) * w + clamp(Math.round(p[0]), 0, w - 1); if (s.id[i] < 0) continue; const l = 0.0042 * u; seam.strokeStyle = css(shade(thread, 1 + g.wobble(0.12))); seam.lineWidth = 0.0032 * u; const t = a + (on++ % 1 ? 0 : 0.12); seam.beginPath(); seam.moveTo(p[0] - Math.cos(t) * l, p[1] - Math.sin(t) * l); seam.lineTo(p[0] + Math.cos(t) * l, p[1] + Math.sin(t) * l); seam.stroke(); } }
    const sewn = seam.getImageData(0, 0, w, h).data, weave = Math.max(3, 0.0062 * u);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const q = person(s, i), felt = !q || prints[s.id[i]].kind !== 9 || q.part === 'robe', X = x + noise.one(x / 60, y / 60) * 5, Y = y + noise.one(x / 50 + 9, y / 50) * 5, over = (Math.floor(X / weave) + Math.floor(Y / weave)) % 2, tx = Math.sin((X / weave) * Math.PI) ** 2, ty = Math.sin((Y / weave) * Math.PI) ** 2, web = over ? 0.6 + 0.4 * tx : 0.6 + 0.4 * ty;
      let col = q ? tint(c.palette, q) : blend(c.palette.sky, shade(c.palette.sky, 0.78), smooth(0.7, 0, y / h)); 
      if (q) { const t = prints[s.id[i]], a = (x * Math.cos(t.a) + y * Math.sin(t.a)) / t.p, b = (y * Math.cos(t.a) - x * Math.sin(t.a)) / t.p, fa = a - Math.floor(a) - 0.5, fb = b - Math.floor(b) - 0.5, hit = [Math.hypot(fa, fb) < 0.24, Math.abs(fa) < 0.16, Math.abs(fb) < 0.13 || Math.abs(fa) < 0.13, Math.abs(fa + (Math.abs(fb) - 0.25)) < 0.12, Math.hypot(fa, fb) < 0.3 * Math.abs(Math.cos(2 * Math.atan2(fb, fa))) + 0.06, false][t.kind]; if (hit) col = shade(col, t.k); }
      col = shade(col, (felt ? 0.8 + 0.24 * web : 0.95) + noise.at(x, y) * 0.05 + noise.many(x / 70, y / 70) * 0.12);
      const d = edge[i] / u, sew = sewn[i * 4 + 3] / 255; if (s.fold[i] > 0.4) col = blend(col, thread, 0.85 * (0.75 + 0.25 * Math.sin((x + y) / (0.0028 * u)))); col = blend(col, [0.16, 0.1, 0.1], s.line[i] * 0.95);
      // A shadow falls on whatever a patch is sewn over.
      const under = s.id[clamp(i - Math.round(0.003 * u) * (w + 1), 0, w * h - 1) | 0]; if (under > s.id[i] && d < 0.006) col = shade(col, 0.62); col = blend(col, [sewn[i * 4] / 255, sewn[i * 4 + 1] / 255, sewn[i * 4 + 2] / 255], sew);
      j.put(i, matt(col), clamp((q ? 0.35 + Math.min(0.3, q.rise * 0.35) : 0.2) + 0.22 * smooth(0, 0.012, d) + 0.05 * web + Math.max(sew, s.fold[i] > 0.4 ? 1 : 0) * 0.12 - (sew ? 0 : 0.18 * smooth(0.011, 0.007, d) * smooth(0.003, 0.007, d))));
    }
  },

  steel(j) {
    const { c, w, h, u, noise } = j, plaster = /plaster/.test(c.medium), black = /blackened/.test(c.medium), s = lay(j.near.filter((q) => q.part !== 'halo'), w, h, { round: 0.02 * u, swell: 1, fold: 0.0058 * u, line: 0.0048 * u }), ring = lay(j.near.filter((q) => q.part === 'halo'), w, h, { round: 4, swell: 1, fold: 1, line: 0.003 * u }), same = alike(s), edge = borders(s, same), solid = new Float32Array(w * h), gap = 0.0036 * u, rim = 0.03 * u;
    for (let i = 0; i < solid.length; i++) { const x = i % w, y = (i / w) | 0, e = Math.min(x, y, w - x, h - y), q = person(s, i); solid[i] = e < rim ? 1 : q?.part === 'dark' && q.id === 0 ? 0 : q ? (edge[i] < gap || s.fold[i] > 0.6 || s.line[i] > 0.5 ? 0 : 1) : ring.id[i] >= 0 && ring.deep[i] < 0.012 * u ? 1 : 0; }
    // Ties hold the ground line to the frame, as in a stencil.
    for (let x = 0; x < w; x++) for (let y = Math.round(j.v.oy - 0.004 * u); y < Math.min(h, j.v.oy + 0.014 * u); y++) if (y >= 0) solid[y * w + x] = 1;
    const cast = blur(solid, w, h, 0.005 * u), o = Math.round(0.011 * u);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const old = noise.many(x / 34, y / 34), fine = noise.many(x / 4, y / 4);
      if (!solid[i]) { const sh = cast[clamp(y - o, 0, h - 1) * w + clamp(x - (o >> 1), 0, w - 1)], sheet = Math.min(Math.abs(((x / (0.19 * u)) % 1) - 0.5), Math.abs(((y / (0.19 * u)) % 1) - 0.5)); let col: RGB = plaster ? shade([0.86, 0.83, 0.76], 0.95 + old * 0.12 + fine * 0.05) : shade(GOLD, (sheet > 0.49 ? 0.86 : 1) + old * 0.06); j.put(i, shade(col, 1 - 0.6 * sh), 0.1); continue; }
      const him = ((person(s, i)?.who === 'jesus' || person(s, i)?.part === 'cloth') && !black) || (s.id[i] < 0 && ring.id[i] >= 0 && x > rim && y > rim && w - x > rim), q = person(s, i); let col: RGB = black ? shade([0.13, 0.135, 0.145], 1 + old * 0.14 + fine * 0.1) : blend(blend([0.36, 0.17, 0.09], [0.6, 0.29, 0.12], smooth(-0.3, 0.4, old)), [0.2, 0.11, 0.09], smooth(0.12, 0.5, fine * 0.6 - old * 0.5));
      if (him) col = shade([0.7, 0.7, 0.68], 0.88 + 0.12 * noise.one(x / 40, y / 1.5) + old * 0.12); else if (q?.who === 'mary' && !black) col = shade([0.3, 0.36, 0.43], 0.95 + old * 0.3); j.put(i, col, 0.8 + (black || him ? 0 : fine * 0.05));
    }
  },

  abstract(j) {
    const { c, w, h, u, noise, g } = j, horizon = j.v.oy - u * g.range(0.02, 0.3), tilt = g.wobble(0.06), P = c.palette, bodies: { who: Piece['who']; hull: P2[]; arms: P2[][]; legs: P2[][]; head?: [P2, number] }[] = [], pen = canvas(w, h), high = canvas(w, h), ids = [...new Set(j.near.map((q) => q.id))].filter(Boolean);
    // Each person becomes one leaning shape and a disc. What they hold stays as it is.
    for (const id of ids) { const own = j.near.filter((q) => q.id === id), body = own.filter((q) => q.part !== 'halo' && q.part !== 'hair' && q.part !== 'thorns' && q.part !== 'crest'), skull = own.find((q) => q.is === 'face'), limbs = body.filter((q) => q.part === 'robe' || q.part === 'mantle' || q.part === 'cloth' || (q.part === 'skin' && q !== skull)).filter((q) => !q.is); const main = limbs.filter((q) => q.part !== 'skin' || own.some((o) => o.part === 'cloth')); if (!skull && !main.length) continue; bodies.push({ who: own[0].who, arms: own.filter((q) => q.is === 'arm').flatMap((q) => q.shape), legs: own.filter((q) => q.is === 'leg').flatMap((q) => q.shape), hull: main.length ? round(...main.flatMap((q) => q.shape.flat().filter((_, i) => i % 5 === 0).map((p): [P2, number] => [p, 0.4]))) : [], head: skull && [middle(skull), 0.047 * u * c.hand.head] }); }
    const fields: [RGB, P2[]][] = [[P.sky, [[0, 0], [w, 0], [w, h], [0, h]]], [blend(P.sky, P.stone, 0.75), [[0, horizon - 0.34 * u], [w, horizon - 0.34 * u + tilt * w], [w, h], [0, h]]], [P.ground, [[0, horizon], [w, horizon + tilt * w], [w, h], [0, h]]]];
    high.fillStyle = '#606060'; high.fillRect(0, 0, w, h); for (const [col, l] of fields) { pen.fillStyle = css(col); pen.beginPath(); trail(pen, l, true); pen.fill(); }
    const slab = (l: P2[], col: RGB, a: number, up: number) => { pen.globalAlpha = a; pen.fillStyle = css(col); high.fillStyle = css([up, up, up]); for (const p of [pen, high]) { p.beginPath(); trail(p, l, true); p.fill(); } pen.globalAlpha = 1; };
    const col = (who: Piece['who']): RGB => matt(who === 'mary' ? P.mantleMary : who === 'none' ? P.stone : who === 'soldier' ? P.soldier : P[who]), things = (part: string[]) => j.near.filter((q) => q.id === 0 && part.includes(q.part));
    const holds = things(['stone', 'dark']); for (const q of holds) for (const l of q.shape) slab(l, q.part === 'dark' ? shade(P.wood, 1.1) : shade(P.stone, 0.9), 0.92, 0.42);
    for (const q of things(['sun'])) for (const l of q.shape) slab(l, P.accent, 1, 0.5);
    const beams = () => { for (const q of things(['wood'])) for (const l of q.shape) slab(l, P.wood, 0.97, 0.62); }, under = j.n > 9; if (under) beams();
    for (const b of bodies.filter((b) => b.who !== 'jesus')) { for (const l of b.legs) slab(l, shade(col(b.who), 0.82), 1, 0.48); slab(b.hull, col(b.who), 0.88, 0.5); for (const l of b.arms) slab(l, shade(col(b.who), 0.9), 0.95, 0.53); if (b.head) slab(round(b.head), b.who === 'mary' ? P.mary : shade(col(b.who), 1.18), 1, 0.55); }
    if (!under) beams();
    for (const q of things(['robe', 'mantle'])) for (const l of q.shape) slab(l, matt(q.who === 'mary' ? P.mantleMary : P.accent), 1, 0.64);
    for (const q of things(['leather', 'iron', 'rope', 'water', 'metal'])) for (const l of q.shape) slab(l, q.part === 'metal' || q.part === 'water' ? shade(P.mary, 1.3) : P.wood, 0.95, 0.6);
    for (const b of bodies.filter((b) => b.who === 'jesus')) { for (const l of b.legs) slab(l, shade(P.jesus, 0.93), 1, 0.66); slab(b.hull, P.jesus, 0.95, 0.68); for (const l of b.arms) slab(l, shade(P.jesus, 0.93), 0.97, 0.72); if (b.head) { slab(round([b.head[0], b.head[1] * 1.6]), c.way.leaf ? GOLD : P.accent, 1, 0.7); slab(round(b.head), P.jesus, 1, 0.75); } }
    for (const q of things(['cloth'])) for (const l of q.shape) slab(l, [0.97, 0.95, 0.9], 0.92, 0.7);
    // The one face there is, on Veronica's cloth, comes last, with the dice.
    for (const q of j.near.filter((q) => q.id === 0 || !ids.includes(q.id)).filter((q) => q.part === 'thorns' || q.part === 'hair')) for (const l of q.shape) slab(l, P.wood, 0.9, 0.75);
    if (j.n === 5) { const cloth = things(['cloth'])[0]; if (cloth) { const m = middle(cloth); slab(round([m, 0.05 * u]), c.way.leaf ? GOLD : P.accent, 1, 0.8); slab(round([m, 0.031 * u]), P.jesus, 1, 0.82); } }
    const a = pen.getImageData(0, 0, w, h).data, b = high.getImageData(0, 0, w, h).data, weave = 3.2;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      // Edges wander, and one colour has been dragged thinly over another.
      const k = c.way.edge * 0.005 * u, X = clamp(Math.round(x + noise.many(x / 22, y / 22) * k), 0, w - 1), Y = clamp(Math.round(y + noise.many(x / 22 + 50, y / 22) * k), 0, h - 1), o = (Y * w + X) * 4, drag = noise.many(x / 70, y / 9), scum = smooth(0.12, 0.5, drag + noise.many(x / 6, y / 3) * 0.5), web = Math.sin((x / weave) * Math.PI) * Math.sin((y / weave) * Math.PI);
      let col: RGB = [a[o] / 255, a[o + 1] / 255, a[o + 2] / 255]; const leaf = c.way.leaf && golden(col) > 0.6; col = leaf ? shade(GOLD, 0.97 + 0.06 * noise.one(x / 9, y / 9)) : matt(blend(shade(col, 0.94 + 0.12 * noise.many(x / 45, y / 45)), blend(shade(col, 1.3), P.sky, 0.3), scum * 0.42)); j.put(i, leaf ? col : shade(col, 1 + web * 0.035), b[o] / 255 + web * 0.05 + (drag + noise.many(x / 6, y / 3) * 0.5) * 0.14);
    }
  },
};
const middle = (q: Piece): P2 => { const l = q.shape[0]; return [l.reduce((a, p) => a + p[0], 0) / l.length, l.reduce((a, p) => a + p[1], 0) / l.length]; };
const sample = (a: Float32Array, step: number) => { const out: number[] = []; for (let i = 0; i < a.length; i += step) out.push(a[i]); return out; };
/** Drops points that lie within `t` of the line between their neighbours. */
function thin(l: P2[], t: number): P2[] { if (l.length < 3) return l; const [ax, ay] = l[0], [bx, by] = l[l.length - 1], d = Math.hypot(bx - ax, by - ay) || 1; let k = 0, m = 0; l.forEach(([x, y], i) => { const e = Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / d; if (e > m) { m = e; k = i; } }); return m <= t ? [l[0], l[l.length - 1]] : [...thin(l.slice(0, k + 1), t).slice(0, -1), ...thin(l.slice(k), t)]; }

/** The strip with the writing, in the stuff of the picture or on a plate of its own. */
function strip(j: Job, top: number, tall: number, put: Job['put']) {
  const { c, w, u, noise } = j, p = c.plate, { mark, words } = caption(c, j.n), pen = canvas(w, tall), wide = p.at === 'joined' ? w : w * (p.wide / Math.max(p.wide, 1)), text = p.caps ? words.toUpperCase() : words, dot = mark && words ? (c.numerals === 'arabic' || c.artist === 'print' || c.artist === 'abstract' ? '\u2002' : ' · ') : '', gap = p.caps ? 0.06 : 0.01;
  // In one line if it can be read so, or else in two.
  pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillStyle = '#fff'; const full = `${mark}${dot}${text}`, set = (size: number) => { pen.font = `${size}px ${p.face}`; pen.letterSpacing = `${size * gap}px`; }, room = wide * 0.93;
  let lines = [full], size = tall * (words ? 0.5 : 0.62); set(size); let k = Math.min(1, room / pen.measureText(full).width);
  if (k < 0.72) { const parts = full.split(/(?<!·) /); let best = 1e9; for (let i = 1; i < parts.length; i++) { const a = parts.slice(0, i).join(' '), b = parts.slice(i).join(' '), m = Math.max(pen.measureText(a).width, pen.measureText(b).width); if (m < best) { best = m; lines = [a, b]; } } size = tall * 0.37; set(size); k = Math.min(1, room / Math.max(...lines.map((l) => pen.measureText(l).width))); }
  size *= k; set(size); lines.forEach((l, i) => pen.fillText(l, w / 2, tall * 0.52 + (i - (lines.length - 1) / 2) * size * 1.16)); const ink = pen.getImageData(0, 0, w, tall).data, colour = rgb(p.ink);
  const tiles = Math.max(5, (c.way.size ?? 0.014) * u);
  for (let y = 0; y < tall; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, m = ink[i * 4 + 3] / 255, e = Math.min(x - (w - wide) / 2, (w + wide) / 2 - x, y, tall - 1 - y), old = noise.many(x / 60, y / 40), fine = noise.at(x, y); let col: RGB, up = 0.5, letter = colour;
    switch (p.ground) {
      case 'brass': col = shade([0.72, 0.53, 0.26], 0.9 + old * 0.22 + noise.one(x / 60, y / 1.3) * 0.05); break;
      case 'board': col = shade(blend(c.palette.accent, [0.1, 0.05, 0.05], 0.45), 1 + old * 0.2); if (e > 0.012 * w && e < 0.018 * w) { col = GOLD; } break;
      case 'stone': col = shade(c.palette.stone, 1 + old * 0.1 + fine * 0.035); up = 0.62; break;
      case 'oak': col = wooden(shade(c.palette.wood, 0.56 + noise.one(x / 90, y / 2.2) * 0.16 + noise.one(x / 200, y / 7) * 0.12)); break;
      case 'paper': col = shade(c.palette.cloth, 0.97 + old * 0.05 + noise.one(x / 2, y / 2) * 0.02); break;
      case 'enamel': col = shade(c.palette.sky, 0.72 + old * 0.22); if (e < 0.008 * w) col = GOLD; break;
      case 'steel': col = shade(/blackened/.test(c.medium) ? [0.13, 0.135, 0.145] : [0.46, 0.22, 0.105], 1 + old * 0.2 + fine * 0.05); up = 0.8; letter = /plaster/.test(c.medium) ? [0.86, 0.83, 0.76] : GOLD; break;
      case 'cloth': { const s = Math.max(3, 0.0062 * u), web = (Math.floor(x / s) + Math.floor(y / s)) % 2 ? Math.sin((x / s) * Math.PI) ** 2 : Math.sin((y / s) * Math.PI) ** 2; col = shade(c.palette.ground, (0.8 + 0.25 * web) * (0.95 + old * 0.12)); up = 0.3 + web * 0.06; break; }
      case 'cast': { const b: RGB = /bronze/.test(c.medium) ? [0.43, 0.31, 0.2] : /aluminium/.test(c.medium) ? [0.56, 0.57, 0.58] : [0.65, 0.62, 0.565]; col = shade(b, 0.9 + old * 0.2 + fine * 0.04); letter = shade(b, 1.55); up = 0.35 + noise.many(x / 5, y / 5) * 0.03; break; }
      case 'tiles': { const X = x / tiles, Y = y / tiles, fx = X + (Math.floor(Y) % 2) * 0.5, edge = Math.max(Math.abs(fx - Math.floor(fx) - 0.5), Math.abs(Y - Math.floor(Y) - 0.5)), n = noise.at(Math.floor(fx), Math.floor(Y)), dark = grey(colour) > 0.45, b: RGB = dark ? shade(c.palette.sky, 0.55) : [0.84, 0.79, 0.68]; col = edge > 0.44 ? [0.27, 0.24, 0.2] : shade(b, 1 + n * 0.14); letter = edge > 0.44 ? shade(colour, 0.6) : shade(colour, 1 + n * 0.08); up = edge > 0.44 ? 0.3 : 0.7 + n * 0.05; break; }
      default: col = shade([0.93, 0.92, 0.89], 0.98 + old * 0.03);
    }
    if (e < 0) { put((top + y) * w + x, [0.5, 0.5, 0.5], 0.5); continue; }
    put((top + y) * w + x, blend(col, letter, m), clamp(up + (p.cut === 'in' ? -0.3 : p.cut === 'up' ? 0.3 : 0) * m));
  }
}

/** How tall the whole sheet is, against its width. */
export const tallOf = (c: Commission) => 1 / c.aspect + c.plate.tall;
/** Paints station `n`, from 0, on a sheet `w` pixels wide. */
export function paint(c: Commission, n: number, w: number): Art {
  const picture = Math.round(w / c.aspect), tall = Math.round(w * c.plate.tall), h = picture + tall, data = new Uint8ClampedArray(w * h * 4), g = stream(c.salt, 'stations', c.artist, n), scene = sceneOf(n, c.hand, g);
  // Between everything and what matters most, and always all of what matters.
  const f = scene.focus, t = c.close, box = [mix(-0.03, f[0], t), t < 0.82 ? -0.06 : mix(-0.055, f[1], t), mix(1.03, f[2], t), mix(1.0, f[3], t)], m = 0.02, k = Math.min(w / (box[2] - box[0] + m), picture / (box[3] - box[1] + m)), dir = n === 11 ? 1 : c.dir, low = (box[1] + box[3]) / 2 - picture / k / 2, foot = Math.max(-0.075, Math.min(low, box[3] + m - picture / k)); // what room is left over goes below, down to the ground, and then above
  const v: View = { w, h: picture, k, ox: w / 2 - (dir * k * (box[0] + box[2])) / 2, oy: picture + foot * k, dir };
  const noise = noiseOf(g.int(1, 1 << 30)), put = (i: number, [r, gr, b]: RGB, high: number) => { data[i * 4] = r * 255; data[i * 4 + 1] = gr * 255; data[i * 4 + 2] = b * 255; data[i * 4 + 3] = 255 * clamp(high) + noise.at(i % w, (i / w) | 0) * 0.5; }, job: Job = { c, n, g, scene, v, w, h: picture, u: k, noise, put, far: placed(v, scene.far), near: placed(v, scene.pieces) };
  const s = PAINT[c.artist](job); strip(job, picture, tall, put); if (s) weather(c, s, data, w, h, picture, k, c.plate.at === 'joined' ? -1 : Math.max(0, (w * (1 - c.plate.wide)) / 2), stream(c.salt, 'stations', c.artist, n, 'age'));
  return { w, h, picture, data, reads: scene.reads };
}


/** The same picture with light on it, for a flat page. `from` is the direction to the lamp: x to the right, y up, z towards us. */
export function lit(c: Commission, a: Art, from: [number, number, number]): ImageData {
  const { w, h, data } = a, out = new ImageData(w, h), l = Math.hypot(...from), [lx, ly, lz] = from.map((q) => q / l), k = (RELIEF[c.artist] * w) / 255 / 2, gilt = gilded(c), shiny = c.artist === 'enamel' ? 0.5 : c.artist === 'cast' ? (/concrete/.test(c.medium) ? 0.02 : 0.28) : c.artist === 'mosaic' ? 0.3 : 0.06, hx = lx, hy = ly, hz = lz + 1, hl = Math.hypot(hx, hy, hz), level = lz * 0.62 + 0.42;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const at = (X: number, Y: number) => data[(clamp(Y, 0, h - 1) * w + clamp(X, 0, w - 1)) * 4 + 3], dx = (at(x + 1, y) - at(x - 1, y)) * k, dy = (at(x, y + 1) - at(x, y - 1)) * k, n = 1 / Math.hypot(dx, dy, 1), nx = -dx * n, ny = dy * n, d = Math.max(0, nx * lx + ny * ly + n * lz), s = Math.max(0, (nx * hx + ny * hy + n * hz) / hl), r = data[i * 4] / 255, g = data[i * 4 + 1] / 255, b = data[i * 4 + 2] / 255, au = gilt ? golden([r, g, b]) : 0;
    const base = (0.42 + 0.62 * d) / level, glint = au ? 0.5 + 1.1 * s ** 14 : 0, e = mix(base, glint * (0.35 + 0.65 * base), au * 0.75), spec = shiny * s ** 40 * (1 - au); out.data[i * 4] = 255 * (r * e + spec); out.data[i * 4 + 1] = 255 * (g * e + spec); out.data[i * 4 + 2] = 255 * (b * e + spec); out.data[i * 4 + 3] = 255;
  }
  return out;
}
