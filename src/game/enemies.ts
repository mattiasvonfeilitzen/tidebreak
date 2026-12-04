/**
 * Enemies: spawning from location data, perception (sight cone + line of
 * sight + hearing), a per-enemy state machine and archetype behaviours
 * (melee, ranged, drone). Also ray-vs-enemy hit tests with body parts.
 *
 *   idle/ambush ──see/hear──▶ alert ──awareness 1──▶ combat ──lost──▶ search ──▶ idle
 *                                                     │  ▲
 *                                          low HP ────▶ flee
 */
import * as THREE from 'three';
import type { EnemyDef, ThrownInfo } from '../data/types';
import type { ItemStack } from '../state/GameState';
import { ENEMY } from '../data';
import { levelScale } from './combat';
import { moveCharacter, rayBox, type CollisionWorld, type Mover } from './physics';
import { humanoid, mudcrab, raider, scoutDrone, type CharModel } from '../render/models/characters';
import { kelpSerpent, raiderSkiff } from '../render/models/boat';
import { armedHuman, bloater, consortiumMech, deepneck, eelSwarm, kamikazeDrone, kelpCreeper, leviathan, sentryTurret, waterRobot } from '../render/models/creatures';
import { glow } from '../render/models/util';
import { groundY } from '../world/City';
import { clamp, damp, wrapAngle } from '../core/math';
import { Rng, hashString } from '../core/Rng';
import { sfx } from '../audio/sfx';
import type { BodyPart } from './combat';

export type AiState = 'idle' | 'ambush' | 'alert' | 'combat' | 'search' | 'flee' | 'dead';

export interface PlayerTarget {
  x: number;
  y: number; // feet
  z: number;
  eyeY: number;
  /** 0..1.5 – how visible the player is (crouch, darkness, water). */
  visibility: number;
  inWater: boolean;
  dead: boolean;
}

/** A companion enemies can pick as a target instead of the player. */
export interface AllyTarget extends PlayerTarget {
  id: string;
}

export interface EnemyHost {
  world: CollisionWorld;
  player: PlayerTarget;
  waterLevel: number;
  /** Saltstorm intensity 0–1 where the player is: drone sensors drift. */
  storm?: number;
  /** Damage the player. */
  hitPlayer(dmg: number, type: EnemyDef['attack']['type'], from: THREE.Vector3, toxin?: number): void;
  tracer(from: THREE.Vector3, to: THREE.Vector3, color?: string): void;
  /** Lob an explosive in an arc from `from` to land near `to` (bombers, bosses). */
  lob?(from: THREE.Vector3, to: THREE.Vector3, info: ThrownInfo): void;
  /** Camera shake (mech stomps). */
  shake?(amount: number): void;
  /** Companions in the world (enemies may go for them instead of you). */
  allies?(): AllyTarget[];
  hitAlly?(id: string, dmg: number, type: EnemyDef['attack']['type'], from: THREE.Vector3): void;
  /** Reputation: does this enemy fight the player on sight? Default: yes. */
  isHostile?(e: Enemy): boolean;
  /** The player attacked a non-hostile faction member. */
  onProvoked?(e: Enemy): void;
  fireBolt(from: THREE.Vector3, dir: THREE.Vector3, speed: number, dmg: number, type: EnemyDef['attack']['type']): void;
  onKilled(e: Enemy): void;
  /** A limb was crippled (HUD feedback). */
  onCrippled?(e: Enemy, part: BodyPart): void;
  playerLevel: number;
  effects: { sparks(p: THREE.Vector3, n: THREE.Vector3): void; ichor(p: THREE.Vector3, c?: string): void; blood(p: THREE.Vector3): void; splash(p: THREE.Vector3, s?: number): void; smoke(p: THREE.Vector3): void; bubbles(p: THREE.Vector3, n?: number): void };
}

const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();

export class Enemy {
  readonly body: Mover;
  hp: number;
  maxHp: number;
  state: AiState = 'idle';
  awareness = 0;
  yaw = 0;
  readonly model: CharModel;
  readonly lastKnown = new THREE.Vector3();
  attackCd = 1;
  windup = 0;
  stateT = 0;
  lostT = 0;
  thinkT = Math.random() * 0.2;
  wanderT = 0;
  readonly wanderTo = new THREE.Vector3();
  deadT = 0;
  strafe = 1;
  burst = 0;
  sees = false;
  /** Damage multiplier from variant. */
  dmgMul: number;
  /** Flying altitude offset for drones. */
  hover = 4;
  animT = Math.random() * 10;
  hitFlash = 0;
  looted = false;
  loot: ItemStack[] | null = null;
  caps = 0;
  /** Event-spawned enemies start in combat and ignore leash. */
  aggressive = false;
  /** Limb condition 0..1 (≤ 0 = crippled): head → blurred sight, arm → weak attacks, leg → slow. */
  limbs = { head: 1, arm: 1, leg: 1 };
  /** Seconds left stunned (EMP vs machines). */
  stunT = 0;
  /** Current target when it isn't the player (a companion). */
  target: AllyTarget | null = null;
  /** Attacked by the player while its faction was not hostile: fights back regardless. */
  provoked = false;
  /** Legendary variant: tougher, golden halo, drops a legendary item. */
  legendary = false;
  /** Seconds until the next lob / special move (stomp). */
  lobCd = 2 + Math.random() * 2;
  specialCd = 0;

  /** Speed multiplier from crippled legs. */
  get speedMul(): number {
    return this.limbs.leg <= 0 ? 0.45 : 1;
  }
  /** Attack damage multiplier (variant × crippled arms). */
  get attackMul(): number {
    return this.dmgMul * (this.limbs.arm <= 0 ? 0.6 : 1);
  }
  get sightMul(): number {
    return this.limbs.head <= 0 ? 0.55 : 1;
  }

  constructor(
    readonly id: string,
    readonly def: EnemyDef,
    readonly variant: string,
    readonly tag: string,
    readonly home: THREE.Vector3,
    healthMul: number,
    dmgMul: number,
    tint: string | undefined,
  ) {
    this.maxHp = this.hp = Math.round(def.health * healthMul);
    this.dmgMul = dmgMul;
    this.body = { x: home.x, y: home.y, z: home.z, vx: 0, vy: 0, vz: 0, radius: def.radius, height: def.height, grounded: false, ground: null };
    this.model = buildModel(def, tint);
    if (def.scale) this.model.root.scale.setScalar(def.scale);
    this.model.root.position.set(home.x, home.y, home.z);
    this.yaw = Math.random() * Math.PI * 2;
    this.wanderTo.copy(home);
    if (def.flies) this.body.y = home.y + this.hover;
  }

  get alive(): boolean {
    return this.state !== 'dead';
  }

  get center(): THREE.Vector3 {
    return tmpV.set(this.body.x, this.body.y + this.def.height * 0.55, this.body.z);
  }

  /** World-space bounds for hit tests. */
  bounds(): { minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number } {
    const r = this.def.radius * (this.def.flies ? 1.3 : 1.05),
      b = this.body;
    const y0 = this.def.flies ? b.y - this.def.height / 2 : b.y;
    return { minX: b.x - r, minY: y0, minZ: b.z - r, maxX: b.x + r, maxY: y0 + this.def.height, maxZ: b.z + r };
  }
}

export class EnemyManager {
  readonly list: Enemy[] = [];
  readonly group = new THREE.Group();
  private rng = new Rng(77);

  constructor(private host: EnemyHost) {}

