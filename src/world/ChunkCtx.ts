/**
 * Build context passed to building/prefab generators. Collects merged
 * geometry per material, colliders, containers, lights, NPC spawns and
 * floating objects for one chunk. The ChunkManager turns it into meshes.
 */
import * as THREE from 'three';
import { GeoBuilder, type BoxOpts } from '../render/GeoBuilder';
import type { AABB } from '../game/physics';
import type { ContainerKind } from '../data/types';
import type { Proto } from '../render/protos';

export type MatKey = 'facade0' | 'facade1' | 'facade2' | 'facade3' | 'concrete' | 'wood' | 'metal' | 'prop' | 'cloth' | 'glowWarm' | 'glowRed' | 'glowCyan' | 'ground' | 'corrugated' | 'trim';

/** Default edge chamfer per material (m). Facades, ground, cloth and glows stay sharp.
 * 'trim' is concrete facade relief, left out of the far LOD meshes. */
const BEVEL: Partial<Record<MatKey, number>> = { wood: 0.025, metal: 0.03, prop: 0.02, corrugated: 0.05, concrete: 0.05 };

export interface ContainerSpec {
  id: string;
  loot: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  kind: ContainerKind;
  locked?: number;
  requiresTide?: 'low' | 'high';
  /** Terminal that can unlock this container. */
  terminal?: string;
}

/** A loose item lying in the world, picked up with [E]. */
export interface PickupSpec {
  /** Stable id from the position (see ChunkCtx.item). */
  id: string;
  item: string;
  count: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Placed once and never respawns (magazines, story items). */
  unique?: boolean;
  /** Set dressing only: drawn like a pickup but cannot be taken (shop goods, settlement shelves). */
  decor?: boolean;
}

export interface LightSpec {
  x: number;
  y: number;
  z: number;
  color: string;
  intensity: number;
  distance: number;
  flicker?: boolean;
}

export interface NpcSpot {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Doorway to pass through first (huts have walls). */
  via?: [number, number];
}
export interface NpcSpawn {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Named places the NPC's schedule refers to (world coordinates). */
  spots?: Record<string, NpcSpot>;
  /** Model for an NPC with no data entry (generated settlers). */
  look?: { skin?: number; hair?: number; hairColor?: number; outfit?: string; height?: number; body?: 'm' | 'f' };
}

export interface FloaterSpec {
  id: string;
  /** Rest position (y is offset above water level). */
  x: number;
  z: number;
  yOffset: number;
  yaw: number;
  build: (ctx: ChunkCtx) => void;
}

/** One instance of a prototype piece (furniture, container model) – see clutter.ts Frame and render/protos.ts. */
export interface PieceSpec {
  proto: Proto;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Brightness variation of this instance (≈ 0.92..1.08). */
  tint: number;
}

export interface MarkerSpec {
  id: string;
  x: number;
  y: number;
  z: number;
}

export class ChunkCtx {
  readonly b = new Map<MatKey, GeoBuilder>();
  /**
   * Small furniture and clutter (clutter.ts Frame). Kept apart from the
   * structure so ChunkManager can draw it only near the camera and leave it
   * out of far LOD meshes.
   */
  readonly pb = new Map<MatKey, GeoBuilder>();
  /**
   * Prototype instances (furniture and container models drawn through a
   * signed clutter Frame): each kind is built once, the chunk only keeps
   * where it stands. ChunkManager batches or instances them near the camera.
   */
  readonly pieces: PieceSpec[] = [];
  readonly colliders: { box: AABB; material: string }[] = [];
  readonly containers: ContainerSpec[] = [];
  readonly pickups: PickupSpec[] = [];
  readonly lights: LightSpec[] = [];
  readonly npcs: NpcSpawn[] = [];
  readonly floaters: FloaterSpec[] = [];
  readonly markers: MarkerSpec[] = [];
  /** Interactables other than containers (beds, benches, doors, terminals). */
  readonly interactables: { id: string; kind: string; x: number; y: number; z: number; data?: unknown }[] = [];

  /**
   * Optional clip rectangle (chunk bounds). Large prefabs that span several
   * chunks are generated once per chunk; box/cyl/prism/collider calls whose
   * centre lies outside the clip are skipped so each piece lands in exactly
   * one chunk. Direct geo() calls are not clipped.
   */
  clip: { x0: number; z0: number; x1: number; z1: number } | null = null;

  inClip(x: number, z: number): boolean {
    const c = this.clip;
    return !c || (x >= c.x0 && x < c.x1 && z >= c.z0 && z < c.z1);
  }

  geo(key: MatKey): GeoBuilder {
    let g = this.b.get(key);
    if (!g) this.b.set(key, (g = new GeoBuilder()));
    return g;
  }

  /** Builder for small props (see `pb`). */
  prop(key: MatKey): GeoBuilder {
    let g = this.pb.get(key);
    if (!g) this.pb.set(key, (g = new GeoBuilder()));
    return g;
  }

  /** Place an instance of a prototype (called by clutter.ts Frame). */
  piece(proto: Proto, x: number, y: number, z: number, yaw: number, tint = 1): void {
    this.pieces.push({ proto, x, y, z, yaw, tint });
  }

  /**
   * Structure and prop builders together (for consumers that draw everything
   * as one, e.g. settlement buildables). Prototype instances are first copied
   * into the prop builders so nothing is missing.
   */
  *builders(): Iterable<[MatKey, GeoBuilder]> {
    this.flattenPieces();
    yield* this.b;
    yield* this.pb;
  }

