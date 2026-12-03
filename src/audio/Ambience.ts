/**
 * Continuous ambience: sea swell, wind, distant gulls/metal creaks above
 * water; a low rumble and bubbles below. Levels are driven every frame from
 * the game (storm intensity, underwater, height above water).
 */
import { audio } from './AudioEngine';

export class Ambience {
  private sea: GainNode | null = null;
  private wind: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private rumble: GainNode | null = null;
  private timer = 0;
  started = false;

  start(): void {
    const c = audio.ctx;
    if (!c || this.started) return;
    this.started = true;
    const noise = audio.noise()!;
    // Sea: brown-ish noise through lowpass, swelled by an LFO.
    const seaSrc = c.createBufferSource();
    seaSrc.buffer = noise;
    seaSrc.loop = true;
    const seaF = c.createBiquadFilter();
    seaF.type = 'lowpass';
    seaF.frequency.value = 500;
    this.sea = c.createGain();
    this.sea.gain.value = 0.0;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.12;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 250;
    lfo.connect(lfoGain).connect(seaF.frequency);
    seaSrc.connect(seaF).connect(this.sea).connect(audio.ambience);
    seaSrc.start();
    lfo.start();
    // Wind: bandpassed noise with slow random sweeps.
    const wSrc = c.createBufferSource();
    wSrc.buffer = noise;
    wSrc.loop = true;
    wSrc.playbackRate.value = 0.7;
    this.windFilter = c.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 700;
    this.windFilter.Q.value = 1.2;
    this.wind = c.createGain();
    this.wind.gain.value = 0;
    wSrc.connect(this.windFilter).connect(this.wind).connect(audio.ambience);
    wSrc.start();
    // Underwater rumble
    const r = c.createOscillator();
    r.type = 'sine';
    r.frequency.value = 48;
    const rSrc = c.createBufferSource();
    rSrc.buffer = noise;
    rSrc.loop = true;
    const rF = c.createBiquadFilter();
    rF.type = 'lowpass';
    rF.frequency.value = 160;
    this.rumble = c.createGain();
    this.rumble.gain.value = 0;
    r.connect(this.rumble);
    rSrc.connect(rF).connect(this.rumble);
    // rumble bypasses the muffle filter (it IS the underwater sound)
    this.rumble.connect(audio.master);
    r.start();
    rSrc.start();
  }

  /** height = camera height above water (negative when underwater). */
  update(dt: number, height: number, storm: number, underwater: boolean): void {
    const c = audio.ctx;
    if (!c || !this.sea || !this.wind || !this.rumble || !this.windFilter) return;
    const t = c.currentTime;
    const near = Math.max(0, 1 - Math.max(0, height) / 30);
    this.sea.gain.setTargetAtTime(underwater ? 0.05 : 0.18 + near * 0.35 + storm * 0.3, t, 0.3);
    this.wind.gain.setTargetAtTime(underwater ? 0 : 0.04 + Math.min(1, Math.max(0, height) / 25) * 0.1 + storm * 0.35, t, 0.5);
    this.rumble.gain.setTargetAtTime(underwater ? 0.12 * audio.volumes.sfx * audio.volumes.master : 0, t, 0.2);
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 2 + Math.random() * 4;
      this.windFilter.frequency.setTargetAtTime(400 + Math.random() * 900 + storm * 600, t, 1.5);
      if (!underwater && Math.random() < 0.25 && storm < 0.3) this.gull();
      if (!underwater && Math.random() < 0.15) this.creak();
    }
  }

  private gull(): void {
    const c = audio.ctx!;
    const t = c.currentTime;
    const p = c.createStereoPanner();
    p.pan.value = Math.random() * 2 - 1;
    p.connect(audio.ambience);
    for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) {
      const o = c.createOscillator();
      o.type = 'triangle';
      const s = t + i * 0.28;
      o.frequency.setValueAtTime(1500, s);
      o.frequency.exponentialRampToValueAtTime(900, s + 0.22);
      const g = c.createGain();
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(0.025, s + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0005, s + 0.25);
      o.connect(g).connect(p);
      o.start(s);
      o.stop(s + 0.3);
    }
  }

  private creak(): void {
    const c = audio.ctx!;
    const t = c.currentTime;
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(70 + Math.random() * 40, t);
    o.frequency.linearRampToValueAtTime(55, t + 1.2);
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 400;
    f.Q.value = 8;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.03, t + 0.3);
    g.gain.linearRampToValueAtTime(0, t + 1.3);
    o.connect(f).connect(g).connect(audio.ambience);
    o.start(t);
    o.stop(t + 1.4);
  }
}
