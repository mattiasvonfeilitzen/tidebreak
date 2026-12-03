/**
 * Equipping weapons and apparel (pure, unit-tested).
 *
 * The equipped instance is an inventory stack tagged with `eq` ('weapon' or
 * an armor slot), split off from a larger stack when needed, so installed
 * mods always follow the exact item that is in use.
 */
import type { GameStateData, ItemStack } from '../state/GameState';
import { ITEM } from '../data';
import { add } from './inventory';
import type { ArmorSlot } from './stats';

/** Split one item off a stack (if needed) and return the single-item stack. */
export function single(inv: ItemStack[], st: ItemStack): ItemStack {
  if (st.count <= 1) return st;
  st.count--;
  const one: ItemStack = { id: st.id, count: 1 };
  if (st.mods) one.mods = { ...st.mods };
  if (st.legendary) one.legendary = st.legendary;
  if (st.condition !== undefined) one.condition = st.condition;
  inv.push(one);
  return one;
}

/** Clear an `eq` tag and merge plain stacks back together. */
export function untag(inv: ItemStack[], st: ItemStack): void {
  delete st.eq;
  if (st.mods || st.legendary || st.condition !== undefined) return;
  const i = inv.indexOf(st);
  if (i < 0) return;
  inv.splice(i, 1);
  add(inv, st.id, st.count);
}

export function equippedStack(s: GameStateData, tag: string): ItemStack | undefined {
  return s.inventory.find((x) => x.eq === tag);
}

/** Equip a weapon stack (or null for fists). Returns the equipped item id. */
export function equipWeaponStack(s: GameStateData, st: ItemStack | null): string | null {
  const cur = equippedStack(s, 'weapon');
  if (cur && cur !== st) untag(s.inventory, cur);
  if (!st) {
    s.equipped.weapon = null;
    return null;
  }
  const one = single(s.inventory, st);
  one.eq = 'weapon';
  s.equipped.weapon = one.id;
  return one.id;
}

/** Equip a weapon by item id (prefers an already-tagged or modded instance). */
export function equipWeaponId(s: GameStateData, id: string | null): string | null {
  if (!id) return equipWeaponStack(s, null);
  const st = s.inventory.find((x) => x.id === id && x.eq === 'weapon') ?? s.inventory.find((x) => x.id === id && x.mods) ?? s.inventory.find((x) => x.id === id);
  return equipWeaponStack(s, st ?? null);
}

/** Which armor slot an apparel stack would go into (arms/legs: first free side). */
export function slotFor(s: GameStateData, st: ItemStack): ArmorSlot | null {
  const a = ITEM.get(st.id)?.apparel;
  if (!a) return null;
  if (a.slot === 'arm') return equippedStack(s, 'armL') ? (equippedStack(s, 'armR') ? 'armL' : 'armR') : 'armL';
  if (a.slot === 'leg') return equippedStack(s, 'legL') ? (equippedStack(s, 'legR') ? 'legL' : 'legR') : 'legL';
  return a.slot;
}

/** Wear an apparel stack; replaces whatever was in its slot. Returns the slot used. */
export function wear(s: GameStateData, st: ItemStack): ArmorSlot | null {
  const slot = slotFor(s, st);
  if (!slot) return null;
  const old = equippedStack(s, slot);
  if (old === st) return slot;
  if (old) untag(s.inventory, old);
  const one = single(s.inventory, st);
  one.eq = slot;
  s.equipped.armor[slot] = one.id;
  return slot;
}

export function takeOff(s: GameStateData, st: ItemStack): void {
  if (!st.eq || st.eq === 'weapon') return;
  s.equipped.armor[st.eq] = null;
  untag(s.inventory, st);
}
