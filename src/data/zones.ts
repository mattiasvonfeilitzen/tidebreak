/**
 * Zones of Meridian. Phase 1 ships Kransjön; the others are added in phase 3.
 * Text: i18n `zones.<id>.name` / `zones.<id>.desc`.
 */
import type { ZoneDef } from './types';

export const ZONES: ZoneDef[] = [
  {
    id: 'kransjon',
    center: [0, 0],
    radius: 380,
    levelRange: [1, 5],
    style: { minFloors: 2, maxFloors: 6, density: 0.82, streetLevel: -1.0, palette: 0, toxic: 0, storm: 0 },
    enemies: [
      { id: 'mudcrab', w: 5 },
      { id: 'raider', w: 2 },
      { id: 'scout_drone', w: 1 },
    ],
    music: 'kransjon',
  },
];

/** Open-water areas inside zones (lagoons, harbours): no blocks are generated here. */
export const LAGOONS: { center: [number, number]; radius: number; depth: number }[] = [{ center: [-110, 130], radius: 95, depth: -11 }];

/** Distant skyline silhouettes (future zones), drawn as far LOD for atmosphere. */
export const SKYLINE: { center: [number, number]; radius: number; minH: number; maxH: number; count: number }[] = [
  { center: [700, -500], radius: 260, minH: 90, maxH: 260, count: 26 }, // Glasrevet
  { center: [-750, -300], radius: 200, minH: 20, maxH: 70, count: 18 }, // Rostbukten
  { center: [200, 820], radius: 240, minH: 15, maxH: 50, count: 20 }, // Kelpskogen
  { center: [-200, -900], radius: 120, minH: 120, maxH: 180, count: 3 }, // Arken
];
