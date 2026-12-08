/**
 * Furniture, clutter and searchable containers: the kit the world is dressed
 * with (rooftop camps, street junk, furnished interiors, prefab set
 * dressing). Every piece draws itself into a ChunkCtx at (x, y, z, yaw) –
 * y is the floor it stands on, local +Z faces the room / viewer – and
 * returns the flat tops where loose items can lie.
 *
 * Rules the pieces follow:
 *  - Geometry only through the ctx builders; a piece is drawn as a whole into
 *    the chunk that holds its origin (clip rect), colliders likewise.
 *  - Cosmetic randomness comes from a hash of the position, never from the
 *    caller's Rng, so quality settings and clipping never shift what the
 *    caller places afterwards (item and container ids stay the same).
 *  - Returned surfaces never depend on quality: a piece with a surface draws
 *    at least a plain box on Low; small decoration is High/Medium only.
 */
import * as THREE from 'three';
import { GeoBuilder } from '../render/GeoBuilder';
import type { ChunkCtx, ContainerSpec, MatKey } from './ChunkCtx';
import type { ContainerKind } from '../data/types';
import { Rng } from '../core/Rng';
import { pickWorldLoot, type LootTheme } from '../data/worldLoot';
import { proto, type Proto } from '../render/protos';

// ================================================================ core

/** A flat rectangle (centre, size along local X/Z, yaw) loose items can lie on. */
export interface Surface {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  yaw: number;
}

type Axis = 'x' | 'y' | 'z';

const BEV: Partial<Record<MatKey, number>> = { wood: 0.02, metal: 0.025, prop: 0.015, corrugated: 0.04, concrete: 0.04, trim: 0.04 };
const TAU = Math.PI * 2;

/** Rng seeded from a position (cosmetic variation that never touches the caller's stream). */
export function hrng(x: number, y: number, z: number, salt = 0): Rng {
  let h = Math.imul(Math.round(x * 100), 73856093) ^ Math.imul(Math.round(y * 100), 19349663) ^ Math.imul(Math.round(z * 100), 83492791) ^ Math.imul(salt + 1, 2654435761);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return new Rng((h ^ (h >>> 13)) >>> 0);
}

/** Multiply a hex colour's brightness (worn, sun-bleached, dirty variants). */
export function shade(hex: string, f: number): string {
  const c = new THREE.Color(hex).multiplyScalar(f);
  return `#${c.getHexString()}`;
}

let rock: THREE.BufferGeometry | null = null;
const rockGeo = () => (rock ??= new THREE.DodecahedronGeometry(1, 0));

/** Cosmetic variants per prototype kind: instances pick one by position, so a street of crates shares four models. */
export const VARIANTS = 4;

