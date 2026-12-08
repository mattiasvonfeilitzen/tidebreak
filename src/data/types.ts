/**
 * Typed content definitions. All game content (items, weapons, enemies,
 * quests, dialogue, buildables, locations…) is plain data conforming to
 * these interfaces, so new content needs no engine changes.
 *
 * Player-facing text is NOT stored here. Each def's text lives in
 * src/i18n/<locale>/… under a key derived from its id, e.g.
 *   items.<id>.name / items.<id>.desc
 *   quests.<id>.title / quests.<id>.stages.<n> / quests.<id>.obj.<objId>
 *   dlg.<dialogueId>.<nodeId>.text / dlg.<dialogueId>.<nodeId>.<optId>
 */
import type { AttributeId } from '../state/GameState';
import type { FaceGear, Goggles, Hat } from '../render/models/headgear';

export type DamageType = 'ballistic' | 'energy' | 'toxin' | 'electric';
export type Component =
  | 'steel'
  | 'copper'
  | 'aluminium'
  | 'plastic'
  | 'rubber'
  | 'glass'
  | 'cloth'
  | 'glue'
  | 'circuitry'
  | 'fiberoptics'
  | 'battery'
  | 'chemicals'
  | 'alloy'
  | 'corecell'
  | 'wood'
  | 'screws'
  | 'spring'
  | 'gears'
  | 'ceramic'
  | 'oil';
export const COMPONENTS: readonly Component[] = [
  'steel',
  'copper',
  'aluminium',
  'plastic',
  'rubber',
  'glass',
  'cloth',
  'glue',
  'circuitry',
  'fiberoptics',
  'battery',
  'chemicals',
  'alloy',
  'corecell',
  'wood',
  'screws',
  'spring',
  'gears',
  'ceramic',
  'oil',
];

export type ItemCategory = 'weapon' | 'apparel' | 'aid' | 'junk' | 'ammo' | 'misc' | 'quest' | 'component' | 'thrown';

/**
 * Numeric stat modifiers (perks, apparel, buffs, armor mods). Keys are
 * documented in game/stats.ts (STAT_KEYS); values add up.
 */
export type StatMods = Partial<Record<string, number>>;

export type ApparelSlot = 'under' | 'outfit' | 'head' | 'chest' | 'arm' | 'leg';
export interface ApparelInfo {
  slot: ApparelSlot;
  /** Damage resistance per type. */
  dr: Partial<Record<DamageType, number>>;
  stats?: StatMods;
  /** Armor mod slots (armor pieces only). */
  modSlots?: string[];
}

export interface ItemDef {
  id: string;
  category: ItemCategory;
  weight: number;
  value: number;
  /** For junk: what it breaks down into. */
  components?: Partial<Record<Component, number>>;
  /** For component items: which component this raw item IS (1 unit). */
  componentOf?: Component;
  /** Aid effects. */
  use?: {
    heal?: number;
    healOverTime?: number;
    toxin?: number;
    oxygen?: number;
    focus?: number;
    hunger?: number;
    thirst?: number;
    fatigue?: number;
    /** Temporary buff id from data/effects. */
    buff?: string;
    sound?: 'drink' | 'eat' | 'inject' | 'pill';
  };
  /** Weapon def id if this item is a weapon. */
  weapon?: string;
  /** Wearable: under-layer, outfit or armor piece. */
  apparel?: ApparelInfo;
  /** Throwable (grenade) definition. */
  thrown?: ThrownInfo;
  /** Low-poly icon glyph used in lists. */
  icon?: string;
  /** Quest items can't be dropped/sold. */
  questItem?: boolean;
  /** Collectible magazine: reading it gives the series' bonus for this issue for good (data/magazines.ts). */
  magazine?: { series: string; issue: number };
}

/** Loot container kinds. The first four have their own mesh; the rest are furniture that is searched. */
export type ContainerKind =
  | 'crate'
  | 'locker'
  | 'chest'
  | 'safe'
  | 'desk'
  | 'cabinet'
  | 'fridge'
  | 'toolbox'
  | 'trash'
  | 'bag'
  | 'register'
  | 'medkit'
  | 'ammo'
  | 'suitcase'
  | 'wardrobe'
  | 'barrel'
  | 'mailbox'
  | 'vending';
