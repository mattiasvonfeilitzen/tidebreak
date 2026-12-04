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
      start('vera'),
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
      { id: 'who', speaker: 'vera', options: [{ id: 'back', tone: 'neutral', next: 'intro' }] },
      { id: 'ilse', speaker: 'vera', effects: [{ setFlag: 'vera_heard_ilse' }], options: [{ id: 'back', tone: 'neutral', next: 'intro' }] },
      { id: 'refuse', speaker: 'vera', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'joined', speaker: 'vera', options: [{ id: 'go', tone: 'yes' }] },
      ...shared('vera'),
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
          { id: 'core', tone: 'yes', if: { item: 'drone_core' }, effects: [{ take: 'drone_core' }, { recruit: 'orca' }, { affinity: { id: 'orca', delta: 10 } }], next: 'joined' },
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