/** Prototype signature: a kind plus the parameters that change its geometry (numbers rounded to mm). */
export function sig(kind: string, ...args: (number | string | boolean | undefined)[]): string {
  return args.length ? `${kind}(${args.map((a) => (typeof a === 'number' ? +a.toFixed(3) : String(a))).join(',')})` : kind;
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * A local frame at (x, y, z) turned by yaw. Every draw call is skipped when
 * the origin lies outside the ctx clip rect, so a piece lands whole in one chunk.
 *
 * With a signature (`sig`) the piece is a prototype instance: the first time a
 * signature (+ variant) is met its geometry is recorded once in local space
 * (render/protos.ts), and every later piece of the same kind only adds an
 * instance to the ctx. Such pieces must draw nothing that depends on their
 * position: cosmetic randomness comes from `rng(salt)` (seeded by the
 * variant), never from `hrng(x, y, z)`. Colliders and surfaces stay in world space.
 */
export class Frame {
  readonly cs: number;
  readonly sn: number;
  readonly on: boolean;
  readonly hi = GeoBuilder.detail;
  /** Cosmetic variant (0 .. variants−1) chosen from the position. */
  readonly variant: number;
  private readonly proto: Proto | null;
  /** Whether draw calls are recorded (into the prototype or, without one, the chunk). */
  private readonly draw: boolean;
  // Drawing origin: the world frame, or the prototype's local frame.
  private readonly dx: number;
  private readonly dy: number;
  private readonly dz: number;
  private readonly dyaw: number;
  private readonly dcs: number;
  private readonly dsn: number;
  constructor(
    readonly ctx: ChunkCtx,
    readonly x: number,
    readonly y: number,
    readonly z: number,
    readonly yaw: number,
    readonly sig?: string,
    variants = 1,
  ) {
    this.cs = Math.cos(yaw);
    this.sn = Math.sin(yaw);
    this.on = ctx.inClip(x, z);
    this.variant = variants > 1 ? hrng(x, y, z, 977).int(0, variants - 1) : 0;
    if (sig) {
      const p = proto(`${sig}#${this.variant}`);
      this.proto = p;
      // The first piece of a kind records it (even when clipped away); later ones only place an instance.
      this.draw = !p.recorded;
      p.recorded = true;
      if (this.on) ctx.piece(p, x, y, z, yaw, 0.92 + hrng(x, y, z, 978).next() * 0.16);
      this.dx = this.dy = this.dz = this.dyaw = 0;
    } else {
      this.proto = null;
      this.draw = this.on;
      this.dx = x;
      this.dy = y;
      this.dz = z;
      this.dyaw = yaw;
    }
    this.dcs = Math.cos(this.dyaw);
    this.dsn = Math.sin(this.dyaw);
  }
  /** Rng for cosmetic choices: per variant for prototype pieces, per position otherwise. */
  rng(salt: number): Rng {
    return this.sig ? new Rng((hashStr(this.sig) ^ Math.imul(salt + 1, 2654435761) ^ Math.imul(this.variant + 7, 40503)) >>> 0) : hrng(this.x, this.y, this.z, salt);
  }
  wx(lx: number, lz: number): number {
    return this.x + lx * this.cs + lz * this.sn;
  }
  wz(lx: number, lz: number): number {
    return this.z - lx * this.sn + lz * this.cs;
  }
  // Drawing-space position of a local point.
  private px(lx: number, lz: number): number {
    return this.dx + lx * this.dcs + lz * this.dsn;
  }
  private pz(lx: number, lz: number): number {
    return this.dz - lx * this.dsn + lz * this.dcs;
  }
  private g(key: MatKey): GeoBuilder {
    return this.proto ? this.proto.sink(key) : this.ctx.prop(key);
  }
  /** Box standing on (lx, ly, lz), extra yaw `rot`. */
  box(key: MatKey, lx: number, ly: number, lz: number, w: number, h: number, d: number, color: string, rot = 0, o: { bevel?: number; jitter?: number; uv?: [number, number] } = {}): this {
    if (!this.draw) return this;
    this.g(key).box(this.px(lx, lz), this.dy + ly, this.pz(lx, lz), w, h, d, { color, rotY: this.dyaw + rot, bevel: o.bevel ?? BEV[key], jitter: o.jitter, uvScale: o.uv });
    return this;
  }
  /** Vertical cylinder / cone standing on (lx, ly, lz). */
  cyl(key: MatKey, lx: number, ly: number, lz: number, r1: number, r2: number, h: number, seg: number, color: string, caps = true): this {
    if (!this.draw) return this;
    this.g(key).cylinder(this.px(lx, lz), this.dy + ly, this.pz(lx, lz), r1, r2, h, seg, color, caps);
    return this;
  }
  private rot(axis: Axis, tilt: number, turn: number): [number, number, number] {
    if (axis === 'y') return [0, this.dyaw + turn, tilt];
    if (axis === 'x') return [0, this.dyaw + turn, Math.PI / 2 + tilt];
    return [0, this.dyaw + turn + Math.PI / 2, Math.PI / 2 + tilt];
  }
  /** Smooth cylinder centred on (lx, ly, lz) along a local axis; `tilt` rolls it about local Z, `turn` yaws it. */
  tube(key: MatKey, lx: number, ly: number, lz: number, r: number, h: number, color: string, axis: Axis = 'y', seg = 12, o: { r2?: number; open?: boolean; tilt?: number; turn?: number; scale?: [number, number, number] } = {}): this {
    if (!this.draw) return this;
    this.g(key).tube(this.px(lx, lz), this.dy + ly, this.pz(lx, lz), r, o.r2 ?? r, h, color, { rot: this.rot(axis, o.tilt ?? 0, o.turn ?? 0), scale: o.scale }, seg, o.open);
    return this;
  }
  /** Capsule centred on (lx, ly, lz) along a local axis. */
  cap(key: MatKey, lx: number, ly: number, lz: number, r: number, len: number, color: string, axis: Axis = 'x', seg = 10, o: { tilt?: number; turn?: number; scale?: [number, number, number]; jitter?: number } = {}): this {
    if (!this.draw) return this;
    this.g(key).capsule(this.px(lx, lz), this.dy + ly, this.pz(lx, lz), r, len, color, { rot: this.rot(axis, o.tilt ?? 0, o.turn ?? 0), scale: o.scale, jitter: o.jitter }, seg);
    return this;
  }
  sph(key: MatKey, lx: number, ly: number, lz: number, r: number, color: string, scale?: [number, number, number], seg = 10, jitter = 0): this {
    if (!this.draw) return this;
    this.g(key).sphere(this.px(lx, lz), this.dy + ly, this.pz(lx, lz), r, color, { scale, rot: [0, this.dyaw, 0], jitter }, seg);
    return this;
  }
  /** Rounded box standing on (lx, ly, lz); `tilt` rolls it about local Z. */
  rb(key: MatKey, lx: number, ly: number, lz: number, w: number, h: number, d: number, r: number, color: string, o: { tilt?: number; turn?: number; seg?: number; jitter?: number } = {}): this {
    if (!this.draw) return this;
    this.g(key).rbox(this.px(lx, lz), this.dy + ly + h / 2, this.pz(lx, lz), w, h, d, r, color, { rot: [0, this.dyaw + (o.turn ?? 0), o.tilt ?? 0], jitter: o.jitter }, o.seg ?? 1);
    return this;
  }
  lathe(key: MatKey, pts: [number, number][], lx: number, ly: number, lz: number, color: string, seg = 12, tilt = 0): this {
    if (!this.draw) return this;
    this.g(key).lathe(pts, this.px(lx, lz), this.dy + ly, this.pz(lx, lz), color, { rot: [0, this.dyaw, tilt] }, seg);
    return this;
  }
  /** Torus centred on (lx, ly, lz): flat (horizontal ring) or upright in the local XY plane (turned by `turn`). */
  ring(key: MatKey, lx: number, ly: number, lz: number, r: number, t: number, color: string, flat: boolean, seg = 12, turn = 0): this {
    if (!this.draw) return this;
    this.g(key).torus(this.px(lx, lz), this.dy + ly, this.pz(lx, lz), r, t, color, { rot: flat ? [Math.PI / 2, 0, 0] : [0, this.dyaw + turn, 0] }, seg);
    return this;
  }
  prism(key: MatKey, lx: number, ly: number, lz: number, w: number, h: number, d: number, color: string, rot = 0, sag = 0): this {
    if (!this.draw) return this;
    this.g(key).prism(this.px(lx, lz), this.dy + ly, this.pz(lx, lz), w, h, d, color, this.dyaw + rot, sag);
    return this;
  }
  /** A rubble chunk (dodecahedron) centred on (lx, ly, lz) with random rotation. */
  rock(key: MatKey, lx: number, ly: number, lz: number, r: number, color: string, j: Rng, flat = 0.6): this {
    // The rng is consumed whether or not anything is drawn, so callers' sequences never depend on it.
    const rot: [number, number, number] = [j.range(0, TAU), j.range(0, TAU), j.range(0, TAU)];
    const scale: [number, number, number] = [r * j.range(0.8, 1.3), r * flat, r * j.range(0.8, 1.3)];
    if (!this.draw) return this;
    this.g(key).geo(rockGeo(), this.px(lx, lz), this.dy + ly, this.pz(lx, lz), color, { rot, scale, jitter: 0.2 });
    return this;
  }
  /** A flat quad lying at height ly (papers, stains, posters on the floor). */
  flat(key: MatKey, lx: number, ly: number, lz: number, w: number, d: number, color: string, rot = 0): this {
    if (!this.draw) return this;
    const c = Math.cos(rot),
      s = Math.sin(rot);
    const p = (u: number, v: number) => {
      const ax = lx + u * c + v * s,
        az = lz - u * s + v * c;
      return [this.px(ax, az), this.dy + ly, this.pz(ax, az)];
    };
    this.g(key).quadAuto(p(-w / 2, d / 2), p(w / 2, d / 2), p(w / 2, -d / 2), p(-w / 2, -d / 2), new THREE.Color(color));
    return this;
  }
  /** A vertical quad facing local +Z (posters, signs on a wall). */
  plate(key: MatKey, lx: number, ly: number, lz: number, w: number, h: number, color: string): this {
    if (!this.draw) return this;
    const p = (u: number, v: number) => [this.px(lx + u, lz), this.dy + ly + v, this.pz(lx + u, lz)];
    this.g(key).quadAuto(p(-w / 2, 0), p(w / 2, 0), p(w / 2, h), p(-w / 2, h), new THREE.Color(color));
    return this;
  }
  /** Collider enclosing the local rectangle [lx0, lx1] × [lz0, lz1] from ly0 to ly1. */
  solid(lx0: number, lz0: number, lx1: number, lz1: number, ly1: number, material = 'wood', ly0 = 0): this {
    if (!this.on) return this;
    let x0 = Infinity,
      x1 = -Infinity,
      z0 = Infinity,
      z1 = -Infinity;
    for (const [a, b] of [[lx0, lz0], [lx1, lz0], [lx0, lz1], [lx1, lz1]] as const) {
      const wx = this.wx(a, b),
        wz = this.wz(a, b);
      x0 = Math.min(x0, wx);
      x1 = Math.max(x1, wx);
      z0 = Math.min(z0, wz);
      z1 = Math.max(z1, wz);
    }
    this.ctx.colliders.push({ box: { minX: x0, minY: this.y + ly0, minZ: z0, maxX: x1, maxY: this.y + ly1, maxZ: z1 }, material });
    return this;
  }
  /** Centred footprint w × d. */
  solidC(w: number, d: number, h: number, material = 'wood', lx = 0, lz = 0): this {
    return this.solid(lx - w / 2, lz - d / 2, lx + w / 2, lz + d / 2, h, material);
  }
  surf(lx: number, ly: number, lz: number, w: number, d: number): Surface {
    return { x: this.wx(lx, lz), y: this.y + ly, z: this.wz(lx, lz), w, d, yaw: this.yaw };
  }
}

// ================================================================ loose items

const idOf = (prefix: string, x: number, y: number, z: number) => `${prefix}:${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`;

/**
 * One loose item (or decor model) at a point; nudged a centimetre if another
 * pickup already has that id. Count defaults to the pool's roll.
 */
export function put(ctx: ChunkCtx, item: string, x: number, y: number, z: number, yaw = 0, count = 1, decor = false): void {
  if (!ctx.inClip(x, z)) return;
  const pre = decor ? 'd' : 'i';
  for (let k = 0; k < 8 && ctx.pickups.some((p) => p.id === idOf(pre, x, y, z)); k++) x += 0.013;
  if (decor) ctx.decor(item, x, y, z, yaw);
  else ctx.item(item, x, y, z, yaw, count);
}

/** A themed item from the world loot pools at a point. */
export function putLoot(ctx: ChunkCtx, theme: LootTheme, x: number, y: number, z: number, rng: Rng, decor = false): void {
  const p = pickWorldLoot(theme, rng.next(), rng.next());
  const yaw = rng.range(0, TAU);
  put(ctx, p.item, x, y, z, yaw, p.count, decor);
}

/**
 * Up to `n` themed items on a surface, ≥ `spacing` apart and `edge` from the
 * rim, random yaw. Consumes a fixed amount of `rng` per attempt so the result
 * never depends on clipping. Returns how many were placed.
 */
export function onSurface(ctx: ChunkCtx, theme: LootTheme, s: Surface, n: number, rng: Rng, o: { decor?: boolean; spacing?: number; edge?: number; item?: string } = {}): number {
  const e = o.edge ?? 0.15,
    sp = o.spacing ?? 0.3;
  const hw = Math.max(0, s.w / 2 - e),
    hd = Math.max(0, s.d / 2 - e);
  const placed: [number, number][] = [];
  const cs = Math.cos(s.yaw),
    sn = Math.sin(s.yaw);
  for (let a = 0; a < n * 3 && placed.length < n; a++) {
    const u = rng.range(-hw, hw),
      v = rng.range(-hd, hd);
    if (placed.some(([pu, pv]) => Math.hypot(pu - u, pv - v) < sp)) continue;
    placed.push([u, v]);
    const x = s.x + u * cs + v * sn,
      z = s.z - u * sn + v * cs;
    if (o.item) {
      const yaw = rng.range(0, TAU);
      put(ctx, o.item, x, s.y, z, yaw, 1, o.decor);
    } else putLoot(ctx, theme, x, s.y, z, rng, o.decor);
  }
  return placed.length;
}

/** `n` themed items on a w × d rectangle centred on (x, y, z). */
export function scatter(ctx: ChunkCtx, theme: LootTheme, x: number, y: number, z: number, w: number, d: number, n: number, rng: Rng, yaw = 0, decor = false): number {
  return onSurface(ctx, theme, { x, y, z, w, d, yaw }, n, rng, { decor, edge: 0.05 });
}

/** Spread up to `n` items over several surfaces (bigger ones get more). */
export function onSurfaces(ctx: ChunkCtx, theme: LootTheme, ss: Surface[], n: number, rng: Rng, decor = false): number {
  let left = n;
  const order = ss.filter((s) => s.w > 0.3 && s.d > 0.3);
  if (!order.length) return 0;
  const area = order.reduce((a, s) => a + s.w * s.d, 0);
  for (const s of order) {
    if (left <= 0) break;
    const k = Math.min(left, Math.max(1, Math.round((n * s.w * s.d) / area)));
    left -= onSurface(ctx, theme, s, k, rng, { decor });
  }
  return n - left;
}

// ================================================================ containers

/** A searchable container with a position-derived id (nudged 10 cm if taken). Returns its top surface, if any. */
export function placeContainer(ctx: ChunkCtx, kind: ContainerKind, loot: string, x: number, y: number, z: number, yaw = 0, locked?: number): Surface | null {
  const id = (px: number) => `w:${px.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`;
  for (let k = 0; k < 6 && ctx.containers.some((c) => c.id === id(x)); k++) x += 0.1;
  ctx.container(kind, loot, x, y, z, yaw, locked);
  return containerSurface(kind, x, y, z, yaw);
}

/** Footprint (w along local X, d along local Z) of each container model – for layout. */
export const CONTAINER_SIZE: Record<ContainerKind, [number, number, number]> = {
  crate: [1.0, 0.8, 1.0],
  locker: [0.6, 1.9, 0.5],
  chest: [1.1, 0.66, 0.62],
  safe: [0.76, 0.95, 0.72],
  desk: [1.4, 0.76, 0.7],
  cabinet: [0.48, 1.32, 0.62],
  fridge: [0.7, 1.75, 0.68],
  toolbox: [0.56, 0.3, 0.26],
  trash: [0.62, 0.95, 0.66],
  bag: [0.75, 0.35, 0.45],
  register: [1.2, 1.2, 0.62],
  medkit: [0.56, 1.12, 0.32],
  ammo: [0.66, 0.4, 0.2],
  suitcase: [0.7, 0.24, 0.48],
  wardrobe: [1.0, 2.05, 0.6],
  barrel: [0.62, 0.9, 0.62],
  mailbox: [0.42, 1.42, 0.32],
  vending: [0.9, 1.86, 0.8],
};

/** Flat top of a container model where items can lie (null if none). */
export function containerSurface(kind: ContainerKind, x: number, y: number, z: number, yaw: number): Surface | null {
  const f = { x, y, z, yaw };
  const s = (lx: number, ly: number, lz: number, w: number, d: number): Surface => ({ x: f.x + lx * Math.cos(yaw) + lz * Math.sin(yaw), y: y + ly, z: f.z - lx * Math.sin(yaw) + lz * Math.cos(yaw), w, d, yaw });
  switch (kind) {
    case 'crate':
      return s(0, 0.8, 0, 0.9, 0.9);
    case 'safe':
      return s(0, 0.95, 0, 0.66, 0.6);
    case 'desk':
      return s(0, 0.76, -0.04, 1.34, 0.6);
    case 'cabinet':
      return s(0, 1.32, 0, 0.42, 0.54);
    case 'register':
      return s(-0.32, 0.95, 0.02, 0.52, 0.56);
    default:
      return null;
  }
}

const CRATE_WOOD = ['#8a6a44', '#7a5c3a', '#9a7a50', '#6e5436'];
const LOCKER_COLS = ['#4a6a6a', '#5a6470', '#6a6a58', '#3e5a4a', '#7a5a3a'];
const DRUM_COLS = ['#2a4a6a', '#7a2e22', '#3a5a3a', '#a07a2a', '#4a4a44', '#6a3a22'];

/**
 * Model and collider(s) of a searchable container – the furniture IS the
 * container. (c.x, c.y, c.z) is the floor under its centre, local +Z its front.
 */
export function containerModel(ctx: ChunkCtx, c: ContainerSpec): void {
  const f = new Frame(ctx, c.x, c.y, c.z, c.yaw, sig(`c:${c.kind}`), VARIANTS);
  DRAW[c.kind](f, f.rng(41));
}

type Draw = (f: Frame, j: Rng) => void;

const drawCrate: Draw = (f, j) => {
  const col = j.pick(CRATE_WOOD);
  f.solidC(1.0, 1.0, 0.8);
  if (!f.hi) {
    f.box('wood', 0, 0, 0, 1.0, 0.8, 1.0, col, 0, { jitter: 0.15 });
    return;
  }
  f.box('wood', 0, 0, 0, 0.92, 0.74, 0.92, col, 0, { jitter: 0.15 });
  f.box('wood', 0, 0.74, 0, 0.98, 0.06, 0.98, shade(col, 0.85), j.range(-0.06, 0.06));
  const bat = shade(col, 0.78);
  for (const yy of [0.08, 0.5]) {
    for (const s of [-1, 1]) {
      f.box('wood', 0, yy, s * 0.475, 0.96, 0.12, 0.03, bat);
      f.box('wood', s * 0.475, yy, 0, 0.03, 0.12, 0.9, bat);
    }
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box('wood', sx * 0.47, 0, sz * 0.47, 0.07, 0.74, 0.07, bat);
  // Stencilled mark on the front.
  f.plate('prop', j.range(-0.15, 0.15), 0.25, 0.492, 0.3, 0.16, j.pick(['#2a2a26', '#6a2a22', '#e8e0c8']));
};

const drawLocker: Draw = (f, j) => {
  const col = j.pick(LOCKER_COLS);
  f.solidC(0.6, 0.5, 1.9, 'metal');
  f.box('metal', 0, 0.06, 0, 0.6, 1.84, 0.5, col, 0, { jitter: 0.1 });
  if (!f.hi) return;
  f.box('metal', 0, 0, 0, 0.56, 0.06, 0.46, '#2a2a28');
  f.box('metal', 0, 0.12, 0.255, 0.52, 1.7, 0.02, shade(col, 1.08));
  for (let k = 0; k < 4; k++) f.box('prop', 0, 1.5 + k * 0.05, 0.268, 0.3, 0.022, 0.01, '#1a1c1e');
  for (let k = 0; k < 3; k++) f.box('prop', 0, 0.3 + k * 0.05, 0.268, 0.3, 0.022, 0.01, '#1a1c1e');
  f.box('metal', 0.19, 0.95, 0.27, 0.04, 0.16, 0.04, '#8a8a84');
  f.box('prop', 0, 1.3, 0.268, 0.12, 0.05, 0.01, '#d8d4c0');
  if (j.chance(0.4)) f.flat('prop', 0.2, 1.9, 0.05, 0.25, 0.2, '#5a4a3a', 0.4); // something left on top
};

const drawChest: Draw = (f, j) => {
  const col = j.pick(['#7a5030', '#5a3a22', '#6a4a2e']);
  f.solidC(1.1, 0.62, 0.66);
  f.box('wood', 0, 0, 0, 1.1, 0.44, 0.6, col, 0, { jitter: 0.12 });
  if (!f.hi) {
    f.box('wood', 0, 0.44, 0, 1.1, 0.2, 0.6, shade(col, 0.9));
    return;
  }
  f.tube('wood', 0, 0.44, 0, 0.3, 1.1, shade(col, 0.92), 'x', 14, { scale: [0.7, 1, 1] });
  f.box('wood', 0, 0.42, 0, 1.12, 0.04, 0.62, shade(col, 0.8));
  for (const s of [-0.36, 0.36]) {
    f.box('metal', s, 0, 0, 0.07, 0.45, 0.62, '#4a4640');
    f.tube('metal', s, 0.44, 0, 0.305, 0.07, '#4a4640', 'x', 14, { scale: [0.72, 1, 1.02] });
  }
  f.box('metal', 0, 0.3, 0.305, 0.12, 0.16, 0.02, '#8a7a4a');
  for (const s of [-1, 1]) f.box('metal', s * 0.56, 0.3, 0, 0.03, 0.05, 0.2, '#3a3630');
};

const drawSafe: Draw = (f, j) => {
  const col = j.pick(['#3a3f44', '#2e3a34', '#4a3a32', '#5a5a52']);
  f.solidC(0.76, 0.72, 0.95, 'metal');
  f.box('metal', 0, 0.04, 0, 0.76, 0.91, 0.72, col, 0, { bevel: 0.04 });
  if (!f.hi) return;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box('metal', sx * 0.3, 0, sz * 0.28, 0.08, 0.05, 0.08, '#1a1a18');
  f.box('metal', 0, 0.12, 0.36, 0.62, 0.76, 0.03, shade(col, 1.12));
  f.tube('metal', -0.1, 0.6, 0.39, 0.085, 0.04, '#b8b4a0', 'z', 16);
  f.tube('metal', -0.1, 0.6, 0.415, 0.025, 0.03, '#2a2a28', 'z', 8);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU;
    f.tube('metal', 0.15 + Math.cos(a) * 0.045, 0.45 + Math.sin(a) * 0.045, 0.41, 0.012, 0.1, '#c8c0a0', 'y', 6, { tilt: a + Math.PI / 2 });
  }
  f.tube('metal', 0.15, 0.45, 0.4, 0.03, 0.04, '#c8c0a0', 'z', 8);
  for (const yy of [0.3, 0.8]) f.tube('metal', -0.33, yy, 0.37, 0.025, 0.14, '#1e1e1c', 'y', 8);
  f.box('prop', 0.12, 0.84, 0.378, 0.24, 0.05, 0.005, '#c8a040');
};

const drawDesk: Draw = (f, j) => {
  const col = j.pick(['#6a5a4a', '#5a4434', '#7a6a58', '#8a8a84']);
  const top = shade(col, 1.12);
  f.solidC(1.4, 0.7, 0.76);
  f.box('wood', 0, 0.72, 0, 1.4, 0.04, 0.7, top);
  if (!f.hi) {
    f.box('wood', 0.46, 0, 0, 0.42, 0.72, 0.64, col);
    f.box('wood', -0.67, 0, 0, 0.04, 0.72, 0.64, col);
    return;
  }
  f.box('wood', 0.46, 0, 0, 0.42, 0.72, 0.64, col, 0, { jitter: 0.08 });
  f.box('wood', -0.67, 0, 0, 0.04, 0.72, 0.64, col);
  f.box('wood', -0.1, 0.3, -0.3, 1.1, 0.4, 0.02, shade(col, 0.9));
  const pulled = j.int(-1, 2);
  for (let k = 0; k < 3; k++) {
    const out = k === pulled ? 0.18 : 0;
    const yy = 0.06 + k * 0.22;
    f.box('wood', 0.46, yy, 0.33 + out, 0.38, 0.19, 0.02, shade(col, 1.05));
    if (out) f.box('wood', 0.46, yy, 0.33 + out / 2 - 0.01, 0.36, 0.14, out, shade(col, 0.7));
    f.box('metal', 0.46, yy + 0.11, 0.35 + out, 0.12, 0.02, 0.025, '#9a9a90');
  }
  f.box('wood', -0.2, 0.62, 0.32, 0.8, 0.09, 0.02, shade(col, 1.05)); // pencil drawer
};

const drawCabinet: Draw = (f, j) => {
  const col = j.pick(['#6a7062', '#5a6470', '#8a8a80', '#4a5a4a', '#7a6a52']);
  f.solidC(0.48, 0.62, 1.32, 'metal');
  f.box('metal', 0, 0, 0, 0.48, 1.32, 0.62, col, 0, { jitter: 0.08 });
  if (!f.hi) return;
  const pulled = j.chance(0.4) ? j.int(0, 3) : -1;
  for (let k = 0; k < 4; k++) {
    const out = k === pulled ? 0.22 : 0;
    const yy = 0.05 + k * 0.315;
    f.box('metal', 0, yy, 0.315 + out, 0.43, 0.29, 0.02, shade(col, 1.08));
    if (out) f.box('metal', 0, yy, 0.31 + out / 2 - 0.02, 0.4, 0.25, out, shade(col, 0.75));
    f.box('metal', 0, yy + 0.18, 0.335 + out, 0.14, 0.025, 0.03, '#b0b0a8');
    f.box('prop', 0, yy + 0.22, 0.327 + out, 0.08, 0.04, 0.005, '#e8e4d0');
  }
};

const drawFridge: Draw = (f, j) => {
  const col = j.pick(['#d8d4c4', '#c8d0c0', '#e0dccc', '#a8c0b8', '#c8b8a0']);
  f.solidC(0.7, 0.68, 1.75, 'metal');
  if (!f.hi) {
    f.box('metal', 0, 0, 0, 0.7, 1.75, 0.68, col);
    return;
  }
  f.rb('metal', 0, 0.04, -0.02, 0.7, 1.71, 0.62, 0.08, col, { jitter: 0.1 });
  f.box('metal', 0, 0, 0, 0.62, 0.06, 0.6, '#2a2a28');
  const ajar = j.chance(0.3);
  f.rb('metal', 0, 1.22, 0.3, 0.68, 0.5, 0.08, 0.035, shade(col, 1.04));
  f.box('metal', -0.26, 1.28, 0.36, 0.035, 0.26, 0.04, '#9a9a94');
  if (ajar) {
    const th = j.range(0.5, 1.1);
    f.box('prop', 0, 0.08, 0.27, 0.6, 1.1, 0.02, '#20221e'); // dark inside
    f.box('metal', 0, 0.55, 0.22, 0.58, 0.02, 0.1, '#b8bab0');
    f.box('metal', -0.34 + 0.34 * Math.cos(th), 0.08, 0.32 + 0.34 * Math.sin(th), 0.68, 1.12, 0.07, shade(col, 1.04), -th);
  } else {
    f.rb('metal', 0, 0.08, 0.3, 0.68, 1.12, 0.08, 0.035, shade(col, 1.04));
    f.box('metal', -0.26, 0.7, 0.36, 0.035, 0.36, 0.04, '#9a9a94');
  }
  f.box('prop', 0.2, 0.02, 0.29, 0.26, 0.05, 0.01, '#3a3a38');
  if (j.chance(0.5)) f.plate('prop', 0.15, 1.45, 0.346, 0.09, 0.12, j.pick(['#c8b040', '#d05a3a', '#e8e4d8']));
};

const drawToolbox: Draw = (f, j) => {
  const col = j.pick(['#a8322a', '#b0402a', '#2a5a8a', '#3a6a3a', '#7a3020']);
  if (!f.hi) {
    f.box('metal', 0, 0, 0, 0.56, 0.24, 0.26, col);
    return;
  }
  f.box('metal', 0, 0, 0, 0.56, 0.18, 0.26, col, 0, { jitter: 0.1, bevel: 0.015 });
  f.box('metal', 0, 0.18, 0, 0.57, 0.05, 0.27, shade(col, 0.9));
  f.prism('metal', 0, 0.23, 0, 0.55, 0.04, 0.24, shade(col, 0.95));
  for (const s of [-0.18, 0.18]) f.box('metal', s, 0.25, 0, 0.02, 0.05, 0.02, '#2a2a28');
  f.box('metal', 0, 0.29, 0, 0.36, 0.02, 0.025, '#2a2a28');
  for (const s of [-0.2, 0.2]) f.box('metal', s, 0.13, 0.135, 0.05, 0.06, 0.012, '#c0c0b8');
};

const drawTrash: Draw = (f, j) => {
  if (j.chance(0.5)) {
    // Wheelie bin with a hinged lid, sometimes propped open.
    const col = j.pick(['#2e4a32', '#3a3e44', '#5a4a2a', '#2a3a5a']);
    f.solidC(0.6, 0.66, 1.0, 'metal');
    if (!f.hi) {
      f.box('metal', 0, 0, 0, 0.6, 0.98, 0.66, col);
      return;
    }
    f.box('metal', 0, 0.06, 0, 0.56, 0.86, 0.6, col, 0, { jitter: 0.1 });
    const open = j.chance(0.35);
    if (open) f.box('metal', 0, 0.95, -0.34, 0.62, 0.62, 0.04, shade(col, 1.1), 0);
    else f.box('metal', 0, 0.92, 0, 0.62, 0.05, 0.68, shade(col, 1.1));
    f.box('metal', 0, 0.86, -0.32, 0.5, 0.04, 0.06, '#1a1a18');
    for (const s of [-1, 1]) f.tube('prop', s * 0.24, 0.09, -0.27, 0.09, 0.06, '#151515', 'x', 12);
    if (open) f.sph('cloth', 0.05, 0.86, 0.02, 0.22, '#1a1c1a', [1.2, 0.5, 1], 8);
    return;
  }
  const col = j.pick(['#6a6e66', '#4a5a4a', '#7a7a72', '#5a4a3a']);
  f.solidC(0.56, 0.56, 0.82, 'metal');
  f.cyl('metal', 0, 0, 0, 0.26, 0.29, 0.76, 10, col, true);
  if (!f.hi) return;
  for (const yy of [0.18, 0.5]) f.cyl('metal', 0, yy, 0, 0.29 + yy * 0.04, 0.29 + yy * 0.04, 0.03, 16, shade(col, 0.8), false);
  const tilt = j.chance(0.4) ? j.range(0.3, 0.6) : 0;
  if (tilt) {
    f.tube('metal', 0.2, 0.62, 0.05, 0.31, 0.04, shade(col, 1.1), 'y', 16, { tilt });
    f.sph('cloth', 0, 0.72, 0, 0.2, '#1a1c1a', [1.1, 0.45, 1.1], 8);
  } else {
    f.tube('metal', 0, 0.78, 0, 0.31, 0.04, shade(col, 1.1), 'y', 16);
    f.tube('metal', 0, 0.82, 0, 0.04, 0.05, '#2a2a28', 'y', 8);
  }
  for (const s of [-1, 1]) f.box('metal', s * 0.3, 0.6, 0, 0.03, 0.04, 0.1, '#2a2a28');
};

const drawBag: Draw = (f, j) => {
  const col = j.pick(['#3a4a3a', '#2a3a5a', '#5a3a2a', '#6a5a3a', '#7a2a2a', '#3a3a3e']);
  if (!f.hi) {
    f.box('cloth', 0, 0, 0, 0.7, 0.3, 0.35, col);
    return;
  }
  if (j.chance(0.55)) {
    // Duffel bag lying on its side.
    f.cap('cloth', 0, 0.17, 0, 0.17, 0.42, col, 'x', 12, { scale: [1, 0.85, 1.05] });
    f.box('cloth', 0, 0.32, 0, 0.5, 0.02, 0.03, shade(col, 0.6));
    f.ring('cloth', 0, 0.3, 0, 0.12, 0.012, shade(col, 0.5), false, 10);
    for (const s of [-1, 1]) f.tube('cloth', s * 0.37, 0.17, 0, 0.12, 0.02, shade(col, 0.8), 'x', 10);
  } else {
    // Backpack slumped over.
    f.rb('cloth', 0, 0, 0, 0.36, 0.42, 0.22, 0.07, col, { tilt: 0.25, jitter: 0.1 });
    f.rb('cloth', 0.04, 0.05, 0.12, 0.26, 0.2, 0.08, 0.035, shade(col, 0.85), { tilt: 0.25 });
    f.rb('cloth', -0.05, 0.3, 0.02, 0.32, 0.12, 0.24, 0.05, shade(col, 0.9), { tilt: 0.25 });
    f.cap('cloth', -0.12, 0.12, 0.13, 0.08, 0.35, '#3a2a1a', 'x', 8, { scale: [1, 0.45, 1] });
  }
};

const drawRegister: Draw = (f, j) => {
  const col = j.pick(['#6a5a4a', '#8a7a62', '#5a6a6a', '#7a4a3a']);
  f.solidC(1.2, 0.62, 0.95);
  f.box('wood', 0, 0, 0, 1.2, 0.91, 0.6, col, 0, { jitter: 0.06 });
  f.box('wood', 0, 0.91, 0, 1.24, 0.04, 0.64, shade(col, 1.2));
  // The register itself.
  f.box('metal', 0.25, 0.95, 0.02, 0.42, 0.12, 0.4, '#4a4c4a');
  if (!f.hi) return;
  f.box('metal', 0, 0, 0.29, 1.16, 0.08, 0.02, '#1e1e1c');
  f.box('metal', 0.25, 0.97, 0.21, 0.36, 0.07, 0.02, '#3a3c3a');
  f.box('metal', 0.25, 1.0, 0.2, 0.06, 0.02, 0.025, '#a0a098');
  f.rb('metal', 0.25, 1.07, -0.02, 0.38, 0.1, 0.26, 0.03, '#5a5c58', { turn: 0, tilt: 0 });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) f.box('prop', 0.13 + c * 0.08, 1.17, 0.04 - r * 0.06, 0.05, 0.015, 0.04, r === 0 && c === 3 ? '#a03a2a' : '#d8d4c4');
  f.box('metal', 0.36, 1.07, -0.14, 0.03, 0.14, 0.03, '#3a3c3a');
  f.box('prop', 0.36, 1.21, -0.14, 0.16, 0.07, 0.03, '#1e2a1e');
  f.box('glowCyan', 0.36, 1.225, -0.124, 0.12, 0.04, 0.005, '#4a8a6a');
};

