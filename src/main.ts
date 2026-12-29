/**
 * The nave. #salt picks the building. For screenshots: ?still, ?view=nave|aisle|capital|boss|window|floor|tomb|ledger|tablet|candles|sculpture|new window, ?hour=8..16,
 * and ?x ?y ?z ?yaw ?pitch ?zoom to stand anywhere (degrees).
 */
import type { V3 } from './capital';
import { Baker } from './bake';
import { Nave, type Look, type Sun } from './nave/renderer';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const q = new URLSearchParams(location.search), num = (k: string, or: number) => (q.has(k) ? Number(q.get(k)) : or), RAD = Math.PI / 180;
let failures = 0;
const fail = (e: unknown) => { const text = (e as Error)?.message ?? String(e); if (failures++ < 5) console.error(text, (e as Error)?.stack ?? ''); $('error').textContent = text; $('wait').style.display = 'none'; };
const random = () => Math.random().toString(36).slice(2, 8), fromHash = () => decodeURIComponent(location.hash.slice(1));
const EYE = 1.65, WIDE = 58 * RAD, FAR_ZOOM = 18;

/** Sun over an English spring day. South is +x and east is +y, so it shines in from +x all the time the page allows. */
function sunAt(hour: number): Sun {
  const h = (hour - 12) * 15 * RAD, lat = 51.2 * RAD, dec = 9 * RAD, up = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h), south = Math.sin(lat) * Math.cos(dec) * Math.cos(h) - Math.cos(lat) * Math.sin(dec), east = -Math.cos(dec) * Math.sin(h);
  const x = Math.max(south, 0.42), l = Math.hypot(x, east, up), low = Math.exp(-0.13 / Math.max(up, 0.05));
  return { dir: [x / l, east / l, up / l], colour: [19 * low ** 0.8, 16.6 * low ** 1.1, 13.4 * low ** 1.75], day: Math.min(1, up * 1.9) };
}

