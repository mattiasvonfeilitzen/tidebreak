/**
 * Item definitions. Text: i18n `items.<id>.name` / `items.<id>.desc`.
 * Junk weights/values are tuned so a full pack of junk ≈ 150–250 caps.
 */
import { COMPONENTS, type Component, type ItemDef } from './types';

export const ITEMS: ItemDef[] = [
  // ---------------------------------------------------------------- weapons (inventory representation)
  { id: 'w_pipe_pistol', category: 'weapon', weight: 2, value: 30, weapon: 'pipe_pistol', icon: '╤' },
  { id: 'w_harpoon_gun', category: 'weapon', weight: 5, value: 75, weapon: 'harpoon_gun', icon: '➶' },
  { id: 'w_boathook', category: 'weapon', weight: 3, value: 20, weapon: 'boathook', icon: '⚓' },

  // ---------------------------------------------------------------- ammo
  { id: 'ammo_pipe', category: 'ammo', weight: 0, value: 1, icon: '•' },
  { id: 'ammo_harpoon', category: 'ammo', weight: 0.2, value: 3, icon: '↟' },

  // ---------------------------------------------------------------- aid
  { id: 'salve', category: 'aid', weight: 0.1, value: 30, use: { heal: 35, healOverTime: 15, sound: 'inject' }, icon: '✚' },
  { id: 'filter_pill', category: 'aid', weight: 0.1, value: 25, use: { toxin: -40, sound: 'pill' }, icon: '◍' },
  { id: 'clean_water', category: 'aid', weight: 0.5, value: 12, use: { heal: 10, thirst: -40, toxin: -5, sound: 'drink' }, icon: '◌' },
  { id: 'dirty_water', category: 'aid', weight: 0.5, value: 4, use: { heal: 5, thirst: -30, toxin: 12, sound: 'drink' }, icon: '◌' },
  { id: 'kelp_bar', category: 'aid', weight: 0.2, value: 8, use: { heal: 12, hunger: -25, sound: 'eat' }, icon: '▭' },
  { id: 'crab_meat_raw', category: 'aid', weight: 0.5, value: 6, use: { heal: 8, hunger: -20, toxin: 10, sound: 'eat' }, icon: '◗' },
  { id: 'canned_fish', category: 'aid', weight: 0.5, value: 14, use: { heal: 18, hunger: -30, sound: 'eat' }, icon: '▤' },
  { id: 'air_canister', category: 'aid', weight: 1, value: 20, use: { oxygen: 1, sound: 'inject' }, icon: '◎' },

  // ---------------------------------------------------------------- misc / quest
  { id: 'ilse_toolkit', category: 'quest', weight: 2, value: 0, questItem: true, icon: '⚒' },
  { id: 'drone_core', category: 'quest', weight: 0.5, value: 0, questItem: true, icon: '◈' },
  { id: 'family_photo', category: 'misc', weight: 0, value: 0, icon: '▣' },

  // ---------------------------------------------------------------- junk
  { id: 'tin_can', category: 'junk', weight: 0.2, value: 1, components: { steel: 1 }, icon: '◘' },
  { id: 'rusty_wrench', category: 'junk', weight: 1.5, value: 6, components: { steel: 3 }, icon: '⚒' },
  { id: 'copper_wire', category: 'junk', weight: 0.3, value: 6, components: { copper: 2 }, icon: '∿' },
  { id: 'circuit_board', category: 'junk', weight: 0.4, value: 18, components: { circuitry: 1, copper: 1, plastic: 1 }, icon: '▦' },
  { id: 'duct_tape', category: 'junk', weight: 0.2, value: 10, components: { glue: 1, cloth: 1 }, icon: '◯' },
  { id: 'glue_tube', category: 'junk', weight: 0.2, value: 12, components: { glue: 2 }, icon: '▮' },
  { id: 'plastic_bottle', category: 'junk', weight: 0.2, value: 1, components: { plastic: 1 }, icon: '▯' },
  { id: 'rubber_boot', category: 'junk', weight: 0.8, value: 3, components: { rubber: 2 }, icon: '⌐' },
  { id: 'glass_jar', category: 'junk', weight: 0.4, value: 2, components: { glass: 2 }, icon: '◙' },
  { id: 'torn_sail', category: 'junk', weight: 0.6, value: 4, components: { cloth: 3 }, icon: '⛉' },
  { id: 'aluminium_can', category: 'junk', weight: 0.1, value: 1, components: { aluminium: 1 }, icon: '▫' },
  { id: 'aluminium_tray', category: 'junk', weight: 0.6, value: 5, components: { aluminium: 3 }, icon: '▭' },
  { id: 'car_battery', category: 'junk', weight: 6, value: 22, components: { battery: 3, steel: 1, chemicals: 1 }, icon: '▥' },
  { id: 'cleaning_fluid', category: 'junk', weight: 0.6, value: 8, components: { chemicals: 2, plastic: 1 }, icon: '⚗' },
  { id: 'driftwood', category: 'junk', weight: 1.2, value: 2, components: { wood: 3 }, icon: '═' },
  { id: 'fiber_cable', category: 'junk', weight: 0.5, value: 30, components: { fiberoptics: 1, plastic: 1 }, icon: '≈' },
  { id: 'drone_scrap', category: 'junk', weight: 1, value: 20, components: { aluminium: 2, circuitry: 1, battery: 1 }, icon: '⌬' },
  { id: 'crab_shell', category: 'junk', weight: 1.5, value: 6, components: { chemicals: 1, glue: 1 }, icon: '◓' },
  { id: 'pipe_section', category: 'junk', weight: 1.4, value: 4, components: { steel: 2 }, icon: '═' },
  { id: 'gear_set', category: 'junk', weight: 0.5, value: 9, components: { steel: 2, aluminium: 1 }, icon: '⚙' },
  { id: 'old_phone', category: 'junk', weight: 0.2, value: 14, components: { circuitry: 1, glass: 1, battery: 1 }, icon: '▯' },
  { id: 'rope_coil', category: 'junk', weight: 1, value: 5, components: { cloth: 2, rubber: 1 }, icon: '◎' },
  { id: 'alloy_fragment', category: 'junk', weight: 0.8, value: 45, components: { alloy: 1 }, icon: '◆' },
  { id: 'dead_corecell', category: 'junk', weight: 1, value: 40, components: { corecell: 1, battery: 1 }, icon: '⬢' },
  { id: 'toy_boat', category: 'junk', weight: 0.3, value: 3, components: { plastic: 1, wood: 1 }, icon: '⛵' },
  { id: 'ceramic_mug', category: 'junk', weight: 0.4, value: 2, components: { glass: 1 }, icon: '☕' },
];

/** Loose components (left over after scrapping, or bought). Id: c_<component>. */
const COMPONENT_VALUE: Record<Component, number> = {
  steel: 1, copper: 3, aluminium: 2, plastic: 1, rubber: 2, glass: 1, cloth: 1, glue: 5, circuitry: 10,
  fiberoptics: 20, battery: 5, chemicals: 3, alloy: 35, corecell: 40, wood: 1,
};
for (const c of COMPONENTS) ITEMS.push({ id: `c_${c}`, category: 'component', weight: c === 'corecell' || c === 'alloy' ? 0.5 : 0.1, value: COMPONENT_VALUE[c], componentOf: c, icon: '◇' });
