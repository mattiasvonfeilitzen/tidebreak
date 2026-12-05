/**
 * What lies around loose in each kind of place. World dressing
 * (world/clutter.ts) picks from these pools when it puts items on tables,
 * shelves, floors and roofs. Weights are relative within a pool.
 */
export type LootTheme =
  | 'kitchen'
  | 'office'
  | 'workshop'
  | 'bathroom'
  | 'bedroom'
  | 'living'
  | 'store'
  | 'street'
  | 'roof'
  | 'camp'
  | 'lab'
  | 'dock'
  | 'cult'
  | 'industrial'
  | 'clinic';

export interface WorldLootEntry {
  item: string;
  w: number;
  min?: number;
  max?: number;
}

export const WORLD_LOOT: Record<LootTheme, WorldLootEntry[]> = {
  kitchen: [
    { item: 'tin_can', w: 6 }, { item: 'kettle', w: 2 }, { item: 'cooking_pot', w: 2 }, { item: 'frying_pan', w: 2 }, { item: 'cutlery', w: 4 },
    { item: 'toaster', w: 1.5 }, { item: 'hot_plate', w: 1 }, { item: 'dinner_plate', w: 4 }, { item: 'teapot', w: 1.5 }, { item: 'ceramic_mug', w: 4 },
    { item: 'glass_jar', w: 3 }, { item: 'wine_bottle', w: 2 }, { item: 'soda_bottle', w: 3 }, { item: 'cooking_oil', w: 1.5 }, { item: 'aluminium_tray', w: 2 },
    { item: 'canned_beans', w: 1.2 }, { item: 'instant_noodles', w: 1.2 }, { item: 'canned_fish', w: 1 }, { item: 'salt_cola', w: 0.6 }, { item: 'cleaning_fluid', w: 1 },
  ],
  office: [
    { item: 'desk_phone', w: 2 }, { item: 'keyboard', w: 2.5 }, { item: 'desk_lamp', w: 2 }, { item: 'ceramic_mug', w: 4 }, { item: 'typewriter', w: 0.6 },
    { item: 'paperback', w: 3 }, { item: 'picture_frame', w: 2 }, { item: 'alarm_clock', w: 1 }, { item: 'globe', w: 0.6 }, { item: 'old_phone', w: 1 },
    { item: 'circuit_board', w: 0.6 }, { item: 'headphones', w: 1 }, { item: 'ashtray', w: 1.5 }, { item: 'cigarettes', w: 1 }, { item: 'desk_fan', w: 1 },
    { item: 'game_cartridge', w: 0.8 }, { item: 'light_bulb', w: 1 }, { item: 'glue_tube', w: 0.6 }, { item: 'duct_tape', w: 0.6 },
  ],
  workshop: [
    { item: 'rusty_wrench', w: 3 }, { item: 'screwdriver', w: 3 }, { item: 'claw_hammer', w: 2.5 }, { item: 'pliers', w: 2 }, { item: 'hand_drill', w: 1 },
    { item: 'screw_box', w: 2 }, { item: 'coil_spring', w: 1.5 }, { item: 'gear_set', w: 2 }, { item: 'oil_can', w: 2 }, { item: 'motor_oil', w: 1 },
    { item: 'paint_can', w: 2 }, { item: 'nail_jar', w: 2 }, { item: 'copper_wire', w: 2 }, { item: 'duct_tape', w: 1.5 }, { item: 'glue_tube', w: 1 },
    { item: 'spark_plug', w: 1.5 }, { item: 'fan_motor', w: 0.8 }, { item: 'car_battery', w: 0.6 }, { item: 'tool_belt', w: 0.6 }, { item: 'extinguisher', w: 0.5 },
    { item: 'antifreeze', w: 1 }, { item: 'padlock', w: 1 },
  ],
  bathroom: [
    { item: 'pill_bottle', w: 4 }, { item: 'perfume_bottle', w: 2 }, { item: 'hairdryer', w: 1.5 }, { item: 'cleaning_fluid', w: 3 }, { item: 'glass_jar', w: 2 },
    { item: 'plastic_bottle', w: 3 }, { item: 'baby_bottle', w: 1 }, { item: 'filter_pill', w: 0.3 }, { item: 'salve', w: 0.2 },
  ],
  bedroom: [
    { item: 'teddy_bear', w: 2 }, { item: 'paperback', w: 3 }, { item: 'alarm_clock', w: 2 }, { item: 'picture_frame', w: 2.5 }, { item: 'pocket_watch', w: 0.4 },
    { item: 'perfume_bottle', w: 1 }, { item: 'harmonica', w: 0.8 }, { item: 'headphones', w: 1 }, { item: 'sewing_kit', w: 1 }, { item: 'cigarettes', w: 1 },
    { item: 'dice_pair', w: 1 }, { item: 'game_cartridge', w: 1 }, { item: 'flashlight', w: 0.8 }, { item: 'toy_boat', w: 1 }, { item: 'bobby_pin', w: 1.5, min: 1, max: 3 },
  ],
  living: [
    { item: 'radio_set', w: 1 }, { item: 'wall_clock', w: 1 }, { item: 'flower_vase', w: 2.5 }, { item: 'picture_frame', w: 2 }, { item: 'paperback', w: 3 },
    { item: 'chess_set', w: 0.8 }, { item: 'ashtray', w: 2 }, { item: 'ceramic_mug', w: 3 }, { item: 'wine_bottle', w: 2 }, { item: 'teapot', w: 1 },
    { item: 'light_bulb', w: 1 }, { item: 'camera', w: 0.6 }, { item: 'dice_pair', w: 1 }, { item: 'teddy_bear', w: 1 }, { item: 'desk_lamp', w: 1.5 },
  ],
  store: [
    { item: 'canned_beans', w: 2 }, { item: 'instant_noodles', w: 2 }, { item: 'salt_cola', w: 1.5 }, { item: 'canned_fish', w: 1.5 }, { item: 'soda_bottle', w: 3 },
    { item: 'plastic_bottle', w: 3 }, { item: 'tin_can', w: 3 }, { item: 'cigarettes', w: 1.5 }, { item: 'light_bulb', w: 2 }, { item: 'cleaning_fluid', w: 2 },
    { item: 'duct_tape', w: 1 }, { item: 'flashlight', w: 1 }, { item: 'game_cartridge', w: 1 }, { item: 'antifreeze', w: 1 },
  ],
  street: [
    { item: 'tin_can', w: 4 }, { item: 'aluminium_can', w: 4 }, { item: 'plastic_bottle', w: 4 }, { item: 'soda_bottle', w: 2 }, { item: 'rubber_boot', w: 2 },
    { item: 'inner_tube', w: 1 }, { item: 'pipe_section', w: 2 }, { item: 'spark_plug', w: 1 }, { item: 'glass_jar', w: 1.5 }, { item: 'cigarettes', w: 0.6 },
    { item: 'padlock', w: 0.8 }, { item: 'car_battery', w: 0.4 },
  ],
  roof: [
    { item: 'tin_can', w: 4 }, { item: 'plastic_bottle', w: 4 }, { item: 'aluminium_can', w: 3 }, { item: 'rope_coil', w: 2 }, { item: 'pipe_section', w: 2 },
    { item: 'copper_wire', w: 1.5 }, { item: 'light_bulb', w: 1 }, { item: 'solar_cell', w: 0.5 }, { item: 'rusty_wrench', w: 1 }, { item: 'paint_can', w: 1 },
    { item: 'torn_sail', w: 1.5 }, { item: 'driftwood', w: 2 }, { item: 'oil_lantern', w: 0.6 }, { item: 'tin_cup', w: 1.5 }, { item: 'dirty_water', w: 1 },
  ],
  camp: [
    { item: 'tin_cup', w: 3 }, { item: 'cooking_pot', w: 2 }, { item: 'oil_lantern', w: 1.5 }, { item: 'canned_fish', w: 1.5 }, { item: 'dirty_water', w: 2 },
    { item: 'clean_water', w: 0.8 }, { item: 'kelp_bar', w: 1 }, { item: 'rope_coil', w: 2 }, { item: 'driftwood', w: 3 }, { item: 'harmonica', w: 0.6 },
    { item: 'cigarettes', w: 1 }, { item: 'paperback', w: 1 }, { item: 'flashlight', w: 0.6 }, { item: 'ammo_pipe', w: 1, min: 3, max: 8 }, { item: 'duct_tape', w: 1 },
  ],
  lab: [
    { item: 'glass_jar', w: 3 }, { item: 'cleaning_fluid', w: 3 }, { item: 'circuit_board', w: 2 }, { item: 'vacuum_tube', w: 2 }, { item: 'fiber_cable', w: 0.6 },
    { item: 'pill_bottle', w: 2 }, { item: 'keyboard', w: 1.5 }, { item: 'gas_mask', w: 1 }, { item: 'antifreeze', w: 1 }, { item: 'filter_pill', w: 0.4 },
    { item: 'solar_cell', w: 0.6 }, { item: 'old_phone', w: 1 },
  ],
  dock: [
    { item: 'rope_coil', w: 4 }, { item: 'buoy_float', w: 3 }, { item: 'life_vest', w: 2 }, { item: 'fishing_reel', w: 1.5 }, { item: 'pulley_block', w: 1.5 },
    { item: 'oil_can', w: 1.5 }, { item: 'inner_tube', w: 1.5 }, { item: 'torn_sail', w: 2 }, { item: 'driftwood', w: 3 }, { item: 'raw_fish', w: 1 },
    { item: 'ship_bell', w: 0.2 }, { item: 'binoculars', w: 0.4 }, { item: 'oil_lantern', w: 1 }, { item: 'ammo_harpoon', w: 0.6, min: 1, max: 3 },
  ],
  cult: [
    { item: 'conch_shell', w: 4 }, { item: 'kelp_raw', w: 3 }, { item: 'ceramic_mug', w: 2 }, { item: 'oil_lantern', w: 1.5 }, { item: 'teapot', w: 1 },
    { item: 'flower_vase', w: 1.5 }, { item: 'paperback', w: 1 }, { item: 'toy_boat', w: 1 }, { item: 'pocket_watch', w: 0.3 }, { item: 'saltrush', w: 0.3 },
  ],
  industrial: [
    { item: 'pipe_section', w: 4 }, { item: 'gear_set', w: 3 }, { item: 'screw_box', w: 2 }, { item: 'coil_spring', w: 2 }, { item: 'motor_oil', w: 1.5 },
    { item: 'oil_can', w: 2 }, { item: 'fan_motor', w: 1 }, { item: 'extinguisher', w: 1 }, { item: 'car_battery', w: 0.6 }, { item: 'copper_wire', w: 2 },
    { item: 'rusty_wrench', w: 2 }, { item: 'gas_mask', w: 0.6 }, { item: 'paint_can', w: 1.5 }, { item: 'nail_jar', w: 1.5 },
  ],
  clinic: [
    { item: 'pill_bottle', w: 4 }, { item: 'glass_jar', w: 2 }, { item: 'cleaning_fluid', w: 2 }, { item: 'salve', w: 0.6 }, { item: 'filter_pill', w: 0.8 },
    { item: 'antitox', w: 0.15 }, { item: 'sewing_kit', w: 1.5 }, { item: 'baby_bottle', w: 1 }, { item: 'gas_mask', w: 0.5 }, { item: 'clean_water', w: 1 },
  ],
};

/** Deterministic weighted pick from a pool; `r` and `r2` are uniform [0, 1). */
export function pickWorldLoot(theme: LootTheme, r: number, r2 = 0.5): { item: string; count: number } {
  const pool = WORLD_LOOT[theme];
  let total = 0;
  for (const e of pool) total += e.w;
  let x = r * total;
  for (const e of pool) {
    x -= e.w;
    if (x <= 0) return { item: e.item, count: e.min ? e.min + Math.floor(r2 * ((e.max ?? e.min) - e.min + 1)) : 1 };
  }
  const last = pool[pool.length - 1]!;
  return { item: last.item, count: 1 };
}
