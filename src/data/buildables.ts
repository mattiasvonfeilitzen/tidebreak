/**
 * Settlement build objects. Text: i18n `build.<id>.name`.
 * Sizes are in metres; `snap` is the grid size (2 m structural grid).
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
  // Furniture
  { id: 'bed_simple', category: 'furniture', size: [1, 0.5, 2], cost: { cloth: 4, wood: 2 }, model: 'bed_simple', snap: 0, provides: { beds: 1 }, interact: 'bed' },
  { id: 'sleeping_bag', category: 'furniture', size: [0.9, 0.2, 2], cost: { cloth: 3 }, model: 'sleeping_bag', snap: 0, provides: { beds: 1 }, interact: 'bed' },
  { id: 'chair', category: 'furniture', size: [0.6, 0.9, 0.6], cost: { wood: 2 }, model: 'chair', snap: 0, provides: { happiness: 0.5 } },
  { id: 'table', category: 'furniture', size: [1.6, 0.8, 0.9], cost: { wood: 4 }, model: 'table', snap: 0, provides: { happiness: 0.5 } },
  { id: 'workbench_weapon', category: 'furniture', size: [2.2, 1, 0.9], cost: { wood: 5, steel: 6, glue: 2 }, model: 'bench_weapon', snap: 0, interact: 'workbench', bench: 'weapon' },
  { id: 'workbench_armor', category: 'furniture', size: [2.2, 1, 0.9], cost: { wood: 5, steel: 6, cloth: 3 }, model: 'bench_armor', snap: 0, interact: 'workbench', bench: 'armor' },
  { id: 'workbench_chem', category: 'furniture', size: [2.2, 1, 0.9], cost: { wood: 4, steel: 3, glass: 4 }, model: 'bench_chem', snap: 0, interact: 'workbench', bench: 'chem' },
  { id: 'workbench_electronics', category: 'furniture', size: [2.2, 1, 0.9], cost: { wood: 4, steel: 3, copper: 4, circuitry: 2 }, model: 'bench_electronics', snap: 0, interact: 'workbench', bench: 'electronics' },
  { id: 'cooking_station', category: 'furniture', size: [1, 0.9, 1], cost: { steel: 3, wood: 2 }, model: 'cooking_station', snap: 0, interact: 'workbench', bench: 'kitchen', provides: { happiness: 0.25 } },
  { id: 'detox_station', category: 'water', size: [1.2, 1.8, 1], cost: { steel: 5, glass: 3, copper: 2, circuitry: 1, rubber: 2 }, model: 'detox_station', snap: 0, interact: 'detox', power: 1 },
  { id: 'storage_crate', category: 'furniture', size: [1, 0.8, 1], cost: { wood: 3, steel: 1 }, model: 'storage_crate', snap: 0 },
  // Resources
  { id: 'rain_collector', category: 'water', size: [1.4, 1.6, 1.4], cost: { plastic: 3, cloth: 2, wood: 2 }, model: 'rain_collector', snap: 0, provides: { water: 1 } },
  { id: 'water_purifier_small', category: 'water', size: [1.6, 1.8, 1.4], cost: { steel: 6, copper: 2, rubber: 2, circuitry: 1 }, model: 'purifier', snap: 0, provides: { water: 4 }, power: 2 },
  { id: 'kelp_planter', category: 'resources', size: [2, 0.6, 1.2], cost: { wood: 3, plastic: 1 }, model: 'kelp_planter', snap: 0, provides: { food: 1 }, interact: 'crop' },
  { id: 'potato_planter', category: 'resources', size: [2, 0.6, 1.2], cost: { wood: 3, glass: 1 }, model: 'potato_planter', snap: 0, provides: { food: 0.75 }, interact: 'crop' },
  // Power & light
  { id: 'generator_small', category: 'power', size: [1.2, 1, 0.9], cost: { steel: 5, copper: 3, rubber: 1 }, model: 'generator_small', snap: 0, provides: { power: 3 } },
  { id: 'lamp_oil', category: 'light', size: [0.4, 1.8, 0.4], cost: { steel: 2, glass: 1 }, model: 'lamp_oil', snap: 0, provides: { happiness: 0.25 }, interact: 'light' },
  { id: 'light_string', category: 'light', size: [0.3, 2.5, 0.3], cost: { copper: 2, glass: 2 }, model: 'light_string', snap: 0, provides: { happiness: 0.5 }, power: 1 },
  // Defense
  { id: 'barricade', category: 'defense', size: [2, 1.2, 0.5], cost: { steel: 3, wood: 2 }, model: 'barricade', snap: 0, provides: { defense: 1 } },
  { id: 'guard_post', category: 'defense', size: [1.6, 3, 1.6], cost: { wood: 6, steel: 3 }, model: 'guard_post', snap: 0, provides: { defense: 3 } },
  // Decor
  { id: 'flag_flottan', category: 'decor', size: [0.3, 4, 0.3], cost: { cloth: 2, steel: 1 }, model: 'flag_flottan', snap: 0, provides: { happiness: 0.5 } },
  { id: 'planter_flowers', category: 'decor', size: [1, 0.6, 0.5], cost: { wood: 1, glass: 1 }, model: 'planter_flowers', snap: 0, provides: { happiness: 0.5 } },
];
