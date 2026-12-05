/**
 * Set dressing for the outdoor city: rooftop mini-scenes (camps, gardens,
 * lookouts, junk heaps …), street junk with mailboxes and bins, and a
 * generic area dresser for prefabs. Everything is seeded from building /
 * block / location seeds and checks occupancy against rectangles computed
 * from deterministic data (never from ctx contents), so a clipped prefab
 * places the same things whichever chunk generates it.
 */
import type { ChunkCtx } from './ChunkCtx';
import type { Building } from './City';
import { groundY } from './City';
import { Rng } from '../core/Rng';
import type { LootTheme } from '../data/worldLoot';
import type { ContainerKind } from '../data/types';
import { LOCATIONS } from '../data/locations';
import * as K from './clutter';
import { type Surface, onSurfaces, putLoot, put, placeContainer } from './clutter';

const TAU = Math.PI * 2;

// ================================================================ occupancy

/** Axis-aligned rectangle [x0, z0, x1, z1] (world XZ). */
export type Rect = [number, number, number, number];

/** Enclosing rect of a w × d footprint at (x, z) turned by yaw. */
export function rectOf(x: number, z: number, w: number, d: number, yaw = 0): Rect {
  const c = Math.abs(Math.cos(yaw)),
    s = Math.abs(Math.sin(yaw));
  const hw = (w * c + d * s) / 2,
    hd = (w * s + d * c) / 2;
  return [x - hw, z - hd, x + hw, z + hd];
}

export function hits(occ: readonly Rect[], r: Rect, m = 0): boolean {
  for (const o of occ) if (r[0] - m < o[2] && r[2] + m > o[0] && r[1] - m < o[3] && r[3] + m > o[1]) return true;
  return false;
}

/** Local (lx, lz) of a frame at (x, z, yaw) → world. */
const W = (x: number, z: number, yaw: number, lx: number, lz: number): [number, number] => [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), z - lx * Math.sin(yaw) + lz * Math.cos(yaw)];

/** Loot tables for outdoor containers by kind. */
const LOOT: Partial<Record<ContainerKind, string>> = {
  bag: 'c_bag',
  toolbox: 'c_toolbox',
  barrel: 'c_barrel',
  trash: 'c_trash',
  suitcase: 'c_suitcase',
  ammo: 'c_ammo',
  fridge: 'c_fridge',
  mailbox: 'c_mailbox',
  vending: 'c_vending',
  desk: 'c_desk',
  cabinet: 'c_cabinet',
  medkit: 'c_medkit',
  wardrobe: 'c_wardrobe',
  register: 'c_register',
};
export const lootFor = (kind: ContainerKind, rng: Rng): string => LOOT[kind] ?? (rng.chance(0.75) ? 'junk_small' : 'crate');

/**
 * A scene being laid out in a local frame: draws pieces through the clutter
 * kit, records their footprints and collects surfaces for loose items.
 */
class Scene {
  readonly surfaces: Surface[] = [];
  containers = 0;
  constructor(
    readonly ctx: ChunkCtx,
    readonly x: number,
    readonly y: number,
    readonly z: number,
    readonly yaw: number,
    readonly rng: Rng,
    readonly occ: Rect[],
    readonly allowLoot: boolean,
  ) {}
  at(lx: number, lz: number): [number, number] {
    return W(this.x, this.z, this.yaw, lx, lz);
  }
  /** Draw a kit piece at local (lx, lz) with local yaw; `w × d` is its footprint for occupancy. */
  piece(fn: (ctx: ChunkCtx, x: number, y: number, z: number, yaw: number) => Surface[], lx: number, lz: number, ly: number, w: number, d: number): void {
    const [wx, wz] = this.at(lx, lz);
    const s = fn(this.ctx, wx, this.y, wz, this.yaw + ly);
    this.surfaces.push(...s);
    if (w > 0) this.occ.push(rectOf(wx, wz, w, d, this.yaw + ly));
  }
  /** A container (if loot is allowed and the dice say so) or the same furniture as a plain prop. */
  box(kind: ContainerKind, lx: number, lz: number, ly: number, p: number, loot?: string): void {
    const [wx, wz] = this.at(lx, lz);
    const yaw = this.yaw + ly;
    const [w, , d] = K.CONTAINER_SIZE[kind];
    this.occ.push(rectOf(wx, wz, w, d, yaw));
    const roll = this.rng.next();
    const lootId = loot ?? lootFor(kind, this.rng);
    if (this.allowLoot && roll < p) {
      const s = placeContainer(this.ctx, kind, lootId, wx, this.y, wz, yaw);
      this.containers++;
      if (s) this.surfaces.push(s);
    } else this.surfaces.push(...K.prop(this.ctx, kind, wx, this.y, wz, yaw));
  }
  item(theme: LootTheme, lx: number, lz: number): void {
    const [wx, wz] = this.at(lx, lz);
    if (this.allowLoot) putLoot(this.ctx, theme, wx, this.y, wz, this.rng);
    else {
      this.rng.next();
      this.rng.next();
      this.rng.next();
    }
  }
  named(item: string, lx: number, lz: number, ly = 0): void {
    const [wx, wz] = this.at(lx, lz);
    const yaw = this.rng.range(0, TAU);
    if (this.allowLoot) put(this.ctx, item, wx, this.y + ly, wz, yaw);
  }
  fill(theme: LootTheme, n: number): void {
    if (this.allowLoot) onSurfaces(this.ctx, theme, this.surfaces, n, this.rng);
    else for (let k = 0; k < n * 15; k++) this.rng.next();
  }
}

