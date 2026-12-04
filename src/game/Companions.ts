/**
 * Companions in the world. Each companion is an actor that stands where it
 * was found, waits at home (Takbyn) once recruited, or travels with the
 * player: follows a few steps behind, swims (ORCA-7 dives and flies), rides
 * along on Skärvan, fights the player's enemies, gets knocked down instead of
 * dying, and takes orders (go there / attack that / come back).
 *
 * Relationship rules are in game/affinity.ts (pure); this file only moves
 * bodies around.
 */
import { modEffect } from '../data/companions';
import * as THREE from 'three';
import type { CompanionAction, CompanionDef, DamageType } from '../data/types';
import { COMPANION, COMPANIONS, LOCATION } from '../data';
import type { GameStateData } from '../state/GameState';
import { moveCharacter, type CollisionWorld, type Mover } from './physics';
import type { AllyTarget, Enemy, EnemyManager } from './enemies';
import { humanoid, type CharModel } from '../render/models/characters';
import { orcaDrone } from '../render/models/creatures';
import { NPC } from '../data';
import { groundY } from '../world/City';
import { clamp, damp, wrapAngle } from '../core/math';
import { applyArmor } from './combat';
import { sfx } from '../audio/sfx';
import { hostileTo } from './factions';
import { reactTo, activeCompanion, type Reaction } from './affinity';
import { stat, derive } from './stats';

export interface CompanionHost {
  world: CollisionWorld;
  readonly state: GameStateData;
  readonly enemies: EnemyManager;
  readonly waterLevel: number;
  /** Player feet position, view yaw and a few flags. */
  readonly player: { x: number; y: number; z: number; yaw: number; eyeY: number; crouched: boolean; headUnder: boolean; dead: boolean };
  /** Where a companion sits while the player drives the boat (null when not driving). */
  boatSeat(out: THREE.Vector3): { pos: THREE.Vector3; yaw: number } | null;
  /** Companion attack hit an enemy (armor already applied). */
  hitEnemy(e: Enemy, dmg: number, from: THREE.Vector3, point: THREE.Vector3): void;
  tracer(from: THREE.Vector3, to: THREE.Vector3, color?: string): void;
  /** Heal the player; returns false if they didn't need it. */
  healPlayer(hp: number, toxin: number): boolean;
  playerHpFrac(): number;
  /** The player is in a fight (detected). */
  inCombat(): boolean;
  notify(text: string, kind?: 'info' | 'good' | 'bad'): void;
  /** Talk interaction on the companion's head. */
  addTalk(id: string, anchor: THREE.Object3D): void;
  removeTalk(id: string): void;
  /** Say something short over the companion's head (subtitle). */
  bark(id: string, key: string): void;
}

type Mode = 'follow' | 'wait' | 'goto' | 'idle';

export class CompanionActor {
  readonly body: Mover;
  readonly model: CharModel;
  yaw = 0;
  hp: number;
  mode: Mode = 'idle';
  readonly gotoPos = new THREE.Vector3();
  /** Ordered attack target, or the one picked in a fight. */
  target: Enemy | null = null;
  ordered: Enemy | null = null;
  attackCd = 0;
  healCd = 20;
  downT = 0;
  thinkT = 0;
  stuckT = 0;
  animT = Math.random() * 10;
  holdT = 0;
  swing = 0;
  readonly head = new THREE.Object3D();

