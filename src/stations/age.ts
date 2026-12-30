/**
 * What the years do to a station. Each material fails in its own way: plaster flakes to white, oak splits along the grain, enamel chips to the copper. It works on the
 * finished sheet, colour and height together, so that what has gone catches the light like the rest. Faces are spared, or nobody could tell what is happening.
 */
import type { Rng } from '../rng';
import type { Artist, Commission } from './commission';
import { blend, canvas, clamp, golden, grey, hollow, matt, mix, noiseOf, shade, smooth, type RGB, type Sheet } from './raster';
import type { P2 } from './shape';

/** The year it is in the cathedral. */
const NOW = 2026;
/** 0 for something that still looks as it was made, up to 1. The later artists use sound materials and have had no time to come to grief. */
export const ageOf = (artist: Artist, year: number) => (artist in AGEING ? clamp(0.3 + (NOW - year) / 190, 0, 1) : 0);

interface Spot { x: number; y: number; i: number; col: RGB; /** Height, 0 to 1. */ up: number; /** Whether it is gold leaf, and must still be after a little dirt. */ gold: boolean; /** Pixels from the edge of the picture, or of the plate. */ e: number; /** How far it lies below what is around it. */ low: number; /** How much it faces upwards, where dust settles. */ ledge: number; /** 1 on a face or a letter. */ calm: number; plate: boolean }
interface Kit { c: Commission; s: Sheet; w: number; h: number; picture: number; u: number; old: number; g: Rng; noise: ReturnType<typeof noiseOf>; each: (f: (q: Spot) => void) => void; /** Slow noise, with so many waves across the width and down it, worked out once on a coarse grid. */ soft: (across: number, down: number, from?: number) => (q: Spot) => number; calmAt: (x: number, y: number) => number }

const film = (a: RGB, tint: RGB, k: number): RGB => [a[0] * mix(1, tint[0], k), a[1] * mix(1, tint[1], k), a[2] * mix(1, tint[2], k)];
const DUST: RGB = [0.56, 0.52, 0.45];

/** Lines of uneven width drawn on a sheet of their own, 0 to 1. */
function lines(k: Kit, list: { l: P2[]; wide: (t: number) => number }[]): Uint8ClampedArray {
  const x = canvas(k.w, k.h); x.strokeStyle = '#fff'; for (const { l, wide } of list) for (let i = 0; i + 1 < l.length; i++) { x.lineWidth = Math.max(0.35, wide(i / (l.length - 1))); x.beginPath(); x.moveTo(...l[i]); x.lineTo(...l[i + 1]); x.stroke(); }
  return x.getImageData(0, 0, k.w, k.h).data;
}
/** A crack that sets out at an angle and never quite keeps to it. */
function wander(g: Rng, from: P2, angle: number, long: number, step: number, stray: number): P2[] { const l: P2[] = [from]; let a = angle; for (let d = 0; d < long; d += step) { a += (angle - a) * 0.25 + g.wobble(stray); const [x, y] = l[l.length - 1]; l.push([x + Math.cos(a) * step, y + Math.sin(a) * step]); } return l; }
/** How far, in pixels, each point is from the nearest line of a net of fine cracks. */
function net({ noise, w, h }: Kit, size: number): (x: number, y: number) => number {
  const cw = Math.ceil(w / size) + 5, ch = Math.ceil(h / size) + 5, at = new Float32Array(cw * ch * 2); for (let y = 0, i = 0; y < ch; y++) for (let x = 0; x < cw; x++) { at[i++] = x + 0.5 + 0.45 * noise.at(x, y); at[i++] = y + 0.5 + 0.45 * noise.at(x + 71, y + 13); }
  return (x, y) => {
    const X = clamp(x / size + 2, 1, cw - 2.01), Y = clamp(y / size + 2, 1, ch - 2.01), cx = X | 0, cy = Y | 0; let a = 99, b = 99;
    for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) { const o = (j * cw + i) * 2, dx = at[o] - X, dy = at[o + 1] - Y, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    return ((Math.sqrt(b) - Math.sqrt(a)) * size) / 2;
  };
}
/** Somewhere that is not a face. */
function free(k: Kit, tall = k.picture): P2 { let p: P2 = [0, 0]; for (let i = 0; i < 12; i++) { p = [k.g.range(0.02, 0.98) * k.w, k.g.range(0.02, 0.98) * tall]; if (k.calmAt(...p) < 0.2) break; } return p; }

