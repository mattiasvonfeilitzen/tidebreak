/**
 * Web Audio engine. Every sound is synthesised – no samples. Buses:
 * master → (music, sfx, ambience). An underwater low-pass can be blended in
 * on the sfx+ambience bus. The context is created lazily and resumed on the
 * first user gesture (browser autoplay rules).
 */
export class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  music!: GainNode;
  sfx!: GainNode;
  ambience!: GainNode;
  private muffle!: BiquadFilterNode;
  private noiseBuf: AudioBuffer | null = null;
  volumes = { master: 0.8, music: 0.5, sfx: 0.9 };

  /** Create/resume the context. Safe to call repeatedly (e.g. on every click). */
  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      const c = this.ctx;
      this.master = c.createGain();
      this.muffle = c.createBiquadFilter();
      this.muffle.type = 'lowpass';
      this.muffle.frequency.value = 20000;
      this.music = c.createGain();
      this.sfx = c.createGain();
      this.ambience = c.createGain();
      this.sfx.connect(this.muffle);
      this.ambience.connect(this.muffle);
      this.muffle.connect(this.master);
      this.music.connect(this.master);
      // Gentle limiter so stacked gunshots don't clip.
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.ratio.value = 6;
      this.master.connect(comp).connect(c.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setVolumes(master: number, music: number, sfx: number): void {
    this.volumes = { master, music, sfx };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx) return;
    this.master.gain.value = this.volumes.master;
    this.music.gain.value = this.volumes.music * 0.6;
    this.sfx.gain.value = this.volumes.sfx;
    this.ambience.gain.value = this.volumes.sfx * 0.7;
  }

  /** Underwater: muffle everything except music. */
  setUnderwater(amount: number): void {
    if (!this.ctx) return;
    const f = 20000 * Math.pow(1 - amount, 3) + 450 * amount;
    this.muffle.frequency.setTargetAtTime(f, this.ctx.currentTime, 0.08);
  }

  get now(): number {
    return this.ctx?.currentTime ?? 0;
  }

  /** Shared white-noise buffer (2 s). */
  noise(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (!this.noiseBuf) {
      const len = this.ctx.sampleRate * 2;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    return this.noiseBuf;
  }

  /** Short UI tick. */
  uiClick(): void {
    this.blip(880, 0.04, 0.12, 'square');
  }
  uiHover(): void {
    this.blip(1320, 0.02, 0.04, 'sine');
  }

  blip(freq: number, dur: number, vol: number, type: OscillatorType = 'sine', dest?: AudioNode): void {
    const c = this.ctx;
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g).connect(dest ?? this.sfx);
    o.start();
    o.stop(c.currentTime + dur + 0.02);
  }
}

export const audio = new AudioEngine();
