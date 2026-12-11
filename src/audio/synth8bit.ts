type OscillatorType8Bit = 'square' | 'triangle' | 'sawtooth' | 'sine';

export type BgmUrgencyTier = 'calm' | 'tense' | 'hurry' | 'panic';

const NOTE_FREQ: Record<string, number> = {
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
};

const LOUNGE_LEAD: Array<string | null> = [
  'E5', null, 'G5', 'E5', 'D5', null, 'C5', null,
  'A4', 'C5', 'D5', null, 'E5', null, null, null,
  'F5', null, 'E5', 'D5', 'C5', null, 'A4', null,
  'G4', 'A4', 'B4', 'D5', 'C5', null, null, null,
];

const LOUNGE_BASS: Array<string | null> = [
  'C3', null, 'G3', null, 'C3', null, 'G3', null,
  'F3', null, 'C3', null, 'F3', null, 'G3', null,
  'D3', null, 'A3', null, 'G3', null, 'D3', null,
  'C3', null, 'G3', null, 'C3', 'E3', 'G3', null,
];

const TIER_CONFIG: Record<BgmUrgencyTier, { stepMs: number; pitchMult: number }> = {
  calm: { stepMs: 185, pitchMult: 1.0 },
  tense: { stepMs: 140, pitchMult: 1.05946 },   // +1 semitone when spotted/near danger
  hurry: { stepMs: 118, pitchMult: 1.05946 },   // <= 15s left: brisk hurry-up tempo
  panic: { stepMs: 92, pitchMult: 1.12246 },    // <= 7s left: +2 semitones arcade sprint
};

/**
 * Computes the BGM tempo/urgency tier from remaining shift time and stealth danger.
 */
export function computeBgmTier(
  timeRemainingSec: number,
  isDangerOrDialogue: boolean,
  timerActive = true
): BgmUrgencyTier {
  if (timerActive && timeRemainingSec > 0 && timeRemainingSec <= 7) {
    return 'panic';
  }
  if (timerActive && timeRemainingSec > 0 && timeRemainingSec <= 15) {
    return 'hurry';
  }
  if (isDangerOrDialogue) {
    return 'tense';
  }
  return 'calm';
}

/**
 * Real-time Web Audio API 8-bit chiptune synthesizer for AenaJob.
 */
export class Synth8Bit {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private bgmTimer: number | null = null;
  private stepIndex = 0;
  private urgencyTier: BgmUrgencyTier = 'calm';
  private bgmRunning = false;

  public unlock(): boolean {
    if (typeof window === 'undefined') return false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.32;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx.state === 'running';
  }

  public isAudioUnlocked(): boolean {
    return this.ctx?.state === 'running';
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 0.32, this.ctx.currentTime);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public getUrgencyTier(): BgmUrgencyTier {
    return this.urgencyTier;
  }

  public setUrgencyTier(tier: BgmUrgencyTier): void {
    if (this.urgencyTier === tier) return;
    this.urgencyTier = tier;
    if (this.bgmRunning) {
      this.restartBgmLoop();
    }
  }

  public setTenseMode(tense: boolean): void {
    this.setUrgencyTier(tense ? 'tense' : 'calm');
  }

  public startBgm(): void {
    this.unlock();
    if (this.bgmRunning) return;
    this.bgmRunning = true;
    this.stepIndex = 0;
    this.restartBgmLoop();
  }

  public stopBgm(): void {
    this.bgmRunning = false;
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private restartBgmLoop(): void {
    if (typeof window === 'undefined') return;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    const { stepMs } = TIER_CONFIG[this.urgencyTier];
    this.bgmTimer = window.setInterval(() => {
      this.tickBgmStep();
    }, stepMs);
  }

  private tickBgmStep(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;

    const i = this.stepIndex % LOUNGE_LEAD.length;
    this.stepIndex += 1;

    const { stepMs, pitchMult } = TIER_CONFIG[this.urgencyTier];
    const leadNote = LOUNGE_LEAD[i];
    const bassNote = LOUNGE_BASS[i];
    const dur = Math.max(0.075, (stepMs / 1000) * 0.8);

    if (leadNote && NOTE_FREQ[leadNote]) {
      this.playTone(NOTE_FREQ[leadNote] * pitchMult, dur, 'square', 0.08);
    }
    if (bassNote && NOTE_FREQ[bassNote]) {
      this.playTone(NOTE_FREQ[bassNote] * pitchMult, dur * 1.15, 'triangle', 0.16);
    }

    // Soft hi-hat groove on off-beats; double-time tick in hurry/panic
    if (this.urgencyTier === 'panic' || i % 2 === 1) {
      this.playNoise(0.035, 5000, 0.045);
    } else if (i % 4 === 0) {
      this.playNoise(0.05, 800, 0.05);
    }
  }

  public playPaChime(): void {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.24, 'triangle', 0.16, idx * 0.13);
    });
  }

  public playAlertSting(): void {
    this.unlock();
    this.playTone(740, 0.07, 'square', 0.18, 0);
    this.playTone(1046.5, 0.18, 'square', 0.2, 0.06);
  }

  public playTouristGibberish(syllables = 6): void {
    this.unlock();
    const pool = [330, 392, 440, 494, 523, 587];
    for (let i = 0; i < syllables; i++) {
      const freq = pool[(i * 7 + Math.floor(Math.random() * pool.length)) % pool.length];
      this.playTone(freq, 0.06, 'square', 0.09, i * 0.07);
    }
  }

  public playGromenaguerFanfare(): void {
    this.unlock();
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playTone(f, idx === 4 ? 0.35 : 0.11, 'square', 0.15, idx * 0.085);
    });
  }

  public playSupervisorPenalty(): void {
    this.unlock();
    this.playTone(220, 0.14, 'sawtooth', 0.18, 0);
    this.playTone(174.61, 0.26, 'sawtooth', 0.2, 0.13);
  }

  public playCoffeeSip(): void {
    this.unlock();
    this.playTone(587.33, 0.09, 'triangle', 0.14, 0);
    this.playTone(880, 0.16, 'triangle', 0.14, 0.08);
  }

  public playUiClick(): void {
    this.unlock();
    this.playTone(660, 0.045, 'square', 0.09, 0);
  }

  public playShiftVictory(): void {
    this.unlock();
    const seq = [523.25, 659.25, 783.99, 659.25, 1046.5];
    seq.forEach((f, i) => {
      this.playTone(f, i === 4 ? 0.45 : 0.13, 'square', 0.16, i * 0.12);
    });
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType8Bit,
    gainVal: number,
    delaySec = 0
  ): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime + delaySec;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  private playNoise(durationSec: number, highpassHz: number, gainVal: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(highpassHz, now);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(gainVal, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    src.start(now);
    src.stop(now + durationSec + 0.01);
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const bufferSize = ctx.sampleRate * 0.25;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }
}

export const synth8Bit = new Synth8Bit();
