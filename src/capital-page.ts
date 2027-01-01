/**
 * Test page: one stiff-leaf capital on a shaft, or nine side by side.
 * #salt picks the carving. ?nine, ?boss (a boss, seen from below), ?is=dragon,owl (what is on it; with ?nine one after another), ?clay, ?yaw, ?pitch, ?zoom, ?level (0..3) and ?still are for screenshots.
 */
import { carve, growBoss, growCapital, type Shows } from './capital';
import { Baker, LEVELS } from './bake';
import { Viewer, type Camera, type Piece } from './view';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const q = new URLSearchParams(location.search), num = (k: string, or: number) => (q.has(k) ? Number(q.get(k)) : or);
const fail = (e: unknown) => { console.error(e); $('error').textContent = e instanceof Error ? e.message : String(e); $('error').style.display = 'grid'; };
const random = () => Math.random().toString(36).slice(2, 8);
const fromHash = () => decodeURIComponent(location.hash.slice(1));

async function start() {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw new Error('This page needs WebGPU, which this browser does not offer. Try an up-to-date Chrome, Edge or Safari.');
  const big = Math.min(adapter.limits.maxStorageBufferBindingSize, 256 << 20);
  const device = await adapter.requestDevice({ requiredLimits: { maxStorageBufferBindingSize: big, maxBufferSize: big } });
  device.addEventListener('uncapturederror', (e) => fail((e as GPUUncapturedErrorEvent).error));
  device.lost.then((i) => { if (i.reason !== 'destroyed') fail(new Error(`The graphics device was lost: ${i.message}`)); });
  const canvas = $<HTMLCanvasElement>('c'), context = canvas.getContext('webgpu')!, format = navigator.gpu.getPreferredCanvasFormat();
  context.configure({ device, format, alphaMode: 'opaque' });
  const viewer = new Viewer(device, context, format), baker = await Baker.create(device);

  let salt = fromHash() || random(), nine = q.has('nine'), pieces: Piece[] = [], level = -1, busy = false, dirty = true, build = 0;
  const still = q.has('still'), cam: Camera = { yaw: num('yaw', -20) * Math.PI / 180, pitch: num('pitch', -18) * Math.PI / 180, away: 4, fov: 0.2, target: [0, num('across', 0), num('up', 0.15)] };
  const WIDE = 0.2, home = [0, 0, 0.15];
  cam.fov = WIDE / num('zoom', 1);
  viewer.clay = q.has('clay');
  const columns = () => (nine ? 3 : 1);

  /** The coarsest grid whose cells stay under about three pixels: vertices are moved on to the true surface, so finer adds nothing. */
  const wanted = () => {
    if (q.has('level')) return Math.min(num('level', 2), LEVELS.findIndex((n) => n === baker.top));
    const mm = (2 * Math.tan(cam.fov / 2) * cam.away) / (canvas.height / columns()), k = LEVELS.findIndex((n) => 0.68 / n < 3 * mm);
    return Math.min(k < 0 ? LEVELS.length - 1 : k, LEVELS.findIndex((n) => n === baker.top));
  };
  const report = (first?: { grow: number; cut: number; shade: number; total: number }) => {
    const c = pieces[0]?.capital.carver;
    $('name').textContent = nine ? `${salt}: nine carvers` : `${salt}: ${c?.hand}, ${c?.stems} stems${c?.tiers === 2 ? ' in two tiers' : ''}, ${c?.lobes} lobes`;
    const tris = pieces.reduce((n, p) => n + p.cut.indexCount / 3, 0), line = `${(tris / 1000).toFixed(0)}k triangles, ${(pieces[0].cut.voxel * 1000).toFixed(1)} mm grid`;
    if (first) made = `Made in ${first.total.toFixed(0)} ms${nine ? ' for all nine' : ''} (cutting ${first.cut.toFixed(0)}, shade ${first.shade.toFixed(0)})`;
    $('stats').textContent = [made, line].join('\n');
  };
  let made = '';

  async function make() {
    const id = ++build, t0 = performance.now(), names = nine ? Array.from({ length: 9 }, (_, i) => (i ? `${salt}-${i + 1}` : salt)) : [salt], lv = wanted(), next: Piece[] = [], sum = { grow: 0, cut: 0, shade: 0, total: 0 };
    busy = true;
    const shows = q.get('is')?.split(',') as Shows[] | undefined;
    for (const [i, name] of names.entries()) {
      const t = performance.now(), capital = shows ? carve(shows[i % shows.length], name) : q.has('boss') ? growBoss(name) : growCapital(name);
      sum.grow += performance.now() - t;
      const p = await viewer.piece(baker, name, capital, LEVELS[lv], nine ? 96 : 160);
      sum.cut += p.ms.cut; sum.shade += p.ms.shade;
      next.push(p);
      if (id !== build) { next.forEach(Viewer.free); return; }
    }
    sum.total = performance.now() - t0;
    pieces.forEach(Viewer.free);
    pieces = next; level = lv; busy = false; dirty = true;
    report(sum);
    // For tools/shots.mjs
    (window as unknown as { made: unknown }).made = { ...sum, level: lv, longest: pieces.map((p) => p.cut.longest), triangles: pieces.map((p) => p.cut.indexCount / 3), blades: pieces.map((p) => p.capital.blades.length) };
  }
  /** Recut at another grid when the zoom asks for it; the old mesh stays up until the new one is ready. */
  async function refine() {
    const id = build, lv = wanted();
    if (busy || lv === level || !pieces.length) return;
    busy = true;
    for (const p of pieces) { const cut = await baker.cut(p.capital, LEVELS[lv]); if (id !== build) { Viewer.freeCut(cut); return; } Viewer.freeCut(p.cut); p.cut = cut; }
    level = lv; busy = false; dirty = true;
    report();
  }

  const setSalt = (s: string) => { salt = s; history.replaceState(null, '', `#${encodeURIComponent(s)}`); make().catch(fail); };
  addEventListener('hashchange', () => { const s = fromHash(); if (s && s !== salt) setSalt(s); });
  $('new').onclick = () => setSalt(random());
  const label = () => { $('nine').textContent = nine ? 'Show one' : 'Compare nine'; $('clay').textContent = viewer.clay ? 'Show stone' : 'Plain grey'; };
  $('nine').onclick = () => { nine = !nine; cam.fov = WIDE; cam.target = [0, 0, home[2]]; label(); make().catch(fail); };
  $('clay').onclick = () => { viewer.clay = !viewer.clay; dirty = true; label(); };
  label();

  const fingers = new Map<number, [number, number]>();
  /** Zoom on whatever is at (x, y), like raising binoculars to it. Zooming out drifts back to the whole capital. */
  const zoomBy = (k: number, x: number, y: number) => {
    const fov = Math.min(WIDE * 1.8, Math.max(WIDE / 8, cam.fov * k)), cols = columns(), w = canvas.clientWidth / cols, h = canvas.clientHeight / cols;
    const move = (2 * (Math.tan(cam.fov / 2) - Math.tan(fov / 2)) * cam.away) / h, right = ((x % w) - w / 2) * move, up = (h / 2 - (y % h)) * move, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw), sp = Math.sin(cam.pitch);
    const off = [cam.target[0] - sy * right - cy * sp * up, cam.target[1] + cy * right - sy * sp * up, cam.target[2] + Math.cos(cam.pitch) * up - home[2]];
    const far = Math.hypot(...off), most = 0.36 * Math.max(0, 1 - fov / WIDE), keep = far > most ? most / far : 1;
    cam.target = [off[0] * keep, off[1] * keep, home[2] + off[2] * keep];
    cam.fov = fov; dirty = true;
  };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); });
  for (const n of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(n, (e) => fingers.delete(e.pointerId));
  canvas.addEventListener('pointermove', (e) => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; }, before = fingers.size === 2 ? spread() : 0;
    const dx = e.clientX - was[0], dy = e.clientY - was[1], share = cam.fov / WIDE;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (before) { const [a, b] = [...fingers.values()]; zoomBy(before / spread(), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    else if (e.shiftKey || e.buttons === 2) cam.target[2] = Math.min(0.42, Math.max(-0.2, cam.target[2] + dy * 0.0012 * share));
    else { cam.yaw -= dx * 0.008 * Math.max(0.12, share); cam.pitch = Math.min(1.2, Math.max(-1.45, cam.pitch + dy * 0.006 * Math.max(0.12, share))); }
    dirty = true;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoomBy(Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY); }, { passive: false });

  const resize = () => { const d = Math.min(devicePixelRatio, 2); canvas.width = Math.max(1, Math.round(canvas.clientWidth * d)); canvas.height = Math.max(1, Math.round(canvas.clientHeight * d)); dirty = true; };
  addEventListener('resize', resize);
  resize();
  if (still) $('panel').style.display = q.has('panel') ? '' : 'none';
  history.replaceState(null, '', `#${encodeURIComponent(salt)}`);
  await make();
  const frame = () => {
    if (dirty && pieces.length) { dirty = false; viewer.draw(pieces, columns(), cam); refine().catch(fail); }
    requestAnimationFrame(frame);
  };
  frame();
  await device.queue.onSubmittedWorkDone();
  requestAnimationFrame(() => document.body.classList.add('ready'));
}
start().catch(fail);
