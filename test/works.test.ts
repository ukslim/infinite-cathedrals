/** What is made, when, and by whom. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { V3 } from '../src/capital';
import { furnish, furnished } from '../src/nave/furnish';
import { PAGES, Pages } from '../src/nave/pages';
import { carveThing } from '../src/nave/pieces';
import { planOf } from '../src/nave/plan';
import { placeOf, walkTo } from '../src/nave/reach';
import { eyeOf, Works } from '../src/nave/works';
import { Yard } from '../src/nave/yard';

const salts = ['wells', 'york', 'ely', 'exeter', 'lincoln', 'salt 3'], look = (eye: V3, yaw = 0) => ({ eye, yaw, pitch: 0, fov: 1 });

describe('things', () => {
  it('come out the same whichever is carved first, and however often', () => {
    for (const s of salts) {
      const f = furnish(planOf(s)), g = furnish(planOf(s)), one = new Map(f.things.map((t) => [t.name, carveThing(f, t.name, 1)])), was = JSON.stringify([f.solid, f.bays, f.letterings]);
      for (const t of [...g.things].reverse()) { const a = carveThing(g, t.name, 1), b = one.get(t.name)!; expect(Buffer.from(a.vertices).equals(Buffer.from(b.vertices)), `${s}: ${t.name}`).toBe(true); expect(a.index, `${s}: ${t.name}`).toEqual(b.index); }
      expect(JSON.stringify([g.solid, g.bays, g.letterings]), s).toBe(was); expect(JSON.stringify([f.solid, f.bays, f.letterings]), s).toBe(was);
    }
  });
  it('are where the plan says they are', () => { for (const s of salts) { const f = furnish(planOf(s)); for (const t of f.things) { const { box: [lo, hi] } = carveThing(f, t.name, 4); expect(t.at.every((x, i) => lo[i] >= x - t.reach - 0.01 && hi[i] <= x + t.reach + 0.01), `${s}: ${t.name}`).toBe(true); } expect(new Set(f.things.map((t) => t.name)).size).toBe(f.things.length); } });
  it('may be many', () => { const p = planOf('wells'), t0 = performance.now(), f = furnish(p, 400), t = performance.now() - t0; expect(f.things.length).toBeGreaterThan(450); expect(t).toBeLessThan(150); expect(f.letterings.length).toBeGreaterThan(100); expect(furnished(p).letterings).toEqual(f.letterings.slice(0, f.letterings.length - 80)); });
});

describe('pages', () => {
  const eye = (y: number, fov = 1) => eyeOf({ eye: [0, y, 1.6], yaw: 0, pitch: 0, fov }, 1.5), row = Array.from({ length: 100 }, (_, i): V3 | undefined => (i ? [0, i * 2, 1.6] : undefined));
  it('hold the nearest, and what is always needed', () => {
    const at = new Map<number, number>(), p = new Pages(10, row, (page, slot) => { at.set(slot, page); }), fill = (e: ReturnType<typeof eye>) => { let n = 0; while (p.next(e)) expect(++n).toBeLessThan(30); return n; };
    expect(fill(eye(0))).toBe(10); expect([...at.values()].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(fill(eye(0))).toBe(0); expect(fill(eye(2))).toBeLessThan(3); fill(eye(150)); expect(at.size).toBe(10); expect([...at.values()]).toContain(0); expect([...at.values()]).toContain(75);
    for (const [slot, page] of at) expect(p.slots[page]).toBe(slot); expect(p.slots.filter((s) => s !== 255).length).toBe(10); expect(p.slots.length).toBe(PAGES);
  });
  it('come nearer through the zoom', () => { const got: number[] = [], p = new Pages(5, [[0, -9, 1.6], [0, 40, 1.6]], (page) => { got.push(page); }); p.next(eye(0, 0.05)); expect(got).toEqual([1]); });
});

describe('the way there', () => {
  it('is nothing to the room one is in, and longer to rooms further on', () => {
    for (const s of salts) {
      const p = planOf(s), nave: V3 = [0, 0, 1.65], h: V3 = [p.chapter.x, p.chapter.y, 1.65], k: V3 = [p.cloister.x - p.cloister.half - 1, p.cloister.y, 1.65];
      expect([placeOf(p, nave), placeOf(p, h), placeOf(p, k), placeOf(p, [0, p.cross.y, 1.65])], s).toEqual(['nave', 'chapter', 'walk', 'crossing']);
      expect(walkTo(p, nave, 'nave'), s).toBe(0); expect(walkTo(p, h, 'chapter'), s).toBe(0);
      const far = walkTo(p, nave, 'chapter'), near = walkTo(p, [p.cross.gable - 2, p.cross.y, 1.65], 'chapter'); expect(far, s).toBeGreaterThan(near + 5); expect(walkTo(p, nave, 'walk'), s).toBeGreaterThanOrEqual(far);
    }
  });
});

describe('the yard', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  /** Workers that do as `act` says with each order: answer, fail, or never answer. */
  const staff = (act: (name: string, reply: (d: object) => void, w: { onerror?: (e: object) => void }) => void) => { let hired = 0; vi.stubGlobal('Worker', class { onmessage?: (e: { data: object }) => void; onerror?: (e: object) => void; constructor() { hired++; } postMessage({ id, order }: { id: number; order: { name: string } }) { queueMicrotask(() => act(order.name, (d) => this.onmessage?.({ data: { id, ...d } }), this)); } terminate() { this.onmessage = undefined; } }); return () => hired; };
  const order = (name: string) => ({ salt: 'a', lean: false, crowd: 0, kind: 'thing' as const, name, least: 0 });
  it('does what matters most at the moment a mason is free', async () => {
    const done: string[] = [], held: (() => void)[] = []; staff((n, reply) => { held.push(() => { done.push(n); reply({ made: n }); }); });
    const y = new Yard({ hands: 1 }); let turn = 1; const all = ['a', 'b', 'c'].map((n, i) => y.ask(order(n), () => i * turn)); await Promise.resolve(); turn = -1;
    for (let i = 0; i < 3; i++) { held.shift()!(); await new Promise((r) => setTimeout(r)); } await Promise.all(all); expect(done).toEqual(['a', 'c', 'b']); expect(y.busy).toBe(0);
  });
  it('gives the work of a mason who vanished to another', async () => {
    vi.useFakeTimers(); let first = true; const hired = staff((n, reply) => { if (first) { first = false; return; } reply({ made: n }); }), y = new Yard({ hands: 1, patience: 1000 }), made = y.ask(order('a'), () => 0);
    await vi.advanceTimersByTimeAsync(3000); expect(await made).toBe('a'); expect(hired()).toBe(2);
  });
  it('passes on what went wrong', async () => { staff((_, reply) => reply({ wrong: 'no such thing' })); await expect(new Yard({ hands: 1 }).ask(order('a'), () => 0)).rejects.toThrow('no such thing'); });
  it('forgets another building', async () => { const held: (() => void)[] = []; staff((n, reply) => { held.push(() => reply({ made: n })); }); const y = new Yard({ hands: 1 }); void y.ask(order('a'), () => 0); void y.ask(order('b'), () => 1); await Promise.resolve(); expect(y.busy).toBe(2); y.clear('a'); expect(y.busy).toBe(1); });
});

describe('the works', () => {
  it('begin with what can be seen, and leave the wings for later', () => {
    for (const lean of [false, true]) { const asked: string[] = [], yard = { ask: (o: { name: string }) => { asked.push(o.name); return new Promise(() => {}); }, clear() {}, slowness: 1, hands: 4 } as unknown as Yard, w = new Works('york', lean, yard); w.begin(look([0, -20, 1.65]), 1.5, 800); expect(asked).toContain('bay'); expect(asked).toContain('screen'); expect(asked.some((n) => /chapter|walk|out|corner|slype/.test(n))).toBe(false); }
  });
});
