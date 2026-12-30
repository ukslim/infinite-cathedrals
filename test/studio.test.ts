import { afterEach, describe, expect, it, vi } from 'vitest';
import { commission } from '../src/stations/commission';
import { studio } from '../src/stations/studio';
import type { Order } from '../src/stations/worker';

/** Stands in for the workers. `mood` says what becomes of a station when it is asked for the k-th time: painted, blank, a crash, or silence. */
type Mood = 'paint' | 'blank' | 'crash' | 'silent';
const played = (mood: (n: number, k: number) => Mood) => {
  const asked = new Map<number, number>(); let open = 0, most = 0;
  vi.stubGlobal('Worker', class {
    onmessage?: (e: unknown) => void; onerror?: (e: unknown) => void; private gone = false;
    constructor() { most = Math.max(most, ++open); }
    terminate() { if (!this.gone) { this.gone = true; open--; } }
    postMessage({ stations: [n] }: Order) {
      const k = (asked.get(n) ?? 0) + 1, m = mood(n, k); asked.set(n, k); if (m === 'silent') return;
      setTimeout(() => { if (this.gone) return; if (m === 'crash') this.onerror?.({ message: 'no' }); else this.onmessage?.({ data: { n, w: 8, h: 8, picture: 8, data: new Uint8ClampedArray(256).fill(m === 'blank' ? 0 : 120), reads: '' } }); }, 5);
    }
  });
  return { asked, open: () => open, most: () => most };
};
const painted = (mood: (n: number, k: number) => Mood) => {
  vi.useFakeTimers(); const w = played(mood), done: number[] = [], lost: number[] = [], stop = studio(commission('wells', 'mosaic', 1890), 8, (d) => done.push(d.n), (_, n) => lost.push(n), { hands: 3, patience: 1000 });
  return { ...w, done, lost, stop, run: () => vi.advanceTimersByTimeAsync(20000) };
};
const every = Array.from({ length: 14 }, (_, n) => n), sorted = (a: number[]) => [...a].sort((x, y) => x - y);
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('the painting of a set', () => {
  it('paints each station once, and lets everyone go home', async () => { const s = painted(() => 'paint'); await s.run(); expect(sorted(s.done)).toEqual(every); expect([...s.asked.values()].every((k) => k === 1)).toBe(true); expect([s.open(), s.most()]).toEqual([0, 3]); });
  it.each(['crash', 'silent', 'blank'] as const)('has a station painted again after a %s', async (m) => { const s = painted((n, k) => (k === 1 && n % 3 === 1 ? m : 'paint')); await s.run(); expect(sorted(s.done)).toEqual(every); expect(s.lost).toEqual([]); expect(s.open()).toBe(0); expect(s.most()).toBe(3); });
  it('paints the rest when one can never be done, and says which', async () => { const s = painted((n) => (n === 4 ? 'crash' : 'paint')); await s.run(); vi.useRealTimers(); await vi.waitFor(() => expect(s.lost).toEqual([4]), 5000); expect(sorted(s.done)).toEqual(every.filter((n) => n !== 4)); }); // there is no canvas here, so the page cannot help
  it('gives up on none unheard when nobody can paint at all', async () => { const s = painted(() => 'crash'); await s.run(); vi.useRealTimers(); await vi.waitFor(() => expect(sorted(s.lost)).toEqual(every), 5000); expect([s.done.length, s.open()]).toEqual([0, 0]); });
  it('stops when it is called off', async () => { const s = painted(() => 'paint'); s.stop(); await s.run(); expect([s.done.length, s.open()]).toEqual([0, 0]); });
});
