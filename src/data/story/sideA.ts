/**
 * Story content module 'sideA': eight hand-written side quests (docs/STORY.md §6).
 * Every quest sets `<id>_utfall` (string) for the epilogue.
 */
import type { Condition, DialogueDef, Effect, ItemDef, NpcDef, PlacementDef, QuestDef } from '../types';
import type { StoryModule } from './types';

const active = (q: string): Condition => ({ quest: q, status: 'active' });
const completed = (q: string): Condition => ({ quest: q, status: 'completed' });
const at = (q: string, n: number): Condition => ({ quest: q, stage: n, status: 'active' });
const outcome = (q: string, v: string): Effect => ({ setFlag: `${q}_utfall`, value: v });
const was = (q: string, v: string): Condition => ({ flag: `${q}_utfall`, eq: v });
const is = (f: string, v: string): Condition => ({ flag: f, eq: v });
const flag = (f: string): Condition => ({ flag: f });
const not = (c: Condition): Condition => ({ not: c });
const all = (...c: Condition[]): Condition => ({ all: c });
const any = (...c: Condition[]): Condition => ({ any: c });
const qitem = (id: string, icon: string, weight = 0.1): ItemDef => ({ id, category: 'quest', weight, value: 0, questItem: true, icon });

const FY = 'sq_fyren';
const OR = 'sq_orkide';
const SK = 'sq_skuld';
const EK = 'sq_ekot';
const SM = 'sq_saltmarknad';
const PU = 'sq_pumpen';
const KR = 'sq_kranen';
const FL = 'sq_flykting';

// ---------------------------------------------------------------- quests
const quests: QuestDef[] = [
  {
    id: FY,
    type: 'side',
    giver: 'sq_fyren_henning',
    level: 3,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'loggbok', kind: 'flag', target: 'sq_fyren_l_loggbok', at: 'kransjon_lighthouse', optional: true },
          { id: 'vem', kind: 'flag', target: 'sq_fyren_mott', at: 'kransjon_lighthouse' },
        ],
        next: 20,
      },
      {
        n: 20,
        objectives: [
          { id: 'dunkar', kind: 'flag', target: 'sq_fyren_l_dunkar', at: 'kransjon_lighthouse', optional: true },
          { id: 'beslut', kind: 'flag', target: 'sq_fyren_beslut', at: 'kransjon_lighthouse' },
        ],
        next: 40,
        branches: [{ when: is('sq_fyren_beslut', 'batteri'), next: 30 }],
      },
      { n: 30, objectives: [{ id: 'lopare', kind: 'kill', target: 'sq_fyren_lopare', count: 3, at: 'kransjon_lighthouse', effects: [{ faction: { id: 'rostkrok', delta: -5 } }] }], next: 40 },
      { n: 40, objectives: [{ id: 'henning', kind: 'flag', target: 'sq_fyren_utfall', at: 'kransjon_lighthouse' }], next: 'done' },
    ],
    rewards: [{ xp: 150 }],
  },
  {
    id: OR,
    type: 'side',
    giver: 'sq_orkide_lovisa',
    level: 8,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'filter', kind: 'collect', target: 'sq_orkide_filter', at: 'glas_dronehub', optional: true },
          { id: 'journal', kind: 'flag', target: 'sq_orkide_l_journal', at: 'glas_skygarden', optional: true },
          { id: 'maklare', kind: 'flag', target: 'sq_orkide_mott_maklare', at: 'glas_plaza_wreck', optional: true },
          { id: 'beslut', kind: 'flag', target: 'sq_orkide_utfall', at: 'glas_skygarden' },
        ],
        next: 'done',
      },
    ],
    rewards: [{ xp: 250 }],
  },
  {
    id: SK,
    type: 'side',
    giver: 'sq_skuld_majken',
    level: 4,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'skuldbok', kind: 'flag', target: 'sq_skuld_l_skuldbok', at: 'bus_wreck', optional: true },
          { id: 'vidar', kind: 'flag', target: 'sq_skuld_vidar_klar', at: 'bus_wreck' },
        ],
        next: 30,
        branches: [
          { when: flag('sq_skuld_strid'), next: 20 },
          { when: was(SK, 'forradd'), next: 'done' },
        ],
      },
      {
        n: 20,
        objectives: [{ id: 'gang', kind: 'kill', target: 'sq_skuld_gang', count: 3, at: 'bus_wreck', effects: [outcome(SK, 'strid'), { faction: { id: 'rostkrok', delta: -10 } }] }],
        next: 30,
      },
      { n: 30, objectives: [{ id: 'majken', kind: 'flag', target: 'sq_skuld_klar', at: 'kransjon_market' }], next: 'done' },
    ],
    rewards: [{ xp: 150 }],
  },
  {
    id: EK,
    type: 'side',
    giver: 'sq_ekot_pontus',
    level: 10,
    stages: [
      { n: 10, objectives: [{ id: 'konsol', kind: 'interact', target: 'sq_ekot_konsol', at: 'glas_offices' }], next: 20 },
      {
        n: 20,
        objectives: [
          { id: 'logg', kind: 'flag', target: 'sq_ekot_l_logg', at: 'glas_offices', optional: true },
          { id: 'kort', kind: 'flag', target: 'sq_ekot_l_kort', at: 'glas_offices', optional: true },
          { id: 'beslut', kind: 'flag', target: 'sq_ekot_beslut', at: 'glas_offices' },
        ],
        next: 30,
      },
      { n: 30, objectives: [{ id: 'pontus', kind: 'flag', target: 'sq_ekot_utfall', at: 'glas_offices' }], next: 'done' },
    ],
    rewards: [{ xp: 300 }],
  },
  {
    id: SM,
    type: 'side',
    giver: 'sq_saltmarknad_birgitta',
    level: 5,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'kropp', kind: 'flag', target: 'sq_saltmarknad_l_band', at: 'kransjon_market', optional: true },
          { id: 'liggare', kind: 'flag', target: 'sq_saltmarknad_l_liggare', at: 'kransjon_market', optional: true },
          { id: 'kniv', kind: 'flag', target: 'sq_saltmarknad_l_kniv', at: 'kransjon_market', optional: true },
          { id: 'prov', kind: 'flag', target: 'sq_saltmarknad_l_gift', at: 'kransjon_market', optional: true },
          { id: 'alibi', kind: 'flag', target: 'sq_saltmarknad_l_alibi', at: 'rust_lookout', optional: true, hidden: true },
          { id: 'anklaga', kind: 'flag', target: 'sq_saltmarknad_anklagad', at: 'kransjon_market' },
        ],
        next: 'done',
        branches: [{ when: is('sq_saltmarknad_anklagad', 'bror'), next: 20 }],
      },
      { n: 20, objectives: [{ id: 'hamnd', kind: 'kill', target: 'sq_saltmarknad_hamnd', count: 4, at: 'kransjon_market' }], next: 'done' },
    ],
    rewards: [{ xp: 200 }],
  },
  {
    id: PU,
    type: 'side',
    giver: 'sq_pumpen_linnea',
    level: 7,
    stages: [
      { n: 10, objectives: [{ id: 'arvid', kind: 'flag', target: 'sq_pumpen_mott', at: 'sankan_pump' }], next: 20 },
      {
        n: 20,
        objectives: [
          { id: 'ritning', kind: 'flag', target: 'sq_pumpen_l_ritning', at: 'sankan_pump', optional: true },
          { id: 'beslut', kind: 'flag', target: 'sq_pumpen_beslut', at: 'sankan_pump' },
        ],
        next: 40,
        branches: [{ when: is('sq_pumpen_beslut', 'omlagd'), next: 30 }],
      },
      { n: 30, objectives: [{ id: 'hamnd', kind: 'kill', target: 'sq_pumpen_hamnd', count: 4, at: 'sankan_pumphouse' }], next: 40 },
      { n: 40, objectives: [{ id: 'linnea', kind: 'flag', target: 'sq_pumpen_utfall', at: 'sankan_stash' }], next: 'done' },
    ],
    rewards: [{ xp: 250 }],
  },
  {
    id: KR,
    type: 'side',
    giver: 'sq_kranen_kurt',
    level: 3,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'burkar', kind: 'flag', target: 'sq_kranen_l_burkar', at: 'kranen', optional: true },
          { id: 'malare', kind: 'flag', target: 'sq_kranen_mott', at: 'kranen' },
        ],
        next: 20,
      },
      {
        n: 20,
        objectives: [
          { id: 'brev', kind: 'flag', target: 'sq_kranen_l_brev', at: 'kranen', optional: true },
          { id: 'beslut', kind: 'flag', target: 'sq_kranen_beslut', at: 'kranen' },
        ],
        next: 30,
      },
      { n: 30, objectives: [{ id: 'kurt', kind: 'flag', target: 'sq_kranen_utfall', at: 'takbyn' }], next: 'done' },
    ],
    rewards: [{ xp: 120 }],
  },
  {
    id: FL,
    type: 'side',
    giver: 'sq_flykting_elias',
    level: 13,
    stages: [
      { n: 10, objectives: [{ id: 'elias', kind: 'flag', target: 'sq_flykting_mott', at: 'ferry_wreck' }], next: 20 },
      {
        n: 20,
        objectives: [
          { id: 'lista', kind: 'collect', target: 'sq_flykting_lista', at: 'arken_wreck' },
          { id: 'vakter', kind: 'kill', target: 'sq_flykting_vakter', count: 2, at: 'arken_wreck', optional: true },
          { id: 'stahl', kind: 'flag', target: 'sq_flykting_mott_stahl', at: 'kransjon_market', optional: true },
        ],
        next: 30,
      },
      {
        n: 30,
        objectives: [{ id: 'beslut', kind: 'flag', target: 'sq_flykting_beslut', at: 'ferry_wreck' }],
        next: 'done',
        branches: [{ when: is('sq_flykting_beslut', 'gomd'), next: 40 }],
      },
      {
        n: 40,
        objectives: [
          {
            id: 'jagare',
            kind: 'kill',
            target: 'sq_flykting_jagare',
            count: 3,
            at: 'ferry_wreck',
            effects: [outcome(FL, 'gomd'), { take: 'sq_flykting_lista' }, { faction: { id: 'flottan', delta: 10 } }, { faction: { id: 'konsortiet', delta: -10 } }],
          },
        ],
        next: 'done',
      },
    ],
    rewards: [{ xp: 350 }],
  },
];