  /** Copy every prototype instance into the world-space prop builders (and forget the instances). */
  flattenPieces(): void {
    const m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      up = new THREE.Vector3(0, 1, 0),
      one = new THREE.Vector3(1, 1, 1),
      p = new THREE.Vector3();
    for (const sp of this.pieces) {
      m.compose(p.set(sp.x, sp.y, sp.z), q.setFromAxisAngle(up, sp.yaw), one);
      for (const [k, g] of sp.proto.parts()) this.prop(k as MatKey).append(g, m);
    }
    this.pieces.length = 0;
  }

  /** Box with geometry and (optionally) an AABB collider. Rotated boxes get an enclosing AABB. */
  box(key: MatKey, x: number, y: number, z: number, w: number, h: number, d: number, opts: BoxOpts = {}, solid = true, material: string = key): void {
    if (!this.inClip(x, z)) return;
    const bevel = opts.bevel ?? BEVEL[key];
    this.geo(key).box(x, y, z, w, h, d, bevel ? { ...opts, bevel } : opts);
    if (solid) {
      const r = opts.rotY ?? 0;
      const cs = Math.abs(Math.cos(r)),
        sn = Math.abs(Math.sin(r));
      const hw = (w * cs + d * sn) / 2,
        hd = (w * sn + d * cs) / 2;
      this.colliders.push({ box: { minX: x - hw, minY: y, minZ: z - hd, maxX: x + hw, maxY: y + h, maxZ: z + hd }, material });
    }
  }

  /** Vertical cylinder (frustum); solid ones get a cross of AABBs that hugs the round shape. */
  cyl(key: MatKey, x: number, y: number, z: number, r1: number, r2: number, h: number, seg: number, color: string, solid = true, material: string = key): void {
    if (!this.inClip(x, z)) return;
    this.geo(key).cylinder(x, y, z, r1, r2, h, seg, color);
    if (!solid) return;
    const r = Math.min(r1, r2) * 0.97;
    const a = r * 0.92,
      b = r * 0.38,
      c = r * 0.71;
    this.colliders.push({ box: { minX: x - a, minY: y, minZ: z - b, maxX: x + a, maxY: y + h, maxZ: z + b }, material });
    this.colliders.push({ box: { minX: x - b, minY: y, minZ: z - a, maxX: x + b, maxY: y + h, maxZ: z + a }, material });
    this.colliders.push({ box: { minX: x - c, minY: y, minZ: z - c, maxX: x + c, maxY: y + h, maxZ: z + c }, material });
  }

  /** Gable prism (see GeoBuilder.prism), clipped; no collider. */
  prism(key: MatKey, x: number, y: number, z: number, w: number, h: number, d: number, color: string, rotY = 0): void {
    if (!this.inClip(x, z)) return;
    this.geo(key).prism(x, y, z, w, h, d, color, rotY);
  }

  /**
   * A loose item at (x, y, z) – y is the surface it rests on. The id comes
   * from the position, so the same generator always yields the same ids
   * (picked-up state is stored per id). Clipped like the other primitives.
   */
  item(item: string, x: number, y: number, z: number, yaw = 0, count = 1, unique = false): void {
    if (!this.inClip(x, z)) return;
    this.pickups.push({ id: `i:${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`, item, count, x, y, z, yaw, unique: unique || undefined });
  }

  /** An item model as set dressing that cannot be picked up (goods on a market stall, a settler's mug). */
  decor(item: string, x: number, y: number, z: number, yaw = 0): void {
    if (!this.inClip(x, z)) return;
    this.pickups.push({ id: `d:${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`, item, count: 1, x, y, z, yaw, decor: true });
  }

  /**
   * A searchable container (furniture or a crate) with a position-derived id.
   * The caller draws the furniture; kinds crate/locker/chest/safe also get
   * their own mesh from the ChunkManager.
   */
  container(kind: ContainerKind, loot: string, x: number, y: number, z: number, yaw = 0, locked?: number): void {
    if (!this.inClip(x, z)) return;
    this.containers.push({ id: `w:${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`, loot, x, y, z, yaw, kind, locked });
  }

  collider(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number, material = 'concrete'): void {
    if (!this.inClip((minX + maxX) / 2, (minZ + maxZ) / 2)) return;
    this.colliders.push({ box: { minX, minY, minZ, maxX, maxY, maxZ }, material });
  }

  light(l: LightSpec): void {
    this.lights.push(l);
  }

  /** A string of glowing bulbs between two points with a slight sag. */
  stringLights(a: [number, number, number], b: [number, number, number], n: number, color: MatKey = 'glowWarm'): void {
    const cable = this.geo('prop');
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const sag = Math.sin(t * Math.PI) * 0.5;
      const x = a[0] + (b[0] - a[0]) * t,
        y = a[1] + (b[1] - a[1]) * t - sag,
        z = a[2] + (b[2] - a[2]) * t;
      this.geo(color).box(x, y - 0.12, z, 0.12, 0.14, 0.12);
      if (i < n) {
        const t2 = (i + 1) / n;
        const x2 = a[0] + (b[0] - a[0]) * t2,
          z2 = a[2] + (b[2] - a[2]) * t2,
          y2 = a[1] + (b[1] - a[1]) * t2 - Math.sin(t2 * Math.PI) * 0.5;
        const len = Math.hypot(x2 - x, z2 - z);
        const yaw = Math.atan2(-(z2 - z), x2 - x);
        cable.box((x + x2) / 2, (y + y2) / 2, (z + z2) / 2, len, 0.02, 0.02, { color: '#111', rotY: yaw });
      }
    }
  }
}

export const C = (hex: string) => new THREE.Color(hex);
