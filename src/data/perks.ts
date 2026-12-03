/**
 * The perk board: 6 attribute columns × 6 rows = 36 perks.
 * A perk at row R needs the column's attribute ≥ R; higher ranks need a
 * player level. Each rank's `stats` are added on top of the previous ranks.
 * Stat keys are documented in game/stats.ts.
 * Text: perks.<id>.name, perks.<id>.r1 … r4.
 */
import type { PerkDef } from './types';

const L2 = [1, 10];
const L3 = [1, 8, 18];
const L4 = [1, 10, 22, 35];

function ranks(levels: number[], per: (rank: number) => Record<string, number>): PerkDef['ranks'] {
  return levels.map((level, i) => ({ level, stats: per(i + 1) }));
}

export const PERKS: PerkDef[] = [
  // ------------------------------------------------------------ Styrka
  { id: 'brawler', attr: 'str', row: 1, ranks: ranks(L3, () => ({ 'dmg.melee': 0.2 })) },
  { id: 'packmule', attr: 'str', row: 2, ranks: ranks(L2, () => ({ carry: 25 })) },
  { id: 'armorer', attr: 'str', row: 3, ranks: ranks(L4, () => ({ 'craft.armor': 1 })) },
  { id: 'shotgunner', attr: 'str', row: 4, ranks: ranks(L3, () => ({ 'dmg.shotgun': 0.2, 'dmg.thrown': 0.1 })) },
  { id: 'heavygunner', attr: 'str', row: 5, ranks: ranks(L3, () => ({ 'dmg.heavy': 0.2 })) },
  { id: 'anchor', attr: 'str', row: 6, ranks: ranks(L3, () => ({ 'dr.ballistic': 6, 'dr.energy': 6, 'dmg.melee': 0.1 })) },

  // ------------------------------------------------------------ Uthållighet
  { id: 'freediver', attr: 'end', row: 1, ranks: ranks(L3, () => ({ oxygen: 15, swimSpeed: 0.1 })) },
  { id: 'leadbelly', attr: 'end', row: 2, ranks: ranks(L2, () => ({ foodToxin: -0.5 })) },
  { id: 'toughness', attr: 'end', row: 3, ranks: ranks(L4, () => ({ 'dr.ballistic': 8 })) },
  { id: 'saltblood', attr: 'end', row: 4, ranks: ranks(L3, () => ({ toxinRes: 0.15, 'dr.toxin': 5 })) },
  { id: 'lifegiver', attr: 'end', row: 5, ranks: ranks(L3, () => ({ hpMax: 20 })) },
  { id: 'deepdiver', attr: 'end', row: 6, ranks: ranks(L2, () => ({ oxygen: 20, safeDepth: 15, 'dr.toxin': 10 })) },

  // ------------------------------------------------------------ Precision
  { id: 'gunslinger', attr: 'pre', row: 1, ranks: ranks(L3, () => ({ 'dmg.pistol': 0.2 })) },
  { id: 'rifleman', attr: 'pre', row: 2, ranks: ranks(L3, () => ({ 'dmg.rifle': 0.2, 'dmg.smg': 0.1 })) },
  { id: 'harpooner', attr: 'pre', row: 3, ranks: ranks(L3, () => ({ 'dmg.harpoon': 0.2, reload: 0.1 })) },
  { id: 'steadyhand', attr: 'pre', row: 4, ranks: ranks(L2, () => ({ spread: -0.2, recoil: -0.15 })) },
  { id: 'sniper', attr: 'pre', row: 5, ranks: ranks(L3, () => ({ focusHit: 0.06 })) },
  { id: 'penetrator', attr: 'pre', row: 6, ranks: ranks(L2, () => ({ armorPen: 0.2 })) },

  // ------------------------------------------------------------ Teknik
  { id: 'gunsmith', attr: 'tec', row: 1, ranks: ranks(L4, () => ({ 'craft.weapon': 1 })) },
  { id: 'hacker', attr: 'tec', row: 2, ranks: ranks(L3, () => ({ hack: 1 })) },
  { id: 'locksmith', attr: 'tec', row: 3, ranks: ranks(L3, () => ({ lock: 1 })) },
  { id: 'electrician', attr: 'tec', row: 4, ranks: ranks(L3, () => ({ 'dmgType.electric': 0.2, 'dmg.energy': 0.1, 'craft.electronics': 1 })) },
  { id: 'chemist', attr: 'tec', row: 5, ranks: ranks(L3, () => ({ 'craft.chem': 1, buffTime: 0.25 })) },
  { id: 'corephysicist', attr: 'tec', row: 6, ranks: ranks(L3, () => ({ 'dmg.energy': 0.1, 'dr.electric': 10, coreDrain: -0.25 })) },

  // ------------------------------------------------------------ Karisma
  { id: 'negotiator', attr: 'cha', row: 1, ranks: ranks(L3, () => ({ prices: 0.08 })) },
  { id: 'charmer', attr: 'cha', row: 2, ranks: ranks(L2, () => ({ speech: 1 })) },
  { id: 'leader', attr: 'cha', row: 3, ranks: ranks(L3, () => ({ settlerHappiness: 8 })) },
  { id: 'seawolf', attr: 'cha', row: 4, ranks: ranks(L3, () => ({ swimSpeed: 0.08, boatSpeed: 0.1, boatArmor: 10 })) },
  { id: 'quartermaster', attr: 'cha', row: 5, ranks: ranks(L2, () => ({ vendorCaps: 0.5, settlementSupply: 1 })) },
  { id: 'inspirer', attr: 'cha', row: 6, ranks: ranks(L3, () => ({ xp: 0.05, companionDmg: 0.15 })) },

  // ------------------------------------------------------------ Instinkt
  { id: 'salvager', attr: 'ins', row: 1, ranks: ranks(L3, () => ({ loot: 1 })) },
  { id: 'silent', attr: 'ins', row: 2, ranks: ranks(L3, () => ({ sneak: 0.15 })) },
  { id: 'medic', attr: 'ins', row: 3, ranks: ranks(L3, () => ({ heal: 0.25, limbHeal: 0.25 })) },
  { id: 'critical', attr: 'ins', row: 4, ranks: ranks(L3, () => ({ crit: 0.03, critDmg: 0.25 })) },
  { id: 'sneakattack', attr: 'ins', row: 5, ranks: ranks(L3, () => ({ sneakDmg: 0.5 })) },
  { id: 'focused', attr: 'ins', row: 6, ranks: ranks(L3, () => ({ focusMax: 15, focusRegen: 0.15, focusCost: -0.1 })) },
];
