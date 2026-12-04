/**
 * Story placements (data/story/*): NPCs, pickups, usable objects, readable
 * notes and enemy groups that the story puts into the world while their
 * condition holds. Outdoors they appear near their location when the player
 * is within range; in interiors, in the far rooms when the player is inside.
 * The exact spot is the nearest free floor around the requested position.
 */
import * as THREE from 'three';
import type { PlacementDef } from '../data/types';
import { LOCATION, INTERIOR, ENEMY, ZONE } from '../data';
import type { GameStateData } from '../state/GameState';
import type { CollisionWorld, Collider } from './physics';
import { TIDE_MEAN, TIDE_AMP } from './time';
import type { InteriorLayout } from '../world/interior';
import { evalCondition, resolveVar } from './rules';
import { groundY } from '../world/City';
import { Rng, hashString } from '../core/Rng';

/** Placements appear within this distance of their location (and go away beyond DESPAWN). */
export const PLACE_RADIUS = 90;
const DESPAWN = 130;

export interface PlacementHost {
  state: GameStateData;
  world: CollisionWorld;
  group: THREE.Group;
  waterLevel(): number;
  player(): { x: number; y: number; z: number };
  interior(): { id: string; layout: InteriorLayout } | null;
  addNpc(id: string, x: number, y: number, z: number, yaw: number): boolean;
  removeNpc(id: string): void;
  addUse(p: PlacementDef, pos: THREE.Vector3): void;
  removeUse(id: string): void;
  spawnEnemy(enemy: string, id: string, tag: string, pos: THREE.Vector3, level: number): void;
  removeEnemies(prefix: string): void;
}

interface Live {
  def: PlacementDef;
  obj?: THREE.Object3D;
  pos: THREE.Vector3;
  /** Pontoon put out in open water for this placement (mesh + colliders). */
  raft?: { obj: THREE.Object3D; colliders: Collider[] };
}

const tmpBox = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };

/** Nearest free spot (floor with ~1.7 m of headroom) around (x, y, z). */
export function findSpot(world: CollisionWorld, x: number, y: number, z: number, opts: { radius?: number; dry?: number; depth?: number; head?: number } = {}): THREE.Vector3 | null {
  const R = opts.radius ?? 8;
  const depth = opts.depth ?? 8;
  for (let r = 0; r <= R; r += r < 2 ? 1 : 1.5) {
    const n = r === 0 ? 1 : Math.max(8, Math.round(r * 5));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + r;
      const px = x + Math.cos(a) * r,
        pz = z + Math.sin(a) * r;
      const hit = world.raycast(px, y + 2.5, pz, 0, -1, 0, depth);
      if (!hit) continue;
      const fy = y + 2.5 - hit.dist;
      if (opts.dry !== undefined && fy < opts.dry) continue;
      tmpBox.minX = px - 0.35;
      tmpBox.maxX = px + 0.35;
      tmpBox.minZ = pz - 0.35;
      tmpBox.maxZ = pz + 0.35;
      tmpBox.minY = fy + 0.15;
      tmpBox.maxY = fy + (opts.head ?? 1.7);
      if (world.query(tmpBox).length) continue;
      return new THREE.Vector3(px, fy, pz);
    }
  }
  return null;
}

// ---------------------------------------------------------------- props
const mats = new Map<string, THREE.MeshStandardMaterial>();
function mat(color: string, emissive = 0): THREE.MeshStandardMaterial {
  const key = `${color}:${emissive}`;
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.2, emissive: emissive ? color : '#000', emissiveIntensity: emissive });
    mats.set(key, m);
  }
  return m;
}
function box(g: THREE.Group, w: number, h: number, d: number, x: number, y: number, z: number, color: string, emissive = 0): void {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, emissive));
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  g.add(m);
}

