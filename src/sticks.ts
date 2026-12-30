/** Two thumb sticks for touch screens: the left one walks, the right one looks round. Both can be held at once, while other fingers drag or pinch the picture. */

/** How far a stick is pushed, across and up, from 0 to 1 in all. `dx` and `dy` are pixels from its middle, and `reach` is as far as it goes. A thumb at rest is never quite still, so the first bit counts for nothing. */
export function push(dx: number, dy: number, reach: number): [number, number] {
  const REST = 0.12, l = Math.hypot(dx, dy), m = Math.min(1, Math.max(0, (l / reach - REST) / (1 - REST)));
  return m ? [(dx / l) * m, (-dy / l) * m] : [0, 0];
}
/** Metres a second, for a stick pushed by `m`: a stroll for most of the way, and a run at the edge. The same speeds as with the keyboard. */
export const strideOf = (m: number) => (m < 0.75 ? 1.7 * (m / 0.75) : 1.7 + (4.2 - 1.7) * ((m - 0.75) / 0.25));

/** Makes an element with a `.knob` inside it into a stick. The pair returned is always up to date. */
export function stick(e: HTMLElement): [number, number] {
  const at: [number, number] = [0, 0], knob = e.querySelector<HTMLElement>('.knob')!; let finger: number | undefined;
  const put = (x: number, y: number) => { knob.style.transform = `translate(${x}px, ${y}px)`; e.classList.toggle('held', finger !== undefined); };
  const move = (v: PointerEvent) => { const r = e.getBoundingClientRect(), reach = r.width / 2 - knob.offsetWidth / 4, dx = v.clientX - r.left - r.width / 2, dy = v.clientY - r.top - r.height / 2, k = Math.min(1, reach / (Math.hypot(dx, dy) || 1)); [at[0], at[1]] = push(dx, dy, reach); put(dx * k, dy * k); };
  const drop = () => { finger = undefined; at[0] = at[1] = 0; put(0, 0); };
  e.addEventListener('pointerdown', (v) => { if (finger !== undefined) return; finger = v.pointerId; e.setPointerCapture(finger); move(v); });
  e.addEventListener('pointermove', (v) => { if (v.pointerId === finger) move(v); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) e.addEventListener(n, (v) => { if (v.pointerId === finger) drop(); });
  e.addEventListener('contextmenu', (v) => v.preventDefault()); addEventListener('blur', drop); // a long press is not a click, and a call must not leave the visitor walking
  return at;
}
