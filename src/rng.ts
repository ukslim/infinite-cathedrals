/**
 * Random numbers by address. Every object asks for its own stream by name, for example `stream(salt, 'nave', 'pier 3', 'capital')`,
 * so what it gets does not depend on what was generated before it.
 */
export class Rng {
  constructor(private a: number, private b: number, private c: number, private d: number) { for (let i = 0; i < 12; i++) this.next(); }
  /** sfc32, 0..1 */
  next(): number {
    const t = (((this.a + this.b) | 0) + this.d) | 0;
    this.d = (this.d + 1) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = ((this.c << 21) | (this.c >>> 11)) + t | 0;
    return (t >>> 0) / 4294967296;
  }
  /** Remembers how far it has got. Call what this returns to go back there. */
  mark(): () => void { const { a, b, c, d } = this; return () => { Object.assign(this, { a, b, c, d }); }; }
  /** Draws something extra without moving on, so that whatever is drawn afterwards is what it would have been. */
  aside<T>(f: (r: Rng) => T): T { return f(new Rng(this.a ^ 0x5bd1e995, this.b, this.c ^ 0x2545f491, this.d)); }
  range(lo: number, hi: number) { return lo + (hi - lo) * this.next(); }
  int(lo: number, hi: number) { return Math.floor(this.range(lo, hi + 1)); }
  chance(p: number) { return this.next() < p; }
  /** Even spread about 0. */
  wobble(size: number) { return this.range(-size, size); }
  pick<T>(list: readonly T[]): T { return list[Math.min(list.length - 1, Math.floor(this.next() * list.length))]; }
}

const hash = (s: string, h: number) => {
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return h | 0;
};

export function stream(salt: string, ...address: (string | number)[]): Rng {
  const key = [salt, ...address].join('\u001f');
  return new Rng(hash(key, 0x811c9dc5), hash(key, 0x2f0b4a17), hash(key, 0x6d2b79f5), hash(key, 0x1b873593));
}
