/**
 * The yard, where masons (workers) make the pieces of the building while the page goes on drawing. It keeps no order of its own: whenever a mason is free, the job that
 * matters most at that moment goes next, so a visitor who turns round changes what is made.
 *
 * A phone may stop a worker without a word, or fail to start one. So a job that takes far too long is given to another, and one that fails twice is done by the page itself.
 */
import type { Made, Order } from './pieces';

interface Job { id: number; order: Order; /** The lowest goes first. */ rank: () => number; tries: number; good: (x: never) => void; bad: (e: unknown) => void }
export interface Hands { /** How many masons. */ hands: number; /** Milliseconds after which a mason who has never finished anything is given up for lost. */ patience?: number; /** Milliseconds without work before the masons are sent home, which frees their memory. */ idle?: number }

export class Yard {
  private waiting: Job[] = []; private staff = new Set<{ job?: Job; leave: () => void; next: () => void }>(); private count = 0; private longest = 0; private own = Promise.resolve(); private home: ReturnType<typeof setTimeout> | undefined;
  /** How long jobs have taken here, against how long they were expected to. */ private spent = 0; private expected = 0;
  constructor(private o: Hands) {}
  /** Jobs that are not finished. */
  get busy() { return this.waiting.length + [...this.staff].filter((m) => m.job).length; }
  /** How many times slower than a fast computer this is. */
  get slowness() { return this.expected > 200 ? this.spent / this.expected : 1.5; }
  get hands() { return this.o.hands; }

  ask<K extends Order['kind']>(order: Extract<Order, { kind: K }>, rank: () => number, cost = 0): Promise<Made<K>> {
    clearTimeout(this.home);
    return new Promise((good, bad) => {
      const from = { at: 0 }, job: Job = { id: this.count++, order, rank: () => rank(), tries: 0, good: ((x: Made<K>) => { if (cost && from.at) { this.spent += performance.now() - from.at; this.expected += cost; } good(x); }) as (x: never) => void, bad };
      Object.defineProperty(job, 'begun', { value: from }); this.waiting.push(job); this.call();
    });
  }
  /** Forget whatever has not been started for this building. */
  clear(salt: string) { this.waiting = this.waiting.filter((j) => j.order.salt !== salt); }

  private call() { for (const m of [...this.staff]) if (!m.job && this.waiting.length) m.next(); while (this.waiting.length && this.staff.size < this.o.hands) if (!this.hire()) break; }
  private pick(): Job | undefined { let best = -1, least = Infinity; this.waiting.forEach((j, i) => { const r = j.rank(); if (r < least) { least = r; best = i; } }); return best < 0 ? undefined : this.waiting.splice(best, 1)[0]; }
  private again(j: Job) { if (++j.tries < 2) { this.waiting.push(j); this.call(); } else this.byHand(j); }
  /** Last of all, the page does it, which holds everything up for a moment. */
  private byHand(j: Job) { this.own = this.own.then(async () => { try { j.good((await import('./pieces')).fulfil(j.order) as never); } catch (e) { j.bad(e); } }); }
  private hire(): boolean {
    let w: Worker, alarm: ReturnType<typeof setTimeout> | undefined; const me: { job?: Job; leave: () => void; next: () => void } = { leave: () => { clearTimeout(alarm); w.terminate(); this.staff.delete(me); }, next: () => {} };
    const lost = () => { const { job } = me; me.job = undefined; me.leave(); if (job) this.again(job); };
    me.next = () => {
      clearTimeout(alarm); const job = (me.job = this.pick()); if (!job) { this.rest(); return; }
      // The page may have been too busy to hear of what was finished long ago, so whatever has come in is dealt with first.
      const time = this.longest ? Math.max(6000, this.longest * 8) : this.o.patience ?? 25000; alarm = setTimeout(() => { alarm = setTimeout(lost, 300); }, time);
      const from = (job as unknown as { begun: { at: number } }).begun; from.at = performance.now(); w.postMessage({ id: job.id, order: job.order });
    };
    try { w = new Worker(new URL('./mason.ts', import.meta.url), { type: 'module' }); } catch { const job = this.pick(); if (job) this.byHand(job); return this.waiting.length > 0; }
    this.staff.add(me);
    w.onmessage = ({ data }: MessageEvent<{ id: number; made?: never; wrong?: string }>) => {
      const { job } = me; if (!job || job.id !== data.id) return;
      me.job = undefined; this.longest = Math.max(this.longest, performance.now() - (job as unknown as { begun: { at: number } }).begun.at);
      me.next(); if (data.wrong) job.bad(new Error(data.wrong)); else job.good(data.made!);
    };
    w.onerror = (e) => { e.preventDefault?.(); lost(); }; me.next(); return true;
  }
  private rest() { const { idle } = this.o; if (!idle || this.busy) return; clearTimeout(this.home); this.home = setTimeout(() => { if (!this.busy) for (const m of [...this.staff]) m.leave(); }, idle); }
}
