/**
 * The four companions. Their NPC entries (model, dialogue) are in npcs.ts;
 * text in i18n `npcs.<id>`, `dlg.<id>.*` and `companion.<id>.*`.
 * Affinity is −100..100; perk at ≥ 75; they leave at ≤ −50.
 */
import type { CompanionDef } from './types';

export const COMPANIONS: CompanionDef[] = [
  {
    // Ex-raider mechanic. Hits things with a wrench, has opinions about money.
    id: 'rost',
    role: 'melee',
    health: 180,
    armor: { ballistic: 12, energy: 4 },
    speed: 5.2,
    attack: { damage: 22, type: 'ballistic', range: 2.2, rate: 1.1, melee: true },
    carry: 80,
    likes: { greedy: 3, bribe: 2, lockpick: 1, steal: 2, scrap: 2, build: 1, kill_machine: 1, chem: 1, kind: -1, kill_innocent: -3, side_konsortiet: -4, side_flottan: 2 },
    perk: { 'dmg.melee': 0.2, 'dr.ballistic': 6 },
    active: { carry: 25 },
    found: { at: 'kransjon_market', offset: [6, 0.4, -3] },
    quest: 'cq_rost',
  },
  {
    // Information broker on the tanker. Knows everything, shoots from the dark.
    id: 'vera',
    role: 'stealth',
    health: 120,
    armor: { ballistic: 6, energy: 6 },
    speed: 5,
    attack: { damage: 18, type: 'ballistic', range: 40, rate: 0.9, sound: 'rifle' },
    carry: 50,
    likes: { hack: 3, lockpick: 2, bribe: 2, kind: 1, greedy: 1, steal: -1, cruel: -2, kill_innocent: -3, chem: -1, side_tidvakt: -2, side_barn: -3 },
    perk: { sneak: 0.15, hack: 1 },
    active: { lock: 1 },
    found: { at: 'vera_tanker', offset: [0, 0, -6] },
    quest: 'cq_vera',
  },
  {
    // A reprogrammed Consortium drone. Dives, scans, zaps.
    id: 'orca',
    role: 'drone',
    health: 140,
    armor: { ballistic: 10, energy: 10, toxin: 100 },
    speed: 6,
    attack: { damage: 12, type: 'electric', range: 25, rate: 1.4, sound: 'arc', tracer: '#7ff0ff' },
    dives: true,
    carry: 40,
    likes: { build: 2, scrap: 2, hack: 1, help: 2, kill_creature: 1, kill_machine: -2, cruel: -1, chem: -1, side_konsortiet: -2, side_flottan: 1 },
    perk: { oxygen: 30, safeDepth: 8, swimSpeed: 0.15 },
    active: { safeDepth: 4 },
    found: { at: 'glas_dronehub', offset: [3, 0.3, 3] },
    quest: 'cq_orca',
  },
  {
    // Doctor, defector from the Deep's Children. Patches you up, disapproves.
    id: 'maren',
    role: 'medic',
    health: 130,
    armor: { ballistic: 6, energy: 4, toxin: 40 },
    speed: 4.8,
    attack: { damage: 12, type: 'ballistic', range: 28, rate: 1, sound: 'pistol' },
    carry: 60,
    likes: { kind: 3, help: 3, build: 1, cruel: -3, kill_innocent: -4, greedy: -2, chem: -2, steal: -1, side_barn: -3, side_flottan: 2 },
    perk: { toxinImmune: 1 },
    active: { heal: 0.25 },
    found: { at: 'kelp_greenhouse', offset: [-3, 0, 2] },
    quest: 'cq_maren',
  },
];

/** Affinity thresholds. */
/** Affinity at which a recruited companion's personal quest starts. */
export const COMPANION_QUEST_AT = 40;
export const AFFINITY_PERK = 75;
export const AFFINITY_LEAVE = -50;

/**
 * Modules built at the electronics bench and installed in ORCA-7 through its
 * dialogue. `guard` cuts damage taken, `dmg` adds to its attacks, `stats`
 * apply to the player while ORCA travels with you.
 */
export const ORCA_MODS: Record<string, { guard?: number; dmg?: number; stats?: Record<string, number> }> = {
  orca_mod_armor: { guard: 0.4 },
  orca_mod_arc: { dmg: 0.5 },
  orca_mod_sonar: { stats: { 'attr.per': 1, safeDepth: 6 } },
};

/** Summed effect of a companion's installed modules. */
export function modEffect(mods: string[] | undefined): { guard: number; dmg: number; stats: Record<string, number> } {
  const out = { guard: 0, dmg: 0, stats: {} as Record<string, number> };
  for (const m of mods ?? []) {
    const d = ORCA_MODS[m];
    if (!d) continue;
    out.guard += d.guard ?? 0;
    out.dmg += d.dmg ?? 0;
    for (const [k, v] of Object.entries(d.stats ?? {})) out.stats[k] = (out.stats[k] ?? 0) + v;
  }
  return out;
}
