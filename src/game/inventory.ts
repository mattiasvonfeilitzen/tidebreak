/**
 * Inventory operations as pure functions over GameStateData, so they are
 * trivially unit-testable and shared by player, containers and vendors.
 */
import type { GameStateData, ItemStack } from '../state/GameState';
import { ITEM, ITEMS_LIST, LEGENDARIES, item, lootTable } from '../data';
import type { Component } from '../data/types';
import type { Rng } from '../core/Rng';
import { derive, carryCapacityOf } from './stats';

export function count(inv: ItemStack[], id: string): number {
  let n = 0;
  for (const s of inv) if (s.id === id) n += s.count;
  return n;
}

/** Add items; stacks identical unmodded items. */
export function add(inv: ItemStack[], id: string, n = 1, extra?: Partial<ItemStack>): void {
  if (n <= 0) return;
  if (!extra) {
    const s = inv.find((x) => x.id === id && !x.mods && !x.legendary && x.condition === undefined && !x.eq);
    if (s) {
      s.count += n;
      return;
    }
  }
  inv.push({ id, count: n, ...extra });
}

/** Remove up to n items (unequipped, unmodded stacks first); returns how many were removed. */
export function remove(inv: ItemStack[], id: string, n = 1): number {
  let left = n;
  const order = inv
    .map((s, i) => ({ s, i, pri: (s.eq ? 2 : 0) + (s.mods ? 1 : 0) }))
    .filter((x) => x.s.id === id)
    .sort((a, b) => a.pri - b.pri || b.i - a.i);
  for (const { s } of order) {
    if (left <= 0) break;
    const take = Math.min(s.count, left);
    s.count -= take;
    left -= take;
  }
  for (let i = inv.length - 1; i >= 0; i--) if (inv[i]!.count <= 0) inv.splice(i, 1);
  return n - left;
}

export function weight(inv: ItemStack[]): number {
  let w = 0;
  for (const s of inv) w += (ITEM.get(s.id)?.weight ?? 0) * s.count;
  return Math.round(w * 10) / 10;
}

export function value(inv: ItemStack[]): number {
  let v = 0;
  for (const s of inv) v += (ITEM.get(s.id)?.value ?? 0) * s.count;
  return v;
}

/** Carry capacity (Styrka, perks, apparel, buffs). */
export function carryCapacity(state: GameStateData): number {
  return carryCapacityOf(derive(state));
}

/** Total component units available from junk + loose components. */
export function componentsAvailable(inv: ItemStack[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of inv) {
    const d = ITEM.get(s.id);
    if (!d) continue;
    if (d.componentOf) out[d.componentOf] = (out[d.componentOf] ?? 0) + s.count;
    if (d.category === 'junk' && d.components) for (const [c, n] of Object.entries(d.components)) out[c] = (out[c] ?? 0) + n * s.count;
  }
  return out;
}

export function canAfford(inv: ItemStack[], cost: Partial<Record<Component, number>>): boolean {
  const have = componentsAvailable(inv);
  return Object.entries(cost).every(([c, n]) => (have[c] ?? 0) >= (n ?? 0));
}

/**
 * Pay a component cost. Uses loose components first, then breaks down junk,
 * cheapest-per-needed-unit first; leftovers from scrapped junk are returned
 * as loose components (Fallout 4 behaviour). Returns false (and changes
 * nothing) if unaffordable.
 */
export function payComponents(inv: ItemStack[], cost: Partial<Record<Component, number>>): boolean {
  if (!canAfford(inv, cost)) return false;
  const need: Record<string, number> = {};
  for (const [c, n] of Object.entries(cost)) if (n) need[c] = n;
  // 1. loose components
  for (const c of Object.keys(need)) {
    const looseId = `c_${c}`;
    need[c]! -= remove(inv, looseId, need[c]!);
  }
  // 2. scrap junk
  const leftovers: Record<string, number> = {};
  while (Object.values(need).some((n) => n > 0)) {
    let best: ItemStack | null = null;
    let bestScore = -Infinity;
    for (const s of inv) {
      const d = ITEM.get(s.id);
      if (d?.category !== 'junk' || !d.components) continue;
      const useful = Object.entries(d.components).reduce((a, [c, n]) => a + Math.min(n, need[c] ?? 0), 0);
      if (useful <= 0) continue;
      const score = useful / Math.max(1, d.value);
      if (score > bestScore) {
        bestScore = score;
        best = s;
      }
    }
    if (!best) return false; // shouldn't happen after canAfford
    const d = item(best.id);
    remove(inv, best.id, 1);
    for (const [c, n] of Object.entries(d.components!)) {
      const used = Math.min(n, need[c] ?? 0);
      if (need[c] !== undefined) need[c] -= used;
      if (n - used > 0) leftovers[c] = (leftovers[c] ?? 0) + n - used;
    }
  }
  for (const [c, n] of Object.entries(leftovers)) add(inv, `c_${c}`, n);
  return true;
}

/** Break a junk item into loose components. */
/**
 * Break one junk item into components. `bonus` (Skrotbladet, 0–1) is the
 * chance per component type of one extra unit; `roll` supplies the dice.
 * The number of bonus units is added to `out.extra` when given.
 */
export function scrap(inv: ItemStack[], id: string, bonus = 0, roll: () => number = Math.random, out?: { extra: number }): boolean {
  const d = ITEM.get(id);
  if (!d?.components || remove(inv, id, 1) !== 1) return false;
  let extra = 0;
  for (const [c, n] of Object.entries(d.components)) {
    const more = bonus > 0 && roll() < bonus ? 1 : 0;
    extra += more;
    add(inv, `c_${c}`, n + more);
  }
  if (out) out.extra += extra;
  return true;
}

/** Roll a loot table into item stacks. `luck` (Instinkt/perk) adds bonus rolls. */
export function rollLoot(tableId: string, rng: Rng, luck = 0): { items: ItemStack[]; caps: number } {
  const t = lootTable(tableId);
  const items: ItemStack[] = [];
  for (const g of t.guaranteed ?? []) add(items, g.item, rng.int(g.min, g.max));
  let rolls = rng.int(t.rolls[0], t.rolls[1]);
  if (luck > 0 && t.entries.length && rng.chance(Math.min(0.6, luck * 0.06))) rolls++;
  if (!t.entries.length) rolls = 0;
  for (let i = 0; i < rolls; i++) {
    const e = rng.weighted(t.entries.map((x) => [x, x.w] as const));
    add(items, e.item, rng.int(e.min ?? 1, e.max ?? 1));
  }
  const caps = t.caps ? rng.int(t.caps[0], t.caps[1]) : 0;
  return { items, caps };
}

/**
 * The drop from a legendary enemy: a weapon (60 %) or an armor piece with a
 * random legendary effect of the matching kind. Better gear unlocks with the
 * player's level (item value ≤ 80 + 30 per level). Uniques are never rolled.
 */
export function legendaryDrop(rng: Rng, level: number): ItemStack | null {
  const weapon = rng.chance(0.6);
  const cap = 80 + level * 30;
  const pool = ITEMS_LIST.filter((it) => (weapon ? !!it.weapon && !it.weapon.startsWith('u_') && it.weapon !== 'fists' : !!it.apparel && ['head', 'chest', 'arm', 'leg'].includes(it.apparel.slot)) && !it.questItem && it.value <= cap);
  const effects = LEGENDARIES.filter((l) => l.kind === (weapon ? 'weapon' : 'armor'));
  if (!pool.length || !effects.length) return null;
  const it = rng.pick(pool);
  return { id: it.id, count: 1, legendary: rng.pick(effects).id };
}
