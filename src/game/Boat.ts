/**
 * Skärvan in motion: throttle/rudder driving, buoyancy on the waves with
 * visual pitch and roll, hull collision probes against the city and the sea
 * floor, and parked deck colliders the player can walk on.
 *
 * The boat lives in `state.boat` (x, z, yaw, hp fraction, upgrades, cargo).
 * While driving, the player is seated at the helm (Game keeps the body there);
 * while parked, the deck is a set of moving colliders like a floater.
 */
import * as THREE from 'three';
import type { BoatState } from '../state/GameState';
import { boatStats } from '../data/boat';
import { skarvanColliders, skarvanModel, HELM, DECK_Y, type SkarvanModel } from '../render/models/boat';
import type { Collider, CollisionWorld, AABB } from './physics';
import { waveHeight } from '../render/Water';
import { groundY } from '../world/City';
import { clamp, damp, wrapAngle } from '../core/math';

export interface BoatControls {
  throttle: number;
  steer: number;
  boost: boolean;
}

export interface BoatEnv {
  water: number;
  time: number;
  /** Storm intensity 0–1: bigger waves. */
  storm: number;
  perk: { speed: number; armor: number };
}

/** Hull probe points along the keel (local z) with half-widths. */
const PROBES: [number, number][] = [
  [-4.1, 0.5],
  [-2.6, 1.2],
  [0, 1.4],
  [2.6, 1.4],
  [4.0, 1.3],
];
/** Sea floor clearance needed under the keel. */
export const DRAFT = 0.75;

export class Boat {
  readonly group = new THREE.Group();
  model: SkarvanModel;
  driving = false;
  /** Signed forward speed (m/s). */
  speed = 0;
  /** Sideways drift (m/s, local +x). */
  drift = 0;
  y = 0;
  pitch = 0;
  roll = 0;
  /** Movement last step (for riding the parked deck). */
  readonly delta = new THREE.Vector3();
  private colliders: { local: AABB; c: Collider }[] = [];
  private bump = 0;
  /** Was the last obstacle the sea floor (vs. a structure)? */
  hitGround = false;

  constructor(
    private world: CollisionWorld,
    public state: BoatState,
  ) {
    this.model = skarvanModel(state.upgrades);
    this.group.add(this.model.root);
    this.y = 0;
  }

  get stats() {
    return boatStats(this.state.upgrades);
  }

  /** Rebuild the model after an upgrade (anchors are recreated – callers re-register interactables). */
  rebuild(): void {
    this.group.remove(this.model.root);
    this.model.root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.model = skarvanModel(this.state.upgrades);
    this.group.add(this.model.root);
    this.place();
  }

  get forward(): THREE.Vector3 {
    return new THREE.Vector3(-Math.sin(this.state.yaw), 0, -Math.cos(this.state.yaw));
  }

  /** Boat-local point → world (ignores pitch/roll, good enough for seats and probes). */
  toWorld(lx: number, ly: number, lz: number, out = new THREE.Vector3()): THREE.Vector3 {
    const c = Math.cos(this.state.yaw),
      s = Math.sin(this.state.yaw);
    return out.set(this.state.x + lx * c + lz * s, this.y + ly, this.state.z - lx * s + lz * c);
  }

  /** Where the driver's feet are. */
  helmPos(out = new THREE.Vector3()): THREE.Vector3 {
    return this.toWorld(HELM[0], HELM[1], HELM[2], out);
  }

  /** Can the hull be at (x, z, yaw)? Returns the obstacle point if not. */
  blocked(x: number, z: number, yaw: number, water: number): { x: number; z: number; ground: boolean } | null {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const box: AABB = { minX: 0, maxX: 0, minY: water - 0.35, maxY: water + 1.1, minZ: 0, maxZ: 0 };
    const hits: Collider[] = [];
    for (const [lz, hw] of PROBES) {
      const px = x + lz * s,
        pz = z + lz * c;
      if (groundY(px, pz) > water - DRAFT) return { x: px, z: pz, ground: true };
      box.minX = px - hw * 0.8;
      box.maxX = px + hw * 0.8;
      box.minZ = pz - hw * 0.8;
      box.maxZ = pz + hw * 0.8;
      this.world.query(box, hits);
      for (const h of hits) if (!this.colliders.some((o) => o.c === h)) return { x: (h.minX + h.maxX) / 2, z: (h.minZ + h.maxZ) / 2, ground: false };
    }
    return null;
  }

