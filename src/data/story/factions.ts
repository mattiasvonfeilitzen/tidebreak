/**
 * Story content module 'factions': the four joinable faction lines
 * (fl_<faction>_1..3), their leaders, and the Rostkrok bribe quest
 * (fl_rostkrok_muta). See docs/STORY.md §3 and §7 for the contract.
 *
 * Quests 1–2 open after mq04 (Konsortiet: once inside Arken, `ark_access`).
 * Quest 3 ("åtagandet") needs `ilse_found`; completing it sets
 * `side_<faction>` + `side_chosen` and fails the other factions' quest 3.
 * Dialogue objects persist (`repeat`) and report their outcome through a
 * flag, so backing out of a choice never eats the object.
 */
import type { CompanionAction, Condition, DialogueDef, DialogueNode, DialogueOption, Effect, ItemDef, NpcDef, PlacementDef, QuestDef } from '../types';
import type { StoryModule } from './types';

const F1 = 'fl_flottan_1';
const F2 = 'fl_flottan_2';
const F3 = 'fl_flottan_3';
const T1 = 'fl_tidvakt_1';
const T2 = 'fl_tidvakt_2';
const T3 = 'fl_tidvakt_3';
const K1 = 'fl_konsortiet_1';
const K2 = 'fl_konsortiet_2';
const K3 = 'fl_konsortiet_3';
const B1 = 'fl_barn_1';
const B2 = 'fl_barn_2';
const B3 = 'fl_barn_3';
const RM = 'fl_rostkrok_muta';
const THIRDS = [F3, T3, K3, B3];

const SIGNE = 'fl_flottan_signe';
const LODIN = 'fl_tidvakt_kommendor';
const DIREKTOR = 'fl_konsortiet_direktor';
const PROFET = 'fl_barn_profet';

/** Faction quests 1–2 open once Vera has read the drone core. */
const MQ4: Condition = { quest: 'mq04_vera', status: 'completed' };
const ILSE: Condition = { flag: 'ilse_found' };
/** Quest 3 hand-out: Ilse found and nobody chosen yet. */
const OPEN3: Condition = { all: [ILSE, { not: { flag: 'side_chosen' } }] };

const at = (quest: string, stage: number): Condition => ({ quest, stage, status: 'active' });
const active = (quest: string): Condition => ({ quest, status: 'active' });
const completed = (quest: string): Condition => ({ quest, status: 'completed' });
const flagIs = (flag: string, eq: string): Condition => ({ flag, eq });
const done = (quest: string, objective: string): Effect => ({ completeObjective: { quest, objective } });
const act = (a: CompanionAction): Effect => ({ act: a });

/** Effects of the commitment (quest 3): pick a side, close the other doors. */
function commit(faction: 'flottan' | 'tidvakt' | 'konsortiet' | 'barn', own: string): Effect[] {
  return [
    { setFlag: `side_${faction}` },
    { setFlag: 'side_chosen' },
    ...THIRDS.filter((q) => q !== own).map((q): Effect => ({ failQuest: q })),
    { faction: { id: faction, delta: 30 } },
    act(`side_${faction}`),
  ];
}

// ================================================================ quests
const quests: QuestDef[] = [
  // ---------------------------------------------------------------- Fria Flottan
  {
    id: F1,
    type: 'faction',
    giver: SIGNE,
    level: 6,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'ror', kind: 'collect', target: 'fl_flottan_1_ror', at: 'drone_mast' },
          { id: 'mast', kind: 'kill', target: 'mast', count: 3, at: 'drone_mast', optional: true },
        ],
        next: 20,
      },
      { n: 20, objectives: [{ id: 'sandare', kind: 'flag', target: 'fl_flottan_1_utfall', at: 'kransjon_lighthouse' }], next: 40, branches: [{ when: flagIs('fl_flottan_1_utfall', 'oppen'), next: 30 }] },
      { n: 30, objectives: [{ id: 'forsvara', kind: 'kill', target: 'fl_flottan_1_anfall', count: 4, at: 'kransjon_lighthouse' }], next: 40 },
      { n: 40, objectives: [{ id: 'rapport', kind: 'talk', target: SIGNE, at: 'takbyn' }], next: 'done' },
    ],
    rewards: [{ xp: 300 }, { caps: 100 }, { give: 'ammo_pipe', count: 20 }, { faction: { id: 'flottan', delta: 10 } }],
  },
  {
    id: F2,
    type: 'faction',
    giver: SIGNE,
    level: 9,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'tull', kind: 'flag', target: 'fl_flottan_2_tull', at: 'sankan_camp' },
          {
            id: 'strid',
            kind: 'kill',
            target: 'fl_flottan_2_vakter',
            count: 4,
            at: 'sankan_camp',
            optional: true,
            effects: [{ give: 'fl_flottan_2_filter', count: 3 }, { setFlag: 'fl_flottan_2_tull', value: 'strid' }, act('kill_human')],
          },
        ],
        next: 20,
      },
      { n: 20, objectives: [{ id: 'leverera', kind: 'flag', target: 'fl_flottan_2_utfall', at: 'kelp_greenhouse' }], next: 30 },
      { n: 30, objectives: [{ id: 'rapport', kind: 'talk', target: SIGNE, at: 'takbyn' }], next: 'done' },
    ],
    rewards: [{ xp: 400 }, { caps: 80 }, { give: 'filter_pill', count: 4 }, { faction: { id: 'flottan', delta: 10 } }],
  },
  {
    id: F3,
    type: 'faction',
    giver: SIGNE,
    level: 14,
    stages: [
      { n: 10, objectives: [{ id: 'upprop', kind: 'flag', target: 'fl_flottan_3_upprop', at: 'kransjon_lighthouse' }], next: 20 },
      {
        n: 20,
        objectives: [
          { id: 'krokborgen', kind: 'flag', target: 'fl_flottan_3_krokborgen', at: 'rost_fortress' },
          {
            id: 'kaptenen',
            kind: 'kill',
            target: 'captain',
            count: 1,
            at: 'rost_fortress',
            optional: true,
            effects: [{ setFlag: 'kaptenen_dod' }, { setFlag: 'fl_flottan_3_krokborgen', value: 'kaptenen' }],
          },
          { id: 'styrman', kind: 'talk', target: 'fl_flottan_3_styrman', at: 'rost_fortress', optional: true },
        ],
        next: 30,
      },
      { n: 30, objectives: [{ id: 'rapport', kind: 'talk', target: SIGNE, at: 'takbyn' }], next: 'done' },
    ],
    rewards: [{ xp: 900 }, { give: 'flottan_coat' }, ...commit('flottan', F3)],
  },

  // ---------------------------------------------------------------- Tidvaktarna
  {
    id: T1,
    type: 'faction',
    giver: LODIN,
    level: 10,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'modul', kind: 'collect', target: 'fl_tidvakt_1_modul', at: 'glas_offices' },
          { id: 'vakter', kind: 'kill', target: 'fl_tidvakt_1_vakter', count: 2, at: 'glas_offices', optional: true },
        ],
        next: 20,
      },
      { n: 20, objectives: [{ id: 'rapport', kind: 'talk', target: LODIN, at: 'storm_lighthouse' }], next: 'done' },
    ],
    rewards: [{ xp: 350 }, { caps: 150 }, { give: 'ammo_cell', count: 20 }, { faction: { id: 'tidvakt', delta: 10 } }],
  },
  {
    id: T2,
    type: 'faction',
    giver: LODIN,
    level: 12,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'gard', kind: 'flag', target: 'fl_tidvakt_2_gard', at: 'rost_yard' },
          {
            id: 'krokar',
            kind: 'kill',
            target: 'fl_tidvakt_2_krokar',
            count: 4,
            at: 'rost_yard',
            optional: true,
            effects: [{ setFlag: 'fl_tidvakt_2_gard', value: 'strid' }],
          },
        ],
        next: 20,
      },
      {
        n: 20,
        objectives: [
          { id: 'fyr', kind: 'interact', target: 'fl_tidvakt_2_fyr', at: 'rost_yard' },
          { id: 'rulla', kind: 'flag', target: 'fl_tidvakt_2_rulla', at: 'rost_yard' },
        ],
        next: 30,
      },
      { n: 30, objectives: [{ id: 'rapport', kind: 'talk', target: LODIN, at: 'storm_lighthouse' }], next: 'done' },
    ],
    rewards: [{ xp: 450 }, { caps: 100 }, { give: 'w_shock_baton' }, { faction: { id: 'tidvakt', delta: 10 } }],
  },
  {
    id: T3,
    type: 'faction',
    giver: LODIN,
    level: 20,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'koder', kind: 'flag', target: 'fl_tidvakt_3_koder', at: 'storm_relay' },
          { id: 'larm', kind: 'kill', target: 'fl_tidvakt_3_larm', count: 3, at: 'storm_relay', optional: true },
        ],
        next: 20,
      },
      {
        n: 20,
        objectives: [
          { id: 'las', kind: 'flag', target: 'fl_tidvakt_3_las', at: 'abyss_lab' },
          { id: 'djupet', kind: 'goto', target: 'abyss_station', radius: 20, optional: true },
        ],
        next: 30,
      },
      { n: 30, objectives: [{ id: 'rapport', kind: 'talk', target: LODIN, at: 'storm_lighthouse' }], next: 'done' },
    ],
    rewards: [{ xp: 900 }, { give: 'w_laser_rifle' }, { give: 'ammo_cell', count: 40 }, ...commit('tidvakt', T3)],
  },

  // ---------------------------------------------------------------- Konsortiet
  {
    id: K1,
    type: 'faction',
    giver: DIREKTOR,
    level: 10,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'a', kind: 'flag', target: 'fl_konsortiet_1_a', at: 'kransjon_market' },
          { id: 'b', kind: 'flag', target: 'fl_konsortiet_1_b', at: 'sankan_pumphouse' },
          { id: 'c', kind: 'flag', target: 'fl_konsortiet_1_c', at: 'kelp_chapel' },
        ],
        next: 20,
      },
      { n: 20, objectives: [{ id: 'rapport', kind: 'talk', target: DIREKTOR, at: 'arken_checkpoint' }], next: 'done' },
    ],
    rewards: [{ xp: 350 }, { caps: 250 }, { faction: { id: 'konsortiet', delta: 15 } }],
  },
  {
    id: K2,
    type: 'faction',
    giver: DIREKTOR,
    level: 12,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'tomt', kind: 'flag', target: 'fl_konsortiet_2_utfall', at: 'glas_plaza_wreck' },
          { id: 'bodil', kind: 'talk', target: 'fl_konsortiet_2_bodil', at: 'glas_plaza_wreck', optional: true },
        ],
        next: 20,
      },
      { n: 20, objectives: [{ id: 'rapport', kind: 'talk', target: DIREKTOR, at: 'arken_checkpoint' }], next: 'done' },
    ],
    rewards: [{ xp: 450 }, { caps: 350 }, { faction: { id: 'konsortiet', delta: 15 } }],
  },
  {
    id: K3,
    type: 'faction',
    giver: DIREKTOR,
    level: 20,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'kalibrera', kind: 'flag', target: 'fl_konsortiet_3_installerad', at: 'abyss_lab' },
          { id: 'djupet', kind: 'goto', target: 'abyss_station', radius: 20, optional: true },
        ],
        next: 20,
      },
      { n: 20, objectives: [{ id: 'rapport', kind: 'talk', target: DIREKTOR, at: 'arken_checkpoint' }], next: 'done' },
    ],
    rewards: [{ xp: 900 }, { give: 'w_plasma_pistol' }, { give: 'ammo_cell', count: 30 }, ...commit('konsortiet', K3)],
  },

  // ---------------------------------------------------------------- Djupets Barn
  {
    id: B1,
    type: 'faction',
    giver: PROFET,
    level: 10,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'dop', kind: 'flag', target: 'fl_barn_1_utfall', at: 'kelp_wreck' },
          { id: 'rensa', kind: 'kill', target: 'kelpwreck', count: 3, at: 'kelp_wreck', optional: true },
        ],
        next: 20,
      },
      { n: 20, objectives: [{ id: 'rapport', kind: 'talk', target: PROFET, at: 'kelp_chapel' }], next: 'done' },
    ],
    rewards: [{ xp: 300 }, { give: 'antitox', count: 2 }, { faction: { id: 'barn', delta: 10 } }],
  },
  {
    id: B2,
    type: 'faction',
    giver: PROFET,
    level: 8,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'mast', kind: 'flag', target: 'fl_barn_2_utfall', at: 'drone_mast' },
          { id: 'dronare', kind: 'kill', target: 'mast', count: 3, at: 'drone_mast', optional: true },
        ],
        next: 20,
      },
      { n: 20, objectives: [{ id: 'rapport', kind: 'talk', target: PROFET, at: 'kelp_chapel' }], next: 'done' },
    ],
    rewards: [{ xp: 350 }, { give: 'deepbreath', count: 2 }, { faction: { id: 'barn', delta: 10 } }, { faction: { id: 'konsortiet', delta: -10 } }],
  },
  {
    id: B3,
    type: 'faction',
    giver: PROFET,
    level: 18,
    stages: [
      { n: 10, objectives: [{ id: 'laddning', kind: 'collect', target: 'fl_barn_3_laddning', at: 'rost_hull' }], next: 20 },
      { n: 20, objectives: [{ id: 'pelare', kind: 'flag', target: 'fl_barn_3_utfall', at: 'abyss_lab' }], next: 30 },
      { n: 30, objectives: [{ id: 'rapport', kind: 'talk', target: PROFET, at: 'kelp_chapel' }], next: 'done' },
    ],
    rewards: [{ xp: 900 }, { give: 'antitox', count: 3 }, { give: 'diver_hood' }, ...commit('barn', B3)],
  },

  // ---------------------------------------------------------------- Rostkrokarna
  {
    id: RM,
    type: 'side',
    giver: 'fl_rostkrok_muta_gosta',
    level: 7,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'beslut', kind: 'flag', target: 'fl_rostkrok_muta_utfall', at: 'kransjon_market' },
          { id: 'sida', kind: 'collect', target: 'fl_rostkrok_muta_sida', at: 'rost_hall', optional: true },
        ],
        next: 'done',
      },
    ],
    rewards: [{ xp: 300 }],
  },
];

