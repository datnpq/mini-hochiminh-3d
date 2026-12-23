import type { ExploreMode } from './PlayerController';

/**
 * Zero-asset procedural Web Audio API soundscape for Mini Ho Chi Minh 3D.
 * Muted by default until user clicks the Sound toggle (respects browser autoplay policy).
 */
export class SaigonSoundscape {
  private ctx: AudioContext | null = null;
  private enabled = false;

  // Rain noise nodes
  private rainGain: GainNode | null = null;
  // Vehicle/Drone hum nodes
  private motorOsc: OscillatorNode | null = null;
  private motorGain: GainNode | null = null;

  isEnabled(): boolean {
    return this.enabled;
  }

  toggle(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.ensureContext();
      this.ctx?.resume();
    } else {
      this.silenceAll();
    }
    return this.enabled;
  }

  private ensureContext(): void {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    // 1. Procedural Saigon Rain (filtered white noise)
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1150;
    rainFilter.Q.value = 0.7;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    whiteNoise.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(ctx.destination);
    whiteNoise.start();
    this.rainGain = rainGain;

    // 2. Soft Motor / Drone / Metro Rail Hum
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = 110;

    const motorFilter = ctx.createBiquadFilter();
    motorFilter.type = 'lowpass';
    motorFilter.frequency.value = 420;

    const motorGain = ctx.createGain();
    motorGain.gain.value = 0;

    osc.connect(motorFilter);
    motorFilter.connect(motorGain);
    motorGain.connect(ctx.destination);
    osc.start();
    this.motorOsc = osc;
    this.motorGain = motorGain;
  }

  private silenceAll(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.rainGain?.gain.setTargetAtTime(0, now, 0.12);
    this.motorGain?.gain.setTargetAtTime(0, now, 0.12);
  }

  update(mode: ExploreMode, speedKmh: number, raining: boolean): void {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Rain ambience
    const targetRain = raining ? 0.055 : 0;
    this.rainGain?.gain.setTargetAtTime(targetRain, now, 0.25);

    // Subtle speed-reactive motor/drone hum in Explore mode
    if (mode === 'drone') {
      const freq = 145 + Math.min(180, speedKmh * 1.1);
      this.motorOsc?.frequency.setTargetAtTime(freq, now, 0.08);
      this.motorGain?.gain.setTargetAtTime(0.032, now, 0.15);
    } else if (mode === 'drive') {
      const freq = 75 + Math.min(140, speedKmh * 1.4);
      this.motorOsc?.frequency.setTargetAtTime(freq, now, 0.08);
      this.motorGain?.gain.setTargetAtTime(speedKmh > 2 ? 0.028 : 0.008, now, 0.12);
    } else if (mode === 'metro-ride') {
      const freq = 62 + Math.min(90, speedKmh * 0.9);
      this.motorOsc?.frequency.setTargetAtTime(freq, now, 0.1);
      this.motorGain?.gain.setTargetAtTime(speedKmh > 2 ? 0.035 : 0.005, now, 0.15);
    } else {
      this.motorGain?.gain.setTargetAtTime(0, now, 0.15);
    }
  }

  /** Play a crisp celebratory 2-note chime when stamping a Saigon Landmark */
  playStampChime(): void {
    if (!this.enabled) return;
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const notes = [587.33, 880]; // D5 -> A5 crisp fifth
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.11, now + i * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.35);
      osc.connect(gain);
      gain.connect(this.ctx!.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.38);
    });
  }
}
