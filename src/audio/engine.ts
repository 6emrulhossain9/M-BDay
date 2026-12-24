/**
 * Shared Web Audio engine with a single AudioContext, master gain, soft
 * dynamics limiter, impulse-response reverb, and strict tab-visibility handling.
 * Completely safe if audio is blocked or unavailable.
 */
class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private reverb: ConvolverNode | null = null;
  private reverbSend: GainNode | null = null;
  private muted = false;
  private pausedForMic = false;
  private visibilityBound = false;
  private activeVoices = 0;
  private readonly maxVoices = 12;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx && this.ctx.state !== 'closed') {
      return this.ctx;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.72;

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.knee.value = 18;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.004;
      limiter.release.value = 0.14;

      const musicGain = ctx.createGain();
      musicGain.gain.value = this.pausedForMic ? 0 : 0.36;

      const sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.6;

      const reverb = ctx.createConvolver();
      reverb.buffer = this.createImpulseResponse(ctx, 2.2, 2.6);
      const reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.32;

      musicGain.connect(master);
      sfxGain.connect(master);
      reverbSend.connect(reverb);
      reverb.connect(master);
      master.connect(limiter);
      limiter.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.musicGain = musicGain;
      this.sfxGain = sfxGain;
      this.limiter = limiter;
      this.reverb = reverb;
      this.reverbSend = reverbSend;
      this.bindVisibility();
      return ctx;
    } catch {
      return null;
    }
  }

  private createImpulseResponse(
    ctx: AudioContext,
    durationSec: number,
    decay: number,
  ): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < length; i += 1) {
        const t = i / length;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * 0.45;
      }
    }
    return buffer;
  }

  private bindVisibility(): void {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx || this.ctx.state === 'closed') return;
      if (document.hidden) {
        this.ctx.suspend().catch(() => {});
      } else if (!this.muted && !this.pausedForMic) {
        this.ctx.resume().catch(() => {});
      }
    });
  }

  /** Call synchronously inside the first user tap (required for iOS Safari). */
  public unlock(): AudioContext | null {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  public getContext(): AudioContext | null {
    if (!this.ctx || this.ctx.state === 'closed') return null;
    return this.ctx;
  }

  public getMusicOutput(): AudioNode | null {
    return this.musicGain;
  }

  public getSfxOutput(): AudioNode | null {
    return this.sfxGain;
  }

  public getReverbSend(): AudioNode | null {
    return this.reverbSend;
  }

  public canSpawnVoice(): boolean {
    return this.activeVoices < this.maxVoices;
  }

  public trackVoice(durationSec: number): void {
    this.activeVoices += 1;
    window.setTimeout(
      () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
      },
      Math.max(40, Math.ceil(durationSec * 1000) + 40),
    );
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, now, 0.05);
    if (!muted && ctx.state === 'suspended' && !document.hidden) {
      ctx.resume().catch(() => {});
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public pauseMusicForMic(): void {
    this.pausedForMic = true;
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;
    const now = ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(0, now, 0.04);
  }

  public resumeMusicAfterMic(): void {
    this.pausedForMic = false;
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;
    if (!this.muted && ctx.state === 'suspended' && !document.hidden) {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(0.36, now, 0.25);
  }

  public fadeMusicTo(target: number, timeConstant = 0.6): void {
    if (this.pausedForMic) return;
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;
    const now = ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(target, now, timeConstant);
  }

  public dispose(): void {
    if (this.ctx) {
      this.limiter?.disconnect();
      this.reverb?.disconnect();
      this.masterGain?.disconnect();
      this.musicGain?.disconnect();
      this.sfxGain?.disconnect();
      this.reverbSend?.disconnect();
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.limiter = null;
      this.reverb = null;
      this.reverbSend = null;
    }
  }
}

export const audioEngine = new AudioEngine();