/** A small recognisable prop for each look. */
export function propModel(look: PlacementDef['look'] | 'note' | 'item'): THREE.Group {
  const g = new THREE.Group();
  switch (look) {
    case 'console':
      box(g, 0.9, 1.0, 0.5, 0, 0, 0, '#3a4448');
      box(g, 0.8, 0.5, 0.06, 0, 1.0, -0.12, '#1a2a30');
      box(g, 0.7, 0.4, 0.02, 0, 1.05, -0.08, '#5ad8e8', 1.2);
      break;
    case 'radio':
      box(g, 0.8, 0.7, 0.5, 0, 0, 0, '#4a4a3a');
      box(g, 0.5, 0.3, 0.04, 0, 0.35, 0.26, '#d8a040', 0.6);
      box(g, 0.04, 1.4, 0.04, 0.3, 0.7, 0, '#9a9a9a');
      break;
    case 'crate':
      box(g, 0.9, 0.6, 0.6, 0, 0, 0, '#6a5030');
      box(g, 0.94, 0.08, 0.64, 0, 0.6, 0, '#4a3a22');
      break;
    case 'body':
      box(g, 0.5, 0.25, 1.7, 0, 0, 0, '#3a3a40');
      box(g, 0.3, 0.22, 0.3, 0, 0.02, -0.95, '#c8a888');
      break;
    case 'relic':
      box(g, 0.3, 0.7, 0.3, 0, 0, 0, '#2a4a44');
      box(g, 0.24, 0.24, 0.24, 0, 0.7, 0, '#8ac0a0', 0.8);
      break;
    case 'beacon':
      box(g, 0.3, 1.2, 0.3, 0, 0, 0, '#8a2a22');
      box(g, 0.25, 0.25, 0.25, 0, 1.2, 0, '#ff4a3a', 1.5);
      break;
    case 'sensor':
      box(g, 0.2, 1.0, 0.2, 0, 0, 0, '#e2e6e8');
      box(g, 0.4, 0.2, 0.4, 0, 1.0, 0, '#c83a2a', 0.8);
      break;
    case 'grave':
      box(g, 0.6, 0.9, 0.15, 0, 0, 0, '#6a6a62');
      box(g, 0.8, 0.1, 1.6, 0, 0, 0.8, '#3a4a2a');
      break;
    case 'tape':
      box(g, 0.5, 0.35, 0.35, 0, 0, 0, '#3a3a3a');
      box(g, 0.3, 0.12, 0.04, 0, 0.18, 0.18, '#e0a030', 1);
      break;
    case 'board':
      box(g, 0.1, 1.6, 0.1, -0.6, 0, 0, '#4a3a2a');
      box(g, 0.1, 1.6, 0.1, 0.6, 0, 0, '#4a3a2a');
      box(g, 1.4, 0.9, 0.06, 0, 0.8, 0, '#7a5a3a');
      for (let i = 0; i < 4; i++) box(g, 0.25, 0.3, 0.02, -0.45 + i * 0.3, 1.05 - (i % 2) * 0.35, 0.04, '#e8e0c8');
      break;
    case 'note':
      box(g, 0.3, 0.02, 0.4, 0, 0, 0, '#e8e0c8', 0.3);
      break;
    default:
      // item pickups: a small glinting bundle
      box(g, 0.35, 0.25, 0.3, 0, 0, 0, '#5a4a3a');
      box(g, 0.2, 0.06, 0.2, 0, 0.25, 0, '#e0c060', 0.8);
  }
  return g;
}

export class Placements {
  readonly live = new Map<string, Live>();
  /** Dialogue overrides for placed NPCs (npc id → dialogue id). */
  readonly dialogues = new Map<string, string>();
  private t = 0;

  constructor(
    private host: PlacementHost,
    private list: () => PlacementDef[],
  ) {}

  get(id: string): PlacementDef | undefined {
    return this.live.get(id)?.def ?? this.list().find((p) => p.id === id);
  }

  private used(p: PlacementDef): boolean {
    return !!this.host.state.world.flags[`used:${p.id}`];
  }

  /** Should this placement be in the world now (ignoring distance)? */
  active(p: PlacementDef): boolean {
    const s = this.host.state;
    if (p.if && !evalCondition(s, p.if)) return false;
    if (this.used(p) && !p.repeat && (p.kind === 'item' || (p.kind === 'object' && !p.dialogue))) return false;
    if (p.kind === 'npc' && p.npc) {
      // A companion travelling with the player is already in the world.
      const c = s.companions[p.npc];
      if (c?.recruited) return false;
    }
    return true;
  }

  /** Where the placement should go, or null if its place isn't loaded / in range. */
  private inRange(p: PlacementDef, at: string, far = false): boolean {
    const int = this.host.interior();
    if (INTERIOR.has(at)) return int?.id === at;
    if (int) return false;
    const loc = LOCATION.get(at);
    if (!loc) return false;
    const pl = this.host.player();
    return Math.hypot(loc.pos[0] + (p.offset?.[0] ?? 0) - pl.x, loc.pos[2] + (p.offset?.[2] ?? 0) - pl.z) < (far ? DESPAWN : PLACE_RADIUS);
  }

