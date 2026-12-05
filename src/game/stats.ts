/**
 * Derived character statistics (pure, unit-tested).
 *
 * Every numeric modifier in the game – perk ranks, worn apparel, armor mods
 * and timed buffs – is a `StatMods` map. They are summed here into one
 * table, from which all gameplay numbers are derived.
 *
 * Stat keys (values add up):
 *   attr.<id>          +attribute points (str/end/pre/tec/cha/ins)
 *   dmg.<class>        +fraction damage with a weapon class (pistol, rifle, melee, harpoon, thrown, …)
 *   dmg.all            +fraction damage with everything
 *   dmgType.<type>     +fraction damage of a damage type (electric, energy, …)
 *   dr.<type>          damage resistance (ballistic, energy, toxin, electric)
 *   carry              +kg carry weight          hpMax          +max HP
 *   oxygen             +seconds of air           swimSpeed      +fraction swim speed
 *   safeDepth          +metres before pressure damage (phase 3 dive zones)
 *   toxinRes           fraction less Toxin taken foodToxin      fraction change of Toxin from food/water
 *   spread / recoil    fraction change           reload         fraction faster reloads
 *   crit / critDmg     +crit chance / +crit damage fraction
 *   armorPen           fraction of enemy armor ignored
 *   focusMax / focusRegen / focusCost / focusHit   Fokus-läge
 *   hack / lock        hacking / lockpicking skill rank (0–3)
 *   craft.<bench>      crafting rank per bench (weapon, armor, chem, electronics)
 *   prices             fraction better trade prices   vendorCaps     +fraction vendor caps
 *   speech             +Karisma for dialogue checks
 *   loot               extra loot luck               sneak          fraction less visible
 *   sneakDmg           +sneak attack multiplier      heal / limbHeal  healing item efficiency
 *   buffTime           fraction longer chem buffs    xp             +fraction XP
 *   scrap              chance of a bonus component per type when scrapping (magazines)
 *   settlerHappiness / settlementSupply             settlement bonuses
 *   boatSpeed / boatArmor / coreDrain / companionDmg  used by later systems (boat, suit, companions)
 */
import { suitStats } from './suit';
import { ATTRIBUTES, type AttributeId, type GameStateData, type ItemStack } from '../state/GameState';
import { ITEM, PERK, MOD, BUFF, LEGENDARY, COMPANION, MAGAZINE } from '../data';
import { modEffect } from '../data/companions';
import type { DamageType, StatMods, WeaponDef, ModDef } from '../data/types';

export const DAMAGE_TYPES: readonly DamageType[] = ['ballistic', 'energy', 'toxin', 'electric'];

/** Equipment slots for worn items. Arms and legs are worn per limb. */
export const ARMOR_SLOTS = ['under', 'outfit', 'head', 'chest', 'armL', 'armR', 'legL', 'legR'] as const;
export type ArmorSlot = (typeof ARMOR_SLOTS)[number];

export function addMods(into: Record<string, number>, m: StatMods | undefined, mul = 1): void {
  if (!m) return;
  for (const [k, v] of Object.entries(m)) if (v) into[k] = (into[k] ?? 0) + v * mul;
}

/** Summed bonuses from every magazine issue read (data/magazines.ts). */
export function magazineStats(s: GameStateData): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of s.player.read ?? []) {
    const m = ITEM.get(id)?.magazine;
    const series = m ? MAGAZINE.get(m.series) : undefined;
    if (series) addMods(out, series.per);
  }
  return out;
}

/** Summed stat modifiers from perk ranks. */
export function perkStats(s: GameStateData): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, rank] of Object.entries(s.player.perks)) {
    const p = PERK.get(id);
    if (!p) continue;
    for (let r = 0; r < Math.min(rank, p.ranks.length); r++) addMods(out, p.ranks[r]!.stats);
  }
  return out;
}

/** The worn stack for each armor slot (by the stack's `eq` tag). */
export function wornStacks(s: GameStateData): { slot: ArmorSlot; stack: ItemStack }[] {
  const out: { slot: ArmorSlot; stack: ItemStack }[] = [];
  for (const st of s.inventory) if (st.eq && st.eq !== 'weapon' && (ARMOR_SLOTS as readonly string[]).includes(st.eq)) out.push({ slot: st.eq as ArmorSlot, stack: st });
  return out;
}

