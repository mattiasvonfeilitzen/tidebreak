/**
 * Factions and how they feel about each other. Reputation is −100..100 per
 * faction (GameState.factions); bands come from game/rules `reputation()`.
 * Text: i18n `factions.<id>` and `factionInfo.<id>`.
 */
import type { FactionDef } from './types';

export const FACTIONS: FactionDef[] = [
  // The loose league of rooftop villages. Builds, defends, shares.
  { id: 'flottan', start: 0, rivals: { konsortiet: 0.3, rostkrok: 0.2 }, joinable: true, home: 'takbyn' },
  // Military order that hoards technology. Wants EBB under lock and key.
  { id: 'tidvakt', start: 0, rivals: { barn: 0.5, konsortiet: 0.2 }, joinable: true, home: 'storm_lighthouse' },
  // The sealed arcology's elite. Took Ilse. Starts hostile: you're a trespasser.
  { id: 'konsortiet', start: -30, rivals: { flottan: 0.3, tidvakt: 0.2, barn: 0.2 }, joinable: true, home: 'arken_pier', machines: true },
  // The sea cult. Wants EBB destroyed. Keeps to itself unless provoked.
  { id: 'barn', start: -10, rivals: { tidvakt: 0.5, konsortiet: 0.3 }, joinable: true, home: 'kelp_chapel' },
  // Raiders. Hostile by default; bribes and threats can buy a truce.
  { id: 'rostkrok', start: -50, rivals: { flottan: 0.2 }, joinable: false, home: 'rost_fortress' },
];
