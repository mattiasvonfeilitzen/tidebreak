/** Timed effects from chems and food. Text: buffs.<id>. Durations in real seconds. */
import type { BuffDef } from './types';

export const BUFFS: BuffDef[] = [
  { id: 'rush', duration: 120, stats: { 'dmg.all': 0.25, reload: 0.15 } },
  { id: 'deepbreath', duration: 300, stats: { oxygen: 60 } },
  { id: 'chitin', duration: 180, stats: { 'dr.ballistic': 15, 'dr.energy': 5 } },
  { id: 'fed', duration: 600, stats: { carry: 10, hpMax: 10 } },
];
