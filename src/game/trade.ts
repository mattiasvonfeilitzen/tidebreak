/**
 * Merchants (pure, unit-tested).
 *
 * Prices: buying costs value × (1.6 − 0.04·Karisma − perk bonus), selling
 * pays value × (0.3 + 0.025·Karisma + perk bonus); the sell price can never
 * exceed 85 % of the buy price, so there is no buy-low/sell-high loop.
 * Stock and caps are rolled on the first visit and restocked every
 * `restockHours` of game time.
 */
import type { GameStateData, ItemStack, VendorState } from '../state/GameState';
import { ITEM, vendor as vendorDef } from '../data';
import { add } from './inventory';
import { derive, stat } from './stats';
import { Rng, hashString } from '../core/Rng';
import { HOUR } from './time';

export interface PriceContext {
  cha: number;
  /** Förhandlare etc. (fraction). */
  bonus: number;
}

export function priceContext(s: GameStateData, discount = 0): PriceContext {
  const d = derive(s);
  return { cha: d.attrs.cha, bonus: stat(d, 'prices') + discount };
}

export function buyPrice(value: number, c: PriceContext): number {
  const mul = Math.max(1.05, 1.6 - c.cha * 0.04 - c.bonus);
  return Math.max(1, Math.round(value * mul));
}

export function sellPrice(value: number, c: PriceContext): number {
  if (value <= 0) return 0;
  const mul = Math.min(0.3 + c.cha * 0.025 + c.bonus, 0.85 * Math.max(1.05, 1.6 - c.cha * 0.04 - c.bonus));
  return Math.max(1, Math.floor(value * mul));
}

/** Get (rolling/restocking as needed) the live state of a vendor. */
export function vendorState(s: GameStateData, id: string): VendorState {
  const def = vendorDef(id);
  const cur = s.world.vendors[id];
  if (cur && s.world.time < cur.restockAt) return cur;
  const rng = new Rng(hashString(id) ^ s.world.seed ^ Math.floor(s.world.time / HOUR));
  const items: ItemStack[] = [];
  for (const st of def.stock) {
    if (st.chance !== undefined && !rng.chance(st.chance)) continue;
    const n = rng.int(st.min, st.max);
    if (n > 0) add(items, st.item, n);
  }
  const caps = Math.round(def.caps * (1 + stat(derive(s), 'vendorCaps')));
  const next: VendorState = { items, caps: Math.max(caps, cur?.caps ?? 0), restockAt: s.world.time + def.restockHours * HOUR };
  s.world.vendors[id] = next;
  return next;
}

export function canSell(vendorId: string, itemId: string): boolean {
  const d = ITEM.get(itemId);
  return !!d && !d.questItem && d.value > 0 && vendorDef(vendorId).buys.includes(d.category);
}

export type TradeResult = 'ok' | 'caps' | 'vendorCaps' | 'refused' | 'none';

/** Buy `n` of the vendor's stack at index `idx`. */
export function buy(s: GameStateData, vendorId: string, idx: number, n: number, c: PriceContext): TradeResult {
  const v = vendorState(s, vendorId);
  const st = v.items[idx];
  if (!st || n <= 0) return 'none';
  n = Math.min(n, st.count);
  const price = buyPrice(ITEM.get(st.id)?.value ?? 0, c) * n;
  if (s.caps < price) return 'caps';
  s.caps -= price;
  v.caps += price;
  st.count -= n;
  if (st.count <= 0) v.items.splice(idx, 1);
  const extra = st.mods || st.legendary || st.condition !== undefined ? { mods: st.mods, legendary: st.legendary, condition: st.condition } : undefined;
  add(s.inventory, st.id, n, extra);
  return 'ok';
}

/** Sell `n` of the player's stack at index `idx` (equipped items can't be sold). */
export function sell(s: GameStateData, vendorId: string, idx: number, n: number, c: PriceContext): TradeResult {
  const v = vendorState(s, vendorId);
  const st = s.inventory[idx];
  if (!st || n <= 0) return 'none';
  if (st.eq || !canSell(vendorId, st.id)) return 'refused';
  n = Math.min(n, st.count);
  const price = sellPrice(ITEM.get(st.id)!.value, c) * n;
  if (v.caps < price) return 'vendorCaps';
  v.caps -= price;
  s.caps += price;
  const extra = st.mods || st.legendary ? { mods: st.mods, legendary: st.legendary } : undefined;
  st.count -= n;
  if (st.count <= 0) s.inventory.splice(idx, 1);
  add(v.items, st.id, n, extra);
  return 'ok';
}

