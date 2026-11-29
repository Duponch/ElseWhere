export const CRICKET_BED = 'ambient.night-insects';
export const CRICKET_CHIRPS = [
  'ambient.cricket-pair', 'ambient.cricket-triplet', 'ambient.cricket-trill', 'ambient.cricket-ticks',
  'ambient.cricket-distant', 'ambient.cricket-broken', 'ambient.cricket-slow', 'ambient.cricket-tremolo',
] as const;

interface Chirp {
  source: AudioBufferSourceNode;
  pan: StereoPannerNode;
  gain: GainNode;
}

/** A second, sparse layer over the bed. The game and the review page share
 * the timing and mix. A gap also pulls the bed down, leaving room for silence. */
export class CricketScatter {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private chirp: Chirp | undefined;
  private previous = -1;
  private resting = false;
  private level = 1;

  constructor(
    private readonly context: AudioContext,
    private readonly output: AudioNode,
    private readonly bed: GainNode,
    private readonly pick: (kind: typeof CRICKET_CHIRPS[number]) => { buffer: AudioBuffer; gain: number } | undefined,
    private readonly random = Math.random,
  ) {
    this.schedule(900 + this.random() * 2700);
  }

  setLevel(level: number): void { this.level = level; }
  get buffer(): AudioBuffer | null | undefined { return this.chirp?.source.buffer; }

  dispose(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (!this.chirp) return;
    const chirp = this.chirp;
    this.release(chirp);
    try { chirp.source.stop(); } catch { /* Already ended. */ }
  }

  private schedule(ms: number): void { this.timer = setTimeout(() => this.step(), ms); }

  private step(): void {
    if (this.context.state !== 'running') { this.schedule(2000); return; }
    const now = this.context.currentTime;
    if (!this.resting && this.random() < .18) {
      this.resting = true;
      this.bed.gain.setTargetAtTime(.18, now, .9);
      this.schedule(7500 + this.random() * 8200);
      return;
    }
    if (this.resting) {
      this.resting = false;
      this.bed.gain.setTargetAtTime(1, now, .9);
    }
    if (this.level > .02 && !this.chirp) this.play();
    this.schedule(1750 + this.random() * 3750);
  }

  private play(): void {
    const count = CRICKET_CHIRPS.length;
    const index = this.previous < 0 ? Math.floor(this.random() * count)
      : (this.previous + 1 + Math.floor(this.random() * (count - 1))) % count;
    const take = this.pick(CRICKET_CHIRPS[index]!);
    if (!take) return;
    const source = this.context.createBufferSource(), pan = this.context.createStereoPanner(), gain = this.context.createGain();
    source.buffer = take.buffer;
    source.playbackRate.value = .88 + this.random() * .18;
    pan.pan.value = this.random() * 1.52 - .76;
    gain.gain.value = take.gain * this.level * (.38 + this.random() * .52);
    source.connect(pan).connect(gain).connect(this.output);
    const chirp = { source, pan, gain };
    this.chirp = chirp;
    source.onended = () => this.release(chirp);
    try { source.start(); this.previous = index; }
    catch { this.release(chirp); }
  }

  private release(chirp: Chirp): void {
    if (this.chirp !== chirp) return;
    this.chirp = undefined;
    chirp.source.onended = null;
    chirp.source.disconnect();
    chirp.pan.disconnect();
    chirp.gain.disconnect();
  }
}