// ================================================================ leader dialogues
interface LeaderSpec {
  id: string;
  faction: string;
  q: [string, string, string];
  side: string;
  /** Hand-out condition for quests 1–2. */
  gate: Condition;
  /** Report-back redirects (checked first, from the greeting and from "work"). */
  turnIn: { if: Condition; to: string }[];
  /** Extra effects when accepting quest 1, 2, 3. */
  accept?: [Effect[], Effect[], Effect[]];
  /** Still talks business at hostile standing (the Director). */
  talksWhenHostile?: boolean;
  extra: DialogueNode[];
}

/**
 * The shared shape of a faction leader's dialogue: greeting (with first
 * meeting, hostile and friendly variants), EBB (before/after `ebb_truth`,
 * after `ilse_found`), who they are, the work hand-out ladder 1→2→3 and the
 * report-back nodes in `extra`.
 */
function leader(o: LeaderSpec): DialogueDef {
  const sp = o.id;
  const [q1, q2, q3] = o.q;
  const met = `${sp}_mott`;
  const node = (id: string, options: DialogueOption[], more: Partial<DialogueNode> = {}): DialogueNode => ({ id, speaker: sp, options, ...more });
  const back = (next = 'hub'): DialogueOption => ({ id: 'tillbaka', next, tone: 'neutral' });
  const hubOpts: DialogueOption[] = [
    { id: 'ebb', next: 'ebb', tone: 'question' },
    { id: 'arbete', next: 'arbete', tone: 'neutral' },
    { id: 'om', next: 'om', tone: 'question' },
    { id: 'hej', tone: 'neutral' },
  ];
  const acc = o.accept ?? [[], [], []];
  const take = (i: 0 | 1 | 2): DialogueOption => ({ id: 'ja', next: `ja${i + 1}`, tone: 'yes', if: i === 2 ? OPEN3 : o.gate, effects: [{ startQuest: o.q[i] }, ...acc[i]] });
  const no: DialogueOption = { id: 'nej', next: 'hub', tone: 'no' };
  const hostile: Condition = { faction: o.faction, lte: -25 };
  const offer = (i: 0 | 1): DialogueNode[] => [
    node(`erbjud${i + 1}`, [take(i), { id: 'fraga', next: `detalj${i + 1}`, tone: 'question' }, no]),
    node(`detalj${i + 1}`, [take(i), no]),
    node(`ja${i + 1}`, [{ id: 'ok', tone: 'yes' }]),
    node(`pagar${i + 1}`, [{ id: 'ok', tone: 'neutral' }]),
  ];
  return {
    id: sp,
    start: 'start',
    nodes: [
      node('start', hubOpts, {
        redirect: [
          ...o.turnIn,
          { if: hostile, to: 'fientlig' },
          { if: { not: { flag: met } }, to: 'intro' },
          { if: { faction: o.faction, gte: 25 }, to: 'hub_van' },
        ],
      }),
      node('hub', hubOpts),
      node('hub_van', hubOpts),
      node('intro', hubOpts, { effects: [{ setFlag: met }] }),
      node('om', [{ id: 'mer', next: 'om2', tone: 'question' }, back()]),
      node('om2', [back()]),
      node('ebb', [{ id: 'kritik', next: 'kritik', tone: 'sarcastic' }, back()], {
        redirect: [
          { if: ILSE, to: 'ebb_ilse' },
          { if: { flag: 'ebb_truth' }, to: 'ebb_sanning' },
        ],
      }),
      node('ebb_sanning', [{ id: 'kritik', next: 'kritik', tone: 'sarcastic' }, { id: 'pappa', next: 'pappa', tone: 'question' }, back()]),
      node('ebb_ilse', [{ id: 'kritik', next: 'kritik', tone: 'sarcastic' }, { id: 'ilse', next: 'ilse', tone: 'question' }, back()]),
      node('kritik', [back()]),
      node('pappa', [back()]),
      node('ilse', [back()]),
      node('arbete', [back()], {
        redirect: [
          ...o.turnIn,
          { if: active(q3), to: 'pagar3' },
          { if: { flag: o.side }, to: 'vald' },
          { if: { flag: 'side_chosen' }, to: 'stangd' },
          { if: { all: [ILSE, { not: { quest: q3 } }] }, to: 'erbjud3' },
          { if: active(q2), to: 'pagar2' },
          { if: active(q1), to: 'pagar1' },
          { if: completed(q2), to: 'vanta3' },
          { if: { all: [completed(q1), o.gate] }, to: 'erbjud2' },
          { if: { all: [{ not: { quest: q1 } }, o.gate] }, to: 'erbjud1' },
        ],
      }),
      node('smaare', [back()], {
        redirect: [
          { if: active(q1), to: 'pagar1' },
          { if: active(q2), to: 'pagar2' },
          { if: { not: { quest: q1 } }, to: 'erbjud1' },
          { if: { all: [completed(q1), { not: { quest: q2 } }] }, to: 'erbjud2' },
        ],
      }),
      ...offer(0),
      ...offer(1),
      node('erbjud3', [
        take(2),
        { id: 'fraga', next: 'detalj3', tone: 'question' },
        { id: 'smaare', next: 'smaare', tone: 'neutral', if: { any: [{ not: completed(q1) }, { not: completed(q2) }] } },
        no,
      ]),
      node('detalj3', [take(2), no]),
      node('ja3', [{ id: 'ok', tone: 'yes' }]),
      node('pagar3', [{ id: 'ok', tone: 'neutral' }]),
      node('vanta3', [back()]),
      node('vald', [back()]),
      node('stangd', [back()]),
      node('fientlig', [
        { id: 'bot', if: { caps: 300 }, effects: [{ caps: -300 }, { faction: { id: o.faction, delta: 30 } }], next: 'forlat', tone: 'yes' },
        { id: 'tala', check: { attr: 'cha', difficulty: 7, fail: 'tala_fel' }, effects: [{ faction: { id: o.faction, delta: 30 } }], next: 'forlat', tone: 'neutral' },
        ...(o.talksWhenHostile ? [{ id: 'vidare', next: 'hub', tone: 'neutral' } as DialogueOption] : []),
        { id: 'hej', tone: 'no' },
      ]),
      node('forlat', [back('start')]),
      node('tala_fel', [{ id: 'hej', tone: 'neutral' }]),
      ...o.extra,
    ],
  };
}