  constructor(
    readonly def: CompanionDef,
    pos: THREE.Vector3,
  ) {
    const npc = NPC.get(def.id)!;
    const m = npc.model;
    this.model = def.role === 'drone' ? orcaDrone() : humanoid({ skin: m.skin, hair: m.hair, hairColor: m.hairColor, outfit: m.outfit, height: m.height });
    this.hp = def.health;
    this.body = { x: pos.x, y: pos.y, z: pos.z, vx: 0, vy: 0, vz: 0, radius: 0.35, height: def.role === 'drone' ? 0.6 : 1.75, grounded: false, ground: null };
    this.head.position.set(0, def.role === 'drone' ? 0.3 : 1.45, 0);
    this.model.root.add(this.head);
    if (def.role !== 'drone') {
      // A weapon in hand: wrench for Rost, a rifle or pistol for the others.
      const gun = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.07, def.attack.melee ? 0.55 : def.role === 'stealth' ? 0.85 : 0.35),
        new THREE.MeshLambertMaterial({ color: def.attack.melee ? '#7a7a74' : '#3a3e42' }),
      );
      gun.position.set(0.05, -0.55, def.attack.melee ? -0.1 : 0.15);
      this.model.pivots.armR!.add(gun);
    }
  }

  get downed(): boolean {
    return this.downT > 0;
  }

  get drone(): boolean {
    return this.def.role === 'drone';
  }

  center(out = new THREE.Vector3()): THREE.Vector3 {
    return out.set(this.body.x, this.body.y + (this.drone ? 0 : 1.2), this.body.z);
  }
}

const tmp = new THREE.Vector3();
const tmp2 = new THREE.Vector3();

export class Companions {
  readonly group = new THREE.Group();
  readonly actors = new Map<string, CompanionActor>();
  private syncT = 0;

  constructor(private host: CompanionHost) {}

  /** The travelling companion's actor, if it's in the world. */
  get active(): CompanionActor | null {
    const id = activeCompanion(this.host.state);
    return id ? (this.actors.get(id) ?? null) : null;
  }

  /** Where a companion belongs right now (null: not in the world). */
  private homeOf(id: string): THREE.Vector3 | null {
    const c = this.host.state.companions[id];
    const def = COMPANION.get(id)!;
    if (c?.at) return new THREE.Vector3(...c.at);
    if (c?.recruited) {
      const tb = LOCATION.get('takbyn');
      if (!tb) return null;
      const i = COMPANIONS.indexOf(def);
      return new THREE.Vector3(tb.pos[0] - 6 + i * 3, tb.pos[1] + 0.2, tb.pos[2] + 2);
    }
    const loc = LOCATION.get(def.found.at);
    if (!loc) return null;
    return new THREE.Vector3(loc.pos[0] + def.found.offset[0], loc.pos[1] + def.found.offset[1] + 0.4, loc.pos[2] + def.found.offset[2]);
  }

  /** Spawn/despawn actors to match the save state and the player's position. */
  sync(force = false): void {
    const s = this.host.state;
    const p = this.host.player;
    for (const def of COMPANIONS) {
      const c = s.companions[def.id];
      const travelling = !!c?.active && !c.waiting;
      let a = this.actors.get(def.id);
      const home = travelling ? null : this.homeOf(def.id);
      const near = travelling || (home !== null && Math.hypot(home.x - p.x, home.z - p.z) < 140);
      if (!near) {
        if (a) this.despawn(def.id);
        continue;
      }
      if (!a) {
        const at = home ?? this.behindPlayer(tmp.clone(), 3);
        a = new CompanionActor(def, at);
        this.actors.set(def.id, a);
        this.group.add(a.model.root);
        this.host.addTalk(`npc:${def.id}`, a.head);
      }
      if (travelling && a.mode !== 'goto') a.mode = 'follow';
      else if (!travelling) {
        a.mode = c?.active && c.waiting ? 'wait' : 'idle';
        if (home && (force || Math.hypot(a.body.x - home.x, a.body.z - home.z) > 30)) this.place(a, home);
      }
    }
  }

  private despawn(id: string): void {
    const a = this.actors.get(id);
    if (!a) return;
    a.model.root.removeFromParent();
    this.actors.delete(id);
    this.host.removeTalk(`npc:${id}`);
  }

  private place(a: CompanionActor, p: THREE.Vector3): void {
    a.body.x = p.x;
    a.body.y = p.y;
    a.body.z = p.z;
    a.body.vx = a.body.vy = a.body.vz = 0;
    a.stuckT = 0;
  }