const drawMedkit: Draw = (f, j) => {
  const col = j.pick(['#e0e0d8', '#d8dcd4', '#c8ccc0']);
  f.solidC(0.56, 0.32, 1.12, 'metal');
  f.box('metal', 0, 0.4, 0, 0.56, 0.72, 0.3, col, 0, { jitter: 0.06 });
  f.box('prop', 0, 0.68, 0.16, 0.24, 0.07, 0.01, '#b02a22');
  f.box('prop', 0, 0.6, 0.16, 0.07, 0.23, 0.01, '#b02a22');
  if (!f.hi) return;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box('metal', sx * 0.24, 0, sz * 0.11, 0.03, 0.4, 0.03, '#8a8a84');
  f.box('metal', 0, 0.42, 0.155, 0.52, 0.66, 0.01, shade(col, 1.05));
  f.box('metal', 0.22, 0.72, 0.17, 0.02, 0.1, 0.025, '#7a7a74');
  f.box('metal', 0, 1.12, 0, 0.58, 0.02, 0.32, shade(col, 0.9));
};

const drawAmmo: Draw = (f, j) => {
  const col = j.pick(['#4a5234', '#3e4630', '#5a5a3a']);
  const can = (lx: number, ly: number, rot: number) => {
    f.box('metal', lx, ly, 0, 0.3, 0.16, 0.16, col, rot, { jitter: 0.1, bevel: 0.012 });
    if (!f.hi) return;
    f.box('metal', lx, ly + 0.16, 0, 0.31, 0.03, 0.17, shade(col, 0.85), rot);
    f.box('metal', lx, ly + 0.19, 0, 0.12, 0.015, 0.03, '#2a2a22', rot);
    f.box('prop', lx, ly + 0.05, 0.082, 0.14, 0.05, 0.004, '#c8b860', rot);
  };
  f.solidC(0.66, 0.2, 0.4, 'metal');
  can(-0.17, 0, 0);
  can(0.17, 0, 0.04);
  can(j.range(-0.08, 0.08), 0.19, j.range(-0.15, 0.15));
};

const drawSuitcase: Draw = (f, j) => {
  const col = j.pick(['#5a3a2a', '#2a3a5a', '#7a2a2a', '#3a4a3a', '#8a7a5a', '#4a4a50']);
  if (!f.hi) {
    f.box('cloth', 0, 0, 0, 0.7, 0.22, 0.48, col);
    return;
  }
  f.rb('cloth', 0, 0, 0, 0.68, 0.22, 0.46, 0.04, col, { jitter: 0.1 });
  f.box('cloth', 0, 0.1, 0, 0.7, 0.025, 0.48, shade(col, 0.7));
  for (const s of [-0.12, 0.12]) f.box('metal', s, 0.08, 0.235, 0.025, 0.07, 0.02, '#b0a070');
  f.box('cloth', 0, 0.09, 0.245, 0.16, 0.025, 0.03, '#2a2018');
  for (const s of [-0.22, 0.22]) f.box('cloth', s, 0.22, 0, 0.04, 0.01, 0.47, shade(col, 0.6));
  if (j.chance(0.4)) f.box('prop', 0.18, 0.221, -0.08, 0.12, 0.004, 0.08, '#e8e0c0', 0.3); // luggage tag
};

const drawWardrobe: Draw = (f, j) => {
  const col = j.pick(['#5a4030', '#6a5038', '#4a3a2c', '#7a6a50', '#8a8a82']);
  f.solidC(1.0, 0.6, 2.05);
  f.box('wood', 0, 0.06, 0, 1.0, 1.9, 0.58, col, 0, { jitter: 0.06 });
  if (!f.hi) return;
  f.box('wood', 0, 1.96, 0, 1.06, 0.08, 0.62, shade(col, 0.9));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box('wood', sx * 0.44, 0, sz * 0.24, 0.07, 0.07, 0.07, shade(col, 0.7));
  const ajar = j.chance(0.3);
  for (const s of [-1, 1]) {
    if (ajar && s > 0) {
      f.box('prop', 0.24, 0.12, 0.27, 0.44, 1.76, 0.02, '#1a1612');
      f.box('wood', 0.49 + 0.23 * Math.cos(0.9), 0.1, 0.3 + 0.23 * Math.sin(0.9), 0.47, 1.78, 0.025, shade(col, 1.08), -0.9);
      f.box('cloth', 0.24, 0.9, 0.12, 0.3, 0.8, 0.04, j.pick(['#6a3a3a', '#3a4a6a', '#5a5a4a']), 0.2);
    } else {
      f.box('wood', s * 0.245, 0.1, 0.29, 0.47, 1.78, 0.025, shade(col, 1.08));
      f.box('wood', s * 0.245, 0.3, 0.305, 0.36, 1.3, 0.008, shade(col, 0.95));
    }
    f.box('metal', s * 0.04, 1.0, 0.31, 0.02, 0.12, 0.03, '#b0a070');
  }
};

const drawBarrel: Draw = (f, j) => {
  const col = j.pick(DRUM_COLS);
  f.solidC(0.58, 0.58, 0.9, 'metal');
  f.cyl('metal', 0, 0, 0, 0.3, 0.3, 0.88, 10, col, true);
  if (!f.hi) return;
  for (const yy of [0.29, 0.58]) f.cyl('metal', 0, yy, 0, 0.31, 0.31, 0.03, 16, shade(col, 0.85), false);
  f.cyl('metal', 0, 0.86, 0, 0.305, 0.305, 0.03, 16, shade(col, 0.8), false);
  f.cyl('metal', 0.14, 0.88, 0.06, 0.035, 0.035, 0.02, 8, '#2a2622');
  if (j.chance(0.5)) f.plate('prop', 0, 0.38, 0.305, 0.2, 0.2, j.pick(['#d8c040', '#e8e4d8', '#c03a2a']));
};

const drawMailbox: Draw = (f, j) => {
  const col = j.pick(['#c8a030', '#2a4a8a', '#7a3a2a', '#3a5a3a']);
  f.solidC(0.32, 0.32, 1.42, 'metal');
  f.box('metal', 0, 0, 0, 0.08, 1.0, 0.08, '#3a3c3a');
  f.box('metal', 0, 1.0, 0, 0.4, 0.36, 0.3, col, 0, { jitter: 0.12 });
  if (!f.hi) return;
  f.tube('metal', 0, 1.36, 0, 0.2, 0.4, shade(col, 0.95), 'x', 12, { scale: [0.6, 1, 0.75] });
  f.box('prop', 0, 1.24, 0.152, 0.22, 0.03, 0.01, '#111');
  f.tube('prop', 0, 1.12, 0.155, 0.05, 0.01, '#e8d8a0', 'z', 10);
  f.box('metal', 0, 0, 0, 0.2, 0.05, 0.2, '#2a2a28');
  if (j.chance(0.5)) f.box('prop', 0.05, 1.27, 0.16, 0.12, 0.08, 0.005, '#e8e4d8', 0.2); // a letter that never left
};

const drawVending: Draw = (f, j) => {
  const col = j.pick(['#a8302a', '#2a4a7a', '#3a6a3a', '#c88a2a', '#4a4a50']);
  f.solidC(0.9, 0.8, 1.86, 'metal');
  if (!f.hi) {
    f.box('metal', 0, 0, 0, 0.9, 1.86, 0.8, col);
    f.box('glowWarm', -0.08, 0.5, 0.405, 0.6, 1.2, 0.01, '#8a9aa0');
    return;
  }
  f.box('metal', 0, 0, 0, 0.9, 1.86, 0.8, col, 0, { bevel: 0.035, jitter: 0.06 });
  // Window bay: dark back, goods, bezel.
  f.box('prop', -0.08, 0.45, 0.3, 0.62, 1.25, 0.02, '#141a1e');
  const goods = ['#c83a2a', '#e8c040', '#3a8a4a', '#2a6aa0', '#e8e4d8', '#8a3a6a'];
  for (let r = 0; r < 5; r++) {
    f.box('metal', -0.08, 0.5 + r * 0.24, 0.33, 0.6, 0.015, 0.1, '#8a8a84');
    for (let c = 0; c < 5; c++) if (j.chance(0.7)) f.box('prop', -0.32 + c * 0.12, 0.515 + r * 0.24, 0.34, 0.07, 0.14, 0.06, j.pick(goods));
  }
  f.box('metal', -0.08, 0.43, 0.39, 0.66, 0.04, 0.04, shade(col, 0.7));
  f.box('metal', -0.08, 1.7, 0.39, 0.66, 0.04, 0.04, shade(col, 0.7));
  for (const s of [-1, 1]) f.box('metal', -0.08 + s * 0.33, 0.43, 0.39, 0.04, 1.31, 0.04, shade(col, 0.7));
  f.box('glowCyan', 0.33, 0.9, 0.401, 0.16, 0.7, 0.01, '#7ab8c8');
  for (let k = 0; k < 6; k++) f.box('prop', 0.33, 1.0 + k * 0.08, 0.41, 0.1, 0.04, 0.01, '#2a2a2a');
  f.box('prop', 0.33, 0.7, 0.41, 0.05, 0.1, 0.01, '#9a9a90');
  f.box('prop', -0.08, 0.12, 0.401, 0.55, 0.2, 0.01, '#0e0e10');
  f.box(j.chance(0.6) ? 'glowWarm' : 'prop', 0, 1.74, 0.401, 0.84, 0.1, 0.01, j.pick(['#fff0d8', '#ffd8a0', '#d8e8ff']));
};

const DRAW: Record<ContainerKind, Draw> = {
  crate: drawCrate,
  locker: drawLocker,
  chest: drawChest,
  safe: drawSafe,
  desk: drawDesk,
  cabinet: drawCabinet,
  fridge: drawFridge,
  toolbox: drawToolbox,
  trash: drawTrash,
  bag: drawBag,
  register: drawRegister,
  medkit: drawMedkit,
  ammo: drawAmmo,
  suitcase: drawSuitcase,
  wardrobe: drawWardrobe,
  barrel: drawBarrel,
  mailbox: drawMailbox,
  vending: drawVending,
};

/**
 * The same model as a container of that kind, but as plain furniture (no
 * loot): decorative crates, barrels, lockers, filing cabinets … Returns the top.
 */
export function prop(ctx: ChunkCtx, kind: ContainerKind, x: number, y: number, z: number, yaw = 0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig(`c:${kind}`), VARIANTS);
  DRAW[kind](f, f.rng(41));
  const s = containerSurface(kind, x, y, z, yaw);
  return s ? [s] : [];
}

// ================================================================ furniture

const WOOD = ['#6a5a4a', '#5a4434', '#7a6248', '#8a7258', '#4a3a2c'];
const FABRIC = ['#5a4a6a', '#6a3a3a', '#3a5a5a', '#7a6a4a', '#4a5a3a', '#6a5a5a', '#8a5a3a'];

