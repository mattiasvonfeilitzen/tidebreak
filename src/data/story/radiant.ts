/**
 * Radiant quest templates. game/radiant.ts picks a place for each when it is
 * offered and stores it in world flag `var:<quest>`; `$<quest>` in targets
 * and placements resolves to it. Rewards scale with level (game/radiant.ts).
 */
import type { StoryModule } from './types';

const at = (q: string, stage = 10) => ({ quest: q, stage });

export const story: StoryModule = {
  quests: [
    { id: 'rq_clear', type: 'radiant', stages: [{ n: 10, objectives: [{ id: 'kill', kind: 'kill', target: 'rq_clear', count: 5, at: '$rq_clear' }], next: 'done' }] },
    {
      id: 'rq_rescue',
      type: 'radiant',
      stages: [
        {
          n: 10,
          objectives: [
            { id: 'guards', kind: 'kill', target: 'rq_rescue', count: 3, at: '$rq_rescue' },
            { id: 'free', kind: 'talk', target: 'rq_captive', at: '$rq_rescue' },
          ],
          next: 'done',
        },
      ],
    },
    {
      id: 'rq_deliver',
      type: 'radiant',
      stages: [{ n: 10, onEnter: [{ give: 'rq_supplies' }], objectives: [{ id: 'drop', kind: 'interact', target: 'rq_deliver_drop', at: '$rq_deliver' }], next: 'done' }],
    },
    { id: 'rq_salvage', type: 'radiant', stages: [{ n: 10, objectives: [{ id: 'cache', kind: 'interact', target: 'rq_salvage_cache', at: '$rq_salvage' }], next: 'done' }] },
    {
      id: 'rq_defend',
      type: 'radiant',
      stages: [
        { n: 10, objectives: [{ id: 'go', kind: 'goto', target: '$rq_defend', radius: 30 }], next: 20 },
        { n: 20, objectives: [{ id: 'kill', kind: 'kill', target: 'rq_defend', count: 5, at: '$rq_defend' }], next: 'done' },
      ],
    },
  ],
  dialogues: [
    {
      id: 'rq_captive',
      start: 'start',
      nodes: [
        { id: 'start', speaker: 'rq_captive', redirect: [{ if: { quest: 'rq_rescue', status: 'active' }, to: 'free' }], options: [{ id: 'bye', tone: 'neutral' }] },
        { id: 'free', speaker: 'rq_captive', options: [{ id: 'go', tone: 'yes', effects: [{ completeObjective: { quest: 'rq_rescue', objective: 'free' } }, { act: 'help' }] }] },
      ],
    },
  ],
  placements: [
    { id: 'takbyn_jobs', kind: 'object', look: 'board', at: 'takbyn', offset: [-4, 0, -12], repeat: true, effects: [{ event: 'radiant_offer' }] },
    { id: 'rq_clear_foes', kind: 'enemy', count: 5, tag: 'rq_clear', at: '$rq_clear', if: at('rq_clear') },
    { id: 'rq_rescue_guards', kind: 'enemy', enemy: 'raider', count: 3, tag: 'rq_rescue', at: '$rq_rescue', if: at('rq_rescue') },
    { id: 'rq_rescue_captive', kind: 'npc', npc: 'rq_captive', at: '$rq_rescue', offset: [2, 0, 2], if: at('rq_rescue') },
    { id: 'rq_deliver_drop', kind: 'object', look: 'crate', at: '$rq_deliver', if: at('rq_deliver'), effects: [{ take: 'rq_supplies' }], repeat: true },
    { id: 'rq_salvage_cache', kind: 'object', look: 'crate', at: '$rq_salvage', if: { all: [at('rq_salvage'), { not: { tide: 'high' } }] }, repeat: true, effects: [{ give: 'circuit_board', count: 2 }, { give: 'copper_wire', count: 3 }, { give: 'canned_fish', count: 2 }] },
    { id: 'rq_defend_wave', kind: 'enemy', enemy: 'raider', count: 5, tag: 'rq_defend', at: '$rq_defend', offset: [0, 0, 18], if: at('rq_defend', 20) },
  ],
  npcs: [{ id: 'rq_captive', faction: 'flottan', model: { body: 'm', skin: 2, hair: 1, hairColor: 2, outfit: 'fisher' }, dialogue: 'rq_captive' }],
  items: [{ id: 'rq_supplies', category: 'quest', weight: 4, value: 0, questItem: true, icon: '▣' }],
};
