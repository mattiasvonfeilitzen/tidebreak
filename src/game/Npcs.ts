/**
 * Friendly NPCs: procedural humanoid models spawned by the world streamer,
 * optionally anchored to moving floaters. They idle, glance at the player,
 * turn to face them in conversation and gesture while talking. NPCs with a
 * schedule (data/npcs.ts) and spots from their prefab walk between places:
 * they sleep, eat, work, wander, stand guard and take cover from storms.
 */
import * as THREE from 'three';
import { NPC } from '../data';
import { humanoid, type CharModel } from '../render/models/characters';
import { damp, wrapAngle } from '../core/math';
import type { NpcSpawn, NpcSpot } from '../world/ChunkCtx';
import { doing, type Doing, type ScheduleEnv } from './schedule';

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
  spots?: Record<string, NpcSpot>;
  /** Current scheduled activity (null: stands at home). */
  doing: Doing | null;
  /** Walk target, through `path` waypoints (doorways) first. */
  goal: { x: number; y: number; z: number; yaw: number; path: [number, number][] } | null;
  walking: boolean;
  /** Wander: seconds until the next stroll target. */
  wanderT: number;
  /** 0 = standing, 1 = fully in pose (lying / sitting). */
  pose: number;
}

const tmp = new THREE.Vector3();
const WALK = 1.3;

export class NpcManager {
  readonly group = new THREE.Group();
  readonly list = new Map<string, NpcInstance>();

