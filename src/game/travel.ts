/**
 * Fast travel: to discovered fast-travel points, on foot or aboard Skärvan.
 * Pure rules here; Game does the fade, chunk preload and placement.
 */
import type { GameStateData } from '../state/GameState';
import type { LocationDef } from '../data/types';
import { LOCATIONS } from '../data/locations';

export type TravelBlock = 'combat' | 'indoors' | 'encumbered' | 'dead' | 'here' | 'unknown';

/** Discovered fast-travel destinations. */
export function travelTargets(s: GameStateData): LocationDef[] {
  return LOCATIONS.filter((l) => l.fastTravel && s.world.discovered.includes(l.id));
}

export interface TravelContext {
  inCombat: boolean;
  indoors: boolean;
  overweight: boolean;
  /** Player position. */
  x: number;
  z: number;
}

export function travelBlock(s: GameStateData, id: string, ctx: TravelContext, byBoat: boolean): TravelBlock | null {
  const l = travelTargets(s).find((x) => x.id === id);
  if (!l) return 'unknown';
  if (s.player.hp <= 0) return 'dead';
  if (ctx.indoors) return 'indoors';
  if (ctx.inCombat) return 'combat';
  if (ctx.overweight && !byBoat) return 'encumbered';
  if (Math.hypot(l.pos[0] - ctx.x, l.pos[2] - ctx.z) < 30) return 'here';
  return null;
}

/** Game seconds a trip takes: rooftops, swims and detours on foot; a straight run by boat. */
export function travelSeconds(dist: number, byBoat: boolean): number {
  return Math.round(dist / (byBoat ? 3.5 : 0.8));
}
