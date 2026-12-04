/**
 * Companion dialogue graphs: a recruitment intro per companion plus the
 * shared "travelling together" structure (orders, carrying, talk by
 * affinity, sending home, making up after a falling-out).
 * Text: i18n `dlg.<id>.<node>.*`.
 */
import type { DialogueDef, DialogueNode, DialogueOption } from './types';

/** Nodes every companion shares once recruited. */
function shared(id: string, extraMore: DialogueOption[] = []): DialogueNode[] {
  return [
    {
      id: 'hub',
      speaker: id,
      options: [
        { id: 'wait', tone: 'neutral', effects: [{ event: 'companion_wait' }] },
        { id: 'trade', tone: 'neutral', effects: [{ event: 'companion_trade' }] },
        { id: 'talk', tone: 'question', next: 'talk' },
        { id: 'more', tone: 'neutral', next: 'more' },
      ],
    },
    {
      id: 'more',
      speaker: id,
      options: [...extraMore, { id: 'home', tone: 'no', effects: [{ event: 'companion_home' }] }, { id: 'back', tone: 'neutral', next: 'hub' }],
    },
    {
      id: 'talk',
      speaker: id,
      redirect: [
        { if: { affinity: id, gte: 75 }, to: 'talk_hi' },
        { if: { affinity: id, gte: 25 }, to: 'talk_mid' },
        { if: { not: { affinity: id, gte: -10 } }, to: 'talk_lo' },
      ],
      options: [{ id: 'back', tone: 'neutral', next: 'hub' }],
    },
    { id: 'talk_mid', speaker: id, options: [{ id: 'back', tone: 'neutral', next: 'hub' }] },
    { id: 'talk_hi', speaker: id, options: [{ id: 'back', tone: 'neutral', next: 'hub' }] },
    { id: 'talk_lo', speaker: id, options: [{ id: 'back', tone: 'neutral', next: 'hub' }] },
    {
      id: 'waiting',
      speaker: id,
      options: [
        { id: 'follow', tone: 'yes', effects: [{ event: 'companion_follow' }] },
        { id: 'trade', tone: 'neutral', effects: [{ event: 'companion_trade' }] },
        { id: 'bye', tone: 'neutral' },
      ],
    },
    {
      id: 'home',
      speaker: id,
      options: [
        { id: 'join', tone: 'yes', effects: [{ recruit: id }] },
        { id: 'trade', tone: 'neutral', effects: [{ event: 'companion_trade' }] },
        { id: 'bye', tone: 'neutral' },
      ],
    },
    {
      id: 'left',
      speaker: id,
      options: [
        { id: 'sorry', tone: 'yes', check: { attr: 'cha', difficulty: 7, fail: 'left_no' }, effects: [{ affinity: { id, delta: 40 } }, { recruit: id }], next: 'left_ok' },
        { id: 'bye', tone: 'neutral' },
      ],
    },
    { id: 'left_ok', speaker: id, options: [{ id: 'ok', tone: 'neutral' }] },
    { id: 'left_no', speaker: id, options: [{ id: 'ok', tone: 'neutral' }] },
  ];
}

/** The start node routes by companion status; `intro` is the recruitment scene. */
function start(id: string): DialogueNode {
  return {
    id: 'start',
    speaker: id,
    redirect: [
      { if: { companion: id, is: 'waiting' }, to: 'waiting' },
      { if: { companion: id, is: 'active' }, to: 'hub' },
      { if: { companion: id, is: 'left' }, to: 'left' },
      { if: { companion: id, is: 'home' }, to: 'home' },
      { if: { not: { companion: id, is: 'recruited' } }, to: 'intro' },
    ],
    options: [{ id: 'go', tone: 'neutral', next: 'intro' }],
  };
}

// ---------------------------------------------------------------- Vera and mq04_vera
const Q4 = 'mq04_vera';
/** Price for reading the drone core outright. */
const VERA_PRICE = 250;

/** Vera's start node: while mq04 is active she talks about the drone core first. */
function veraStart(): DialogueNode {
  const base = start('vera');
  return {
    ...base,
    redirect: [
      { if: { quest: Q4, stage: 10, status: 'active' }, to: 'mq04_intro' },
      { if: { quest: Q4, stage: 20, status: 'active' }, to: 'mq04_offer' },
      { if: { quest: Q4, stage: 30, status: 'active' }, to: 'mq04_waiting' },
      { if: { quest: Q4, stage: 40, status: 'active' }, to: 'mq04_back' },
      ...(base.redirect ?? []),
    ],
  };
}

