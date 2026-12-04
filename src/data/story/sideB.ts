/**
 * Story content module 'sideB' (docs/STORY.md §6): six side quests, the four
 * companion quests, the twelve HALCYON tapes and environmental notes.
 * Text: src/i18n/sv/story/sideB.ts.
 *
 * Conventions used throughout:
 *  - every side quest ends on a required `flag` objective for `<id>_utfall`
 *    (a string set by whichever solution the player chose), so any route can
 *    finish the quest by setting the flag;
 *  - routes that skip ahead set the outcome and then `setStage` to a final
 *    stage that only waits for that flag;
 *  - companion quests start at "talk to <companion>" (the engine starts them
 *    at affinity 40); their scenes run through placements owned here, with the
 *    companion as `speaker`.
 */
import type { Condition, DialogueDef, Effect, ItemDef, NpcDef, PlacementDef, QuestDef } from '../types';
import type { StoryModule } from './types';

// ---------------------------------------------------------------- helpers
const active = (quest: string): Condition => ({ quest, status: 'active' });
const atStage = (quest: string, stage: number): Condition => ({ quest, stage, status: 'active' });
const flag = (f: string): Condition => ({ flag: f });
const not = (c: Condition): Condition => ({ not: c });
const all = (...c: Condition[]): Condition => ({ all: c });
const outcome = (quest: string, value: string): Effect => ({ setFlag: `${quest}_utfall`, value });
const done = (quest: string): Condition => ({ flag: `${quest}_utfall` });
const questItem = (id: string, icon: string, weight = 0.1): ItemDef => ({ id, category: 'quest', weight, value: 0, questItem: true, icon });

const LUFT = 'sq_luftskepp';
const UBAT = 'sq_ubaten';
const BREV = 'sq_brev';
const TVIL = 'sq_tvillingar';
const KOR = 'sq_koren';
const KRAB = 'sq_krabbkung';
const ROST = 'cq_rost';
const VERA = 'cq_vera';
const ORCA = 'cq_orca';
const MAREN = 'cq_maren';

// ---------------------------------------------------------------- quests
const quests: QuestDef[] = [
  // 9. Luftskeppets svarta låda
  {
    id: LUFT,
    type: 'side',
    giver: 'sq_luftskepp_dagny',
    level: 20,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'vraket', kind: 'goto', target: 'storm_airship', radius: 30, optional: true },
          { id: 'skrivare', kind: 'interact', target: 'sq_luftskepp_skrivare', at: 'storm_gondola' },
        ],
        next: 20,
      },
      { n: 20, objectives: [{ id: 'beslut', kind: 'flag', target: 'sq_luftskepp_utfall', at: 'storm_camp' }], next: 'done' },
    ],
    rewards: [{ xp: 400 }],
  },
  // 10. Tärnans besättning
  {
    id: UBAT,
    type: 'side',
    giver: 'sq_ubaten_bjarne',
    level: 15,
    stages: [
      { n: 10, objectives: [{ id: 'hitta', kind: 'talk', target: 'sq_ubaten_lind', at: 'djupet_sub_int' }], next: 20 },
      {
        n: 20,
        objectives: [
          { id: 'luft', kind: 'collect', target: 'air_canister', count: 3 },
          { id: 'lyft', kind: 'flag', target: 'sq_ubaten_lyft', at: 'djupet_buoy' },
          { id: 'pramlag', kind: 'kill', target: 'sq_ubaten_pramlag', count: 3, at: 'djupet_buoy', optional: true, effects: [{ setFlag: 'sq_ubaten_kranfri' }] },
          { id: 'kran', kind: 'interact', target: 'sq_ubaten_kran', at: 'djupet_buoy', optional: true },
        ],
        next: 30,
      },
      { n: 30, objectives: [{ id: 'retur', kind: 'flag', target: 'sq_ubaten_utfall', at: 'djupet_sub_int' }], next: 'done' },
      { n: 90, objectives: [{ id: 'utfall', kind: 'flag', target: 'sq_ubaten_utfall' }], next: 'done' },
    ],
    rewards: [{ xp: 350 }],
  },
  // 11. Brevbäraren
  {
    id: BREV,
    type: 'side',
    giver: 'sq_brev_algot',
    level: 6,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'liv', kind: 'collect', target: 'sq_brev_liv', at: 'ferry_wreck' },
          { id: 'elin', kind: 'collect', target: 'sq_brev_elin', at: 'glas_plaza_wreck' },
          { id: 'bekannelse', kind: 'collect', target: 'sq_brev_bekannelse', at: 'sankan_viaduct' },
          { id: 'algots', kind: 'collect', target: 'sq_brev_algots', at: 'rost_crane' },
        ],
        next: 20,
      },
      {
        n: 20,
        objectives: [
          { id: 'lev_liv', kind: 'flag', target: 'sq_brev_lev_liv', at: 'sankan_stash' },
          { id: 'lev_elin', kind: 'flag', target: 'sq_brev_lev_elin', at: 'kelp_greenhouse' },
          { id: 'lev_bek', kind: 'flag', target: 'sq_brev_utfall', at: 'takbyn' },
        ],
        next: 30,
      },
      { n: 30, objectives: [{ id: 'lev_algot', kind: 'flag', target: 'sq_brev_lev_algot', at: 'kransjon_market' }], next: 'done' },
    ],
    rewards: [{ xp: 300 }, { caps: 50 }, { faction: { id: 'flottan', delta: 5 } }],
  },
  // 12. Tvillingarna i torrdockan
  {
    id: TVIL,
    type: 'side',
    giver: 'sq_tvillingar_ivar',
    level: 9,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'ivar', kind: 'flag', target: 'sq_tvillingar_ivar_mott', at: 'rost_drydock' },
          { id: 'idun', kind: 'flag', target: 'sq_tvillingar_idun_mott', at: 'rost_crane' },
        ],
        next: 20,
      },
      {
        n: 20,
        objectives: [
          { id: 'pump', kind: 'interact', target: 'sq_tvillingar_pumplada', at: 'rost_yard', optional: true },
          {
            id: 'garden',
            kind: 'kill',
            target: 'yard',
            count: 5,
            at: 'rost_yard',
            optional: true,
            effects: [{ setFlag: 'sq_tvillingar_garden_fri' }, { setFlag: 'sq_tvillingar_idun_kommer' }, { faction: { id: 'rostkrok', delta: -15 } }],
          },
          { id: 'beslut', kind: 'flag', target: 'sq_tvillingar_utfall', at: 'rost_drydock' },
        ],
        next: 'done',
      },
    ],
    rewards: [{ xp: 250 }],
  },
  // 13. Den drunknade kören
  {
    id: KOR,
    type: 'side',
    giver: 'sq_koren_ulla',
    level: 12,
    stages: [
      { n: 10, objectives: [{ id: 'ebb', kind: 'goto', target: 'kelp_chapel', radius: 25, requiresTide: 'low' }], next: 20 },
      {
        n: 20,
        objectives: [
          { id: 'orgel', kind: 'interact', target: 'sq_koren_orgel', at: 'kelp_crypt' },
          { id: 'notbok', kind: 'collect', target: 'sq_koren_notbok', at: 'kelp_crypt', optional: true },
          { id: 'sixten', kind: 'talk', target: 'sq_koren_sixten', at: 'kelp_crypt', optional: true },
          { id: 'trogna', kind: 'kill', target: 'sq_koren_trogna', count: 3, at: 'kelp_crypt', optional: true },
        ],
        next: 30,
      },
      { n: 30, objectives: [{ id: 'svar', kind: 'flag', target: 'sq_koren_utfall', at: 'kelp_stash' }], next: 'done' },
    ],
    rewards: [{ xp: 300 }],
  },
  // 14. Krabbkungen
  {
    id: KRAB,
    type: 'side',
    giver: 'sq_krabbkung_gosta',
    level: 4,
    stages: [
      {
        n: 10,
        objectives: [
          { id: 'kung', kind: 'kill', target: 'sq_krabbkung_kungen', count: 1, at: 'crab_flats', optional: true, effects: [{ setFlag: 'sq_krabbkung_kungen_dod' }] },
          { id: 'spar', kind: 'interact', target: 'sq_krabbkung_spar', at: 'crab_flats', optional: true },
          { id: 'tilda', kind: 'talk', target: 'sq_krabbkung_tilda', at: 'crab_flats', optional: true },
          { id: 'beslut', kind: 'flag', target: 'sq_krabbkung_utfall', at: 'crab_flats' },
        ],
        next: 'done',
      },
    ],
    rewards: [{ xp: 150 }],
  },

  // ---------------------------------------------------------------- companion quests
  {
    id: ROST,
    type: 'companion',
    giver: 'rost',
    level: 10,
    stages: [
      { n: 10, objectives: [{ id: 'prata', kind: 'talk', target: 'rost' }], next: 20 },
      {
        n: 20,
        objectives: [
          { id: 'radio', kind: 'interact', target: 'cq_rost_radio', at: 'rost_fortress', optional: true },
          { id: 'direkt', kind: 'kill', target: 'captain', count: 1, at: 'rost_fortress', optional: true, effects: [{ setFlag: 'kaptenen_dod' }, { setFlag: 'cq_rost_val', value: 'direkt' }] },
          { id: 'val', kind: 'flag', target: 'cq_rost_val', at: 'rost_fortress' },
        ],
        next: 90,
        branches: [
          { when: { flag: 'cq_rost_val', eq: 'strid' }, next: 30 },
          { when: { flag: 'cq_rost_val', eq: 'direkt' }, next: 40 },
        ],
      },
      { n: 30, objectives: [{ id: 'kapten', kind: 'kill', target: 'captain', count: 1, at: 'rost_fortress', effects: [{ setFlag: 'kaptenen_dod' }] }], next: 40 },
      { n: 40, objectives: [{ id: 'efter', kind: 'flag', target: 'cq_rost_utfall', at: 'rost_fortress' }], next: 'done' },
      { n: 90, objectives: [{ id: 'utfall', kind: 'flag', target: 'cq_rost_utfall' }], next: 'done' },
    ],
    rewards: [{ xp: 300 }],
  },
  {
    id: VERA,
    type: 'companion',
    giver: 'vera',
    level: 20,
    stages: [
      { n: 10, objectives: [{ id: 'prata', kind: 'talk', target: 'vera' }], next: 20 },
      {
        n: 20,
        objectives: [
          { id: 'relay', kind: 'goto', target: 'storm_relay', radius: 30, optional: true },
          { id: 'mappen', kind: 'flag', target: 'cq_vera_utfall', at: 'storm_relay' },
        ],
        next: 'done',
      },
    ],
    rewards: [{ xp: 350 }],
  },
  {
    id: ORCA,
    type: 'companion',
    giver: 'orca',
    level: 10,
    stages: [
      { n: 10, objectives: [{ id: 'prata', kind: 'talk', target: 'orca' }], next: 20 },
      {
        n: 20,
        objectives: [
          { id: 'navet', kind: 'goto', target: 'glas_dronehub', radius: 30, optional: true },
          { id: 'larm', kind: 'kill', target: 'cq_orca_larm', count: 3, at: 'glas_dronehub', optional: true },
          { id: 'minnet', kind: 'flag', target: 'cq_orca_utfall', at: 'glas_dronehub' },
        ],
        next: 'done',
      },
    ],
    rewards: [{ xp: 300 }],
  },
  {
    id: MAREN,
    type: 'companion',
    giver: 'maren',
    level: 12,
    stages: [
      { n: 10, objectives: [{ id: 'prata', kind: 'talk', target: 'maren' }], next: 20 },
      {
        n: 20,
        objectives: [
          { id: 'kapellet', kind: 'goto', target: 'kelp_chapel', radius: 25, optional: true },
          {
            id: 'trogna',
            kind: 'kill',
            target: 'cq_maren_trogna',
            count: 4,
            at: 'kelp_crypt',
            optional: true,
            effects: [outcome(MAREN, 'strid'), { affinity: { id: 'maren', delta: 5 } }, { faction: { id: 'barn', delta: -20 } }],
          },
          { id: 'ylva', kind: 'flag', target: 'cq_maren_utfall', at: 'kelp_crypt' },
        ],
        next: 'done',
      },
    ],
    rewards: [{ xp: 300 }],
  },
];

