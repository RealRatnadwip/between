/**
 * Gentle, zero-dependency Web Audio synthesizer for the unios fullscreen story scene.
 * Plays soft ambient pad notes, page-turn chimes, and tiny tone-switch chirps —
 * 0 KB external audio downloads, works offline, respects mute state.
 */

class UniosSoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private padGain: GainNode | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.22;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.22, this.ctx.currentTime, 0.08);
    }
  }

  public startAmbient(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.master || this.padOscs.length > 0) return;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;

    gain.connect(filter);
    filter.connect(this.master);
    this.padGain = gain;

    // Warm, calm open-fifth + major-ninth drone (C3, G3, D4).
    const freqs = [130.81, 196.0, 293.66];
    this.padOscs = freqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 2 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      const oscGain = ctx.createGain();
      oscGain.gain.value = idx === 0 ? 0.14 : idx === 1 ? 0.09 : 0.05;
      osc.connect(oscGain);
      oscGain.connect(gain);
      osc.start();
      return osc;
    });

    gain.gain.exponentialRampToValueAtTime(0.32, ctx.currentTime + 1.8);
  }

  public stopAmbient(): void {
    if (!this.ctx || !this.padGain) return;
    const now = this.ctx.currentTime;
    try {
      this.padGain.gain.cancelScheduledValues(now);
      this.padGain.gain.setValueAtTime(Math.max(0.0001, this.padGain.gain.value), now);
      this.padGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    } catch {
      // ignore
    }
    const oscs = this.padOscs;
    this.padOscs = [];
    this.padGain = null;
    window.setTimeout(() => {
      for (const osc of oscs) {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore
        }
      }
    }, 560);
  }

  private playTone(freq: number, duration: number, delay = 0, volume = 0.25, type: OscillatorType = 'sine') {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  public playPageChime(): void {
    this.playTone(392.0, 0.55, 0, 0.16, 'sine'); // G4
    this.playTone(523.25, 0.7, 0.08, 0.14, 'sine'); // C5
  }

  public playBirdChirp(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1240, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(1040, now + 0.16);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playFinishChord(): void {
    this.playTone(261.63, 1.1, 0, 0.16, 'sine'); // C4
    this.playTone(329.63, 1.1, 0.07, 0.14, 'sine'); // E4
    this.playTone(392.0, 1.2, 0.14, 0.13, 'sine'); // G4
    this.playTone(523.25, 1.4, 0.22, 0.12, 'sine'); // C5
  }
}

export const uniosAudio = new UniosSoundEngine();