/** Report-back node: one option that completes the objective (plus extra effects). */
const report = (speaker: string, id: string, quest: string, extra: Effect[] = [], redirect?: { if: Condition; to: string }[]): DialogueNode => ({
  id,
  speaker,
  options: [{ id: 'ok', tone: 'neutral', effects: [...extra, done(quest, 'rapport')] }],
  ...(redirect ? { redirect } : {}),
});
/** The commitment: say yes (completes quest 3) or not yet. */
const pledge = (speaker: string, id: string, quest: string, redirect?: { if: Condition; to: string }[]): DialogueNode => ({
  id,
  speaker,
  options: [
    { id: 'ja', tone: 'yes', next: 'edsvuren', effects: [done(quest, 'rapport')] },
    { id: 'inte_an', tone: 'no' },
  ],
  ...(redirect ? { redirect } : {}),
});
const sayOk = (speaker: string, id: string): DialogueNode => ({ id, speaker, options: [{ id: 'ok', tone: 'neutral' }] });

const leaders: DialogueDef[] = [
  leader({
    id: SIGNE,
    faction: 'flottan',
    q: [F1, F2, F3],
    side: 'side_flottan',
    gate: MQ4,
    turnIn: [
      { if: at(F1, 40), to: 'lamna1' },
      { if: at(F2, 30), to: 'lamna2' },
      { if: at(F3, 30), to: 'lamna3' },
    ],
    extra: [
      report(SIGNE, 'lamna1', F1, [], [{ if: flagIs('fl_flottan_1_utfall', 'dold'), to: 'lamna1_dold' }]),
      report(SIGNE, 'lamna1_dold', F1),
      report(SIGNE, 'lamna2', F2, [], [
        { if: flagIs('fl_flottan_2_utfall', 'salt'), to: 'lamna2_salt' },
        { if: flagIs('fl_flottan_2_utfall', 'ansluten'), to: 'lamna2_ansluten' },
      ]),
      report(SIGNE, 'lamna2_salt', F2),
      report(SIGNE, 'lamna2_ansluten', F2),
      pledge(SIGNE, 'lamna3', F3, [
        { if: flagIs('fl_flottan_3_krokborgen', 'kaptenen'), to: 'lamna3_kapten' },
        { if: flagIs('fl_flottan_3_upprop', 'skrack'), to: 'lamna3_skrack' },
      ]),
      pledge(SIGNE, 'lamna3_kapten', F3),
      pledge(SIGNE, 'lamna3_skrack', F3),
      sayOk(SIGNE, 'edsvuren'),
    ],
  }),
  leader({
    id: LODIN,
    faction: 'tidvakt',
    q: [T1, T2, T3],
    side: 'side_tidvakt',
    gate: MQ4,
    turnIn: [
      { if: at(T1, 20), to: 'lamna1' },
      { if: at(T2, 30), to: 'lamna2' },
      { if: at(T3, 30), to: 'lamna3' },
    ],
    extra: [
      report(LODIN, 'lamna1', T1, [{ take: 'fl_tidvakt_1_modul' }], [{ if: flagIs('fl_tidvakt_1_utfall', 'laga'), to: 'lamna1_laga' }]),
      report(LODIN, 'lamna1_laga', T1, [{ take: 'fl_tidvakt_1_modul' }]),
      report(LODIN, 'lamna2', T2, [], [{ if: flagIs('fl_tidvakt_2_rulla', 'falsk'), to: 'lamna2_falsk' }]),
      {
        id: 'lamna2_falsk',
        speaker: LODIN,
        options: [
          { id: 'ljug', tone: 'neutral', effects: [done(T2, 'rapport')] },
          { id: 'erkann', tone: 'yes', next: 'erkand', effects: [{ setFlag: 'fl_tidvakt_2_rulla', value: 'erkand' }, { faction: { id: 'tidvakt', delta: -5 } }, done(T2, 'rapport')] },
        ],
      },
      sayOk(LODIN, 'erkand'),
      pledge(LODIN, 'lamna3', T3, [{ if: flagIs('fl_tidvakt_3_las', 'ilse'), to: 'lamna3_ilse' }]),
      pledge(LODIN, 'lamna3_ilse', T3),
      sayOk(LODIN, 'edsvuren'),
    ],
  }),
  leader({
    id: DIREKTOR,
    faction: 'konsortiet',
    q: [K1, K2, K3],
    side: 'side_konsortiet',
    gate: { flag: 'ark_access' },
    talksWhenHostile: true,
    accept: [[], [], [{ give: 'fl_konsortiet_3_matris' }]],
    turnIn: [
      { if: at(K1, 20), to: 'lamna1' },
      { if: at(K2, 20), to: 'lamna2' },
      { if: at(K3, 20), to: 'lamna3' },
    ],
    extra: [
      report(DIREKTOR, 'lamna1', K1, [], [
        { if: { flag: 'fl_konsortiet_1_krossade', gte: 1 }, to: 'lamna1_krossad' },
        { if: { flag: 'fl_konsortiet_1_dova', gte: 1 }, to: 'lamna1_dov' },
      ]),
      report(DIREKTOR, 'lamna1_dov', K1),
      report(DIREKTOR, 'lamna1_krossad', K1, [{ faction: { id: 'konsortiet', delta: -10 } }]),
      report(DIREKTOR, 'lamna2', K2, [], [
        { if: flagIs('fl_konsortiet_2_utfall', 'sprangt'), to: 'lamna2_sprangt' },
        { if: flagIs('fl_konsortiet_2_utfall', 'takbyn'), to: 'lamna2_takbyn' },
        { if: flagIs('fl_konsortiet_2_utfall', 'varnat'), to: 'lamna2_varnat' },
      ]),
      report(DIREKTOR, 'lamna2_sprangt', K2),
      report(DIREKTOR, 'lamna2_takbyn', K2, [{ faction: { id: 'konsortiet', delta: -5 } }]),
      report(DIREKTOR, 'lamna2_varnat', K2),
      pledge(DIREKTOR, 'lamna3', K3, [{ if: flagIs('fl_konsortiet_3_installerad', 'justerad'), to: 'lamna3_justerad' }]),
      pledge(DIREKTOR, 'lamna3_justerad', K3),
      sayOk(DIREKTOR, 'edsvuren'),
    ],
  }),
  leader({
    id: PROFET,
    faction: 'barn',
    q: [B1, B2, B3],
    side: 'side_barn',
    gate: MQ4,
    turnIn: [
      { if: at(B1, 20), to: 'lamna1' },
      { if: at(B2, 20), to: 'lamna2' },
      { if: at(B3, 30), to: 'lamna3' },
    ],
    extra: [
      report(PROFET, 'lamna1', B1, [], [
        { if: flagIs('fl_barn_1_utfall', 'hem'), to: 'lamna1_hem' },
        { if: flagIs('fl_barn_1_utfall', 'sjalv'), to: 'lamna1_sjalv' },
      ]),
      report(PROFET, 'lamna1_hem', B1, [{ faction: { id: 'barn', delta: -5 } }]),
      report(PROFET, 'lamna1_sjalv', B1, [{ faction: { id: 'barn', delta: 5 } }]),
      report(PROFET, 'lamna2', B2, [], [{ if: flagIs('fl_barn_2_utfall', 'stormband'), to: 'lamna2_storm' }]),
      report(PROFET, 'lamna2_storm', B2),
      pledge(PROFET, 'lamna3', B3, [
        { if: flagIs('fl_barn_3_utfall', 'timer'), to: 'lamna3_timer' },
        { if: flagIs('fl_barn_3_utfall', 'sjalv'), to: 'lamna3_sjalv' },
      ]),
      pledge(PROFET, 'lamna3_timer', B3),
      pledge(PROFET, 'lamna3_sjalv', B3),
      sayOk(PROFET, 'edsvuren'),
    ],
  }),
];