const AGEING: Partial<Record<Artist, (k: Kit) => void>> = {
  plaster(k) {
    const { g, w, picture, u, old, noise, s } = k, split = lines(k, Array.from({ length: g.int(1, 2) + (old > 0.75 ? 1 : 0) }, () => { const side = g.chance(0.5); return { l: wander(g, side ? [g.chance(0.5) ? 0 : w, g.range(0.1, 0.9) * picture] : [g.range(0.1, 0.9) * w, g.chance(0.6) ? picture : 0], 0, 0, 1, 0), side }; }).map(({ l: [p], side }) => ({ l: wander(g, p, side ? (p[0] ? Math.PI : 0) + g.wobble(0.5) : (p[1] ? -Math.PI / 2 : Math.PI / 2) + g.wobble(0.5), g.range(0.25, 0.8) * w, 0.012 * w, 0.42), wide: (t: number) => w * 0.0026 * (1 - t * 0.8) })));
    const f0 = k.soft(11, 11), f1 = k.soft(5, 5, 3), f2 = k.soft(3, 3), f3 = k.soft(7, 3);
    const crazed = net(k, w * 0.024);
    k.each((q) => {
      const X = q.x / w, Y = q.y / w, crack = split[q.i * 4 + 3] / 255, rim = q.plate || s.id[q.i] < 0 ? 0 : smooth(0.011, 0.002, s.deep[q.i] / u) * smooth(0.35, 0.6, q.up);
      const near = smooth(0.03, 0, q.e / w) * 0.12 + (q.plate ? 0 : smooth(0.12, 0, (picture - q.y) / w) * 0.1), flake = f0(q) * 0.62 + noise.many(X * 47, Y * 47, 2) * 0.42 + rim * 0.17 + (q.up - 0.55) * 0.16 + near + crack * 0.4 - q.calm * 0.4 - (q.plate ? 0.12 : 0), at = 0.47 - 0.13 * old;
      if (flake > at && !q.gold) { // down to the white, which has had time to get dirty; the paint round it lifts
        const deep = smooth(at, at + 0.05, flake); q.col = blend([0.42, 0.35, 0.27], shade([0.8, 0.75, 0.64], 0.86 + 0.2 * noise.many(X * 60, Y * 60, 2)), deep); q.up -= 0.055 * deep; if (flake > at + 0.3) { q.col = shade(q.col, 0.9); q.up -= 0.05; }
      } else if (q.gold && flake > at - 0.05 - 0.03 * old) { const clay = smooth(at + 0.12, at + 0.17, flake); q.col = blend([0.4, 0.19, 0.11], [0.74, 0.68, 0.56], clay); q.gold = false; q.up -= 0.02 + 0.02 * clay; }
      else { const where = smooth(-0.15, 0.25, f1(q)) * (1 - q.calm), fine = where && where * smooth(0.9, 0.2, crazed(q.x + 6 * noise.one(X * 40, Y * 40), q.y + 6 * noise.one(X * 40 + 9, Y * 40))); q.col = shade(q.col, 1 - 0.34 * fine * old); q.up -= 0.012 * fine; q.col = blend(q.col, Array(3).fill(grey(q.col)) as RGB, q.gold ? 0 : 0.16 * old); }
      // Varnish gone brown, smoke from the candles, dust on whatever sticks out.
      q.col = film(q.col, [0.8, 0.7, 0.5], old * (0.55 + 0.5 * f2(q))); q.col = shade(q.col, 1 - old * (0.55 * q.low + 0.16 * smooth(0.5, 0, Y) + 0.12 * f3(q))); if (!q.gold) q.col = blend(q.col, DUST, q.ledge * 0.42 * old);
      if (crack > 0.2) { q.col = shade(q.col, 1 - 0.8 * crack); q.gold = false; q.up -= 0.12 * crack; }
    });
  },

  mosaic(k) { // what has fallen out is left out as it is laid: see `mosaic` in artists.ts
    const { w, old, noise } = k;
    const f0 = k.soft(15, 15, 20), f1 = k.soft(4, 4);
    k.each((q) => {
      const X = q.x / w, Y = q.y / w, joint = smooth(0.5, 0.35, q.up), salt = smooth(0.3, 0.55, f0(q) * 0.7 + noise.many(X * 70, Y * 70, 2) * 0.4 + 0.3 * smooth(0.12, 0, q.e / w) + 0.16 * joint - 0.06) * (1 - 0.6 * q.calm); // most of it creeps out of the joints, or it would look like clouds
      q.col = shade(q.col, 1 - old * (0.3 * joint + 0.22 * clamp(0.4 + f1(q)))); q.col = film(q.col, [0.82, 0.74, 0.58], old * 0.7); if (!q.gold || salt > 0.5) { if (salt > 0.5) q.gold = false; q.col = blend(q.col, [0.7, 0.67, 0.6], salt * (0.25 + 0.3 * joint) * old); }
    });
  },

  stone(k) {
    const { g, w, h, u, old, noise, s } = k, rust: P2 | undefined = g.chance(0.45) ? [g.pick([0.06, 0.94]) * w, g.range(0.02, 0.5) * k.picture] : undefined, split = lines(k, g.chance(0.5 * old) ? [{ l: wander(g, [g.pick([0, w]), g.range(0.1, 0.9) * h], 0, 0, 1, 0), wide: () => 0 }].map(({ l: [p] }) => ({ l: wander(g, p, (p[0] ? Math.PI : 0) + g.wobble(0.8), g.range(0.2, 0.6) * w, 0.014 * w, 0.4), wide: (t: number) => w * 0.0032 * (1 - 0.8 * t) })) : []);
    const f0 = k.soft(14, 14), f1 = k.soft(5, 5);
    k.each((q) => {
      const X = q.x / w, Y = q.y / w, crack = split[q.i * 4 + 3] / 255, rough = f0(q) * 0.6 + noise.many(X * 60, Y * 60, 2) * 0.4, corner = smooth(0.022, 0, q.e / w), rim = q.plate || s.id[q.i] < 0 ? 0 : smooth(0.008, 0.001, s.deep[q.i] / u) * smooth(0.45, 0.7, q.up);
      const bite = rough + corner * 0.34 + rim * 0.2 - q.calm * 0.4, at = 0.5 - 0.12 * old;
      if (bite > at) { const d = smooth(at, at + 0.06, bite); q.up -= (0.1 + 0.25 * corner) * d; q.col = blend(q.col, shade(k.c.palette.stone, 0.95 + 0.16 * noise.many(X * 80, Y * 80, 2)), d * 0.8); q.gold = q.gold && d < 0.5; }
      if (q.gold && noise.many(X * 26, Y * 26) > 0.22 - 0.2 * old) { q.gold = false; q.col = shade(k.c.palette.stone, 0.82); }
      // Dirt runs down from every ledge and stays where nobody can wipe.
      const run = smooth(0.05, 0.5, noise.one(X * 46, Y * 2.2) * 0.6 + noise.one(X * 17, Y * 1.1) * 0.6) * (0.35 + 0.65 * smooth(0.5, 0, Y)), grime = clamp(1.5 * q.low + 0.42 * run + 0.3 * f1(q) + 0.28 * corner) * (1 - 0.45 * q.calm); q.col = q.gold ? shade(q.col, 0.94) : blend(q.col, [0.235, 0.205, 0.165], grime * 0.68 * old);
      if (!q.gold) { q.col = film(q.col, [0.86, 0.78, 0.62], old * 0.5); q.col = blend(q.col, DUST, q.ledge * 0.3 * old); q.up += noise.many(X * 90, Y * 90, 2) * 0.035 * old; }
      if (rust) { const dx = Math.abs(q.x - rust[0] - 4 * noise.one(3, Y * 20)) / w, dy = (q.y - rust[1]) / w; if (dy > -0.012) { const m = smooth(0.012 + 0.03 * smooth(0, 0.1, dy), 0, dx) * smooth(0.34, 0, dy); q.col = blend(q.col, [0.47, 0.25, 0.11], m * 0.55 * old); } } // an iron cramp, behind
      if (crack > 0.1) { q.col = shade(q.col, 1 - 0.75 * crack); q.up -= 0.2 * crack; }
    });
  },

  enamel(k) {
    const { g, w, u, old, noise } = k, chips = Array.from({ length: Math.round(g.range(4, 9) * old) }, () => { const [x, y] = free(k), r = g.range(0.007, 0.024) * w * (g.chance(0.3) ? 1.8 : 1); return { x, y, r, spin: g.range(0, 99) }; });
    const marks = lines(k, Array.from({ length: Math.round(9 * old) }, () => { const p = free(k); return { l: wander(g, p, g.range(0, 6.28), g.range(0.03, 0.16) * w, 0.03 * w, 0.06), wide: () => 0.5 }; }));
    const f0 = k.soft(4, 4, 5), f1 = k.soft(3, 3);
    const crazed = net(k, w * 0.05);
    k.each((q) => {
      const X = q.x / w, Y = q.y / w, board = q.up > 0.94 && !q.plate; if (board) { q.col = shade(q.col, 0.88 + 0.2 * noise.many(X * 20, Y * 20)); return; }
      let chip = -9; if (!q.plate) for (const c of chips) { const dx = q.x - c.x, dy = q.y - c.y; if (Math.abs(dx) > c.r * 2 || Math.abs(dy) > c.r * 2) continue; const a = Math.atan2(dy, dx); chip = Math.max(chip, 1 - Math.hypot(dx, dy) / (c.r * (0.85 + 0.45 * noise.one(c.spin + Math.cos(a) * 1.9, c.spin + Math.sin(a) * 1.9)))); }
      else chip = smooth(0.012, 0, q.e / w) * 0.6 + noise.many(X * 30, Y * 30) - 0.75 - q.calm;
      chip -= q.calm * 0.8;
      if (chip > 0) { // through the pale glass underneath to copper, going green
        const wall = smooth(0.4, 0.26, chip); q.gold = false; q.col = blend(blend([0.46, 0.24, 0.14], [0.24, 0.29, 0.23], 0.8 * smooth(0.1, 0.4, noise.many(X * 50, Y * 50, 2))), [0.7, 0.66, 0.57], wall * 0.85); q.col = shade(q.col, 0.85 + 0.3 * noise.many(X * 90, Y * 90, 2)); q.up = mix(0.12, 0.34, wall); return;
      }
      if (q.gold && noise.many(X * 34, Y * 34) + 0.3 * noise.at(q.x, q.y) > 0.37 - 0.17 * old) { q.gold = false; q.col = shade([0.43, 0.245, 0.13], 0.9 + 0.3 * noise.many(X * 70, Y * 70, 2)); }
      if (!q.gold) { const where = smooth(0.02, 0.3, f0(q)) * (1 - q.calm), hair = where && where * smooth(0.8, 0.1, crazed(q.x, q.y)); q.col = blend(q.col, [0.2, 0.16, 0.13], 0.5 * hair * old); q.col = blend(q.col, [0.7, 0.68, 0.64], (marks[q.i * 4 + 3] / 255) * 0.4); q.col = film(q.col, [0.86, 0.79, 0.66], old * (0.5 + 0.3 * f1(q))); }
      q.col = shade(q.col, 1 - old * 0.4 * smooth(0.02 * u, 0, q.e) * (q.plate ? 0 : 1));
    });
  },

  print(k) {
    const { g, w, h, old, noise } = k, side = g.pick([0, 0, 1, 2]), tide = g.chance(0.6) ? g.range(0.07, 0.26) : 0, spots = Array.from({ length: Math.round(g.range(45, 130) * old) }, () => { const near = g.chance(0.5); return { x: g.range(0, 1) * w, y: near ? h * (1 - g.next() ** 2 * 0.5) : g.range(0, h), r: w * (0.0016 + 0.0075 * g.next() ** 3) }; }), fox = new Float32Array(w * h), paper = k.c.palette.cloth, ink = grey(k.c.palette.dark);
    for (const p of spots) for (let y = Math.max(0, Math.floor(p.y - p.r * 3)); y < Math.min(h, p.y + p.r * 3); y++) for (let x = Math.max(0, Math.floor(p.x - p.r * 3)); x < Math.min(w, p.x + p.r * 3); x++) { const d = Math.hypot(x - p.x, y - p.y) / p.r; fox[y * w + x] += 0.75 * Math.exp(-d * d * 1.2) + 0.22 * Math.exp(-d * d * 0.35); }
    const crease = g.chance(0.45) ? lines(k, [{ l: wander(g, [g.pick([0, w]), g.range(0.05, 0.3) * h], 0, 0, 1, 0), wide: () => 0 }].map(({ l: [p] }) => ({ l: wander(g, p, p[0] ? Math.PI * 1.25 : -Math.PI * 0.25, 0.42 * w, 0.03 * w, 0.03), wide: () => 1.3 }))) : undefined;
    const f0 = k.soft(4, 4), f1 = k.soft(9, 9), f2 = k.soft(5, 5, 40);
    k.each((q) => {
      const X = q.x / w, Y = q.y / w, black = grey(q.col) < mix(ink, grey(paper), 0.35) && Math.max(...q.col) - Math.min(...q.col) < 0.16, tone = Math.max(...q.col) - Math.min(...q.col) > 0.3, cloud = f0(q);
      if (tone) q.col = blend(q.col, paper, 0.3 * old + 0.12 * cloud); if (black) q.col = blend(q.col, [0.3, 0.24, 0.18], 0.24 * old + 0.2 * smooth(0.2, 0.5, f1(q)));
      // Cheap card has burnt the paper from its edges in; damp has left rust-coloured spots, and a line where it stopped.
      const burnt = clamp(0.4 + 0.6 * smooth(0.1 + 0.05 * cloud, 0, q.e / w) + 0.35 * cloud) * old; q.col = film(q.col, [0.83, 0.665, 0.42], black ? 0 : burnt); q.col = film(q.col, [0.62, 0.38, 0.19], black ? 0 : clamp(fox[q.i]) * 0.75 * (1 - 0.6 * q.calm));
      if (tide) { const from = [h - q.y, q.x, w - q.x][side] / w, line = tide + 0.05 * f2(q) + 0.012 * noise.one(X * 40, Y * 40), d = line - from; if (!black) { q.col = film(q.col, [0.6, 0.42, 0.24], 0.55 * smooth(-0.003, 0.001, d) * smooth(0.02, 0, d)); if (d > 0) q.col = film(q.col, [0.9, 0.83, 0.68], 0.6); } }
      if (crease) { const m = crease[q.i * 4 + 3] / 255; q.col = blend(q.col, black ? shade(paper, 0.72) : shade(q.col, 0.72), m * 0.7); }
      q.col = shade(q.col, 1 + 0.05 * noise.one(X * 5, Y * 1.6)); // it no longer lies flat
    });
  },

  oak(k) {
    const { g, w, h, picture, old, noise } = k, joints = Array.from({ length: g.int(1, 2) }, (_, i) => w * (i ? g.range(0.62, 0.8) : g.range(0.24, 0.42))), dark = grey(k.c.palette.wood);
    const split = lines(k, [
      ...Array.from({ length: Math.round(g.range(2, 5) * old) }, () => { const top = g.chance(0.55), long = g.range(0.14, 0.62) * picture, wide = g.range(0.003, 0.0085) * w; let x = g.range(0.05, 0.95) * w; for (let t = 0; t < 8 && k.calmAt(x, top ? long / 2 : picture - long / 2) > 0.2; t++) x = g.range(0.05, 0.95) * w; return { l: wander(g, [x, top ? 0 : picture], top ? Math.PI / 2 : -Math.PI / 2, long, 0.02 * w, 0.1), wide: (t: number) => wide * (1 - t) ** 0.7 }; }),
      ...joints.map((x) => ({ l: [[x, 0], [x + 0.001 * w, picture * 0.5], [x, picture]] as P2[], wide: () => 0.0018 * w })),
    ]);
    const worm = canvas(w, h); worm.fillStyle = '#fff'; for (let i = 0; i < g.int(2, 4); i++) { const [x, y] = free(k), r = g.range(0.02, 0.09) * w; for (let n = g.int(5, 22) * old; n > 0; n--) { const a = g.range(0, 6.28), d = r * Math.abs(g.wobble(1) + g.wobble(1)) * 0.6, p: P2 = [x + Math.cos(a) * d * 0.7, y + Math.sin(a) * d * 1.5]; if (k.calmAt(...p) > 0.5) continue; worm.beginPath(); worm.arc(p[0], p[1], w * g.range(0.0011, 0.0018), 0, 7); worm.fill(); } } const holes = worm.getImageData(0, 0, w, h).data;
    const f0 = k.soft(6, 2.4), f1 = k.soft(16, 16), f2 = k.soft(8, 8, 7);
    k.each((q) => {
      const X = q.x / w, Y = q.y / w, gap = split[q.i * 4 + 3] / 255, hole = holes[q.i * 4 + 3] / 255, patch = f0(q), grain = noise.one(X * 130, Y * 5);
      const knock = f1(q) * 0.6 + noise.many(X * 55, Y * 40, 2) * 0.35 + smooth(0.02, 0, q.e / w) * 0.33 + (q.up - 0.7) * 0.2 - q.calm * 0.4;
      if (q.gold && (q.plate ? noise.many(X * 40, Y * 40, 2) > 0.4 : noise.many(X * 24, Y * 24) + 0.4 * q.low > 0.3 - 0.36 * old)) { q.gold = false; q.col = [dark * 0.95, dark * 0.62, dark * 0.42]; }
      if (!q.gold) {
        // The red goes out of oak and leaves it grey-brown: nearly black where polish and smoke have gathered, pale where hands and dusters reach.
        const l = grey(q.col); q.col = blend(q.col, [l * 1.17, l * 0.97, l * 0.73], 0.72 * old); const rub = smooth(0.62, 0.95, q.up) * (0.55 + 0.6 * patch); q.col = shade(q.col, 1 - 0.32 * old + 0.62 * old * rub + 0.12 * patch); q.col = blend(q.col, [0.066, 0.05, 0.036], old * clamp(1.7 * q.low + 0.42 * smooth(0.45, 0.14, q.up) + 0.12 * patch)); q.col = shade(q.col, 1 + 0.16 * old * grain); q.up -= 0.02 * old * smooth(0.1, 0.6, grain);
        q.col = blend(q.col, [0.4, 0.365, 0.31], old * clamp(0.55 * q.ledge + 0.16 * smooth(0.1, 0.5, f2(q)) * (1 - q.up)));
      } else q.col = shade(q.col, 0.92);
      if (knock > 0.5 - 0.1 * old) { const d = smooth(0.5 - 0.1 * old, 0.58 - 0.1 * old, knock); q.up -= 0.07 * d; if (!q.gold) q.col = blend(q.col, [0.44, 0.33, 0.225], 0.6 * d); }
      const open = Math.max(gap, hole); if (open > 0.1 && !q.plate) { q.col = blend(q.col, [0.022, 0.016, 0.012], open * 0.94); q.gold = false; q.up -= (gap > 0.1 ? 0.2 : 0.1) * open; }
    });
  },
};

