/**
 * Djuphavsdräkten: an exoskeleton diving suit run on core cells. Six parts
 * (one per limb) in three marks, each with its own durability and one mod slot.
 * Logic: game/suit.ts. Texts: i18n/sv/suit.ts.
 */
import type { Component, DamageType, ItemDef } from './types';

/** Suit slots line up with the player's limbs (hits land on a limb). */
export const SUIT_SLOTS = ['head', 'torso', 'armL', 'armR', 'legL', 'legR'] as const;
export type SuitSlot = (typeof SUIT_SLOTS)[number];
export type SuitMark = 1 | 2 | 3;

export interface SuitPartDef {
  /** Item id (the part lies in the inventory as an item). */
  id: string;
  slot: SuitSlot;
  mark: SuitMark;
  hp: number;
  dr: Partial<Record<DamageType, number>>;
  /** Extra stats while the part is on, powered and intact. */
  stats?: Record<string, number>;
  /** Components for a full repair from zero (scaled by damage). */
  repair: Partial<Record<Component, number>>;
}

export interface SuitModDef {
  id: string;
  slots: SuitSlot[];
  stats?: Record<string, number>;
  dr?: Partial<Record<DamageType, number>>;
  cost: Partial<Record<Component, number>>;
  /** Rustmästare (armorer) rank needed to fit it. */
  armorer?: number;
}

/** What the powered frame itself gives, whatever parts are on. */
export const SUIT_FRAME = {
  /** Servos carry the load. */
  carry: 120,
  /** Servo-driven fists and blades. */
  melee: 0.4,
  /** Swim speed from the jets (core drain goes up while swimming). */
  swimSpeed: 0.7,
  /** Walking is heavier. */
  walkMul: 0.85,
} as const;

/** Sealed helmet + torso: the suit has its own air and holds pressure. */
export const SUIT_SEALED = { safeDepth: 140, oxygen: 600, toxinImmune: 1 } as const;

/** Core drain per second of game play (a cell holds 100). */
export const CORE_DRAIN = { idle: 0.06, move: 0.12, swim: 0.25 } as const;

const MARK_MUL: Record<SuitMark, number> = { 1: 1, 2: 1.6, 3: 2.3 };
const BASE: Record<SuitSlot, { hp: number; dr: Record<DamageType, number> }> = {
  head: { hp: 60, dr: { ballistic: 3, energy: 2, toxin: 6, electric: 2 } },
  torso: { hp: 90, dr: { ballistic: 6, energy: 4, toxin: 6, electric: 3 } },
  armL: { hp: 55, dr: { ballistic: 2, energy: 1, toxin: 2, electric: 1 } },
  armR: { hp: 55, dr: { ballistic: 2, energy: 1, toxin: 2, electric: 1 } },
  legL: { hp: 65, dr: { ballistic: 3, energy: 2, toxin: 2, electric: 1 } },
  legR: { hp: 65, dr: { ballistic: 3, energy: 2, toxin: 2, electric: 1 } },
};
const REPAIR: Record<SuitMark, Partial<Record<Component, number>>> = {
  1: { steel: 4, rubber: 1, glue: 1 },
  2: { steel: 4, aluminium: 2, rubber: 1, circuitry: 1 },
  3: { steel: 3, alloy: 1, aluminium: 2, circuitry: 1 },
};
const MARK_EXTRA: Record<SuitMark, Partial<Record<SuitSlot, Record<string, number>>>> = {
  1: {},
  2: { torso: { carry: 20 }, legL: { swimSpeed: 0.05 }, legR: { swimSpeed: 0.05 } },
  3: { head: { 'attr.ins': 1 }, torso: { carry: 40, coreDrain: -0.1 }, armL: { 'dmg.melee': 0.1 }, armR: { 'dmg.melee': 0.1 }, legL: { swimSpeed: 0.1 }, legR: { swimSpeed: 0.1 } },
};

export const SUIT_PARTS: SuitPartDef[] = ([1, 2, 3] as SuitMark[]).flatMap((mark) =>
  SUIT_SLOTS.map((slot) => {
    const b = BASE[slot];
    const m = MARK_MUL[mark];
    const dr: Partial<Record<DamageType, number>> = {};
    for (const [k, v] of Object.entries(b.dr) as [DamageType, number][]) dr[k] = Math.round(v * m);
    return { id: `suit_m${mark}_${slot}`, slot, mark, hp: Math.round(b.hp * m), dr, stats: MARK_EXTRA[mark][slot], repair: REPAIR[mark] };
  }),
);

export const SUIT_MODS: SuitModDef[] = [
  { id: 'sm_head_lamp', slots: ['head'], stats: { 'attr.ins': 1 }, cost: { glass: 2, copper: 2, battery: 1 } },
  { id: 'sm_head_sonar', slots: ['head'], stats: { 'attr.pre': 2, crit: 0.03 }, cost: { circuitry: 2, copper: 2, fiberoptics: 1 }, armorer: 2 },
  { id: 'sm_head_scrubber', slots: ['head'], stats: { safeDepth: 60, 'dr.toxin': 10 }, cost: { rubber: 3, chemicals: 2, plastic: 2 }, armorer: 1 },
  { id: 'sm_torso_plating', slots: ['torso'], dr: { ballistic: 8, energy: 4 }, cost: { steel: 6, glue: 2 }, armorer: 1 },
  { id: 'sm_torso_coreloop', slots: ['torso'], stats: { coreDrain: -0.3 }, cost: { copper: 4, circuitry: 2, corecell: 1 }, armorer: 3 },
  { id: 'sm_torso_insulation', slots: ['torso'], dr: { electric: 15 }, cost: { rubber: 5, cloth: 2 }, armorer: 1 },
  { id: 'sm_arm_hydraulic', slots: ['armL', 'armR'], stats: { 'dmg.melee': 0.25 }, cost: { steel: 3, rubber: 2, chemicals: 1 }, armorer: 1 },
  { id: 'sm_arm_stabiliser', slots: ['armL', 'armR'], stats: { crit: 0.03, 'attr.pre': 1 }, cost: { aluminium: 2, circuitry: 1 }, armorer: 2 },
  { id: 'sm_leg_jets', slots: ['legL', 'legR'], stats: { swimSpeed: 0.2, coreDrain: 0.1 }, cost: { aluminium: 3, copper: 2, plastic: 2 }, armorer: 1 },
  { id: 'sm_leg_anchor', slots: ['legL', 'legR'], dr: { ballistic: 4 }, stats: { carry: 25 }, cost: { steel: 5, rubber: 1 } },
];

export const SUIT_PART = new Map(SUIT_PARTS.map((p) => [p.id, p]));
export const SUIT_MOD = new Map(SUIT_MODS.map((m) => [m.id, m]));

const ICON: Record<SuitSlot, string> = { head: '◓', torso: '▣', armL: '◧', armR: '◨', legL: '▙', legR: '▟' };
const WEIGHT: Record<SuitSlot, number> = { head: 6, torso: 14, armL: 7, armR: 7, legL: 9, legR: 9 };

/** Inventory items for the parts and the core cell charge. */
export const SUIT_ITEMS: ItemDef[] = SUIT_PARTS.map((p) => ({ id: p.id, category: 'misc', weight: WEIGHT[p.slot], value: Math.round(60 * MARK_MUL[p.mark] * (p.slot === 'torso' ? 2 : 1)), icon: ICON[p.slot] }));