// ================================================================ rooftops

type RoofKind = 'camp' | 'garden' | 'lookout' | 'junk' | 'laundry' | 'rain' | 'solar' | 'debris';
const ROOF_SIZE: Record<RoofKind, [number, number]> = {
  camp: [5.2, 4.6],
  garden: [5, 4.2],
  lookout: [4.2, 3.6],
  junk: [4.6, 4.2],
  laundry: [5.2, 3.2],
  rain: [4.2, 4.2],
  solar: [5.4, 4.2],
  debris: [3, 3],
};

const ROOF_SCENES: Record<RoofKind, (s: Scene) => void> = {
  camp: (s) => {
    const r = s.rng;
    s.piece((c, x, y, z, yaw) => K.tent(c, x, y, z, yaw), -1.3, -0.9, r.range(-0.2, 0.2), 2.0, 2.2);
    s.piece((c, x, y, z, yaw) => K.bedroll(c, x, y, z, yaw), 1.2, -1.0, Math.PI / 2 + r.range(-0.3, 0.3), 0.9, 1.9);
    s.piece((c, x, y, z) => K.campfire(c, x, y, z, true, r.chance(0.6)), 0.5, 1.0, 0, 1.0, 1.0);
    s.piece((c, x, y, z) => K.cableReel(c, x, y, z), -1.9, 1.4, 0, 1.0, 1.0);
    s.piece((c, x, y, z, yaw) => K.chair(c, x, y, z, yaw, r.chance(0.5) ? 'plastic' : 'wood'), 1.7, 1.5, -Math.PI / 2 - 0.4, 0.5, 0.5);
    s.piece((c, x, y, z) => K.litter(c, x, y, z, 0.8, 6), 0, 0, 0, 0, 0);
    s.box(r.chance(0.5) ? 'bag' : 'crate', 2.0, -0.2, r.range(-0.5, 0.5), 0.4);
    s.item('camp', 0.9, 0.3);
    s.item('camp', -0.2, 1.6);
    s.fill('camp', r.int(1, 3));
  },
  garden: (s) => {
    const r = s.rng;
    s.piece((c, x, y, z) => K.planterPot(c, x, y, z, 'box'), -1.2, -1.3, 0, 1.4, 0.6);
    s.piece((c, x, y, z) => K.planterPot(c, x, y, z, 'box'), 1.0, -1.3, 0, 1.4, 0.6);
    for (let k = 0; k < 3; k++) s.piece((c, x, y, z) => K.planterPot(c, x, y, z, 'pot'), -2.0 + k * 0.6, 0.2 + r.range(-0.2, 0.2), 0, 0.5, 0.5);
    s.piece((c, x, y, z) => K.planterPot(c, x, y, z, 'bucket'), 1.9, 0.4, 0, 0.35, 0.35);
    s.piece((c, x, y, z, yaw) => K.bench(c, x, y, z, yaw, 1.6), 0.6, 1.5, Math.PI, 1.6, 0.55);
    s.piece((c, x, y, z, yaw) => K.table(c, x, y, z, yaw, 0.9, 0.6, 0.72, 'plastic'), 1.8, -0.3, Math.PI / 2, 0.9, 0.6);
    s.box('barrel', -2.1, 1.4, 0, 0.3);
    s.item('roof', 0.2, 0.2);
    s.fill('roof', r.int(1, 3));
  },
  lookout: (s) => {
    const r = s.rng;
    s.piece((c, x, y, z, yaw) => K.sandbags(c, x, y, z, yaw, 3.2, 3), 0, -1.4, 0, 3.2, 0.5);
    s.piece((c, x, y, z, yaw) => K.sandbags(c, x, y, z, yaw, 2.0, 3), -1.8, -0.2, Math.PI / 2, 2.0, 0.5);
    s.piece((c, x, y, z, yaw) => K.chair(c, x, y, z, yaw, 'wood'), 0.2, -0.6, Math.PI + r.range(-0.4, 0.4), 0.5, 0.5);
    s.piece((c, x, y, z, yaw) => K.table(c, x, y, z, yaw, 0.8, 0.6, 0.72, 'wood'), 1.3, 0.2, r.range(-0.2, 0.2), 0.8, 0.6);
    s.box('ammo', -0.9, 0.6, r.range(-0.3, 0.3), 0.35);
    if (r.chance(0.3)) s.named('binoculars', 1.3, 0.2, 0.72);
    s.piece((c, x, y, z) => K.cone(c, x, y, z), 1.6, 1.3, 0, 0, 0);
    s.fill('camp', r.int(1, 3));
    s.item('camp', -0.4, 1.2);
  },
  junk: (s) => {
    const r = s.rng;
    s.piece((c, x, y, z) => K.junkHeap(c, x, y, z, 1.4), -0.6, -0.4, 0, 1.8, 1.8);
    s.box('fridge', 1.6, -1.2, r.range(-0.4, 0.4), 0.4);
    s.piece((c, x, y, z, yaw) => K.cardboard(c, x, y, z, yaw, 2), 1.7, 0.6, r.range(0, 1), 0.6, 0.6);
    s.piece((c, x, y, z) => K.tyres(c, x, y, z, r.int(1, 3)), -1.8, 1.4, 0, 0.8, 0.8);
    s.piece((c, x, y, z) => K.trashBags(c, x, y, z, 4), 0.4, 1.4, 0, 1.0, 1.0);
    s.piece((c, x, y, z, yaw) => K.planks(c, x, y, z, yaw, 3), -0.3, 1.9, 0.2, 2.0, 0.6);
    s.item('street', 0.6, 0.6);
    s.item('street', -1.6, -1.6);
    s.fill('street', r.int(1, 2));
  },
  laundry: (s) => {
    const r = s.rng;
    s.piece((c, x, y, z, yaw) => K.laundry(c, x, y, z, yaw, 4.4), 0, -0.6, 0, 4.6, 0.3);
    s.piece((c, x, y, z, yaw) => K.chair(c, x, y, z, yaw, 'plastic'), -1.2, 0.8, r.range(-0.6, 0.6), 0.5, 0.5);
    s.piece((c, x, y, z, yaw) => K.chair(c, x, y, z, yaw, 'plastic'), 0.2, 1.1, Math.PI + r.range(-0.6, 0.6), 0.5, 0.5);
    s.piece((c, x, y, z, yaw) => K.table(c, x, y, z, yaw, 0.8, 0.8, 0.72, 'plastic'), -0.5, 1.0, 0, 0.8, 0.8);
    s.piece((c, x, y, z, yaw) => K.cardboard(c, x, y, z, yaw, 1), 1.8, 0.9, r.range(0, 1), 0.6, 0.6);
    s.box('suitcase', 1.6, -1.3, r.range(-0.5, 0.5), 0.3);
    s.fill('bedroom', r.int(1, 3));
    s.item('roof', 0.8, 0.4);
  },
  rain: (s) => {
    const r = s.rng;
    s.piece((c, x, y, z, yaw) => K.rainCatcher(c, x, y, z, yaw), -1.0, -1.0, 0, 1.8, 1.8);
    s.piece((c, x, y, z, yaw) => K.rainCatcher(c, x, y, z, yaw), 1.1, -1.0, 0, 1.8, 1.8);
    s.box('barrel', -1.3, 1.2, 0, 0.4);
    s.piece((c, x, y, z) => K.drum(c, x, y, z, r.chance(0.5)), -0.4, 1.4, 0, 0.9, 0.7);
    s.piece((c, x, y, z) => K.planterPot(c, x, y, z, 'bucket'), 0.7, 1.0, 0, 0.35, 0.35);
    s.piece((c, x, y, z) => K.planterPot(c, x, y, z, 'bucket'), 1.2, 1.4, 0, 0.35, 0.35);
    s.piece((c, x, y, z, yaw) => K.pipeRun(c, x, y, z, yaw, 2.4, 0.15, 1), 0, 0.1, 0, 0, 0);
    s.item('roof', 1.6, 0.4);
    s.fill('roof', r.int(1, 2));
  },
  solar: (s) => {
    const r = s.rng;
    s.piece((c, x, y, z, yaw) => K.solarRack(c, x, y, z, yaw, true), -1.2, -0.9, r.range(-0.1, 0.1), 2.4, 1.4);
    s.piece((c, x, y, z, yaw) => K.solarRack(c, x, y, z, yaw, true), 1.4, -0.9, r.range(-0.1, 0.1), 2.4, 1.4);
    s.piece((c, x, y, z) => K.cableReel(c, x, y, z), 1.9, 1.2, 0, 1.0, 1.0);
    s.box('toolbox', -0.4, 1.2, r.range(-0.6, 0.6), 0.4);
    s.piece((c, x, y, z, yaw) => K.pallet(c, x, y, z, yaw, 1), -1.8, 1.3, r.range(-0.3, 0.3), 1.2, 0.8);
    if (r.chance(0.35)) s.named('car_battery', 0.4, 1.4);
    s.fill('workshop', r.int(1, 3));
    s.item('roof', 0.6, 0.6);
  },
  debris: (s) => {
    const r = s.rng;
    s.piece((c, x, y, z) => K.rubble(c, x, y, z, r.range(0.6, 1.2)), 0, 0, 0, 1.4, 1.4);
    s.piece((c, x, y, z) => K.papers(c, x, y, z, 1.0, 6), 1, 1, 0, 0, 0);
    s.piece((c, x, y, z) => K.glass(c, x, y, z, 0.6), -1, 0.8, 0, 0, 0);
    s.item('roof', 1.1, -0.8);
  },
};

