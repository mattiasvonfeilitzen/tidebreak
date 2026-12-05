/**
 * Settlements and build mode.
 *
 * Placed objects live in GameStateData.settlements[id].objects (world-space
 * transforms), so a save fully restores a layout. Each object becomes a small
 * mesh group + colliders; beds and other interactive pieces register with
 * the interaction system.
 *
 * Build mode: a translucent ghost follows the crosshair, snapping to a 2 m
 * grid for structural parts and 90° rotations. Placement is validated
 * against the settlement area, overlaps and available components.
 */
import { stats as simStats, tideRate, hasSpec, type SettlementStats } from './settlementSim';
import * as THREE from 'three';
import type { BuildableDef, SettlementDef } from '../data/types';
import { BUILDABLES } from '../data/buildables';
import { BUILDABLE, LOCATION, SETTLEMENT_DEFS } from '../data';
import { ChunkCtx, type MatKey } from '../world/ChunkCtx';
import { drawBuildable } from '../render/models/buildables';
import type { CollisionWorld, Collider } from './physics';
import type { GameStateData, PlacedObject, SettlementState } from '../state/GameState';
import { add } from './inventory';
import { canAffordShared, payShared } from './boatLogic';
import { facadeMaterials, corrugatedMaterial, groundMaterial, concreteMaterial, woodMaterial, metalMaterial, propMaterial, clothMaterial, glowMaterial } from '../render/materials';
import { rayGround } from './Weapons';
import { TIDE_MEAN, TIDE_AMP } from './time';

/** Where floating pieces sit: just above the high-water mark. */
const FLOAT_Y = TIDE_MEAN + TIDE_AMP + 0.15;

export type SettlementArea = SettlementDef;
/** Every settlement (data/settlements.ts); the player owns those whose claim holds. */
export const SETTLEMENTS: SettlementArea[] = SETTLEMENT_DEFS;

export function matFor(k: MatKey): THREE.Material {
  switch (k) {
    case 'wood':
      return woodMaterial();
    case 'metal':
      return metalMaterial();
    case 'cloth':
      return clothMaterial();
    case 'concrete':
    case 'trim':
      return concreteMaterial();
    case 'ground':
      return groundMaterial();
    case 'corrugated':
      return corrugatedMaterial();
    case 'facade0':
    case 'facade1':
      return facadeMaterials()[0]!;
    case 'glowWarm':
      return glowMaterial('#ffc070');
    case 'glowRed':
      return glowMaterial('#ff3020');
    case 'glowCyan':
      return glowMaterial('#60f0ff');
    default:
      return propMaterial();
  }
}

interface Built {
  obj: PlacedObject;
  group: THREE.Group;
  colliders: Collider[];
  lights: THREE.PointLight[];
}

export type { SettlementStats };

export interface SettlementHooks {
  /** A placed object you can use (bed, workbench, detox station). */
  addInteract(id: string, kind: 'bed' | 'bench' | 'detox', pos: THREE.Vector3, data?: string): void;
  removeInteract(id: string): void;
}

function interactKind(def: BuildableDef): 'bed' | 'bench' | 'detox' | null {
  return def.interact === 'bed' ? 'bed' : def.interact === 'detox' ? 'detox' : def.interact === 'workbench' && def.bench ? 'bench' : null;
}

export class Settlements {
  readonly group = new THREE.Group();
  private built = new Map<string, Map<number, Built>>();

  constructor(
    private world: CollisionWorld,
    private state: GameStateData,
    private hooks: SettlementHooks,
    private castShadows: boolean,
  ) {
    for (const a of SETTLEMENTS) {
      this.state.settlements[a.id] ??= { objects: [], nextUid: 1 };
      const st = this.state.settlements[a.id]!;
      const m = new Map<number, Built>();
      this.built.set(a.id, m);
      for (const o of st.objects) this.instantiate(a.id, o);
    }
  }

