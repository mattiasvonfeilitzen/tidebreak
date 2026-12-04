/**
 * Skärvan's rules without rendering: buying upgrades, repairs, the shared
 * cargo hold and winch salvage. Pure functions over GameStateData so they
 * can be unit tested.
 */
import type { GameStateData, ItemStack, BoatUpgrade } from '../state/GameState';
import type { Component } from '../data/types';
import { BOAT_TRACKS, boatStats } from '../data/boat';
import { ITEM } from '../data';
import { canAfford, componentsAvailable, payComponents, rollLoot, weight, add } from './inventory';
import type { Rng } from '../core/Rng';
import type { SalvageSite } from '../world/salvage';

export function cargoCapacity(s: GameStateData): number {
  return boatStats(s.boat.upgrades).cargoCap;
}

/** Components available from inventory + hold together. */
export function sharedComponents(s: GameStateData): Record<string, number> {
  const a = componentsAvailable(s.inventory),
    b = componentsAvailable(s.boat.cargo);
  for (const [k, v] of Object.entries(b)) a[k] = (a[k] ?? 0) + v;
  return a;
}

/**
 * Pay a component cost from inventory and hold together (the hold is used
 * first). Returns false and changes nothing when unaffordable.
 */
/** Can the inventory and the hold together cover a component cost? */
export function canAffordShared(s: GameStateData, cost: Partial<Record<Component, number>>): boolean {
  const have = sharedComponents(s);
  return Object.entries(cost).every(([c, n]) => (have[c] ?? 0) >= (n ?? 0));
}

export function payShared(s: GameStateData, cost: Partial<Record<Component, number>>): boolean {
  type Tagged = ItemStack & { _hold?: boolean };
  // Hold last in the list: inventory.remove() takes from the end, so parts on board go first.
  const tagged: Tagged[] = [...s.inventory.map((x) => ({ ...x })), ...s.boat.cargo.map((x) => ({ ...x, _hold: true }))];
  if (!canAfford(tagged, cost)) return false;
  if (!payComponents(tagged, cost)) return false;
  s.inventory.length = 0;
  s.boat.cargo.length = 0;
  for (const x of tagged) {
    const { _hold, ...st } = x;
    (_hold ? s.boat.cargo : s.inventory).push(st);
  }
  return true;
}

export type UpgradeCheck = { ok: true } | { ok: false; reason: 'max' | 'level' | 'caps' | 'components'; need?: number };

export function upgradeStatus(s: GameStateData, track: BoatUpgrade): UpgradeCheck {
  const cur = s.boat.upgrades[track];
  const def = BOAT_TRACKS.find((t) => t.id === track)!;
  const next = def.levels[cur];
  if (!next) return { ok: false, reason: 'max' };
  if (s.player.level < next.level) return { ok: false, reason: 'level', need: next.level };
  if (s.caps < next.caps) return { ok: false, reason: 'caps' };
  const have = sharedComponents(s);
  if (!Object.entries(next.cost).every(([c, n]) => (have[c] ?? 0) >= (n ?? 0))) return { ok: false, reason: 'components' };
  return { ok: true };
}

/** Buy the next level of a track. Keeps the hull's damage fraction. */
export function buyUpgrade(s: GameStateData, track: BoatUpgrade): boolean {
  if (!upgradeStatus(s, track).ok) return false;
  const next = BOAT_TRACKS.find((t) => t.id === track)!.levels[s.boat.upgrades[track]]!;
  if (!payShared(s, next.cost)) return false;
  s.caps -= next.caps;
  s.boat.upgrades[track]++;
  return true;
}

/** Caps to fully repair the hull: half a cap per missing hull point. */
export function repairCost(s: GameStateData): number {
  const missing = (1 - s.boat.hp) * boatStats(s.boat.upgrades).maxHp;
  return Math.ceil(missing * 0.5);
}

export function repair(s: GameStateData): boolean {
  const c = repairCost(s);
  if (c <= 0 || s.caps < c) return false;
  s.caps -= c;
  s.boat.hp = 1;
  return true;
}

/**
 * Move one stack (or `n` of it) between inventory and hold. Equipped items
 * stay put; the hold has a weight cap. Returns how many moved.
 */
export function transfer(s: GameStateData, dir: 'store' | 'take', index: number, n = Infinity): number {
  return transferBetween(s.inventory, s.boat.cargo, cargoCapacity(s), dir, index, n);
}

/** Move a stack between the player's pack and another container with a weight limit. */
export function transferBetween(inv: ItemStack[], other: ItemStack[], capacity: number, dir: 'store' | 'take', index: number, n = Infinity): number {
  const from = dir === 'store' ? inv : other;
  const to = dir === 'store' ? other : inv;
  const st = from[index];
  if (!st || st.eq) return 0;
  const def = ITEM.get(st.id);
  if (!def || def.category === 'quest') return 0;
  let k = Math.min(n, st.count);
  if (dir === 'store' && def.weight > 0) {
    const room = capacity - weight(other);
    k = Math.min(k, Math.floor((room + 1e-6) / def.weight));
  }
  if (k <= 0) return 0;
  const { count: _c, ...extra } = st;
  void _c;
  const plain = !st.mods && !st.legendary && st.condition === undefined;
  if (plain) add(to, st.id, k);
  else to.push({ ...extra, count: k });
  st.count -= k;
  if (st.count <= 0) from.splice(index, 1);
  return k;
}

/** Store every junk/component stack that fits. Returns the number of items moved. */
export function storeJunk(s: GameStateData): number {
  let moved = 0;
  for (let i = s.inventory.length - 1; i >= 0; i--) {
    const st = s.inventory[i]!;
    const d = ITEM.get(st.id);
    if (!d || (d.category !== 'junk' && d.category !== 'component')) continue;
    moved += transfer(s, 'store', i);
  }
  return moved;
}

export type SalvageCheck = { ok: true } | { ok: false; reason: 'done' | 'winch' | 'deep'; max?: number };

export function salvageStatus(s: GameStateData, site: SalvageSite, waterLevel: number): SalvageCheck {
  if (s.world.salvaged.includes(site.id)) return { ok: false, reason: 'done' };
  const max = boatStats(s.boat.upgrades).winchDepth;
  if (max <= 0) return { ok: false, reason: 'winch' };
  if (waterLevel - site.floor > max) return { ok: false, reason: 'deep', max };
  return { ok: true };
}

/**
 * Lift a wreck's cargo: items go to the hold while it has room, the rest to
 * the player's inventory. Returns what was lifted and how much overflowed.
 */
export function salvage(s: GameStateData, site: SalvageSite, waterLevel: number, rng: Rng, luck = 0): { items: ItemStack[]; caps: number; overflow: number } | null {
  if (!salvageStatus(s, site, waterLevel).ok) return null;
  s.world.salvaged.push(site.id);
  const loot = rollLoot(site.loot, rng, luck);
  let overflow = 0;
  for (const it of loot.items) {
    const w = ITEM.get(it.id)?.weight ?? 0;
    const room = cargoCapacity(s) - weight(s.boat.cargo);
    const fit = w > 0 ? Math.max(0, Math.min(it.count, Math.floor((room + 1e-6) / w))) : it.count;
    if (fit > 0) add(s.boat.cargo, it.id, fit);
    if (it.count - fit > 0) {
      add(s.inventory, it.id, it.count - fit);
      overflow += it.count - fit;
    }
  }
  s.caps += loot.caps;
  return { ...loot, overflow };
}