export const CONTAINER_KINDS: readonly ContainerKind[] = ['crate', 'locker', 'chest', 'safe', 'desk', 'cabinet', 'fridge', 'toolbox', 'trash', 'bag', 'register', 'medkit', 'ammo', 'suitcase', 'wardrobe', 'barrel', 'mailbox', 'vending'];

export interface ThrownInfo {
  damage: number;
  type: DamageType;
  radius: number;
  /** Seconds before detonation (impact grenades: 0 = on impact). */
  fuse: number;
  /**
   * frag/emp/toxin: grenades; mine: sticks where it lands and waits for an
   * enemy; seabomb: sinks and goes off near swimmers and boats; sonar: an
   * instant pulse that reveals enemies within `radius` (no damage).
   */
  effect: 'frag' | 'emp' | 'toxin' | 'mine' | 'seabomb' | 'sonar';
}

export type WeaponClass = 'pistol' | 'rifle' | 'shotgun' | 'smg' | 'heavy' | 'harpoon' | 'energy' | 'melee' | 'thrown';
export type FireMode = 'semi' | 'auto' | 'projectile' | 'melee' | 'beam';

export interface WeaponDef {
  id: string;
  /** Item id that represents this weapon in the inventory. */
  item: string;
  class: WeaponClass;
  mode: FireMode;
  damage: number;
  damageType: DamageType;
  /** Shots per second. */
  rate: number;
  magazine: number;
  ammo: string | null;
  reloadTime: number;
  /** Spread in radians (hip / aimed). */
  spread: [number, number];
  range: number;
  /** Projectiles per shot (shotguns). */
  pellets?: number;
  /** Projectile speed (m/s) for projectile weapons. */
  projectileSpeed?: number;
  projectileGravity?: number;
  /** Works underwater (harpoons, melee). */
  underwater?: boolean;
  recoil: number;
  /** Noise radius in metres (stealth / AI hearing). */
  noise: number;
  /** Focus (V.A.T.S.) AP cost. */
  focusCost: number;
  /** Visual model id from render/models/weapons. */
  model: string;
  sound: 'pistol' | 'rifle' | 'shotgun' | 'harpoon' | 'melee' | 'energy' | 'rivet' | 'heavy' | 'smg' | 'arc';
  /** Melee reach (m). */
  reach?: number;
  /** Mod slots (phase 2). */
  slots?: string[];
  /** Skill attribute that scales damage. */
  scale: AttributeId;
  /** Projectile look for projectile weapons (default harpoon). */
  bolt?: 'harpoon' | 'nail' | 'plasma' | 'rocket';
  /** Tracer colour for hitscan weapons (default warm bullet streak). */
  tracer?: string;
  /** Projectile explodes on impact (rockets). */
  explosive?: { radius: number; damage: number };
  /** Beam weapons: arcs on to this many further enemies within 6 m. */
  chain?: number;
  /** Extra sneak-attack multiplier (knives). */
  sneakMul?: number;
  /** Unique (named) weapons: the base weapon they share model and mods with. */
  base?: string;
  /** Built-in legendary effect (unique weapons). */
  legendary?: string;
}

/**
 * Legendary effects on weapons and armor (dropped by legendary enemies and
 * built into unique weapons). Text: legendary.<id>.name / .desc.
 */
export interface LegendaryDef {
  id: string;
  kind: 'weapon' | 'armor';
  /** Stat changes applied like a mod (weapons). */
  weapon?: WeaponModStats;
  /** StatMods while worn (armor) or while the weapon is in hand. */
  stats?: StatMods;
  /** Special on-hit behaviour implemented in Game.hitEnemy. */
  effect?: 'tidal' | 'toxic' | 'storm' | 'leech' | 'merciless' | 'explosive';
}

export type EnemyKind = 'human' | 'creature' | 'machine';
export type AiArchetype = 'melee' | 'ranged' | 'drone' | 'turret' | 'swarm' | 'bomber' | 'ambusher' | 'boss' | 'boat' | 'serpent' | 'kamikaze' | 'aquabot' | 'mech';

