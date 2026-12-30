/** Paints stations away from the page, so that nobody has to stand still while they dry. */
import { paint } from './artists';
import { commission, type Artist } from './commission';

export interface Order { salt: string; artist: Artist; /** From 0. */ stations: number[]; /** Pixels across. */ wide: number }
export interface Done { n: number; w: number; h: number; picture: number; data: Uint8ClampedArray<ArrayBuffer>; reads: string }
self.onmessage = (e: MessageEvent<Order>) => { const { salt, artist, stations, wide } = e.data, c = commission(salt, artist); for (const n of stations) { const a = paint(c, n, wide); self.postMessage({ n, ...a }, { transfer: [a.data.buffer] }); } };
