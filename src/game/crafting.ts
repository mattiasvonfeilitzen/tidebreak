/**
 * Crafting and modding (pure, unit-tested).
 *
 * Recipes and mods cost components; loose components are used first, then
 * junk is broken down automatically (inventory.payComponents), Skärvan's hold
 * first (boatLogic.payShared). Some need a
 * perk rank. Replacing a mod discards the old part.
 */
import type { GameStateData, ItemStack } from '../state/GameState';
import type { ModDef, RecipeDef, Component } from '../data/types';
import { ITEM, MOD, MODS, RECIPES, WEAPON } from '../data';
import { add, count, remove } from './inventory';
import { canAffordShared, payShared, sharedComponents } from './boatLogic';
import { single } from './equipment';

export interface CraftStatus {
  ok: boolean;
  /** Missing perk requirement, if any. */
  perk: { id: string; rank: number } | null;
  missingComponents: Partial<Record<Component, number>>;
  missingItems: { id: string; count: number }[];
}

function hasPerk(s: GameStateData, p: { id: string; rank: number } | undefined): boolean {
  return !p || (s.player.perks[p.id] ?? 0) >= p.rank;
}

function missing(s: GameStateData, cost: Partial<Record<Component, number>>): Partial<Record<Component, number>> {
  const have = sharedComponents(s);
  const out: Partial<Record<Component, number>> = {};
  for (const [c, n] of Object.entries(cost) as [Component, number][]) if ((have[c] ?? 0) < n) out[c] = n - (have[c] ?? 0);
  return out;
}

export function recipeStatus(s: GameStateData, r: RecipeDef): CraftStatus {
  const perk = hasPerk(s, r.perk) ? null : r.perk!;
  // Ingredient items that are also junk would be double-counted as components;
  // recipes only use non-junk ingredients, so a plain count is correct.
  const missingItems = (r.items ?? []).filter((x) => count(s.inventory, x.id) < x.count).map((x) => ({ id: x.id, count: x.count - count(s.inventory, x.id) }));
  const missingComponents = missing(s, r.cost);
  return { ok: !perk && !missingItems.length && !Object.keys(missingComponents).length, perk, missingComponents, missingItems };
}

export function recipesFor(bench: string): RecipeDef[] {
  return RECIPES.filter((r) => r.bench === bench);
}

/** Craft once. Returns false (changing nothing) if not possible. */
export function craft(s: GameStateData, r: RecipeDef): boolean {
  if (!recipeStatus(s, r).ok) return false;
  for (const x of r.items ?? []) remove(s.inventory, x.id, x.count);
  if (!payShared(s, r.cost)) return false;
  add(s.inventory, r.out, r.count ?? 1);
  return true;
}

// ------------------------------------------------------------------ mods

/** Mod slots of an item stack (weapon slots or armor mod slots). */
export function modSlots(st: ItemStack): string[] {
  const d = ITEM.get(st.id);
  if (d?.weapon) return WEAPON.get(d.weapon)?.slots ?? [];
  return d?.apparel?.modSlots ?? [];
}

/** Mods that fit a stack's slot. */
export function modsFor(st: ItemStack, slot: string): ModDef[] {
  const d = ITEM.get(st.id);
  if (!d) return [];
  if (d.weapon) {
    // Unique weapons take the mods of the weapon they are built on.
    const base = WEAPON.get(d.weapon)?.base;
    return MODS.filter((m) => m.kind === 'weapon' && m.slot === slot && (m.fits.includes(d.weapon!) || (!!base && m.fits.includes(base))));
  }
  if (d.apparel) return MODS.filter((m) => m.kind === 'armor' && m.slot === slot && m.fits.includes(d.apparel!.slot));
  return [];
}

export function modStatus(s: GameStateData, m: ModDef): CraftStatus {
  const perk = hasPerk(s, m.perk) ? null : m.perk!;
  const missingComponents = missing(s, m.cost);
  return { ok: !perk && !Object.keys(missingComponents).length, perk, missingComponents, missingItems: [] };
}

/**
 * Install a mod on (one item of) a stack. Returns the modified stack, or null.
 * Pass modId null to restore the stock part (free).
 */
export function installMod(s: GameStateData, st: ItemStack, slot: string, modId: string | null): ItemStack | null {
  if (!s.inventory.includes(st) || !modSlots(st).includes(slot)) return null;
  if (modId === null) {
    if (!st.mods?.[slot]) return st;
    const one = single(s.inventory, st);
    delete one.mods![slot];
    if (!Object.keys(one.mods!).length) delete one.mods;
    return one;
  }
  const m = MOD.get(modId);
  if (!m || m.slot !== slot || !modsFor(st, slot).includes(m)) return null;
  if (st.mods?.[slot] === modId) return st;
  if (!modStatus(s, m).ok || !canAffordShared(s, m.cost)) return null;
  // Split first so payComponents can't consume the item being modded (it isn't junk anyway).
  const one = single(s.inventory, st);
  if (!payShared(s, m.cost)) return null;
  one.mods = { ...(one.mods ?? {}), [slot]: modId };
  return one;
}