  spawn(n: NpcSpawn, anchor: THREE.Object3D | null): NpcInstance | null {
    if (this.list.has(n.id)) return this.list.get(n.id)!;
    const m = NPC.get(n.id)?.model ?? n.look;
    if (!m) return null;
    const model = humanoid({ skin: m.skin, hair: m.hair, hairColor: m.hairColor, outfit: m.outfit, height: m.height, body: 'body' in m && m.body === 'f' ? 'f' : undefined });
    model.root.rotation.order = 'YXZ';
    const inst: NpcInstance = {
      id: n.id,
      model,
      anchor,
      home: new THREE.Vector3(n.x, n.y, n.z),
      baseYaw: anchor ? 0 : n.yaw,
      yaw: n.yaw,
      t: Math.random() * 10,
      talking: false,
      hidden: false,
      spots: anchor ? undefined : n.spots,
      doing: null,
      goal: null,
      walking: false,
      wanderT: 0,
      pose: 0,
    };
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

  /** Re-plan every scheduled NPC (time, storm or tide changed). NPC `snap` jumps straight to its spot. */
  plan(env: ScheduleEnv, snapId?: string): void {
    for (const n of this.list.values()) {
      const snap = n.id === snapId;
      if (!n.spots) continue;
      const def = NPC.get(n.id);
      const d = def ? doing(def, env) : null;
      const spot = d ? n.spots[d.at] : undefined;
      if (!d || !spot) continue;
      const changed = !n.doing || n.doing.at !== d.at || n.doing.activity !== d.activity;
      const prev = n.doing ? n.spots[n.doing.at] : undefined;
      n.doing = d;
      if (!changed && !snap) continue;
      // Leave through the old doorway, enter through the new one.
      const path: [number, number][] = [];
      if (prev?.via && prev !== spot) path.push(prev.via);
      if (spot.via && (!prev?.via || prev.via[0] !== spot.via[0] || prev.via[1] !== spot.via[1] || prev === spot)) path.push(spot.via);
      n.goal = { x: spot.x, y: spot.y, z: spot.z, yaw: spot.yaw, path };
      n.wanderT = 4 + Math.random() * 6;
      if (snap) {
        n.model.root.position.set(spot.x, spot.y, spot.z);
        n.yaw = n.baseYaw = spot.yaw;
        n.goal = null;
      }
    }
  }

  update(dt: number, player: THREE.Vector3, env?: ScheduleEnv): void {
    if (env) this.plan(env);
    for (const n of this.list.values()) {
      n.model.root.visible = !n.hidden;
      if (n.hidden) continue;
      n.t += dt;
      const P = n.model.pivots;
      const root = n.model.root.position;
      // ---- walking between spots (paused while talking)
      n.walking = false;
      if (n.goal && !n.talking) {
        if (n.pose > 0.02) n.pose = damp(n.pose, 0, 6, dt);
        else {
          const wp = n.goal.path[0];
          const tx = wp ? wp[0] : n.goal.x;
          const tz = wp ? wp[1] : n.goal.z;
          const dx = tx - root.x,
            dz = tz - root.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.15) {
            if (wp) n.goal.path.shift();
            else {
              root.y = n.goal.y;
              n.baseYaw = n.goal.yaw;
              n.goal = null;
            }
          } else {
            const step = Math.min(d, WALK * dt);
            root.x += (dx / d) * step;
            root.z += (dz / d) * step;
            root.y = damp(root.y, n.goal.y, 4, dt);
            n.baseYaw = Math.atan2(dx, dz);
            n.walking = true;
          }
        }
      } else if (n.doing?.activity === 'wander' && n.spots && !n.talking) {
        n.wanderT -= dt;
        if (n.wanderT <= 0) {
          const s = n.spots[n.doing.at];
          if (s) {
            const a = Math.random() * Math.PI * 2,
              r = 1 + Math.random() * 3;
            n.goal = { x: s.x + Math.cos(a) * r, y: s.y, z: s.z + Math.sin(a) * r, yaw: a, path: [] };
          }
          n.wanderT = 6 + Math.random() * 8;
        }
      }
      const act = n.goal || n.talking ? null : (n.doing?.activity ?? null);
      // ---- pose: lying (sleep) or sitting (eat) eases in once arrived
      const wantPose = act === 'sleep' || act === 'eat' ? 1 : 0;
      n.pose = damp(n.pose, wantPose, 3, dt);
      const p = this.pos(n, tmp);
      const dist = Math.hypot(player.x - p.x, player.z - p.z);
      // Direction to the player in the parent's local frame (floaters rotate).
      const local = n.model.root.parent ? n.model.root.parent.worldToLocal(tmp.copy(player)) : tmp.copy(player);
      const toPlayer = Math.atan2(local.x - root.x, local.z - root.z);
      const awake = act !== 'sleep';
      const target = n.talking || (dist < 3.2 && awake && !n.walking) ? toPlayer : n.baseYaw;
      n.yaw += wrapAngle(target - n.yaw) * (1 - Math.exp(-(n.talking ? 6 : n.walking ? 8 : 2) * dt));
      const r = n.model.root.rotation;
      r.y = n.yaw;
      r.x = act === 'sleep' ? -n.pose * (Math.PI / 2) : 0;
      // Lying: lift so the back rests on the bunk; sitting: drop onto the bench.
      const lift = act === 'sleep' ? n.pose * 0.25 : act === 'eat' ? -n.pose * 0.42 : 0;
      P.body!.position.y = damp(P.body!.position.y, (P.body!.userData.y0 ??= P.body!.position.y) + lift, 8, dt);
      // ---- head
      const headTarget = !awake ? 0.3 : act === 'guard' ? Math.sin(n.t * 0.5) * 0.8 : dist < 7 ? Math.max(-0.9, Math.min(0.9, wrapAngle(toPlayer - n.yaw))) : Math.sin(n.t * 0.3) * 0.3;
      P.head!.rotation.y = damp(P.head!.rotation.y, headTarget, 4, dt);
      P.head!.rotation.x = damp(P.head!.rotation.x, act === 'work' ? 0.35 : act === 'eat' ? 0.15 : 0, 4, dt);
      // ---- breathing, walking, gestures
      P.torso!.scale.y = 1 + Math.sin(n.t * (awake ? 1.6 : 0.9)) * 0.012;
      const swing = n.walking ? Math.sin(n.t * 7) * 0.55 : 0;
      const sit = act === 'eat' ? n.pose * 1.45 : 0;
      P.legL!.rotation.x = damp(P.legL!.rotation.x, swing - sit, 10, dt);
      P.legR!.rotation.x = damp(P.legR!.rotation.x, -swing - sit, 10, dt);
      let armR = n.talking ? -(Math.sin(n.t * 3.1) * 0.25 + 0.2) : -swing * 0.6;
      let armL = n.talking ? -Math.max(0, Math.sin(n.t * 2.3 + 1)) * 0.3 : swing * 0.6;
      if (act === 'work') {
        armR = -0.9 - Math.max(0, Math.sin(n.t * 4)) * 0.7;
        armL = -0.7;
      } else if (act === 'eat') {
        armR = -0.6 - Math.max(0, Math.sin(n.t * 0.9)) * 1.4;
        armL = -0.5;
      } else if (act === 'shelter' || act === 'guard') {
        armR = -0.5;
        armL = -0.5;
      }
      P.armR!.rotation.x = damp(P.armR!.rotation.x, armR, 5, dt);
      P.armL!.rotation.x = damp(P.armL!.rotation.x, armL, 5, dt);
      P.armL!.rotation.z = act === 'shelter' || act === 'guard' ? -0.5 : -0.06;
      P.armR!.rotation.z = act === 'shelter' || act === 'guard' ? 0.5 : 0.06;
    }
  }

  clear(): void {
    for (const id of [...this.list.keys()]) this.remove(id);
  }
}