  area(id: string): SettlementArea {
    return SETTLEMENTS.find((s) => s.id === id)!;
  }

  center(id: string): THREE.Vector3 {
    const loc = LOCATION.get(this.area(id).location)!;
    return new THREE.Vector3(loc.pos[0], loc.pos[1], loc.pos[2]);
  }

  data(id: string): SettlementState {
    return this.state.settlements[id]!;
  }

  private instantiate(sid: string, o: PlacedObject): void {
    const def = BUILDABLE.get(o.b);
    if (!def) return;
    const ctx = new ChunkCtx();
    drawBuildable(ctx, def, o.x, o.y, o.z, o.rot);
    const group = new THREE.Group();
    for (const [k, gb] of ctx.builders()) {
      if (gb.empty) continue;
      const mesh = new THREE.Mesh(gb.build(), matFor(k));
      mesh.castShadow = this.castShadows && !k.startsWith('glow');
      mesh.receiveShadow = this.castShadows;
      group.add(mesh);
    }
    const colliders = ctx.colliders.map((c) => this.world.add(c.box, { material: c.material }));
    const lights = ctx.lights.map((l) => {
      const pl = new THREE.PointLight(l.color, l.intensity * 0.6, l.distance, 2);
      pl.position.set(l.x, l.y, l.z);
      group.add(pl);
      return pl;
    });
    this.group.add(group);
    this.built.get(sid)!.set(o.uid, { obj: o, group, colliders, lights });
    const ik = interactKind(def);
    if (ik) this.hooks.addInteract(`placed:${sid}:${o.uid}`, ik, new THREE.Vector3(o.x, o.y + (ik === 'bed' ? 0.5 : 1), o.z), def.bench);
  }

  /** Place an object, paying components from Skärvan's hold and the inventory. */
  place(sid: string, def: BuildableDef, x: number, y: number, z: number, rot: number): boolean {
    if (!payShared(this.state, def.cost)) return false;
    const st = this.data(sid);
    const o: PlacedObject = { uid: st.nextUid++, b: def.id, x, y, z, rot };
    st.objects.push(o);
    this.instantiate(sid, o);
    return true;
  }

  /** Remove an object and refund its components as loose components. */
  remove(sid: string, uid: number): boolean {
    const m = this.built.get(sid);
    const b = m?.get(uid);
    if (!m || !b) return false;
    this.group.remove(b.group);
    b.group.traverse((x) => (x as THREE.Mesh).geometry?.dispose());
    for (const c of b.colliders) this.world.remove(c);
    m.delete(uid);
    const st = this.data(sid);
    st.objects = st.objects.filter((o) => o.uid !== uid);
    const def = BUILDABLE.get(b.obj.b);
    for (const [comp, n] of Object.entries(def?.cost ?? {})) add(this.state.inventory, `c_${comp}`, n);
    if (def && interactKind(def)) this.hooks.removeInteract(`placed:${sid}:${uid}`);
    return true;
  }

  /** Which placed object owns a collider (for removal targeting). */
  ownerOf(c: Collider): { sid: string; uid: number } | null {
    for (const [sid, m] of this.built)
      for (const [uid, b] of m) if (b.colliders.includes(c)) return { sid, uid };
    return null;
  }

  groupOf(sid: string, uid: number): THREE.Group | null {
    return this.built.get(sid)?.get(uid)?.group ?? null;
  }

  /** Production, needs and happiness (game/settlementSim.ts). */
  stats(sid: string): SettlementStats {
    return simStats(this.state, sid, { tideRate: tideRate(this.state.world.time) });
  }

  inArea(sid: string, x: number, y: number, z: number): boolean {
    const a = this.area(sid);
    const c = this.center(sid);
    return Math.abs(x - c.x) <= a.half && Math.abs(z - c.z) <= a.half && y >= c.y + a.minY && y <= c.y + a.maxY;
  }

