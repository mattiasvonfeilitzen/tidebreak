/**
 * Skärvan in the game: boarding and leaving the helm, driving input, the
 * mounted gun, hull damage (crashes, storm waves, enemy fire), sinking and
 * towing, sonar contacts, winch salvage and the boat's interactables.
 * UI panels (hold, shipyard, benches) are opened by Game through the
 * interact kinds 'boat' | 'cargo' | 'boatbench' | 'yard'.
 */
import * as THREE from 'three';
import { Boat } from './Boat';
import { boatStats, GUN_HEAT, SHIPYARDS } from '../data/boat';
import { LOCATION } from '../data';
import type { LocationDef, WeaponDef } from '../data/types';
import { START_BOAT, type GameStateData } from '../state/GameState';
import type { Input } from '../input/Input';
import type { PlayerController } from './PlayerController';
import type { Interactions } from './Interactions';
import type { EnemyManager, Enemy } from './enemies';
import type { BodyPart } from './combat';
import type { CollisionWorld } from './physics';
import type { Effects } from '../render/Effects';
import type { CompassMarker } from '../ui/Hud';
import { salvageNear, type SalvageSite } from '../world/salvage';
import { salvage, salvageStatus } from './boatLogic';
import { Rng, hashString } from '../core/Rng';
import { sfx } from '../audio/sfx';
import { t, tList } from '../i18n';

export interface BoatHost {
  state: GameStateData;
  input: Input;
  player: PlayerController;
  interactions: Interactions;
  enemies: EnemyManager;
  effects: Effects;
  world: CollisionWorld;
  readonly waterLevel: number;
  readonly realTime: number;
  readonly storm: number;
  perk(): { speed: number; armor: number };
  luck(): number;
  hitEnemy(e: Enemy, w: WeaponDef, part: BodyPart, point: THREE.Vector3, from: THREE.Vector3): void;
  notify(text: string, kind?: 'info' | 'good' | 'bad'): void;
  shake(a: number): void;
  inventoryChanged(): void;
}

/** Interactable ids registered on the boat. */
const IDS = ['boat:helm', 'boat:cargo', 'boat:bench', 'boat:yard'];

export class BoatSystem {
  readonly boat: Boat;
  private gunCd = 0;
  heat = 0;
  overheated = false;
  private noiseT = 0;
  private site: SalvageSite | null = null;
  private stormT = 0;
  private hullWarned = false;

  constructor(private host: BoatHost) {
    this.boat = new Boat(host.world, host.state.boat);
    this.boat.teleport(host.state.boat.x, host.state.boat.z, host.state.boat.yaw, host.waterLevel);
    this.register();
  }

  get driving(): boolean {
    return this.boat.driving;
  }

  get stats() {
    return boatStats(this.host.state.boat.upgrades, this.host.perk());
  }

  /** (Re)create the interactables anchored on the model. */
  register(): void {
    const it = this.host.interactions;
    for (const id of IDS) it.remove(id);
    const m = this.boat.model;
    const zero = new THREE.Vector3();
    it.add({ id: 'boat:helm', kind: 'boat', pos: zero, anchor: m.helm, reach: 0.3 });
    it.add({ id: 'boat:cargo', kind: 'cargo', pos: zero, anchor: m.cargo });
    if (m.bench) it.add({ id: 'boat:bench', kind: 'boatbench', pos: zero, anchor: m.bench });
    const yardAnchor = new THREE.Object3D();
    yardAnchor.position.set(0, 1.6, 3.9);
    m.body.add(yardAnchor);
    it.add({ id: 'boat:yard', kind: 'yard', pos: zero, anchor: yardAnchor, enabled: false });
  }

  /** Rebuild after an upgrade. */
  rebuild(): void {
    this.boat.rebuild();
    this.register();
  }

  /** The shipyard location Skärvan is moored at, if any. */
  yard(): LocationDef | null {
    const st = this.host.state.boat;
    for (const y of SHIPYARDS) {
      const l = LOCATION.get(y.location);
      if (l && Math.hypot(y.x - st.x, y.z - st.z) < y.radius) return l;
    }
    return null;
  }

  board(): boolean {
    if (this.host.state.boat.hp <= 0) return false;
    this.boat.setDriving(true);
    this.host.player.seated = true;
    this.seat();
    sfx.use('boat');
    return true;
  }

  disembark(): void {
    if (!this.boat.driving) return;
    this.boat.setDriving(false);
    const p = this.host.player;
    p.seated = false;
    const at = this.boat.helmPos();
    p.setPosition(at.x, at.y + 0.05, at.z);
  }

  private seat(): void {
    const at = this.boat.helmPos();
    const b = this.host.player.body;
    b.x = at.x;
    b.y = at.y;
    b.z = at.z;
  }