/** Footprint of a roof prop for occupancy. */
export function roofOcc(occ: Rect[], x: number, z: number, w: number, d: number, yaw = 0): void {
  occ.push(rectOf(x, z, w, d, yaw));
}

/**
 * A rooftop mini-scene on a procedural building plus loose items over the
 * open roof. `occ` holds the footprints of the roof props already there
 * (stair hut, tank, vents, parapet gap, elevator room …).
 */
export function roofScene(ctx: ChunkCtx, b: Building, occ: Rect[]): void {
  const rng = new Rng((b.seed ^ 0x2c1b3a5) >>> 0);
  const y = b.y1;
  const hw = b.w / 2 - 0.7,
    hd = b.d / 2 - 0.7;
  if (hw < 1.5 || hd < 1.5) return;
  const kind = rng.weighted<RoofKind>([
    ['camp', 3],
    ['garden', 2],
    ['lookout', 2],
    ['junk', 2.5],
    ['laundry', 1.5],
    ['rain', 1.5],
    ['solar', 1.5],
    ['debris', 2],
  ]);
  const [sw, sd] = ROOF_SIZE[kind];
  let spot: [number, number, number] | null = null;
  for (let a = 0; a < 10; a++) {
    const yaw = rng.int(0, 3) * (Math.PI / 2) + rng.range(-0.08, 0.08);
    const u = rng.range(-1, 1),
      v = rng.range(-1, 1);
    if (spot) continue;
    const r = rectOf(0, 0, sw, sd, yaw);
    const mx = hw - r[2],
      mz = hd - r[3];
    if (mx < 0 || mz < 0) continue;
    const cx = b.x + u * mx,
      cz = b.z + v * mz;
    if (!hits(occ, rectOf(cx, cz, sw, sd, yaw), 0.3)) spot = [cx, cz, yaw];
  }
  if (spot) {
    const s = new Scene(ctx, spot[0], y, spot[1], spot[2], rng, occ, true);
    ROOF_SCENES[kind](s);
    // Smaller debris elsewhere on big roofs.
    if (kind !== 'debris' && hw * hd > 60) {
      const ds: [number, number] = [b.x + rng.range(-hw + 1.5, hw - 1.5), b.z + rng.range(-hd + 1.5, hd - 1.5)];
      if (!hits(occ, rectOf(ds[0], ds[1], 3, 3), 0.2)) ROOF_SCENES.debris(new Scene(ctx, ds[0], y, ds[1], rng.range(0, TAU), rng, occ, true));
    }
  }
  // Loose items on the open roof (bottles, wire, rope).
  const n = rng.int(1, 3);
  for (let k = 0; k < n * 3; k++) {
    const px = b.x + rng.range(-hw + 0.3, hw - 0.3),
      pz = b.z + rng.range(-hd + 0.3, hd - 0.3);
    const ok = !hits(occ, [px, pz, px, pz], 0.35);
    if (ok && k % 3 === 0) {
      putLoot(ctx, 'roof', px, y, pz, rng);
      occ.push([px - 0.2, pz - 0.2, px + 0.2, pz + 0.2]);
    }
  }
  // Scraps of litter (High/Medium decoration).
  K.litter(ctx, b.x + rng.range(-hw + 1, hw - 1), y, b.z + rng.range(-hd + 1, hd - 1), 1.2, 5);
}

