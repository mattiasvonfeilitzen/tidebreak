/**
 * A running game session: owns the 3D scene, the streamed city, the player
 * and every gameplay system, and wires them together:
 *
 *   input ─▶ PlayerController ─▶ physics          ChunkManager ─▶ hooks ─▶ containers/NPCs/markers
 *        └▶ WeaponSystem ─▶ EnemyManager ◀─ spawns (data/locations)
 *        └▶ Interactions ─▶ loot / dialogue / sleep / build      QuestEngine ◀─ kill/collect/goto/build
 *
 * Created by the App when a game is started or loaded; disposed on quit.
 * In "attract" mode (main-menu background) only the world and an orbiting
 * camera run.
 */
import * as THREE from 'three';
import { sharedUniforms } from '../render/materials';
import type { Renderer } from '../render/Renderer';
import { Environment } from '../render/Environment';
import { Water, waveHeight } from '../render/Water';
import { Effects } from '../render/Effects';
import { CollisionWorld } from './physics';
import { PlayerController } from './PlayerController';
import type { Input } from '../input/Input';
import type { GameStateData } from '../state/GameState';
import type { Settings } from '../core/Settings';
import { DIFFICULTY } from '../core/Settings';
import { TIDE_MEAN, TIDE_AMP, tideLevel, tideRising, tidePhase, gameSecondsPerRealSecond, clockString, dayOf, timeUntilTide, hourOf, HOUR } from './time';
import { Hud, type CompassMarker } from '../ui/Hud';
import { EventBus } from '../core/EventBus';
import { ChunkManager, type WorldHooks } from '../world/ChunkManager';
import { groundY, locY, zoneAt } from '../world/City';
import { assets } from '../render/assets';
import { EnemyManager, type Enemy, type EnemyHost, type PlayerTarget } from './enemies';
import { WeaponSystem, FISTS, type CombatHost } from './Weapons';
import { NpcManager } from './Npcs';
import { Interactions, type Interactable, type InteractKind } from './Interactions';
import { QuestEngine } from './quests';
import { addXp, applyEffects, resolveVar, type RulesEvents } from './rules';
import { DialogueRunner } from './Dialogue';
import { Settlements, BuildMode, SETTLEMENTS } from './Settlement';
import { LOCATIONS } from '../data/locations';
import { ITEM, LOCATION, NPC, ENEMY, item as itemDef, TERMINAL, BUFF, VENDOR, PERK, ZONE, INTERIOR, INTERIORS, LEGENDARY, FACTION, COMPANION, QUEST, DIALOGUE, PLACEMENTS, SETTLEMENT, ITEMS_LIST } from '../data';
import { hostileTo, changeRep, factionDiscount, ATTACK_PENALTY, KILL_PENALTY } from './factions';
import { Companions, type CompanionHost } from './Companions';
import { recruit as recruitCompanion, dismiss as dismissCompanion, companionState } from './affinity';
import { DECK_Y } from '../render/models/boat';
import type { InteriorDef, PlacementDef } from '../data/types';
import type { NpcSpawn } from '../world/ChunkCtx';
import { buildInterior, type InteriorLayout } from '../world/interior';
import type { DamageType, WeaponDef, LocationDef, ThrownInfo, BenchId, RecipeDef } from '../data/types';
import { ORCA_MODS } from '../data/companions';
import { Placements, type PlacementHost, findSpot } from './Placements';
import { simulate, ensure as settlementState, isOwned, resolveAttack, collectCaps, tideRate as tideRateAt, findSettler, settlerLook, assignJob, routes as settlementRoutes, caravanAt, dockPos, moveSettler, repairAll, giveRequest, settleConflict, CALM_DIFFICULTY } from './settlementSim';
import { SettlerUi, eventText, type SettlementUiHost } from '../ui/settlementUi';
import { DebugUi, type DebugHost } from '../ui/debugUi';
import { WeaponWheel } from '../ui/weaponWheel';
import { SuitUi } from '../ui/suitUi';
import { suitFrameModel } from '../render/models/suit';
import { caravanBarge } from '../render/models/boat';
import { Precip } from '../render/Precip';
import * as suitLogic from './suit';
import { SUIT_PART, SUIT_FRAME, type SuitSlot } from '../data/suit';
import { checkChance } from './Dialogue';
import { chosenEnding, epilogueSlides } from './endings';
import { pickRadiant, resetRadiant, radiantReward, questParams } from './radiant';
import { COMPANION_QUEST_AT } from '../data/companions';
import { EpilogueUi } from '../ui/epilogue';
import type { ScheduleEnv } from './schedule';
import { add, count, remove, rollLoot, weight, carryCapacity, scrap, legendaryDrop } from './inventory';
import { isTaken, takePickup, pruneTaken, containerRestocked, magazinePlacements, readMagazine, taggedIn, type PickupRef } from './loot';
import { MAGAZINE } from '../data';
import { setItemModels } from '../world/pickups';
import { itemParts } from '../render/models/items';
import { playerDamage, enemyDamage, maxHp, xpForLevel, focusHitChance, applyArmor, type BodyPart } from './combat';
import { derive, stat, toxinMul, critChance, damageBonus, speechCharisma, oxygenCapacity, focusMax, focusRegen, takePerk, raiseAttribute, skillRank, type Derived } from './stats';
import { equipWeaponStack, wear, takeOff } from './equipment';
import { craft, installMod } from './crafting';
import { vendorState, priceContext, buy, sell } from './trade';
import { HackGame, canAttempt, HACK_LOCKOUT } from './hacking';
import { LockPick, canPick } from './lockpick';
import { WorkbenchUi, TradeUi, HackUi, LockUi, FocusUi, type FocusTargetView } from '../ui/rpgPanels';
import { Rng, hashString } from '../core/Rng';
import { clamp, damp } from '../core/math';
import { t, tr, tList, registerStrings } from '../i18n';
import { settlementsText } from '../i18n/sv/settlements';
import { tipsText, type TipId } from '../i18n/sv/tips';
import { toast, h } from '../ui/dom';
import { Pip, itemName, type PipTab } from '../ui/Pip';
import { DialogueUi, LootUi, BuildUi, SleepUi, DeathUi, NoteUi } from '../ui/panels';
import { sfx } from '../audio/sfx';
import { audio } from '../audio/AudioEngine';
import { Ambience } from '../audio/Ambience';
import { Music } from '../audio/Music';
import { transportDrone, humanoid, type CharModel } from '../render/models/characters';
import { BoatSystem } from './BoatSystem';
import { buyUpgrade, repair, sharedComponents, storeJunk, transfer, transferBetween } from './boatLogic';
import { StorageUi, ShipyardUi } from '../ui/boatPanels';
import { EncounterSystem } from './encounters';
import { stepWeather, stormAt, STORM_TOXIN } from './weather';
import { travelTargets, travelBlock, travelSeconds } from './travel';

export interface GameEvents {
  saveRequested: { slot: string; label: string };
  died: Record<string, never>;
  quit: Record<string, never>;
}

interface ContainerRef {
  id: string;
  loot: string;
  kind: string;
  requiresTide?: 'low' | 'high';
  /** Lock level 0–3 (undefined = unlocked). */
  locked?: number;
  terminal?: string;
}

interface ElevatorData {
  stops: { x: number; y: number; z: number; kind: 'base' | 'bridge' | 'roof' }[];
  index: number;
}

type Modal = 'none' | 'wheel' | 'debug' | 'suit' | 'settler' | 'pip' | 'dialogue' | 'loot' | 'sleep' | 'death' | 'bench' | 'trade' | 'hack' | 'lock' | 'note' | 'storage' | 'yard' | 'epilogue';
/** Modals that pause the world (everything except the death screen's slow fall). */
const FROZEN: readonly Modal[] = ['wheel', 'debug', 'pip', 'loot', 'sleep', 'dialogue', 'death', 'bench', 'trade', 'hack', 'lock', 'note', 'storage', 'yard'];

/** Fokus-läge: Focus points per queued shot (before perks). */
const FOCUS_COST = 22;
const FOCUS_RANGE = 60;

interface FocusState {
  targets: Enemy[];
  index: number;
  queue: { e: Enemy; part: BodyPart; chance: number }[];
  /** Executing the queue: seconds until the next shot. */
  exec: number | null;
}

const PERK_DEF = (id: string): number => PERK.get(id)?.ranks.length ?? 0;

const START_RAFT: [number, number] = [-110, 150];
const SPAWN_RADIUS = 115;
const DESPAWN_RADIUS = 190;

export class Game {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly env: Environment;
  readonly water: Water;
  readonly collision = new CollisionWorld();
  readonly player: PlayerController;
  readonly events = new EventBus<GameEvents>();
  readonly chunks: ChunkManager;
  readonly enemies: EnemyManager;
  readonly companions: Companions;
  readonly placements: Placements;
  private storyGroup = new THREE.Group();
  private pendingCompanionStorage: string | null = null;
  readonly npcs = new NpcManager();
  private assetT = 0;
  readonly interactions = new Interactions();
  readonly effects = new Effects();
  readonly weapons: WeaponSystem;
  readonly quests: QuestEngine;
  readonly settlements: Settlements;
  readonly build: BuildMode;
  private ambience = new Ambience();
  private music = new Music();
  hud: Hud | null = null;
  /** Real seconds since session start (drives shaders). */
  realTime = 0;
  /** Attract mode = main-menu background: no player control, orbiting camera. */
  attract = false;
  waterLevel = 0;
  private markers = new Map<string, { pos: THREE.Vector3; anchor: THREE.Object3D | null }>();
  private spawned = new Set<string>();
  private spawnTimer = 0;
  private questTimer = 0;
  private modal: Modal = 'none';
  private debugUi: DebugUi | null = null;
  private wheel: WeaponWheel | null = null;
  /** Debug: no damage, oxygen or toxin. */
  private god = false;
  private pip: Pip | null = null;
  private dialogueUi: DialogueUi | null = null;
  private dialogue: DialogueRunner | null = null;
  private lootUi: LootUi | null = null;
  private lootTarget: { id: string; name: string; items: GameStateData['inventory']; caps: number; onEmpty?: () => void } | null = null;
  private buildUi: BuildUi | null = null;
  private sleepUi: SleepUi | null = null;
  private noteUi: NoteUi | null = null;
  private settlerUi: SettlerUi | null = null;
  private suitUi: SuitUi | null = null;
  /** The empty suit frame standing in the world. */
  private suitFrame: { group: THREE.Group; key: string } | null = null;
  /** Where the frame waits before it is found. */
  private suitHome: THREE.Vector3 | null = null;
  private suitWarn = 100;
  /** Rain streaks and underwater silt around the camera. */
  private precip = new Precip();
  private sprayT = 0;
  /** Tips waiting for the current one to fade. */
  private tipQueue: TipId[] = [];
  private tipTimer = 0;
  /** Caravan barges moored at docks near the player: route key → model. */
  private caravans = new Map<string, THREE.Group>();
  /** Settlers standing in the world: settler id → settlement id. */
  private settlerNpcs = new Map<string, string>();
  private storageUi: StorageUi | null = null;
  private yardUi: ShipyardUi | null = null;
  readonly boats: BoatSystem;
  readonly encounters: EncounterSystem;
  /** Diving headlamp (toggle with the light key). */
  private headlamp = new THREE.SpotLight('#dff4ff', 0, 34, 0.42, 0.55, 1.2);
  lampOn = false;
  private shelterT = 0;
  private sheltered = false;
  private pressureT = 0;
  private interiorDef: InteriorDef | null = null;
  private interiorLayout: InteriorLayout | null = null;
  private deathUi: DeathUi | null = null;
  private focused: Interactable | null = null;
  private targetEnemy: { e: Enemy; t: number } | null = null;
  private shakeAmt = 0;
  private hurtFlash = 0;
  private lastLook = { x: 0, y: 0 };
  private healOverTime = 0;
  private drownTick = 0;
  private bootTime = 0;
  private uiRoot: HTMLElement | null;
  private fadeEl: HTMLElement | null = null;
  private transport: { model: CharModel; t: number; carry: CharModel | null; from: THREE.Vector3 } | null = null;
  private autosaveCooldown = 0;
  private stepSurface = 'concrete';
  /** Derived stats (perks + apparel + buffs), refreshed every tick. */
  d: Derived;
  /** World speed multiplier (Fokus-läge slows enemies/projectiles, not the UI). */
  worldScale = 1;
  private benchUi: WorkbenchUi | null = null;
  private tradeUi: TradeUi | null = null;
  private hackUi: HackUi | null = null;
  private lockUi: LockUi | null = null;
  private lock: { pick: LockPick; container: ContainerRef } | null = null;
  private focusUi: FocusUi | null = null;
  private focus: FocusState | null = null;
  private pendingTrade: string | null = null;
  private pendingEpilogue = false;
  private epilogueUi: EpilogueUi | null = null;
  private limbRegen = 0;

  constructor(
    private renderer: Renderer,
    private input: Input,
    public state: GameStateData,
    private settings: Settings,
    uiRoot: HTMLElement | null,
  ) {
    this.uiRoot = uiRoot;
    this.d = derive(state);
    this.camera = new THREE.PerspectiveCamera(settings.fov, renderer.aspect, 0.06, renderer.preset.drawDistance + 300);
    this.scene.add(this.camera);
    this.env = new Environment(this.scene);
    this.env.setShadowMapSize(renderer.preset.shadowMapSize);
    this.water = new Water(renderer.preset.waterSegments);
    this.scene.add(this.water.mesh);
    this.effects.budget = renderer.preset.particles;
    this.precip.budget = Math.min(1, renderer.preset.particles);
    this.scene.add(this.effects.group);
    this.scene.add(this.precip.group);
    this.player = new PlayerController(this.collision);
    this.enemies = new EnemyManager(this.enemyHost());
    this.companions = new Companions(this.companionHost());
    this.placements = new Placements(this.placementHost(), () => this.allPlacements());
    this.scene.add(this.enemies.group, this.npcs.group, this.companions.group, this.storyGroup);
    this.weapons = new WeaponSystem(this.combatHost());
    this.camera.add(this.weapons.holder);
    renderer.aoHidden = [this.weapons.holder];
    this.scene.add(this.weapons.projectileGroup);
    this.quests = new QuestEngine(state, this.questEvents(), this.rulesEvents());
    setItemModels(itemParts);
    this.chunks = new ChunkManager(this.collision, this.worldHooks(), renderer.preset.shadows);
    this.chunks.setRadii(renderer.preset.chunkRadius, renderer.preset.drawDistance);
    this.chunks.frameMs = renderer.preset.streamMs;
    this.scene.add(this.chunks.root);
    this.settlements = new Settlements(
      this.collision,
      state,
      {
        addInteract: (id, kind, pos, data) => this.interactions.add({ id, kind, pos, anchor: null, data }),
        removeInteract: (id) => this.interactions.remove(id),
      },
      renderer.preset.shadows,
    );
    this.scene.add(this.settlements.group);
    this.build = new BuildMode(this.collision, this.settlements, state);
    this.scene.add(this.build.ghost);

    this.waterLevel = tideLevel(state.world.time);
    this.boats = new BoatSystem(this.boatHost());
    this.chunks.outside.add(this.boats.boat.group);
    this.encounters = new EncounterSystem(this.encounterHost());
    this.headlamp.position.set(0.15, -0.1, 0);
    this.headlamp.target.position.set(0, -0.6, -6);
    this.headlamp.visible = false;
    this.camera.add(this.headlamp, this.headlamp.target);
    if (!state.world.flags.intro_done && uiRoot) this.setupNewGame();
    const p = state.player;
    this.player.setPosition(p.pos[0], p.pos[1], p.pos[2]);
    this.player.yaw = p.yaw;
    this.player.pitch = p.pitch;
    this.chunks.updateFloaters(this.waterLevel, 0);
    const visit = state.world.interior;
    const outside = visit ? visit.ret : p.pos;
    this.chunks.preload(outside[0], outside[2]);
    this.chunks.updateFloaters(this.waterLevel, 0);
    // A save made inside an interior: rebuild it and keep the saved position.
    if (visit) {
      const def = INTERIOR.get(visit.id);
      if (def) this.showInterior(def, false);
      else state.world.interior = null;
    }
    this.weapons.syncFromState();
    this.wirePlayer();
    if (uiRoot) {
      this.hud = new Hud(uiRoot);
      this.hud.onSecret = () => this.openDebug();
      this.fadeEl = h('div', { class: 'fade passive' });
      uiRoot.appendChild(this.fadeEl);
      this.ambience.start();
      // Restore event state from flags (loaded saves).
      if (state.world.flags.ilse_taken) this.npcs.get('ilse')?.model.root.removeFromParent();
    }
  }

  // ================================================================ setup
  private setupNewGame(): void {
    const s = this.state;
    s.world.flags.intro_done = true;
    s.world.time = 17 * HOUR;
    const level = tideLevel(s.world.time);
    // Raft deck top = water level + floater yOffset (0.35) + deck (0.3)
    // Raft-local (3.2, 0.3) rotated by the raft's yaw (0.2), facing Ilse in the cabin doorway.
    s.player.pos = [START_RAFT[0] + 3.2, level + 0.35 + 0.35 + 0.1, START_RAFT[1] - 0.34];
    s.player.yaw = 1.77;
    s.player.pitch = -0.08;
    add(s.inventory, 'kelp_bar', 2);
    add(s.inventory, 'clean_water', 1);
    add(s.inventory, 'tin_can', 1);
    s.world.discovered.push('family_raft');
    this.quests.start('mq01_flotten');
  }

  private wirePlayer(): void {
    const p = this.player;
    p.onLand = (speed) => {
      sfx.footstep(this.stepSurface, true);
      if (speed > 11.5 && !this.attract) {
        const dmg = (speed - 11.5) * 7;
        this.damagePlayer(dmg, 'ballistic', null, 'fall');
      }
    };
    p.onStep = () => {
      sfx.footstep(this.stepSurface, p.sprinting);
      const noise = p.crouching ? 0 : p.sprinting ? 14 : 6;
      if (noise > 0) this.enemies.noise(new THREE.Vector3(p.body.x, p.body.y, p.body.z), noise);
    };
    p.onSplash = (st) => {
      sfx.splash(st);
      this.effects.splash(new THREE.Vector3(p.body.x, this.waterLevel, p.body.z), st * 1.4);
      this.enemies.noise(new THREE.Vector3(p.body.x, p.body.y, p.body.z), 10 * st);
    };
    p.onMantle = () => sfx.footstep('wood', true);
  }

  // ================================================================ hooks
  private worldHooks(): WorldHooks {
    return {
      addContainer: (c, anchor) => {
        const ref: ContainerRef = { id: c.id, loot: c.loot, kind: c.kind, requiresTide: c.requiresTide, locked: c.locked, terminal: c.terminal };
        this.interactions.add({ id: c.id, kind: 'container', pos: new THREE.Vector3(c.x, c.y + 0.6, c.z), anchor, data: ref });
      },
      removeContainer: (id) => this.interactions.remove(id),
      addInteractable: (i, anchor) => {
        const kind: InteractKind = i.kind === 'workshop' || i.kind === 'bed' || i.kind === 'terminal' || i.kind === 'bench' || i.kind === 'detox' || i.kind === 'elevator' || i.kind === 'door' || i.kind === 'note' ? i.kind : 'placed';
        this.interactions.add({ id: i.id, kind, pos: new THREE.Vector3(i.x, i.y, i.z), anchor, data: i.data });
      },
      removeInteractable: (id) => this.interactions.remove(id),
      addNpc: (n, anchor) => {
        if (n.id === 'ilse' && this.state.world.flags.ilse_taken) return;
        this.addNpc(n, anchor);
      },
      removeNpc: (id) => this.removeNpc(id),
      marker: (m, anchor) => this.markers.set(m.id, { pos: new THREE.Vector3(m.x, m.y, m.z), anchor }),
      addPickup: (p, anchor) => {
        const ref: PickupRef = { id: p.id, item: p.item, count: p.count, unique: p.unique };
        // Aim point a little above the surface (anchors sit on the surface too).
        if (anchor) anchor.position.y += 0.12;
        this.interactions.add({ id: p.id, kind: 'pickup', pos: new THREE.Vector3(p.x, p.y + 0.12, p.z), anchor, data: ref, reach: -0.4 });
      },
      removePickup: (id) => this.interactions.remove(id),
      pickupHidden: (id) => isTaken(this.state, id),
    };
  }

  /** Spawn an NPC model with a talk interactable that follows its head. */
  private addNpc(n: NpcSpawn, anchor: THREE.Object3D | null): boolean {
    const inst = this.npcs.spawn(n, anchor);
    if (!inst) return false;
    this.npcs.plan(this.scheduleEnv(), n.id);
    this.interactions.add({ id: `npc:${n.id}`, kind: 'npc', pos: new THREE.Vector3(n.x, n.y + 1.3, n.z), anchor: null, reach: 0.6, data: n.id });
    const head = new THREE.Object3D();
    head.position.set(0, 1.35, 0);
    inst.model.root.add(head);
    this.interactions.get(`npc:${n.id}`)!.anchor = head;
    return true;
  }

