/**
 * First-person movement: walking, sprinting, crouching, jumping (with coyote
 * time and jump buffering), swimming at the surface and free 3D diving.
 * Pure gameplay logic – it reads Input and moves a Mover; the camera rig
 * reads the results (eye height, bob, landing dip) for presentation.
 */
import { moveCharacter, type CollisionWorld, type Mover } from './physics';
import type { Input } from '../input/Input';
import { clamp, damp } from '../core/math';

export type MoveMode = 'ground' | 'air' | 'swim' | 'dive';

export const PLAYER_TUNING = {
  walk: 4.3,
  sprint: 7.0,
  crouch: 2.1,
  aimMul: 0.6,
  accelGround: 14,
  accelAir: 3.2,
  gravity: 19,
  jumpVel: 6.2,
  coyote: 0.12,
  jumpBuffer: 0.14,
  standHeight: 1.75,
  crouchHeight: 1.1,
  eyeOffset: 0.12,
  swimSpeed: 3.1,
  swimSprint: 4.6,
  diveSpeed: 3.4,
  /** Depth (water above feet) at which you start swimming. */
  swimDepth: 1.15,
};

export class PlayerController {
  readonly body: Mover = { x: 0, y: 2, z: 0, vx: 0, vy: 0, vz: 0, radius: 0.35, height: PLAYER_TUNING.standHeight, grounded: false, ground: null };
  yaw = 0;
  pitch = 0;
  mode: MoveMode = 'air';
  crouching = false;
  sprinting = false;
  aiming = false;
  /** Smoothed eye height above feet. */
  eye = PLAYER_TUNING.standHeight - PLAYER_TUNING.eyeOffset;
  /** Head-bob phase and amplitude (presentation). */
  bobPhase = 0;
  bobAmp = 0;
  landDip = 0;
  /** Water surface height at the player this step. */
  waterY = -100;
  /** Is the camera/head underwater? */
  headUnder = false;
  /** Speed multiplier from encumbrance, leg damage, etc. */
  speedMul = 1;
  /** Extra swim/dive speed multiplier (perks, wetsuit). */
  swimMul = 1;
  /** Reported once per landing: fall speed (for fall damage + sounds). */
  onLand: ((speed: number) => void) | null = null;
  onStep: (() => void) | null = null;
  onSplash: ((strength: number) => void) | null = null;
  /** Can't move (dialogue, menus). */
  frozen = false;
  /** Seated (boat helm): look only; the owner positions the body. */
  seated = false;
  seaFloor = -40;
  private coyote = 0;
  private jumpBuf = 0;
  private stepAcc = 0;
  private wasInWater = false;
  /** Active ledge climb (mantle) animation. */
  private mantle: { t: number; dur: number; x0: number; y0: number; z0: number; x1: number; y1: number; z1: number } | null = null;
  onMantle: (() => void) | null = null;

  constructor(private world: CollisionWorld) {}

  setPosition(x: number, y: number, z: number): void {
    Object.assign(this.body, { x, y, z, vx: 0, vy: 0, vz: 0 });
  }

  get eyeY(): number {
    return this.body.y + this.eye;
  }

  /** Feet depth below the water surface (positive when submerged). */
  get depth(): number {
    return this.waterY - this.body.y;
  }

