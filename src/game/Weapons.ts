/**
 * Player weapons: equipping, hitscan / projectile / melee attacks, recoil,
 * spread, reloading from inventory ammo, viewmodel animation and muzzle
 * flash. Also owns the shared projectile simulation (harpoons, drone bolts).
 *
 * The Game provides a CombatHost so this module never reaches into UI.
 */
import * as THREE from 'three';
import type { DamageType, ThrownInfo, WeaponDef } from '../data/types';
import { WEAPON, ITEM, MOD, LEGENDARY } from '../data';
import { VIEWMODELS, muzzleFlash, attachMods, fistsViewModel, type ViewModel } from '../render/models/weapons';
import { weaponViewModel, weaponPartsReady } from '../render/weapons';
import { assets } from '../render/assets';
import { effectiveWeapon, derive } from './stats';
import { equipWeaponId, equippedStack } from './equipment';
import type { Input } from '../input/Input';
import type { GameStateData } from '../state/GameState';
import { add, count, remove } from './inventory';
import type { CollisionWorld } from './physics';
import type { Enemy, EnemyManager } from './enemies';
import type { BodyPart } from './combat';
import { groundY } from '../world/City';
import { sfx } from '../audio/sfx';
import { clamp, damp } from '../core/math';
import type { Effects } from '../render/Effects';

/** Bare hands: used when nothing is equipped. */
export const FISTS: WeaponDef = {
  id: 'fists',
  item: '',
  class: 'melee',
  mode: 'melee',
  damage: 7,
  damageType: 'ballistic',
  rate: 2.2,
  magazine: 0,
  ammo: null,
  reloadTime: 0,
  spread: [0, 0],
  range: 1.9,
  reach: 1.9,
  underwater: true,
  recoil: 0.03,
  noise: 4,
  focusCost: 15,
  model: 'fists',
  sound: 'melee',
  scale: 'str',
};

export interface CombatHost {
  readonly world: CollisionWorld;
  readonly enemies: EnemyManager;
  readonly effects: Effects;
  readonly state: GameStateData;
  readonly camera: THREE.Camera;
  waterLevel: number;
  /** Player hit an enemy. */
  hitEnemy(e: Enemy, w: WeaponDef, part: BodyPart, point: THREE.Vector3, from: THREE.Vector3): void;
  /** Enemy projectile reached the player. */
  hitPlayer(dmg: number, type: DamageType, from: THREE.Vector3): void;
  /** Point in world space is within the player's body. */
  playerContains(p: THREE.Vector3): boolean;
  noise(pos: THREE.Vector3, radius: number): void;
  notify(key: 'noAmmo' | 'noUnderwater'): void;
  /** Is the player's head underwater? */
  readonly headUnder: boolean;
  shake(amount: number): void;
  /** A thrown grenade went off. */
  explode(pos: THREE.Vector3, info: ThrownInfo, source?: 'player' | 'enemy'): void;
  /** The player stands or swims in water (electric weapons bite back). */
  readonly feetWet: boolean;
  /** Sonar pulse: reveal enemies within `radius` metres. */
  sonar(radius: number): void;
}

interface Projectile {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  gravity: number;
  dmg: number;
  type: DamageType;
  owner: 'player' | 'enemy';
  weapon: WeaponDef | null;
  mesh: THREE.Object3D;
  life: number;
  stuck: boolean;
  /** Thrown grenade (bounces, explodes when the fuse runs out). */
  grenade?: ThrownInfo;
  /** Mines and sea bombs: seconds until armed (then they wait for a target). */
  arm?: number;
}

const tmp = new THREE.Vector3();
const tmp2 = new THREE.Vector3();

/** Bare hands: two gloved fists (extra.l / extra.r punch). */
const fistsModel = (): ViewModel => fistsViewModel();

/** Distance along a ray to the heightfield ground (null if none within max). */
export function rayGround(o: THREE.Vector3, d: THREE.Vector3, max: number): number | null {
  if (d.y >= 0 && o.y > groundY(o.x, o.z)) return null;
  const step = 0.5;
  for (let t = 0; t < max; t += step) {
    const x = o.x + d.x * t,
      y = o.y + d.y * t,
      z = o.z + d.z * t;
    if (y < groundY(x, z)) return Math.max(0, t - step / 2);
  }
  return null;
}

export type PlayerWeapon = WeaponDef & { critAdd?: number };