  /**
   * One simulation step. `controls` is null when nobody drives. Returns the
   * impact speed if the hull struck something this step (for damage), else 0.
   */
  update(dt: number, controls: BoatControls | null, env: BoatEnv): number {
    const st = this.state;
    const stats = boatStats(st.upgrades, env.perk);
    const ox = st.x,
      oy = this.y,
      oz = st.z;
    let impact = 0;
    if (controls && st.hp > 0) {
      const top = stats.topSpeed * (controls.boost ? 1.25 : 1);
      const want = controls.throttle >= 0 ? controls.throttle * top : controls.throttle * top * 0.35;
      const rate = (Math.sign(want - this.speed) === Math.sign(this.speed) || Math.abs(this.speed) < 0.5 ? stats.accel : stats.accel * 1.6) * (controls.boost ? 1.3 : 1);
      this.speed += clamp(want - this.speed, -rate * dt, rate * dt);
      // Rudder works better with way on; reversing flips it.
      const auth = clamp(Math.abs(this.speed) / 4, 0.3, 1) * (this.speed < -0.2 ? -1 : 1);
      const turn = -controls.steer * 0.85 * auth;
      st.yaw = wrapAngle(st.yaw + turn * dt);
      this.drift = damp(this.drift, controls.steer * this.speed * 0.08, 3, dt);
    } else {
      this.speed = damp(this.speed, 0, 0.7, dt);
      this.drift = damp(this.drift, 0, 1, dt);
    }
    // Water drag at speed
    this.speed -= this.speed * Math.abs(this.speed) * 0.004 * dt;
    const f = this.forward;
    const rx = Math.cos(st.yaw),
      rz = -Math.sin(st.yaw);
    const nx = st.x + (f.x * this.speed + rx * this.drift) * dt,
      nz = st.z + (f.z * this.speed + rz * this.drift) * dt;
    if (Math.abs(this.speed) > 0.01 || Math.abs(this.drift) > 0.01) {
      const hit = this.blocked(nx, nz, st.yaw, env.water);
      if (hit) {
        impact = Math.abs(this.speed);
        this.hitGround = hit.ground;
        this.speed = -this.speed * 0.3;
        this.drift = 0;
        // Shove away from the obstacle so we don't stay wedged.
        const ax = st.x - hit.x,
          az = st.z - hit.z,
          al = Math.hypot(ax, az) || 1;
        const px = st.x + (ax / al) * 0.15,
          pz = st.z + (az / al) * 0.15;
        if (!this.blocked(px, pz, st.yaw, env.water)) {
          st.x = px;
          st.z = pz;
        }
        if (this.bump > 0) impact = 0; // one hit per contact
        this.bump = 0.6;
      } else {
        st.x = nx;
        st.z = nz;
      }
    }
    this.bump = Math.max(0, this.bump - dt);
    // Buoyancy: average of bow/stern/sides, smoothed; pitch and roll from the slope.
    const scale = 1 + env.storm * 1.6;
    const sample = (lx: number, lz: number) => {
      const c = Math.cos(st.yaw),
        s = Math.sin(st.yaw);
      return waveHeight(st.x + lx * c + lz * s, st.z - lx * s + lz * c, env.time, scale);
    };
    const bow = sample(0, -3.5),
      stern = sample(0, 3.5),
      port = sample(-1.3, 0),
      star = sample(1.3, 0);
    // At low tide a moored hull settles on the mud instead of sinking into it.
    const surf = Math.max(env.water + (bow + stern + port + star) * 0.25 * 0.8, groundY(st.x, st.z) + DRAFT - 0.2);
    const lift = Math.min(0.25, Math.max(0, this.speed) * 0.012);
    this.y = this.y === 0 ? surf : damp(this.y, surf + lift, 6, dt);
    this.pitch = damp(this.pitch, Math.atan2(bow - stern, 7) * 0.8 + Math.max(0, this.speed) * 0.006, 5, dt);
    this.roll = damp(this.roll, Math.atan2(star - port, 2.6) * 0.8 + (controls ? -controls.steer * Math.min(1, Math.abs(this.speed) / 10) * 0.08 : 0), 5, dt);
    this.delta.set(st.x - ox, this.y - oy, st.z - oz);
    this.place();
    this.syncColliders();
    return impact;
  }

