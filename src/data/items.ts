/**
 * Item definitions. Text: i18n `items.<id>.name` / `items.<id>.desc`.
 * Junk weights/values are tuned so a full pack of junk ≈ 150–250 caps.
 */
import { COMPONENTS, type Component, type ItemDef } from './types';
import { MAGAZINES } from './magazines';

export const ITEMS: ItemDef[] = [
  // ---------------------------------------------------------------- weapons (inventory representation)
  { id: 'w_pipe_pistol', category: 'weapon', weight: 2, value: 30, weapon: 'pipe_pistol', icon: '╤' },
  { id: 'w_harpoon_gun', category: 'weapon', weight: 5, value: 75, weapon: 'harpoon_gun', icon: '➶' },
  { id: 'w_boathook', category: 'weapon', weight: 3, value: 20, weapon: 'boathook', icon: '⚓' },
  { id: 'w_rivet_pistol', category: 'weapon', weight: 2.5, value: 55, weapon: 'rivet_pistol', icon: '╤' },
  { id: 'w_plasma_pistol', category: 'weapon', weight: 2, value: 160, weapon: 'plasma_pistol', icon: '⌐' },
  { id: 'w_hunting_rifle', category: 'weapon', weight: 6, value: 110, weapon: 'hunting_rifle', icon: '═' },
  { id: 'w_shotgun', category: 'weapon', weight: 5, value: 90, weapon: 'shotgun', icon: '═' },
  { id: 'w_smg', category: 'weapon', weight: 4, value: 120, weapon: 'smg', icon: '╦' },
  { id: 'w_battle_rifle', category: 'weapon', weight: 8, value: 190, weapon: 'battle_rifle', icon: '╦' },
  { id: 'w_nail_gun', category: 'weapon', weight: 4, value: 70, weapon: 'nail_gun', icon: '╤' },
  { id: 'w_laser_rifle', category: 'weapon', weight: 6, value: 230, weapon: 'laser_rifle', icon: '≡' },
  { id: 'w_arc_cannon', category: 'weapon', weight: 11, value: 280, weapon: 'arc_cannon', icon: '≋' },
  { id: 'w_rocket_launcher', category: 'weapon', weight: 14, value: 320, weapon: 'rocket_launcher', icon: '▬' },
  { id: 'w_knife', category: 'weapon', weight: 0.5, value: 15, weapon: 'knife', icon: '†' },
  { id: 'w_machete', category: 'weapon', weight: 2, value: 35, weapon: 'machete', icon: '†' },
  { id: 'w_power_fist', category: 'weapon', weight: 4, value: 140, weapon: 'power_fist', icon: '✊' },
  { id: 'w_shock_baton', category: 'weapon', weight: 2, value: 95, weapon: 'shock_baton', icon: 'ϟ' },
  // unique named weapons
  { id: 'w_u_sista_ordet', category: 'weapon', weight: 6, value: 450, weapon: 'u_sista_ordet', icon: '═' },
  { id: 'w_u_gamla_bettan', category: 'weapon', weight: 5, value: 380, weapon: 'u_gamla_bettan', icon: '═' },
  { id: 'w_u_fyrljuset', category: 'weapon', weight: 6, value: 520, weapon: 'u_fyrljuset', icon: '≡' },
  { id: 'w_u_kaptenens_krok', category: 'weapon', weight: 3, value: 300, weapon: 'u_kaptenens_krok', icon: '⚓' },
  { id: 'w_u_leviatans_tand', category: 'weapon', weight: 5, value: 600, weapon: 'u_leviatans_tand', icon: '➶' },
  { id: 'w_u_saltkyssen', category: 'weapon', weight: 0.5, value: 260, weapon: 'u_saltkyssen', icon: '†' },
  { id: 'w_u_tyst_vatten', category: 'weapon', weight: 4, value: 420, weapon: 'u_tyst_vatten', icon: '╦' },

  // ---------------------------------------------------------------- ammo
  { id: 'ammo_pipe', category: 'ammo', weight: 0, value: 1, icon: '•' },
  { id: 'ammo_harpoon', category: 'ammo', weight: 0.2, value: 3, icon: '↟' },
  { id: 'ammo_rivet', category: 'ammo', weight: 0.05, value: 2, icon: '•' },
  { id: 'ammo_rifle', category: 'ammo', weight: 0.05, value: 4, icon: '‣' },
  { id: 'ammo_shell', category: 'ammo', weight: 0.08, value: 3, icon: '▪' },
  { id: 'ammo_nail', category: 'ammo', weight: 0.01, value: 0.5, icon: '·' },
  { id: 'ammo_cell', category: 'ammo', weight: 0.1, value: 5, icon: '▮' },
  { id: 'ammo_rocket', category: 'ammo', weight: 2, value: 40, icon: '▲' },

  // ---------------------------------------------------------------- aid
  { id: 'salve', category: 'aid', weight: 0.1, value: 30, use: { heal: 35, healOverTime: 15, sound: 'inject' }, icon: '✚' },
  { id: 'filter_pill', category: 'aid', weight: 0.1, value: 25, use: { toxin: -40, sound: 'pill' }, icon: '◍' },
  { id: 'clean_water', category: 'aid', weight: 0.5, value: 12, use: { heal: 10, thirst: -40, toxin: -5, sound: 'drink' }, icon: '◌' },
  { id: 'dirty_water', category: 'aid', weight: 0.5, value: 4, use: { heal: 5, thirst: -30, toxin: 12, sound: 'drink' }, icon: '◌' },
  { id: 'kelp_bar', category: 'aid', weight: 0.2, value: 8, use: { heal: 12, hunger: -25, sound: 'eat' }, icon: '▭' },
  { id: 'crab_meat_raw', category: 'aid', weight: 0.5, value: 6, use: { heal: 8, hunger: -20, toxin: 10, sound: 'eat' }, icon: '◗' },
  { id: 'canned_fish', category: 'aid', weight: 0.5, value: 14, use: { heal: 18, hunger: -30, sound: 'eat' }, icon: '▤' },
  { id: 'air_canister', category: 'aid', weight: 1, value: 20, use: { oxygen: 1, sound: 'inject' }, icon: '◎' },

  { id: 'raw_fish', category: 'aid', weight: 0.4, value: 4, use: { heal: 8, hunger: -20, toxin: 6, sound: 'eat' }, icon: '◗' },
  { id: 'grilled_fish', category: 'aid', weight: 0.4, value: 14, use: { heal: 25, hunger: -35, sound: 'eat' }, icon: '◗' },
  { id: 'crab_cooked', category: 'aid', weight: 0.5, value: 12, use: { heal: 22, hunger: -30, sound: 'eat' }, icon: '◗' },
  { id: 'kelp_raw', category: 'aid', weight: 0.2, value: 2, use: { heal: 4, hunger: -10, toxin: 3, sound: 'eat' }, icon: '≋' },
  { id: 'kelp_stew', category: 'aid', weight: 0.6, value: 24, use: { heal: 35, hunger: -50, buff: 'fed', sound: 'eat' }, icon: '◒' },
  { id: 'potato', category: 'aid', weight: 0.3, value: 3, use: { heal: 6, hunger: -15, sound: 'eat' }, icon: '●' },
  // chems
  { id: 'saltrush', category: 'aid', weight: 0.1, value: 40, use: { toxin: 4, buff: 'rush', sound: 'inject' }, icon: '✱' },
  { id: 'deepbreath', category: 'aid', weight: 0.1, value: 35, use: { buff: 'deepbreath', sound: 'pill' }, icon: '○' },
  { id: 'focus_tab', category: 'aid', weight: 0.1, value: 30, use: { focus: 50, sound: 'pill' }, icon: '◉' },
  { id: 'chitin_paste', category: 'aid', weight: 0.2, value: 30, use: { buff: 'chitin', sound: 'eat' }, icon: '◓' },
  { id: 'antitox', category: 'aid', weight: 0.1, value: 70, use: { toxin: -100, sound: 'inject' }, icon: '✚' },

  // ---------------------------------------------------------------- thrown
  { id: 'grenade_pipe', category: 'thrown', weight: 0.5, value: 25, thrown: { damage: 70, type: 'ballistic', radius: 4.5, fuse: 2.2, effect: 'frag' }, icon: '◍' },
  { id: 'grenade_emp', category: 'thrown', weight: 0.5, value: 45, thrown: { damage: 55, type: 'electric', radius: 6, fuse: 1.6, effect: 'emp' }, icon: '◈' },
  { id: 'grenade_toxin', category: 'thrown', weight: 0.5, value: 40, thrown: { damage: 30, type: 'toxin', radius: 5, fuse: 1.8, effect: 'toxin' }, icon: '◍' },
  { id: 'mine_pressure', category: 'thrown', weight: 1, value: 50, thrown: { damage: 95, type: 'ballistic', radius: 4, fuse: 600, effect: 'mine' }, icon: '◇' },
  { id: 'sea_bomb', category: 'thrown', weight: 1.5, value: 60, thrown: { damage: 140, type: 'ballistic', radius: 6, fuse: 14, effect: 'seabomb' }, icon: '◆' },
  { id: 'orca_mod_armor', category: 'misc', weight: 2, value: 120, icon: '⬡' },
  { id: 'orca_mod_arc', category: 'misc', weight: 1.5, value: 150, icon: 'ϟ' },
  { id: 'orca_mod_sonar', category: 'misc', weight: 1, value: 130, icon: '◉' },
  { id: 'sonar_pulse', category: 'thrown', weight: 0.4, value: 35, thrown: { damage: 0, type: 'ballistic', radius: 60, fuse: 0, effect: 'sonar' }, icon: '◎' },

  // ---------------------------------------------------------------- apparel: under-layer & outfits
  { id: 'wetsuit', category: 'apparel', weight: 1.5, value: 45, apparel: { slot: 'under', dr: { ballistic: 2, toxin: 8, electric: 4 }, stats: { swimSpeed: 0.05 } }, icon: '♙' },
  { id: 'padded_underlayer', category: 'apparel', weight: 1, value: 25, apparel: { slot: 'under', dr: { ballistic: 4, energy: 4 } }, icon: '♙' },
  { id: 'salvager_overalls', category: 'apparel', weight: 2, value: 30, apparel: { slot: 'outfit', dr: { ballistic: 4, toxin: 2 }, stats: { carry: 10 } }, icon: '♜' },
  { id: 'flottan_coat', category: 'apparel', weight: 2, value: 60, apparel: { slot: 'outfit', dr: { ballistic: 3, energy: 3 }, stats: { 'attr.cha': 1 } }, icon: '♜' },
  { id: 'raider_leathers', category: 'apparel', weight: 3, value: 40, apparel: { slot: 'outfit', dr: { ballistic: 7, energy: 2 } }, icon: '♜' },
  { id: 'diver_hood', category: 'apparel', weight: 0.5, value: 20, apparel: { slot: 'head', dr: { ballistic: 1, toxin: 4 }, stats: { oxygen: 10 } }, icon: '◠' },

  { id: 'ilse_toolkit', category: 'quest', weight: 2, value: 0, questItem: true, icon: '⚒' },
  { id: 'drone_core', category: 'quest', weight: 0.5, value: 0, questItem: true, icon: '◈' },
  { id: 'family_photo', category: 'misc', weight: 0, value: 0, icon: '▣' },
  { id: 'bobby_pin', category: 'misc', weight: 0, value: 2, icon: '⌇' },
  { id: 'code_breaker', category: 'misc', weight: 0.3, value: 60, icon: '⌨' },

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
  { id: 'gear_set', category: 'junk', weight: 0.5, value: 10, components: { gears: 2, steel: 1 }, icon: '⚙' },
  { id: 'old_phone', category: 'junk', weight: 0.2, value: 16, components: { circuitry: 1, glass: 1, battery: 1, screws: 1 }, icon: '▯' },
  { id: 'rope_coil', category: 'junk', weight: 1, value: 5, components: { cloth: 2, rubber: 1 }, icon: '◎' },
  { id: 'alloy_fragment', category: 'junk', weight: 0.8, value: 45, components: { alloy: 1 }, icon: '◆' },
  { id: 'dead_corecell', category: 'junk', weight: 1, value: 40, components: { corecell: 1, battery: 1 }, icon: '⬢' },
  { id: 'toy_boat', category: 'junk', weight: 0.3, value: 3, components: { plastic: 1, wood: 1 }, icon: '⛵' },
  { id: 'ceramic_mug', category: 'junk', weight: 0.4, value: 2, components: { ceramic: 1 }, icon: '☕' },
  // ---------------------------------------------------------------- junk: the drowned city's households, shops and workshops (phase 9)
  { id: 'kettle', category: 'junk', weight: 1, value: 6, components: { steel: 2, aluminium: 1 }, icon: '◒' },
  { id: 'cooking_pot', category: 'junk', weight: 1.2, value: 6, components: { aluminium: 3 }, icon: '◡' },
  { id: 'frying_pan', category: 'junk', weight: 1.4, value: 5, components: { steel: 3 }, icon: '◍' },
  { id: 'cutlery', category: 'junk', weight: 0.3, value: 3, components: { steel: 1, aluminium: 1 }, icon: '⑂' },
  { id: 'toaster', category: 'junk', weight: 1.5, value: 11, components: { steel: 2, copper: 1, spring: 1, screws: 1 }, icon: '▤' },
  { id: 'hot_plate', category: 'junk', weight: 2, value: 12, components: { steel: 2, copper: 2, ceramic: 1 }, icon: '▭' },
  { id: 'desk_fan', category: 'junk', weight: 1.5, value: 14, components: { gears: 1, copper: 1, screws: 1, plastic: 1, steel: 1 }, icon: '✣' },
  { id: 'alarm_clock', category: 'junk', weight: 0.5, value: 11, components: { gears: 1, spring: 1, glass: 1, steel: 1 }, icon: '◷' },
  { id: 'desk_lamp', category: 'junk', weight: 1, value: 9, components: { copper: 1, glass: 1, steel: 1, screws: 1 }, icon: '⌒' },
  { id: 'light_bulb', category: 'junk', weight: 0.1, value: 4, components: { glass: 1, copper: 1 }, icon: '◌' },
  { id: 'dinner_plate', category: 'junk', weight: 0.4, value: 2, components: { ceramic: 2 }, icon: '○' },
  { id: 'teapot', category: 'junk', weight: 0.8, value: 5, components: { ceramic: 3 }, icon: '◓' },
  { id: 'flower_vase', category: 'junk', weight: 1, value: 4, components: { ceramic: 3 }, icon: '⚱' },
  { id: 'ashtray', category: 'junk', weight: 0.4, value: 2, components: { glass: 2 }, icon: '◎' },
  { id: 'wine_bottle', category: 'junk', weight: 0.5, value: 2, components: { glass: 2 }, icon: '▯' },
  { id: 'soda_bottle', category: 'junk', weight: 0.3, value: 1, components: { glass: 1 }, icon: '▯' },
  { id: 'picture_frame', category: 'junk', weight: 0.5, value: 4, components: { wood: 1, glass: 1 }, icon: '▣' },
  { id: 'teddy_bear', category: 'junk', weight: 0.4, value: 3, components: { cloth: 2 }, icon: '☻' },
  { id: 'paperback', category: 'junk', weight: 0.4, value: 2, components: { cloth: 1 }, icon: '▤' },
  { id: 'hairdryer', category: 'junk', weight: 0.8, value: 9, components: { plastic: 2, copper: 1, screws: 1 }, icon: '⌐' },
  { id: 'perfume_bottle', category: 'junk', weight: 0.2, value: 7, components: { glass: 1, chemicals: 1 }, icon: '⚱' },
  { id: 'pill_bottle', category: 'junk', weight: 0.1, value: 2, components: { plastic: 1 }, icon: '▮' },
  { id: 'antifreeze', category: 'junk', weight: 1, value: 11, components: { chemicals: 3, plastic: 1 }, icon: '⚗' },
  { id: 'paint_can', category: 'junk', weight: 1.2, value: 7, components: { steel: 1, chemicals: 2 }, icon: '◙' },
  { id: 'oil_can', category: 'junk', weight: 0.8, value: 10, components: { oil: 2, steel: 1 }, icon: '◘' },
  { id: 'motor_oil', category: 'junk', weight: 1.2, value: 14, components: { oil: 3, plastic: 1 }, icon: '▥' },
  { id: 'cooking_oil', category: 'junk', weight: 0.6, value: 8, components: { oil: 2, glass: 1 }, icon: '▯' },
  { id: 'screwdriver', category: 'junk', weight: 0.3, value: 5, components: { steel: 1, plastic: 1 }, icon: '/' },
  { id: 'claw_hammer', category: 'junk', weight: 1, value: 6, components: { steel: 2, wood: 1 }, icon: '⚒' },
  { id: 'pliers', category: 'junk', weight: 0.4, value: 7, components: { steel: 2, spring: 1 }, icon: '✂' },
  { id: 'hand_drill', category: 'junk', weight: 2, value: 15, components: { steel: 2, gears: 2, screws: 1 }, icon: '⚙' },
  { id: 'screw_box', category: 'junk', weight: 0.3, value: 13, components: { screws: 4 }, icon: '▪' },
  { id: 'coil_spring', category: 'junk', weight: 0.5, value: 10, components: { spring: 3 }, icon: '§' },
  { id: 'padlock', category: 'junk', weight: 0.4, value: 6, components: { steel: 2, spring: 1 }, icon: '⌂' },
  { id: 'flashlight', category: 'junk', weight: 0.5, value: 11, components: { aluminium: 1, glass: 1, battery: 1 }, icon: '⊸' },
  { id: 'spark_plug', category: 'junk', weight: 0.1, value: 5, components: { ceramic: 1, copper: 1 }, icon: '⊥' },
  { id: 'fishing_reel', category: 'junk', weight: 0.6, value: 11, components: { gears: 2, spring: 1, aluminium: 1 }, icon: '◉' },
  { id: 'buoy_float', category: 'junk', weight: 0.8, value: 3, components: { plastic: 3 }, icon: '●' },
  { id: 'life_vest', category: 'junk', weight: 1.2, value: 6, components: { cloth: 2, plastic: 2 }, icon: '⛉' },
  { id: 'inner_tube', category: 'junk', weight: 1.5, value: 7, components: { rubber: 4 }, icon: '◯' },
  { id: 'oil_lantern', category: 'junk', weight: 1.2, value: 10, components: { steel: 1, glass: 2, oil: 1 }, icon: '♁' },
  { id: 'radio_set', category: 'junk', weight: 2, value: 22, components: { circuitry: 1, copper: 2, plastic: 2, screws: 1 }, icon: '▦' },
  { id: 'typewriter', category: 'junk', weight: 6, value: 26, components: { steel: 4, gears: 3, spring: 3, screws: 2 }, icon: '⌨' },
  { id: 'desk_phone', category: 'junk', weight: 1.5, value: 11, components: { plastic: 2, copper: 2, spring: 1 }, icon: '☎' },
  { id: 'keyboard', category: 'junk', weight: 0.8, value: 13, components: { plastic: 2, circuitry: 1 }, icon: '⌨' },
  { id: 'headphones', category: 'junk', weight: 0.4, value: 9, components: { plastic: 1, copper: 1, rubber: 1 }, icon: '∩' },
  { id: 'camera', category: 'junk', weight: 0.8, value: 18, components: { glass: 2, gears: 1, screws: 1, plastic: 1 }, icon: '◘' },
  { id: 'binoculars', category: 'junk', weight: 1, value: 20, components: { glass: 3, aluminium: 1, screws: 1 }, icon: '∞' },
  { id: 'vacuum_tube', category: 'junk', weight: 0.1, value: 9, components: { glass: 1, copper: 2 }, icon: '⌂' },
  { id: 'solar_cell', category: 'junk', weight: 0.6, value: 22, components: { glass: 1, circuitry: 1, copper: 1 }, icon: '▦' },
  { id: 'fan_motor', category: 'junk', weight: 2, value: 18, components: { copper: 3, gears: 1, steel: 2 }, icon: '⚙' },
  { id: 'game_cartridge', category: 'junk', weight: 0.1, value: 7, components: { plastic: 1, copper: 1 }, icon: '▬' },
  { id: 'dice_pair', category: 'junk', weight: 0.05, value: 1, components: { plastic: 1 }, icon: '⚄' },
  { id: 'chess_set', category: 'junk', weight: 1, value: 6, components: { wood: 3 }, icon: '♜' },
  { id: 'globe', category: 'junk', weight: 1.5, value: 8, components: { plastic: 2, steel: 1, screws: 1 }, icon: '◍' },
  { id: 'wall_clock', category: 'junk', weight: 1, value: 11, components: { gears: 2, glass: 1, spring: 1 }, icon: '◷' },
  { id: 'pocket_watch', category: 'junk', weight: 0.1, value: 24, components: { gears: 1, spring: 1, glass: 1 }, icon: '◴' },
  { id: 'harmonica', category: 'junk', weight: 0.2, value: 6, components: { steel: 1, aluminium: 1 }, icon: '▭' },
  { id: 'cigarettes', category: 'junk', weight: 0.1, value: 9, components: { cloth: 1 }, icon: '▬' },
  { id: 'conch_shell', category: 'junk', weight: 0.4, value: 4, components: { ceramic: 1 }, icon: '◕' },
  { id: 'ship_bell', category: 'junk', weight: 3, value: 28, components: { copper: 4, steel: 1 }, icon: '⍝' },
  { id: 'pulley_block', category: 'junk', weight: 1.2, value: 8, components: { wood: 1, steel: 1, gears: 1 }, icon: '◎' },
  { id: 'nail_jar', category: 'junk', weight: 0.6, value: 5, components: { steel: 2, glass: 1 }, icon: '◙' },
  { id: 'sewing_kit', category: 'junk', weight: 0.2, value: 7, components: { cloth: 2, steel: 1 }, icon: '✂' },
  { id: 'gas_mask', category: 'junk', weight: 1, value: 12, components: { rubber: 2, glass: 1, chemicals: 1 }, icon: '☉' },
  { id: 'tool_belt', category: 'junk', weight: 1, value: 8, components: { cloth: 2, steel: 1, screws: 1 }, icon: '═' },
  { id: 'extinguisher', category: 'junk', weight: 3, value: 14, components: { steel: 3, chemicals: 2 }, icon: '▮' },
  { id: 'tin_cup', category: 'junk', weight: 0.2, value: 1, components: { aluminium: 1 }, icon: '◡' },
  { id: 'baby_bottle', category: 'junk', weight: 0.1, value: 1, components: { plastic: 1, rubber: 1 }, icon: '▯' },
  // food that was sealed well enough to outlast the flood
  { id: 'canned_beans', category: 'aid', weight: 0.5, value: 10, use: { heal: 15, hunger: -25, sound: 'eat' }, icon: '▤' },
  { id: 'instant_noodles', category: 'aid', weight: 0.2, value: 6, use: { heal: 8, hunger: -20, thirst: 5, sound: 'eat' }, icon: '≋' },
  { id: 'salt_cola', category: 'aid', weight: 0.4, value: 12, use: { heal: 10, thirst: -25, focus: 15, sound: 'drink' }, icon: '▯' },
];