export class WeaponSystem {
  /** Effective (modded, perk-adjusted) definition of the weapon in hand. */
  current: PlayerWeapon = FISTS;
  /** Key of base weapon + mods, to rebuild the viewmodel only when it changes. */
  private vmKey = 'fists';
  readonly holder = new THREE.Group();
  private vm: ViewModel;
  private flash = muzzleFlash();
  private cooldown = 0;
  reloadT = 0;
  private switchT = 0;
  private flashT = 0;
  private swingT = 0;
  /** Visual recoil offset (camera pitch kick applied by Game). */
  kick = 0;
  /** External spread multiplier (crippled arms). */
  spreadMul = 1;
  /** Accumulated spread bloom from firing. */
  bloom = 0;
  private sway = new THREE.Vector2();
  private projectiles: Projectile[] = [];
  readonly projectileGroup = new THREE.Group();
  private harpoonGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.9, 5).rotateX(Math.PI / 2);
  private harpoonMat = new THREE.MeshStandardMaterial({ color: '#c8c8c0', metalness: 0.6, roughness: 0.4 });
  private boltGeo = new THREE.SphereGeometry(0.09, 6, 4);
  private boltMat = new THREE.MeshBasicMaterial({ color: '#7ff0ff', toneMapped: false });
  private nailGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.18, 4).rotateX(Math.PI / 2);
  private plasmaGeo = new THREE.SphereGeometry(0.12, 8, 6);
  private plasmaMat = new THREE.MeshBasicMaterial({ color: '#7fffb0', toneMapped: false });
  private rocketGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6).rotateX(Math.PI / 2);
  private rocketMat = new THREE.MeshStandardMaterial({ color: '#5a6040', metalness: 0.4, roughness: 0.6 });
  private mineGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.07, 8);
  private mineMat = new THREE.MeshStandardMaterial({ color: '#3a4038', metalness: 0.5, roughness: 0.5, emissive: '#401010' });
  private bombGeo = new THREE.SphereGeometry(0.22, 8, 6);
  private grenadeGeo = new THREE.IcosahedronGeometry(0.07, 0);
  private grenadeMat = new THREE.MeshStandardMaterial({ color: '#4a4a40', metalness: 0.4, roughness: 0.6 });
  private throwCd = 0;
  private melee = false;
  aiming = false;
  private pendingMelee = 0;
  private autoReload = 0;
  /** 0..1 aim-down-sights blend. */
  ads = 0;

  constructor(private host: CombatHost) {
    this.vm = fistsModel();
    this.holder.add(this.vm.group);
    this.flash.scale.setScalar(1);
    this.vm.muzzle.add(this.flash);
    this.applyLayers();
    // The kitbashed weapons replace the procedural fallback once the part library has loaded.
    assets.onLoaded(() => {
      if (this.vmKey !== 'fists' && !this.vmKey.endsWith('|k') && weaponPartsReady()) this.syncFromState();
    });
  }

  get state(): GameStateData {
    return this.host.state;
  }

  /** Rounds in the current magazine. */
  get mag(): number {
    return this.state.equipped.mags[this.current.id] ?? 0;
  }
  set mag(n: number) {
    this.state.equipped.mags[this.current.id] = n;
  }
  get reserve(): number {
    return this.current.ammo ? count(this.state.inventory, this.current.ammo) : 0;
  }
  get reloading(): boolean {
    return this.reloadT > 0;
  }

  /**
   * Equip from the tagged inventory stack – call after load, inventory,
   * mod or perk changes. Rebuilds the viewmodel only if the weapon or its
   * mods changed; stats are always recomputed.
   */
  syncFromState(): void {
    const s = this.state;
    let st = equippedStack(s, 'weapon');
    if (!st && s.equipped.weapon && count(s.inventory, s.equipped.weapon) > 0) {
      equipWeaponId(s, s.equipped.weapon);
      st = equippedStack(s, 'weapon');
    }
    if (!st) s.equipped.weapon = null;
    const base = st ? WEAPON.get(ITEM.get(st.id)?.weapon ?? '') : undefined;
    if (!base) return this.setWeapon(FISTS, 'fists', []);
    const eff = effectiveWeapon(base, st!.mods, derive(s));
    // Legendary effect: from the instance (dropped) or built in (unique weapons).
    const leg = LEGENDARY.get(st!.legendary ?? base.legendary ?? '');
    eff.legendary = leg?.kind === 'weapon' ? leg.id : undefined;
    if (leg?.weapon?.rateMul) eff.rate *= leg.weapon.rateMul;
    if (leg?.weapon?.reloadMul) eff.reloadTime *= leg.weapon.reloadMul;
    const visuals = Object.values(st!.mods ?? {})
      .map((m) => MOD.get(m)?.visual)
      .filter((v): v is string => !!v);
    this.setWeapon(eff, `${base.id}|${visuals.sort().join(',')}|${weaponPartsReady() ? 'k' : 'p'}`, visuals, base.base ? base.id : null);
    // Removing a magazine mod can leave too many rounds loaded: return them.
    if (eff.ammo && this.mag > eff.magazine) {
      const extra = this.mag - eff.magazine;
      this.mag = eff.magazine;
      add(s.inventory, eff.ammo, extra);
    }
  }

  equipItem(itemId: string | null): void {
    if (itemId && this.state.equipped.weapon === itemId && equippedStack(this.state, 'weapon')) return;
    equipWeaponId(this.state, itemId);
    this.syncFromState();
    this.switchT = 0.35;
    sfx.reload('switch');
  }

  /** Assign a newly acquired weapon to a free quick slot (and equip if unarmed). */
  onWeaponAcquired(itemId: string): void {
    const slots = this.state.equipped.slots;
    if (!slots.includes(itemId)) {
      const free = slots.indexOf(null);
      if (free >= 0) slots[free] = itemId;
    }
    // New weapons come loaded if you carry ammo for them.
    const def = WEAPON.get(ITEM.get(itemId)?.weapon ?? '');
    if (def?.ammo && this.state.equipped.mags[def.id] === undefined) {
      this.state.equipped.mags[def.id] = remove(this.state.inventory, def.ammo, def.magazine);
    }
    if (!this.state.equipped.weapon) this.equipItem(itemId);
  }

  private setWeapon(def: PlayerWeapon, key: string, visuals: string[], unique: string | null = null): void {
    this.current = def;
    this.melee = def.mode === 'melee';
    if (key === this.vmKey) return;
    this.vmKey = key;
    const old = this.vm;
    this.holder.remove(old.group);
    // Kitbashed from scanned parts when the library is loaded; the procedural model otherwise.
    const kit = def === FISTS ? null : weaponViewModel(def.model, visuals, unique);
    if (kit) this.vm = kit;
    else {
      this.vm = def === FISTS ? fistsModel() : (VIEWMODELS[def.model] ?? fistsModel)();
      if (visuals.length) attachMods(this.vm, visuals);
    }
    this.holder.add(this.vm.group);
    this.vm.muzzle.add(this.flash);
    // Each build owns its geometry (materials are shared).
    old.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.applyLayers();
    this.reloadT = 0;
    if (this.state.equipped.mags[def.id] === undefined) this.state.equipped.mags[def.id] = 0;
  }

  private applyLayers(): void {
    this.vm.group.traverse((o) => {
      o.castShadow = false;
      o.receiveShadow = false;
      o.frustumCulled = false;
      o.renderOrder = 10;
    });
  }

  /** Per-step input handling. Returns true if the player made an attack. */
  update(input: Input, dt: number, opts: { frozen: boolean; sprinting: boolean; speed: number; eye: THREE.Vector3; dir: THREE.Vector3 }): void {
    this.cooldown -= dt;
    this.throwCd -= dt;
    this.switchT = Math.max(0, this.switchT - dt);
    this.bloom = damp(this.bloom, 0, 4, dt);
    const s = this.state;
    if (!opts.frozen) {
      // Quick slots / cycling
      for (let i = 0; i < 4; i++) {
        if (input.pressed(`slot${i + 1}` as 'slot1')) {
          const id = s.equipped.slots[i] ?? null;
          this.equipItem(id && count(s.inventory, id) > 0 ? (s.equipped.weapon === id ? null : id) : null);
        }
      }
      if (input.pressed('weaponNext') || input.pressed('weaponPrev')) this.cycle(input.pressed('weaponNext') ? 1 : -1);
      if (input.pressed('reload')) this.startReload();
    }
    this.aiming = !opts.frozen && input.down('aim') && !this.melee && this.reloadT <= 0;
    this.ads = damp(this.ads, this.aiming ? 1 : 0, 14, dt);

    if (this.reloadT > 0) {
      this.reloadT -= dt;
      if (this.reloadT <= 0) this.finishReload();
    }
    const wantFire = !opts.frozen && input.down('fire');
    const fireTap = !opts.frozen && input.pressed('fire');
    if (this.switchT <= 0 && this.reloadT <= 0 && this.cooldown <= 0 && (this.current.mode === 'auto' ? wantFire : fireTap || (wantFire && this.melee))) {
      this.attack(opts.eye, opts.dir);
    }
    if (this.pendingMelee > 0) {
      this.pendingMelee -= dt;
      if (this.pendingMelee <= 0) this.meleeHit(this.current);
    }
    if (this.autoReload > 0) {
      this.autoReload -= dt;
      if (this.autoReload <= 0) this.startReload();
    }
    this.kick = damp(this.kick, 0, 9, dt);
    this.updateProjectiles(dt);
  }

  private cycle(dir: number): void {
    const s = this.state;
    const owned = s.equipped.slots.filter((x): x is string => !!x && count(s.inventory, x) > 0);
    const list: (string | null)[] = [null, ...owned];
    const i = list.indexOf(s.equipped.weapon);
    this.equipItem(list[(i + dir + list.length) % list.length] ?? null);
  }

  startReload(): void {
    const w = this.current;
    if (!w.ammo || this.reloadT > 0 || this.mag >= w.magazine) return;
    if (this.reserve <= 0) {
      this.host.notify('noAmmo');
      sfx.dryFire();
      return;
    }
    if (this.host.headUnder && !w.underwater) return;
    this.reloadT = w.reloadTime;
    sfx.reload(w.class === 'harpoon' ? 'harpoon' : 'pistol');
  }

  private finishReload(): void {
    const w = this.current;
    if (!w.ammo) return;
    const need = w.magazine - this.mag;
    const got = remove(this.state.inventory, w.ammo, need);
    this.mag = this.mag + got;
  }

  private attack(eye: THREE.Vector3, dir: THREE.Vector3): void {
    const w = this.current;
    const host = this.host;
    if (host.headUnder && !w.underwater) {
      host.notify('noUnderwater');
      this.cooldown = 0.5;
      return;
    }
    this.cooldown = 1 / w.rate;
    if (w.mode === 'melee') {
      this.swingT = 0.32;
      sfx.shot('melee', null, 0.8);
      if (w.damageType === 'electric' && host.feetWet) host.hitPlayer(3, 'electric', eye.clone().addScaledVector(dir, 1));
      // Hit resolves at the middle of the swing for feel.
      this.pendingMelee = 0.11;
      host.noise(eye, w.noise);
      return;
    }
    if (w.ammo) {
      if (this.mag <= 0) {
        sfx.dryFire();
        this.cooldown = 0.3;
        if (this.reserve > 0) this.startReload();
        else host.notify('noAmmo');
        return;
      }
      this.mag = this.mag - 1;
    }
    this.state.stats.shots++;
    // Electricity and wet feet: some of the charge finds its way home.
    if (w.damageType === 'electric' && host.feetWet) host.hitPlayer(w.mode === 'beam' ? 1.2 : 4, 'electric', eye.clone().addScaledVector(dir, 1));
    if (w.mode === 'beam') {
      this.beam(eye, dir, w);
      if (this.mag === 0 && this.reserve > 0) this.autoReload = 0.25;
      return;
    }
    const spreadBase = (w.spread[0] + (w.spread[1] - w.spread[0]) * this.ads) * this.spreadMul;
    const spread = spreadBase + this.bloom * 0.04;
    this.bloom = Math.min(1, this.bloom + w.recoil * 4);
    this.kick += w.recoil * (1 - this.ads * 0.4);
    host.shake(w.recoil * 0.5);
    const muzzle = this.vm.muzzle.getWorldPosition(new THREE.Vector3());
    this.flashT = 0.05;
    sfx.shot(w.sound, null, 1);
    host.noise(eye, w.noise);
    const pellets = w.pellets ?? 1;
    for (let p = 0; p < pellets; p++) {
      const d = dir.clone();
      d.x += (Math.random() - 0.5) * spread * 2;
      d.y += (Math.random() - 0.5) * spread * 2;
      d.z += (Math.random() - 0.5) * spread * 2;
      d.normalize();
      if (w.mode === 'projectile') this.spawnProjectile(eye.clone().addScaledVector(d, 0.5), d.multiplyScalar(w.projectileSpeed ?? 50), w.projectileGravity ?? 0, w.damage, w.damageType, 'player', w);
      else this.hitscan(eye, d, w, muzzle);
    }
    if (this.mag === 0 && this.reserve > 0) this.autoReload = 0.25;
  }

  private hitscan(eye: THREE.Vector3, d: THREE.Vector3, w: WeaponDef, muzzle: THREE.Vector3): void {
    const host = this.host;
    const wall = host.world.raycast(eye.x, eye.y, eye.z, d.x, d.y, d.z, w.range);
    let maxD = wall ? wall.dist : w.range;
    const g = rayGround(eye, d, maxD);
    let groundHit = false;
    if (g !== null && g < maxD) {
      maxD = g;
      groundHit = true;
    }
    // Water surface: bullets lose energy and splash.
    let waterT: number | null = null;
    if (!host.headUnder && d.y < 0) {
      const t = (host.waterLevel - eye.y) / d.y;
      if (t > 0 && t < maxD) waterT = t;
    }
    const e = host.enemies.raycast(eye, d, waterT !== null ? Math.min(maxD, waterT + 1.5) : maxD);
    const end = tmp.copy(eye).addScaledVector(d, e ? e.dist : waterT !== null ? waterT : maxD);
    host.effects.tracer(muzzle, end.clone(), w.tracer);
    if (e) {
      host.hitEnemy(e.enemy, w, e.part, e.point, eye);
      return;
    }
    if (waterT !== null) {
      host.effects.splash(end.clone(), 0.35);
      sfx.splash(0.2, end);
      return;
    }
    if (wall && !groundHit) {
      const n = tmp2.set(wall.nx, wall.ny, wall.nz);
      host.effects.sparks(end.clone(), n);
      host.effects.decal(end.clone(), n.clone());
      sfx.impact(wall.collider.material ?? 'concrete', end);
    } else if (groundHit) {
      host.effects.dust(end.clone(), tmp2.set(0, 1, 0));
      sfx.impact('ground', end);
    }
  }

  /**
   * Arc weapons: the beam snaps to the nearest enemy inside a narrow cone,
   * then jumps on to `chain` more enemies within 6 m at reduced damage.
   */
  private beam(eye: THREE.Vector3, dir: THREE.Vector3, w: WeaponDef): void {
    const host = this.host;
    const muzzle = this.vm.muzzle.getWorldPosition(new THREE.Vector3());
    sfx.shot(w.sound, null, 0.7);
    this.flashT = 0.03;
    this.kick += w.recoil;
    host.noise(eye, w.noise);
    const wall = host.world.raycast(eye.x, eye.y, eye.z, dir.x, dir.y, dir.z, w.range);
    const maxD = wall ? wall.dist : w.range;
    let first: Enemy | null = null;
    let best = Infinity;
    for (const e of host.enemies.list) {
      if (!e.alive) continue;
      const to = tmp.copy(e.center).sub(eye);
      const d = to.length();
      if (d > maxD + 0.5) continue;
      const cos = to.dot(dir) / (d || 1);
      if (cos < 0.985) continue; // ≈10° cone
      const score = d * (2 - cos);
      if (score < best) {
        best = score;
        first = e;
      }
    }
    if (!first) {
      const end = eye.clone().addScaledVector(dir, Math.min(maxD, w.range));
      host.effects.arc(muzzle, end, w.tracer);
      if (wall) host.effects.sparks(end, tmp2.set(wall.nx, wall.ny, wall.nz).clone());
      return;
    }
    const hit = new Set<Enemy>([first]);
    let from = muzzle;
    let cur: Enemy = first;
    let mul = 1;
    for (let k = 0; k <= (w.chain ?? 0); k++) {
      const at = cur.center.clone();
      host.effects.arc(from, at, w.tracer);
      host.effects.sparks(at, tmp2.set(0, 1, 0).clone());
      host.hitEnemy(cur, mul === 1 ? w : { ...w, damage: w.damage * mul }, 'torso', at, eye);
      mul *= 0.6;
      let next: Enemy | null = null;
      let nd = 6;
      for (const e of host.enemies.list) {
        if (!e.alive || hit.has(e)) continue;
        const d = e.center.distanceTo(at);
        if (d < nd) {
          nd = d;
          next = e;
        }
      }
      if (!next) break;
      hit.add(next);
      from = at;
      cur = next;
    }
  }

  private meleeHit(w: WeaponDef): void {
    const host = this.host;
    const cam = host.camera;
    const eye = cam.getWorldPosition(new THREE.Vector3());
    const dir = cam.getWorldDirection(new THREE.Vector3());
    const reach = w.reach ?? 2;
    // Generous melee: test a small cone of rays.
    for (const off of [0, 0.12, -0.12]) {
      const d = dir.clone();
      d.x += off * Math.cos(cam.rotation.y);
      d.z -= off * Math.sin(cam.rotation.y);
      d.normalize();
      const e = host.enemies.raycast(eye, d, reach);
      if (e) {
        host.hitEnemy(e.enemy, w, e.part, e.point, eye);
        host.shake(0.15);
        sfx.impact('flesh', e.point);
        return;
      }
    }
    const wall = host.world.raycast(eye.x, eye.y, eye.z, dir.x, dir.y, dir.z, reach);
    if (wall) {
      const p = eye.clone().addScaledVector(dir, wall.dist);
      host.effects.dust(p, new THREE.Vector3(wall.nx, wall.ny, wall.nz));
      sfx.impact(wall.collider.material ?? 'concrete', p);
    }
  }

  /** The grenade type that will be thrown (last used, else first carried). */
  grenadeItem(): string | null {
    const s = this.state;
    const pref = s.equipped.grenade;
    if (pref && count(s.inventory, pref) > 0) return pref;
    return s.inventory.find((x) => ITEM.get(x.id)?.thrown)?.id ?? null;
  }

  /** Throw a grenade along the view direction. Returns false if none / on cooldown. */
  throwGrenade(eye: THREE.Vector3, dir: THREE.Vector3): boolean {
    const id = this.grenadeItem();
    if (!id || this.throwCd > 0 || this.switchT > 0) return false;
    const info = ITEM.get(id)!.thrown!;
    if (remove(this.state.inventory, id, 1) !== 1) return false;
    this.state.equipped.grenade = id;
    this.throwCd = 0.9;
    this.swingT = 0.32;
    if (info.effect === 'sonar') {
      this.host.sonar(info.radius);
      return true;
    }
    const strength = 15 + this.state.player.attributes.str * 0.6;
    const v = dir.clone().multiplyScalar(strength);
    v.y += 3.5;
    const placed = info.effect === 'mine' || info.effect === 'seabomb';
    if (placed) v.multiplyScalar(0.55); // laid, not hurled
    const mesh = new THREE.Mesh(info.effect === 'mine' ? this.mineGeo : info.effect === 'seabomb' ? this.bombGeo : this.grenadeGeo, info.effect === 'mine' || info.effect === 'seabomb' ? this.mineMat : this.grenadeMat);
    const pos = eye.clone().addScaledVector(dir, 0.6);
    mesh.position.copy(pos);
    this.projectileGroup.add(mesh);
    this.projectiles.push({ pos, vel: v, gravity: 9.8, dmg: info.damage, type: info.type, owner: 'player', weapon: null, mesh, life: Math.max(0.05, info.fuse), stuck: false, grenade: info, arm: placed ? 1.2 : undefined });
    sfx.shot('melee', null, 0.5);
    this.host.noise(eye, 8);
    return true;
  }

  /**
   * One Fokus-läge shot at a chosen point: consumes ammo like a normal
   * attack, but the hit/miss was decided by the Fokus roll. Returns false if
   * the weapon can't fire (empty).
   */
  focusShot(eye: THREE.Vector3, target: THREE.Vector3, e: Enemy, part: BodyPart, hit: boolean): boolean {
    const w = this.current;
    if (w.ammo && this.mag <= 0) return false;
    if (w.ammo) this.mag = this.mag - 1;
    this.state.stats.shots++;
    this.cooldown = 1 / w.rate;
    const host = this.host;
    const muzzle = this.vm.muzzle.getWorldPosition(new THREE.Vector3());
    let aim = target.clone();
    if (!hit) aim.add(new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.6 + 0.3, Math.random() - 0.5).multiplyScalar(1.6));
    const d = aim.clone().sub(eye).normalize();
    host.noise(eye, w.noise);
    if (w.mode === 'melee') {
      this.swingT = 0.32;
      sfx.shot('melee', null, 0.8);
      if (hit) {
        host.hitEnemy(e, w, part, target, eye);
        sfx.impact('flesh', target);
      }
      return true;
    }
    this.kick += w.recoil;
    this.flashT = 0.05;
    sfx.shot(w.sound, null, 1);
    if (w.mode === 'projectile') {
      this.spawnProjectile(eye.clone().addScaledVector(d, 0.5), d.multiplyScalar(w.projectileSpeed ?? 50), 0, w.damage, w.damageType, 'player', w);
    } else if (hit) {
      host.effects.tracer(muzzle, target.clone());
      host.hitEnemy(e, w, part, target, eye);
    } else {
      aim = eye.clone().addScaledVector(d, Math.min(w.range, eye.distanceTo(target) + 6));
      host.effects.tracer(muzzle, aim);
      host.effects.dust(aim, new THREE.Vector3(0, 1, 0));
    }
    if (this.mag === 0 && this.reserve > 0) this.autoReload = 0.25;
    return true;
  }

  /**
   * An enemy lobs a grenade (bombers, the Captain) or a mortar rocket (the
   * mech) in a ballistic arc that lands near `to`. It bounces and goes off
   * when the fuse runs out, just like the player's own.
   */
  lob(from: THREE.Vector3, to: THREE.Vector3, info: ThrownInfo): void {
    const g = 9.8;
    const flat = Math.hypot(to.x - from.x, to.z - from.z);
    const tFlight = clamp(flat / 13, 0.7, 2.2);
    const vel = new THREE.Vector3((to.x - from.x) / tFlight, (to.y - from.y) / tFlight + 0.5 * g * tFlight, (to.z - from.z) / tFlight);
    const mesh = new THREE.Mesh(this.grenadeGeo, this.grenadeMat);
    mesh.position.copy(from);
    this.projectileGroup.add(mesh);
    this.projectiles.push({ pos: from.clone(), vel, gravity: g, dmg: info.damage, type: info.type, owner: 'enemy', weapon: null, mesh, life: tFlight + 0.45, stuck: false, grenade: { ...info, fuse: tFlight + 0.45 } });
  }

  spawnProjectile(pos: THREE.Vector3, vel: THREE.Vector3, gravity: number, dmg: number, type: DamageType, owner: 'player' | 'enemy', weapon: WeaponDef | null): void {
    const bolt = owner === 'player' ? (weapon?.bolt ?? 'harpoon') : null;
    const mesh =
      bolt === 'nail'
        ? new THREE.Mesh(this.nailGeo, this.harpoonMat)
        : bolt === 'plasma'
          ? new THREE.Mesh(this.plasmaGeo, this.plasmaMat)
          : bolt === 'rocket'
            ? new THREE.Mesh(this.rocketGeo, this.rocketMat)
            : bolt === 'harpoon'
              ? new THREE.Mesh(this.harpoonGeo, this.harpoonMat)
              : new THREE.Mesh(this.boltGeo, this.boltMat);
    mesh.position.copy(pos);
    this.projectileGroup.add(mesh);
    this.projectiles.push({ pos: pos.clone(), vel: vel.clone(), gravity, dmg, type, owner, weapon, mesh, life: owner === 'player' ? 4 : 3, stuck: false });
  }

  private updateProjectiles(dt: number): void {
    const host = this.host;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i]!;
      p.life -= dt;
      if (p.life <= 0) {
        if (p.grenade) host.explode(p.pos.clone(), p.grenade, p.owner);
        this.projectileGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }
      if (p.stuck) continue;
      if (p.grenade) {
        this.updateGrenade(p, dt);
        continue;
      }
      const under = p.pos.y < host.waterLevel;
      // Water drag (harpoons keep going, bolts fizzle).
      if (under) {
        if (p.owner === 'enemy') p.life = Math.min(p.life, 0.05);
        p.vel.multiplyScalar(1 - Math.min(1, dt * 0.6));
        p.vel.y -= p.gravity * 0.15 * dt;
      } else p.vel.y -= p.gravity * dt;
      const speed = p.vel.length();
      const step = speed * dt;
      const d = tmp.copy(p.vel).divideScalar(speed || 1);
      const wasAbove = p.pos.y >= host.waterLevel;
      // Hit tests along the step
      let hitDist = step;
      let kind: 'none' | 'wall' | 'enemy' | 'player' | 'ground' = 'none';
      let enemyHit: ReturnType<EnemyManager['raycast']> = null;
      const wall = host.world.raycast(p.pos.x, p.pos.y, p.pos.z, d.x, d.y, d.z, step);
      if (wall) {
        hitDist = wall.dist;
        kind = 'wall';
      }
      const g = rayGround(p.pos, d, hitDist);
      if (g !== null && g < hitDist) {
        hitDist = g;
        kind = 'ground';
      }
      if (p.owner === 'player') {
        enemyHit = host.enemies.raycast(p.pos, d, hitDist);
        if (enemyHit) {
          hitDist = enemyHit.dist;
          kind = 'enemy';
        }
      } else {
        // sample along step for player body
        for (let t = 0; t <= hitDist; t += 0.25) {
          if (host.playerContains(tmp2.copy(p.pos).addScaledVector(d, t))) {
            hitDist = t;
            kind = 'player';
            break;
          }
        }
      }
      p.pos.addScaledVector(d, hitDist);
      p.mesh.position.copy(p.pos);
      p.mesh.lookAt(tmp2.copy(p.pos).add(d));
      if (wasAbove && p.pos.y < host.waterLevel) host.effects.splash(new THREE.Vector3(p.pos.x, host.waterLevel, p.pos.z), 0.4);
      if (p.pos.y < host.waterLevel && Math.random() < dt * 20) host.effects.bubbles(p.pos.clone(), 1);
      if (p.weapon?.bolt === 'rocket' && Math.random() < dt * 40) host.effects.dust(p.pos.clone(), tmp2.set(-d.x, -d.y, -d.z).clone());
      if (p.weapon?.explosive && kind !== 'none') {
        if (kind === 'enemy' && enemyHit) host.hitEnemy(enemyHit.enemy, p.weapon, enemyHit.part, enemyHit.point, p.pos.clone().addScaledVector(d, -5));
        host.explode(p.pos.clone().addScaledVector(d, -0.3), { damage: p.weapon.explosive.damage, type: 'ballistic', radius: p.weapon.explosive.radius, fuse: 0, effect: 'frag' });
        this.projectileGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }
      if (kind === 'enemy' && enemyHit && p.weapon) {
        host.hitEnemy(enemyHit.enemy, p.weapon, enemyHit.part, enemyHit.point, p.pos.clone().addScaledVector(d, -5));
        this.projectileGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
      } else if (kind === 'player') {
        host.hitPlayer(p.dmg, p.type, p.pos.clone().addScaledVector(d, -3));
        this.projectileGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
      } else if (kind === 'wall' || kind === 'ground') {
        if (p.owner === 'player' && p.weapon?.bolt === 'plasma') {
          host.effects.sparks(p.pos.clone(), new THREE.Vector3(-d.x, -d.y, -d.z));
          this.projectileGroup.remove(p.mesh);
          this.projectiles.splice(i, 1);
        } else if (p.owner === 'player') {
          p.stuck = true;
          p.life = 8;
          sfx.impact(wall?.collider.material ?? 'ground', p.pos);
          host.effects.dust(p.pos.clone(), new THREE.Vector3(-d.x, -d.y, -d.z));
        } else {
          host.effects.sparks(p.pos.clone(), new THREE.Vector3(-d.x, -d.y, -d.z));
          this.projectileGroup.remove(p.mesh);
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  /** Armed mines and sea bombs go off when an enemy comes close. */
  private proximity(p: Projectile, dt: number): boolean {
    if (p.arm === undefined) return false;
    p.arm -= dt;
    if (p.arm > 0) return false;
    const r = p.grenade!.effect === 'seabomb' ? 5 : 2.6;
    for (const e of this.host.enemies.list) if (e.alive && e.center.distanceTo(p.pos) < r) return true;
    // Blink while armed.
    const m = p.mesh as THREE.Mesh;
    if (m.material === this.mineMat) this.mineMat.emissive.setRGB(Math.sin(p.life * 6) > 0.6 ? 0.9 : 0.2, 0.05, 0.05);
    return false;
  }

  /** Bouncing grenade physics (fuse handled by `life`). */
  private updateGrenade(p: Projectile, dt: number): void {
    const host = this.host;
    if (this.proximity(p, dt)) {
      p.life = 0.001;
      return;
    }
    if (p.grenade!.effect === 'mine' && p.vel.lengthSq() < 0.01 && (p.arm ?? 0) <= 0) return;
    if (p.grenade!.effect === 'seabomb' && p.pos.y < host.waterLevel) {
      // Sinks slowly and settles on the bottom.
      p.vel.multiplyScalar(1 - Math.min(1, dt * 3));
      p.vel.y = Math.max(p.vel.y - 1.5 * dt, -1.2);
      const g = groundY(p.pos.x, p.pos.z);
      p.pos.addScaledVector(p.vel, dt);
      if (p.pos.y < g + 0.2) {
        p.pos.y = g + 0.2;
        p.vel.set(0, 0, 0);
      }
      p.mesh.position.copy(p.pos);
      return;
    }
    const under = p.pos.y < host.waterLevel;
    p.vel.y -= (under ? 2 : p.gravity) * dt;
    if (under) p.vel.multiplyScalar(1 - Math.min(1, dt * 2.5));
    const speed = p.vel.length();
    if (speed < 1e-3) return;
    const d = tmp.copy(p.vel).divideScalar(speed);
    const step = speed * dt;
    const wasAbove = !under;
    const wall = host.world.raycast(p.pos.x, p.pos.y, p.pos.z, d.x, d.y, d.z, step + 0.07);
    const g = rayGround(p.pos, d, step + 0.07);
    if (wall && (g === null || wall.dist <= g)) {
      p.pos.addScaledVector(d, Math.max(0, wall.dist - 0.07));
      const n = tmp2.set(wall.nx, wall.ny, wall.nz);
      if (p.grenade?.effect === 'mine' && n.y > 0.5) {
        p.vel.set(0, 0, 0);
        p.mesh.rotation.set(0, 0, 0);
        p.mesh.position.copy(p.pos);
        return;
      }
      p.vel.addScaledVector(n, -2 * p.vel.dot(n)).multiplyScalar(0.4);
      if (speed > 3) sfx.impact(wall.collider.material ?? 'metal', p.pos);
    } else if (g !== null) {
      p.pos.addScaledVector(d, Math.max(0, g - 0.07));
      if (p.grenade?.effect === 'mine') {
        p.vel.set(0, 0, 0);
        p.mesh.rotation.set(0, 0, 0);
        p.mesh.position.copy(p.pos);
        return;
      }
      p.vel.y = Math.abs(p.vel.y) * 0.35;
      p.vel.x *= 0.6;
      p.vel.z *= 0.6;
    } else p.pos.addScaledVector(d, step);
    // Contact fuse vs enemies (impact grenades) – fragmentation grenades just bounce off.
    if (wasAbove && p.pos.y < host.waterLevel) host.effects.splash(new THREE.Vector3(p.pos.x, host.waterLevel, p.pos.z), 0.3);
    p.mesh.position.copy(p.pos);
    p.mesh.rotation.x += dt * speed * 2;
    p.mesh.rotation.z += dt * speed;
  }

  /** Viewmodel animation (render rate). */
  animate(dt: number, p: { bobPhase: number; bobAmp: number; sprinting: boolean; lookX: number; lookY: number; landDip: number; underwater: boolean }): void {
    const g = this.vm.group;
    this.sway.x = damp(this.sway.x, clamp(-p.lookX * 4, -0.05, 0.05), 8, dt);
    this.sway.y = damp(this.sway.y, clamp(p.lookY * 4, -0.05, 0.05), 8, dt);
    const ads = this.ads;
    const hipX = this.melee ? 0.28 : 0.2,
      hipY = -0.2,
      hipZ = -0.42;
    const adsX = 0,
      adsY = -(this.vm.sight ?? 0.115),
      adsZ = -0.32;
    const bob = Math.sin(p.bobPhase * 2) * 0.012 * p.bobAmp * (1 - ads * 0.8);
    const bobX = Math.cos(p.bobPhase) * 0.016 * p.bobAmp * (1 - ads * 0.8);
    const sprintDrop = p.sprinting ? 1 : 0;
    const sw = this.switchT > 0 ? this.switchT / 0.35 : 0;
    const rl = this.reloadT > 0 ? Math.sin(Math.min(1, 1 - this.reloadT / Math.max(0.01, this.current.reloadTime)) * Math.PI) : 0;
    g.position.set(
      hipX + (adsX - hipX) * ads + bobX + this.sway.x,
      hipY + (adsY - hipY) * ads + bob + this.sway.y - sprintDrop * 0.05 - sw * 0.3 - rl * 0.12 - p.landDip * 0.2,
      hipZ + (adsZ - hipZ) * ads + this.kick * 1.2,
    );
    g.rotation.set(this.kick * 3 + rl * 0.6 - sprintDrop * 0.3, sprintDrop * 0.5, rl * 0.4 + sprintDrop * 0.2);
    if (this.melee && this.swingT > 0) {
      this.swingT -= dt;
      const s = Math.sin((1 - this.swingT / 0.32) * Math.PI);
      if (this.vm.extra?.r) {
        const r = this.vm.extra?.r;
        if (r) r.position.z = -s * 0.25;
      } else {
        g.rotation.x -= s * 0.9;
        g.rotation.z -= s * 0.5;
        g.position.x -= s * 0.15;
      }
    }
    // Slide / bolt kicks back on a shot; the magazine drops out and back in during a reload.
    const slide = this.vm.extra?.slide;
    if (slide?.userData.rest) slide.position.z = (slide.userData.rest as THREE.Vector3).z + Math.max(0, this.flashT) * 0.4;
    const magPart = this.vm.extra?.mag;
    if (magPart?.userData.rest) magPart.position.y = (magPart.userData.rest as THREE.Vector3).y - rl * 0.09;
    // Harpoon: hide the spear while empty
    const spear = this.vm.extra?.spear;
    if (spear) spear.visible = this.mag > 0 || this.reloadT > 0.4;
    this.flashT -= dt;
    this.flash.visible = this.flashT > 0 && !p.underwater;
    if (this.flash.visible) this.flash.rotation.z = Math.random() * Math.PI;
  }

  clear(): void {
    for (const p of this.projectiles) this.projectileGroup.remove(p.mesh);
    this.projectiles = [];
  }
}
