/**
 * Fully procedural audio. No sampled audio files: engine, tyres, wind,
 * impacts, countdown and UI sounds are synthesized with the Web Audio API.
 */

class EngineAudio {
  readonly output: GainNode;
  private ctx: AudioContext;
  private oscA: OscillatorNode;
  private oscB: OscillatorNode;
  private oscC: OscillatorNode;
  private filter: BiquadFilterNode;
  private gain: GainNode;
  private targetGain = 0;
  private active = false;
  private shiftUntil = 0;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    this.output = ctx.createGain();
    this.output.gain.value = 0;

    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 700;
    this.filter.Q.value = 1.1;

    this.gain = ctx.createGain();
    this.gain.gain.value = 0.0;

    this.oscA = ctx.createOscillator();
    this.oscA.type = 'sawtooth';
    this.oscA.frequency.value = 60;

    this.oscB = ctx.createOscillator();
    this.oscB.type = 'square';
    this.oscB.frequency.value = 30;

    this.oscC = ctx.createOscillator();
    this.oscC.type = 'sawtooth';
    this.oscC.frequency.value = 61;
    this.oscC.detune.value = 9;

    const subGain = ctx.createGain();
    subGain.gain.value = 0.35;
    this.oscB.connect(subGain);
    subGain.connect(this.filter);
    this.oscA.connect(this.filter);
    this.oscC.connect(this.filter);
    this.filter.connect(this.gain);
    this.gain.connect(this.output);