// ================================================================ suburb houses

/** Front yard junk of a drowned house: a mailbox, a bin, things the tide left. */
export function houseYard(ctx: ChunkCtx, b: Building): void {
  const rng = new Rng((b.seed ^ 0x51a7e) >>> 0);
  const side = rng.int(0, 3);
  const out = 1.2;
  const along = rng.range(-0.3, 0.3);
  const [fx, fz] = side === 0 ? [b.x + along * b.w, b.z + b.d / 2 + out] : side === 1 ? [b.x + along * b.w, b.z - b.d / 2 - out] : side === 2 ? [b.x + b.w / 2 + out, b.z + along * b.d] : [b.x - b.w / 2 - out, b.z + along * b.d];
  const yaw = side === 0 ? 0 : side === 1 ? Math.PI : side === 2 ? Math.PI / 2 : -Math.PI / 2;
  const y = groundY(fx, fz);
  if (rng.chance(0.5)) placeContainer(ctx, 'mailbox', 'c_mailbox', fx, y, fz, yaw);
  else K.prop(ctx, 'mailbox', fx, y, fz, yaw);
  const [tx, tz] = W(fx, fz, yaw, rng.chance(0.5) ? 1.6 : -1.6, -0.3);
  if (rng.chance(0.4)) placeContainer(ctx, 'trash', 'c_trash', tx, groundY(tx, tz), tz, yaw + rng.range(-0.4, 0.4));
  else K.trashBags(ctx, tx, groundY(tx, tz), tz, 2);
  for (let k = 0; k < rng.int(1, 3); k++) {
    const [ix, iz] = W(fx, fz, yaw, rng.range(-3, 3), rng.range(0.4, 2.5));
    putLoot(ctx, rng.chance(0.5) ? 'street' : 'living', ix, groundY(ix, iz), iz, rng);
  }
  const extra = rng.next();
  const [ex, ez] = W(fx, fz, yaw, rng.range(-2.5, 2.5), rng.range(1, 3));
  const ey = groundY(ex, ez);
  if (extra < 0.25) K.bicycle(ctx, ex, ey, ez, rng.range(0, TAU));
  else if (extra < 0.45) K.pram(ctx, ex, ey, ez, rng.range(0, TAU));
  else if (extra < 0.65) K.chair(ctx, ex, ey, ez, rng.range(0, TAU), 'plastic', rng.chance(0.5));
  else if (extra < 0.8) K.tyres(ctx, ex, ey, ez, 1);
  else K.planterPot(ctx, ex, ey, ez, 'pot');
}

