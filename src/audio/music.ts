import { audioEngine } from '@/audio/engine';

// D major pentatonic guzheng register: D3..B5
const SCALE_HZ = [
  146.83, // 0: D3
  164.81, // 1: E3
  185.0,  // 2: F#3
  220.0,  // 3: A3
  246.94, // 4: B3
  293.66, // 5: D4
  329.63, // 6: E4
  369.99, // 7: F#4
  440.0,  // 8: A4
  493.88, // 9: B4
  587.33, // 10: D5
  659.25, // 11: E5
  739.99, // 12: F#5
  880.0,  // 13: A5
  987.77, // 14: B5
];

interface PhraseNote {
  step: number;
  idx: number;
  vel: number;
  dur: number;
}

const PHRASE_A: PhraseNote[] = [
  { step: 0, idx: 5, vel: 0.75, dur: 3.0 },
  { step: 0, idx: 0, vel: 0.44, dur: 4.0 },
  { step: 1.5, idx: 6, vel: 0.56, dur: 2.0 },
  { step: 2.5, idx: 8, vel: 0.72, dur: 2.5 },
  { step: 4, idx: 7, vel: 0.6, dur: 2.2 },
  { step: 5.5, idx: 6, vel: 0.54, dur: 1.9 },
  { step: 6.5, idx: 5, vel: 0.68, dur: 2.9 },
  { step: 8, idx: 3, vel: 0.52, dur: 3.4 },
  { step: 8, idx: 10, vel: 0.74, dur: 3.0 },
  { step: 10, idx: 9, vel: 0.58, dur: 2.0 },
  { step: 11, idx: 8, vel: 0.66, dur: 2.4 },
  { step: 12.5, idx: 6, vel: 0.5, dur: 2.0 },
  { step: 13.5, idx: 5, vel: 0.66, dur: 3.2 },
];

const PHRASE_B: PhraseNote[] = [
  { step: 0, idx: 8, vel: 0.72, dur: 2.6 },
  { step: 0, idx: 2, vel: 0.42, dur: 3.9 },
  { step: 2, idx: 10, vel: 0.68, dur: 2.4 },
  { step: 3, idx: 11, vel: 0.74, dur: 2.8 },
  { step: 4.5, idx: 13, vel: 0.62, dur: 3.4 },
  { step: 6, idx: 11, vel: 0.56, dur: 2.1 },
  { step: 7, idx: 10, vel: 0.66, dur: 2.8 },
  { step: 8, idx: 4, vel: 0.44, dur: 3.6 },
  { step: 9, idx: 8, vel: 0.64, dur: 2.5 },
  { step: 10.5, idx: 7, vel: 0.55, dur: 2.1 },
  { step: 12, idx: 5, vel: 0.74, dur: 3.8 },
  { step: 14, idx: 3, vel: 0.48, dur: 2.9 },
];

const PHRASE_C: PhraseNote[] = [
  { step: 0, idx: 10, vel: 0.72, dur: 3.2 },
  { step: 0, idx: 0, vel: 0.45, dur: 4.2 },
  { step: 1.5, idx: 11, vel: 0.58, dur: 2.2 },
  { step: 2.5, idx: 12, vel: 0.66, dur: 2.8 },
  { step: 4, idx: 13, vel: 0.7, dur: 3.2 },
  { step: 6, idx: 12, vel: 0.56, dur: 2.2 },
  { step: 7, idx: 10, vel: 0.64, dur: 2.6 },
  { step: 8, idx: 3, vel: 0.46, dur: 3.6 },
  { step: 8.5, idx: 8, vel: 0.62, dur: 2.6 },
  { step: 10, idx: 9, vel: 0.6, dur: 2.4 },
  { step: 11.5, idx: 10, vel: 0.7, dur: 2.8 },
  { step: 13.5, idx: 8, vel: 0.62, dur: 3.2 },
];

const PHRASE_D: PhraseNote[] = [
  { step: 0, idx: 7, vel: 0.68, dur: 2.9 },
  { step: 0, idx: 1, vel: 0.42, dur: 3.8 },
  { step: 2, idx: 8, vel: 0.64, dur: 2.4 },
  { step: 3.5, idx: 10, vel: 0.7, dur: 2.8 },
  { step: 5.5, idx: 9, vel: 0.58, dur: 2.2 },
  { step: 6.5, idx: 8, vel: 0.64, dur: 2.6 },
  { step: 8, idx: 0, vel: 0.48, dur: 4.4 },
  { step: 8.5, idx: 6, vel: 0.58, dur: 2.4 },
  { step: 10, idx: 7, vel: 0.62, dur: 2.5 },
  { step: 11.5, idx: 5, vel: 0.76, dur: 3.9 },
  { step: 13.5, idx: 8, vel: 0.54, dur: 3.2 },
  { step: 14.5, idx: 10, vel: 0.5, dur: 3.4 },
];

