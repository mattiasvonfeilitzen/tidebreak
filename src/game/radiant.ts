/**
 * Radiant quests: endless jobs from Takbyn's notice board. Each template
 * (data/story/radiant.ts) gets a place picked at random from its pool,
 * filtered by the zone's level band. Finished jobs can be taken again.
 */
import { LOCATION, ZONE, QUEST } from '../data';
import type { GameStateData } from '../state/GameState';
import type { Rng } from '../core/Rng';
import { tr } from '../i18n';

export const RADIANT = ['rq_clear', 'rq_rescue', 'rq_deliver', 'rq_salvage', 'rq_defend'] as const;

/** Places each kind of job can send you. */
export const POOLS: Record<(typeof RADIANT)[number], string[]> = {
  rq_clear: ['rust_lookout', 'crab_flats', 'drone_mast', 'glas_skygarden', 'glas_camp', 'sankan_viaduct', 'sankan_pumphouse', 'sankan_camp', 'rost_yard', 'kelp_nest', 'djupet_rig', 'storm_camp', 'storm_airship'],
  rq_rescue: ['rust_lookout', 'glas_camp', 'sankan_viaduct', 'sankan_camp', 'rost_yard', 'djupet_rig', 'storm_camp'],
  rq_deliver: ['kransjon_market', 'kransjon_lighthouse', 'vera_tanker', 'kranen', 'kelp_greenhouse', 'rost_crane', 'storm_lighthouse'],
  rq_salvage: ['bus_wreck', 'ferry_wreck', 'glas_plaza_wreck', 'rost_drydock', 'kelp_wreck', 'djupet_sub', 'arken_wreck', 'storm_wreck'],
  rq_defend: ['takbyn', 'kransjon_market', 'kransjon_lighthouse', 'kelp_greenhouse'],
};

/** Places within reach of the player's level (zone min level ≤ level + 2). */
export function eligible(kind: (typeof RADIANT)[number], level: number): string[] {
  return POOLS[kind].filter((id) => {
    const z = ZONE.get(LOCATION.get(id)?.zone ?? '');
    return !!z && z.levelRange[0] <= level + 2;
  });
}

/** Pick a job not already running, with a place that differs from last time. */
export function pickRadiant(s: GameStateData, rng: Rng): { quest: string; loc: string } | null {
  const free = RADIANT.filter((q) => s.quests[q]?.status !== 'active');
  if (!free.length) return null;
  const order = [...free].sort(() => rng.next() - 0.5);
  for (const q of order) {
    const last = s.world.flags[`var:${q}`];
    const opts = eligible(q, s.player.level).filter((l) => l !== last);
    if (opts.length) return { quest: q, loc: rng.pick(opts) };
  }
  return null;
}

/** Forget a finished job's state so it can be taken again: progress, used placements, killed enemies. */
export function resetRadiant(s: GameStateData, quest: string, loc: string): void {
  delete s.quests[quest];
  for (const k of Object.keys(s.world.flags)) if (k.startsWith(`q:${quest}:`) || k.startsWith(`used:${quest}_`)) delete s.world.flags[k];
  s.world.killed = s.world.killed.filter((id) => !id.startsWith(`pl:${quest}_`));
  s.world.flags[`var:${quest}`] = loc;
}

/** Caps, XP and Flottan standing for a finished job. */
export function radiantReward(level: number): { caps: number; xp: number; rep: number } {
  return { caps: 30 + level * 8, xp: 50 + level * 12, rep: 3 };
}

/** Text parameters for a quest's journal lines (radiant jobs name their place). */
export function questParams(s: GameStateData, id: string): Record<string, string> {
  if (QUEST.get(id)?.type !== 'radiant') return {};
  const loc = s.world.flags[`var:${id}`];
  return { loc: typeof loc === 'string' ? tr(`locations.${loc}.name`) : '' };
}
