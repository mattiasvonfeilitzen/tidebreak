/**
 * Settlements the player can own and build in. Contract: docs/SETTLEMENTS.md.
 * Simulation: game/settlementSim.ts; build mode: game/Settlement.ts.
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
];