// ================================================================ quest dialogues
/** Narrated object dialogue (speaker 'player'). */
const p = (id: string, options: DialogueOption[], more: Partial<DialogueNode> = {}): DialogueNode => ({ id, speaker: 'player', options, ...more });
const ok: DialogueOption = { id: 'ok', tone: 'neutral' };
const leave: DialogueOption = { id: 'ga', tone: 'neutral' };

/** One of Konsortiet's three listening posts (fl_konsortiet_1). */
function sensor(letter: 'a' | 'b' | 'c'): DialogueDef {
  const flag = `fl_konsortiet_1_${letter}`;
  const plant: DialogueOption = { id: 'satt', next: 'klart', tone: 'neutral', effects: [{ setFlag: flag }] };
  return {
    id: `fl_konsortiet_1_sensor_${letter}`,
    start: 'start',
    nodes: [
      p('start', [
        plant,
        { id: 'dov', next: 'dov', tone: 'neutral', check: { attr: 'tec', difficulty: 5, fail: 'fel' }, effects: [{ setFlag: flag, value: 'dov' }, { addFlag: 'fl_konsortiet_1_dova', value: 1 }, act('hack')] },
        { id: 'krossa', next: 'krossad', tone: 'sarcastic', effects: [{ setFlag: flag, value: 'krossad' }, { addFlag: 'fl_konsortiet_1_krossade', value: 1 }] },
        leave,
      ]),
      p('fel', [plant, leave]),
      p('klart', [ok]),
      p('dov', [ok]),
      p('krossad', [ok]),
    ],
  };
}

const filterOptions: DialogueOption[] = [
  {
    id: 'ansluta',
    next: 'ansluten',
    tone: 'neutral',
    check: { attr: 'cha', difficulty: 5, fail: 'ansluta_fel' },
    effects: [{ take: 'fl_flottan_2_filter', count: 3 }, { setFlag: 'fl_flottan_2_utfall', value: 'ansluten' }, { faction: { id: 'flottan', delta: 5 } }],
  },
  { id: 'gava', next: 'gava', tone: 'yes', effects: [{ take: 'fl_flottan_2_filter', count: 3 }, { setFlag: 'fl_flottan_2_utfall', value: 'gava' }, act('kind')] },
  {
    id: 'salja',
    next: 'salt',
    tone: 'sarcastic',
    effects: [{ take: 'fl_flottan_2_filter', count: 3 }, { caps: 200 }, { setFlag: 'fl_flottan_2_utfall', value: 'salt' }, { faction: { id: 'flottan', delta: -10 } }, act('greedy')],
  },
  { id: 'vanta', tone: 'neutral' },
];

const tullPay: DialogueOption = {
  id: 'betala',
  next: 'betalt',
  tone: 'neutral',
  if: { caps: 150 },
  effects: [{ caps: -150 }, { give: 'fl_flottan_2_filter', count: 3 }, { setFlag: 'fl_flottan_2_tull', value: 'betalt' }, act('bribe')],
};
const tullCrate: DialogueOption = { id: 'lada', next: 'lada', tone: 'neutral', effects: [{ give: 'fl_flottan_2_filter', count: 2 }, { setFlag: 'fl_flottan_2_tull', value: 'lada' }] };

const styrmanPeace: Effect[] = [{ setFlag: 'fl_flottan_3_krokborgen', value: 'fred' }, { faction: { id: 'rostkrok', delta: 40 } }, done(F3, 'styrman')];

const jonnaTake: DialogueOption = { id: 'ta', next: 'taget', tone: 'no', effects: [{ give: 'fl_tidvakt_1_modul' }, { setFlag: 'fl_tidvakt_1_utfall', value: 'taget' }, act('cruel')] };

const holgerFight: DialogueOption = { id: 'strid', tone: 'no', effects: [{ setFlag: 'fl_tidvakt_2_strid' }] };

const lasInstall: DialogueOption = { id: 'las', next: 'last', tone: 'neutral', effects: [{ setFlag: 'fl_tidvakt_3_las', value: 'kommendor' }] };

const bodilTakbyn: DialogueOption = { id: 'takbyn', next: 'takbyn', tone: 'yes', effects: [{ setFlag: 'fl_konsortiet_2_utfall', value: 'takbyn' }, { faction: { id: 'flottan', delta: 5 } }, act('help'), done(K2, 'bodil')] };

const matrisInstall: DialogueOption = {
  id: 'installera',
  next: 'klart',
  tone: 'neutral',
  if: { item: 'fl_konsortiet_3_matris' },
  effects: [{ take: 'fl_konsortiet_3_matris' }, { setFlag: 'fl_konsortiet_3_installerad', value: 'enligt' }],
};

const tuvaHold: DialogueOption = { id: 'hall', next: 'dopt', tone: 'neutral', effects: [{ setFlag: 'fl_barn_1_utfall', value: 'dopt' }, { faction: { id: 'barn', delta: 5 } }] };
const tuvaSelf: DialogueOption = { id: 'sjalv', next: 'sjalv', tone: 'yes', effects: [{ toxin: 20 }, { setFlag: 'fl_barn_1_utfall', value: 'sjalv' }, act('help')] };

const mastSilence: DialogueOption = { id: 'tyst', next: 'tyst', tone: 'neutral', effects: [{ setFlag: 'fl_barn_2_utfall', value: 'tyst' }] };

const pelareOffer: DialogueOption = { id: 'offer', next: 'offer', tone: 'neutral', if: { item: 'fl_barn_3_laddning' }, effects: [{ take: 'fl_barn_3_laddning' }, { setFlag: 'fl_barn_3_utfall', value: 'offer' }, act('cruel')] };
const pelareSelf: DialogueOption = { id: 'sjalv', next: 'sjalv', tone: 'yes', if: { item: 'fl_barn_3_laddning' }, effects: [{ take: 'fl_barn_3_laddning' }, { setFlag: 'fl_barn_3_utfall', value: 'sjalv' }] };

const gostaPay: DialogueOption = {
  id: 'betala',
  next: 'betalt',
  tone: 'neutral',
  if: { caps: 500 },
  effects: [{ startQuest: RM }, { caps: -500 }, { setFlag: 'fl_rostkrok_muta_utfall', value: 'muta' }, { faction: { id: 'rostkrok', delta: 60 } }, { faction: { id: 'flottan', delta: -10 } }, act('bribe')],
};

