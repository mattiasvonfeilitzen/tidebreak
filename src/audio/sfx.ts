/**
 * Synthesised sound effects. Every function builds a tiny Web Audio graph
 * (oscillators + filtered noise + envelopes) and lets it self-destruct.
 * Positional sounds go through a PannerNode; the listener follows the camera.
 */
import { audio } from './AudioEngine';

type Pos = { x: number; y: number; z: number } | null;

function out(pos: Pos, vol = 1): AudioNode | null {
  const c = audio.ctx;
  if (!c) return null;
  const g = c.createGain();
  g.gain.value = vol;
  if (pos) {
    const p = c.createPanner();
    p.panningModel = 'equalpower';
    p.distanceModel = 'inverse';
    p.refDistance = 4;
    p.maxDistance = 400;
    p.rolloffFactor = 1.1;
    p.positionX.value = pos.x;
    p.positionY.value = pos.y;
    p.positionZ.value = pos.z;
    g.connect(p).connect(audio.sfx);
  } else g.connect(audio.sfx);
  return g;
}

function noiseBurst(dest: AudioNode, t0: number, dur: number, vol: number, filter: BiquadFilterType, freq: number, q = 1, freqEnd?: number): void {
  const c = audio.ctx!;
  const src = c.createBufferSource();
  src.buffer = audio.noise();
  src.playbackRate.value = 0.8 + Math.random() * 0.4;
  const f = c.createBiquadFilter();
  f.type = filter;
  f.frequency.setValueAtTime(freq, t0);
  if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  src.connect(f).connect(g).connect(dest);
  src.start(t0, Math.random() * 1.5);
  src.stop(t0 + dur + 0.05);
}

function tone(dest: AudioNode, t0: number, dur: number, vol: number, type: OscillatorType, f0: number, f1?: number): void {
  const c = audio.ctx!;
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t0);
  if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  o.connect(g).connect(dest);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

