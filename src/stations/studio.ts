/** Shares the painting of a set between a few workers. */
import type { Commission } from './commission';
import type { Done, Order } from './worker';

/** Calls `each` as every station is finished, in no fixed order. The answer calls the whole thing off. */
export function studio({ salt, artist, year }: Commission, wide: number, each: (d: Done) => void, failed: (e: unknown) => void): () => void {
  const hands = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) >> 1)), workers = Array.from({ length: hands }, (_, i) => {
    const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }), stations = Array.from({ length: 14 }, (_, n) => n).filter((n) => n % hands === i); let left = stations.length;
    w.onmessage = (e: MessageEvent<Done>) => { each(e.data); if (!--left) w.terminate(); }; w.onerror = (e) => { failed(new Error(`A station could not be painted: ${e.message || 'the painter did not start'}`)); w.terminate(); }; w.postMessage({ salt, artist, year, stations, wide } satisfies Order); return w;
  });
  return () => workers.forEach((w) => w.terminate());
}
