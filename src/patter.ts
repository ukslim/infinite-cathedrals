/** What the page says while a building goes up: what is really being done, and now and then something that is not. */
const IDLE = ['Reticulating splines', 'Consulting the bishop', 'Waiting for the mortar to dry', 'Paying the masons in ale', 'Evicting pigeons from the tower', 'Blaming the last architect', 'Losing the plans', 'Finding the plans', 'Untangling the bell ropes', 'Waking the verger', 'Facing east, more or less', 'Calibrating the gloom', 'Tuning the echo', 'Buffering the incense', 'Negotiating with the dean and chapter', 'Settling the foundations', 'Unsettling the foundations', 'Counting angels on a pinhead', 'Ageing the stone by hand', 'Sweeping up the chippings', 'Interpolating the clergy', 'Passing the collection plate', 'Hiding the mason’s self-portrait', 'Checking the roof for lead thieves', 'Rounding the arches', 'Pointing the arches', 'Converging the parallel lines', 'Warming up the choir', 'Chilling the pews', 'Appealing for the roof fund'];

export class Patter {
  private left: string[] = []; private count = 0; private timer: ReturnType<typeof setInterval> | undefined;
  /** `every`: milliseconds that each message stays, so that it can be read. */
  constructor(private put: (text: string) => void, private every = 800) {}
  private idle() { if (!this.left.length) this.left = IDLE.map((t) => [Math.random(), t] as const).sort((a, b) => a[0] - b[0]).map(([, t]) => t); return this.left.pop()!; }
  private show(text: string) { this.put(`${text}…`); this.count++; }
  /** Something new every so often. `doing` says what is really going on; every third message is idle talk, and so is any when it has nothing to say. */
  start(first: string, doing: () => string | undefined = () => undefined) { this.stop(); this.count = 0; this.show(first); let said = first; this.timer = setInterval(() => { const real = this.count % 3 === 2 ? undefined : doing(); this.show(real && real !== said ? (said = real) : this.idle()); }, this.every); }
  stop() { clearInterval(this.timer); }
}
