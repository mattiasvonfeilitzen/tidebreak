/** Merchants. Prices depend on Karisma and Förhandlare (see game/trade.ts). */
import type { VendorDef } from './types';

export const VENDORS: VendorDef[] = [
  {
    id: 'bosse',
    caps: 250,
    restockHours: 48,
    buys: ['weapon', 'apparel', 'aid', 'junk', 'ammo', 'component', 'thrown', 'misc'],
    stock: [
      { item: 'ammo_pipe', min: 20, max: 50 },
      { item: 'ammo_harpoon', min: 4, max: 10 },
      { item: 'salve', min: 2, max: 4 },
      { item: 'filter_pill', min: 1, max: 3 },
      { item: 'clean_water', min: 3, max: 6 },
      { item: 'canned_fish', min: 1, max: 3 },
      { item: 'air_canister', min: 1, max: 3 },
      { item: 'bobby_pin', min: 4, max: 10 },
      { item: 'grenade_pipe', min: 0, max: 2 },
      { item: 'c_glue', min: 2, max: 6 },
      { item: 'c_circuitry', min: 1, max: 3, chance: 0.7 },
      { item: 'c_fiberoptics', min: 1, max: 1, chance: 0.3 },
      { item: 'c_alloy', min: 1, max: 1, chance: 0.2 },
      { item: 'wetsuit', min: 1, max: 1, chance: 0.5 },
      { item: 'armor_scrap_chest', min: 1, max: 1, chance: 0.6 },
      { item: 'armor_rubber_head', min: 1, max: 1, chance: 0.4 },
      { item: 'flottan_coat', min: 1, max: 1, chance: 0.35 },
      { item: 'w_boathook', min: 0, max: 1 },
      { item: 'kelp_raw', min: 3, max: 8 },
      { item: 'potato', min: 1, max: 4 },
      { item: 'saltrush', min: 0, max: 2 },
    ],
  },
];