const questDialogues: DialogueDef[] = [
  // ---- fl_flottan_1: the transmitter in the eastern lighthouse
  {
    id: 'fl_flottan_1_sandare',
    start: 'start',
    nodes: [
      p('start', [
        { id: 'oppen', next: 'oppen', tone: 'yes', effects: [{ take: 'fl_flottan_1_ror' }, { setFlag: 'fl_flottan_1_utfall', value: 'oppen' }] },
        { id: 'dold', next: 'dold', tone: 'neutral', check: { attr: 'tec', difficulty: 5, fail: 'gnistor' }, effects: [{ take: 'fl_flottan_1_ror' }, { setFlag: 'fl_flottan_1_utfall', value: 'dold' }, act('hack')] },
        leave,
      ]),
      p('oppen', [ok]),
      p('dold', [ok]),
      p('gnistor', [ok], { effects: [{ take: 'fl_flottan_1_ror' }, { setFlag: 'fl_flottan_1_utfall', value: 'oppen' }] }),
    ],
  },
  // ---- fl_flottan_2: the toll radio on the boom outside Sänkan's camp
  {
    id: 'fl_flottan_2_tullradio',
    start: 'start',
    nodes: [
      p('start', [tullPay, tullCrate, { id: 'bluff', next: 'bluff_ok', tone: 'sarcastic', check: { attr: 'cha', difficulty: 6, fail: 'bluff_fel' }, effects: [{ give: 'fl_flottan_2_filter', count: 3 }, { setFlag: 'fl_flottan_2_tull', value: 'bluff' }] }, { id: 'ga', tone: 'no' }]),
      p('bluff_fel', [tullPay, tullCrate, { id: 'ga', tone: 'no' }]),
      p('betalt', [ok]),
      p('lada', [ok]),
      p('bluff_ok', [ok]),
    ],
  },
  // ---- fl_flottan_2: Rut Hägg, the grower in Kelpskogen's greenhouse
  {
    id: 'fl_flottan_2_rut',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'fl_flottan_2_rut',
        redirect: [
          { if: at(F2, 20), to: 'leverans' },
          { if: { flag: 'fl_flottan_2_utfall' }, to: 'efter' },
        ],
        options: [
          { id: 'vem', next: 'vem', tone: 'question' },
          { id: 'hej', tone: 'neutral' },
        ],
      },
      { id: 'vem', speaker: 'fl_flottan_2_rut', options: [{ id: 'hej', tone: 'neutral' }] },
      { id: 'leverans', speaker: 'fl_flottan_2_rut', redirect: [{ if: flagIs('fl_flottan_2_tull', 'lada'), to: 'leverans_tva' }], options: filterOptions },
      { id: 'leverans_tva', speaker: 'fl_flottan_2_rut', options: filterOptions },
      { id: 'ansluta_fel', speaker: 'fl_flottan_2_rut', effects: [{ take: 'fl_flottan_2_filter', count: 3 }, { setFlag: 'fl_flottan_2_utfall', value: 'gava' }], options: [ok] },
      { id: 'ansluten', speaker: 'fl_flottan_2_rut', options: [ok] },
      { id: 'gava', speaker: 'fl_flottan_2_rut', options: [ok] },
      { id: 'salt', speaker: 'fl_flottan_2_rut', options: [ok] },
      { id: 'efter', speaker: 'fl_flottan_2_rut', options: [{ id: 'hej', tone: 'neutral' }] },
    ],
  },
  // ---- fl_flottan_3: the call to arms
  {
    id: 'fl_flottan_3_sandare',
    start: 'start',
    nodes: [
      p('start', [
        { id: 'sanning', next: 'sanning', tone: 'neutral', effects: [{ setFlag: 'fl_flottan_3_upprop', value: 'sanning' }] },
        { id: 'skrack', next: 'skrack', tone: 'sarcastic', effects: [{ setFlag: 'fl_flottan_3_upprop', value: 'skrack' }, act('cruel')] },
        { id: 'tal', next: 'tal', tone: 'yes', check: { attr: 'cha', difficulty: 7, fail: 'tal_fel' }, effects: [{ setFlag: 'fl_flottan_3_upprop', value: 'tal' }, { faction: { id: 'flottan', delta: 5 } }] },
        leave,
      ]),
      p('sanning', [ok]),
      p('skrack', [ok]),
      p('tal', [ok]),
      p('tal_fel', [ok], { effects: [{ setFlag: 'fl_flottan_3_upprop', value: 'sanning' }] }),
    ],
  },
  // ---- fl_flottan_3: the Rostkrok first mate under a white rag
  {
    id: 'fl_flottan_3_styrman',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'fl_flottan_3_styrman',
        redirect: [{ if: { flag: 'fl_flottan_3_krokborgen' }, to: 'efter' }],
        options: [
          { id: 'amnesti', next: 'fred', tone: 'neutral', check: { attr: 'cha', difficulty: 6, fail: 'amnesti_fel' }, effects: styrmanPeace },
          { id: 'dod', next: 'fred', tone: 'neutral', if: { flag: 'kaptenen_dod' }, effects: styrmanPeace },
          { id: 'splittrat', next: 'fred', tone: 'sarcastic', if: { flag: 'rostkrok_splittrade' }, effects: styrmanPeace },
          { id: 'hot', next: 'hot', tone: 'no' },
        ],
      },
      { id: 'amnesti_fel', speaker: 'fl_flottan_3_styrman', options: [{ id: 'ok', tone: 'neutral' }] },
      { id: 'fred', speaker: 'fl_flottan_3_styrman', options: [ok] },
      { id: 'hot', speaker: 'fl_flottan_3_styrman', options: [ok] },
      { id: 'efter', speaker: 'fl_flottan_3_styrman', options: [{ id: 'hej', tone: 'neutral' }] },
    ],
  },
  // ---- fl_tidvakt_1: Jonna and the purifier
  {
    id: 'fl_tidvakt_1_jonna',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'fl_tidvakt_1_jonna',
        redirect: [
          { if: at(T1, 10), to: 'fraga' },
          { if: flagIs('fl_tidvakt_1_utfall', 'stulet'), to: 'stulet' },
          { if: { flag: 'fl_tidvakt_1_utfall' }, to: 'efter' },
        ],
        options: [{ id: 'hej', tone: 'neutral' }],
      },
      {
        id: 'fraga',
        speaker: 'fl_tidvakt_1_jonna',
        options: [
          jonnaTake,
          {
            id: 'byte',
            next: 'byte',
            tone: 'yes',
            if: { item: 'car_battery' },
            effects: [{ take: 'car_battery' }, { give: 'fl_tidvakt_1_modul' }, { setFlag: 'fl_tidvakt_1_utfall', value: 'byte' }, act('kind')],
          },
          {
            id: 'laga',
            next: 'laga',
            tone: 'yes',
            check: { attr: 'tec', difficulty: 6, fail: 'laga_fel' },
            effects: [{ give: 'fl_tidvakt_1_modul' }, { setFlag: 'fl_tidvakt_1_utfall', value: 'laga' }, act('help')],
          },
          { id: 'ga', tone: 'neutral' },
        ],
      },
      { id: 'laga_fel', speaker: 'fl_tidvakt_1_jonna', options: [jonnaTake, { id: 'ga', tone: 'neutral' }] },
      { id: 'taget', speaker: 'fl_tidvakt_1_jonna', options: [ok] },
      { id: 'byte', speaker: 'fl_tidvakt_1_jonna', options: [ok] },
      { id: 'laga', speaker: 'fl_tidvakt_1_jonna', options: [ok] },
      { id: 'stulet', speaker: 'fl_tidvakt_1_jonna', options: [{ id: 'hej', tone: 'neutral' }] },
      { id: 'efter', speaker: 'fl_tidvakt_1_jonna', options: [{ id: 'hej', tone: 'neutral' }] },
    ],
  },
  // ---- fl_tidvakt_2: Holger Rask, boss of the container yard
  {
    id: 'fl_tidvakt_2_holger',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'fl_tidvakt_2_holger',
        options: [
          { id: 'muta', next: 'muta', tone: 'neutral', if: { caps: 200 }, effects: [{ caps: -200 }, { setFlag: 'fl_tidvakt_2_gard', value: 'muta' }, act('bribe')] },
          { id: 'hota', next: 'hota', tone: 'no', check: { attr: 'str', difficulty: 6, fail: 'fel' }, effects: [{ setFlag: 'fl_tidvakt_2_gard', value: 'hot' }] },
          { id: 'overtala', next: 'prat', tone: 'neutral', check: { attr: 'cha', difficulty: 6, fail: 'fel' }, effects: [{ setFlag: 'fl_tidvakt_2_gard', value: 'prat' }] },
          holgerFight,
        ],
      },
      { id: 'fel', speaker: 'fl_tidvakt_2_holger', options: [holgerFight] },
      { id: 'muta', speaker: 'fl_tidvakt_2_holger', options: [ok] },
      { id: 'hota', speaker: 'fl_tidvakt_2_holger', options: [ok] },
      { id: 'prat', speaker: 'fl_tidvakt_2_holger', options: [ok] },
    ],
  },
  // ---- fl_tidvakt_2: the residents' roll
  {
    id: 'fl_tidvakt_2_rulla',
    start: 'start',
    nodes: [
      p('start', [
        { id: 'sann', next: 'sann', tone: 'neutral', effects: [{ setFlag: 'fl_tidvakt_2_rulla', value: 'sann' }] },
        { id: 'falsk', next: 'falsk', tone: 'sarcastic', effects: [{ setFlag: 'fl_tidvakt_2_rulla', value: 'falsk' }, act('kind')] },
        leave,
      ]),
      p('sann', [ok]),
      p('falsk', [ok]),
    ],
  },
  // ---- fl_tidvakt_3: the storm relay
  {
    id: 'fl_tidvakt_3_rele',
    start: 'start',
    nodes: [
      p('start', [
        { id: 'kopiera', next: 'kopierat', tone: 'neutral', check: { attr: 'tec', difficulty: 7, fail: 'larm' }, effects: [{ setFlag: 'fl_tidvakt_3_koder', value: 'tyst' }, act('hack')] },
        { id: 'riva', next: 'rivet', tone: 'no', effects: [{ setFlag: 'fl_tidvakt_3_koder', value: 'riven' }, { setFlag: 'fl_tidvakt_3_larm' }] },
        leave,
      ]),
      p('larm', [ok], { effects: [{ setFlag: 'fl_tidvakt_3_koder', value: 'riven' }, { setFlag: 'fl_tidvakt_3_larm' }] }),
      p('kopierat', [ok]),
      p('rivet', [ok]),
    ],
  },
  // ---- fl_tidvakt_3: the lock on EBB
  {
    id: 'fl_tidvakt_3_lasning',
    start: 'start',
    nodes: [
      p('start', [
        lasInstall,
        { id: 'bakdorr', next: 'bakdorr', tone: 'sarcastic', check: { attr: 'tec', difficulty: 7, fail: 'bakdorr_fel' }, effects: [{ setFlag: 'fl_tidvakt_3_las', value: 'bakdorr' }, act('hack')] },
        { id: 'ilse', next: 'ilse', tone: 'yes', effects: [{ setFlag: 'fl_tidvakt_3_las', value: 'ilse' }] },
        leave,
      ]),
      p('bakdorr_fel', [lasInstall, leave]),
      p('last', [ok]),
      p('bakdorr', [ok]),
      p('ilse', [ok]),
    ],
  },
  // ---- fl_konsortiet_1: three listening posts
  sensor('a'),
  sensor('b'),
  sensor('c'),
  // ---- fl_konsortiet_2: Bodil Strand and the squatters in the police boat
  {
    id: 'fl_konsortiet_2_bodil',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'fl_konsortiet_2_bodil',
        redirect: [{ if: at(K2, 10), to: 'fraga' }],
        options: [
          { id: 'vem', next: 'vem', tone: 'question' },
          { id: 'hej', tone: 'neutral' },
        ],
      },
      { id: 'vem', speaker: 'fl_konsortiet_2_bodil', options: [{ id: 'hej', tone: 'neutral' }] },
      {
        id: 'fraga',
        speaker: 'fl_konsortiet_2_bodil',
        options: [
          {
            id: 'kuponger',
            next: 'kuponger',
            tone: 'neutral',
            check: { attr: 'cha', difficulty: 6, fail: 'kupong_fel' },
            effects: [{ setFlag: 'fl_konsortiet_2_utfall', value: 'flyttat' }, done(K2, 'bodil')],
          },
          bodilTakbyn,
          { id: 'sanning', next: 'sanning', tone: 'question' },
          { id: 'ga', tone: 'neutral' },
        ],
      },
      { id: 'sanning', speaker: 'fl_konsortiet_2_bodil', options: [bodilTakbyn, { id: 'ga', tone: 'neutral' }] },
      { id: 'kupong_fel', speaker: 'fl_konsortiet_2_bodil', options: [bodilTakbyn, { id: 'ga', tone: 'neutral' }] },
      { id: 'kuponger', speaker: 'fl_konsortiet_2_bodil', options: [ok] },
      { id: 'takbyn', speaker: 'fl_konsortiet_2_bodil', options: [ok] },
    ],
  },
  // ---- fl_konsortiet_2: the charge Konsortiet's drone left on the police boat
  {
    id: 'fl_konsortiet_2_laddning',
    start: 'start',
    nodes: [
      p('start', [
        { id: 'sprang', next: 'sprangt', tone: 'no', effects: [{ setFlag: 'fl_konsortiet_2_utfall', value: 'sprangt' }, act('kill_innocent'), act('cruel')] },
        { id: 'varna', next: 'varnat', tone: 'neutral', effects: [{ setFlag: 'fl_konsortiet_2_utfall', value: 'varnat' }] },
        leave,
      ]),
      p('sprangt', [ok]),
      p('varnat', [ok]),
    ],
  },
  // ---- fl_konsortiet_3: EBB's calibration port
  {
    id: 'fl_konsortiet_3_uttag',
    start: 'start',
    nodes: [
      p('start', [
        matrisInstall,
        {
          id: 'justera',
          next: 'justerad',
          tone: 'yes',
          if: { item: 'fl_konsortiet_3_matris' },
          check: { attr: 'tec', difficulty: 8, fail: 'justera_fel' },
          effects: [{ take: 'fl_konsortiet_3_matris' }, { setFlag: 'fl_konsortiet_3_installerad', value: 'justerad' }, act('help')],
        },
        leave,
      ]),
      p('justera_fel', [matrisInstall, leave]),
      p('klart', [ok]),
      p('justerad', [ok]),
    ],
  },
  // ---- fl_barn_1: Tuva, the novice at the school boat
  {
    id: 'fl_barn_1_tuva',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'fl_barn_1_tuva',
        redirect: [{ if: { flag: 'fl_barn_1_utfall' }, to: 'efter' }],
        options: [
          tuvaHold,
          { id: 'hem', next: 'hem', tone: 'no', check: { attr: 'cha', difficulty: 5, fail: 'hem_fel' }, effects: [{ setFlag: 'fl_barn_1_utfall', value: 'hem' }, { faction: { id: 'barn', delta: -10 } }, act('kind')] },
          tuvaSelf,
          { id: 'varfor', next: 'varfor', tone: 'question' },
        ],
      },
      { id: 'varfor', speaker: 'fl_barn_1_tuva', options: [tuvaHold, tuvaSelf, { id: 'hem', next: 'hem', tone: 'no', check: { attr: 'cha', difficulty: 5, fail: 'hem_fel' }, effects: [{ setFlag: 'fl_barn_1_utfall', value: 'hem' }, { faction: { id: 'barn', delta: -10 } }, act('kind')] }] },
      { id: 'hem_fel', speaker: 'fl_barn_1_tuva', options: [tuvaHold, tuvaSelf] },
      { id: 'dopt', speaker: 'fl_barn_1_tuva', options: [ok] },
      { id: 'hem', speaker: 'fl_barn_1_tuva', options: [ok] },
      { id: 'sjalv', speaker: 'fl_barn_1_tuva', options: [ok] },
      { id: 'efter', speaker: 'fl_barn_1_tuva', options: [{ id: 'hej', tone: 'neutral' }] },
    ],
  },
  // ---- fl_barn_2: Konsortiet's relay mast
  {
    id: 'fl_barn_2_mast',
    start: 'start',
    nodes: [
      p('start', [mastSilence, { id: 'stormband', next: 'stormband', tone: 'yes', check: { attr: 'tec', difficulty: 6, fail: 'fel' }, effects: [{ setFlag: 'fl_barn_2_utfall', value: 'stormband' }, act('hack')] }, leave]),
      p('fel', [mastSilence, leave]),
      p('tyst', [ok]),
      p('stormband', [ok]),
    ],
  },
  // ---- fl_barn_3: the pressure pillars under EBB
  {
    id: 'fl_barn_3_pelare',
    start: 'start',
    nodes: [
      p('start', [
        pelareOffer,
        {
          id: 'timer',
          next: 'timer',
          tone: 'yes',
          if: { item: 'fl_barn_3_laddning' },
          check: { attr: 'tec', difficulty: 6, fail: 'timer_fel' },
          effects: [{ take: 'fl_barn_3_laddning' }, { setFlag: 'fl_barn_3_utfall', value: 'timer' }, act('help')],
        },
        pelareSelf,
        leave,
      ]),
      p('timer_fel', [pelareOffer, pelareSelf, leave]),
      p('offer', [ok]),
      p('timer', [ok]),
      p('sjalv', [ok]),
    ],
  },
  // ---- fl_rostkrok_muta: Gösta Tull, middleman at the floating market
  {
    id: 'fl_rostkrok_muta_gosta',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'fl_rostkrok_muta_gosta',
        redirect: [
          { if: { flag: 'fl_rostkrok_muta_utfall' }, to: 'efter' },
          { if: { all: [active(RM), { item: 'fl_rostkrok_muta_sida' }] }, to: 'sida' },
          { if: active(RM), to: 'pagar' },
        ],
        options: [
          { id: 'krokar', next: 'krokar', tone: 'question' },
          { id: 'handel', next: 'handel', tone: 'neutral' },
          { id: 'hej', tone: 'neutral' },
        ],
      },
      {
        id: 'krokar',
        speaker: 'fl_rostkrok_muta_gosta',
        options: [
          { id: 'muta', next: 'muta', tone: 'question' },
          { id: 'annat', next: 'annat', tone: 'question' },
          { id: 'tillbaka', next: 'start', tone: 'neutral' },
        ],
      },
      { id: 'muta', speaker: 'fl_rostkrok_muta_gosta', options: [gostaPay, { id: 'senare', tone: 'neutral', effects: [{ startQuest: RM }] }, { id: 'tillbaka', next: 'krokar', tone: 'neutral' }] },
      {
        id: 'annat',
        speaker: 'fl_rostkrok_muta_gosta',
        options: [
          { id: 'ja', next: 'annat_ja', tone: 'yes', effects: [{ startQuest: RM }] },
          { id: 'tillbaka', next: 'krokar', tone: 'neutral' },
        ],
      },
      { id: 'annat_ja', speaker: 'fl_rostkrok_muta_gosta', options: [ok] },
      { id: 'pagar', speaker: 'fl_rostkrok_muta_gosta', options: [gostaPay, { id: 'handel', next: 'handel', tone: 'neutral' }, { id: 'hej', tone: 'neutral' }] },
      {
        id: 'sida',
        speaker: 'fl_rostkrok_muta_gosta',
        options: [
          {
            id: 'sprid',
            next: 'splittrat',
            tone: 'neutral',
            effects: [{ take: 'fl_rostkrok_muta_sida' }, { setFlag: 'fl_rostkrok_muta_utfall', value: 'splittrat' }, { setFlag: 'rostkrok_splittrade' }, { faction: { id: 'rostkrok', delta: 35 } }],
          },
          {
            id: 'salj',
            next: 'lojal',
            tone: 'sarcastic',
            effects: [{ take: 'fl_rostkrok_muta_sida' }, { caps: 150 }, { setFlag: 'fl_rostkrok_muta_utfall', value: 'lojal' }, { faction: { id: 'rostkrok', delta: 50 } }, act('cruel'), act('greedy')],
          },
          { id: 'senare', tone: 'neutral' },
        ],
      },
      { id: 'betalt', speaker: 'fl_rostkrok_muta_gosta', options: [ok] },
      { id: 'splittrat', speaker: 'fl_rostkrok_muta_gosta', options: [ok] },
      { id: 'lojal', speaker: 'fl_rostkrok_muta_gosta', options: [ok] },
      { id: 'efter', speaker: 'fl_rostkrok_muta_gosta', options: [{ id: 'handel', next: 'handel', tone: 'neutral' }, { id: 'hej', tone: 'neutral' }] },
      { id: 'handel', speaker: 'fl_rostkrok_muta_gosta', redirect: [{ if: at(B3, 10), to: 'laddning' }], options: [{ id: 'tillbaka', next: 'start', tone: 'neutral' }] },
      {
        id: 'laddning',
        speaker: 'fl_rostkrok_muta_gosta',
        options: [
          { id: 'kop', next: 'kopt', tone: 'yes', if: { caps: 300 }, effects: [{ caps: -300 }, { give: 'fl_barn_3_laddning' }] },
          { id: 'tillbaka', next: 'start', tone: 'neutral' },
        ],
      },
      { id: 'kopt', speaker: 'fl_rostkrok_muta_gosta', options: [ok] },
    ],
  },
];

