/**
 * Story content module 'settlements': one side quest per settlement that makes
 * the place the player's (docs/SETTLEMENTS.md). Each quest ends when its last
 * choice sets `settlement:<id>`; `<quest>_utfall` (string) records how.
 */
import type { Condition, DialogueDef, Effect, NpcDef, PlacementDef, QuestDef } from '../types';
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
const claim = (sid: string): Effect => ({ setFlag: `settlement:${sid}`, value: true });

const PO = 'st_pontonen';
const SI = 'st_sigrid';
const VT = 'st_vattentornet';
const OB = 'st_observationsdacket';

// ---------------------------------------------------------------- quests
const quests: QuestDef[] = [
  {
    id: PO,
    type: 'side',
    giver: 'st_pontonen_edvin',
    level: 4,
    stages: [
      { n: 10, objectives: [{ id: 'edvin', kind: 'flag', target: 'st_pontonen_mott', at: 'pontonen' }], next: 20 },
      {
        n: 20,
        objectives: [
          { id: 'krabbor', kind: 'kill', target: 'st_pontonen_krabbor', count: 4, at: 'pontonen', optional: true, effects: [{ setFlag: 'st_pontonen_rensat', value: 'dodade' }] },
          { id: 'pump', kind: 'interact', target: 'st_pontonen_pump', at: 'pontonen', optional: true },
          { id: 'rensat', kind: 'flag', target: 'st_pontonen_rensat', at: 'pontonen' },
        ],
        next: 30,
      },
      { n: 30, objectives: [{ id: 'overtag', kind: 'flag', target: 'settlement:pontonen', at: 'pontonen' }], next: 'done' },
    ],
    rewards: [{ xp: 200 }, { faction: { id: 'flottan', delta: 5 } }],
  },
  {
    id: SI,
    type: 'side',
    giver: 'st_sigrid_agnes',
    level: 8,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'bok', kind: 'flag', target: 'st_sigrid_l_bok', at: 'sigrid', optional: true },
          { id: 'lasse', kind: 'flag', target: 'st_sigrid_beslut', at: 'sigrid' },
        ],
        next: 30,
        branches: [{ when: is('st_sigrid_beslut', 'strid'), next: 20 }],
      },
      { n: 20, objectives: [{ id: 'besattning', kind: 'kill', target: 'st_sigrid_besattning', count: 4, at: 'sigrid', effects: [{ faction: { id: 'rostkrok', delta: -10 } }] }], next: 30 },
      { n: 30, objectives: [{ id: 'agnes', kind: 'flag', target: 'settlement:sigrid', at: 'sigrid' }], next: 'done' },
    ],
    rewards: [{ xp: 350 }, { faction: { id: 'flottan', delta: 5 } }],
  },
  {
    id: VT,
    type: 'side',
    giver: 'st_vattentornet_doris',
    level: 10,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'prov', kind: 'flag', target: 'st_vattentornet_l_prov', at: 'vattentornet', optional: true },
          { id: 'vendela', kind: 'flag', target: 'st_vattentornet_beslut', at: 'vattentornet' },
        ],
        next: 30,
        branches: [{ when: is('st_vattentornet_beslut', 'strid'), next: 20 }],
      },
      { n: 20, objectives: [{ id: 'barn', kind: 'kill', target: 'st_vattentornet_barn', count: 4, at: 'vattentornet', effects: [{ faction: { id: 'barn', delta: -10 } }] }], next: 30 },
      { n: 30, objectives: [{ id: 'doris', kind: 'flag', target: 'settlement:vattentornet', at: 'vattentornet' }], next: 'done' },
    ],
    rewards: [{ xp: 400 }, { faction: { id: 'flottan', delta: 5 } }],
  },
  {
    id: OB,
    type: 'side',
    giver: 'st_observationsdacket_teodor',
    level: 15,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'logg', kind: 'flag', target: 'st_observationsdacket_l_logg', at: 'observationsdacket', optional: true },
          { id: 'teodor', kind: 'flag', target: 'st_observationsdacket_beslut', at: 'observationsdacket' },
        ],
        next: 30,
        branches: [{ when: is('st_observationsdacket_beslut', 'larm'), next: 20 }],
      },
      { n: 20, objectives: [{ id: 'vakt', kind: 'kill', target: 'st_observationsdacket_vakt', count: 4, at: 'observationsdacket', effects: [{ faction: { id: 'konsortiet', delta: -5 } }] }], next: 30 },
      { n: 30, objectives: [{ id: 'konsol', kind: 'flag', target: 'settlement:observationsdacket', at: 'observationsdacket' }], next: 'done' },
    ],
    rewards: [{ xp: 600 }, { faction: { id: 'flottan', delta: 5 } }],
  },
];

