/**
 * All fourteen stations of the cross on one wall. #salt picks the cathedral they belong to; ?artist= asks another artist for them (see `ARTISTS`), ?near=1..14 opens one,
 * ?untitled hides the titles. Without ?artist it is the set that hangs in that cathedral.
 */
import { historyOf } from './nave/history';
import { stream } from './rng';
import { ageOf } from './stations/age';
import { lit } from './stations/artists';
import { ARTISTS, commission, type Artist, type Commission } from './stations/commission';
import { studio } from './stations/studio';
import { TITLES } from './stations/story';
import type { Done } from './stations/worker';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, q = new URLSearchParams(location.search), random = () => Math.random().toString(36).slice(2, 8), fail = (e: unknown) => { console.error(e); $('error').textContent = (e as Error)?.message ?? String(e); };
const LAMP: [number, number, number] = [-0.55, 0.6, 0.62], WIDE = matchMedia('(pointer: coarse)').matches ? 512 : 768;
let salt = decodeURIComponent(location.hash.slice(1)) || random(), stop = () => {}, near = 0, reads: string[] = [];
const cards = TITLES.map((title, n) => { const li = document.createElement('li'), b = document.createElement('button'), c = document.createElement('canvas'), p = document.createElement('p'); p.textContent = `${n + 1}. ${title}`; b.setAttribute('aria-label', `Look closely at station ${n + 1}, ${title}`); b.append(c); b.onclick = () => look(n); li.append(b, p); $('set').append(li); return c; });