// ================================================================ streets

const NEAR_LOC = LOCATIONS.filter((l) => l.prefab).map((l) => ({ x: l.pos[0], z: l.pos[2], r: Math.max(l.span ?? 0, 27) }));
/** Is (x, z) inside the footprint of a hand-placed location (prefabs own their streets)? */
export function nearLocation(x: number, z: number, pad = 0): boolean {
  for (const l of NEAR_LOC) if (Math.abs(x - l.x) < l.r + pad && Math.abs(z - l.z) < l.r + pad) return true;
  return false;
}

type EdgeKind = 'trash' | 'mailbox' | 'bike' | 'cart' | 'pram' | 'tyres' | 'pallet' | 'sign' | 'cones' | 'debris' | 'vending' | 'bench' | 'luggage';

/**
 * Street junk along the +X and +Z streets of block (i, j): bins and
 * mailboxes (searchable), bags, carts, bikes, cones, rubble and loose items.
 * `occ` holds what streetProps already put there (wrecks, lamps, shelters).
 */
export function streetDressing(ctx: ChunkCtx, i: number, j: number, x0: number, z0: number, streetY: number, occ: Rect[]): void {
  const rng = new Rng((i * 7393 + j * 91019 + 77) >>> 0);
  // Two segments: along Z at x ≈ x0 + 44 and along X at z ≈ z0 + 44.
  for (const alongZ of [true, false]) {
    const c = alongZ ? x0 + 44 : z0 + 44; // street centre line
    for (const sideSign of [-1, 1]) {
      let t = rng.range(1, 6);
      while (t < 42) {
        const step = rng.range(5, 11);
        const kind = rng.weighted<EdgeKind>([
          ['trash', 3],
          ['mailbox', 1.2],
          ['bike', 1],
          ['cart', 0.8],
          ['pram', 0.4],
          ['tyres', 1],
          ['pallet', 1],
          ['sign', 1],
          ['cones', 0.8],
          ['debris', 2],
          ['vending', 0.5],
          ['bench', 0.8],
          ['luggage', 0.5],
        ]);
        const off = rng.range(3.6, 4.4);
        const lat = c + sideSign * off; // across-street coordinate
        const lon = (alongZ ? z0 : x0) + t;
        const x = alongZ ? lat : lon,
          z = alongZ ? lon : lat;
        // Face the street centre.
        const yaw = alongZ ? (sideSign < 0 ? Math.PI / 2 : -Math.PI / 2) : sideSign < 0 ? 0 : Math.PI;
        const roll = rng.next(),
          r2 = rng.next(),
          r3 = rng.next();
        t += step;
        const y = groundY(x, z);
        if (y < streetY - 1.5 || nearLocation(x, z) || hits(occ, rectOf(x, z, 2.2, 1.4, yaw), 0.2)) continue;
        if (roll > 0.8) continue; // a gap
        occ.push(rectOf(x, z, 2.2, 1.4, yaw));
        edgeCluster(ctx, kind, x, y, z, yaw, rng, r2, r3);
      }
    }
    // Mid-street litter, debris and loose items.
    const m = rng.int(2, 4);
    for (let k = 0; k < m; k++) {
      const lat = c + rng.range(-2.8, 2.8),
        lon = (alongZ ? z0 : x0) + rng.range(2, 42);
      const x = alongZ ? lat : lon,
        z = alongZ ? lon : lat;
      const what = rng.next(),
        a = rng.range(0, TAU);
      const y = groundY(x, z);
      if (y < streetY - 1.5 || nearLocation(x, z) || hits(occ, rectOf(x, z, 1.4, 1.4), 0.2)) continue;
      occ.push(rectOf(x, z, 1.4, 1.4));
      if (what < 0.3) K.rubble(ctx, x, y, z, 0.6 + what);
      else if (what < 0.45) K.glass(ctx, x, y, z, 0.7);
      else if (what < 0.6) K.papers(ctx, x, y, z, 1.0, 5);
      else if (what < 0.7) K.tyres(ctx, x, y, z, 1);
      else if (what < 0.8) K.cone(ctx, x, y, z);
      else if (what < 0.88) {
        const suit = rng.chance(0.5);
        if (rng.chance(0.4)) placeContainer(ctx, suit ? 'suitcase' : 'bag', suit ? 'c_suitcase' : 'c_bag', x, y, z, a);
        else K.prop(ctx, suit ? 'suitcase' : 'bag', x, y, z, a);
      }
      else K.litter(ctx, x, y, z, 1.0, 6);
      if (rng.chance(0.65)) {
        const ix = x + rng.range(-0.8, 0.8),
          iz = z + rng.range(-0.8, 0.8);
        putLoot(ctx, 'street', ix, groundY(ix, iz), iz, rng);
      }
    }
  }
}

