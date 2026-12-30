/** A worker in the yard: makes what it is asked for, one thing at a time. */
import { buffersOf, fulfil, type Order } from './pieces';

const here = self as unknown as { onmessage: (e: MessageEvent<{ id: number; order: Order }>) => void; postMessage: (x: unknown, give?: Transferable[]) => void };
here.onmessage = ({ data: { id, order } }) => {
  try { const made = fulfil(order); here.postMessage({ id, made }, buffersOf(made)); } catch (e) { here.postMessage({ id, wrong: (e as Error)?.stack ?? String(e) }); }
};