export interface EnemyDef {
  id: string;
  /** World flag set when one dies (story bosses: the story remembers who is gone). */
  deathFlag?: string;
  kind: EnemyKind;
  ai: AiArchetype;
  /** Visual model id (render/models/enemies). */
  model: string;
  health: number;
  armor: Partial<Record<DamageType, number>>;
  /** Damage multiplier taken per type (e.g. electric 2× vs drones). */
  weakness?: Partial<Record<DamageType, number>>;
  speed: number;
  /** Attack definition. */
  attack: {
    damage: number;
    type: DamageType;
    range: number;
    rate: number;
    spread?: number;
    projectile?: boolean;
    toxin?: number;
    /** Shot sound (sfx.shot kind) and tracer colour for ranged attackers. */
    sound?: string;
    tracer?: string;
    /** Melee/lunge windup in seconds. */
    windup?: number;
  };
  /** Thrown or lobbed explosives (bombers, bosses): damage, radius, seconds between throws. */
  lob?: { damage: number; radius: number; every: number; type?: DamageType; toxin?: boolean };
  /** Blows up on death (bloaters, kamikaze drones). */
  burst?: { damage: number; radius: number; type: DamageType; toxin?: boolean };
  /** Boss: no flee, own health bar label, never legendary. */
  boss?: boolean;
  /** Model scale (bosses and big variants). */
  scale?: number;
  sight: number;
  fov: number;
  hearing: number;
  xp: number;
  loot: string;
  /** Can swim / fly. */
  swims?: boolean;
  flies?: boolean;
  /** Size scale and capsule radius/height. */
  radius: number;
  height: number;
  faction: string;
  /** Level variants: name suffix key + multipliers. */
  variants?: { minLevel: number; suffix: string; healthMul: number; damageMul: number; tint?: string }[];
  /** Calls reinforcements / raises alarm on detection. */
  alarm?: boolean;
  /** Flees below this health fraction. */
  fleeAt?: number;
}

export interface LootEntry {
  item: string;
  /** Relative weight. */
  w: number;
  min?: number;
  max?: number;
}
export interface LootTable {
  id: string;
  /** Number of rolls [min,max]. */
  rolls: [number, number];
  entries: LootEntry[];
  /** Always-included items. */
  guaranteed?: { item: string; min: number; max: number }[];
  caps?: [number, number];
}

// ---------------------------------------------------------------- quests
export type Condition =
  | { flag: string; eq?: number | boolean | string; gte?: number }
  | { quest: string; stage?: number; status?: 'active' | 'completed' | 'failed'; stageGte?: number }
  | { item: string; count?: number }
  | { attr: AttributeId; gte: number }
  | { perk: string; rank?: number }
  | { tide: 'low' | 'high' | 'rising' | 'falling' }
  | { level: number }
  | { faction: string; gte?: number; lte?: number }
  | { affinity: string; gte: number }
  | { caps: number }
  /** Companion status: travelling with you, told to wait, recruited (at all), at home, or walked out. */
  | { companion: string; is: 'active' | 'waiting' | 'recruited' | 'home' | 'left' }
  | { not: Condition }
  | { any: Condition[] }
  | { all: Condition[] };

export type Effect =
  | { setFlag: string; value?: number | boolean | string }
  | { addFlag: string; value: number }
  | { give: string; count?: number }
  | { take: string; count?: number }
  | { caps: number }
  | { xp: number }
  | { startQuest: string }
  | { setStage: { quest: string; stage: number } }
  | { completeObjective: { quest: string; objective: string } }
  | { completeQuest: string }
  | { failQuest: string }
  | { faction: { id: string; delta: number } }
  | { affinity: { id: string; delta: number } }
  | { recruit: string }
  | { spawn: string }
  | { event: string }
  | { toxin: number }
  | { heal: number }
  | { openTrade: string }
  | { teleport: string }
  | { act: CompanionAction };