function edgeCluster(ctx: ChunkCtx, kind: EdgeKind, x: number, y: number, z: number, yaw: number, rng: Rng, r2: number, r3: number): void {
  const at = (lx: number, lz: number) => W(x, z, yaw, lx, lz);
  const item = (theme: LootTheme, lx: number, lz: number, ly = 0) => {
    const [ix, iz] = at(lx, lz);
    putLoot(ctx, theme, ix, (ly ? y + ly : groundY(ix, iz)), iz, rng);
  };
  // Local -Z points at the facade behind, +Z at the street.
  switch (kind) {
    case 'trash': {
      const [bx, bz] = at(-0.5, -0.4);
      if (r2 < 0.28) placeContainer(ctx, 'trash', 'c_trash', bx, y, bz, yaw + rng.range(-0.3, 0.3));
      else K.prop(ctx, 'trash', bx, y, bz, yaw + rng.range(-0.3, 0.3));
      const [tx, tz] = at(0.6, -0.3);
      K.trashBags(ctx, tx, y, tz, rng.int(2, 5));
      const [cx, cz] = at(1.4, 0.1);
      K.cardboard(ctx, cx, y, cz, rng.range(0, TAU), 1);
      if (r3 < 0.7) item('street', 0.2, 0.6);
      break;
    }
    case 'mailbox': {
      const [mx, mz] = at(0, -0.3);
      if (r2 < 0.45) placeContainer(ctx, 'mailbox', 'c_mailbox', mx, y, mz, yaw);
      else K.prop(ctx, 'mailbox', mx, y, mz, yaw);
      if (r3 < 0.5) {
        const [px, pz] = at(0.5, 0.6);
        K.papers(ctx, px, y, pz, 0.6, 4);
      }
      break;
    }
    case 'bike': {
      const [bx, bz] = at(0, -0.2);
      K.bicycle(ctx, bx, y, bz, yaw + Math.PI / 2 + rng.range(-0.3, 0.3));
      if (r3 < 0.4) item('street', 0.8, 0.5);
      break;
    }
    case 'cart': {
      const [cx, cz] = at(0, 0);
      K.cart(ctx, cx, y, cz, yaw + rng.range(-0.8, 0.8));
      if (r3 < 0.7) item('store', 0.7, 0.6);
      break;
    }
    case 'pram': {
      const [px, pz] = at(0, 0);
      K.pram(ctx, px, y, pz, yaw + rng.range(-1, 1));
      if (r3 < 0.5) item('bedroom', 0.6, 0.6);
      break;
    }
    case 'tyres': {
      const [tx, tz] = at(-0.4, -0.3);
      K.tyres(ctx, tx, y, tz, rng.int(1, 4));
      const [ux, uz] = at(0.6, 0.3);
      K.tyres(ctx, ux, y, uz, 1);
      if (r3 < 0.5) item('street', 1.2, 0.2);
      break;
    }
    case 'pallet': {
      const [px, pz] = at(0, -0.2);
      const s = K.pallet(ctx, px, y, pz, yaw + rng.range(-0.3, 0.3), rng.int(1, 3));
      const [cx, cz] = at(0.1, -0.2);
      const top = r2 < 0.5 ? K.cardboard(ctx, cx, s[0]!.y, cz, yaw + rng.range(-0.4, 0.4), rng.int(1, 2)) : s;
      onSurfaces(ctx, 'street', top, r3 < 0.6 ? 1 : 0, rng);
      break;
    }
    case 'sign': {
      const [sx, sz] = at(0, -0.4);
      K.sign(ctx, sx, y, sz, yaw, r2 < 0.4 ? 'warning' : r2 < 0.7 ? 'notice' : 'street');
      if (r3 < 0.5) {
        const [rx, rz] = at(0.8, 0.5);
        K.rubble(ctx, rx, y, rz, 0.5);
      }
      break;
    }
    case 'cones': {
      for (let k = 0; k < 3; k++) {
        const [cx, cz] = at(-1 + k, rng.range(-0.3, 0.5));
        K.cone(ctx, cx, y, cz);
      }
      if (r2 < 0.5) {
        const [sx, sz] = at(0, -0.6);
        K.sign(ctx, sx, y, sz, yaw, 'warning');
      }
      break;
    }
    case 'debris': {
      const [rx, rz] = at(0, 0);
      K.rubble(ctx, rx, y, rz, 0.7 + r2 * 0.6);
      const [px, pz] = at(rng.range(-1, 1), 0.6);
      if (r3 < 0.5) K.planks(ctx, px, y, pz, yaw + rng.range(-1, 1), 2);
      else K.glass(ctx, px, y, pz, 0.6);
      item('street', rng.range(-1, 1), 0.9);
      break;
    }
    case 'vending': {
      const [vx, vz] = at(0, -0.3);
      if (r2 < 0.3) placeContainer(ctx, 'vending', 'c_vending', vx, y, vz, yaw);
      else K.prop(ctx, 'vending', vx, y, vz, yaw);
      const [gx, gz] = at(0.1, 0.8);
      K.glass(ctx, gx, y, gz, 0.5);
      break;
    }
    case 'bench': {
      const [bx, bz] = at(0, -0.2);
      K.bench(ctx, bx, y, bz, yaw, 1.8, r2 < 0.5 ? 'wood' : 'metal');
      if (r3 < 0.6) item('street', rng.range(-0.6, 0.6), 0.5);
      break;
    }
    case 'luggage': {
      const [lx, lz] = at(0, 0);
      const ly = yaw + rng.range(-1, 1);
      if (r3 > 0.45) placeContainer(ctx, 'suitcase', 'c_suitcase', lx, y, lz, ly);
      else K.prop(ctx, 'suitcase', lx, y, lz, ly);
      const [ox, oz] = at(0.9, 0.2);
      K.prop(ctx, r2 < 0.5 ? 'suitcase' : 'bag', ox, y, oz, yaw + rng.range(-1, 1));
      if (r3 < 0.5) item('bedroom', -0.7, 0.4);
      break;
    }
  }
}

