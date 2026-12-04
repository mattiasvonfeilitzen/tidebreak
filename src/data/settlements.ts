/**
 * Settlements the player can own and build in. Contract: docs/SETTLEMENTS.md.
 * Simulation: game/settlementSim.ts; build mode: game/Settlement.ts.
 * The build area is a square of ±`half` around the location's pos; each
 * prefab (world/prefabs.ts, world/zonePrefabs.ts) has a flat deck at pos[1].
 * Offsets in `dock` and `spots` are relative to the location's pos.
 */
import type { SettlementDef } from './types';

export const SETTLEMENT_DEFS: SettlementDef[] = [
  {
    id: 'takbyn',
    location: 'takbyn',
    half: 15.5,
    minY: -1,
    maxY: 8,
    residents: ['hedda', 'tomas', 'bosse', 'nell'],
    maxSettlers: 12,
    danger: 0.25,
    dock: [-22, -10, 6],
    spots: [
      [2, 0, 4],
      [-3, 0, 6],
      [5, 0, -4],
      [-6, 0, -2],
      [0, 0, -8],
      [8, 0, 2],
    ],
  },
  {
    // Deck 24 × 24 m at y 3 (above high tide); the area reaches 5.5 m out over the water for floaters.
    id: 'pontonen',
    location: 'pontonen',
    residents: ['st_pontonen_edvin'],
    half: 17.5,
    minY: -4,
    maxY: 9,
    claim: { flag: 'settlement:pontonen' },
    maxSettlers: 10,
    danger: 0.3,
    dock: [-24, -3, -6],
    spots: [
      [2, 0, 3],
      [-3, 0, 6],
      [6, 0, -3],
      [-4, 0, -1],
      [0, 0, -6],
      [8, 0, 6],
      [-8, 0, 9],
    ],
  },
  {
    // Foredeck 28 × 22 m at y 5; the area takes in 3 m of water on both sides for floaters.
    id: 'sigrid',
    location: 'sigrid',
    residents: ['st_sigrid_agnes'],
    half: 14,
    minY: -5.5,
    maxY: 8,
    claim: { flag: 'settlement:sigrid' },
    maxSettlers: 12,
    danger: 0.45,
    dock: [27, -5, 19],
    spots: [
      [0, 0, 0],
      [4, 0, 5],
      [-5, 0, 4],
      [6, 0, -5],
      [-4, 0, -6],
      [10, 0, 2],
      [-10, 0, -1],
      [2, 0, 8],
    ],
  },
  {
    // Round tank top (radius 13.6) 22 m up; the square ±9 fits inside the parapet. No water in reach.
    id: 'vattentornet',
    location: 'vattentornet',
    residents: ['st_vattentornet_doris', 'st_vattentornet_vendela'],
    half: 9,
    minY: -0.5,
    maxY: 7,
    claim: { flag: 'settlement:vattentornet' },
    maxSettlers: 8,
    danger: 0.5,
    dock: [12, -22, 6],
    spots: [
      [2, 0, 2],
      [-3, 0, 3],
      [4, 0, -4],
      [-4, 0, -2],
      [0, 0, 6],
      [6, 0, 3],
    ],
  },
  {
    // Deck 34 × 34 m on a tower 68 m up, inside a glass parapet. Late game; no water in reach.
    id: 'observationsdacket',
    location: 'observationsdacket',
    residents: ['st_observationsdacket_teodor'],
    half: 14,
    minY: -0.5,
    maxY: 8,
    claim: { flag: 'settlement:observationsdacket' },
    maxSettlers: 14,
    danger: 0.35,
    dock: [22, -68, 5],
    spots: [
      [3, 0, 2],
      [-4, 0, 4],
      [6, 0, -6],
      [-6, 0, -3],
      [0, 0, 9],
      [9, 0, 5],
      [-9, 0, 8],
      [2, 0, -10],
    ],
  },
];
