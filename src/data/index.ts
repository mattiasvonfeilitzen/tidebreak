/**
 * Content registry: indexes every data file by id and validates references
 * at startup (and in tests), so a typo in a data file fails loudly.
 */
import { ITEMS as BASE_ITEMS } from './items';
import { SUIT_ITEMS } from './suit';
import { WEAPONS } from './weapons';
import { ENEMIES } from './enemies';
import { LOOT } from './loot';
import type { ItemDef, WeaponDef, EnemyDef, LootTable, QuestDef, DialogueDef, NpcDef, BuildableDef } from './types';
import { QUESTS as BASE_QUESTS } from './quests';
import { DIALOGUES as BASE_DIALOGUES } from './dialogues';
import { NPCS as BASE_NPCS } from './npcs';
import { STORY_ITEMS, STORY_QUESTS, STORY_DIALOGUES, STORY_NPCS, STORY_PLACEMENTS } from './story';
import { ENDINGS } from './endings';
import { BUILDABLES } from './buildables';
import { SETTLEMENT_DEFS } from './settlements';
import { LOCATIONS } from './locations';
import { PERKS } from './perks';
import { BUFFS } from './buffs';
import { MODS } from './mods';
import { RECIPES } from './recipes';
import { VENDORS } from './vendors';
import { TERMINALS } from './terminals';
import { ZONES } from './zones';
import { INTERIORS } from './interiors';
import { LEGENDARIES } from './legendary';
import { FACTIONS } from './factions';
import { COMPANIONS } from './companions';
import { MAGAZINES } from './magazines';
import { WORLD_LOOT } from './worldLoot';
import type { PerkDef, BuffDef, ModDef, RecipeDef, VendorDef, TerminalDef } from './types';
import { COMPONENTS } from './types';

const ITEMS = [...BASE_ITEMS, ...STORY_ITEMS, ...SUIT_ITEMS];
const QUESTS = [...BASE_QUESTS, ...STORY_QUESTS];
const DIALOGUES = [...BASE_DIALOGUES, ...STORY_DIALOGUES];
const NPCS = [...BASE_NPCS, ...STORY_NPCS];
export { QUESTS, DIALOGUES, NPCS, ENDINGS };
export const PLACEMENTS = STORY_PLACEMENTS;

function index<T extends { id: string }>(list: T[], kind: string): Map<string, T> {
  const m = new Map<string, T>();
  for (const x of list) {
    if (m.has(x.id)) throw new Error(`Duplicate ${kind} id: ${x.id}`);
    m.set(x.id, x);
  }
  return m;
}

export const ITEM = index(ITEMS, 'item');
export const WEAPON = index(WEAPONS, 'weapon');
export const ENEMY = index(ENEMIES, 'enemy');
export const LOOT_TABLE = index(LOOT, 'loot');
export const QUEST = index(QUESTS, 'quest');
export const DIALOGUE = index(DIALOGUES, 'dialogue');
export const PLACEMENT = index(PLACEMENTS, 'placement');
export const ENDING = index(ENDINGS, 'ending');
export const NPC = index(NPCS, 'npc');
export const BUILDABLE = index(BUILDABLES, 'buildable');
export const SETTLEMENT = index(SETTLEMENT_DEFS, 'settlement');
export { SETTLEMENT_DEFS };
export const LOCATION = index(LOCATIONS, 'location');
export { PERKS, MODS, RECIPES, BUFFS, VENDORS, TERMINALS };
export const PERK = index(PERKS, 'perk');
export const BUFF = index(BUFFS, 'buff');
export const MOD = index(MODS, 'mod');
export const RECIPE = index(RECIPES, 'recipe');
export const VENDOR = index(VENDORS, 'vendor');
export const TERMINAL = index(TERMINALS, 'terminal');
export const ZONE = index(ZONES, 'zone');
export const INTERIOR = index(INTERIORS, 'interior');
export { INTERIORS, LEGENDARIES };
export const ITEMS_LIST = ITEMS;
export { FACTIONS, COMPANIONS };
export const COMPANION = index(COMPANIONS, 'companion');
export const FACTION = index(FACTIONS, 'faction');
export const MAGAZINE = index(MAGAZINES, 'magazine');
export { MAGAZINES, WORLD_LOOT };
export const LEGENDARY = index(LEGENDARIES, 'legendary');
/** Interior entered from a location (one per location). */
export const INTERIOR_AT = new Map(INTERIORS.map((i) => [i.location, i]));