export type ObjectiveKind = 'goto' | 'talk' | 'kill' | 'collect' | 'interact' | 'build' | 'flag' | 'dive' | 'wait';
export interface ObjectiveDef {
  id: string;
  kind: ObjectiveKind;
  /** Location/marker id, NPC id, enemy tag, item id, buildable id or flag name. */
  target: string;
  count?: number;
  optional?: boolean;
  /** Radius for goto. */
  radius?: number;
  /** Hidden until revealed (by flag). */
  hidden?: boolean;
  requiresTide?: 'low' | 'high';
  /** Location id used for the compass/map marker when the target itself has no position. */
  at?: string;
  /** Effects applied when this objective completes (e.g. set a flag another branch checks). */
  effects?: Effect[];
}
export interface QuestStageDef {
  /** Stage number. Stages need not be contiguous (Fallout style: 10, 20, 30). */
  n: number;
  objectives: ObjectiveDef[];
  /** When all non-optional objectives are done, go to this stage (or complete if 'done'). */
  next: number | 'done';
  onEnter?: Effect[];
  onComplete?: Effect[];
  /** Alternative branches: first matching condition picks next stage. */
  branches?: { when: Condition; next: number | 'done' }[];
}
export interface QuestDef {
  id: string;
  type: 'main' | 'side' | 'faction' | 'companion' | 'radiant' | 'misc';
  giver?: string;
  stages: QuestStageDef[];
  rewards?: Effect[];
  /** Recommended level. */
  level?: number;
}

// ---------------------------------------------------------------- story placements
/**
 * Something the story puts into the world while a condition holds: an NPC,
 * a pickup, a usable object, a readable note or a group of enemies.
 * Text: `story.<id>.label` (use prompt) for objects/items, `story.<id>.title`
 * and `story.<id>.body` for notes.
 */
export interface PlacementDef {
  id: string;
  kind: 'npc' | 'item' | 'object' | 'note' | 'enemy';
  /** Location id (outdoors, near loc.pos + offset) or interior id (placed in its far rooms). */
  at: string;
  /** Outdoors: offset in metres from the location's pos; the nearest free floor spot is used. */
  offset?: [number, number, number];
  /** npc: NPC id (data/npcs or a story module). Talking opens `dialogue` if set, else the NPC's own. */
  npc?: string;
  /** item: what is picked up. */
  item?: string;
  count?: number;
  /** object: how it looks, and the dialogue it opens when used (speaker 'player' = narration). */
  look?: 'console' | 'crate' | 'body' | 'radio' | 'relic' | 'beacon' | 'sensor' | 'grave' | 'tape' | 'board';
  dialogue?: string;
  /** enemy: type, how many, and the quest tag kill objectives count. */
  enemy?: string;
  tag?: string;
  level?: number;
  /** Present while this holds (default: always, until used). */
  if?: Condition;
  /** Applied when used (object without dialogue, item, note). */
  effects?: Effect[];
  /** Objects/notes stay after use (default: items and objects vanish, notes stay). */
  repeat?: boolean;
}

// ---------------------------------------------------------------- endings
/**
 * One of the five endings. `slides` are shown in order when their condition
 * holds. Text: `endings.<id>.title` and `endings.<id>.<slide>`.
 */
export interface EndingDef {
  id: string;
  slides: { id: string; if?: Condition }[];
}

// ---------------------------------------------------------------- dialogue
export interface DialogueOption {
  id: string;
  /** Next node id; omit to end dialogue. */
  next?: string;
  /** Option only shown if condition holds. */
  if?: Condition;
  /** Skill check: on fail go to `fail` node. */
  check?: { attr: AttributeId; difficulty: number; fail: string };
  /** Perk requirement shown as [Perk]. */
  perk?: string;
  effects?: Effect[];
  /** Fallout-style tone tag shown in the option label. */
  tone?: 'yes' | 'no' | 'sarcastic' | 'question' | 'neutral';
}
export interface DialogueNode {
  id: string;
  /** Speaker NPC id (or 'player' for narration). */
  speaker?: string;
  options: DialogueOption[];
  effects?: Effect[];
  /** Redirect immediately to first node whose condition holds. */
  redirect?: { if: Condition; to: string }[];
}
export interface DialogueDef {
  id: string;
  start: string;
  nodes: DialogueNode[];
}

// ---------------------------------------------------------------- factions
export interface FactionDef {
  id: string;
  /** Starting reputation (−100..100). */
  start: number;
  /** Rep change with this faction moves rivals by −delta × weight. */
  rivals: Record<string, number>;
  /** Has a faction quest line the player can follow to its ending. */
  joinable: boolean;
  /** Location id of the faction's base. */
  home: string;
  /** The faction's machines (drones, turrets) stand down only when allied. */
  machines?: boolean;
}

