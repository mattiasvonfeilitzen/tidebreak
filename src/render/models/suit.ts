/**
 * The deep-sea suit standing empty: a dark steel frame with whatever parts are
 * fitted, coloured by mark, the back hatch open, the core glowing when charged.
 */
import * as THREE from 'three';
import { part, glow } from './util';
import { metalMaterial } from '../materials';
import type { SuitSlot } from '../../data/suit';

const MARK_COLOR: Record<number, { shell: string; trim: string }> = {
  1: { shell: '#8a4a2a', trim: '#c08a40' },
  2: { shell: '#c8a030', trim: '#3a3a36' },
  3: { shell: '#2a3a48', trim: '#7fd6c8' },
};

/** `parts`: mark per fitted slot; `broken`: slots at zero durability; `core`: charge 0–1. */
export function suitFrameModel(parts: Partial<Record<SuitSlot, number>>, broken: SuitSlot[], core: number): THREE.Group {
  const g = new THREE.Group();
  const frame = '#2a2c2e';
  // The bare frame: spine, hips, shoulder yoke, limb struts.
  g.add(
    part((b) => {
      b.box(0, 1.25, -0.12, 0.12, 0.9, 0.1, { color: frame });
      b.box(0, 0.95, 0, 0.5, 0.08, 0.2, { color: frame });
      b.box(0, 1.62, -0.05, 0.72, 0.08, 0.18, { color: frame });
      for (const x of [-0.18, 0.18]) {
        b.box(x, 0.5, 0, 0.06, 0.9, 0.06, { color: frame });
        b.box(x, 0.04, 0.05, 0.16, 0.08, 0.3, { color: frame });
      }
      for (const x of [-0.42, 0.42]) b.box(x, 1.25, 0, 0.05, 0.7, 0.05, { color: frame });
      // the open back hatch
      b.box(0, 1.3, -0.32, 0.5, 0.6, 0.04, { color: '#3a3c3e', jitter: 0.1 });
    }, metalMaterial()),
  );
  const shell = (slot: SuitSlot, fn: (c: { shell: string; trim: string }) => (b: Parameters<Parameters<typeof part>[0]>[0]) => void) => {
    const mark = parts[slot];
    if (!mark) return;
    const c = MARK_COLOR[mark] ?? MARK_COLOR[1]!;
    const col = broken.includes(slot) ? { shell: '#3a2a24', trim: '#2a2020' } : c;
    g.add(part(fn(col), metalMaterial()));
  };
  shell('torso', (c) => (b) => {
    b.box(0, 1.3, 0.02, 0.62, 0.62, 0.42, { color: c.shell, jitter: 0.06 });
    b.box(0, 1.05, 0.02, 0.5, 0.16, 0.36, { color: c.trim });
    b.box(0, 1.35, 0.24, 0.3, 0.2, 0.04, { color: c.trim });
  });
  shell('head', (c) => (b) => {
    b.box(0, 1.86, 0.02, 0.38, 0.36, 0.38, { color: c.shell, jitter: 0.05 });
    b.box(0, 1.88, 0.21, 0.26, 0.14, 0.02, { color: '#0c1a1e' });
    b.box(0, 2.06, 0, 0.12, 0.05, 0.12, { color: c.trim });
  });
  for (const [slot, x] of [['armL', -0.46], ['armR', 0.46]] as const)
    shell(slot, (c) => (b) => {
      b.box(x, 1.45, 0, 0.24, 0.24, 0.26, { color: c.trim });
      b.box(x, 1.18, 0, 0.18, 0.34, 0.2, { color: c.shell, jitter: 0.05 });
      b.box(x, 0.9, 0.02, 0.17, 0.26, 0.19, { color: c.shell });
      b.box(x, 0.72, 0.03, 0.15, 0.1, 0.18, { color: c.trim });
    });
  for (const [slot, x] of [['legL', -0.18], ['legR', 0.18]] as const)
    shell(slot, (c) => (b) => {
      b.box(x, 0.7, 0, 0.22, 0.4, 0.24, { color: c.shell, jitter: 0.05 });
      b.box(x, 0.45, 0.02, 0.18, 0.1, 0.2, { color: c.trim });
      b.box(x, 0.24, 0, 0.2, 0.36, 0.22, { color: c.shell });
      b.box(x, 0.05, 0.06, 0.22, 0.1, 0.34, { color: c.trim });
    });
  // The core in the open back: amber when charged, dead grey when not.
  const coreMesh = part((b) => b.box(0, 1.3, -0.26, 0.14, 0.2, 0.08, { color: '#ffffff' }), core > 0 ? glow('#ffb840', 0.4 + core * 0.6) : glow('#3a3a3a'));
  g.add(coreMesh);
  return g;
}
