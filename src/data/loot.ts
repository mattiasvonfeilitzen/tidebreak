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
    entries: [...junkCommon, { item: 'circuit_board', w: 1 }, { item: 'glue_tube', w: 1 }, { item: 'cleaning_fluid', w: 2 }, { item: 'gear_set', w: 2 }, { item: 'ammo_pipe', w: 3, min: 4, max: 10 }, { item: 'kelp_bar', w: 2 }, { item: 'dirty_water', w: 2 }, { item: 'bobby_pin', w: 3, min: 1, max: 3 }, { item: 'kelp_raw', w: 2, min: 1, max: 3 }, { item: 'raw_fish', w: 1 }, { item: 'armor_scrap_arm', w: 0.6 }, { item: 'armor_scrap_leg', w: 0.6 }],
    caps: [0, 12],
  },
  {
    id: 'locker',
    rolls: [2, 4],
    entries: [{ item: 'salve', w: 2 }, { item: 'filter_pill', w: 2 }, { item: 'clean_water', w: 3 }, { item: 'canned_fish', w: 3 }, { item: 'ammo_pipe', w: 4, min: 6, max: 14 }, { item: 'ammo_harpoon', w: 2, min: 2, max: 4 }, { item: 'old_phone', w: 1 }, { item: 'duct_tape', w: 2 }, { item: 'bobby_pin', w: 2, min: 2, max: 4 }, { item: 'grenade_pipe', w: 1 }, { item: 'saltrush', w: 0.7 }, { item: 'deepbreath', w: 1 }, { item: 'armor_scrap_head', w: 0.6 }, { item: 'padded_underlayer', w: 0.4 }],
    caps: [3, 20],
  },
  {
    id: 'wreck_stash',
    rolls: [3, 5],
    entries: [{ item: 'circuit_board', w: 3 }, { item: 'fiber_cable', w: 1 }, { item: 'car_battery', w: 2 }, { item: 'glue_tube', w: 2 }, { item: 'salve', w: 2 }, { item: 'air_canister', w: 2 }, { item: 'alloy_fragment', w: 0.5 }, { item: 'ammo_harpoon', w: 3, min: 3, max: 6 }, { item: 'diver_hood', w: 0.6 }, { item: 'raw_fish', w: 2, min: 1, max: 2 }],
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
      { item: 'ammo_pipe', min: 24, max: 24 },
      { item: 'w_pipe_pistol', min: 1, max: 1 },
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
  {
    id: 'mast_safe',
    rolls: [2, 3],
    entries: [{ item: 'fiber_cable', w: 2 }, { item: 'c_alloy', w: 1 }, { item: 'grenade_emp', w: 2 }, { item: 'focus_tab', w: 2 }, { item: 'code_breaker', w: 1 }],
    guaranteed: [{ item: 'armor_rubber_chest', min: 1, max: 1 }],
    caps: [30, 60],
  },
  {
    id: 'industrial',
    rolls: [2, 4],
    entries: [{ item: 'gear_set', w: 4 }, { item: 'pipe_section', w: 4 }, { item: 'car_battery', w: 2 }, { item: 'glue_tube', w: 2 }, { item: 'cleaning_fluid', w: 3 }, { item: 'rope_coil', w: 3 }, { item: 'ammo_pipe', w: 4, min: 6, max: 14 }, { item: 'grenade_pipe', w: 1.5 }, { item: 'armor_scrap_chest', w: 0.5 }, { item: 'bobby_pin', w: 2, min: 1, max: 3 }],
    caps: [5, 25],
  },
  {
    id: 'konsortiet_cache',
    rolls: [2, 4],
    entries: [{ item: 'fiber_cable', w: 3 }, { item: 'circuit_board', w: 3 }, { item: 'alloy_fragment', w: 2 }, { item: 'grenade_emp', w: 2 }, { item: 'focus_tab', w: 2 }, { item: 'code_breaker', w: 1 }, { item: 'dead_corecell', w: 2 }, { item: 'antitox', w: 1 }, { item: 'clean_water', w: 2 }],
    caps: [25, 70],
  },
  {
    id: 'lab_cache',
    rolls: [3, 5],
    entries: [{ item: 'antitox', w: 3 }, { item: 'filter_pill', w: 3 }, { item: 'deepbreath', w: 3 }, { item: 'air_canister', w: 3 }, { item: 'chitin_paste', w: 2 }, { item: 'focus_tab', w: 1 }, { item: 'circuit_board', w: 2 }, { item: 'alloy_fragment', w: 1 }, { item: 'diver_hood', w: 0.6 }, { item: 'wetsuit', w: 0.4 }],
    caps: [20, 60],
  },
  {
    id: 'cult_offering',
    rolls: [2, 3],
    entries: [{ item: 'kelp_raw', w: 4, min: 2, max: 5 }, { item: 'kelp_stew', w: 2 }, { item: 'saltrush', w: 2 }, { item: 'ceramic_mug', w: 2 }, { item: 'toy_boat', w: 1 }, { item: 'old_phone', w: 1 }, { item: 'chitin_paste', w: 1 }],
    caps: [5, 40],
  },
  {
    id: 'storm_cache',
    rolls: [3, 6],
    entries: [{ item: 'alloy_fragment', w: 3 }, { item: 'fiber_cable', w: 3 }, { item: 'car_battery', w: 2 }, { item: 'grenade_emp', w: 2 }, { item: 'grenade_pipe', w: 2 }, { item: 'ammo_harpoon', w: 3, min: 4, max: 8 }, { item: 'ammo_pipe', w: 3, min: 10, max: 20 }, { item: 'saltrush', w: 2 }, { item: 'focus_tab', w: 1 }, { item: 'armor_scrap_chest', w: 1 }],
    caps: [40, 120],
  },
  { id: 'mudcrab', rolls: [1, 2], entries: [{ item: 'crab_meat_raw', w: 5 }, { item: 'crab_shell', w: 4 }] },
  {
    id: 'raider',
    rolls: [1, 3],
    entries: [...junkCommon.slice(0, 8), { item: 'ammo_pipe', w: 6, min: 3, max: 9 }, { item: 'salve', w: 1 }, { item: 'dirty_water', w: 2 }, { item: 'duct_tape', w: 2 }, { item: 'saltrush', w: 1 }, { item: 'grenade_pipe', w: 1 }, { item: 'raider_leathers', w: 0.5 }, { item: 'armor_scrap_chest', w: 0.4 }, { item: 'armor_scrap_arm', w: 0.6 }, { item: 'armor_scrap_leg', w: 0.6 }],
    caps: [2, 15],
  },
  { id: 'drone', rolls: [1, 2], entries: [{ item: 'drone_scrap', w: 6 }, { item: 'circuit_board', w: 2 }, { item: 'copper_wire', w: 3 }, { item: 'fiber_cable', w: 0.6 }] },
];
