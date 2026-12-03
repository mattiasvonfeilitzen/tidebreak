/**
 * Random encounters outside the hand-placed locations. Every minute or two
 * outdoors a roll may bring something in from beyond view:
 *
 *   at sea   raider skiffs, kelp serpents (more in storms), drifting flotsam
 *   in zones the zone's own wildlife (swimmers, drones) – raiders only by boat
 *
 * Levels follow the player inside the band of the zone (or the nearest zone
 * at sea). Only one hostile group at a time; it leaves when you do. Safe
 * havens (fast-travel points without spawns) are left alone.
 */
import * as THREE from 'three';
import { ZONES } from '../data/zones';
import { LOCATIONS } from '../data/locations';
import { ENEMY } from '../data';
import type { ZoneDef } from '../data/types';
import { groundY, zoneAt } from '../world/City';
import type { EnemyManager, Enemy } from './enemies';
import type { Interactions } from './Interactions';
import { Rng } from '../core/Rng';
import { part } from '../render/models/util';

export type EncounterPick = { kind: 'hostile'; enemy: string; count: number } | { kind: 'flotsam' } | null;

export interface EncounterContext {
  /** Open water under the player (no zone, or deep water). */
  atSea: boolean;
  zone: ZoneDef | null;
  level: number;
  storm: number;
}

/** Level band at a point: the zone's, or the nearest zone's at open sea. */
export function levelBand(x: number, z: number): [number, number] {
  const zn = zoneAt(x, z);
  if (zn) return zn.levelRange;
  let best = ZONES[0]!,
    bd = Infinity;
  for (const z2 of ZONES) {
    const d = Math.hypot(z2.center[0] - x, z2.center[1] - z) - z2.radius;
    if (d < bd) {
      bd = d;
      best = z2;
    }
  }
  return best.levelRange;
}

/** Is (x, z) inside a safe haven (fast-travel point without hostile spawns)? */
export function inHaven(x: number, z: number): boolean {
  return LOCATIONS.some((l) => l.fastTravel && !l.spawns?.length && Math.hypot(l.pos[0] - x, l.pos[2] - z) < Math.max(70, l.radius * 2));
}

/** Choose what (if anything) turns up. */
export function pickEncounter(ctx: EncounterContext, rng: Rng): EncounterPick {
  const table: { pick: Exclude<EncounterPick, null>; w: number }[] = [];
  if (ctx.atSea) {
    if (ctx.level >= 2) table.push({ pick: { kind: 'hostile', enemy: 'raider_skiff', count: ctx.level >= 9 ? 2 : 1 }, w: ctx.storm > 0.5 ? 1 : 3 });
    table.push({ pick: { kind: 'hostile', enemy: 'kelp_serpent', count: ctx.level >= 12 ? 2 : 1 }, w: 2 + ctx.storm * 3 });
    table.push({ pick: { kind: 'flotsam' }, w: 2 });
  } else if (ctx.zone) {
    for (const e of ctx.zone.enemies) {
      const def = ENEMY.get(e.id);
      if (!def) continue;
      // Raiders come by boat; walkers can't be dropped onto random roofs.
      if (def.id === 'raider') table.push({ pick: { kind: 'hostile', enemy: 'raider_skiff', count: 1 }, w: e.w * 0.5 });
      else if (def.swims || def.flies) table.push({ pick: { kind: 'hostile', enemy: def.id, count: def.flies ? 2 : 2 + rng.int(0, 1) }, w: def.flies ? e.w * (1 - ctx.storm * 0.7) : e.w });
    }
    table.push({ pick: { kind: 'flotsam' }, w: 1 });
  }
  const total = table.reduce((a, b) => a + b.w, 0);
  if (total <= 0) return null;
  let r = rng.next() * total;
  for (const e of table) {
    r -= e.w;
    if (r <= 0) return e.pick;
  }
  return table[table.length - 1]!.pick;
}

/** Can this enemy appear at (x, z) given the water level? */
export function spawnable(enemy: string, x: number, z: number, water: number): boolean {
  const g = groundY(x, z);
  if (enemy === 'raider_skiff') return g < water - 2;
  if (enemy === 'kelp_serpent') return g < water - 3;
  const def = ENEMY.get(enemy);
  if (def?.flies) return true;
  return g < water + 0.5; // swimmers and crabs: shallows or deeper
}

export interface EncounterHost {
  enemies: EnemyManager;
  interactions: Interactions;
  group: THREE.Group;
  readonly waterLevel: number;
  readonly storm: number;
  readonly level: number;
  readonly time: number;
  player(): { x: number; y: number; z: number };
  /** Player is outdoors and free (no interior, no modal). */
  canSpawn(): boolean;
  notify(key: 'encounterSea' | 'encounterFlotsam' | 'encounterLand'): void;
  /** Drop saved container state for a removed flotsam crate. */
  forget(id: string): void;
}

interface Flotsam {
  id: string;
  mesh: THREE.Object3D;
  x: number;
  z: number;
}

export class EncounterSystem {
  private timer = 70;
  private seq = 0;
  private active: Enemy[] = [];
  private flotsam: Flotsam[] = [];
  private rng = new Rng(Date.now() >>> 0);

  constructor(private host: EncounterHost) {}

