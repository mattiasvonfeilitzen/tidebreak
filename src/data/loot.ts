/** Loot tables used by containers and enemy corpses. */
import type { LootTable } from './types';

const junkCommon = [
  { item: 'tin_can', w: 6 },
  { item: 'plastic_bottle', w: 6 },
  { item: 'aluminium_can', w: 5 },
  { item: 'rusty_wrench', w: 3 },
  { item: 'copper_wire', w: 3 },
  { item: 'duct_tape', w: 2 },
  { item: 'rubber_boot', w: 3 },
  { item: 'glass_jar', w: 3 },
  { item: 'torn_sail', w: 3 },
  { item: 'driftwood', w: 4 },
  { item: 'pipe_section', w: 3 },
  { item: 'ceramic_mug', w: 3 },
  { item: 'rope_coil', w: 2 },
  { item: 'toy_boat', w: 1 },
  { item: 'aluminium_tray', w: 2 },
];

export const LOOT: LootTable[] = [
  { id: 'junk_small', rolls: [1, 3], entries: junkCommon, caps: [0, 6] },
  {
    id: 'crate',
    rolls: [2, 4],
    entries: [...junkCommon, { item: 'circuit_board', w: 1 }, { item: 'glue_tube', w: 1 }, { item: 'cleaning_fluid', w: 2 }, { item: 'gear_set', w: 2 }, { item: 'ammo_pipe', w: 3, min: 4, max: 10 }, { item: 'kelp_bar', w: 2 }, { item: 'dirty_water', w: 2 }],
    caps: [0, 12],
  },
  {
    id: 'locker',
    rolls: [2, 4],
    entries: [{ item: 'salve', w: 2 }, { item: 'filter_pill', w: 2 }, { item: 'clean_water', w: 3 }, { item: 'canned_fish', w: 3 }, { item: 'ammo_pipe', w: 4, min: 6, max: 14 }, { item: 'ammo_harpoon', w: 2, min: 2, max: 4 }, { item: 'old_phone', w: 1 }, { item: 'duct_tape', w: 2 }],
    caps: [3, 20],
  },
  {
    id: 'wreck_stash',
    rolls: [3, 5],
    entries: [{ item: 'circuit_board', w: 3 }, { item: 'fiber_cable', w: 1 }, { item: 'car_battery', w: 2 }, { item: 'glue_tube', w: 2 }, { item: 'salve', w: 2 }, { item: 'air_canister', w: 2 }, { item: 'alloy_fragment', w: 0.5 }, { item: 'ammo_harpoon', w: 3, min: 3, max: 6 }],
    caps: [10, 35],
  },
  {
    id: 'bus_toolkit',
    rolls: [1, 2],
    entries: [{ item: 'air_canister', w: 2 }, { item: 'circuit_board', w: 2 }, { item: 'copper_wire', w: 2 }],
    guaranteed: [{ item: 'ilse_toolkit', min: 1, max: 1 }, { item: 'salve', min: 1, max: 1 }],
  },
  {
    id: 'raft_chest',
    rolls: [0, 0],
    entries: [],
    guaranteed: [
      { item: 'w_pipe_pistol', min: 1, max: 1 },
      { item: 'ammo_pipe', min: 24, max: 24 },
      { item: 'family_photo', min: 1, max: 1 },
      { item: 'salve', min: 2, max: 2 },
      { item: 'clean_water', min: 2, max: 2 },
    ],
    caps: [40, 40],
  },
  {
    id: 'konsum_safe',
    rolls: [2, 3],
    entries: [{ item: 'glue_tube', w: 2 }, { item: 'circuit_board', w: 2 }, { item: 'filter_pill', w: 2 }, { item: 'old_phone', w: 2 }],
    guaranteed: [{ item: 'canned_fish', min: 3, max: 4 }],
    caps: [15, 30],
  },
  { id: 'mudcrab', rolls: [1, 2], entries: [{ item: 'crab_meat_raw', w: 5 }, { item: 'crab_shell', w: 4 }] },
  {
    id: 'raider',
    rolls: [1, 3],
    entries: [...junkCommon.slice(0, 8), { item: 'ammo_pipe', w: 6, min: 3, max: 9 }, { item: 'salve', w: 1 }, { item: 'dirty_water', w: 2 }, { item: 'duct_tape', w: 2 }],
    caps: [2, 15],
  },
  { id: 'drone', rolls: [1, 2], entries: [{ item: 'drone_scrap', w: 6 }, { item: 'circuit_board', w: 2 }, { item: 'copper_wire', w: 3 }, { item: 'fiber_cable', w: 0.6 }] },
];
