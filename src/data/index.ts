/**
 * Content registry: indexes every data file by id and validates references
 * at startup (and in tests), so a typo in a data file fails loudly.
 */
import { ITEMS } from './items';
import { WEAPONS } from './weapons';
import { ENEMIES } from './enemies';
import { LOOT } from './loot';
import type { ItemDef, WeaponDef, EnemyDef, LootTable, QuestDef, DialogueDef, NpcDef, BuildableDef } from './types';
import { QUESTS } from './quests';
import { DIALOGUES } from './dialogues';
import { NPCS } from './npcs';
import { BUILDABLES } from './buildables';
import { LOCATIONS } from './locations';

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
export const NPC = index(NPCS, 'npc');
export const BUILDABLE = index(BUILDABLES, 'buildable');
export const LOCATION = index(LOCATIONS, 'location');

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
  for (const e of ENEMIES) if (!LOOT_TABLE.has(e.loot)) errs.push(`enemy ${e.id}: missing loot ${e.loot}`);
  for (const l of LOOT) {
    for (const e of l.entries) if (!ITEM.has(e.item)) errs.push(`loot ${l.id}: missing item ${e.item}`);
    for (const g of l.guaranteed ?? []) if (!ITEM.has(g.item)) errs.push(`loot ${l.id}: missing item ${g.item}`);
  }
  for (const loc of LOCATIONS) {
    for (const s of loc.spawns ?? []) if (!ENEMY.has(s.enemy)) errs.push(`location ${loc.id}: missing enemy ${s.enemy}`);
    for (const c of loc.containers ?? []) if (!LOOT_TABLE.has(c.loot)) errs.push(`location ${loc.id}: missing loot ${c.loot}`);
  }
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
  for (const q of QUESTS) {
    const stages = new Set(q.stages.map((s) => s.n));
    for (const s of q.stages) {
      if (s.next !== 'done' && !stages.has(s.next)) errs.push(`quest ${q.id} stage ${s.n}: missing next ${s.next}`);
      for (const b of s.branches ?? []) if (b.next !== 'done' && !stages.has(b.next)) errs.push(`quest ${q.id} stage ${s.n}: missing branch ${b.next}`);
    }
  }
  return errs;
}
