/**
 * Story content module 'main': the main quest line from the crashed drone in
 * Sänkan (mq03) to the EBB console and the epilogue (mq10). See docs/STORY.md
 * for the shared contract. Vera's part of mq04 lives in her companion
 * dialogue (data/companionDialogues.ts); the endings in data/endings.ts.
 *
 * World flags set here: mq03_flightlog, mq04_core_read, mq04_persuade_failed,
 * mq04_lyssnare_placed, ebb_truth, ark_backdoor, mq05_pappas_kod,
 * mq05_lockout, ark_access, mq06_vag (string), mq06_hack_locked,
 * mq07_started, ilse_found, ilse_bond (number), mq07_after_done,
 * boss_leviathan, boss_mech, mq09_ilse_talked, ending (string).
 */
import type { StoryModule } from './types';
import type { Condition, Effect } from '../types';

const Q3 = 'mq03_sankan';
const Q4 = 'mq04_vera';
const Q5 = 'mq05_halcyon';
const Q6 = 'mq06_arken';
const Q7 = 'mq07_ilse';
const Q9 = 'mq09_ebb';

const all = (...cs: Condition[]): Condition => ({ all: cs });

/** Every way into Arken ends here: the flag, the objective and how it was done. */
const access = (how: string, extra: Effect[] = []): Effect[] => [
  { setFlag: 'ark_access' },
  { setFlag: 'mq06_vag', value: how },
  ...extra,
  { completeObjective: { quest: Q6, objective: 'access' } },
];

/** The effects of choosing an ending (docs/STORY.md §2). */
const ending = (id: string): Effect[] => [{ setFlag: 'ending', value: id }, { completeQuest: Q9 }, { startQuest: 'mq10_efter' }, { event: 'ending' }];

/** Ilse's secret ending: high bond, Pappa's backdoor, and not Konsortiet's side. */
const SECRET: Condition = all({ flag: 'ilse_bond', gte: 3 }, { flag: 'ark_backdoor' }, { not: { flag: 'side_konsortiet' } });

const bond = (n: number): Effect => ({ addFlag: 'ilse_bond', value: n });

