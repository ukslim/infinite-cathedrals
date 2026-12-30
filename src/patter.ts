/** What the page says while a building goes up: what is really being done, and now and then something that is not. */
const IDLE = ['Reticulating splines', 'Consulting the bishop', 'Waiting for the mortar to dry', 'Paying the masons in ale', 'Evicting pigeons from the tower', 'Blaming the last architect', 'Losing the plans', 'Finding the plans', 'Untangling the bell ropes', 'Waking the verger', 'Facing east, more or less', 'Calibrating the gloom', 'Tuning the echo', 'Buffering the incense', 'Negotiating with the dean and chapter', 'Settling the foundations', 'Unsettling the foundations', 'Counting angels on a pinhead', 'Ageing the stone by hand', 'Sweeping up the chippings', 'Interpolating the clergy', 'Passing the collection plate', 'Hiding the mason’s self-portrait', 'Checking the roof for lead thieves', 'Rounding the arches', 'Pointing the arches', 'Converging the parallel lines', 'Warming up the choir', 'Chilling the pews', 'Appealing for the roof fund'];

export class Patter {
  private left: string[] = []; private shown = -Infinity; private count = 0; private timer: ReturnType<typeof setInterval> | undefined;
  /** `every`: milliseconds that each message stays, so that it can be read. */
  constructor(private put: (text: string) => void, private every = 650) {}
  private idle() { if (!this.left.length) this.left = IDLE.map((t) => [Math.random(), t] as const).sort((a, b) => a[0] - b[0]).map(([, t]) => t); return this.left.pop()!; }
  private show(text: string) { this.put(`${text}…`); this.shown = performance.now(); this.count++; }
  /** For work that leaves the page free: something new every so often. */
  start(first: string) { this.stop(); this.show(first); this.timer = setInterval(() => this.show(this.idle()), this.every * 1.6); }
  stop() { clearInterval(this.timer); }
  /** For work that does not: called before each step of it. If the last message has had its time, shows the next and lets the browser draw it. Every third is idle talk, and so is any step without words. */
  say = async (doing = '') => {
    if (performance.now() - this.shown < this.every) return;
    this.show(!doing || this.count % 3 === 2 ? this.idle() : doing);
    // Browsers draw nothing in a tab that is out of sight, so do not wait for it for long.
    await new Promise<void>((r) => { const go = () => { clearTimeout(late); setTimeout(r); }, late = setTimeout(r, 60); requestAnimationFrame(go); });
  };
}
