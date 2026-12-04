/**
 * Balance analysis (pure, no rendering). Used by `npm run balance` for a
 * readable report and by tests/balance.test.ts to keep the curves in shape.
 *
 * Assumptions for the "typical" player: attributes at 5, normal difficulty,
 * torso hits, no crits, no perks. Enemies are taken at the middle of their
 * zone's level band (the variant that level picks). The player's damage
 * resistance at a level is estimated from what the loot tables can give.
 */
import { ENEMY, INTERIOR_AT, ITEM, LOCATION, LOOT_TABLE, QUESTS, DIALOGUES, RECIPES, VENDORS, WEAPON, ZONE } from '../data';
import type { DamageType, EnemyDef, LootTable, WeaponDef, Component } from '../data/types';
import { enemyDamage, levelScale, maxHp, playerDamage, xpForLevel, levelForXp } from '../game/combat';
import { buyPrice, sellPrice } from '../game/trade';
import type { AttributeId } from '../state/GameState';

const ATTRS = (n: number): Record<AttributeId, number> => ({ str: n, end: n, pre: n, tec: n, cha: n, ins: n });
const ENEMIES = [...ENEMY.values()];
const WEAPONS = [...WEAPON.values()];
const LOCATIONS = [...LOCATION.values()];
const ZONES = [...ZONE.values()];

// ------------------------------------------------------------------ weapons

/** Sustained damage per second against an unarmoured target (reloads included). */
export function weaponDps(w: WeaponDef, attr = 5): number {
  const per = playerDamage(w, { attributes: ATTRS(attr) }, { armor: {}, health: 1 } as EnemyDef, 'torso', 'normal') * (w.pellets ?? 1);
  const mag = w.ammo ? Math.max(1, w.magazine) : Infinity;
  const cycle = Number.isFinite(mag) ? mag / w.rate + w.reloadTime : 1 / w.rate;
  const shots = Number.isFinite(mag) ? mag : 1;
  return (per * shots) / cycle;
}

/** Variant of an enemy at a level (health and damage multipliers). */
export function variantAt(e: EnemyDef, level: number): { healthMul: number; damageMul: number } {
  const vs = e.variants ?? [{ minLevel: 1, suffix: '', healthMul: 1, damageMul: 1 }];
  let v = vs[0]!;
  for (const x of vs) if (x.minLevel <= level) v = x;
  const k = levelScale(level, e.boss);
  return { healthMul: v.healthMul * k, damageMul: v.damageMul * k };
}

/** Seconds to kill an enemy at a level with a weapon (torso hits, all hitting). */
export function timeToKill(w: WeaponDef, e: EnemyDef, level: number, attr = 5): number {
  const hp = e.health * variantAt(e, level).healthMul;
  const per = playerDamage(w, { attributes: ATTRS(attr) }, e, 'torso', 'normal') * (w.pellets ?? 1);
  if (per <= 0) return Infinity;
  const shots = Math.ceil(hp / per);
  if (!w.ammo) return (shots - 1) / w.rate;
  const reloads = Math.floor((shots - 1) / Math.max(1, w.magazine));
  return (shots - 1) / w.rate + reloads * w.reloadTime;
}

/** Weapon tier by item value: 1 cheap … 4 top end. */
export function weaponTier(w: WeaponDef): number {
  const v = ITEM.get(w.item)?.value ?? 0;
  return v < 60 ? 1 : v < 160 ? 2 : v < 400 ? 3 : 4;
}

// ------------------------------------------------------------------ zones and enemies

export const zoneMid = (zone: string): number => {
  const r = ZONE.get(zone)?.levelRange ?? [1, 1];
  return Math.round((r[0] + r[1]) / 2);
};

/** Zones an enemy appears in (zone pools and placed spawns). */
export function enemyZones(id: string): string[] {
  const out = new Set<string>();
  for (const z of ZONES) if (z.enemies.some((x) => x.id === id)) out.add(z.id);
  for (const l of LOCATIONS) {
    const spawns = [...(l.spawns ?? []), ...(INTERIOR_AT.get(l.id)?.spawns ?? [])];
    if (spawns.some((s) => s.enemy === id)) out.add(l.zone);
  }
  return [...out];
}

/** Rough player damage resistance at a level from what armour is around by then. */
export function expectedDr(level: number): number {
  return Math.min(60, 2 + level * 1.6);
}