  /** A point behind the player, `d` metres back and a little to the side. */
  private behindPlayer(out: THREE.Vector3, d: number): THREE.Vector3 {
    const p = this.host.player;
    const fx = -Math.sin(p.yaw),
      fz = -Math.cos(p.yaw);
    return out.set(p.x - fx * d + fz * 1.2, p.y + 0.3, p.z - fz * d - fx * 1.2);
  }

  /** Bring the travelling companion to the player (fast travel, interiors, stuck). */
  catchUp(): void {
    const a = this.active;
    if (!a || a.mode === 'wait') return;
    this.place(a, this.behindPlayer(tmp, 2));
    if (a.mode === 'goto') a.mode = 'follow';
  }

  /** Companions as targets for enemies. */
  targets(): AllyTarget[] {
    const out: AllyTarget[] = [];
    for (const a of this.actors.values()) {
      const c = this.host.state.companions[a.def.id];
      if (!c?.active) continue;
      out.push({ id: a.def.id, x: a.body.x, y: a.body.y, z: a.body.z, eyeY: a.body.y + (a.drone ? 0 : 1.6), visibility: 1, inWater: a.body.y < this.host.waterLevel - 0.5, dead: a.downed });
    }
    return out;
  }

  /** An enemy hit a companion. */
  damage(id: string, dmg: number, type: DamageType, from: THREE.Vector3): void {
    const a = this.actors.get(id);
    if (!a || a.downed) return;
    const guard = Math.min(0.8, modEffect(this.host.state.companions[id]?.mods).guard);
    a.hp -= applyArmor(dmg, a.def.armor[type] ?? 0) * (1 - guard);
    // Fight back against whoever is shooting.
    if (!a.target) a.target = this.nearestEnemy(a, from, 6);
    if (a.hp <= 0) {
      a.hp = 0;
      a.downT = 20;
      a.target = null;
      this.host.bark(id, 'down');
      sfx.enemyHurt('human', a.center(tmp));
    }
  }

  /**
   * The travelling companion reacts to something the player did. Shows a
   * short line ("Rost gillade det.") and handles perk unlocks and walk-outs.
   */
  react(action: CompanionAction): Reaction | null {
    const r = reactTo(this.host.state, action);
    if (!r) return null;
    this.feedback(r);
    return r;
  }

  feedback(r: Reaction): void {
    const name = r.id;
    if (r.perk) this.host.bark(name, 'perk');
    else if (r.left) this.host.bark(name, 'leave');
    else this.host.bark(name, r.delta > 0 ? 'like' : 'dislike');
    if (r.left) this.sync(true);
  }

  /**
   * Order (the command key): point at an enemy to attack it, at a spot to go
   * there and hold; press again to call them back.
   */
  command(eye: THREE.Vector3, dir: THREE.Vector3): string | null {
    const a = this.active;
    if (!a || a.downed) return null;
    if (a.mode === 'goto' || a.ordered) {
      a.mode = 'follow';
      a.ordered = null;
      a.target = null;
      return 'follow';
    }
    const foe = this.host.enemies.raycast(eye, dir, 60);
    const wall = this.host.world.raycast(eye.x, eye.y, eye.z, dir.x, dir.y, dir.z, 60);
    if (foe && (!wall || foe.dist < wall.dist)) {
      a.ordered = a.target = foe.enemy;
      return 'attack';
    }
    let dist = wall ? wall.dist : 40;
    // Water surface counts as a target for swimmers.
    if (dir.y < -0.01) dist = Math.min(dist, (this.host.waterLevel - eye.y) / dir.y);
    if (!wall && dist >= 40) return null;
    a.gotoPos.copy(eye).addScaledVector(dir, Math.max(1, dist - 0.4));
    a.mode = 'goto';
    a.holdT = 90;
    return 'goto';
  }

