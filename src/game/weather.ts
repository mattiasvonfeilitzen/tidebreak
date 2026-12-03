/**
 * Saltstormar: a slow weather state machine over game time. Calm spells of
 * many hours, then a storm rolls in, peaks and passes. Stormranden has a
 * standing storm floor from its zone style. Effects (see Game/BoatSystem):
 * fog and darker light, bigger waves (boat damage at speed), toxin outdoors,
 * and drones whose sensors drift and sometimes shoot their own side.
 */
import type { WeatherState } from '../state/GameState';
import type { ZoneDef } from '../data/types';
import { HOUR } from './time';

/** Storm toxin per real second at full intensity, outdoors and above water. */
export const STORM_TOXIN = 0.6;
/** Chance a calm spell ends in a storm. */
export const STORM_CHANCE = 0.45;

export type WeatherEvent = 'start' | 'end' | null;

/**
 * Advance the weather. `dtGame` is in game seconds; `rnd` returns [0,1).
 * Returns 'start' when a storm begins building, 'end' when it starts to clear.
 */
export function stepWeather(w: WeatherState, time: number, dtGame: number, rnd: () => number): WeatherEvent {
  let ev: WeatherEvent = null;
  if (time >= w.nextChange) {
    if (w.target > 0) {
      w.target = 0;
      w.nextChange = time + (8 + rnd() * 8) * HOUR;
      ev = 'end';
    } else if (rnd() < STORM_CHANCE) {
      w.target = 0.65 + rnd() * 0.35;
      w.nextChange = time + (1.5 + rnd() * 2) * HOUR;
      ev = 'start';
    } else w.nextChange = time + (4 + rnd() * 4) * HOUR;
  }
  // Ramps over roughly half a game hour.
  const k = Math.min(1, (dtGame / HOUR) * 2.2);
  w.storm += (w.target - w.storm) * k;
  if (Math.abs(w.target - w.storm) < 0.002) w.storm = w.target;
  return ev;
}

/** Storm intensity felt at a place: the weather, or the zone's standing storm (Stormranden never fully clears). */
export function stormAt(w: WeatherState, zone: ZoneDef | null): number {
  return Math.max(w.storm, (zone?.style.storm ?? 0) * 0.75);
}