// ================================================================ NPCs
const npcs: NpcDef[] = [
  { id: SIGNE, faction: 'flottan', model: { body: 'f', skin: 2, hair: 1, hairColor: 1, outfit: 'flottan', height: 0.97 }, dialogue: SIGNE, essential: true },
  { id: LODIN, faction: 'tidvakt', model: { body: 'f', skin: 0, hair: 0, hairColor: 4, outfit: 'tidewatch', height: 1.06 }, dialogue: LODIN, essential: true },
  { id: DIREKTOR, faction: 'konsortiet', model: { body: 'm', skin: 1, hair: 1, hairColor: 4, outfit: 'consortium', height: 1.03 }, dialogue: DIREKTOR, essential: true },
  { id: PROFET, faction: 'barn', model: { body: 'f', skin: 3, hair: 3, hairColor: 0, outfit: 'deepchild', height: 1.08 }, dialogue: PROFET, essential: true },
  { id: 'fl_flottan_2_rut', faction: 'flottan', model: { body: 'f', skin: 4, hair: 2, hairColor: 4, outfit: 'farmer', height: 0.95 }, dialogue: 'fl_flottan_2_rut' },
  { id: 'fl_flottan_3_styrman', faction: 'rostkrok', model: { body: 'f', skin: 1, hair: 0, hairColor: 2, outfit: 'raider', height: 1.04 }, dialogue: 'fl_flottan_3_styrman', essential: true },
  { id: 'fl_tidvakt_1_jonna', faction: 'flottan', model: { body: 'f', skin: 2, hair: 2, hairColor: 1, outfit: 'fisher', height: 0.96 }, dialogue: 'fl_tidvakt_1_jonna' },
  { id: 'fl_tidvakt_2_holger', faction: 'rostkrok', model: { body: 'm', skin: 0, hair: 0, hairColor: 0, outfit: 'brute', height: 1.12 }, dialogue: 'fl_tidvakt_2_holger', essential: true },
  { id: 'fl_konsortiet_2_bodil', faction: 'flottan', model: { body: 'f', skin: 0, hair: 3, hairColor: 2, outfit: 'fisher', height: 0.98 }, dialogue: 'fl_konsortiet_2_bodil' },
  { id: 'fl_barn_1_tuva', faction: 'barn', model: { body: 'f', skin: 1, hair: 1, hairColor: 3, outfit: 'deepchild', height: 0.86 }, dialogue: 'fl_barn_1_tuva', essential: true },
  { id: 'fl_rostkrok_muta_gosta', faction: 'rostkrok', model: { body: 'm', skin: 3, hair: 2, hairColor: 3, outfit: 'broker', height: 0.99 }, dialogue: 'fl_rostkrok_muta_gosta', essential: true },
];

