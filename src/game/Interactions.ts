/**
 * Everything the player can "use" with [E]: loot containers, corpses, NPCs,
 * beds, workbenches and loose pickups. Each interactable has a world position
 * (optionally anchored to a moving object such as a raft) and the system
 * picks the one closest to the centre of the view within reach.
 */
import * as THREE from 'three';
import type { CollisionWorld } from './physics';

export type InteractKind = 'container' | 'corpse' | 'npc' | 'bed' | 'workshop' | 'pickup' | 'placed' | 'terminal' | 'bench' | 'detox' | 'elevator' | 'door' | 'note' | 'boat' | 'cargo' | 'boatbench' | 'yard' | 'story' | 'suit';

export interface Interactable {
  id: string;
  kind: InteractKind;
  /** Static position (used when no anchor). */
  pos: THREE.Vector3;
  anchor: THREE.Object3D | null;
  /** Extra reach for large things (NPCs). */
  reach?: number;
  data?: unknown;
  enabled?: boolean;
}

const tmp = new THREE.Vector3();

export class Interactions {
  readonly items = new Map<string, Interactable>();

  add(i: Interactable): void {
    this.items.set(i.id, i);
  }

  remove(id: string): void {
    this.items.delete(id);
  }

  get(id: string): Interactable | undefined {
    return this.items.get(id);
  }

  /** World position of an interactable (follows its anchor). */
  worldPos(i: Interactable, out = new THREE.Vector3()): THREE.Vector3 {
    if (i.anchor) return i.anchor.getWorldPosition(out);
    return out.copy(i.pos);
  }

  /**
   * Best interactable for a view ray: within reach, in front, not occluded,
   * scored by angle from the crosshair and distance.
   */
  pick(eye: THREE.Vector3, dir: THREE.Vector3, world: CollisionWorld, reach = 2.6): Interactable | null {
    let best: Interactable | null = null;
    let bestScore = Infinity;
    for (const i of this.items.values()) {
      if (i.enabled === false) continue;
      const p = this.worldPos(i, tmp);
      const r = reach + (i.reach ?? 0);
      const dx = p.x - eye.x,
        dy = p.y - eye.y,
        dz = p.z - eye.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > r + 0.6) continue;
      const dot = (dx * dir.x + dy * dir.y + dz * dir.z) / (d || 1);
      // Allow more angle when very close.
      const minDot = d < 1.2 ? 0.35 : 0.82;
      if (dot < minDot) continue;
      const score = (1 - dot) * 6 + d * 0.25;
      if (score >= bestScore) continue;
      // Occlusion: something solid between eye and target?
      const hit = world.raycast(eye.x, eye.y, eye.z, dx / d, dy / d, dz / d, d);
      if (hit && hit.dist < d - 0.7) continue;
      best = i;
      bestScore = score;
    }
    return best;
  }

  clear(): void {
    this.items.clear();
  }
}
