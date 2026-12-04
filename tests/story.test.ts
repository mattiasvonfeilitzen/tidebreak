/**
 * Story content validation: every quest, dialogue, placement, NPC, item and
 * ending must reference things that exist and have all of its Swedish text.
 * Run `npx vitest run tests/story.test.ts` after editing src/data/story/*.
 */
import { describe, it, expect } from 'vitest';
import { QUESTS, DIALOGUES, NPCS, PLACEMENTS, ENDINGS, QUEST, NPC, ITEM, ENEMY, LOCATION, INTERIOR, DIALOGUE, BUILDABLE, validateContent } from '../src/data';
import { STORY, STORY_EPILOGUE } from '../src/data/story';
import { LOCATIONS } from '../src/data/locations';
import { INTERIORS } from '../src/data/interiors';
import { COMPANIONS } from '../src/data/companions';
import type { Condition, Effect } from '../src/data/types';
import { tr } from '../src/i18n';

const has = (key: string) => tr(key) !== key;
const OUTFITS = ['diver', 'flottan', 'fisher', 'farmer', 'raider', 'player', 'brute', 'bomber', 'captain', 'tidewatch', 'consortium', 'deepchild', 'rost', 'broker', 'medic'];

/** Every enemy tag a kill objective can count. */
function enemyTags(): Set<string> {
  // Tags of scripted spawns (Game.droneAttack).
  const tags = new Set<string>(['prologue_drones']);
  for (const l of LOCATIONS) for (const s of l.spawns ?? []) if (s.tag) tags.add(s.tag);
  for (const p of PLACEMENTS) if (p.kind === 'enemy' && p.tag) tags.add(p.tag);
  return tags;
}

function walkCond(c: Condition | undefined, out: string[], where: string): void {
  if (!c) return;
  if ('not' in c) return walkCond(c.not, out, where);
  if ('any' in c) return c.any.forEach((x) => walkCond(x, out, where));
  if ('all' in c) return c.all.forEach((x) => walkCond(x, out, where));
  if ('quest' in c) {
    const q = QUEST.get(c.quest);
    if (!q) out.push(`${where}: condition on unknown quest ${c.quest}`);
    else if (c.stage !== undefined && !q.stages.some((s) => s.n === c.stage)) out.push(`${where}: quest ${c.quest} has no stage ${c.stage}`);
  }
  if ('item' in c && !ITEM.has(c.item)) out.push(`${where}: condition on unknown item ${c.item}`);
  if ('companion' in c && !COMPANIONS.some((x) => x.id === c.companion)) out.push(`${where}: unknown companion ${c.companion}`);
  if ('affinity' in c && !COMPANIONS.some((x) => x.id === c.affinity)) out.push(`${where}: unknown companion ${c.affinity}`);
}

function walkEffects(es: readonly Effect[] | undefined, out: string[], where: string): void {
  for (const e of es ?? []) {
    if ('give' in e && !ITEM.has(e.give)) out.push(`${where}: gives unknown item ${e.give}`);
    if ('take' in e && !ITEM.has(e.take)) out.push(`${where}: takes unknown item ${e.take}`);
    if ('startQuest' in e && !QUEST.has(e.startQuest)) out.push(`${where}: starts unknown quest ${e.startQuest}`);
    if ('completeQuest' in e && !QUEST.has(e.completeQuest)) out.push(`${where}: completes unknown quest ${e.completeQuest}`);
    if ('failQuest' in e && !QUEST.has(e.failQuest)) out.push(`${where}: fails unknown quest ${e.failQuest}`);
    if ('setStage' in e) {
      const q = QUEST.get(e.setStage.quest);
      if (!q || !q.stages.some((s) => s.n === e.setStage.stage)) out.push(`${where}: bad setStage ${e.setStage.quest}/${e.setStage.stage}`);
    }
    if ('completeObjective' in e) {
      const q = QUEST.get(e.completeObjective.quest);
      if (!q || !q.stages.some((s) => s.objectives.some((o) => o.id === e.completeObjective.objective))) out.push(`${where}: bad objective ${e.completeObjective.quest}/${e.completeObjective.objective}`);
    }
    if ('recruit' in e && !COMPANIONS.some((x) => x.id === e.recruit)) out.push(`${where}: recruits unknown companion ${e.recruit}`);
    if ('teleport' in e && !LOCATION.has(e.teleport)) out.push(`${where}: teleport to unknown location ${e.teleport}`);
    if ('faction' in e && !['flottan', 'tidvakt', 'konsortiet', 'barn', 'rostkrok'].includes(e.faction.id)) out.push(`${where}: unknown faction ${e.faction.id}`);
  }
}