  update(dt: number): void {
    this.syncT -= dt;
    if (this.syncT <= 0) {
      this.syncT = 1;
      this.sync();
    }
    const p = this.host.player;
    for (const a of this.actors.values()) {
      a.animT += dt;
      a.attackCd -= dt;
      a.healCd -= dt;
      if (a.downed) {
        a.downT -= dt;
        if (a.downT <= 0) {
          a.hp = Math.round(a.def.health * 0.4);
          this.host.bark(a.def.id, 'up');
        }
        this.gravity(a, dt);
        this.animate(a, dt, 0);
        continue;
      }
      if (a.mode === 'idle' || a.mode === 'wait') {
        // Stand around; face the player when they come close.
        const d = Math.hypot(p.x - a.body.x, p.z - a.body.z);
        if (d < 6) a.yaw = dampAngle(a.yaw, Math.atan2(p.x - a.body.x, p.z - a.body.z), 3, dt);
        if (a.mode === 'wait') this.fight(a, dt, false);
        this.steer(a, a.body.x, a.body.z, 0, dt);
        this.animate(a, dt, 0);
        continue;
      }
      // Riding the boat.
      const seat = this.host.boatSeat(tmp2);
      if (seat && a.mode === 'follow') {
        this.place(a, seat.pos);
        a.yaw = seat.yaw;
        this.animate(a, dt, 0, true);
        continue;
      }
      // Too far behind (fast travel, interior, stuck): catch up out of sight.
      const dist = Math.hypot(p.x - a.body.x, p.z - a.body.z);
      if (a.mode === 'follow' && (dist > 60 || Math.abs(p.y - a.body.y) > 25 || (a.stuckT > 4 && dist > 6))) this.catchUp();
      if (this.fight(a, dt, true)) {
        this.animate(a, dt, Math.hypot(a.body.vx, a.body.vz));
        continue;
      }
      if (a.mode === 'goto') {
        a.holdT -= dt;
        const gd = Math.hypot(a.gotoPos.x - a.body.x, a.gotoPos.z - a.body.z);
        this.steer(a, a.gotoPos.x, a.gotoPos.z, gd > 0.8 ? a.def.speed : 0, dt, a.gotoPos.y);
        if (a.holdT <= 0) a.mode = 'follow';
      } else {
        const want = this.behindPlayer(tmp, 2.5);
        const wd = Math.hypot(want.x - a.body.x, want.z - a.body.z);
        const speed = wd < 1.5 ? 0 : wd > 8 ? a.def.speed * 1.4 : a.def.speed * (p.crouched ? 0.5 : 0.9);
        this.steer(a, want.x, want.z, speed, dt, p.headUnder ? p.y + 0.4 : undefined);
        if (speed === 0) a.yaw = dampAngle(a.yaw, p.yaw + Math.PI, 2, dt);
      }
      // Medic: patch the player up.
      if (a.def.role === 'medic' && a.healCd <= 0 && this.host.playerHpFrac() < 0.45 && dist < 12) {
        if (this.host.healPlayer(40 * (1 + stat(derive(this.host.state), 'heal')), 10)) {
          a.healCd = 75;
          this.host.bark(a.def.id, 'heal');
        }
      }
      this.animate(a, dt, Math.hypot(a.body.vx, a.body.vz));
    }
  }