// ---------------------------------------------------------------- companions
/** Things the player does that companions have opinions about. */
export type CompanionAction =
  | 'lockpick'
  | 'hack'
  | 'steal'
  | 'kill_innocent'
  | 'kill_human'
  | 'kill_machine'
  | 'kill_creature'
  | 'help'
  | 'kind'
  | 'cruel'
  | 'greedy'
  | 'bribe'
  | 'chem'
  | 'build'
  | 'scrap'
  | 'side_konsortiet'
  | 'side_barn'
  | 'side_tidvakt'
  | 'side_flottan';

export interface CompanionDef {
  id: string;
  /** Fighting style. */
  role: 'melee' | 'stealth' | 'drone' | 'medic';
  health: number;
  armor: Partial<Record<DamageType, number>>;
  speed: number;
  attack: { damage: number; type: DamageType; range: number; rate: number; melee?: boolean; sound?: string; tracer?: string };
  /** Follows the player under water (otherwise swims at the surface). */
  dives?: boolean;
  /** Kilograms the companion will carry for you. */
  carry: number;
  /** Affinity change per action witnessed (−5..5). */
  likes: Partial<Record<CompanionAction, number>>;
  /** Unlocked at affinity ≥ 75 and kept for good. */
  perk: StatMods;
  /** Bonuses while travelling together. */
  active?: StatMods;
  /** Where to find them before recruiting (location id + offset). */
  found: { at: string; offset: [number, number, number] };
  /** Personal quest. */
  quest?: string;
}

// ---------------------------------------------------------------- NPCs
export interface NpcDef {
  id: string;
  faction: string;
  model: {
    body: string;
    skin: number;
    hair: number;
    hairColor: number;
    outfit: string;
    height?: number;
    /** Face gear (see HumanOpts.mask); story characters mostly keep their faces bare or the mask off. */
    mask?: boolean | FaceGear;
    maskOff?: boolean;
    hat?: Hat;
    goggles?: Goggles;
  };
  dialogue: string;
  /** Vendor inventory id. */
  vendor?: string;
  essential?: boolean;
  health?: number;
  /**
   * Day schedule, first matching entry wins. `at` names a spot the NPC's
   * prefab defines (NpcSpawn.spots); `tide` limits an entry to high
   * (high/rising) or low (low/falling) water.
   */
  schedule?: { from: number; to: number; activity: NpcActivity; at: string; tide?: 'low' | 'high' }[];
  /** Spot to take cover in during saltstorms. */
  shelter?: string;
}
export type NpcActivity = 'sleep' | 'work' | 'eat' | 'wander' | 'guard';

// ---------------------------------------------------------------- world
export interface ZoneDef {
  id: string;
  /** Centre and radius in world metres (zones are discs on the city map). */
  center: [number, number];
  radius: number;
  levelRange: [number, number];
  /** City generator style parameters. */
  style: {
    minFloors: number;
    maxFloors: number;
    density: number;
    streetLevel: number;
    palette: number;
    toxic: number;
    /** 0..1 baseline storm (Stormranden is permanently 1). */
    storm: number;
    /** Building generator: mixed city, glass towers with sky bridges, warehouses, small houses, a few towers in deep water, or broken ruins. */
    kind?: 'mixed' | 'tower' | 'industrial' | 'suburb' | 'sparse' | 'ruins' | 'none';
  };
  enemies: { id: string; w: number }[];
  music: string;
}
export type LocationKind = 'landmark' | 'settlement' | 'dungeon' | 'interior' | 'poi' | 'wreck' | 'stash';
export interface LocationDef {
  id: string;
  zone: string;
  kind: LocationKind;
  pos: [number, number, number];
  /** Discovery radius. */
  radius: number;
  /** Prefab id built at this location by the world generator. */
  prefab?: string;
  /** Spawn groups placed here. */
  /** `requires`: a world flag that must be set (story bosses wait for their quest). */
  spawns?: { enemy: string; count: number; radius?: number; tag?: string; level?: number; requires?: string }[];
  containers?: { loot: string; offset: [number, number, number]; locked?: number; requiresTide?: 'low' | 'high'; kind?: ContainerKind; terminal?: string }[];
  /** Terminals placed here (offset from pos). */
  terminals?: { id: string; offset: [number, number, number]; yaw?: number }[];
  fastTravel?: boolean;
  /** Only accessible at a certain tide (e.g. subway entrance). */
  requiresTide?: 'low' | 'high';
  /** pos[1] is ignored: the location sits on the sea/street floor (groundY). */
  onGround?: boolean;
  /** Half-size in metres of prefabs larger than a chunk (generated clipped per chunk). */
  span?: number;
  /** Does the prefab replace the procedural buildings of its block? Default: yes for non-wrecks. */
  replacesBlock?: boolean;
}

