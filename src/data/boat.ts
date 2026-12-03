/**
 * Skärvan – the player's boat. Each upgrade track has stock level 0 plus up
 * to three bought levels. Costs are components (see COMPONENTS) and caps,
 * paid at a shipyard (Takbyn's dock, the floating market, the rig).
 * Text: i18n `boat.up.<track>.name`, `boat.up.<track>.l<level>`.
 */
import type { BoatUpgrade } from '../state/GameState';
import type { Component, WeaponDef } from './types';

export interface BoatLevel {
  cost: Partial<Record<Component, number>>;
  caps: number;
  /** Player level required. */
  level: number;
}

export interface BoatTrack {
  id: BoatUpgrade;
  levels: BoatLevel[];
}

export const BOAT_TRACKS: BoatTrack[] = [
  {
    id: 'hull',
    levels: [
      { cost: { wood: 8, steel: 6, glue: 2 }, caps: 60, level: 2 },
      { cost: { steel: 14, glue: 4, rubber: 4 }, caps: 160, level: 6 },
      { cost: { steel: 22, alloy: 4, rubber: 6 }, caps: 380, level: 12 },
    ],
  },
  {
    id: 'engine',
    levels: [
      { cost: { steel: 6, aluminium: 4, chemicals: 2 }, caps: 80, level: 2 },
      { cost: { steel: 10, aluminium: 8, chemicals: 4, circuitry: 2 }, caps: 200, level: 7 },
      { cost: { alloy: 4, aluminium: 10, circuitry: 4, chemicals: 6 }, caps: 420, level: 13 },
    ],
  },
  {
    id: 'cargo',
    levels: [
      { cost: { wood: 10, cloth: 4 }, caps: 40, level: 1 },
      { cost: { wood: 12, steel: 8, rubber: 2 }, caps: 120, level: 5 },
      { cost: { steel: 16, rubber: 4, glue: 4 }, caps: 260, level: 10 },
    ],
  },
  {
    id: 'gun',
    levels: [
      { cost: { steel: 10, plastic: 4, aluminium: 2 }, caps: 120, level: 3 },
      { cost: { steel: 14, aluminium: 6, plastic: 6, circuitry: 2 }, caps: 280, level: 8 },
      { cost: { alloy: 6, circuitry: 6, aluminium: 8, copper: 6 }, caps: 520, level: 14 },
    ],
  },
  {
    id: 'sonar',
    levels: [
      { cost: { copper: 4, circuitry: 2, glass: 2 }, caps: 90, level: 3 },
      { cost: { copper: 8, circuitry: 4, fiberoptics: 1 }, caps: 220, level: 8 },
      { cost: { copper: 10, circuitry: 6, fiberoptics: 3 }, caps: 400, level: 13 },
    ],
  },
  {
    id: 'winch',
    levels: [
      { cost: { steel: 8, aluminium: 4, plastic: 2 }, caps: 80, level: 2 },
      { cost: { steel: 12, aluminium: 6, chemicals: 3 }, caps: 200, level: 7 },
      { cost: { steel: 16, alloy: 3, aluminium: 8, chemicals: 4 }, caps: 380, level: 12 },
    ],
  },
  {
    id: 'workshop',
    levels: [
      { cost: { wood: 6, steel: 4 }, caps: 70, level: 2 },
      { cost: { wood: 6, steel: 6, cloth: 4 }, caps: 150, level: 5 },
      { cost: { steel: 8, glass: 4, circuitry: 4 }, caps: 300, level: 9 },
    ],
  },
];

const GUN_BASE = { item: '', mode: 'auto', magazine: 0, ammo: null, reloadTime: 0, recoil: 0.05, focusCost: 99, model: 'boat_gun', scale: 'pre' } as const;
/** Mounted guns by level (the hand weapon is used at level 0). Infinite ammo, they overheat instead. */
export const BOAT_GUNS: (WeaponDef | null)[] = [
  null,
  { ...GUN_BASE, id: 'boat_harpoon', class: 'harpoon', mode: 'semi', damage: 38, damageType: 'ballistic', rate: 1.3, spread: [0.01, 0.01], range: 70, noise: 25, sound: 'harpoon', underwater: true },
  { ...GUN_BASE, id: 'boat_autocannon', class: 'heavy', damage: 13, damageType: 'ballistic', rate: 7, spread: [0.03, 0.03], range: 85, noise: 45, sound: 'heavy' },
  { ...GUN_BASE, id: 'boat_deckgun', class: 'heavy', mode: 'semi', damage: 70, damageType: 'ballistic', rate: 1.2, spread: [0.008, 0.008], range: 110, noise: 60, sound: 'heavy' },
];
/** Seconds of continuous fire before a mounted gun overheats. */
export const GUN_HEAT = 6;

/** Derived boat stats from upgrade levels (plus the Sjöbjörn perk stats). */
export function boatStats(up: Record<BoatUpgrade, number>, perk: { speed: number; armor: number } = { speed: 0, armor: 0 }) {
  return {
    maxHp: [100, 170, 260, 380][up.hull]!,
    /** Fraction of incoming damage the hull shrugs off. */
    armor: Math.min(0.75, [0, 0.12, 0.25, 0.38][up.hull]! + perk.armor),
    topSpeed: [9, 12, 15, 19][up.engine]! * (1 + perk.speed),
    accel: [4, 5.5, 7, 9][up.engine]!,
    cargoCap: [40, 90, 160, 260][up.cargo]!,
    /** Mounted gun (null = none: the driver uses a hand weapon). */
    gun: BOAT_GUNS[up.gun] ?? null,
    /** Sonar range (m) and whether it also shows loot. */
    sonar: [0, 40, 70, 110][up.sonar]!,
    sonarLoot: up.sonar >= 2,
    /** Deepest wreck the winch can lift (m below the surface). */
    winchDepth: [0, 14, 24, 40][up.winch]!,
    /** Benches available on board. */
    benches: (['weapon', 'armor', 'chem', 'electronics'] as const).slice(0, [0, 1, 2, 4][up.workshop]!),
  };
}

/** Shipyards: Skärvan moored within `radius` m of (x, z) can be upgraded and repaired. Named after `location`. */
export const SHIPYARDS: { location: string; x: number; z: number; radius: number }[] = [
  { location: 'takbyn', x: 45, z: -27, radius: 28 }, // Takbyn's floating dock
  { location: 'kransjon_market', x: -160, z: 60, radius: 40 },
  { location: 'djupet_rig', x: -770, z: 638, radius: 45 },
];