// ---------------------------------------------------------------- dialogues
const dialogues: DialogueDef[] = [
  // ------------------------------------------------ st_pontonen
  {
    id: 'st_pontonen_edvin',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'st_pontonen_edvin',
        redirect: [
          { if: completed(PO), to: 'after' },
          { if: at(PO, 30), to: 'rapport' },
          { if: at(PO, 20), to: 'vantar' },
          { if: active(PO), to: 'intro' },
        ],
        options: [
          { id: 'vem', next: 'intro', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'intro',
        speaker: 'st_pontonen_edvin',
        options: [
          { id: 'ja', next: 'ja', tone: 'yes', effects: [{ setFlag: 'st_pontonen_mott' }, { startQuest: PO }] },
          { id: 'varfor', next: 'varfor', tone: 'question' },
          { id: 'nej', tone: 'no' },
        ],
      },
      {
        id: 'varfor',
        speaker: 'st_pontonen_edvin',
        options: [
          { id: 'ja', next: 'ja', tone: 'yes', effects: [{ setFlag: 'st_pontonen_mott' }, { startQuest: PO }] },
          { id: 'nej', tone: 'no' },
        ],
      },
      { id: 'ja', speaker: 'st_pontonen_edvin', options: [{ id: 'ok', tone: 'yes' }] },
      { id: 'vantar', speaker: 'st_pontonen_edvin', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'rapport',
        speaker: 'st_pontonen_edvin',
        options: [
          { id: 'lova', next: 'r_vantar', tone: 'yes' },
          { id: 'sanning', next: 'r_sanning', tone: 'neutral', check: { attr: 'cha', difficulty: 5, fail: 'r_arg' } },
          { id: 'kopa', next: 'r_kopt', tone: 'question', if: { caps: 100 }, effects: [{ caps: -100 }] },
        ],
      },
      { id: 'r_vantar', speaker: 'st_pontonen_edvin', effects: [outcome(PO, 'vantar'), claim('pontonen'), { act: 'kind' }], options: [{ id: 'ok', tone: 'yes' }] },
      { id: 'r_sanning', speaker: 'st_pontonen_edvin', effects: [outcome(PO, 'rodde'), claim('pontonen'), { xp: 50 }], options: [{ id: 'ok', tone: 'neutral' }] },
      { id: 'r_arg', speaker: 'st_pontonen_edvin', effects: [outcome(PO, 'arg'), claim('pontonen')], options: [{ id: 'ok', tone: 'neutral' }] },
      { id: 'r_kopt', speaker: 'st_pontonen_edvin', effects: [outcome(PO, 'kopt'), claim('pontonen')], options: [{ id: 'ok', tone: 'neutral' }] },
      { id: 'after', speaker: 'st_pontonen_edvin', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'st_pontonen_pump',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'player',
        options: [
          { id: 'laga', next: 'lagad', tone: 'neutral', check: { attr: 'tec', difficulty: 4, fail: 'trasig' } },
          { id: 'vev', next: 'vevad', tone: 'neutral', check: { attr: 'str', difficulty: 5, fail: 'trasig' } },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'lagad', speaker: 'player', effects: [{ setFlag: 'st_pontonen_rensat', value: 'pump' }, { xp: 40 }], options: [{ id: 'ok', tone: 'yes' }] },
      { id: 'vevad', speaker: 'player', effects: [{ setFlag: 'st_pontonen_rensat', value: 'pump' }, { xp: 25 }], options: [{ id: 'ok', tone: 'yes' }] },
      { id: 'trasig', speaker: 'player', options: [{ id: 'ok', tone: 'neutral' }] },
    ],
  },
  // ------------------------------------------------ st_sigrid
  {
    id: 'st_sigrid_agnes',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'st_sigrid_agnes',
        redirect: [
          { if: completed(SI), to: 'after' },
          { if: at(SI, 30), to: 'rapport' },
          { if: active(SI), to: 'vantar' },
        ],
        options: [
          { id: 'mer', next: 'mer', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'mer',
        speaker: 'st_sigrid_agnes',
        options: [
          { id: 'ja', next: 'ja', tone: 'yes', effects: [{ startQuest: SI }] },
          { id: 'betalt', next: 'betalt', tone: 'question' },
          { id: 'nej', tone: 'no' },
        ],
      },
      {
        id: 'betalt',
        speaker: 'st_sigrid_agnes',
        options: [
          { id: 'ja', next: 'ja', tone: 'yes', effects: [{ startQuest: SI }] },
          { id: 'nej', tone: 'no' },
        ],
      },
      { id: 'ja', speaker: 'st_sigrid_agnes', options: [{ id: 'ok', tone: 'yes' }] },
      { id: 'vantar', speaker: 'st_sigrid_agnes', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'rapport',
        speaker: 'st_sigrid_agnes',
        redirect: [{ if: is('st_sigrid_beslut', 'strid'), to: 'rapport_strid' }],
        options: [
          { id: 'behall', next: 'r_behall', tone: 'yes' },
          { id: 'salj', next: 'r_salt', tone: 'neutral' },
          { id: 'arken', next: 'r_arken', tone: 'sarcastic' },
        ],
      },
      {
        id: 'rapport_strid',
        speaker: 'st_sigrid_agnes',
        options: [
          { id: 'behall', next: 'r_behall', tone: 'yes' },
          { id: 'salj', next: 'r_salt', tone: 'neutral' },
          { id: 'arken', next: 'r_arken', tone: 'sarcastic' },
        ],
      },
      { id: 'r_behall', speaker: 'st_sigrid_agnes', effects: [outcome(SI, 'behall'), claim('sigrid'), { faction: { id: 'flottan', delta: 5 } }, { act: 'help' }], options: [{ id: 'ok', tone: 'yes' }] },
      { id: 'r_salt', speaker: 'st_sigrid_agnes', effects: [outcome(SI, 'salt'), claim('sigrid'), { caps: 250 }], options: [{ id: 'ok', tone: 'neutral' }] },
      {
        id: 'r_arken',
        speaker: 'st_sigrid_agnes',
        effects: [outcome(SI, 'arken'), claim('sigrid'), { caps: 450 }, { faction: { id: 'konsortiet', delta: 5 } }, { faction: { id: 'flottan', delta: -5 } }, { act: 'greedy' }],
        options: [{ id: 'ok', tone: 'neutral' }],
      },
      { id: 'after', speaker: 'st_sigrid_agnes', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'st_sigrid_lasse',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'st_sigrid_lasse',
        redirect: [{ if: not(active(SI)), to: 'fram' }],
        options: [
          { id: 'prata', next: 'forhandla', tone: 'neutral' },
          { id: 'strid', next: 'strid', tone: 'no' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'fram', speaker: 'st_sigrid_lasse', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'forhandla',
        speaker: 'st_sigrid_lasse',
        options: [
          { id: 'muta', next: 'mutad', tone: 'neutral', if: { caps: 200 }, effects: [{ caps: -200 }] },
          { id: 'bok', next: 'utpressad', tone: 'sarcastic', if: flag('st_sigrid_l_bok'), check: { attr: 'cha', difficulty: 4, fail: 'strid' } },
          { id: 'hota', next: 'skramd', tone: 'no', check: { attr: 'str', difficulty: 6, fail: 'strid' } },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'mutad', speaker: 'st_sigrid_lasse', effects: [{ setFlag: 'st_sigrid_beslut', value: 'mutad' }, { faction: { id: 'rostkrok', delta: 3 } }, { act: 'bribe' }], options: [{ id: 'ok', tone: 'neutral' }] },
      { id: 'utpressad', speaker: 'st_sigrid_lasse', effects: [{ setFlag: 'st_sigrid_beslut', value: 'utpressad' }, { xp: 60 }], options: [{ id: 'ok', tone: 'sarcastic' }] },
      { id: 'skramd', speaker: 'st_sigrid_lasse', effects: [{ setFlag: 'st_sigrid_beslut', value: 'skramd' }, { faction: { id: 'rostkrok', delta: -3 } }], options: [{ id: 'ok', tone: 'neutral' }] },
      { id: 'strid', speaker: 'st_sigrid_lasse', effects: [{ setFlag: 'st_sigrid_beslut', value: 'strid' }], options: [{ id: 'ok', tone: 'no' }] },
    ],
  },
  // ------------------------------------------------ st_vattentornet
  {
    id: 'st_vattentornet_doris',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'st_vattentornet_doris',
        redirect: [
          { if: completed(VT), to: 'after' },
          { if: at(VT, 30), to: 'rapport' },
          { if: active(VT), to: 'vantar' },
        ],
        options: [
          { id: 'mer', next: 'mer', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'mer',
        speaker: 'st_vattentornet_doris',
        options: [
          { id: 'ja', next: 'ja', tone: 'yes', effects: [{ startQuest: VT }] },
          { id: 'varfor', next: 'varfor', tone: 'question' },
          { id: 'nej', tone: 'no' },
        ],
      },
      {
        id: 'varfor',
        speaker: 'st_vattentornet_doris',
        options: [
          { id: 'ja', next: 'ja', tone: 'yes', effects: [{ startQuest: VT }] },
          { id: 'nej', tone: 'no' },
        ],
      },
      { id: 'ja', speaker: 'st_vattentornet_doris', options: [{ id: 'ok', tone: 'yes' }] },
      { id: 'vantar', speaker: 'st_vattentornet_doris', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'rapport',
        speaker: 'st_vattentornet_doris',
        redirect: [
          { if: is('st_vattentornet_beslut', 'delat'), to: 'rapport_delat' },
          { if: is('st_vattentornet_beslut', 'strid'), to: 'rapport_strid' },
        ],
        options: [
          { id: 'kran', next: 'r_kran', tone: 'yes' },
          { id: 'las', next: 'r_last', tone: 'neutral' },
        ],
      },
      {
        id: 'rapport_delat',
        speaker: 'st_vattentornet_doris',
        options: [
          { id: 'kran', next: 'r_kran', tone: 'yes' },
          { id: 'las', next: 'r_last', tone: 'neutral' },
        ],
      },
      {
        id: 'rapport_strid',
        speaker: 'st_vattentornet_doris',
        options: [
          { id: 'kran', next: 'r_kran', tone: 'yes' },
          { id: 'las', next: 'r_last', tone: 'neutral' },
        ],
      },
      { id: 'r_kran', speaker: 'st_vattentornet_doris', effects: [outcome(VT, 'kran'), claim('vattentornet'), { faction: { id: 'flottan', delta: 5 } }, { act: 'kind' }], options: [{ id: 'ok', tone: 'yes' }] },
      { id: 'r_last', speaker: 'st_vattentornet_doris', effects: [outcome(VT, 'last'), claim('vattentornet'), { caps: 100 }], options: [{ id: 'ok', tone: 'neutral' }] },
      { id: 'after', speaker: 'st_vattentornet_doris', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'st_vattentornet_vendela',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'st_vattentornet_vendela',
        redirect: [
          { if: is('st_vattentornet_beslut', 'delat'), to: 'delat_efter' },
          { if: not(active(VT)), to: 'framling' },
        ],
        options: [
          { id: 'prata', next: 'forhandla', tone: 'neutral' },
          { id: 'strid', next: 'strid', tone: 'no' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'framling', speaker: 'st_vattentornet_vendela', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'forhandla',
        speaker: 'st_vattentornet_vendela',
        options: [
          { id: 'prov', next: 'tro', tone: 'sarcastic', if: flag('st_vattentornet_l_prov'), check: { attr: 'ins', difficulty: 5, fail: 'hadelse' } },
          { id: 'dela', next: 'delat', tone: 'yes', check: { attr: 'cha', difficulty: 6, fail: 'hadelse' } },
          { id: 'strid', next: 'strid', tone: 'no' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'hadelse',
        speaker: 'st_vattentornet_vendela',
        options: [
          { id: 'strid', next: 'strid', tone: 'no' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'tro', speaker: 'st_vattentornet_vendela', effects: [{ setFlag: 'st_vattentornet_beslut', value: 'lamnade' }, { faction: { id: 'barn', delta: -3 } }, { xp: 80 }], options: [{ id: 'ok', tone: 'neutral' }] },
      { id: 'delat', speaker: 'st_vattentornet_vendela', effects: [{ setFlag: 'st_vattentornet_beslut', value: 'delat' }, { faction: { id: 'barn', delta: 5 } }, { xp: 80 }], options: [{ id: 'ok', tone: 'yes' }] },
      { id: 'strid', speaker: 'st_vattentornet_vendela', effects: [{ setFlag: 'st_vattentornet_beslut', value: 'strid' }], options: [{ id: 'ok', tone: 'no' }] },
      { id: 'delat_efter', speaker: 'st_vattentornet_vendela', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  // ------------------------------------------------ st_observationsdacket
  {
    id: 'st_observationsdacket_teodor',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'st_observationsdacket_teodor',
        redirect: [
          { if: all(completed(OB), is('st_observationsdacket_beslut', 'overtalad')), to: 'after_kvar' },
          { if: completed(OB), to: 'after' },
          { if: at(OB, 30), to: 'efter' },
          { if: at(OB, 20), to: 'gomd' },
          { if: active(OB), to: 'forhandla' },
        ],
        options: [
          { id: 'vem', next: 'vem', tone: 'question' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'vem',
        speaker: 'st_observationsdacket_teodor',
        options: [
          { id: 'ja', next: 'forhandla', tone: 'yes', if: { level: 15 }, effects: [{ startQuest: OB }] },
          { id: 'ung', next: 'for_tidigt', tone: 'question', if: not({ level: 15 }) },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'for_tidigt', speaker: 'st_observationsdacket_teodor', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'forhandla',
        speaker: 'st_observationsdacket_teodor',
        options: [
          { id: 'overtala', next: 'overtalad', tone: 'yes', check: { attr: 'cha', difficulty: 6, fail: 'vagrar' } },
          { id: 'hacka', next: 'hackad', tone: 'neutral', check: { attr: 'tec', difficulty: 7, fail: 'larm' } },
          { id: 'hota', next: 'larm', tone: 'no' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'vagrar',
        speaker: 'st_observationsdacket_teodor',
        options: [
          { id: 'hacka', next: 'hackad', tone: 'neutral', check: { attr: 'tec', difficulty: 7, fail: 'larm' } },
          { id: 'hota', next: 'larm', tone: 'no' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'overtalad', speaker: 'st_observationsdacket_teodor', effects: [{ setFlag: 'st_observationsdacket_beslut', value: 'overtalad' }, { xp: 100 }, { act: 'kind' }], options: [{ id: 'ok', tone: 'yes' }] },
      { id: 'hackad', speaker: 'st_observationsdacket_teodor', effects: [{ setFlag: 'st_observationsdacket_beslut', value: 'hackad' }, { xp: 100 }], options: [{ id: 'ok', tone: 'neutral' }] },
      { id: 'larm', speaker: 'st_observationsdacket_teodor', effects: [{ setFlag: 'st_observationsdacket_beslut', value: 'larm' }], options: [{ id: 'ok', tone: 'no' }] },
      { id: 'gomd', speaker: 'st_observationsdacket_teodor', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'efter', speaker: 'st_observationsdacket_teodor', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after', speaker: 'st_observationsdacket_teodor', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'after_kvar', speaker: 'st_observationsdacket_teodor', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'st_observationsdacket_konsol',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'player',
        options: [
          { id: 'radera', next: 'raderad', tone: 'yes' },
          { id: 'salj', next: 'salt', tone: 'neutral' },
          { id: 'behall', next: 'behallen', tone: 'neutral' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'raderad',
        speaker: 'player',
        effects: [outcome(OB, 'raderad'), claim('observationsdacket'), { faction: { id: 'konsortiet', delta: -10 } }, { faction: { id: 'flottan', delta: 5 } }, { act: 'kind' }],
        options: [{ id: 'ok', tone: 'neutral' }],
      },
      { id: 'salt', speaker: 'player', effects: [outcome(OB, 'salt'), claim('observationsdacket'), { caps: 500 }, { act: 'greedy' }], options: [{ id: 'ok', tone: 'neutral' }] },
      { id: 'behallen', speaker: 'player', effects: [outcome(OB, 'behall'), claim('observationsdacket'), { faction: { id: 'konsortiet', delta: -5 } }], options: [{ id: 'ok', tone: 'neutral' }] },
    ],
  },
];

// ---------------------------------------------------------------- NPCs
const npcs: NpcDef[] = [
  { id: 'st_pontonen_edvin', faction: 'neutral', model: { body: 'm', skin: 0, hair: 0, hairColor: 4, outfit: 'fisher', height: 0.95 }, dialogue: 'st_pontonen_edvin' },
  { id: 'st_sigrid_agnes', faction: 'flottan', model: { body: 'f', skin: 1, hair: 2, hairColor: 3, outfit: 'flottan', height: 1.03 }, dialogue: 'st_sigrid_agnes' },
  { id: 'st_sigrid_lasse', faction: 'rostkrok', model: { body: 'm', skin: 2, hair: 1, hairColor: 1, outfit: 'rost', height: 1.08 }, dialogue: 'st_sigrid_lasse' },
  { id: 'st_vattentornet_doris', faction: 'neutral', model: { body: 'f', skin: 3, hair: 0, hairColor: 4, outfit: 'farmer', height: 0.93 }, dialogue: 'st_vattentornet_doris' },
  { id: 'st_vattentornet_vendela', faction: 'barn', model: { body: 'f', skin: 0, hair: 3, hairColor: 0, outfit: 'deepchild', height: 1.0 }, dialogue: 'st_vattentornet_vendela' },
  { id: 'st_observationsdacket_teodor', faction: 'konsortiet', model: { body: 'm', skin: 4, hair: 2, hairColor: 2, outfit: 'consortium', height: 1.01 }, dialogue: 'st_observationsdacket_teodor' },
];

// ---------------------------------------------------------------- placements
/** Sigrid's quest has reached the ship (or is done): Agnes waits on board. */
const agnesAboard = any(at(SI, 30), completed(SI));
const placements: PlacementDef[] = [
  // st_pontonen: a notice in Takbyn points to the pontoon; Edvin waits by his hut.
  { id: 'st_pontonen_anslag', kind: 'note', look: 'board', at: 'takbyn', offset: [-12, 0, 9], if: not({ quest: PO }), effects: [{ startQuest: PO }] },
  { id: 'st_pontonen_edvin', kind: 'npc', npc: 'st_pontonen_edvin', at: 'pontonen', offset: [-6, 0, -5], if: not(was(PO, 'rodde')) },
  { id: 'st_pontonen_protokoll', kind: 'note', at: 'pontonen', offset: [-9, 0, -8.5] },
  { id: 'st_pontonen_pump', kind: 'object', look: 'console', at: 'pontonen', offset: [-2, 0, -10], dialogue: 'st_pontonen_pump', if: all(at(PO, 20), not(flag('st_pontonen_rensat'))) },
  { id: 'st_pontonen_krabbor', kind: 'enemy', enemy: 'mudcrab', count: 4, tag: 'st_pontonen_krabbor', at: 'pontonen', offset: [-18, -2.5, 4], if: all(at(PO, 20), not(flag('st_pontonen_rensat'))) },
  // st_sigrid: Agnes in Takbyn, Lasse and his crew on the tanker.
  { id: 'st_sigrid_agnes', kind: 'npc', npc: 'st_sigrid_agnes', at: 'takbyn', offset: [-12, 0, -6], if: not(agnesAboard) },
  { id: 'st_sigrid_agnes_ombord', kind: 'npc', npc: 'st_sigrid_agnes', at: 'sigrid', offset: [2, 0, -4], if: agnesAboard },
  { id: 'st_sigrid_lasse', kind: 'npc', npc: 'st_sigrid_lasse', at: 'sigrid', offset: [4, 0, 3], if: not(flag('st_sigrid_beslut')) },
  { id: 'st_sigrid_bok', kind: 'note', at: 'sigrid', offset: [-26, 0, 5], if: { quest: SI }, effects: [{ setFlag: 'st_sigrid_l_bok' }] },
  { id: 'st_sigrid_besattning', kind: 'enemy', enemy: 'raider', count: 3, tag: 'st_sigrid_besattning', at: 'sigrid', offset: [6, 0, -3], if: at(SI, 20) },
  { id: 'st_sigrid_lasse_fiende', kind: 'enemy', enemy: 'raider_brute', count: 1, tag: 'st_sigrid_besattning', at: 'sigrid', offset: [4, 0, 3], if: at(SI, 20) },
  // st_vattentornet: Doris at the foot of the tower, the congregation on top.
  { id: 'st_vattentornet_doris', kind: 'npc', npc: 'st_vattentornet_doris', at: 'vattentornet', offset: [6.5, -19.4, 1], if: not(completed(VT)) },
  { id: 'st_vattentornet_doris_uppe', kind: 'npc', npc: 'st_vattentornet_doris', at: 'vattentornet', offset: [-3, 0, -5], if: completed(VT) },
  { id: 'st_vattentornet_prov', kind: 'note', at: 'vattentornet', offset: [5, -19.4, -1.2], if: { quest: VT }, effects: [{ setFlag: 'st_vattentornet_l_prov' }] },
  { id: 'st_vattentornet_vendela', kind: 'npc', npc: 'st_vattentornet_vendela', at: 'vattentornet', offset: [-2, 0, 3], if: any(not(flag('st_vattentornet_beslut')), is('st_vattentornet_beslut', 'delat')) },
  { id: 'st_vattentornet_barn', kind: 'enemy', enemy: 'deep_child', count: 4, tag: 'st_vattentornet_barn', at: 'vattentornet', offset: [0, 0, -2], if: at(VT, 20) },
  // st_observationsdacket: a looping call heard at the helipad, Teodor on the deck, the array's console.
  { id: 'st_observationsdacket_anrop', kind: 'note', look: 'radio', at: 'glas_helipad', offset: [-6, 0, 6] },
  { id: 'st_observationsdacket_teodor', kind: 'npc', npc: 'st_observationsdacket_teodor', at: 'observationsdacket', offset: [-12, 0, -11], if: not(is('st_observationsdacket_beslut', 'hackad')) },
  { id: 'st_observationsdacket_logg', kind: 'note', at: 'observationsdacket', offset: [-13, 0, -13.5], if: { quest: OB }, effects: [{ setFlag: 'st_observationsdacket_l_logg' }] },
  { id: 'st_observationsdacket_konsol', kind: 'object', look: 'console', at: 'observationsdacket', offset: [13, 0, -13], dialogue: 'st_observationsdacket_konsol', if: at(OB, 30) },
  { id: 'st_observationsdacket_drontar', kind: 'enemy', enemy: 'scout_drone', count: 3, tag: 'st_observationsdacket_vakt', at: 'observationsdacket', offset: [0, 2, 0], if: at(OB, 20) },
  { id: 'st_observationsdacket_torn', kind: 'enemy', enemy: 'sentry_turret', count: 1, tag: 'st_observationsdacket_vakt', at: 'observationsdacket', offset: [12, 0, -12], if: at(OB, 20) },
];

export const story: StoryModule = { quests, dialogues, placements, npcs, items: [] };
