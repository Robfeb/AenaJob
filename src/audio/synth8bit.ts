type OscillatorType8Bit = 'square' | 'triangle' | 'sawtooth' | 'sine';

export type BgmUrgencyTier = 'calm' | 'tense' | 'hurry' | 'panic';
export type BgmTrackId = 'menu' | 'TERM-01' | 'TERM-02' | 'TERM-03' | 'TERM-04';

interface TrackDef {
  id: BgmTrackId;
  title: string;
  baseStepMs: number;
  leadWave: OscillatorType8Bit;
  bassWave: OscillatorType8Bit;
  lead: Array<string | null>;
  bass: Array<string | null>;
  bellChimeEverySteps?: number;
}

const NOTE_FREQ: Record<string, number> = {
  E2: 82.41,
  F2: 87.31,
  G2: 98.0,
  A2: 110.0,
  B2: 123.47,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  'F#3': 185.0,
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
  B3: 246.94,
  C4: 261.63,
  'C#4': 277.18,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  'F#4': 369.99,
  G4: 392.0,
  'G#4': 415.3,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  'C#5': 554.37,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  'F#5': 739.99,
  G5: 783.99,
  'G#5': 830.61,
  A5: 880.0,
  B5: 987.77,
  C6: 1046.5,
  D6: 1174.66,
  E6: 1318.51,
};

// 1. Main Menu — Tubular Bells (Part 1 Opening Ostinato, 15 + 15 + 15 + 17 step cycle)
const TUBULAR_BELLS_LEAD: Array<string | null> = [
  'E5', 'A5', 'E5', 'B5', 'E5', 'G5', 'A5', 'E5', 'C6', 'E5', 'D6', 'E5', 'B5', 'C6', 'E5',
  'E5', 'A5', 'E5', 'B5', 'E5', 'G5', 'A5', 'E5', 'C6', 'E5', 'D6', 'E5', 'B5', 'C6', 'E5',
  'E5', 'A5', 'E5', 'B5', 'E5', 'G5', 'A5', 'E5', 'C6', 'E5', 'D6', 'E5', 'B5', 'C6', 'E5',
  'E5', 'B5', 'E5', 'G5', 'A5', 'E5', 'C6', 'E5', 'D6', 'E5', 'B5', 'C6', 'E5', 'B5', 'G5', 'E5',
];

const TUBULAR_BELLS_BASS: Array<string | null> = [
  'A2', null, null, null, null, null, null, null, 'A2', null, null, null, null, null, null,
  'G2', null, null, null, null, null, null, null, 'G2', null, null, null, null, null, null,
  'F2', null, null, null, null, null, null, null, 'F2', null, null, null, null, null, null,
  'E2', null, null, null, null, null, null, null, 'G2', null, null, null, 'E2', null, null, null,
];

// 2. TERM-01 — Moonlight Shadow (Upbeat 8-bit chiptune arrangement)
const MOONLIGHT_LEAD: Array<string | null> = [
  'E5', null, 'C5', 'D5', 'E5', null, 'E5', null, 'D5', 'C5', 'B4', null, 'A4', null, null, null,
  'A4', 'B4', 'C5', null, 'D5', null, 'E5', null, 'G5', null, 'E5', 'D5', 'C5', null, null, null,
  'E5', null, 'C5', 'D5', 'E5', null, 'G5', null, 'F5', 'E5', 'D5', null, 'C5', null, 'B4', null,
  'A4', 'C5', 'E5', null, 'D5', null, 'B4', null, 'A4', null, null, null, null, null, null, null,
];

const MOONLIGHT_BASS: Array<string | null> = [
  'A2', null, 'A3', null, 'A2', null, 'A3', null, 'G2', null, 'G3', null, 'G2', null, 'G3', null,
  'F2', null, 'F3', null, 'F2', null, 'F3', null, 'C3', null, 'G3', null, 'C3', null, 'G2', null,
  'A2', null, 'A3', null, 'E3', null, 'E2', null, 'D3', null, 'A3', null, 'G2', null, 'G3', null,
  'F2', null, 'C3', null, 'G2', null, 'E2', null, 'A2', null, 'E3', null, 'A2', null, null, null,
];

// 3. TERM-02 — To France (Brisk 8-bit Celtic pulse in E minor)
const TO_FRANCE_LEAD: Array<string | null> = [
  'B4', null, 'E5', null, 'G5', null, 'F#5', null, 'E5', null, 'D5', null, 'B4', null, null, null,
  'E5', null, 'F#5', null, 'G5', null, 'A5', null, 'G5', null, 'F#5', null, 'E5', null, 'D5', null,
  'B4', null, 'E5', null, 'G5', null, 'B5', null, 'A5', null, 'G5', null, 'F#5', null, 'D5', null,
  'E5', null, 'D5', null, 'B4', null, 'A4', null, 'B4', null, 'E5', null, null, null, null, null,
];

