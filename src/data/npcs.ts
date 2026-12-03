/** NPC definitions. Text: i18n `npcs.<id>.name`. */
import type { NpcDef } from './types';

export const NPCS: NpcDef[] = [
  { id: 'ilse', faction: 'player', model: { body: 'f', skin: 1, hair: 2, hairColor: 2, outfit: 'diver' }, dialogue: 'ilse_prologue', essential: true },
  {
    id: 'hedda',
    faction: 'flottan',
    model: { body: 'f', skin: 3, hair: 3, hairColor: 4, outfit: 'flottan', height: 1.02 },
    dialogue: 'hedda',
    essential: true,
    schedule: [
      { from: 22, to: 6, activity: 'sleep', at: 'hut' },
      { from: 6, to: 22, activity: 'work', at: 'post' },
    ],
  },
  { id: 'tomas', faction: 'flottan', model: { body: 'm', skin: 0, hair: 1, hairColor: 1, outfit: 'fisher', height: 1.05 }, dialogue: 'tomas' },
  { id: 'bosse', faction: 'flottan', model: { body: 'm', skin: 2, hair: 2, hairColor: 0, outfit: 'fisher', height: 1.08 }, dialogue: 'bosse', vendor: 'bosse' },
  { id: 'nell', faction: 'flottan', model: { body: 'f', skin: 2, hair: 0, hairColor: 3, outfit: 'farmer', height: 0.92 }, dialogue: 'nell' },
];