  private spot(p: PlacementDef, at: string): THREE.Vector3 | null {
    const w = this.host.world;
    const int = this.host.interior();
    const dry = p.kind === 'npc' ? this.host.waterLevel() - 0.5 : undefined;
    if (int && int.id === at) {
      const rooms = int.layout.rooms;
      const mine = this.list().filter((x) => resolveVar(this.host.state, x.at) === at);
      const i = Math.max(0, mine.indexOf(p));
      const room = rooms[rooms.length - 1 - (i % Math.max(1, rooms.length - 1))] ?? rooms[0]!;
      const o = p.offset ?? [0, 0, 0];
      const base = int.layout.origin[1] + room.y;
      return findSpot(w, room.x + o[0], base + o[1], room.z + o[2], { radius: room.size / 2 - 1 });
    }
    const loc = LOCATION.get(at)!;
    const o = p.offset ?? [0, 0, 0];
    const x = loc.pos[0] + o[0],
      z = loc.pos[2] + o[2];
    const y = (loc.onGround ? groundY(x, z) : loc.pos[1]) + o[1];
    // Near the anchor first; then wider (NPCs: the nearest dry deck) and, for things, deeper (wrecks, seabed).
    const head = p.kind === 'npc' ? 1.7 : 0.6;
    return findSpot(w, x, y, z, { radius: 10, dry, head }) ?? findSpot(w, x, y, z, { radius: 24, dry, head, depth: dry === undefined ? 60 : 12 });
  }

  private spawn(p: PlacementDef, at: string): boolean {
    const h = this.host;
    if (p.kind === 'enemy') {
      const def = ENEMY.get(p.enemy ?? '') ?? this.zoneEnemy(p, at);
      if (!def) return true;
      const center = this.spot(p, at);
      if (!center) return false;
      const level = this.level(p, at);
      const n = p.count ?? 1;
      for (let i = 0; i < n; i++) {
        const id = `pl:${p.id}:${i}`;
        if (h.state.world.killed.includes(id)) continue;
        const rng = new Rng(hashString(id));
        const pos = findSpot(h.world, center.x + rng.range(-4, 4), center.y, center.z + rng.range(-4, 4), { radius: 5 }) ?? center.clone();
        if (def.flies) pos.y = Math.max(pos.y, h.waterLevel()) + 3 + rng.range(0, 2);
        h.spawnEnemy(def.id, id, p.tag ?? p.id, pos, level);
      }
      this.live.set(p.id, { def: p, pos: center });
      return true;
    }
    let pos = this.spot(p, at);
    let raft: Live['raft'];
    if (!pos && !this.host.interior()) {
      // Open water with nothing to stand on: put out a pontoon.
      raft = this.pontoon(p, at) ?? undefined;
      pos = raft ? raft.obj.userData.deck : null;
    }
    if (!pos) return false;
    // Things placed off to the side face the place's centre (boards, NPCs); the rest lie at random.
    const anchor = p.offset && (p.offset[0] || p.offset[2]) ? LOCATION.get(at)?.pos : undefined;
    const yaw = anchor ? Math.atan2(anchor[0] - pos.x, anchor[2] - pos.z) : new Rng(hashString(p.id)).range(0, Math.PI * 2);
    if (p.kind === 'npc') {
      if (!p.npc || !h.addNpc(p.npc, pos.x, pos.y, pos.z, yaw)) {
        if (raft) this.dropRaft(raft);
        return false;
      }
      if (p.dialogue) this.dialogues.set(p.npc, p.dialogue);
      this.live.set(p.id, { def: p, pos, raft });
      return true;
    }
    const obj = propModel(p.kind === 'object' ? p.look : p.kind === 'note' ? (p.look ?? 'note') : 'item');
    obj.position.copy(pos);
    obj.rotation.y = yaw;
    h.group.add(obj);
    h.addUse(p, pos.clone().add(new THREE.Vector3(0, p.kind === 'note' && !p.look ? 0.3 : 0.7, 0)));
    this.live.set(p.id, { def: p, obj, pos, raft });
    return true;
  }

  private despawn(id: string): void {
    const l = this.live.get(id);
    if (!l) return;
    this.live.delete(id);
    if (l.raft) this.dropRaft(l.raft);
    const p = l.def;
    if (p.kind === 'enemy') this.host.removeEnemies(`pl:${p.id}:`);
    else if (p.kind === 'npc' && p.npc) {
      this.host.removeNpc(p.npc);
      this.dialogues.delete(p.npc);
    } else {
      l.obj?.removeFromParent();
      this.host.removeUse(p.id);
    }
  }