// ================================================================ items
const qi = (id: string, icon: string, weight = 0.5): ItemDef => ({ id, category: 'quest', weight, value: 0, questItem: true, icon });
const items: ItemDef[] = [
  qi('fl_flottan_1_ror', '⌁', 0.4),
  qi('fl_flottan_2_filter', '▣', 2),
  qi('fl_tidvakt_1_modul', '◈', 1),
  qi('fl_konsortiet_3_matris', '⬡', 1.5),
  qi('fl_barn_3_laddning', '✹', 4),
  qi('fl_rostkrok_muta_sida', '✉', 0.1),
];

// ================================================================ placements
const placements: PlacementDef[] = [
  // Leaders
  { id: SIGNE, kind: 'npc', npc: SIGNE, at: 'takbyn', offset: [5, 0, -4] },
  { id: LODIN, kind: 'npc', npc: LODIN, at: 'storm_lighthouse', offset: [3, 0, 3] },
  { id: DIREKTOR, kind: 'npc', npc: DIREKTOR, at: 'arken_checkpoint', if: { flag: 'ark_access' } },
  { id: PROFET, kind: 'npc', npc: PROFET, at: 'kelp_chapel', offset: [0, 0, 5] },

  // fl_flottan_1
  { id: 'fl_flottan_1_ror_mast', kind: 'item', item: 'fl_flottan_1_ror', at: 'drone_mast', offset: [2, 0, 1], if: at(F1, 10) },
  { id: 'fl_flottan_1_ror_farja', kind: 'item', item: 'fl_flottan_1_ror', at: 'ferry_wreck', offset: [0, 0, 2], if: at(F1, 10) },
  { id: 'fl_flottan_1_sandare', kind: 'object', look: 'radio', at: 'kransjon_lighthouse', offset: [2, 0, 0], dialogue: 'fl_flottan_1_sandare', repeat: true, if: at(F1, 20) },
  { id: 'fl_flottan_1_anfall', kind: 'enemy', enemy: 'raider', count: 4, tag: 'fl_flottan_1_anfall', level: 6, at: 'kransjon_lighthouse', offset: [18, 0, 12], if: at(F1, 30) },

  // fl_flottan_2
  { id: 'fl_flottan_2_tullradio', kind: 'object', look: 'radio', at: 'sankan_camp', offset: [22, 0, -6], dialogue: 'fl_flottan_2_tullradio', repeat: true, if: { all: [at(F2, 10), { not: { flag: 'fl_flottan_2_tull' } }] } },
  { id: 'fl_flottan_2_vakter', kind: 'enemy', enemy: 'raider', count: 3, tag: 'fl_flottan_2_vakter', at: 'sankan_camp', offset: [14, 0, -4], if: { all: [at(F2, 10), { not: { flag: 'fl_flottan_2_tull' } }] } },
  { id: 'fl_flottan_2_vakter_tung', kind: 'enemy', enemy: 'raider_brute', count: 1, tag: 'fl_flottan_2_vakter', at: 'sankan_camp', offset: [12, 0, -8], if: { all: [at(F2, 10), { not: { flag: 'fl_flottan_2_tull' } }] } },
  { id: 'fl_flottan_2_rut', kind: 'npc', npc: 'fl_flottan_2_rut', at: 'kelp_greenhouse', offset: [2, 0, 2] },

  // fl_flottan_3
  { id: 'fl_flottan_3_sandare', kind: 'object', look: 'radio', at: 'kransjon_lighthouse', offset: [-2, 0, 1], dialogue: 'fl_flottan_3_sandare', repeat: true, if: at(F3, 10) },
  { id: 'fl_flottan_3_styrman', kind: 'npc', npc: 'fl_flottan_3_styrman', at: 'rost_fortress', offset: [-12, 0, -12], if: at(F3, 20) },

  // fl_tidvakt_1
  { id: 'fl_tidvakt_1_jonna', kind: 'npc', npc: 'fl_tidvakt_1_jonna', at: 'glas_offices' },
  { id: 'fl_tidvakt_1_renare', kind: 'object', look: 'console', at: 'glas_offices', offset: [2, 0, 0], if: at(T1, 10), effects: [{ give: 'fl_tidvakt_1_modul' }, { setFlag: 'fl_tidvakt_1_utfall', value: 'stulet' }, act('steal')] },
  { id: 'fl_tidvakt_1_vakter', kind: 'enemy', enemy: 'consortium_guard', count: 2, tag: 'fl_tidvakt_1_vakter', at: 'glas_offices', if: at(T1, 10) },

  // fl_tidvakt_2
  { id: 'fl_tidvakt_2_holger', kind: 'npc', npc: 'fl_tidvakt_2_holger', at: 'rost_yard', offset: [-6, 0, 4], if: { all: [at(T2, 10), { not: { flag: 'fl_tidvakt_2_gard' } }] } },
  { id: 'fl_tidvakt_2_krokar', kind: 'enemy', enemy: 'raider', count: 3, tag: 'fl_tidvakt_2_krokar', at: 'rost_yard', offset: [8, 0, -6], if: { all: [at(T2, 10), { not: { flag: 'fl_tidvakt_2_gard' } }] } },
  { id: 'fl_tidvakt_2_krokar_tung', kind: 'enemy', enemy: 'raider_brute', count: 1, tag: 'fl_tidvakt_2_krokar', at: 'rost_yard', offset: [10, 0, -2], if: { all: [at(T2, 10), { not: { flag: 'fl_tidvakt_2_gard' } }] } },
  { id: 'fl_tidvakt_2_fyr', kind: 'object', look: 'beacon', at: 'rost_yard', offset: [0, 0, 6], if: at(T2, 20) },
  { id: 'fl_tidvakt_2_rulla', kind: 'object', look: 'board', at: 'rost_yard', offset: [-4, 0, 6], dialogue: 'fl_tidvakt_2_rulla', repeat: true, if: { all: [at(T2, 20), { not: { flag: 'fl_tidvakt_2_rulla' } }] } },

  // fl_tidvakt_3
  { id: 'fl_tidvakt_3_rele', kind: 'object', look: 'console', at: 'storm_relay', offset: [2, 0, 2], dialogue: 'fl_tidvakt_3_rele', repeat: true, if: at(T3, 10) },
  { id: 'fl_tidvakt_3_larm', kind: 'enemy', enemy: 'kamikaze_drone', count: 3, tag: 'fl_tidvakt_3_larm', at: 'storm_relay', offset: [0, 0, -10], if: { all: [{ flag: 'fl_tidvakt_3_larm' }, active(T3)] } },
  { id: 'fl_tidvakt_3_lasning', kind: 'object', look: 'console', at: 'abyss_lab', dialogue: 'fl_tidvakt_3_lasning', repeat: true, if: at(T3, 20) },

  // fl_konsortiet_1
  { id: 'fl_konsortiet_1_sensor_a', kind: 'object', look: 'sensor', at: 'kransjon_market', offset: [3, 0, -3], dialogue: 'fl_konsortiet_1_sensor_a', repeat: true, if: { all: [at(K1, 10), { not: { flag: 'fl_konsortiet_1_a' } }] } },
  { id: 'fl_konsortiet_1_sensor_b', kind: 'object', look: 'sensor', at: 'sankan_pumphouse', offset: [4, 0, 2], dialogue: 'fl_konsortiet_1_sensor_b', repeat: true, if: { all: [at(K1, 10), { not: { flag: 'fl_konsortiet_1_b' } }] } },
  { id: 'fl_konsortiet_1_sensor_c', kind: 'object', look: 'sensor', at: 'kelp_chapel', offset: [-6, 0, -4], dialogue: 'fl_konsortiet_1_sensor_c', repeat: true, if: { all: [at(K1, 10), { not: { flag: 'fl_konsortiet_1_c' } }] } },

  // fl_konsortiet_2
  { id: 'fl_konsortiet_2_bodil', kind: 'npc', npc: 'fl_konsortiet_2_bodil', at: 'glas_plaza_wreck', offset: [3, 0, 0], if: { not: { flag: 'fl_konsortiet_2_utfall' } } },
  { id: 'fl_konsortiet_2_laddning', kind: 'object', look: 'crate', at: 'glas_plaza_wreck', offset: [-2, 0, 2], dialogue: 'fl_konsortiet_2_laddning', repeat: true, if: { all: [at(K2, 10), { not: { flag: 'fl_konsortiet_2_utfall' } }] } },

  // fl_konsortiet_3
  { id: 'fl_konsortiet_3_uttag', kind: 'object', look: 'console', at: 'abyss_lab', dialogue: 'fl_konsortiet_3_uttag', repeat: true, if: at(K3, 10) },

  // fl_barn_1
  { id: 'fl_barn_1_tuva', kind: 'npc', npc: 'fl_barn_1_tuva', at: 'kelp_wreck', offset: [4, 0, 3], if: at(B1, 10) },

  // fl_barn_2
  { id: 'fl_barn_2_mast', kind: 'object', look: 'console', at: 'drone_mast', offset: [-2, 0, 2], dialogue: 'fl_barn_2_mast', repeat: true, if: at(B2, 10) },

  // fl_barn_3
  { id: 'fl_barn_3_laddning_ymer', kind: 'item', item: 'fl_barn_3_laddning', at: 'rost_hull', if: at(B3, 10) },
  { id: 'fl_barn_3_pelare', kind: 'object', look: 'relic', at: 'abyss_lab', dialogue: 'fl_barn_3_pelare', repeat: true, if: at(B3, 20) },

  // fl_rostkrok_muta
  { id: 'fl_rostkrok_muta_gosta', kind: 'npc', npc: 'fl_rostkrok_muta_gosta', at: 'kransjon_market', offset: [-4, 0, 3] },
  { id: 'fl_rostkrok_muta_sida', kind: 'item', item: 'fl_rostkrok_muta_sida', at: 'rost_hall', if: active(RM) },
];