const TO_FRANCE_BASS: Array<string | null> = [
  'E2', null, 'B2', null, 'E3', null, 'B2', null, 'G2', null, 'D3', null, 'G2', null, 'B2', null,
  'C3', null, 'G3', null, 'C3', null, 'G3', null, 'D3', null, 'A3', null, 'D3', null, 'A2', null,
  'E2', null, 'B2', null, 'E3', null, 'B2', null, 'D3', null, 'A3', null, 'B2', null, 'F#3', null,
  'C3', null, 'D3', null, 'E3', null, 'B2', null, 'E2', null, 'B2', null, 'E2', null, null, null,
];

// 4. TERM-03 — Ommadawn (Hypnotic driving D-Dorian ostinato)
const OMMADAWN_LEAD: Array<string | null> = [
  'D5', null, 'E5', 'F5', 'E5', null, 'D5', null, 'C5', null, 'D5', null, 'A4', null, null, null,
  'A4', 'C5', 'D5', null, 'E5', 'F5', 'G5', null, 'E5', null, 'D5', 'C5', 'D5', null, null, null,
  'F5', null, 'G5', 'A5', 'G5', null, 'F5', null, 'E5', null, 'D5', null, 'C5', null, 'A4', null,
  'D5', 'F5', 'E5', null, 'C5', null, 'A4', null, 'D5', null, null, null, null, null, null, null,
];

const OMMADAWN_BASS: Array<string | null> = [
  'D3', null, 'A3', null, 'D3', null, 'A3', null, 'C3', null, 'G3', null, 'D3', null, 'A3', null,
  'D3', null, 'A3', null, 'C3', null, 'G3', null, 'Bb3', null, 'F3', null, 'D3', null, 'A3', null,
  'F3', null, 'C3', null, 'G3', null, 'D3', null, 'C3', null, 'G3', null, 'A2', null, 'E3', null,
  'Bb2' in NOTE_FREQ ? 'Bb3' : 'A2', null, 'C3', null, 'A2', null, 'E3', null, 'D3', null, 'A3', null, 'D3', null, null, null,
];

// 5. TERM-04 — Shadow on the Wall (Tense dark A-minor stealth rock riff)
const SHADOW_WALL_LEAD: Array<string | null> = [
  'A4', 'A4', null, 'C5', 'B4', null, 'A4', null, 'G4', null, 'E4', null, 'A4', null, null, null,
  'A4', 'A4', null, 'D5', 'C5', null, 'B4', null, 'A4', null, 'G4', null, 'E4', null, null, null,
  'F5', null, 'E5', null, 'D5', null, 'C5', null, 'D5', null, 'C5', null, 'B4', null, 'G4', null,
  'A4', null, 'C5', 'B4', 'A4', null, 'E4', null, 'A4', null, null, null, null, null, null, null,
];

const SHADOW_WALL_BASS: Array<string | null> = [
  'A2', 'A2', 'E3', null, 'A2', 'A2', 'G2', null, 'E2', null, 'G2', null, 'A2', null, 'E2', null,
  'A2', 'A2', 'E3', null, 'D3', null, 'G2', null, 'F2', null, 'G2', null, 'E2', null, 'G2', null,
  'F2', null, 'F3', null, 'D3', null, 'A3', null, 'G2', null, 'D3', null, 'E2', null, 'B2', null,
  'A2', null, 'E3', null, 'G2', null, 'E2', null, 'A2', null, 'E2', null, 'A2', null, null, null,
];

export const BGM_TRACKS: Record<BgmTrackId, TrackDef> = {
  menu: {
    id: 'menu',
    title: 'Tubular Bells (8-Bit)',
    baseStepMs: 170,
    leadWave: 'triangle',
    bassWave: 'sine',
    lead: TUBULAR_BELLS_LEAD,
    bass: TUBULAR_BELLS_BASS,
    bellChimeEverySteps: 30,
  },
  'TERM-01': {
    id: 'TERM-01',
    title: 'Moonlight Shadow (8-Bit)',
    baseStepMs: 165,
    leadWave: 'square',
    bassWave: 'triangle',
    lead: MOONLIGHT_LEAD,
    bass: MOONLIGHT_BASS,
  },
  'TERM-02': {
    id: 'TERM-02',
    title: 'To France (8-Bit)',
    baseStepMs: 155,
    leadWave: 'square',
    bassWave: 'triangle',
    lead: TO_FRANCE_LEAD,
    bass: TO_FRANCE_BASS,
  },
  'TERM-03': {
    id: 'TERM-03',
    title: 'Ommadawn (8-Bit)',
    baseStepMs: 148,
    leadWave: 'square',
    bassWave: 'triangle',
    lead: OMMADAWN_LEAD,
    bass: OMMADAWN_BASS,
  },
  'TERM-04': {
    id: 'TERM-04',
    title: 'Shadow on the Wall (8-Bit)',
    baseStepMs: 145,
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    lead: SHADOW_WALL_LEAD,
    bass: SHADOW_WALL_BASS,
  },
};