/** Table: wooden, metal or folding. Collider + top surface. */
export function table(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, w = 1.2, d = 0.8, h = 0.76, style: 'wood' | 'metal' | 'plastic' = 'wood'): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('table', w, d, h, style), VARIANTS);
  const j = f.rng(1);
  const key: MatKey = style === 'wood' ? 'wood' : style === 'metal' ? 'metal' : 'prop';
  const col = style === 'wood' ? j.pick(WOOD) : style === 'metal' ? j.pick(['#8a8e88', '#6a7470', '#9a9488']) : j.pick(['#d8d4c8', '#b8c0b8', '#c8a070']);
  f.solidC(w, d, h, style === 'wood' ? 'wood' : 'metal');
  f.box(key, 0, h - 0.04, 0, w, 0.04, d, col);
  const lx = w / 2 - 0.07,
    lz = d / 2 - 0.07;
  if (!f.hi) {
    for (const s of [-1, 1]) f.box(key, s * lx, 0, 0, 0.05, h - 0.04, d - 0.14, shade(col, 0.8));
    return [f.surf(0, h, 0, w - 0.04, d - 0.04)];
  }
  const legCol = style === 'plastic' ? '#5a5a58' : shade(col, 0.85);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(style === 'plastic' ? 'metal' : key, sx * lx, 0, sz * lz, 0.05, h - 0.04, 0.05, legCol);
  if (style === 'wood') {
    for (const s of [-1, 1]) {
      f.box('wood', 0, h - 0.12, s * lz, w - 0.2, 0.08, 0.025, shade(col, 0.8));
      f.box('wood', s * lx, h - 0.12, 0, 0.025, 0.08, d - 0.2, shade(col, 0.8));
    }
  }
  return [f.surf(0, h, 0, w - 0.04, d - 0.04)];
}

/** Chair (wooden, metal office or plastic), facing local +Z; `out` pushes it back from a table. Decorative: High/Medium only. */
export function chair(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, style: 'wood' | 'office' | 'plastic' = 'wood', tipped = false): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('chair', style, tipped), VARIANTS);
  if (!f.hi) return [];
  const j = f.rng(2);
  if (tipped) {
    // On its back: seat vertical, legs pointing at you.
    const col = style === 'wood' ? j.pick(WOOD) : '#5a5c58';
    f.box(style === 'wood' ? 'wood' : 'metal', 0, 0, 0, 0.44, 0.04, 0.9, shade(col, 0.9));
    f.box(style === 'wood' ? 'wood' : 'metal', 0, 0.02, 0.05, 0.44, 0.44, 0.04, col);
    for (const s of [-1, 1]) f.box('wood', s * 0.19, 0.44, 0.02, 0.04, 0.04, 0.42, shade(col, 0.8));
    return [];
  }
  if (style === 'office') {
    const col = j.pick(['#2a2a30', '#3a3a44', '#4a3a3a', '#2a3a4a']);
    f.cyl('metal', 0, 0.06, 0, 0.03, 0.03, 0.36, 6, '#3a3a3a');
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU;
      f.box('metal', Math.cos(a) * 0.15, 0.03, Math.sin(a) * 0.15, 0.3, 0.03, 0.04, '#2a2a2a', -a);
      f.sph('prop', Math.cos(a) * 0.29, 0.03, Math.sin(a) * 0.29, 0.03, '#111', undefined, 6);
    }
    f.rb('cloth', 0, 0.42, 0, 0.48, 0.08, 0.46, 0.03, col);
    f.rb('cloth', 0, 0.55, -0.22, 0.44, 0.5, 0.07, 0.03, col, { tilt: 0 });
    f.box('metal', 0, 0.45, -0.21, 0.04, 0.14, 0.03, '#2a2a2a');
    f.solidC(0.55, 0.55, 0.95, 'metal');
    return [];
  }
  const key: MatKey = style === 'wood' ? 'wood' : 'prop';
  const col = style === 'wood' ? j.pick(WOOD) : j.pick(['#d8d4c8', '#3a5a7a', '#a03a2a', '#e0c060']);
  f.box(key, 0, 0.43, 0, 0.44, 0.04, 0.42, col);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(style === 'plastic' ? 'prop' : 'wood', sx * 0.19, 0, sz * 0.18, 0.04, sz < 0 ? 0.9 : 0.43, 0.04, shade(col, 0.85));
  f.box(key, 0, 0.72, -0.18, 0.4, 0.16, 0.025, col);
  if (style === 'wood') f.box('wood', 0, 0.55, -0.18, 0.4, 0.04, 0.02, shade(col, 0.9));
  f.solidC(0.46, 0.44, 0.9, 'wood');
  return [];
}

/** Bar stool. High/Medium only. */
export function stool(ctx: ChunkCtx, x: number, y: number, z: number, h = 0.65): Surface[] {
  const f = new Frame(ctx, x, y, z, hrng(x, y, z, 3).range(0, TAU), sig('stool', h));
  if (!f.hi) return [];
  f.cyl('wood', 0, h - 0.04, 0, 0.17, 0.17, 0.04, 10, '#6a5038');
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU;
    f.tube('metal', Math.cos(a) * 0.1, (h - 0.04) / 2, Math.sin(a) * 0.1, 0.015, h - 0.04, '#4a4a46', 'y', 6, { tilt: 0.12, turn: -a });
  }
  f.cyl('metal', 0, h * 0.35, 0, 0.12, 0.12, 0.02, 10, '#4a4a46', false);
  f.solidC(0.34, 0.34, h, 'wood');
  return [];
}

/** Bench (park / platform / wooden). */
export function bench(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, w = 2.0, style: 'wood' | 'metal' = 'wood'): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('bench', w, style));
  const col = style === 'wood' ? '#6a5a44' : '#5a6a6a';
  const key: MatKey = style === 'wood' ? 'wood' : 'metal';
  f.solidC(w, 0.55, 0.85, key);
  if (!f.hi) {
    f.box(key, 0, 0, 0, w, 0.45, 0.5, col);
    return [];
  }
  for (let k = 0; k < 3; k++) f.box(key, 0, 0.42, -0.18 + k * 0.17, w, 0.04, 0.14, shade(col, 0.95 + k * 0.04));
  for (let k = 0; k < 2; k++) f.box(key, 0, 0.58 + k * 0.17, -0.25, w, 0.12, 0.03, shade(col, 0.95));
  for (const s of [-1, 1]) {
    f.box('metal', s * (w / 2 - 0.15), 0, 0, 0.06, 0.42, 0.46, '#2e2e2c');
    f.box('metal', s * (w / 2 - 0.15), 0.42, -0.25, 0.05, 0.45, 0.04, '#2e2e2c');
  }
  return [];
}

/** Bookshelf with books (some leaning, some gone). Shelf gaps become surfaces. */
export function bookshelf(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, w = 1.0, h = 1.9, d = 0.34): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('bookshelf', w, h, d), VARIANTS);
  const j = f.rng(4);
  const col = j.pick(WOOD);
  f.solidC(w, d, h);
  f.box('wood', 0, 0, -d / 2 + 0.01, w, h, 0.02, shade(col, 0.7));
  const n = Math.max(3, Math.round(h / 0.42));
  const gap = (h - 0.06) / n;
  const out: Surface[] = [];
  for (let k = 0; k < n; k++) {
    const sy = 0.05 + k * gap;
    f.box('wood', 0, sy - 0.03, 0, w - 0.04, 0.03, d - 0.02, col);
    // Books fill one end; the rest of the board is a surface.
    const fill = j.range(0.2, 0.75);
    const bw = (w - 0.06) * fill;
    if (f.hi) {
      const jb = f.rng(404 + k * 13);
      let bx = -w / 2 + 0.04;
      while (bx < -w / 2 + 0.04 + bw) {
        const t = jb.range(0.025, 0.06);
        const bh = Math.min(gap - 0.05, jb.range(0.17, 0.3));
        f.box('prop', bx + t / 2, sy, 0.01, t, bh, jb.range(0.16, 0.24), jb.pick(['#6a2a22', '#2a3a5a', '#3a5a3a', '#8a7a4a', '#4a3a2a', '#7a6a5a', '#1e2a2a', '#8a4a2a']));
        bx += t + 0.003;
      }
      if (jb.chance(0.4)) f.box('prop', bx + 0.1, sy, 0.01, 0.04, Math.min(gap - 0.06, 0.24), 0.2, '#5a3a3a'); // the leaner
    }
    const rest = w - 0.06 - bw - 0.1;
    if (rest > 0.36) out.push(f.surf(w / 2 - 0.03 - rest / 2, sy, 0.02, rest, d - 0.06));
  }
  f.box('wood', 0, h - 0.03, 0, w, 0.03, d, col);
  for (const s of [-1, 1]) f.box('wood', s * (w / 2 - 0.015), 0, 0, 0.03, h, d, shade(col, 0.9));
  return out;
}

/** Steel shelving (store, warehouse, cellar). Every level is a surface; `boxes` puts cartons on the bottom. */
export function metalShelf(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, w = 1.8, h = 1.9, d = 0.5, boxes = true): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('metalShelf', w, h, d, boxes), VARIANTS);
  const j = f.rng(5);
  const col = j.pick(['#7a8a8a', '#6a7070', '#8a8a80', '#5a6a6a', '#9a8a6a']);
  f.solidC(w, d, h, 'metal');
  const levels = h > 1.5 ? [0.12, 0.62, 1.12, 1.62] : [0.12, 0.6, 1.08];
  const out: Surface[] = [];
  for (const ly of levels) {
    f.box('metal', 0, ly - 0.03, 0, w, 0.03, d, col);
    out.push(f.surf(0, ly, 0, w - 0.04, d - 0.04));
  }
  if (f.hi) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box('metal', sx * (w / 2 - 0.02), 0, sz * (d / 2 - 0.02), 0.04, h, 0.04, shade(col, 0.8));
    f.box('metal', 0, 0, -d / 2 + 0.01, w, h, 0.01, shade(col, 0.6));
    if (boxes)
      for (let k = 0; k < 3; k++) {
        if (!j.chance(0.6)) continue;
        const bw = j.range(0.3, 0.5);
        f.box('prop', -w / 2 + 0.25 + k * (w / 3), 0.12, j.range(-0.04, 0.04), bw, j.range(0.22, 0.35), d - 0.1, j.pick(['#b09a70', '#a08a60', '#c0a878']), j.range(-0.15, 0.15));
      }
  } else for (const s of [-1, 1]) f.box('metal', s * (w / 2 - 0.02), 0, 0, 0.04, h, d, shade(col, 0.8));
  return boxes ? out.slice(1) : out;
}

/** Shop counter / bar. */
export function counter(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, w = 2.0, d = 0.6, h = 0.95): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('counter', w, d, h), VARIANTS);
  const j = f.rng(6);
  const col = j.pick(['#6a5a4a', '#8a7a62', '#5a6a6a', '#7a4a3a', '#a8a090']);
  f.solidC(w, d, h);
  f.box('wood', 0, 0, 0, w, h - 0.04, d - 0.04, col, 0, { jitter: 0.06 });
  f.box('wood', 0, h - 0.04, 0, w + 0.04, 0.04, d + 0.04, shade(col, 1.2));
  if (f.hi) {
    f.box('wood', 0, 0, d / 2 - 0.01, w - 0.04, 0.08, 0.02, '#1e1e1c');
    for (let k = 1; k < Math.round(w / 0.6); k++) f.box('wood', -w / 2 + k * (w / Math.round(w / 0.6)), 0.1, d / 2 - 0.01, 0.015, h - 0.2, 0.01, shade(col, 0.75));
  }
  return [f.surf(0, h, 0, w, d)];
}

/**
 * A run of kitchen units against a wall: cupboards with a worktop, a sink and
 * a stove, and (High) wall cabinets. Returns the clear worktop stretches.
 */
export function kitchen(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, w = 2.4): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('kitchen', w), VARIANTS);
  const j = f.rng(7);
  const col = j.pick(['#c8c0a8', '#a8b8a8', '#d8d0c0', '#8a6a4a', '#b8a888']);
  const n = Math.max(1, Math.round(w / 0.6));
  const mw = w / n;
  const sink = j.int(0, n - 1);
  const stove = n > 2 ? (sink + 1 + j.int(0, n - 2)) % n : -1;
  f.solidC(w, 0.62, 0.92);
  f.box('wood', 0, 0, 0.02, w, 0.88, 0.58, col);
  f.box('wood', 0, 0.88, 0, w + 0.02, 0.04, 0.62, '#5a5a56');
  const out: Surface[] = [];
  let run = -1;
  const flush = (end: number) => {
    if (run < 0) return;
    const a = -w / 2 + run * mw,
      b = -w / 2 + end * mw;
    if (b - a > 0.35) out.push(f.surf((a + b) / 2, 0.92, 0, b - a, 0.56));
    run = -1;
  };
  for (let k = 0; k < n; k++) {
    const cx = -w / 2 + (k + 0.5) * mw;
    if (k === sink || k === stove) flush(k);
    else if (run < 0) run = k;
    if (k === stove) {
      if (f.hi) {
        f.box('metal', cx, 0.05, 0.31, mw - 0.04, 0.78, 0.02, '#d8d8d0');
        f.box('prop', cx, 0.25, 0.322, mw - 0.16, 0.35, 0.005, '#1a1a1a');
        f.box('metal', cx, 0.65, 0.33, mw - 0.18, 0.025, 0.025, '#9a9a94');
        for (const [a, b] of [[-0.14, -0.13], [0.14, -0.13], [-0.14, 0.13], [0.14, 0.13]] as const) f.cyl('metal', cx + a, 0.92, b, 0.08, 0.08, 0.01, 10, '#1a1a1a', true);
      } else f.box('metal', cx, 0.1, 0.31, mw - 0.04, 0.7, 0.02, '#d8d8d0');
      continue;
    }
    if (f.hi) {
      f.box('wood', cx, 0.08, 0.315, mw - 0.04, 0.76, 0.02, shade(col, 1.05));
      f.box('metal', cx + mw / 2 - 0.1, 0.7, 0.335, 0.025, 0.12, 0.025, '#8a8a84');
      if (k === sink) {
        f.box('prop', cx, 0.86, 0.02, mw - 0.14, 0.065, 0.4, '#5a6062');
        f.tube('metal', cx, 1.04, -0.22, 0.015, 0.22, '#b0b0a8', 'y', 6);
        f.tube('metal', cx, 1.14, -0.15, 0.015, 0.16, '#b0b0a8', 'z', 6);
      }
    } else if (k === sink) f.box('prop', cx, 0.9, 0.02, mw - 0.14, 0.03, 0.4, '#5a6062');
  }
  flush(n);
  if (f.hi && j.chance(0.7)) {
    // Wall cabinets, one door hanging open.
    f.box('wood', 0, 1.45, -0.14, w, 0.7, 0.34, col);
    for (let k = 0; k < n; k++) {
      const cx = -w / 2 + (k + 0.5) * mw;
      if (j.chance(0.2)) f.box('wood', cx - mw / 2 + 0.03, 1.47, 0.03 + (mw - 0.04) / 2, 0.02, 0.66, mw - 0.04, shade(col, 1.05));
      else f.box('wood', cx, 1.47, 0.035, mw - 0.04, 0.66, 0.02, shade(col, 1.05));
    }
  }
  return out;
}

/** A single cooker standing free (camp / galley). */
export function stove(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('stove'));
  f.solidC(0.6, 0.6, 0.9, 'metal');
  f.box('metal', 0, 0, 0, 0.6, 0.88, 0.6, '#d0d0c4', 0, { jitter: 0.1 });
  if (!f.hi) return [];
  f.box('prop', 0, 0.2, 0.301, 0.46, 0.38, 0.005, '#1a1a1a');
  f.box('metal', 0, 0.64, 0.31, 0.44, 0.025, 0.025, '#9a9a94');
  for (const [a, b] of [[-0.14, -0.13], [0.14, -0.13], [-0.14, 0.13], [0.14, 0.13]] as const) f.cyl('metal', a, 0.88, b, 0.08, 0.08, 0.015, 10, '#1a1a1a', true);
  f.box('metal', 0, 0.88, -0.28, 0.6, 0.12, 0.04, '#b8b8ae');
  return [];
}