    this.oscA.start();
    this.oscB.start();
    this.oscC.start();
  }

  setActive(active: boolean): void {
    this.active = active;
    this.targetGain = active ? 0.05 : 0;
    this.output.gain.setTargetAtTime(this.targetGain, this.ctx.currentTime, 0.15);
  }

  update(rpm: number, throttle: number, speedKmh: number): void {
    if (!this.active) {
      this.output.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
      return;
    }
    const now = this.ctx.currentTime;
    const firing = Math.max(28, (rpm / 60) * 2.6 + 22);
    const shiftDip = now < this.shiftUntil ? 0.82 : 1;
    const base = firing * shiftDip;

    this.oscA.frequency.setTargetAtTime(base, now, 0.035);
    this.oscB.frequency.setTargetAtTime(base * 0.5, now, 0.035);
    this.oscC.frequency.setTargetAtTime(base * 1.007, now, 0.035);

    const rev = Math.min(1, Math.max(0, (rpm - 900) / 7000));
    this.filter.frequency.setTargetAtTime(420 + rev * 2600 + throttle * 900, now, 0.06);
    this.gain.gain.setTargetAtTime(0.05 + throttle * 0.14 + rev * 0.05 + Math.min(0.05, speedKmh / 5000), now, 0.06);
    this.output.gain.setTargetAtTime(0.5, now, 0.2);
  }

  shift(): void {
    this.shiftUntil = this.ctx.currentTime + 0.09;
  }

  dispose(): void {
    try {
      this.oscA.stop();
      this.oscB.stop();
      this.oscC.stop();
    } catch {
      // already stopped
    }
    this.output.disconnect();
  }
}

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private engine: EngineAudio | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private tyreGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private started = false;
  private volume = 0.7;
  private muted = false;

  get isStarted(): boolean {
    return this.started;
  }

  /** Must be called from a user gesture (button click) to satisfy autoplay policy. */
  async ensureStarted(): Promise<void> {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.effectiveVolume();
    this.master.connect(ctx.destination);

    this.noiseBuffer = this.createNoiseBuffer(ctx);
    this.engine = new EngineAudio(ctx);
    this.engine.output.connect(this.master);

    // Tyre squeal: filtered noise.
    const tyreSource = ctx.createBufferSource();
    tyreSource.buffer = this.noiseBuffer;
    tyreSource.loop = true;
    const tyreFilter = ctx.createBiquadFilter();
    tyreFilter.type = 'bandpass';
    tyreFilter.frequency.value = 1750;
    tyreFilter.Q.value = 3.2;
    this.tyreGain = ctx.createGain();
    this.tyreGain.gain.value = 0;
    tyreSource.connect(tyreFilter);
    tyreFilter.connect(this.tyreGain);
    this.tyreGain.connect(this.master);
    tyreSource.start();

    // Wind: low-passed noise.
    const windSource = ctx.createBufferSource();
    windSource.buffer = this.noiseBuffer;
    windSource.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 520;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    windSource.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    windSource.start();

    if (ctx.state === 'suspended') await ctx.resume();
    this.started = true;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    }
    return buffer;
  }

  private effectiveVolume(): number {
    return this.muted ? 0 : Math.pow(this.volume, 1.5) * 0.9;
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.effectiveVolume(), this.ctx.currentTime, 0.05);
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.effectiveVolume(), this.ctx.currentTime, 0.05);
    }
  }

  setEngineActive(active: boolean): void {
    this.engine?.setActive(active);
    if (!active) {
      this.setTyreSlip(0);
      this.setWind(0);
    }
  }

  updateEngine(rpm: number, throttle: number, speedKmh: number, slip: number): void {
    if (!this.started) return;
    this.engine?.update(rpm, throttle, speedKmh);
    this.setTyreSlip(slip);
    this.setWind(speedKmh);
  }

  shift(): void {
    this.engine?.shift();
  }

  private setTyreSlip(slip: number): void {
    if (!this.tyreGain || !this.ctx) return;
    this.tyreGain.gain.setTargetAtTime(Math.min(0.14, slip * 0.16), this.ctx.currentTime, 0.06);
  }

  private setWind(speedKmh: number): void {
    if (!this.windGain || !this.ctx) return;
    const t = Math.min(1, speedKmh / 320);
    this.windGain.gain.setTargetAtTime(t * t * 0.09, this.ctx.currentTime, 0.1);
  }

  private tone(
    frequency: number,
    duration: number,
    gain: number,
    type: OscillatorType = 'sine',
    delay = 0,
  ): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(gain, start + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(env);
    env.connect(this.master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
    osc.onended = () => {
      osc.disconnect();
      env.disconnect();
    };
  }

  private noiseBurst(duration: number, gain: number, frequency: number, type: BiquadFilterType): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.master);
    src.start(now);
    src.stop(now + duration + 0.05);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      env.disconnect();
    };
  }

  playCountdown(final: boolean): void {
    if (!this.started) return;
    if (final) {
      this.tone(990, 0.55, 0.22, 'sine');
      this.tone(1320, 0.55, 0.12, 'sine', 0.02);
    } else {
      this.tone(640, 0.18, 0.18, 'sine');
    }
  }

  playClick(): void {
    if (!this.started) return;
    this.tone(1180, 0.045, 0.06, 'triangle');
  }

  playBack(): void {
    if (!this.started) return;
    this.tone(620, 0.05, 0.05, 'triangle');
    this.tone(420, 0.07, 0.05, 'triangle', 0.045);
  }

  playLap(valid: boolean): void {
    if (!this.started) return;
    if (valid) {
      this.tone(880, 0.12, 0.1, 'triangle');
      this.tone(1174, 0.16, 0.1, 'triangle', 0.09);
    } else {
      this.tone(240, 0.2, 0.1, 'square');
    }
  }

  playCollision(intensity: number): void {
    if (!this.started) return;
    const strength = Math.min(1, Math.max(0.15, intensity));
    this.noiseBurst(0.16 + strength * 0.15, 0.22 * strength, 600, 'lowpass');
    this.tone(70 + strength * 30, 0.18, 0.18 * strength, 'sine');
  }

  dispose(): void {
    this.engine?.dispose();
    this.engine = null;
    void this.ctx?.close();
    this.ctx = null;
    this.master = null;
    this.started = false;
  }
}

export const audioManager = new AudioManager();
