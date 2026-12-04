/**
 * The serialisable game state. Everything that must survive a save/load lives
 * here as plain JSON-compatible data; runtime-only objects (meshes, AI state)
 * are rebuilt from it. Systems read and mutate this object directly.
 */
import type { Difficulty } from '../core/Settings';

export type AttributeId = 'str' | 'end' | 'pre' | 'tec' | 'cha' | 'ins';
export const ATTRIBUTES: readonly AttributeId[] = ['str', 'end', 'pre', 'tec', 'cha', 'ins'];

export interface Appearance {
  skin: number;
  hair: number;
  hairColor: number;
  scar: boolean;
}

export interface CompanionState {
  affinity: number;
  recruited: boolean;
  /** Travelling with the player right now. */
  active: boolean;
  /** Affinity perk unlocked (kept even if affinity drops later). */
  perk?: boolean;
  /** Left over a disagreement (affinity ≤ −50); won't rejoin until it recovers. */
  left?: boolean;
  /** Items the companion carries for the player. */
  inv?: ItemStack[];
  /** Orders: following, or waiting where told. */
  waiting?: boolean;
  /** Where they wait or live when not travelling: [x, y, z]. */
  at?: [number, number, number];
  /** ORCA-7 modules installed at the electronics bench. */
  mods?: string[];
}

export interface ItemStack {
  /** Item definition id from src/data. */
  id: string;
  count: number;
  /** Per-instance data: installed mods, condition, legendary effect… */
  mods?: Record<string, string>;
  condition?: number;
  legendary?: string;
  /** Equipped instance tag: 'weapon' or an armor slot (under, outfit, head, chest, armL, armR, legL, legR). */
  eq?: string;
}

/** Remaining contents and restock time of a merchant. */
export interface VendorState {
  items: ItemStack[];
  caps: number;
  /** Game time of the next restock. */
  restockAt: number;
}

export interface QuestState {
  stage: number;
  /** Completed objective ids at the current stage. */
  done: string[];
  status: 'active' | 'completed' | 'failed';
  startedAt: number;
}

export interface PlayerState {
  name: string;
  appearance: Appearance;
  attributes: Record<AttributeId, number>;
  level: number;
  xp: number;
  perkPoints: number;
  perks: Record<string, number>;
  hp: number;
  toxin: number;
  focus: number;
  oxygen: number;
  pos: [number, number, number];
  yaw: number;
  pitch: number;
  zone: string;
  /** Limb condition 0..1 */
  limbs: Record<'head' | 'torso' | 'armL' | 'armR' | 'legL' | 'legR', number>;
  hunger: number;
  thirst: number;
  fatigue: number;
  /** Active timed buffs (remaining real seconds). */
  buffs: { id: string; t: number }[];
}

/** A player-built object in a settlement (positions are world space). */
export interface PlacedObject {
  uid: number;
  b: string;
  x: number;
  y: number;
  z: number;
  rot: number;
}

export interface SettlementState {
  objects: PlacedObject[];
  nextUid: number;
}

/** Boat upgrade tracks (level 0 = stock). */
export type BoatUpgrade = 'hull' | 'engine' | 'cargo' | 'gun' | 'sonar' | 'winch' | 'workshop';
export const BOAT_UPGRADES: readonly BoatUpgrade[] = ['hull', 'engine', 'cargo', 'gun', 'sonar', 'winch', 'workshop'];

export interface BoatState {
  x: number;
  z: number;
  yaw: number;
  hp: number;
  upgrades: Record<BoatUpgrade, number>;
  /** Hold contents – shared with settlement storage. */
  cargo: ItemStack[];
}

export interface WeatherState {
  /** Current storm intensity 0–1 (eased towards target). */
  storm: number;
  target: number;
  /** World time of the next weather change. */
  nextChange: number;
}

export interface InteriorVisit {
  id: string;
  /** Where to put the player back outside. */
  ret: [number, number, number];
  retYaw: number;
}

export const START_BOAT: [number, number, number] = [-98, 0, 166];

export function newBoat(): BoatState {
  return { x: START_BOAT[0], z: START_BOAT[2], yaw: 0.6, hp: 1, upgrades: { hull: 0, engine: 0, cargo: 0, gun: 0, sonar: 0, winch: 0, workshop: 0 }, cargo: [] };
}

export function newWeather(time: number): WeatherState {
  return { storm: 0, target: 0, nextChange: time + 10 * 3600 };
}

export interface GameStateData {
  player: PlayerState;
  inventory: ItemStack[];
  equipped: {
    weapon: string | null;
    slots: (string | null)[];
    armor: Record<string, string | null>;
    /** Rounds currently loaded per weapon id. */
    mags: Record<string, number>;
    /** Preferred grenade item id. */
    grenade?: string;
  };
  caps: number;
  world: {
    /** In-game seconds since the start (day 1 06:00 = 6*3600). */
    time: number;
    seed: number;
    flags: Record<string, number | boolean | string>;
    discovered: string[];
    looted: string[];
    killed: string[];
    /** Remaining contents of opened containers (rolled on first open). */
    containers: Record<string, { items: ItemStack[]; caps: number }>;
    /** Unlocked locks/terminals (container or terminal ids). */
    unlocked: string[];
    vendors: Record<string, VendorState>;
    /** The interior the player is inside (null = outdoors). */
    interior: InteriorVisit | null;
    weather: WeatherState;
    /** Wrecks already salvaged with the winch. */
    salvaged: string[];
  };
  boat: BoatState;
  quests: Record<string, QuestState>;
  trackedQuest: string | null;
  factions: Record<string, number>;
  companions: Record<string, CompanionState>;
  settlements: Record<string, SettlementState>;
  difficulty: Difficulty;
  stats: { playtime: number; kills: number; shots: number; itemsLooted: number };
}

export const START_TIME = 6 * 3600;

export function createNewGame(opts: {
  name: string;
  appearance?: Partial<Appearance>;
  attributes?: Partial<Record<AttributeId, number>>;
  difficulty?: Difficulty;
  seed?: number;
}): GameStateData {
  const attributes: Record<AttributeId, number> = { str: 1, end: 1, pre: 1, tec: 1, cha: 1, ins: 1, ...opts.attributes };
  return {
    player: {
      name: opts.name,
      appearance: { skin: 2, hair: 1, hairColor: 0, scar: false, ...opts.appearance },
      attributes,
      level: 1,
      xp: 0,
      perkPoints: 0,
      perks: {},
      hp: 100,
      toxin: 0,
      focus: 70,
      oxygen: 1,
      pos: [0, 2, 0],
      yaw: 0,
      pitch: 0,
      zone: 'kransjon',
      limbs: { head: 1, torso: 1, armL: 1, armR: 1, legL: 1, legR: 1 },
      hunger: 0,
      thirst: 0,
      fatigue: 0,
      buffs: [],
    },
    inventory: [],
    equipped: { weapon: null, slots: [null, null, null, null], armor: {}, mags: {} },
    caps: 25,
    world: { time: START_TIME, seed: opts.seed ?? 2189, flags: {}, discovered: [], looted: [], killed: [], containers: {}, unlocked: [], vendors: {}, interior: null, weather: newWeather(START_TIME), salvaged: [] },
    boat: newBoat(),
    quests: {},
    trackedQuest: null,
    factions: { flottan: 0, tidvakt: 0, konsortiet: -30, barn: -10, rostkrok: -50 },
    companions: {},
    settlements: {},
    difficulty: opts.difficulty ?? 'normal',
    stats: { playtime: 0, kills: 0, shots: 0, itemsLooted: 0 },
  };
}