  update(input: Input, dt: number, waterY: number): void {
    const T = PLAYER_TUNING;
    const b = this.body;
    this.waterY = waterY;

    // Look
    const look = input.consumeLook();
    if (!this.frozen) {
      this.yaw -= look.x;
      this.pitch = clamp(this.pitch - look.y, -1.5, 1.5);
    }
    const mx = this.frozen ? 0 : input.move.x;
    const my = this.frozen ? 0 : input.move.y;
    if (this.seated) {
      Object.assign(b, { vx: 0, vy: 0, vz: 0, grounded: true });
      this.mode = 'ground';
      this.mantle = null;
      this.crouching = this.sprinting = false;
      this.aiming = !this.frozen && input.down('aim');
      this.bobAmp = 0;
      this.headUnder = false;
      this.wasInWater = false;
      return;
    }

    if (this.mantle) {
      this.updateMantle(dt);
      this.waterY = waterY;
      this.headUnder = b.y + this.eye < waterY - 0.05;
      return;
    }

    // Mode selection
    const depth = waterY - b.y;
    const inWater = depth > T.swimDepth && !b.grounded ? true : depth > T.swimDepth + 0.3;
    if (inWater && !this.wasInWater && b.vy < -3) this.onSplash?.(Math.min(1, -b.vy / 12));
    this.wasInWater = inWater;
    if (inWater) {
      if (this.mode !== 'dive' && this.mode !== 'swim') this.mode = 'swim';
    } else {
      this.mode = b.grounded ? 'ground' : 'air';
    }

    if (input.pressed('jump')) this.jumpBuf = T.jumpBuffer;
    else this.jumpBuf = Math.max(0, this.jumpBuf - dt);

    const sin = Math.sin(this.yaw),
      cos = Math.cos(this.yaw);
    // forward = -Z rotated by yaw
    const fx = -sin,
      fz = -cos,
      rx = cos,
      rz = -sin;

    // Ledge climb: jump toward a ledge (also climbs out of the water onto rafts and piers).
    if (!this.frozen && this.jumpBuf > 0 && this.mode !== 'dive' && this.tryMantle(fx, fz)) {
      this.jumpBuf = 0;
      return;
    }

    this.aiming = input.down('aim');

    if (this.mode === 'swim' || this.mode === 'dive') {
      this.crouching = false;
      this.sprinting = input.down('sprint') && my > 0.3;
      const wantDive = input.down('crouch') || (this.mode === 'dive' && this.pitch < -0.25 && my > 0.1);
      if (this.mode === 'swim' && wantDive) this.mode = 'dive';
      let speed = (this.sprinting ? T.swimSprint : T.swimSpeed) * this.speedMul * this.swimMul;
      if (this.mode === 'dive') {
        speed = T.diveSpeed * this.speedMul * this.swimMul * (this.sprinting ? 1.35 : 1);
        // Swim where you look.
        const cp = Math.cos(this.pitch),
          sp = Math.sin(this.pitch);
        const tvx = (fx * cp * my + rx * mx) * speed;
        const tvz = (fz * cp * my + rz * mx) * speed;
        let tvy = sp * my * speed;
        if (input.down('jump')) tvy += speed * 0.9;
        if (input.down('crouch')) tvy -= speed * 0.9;
        // gentle buoyancy when idle
        if (Math.abs(my) < 0.1 && !input.down('crouch')) tvy += 0.35;
        const k = 1 - Math.exp(-4 * dt);
        b.vx += (tvx - b.vx) * k;
        b.vz += (tvz - b.vz) * k;
        b.vy += (tvy - b.vy) * k;
        // surface?
        if (b.y + this.eye > waterY - 0.05 && b.vy > -0.2 && !input.down('crouch')) {
          this.mode = 'swim';
        }
      } else {
        // Surface swimming: hold eye just above the water, bobbing with waves.
        const k = 1 - Math.exp(-5 * dt);
        b.vx += ((fx * my + rx * mx) * speed - b.vx) * k;
        b.vz += ((fz * my + rz * mx) * speed - b.vz) * k;
        const targetY = waterY - (this.eye - 0.18);
        b.vy += ((targetY - b.y) * 6 - b.vy) * Math.min(1, 8 * dt);
        if (this.jumpBuf > 0 && depth < T.swimDepth + 0.6) {
          // climb out / hop at the surface
          b.vy = T.jumpVel * 0.85;
          this.jumpBuf = 0;
        }
      }
      b.grounded = false;
      moveCharacter(this.world, b, dt, 0.6, this.seaFloor);
      if (b.grounded && depth < T.swimDepth) this.mode = 'ground';
    } else {
      // Crouch toggle (touch-friendly) – crouch held on keyboard behaves as toggle press too.
      if (input.pressed('crouch')) this.crouching = this.crouching ? !this.canStand() : true;
      this.sprinting = input.down('sprint') && my > 0.3 && !this.crouching && !this.aiming;
      if (this.sprinting && this.crouching && this.canStand()) this.crouching = false;
      else if (this.crouching) this.sprinting = false;
      let speed = this.crouching ? T.crouch : this.sprinting ? T.sprint : T.walk;
      if (this.aiming) speed *= T.aimMul;
      speed *= this.speedMul;
      // Wading slows you down.
      if (depth > 0.2) speed *= clamp(1 - (depth - 0.2) * 0.45, 0.45, 1);
      const tvx = (fx * my + rx * mx) * speed;
      const tvz = (fz * my + rz * mx) * speed;
      const accel = b.grounded ? T.accelGround : T.accelAir;
      b.vx = damp(b.vx, tvx, accel, dt);
      b.vz = damp(b.vz, tvz, accel, dt);
      if (b.grounded) this.coyote = T.coyote;
      else this.coyote = Math.max(0, this.coyote - dt);
      if (this.jumpBuf > 0 && this.coyote > 0 && !this.crouching) {
        b.vy = T.jumpVel;
        b.grounded = false;
        this.coyote = 0;
        this.jumpBuf = 0;
      }
      b.vy -= T.gravity * dt;
      if (depth > 0.5) b.vy *= 1 - Math.min(1, dt * 2.5); // water drag when wading/falling in
      const fallSpeed = -b.vy;
      const wasGrounded = b.grounded;
      moveCharacter(this.world, b, dt, 0.45, this.seaFloor);
      if (b.grounded && !wasGrounded && fallSpeed > 2) {
        this.landDip = Math.min(0.35, fallSpeed * 0.025);
        this.onLand?.(fallSpeed);
      }
    }

    // Height & eye smoothing
    const targetH = this.crouching ? T.crouchHeight : T.standHeight;
    b.height = targetH;
    this.eye = damp(this.eye, targetH - T.eyeOffset, 12, dt);
    this.landDip = damp(this.landDip, 0, 8, dt);

    // Head bob + footsteps
    const hs = Math.hypot(b.vx, b.vz);
    const onFoot = this.mode === 'ground' && hs > 0.5;
    this.bobAmp = damp(this.bobAmp, onFoot ? Math.min(1, hs / T.sprint) : 0, 10, dt);
    if (onFoot) {
      this.bobPhase += hs * dt * 1.9;
      this.stepAcc += hs * dt;
      const stride = this.sprinting ? 2.2 : 1.7;
      if (this.stepAcc > stride) {
        this.stepAcc = 0;
        this.onStep?.();
      }
    }
    this.headUnder = b.y + this.eye < waterY - 0.05;
  }