  /**
   * Step the boat. `active`: the driver may act (no modal, alive).
   * Returns a HUD prompt while driving ('' otherwise).
   */
  update(dt: number, active: boolean): string {
    const h = this.host;
    const s = h.state;
    const inp = h.input;
    const driving = this.boat.driving;
    const controls = driving ? (active ? { throttle: inp.move.y, steer: inp.move.x, boost: inp.down('sprint') } : { throttle: 0, steer: 0, boost: false }) : null;
    const perk = h.perk();
    const impact = this.boat.update(dt, controls, { water: h.waterLevel, time: h.realTime, storm: h.storm, perk });
    const pos = this.boat.helmPos();
    if (impact > 3) {
      const ground = this.boat.hitGround;
      this.boat.damage(impact * impact * (ground ? 0.35 : 0.7), perk.armor);
      sfx.impact('metal', pos);
      h.effects.splash(new THREE.Vector3(pos.x, h.waterLevel, pos.z), Math.min(1.5, impact / 8));
      if (driving) {
        h.shake(Math.min(0.6, impact / 20));
        h.notify(t(ground ? 'boat.aground' : 'boat.crash'), 'bad');
      }
    }
    // Saltstorm swells pound a fast hull.
    if (h.storm > 0.5 && driving && Math.abs(this.boat.speed) > 5) {
      this.stormT += dt;
      if (this.stormT > 1.5) {
        this.stormT = 0;
        this.boat.damage((h.storm - 0.4) * Math.abs(this.boat.speed) * 0.9, perk.armor);
        h.shake(0.15);
        sfx.splash(0.8, pos);
      }
    }
    // Keep the player in the seat, or carried by the parked deck.
    const b = h.player.body;
    if (driving) this.seat();
    else if (this.boat.owns(b.ground)) {
      b.x += this.boat.delta.x;
      b.y += this.boat.delta.y;
      b.z += this.boat.delta.z;
    }
    const yard = this.yard();
    const yi = h.interactions.get('boat:yard');
    if (yi) yi.enabled = !!yard && !driving;
    if (s.boat.hp <= 0) {
      this.sink();
      return '';
    }
    if (s.boat.hp < 0.25 && !this.hullWarned) {
      this.hullWarned = true;
      h.notify(t('boat.hullLow'), 'bad');
    } else if (s.boat.hp > 0.4) this.hullWarned = false;
    if (!driving) {
      this.heat = Math.max(0, this.heat - dt);
      return '';
    }
    // Engine noise carries.
    this.noiseT -= dt;
    if (this.noiseT <= 0) {
      this.noiseT = 0.5;
      h.enemies.noise(pos, 10 + Math.abs(this.boat.speed) * 2.5);
    }
    // Mounted gun
    const gun = this.stats.gun;
    this.gunCd -= dt;
    if (gun) {
      const m = this.boat.model;
      if (m.gun) {
        m.gun.rotation.y = h.player.yaw - s.boat.yaw;
        m.gun.rotation.x = THREE.MathUtils.clamp(h.player.pitch + 0.05, -0.3, 0.6);
      }
      const firing = active && inp.down('fire') && !this.overheated;
      if (firing && this.gunCd <= 0) this.fire(gun);
      this.heat = firing ? this.heat + dt : Math.max(0, this.heat - dt * 1.5);
      if (this.heat >= GUN_HEAT) this.overheated = true;
      if (this.overheated && this.heat < 1.5) this.overheated = false;
    }
    // Winch salvage
    this.site = salvageNear(pos.x, pos.z, 8)[0] ?? null;
    let winch = '';
    if (this.site) {
      const st = salvageStatus(s, this.site, h.waterLevel);
      const kind = t(`boat.wreck.${this.site.kind}` as 'boat.wreck.boat');
      const d = Math.round(h.waterLevel - this.site.floor);
      if (st.ok) {
        winch = t('boat.winch', { kind, d });
        if (active && inp.consume('reload')) this.lift(this.site);
      } else if (st.reason === 'deep') winch = t('boat.winchDeep', { kind, d, max: st.max ?? 0 });
    }
    // consume: the helm is right in front of you, don't re-board on the same press.
    if (active && inp.consume('interact')) {
      this.disembark();
      return '';
    }
    const gunName = gun ? (tList('boat.gun')[s.boat.upgrades.gun] ?? '') + (this.overheated ? ' ▲' : '') : '';
    return t('boat.drive') + (gun ? t('boat.driveGun', { gun: gunName }) : '') + winch;
  }