  /**
   * A lashed pontoon of drums and crates at the placement's anchor: a deck that
   * stays dry at high tide, with two steps on its south side that a swimmer can
   * climb at any tide (reach 2.5 m from the water, 1.75 m on foot).
   */
  private pontoon(p: PlacementDef, at: string): Live['raft'] | null {
    const loc = LOCATION.get(at);
    if (!loc) return null;
    const o = p.offset ?? [0, 0, 0];
    const bottom = TIDE_MEAN - TIDE_AMP - 0.8;
    const deck = TIDE_MEAN + TIDE_AMP + 0.25;
    const steps = [deck - 1.65, deck - 3.3];
    const w = this.host.world;
    // Try the anchor, then a few nearby spots, with the steps on either side.
    let x = 0,
      z = 0,
      parts: [number, number, number, number, number][] | null = null;
    search: for (const [dx, dz] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5], [8, 8], [-8, -8], [8, -8], [-8, 8]] as const) {
      for (const flip of [1, -1]) {
        const cand: [number, number, number, number, number][] = [
          // x0, z0, x1, z1, top (local; steps on the +z side, or -z when flipped)
          [-1.6, -1.6, 1.6, 1.6, deck],
          [-1.0, flip > 0 ? 1.6 : -2.6, 1.0, flip > 0 ? 2.6 : -1.6, steps[0]!],
          [-1.0, flip > 0 ? 2.6 : -3.6, 1.0, flip > 0 ? 3.6 : -2.6, steps[1]!],
        ];
        x = loc.pos[0] + o[0] + dx;
        z = loc.pos[2] + o[2] + dz;
        // Only the space above each walking surface must be free; a wreck below the surface is fine.
        if (cand.every(([x0, z0, x1, z1, top]) => !w.query({ minX: x + x0, minY: top + 0.05, minZ: z + z0, maxX: x + x1, maxY: deck + 2, maxZ: z + z1 }).length)) {
          parts = cand;
          break search;
        }
      }
    }
    if (!parts) return null;
    const g = new THREE.Group();
    const colliders: Collider[] = [];
    const drum = ['#6a3a2a', '#2a4a5a', '#5a5a4a'];
    parts.forEach(([x0, z0, x1, z1, top], i) => {
      colliders.push(w.add({ minX: x + x0, minY: bottom, minZ: z + z0, maxX: x + x1, maxY: top, maxZ: z + z1 }, { material: 'wood' }));
      const cx = (x0 + x1) / 2,
        cz = (z0 + z1) / 2;
      // Drum stack below, planks on top.
      box(g, x1 - x0 - 0.3, top - 0.15 - bottom, z1 - z0 - 0.3, cx, bottom, cz, drum[i % 3]!);
      box(g, x1 - x0, 0.15, z1 - z0, cx, top - 0.15, cz, '#7a5a3a');
    });
    // Railing on the side away from the steps.
    const rz = parts[1]![1] > 0 ? -1.5 : 1.5;
    box(g, 0.1, 1.1, 0.1, -1.5, deck, rz, '#4a3a2a');
    box(g, 0.1, 1.1, 0.1, 1.5, deck, rz, '#4a3a2a');
    box(g, 3.1, 0.08, 0.08, 0, deck + 1.0, rz, '#4a3a2a');
    g.position.set(x, 0, z);
    g.userData.deck = new THREE.Vector3(x, deck, z);
    this.host.group.add(g);
    return { obj: g, colliders };
  }

  private dropRaft(r: NonNullable<Live['raft']>): void {
    r.obj.removeFromParent();
    for (const c of r.colliders) this.host.world.remove(c);
  }

  /** Enemy level: the zone's band around the player's level. */
  private level(p: PlacementDef, at: string): number {
    const zone = ZONE.get(LOCATION.get(at)?.zone ?? LOCATION.get(INTERIOR.get(at)?.location ?? '')?.zone ?? '');
    const band = zone?.levelRange ?? [1, 99];
    return Math.max(p.level ?? 1, Math.min(band[1], Math.max(band[0], this.host.state.player.level)));
  }

  /** Enemy placements without a type take a walker from the zone's table (radiant "clear the place"). */
  private zoneEnemy(p: PlacementDef, at: string) {
    const zone = ZONE.get(LOCATION.get(at)?.zone ?? LOCATION.get(INTERIOR.get(at)?.location ?? '')?.zone ?? '');
    const opts = (zone?.enemies ?? []).map((e) => ENEMY.get(e.id)!).filter((e) => e && !e.boss && !e.swims && e.ai !== 'boat' && e.ai !== 'turret');
    if (!opts.length) return ENEMY.get('raider');
    return opts[hashString(`${p.id}:${at}`) % opts.length];
  }

  /** Mark a placement used (items/objects vanish). */
  use(id: string): void {
    this.host.state.world.flags[`used:${id}`] = true;
    const l = this.live.get(id);
    if (l && !this.active(l.def)) this.despawn(id);
  }

  /** Remove everything (leaving an interior, loading a save). */
  clear(): void {
    for (const id of [...this.live.keys()]) this.despawn(id);
  }

  update(dt: number, force = false): void {
    this.t -= dt;
    if (this.t > 0 && !force) return;
    this.t = 0.5;
    const s = this.host.state;
    for (const p of this.list()) {
      const at = resolveVar(s, p.at);
      const live = this.live.has(p.id);
      const want = this.active(p);
      if (live) {
        if (!want || !this.inRange(p, at, true)) this.despawn(p.id);
        continue;
      }
      if (want && this.inRange(p, at)) this.spawn(p, at);
    }
  }
}