/** Bed with frame, mattress, pillow and a rumpled blanket. */
export function bed(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, w = 1.4, l = 2.0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('bed', w, l), VARIANTS);
  const j = f.rng(8);
  const col = j.pick(WOOD);
  const cloth = j.pick(FABRIC);
  // Local X across, Z along: head at -Z (against the wall).
  f.solidC(w, l, 0.55);
  f.box('wood', 0, 0.1, 0, w, 0.22, l, col);
  f.box('cloth', 0, 0.32, 0.02, w - 0.08, f.hi ? 0.18 : 0.25, l - 0.08, '#c8c0a8');
  if (!f.hi) return [f.surf(0, 0.57, 0.45, w - 0.3, 0.6)];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box('wood', sx * (w / 2 - 0.05), 0, sz * (l / 2 - 0.05), 0.08, 0.12, 0.08, shade(col, 0.8));
  f.box('wood', 0, 0, -l / 2 + 0.03, w + 0.04, 1.0, 0.06, shade(col, 0.9));
  f.rb('cloth', j.range(-0.1, 0.1), 0.5, -l / 2 + 0.3, Math.min(0.6, w - 0.3), 0.12, 0.36, 0.06, '#e0dccc');
  f.rb('cloth', 0, 0.5, 0.25, w - 0.04, 0.07, l * 0.6, 0.03, cloth, { tilt: j.range(-0.04, 0.04), jitter: 0.1 });
  f.cap('cloth', j.range(-0.2, 0.2), 0.6, 0.0, 0.07, w * 0.5, shade(cloth, 0.85), 'x', 8, { turn: j.range(-0.4, 0.4), scale: [1.2, 0.8, 1] });
  return [f.surf(0, 0.57, 0.45, w - 0.3, 0.6)];
}

/** Steel bunk bed (two mattresses). */
export function bunk(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, l = 2.0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('bunk', l), VARIANTS);
  const j = f.rng(9);
  const w = 0.9;
  const col = j.pick(['#5a5a54', '#4a5a5a', '#6a6a60']);
  f.solidC(l, w, 1.75, 'metal');
  for (const ly of [0.3, 1.25]) {
    f.box('metal', 0, ly, 0, l, 0.06, w, col);
    f.box('cloth', 0, ly + 0.06, 0, l - 0.1, 0.12, w - 0.08, j.pick(['#5a5a6a', '#6a4a3a', '#3a4a5a', '#7a7262']));
  }
  if (!f.hi) {
    for (const s of [-1, 1]) f.box('metal', s * (l / 2 - 0.03), 0, 0, 0.05, 1.75, w, col);
    return [];
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box('metal', sx * (l / 2 - 0.03), 0, sz * (w / 2 - 0.03), 0.05, 1.75, 0.05, shade(col, 0.85));
  for (const ly of [0.48, 1.43]) f.rb('cloth', -l / 2 + 0.3, ly, 0, 0.32, 0.09, 0.5, 0.04, '#d8d4c4');
  if (j.chance(0.6)) f.rb('cloth', 0.2, 0.48, 0.05, l * 0.5, 0.05, w - 0.06, 0.02, j.pick(FABRIC), { tilt: 0.03 });
  for (let k = 0; k < 4; k++) f.box('metal', l / 2 - 0.03, 0.4 + k * 0.28, w / 2 - 0.03, 0.04, 0.03, 0.03, col, 0); // ladder rungs
  return [];
}

/** Mattress on the floor (+ blanket). */
export function mattress(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('mattress'), VARIANTS);
  const j = f.rng(10);
  if (!f.hi) {
    f.box('cloth', 0, 0, 0, 0.9, 0.15, 1.9, '#b8b098');
    return [];
  }
  f.rb('cloth', 0, 0, 0, 0.9, 0.16, 1.9, 0.05, j.pick(['#b8b098', '#a8a088', '#c0b8a0']), { jitter: 0.1 });
  f.rb('cloth', 0, 0.16, 0.25, 0.86, 0.05, 1.1, 0.02, j.pick(FABRIC), { tilt: j.range(-0.03, 0.03) });
  f.rb('cloth', 0, 0.16, -0.7, 0.5, 0.1, 0.32, 0.05, '#d8d4c4');
  for (let k = 0; k < 3; k++) f.flat('prop', j.range(-0.3, 0.3), 0.161, j.range(-0.6, 0.6), j.range(0.1, 0.25), j.range(0.1, 0.25), '#6a5a3a', j.range(0, 3)); // stains
  return [];
}

/** Sofa (2–3 seats) with cushions, arms and back. */
export function sofa(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, w = 2.0, armchair = false): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('sofa', w, armchair), VARIANTS);
  const j = f.rng(11);
  const col = j.pick(FABRIC);
  if (armchair) w = 0.95;
  const d = 0.88;
  f.solidC(w, d, 0.85, 'cloth');
  if (!f.hi) {
    f.box('cloth', 0, 0, 0, w, 0.45, d, col);
    f.box('cloth', 0, 0.45, -d / 2 + 0.1, w, 0.4, 0.2, col);
    return [];
  }
  f.box('cloth', 0, 0.06, 0, w, 0.3, d, shade(col, 0.85));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box('wood', sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.08), 0.06, 0.06, 0.06, '#2a2018');
  const seats = armchair ? 1 : w > 2.1 ? 3 : 2;
  const sw = (w - 0.36) / seats;
  for (let k = 0; k < seats; k++) {
    const cx = -w / 2 + 0.18 + (k + 0.5) * sw;
    const missing = !armchair && j.chance(0.12);
    if (!missing) f.rb('cloth', cx, 0.36, 0.06, sw - 0.02, 0.14, d - 0.26, 0.05, shade(col, j.range(0.95, 1.08)), { tilt: j.range(-0.03, 0.03) });
    f.rb('cloth', cx, 0.4, -d / 2 + 0.14, sw - 0.02, 0.42, 0.18, 0.06, shade(col, j.range(0.95, 1.05)), { tilt: j.range(-0.05, 0.05) });
  }
  for (const s of [-1, 1]) f.rb('cloth', s * (w / 2 - 0.09), 0.06, 0, 0.18, 0.56, d, 0.07, shade(col, 0.92));
  if (j.chance(0.35)) f.rb('cloth', j.range(-w / 3, w / 3), 0.5, 0.05, 0.36, 0.1, 0.3, 0.05, j.pick(FABRIC), { tilt: 0.4, turn: 0.5 });
  return [];
}

/** Toilet (bowl, tank, seat). High/Medium only. */
export function toilet(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('toilet'), VARIANTS);
  if (!f.hi) return [];
  const j = f.rng(12);
  const col = j.pick(['#e0dcd0', '#d0ccc0', '#c8c4a8']);
  f.lathe('prop', [[0.12, 0], [0.13, 0.2], [0.2, 0.32], [0.21, 0.4], [0.17, 0.4]], 0, 0, 0.05, col, 14);
  f.box('prop', 0, 0.4, 0.05, 0.36, 0.025, 0.42, j.chance(0.5) ? '#d8d4c8' : '#3a3a3a');
  f.box('prop', 0, 0.4, -0.22, 0.38, 0.38, 0.18, col);
  f.box('prop', 0, 0.78, -0.22, 0.4, 0.03, 0.2, shade(col, 0.95));
  f.solidC(0.42, 0.6, 0.8, 'concrete', 0, -0.05);
  return [];
}

/** Wash basin on a pedestal with a mirror above. Returns the basin rim shelf. */
export function basin(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('basin'));
  const col = '#dcd8cc';
  if (!f.hi) {
    f.box('prop', 0, 0.75, 0, 0.55, 0.12, 0.42, col);
    return [f.surf(0, 0.87, -0.15, 0.5, 0.1)];
  }
  f.cyl('prop', 0, 0, -0.05, 0.09, 0.07, 0.75, 10, col, false);
  f.lathe('prop', [[0.05, 0], [0.22, 0.08], [0.27, 0.13], [0.24, 0.13]], 0, 0.75, 0.02, col, 14);
  f.box('prop', 0, 0.75, -0.15, 0.55, 0.12, 0.12, col);
  f.tube('metal', 0, 0.94, -0.16, 0.015, 0.14, '#b0b0a8', 'y', 6);
  f.tube('metal', 0, 1.0, -0.1, 0.012, 0.12, '#b0b0a8', 'z', 6);
  f.box('prop', 0, 1.25, -0.205, 0.5, 0.6, 0.01, '#6a7478');
  f.box('metal', 0, 1.23, -0.21, 0.54, 0.64, 0.008, '#4a4a46');
  f.solidC(0.55, 0.45, 0.9, 'concrete');
  return [f.surf(0, 0.87, -0.15, 0.5, 0.1)];
}

/** Bathtub with claw feet (or tiled), filthy water optional. */
export function bathtub(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('bathtub'), VARIANTS);
  const j = f.rng(13);
  f.solidC(1.7, 0.78, 0.6, 'concrete');
  if (!f.hi) {
    f.box('prop', 0, 0, 0, 1.7, 0.58, 0.78, '#d8d4c8');
    return [];
  }
  f.rb('prop', 0, 0.08, 0, 1.7, 0.5, 0.78, 0.18, '#d8d4c8');
  f.rb('prop', 0, 0.3, 0, 1.52, 0.3, 0.6, 0.12, '#8a8678');
  if (j.chance(0.5)) f.box('prop', 0, 0.42, 0, 1.4, 0.01, 0.52, '#3a4a32');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.sph('metal', sx * 0.68, 0.05, sz * 0.28, 0.06, '#8a7a4a', undefined, 6);
  f.tube('metal', -0.78, 0.68, 0, 0.02, 0.16, '#a0a098', 'y', 6);
  return [];
}

/** Old CRT television on a low cabinet; the cabinet top beside it is a surface. */
export function tv(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('tv'), VARIANTS);
  const j = f.rng(14);
  const col = j.pick(WOOD);
  f.solidC(1.2, 0.45, 1.05);
  f.box('wood', 0, 0, 0, 1.2, 0.5, 0.45, col);
  const tvc = j.pick(['#3a3a3a', '#5a4a3a', '#8a8a80']);
  f.box('prop', -0.2, 0.5, 0, 0.62, 0.52, 0.46, tvc);
  if (f.hi) {
    f.box('prop', -0.24, 0.57, 0.231, 0.46, 0.38, 0.01, j.chance(0.3) ? '#2a3a2a' : '#141618');
    f.box('prop', 0.04, 0.6, 0.232, 0.06, 0.3, 0.01, '#2a2a28');
    if (j.chance(0.6)) for (const s of [-1, 1]) f.tube('metal', -0.2 + s * 0.12, 1.18, -0.05, 0.006, 0.4, '#8a8a84', 'y', 4, { tilt: s * 0.45 });
    f.box('wood', 0, 0.06, 0.226, 1.12, 0.36, 0.01, shade(col, 0.85));
    if (j.chance(0.4)) f.flat('prop', -0.24, 0.24, 0.5, 0.5, 0.36, '#262626', 0.3); // broken screen glass on the floor
  }
  return [f.surf(0.38, 0.5, 0, 0.36, 0.4)];
}

/** Big valve radio cabinet. Top surface. */
export function radio(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('radio'), VARIANTS);
  const j = f.rng(15);
  const col = j.pick(['#6a4a2e', '#5a3a22', '#7a5a3a']);
  f.solidC(0.7, 0.4, 0.95);
  f.box('wood', 0, 0.15, 0, 0.7, 0.8, 0.4, col);
  if (f.hi) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box('wood', sx * 0.3, 0, sz * 0.16, 0.05, 0.15, 0.05, shade(col, 0.8));
    f.box('cloth', 0, 0.3, 0.201, 0.55, 0.36, 0.01, '#8a7a5a');
    f.box('prop', 0, 0.72, 0.202, 0.5, 0.12, 0.01, '#d8c890');
    for (const s of [-0.18, 0, 0.18]) f.tube('prop', s, 0.62, 0.21, 0.03, 0.03, '#2a2018', 'z', 8);
  }
  return [f.surf(0, 0.95, 0, 0.6, 0.32)];
}

/** Standing lamp, shade askew. High/Medium only. */
export function floorLamp(ctx: ChunkCtx, x: number, y: number, z: number): Surface[] {
  const f = new Frame(ctx, x, y, z, 0, sig('floorLamp'), VARIANTS);
  if (!f.hi) return [];
  const j = f.rng(16);
  f.cyl('metal', 0, 0, 0, 0.15, 0.15, 0.03, 10, '#2a2a28');
  f.tube('metal', 0, 0.8, 0, 0.015, 1.55, '#3a3a36', 'y', 6);
  f.lathe('cloth', [[0.22, 0], [0.14, 0.26], [0.13, 0.27]], 0, 1.4, 0, j.pick(['#c8b890', '#a86a4a', '#d8d0b8']), 12, j.range(-0.25, 0.25));
  return [];
}

/** Rug (flat, worn, sometimes rumpled). High/Medium only. */
export function rug(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, w = 2.0, d = 1.4): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('rug', w, d), VARIANTS);
  if (!f.hi) return [];
  const j = f.rng(17);
  const col = j.pick(['#6a3a3a', '#3a4a6a', '#6a5a3a', '#4a3a4a', '#5a6a5a']);
  f.flat('cloth', 0, 0.006, 0, w, d, col);
  f.flat('cloth', 0, 0.008, 0, w * 0.75, d * 0.65, shade(col, 1.25));
  f.flat('cloth', 0, 0.01, 0, w * 0.4, d * 0.3, shade(col, 0.8));
  return [];
}

/** One or a few cardboard boxes, some open. Tops are surfaces. */
export function cardboard(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, n = 1): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('cardboard', n), VARIANTS);
  const j = f.rng(18);
  const out: Surface[] = [];
  let ly = 0;
  for (let k = 0; k < n; k++) {
    const w = j.range(0.4, 0.6),
      h = j.range(0.3, 0.45),
      d = j.range(0.35, 0.5);
    const ox = k ? j.range(-0.05, 0.05) : 0,
      oz = k ? j.range(-0.05, 0.05) : 0;
    const r = j.range(-0.25, 0.25);
    const col = j.pick(['#b09a70', '#a08a60', '#c0a878', '#9a8458']);
    f.box('prop', ox, ly, oz, w, h, d, col, r, { jitter: 0.12 });
    if (f.hi && f.rng(405 + k).chance(0.4)) {
      for (const s of [-1, 1]) f.box('prop', ox + s * (w / 2 + 0.1) * Math.cos(r), ly + h - 0.02, oz - s * (w / 2 + 0.1) * Math.sin(r), 0.2, 0.015, d, shade(col, 0.9), r);
    } else if (f.hi) f.box('prop', ox, ly + h, oz, 0.05, 0.003, d + 0.01, '#c8b890', r);
    ly += h;
    if (k === n - 1) out.push(f.surf(ox, ly, oz, Math.min(w, d) * 0.9, Math.min(w, d) * 0.9));
  }
  if (ly > 0.3) f.solidC(0.55, 0.55, ly, 'cloth');
  return out;
}

/** A heap of bin bags. High/Medium only. */
export function trashBags(ctx: ChunkCtx, x: number, y: number, z: number, n = 3): Surface[] {
  const f = new Frame(ctx, x, y, z, 0, sig('trashBags', n), VARIANTS);
  if (!f.hi) return [];
  const j = f.rng(19);
  for (let k = 0; k < n; k++) {
    const a = j.range(0, TAU),
      r = k ? j.range(0.25, 0.5) : 0;
    const s = j.range(0.22, 0.32);
    const col = j.pick(['#1a1c1a', '#202420', '#2a2e2a', '#3a4a3a', '#4a4030']);
    f.sph('cloth', Math.cos(a) * r, s * 0.75 + (k > 2 ? 0.25 : 0), Math.sin(a) * r, s, col, [1, 0.8, 1.05], 8, 0.15);
    f.tube('cloth', Math.cos(a) * r, s * 1.45 + (k > 2 ? 0.25 : 0), Math.sin(a) * r, 0.03, 0.08, col, 'y', 5, { r2: 0.05, tilt: j.range(-0.4, 0.4) });
  }
  return [];
}

/** Tyres: a stack, or one lying around. High/Medium only. */
export function tyres(ctx: ChunkCtx, x: number, y: number, z: number, n = 1): Surface[] {
  const f = new Frame(ctx, x, y, z, 0, sig('tyres', n), VARIANTS);
  if (!f.hi) return [];
  const j = f.rng(20);
  for (let k = 0; k < n; k++) f.ring('prop', j.range(-0.04, 0.04), 0.1 + k * 0.2, j.range(-0.04, 0.04), 0.27, 0.1, '#1a1a18', true, 12);
  if (n >= 2) f.solidC(0.74, 0.74, n * 0.2, 'cloth');
  return [];
}

/** Wooden pallet; the deck is a surface. */
export function pallet(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, n = 1): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('pallet', n), VARIANTS);
  const j = f.rng(21);
  const col = j.pick(['#a08a60', '#8a7450', '#9a8458']);
  const H = 0.105;
  for (let k = 0; k < n; k++) {
    const ly = k * H,
      r = k ? j.range(-0.1, 0.1) : 0;
    if (!f.hi) {
      f.box('wood', 0, ly, 0, 1.2, H, 0.8, col, r);
      continue;
    }
    for (const s of [-0.35, 0, 0.35]) f.box('wood', 0, ly, s, 1.2, 0.08, 0.1, shade(col, 0.85), r);
    for (let p = 0; p < 6; p++) f.box('wood', -0.5 + p * 0.2, ly + 0.08, 0, 0.14, 0.025, 0.8, col, r, { jitter: 0.15 });
  }
  if (n > 2) f.solidC(1.2, 0.8, n * H);
  return [f.surf(0, n * H, 0, 1.1, 0.7)];
}

