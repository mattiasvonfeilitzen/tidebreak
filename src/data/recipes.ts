/**
 * Crafting recipes per bench. Components are drawn from loose components
 * first, then junk is broken down automatically (see inventory.payComponents).
 * Mods are not recipes – they are listed in mods.ts and installed per item.
 */
import type { RecipeDef } from './types';

const armor = (set: string, perk: number | null, mats: Record<string, number>): RecipeDef[] =>
  (['head', 'chest', 'arm', 'leg'] as const).map((piece) => {
    const mul = piece === 'chest' ? 2 : piece === 'arm' ? 0.75 : 1;
    const cost: Record<string, number> = {};
    for (const [c, n] of Object.entries(mats)) cost[c] = Math.max(1, Math.round(n * mul));
    return { id: `r_armor_${set}_${piece}`, bench: 'armor', out: `armor_${set}_${piece}`, cost, perk: perk ? { id: 'armorer', rank: perk } : undefined, xp: 8 + (perk ?? 0) * 6 };
  });

export const RECIPES: RecipeDef[] = [
  // ------------------------------------------------------------ weapon bench
  { id: 'r_ammo_pipe', bench: 'weapon', out: 'ammo_pipe', count: 12, cost: { steel: 2, chemicals: 1 }, xp: 2 },
  { id: 'r_ammo_harpoon', bench: 'weapon', out: 'ammo_harpoon', count: 3, cost: { steel: 3 }, xp: 2 },
  { id: 'r_bobby_pin', bench: 'weapon', out: 'bobby_pin', count: 4, cost: { steel: 1 }, xp: 1 },
  { id: 'r_grenade_pipe', bench: 'weapon', out: 'grenade_pipe', cost: { steel: 2, chemicals: 2, glue: 1 }, xp: 6 },
  { id: 'r_pipe_pistol', bench: 'weapon', out: 'w_pipe_pistol', cost: { steel: 6, wood: 2, glue: 1, spring: 1 }, xp: 10 },
  { id: 'r_boathook', bench: 'weapon', out: 'w_boathook', cost: { steel: 5, wood: 3 }, xp: 8 },
  { id: 'r_harpoon_gun', bench: 'weapon', out: 'w_harpoon_gun', cost: { steel: 6, aluminium: 4, rubber: 3, glue: 2, spring: 2 }, perk: { id: 'gunsmith', rank: 1 }, xp: 20 },
  { id: 'r_ammo_rivet', bench: 'weapon', out: 'ammo_rivet', count: 10, cost: { steel: 2 }, xp: 2 },
  { id: 'r_ammo_rifle', bench: 'weapon', out: 'ammo_rifle', count: 6, cost: { steel: 1, copper: 1, chemicals: 1 }, xp: 3 },
  { id: 'r_ammo_shell', bench: 'weapon', out: 'ammo_shell', count: 6, cost: { steel: 1, plastic: 1, chemicals: 1 }, xp: 3 },
  { id: 'r_ammo_nail', bench: 'weapon', out: 'ammo_nail', count: 30, cost: { steel: 2 }, xp: 2 },
  { id: 'r_ammo_rocket', bench: 'weapon', out: 'ammo_rocket', cost: { steel: 3, chemicals: 3, circuitry: 1 }, perk: { id: 'gunsmith', rank: 2 }, xp: 8 },
  { id: 'r_knife', bench: 'weapon', out: 'w_knife', cost: { steel: 2, wood: 1 }, xp: 5 },
  { id: 'r_machete', bench: 'weapon', out: 'w_machete', cost: { steel: 4, wood: 1, cloth: 1 }, xp: 8 },
  { id: 'r_rivet_pistol', bench: 'weapon', out: 'w_rivet_pistol', cost: { steel: 6, aluminium: 2, copper: 2, rubber: 1, spring: 1, screws: 1 }, xp: 14 },
  { id: 'r_nail_gun', bench: 'weapon', out: 'w_nail_gun', cost: { steel: 5, aluminium: 3, rubber: 2, circuitry: 1, spring: 1, screws: 1 }, xp: 16 },
  { id: 'r_shotgun', bench: 'weapon', out: 'w_shotgun', cost: { steel: 8, wood: 4, glue: 2, spring: 1, screws: 2 }, perk: { id: 'gunsmith', rank: 1 }, xp: 20 },
  { id: 'r_hunting_rifle', bench: 'weapon', out: 'w_hunting_rifle', cost: { steel: 8, wood: 5, glue: 2, glass: 1, spring: 1, screws: 2 }, perk: { id: 'gunsmith', rank: 1 }, xp: 22 },
  { id: 'r_smg', bench: 'weapon', out: 'w_smg', cost: { steel: 10, aluminium: 4, glue: 2, spring: 2, screws: 2, gears: 1 }, perk: { id: 'gunsmith', rank: 2 }, xp: 28 },
  { id: 'r_power_fist', bench: 'weapon', out: 'w_power_fist', cost: { steel: 8, aluminium: 4, rubber: 3, glue: 2, gears: 2, oil: 1 }, perk: { id: 'gunsmith', rank: 2 }, xp: 28 },
  { id: 'r_mine_pressure', bench: 'weapon', out: 'mine_pressure', cost: { steel: 3, chemicals: 2, copper: 1, spring: 1 }, xp: 6 },
  { id: 'r_sea_bomb', bench: 'weapon', out: 'sea_bomb', cost: { steel: 4, chemicals: 3, rubber: 1, spring: 1 }, perk: { id: 'gunsmith', rank: 1 }, xp: 8 },

  // ------------------------------------------------------------ armor bench
  ...armor('scrap', null, { steel: 2, cloth: 1 }),
  ...armor('rubber', 1, { rubber: 3, cloth: 1, glue: 1 }),
  ...armor('plate', 2, { steel: 4, glue: 1, cloth: 1, screws: 1 }),
  { id: 'r_wetsuit', bench: 'armor', out: 'wetsuit', cost: { rubber: 6, cloth: 2, glue: 2 }, perk: { id: 'armorer', rank: 1 }, xp: 15 },
  { id: 'r_padded_underlayer', bench: 'armor', out: 'padded_underlayer', cost: { cloth: 5, glue: 1 }, xp: 8 },
  { id: 'r_diver_hood', bench: 'armor', out: 'diver_hood', cost: { rubber: 3, glass: 1 }, xp: 8 },

  // ------------------------------------------------------------ chemistry
  { id: 'r_grenade_toxin', bench: 'chem', out: 'grenade_toxin', cost: { chemicals: 2, plastic: 1 }, items: [{ id: 'dirty_water', count: 1 }], perk: { id: 'chemist', rank: 1 }, xp: 6 },
  { id: 'r_salve', bench: 'chem', out: 'salve', cost: { cloth: 1, chemicals: 1 }, items: [{ id: 'kelp_raw', count: 1 }], xp: 4 },
  { id: 'r_filter_pill', bench: 'chem', out: 'filter_pill', count: 2, cost: { chemicals: 2, glass: 1 }, perk: { id: 'chemist', rank: 1 }, xp: 6 },
  { id: 'r_saltrush', bench: 'chem', out: 'saltrush', cost: { chemicals: 2, plastic: 1 }, items: [{ id: 'crab_shell', count: 1 }], perk: { id: 'chemist', rank: 1 }, xp: 8 },
  { id: 'r_deepbreath', bench: 'chem', out: 'deepbreath', cost: { chemicals: 1, plastic: 1 }, items: [{ id: 'kelp_raw', count: 2 }], xp: 6 },
  { id: 'r_chitin_paste', bench: 'chem', out: 'chitin_paste', cost: { glue: 1 }, items: [{ id: 'crab_shell', count: 2 }], xp: 6 },
  { id: 'r_focus_tab', bench: 'chem', out: 'focus_tab', cost: { chemicals: 2, glass: 1 }, perk: { id: 'chemist', rank: 2 }, xp: 10 },
  { id: 'r_antitox', bench: 'chem', out: 'antitox', cost: { chemicals: 3, glass: 1 }, items: [{ id: 'filter_pill', count: 1 }], perk: { id: 'chemist', rank: 2 }, xp: 12 },

  // ------------------------------------------------------------ kitchen
  { id: 'r_boil_water', bench: 'kitchen', out: 'clean_water', cost: { wood: 1 }, items: [{ id: 'dirty_water', count: 1 }], xp: 2 },
  { id: 'r_crab_cooked', bench: 'kitchen', out: 'crab_cooked', cost: { wood: 1 }, items: [{ id: 'crab_meat_raw', count: 1 }], xp: 3 },
  { id: 'r_grilled_fish', bench: 'kitchen', out: 'grilled_fish', cost: { wood: 1 }, items: [{ id: 'raw_fish', count: 1 }], xp: 3 },
  { id: 'r_kelp_bar', bench: 'kitchen', out: 'kelp_bar', cost: {}, items: [{ id: 'kelp_raw', count: 3 }], xp: 2 },
  { id: 'r_kelp_stew', bench: 'kitchen', out: 'kelp_stew', cost: { wood: 1 }, items: [{ id: 'kelp_raw', count: 2 }, { id: 'potato', count: 1 }, { id: 'clean_water', count: 1 }], xp: 6 },

  // ------------------------------------------------------------ electronics
  { id: 'r_air_canister', bench: 'electronics', out: 'air_canister', cost: { aluminium: 2, rubber: 1 }, xp: 4 },
  { id: 'r_grenade_emp', bench: 'electronics', out: 'grenade_emp', cost: { circuitry: 1, battery: 2, copper: 2 }, perk: { id: 'electrician', rank: 1 }, xp: 10 },
  { id: 'r_ammo_cell', bench: 'electronics', out: 'ammo_cell', count: 5, cost: { battery: 1, copper: 1 }, perk: { id: 'electrician', rank: 1 }, xp: 4 },
  { id: 'r_orca_mod_armor', bench: 'electronics', out: 'orca_mod_armor', cost: { steel: 6, aluminium: 4, rubber: 2 }, xp: 15 },
  { id: 'r_orca_mod_arc', bench: 'electronics', out: 'orca_mod_arc', cost: { copper: 5, battery: 3, circuitry: 2 }, perk: { id: 'electrician', rank: 1 }, xp: 20 },
  { id: 'r_orca_mod_sonar', bench: 'electronics', out: 'orca_mod_sonar', cost: { circuitry: 2, plastic: 2, battery: 1 }, xp: 18 },
  { id: 'r_sonar_pulse', bench: 'electronics', out: 'sonar_pulse', cost: { circuitry: 1, battery: 1, plastic: 1 }, xp: 6 },
  { id: 'r_shock_baton', bench: 'electronics', out: 'w_shock_baton', cost: { steel: 3, copper: 4, battery: 2, rubber: 2, screws: 1 }, perk: { id: 'electrician', rank: 1 }, xp: 18 },
  { id: 'r_arc_cannon', bench: 'electronics', out: 'w_arc_cannon', cost: { steel: 8, copper: 8, battery: 4, circuitry: 3, fiberoptics: 2, screws: 2 }, perk: { id: 'electrician', rank: 2 }, xp: 40 },
  { id: 'r_code_breaker', bench: 'electronics', out: 'code_breaker', cost: { circuitry: 2, fiberoptics: 1, battery: 1, screws: 1 }, perk: { id: 'hacker', rank: 1 }, xp: 15 },
];