// ---------------------------------------------------------------- dialogues
const dialogues: DialogueDef[] = [
  // ------------------------------------------------ sq_fyren
  {
    id: 'sq_fyren_henning',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_fyren_henning',
        redirect: [
          { if: completed(FY), to: 'after' },
          { if: at(FY, 40), to: 'rapport' },
          { if: active(FY), to: 'waiting' },
        ],
        options: [
          { id: 'fyren', next: 'fyren', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'fyren',
        speaker: 'sq_fyren_henning',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: FY }] },
          { id: 'betalt', next: 'betalt', tone: 'question' },
          { id: 'nej', tone: 'no' },
        ],
      },
      {
        id: 'betalt',
        speaker: 'sq_fyren_henning',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: FY }] },
          { id: 'nej', tone: 'no' },
        ],
      },
      { id: 'waiting', speaker: 'sq_fyren_henning', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'rapport',
        speaker: 'sq_fyren_henning',
        redirect: [
          { if: is('sq_fyren_beslut', 'slacka'), to: 'r_slackt' },
          { if: is('sq_fyren_beslut', 'krossa'), to: 'r_krossad' },
          { if: is('sq_fyren_beslut', 'batteri'), to: 'r_egen' },
          { if: is('sq_fyren_beslut', 'affar'), to: 'r_affar' },
        ],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      {
        id: 'r_slackt',
        speaker: 'sq_fyren_henning',
        options: [{ id: 'ok', tone: 'yes', effects: [outcome(FY, 'slackt'), { caps: 60 }, { faction: { id: 'flottan', delta: 5 } }, { act: 'kind' }] }],
      },
      {
        id: 'r_krossad',
        speaker: 'sq_fyren_henning',
        options: [{ id: 'ok', tone: 'neutral', effects: [outcome(FY, 'krossad'), { caps: 90 }, { faction: { id: 'rostkrok', delta: -5 } }] }],
      },
      {
        id: 'r_egen',
        speaker: 'sq_fyren_henning',
        options: [
          { id: 'overtala', next: 'r_egen_ja', tone: 'neutral', check: { attr: 'cha', difficulty: 5, fail: 'r_egen_nej' } },
          { id: 'strunt', tone: 'sarcastic', effects: [outcome(FY, 'egen')] },
        ],
      },
      {
        id: 'r_egen_ja',
        speaker: 'sq_fyren_henning',
        effects: [outcome(FY, 'egen'), { caps: 60 }, { faction: { id: 'flottan', delta: 5 } }],
        options: [{ id: 'ok', tone: 'yes' }],
      },
      { id: 'r_egen_nej', speaker: 'sq_fyren_henning', options: [{ id: 'strunt', tone: 'sarcastic', effects: [outcome(FY, 'egen')] }] },
      {
        id: 'r_affar',
        speaker: 'sq_fyren_henning',
        options: [
          { id: 'spoken', next: 'r_affar_ja', tone: 'neutral', check: { attr: 'cha', difficulty: 4, fail: 'r_affar_nej' } },
          { id: 'sanning', next: 'r_affar_sant', tone: 'yes' },
        ],
      },
      { id: 'r_affar_ja', speaker: 'sq_fyren_henning', effects: [outcome(FY, 'affar'), { caps: 30 }], options: [{ id: 'ok', tone: 'neutral' }] },
      { id: 'r_affar_nej', speaker: 'sq_fyren_henning', effects: [outcome(FY, 'affar'), { faction: { id: 'flottan', delta: -5 } }], options: [{ id: 'ok', tone: 'neutral' }] },
      {
        id: 'r_affar_sant',
        speaker: 'sq_fyren_henning',
        effects: [outcome(FY, 'affar'), { faction: { id: 'flottan', delta: -3 } }, { faction: { id: 'rostkrok', delta: 3 } }],
        options: [{ id: 'ok', tone: 'neutral' }],
      },
      { id: 'after', speaker: 'sq_fyren_henning', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_fyren_saga',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_fyren_saga',
        redirect: [
          { if: all(completed(FY), was(FY, 'slackt')), to: 'after_slackt' },
          { if: all(completed(FY), was(FY, 'egen')), to: 'after_egen' },
          { if: all(completed(FY), was(FY, 'affar')), to: 'after_affar' },
          { if: flag('sq_fyren_beslut'), to: 'waiting' },
          { if: flag('sq_fyren_mott'), to: 'again' },
        ],
        effects: [{ setFlag: 'sq_fyren_mott' }],
        options: [
          { id: 'vem', next: 'vem', tone: 'question' },
          { id: 'fyren', next: 'fyren', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'vem',
        speaker: 'sq_fyren_saga',
        options: [
          { id: 'ute', next: 'ute', tone: 'question' },
          { id: 'fyren', next: 'fyren', tone: 'question' },
        ],
      },
      { id: 'ute', speaker: 'sq_fyren_saga', options: [{ id: 'fyren', next: 'fyren', tone: 'question' }] },
      {
        id: 'fyren',
        speaker: 'sq_fyren_saga',
        options: [
          { id: 'slacka', next: 'slacka_ja', tone: 'neutral', check: { attr: 'cha', difficulty: 6, fail: 'slacka_nej' } },
          { id: 'dunkar', next: 'dunkar', tone: 'question', if: flag('sq_fyren_l_dunkar') },
          { id: 'batteri', next: 'batteri', tone: 'yes', if: { item: 'car_battery' } },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'slacka_ja', speaker: 'sq_fyren_saga', effects: [{ setFlag: 'sq_fyren_beslut', value: 'slacka' }, { act: 'kind' }], options: [{ id: 'ok', tone: 'yes' }] },
      {
        id: 'slacka_nej',
        speaker: 'sq_fyren_saga',
        options: [
          { id: 'tillbaka', next: 'fyren', tone: 'neutral' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'dunkar',
        speaker: 'sq_fyren_saga',
        options: [
          { id: 'batteri', next: 'batteri', tone: 'yes', if: { item: 'car_battery' } },
          { id: 'affar', next: 'affar', tone: 'sarcastic' },
          { id: 'slacka', next: 'slacka_ja', tone: 'neutral', check: { attr: 'cha', difficulty: 4, fail: 'slacka_nej' } },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'batteri',
        speaker: 'sq_fyren_saga',
        effects: [{ take: 'car_battery' }, { setFlag: 'sq_fyren_beslut', value: 'batteri' }, { act: 'help' }],
        options: [{ id: 'ok', tone: 'yes' }],
      },
      { id: 'affar', speaker: 'sq_fyren_saga', effects: [{ setFlag: 'sq_fyren_beslut', value: 'affar' }, { act: 'greedy' }], options: [{ id: 'ok', tone: 'neutral' }] },
      { id: 'waiting', speaker: 'sq_fyren_saga', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'again',
        speaker: 'sq_fyren_saga',
        options: [
          { id: 'fyren', next: 'fyren', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'after_slackt', speaker: 'sq_fyren_saga', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after_egen', speaker: 'sq_fyren_saga', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after_affar', speaker: 'sq_fyren_saga', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_fyren_lins',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'player',
        options: [
          { id: 'krossa', next: 'krossad', tone: 'no' },
          { id: 'lat', tone: 'neutral' },
        ],
      },
      { id: 'krossad', speaker: 'player', effects: [{ setFlag: 'sq_fyren_beslut', value: 'krossa' }, { act: 'cruel' }], options: [{ id: 'ok', tone: 'neutral' }] },
    ],
  },
  // ------------------------------------------------ sq_orkide
  {
    id: 'sq_orkide_lovisa',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_orkide_lovisa',
        redirect: [
          { if: all(completed(OR), was(OR, 'orkide')), to: 'after_orkide' },
          { if: all(completed(OR), was(OR, 'lovisa')), to: 'after_lovisa' },
          { if: completed(OR), to: 'after_arken' },
          { if: all(active(OR), flag('sq_orkide_stulen')), to: 'stulen' },
          { if: all(active(OR), flag('sq_orkide_gav')), to: 'gav' },
          { if: active(OR), to: 'waiting' },
        ],
        options: [
          { id: 'vad', next: 'vad', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'vad', speaker: 'sq_orkide_lovisa', options: [{ id: 'var', next: 'var', tone: 'question' }, { id: 'bye', tone: 'neutral' }] },
      {
        id: 'var',
        speaker: 'sq_orkide_lovisa',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: OR }] },
          { id: 'maklare', next: 'maklare_info', tone: 'question' },
          { id: 'nej', tone: 'no' },
        ],
      },
      {
        id: 'maklare_info',
        speaker: 'sq_orkide_lovisa',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: OR }] },
          { id: 'nej', tone: 'no' },
        ],
      },
      {
        id: 'waiting',
        speaker: 'sq_orkide_lovisa',
        options: [
          { id: 'ge', next: 'ge', tone: 'yes', if: all({ item: 'sq_orkide_filter' }, not({ item: 'sq_orkide_orkide' })) },
          { id: 'mask', next: 'mask', tone: 'question', if: all({ item: 'sq_orkide_filter' }, flag('sq_orkide_l_journal')) },
          { id: 'salja', next: 'salja_ja', tone: 'neutral', check: { attr: 'cha', difficulty: 5, fail: 'salja_nej' } },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'ge',
        speaker: 'sq_orkide_lovisa',
        effects: [{ take: 'sq_orkide_filter' }, outcome(OR, 'orkide'), { give: 'antitox', count: 2 }, { act: 'help' }],
        options: [{ id: 'ok', tone: 'yes' }],
      },
      {
        id: 'mask',
        speaker: 'sq_orkide_lovisa',
        options: [
          { id: 'overtala', next: 'mask_ja', tone: 'neutral', check: { attr: 'cha', difficulty: 6, fail: 'mask_nej' } },
          { id: 'ge', next: 'ge', tone: 'yes', if: not({ item: 'sq_orkide_orkide' }) },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'mask_ja',
        speaker: 'sq_orkide_lovisa',
        effects: [{ take: 'sq_orkide_filter' }, outcome(OR, 'lovisa'), { faction: { id: 'flottan', delta: 3 } }, { act: 'kind' }],
        options: [{ id: 'ok', tone: 'yes' }],
      },
      {
        id: 'mask_nej',
        speaker: 'sq_orkide_lovisa',
        options: [
          { id: 'ge', next: 'ge', tone: 'yes', if: not({ item: 'sq_orkide_orkide' }) },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'salja_ja',
        speaker: 'sq_orkide_lovisa',
        effects: [{ give: 'sq_orkide_orkide' }, { setFlag: 'sq_orkide_gav' }],
        options: [{ id: 'ok', tone: 'neutral' }],
      },
      { id: 'salja_nej', speaker: 'sq_orkide_lovisa', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'gav',
        speaker: 'sq_orkide_lovisa',
        options: [
          { id: 'filter', next: 'andas', tone: 'yes', if: { item: 'sq_orkide_filter' } },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'andas',
        speaker: 'sq_orkide_lovisa',
        effects: [{ take: 'sq_orkide_filter' }, { setFlag: 'sq_orkide_andas' }, { act: 'kind' }],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      {
        id: 'stulen',
        speaker: 'sq_orkide_lovisa',
        options: [
          { id: 'tillbaka', next: 'tillbaka', tone: 'yes', if: { item: 'sq_orkide_orkide' }, effects: [{ take: 'sq_orkide_orkide' }, { setFlag: 'sq_orkide_stulen', value: false }, { act: 'kind' }] },
          { id: 'ga', tone: 'no', effects: [{ act: 'cruel' }] },
        ],
      },
      { id: 'tillbaka', speaker: 'sq_orkide_lovisa', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after_orkide', speaker: 'sq_orkide_lovisa', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after_lovisa', speaker: 'sq_orkide_lovisa', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after_arken', speaker: 'sq_orkide_lovisa', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_orkide_maklare',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_orkide_maklare',
        redirect: [{ if: { item: 'sq_orkide_orkide' }, to: 'kop' }],
        effects: [{ setFlag: 'sq_orkide_mott_maklare' }],
        options: [
          { id: 'vill', next: 'vill', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'vill',
        speaker: 'sq_orkide_maklare',
        options: [
          { id: 'moral', next: 'moral', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'moral', speaker: 'sq_orkide_maklare', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'kop',
        speaker: 'sq_orkide_maklare',
        effects: [{ setFlag: 'sq_orkide_mott_maklare' }],
        options: [
          { id: 'salj', next: 'salt', tone: 'yes' },
          { id: 'mer', next: 'salt_mer', tone: 'sarcastic', check: { attr: 'cha', difficulty: 6, fail: 'kop_nej' } },
          { id: 'nej', tone: 'no' },
        ],
      },
      {
        id: 'kop_nej',
        speaker: 'sq_orkide_maklare',
        options: [
          { id: 'salj', next: 'salt', tone: 'yes' },
          { id: 'nej', tone: 'no' },
        ],
      },
      {
        id: 'salt',
        speaker: 'sq_orkide_maklare',
        effects: [{ take: 'sq_orkide_orkide' }, { caps: 300 }, { faction: { id: 'konsortiet', delta: 8 } }, outcome(OR, 'arken'), { act: 'greedy' }],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      {
        id: 'salt_mer',
        speaker: 'sq_orkide_maklare',
        effects: [{ take: 'sq_orkide_orkide' }, { caps: 400 }, { faction: { id: 'konsortiet', delta: 8 } }, outcome(OR, 'arken'), { act: 'greedy' }],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
    ],
  },
  // ------------------------------------------------ sq_skuld
  {
    id: 'sq_skuld_majken',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_skuld_majken',
        redirect: [
          { if: completed(SK), to: 'after' },
          { if: at(SK, 30), to: 'tack' },
          { if: active(SK), to: 'waiting' },
        ],
        options: [
          { id: 'vem', next: 'vem', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'vem', speaker: 'sq_skuld_majken', options: [{ id: 'skyldig', next: 'skyldig', tone: 'question' }] },
      {
        id: 'skyldig',
        speaker: 'sq_skuld_majken',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: SK }] },
          { id: 'varfor', next: 'varfor', tone: 'question' },
          { id: 'nej', tone: 'no' },
        ],
      },
      {
        id: 'varfor',
        speaker: 'sq_skuld_majken',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: SK }] },
          { id: 'nej', tone: 'no' },
        ],
      },
      {
        id: 'waiting',
        speaker: 'sq_skuld_majken',
        options: [
          { id: 'kompass', next: 'kompass', tone: 'question', if: not({ item: 'sq_skuld_kompass' }) },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'kompass', speaker: 'sq_skuld_majken', effects: [{ give: 'sq_skuld_kompass' }], options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'tack',
        speaker: 'sq_skuld_majken',
        redirect: [
          { if: was(SK, 'betald'), to: 'tack_betald' },
          { if: was(SK, 'lurad'), to: 'tack_lurad' },
          { if: was(SK, 'strid'), to: 'tack_strid' },
          { if: was(SK, 'overtalad'), to: 'tack_ovr' },
        ],
        options: [{ id: 'ok', tone: 'yes', effects: [{ setFlag: 'sq_skuld_klar' }] }],
      },
      {
        id: 'tack_betald',
        speaker: 'sq_skuld_majken',
        options: [{ id: 'ok', tone: 'yes', effects: [{ setFlag: 'sq_skuld_klar' }, { give: 'w_u_gamla_bettan' }, { take: 'sq_skuld_kompass' }, { faction: { id: 'flottan', delta: 5 } }] }],
      },
      {
        id: 'tack_lurad',
        speaker: 'sq_skuld_majken',
        options: [{ id: 'ok', tone: 'yes', effects: [{ setFlag: 'sq_skuld_klar' }, { give: 'w_u_gamla_bettan' }, { faction: { id: 'flottan', delta: 5 } }] }],
      },
      {
        id: 'tack_strid',
        speaker: 'sq_skuld_majken',
        options: [{ id: 'ok', tone: 'yes', effects: [{ setFlag: 'sq_skuld_klar' }, { give: 'w_u_gamla_bettan' }, { take: 'sq_skuld_kompass' }, { faction: { id: 'flottan', delta: 5 } }] }],
      },
      {
        id: 'tack_ovr',
        speaker: 'sq_skuld_majken',
        options: [{ id: 'ok', tone: 'yes', effects: [{ setFlag: 'sq_skuld_klar' }, { give: 'w_u_gamla_bettan' }, { take: 'sq_skuld_kompass' }, { faction: { id: 'flottan', delta: 5 } }] }],
      },
      { id: 'after', speaker: 'sq_skuld_majken', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_skuld_vidar',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_skuld_vidar',
        options: [
          { id: 'skuld', next: 'skuld', tone: 'question', if: active(SK) },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'skuld',
        speaker: 'sq_skuld_vidar',
        options: [
          { id: 'betala', next: 'betald', tone: 'yes', if: { caps: 250 } },
          { id: 'overtala', next: 'overtala_ja', tone: 'neutral', check: { attr: 'cha', difficulty: 6, fail: 'overtala_nej' } },
          { id: 'drunknad', next: 'drunknad_ja', tone: 'sarcastic', if: { item: 'sq_skuld_kompass' }, check: { attr: 'ins', difficulty: 5, fail: 'drunknad_nej' } },
          { id: 'annat', next: 'annat', tone: 'question' },
        ],
      },
      {
        id: 'annat',
        speaker: 'sq_skuld_vidar',
        options: [
          { id: 'anfall', next: 'anfall', tone: 'no' },
          { id: 'forrad', next: 'forrad', tone: 'neutral' },
          { id: 'tillbaka', next: 'skuld', tone: 'neutral' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'betald',
        speaker: 'sq_skuld_vidar',
        effects: [{ caps: -250 }, outcome(SK, 'betald'), { setFlag: 'sq_skuld_vidar_klar' }, { faction: { id: 'rostkrok', delta: 5 } }, { act: 'bribe' }],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      {
        id: 'overtala_ja',
        speaker: 'sq_skuld_vidar',
        effects: [outcome(SK, 'overtalad'), { setFlag: 'sq_skuld_vidar_klar' }, { act: 'kind' }],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      {
        id: 'overtala_nej',
        speaker: 'sq_skuld_vidar',
        options: [
          { id: 'tillbaka', next: 'skuld', tone: 'neutral' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'drunknad_ja',
        speaker: 'sq_skuld_vidar',
        effects: [{ take: 'sq_skuld_kompass' }, outcome(SK, 'lurad'), { setFlag: 'sq_skuld_vidar_klar' }],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      {
        id: 'drunknad_nej',
        speaker: 'sq_skuld_vidar',
        options: [
          { id: 'tillbaka', next: 'skuld', tone: 'neutral' },
          { id: 'anfall', next: 'anfall', tone: 'no' },
        ],
      },
      { id: 'anfall', speaker: 'sq_skuld_vidar', effects: [{ setFlag: 'sq_skuld_strid' }, { setFlag: 'sq_skuld_vidar_klar' }], options: [{ id: 'ok', tone: 'no' }] },
      {
        id: 'forrad',
        speaker: 'sq_skuld_vidar',
        effects: [{ caps: 120 }, outcome(SK, 'forradd'), { setFlag: 'sq_skuld_vidar_klar' }, { faction: { id: 'rostkrok', delta: 10 } }, { act: 'cruel' }, { act: 'greedy' }],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
    ],
  },
  // ------------------------------------------------ sq_ekot
  {
    id: 'sq_ekot_pontus',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_ekot_pontus',
        redirect: [
          { if: all(completed(EK), any(was(EK, 'ovning'), was(EK, 'raderad'))), to: 'after_upp' },
          { if: completed(EK), to: 'after' },
          { if: at(EK, 30), to: 'rapport' },
          { if: active(EK), to: 'waiting' },
        ],
        options: [
          { id: 'hiss', next: 'hiss', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'hiss',
        speaker: 'sq_ekot_pontus',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: EK }] },
          { id: 'nej', tone: 'no' },
        ],
      },
      {
        id: 'waiting',
        speaker: 'sq_ekot_pontus',
        options: [
          { id: 'lamna', next: 'lamna', tone: 'no', if: at(EK, 20) },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'lamna',
        speaker: 'sq_ekot_pontus',
        effects: [{ setFlag: 'sq_ekot_beslut', value: 'lamnad' }, outcome(EK, 'lamnad'), { act: 'kind' }],
        options: [{ id: 'ok', tone: 'neutral' }],
      },
      {
        id: 'rapport',
        speaker: 'sq_ekot_pontus',
        redirect: [
          { if: is('sq_ekot_beslut', 'ovning'), to: 'r_ovning' },
          { if: is('sq_ekot_beslut', 'raderad'), to: 'r_raderad' },
          { if: is('sq_ekot_beslut', 'sanning'), to: 'r_sanning' },
        ],
        options: [{ id: 'ok', tone: 'neutral', effects: [outcome(EK, 'lamnad')] }],
      },
      { id: 'r_ovning', speaker: 'sq_ekot_pontus', options: [{ id: 'ok', tone: 'yes', effects: [outcome(EK, 'ovning'), { caps: 200 }] }] },
      { id: 'r_raderad', speaker: 'sq_ekot_pontus', options: [{ id: 'ok', tone: 'yes', effects: [outcome(EK, 'raderad'), { caps: 200 }] }] },
      { id: 'r_sanning', speaker: 'sq_ekot_pontus', options: [{ id: 'ok', tone: 'neutral', effects: [outcome(EK, 'sanning'), { xp: 100 }] }] },
      { id: 'after_upp', speaker: 'sq_ekot_pontus', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after', speaker: 'sq_ekot_pontus', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_ekot_alma',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_ekot_hiss',
        redirect: [
          { if: is('sq_ekot_beslut', 'sanning'), to: 'tyst' },
          { if: is('sq_ekot_beslut', 'raderad'), to: 'dum' },
          { if: is('sq_ekot_beslut', 'ovning'), to: 'glad' },
        ],
        effects: [{ completeObjective: { quest: EK, objective: 'konsol' } }],
        options: [
          { id: 'ar', next: 'ar', tone: 'question' },
          { id: 'last', next: 'last', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'ar',
        speaker: 'sq_ekot_hiss',
        options: [
          { id: 'sanning', next: 'sanning', tone: 'neutral', if: active(EK) },
          { id: 'last', next: 'last', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'last',
        speaker: 'sq_ekot_hiss',
        options: [
          { id: 'sanning', next: 'sanning', tone: 'neutral', if: active(EK) },
          { id: 'klartecken', next: 'klartecken', tone: 'sarcastic', if: all(active(EK), { item: 'sq_ekot_passerkort' }) },
          { id: 'radera', next: 'radera', tone: 'no', if: active(EK), check: { attr: 'tec', difficulty: 6, fail: 'radera_nej' } },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'sanning',
        speaker: 'sq_ekot_hiss',
        options: [
          { id: 'logg', next: 'sanning_ja', tone: 'neutral', if: flag('sq_ekot_l_logg') },
          { id: 'beratta', next: 'sanning_ja', tone: 'neutral', check: { attr: 'cha', difficulty: 7, fail: 'sanning_nej' } },
          { id: 'tillbaka', next: 'last', tone: 'neutral' },
        ],
      },
      {
        id: 'sanning_nej',
        speaker: 'sq_ekot_hiss',
        options: [
          { id: 'tillbaka', next: 'last', tone: 'neutral' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'sanning_ja', speaker: 'sq_ekot_hiss', options: [{ id: 'oppna', next: 'oppna', tone: 'yes', effects: [{ act: 'kind' }] }] },
      {
        id: 'oppna',
        speaker: 'sq_ekot_hiss',
        effects: [{ setFlag: 'sq_ekot_beslut', value: 'sanning' }],
        options: [
          { id: 'namn', next: 'namn', tone: 'yes' },
          { id: 'sov', tone: 'neutral' },
        ],
      },
      { id: 'namn', speaker: 'sq_ekot_hiss', options: [{ id: 'ok', tone: 'neutral' }] },
      { id: 'klartecken', speaker: 'sq_ekot_hiss', effects: [{ setFlag: 'sq_ekot_beslut', value: 'ovning' }], options: [{ id: 'ok', tone: 'neutral' }] },
      {
        id: 'radera',
        speaker: 'player',
        options: [
          { id: 'ja', next: 'raderad', tone: 'yes', effects: [{ setFlag: 'sq_ekot_beslut', value: 'raderad' }, { act: 'hack' }] },
          { id: 'nej', next: 'last', tone: 'no' },
        ],
      },
      { id: 'raderad', speaker: 'sq_ekot_hiss', options: [{ id: 'ok', tone: 'neutral' }] },
      { id: 'radera_nej', speaker: 'player', options: [{ id: 'tillbaka', next: 'last', tone: 'neutral' }] },
      { id: 'tyst', speaker: 'player', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'dum', speaker: 'sq_ekot_hiss', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'glad', speaker: 'sq_ekot_hiss', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  // ------------------------------------------------ sq_saltmarknad
  {
    id: 'sq_saltmarknad_birgitta',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_saltmarknad_birgitta',
        redirect: [
          { if: all(completed(SM), any(was(SM, 'gunnel'), was(SM, 'bekant'))), to: 'after_ratt' },
          { if: all(completed(SM), was(SM, 'flydde')), to: 'after_flydde' },
          { if: completed(SM), to: 'after_fel' },
          { if: at(SM, 20), to: 'hamnd' },
          { if: active(SM), to: 'waiting' },
        ],
        options: [
          { id: 'mord', next: 'mord', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'mord',
        speaker: 'sq_saltmarknad_birgitta',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: SM }] },
          { id: 'misstankta', next: 'misstankta', tone: 'question' },
          { id: 'nej', tone: 'no' },
        ],
      },
      {
        id: 'misstankta',
        speaker: 'sq_saltmarknad_birgitta',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: SM }] },
          { id: 'nej', tone: 'no' },
        ],
      },
      {
        id: 'waiting',
        speaker: 'sq_saltmarknad_birgitta',
        options: [
          { id: 'anklaga', next: 'anklaga', tone: 'yes' },
          { id: 'misstankta', next: 'misstankta2', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'misstankta2', speaker: 'sq_saltmarknad_birgitta', options: [{ id: 'tillbaka', next: 'waiting', tone: 'neutral' }] },
      {
        id: 'anklaga',
        speaker: 'sq_saltmarknad_birgitta',
        options: [
          { id: 'jonna', next: 'a_jonna', tone: 'neutral' },
          { id: 'torvald', next: 'a_torvald', tone: 'neutral' },
          { id: 'bror', next: 'a_bror', tone: 'neutral' },
          { id: 'gunnel', next: 'a_gunnel', tone: 'neutral', if: any(flag('sq_saltmarknad_l_band'), flag('sq_saltmarknad_l_kniv'), flag('sq_saltmarknad_l_liggare')) },
        ],
      },
      {
        id: 'a_jonna',
        speaker: 'sq_saltmarknad_birgitta',
        effects: [{ setFlag: 'sq_saltmarknad_anklagad', value: 'jonna' }, outcome(SM, 'jonna'), { caps: 100 }],
        options: [{ id: 'ok', tone: 'neutral' }],
      },
      {
        id: 'a_torvald',
        speaker: 'sq_saltmarknad_birgitta',
        effects: [{ setFlag: 'sq_saltmarknad_anklagad', value: 'torvald' }, outcome(SM, 'torvald'), { caps: 100 }],
        options: [{ id: 'ok', tone: 'neutral' }],
      },
      {
        id: 'a_bror',
        speaker: 'sq_saltmarknad_birgitta',
        effects: [{ setFlag: 'sq_saltmarknad_anklagad', value: 'bror' }, outcome(SM, 'bror'), { caps: 100 }, { faction: { id: 'rostkrok', delta: -15 } }],
        options: [{ id: 'ok', tone: 'no' }],
      },
      {
        id: 'a_gunnel',
        speaker: 'sq_saltmarknad_birgitta',
        options: [
          { id: 'bevis', next: 'a_gunnel_bevis', tone: 'yes', if: any(flag('sq_saltmarknad_l_kniv'), all(flag('sq_saltmarknad_l_liggare'), flag('sq_saltmarknad_l_band'))) },
          { id: 'lita', next: 'a_gunnel_bevis', tone: 'neutral', check: { attr: 'cha', difficulty: 6, fail: 'a_gunnel_nej' } },
          { id: 'tillbaka', next: 'anklaga', tone: 'neutral' },
        ],
      },
      {
        id: 'a_gunnel_nej',
        speaker: 'sq_saltmarknad_birgitta',
        options: [
          { id: 'tillbaka', next: 'anklaga', tone: 'neutral' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'a_gunnel_bevis',
        speaker: 'sq_saltmarknad_birgitta',
        effects: [{ setFlag: 'sq_saltmarknad_anklagad', value: 'gunnel' }, outcome(SM, 'gunnel'), { caps: 150 }, { faction: { id: 'flottan', delta: 5 } }],
        options: [{ id: 'ok', tone: 'neutral' }],
      },
      { id: 'hamnd', speaker: 'sq_saltmarknad_birgitta', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after_ratt', speaker: 'sq_saltmarknad_birgitta', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after_flydde', speaker: 'sq_saltmarknad_birgitta', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after_fel', speaker: 'sq_saltmarknad_birgitta', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_saltmarknad_gunnel',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_saltmarknad_gunnel',
        redirect: [
          { if: completed(SM), to: 'after' },
          { if: all(active(SM), any(flag('sq_saltmarknad_l_kniv'), flag('sq_saltmarknad_l_band'))), to: 'misstankt' },
          { if: active(SM), to: 'vittne' },
        ],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      {
        id: 'vittne',
        speaker: 'sq_saltmarknad_gunnel',
        options: [
          { id: 'elis', next: 'elis', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'elis', speaker: 'sq_saltmarknad_gunnel', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'misstankt',
        speaker: 'sq_saltmarknad_gunnel',
        options: [
          { id: 'band', next: 'erkann', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'erkann',
        speaker: 'sq_saltmarknad_gunnel',
        options: [
          { id: 'fly', next: 'fly', tone: 'yes' },
          { id: 'erkanna', next: 'erkannde', tone: 'neutral', check: { attr: 'cha', difficulty: 5, fail: 'erkann_nej' } },
          { id: 'utpressa', next: 'utpressa', tone: 'sarcastic', if: not(flag('sq_saltmarknad_mutad')) },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'fly',
        speaker: 'sq_saltmarknad_gunnel',
        effects: [{ setFlag: 'sq_saltmarknad_anklagad', value: 'flydde' }, outcome(SM, 'flydde'), { faction: { id: 'flottan', delta: -3 } }, { act: 'kind' }],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      {
        id: 'erkannde',
        speaker: 'sq_saltmarknad_gunnel',
        effects: [{ setFlag: 'sq_saltmarknad_anklagad', value: 'gunnel' }, outcome(SM, 'bekant'), { caps: 100 }, { faction: { id: 'flottan', delta: 8 } }, { act: 'help' }],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      {
        id: 'erkann_nej',
        speaker: 'sq_saltmarknad_gunnel',
        options: [
          { id: 'fly', next: 'fly', tone: 'yes' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'utpressa',
        speaker: 'sq_saltmarknad_gunnel',
        effects: [{ caps: 40 }, { setFlag: 'sq_saltmarknad_mutad' }, { act: 'greedy' }, { act: 'cruel' }],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      { id: 'after', speaker: 'sq_saltmarknad_gunnel', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_saltmarknad_jonna',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_saltmarknad_jonna',
        redirect: [
          { if: completed(SM), to: 'after' },
          { if: active(SM), to: 'forhor' },
        ],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      {
        id: 'forhor',
        speaker: 'sq_saltmarknad_jonna',
        options: [
          { id: 'brak', next: 'brak', tone: 'question' },
          { id: 'kassan', next: 'kassan', tone: 'question', if: flag('sq_saltmarknad_l_liggare') },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'brak',
        speaker: 'sq_saltmarknad_jonna',
        effects: [{ setFlag: 'sq_saltmarknad_l_pannan' }],
        options: [
          { id: 'kassan', next: 'kassan', tone: 'question', if: flag('sq_saltmarknad_l_liggare') },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'kassan', speaker: 'sq_saltmarknad_jonna', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after', speaker: 'sq_saltmarknad_jonna', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_saltmarknad_torvald',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_saltmarknad_torvald',
        redirect: [
          { if: completed(SM), to: 'after' },
          { if: active(SM), to: 'forhor' },
        ],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      {
        id: 'forhor',
        speaker: 'sq_saltmarknad_torvald',
        options: [
          { id: 'kniv', next: 'kniv', tone: 'question' },
          { id: 'prov', next: 'prov', tone: 'question', if: { item: 'sq_saltmarknad_saltprov' } },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'kniv',
        speaker: 'sq_saltmarknad_torvald',
        options: [
          { id: 'prov', next: 'prov', tone: 'question', if: { item: 'sq_saltmarknad_saltprov' } },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'prov', speaker: 'sq_saltmarknad_torvald', effects: [{ setFlag: 'sq_saltmarknad_l_gift' }, { take: 'sq_saltmarknad_saltprov' }], options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after', speaker: 'sq_saltmarknad_torvald', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_saltmarknad_bror',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_saltmarknad_bror',
        redirect: [
          { if: completed(SM), to: 'after' },
          { if: active(SM), to: 'forhor' },
        ],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      {
        id: 'forhor',
        speaker: 'sq_saltmarknad_bror',
        effects: [{ setFlag: 'reveal:sq_saltmarknad:alibi' }],
        options: [
          { id: 'hota', next: 'hota', tone: 'sarcastic' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'hota', speaker: 'sq_saltmarknad_bror', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after', speaker: 'sq_saltmarknad_bror', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_saltmarknad_kropp',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'player',
        effects: [{ setFlag: 'sq_saltmarknad_l_band' }],
        options: [
          { id: 'fickor', next: 'fickor', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'fickor',
        speaker: 'player',
        options: [
          { id: 'ta', tone: 'no', if: not(flag('sq_saltmarknad_tog')), effects: [{ caps: 40 }, { setFlag: 'sq_saltmarknad_tog' }, { act: 'steal' }] },
          { id: 'bye', tone: 'neutral' },
        ],
      },
    ],
  },
  {
    id: 'sq_saltmarknad_kniv',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'player',
        options: [
          { id: 'ta', tone: 'yes', effects: [{ give: 'w_u_saltkyssen' }, { setFlag: 'sq_saltmarknad_l_kniv' }] },
          { id: 'bye', tone: 'neutral' },
        ],
      },
    ],
  },
  // ------------------------------------------------ sq_pumpen
  {
    id: 'sq_pumpen_linnea',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_pumpen_linnea',
        redirect: [
          { if: completed(PU), to: 'after' },
          { if: at(PU, 40), to: 'rapport' },
          { if: active(PU), to: 'waiting' },
        ],
        options: [
          { id: 'vatten', next: 'vatten', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'vatten',
        speaker: 'sq_pumpen_linnea',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: PU }] },
          { id: 'vem', next: 'vem', tone: 'question' },
          { id: 'nej', tone: 'no' },
        ],
      },
      {
        id: 'vem',
        speaker: 'sq_pumpen_linnea',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: PU }] },
          { id: 'nej', tone: 'no' },
        ],
      },
      { id: 'waiting', speaker: 'sq_pumpen_linnea', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'rapport',
        speaker: 'sq_pumpen_linnea',
        redirect: [
          { if: is('sq_pumpen_beslut', 'stangd'), to: 'r_stangd' },
          { if: is('sq_pumpen_beslut', 'saboterad'), to: 'r_sabotage' },
          { if: is('sq_pumpen_beslut', 'delad'), to: 'r_delad' },
          { if: is('sq_pumpen_beslut', 'omlagd'), to: 'r_omlagd' },
        ],
        options: [
          { id: 'igang', next: 'r_igang', tone: 'no' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'r_stangd', speaker: 'sq_pumpen_linnea', options: [{ id: 'ok', tone: 'yes', effects: [outcome(PU, 'stangd'), { caps: 80 }, { faction: { id: 'flottan', delta: 5 } }] }] },
      { id: 'r_sabotage', speaker: 'sq_pumpen_linnea', options: [{ id: 'ok', tone: 'neutral', effects: [outcome(PU, 'saboterad'), { caps: 80 }] }] },
      { id: 'r_delad', speaker: 'sq_pumpen_linnea', options: [{ id: 'ok', tone: 'yes', effects: [outcome(PU, 'delad'), { caps: 60 }, { faction: { id: 'flottan', delta: 8 } }] }] },
      { id: 'r_omlagd', speaker: 'sq_pumpen_linnea', options: [{ id: 'ok', tone: 'yes', effects: [outcome(PU, 'omlagd'), { caps: 100 }] }] },
      {
        id: 'r_igang',
        speaker: 'sq_pumpen_linnea',
        options: [
          { id: 'ok', tone: 'neutral', effects: [outcome(PU, 'igang')] },
          { id: 'ge', tone: 'yes', if: { caps: 100 }, effects: [{ caps: -100 }, outcome(PU, 'igang'), { act: 'kind' }] },
        ],
      },
      { id: 'after', speaker: 'sq_pumpen_linnea', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_pumpen_arvid',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_pumpen_arvid',
        redirect: [
          { if: completed(PU), to: 'after' },
          { if: flag('sq_pumpen_beslut'), to: 'efter' },
        ],
        effects: [{ setFlag: 'sq_pumpen_mott' }],
        options: [
          { id: 'pumpar', next: 'pumpar', tone: 'question' },
          { id: 'svalan', next: 'svalan', tone: 'neutral', if: active(PU) },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'pumpar',
        speaker: 'sq_pumpen_arvid',
        options: [
          { id: 'svalan', next: 'svalan', tone: 'neutral', if: active(PU) },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'svalan',
        speaker: 'sq_pumpen_arvid',
        options: [
          { id: 'stang', next: 'stang_ja', tone: 'neutral', if: not(flag('sq_pumpen_arvid_ok')), check: { attr: 'cha', difficulty: 6, fail: 'stang_nej' } },
          { id: 'betala', next: 'betala', tone: 'question' },
          { id: 'dela', next: 'dela', tone: 'question', if: flag('sq_pumpen_l_ritning') },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'stang_ja', speaker: 'sq_pumpen_arvid', effects: [{ setFlag: 'sq_pumpen_arvid_ok' }, { act: 'kind' }], options: [{ id: 'ok', tone: 'yes' }] },
      {
        id: 'stang_nej',
        speaker: 'sq_pumpen_arvid',
        options: [
          { id: 'tillbaka', next: 'svalan', tone: 'neutral' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'betala',
        speaker: 'sq_pumpen_arvid',
        options: [
          { id: 'ja', next: 'betalt', tone: 'yes', effects: [{ caps: 150 }, { give: 'clean_water', count: 3 }, { setFlag: 'sq_pumpen_beslut', value: 'igang' }, { act: 'bribe' }, { act: 'greedy' }] },
          { id: 'nej', next: 'svalan', tone: 'no' },
        ],
      },
      { id: 'betalt', speaker: 'sq_pumpen_arvid', options: [{ id: 'ok', tone: 'neutral' }] },
      { id: 'dela', speaker: 'sq_pumpen_arvid', options: [{ id: 'ok', tone: 'yes' }] },
      { id: 'efter', speaker: 'sq_pumpen_arvid', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after', speaker: 'sq_pumpen_arvid', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_pumpen_ventil',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'player',
        options: [
          { id: 'stang', next: 'stang', tone: 'neutral' },
          { id: 'dela', next: 'delad', tone: 'yes', if: { item: 'gear_set' }, check: { attr: 'tec', difficulty: 5, fail: 'dela_nej' } },
          { id: 'oml', next: 'omlagd', tone: 'sarcastic', check: { attr: 'tec', difficulty: 7, fail: 'oml_nej' } },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'stang',
        speaker: 'player',
        options: [
          { id: 'ja', next: 'tyst', tone: 'yes', if: flag('sq_pumpen_arvid_ok'), effects: [{ setFlag: 'sq_pumpen_beslut', value: 'stangd' }, { act: 'help' }] },
          { id: 'sab', next: 'tyst', tone: 'no', if: not(flag('sq_pumpen_arvid_ok')), effects: [{ setFlag: 'sq_pumpen_beslut', value: 'saboterad' }, { act: 'cruel' }] },
          { id: 'nej', next: 'start', tone: 'neutral' },
        ],
      },
      { id: 'tyst', speaker: 'player', options: [{ id: 'ok', tone: 'neutral' }] },
      {
        id: 'delad',
        speaker: 'player',
        effects: [{ take: 'gear_set' }, { setFlag: 'sq_pumpen_beslut', value: 'delad' }, { act: 'help' }, { act: 'build' }],
        options: [{ id: 'ok', tone: 'neutral' }],
      },
      { id: 'dela_nej', speaker: 'player', options: [{ id: 'tillbaka', next: 'start', tone: 'neutral' }] },
      {
        id: 'omlagd',
        speaker: 'player',
        effects: [{ setFlag: 'sq_pumpen_beslut', value: 'omlagd' }, { faction: { id: 'rostkrok', delta: -10 } }],
        options: [{ id: 'ok', tone: 'neutral' }],
      },
      { id: 'oml_nej', speaker: 'player', options: [{ id: 'tillbaka', next: 'start', tone: 'neutral' }] },
    ],
  },
  // ------------------------------------------------ sq_kranen
  {
    id: 'sq_kranen_kurt',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_kranen_kurt',
        redirect: [
          { if: completed(KR), to: 'after' },
          { if: at(KR, 30), to: 'rapport' },
          { if: active(KR), to: 'waiting' },
        ],
        options: [
          { id: 'problem', next: 'problem', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'problem',
        speaker: 'sq_kranen_kurt',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: KR }] },
          { id: 'nej', tone: 'no' },
        ],
      },
      { id: 'waiting', speaker: 'sq_kranen_kurt', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'rapport',
        speaker: 'sq_kranen_kurt',
        redirect: [
          { if: is('sq_kranen_beslut', 'band'), to: 'r_band' },
          { if: is('sq_kranen_beslut', 'gra'), to: 'r_gra' },
        ],
        options: [
          { id: 'ljug', next: 'r_hemlig_ja', tone: 'sarcastic', check: { attr: 'cha', difficulty: 4, fail: 'r_hemlig_nej' } },
          { id: 'strunt', tone: 'neutral', effects: [outcome(KR, 'gul')] },
        ],
      },
      { id: 'r_hemlig_ja', speaker: 'sq_kranen_kurt', effects: [outcome(KR, 'gul'), { caps: 30 }], options: [{ id: 'ok', tone: 'neutral' }] },
      { id: 'r_hemlig_nej', speaker: 'sq_kranen_kurt', effects: [outcome(KR, 'gul'), { faction: { id: 'flottan', delta: -3 } }], options: [{ id: 'ok', tone: 'neutral' }] },
      {
        id: 'r_band',
        speaker: 'sq_kranen_kurt',
        options: [{ id: 'ok', tone: 'yes', effects: [outcome(KR, 'band'), { caps: 60 }, { give: 'ammo_pipe', count: 20 }, { faction: { id: 'flottan', delta: 5 } }] }],
      },
      {
        id: 'r_gra',
        speaker: 'sq_kranen_kurt',
        options: [{ id: 'ok', tone: 'yes', effects: [outcome(KR, 'gra'), { caps: 60 }, { give: 'ammo_pipe', count: 20 }, { faction: { id: 'flottan', delta: 8 } }] }],
      },
      { id: 'after', speaker: 'sq_kranen_kurt', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_kranen_valter',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_kranen_valter',
        redirect: [
          { if: all(completed(KR), was(KR, 'band')), to: 'after_band' },
          { if: all(completed(KR), was(KR, 'gra')), to: 'after_gra' },
          { if: completed(KR), to: 'after_gul' },
          { if: flag('sq_kranen_beslut'), to: 'waiting' },
        ],
        effects: [{ setFlag: 'sq_kranen_mott' }],
        options: [
          { id: 'farg', next: 'farg', tone: 'question', if: active(KR) },
          { id: 'kran', next: 'kran', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'kran', speaker: 'sq_kranen_valter', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'farg', speaker: 'sq_kranen_valter', options: [{ id: 'varfor', next: 'varfor', tone: 'question' }] },
      {
        id: 'varfor',
        speaker: 'sq_kranen_valter',
        options: [
          { id: 'hemlig', next: 'hemlig', tone: 'yes' },
          { id: 'band', next: 'band', tone: 'neutral', check: { attr: 'ins', difficulty: 5, fail: 'band_nej' } },
          { id: 'kurt', next: 'kurt', tone: 'no' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'hemlig', speaker: 'sq_kranen_valter', effects: [{ setFlag: 'sq_kranen_beslut', value: 'hemlig' }, { act: 'kind' }], options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'band', speaker: 'sq_kranen_valter', effects: [{ setFlag: 'sq_kranen_beslut', value: 'band' }, { act: 'help' }], options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'band_nej',
        speaker: 'sq_kranen_valter',
        options: [
          { id: 'hemlig', next: 'hemlig', tone: 'yes' },
          { id: 'kurt', next: 'kurt', tone: 'no' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'kurt', speaker: 'sq_kranen_valter', effects: [{ setFlag: 'sq_kranen_beslut', value: 'gra' }], options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'waiting', speaker: 'sq_kranen_valter', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after_gul', speaker: 'sq_kranen_valter', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after_band', speaker: 'sq_kranen_valter', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after_gra', speaker: 'sq_kranen_valter', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  // ------------------------------------------------ sq_flykting
  {
    id: 'sq_flykting_elias',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_flykting_elias',
        redirect: [
          { if: completed(FL), to: 'after' },
          { if: at(FL, 40), to: 'jakt' },
          { if: all(active(FL), { item: 'sq_flykting_lista' }), to: 'lista' },
          { if: active(FL), to: 'waiting' },
        ],
        effects: [{ setFlag: 'sq_flykting_mott' }],
        options: [
          { id: 'vem', next: 'vem', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'vem', speaker: 'sq_flykting_elias', options: [{ id: 'varfor', next: 'varfor', tone: 'question' }] },
      {
        id: 'varfor',
        speaker: 'sq_flykting_elias',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: FL }, { setFlag: 'sq_flykting_mott' }] },
          { id: 'fragan', next: 'fragan', tone: 'question' },
          { id: 'nej', tone: 'no' },
        ],
      },
      {
        id: 'fragan',
        speaker: 'sq_flykting_elias',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: FL }, { setFlag: 'sq_flykting_mott' }] },
          { id: 'nej', tone: 'no' },
        ],
      },
      {
        id: 'waiting',
        speaker: 'sq_flykting_elias',
        options: [
          { id: 'bricka', next: 'bricka', tone: 'question', if: all(not({ item: 'sq_flykting_bricka' }), not(flag('sq_flykting_fick_bricka'))) },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'bricka', speaker: 'sq_flykting_elias', effects: [{ give: 'sq_flykting_bricka' }, { setFlag: 'sq_flykting_fick_bricka' }], options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'lista',
        speaker: 'sq_flykting_elias',
        options: [
          { id: 'gomd', next: 'gomd', tone: 'yes' },
          { id: 'sjalv', next: 'sjalv', tone: 'neutral' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'gomd', speaker: 'sq_flykting_elias', effects: [{ setFlag: 'sq_flykting_beslut', value: 'gomd' }, { act: 'help' }], options: [{ id: 'ok', tone: 'yes' }] },
      {
        id: 'sjalv',
        speaker: 'sq_flykting_elias',
        effects: [{ take: 'sq_flykting_lista' }, { take: 'sq_flykting_bricka' }, { setFlag: 'sq_flykting_beslut', value: 'fri' }, outcome(FL, 'fri'), { act: 'kind' }],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      { id: 'jakt', speaker: 'sq_flykting_elias', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after', speaker: 'sq_flykting_elias', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_flykting_stahl',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_flykting_stahl',
        effects: [{ setFlag: 'sq_flykting_mott_stahl' }],
        options: [
          { id: 'erbjud', next: 'erbjud', tone: 'neutral' },
          { id: 'varfor', next: 'varfor', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'varfor',
        speaker: 'sq_flykting_stahl',
        options: [
          { id: 'erbjud', next: 'erbjud', tone: 'neutral' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'erbjud',
        speaker: 'sq_flykting_stahl',
        options: [
          { id: 'utlamna', next: 'utlamnad', tone: 'no', if: all(active(FL), flag('sq_flykting_mott'), not(at(FL, 40))) },
          { id: 'lura', next: 'lurad', tone: 'sarcastic', if: all(active(FL), { item: 'sq_flykting_bricka' }, not({ item: 'sq_flykting_lista' }), not(at(FL, 40))), check: { attr: 'cha', difficulty: 7, fail: 'lura_nej' } },
          { id: 'salja', next: 'salja', tone: 'question', if: all(active(FL), { item: 'sq_flykting_lista' }, not(at(FL, 40))) },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'utlamnad',
        speaker: 'sq_flykting_stahl',
        effects: [
          { take: 'sq_flykting_lista' },
          { take: 'sq_flykting_bricka' },
          { caps: 400 },
          { faction: { id: 'konsortiet', delta: 10 } },
          { faction: { id: 'flottan', delta: -5 } },
          { act: 'cruel' },
          { act: 'greedy' },
          { setFlag: 'sq_flykting_beslut', value: 'utlamnad' },
          outcome(FL, 'utlamnad'),
          { completeQuest: FL },
        ],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      {
        id: 'lurad',
        speaker: 'sq_flykting_stahl',
        effects: [{ take: 'sq_flykting_bricka' }, { caps: 100 }, { setFlag: 'sq_flykting_beslut', value: 'lurad' }, outcome(FL, 'lurad'), { completeQuest: FL }],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      { id: 'lura_nej', speaker: 'sq_flykting_stahl', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'salja',
        speaker: 'sq_flykting_stahl',
        options: [
          {
            id: 'ja',
            next: 'salt',
            tone: 'yes',
            effects: [
              { take: 'sq_flykting_lista' },
              { take: 'sq_flykting_bricka' },
              { caps: 250 },
              { faction: { id: 'konsortiet', delta: 5 } },
              { act: 'greedy' },
              { setFlag: 'sq_flykting_beslut', value: 'listan' },
              outcome(FL, 'listan'),
              { completeQuest: FL },
            ],
          },
          { id: 'nej', tone: 'no' },
        ],
      },
      { id: 'salt', speaker: 'sq_flykting_stahl', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
];

// ---------------------------------------------------------------- NPCs
const npcs: NpcDef[] = [
  { id: 'sq_fyren_henning', faction: 'flottan', model: { body: 'm', skin: 1, hair: 0, hairColor: 3, outfit: 'fisher', height: 1.03 }, dialogue: 'sq_fyren_henning' },
  { id: 'sq_fyren_saga', faction: 'neutral', model: { body: 'f', skin: 0, hair: 1, hairColor: 1, outfit: 'diver', height: 0.97 }, dialogue: 'sq_fyren_saga' },
  { id: 'sq_orkide_lovisa', faction: 'neutral', model: { body: 'f', skin: 2, hair: 3, hairColor: 3, outfit: 'farmer', height: 0.95 }, dialogue: 'sq_orkide_lovisa' },
  { id: 'sq_orkide_maklare', faction: 'konsortiet', model: { body: 'm', skin: 0, hair: 2, hairColor: 0, outfit: 'broker', height: 1.04 }, dialogue: 'sq_orkide_maklare' },
  { id: 'sq_skuld_majken', faction: 'neutral', model: { body: 'f', skin: 3, hair: 0, hairColor: 2, outfit: 'fisher', height: 1.01 }, dialogue: 'sq_skuld_majken' },
  { id: 'sq_skuld_vidar', faction: 'rostkrok', model: { body: 'm', skin: 1, hair: 2, hairColor: 1, outfit: 'raider', height: 1.08 }, dialogue: 'sq_skuld_vidar' },
  { id: 'sq_ekot_pontus', faction: 'neutral', model: { body: 'm', skin: 4, hair: 1, hairColor: 0, outfit: 'diver', height: 1.0 }, dialogue: 'sq_ekot_pontus' },
  { id: 'sq_ekot_hiss', faction: 'neutral', model: { body: 'drone', skin: 0, hair: 0, hairColor: 0, outfit: 'consortium' }, dialogue: 'sq_ekot_alma' },
  { id: 'sq_saltmarknad_birgitta', faction: 'flottan', model: { body: 'f', skin: 1, hair: 2, hairColor: 3, outfit: 'flottan', height: 1.0 }, dialogue: 'sq_saltmarknad_birgitta' },
  { id: 'sq_saltmarknad_jonna', faction: 'neutral', model: { body: 'f', skin: 2, hair: 1, hairColor: 4, outfit: 'fisher', height: 0.96 }, dialogue: 'sq_saltmarknad_jonna' },
  { id: 'sq_saltmarknad_torvald', faction: 'neutral', model: { body: 'm', skin: 0, hair: 3, hairColor: 2, outfit: 'broker', height: 1.06 }, dialogue: 'sq_saltmarknad_torvald' },
  { id: 'sq_saltmarknad_bror', faction: 'rostkrok', model: { body: 'm', skin: 3, hair: 0, hairColor: 0, outfit: 'rost', height: 1.1 }, dialogue: 'sq_saltmarknad_bror' },
  { id: 'sq_saltmarknad_gunnel', faction: 'neutral', model: { body: 'f', skin: 0, hair: 2, hairColor: 3, outfit: 'farmer', height: 0.92 }, dialogue: 'sq_saltmarknad_gunnel' },
  { id: 'sq_pumpen_linnea', faction: 'neutral', model: { body: 'f', skin: 4, hair: 0, hairColor: 0, outfit: 'farmer', height: 0.99 }, dialogue: 'sq_pumpen_linnea' },
  { id: 'sq_pumpen_arvid', faction: 'neutral', model: { body: 'm', skin: 1, hair: 1, hairColor: 3, outfit: 'medic', height: 0.97 }, dialogue: 'sq_pumpen_arvid' },
  { id: 'sq_kranen_kurt', faction: 'flottan', model: { body: 'm', skin: 2, hair: 2, hairColor: 1, outfit: 'flottan', height: 1.05 }, dialogue: 'sq_kranen_kurt' },
  { id: 'sq_kranen_valter', faction: 'neutral', model: { body: 'm', skin: 0, hair: 0, hairColor: 3, outfit: 'fisher', height: 0.95 }, dialogue: 'sq_kranen_valter' },
  { id: 'sq_flykting_elias', faction: 'neutral', model: { body: 'm', skin: 0, hair: 1, hairColor: 2, outfit: 'consortium', height: 1.02 }, dialogue: 'sq_flykting_elias' },
  { id: 'sq_flykting_stahl', faction: 'konsortiet', model: { body: 'f', skin: 1, hair: 3, hairColor: 0, outfit: 'consortium', height: 1.04 }, dialogue: 'sq_flykting_stahl' },
];

// ---------------------------------------------------------------- items
const items: ItemDef[] = [
  qitem('sq_orkide_filter', '▤', 0.8),
  qitem('sq_orkide_orkide', '✿', 1.5),
  qitem('sq_skuld_kompass', '◎', 0.2),
  qitem('sq_ekot_passerkort', '▭'),
  qitem('sq_saltmarknad_saltprov', '▲', 0.5),
  qitem('sq_flykting_lista', '◆'),
  qitem('sq_flykting_bricka', '▭'),
];

// ---------------------------------------------------------------- placements
const placements: PlacementDef[] = [
  // sq_fyren
  { id: 'sq_fyren_henning', kind: 'npc', npc: 'sq_fyren_henning', at: 'kransjon_lighthouse', offset: [-14, 0, 8] },
  { id: 'sq_fyren_saga', kind: 'npc', npc: 'sq_fyren_saga', at: 'kransjon_lighthouse', offset: [2, 0, -2], if: all({ quest: FY }, not(was(FY, 'slackt')), not(was(FY, 'krossad'))) },
  { id: 'sq_fyren_saga_takbyn', kind: 'npc', npc: 'sq_fyren_saga', at: 'takbyn', offset: [5, 0, 7], if: was(FY, 'slackt') },
  { id: 'sq_fyren_loggbok', kind: 'note', at: 'kransjon_lighthouse', offset: [1, 0, 2], if: { quest: FY }, effects: [{ setFlag: 'sq_fyren_l_loggbok' }] },
  { id: 'sq_fyren_dunkar', kind: 'note', look: 'crate', at: 'kransjon_lighthouse', offset: [-4, 0, 3], if: { quest: FY }, effects: [{ setFlag: 'sq_fyren_l_dunkar' }] },
  { id: 'sq_fyren_lins', kind: 'object', look: 'beacon', at: 'kransjon_lighthouse', offset: [0, 0, 0], dialogue: 'sq_fyren_lins', repeat: true, if: all(at(FY, 20), not(flag('sq_fyren_beslut'))) },
  { id: 'sq_fyren_lopare', kind: 'enemy', enemy: 'raider', count: 3, tag: 'sq_fyren_lopare', at: 'kransjon_lighthouse', offset: [-10, 0, -8], if: at(FY, 30) },
  // sq_orkide
  { id: 'sq_orkide_lovisa', kind: 'npc', npc: 'sq_orkide_lovisa', at: 'glas_skygarden', offset: [3, 0, -4], if: not(was(OR, 'lovisa')) },
  { id: 'sq_orkide_lovisa_takbyn', kind: 'npc', npc: 'sq_orkide_lovisa', at: 'takbyn', offset: [-6, 0, 9], if: was(OR, 'lovisa') },
  { id: 'sq_orkide_maklare', kind: 'npc', npc: 'sq_orkide_maklare', at: 'glas_plaza_wreck', offset: [8, 0, 6], if: active(OR) },
  { id: 'sq_orkide_filterlada', kind: 'item', item: 'sq_orkide_filter', at: 'glas_dronehub', offset: [6, 0, -5], if: active(OR) },
  { id: 'sq_orkide_monter', kind: 'object', look: 'relic', at: 'glas_skygarden', offset: [5, 0, -6], if: all(active(OR), not({ item: 'sq_orkide_orkide' }), not(flag('sq_orkide_gav'))), effects: [{ give: 'sq_orkide_orkide' }, { setFlag: 'sq_orkide_stulen' }, { act: 'steal' }] },
  { id: 'sq_orkide_journal', kind: 'note', at: 'glas_skygarden', offset: [1, 0, -5], if: { quest: OR }, effects: [{ setFlag: 'sq_orkide_l_journal' }] },
  // sq_skuld
  { id: 'sq_skuld_majken', kind: 'npc', npc: 'sq_skuld_majken', at: 'kransjon_market', offset: [-6, 0, 5], if: not(completed(SK)) },
  { id: 'sq_skuld_majken_takbyn', kind: 'npc', npc: 'sq_skuld_majken', at: 'takbyn', offset: [6, 0, -6], if: all(completed(SK), not(was(SK, 'forradd'))) },
  { id: 'sq_skuld_vidar', kind: 'npc', npc: 'sq_skuld_vidar', at: 'bus_wreck', offset: [4, 0, 4], if: all(active(SK), not(flag('sq_skuld_vidar_klar'))) },
  { id: 'sq_skuld_skuldbok', kind: 'note', at: 'bus_wreck', offset: [6, 0, 2], if: { quest: SK }, effects: [{ setFlag: 'sq_skuld_l_skuldbok' }] },
  { id: 'sq_skuld_gang', kind: 'enemy', enemy: 'raider', count: 2, tag: 'sq_skuld_gang', at: 'bus_wreck', offset: [5, 0, 6], if: at(SK, 20) },
  { id: 'sq_skuld_vidar_fiende', kind: 'enemy', enemy: 'raider_brute', count: 1, tag: 'sq_skuld_gang', at: 'bus_wreck', offset: [4, 0, 4], if: at(SK, 20) },
  // sq_ekot
  { id: 'sq_ekot_pontus', kind: 'npc', npc: 'sq_ekot_pontus', at: 'glas_offices' },
  { id: 'sq_ekot_konsol', kind: 'object', look: 'console', at: 'glas_offices', dialogue: 'sq_ekot_alma', repeat: true, if: { quest: EK } },
  { id: 'sq_ekot_forvaltare', kind: 'object', look: 'body', at: 'glas_offices', if: active(EK), effects: [{ give: 'sq_ekot_passerkort' }, { setFlag: 'sq_ekot_l_kort' }] },
  { id: 'sq_ekot_driftlogg', kind: 'note', at: 'glas_offices', if: { quest: EK }, effects: [{ setFlag: 'sq_ekot_l_logg' }] },
  { id: 'sq_ekot_namn', kind: 'note', look: 'grave', at: 'glas_offices', if: is('sq_ekot_beslut', 'sanning') },
  // sq_saltmarknad
  { id: 'sq_saltmarknad_birgitta', kind: 'npc', npc: 'sq_saltmarknad_birgitta', at: 'kransjon_market', offset: [0, 0, -6] },
  { id: 'sq_saltmarknad_jonna', kind: 'npc', npc: 'sq_saltmarknad_jonna', at: 'kransjon_market', offset: [7, 0, 3], if: not(was(SM, 'jonna')) },
  { id: 'sq_saltmarknad_torvald', kind: 'npc', npc: 'sq_saltmarknad_torvald', at: 'kransjon_market', offset: [-9, 0, -3], if: not(was(SM, 'torvald')) },
  { id: 'sq_saltmarknad_bror', kind: 'npc', npc: 'sq_saltmarknad_bror', at: 'kransjon_market', offset: [12, 0, -7], if: not(was(SM, 'bror')) },
  { id: 'sq_saltmarknad_gunnel', kind: 'npc', npc: 'sq_saltmarknad_gunnel', at: 'kransjon_market', offset: [-4, 0, 9], if: not(any(was(SM, 'gunnel'), was(SM, 'bekant'), was(SM, 'flydde'))) },
  { id: 'sq_saltmarknad_kropp', kind: 'object', look: 'body', at: 'kransjon_market', offset: [9, 0, 2], dialogue: 'sq_saltmarknad_kropp', repeat: true, if: active(SM) },
  { id: 'sq_saltmarknad_liggare', kind: 'note', at: 'kransjon_market', offset: [8, 0, 4], if: { quest: SM }, effects: [{ setFlag: 'sq_saltmarknad_l_liggare' }] },
  { id: 'sq_saltmarknad_prov', kind: 'item', item: 'sq_saltmarknad_saltprov', at: 'kransjon_market', offset: [10, 0, 4], if: active(SM) },
  { id: 'sq_saltmarknad_kniv', kind: 'object', look: 'relic', at: 'kransjon_market', offset: [11, 0, 0], dialogue: 'sq_saltmarknad_kniv', repeat: true, if: all(active(SM), not(flag('sq_saltmarknad_l_kniv'))) },
  { id: 'sq_saltmarknad_kvitto', kind: 'note', at: 'rust_lookout', offset: [2, 0, 3], if: { quest: SM }, effects: [{ setFlag: 'sq_saltmarknad_l_alibi' }] },
  { id: 'sq_saltmarknad_hamnd', kind: 'enemy', enemy: 'raider', count: 4, tag: 'sq_saltmarknad_hamnd', at: 'kransjon_market', offset: [14, 0, 10], if: at(SM, 20) },
  // sq_pumpen
  { id: 'sq_pumpen_linnea', kind: 'npc', npc: 'sq_pumpen_linnea', at: 'sankan_stash', offset: [2, 0, 2] },
  { id: 'sq_pumpen_arvid', kind: 'npc', npc: 'sq_pumpen_arvid', at: 'sankan_pump', if: not(any(was(PU, 'stangd'), was(PU, 'saboterad'))) },
  { id: 'sq_pumpen_ventil', kind: 'object', look: 'console', at: 'sankan_pump', dialogue: 'sq_pumpen_ventil', repeat: true, if: all(active(PU), not(flag('sq_pumpen_beslut'))) },
  { id: 'sq_pumpen_ritning', kind: 'note', at: 'sankan_pump', if: { quest: PU }, effects: [{ setFlag: 'sq_pumpen_l_ritning' }] },
  { id: 'sq_pumpen_smorjschema', kind: 'note', at: 'sankan_pump' },
  { id: 'sq_pumpen_hamnd', kind: 'enemy', enemy: 'raider', count: 4, tag: 'sq_pumpen_hamnd', at: 'sankan_pumphouse', offset: [8, 0, 6], if: at(PU, 30) },
  // sq_kranen
  { id: 'sq_kranen_kurt', kind: 'npc', npc: 'sq_kranen_kurt', at: 'takbyn', offset: [-8, 0, 4] },
  { id: 'sq_kranen_valter', kind: 'npc', npc: 'sq_kranen_valter', at: 'kranen', offset: [-6, 5.4, 6] },
  { id: 'sq_kranen_burkar', kind: 'note', look: 'crate', at: 'kranen', offset: [-10, 5.4, 9], if: { quest: KR }, effects: [{ setFlag: 'sq_kranen_l_burkar' }] },
  { id: 'sq_kranen_brev', kind: 'note', at: 'kranen', offset: [-5, 5.4, 10], if: { quest: KR }, effects: [{ setFlag: 'sq_kranen_l_brev' }] },
  // sq_flykting
  { id: 'sq_flykting_affisch', kind: 'note', look: 'board', at: 'kransjon_market', offset: [8, 0, -6] },
  {
    id: 'sq_flykting_elias',
    kind: 'npc',
    npc: 'sq_flykting_elias',
    at: 'ferry_wreck',
    offset: [4, 0, -3],
    if: not(any(was(FL, 'gomd'), was(FL, 'utlamnad'), was(FL, 'lurad'), was(FL, 'listan'), was(FL, 'fri'))),
  },
  { id: 'sq_flykting_elias_takbyn', kind: 'npc', npc: 'sq_flykting_elias', at: 'takbyn', offset: [-3, 0, -9], if: was(FL, 'gomd') },
  { id: 'sq_flykting_stahl', kind: 'npc', npc: 'sq_flykting_stahl', at: 'kransjon_market', offset: [10, 0, -8], if: active(FL) },
  { id: 'sq_flykting_kristall', kind: 'item', item: 'sq_flykting_lista', at: 'arken_wreck', offset: [0, -3, 2], if: at(FL, 20) },
  { id: 'sq_flykting_vakter', kind: 'enemy', enemy: 'scout_drone', count: 2, tag: 'sq_flykting_vakter', at: 'arken_wreck', offset: [6, 2, -4], if: at(FL, 20) },
  { id: 'sq_flykting_jagare', kind: 'enemy', enemy: 'consortium_guard', count: 3, tag: 'sq_flykting_jagare', at: 'ferry_wreck', offset: [-8, 0, 6], if: at(FL, 40) },
];

// ---------------------------------------------------------------- epilogue
const EPILOGUE: Record<string, string[]> = {
  [FY]: ['slackt', 'krossad', 'egen', 'affar'],
  [OR]: ['orkide', 'lovisa', 'arken'],
  [SK]: ['betald', 'overtalad', 'lurad', 'strid', 'forradd'],
  [EK]: ['ovning', 'raderad', 'sanning', 'lamnad'],
  [SM]: ['jonna', 'torvald', 'bror', 'gunnel', 'bekant', 'flydde'],
  [PU]: ['stangd', 'saboterad', 'delad', 'omlagd', 'igang'],
  [KR]: ['gul', 'band', 'gra'],
  [FL]: ['gomd', 'utlamnad', 'lurad', 'listan', 'fri'],
};
const epilogue = Object.entries(EPILOGUE).flatMap(([q, vs]) => vs.map((v) => ({ id: `${q}_${v}`, if: was(q, v) })));

export const story: StoryModule = { quests, dialogues, placements, npcs, items, epilogue };
