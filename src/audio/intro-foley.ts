/** Lightweight procedural Web Audio foley exclusively for the intro cinematic:
 * oak parquet & woven rug footsteps, gentle release whoosh, and tactile plastic LEGO impacts.
 * Respects user mute/volume/hidden preferences and closes cleanly on intro exit (zero residual cost). */
export class IntroFoleyAudio {
  private context: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private disposed = false;
  /** Owners sharing this instance (the director and the landing-impact tracker). */
  private users = 1;

  constructor(
    private readonly isSoundEnabled: () => boolean,
    private readonly getVolume: () => number,
  ) {}

  /** Add an owner: the context closes when every owner has called dispose(). */
  share(): this {
    if (!this.disposed) this.users++;
    return this;
  }

  /** Open the audio context and build the noise buffer ahead of the first sound: opening the
   * output device costs tens of milliseconds, which must not land on a footstep or an impact. */
  prepare(): void {
    this.ensureContext();
  }

  private ensureContext(): AudioContext | null {
    if (typeof AudioContext === 'undefined' || typeof document === 'undefined') return null;
    if (this.disposed || !this.isSoundEnabled() || this.getVolume() <= 0 || document.hidden) return null;
    if (!this.context) {
      try {
        this.context = new AudioContext();
        if (this.context.state === 'suspended') void this.context.resume().catch(() => undefined);
      } catch {
        return null;
      }
    }
    if (this.context.state !== 'running') return null;
    if (!this.noiseBuffer) {
      const length = Math.floor(this.context.sampleRate * 0.4);
      const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      let s = 4219;
      for (let i = 0; i < length; i++) {
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        data[i] = (s / 4294967296) * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.context;
  }

  /** Warm wooden floorboard step or softer woven rug step synced to heel strike. */
  playFootstep(onRug: boolean, foot: 'left' | 'right'): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const vol = this.getVolume() * (onRug ? 0.11 : 0.17);
    const pitchBias = foot === 'left' ? 1.0 : 0.94;

    // Warm low thump of a socked/soft foot on oak floorboard or rug.
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime((onRug ? 78 : 112) * pitchBias, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + (onRug ? 0.08 : 0.11));
    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.linearRampToValueAtTime(vol, now + 0.008);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + (onRug ? 0.095 : 0.13));
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);

    // Subtle board creak / fabric brush transient.
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = (onRug ? 360 : 620) * pitchBias;
    filter.Q.value = onRug ? 1.4 : 2.6;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(vol * (onRug ? 0.45 : 0.6), now + 0.006);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now, 0, 0.08);
  }

  /** Soft airy whoosh as the hand flicks open and launches the three capsules. */
  playThrowWhoosh(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const vol = this.getVolume() * 0.14;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(260, now);
    filter.frequency.exponentialRampToValueAtTime(840, now + 0.11);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.24);
    filter.Q.value = 1.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.07);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now, 0.05, 0.26);
  }

  /** Crisp tactile plastic/LEGO clatter impact on the diorama floor (strength ∈ (0, 1]). */
  playCapsuleBounce(strength: number, capsuleIndex: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const vol = this.getVolume() * 0.24 * Math.max(0.18, strength);
    const toneScale = 0.92 + (capsuleIndex % 3) * 0.09;

    // Crisp polycarbonate LEGO shell click (two short resonant partials).
    for (const [freq, decay, share] of [
      [1480 * toneScale, 0.032, 0.55],
      [2840 * toneScale, 0.018, 0.35],
    ] as const) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + decay);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol * share, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + decay + 0.01);
    }

    // Hollow diorama cardboard/wood base thud proportional to impact energy.
    const body = ctx.createOscillator();
    const bGain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(145 * toneScale, now);
    body.frequency.exponentialRampToValueAtTime(52, now + 0.095);
    bGain.gain.setValueAtTime(0.0001, now);
    bGain.gain.linearRampToValueAtTime(vol * 0.85, now + 0.004);
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.105);
    body.connect(bGain);
    bGain.connect(ctx.destination);
    body.start(now);
    body.stop(now + 0.115);

    // Tiny rattle transient on the plastic hinge lid.
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 2200 * toneScale;
    hp.Q.value = 2.2;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(vol * 0.42, now + 0.002);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
    noise.connect(hp);
    hp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now, 0.12, 0.035);
  }

  dispose(): void {
    if (this.disposed || --this.users > 0) return;
    this.disposed = true;
    this.noiseBuffer = null;
    if (this.context) {
      void this.context.close().catch(() => undefined);
      this.context = null;
    }
  }
}