export function perk(id: string): PerkDef {
  const d = PERK.get(id);
  if (!d) throw new Error(`Unknown perk ${id}`);
  return d;
}
export function mod(id: string): ModDef {
  const d = MOD.get(id);
  if (!d) throw new Error(`Unknown mod ${id}`);
  return d;
}
export function vendor(id: string): VendorDef {
  const d = VENDOR.get(id);
  if (!d) throw new Error(`Unknown vendor ${id}`);
  return d;
}
export function terminal(id: string): TerminalDef {
  const d = TERMINAL.get(id);
  if (!d) throw new Error(`Unknown terminal ${id}`);
  return d;
}
export function buff(id: string): BuffDef {
  const d = BUFF.get(id);
  if (!d) throw new Error(`Unknown buff ${id}`);
  return d;
}
export function recipe(id: string): RecipeDef {
  const d = RECIPE.get(id);
  if (!d) throw new Error(`Unknown recipe ${id}`);
  return d;
}

export function item(id: string): ItemDef {
  const d = ITEM.get(id);
  if (!d) throw new Error(`Unknown item ${id}`);
  return d;
}
export function weapon(id: string): WeaponDef {
  const d = WEAPON.get(id);
  if (!d) throw new Error(`Unknown weapon ${id}`);
  return d;
}
export function enemy(id: string): EnemyDef {
  const d = ENEMY.get(id);
  if (!d) throw new Error(`Unknown enemy ${id}`);
  return d;
}
export function quest(id: string): QuestDef {
  const d = QUEST.get(id);
  if (!d) throw new Error(`Unknown quest ${id}`);
  return d;
}
export function dialogue(id: string): DialogueDef {
  const d = DIALOGUE.get(id);
  if (!d) throw new Error(`Unknown dialogue ${id}`);
  return d;
}
export function npc(id: string): NpcDef {
  const d = NPC.get(id);
  if (!d) throw new Error(`Unknown npc ${id}`);
  return d;
}
export function buildable(id: string): BuildableDef {
  const d = BUILDABLE.get(id);
  if (!d) throw new Error(`Unknown buildable ${id}`);
  return d;
}
export function lootTable(id: string): LootTable {
  const d = LOOT_TABLE.get(id);
  if (!d) throw new Error(`Unknown loot table ${id}`);
  return d;
}

