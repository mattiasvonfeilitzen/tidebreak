/**
 * Legendary effects. Legendary enemies drop a weapon or armor piece with one
 * of these; unique named weapons carry one built in. Text: legendary.<id>.name
 * (a prefix such as "Tidvattnets") and legendary.<id>.desc.
 */
import type { LegendaryDef } from './types';

export const LEGENDARIES: LegendaryDef[] = [
  // weapons
  { id: 'tidal', kind: 'weapon', effect: 'tidal' }, // +40 % damage while you or the target are in water
  { id: 'toxic', kind: 'weapon', effect: 'toxic' }, // +35 % as extra toxin damage
  { id: 'storm', kind: 'weapon', effect: 'storm' }, // 25 % chance an arc jumps to a nearby enemy
  { id: 'leech', kind: 'weapon', effect: 'leech' }, // heals 4 HP per hit
  { id: 'merciless', kind: 'weapon', effect: 'merciless' }, // +50 % against unhurt targets
  { id: 'explosive', kind: 'weapon', effect: 'explosive' }, // small blast on every hit
  { id: 'rapid', kind: 'weapon', weapon: { rateMul: 1.25, reloadMul: 0.8 } },
  { id: 'piercing', kind: 'weapon', stats: { armorPen: 0.3 } },
  // armor
  { id: 'reef', kind: 'armor', stats: { 'dr.ballistic': 6, 'dr.energy': 6, swimSpeed: 0.1 } },
  { id: 'saltskin', kind: 'armor', stats: { toxinRes: 0.15, 'dr.toxin': 10 } },
  { id: 'shade', kind: 'armor', stats: { sneak: 0.15 } },
  { id: 'hardened', kind: 'armor', stats: { 'dr.ballistic': 8, 'dr.energy': 8, 'dr.electric': 8 } },
  { id: 'deepdiver', kind: 'armor', stats: { oxygen: 20, safeDepth: 6 } },
  { id: 'packmule', kind: 'armor', stats: { carry: 20 } },
];
