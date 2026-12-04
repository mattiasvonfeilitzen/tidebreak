/**
 * Dialogue graphs. Structure only – the words are in i18n
 * `dlg.<dialogue>.<node>.text` and `dlg.<dialogue>.<node>.<optionId>`.
 * Up to 4 options per node, Fallout 4 style, but with the full line visible.
 */
import type { DialogueDef } from './types';
import { COMPANION_DIALOGUES } from './companionDialogues';

const Q1 = 'mq01_flotten';
const Q2 = 'mq02_takbyn';

export const DIALOGUES: DialogueDef[] = [
  {
    id: 'ilse_prologue',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'ilse',
        redirect: [
          { if: { quest: Q1, stageGte: 20 }, to: 'waiting' },
          { if: { flag: 'ilse_talked' }, to: 'hub' },
        ],
        effects: [{ setFlag: 'ilse_talked' }],
        options: [
          { id: 'dive', next: 'gear', tone: 'yes' },
          { id: 'why', next: 'why', tone: 'question' },
          { id: 'sarc', next: 'sarc', tone: 'sarcastic' },
          { id: 'secret', next: 'secret', tone: 'question' },
        ],
      },
      {
        id: 'hub',
        speaker: 'ilse',
        options: [
          { id: 'dive', next: 'gear', tone: 'yes' },
          { id: 'why', next: 'why', tone: 'question' },
          { id: 'secret', next: 'secret', tone: 'question' },
        ],
      },
      { id: 'why', speaker: 'ilse', options: [{ id: 'more', next: 'why2', tone: 'question' }, { id: 'ok', next: 'hub', tone: 'neutral' }] },
      { id: 'why2', speaker: 'ilse', options: [{ id: 'ok', next: 'hub', tone: 'neutral' }] },
      { id: 'sarc', speaker: 'ilse', options: [{ id: 'fine', next: 'gear', tone: 'yes' }] },
      { id: 'secret', speaker: 'ilse', options: [{ id: 'push', next: 'secret2', tone: 'question' }, { id: 'drop', next: 'hub', tone: 'neutral' }] },
      { id: 'secret2', speaker: 'ilse', options: [{ id: 'ok', next: 'hub', tone: 'neutral' }] },
      {
        id: 'gear',
        speaker: 'ilse',
        options: [
          {
            id: 'go',
            tone: 'yes',
            effects: [
              { give: 'ammo_harpoon', count: 8 },
              { give: 'w_harpoon_gun' },
              { give: 'w_boathook' },
              { give: 'air_canister' },
              { completeObjective: { quest: Q1, objective: 'talk_ilse' } },
            ],
          },
        ],
      },
      {
        id: 'waiting',
        speaker: 'ilse',
        redirect: [{ if: { flag: 'prologue_drones_spawned' }, to: 'attack' }],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      { id: 'attack', speaker: 'ilse', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'hedda',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'hedda',
        redirect: [
          { if: { quest: Q2, stage: 10, status: 'active' }, to: 'intro' },
          { if: { quest: Q2, stage: 20, status: 'active' }, to: 'building' },
          { if: { quest: Q2, stage: 30, status: 'active' }, to: 'report' },
          { if: { quest: Q2, status: 'completed' }, to: 'after' },
        ],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      {
        id: 'intro',
        speaker: 'hedda',
        options: [
          { id: 'sister', next: 'drone', tone: 'neutral' },
          { id: 'persuade', next: 'persuade_ok', check: { attr: 'cha', difficulty: 4, fail: 'persuade_fail' }, tone: 'neutral' },
          { id: 'tourist', next: 'tourist', tone: 'sarcastic' },
          { id: 'who', next: 'who', tone: 'question' },
        ],
      },
      { id: 'who', speaker: 'hedda', options: [{ id: 'sister', next: 'drone', tone: 'neutral' }, { id: 'flottan', next: 'flottan', tone: 'question' }] },
      { id: 'flottan', speaker: 'hedda', options: [{ id: 'sister', next: 'drone', tone: 'neutral' }] },
      { id: 'tourist', speaker: 'hedda', effects: [{ affinity: { id: 'hedda', delta: -2 } }], options: [{ id: 'sorry', next: 'drone', tone: 'neutral' }] },
      { id: 'persuade_ok', speaker: 'hedda', effects: [{ give: 'salve' }, { faction: { id: 'flottan', delta: 5 } }, { xp: 15 }], options: [{ id: 'next', next: 'drone', tone: 'neutral' }] },
      { id: 'persuade_fail', speaker: 'hedda', options: [{ id: 'next', next: 'drone', tone: 'neutral' }] },
      {
        id: 'drone',
        speaker: 'hedda',
        options: [
          { id: 'deal', next: 'deal', tone: 'yes' },
          { id: 'takbyn', next: 'takbyn', tone: 'question' },
          { id: 'refuse', next: 'refuse', tone: 'no' },
        ],
      },
      { id: 'takbyn', speaker: 'hedda', options: [{ id: 'deal', next: 'deal', tone: 'yes' }] },
      { id: 'refuse', speaker: 'hedda', options: [{ id: 'deal', next: 'deal', tone: 'yes' }] },
      {
        id: 'deal',
        speaker: 'hedda',
        options: [{ id: 'ok', tone: 'yes', effects: [{ completeObjective: { quest: Q2, objective: 'talk_hedda' } }, { give: 'c_wood', count: 10 }, { give: 'c_cloth', count: 6 }, { give: 'c_plastic', count: 4 }] }],
      },
      { id: 'building', speaker: 'hedda', options: [{ id: 'how', next: 'how', tone: 'question' }, { id: 'bye', tone: 'neutral' }] },
      { id: 'how', speaker: 'hedda', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'report',
        speaker: 'hedda',
        options: [
          { id: 'sankan', next: 'sankan', tone: 'question' },
          { id: 'thanks', next: 'sankan', tone: 'neutral' },
        ],
      },
      { id: 'sankan', speaker: 'hedda', options: [{ id: 'ok', tone: 'yes', effects: [{ completeObjective: { quest: Q2, objective: 'report_hedda' } }, { setFlag: 'knows_sankan' }] }] },
      { id: 'after', speaker: 'hedda', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'tomas',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'tomas',
        redirect: [
          { if: { quest: 'sq_utkiken', stage: 10, status: 'active' }, to: 'waiting' },
          { if: { quest: 'sq_utkiken', stage: 20, status: 'active' }, to: 'done' },
          { if: { quest: 'sq_utkiken', status: 'completed' }, to: 'after' },
        ],
        options: [
          { id: 'nets', next: 'nets', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'nets',
        speaker: 'tomas',
        options: [
          { id: 'accept', tone: 'yes', effects: [{ startQuest: 'sq_utkiken' }] },
          { id: 'pay', next: 'pay', tone: 'question' },
          { id: 'no', tone: 'no' },
        ],
      },
      { id: 'pay', speaker: 'tomas', options: [{ id: 'accept', tone: 'yes', effects: [{ startQuest: 'sq_utkiken' }] }, { id: 'no', tone: 'no' }] },
      { id: 'waiting', speaker: 'tomas', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'done', speaker: 'tomas', options: [{ id: 'ok', tone: 'yes', effects: [{ completeObjective: { quest: 'sq_utkiken', objective: 'report_tomas' } }] }] },
      { id: 'after', speaker: 'tomas', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'nell',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'nell',
        redirect: [
          { if: { quest: 'sq_konsum', stage: 10, status: 'active' }, to: 'waiting' },
          { if: { quest: 'sq_konsum', stage: 20, status: 'active' }, to: 'done' },
          { if: { quest: 'sq_konsum', status: 'completed' }, to: 'after' },
        ],
        options: [
          { id: 'garden', next: 'garden', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'garden',
        speaker: 'nell',
        options: [
          { id: 'accept', tone: 'yes', effects: [{ startQuest: 'sq_konsum' }] },
          { id: 'tide', next: 'tide', tone: 'question' },
          { id: 'no', tone: 'no' },
        ],
      },
      { id: 'tide', speaker: 'nell', options: [{ id: 'accept', tone: 'yes', effects: [{ startQuest: 'sq_konsum' }] }, { id: 'no', tone: 'no' }] },
      { id: 'waiting', speaker: 'nell', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'done',
        speaker: 'nell',
        options: [
          { id: 'give', tone: 'yes', if: { item: 'canned_fish', count: 3 }, effects: [{ take: 'canned_fish', count: 3 }, { completeObjective: { quest: 'sq_konsum', objective: 'give_nell' } }] },
          { id: 'keep', tone: 'no', next: 'keep' },
        ],
      },
      { id: 'keep', speaker: 'nell', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after', speaker: 'nell', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'bosse',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'bosse',
        redirect: [{ if: { flag: 'met_bosse' }, to: 'again' }],
        effects: [{ setFlag: 'met_bosse' }],
        options: [
          { id: 'trade', tone: 'yes', effects: [{ openTrade: 'bosse' }] },
          { id: 'who', next: 'who', tone: 'question' },
          { id: 'discount', tone: 'sarcastic', check: { attr: 'cha', difficulty: 5, fail: 'discount_fail' }, next: 'discount_ok', if: { not: { flag: 'bosse_discount' } } },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'again',
        speaker: 'bosse',
        options: [
          { id: 'trade', tone: 'yes', effects: [{ openTrade: 'bosse' }] },
          { id: 'rumors', next: 'rumors', tone: 'question' },
          { id: 'discount', tone: 'sarcastic', check: { attr: 'cha', difficulty: 5, fail: 'discount_fail' }, next: 'discount_ok', if: { not: { flag: 'bosse_discount' } } },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'who', speaker: 'bosse', options: [{ id: 'trade', tone: 'yes', effects: [{ openTrade: 'bosse' }] }, { id: 'bye', tone: 'neutral' }] },
      { id: 'rumors', speaker: 'bosse', options: [{ id: 'trade', tone: 'yes', effects: [{ openTrade: 'bosse' }] }, { id: 'bye', tone: 'neutral' }] },
      { id: 'discount_ok', speaker: 'bosse', effects: [{ setFlag: 'bosse_discount' }], options: [{ id: 'trade', tone: 'yes', effects: [{ openTrade: 'bosse' }] }, { id: 'bye', tone: 'neutral' }] },
      { id: 'discount_fail', speaker: 'bosse', options: [{ id: 'trade', tone: 'yes', effects: [{ openTrade: 'bosse' }] }, { id: 'bye', tone: 'neutral' }] },
    ],
  },
  ...COMPANION_DIALOGUES,
];