  /**
   * Look for a climbable ledge in front: a wall at chest height and free
   * standing room on top, within reach (higher reach from the water).
   */
  private tryMantle(fx: number, fz: number): boolean {
    const b = this.body;
    const swim = this.mode === 'swim';
    const reach = swim ? 2.5 : 1.75;
    const minRise = swim ? 0.3 : 0.75;
    // Something solid ahead?
    const ahead = this.world.raycast(b.x, b.y + (swim ? 1.2 : 0.6), b.z, fx, 0, fz, b.radius + 0.6);
    if (!ahead && !swim) return false;
    const px = b.x + fx * (b.radius + 0.55),
      pz = b.z + fz * (b.radius + 0.55);
    const top = b.y + reach;
    const down = this.world.raycast(px, top, pz, 0, -1, 0, reach - minRise);
    if (!down || down.ny < 0.7) return false;
    const ledge = top - down.dist;
    const r = b.radius * 0.9;
    const room = this.world.query({ minX: px - r, minY: ledge + 0.05, minZ: pz - r, maxX: px + r, maxY: ledge + PLAYER_TUNING.crouchHeight, maxZ: pz + r }, []);
    if (room.length) return false;
    const dur = 0.28 + (ledge - b.y) * 0.12;
    this.mantle = { t: 0, dur, x0: b.x, y0: b.y, z0: b.z, x1: px, y1: ledge + 0.02, z1: pz };
    b.vx = b.vy = b.vz = 0;
    this.onMantle?.();
    return true;
  }

  private updateMantle(dt: number): void {
    const m = this.mantle!;
    const b = this.body;
    m.t += dt;
    const k = Math.min(1, m.t / m.dur);
    // Rise first, then move forward.
    const up = Math.min(1, k / 0.6);
    const fwd = Math.max(0, (k - 0.35) / 0.65);
    b.y = m.y0 + (m.y1 - m.y0) * (1 - (1 - up) * (1 - up));
    b.x = m.x0 + (m.x1 - m.x0) * fwd;
    b.z = m.z0 + (m.z1 - m.z0) * fwd;
    this.landDip = Math.sin(k * Math.PI) * 0.12;
    if (k >= 1) {
      this.mantle = null;
      this.mode = 'ground';
      b.grounded = true;
      b.vy = 0;
    }
  }

  get mantling(): boolean {
    return this.mantle !== null;
  }

  private canStand(): boolean {
    const b = this.body;
    const r = b.radius * 0.9;
    return (
      this.world.query({ minX: b.x - r, minY: b.y + PLAYER_TUNING.crouchHeight, minZ: b.z - r, maxX: b.x + r, maxY: b.y + PLAYER_TUNING.standHeight, maxZ: b.z + r }, [])
        .length === 0
    );
  }

  /** Horizontal speed (for FOV kick, footsteps, stealth noise). */
  get speed(): number {
    return Math.hypot(this.body.vx, this.body.vz);
  }
}
