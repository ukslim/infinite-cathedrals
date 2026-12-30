/** Shares the painting of a set between a few workers, and sees to it that every picture gets painted. */
import type { Commission } from './commission';
import type { Done, Order } from './worker';

/** A picture nobody could have painted: a phone that runs short of memory hands out canvases that stay empty. */
export const blank = (d: Pick<Done, 'data'>) => { for (let i = 0; i < d.data.length; i += 4 * 61) if (d.data[i] + d.data[i + 1] + d.data[i + 2] > 24) return false; return true; };

/**
 * Calls `each` as every station is finished, in no fixed order. The answer calls the whole thing off.
 *
 * A phone may stop a worker without a word, or fail to start one, and its pictures would stay black for good. So each worker is given one station at a time. If it
 * fails, comes back blank or takes longer than `patience` (in milliseconds, and less once it has shown that it can paint), another worker tries, twice; and then the page paints it itself, which holds everything up for
 * a moment. `failed` is called only for a station that even the page could not paint.
 */
export function studio(c: Commission, wide: number, each: (d: Done) => void, failed: (e: unknown, n: number) => void, { hands = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) >> 1)), patience = 15000 } = {}): () => void {
  const { salt, artist, year } = c, waiting = Array.from({ length: 14 }, (_, n) => n), tries = waiting.map(() => 0), staff = new Set<() => void>(); let off = false, own = Promise.resolve();
  const byHand = async (n: number) => {
    if (off) return;
    try { const { paint } = await import('./artists'), d = { n, ...paint(c, n, wide) } as Done; if (off) return; if (blank(d)) throw new Error(`Station ${n + 1} came out blank`); each(d); } catch (e) { if (!off) failed(e, n); }
  };
  const again = (n: number) => { if (off) return; if (++tries[n] < 3) waiting.unshift(n); else own = own.then(() => byHand(n)); if (waiting.length) hire(); };
  const hire = () => {
    let w: Worker, n: number | undefined, alarm: ReturnType<typeof setTimeout> | undefined, time = patience;
    const leave = () => { clearTimeout(alarm); w.terminate(); staff.delete(leave); }, lost = () => { const was = n; n = undefined; leave(); if (was !== undefined) again(was); };
    // The page may have been too busy to hear of a picture that was finished long ago: whatever has come in is dealt with first.
    const next = () => { clearTimeout(alarm); n = waiting.shift(); if (n === undefined) { leave(); return; } alarm = setTimeout(() => { alarm = setTimeout(lost, 250); }, time); w.postMessage({ salt, artist, year, stations: [n], wide } satisfies Order); };
    try { w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }); } catch { const left = waiting.shift(); if (left !== undefined) again(left); return; }
    staff.add(leave); w.onmessage = (e: MessageEvent<Done>) => { if (off || e.data.n !== n) return; if (blank(e.data)) { lost(); return; } each(e.data); time = patience * 0.4; next(); }; w.onerror = (e) => { e.preventDefault?.(); lost(); }; next();
  };
  for (let i = 0; i < hands; i++) hire();
  return () => { off = true; for (const leave of [...staff]) leave(); };
}