  private fire(gun: WeaponDef): void {
    const h = this.host;
    const p = h.player;
    const eye = new THREE.Vector3(p.body.x, p.eyeY, p.body.z);
    const cp = Math.cos(p.pitch);
    const dir = new THREE.Vector3(-Math.sin(p.yaw) * cp, Math.sin(p.pitch), -Math.cos(p.yaw) * cp);
    const sp = gun.spread[0];
    dir.x += (Math.random() - 0.5) * sp * 2;
    dir.y += (Math.random() - 0.5) * sp * 2;
    dir.z += (Math.random() - 0.5) * sp * 2;
    dir.normalize();
    this.gunCd = 1 / gun.rate;
    const muzzle = new THREE.Vector3();
    (this.boat.model.muzzle ?? this.boat.model.root).getWorldPosition(muzzle);
    const wall = h.world.raycast(eye.x, eye.y, eye.z, dir.x, dir.y, dir.z, gun.range, (c) => !this.boat.owns(c));
    const foe = h.enemies.raycast(eye, dir, wall ? wall.dist : gun.range);
    // Water surface along the ray
    const tw = dir.y < -0.01 ? (h.waterLevel - eye.y) / dir.y : Infinity;
    let end: THREE.Vector3;
    if (foe) {
      end = foe.point;
      h.hitEnemy(foe.enemy, gun, foe.part, foe.point, eye);
    } else if (wall && wall.dist < tw) {
      end = new THREE.Vector3(wall.x, wall.y, wall.z);
      h.effects.sparks(end, new THREE.Vector3(wall.nx, wall.ny, wall.nz));
      sfx.impact(wall.collider.material ?? 'concrete', end);
    } else if (tw < gun.range) {
      end = eye.clone().addScaledVector(dir, tw);
      h.effects.splash(end, gun.damage > 30 ? 1 : 0.5);
    } else end = eye.clone().addScaledVector(dir, gun.range);
    h.effects.tracer(muzzle, end);
    sfx.shot(gun.sound, muzzle, 0.9);
    h.enemies.noise(muzzle, gun.noise);
    h.shake(gun.damage > 30 ? 0.12 : 0.04);
  }

  private lift(site: SalvageSite): void {
    const h = this.host;
    const res = salvage(h.state, site, h.waterLevel, new Rng((hashString(site.id) ^ h.state.world.seed) >>> 0), h.luck());
    if (!res) return;
    sfx.use('winch');
    const kind = t(`boat.wreck.${site.kind}` as 'boat.wreck.boat');
    h.notify(t('boat.salvaged', { kind }), 'good');
    h.notify(res.overflow > 0 ? t('boat.salvageOverflow') : t('boat.salvageCargo'), res.overflow > 0 ? 'bad' : 'info');
    h.effects.bubbles(new THREE.Vector3(site.x, h.waterLevel - 0.5, site.z), 30);
    h.effects.splash(new THREE.Vector3(site.x, h.waterLevel, site.z), 1.2);
    h.inventoryChanged();
  }

  /** The hull gave up: the driver goes for a swim, the boat is towed home. */
  sink(): void {
    const h = this.host;
    const s = h.state;
    const at = this.boat.helmPos();
    if (this.boat.driving) {
      this.boat.setDriving(false);
      h.player.seated = false;
      h.player.setPosition(at.x + 2.2, h.waterLevel - 0.6, at.z);
    }
    h.effects.splash(new THREE.Vector3(at.x, h.waterLevel, at.z), 1.6);
    h.effects.bubbles(new THREE.Vector3(at.x, h.waterLevel - 1, at.z), 40);
    const fee = Math.min(s.caps, 40);
    s.caps -= fee;
    s.boat.hp = 0.35;
    this.boat.teleport(START_BOAT[0], START_BOAT[2], 0.6, h.waterLevel);
    h.notify(fee > 0 ? t('boat.sunk', { caps: fee }) : t('boat.sunkFree'), 'bad');
  }

  /**
   * Damage meant for the driver: the hull soaks most of it. Returns what
   * still reaches the player.
   */
  absorb(amount: number): number {
    if (!this.boat.driving) return amount;
    this.boat.damage(amount * 1.2, this.host.perk().armor);
    return amount * 0.4;
  }

  /** Sonar: creatures under the surface and salvage within range. */
  markers(bearing: (x: number, z: number) => number): CompassMarker[] {
    const h = this.host;
    const st = this.stats;
    const out: CompassMarker[] = [];
    const s = h.state.boat;
    if (st.sonar <= 0) return out;
    // Sonar works whenever you are aboard or near the boat.
    const b = h.player.body;
    if (Math.hypot(b.x - s.x, b.z - s.z) > 12) return out;
    for (const e of h.enemies.list) {
      if (!e.alive || !e.def.swims || e.body.y + e.def.height > h.waterLevel - 0.3) continue;
      if (Math.hypot(e.body.x - s.x, e.body.z - s.z) < st.sonar) out.push({ bearing: bearing(e.body.x, e.body.z), kind: 'sonar' });
    }
    if (st.sonarLoot) for (const w of salvageNear(s.x, s.z, st.sonar)) if (!h.state.world.salvaged.includes(w.id)) out.push({ bearing: bearing(w.x, w.z), kind: 'salvage', dist: Math.hypot(w.x - s.x, w.z - s.z) });
    return out;
  }

  hud(): { hp: number; knots: number } | null {
    return this.boat.driving ? { hp: this.host.state.boat.hp, knots: Math.abs(this.boat.speed) * 1.944 } : null;
  }

  /** Move the boat (fast travel / quests); carries a seated driver along. */
  moveTo(x: number, z: number, yaw: number): void {
    this.boat.teleport(x, z, yaw, this.host.waterLevel);
    if (this.boat.driving) this.seat();
  }

  dispose(): void {
    for (const id of IDS) this.host.interactions.remove(id);
    this.boat.dispose();
  }
}