/** mq04: Vera reads the drone core – for money, for a favour or for a good enough argument. */
function veraMq04(): DialogueNode[] {
  const pay: DialogueOption = { id: 'pay', tone: 'yes', if: { caps: VERA_PRICE }, effects: [{ caps: -VERA_PRICE }], next: 'mq04_read' };
  const favour: DialogueOption = { id: 'favour', tone: 'neutral', effects: [{ give: 'mq04_lyssnare' }, { setStage: { quest: Q4, stage: 30 } }], next: 'mq04_favour' };
  return [
    {
      id: 'mq04_intro',
      speaker: 'vera',
      options: [
        { id: 'price', tone: 'question', next: 'mq04_offer' },
        { id: 'alive', tone: 'question', next: 'mq04_alive' },
      ],
    },
    { id: 'mq04_alive', speaker: 'vera', options: [{ id: 'price', tone: 'question', next: 'mq04_offer' }] },
    {
      id: 'mq04_offer',
      speaker: 'vera',
      options: [
        pay,
        favour,
        { id: 'persuade', tone: 'question', if: { not: { flag: 'mq04_persuade_failed' } }, check: { attr: 'cha', difficulty: 6, fail: 'mq04_persuade_fail' }, next: 'mq04_persuaded' },
        { id: 'later', tone: 'neutral' },
      ],
    },
    { id: 'mq04_persuaded', speaker: 'vera', effects: [{ xp: 40 }, { affinity: { id: 'vera', delta: 5 } }], options: [{ id: 'read', tone: 'yes', next: 'mq04_read' }] },
    { id: 'mq04_persuade_fail', speaker: 'vera', effects: [{ setFlag: 'mq04_persuade_failed' }], options: [pay, favour, { id: 'later', tone: 'neutral' }] },
    { id: 'mq04_favour', speaker: 'vera', options: [{ id: 'why', tone: 'question', next: 'mq04_favour_why' }, { id: 'ok', tone: 'yes' }] },
    { id: 'mq04_favour_why', speaker: 'vera', options: [{ id: 'ok', tone: 'yes' }] },
    {
      id: 'mq04_waiting',
      speaker: 'vera',
      options: [
        { id: 'pay', tone: 'yes', if: { caps: VERA_PRICE }, effects: [{ caps: -VERA_PRICE }, { take: 'mq04_lyssnare' }, { setStage: { quest: Q4, stage: 40 } }], next: 'mq04_read' },
        { id: 'other', tone: 'neutral', next: 'route' },
        { id: 'bye', tone: 'neutral' },
      ],
    },
    { id: 'mq04_back', speaker: 'vera', options: [{ id: 'read', tone: 'yes', next: 'mq04_read' }] },
    {
      id: 'mq04_read',
      speaker: 'vera',
      effects: [
        { take: 'drone_core' },
        { setFlag: 'mq04_core_read' },
        { completeObjective: { quest: Q4, objective: 'read_core' } },
        { completeObjective: { quest: Q4, objective: 'read_core_favour' } },
      ],
      options: [{ id: 'next', tone: 'neutral', next: 'mq04_read2' }],
    },
    {
      id: 'mq04_read2',
      speaker: 'vera',
      options: [
        { id: 'voice', tone: 'question', next: 'mq04_voice' },
        { id: 'next', tone: 'neutral', next: 'mq04_read3' },
      ],
    },
    { id: 'mq04_voice', speaker: 'vera', options: [{ id: 'next', tone: 'neutral', next: 'mq04_read3' }] },
    {
      id: 'mq04_read3',
      speaker: 'vera',
      options: [
        { id: 'join', tone: 'question', if: { not: { companion: 'vera', is: 'recruited' } }, next: 'route' },
        { id: 'thanks', tone: 'yes' },
      ],
    },
  ];
}