  private removeNpc(id: string): void {
    this.npcs.remove(id);
    this.interactions.remove(`npc:${id}`);
  }

  /** Static story placements plus the active radiant quests' ones. */
  private allPlacements(): PlacementDef[] {
    return PLACEMENTS;
  }

  private placementHost(): PlacementHost {
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- live getters over game state
    const self = this;
    return {
      get state() {
        return self.state;
      },
      world: this.collision,
      group: this.storyGroup,
      waterLevel: () => this.waterLevel,
      player: () => this.player.body,
      interior: () => (this.interiorDef && this.interiorLayout ? { id: this.interiorDef.id, layout: this.interiorLayout } : null),
      addNpc: (id, x, y, z, yaw) => !this.npcs.get(id) && this.addNpc({ id, x, y, z, yaw }, null),
      removeNpc: (id) => this.removeNpc(id),
      addUse: (p, pos) => this.interactions.add({ id: `story:${p.id}`, kind: 'story', pos, anchor: null, data: p }),
      removeUse: (id) => this.interactions.remove(`story:${id}`),
      spawnEnemy: (enemy, id, tag, pos, level) => {
        if (!this.enemies.find(id)) this.enemies.spawn(enemy, id, tag, pos, level);
      },
      removeEnemies: (prefix) => {
        for (const e of [...this.enemies.list]) if (e.id.startsWith(prefix) && e.alive) this.removeEnemy(e);
      },
    };
  }

  /** Use a story object, pickup or note. */
  private useStory(p: PlacementDef): void {
    const s = this.state;
    const first = !s.world.flags[`used:${p.id}`];
    if (p.kind === 'item' && p.item) {
      add(s.inventory, p.item, p.count ?? 1);
      this.notify(t('notify.storyItem', { item: tr(`items.${p.item}.name`), n: p.count ?? 1 }), 'good');
      sfx.ui('grant');
    }
    if (first || p.repeat) applyEffects(s, p.effects, this.quests.rulesEvents);
    this.placements.use(p.id);
    this.quests.onInteract(p.id);
    this.quests.onInventoryChanged();
    this.quests.onFlag();
    if (p.kind === 'note') {
      if (first) addXp(s, 5, this.quests.rulesEvents);
      this.modal = 'note';
      this.input.exitPointerLock();
      sfx.ui('click');
      this.noteUi = new NoteUi(this.uiRoot!, tr(`story.${p.id}.title`), tr(`story.${p.id}.body`), () => this.closeModal());
    } else if (p.kind === 'object' && p.dialogue) this.startDialogue('player', p.dialogue);
  }

  private boatHost(): ConstructorParameters<typeof BoatSystem>[0] {
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- live getters over game state
    const self = this;
    return {
      get state() {
        return self.state;
      },
      input: this.input,
      player: this.player,
      interactions: this.interactions,
      enemies: this.enemies,
      effects: this.effects,
      world: this.collision,
      get waterLevel() {
        return self.waterLevel;
      },
      get realTime() {
        return self.realTime;
      },
      get storm() {
        return self.env.storm;
      },
      perk: () => ({ speed: stat(this.d, 'boatSpeed'), armor: stat(this.d, 'boatArmor') / 100 }),
      luck: () => this.d.attrs.ins + stat(this.d, 'loot') * 3,
      hitEnemy: (e, w, part, point, from) => this.hitEnemy(e, w, part, point, from),
      notify: (text, kind) => this.notify(text, kind),
      shake: (a) => (this.shakeAmt = Math.min(0.6, this.shakeAmt + a)),
      inventoryChanged: () => this.quests.onInventoryChanged(),
    };
  }

  private encounterHost(): ConstructorParameters<typeof EncounterSystem>[0] {
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- live getters over game state
    const self = this;
    return {
      enemies: this.enemies,
      interactions: this.interactions,
      group: this.chunks.outside,
      get waterLevel() {
        return self.waterLevel;
      },
      get storm() {
        return self.env.storm;
      },
      get level() {
        return self.state.player.level;
      },
      get time() {
        return self.state.world.time;
      },
      player: () => ({ x: this.player.body.x, y: this.player.body.y, z: this.player.body.z }),
      canSpawn: () => !this.interiorDef && this.modal === 'none' && this.state.player.hp > 0 && !this.build.active && !!this.state.world.flags.ilse_taken,
      notify: (key) => this.notify(t(`notify.${key}`), key === 'encounterFlotsam' ? 'info' : 'bad'),
      forget: (id) => delete this.state.world.containers[id],
    };
  }

  private playerTarget(): PlayerTarget {
    const p = this.player;
    const night = this.env.nightFactor;
    let vis = p.crouching ? 0.55 : p.sprinting ? 1.25 : 1;
    vis *= 1 - night * 0.45;
    if (p.mode === 'dive') vis *= 0.5;
    if (this.boats?.driving) vis = Math.max(vis, 1.3);
    vis *= Math.max(0.3, 1 - stat(this.d, 'sneak'));
    return { x: p.body.x, y: p.body.y, z: p.body.z, eyeY: p.eyeY, visibility: vis, inWater: p.depth > 0.4, dead: this.state.player.hp <= 0 };
  }

  private enemyHost(): EnemyHost {
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- live getters over game state
    const self = this;
    return {
      world: this.collision,
      get player() {
        return self.playerTarget();
      },
      get waterLevel() {
        return self.waterLevel;
      },
      get playerLevel() {
        return self.state.player.level;
      },
      hitPlayer: (dmg, type, from, toxin) => this.damagePlayer(dmg, type, from, 'enemy', toxin),
      tracer: (a, b, c) => this.effects.tracer(a, b, c),
      lob: (from, to, info) => this.weapons.lob(from, to, info),
      shake: (a) => (this.shakeAmt = Math.min(0.8, this.shakeAmt + a)),
      isHostile: (e) => hostileTo(this.state, e.def),
      onProvoked: (e) => this.repChange(e.def.faction, ATTACK_PENALTY),
      allies: () => this.companions.targets(),
      hitAlly: (id, dmg, type, from) => this.companions.damage(id, dmg, type, from),
      get storm() {
        return self.env.storm;
      },
      fireBolt: (from, dir, speed, dmg, type) => this.weapons.spawnProjectile(from, dir.multiplyScalar(speed), 0, dmg, type, 'enemy', null),
      onKilled: (e) => this.onEnemyKilled(e),
      onCrippled: (e, part) => this.notify(t('notify.crippled', { name: tr(`enemies.${e.def.id}.name`), part: t(`focusMode.parts.${part}`) }), 'good'),
      effects: {
        sparks: (p, n) => this.effects.sparks(p.clone(), n.clone()),
        ichor: (p, c) => this.effects.ichor(p.clone(), c),
        blood: (p) => this.effects.blood(p.clone()),
        splash: (p, s) => this.effects.splash(p.clone(), s),
        smoke: (p) => this.effects.smoke(p.clone()),
        bubbles: (p, n) => this.effects.bubbles(p.clone(), n),
      },
    };
  }

  private combatHost(): CombatHost {
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- live getters over game state
    const self = this;
    return {
      world: this.collision,
      get enemies() {
        return self.enemies;
      },
      effects: this.effects,
      get state() {
        return self.state;
      },
      camera: this.camera,
      get waterLevel() {
        return self.waterLevel;
      },
      hitEnemy: (e, w, part, point, from) => this.hitEnemy(e, w, part, point, from),
      hitPlayer: (dmg, type, from) => this.damagePlayer(dmg, type, from, 'enemy'),
      playerContains: (p) => {
        const b = this.player.body;
        return Math.hypot(p.x - b.x, p.z - b.z) < b.radius + 0.15 && p.y > b.y && p.y < b.y + b.height + 0.1;
      },
      noise: (pos, r) => this.enemies.noise(pos, r),
      notify: (k) => toast(t(`notify.${k}`), 'bad', 1400),
      get headUnder() {
        return self.player.headUnder;
      },
      shake: (a) => (this.shakeAmt = Math.min(0.6, this.shakeAmt + a)),
      explode: (pos, info, source) => this.explode(pos, info, false, source),
      get feetWet() {
        return self.waterLevel > self.player.body.y + 0.15;
      },
      sonar: (r) => this.sonarPulse(r),
    };
  }

  private rulesEvents(): Omit<RulesEvents, 'startQuest' | 'setStage' | 'completeObjective' | 'completeQuest' | 'failQuest'> {
    return {
      item: (id, delta) => this.onItemDelta(id, delta),
      caps: (d) => d > 0 && this.notify(t('notify.caps', { n: d }), 'good'),
      xp: (n) => this.notify(t('notify.xp', { n }), 'info'),
      levelUp: (lv) => {
        sfx.levelUp();
        this.notify(t('notify.levelUp', { n: lv }), 'quest');
        this.notify(t('notify.perkPoint'), 'quest');
        // Level-up heals to full like Fallout 4.
        this.state.player.hp = this.maxHp().effective;
      },
      faction: (id, d) => this.notify(t(d >= 0 ? 'notify.factionUp' : 'notify.factionDown', { f: tr(`factions.${id}`) }), d >= 0 ? 'good' : 'bad'),
      event: (name) => this.scriptEvent(name),
      spawn: () => {},
      // Opened once the dialogue closes (one modal at a time).
      openTrade: (v) => (this.pendingTrade = v),
      teleport: (loc) => {
        const l = LOCATION.get(loc);
        if (l) this.player.setPosition(l.pos[0], l.pos[1] + 1, l.pos[2]);
      },
      heal: (n) => (this.state.player.hp = Math.min(this.maxHp().effective, this.state.player.hp + n)),
      toxin: (n) => this.addToxin(n),
      recruit: (id) => {
        if (recruitCompanion(this.state, id)) {
          this.notify(t('notify.companionJoined', { name: tr(`npcs.${id}.name`) }), 'good');
          this.companions.sync(true);
        }
      },
      act: (a) => this.companions.react(a),
    };
  }

  private companionHost(): CompanionHost {
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- live getters over game state
    const self = this;
    return {
      world: this.collision,
      get state() {
        return self.state;
      },
      get enemies() {
        return self.enemies;
      },
      get waterLevel() {
        return self.waterLevel;
      },
      get player() {
        const p = self.player;
        return { x: p.body.x, y: p.body.y, z: p.body.z, yaw: p.yaw, eyeY: p.eyeY, crouched: p.crouching, headUnder: p.headUnder, dead: self.state.player.hp <= 0 };
      },
      boatSeat: (out) => (this.boats?.driving ? { pos: this.boats.boat.toWorld(0.9, DECK_Y, -1.4, out), yaw: this.state.boat.yaw } : null),
      hitEnemy: (e, dmg, from, point) => {
        const killed = this.enemies.damage(e, dmg * DIFFICULTY[this.state.difficulty].dmgDealt, from, point, 'torso', 1, false);
        if (killed) this.notify(t('notify.companionKill', { name: tr(`enemies.${e.def.id}.name`) }));
      },
      tracer: (a, b, c) => this.effects.tracer(a, b, c),
      healPlayer: (hp, toxin) => {
        const p = this.state.player;
        if (p.hp >= this.maxHp().effective * 0.9 && p.toxin < 5) return false;
        p.hp = Math.min(this.maxHp().effective, p.hp + hp);
        this.addToxin(-toxin);
        return true;
      },
      playerHpFrac: () => this.state.player.hp / Math.max(1, this.maxHp().effective),
      inCombat: () => this.enemies.detection.combat || this.enemies.list.some((e) => e.alive && e.state === 'combat' && e.target !== null),
      notify: (text, kind) => this.notify(text, kind),
      addTalk: (id, anchor) => this.interactions.add({ id, kind: 'npc', pos: new THREE.Vector3(), anchor, reach: 0.6, data: id.slice(4) }),
      removeTalk: (id) => this.interactions.remove(id),
      bark: (id, key) => this.notify(`${tr(`npcs.${id}.name`)}: ${tr(`companion.${id}.${key}`)}`, key === 'leave' || key === 'down' ? 'bad' : key === 'perk' ? 'quest' : 'info'),
    };
  }

  /** The command key: send the companion at what you're looking at, or call them back. */
  private orderCompanion(eye: THREE.Vector3, dir: THREE.Vector3): void {
    const a = this.companions.active;
    if (!a) {
      this.notify(t('notify.noCompanion'), 'bad');
      return;
    }
    const r = this.companions.command(eye, dir);
    if (r) this.notify(`${tr(`npcs.${a.def.id}.name`)}: ${tr(`companion.${a.def.id}.order_${r}`)}`);
  }

  /** Two-way item transfer with a companion's pack. */
  private openCompanionStorage(id: string): void {
    if (!this.uiRoot) return;
    const s = this.state;
    const c = companionState(s, id);
    const inv = (c.inv ??= []);
    const cap = COMPANION.get(id)?.carry ?? 50;
    const name = tr(`npcs.${id}.name`);
    this.modal = 'storage';
    this.input.exitPointerLock();
    this.storageUi = new StorageUi(
      this.uiRoot,
      s,
      (dir, i) => {
        const moved = transferBetween(s.inventory, inv, cap, dir, i);
        if (moved > 0) sfx.pickup();
        else {
          sfx.ui('deny');
          if (dir === 'store') this.notify(t('companionUi.full', { name }), 'bad');
        }
        this.weapons.syncFromState();
        this.quests.onInventoryChanged();
        this.storageUi?.render();
      },
      () => {
        // "Store junk" hands every junk item over.
        let moved = 0;
        for (let i = s.inventory.length - 1; i >= 0; i--) if (ITEM.get(s.inventory[i]!.id)?.category === 'junk') moved += transferBetween(s.inventory, inv, cap, 'store', i);
        if (moved > 0) sfx.pickup();
        else sfx.ui('deny');
        this.storageUi?.render();
      },
      () => this.closeModal(),
      { title: t('companionUi.title', { name }), sub: t('companionUi.sub', { name }), otherLabel: name, other: () => inv, cap: () => t('boat.storage.cap', { w: weight(inv).toFixed(1), max: cap }), empty: t('companionUi.empty') },
    );
  }

  private questEvents() {
    return {
      started: (id: string) => {
        sfx.questChime(true);
        this.notify(t('notify.questStarted', { q: tr(`quests.${id}.title`, questParams(this.state, id)) }), 'quest');
      },
      stage: (id: string) => {
        this.notify(t('notify.questUpdated', { q: tr(`quests.${id}.title`, questParams(this.state, id)) }), 'quest');
        this.requestAutosave();
      },
      objective: (id: string, obj: string) => this.notify(t('notify.objectiveDone', { o: tr(`quests.${id}.obj.${obj}`, questParams(this.state, id)) }), 'good'),
      completed: (id: string) => {
        sfx.questChime(true);
        const qt = QUEST.get(id)?.type;
        if (qt === 'side' || qt === 'radiant') this.companions.react('help');
        if (qt === 'radiant') {
          const r = radiantReward(this.state.player.level);
          this.state.caps += r.caps;
          addXp(this.state, r.xp, this.quests.rulesEvents);
          this.repChange('flottan', r.rep);
          this.notify(t('notify.jobPaid', { caps: r.caps, xp: r.xp }), 'good');
        }
        this.notify(t('notify.questDone', { q: tr(`quests.${id}.title`, questParams(this.state, id)) }), 'quest');
        this.requestAutosave();
      },
      failed: (id: string) => {
        sfx.questChime(false);
        this.notify(`✗ ${tr(`quests.${id}.title`, questParams(this.state, id))}`, 'bad');
      },
    };
  }

  private notify(text: string, kind: 'info' | 'good' | 'bad' | 'quest' = 'info'): void {
    if (this.attract || !this.uiRoot) return;
    toast(text, kind);
  }

  private onItemDelta(id: string, delta: number): void {
    const d = ITEM.get(id);
    if (delta > 0) {
      this.notify(t('notify.itemAdded', { n: delta, item: itemName(id) }), 'good');
      if (d?.weapon) this.weapons.onWeaponAcquired(id);
    } else if (delta < 0) this.notify(t('notify.itemRemoved', { n: -delta, item: itemName(id) }));
    this.quests.onInventoryChanged();
    if (this.state.equipped.weapon && count(this.state.inventory, this.state.equipped.weapon) <= 0) this.weapons.syncFromState();
  }

  // ================================================================ combat
  maxHp(): { base: number; effective: number } {
    const p = this.state.player;
    return maxHp(this.d.attrs.end, p.level, p.toxin, stat(this.d, 'hpMax'));
  }

  private addToxin(n: number): void {
    if (this.god && n > 0) return;
    const p = this.state.player;
    const before = p.toxin;
    p.toxin = clamp(p.toxin + n, 0, this.maxHp().base - 10);
    if (Math.floor(p.toxin) > Math.floor(before) && n >= 1) this.notify(t('notify.toxin', { n: Math.round(n) }), 'bad');
    p.hp = Math.min(p.hp, this.maxHp().effective);
  }

  private damagePlayer(amount: number, type: DamageType, from: THREE.Vector3 | null, source: 'enemy' | 'fall' | 'drown', toxin = 0): void {
    const s = this.state;
    if (s.player.hp <= 0 || this.attract || this.god) return;
    if (source === 'enemy') amount = this.boats.absorb(amount);
    const dmg = source === 'enemy' ? enemyDamage(amount, type, this.d.dr[type], s.difficulty, this.player.depth > 0.4) : amount;
    s.player.hp -= dmg;
    if (toxin) this.addToxin(toxin * DIFFICULTY[s.difficulty].dmgTaken * toxinMul(this.d));
    if (source === 'enemy' && type === 'toxin') this.addToxin(dmg * 0.3 * toxinMul(this.d));
    if (source === 'fall') this.hurtLimb(Math.random() < 0.5 ? 'legL' : 'legR', dmg * 1.5, amount);
    else if (source === 'enemy') {
      const r = Math.random();
      this.hurtLimb(r < 0.12 ? 'head' : r < 0.5 ? 'torso' : r < 0.62 ? 'armL' : r < 0.74 ? 'armR' : r < 0.87 ? 'legL' : 'legR', dmg, amount);
    }
    this.hurtFlash = Math.min(1, this.hurtFlash + dmg / 30);
    this.shakeAmt = Math.min(0.5, this.shakeAmt + dmg / 60);
    sfx.hurt();
    if (from && this.hud) {
      const dx = from.x - this.player.body.x,
        dz = from.z - this.player.body.z;
      const bearing = Math.atan2(dx, -dz);
      this.hud.damage(bearing + this.player.yaw);
    }
    if (s.player.hp <= 0) this.die(source === 'drown');
  }

  private hurtLimb(limb: keyof GameStateData['player']['limbs'], dmg: number, raw = dmg): void {
    const p = this.state.player;
    // In the suit, the part over the limb takes the hit while it holds.
    const hit = suitLogic.hitPart(this.state, limb as SuitSlot, raw);
    if (hit.absorbed) {
      if (hit.broke) {
        sfx.suit('break');
        this.notify(t('suit.notify.partBroke', { part: tr(`suit.slots.${limb}`).toLowerCase() }), 'bad');
        if (limb === 'head' || limb === 'torso') this.notify(t('suit.notify.unsealed'), 'bad');
        this.d = derive(this.state);
      }
      return;
    }
    const before = p.limbs[limb];
    p.limbs[limb] = clamp(before - dmg / (this.maxHp().base * 0.35), 0, 1);
    if (before > 0 && p.limbs[limb] <= 0) {
      this.notify(t('notify.youCrippled', { part: t(`perksUi.limb.${limb}`).toLowerCase() }), 'bad');
      this.tip('crippled');
    }
  }

  private sonarUntil = 0;
  private sonarRange = 0;