// ---------------------------------------------------------------- interiors
export type InteriorTheme = 'metro' | 'pump' | 'hull' | 'fortress' | 'lab' | 'sub' | 'office' | 'crypt' | 'cellar' | 'store' | 'konsortiet' | 'gondola';
/**
 * An interior is a separate scene (loaded behind a fade) generated from a
 * compact spec: a seeded chain of rooms in the theme's style. The door is
 * placed by the location's prefab. Text: i18n `interiors.<id>.name/enter/
 * exit/desc` and `interiors.<id>.notes.<a|b|c>.title/body`.
 */
export interface InteriorDef {
  id: string;
  /** Location whose prefab holds the outside door. */
  location: string;
  theme: InteriorTheme;
  rooms: number;
  seed: number;
  /**
   * Water inside: `level` above the floor at mean tide; `tide` is how much of
   * the outside tide change reaches inside (1 = all of it, 0 = sealed).
   */
  water?: { level: number; tide?: number };
  /** Rooms with raised floors (upper decks / air pockets above the water). */
  raised?: number;
  /** Straight corridors vs. branching (0–1). */
  straight?: number;
  containers: { loot: string; locked?: number; kind?: ContainerKind }[];
  spawns?: { enemy: string; count: number }[];
  /** Number of lore notes placed (a, b, c …). */
  notes: number;
}

// ---------------------------------------------------------------- RPG systems
export interface PerkRank {
  /** Player level required for this rank. */
  level: number;
  /** Stat modifiers granted by this rank (cumulative with lower ranks). */
  stats: StatMods;
}
/** Perk board: column = attribute, row 1–6 = attribute value required. Text: perks.<id>.name / perks.<id>.r<rank>. */
export interface PerkDef {
  id: string;
  attr: AttributeId;
  row: number;
  ranks: PerkRank[];
}

/** Timed effect from chems/food. Text: buffs.<id>. */
export interface BuffDef {
  id: string;
  /** Duration in real seconds. */
  duration: number;
  stats: StatMods;
}

/** Weapon stat changes from a mod: *Mul multiply, *Add add. */
export interface WeaponModStats {
  damageMul?: number;
  rateMul?: number;
  magazineAdd?: number;
  /** Magazine size multiplier (rounded, at least +1). */
  magazineMul?: number;
  spreadMul?: number;
  rangeMul?: number;
  recoilMul?: number;
  noiseMul?: number;
  reloadMul?: number;
  reachAdd?: number;
  speedMul?: number;
  critAdd?: number;
  damageType?: DamageType;
  mode?: FireMode;
}
/** A weapon or armor modification. Text: mods.<id>.name / mods.<id>.desc. */
export interface ModDef {
  id: string;
  kind: 'weapon' | 'armor';
  slot: string;
  /** Weapon ids (kind weapon) or apparel slots (kind armor) it fits. */
  fits: string[];
  weapon?: WeaponModStats;
  armor?: { dr?: Partial<Record<DamageType, number>>; stats?: StatMods };
  cost: Partial<Record<Component, number>>;
  perk?: { id: string; rank: number };
  /** Visual attachment id for the viewmodel. */
  visual?: string;
}

export type BenchId = 'weapon' | 'armor' | 'chem' | 'kitchen' | 'electronics';
export const BENCHES: readonly BenchId[] = ['weapon', 'armor', 'chem', 'kitchen', 'electronics'];
/** Crafting recipe. Output text comes from the output item. */
export interface RecipeDef {
  id: string;
  bench: BenchId;
  out: string;
  count?: number;
  cost: Partial<Record<Component, number>>;
  /** Extra (non-component) ingredients, e.g. raw meat. */
  items?: { id: string; count: number }[];
  perk?: { id: string; rank: number };
  xp?: number;
}

