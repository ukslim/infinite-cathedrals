/**
 * The nave. #salt picks the building. For screenshots: ?still, ?view=nave|aisle|crossing|transept|tower|capital|boss|window|floor|quire|screen|stalls|misericords|altar|altarpiece|saints|shrine|kneeling couple|bust|mourner|tree of Jesse|ceiling|angels|colours|scissor arches|pavement|organ|south rose|north rose|tomb|effigy|canopied tomb|chantry chapel|chantry altar|ledger|tablet|candles|hatchment|sculpture|new window|saint’s window|chapter house|cloister|garden|lady chapel|mother and child|throne|font|pulpit|lectern|bible|clock|carved head|christopher|passion|painted pier|brass|burned stone|join|walled-up door|mason marks|stations|station 1..14, ?hour=8..16,
 * and ?x ?y ?z ?yaw ?pitch ?zoom to stand anywhere (degrees). ?share=0.3..1 shades that many pixels for each one shown, across and down. ?nocull draws what is hidden too, which must not change the picture.
 * ?lean uses less memory, as touch screens do anyway. ?sticks shows the thumb sticks, which otherwise appear only where there is no mouse or keyboard.
 * ?hands sets how many workers build it.
 * ?quiet starts with the panel hidden, ?history with the building's story open. ?time=seconds holds the candle flames as they are then. `/review` shows this page in a frame, and moves the visitor with `visit`.
 */
import type { V3 } from './capital';
import { Baker } from './bake';
import { historyOf, NAMES } from './nave/history';
import { placeOf } from './nave/reach';
import { MOVING, Nave, type Look, type Sun } from './nave/renderer';
import { keepIn, piers } from './nave/walk';
import { Works } from './nave/works';
import { Yard } from './nave/yard';
import { Patter } from './patter';
import { stick, strideOf } from './sticks';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
let q = new URLSearchParams(location.search);
const num = (k: string, or: number) => (q.has(k) ? Number(q.get(k)) : or), RAD = Math.PI / 180;
const NO_GPU = 'This page needs WebGPU, which this browser does not offer. Try an up-to-date Chrome, Edge or Safari.';
let failures = 0, gpu = '';
/** Shows the first thing that went wrong, since the rest are usually only its echoes, and what it went wrong on. */
const fail = (e: unknown) => { const text = (e as Error)?.message ?? String(e); if (failures++ < 5) console.error(text, (e as Error)?.stack ?? ''); if (failures === 1) $('error').textContent = [text, gpu].filter(Boolean).join('\n\n'); $('wait').style.display = 'none'; };
const random = () => Math.random().toString(36).slice(2, 8), fromHash = () => decodeURIComponent(location.hash.slice(1));
const EYE = 1.65, WIDE = 58 * RAD, FAR_ZOOM = 18;

/** Sun over an English spring day. South is +x and east is +y, so it shines in from +x all the time the page allows. */
/** How many days old the moon is tonight, from a new moon of January 2000. */
const MOON = ((((Date.now() / 864e5 - 10962.76) % 29.530589) + 29.530589) % 29.530589);
function sunAt(hour: number): Sun {
  const h = (hour - 12) * 15 * RAD, lat = 51.2 * RAD, dec = 9 * RAD, up = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h), south = Math.sin(lat) * Math.cos(dec) * Math.cos(h) - Math.cos(lat) * Math.sin(dec), east = -Math.cos(dec) * Math.sin(h);
  const x = Math.max(south, 0.42), l = Math.hypot(x, east, up), low = Math.exp(-0.13 / Math.max(up, 0.05));
  return { dir: [x / l, east / l, up / l], colour: [19 * low ** 0.8, 16.6 * low ** 1.1, 13.4 * low ** 1.75], day: Math.min(1, up * 1.9), hour, moon: MOON };
}

const patter = new Patter((text) => { $('doing').textContent = text; });
/** The building's name comes from its history, which takes no time to work out, so it can stand there while the rest is built. */
const christen = (salt: string) => { const name = `The cathedral church of St ${historyOf(salt).saint}`; $('church').textContent = $('name').textContent = name; $('salt').textContent = `#${salt}`; };