describe('story content', () => {
  it('passes the registry cross-checks', () => {
    expect(validateContent()).toEqual([]);
  });

  it('quests reference real things and have all their text', () => {
    const errs: string[] = [];
    const tags = enemyTags();
    const places = new Set([...LOCATIONS.map((l) => l.id), ...INTERIORS.map((i) => i.id)]);
    const placementIds = new Set(PLACEMENTS.map((p) => p.id));
    for (const q of QUESTS) {
      const w = `quest ${q.id}`;
      for (const k of ['title', 'desc', 'done']) if (!has(`quests.${q.id}.${k}`)) errs.push(`${w}: missing text quests.${q.id}.${k}`);
      const ns = new Set(q.stages.map((s) => s.n));
      for (const st of q.stages) {
        if (!has(`quests.${q.id}.s${st.n}`)) errs.push(`${w}: missing text quests.${q.id}.s${st.n}`);
        if (st.next !== 'done' && !ns.has(st.next)) errs.push(`${w}.s${st.n}: next ${st.next} does not exist`);
        for (const b of st.branches ?? []) {
          if (b.next !== 'done' && !ns.has(b.next)) errs.push(`${w}.s${st.n}: branch to missing stage ${b.next}`);
          walkCond(b.when, errs, `${w}.s${st.n}`);
        }
        walkEffects(st.onEnter, errs, `${w}.s${st.n}.onEnter`);
        walkEffects(st.onComplete, errs, `${w}.s${st.n}.onComplete`);
        for (const o of st.objectives) {
          const ow = `${w}.${o.id}`;
          if (!has(`quests.${q.id}.obj.${o.id}`)) errs.push(`${ow}: missing text quests.${q.id}.obj.${o.id}`);
          walkEffects(o.effects, errs, ow);
          if (o.at && !o.at.startsWith('$') && !places.has(o.at)) errs.push(`${ow}: at unknown place ${o.at}`);
          const t = o.target;
          if (t.startsWith('$')) continue;
          if (o.kind === 'talk' && !NPC.has(t)) errs.push(`${ow}: talk to unknown NPC ${t}`);
          if (o.kind === 'kill' && !tags.has(t)) errs.push(`${ow}: no enemies carry tag ${t}`);
          if (o.kind === 'collect' && !ITEM.has(t)) errs.push(`${ow}: collect unknown item ${t}`);
          if (o.kind === 'build' && !BUILDABLE.has(t)) errs.push(`${ow}: build unknown ${t}`);
          if ((o.kind === 'goto' || o.kind === 'dive') && !places.has(t) && !t.includes('_')) errs.push(`${ow}: goto unknown place ${t}`);
          if (o.kind === 'interact' && !placementIds.has(t) && !t.startsWith('term:') && !t.startsWith('log:') && !t.includes(':') && !t.startsWith('raft_')) errs.push(`${ow}: interact with unknown placement ${t}`);
        }
      }
      walkEffects(q.rewards, errs, `${w}.rewards`);
      if (q.giver && !NPC.has(q.giver)) errs.push(`${w}: unknown giver ${q.giver}`);
    }
    expect(errs).toEqual([]);
  });

  it('dialogues have text for every line and valid conditions/effects', () => {
    const errs: string[] = [];
    for (const d of DIALOGUES) {
      for (const n of d.nodes) {
        const w = `dialogue ${d.id}.${n.id}`;
        // Pure routing nodes (redirect only, never shown) still need a text in case nothing matches.
        if (!has(`dlg.${d.id}.${n.id}.text`)) errs.push(`${w}: missing text dlg.${d.id}.${n.id}.text`);
        if (n.options.length > 4) errs.push(`${w}: more than 4 options`);
        walkEffects(n.effects, errs, w);
        for (const r of n.redirect ?? []) walkCond(r.if, errs, w);
        for (const o of n.options) {
          if (!has(`dlg.${d.id}.${n.id}.${o.id}`)) errs.push(`${w}: missing text dlg.${d.id}.${n.id}.${o.id}`);
          walkCond(o.if, errs, `${w}.${o.id}`);
          walkEffects(o.effects, errs, `${w}.${o.id}`);
        }
        if (n.speaker && n.speaker !== 'player' && !NPC.has(n.speaker)) errs.push(`${w}: unknown speaker ${n.speaker}`);
      }
    }
    expect(errs).toEqual([]);
  });

  it('placements, NPCs and items are complete', () => {
    const errs: string[] = [];
    for (const p of PLACEMENTS) {
      const w = `placement ${p.id}`;
      if (!LOCATION.has(p.at) && !INTERIOR.has(p.at) && !p.at.startsWith('$')) errs.push(`${w}: unknown place ${p.at}`);
      if (p.kind === 'npc' && !NPC.has(p.npc ?? '')) errs.push(`${w}: unknown npc ${p.npc}`);
      if (p.kind === 'item' && !ITEM.has(p.item ?? '')) errs.push(`${w}: unknown item ${p.item}`);
      if (p.kind === 'enemy' && p.enemy && !ENEMY.has(p.enemy)) errs.push(`${w}: unknown enemy ${p.enemy}`);
      if (p.kind === 'enemy' && !p.tag) errs.push(`${w}: enemy placement needs a tag`);
      if (p.dialogue && !DIALOGUE.has(p.dialogue)) errs.push(`${w}: unknown dialogue ${p.dialogue}`);
      if ((p.kind === 'object' || p.kind === 'item') && !has(`story.${p.id}.label`)) errs.push(`${w}: missing text story.${p.id}.label`);
      if (p.kind === 'note' && (!has(`story.${p.id}.title`) || !has(`story.${p.id}.body`))) errs.push(`${w}: missing text story.${p.id}.title/body`);
      walkCond(p.if, errs, w);
      walkEffects(p.effects, errs, w);
    }
    for (const n of NPCS) {
      if (!has(`npcs.${n.id}.name`)) errs.push(`npc ${n.id}: missing name`);
      if (!OUTFITS.includes(n.model.outfit) && n.model.body !== 'drone') errs.push(`npc ${n.id}: unknown outfit ${n.model.outfit}`);
    }
    for (const m of STORY) for (const i of m.items) if (!has(`items.${i.id}.name`) || !has(`items.${i.id}.desc`)) errs.push(`item ${i.id}: missing name/desc`);
    expect(errs).toEqual([]);
  });

  it('every ending and epilogue line has text', () => {
    const errs: string[] = [];
    for (const e of ENDINGS) {
      if (!has(`endings.${e.id}.title`)) errs.push(`ending ${e.id}: missing title`);
      for (const s of e.slides) {
        if (!has(`endings.${e.id}.${s.id}`)) errs.push(`ending ${e.id}: missing endings.${e.id}.${s.id}`);
        walkCond(s.if, errs, `ending ${e.id}.${s.id}`);
      }
    }
    for (const x of STORY_EPILOGUE) {
      if (!has(`endings.extra.${x.id}`)) errs.push(`epilogue ${x.id}: missing endings.extra.${x.id}`);
      walkCond(x.if, errs, `epilogue ${x.id}`);
    }
    expect(errs).toEqual([]);
  });
});