// ---------------------------------------------------------------- dialogues
const dialogues: DialogueDef[] = [
  // ---------------- sq_luftskepp
  {
    id: 'sq_luftskepp_skrivare',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'player',
        options: [
          { id: 'lyssna', tone: 'question', next: 'lyssna' },
          { id: 'ta', tone: 'yes', effects: [{ give: 'sq_luftskepp_skrivaren' }, { setFlag: 'sq_luftskepp_tagen' }] },
          { id: 'lamna', tone: 'neutral' },
        ],
      },
      { id: 'lyssna', speaker: 'player', options: [{ id: 'mer', tone: 'neutral', next: 'lyssna2' }] },
      {
        id: 'lyssna2',
        speaker: 'player',
        options: [
          { id: 'ta', tone: 'yes', effects: [{ give: 'sq_luftskepp_skrivaren' }, { setFlag: 'sq_luftskepp_tagen' }] },
          { id: 'kopiera', tone: 'neutral', check: { attr: 'tec', difficulty: 5, fail: 'kopia_fel' }, effects: [{ setFlag: 'sq_luftskepp_kopia' }, { act: 'hack' }], next: 'kopierad' },
          { id: 'storm', tone: 'no', effects: [{ setFlag: 'sq_luftskepp_tagen' }, outcome(LUFT, 'storm'), { xp: 100 }] },
          { id: 'lamna', tone: 'neutral' },
        ],
      },
      { id: 'kopierad', speaker: 'player', options: [{ id: 'ta', tone: 'yes', effects: [{ give: 'sq_luftskepp_skrivaren' }, { setFlag: 'sq_luftskepp_tagen' }] }] },
      {
        id: 'kopia_fel',
        speaker: 'player',
        options: [
          { id: 'ta', tone: 'yes', effects: [{ give: 'sq_luftskepp_skrivaren' }, { setFlag: 'sq_luftskepp_tagen' }] },
          { id: 'lamna', tone: 'neutral' },
        ],
      },
    ],
  },
  {
    id: 'sq_luftskepp_dagny',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_luftskepp_dagny',
        redirect: [
          { if: all(flag('sq_luftskepp_kopia'), { flag: 'sq_luftskepp_utfall', eq: 'salt' }), to: 'kopia' },
          { if: done(LUFT), to: 'efter' },
          { if: { item: 'sq_luftskepp_skrivaren' }, to: 'har' },
          { if: active(LUFT), to: 'vantar' },
        ],
        options: [
          { id: 'vem', tone: 'question', next: 'vem' },
          { id: 'skeppet', tone: 'question', next: 'skeppet' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'vem', speaker: 'sq_luftskepp_dagny', options: [{ id: 'skeppet', tone: 'question', next: 'skeppet' }, { id: 'bye', tone: 'neutral' }] },
      {
        id: 'skeppet',
        speaker: 'sq_luftskepp_dagny',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: LUFT }], next: 'tack' },
          { id: 'betalning', tone: 'question', next: 'betalning' },
          { id: 'nej', tone: 'no' },
        ],
      },
      {
        id: 'betalning',
        speaker: 'sq_luftskepp_dagny',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: LUFT }], next: 'tack' },
          { id: 'nej', tone: 'no' },
        ],
      },
      { id: 'tack', speaker: 'sq_luftskepp_dagny', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'vantar', speaker: 'sq_luftskepp_dagny', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'har',
        speaker: 'sq_luftskepp_dagny',
        options: [
          {
            id: 'ge',
            tone: 'yes',
            effects: [
              { take: 'sq_luftskepp_skrivaren' },
              outcome(LUFT, 'sanning'),
              { caps: 80 },
              { faction: { id: 'flottan', delta: 8 } },
              { faction: { id: 'konsortiet', delta: -10 } },
              { act: 'kind' },
            ],
            next: 'given',
          },
          { id: 'varna', tone: 'neutral', next: 'varning' },
          { id: 'ek', tone: 'question', next: 'ek' },
          { id: 'behall', tone: 'no' },
        ],
      },
      {
        id: 'varning',
        speaker: 'sq_luftskepp_dagny',
        options: [
          {
            id: 'ge',
            tone: 'yes',
            effects: [
              { take: 'sq_luftskepp_skrivaren' },
              outcome(LUFT, 'sanning'),
              { caps: 80 },
              { faction: { id: 'flottan', delta: 8 } },
              { faction: { id: 'konsortiet', delta: -10 } },
              { act: 'kind' },
            ],
            next: 'given',
          },
          { id: 'behall', tone: 'no' },
        ],
      },
      {
        id: 'ek',
        speaker: 'sq_luftskepp_dagny',
        options: [
          {
            id: 'ge',
            tone: 'yes',
            effects: [
              { take: 'sq_luftskepp_skrivaren' },
              outcome(LUFT, 'sanning'),
              { caps: 80 },
              { faction: { id: 'flottan', delta: 8 } },
              { faction: { id: 'konsortiet', delta: -10 } },
              { act: 'kind' },
            ],
            next: 'given',
          },
          { id: 'behall', tone: 'no' },
        ],
      },
      { id: 'given', speaker: 'sq_luftskepp_dagny', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'kopia',
        speaker: 'sq_luftskepp_dagny',
        options: [
          { id: 'ge', tone: 'yes', effects: [outcome(LUFT, 'kopia'), { faction: { id: 'flottan', delta: 5 } }, { act: 'kind' }, { xp: 100 }], next: 'kopia_given' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'kopia_given', speaker: 'sq_luftskepp_dagny', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'efter', speaker: 'sq_luftskepp_dagny', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_luftskepp_ek',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_luftskepp_ek',
        redirect: [
          { if: done(LUFT), to: 'efter' },
          { if: { item: 'sq_luftskepp_skrivaren' }, to: 'har' },
          { if: active(LUFT), to: 'vantar' },
        ],
        options: [
          { id: 'uppdrag', tone: 'question', next: 'uppdrag' },
          { id: 'varfor', tone: 'sarcastic', next: 'varfor' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'varfor', speaker: 'sq_luftskepp_ek', options: [{ id: 'uppdrag', tone: 'question', next: 'uppdrag' }, { id: 'bye', tone: 'neutral' }] },
      {
        id: 'uppdrag',
        speaker: 'sq_luftskepp_ek',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: LUFT }], next: 'avtal' },
          { id: 'motiv', tone: 'question', next: 'motiv' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'motiv', speaker: 'sq_luftskepp_ek', options: [{ id: 'ja', tone: 'yes', effects: [{ startQuest: LUFT }], next: 'avtal' }, { id: 'bye', tone: 'neutral' }] },
      { id: 'avtal', speaker: 'sq_luftskepp_ek', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'vantar', speaker: 'sq_luftskepp_ek', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'har',
        speaker: 'sq_luftskepp_ek',
        options: [
          { id: 'salj', tone: 'yes', effects: [{ take: 'sq_luftskepp_skrivaren' }, { caps: 300 }, { faction: { id: 'konsortiet', delta: 10 } }, outcome(LUFT, 'salt'), { act: 'greedy' }], next: 'sald' },
          { id: 'pruta', tone: 'sarcastic', check: { attr: 'cha', difficulty: 6, fail: 'pruta_fel' }, next: 'pruta_ok' },
          { id: 'anklaga', tone: 'no', next: 'anklaga' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'pruta_ok',
        speaker: 'sq_luftskepp_ek',
        options: [
          { id: 'salj', tone: 'yes', effects: [{ take: 'sq_luftskepp_skrivaren' }, { caps: 500 }, { faction: { id: 'konsortiet', delta: 5 } }, outcome(LUFT, 'salt'), { act: 'greedy' }], next: 'sald' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'pruta_fel',
        speaker: 'sq_luftskepp_ek',
        options: [
          { id: 'salj', tone: 'yes', effects: [{ take: 'sq_luftskepp_skrivaren' }, { caps: 300 }, { faction: { id: 'konsortiet', delta: 10 } }, outcome(LUFT, 'salt'), { act: 'greedy' }], next: 'sald' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'anklaga',
        speaker: 'sq_luftskepp_ek',
        options: [
          { id: 'salj', tone: 'yes', effects: [{ take: 'sq_luftskepp_skrivaren' }, { caps: 300 }, { faction: { id: 'konsortiet', delta: 10 } }, outcome(LUFT, 'salt'), { act: 'greedy' }], next: 'sald' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'sald', speaker: 'sq_luftskepp_ek', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'efter', speaker: 'sq_luftskepp_ek', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },

  // ---------------- sq_ubaten
  {
    id: 'sq_ubaten_bjarne',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_ubaten_bjarne',
        redirect: [
          { if: done(UBAT), to: 'efter' },
          { if: all(atStage(UBAT, 20), not(flag('sq_ubaten_lyft'))), to: 'lyft' },
          { if: active(UBAT), to: 'vantar' },
        ],
        options: [
          { id: 'ubat', tone: 'question', next: 'ubat' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'ubat',
        speaker: 'sq_ubaten_bjarne',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: UBAT }], next: 'ok' },
          { id: 'varfor', tone: 'question', next: 'varfor' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'varfor', speaker: 'sq_ubaten_bjarne', options: [{ id: 'ja', tone: 'yes', effects: [{ startQuest: UBAT }], next: 'ok' }, { id: 'bye', tone: 'neutral' }] },
      { id: 'ok', speaker: 'sq_ubaten_bjarne', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'vantar', speaker: 'sq_ubaten_bjarne', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'lyft',
        speaker: 'sq_ubaten_bjarne',
        options: [
          { id: 'betala', tone: 'yes', if: { caps: 250 }, effects: [{ caps: -250 }, { setFlag: 'sq_ubaten_lyft' }, { act: 'help' }], next: 'lyft_ok' },
          { id: 'overtala', tone: 'question', check: { attr: 'cha', difficulty: 7, fail: 'lyft_nej' }, effects: [{ setFlag: 'sq_ubaten_lyft' }, { act: 'kind' }], next: 'lyft_ok' },
          { id: 'lasten', tone: 'neutral', if: { item: 'sq_ubaten_karna' }, effects: [{ take: 'sq_ubaten_karna' }, { setFlag: 'sq_ubaten_lyft' }, { setFlag: 'sq_ubaten_lastbetalning' }], next: 'lyft_ok' },
          { id: 'mer', tone: 'neutral', next: 'lyft2' },
        ],
      },
      {
        id: 'lyft2',
        speaker: 'sq_ubaten_bjarne',
        options: [
          { id: 'hota', tone: 'no', check: { attr: 'str', difficulty: 6, fail: 'brak' }, effects: [{ setFlag: 'sq_ubaten_lyft' }, { act: 'cruel' }], next: 'hotad' },
          {
            id: 'salj',
            tone: 'sarcastic',
            if: { item: 'sq_ubaten_karna' },
            effects: [{ take: 'sq_ubaten_karna' }, { caps: 400 }, outcome(UBAT, 'lasten'), { act: 'greedy' }, { act: 'cruel' }, { setStage: { quest: UBAT, stage: 90 } }],
            next: 'sald',
          },
          { id: 'tillbaka', tone: 'neutral', next: 'lyft' },
        ],
      },
      { id: 'brak', speaker: 'sq_ubaten_bjarne', effects: [{ setFlag: 'sq_ubaten_brak' }], options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'lyft_ok', speaker: 'sq_ubaten_bjarne', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'lyft_nej', speaker: 'sq_ubaten_bjarne', options: [{ id: 'tillbaka', tone: 'neutral', next: 'lyft' }] },
      { id: 'hotad', speaker: 'sq_ubaten_bjarne', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'sald', speaker: 'sq_ubaten_bjarne', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'efter',
        speaker: 'sq_ubaten_bjarne',
        options: [
          { id: 'salj', tone: 'yes', if: { item: 'sq_ubaten_karna' }, effects: [{ take: 'sq_ubaten_karna' }, { caps: 400 }, { act: 'greedy' }] },
          { id: 'bye', tone: 'neutral' },
        ],
      },
    ],
  },
  {
    id: 'sq_ubaten_lind',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_ubaten_lind',
        redirect: [
          { if: not({ quest: UBAT }), to: 'forsta' },
          { if: all(atStage(UBAT, 20), flag('sq_ubaten_lyft'), { item: 'air_canister', count: 3 }), to: 'retur' },
          { if: atStage(UBAT, 30), to: 'retur' },
          { if: atStage(UBAT, 20), to: 'vantar' },
          { if: atStage(UBAT, 10), to: 'mote' },
        ],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      { id: 'forsta', speaker: 'sq_ubaten_lind', effects: [{ startQuest: UBAT }], options: [{ id: 'vidare', tone: 'neutral', next: 'mote' }] },
      {
        id: 'mote',
        speaker: 'sq_ubaten_lind',
        options: [
          { id: 'luvor', tone: 'question', next: 'luvor' },
          { id: 'last', tone: 'question', next: 'last' },
          { id: 'plan', tone: 'yes', next: 'plan' },
        ],
      },
      {
        id: 'luvor',
        speaker: 'sq_ubaten_lind',
        options: [
          { id: 'vem', tone: 'question', next: 'vem' },
          { id: 'sok', tone: 'neutral', check: { attr: 'pre', difficulty: 6, fail: 'sok_fel' }, next: 'sok_ok' },
          { id: 'plan', tone: 'yes', next: 'plan' },
        ],
      },
      {
        id: 'vem',
        speaker: 'sq_ubaten_lind',
        options: [
          { id: 'acceptera', tone: 'neutral', effects: [outcome(UBAT, 'tva'), { xp: 150 }, { setStage: { quest: UBAT, stage: 90 } }], next: 'tva' },
          { id: 'vagra', tone: 'no', next: 'plan' },
        ],
      },
      { id: 'tva', speaker: 'sq_ubaten_lind', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'sok_ok',
        speaker: 'sq_ubaten_tor',
        options: [
          { id: 'alla', tone: 'yes', effects: [outcome(UBAT, 'alla'), { setFlag: 'sq_ubaten_tor_avslojad' }, { act: 'help' }, { xp: 250 }, { setStage: { quest: UBAT, stage: 90 } }], next: 'alla_upp' },
          { id: 'lamna_tor', tone: 'no', effects: [outcome(UBAT, 'tor_kvar'), { act: 'cruel' }, { xp: 150 }, { setStage: { quest: UBAT, stage: 90 } }], next: 'tor_kvar' },
          { id: 'tor', tone: 'question', next: 'tor' },
        ],
      },
      {
        id: 'tor',
        speaker: 'sq_ubaten_tor',
        options: [
          { id: 'alla', tone: 'yes', effects: [outcome(UBAT, 'alla'), { setFlag: 'sq_ubaten_tor_avslojad' }, { act: 'help' }, { xp: 250 }, { setStage: { quest: UBAT, stage: 90 } }], next: 'alla_upp' },
          { id: 'lamna_tor', tone: 'no', effects: [outcome(UBAT, 'tor_kvar'), { act: 'cruel' }, { xp: 150 }, { setStage: { quest: UBAT, stage: 90 } }], next: 'tor_kvar' },
        ],
      },
      { id: 'sok_fel', speaker: 'sq_ubaten_lind', options: [{ id: 'vem', tone: 'question', next: 'vem' }, { id: 'plan', tone: 'yes', next: 'plan' }] },
      { id: 'alla_upp', speaker: 'sq_ubaten_lind', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'tor_kvar', speaker: 'sq_ubaten_moa', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'last', speaker: 'sq_ubaten_lind', options: [{ id: 'plan', tone: 'yes', next: 'plan' }, { id: 'luvor', tone: 'question', next: 'luvor' }] },
      { id: 'plan', speaker: 'sq_ubaten_lind', options: [{ id: 'ok', tone: 'yes', effects: [{ setStage: { quest: UBAT, stage: 20 } }], next: 'plan_ok' }, { id: 'luvor', tone: 'question', next: 'luvor' }] },
      { id: 'plan_ok', speaker: 'sq_ubaten_lind', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'vantar', speaker: 'sq_ubaten_lind', options: [{ id: 'luvor', tone: 'question', next: 'luvor' }, { id: 'bye', tone: 'neutral' }] },
      {
        id: 'retur',
        speaker: 'sq_ubaten_lind',
        options: [
          {
            id: 'ge',
            tone: 'yes',
            if: { item: 'air_canister', count: 3 },
            effects: [{ take: 'air_canister', count: 3 }, outcome(UBAT, 'alla'), { caps: 150 }, { give: 'deepbreath', count: 2 }, { act: 'help' }, { xp: 200 }, { setStage: { quest: UBAT, stage: 90 } }],
            next: 'raddade',
          },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'raddade', speaker: 'sq_ubaten_lind', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_ubaten_moa',
    start: 'start',
    nodes: [{ id: 'start', speaker: 'sq_ubaten_moa', options: [{ id: 'bye', tone: 'neutral' }] }],
  },
  {
    id: 'sq_ubaten_tor',
    start: 'start',
    nodes: [{ id: 'start', speaker: 'sq_ubaten_tor', options: [{ id: 'bye', tone: 'neutral' }] }],
  },

  // ---------------- sq_brev
  {
    id: 'sq_brev_algot',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_brev_algot',
        redirect: [
          { if: { quest: BREV, status: 'completed' }, to: 'efter' },
          { if: atStage(BREV, 30), to: 'sista' },
          { if: active(BREV), to: 'vantar' },
        ],
        options: [
          { id: 'vem', tone: 'question', next: 'vem' },
          { id: 'vaskan', tone: 'question', next: 'vaskan' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'vem', speaker: 'sq_brev_algot', options: [{ id: 'vaskan', tone: 'question', next: 'vaskan' }, { id: 'bye', tone: 'neutral' }] },
      {
        id: 'vaskan',
        speaker: 'sq_brev_algot',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: BREV }], next: 'tack' },
          { id: 'varfor', tone: 'question', next: 'varfor' },
          { id: 'nej', tone: 'no' },
        ],
      },
      { id: 'varfor', speaker: 'sq_brev_algot', options: [{ id: 'ja', tone: 'yes', effects: [{ startQuest: BREV }], next: 'tack' }, { id: 'nej', tone: 'no' }] },
      { id: 'tack', speaker: 'sq_brev_algot', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'vantar', speaker: 'sq_brev_algot', options: [{ id: 'lasa', tone: 'question', next: 'lasa' }, { id: 'bye', tone: 'neutral' }] },
      { id: 'lasa', speaker: 'sq_brev_algot', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'sista',
        speaker: 'sq_brev_algot',
        options: [
          { id: 'ge', tone: 'yes', if: { item: 'sq_brev_algots' }, effects: [{ take: 'sq_brev_algots' }, { setFlag: 'sq_brev_lev_algot' }, { act: 'kind' }], next: 'eget' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'eget', speaker: 'sq_brev_algot', options: [{ id: 'trost', tone: 'neutral', next: 'trost' }, { id: 'bye', tone: 'neutral' }] },
      { id: 'trost', speaker: 'sq_brev_algot', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'efter', speaker: 'sq_brev_algot', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_brev_saga',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_brev_saga',
        redirect: [
          { if: { flag: 'sq_brev_utfall', eq: 'ruben_gar' }, to: 'ruben_kom' },
          { if: { flag: 'sq_brev_utfall', eq: 'bekannelse' }, to: 'efter' },
          { if: { item: 'sq_brev_bekannelse' }, to: 'brev' },
        ],
        options: [
          { id: 'liv', tone: 'question', next: 'liv' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'liv', speaker: 'sq_brev_saga', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'brev',
        speaker: 'sq_brev_saga',
        options: [
          { id: 'ge', tone: 'yes', effects: [{ take: 'sq_brev_bekannelse' }, outcome(BREV, 'bekannelse'), { xp: 100 }], next: 'last' },
          { id: 'ljug', tone: 'no' },
        ],
      },
      { id: 'last', speaker: 'sq_brev_saga', options: [{ id: 'gora', tone: 'question', next: 'gora' }, { id: 'bye', tone: 'neutral' }] },
      { id: 'gora', speaker: 'sq_brev_saga', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'ruben_kom', speaker: 'sq_brev_saga', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'efter', speaker: 'sq_brev_saga', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_brev_ruben',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_brev_ruben',
        redirect: [{ if: all(flag('sq_brev_lev_liv'), done(BREV)), to: 'efter' }],
        options: [
          { id: 'liv', tone: 'neutral', if: { item: 'sq_brev_liv' }, next: 'liv' },
          { id: 'bek', tone: 'question', if: all({ item: 'sq_brev_bekannelse' }, not(done(BREV))), next: 'bek' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'liv',
        speaker: 'sq_brev_ruben',
        effects: [{ take: 'sq_brev_liv' }, { setFlag: 'sq_brev_lev_liv' }, { xp: 50 }],
        options: [
          { id: 'bek', tone: 'question', if: all({ item: 'sq_brev_bekannelse' }, not(done(BREV))), next: 'bek' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'bek',
        speaker: 'sq_brev_ruben',
        options: [
          { id: 'tillbaka', tone: 'neutral', effects: [{ take: 'sq_brev_bekannelse' }, outcome(BREV, 'tystnad'), { caps: 60 }, { xp: 75 }], next: 'tillbaka' },
          { id: 'pressa', tone: 'sarcastic', effects: [{ take: 'sq_brev_bekannelse' }, outcome(BREV, 'utpressning'), { caps: 250 }, { act: 'greedy' }, { act: 'cruel' }, { xp: 75 }], next: 'utpressad' },
          { id: 'overtala', tone: 'yes', check: { attr: 'cha', difficulty: 6, fail: 'vagrar' }, effects: [{ take: 'sq_brev_bekannelse' }, outcome(BREV, 'ruben_gar'), { act: 'kind' }, { xp: 150 }], next: 'gar' },
          { id: 'saga', tone: 'no', next: 'tar' },
        ],
      },
      {
        id: 'vagrar',
        speaker: 'sq_brev_ruben',
        options: [
          { id: 'tillbaka', tone: 'neutral', effects: [{ take: 'sq_brev_bekannelse' }, outcome(BREV, 'tystnad'), { caps: 60 }, { xp: 75 }], next: 'tillbaka' },
          { id: 'pressa', tone: 'sarcastic', effects: [{ take: 'sq_brev_bekannelse' }, outcome(BREV, 'utpressning'), { caps: 250 }, { act: 'greedy' }, { act: 'cruel' }, { xp: 75 }], next: 'utpressad' },
          { id: 'saga', tone: 'no', next: 'tar' },
        ],
      },
      { id: 'tillbaka', speaker: 'sq_brev_ruben', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'utpressad', speaker: 'sq_brev_ruben', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'gar', speaker: 'sq_brev_ruben', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'tar', speaker: 'sq_brev_ruben', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'efter', speaker: 'sq_brev_ruben', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_brev_henrik',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_brev_henrik',
        redirect: [{ if: flag('sq_brev_lev_elin'), to: 'efter' }],
        options: [
          { id: 'brev', tone: 'neutral', if: { item: 'sq_brev_elin' }, next: 'brev' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'brev',
        speaker: 'sq_brev_henrik',
        effects: [{ take: 'sq_brev_elin' }, { setFlag: 'sq_brev_lev_elin' }, { xp: 50 }],
        options: [
          { id: 'elin', tone: 'question', next: 'elin' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'elin', speaker: 'sq_brev_henrik', options: [{ id: 'ga', tone: 'yes', effects: [{ act: 'kind' }], next: 'kanske' }, { id: 'bye', tone: 'neutral' }] },
      { id: 'kanske', speaker: 'sq_brev_henrik', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'efter', speaker: 'sq_brev_henrik', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },

  // ---------------- sq_tvillingar
  {
    id: 'sq_tvillingar_ivar',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_tvillingar_ivar',
        redirect: [
          { if: all(active(TVIL), { item: 'sq_tvillingar_pump' }), to: 'pump' },
          { if: all(active(TVIL), flag('sq_tvillingar_ivar_mott')), to: 'vantar' },
        ],
        options: [
          { id: 'masen', tone: 'question', next: 'masen' },
          { id: 'syster', tone: 'neutral', if: flag('sq_tvillingar_idun_mott'), next: 'syster' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'masen',
        speaker: 'sq_tvillingar_ivar',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: TVIL }, { setFlag: 'sq_tvillingar_ivar_mott' }], next: 'ok' },
          { id: 'varfor', tone: 'question', next: 'varfor' },
          { id: 'idun', tone: 'question', next: 'idun' },
          { id: 'nej', tone: 'no' },
        ],
      },
      { id: 'varfor', speaker: 'sq_tvillingar_ivar', options: [{ id: 'ja', tone: 'yes', effects: [{ startQuest: TVIL }, { setFlag: 'sq_tvillingar_ivar_mott' }], next: 'ok' }, { id: 'nej', tone: 'no' }] },
      { id: 'idun', speaker: 'sq_tvillingar_ivar', options: [{ id: 'ja', tone: 'yes', effects: [{ startQuest: TVIL }, { setFlag: 'sq_tvillingar_ivar_mott' }], next: 'ok' }, { id: 'nej', tone: 'no' }] },
      { id: 'ok', speaker: 'sq_tvillingar_ivar', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'syster', speaker: 'sq_tvillingar_ivar', options: [{ id: 'masen', tone: 'question', next: 'masen' }, { id: 'bye', tone: 'neutral' }] },
      { id: 'vantar', speaker: 'sq_tvillingar_ivar', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'pump',
        speaker: 'sq_tvillingar_ivar',
        options: [
          {
            id: 'tillsammans',
            tone: 'yes',
            if: flag('sq_tvillingar_idun_kommer'),
            effects: [{ take: 'sq_tvillingar_pump' }, outcome(TVIL, 'tillsammans'), { caps: 100 }, { act: 'help' }, { xp: 150 }],
            next: 'tillsammans',
          },
          {
            id: 'ensam',
            tone: 'yes',
            if: not(flag('sq_tvillingar_idun_kommer')),
            effects: [{ take: 'sq_tvillingar_pump' }, outcome(TVIL, 'skilda'), { caps: 60 }, { act: 'help' }, { xp: 100 }],
            next: 'ensam',
          },
          { id: 'vanta', tone: 'neutral' },
        ],
      },
      { id: 'tillsammans', speaker: 'sq_tvillingar_ivar', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'ensam', speaker: 'sq_tvillingar_ivar', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_tvillingar_idun',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_tvillingar_idun',
        redirect: [{ if: flag('sq_tvillingar_idun_kommer'), to: 'kommer' }],
        options: [
          { id: 'tjuv', tone: 'question', next: 'tjuv' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'tjuv',
        speaker: 'sq_tvillingar_idun',
        effects: [{ setFlag: 'sq_tvillingar_idun_mott' }],
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: TVIL }], next: 'ok' },
          { id: 'sanning', tone: 'neutral', if: flag('sq_tvillingar_ivar_mott'), next: 'sanning' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'ok', speaker: 'sq_tvillingar_idun', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'sanning',
        speaker: 'sq_tvillingar_idun',
        options: [
          { id: 'overtala', tone: 'yes', check: { attr: 'cha', difficulty: 6, fail: 'stannar' }, effects: [{ setFlag: 'sq_tvillingar_idun_kommer' }, { act: 'kind' }], next: 'overtalad' },
          { id: 'skuld', tone: 'question', next: 'skuld' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'skuld',
        speaker: 'sq_tvillingar_idun',
        options: [
          { id: 'betala', tone: 'yes', if: { caps: 300 }, effects: [{ caps: -300 }, { setFlag: 'sq_tvillingar_idun_kommer' }, { act: 'help' }], next: 'frikopt' },
          { id: 'overtala', tone: 'yes', check: { attr: 'cha', difficulty: 6, fail: 'stannar' }, effects: [{ setFlag: 'sq_tvillingar_idun_kommer' }, { act: 'kind' }], next: 'overtalad' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'overtalad',
        speaker: 'sq_tvillingar_idun',
        options: [
          { id: 'pump', tone: 'question', if: not({ item: 'sq_tvillingar_pump' }), effects: [{ give: 'sq_tvillingar_pump' }], next: 'pump_ok' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'frikopt',
        speaker: 'sq_tvillingar_idun',
        options: [
          { id: 'pump', tone: 'question', if: not({ item: 'sq_tvillingar_pump' }), effects: [{ give: 'sq_tvillingar_pump' }], next: 'pump_ok' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'stannar', speaker: 'sq_tvillingar_idun', options: [{ id: 'skuld', tone: 'question', next: 'skuld' }, { id: 'bye', tone: 'neutral' }] },
      { id: 'pump_ok', speaker: 'sq_tvillingar_idun', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'kommer',
        speaker: 'sq_tvillingar_idun',
        options: [
          { id: 'pump', tone: 'question', if: all(not({ item: 'sq_tvillingar_pump' }), not(done(TVIL))), effects: [{ give: 'sq_tvillingar_pump' }], next: 'pump_ok' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
    ],
  },
  {
    id: 'sq_tvillingar_harald',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_tvillingar_harald',
        redirect: [{ if: done(TVIL), to: 'efter' }],
        options: [
          { id: 'tjuv', tone: 'neutral', if: all(active(TVIL), flag('sq_tvillingar_ivar_mott')), next: 'forrad' },
          { id: 'skuld', tone: 'question', if: all(active(TVIL), flag('sq_tvillingar_idun_mott'), not(flag('sq_tvillingar_idun_kommer'))), next: 'skuld' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'forrad',
        speaker: 'sq_tvillingar_harald',
        options: [
          { id: 'saga', tone: 'no', effects: [outcome(TVIL, 'forrad'), { caps: 150 }, { faction: { id: 'rostkrok', delta: 10 } }, { act: 'cruel' }, { act: 'greedy' }], next: 'sagt' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'sagt', speaker: 'sq_tvillingar_harald', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'skuld',
        speaker: 'sq_tvillingar_harald',
        options: [
          { id: 'betala', tone: 'yes', if: { caps: 300 }, effects: [{ caps: -300 }, { setFlag: 'sq_tvillingar_idun_kommer' }, { act: 'bribe' }], next: 'betalt' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'betalt', speaker: 'sq_tvillingar_harald', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'efter', speaker: 'sq_tvillingar_harald', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },

  // ---------------- sq_koren
  {
    id: 'sq_koren_ulla',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_koren_ulla',
        redirect: [
          { if: done(KOR), to: 'efter' },
          { if: atStage(KOR, 30), to: 'svar' },
          { if: active(KOR), to: 'vantar' },
        ],
        options: [
          { id: 'koren', tone: 'question', next: 'koren' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'koren',
        speaker: 'sq_koren_ulla',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: KOR }], next: 'tack' },
          { id: 'nej', tone: 'no' },
        ],
      },
      { id: 'tack', speaker: 'sq_koren_ulla', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'vantar', speaker: 'sq_koren_ulla', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'svar',
        speaker: 'sq_koren_ulla',
        options: [
          { id: 'inspelning', tone: 'yes', if: { item: 'sq_koren_inspelning' }, effects: [{ take: 'sq_koren_inspelning' }, outcome(KOR, 'inspelning'), { act: 'kind' }, { xp: 100 }], next: 'hor' },
          { id: 'tystad', tone: 'neutral', if: flag('sq_koren_tystad'), effects: [outcome(KOR, 'tystad'), { xp: 100 }], next: 'tystad' },
          { id: 'beratta', tone: 'question', if: not(flag('sq_koren_tystad')), next: 'beratta' },
          { id: 'notbok', tone: 'neutral', if: { item: 'sq_koren_notbok' }, effects: [{ take: 'sq_koren_notbok' }, { setFlag: 'sq_koren_namn' }], next: 'notbok' },
        ],
      },
      {
        id: 'beratta',
        speaker: 'sq_koren_ulla',
        options: [
          { id: 'sanning', tone: 'neutral', effects: [outcome(KOR, 'sanning'), { xp: 100 }], next: 'sanning' },
          { id: 'under', tone: 'yes', effects: [outcome(KOR, 'under'), { xp: 100 }], next: 'under' },
          { id: 'tillbaka', tone: 'neutral', next: 'svar' },
        ],
      },
      {
        id: 'notbok',
        speaker: 'sq_koren_ulla',
        options: [
          { id: 'forlat', tone: 'yes', effects: [{ act: 'kind' }], next: 'forlat' },
          { id: 'tyst', tone: 'neutral', next: 'svar' },
        ],
      },
      { id: 'forlat', speaker: 'sq_koren_ulla', options: [{ id: 'vidare', tone: 'neutral', next: 'svar' }] },
      { id: 'hor', speaker: 'sq_koren_ulla', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'tystad', speaker: 'sq_koren_ulla', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'sanning', speaker: 'sq_koren_ulla', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'under', speaker: 'sq_koren_ulla', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'efter', speaker: 'sq_koren_ulla', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_koren_orgel',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'player',
        options: [
          { id: 'lyssna', tone: 'neutral', next: 'lyssna' },
          { id: 'spela', tone: 'yes', if: not({ item: 'sq_koren_inspelning' }), check: { attr: 'tec', difficulty: 5, fail: 'spela_fel' }, effects: [{ give: 'sq_koren_inspelning' }], next: 'inspelad' },
          { id: 'tata', tone: 'no', if: not(flag('sq_koren_tystad')), next: 'tata' },
          { id: 'lamna', tone: 'neutral' },
        ],
      },
      {
        id: 'lyssna',
        speaker: 'player',
        options: [
          { id: 'spela', tone: 'yes', if: not({ item: 'sq_koren_inspelning' }), check: { attr: 'tec', difficulty: 5, fail: 'spela_fel' }, effects: [{ give: 'sq_koren_inspelning' }], next: 'inspelad' },
          { id: 'tata', tone: 'no', if: not(flag('sq_koren_tystad')), next: 'tata' },
          { id: 'lamna', tone: 'neutral' },
        ],
      },
      {
        id: 'tata',
        speaker: 'player',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ setFlag: 'sq_koren_tystad' }, { faction: { id: 'barn', delta: -10 } }], next: 'tyst' },
          { id: 'nej', tone: 'no', next: 'start' },
        ],
      },
      { id: 'tyst', speaker: 'player', options: [{ id: 'lamna', tone: 'neutral' }] },
      { id: 'inspelad', speaker: 'player', options: [{ id: 'lamna', tone: 'neutral' }] },
      { id: 'spela_fel', speaker: 'player', options: [{ id: 'lamna', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_koren_sixten',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_koren_sixten',
        redirect: [
          { if: flag('sq_koren_tvivlar'), to: 'efter' },
          { if: flag('sq_koren_tystad'), to: 'arg' },
        ],
        options: [
          { id: 'vem', tone: 'question', next: 'vem' },
          { id: 'sanning', tone: 'neutral', check: { attr: 'cha', difficulty: 7, fail: 'trogen' }, next: 'tvivel' },
          { id: 'ulla', tone: 'question', next: 'ulla' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'vem',
        speaker: 'sq_koren_sixten',
        options: [
          { id: 'sanning', tone: 'neutral', check: { attr: 'cha', difficulty: 7, fail: 'trogen' }, next: 'tvivel' },
          { id: 'ulla', tone: 'question', next: 'ulla' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'ulla', speaker: 'sq_koren_sixten', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'tvivel', speaker: 'sq_koren_sixten', effects: [{ setFlag: 'sq_koren_tvivlar' }, { faction: { id: 'barn', delta: -5 } }, { xp: 100 }], options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'trogen', speaker: 'sq_koren_sixten', effects: [{ setFlag: 'sq_koren_brak' }], options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'arg', speaker: 'sq_koren_sixten', effects: [{ setFlag: 'sq_koren_brak' }], options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'efter', speaker: 'sq_koren_sixten', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },

  // ---------------- sq_krabbkung
  {
    id: 'sq_krabbkung_gosta',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_krabbkung_gosta',
        redirect: [
          { if: done(KRAB), to: 'efter' },
          { if: all(active(KRAB), flag('sq_krabbkung_kungen_dod')), to: 'dod' },
          { if: active(KRAB), to: 'vantar' },
        ],
        options: [
          { id: 'odling', tone: 'question', next: 'odling' },
          { id: 'kung', tone: 'question', next: 'kung' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'odling', speaker: 'sq_krabbkung_gosta', options: [{ id: 'kung', tone: 'question', next: 'kung' }, { id: 'bye', tone: 'neutral' }] },
      {
        id: 'kung',
        speaker: 'sq_krabbkung_gosta',
        options: [
          { id: 'ja', tone: 'yes', effects: [{ startQuest: KRAB }], next: 'ok' },
          { id: 'familj', tone: 'question', next: 'familj' },
          { id: 'nej', tone: 'no' },
        ],
      },
      { id: 'familj', speaker: 'sq_krabbkung_gosta', options: [{ id: 'ja', tone: 'yes', effects: [{ startQuest: KRAB }], next: 'ok' }, { id: 'nej', tone: 'no' }] },
      { id: 'ok', speaker: 'sq_krabbkung_gosta', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'vantar',
        speaker: 'sq_krabbkung_gosta',
        options: [
          { id: 'lura', tone: 'sarcastic', if: { item: 'crab_shell', count: 3 }, check: { attr: 'cha', difficulty: 5, fail: 'genomskadad' }, effects: [{ take: 'crab_shell', count: 3 }, { caps: 120 }, outcome(KRAB, 'lurad'), { xp: 100 }], next: 'lurad' },
          { id: 'bevis', tone: 'neutral', if: flag('sq_krabbkung_spar_sett'), next: 'bevis' },
          { id: 'overtala', tone: 'question', check: { attr: 'cha', difficulty: 6, fail: 'envis' }, next: 'overtygad' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'bevis', speaker: 'sq_krabbkung_gosta', options: [{ id: 'ok', tone: 'yes', effects: [outcome(KRAB, 'kvar'), { caps: 40 }, { act: 'kind' }, { xp: 120 }], next: 'kvar' }] },
      { id: 'overtygad', speaker: 'sq_krabbkung_gosta', options: [{ id: 'ok', tone: 'yes', effects: [outcome(KRAB, 'kvar'), { caps: 40 }, { act: 'kind' }, { xp: 120 }], next: 'kvar' }] },
      { id: 'envis', speaker: 'sq_krabbkung_gosta', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'genomskadad', speaker: 'sq_krabbkung_gosta', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'lurad', speaker: 'sq_krabbkung_gosta', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'kvar', speaker: 'sq_krabbkung_gosta', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'dod', speaker: 'sq_krabbkung_gosta', options: [{ id: 'betald', tone: 'yes', effects: [{ caps: 120 }, outcome(KRAB, 'dod'), { faction: { id: 'flottan', delta: 3 } }, { xp: 100 }], next: 'betald' }] },
      { id: 'betald', speaker: 'sq_krabbkung_gosta', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'efter', speaker: 'sq_krabbkung_gosta', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'sq_krabbkung_tilda',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'sq_krabbkung_tilda',
        redirect: [
          { if: flag('sq_krabbkung_kungen_dod'), to: 'sorg' },
          { if: done(KRAB), to: 'efter' },
        ],
        options: [
          { id: 'varfor', tone: 'question', next: 'varfor' },
          { id: 'lova', tone: 'yes', effects: [{ setFlag: 'sq_krabbkung_lofte' }, { act: 'kind' }], next: 'lova' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'varfor', speaker: 'sq_krabbkung_tilda', options: [{ id: 'lova', tone: 'yes', effects: [{ setFlag: 'sq_krabbkung_lofte' }, { act: 'kind' }], next: 'lova' }, { id: 'bye', tone: 'neutral' }] },
      { id: 'lova', speaker: 'sq_krabbkung_tilda', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'sorg',
        speaker: 'sq_krabbkung_tilda',
        redirect: [{ if: flag('sq_krabbkung_lofte'), to: 'svek' }],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      { id: 'svek', speaker: 'sq_krabbkung_tilda', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'efter', speaker: 'sq_krabbkung_tilda', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },

  // ---------------- cq_rost
  {
    id: 'cq_rost_parley',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'player',
        redirect: [
          { if: done(ROST), to: 'tyst' },
          { if: flag('cq_rost_val'), to: 'tyst' },
          { if: flag('kaptenen_dod'), to: 'redan' },
          { if: not({ companion: 'rost', is: 'active' }), to: 'utan' },
        ],
        options: [{ id: 'vidare', tone: 'neutral', next: 'rost1' }],
      },
      { id: 'utan', speaker: 'player', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'tyst', speaker: 'player', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'redan',
        speaker: 'rost',
        effects: [{ setFlag: 'cq_rost_val', value: 'annat' }, outcome(ROST, 'nagon_annan'), { affinity: { id: 'rost', delta: 10 } }],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      { id: 'rost1', speaker: 'rost', options: [{ id: 'lyssna', tone: 'neutral', next: 'kapten1' }] },
      { id: 'kapten1', speaker: 'cq_rost_kaptenen', options: [{ id: 'lyssna', tone: 'neutral', next: 'kapten2' }] },
      { id: 'kapten2', speaker: 'cq_rost_kaptenen', options: [{ id: 'vidare', tone: 'neutral', next: 'val' }] },
      {
        id: 'val',
        speaker: 'rost',
        options: [
          { id: 'strid', tone: 'yes', effects: [{ setFlag: 'cq_rost_val', value: 'strid' }], next: 'strid' },
          { id: 'skam', tone: 'question', check: { attr: 'cha', difficulty: 7, fail: 'skam_fel' }, next: 'skam' },
          { id: 'ga', tone: 'no', next: 'ga' },
          { id: 'muta', tone: 'neutral', if: { caps: 300 }, next: 'muta' },
        ],
      },
      { id: 'strid', speaker: 'rost', options: [{ id: 'bye', tone: 'yes' }] },
      {
        id: 'skam',
        speaker: 'cq_rost_kaptenen',
        effects: [{ setFlag: 'cq_rost_val', value: 'annat' }, outcome(ROST, 'skammad'), { affinity: { id: 'rost', delta: 20 } }, { faction: { id: 'rostkrok', delta: -10 } }],
        options: [{ id: 'vidare', tone: 'neutral', next: 'skam2' }],
      },
      { id: 'skam2', speaker: 'rost', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'skam_fel', speaker: 'cq_rost_kaptenen', effects: [{ setFlag: 'cq_rost_val', value: 'strid' }], options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'ga',
        speaker: 'rost',
        options: [
          { id: 'insistera', tone: 'yes', check: { attr: 'cha', difficulty: 6, fail: 'ga_fel' }, next: 'ga_ok' },
          { id: 'strid', tone: 'neutral', effects: [{ setFlag: 'cq_rost_val', value: 'strid' }], next: 'strid' },
        ],
      },
      {
        id: 'ga_ok',
        speaker: 'rost',
        effects: [{ setFlag: 'cq_rost_val', value: 'annat' }, outcome(ROST, 'lat_bli'), { affinity: { id: 'rost', delta: 15 } }],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      { id: 'ga_fel', speaker: 'rost', effects: [{ setFlag: 'cq_rost_val', value: 'strid' }], options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'muta',
        speaker: 'cq_rost_kaptenen',
        options: [
          {
            id: 'betala',
            tone: 'yes',
            if: { caps: 300 },
            effects: [{ caps: -300 }, { setFlag: 'cq_rost_val', value: 'annat' }, outcome(ROST, 'landsflykt'), { act: 'bribe' }, { affinity: { id: 'rost', delta: 15 } }, { faction: { id: 'rostkrok', delta: 5 } }],
            next: 'muta2',
          },
          { id: 'tillbaka', tone: 'neutral', next: 'val' },
        ],
      },
      { id: 'muta2', speaker: 'rost', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'cq_rost_efter',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'player',
        redirect: [
          { if: done(ROST), to: 'tyst' },
          { if: not({ companion: 'rost', is: 'active' }), to: 'utan' },
        ],
        options: [{ id: 'vidare', tone: 'neutral', next: 'rost' }],
      },
      { id: 'utan', speaker: 'player', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'tyst', speaker: 'player', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'rost',
        speaker: 'rost',
        options: [
          { id: 'over', tone: 'neutral', effects: [outcome(ROST, 'hamnd'), { affinity: { id: 'rost', delta: 20 } }], next: 'over' },
          { id: 'kandes', tone: 'question', effects: [outcome(ROST, 'hamnd'), { affinity: { id: 'rost', delta: 15 } }], next: 'kandes' },
          { id: 'krok', tone: 'sarcastic', effects: [outcome(ROST, 'hamnd'), { affinity: { id: 'rost', delta: 5 } }, { act: 'greedy' }], next: 'krok' },
        ],
      },
      { id: 'over', speaker: 'rost', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'kandes', speaker: 'rost', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'krok', speaker: 'rost', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'cq_rost_kaptenen',
    start: 'start',
    nodes: [{ id: 'start', speaker: 'cq_rost_kaptenen', options: [{ id: 'bye', tone: 'neutral' }] }],
  },

  // ---------------- cq_vera
  {
    id: 'cq_vera_mappen',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'player',
        redirect: [
          { if: done(VERA), to: 'tyst' },
          { if: not({ companion: 'vera', is: 'active' }), to: 'utan' },
        ],
        options: [{ id: 'vidare', tone: 'neutral', next: 'vera1' }],
      },
      { id: 'utan', speaker: 'player', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'tyst', speaker: 'player', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'vera1', speaker: 'vera', options: [{ id: 'mappen', tone: 'question', next: 'mappen' }] },
      {
        id: 'mappen',
        speaker: 'vera',
        options: [
          { id: 'varfor', tone: 'question', next: 'varfor' },
          { id: 'dorren', tone: 'question', next: 'dorren' },
        ],
      },
      { id: 'varfor', speaker: 'vera', options: [{ id: 'dorren', tone: 'question', next: 'dorren' }] },
      {
        id: 'dorren',
        speaker: 'vera',
        options: [
          {
            id: 'oppna',
            tone: 'yes',
            check: { attr: 'cha', difficulty: 6, fail: 'vagrar' },
            effects: [{ setFlag: 'ark_backdoor' }, outcome(VERA, 'bakdorr'), { affinity: { id: 'vera', delta: 20 } }, { xp: 300 }],
            next: 'oppnad',
          },
          { id: 'radera', tone: 'neutral', effects: [outcome(VERA, 'raderad'), { affinity: { id: 'vera', delta: 15 } }, { xp: 250 }], next: 'raderad' },
          {
            id: 'tvinga',
            tone: 'no',
            check: { attr: 'tec', difficulty: 7, fail: 'tvinga_fel' },
            effects: [{ setFlag: 'ark_backdoor' }, outcome(VERA, 'tvingad'), { affinity: { id: 'vera', delta: -30 } }, { act: 'hack' }, { xp: 250 }],
            next: 'tvinga',
          },
          { id: 'senare', tone: 'neutral' },
        ],
      },
      { id: 'oppnad', speaker: 'vera', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'vagrar',
        speaker: 'vera',
        options: [
          { id: 'radera', tone: 'neutral', effects: [outcome(VERA, 'raderad'), { affinity: { id: 'vera', delta: 15 } }, { xp: 250 }], next: 'raderad' },
          {
            id: 'tvinga',
            tone: 'no',
            check: { attr: 'tec', difficulty: 7, fail: 'tvinga_fel' },
            effects: [{ setFlag: 'ark_backdoor' }, outcome(VERA, 'tvingad'), { affinity: { id: 'vera', delta: -30 } }, { act: 'hack' }, { xp: 250 }],
            next: 'tvinga',
          },
          { id: 'senare', tone: 'neutral' },
        ],
      },
      { id: 'raderad', speaker: 'vera', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'tvinga', speaker: 'player', options: [{ id: 'vidare', tone: 'neutral', next: 'tvinga2' }] },
      { id: 'tvinga2', speaker: 'vera', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'tvinga_fel',
        speaker: 'player',
        effects: [{ affinity: { id: 'vera', delta: -10 } }],
        options: [
          { id: 'radera', tone: 'neutral', effects: [outcome(VERA, 'raderad'), { affinity: { id: 'vera', delta: 15 } }, { xp: 250 }], next: 'raderad' },
          { id: 'senare', tone: 'neutral' },
        ],
      },
    ],
  },

  // ---------------- cq_orca
  {
    id: 'cq_orca_minne',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'player',
        redirect: [
          { if: done(ORCA), to: 'tyst' },
          { if: not({ companion: 'orca', is: 'active' }), to: 'utan' },
        ],
        options: [{ id: 'vidare', tone: 'neutral', next: 'o1' }],
      },
      { id: 'utan', speaker: 'player', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'tyst', speaker: 'player', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'o1',
        speaker: 'orca',
        options: [
          { id: 'spela', tone: 'yes', next: 'sol' },
          { id: 'fraga', tone: 'question', next: 'fraga' },
        ],
      },
      { id: 'fraga', speaker: 'orca', options: [{ id: 'spela', tone: 'yes', next: 'sol' }] },
      { id: 'sol', speaker: 'player', options: [{ id: 'vidare', tone: 'neutral', next: 'val' }] },
      {
        id: 'val',
        speaker: 'orca',
        options: [
          { id: 'ren', tone: 'yes', check: { attr: 'tec', difficulty: 6, fail: 'larm' }, effects: [outcome(ORCA, 'fri'), { affinity: { id: 'orca', delta: 25 } }, { act: 'hack' }, { xp: 300 }], next: 'ren' },
          { id: 'larm', tone: 'neutral', next: 'larm' },
          { id: 'behall', tone: 'no', effects: [outcome(ORCA, 'behallen'), { affinity: { id: 'orca', delta: 5 } }, { xp: 200 }], next: 'behall' },
          { id: 'vill', tone: 'question', if: not(flag('cq_orca_fragad')), next: 'vill' },
        ],
      },
      {
        id: 'vill',
        speaker: 'orca',
        effects: [{ setFlag: 'cq_orca_fragad' }, { affinity: { id: 'orca', delta: 5 } }],
        options: [
          { id: 'ren', tone: 'yes', check: { attr: 'tec', difficulty: 6, fail: 'larm' }, effects: [outcome(ORCA, 'fri'), { affinity: { id: 'orca', delta: 25 } }, { act: 'hack' }, { xp: 300 }], next: 'ren' },
          { id: 'larm', tone: 'neutral', next: 'larm' },
          { id: 'behall', tone: 'no', effects: [outcome(ORCA, 'behallen'), { affinity: { id: 'orca', delta: 5 } }, { xp: 200 }], next: 'behall' },
        ],
      },
      { id: 'ren', speaker: 'orca', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'larm',
        speaker: 'orca',
        effects: [{ setFlag: 'cq_orca_larm' }, outcome(ORCA, 'fri'), { affinity: { id: 'orca', delta: 20 } }, { xp: 250 }],
        options: [{ id: 'bye', tone: 'neutral' }],
      },
      { id: 'behall', speaker: 'orca', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },

  // ---------------- cq_maren
  {
    id: 'cq_maren_ylva',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'cq_maren_ylva',
        redirect: [
          { if: flag('cq_maren_ylva_vill'), to: 'redo' },
          { if: not({ companion: 'maren', is: 'active' }), to: 'utan' },
        ],
        options: [{ id: 'vidare', tone: 'neutral', next: 'm1' }],
      },
      { id: 'utan', speaker: 'cq_maren_ylva', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'redo', speaker: 'cq_maren_ylva', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'm1', speaker: 'maren', options: [{ id: 'vidare', tone: 'neutral', next: 'y2' }] },
      {
        id: 'y2',
        speaker: 'cq_maren_ylva',
        options: [
          { id: 'mar', tone: 'question', next: 'mar' },
          { id: 'folj', tone: 'yes', check: { attr: 'cha', difficulty: 6, fail: 'nej' }, next: 'ja' },
          { id: 'stanna', tone: 'neutral', next: 'stanna' },
        ],
      },
      {
        id: 'mar',
        speaker: 'cq_maren_ylva',
        options: [
          { id: 'folj', tone: 'yes', check: { attr: 'cha', difficulty: 6, fail: 'nej' }, next: 'ja' },
          { id: 'stanna', tone: 'neutral', next: 'stanna' },
        ],
      },
      { id: 'ja', speaker: 'cq_maren_ylva', effects: [{ setFlag: 'cq_maren_ylva_vill' }], options: [{ id: 'vidare', tone: 'neutral', next: 'ja2' }] },
      { id: 'ja2', speaker: 'maren', options: [{ id: 'bye', tone: 'yes' }] },
      { id: 'nej', speaker: 'cq_maren_ylva', options: [{ id: 'stanna', tone: 'neutral', next: 'stanna' }, { id: 'bye', tone: 'neutral' }] },
      { id: 'stanna', speaker: 'maren', effects: [outcome(MAREN, 'stannar'), { affinity: { id: 'maren', delta: 15 } }, { xp: 200 }], options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'cq_maren_profet',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'fl_barn_profet',
        redirect: [{ if: not({ companion: 'maren', is: 'active' }), to: 'utan' }],
        options: [
          { id: 'konfrontera', tone: 'no', if: all(active(MAREN), not(done(MAREN))), next: 'konfront' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      { id: 'utan', speaker: 'fl_barn_profet', options: [{ id: 'bye', tone: 'neutral' }] },
      {
        id: 'konfront',
        speaker: 'maren',
        options: [
          { id: 'forsamling', tone: 'question', check: { attr: 'cha', difficulty: 7, fail: 'vrede' }, next: 'viker' },
          { id: 'hota', tone: 'no', next: 'vrede' },
          { id: 'bye', tone: 'neutral' },
        ],
      },
      {
        id: 'viker',
        speaker: 'fl_barn_profet',
        effects: [outcome(MAREN, 'konfrontation'), { faction: { id: 'barn', delta: -15 } }, { affinity: { id: 'maren', delta: 20 } }, { xp: 300 }],
        options: [{ id: 'vidare', tone: 'neutral', next: 'viker2' }],
      },
      { id: 'viker2', speaker: 'maren', options: [{ id: 'bye', tone: 'neutral' }] },
      { id: 'vrede', speaker: 'fl_barn_profet', effects: [{ setFlag: 'cq_maren_strid' }], options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
  {
    id: 'cq_maren_trumma',
    start: 'start',
    nodes: [
      {
        id: 'start',
        speaker: 'player',
        options: [
          { id: 'ga', tone: 'yes', effects: [outcome(MAREN, 'tyst'), { affinity: { id: 'maren', delta: 25 } }, { act: 'help' }, { xp: 300 }], next: 'ute' },
          { id: 'vanta', tone: 'neutral' },
        ],
      },
      { id: 'ute', speaker: 'maren', options: [{ id: 'bye', tone: 'neutral' }] },
    ],
  },
];

// ---------------------------------------------------------------- NPCs
const npc = (id: string, faction: string, body: 'm' | 'f', skin: number, hair: number, hairColor: number, outfit: string, height?: number, dialogue = id): NpcDef => ({
  id,
  faction,
  model: { body, skin, hair, hairColor, outfit, ...(height ? { height } : {}) },
  dialogue,
});

const npcs: NpcDef[] = [
  npc('sq_luftskepp_dagny', 'flottan', 'f', 2, 1, 4, 'fisher'),
  npc('sq_luftskepp_ek', 'konsortiet', 'm', 0, 0, 1, 'consortium', 1.04),
  npc('sq_ubaten_bjarne', 'flottan', 'm', 3, 0, 4, 'brute', 1.1),
  npc('sq_ubaten_lind', 'flottan', 'm', 1, 3, 4, 'diver'),
  npc('sq_ubaten_moa', 'flottan', 'f', 4, 2, 0, 'diver', 0.96),
  npc('sq_ubaten_tor', 'konsortiet', 'm', 0, 1, 2, 'consortium'),
  npc('sq_brev_algot', 'flottan', 'm', 1, 3, 4, 'flottan', 0.95),
  npc('sq_brev_saga', 'flottan', 'f', 2, 2, 3, 'farmer'),
  npc('sq_brev_ruben', 'rostkrok', 'm', 3, 1, 1, 'raider'),
  npc('sq_brev_henrik', 'flottan', 'm', 0, 2, 2, 'farmer'),
  npc('sq_tvillingar_ivar', 'flottan', 'm', 2, 1, 0, 'fisher'),
  npc('sq_tvillingar_idun', 'rostkrok', 'f', 2, 1, 0, 'rost'),
  npc('sq_tvillingar_harald', 'rostkrok', 'm', 1, 0, 1, 'brute', 1.12),
  npc('sq_koren_ulla', 'flottan', 'f', 0, 3, 4, 'farmer', 0.92),
  npc('sq_koren_sixten', 'barn', 'm', 1, 0, 3, 'deepchild'),
  npc('sq_krabbkung_gosta', 'flottan', 'm', 4, 2, 1, 'farmer'),
  npc('sq_krabbkung_tilda', 'flottan', 'f', 4, 1, 1, 'fisher', 0.75),
  npc('cq_rost_kaptenen', 'rostkrok', 'm', 1, 3, 4, 'captain', 1.06),
  npc('cq_maren_ylva', 'barn', 'f', 0, 2, 3, 'deepchild', 0.8),
];

// ---------------------------------------------------------------- items
const items: ItemDef[] = [
  questItem('sq_luftskepp_skrivaren', '◘', 2),
  questItem('sq_ubaten_karna', '◈', 4),
  questItem('sq_brev_liv', '✉'),
  questItem('sq_brev_elin', '✉'),
  questItem('sq_brev_bekannelse', '✉'),
  questItem('sq_brev_algots', '✉'),
  questItem('sq_tvillingar_pump', '⚙', 6),
  questItem('sq_koren_notbok', '♪', 0.5),
  questItem('sq_koren_inspelning', '♫', 0),
];

// ---------------------------------------------------------------- placements
const tape = (n: number, at: string, offset: [number, number, number]): PlacementDef => ({
  id: `tape_${String(n).padStart(2, '0')}`,
  kind: 'note',
  look: 'tape',
  at,
  offset,
  effects: [{ addFlag: 'halcyon_tapes', value: 1 }],
});
const lapp = (id: string, at: string, offset: [number, number, number]): PlacementDef => ({ id: `sideb_lapp_${id}`, kind: 'note', at, offset });

const placements: PlacementDef[] = [
  // sq_luftskepp
  { id: 'sq_luftskepp_dagny', kind: 'npc', npc: 'sq_luftskepp_dagny', at: 'storm_camp', offset: [-6, 0, 4] },
  { id: 'sq_luftskepp_ek', kind: 'npc', npc: 'sq_luftskepp_ek', at: 'storm_camp', offset: [7, 0, -5] },
  {
    id: 'sq_luftskepp_skrivare',
    kind: 'object',
    look: 'beacon',
    at: 'storm_gondola',
    dialogue: 'sq_luftskepp_skrivare',
    repeat: true,
    if: all(active(LUFT), not(flag('sq_luftskepp_tagen'))),
  },

  // sq_ubaten
  { id: 'sq_ubaten_bjarne', kind: 'npc', npc: 'sq_ubaten_bjarne', at: 'djupet_buoy', offset: [8, 0, 3], if: not(flag('sq_ubaten_brak')) },
  { id: 'sq_ubaten_lind', kind: 'npc', npc: 'sq_ubaten_lind', at: 'djupet_sub_int', if: not(done(UBAT)) },
  { id: 'sq_ubaten_moa', kind: 'npc', npc: 'sq_ubaten_moa', at: 'djupet_sub_int', if: not(done(UBAT)) },
  { id: 'sq_ubaten_tor', kind: 'npc', npc: 'sq_ubaten_tor', at: 'djupet_sub_int', if: not(done(UBAT)) },
  { id: 'sq_ubaten_last', kind: 'object', look: 'crate', at: 'djupet_sub_int', if: active(UBAT), effects: [{ give: 'sq_ubaten_karna' }] },
  {
    id: 'sq_ubaten_pramlag',
    kind: 'enemy',
    enemy: 'raider',
    count: 3,
    tag: 'sq_ubaten_pramlag',
    level: 15,
    at: 'djupet_buoy',
    offset: [10, 0, 0],
    if: all(flag('sq_ubaten_brak'), not(flag('sq_ubaten_kranfri'))),
  },
  {
    id: 'sq_ubaten_kran',
    kind: 'object',
    look: 'console',
    at: 'djupet_buoy',
    offset: [9, 0, 5],
    if: all(flag('sq_ubaten_kranfri'), not(flag('sq_ubaten_lyft')), active(UBAT)),
    effects: [{ setFlag: 'sq_ubaten_lyft' }],
  },

  // sq_brev
  { id: 'sq_brev_algot', kind: 'npc', npc: 'sq_brev_algot', at: 'kransjon_market', offset: [-8, 0, 6] },
  { id: 'sq_brev_saga', kind: 'npc', npc: 'sq_brev_saga', at: 'takbyn', offset: [5, 0, -6] },
  { id: 'sq_brev_ruben', kind: 'npc', npc: 'sq_brev_ruben', at: 'sankan_stash', offset: [2, 0, 2], if: not({ flag: 'sq_brev_utfall', eq: 'ruben_gar' }) },
  { id: 'sq_brev_ruben_takbyn', kind: 'npc', npc: 'sq_brev_ruben', at: 'takbyn', offset: [8, 0, -8], if: { flag: 'sq_brev_utfall', eq: 'ruben_gar' } },
  { id: 'sq_brev_henrik', kind: 'npc', npc: 'sq_brev_henrik', at: 'kelp_greenhouse', offset: [4, 0, -3] },
  { id: 'sq_brev_hitta_liv', kind: 'item', item: 'sq_brev_liv', at: 'ferry_wreck', offset: [3, 0, -2], if: active(BREV) },
  { id: 'sq_brev_hitta_elin', kind: 'item', item: 'sq_brev_elin', at: 'glas_plaza_wreck', offset: [-2, 0, 3], if: active(BREV) },
  { id: 'sq_brev_hitta_bekannelse', kind: 'item', item: 'sq_brev_bekannelse', at: 'sankan_viaduct', offset: [4, 0, 4], if: active(BREV) },
  { id: 'sq_brev_hitta_algots', kind: 'item', item: 'sq_brev_algots', at: 'rost_crane', offset: [-3, 0, -4], if: active(BREV) },

  // sq_tvillingar
  { id: 'sq_tvillingar_ivar', kind: 'npc', npc: 'sq_tvillingar_ivar', at: 'rost_drydock', offset: [5, 0, 2], if: not(done(TVIL)) },
  { id: 'sq_tvillingar_idun', kind: 'npc', npc: 'sq_tvillingar_idun', at: 'rost_crane', offset: [4, 0, 3], if: not(done(TVIL)) },
  { id: 'sq_tvillingar_harald', kind: 'npc', npc: 'sq_tvillingar_harald', at: 'rost_crane', offset: [-6, 0, 5], if: not(flag('sq_tvillingar_garden_fri')) },
  {
    id: 'sq_tvillingar_pumplada',
    kind: 'object',
    look: 'crate',
    at: 'rost_yard',
    offset: [6, 0, -6],
    if: all(active(TVIL), not({ item: 'sq_tvillingar_pump' })),
    effects: [{ give: 'sq_tvillingar_pump' }, { act: 'steal' }],
  },

  // sq_koren
  { id: 'sq_koren_ulla', kind: 'npc', npc: 'sq_koren_ulla', at: 'kelp_stash', offset: [3, 0, 1] },
  { id: 'sq_koren_sixten', kind: 'npc', npc: 'sq_koren_sixten', at: 'kelp_crypt', if: not(flag('sq_koren_brak')) },
  { id: 'sq_koren_orgel', kind: 'object', look: 'relic', at: 'kelp_crypt', dialogue: 'sq_koren_orgel', repeat: true, if: all(active(KOR), { tide: 'low' }) },
  { id: 'sq_koren_notboken', kind: 'object', look: 'relic', at: 'kelp_crypt', if: active(KOR), effects: [{ give: 'sq_koren_notbok' }] },
  { id: 'sq_koren_trogna', kind: 'enemy', enemy: 'deep_child', count: 3, tag: 'sq_koren_trogna', level: 12, at: 'kelp_crypt', if: flag('sq_koren_brak') },

  // sq_krabbkung
  { id: 'sq_krabbkung_gosta', kind: 'npc', npc: 'sq_krabbkung_gosta', at: 'crab_flats', offset: [6, 0, 6] },
  { id: 'sq_krabbkung_tilda', kind: 'npc', npc: 'sq_krabbkung_tilda', at: 'crab_flats', offset: [8, 0, 4] },
  {
    id: 'sq_krabbkung_kungen',
    kind: 'enemy',
    enemy: 'mudcrab',
    count: 1,
    tag: 'sq_krabbkung_kungen',
    level: 12,
    at: 'crab_flats',
    offset: [-10, 0, -8],
    if: all(active(KRAB), not(flag('sq_krabbkung_kungen_dod'))),
  },
  { id: 'sq_krabbkung_spar', kind: 'note', at: 'crab_flats', offset: [-8, 0, -12], if: active(KRAB), effects: [{ setFlag: 'sq_krabbkung_spar_sett' }] },

  // cq_rost
  { id: 'cq_rost_radio', kind: 'object', look: 'radio', at: 'rost_fortress', offset: [-35, 0, 25], dialogue: 'cq_rost_parley', repeat: true, if: atStage(ROST, 20) },
  { id: 'cq_rost_kroken', kind: 'object', look: 'relic', at: 'rost_fortress', offset: [0, 0, 4], dialogue: 'cq_rost_efter', repeat: true, if: atStage(ROST, 40) },

  // cq_vera
  { id: 'cq_vera_terminal', kind: 'object', look: 'console', at: 'storm_relay', offset: [-4, 0, 3], dialogue: 'cq_vera_mappen', repeat: true, if: atStage(VERA, 20) },

  // cq_orca
  { id: 'cq_orca_konsol', kind: 'object', look: 'console', at: 'glas_dronehub', offset: [5, 0, -4], dialogue: 'cq_orca_minne', repeat: true, if: atStage(ORCA, 20) },
  { id: 'cq_orca_larm', kind: 'enemy', enemy: 'kamikaze_drone', count: 3, tag: 'cq_orca_larm', at: 'glas_dronehub', offset: [0, 4, 0], if: all(flag('cq_orca_larm'), active(ORCA)) },

  // cq_maren
  { id: 'cq_maren_ylva', kind: 'npc', npc: 'cq_maren_ylva', at: 'kelp_crypt', if: all(active(MAREN), not(done(MAREN))) },
  { id: 'cq_maren_profet', kind: 'npc', npc: 'fl_barn_profet', dialogue: 'cq_maren_profet', at: 'kelp_crypt', if: all(active(MAREN), not(flag('cq_maren_strid'))) },
  {
    id: 'cq_maren_trumma',
    kind: 'object',
    look: 'grave',
    at: 'kelp_crypt',
    dialogue: 'cq_maren_trumma',
    repeat: true,
    if: all(active(MAREN), not(done(MAREN)), flag('cq_maren_ylva_vill'), { tide: 'low' }),
  },
  { id: 'cq_maren_trogna', kind: 'enemy', enemy: 'deep_child', count: 4, tag: 'cq_maren_trogna', level: 13, at: 'kelp_crypt', if: all(flag('cq_maren_strid'), active(MAREN)) },

  // HALCYON tapes – one or more per zone
  tape(1, 'kranen', [-11, 5.4, 4]), // on the warehouse roof under the crane
  tape(2, 'drone_mast', [-4, 0, 3]),
  tape(3, 'glas_offices', [0, 0, 0]),
  tape(4, 'glas_helipad', [5, 0, -3]),
  tape(5, 'sankan_metro', [0, 0, 0]),
  tape(6, 'sankan_pump', [0, 0, 0]),
  tape(7, 'rost_hull', [0, 0, 0]),
  tape(8, 'kelp_wreck', [2, 0, -3]),
  tape(9, 'halcyon_lab', [0, 0, 0]),
  tape(10, 'abyss_lab', [0, 0, 0]),
  tape(11, 'arken_wreck', [-3, 0, 2]),
  tape(12, 'storm_wreck', [4, 0, 3]),

  // environmental notes
  lapp('buss', 'bus_wreck', [2, 0, 1]),
  lapp('utkik', 'rust_lookout', [-3, 0, 2]),
  lapp('hogalagret', 'glas_camp', [4, 0, -2]),
  lapp('perrong', 'sankan_station', [-2, 0, 4]),
  lapp('fyren', 'rost_lighthouse', [3, 0, 3]),
  lapp('kylskap', 'kelp_nest', [-4, 0, -2]),
  lapp('boj', 'djupet_buoy', [-3, 0, -3]),
  lapp('ymer', 'rost_ship', [5, 0, 2]),
  lapp('riggen', 'djupet_rig', [-5, 0, 1]),
  lapp('fyrljus', 'storm_lighthouse', [6, 0, -4]),
];

// ---------------------------------------------------------------- epilogue
const epi = (quest: string, value: string) => ({ id: `${quest}_${value}`, if: { flag: `${quest}_utfall`, eq: value } as Condition });

const epilogue: StoryModule['epilogue'] = [
  ...['sanning', 'kopia', 'salt', 'storm'].map((v) => epi(LUFT, v)),
  ...['alla', 'tva', 'tor_kvar', 'lasten'].map((v) => epi(UBAT, v)),
  ...['bekannelse', 'ruben_gar', 'tystnad', 'utpressning'].map((v) => epi(BREV, v)),
  ...['tillsammans', 'skilda', 'forrad'].map((v) => epi(TVIL, v)),
  ...['inspelning', 'tystad', 'sanning', 'under'].map((v) => epi(KOR, v)),
  ...['dod', 'kvar', 'lurad'].map((v) => epi(KRAB, v)),
  ...['hamnd', 'skammad', 'lat_bli', 'landsflykt', 'nagon_annan'].map((v) => epi(ROST, v)),
  ...['bakdorr', 'tvingad', 'raderad'].map((v) => epi(VERA, v)),
  ...['fri', 'behallen'].map((v) => epi(ORCA, v)),
  ...['tyst', 'konfrontation', 'strid', 'stannar'].map((v) => epi(MAREN, v)),
  { id: 'halcyon_tapes_alla', if: { flag: 'halcyon_tapes', gte: 12 } },
];

export const story: StoryModule = { quests, dialogues, placements, npcs, items, epilogue };