/** Cross-reference validation. Returns a list of problems (empty = OK). */
export function validateContent(): string[] {
  const errs: string[] = [];
  for (const w of WEAPONS) {
    if (!ITEM.has(w.item)) errs.push(`weapon ${w.id}: missing item ${w.item}`);
    if (w.ammo && !ITEM.has(w.ammo)) errs.push(`weapon ${w.id}: missing ammo ${w.ammo}`);
  }
  for (const i of ITEMS) if (i.weapon && !WEAPON.has(i.weapon)) errs.push(`item ${i.id}: missing weapon ${i.weapon}`);
  for (const w of WEAPONS) {
    if (w.base && !WEAPON.has(w.base)) errs.push(`weapon ${w.id}: missing base ${w.base}`);
    if (w.legendary && LEGENDARY.get(w.legendary)?.kind !== 'weapon') errs.push(`weapon ${w.id}: bad legendary ${w.legendary}`);
    if (w.mode === 'projectile' && !w.projectileSpeed) errs.push(`weapon ${w.id}: projectile without speed`);
  }
  for (const e of ENEMIES) if (!LOOT_TABLE.has(e.loot)) errs.push(`enemy ${e.id}: missing loot ${e.loot}`);
  for (const l of LOOT) {
    for (const e of l.entries) if (!ITEM.has(e.item)) errs.push(`loot ${l.id}: missing item ${e.item}`);
    for (const g of l.guaranteed ?? []) if (!ITEM.has(g.item)) errs.push(`loot ${l.id}: missing item ${g.item}`);
  }
  for (const loc of LOCATIONS) {
    if (!ZONE.has(loc.zone)) errs.push(`location ${loc.id}: unknown zone ${loc.zone}`);
    for (const s of loc.spawns ?? []) if (!ENEMY.has(s.enemy)) errs.push(`location ${loc.id}: missing enemy ${s.enemy}`);
    for (const c of loc.containers ?? []) if (!LOOT_TABLE.has(c.loot)) errs.push(`location ${loc.id}: missing loot ${c.loot}`);
  }
  for (const i of INTERIORS) {
    if (!LOCATION.has(i.location)) errs.push(`interior ${i.id}: unknown location ${i.location}`);
    for (const c of i.containers) if (!LOOT_TABLE.has(c.loot)) errs.push(`interior ${i.id}: missing loot ${c.loot}`);
    for (const s of i.spawns ?? []) if (!ENEMY.has(s.enemy)) errs.push(`interior ${i.id}: missing enemy ${s.enemy}`);
  }
  if (INTERIOR_AT.size !== INTERIORS.length) errs.push('two interiors share a location');
  for (const n of NPCS) if (!DIALOGUE.has(n.dialogue)) errs.push(`npc ${n.id}: missing dialogue ${n.dialogue}`);
  for (const d of DIALOGUES) {
    const ids = new Set(d.nodes.map((n) => n.id));
    if (!ids.has(d.start)) errs.push(`dialogue ${d.id}: missing start ${d.start}`);
    for (const n of d.nodes) {
      for (const o of n.options) {
        if (o.next && !ids.has(o.next)) errs.push(`dialogue ${d.id}.${n.id}.${o.id}: missing next ${o.next}`);
        if (o.check && !ids.has(o.check.fail)) errs.push(`dialogue ${d.id}.${n.id}.${o.id}: missing fail ${o.check.fail}`);
      }
      for (const r of n.redirect ?? []) if (!ids.has(r.to)) errs.push(`dialogue ${d.id}.${n.id}: missing redirect ${r.to}`);
    }
  }
  const comps = new Set<string>(COMPONENTS);
  const checkCost = (where: string, cost: Record<string, number | undefined>) => {
    for (const c of Object.keys(cost)) if (!comps.has(c)) errs.push(`${where}: unknown component ${c}`);
  };
  for (const p of PERKS) {
    if (p.row < 1 || p.row > 6) errs.push(`perk ${p.id}: bad row ${p.row}`);
    if (p.ranks.length < 2 || p.ranks.length > 4) errs.push(`perk ${p.id}: needs 2–4 ranks`);
  }
  for (const i of ITEMS) if (i.use?.buff && !BUFF.has(i.use.buff)) errs.push(`item ${i.id}: missing buff ${i.use.buff}`);
  for (const i of ITEMS) if (i.components) checkCost(`item ${i.id}`, i.components);
  for (const [theme, pool] of Object.entries(WORLD_LOOT)) for (const e of pool) if (!ITEM.has(e.item)) errs.push(`world loot ${theme}: missing item ${e.item}`);
  for (const m of MODS) {
    checkCost(`mod ${m.id}`, m.cost);
    if (m.perk && !PERK.has(m.perk.id)) errs.push(`mod ${m.id}: missing perk ${m.perk.id}`);
    if (m.kind === 'weapon')
      for (const w of m.fits) {
        const wd = WEAPON.get(w);
        if (!wd) errs.push(`mod ${m.id}: missing weapon ${w}`);
        else if (!wd.slots?.includes(m.slot)) errs.push(`mod ${m.id}: weapon ${w} has no slot ${m.slot}`);
      }
  }
  for (const r of RECIPES) {
    checkCost(`recipe ${r.id}`, r.cost);
    if (!ITEM.has(r.out)) errs.push(`recipe ${r.id}: missing output ${r.out}`);
    for (const x of r.items ?? []) if (!ITEM.has(x.id)) errs.push(`recipe ${r.id}: missing ingredient ${x.id}`);
    if (r.perk && !PERK.has(r.perk.id)) errs.push(`recipe ${r.id}: missing perk ${r.perk.id}`);
  }
  for (const v of VENDORS) for (const st of v.stock) if (!ITEM.has(st.item)) errs.push(`vendor ${v.id}: missing item ${st.item}`);
  for (const n of NPCS) if (n.vendor && !VENDOR.has(n.vendor)) errs.push(`npc ${n.id}: missing vendor ${n.vendor}`);
  for (const loc of LOCATIONS) {
    for (const tm of loc.terminals ?? []) if (!TERMINAL.has(tm.id)) errs.push(`location ${loc.id}: missing terminal ${tm.id}`);
    for (const c of loc.containers ?? []) if (c.terminal && !TERMINAL.has(c.terminal)) errs.push(`location ${loc.id}: missing terminal ${c.terminal}`);
  }
  for (const q of QUESTS) {
    const stages = new Set(q.stages.map((s) => s.n));
    for (const s of q.stages) {
      if (s.next !== 'done' && !stages.has(s.next)) errs.push(`quest ${q.id} stage ${s.n}: missing next ${s.next}`);
      for (const b of s.branches ?? []) if (b.next !== 'done' && !stages.has(b.next)) errs.push(`quest ${q.id} stage ${s.n}: missing branch ${b.next}`);
    }
  }
  return errs;
}
