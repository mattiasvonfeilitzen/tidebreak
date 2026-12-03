/**
 * Conditions & effects – the small "scripting language" used by quests and
 * dialogue data. Pure functions over GameStateData plus an API object for
 * the few effects that need the live world (scripted events, spawns).
 */
import { perkStats } from './stats';
import type { Condition, Effect } from '../data/types';
import type { GameStateData } from '../state/GameState';
import { count, add, remove } from './inventory';
import { tidePhase } from './time';
import { levelForXp } from './combat';
import { DIFFICULTY } from '../core/Settings';

export interface RulesEvents {
  item(id: string, delta: number): void;
  caps(delta: number): void;
  xp(n: number): void;
  levelUp(level: number): void;
  faction(id: string, delta: number): void;
  /** Named scripted world event (handled by Game). */
  event(name: string): void;
  spawn(id: string): void;
  startQuest(id: string): void;
  setStage(quest: string, stage: number): void;
  completeObjective(quest: string, objective: string): void;
  completeQuest(id: string): void;
  failQuest(id: string): void;
  openTrade(vendor: string): void;
  teleport(location: string): void;
  heal(n: number): void;
  toxin(n: number): void;
  recruit(id: string): void;
}

export function evalCondition(s: GameStateData, c: Condition): boolean {
  if ('not' in c) return !evalCondition(s, c.not);
  if ('any' in c) return c.any.some((x) => evalCondition(s, x));
  if ('flag' in c) {
    const v = s.world.flags[c.flag];
    if (c.eq !== undefined) return v === c.eq;
    if (c.gte !== undefined) return typeof v === 'number' && v >= c.gte;
    return !!v;
  }
  if ('quest' in c) {
    const q = s.quests[c.quest];
    if (!q) return c.status === undefined && c.stage === undefined && c.stageGte === undefined ? false : false;
    if (c.status && q.status !== c.status) return false;
    if (c.stage !== undefined && q.stage !== c.stage) return false;
    if (c.stageGte !== undefined && q.stage < c.stageGte && q.status === 'active') return false;
    return true;
  }
  if ('item' in c) return count(s.inventory, c.item) >= (c.count ?? 1);
  if ('attr' in c) return s.player.attributes[c.attr] >= c.gte;
  if ('perk' in c) return (s.player.perks[c.perk] ?? 0) >= (c.rank ?? 1);
  if ('tide' in c) {
    const p = tidePhase(s.world.time);
    return p === c.tide;
  }
  if ('level' in c) return s.player.level >= c.level;
  if ('faction' in c) {
    const r = s.factions[c.faction] ?? 0;
    return (c.gte === undefined || r >= c.gte) && (c.lte === undefined || r <= c.lte);
  }
  if ('affinity' in c) return (s.companions[c.affinity]?.affinity ?? 0) >= c.gte;
  if ('caps' in c) return s.caps >= c.caps;
  return false;
}

export function addXp(s: GameStateData, n: number, ev: Pick<RulesEvents, 'xp' | 'levelUp'>): void {
  // Föregångare adds a fraction of XP.
  const amount = Math.round(n * DIFFICULTY[s.difficulty].xp * (1 + (perkStats(s).xp ?? 0)));
  if (amount <= 0) return;
  s.player.xp += amount;
  ev.xp(amount);
  const newLevel = levelForXp(s.player.xp);
  while (s.player.level < newLevel) {
    s.player.level++;
    s.player.perkPoints++;
    ev.levelUp(s.player.level);
  }
}

export function applyEffect(s: GameStateData, e: Effect, ev: RulesEvents): void {
  if ('setFlag' in e) s.world.flags[e.setFlag] = e.value ?? true;
  else if ('addFlag' in e) s.world.flags[e.addFlag] = ((s.world.flags[e.addFlag] as number) || 0) + e.value;
  else if ('give' in e) {
    add(s.inventory, e.give, e.count ?? 1);
    ev.item(e.give, e.count ?? 1);
  } else if ('take' in e) {
    const n = remove(s.inventory, e.take, e.count ?? 1);
    if (n) ev.item(e.take, -n);
  } else if ('caps' in e) {
    s.caps = Math.max(0, s.caps + e.caps);
    ev.caps(e.caps);
  } else if ('xp' in e) addXp(s, e.xp, ev);
  else if ('startQuest' in e) ev.startQuest(e.startQuest);
  else if ('setStage' in e) ev.setStage(e.setStage.quest, e.setStage.stage);
  else if ('completeObjective' in e) ev.completeObjective(e.completeObjective.quest, e.completeObjective.objective);
  else if ('completeQuest' in e) ev.completeQuest(e.completeQuest);
  else if ('failQuest' in e) ev.failQuest(e.failQuest);
  else if ('faction' in e) {
    s.factions[e.faction.id] = Math.max(-100, Math.min(100, (s.factions[e.faction.id] ?? 0) + e.faction.delta));
    ev.faction(e.faction.id, e.faction.delta);
  } else if ('affinity' in e) {
    const c = (s.companions[e.affinity.id] ??= { affinity: 0, recruited: false, active: false });
    c.affinity = Math.max(-100, Math.min(100, c.affinity + e.affinity.delta));
  } else if ('recruit' in e) ev.recruit(e.recruit);
  else if ('spawn' in e) ev.spawn(e.spawn);
  else if ('event' in e) ev.event(e.event);
  else if ('toxin' in e) ev.toxin(e.toxin);
  else if ('heal' in e) ev.heal(e.heal);
  else if ('openTrade' in e) ev.openTrade(e.openTrade);
  else if ('teleport' in e) ev.teleport(e.teleport);
}

export function applyEffects(s: GameStateData, effects: readonly Effect[] | undefined, ev: RulesEvents): void {
  for (const e of effects ?? []) applyEffect(s, e, ev);
}

/** Fallout-style reputation band from a −100..100 score. */
export function reputation(score: number): 'hostile' | 'neutral' | 'friendly' | 'allied' {
  if (score <= -25) return 'hostile';
  if (score < 25) return 'neutral';
  if (score < 70) return 'friendly';
  return 'allied';
}
