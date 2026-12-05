/**
 * Settlement build objects. Text: i18n `build.<id>.name`.
 * Sizes are in metres; `snap` is the grid size (2 m structural grid).
 * `work`: needs a settler on that job to produce; `tidal`: power follows the
 * tide's rate of change; `beacon`: recruitment radio; `needsSpec`: needs a
 * settler with that specialisation. Rare components (alloy, corecell,
 * fiberoptics) only go into the best objects. Contract: docs/SETTLEMENTS.md.
 */
import type { BuildableDef } from './types';

export const BUILDABLES: BuildableDef[] = [
  // Structures
  { id: 'floor_wood', category: 'structure', size: [2, 0.2, 2], cost: { wood: 4 }, model: 'floor_wood', snap: 2 },
  { id: 'floor_metal', category: 'structure', size: [2, 0.2, 2], cost: { steel: 4 }, model: 'floor_metal', snap: 2 },
  { id: 'wall_wood', category: 'structure', size: [2, 2.6, 0.2], cost: { wood: 5 }, model: 'wall_wood', snap: 2 },
  { id: 'wall_metal', category: 'structure', size: [2, 2.6, 0.2], cost: { steel: 5 }, model: 'wall_metal', snap: 2 },
  { id: 'doorway_wood', category: 'structure', size: [2, 2.6, 0.2], cost: { wood: 4 }, model: 'doorway_wood', snap: 2 },
  { id: 'stairs_wood', category: 'structure', size: [2, 2.6, 4], cost: { wood: 8 }, model: 'stairs_wood', snap: 2 },
  { id: 'roof_tarp', category: 'structure', size: [2, 0.3, 2], cost: { cloth: 3, wood: 1 }, model: 'roof_tarp', snap: 2 },
  { id: 'pier_floater', category: 'structure', size: [2, 0.3, 2], cost: { wood: 3, plastic: 2 }, model: 'pier_floater', snap: 2, floats: true },
  { id: 'railing', category: 'structure', size: [2, 1, 0.1], cost: { wood: 2 }, model: 'railing', snap: 2 },
  { id: 'wall_window', category: 'structure', size: [2, 2.6, 0.2], cost: { wood: 4, glass: 2 }, model: 'wall_window', snap: 2 },
  { id: 'door_wood', category: 'structure', size: [2, 2.6, 0.2], cost: { wood: 5, steel: 1, screws: 1 }, model: 'door_wood', snap: 2 },
  { id: 'stairs_metal', category: 'structure', size: [2, 2.6, 4], cost: { steel: 8, aluminium: 2, screws: 2 }, model: 'stairs_metal', snap: 2 },
  { id: 'ladder', category: 'structure', size: [1, 2.6, 1.6], cost: { wood: 3, steel: 1 }, model: 'ladder', snap: 2 },
  { id: 'pier_floater_large', category: 'structure', size: [4, 0.3, 4], cost: { wood: 8, plastic: 6, rubber: 1 }, model: 'pier_floater_large', snap: 2, floats: true },
  { id: 'roof_metal', category: 'structure', size: [2, 0.3, 2], cost: { steel: 3, wood: 1 }, model: 'roof_metal', snap: 2 },
  // Furniture
  { id: 'bed_simple', category: 'furniture', size: [1, 0.5, 2], cost: { cloth: 4, wood: 2 }, model: 'bed_simple', snap: 0, provides: { beds: 1 }, interact: 'bed' },
  { id: 'sleeping_bag', category: 'furniture', size: [0.9, 0.2, 2], cost: { cloth: 3 }, model: 'sleeping_bag', snap: 0, provides: { beds: 1 }, interact: 'bed' },
  { id: 'chair', category: 'furniture', size: [0.6, 0.9, 0.6], cost: { wood: 2 }, model: 'chair', snap: 0, provides: { happiness: 0.5 } },
  { id: 'table', category: 'furniture', size: [1.6, 0.8, 0.9], cost: { wood: 4 }, model: 'table', snap: 0, provides: { happiness: 0.5 } },
  { id: 'workbench_weapon', category: 'furniture', size: [2.2, 1, 0.9], cost: { wood: 5, steel: 6, glue: 2, screws: 2 }, model: 'bench_weapon', snap: 0, interact: 'workbench', bench: 'weapon' },
  { id: 'workbench_armor', category: 'furniture', size: [2.2, 1, 0.9], cost: { wood: 5, steel: 6, cloth: 3, screws: 1 }, model: 'bench_armor', snap: 0, interact: 'workbench', bench: 'armor' },
  { id: 'workbench_chem', category: 'furniture', size: [2.2, 1, 0.9], cost: { wood: 4, steel: 3, glass: 4 }, model: 'bench_chem', snap: 0, interact: 'workbench', bench: 'chem' },
  { id: 'workbench_electronics', category: 'furniture', size: [2.2, 1, 0.9], cost: { wood: 4, steel: 3, copper: 4, circuitry: 2, screws: 2 }, model: 'bench_electronics', snap: 0, interact: 'workbench', bench: 'electronics' },
  { id: 'cooking_station', category: 'furniture', size: [1, 0.9, 1], cost: { steel: 3, wood: 2, ceramic: 1 }, model: 'cooking_station', snap: 0, interact: 'workbench', bench: 'kitchen', provides: { happiness: 0.25 } },
  { id: 'detox_station', category: 'water', size: [1.2, 1.8, 1], cost: { steel: 5, glass: 3, copper: 2, circuitry: 1, rubber: 2, ceramic: 2 }, model: 'detox_station', snap: 0, interact: 'detox', power: 1 },
  { id: 'storage_crate', category: 'furniture', size: [1, 0.8, 1], cost: { wood: 3, steel: 1 }, model: 'storage_crate', snap: 0 },
  { id: 'bunk_bed', category: 'furniture', size: [1, 1.9, 2], cost: { wood: 6, cloth: 6, steel: 1, spring: 2 }, model: 'bunk_bed', snap: 0, provides: { beds: 2 }, interact: 'bed' },
  { id: 'recruit_radio', category: 'furniture', size: [1, 2.8, 0.8], cost: { steel: 3, copper: 4, circuitry: 2, battery: 1, screws: 1 }, model: 'recruit_radio', snap: 0, beacon: true, power: 1 },
  { id: 'market_stall', category: 'furniture', size: [2.4, 2.6, 1.6], cost: { wood: 6, cloth: 4, steel: 1 }, model: 'market_stall', snap: 0, provides: { happiness: 0.5 }, work: 'shop' },
  { id: 'clinic_bed', category: 'furniture', size: [1, 1.2, 2.1], cost: { steel: 4, cloth: 4, chemicals: 2, glass: 1, spring: 2 }, model: 'clinic_bed', snap: 0, provides: { happiness: 0.5 }, work: 'clinic', needsSpec: 'doctor', power: 1 },
  { id: 'bar_counter', category: 'furniture', size: [2.4, 1.1, 0.8], cost: { wood: 6, glass: 3, steel: 1 }, model: 'bar_counter', snap: 0, provides: { happiness: 2 } },
  { id: 'shelf', category: 'furniture', size: [1.2, 1.8, 0.45], cost: { wood: 3 }, model: 'shelf', snap: 0, provides: { happiness: 0.25 } },
  { id: 'bench_seat', category: 'furniture', size: [1.8, 0.5, 0.5], cost: { wood: 3 }, model: 'bench_seat', snap: 0, provides: { happiness: 0.5 } },
  // Resources
  { id: 'rain_collector', category: 'water', size: [1.4, 1.6, 1.4], cost: { plastic: 3, cloth: 2, wood: 2 }, model: 'rain_collector', snap: 0, provides: { water: 1 } },
  { id: 'water_purifier_small', category: 'water', size: [1.6, 1.8, 1.4], cost: { steel: 6, copper: 2, rubber: 2, circuitry: 1, ceramic: 2 }, model: 'purifier', snap: 0, provides: { water: 4 }, power: 2 },
  { id: 'kelp_planter', category: 'resources', size: [2, 0.6, 1.2], cost: { wood: 3, plastic: 1 }, model: 'kelp_planter', snap: 0, provides: { food: 1 }, interact: 'crop', work: 'food' },
  { id: 'potato_planter', category: 'resources', size: [2, 0.6, 1.2], cost: { wood: 3, glass: 1 }, model: 'potato_planter', snap: 0, provides: { food: 0.75 }, interact: 'crop', work: 'food' },
  { id: 'mushroom_planter', category: 'resources', size: [1.6, 1.2, 1], cost: { wood: 4, cloth: 2, chemicals: 1 }, model: 'mushroom_planter', snap: 0, provides: { food: 1.25 }, interact: 'crop', work: 'food' },
  { id: 'water_pump', category: 'water', size: [1.2, 1.6, 1.2], cost: { steel: 5, copper: 2, rubber: 3, plastic: 2, gears: 2, oil: 1 }, model: 'water_pump', snap: 0, provides: { water: 3 }, power: 1, nearWater: true },
  { id: 'water_purifier_large', category: 'water', size: [2.4, 2.4, 1.6], cost: { steel: 10, copper: 4, glass: 4, rubber: 3, circuitry: 3, fiberoptics: 2, ceramic: 3, gears: 2 }, model: 'purifier_large', snap: 0, provides: { water: 10 }, power: 4 },
  // Power & light
  { id: 'generator_small', category: 'power', size: [1.2, 1, 0.9], cost: { steel: 5, copper: 3, rubber: 1, gears: 2, oil: 2 }, model: 'generator_small', snap: 0, provides: { power: 3 } },
  { id: 'solar_panel', category: 'power', size: [2, 1.4, 1.4], cost: { aluminium: 3, glass: 4, copper: 2, circuitry: 1 }, model: 'solar_panel', snap: 0, provides: { power: 2 } },
  { id: 'wind_turbine', category: 'power', size: [1.2, 5, 1.2], cost: { steel: 4, aluminium: 3, copper: 3, rubber: 1, gears: 3, oil: 1 }, model: 'wind_turbine', snap: 0, provides: { power: 2 } },
  { id: 'tidal_turbine', category: 'power', size: [2, 1.4, 2], cost: { steel: 8, copper: 6, rubber: 2, plastic: 2, circuitry: 1, gears: 3, oil: 2 }, model: 'tidal_turbine', snap: 0, provides: { power: 5 }, tidal: true, floats: true },
  { id: 'generator_corecell', category: 'power', size: [1.6, 1.6, 1.2], cost: { steel: 8, copper: 6, circuitry: 2, alloy: 1, corecell: 2 }, model: 'generator_corecell', snap: 0, provides: { power: 12 } },
  { id: 'power_pole', category: 'power', size: [0.4, 4.5, 0.4], cost: { wood: 3, copper: 2 }, model: 'power_pole', snap: 0, provides: { happiness: 0.25 } },
  { id: 'lamp_oil', category: 'light', size: [0.4, 1.8, 0.4], cost: { steel: 2, glass: 1, oil: 1 }, model: 'lamp_oil', snap: 0, provides: { happiness: 0.25 }, interact: 'light' },
  { id: 'light_string', category: 'light', size: [0.3, 2.5, 0.3], cost: { copper: 2, glass: 2 }, model: 'light_string', snap: 0, provides: { happiness: 0.5 }, power: 1 },
  { id: 'lantern', category: 'light', size: [0.3, 0.5, 0.3], cost: { steel: 1, glass: 1, oil: 1 }, model: 'lantern', snap: 0, provides: { happiness: 0.25 }, interact: 'light' },
  { id: 'floodlight', category: 'light', size: [0.8, 3, 0.8], cost: { steel: 4, glass: 2, copper: 2 }, model: 'floodlight', snap: 0, provides: { defense: 0.5 }, power: 1 },
  // Defense
  { id: 'barricade', category: 'defense', size: [2, 1.2, 0.5], cost: { steel: 3, wood: 2 }, model: 'barricade', snap: 0, provides: { defense: 1 } },
  { id: 'guard_post', category: 'defense', size: [1.6, 3, 1.6], cost: { wood: 6, steel: 3 }, model: 'guard_post', snap: 0, provides: { defense: 3 }, work: 'defense' },
  { id: 'turret_harpoon', category: 'defense', size: [1.4, 2.2, 1.4], cost: { steel: 8, rubber: 3, copper: 2, circuitry: 1, spring: 3, gears: 2 }, model: 'turret_harpoon', snap: 0, provides: { defense: 4 }, power: 1 },
  { id: 'turret_autocannon', category: 'defense', size: [1.6, 2.4, 1.6], cost: { steel: 12, copper: 4, circuitry: 4, alloy: 2, spring: 4, gears: 3, oil: 2 }, model: 'turret_autocannon', snap: 0, provides: { defense: 8 }, power: 3 },
  { id: 'alarm_siren', category: 'defense', size: [0.6, 3.2, 0.6], cost: { steel: 3, copper: 2, battery: 1, gears: 1 }, model: 'alarm_siren', snap: 0, provides: { defense: 1 }, power: 1 },
  // Decor
  { id: 'flag_flottan', category: 'decor', size: [0.3, 4, 0.3], cost: { cloth: 2, steel: 1 }, model: 'flag_flottan', snap: 0, provides: { happiness: 0.5 } },
  { id: 'planter_flowers', category: 'decor', size: [1, 0.6, 0.5], cost: { wood: 1, ceramic: 1 }, model: 'planter_flowers', snap: 0, provides: { happiness: 0.5 } },
  { id: 'potted_plant', category: 'decor', size: [0.5, 1.2, 0.5], cost: { plastic: 1, ceramic: 1 }, model: 'potted_plant', snap: 0, provides: { happiness: 0.5 } },
  { id: 'rug', category: 'decor', size: [2, 0.03, 1.4], cost: { cloth: 3 }, model: 'rug', snap: 0, provides: { happiness: 0.25 }, solid: false },
  { id: 'banner', category: 'decor', size: [1.6, 3.2, 0.2], cost: { cloth: 3, wood: 2 }, model: 'banner', snap: 0, provides: { happiness: 0.75 } },
];