  spawn(defId: string, id: string, tag: string, pos: THREE.Vector3, level: number): Enemy {
    const def = ENEMY.get(defId)!;
    const variants = def.variants ?? [{ minLevel: 1, suffix: '', healthMul: 1, damageMul: 1 }];
    let v = variants[0]!;
    for (const x of variants) if (x.minLevel <= level) v = x;
    const k = levelScale(level, def.boss);
    const e = new Enemy(id, def, v.suffix, tag, pos.clone(), v.healthMul * k, v.damageMul * k, v.tint);
    if ((defId === 'mudcrab' && tag !== 'bus') || def.ai === 'ambusher') e.state = 'ambush';
    if (def.boss) e.aggressive = true;
    // Legendary roll: deterministic per spawn id, never bosses, from level 5.
    if (!def.boss && level >= 5 && legendaryChance(id, level)) this.makeLegendary(e);
    this.list.push(e);
    this.group.add(e.model.root);
    return e;
  }

  /** Turn an enemy legendary: triple health, harder hits, a golden halo. */
  makeLegendary(e: Enemy): void {
    if (e.legendary) return;
    e.legendary = true;
    e.maxHp = e.hp = e.maxHp * 3;
    e.dmgMul *= 1.3;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(e.def.radius * 1.4, 0.05, 4, 24), glow('#f0c060', 0.85));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = e.def.flies ? 0 : 0.08;
    e.model.root.add(ring);
    e.model.pivots.halo = ring;
    e.model.root.scale.multiplyScalar(1.1);
  }

  remove(e: Enemy): void {
    const i = this.list.indexOf(e);
    if (i >= 0) this.list.splice(i, 1);
    this.group.remove(e.model.root);
  }

  find(id: string): Enemy | undefined {
    return this.list.find((e) => e.id === id);
  }

  /** Hearing: alert enemies within `radius` of a noise. */
  noise(pos: THREE.Vector3, radius: number): void {
    for (const e of this.list) {
      if (!e.alive || (!e.provoked && this.host.isHostile && !this.host.isHostile(e))) continue;
      const d = Math.hypot(e.body.x - pos.x, e.body.z - pos.z);
      if (d > radius * (e.def.hearing / 40)) continue;
      e.lastKnown.copy(pos);
      if (e.state === 'idle' || e.state === 'ambush') this.setState(e, 'alert');
      else if (e.state === 'alert' || e.state === 'search') {
        e.awareness = Math.max(e.awareness, 0.8);
        this.setState(e, 'search');
      }
    }
  }

  private setState(e: Enemy, s: AiState): void {
    if (e.state === s) return;
    const prev = e.state;
    e.state = s;
    e.stateT = 0;
    if (s === 'combat' && prev !== 'combat') {
      if (e.def.kind === 'human') sfx.raiderBark(e.center);
      if (e.def.kind === 'creature') sfx.crabClick(e.center);
      if (e.def.alarm) this.raiseAlarm(e);
      if (e.def.ai === 'kamikaze') sfx.droneAlarm(e.center);
    }
  }

  /** Alarm: drones beep and everyone of the same faction nearby joins the fight. */
  private raiseAlarm(src: Enemy): void {
    if (src.def.ai === 'drone') sfx.droneAlarm(src.center);
    for (const e of this.list) {
      if (e === src || !e.alive || e.def.faction !== src.def.faction) continue;
      if (Math.hypot(e.body.x - src.body.x, e.body.z - src.body.z) > 45) continue;
      e.lastKnown.copy(src.lastKnown);
      e.awareness = 1;
      if (e.state !== 'combat') this.setState(e, 'combat');
    }
  }

  /** Ray test against living enemies. Returns nearest hit with body part. */
  raycast(o: THREE.Vector3, d: THREE.Vector3, maxDist: number, includeDead = false): { enemy: Enemy; dist: number; point: THREE.Vector3; part: BodyPart } | null {
    let best: { enemy: Enemy; dist: number; point: THREE.Vector3; part: BodyPart } | null = null;
    for (const e of this.list) {
      if (!e.alive && !includeDead) continue;
      const bb = e.bounds();
      // A projectile can start a step inside an enemy that walked into it: count that as a hit.
      const inside = o.x > bb.minX && o.x < bb.maxX && o.y > bb.minY && o.y < bb.maxY && o.z > bb.minZ && o.z < bb.maxZ;
      const h: { dist: number; x: number; y: number; z: number } | null = inside ? { dist: 0, x: o.x, y: o.y, z: o.z } : rayBox(o.x, o.y, o.z, d.x, d.y, d.z, bb, best ? best.dist : maxDist);
      if (!h) continue;
      const point: THREE.Vector3 = new THREE.Vector3(h.x, h.y, h.z);
      best = { enemy: e, dist: h.dist, point, part: this.partAt(e, point) };
    }
    return best;
  }

  private partAt(e: Enemy, p: THREE.Vector3): BodyPart {
    const b = e.bounds();
    const rel = (p.y - b.minY) / (b.maxY - b.minY);
    if (e.def.flies || e.def.ai === 'turret' || e.def.ai === 'aquabot') return rel > 0.6 ? 'head' : 'torso';
    if (e.def.kind === 'creature') {
      // crab: front claws count as arms, eye stalks as head
      const fwdX = Math.sin(e.yaw),
        fwdZ = Math.cos(e.yaw);
      const f = (p.x - e.body.x) * fwdX + (p.z - e.body.z) * fwdZ;
      if (rel > 0.8 && f > 0.2) return 'head';
      if (f > e.def.radius * 0.5) return 'arm';
      if (rel < 0.3) return 'leg';
      return 'torso';
    }
    if (rel > 0.82) return 'head';
    if (rel < 0.45) return 'leg';
    const side = Math.abs((p.x - e.body.x) * Math.cos(e.yaw) - (p.z - e.body.z) * Math.sin(e.yaw));
    return side > e.def.radius * 0.7 ? 'arm' : 'torso';
  }

  /** Apply damage; returns true if it killed. `part` also wears down that limb. */
  damage(e: Enemy, amount: number, from: THREE.Vector3, hitPoint: THREE.Vector3, part?: BodyPart, limbMul = 1, byPlayer = true): boolean {
    if (!e.alive) return false;
    if (byPlayer && !e.provoked && this.host.isHostile && !this.host.isHostile(e)) this.provoke(e);
    e.hp -= amount;
    if (part && part !== 'torso') {
      const before = e.limbs[part];
      e.limbs[part] -= (amount / (e.maxHp * 0.4)) * limbMul;
      if (before > 0 && e.limbs[part] <= 0) this.host.onCrippled?.(e, part);
    }
    e.hitFlash = 0.12;
    e.lastKnown.copy(from);
    e.awareness = 1;
    if (e.state !== 'combat' && e.state !== 'flee') this.setState(e, 'combat');
    const fx = this.host.effects;
    if (e.def.kind === 'machine') fx.sparks(hitPoint, tmpV2.set(0, 1, 0));
    else if (e.def.kind === 'creature') fx.ichor(hitPoint);
    else fx.blood(hitPoint);
    if (e.hp <= 0) {
      e.hp = 0;
      this.setState(e, 'dead');
      sfx.death(e.def.kind, e.center);
      if (e.def.kind === 'machine') fx.smoke(e.center.clone());
      this.host.onKilled(e);
      return true;
    }
    sfx.enemyHurt(e.def.kind, e.center);
    if (e.def.fleeAt && !e.def.boss && e.hp / e.maxHp < e.def.fleeAt && Math.random() < 0.6) this.setState(e, 'flee');
    return false;
  }

  /** A neutral faction member was attacked: it and its friends nearby fight back. */
  private provoke(src: Enemy): void {
    for (const e of this.list) {
      if (!e.alive || e.def.faction !== src.def.faction || e.provoked) continue;
      if (e !== src && Math.hypot(e.body.x - src.body.x, e.body.z - src.body.z) > 45) continue;
      e.provoked = true;
      e.awareness = 1;
      e.lastKnown.set(this.host.player.x, this.host.player.y, this.host.player.z);
      this.setState(e, 'combat');
    }
    this.host.onProvoked?.(src);
  }

  /** Highest awareness of any enemy (HUD stealth indicator). */
  get detection(): { level: number; combat: boolean } {
    let level = 0,
      combat = false;
    for (const e of this.list) {
      if (!e.alive) continue;
      if (e.state === 'combat' && e.sees) combat = true;
      level = Math.max(level, e.state === 'combat' ? 1 : e.awareness);
    }
    return { level, combat };
  }

  update(dt: number): void {
    for (const e of this.list) {
      if (e.alive) this.think(e, dt);
      this.animate(e, dt);
    }
  }

  // ------------------------------------------------------------------ AI
  private canSee(e: Enemy): boolean {
    const p = this.tgt(e);
    if (p.dead) return false;
    const eye = tmpV.set(e.body.x, e.def.flies ? e.body.y : e.body.y + e.def.height * 0.85, e.body.z);
    const dx = p.x - eye.x,
      dy = p.eyeY - eye.y,
      dz = p.z - eye.z;
    const dist = Math.hypot(dx, dy, dz);
    // Water hides you from land-bound eyes.
    let vis = p.visibility;
    const pUnder = p.eyeY < this.host.waterLevel - 0.2;
    const eUnder = eye.y < this.host.waterLevel;
    if (pUnder !== eUnder && !e.def.swims) vis *= 0.25;
    if (dist > e.def.sight * e.sightMul * vis) return false;
    if (dist > 2.5) {
      const ang = Math.abs(wrapAngle(Math.atan2(dx, dz) - e.yaw));
      const fov = e.state === 'combat' || e.state === 'search' ? Math.PI * 1.6 : e.def.fov;
      if (ang > fov / 2) return false;
    }
    const hit = this.host.world.raycast(eye.x, eye.y, eye.z, dx / dist, dy / dist, dz / dist, dist);
    return !hit || hit.dist > dist - 0.4;
  }

  /** Stun an enemy (EMP): machines drop out of the fight for a moment. */
  stun(e: Enemy, seconds: number): void {
    if (!e.alive) return;
    e.stunT = Math.max(e.stunT, seconds);
    e.awareness = 1;
  }

  private think(e: Enemy, dt: number): void {
    const p = this.tgt(e);
    if (e.stunT > 0) {
      e.stunT -= dt;
      e.body.vx *= 0.9;
      e.body.vz *= 0.9;
      if (Math.random() < dt * 6) this.host.effects.sparks(e.center.clone(), tmpV2.set(0, 1, 0));
      if (e.stunT <= 0 && e.state !== 'combat') this.setState(e, 'combat');
      return;
    }
    e.stateT += dt;
    e.attackCd -= dt;
    e.thinkT -= dt;
    // Neutral faction members go about their business.
    if (!e.provoked && this.host.isHostile && !this.host.isHostile(e)) {
      e.awareness = 0;
      e.target = null;
      e.windup = 0;
      if (e.state !== 'idle') this.setState(e, 'idle');
      this.behave(e, dt);
      return;
    }
    if (e.thinkT <= 0) {
      e.thinkT = 0.15;
      e.target = this.pickTarget(e);
      e.sees = this.canSee(e);
      const dist = Math.hypot(p.x - e.body.x, p.z - e.body.z);
      if (e.sees) {
        e.lastKnown.set(p.x, p.y, p.z);
        e.lostT = 0;
        const rate = (1.6 - dist / e.def.sight) * p.visibility * (e.state === 'alert' || e.state === 'search' ? 2.2 : 1.1);
        e.awareness = Math.min(1, e.awareness + Math.max(0.15, rate) * 0.15);
        if (e.state === 'ambush' && dist < 9) e.awareness = 1;
        if (e.awareness >= 1 && e.state !== 'flee') this.setState(e, 'combat');
        else if (e.awareness > 0.35 && (e.state === 'idle' || e.state === 'ambush')) this.setState(e, 'alert');
      } else {
        if (e.state === 'idle' || e.state === 'alert' || e.state === 'ambush') e.awareness = Math.max(0, e.awareness - 0.15 * 0.25);
        if (e.state === 'combat') {
          e.lostT += 0.15;
          if (e.lostT > 5 && !e.aggressive) this.setState(e, 'search');
          if (e.aggressive) e.lastKnown.set(p.x, p.y, p.z);
        }
        if (e.state === 'alert' && e.awareness <= 0.01 && e.stateT > 4) this.setState(e, 'idle');
        if (e.state === 'search' && e.stateT > 12) {
          e.awareness = 0.2;
          this.setState(e, 'idle');
        }
      }
      if (p.dead && e.state === 'combat') this.setState(e, 'idle');
    }
    this.behave(e, dt);
  }

  private behave(e: Enemy, dt: number): void {
    switch (e.def.ai) {
      case 'drone':
        this.droneBehaviour(e, dt);
        break;
      case 'ranged':
        this.rangedBehaviour(e, dt);
        break;
      case 'bomber':
        this.rangedBehaviour(e, dt, 16);
        this.tryLob(e, dt);
        break;
      case 'boss':
        this.rangedBehaviour(e, dt, 9);
        this.tryLob(e, dt);
        break;
      case 'boat':
        this.boatBehaviour(e, dt);
        break;
      case 'serpent':
      case 'swarm':
        this.serpentBehaviour(e, dt);
        break;
      case 'kamikaze':
        this.kamikazeBehaviour(e, dt);
        break;
      case 'turret':
        this.turretBehaviour(e, dt);
        break;
      case 'aquabot':
        this.aquabotBehaviour(e, dt);
        break;
      case 'mech':
        this.mechBehaviour(e, dt);
        break;
      default:
        this.meleeBehaviour(e, dt);
    }
  }

  /** The player, or a companion clearly closer than the player. */
  private tgt(e: Enemy): PlayerTarget {
    return e.target ?? this.host.player;
  }

  private pickTarget(e: Enemy): AllyTarget | null {
    const allies = this.host.allies?.();
    if (!allies?.length) return null;
    const p = this.host.player;
    const pd = p.dead ? Infinity : Math.hypot(p.x - e.body.x, p.z - e.body.z);
    let best: AllyTarget | null = null,
      bd = Math.min(20, pd * 0.7);
    for (const a of allies) {
      if (a.dead) continue;
      const d = Math.hypot(a.x - e.body.x, a.z - e.body.z);
      if (d < bd) {
        bd = d;
        best = a;
      }
    }
    return best;
  }

  /** Damage whoever this enemy is fighting. */
  private hit(e: Enemy, dmg: number, type: EnemyDef['attack']['type'], from: THREE.Vector3, toxin?: number): void {
    if (e.target) this.host.hitAlly?.(e.target.id, dmg, type, from);
    else this.host.hitPlayer(dmg, type, from, toxin);
  }

  /** Steer toward a target point at a given speed (ground / swim), with simple unsticking. */
  private walk(e: Enemy, tx: number, tz: number, speed: number, dt: number, ty?: number): void {
    const b = e.body;
    const dx = tx - b.x,
      dz = tz - b.z;
    const d = Math.hypot(dx, dz);
    const wl = this.host.waterLevel;
    const swimming = e.def.swims && wl - b.y > e.def.height * 0.8;
    let vx = 0,
      vz = 0;
    if (d > 0.3) {
      vx = (dx / d) * speed;
      vz = (dz / d) * speed;
      e.yaw = dampAngle(e.yaw, Math.atan2(dx, dz), 8, dt);
    }
    b.vx = damp(b.vx, vx, 8, dt);
    b.vz = damp(b.vz, vz, 8, dt);
    const px = b.x,
      pz = b.z;
    if (swimming && ty !== undefined) {
      // Hunting swimmers rise/dive toward their target's depth.
      const wantY = Math.min(ty, wl - e.def.height * 0.5);
      b.vy = damp(b.vy, clamp((wantY - b.y) * 2, -3, 3), 4, dt);
    } else if (swimming) b.vy = damp(b.vy, -1.5, 2, dt); // otherwise they sink back to the bottom
    else b.vy -= 19 * dt;
    moveCharacter(this.host.world, b, dt, 0.5, groundY(b.x, b.z));
    // Stuck against a wall? Pick a sidestep.
    const moved = Math.hypot(b.x - px, b.z - pz);
    if (d > 1 && moved < speed * dt * 0.2) {
      e.strafe = -e.strafe;
      b.vx += -vz * 0.8 * e.strafe;
      b.vz += vx * 0.8 * e.strafe;
      if (b.grounded && !swimming && Math.random() < 0.05) b.vy = 5.5; // hop small obstacles
    }
  }

  private meleeBehaviour(e: Enemy, dt: number): void {
    const p = this.tgt(e);
    const b = e.body;
    const dist = Math.hypot(p.x - b.x, p.z - b.z);
    const sp = e.def.speed * e.speedMul;
    if (e.state === 'ambush') {
      b.vx = b.vz = 0;
      b.vy -= 19 * dt;
      moveCharacter(this.host.world, b, dt, 0.4, groundY(b.x, b.z));
      return;
    }
    if (e.state === 'combat') {
      if (e.windup > 0) {
        e.windup -= dt;
        if (e.windup <= 0) {
          const dy = Math.abs(p.y - b.y);
          if (dist < e.def.attack.range + 0.6 && dy < 1.8 && !p.dead) {
            const a = e.def.attack;
            this.hit(e, a.damage * e.attackMul, a.type, e.center.clone(), a.toxin);
          }
          e.attackCd = 1 / e.def.attack.rate;
        }
        this.walk(e, b.x, b.z, 0, dt);
        return;
      }
      if (dist < e.def.attack.range && e.attackCd <= 0 && Math.abs(p.y - b.y) < 1.8) {
        e.windup = e.def.attack.windup ?? 0.35;
        sfx.crabClick(e.center);
        return;
      }
      this.walk(e, e.lastKnown.x, e.lastKnown.z, sp * (dist > 6 ? 1.2 : 1), dt, p.y);
    } else if (e.state === 'flee') {
      const dx = b.x - p.x,
        dz = b.z - p.z,
        d = Math.hypot(dx, dz) || 1;
      this.walk(e, b.x + (dx / d) * 5, b.z + (dz / d) * 5, sp * 1.1, dt);
      if (e.stateT > 4) this.setState(e, 'combat');
    } else if (e.state === 'alert' || e.state === 'search') {
      this.walk(e, e.lastKnown.x, e.lastKnown.z, sp * 0.5, dt);
    } else this.wander(e, dt, sp * 0.3);
  }

  private rangedBehaviour(e: Enemy, dt: number, pref = 12): void {
    const p = this.tgt(e);
    const b = e.body;
    const dx = p.x - b.x,
      dz = p.z - b.z;
    const dist = Math.hypot(dx, dz);
    const sp = e.def.speed * e.speedMul;
    if (e.state === 'combat') {
      // Keep preferred range, strafe; leash to home unless aggressive.
      let tx = b.x,
        tz = b.z;
      const nx = dx / (dist || 1),
        nz = dz / (dist || 1);
      if (dist > pref + 6) {
        tx += nx * 3;
        tz += nz * 3;
      } else if (dist < pref - 5) {
        tx -= nx * 3;
        tz -= nz * 3;
      }
      if (e.stateT % 3 < dt) e.strafe = Math.random() < 0.5 ? -1 : 1;
      tx += -nz * e.strafe * 2.5;
      tz += nx * e.strafe * 2.5;
      const leash = Math.hypot(tx - e.home.x, tz - e.home.z);
      if (leash > 14 && !e.aggressive) {
        tx = e.home.x;
        tz = e.home.z;
      }
      this.walk(e, tx, tz, sp * 0.7, dt);
      if (e.sees) e.yaw = dampAngle(e.yaw, Math.atan2(dx, dz), 10, dt);
      // Fire in short bursts
      if (e.sees && e.attackCd <= 0 && dist < e.def.attack.range) {
        if (e.burst <= 0) e.burst = 1 + Math.floor(Math.random() * 3);
        this.rangedShot(e, dist);
        e.burst--;
        e.attackCd = e.burst > 0 ? 0.22 : 1 / e.def.attack.rate + Math.random() * 0.8;
      }
    } else if (e.state === 'flee') {
      this.walk(e, b.x - dx, b.z - dz, sp, dt);
      if (e.stateT > 3.5) this.setState(e, 'combat');
    } else if (e.state === 'alert' || e.state === 'search') {
      this.walk(e, e.lastKnown.x, e.lastKnown.z, sp * 0.45, dt);
    } else this.wander(e, dt, sp * 0.35);
  }

  private rangedShot(e: Enemy, dist: number): void {
    const p = this.tgt(e);
    const muzzle = new THREE.Vector3();
    (e.model.pivots.muzzle ?? e.model.root).getWorldPosition(muzzle);
    const a = e.def.attack;
    const hitChance = clamp(0.62 - dist * 0.009 - (1 - Math.min(1, p.visibility)) * 0.2, 0.12, 0.85);
    const target = new THREE.Vector3(p.x, p.eyeY - 0.35, p.z);
    sfx.shot(a.sound ?? 'pistol', muzzle, 0.8);
    if (Math.random() < hitChance) {
      this.hit(e, a.damage * e.attackMul, a.type, muzzle);
      this.host.tracer(muzzle, target, a.tracer);
    } else {
      const miss = target.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.4, (Math.random() - 0.3) * 1.6, (Math.random() - 0.5) * 2.4));
      const dir = miss.sub(muzzle).normalize();
      const hit = this.host.world.raycast(muzzle.x, muzzle.y, muzzle.z, dir.x, dir.y, dir.z, 80);
      const end = muzzle.clone().addScaledVector(dir, hit ? hit.dist : 60);
      this.host.tracer(muzzle, end, a.tracer);
      if (hit) this.host.effects.sparks(end, new THREE.Vector3(hit.nx, hit.ny, hit.nz));
    }
  }

  private droneBehaviour(e: Enemy, dt: number): void {
    const p = this.tgt(e);
    const b = e.body;
    const floor = Math.max(groundY(b.x, b.z), this.host.waterLevel);
    let tx = e.home.x,
      tz = e.home.z,
      ty = e.home.y + e.hover;
    if (e.state === 'combat' || e.state === 'search' || e.state === 'alert') {
      // orbit around the last known position
      const ang = e.animT * 0.5 + e.id.length;
      const r = e.state === 'combat' ? 11 : 6;
      tx = e.lastKnown.x + Math.cos(ang) * r;
      tz = e.lastKnown.z + Math.sin(ang) * r;
      ty = Math.max(e.lastKnown.y + 4.5, floor + 3);
      const dx = p.x - b.x,
        dz = p.z - b.z;
      if (e.sees) e.yaw = dampAngle(e.yaw, Math.atan2(dx, dz), 6, dt);
      if (e.state === 'combat' && e.sees && e.attackCd <= 0) {
        const storm = this.host.storm ?? 0;
        // Saltstorm: salt on the optics – sometimes they lock onto the wrong heat signature.
        if (storm > 0.5 && Math.random() < (storm - 0.4) * 0.45) {
          const other = this.list.find((o) => o !== e && o.alive && Math.hypot(o.body.x - b.x, o.body.z - b.z) < 30);
          if (other) {
            const from = e.center.clone();
            const to = other.center.clone();
            this.host.tracer(from, to);
            sfx.shot('energy', from, 0.6);
            this.damage(other, e.def.attack.damage * e.attackMul, from, to, 'torso', 1, false);
            e.attackCd = 1 / e.def.attack.rate + Math.random() * 0.5;
            return;
          }
        }
        const from = e.center.clone();
        const to = new THREE.Vector3(p.x, p.eyeY - 0.4, p.z);
        const dir = to.sub(from).normalize();
        const sp = (e.def.attack.spread ?? 0.03) * (1 + storm * 3);
        dir.x += (Math.random() - 0.5) * sp * 2;
        dir.y += (Math.random() - 0.5) * sp * 2;
        dir.z += (Math.random() - 0.5) * sp * 2;
        this.host.fireBolt(from, dir.normalize(), 24, e.def.attack.damage * e.attackMul, e.def.attack.type);
        sfx.shot('energy', from, 0.6);
        e.attackCd = 1 / e.def.attack.rate + Math.random() * 0.5;
      }
    } else {
      const a = e.animT * 0.25 + e.id.length;
      tx += Math.cos(a) * 8;
      tz += Math.sin(a) * 8;
      if (e.state === 'idle' && Math.hypot(p.x - b.x, p.z - b.z) < 30) e.yaw += dt * 0.4;
      else e.yaw = dampAngle(e.yaw, Math.atan2(tx - b.x, tz - b.z), 2, dt);
    }
    ty = Math.max(ty, floor + 2);
    const sp = e.def.speed * e.speedMul;
    const dx = tx - b.x,
      dy = ty - b.y,
      dz = tz - b.z;
    const d = Math.hypot(dx, dy, dz) || 1;
    const s = Math.min(sp, d * 1.5);
    b.vx = damp(b.vx, (dx / d) * s, 3, dt);
    b.vy = damp(b.vy, (dy / d) * s, 3, dt);
    b.vz = damp(b.vz, (dz / d) * s, 3, dt);
    // avoid walls: probe ahead, climb if blocked
    const hv = Math.hypot(b.vx, b.vz);
    if (hv > 0.5) {
      const hit = this.host.world.raycast(b.x, b.y, b.z, b.vx / hv, 0, b.vz / hv, 3);
      if (hit) {
        b.vy = Math.max(b.vy, 3);
        b.vx *= 0.5;
        b.vz *= 0.5;
      }
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
  }

  /**
   * Raider skiffs: circle the target at gun range on the surface, firing from
   * the mounted gun. They steer away from shallows and walls.
   */
  private boatBehaviour(e: Enemy, dt: number): void {
    const p = this.tgt(e);
    const b = e.body;
    const wl = this.host.waterLevel;
    let tx = e.home.x,
      tz = e.home.z,
      sp = e.def.speed * 0.35;
    const dx = p.x - b.x,
      dz = p.z - b.z;
    const dist = Math.hypot(dx, dz);
    if (e.state === 'combat' || e.state === 'search' || e.state === 'alert') {
      const r = e.state === 'combat' ? 20 : 10;
      const ang = Math.atan2(b.z - e.lastKnown.z, b.x - e.lastKnown.x) + e.strafe * 0.6;
      tx = e.lastKnown.x + Math.cos(ang) * r;
      tz = e.lastKnown.z + Math.sin(ang) * r;
      sp = e.def.speed * (e.state === 'combat' ? 1 : 0.6);
      if (e.state === 'combat' && e.sees && e.attackCd <= 0 && dist < e.def.attack.range) {
        if (e.burst <= 0) e.burst = 3 + Math.floor(Math.random() * 3);
        this.rangedShot(e, dist);
        e.burst--;
        e.attackCd = e.burst > 0 ? 0.18 : 1 / e.def.attack.rate + Math.random() * 1.2;
      }
    } else if (e.state === 'flee') {
      tx = b.x - dx;
      tz = b.z - dz;
      sp = e.def.speed;
      if (e.stateT > 6) this.setState(e, 'combat');
    } else {
      const a = e.animT * 0.08 + e.id.length;
      tx += Math.cos(a) * 25;
      tz += Math.sin(a) * 25;
    }
    // Steer: turn toward the target, slower turning at speed.
    const want = Math.atan2(tx - b.x, tz - b.z);
    e.yaw = dampAngle(e.yaw, want, 1.6, dt);
    const fx = Math.sin(e.yaw),
      fz = Math.cos(e.yaw);
    const speed = Math.hypot(b.vx, b.vz);
    let target = Math.hypot(tx - b.x, tz - b.z) > 3 ? sp : 0;
    // Look ahead for shallows and walls; reverse the orbit direction when blocked.
    const ahead = 3 + speed * 0.6;
    const ax = b.x + fx * ahead,
      az = b.z + fz * ahead;
    const shallow = groundY(ax, az) > wl - 1.2;
    const wall = this.host.world.raycast(b.x, wl + 0.4, b.z, fx, 0, fz, ahead);
    if (shallow || wall) {
      target = Math.min(target, 1.5);
      e.strafe = -e.strafe;
      e.yaw += dt * 2.5 * e.strafe;
    }
    const v = damp(speed, target, 1.2, dt);
    b.vx = fx * v;
    b.vz = fz * v;
    const nx = b.x + b.vx * dt,
      nz = b.z + b.vz * dt;
    if (groundY(nx, nz) < wl - 0.8) {
      b.x = nx;
      b.z = nz;
    } else {
      b.vx = b.vz = 0;
    }
    b.y = wl - 0.3;
    // The gun tracks the target.
    const gun = e.model.pivots.gun;
    if (gun) gun.rotation.y = dampAngle(gun.rotation.y, wrapAngle(Math.atan2(dx, dz) - e.yaw), 6, dt);
  }

  /**
   * Kelp serpents hunt below the surface, then lunge: they bite swimmers and
   * ram boats (the host decides what a hit on a driving player means).
   */
  private serpentBehaviour(e: Enemy, dt: number): void {
    const p = this.tgt(e);
    const b = e.body;
    const wl = this.host.waterLevel;
    const floor = groundY(b.x, b.z);
    let tx = e.home.x,
      ty = Math.max(floor + 1, wl - 3),
      tz = e.home.z,
      sp = e.def.speed * 0.4;
    const dx = p.x - b.x,
      dz = p.z - b.z;
    const dist = Math.hypot(dx, dz, p.y - b.y);
    if (e.state === 'combat') {
      if (e.windup > 0) {
        e.windup -= dt;
        sp = e.def.speed * 1.6;
        tx = p.x;
        tz = p.z;
        ty = p.y + 0.3;
        if (dist < e.def.attack.range + 0.8 && !p.dead) {
          const a = e.def.attack;
          this.hit(e, a.damage * e.attackMul, a.type, e.center.clone(), a.toxin);
          e.windup = 0;
          e.attackCd = 1 / a.rate;
          e.strafe = -e.strafe;
          this.host.effects.splash(new THREE.Vector3(b.x, wl, b.z), 1.2);
        }
      } else if (e.attackCd <= 0 && dist < Math.max(14, e.def.attack.range * 3)) {
        e.windup = e.def.attack.windup ?? 1.6;
        sfx.crabClick(e.center);
      } else {
        // Circle at a distance, under water.
        const ang = Math.atan2(b.z - p.z, b.x - p.x) + e.strafe * 0.9;
        const orbit = Math.max(9, e.def.radius * 5);
        tx = p.x + Math.cos(ang) * orbit;
        tz = p.z + Math.sin(ang) * orbit;
        ty = Math.min(p.y - 1.5, wl - 1.5);
        sp = e.def.speed;
      }
    } else if (e.state === 'alert' || e.state === 'search') {
      tx = e.lastKnown.x;
      tz = e.lastKnown.z;
      sp = e.def.speed * 0.6;
    } else {
      const a = e.animT * 0.2 + e.id.length;
      tx += Math.cos(a) * 10;
      tz += Math.sin(a) * 10;
    }
    ty = clamp(ty, floor + 0.5, wl - 0.2);
    const ddx = tx - b.x,
      ddy = ty - b.y,
      ddz = tz - b.z;
    const d = Math.hypot(ddx, ddy, ddz) || 1;
    const s = Math.min(sp, d * 2);
    b.vx = damp(b.vx, (ddx / d) * s, 2.5, dt);
    b.vy = damp(b.vy, (ddy / d) * s, 2.5, dt);
    b.vz = damp(b.vz, (ddz / d) * s, 2.5, dt);
    if (Math.hypot(b.vx, b.vz) > 0.3) e.yaw = dampAngle(e.yaw, Math.atan2(b.vx, b.vz), 4, dt);
    const nx = b.x + b.vx * dt,
      nz = b.z + b.vz * dt;
    if (groundY(nx, nz) < wl - 0.6 && !this.host.world.raycast(b.x, b.y, b.z, b.vx, 0, b.vz, Math.hypot(b.vx, b.vz) * dt + 0.6)) {
      b.x = nx;
      b.z = nz;
    } else e.strafe = -e.strafe;
    b.y = clamp(b.y + b.vy * dt, groundY(b.x, b.z) + 0.3, wl - 0.1);
  }

  /** Throw an explosive at the player now and then (bombers, the Captain, the mech's rocket pod). */
  private tryLob(e: Enemy, dt: number): void {
    const l = e.def.lob;
    if (!l || !this.host.lob || e.state !== 'combat') return;
    e.lobCd -= dt;
    if (e.lobCd > 0 || !e.sees) return;
    const p = this.tgt(e);
    const dist = Math.hypot(p.x - e.body.x, p.z - e.body.z);
    if (dist < 5 || dist > 34) return;
    e.lobCd = l.every * (0.8 + Math.random() * 0.4);
    const from = new THREE.Vector3();
    (e.model.pivots.pod_muzzle ?? e.model.pivots.muzzle ?? e.model.root).getWorldPosition(from);
    from.y += 0.3;
    const scatter = 0.6 + dist * 0.06;
    const to = new THREE.Vector3(p.x + (Math.random() - 0.5) * scatter * 2, p.y, p.z + (Math.random() - 0.5) * scatter * 2);
    this.host.lob(from, to, { damage: l.damage * e.attackMul, type: l.type ?? 'ballistic', radius: l.radius, fuse: 0, effect: l.toxin ? 'toxin' : 'frag' });
    sfx.shot(e.def.ai === 'mech' ? 'heavy' : 'melee', from, 0.7);
  }

  /** Swim toward a point in 3D, staying between the bottom and the surface. */
  private swimTo(e: Enemy, tx: number, ty: number, tz: number, sp: number, dt: number, lambda = 2.5): void {
    const b = e.body;
    const wl = this.host.waterLevel;
    ty = clamp(ty, groundY(b.x, b.z) + 0.5, wl - 0.2);
    const ddx = tx - b.x,
      ddy = ty - b.y,
      ddz = tz - b.z;
    const d = Math.hypot(ddx, ddy, ddz) || 1;
    const s = Math.min(sp, d * 2);
    b.vx = damp(b.vx, (ddx / d) * s, lambda, dt);
    b.vy = damp(b.vy, (ddy / d) * s, lambda, dt);
    b.vz = damp(b.vz, (ddz / d) * s, lambda, dt);
    const nx = b.x + b.vx * dt,
      nz = b.z + b.vz * dt;
    if (groundY(nx, nz) < wl - 0.6 && !this.host.world.raycast(b.x, b.y, b.z, b.vx, 0, b.vz, Math.hypot(b.vx, b.vz) * dt + e.def.radius)) {
      b.x = nx;
      b.z = nz;
    } else e.strafe = -e.strafe;
    b.y = clamp(b.y + b.vy * dt, groundY(b.x, b.z) + 0.3, wl - 0.1);
  }

  /** Kamikaze drones patrol like scouts, then dive straight at you and blow up. */
  private kamikazeBehaviour(e: Enemy, dt: number): void {
    if (e.state !== 'combat') {
      this.droneBehaviour(e, dt);
      return;
    }
    const p = this.tgt(e);
    const b = e.body;
    const dx = p.x - b.x,
      dy = p.eyeY - 0.6 - b.y,
      dz = p.z - b.z;
    const d = Math.hypot(dx, dy, dz) || 1;
    const sp = e.def.speed * e.speedMul;
    // Climb a little while far away so it doesn't plough into walls.
    const climb = d > 12 ? 2.5 : 0;
    b.vx = damp(b.vx, (dx / d) * sp, 3, dt);
    b.vy = damp(b.vy, (dy / d) * sp + climb, 3, dt);
    b.vz = damp(b.vz, (dz / d) * sp, 3, dt);
    e.yaw = dampAngle(e.yaw, Math.atan2(dx, dz), 8, dt);
    const v = Math.hypot(b.vx, b.vy, b.vz) || 1;
    const wall = this.host.world.raycast(b.x, b.y, b.z, b.vx / v, b.vy / v, b.vz / v, v * dt + 0.3);
    if (d < e.def.attack.range || (wall && d < 10) || p.dead) {
      this.detonate(e);
      return;
    }
    if (wall) b.vy = Math.max(b.vy, 4);
    b.x += b.vx * dt;
    b.y = Math.max(b.y + b.vy * dt, Math.max(groundY(b.x, b.z), this.host.waterLevel) + 0.6);
    b.z += b.vz * dt;
  }

  /** Self-destruct: the host turns the death into the def's `burst`. */
  private detonate(e: Enemy): void {
    const c = e.center.clone();
    this.damage(e, e.hp + 1, c, c, undefined, 1, false);
  }

  /** Sentry turrets: bolted down, sweep, and fire long bursts. */
  private turretBehaviour(e: Enemy, dt: number): void {
    const p = this.tgt(e);
    const b = e.body;
    b.vx = b.vz = 0;
    b.vy -= 19 * dt;
    moveCharacter(this.host.world, b, dt, 0, groundY(b.x, b.z));
    const dx = p.x - b.x,
      dz = p.z - b.z;
    const dist = Math.hypot(dx, dz);
    if (e.state === 'combat' || e.state === 'alert' || e.state === 'search') {
      const tx = e.sees ? p.x : e.lastKnown.x,
        tz = e.sees ? p.z : e.lastKnown.z;
      e.yaw = dampAngle(e.yaw, Math.atan2(tx - b.x, tz - b.z), 5, dt);
      const facing = Math.abs(wrapAngle(Math.atan2(dx, dz) - e.yaw)) < 0.25;
      if (e.state === 'combat' && e.sees && facing && e.attackCd <= 0 && dist < e.def.attack.range) {
        if (e.burst <= 0) e.burst = 4 + Math.floor(Math.random() * 4);
        this.rangedShot(e, dist);
        e.burst--;
        e.attackCd = e.burst > 0 ? 0.12 : 1 / e.def.attack.rate + 0.6 + Math.random() * 0.6;
      }
    } else e.yaw += Math.sin(e.animT * 0.4) * dt * 0.8;
  }

  /** Water robots: Consortium maintenance units that circle swimmers and zap them. */
  private aquabotBehaviour(e: Enemy, dt: number): void {
    const p = this.tgt(e);
    const b = e.body;
    const wl = this.host.waterLevel;
    const floor = groundY(b.x, b.z);
    const dx = p.x - b.x,
      dz = p.z - b.z;
    const dist = Math.hypot(dx, dz);
    let tx = e.home.x + Math.cos(e.animT * 0.15 + e.id.length) * 7,
      tz = e.home.z + Math.sin(e.animT * 0.15 + e.id.length) * 7,
      ty = Math.max(floor + 1.5, wl - 5),
      sp = e.def.speed * 0.45;
    if (e.state === 'combat') {
      const ang = Math.atan2(b.z - p.z, b.x - p.x) + e.strafe * 0.7;
      tx = p.x + Math.cos(ang) * 8;
      tz = p.z + Math.sin(ang) * 8;
      // Shadow a swimmer at depth; rise to just under the surface to shoot at a boat or a roof.
      ty = p.inWater ? p.y + 0.4 : wl - 0.7;
      sp = e.def.speed * e.speedMul;
      if (e.stateT % 4 < dt) e.strafe = -e.strafe;
      if (e.sees && e.attackCd <= 0 && dist < e.def.attack.range) {
        this.rangedShot(e, dist);
        e.attackCd = 1 / e.def.attack.rate + Math.random() * 0.6;
      }
    } else if (e.state === 'alert' || e.state === 'search') {
      tx = e.lastKnown.x;
      tz = e.lastKnown.z;
      sp = e.def.speed * 0.6;
    } else if (e.state === 'flee') {
      tx = b.x - dx;
      tz = b.z - dz;
      sp = e.def.speed;
    }
    this.swimTo(e, tx, ty, tz, sp, dt, 2);
    const look = e.state === 'combat' && e.sees ? Math.atan2(dx, dz) : Math.atan2(b.vx, b.vz);
    if (e.state === 'combat' || Math.hypot(b.vx, b.vz) > 0.3) e.yaw = dampAngle(e.yaw, look, 4, dt);
  }

  /**
   * The Consortium mech: walks you down at medium range, fires long energy
   * bursts, mortars rockets over cover and stomps anything that gets close.
   */
  private mechBehaviour(e: Enemy, dt: number): void {
    const p = this.tgt(e);
    const b = e.body;
    const dx = p.x - b.x,
      dz = p.z - b.z;
    const dist = Math.hypot(dx, dz);
    const sp = e.def.speed * e.speedMul;
    e.specialCd -= dt;
    if (e.state !== 'combat') {
      if (e.state === 'alert' || e.state === 'search') this.walk(e, e.lastKnown.x, e.lastKnown.z, sp * 0.6, dt);
      else this.wander(e, dt, sp * 0.3);
      return;
    }
    if (e.windup > 0) {
      // Stomp.
      e.windup -= dt;
      this.walk(e, b.x, b.z, 0, dt);
      if (e.windup <= 0) {
        const foot = new THREE.Vector3(b.x + Math.sin(e.yaw) * 1.5, b.y + 0.2, b.z + Math.cos(e.yaw) * 1.5);
        this.host.effects.smoke(foot);
        if (b.y < this.host.waterLevel + 0.5) this.host.effects.splash(new THREE.Vector3(b.x, this.host.waterLevel, b.z), 3);
        this.host.shake?.(0.6);
        sfx.explosion(foot, false);
        if (dist < 6 && Math.abs(p.y - b.y) < 2.5 && !p.dead) this.hit(e, 32 * e.attackMul, 'ballistic', foot);
      }
      return;
    }
    if (dist < 5 && e.specialCd <= 0) {
      e.windup = 0.9;
      e.specialCd = 4;
      return;
    }
    const pref = 16;
    const nx = dx / (dist || 1),
      nz = dz / (dist || 1);
    let tx = b.x,
      tz = b.z;
    if (dist > pref + 4) {
      tx += nx * 3;
      tz += nz * 3;
    } else if (dist < pref - 6) {
      tx -= nx * 2;
      tz -= nz * 2;
    }
    this.walk(e, tx, tz, sp, dt);
    e.yaw = dampAngle(e.yaw, Math.atan2(dx, dz), 2.5, dt);
    if (e.sees && e.attackCd <= 0 && dist < e.def.attack.range) {
      if (e.burst <= 0) e.burst = 5 + Math.floor(Math.random() * 4);
      this.rangedShot(e, dist);
      e.burst--;
      e.attackCd = e.burst > 0 ? 0.1 : 1.6 + Math.random();
    }
    this.tryLob(e, dt);
  }

  private wander(e: Enemy, dt: number, speed: number): void {
    e.wanderT -= dt;
    if (e.wanderT <= 0) {
      e.wanderT = 3 + this.rng.next() * 5;
      if (this.rng.chance(0.5)) e.wanderTo.set(e.home.x + this.rng.range(-5, 5), e.home.y, e.home.z + this.rng.range(-5, 5));
      else e.wanderTo.set(e.body.x, e.body.y, e.body.z);
    }
    this.walk(e, e.wanderTo.x, e.wanderTo.z, speed, dt);
  }

  // ------------------------------------------------------------------ animation
  private animate(e: Enemy, dt: number): void {
    const m = e.model;
    const b = e.body;
    e.animT += dt;
    m.root.position.set(b.x, b.y - (e.def.flies ? e.def.height / 2 : 0), b.z);
    const speed = Math.hypot(b.vx, b.vz);
    if (!e.alive) {
      e.deadT += dt;
      const t = Math.min(1, e.deadT / 0.6);
      if (e.def.ai === 'boat') {
        // Sink, listing to one side.
        const floor = Math.max(groundY(b.x, b.z), -50);
        if (b.y > floor) b.y -= dt * 0.6;
        m.root.rotation.set(t * 0.15, e.yaw, t * 0.5);
        if (Math.random() < dt * 4 && e.deadT < 6) this.host.effects.smoke(new THREE.Vector3(b.x, this.host.waterLevel + 1, b.z));
      } else if (e.def.ai === 'serpent' || e.def.ai === 'swarm' || e.def.ai === 'aquabot') {
        b.y = Math.min(this.host.waterLevel - 0.2, b.y + dt * 0.8);
        m.root.rotation.set(0, e.yaw, t * Math.PI);
      } else if (e.def.flies) {
        // fall to the floor/water
        const floor = Math.max(groundY(b.x, b.z), -50);
        if (b.y > floor + 0.2) {
          b.vy -= 15 * dt;
          b.y = Math.max(floor + 0.2, b.y + b.vy * dt);
          if (b.y < this.host.waterLevel && b.y - b.vy * dt >= this.host.waterLevel) this.host.effects.splash(new THREE.Vector3(b.x, this.host.waterLevel, b.z), 1);
        }
        m.root.rotation.set(t * 0.8, e.yaw, t * 0.5);
      } else if (e.def.kind === 'creature') {
        m.root.rotation.set(0, e.yaw, t * Math.PI);
        m.root.position.y += t * 0.7;
      } else {
        b.vy -= 19 * dt;
        moveCharacter(this.host.world, b, dt, 0.3, groundY(b.x, b.z));
        m.root.rotation.set(-t * Math.PI * 0.5, e.yaw, 0);
        m.root.position.y += t * 0.15;
      }
      return;
    }
    m.root.rotation.set(0, e.yaw, 0);
    const P = m.pivots;
    if (P.halo) P.halo.rotation.z += dt * 1.5;
    const ph = e.animT * (2 + speed * 2.2);
    const sw = Math.min(1, speed / 3) * 0.6;
    switch (e.def.model) {
      case 'raider_skiff': {
        const wl = this.host.waterLevel;
        P.body!.rotation.x = -Math.min(0.12, speed * 0.012) + Math.sin(e.animT * 1.3) * 0.03;
        P.body!.rotation.z = Math.sin(e.animT * 0.9 + e.id.length) * 0.05;
        m.root.position.y = wl - 0.3 + Math.sin(e.animT * 1.7) * 0.08;
        break;
      }
      case 'kelp_serpent':
      case 'leviathan': {
        const sp = e.animT * (3 + speed * 0.8);
        for (let i = 0; i < 6; i++) P[`seg${i}`]!.rotation.y = Math.sin(sp - i * 0.9) * 0.35;
        P.head!.rotation.x = clamp(-b.vy * 0.15, -0.5, 0.5);
        P.jaw!.rotation.x = e.windup > 0 ? 0.6 : Math.sin(e.animT * 1.1) * 0.06 + 0.05;
        break;
      }
      case 'scout_drone':
      case 'kamikaze_drone': {
        for (let i = 0; i < 4; i++) P[`rotor${i}`]!.rotation.z += dt * 40;
        P.body!.rotation.x = clamp(b.vz * Math.cos(e.yaw) * 0.04, -0.3, 0.3);
        P.body!.position.y = Math.sin(e.animT * 2) * 0.08;
        const eyeMat = (P.eye as THREE.Mesh).material as THREE.MeshBasicMaterial;
        eyeMat.color.set(e.state === 'combat' ? '#ff3020' : e.state === 'alert' || e.state === 'search' ? '#ffb020' : '#40f0ff');
        if (e.def.ai === 'kamikaze' && e.state === 'combat') P.stripe!.visible = Math.sin(e.animT * 30) > 0;
        break;
      }
      case 'mudcrab': {
        const cp = e.animT * (4 + speed * 3);
        for (let i = 0; i < 6; i++) P[`leg${i}`]!.rotation.y = Math.sin(cp + i * 1.3) * 0.35 * Math.min(1, speed);
        const snap = e.windup > 0 ? 0.6 : Math.sin(e.animT * 1.3) * 0.08;
        P.clawL!.rotation.x = -snap;
        P.clawR!.rotation.x = -snap * (e.windup > 0 ? 1 : -1);
        P.body!.position.y = 0.45 + (e.state === 'ambush' ? -0.55 : Math.abs(Math.sin(cp)) * 0.04);
        break;
      }
      case 'kelp_creeper': {
        P.legL!.rotation.x = Math.sin(ph) * sw;
        P.legR!.rotation.x = -Math.sin(ph) * sw;
        const lash = e.windup > 0 ? -2.2 : Math.sin(e.animT * 1.7) * 0.25 - (e.state === 'combat' ? 0.6 : 0);
        P.armL!.rotation.x = lash;
        P.armR!.rotation.x = e.windup > 0 ? -1.6 : Math.sin(e.animT * 1.7 + 1) * 0.25 - (e.state === 'combat' ? 0.6 : 0);
        // Lies flat as a heap of kelp until it springs.
        P.body!.position.y = e.state === 'ambush' ? 0.15 : 0.7;
        P.body!.rotation.x = e.state === 'ambush' ? 0.6 : 0.15;
        break;
      }
      case 'eel_swarm': {
        P.body!.rotation.y += dt * (e.windup > 0 ? 9 : 2.5);
        for (let i = 0; i < 6; i++) P[`eel${i}`]!.position.y = Math.sin(e.animT * 3 + i) * 0.15;
        P.body!.scale.setScalar(e.windup > 0 ? 0.7 : 1);
        break;
      }
      case 'bloater': {
        P.legL!.rotation.x = Math.sin(ph) * sw;
        P.legR!.rotation.x = -Math.sin(ph) * sw;
        P.sac!.scale.setScalar(1 + Math.sin(e.animT * (e.windup > 0 ? 14 : 2.4)) * (e.windup > 0 ? 0.12 : 0.05));
        P.body!.rotation.z = Math.sin(ph * 0.5) * 0.1;
        break;
      }
      case 'deepneck': {
        for (let i = 0; i < 4; i++) P[`leg${i}`]!.rotation.x = Math.sin(ph * 0.8 + i * Math.PI * 0.5) * sw * 0.7;
        P.neck!.rotation.y = Math.sin(e.animT * 0.7) * 0.25;
        P.neck!.rotation.x = e.windup > 0 ? -0.4 : 0.1;
        P.jaw!.rotation.x = e.windup > 0 ? 0.7 : 0.08 + Math.sin(e.animT) * 0.04;
        break;
      }
      case 'sentry_turret': {
        const eyeMat = (P.eye as THREE.Mesh).material as THREE.MeshBasicMaterial;
        eyeMat.color.set(e.state === 'combat' ? '#ff3020' : e.state === 'alert' || e.state === 'search' ? '#ffb020' : '#40f0ff');
        P.head!.rotation.x = e.state === 'idle' ? Math.sin(e.animT * 0.5) * 0.08 : 0;
        break;
      }
      case 'water_robot': {
        P.prop!.rotation.z += dt * (8 + speed * 6);
        P.body!.rotation.x = clamp(-b.vy * 0.2, -0.4, 0.4);
        const eyeMat = (P.eye as THREE.Mesh).material as THREE.MeshBasicMaterial;
        eyeMat.color.set(e.state === 'combat' ? '#ff3020' : '#40f0ff');
        break;
      }
      case 'consortium_mech': {
        const mp = e.animT * (1.2 + speed * 0.9);
        const msw = Math.min(1, speed / 2) * 0.45;
        P.legL!.rotation.x = Math.sin(mp) * msw;
        P.legR!.rotation.x = -Math.sin(mp) * msw;
        P.torso!.position.y = 2.5 + Math.abs(Math.cos(mp)) * 0.08 * Math.min(1, speed) - (e.windup > 0 ? 0.3 : 0);
        P.torso!.rotation.x = e.windup > 0 ? 0.25 : 0;
        const recoil = e.burst > 0 && e.attackCd > 0.05 ? 0.12 : 0;
        P.gunR!.position.z = -recoil;
        P.gunL!.position.z = -recoil * 0.5;
        break;
      }
      default: {
        // Humanoids.
        P.legL!.rotation.x = Math.sin(ph) * sw;
        P.legR!.rotation.x = -Math.sin(ph) * sw;
        if (e.state === 'combat' && e.windup > 0) {
          P.armR!.rotation.x = -2.4; // overhead swing
          P.armL!.rotation.x = -0.4;
        } else if (e.state === 'combat') {
          P.armR!.rotation.x = -1.4;
          P.armL!.rotation.x = -1.2;
          P.armL!.rotation.z = 0.4;
        } else {
          P.armR!.rotation.x = -Math.sin(ph) * sw * 0.8;
          P.armL!.rotation.x = Math.sin(ph) * sw * 0.8;
          P.armL!.rotation.z = 0;
        }
        P.torso!.rotation.y = e.state === 'combat' ? -0.2 : 0;
      }
    }
    if (e.hitFlash > 0) {
      e.hitFlash -= dt;
      m.root.position.x += (Math.random() - 0.5) * 0.06;
    }
  }

  clear(): void {
    for (const e of [...this.list]) this.remove(e);
  }
}