async function start() {
  let salt = fromHash() || random(); christen(salt); patter.start('Marking out the ground', () => nave?.doing() ?? 'Sharpening the chisels');
  if (!navigator.gpu) throw new Error(NO_GPU);
  // The masons start at once on what will be seen first, while the browser is still finding the graphics chip and compiling shaders.
  const bare = matchMedia('(hover: none) and (pointer: coarse)'), lean = bare.matches || q.has('lean'), cores = navigator.hardwareConcurrency || 4; // a phone or a tablet
  const yard = new Yard({ hands: num('hands', lean ? Math.min(4, Math.max(2, cores - 2)) : Math.min(8, Math.max(2, cores - 2))), idle: lean ? 4000 : 0 });
  let nave: Nave | undefined, works = new Works(salt, lean, yard, num('crowd', 0)), hour = num('hour', 10.4), passing = false, last = 0, zoomTo = 1, slow = 16, waiting = true, jumped = false, round: V3[] = [], drawn = 0, begun = performance.now();
  const canvas = $<HTMLCanvasElement>('c'), still = q.has('still');
  const look: Look = { eye: [0, 0, EYE], yaw: 0, pitch: 0, fov: WIDE };
  let wide = WIDE; // the angle of view without the binoculars: see `resize`

  const aim = (at: V3): Partial<Look> => { const v = at.map((x, i) => x - look.eye[i]); return { yaw: Math.atan2(v[0], v[1]), pitch: Math.atan2(v[2], Math.hypot(v[0], v[1])) }; };
  const stand = (x: number, y: number, at: V3, zoom = 1) => { look.eye = [x, y, EYE]; Object.assign(look, aim(at)); zoomTo = zoom; jumped = true; };
  const views: Record<string, () => void> = {
    nave: () => stand(-0.9, -4.35 * works.plan.bay, [0.3, 12, 5.2]),
    aisle: () => stand(-8.4, -1.5 * works.plan.bay, [-7.6, 12, 3.2]),
    crossing: () => stand(-1.4, works.plan.cross.y - 9.5, [0.8, works.plan.cross.y + 4, 8.6]),
    transept: () => { const c = works.plan.cross; stand(-3, c.y - 1.6, [c.gable, c.y + 0.7, 7.4]); },
    tower: () => { const c = works.plan.cross; stand(-1.6, c.y - 2.6, [0.25, c.y + 0.4, c.tower.ridge], 1.1); },
    capital: () => stand(1.6, -0.6, [works.plan.pier.x - 0.4, works.plan.bay / 2, works.plan.pier.capital + 0.1], 4.2),
    boss: () => stand(0.6, -5.2, [0, 0, works.plan.vault.ridge - 0.2], 13),
    'west window': () => stand(1.2, -works.plan.bay * (works.plan.reach - 2.3), [0, -works.plan.bay * (works.plan.reach + 0.5), 8.6]),
    quire: () => { const c = works.plan.cross; stand(-0.8, c.y + c.half + 1.5, [0.3, c.y + c.half + 30, 7.6]); },
    floor: () => stand(-2.6, -1.2 * works.plan.bay, [1.5, 3, 0.2]),
  };
  for (const name of ['screen', 'scissor arches', 'stalls', 'misericords', 'altar', 'altarpiece', 'saints', 'shrine', 'pavement', 'organ', 'south rose', 'north rose', 'window', 'victorian window', 'saint\u2019s window', 'tomb', 'effigy', 'canopied tomb', 'chantry chapel', 'chantry altar', 'ledger', 'tablet', 'candles', 'hatchment', 'sculpture', 'new window', 'chapter house', 'cloister', 'garden', 'lady chapel', 'mother and child', 'throne', 'font', 'pulpit', 'lectern', 'bible', 'clock', 'ceiling', 'angels', 'colours', 'carved head', 'christopher', 'passion', 'painted pier', 'brass', 'burned stone', 'join', 'walled-up door', 'mason marks', 'kneeling couple', 'bust', 'mourner', 'tree of Jesse']) views[name] = () => { const s = works.furniture.spots[name]; if (s) stand(...s.from, s.at, s.zoom); };
  // Each press goes on to the next station, and from the last to the first.
  let station = 0; const visitStation = (n: number) => { const s = works.furniture.spots[`station ${n}`]; station = n; stand(...s.from, s.at, s.zoom); }; views.stations = () => visitStation((station % 14) + 1);
  for (const [name, go] of Object.entries(views)) { const b = document.createElement('button'); b.textContent = name[0].toUpperCase() + name.slice(1); b.onclick = go; b.dataset.view = name; $('views').append(b); }
  /** What happened here, with a way to go and see what is left of it. */
  const tell = () => {
    const { history: h, arms } = works.plan, make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '') => { const e = document.createElement(tag); e.textContent = text; return e; }, list = make('ol');
    for (const { year, text, see } of h.events) {
      const li = make('li'), what = make('span', text); li.append(make('time', String(year)), what); list.append(li);
      if (see) { const go = make('button', 'See it'); go.setAttribute('aria-label', `See it: ${text}`); go.onclick = views[see]; what.append(' ', go); }
    }
    $('story').replaceChildren(make('h2', `The cathedral church of St ${h.saint}`), make('p', `Today: ${NAMES[arms.nave.style]} nave, ${NAMES[arms.crossing.style]} crossing, ${NAMES[arms.quire.style]} quire.`), list);
    for (const b of $('views').querySelectorAll('button')) { const name = b.dataset.view!; b.hidden = ['new window', 'victorian window', 'pavement', 'south rose', 'north rose', 'hatchment', 'sculpture', 'candles', 'mother and child', 'clock', 'shrine', 'kneeling couple', 'bust', 'mourner', 'tree of Jesse', 'ceiling', 'angels', 'colours', 'scissor arches'].includes(name) && !works.furniture.spots[name]; }
  };
  const open = (yes: boolean) => { $('story').hidden = !yes; $('past').setAttribute('aria-expanded', String(yes)); };
  $('past').onclick = () => open(!!$('story').hidden);
  /** With ?history in the address the building's story opens by itself, even where the panels start hidden. */
  const asked = () => { open(q.has('history')); if (q.has('history')) document.body.classList.remove('quiet'); };

  /** Stand where the address says. */
  const arrive = () => {
    station = 0; const view = q.get('view') ?? 'nave', one = /^station (\d+)$/.exec(view); if (one) visitStation(Math.min(14, Math.max(1, Number(one[1])))); else (views[view] ?? views.nave)();
    if (q.has('x') || q.has('y') || q.has('z')) look.eye = [num('x', look.eye[0]), num('y', look.eye[1]), num('z', EYE)];
    look.yaw = q.has('yaw') ? num('yaw', 0) * RAD : look.yaw; look.pitch = q.has('pitch') ? num('pitch', 0) * RAD : look.pitch; zoomTo = num('zoom', zoomTo); look.fov = 2 * Math.atan(Math.tan(wide / 2) / zoomTo);
  };
  /** The visitor waits, with something to read, until all that shows from where they stand is there. */
  const wait = () => { waiting = true; begun = performance.now(); document.body.classList.remove('ready'); };
  /** Begin another building where the last one stood. What it needs is asked for in `frame`. */
  const setSalt = (s: string) => {
    salt = s; history.replaceState(null, '', `${location.search}#${encodeURIComponent(s)}`); christen(s); patter.start('Marking out the ground', () => nave?.doing()); wait();
    const ground = !!nave; if (nave) nave.destroy(); else works.stop(); // first, or there would have to be room for two
    works = new Works(s, lean, yard, num('crowd', 0)); arrive(); if (ground) raise(); else works.begin(look, canvas.width / canvas.height, canvas.height);
  };
  /** Everything that needs the graphics chip. */
  const raise = () => {
    nave = new Nave(d, layouts, pipes, baker, works); round = piers(works.plan); nave.showAll = q.has('nocull'); nave.time = num('time', 0); nave.share = q.has('share') || still ? num('share', 1) : STEPS[step][0];
    ($('fourteen') as unknown as HTMLAnchorElement).href = `stations.html#${encodeURIComponent(salt)}`; tell();
    Object.assign(window, { nave }); // for the tools
  };
  /** For `/review`: go somewhere, given what would follow the ? in the address; and say where the visitor is now, in the same form. */
  const visit = (query: string, s: string) => { q = new URLSearchParams(query); hour = num('hour', 10.4); slider.value = String(hour); zoomTo = 1; asked(); if (s !== salt) setSalt(s); else arrive(); };
  const where = () => { const deg = (a: number) => (a / RAD).toFixed(1); return `?x=${look.eye[0].toFixed(2)}&y=${look.eye[1].toFixed(2)}&yaw=${deg(look.yaw)}&pitch=${deg(look.pitch)}&zoom=${zoomTo.toFixed(2)}&hour=${hour.toFixed(2)}#${encodeURIComponent(salt)}`; };
  Object.assign(window, { visit, where });
  addEventListener('hashchange', () => { const s = fromHash(); if (s && s !== salt) setSalt(s); });
  $('new').onclick = () => setSalt(random());
  const slider = $<HTMLInputElement>('hour');
  slider.value = String(hour); slider.oninput = () => { hour = Number(slider.value); };
  $('pass').onclick = () => { passing = !passing; $('pass').setAttribute('aria-pressed', String(passing)); };

  // The picture always has every pixel, but only a share of them are shaded in each frame. The rest are remembered from the frames before.
  // Where even the least share is too much, the whole picture is built smaller while it moves.
  const STEPS: [share: number, moving: number][] = [[0.42, 0.65e6], [0.38, 1e6], [0.35, 1.7e6], ...[0.34, 0.4, 0.46, 0.52, 0.6, 0.7, 0.85, 1].map((s): [number, number] => [s, MOVING])]; // the share is across, and again down
  const least = () => (canvas.width * canvas.height > STEPS[0][1] ? 0 : 3); // on a very small screen the first steps change nothing
  const keep = (n: number) => { [nave!.share] = STEPS[n]; nave!.moving = STEPS[Math.min(n, step)][1]; };
  let step = lean ? 4 : 6, waited = 0, late = 16, patience = 1, tried = false, idle = 0, lastSeen = '';
  const resize = () => { const k = Math.min(devicePixelRatio, 2), w = Math.max(2, Math.round(canvas.clientWidth * k)), h = Math.max(2, Math.round(canvas.clientHeight * k)); if (w === canvas.width && h === canvas.height) return; canvas.width = w; canvas.height = h; lastSeen = '';
    // A phone held upright would see only a slit of the building, so it gets a taller view, which is also a wider one.
    const zoom = Math.tan(wide / 2) / Math.tan(look.fov / 2); wide = 2 * Math.atan(Math.tan(WIDE / 2) * Math.max(1, Math.sqrt(h / w))); look.fov = 2 * Math.atan(Math.tan(wide / 2) / zoom);
  };
  /**
   * Shade as many as the GPU can manage in time for a smooth 60 frames a second. A GPU with little to do slows its clock, so its times
   * cannot say how much more it could take: the only way to know is to try a step up, and wait longer before the next try if that was too much.
   */
  const pace = (dt: number) => {
    if (!nave) return;
    if (q.has('share') || still) { nave.share = num('share', 1); return; }
    if (idle > 0.3) { keep(Math.min(Math.max(step, 3) + 3, STEPS.length - 1)); late = 16; waited = 0; return; } // nothing moves, so a late frame cannot be seen
    late = late * 0.9 + Math.min(100, dt * 1000) * 0.1; waited += dt;
    const go = (by: number) => { step += by; tried = by > 0; waited = 0; late = 16; }, busy = nave.carvings.waiting > 0; // cutting carvings also takes time, but soon ends
    if (late > 18.5) { if (waited > 0.3 && nave.took > 14 && step > (busy ? 3 : least())) { patience = tried ? Math.min(60, patience * 2) : 2; go(-1); } }
    else if (waited > patience && step < STEPS.length - 1 && !busy) go(1);
    keep(step);
  };
  resize();

  const keys = new Set<string>(), fingers = new Map<number, [number, number]>();
  addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.key.toLowerCase() === 'h') document.body.classList.toggle('quiet'); if (e.target instanceof HTMLInputElement && e.key.startsWith('Arrow')) return; keys.add(e.key.toLowerCase()); if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault(); });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); (document.activeElement as HTMLElement | null)?.blur(); });
  for (const n of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(n, (e) => fingers.delete(e.pointerId));
  canvas.addEventListener('pointermove', (e) => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; }, before = fingers.size === 2 ? gap() : 0, k = (2 * Math.tan(look.fov / 2)) / canvas.clientHeight;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (before) { zoomTo = Math.min(FAR_ZOOM, Math.max(1, (zoomTo * gap()) / before)); return; }
    look.yaw -= ((e.clientX - was[0]) * k) / Math.max(0.35, Math.cos(look.pitch)); look.pitch = Math.min(1.5, Math.max(-1.4, look.pitch + (e.clientY - was[1]) * k));
  });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoomTo = Math.min(FAR_ZOOM, Math.max(1, zoomTo * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)))); }, { passive: false });

  // Thumb sticks, and a panel that opens from a button, where the screen is touched and there are no keys. A press of a walking key shows that there are some after all.
  const stroll = stick($('stroll')), gaze = stick($('gaze')); let typed = false;
  const shut = () => { open(false); document.body.classList.add('quiet'); $('menu').setAttribute('aria-expanded', 'false'); };
  const fit = () => { const on = !still && !typed && (bare.matches || q.has('sticks')), was = document.body.classList.contains('touch'); if (on === was) return; document.body.classList.toggle('touch', on); if (!on) document.body.classList.remove('quiet'); else if (!q.has('history')) shut(); };
  bare.addEventListener('change', fit);
  addEventListener('keydown', (e) => { if (!typed && document.body.classList.contains('touch') && ['w', 'a', 's', 'd', 'h', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase())) { typed = true; fit(); } });
  $('menu').onclick = () => { if (!$('story').hidden) { open(false); return; } $('menu').setAttribute('aria-expanded', String(!document.body.classList.toggle('quiet'))); };
  for (const n of ['views', 'story', 'new']) $(n).addEventListener('click', (e) => { if (document.body.classList.contains('touch') && (e.target as HTMLElement).closest('button')) shut(); }); // get out of the way of what was chosen

  /** Keep out of the stone. */
  const walk = (dt: number) => {
    const on = (...k: string[]) => (k.some((x) => keys.has(x)) ? 1 : 0), thumb = stroll[0] !== 0 || stroll[1] !== 0, f = thumb ? stroll[1] : on('w', 'arrowup') - on('s', 'arrowdown'), s = thumb ? stroll[0] : on('d') - on('a'), turn = on('arrowright', 'e') - on('arrowleft', 'q');
    look.yaw += turn * dt * 1.1 * (look.fov / wide);
    look.yaw += gaze[0] * Math.hypot(...gaze) * dt * 1.6 * (look.fov / wide); look.pitch = Math.min(1.5, Math.max(-1.4, look.pitch + gaze[1] * Math.hypot(...gaze) * dt * 1.0 * (look.fov / wide)));
    if (!f && !s) return;
    const l = Math.hypot(f, s), v = (thumb ? strideOf(l) : keys.has('shift') ? 4.2 : 1.7) * dt / l, e = look.eye, [x, y] = e;
    e[0] += (Math.sin(look.yaw) * f + Math.cos(look.yaw) * s) * v; e[1] += (Math.cos(look.yaw) * f - Math.sin(look.yaw) * s) * v;
    keepIn(works.plan, round, works.furniture.solid, e); if (!nave!.opened(placeOf(works.plan, e))) { e[0] = x; e[1] = y; } // that room is not there yet
  };
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const gap = (now - last) / 1000, dt = Math.min(0.1, gap); last = now;
    if (!nave) return;
    if (nave.failed) { fail(nave.failed); nave.failed = undefined; }
    if (jumped && !waiting) { jumped = false; resize(); if (!nave.ready(look, canvas.width, canvas.height)) { wait(); patter.start('Walking over there', () => nave?.doing()); } }
    if (waiting) {
      jumped = false; resize(); nave.tend(look, sunAt(hour), canvas.width, canvas.height, true);
      if (!nave.ready(look, canvas.width, canvas.height)) return;
      waiting = false; patter.stop(); (window as unknown as { made: unknown }).made = { ms: Math.round(performance.now() - begun), ...nave.ms };
      nave.draw(context.getCurrentTexture(), look, sunAt(hour)); document.body.classList.add('ready'); return;
    }
    walk(dt);
    if (passing) { hour += dt * 0.06; if (hour > 16) hour = 8; slider.value = String(hour); }
    const zoom = Math.tan(wide / 2) / Math.tan(look.fov / 2), eased = Math.abs(zoomTo / zoom - 1) < 0.002 ? zoomTo : zoom * (zoomTo / zoom) ** Math.min(1, dt * 9);
    if (eased !== zoom) look.fov = 2 * Math.atan(Math.tan(wide / 2) / eased);
    slow = slow * 0.9 + Math.min(gap, 2) * 100;
    resize();
    // Once nothing moves and the picture is clean, leave the GPU alone.
    const now_ = JSON.stringify([look, hour, salt]), same = now_ === lastSeen, rest = same && nave.finished && (still || now - drawn < 40 || !nave.flickers(look, canvas.height)); lastSeen = now_; idle = same ? idle + dt : 0;
    nave.tend(look, sunAt(hour), canvas.width, canvas.height);
    if (!rest) pace(gap);
    if (!still) nave.time = now / 1000;
    if (!rest) { drawn = now; nave.draw(context.getCurrentTexture(), look, sunAt(hour)); }
    if (nave.settled) document.body.classList.add('settled');
    if (Math.floor(now / 500) !== Math.floor((now - dt * 1000) / 500)) $('stats').textContent = `${Math.floor(hour)}:${String(Math.floor((hour % 1) * 60)).padStart(2, '0')}, ${zoom.toFixed(1)}×, ${rest ? 'resting' : `${slow.toFixed(0)} ms a frame, ${Math.round(nave.share ** 2 * 100)}% of pixels fresh`}${nave.carvings.waiting ? `, ${nave.carvings.waiting} carvings to cut` : ''}`;
  };
  if (still || q.has('quiet')) document.body.classList.add('quiet');
  asked(); fit();
  history.replaceState(null, '', `${location.search}#${encodeURIComponent(salt)}`);
  resize(); arrive(); works.begin(look, canvas.width / canvas.height, canvas.height);
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw new Error(NO_GPU);
  { const i = adapter.info, l = adapter.limits; gpu = `(${[i?.vendor, i?.architecture, i?.description].filter(Boolean).join(' ') || 'unknown graphics chip'}, buffers to ${Math.round(l.maxStorageBufferBindingSize / 1e6)} MB)`; }
  const big = Math.min(adapter.limits.maxStorageBufferBindingSize, 256 << 20), d = await adapter.requestDevice({ requiredFeatures: adapter.features.has('timestamp-query') ? ['timestamp-query'] : [], requiredLimits: { maxStorageBufferBindingSize: big, maxBufferSize: big } });
  d.addEventListener('uncapturederror', (e) => fail((e as GPUUncapturedErrorEvent).error));
  d.lost.then((i) => { if (i.reason !== 'destroyed') fail(new Error(`The graphics device was lost: ${i.message}`)); });
  const context = canvas.getContext('webgpu')!, format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device: d, format, alphaMode: 'opaque' });
  const layouts = Nave.layouts(d), [baker, pipes] = await Promise.all([Baker.create(d, lean ? 256 : undefined), Nave.pipes(d, layouts, format)]); pipes.rest.catch(fail);
  raise(); requestAnimationFrame(frame);
}
start().catch(fail);