/** Stats + damage resistance from worn apparel and its mods. */
export function apparelStats(s: GameStateData): { stats: Record<string, number>; dr: Record<DamageType, number> } {
  const stats: Record<string, number> = {};
  const dr: Record<DamageType, number> = { ballistic: 0, energy: 0, toxin: 0, electric: 0 };
  // Inside the suit only what is worn under it counts.
  const inSuit = !!s.suit?.wearing;
  for (const { slot, stack } of wornStacks(s)) {
    if (inSuit && slot !== 'under') continue;
    const a = ITEM.get(stack.id)?.apparel;
    if (!a) continue;
    for (const t of DAMAGE_TYPES) dr[t] += a.dr[t] ?? 0;
    addMods(stats, a.stats);
    const leg = stack.legendary ? LEGENDARY.get(stack.legendary) : undefined;
    if (leg?.kind === 'armor') {
      for (const t of DAMAGE_TYPES) dr[t] += leg.stats?.[`dr.${t}`] ?? 0;
      addMods(stats, Object.fromEntries(Object.entries(leg.stats ?? {}).filter(([k]) => !k.startsWith('dr.'))));
    }
    for (const modId of Object.values(stack.mods ?? {})) {
      const m = MOD.get(modId);
      if (!m?.armor) continue;
      for (const t of DAMAGE_TYPES) dr[t] += m.armor.dr?.[t] ?? 0;
      addMods(stats, m.armor.stats);
    }
  }
  return { stats, dr };
}

/** Stats from active timed buffs (chems, food). */
export function buffStats(s: GameStateData): Record<string, number> {
  const out: Record<string, number> = {};
  for (const b of s.player.buffs ?? []) if (b.t > 0) addMods(out, BUFF.get(b.id)?.stats);
  return out;
}

export interface Derived {
  /** Everything summed. */
  mods: Record<string, number>;
  /** Effective attributes (base + bonuses), 1–15. */
  attrs: Record<AttributeId, number>;
  dr: Record<DamageType, number>;
}

/** Unlocked companion perks plus the travelling companion's bonus. */
export function companionStats(s: GameStateData): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, c] of Object.entries(s.companions)) {
    const def = COMPANION.get(id);
    if (!def) continue;
    if (c.perk) addMods(out, def.perk);
    if (c.active) {
      addMods(out, def.active);
      addMods(out, modEffect(c.mods).stats);
    }
  }
  return out;
}

export function derive(s: GameStateData): Derived {
  const mods = perkStats(s);
  const app = apparelStats(s);
  addMods(mods, app.stats);
  const suit = suitStats(s);
  addMods(mods, suit.stats);
  for (const t of DAMAGE_TYPES) app.dr[t] += suit.dr[t];
  addMods(mods, buffStats(s));
  addMods(mods, companionStats(s));
  addMods(mods, magazineStats(s));
  const attrs = {} as Record<AttributeId, number>;
  for (const a of ATTRIBUTES) attrs[a] = Math.max(1, Math.min(15, s.player.attributes[a] + (mods[`attr.${a}`] ?? 0)));
  const dr = { ...app.dr };
  for (const t of DAMAGE_TYPES) dr[t] += mods[`dr.${t}`] ?? 0;
  return { mods, attrs, dr };
}

export const stat = (d: Derived, key: string): number => d.mods[key] ?? 0;

// ------------------------------------------------------------------ derived numbers

export function carryCapacityOf(d: Derived): number {
  return 150 + d.attrs.str * 10 + stat(d, 'carry');
}
export function oxygenCapacity(d: Derived): number {
  return 45 + d.attrs.end * 5 + stat(d, 'oxygen');
}
export function focusMax(d: Derived): number {
  return 60 + d.attrs.ins * 4 + stat(d, 'focusMax');
}
export function focusRegen(d: Derived): number {
  return 5 * (1 + stat(d, 'focusRegen'));
}
/** Multiplier on Toxin taken from the environment and wounds. */
export function toxinMul(d: Derived): number {
  if (stat(d, 'toxinImmune') > 0) return 0;
  return Math.max(0.1, (1 - stat(d, 'toxinRes')) * (1 - d.attrs.end * 0.02));
}
export function critChance(d: Derived, weaponCrit = 0): number {
  return Math.min(0.6, 0.02 + d.attrs.ins * 0.01 + stat(d, 'crit') + weaponCrit);
}
/** Fraction damage bonus for a weapon class & damage type (perks, buffs). */
export function damageBonus(d: Derived, cls: string, type: DamageType): number {
  return stat(d, `dmg.${cls}`) + stat(d, 'dmg.all') + stat(d, `dmgType.${type}`);
}

