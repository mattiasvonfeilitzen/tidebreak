/** NPC definitions. Text: i18n `npcs.<id>.name`. */
import type { NpcDef } from './types';

export const NPCS: NpcDef[] = [
  { id: 'ilse', faction: 'player', model: { body: 'f', skin: 1, hair: 2, hairColor: 2, outfit: 'diver', mask: 'dive', maskOff: true, hat: 'none' }, dialogue: 'ilse_prologue', essential: true },
  {
    id: 'hedda',
    faction: 'flottan',
    model: { body: 'f', skin: 3, hair: 3, hairColor: 4, outfit: 'flottan', height: 1.02, mask: false, hat: 'none' },
    dialogue: 'hedda',
    essential: true,
    shelter: 'post',
    schedule: [
      { from: 23, to: 6, activity: 'sleep', at: 'bunk' },
      { from: 6, to: 7, activity: 'eat', at: 'benchA' },
      { from: 12, to: 13, activity: 'eat', at: 'benchC' },
      { from: 20, to: 23, activity: 'guard', at: 'lookout' },
      { from: 7, to: 20, activity: 'work', at: 'post' },
    ],
  },
  {
    id: 'tomas',
    faction: 'flottan',
    model: { body: 'm', skin: 0, hair: 1, hairColor: 1, outfit: 'fisher', height: 1.05, mask: false, hat: 'souwester' },
    dialogue: 'tomas',
    // A fisher: he fishes off the edge when the water is up, mends nets when it is down.
    shelter: 'home',
    schedule: [
      { from: 22, to: 5, activity: 'sleep', at: 'bunk' },
      { from: 5, to: 6, activity: 'eat', at: 'benchB' },
      { from: 12, to: 13, activity: 'eat', at: 'benchD' },
      { from: 6, to: 20, activity: 'work', at: 'dock', tide: 'high' },
      { from: 6, to: 20, activity: 'work', at: 'nets' },
      { from: 20, to: 22, activity: 'wander', at: 'plaza' },
    ],
  },
  {
    id: 'bosse',
    faction: 'flottan',
    model: { body: 'm', skin: 2, hair: 2, hairColor: 0, outfit: 'fisher', height: 1.08, mask: 'wrap', maskOff: true, hat: 'knit' },
    dialogue: 'bosse',
    vendor: 'bosse',
    shelter: 'home',
    schedule: [
      { from: 23, to: 7, activity: 'sleep', at: 'bunk' },
      { from: 13, to: 14, activity: 'eat', at: 'benchA' },
      { from: 7, to: 21, activity: 'work', at: 'stall' },
      { from: 21, to: 23, activity: 'wander', at: 'plaza' },
    ],
  },
  // Companions (data/companions.ts drives their behaviour).
  { id: 'rost', faction: 'flottan', model: { body: 'm', skin: 1, hair: 0, hairColor: 4, outfit: 'rost', height: 1.08, mask: 'half', maskOff: true, goggles: 'up' }, dialogue: 'rost', essential: true },
  { id: 'vera', faction: 'flottan', model: { body: 'f', skin: 4, hair: 2, hairColor: 0, outfit: 'broker', height: 1.0, mask: false, hat: 'none' }, dialogue: 'vera', essential: true },
  { id: 'orca', faction: 'flottan', model: { body: 'drone', skin: 0, hair: 0, hairColor: 0, outfit: 'orca' }, dialogue: 'orca', essential: true },
  { id: 'maren', faction: 'flottan', model: { body: 'f', skin: 0, hair: 3, hairColor: 3, outfit: 'medic', height: 0.98, mask: 'half', maskOff: true, hat: 'none' }, dialogue: 'maren', essential: true },
  {
    id: 'nell',
    faction: 'flottan',
    model: { body: 'f', skin: 2, hair: 0, hairColor: 3, outfit: 'farmer', height: 0.92, mask: false, hat: 'straw' },
    dialogue: 'nell',
    shelter: 'home',
    schedule: [
      { from: 21, to: 6, activity: 'sleep', at: 'bunk' },
      { from: 12, to: 13, activity: 'eat', at: 'benchB' },
      { from: 18, to: 19, activity: 'eat', at: 'benchD' },
      { from: 6, to: 12, activity: 'work', at: 'garden' },
      { from: 13, to: 18, activity: 'wander', at: 'garden' },
      { from: 19, to: 21, activity: 'wander', at: 'plaza' },
    ],
  },
];