export const story: StoryModule = {
  quests: [
    // ------------------------------------------------------------ mq03
    {
      id: Q3,
      type: 'main',
      giver: 'hedda',
      level: 4,
      stages: [
        { n: 10, objectives: [{ id: 'goto_station', kind: 'goto', target: 'sankan_station', radius: 20 }], next: 20 },
        {
          n: 20,
          objectives: [
            { id: 'get_core', kind: 'collect', target: 'drone_core', count: 1, at: 'sankan_metro', requiresTide: 'low' },
            { id: 'kill_raiders', kind: 'kill', target: 'mq03_plundrare', count: 3, at: 'sankan_metro', optional: true },
            { id: 'read_order', kind: 'interact', target: 'mq03_order', at: 'sankan_metro', optional: true },
          ],
          next: 'done',
        },
      ],
      rewards: [{ xp: 250 }, { caps: 60 }, { faction: { id: 'flottan', delta: 5 } }, { startQuest: Q4 }],
    },
    // ------------------------------------------------------------ mq04
    {
      id: Q4,
      type: 'main',
      giver: 'vera',
      level: 6,
      stages: [
        { n: 10, objectives: [{ id: 'talk_vera', kind: 'talk', target: 'vera', at: 'vera_tanker' }], next: 20 },
        { n: 20, objectives: [{ id: 'read_core', kind: 'flag', target: 'mq04_core_read', at: 'vera_tanker' }], next: 'done' },
        {
          n: 30,
          objectives: [
            { id: 'plant_bug', kind: 'interact', target: 'mq04_mast_panel', at: 'drone_mast' },
            { id: 'kill_mast', kind: 'kill', target: 'mast', count: 3, at: 'drone_mast', optional: true },
          ],
          next: 40,
        },
        { n: 40, objectives: [{ id: 'read_core_favour', kind: 'flag', target: 'mq04_core_read', at: 'vera_tanker' }], next: 'done' },
      ],
      rewards: [{ xp: 300 }, { startQuest: Q5 }],
    },
    // ------------------------------------------------------------ mq05
    {
      id: Q5,
      type: 'main',
      level: 12,
      stages: [
        { n: 10, objectives: [{ id: 'dive_halcyon', kind: 'dive', target: 'halcyon_dome', radius: 22 }], next: 20 },
        {
          n: 20,
          objectives: [
            { id: 'read_archive', kind: 'flag', target: 'ebb_truth', at: 'halcyon_lab' },
            { id: 'tape', kind: 'interact', target: 'mq05_pappas_band', at: 'halcyon_lab', optional: true },
            { id: 'backdoor', kind: 'flag', target: 'ark_backdoor', at: 'halcyon_lab', optional: true },
          ],
          next: 'done',
        },
      ],
      rewards: [{ xp: 450 }, { caps: 120 }, { startQuest: Q6 }],
    },
    // ------------------------------------------------------------ mq06
    {
      id: Q6,
      type: 'main',
      level: 15,
      stages: [
        {
          n: 10,
          objectives: [
            { id: 'access', kind: 'flag', target: 'ark_access', at: 'arken_pier' },
            { id: 'help', kind: 'interact', target: 'mq06_radio', at: 'arken_ark', optional: true },
            { id: 'sneak', kind: 'dive', target: 'arken_wreck', radius: 12, optional: true, effects: access('smyg', [{ xp: 60 }]) },
            { id: 'hack', kind: 'interact', target: 'mq06_portkonsol', at: 'arken_pier', optional: true },
            {
              id: 'force',
              kind: 'kill',
              target: 'pier',
              count: 6,
              at: 'arken_pier',
              optional: true,
              effects: access('vald', [{ faction: { id: 'konsortiet', delta: -15 } }]),
            },
          ],
          next: 'done',
        },
      ],
      rewards: [{ xp: 500 }, { startQuest: Q7 }],
    },
    // ------------------------------------------------------------ mq07
    {
      id: Q7,
      type: 'main',
      giver: 'ilse',
      level: 16,
      stages: [
        {
          n: 10,
          objectives: [
            { id: 'find_ilse', kind: 'flag', target: 'ilse_found', at: 'arken_checkpoint' },
            { id: 'contract', kind: 'interact', target: 'mq07_kontrakt', at: 'arken_checkpoint', optional: true },
          ],
          next: 'done',
        },
      ],
      rewards: [{ xp: 550 }, { startQuest: 'mq08_sidor' }],
    },
    // ------------------------------------------------------------ mq08
    {
      id: 'mq08_sidor',
      type: 'main',
      giver: 'ilse',
      level: 17,
      stages: [
        {
          n: 10,
          objectives: [
            { id: 'choose', kind: 'flag', target: 'side_chosen' },
            { id: 'visit_flottan', kind: 'goto', target: 'takbyn', radius: 22, optional: true },
            { id: 'visit_tidvakt', kind: 'goto', target: 'storm_lighthouse', radius: 22, optional: true },
            { id: 'visit_konsortiet', kind: 'goto', target: 'arken_pier', radius: 22, optional: true },
            { id: 'visit_barn', kind: 'goto', target: 'kelp_chapel', radius: 22, optional: true },
          ],
          next: 'done',
        },
      ],
      rewards: [{ xp: 400 }, { startQuest: Q9 }],
    },
    // ------------------------------------------------------------ mq09
    {
      id: Q9,
      type: 'main',
      level: 20,
      stages: [
        {
          n: 10,
          objectives: [{ id: 'route', kind: 'flag', target: 'side_chosen' }],
          next: 20,
          branches: [
            { when: { any: [{ flag: 'side_flottan' }, { flag: 'side_konsortiet' }] }, next: 20 },
            { when: { any: [{ flag: 'side_tidvakt' }, { flag: 'side_barn' }] }, next: 30 },
          ],
        },
        {
          n: 20,
          onEnter: [{ setFlag: 'boss_leviathan' }],
          objectives: [{ id: 'kill_leviathan', kind: 'kill', target: 'leviathan', count: 1, at: 'djupet_buoy' }],
          next: 40,
        },
        {
          n: 30,
          onEnter: [{ setFlag: 'boss_mech' }],
          objectives: [{ id: 'kill_mech', kind: 'kill', target: 'mech', count: 1, at: 'arken_pier' }],
          next: 40,
        },
        { n: 40, objectives: [{ id: 'dive_abyss', kind: 'dive', target: 'abyss_station', radius: 22 }], next: 50 },
        {
          n: 50,
          objectives: [
            { id: 'talk_ilse', kind: 'flag', target: 'mq09_ilse_talked', at: 'abyss_lab', optional: true },
            { id: 'console', kind: 'flag', target: 'ending', at: 'abyss_lab' },
          ],
          next: 'done',
        },
      ],
      rewards: [{ xp: 800 }],
    },
    // ------------------------------------------------------------ mq10
    {
      id: 'mq10_efter',
      type: 'main',
      level: 20,
      stages: [{ n: 10, objectives: [{ id: 'epilogue', kind: 'flag', target: 'game_finished' }], next: 'done' }],
    },
  ],

  dialogues: [
    // ------------------------------------------------------------ mq03: the crashed drone
    {
      id: 'mq03_vraket',
      start: 'start',
      nodes: [
        {
          id: 'start',
          speaker: 'player',
          options: [
            { id: 'log', tone: 'question', check: { attr: 'tec', difficulty: 5, fail: 'log_fail' }, next: 'log' },
            { id: 'cabin', tone: 'question', next: 'cabin' },
            { id: 'leave', tone: 'neutral' },
          ],
        },
        {
          id: 'log',
          speaker: 'player',
          effects: [{ setFlag: 'mq03_flightlog' }, { xp: 40 }],
          options: [{ id: 'leave', tone: 'neutral' }],
        },
        { id: 'log_fail', speaker: 'player', options: [{ id: 'leave', tone: 'neutral' }] },
        { id: 'cabin', speaker: 'player', options: [{ id: 'leave', tone: 'neutral' }] },
      ],
    },
    // ------------------------------------------------------------ mq05: HALCYON archive
    {
      id: 'mq05_arkiv',
      start: 'start',
      nodes: [
        {
          id: 'start',
          speaker: 'player',
          options: [
            { id: 'play', tone: 'yes', next: 'log1' },
            { id: 'leave', tone: 'neutral' },
          ],
        },
        { id: 'log1', speaker: 'player', options: [{ id: 'next', tone: 'neutral', next: 'log2' }] },
        { id: 'log2', speaker: 'player', options: [{ id: 'next', tone: 'neutral', next: 'log3' }] },
        { id: 'log3', speaker: 'player', options: [{ id: 'next', tone: 'neutral', next: 'log4' }] },
        { id: 'log4', speaker: 'player', options: [{ id: 'next', tone: 'neutral', next: 'truth' }] },
        {
          id: 'truth',
          speaker: 'player',
          effects: [{ setFlag: 'ebb_truth' }, { completeObjective: { quest: Q5, objective: 'read_archive' } }],
          options: [
            { id: 'sit', tone: 'neutral' },
            { id: 'off', tone: 'no' },
          ],
        },
      ],
    },
    // ------------------------------------------------------------ mq05: the backdoor terminal
    {
      id: 'mq05_bakdorr',
      start: 'start',
      nodes: [
        {
          id: 'start',
          speaker: 'player',
          redirect: [{ if: { flag: 'ark_backdoor' }, to: 'done' }],
          options: [
            { id: 'code', tone: 'yes', if: { flag: 'mq05_pappas_kod' }, next: 'ok_code' },
            { id: 'hack', tone: 'neutral', if: { not: { flag: 'mq05_lockout' } }, check: { attr: 'tec', difficulty: 6, fail: 'fail' }, next: 'ok_hack' },
            { id: 'vera', tone: 'question', if: { companion: 'vera', is: 'active' }, next: 'ok_vera' },
            { id: 'leave', tone: 'neutral' },
          ],
        },
        { id: 'ok_code', speaker: 'player', effects: [{ setFlag: 'ark_backdoor' }, { xp: 120 }], options: [{ id: 'leave', tone: 'neutral' }] },
        { id: 'ok_hack', speaker: 'player', effects: [{ setFlag: 'ark_backdoor' }, { xp: 120 }, { act: 'hack' }], options: [{ id: 'leave', tone: 'neutral' }] },
        { id: 'ok_vera', speaker: 'vera', effects: [{ setFlag: 'ark_backdoor' }, { xp: 80 }, { affinity: { id: 'vera', delta: 5 } }], options: [{ id: 'leave', tone: 'neutral' }] },
        { id: 'fail', speaker: 'player', effects: [{ setFlag: 'mq05_lockout' }], options: [{ id: 'leave', tone: 'neutral' }] },
        { id: 'done', speaker: 'player', options: [{ id: 'leave', tone: 'neutral' }] },
      ],
    },
    // ------------------------------------------------------------ mq06: calling in favours
    {
      id: 'mq06_radio',
      start: 'start',
      nodes: [
        {
          id: 'start',
          speaker: 'player',
          redirect: [{ if: { flag: 'ark_access' }, to: 'done' }],
          options: [
            { id: 'flottan', tone: 'question', if: { faction: 'flottan', gte: 25 }, next: 'flottan' },
            { id: 'tidvakt', tone: 'question', if: { faction: 'tidvakt', gte: 25 }, next: 'tidvakt' },
            { id: 'barn', tone: 'question', if: { faction: 'barn', gte: 25 }, next: 'barn' },
            { id: 'leave', tone: 'neutral' },
          ],
        },
        {
          id: 'flottan',
          speaker: 'player',
          options: [
            { id: 'yes', tone: 'yes', effects: access('flottan', [{ faction: { id: 'flottan', delta: 5 } }, { act: 'help' }]), next: 'flottan_ok' },
            { id: 'no', tone: 'no', next: 'start' },
          ],
        },
        { id: 'flottan_ok', speaker: 'player', options: [{ id: 'leave', tone: 'neutral' }] },
        {
          id: 'tidvakt',
          speaker: 'player',
          options: [
            { id: 'yes', tone: 'yes', effects: access('tidvakt', [{ faction: { id: 'tidvakt', delta: 5 } }, { setFlag: 'mq06_tidvakt_koder' }]), next: 'tidvakt_ok' },
            { id: 'no', tone: 'no', next: 'start' },
          ],
        },
        { id: 'tidvakt_ok', speaker: 'player', options: [{ id: 'leave', tone: 'neutral' }] },
        {
          id: 'barn',
          speaker: 'player',
          options: [
            { id: 'yes', tone: 'yes', effects: access('barn', [{ faction: { id: 'barn', delta: 5 } }, { act: 'cruel' }]), next: 'barn_ok' },
            { id: 'no', tone: 'no', next: 'start' },
          ],
        },
        { id: 'barn_ok', speaker: 'player', options: [{ id: 'leave', tone: 'neutral' }] },
        { id: 'done', speaker: 'player', options: [{ id: 'leave', tone: 'neutral' }] },
      ],
    },
    // ------------------------------------------------------------ mq06: the gate terminal at the pier
    {
      id: 'mq06_portkonsol',
      start: 'start',
      nodes: [
        {
          id: 'start',
          speaker: 'player',
          redirect: [{ if: { flag: 'ark_access' }, to: 'done' }],
          options: [
            { id: 'hack', tone: 'neutral', if: { not: { flag: 'mq06_hack_locked' } }, check: { attr: 'tec', difficulty: 7, fail: 'hack_fail' }, next: 'hack_ok' },
            { id: 'backdoor', tone: 'yes', if: { flag: 'ark_backdoor' }, next: 'backdoor_ok' },
            { id: 'pass', tone: 'question', if: { faction: 'konsortiet', gte: 25 }, next: 'pass_ok' },
            { id: 'leave', tone: 'neutral' },
          ],
        },
        { id: 'hack_ok', speaker: 'player', effects: access('hack', [{ xp: 100 }, { act: 'hack' }]), options: [{ id: 'leave', tone: 'neutral' }] },
        { id: 'hack_fail', speaker: 'player', effects: [{ setFlag: 'mq06_hack_locked' }], options: [{ id: 'leave', tone: 'neutral' }] },
        { id: 'backdoor_ok', speaker: 'player', effects: access('bakdorr', [{ xp: 100 }]), options: [{ id: 'leave', tone: 'neutral' }] },
        { id: 'pass_ok', speaker: 'player', effects: access('konsortiet', [{ faction: { id: 'konsortiet', delta: 5 } }]), options: [{ id: 'leave', tone: 'neutral' }] },
        { id: 'done', speaker: 'player', options: [{ id: 'leave', tone: 'neutral' }] },
      ],
    },
    // ------------------------------------------------------------ mq07: Ilse in Arken
    {
      id: 'mq07_ilse',
      start: 'start',
      nodes: [
        {
          id: 'start',
          speaker: 'ilse',
          redirect: [
            { if: { flag: 'ilse_found' }, to: 'after' },
            { if: { flag: 'mq07_started' }, to: 'resume' },
          ],
          effects: [{ setFlag: 'mq07_started' }],
          options: [
            { id: 'relief', tone: 'yes', next: 'meet' },
            { id: 'joke', tone: 'sarcastic', next: 'meet' },
            { id: 'go', tone: 'neutral', next: 'meet' },
          ],
        },
        { id: 'meet', speaker: 'ilse', options: [{ id: 'what', tone: 'question', next: 'twist' }] },
        {
          id: 'twist',
          speaker: 'ilse',
          options: [
            { id: 'why', tone: 'question', next: 'why' },
            { id: 'hurt', tone: 'no', next: 'hurt' },
            { id: 'cold', tone: 'sarcastic', effects: [bond(-1)], next: 'cold' },
          ],
        },
        { id: 'hurt', speaker: 'ilse', options: [{ id: 'why', tone: 'question', next: 'why' }] },
        { id: 'cold', speaker: 'ilse', options: [{ id: 'why', tone: 'question', next: 'why' }] },
        {
          id: 'why',
          speaker: 'ilse',
          options: [
            { id: 'understand', tone: 'yes', effects: [bond(1), { act: 'kind' }], next: 'water' },
            { id: 'pappa', tone: 'question', effects: [bond(1)], next: 'pappa' },
            { id: 'naive', tone: 'sarcastic', next: 'naive' },
          ],
        },
        { id: 'pappa', speaker: 'ilse', options: [{ id: 'next', tone: 'neutral', next: 'water' }] },
        { id: 'naive', speaker: 'ilse', options: [{ id: 'next', tone: 'neutral', next: 'water' }] },
        {
          id: 'water',
          speaker: 'ilse',
          options: [
            { id: 'gentle', tone: 'neutral', if: { flag: 'ebb_truth' }, effects: [bond(1)], next: 'hesitate' },
            { id: 'brutal', tone: 'no', if: { flag: 'ebb_truth' }, effects: [bond(-1), { act: 'cruel' }], next: 'hesitate_hurt' },
            { id: 'ask', tone: 'question', next: 'hesitate' },
          ],
        },
        {
          id: 'hesitate',
          speaker: 'ilse',
          options: [
            { id: 'together', tone: 'yes', effects: [bond(1)], next: 'end' },
            { id: 'yours', tone: 'neutral', effects: [bond(1)], next: 'end' },
            { id: 'order', tone: 'no', next: 'order' },
          ],
        },
        {
          id: 'hesitate_hurt',
          speaker: 'ilse',
          options: [
            { id: 'sorry', tone: 'yes', next: 'end' },
            { id: 'order', tone: 'no', next: 'order' },
          ],
        },
        { id: 'order', speaker: 'ilse', options: [{ id: 'next', tone: 'neutral', next: 'end' }] },
        {
          id: 'end',
          speaker: 'ilse',
          effects: [{ setFlag: 'ilse_found' }, { completeObjective: { quest: Q7, objective: 'find_ilse' } }],
          options: [
            { id: 'promise', tone: 'yes' },
            { id: 'bye', tone: 'neutral' },
          ],
        },
        {
          id: 'resume',
          speaker: 'ilse',
          effects: [{ setFlag: 'ilse_found' }, { completeObjective: { quest: Q7, objective: 'find_ilse' } }],
          options: [{ id: 'bye', tone: 'neutral' }],
        },
        {
          id: 'after',
          speaker: 'ilse',
          redirect: [{ if: { flag: 'mq07_after_done' }, to: 'after2' }],
          options: [
            { id: 'ask', tone: 'question', effects: [bond(1), { setFlag: 'mq07_after_done' }], next: 'after_ask' },
            { id: 'tell', tone: 'neutral', effects: [{ setFlag: 'mq07_after_done' }], next: 'after_tell' },
            { id: 'bye', tone: 'neutral' },
          ],
        },
        { id: 'after_ask', speaker: 'ilse', options: [{ id: 'bye', tone: 'neutral' }] },
        { id: 'after_tell', speaker: 'ilse', options: [{ id: 'bye', tone: 'neutral' }] },
        { id: 'after2', speaker: 'ilse', options: [{ id: 'bye', tone: 'neutral' }] },
      ],
    },
    // ------------------------------------------------------------ mq09: Ilse at the engine
    {
      id: 'mq09_ilse',
      start: 'start',
      nodes: [
        {
          id: 'start',
          speaker: 'ilse',
          redirect: [
            { if: { flag: 'mq09_ilse_talked' }, to: 'again' },
            { if: { flag: 'side_flottan' }, to: 'flottan' },
            { if: { flag: 'side_tidvakt' }, to: 'tidvakt' },
            { if: { flag: 'side_konsortiet' }, to: 'konsortiet' },
            { if: { flag: 'side_barn' }, to: 'barn' },
          ],
          options: [{ id: 'next', tone: 'neutral', next: 'last' }],
        },
        { id: 'flottan', speaker: 'ilse', options: [{ id: 'next', tone: 'neutral', next: 'last' }] },
        { id: 'tidvakt', speaker: 'ilse', options: [{ id: 'next', tone: 'neutral', next: 'last' }] },
        { id: 'konsortiet', speaker: 'ilse', options: [{ id: 'next', tone: 'neutral', next: 'last' }] },
        { id: 'barn', speaker: 'ilse', options: [{ id: 'next', tone: 'neutral', next: 'last' }] },
        {
          id: 'last',
          speaker: 'ilse',
          options: [
            { id: 'want', tone: 'question', effects: [bond(1), { setFlag: 'mq09_ilse_talked' }], next: 'want' },
            { id: 'firm', tone: 'neutral', effects: [{ setFlag: 'mq09_ilse_talked' }], next: 'firm' },
            { id: 'blame', tone: 'no', effects: [bond(-1), { setFlag: 'mq09_ilse_talked' }, { act: 'cruel' }], next: 'blame' },
          ],
        },
        {
          id: 'want',
          speaker: 'ilse',
          redirect: [{ if: SECRET, to: 'want_door' }],
          options: [{ id: 'ok', tone: 'neutral' }],
        },
        { id: 'want_door', speaker: 'ilse', options: [{ id: 'ok', tone: 'yes' }] },
        { id: 'firm', speaker: 'ilse', options: [{ id: 'ok', tone: 'neutral' }] },
        { id: 'blame', speaker: 'ilse', options: [{ id: 'ok', tone: 'neutral' }] },
        { id: 'again', speaker: 'ilse', options: [{ id: 'ok', tone: 'neutral' }] },
      ],
    },
    // ------------------------------------------------------------ mq09: the EBB console
    {
      id: 'mq09_ebb_konsol',
      start: 'start',
      nodes: [
        {
          id: 'start',
          speaker: 'player',
          options: [
            { id: 'status', tone: 'question', next: 'status' },
            { id: 'choose', tone: 'yes', next: 'choose' },
            { id: 'ilse', tone: 'yes', if: SECRET, next: 'c_ilse' },
            { id: 'leave', tone: 'neutral' },
          ],
        },
        { id: 'status', speaker: 'player', options: [{ id: 'back', tone: 'neutral', next: 'start' }] },
        {
          id: 'choose',
          speaker: 'player',
          options: [
            { id: 'flottan', tone: 'yes', if: { flag: 'side_flottan' }, next: 'c_flottan' },
            { id: 'tidvakt', tone: 'yes', if: { flag: 'side_tidvakt' }, next: 'c_tidvakt' },
            { id: 'konsortiet', tone: 'yes', if: { flag: 'side_konsortiet' }, next: 'c_konsortiet' },
            { id: 'barn', tone: 'yes', if: { flag: 'side_barn' }, next: 'c_barn' },
          ],
        },
        {
          id: 'c_flottan',
          speaker: 'player',
          options: [
            { id: 'yes', tone: 'yes', if: { flag: 'side_flottan' }, effects: ending('flottan') },
            { id: 'no', tone: 'no', next: 'start' },
          ],
        },
        {
          id: 'c_tidvakt',
          speaker: 'player',
          options: [
            { id: 'yes', tone: 'yes', if: { flag: 'side_tidvakt' }, effects: ending('tidvakt') },
            { id: 'no', tone: 'no', next: 'start' },
          ],
        },
        {
          id: 'c_konsortiet',
          speaker: 'player',
          options: [
            { id: 'yes', tone: 'yes', if: { flag: 'side_konsortiet' }, effects: ending('konsortiet') },
            { id: 'no', tone: 'no', next: 'start' },
          ],
        },
        {
          id: 'c_barn',
          speaker: 'player',
          options: [
            { id: 'yes', tone: 'yes', if: { flag: 'side_barn' }, effects: ending('barn') },
            { id: 'no', tone: 'no', next: 'start' },
          ],
        },
        {
          id: 'c_ilse',
          speaker: 'player',
          options: [
            { id: 'yes', tone: 'yes', if: SECRET, effects: ending('ilse') },
            { id: 'no', tone: 'no', next: 'start' },
          ],
        },
      ],
    },
  ],

  placements: [
    // mq03 – the crashed transport drone in the metro
    { id: 'mq03_vraket', kind: 'object', look: 'beacon', at: 'sankan_metro', dialogue: 'mq03_vraket', effects: [{ give: 'drone_core' }], if: { quest: Q3, status: 'active' } },
    { id: 'mq03_plundrare', kind: 'enemy', enemy: 'raider', count: 3, tag: 'mq03_plundrare', at: 'sankan_metro', if: { quest: Q3, stage: 20, status: 'active' } },
    { id: 'mq03_order', kind: 'note', at: 'sankan_metro', if: { quest: Q3 } },
    // mq04 – Vera's favour: a listening device on Konsortiet's mast
    {
      id: 'mq04_mast_panel',
      kind: 'object',
      look: 'sensor',
      at: 'drone_mast',
      offset: [2, 0, 1],
      if: { quest: Q4, stage: 30, status: 'active' },
      effects: [{ take: 'mq04_lyssnare' }, { setFlag: 'mq04_lyssnare_placed' }, { xp: 40 }],
    },
    // mq05 – HALCYON
    { id: 'mq05_arkiv', kind: 'object', look: 'console', at: 'halcyon_lab', dialogue: 'mq05_arkiv', repeat: true, if: { quest: Q5 } },
    { id: 'mq05_bakdorr', kind: 'object', look: 'console', at: 'halcyon_lab', dialogue: 'mq05_bakdorr', repeat: true, if: { quest: Q5 } },
    { id: 'mq05_pappas_band', kind: 'note', look: 'tape', at: 'halcyon_lab', if: { quest: Q5 }, effects: [{ setFlag: 'mq05_pappas_kod' }] },
    // mq06 – ways into Arken
    { id: 'mq06_radio', kind: 'object', look: 'radio', at: 'arken_ark', offset: [0, 0, 88], dialogue: 'mq06_radio', repeat: true, if: { quest: Q6, status: 'active' } },
    { id: 'mq06_portkonsol', kind: 'object', look: 'console', at: 'arken_pier', offset: [3, 0, -2], dialogue: 'mq06_portkonsol', repeat: true, if: { quest: Q6, status: 'active' } },
    // mq07 – Ilse inside the checkpoint, until the finale takes her down to the engine
    { id: 'mq07_ilse', kind: 'npc', npc: 'ilse', at: 'arken_checkpoint', dialogue: 'mq07_ilse', if: all({ flag: 'ark_access' }, { not: { quest: Q9 } }) },
    { id: 'mq07_kontrakt', kind: 'note', at: 'arken_checkpoint', if: { flag: 'ark_access' } },
    // mq09 – the engine
    { id: 'mq09_ilse', kind: 'npc', npc: 'ilse', at: 'abyss_lab', dialogue: 'mq09_ilse', if: { quest: Q9, stageGte: 40 } },
    { id: 'mq09_ebb_konsol', kind: 'object', look: 'console', at: 'abyss_lab', dialogue: 'mq09_ebb_konsol', repeat: true, if: { quest: Q9, status: 'active', stageGte: 40 } },
    { id: 'mq09_sista_loggen', kind: 'note', look: 'tape', at: 'abyss_lab', if: { flag: 'ebb_truth' } },
  ],

  npcs: [],

  items: [{ id: 'mq04_lyssnare', category: 'quest', weight: 0.3, value: 0, questItem: true, icon: '◉' }],

  epilogue: [],
};