/** Seconds an idle player at a level survives an enemy's sustained fire. */
export function timeToDie(e: EnemyDef, level: number, endurance = 5): number {
  const v = variantAt(e, level);
  const hp = maxHp(endurance, level, 0).effective;
  const hit = enemyDamage(e.attack.damage * v.damageMul, e.attack.type, expectedDr(level), 'normal', false);
  const dps = hit * e.attack.rate;
  return dps > 0 ? hp / dps : Infinity;
}

// ------------------------------------------------------------------ economy

const SELL = { cha: 5, bonus: 0 };

/** Expected sell value (caps) of one opening of a loot table, caps included. */
export function lootValue(t: LootTable): number {
  const total = t.entries.reduce((a, e) => a + e.w, 0) || 1;
  const rolls = (t.rolls[0] + t.rolls[1]) / 2;
  let v = 0;
  for (const e of t.entries) {
    const n = ((e.min ?? 1) + (e.max ?? e.min ?? 1)) / 2;
    v += (e.w / total) * rolls * n * sellPrice(ITEM.get(e.item)?.value ?? 0, SELL);
  }
  for (const g of t.guaranteed ?? []) v += ((g.min + g.max) / 2) * sellPrice(ITEM.get(g.item)?.value ?? 0, SELL);
  if (t.caps) v += (t.caps[0] + t.caps[1]) / 2;
  return v;
}

/** Items some vendor stocks. */
export function buyable(): Set<string> {
  const out = new Set<string>();
  for (const v of VENDORS) for (const x of v.stock) out.add(x.item);
  return out;
}

/** Cheapest price per component unit when bought from vendors (absent: not for sale). */
export function boughtComponentPrice(c: { cha: number; bonus: number }): Partial<Record<Component, number>> {
  const out: Partial<Record<Component, number>> = {};
  for (const id of buyable()) {
    const it = ITEM.get(id);
    if (!it) continue;
    const price = buyPrice(it.value, c);
    if (it.componentOf) out[it.componentOf] = Math.min(out[it.componentOf] ?? Infinity, price);
    const units = Object.values(it.components ?? {}).reduce((a, b) => a + (b ?? 0), 0);
    if (units) for (const k of Object.keys(it.components!) as Component[]) out[k] = Math.min(out[k] ?? Infinity, price / units);
  }
  return out;
}

/**
 * Money loops: recipes whose every input can be bought, and whose output
 * sells for more than the inputs cost, for the best haggler (Karisma 10 and
 * the full price perk). Scavenged components are free by design, so only a
 * buy-craft-sell circle counts.
 */
export function craftLoops(): { id: string; cost: number; sell: number }[] {
  const best = { cha: 10, bonus: 0.2 };
  const price = boughtComponentPrice(best);
  const shop = buyable();
  const out: { id: string; cost: number; sell: number }[] = [];
  for (const r of RECIPES) {
    let cost = 0;
    let ok = true;
    for (const [c, n] of Object.entries(r.cost) as [Component, number][]) {
      if (price[c] === undefined) ok = false;
      else cost += price[c]! * n;
    }
    for (const x of r.items ?? []) {
      if (!shop.has(x.id)) ok = false;
      else cost += buyPrice(ITEM.get(x.id)?.value ?? 0, best) * x.count;
    }
    if (!ok) continue;
    const sell = sellPrice(ITEM.get(r.out)?.value ?? 0, best) * (r.count ?? 1);
    if (sell > cost) out.push({ id: r.id, cost: Math.round(cost), sell });
  }
  return out;
}

/** Expected sell value of clearing every location of a zone once (containers and placed enemies). */
export function zoneIncome(zone: string): number {
  let v = 0;
  const table = (id: string | undefined) => (id ? LOOT_TABLE.get(id) : undefined);
  for (const l of LOCATIONS) {
    if (l.zone !== zone) continue;
    const int = INTERIOR_AT.get(l.id);
    for (const c of l.containers ?? []) {
      const t = table(c.loot);
      if (t) v += lootValue(t);
    }
    for (const sp of [...(l.spawns ?? []), ...(int?.spawns ?? [])]) {
      const t = table(ENEMY.get(sp.enemy)?.loot);
      if (t) v += lootValue(t) * sp.count;
    }
  }
  return v;
}