/** A wall of sandbags, `len` long along local X, `rows` high. */
export function sandbags(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, len = 2.4, rows = 3): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('sandbags', len, rows), VARIANTS);
  const j = f.rng(22);
  const h = rows * 0.2;
  f.solidC(len, 0.5, h, 'cloth');
  if (!f.hi) {
    f.box('cloth', 0, 0, 0, len, h, 0.5, '#7a6a4a');
    return [f.surf(0, h, 0, len - 0.3, 0.3)];
  }
  for (let r = 0; r < rows; r++) {
    const n = Math.max(1, Math.round(len / 0.55) - (r % 2));
    const off = r % 2 ? 0.27 : 0;
    for (let k = 0; k < n; k++) {
      const lx = -len / 2 + 0.28 + off + k * 0.55;
      if (lx > len / 2 - 0.2) continue;
      f.cap('cloth', lx, 0.1 + r * 0.19, j.range(-0.03, 0.03), 0.11, 0.3, j.pick(['#7a6a4a', '#8a7a58', '#6a5c40', '#7a7058']), 'x', 8, { turn: j.range(-0.1, 0.1), scale: [0.9, 1, 1.4], jitter: 0.1 });
    }
  }
  return [f.surf(0, h, 0, len - 0.3, 0.3)];
}

/** Oil drum (no loot). Lid is a surface. */
export function drum(ctx: ChunkCtx, x: number, y: number, z: number, tipped = false): Surface[] {
  if (!tipped) return prop(ctx, 'barrel', x, y, z, hrng(x, y, z, 23).range(0, TAU)).concat([{ x, y: y + 0.9, z, w: 0.36, d: 0.36, yaw: 0 }]);
  const f = new Frame(ctx, x, y, z, hrng(x, y, z, 24).range(0, TAU), sig('drumDown'), VARIANTS);
  const col = f.rng(25).pick(DRUM_COLS);
  f.tube('metal', 0, 0.3, 0, 0.3, 0.88, col, 'x', 12);
  if (f.hi) for (const s of [-0.15, 0.15]) f.tube('metal', s, 0.3, 0, 0.31, 0.03, shade(col, 0.8), 'x', 16, { open: true });
  f.solidC(0.88, 0.6, 0.6, 'metal');
  return [];
}

/** Cable reel (big wooden spool); its flat top is a surface (camp table). */
export function cableReel(ctx: ChunkCtx, x: number, y: number, z: number): Surface[] {
  const f = new Frame(ctx, x, y, z, 0, sig('cableReel'), VARIANTS);
  const j = f.rng(26);
  f.solidC(0.9, 0.9, 0.75);
  f.cyl('wood', 0, 0.7, 0, 0.5, 0.5, 0.05, 10, '#8a6a44');
  f.cyl('wood', 0, 0.05, 0, 0.32, 0.32, 0.65, 10, j.chance(0.5) ? '#2a2a28' : '#6a3a22');
  if (f.hi) {
    f.cyl('wood', 0, 0, 0, 0.5, 0.5, 0.05, 10, '#7a5c3a');
    f.cyl('prop', 0, 0.12, 0, 0.36, 0.36, 0.5, 14, '#1e1e1c', false);
  }
  return [{ x, y: y + 0.75, z, w: 0.62, d: 0.62, yaw: 0 }];
}

/** Traffic cone, maybe knocked over. High/Medium only. */
export function cone(ctx: ChunkCtx, x: number, y: number, z: number): Surface[] {
  const f = new Frame(ctx, x, y, z, hrng(x, y, z, 27).range(0, TAU), sig('cone'), VARIANTS);
  if (!f.hi) return [];
  const down = f.rng(28).chance(0.3);
  if (down) {
    f.tube('prop', 0, 0.16, 0, 0.16, 0.6, '#d0582a', 'x', 10, { r2: 0.03 });
    f.box('prop', -0.32, 0, 0, 0.04, 0.34, 0.34, '#2a2a28');
    return [];
  }
  f.box('prop', 0, 0, 0, 0.36, 0.04, 0.36, '#2a2a28');
  f.lathe('prop', [[0.16, 0], [0.03, 0.62], [0, 0.62]], 0, 0.04, 0, '#d0582a', 10);
  f.lathe('prop', [[0.105, 0], [0.075, 0.18], [0.07, 0.18]], 0, 0.24, 0, '#e8e8e0', 10);
  return [];
}

/** Sign on a post (street sign, warning triangle, faded notice). */
export function sign(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, kind: 'street' | 'warning' | 'notice' = 'street'): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('sign', kind), VARIANTS);
  const j = f.rng(29);
  const tilt = j.range(-0.12, 0.12);
  f.solidC(0.12, 0.12, 2.4, 'metal');
  if (!f.hi) {
    f.box('metal', 0, 0, 0, 0.07, 2.3, 0.07, '#5a5e5c');
    f.box('metal', 0, 1.9, 0.05, 0.6, 0.4, 0.03, kind === 'warning' ? '#d8b030' : '#2a5a8a');
    return [];
  }
  f.tube('metal', 0, 1.15, 0, 0.035, 2.3, '#5a5e5c', 'y', 8, { tilt });
  const top = 2.2;
  const sx = Math.sin(-tilt) * top;
  if (kind === 'warning') {
    f.prism('metal', sx, top - 0.5, 0.05, 0.7, 0.6, 0.03, '#d8b030', 0);
    f.prism('prop', sx, top - 0.46, 0.07, 0.5, 0.42, 0.005, '#e8e0c0', 0);
  } else if (kind === 'notice') {
    f.box('metal', sx, top - 0.7, 0.04, 0.6, 0.8, 0.03, '#e0dccc');
    for (let k = 0; k < 4; k++) f.box('prop', sx - 0.05, top - 0.2 - k * 0.14, 0.057, 0.4 - k * 0.05, 0.04, 0.005, '#3a3a3a');
  } else {
    f.box('metal', sx, top - 0.3, 0.04, 0.9, 0.22, 0.025, '#2a5a8a', j.range(-0.2, 0.2));
    f.box('prop', sx, top - 0.25, 0.055, 0.7, 0.08, 0.004, '#e8e8e0', j.range(-0.2, 0.2));
  }
  return [];
}

/** A fence panel `len` long: chain-link or planks. */
export function fence(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, len = 3.0, style: 'chain' | 'wood' | 'sheet' = 'chain'): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('fence', len, style), VARIANTS);
  const j = f.rng(30);
  const h = 1.8;
  f.solidC(len, 0.1, h, style === 'wood' ? 'wood' : 'metal');
  if (style === 'sheet') {
    f.box('corrugated', 0, 0, 0, len, h, 0.06, j.pick(['#6a3a22', '#7b4a2e', '#5a5a4a', '#4a5a5a']), 0, { jitter: 0.15, uv: [2.4, 2.5], bevel: 0 });
    return [];
  }
  if (style === 'wood') {
    if (!f.hi) {
      f.box('wood', 0, 0, 0, len, h * 0.9, 0.04, '#6a5a44');
      return [];
    }
    for (let k = 0; k < Math.round(len / 0.16); k++) if (j.chance(0.9)) f.box('wood', -len / 2 + 0.08 + k * 0.16, 0, 0, 0.13, h * j.range(0.8, 1.0), 0.025, j.pick(['#6a5a44', '#7a6a52', '#5a4a38']), 0, { jitter: 0.1 });
    for (const yy of [0.35, 1.3]) f.box('wood', 0, yy, -0.03, len, 0.1, 0.03, '#5a4a38');
    return [];
  }
  f.box('prop', 0, 0.05, 0, len, h - 0.05, 0.01, '#5a605e', 0);
  if (!f.hi) return [];
  for (const s of [-1, 1]) f.tube('metal', s * len / 2, h / 2, 0, 0.03, h, '#6a6e6a', 'y', 6);
  f.tube('metal', 0, h, 0, 0.02, len, '#6a6e6a', 'x', 6);
  return [];
}

/** Bicycle, standing on its kickstand or dumped flat. High/Medium only. */
export function bicycle(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('bicycle'), VARIANTS);
  const j = f.rng(31);
  const down = j.chance(0.5);
  if (!f.hi) return [];
  const col = j.pick(['#2a4a6a', '#7a2a2a', '#3a5a3a', '#6a6a6a', '#a07a2a']);
  if (down) {
    for (const s of [-0.5, 0.5]) f.ring('prop', s, 0.04, 0, 0.33, 0.025, '#1a1a18', true, 14);
    f.tube('metal', 0, 0.06, 0, 0.022, 0.62, col, 'x', 6);
    f.tube('metal', -0.08, 0.06, 0.12, 0.02, 0.45, col, 'x', 6, { turn: 0.5 });
    f.tube('metal', 0.42, 0.06, -0.18, 0.015, 0.5, '#3a3a3a', 'z', 6);
    return [];
  }
  const t = 0.18;
  for (const s of [-0.5, 0.5]) f.ring('prop', s, 0.34, 0, 0.32, 0.025, '#1a1a18', false, 14);
  f.tube('metal', -0.02, 0.62, 0, 0.022, 0.6, col, 'x', 6, { tilt: -0.08 });
  f.tube('metal', -0.05, 0.47, 0, 0.022, 0.6, col, 'x', 6, { tilt: 0.75 });
  f.tube('metal', -0.28, 0.5, 0, 0.02, 0.4, col, 'y', 6, { tilt: 0.3 });
  f.tube('metal', 0.42, 0.55, 0, 0.02, 0.45, col, 'y', 6, { tilt: -0.3 });
  f.box('cloth', -0.3, 0.72, 0, 0.2, 0.04, 0.1, '#1a1a1a');
  f.tube('metal', 0.36, 0.82, 0, 0.015, 0.45, '#3a3a3a', 'z', 6);
  f.tube('metal', -0.35, 0.15, t, 0.012, 0.32, '#3a3a3a', 'y', 4, { tilt: 0.4 });
  return [];
}

/** Shopping trolley (wire basket), sometimes on its side. High/Medium only. */
export function cart(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('cart'), VARIANTS);
  if (!f.hi) return [];
  const j = f.rng(32);
  const c = '#8a8e8a';
  const L = 0.85,
    W = 0.52;
  f.solidC(L + 0.2, W, 1.0, 'metal');
  f.box('metal', 0, 0.15, 0, L, 0.02, W - 0.06, '#5a5e5a');
  f.box('prop', 0, 0.45, 0, L - 0.05, 0.01, W - 0.1, '#6a6e6a');
  for (const s of [-1, 1]) {
    f.box('prop', 0, 0.45, s * (W / 2), L, 0.45, 0.01, '#7a7e7a');
    for (let k = 0; k < 5; k++) f.box('metal', -L / 2 + 0.05 + k * (L / 5), 0.45, s * (W / 2), 0.012, 0.45, 0.015, c);
    f.box('metal', 0, 0.9, s * (W / 2), L, 0.02, 0.02, c);
  }
  f.box('prop', L / 2, 0.45, 0, 0.01, 0.45, W, '#7a7e7a');
  f.box('prop', -L / 2, 0.45, 0, 0.01, 0.45, W, '#7a7e7a');
  f.box('metal', -L / 2 - 0.1, 0.98, 0, 0.04, 0.04, W, j.pick(['#a03a2a', '#2a5a8a']));
  for (const s of [-1, 1]) f.box('metal', -L / 2 - 0.05, 0.6, s * (W / 2), 0.02, 0.4, 0.02, c);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    f.tube('metal', sx * (L / 2 - 0.05), 0.09, sz * (W / 2 - 0.05), 0.012, 0.15, c, 'y', 4);
    f.tube('prop', sx * (L / 2 - 0.05), 0.05, sz * (W / 2 - 0.05), 0.045, 0.03, '#1a1a1a', 'z', 8);
  }
  return [];
}

/** Pram with a hood, left behind. High/Medium only. */
export function pram(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('pram'), VARIANTS);
  if (!f.hi) return [];
  const j = f.rng(33);
  const col = j.pick(['#2a3a5a', '#5a2a3a', '#3a4a3a', '#6a6a6a']);
  f.solidC(0.85, 0.55, 1.0, 'metal');
  f.rb('cloth', 0, 0.38, 0, 0.75, 0.32, 0.5, 0.12, col);
  f.tube('cloth', -0.18, 0.7, 0, 0.25, 0.5, shade(col, 0.85), 'z', 12, { scale: [1, 1, 1] });
  f.box('metal', 0.45, 0.6, 0, 0.03, 0.03, 0.46, '#3a3a3a');
  f.tube('metal', 0.4, 0.5, 0, 0.012, 0.32, '#3a3a3a', 'y', 4, { tilt: 0.3 });
  for (const sx of [-0.28, 0.28]) for (const sz of [-0.26, 0.26]) f.ring('prop', sx, 0.15, sz, 0.14, 0.02, '#1a1a1a', false, 10);
  return [];
}

/** Rubble pile: concrete chunks, bent rebar, a plank. Low collider on big piles. */
export function rubble(ctx: ChunkCtx, x: number, y: number, z: number, r = 1.0, color = '#7a7a72'): Surface[] {
  const f = new Frame(ctx, x, y, z, 0, sig('rubble', r, color), VARIANTS);
  if (!f.hi) return [];
  const j = f.rng(34);
  const n = Math.round(4 + r * 5);
  for (let k = 0; k < n; k++) {
    const a = j.range(0, TAU),
      d = Math.sqrt(j.next()) * r;
    const s = j.range(0.08, 0.28) * (1 - d / (r * 1.6));
    f.rock('trim', Math.cos(a) * d, s * 0.5 + (d < r * 0.4 ? j.range(0, 0.15) : 0), Math.sin(a) * d, s, shade(color, j.range(0.8, 1.15)), j);
  }
  for (let k = 0; k < Math.round(r * 2); k++) f.tube('metal', j.range(-r, r) * 0.5, 0.2, j.range(-r, r) * 0.5, 0.01, j.range(0.5, 1.1), '#5a3a2a', 'x', 4, { tilt: j.range(-0.6, 0.6), turn: j.range(0, TAU) });
  if (j.chance(0.4)) f.box('wood', j.range(-r, r) * 0.4, 0.1, j.range(-r, r) * 0.4, 1.4, 0.04, 0.16, '#6a5a44', j.range(0, TAU));
  if (r > 0.9) f.solidC(r * 1.1, r * 1.1, 0.3, 'concrete');
  return [];
}

/** A pile of planks (salvage), stacked crosswise. Top is a surface. */
export function planks(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, layers = 3): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('planks', layers), VARIANTS);
  const j = f.rng(35);
  if (!f.hi) {
    f.box('wood', 0, 0, 0, 2.0, layers * 0.05, 0.6, '#7a6a52');
    return [f.surf(0, layers * 0.05, 0, 1.4, 0.4)];
  }
  for (let l = 0; l < layers; l++)
    for (let k = 0; k < 4; k++) if (j.chance(0.85)) f.box('wood', j.range(-0.1, 0.1), l * 0.05, -0.24 + k * 0.16, j.range(1.6, 2.2), 0.045, 0.14, j.pick(['#7a6a52', '#6a5a44', '#8a7458', '#5a4a38']), j.range(-0.06, 0.06), { jitter: 0.15 });
  if (layers > 4) f.solidC(2.0, 0.65, layers * 0.05);
  return [f.surf(0, layers * 0.05, 0, 1.4, 0.4)];
}

/** Broken glass shards. High/Medium only. */
export function glass(ctx: ChunkCtx, x: number, y: number, z: number, r = 0.6): Surface[] {
  const f = new Frame(ctx, x, y, z, 0, sig('glass', r), VARIANTS);
  if (!f.hi) return [];
  const j = f.rng(36);
  for (let k = 0; k < 8; k++) f.flat('prop', j.range(-r, r), 0.004 + k * 0.0005, j.range(-r, r), j.range(0.04, 0.16), j.range(0.03, 0.12), j.pick(['#8aa0a8', '#6a8088', '#a8b8c0']), j.range(0, 3));
  return [];
}