export const sfx = {
  /** Listener follows the camera (position + forward). */
  listener(x: number, y: number, z: number, fx: number, fy: number, fz: number): void {
    const c = audio.ctx;
    if (!c) return;
    const l = c.listener;
    if (l.positionX) {
      l.positionX.value = x;
      l.positionY.value = y;
      l.positionZ.value = z;
      l.forwardX.value = fx;
      l.forwardY.value = fy;
      l.forwardZ.value = fz;
      l.upX.value = 0;
      l.upY.value = 1;
      l.upZ.value = 0;
    }
  },

  shot(kind: string, pos: Pos = null, vol = 1): void {
    const d = out(pos, vol);
    if (!d) return;
    const t = audio.now;
    switch (kind) {
      case 'harpoon':
        noiseBurst(d, t, 0.18, 0.5, 'bandpass', 1800, 2, 400);
        tone(d, t, 0.25, 0.25, 'triangle', 320, 90);
        tone(d, t + 0.02, 0.4, 0.08, 'sine', 1200, 900); // line twang
        break;
      case 'melee':
        noiseBurst(d, t, 0.22, 0.35, 'bandpass', 900, 1.2, 2400);
        break;
      case 'energy':
        tone(d, t, 0.18, 0.25, 'sawtooth', 1800, 300);
        tone(d, t, 0.12, 0.2, 'square', 900, 200);
        break;
      case 'arc':
        noiseBurst(d, t, 0.12, 0.25, 'bandpass', 3200, 4, 1800);
        tone(d, t, 0.12, 0.12, 'square', 120 + Math.random() * 40, 90);
        break;
      case 'rivet':
        noiseBurst(d, t, 0.05, 0.6, 'highpass', 1800);
        tone(d, t, 0.06, 0.3, 'square', 600, 180); // pneumatic clack
        noiseBurst(d, t + 0.02, 0.15, 0.2, 'bandpass', 900, 1.5, 500);
        break;
      case 'shotgun':
        noiseBurst(d, t, 0.08, 1, 'highpass', 1800);
        noiseBurst(d, t, 0.5, 1, 'lowpass', 1200, 0.7, 150);
        tone(d, t, 0.25, 0.8, 'sine', 110, 35);
        noiseBurst(d, t + 0.08, 1.1, 0.22, 'lowpass', 600, 0.5, 100);
        break;
      case 'smg':
        noiseBurst(d, t, 0.04, 0.7, 'highpass', 3000);
        noiseBurst(d, t, 0.16, 0.5, 'lowpass', 2000, 0.8, 400);
        tone(d, t, 0.08, 0.35, 'sine', 180, 70);
        break;
      case 'heavy':
        noiseBurst(d, t, 0.9, 0.7, 'bandpass', 700, 0.8, 2400); // whoosh
        tone(d, t, 0.3, 0.5, 'sine', 90, 40);
        break;
      default: {
        // gunpowder: crack + body + tail
        noiseBurst(d, t, 0.06, 0.9, 'highpass', 2500);
        noiseBurst(d, t, 0.35, 0.8, 'lowpass', 1600, 0.7, 200);
        tone(d, t, 0.15, 0.6, 'sine', 140, 45);
        noiseBurst(d, t + 0.05, 0.9, 0.18, 'lowpass', 700, 0.5, 120); // echo between buildings
      }
    }
  },

  explosion(pos: Pos, emp = false): void {
    const d = out(pos, 1.2);
    if (!d) return;
    const t = audio.now;
    if (emp) {
      tone(d, t, 0.6, 0.4, 'sawtooth', 2400, 60);
      noiseBurst(d, t, 0.5, 0.5, 'bandpass', 3000, 2, 300);
      return;
    }
    noiseBurst(d, t, 0.08, 1, 'highpass', 1500);
    noiseBurst(d, t, 1.2, 1, 'lowpass', 900, 0.6, 60);
    tone(d, t, 0.6, 0.9, 'sine', 90, 28);
    noiseBurst(d, t + 0.15, 1.6, 0.25, 'lowpass', 500, 0.5, 80);
  },

  /** Terminal key / lock click / pick snap. */
  ui(kind: 'key' | 'deny' | 'grant' | 'click' | 'snap' | 'unlock'): void {
    const d = out(null, 0.45);
    if (!d) return;
    const t = audio.now;
    if (kind === 'key') tone(d, t, 0.03, 0.3, 'square', 1400 + Math.random() * 300);
    else if (kind === 'deny') tone(d, t, 0.25, 0.3, 'square', 220, 160);
    else if (kind === 'grant') {
      tone(d, t, 0.12, 0.3, 'square', 880);
      tone(d, t + 0.12, 0.2, 0.3, 'square', 1320);
    } else if (kind === 'click') noiseBurst(d, t, 0.03, 0.5, 'bandpass', 3500, 5);
    else if (kind === 'snap') {
      noiseBurst(d, t, 0.06, 0.8, 'highpass', 5000);
      tone(d, t, 0.08, 0.4, 'triangle', 2600, 900);
    } else {
      noiseBurst(d, t, 0.05, 0.6, 'bandpass', 2000, 4);
      tone(d, t + 0.05, 0.15, 0.3, 'triangle', 600, 300);
    }
  },

  /** Sonar pulse: a falling ping with a long tail. */
  sonar(): void {
    const d = out(null, 0.8);
    if (!d) return;
    const t = audio.now;
    tone(d, t, 1.4, 0.35, 'sine', 1400, 1150);
    tone(d, t + 0.35, 1.2, 0.12, 'sine', 1400, 1150);
  },

  dryFire(): void {
    const d = out(null, 0.4);
    if (!d) return;
    tone(d, audio.now, 0.04, 0.5, 'square', 2400, 1800);
  },

  reload(kind: string): void {
    const d = out(null, 0.5);
    if (!d) return;
    const t = audio.now;
    noiseBurst(d, t, 0.06, 0.5, 'bandpass', 3000, 3);
    tone(d, t + 0.25, 0.05, 0.3, 'square', 900, 600);
    noiseBurst(d, t + (kind === 'harpoon' ? 0.7 : 0.9), 0.08, 0.6, 'bandpass', 2200, 4);
  },

  impact(material: string, pos: Pos): void {
    const d = out(pos, 0.7);
    if (!d) return;
    const t = audio.now;
    if (material === 'flesh') {
      noiseBurst(d, t, 0.12, 0.6, 'lowpass', 800, 1, 200);
      tone(d, t, 0.08, 0.3, 'sine', 200, 80);
    } else if (material === 'metal') {
      tone(d, t, 0.25, 0.25, 'triangle', 1900 + Math.random() * 600, 1600);
      noiseBurst(d, t, 0.05, 0.5, 'highpass', 4000);
    } else if (material === 'water') {
      noiseBurst(d, t, 0.3, 0.4, 'bandpass', 900, 1, 300);
    } else {
      noiseBurst(d, t, 0.09, 0.6, 'bandpass', 1400, 0.8, 600);
    }
  },

  footstep(surface: string, run: boolean): void {
    const d = out(null, run ? 0.22 : 0.14);
    if (!d) return;
    const t = audio.now;
    if (surface === 'water') noiseBurst(d, t, 0.25, 0.5, 'bandpass', 700 + Math.random() * 300, 1.5, 300);
    else if (surface === 'metal') {
      noiseBurst(d, t, 0.06, 0.5, 'bandpass', 2400, 2);
      tone(d, t, 0.12, 0.08, 'triangle', 380 + Math.random() * 60);
    } else if (surface === 'wood') {
      noiseBurst(d, t, 0.07, 0.5, 'bandpass', 600, 1.5);
      tone(d, t, 0.08, 0.15, 'sine', 140);
    } else noiseBurst(d, t, 0.06, 0.6, 'bandpass', 1200 + Math.random() * 400, 1);
  },

  splash(strength: number, pos: Pos = null): void {
    const d = out(pos, 0.3 + strength * 0.6);
    if (!d) return;
    const t = audio.now;
    noiseBurst(d, t, 0.5 + strength * 0.5, 0.7, 'lowpass', 2500, 0.7, 300);
    noiseBurst(d, t + 0.1, 0.6, 0.3, 'bandpass', 600, 2, 200);
  },

  bubbles(): void {
    const d = out(null, 0.15);
    if (!d) return;
    const t = audio.now;
    for (let i = 0; i < 5; i++) tone(d, t + i * 0.06 + Math.random() * 0.04, 0.06, 0.3, 'sine', 400 + Math.random() * 500, 900 + Math.random() * 500);
  },

  hurt(): void {
    const d = out(null, 0.5);
    if (!d) return;
    const t = audio.now;
    tone(d, t, 0.2, 0.4, 'sawtooth', 220, 90);
    noiseBurst(d, t, 0.15, 0.4, 'lowpass', 600);
  },

  enemyHurt(kind: string, pos: Pos): void {
    const d = out(pos, 0.6);
    if (!d) return;
    const t = audio.now;
    if (kind === 'machine') {
      tone(d, t, 0.15, 0.25, 'square', 600 + Math.random() * 300, 200);
      noiseBurst(d, t, 0.1, 0.3, 'highpass', 3000);
    } else if (kind === 'creature') {
      noiseBurst(d, t, 0.3, 0.5, 'bandpass', 500, 3, 1500); // hiss
      tone(d, t, 0.1, 0.2, 'square', 90, 60);
    } else {
      tone(d, t, 0.25, 0.3, 'sawtooth', 180 + Math.random() * 60, 110);
      noiseBurst(d, t, 0.2, 0.2, 'bandpass', 900, 2);
    }
  },

  death(kind: string, pos: Pos): void {
    const d = out(pos, 0.8);
    if (!d) return;
    const t = audio.now;
    if (kind === 'machine') {
      noiseBurst(d, t, 0.6, 0.8, 'lowpass', 3000, 0.7, 100);
      tone(d, t, 0.5, 0.3, 'sawtooth', 800, 40);
    } else if (kind === 'creature') {
      noiseBurst(d, t, 0.5, 0.5, 'bandpass', 400, 2, 120);
    } else tone(d, t, 0.6, 0.3, 'sawtooth', 160, 60);
  },

  crabClick(pos: Pos): void {
    const d = out(pos, 0.35);
    if (!d) return;
    const t = audio.now;
    for (let i = 0; i < 3; i++) noiseBurst(d, t + i * 0.05, 0.025, 0.6, 'bandpass', 3500, 6);
  },

  droneAlarm(pos: Pos): void {
    const d = out(pos, 0.5);
    if (!d) return;
    const t = audio.now;
    for (let i = 0; i < 3; i++) {
      tone(d, t + i * 0.32, 0.14, 0.25, 'square', 1400, 1400);
      tone(d, t + i * 0.32 + 0.15, 0.14, 0.25, 'square', 1000, 1000);
    }
  },

  raiderBark(pos: Pos): void {
    // A gruff, wordless shout: formant-filtered sawtooth.
    const d = out(pos, 0.5);
    const c = audio.ctx;
    if (!d || !c) return;
    const t = audio.now;
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(130 + Math.random() * 40, t);
    o.frequency.linearRampToValueAtTime(100, t + 0.35);
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(700, t);
    f.frequency.linearRampToValueAtTime(1100, t + 0.15);
    f.frequency.linearRampToValueAtTime(600, t + 0.35);
    f.Q.value = 4;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.5, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    o.connect(f).connect(g).connect(d);
    o.start(t);
    o.stop(t + 0.45);
  },

  pickup(): void {
    const d = out(null, 0.25);
    if (!d) return;
    const t = audio.now;
    tone(d, t, 0.06, 0.3, 'triangle', 900);
    tone(d, t + 0.05, 0.08, 0.25, 'triangle', 1350);
  },

  questChime(good = true): void {
    const d = out(null, 0.35);
    if (!d) return;
    const t = audio.now;
    const notes = good ? [523, 659, 784, 1046] : [440, 415, 392];
    notes.forEach((f, i) => tone(d, t + i * 0.11, 0.5, 0.25, 'triangle', f));
  },

  levelUp(): void {
    const d = out(null, 0.4);
    if (!d) return;
    const t = audio.now;
    [392, 523, 659, 784, 1046].forEach((f, i) => tone(d, t + i * 0.09, 0.7, 0.2, 'square', f));
  },

  use(kind: string | undefined): void {
    const d = out(null, 0.35);
    if (!d) return;
    const t = audio.now;
    if (kind === 'drink') for (let i = 0; i < 3; i++) noiseBurst(d, t + i * 0.18, 0.12, 0.5, 'bandpass', 500, 3);
    else if (kind === 'eat') for (let i = 0; i < 3; i++) noiseBurst(d, t + i * 0.2, 0.08, 0.6, 'bandpass', 1800, 1);
    else if (kind === 'inject') {
      noiseBurst(d, t, 0.15, 0.4, 'highpass', 5000);
      tone(d, t + 0.1, 0.3, 0.15, 'sine', 700, 1400);
    } else tone(d, t, 0.1, 0.3, 'triangle', 700);
  },

  build(): void {
    const d = out(null, 0.5);
    if (!d) return;
    const t = audio.now;
    for (let i = 0; i < 3; i++) {
      noiseBurst(d, t + i * 0.12, 0.08, 0.7, 'bandpass', 900 + i * 200, 2);
      tone(d, t + i * 0.12, 0.1, 0.2, 'triangle', 300 + i * 40);
    }
  },

  /** The suit: servos and a pressure seal closing (in) or hissing open (out). */
  suit(kind: 'in' | 'out' | 'break' | 'cell'): void {
    const d = out(null, 0.55);
    if (!d) return;
    const t = audio.now;
    if (kind === 'in') {
      tone(d, t, 0.5, 0.18, 'sawtooth', 120, 320);
      noiseBurst(d, t + 0.45, 0.12, 0.7, 'bandpass', 700, 3);
      tone(d, t + 0.5, 0.25, 0.3, 'square', 90, 60);
      noiseBurst(d, t + 0.6, 0.5, 0.25, 'highpass', 3500, 1, 6000);
    } else if (kind === 'out') {
      noiseBurst(d, t, 0.7, 0.45, 'highpass', 6000, 1, 1800);
      tone(d, t + 0.2, 0.45, 0.18, 'sawtooth', 300, 110);
      noiseBurst(d, t + 0.6, 0.1, 0.6, 'bandpass', 600, 3);
    } else if (kind === 'break') {
      noiseBurst(d, t, 0.25, 0.9, 'bandpass', 1400, 2, 400);
      tone(d, t, 0.4, 0.3, 'square', 180, 50);
      noiseBurst(d, t + 0.15, 0.9, 0.3, 'highpass', 4000, 1, 9000);
    } else {
      noiseBurst(d, t, 0.06, 0.8, 'bandpass', 1500, 4);
      tone(d, t + 0.08, 0.6, 0.2, 'sine', 200, 900);
    }
  },
};