const PHRASES = [PHRASE_A, PHRASE_B, PHRASE_C, PHRASE_D] as const;

/**
 * Gentle procedural guzheng-style plucked pentatonic music using a look-ahead
 * scheduler so notes play seamlessly with zero external audio files.
 */
class GuzhengMusic {
  private timerId = 0;
  private running = false;
  private nextBarTime = 0;
  private phraseIndex = 0;
  private readonly barDurationSec = 10.6;

  public start(): void {
    if (this.running) return;
    const ctx = audioEngine.unlock();
    if (!ctx) return;
    this.running = true;
    this.nextBarTime = ctx.currentTime + 0.14;
    this.phraseIndex = 0;
    audioEngine.fadeMusicTo(0.36, 0.9);
    this.schedule();
    this.timerId = window.setInterval(() => this.schedule(), 400);
  }

  public stop(): void {
    this.running = false;
    window.clearInterval(this.timerId);
    this.timerId = 0;
  }

  private schedule(): void {
    if (!this.running) return;
    const ctx = audioEngine.getContext();
    if (!ctx || ctx.state !== 'running') return;
    const lookAhead = 1.65;
    while (this.nextBarTime < ctx.currentTime + lookAhead) {
      const phrase = PHRASES[this.phraseIndex % PHRASES.length];
      const stepSec = this.barDurationSec / 16;
      for (const note of phrase) {
        const startAt = this.nextBarTime + note.step * stepSec;
        this.pluck(ctx, SCALE_HZ[note.idx], startAt, note.dur, note.vel);
      }
      // Subtle upward guzheng glissando sweep at the close of every 2nd phrase
      if (this.phraseIndex % 2 === 1) {
        const sweepIndices = [5, 6, 7, 8, 10];
        const sweepStart = this.nextBarTime + 14.8 * stepSec;
        sweepIndices.forEach((sIdx, i) => {
          this.pluck(ctx, SCALE_HZ[sIdx], sweepStart + i * 0.055, 1.8, 0.28 + i * 0.04);
        });
      }
      this.nextBarTime += this.barDurationSec;
      this.phraseIndex += 1;
    }
  }

  private pluck(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    velocity: number,
  ): void {
    const musicOut = audioEngine.getMusicOutput();
    const reverbSend = audioEngine.getReverbSend();
    if (!musicOut) return;

    const oscMain = ctx.createOscillator();
    oscMain.type = 'triangle';
    // Natural string tension bend settling into pitch
    oscMain.frequency.setValueAtTime(freq * 1.0055, startTime);
    oscMain.frequency.exponentialRampToValueAtTime(freq, startTime + 0.095);

    const oscHarm = ctx.createOscillator();
    oscHarm.type = 'sine';
    oscHarm.frequency.setValueAtTime(freq * 2, startTime);

    const oscFifth = ctx.createOscillator();
    oscFifth.type = 'sine';
    oscFifth.frequency.setValueAtTime(freq * 3, startTime);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.24, startTime);
    harmGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration * 0.5);

    const fifthGain = ctx.createGain();
    fifthGain.gain.setValueAtTime(0.075, startTime);
    fifthGain.gain.exponentialRampToValueAtTime(0.0005, startTime + duration * 0.25);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(5200, freq * 7.2), startTime);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(400, freq * 1.55),
      startTime + duration * 0.88,
    );
    filter.Q.value = 1.3;

    const env = ctx.createGain();
    const peak = 0.155 * velocity;
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peak, startTime + 0.011);
    env.gain.exponentialRampToValueAtTime(peak * 0.44, startTime + 0.25);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    oscMain.connect(filter);
    oscHarm.connect(harmGain);
    harmGain.connect(filter);
    oscFifth.connect(fifthGain);
    fifthGain.connect(filter);
    filter.connect(env);
    env.connect(musicOut);
    if (reverbSend) {
      env.connect(reverbSend);
    }

    oscMain.start(startTime);
    oscHarm.start(startTime);
    oscFifth.start(startTime);
    const stopAt = startTime + duration + 0.06;
    oscMain.stop(stopAt);
    oscHarm.stop(stopAt);
    oscFifth.stop(stopAt);
  }
}

export const musicPlayer = new GuzhengMusic();