/** Papers strewn on the floor. High/Medium only. */
export function papers(ctx: ChunkCtx, x: number, y: number, z: number, r = 0.8, n = 7): Surface[] {
  const f = new Frame(ctx, x, y, z, 0, sig('papers', r, n), VARIANTS);
  if (!f.hi) return [];
  const j = f.rng(37);
  for (let k = 0; k < n; k++) f.flat('prop', j.range(-r, r), 0.003 + k * 0.0006, j.range(-r, r), 0.21, 0.29, j.pick(['#e8e4d8', '#d8d0b8', '#c8c0a8', '#e0d8c8']), j.range(0, 3));
  return [];
}

/** A fallen ceiling panel with dangling wires. High/Medium only. */
export function ceilingPanel(ctx: ChunkCtx, x: number, y: number, z: number, ceil = 3.2): Surface[] {
  const f = new Frame(ctx, x, y, z, hrng(x, y, z, 38).range(0, TAU), sig('ceilingPanel', ceil), VARIANTS);
  if (!f.hi) return [];
  const j = f.rng(39);
  f.box('prop', 0, 0, 0, 1.2, 0.02, 0.6, '#c8c4b8', 0);
  f.box('prop', 0.3, 0.02, 0.25, 0.6, 0.02, 0.6, '#b8b4a8', 0.7);
  for (let k = 0; k < 2; k++) f.tube('prop', j.range(-0.4, 0.4), ceil - 0.5, j.range(-0.3, 0.3), 0.008, 1.0, '#1a1a1a', 'y', 4, { tilt: j.range(-0.3, 0.3) });
  f.box('metal', 0, ceil - 0.03, 0, 1.25, 0.03, 0.04, '#8a8a84', 0.1);
  return [];
}

/** A pipe run along local X at height h, with brackets and a valve wheel. */
export function pipeRun(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, len = 3.0, h = 2.4, n = 2): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('pipeRun', len, h, n), VARIANTS);
  const j = f.rng(40);
  for (let k = 0; k < n; k++) {
    const r = j.range(0.05, 0.12);
    f.tube('metal', 0, h - k * 0.32, 0, r, len, j.pick(['#5a5e5a', '#6a5a4a', '#4a5a5a', '#7a4a32']), 'x', 10);
  }
  if (!f.hi) return [];
  for (let s = -len / 2 + 0.4; s < len / 2; s += 1.2) f.box('metal', s, h - (n - 1) * 0.32 - 0.15, -0.12, 0.05, (n - 1) * 0.32 + 0.3, 0.06, '#3a3a36');
  const vx = j.range(-len / 3, len / 3);
  f.tube('metal', vx, h + 0.15, 0, 0.03, 0.2, '#4a4a46', 'y', 6);
  f.ring('metal', vx, h + 0.27, 0, 0.13, 0.015, '#a02a22', true, 12);
  return [];
}

/** A pup tent of patched canvas. Collider on its body. */
export function tent(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, color?: string): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('tent', color), VARIANTS);
  const j = f.rng(42);
  const col = color ?? j.pick(['#5b7a3a', '#2f6f7a', '#a0522d', '#8a7a4a', '#6a6a58']);
  // Ridge along local Z; open end towards +Z.
  f.solidC(1.9, 2.0, 1.3, 'cloth', 0, -0.1);
  f.prism('cloth', 0, 0, -0.1, 2.2, 1.3, 1.9, col, Math.PI / 2, f.hi ? 0.12 : 0);
  if (!f.hi) return [];
  f.tube('wood', 0, 0.68, 0.98, 0.025, 1.36, '#5b4330', 'y', 6);
  f.tube('wood', 0, 0.68, -1.18, 0.025, 1.36, '#5b4330', 'y', 6);
  f.prism('cloth', 0, 0.01, 0.95, 0.9, 0.9, 0.02, shade(col, 0.6), 0); // dark doorway
  for (const s of [-1, 1]) f.tube('prop', s * 1.25, 0.25, 1.1, 0.006, 0.9, '#c8c0a8', 'y', 4, { tilt: s * 1.0 });
  return [];
}

/** Sleeping bag / bedroll, rolled or spread. High/Medium; on Low a flat box. */
export function bedroll(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('bedroll'), VARIANTS);
  const j = f.rng(44);
  const col = j.pick(['#5a5a6a', '#6a4a3a', '#3a4a5a', '#4a5a3a', '#7a6a3a']);
  if (!f.hi) {
    f.box('cloth', 0, 0, 0, 0.8, 0.08, 1.9, col);
    return [];
  }
  if (j.chance(0.3)) {
    f.cap('cloth', 0, 0.15, 0, 0.15, 0.55, col, 'x', 10);
    for (const s of [-0.2, 0.2]) f.tube('cloth', s, 0.15, 0, 0.155, 0.03, '#2a2018', 'x', 10);
    return [];
  }
  f.rb('cloth', 0, 0, 0, 0.8, 0.09, 1.9, 0.04, col, { jitter: 0.1 });
  f.rb('cloth', 0.05, 0.09, 0.3, 0.74, 0.05, 1.1, 0.02, shade(col, 1.15), { tilt: 0.04 });
  f.rb('cloth', 0, 0.09, -0.75, 0.45, 0.1, 0.28, 0.04, '#c8c0a8');
  return [];
}

/** Campfire: stone ring, logs, glowing embers, a light; optional tripod pot. */
export function campfire(ctx: ChunkCtx, x: number, y: number, z: number, lit = true, pot = false): Surface[] {
  const f = new Frame(ctx, x, y, z, hrng(x, y, z, 45).range(0, TAU), sig('campfire', lit, pot), VARIANTS);
  const j = f.rng(46);
  if (lit && f.on) ctx.light({ x, y: y + 0.8, z, color: '#ff8a3a', intensity: 4, distance: 9, flicker: true });
  if (lit) f.cyl('glowWarm', 0, 0, 0, 0.28, 0.06, 0.18, 6, '#ffb070');
  if (!f.hi) {
    f.cyl('trim', 0, 0, 0, 0.5, 0.5, 0.08, 8, '#5a5a52', false);
    return [];
  }
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * TAU;
    f.rock('trim', Math.cos(a) * 0.45, 0.06, Math.sin(a) * 0.45, 0.11, j.pick(['#5a5a52', '#6a6a60', '#4a4a44']), j);
  }
  for (let k = 0; k < 4; k++) f.tube('wood', 0, 0.1, 0, 0.04, 0.55, k % 2 ? '#3a2a1a' : '#2a1e14', 'x', 6, { turn: (k / 4) * Math.PI, tilt: 0.25 });
  f.flat('prop', 0, 0.005, 0, 0.7, 0.7, '#1a1612');
  if (lit) for (let k = 0; k < 4; k++) f.rock('glowWarm', j.range(-0.15, 0.15), 0.05, j.range(-0.15, 0.15), 0.05, '#ff9a50', j);
  if (pot) {
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU;
      f.tube('wood', Math.cos(a) * 0.32, 0.5, Math.sin(a) * 0.32, 0.015, 1.05, '#4a3a2a', 'y', 4, { tilt: 0.3, turn: -a + Math.PI });
    }
    f.lathe('metal', [[0.1, 0], [0.15, 0.04], [0.15, 0.18], [0.14, 0.18]], 0, 0.42, 0, '#2a2a28', 12);
    f.tube('metal', 0, 0.78, 0, 0.004, 0.3, '#2a2a28', 'y', 4);
  }
  return [];
}

/** A washing line between two posts with clothes on it. */
export function laundry(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, len = 4.0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('laundry', len), VARIANTS);
  const j = f.rng(47);
  for (const s of [-1, 1]) {
    f.box('wood', s * len / 2, 0, 0, 0.08, 1.9, 0.08, '#5b4330');
    f.solidC(0.12, 0.12, 1.9, 'wood', s * len / 2, 0);
  }
  if (!f.hi) return [];
  f.box('prop', 0, 1.82, 0, len, 0.012, 0.012, '#c8c0a8');
  const cols = ['#c8c0a8', '#6a3a3a', '#3a4a6a', '#d8d0b8', '#5a6a4a', '#8a6a4a', '#a8a8b8'];
  for (let t = -len / 2 + 0.4; t < len / 2 - 0.3; t += j.range(0.45, 0.8)) {
    const w = j.range(0.3, 0.6),
      h = j.range(0.35, 0.8);
    f.box('cloth', t, 1.83 - h, 0, w, h, 0.01, j.pick(cols), j.range(-0.08, 0.08), { jitter: 0.1 });
    f.box('wood', t - w / 2 + 0.04, 1.8, 0, 0.02, 0.06, 0.02, '#a08a60');
  }
  return [];
}

/** Planter box or kelp pot. Pot is High/Medium; box always (with surface rim). */
export function planterPot(ctx: ChunkCtx, x: number, y: number, z: number, kind: 'pot' | 'box' | 'bucket' = 'pot'): Surface[] {
  const f = new Frame(ctx, x, y, z, hrng(x, y, z, 48).range(0, TAU), sig('planterPot', kind), VARIANTS);
  const j = f.rng(49);
  const green = j.pick(['#3c5a2a', '#4a6a30', '#5a7a3a', '#3a6a4a']);
  if (kind === 'box') {
    f.solidC(1.4, 0.6, 0.5);
    f.box('wood', 0, 0, 0, 1.4, 0.45, 0.6, '#7a5a3a', 0, { jitter: 0.12 });
    f.box('prop', 0, 0.45, 0, 1.3, 0.04, 0.5, '#3a2a1a');
    if (f.hi) for (let k = 0; k < 6; k++) f.cap('prop', -0.5 + k * 0.2, 0.62, j.range(-0.12, 0.12), 0.05, j.range(0.15, 0.4), green, 'y', 6, { tilt: j.range(-0.35, 0.35), turn: j.range(0, 3), scale: [1.6, 1, 0.4] });
    return [];
  }
  if (!f.hi) return [];
  if (kind === 'bucket') {
    f.lathe('metal', [[0.13, 0], [0.16, 0.3], [0.165, 0.3]], 0, 0, 0, j.pick(['#6a6e66', '#5a6a8a', '#8a4a3a']), 12);
    f.cyl('prop', 0, 0.22, 0, 0.15, 0.15, 0.02, 10, '#2a3a32');
    return [];
  }
  f.lathe('prop', [[0.15, 0], [0.22, 0.4], [0.24, 0.42], [0.21, 0.42]], 0, 0, 0, j.pick(['#a05a3a', '#8a4a2e', '#6a6a60', '#3a4a5a']), 12);
  for (let k = 0; k < 5; k++) f.cap('cloth', j.range(-0.08, 0.08), 0.62 + k * 0.05, j.range(-0.08, 0.08), 0.04, j.range(0.25, 0.6), green, 'y', 6, { tilt: j.range(-0.5, 0.5), turn: j.range(0, 3), scale: [1.8, 1, 0.35] });
  return [];
}

/** An open crate of goods (fish, produce, scrap, bottles). Decorative fill on High/Medium. */
export function goodsCrate(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, goods: 'fish' | 'produce' | 'scrap' | 'bottles' = 'produce'): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('goodsCrate', goods), VARIANTS);
  const j = f.rng(50);
  f.solidC(0.7, 0.5, 0.35);
  f.box('wood', 0, 0, 0, 0.7, 0.3, 0.5, j.pick(CRATE_WOOD), 0, { jitter: 0.15 });
  if (!f.hi) return [];
  for (const s of [-1, 1]) f.box('wood', 0, 0.24, s * 0.24, 0.72, 0.07, 0.03, '#6a5034');
  const n = 7;
  for (let k = 0; k < n; k++) {
    const lx = j.range(-0.25, 0.25),
      lz = j.range(-0.16, 0.16);
    if (goods === 'fish') f.cap('prop', lx, 0.3, lz, 0.04, 0.18, j.pick(['#8a9aa0', '#6a7a80', '#a0a8a0']), 'x', 6, { turn: j.range(-0.5, 0.5), scale: [1, 0.6, 1] });
    else if (goods === 'produce') f.sph('prop', lx, 0.3, lz, 0.06, j.pick(['#5a7a3a', '#8a6a2a', '#7a3a2a', '#4a6a2a']), undefined, 6);
    else if (goods === 'bottles') f.tube('prop', lx, 0.35, lz, 0.03, 0.2, j.pick(['#3a6a4a', '#5a3a22', '#8aa0a8']), 'y', 6);
    else f.rock('metal', lx, 0.3, lz, 0.06, j.pick(['#6a5a4a', '#7a7a70', '#5a3a2a']), j);
  }
  return [];
}

/** A heap of fishing net with floats. High/Medium only. */
export function netHeap(ctx: ChunkCtx, x: number, y: number, z: number): Surface[] {
  const f = new Frame(ctx, x, y, z, hrng(x, y, z, 51).range(0, TAU), sig('netHeap'), VARIANTS);
  if (!f.hi) return [];
  const j = f.rng(52);
  f.sph('cloth', 0, 0.05, 0, 0.6, '#3a4a3a', [1.3, 0.35, 1], 10, 0.2);
  f.sph('cloth', 0.3, 0.12, 0.2, 0.35, '#4a4a38', [1.2, 0.4, 1], 8, 0.2);
  for (let k = 0; k < 6; k++) f.sph('prop', j.range(-0.6, 0.6), 0.12, j.range(-0.4, 0.4), 0.06, j.pick(['#d0582a', '#e8e4d8', '#d8b030']), [1.4, 1, 1], 6);
  return [];
}

/** Mooring buoy / fender. */
export function buoyProp(ctx: ChunkCtx, x: number, y: number, z: number): Surface[] {
  const f = new Frame(ctx, x, y, z, hrng(x, y, z, 53).range(0, TAU), sig('buoyProp'), VARIANTS);
  if (!f.hi) return [];
  const j = f.rng(54);
  const col = j.pick(['#c03a2a', '#e8e4d8', '#d8b030', '#d0582a']);
  f.sph('prop', 0, 0.28, 0, 0.3, col, [1, 0.95, 1], 12);
  f.ring('metal', 0, 0.6, 0, 0.06, 0.015, '#4a4a46', false, 8);
  return [];
}

/** Water cooler with a half-empty bottle. High/Medium only. */
export function waterCooler(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('waterCooler'));
  if (!f.hi) return [];
  f.box('metal', 0, 0, 0, 0.32, 1.0, 0.32, '#d8d8d0');
  f.box('prop', 0, 0.6, 0.161, 0.2, 0.12, 0.01, '#2a2a2a');
  f.lathe('prop', [[0.13, 0], [0.14, 0.05], [0.14, 0.32], [0.05, 0.42], [0.03, 0.45]], 0, 1.0, 0, '#6a9ab8', 12);
  f.solidC(0.32, 0.32, 1.45, 'metal');
  return [];
}

/** Metro ticket machine with a dead (or barely lit) screen. */
export function ticketMachine(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('ticketMachine'), VARIANTS);
  const j = f.rng(55);
  f.solidC(0.7, 0.5, 1.7, 'metal');
  f.box('metal', 0, 0, 0, 0.7, 1.7, 0.5, '#3a5a6a', 0, { bevel: 0.04 });
  if (!f.hi) return [];
  f.box(j.chance(0.3) ? 'glowCyan' : 'prop', 0, 1.1, 0.251, 0.4, 0.3, 0.01, '#2a3a44');
  for (let k = 0; k < 6; k++) f.box('prop', -0.12 + (k % 3) * 0.12, 0.85 - Math.floor(k / 3) * 0.08, 0.255, 0.08, 0.05, 0.01, '#c8c4b8');
  f.box('prop', 0.2, 0.9, 0.255, 0.04, 0.12, 0.01, '#111');
  f.box('prop', 0, 0.35, 0.255, 0.3, 0.1, 0.01, '#111');
  f.box('metal', 0, 1.62, 0.28, 0.6, 0.06, 0.12, '#2a4a5a');
  return [];
}

/** A poster / notice flat on a wall (the wall face is local z = 0). High/Medium only. */
export function poster(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, h = 1.4): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('poster', h), VARIANTS);
  if (!f.hi) return [];
  const j = f.rng(56);
  const w = j.range(0.45, 0.8),
    ph = w * 1.4;
  f.plate('prop', 0, h, 0.01, w, ph, j.pick(['#c8b890', '#a8c0c8', '#d8a888', '#b8c8a0', '#e0d8c8']));
  f.plate('prop', j.range(-0.05, 0.05), h + ph * 0.55, 0.012, w * 0.7, ph * 0.35, j.pick(['#6a2a22', '#2a4a6a', '#3a5a3a', '#2a2a2a']));
  f.plate('prop', 0, h + 0.08, 0.012, w * 0.8, 0.06, '#2a2a2a');
  return [];
}