/** What weapons cost at a vendor for an average Karisma, by tier. */
export function weaponPrices(): Record<number, number> {
  const out: Record<number, number[]> = { 1: [], 2: [], 3: [], 4: [] };
  for (const w of WEAPONS) if (w.class !== 'thrown') out[weaponTier(w)]!.push(buyPrice(ITEM.get(w.item)?.value ?? 0, SELL));
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [Number(k), median(v)]));
}

// ------------------------------------------------------------------ xp

/** Sum of every `{ xp }` effect in quests and dialogue (an upper bound: some paths exclude others). */
export function questXp(): number {
  let total = 0;
  const walk = (o: unknown): void => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== 'object') return;
    const r = o as Record<string, unknown>;
    if (typeof r.xp === 'number' && Object.keys(r).length === 1) total += r.xp;
    for (const v of Object.values(r)) walk(v);
  };
  walk(QUESTS);
  walk(DIALOGUES);
  return total;
}

/** XP from clearing every placed enemy once, at its zone's middle level. */
export function placedKillXp(): number {
  let total = 0;
  for (const l of LOCATIONS) {
    for (const s of [...(l.spawns ?? []), ...(INTERIOR_AT.get(l.id)?.spawns ?? [])]) total += (ENEMY.get(s.enemy)?.xp ?? 0) * s.count;
  }
  return total;
}

// ------------------------------------------------------------------ report

export interface BalanceReport {
  weapons: { id: string; tier: number; dps: number; perValue: number }[];
  ttk: { weapon: string; enemy: string; level: number; seconds: number }[];
  threat: { enemy: string; level: number; boss: boolean; seconds: number; low: number; lowSeconds: number; lowTtk: number }[];
  loot: { id: string; value: number }[];
  loops: { id: string; cost: number; sell: number }[];
  xp: { quests: number; kills: number; level: number; levelQuestsOnly: number };
  vendors: { id: string; caps: number }[];
  zones: { id: string; levels: [number, number]; income: number }[];
  prices: Record<number, number>;
}

export function analyse(): BalanceReport {
  const weapons = WEAPONS.filter((w) => w.class !== 'thrown').map((w) => {
    const dps = weaponDps(w);
    return { id: w.id, tier: weaponTier(w), dps, perValue: dps / Math.max(1, ITEM.get(w.item)?.value ?? 1) };
  });
  const ttk: BalanceReport['ttk'] = [];
  const threat: BalanceReport['threat'] = [];
  for (const e of ENEMIES) {
    const zones = enemyZones(e.id);
    if (!zones.length) continue;
    const level = Math.round(zones.reduce((a, z) => a + zoneMid(z), 0) / zones.length);
    // The start of the earliest band it appears in, against that band's cheap weapons.
    const low = Math.min(...zones.map((z) => ZONE.get(z)!.levelRange[0]));
    const cheap = WEAPONS.filter((w) => w.class !== 'thrown' && weaponTier(w) <= (low < 6 ? 1 : 2));
    const lowTtk = median(cheap.map((w) => timeToKill(w, e, low)));
    threat.push({ enemy: e.id, level, boss: !!e.boss, seconds: timeToDie(e, level), low, lowSeconds: timeToDie(e, low), lowTtk });
    for (const w of WEAPONS) if (w.class !== 'thrown') ttk.push({ weapon: w.id, enemy: e.id, level, seconds: timeToKill(w, e, level) });
  }
  const loot = [...LOOT_TABLE.values()].map((t) => ({ id: t.id, value: lootValue(t) }));
  const quests = questXp();
  const kills = placedKillXp();
  return {
    weapons,
    ttk,
    threat,
    loot,
    loops: craftLoops(),
    xp: { quests, kills, level: levelForXp(quests + kills), levelQuestsOnly: levelForXp(quests) },
    vendors: VENDORS.map((v) => ({ id: v.id, caps: v.caps })),
    zones: ZONES.map((z) => ({ id: z.id, levels: z.levelRange, income: zoneIncome(z.id) })),
    prices: weaponPrices(),
  };
}

/** Median of a list (NaN for an empty one). */
export const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2]! : (s[s.length / 2 - 1]! + s[s.length / 2]!) / 2) : NaN;
};

export { xpForLevel };
export type { DamageType };