// ================================================================ epilogue
const ending = (id: string): Condition => ({ flag: 'ending', eq: id });
const epilogue: { id: string; if: Condition }[] = [
  { id: 'fl_flottan_radio_oppen', if: flagIs('fl_flottan_1_utfall', 'oppen') },
  { id: 'fl_flottan_radio_dold', if: flagIs('fl_flottan_1_utfall', 'dold') },
  { id: 'fl_flottan_rut_ansluten', if: flagIs('fl_flottan_2_utfall', 'ansluten') },
  { id: 'fl_flottan_rut_gava', if: flagIs('fl_flottan_2_utfall', 'gava') },
  { id: 'fl_flottan_rut_salt', if: flagIs('fl_flottan_2_utfall', 'salt') },
  { id: 'fl_flottan_upprop_skrack', if: { all: [flagIs('fl_flottan_3_upprop', 'skrack'), { flag: 'side_flottan' }] } },
  { id: 'fl_flottan_amnesti', if: flagIs('fl_flottan_3_krokborgen', 'fred') },
  { id: 'fl_flottan_kaptenen', if: flagIs('fl_flottan_3_krokborgen', 'kaptenen') },
  { id: 'fl_tidvakt_jonna_laga', if: flagIs('fl_tidvakt_1_utfall', 'laga') },
  { id: 'fl_tidvakt_jonna_byte', if: flagIs('fl_tidvakt_1_utfall', 'byte') },
  { id: 'fl_tidvakt_jonna_tagen', if: { any: [flagIs('fl_tidvakt_1_utfall', 'taget'), flagIs('fl_tidvakt_1_utfall', 'stulet')] } },
  { id: 'fl_tidvakt_rulla_sann', if: flagIs('fl_tidvakt_2_rulla', 'sann') },
  { id: 'fl_tidvakt_rulla_falsk', if: flagIs('fl_tidvakt_2_rulla', 'falsk') },
  { id: 'fl_tidvakt_rulla_erkand', if: flagIs('fl_tidvakt_2_rulla', 'erkand') },
  { id: 'fl_tidvakt_las_bakdorr', if: { all: [flagIs('fl_tidvakt_3_las', 'bakdorr'), ending('tidvakt')] } },
  { id: 'fl_tidvakt_las_ilse', if: { all: [flagIs('fl_tidvakt_3_las', 'ilse'), ending('tidvakt')] } },
  { id: 'fl_konsortiet_sensorer_dova', if: { flag: 'fl_konsortiet_1_dova', gte: 1 } },
  { id: 'fl_konsortiet_sensorer_krossade', if: { flag: 'fl_konsortiet_1_krossade', gte: 1 } },
  { id: 'fl_konsortiet_rojning_sprangt', if: flagIs('fl_konsortiet_2_utfall', 'sprangt') },
  { id: 'fl_konsortiet_rojning_varnat', if: flagIs('fl_konsortiet_2_utfall', 'varnat') },
  { id: 'fl_konsortiet_rojning_flyttat', if: flagIs('fl_konsortiet_2_utfall', 'flyttat') },
  { id: 'fl_konsortiet_rojning_takbyn', if: flagIs('fl_konsortiet_2_utfall', 'takbyn') },
  { id: 'fl_konsortiet_justerad', if: { all: [flagIs('fl_konsortiet_3_installerad', 'justerad'), ending('konsortiet')] } },
  { id: 'fl_barn_tuva_dopt', if: flagIs('fl_barn_1_utfall', 'dopt') },
  { id: 'fl_barn_tuva_hem', if: flagIs('fl_barn_1_utfall', 'hem') },
  { id: 'fl_barn_tuva_sjalv', if: flagIs('fl_barn_1_utfall', 'sjalv') },
  { id: 'fl_barn_masten_tyst', if: flagIs('fl_barn_2_utfall', 'tyst') },
  { id: 'fl_barn_masten_stormband', if: flagIs('fl_barn_2_utfall', 'stormband') },
  { id: 'fl_barn_pelare_offer', if: { all: [flagIs('fl_barn_3_utfall', 'offer'), ending('barn')] } },
  { id: 'fl_barn_pelare_timer', if: { all: [flagIs('fl_barn_3_utfall', 'timer'), ending('barn')] } },
  { id: 'fl_barn_pelare_sjalv', if: { all: [flagIs('fl_barn_3_utfall', 'sjalv'), ending('barn')] } },
  { id: 'fl_rostkrok_muta', if: flagIs('fl_rostkrok_muta_utfall', 'muta') },
  { id: 'fl_rostkrok_splittrat', if: flagIs('fl_rostkrok_muta_utfall', 'splittrat') },
  { id: 'fl_rostkrok_lojal', if: flagIs('fl_rostkrok_muta_utfall', 'lojal') },
];

export const story: StoryModule = {
  quests,
  dialogues: [...leaders, ...questDialogues],
  placements,
  npcs,
  items,
  epilogue,
};