/** Heavy workbench with a vice and a pegboard. Top is a surface. */
export function workbench(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, w = 2.0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('workbench', w), VARIANTS);
  const j = f.rng(57);
  f.solidC(w, 0.8, 0.95);
  f.box('wood', 0, 0.88, 0, w, 0.07, 0.8, '#6b4a2e', 0, { jitter: 0.12 });
  if (!f.hi) {
    for (const s of [-1, 1]) f.box('wood', s * (w / 2 - 0.1), 0, 0, 0.08, 0.88, 0.7, '#5b4330');
    return [f.surf(0.15, 0.95, 0.05, w - 0.6, 0.6)];
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box('wood', sx * (w / 2 - 0.08), 0, sz * 0.32, 0.08, 0.88, 0.08, '#5b4330');
  f.box('wood', 0, 0.2, 0, w - 0.2, 0.03, 0.7, '#5b4330');
  f.box('metal', -w / 2 + 0.25, 0.95, 0.3, 0.16, 0.14, 0.24, '#3a4a5a');
  f.box('metal', -w / 2 + 0.25, 1.0, 0.44, 0.03, 0.03, 0.2, '#8a8a84');
  f.box('wood', 0, 0.95, -0.38, w, 0.9, 0.04, '#8a7458');
  const tools = ['#8a8a84', '#a03a2a', '#3a3a3a', '#c8a030'];
  for (let k = 0; k < 6; k++) f.box('metal', -w / 2 + 0.3 + k * ((w - 0.6) / 5), 1.3 + j.range(0, 0.3), -0.35, 0.04, j.range(0.15, 0.3), 0.02, j.pick(tools), j.range(-0.4, 0.4));
  // Scattered junk on the bottom shelf.
  f.box('prop', w / 4, 0.23, 0, 0.35, 0.2, 0.3, '#a08a60', 0.2);
  return [f.surf(0.15, 0.95, 0.05, w - 0.6, 0.6)];
}

/** Rack of improvised rifles and harpoons (decor geometry). */
export function weaponRack(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('weaponRack'), VARIANTS);
  f.solidC(1.4, 0.4, 1.4);
  f.box('wood', 0, 0, -0.1, 1.4, 0.1, 0.35, '#5b4330');
  if (!f.hi) {
    f.box('wood', 0, 0.1, -0.15, 1.4, 1.2, 0.08, '#5b4330');
    return [];
  }
  f.box('wood', 0, 1.15, -0.15, 1.4, 0.08, 0.12, '#5b4330');
  for (const s of [-1, 1]) f.box('wood', s * 0.66, 0, -0.15, 0.08, 1.3, 0.08, '#4a3622');
  const j = f.rng(58);
  for (let k = 0; k < 5; k++) {
    if (!j.chance(0.75)) continue;
    const lx = -0.5 + k * 0.25;
    f.box('metal', lx, 0.1, -0.08, 0.04, 1.1, 0.05, j.pick(['#3a3a36', '#4a4a44', '#5a4a3a']), 0, {});
    f.box('wood', lx, 0.1, -0.06, 0.07, 0.35, 0.06, '#6a4a2e');
  }
  return [];
}

/** Control console with screens and buttons (labs, subs, Konsortiet). Surface on the front ledge. */
export function controlConsole(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, w = 1.6, clean = false): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('controlConsole', w, clean), VARIANTS);
  const j = f.rng(59);
  const col = clean ? '#e6eaec' : j.pick(['#5a6264', '#4a5a5a', '#6a6a60']);
  f.solidC(w, 0.7, 1.2, 'metal');
  f.box('metal', 0, 0, -0.05, w, 0.8, 0.6, col);
  f.box('metal', 0, 0.8, -0.2, w, 0.45, 0.3, shade(col, 0.9));
  if (f.hi) {
    for (let k = 0; k < Math.max(1, Math.round(w / 0.55)); k++) {
      const lx = -w / 2 + 0.3 + k * 0.55;
      if (lx > w / 2 - 0.2) break;
      f.box(j.chance(clean ? 0.9 : 0.4) ? 'glowCyan' : 'prop', lx, 0.88, -0.05, 0.42, 0.3, 0.01, clean ? '#bff' : '#2a3a3a');
    }
    for (let k = 0; k < 8; k++) f.box(j.chance(0.3) ? 'glowRed' : 'prop', -w / 2 + 0.15 + k * ((w - 0.3) / 7), 0.8, 0.12, 0.05, 0.02, 0.04, j.pick(['#c8c4b8', '#a03a2a', '#3a6a3a']));
  }
  return [f.surf(0, 0.8, 0.1, w - 0.1, 0.2)];
}

/** Chart table: a table with a sea chart, dividers and a lamp. */
export function chartTable(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0): Surface[] {
  const s = table(ctx, x, y, z, yaw, 1.6, 1.0, 0.9, 'wood');
  const f = new Frame(ctx, x, y, z, yaw, sig('chartTop'));
  if (f.hi) {
    f.flat('prop', 0, 0.902, 0, 1.2, 0.8, '#d8d0b0', 0.05);
    f.flat('prop', 0.1, 0.904, 0.05, 0.5, 0.35, '#8ab0b8', 0.2);
    f.flat('prop', -0.3, 0.904, -0.2, 0.3, 0.2, '#8ab0b8', 0.1);
  }
  return s.map((q) => ({ ...q, w: 0.5, d: 0.5, x: f.wx(0.45, 0.2), z: f.wz(0.45, 0.2) }));
}

/** Cluster of candles (glowing) on a puddle of wax. High/Medium; one glow nub on Low. */
export function candles(ctx: ChunkCtx, x: number, y: number, z: number, n = 5, r = 0.25): Surface[] {
  const f = new Frame(ctx, x, y, z, 0, sig('candles', n, r), VARIANTS);
  const j = f.rng(60);
  if (!f.hi) {
    f.cyl('glowWarm', 0, 0, 0, 0.05, 0.05, 0.2, 4, '#fff');
    return [];
  }
  f.flat('prop', 0, 0.003, 0, r * 2.2, r * 2.2, '#d8d0b8', j.range(0, 1));
  for (let k = 0; k < n; k++) {
    const a = j.range(0, TAU),
      d = j.range(0, r);
    const h = j.range(0.06, 0.3);
    f.cyl('prop', Math.cos(a) * d, 0, Math.sin(a) * d, 0.03, 0.028, h, 6, '#e8e0c8', true);
    f.cyl('glowWarm', Math.cos(a) * d, h, Math.sin(a) * d, 0.012, 0.0, 0.05, 4, '#fff');
  }
  return [];
}

/** Offering pile: shells, bones, kelp. High/Medium only. */
export function offerings(ctx: ChunkCtx, x: number, y: number, z: number, r = 0.4): Surface[] {
  const f = new Frame(ctx, x, y, z, 0, sig('offerings', r), VARIANTS);
  if (!f.hi) return [];
  const j = f.rng(61);
  for (let k = 0; k < 10; k++) {
    const a = j.range(0, TAU),
      d = j.range(0, r);
    if (k % 3 === 0) f.tube('prop', Math.cos(a) * d, 0.03, Math.sin(a) * d, 0.02, j.range(0.15, 0.3), '#d8d0b8', 'x', 5, { turn: j.range(0, TAU) });
    else f.lathe('prop', [[0.0, 0], [0.05, 0.02], [0.03, 0.08], [0, 0.11]], Math.cos(a) * d, 0, Math.sin(a) * d, j.pick(['#e8dcc8', '#d8b8a0', '#c8c0b0']), 6, j.range(-1.2, 1.2));
  }
  f.cap('cloth', 0, 0.03, 0, 0.04, r * 1.4, '#3c5a2a', 'x', 6, { turn: j.range(0, 3), scale: [1.6, 0.4, 1] });
  return [];
}

/** Lab bench (white, with glassware and a fume hood or rack). Top is a surface. */
export function labBench(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, w = 2.0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('labBench', w), VARIANTS);
  const j = f.rng(62);
  f.solidC(w, 0.75, 0.92, 'metal');
  f.box('metal', 0, 0, 0, w, 0.88, 0.72, '#c8d0d4', 0, { jitter: 0.05 });
  f.box('metal', 0, 0.88, 0, w + 0.04, 0.04, 0.76, '#2a3236');
  if (f.hi) {
    for (let k = 0; k < Math.round(w / 0.5); k++) f.box('metal', -w / 2 + 0.25 + k * 0.5, 0.06, 0.361, 0.44, 0.76, 0.01, '#d8e0e4');
    for (let k = 0; k < 4; k++) {
      const lx = -w / 2 + 0.25 + k * 0.18;
      if (k % 2) f.lathe('glowCyan', [[0.04, 0], [0.06, 0.06], [0.02, 0.14], [0.018, 0.2]], lx, 0.92, -0.22, '#9ff', 8);
      else f.tube('prop', lx, 1.0, -0.22, 0.025, 0.16, '#a8c8d0', 'y', 6);
    }
    f.box('metal', w / 2 - 0.3, 0.92, -0.2, 0.4, 0.3, 0.3, '#8a9294');
    f.box(j.chance(0.5) ? 'glowCyan' : 'prop', w / 2 - 0.3, 0.98, -0.049, 0.3, 0.15, 0.005, '#2a3a3a');
  }
  return [f.surf(-0.15, 0.92, 0.12, w - 0.8, 0.42)];
}

/** Specimen tank (glowing cylinder) – lab / Konsortiet. */
export function tankProp(ctx: ChunkCtx, x: number, y: number, z: number, color = '#6fa'): Surface[] {
  const f = new Frame(ctx, x, y, z, 0, sig('tankProp', color));
  f.solidC(1.3, 1.3, 2.5, 'metal');
  f.cyl('metal', 0, 0, 0, 0.65, 0.65, 0.3, 12, '#6a7276');
  f.cyl('glowCyan', 0, 0.3, 0, 0.55, 0.55, 1.9, 12, color, false);
  f.cyl('metal', 0, 2.2, 0, 0.65, 0.65, 0.3, 12, '#6a7276');
  if (f.hi) {
    for (const k of [0, 1, 2]) f.tube('metal', Math.cos(k * 2.1) * 0.6, 1.25, Math.sin(k * 2.1) * 0.6, 0.03, 1.9, '#4a5256', 'y', 6);
    f.sph('prop', 0, 1.1, 0, 0.2, '#3a4a3a', [1, 1.6, 0.8], 8);
  }
  return [];
}

/** A stack of crates (no loot). The top crate is a surface. */
export function crateStack(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, n = 2): Surface[] {
  const j = hrng(x, y, z, 63);
  let top: Surface[] = [];
  for (let k = 0; k < n; k++) {
    const ox = k ? j.range(-0.08, 0.08) : 0,
      oz = k ? j.range(-0.08, 0.08) : 0;
    top = prop(ctx, 'crate', x + ox, y + k * 0.8, z + oz, yaw + (k ? j.range(-0.3, 0.3) : 0));
  }
  return top;
}

/** Ladder/steps-free litter: tin cans, a bottle, a rag – purely decorative scraps. High/Medium only. */
export function litter(ctx: ChunkCtx, x: number, y: number, z: number, r = 0.8, n = 5): Surface[] {
  const f = new Frame(ctx, x, y, z, 0, sig('litter', r, n), VARIANTS);
  if (!f.hi) return [];
  const j = f.rng(64);
  for (let k = 0; k < n; k++) {
    const lx = j.range(-r, r),
      lz = j.range(-r, r);
    const t = j.int(0, 3);
    if (t === 0) f.tube('metal', lx, 0.04, lz, 0.035, 0.1, j.pick(['#8a8a84', '#a03a2a', '#c8a030']), 'x', 6, { turn: j.range(0, TAU) });
    else if (t === 1) f.tube('prop', lx, 0.04, lz, 0.035, 0.25, j.pick(['#3a6a4a', '#5a3a22', '#8aa0a8']), 'x', 6, { turn: j.range(0, TAU), r2: 0.015 });
    else if (t === 2) f.flat('cloth', lx, 0.004, lz, j.range(0.2, 0.4), j.range(0.15, 0.3), j.pick(['#6a5a4a', '#4a4a4a', '#7a6a5a']), j.range(0, 3));
    else f.rock('trim', lx, 0.03, lz, 0.05, '#7a7a72', j);
  }
  return [];
}

/** Solar panels on frames, some smashed, cables everywhere. */
export function solarRack(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0, broken = true): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('solarRack', broken), VARIANTS);
  const j = f.rng(65);
  f.solidC(2.4, 1.4, 1.2, 'metal');
  if (!f.hi) {
    f.box('metal', 0, 0.6, 0, 2.4, 0.06, 1.3, '#1d2a3a');
    return [];
  }
  for (const s of [-1, 1]) {
    f.box('metal', s * 1.0, 0, -0.5, 0.05, 1.1, 0.05, '#6a6e6a');
    f.box('metal', s * 1.0, 0, 0.5, 0.05, 0.4, 0.05, '#6a6e6a');
  }
  for (const s of [-0.6, 0.6]) {
    const gone = broken && j.chance(0.35);
    if (gone) {
      f.box('metal', s, 0.02, 0.9, 1.15, 0.04, 0.7, '#1d2a3a', j.range(-0.5, 0.5));
      continue;
    }
    f.box('metal', s, 0.68, 0, 1.15, 0.04, 1.25, '#1d2a3a');
    for (let k = 0; k < 3; k++) f.box('prop', s, 0.721, -0.45 + k * 0.45, 1.1, 0.003, 0.01, '#8a9aa8');
    if (broken && j.chance(0.4)) glass(ctx, f.wx(s, 0.9), y, f.wz(s, 0.9), 0.4);
  }
  f.tube('prop', 0, 0.05, 0.9, 0.012, 1.6, '#1a1a1a', 'x', 4, { turn: 0.4 });
  return [];
}

/** Rain catcher: a tarp funnel on a frame over a barrel. */
export function rainCatcher(ctx: ChunkCtx, x: number, y: number, z: number, yaw = 0): Surface[] {
  const f = new Frame(ctx, x, y, z, yaw, sig('rainCatcher'), VARIANTS);
  const j = f.rng(66);
  prop(ctx, 'barrel', x, y, z, yaw);
  if (!f.hi) return [];
  for (const [a, b] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]] as const) f.tube('wood', a, 0.8, b, 0.03, 1.6, '#5b4330', 'y', 5);
  const col = j.pick(['#2f6f7a', '#5b7a3a', '#a0522d', '#c8b890']);
  f.lathe('cloth', [[0.12, 0], [1.0, 0.45], [1.05, 0.48]], 0, 1.15, 0, col, 4, 0);
  f.tube('prop', 0, 1.02, 0, 0.06, 0.25, '#3a3a3a', 'y', 6);
  return [];
}

/** Drop the floor-level scrap items in a heap: decorative junk heap with scrap shapes. */
export function junkHeap(ctx: ChunkCtx, x: number, y: number, z: number, r = 1.5): Surface[] {
  const f = new Frame(ctx, x, y, z, 0, sig('junkHeap', r), VARIANTS);
  const j = f.rng(67);
  f.solidC(r * 1.2, r * 1.2, 0.5, 'metal');
  if (!f.hi) {
    f.box('metal', 0, 0, 0, r * 1.2, 0.5, r * 1.2, '#5a4a3a', j.range(0, 1));
    return [];
  }
  f.sph('prop', 0, 0, 0, r * 0.75, '#4a4036', [1, 0.45, 1], 10, 0.2);
  for (let k = 0; k < 6; k++) {
    const a = j.range(0, TAU),
      d = j.range(0, r * 0.7);
    const t = j.int(0, 3);
    const lx = Math.cos(a) * d,
      lz = Math.sin(a) * d;
    const ly = Math.max(0, 0.3 * (1 - d / r));
    if (t === 0) f.box('corrugated', lx, ly, lz, j.range(0.6, 1.2), 0.03, j.range(0.4, 0.8), j.pick(['#6a3a22', '#7b4a2e', '#5a5a4a']), j.range(0, 3), { bevel: 0 });
    else if (t === 1) f.tube('metal', lx, ly + 0.1, lz, 0.04, j.range(0.6, 1.4), '#5a4a3a', 'x', 6, { turn: j.range(0, TAU), tilt: j.range(-0.3, 0.3) });
    else if (t === 2) f.ring('prop', lx, ly + 0.08, lz, 0.27, 0.09, '#1a1a18', true, 10);
    else f.box('metal', lx, ly, lz, j.range(0.3, 0.6), j.range(0.2, 0.4), j.range(0.3, 0.5), j.pick(['#8a8f8c', '#6a6e66', '#a8a8a0']), j.range(0, 3));
  }
  return [];
}