async function start() {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw new Error('This page needs WebGPU, which this browser does not offer.');
  const big = Math.min(adapter.limits.maxStorageBufferBindingSize, 256 << 20), d = await adapter.requestDevice({ requiredFeatures: adapter.features.has('timestamp-query') ? ['timestamp-query'] : [], requiredLimits: { maxStorageBufferBindingSize: big, maxBufferSize: big } });
  d.addEventListener('uncapturederror', (e) => fail((e as GPUUncapturedErrorEvent).error));
  d.lost.then((i) => { if (i.reason !== 'destroyed') fail(new Error(`The graphics device was lost: ${i.message}`)); });
  const canvas = $<HTMLCanvasElement>('c'), context = canvas.getContext('webgpu')!, format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device: d, format, alphaMode: 'opaque' });
  const layouts = Nave.layouts(d), [baker, pipes] = await Promise.all([Baker.create(d), Nave.pipes(d, layouts, format)]), still = q.has('still');
  let salt = fromHash() || random(), nave: Nave, hour = num('hour', 10.4), passing = false, last = 0, zoomTo = 1, slow = 16, building = false;
  const look: Look = { eye: [0, 0, EYE], yaw: 0, pitch: 0, fov: WIDE };

  const aim = (at: V3): Partial<Look> => { const v = at.map((x, i) => x - look.eye[i]); return { yaw: Math.atan2(v[0], v[1]), pitch: Math.atan2(v[2], Math.hypot(v[0], v[1])) }; };
  const stand = (x: number, y: number, at: V3, zoom = 1) => { look.eye = [x, y, EYE]; Object.assign(look, aim(at)); zoomTo = zoom; };
  const views: Record<string, () => void> = {
    nave: () => stand(-0.9, -4.35 * nave.plan.bay, [0.3, 12, 5.2]),
    aisle: () => stand(-8.4, -1.5 * nave.plan.bay, [-7.6, 12, 3.2]),
    capital: () => stand(1.6, -0.6, [nave.plan.pier.x - 0.4, nave.plan.bay / 2, nave.plan.pier.capital + 0.1], 4.2),
    boss: () => stand(0.6, -5.2, [0, 0, nave.plan.vault.ridge - 0.2], 13),
    window: () => stand(6.9, -1.1, [nave.plan.aisle.glass, 0, 4.7], 1.05),
    floor: () => stand(-2.6, -1.2 * nave.plan.bay, [1.5, 3, 0.2]),
  };
  for (const name of ['tomb', 'ledger', 'tablet', 'candles', 'sculpture', 'new window']) views[name] = () => { const s = nave.furniture.spots[name]; if (s) stand(...s.from, s.at, s.zoom); };
  for (const [name, go] of Object.entries(views)) { const b = document.createElement('button'); b.textContent = name[0].toUpperCase() + name.slice(1); b.onclick = go; $('views').append(b); }

  async function build() {
    building = true;
    document.body.classList.remove('ready');
    await new Promise((r) => setTimeout(r, 30)); // let the message show
    const t = performance.now(), next = new Nave(d, layouts, pipes, baker, salt), old = nave as Nave | undefined;
    nave = next;
    (views[q.get('view') ?? 'nave'] ?? views.nave)();
    if (q.has('x') || q.has('y') || q.has('z')) look.eye = [num('x', look.eye[0]), num('y', look.eye[1]), num('z', EYE)];
    look.yaw = q.has('yaw') ? num('yaw', 0) * RAD : look.yaw; look.pitch = q.has('pitch') ? num('pitch', 0) * RAD : look.pitch; zoomTo = num('zoom', zoomTo); look.fov = 2 * Math.atan(Math.tan(WIDE / 2) / zoomTo);
    await nave.settle(look, sunAt(hour), canvas.width, canvas.height);
    old?.destroy();
    building = false;
    $('name').textContent = salt;
    (window as unknown as { made: unknown }).made = { ms: Math.round(performance.now() - t), ...Object.fromEntries(Object.entries(nave.ms).map(([k, v]) => [k, Math.round(v)])), triangles: nave.bay.stone.index.length / 3 };
    (window as unknown as { nave: Nave }).nave = nave; // for the tools
    document.body.classList.add('ready');
  }
  const setSalt = (s: string) => { if (building) return; salt = s; history.replaceState(null, '', `${location.search}#${encodeURIComponent(s)}`); build().catch(fail); };
  addEventListener('hashchange', () => { const s = fromHash(); if (s && s !== salt) setSalt(s); });
  $('new').onclick = () => setSalt(random());
  const slider = $<HTMLInputElement>('hour');
  slider.value = String(hour); slider.oninput = () => { hour = Number(slider.value); };
  $('pass').onclick = () => { passing = !passing; $('pass').setAttribute('aria-pressed', String(passing)); };

  // While things move and frames come late, draw fewer pixels. Standing still brings them all back.
  let share = 1, moving = 0, lastSeen = '';
  const resize = () => { const k = Math.min(devicePixelRatio, 2) * (moving > 0 ? share : 1), w = Math.max(2, Math.round(canvas.clientWidth * k)), h = Math.max(2, Math.round(canvas.clientHeight * k)); if (w === canvas.width && h === canvas.height) return; canvas.width = w; canvas.height = h; };
  const pace = (dt: number) => {
    const now = JSON.stringify([look, hour]);
    moving = now === lastSeen ? moving - dt : 0.4; lastSeen = now;
    if (still) moving = 0;
    if (moving > 0) { if (slow > 24) { share = Math.max(0.4, share * 0.85); slow = 18; } else if (slow < 17.5 && share < 1) { share = Math.min(1, share * 1.05); slow = 19; } }
    resize();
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

  /** Keep out of the stone. */
  const walk = (dt: number) => {
    const on = (...k: string[]) => (k.some((x) => keys.has(x)) ? 1 : 0), f = on('w', 'arrowup') - on('s', 'arrowdown'), s = on('d') - on('a'), turn = on('arrowright', 'e') - on('arrowleft', 'q');
    look.yaw += turn * dt * 1.1 * (look.fov / WIDE);
    if (!f && !s) return;
    const l = Math.hypot(f, s), v = (keys.has('shift') ? 4.2 : 1.7) * dt / l, p = nave.plan, e = look.eye;
    e[0] += (Math.sin(look.yaw) * f + Math.cos(look.yaw) * s) * v; e[1] += (Math.cos(look.yaw) * f - Math.sin(look.yaw) * s) * v;
    const most = p.aisle.outer - 0.75; e[0] = Math.min(most, Math.max(-most, e[0]));
    const end = (p.reach + 0.5) * p.bay - 0.5; e[1] = Math.min(end, Math.max(-end, e[1]));
    // More than once, since what pushes you off a pier may push you into a tomb.
    for (let again = 0; again < 4; again++) {
      for (const side of [-1, 1]) { const cy = (Math.floor(e[1] / p.bay) + 0.5) * p.bay, dx = e[0] - side * p.pier.x, dy = e[1] - cy, far = Math.hypot(dx, dy) || 1e-3, r = p.pier.ring + 0.62; if (far < r) { e[0] += (dx / far) * (r - far); e[1] += (dy / far) * (r - far); } }
      for (const { lo, hi } of nave.furniture.solid) {
        const m = 0.35;
        if (e[0] > lo[0] - m && e[0] < hi[0] + m && e[1] > lo[1] - m && e[1] < hi[1] + m) { const out = [e[0] - lo[0] + m, hi[0] + m - e[0], e[1] - lo[1] + m, hi[1] + m - e[1]], i = out.indexOf(Math.min(...out)); if (i < 2) e[0] += (i ? 1 : -1) * out[i]; else e[1] += (i === 3 ? 1 : -1) * out[i]; }
      }
    }
  };
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const gap = (now - last) / 1000, dt = Math.min(0.1, gap); last = now;
    if (building || !nave) return;
    walk(dt);
    if (passing) { hour += dt * 0.06; if (hour > 16) hour = 8; slider.value = String(hour); }
    const zoom = Math.tan(WIDE / 2) / Math.tan(look.fov / 2), eased = Math.abs(zoomTo / zoom - 1) < 0.002 ? zoomTo : zoom * (zoomTo / zoom) ** Math.min(1, dt * 9);
    if (eased !== zoom) look.fov = 2 * Math.atan(Math.tan(WIDE / 2) / eased);
    slow = slow * 0.9 + Math.min(gap, 2) * 100;
    pace(gap);
    nave.draw(context.getCurrentTexture(), look, sunAt(hour));
    if (nave.settled) document.body.classList.add('settled');
    if (Math.floor(now / 500) !== Math.floor((now - dt * 1000) / 500)) $('stats').textContent = `${Math.floor(hour)}:${String(Math.floor((hour % 1) * 60)).padStart(2, '0')}, ${zoom.toFixed(1)}×, ${slow.toFixed(0)} ms a frame${canvas.width < canvas.clientWidth * Math.min(devicePixelRatio, 2) - 2 ? ` at ${Math.round(share * 100)}% size` : ''}${nave.carvings.waiting ? `, ${nave.carvings.waiting} carvings to cut` : ''}`;
  };
  if (still) document.body.classList.add('quiet');
  history.replaceState(null, '', `${location.search}#${encodeURIComponent(salt)}`);
  await build();
  requestAnimationFrame(frame);
}
start().catch(fail);
