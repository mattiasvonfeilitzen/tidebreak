/**
 * NPC day schedules. Pure: given an NPC, the hour, the storm and the tide,
 * decide what it is doing and where. NpcManager walks the model there and
 * animates the activity.
 */
import type { NpcDef, NpcActivity } from '../data/types';
import type { TidePhase } from './time';

export interface ScheduleEnv {
  /** Hour of day 0–24. */
  hour: number;
  /** Storm intensity 0–1. */
  storm: number;
  tide: TidePhase;
}

export interface Doing {
  activity: NpcActivity | 'shelter';
  at: string;
}

/** Storms above this send everyone with a shelter indoors. */
export const STORM_SHELTER = 0.45;

const inHours = (h: number, from: number, to: number) => (from <= to ? h >= from && h < to : h >= from || h < to);
const tideMatches = (want: 'low' | 'high' | undefined, t: TidePhase) => !want || (want === 'high' ? t === 'high' || t === 'rising' : t === 'low' || t === 'falling');

/** What the NPC does right now, or null if it has no schedule (stands where it was spawned). */
export function doing(def: NpcDef, env: ScheduleEnv): Doing | null {
  if (!def.schedule?.length) return null;
  if (env.storm >= STORM_SHELTER && def.shelter) return { activity: 'shelter', at: def.shelter };
  for (const e of def.schedule) if (inHours(env.hour, e.from, e.to) && tideMatches(e.tide, env.tide)) return { activity: e.activity, at: e.at };
  const last = def.schedule[def.schedule.length - 1]!;
  return { activity: last.activity, at: last.at };
}