// ================================================================ generic area dresser (prefabs)

export interface AreaOpts {
  /** Theme for loose items. */
  theme: LootTheme;
  /** Pieces to choose from (weights). */
  pieces: [AreaPiece, number][];
  /** How many pieces to try to place. */
  n: number;
  /** Loose items (and the share of them on surfaces). */
  items: number;
  /** Containers: kind and chance each. */
  containers?: [ContainerKind, number][];
  /** Friendly place: decor only, no takeable items or containers. */
  friendly?: boolean;
  /** Keep clear of these points (doors, NPC spots, quest containers, terminals) by `r`. */
  avoid?: [number, number][];
  /** Footprints to stay out of (from the prefab's own geometry). */
  occ?: Rect[];
}

export type AreaPiece = 'crates' | 'drum' | 'pallet' | 'cardboard' | 'rubble' | 'planks' | 'trashbags' | 'tyres' | 'bedroll' | 'mattress' | 'chair' | 'table' | 'sandbags' | 'campfire' | 'net' | 'buoy' | 'litter' | 'papers' | 'glass' | 'reel' | 'goods' | 'junk' | 'pot' | 'bucket' | 'cone' | 'laundry' | 'tent' | 'bench' | 'stool' | 'workbench';
export const AREA_SIZE: Record<AreaPiece, [number, number]> = {
  crates: [1.1, 1.1],
  drum: [0.7, 0.7],
  pallet: [1.3, 0.9],
  cardboard: [0.7, 0.7],
  rubble: [1.6, 1.6],
  planks: [2.2, 0.8],
  trashbags: [1.2, 1.2],
  tyres: [0.8, 0.8],
  bedroll: [0.9, 2.0],
  mattress: [1.0, 2.0],
  chair: [0.6, 0.6],
  table: [1.3, 0.9],
  sandbags: [2.6, 0.6],
  campfire: [1.3, 1.3],
  net: [1.6, 1.2],
  buoy: [0.7, 0.7],
  litter: [0, 0],
  papers: [0, 0],
  glass: [0, 0],
  reel: [1.0, 1.0],
  goods: [0.8, 0.6],
  junk: [2.2, 2.2],
  pot: [0.5, 0.5],
  bucket: [0.4, 0.4],
  cone: [0.4, 0.4],
  laundry: [4.4, 0.4],
  tent: [2.0, 2.4],
  bench: [2.0, 0.6],
  stool: [0.4, 0.4],
  workbench: [2.1, 0.9],
};

