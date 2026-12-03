/**
 * Friendly NPCs: procedural humanoid models spawned by the world streamer,
 * optionally anchored to moving floaters. They idle, glance at the player,
 * turn to face them in conversation and gesture while talking.
 */
import * as THREE from 'three';
import { NPC } from '../data';
import { humanoid, type CharModel } from '../render/models/characters';
import { damp, wrapAngle } from '../core/math';
import type { NpcSpawn } from '../world/ChunkCtx';

export interface NpcInstance {
  id: string;
  model: CharModel;
  anchor: THREE.Object3D | null;
  home: THREE.Vector3;
  baseYaw: number;
  yaw: number;
  t: number;
  talking: boolean;
  /** Hidden by script (e.g. Ilse after the abduction). */
  hidden: boolean;
}

const tmp = new THREE.Vector3();

export class NpcManager {
  readonly group = new THREE.Group();
  readonly list = new Map<string, NpcInstance>();

  spawn(n: NpcSpawn, anchor: THREE.Object3D | null): NpcInstance | null {
    if (this.list.has(n.id)) return this.list.get(n.id)!;
    const def = NPC.get(n.id);
    if (!def) return null;
    const m = def.model;
    const model = humanoid({ skin: m.skin, hair: m.hair, hairColor: m.hairColor, outfit: m.outfit, height: m.height });
    const inst: NpcInstance = { id: n.id, model, anchor, home: new THREE.Vector3(n.x, n.y, n.z), baseYaw: anchor ? 0 : n.yaw, yaw: n.yaw, t: Math.random() * 10, talking: false, hidden: false };
    if (anchor) {
      // Anchor is in floater space: parent model to the anchor so it rides the raft.
      anchor.add(model.root);
      model.root.position.set(0, 0, 0);
    } else {
      model.root.position.copy(inst.home);
      this.group.add(model.root);
    }
    this.list.set(n.id, inst);
    return inst;
  }

  remove(id: string): void {
    const n = this.list.get(id);
    if (!n) return;
    n.model.root.removeFromParent();
    this.list.delete(id);
  }

  get(id: string): NpcInstance | undefined {
    return this.list.get(id);
  }

  /** World position of the NPC's feet. */
  pos(n: NpcInstance, out = new THREE.Vector3()): THREE.Vector3 {
    return n.model.root.getWorldPosition(out);
  }

  update(dt: number, player: THREE.Vector3): void {
    for (const n of this.list.values()) {
      n.model.root.visible = !n.hidden;
      if (n.hidden) continue;
      n.t += dt;
      const P = n.model.pivots;
      const p = this.pos(n, tmp);
      const dist = Math.hypot(player.x - p.x, player.z - p.z);
      // Direction to the player in the parent's local frame (floaters rotate).
      const local = n.model.root.parent ? n.model.root.parent.worldToLocal(tmp.copy(player)) : tmp.copy(player);
      const root = n.model.root.position;
      const toPlayer = Math.atan2(local.x - root.x, local.z - root.z);
      const target = n.talking || dist < 3.2 ? toPlayer : n.baseYaw;
      n.yaw += wrapAngle(target - n.yaw) * (1 - Math.exp(-(n.talking ? 6 : 2) * dt));
      n.model.root.rotation.y = n.yaw;
      // Head glance when nearby but not facing
      const headTarget = dist < 7 ? Math.max(-0.9, Math.min(0.9, wrapAngle(toPlayer - n.yaw))) : Math.sin(n.t * 0.3) * 0.3;
      P.head!.rotation.y = damp(P.head!.rotation.y, headTarget, 4, dt);
      // Breathing + talking gestures
      P.torso!.scale.y = 1 + Math.sin(n.t * 1.6) * 0.012;
      const g = n.talking ? Math.sin(n.t * 3.1) * 0.25 + 0.2 : 0;
      P.armR!.rotation.x = damp(P.armR!.rotation.x, -g, 5, dt);
      P.armL!.rotation.x = damp(P.armL!.rotation.x, n.talking ? -Math.max(0, Math.sin(n.t * 2.3 + 1)) * 0.3 : 0, 5, dt);
      P.armL!.rotation.z = -0.06;
      P.armR!.rotation.z = 0.06;
    }
  }

  clear(): void {
    for (const id of [...this.list.keys()]) this.remove(id);
  }
}