  update(dt: number, t: number): void {
    const h = this.host;
    const p = h.player();
    // Despawn what the player left behind.
    this.active = this.active.filter((e) => {
      const far = Math.hypot(e.body.x - p.x, e.body.z - p.z) > 220;
      if (far || (!e.alive && e.deadT > 90)) {
        h.enemies.remove(e);
        h.interactions.remove(`corpse:${e.id}`);
        return false;
      }
      return h.enemies.list.includes(e);
    });
    for (const f of [...this.flotsam]) {
      f.mesh.position.set(f.x, h.waterLevel + Math.sin(t * 1.3 + f.x) * 0.15 - 0.2, f.z);
      f.mesh.rotation.set(Math.sin(t * 0.9 + f.z) * 0.12, f.mesh.rotation.y, Math.cos(t * 0.8) * 0.1);
      if (Math.hypot(f.x - p.x, f.z - p.z) > 180) this.removeFlotsam(f);
    }
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = 60 + this.rng.next() * 60;
    if (!h.canSpawn() || this.active.some((e) => e.alive) || inHaven(p.x, p.z)) return;
    if (this.rng.next() > 0.55) return;
    this.trigger();
  }

  /** Roll and spawn an encounter now (also used by tests/debug). Returns what spawned. */
  trigger(forced?: EncounterPick): EncounterPick {
    const h = this.host;
    const p = h.player();
    const zone = zoneAt(p.x, p.z);
    const atSea = !zone || zone.style.kind === 'none' || groundY(p.x, p.z) < h.waterLevel - 8;
    const band = levelBand(p.x, p.z);
    const level = Math.min(band[1], Math.max(band[0], h.level));
    const pick = forced ?? pickEncounter({ atSea, zone, level, storm: h.storm }, this.rng);
    if (!pick) return null;
    // A point 45–75 m away that suits it.
    const enemy = pick.kind === 'hostile' ? pick.enemy : 'raider_skiff';
    for (let tries = 0; tries < 12; tries++) {
      const a = this.rng.next() * Math.PI * 2,
        r = 45 + this.rng.next() * 30;
      const x = p.x + Math.cos(a) * r,
        z = p.z + Math.sin(a) * r;
      if (!spawnable(enemy, x, z, h.waterLevel)) continue;
      if (pick.kind === 'flotsam') this.spawnFlotsam(x, z);
      else this.spawnGroup(pick.enemy, pick.count, x, z, level);
      h.notify(pick.kind === 'flotsam' ? 'encounterFlotsam' : atSea ? 'encounterSea' : 'encounterLand');
      return pick;
    }
    return null;
  }

  private spawnGroup(enemy: string, count: number, x: number, z: number, level: number): void {
    const h = this.host;
    const def = ENEMY.get(enemy)!;
    const n = ++this.seq;
    for (let k = 0; k < count; k++) {
      const ox = x + (k % 2) * 6 - 3,
        oz = z + Math.floor(k / 2) * 6;
      const g = groundY(ox, oz);
      let y = def.flies ? Math.max(g, h.waterLevel) + 6 : def.ai === 'boat' ? h.waterLevel - 0.3 : def.ai === 'serpent' ? Math.max(g + 1, h.waterLevel - 3) : g;
      if (!Number.isFinite(y)) y = h.waterLevel;
      const e = h.enemies.spawn(enemy, `enc:${n}:${k}`, `encounter_${enemy}`, new THREE.Vector3(ox, y, oz), level);
      // They come looking: start alert toward the player.
      const p = h.player();
      e.lastKnown.set(p.x, p.y, p.z);
      e.awareness = 0.5;
      e.state = 'alert';
      this.active.push(e);
    }
  }

  private spawnFlotsam(x: number, z: number): void {
    const h = this.host;
    const id = `flot:${Math.floor(h.time)}:${++this.seq}`;
    const mesh = new THREE.Group();
    mesh.add(
      part((b) => {
        b.box(0, 0, 0, 1.4, 0.5, 2.2, { color: '#5a4630', jitter: 0.2 }); // pallet
        b.box(0, 0.5, 0.2, 0.9, 0.6, 0.9, { color: '#7a5a3a', jitter: 0.2 });
        b.box(0.3, 0.45, -0.7, 0.5, 0.4, 0.5, { color: '#2f4f5a' });
        b.cylinder(-0.5, 0.55, -0.6, 0.18, 0.18, 0.5, 6, '#b04030'); // buoy
      }),
    );
    mesh.rotation.y = this.rng.next() * Math.PI * 2;
    h.group.add(mesh);
    const anchor = new THREE.Object3D();
    anchor.position.set(0, 0.9, 0.2);
    mesh.add(anchor);
    h.interactions.add({ id, kind: 'container', pos: new THREE.Vector3(), anchor, data: { id, loot: 'flotsam', kind: 'crate' } });
    this.flotsam.push({ id, mesh, x, z });
  }

  private removeFlotsam(f: Flotsam): void {
    this.host.group.remove(f.mesh);
    this.host.interactions.remove(f.id);
    this.host.forget(f.id);
    this.flotsam = this.flotsam.filter((x) => x !== f);
  }

  /** Drop everything (interior entry, fast travel, dispose). */
  clear(): void {
    for (const e of this.active) {
      this.host.enemies.remove(e);
      this.host.interactions.remove(`corpse:${e.id}`);
    }
    this.active = [];
    for (const f of [...this.flotsam]) this.removeFlotsam(f);
  }

  get activeCount(): number {
    return this.active.filter((e) => e.alive).length;
  }
}
