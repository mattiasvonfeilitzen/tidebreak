/**
 * Hand-placed locations layered on top of the procedural city. Positions are
 * block centres of the 44 m city grid where a prefab replaces the generated
 * buildings. Text: i18n `locations.<id>.name` (+ optional `.desc`).
 */
import type { LocationDef } from './types';
import { ZONE_LOCATIONS } from './zoneLocations';

export const BLOCK = 44;
/** Centre of city block (i, j). */
export const blockCenter = (i: number, j: number): [number, number] => [i * BLOCK + BLOCK / 2, j * BLOCK + BLOCK / 2];

const [tbx, tbz] = blockCenter(1, -1);
const [rlx, rlz] = blockCenter(3, 2);
const [cfx, cfz] = blockCenter(-4, -2);
const [dmx, dmz] = blockCenter(2, -5);
const [skx, skz] = blockCenter(-1, -4);
const [krx, krz] = blockCenter(0, 0);

export const LOCATIONS: LocationDef[] = [
  { id: 'family_raft', zone: 'kransjon', kind: 'landmark', pos: [-110, 0, 150], radius: 25, prefab: 'family_raft', fastTravel: true },
  {
    id: 'bus_wreck',
    zone: 'kransjon',
    kind: 'wreck',
    pos: [-92, -11, 128],
    radius: 18,
    prefab: 'bus_wreck',
    containers: [{ loot: 'bus_toolkit', offset: [0, 0.25, 3], kind: 'chest' }],
    spawns: [{ enemy: 'mudcrab', count: 2, radius: 6, tag: 'bus', level: 1 }],
  },
  {
    id: 'takbyn',
    zone: 'kransjon',
    kind: 'settlement',
    pos: [tbx, 10, tbz],
    radius: 40,
    prefab: 'takbyn',
    fastTravel: true,
    terminals: [{ id: 'takbyn_ledger', offset: [-6.6, 0, -10.8], yaw: 0 }],
  },
  {
    id: 'rust_lookout',
    zone: 'kransjon',
    kind: 'poi',
    pos: [rlx, 13, rlz],
    radius: 45,
    prefab: 'raider_roof',
    spawns: [{ enemy: 'raider', count: 4, radius: 9, tag: 'lookout' }],
    containers: [
      { loot: 'locker', offset: [6, 0, -6], kind: 'locker', locked: 0 },
      { loot: 'crate', offset: [-7, 0, 5], kind: 'crate' },
    ],
    terminals: [{ id: 'lookout_radio', offset: [3, 0, -7], yaw: 0 }],
  },
  {
    id: 'crab_flats',
    zone: 'kransjon',
    kind: 'poi',
    pos: [cfx, -1, cfz],
    radius: 45,
    prefab: 'crab_flats',
    spawns: [{ enemy: 'mudcrab', count: 5, radius: 14, tag: 'flats' }],
    containers: [{ loot: 'crate', offset: [4, 0, 6], kind: 'crate', requiresTide: 'low' }],
  },
  {
    id: 'drone_mast',
    zone: 'kransjon',
    kind: 'poi',
    pos: [dmx, 16, dmz],
    radius: 50,
    prefab: 'drone_mast',
    spawns: [{ enemy: 'scout_drone', count: 3, radius: 14, tag: 'mast' }],
    containers: [{ loot: 'mast_safe', offset: [-5, 0, 4], kind: 'safe', locked: 2, terminal: 'relay_mast' }],
    terminals: [{ id: 'relay_mast', offset: [-2, 0, 4.5], yaw: Math.PI }],
  },
  {
    id: 'sunken_konsum',
    zone: 'kransjon',
    kind: 'poi',
    pos: [skx, -1, skz],
    radius: 30,
    prefab: 'sunken_store',
    requiresTide: 'low',
    containers: [
      { loot: 'konsum_safe', offset: [0, 0, -6], kind: 'safe', requiresTide: 'low', locked: 1, terminal: 'konsum_office' },
      { loot: 'locker', offset: [5, 0, 2], kind: 'locker' },
    ],
    terminals: [{ id: 'konsum_office', offset: [-4, 0, -6], yaw: 0 }],
    spawns: [{ enemy: 'mudcrab', count: 2, radius: 6, tag: 'konsum' }],
  },
  { id: 'kranen', zone: 'kransjon', kind: 'landmark', pos: [krx, 0, krz], radius: 40, prefab: 'crane' },
  ...ZONE_LOCATIONS,
];
