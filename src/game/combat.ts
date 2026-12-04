/**
 * Damage model (pure, unit-tested).
 *
 *   final = base × attributeScale × partMul × weakness × difficulty × crit
 *           − armor (damage-threshold style, never below 20 % of raw)
 */
import type { DamageType, EnemyDef, WeaponDef } from '../data/types';
import type { Difficulty } from '../core/Settings';
import { DIFFICULTY } from '../core/Settings';
import type { AttributeId } from '../state/GameState';

export type BodyPart = 'head' | 'torso' | 'arm' | 'leg';
export const PART_MUL: Record<BodyPart, number> = { head: 2.0, torso: 1.0, arm: 0.75, leg: 0.75 };

export interface Attacker {
  attributes: Record<AttributeId, number>;
  /** Flat % bonus from perks for this weapon class. */
  perkBonus?: number;
}

export function applyArmor(raw: number, armor: number): number {
  if (raw <= 0) return 0;
  return Math.max(raw * 0.2, raw - armor);
}

/** Damage the player deals to an enemy. */
export function playerDamage(w: WeaponDef, att: Attacker, target: EnemyDef, part: BodyPart, difficulty: Difficulty, crit = false, typeOverride?: DamageType): number {
  const type = typeOverride ?? w.damageType;
  const attr = att.attributes[w.scale];
  const scale = 1 + (attr - 1) * 0.05; // +5 % per point above 1
  const perk = 1 + (att.perkBonus ?? 0);
  const weak = target.weakness?.[type] ?? 1;
  const raw = w.damage * scale * perk * PART_MUL[part] * weak * DIFFICULTY[difficulty].dmgDealt * (crit ? 2 : 1);
  return applyArmor(raw, target.armor[type] ?? 0);
}

/**
 * The player's armour works on the ratio of hit to armour rather than as a
 * threshold: a full plate set makes a raider's pistol sting instead of
 * tickle, and still takes the worst out of a leviathan's bite. Never below
 * 20 % of the raw hit, like the enemies' armour.
 */
export function playerArmor(raw: number, armor: number): number {
  if (raw <= 0) return 0;
  if (armor <= 0) return raw;
  return raw * Math.max(0.2, raw / (raw + armor));
}

/** Damage an enemy deals to the player. `armor` is the player's total DR for that type. */
export function enemyDamage(base: number, type: DamageType, armor: number, difficulty: Difficulty, inWater: boolean): number {
  let raw = base * DIFFICULTY[difficulty].dmgTaken;
  if (type === 'electric' && inWater) raw *= 1.75; // electricity + water = bad
  return playerArmor(raw, armor);
}

/**
 * Enemies grow with their level beyond their named variants (3 % health and
 * damage per level), so a zone's level band means something. Bosses are
 * tuned by hand for where they stand and do not scale.
 */
export function levelScale(level: number, boss = false): number {
  return boss ? 1 : 1 + 0.03 * (Math.max(1, level) - 1);
}

/** Toxin reduces max HP one-for-one (Fallout radiation style), never below 10. */
export function maxHp(endurance: number, level: number, toxin: number, bonus = 0): { base: number; effective: number } {
  const base = 80 + endurance * 5 + (level - 1) * (2.5 + endurance * 0.5) + bonus;
  return { base, effective: Math.max(10, base - toxin) };
}

/** Hit chance in Fokus-läge for a body part at a distance. */
export function focusHitChance(precision: number, distance: number, part: BodyPart, weaponRange: number): number {
  const sizeMul: Record<BodyPart, number> = { torso: 1, head: 0.55, arm: 0.65, leg: 0.7 };
  const base = 0.55 + precision * 0.04;
  const falloff = Math.max(0, 1 - distance / (weaponRange * 1.1));
  return Math.max(0.05, Math.min(0.95, base * sizeMul[part] * (0.35 + 0.65 * falloff)));
}

export function xpForLevel(level: number): number {
  // XP needed to reach `level` (level 1 = 0). Fallout 4-ish curve.
  return Math.round((25 * (3 * level + 2) * (level - 1)) / 1);
}

export function levelForXp(xp: number): number {
  let l = 1;
  while (xpForLevel(l + 1) <= xp) l++;
  return l;
}