  /** Sonar pulse gadget: enemies within range show on the compass for a while. */
  private sonarPulse(radius: number): void {
    this.sonarUntil = this.realTime + 12;
    this.sonarRange = radius;
    sfx.sonar();
    const b = this.player.body;
    const at = new THREE.Vector3(b.x, Math.max(b.y + 0.5, this.waterLevel), b.z);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      this.effects.tracer(at.clone().add(new THREE.Vector3(Math.cos(a) * 2, 0, Math.sin(a) * 2)), at.clone().add(new THREE.Vector3(Math.cos(a + 0.4) * 2, 0, Math.sin(a + 0.4) * 2)), '#7ff0ff', 0.5);
    }
    const n = this.enemies.list.filter((e) => e.alive && e.center.distanceTo(at) < radius).length;
    this.notify(t('notify.sonar', { n }), 'info');
  }

  private hitEnemy(e: Enemy, w: WeaponDef, part: BodyPart, point: THREE.Vector3, from: THREE.Vector3, extraMul = 1): void {
    const s = this.state;
    const d = this.d;
    const crit = Math.random() < critChance(d, (w as WeaponDef & { critAdd?: number }).critAdd ?? 0);
    const leg = w.legendary ? LEGENDARY.get(w.legendary) : undefined;
    const pen = Math.min(0.9, stat(d, 'armorPen') + (leg?.stats?.armorPen ?? 0));
    const target = pen ? { ...e.def, armor: Object.fromEntries(Object.entries(e.def.armor).map(([k, v]) => [k, (v ?? 0) * (1 - pen)])) } : e.def;
    let dmg = playerDamage(w, { attributes: d.attrs, perkBonus: damageBonus(d, w.class, w.damageType) }, target, part, s.difficulty, crit);
    if (crit) dmg *= 1 + stat(d, 'critDmg');
    if (w === FISTS || w.class === 'melee') dmg *= 1 + (d.attrs.str - 1) * 0.05;
    // Smygattack: unaware targets take extra damage.
    if (e.alive && e.state !== 'combat' && e.awareness < 0.9) {
      const mul = (2 + stat(d, 'sneakDmg')) * (w.sneakMul ?? 1);
      dmg *= mul;
      toast(t('notify.sneak', { n: mul.toFixed(1) }), 'good', 900);
    } else if (crit) toast(t('notify.critical'), 'good', 800);
    dmg *= extraMul;
    // Legendary on-hit effects.
    const fx = leg?.effect;
    if (fx === 'tidal' && (this.waterLevel > this.player.body.y + 0.15 || e.body.y < this.waterLevel)) dmg *= 1.4;
    if (fx === 'merciless' && e.hp >= e.maxHp) dmg *= 1.5;
    if (fx === 'toxic') dmg += applyArmor(dmg * 0.35 * (e.def.weakness?.toxin ?? 1), e.def.armor.toxin ?? 0);
    const killed = this.enemies.damage(e, dmg, from, point, part, w.class === 'melee' || w.class === 'shotgun' ? 1.3 : 1);
    if (fx === 'leech') this.state.player.hp = Math.min(this.maxHp().effective, this.state.player.hp + 4);
    if (fx === 'explosive') this.explode(point.clone(), { damage: 14, type: 'ballistic', radius: 1.6, fuse: 0, effect: 'frag' }, true);
    if (fx === 'storm' && Math.random() < 0.25) {
      const near = this.enemies.list.find((o) => o !== e && o.alive && o.center.distanceTo(point) < 8);
      if (near) {
        this.effects.arc(point.clone(), near.center.clone());
        sfx.shot('arc', point, 0.6);
        this.enemies.damage(near, applyArmor(20 * (near.def.weakness?.electric ?? 1), near.def.armor.electric ?? 0), point, near.center.clone(), 'torso', 0.5);
      }
    }
    this.hud?.hitMarker(killed);
    this.targetEnemy = { e, t: 3 };
    if (part === 'head' && !killed) sfx.impact('flesh', point);
  }

  /** Grenade / explosive detonation: radial damage with falloff and cover. */
  /** `small`: a legendary on-hit blast – quieter, and never hurts the player. */
  private explode(pos: THREE.Vector3, info: ThrownInfo, small = false, source: 'player' | 'enemy' = 'player'): void {
    const s = this.state;
    const emp = info.effect === 'emp';
    const under = pos.y < this.waterLevel;
    if (emp) for (let i = 0; i < 6; i++) this.effects.sparks(pos.clone(), new THREE.Vector3(Math.random() - 0.5, 1, Math.random() - 0.5));
    else if (small) this.effects.sparks(pos.clone(), new THREE.Vector3(0, 1, 0));
    else this.effects.explosion(pos.clone());
    if (under) this.effects.bubbles(pos.clone(), 24);
    if (Math.abs(pos.y - this.waterLevel) < 1.5) this.effects.splash(new THREE.Vector3(pos.x, this.waterLevel, pos.z), 2.2);
    if (small) sfx.impact('metal', pos);
    else sfx.explosion(pos, emp);
    this.enemies.noise(pos, small ? 15 : 45);
    const hostile = source === 'enemy';
    const bonus = 1 + damageBonus(this.d, 'thrown', info.type);
    // Enemy explosives hurt their own side less, and the player's perks don't apply.
    const mul = hostile ? 0.5 : DIFFICULTY[s.difficulty].dmgDealt * bonus;
    for (const e of [...this.enemies.list]) {
      if (!e.alive) continue;
      const c = e.center.clone();
      const dist = c.distanceTo(pos);
      if (dist > info.radius) continue;
      const dir = c.clone().sub(pos);
      const len = dir.length() || 1;
      dir.divideScalar(len);
      const blocked = this.collision.raycast(pos.x, pos.y + 0.2, pos.z, dir.x, dir.y, dir.z, Math.max(0, len - 0.6));
      const fall = (1 - (dist / info.radius) * 0.7) * (blocked ? 0.3 : 1);
      let dmg = info.damage * fall * mul * (e.def.weakness?.[info.type] ?? 1);
      if (emp) {
        if (e.def.kind === 'machine') {
          dmg *= 2;
          this.enemies.stun(e, 4 * fall + 1.5);
        } else dmg *= 0.25;
      }
      dmg = applyArmor(dmg, (e.def.armor[info.type] ?? 0) * (hostile ? 1 : 1 - Math.min(0.9, stat(this.d, 'armorPen'))));
      const killed = this.enemies.damage(e, dmg, pos, c, 'leg', 0.6, !hostile);
      if (hostile) continue;
      this.hud?.hitMarker(killed);
      this.targetEnemy = { e, t: 3 };
    }
    if (small) return;
    // The player is not immune to their own grenades.
    const b = this.player.body;
    const pc = new THREE.Vector3(b.x, b.y + 0.9, b.z);
    const pd = pc.distanceTo(pos);
    this.shakeAmt = Math.min(0.8, this.shakeAmt + Math.max(0, 1 - pd / 30) * 0.7);
    if (pd < info.radius && !emp) {
      const fall = 1 - (pd / info.radius) * 0.7;
      this.damagePlayer(info.damage * fall * (hostile ? 1 : 0.6), info.type, pos, 'enemy');
    }
    if (info.effect === 'toxin' && pd < info.radius) this.addToxin(10 * toxinMul(this.d));
  }

  /** Change reputation (with rivals) and tell the player. */
  repChange(faction: string, delta: number): void {
    for (const c of changeRep(this.state, faction, delta)) this.notify(t(c.delta >= 0 ? 'notify.factionUp' : 'notify.factionDown', { f: tr(`factions.${c.id}`) }), c.delta >= 0 ? 'good' : 'bad');
  }

  private onEnemyKilled(e: Enemy): void {
    const s = this.state;
    s.stats.kills++;
    // Killing a member of a faction that wasn't at war with you costs standing.
    if (!hostileTo(s, e.def) && FACTION.has(e.def.faction)) this.repChange(e.def.faction, KILL_PENALTY);
    this.companions.react(e.def.kind === 'human' ? (e.provoked || !hostileTo(s, e.def) ? 'kill_innocent' : 'kill_human') : e.def.kind === 'machine' ? 'kill_machine' : 'kill_creature');
    if (!e.id.startsWith('event:') && !e.id.startsWith('enc:')) s.world.killed.push(e.id);
    addXp(s, e.def.xp * (e.variant === 'young' || e.variant === 'scum' ? 0.8 : 1), this.quests.rulesEvents);
    if (e.def.deathFlag) s.world.flags[e.def.deathFlag] = true;
    this.quests.onKill(e.tag);
    this.quests.onFlag();
    const rng = new Rng(hashString(e.id) ^ s.world.seed);
    const loot = rollLoot(e.def.loot, rng, this.d.attrs.ins + stat(this.d, 'loot') * 3);
    e.loot = loot.items;
    e.caps = loot.caps;
    if (e.legendary) {
      const drop = legendaryDrop(rng, s.player.level);
      if (drop) e.loot.push(drop);
      e.caps += 30 + s.player.level * 4;
      this.notify(t('notify.legendaryKill', { name: tr(`enemies.${e.def.id}.name`) }), 'good');
    }
    // Bloaters and kamikaze drones go off when they die.
    if (e.def.burst) {
      const bu = e.def.burst;
      this.explode(e.center.clone(), { damage: bu.damage * e.dmgMul, type: bu.type, radius: bu.radius, fuse: 0, effect: bu.toxin ? 'toxin' : 'frag' }, false, 'enemy');
    }
    const id = `corpse:${e.id}`;
    this.interactions.add({ id, kind: 'corpse', pos: new THREE.Vector3(), anchor: e.model.root, data: e });
    // Corpse interaction point a bit above the root.
    const anchor = new THREE.Object3D();
    anchor.position.set(0, e.def.flies ? 0.2 : 0.5, 0);
    e.model.root.add(anchor);
    this.interactions.get(id)!.anchor = anchor;
  }

  private die(drowned: boolean): void {
    if (this.modal === 'death') return;
    this.state.player.hp = 0;
    this.closeModal();
    this.build.exit();
    this.buildUi?.remove();
    this.buildUi = null;
    this.modal = 'death';
    this.input.exitPointerLock();
    if (this.uiRoot)
      this.deathUi = new DeathUi(
        this.uiRoot,
        drowned,
        () => this.events.emit('died', {}),
        () => this.events.emit('quit', {}),
      );
  }

  // ================================================================ spawns
  private updateSpawns(): void {
    const b = this.player.body;
    for (const loc of LOCATIONS) {
      if (!loc.spawns?.length) continue;
      const d = Math.hypot(loc.pos[0] - b.x, loc.pos[2] - b.z);
      if (d < SPAWN_RADIUS && !this.spawned.has(loc.id)) {
        if (this.spawnLocation(loc)) this.spawned.add(loc.id);
      } else if (d > DESPAWN_RADIUS && this.spawned.has(loc.id)) {
        this.spawned.delete(loc.id);
        for (const e of [...this.enemies.list]) if (e.id.startsWith(`${loc.id}:`)) this.removeEnemy(e);
      }
    }
    // Clear far-away corpses.
    for (const e of [...this.enemies.list]) {
      if (!e.alive && e.deadT > 60 && Math.hypot(e.body.x - b.x, e.body.z - b.z) > 80) this.removeEnemy(e);
    }
  }

  private removeEnemy(e: Enemy): void {
    this.enemies.remove(e);
    this.interactions.remove(`corpse:${e.id}`);
  }

  /** Spawn a location's enemies; false if the ground under it isn't loaded yet. */
  private spawnLocation(loc: LocationDef): boolean {
    const s = this.state;
    const ground = groundY(loc.pos[0], loc.pos[2]);
    const ly = locY(loc);
    const raised = ly > ground + 1;
    if (raised) {
      const probe = this.collision.raycast(loc.pos[0], ly + 4, loc.pos[2], 0, -1, 0, 8);
      if (!probe) return false;
    }
    // Enemies scale with the player but stay inside the zone's level band.
    const band = ZONE.get(loc.zone)?.levelRange ?? [1, 99];
    const level = Math.min(band[1], Math.max(band[0], s.player.level));
    loc.spawns!.forEach((sp, gi) => {
      const def = ENEMY.get(sp.enemy)!;
      if (sp.requires && !s.world.flags[sp.requires]) return;
      for (let n = 0; n < sp.count; n++) {
        const id = `${loc.id}:${gi}:${n}`;
        if (s.world.killed.includes(id)) continue;
        const rng = new Rng(hashString(id));
        const r = sp.radius ?? 6;
        let x = loc.pos[0] + rng.range(-r, r),
          z = loc.pos[2] + rng.range(-r, r);
        let y = Math.max(groundY(x, z), -40);
        if (raised) {
          const hit = this.collision.raycast(x, ly + 4, z, 0, -1, 0, 10);
          if (hit) y = ly + 4 - hit.dist;
          else {
            x = loc.pos[0];
            z = loc.pos[2];
            y = ly + 0.2;
          }
        }
        if (def.flies) y = Math.max(y, this.waterLevel) + 4 + rng.range(0, 3);
        this.enemies.spawn(sp.enemy, id, sp.tag ?? loc.id, new THREE.Vector3(x, y + 0.05, z), Math.max(sp.level ?? 1, level));
      }
    });
    return true;
  }

  // ================================================================ scripted events
  private scriptEvent(name: string): void {
    if (name === 'drone_attack') this.droneAttack();
    else if (name === 'ending') {
      // Shown once the dialogue that chose the ending has closed.
      if (this.modal === 'dialogue') this.pendingEpilogue = true;
      else this.playEpilogue();
    } else if (name === 'radiant_offer') this.offerRadiant();
    else if (name.startsWith('companion_')) this.companionOrder(name.slice(10));
  }

  /** Companions open up (their personal quest) once affinity reaches COMPANION_QUEST_AT. */
  private startCompanionQuests(): void {
    const s = this.state;
    for (const c of COMPANION.values()) {
      const st = s.companions[c.id];
      if (!c.quest || !st?.recruited || st.affinity < COMPANION_QUEST_AT || s.quests[c.quest] || !QUEST.has(c.quest)) continue;
      this.quests.start(c.quest);
    }
  }

  /** Takbyn's notice board: take the next radiant job. */
  private offerRadiant(): void {
    const s = this.state;
    const pick = pickRadiant(s, new Rng(hashString(`rq:${Math.floor(s.world.time)}`) ^ s.world.seed));
    if (!pick) return this.notify(t('notify.noJobs'), 'bad');
    resetRadiant(s, pick.quest, pick.loc);
    this.quests.start(pick.quest);
    s.trackedQuest = pick.quest;
  }

  /** The ending's epilogue slideshow; afterwards the world stays open for play. */
  playEpilogue(): void {
    const ending = chosenEnding(this.state);
    if (!ending || !this.uiRoot || this.epilogueUi) return;
    this.modal = 'epilogue';
    this.input.exitPointerLock();
    this.music.combatLevel = 0;
    const finish = () => {
      this.epilogueUi = null;
      this.state.world.flags.game_finished = true;
      this.quests.onFlag();
      this.modal = 'none';
      this.input.reset();
    };
    this.epilogueUi = new EpilogueUi(
      this.uiRoot,
      epilogueSlides(this.state, ending),
      () => {
        finish();
        this.requestAutosave();
        if (this.input.lastDevice === 'keyboard') this.input.requestPointerLock();
      },
      () => {
        finish();
        this.requestAutosave();
        this.events.emit('quit', {});
      },
    );
  }

  // ================================================================ settlements
  private settleTimer = 0;
  /** Attackers on the settlement the player is defending. */
  private defending: { sid: string; prefix: string } | null = null;

  /** Is the player at this settlement (outdoors, within reach of it)? */
  private atSettlement(sid: string): boolean {
    const d = SETTLEMENT.get(sid);
    const loc = d && LOCATION.get(d.location);
    if (!loc || this.interiorDef) return false;
    const b = this.player.body;
    return Math.hypot(b.x - loc.pos[0], b.z - loc.pos[2]) < d.half + 90;
  }

  /** Run the settlements' clock, announce what happened and stage attacks the player is there for. */
  private updateSettlements(dt: number): void {
    this.settleTimer -= dt;
    if (this.settleTimer > 0) return;
    this.settleTimer = 1;
    const s = this.state;
    this.syncSettlers();
    const storm = this.env.storm;
    const events = simulate(s, (time) => ({ tideRate: tideRateAt(time), storm }), (sid) => this.atSettlement(sid));
    for (const { sid, e } of events) {
      const bad = /lost|incoming|hungry|thirsty|leave|damage|conflict\.start/.test(e.key);
      const quiet = e.key === 'caravan.arrived' || e.key === 'conflict.resolved';
      if (!quiet) this.notify(this.settlementText(e.key, e.params), bad ? 'bad' : e.key.endsWith('won') ? 'good' : 'info');
      if (e.key.endsWith('.incoming')) this.stageAttack(sid);
    }
    // An attack that ended in the simulation (player left, time ran out): clear its attackers.
    if (this.defending && !settlementState(s, this.defending.sid).attack) {
      for (const e of [...this.enemies.list]) if (e.id.startsWith(this.defending.prefix) && e.alive) this.removeEnemy(e);
      this.defending = null;
    }
    // Every attacker down: the player won it.
    if (this.defending && !this.enemies.list.some((e) => e.alive && e.id.startsWith(this.defending!.prefix))) {
      const sid = this.defending.sid;
      const a = settlementState(s, sid).attack;
      this.defending = null;
      if (a) {
        const e = resolveAttack(s, sid, new Rng(s.world.seed ^ Math.floor(s.world.time)), a.kind, a.strength, true);
        this.notify(this.settlementText(e.key, e.params), 'good');
        addXp(s, 40 + a.strength * 5, this.quests.rulesEvents);
        this.repChange('flottan', 2);
      }
    }
    // Shop takings go to the player when they are there.
    for (const d of SETTLEMENT.values()) {
      if (!isOwned(s, d.id) || (settlementState(s, d.id).caps ?? 0) < 5 || !this.atSettlement(d.id)) continue;
      const n = collectCaps(s, d.id);
      this.notify(t('settlementUi.collected', { n, s: tr(`locations.${d.location}.name`) }), 'good');
    }
  }

  // ================================================================ tips
  /** Queue a first-time tip (each is shown once per save, if tips are on). */
  tip(id: TipId): void {
    const f = this.state.world.flags;
    if (!this.settings.tips || f[`tip:${id}`] || this.tipQueue.includes(id)) return;
    this.tipQueue.push(id);
  }

  /** Watch for the situations tips explain, and show the next one when the HUD is free. */
  private updateTips(dt: number): void {
    const s = this.state;
    const p = s.player;
    if (this.realTime > 1.5) this.tip('move');
    if (this.realTime > 45) this.tip('pip');
    if (this.realTime > 240) this.tip('tide');
    if (this.player.depth > 1) this.tip('dive');
    if (this.enemies.detection.combat) {
      this.tip('shoot');
      if (p.level >= 2) this.tip('focus');
    }
    if (p.toxin > 10) this.tip('toxin');
    if (p.perkPoints > 0) this.tip('perk');
    if (s.suit) this.tip('suit');
    if (Object.values(s.companions).some((c) => c.active)) this.tip('companion');
    if (Object.values(s.settlements).some((x) => (x.settlers?.length ?? 0) > 0)) this.tip('settlement');
    this.tipTimer -= dt;
    if (this.tipTimer > 0 || !this.hud || this.modal !== 'none' || this.hud.tipShowing) return;
    const id = this.tipQueue.shift();
    if (!id) return;
    s.world.flags[`tip:${id}`] = true;
    const x = tipsText[id] as { key: string; touch?: string };
    this.hud.tip(tr(`tips.${id}.${this.input.lastDevice === 'touch' && x.touch ? 'touch' : 'key'}`));
    this.tipTimer = 11;
  }

  // ================================================================ djuphavsdräkten
  /** Caravan barges moored at the docks of settlements near the player (they bob with the swell). */
  private updateCaravans(): void {
    const s = this.state;
    const want = new Set<string>();
    if (!this.interiorDef)
      for (const [a, b] of settlementRoutes(s)) {
        const c = caravanAt(a, b, s.world.time);
        if (!c?.docked || !this.atSettlement(c.docked)) continue;
        const key = `${a}|${b}`;
        want.add(key);
        let g = this.caravans.get(key);
        if (!g) {
          g = caravanBarge();
          this.scene.add(g);
          this.caravans.set(key, g);
        }
        const d = dockPos(c.docked)!;
        g.position.set(d[0], this.waterLevel + waveHeight(d[0], d[2], this.realTime, 1 + this.env.storm) * 0.6 - 0.15, d[2]);
        g.rotation.set(Math.sin(this.realTime * 0.9 + d[0]) * 0.03, c.heading, Math.sin(this.realTime * 0.7) * 0.04);
      }
    for (const [k, g] of this.caravans)
      if (!want.has(k)) {
        g.removeFromParent();
        this.caravans.delete(k);
      }
  }

  /** Routes and where each caravan is, for the map. */
  caravanMap(): { a: [number, number]; b: [number, number]; at: [number, number] }[] {
    const s = this.state;
    return settlementRoutes(s).flatMap(([a, b]) => {
      const A = dockPos(a),
        B = dockPos(b),
        c = caravanAt(a, b, s.world.time);
      return A && B && c ? [{ a: [A[0], A[2]] as [number, number], b: [B[0], B[2]] as [number, number], at: [c.x, c.z] as [number, number] }] : [];
    });
  }

  /** Show the empty frame where it stands, drain the core while worn. */
  private updateSuit(dt: number): void {
    const s = this.state;
    const st = s.suit;
    if (st?.wearing) {
      const pc = this.player;
      const activity: suitLogic.SuitActivity = pc.depth > 1 ? 'swim' : pc.speed > 0.6 ? 'move' : 'idle';
      const r = suitLogic.drainCore(s, dt, activity, stat(this.d, 'coreDrain'));
      if (r === 'swapped') {
        sfx.suit('cell');
        this.notify(t('suit.notify.coreSwap'));
        this.suitWarn = 100;
      } else if (r === 'empty') {
        this.notify(t('suit.notify.coreEmpty'), 'bad');
        this.exitSuit(true);
      } else
        for (const lim of [25, 10])
          if (st.core < lim && this.suitWarn > lim) {
            this.suitWarn = lim;
            this.notify(t('suit.notify.coreLow', { n: lim }), 'bad');
          }
    }
    // The frame in the world (where it waits to be found, or where it was left).
    let at: [number, number, number, number] | null = st ? st.at : null;
    if (!st && !this.interiorDef) {
      const loc = LOCATION.get(suitLogic.SUIT_HOME.at);
      if (loc && !this.suitHome && Math.hypot(this.player.body.x - loc.pos[0], this.player.body.z - loc.pos[2]) < 100) {
        const o = suitLogic.SUIT_HOME.offset;
        // Above the highest tide, so it is seen from the water.
        this.suitHome = findSpot(this.collision, loc.pos[0] + o[0], Math.max(loc.pos[1], TIDE_MEAN + TIDE_AMP) + 3, loc.pos[2] + o[2], { radius: 16, depth: 30, dry: TIDE_MEAN + TIDE_AMP + 0.3, head: 2.2 });
      }
      if (this.suitHome) at = [this.suitHome.x, this.suitHome.y, this.suitHome.z, 0];
    }
    const show = !!at && !this.interiorDef && Math.hypot(this.player.body.x - at[0], this.player.body.z - at[2]) < 140;
    const parts: Partial<Record<SuitSlot, number>> = {};
    const broken: SuitSlot[] = [];
    for (const [slot, p] of Object.entries(st?.parts ?? { torso: { id: 'suit_m1_torso', hp: 1 }, head: { id: 'suit_m1_head', hp: 1 }, legL: { id: 'suit_m1_legL', hp: 1 }, legR: { id: 'suit_m1_legR', hp: 1 } }) as [SuitSlot, suitLogic.SuitPartState][]) {
      parts[slot] = SUIT_PART.get(p.id)?.mark ?? 1;
      if (p.hp <= 0) broken.push(slot);
    }
    const key = show && at ? JSON.stringify([at, parts, broken, (st?.core ?? 30) > 0]) : '';
    if (this.suitFrame?.key === key) return;
    if (this.suitFrame) {
      this.suitFrame.group.removeFromParent();
      this.interactions.remove('suit');
      this.suitFrame = null;
    }
    if (!key || !at) return;
    const group = suitFrameModel(parts, broken, (st?.core ?? 30) / 100);
    group.position.set(at[0], at[1], at[2]);
    group.rotation.y = at[3];
    this.scene.add(group);
    this.suitFrame = { group, key };
    this.interactions.add({ id: 'suit', kind: 'suit', pos: new THREE.Vector3(at[0], at[1] + 1.3, at[2]), anchor: null, reach: 0.8 });
  }

  private useSuitFrame(): void {
    const s = this.state;
    if (!s.suit) {
      if (!this.suitHome) return;
      suitLogic.findFrame(s, [this.suitHome.x, this.suitHome.y, this.suitHome.z, 0]);
      this.notify(t('suit.notify.found'), 'quest');
      addXp(s, 50, this.quests.rulesEvents);
    }
    this.openSuit();
  }

  private openSuit(): void {
    const s = this.state;
    if (!this.uiRoot || !s.suit) return;
    this.modal = 'suit';
    this.input.exitPointerLock();
    const workshop = () => [...SETTLEMENT.values()].some((d) => isOwned(s, d.id) && this.atSettlement(d.id));
    const partName = (slot: SuitSlot) => tr(`suit.slots.${slot}`);
    this.suitUi = new SuitUi(this.uiRoot, {
      state: s,
      workshop,
      enter: () => this.enterSuit(),
      insertCore: () => {
        if (suitLogic.insertCore(s)) {
          sfx.suit('cell');
          this.notify(t('suit.notify.inserted'));
        }
      },
      install: (stack) => {
        const id = stack.id;
        if (suitLogic.installPart(s, stack)) this.notify(t('suit.notify.installed', { part: tr(`items.${id}.name`) }));
      },
      remove: (slot) => {
        if (suitLogic.removePart(s, slot)) this.notify(t('suit.notify.removed', { part: partName(slot) }));
      },
      repair: (slot) => {
        if (!workshop()) return;
        if (suitLogic.repairPart(s, slot)) {
          sfx.ui('grant');
          this.notify(t('suit.notify.repaired', { part: partName(slot) }), 'good');
        }
      },
      mod: (slot, id) => {
        if (!workshop()) return;
        if (suitLogic.installMod(s, slot, id)) {
          sfx.ui('grant');
          this.notify(t('suit.notify.modded', { mod: tr(`suit.mods.${id}.name`), part: partName(slot).toLowerCase() }), 'good');
        }
      },
      close: () => this.closeModal(),
    });
  }

  private enterSuit(): void {
    const s = this.state;
    const at = s.suit?.at;
    if (!at || !suitLogic.enter(s)) return;
    this.closeModal();
    this.player.setPosition(at[0], at[1] + 0.05, at[2]);
    this.player.yaw = at[3] + Math.PI;
    this.suitWarn = 100;
    this.d = derive(s);
    sfx.ui('unlock');
    sfx.suit('in');
    this.notify(t('suit.notify.enter'));
  }

  /** Climb out where you stand (or, with the core dead, wherever the suit gets stuck). */
  exitSuit(forced = false): void {
    const s = this.state;
    if (!s.suit?.wearing) return;
    const b = this.player.body;
    if (!forced && this.interiorDef) return this.notify(t('suit.notify.noExitInside'), 'bad');
    if (!forced && (this.player.depth > 0.6 || !b.grounded)) return this.notify(t('suit.notify.noExitWater'), 'bad');
    let spot = new THREE.Vector3(b.x, b.y, b.z);
    if (forced && (this.interiorDef || this.player.depth > 0.6 || !b.grounded)) {
      // The dead suit is towed to the nearest dry place by the next tide (and so are you).
      const dry = this.interiorDef ? null : findSpot(this.collision, b.x, this.waterLevel, b.z, { radius: 40, depth: 30, dry: TIDE_MEAN + TIDE_AMP, head: 2 });
      if (dry) spot = dry;
    }
    const yaw = this.player.yaw + Math.PI;
    suitLogic.exit(s, this.interiorDef ? (s.suit.at ?? [spot.x, spot.y, spot.z, yaw]) : [spot.x, spot.y, spot.z, yaw]);
    // Step out to whichever side is free: back, left, right, front.
    const yaw0 = this.player.yaw;
    let out = spot.clone();
    for (const a of [Math.PI, Math.PI / 2, -Math.PI / 2, 0]) {
      const dx = -Math.sin(yaw0 + a),
        dz = -Math.cos(yaw0 + a);
      if (this.collision.raycast(spot.x, spot.y + 1.1, spot.z, dx, 0, dz, 1.6)) continue;
      const f = findSpot(this.collision, spot.x + dx * 1.2, spot.y + 0.4, spot.z + dz * 1.2, { radius: 0, depth: 4, head: 1.7 });
      if (f) {
        out = f;
        break;
      }
    }
    this.player.setPosition(out.x, out.y + 0.05, out.z);
    this.d = derive(s);
    sfx.ui('click');
    sfx.suit('out');
    this.notify(t('suit.notify.exit'));
  }

  /** Text for a settlement event (names of places and items filled in). */
  settlementText(key: string, params: Record<string, string | number> = {}): string {
    return eventText(key, params);
  }

  /** Settlers of the settlements the player is at stand around in them (and leave when they move or go). */
  private syncSettlers(): void {
    const s = this.state;
    const want = new Set<string>();
    for (const d of SETTLEMENT.values()) {
      const loc = LOCATION.get(d.location);
      if (!loc || !isOwned(s, d.id) || !this.atSettlement(d.id)) continue;
      const settlers = settlementState(s, d.id).settlers;
      settlers.forEach((x, i) => {
        want.add(x.id);
        if (this.settlerNpcs.get(x.id) === d.id) return;
        if (this.settlerNpcs.has(x.id)) this.removeNpc(x.id);
        const o = d.spots[i % d.spots.length]!;
        const ring = Math.floor(i / d.spots.length);
        const spot = findSpot(this.collision, loc.pos[0] + o[0] + ring * 1.3, loc.pos[1] + o[1] + 1, loc.pos[2] + o[2] - ring * 0.9, { radius: 5, depth: 12, dry: TIDE_MEAN + TIDE_AMP, head: 1.7 });
        if (!spot) return;
        for (const l of ['sv', 'en'] as const) registerStrings(l, 'npcs', { [x.id]: { name: x.name } });
        const yaw = Math.atan2(loc.pos[0] - spot.x, loc.pos[2] - spot.z) + new Rng(x.seed).range(-1, 1);
        if (this.addNpc({ id: x.id, x: spot.x, y: spot.y, z: spot.z, yaw, look: settlerLook(x) }, null)) this.settlerNpcs.set(x.id, d.id);
      });
    }
    for (const id of [...this.settlerNpcs.keys()])
      if (!want.has(id)) {
        this.removeNpc(id);
        this.settlerNpcs.delete(id);
      }
  }

  /** What the settlement screens can do. */
  private settlementHost(): SettlementUiHost {
    const s = this.state;
    const place = (sid: string) => tr(`locations.${SETTLEMENT.get(sid)?.location ?? sid}.name`);
    return {
      state: s,
      assign: (id, job, route) => {
        if (assignJob(s, id, job, route)) sfx.ui('click');
      },
      move: (id, to) => {
        const x = findSettler(s, id)?.settler;
        if (x && moveSettler(s, id, to)) this.notify(t('settlementUi.moved', { n: x.name, s: place(to) }));
        else sfx.ui('deny');
      },
      repair: (sid) => {
        if (repairAll(s, sid)) {
          sfx.ui('grant');
          this.notify(t('settlementUi.repaired', { s: place(sid) }), 'good');
          this.quests.onInventoryChanged();
        } else this.notify(t('settlementUi.cantRepair'), 'bad');
      },
      give: (sid) => {
        const x = giveRequest(s, sid);
        if (!x) return;
        this.notify(t('settlementUi.given', { n: x.name }), 'good');
        addXp(s, 15, this.quests.rulesEvents);
        this.quests.onInventoryChanged();
      },
      calm: (sid) => {
        const ok = Math.random() < checkChance(speechCharisma(this.d), CALM_DIFFICULTY);
        const st = settlementState(s, sid);
        if (!st.conflict || st.conflict.tried) return;
        if (settleConflict(s, sid, ok)) {
          this.notify(t('settlementUi.calmed'), 'good');
          addXp(s, 20, this.quests.rulesEvents);
        } else this.notify(t('settlementUi.calmFail'), 'bad');
      },
      calmChance: () => checkChance(speechCharisma(this.d), CALM_DIFFICULTY),
    };
  }

  /** Talking to a settler opens their panel. */
  /** The weapon wheel: carried weapons in a ring; the world waits. */
  private openWheel(): void {
    if (!this.uiRoot) return;
    this.modal = 'wheel';
    this.input.exitPointerLock();
    this.wheel = new WeaponWheel(this.uiRoot, {
      state: this.state,
      equip: (id) => {
        if (id !== (this.state.equipped.weapon ?? null)) this.weapons.equipItem(id);
      },
      close: () => this.closeModal(),
    });
  }

  /** The debug panel (F9 or three taps on the clock). */
  private openDebug(): void {
    if (!this.uiRoot || this.modal !== 'none') return;
    const s = this.state;
    this.modal = 'debug';
    this.input.exitPointerLock();
    const host: DebugHost = {
      state: s,
      god: this.god,
      setGod: (on) => (this.god = host.god = on),
      teleport: (id) => void this.debugTeleport(id),
      give: (id, n) => {
        const lower = id.toLowerCase();
        const item = ITEM.has(id) ? id : ITEMS_LIST.find((it) => tr(`items.${it.id}.name`).toLowerCase() === lower)?.id;
        if (!item) {
          this.notify(t('debug.noItem'), 'bad');
          return false;
        }
        add(s.inventory, item, n);
        this.notify(t('debug.given', { n, item: tr(`items.${item}.name`) }), 'good');
        return true;
      },
      caps: (n) => (s.caps += n),
      xp: (n) => addXp(s, n, this.quests.rulesEvents),
      heal: () => {
        const p = s.player;
        p.toxin = 0;
        p.hp = this.maxHp().effective;
        p.oxygen = 1;
        for (const k of Object.keys(p.limbs) as (keyof typeof p.limbs)[]) p.limbs[k] = 1;
      },
      skipTo: (kind) => {
        s.world.time += timeUntilTide(s.world.time, kind);
        this.waterLevel = this.computeWater();
      },
      advance: (h) => {
        s.world.time += h * HOUR;
        this.waterLevel = this.computeWater();
      },
      storm: (on) => {
        const w = s.world.weather;
        w.storm = w.target = on ? 0.95 : 0;
        this.env.storm = w.storm;
      },
      stormy: () => this.env.storm > 0.5,
      setStage: (q, n) => {
        if (!s.quests[q]) this.quests.start(q);
        const st = s.quests[q]!;
        st.status = 'active';
        this.quests.setStage(q, n);
        this.notify(t('debug.stageSet', { q: tr(`quests.${q}.title`), n }), 'quest');
      },
      complete: (q) => {
        if (!s.quests[q]) this.quests.start(q);
        this.quests.complete(q);
      },
      close: () => this.closeModal(),
    };
    this.debugUi = new DebugUi(this.uiRoot, host);
  }

  /** Debug teleport: no travel time, no blocks, and out of any interior first. */
  private async debugTeleport(id: string): Promise<void> {
    const loc = LOCATION.get(id);
    if (!loc) return;
    this.closeModal();
    if (this.interiorDef) await this.leaveInterior();
    if (this.boats.driving) this.boats.disembark?.();
    this.encounters.clear();
    this.chunks.preload(loc.pos[0], loc.pos[2]);
    const p = this.landingNear(loc);
    this.player.setPosition(p[0], p[1], p[2]);
    if (!this.state.world.discovered.includes(id)) this.state.world.discovered.push(id);
    this.notify(t('debug.moved', { loc: tr(`locations.${id}.name`) }));
  }

  private openSettler(id: string): void {
    const f = findSettler(this.state, id);
    if (!f || !this.uiRoot) return;
    const x = f.settler;
    this.modal = 'settler';
    this.input.exitPointerLock();
    const n = this.npcs.get(id);
    if (n) n.talking = true;
    const rng = new Rng(x.seed ^ Math.floor(this.state.world.time / 600));
    const mood = x.happiness < 30 ? 'unhappy' : x.happiness >= 75 && rng.chance(0.5) ? 'happy' : rng.pick(x.traits);
    const lines = (settlementsText.barks as Record<string, readonly string[] | undefined>)[mood] ?? [];
    const bark = lines.length ? rng.pick(lines) : '…';
    this.settlerUi = new SettlerUi(this.uiRoot, this.settlementHost(), id, bark, () => this.closeModal(), () => {
      this.closeModal();
      this.openTrade('market');
    });
  }

  /** Raiders or creatures come for a settlement while the player is there. */
  private stageAttack(sid: string): void {
    const s = this.state;
    const d = SETTLEMENT.get(sid)!;
    const loc = LOCATION.get(d.location)!;
    const a = settlementState(s, sid).attack;
    if (!a) return;
    const zone = ZONE.get(loc.zone);
    const kind = a.kind === 'raid' ? 'human' : 'creature';
    const pool = (zone?.enemies ?? []).map((x) => ENEMY.get(x.id)).filter((e) => e && e.kind === kind && e.ai !== 'boss');
    const def = pool.length ? pool[0]! : ENEMY.get(a.kind === 'raid' ? 'raider' : 'mudcrab')!;
    const n = Math.max(2, Math.min(7, Math.round(a.strength / 4)));
    const prefix = `defend:${sid}:${Math.floor(s.world.time)}:`;
    const rng = new Rng(hashString(prefix));
    const lvl = Math.max(s.player.level, zone?.levelRange[0] ?? 1);
    for (let i = 0; i < n; i++) {
      const ang = rng.range(0, Math.PI * 2);
      const r = d.half + 10 + rng.range(0, 8);
      const x = loc.pos[0] + Math.cos(ang) * r,
        z = loc.pos[2] + Math.sin(ang) * r;
      const e = pool.length ? rng.pick(pool)! : def;
      // Swimmers and boats come by water; walkers need something to stand on.
      const spot = findSpot(this.collision, x, loc.pos[1], z, { radius: 10, depth: 30 });
      const pos = spot ?? new THREE.Vector3(x, this.waterLevel - 0.5, z);
      if (e.flies) pos.y = Math.max(pos.y, this.waterLevel) + 4;
      this.enemies.spawn(e.id, `${prefix}${i}`, `defend:${sid}`, pos, lvl);
    }
    this.defending = { sid, prefix };
  }

  /** Hour, storm and tide for NPC schedules. */
  private scheduleEnv(): ScheduleEnv {
    const now = this.state.world.time;
    return { hour: hourOf(now), storm: this.env.storm, tide: tidePhase(now) };
  }

  /** Orders given in a companion's dialogue. */
  private companionOrder(order: string): void {
    const id = this.dialogue?.npc;
    if (!id || !COMPANION.has(id)) return;
    const c = companionState(this.state, id);
    const a = this.companions.actors.get(id);
    if (order === 'wait' && a) {
      c.waiting = true;
      c.at = [a.body.x, a.body.y, a.body.z];
    } else if (order === 'follow') {
      if (!c.active) recruitCompanion(this.state, id);
      c.waiting = false;
      c.at = undefined;
    } else if (order === 'home') dismissCompanion(this.state, id);
    else if (order === 'trade') this.pendingCompanionStorage = id;
    else if (order === 'install') {
      const mod = Object.keys(ORCA_MODS).find((m) => !(c.mods ?? []).includes(m) && count(this.state.inventory, m) > 0);
      if (mod) {
        remove(this.state.inventory, mod, 1);
        (c.mods ??= []).push(mod);
        this.notify(t('notify.moduleInstalled', { item: tr(`items.${mod}.name`) }), 'good');
      } else this.notify(t('notify.moduleNone'), 'bad');
    }
    this.companions.sync(true);
  }

  /** Prologue: Konsortiet drones attack the raft and a transport takes Ilse. */
  private droneAttack(): void {
    const s = this.state;
    if (s.world.flags.prologue_drones_spawned) return;
    s.world.flags.prologue_drones_spawned = true;
    const raft = this.chunks.floaters.get('family_raft');
    const c = raft ? raft.group.position.clone() : new THREE.Vector3(START_RAFT[0], this.waterLevel, START_RAFT[1]);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.6;
      const e = this.enemies.spawn('scout_drone', `event:prologue:${i}`, 'prologue_drones', new THREE.Vector3(c.x + Math.cos(a) * 28, c.y + 10, c.z + Math.sin(a) * 28), 1);
      e.aggressive = true;
      e.awareness = 1;
      e.lastKnown.set(this.player.body.x, this.player.body.y, this.player.body.z);
      e.state = 'combat';
    }
    sfx.droneAlarm(c);
    // Transport drone: flies in from the north-west, hovers over the raft, takes Ilse.
    const model = transportDrone();
    const from = new THREE.Vector3(c.x - 140, c.y + 40, c.z - 120);
    model.root.position.copy(from);
    this.scene.add(model.root);
    this.transport = { model, t: 0, carry: null, from };
  }

  private updateTransport(dt: number): void {
    const tr_ = this.transport;
    if (!tr_) return;
    tr_.t += dt;
    const raft = this.chunks.floaters.get('family_raft');
    const c = raft ? raft.group.position : new THREE.Vector3(START_RAFT[0], this.waterLevel, START_RAFT[1]);
    const hover = new THREE.Vector3(c.x + 0.8, c.y + 7, c.z + 1.5);
    const away = new THREE.Vector3(c.x + 260, c.y + 70, c.z - 300);
    const m = tr_.model.root;
    if (tr_.t < 6) {
      m.position.lerpVectors(tr_.from, hover, smooth(tr_.t / 6));
      m.lookAt(hover.x, m.position.y, hover.z);
    } else if (tr_.t < 10) {
      m.position.copy(hover);
      m.position.y += Math.sin(tr_.t * 2) * 0.2;
      if (!tr_.carry && tr_.t > 7.5) {
        // Grab Ilse.
        const ilse = this.npcs.get('ilse');
        const def = NPC.get('ilse')!.model;
        const carry = humanoid({ skin: def.skin, hair: def.hair, hairColor: def.hairColor, outfit: def.outfit });
        carry.root.position.set(0, -2.6, 0);
        carry.pivots.armL!.rotation.x = -2.6;
        carry.pivots.armR!.rotation.x = -2.6;
        m.add(carry.root);
        tr_.carry = carry;
        if (ilse) {
          ilse.hidden = true;
          this.interactions.remove('npc:ilse');
        }
        this.state.world.flags.ilse_taken = true;
        sfx.droneAlarm(m.position);
      }
    } else {
      const k = smooth(Math.min(1, (tr_.t - 10) / 16));
      m.position.lerpVectors(hover, away, k);
      m.lookAt(away.x, m.position.y, away.z);
      if (tr_.carry) tr_.carry.pivots.legL!.rotation.x = Math.sin(tr_.t * 5) * 0.4;
      if (tr_.t > 26) {
        this.scene.remove(m);
        this.transport = null;
      }
    }
  }

  // ================================================================ update
  /** Fixed-step simulation. */
  /**
   * Zone asset groups: load the zone the player is in and any zone within
   * ~300 m ahead of time (checked every two seconds; loads run in the background).
   */
  /** A panel that freezes the world is open (pip, loot, dialogue …). */
  get worldFrozen(): boolean {
    return FROZEN.includes(this.modal);
  }

  private streamAssets(dt: number): void {
    this.assetT -= dt;
    if (this.assetT > 0 || !assets.enabled) return;
    this.assetT = 2;
    const b = this.player.body;
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI * 2,
        r = i === 8 ? 0 : 300;
      const z = zoneAt(b.x + Math.cos(a) * r, b.z + Math.sin(a) * r);
      if (z && !assets.isLoaded(z.id)) void assets.loadGroup(z.id);
    }
  }

  update(dt: number): void {
    const s = this.state;
    const frozenWorld = FROZEN.includes(this.modal);
    this.bootTime += dt;
    if (!this.attract) this.d = derive(s);
    // Fokus-läge: the world crawls while targets are picked, slows while shots resolve.
    this.worldScale = this.focus ? (this.focus.exec === null ? 0.06 : 0.3) : 1;
    const wdt = dt * this.worldScale;
    if (!frozenWorld || this.attract) {
      s.world.time += wdt * gameSecondsPerRealSecond(this.settings.dayLengthMin);
      s.stats.playtime += dt;
    }
    this.waterLevel = this.computeWater();
    this.chunks.updateFloaters(tideLevel(s.world.time), this.realTime);
    if (!frozenWorld || this.attract) this.updateWeather(wdt);
    if (this.attract) return;
    this.streamAssets(dt);

    this.handleModalInput();
    // A pointer lock requested when the previous panel closed can arrive after
    // the next one opened; never keep the cursor captured under a panel.
    if (this.wantsCursor && this.input.pointerLocked) this.input.exitPointerLock();
    const b = this.player.body;
    // Ride floaters.
    for (const f of this.chunks.floaters.values()) if (f.owns(b.ground)) b.y += f.lastDy;
    if (!this.interiorDef && !frozenWorld) this.encounters.update(wdt, this.realTime);
    if (this.input.pressed('weaponWheel')) {
      if (this.modal === 'wheel') this.closeModal();
      else if (this.modal === 'none' && !this.build.active && !this.focus && !this.boats.driving && s.player.hp > 0) this.openWheel();
    }
    if (this.modal === 'wheel' && this.wheel) {
      const inp = this.input;
      if (inp.pressed('menuLeft') || inp.pressed('menuUp')) this.wheel.step(-1);
      else if (inp.pressed('menuRight') || inp.pressed('menuDown')) this.wheel.step(1);
      else if (inp.pressed('menuAccept')) this.wheel.accept();
      else if (inp.pressed('menuBack')) this.closeModal();
    }
    if (this.input.pressed('debug')) {
      if (this.modal === 'debug') this.closeModal();
      else if (this.modal === 'none') this.openDebug();
    }
    if (this.input.pressed('suit') && this.modal === 'none' && !this.build.active && s.suit?.wearing) this.exitSuit();
    if (this.input.pressed('light') && this.modal === 'none' && !this.build.active) {
      this.lampOn = !this.lampOn;
      sfx.ui('click');
      this.notify(t(this.lampOn ? 'notify.lampOn' : 'notify.lampOff'));
    }
    let boatPrompt = '';
    if (!this.interiorDef && !frozenWorld) boatPrompt = this.boats.update(wdt, this.modal === 'none' && s.player.hp > 0 && !this.focus && !this.build.active);
    const surf = this.interiorDef ? this.waterLevel : this.waterLevel + waveHeight(b.x, b.z, this.realTime, 1 + this.env.storm * 1.6);
    this.player.seaFloor = this.interiorDef ? -0.3 : groundY(b.x, b.z);
    const dead = s.player.hp <= 0;
    this.player.frozen = this.modal !== 'none' || dead || !!this.focus;
    // Encumbrance and crippled legs
    const over = weight(s.inventory) > carryCapacity(s);
    const legs = s.player.limbs.legL <= 0 || s.player.limbs.legR <= 0;
    this.player.speedMul = (over ? 0.5 : 1) * (legs ? 0.7 : 1) * (s.suit?.wearing && this.player.depth < 1 ? SUIT_FRAME.walkMul : 1);
    this.player.swimMul = 1 + stat(this.d, 'swimSpeed');
    this.weapons.spreadMul = (s.player.limbs.armL <= 0 ? 1.5 : 1) * (s.player.limbs.armR <= 0 ? 1.5 : 1);
    this.player.update(this.input, wdt, surf);
    this.stepSurface = this.player.depth > 0.25 ? 'water' : b.ground?.material === 'wood' ? 'wood' : b.ground?.material === 'metal' ? 'metal' : 'concrete';

    const eye = new THREE.Vector3(b.x, this.player.eyeY, b.z);
    const dir = this.viewDir();
    if (!frozenWorld) {
      const inBuild = this.build.active;
      const mounted = this.boats.driving && !!this.boats.stats.gun;
      this.weapons.update(this.input, wdt, { frozen: this.player.frozen || inBuild || dead || this.player.mantling || mounted, sprinting: this.player.sprinting, speed: this.player.speed, eye, dir });
      this.enemies.update(wdt);
      this.companions.update(wdt);
      if (this.modal === 'none' && !inBuild && !dead && this.input.pressed('command')) this.orderCompanion(eye, dir);
      this.updateTransport(wdt);
      this.updateVitals(wdt);
      if (this.focus) this.updateFocus(dt, eye);
      else if (this.modal === 'none' && !inBuild && !dead) {
        if (this.input.pressed('focus') && !mounted) this.enterFocus(eye, dir);
        else if (this.input.pressed('grenade')) {
          if (!this.weapons.throwGrenade(eye, dir)) {
            if (!this.weapons.grenadeItem()) this.notify(t('notify.noGrenade'), 'bad');
          } else this.quests.onInventoryChanged();
        }
      }
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && !this.interiorDef) {
        this.spawnTimer = 0.5;
        this.updateSpawns();
      }
      this.placements.update(dt);
      this.updateSettlements(dt);
      this.updateSuit(dt);
      this.updateCaravans();
      this.updateTips(dt);
      this.questTimer -= dt;
      if (this.questTimer <= 0 && !this.interiorDef) {
        this.questTimer = 0.4;
        this.quests.onPosition(b.x, b.z, b.y, (id) => this.resolvePos(id));
        this.quests.onFlag();
        this.startCompanionQuests();
        this.checkDiscovery();
      }
      if (inBuild) this.updateBuild(eye, dir);
      else if (this.boats.driving) {
        this.focused = null;
        if (this.modal === 'none') this.hud?.prompt(boatPrompt);
      } else if (this.modal === 'none' && !dead && !this.focus) this.updateInteraction(eye, dir);
      if (this.input.pressed('pip') && this.modal === 'none' && !inBuild && !dead && !this.focus) this.openPip();
    }
    if (this.targetEnemy) {
      this.targetEnemy.t -= dt;
      if (this.targetEnemy.t <= 0) this.targetEnemy = null;
    }
    this.autosaveCooldown -= dt;
    // Mirror into serialisable state.
    s.player.pos = [b.x, b.y, b.z];
    s.player.yaw = this.player.yaw;
    s.player.pitch = this.player.pitch;
  }

  /** Saltstorm state machine + the storm felt where the player is. */
  private updateWeather(dt: number): void {
    const s = this.state;
    const w = s.world.weather;
    const ev = stepWeather(w, s.world.time, dt * gameSecondsPerRealSecond(this.settings.dayLengthMin), Math.random);
    if (ev && !this.attract) this.notify(t(ev === 'start' ? 'notify.stormStart' : 'notify.stormEnd'), ev === 'start' ? 'bad' : 'info');
    const b = this.player.body;
    const target = this.interiorDef ? 0 : stormAt(w, zoneAt(b.x, b.z));
    this.env.storm = damp(this.env.storm, target, 0.8, dt);
  }

  private viewDir(): THREE.Vector3 {
    const p = this.player;
    const cp = Math.cos(p.pitch);
    return new THREE.Vector3(-Math.sin(p.yaw) * cp, Math.sin(p.pitch), -Math.cos(p.yaw) * cp);
  }

  private updateVitals(dt: number): void {
    const s = this.state;
    const p = s.player;
    const d = this.d;
    if (p.hp <= 0) return;
    const hpMax = this.maxHp().effective;
    if (this.healOverTime > 0) {
      const h_ = Math.min(this.healOverTime, dt * 6);
      this.healOverTime -= h_;
      p.hp = Math.min(hpMax, p.hp + h_);
    }
    p.hp = Math.min(p.hp, hpMax);
    // Timed buffs (chems, food).
    if (p.buffs.length) {
      for (const b of p.buffs) b.t -= dt;
      const gone = p.buffs.filter((b) => b.t <= 0);
      if (gone.length) {
        p.buffs = p.buffs.filter((b) => b.t > 0);
        for (const b of gone) this.notify(t('notify.buffOff', { b: tr(`buffs.${b.id}`) }));
      }
    }
    // Focus regenerates (slower with a concussion; paused in Fokus-läge).
    const fpMax = focusMax(d);
    if (!this.focus) p.focus = Math.min(fpMax, p.focus + dt * focusRegen(d) * (p.limbs.head <= 0 ? 0.5 : 1));
    p.focus = Math.min(p.focus, fpMax);
    // Light wounds mend on their own; crippled limbs need medicine or sleep.
    this.limbRegen -= dt;
    if (this.limbRegen <= 0) {
      this.limbRegen = 1;
      for (const k of Object.keys(p.limbs) as (keyof typeof p.limbs)[]) if (p.limbs[k] > 0 && p.limbs[k] < 1) p.limbs[k] = Math.min(1, p.limbs[k] + 0.01);
    }
    // Oxygen (a crippled torso can't hold its breath as long)
    const cap = oxygenCapacity(d) * (p.limbs.torso <= 0 ? 0.7 : 1);
    if (this.player.headUnder) {
      if (!this.god) p.oxygen = Math.max(0, p.oxygen - dt / cap);
      if (Math.random() < dt * 0.7) this.effects.bubbles(new THREE.Vector3(this.player.body.x, this.player.eyeY, this.player.body.z), 3);
      if (p.oxygen <= 0) {
        this.drownTick -= dt;
        if (this.drownTick <= 0) {
          this.drownTick = 1;
          this.notify(t('notify.drowning'), 'bad');
          this.damagePlayer(9, 'ballistic', null, 'drown');
        }
      }
    } else {
      p.oxygen = Math.min(1, p.oxygen + dt * 0.35);
      this.drownTick = 0;
    }
    // Svartvatten: polluted water slowly adds toxin while submerged.
    const zone = zoneAt(this.player.body.x, this.player.body.z);
    const toxic = 0.04 + (zone?.style.toxic ?? 0) * 0.6;
    if (this.player.depth > 1) this.addToxin(toxic * dt * toxinMul(d));
    // Saltstorm: the air itself stings outdoors, unless something is overhead.
    const storm = this.env.storm;
    if (storm > 0.35 && !this.interiorDef && !this.player.headUnder) {
      this.shelterT -= dt;
      if (this.shelterT <= 0) {
        this.shelterT = 0.5;
        const b = this.player.body;
        this.sheltered = !!this.collision.raycast(b.x, this.player.eyeY + 0.2, b.z, 0, 1, 0, 30, (c) => !this.boats.boat.owns(c));
      }
      if (!this.sheltered) this.addToxin(STORM_TOXIN * (storm - 0.3) * dt * toxinMul(d));
    }
    // Pressure: below the safe depth, the deep squeezes.
    const depth = this.player.headUnder ? this.waterLevel - this.player.eyeY : 0;
    const safe = this.safeDepth();
    if (depth > safe) {
      this.pressureT -= dt;
      if (this.pressureT <= 0) {
        this.pressureT = 1;
        this.notify(t('notify.pressure', { d: Math.round(depth), safe: Math.round(safe) }), 'bad');
        this.damagePlayer(2 + (depth - safe) * 0.8, 'ballistic', null, 'drown');
      }
    } else this.pressureT = 0;
  }

  /** Metres the player can dive before pressure damage (Djupdykare perk, gear). */
  safeDepth(): number {
    return 18 + stat(this.d, 'safeDepth');
  }

  // ================================================================ Fokus-läge
  private focusCost(): number {
    return Math.max(8, FOCUS_COST * (1 + stat(this.d, 'focusCost')));
  }

  private enterFocus(eye: THREE.Vector3, dir: THREE.Vector3): void {
    const w = this.weapons.current;
    const range = Math.min(FOCUS_RANGE, w.mode === 'melee' ? (w.reach ?? w.range) + 1.5 : w.range * 1.1);
    const targets = this.enemies.list
      .filter((e) => {
        if (!e.alive) return false;
        const c = e.center;
        const to = c.clone().sub(eye);
        const dist = to.length();
        if (dist > range || dist < 0.3) return false;
        to.divideScalar(dist);
        if (to.dot(dir) < 0.35) return false;
        return !this.collision.raycast(eye.x, eye.y, eye.z, to.x, to.y, to.z, dist - 0.5);
      })
      .sort((a, b) => a.center.clone().sub(eye).normalize().dot(dir) > b.center.clone().sub(eye).normalize().dot(dir) ? -1 : 1);
    if (!targets.length) return this.notify(t('notify.noTargets'), 'bad');
    if (w.ammo && this.weapons.mag <= 0) return this.notify(t(this.weapons.reserve > 0 ? 'notify.reloadFirst' : 'notify.noAmmo'), 'bad');
    if (this.state.player.focus < this.focusCost()) return this.notify(t('notify.noFocus'), 'bad');
    this.focus = { targets, index: 0, queue: [], exec: null };
    sfx.use('pill');
    if (this.uiRoot)
      this.focusUi = new FocusUi(this.uiRoot, {
        queue: (part) => this.focusQueue(part),
        next: (dir_) => this.focusNext(dir_),
        execute: () => this.focusExecute(),
        cancel: () => this.exitFocus(true),
      });
    this.input.exitPointerLock();
    this.refreshFocusUi();
  }

  private focusPartPoint(e: Enemy, part: BodyPart): THREE.Vector3 {
    const h_ = e.def.height;
    const c = e.center.clone();
    if (part === 'head') c.y = e.body.y + h_ * 0.9;
    else if (part === 'leg') c.y = e.body.y + h_ * 0.22;
    else if (part === 'arm') {
      c.y = e.body.y + h_ * 0.62;
      c.x += Math.cos(e.yaw) * e.def.radius * 0.8;
      c.z -= Math.sin(e.yaw) * e.def.radius * 0.8;
    }
    return c;
  }

  private focusView(): FocusTargetView | null {
    const f = this.focus;
    const e = f?.targets[f.index];
    if (!f || !e) return null;
    const eye = new THREE.Vector3(this.player.body.x, this.player.eyeY, this.player.body.z);
    const dist = eye.distanceTo(e.center);
    const w = this.weapons.current;
    const bonus = stat(this.d, 'focusHit');
    const parts = (['torso', 'head', 'arm', 'leg'] as const).map((part) => ({ part, chance: Math.min(0.95, focusHitChance(this.d.attrs.pre, dist, part, w.mode === 'melee' ? 8 : w.range) + bonus + (w.mode === 'melee' ? 0.35 : 0)) }));
    return { name: tr(`enemies.${e.def.id}.name`), parts, queued: f.queue.filter((q) => q.e === e).length };
  }

  private refreshFocusUi(): void {
    const v = this.focusView();
    this.focusUi?.show(v, this.state.player.focus, focusMax(this.d), Math.round(this.focusCost()), this.focus?.queue.length ?? 0);
  }

  private focusQueue(part: BodyPart): void {
    const f = this.focus;
    if (!f || f.exec !== null) return;
    const e = f.targets[f.index];
    const v = this.focusView();
    if (!e || !v) return;
    const p = this.state.player;
    const cost = this.focusCost();
    const w = this.weapons.current;
    if (p.focus < cost) return this.notify(t('notify.noFocus'), 'bad');
    if (w.ammo && f.queue.length >= this.weapons.mag) return this.notify(t('notify.noAmmo'), 'bad');
    p.focus -= cost;
    f.queue.push({ e, part, chance: v.parts.find((x) => x.part === part)!.chance });
    sfx.ui('click');
    this.refreshFocusUi();
  }

  private focusNext(dir: number): void {
    const f = this.focus;
    if (!f || f.exec !== null) return;
    f.targets = f.targets.filter((e) => e.alive);
    if (!f.targets.length) return this.exitFocus(true);
    f.index = (f.index + dir + f.targets.length) % f.targets.length;
    this.refreshFocusUi();
  }

  private focusExecute(): void {
    const f = this.focus;
    if (!f || f.exec !== null) return;
    if (!f.queue.length) return this.exitFocus(true);
    f.exec = 0;
    this.focusUi?.remove();
    this.focusUi = null;
  }

  /** Leave Fokus-läge; refund queued points if cancelled. */
  private exitFocus(refund: boolean): void {
    const f = this.focus;
    if (!f) return;
    if (refund) this.state.player.focus = Math.min(focusMax(this.d), this.state.player.focus + f.queue.length * this.focusCost());
    this.focus = null;
    this.worldScale = 1;
    this.focusUi?.remove();
    this.focusUi = null;
    this.input.reset();
    if (this.input.lastDevice === 'keyboard') this.input.requestPointerLock();
  }

  private aimAt(eye: THREE.Vector3, p: THREE.Vector3, k = 1): void {
    const d = p.clone().sub(eye);
    const yaw = Math.atan2(-d.x, -d.z);
    const pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
    let dy = yaw - this.player.yaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    this.player.yaw += dy * k;
    this.player.pitch += (pitch - this.player.pitch) * k;
  }

  private updateFocus(dt: number, eye: THREE.Vector3): void {
    const f = this.focus!;
    const inp = this.input;
    if (f.exec === null) {
      const e = f.targets[f.index];
      if (!e || !e.alive) {
        this.focusNext(1);
        return;
      }
      this.aimAt(eye, e.center, Math.min(1, dt * 10));
      const parts: BodyPart[] = ['torso', 'head', 'arm', 'leg'];
      for (let i = 0; i < 4; i++) if (inp.pressed(`slot${i + 1}` as 'slot1')) this.focusQueue(parts[i]!);
      if (inp.pressed('menuLeft') || inp.pressed('weaponPrev')) this.focusNext(-1);
      if (inp.pressed('menuRight') || inp.pressed('weaponNext')) this.focusNext(1);
      if (inp.pressed('interact') || inp.pressed('fire') || inp.pressed('menuAccept')) this.focusExecute();
      else if (inp.pressed('focus')) this.exitFocus(true);
      return;
    }
    // Executing: one queued shot at a time, the camera tracking each target.
    const q = f.queue[0];
    if (!q) return this.exitFocus(false);
    if (!q.e.alive) {
      // Target already down: refund the shot.
      this.state.player.focus += this.focusCost();
      f.queue.shift();
      return;
    }
    const pt = this.focusPartPoint(q.e, q.part);
    this.aimAt(eye, pt, Math.min(1, dt * 14));
    f.exec -= dt;
    if (f.exec > 0) return;
    f.queue.shift();
    const hit = Math.random() < q.chance;
    if (!this.weapons.focusShot(eye, pt, q.e, q.part, hit)) {
      sfx.dryFire();
      return this.exitFocus(true);
    }
    f.exec = Math.max(0.28, 1 / this.weapons.current.rate);
    if (!f.queue.length) f.exec = 0.6;
  }

  private checkDiscovery(): void {
    const s = this.state;
    const b = this.player.body;
    for (const loc of LOCATIONS) {
      if (s.world.discovered.includes(loc.id)) continue;
      if (Math.hypot(loc.pos[0] - b.x, loc.pos[2] - b.z) < loc.radius * 0.7 && Math.abs(locY(loc) - b.y) < 25) {
        s.world.discovered.push(loc.id);
        this.notify(t('notify.discovered', { loc: tr(`locations.${loc.id}.name`) }), 'quest');
        addXp(s, 10, this.quests.rulesEvents);
        if (loc.kind === 'settlement') this.requestAutosave();
      }
    }
  }

  /** Position for a quest target id: marker → location → NPC. */
  resolvePos(id: string): [number, number, number] | null {
    if (id.startsWith('$')) id = resolveVar(this.state, id);
    const m = this.markers.get(id);
    if (m) {
      const p = m.anchor ? m.anchor.getWorldPosition(new THREE.Vector3()) : m.pos;
      return [p.x, p.y, p.z];
    }
    const l = LOCATION.get(id);
    if (l) {
      if (id === 'family_raft') {
        const f = this.chunks.floaters.get('family_raft');
        if (f) return [f.group.position.x, f.group.position.y, f.group.position.z];
      }
      return l.pos;
    }
    const n = this.npcs.get(id);
    if (n) {
      const p = this.npcs.pos(n);
      return [p.x, p.y, p.z];
    }
    return null;
  }

  /** Compass/map target for the tracked quest. */
  questTarget(): [number, number, number] | null {
    const id = this.state.trackedQuest;
    if (!id) return null;
    const obj = this.quests.objectives(id).find((o) => !o.done && !o.optional) ?? this.quests.objectives(id).find((o) => !o.done);
    if (!obj) return null;
    if (obj.kind === 'kill') {
      // Nearest living enemy with that tag.
      let best: Enemy | null = null;
      let bd = Infinity;
      for (const e of this.enemies.list) {
        if (!e.alive || e.tag !== obj.target) continue;
        const d = Math.hypot(e.body.x - this.player.body.x, e.body.z - this.player.body.z);
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
      if (best) return [best.body.x, best.body.y, best.body.z];
    }
    if (obj.kind === 'talk') {
      const n = this.npcs.get(obj.target);
      if (n && !n.hidden) {
        const p = this.npcs.pos(n);
        return [p.x, p.y, p.z];
      }
    }
    if (obj.kind === 'goto') return this.resolvePos(obj.target);
    if (obj.kind === 'interact') {
      // A story object that is in the world: point at it, not at the place's centre.
      const l = this.placements.live.get(obj.target);
      if (l) return [l.pos.x, l.pos.y, l.pos.z];
    }
    if (obj.at) return this.resolvePos(obj.at);
    return null;
  }

  // ================================================================ interaction
  private interactLabel(i: Interactable): { text: string; disabled?: boolean } {
    switch (i.kind) {
      case 'container': {
        const c = i.data as ContainerRef;
        const name = t(`containers.${c.kind}` as 'containers.crate');
        const st = this.state.world.containers[c.id];
        if (c.requiresTide === 'low' && this.interactions.worldPos(i).y < this.waterLevel - 0.3) return { text: `${name} – ${t('interact.underwater')}`, disabled: true };
        if (this.isLocked(c)) {
          const lv = tList('hack.level')[c.locked!] ?? '';
          return { text: t('interact.pick', { name, lv }) };
        }
        if (st && !st.items.length && st.caps <= 0) return { text: t('interact.empty', { name }) };
        return { text: t('interact.search', { name }) };
      }
      case 'pickup': {
        const p = i.data as PickupRef;
        const d = ITEM.get(p.item);
        const tag = taggedIn(this.state, p.item).length ? ' ⌕' : '';
        const name = `${itemName(p.item)}${p.count > 1 ? ` (${p.count})` : ''}${tag}`;
        return { text: `${t('interact.take', { item: name })} <span class="dim">${t('interact.takeInfo', { w: ((d?.weight ?? 0) * p.count).toFixed(1), v: (d?.value ?? 0) * p.count })}</span>` };
      }
      case 'terminal': {
        const def = TERMINAL.get(i.data as string);
        if (!def || this.state.world.flags[`hacked:${def.id}`] || def.level === 0) return { text: t('interact.terminal') };
        return { text: t('interact.hackTerminal', { lv: tList('hack.level')[def.level] ?? '' }) };
      }
      case 'bench':
        return { text: t('interact.bench', { name: t(`bench.${i.data as BenchId}` as 'bench.weapon') }) };
      case 'detox':
        return { text: t('interact.detox') };
      case 'elevator':
        return { text: t('interact.elevator') };
      case 'door': {
        const d = i.data as { interior: string; exit?: boolean };
        return { text: tr(`interiors.${d.interior}.${d.exit ? 'exit' : 'enter'}`) };
      }
      case 'note': {
        const d = i.data as { interior: string; note: string };
        return { text: t('interact.read', { name: tr(`interiors.${d.interior}.notes.${d.note}.title`) }) };
      }
      case 'corpse': {
        const e = i.data as Enemy;
        const name = tr(`enemies.${e.def.id}.name`);
        return { text: e.loot && (e.loot.length || e.caps > 0) ? t('interact.search', { name: t('interact.corpse', { name }) }) : t('interact.empty', { name }) };
      }
      case 'npc':
        return { text: t('interact.talk', { name: tr(`npcs.${i.data as string}.name`) }) };
      case 'suit':
        return { text: tr(this.state.suit ? 'suit.interact.frame' : 'suit.interact.found') };
      case 'story': {
        const p = i.data as PlacementDef;
        return { text: p.kind === 'note' ? t('interact.read', { name: tr(`story.${p.id}.title`) }) : tr(`story.${p.id}.label`) };
      }
      case 'bed':
        return { text: t('interact.sleep') };
      case 'workshop':
        return { text: t('interact.workshop') };
      case 'boat':
        return this.state.boat.hp > 0 ? { text: t('interact.helm') } : { text: t('interact.helmSunk'), disabled: true };
      case 'cargo':
        return { text: t('interact.cargo') };
      case 'boatbench':
        return { text: t('interact.boatBench') };
      case 'yard': {
        const y = this.boats.yard();
        return { text: t('interact.yard', { name: y ? tr(`locations.${y.id}.name`) : '' }) };
      }
      default:
        return { text: '' };
    }
  }

  private updateInteraction(eye: THREE.Vector3, dir: THREE.Vector3): void {
    this.focused = this.interactions.pick(eye, dir, this.collision);
    if (!this.hud) return;
    if (this.focused) {
      if (this.realTime > 10) this.tip(this.focused.kind === 'boat' ? 'boat' : this.focused.kind === 'workshop' ? 'build' : 'interact');
      const { text, disabled } = this.interactLabel(this.focused);
      const key = this.input.lastDevice === 'touch' ? t('touch.interact') : this.input.lastDevice === 'gamepad' ? 'A' : 'E';
      this.hud.prompt(disabled ? text : `<kbd>[${key}]</kbd> ${text}`);
      if (!disabled && this.input.pressed('interact')) this.interact(this.focused);
    } else this.hud.prompt('');
  }

  private interact(i: Interactable): void {
    sfx.use(undefined);
    switch (i.kind) {
      case 'container':
        return this.openContainer(i.data as ContainerRef);
      case 'pickup':
        return this.takeWorldItem(i.data as PickupRef);
      case 'corpse': {
        const e = i.data as Enemy;
        if (!e.loot) return;
        this.openLoot(`corpse:${e.id}`, t('interact.corpse', { name: tr(`enemies.${e.def.id}.name`) }), e.loot, e.caps, (caps) => (e.caps = caps));
        return;
      }
      case 'npc':
        return this.startDialogue(i.data as string);
      case 'bed':
        return this.openSleep();
      case 'workshop':
        return this.openWorkshopMenu(((i.data as { settlement?: string }) ?? {}).settlement ?? 'takbyn');
      case 'boat':
        this.boats.board();
        return;
      case 'cargo':
        return this.openStorage();
      case 'boatbench':
        return this.openBoatBench();
      case 'yard':
        return this.openYard();
      case 'terminal':
        return this.openTerminal(i.data as string);
      case 'bench':
        return this.openBench(i.data as BenchId);
      case 'detox':
        return this.detox();
      case 'elevator':
        return this.openElevator(i.data as ElevatorData);
      case 'door': {
        const d = i.data as { interior: string; exit?: boolean };
        if (d.exit) void this.leaveInterior();
        else void this.enterInterior(d.interior);
        return;
      }
      case 'note':
        return this.openNote(i.data as { interior: string; note: string });
      case 'story':
        return this.useStory(i.data as PlacementDef);
      case 'suit':
        return this.useSuitFrame();
    }
  }

  // ================================================================ locks, terminals, benches, trade
  private isLocked(c: ContainerRef): boolean {
    if (c.locked === undefined) return false;
    const w = this.state.world;
    return !w.unlocked.includes(c.id) && !(c.terminal && w.flags[`remote:${c.terminal}`]);
  }

  private openLock(c: ContainerRef): void {
    if (!this.uiRoot) return;
    const s = this.state;
    const rank = skillRank(s, 'lock');
    if (!canPick(c.locked!, rank)) {
      this.notify(t('notify.needSkill', { perk: tr('perks.locksmith.name'), r: c.locked! }), 'bad');
      if (c.terminal) this.notify(t('notify.needTerminal'));
      return;
    }
    if (count(s.inventory, 'bobby_pin') <= 0) return this.notify(t('notify.noPins'), 'bad');
    const pick = new LockPick(c.locked!, rank, new Rng(hashString(c.id) ^ s.world.seed ^ Math.floor(s.world.time)));
    this.lock = { pick, container: c };
    this.modal = 'lock';
    this.input.exitPointerLock();
    this.lockUi = new LockUi(this.uiRoot, c.locked!, pick, () => this.closeModal());
    this.lockUi.draw(count(s.inventory, 'bobby_pin'));
  }

  private updateLock(dt: number): void {
    const l = this.lock;
    if (!l || !this.lockUi) return;
    const inp = this.input;
    // Keyboard/gamepad: A/D or stick move the pick, E/Space/fire turns.
    const mx = inp.move.x;
    if (Math.abs(mx) > 0.1) l.pick.setAngle(l.pick.angle + mx * dt * 70);
    const turning = this.lockUi.turning || inp.down('interact') || inp.down('jump') || inp.down('fire');
    const r = l.pick.update(dt, turning);
    if (turning && Math.random() < dt * 8) sfx.ui('click');
    const s = this.state;
    if (r === 'broke') {
      remove(s.inventory, 'bobby_pin', 1);
      sfx.ui('snap');
      this.notify(t('notify.pickBroke'), 'bad');
      if (count(s.inventory, 'bobby_pin') <= 0) {
        this.notify(t('notify.noPins'), 'bad');
        return this.closeModal();
      }
    } else if (r === 'open') {
      const c = l.container;
      s.world.unlocked.push(c.id);
      this.companions.react('lockpick');
      sfx.ui('unlock');
      this.notify(t('notify.unlocked'), 'good');
      addXp(s, 10 + c.locked! * 15, this.quests.rulesEvents);
      this.closeModal();
      this.openContainer(c);
      return;
    }
    this.lockUi.draw(count(s.inventory, 'bobby_pin'));
  }

  private openTerminal(id: string): void {
    if (!this.uiRoot) return;
    const s = this.state;
    const def = TERMINAL.get(id);
    if (!def) return;
    const w = s.world;
    const hacked = def.level === 0 ? true : !!w.flags[`hacked:${id}`];
    let game: HackGame | null = null;
    let breaker = false;
    if (!hacked) {
      const until = Number(w.flags[`lockout:${id}`] ?? 0);
      if (w.time < until) return this.notify(t('notify.lockedOut', { t: clockString(until) }), 'bad');
      const rank = skillRank(s, 'hack');
      const ok = canAttempt(def.level, rank, count(s.inventory, 'code_breaker') > 0);
      if (ok === 'no') return this.notify(t('notify.needSkill', { perk: tr('perks.hacker.name'), r: def.level }), 'bad');
      breaker = ok === 'breaker';
      const pool = tList(`hackWords.w${[5, 6, 7, 8][def.level]}` as 'hackWords.w5');
      game = new HackGame(pool, def.level, rank, new Rng(hashString(id) ^ w.seed ^ Math.floor(w.time / 60)));
    }
    this.quests.onInteract(`term:${id}`);
    this.modal = 'hack';
    this.input.exitPointerLock();
    const hintRng = new Rng(hashString(id) + 7);
    const finishHack = () => {
      w.flags[`hacked:${id}`] = true;
      this.companions.react('hack');
      if (def.unlocks?.flag) w.flags[def.unlocks.flag] = true;
      if (breaker) remove(s.inventory, 'code_breaker', 1);
      sfx.ui('grant');
      this.notify(t('notify.hacked'), 'good');
      addXp(s, 15 + def.level * 20, this.quests.rulesEvents);
      this.quests.onInventoryChanged();
    };
    const hasRemote = this.chunks && LOCATIONS.some((l) => l.containers?.some((c) => c.terminal === id));
    this.hackUi = new HackUi(this.uiRoot, {
      terminal: id,
      game,
      breaker,
      guess: (word) => {
        if (!game) return;
        const r = game.guess(word);
        if (!r) return;
        if (r.result === 'won') finishHack();
        else if (r.result === 'locked') {
          w.flags[`lockout:${id}`] = w.time + HACK_LOCKOUT;
          sfx.ui('deny');
          this.notify(t('notify.lockedOut', { t: clockString(w.time + HACK_LOCKOUT) }), 'bad');
        } else sfx.ui('key');
        this.hackUi?.render();
      },
      hint: () => {
        game?.hint(hintRng);
        sfx.ui('key');
        this.hackUi?.render();
      },
      readEntry: (entry) => {
        if (!w.flags[`log:${id}.${entry}`]) {
          w.flags[`log:${id}.${entry}`] = true;
          this.quests.onInteract(`log:${id}.${entry}`);
        }
        sfx.ui('key');
      },
      unlockAction: hasRemote
        ? () => {
            w.flags[`remote:${id}`] = true;
            sfx.ui('unlock');
            this.notify(t('hack.unlockDone'), 'good');
          }
        : undefined,
      unlocked: () => !!w.flags[`remote:${id}`],
      close: () => this.closeModal(),
    });
    if (def.level === 0 && !w.flags[`hacked:${id}`]) w.flags[`hacked:${id}`] = true;
  }

  private openBench(bench: BenchId): void {
    if (!this.uiRoot) return;
    const s = this.state;
    this.modal = 'bench';
    this.input.exitPointerLock();
    this.benchUi = new WorkbenchUi(this.uiRoot, {
      state: s,
      bench,
      craft: (r: RecipeDef) => {
        if (!craft(s, r)) return;
        sfx.build();
        this.notify(t('notify.crafted', { item: itemName(r.out) }), 'good');
        addXp(s, r.xp ?? 5, this.quests.rulesEvents);
        this.quests.onInventoryChanged();
        this.benchUi?.render();
      },
      install: (st, slot, modId) => {
        const out = installMod(s, st, slot, modId);
        if (!out) return null;
        sfx.build();
        if (modId) {
          this.notify(t('notify.modded', { mod: tr(`mods.${modId}.name`) }), 'good');
          addXp(s, 8, this.quests.rulesEvents);
        }
        if (out.eq === 'weapon') this.weapons.syncFromState();
        this.quests.onInventoryChanged();
        return out;
      },
      close: () => this.closeModal(),
    });
  }

  private openTrade(vendorId: string): void {
    if (!this.uiRoot || !VENDOR.get(vendorId)) return;
    const s = this.state;
    const npc = vendorId;
    const discount = (s.world.flags[`${vendorId}_discount`] ? 0.05 : 0) + factionDiscount(s, NPC.get(vendorId)?.faction);
    this.modal = 'trade';
    this.input.exitPointerLock();
    const result = (r: string, okKey: 'notify.bought' | 'notify.sold', item: string, n: number) => {
      if (r === 'ok') {
        sfx.pickup();
        this.notify(t(okKey, { item: itemName(item), n }), 'good');
        this.quests.onInventoryChanged();
        if (ITEM.get(item)?.weapon && okKey === 'notify.bought') this.weapons.onWeaponAcquired(item);
      } else this.notify(t(r === 'caps' ? 'notify.noCaps' : r === 'vendorCaps' ? 'notify.vendorNoCaps' : 'notify.refused'), 'bad');
      this.tradeUi?.render();
    };
    this.tradeUi = new TradeUi(this.uiRoot, {
      state: s,
      vendorId,
      vendorName: tr(`npcs.${npc}.name`),
      stock: () => vendorState(s, vendorId),
      prices: () => priceContext(s, discount),
      buy: (idx, n) => {
        const st = vendorState(s, vendorId).items[idx];
        if (!st) return;
        const before = s.caps;
        const r = buy(s, vendorId, idx, n, priceContext(s, discount));
        result(r, 'notify.bought', st.id, before - s.caps);
      },
      sell: (idx, n) => {
        const st = s.inventory[idx];
        if (!st) return;
        const before = s.caps;
        const r = sell(s, vendorId, idx, n, priceContext(s, discount));
        result(r, 'notify.sold', st.id, s.caps - before);
      },
      close: () => this.closeModal(),
    });
  }

  private detox(): void {
    const s = this.state;
    if (remove(s.inventory, 'clean_water', 1) !== 1) return this.notify(t('notify.detoxNeed'), 'bad');
    const n = Math.min(s.player.toxin, 25 + skillRank(s, 'craft.chem') * 5);
    s.player.toxin -= n;
    sfx.use('drink');
    this.notify(t('notify.detoxed', { n: Math.round(n) }), 'good');
    this.quests.onInventoryChanged();
  }

  /** Pick up a loose world item. */
  private takeWorldItem(p: PickupRef): void {
    takePickup(this.state, p);
    this.interactions.remove(p.id);
    this.chunks?.refreshPickup(p.id);
    sfx.pickup();
    this.notify(`${itemName(p.item)}${p.count > 1 ? ` ×${p.count}` : ''}${taggedIn(this.state, p.item).length ? ' ⌕' : ''}`);
    this.onItemDelta(p.item, p.count);
    this.quests.onInventoryChanged();
    if (ITEM.get(p.item)?.weapon) this.weapons.onWeaponAcquired(p.item);
  }

  private readMagazine(id: string): void {
    const r = readMagazine(this.state, id);
    if (r === 'read') return this.notify(t('notify.magAlready'));
    if (r !== 'ok' || remove(this.state.inventory, id, 1) !== 1) return;
    const series = MAGAZINE.get(ITEM.get(id)!.magazine!.series)!;
    this.d = derive(this.state);
    sfx.use('pill');
    this.notify(t('notify.magRead', { name: itemName(id), bonus: tr(`magazines.${series.id}.bonus`) }), 'quest');
    this.quests.onInventoryChanged();
  }

  private openContainer(c: ContainerRef): void {
    const s = this.state;
    if (this.isLocked(c)) return this.openLock(c);
    containerRestocked(s, c.id);
    let st = s.world.containers[c.id];
    if (!st) {
      // Restocked containers roll anew (the week number joins the seed).
      const week = c.id.startsWith('w:') ? Math.floor(s.world.time / (7 * 24 * 3600)) : 0;
      const r = rollLoot(c.loot, new Rng(hashString(c.id) ^ s.world.seed ^ (week * 7919)), this.d.attrs.ins + stat(this.d, 'loot') * 3);
      // A collectible magazine issue lies in a few fixed containers.
      const mag = magazinePlacements().get(c.id);
      if (mag && !s.player.read.includes(mag) && !count(s.inventory, mag)) add(r.items, mag, 1);
      st = s.world.containers[c.id] = { items: r.items, caps: r.caps, at: s.world.time };
    }
    this.quests.onInteract(c.id);
    this.openLoot(c.id, t(`containers.${c.kind}` as 'containers.crate'), st.items, st.caps, (caps) => (st.caps = caps));
  }

  private openLoot(id: string, name: string, items: GameStateData['inventory'], caps: number, setCaps: (n: number) => void): void {
    if (!this.uiRoot) return;
    this.lootTarget = { id, name, items, caps };
    this.modal = 'loot';
    this.input.exitPointerLock();
    const refresh = () => this.lootUi?.show(name, items, this.lootTarget?.caps ?? 0, (id) => (taggedIn(this.state, id).length ? ' ⌕' : ''));
    this.lootUi = new LootUi(
      this.uiRoot,
      (which) => {
        const lt = this.lootTarget!;
        const take = (idx: number) => {
          const st = items[idx];
          if (!st) return;
          items.splice(idx, 1);
          add(this.state.inventory, st.id, st.count, st.mods || st.condition !== undefined || st.legendary ? { mods: st.mods, condition: st.condition, legendary: st.legendary } : undefined);
          this.state.stats.itemsLooted += st.count;
          this.onItemDelta(st.id, st.count);
        };
        if (which === 'caps' || which === 'all') {
          if (lt.caps > 0) {
            this.state.caps += lt.caps;
            this.notify(t('notify.caps', { n: lt.caps }), 'good');
            lt.caps = 0;
            setCaps(0);
          }
        }
        if (which === 'all') while (items.length) take(0);
        else if (typeof which === 'number') take(which);
        sfx.pickup();
        if (which === 'all') this.closeModal();
        else refresh();
      },
      () => this.closeModal(),
    );
    refresh();
  }

  private startDialogue(npcId: string, dialogueId?: string): void {
    if (npcId.startsWith('settler:')) return this.openSettler(npcId);
    if (!this.uiRoot) return;
    const dlg = dialogueId ?? this.placements.dialogues.get(npcId) ?? NPC.get(npcId)?.dialogue;
    if (!dlg || !DIALOGUE.has(dlg)) return;
    this.dialogue = new DialogueRunner(dlg, npcId, this.state, this.quests.rulesEvents, undefined, (a) => (a === 'cha' ? speechCharisma(this.d) : this.d.attrs[a]));
    this.modal = 'dialogue';
    this.input.exitPointerLock();
    const n = this.npcs.get(npcId);
    if (n) n.talking = true;
    this.dialogueUi = new DialogueUi(this.uiRoot, (opt) => {
      if (opt === null || !this.dialogue) return this.closeModal();
      this.dialogue.choose(opt);
      this.quests.onFlag();
      this.quests.onInventoryChanged();
      const v = this.dialogue.view();
      if (!v) return this.closeModal();
      this.dialogueUi?.show(v, this.dialogue.lastCheck);
    });
    const v = this.dialogue.view();
    if (v) this.dialogueUi.show(v, null);
    else this.closeModal();
  }

  // ================================================================ Skärvan panels
  /** Settlement workshops: build mode or the shared cargo hold. */
  private openWorkshopMenu(sid: string): void {
    if (!this.uiRoot) return;
    if (!isOwned(this.state, sid)) return this.notify(t('settlementUi.notYours'), 'bad');
    this.modal = 'sleep';
    this.input.exitPointerLock();
    this.sleepUi = new SleepUi(
      this.uiRoot,
      [
        { label: t('boat.workshop.build'), hours: 0 },
        { label: t('boat.workshop.cargo'), hours: 1 },
      ],
      (n) => {
        this.closeModal();
        if (n === 0) this.enterBuild(sid);
        else if (n === 1) this.openStorage();
      },
      t('boat.workshop.title'),
      'wsmenu',
    );
  }

  private openStorage(): void {
    if (!this.uiRoot) return;
    const s = this.state;
    this.modal = 'storage';
    this.input.exitPointerLock();
    this.storageUi = new StorageUi(
      this.uiRoot,
      s,
      (dir, i) => {
        const st = (dir === 'store' ? s.inventory : s.boat.cargo)[i];
        if (st?.eq) {
          sfx.ui('deny');
          return;
        }
        if (transfer(s, dir, i) > 0) sfx.pickup();
        else {
          sfx.ui('deny');
          if (dir === 'store') this.notify(t('boat.storage.full'), 'bad');
        }
        this.weapons.syncFromState();
        this.quests.onInventoryChanged();
        this.storageUi?.render();
      },
      () => {
        if (storeJunk(s) > 0) sfx.pickup();
        else sfx.ui('deny');
        this.quests.onInventoryChanged();
        this.storageUi?.render();
      },
      () => this.closeModal(),
    );
  }

  private openBoatBench(): void {
    const benches = this.boats.stats.benches;
    if (!benches.length || !this.uiRoot) {
      this.notify(t('boat.noBench'), 'bad');
      return;
    }
    if (benches.length === 1) return this.openBench(benches[0]!);
    this.modal = 'sleep';
    this.input.exitPointerLock();
    this.sleepUi = new SleepUi(
      this.uiRoot,
      benches.map((b, n) => ({ label: t(`bench.${b}` as 'bench.weapon'), hours: n })),
      (n) => {
        this.closeModal();
        if (n !== null) this.openBench(benches[n]!);
      },
      t('boat.benchPick'),
      'bbench',
    );
  }

  private openYard(): void {
    const y = this.boats.yard();
    if (!y || !this.uiRoot) return;
    const s = this.state;
    this.modal = 'yard';
    this.input.exitPointerLock();
    this.yardUi = new ShipyardUi(
      this.uiRoot,
      s,
      tr(`locations.${y.id}.name`),
      (track) => {
        if (!buyUpgrade(s, track)) {
          sfx.ui('deny');
          return;
        }
        sfx.build();
        const lvl = s.boat.upgrades[track];
        this.notify(t('boat.yard.bought', { name: tr(`boat.up.${track}.name`), level: tr(`boat.up.${track}.l${lvl}`) }), 'good');
        addXp(s, 10 + lvl * 10, this.quests.rulesEvents);
        this.boats.rebuild();
        this.quests.onInventoryChanged();
        this.yardUi?.render();
      },
      () => {
        if (!repair(s)) {
          sfx.ui('deny');
          return;
        }
        sfx.build();
        this.notify(t('boat.yard.repaired'), 'good');
        this.yardUi?.render();
      },
      () => this.closeModal(),
    );
  }

  private openSleep(): void {
    if (!this.uiRoot) return;
    const near = this.enemies.list.some((e) => e.alive && (e.state === 'combat' || e.state === 'search') && Math.hypot(e.body.x - this.player.body.x, e.body.z - this.player.body.z) < 60);
    if (near) {
      this.notify(t('sleep.enemies'), 'bad');
      return;
    }
    const now = this.state.world.time;
    const lowH = timeUntilTide(now, 'low') / HOUR;
    const highH = timeUntilTide(now, 'high') / HOUR;
    const hr = hourOf(now);
    const morning = ((6 - hr + 24) % 24) || 24;
    const opts = [
      { label: t('sleep.toLow', { t: clockString(now + lowH * HOUR) }), hours: lowH },
      { label: t('sleep.toHigh', { t: clockString(now + highH * HOUR) }), hours: highH },
      { label: t('sleep.hour'), hours: 1 },
      { label: t('sleep.morning'), hours: morning },
    ];
    this.modal = 'sleep';
    this.input.exitPointerLock();
    this.sleepUi = new SleepUi(this.uiRoot, opts, (hours) => {
      this.closeModal();
      if (hours !== null) void this.sleep(hours);
    });
  }

  // ================================================================ interiors
  /** Water level now: the tide outdoors, the interior's own (tide-linked) level inside. */
  private computeWater(): number {
    const tide = tideLevel(this.state.world.time);
    const d = this.interiorDef;
    if (!d || !this.interiorLayout) return tide;
    if (!d.water) return -60;
    return this.interiorLayout.origin[1] + d.water.level + (tide - TIDE_MEAN) * (d.water.tide ?? 0);
  }

  get indoors(): InteriorDef | null {
    return this.interiorDef;
  }

  private showLoading(title: string, text: string): void {
    if (!this.fadeEl) return;
    this.fadeEl.replaceChildren(h('div', { class: 'fade-text' }, h('h2', null, title), h('p', null, text)));
    this.fadeEl.classList.add('on');
  }

  private hideLoading(): void {
    if (!this.fadeEl) return;
    this.fadeEl.classList.remove('on');
    const el = this.fadeEl;
    setTimeout(() => {
      if (!el.classList.contains('on')) el.replaceChildren();
    }, 700);
  }

  private async enterInterior(id: string): Promise<void> {
    const def = INTERIOR.get(id);
    if (!def || this.interiorDef) return;
    const s = this.state;
    const b = this.player.body;
    this.modal = 'sleep';
    this.input.exitPointerLock();
    this.showLoading(tr(`interiors.${id}.name`), tr(`interiors.${id}.desc`));
    sfx.ui('unlock');
    await wait(650);
    s.world.interior = { id, ret: [b.x, b.y + 0.1, b.z], retYaw: this.player.yaw + Math.PI };
    this.showInterior(def, true);
    if (!s.world.flags[`visited:${id}`]) {
      s.world.flags[`visited:${id}`] = true;
      addXp(s, 20, this.quests.rulesEvents);
      this.notify(t('notify.discovered', { loc: tr(`interiors.${id}.name`) }), 'quest');
    }
    await wait(900);
    this.modal = 'none';
    this.hideLoading();
  }

  /** Build and enter an interior. `placeAtDoor` = false keeps the (loaded) player position. */
  private showInterior(def: InteriorDef, placeAtDoor: boolean): void {
    const lay = buildInterior(def, INTERIORS.indexOf(def));
    this.encounters.clear();
    this.placements.clear();
    for (const e of [...this.enemies.list]) this.removeEnemy(e);
    this.spawned.clear();
    this.interiorDef = def;
    this.interiorLayout = lay;
    this.chunks.enterInterior(lay.ctx);
    this.env.indoor = true;
    this.waterLevel = this.computeWater();
    if (placeAtDoor) {
      this.player.setPosition(lay.spawn.x, lay.spawn.y, lay.spawn.z);
      this.player.yaw = lay.spawn.yaw;
      this.player.pitch = 0;
    }
    // Enemies: zone-banded levels, far rooms first.
    const s = this.state;
    const zone = ZONE.get(LOCATION.get(def.location)?.zone ?? '');
    const band = zone?.levelRange ?? [1, 99];
    const level = Math.min(band[1], Math.max(band[0], s.player.level));
    let spot = 0;
    (def.spawns ?? []).forEach((sp, gi) => {
      const ed = ENEMY.get(sp.enemy)!;
      for (let n = 0; n < sp.count; n++) {
        const id = `int:${def.id}:${gi}:${n}`;
        if (s.world.killed.includes(id) || !lay.spots.length) continue;
        const p = lay.spots[spot++ % lay.spots.length]!;
        const y = ed.flies ? Math.max(p.y, this.waterLevel) + 1.8 : p.y + 0.05;
        this.enemies.spawn(sp.enemy, id, `int:${def.id}`, new THREE.Vector3(p.x + (n % 2) * 0.8, y, p.z), level);
      }
    });
  }

  private async leaveInterior(): Promise<void> {
    const s = this.state;
    const visit = s.world.interior;
    if (!this.interiorDef || !visit) return;
    this.modal = 'sleep';
    this.input.exitPointerLock();
    this.showLoading(tr(`locations.${this.interiorDef.location}.name`), '');
    sfx.ui('unlock');
    await wait(600);
    this.placements.clear();
    for (const e of [...this.enemies.list]) this.removeEnemy(e);
    this.chunks.exitInterior();
    this.env.indoor = false;
    this.interiorDef = null;
    this.interiorLayout = null;
    s.world.interior = null;
    this.player.setPosition(visit.ret[0], visit.ret[1], visit.ret[2]);
    this.player.yaw = visit.retYaw;
    this.waterLevel = this.computeWater();
    this.chunks.preload(visit.ret[0], visit.ret[2]);
    this.chunks.updateFloaters(this.waterLevel, this.realTime);
    await wait(300);
    this.modal = 'none';
    this.hideLoading();
  }

  private openNote(n: { interior: string; note: string }): void {
    if (!this.uiRoot) return;
    const s = this.state;
    const key = `log:@${n.interior}.${n.note}`;
    if (!s.world.flags[key]) {
      s.world.flags[key] = true;
      addXp(s, 5, this.quests.rulesEvents);
    }
    this.modal = 'note';
    this.input.exitPointerLock();
    sfx.ui('click');
    this.noteUi = new NoteUi(this.uiRoot, tr(`interiors.${n.interior}.notes.${n.note}.title`), tr(`interiors.${n.interior}.notes.${n.note}.body`), () => this.closeModal());
  }

  private openElevator(e: ElevatorData): void {
    if (!this.uiRoot) return;
    const label = (st: ElevatorData['stops'][number]) => t(`elevator.${st.kind}`, { h: Math.round(st.y - this.waterLevel) });
    const opts = e.stops.map((st, n) => ({ label: n === e.index ? t('elevator.here', { s: label(st) }) : label(st), hours: n, disabled: n === e.index }));
    this.modal = 'sleep';
    this.input.exitPointerLock();
    this.sleepUi = new SleepUi(
      this.uiRoot,
      opts,
      (n) => {
        this.closeModal();
        if (n !== null && n !== e.index) void this.rideElevator(e.stops[n]!);
      },
      t('elevator.title'),
      'elev',
    );
  }

  private async rideElevator(to: { x: number; y: number; z: number }): Promise<void> {
    this.fadeEl?.classList.add('on');
    this.modal = 'sleep';
    sfx.ui('click');
    await wait(500);
    this.player.setPosition(to.x, to.y + 0.1, to.z);
    this.state.world.time += 30;
    await wait(300);
    this.modal = 'none';
    this.fadeEl?.classList.remove('on');
  }

  private async sleep(hours: number): Promise<void> {
    this.fadeEl?.classList.add('on');
    this.modal = 'sleep';
    await wait(650);
    const s = this.state;
    s.world.time += hours * HOUR;
    const p = s.player;
    p.hp = Math.min(this.maxHp().effective, p.hp + this.maxHp().effective * Math.min(1, hours * 0.15));
    p.oxygen = 1;
    for (const k of Object.keys(p.limbs) as (keyof typeof p.limbs)[]) p.limbs[k] = 1;
    this.waterLevel = this.computeWater();
    this.chunks.updateFloaters(tideLevel(s.world.time), this.realTime);
    await wait(350);
    this.modal = 'none';
    this.fadeEl?.classList.remove('on');
    this.notify(t('notify.slept', { t: clockString(s.world.time) }), 'info');
    this.events.emit('saveRequested', { slot: 'auto', label: t('save.autosave') });
  }

  private enterBuild(sid: string): void {
    if (!this.uiRoot || !SETTLEMENTS.some((s) => s.id === sid)) return;
    this.build.enter(sid);
    this.hud?.prompt('');
    const b = this.build;
    this.buildUi = new BuildUi(
      this.uiRoot,
      {
        list: b.list,
        selected: () => b.index,
        select: (i) => {
          b.select(i);
          this.refreshBuildUi();
        },
        rotate: () => b.rotate(),
        toggleRemove: () => {
          b.removing = !b.removing;
          this.refreshBuildUi();
        },
        removing: () => b.removing,
        act: () => this.buildAct(),
        exit: () => this.exitBuild(),
      },
      t('buildUi.title', { s: tr(`locations.${SETTLEMENT.get(sid)?.location ?? sid}.name`) }),
    );
    this.refreshBuildUi();
  }

  private refreshBuildUi(): void {
    this.buildUi?.render(sharedComponents(this.state), this.settlements.stats(this.build.sid), this.build.reason);
  }

  private exitBuild(): void {
    this.build.exit();
    this.buildUi?.remove();
    this.buildUi = null;
  }

  private buildAct(): void {
    const b = this.build;
    const def = b.def;
    const r = b.act();
    if (r === 'placed') {
      sfx.build();
      this.notify(t('notify.built', { b: tr(`build.${def.id}.name`) }), 'good');
      this.quests.onBuild(def.id);
      this.quests.onInventoryChanged();
      this.companions.react('build');
    } else if (r === 'removed') {
      sfx.build();
      this.notify(t('buildUi.removed'));
    } else if (r === 'invalid') {
      this.notify(b.reason === 'cost' ? t('notify.cantAfford') : b.reason === 'outside' ? t('buildUi.outside') : t('notify.cantPlace'), 'bad');
      sfx.dryFire();
    }
    this.refreshBuildUi();
  }

  private buildRefresh = 0;
  private updateBuild(eye: THREE.Vector3, dir: THREE.Vector3): void {
    const b = this.build;
    const inp = this.input;
    if (inp.pressed('build') || inp.pressed('interact')) return this.exitBuild();
    if (inp.pressed('weaponNext')) b.select(b.index + 1);
    if (inp.pressed('weaponPrev')) b.select(b.index - 1);
    if (inp.pressed('reload')) b.rotate();
    if (inp.pressed('buildRemove')) b.removing = !b.removing;
    if (inp.pressed('fire')) this.buildAct();
    const prev = b.reason;
    b.update(eye, dir);
    this.buildRefresh -= 1;
    if (prev !== b.reason || inp.pressed('weaponNext') || inp.pressed('weaponPrev') || inp.pressed('buildRemove') || this.buildRefresh <= 0) {
      this.buildRefresh = 30;
      this.refreshBuildUi();
    }
  }

  // ================================================================ modals
  // ================================================================ fast travel
  private travelContext() {
    const b = this.player.body;
    return {
      inCombat: this.enemies.list.some((e) => e.alive && e.state === 'combat' && Math.hypot(e.body.x - b.x, e.body.z - b.z) < 90),
      indoors: !!this.interiorDef,
      overweight: weight(this.state.inventory) > carryCapacity(this.state),
      x: b.x,
      z: b.z,
    };
  }

  /** Aboard Skärvan (at the helm or standing on the deck)? */
  onBoat(): boolean {
    const b = this.player.body;
    return this.boats.driving || this.boats.boat.owns(b.ground) || this.boats.boat.onDeck(b.x, b.y, b.z);
  }

  /** Travel to a discovered fast-travel point; aboard Skärvan the boat comes too. */
  async fastTravel(id: string): Promise<boolean> {
    const s = this.state;
    const loc = LOCATION.get(id);
    const byBoat = this.onBoat();
    const ctx = this.travelContext();
    const block = travelBlock(s, id, ctx, byBoat);
    if (!loc || block) {
      if (block && block !== 'unknown') this.notify(t(`travel.block.${block}`), 'bad');
      return false;
    }
    this.closeModal();
    this.modal = 'sleep';
    this.input.exitPointerLock();
    this.showLoading(tr(`locations.${id}.name`), t(byBoat ? 'travel.byBoat' : 'travel.onFoot'));
    await wait(500);
    const dist = Math.hypot(loc.pos[0] - ctx.x, loc.pos[2] - ctx.z);
    s.world.time += travelSeconds(dist, byBoat);
    this.waterLevel = this.computeWater();
    this.encounters.clear();
    for (const e of [...this.enemies.list]) if (!e.alive || Math.hypot(e.body.x - loc.pos[0], e.body.z - loc.pos[2]) > DESPAWN_RADIUS) this.removeEnemy(e);
    this.spawned.clear();
    this.chunks.preload(loc.pos[0], loc.pos[2]);
    this.chunks.updateFloaters(tideLevel(s.world.time), this.realTime);
    if (byBoat) {
      const spot = this.mooringNear(loc.pos[0], loc.pos[2]);
      const yaw = Math.atan2(-(loc.pos[0] - spot[0]), -(loc.pos[2] - spot[1]));
      const wasDriving = this.boats.driving;
      if (!wasDriving) this.boats.board();
      this.boats.moveTo(spot[0], spot[1], yaw);
      this.player.yaw = yaw;
    } else {
      const p = this.landingNear(loc);
      this.player.setPosition(p[0], p[1], p[2]);
    }
    await wait(700);
    this.modal = 'none';
    this.hideLoading();
    this.notify(t('travel.arrived', { loc: tr(`locations.${id}.name`), t: clockString(s.world.time) }), 'info');
    this.requestAutosave();
    return true;
  }

  /** A walkable spot at a location: the highest surface near its centre, or the water. */
  private landingNear(loc: LocationDef): [number, number, number] {
    const top = locY(loc) + 40;
    for (const [dx, dz] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3], [6, 6], [-6, -6], [6, -6], [-6, 6]] as const) {
      const x = loc.pos[0] + dx,
        z = loc.pos[2] + dz;
      const hit = this.collision.raycast(x, top, z, 0, -1, 0, 80);
      if (hit && hit.y > this.waterLevel - 0.5) {
        // Head room: nothing solid right above the landing.
        const up = this.collision.raycast(x, hit.y + 0.2, z, 0, 1, 0, 2);
        if (!up) return [x, hit.y + 0.15, z];
      }
    }
    return [loc.pos[0], Math.max(this.waterLevel, groundY(loc.pos[0], loc.pos[2])) + 0.2, loc.pos[2]];
  }

  /** Open water near (x, z) where Skärvan fits. */
  private mooringNear(x: number, z: number): [number, number] {
    for (let r = 22; r <= 90; r += 8)
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const px = x + Math.cos(a) * r,
          pz = z + Math.sin(a) * r;
        if (this.boats.boat.blocked(px, pz, a, this.waterLevel)) continue;
        // Open sky too: not tucked under a pier or the rig's deck.
        if (this.collision.raycast(px, this.waterLevel + 1, pz, 0, 1, 0, 30)) continue;
        return [px, pz];
      }
    return [x + 20, z + 20];
  }

  private openPip(tab?: PipTab): void {
    if (!this.uiRoot) return;
    this.modal = 'pip';
    this.input.exitPointerLock();
    this.pip = new Pip(this.uiRoot, {
      ...this.settlementHost(),
      state: this.state,
      caravans: () => this.caravanMap(),
      suitExit: () => {
        this.closeModal();
        this.exitSuit();
      },
      quests: this.quests,
      use: (id) => this.useItem(id),
      equip: (st) => {
        const s = this.state;
        if (st.eq === 'weapon') equipWeaponStack(s, null);
        else {
          equipWeaponStack(s, st);
          this.notify(t('notify.equipped', { item: itemName(st.id) }));
        }
        this.weapons.syncFromState();
      },
      wear: (st) => {
        const s = this.state;
        if (st.eq) {
          takeOff(s, st);
          this.notify(t('notify.takenOff', { item: itemName(st.id) }));
        } else if (wear(s, st)) {
          sfx.use(undefined);
          this.notify(t('notify.worn', { item: itemName(st.id) }));
        }
        this.d = derive(s);
      },
      drop: (st) => {
        if (st.eq) return;
        const i = this.state.inventory.indexOf(st);
        if (i < 0) return;
        st.count--;
        if (st.count <= 0) this.state.inventory.splice(i, 1);
        this.onItemDelta(st.id, -1);
      },
      takePerk: (id) => {
        const s = this.state;
        if (!takePerk(s, id)) return;
        sfx.levelUp();
        this.d = derive(s);
        const p = PERK_DEF(id);
        this.notify(t('notify.perk', { p: tr(`perks.${id}.name`), r: `${s.player.perks[id]}/${p}` }), 'quest');
      },
      raise: (a) => {
        const s = this.state;
        if (!raiseAttribute(s, a)) return;
        this.d = derive(s);
        this.notify(t('notify.attrUp', { a: t(`attr.${a}`), n: s.player.attributes[a] }), 'good');
      },
      derived: () => this.d,
      hpMax: () => this.maxHp(),
      scrap: (id) => {
        const out = { extra: 0 };
        if (scrap(this.state.inventory, id, stat(this.d, 'scrap'), Math.random, out)) {
          this.notify(t('notify.scrapped', { item: itemName(id) }));
          if (out.extra) this.notify(t('notify.scrapBonus', { n: out.extra }), 'good');
          this.companions.react('scrap');
          this.quests.onInventoryChanged();
        }
      },
      close: () => this.closeModal(),
      player: () => {
        const v = this.state.world.interior;
        return v ? { x: v.ret[0], z: v.ret[2], yaw: v.retYaw } : { x: this.player.body.x, z: this.player.body.z, yaw: this.player.yaw };
      },
      questTarget: () => this.questTarget(),
      boat: () => ({ x: this.state.boat.x, z: this.state.boat.z, yaw: this.state.boat.yaw }),
      travel: () => {
        const ctx = this.travelContext();
        const byBoat = this.onBoat();
        return travelTargets(this.state).map((l) => ({ id: l.id, dist: Math.hypot(l.pos[0] - ctx.x, l.pos[2] - ctx.z), block: travelBlock(this.state, l.id, ctx, byBoat), byBoat }));
      },
      fastTravel: (id) => void this.fastTravel(id),
    });
    if (tab) this.pip.setTab(tab);
    sfx.use('pip');
  }

  useItem(id: string): void {
    const d = itemDef(id);
    if (d.magazine) return this.readMagazine(id);
    if (!d.use || remove(this.state.inventory, id, 1) !== 1) return;
    const u = d.use;
    const p = this.state.player;
    const dd = this.d;
    // Toxin from food/water can be reduced (Blymage); cures (negative) are unaffected.
    if (u.toxin) this.addToxin(u.toxin > 0 ? u.toxin * Math.max(0, 1 + stat(dd, 'foodToxin')) : u.toxin);
    const healMul = 1 + stat(dd, 'heal');
    if (u.heal) p.hp = Math.min(this.maxHp().effective, p.hp + u.heal * healMul);
    if (u.healOverTime) this.healOverTime += u.healOverTime * healMul;
    // Medicine mends limbs: strong healing fixes crippled limbs outright.
    const strength = (u.heal ?? 0) + (u.healOverTime ?? 0) * 0.6;
    if (strength > 0) {
      const amount = (strength >= 30 ? 1 : strength / 40) * (1 + stat(dd, 'limbHeal'));
      for (const k of Object.keys(p.limbs) as (keyof typeof p.limbs)[]) p.limbs[k] = Math.min(1, p.limbs[k] + amount);
    }
    if (u.oxygen) p.oxygen = Math.min(1, p.oxygen + u.oxygen);
    if (u.focus) p.focus = Math.min(focusMax(dd), p.focus + u.focus);
    if (u.buff && BUFF.get(u.buff)) {
      if (!u.hunger && !u.thirst) this.companions.react('chem');
      const dur = BUFF.get(u.buff)!.duration * (1 + stat(dd, 'buffTime'));
      const cur = p.buffs.find((b) => b.id === u.buff);
      if (cur) cur.t = Math.max(cur.t, dur);
      else p.buffs.push({ id: u.buff, t: dur });
      this.d = derive(this.state);
      this.notify(t('notify.buffOn', { b: tr(`buffs.${u.buff}`) }), 'good');
    }
    sfx.use(u.sound);
    this.notify(t('notify.used', { item: itemName(id) }));
    this.quests.onInventoryChanged();
  }

  /** Handle input for open modals (keyboard/gamepad navigation). */
  private handleModalInput(): void {
    const inp = this.input;
    if (this.modal === 'pip') {
      if (inp.pressed('pip')) this.closeModal();
      else if (inp.pressed('menuLeft')) this.pip?.cycleTab(-1);
      else if (inp.pressed('menuRight')) this.pip?.cycleTab(1);
    } else if (this.modal === 'dialogue') {
      for (let i = 0; i < 4; i++) if (inp.pressed(`slot${i + 1}` as 'slot1')) this.dialogueUi?.pick(i);
      if (inp.pressed('menuUp')) this.dialogueUi?.nav(-1);
      if (inp.pressed('menuDown')) this.dialogueUi?.nav(1);
      if (inp.pressed('menuAccept') || inp.pressed('interact')) this.dialogueUi?.accept();
    } else if (this.modal === 'loot') {
      if (inp.pressed('interact')) (document.getElementById('loot-all') as HTMLButtonElement | null)?.click();
    } else if (this.modal === 'lock') {
      this.updateLock(1 / 60);
    }
  }

  /** Esc / back: close the topmost layer. Returns true if something was closed. */
  handleBack(): boolean {
    if (this.modal === 'death') return true;
    if (this.focus) {
      this.exitFocus(true);
      return true;
    }
    if (this.modal !== 'none') {
      this.closeModal();
      return true;
    }
    if (this.build.active) {
      this.exitBuild();
      return true;
    }
    return false;
  }

  /** Is a cursor-driven overlay open (pointer lock should stay off)? */
  get wantsCursor(): boolean {
    return this.modal !== 'none' || !!this.focus;
  }

  private closeModal(): void {
    const was = this.modal;
    this.pip?.remove();
    this.pip = null;
    this.dialogueUi?.remove();
    this.dialogueUi = null;
    if (this.dialogue) {
      const npc = this.dialogue.npc;
      const n = this.npcs.get(npc);
      if (n) n.talking = false;
      this.dialogue = null;
      if (npc !== 'player') this.quests.onTalk(npc);
      this.quests.onFlag();
    }
    this.lootUi?.remove();
    this.lootUi = null;
    this.lootTarget = null;
    this.sleepUi?.remove();
    this.sleepUi = null;
    this.noteUi?.remove();
    this.noteUi = null;
    this.suitUi?.remove();
    this.suitUi = null;
    this.debugUi?.remove();
    this.debugUi = null;
    this.wheel?.remove();
    this.wheel = null;
    if (this.settlerUi) {
      const n = this.npcs.get(this.settlerUi.id);
      if (n) n.talking = false;
      this.settlerUi.remove();
      this.settlerUi = null;
    }
    this.storageUi?.remove();
    this.storageUi = null;
    this.yardUi?.remove();
    this.yardUi = null;
    this.benchUi?.remove();
    this.benchUi = null;
    this.tradeUi?.remove();
    this.tradeUi = null;
    this.hackUi?.remove();
    this.hackUi = null;
    this.lockUi?.remove();
    this.lockUi = null;
    this.lock = null;
    if (was === 'death') return;
    if (was === 'dialogue' && this.pendingCompanionStorage) {
      const id = this.pendingCompanionStorage;
      this.pendingCompanionStorage = null;
      this.modal = 'none';
      this.openCompanionStorage(id);
      return;
    }
    if (this.pendingEpilogue) {
      this.pendingEpilogue = false;
      this.modal = 'none';
      this.playEpilogue();
      return;
    }
    if (was === 'dialogue' && this.pendingTrade) {
      const v = this.pendingTrade;
      this.pendingTrade = null;
      this.modal = 'none';
      this.openTrade(v);
      return;
    }
    this.pendingTrade = null;
    this.modal = 'none';
    this.input.reset();
    if (was !== 'none' && this.input.lastDevice === 'keyboard') this.input.requestPointerLock();
  }

  private requestAutosave(): void {
    if (this.autosaveCooldown > 0 || this.attract || this.state.player.hp <= 0) return;
    this.autosaveCooldown = 20;
    pruneTaken(this.state);
    // Defer so the state reflects the completed transition.
    setTimeout(() => this.events.emit('saveRequested', { slot: 'auto', label: t('save.autosave') }), 50);
  }

  // ================================================================ render
  render(frameDt: number): void {
    this.realTime += frameDt;
    const cam = this.camera;
    if (this.attract) {
      const a = this.realTime * 0.03;
      const cx = -60,
        cz = 60;
      cam.position.set(cx + Math.cos(a) * 90, 26 + Math.sin(a * 0.7) * 3, cz + Math.sin(a) * 90);
      cam.lookAt(cx, 6, cz);
      this.weapons.holder.visible = false;
      this.chunks.update(cam.position.x, cam.position.z, 1);
    } else {
      const p = this.player;
      const bob = Math.sin(p.bobPhase * 2) * 0.045 * p.bobAmp;
      const sway = Math.cos(p.bobPhase) * 0.03 * p.bobAmp;
      this.shakeAmt = damp(this.shakeAmt, 0, 6, frameDt);
      const sh = this.shakeAmt * 0.05 * this.settings.shake;
      const dead = this.state.player.hp <= 0;
      const deathDrop = dead ? Math.min(1.2, (this.deathT += frameDt) * 1.2) : (this.deathT = 0);
      cam.position.set(p.body.x + (Math.random() - 0.5) * sh, p.eyeY + bob - p.landDip - deathDrop + (Math.random() - 0.5) * sh, p.body.z);
      const bt = this.boats.driving ? this.boats.boat : null;
      cam.rotation.set(p.pitch + this.weapons.kick * 0.6 + (bt ? bt.pitch * 0.35 : 0), p.yaw, sway * 0.3 + deathDrop * 0.5 + (bt ? bt.roll * 0.5 : 0), 'YXZ');
      const ads = this.weapons.ads;
      const targetFov = this.settings.fov * (p.sprinting ? 1.08 : 1) * (1 - ads * 0.22);
      cam.fov += (targetFov - cam.fov) * Math.min(1, frameDt * 12);
      cam.updateProjectionMatrix();
      this.weapons.holder.visible = !this.build.active && !dead && this.modal !== 'pip' && !(this.boats.driving && (this.boats.stats.gun || this.weapons.current === FISTS));
      this.weapons.animate(frameDt, { bobPhase: p.bobPhase, bobAmp: p.bobAmp, sprinting: p.sprinting, lookX: p.yaw - this.lastLook.x, lookY: p.pitch - this.lastLook.y, landDip: p.landDip, underwater: p.headUnder });
      this.lastLook.x = p.yaw;
      this.lastLook.y = p.pitch;
      this.chunks.update(p.body.x, p.body.z, 2);
      this.npcs.update(frameDt, new THREE.Vector3(p.body.x, p.eyeY, p.body.z), this.scheduleEnv());
      const fwd = this.viewDir();
      sfx.listener(cam.position.x, cam.position.y, cam.position.z, fwd.x, fwd.y, fwd.z);
      this.updateHud(frameDt);
      // Audio
      const det = this.enemies.detection;
      this.music.combatLevel = det.combat ? 1 : det.level * 0.4;
      this.music.update();
      this.ambience.update(frameDt, cam.position.y, this.env.storm, p.headUnder);
      audio.setUnderwater(p.headUnder ? 1 : 0);
    }
    this.headlamp.visible = this.lampOn && !this.attract;
    this.headlamp.intensity = this.lampOn ? (this.env.underwater ? 60 : 30) : 0;
    this.env.headlamp = this.lampOn && !this.attract;
    this.env.depth = Math.max(0, this.waterLevel - cam.position.y);
    const surfaceAtCam = this.waterLevel + waveHeight(cam.position.x, cam.position.z, this.realTime, 1);
    this.env.underwater = cam.position.y < surfaceAtCam - 0.02;
    this.env.update(this.state.world.time, cam, this.water, this.realTime);
    this.chunks.animateLights(this.realTime, this.env.nightFactor);
    this.water.follow(cam.position.x, cam.position.z, this.waterLevel);
    const b = this.player.body;
    const bt = this.boats.boat;
    if (!this.attract && Math.abs(bt.speed) > 1) {
      const st = bt.toWorld(0, 0, 4.4);
      this.water.setFoamPoint(0, st.x, st.z, Math.min(3, 1 + Math.abs(bt.speed) * 0.15));
    } else this.water.setFoamPoint(0, b.x, b.z, !this.attract && this.player.mode === 'swim' ? 1.6 : 0);
    let fi = 1;
    for (const e of this.enemies.list) {
      if (fi >= 6) break;
      if (e.def.swims && e.alive && Math.abs(e.body.y + e.def.height * 0.5 - this.waterLevel) < 0.6 && Math.hypot(e.body.vx, e.body.vz) > 0.5) this.water.setFoamPoint(fi++, e.body.x, e.body.z, 1.1);
    }
    for (; fi < 6; fi++) this.water.setFoamPoint(fi, 0, 0, 0);
    this.effects.update(frameDt);
    {
      const cam = this.camera.position;
      const storm = this.interiorDef ? 0 : this.env.storm;
      const a = this.state.world.time / 5400 + this.state.world.seed;
      const wind = { x: Math.cos(a), z: Math.sin(a) };
      this.precip.update(frameDt, cam, storm, wind, this.waterLevel, this.player.headUnder, !!this.interiorDef);
      // Spray whipped off the waves around you in a storm.
      if (storm > 0.5 && !this.player.headUnder) {
        this.sprayT -= frameDt;
        if (this.sprayT <= 0) {
          this.sprayT = 0.18 / Math.max(0.3, this.effects.budget);
          const r = 6 + Math.random() * 14,
            ang = Math.random() * Math.PI * 2;
          const x = cam.x + Math.cos(ang) * r,
            z = cam.z + Math.sin(ang) * r;
          if (groundY(x, z) < this.waterLevel - 0.5 && !this.collision.raycast(x, this.waterLevel + 3, z, 0, -1, 0, 3)) this.effects.splash(new THREE.Vector3(x, this.waterLevel + waveHeight(x, z, this.realTime, 1 + storm * 1.6), z), 0.4 + storm * 0.5);
        }
      }
    }
    sharedUniforms.uNight.value = this.env.nightFactor;
    sharedUniforms.uWet.value = this.interiorDef ? 0 : Math.min(1, this.env.storm * 1.3);
    sharedUniforms.uWaterY.value = this.waterLevel;
    sharedUniforms.uTime.value = this.realTime;
    this.env.refreshEnv(this.renderer.gl, this.realTime, this.renderer.preset.envEvery);
    this.renderer.mood = Math.max(this.env.nightFactor, this.env.storm * 0.6, this.interiorDef ? 0.7 : 0);
    this.renderer.render(this.scene, cam, this.realTime);
  }
  private deathT = 0;

  private updateHud(dt: number): void {
    const hud = this.hud;
    if (!hud) return;
    const s = this.state;
    const p = s.player;
    const pc = this.player;
    const hp = this.maxHp();
    const w = this.weapons.current;
    const heading = -pc.yaw;
    const markers: CompassMarker[] = [];
    const bx = pc.body.x,
      bz = pc.body.z;
    const bearing = (x: number, z: number) => Math.atan2(x - bx, -(z - bz));
    const qt = this.questTarget();
    if (qt) markers.push({ bearing: bearing(qt[0], qt[2]), kind: 'quest', dist: Math.hypot(qt[0] - bx, qt[2] - bz) });
    for (const id of s.world.discovered) {
      const l = LOCATION.get(id);
      if (!l) continue;
      const d = Math.hypot(l.pos[0] - bx, l.pos[2] - bz);
      if (d < 260 && d > 15) markers.push({ bearing: bearing(l.pos[0], l.pos[2]), kind: 'location' });
    }
    const pinged = this.realTime < this.sonarUntil;
    for (const e of this.enemies.list) {
      if (!e.alive) continue;
      const d = Math.hypot(e.body.x - bx, e.body.z - bz);
      if ((e.state === 'combat' || e.state === 'search') && d < 80) markers.push({ bearing: bearing(e.body.x, e.body.z), kind: 'enemy' });
      else if (pinged && d < this.sonarRange) markers.push({ bearing: bearing(e.body.x, e.body.z), kind: 'sonar', dist: d });
    }
    if (!this.interiorDef) {
      markers.push(...this.boats.markers(bearing));
      const bs = s.boat;
      const bd = Math.hypot(bs.x - bx, bs.z - bz);
      if (bd > 15 && bd < 400) markers.push({ bearing: bearing(bs.x, bs.z), kind: 'boat' });
    }
    const tracked = s.trackedQuest;
    const objectives = tracked
      ? this.quests.objectives(tracked).map((o) => ({
          text: tr(`quests.${tracked}.obj.${o.id}`, questParams(this.state, tracked)) + (o.count && o.count > 1 ? ` (${Math.min(o.progress, o.count)}/${o.count})` : ''),
          done: o.done,
          optional: !!o.optional,
        }))
      : [];
    // Enemy under crosshair (for the health bar) – cheap ray test.
    const eye = new THREE.Vector3(bx, pc.eyeY, bz);
    const aimed = this.enemies.raycast(eye, this.viewDir(), 70);
    if (aimed) this.targetEnemy = { e: aimed.enemy, t: Math.max(this.targetEnemy?.t ?? 0, 0.6) };
    // A boss in the fight keeps its bar up even when it isn't the last thing you hit.
    const boss = this.enemies.list.find((e) => e.alive && e.def.boss && e.state === 'combat' && Math.hypot(e.body.x - this.player.body.x, e.body.z - this.player.body.z) < 90);
    const te = this.targetEnemy?.e?.alive ? this.targetEnemy.e : boss;
    const det = this.enemies.detection;
    const time = s.world.time;
    const lvlXp = xpForLevel(p.level),
      nextXp = xpForLevel(p.level + 1);
    hud.update(
      {
        hp: Math.max(0, p.hp),
        hpMax: hp.effective,
        hpBase: hp.base,
        focus: p.focus,
        focusMax: focusMax(this.d),
        oxygen: p.oxygen,
        showOxygen: pc.headUnder || p.oxygen < 0.999,
        depth: pc.headUnder ? Math.max(0, this.waterLevel - pc.eyeY) : null,
        weaponName: w === FISTS ? t('hud.unarmed') : itemName(w.item),
        mag: w.ammo ? this.weapons.mag : null,
        reserve: w.ammo ? this.weapons.reserve : null,
        reloading: this.weapons.reloading,
        heading,
        markers,
        clock: clockString(time),
        day: t('time.day', { n: dayOf(time) }),
        tideText: t(`hud.tide${cap(tidePhase(time))}` as 'hud.tideLow') + (this.env.storm > 0.3 && !this.interiorDef ? ` · ${t('hud.storm')}` : ''),
        tideLevel: tideLevel(time),
        tideRising: tideRising(time),
        questTitle: tracked ? tr(`quests.${tracked}.title`, questParams(this.state, tracked)) : '',
        objectives,
        enemy: te && te.alive ? { name: (te.legendary ? `★ ${tr('legendary.tag')} ` : '') + tr(`enemies.${te.def.id}.name`), hp: te.hp / te.maxHp, level: te.variant ? tr(`enemies.variant.${te.variant}`) : '', boss: !!te.def.boss, legendary: te.legendary } : null,
        detection: det.level,
        combat: det.combat,
        crosshairEnemy: !!aimed,
        aiming: this.weapons.aiming,
        lowHp: p.hp > 0 && p.hp < hp.effective * 0.25,
        xpFrac: (p.xp - lvlXp) / Math.max(1, nextXp - lvlXp),
        boat: this.boats.hud(),
        suit: s.suit?.wearing ? { core: s.suit.core / 100, sealed: suitLogic.sealed(s.suit) } : null,
      },
      dt,
    );
    if (this.modal !== 'none' || this.build.active) hud.prompt('');
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  applySettings(s: Settings): void {
    this.settings = s;
    this.camera.far = this.renderer.preset.drawDistance + 300;
    this.env.setShadowMapSize(this.renderer.preset.shadowMapSize);
    this.chunks.setRadii(this.renderer.preset.chunkRadius, this.renderer.preset.drawDistance);
    this.water.setSegments(this.renderer.preset.waterSegments);
    this.chunks.frameMs = this.renderer.preset.streamMs;
    this.effects.budget = this.renderer.preset.particles;
    this.precip.budget = Math.min(1, this.renderer.preset.particles);
    this.camera.updateProjectionMatrix();
  }

  /** Debug/test helper: player summary. */
  debugInfo(): Record<string, unknown> {
    const b = this.player.body;
    const bs = this.state.boat;
    return { boat: { x: bs.x, z: bs.z, yaw: bs.yaw, hp: bs.hp, driving: this.boats.driving, speed: this.boats.boat.speed }, pos: [b.x, b.y, b.z], mode: this.player.mode, hp: this.state.player.hp, water: this.waterLevel, chunks: this.chunks.loadedCount, enemies: this.enemies.list.length, modal: this.modal, quests: this.state.quests };
  }

  dispose(): void {
    this.exitFocus(false);
    this.closeModal();
    this.deathUi?.remove();
    this.buildUi?.remove();
    this.fadeEl?.remove();
    this.hud?.remove();
    this.events.clear();
    this.music.enabled = false;
    this.boats.dispose();
    this.chunks.dispose();
    this.settlements.dispose();
    this.enemies.clear();
    this.companions.clear();
    this.placements.clear();
    this.npcs.clear();
    this.weapons.clear();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
    });
  }
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function smooth(x: number): number {
  const k = clamp(x, 0, 1);
  return k * k * (3 - 2 * k);
}
function wait(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
