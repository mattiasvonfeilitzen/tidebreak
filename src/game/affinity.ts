/**
 * Companion relationships (pure, unit-tested). The travelling companion
 * witnesses what you do and likes or dislikes it; high affinity unlocks
 * their perk for good, a falling-out makes them leave.
 */
import type { CompanionAction } from '../data/types';
import { COMPANION } from '../data';
import { AFFINITY_LEAVE, AFFINITY_PERK } from '../data/companions';
import type { CompanionState, GameStateData } from '../state/GameState';

export interface Reaction {
  id: string;
  delta: number;
  /** The perk unlocked just now. */
  perk?: boolean;
  /** They walked out just now. */
  left?: boolean;
}

export function companionState(s: GameStateData, id: string): CompanionState {
  return (s.companions[id] ??= { affinity: 0, recruited: false, active: false });
}

/** The companion travelling with the player, if any. */
export function activeCompanion(s: GameStateData): string | null {
  for (const [id, c] of Object.entries(s.companions)) if (c.active && COMPANION.has(id)) return id;
  return null;
}

/** Apply an affinity change, unlocking the perk or ending the partnership at the thresholds. */
export function adjustAffinity(s: GameStateData, id: string, delta: number): Reaction {
  const c = companionState(s, id);
  c.affinity = Math.max(-100, Math.min(100, c.affinity + delta));
  const r: Reaction = { id, delta };
  if (c.recruited && !c.perk && c.affinity >= AFFINITY_PERK) c.perk = r.perk = true;
  if (c.recruited && c.active && c.affinity <= AFFINITY_LEAVE) {
    c.active = false;
    c.waiting = false;
    c.left = r.left = true;
    c.at = undefined;
  }
  return r;
}

/** The travelling companion's reaction to something the player did (nothing if they don't care). */
export function reactTo(s: GameStateData, action: CompanionAction): Reaction | null {
  const id = activeCompanion(s);
  if (!id) return null;
  const delta = COMPANION.get(id)!.likes[action];
  if (!delta) return null;
  return adjustAffinity(s, id, delta);
}

/**
 * Take a companion along. Only one travels with you: the current one goes
 * home. Someone who left won't come back until affinity recovers above −20.
 */
export function recruit(s: GameStateData, id: string): boolean {
  const c = companionState(s, id);
  if (c.left && c.affinity < -20) return false;
  for (const [other, oc] of Object.entries(s.companions)) if (other !== id && oc.active) dismiss(s, other);
  c.recruited = true;
  c.active = true;
  c.left = false;
  c.waiting = false;
  c.at = undefined;
  c.inv ??= [];
  return true;
}

/** Send a companion home (to Takbyn). */
export function dismiss(s: GameStateData, id: string): void {
  const c = companionState(s, id);
  c.active = false;
  c.waiting = false;
  c.at = undefined;
}