/** Loose components (left over after scrapping, or bought). Id: c_<component>. */
const COMPONENT_VALUE: Record<Component, number> = {
  steel: 1, copper: 3, aluminium: 2, plastic: 1, rubber: 2, glass: 1, cloth: 1, glue: 5, circuitry: 10,
  fiberoptics: 20, battery: 5, chemicals: 3, alloy: 35, corecell: 40, wood: 1, screws: 3, spring: 3, gears: 4, ceramic: 1, oil: 3,
};

// Collectible magazines: one item per issue (data/magazines.ts).
for (const m of MAGAZINES) for (let n = 1; n <= m.issues; n++) ITEMS.push({ id: `mag_${m.id}_${n}`, category: 'misc', weight: 0.1, value: 30, magazine: { series: m.id, issue: n }, icon: '▤' });
for (const c of COMPONENTS) ITEMS.push({ id: `c_${c}`, category: 'component', weight: c === 'corecell' || c === 'alloy' ? 0.5 : 0.1, value: COMPONENT_VALUE[c], componentOf: c, icon: '◇' });

/**
 * Armor sets: four pieces each (head, chest, arm, leg). Arms and legs are
 * worn in pairs (left/right) – one item per limb. Id: armor_<set>_<piece>.
 */
const ARMOR_SETS: { set: string; value: number; weight: number; dr: Partial<Record<'ballistic' | 'energy' | 'toxin' | 'electric', number>> }[] = [
  { set: 'scrap', value: 12, weight: 1, dr: { ballistic: 3, energy: 2 } },
  { set: 'rubber', value: 25, weight: 0.8, dr: { ballistic: 2, energy: 3, toxin: 4, electric: 7 } },
  { set: 'plate', value: 45, weight: 1.6, dr: { ballistic: 6, energy: 3 } },
];
const PIECE_MUL = { head: 1, chest: 2, arm: 0.7, leg: 1 } as const;
for (const a of ARMOR_SETS) {
  for (const [piece, mul] of Object.entries(PIECE_MUL) as [keyof typeof PIECE_MUL, number][]) {
    const dr: Partial<Record<'ballistic' | 'energy' | 'toxin' | 'electric', number>> = {};
    for (const [k, v] of Object.entries(a.dr)) dr[k as keyof typeof dr] = Math.round(v * mul);
    ITEMS.push({
      id: `armor_${a.set}_${piece}`,
      category: 'apparel',
      weight: Math.round(a.weight * (piece === 'chest' ? 3 : piece === 'arm' ? 1 : 1.5) * 10) / 10,
      value: Math.round(a.value * mul),
      apparel: { slot: piece, dr, modSlots: ['material', 'lining'] },
      icon: piece === 'head' ? '◠' : piece === 'chest' ? '▣' : piece === 'arm' ? '⌒' : '∥',
    });
  }
}
