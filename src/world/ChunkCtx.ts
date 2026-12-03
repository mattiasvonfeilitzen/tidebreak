/**
 * Build context passed to building/prefab generators. Collects merged
 * geometry per material, colliders, containers, lights, NPC spawns and
 * floating objects for one chunk. The ChunkManager turns it into meshes.
 */
import * as THREE from 'three';
import { GeoBuilder, type BoxOpts } from '../render/GeoBuilder';
import type { AABB } from '../game/physics';

export type MatKey = 'facade0' | 'facade1' | 'concrete' | 'wood' | 'metal' | 'prop' | 'cloth' | 'glowWarm' | 'glowRed' | 'glowCyan' | 'ground';

export interface ContainerSpec {
  id: string;
  loot: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  kind: 'crate' | 'locker' | 'chest' | 'safe';
  locked?: number;
  requiresTide?: 'low' | 'high';
  /** Terminal that can unlock this container. */
  terminal?: string;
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

export interface NpcSpawn {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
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

export interface MarkerSpec {
  id: string;
  x: number;
  y: number;
  z: number;
}

export class ChunkCtx {
  readonly b = new Map<MatKey, GeoBuilder>();
  readonly colliders: { box: AABB; material: string }[] = [];
  readonly containers: ContainerSpec[] = [];
  readonly lights: LightSpec[] = [];
  readonly npcs: NpcSpawn[] = [];
  readonly floaters: FloaterSpec[] = [];
  readonly markers: MarkerSpec[] = [];
  /** Interactables other than containers (beds, benches, doors, terminals). */
  readonly interactables: { id: string; kind: string; x: number; y: number; z: number; data?: unknown }[] = [];

  geo(key: MatKey): GeoBuilder {
    let g = this.b.get(key);
    if (!g) this.b.set(key, (g = new GeoBuilder()));
    return g;
  }

  /** Box with geometry and (optionally) an AABB collider. Rotated boxes get an enclosing AABB. */
  box(key: MatKey, x: number, y: number, z: number, w: number, h: number, d: number, opts: BoxOpts = {}, solid = true, material: string = key): void {
    this.geo(key).box(x, y, z, w, h, d, opts);
    if (solid) {
      const r = opts.rotY ?? 0;
      const cs = Math.abs(Math.cos(r)),
        sn = Math.abs(Math.sin(r));
      const hw = (w * cs + d * sn) / 2,
        hd = (w * sn + d * cs) / 2;
      this.colliders.push({ box: { minX: x - hw, minY: y, minZ: z - hd, maxX: x + hw, maxY: y + h, maxZ: z + hd }, material });
    }
  }

  collider(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number, material = 'concrete'): void {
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