export const COMPANION_DIALOGUES: DialogueDef[] = [
  {
    id: 'rost',
    start: 'start',
    nodes: [
      start('rost'),
      {
        id: 'intro',
        speaker: 'rost',
        options: [
          { id: 'who', tone: 'question', next: 'who' },
          { id: 'pay', tone: 'yes', if: { caps: 150 }, effects: [{ caps: -150 }, { recruit: 'rost' }, { act: 'greedy' }], next: 'joined' },
          { id: 'persuade', tone: 'question', check: { attr: 'cha', difficulty: 6, fail: 'refuse' }, effects: [{ recruit: 'rost' }, { affinity: { id: 'rost', delta: 10 } }], next: 'joined' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'who',
        speaker: 'rost',
        options: [
          { id: 'raider', tone: 'question', next: 'raider' },
          { id: 'back', tone: 'neutral', next: 'intro' },
        ],
      },
      { id: 'raider', speaker: 'rost', options: [{ id: 'back', tone: 'neutral', next: 'intro' }] },
      { id: 'refuse', speaker: 'rost', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'joined', speaker: 'rost', options: [{ id: 'go', tone: 'yes' }] },
      ...shared('rost'),
    ],
  },
  {
    id: 'vera',
    start: 'start',
    nodes: [
      veraStart(),
      // Routes like a plain companion start; mq04 nodes use it for "something else".
      { ...start('vera'), id: 'route' },
      ...veraMq04(),
      {
        id: 'intro',
        speaker: 'vera',
        options: [
          { id: 'who', tone: 'question', next: 'who' },
          { id: 'ilse', tone: 'question', next: 'ilse' },
          { id: 'join', tone: 'yes', check: { attr: 'cha', difficulty: 7, fail: 'refuse' }, effects: [{ recruit: 'vera' }], next: 'joined' },
          { id: 'pay', tone: 'yes', if: { caps: 300 }, effects: [{ caps: -300 }, { recruit: 'vera' }], next: 'joined' },
        ],
      },
      { id: 'who', speaker: 'vera', options: [{ id: 'shop', tone: 'neutral', effects: [{ openTrade: 'vera' }] }, { id: 'back', tone: 'neutral', next: 'intro' }] },
      { id: 'ilse', speaker: 'vera', effects: [{ setFlag: 'vera_heard_ilse' }], options: [{ id: 'back', tone: 'neutral', next: 'intro' }] },
      { id: 'refuse', speaker: 'vera', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'joined', speaker: 'vera', options: [{ id: 'go', tone: 'yes' }] },
      ...shared('vera', [{ id: 'shop', tone: 'neutral', effects: [{ openTrade: 'vera' }] }]),
    ],
  },
  {
    id: 'orca',
    start: 'start',
    nodes: [
      start('orca'),
      {
        id: 'intro',
        speaker: 'orca',
        options: [
          { id: 'hack', tone: 'yes', check: { attr: 'tec', difficulty: 6, fail: 'refuse' }, effects: [{ recruit: 'orca' }, { act: 'hack' }], next: 'joined' },
          { id: 'core', tone: 'yes', if: { item: 'circuit_board', count: 2 }, effects: [{ take: 'circuit_board', count: 2 }, { recruit: 'orca' }, { affinity: { id: 'orca', delta: 10 } }], next: 'joined' },
          { id: 'scrap', tone: 'no', effects: [{ give: 'circuit_board', count: 2 }, { give: 'drone_scrap', count: 3 }, { setFlag: 'orca_scrapped' }], next: 'scrapped' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'refuse', speaker: 'orca', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'joined', speaker: 'orca', options: [{ id: 'go', tone: 'yes' }] },
      { id: 'scrapped', speaker: 'player', options: [{ id: 'bye', tone: 'neutral' }] },
      ...shared('orca', [{ id: 'install', tone: 'yes', if: { any: [{ item: 'orca_mod_armor' }, { item: 'orca_mod_arc' }, { item: 'orca_mod_sonar' }] }, effects: [{ event: 'companion_install' }], next: 'installed' }]),
      { id: 'installed', speaker: 'orca', options: [{ id: 'back', tone: 'neutral', next: 'hub' }] },
    ],
  },
  {
    id: 'maren',
    start: 'start',
    nodes: [
      start('maren'),
      {
        id: 'intro',
        speaker: 'maren',
        options: [
          { id: 'who', tone: 'question', next: 'who' },
          { id: 'antitox', tone: 'yes', if: { item: 'antitox' }, effects: [{ take: 'antitox' }, { recruit: 'maren' }, { affinity: { id: 'maren', delta: 15 } }, { act: 'kind' }], next: 'joined' },
          { id: 'persuade', tone: 'question', check: { attr: 'cha', difficulty: 5, fail: 'refuse' }, effects: [{ recruit: 'maren' }], next: 'joined' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'who', speaker: 'maren', options: [{ id: 'cult', tone: 'question', next: 'cult' }, { id: 'back', tone: 'neutral', next: 'intro' }] },
      { id: 'cult', speaker: 'maren', options: [{ id: 'back', tone: 'neutral', next: 'intro' }] },
      { id: 'refuse', speaker: 'maren', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'joined', speaker: 'maren', options: [{ id: 'go', tone: 'yes' }] },
      ...shared('maren'),
    ],
  },
];
