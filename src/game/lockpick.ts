/**
 * Lockpicking (pure, unit-tested). Set the pick angle (0–180°), then turn the
 * cylinder. Near the hidden sweet spot it turns fully and the lock opens;
 * further away it stops early and the pick strains until it snaps
 * (consuming a Dyrk). Higher lock levels have smaller sweet spots; each
 * Låssmed rank above the lock's level widens it.
 */
import type { Rng } from '../core/Rng';

/** Half-width of the sweet spot in degrees per lock level (Enkel … Mästare). */
export const LOCK_WIDTH = [16, 10, 6.5, 4];
const FALLOFF = 55;
const STRAIN_LIMIT = 0.9;

export function canPick(level: number, rank: number): boolean {
  return rank >= level;
}

export class LockPick {
  readonly sweet: number;
  readonly width: number;
  angle = 90;
  /** Cylinder rotation 0..1. */
  turn = 0;
  strain = 0;
  status: 'play' | 'open' = 'play';

  constructor(level: number, rank: number, rng: Rng) {
    const lv = Math.max(0, Math.min(3, level));
    this.width = LOCK_WIDTH[lv]! + Math.max(0, rank - lv) * 2;
    this.sweet = rng.range(10, 170);
  }

  /** How far the cylinder can turn at the current angle (0..1). */
  maxTurn(): number {
    const d = Math.abs(this.angle - this.sweet);
    if (d <= this.width) return 1;
    return Math.max(0, 1 - (d - this.width) / FALLOFF);
  }

  setAngle(a: number): void {
    if (this.turn > 0.05) return; // can't move the pick while turning
    this.angle = Math.max(0, Math.min(180, a));
  }

  /** Advance; returns 'open' or 'broke' on those events. */
  update(dt: number, turning: boolean): 'open' | 'broke' | null {
    if (this.status !== 'play') return null;
    const max = this.maxTurn();
    if (turning) {
      this.turn = Math.min(max, this.turn + dt * 1.6);
      if (max >= 1 && this.turn >= 0.999) {
        this.status = 'open';
        return 'open';
      }
      if (this.turn >= max - 1e-3) {
        this.strain += dt;
        if (this.strain >= STRAIN_LIMIT) {
          this.strain = 0;
          this.turn = 0;
          return 'broke';
        }
      }
    } else {
      this.turn = Math.max(0, this.turn - dt * 3);
      this.strain = Math.max(0, this.strain - dt * 2);
    }
    return null;
  }
}