/** The whole thing as it hangs: frame, picture, plate and cross. The sizes are those of `hang.ts`. */
function mount(c: Commission, d: Done, on: HTMLCanvasElement) {
  const { frame: f, plate: p } = c, W = d.w, slab = f.kind === 'none', gothic = f.kind === 'gothic', joined = p.at === 'joined', wide = Math.round(f.wide * W * (slab ? 0.2 : 1)), high = joined ? d.h : d.picture, plate = d.h - d.picture, gap = Math.round(0.035 * W), gable = gothic ? 0.17 * W : 0, cross = 0.165 * W, up = p.at === 'top' ? plate + W * 0.02 : 0, top = cross + up + gable + wide, x = on.getContext('2d')!;
  on.width = W + 2 * wide; on.height = Math.ceil(top + high + wide + (p.at === 'under' ? gap + plate : 0)); const picture = new OffscreenCanvas(d.w, d.h); picture.getContext('2d')!.putImageData(lit(c, d, LAMP), 0, 0);
  const wood: Record<string, [string, string, string]> = { oak: ['#8a5e37', '#6a4526', '#3d2614'], gothic: ['#8a5e37', '#6a4526', '#3d2614'], gilt: ['#f0cd74', '#c0913a', '#6f4c17'], black: ['#3b3734', '#23201e', '#0f0e0d'], stone: ['#efe9dc', '#d6cdbb', '#9a907d'], steel: ['#4a4a4c', '#2f2f31', '#151516'], none: ['#8a5e37', '#6a4526', '#3d2614'] }, [light, mid, dark] = wood[f.kind], full = on.width, y0 = top - wide, y1 = top + high + wide;
  const bar = (pts: [number, number][], colour: string | CanvasGradient) => { x.fillStyle = colour; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
  if (gothic) { const tip = y0 - gable, m = full / 2; bar([[0, y0], [full, y0], [m, tip]], mid); x.lineWidth = W * 0.018; x.strokeStyle = '#d3a548'; x.beginPath(); x.moveTo(0, y0); x.lineTo(m, tip); x.lineTo(full, y0); x.stroke(); const s = W * 0.045, cy = y0 - gable * 0.4; bar([[m - s, cy], [m, cy - s], [m + s, cy], [m, cy + s]], '#d3a548'); }
  if (!slab) {
    // Mitred, each side shaded by which way it faces, with the hollow of the moulding down its middle.
    const side = (a: [number, number], b: [number, number], c2: [number, number], e: [number, number], outer: string, inner: string) => { const mix = (s: [number, number], t: [number, number], k: number): [number, number] => [s[0] + (t[0] - s[0]) * k, s[1] + (t[1] - s[1]) * k]; bar([a, b, c2, e], outer); bar([mix(a, e, 0.38), mix(b, c2, 0.38), mix(b, c2, 0.72), mix(a, e, 0.72)], inner); bar([mix(a, e, 0.86), mix(b, c2, 0.86), c2, e], f.kind === 'gothic' ? '#d3a548' : outer); };
    const i0 = wide, i1 = wide + W, j0 = top, j1 = top + high; side([0, y0], [full, y0], [i1, j0], [i0, j0], light, mid); side([0, y0], [0, y1], [i0, j1], [i0, j0], light, mid); side([full, y0], [full, y1], [i1, j1], [i1, j0], mid, dark); side([0, y1], [full, y1], [i1, j1], [i0, j1], mid, dark);
  }
  else { x.drawImage(picture, 0, 0, 1, 1, 0, y0, full, y1 - y0); x.fillStyle = '#00000059'; x.fillRect(0, y0, full, y1 - y0); }
  x.drawImage(picture, 0, 0, W, high, wide, top, W, high);
  if (!slab) { const s = x.createLinearGradient(0, top, 0, top + W * 0.03); s.addColorStop(0, '#00000073'); s.addColorStop(1, '#00000000'); x.fillStyle = s; x.fillRect(wide, top, W, W * 0.03); const l = x.createLinearGradient(wide, 0, wide + W * 0.025, 0); l.addColorStop(0, '#00000059'); l.addColorStop(1, '#00000000'); x.fillStyle = l; x.fillRect(wide, top, W * 0.025, high); }
  // Knocks and rubbed places on the frame, for the older sets.
  const old = ageOf(c.artist, c.year); if (old) { const g = stream(c.salt, 'stations', d.n, 'frame'), under = f.kind === 'gilt' ? ['#7d3a24', '#6b2f1e', '#cbbd9d'] : f.kind === 'stone' ? ['#8b7f68', '#756a56'] : ['#a98a62', '#2a1a0f', '#20140b']; if (!slab) for (let i = 0; i < 150 * old; i++) { const s = g.int(0, 3), t = g.next(), o = g.next() ** 2 * wide, a = s < 2 ? (s ? full - o : o) : t * full, b = s < 2 ? y0 + t * (y1 - y0) : s === 2 ? y0 + o : y1 - o, r = W * g.range(0.001, 0.0055); x.globalAlpha = g.range(0.25, 0.85); x.fillStyle = g.pick(under); x.beginPath(); x.ellipse(a, b, s < 2 ? r : r * g.range(1, 4), s < 2 ? r * g.range(1, 4) : r, g.wobble(0.3), 0, 7); x.fill(); } x.globalAlpha = 1; }
  const pw = W * p.wide, crest = y0 - gable - up; if (!joined) x.drawImage(picture, (W - pw) / 2, d.picture, pw, plate, (full - pw) / 2, p.at === 'under' ? y1 + gap : crest + W * 0.01, pw, plate);
  const t = W * 0.017, m = full / 2, wooden = { oak: '#5a3a20', gilt: '#d3a548', steel: '#262628' }[c.cross]; x.fillStyle = wooden; x.fillRect(m - t, crest - W * 0.155, 2 * t, W * 0.155 + 2); x.fillRect(m - W * 0.053, crest - W * 0.115, W * 0.106, 2 * t);
}
function show() {
  stop(); const own = historyOf(salt).stations, artist = (ARTISTS.some((a) => a.id === q.get('artist')) ? q.get('artist') : own.artist) as Artist, c = commission(salt, artist, artist === own.artist ? own.year : undefined); document.body.classList.remove('ready', 'settled'); reads = [];
  $<HTMLSelectElement>('artist').replaceChildren(...ARTISTS.map((a) => new Option(`${a.medium}${a.id === own.artist ? ' (in this cathedral)' : ''}`, a.id, false, a.id === artist))); $<HTMLAnchorElement>('visit').href = `./?view=${encodeURIComponent('station 1')}#${encodeURIComponent(salt)}`; $('visit').hidden = artist !== own.artist;
  const line = `${c.medium}${artist === own.artist ? `, ${c.year}` : `, as if made in ${c.year}`}.`; $('stats').textContent = `Set “${salt}”. ${line}`; $('by').textContent = line; $('by').style.opacity = '.75';
  history.replaceState(null, '', `${q.size ? `?${q}` : location.pathname}#${encodeURIComponent(salt)}`); for (const v of cards) v.style.opacity = '.25';
  let left = 14; const t = performance.now();
  stop = studio(c, WIDE, (d) => { mount(c, d, cards[d.n]); cards[d.n].style.opacity = ''; reads[d.n] = d.reads; if (near === d.n + 1) look(d.n); if (!--left) { (window as unknown as { made: unknown }).made = { ms: Math.round(performance.now() - t) }; document.body.classList.add('ready', 'settled'); } }, fail);
}
function look(n: number) {
  near = n + 1; const from = cards[n], to = $<HTMLCanvasElement>('large'), dialog = $<HTMLDialogElement>('near'); to.width = from.width; to.height = from.height; if (from.width) to.getContext('2d')!.drawImage(from, 0, 0);
  $('what').textContent = `${near}. ${TITLES[n]}`; $('reads').textContent = reads[n] ?? ''; if (!dialog.open) dialog.showModal();
}
const step = (by: number) => look((near - 1 + by + 14) % 14);
$('back').onclick = () => step(-1); $('on').onclick = () => step(1); $('shut').onclick = () => $<HTMLDialogElement>('near').close(); $('near').addEventListener('close', () => { cards[near - 1]?.parentElement?.focus(); near = 0; });
$('near').addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
$('new').onclick = () => { salt = random(); if (!q.has('artist')) q.set('artist', $<HTMLSelectElement>('artist').value); show(); }; $('other').onclick = () => { salt = random(); q.delete('artist'); show(); }; $('choose').onsubmit = (e) => e.preventDefault();
$('artist').onchange = () => { q.set('artist', $<HTMLSelectElement>('artist').value); show(); };
const titles = $<HTMLInputElement>('titles'), named = () => document.body.classList.toggle('untitled', !titles.checked); titles.checked = !q.has('untitled'); titles.onchange = named; named();
addEventListener('hashchange', () => { const s = decodeURIComponent(location.hash.slice(1)); if (s && s !== salt) { salt = s; show(); } });
near = Math.min(14, Math.max(0, Number(q.get('near')) || 0)); show();