  dispose(): void {
    for (const [, m] of this.built) for (const b of m.values()) for (const c of b.colliders) this.world.remove(c);
    this.built.clear();
  }
}

// ---------------------------------------------------------------- build mode

export class BuildMode {
  active = false;
  sid = 'takbyn';
  index = 0;
  rot = 0;
  removing = false;
  valid = false;
  reason: 'ok' | 'outside' | 'blocked' | 'cost' | 'spec' | 'water' | 'none' = 'none';
  readonly ghost = new THREE.Group();
  private ghostMat = new THREE.MeshBasicMaterial({ color: '#40ff80', transparent: true, opacity: 0.38, depthWrite: false });
  private ghostFor = '';
  readonly pos = new THREE.Vector3();
  private highlighted: THREE.Group | null = null;
  target: { sid: string; uid: number } | null = null;
  readonly list: BuildableDef[] = BUILDABLES;

  constructor(
    private world: CollisionWorld,
    private settlements: Settlements,
    private state: GameStateData,
  ) {
    this.ghost.visible = false;
  }

  get def(): BuildableDef {
    return this.list[this.index]!;
  }

  enter(sid: string): void {
    this.active = true;
    this.sid = sid;
    this.removing = false;
    this.ghost.visible = true;
  }

  exit(): void {
    this.active = false;
    this.ghost.visible = false;
    this.setHighlight(null);
  }

  select(i: number): void {
    this.index = (i + this.list.length) % this.list.length;
    this.removing = false;
  }

  private rebuildGhost(): void {
    if (this.ghostFor === this.def.id) return;
    this.ghostFor = this.def.id;
    this.ghost.traverse((x) => (x as THREE.Mesh).geometry?.dispose());
    this.ghost.clear();
    const ctx = new ChunkCtx();
    drawBuildable(ctx, this.def, 0, 0, 0, 0, false);
    for (const [, gb] of ctx.builders()) if (!gb.empty) this.ghost.add(new THREE.Mesh(gb.build(), this.ghostMat));
  }