/** Ages a finished sheet. `margin` is the part of the plate, at each end, that will not be shown; it is -1 when the plate is one with the picture. */
export function weather(c: Commission, s: Sheet, data: Uint8ClampedArray, w: number, h: number, picture: number, u: number, margin: number, g: Rng): void {
  const old = clamp(ageOf(c.artist, c.year) * g.range(0.82, 1.12)), how = AGEING[c.artist]; if (!how || !old) return;
  const high = new Float32Array(w * h); for (let i = 0; i < high.length; i++) high[i] = data[i * 4 + 3] / 255;
  const low = hollow(high, w, h, 0.014 * u);
  // Faces, and whatever is written, with a little room round them. A quarter of the size is fine enough.
  const cw = Math.ceil(w / 4), ch = Math.ceil(h / 4), marked = new Float32Array(cw * ch); for (let y = 0; y < picture; y++) for (let x = 0; x < w; x++) { const i = y * w + x, q = s.id[i] < 0 ? undefined : s.pieces[s.id[i]]; if (q && s.line[i] > 0.5 && (q.is === 'face' || q.text)) marked[(y >> 2) * cw + (x >> 2)] = 1; }
  const r = Math.max(1, Math.round((0.022 * u) / 4)), calm = new Float32Array(cw * ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (marked[y * cw + x]) for (let j = -2 * r; j <= 2 * r; j++) for (let i = -2 * r; i <= 2 * r; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < cw && Y < ch) calm[Y * cw + X] = Math.max(calm[Y * cw + X], smooth(2 * r, r * 0.6, Math.hypot(i, j))); }
  const calmAt = (x: number, y: number) => (y >= picture ? 0.45 : calm[clamp(y >> 2, 0, ch - 1) * cw + clamp(x >> 2, 0, cw - 1)]), step = Math.max(1, Math.round(w / 380));
  const each: Kit['each'] = (f) => {
    const q: Spot = { x: 0, y: 0, i: 0, col: [0, 0, 0], up: 0, gold: false, e: 0, low: 0, ledge: 0, calm: 0, plate: false };
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const plate = y >= picture, own = plate && margin >= 0; if (own && (x < margin || x >= w - margin)) continue;
      const o = i * 4; q.x = x; q.y = y; q.i = i; q.col = [data[o] / 255, data[o + 1] / 255, data[o + 2] / 255]; q.up = high[i]; q.gold = golden(q.col) > 0.5; q.low = low[i]; q.calm = calmAt(x, y); q.plate = plate;
      q.e = own ? Math.min(x - margin, w - margin - x, y - picture, h - y) : Math.min(x, w - x, y, (margin >= 0 ? picture : h) - y); q.ledge = clamp((high[Math.min(h - 1, y + step) * w + x] - high[Math.max(0, y - step) * w + x]) * 3.2 - 0.12); f(q);
      // Gold is known by its colour, so what is still gold must not get too dark, and nothing else may come near it.
      if (q.gold) { const k = Math.max(1, 0.68 / q.col[0]); q.col = [q.col[0] * k, Math.max(q.col[1] * k, q.col[0] * k * 0.7), Math.min(q.col[2] * k, q.col[0] * k * 0.36)]; } else q.col = matt(q.col);
      data[o] = q.col[0] * 255; data[o + 1] = q.col[1] * 255; data[o + 2] = q.col[2] * 255; data[o + 3] = clamp(q.up) * 255;
    }
  };
  const noise = noiseOf(g.int(1, 1 << 30)), soft: Kit['soft'] = (across, down, from = 0) => {
    const gw = cw + 1, a = new Float32Array(gw * (ch + 1)); for (let y = 0, i = 0; y <= ch; y++) for (let x = 0; x <= cw; x++, i++) a[i] = noise.many(((x * 4) / w) * across + from, ((y * 4) / w) * down);
    return (q) => { const i = (q.y >> 2) * gw + (q.x >> 2), u = (q.x & 3) / 4, v = (q.y & 3) / 4; return mix(mix(a[i], a[i + 1], u), mix(a[i + gw], a[i + gw + 1], u), v); };
  };
  how({ c, s, w, h, picture, u, old, g, noise, each, soft, calmAt });
}