/** Karisma used for dialogue checks (effective attribute + Charmör). */
export function speechCharisma(d: Derived): number {
  return d.attrs.cha + stat(d, 'speech');
}

// ------------------------------------------------------------------ weapons

/** A weapon definition with its installed mods (and perk handling) applied. */
export function effectiveWeapon(w: WeaponDef, mods: Record<string, string> | undefined, d?: Derived): WeaponDef & { critAdd: number } {
  const out: WeaponDef & { critAdd: number } = { ...w, spread: [w.spread[0], w.spread[1]], critAdd: 0 };
  for (const modId of Object.values(mods ?? {})) {
    const m: ModDef | undefined = MOD.get(modId);
    const ws = m?.weapon;
    if (!ws) continue;
    if (ws.damageMul) out.damage *= ws.damageMul;
    if (ws.rateMul) out.rate *= ws.rateMul;
    if (ws.magazineAdd) out.magazine += ws.magazineAdd;
    if (ws.magazineMul) out.magazine = Math.max(out.magazine + 1, Math.round(out.magazine * ws.magazineMul));
    if (ws.spreadMul) out.spread = [out.spread[0] * ws.spreadMul, out.spread[1] * ws.spreadMul];
    if (ws.rangeMul) out.range *= ws.rangeMul;
    if (ws.recoilMul) out.recoil *= ws.recoilMul;
    if (ws.noiseMul) out.noise *= ws.noiseMul;
    if (ws.reloadMul) out.reloadTime *= ws.reloadMul;
    if (ws.reachAdd) {
      out.reach = (out.reach ?? out.range) + ws.reachAdd;
      out.range += ws.reachAdd;
    }
    if (ws.speedMul && out.projectileSpeed) out.projectileSpeed *= ws.speedMul;
    if (ws.critAdd) out.critAdd += ws.critAdd;
    if (ws.damageType) out.damageType = ws.damageType;
    if (ws.mode) out.mode = ws.mode;
  }
  if (d) {
    const sp = Math.max(0.3, 1 + stat(d, 'spread'));
    out.spread = [out.spread[0] * sp, out.spread[1] * sp];
    out.recoil *= Math.max(0.3, 1 + stat(d, 'recoil'));
    out.reloadTime /= 1 + stat(d, 'reload');
  }
  return out;
}

// ------------------------------------------------------------------ perks

export type PerkBlock = 'ok' | 'maxed' | 'attr' | 'level' | 'points';

/** Can the player take the next rank of a perk? */
export function perkAvailability(s: GameStateData, id: string): PerkBlock {
  const p = PERK.get(id);
  if (!p) return 'maxed';
  const rank = s.player.perks[id] ?? 0;
  if (rank >= p.ranks.length) return 'maxed';
  if (s.player.attributes[p.attr] < p.row) return 'attr';
  if (s.player.level < p.ranks[rank]!.level) return 'level';
  if (s.player.perkPoints <= 0) return 'points';
  return 'ok';
}

export function takePerk(s: GameStateData, id: string): boolean {
  if (perkAvailability(s, id) !== 'ok') return false;
  s.player.perks[id] = (s.player.perks[id] ?? 0) + 1;
  s.player.perkPoints--;
  return true;
}

/** Spend a perk point on +1 attribute (max 10 base). */
export function raiseAttribute(s: GameStateData, a: AttributeId): boolean {
  if (s.player.perkPoints <= 0 || s.player.attributes[a] >= 10) return false;
  s.player.attributes[a]++;
  s.player.perkPoints--;
  return true;
}

/** Rank of a perk-derived skill (hack/lock/craft.*). */
export function skillRank(s: GameStateData, key: string): number {
  return perkStats(s)[key] ?? 0;
}

// ------------------------------------------------------------------ character creation

export const START_POINTS = 21;
export const ATTR_MIN = 1;
export const ATTR_MAX = 10;

export function attributePointsUsed(a: Record<AttributeId, number>): number {
  return ATTRIBUTES.reduce((n, k) => n + a[k], 0);
}

export function validStartAttributes(a: Record<AttributeId, number>): boolean {
  return ATTRIBUTES.every((k) => a[k] >= ATTR_MIN && a[k] <= ATTR_MAX) && attributePointsUsed(a) === START_POINTS;
}
