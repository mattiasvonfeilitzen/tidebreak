/**
 * Generative music. Two layers on a shared clock:
 *  - explore: slow minor-key pad chords + a sparse, echoing pluck melody
 *  - combat: pulsing low bass and muted percussion, faded in by intensity
 * Everything is scheduled a little ahead with the AudioContext clock.
 */
import { audio } from './AudioEngine';

const ROOT = 110; // A2
// i – VI – III – VII in A minor, voiced low; each chord lasts one bar.
const PROGRESSION = [
  [0, 3, 7, 12],
  [-4, 0, 3, 8],
  [-9, -5, 0, 3],
  [-2, 2, 5, 10],
];
const SCALE = [0, 2, 3, 5, 7, 8, 10, 12, 14, 15];
const semi = (n: number) => ROOT * Math.pow(2, n / 12);

export class Music {
  private nextBar = 0;
  private bar = 0;
  private bpm = 64;
  private explore: GainNode | null = null;
  private combat: GainNode | null = null;
  private delay: DelayNode | null = null;
  combatLevel = 0;
  enabled = true;

  private ensure(): boolean {
    const c = audio.ctx;
    if (!c) return false;
    if (!this.explore) {
      this.explore = c.createGain();
      this.combat = c.createGain();
      this.combat.gain.value = 0;
      this.delay = c.createDelay(2);
      this.delay.delayTime.value = (60 / this.bpm) * 0.75;
      const fb = c.createGain();
      fb.gain.value = 0.35;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      this.delay.connect(lp).connect(fb).connect(this.delay);
      lp.connect(audio.music);
      this.explore.connect(audio.music);
      this.combat.connect(audio.music);
      this.nextBar = c.currentTime + 0.5;
    }
    return true;
  }

  update(): void {
    if (!this.enabled || !this.ensure()) return;
    const c = audio.ctx!;
    this.combat!.gain.setTargetAtTime(this.combatLevel * 0.9, c.currentTime, 1.2);
    this.explore!.gain.setTargetAtTime(1 - this.combatLevel * 0.5, c.currentTime, 1.5);
    while (this.nextBar < c.currentTime + 1.0) {
      this.scheduleBar(this.nextBar);
      this.nextBar += (60 / this.bpm) * 4;
      this.bar++;
    }
  }

  private scheduleBar(t: number): void {
    const c = audio.ctx!;
    const beat = 60 / this.bpm;
    const chord = PROGRESSION[this.bar % PROGRESSION.length]!;
    // Pad: detuned saws through a slow lowpass swell.
    for (const n of chord) {
      for (const det of [-6, 6]) {
        const o = c.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = semi(n);
        o.detune.value = det;
        const f = c.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.setValueAtTime(300, t);
        f.frequency.linearRampToValueAtTime(900, t + beat * 2);
        f.frequency.linearRampToValueAtTime(300, t + beat * 4);
        const g = c.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.022, t + beat * 1.5);
        g.gain.linearRampToValueAtTime(0, t + beat * 4.2);
        o.connect(f).connect(g).connect(this.explore!);
        o.start(t);
        o.stop(t + beat * 4.3);
      }
    }
    // Sparse pluck melody into the delay.
    for (let i = 0; i < 8; i++) {
      if (Math.random() > 0.32) continue;
      const n = SCALE[Math.floor(Math.random() * SCALE.length)]! + 12;
      const s = t + i * beat * 0.5;
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.value = semi(n);
      const g = c.createGain();
      g.gain.setValueAtTime(0.05, s);
      g.gain.exponentialRampToValueAtTime(0.0005, s + 0.9);
      o.connect(g);
      g.connect(this.explore!);
      g.connect(this.delay!);
      o.start(s);
      o.stop(s + 1);
    }
    // Combat layer: eighth-note bass pulse + noise hits on 2 and 4.
    if (this.combatLevel > 0.01) {
      for (let i = 0; i < 8; i++) {
        const s = t + i * beat * 0.5;
        const o = c.createOscillator();
        o.type = 'square';
        o.frequency.value = semi(chord[0]! - 12);
        const f = c.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 260;
        const g = c.createGain();
        g.gain.setValueAtTime(0.09, s);
        g.gain.exponentialRampToValueAtTime(0.001, s + beat * 0.4);
        o.connect(f).connect(g).connect(this.combat!);
        o.start(s);
        o.stop(s + beat * 0.45);
      }
      for (const b of [1, 3]) {
        const s = t + b * beat;
        const src = c.createBufferSource();
        src.buffer = audio.noise();
        const f = c.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 1800;
        const g = c.createGain();
        g.gain.setValueAtTime(0.12, s);
        g.gain.exponentialRampToValueAtTime(0.001, s + 0.12);
        src.connect(f).connect(g).connect(this.combat!);
        src.start(s, Math.random());
        src.stop(s + 0.15);
      }
    }
  }
}
