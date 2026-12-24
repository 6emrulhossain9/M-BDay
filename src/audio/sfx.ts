import { audioEngine } from '@/audio/engine';

function getReady(): { ctx: AudioContext; out: AudioNode; rev: AudioNode | null } | null {
  const ctx = audioEngine.getContext();
  const out = audioEngine.getSfxOutput();
  if (!ctx || !out || ctx.state !== 'running' || audioEngine.isMuted()) {
    return null;
  }
  if (!audioEngine.canSpawnVoice()) return null;
  return { ctx, out, rev: audioEngine.getReverbSend() };
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function playEnvelopeOpen(): void {
  const ready = getReady();
  if (!ready) return;
  const { ctx, out, rev } = ready;
  const now = ctx.currentTime;
  audioEngine.trackVoice(1.3);

  // Silky paper rustle + rising pentatonic bloom
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.32);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1100, now);
  filter.frequency.exponentialRampToValueAtTime(2900, now + 0.28);
  filter.Q.value = 1.4;
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.001, now);
  nGain.gain.linearRampToValueAtTime(0.13, now + 0.05);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(out);
  noise.start(now);
  noise.stop(now + 0.32);

  const notes = [587.33, 739.99, 880.0, 1174.66, 1318.51];
  notes.forEach((f, i) => {
    const t = now + 0.05 + i * 0.07;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.085, t + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
    osc.connect(g);
    g.connect(out);
    if (rev) g.connect(rev);
    osc.start(t);
    osc.stop(t + 1.0);
  });
}

export function playChime(pitchMultiplier = 1): void {
  const ready = getReady();
  if (!ready) return;
  const { ctx, out, rev } = ready;
  const now = ctx.currentTime;
  audioEngine.trackVoice(1.2);

  const base = 659.25 * pitchMultiplier;
  [1, 1.5, 2.0].forEach((mult, idx) => {
    const osc = ctx.createOscillator();
    osc.type = idx === 1 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(base * mult, now);
    const g = ctx.createGain();
    const peak = idx === 0 ? 0.13 : idx === 1 ? 0.045 : 0.025;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (idx === 2 ? 0.55 : 1.08));
    osc.connect(g);
    g.connect(out);
    if (rev) g.connect(rev);
    osc.start(now);
    osc.stop(now + 1.12);
  });
}

export function playScrollUnroll(): void {
  const ready = getReady();
  if (!ready) return;
  const { ctx, out } = ready;
  const now = ctx.currentTime;
  audioEngine.trackVoice(0.85);

  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.78);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(480, now);
  filter.frequency.exponentialRampToValueAtTime(1240, now + 0.68);
  filter.Q.value = 1.05;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.095, now + 0.14);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.76);
  noise.connect(filter);
  filter.connect(g);
  g.connect(out);
  noise.start(now);
  noise.stop(now + 0.78);
}

export function playStickRattle(): void {
  const ready = getReady();
  if (!ready) return;
  const { ctx, out } = ready;
  const now = ctx.currentTime;
  audioEngine.trackVoice(0.8);

  for (let i = 0; i < 8; i += 1) {
    const t = now + i * 0.078 + Math.random() * 0.024;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const f = 880 + Math.random() * 540;
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.exponentialRampToValueAtTime(f * 0.62, t + 0.042);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.072, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.052);
    osc.connect(g);
    g.connect(out);
    osc.start(t);
    osc.stop(t + 0.058);
  }
}

export function playNoodleLift(): void {
  const ready = getReady();
  if (!ready) return;
  const { ctx, out, rev } = ready;
  const now = ctx.currentTime;
  audioEngine.trackVoice(0.55);

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(440, now);
  osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.45);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.06, now + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
  osc.connect(g);
  g.connect(out);
  if (rev) g.connect(rev);
  osc.start(now);
  osc.stop(now + 0.54);
}

export function playCandlePuff(): void {
  const ready = getReady();
  if (!ready) return;
  const { ctx, out } = ready;
  const now = ctx.currentTime;
  audioEngine.trackVoice(0.35);

  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.32);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1750, now);
  filter.frequency.exponentialRampToValueAtTime(260, now + 0.27);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.18, now + 0.018);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.29);
  noise.connect(filter);
  filter.connect(g);
  g.connect(out);
  noise.start(now);
  noise.stop(now + 0.32);
}

export function playFireworkBurst(soft = false): void {
  const ready = getReady();
  if (!ready) return;
  const { ctx, out, rev } = ready;
  const now = ctx.currentTime;
  audioEngine.trackVoice(1.0);

  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.8);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(soft ? 1350 : 2300, now);
  filter.frequency.exponentialRampToValueAtTime(170, now + 0.7);

  const g = ctx.createGain();
  const peak = soft ? 0.095 : 0.155;
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(peak, now + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.76);
  noise.connect(filter);
  filter.connect(g);
  g.connect(out);
  if (rev) g.connect(rev);
  noise.start(now);
  noise.stop(now + 0.8);

  // Warm low blossom thump
  const thump = ctx.createOscillator();
  thump.type = 'sine';
  thump.frequency.setValueAtTime(118, now);
  thump.frequency.exponentialRampToValueAtTime(36, now + 0.24);
  const tg = ctx.createGain();
  tg.gain.setValueAtTime(soft ? 0.068 : 0.125, now);
  tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);
  thump.connect(tg);
  tg.connect(out);
  thump.start(now);
  thump.stop(now + 0.29);
}
