/**
 * Djuphavsdräkten (the deep-sea suit): an empty frame that stands somewhere in
 * the world until the player climbs in. Powered by core cells, it carries,
 * hits and dives far beyond a body. Hits land on its parts instead of the
 * player's limbs until a part breaks. Pure state logic; Game.ts places the
 * frame, drains the core and routes damage here.
 */
import type { GameStateData, ItemStack } from '../state/GameState';
import type { Component, DamageType } from '../data/types';
import { SUIT_FRAME, SUIT_MOD, SUIT_PART, SUIT_SEALED, SUIT_SLOTS, CORE_DRAIN, type SuitSlot } from '../data/suit';
import { add, count, remove } from './inventory';
import { canAffordShared, payShared } from './boatLogic';

export interface SuitPartState {
  id: string;
  hp: number;
  mod?: string;
}

export interface SuitState {
  /** Where the empty frame stands: x, y, z, yaw (null while worn). */
  at: [number, number, number, number] | null;
  wearing: boolean;
  parts: Partial<Record<SuitSlot, SuitPartState>>;
  /** Charge of the core cell in the frame, 0–100. */
  core: number;
}

export const CORE_ITEM = 'c_corecell';
/** A spent cell from the old world still holds a charge the suit can use. */
export const CORE_SPARE = 'dead_corecell';

/** Cells the player carries (loose core cells and salvaged old ones). */
export function cellCount(s: GameStateData): number {
  return count(s.inventory, CORE_ITEM) + count(s.inventory, CORE_SPARE);
}

function takeCell(s: GameStateData): boolean {
  return remove(s.inventory, CORE_ITEM, 1) > 0 || remove(s.inventory, CORE_SPARE, 1) > 0;
}

/** Where the frame waits to be found: Rostkrokarnas container yard, waiting for a buyer. */
export const SUIT_HOME = { at: 'rost_yard', offset: [6, 0, -6] as [number, number, number] };

export function suitOf(s: GameStateData): SuitState | undefined {
  return s.suit;
}

export const wearing = (s: GameStateData): boolean => !!s.suit?.wearing;

/** The frame as it is found: old torso, helmet and legs, all worn, and a sliver of charge. */
export function findFrame(s: GameStateData, at: [number, number, number, number]): SuitState {
  s.suit ??= { at, wearing: false, parts: { torso: { id: 'suit_m1_torso', hp: 40 }, head: { id: 'suit_m1_head', hp: 25 }, legL: { id: 'suit_m1_legL', hp: 30 }, legR: { id: 'suit_m1_legR', hp: 20 } }, core: 30 };
  return s.suit;
}

export function partMax(p: SuitPartState): number {
  return SUIT_PART.get(p.id)?.hp ?? 1;
}

export const intact = (p: SuitPartState | undefined): p is SuitPartState => !!p && p.hp > 0;

/** Helmet and torso whole: the suit holds its own air and pressure. */
export function sealed(st: SuitState): boolean {
  return intact(st.parts.head) && intact(st.parts.torso);
}

/** Stats and damage resistance from the suit while worn (powered: it's never worn empty). */
export function suitStats(s: GameStateData): { stats: Record<string, number>; dr: Record<DamageType, number> } {
  const stats: Record<string, number> = {};
  const dr: Record<DamageType, number> = { ballistic: 0, energy: 0, toxin: 0, electric: 0 };
  const st = s.suit;
  if (!st?.wearing) return { stats, dr };
  const plus = (o: Record<string, number> | undefined) => {
    for (const [k, v] of Object.entries(o ?? {})) stats[k] = (stats[k] ?? 0) + v;
  };
  const plusDr = (o: Partial<Record<DamageType, number>> | undefined) => {
    for (const [k, v] of Object.entries(o ?? {}) as [DamageType, number][]) dr[k] += v;
  };
  plus({ carry: SUIT_FRAME.carry, 'dmg.melee': SUIT_FRAME.melee, swimSpeed: SUIT_FRAME.swimSpeed });
  if (sealed(st)) plus(SUIT_SEALED);
  for (const slot of SUIT_SLOTS) {
    const p = st.parts[slot];
    if (!intact(p)) continue;
    const def = SUIT_PART.get(p.id);
    plusDr(def?.dr);
    plus(def?.stats);
    const m = p.mod ? SUIT_MOD.get(p.mod) : undefined;
    plusDr(m?.dr);
    plus(m?.stats);
  }
  return { stats, dr };
}

export type SuitActivity = keyof typeof CORE_DRAIN;

/**
 * Burn charge. An empty cell is swapped for a fresh one from the inventory;
 * with none left, the result is 'empty' and the player has to climb out.
 */
export function drainCore(s: GameStateData, dt: number, activity: SuitActivity, coreDrain = 0): 'ok' | 'swapped' | 'empty' {
  const st = s.suit;
  if (!st?.wearing) return 'ok';
  st.core -= CORE_DRAIN[activity] * Math.max(0.2, 1 + coreDrain) * dt;
  if (st.core > 0) return 'ok';
  if (takeCell(s)) {
    st.core = 100;
    return 'swapped';
  }
  st.core = 0;
  return 'empty';
}