export function drawArea(ctx: ChunkCtx, p: AreaPiece, x: number, y: number, z: number, yaw: number, r: number): Surface[] {
  switch (p) {
    case 'crates':
      return K.crateStack(ctx, x, y, z, yaw, r < 0.6 ? 1 : 2);
    case 'drum':
      return K.drum(ctx, x, y, z, r < 0.25);
    case 'pallet':
      return K.pallet(ctx, x, y, z, yaw, 1 + Math.floor(r * 3));
    case 'cardboard':
      return K.cardboard(ctx, x, y, z, yaw, 1 + Math.floor(r * 2.5));
    case 'rubble':
      return K.rubble(ctx, x, y, z, 0.6 + r * 0.6);
    case 'planks':
      return K.planks(ctx, x, y, z, yaw, 2 + Math.floor(r * 3));
    case 'trashbags':
      return K.trashBags(ctx, x, y, z, 2 + Math.floor(r * 3));
    case 'tyres':
      return K.tyres(ctx, x, y, z, 1 + Math.floor(r * 3));
    case 'bedroll':
      return K.bedroll(ctx, x, y, z, yaw);
    case 'mattress':
      return K.mattress(ctx, x, y, z, yaw);
    case 'chair':
      return K.chair(ctx, x, y, z, yaw, r < 0.5 ? 'wood' : 'plastic', r > 0.85);
    case 'table':
      return K.table(ctx, x, y, z, yaw, 1.1, 0.7, 0.74, r < 0.6 ? 'wood' : 'metal');
    case 'sandbags':
      return K.sandbags(ctx, x, y, z, yaw, 2.4, 2 + Math.floor(r * 2));
    case 'campfire':
      return K.campfire(ctx, x, y, z, r < 0.6, r < 0.3);
    case 'net':
      return K.netHeap(ctx, x, y, z);
    case 'buoy':
      return K.buoyProp(ctx, x, y, z);
    case 'litter':
      return K.litter(ctx, x, y, z, 1.0, 6);
    case 'papers':
      return K.papers(ctx, x, y, z, 0.8, 5);
    case 'glass':
      return K.glass(ctx, x, y, z, 0.6);
    case 'reel':
      return K.cableReel(ctx, x, y, z);
    case 'goods':
      return K.goodsCrate(ctx, x, y, z, yaw, r < 0.3 ? 'fish' : r < 0.55 ? 'produce' : r < 0.8 ? 'scrap' : 'bottles');
    case 'junk':
      return K.junkHeap(ctx, x, y, z, 1.0 + r * 0.4);
    case 'pot':
      return K.planterPot(ctx, x, y, z, 'pot');
    case 'bucket':
      return K.planterPot(ctx, x, y, z, 'bucket');
    case 'cone':
      return K.cone(ctx, x, y, z);
    case 'laundry':
      return K.laundry(ctx, x, y, z, yaw, 4.0);
    case 'tent':
      return K.tent(ctx, x, y, z, yaw);
    case 'bench':
      return K.bench(ctx, x, y, z, yaw, 1.8);
    case 'stool':
      return K.stool(ctx, x, y, z);
    case 'workbench':
      return K.workbench(ctx, x, y, z, yaw, 1.8);
  }
}

/**
 * Dress a rectangle [x0, x1] × [z0, z1] at floor height y with randomly
 * placed pieces, containers and items, staying clear of `occ` rects and
 * `avoid` points. Fully determined by `rng` and the inputs.
 */
export function dressArea(ctx: ChunkCtx, x0: number, z0: number, x1: number, z1: number, y: number, rng: Rng, o: AreaOpts): void {
  const occ = o.occ ?? [];
  for (const [ax, az] of o.avoid ?? []) occ.push([ax - 1.3, az - 1.3, ax + 1.3, az + 1.3]);
  const surfaces: Surface[] = [];
  const spot = (w: number, d: number, yaw: number): [number, number] | null => {
    let got: [number, number] | null = null;
    for (let a = 0; a < 8; a++) {
      const x = rng.range(x0, x1),
        z = rng.range(z0, z1);
      if (got) continue;
      const r = rectOf(x, z, Math.max(w, 0.4), Math.max(d, 0.4), yaw);
      if (r[0] < x0 || r[2] > x1 || r[1] < z0 || r[3] > z1) continue;
      if (!hits(occ, r, 0.25)) got = [x, z];
    }
    return got;
  };
  for (let k = 0; k < o.n; k++) {
    const p = rng.weighted(o.pieces);
    const yaw = rng.int(0, 3) * (Math.PI / 2) + rng.range(-0.25, 0.25);
    const r = rng.next();
    const [w, d] = AREA_SIZE[p];
    const at = spot(w, d, yaw);
    if (!at) continue;
    if (w > 0) occ.push(rectOf(at[0], at[1], w, d, yaw));
    surfaces.push(...drawArea(ctx, p, at[0], y, at[1], yaw, r));
  }
  for (const [kind, p] of o.containers ?? []) {
    const yaw = rng.int(0, 3) * (Math.PI / 2);
    const roll = rng.next();
    const [w, , d] = K.CONTAINER_SIZE[kind];
    const at = spot(w, d, yaw);
    if (!at) continue;
    occ.push(rectOf(at[0], at[1], w, d, yaw));
    if (!o.friendly && roll < p) {
      const s = placeContainer(ctx, kind, lootFor(kind, rng), at[0], y, at[1], yaw);
      if (s) surfaces.push(s);
    } else surfaces.push(...K.prop(ctx, kind, at[0], y, at[1], yaw));
  }
  const onTop = Math.round(o.items * 0.6);
  onSurfaces(ctx, o.theme, surfaces, onTop, rng, !!o.friendly);
  for (let k = 0; k < o.items - onTop; k++) {
    const at = spot(0.3, 0.3, 0);
    if (!at) continue;
    occ.push(rectOf(at[0], at[1], 0.4, 0.4));
    putLoot(ctx, o.theme, at[0], y, at[1], rng, !!o.friendly);
  }
}