  private setHighlight(g: THREE.Group | null): void {
    if (this.highlighted === g) return;
    const paint = (grp: THREE.Group | null, on: boolean) =>
      grp?.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        if (on) {
          m.userData.mat = m.material;
          m.material = new THREE.MeshBasicMaterial({ color: '#ff4030', transparent: true, opacity: 0.6 });
        } else if (m.userData.mat) {
          (m.material as THREE.Material).dispose();
          m.material = m.userData.mat as THREE.Material;
        }
      });
    paint(this.highlighted, false);
    paint(g, true);
    this.highlighted = g;
  }

  /** Update ghost placement from the view ray. */
  update(eye: THREE.Vector3, dir: THREE.Vector3): void {
    if (!this.active) return;
    const reach = 9;
    const hit = this.world.raycast(eye.x, eye.y, eye.z, dir.x, dir.y, dir.z, reach);
    if (this.removing) {
      this.ghost.visible = false;
      const owner = hit ? this.settlements.ownerOf(hit.collider) : null;
      this.target = owner;
      this.setHighlight(owner ? this.settlements.groupOf(owner.sid, owner.uid) : null);
      return;
    }
    this.setHighlight(null);
    this.target = null;
    this.rebuildGhost();
    this.ghost.visible = true;
    let d = hit ? hit.dist : reach;
    const g = rayGround(eye, dir, d);
    if (g !== null && g < d) d = g;
    // Floating pieces rest on the water (at the high-water mark, moored to posts at ebb).
    const def = this.def;
    let onWater = false;
    if (def.floats && dir.y < -0.01) {
      const tw = (FLOAT_Y - eye.y) / dir.y;
      if (tw > 0 && tw < d + 0.01) {
        d = tw;
        onWater = true;
      }
    }
    const p = this.pos.copy(eye).addScaledVector(dir, d);
    if (onWater) p.y = FLOAT_Y;
    else if (hit && d === hit.dist) {
      if (hit.ny > 0.5) p.y = hit.y;
      else {
        // Against a wall: back off and drop to the floor below.
        p.x += hit.nx * 0.3;
        p.z += hit.nz * 0.3;
        const down = this.world.raycast(p.x, p.y + 0.1, p.z, 0, -1, 0, 6);
        p.y = down ? p.y + 0.1 - down.dist : p.y;
      }
    }
    const c = this.settlements.center(this.sid);
    if (def.snap > 0) {
      const thin = def.size[2] < 0.5; // walls/railings sit on cell edges
      const sn = def.snap;
      const q = Math.round(this.rot / (Math.PI / 2)) & 3;
      const alongX = q % 2 === 0;
      p.x = c.x + (thin && !alongX ? Math.round((p.x - c.x) / sn) * sn : Math.floor((p.x - c.x) / sn) * sn + sn / 2);
      p.z = c.z + (thin && alongX ? Math.round((p.z - c.z) / sn) * sn : Math.floor((p.z - c.z) / sn) * sn + sn / 2);
      if (!onWater && (def.id.startsWith('floor') || def.floats)) p.y = Math.round((p.y - c.y) / 0.2) * 0.2 + c.y + (def.floats ? 0 : 0.2);
    }
    this.ghost.position.copy(p);
    this.ghost.rotation.y = this.rot;
    // Validation
    this.reason = 'ok';
    if (!this.settlements.inArea(this.sid, p.x, p.y, p.z)) this.reason = 'outside';
    else if (this.overlaps(p)) this.reason = 'blocked';
    else if (def.needsSpec && !hasSpec(this.state, def.needsSpec)) this.reason = 'spec';
    else if (def.nearWater && !this.nearWater(p)) this.reason = 'water';
    else if (!canAffordShared(this.state, def.cost)) this.reason = 'cost';
    this.valid = this.reason === 'ok';
    this.ghostMat.color.set(this.valid ? '#40ff80' : '#ff5040');
  }

  /** Open water within a hose's reach (a few metres out, below the spot). */
  private nearWater(p: THREE.Vector3): boolean {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const x = p.x + Math.cos(a) * 3,
        z = p.z + Math.sin(a) * 3;
      const down = this.world.raycast(x, p.y + 0.3, z, 0, -1, 0, p.y + 0.3 - (TIDE_MEAN - TIDE_AMP) + 1);
      if (!down || p.y + 0.3 - down.dist < TIDE_MEAN + TIDE_AMP) return true;
    }
    return false;
  }

  private overlaps(p: THREE.Vector3): boolean {
    const [w, h, d] = this.def.size;
    if (this.def.solid === false) return false;
    const q = Math.round(this.rot / (Math.PI / 2)) & 3;
    const hw = (q % 2 === 0 ? w : d) / 2 - 0.08,
      hd = (q % 2 === 0 ? d : w) / 2 - 0.08;
    const box = { minX: p.x - hw, minY: p.y + 0.12, minZ: p.z - hd, maxX: p.x + hw, maxY: p.y + Math.max(0.2, h - 0.1), maxZ: p.z + hd };
    return this.world.query(box, []).length > 0;
  }

  rotate(): void {
    this.rot = (this.rot + Math.PI / 2) % (Math.PI * 2);
  }

  /** Place or remove depending on mode. Returns what happened. */
  act(): 'placed' | 'removed' | 'invalid' | 'nothing' {
    if (this.removing) {
      if (!this.target) return 'nothing';
      const t = this.target;
      this.setHighlight(null);
      this.target = null;
      return this.settlements.remove(t.sid, t.uid) ? 'removed' : 'nothing';
    }
    if (!this.valid) return 'invalid';
    return this.settlements.place(this.sid, this.def, this.pos.x, this.pos.y, this.pos.z, this.rot) ? 'placed' : 'invalid';
  }
}
