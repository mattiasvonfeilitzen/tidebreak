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
import { tideLevel, tideRising, tidePhase, gameSecondsPerRealSecond, clockString, dayOf, timeUntilTide, hourOf, HOUR } from './time';
import { Hud, type CompassMarker } from '../ui/Hud';
import { EventBus } from '../core/EventBus';
import { ChunkManager, type WorldHooks } from '../world/ChunkManager';
import { groundY, zoneAt } from '../world/City';
import { EnemyManager, type Enemy, type EnemyHost, type PlayerTarget } from './enemies';
import { WeaponSystem, FISTS, type CombatHost } from './Weapons';
import { NpcManager } from './Npcs';
import { Interactions, type Interactable } from './Interactions';
import { QuestEngine } from './quests';
import { addXp, type RulesEvents } from './rules';
import { DialogueRunner } from './Dialogue';
import { Settlements, BuildMode, SETTLEMENTS } from './Settlement';
import { LOCATIONS } from '../data/locations';
import { ITEM, LOCATION, NPC, ENEMY, item as itemDef } from '../data';
import type { DamageType, WeaponDef, LocationDef } from '../data/types';
import { add, count, remove, rollLoot, weight, carryCapacity, scrap } from './inventory';
import { playerDamage, enemyDamage, maxHp, xpForLevel, type BodyPart } from './combat';
import { Rng, hashString } from '../core/Rng';
import { clamp, damp } from '../core/math';
import { t, tr } from '../i18n';
import { toast, h } from '../ui/dom';
import { Pip, itemName, type PipTab } from '../ui/Pip';
import { DialogueUi, LootUi, BuildUi, SleepUi, DeathUi } from '../ui/panels';
import { sfx } from '../audio/sfx';
import { audio } from '../audio/AudioEngine';
import { Ambience } from '../audio/Ambience';
import { Music } from '../audio/Music';
import { transportDrone, humanoid, type CharModel } from '../render/models/characters';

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
}