  /** Apply transform to the model. */
  place(): void {
    const st = this.state;
    this.model.root.position.set(st.x, this.y, st.z);
    this.model.root.rotation.set(0, st.yaw, 0);
    this.model.body.rotation.set(this.pitch, 0, this.roll, 'YXZ');
    this.model.prop.rotation.z += this.speed * 0.6;
  }

  /** Deck colliders exist only while parked (the seated driver needs none). */
  setDriving(on: boolean): void {
    this.driving = on;
    this.syncColliders();
  }

  private syncColliders(): void {
    const want = !this.driving && this.state.hp > 0;
    if (!want) {
      for (const c of this.colliders) this.world.remove(c.c);
      this.colliders = [];
      return;
    }
    if (!this.colliders.length) {
      for (const l of skarvanColliders()) this.colliders.push({ local: l, c: this.world.add({ ...l }, { material: 'wood' }) });
    }
    const st = this.state;
    const c = Math.cos(st.yaw),
      s = Math.sin(st.yaw);
    for (const { local: l, c: col } of this.colliders) {
      const cx = (l.minX + l.maxX) / 2,
        cz = (l.minZ + l.maxZ) / 2,
        hw = (l.maxX - l.minX) / 2,
        hd = (l.maxZ - l.minZ) / 2;
      const ew = hw * Math.abs(c) + hd * Math.abs(s),
        ed = hw * Math.abs(s) + hd * Math.abs(c);
      const wx = st.x + cx * c + cz * s,
        wz = st.z - cx * s + cz * c;
      this.world.update(col, { minX: wx - ew, maxX: wx + ew, minY: this.y + l.minY, maxY: this.y + l.maxY, minZ: wz - ed, maxZ: wz + ed });
    }
  }

  owns(c: Collider | null): boolean {
    return !!c && this.colliders.some((x) => x.c === c);
  }

  /** Put the boat somewhere (towing, fast travel) and settle it. */
  teleport(x: number, z: number, yaw: number, water: number): void {
    this.state.x = x;
    this.state.z = z;
    this.state.yaw = yaw;
    this.speed = this.drift = 0;
    this.y = water;
    this.place();
    this.syncColliders();
  }

  /** Damage the hull by raw `amount` hit points; returns the fraction lost. */
  damage(amount: number, perkArmor = 0): number {
    const stats = boatStats(this.state.upgrades, { speed: 0, armor: perkArmor });
    const lost = (amount * (1 - stats.armor)) / stats.maxHp;
    this.state.hp = Math.max(0, this.state.hp - lost);
    return lost;
  }

  /** Is the point (feet) standing on the parked deck area? */
  onDeck(x: number, y: number, z: number): boolean {
    const st = this.state;
    const c = Math.cos(st.yaw),
      s = Math.sin(st.yaw);
    const dx = x - st.x,
      dz = z - st.z;
    const lx = dx * c - dz * s,
      lz = dx * s + dz * c;
    return Math.abs(lx) < 1.5 && lz > -4.4 && lz < 4.3 && Math.abs(y - (this.y + DECK_Y)) < 0.6;
  }

  dispose(): void {
    for (const c of this.colliders) this.world.remove(c.c);
    this.colliders = [];
    this.group.remove(this.model.root);
  }
}