function dampAngle(cur: number, target: number, lambda: number, dt: number): number {
  return cur + wrapAngle(target - cur) * (1 - Math.exp(-lambda * dt));
}

/** Deterministic legendary roll per spawn id: 4 % at level 5, rising to 10 %. */
export function legendaryChance(id: string, level: number): boolean {
  const chance = Math.min(0.1, 0.04 + Math.max(0, level - 5) * 0.003);
  return (hashString(`legendary:${id}`) % 10000) / 10000 < chance;
}

function buildModel(def: EnemyDef, tint?: string): CharModel {
  const v = Math.floor(Math.random() * 6);
  switch (def.model) {
    case 'mudcrab':
      return mudcrab(tint);
    case 'scout_drone':
      return scoutDrone();
    case 'raider':
      return raider(v);
    case 'raider_skiff':
      return raiderSkiff();
    case 'kelp_serpent':
      return kelpSerpent(tint);
    case 'leviathan':
      return leviathan();
    case 'raider_brute':
      return armedHuman('brute', { variant: v, height: 1.12, weapon: 'club', mask: true });
    case 'raider_bomber':
      return armedHuman('bomber', { variant: v, pack: '#6a4a2a', mask: v % 2 === 0 });
    case 'raider_captain':
      return armedHuman('captain', { variant: 2, height: 1.05, weapon: 'shotgun', helmet: '#1a1a22', pack: '#5a3a2a' });
    case 'tidewatch':
      return armedHuman('tidewatch', { variant: v, helmet: '#4a5a6a' });
    case 'consortium_guard':
      return armedHuman('consortium', { variant: v, helmet: '#e8ecee', mask: true });
    case 'deep_child':
      return armedHuman('deepchild', { variant: v, weapon: 'club', mask: v % 2 === 1 });
    case 'kelp_creeper':
      return kelpCreeper(tint);
    case 'eel_swarm':
      return eelSwarm();
    case 'bloater':
      return bloater(tint);
    case 'deepneck':
      return deepneck(tint);
    case 'kamikaze_drone':
      return kamikazeDrone();
    case 'sentry_turret':
      return sentryTurret();
    case 'water_robot':
      return waterRobot();
    case 'consortium_mech':
      return consortiumMech();
    default:
      return humanoid({ outfit: 'raider' });
  }
}