export function getTrackForLevel(levelId: string): TrackDef {
  if (levelId === 'TERM-01' || levelId === 'TERM-02' || levelId === 'TERM-03' || levelId === 'TERM-04') {
    return BGM_TRACKS[levelId];
  }
  return BGM_TRACKS['TERM-01'];
}

const TIER_MULTIPLIER: Record<BgmUrgencyTier, { speedFactor: number; pitchMult: number }> = {
  calm: { speedFactor: 1.0, pitchMult: 1.0 },
  tense: { speedFactor: 0.78, pitchMult: 1.05946 },  // +1 semitone when spotted/danger
  hurry: { speedFactor: 0.66, pitchMult: 1.05946 },  // <= 15s left
  panic: { speedFactor: 0.52, pitchMult: 1.12246 },  // <= 7s left (+2 semitones sprint)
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
  private currentTrackId: BgmTrackId = 'menu';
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

  public getCurrentTrack(): TrackDef {
    return BGM_TRACKS[this.currentTrackId];
  }

  public setTrack(trackId: BgmTrackId): void {
    if (this.currentTrackId === trackId) return;
    this.currentTrackId = trackId;
    this.stepIndex = 0;
    if (this.bgmRunning) {
      this.restartBgmLoop();
    }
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

  public startBgm(trackId?: BgmTrackId): void {
    this.unlock();
    if (trackId && trackId !== this.currentTrackId) {
      this.currentTrackId = trackId;
      this.stepIndex = 0;
      if (this.bgmRunning) {
        this.restartBgmLoop();
        return;
      }
    }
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

  private getEffectiveStepMs(): number {
    const track = BGM_TRACKS[this.currentTrackId];
    const mult = TIER_MULTIPLIER[this.urgencyTier].speedFactor;
    return Math.max(76, Math.round(track.baseStepMs * mult));
  }

  private restartBgmLoop(): void {
    if (typeof window === 'undefined') return;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    const stepMs = this.getEffectiveStepMs();
    this.bgmTimer = window.setInterval(() => {
      this.tickBgmStep();
    }, stepMs);
  }

  private tickBgmStep(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;

    const track = BGM_TRACKS[this.currentTrackId];
    const step = this.stepIndex;
    this.stepIndex += 1;

    const leadIdx = step % track.lead.length;
    const bassIdx = step % track.bass.length;

    const stepMs = this.getEffectiveStepMs();
    const { pitchMult } = TIER_MULTIPLIER[this.urgencyTier];
    const leadNote = track.lead[leadIdx];
    const bassNote = track.bass[bassIdx];
    const dur = Math.max(0.08, (stepMs / 1000) * 0.85);

    if (leadNote && NOTE_FREQ[leadNote]) {
      const leadGain = track.leadWave === 'sawtooth' ? 0.065 : track.leadWave === 'triangle' ? 0.14 : 0.08;
      this.playTone(NOTE_FREQ[leadNote] * pitchMult, dur * (track.id === 'menu' ? 1.35 : 1), track.leadWave, leadGain);
    }
    if (bassNote && NOTE_FREQ[bassNote]) {
      const bassDur = track.id === 'menu' ? dur * 4.5 : dur * 1.25;
      this.playTone(NOTE_FREQ[bassNote] * pitchMult, bassDur, track.bassWave, 0.16);
    }

    // Subtle tubular bell harmonic shimmer on the Main Menu theme
    if (track.bellChimeEverySteps && step > 0 && step % track.bellChimeEverySteps === 0) {
      this.playTone(880 * pitchMult, 0.65, 'sine', 0.1);
      this.playTone(1318.51 * pitchMult, 0.55, 'triangle', 0.06);
    }

    // Percussion groove (kept gentle on menu Tubular Bells, energetic in stages)
    if (track.id !== 'menu') {
      if (this.urgencyTier === 'panic' || step % 2 === 1) {
        this.playNoise(0.035, 5000, 0.042);
      } else if (step % 4 === 0) {
        this.playNoise(0.05, 800, 0.048);
      }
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
