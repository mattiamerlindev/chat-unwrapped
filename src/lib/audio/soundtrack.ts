import { hitsAt, midiToHz, STEP_SECONDS, STEPS_PER_BAR, type Energy, type Hit } from './pattern';

const VOLUME = 0.45;
const FADE = 0.25;
// Notes are scheduled slightly ahead on the audio clock, so a busy main thread never stutters.
const LOOKAHEAD = 0.15;
const TICK_MS = 25;

/** Original background music, synthesised live with the Web Audio API: no files, no network. */
class Soundtrack {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;
  private step = 0;
  private next = 0;
  energy: Energy = 0;

  /** Browsers only let audio start from a user gesture: call this from one (tap, click, key). */
  unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.out = this.ctx.createGain();
      this.out.gain.value = 0;
      const limiter = this.ctx.createDynamicsCompressor();
      this.out.connect(limiter).connect(this.ctx.destination);
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  play() {
    const { ctx, out } = this;
    if (!ctx || !out || this.timer) return;
    if (ctx.state === 'suspended') void ctx.resume();
    this.next = ctx.currentTime + 0.05;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(VOLUME, ctx.currentTime, FADE / 3);
    this.timer = setInterval(() => this.schedule(), TICK_MS);
  }

  pause() {
    const { ctx, out } = this;
    clearInterval(this.timer);
    this.timer = undefined;
    if (!ctx || !out) return;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(0, ctx.currentTime, FADE / 3);
  }

  /** Back to the first bar, for a fresh story. */
  rewind() {
    this.step = 0;
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx) return;
    while (this.next < ctx.currentTime + LOOKAHEAD) {
      for (const hit of hitsAt(this.step, this.energy)) this.voice(hit, this.next);
      this.next += STEP_SECONDS;
      this.step++;
    }
  }

  private envelope(at: number, peak: number, attack: number, release: number) {
    const ctx = this.ctx as AudioContext;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + attack + release);
    gain.connect(this.out as GainNode);
    return gain;
  }

  private tone(
    type: OscillatorType,
    hz: number,
    at: number,
    length: number,
    into: AudioNode,
    detune = 0,
  ) {
    const osc = (this.ctx as AudioContext).createOscillator();
    osc.type = type;
    osc.frequency.value = hz;
    osc.detune.value = detune;
    osc.connect(into);
    osc.start(at);
    osc.stop(at + length);
  }

  private burst(at: number, length: number, filter: BiquadFilterType, hz: number, into: AudioNode) {
    const ctx = this.ctx as AudioContext;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const band = ctx.createBiquadFilter();
    band.type = filter;
    band.frequency.value = hz;
    source.connect(band).connect(into);
    source.start(at);
    source.stop(at + length);
  }

  private voice({ voice, notes }: Hit, at: number) {
    const ctx = this.ctx as AudioContext;
    const bar = STEP_SECONDS * STEPS_PER_BAR;
    switch (voice) {
      case 'pad': {
        // Two detuned saws per note through a soft low-pass: a warm, wide chord.
        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 900;
        lowpass.connect(this.envelope(at, 0.06, 0.5, bar));
        for (const note of notes) {
          this.tone('sawtooth', midiToHz(note), at, bar + 0.6, lowpass, -7);
          this.tone('sawtooth', midiToHz(note), at, bar + 0.6, lowpass, 7);
        }
        break;
      }
      case 'bass':
        this.tone(
          'triangle',
          midiToHz(notes[0] ?? 45),
          at,
          0.4,
          this.envelope(at, 0.32, 0.01, 0.3),
        );
        break;
      case 'arp': {
        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 2400;
        lowpass.connect(this.envelope(at, 0.05, 0.005, 0.18));
        this.tone('square', midiToHz(notes[0] ?? 69), at, 0.25, lowpass);
        break;
      }
      case 'kick': {
        const osc = ctx.createOscillator();
        osc.frequency.setValueAtTime(150, at);
        osc.frequency.exponentialRampToValueAtTime(45, at + 0.12);
        osc.connect(this.envelope(at, 0.7, 0.002, 0.28));
        osc.start(at);
        osc.stop(at + 0.32);
        break;
      }
      case 'clap':
        this.burst(at, 0.2, 'bandpass', 1500, this.envelope(at, 0.22, 0.002, 0.14));
        break;
      case 'hat':
        this.burst(at, 0.06, 'highpass', 7000, this.envelope(at, 0.06, 0.001, 0.04));
        break;
    }
  }
}

export const soundtrack = new Soundtrack();
