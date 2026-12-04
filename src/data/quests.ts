/**
 * Quest definitions (state machines). Text lives in i18n under
 * `quests.<id>.title`, `quests.<id>.desc`, `quests.<id>.s<n>` (journal entry
 * per stage) and `quests.<id>.obj.<objectiveId>`.
 */
import type { QuestDef } from './types';

export const QUESTS: QuestDef[] = [
  {
    id: 'mq01_flotten',
    type: 'main',
    giver: 'ilse',
    level: 1,
    stages: [
      { n: 10, objectives: [{ id: 'talk_ilse', kind: 'talk', target: 'ilse', at: 'family_raft' }], next: 20 },
      {
        n: 20,
        objectives: [
          { id: 'get_toolkit', kind: 'collect', target: 'ilse_toolkit', count: 1, at: 'bus_wreck' },
          { id: 'find_bus', kind: 'goto', target: 'bus_wreck', radius: 14, optional: true },
        ],
        next: 30,
      },
      { n: 30, objectives: [{ id: 'return_raft', kind: 'goto', target: 'family_raft', radius: 7 }], next: 40, onComplete: [{ event: 'drone_attack' }] },
      {
        n: 40,
        objectives: [
          { id: 'kill_drones', kind: 'kill', target: 'prologue_drones', count: 3, at: 'family_raft' },
          { id: 'open_chest', kind: 'interact', target: 'raft_chest', optional: true, at: 'family_raft' },
        ],
        next: 50,
        onComplete: [{ setFlag: 'prologue_fight_done' }],
      },
      { n: 50, objectives: [{ id: 'goto_takbyn', kind: 'goto', target: 'takbyn', radius: 22 }], next: 'done' },
    ],
    rewards: [{ xp: 100 }, { startQuest: 'mq02_takbyn' }],
  },
  {
    id: 'mq02_takbyn',
    type: 'main',
    giver: 'hedda',
    level: 1,
    stages: [
      { n: 10, objectives: [{ id: 'talk_hedda', kind: 'talk', target: 'hedda', at: 'takbyn' }], next: 20 },
      {
        n: 20,
        objectives: [
          { id: 'build_bed', kind: 'build', target: 'bed_simple', count: 1, at: 'takbyn' },
          { id: 'build_water', kind: 'build', target: 'rain_collector', count: 1, at: 'takbyn' },
          { id: 'build_food', kind: 'build', target: 'kelp_planter', count: 1, optional: true, at: 'takbyn' },
        ],
        next: 30,
      },
      { n: 30, objectives: [{ id: 'report_hedda', kind: 'talk', target: 'hedda', at: 'takbyn' }], next: 'done' },
    ],
    rewards: [{ xp: 150 }, { caps: 60 }, { give: 'salve', count: 2 }, { faction: { id: 'flottan', delta: 15 } }, { startQuest: 'mq03_sankan' }],
  },
  {
    id: 'sq_utkiken',
    type: 'side',
    giver: 'tomas',
    level: 2,
    stages: [
      { n: 10, objectives: [{ id: 'clear_lookout', kind: 'kill', target: 'lookout', count: 4, at: 'rust_lookout' }], next: 20 },
      { n: 20, objectives: [{ id: 'report_tomas', kind: 'talk', target: 'tomas', at: 'takbyn' }], next: 'done' },
    ],
    rewards: [{ xp: 120 }, { caps: 80 }, { give: 'ammo_pipe', count: 20 }, { faction: { id: 'flottan', delta: 10 } }, { faction: { id: 'rostkrok', delta: -10 } }],
  },
  {
    id: 'sq_konsum',
    type: 'side',
    giver: 'nell',
    level: 1,
    stages: [
      { n: 10, objectives: [{ id: 'get_cans', kind: 'collect', target: 'canned_fish', count: 3, requiresTide: 'low', at: 'sunken_konsum' }], next: 20 },
      { n: 20, objectives: [{ id: 'give_nell', kind: 'talk', target: 'nell', at: 'takbyn' }], next: 'done' },
    ],
    rewards: [{ xp: 80 }, { give: 'filter_pill', count: 2 }, { caps: 25 }],
  },
];