/** Put a fresh cell in (what was left in the old one is lost). */
export function insertCore(s: GameStateData): boolean {
  const st = s.suit;
  if (!st || st.core >= 100 || !takeCell(s)) return false;
  st.core = 100;
  return true;
}

export type EnterBlock = 'torso' | 'core' | null;

export function enterBlock(s: GameStateData): EnterBlock {
  const st = s.suit;
  if (!st?.parts.torso) return 'torso';
  if (st.core <= 0 && cellCount(s) <= 0) return 'core';
  return null;
}

export function enter(s: GameStateData): boolean {
  const st = s.suit;
  if (!st || st.wearing || enterBlock(s)) return false;
  if (st.core <= 0) insertCore(s);
  st.wearing = true;
  st.at = null;
  return true;
}

export function exit(s: GameStateData, at: [number, number, number, number]): boolean {
  const st = s.suit;
  if (!st?.wearing) return false;
  st.wearing = false;
  st.at = at;
  return true;
}

/**
 * A hit on a limb lands on the suit part over it. Returns whether the part took
 * it (the limb is spared) and whether the part broke from it.
 */
export function hitPart(s: GameStateData, slot: SuitSlot, raw: number): { absorbed: boolean; broke: boolean } {
  const p = s.suit?.wearing ? s.suit.parts[slot] : undefined;
  if (!intact(p)) return { absorbed: false, broke: false };
  p.hp = Math.max(0, p.hp - raw * 0.6);
  return { absorbed: true, broke: p.hp <= 0 };
}

/** Fit a part from the inventory (whatever sat in the slot goes back to the inventory). */
export function installPart(s: GameStateData, stack: ItemStack): boolean {
  const st = s.suit;
  const def = SUIT_PART.get(stack.id);
  if (!st || st.wearing || !def || !s.inventory.includes(stack)) return false;
  const cond = stack.condition ?? 1;
  const mod = stack.mods?.suit;
  stack.count--;
  if (stack.count <= 0) s.inventory.splice(s.inventory.indexOf(stack), 1);
  if (st.parts[def.slot]) removePart(s, def.slot);
  st.parts[def.slot] = { id: def.id, hp: Math.round(def.hp * cond), mod };
  return true;
}

/** Take a part off the frame; it keeps its wear and mod as an item. */
export function removePart(s: GameStateData, slot: SuitSlot): boolean {
  const st = s.suit;
  const p = st?.parts[slot];
  if (!st || !p || st.wearing) return false;
  const max = partMax(p);
  const extra: Partial<ItemStack> = {};
  if (p.hp < max) extra.condition = Math.round((p.hp / max) * 100) / 100;
  if (p.mod) extra.mods = { suit: p.mod };
  add(s.inventory, p.id, 1, Object.keys(extra).length ? extra : undefined);
  delete st.parts[slot];
  return true;
}

export function repairCost(s: GameStateData, slot: SuitSlot): Partial<Record<Component, number>> {
  const p = s.suit?.parts[slot];
  const def = p && SUIT_PART.get(p.id);
  if (!p || !def || p.hp >= def.hp) return {};
  const frac = 1 - p.hp / def.hp;
  const out: Partial<Record<Component, number>> = {};
  for (const [k, v] of Object.entries(def.repair) as [Component, number][]) out[k] = Math.max(1, Math.ceil(v * frac));
  return out;
}

export function repairPart(s: GameStateData, slot: SuitSlot): boolean {
  const p = s.suit?.parts[slot];
  const cost = repairCost(s, slot);
  if (!p || !Object.keys(cost).length || !payShared(s, cost)) return false;
  p.hp = partMax(p);
  return true;
}

export function canRepair(s: GameStateData, slot: SuitSlot): boolean {
  const cost = repairCost(s, slot);
  return Object.keys(cost).length > 0 && canAffordShared(s, cost);
}

export type ModBlock = 'slot' | 'perk' | 'cost' | 'installed' | null;

export function modBlock(s: GameStateData, slot: SuitSlot, modId: string): ModBlock {
  const p = s.suit?.parts[slot];
  const m = SUIT_MOD.get(modId);
  if (!p || !m || !m.slots.includes(slot)) return 'slot';
  if (p.mod === modId) return 'installed';
  if ((m.armorer ?? 0) > (s.player.perks.armorer ?? 0)) return 'perk';
  if (!canAffordShared(s, m.cost)) return 'cost';
  return null;
}

/** Fit a mod (an old one is scrapped). */
export function installMod(s: GameStateData, slot: SuitSlot, modId: string): boolean {
  if (modBlock(s, slot, modId)) return false;
  const m = SUIT_MOD.get(modId)!;
  if (!payShared(s, m.cost)) return false;
  s.suit!.parts[slot]!.mod = modId;
  return true;
}
