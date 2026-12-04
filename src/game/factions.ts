/**
 * Reputation (pure, unit-tested). Who attacks you, who stands down, what
 * merchants charge, and how helping one faction sours its rivals.
 */
import type { EnemyDef } from '../data/types';
import { FACTION } from '../data';
import type { GameStateData } from '../state/GameState';
import { reputation } from './rules';

export type Standing = ReturnType<typeof reputation>;

/** Reputation lost for attacking a faction member that wasn't hostile. */
export const ATTACK_PENALTY = -15;
/** Further loss for killing one. */
export const KILL_PENALTY = -10;

export function standing(s: GameStateData, faction: string): Standing {
  return reputation(s.factions[faction] ?? FACTION.get(faction)?.start ?? 0);
}

/**
 * Change reputation with a faction. Gains also cost standing with its rivals
 * (gain × rival weight). Returns every change made, for HUD feedback.
 */
export function changeRep(s: GameStateData, id: string, delta: number): { id: string; delta: number }[] {
  const out: { id: string; delta: number }[] = [];
  const apply = (f: string, d: number) => {
    const before = s.factions[f] ?? FACTION.get(f)?.start ?? 0;
    const after = Math.max(-100, Math.min(100, Math.round(before + d)));
    s.factions[f] = after;
    if (after !== before) out.push({ id: f, delta: after - before });
  };
  apply(id, delta);
  if (delta > 0) for (const [rival, w] of Object.entries(FACTION.get(id)?.rivals ?? {})) apply(rival, -delta * w);
  return out;
}

/**
 * Does this enemy fight the player on sight? Creatures and unknown factions
 * always do. People attack only when their faction is hostile; a faction's
 * machines (drones, turrets) stand down only for allies.
 */
export function hostileTo(s: GameStateData, def: Pick<EnemyDef, 'faction' | 'kind'>): boolean {
  const f = FACTION.get(def.faction);
  if (!f) return true;
  const band = standing(s, def.faction);
  if (def.kind === 'machine' && f.machines) return band !== 'allied';
  return band === 'hostile';
}

/** Merchant discount (fraction) for the vendor's faction: allies pay less, enemies more. */
export function factionDiscount(s: GameStateData, faction: string | undefined): number {
  if (!faction || !FACTION.has(faction)) return 0;
  const band = standing(s, faction);
  return band === 'allied' ? 0.1 : band === 'friendly' ? 0.05 : band === 'hostile' ? -0.1 : 0;
}