/** Merchant. Stock is rolled on first visit and restocked every `restockHours`. */
export interface VendorDef {
  id: string;
  caps: number;
  restockHours: number;
  stock: { item: string; min: number; max: number; chance?: number }[];
  /** Item categories the vendor buys. */
  buys: ItemCategory[];
}

/** A hackable terminal. Text: terminals.<id>.title and terminals.<id>.<entry>.title/body. */
export interface TerminalDef {
  id: string;
  /** 0 = open/novice, 1 = advanced, 2 = expert, 3 = master. */
  level: number;
  entries: string[];
  /** What a successful hack/unlock does. */
  unlocks?: { flag?: string; container?: string };
}

// ---------------------------------------------------------------- building
export type BuildCategory = 'structure' | 'furniture' | 'resources' | 'power' | 'defense' | 'decor' | 'light' | 'water';
export interface BuildableDef {
  id: string;
  category: BuildCategory;
  /** Footprint size (x,y,z) in metres. */
  size: [number, number, number];
  cost: Partial<Record<Component, number>>;
  /** Model id (render/models/buildables). */
  model: string;
  /** Snaps to grid of this size (0 = free). */
  snap: number;
  /** Settlement resources provided. */
  provides?: Partial<Record<'food' | 'water' | 'power' | 'defense' | 'beds' | 'happiness', number>>;
  /**
   * Needs a settler working it to produce (game/settlementSim.ts): crops ('food'),
   * guard posts/turret operators ('defense'), stalls ('shop'), clinic beds ('clinic').
   * Objects without `work` produce on their own (purifiers, turrets, generators).
   */
  work?: SettlerJob;
  /** Power output scales with how fast the tide is changing (tidal turbine). */
  tidal?: boolean;
  /** Recruitment radio: settlers arrive while beds are free. */
  beacon?: boolean;
  /** Only buildable when a settler with this specialisation lives in the settlement. */
  needsSpec?: SettlerSpec;
  /** Power required to operate. */
  power?: number;
  /** Can be placed on water (floats). */
  floats?: boolean;
  /** Must stand within a few metres of open water (pumps). */
  nearWater?: boolean;
  solid?: boolean;
  /** Interactable behaviour id. */
  interact?: 'bed' | 'workbench' | 'purifier' | 'shop' | 'crop' | 'light' | 'door' | 'detox';
  /** Crafting bench type (interact 'workbench'). */
  bench?: BenchId;
  requiresPerk?: { id: string; rank: number };
}

// ---------------------------------------------------------------- settlements
export type SettlerSpec = 'technician' | 'farmer' | 'guard' | 'trader' | 'doctor' | 'smuggler';
export type SettlerTrait =
  | 'diligent'
  | 'lazy'
  | 'suspicious'
  | 'cheerful'
  | 'gloomy'
  | 'quarrelsome'
  | 'brave'
  | 'timid'
  | 'generous'
  | 'stingy'
  | 'curious'
  | 'seasick';
/** What a settler does all day. 'route' = runs the caravan on a trade route. */
export type SettlerJob = 'idle' | 'food' | 'water' | 'defense' | 'shop' | 'clinic' | 'route';

export interface SettlementDef {
  id: string;
  /** Location giving the centre (its pos) and the name (locations.<id>.name). */
  location: string;
  /** Half-size of the square build area (m). */
  half: number;
  /** Lowest/highest build height relative to the location y. */
  minY: number;
  maxY: number;
  /** Becomes the player's settlement when this holds (none: from the start). */
  claim?: Condition;
  /** Story NPCs who live there and count as settlers (Takbyn's villagers). */
  residents?: string[];
  /** Most settlers it can hold, beds permitting. */
  maxSettlers: number;
  /** 0–1: how often raids and flood-tide creatures come. */
  danger: number;
  /** Where caravan boats moor, offset from the location (in open water). */
  dock: [number, number, number];
  /** Where generated settlers stand around (offsets from the location). */
  spots: [number, number, number][];
}
