/**
 * The 8 zones of Meridian. Zones are discs on the city map; between them is
 * open sea (boat country). Style parameters drive the procedural city
 * (world/City.ts); hand-placed locations live in data/locations.ts.
 * Text: i18n `zones.<id>.name` / `zones.<id>.desc`.
 */
import type { ZoneDef } from './types';

export const ZONES: ZoneDef[] = [
  {
    id: 'kransjon',
    center: [0, 0],
    radius: 380,
    levelRange: [1, 5],
    style: { minFloors: 2, maxFloors: 6, density: 0.82, streetLevel: -1.0, palette: 0, toxic: 0, storm: 0, kind: 'mixed' },
    enemies: [
      { id: 'mudcrab', w: 5 },
      { id: 'raider', w: 2 },
      { id: 'scout_drone', w: 1 },
      { id: 'kelp_creeper', w: 0.5 },
    ],
    music: 'kransjon',
  },
  {
    id: 'glasrevet',
    center: [820, -460],
    radius: 330,
    levelRange: [6, 14],
    style: { minFloors: 14, maxFloors: 48, density: 0.7, streetLevel: -7, palette: 2, toxic: 0, storm: 0, kind: 'tower' },
    enemies: [
      { id: 'scout_drone', w: 5 },
      { id: 'kamikaze_drone', w: 2 },
      { id: 'raider', w: 1 },
      { id: 'sentry_turret', w: 1 },
    ],
    music: 'glasrevet',
  },
  {
    id: 'sankan',
    center: [700, 330],
    radius: 260,
    levelRange: [4, 10],
    style: { minFloors: 3, maxFloors: 9, density: 0.78, streetLevel: -3.5, palette: 1, toxic: 0.25, storm: 0, kind: 'mixed' },
    enemies: [
      { id: 'mudcrab', w: 4 },
      { id: 'raider', w: 3 },
      { id: 'bloater', w: 2 },
      { id: 'eel_swarm', w: 1 },
      { id: 'raider_brute', w: 1 },
    ],
    music: 'sankan',
  },
  {
    id: 'rostbukten',
    center: [-800, -260],
    radius: 310,
    levelRange: [5, 12],
    style: { minFloors: 1, maxFloors: 3, density: 0.75, streetLevel: -1.5, palette: 3, toxic: 0.15, storm: 0, kind: 'industrial' },
    enemies: [
      { id: 'raider', w: 6 },
      { id: 'raider_brute', w: 2 },
      { id: 'raider_bomber', w: 2 },
      { id: 'mudcrab', w: 1 },
    ],
    music: 'rostbukten',
  },
  {
    id: 'kelpskogen',
    center: [160, 880],
    radius: 310,
    levelRange: [8, 16],
    style: { minFloors: 1, maxFloors: 2, density: 0.7, streetLevel: -2.5, palette: 0, toxic: 0.7, storm: 0, kind: 'suburb' },
    enemies: [
      { id: 'mudcrab', w: 4 },
      { id: 'kelp_creeper', w: 4 },
      { id: 'bloater', w: 2 },
      { id: 'deep_child', w: 2 },
      { id: 'raider', w: 1 },
    ],
    music: 'kelpskogen',
  },
  {
    id: 'djupet',
    center: [-700, 700],
    radius: 280,
    levelRange: [12, 20],
    style: { minFloors: 12, maxFloors: 18, density: 0.16, streetLevel: -30, palette: 2, toxic: 0.35, storm: 0, kind: 'sparse' },
    enemies: [
      { id: 'mudcrab', w: 3 },
      { id: 'water_robot', w: 3 },
      { id: 'eel_swarm', w: 2 },
      { id: 'scout_drone', w: 2 },
      { id: 'deepneck', w: 1 },
    ],
    music: 'djupet',
  },
  {
    id: 'arken',
    center: [-160, -960],
    radius: 220,
    levelRange: [15, 25],
    style: { minFloors: 0, maxFloors: 0, density: 0, streetLevel: -4, palette: 2, toxic: 0, storm: 0, kind: 'none' },
    enemies: [
      { id: 'scout_drone', w: 2 },
      { id: 'kamikaze_drone', w: 2 },
      { id: 'water_robot', w: 2 },
      { id: 'consortium_guard', w: 3 },
    ],
    music: 'arken',
  },
  {
    id: 'stormranden',
    center: [1350, 620],
    radius: 340,
    levelRange: [18, 30],
    style: { minFloors: 2, maxFloors: 22, density: 0.55, streetLevel: -5, palette: 1, toxic: 0.4, storm: 1, kind: 'ruins' },
    enemies: [
      { id: 'raider', w: 3 },
      { id: 'scout_drone', w: 3 },
      { id: 'kamikaze_drone', w: 2 },
      { id: 'mudcrab', w: 2 },
      { id: 'raider_bomber', w: 1 },
      { id: 'deepneck', w: 1 },
    ],
    music: 'stormranden',
  },
];

/** Open-water areas inside zones (lagoons, harbours): no blocks are generated here. */
export const LAGOONS: { center: [number, number]; radius: number; depth: number }[] = [
  { center: [-110, 130], radius: 95, depth: -11 },
  // Rostbukten's harbour basin, where the capsized container ship lies.
  { center: [-860, -120], radius: 110, depth: -14 },
  // Glasrevet's plaza – a drowned square between the towers.
  { center: [780, -420], radius: 60, depth: -12 },
];

/** Distant skyline silhouettes beyond the playable map, drawn as far LOD for atmosphere. */
export const SKYLINE: { center: [number, number]; radius: number; minH: number; maxH: number; count: number }[] = [
  { center: [2000, -1400], radius: 400, minH: 60, maxH: 200, count: 24 },
  { center: [-1900, 900], radius: 300, minH: 20, maxH: 90, count: 18 },
  { center: [600, 2000], radius: 300, minH: 15, maxH: 60, count: 16 },
  { center: [-1600, -1600], radius: 300, minH: 30, maxH: 120, count: 14 },
];

/** World bounds (metres) – the map and fast travel cover this square. */
export const WORLD_BOUNDS = { minX: -1300, maxX: 1800, minZ: -1300, maxZ: 1300 };