  /** Pick and attack a target. Returns true while engaged (movement handled). */
  private fight(a: CompanionActor, dt: number, mobile: boolean): boolean {
    a.thinkT -= dt;
    if (a.target && (!a.target.alive || a.target.body.y < -60)) {
      if (a.target === a.ordered) a.ordered = null;
      a.target = null;
    }
    if (!a.target && a.thinkT <= 0) {
      a.thinkT = 0.5;
      // Only join fights the player is in, so sneaking stays possible.
      if (this.host.inCombat()) a.target = this.nearestEnemy(a, a.center(tmp), 30);
    }
    const e = a.target;
    if (!e) return false;
    const c = a.center(tmp);
    const ec = e.center;
    const dx = ec.x - c.x,
      dz = ec.z - c.z;
    const d = Math.hypot(dx, dz);
    a.yaw = dampAngle(a.yaw, Math.atan2(dx, dz), 8, dt);
    const atk = a.def.attack;
    const mul = 1 + stat(derive(this.host.state), 'companionDmg') + modEffect(this.host.state.companions[a.def.id]?.mods).dmg;
    if (atk.melee) {
      if (mobile && d > atk.range) this.steer(a, ec.x, ec.z, a.def.speed * 1.2, dt);
      else this.steer(a, a.body.x, a.body.z, 0, dt);
      if (d <= atk.range + e.def.radius && a.attackCd <= 0) {
        a.attackCd = 1 / atk.rate;
        a.swing = 0.3;
        this.host.hitEnemy(e, applyArmor(atk.damage * mul, e.def.armor[atk.type] ?? 0) * (e.def.weakness?.[atk.type] ?? 1), c.clone(), ec.clone());
        sfx.shot('melee', c, 0.6);
      }
      return mobile;
    }
    // Ranged: hold a sensible distance and shoot when there's a clear line.
    if (mobile) {
      if (d > atk.range * 0.6) this.steer(a, ec.x, ec.z, a.def.speed, dt);
      else if (d < 5) this.steer(a, c.x - dx, c.z - dz, a.def.speed * 0.7, dt);
      else this.steer(a, a.body.x, a.body.z, 0, dt);
    } else this.steer(a, a.body.x, a.body.z, 0, dt);
    if (a.attackCd <= 0 && d < atk.range) {
      const dir = ec.clone().sub(c).normalize();
      const wall = this.host.world.raycast(c.x, c.y, c.z, dir.x, dir.y, dir.z, d);
      if (!wall) {
        a.attackCd = 1 / atk.rate + Math.random() * 0.4;
        const hit = Math.random() < clamp(0.85 - d * 0.012, 0.35, 0.85);
        const to = hit ? ec.clone() : ec.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.3) * 1.2, (Math.random() - 0.5) * 2));
        const muzzle = (a.model.pivots.muzzle ?? a.head).getWorldPosition(new THREE.Vector3());
        if (!a.drone) muzzle.set(c.x + Math.sin(a.yaw) * 0.5, c.y + 0.1, c.z + Math.cos(a.yaw) * 0.5);
        this.host.tracer(muzzle, to, atk.tracer);
        sfx.shot(atk.sound ?? 'pistol', muzzle, 0.6);
        if (hit) this.host.hitEnemy(e, applyArmor(atk.damage * mul, e.def.armor[atk.type] ?? 0) * (e.def.weakness?.[atk.type] ?? 1), muzzle, ec.clone());
      }
    }
    return mobile;
  }

  private nearestEnemy(a: CompanionActor, from: THREE.Vector3, range: number): Enemy | null {
    const s = this.host.state;
    let best: Enemy | null = null,
      bd = range;
    for (const e of this.host.enemies.list) {
      if (!e.alive || (!e.provoked && !hostileTo(s, e.def))) continue;
      if (e.state !== 'combat' && e.state !== 'search' && !e.provoked) continue;
      const d = e.center.distanceTo(from);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    void a;
    return best;
  }

  /** Walk / swim / fly toward (tx, tz) at `speed`. */
  private steer(a: CompanionActor, tx: number, tz: number, speed: number, dt: number, ty?: number): void {
    const b = a.body;
    const dx = tx - b.x,
      dz = tz - b.z;
    const d = Math.hypot(dx, dz);
    let vx = 0,
      vz = 0;
    if (d > 0.2 && speed > 0) {
      vx = (dx / d) * speed;
      vz = (dz / d) * speed;
      if (!a.target) a.yaw = dampAngle(a.yaw, Math.atan2(dx, dz), 6, dt);
    }
    b.vx = damp(b.vx, vx, 8, dt);
    b.vz = damp(b.vz, vz, 8, dt);
    const wl = this.host.waterLevel;
    const px = b.x,
      pz = b.z;
    if (a.drone) {
      // Hover 1.6 m over ground or water; dive with the player.
      const floor = Math.max(groundY(b.x, b.z), wl);
      const want = ty !== undefined && ty < wl ? Math.max(groundY(b.x, b.z) + 0.6, ty) : Math.max(floor, this.host.player.y) + 1.6;
      b.vy = damp(b.vy, clamp((want - b.y) * 2.5, -5, 5), 4, dt);
      const hv = Math.hypot(b.vx, b.vz);
      const hit = hv > 0.1 ? this.host.world.raycast(b.x, b.y, b.z, b.vx / hv, 0, b.vz / hv, hv * dt + 0.5) : null;
      if (hit) {
        b.vy = Math.max(b.vy, 3);
        b.vx *= 0.3;
        b.vz *= 0.3;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
    } else {
      const swimming = wl - b.y > 1.25;
      if (swimming) {
        // Swim at the surface (head above water).
        b.vy = damp(b.vy, clamp((wl - 1.3 - b.y) * 3, -2, 2), 4, dt);
        b.vx *= 0.7;
        b.vz *= 0.7;
      } else b.vy -= 19 * dt;
      moveCharacter(this.host.world, b, dt, 0.5, groundY(b.x, b.z));
      // Hop small obstacles.
      if (d > 1 && speed > 0 && Math.hypot(b.x - px, b.z - pz) < speed * dt * 0.2) {
        a.stuckT += dt;
        if (b.grounded && Math.random() < 0.05) b.vy = 5.5;
      } else a.stuckT = Math.max(0, a.stuckT - dt);
    }
  }

  private gravity(a: CompanionActor, dt: number): void {
    if (a.drone) {
      const floor = Math.max(groundY(a.body.x, a.body.z), this.host.waterLevel - 0.3);
      a.body.y = Math.max(floor, a.body.y - dt * 2);
      return;
    }
    a.body.vx = a.body.vz = 0;
    if (this.host.waterLevel - a.body.y > 1.25) a.body.y = damp(a.body.y, this.host.waterLevel - 1.3, 3, dt);
    else {
      a.body.vy -= 19 * dt;
      moveCharacter(this.host.world, a.body, dt, 0.3, groundY(a.body.x, a.body.z));
    }
  }

  private animate(a: CompanionActor, dt: number, speed: number, seated = false): void {
    const m = a.model;
    const P = m.pivots;
    m.root.position.set(a.body.x, a.body.y, a.body.z);
    m.root.rotation.set(a.downed && !a.drone ? -Math.PI / 2 : 0, a.yaw, 0);
    if (a.downed && !a.drone) m.root.position.y += 0.25;
    if (a.drone) {
      for (let i = 0; i < 4; i++) P[`rotor${i}`]!.rotation.z += dt * (a.downed ? 2 : 40);
      P.body!.position.y = a.downed ? 0 : Math.sin(a.animT * 2) * 0.06;
      return;
    }
    const ph = a.animT * (2 + speed * 2.2);
    const sw = Math.min(1, speed / 3) * 0.6;
    P.legL!.rotation.x = seated ? -1.4 : Math.sin(ph) * sw;
    P.legR!.rotation.x = seated ? -1.4 : -Math.sin(ph) * sw;
    if (seated) m.root.position.y -= 0.45;
    if (a.swing > 0) {
      a.swing -= dt;
      P.armR!.rotation.x = -2.2 + (0.3 - a.swing) * 6;
    } else if (a.target) P.armR!.rotation.x = -1.4;
    else P.armR!.rotation.x = -Math.sin(ph) * sw * 0.8;
    P.armL!.rotation.x = a.target && !a.def.attack.melee ? -1.2 : Math.sin(ph) * sw * 0.8;
    P.head!.rotation.y = Math.sin(a.animT * 0.4) * 0.25;
  }

  clear(): void {
    for (const id of [...this.actors.keys()]) this.despawn(id);
  }
}

function dampAngle(cur: number, target: number, lambda: number, dt: number): number {
  return cur + wrapAngle(target - cur) * (1 - Math.exp(-lambda * dt));
}