type Modal = 'none' | 'pip' | 'dialogue' | 'loot' | 'sleep' | 'death';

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
  readonly npcs = new NpcManager();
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
  private pip: Pip | null = null;
  private dialogueUi: DialogueUi | null = null;
  private dialogue: DialogueRunner | null = null;
  private lootUi: LootUi | null = null;
  private lootTarget: { id: string; name: string; items: GameStateData['inventory']; caps: number; onEmpty?: () => void } | null = null;
  private buildUi: BuildUi | null = null;
  private sleepUi: SleepUi | null = null;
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

  constructor(
    private renderer: Renderer,
    private input: Input,
    public state: GameStateData,
    private settings: Settings,
    uiRoot: HTMLElement | null,
  ) {
    this.uiRoot = uiRoot;
    this.camera = new THREE.PerspectiveCamera(settings.fov, renderer.aspect, 0.06, renderer.preset.drawDistance + 300);
    this.scene.add(this.camera);
    this.env = new Environment(this.scene);
    this.env.setShadowMapSize(renderer.preset.shadowMapSize);
    this.water = new Water(renderer.preset.waterSegments);
    this.scene.add(this.water.mesh);
    this.effects.budget = renderer.preset.particles;
    this.scene.add(this.effects.group);
    this.player = new PlayerController(this.collision);
    this.enemies = new EnemyManager(this.enemyHost());
    this.scene.add(this.enemies.group, this.npcs.group);
    this.weapons = new WeaponSystem(this.combatHost());
    this.camera.add(this.weapons.holder);
    this.scene.add(this.weapons.projectileGroup);
    this.quests = new QuestEngine(state, this.questEvents(), this.rulesEvents());
    this.chunks = new ChunkManager(this.collision, this.worldHooks(), renderer.preset.shadows);
    this.chunks.setRadii(renderer.preset.chunkRadius, renderer.preset.drawDistance);
    this.scene.add(this.chunks.root);
    this.settlements = new Settlements(
      this.collision,
      state,
      {
        addBed: (id, pos) => this.interactions.add({ id, kind: 'bed', pos, anchor: null }),
        removeBed: (id) => this.interactions.remove(id),
      },
      renderer.preset.shadows,
    );
    this.scene.add(this.settlements.group);
    this.build = new BuildMode(this.collision, this.settlements, state);
    this.scene.add(this.build.ghost);

    this.waterLevel = tideLevel(state.world.time);
    if (!state.world.flags.intro_done && uiRoot) this.setupNewGame();
    const p = state.player;
    this.player.setPosition(p.pos[0], p.pos[1], p.pos[2]);
    this.player.yaw = p.yaw;
    this.player.pitch = p.pitch;
    this.chunks.updateFloaters(this.waterLevel, 0);
    this.chunks.preload(p.pos[0], p.pos[2]);
    this.chunks.updateFloaters(this.waterLevel, 0);
    this.weapons.syncFromState();
    this.wirePlayer();
    if (uiRoot) {
      this.hud = new Hud(uiRoot);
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
        const ref: ContainerRef = { id: c.id, loot: c.loot, kind: c.kind, requiresTide: c.requiresTide };
        this.interactions.add({ id: c.id, kind: 'container', pos: new THREE.Vector3(c.x, c.y + 0.6, c.z), anchor, data: ref });
      },
      removeContainer: (id) => this.interactions.remove(id),
      addInteractable: (i, anchor) => {
        const kind = i.kind === 'workshop' ? 'workshop' : i.kind === 'bed' ? 'bed' : 'placed';
        this.interactions.add({ id: i.id, kind, pos: new THREE.Vector3(i.x, i.y, i.z), anchor, data: i.data });
      },
      removeInteractable: (id) => this.interactions.remove(id),
      addNpc: (n, anchor) => {
        if (n.id === 'ilse' && this.state.world.flags.ilse_taken) return;
        const inst = this.npcs.spawn(n, anchor);
        if (!inst) return;
        this.interactions.add({ id: `npc:${n.id}`, kind: 'npc', pos: new THREE.Vector3(n.x, n.y + 1.3, n.z), anchor: null, reach: 0.6, data: n.id });
        // NPC interactables follow the model's head.
        const head = new THREE.Object3D();
        head.position.set(0, 1.35, 0);
        inst.model.root.add(head);
        this.interactions.get(`npc:${n.id}`)!.anchor = head;
      },
      removeNpc: (id) => {
        this.npcs.remove(id);
        this.interactions.remove(`npc:${id}`);
      },
      marker: (m, anchor) => this.markers.set(m.id, { pos: new THREE.Vector3(m.x, m.y, m.z), anchor }),
    };
  }

  private playerTarget(): PlayerTarget {
    const p = this.player;
    const night = this.env.nightFactor;
    let vis = p.crouching ? 0.55 : p.sprinting ? 1.25 : 1;
    vis *= 1 - night * 0.45;
    if (p.mode === 'dive') vis *= 0.5;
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
      tracer: (a, b) => this.effects.tracer(a, b),
      fireBolt: (from, dir, speed, dmg, type) => this.weapons.spawnProjectile(from, dir.multiplyScalar(speed), 0, dmg, type, 'enemy', null),
      onKilled: (e) => this.onEnemyKilled(e),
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
      openTrade: () => {},
      teleport: (loc) => {
        const l = LOCATION.get(loc);
        if (l) this.player.setPosition(l.pos[0], l.pos[1] + 1, l.pos[2]);
      },
      heal: (n) => (this.state.player.hp = Math.min(this.maxHp().effective, this.state.player.hp + n)),
      toxin: (n) => this.addToxin(n),
      recruit: () => {},
    };
  }

  private questEvents() {
    return {
      started: (id: string) => {
        sfx.questChime(true);
        this.notify(t('notify.questStarted', { q: tr(`quests.${id}.title`) }), 'quest');
      },
      stage: (id: string) => {
        this.notify(t('notify.questUpdated', { q: tr(`quests.${id}.title`) }), 'quest');
        this.requestAutosave();
      },
      objective: (id: string, obj: string) => this.notify(t('notify.objectiveDone', { o: tr(`quests.${id}.obj.${obj}`) }), 'good'),
      completed: (id: string) => {
        sfx.questChime(true);
        this.notify(t('notify.questDone', { q: tr(`quests.${id}.title`) }), 'quest');
        this.requestAutosave();
      },
      failed: (id: string) => {
        sfx.questChime(false);
        this.notify(`✗ ${tr(`quests.${id}.title`)}`, 'bad');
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
    return maxHp(p.attributes.end, p.level, p.toxin);
  }

  private addToxin(n: number): void {
    const p = this.state.player;
    const before = p.toxin;
    p.toxin = clamp(p.toxin + n, 0, this.maxHp().base - 10);
    if (Math.floor(p.toxin) > Math.floor(before) && n >= 1) this.notify(t('notify.toxin', { n: Math.round(n) }), 'bad');
    p.hp = Math.min(p.hp, this.maxHp().effective);
  }

  private damagePlayer(amount: number, type: DamageType, from: THREE.Vector3 | null, source: 'enemy' | 'fall' | 'drown', toxin = 0): void {
    const s = this.state;
    if (s.player.hp <= 0 || this.attract) return;
    const dmg = source === 'enemy' ? enemyDamage(amount, type, 0, s.difficulty, this.player.depth > 0.4) : amount;
    s.player.hp -= dmg;
    if (toxin) this.addToxin(toxin * DIFFICULTY[s.difficulty].dmgTaken);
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

  private hitEnemy(e: Enemy, w: WeaponDef, part: BodyPart, point: THREE.Vector3, from: THREE.Vector3): void {
    const s = this.state;
    const crit = Math.random() < 0.02 + s.player.attributes.ins * 0.01;
    let dmg = playerDamage(w, { attributes: s.player.attributes }, e.def, part, s.difficulty, crit);
    if (w === FISTS || w.class === 'melee') dmg *= 1 + (s.player.attributes.str - 1) * 0.05;
    const killed = this.enemies.damage(e, dmg, from, point);
    this.hud?.hitMarker(killed);
    this.targetEnemy = { e, t: 3 };
    if (part === 'head' && !killed) sfx.impact('flesh', point);
  }

  private onEnemyKilled(e: Enemy): void {
    const s = this.state;
    s.stats.kills++;
    if (!e.id.startsWith('event:')) s.world.killed.push(e.id);
    addXp(s, e.def.xp * (e.variant === 'young' || e.variant === 'scum' ? 0.8 : 1), this.quests.rulesEvents);
    this.quests.onKill(e.tag);
    const loot = rollLoot(e.def.loot, new Rng(hashString(e.id) ^ s.world.seed), s.player.attributes.ins);
    e.loot = loot.items;
    e.caps = loot.caps;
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
    const raised = loc.pos[1] > ground + 1;
    if (raised) {
      const probe = this.collision.raycast(loc.pos[0], loc.pos[1] + 4, loc.pos[2], 0, -1, 0, 8);
      if (!probe) return false;
    }
    loc.spawns!.forEach((sp, gi) => {
      const def = ENEMY.get(sp.enemy)!;
      for (let n = 0; n < sp.count; n++) {
        const id = `${loc.id}:${gi}:${n}`;
        if (s.world.killed.includes(id)) continue;
        const rng = new Rng(hashString(id));
        const r = sp.radius ?? 6;
        let x = loc.pos[0] + rng.range(-r, r),
          z = loc.pos[2] + rng.range(-r, r);
        let y = Math.max(groundY(x, z), -40);
        if (raised) {
          const hit = this.collision.raycast(x, loc.pos[1] + 4, z, 0, -1, 0, 10);
          if (hit) y = loc.pos[1] + 4 - hit.dist;
          else {
            x = loc.pos[0];
            z = loc.pos[2];
            y = loc.pos[1] + 0.2;
          }
        }
        if (def.flies) y = Math.max(y, this.waterLevel) + 4 + rng.range(0, 3);
        this.enemies.spawn(sp.enemy, id, sp.tag ?? loc.id, new THREE.Vector3(x, y + 0.05, z), Math.max(sp.level ?? 1, s.player.level));
      }
    });
    return true;
  }

  // ================================================================ scripted events
  private scriptEvent(name: string): void {
    if (name === 'drone_attack') this.droneAttack();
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
  update(dt: number): void {
    const s = this.state;
    const frozenWorld = this.modal === 'pip' || this.modal === 'loot' || this.modal === 'sleep' || this.modal === 'dialogue' || this.modal === 'death';
    this.bootTime += dt;
    if (!frozenWorld || this.attract) {
      s.world.time += dt * gameSecondsPerRealSecond(this.settings.dayLengthMin);
      s.stats.playtime += dt;
    }
    this.waterLevel = tideLevel(s.world.time);
    this.chunks.updateFloaters(this.waterLevel, this.realTime);
    if (this.attract) return;

    this.handleModalInput();
    const b = this.player.body;
    // Ride floaters.
    for (const f of this.chunks.floaters.values()) if (f.owns(b.ground)) b.y += f.lastDy;
    const surf = this.waterLevel + waveHeight(b.x, b.z, this.realTime, 1 + this.env.storm * 1.6);
    this.player.seaFloor = groundY(b.x, b.z);
    const dead = s.player.hp <= 0;
    this.player.frozen = this.modal !== 'none' || dead;
    // Encumbrance
    const over = weight(s.inventory) > carryCapacity(s);
    this.player.speedMul = over ? 0.5 : 1;
    this.player.update(this.input, dt, surf);
    this.stepSurface = this.player.depth > 0.25 ? 'water' : b.ground?.material === 'wood' ? 'wood' : b.ground?.material === 'metal' ? 'metal' : 'concrete';

    const eye = new THREE.Vector3(b.x, this.player.eyeY, b.z);
    const dir = this.viewDir();
    if (!frozenWorld) {
      const inBuild = this.build.active;
      this.weapons.update(this.input, dt, { frozen: this.player.frozen || inBuild || dead || this.player.mantling, sprinting: this.player.sprinting, speed: this.player.speed, eye, dir });
      this.enemies.update(dt);
      this.updateTransport(dt);
      this.updateVitals(dt);
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = 0.5;
        this.updateSpawns();
      }
      this.questTimer -= dt;
      if (this.questTimer <= 0) {
        this.questTimer = 0.4;
        this.quests.onPosition(b.x, b.z, b.y, (id) => this.resolvePos(id));
        this.checkDiscovery();
      }
      if (inBuild) this.updateBuild(eye, dir);
      else if (this.modal === 'none' && !dead) this.updateInteraction(eye, dir);
      if (this.input.pressed('pip') && this.modal === 'none' && !inBuild && !dead) this.openPip();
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

  private viewDir(): THREE.Vector3 {
    const p = this.player;
    const cp = Math.cos(p.pitch);
    return new THREE.Vector3(-Math.sin(p.yaw) * cp, Math.sin(p.pitch), -Math.cos(p.yaw) * cp);
  }

  private updateVitals(dt: number): void {
    const s = this.state;
    const p = s.player;
    if (p.hp <= 0) return;
    const hpMax = this.maxHp().effective;
    if (this.healOverTime > 0) {
      const h_ = Math.min(this.healOverTime, dt * 6);
      this.healOverTime -= h_;
      p.hp = Math.min(hpMax, p.hp + h_);
    }
    // Focus regenerates.
    const fpMax = 60 + p.attributes.ins * 4;
    p.focus = Math.min(fpMax, p.focus + dt * 5);
    // Oxygen
    const cap = 45 + p.attributes.end * 5;
    if (this.player.headUnder) {
      p.oxygen = Math.max(0, p.oxygen - dt / cap);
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
    if (this.player.depth > 1) this.addToxin(toxic * dt);
  }

  private checkDiscovery(): void {
    const s = this.state;
    const b = this.player.body;
    for (const loc of LOCATIONS) {
      if (s.world.discovered.includes(loc.id)) continue;
      if (Math.hypot(loc.pos[0] - b.x, loc.pos[2] - b.z) < loc.radius * 0.7 && Math.abs(loc.pos[1] - b.y) < 25) {
        s.world.discovered.push(loc.id);
        this.notify(t('notify.discovered', { loc: tr(`locations.${loc.id}.name`) }), 'quest');
        addXp(s, 10, this.quests.rulesEvents);
        if (loc.kind === 'settlement') this.requestAutosave();
      }
    }
  }

  /** Position for a quest target id: marker → location → NPC. */
  resolvePos(id: string): [number, number, number] | null {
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
        if (st && !st.items.length && st.caps <= 0) return { text: t('interact.empty', { name }) };
        return { text: t('interact.search', { name }) };
      }
      case 'corpse': {
        const e = i.data as Enemy;
        const name = tr(`enemies.${e.def.id}.name`);
        return { text: e.loot && (e.loot.length || e.caps > 0) ? t('interact.search', { name: t('interact.corpse', { name }) }) : t('interact.empty', { name }) };
      }
      case 'npc':
        return { text: t('interact.talk', { name: tr(`npcs.${i.data as string}.name`) }) };
      case 'bed':
        return { text: t('interact.sleep') };
      case 'workshop':
        return { text: t('interact.workshop') };
      default:
        return { text: '' };
    }
  }

  private updateInteraction(eye: THREE.Vector3, dir: THREE.Vector3): void {
    this.focused = this.interactions.pick(eye, dir, this.collision);
    if (!this.hud) return;
    if (this.focused) {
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
        return this.enterBuild(((i.data as { settlement?: string }) ?? {}).settlement ?? 'takbyn');
    }
  }

  private openContainer(c: ContainerRef): void {
    const s = this.state;
    let st = s.world.containers[c.id];
    if (!st) {
      const r = rollLoot(c.loot, new Rng(hashString(c.id) ^ s.world.seed), s.player.attributes.ins);
      st = s.world.containers[c.id] = { items: r.items, caps: r.caps };
    }
    this.quests.onInteract(c.id);
    this.openLoot(c.id, t(`containers.${c.kind}` as 'containers.crate'), st.items, st.caps, (caps) => (st.caps = caps));
  }

  private openLoot(id: string, name: string, items: GameStateData['inventory'], caps: number, setCaps: (n: number) => void): void {
    if (!this.uiRoot) return;
    this.lootTarget = { id, name, items, caps };
    this.modal = 'loot';
    this.input.exitPointerLock();
    const refresh = () => this.lootUi?.show(name, items, this.lootTarget?.caps ?? 0);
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

  private startDialogue(npcId: string): void {
    if (!this.uiRoot) return;
    const def = NPC.get(npcId);
    if (!def) return;
    this.dialogue = new DialogueRunner(def.dialogue, npcId, this.state, this.quests.rulesEvents);
    this.modal = 'dialogue';
    this.input.exitPointerLock();
    const n = this.npcs.get(npcId);
    if (n) n.talking = true;
    this.dialogueUi = new DialogueUi(this.uiRoot, (opt) => {
      if (opt === null || !this.dialogue) return this.closeModal();
      this.dialogue.choose(opt);
      const v = this.dialogue.view();
      if (!v) return this.closeModal();
      this.dialogueUi?.show(v, this.dialogue.lastCheck);
    });
    const v = this.dialogue.view();
    if (v) this.dialogueUi.show(v, null);
    else this.closeModal();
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

  private async sleep(hours: number): Promise<void> {
    this.fadeEl?.classList.add('on');
    this.modal = 'sleep';
    await wait(650);
    const s = this.state;
    s.world.time += hours * HOUR;
    const p = s.player;
    p.hp = Math.min(this.maxHp().effective, p.hp + this.maxHp().effective * Math.min(1, hours * 0.15));
    p.oxygen = 1;
    this.waterLevel = tideLevel(s.world.time);
    this.chunks.updateFloaters(this.waterLevel, this.realTime);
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
      t('buildUi.title', { s: tr(`locations.${sid}.name`) }),
    );
    this.refreshBuildUi();
  }

  private refreshBuildUi(): void {
    this.buildUi?.render(this.state.inventory, this.settlements.stats(this.build.sid), this.build.reason);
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
  private openPip(tab?: PipTab): void {
    if (!this.uiRoot) return;
    this.modal = 'pip';
    this.input.exitPointerLock();
    this.pip = new Pip(this.uiRoot, {
      state: this.state,
      quests: this.quests,
      use: (id) => this.useItem(id),
      equip: (id) => {
        this.weapons.equipItem(this.state.equipped.weapon === id ? null : id);
        if (this.state.equipped.weapon) this.notify(t('notify.equipped', { item: itemName(id) }));
      },
      drop: (id) => {
        const n = remove(this.state.inventory, id, 1);
        if (n) this.onItemDelta(id, -n);
      },
      scrap: (id) => {
        if (scrap(this.state.inventory, id)) {
          this.notify(t('notify.scrapped', { item: itemName(id) }));
          this.quests.onInventoryChanged();
        }
      },
      close: () => this.closeModal(),
      player: () => ({ x: this.player.body.x, z: this.player.body.z, yaw: this.player.yaw }),
      questTarget: () => this.questTarget(),
    });
    if (tab) this.pip.setTab(tab);
    sfx.use('pip');
  }

  useItem(id: string): void {
    const d = itemDef(id);
    if (!d.use || remove(this.state.inventory, id, 1) !== 1) return;
    const u = d.use;
    const p = this.state.player;
    if (u.toxin) this.addToxin(u.toxin);
    if (u.heal) p.hp = Math.min(this.maxHp().effective, p.hp + u.heal);
    if (u.healOverTime) this.healOverTime += u.healOverTime;
    if (u.oxygen) p.oxygen = Math.min(1, p.oxygen + u.oxygen);
    if (u.focus) p.focus += u.focus;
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
    }
  }

  /** Esc / back: close the topmost layer. Returns true if something was closed. */
  handleBack(): boolean {
    if (this.modal === 'death') return true;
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
    return this.modal !== 'none';
  }

  private closeModal(): void {
    const was = this.modal;
    this.pip?.remove();
    this.pip = null;
    this.dialogueUi?.remove();
    this.dialogueUi = null;
    if (this.dialogue) {
      const n = this.npcs.get(this.dialogue.npc);
      if (n) n.talking = false;
      this.dialogue = null;
    }
    this.lootUi?.remove();
    this.lootUi = null;
    this.lootTarget = null;
    this.sleepUi?.remove();
    this.sleepUi = null;
    if (was === 'death') return;
    this.modal = 'none';
    this.input.reset();
    if (was !== 'none' && this.input.lastDevice === 'keyboard') this.input.requestPointerLock();
  }

  private requestAutosave(): void {
    if (this.autosaveCooldown > 0 || this.attract || this.state.player.hp <= 0) return;
    this.autosaveCooldown = 20;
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
      const sh = this.shakeAmt * 0.05;
      const dead = this.state.player.hp <= 0;
      const deathDrop = dead ? Math.min(1.2, (this.deathT += frameDt) * 1.2) : (this.deathT = 0);
      cam.position.set(p.body.x + (Math.random() - 0.5) * sh, p.eyeY + bob - p.landDip - deathDrop + (Math.random() - 0.5) * sh, p.body.z);
      cam.rotation.set(p.pitch + this.weapons.kick * 0.6, p.yaw, sway * 0.3 + deathDrop * 0.5, 'YXZ');
      const ads = this.weapons.ads;
      const targetFov = this.settings.fov * (p.sprinting ? 1.08 : 1) * (1 - ads * 0.22);
      cam.fov += (targetFov - cam.fov) * Math.min(1, frameDt * 12);
      cam.updateProjectionMatrix();
      this.weapons.holder.visible = !this.build.active && !dead && this.modal !== 'pip';
      this.weapons.animate(frameDt, { bobPhase: p.bobPhase, bobAmp: p.bobAmp, sprinting: p.sprinting, lookX: p.yaw - this.lastLook.x, lookY: p.pitch - this.lastLook.y, landDip: p.landDip, underwater: p.headUnder });
      this.lastLook.x = p.yaw;
      this.lastLook.y = p.pitch;
      this.chunks.update(p.body.x, p.body.z, 2);
      this.npcs.update(frameDt, new THREE.Vector3(p.body.x, p.eyeY, p.body.z));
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
    const surfaceAtCam = this.waterLevel + waveHeight(cam.position.x, cam.position.z, this.realTime, 1);
    this.env.underwater = cam.position.y < surfaceAtCam - 0.02;
    this.env.update(this.state.world.time, cam, this.water, this.realTime);
    this.chunks.animateLights(this.realTime, this.env.nightFactor);
    this.water.follow(cam.position.x, cam.position.z, this.waterLevel);
    const b = this.player.body;
    this.water.setFoamPoint(0, b.x, b.z, !this.attract && this.player.mode === 'swim' ? 1.6 : 0);
    let fi = 1;
    for (const e of this.enemies.list) {
      if (fi >= 6) break;
      if (e.def.swims && e.alive && Math.abs(e.body.y + e.def.height * 0.5 - this.waterLevel) < 0.6 && Math.hypot(e.body.vx, e.body.vz) > 0.5) this.water.setFoamPoint(fi++, e.body.x, e.body.z, 1.1);
    }
    for (; fi < 6; fi++) this.water.setFoamPoint(fi, 0, 0, 0);
    this.effects.update(frameDt);
    this.renderer.render(this.scene, cam);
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
    for (const e of this.enemies.list) if (e.alive && (e.state === 'combat' || e.state === 'search') && Math.hypot(e.body.x - bx, e.body.z - bz) < 80) markers.push({ bearing: bearing(e.body.x, e.body.z), kind: 'enemy' });
    const tracked = s.trackedQuest;
    const objectives = tracked
      ? this.quests.objectives(tracked).map((o) => ({
          text: tr(`quests.${tracked}.obj.${o.id}`) + (o.count && o.count > 1 ? ` (${Math.min(o.progress, o.count)}/${o.count})` : ''),
          done: o.done,
          optional: !!o.optional,
        }))
      : [];
    // Enemy under crosshair (for the health bar) – cheap ray test.
    const eye = new THREE.Vector3(bx, pc.eyeY, bz);
    const aimed = this.enemies.raycast(eye, this.viewDir(), 70);
    if (aimed) this.targetEnemy = { e: aimed.enemy, t: Math.max(this.targetEnemy?.t ?? 0, 0.6) };
    const te = this.targetEnemy?.e;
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
        focusMax: 60 + p.attributes.ins * 4,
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
        tideText: t(`hud.tide${cap(tidePhase(time))}` as 'hud.tideLow'),
        tideLevel: this.waterLevel,
        tideRising: tideRising(time),
        questTitle: tracked ? tr(`quests.${tracked}.title`) : '',
        objectives,
        enemy: te && te.alive ? { name: tr(`enemies.${te.def.id}.name`), hp: te.hp / te.maxHp, level: te.variant ? tr(`enemies.variant.${te.variant}`) : '' } : null,
        detection: det.level,
        combat: det.combat,
        crosshairEnemy: !!aimed,
        aiming: this.weapons.aiming,
        lowHp: p.hp > 0 && p.hp < hp.effective * 0.25,
        xpFrac: (p.xp - lvlXp) / Math.max(1, nextXp - lvlXp),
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
    this.effects.budget = this.renderer.preset.particles;
    this.camera.updateProjectionMatrix();
  }

  /** Debug/test helper: player summary. */
  debugInfo(): Record<string, unknown> {
    const b = this.player.body;
    return { pos: [b.x, b.y, b.z], mode: this.player.mode, hp: this.state.player.hp, water: this.waterLevel, chunks: this.chunks.loadedCount, enemies: this.enemies.list.length, modal: this.modal, quests: this.state.quests };
  }

  dispose(): void {
    this.closeModal();
    this.deathUi?.remove();
    this.buildUi?.remove();
    this.fadeEl?.remove();
    this.hud?.remove();
    this.events.clear();
    this.music.enabled = false;
    this.chunks.dispose();
    this.settlements.dispose();
    this.enemies.clear();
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
