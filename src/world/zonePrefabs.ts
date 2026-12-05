/**
 * Generic, parameterised prefabs for the zones outside Kransjön. Each prefab
 * is seeded from its location id, so two raider camps don't look identical.
 * Prefabs with `span` in their location are generated once per chunk with a
 * clip rectangle (see ChunkCtx.clip) – they must draw through ctx.box / cyl /
 * prism / collider only, never ctx.geo() directly.
 */
import { withDressing } from './prefabDress';
import type { ChunkCtx, MatKey } from './ChunkCtx';
import type { LocationDef } from '../data/types';
import { buildBuilding, kelp } from './buildings';
import { groundY, type Building } from './City';
import { Rng, hashString } from '../core/Rng';
import { prefabBuilding, sheet, shack, barrel, flag, planter, entranceDoor } from './prefabKit';

type Prefab = (ctx: ChunkCtx, loc: LocationDef) => void;

const rngFor = (loc: LocationDef, salt = 0) => new Rng(hashString(loc.id) + salt);
const RUST = ['#6a3a22', '#7b4a2e', '#5a4a3a', '#8a5030', '#4a3a30'];
const CONTAINER_COLS = ['#8a3a2a', '#2a5a7a', '#3a6a3a', '#a07a2a', '#6a6a70', '#7a2a4a'];
const KONSORTIET_WHITE = '#e6eaec';

function variantFor(loc: LocationDef): Building['variant'] {
  switch (loc.zone) {
    case 'glasrevet':
    case 'djupet':
    case 'arken':
      return 2;
    case 'rostbukten':
      return 3;
    default:
      return hashString(loc.id) & 1 ? 1 : 0;
  }
}

/** The building a rooftop prefab stands on. Tall ones get an elevator, low ones a fire escape. */
function tower(ctx: ChunkCtx, loc: LocationDef, w: number, d: number, rng: Rng): Building {
  const [x, top, z] = loc.pos;
  const y0 = groundY(x, z) - 0.3;
  const tint: [number, number, number] = [rng.range(0.45, 0.7), rng.range(0.45, 0.68), rng.range(0.45, 0.66)];
  const b = prefabBuilding(x, z, w, d, top, variantFor(loc), tint, hashString(loc.id) & 0xffff, y0);
  const tall = top - y0 > 28;
  const out: Building = { ...b, elevator: tall, fireEscape: tall ? -1 : rng.int(0, 3) };
  buildBuilding(ctx, out, false);
  return out;
}

/** A stack of shipping containers (each 6 × 2.6 × 2.5 m). */
function containerStack(ctx: ChunkCtx, x: number, y: number, z: number, n: number, rng: Rng, alongX = true): void {
  for (let k = 0; k < n; k++) {
    const col = rng.pick(CONTAINER_COLS);
    const ox = x + rng.range(-0.3, 0.3),
      oz = z + rng.range(-0.3, 0.3),
      oy = y + k * 2.6;
    ctx.box('corrugated', ox, oy, oz, alongX ? 6 : 2.5, 2.6, alongX ? 2.5 : 6, { color: col, jitter: 0.08, uvScale: [3, 2.6] }, true, 'metal');
    // Corner castings and the door end's locking bars.
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const cxp = ox + sx * (alongX ? 2.92 : 1.17),
          czp = oz + sz * (alongX ? 1.17 : 2.92);
        ctx.box('metal', cxp, oy, czp, 0.18, 0.18, 0.18, { color: '#2a2826' }, false);
        ctx.box('metal', cxp, oy + 2.42, czp, 0.18, 0.18, 0.18, { color: '#2a2826' }, false);
      }
    if (ctx.inClip(ox, oz)) for (const t of [-0.75, -0.3, 0.3, 0.75]) {
      const bx = alongX ? ox + 3.02 : ox + t,
        bz = alongX ? oz + t : oz + 3.02;
      ctx.geo('metal').tube(bx, oy + 1.3, bz, 0.03, 0.03, 2.3, '#3a3634', {}, 8);
    }
  }
}

function crates(ctx: ChunkCtx, x: number, y: number, z: number, n: number, rng: Rng, spread = 3): void {
  for (let i = 0; i < n; i++) ctx.box('wood', x + rng.range(-spread, spread), y, z + rng.range(-spread, spread), 0.9, 0.7, 0.9, { color: '#8a6a44', rotY: rng.range(0, 1.5), jitter: 0.2 });
}

function konsortietCrate(ctx: ChunkCtx, x: number, y: number, z: number): void {
  ctx.box('metal', x, y, z, 1.6, 1.1, 1.1, { color: KONSORTIET_WHITE });
  ctx.box('glowCyan', x, y + 0.5, z + 0.56, 1.5, 0.06, 0.01, {}, false);
}

function fire(ctx: ChunkCtx, x: number, y: number, z: number): void {
  barrel(ctx, x, y, z, '#3a2a22');
  ctx.geo('glowWarm').cylinder(x, y + 0.95, z, 0.3, 0.05, 0.5, 6, '#fff');
  ctx.light({ x, y: y + 1.8, z, color: '#ff7a2a', intensity: 7, distance: 16, flicker: true });
}

// ================================================================ rooftops

/** Raider camp on a roof: barricade ring, shacks, fire, banner. */
const roofCamp: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const size = rng.range(24, 32);
  const b = tower(ctx, loc, size, size, rng);
  const [x, y, z] = [b.x, b.y1, b.z];
  const r = size / 2 - 3;
  const n = Math.round(size * 0.55);
  for (let i = 0; i < n; i++) {
    if (i % 5 === 2) continue;
    const a = (i / n) * Math.PI * 2;
    sheet(ctx, x + Math.cos(a) * r, y, z + Math.sin(a) * r, 3.2, rng.range(1.2, 2.2), Math.abs(Math.sin(a)) > 0.7, rng.pick(RUST));
  }
  shack(ctx, x - r * 0.5, y, z - r * 0.55, 5, 4, rng.pick(RUST), 'e', '#6a3a22');
  shack(ctx, x + r * 0.55, y, z + r * 0.45, 4, 4, '#7a3a2a', 'n', '#5a4a3a');
  if (size > 28) shack(ctx, x - r * 0.5, y, z + r * 0.5, 4.5, 4, '#5a4a3a', 'e', '#7b4a2e');
  fire(ctx, x, y, z);
  // Lookout platform
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) ctx.box('wood', x + r * 0.6 + lx, y, z - r * 0.2 + lz, 0.16, 3.4, 0.16, { color: '#4a3a2a' });
  ctx.box('wood', x + r * 0.6, y + 3.4, z - r * 0.2, 2.6, 0.2, 2.6, { color: '#6a4a2e' });
  for (let k = 0; k < 7; k++) ctx.box('wood', x + r * 0.6 - 1.6 - k * 0.55, y + k * 0.48, z - r * 0.2, 0.55, 0.12, 1.0, { color: '#6a4a2e' }); // ladder-steps
  // Banner + trophy pole
  ctx.box('cloth', x, y + 0.2, z - r - 0.1, 4, 1.6, 0.04, { color: '#8a2a1a' }, false);
  ctx.box('cloth', x, y + 0.9, z - r - 0.12, 2.6, 0.25, 0.04, { color: '#d0c0a0' }, false);
  ctx.box('wood', x - 2, y, z + 4, 0.15, 3.2, 0.15, { color: '#4a3a2a' }, false);
  ctx.geo('prop').cylinder(x - 2, y + 3.2, z + 4, 0.3, 0.25, 0.4, 6, '#d8d0b8');
  crates(ctx, x + 3, y, z - 3, 5, rng, 4);
  entranceDoor(ctx, loc, x - 4, y, z + 1, 'hatch');
  ctx.markers.push({ id: `${loc.id}_center`, x, y, z });
};

/** A drowned penthouse garden at the top of a glass tower. */
const skyGarden: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const b = tower(ctx, loc, 26, 26, rng);
  const [x, y, z] = [b.x, b.y1, b.z];
  // Pavilion frame with a cracked glass roof
  for (const [lx, lz] of [[-6, -5], [6, -5], [-6, 5], [6, 5], [0, -5], [0, 5]] as const) ctx.box('metal', x + lx, y, z + lz, 0.18, 3.6, 0.18, { color: '#b8c0c4' });
  ctx.geo('prop').box(x - 3, y + 3.6, z, 6, 0.06, 10, { color: '#2a3a44' });
  ctx.geo('metal').box(x + 3, y + 3.6, z, 6, 0.08, 0.15, { color: '#b8c0c4' }).box(x, y + 3.6, z - 5, 12, 0.08, 0.15, { color: '#b8c0c4' }).box(x, y + 3.6, z + 5, 12, 0.08, 0.15, { color: '#b8c0c4' });
  // Infinity pool, now a rain cistern full of algae
  ctx.box('concrete', x + 6, y, z + 8, 10, 0.6, 5, { color: '#d0d4d0' });
  ctx.geo('prop').box(x + 6, y + 0.61, z + 8, 9.4, 0.02, 4.4, { color: '#2a5a3a' });
  // Overgrown planters and loungers
  planter(ctx, x - 9, y, z - 8, 4, 1.4, '#3f7a3a');
  planter(ctx, x - 9, y, z + 8, 4, 1.4, '#5a8a3a');
  planter(ctx, x + 9, y, z - 8, 1.4, 4, '#4a7a4a');
  for (let i = 0; i < 4; i++) ctx.box('wood', x + 2 + i * 1.6, y, z + 4.5, 0.8, 0.35, 1.9, { color: '#c8b890', rotY: rng.range(-0.3, 0.3) }, false);
  // Fallen chandelier
  ctx.geo('metal').cylinder(x - 3, y, z + 1, 1.2, 0.4, 0.6, 8, '#b09a5a');
  ctx.light({ x: x - 3, y: y + 2.5, z, color: '#ffd8a0', intensity: 3, distance: 14 });
  // Squatters' bedrolls
  for (let i = 0; i < 3; i++) ctx.box('cloth', x - 4 + i * 1.4, y, z - 3, 0.9, 0.2, 2, { color: rng.pick(['#5a5a6a', '#6a4a3a', '#3a4a5a']) }, false);
  fire(ctx, x - 1, y, z - 6);
};

/** Konsortiet drone hub: landing pads, charging pylons, signal mast. */
const droneHub: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const b = tower(ctx, loc, 24, 24, rng);
  const [x, y, z] = [b.x, b.y1, b.z];
  for (const [px, pz] of [[-6, -6], [6, -6], [-6, 6]] as const) {
    ctx.cyl('concrete', x + px, y, z + pz, 3, 3, 0.25, 16, '#d8dcdc');
    ctx.geo('glowCyan').cylinder(x + px, y + 0.26, z + pz, 2.6, 2.6, 0.02, 16, '#fff', true);
    ctx.box('metal', x + px + 3.2, y, z + pz, 0.4, 1.6, 0.4, { color: KONSORTIET_WHITE });
    ctx.box('glowCyan', x + px + 3.2, y + 1.6, z + pz, 0.3, 0.1, 0.3, {}, false);
  }
  // Signal mast
  const H = 14;
  for (const [lx, lz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]] as const) ctx.box('metal', x + 6 + lx, y, z + 6 + lz, 0.14, H, 0.14, { color: '#c8ccd0' }, false);
  ctx.collider(x + 5.1, y, z + 5.1, x + 6.9, y + H, z + 6.9, 'metal');
  ctx.box('glowRed', x + 6, y + H, z + 6, 0.3, 0.3, 0.3, {}, false);
  ctx.light({ x: x + 6, y: y + H + 0.4, z: z + 6, color: '#ff2020', intensity: 3, distance: 25, flicker: true });
  for (let i = 0; i < 4; i++) konsortietCrate(ctx, x - 8 + rng.range(-1, 1), y, z + 2 + i * 1.3);
  ctx.box('metal', x, y, z - 10, 3, 2, 0.2, { color: KONSORTIET_WHITE });
  ctx.geo('glowCyan').cylinder(x, y + 1, z - 9.88, 0.55, 0.55, 0.02, 6, '#fff', true);
};

/** Helipad on a tower with a crashed corporate helicopter. */
const helipadTower: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const b = tower(ctx, loc, 28, 28, rng);
  const [x, y, z] = [b.x, b.y1, b.z];
  ctx.cyl('concrete', x, y, z, 9, 9, 0.2, 20, '#5a5e60', false);
  // "H"
  ctx.box('prop', x - 2, y + 0.21, z, 0.6, 0.02, 5, { color: '#e8e0b0' }, false);
  ctx.box('prop', x + 2, y + 0.21, z, 0.6, 0.02, 5, { color: '#e8e0b0' }, false);
  ctx.box('prop', x, y + 0.21, z, 4, 0.02, 0.6, { color: '#e8e0b0' }, false);
  // Wrecked helicopter on its side near the edge
  const hx = x + 7,
    hz = z - 6;
  ctx.box('metal', hx, y, hz, 5, 2.2, 2.4, { color: '#d8dcdc', jitter: 0.1 });
  ctx.box('prop', hx + 1.6, y + 1.0, hz + 1.21, 1.6, 0.9, 0.02, { color: '#1a2a30' }, false);
  ctx.box('metal', hx - 5, y + 0.8, hz, 6, 0.6, 0.6, { color: '#c8ccd0' }); // tail boom
  ctx.box('metal', hx + 0.5, y + 2.2, hz, 9, 0.08, 0.35, { color: '#3a3a3a', rotY: 0.6 }, false); // bent rotor
  for (let i = 0; i < 3; i++) konsortietCrate(ctx, x - 8, y, z + 6 - i * 1.4);
  ctx.light({ x, y: y + 0.5, z, color: '#ff3a2a', intensity: 2, distance: 12, flicker: true });
  crates(ctx, x - 9, y, z - 8, 3, rng, 2);
  entranceDoor(ctx, loc, x + 9, y, z + 8, 'hut');
};

/** Storm relay: a lattice tower with coil discs that drinks lightning. */
const stormRelay: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const b = tower(ctx, loc, 22, 22, rng);
  const [x, y, z] = [b.x, b.y1, b.z];
  const H = 20;
  for (const [lx, lz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]] as const) ctx.box('metal', x + lx, y, z + lz, 0.2, H, 0.2, { color: '#6a6a66' }, false);
  ctx.collider(x - 1.5, y, z - 1.5, x + 1.5, y + H, z + 1.5, 'metal');
  for (let k = 1; k <= 4; k++) {
    ctx.geo('metal').cylinder(x, y + k * 4.4, z, 2.6 - k * 0.3, 2.6 - k * 0.3, 0.25, 12, '#8a8a80');
    ctx.geo('glowCyan').cylinder(x, y + k * 4.4 + 0.25, z, 2.3 - k * 0.3, 2.3 - k * 0.3, 0.04, 12, '#fff', false);
  }
  ctx.geo('metal').cylinder(x, y + H, z, 0.1, 0.02, 4, 6, '#c8c8c0');
  ctx.light({ x, y: y + H, z, color: '#7af0ff', intensity: 5, distance: 30, flicker: true });
  // Collector rods around the roof edge, cables to a battery bank
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.box('metal', x + Math.cos(a) * 8, y, z + Math.sin(a) * 8, 0.12, rng.range(4, 7), 0.12, { color: '#9a9a90' }, false);
  }
  for (let i = 0; i < 4; i++) ctx.box('metal', x - 6 + i * 1.2, y, z + 7, 1, 1.2, 0.8, { color: '#3a4a3a' });
  ctx.box('glowCyan', x - 4.2, y + 1.21, z + 7, 4.6, 0.04, 0.3, {}, false);
  shack(ctx, x + 6, y, z - 6, 4, 4, '#4a4a48', 'w', '#5a5a58');
};

/** Greenhouse on a Kelpskogen roof – a hermit's attempt at growing things that aren't kelp. */
const greenhouse: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const b = tower(ctx, loc, 18, 16, rng);
  const [x, y, z] = [b.x, b.y1, b.z];
  const W = 12,
    D = 9,
    H = 3.2;
  for (let i = -3; i <= 3; i++) {
    ctx.box('metal', x + i * (W / 6), y, z - D / 2, 0.1, H, 0.1, { color: '#c8ccc0' }, false);
    ctx.box('metal', x + i * (W / 6), y, z + D / 2, 0.1, H, 0.1, { color: '#c8ccc0' }, false);
  }
  ctx.geo('prop').prism(x, y + H, z, W, 1.6, D, '#5a7a70');
  // Glass panes – greenish, grimy, some missing
  for (const s of [-1, 1]) ctx.box('prop', x, y + 0.8, z + (s * D) / 2, W, H - 0.8, 0.03, { color: '#4a6a60' }, s < 0);
  ctx.box('prop', x - W / 2, y + 0.8, z, 0.03, H - 0.8, D, { color: '#4a6a60' });
  for (let i = 0; i < 3; i++) planter(ctx, x - 4 + i * 4, y, z - 1.5, 3, 1.2, rng.pick(['#5a9a3a', '#7aa03a', '#4a8a5a']));
  for (let i = 0; i < 3; i++) planter(ctx, x - 4 + i * 4, y, z + 2, 3, 1.2, rng.pick(['#8a6a3a', '#5a9a3a']));
  for (let i = 0; i < 3; i++) ctx.box('glowWarm', x - 4 + i * 4, y + H - 0.3, z + 0.2, 2.4, 0.06, 0.2, { color: '#ffb0ff' }, false);
  ctx.light({ x, y: y + H - 0.5, z, color: '#ff9aff', intensity: 3, distance: 12 });
  ctx.box('metal', x + 7, y, z, 1.4, 2.2, 1.4, { color: '#3a5a6a' }); // water tank
  shack(ctx, x - 7, y, z + 5, 3.6, 3.4, '#5b7a3a', 's');
};

// ================================================================ water & ground level

/** A wrecked boat on the sea floor or in a flooded street. */
const boatWreck: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const [x, , z] = loc.pos;
  const y = groundY(x, z) + 0.1;
  const L = rng.range(13, 20),
    W = rng.range(4, 5.4);
  const ax = rng.chance(0.5);
  // Local (along, across) → world
  const B = (la: number, lc: number, y0: number, l: number, w: number, h: number, key: MatKey, color: string, solid = true) =>
    ax ? ctx.box(key, x + la, y0, z + lc, l, h, w, { color, jitter: 0.12 }, solid) : ctx.box(key, x + lc, y0, z + la, w, h, l, { color, jitter: 0.12 }, solid);
  const hull = rng.pick(['#3a4a5a', '#5a2a22', '#2a4a3a', '#d0d0c8']);
  B(0, 0, y, L * 0.9, W * 0.6, 0.5, 'metal', '#2a2a26');
  const breach = rng.range(-L * 0.2, L * 0.2);
  for (const s of [-1, 1]) {
    if (s > 0) {
      // breached side: two pieces with a gap the player can swim through
      B((-L / 2 + breach - 1.5) / 2, (s * W) / 2, y, L / 2 + breach - 1.5, 0.15, 2.4, 'metal', hull);
      B((L / 2 + breach + 1.5) / 2, (s * W) / 2, y, L / 2 - breach - 1.5, 0.15, 2.4, 'metal', hull);
    } else B(0, (s * W) / 2, y, L, 0.15, 2.4, 'metal', hull);
  }
  B(L / 2 + 1, 0, y, 2, W * 0.55, 2.4, 'metal', hull); // bow
  B(-L / 2, 0, y, 0.15, W, 2.4, 'metal', hull); // transom
  B(-L / 4, 0, y + 2.4, L / 2, W, 0.15, 'metal', '#6a6a60'); // aft deck
  B(-L / 4, 0, y + 2.55, 4, W * 0.7, 2.3, 'metal', '#c8c8c0'); // wheelhouse
  B(-L / 4 + 2.01, 0, y + 3.6, 0.02, W * 0.6, 0.8, 'prop', '#1a2228', false);
  B(L * 0.1, W * 0.4, y + 2.6, L * 0.8, 0.2, 0.2, 'wood', '#5b4330', false); // fallen mast
  for (let i = 0; i < 10; i++) kelp(ctx, x + rng.range(-L, L), z + rng.range(-L, L), y - 0.1, rng);
  ctx.markers.push({ id: `${loc.id}_inside`, x, y: y + 0.6, z });
  entranceDoor(ctx, loc, x, y + 0.5, z, 'hatch');
};

/** A small floating pontoon with a tarp-covered stash, riding the tide. */
const pontoonStash: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  ctx.floaters.push({
    id: loc.id,
    x: loc.pos[0],
    z: loc.pos[2],
    yOffset: 0.3,
    yaw: rng.range(0, Math.PI),
    build: (f) => {
      f.box('wood', 0, 0, 0, 5, 0.25, 4, { color: '#7a6a4a', uvScale: [2, 2], jitter: 0.15 });
      for (const [bx, bz] of [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]] as const) f.geo('metal').cylinder(bx, -0.6, bz, 0.4, 0.4, 0.6, 8, '#2a4a5a');
      f.geo('cloth').prism(0.5, 0.25, 0, 3, 1.4, 2.8, '#3d5a3a', 0, 0.15);
      f.collider(-1, 0.25, -1.4, 2, 1.0, 1.4, 'cloth');
      f.containers.push({ id: `${loc.id}:stash`, loot: 'wreck_stash', x: -1.6, y: 0.25, z: 0.8, yaw: 0, kind: 'chest' });
      f.box('wood', -2.2, 0.25, -1.7, 0.12, 2.2, 0.12, { color: '#5b4330' }, false);
      f.box('cloth', -1.9, 1.8, -1.7, 0.6, 0.4, 0.02, { color: '#d0b040' }, false);
    },
  });
};

/** Subway entrance pavilion in Sänkan – the stairs lead down into the tunnels. */
const subwayEntrance: Prefab = (ctx, loc) => {
  const [x, , z] = loc.pos;
  const y = groundY(x, z);
  // Raised platform the flood barriers left behind
  ctx.box('concrete', x, y, z, 14, 1.0, 16, { color: '#6a6a62', uvScale: [4, 4] });
  const yp = y + 1.0;
  // Pavilion: side walls, back wall with the stairway door, glass roof
  for (const s of [-1, 1]) ctx.box('concrete', x + s * 3.2, yp, z - 1, 0.4, 3.2, 9, { color: '#8a8a80', uvScale: [3, 2] });
  ctx.box('concrete', x, yp, z - 5.5, 6.8, 3.2, 0.4, { color: '#8a8a80' });
  ctx.box('metal', x, yp + 3.2, z - 1, 7.2, 0.2, 9.6, { color: '#3a4a4a' });
  // Stair well down (dark) behind a rusty grille
  ctx.box('prop', x, yp, z - 5.28, 3.2, 2.6, 0.04, { color: '#0a0c0e' }, false);
  for (let i = 0; i < 6; i++) ctx.box('metal', x - 1.4 + i * 0.56, yp, z - 5.24, 0.06, 2.6, 0.06, { color: '#5a3a2a' }, false);
  for (let i = 0; i < 4; i++) ctx.box('concrete', x, yp - 0.25 * (i + 1), z - 4.6 + i * 0.6, 3, 0.25, 0.6, { color: '#5a5a52' }, false);
  // "T" sign on a pole – blue disc
  ctx.box('metal', x + 4.4, yp, z + 4, 0.15, 4.2, 0.15, { color: '#3a3a3a' });
  ctx.geo('glowCyan').cylinder(x + 4.4, yp + 4.2, z + 4, 0.6, 0.6, 0.1, 12, '#6af');
  ctx.light({ x: x + 4.4, y: yp + 4, z: z + 4, color: '#6ab0ff', intensity: 3, distance: 12, flicker: true });
  // Sandbags & a stopped escalator sign
  const rng = rngFor(loc);
  for (let i = 0; i < 10; i++) ctx.box('cloth', x + rng.range(-6, 6), yp, z + rng.range(4, 7.5), 0.9, 0.35, 0.5, { color: '#7a6a4a', rotY: rng.range(0, 3) }, false);
  ctx.markers.push({ id: `${loc.id}_door`, x, y: yp, z: z - 4.8 });
  entranceDoor(ctx, loc, x, yp, z - 4.6);
};

/** Elevated metro viaduct with a derailed train; stairs from the water at the east end. */
const metroViaduct: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const [x, top, z] = loc.pos;
  const g = groundY(x, z);
  const L = 80;
  const W = 7;
  // Deck in two pieces with a collapsed gap
  const gap = 8;
  for (const [a, b] of [[-L / 2, -gap / 2 - 4], [gap / 2 - 4, L / 2]] as const) {
    for (let s = a; s < b; s += 10) {
      const len = Math.min(10, b - s);
      ctx.box('concrete', x + s + len / 2, top - 1.2, z, len, 1.2, W, { color: '#7a7a72', uvScale: [4, 2] });
      ctx.box('metal', x + s + len / 2, top, z - W / 2 + 0.1, len, 1.0, 0.1, { color: '#4a4a44' }, false);
      ctx.box('metal', x + s + len / 2, top, z + W / 2 - 0.1, len, 1.0, 0.1, { color: '#4a4a44' }, false);
      for (const r of [-1.2, 1.2]) ctx.box('metal', x + s + len / 2, top, z + r, len, 0.15, 0.12, { color: '#6a5a4a' }, false);
    }
  }
  for (let px = -L / 2 + 4; px <= L / 2; px += 12) if (Math.abs(px + 4) > 5) ctx.box('concrete', x + px, g, z, 1.6, top - 1.2 - g, 1.6, { color: '#6a6a62' });
  // Train cars on the deck, one fallen into the gap
  ctx.box('metal', x - 22, top, z - 1.2, 14, 3.2, 3, { color: '#b8b8b0', jitter: 0.08 });
  ctx.box('prop', x - 22, top + 1.4, z + 0.31, 13, 0.9, 0.02, { color: '#1a2228' }, false);
  ctx.box('metal', x + 14, top, z - 1.2, 14, 3.2, 3, { color: '#b8b8b0', jitter: 0.08 });
  ctx.box('prop', x + 14, top + 1.4, z + 0.31, 13, 0.9, 0.02, { color: '#1a2228' }, false);
  ctx.box('metal', x - 4, g, z + 1, 3, 3.2, 14, { color: '#a8a8a0', rotY: 0.35, jitter: 0.12 }, true);
  // Stairs from the water up to the east end
  const steps = Math.ceil((top - g) / 0.4);
  for (let k = 0; k < steps; k++) ctx.box('concrete', x + L / 2 + 1.4 + (steps - k) * 0.65, g, z + W / 2 + 1.2, 0.65, (k + 1) * 0.4, 2.2, { color: '#6a6a62' });
  ctx.box('concrete', x + L / 2 + 0.7, g, z + W / 2 + 1.2, 1.4, top - g, 2.2, { color: '#6a6a62' });
  crates(ctx, x + 26, top, z + 1.5, 4, rng, 2);
  fire(ctx, x + 30, top, z - 1.5);
};

/** Sänkan's tide pump house: squat brick, a tide gauge and a sluice gate. */
const pumpStation: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const [x, , z] = loc.pos;
  const g = groundY(x, z) - 0.3;
  const b = prefabBuilding(x, z, 20, 14, g + 9, 1, [0.62, 0.42, 0.34], hashString(loc.id) & 0xffff, g);
  buildBuilding(ctx, { ...b, fireEscape: 2 }, false);
  const y = g + 9;
  // Pipes into the water
  for (let i = 0; i < 3; i++) {
    ctx.cyl('metal', x - 6 + i * 3, g, z + 8, 0.7, 0.7, 6, 10, '#4a5a5a');
    ctx.box('metal', x - 6 + i * 3, g + 5.3, z + 7.5, 1.2, 1.2, 1.2, { color: '#5a6a6a' });
  }
  // Tide gauge pole with marks
  ctx.box('metal', x + 11, g, z + 4, 0.3, 8, 0.3, { color: '#d8d0b8' });
  for (let k = 0; k < 8; k++) ctx.box(k % 2 ? 'glowRed' : 'prop', x + 11.16, g + k, z + 4, 0.02, 0.15, 0.32, { color: '#ffffff' }, false);
  // Sluice gate
  ctx.box('metal', x - 11, g, z, 0.5, 6, 6, { color: '#5a3a2a', jitter: 0.1 });
  ctx.box('metal', x - 11.3, g + 6, z, 1.2, 0.8, 7, { color: '#3a3a3a' });
  // Roof: vents and a skylight
  for (let i = 0; i < 3; i++) ctx.cyl('metal', x - 5 + i * 5, y, z - 3, 0.6, 0.5, 1.6, 8, '#6a6a60');
  ctx.box('prop', x, y, z + 3, 6, 0.2, 3, { color: '#2a3a44' }, false);
  crates(ctx, x + 5, y, z + 4, 3, rng, 1.5);
  ctx.box('metal', x + 4, g + 0.3, z + 7.03, 1.8, 2.4, 0.06, { color: '#4a4440' }, false);
  entranceDoor(ctx, loc, x + 4, g + 0.3, z + 7.4);
};

/** Container yard on a quay: stacks, a gantry crane, bollards. */
const containerYard: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const [x, , z] = loc.pos;
  const g = groundY(x, z);
  const top = 2.8;
  ctx.box('concrete', x, g, z, 40, top - g, 40, { color: '#6a6a60', uvScale: [8, 8] });
  for (let i = 0; i < 9; i++) {
    const cx = x - 14 + (i % 3) * 10 + rng.range(-1, 1),
      cz = z - 12 + Math.floor(i / 3) * 10 + rng.range(-1, 1);
    if (i === 4) continue; // open yard in the middle
    containerStack(ctx, cx, top, cz, rng.int(1, 4), rng, rng.chance(0.6));
  }
  // Gantry crane straddling the stacks
  const H = 18;
  for (const [lx, lz] of [[-17, -16], [-17, 16], [17, -16], [17, 16]] as const) ctx.box('metal', x + lx, top, z + lz, 1, H, 1, { color: '#c8902a' });
  ctx.box('metal', x, top + H, z - 16, 35, 1.4, 1.2, { color: '#c8902a' });
  ctx.box('metal', x, top + H, z + 16, 35, 1.4, 1.2, { color: '#c8902a' });
  ctx.box('metal', x + 4, top + H - 1.6, z, 4, 1.6, 33, { color: '#b07a22' }, false);
  for (let i = 0; i < 6; i++) ctx.cyl('metal', x - 18 + i * 7, top, z + 19.5, 0.35, 0.3, 0.7, 8, '#2a2a28');
  fire(ctx, x, top, z);
  shack(ctx, x + 2, top, z - 3, 4, 3.6, '#6a3a22', 'n', '#5a4a3a');
  ctx.markers.push({ id: `${loc.id}_center`, x, y: top, z });
};

/** Rostbukten's capsized container ship: keel up, rudder in the sky, spilled cargo. */
const containerShip: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const [x, keel, z] = loc.pos;
  const L = 120,
    W = 24;
  const g = groundY(x, z);
  // Hull in 10 m segments so each lands in one chunk. Bottom paint (now on top) is red.
  for (let s = -L / 2; s < L / 2; s += 10) {
    const taper = s > L / 2 - 20 ? 1 - (s - (L / 2 - 20)) / 26 : 1;
    const w = W * taper;
    ctx.box('concrete', x + s + 5, g, z, 10, keel - 2.2 - g, w, { color: '#2a3440', uvScale: [3, 3] }, true, 'metal');
    ctx.box('concrete', x + s + 5, keel - 2.2, z, 10, 2.2, w * 0.98, { color: '#7a2a22', uvScale: [3, 1] }, true, 'metal');
    // Waterline stripe and rust streaks
    ctx.box('metal', x + s + 5, keel - 4.6, z - w / 2 - 0.02, 10, 0.4, 0.04, { color: '#d8d0c0' }, false);
    ctx.box('metal', x + s + 5, keel - 4.6, z + w / 2 + 0.02, 10, 0.4, 0.04, { color: '#d8d0c0' }, false);
  }
  // Keel ridge and bilge keels
  for (let s = -L / 2 + 5; s < L / 2 - 10; s += 10) ctx.box('metal', x + s, keel, z, 10, 0.5, 1.2, { color: '#5a2420' });
  // Rudder + propeller sticking up at the stern
  ctx.box('metal', x - L / 2 - 1, keel - 4, z, 2, 10, 0.8, { color: '#6a2a22' });
  ctx.cyl('metal', x - L / 2 + 4, keel, z, 0.6, 0.6, 3.2, 8, '#8a7a4a');
  for (let k = 0; k < 4; k++) ctx.box('metal', x - L / 2 + 4, keel + 3.2, z, 0.3, 0.6, 4.2, { color: '#a08a4a', rotY: (k * Math.PI) / 4 }, false);
  // Breach in the side (entrance into the hull later)
  ctx.box('prop', x + 10, -1.8, z + W / 2 + 0.05, 6, 3.4, 0.04, { color: '#050608' }, false);
  ctx.markers.push({ id: `${loc.id}_breach`, x: x + 10, y: -1.5, z: z + W / 2 + 1 });
  entranceDoor(ctx, loc, x + 10, -1.6, z + W / 2 + 0.6);
  // Stair of spilled containers up the side from the water
  for (let k = 0; k < 5; k++) {
    const sx = x - 24 + k * 6.2,
      sz = z + W / 2 + 1.4;
    const stepTop = 1.0 + k * 1.3;
    const gy = groundY(sx, sz);
    ctx.box('metal', sx, gy, sz, 6, stepTop - gy, 2.5, { color: rng.pick(CONTAINER_COLS), jitter: 0.08 });
  }
  // Spilled containers floating / grounded around the wreck
  for (let i = 0; i < 26; i++) {
    const a = rng.range(0, Math.PI * 2),
      d = rng.range(W * 0.8, 60);
    const cx = x + Math.cos(a) * d * 1.4,
      cz = z + Math.sin(a) * d * 0.7;
    const gy = groundY(cx, cz);
    ctx.box('metal', cx, Math.max(gy, rng.range(-2.4, -1.2)), cz, 6, 2.6, 2.5, { color: rng.pick(CONTAINER_COLS), rotY: rng.range(0, Math.PI), jitter: 0.1 });
  }
  // Raider shacks on the keel
  shack(ctx, x + 20, keel, z - 6, 5, 4, '#6a3a22', 's', '#5a4a3a');
  shack(ctx, x - 30, keel, z + 6, 4, 4, '#7b4a2e', 'n', '#4a3a30');
  fire(ctx, x - 5, keel, z + 4);
  flag(ctx, x + 40, keel, z + 3, 6, '#8a2a1a', '#d0c0a0');
};

/**
 * Vera Sund's tanker: an upright, anchored oil tanker in open water. Deck at
 * loc.pos[1], bridge house aft with a forest of antennas, a gangway down to a
 * floating landing on the starboard side.
 */
const tanker: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const [x, deck, z] = loc.pos;
  const L = 96,
    W = 18;
  const g = groundY(x, z);
  for (let s = -L / 2; s < L / 2; s += 8) {
    const taper = s >= L / 2 - 16 ? Math.max(0.3, 1 - (s - (L / 2 - 16)) / 18) : 1;
    const w = W * taper;
    // Hull below the waterline (dark), the rusty black topsides, and the deck plate.
    ctx.box('concrete', x + s + 4, g, z, 8, -1.5 - g, w, { color: '#3a2420', uvScale: [3, 3] }, true, 'metal');
    ctx.box('metal', x + s + 4, -1.5, z, 8, deck + 1.2, w, { color: rng.pick(['#2a2a2c', '#302a28', '#2c2826']), jitter: 0.05 }, true, 'metal');
    ctx.box('metal', x + s + 4, deck - 0.3, z, 8, 0.3, w, { color: '#5a3a2a', uvScale: [2, 2] }, true, 'metal');
    // Waterline stripe and a rail along both sides.
    for (const sd of [-1, 1]) {
      ctx.box('metal', x + s + 4, -0.2, z + sd * (w / 2 + 0.02), 8, 0.5, 0.04, { color: '#8a2a22' }, false);
      ctx.box('metal', x + s + 4, deck + 0.95, z + sd * (w / 2 - 0.15), 8, 0.08, 0.08, { color: '#8a8070' }, false);
      for (let k = 0; k < 8; k += 2) ctx.box('metal', x + s + k + 0.5, deck, z + sd * (w / 2 - 0.15), 0.08, 1, 0.08, { color: '#8a8070' }, false);
    }
  }
  // Pipe runs and tank hatches down the middle of the deck.
  for (let s = -L / 2 + 22; s < L / 2 - 14; s += 8) {
    ctx.box('metal', x + s + 4, deck, z - 2.2, 8, 0.45, 0.45, { color: '#6a6a50' }, false);
    ctx.box('metal', x + s + 4, deck, z - 1.4, 8, 0.3, 0.3, { color: '#7a5a30' }, false);
    ctx.cyl('metal', x + s + 4, deck, z + 3.5, 1.1, 1.1, 0.6, 10, '#6a4a30', true);
  }
  // Bow: anchor chain into the water.
  ctx.box('metal', x + L / 2 - 6, -1.6, z + 2.5, 0.4, deck + 1.6, 0.4, { color: '#4a3a30', rotY: 0.2 }, false);
  // Bridge house aft: three decks of cabins with lit windows.
  const bx = x - L / 2 + 10;
  const levels = [
    { w: 14, d: 16, h: 3 },
    { w: 12, d: 14, h: 3 },
    { w: 9, d: 18, h: 2.8 },
  ];
  let y = deck;
  for (const [i, lv] of levels.entries()) {
    ctx.box('metal', bx, y, z, lv.w, lv.h, lv.d, { color: i === 2 ? '#d8d2c4' : '#cac2b0', uvScale: [2, 1] }, true, 'metal');
    for (const sd of [-1, 1]) for (let k = -lv.d / 2 + 2; k < lv.d / 2 - 1; k += 2.6) ctx.box(rng.chance(0.6) ? 'glowWarm' : 'prop', bx + sd * (lv.w / 2 + 0.03), y + 1.1, z + k, 0.04, 1, 1.4, { color: '#ffd9a0' }, false);
    y += lv.h;
  }
  // Funnel and antennas: Vera listens to everyone.
  ctx.box('metal', bx - 3, y, z, 3, 4, 3, { color: '#2a3a4a' });
  ctx.box('metal', bx - 3, y + 2.6, z - 1.52, 3, 0.8, 0.04, { color: '#d0c040' }, false);
  for (let k = 0; k < 5; k++) ctx.box('metal', bx + 1 + k * 0.6, y, z - 6 + k * 3, 0.12, rng.range(4, 9), 0.12, { color: '#9a9a9a' }, false);
  ctx.cyl('metal', bx + 2, y + 2, z + 5, 1.4, 0.2, 0.5, 10, '#c0c0c0', false);
  ctx.cyl('metal', bx + 2, y + 2.8, z - 5, 1.0, 0.15, 0.4, 10, '#c0c0c0', false);
  if (ctx.inClip(bx, z)) ctx.light({ x: bx + 8, y: deck + 2, z, color: '#ffd9a0', intensity: 6, distance: 26 });
  // Stairs up the bridge front.
  for (let k = 0; k < 7; k++) ctx.box('metal', bx + 7.6 + (6 - k) * 0.5, deck + k * 0.42, z + 5.5, 0.5, 0.42, 1.6, { color: '#6a6a60' });
  // Vera's market stall on deck: an awning, crates, a lantern.
  ctx.box('wood', x - 4, deck, z - 6.5, 3, 1, 1.2, { color: '#6a5030' });
  ctx.box('cloth', x - 4, deck + 2.4, z - 6, 4, 0.08, 3, { color: '#3a5a6a' }, false);
  for (const sx of [-6, -2]) ctx.box('wood', x + sx, deck, z - 7.4, 0.12, 2.4, 0.12, { color: '#4a3a2a' }, false);
  if (ctx.inClip(x, z)) ctx.light({ x: x - 4, y: deck + 2, z: z - 6, color: '#ffc880', intensity: 4, distance: 14 });
  // Gangway: a floating landing and a stair down the starboard side.
  const gz = z + W / 2;
  ctx.box('wood', x + 12, -0.6, gz + 3, 10, 0.6, 4, { color: '#6a5a40' });
  if (ctx.inClip(x + 12, gz + 3)) ctx.markers.push({ id: `${loc.id}_landing`, x: x + 12, y: 0.2, z: gz + 3 });
  const steps = Math.ceil((deck + 0.2) / 0.4);
  for (let k = 0; k < steps; k++) ctx.box('metal', x + 7 - k * 0.55, -0.2 + k * 0.4, gz + 0.9, 0.6, 0.4, 1.6, { color: '#5a5a50' });
};

/** Lighthouse on a rock islet; still lit by someone, every night. */
const lighthouse: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const [x, , z] = loc.pos;
  const g = groundY(x, z);
  const top = 3.2;
  ctx.cyl('ground', x, g, z, 11, 8, top - g, 10, '#5a5a50');
  ctx.cyl('ground', x + 7, g, z + 5, 5, 3, top - 0.6 - g, 7, '#4f4f46');
  const H = 24;
  for (let k = 0; k < 6; k++) ctx.cyl('concrete', x, top + (k * H) / 6, z, 2.4 - k * 0.12, 2.4 - (k + 1) * 0.12, H / 6, 14, k % 2 ? '#b0302a' : '#e8e4dc', true);
  ctx.cyl('metal', x, top + H, z, 2.8, 2.8, 0.25, 14, '#3a3a3a', false);
  ctx.geo('glowWarm').cylinder(x, top + H + 0.25, z, 1.1, 1.1, 1.6, 10, '#fff');
  ctx.geo('metal').cylinder(x, top + H + 1.85, z, 1.4, 0.2, 1.0, 10, '#3a3a3a');
  ctx.light({ x, y: top + H + 1, z, color: '#ffe0a0', intensity: 12, distance: 60 });
  // Keeper's hut and a jetty
  ctx.box('wood', x - 6, top, z - 3, 4, 2.6, 3.4, { color: '#8a6a4a' });
  ctx.prism('wood', x - 6, top + 2.6, z - 3, 4.4, 1.2, 3.8, '#5a3a2a');
  ctx.box('wood', x, top - 0.3, z + 11, 2.2, 0.3, 8, { color: '#7a5a3a' });
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) ctx.box('wood', x + s * 1, g, z + 8 + k * 3, 0.25, top - 0.3 - g, 0.25, { color: '#4a3a2a' }, false);
  // Steps up from the water onto the islet
  for (let k = 0; k < 6; k++) ctx.box('concrete', x - 1, top - 2.4 + k * 0.4, z + 15 - k * 0.6, 2, 0.4, 0.7, { color: '#6a6a62' });
  crates(ctx, x - 6, top, z + 1, 2, rng, 1.5);
};

/** Deep-sea lab dome on the floor of Djupet, with an airlock tube and a surface buoy. */
const labDome: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const [x, , z] = loc.pos;
  const g = groundY(x, z);
  const R = rng.range(11, 14);
  // Dome as stacked frustums
  const tiers = 6;
  let y = g;
  for (let k = 0; k < tiers; k++) {
    const a0 = (k / tiers) * (Math.PI / 2),
      a1 = ((k + 1) / tiers) * (Math.PI / 2);
    const h = R * (Math.sin(a1) - Math.sin(a0));
    ctx.cyl(k === 1 ? 'glowCyan' : 'metal', x, y, z, R * Math.cos(a0), R * Math.cos(a1) + 0.01, h, 20, k === 1 ? '#bff' : '#c8d0d4', true, 'metal');
    y += h;
  }
  ctx.cyl('metal', x, g, z, R + 0.6, R + 0.6, 1.0, 20, '#5a6268');
  // Airlock tube
  ctx.box('metal', x, g, z + R + 3, 3.2, 3.2, 7, { color: '#9aa4aa' });
  ctx.box('glowCyan', x, g + 2.6, z + R + 6.52, 1.4, 0.2, 0.04, {}, false);
  ctx.box('metal', x, g, z + R + 6.53, 2, 2.4, 0.05, { color: '#4a5258' }, false);
  // Struts, pipes, a riser cable to the surface
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    ctx.box('metal', x + Math.cos(a) * (R + 2), g, z + Math.sin(a) * (R + 2), 1, 2.2, 1, { color: '#4a5258' });
  }
  for (let i = 0; i < 3; i++) ctx.box('metal', x - R - 4 - i * 0.8, g, z - 4 + i * 4, 0.6, 0.6, 8, { color: '#6a5a3a' }, false);
  ctx.box('metal', x + R * 0.4, g + R * 0.9, z - R * 0.3, 0.08, -g - R * 0.9, 0.08, { color: '#2a2a2a' }, false);
  ctx.light({ x, y: g + R + 2, z, color: '#4af0ff', intensity: 6, distance: 30 });
  ctx.light({ x, y: g + 3, z: z + R + 7, color: '#4af0ff', intensity: 3, distance: 12, flicker: true });
  for (let i = 0; i < 18; i++) kelp(ctx, x + rng.range(-R * 2, R * 2), z + rng.range(-R * 2, R * 2), g, rng);
  entranceDoor(ctx, loc, x, g, z + R + 6.9);
};

/** Floating research/salvage rig standing on legs in deep water. */
const seaPlatform: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const [x, deck, z] = loc.pos;
  const g = groundY(x, z);
  const corp = loc.zone === 'arken';
  const W = 24,
    D = 18;
  for (const [lx, lz] of [[-9, -6], [9, -6], [-9, 6], [9, 6]] as const) ctx.cyl('metal', x + lx, g, z + lz, 1.2, 1.0, deck - 1 - g, 10, corp ? '#c8ccd0' : '#7a6a4a');
  ctx.box('concrete', x, deck - 1, z, W, 1, D, { color: corp ? '#d8dcdc' : '#5a5a52', uvScale: [6, 4] }, true, 'metal');
  // Stairs from the water up one leg
  for (let k = 0; k < Math.ceil((deck - 0.4) / 0.4); k++) ctx.box('metal', x - W / 2 - 1.2, -0.4 + k * 0.4, z + D / 2 - 1 - k * 0.6, 2, 0.15, 0.6, { color: '#5a5a52' });
  ctx.box('metal', x - W / 2 - 1.2, deck - 0.15, z + D / 2 - 1 - Math.ceil((deck - 0.4) / 0.4) * 0.6, 2, 0.15, 2, { color: '#5a5a52' });
  // Railings
  for (const s of [-1, 1]) ctx.box('metal', x, deck, z + (s * D) / 2, W, 1.0, 0.08, { color: '#9a9a90' }, false);
  if (corp) {
    // Konsortiet checkpoint: gatehouse, scanner arch, floodlights
    ctx.box('metal', x + 6, deck, z - 4, 5, 3, 4, { color: KONSORTIET_WHITE });
    ctx.box('glowCyan', x + 6, deck + 2.6, z - 1.99, 4.6, 0.1, 0.02, {}, false);
    for (const s of [-1, 1]) ctx.box('metal', x - 4, deck, z + s * 2, 0.4, 3.4, 0.4, { color: KONSORTIET_WHITE });
    ctx.box('glowCyan', x - 4, deck + 3.4, z, 0.4, 0.3, 4.4, {}, false);
    for (let i = 0; i < 3; i++) konsortietCrate(ctx, x - 9, deck, z - 6 + i * 1.4);
    ctx.box('metal', x + 6, deck, z - 1.97, 1.4, 2.3, 0.04, { color: '#8a9298' }, false);
    entranceDoor(ctx, loc, x + 6, deck, z - 1.6);
    ctx.light({ x: x - 4, y: deck + 3, z, color: '#9fe8ff', intensity: 5, distance: 20 });
  } else {
    // Derrick, crane, sheds
    const H = 16;
    for (const [lx, lz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]] as const) ctx.box('metal', x + 5 + lx * (1 - 0.0), deck, z + lz, 0.2, H, 0.2, { color: '#9a7a3a' }, false);
    ctx.collider(x + 2.8, deck, z - 2.2, x + 7.2, deck + H, z + 2.2, 'metal');
    ctx.box('metal', x + 5, deck + H, z, 5, 0.6, 5, { color: '#9a7a3a' }, false);
    shack(ctx, x - 6, deck, z - 4, 5, 4, '#6a5a3a', 'e', '#5a4a3a');
    fire(ctx, x - 6, deck, z + 4);
    crates(ctx, x + 8, deck, z + 6, 4, rng, 2);
  }
  ctx.markers.push({ id: `${loc.id}_deck`, x, y: deck, z });
};

/** Navigation buoy – a red blinking warning that nobody heeds. */
const buoy: Prefab = (ctx, loc) => {
  ctx.floaters.push({
    id: loc.id,
    x: loc.pos[0],
    z: loc.pos[2],
    yOffset: 0.1,
    yaw: 0,
    build: (f) => {
      f.geo('metal').cylinder(0, -1.2, 0, 1.2, 1.4, 1.8, 10, '#b0302a');
      f.collider(-1, -1.2, -1, 1, 0.6, 1, 'metal');
      f.geo('metal').cylinder(0, 0.6, 0, 0.5, 0.25, 2.2, 8, '#d8d0c0');
      f.geo('glowRed').cylinder(0, 2.8, 0, 0.25, 0.25, 0.4, 8, '#fff');
    },
  });
};

/** Floating market: rafts lashed together with stalls, lanterns and awnings. */
const floatingMarket: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const awn = ['#b0602a', '#2a6a7a', '#7a2a4a', '#5a7a2a', '#c8a03a'];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    const r = k === 0 ? 0 : 9;
    const col = awn[k % awn.length]!;
    const hasLight = k % 2 === 0;
    ctx.floaters.push({
      id: `${loc.id}:${k}`,
      x: loc.pos[0] + (k === 0 ? 0 : Math.cos(a) * r),
      z: loc.pos[2] + (k === 0 ? 0 : Math.sin(a) * r),
      yOffset: 0.3,
      yaw: rng.range(0, Math.PI),
      build: (f) => {
        f.box('wood', 0, 0, 0, 7, 0.3, 6, { color: '#7a5a3a', uvScale: [2, 2], jitter: 0.15 });
        for (const [bx, bz] of [[-3, -2.5], [3, -2.5], [-3, 2.5], [3, 2.5]] as const) f.geo('metal').cylinder(bx, -0.6, bz, 0.4, 0.4, 0.6, 8, '#2a4a5a');
        f.box('wood', 0, 0.3, -1.6, 3.4, 1.0, 0.8, { color: '#6b4a2e' });
        for (const [px, pz] of [[-1.6, -2.2], [1.6, -2.2], [-1.6, 0], [1.6, 0]] as const) f.box('wood', px, 0.3, pz, 0.12, 2.4, 0.12, { color: '#5b4330' }, false);
        f.geo('cloth').box(0, 2.7, -1.1, 3.6, 0.08, 2.6, { color: col });
        f.geo('prop').box(-0.8, 1.3, -1.6, 0.5, 0.3, 0.4, { color: '#3a6a4a' }).box(0.7, 1.3, -1.6, 0.4, 0.4, 0.35, { color: '#8a3a2a' });
        if (hasLight) f.geo('glowWarm').cylinder(1.6, 2.2, 0, 0.18, 0.18, 0.3, 6, '#fff');
        // Plank to the next raft
        f.box('wood', 0, 0.3, 3.8, 1.2, 0.12, 2.4, { color: '#8a6a44' }, false);
      },
    });
  }
  ctx.light({ x: loc.pos[0], y: 3, z: loc.pos[2], color: '#ffb060', intensity: 5, distance: 26, flicker: true });
  ctx.markers.push({ id: `${loc.id}_center`, x: loc.pos[0], y: 0.6, z: loc.pos[2] });
};

/** Svartvatten's chapel in Kelpskogen: black flags, candles, kelp everywhere. */
const chapel: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const [x, , z] = loc.pos;
  const g = groundY(x, z) - 0.3;
  const H = 8;
  const b = prefabBuilding(x, z, 12, 22, g + H, 1, [0.34, 0.32, 0.3], hashString(loc.id) & 0xffff, g);
  buildBuilding(ctx, { ...b, shape: 'house', fireEscape: -1 }, false);
  // Steeple
  ctx.box('concrete', x, g, z - 13, 4.4, H + 10, 4.4, { color: '#4a4a46' });
  ctx.prism('metal', x, g + H + 10, z - 13, 4.8, 5, 4.8, '#2a2a2a');
  ctx.box('glowWarm', x, g + H + 6, z - 10.78, 1, 1.6, 0.04, { color: '#ff8a4a' }, false);
  // Stairs up the steeple's side to a ledge
  for (let k = 0; k < 18; k++) ctx.box('wood', x + 2.9, g + k * 0.45, z - 15 + k * 0.5, 1.2, 0.45, 0.5, { color: '#4a3a2a' });
  ctx.box('wood', x + 2.9, g + 8.1, z - 6.5, 1.6, 0.3, 1.6, { color: '#4a3a2a' });
  // Black flags and candles on the forecourt, on a raft-like deck at the waterline
  // Forecourt deck on pilings, above even the spring flood
  const dy = loc.pos[1];
  ctx.box('wood', x, dy - 0.3, z + 15, 12, 0.3, 7, { color: '#4a3a2a' });
  for (const [px, pz] of [[-5.6, 12], [5.6, 12], [-5.6, 18], [5.6, 18]] as const) ctx.box('wood', x + px, g, z + pz, 0.3, dy - 0.3 - g, 0.3, { color: '#3a2a20' }, false);
  for (let k = 0; k < 6; k++) ctx.box('wood', x + 7, dy - 0.3 - (k + 1) * 0.4, z + 15 - k * 0.5, 1.6, 0.15, 0.5, { color: '#4a3a2a' }); // steps to the water
  for (let i = 0; i < 4; i++) flag(ctx, x - 5 + i * 3.3, dy, z + 18, 4.5, '#141414', '#2a3a2a');
  for (let i = 0; i < 10; i++) ctx.geo('glowWarm').cylinder(x + rng.range(-5, 5), dy, z + rng.range(12.5, 17), 0.05, 0.05, 0.25, 5, '#fff');
  ctx.light({ x, y: dy + 1, z: z + 15, color: '#ff8a4a', intensity: 4, distance: 14, flicker: true });
  for (let i = 0; i < 24; i++) kelp(ctx, x + rng.range(-16, 16), z + rng.range(-20, 24), g, rng);
  entranceDoor(ctx, loc, x + 3, dy, z + 13.5, 'hatch');
};

/** Mutant nest in a drowned house: kelp mounds, bones, glowing egg sacs. */
const mutantNest: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const [x, , z] = loc.pos;
  const g = groundY(x, z);
  // Two roofless house shells
  for (const [hx, hz] of [[-6, -4], [7, 5]] as const) {
    const w = rng.range(8, 10),
      d = rng.range(7, 9),
      h = rng.range(3.5, 5);
    for (const s of [-1, 1]) {
      ctx.box('facade0', x + hx + (s * w) / 2, g, z + hz, 0.3, h, d, { color: '#8a8478', uvScale: [6, 6] });
      ctx.box('facade0', x + hx, g, z + hz + (s * d) / 2, s < 0 ? w * 0.4 : w, h * rng.range(0.5, 1), 0.3, { color: '#8a8478', uvScale: [6, 6] });
    }
  }
  for (let i = 0; i < 12; i++) ctx.cyl('prop', x + rng.range(-14, 14), g - 0.2, z + rng.range(-14, 14), rng.range(1.2, 2.6), 0.4, rng.range(0.6, 1.6), 7, rng.pick(['#3a4a2a', '#4a4a2e', '#2a3a22']), false);
  for (let i = 0; i < 16; i++) ctx.box('prop', x + rng.range(-10, 10), g + rng.range(0, 0.6), z + rng.range(-10, 10), rng.range(0.6, 1.4), 0.12, 0.12, { color: '#d8d0b8', rotY: rng.range(0, 3) }, false);
  for (let i = 0; i < 9; i++) ctx.geo('glowCyan').cylinder(x + rng.range(-8, 8), g + 0.2, z + rng.range(-8, 8), 0.35, 0.25, 0.7, 6, '#8f8');
  ctx.light({ x, y: g + 1.5, z, color: '#6aff9a', intensity: 4, distance: 16 });
  for (let i = 0; i < 30; i++) kelp(ctx, x + rng.range(-18, 18), z + rng.range(-18, 18), g, rng);
  entranceDoor(ctx, loc, x - 6, g, z - 4, 'hatch');
};

/** Crashed airship in Stormranden: a torn envelope over the ruins, ribs showing. */
const crashedAirship: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const [x, , z] = loc.pos;
  const g = groundY(x, z);
  const L = 56,
    R = 7;
  const n = 14;
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n;
    const lx = -L / 2 + t * L;
    const prof = Math.sqrt(Math.max(0.05, 1 - (2 * t - 1) ** 2));
    const h = R * 2 * prof,
      w = R * 2 * prof;
    const y0 = g + 0.2 + (1 - prof) * R * 0.6 + t * 3; // nose higher, tail in the water
    if (k === 6 || k === 7) {
      // Torn section: only ribs and a few cloth strips
      for (const s of [-1, 1]) ctx.box('metal', x + lx, y0, z + (s * w) / 2, 0.3, h, 0.3, { color: '#6a6a66' });
      ctx.box('metal', x + lx, y0 + h, z, 0.3, 0.3, w, { color: '#6a6a66' }, false);
      ctx.box('cloth', x + lx, y0 + h * 0.5, z + w / 2, L / n, h * 0.4, 0.05, { color: '#8a8a7a' }, false);
      continue;
    }
    ctx.box('cloth', x + lx, y0, z, L / n + 0.05, h, w, { color: rng.pick(['#9a9a8a', '#8a8a7a', '#a8a090']) }, true, 'cloth');
  }
  // Gondola
  ctx.box('metal', x + 6, g, z + R + 3, 12, 3, 4, { color: '#4a4a44', jitter: 0.1 });
  ctx.box('prop', x + 6, g + 1.6, z + R + 5.01, 11, 0.9, 0.02, { color: '#1a2228' }, false);
  // Fins
  ctx.box('cloth', x - L / 2 + 2, g, z, 5, 6, 0.3, { color: '#7a2a22' });
  ctx.box('cloth', x - L / 2 + 2, g + 2, z, 5, 0.3, 9, { color: '#7a2a22' }, false);
  crates(ctx, x + 10, g, z + R + 7, 4, rng, 3);
  fire(ctx, x + 2, g, z + R + 8);
  ctx.box('metal', x + 6, g + 0.2, z + R + 5.03, 1.2, 2.2, 0.04, { color: '#3a3a34' }, false);
  entranceDoor(ctx, loc, x + 6, g + 0.2, z + R + 5.4);
};

/** Arken: the sealed arcology. Stepped, faceted tiers with glowing seams and one shut gate. */
const arcology: Prefab = (ctx, loc) => {
  const [x, , z] = loc.pos;
  const g = groundY(x, z);
  const tiers = [
    { r: 80, top: 30 },
    { r: 60, top: 72 },
    { r: 40, top: 118 },
    { r: 20, top: 168 },
  ];
  let base = g;
  const N = 32;
  for (const [ti, t] of tiers.entries()) {
    const h = t.top - base;
    const side = 2 * t.r * Math.tan(Math.PI / N) + 0.2;
    for (let k = 0; k < N; k++) {
      const a = ((k + 0.5) / N) * Math.PI * 2;
      const fx = x + Math.cos(a) * t.r,
        fz = z + Math.sin(a) * t.r;
      const gate = ti === 0 && k === Math.round(N / 4 - 0.5); // facing +z, towards Kransjön
      ctx.box('concrete', fx, base, fz, 1.2, h, side, { color: k % 2 ? '#d8dde0' : '#cdd3d6', rotY: -a }, false);
      // Glowing seams every 12 m
      for (let sy = base + 6; sy < t.top - 2; sy += 12) ctx.box('glowCyan', x + Math.cos(a) * (t.r + 0.62), sy, z + Math.sin(a) * (t.r + 0.62), 0.05, 0.3, side, { color: '#bff', rotY: -a }, false);
      if (gate) {
        ctx.box('metal', x + Math.cos(a) * (t.r + 0.7), g, z + Math.sin(a) * (t.r + 0.7), 0.4, 22, 16, { color: '#8a9298', rotY: -a }, false);
        ctx.box('glowCyan', x + Math.cos(a) * (t.r + 0.95), g + 11, z + Math.sin(a) * (t.r + 0.95), 0.05, 22, 0.4, { color: '#fff', rotY: -a }, false);
        ctx.markers.push({ id: `${loc.id}_gate`, x: x + Math.cos(a) * (t.r + 3), y: 0.5, z: z + Math.sin(a) * (t.r + 3) });
      }
    }
    // Roof as a grid of slabs + colliders as strips (clipped per chunk)
    const step = 10;
    for (let sx = -t.r; sx < t.r; sx += step) {
      const cx = sx + step / 2;
      const half = Math.sqrt(Math.max(0, t.r * t.r - Math.max(Math.abs(sx), Math.abs(sx + step)) ** 2));
      for (let sz = -half; sz < half; sz += step) {
        const dz = Math.min(step, half - sz);
        ctx.box('concrete', x + cx, t.top - 0.5, z + sz + dz / 2, step, 0.5, dz, { color: '#b8c0c4' }, false);
        ctx.collider(x + sx, base, z + sz, x + sx + step, t.top, z + sz + dz);
      }
    }
    base = t.top;
  }
  // Spire and beacon
  ctx.cyl('metal', x, base, z, 4, 0.5, 40, 10, '#e8ecef');
  ctx.light({ x, y: base + 40, z, color: '#9fe8ff', intensity: 8, distance: 120 });
  ctx.geo('glowCyan').cylinder(x, base + 40, z, 0.8, 0.8, 1.2, 8, '#fff');
};

// ================================================================ settlements (phase 5)
// Contract: docs/SETTLEMENTS.md. Every settlement prefab has a flat, solid
// deck at loc.pos[1] centred on loc.pos (the build area in data/settlements.ts)
// and a workshop bench that opens build mode once the settlement is claimed.
// They all have a `span`, so they draw through ctx.box/cyl/prism/collider only.

/** Workshop bench: a table with a vice and a toolbox, plus the interactable that opens build mode. */
function workshop(ctx: ChunkCtx, sid: string, x: number, y: number, z: number, alongX = true): void {
  const w = alongX ? 2.4 : 1.0,
    d = alongX ? 1.0 : 2.4;
  ctx.box('wood', x, y, z, w, 0.95, d, { color: '#6b4a2e', jitter: 0.15 });
  ctx.box('metal', x, y + 0.95, z, w, 0.05, d, { color: '#4a4a44' }, false);
  ctx.box('prop', x - (alongX ? 0.6 : 0), y + 1.0, z - (alongX ? 0 : 0.6), 0.4, 0.2, 0.3, { color: '#b03a2a' }, false);
  ctx.box('metal', x + (alongX ? 0.7 : 0), y + 1.0, z + (alongX ? 0 : 0.7), 0.14, 0.3, 0.14, { color: '#8a8a80' }, false);
  if (ctx.inClip(x, z)) ctx.interactables.push({ id: `${sid}_workbench`, kind: 'workshop', x, y: y + 0.9, z, data: { settlement: sid } });
}

/** A two-stop lift (waterline ↔ deck); the Game rides between the stops. */
function lift(ctx: ChunkCtx, loc: LocationDef, base: [number, number, number], top: [number, number, number]): void {
  const stops = [
    { x: base[0], y: base[1], z: base[2], kind: 'base' as const },
    { x: top[0], y: top[1], z: top[2], kind: 'roof' as const },
  ];
  stops.forEach((st, n) => {
    if (ctx.inClip(st.x, st.z)) ctx.interactables.push({ id: `elev:${loc.id}:${n}`, kind: 'elevator', x: st.x, y: st.y + 1.2, z: st.z, data: { stops, index: n } });
  });
}

/** Straight flight of steps from (x0, yLow) rising along `dir` (±1 on X) to yHigh; returns the top step's x. */
function stepsX(ctx: ChunkCtx, x0: number, z: number, yLow: number, yHigh: number, dir: number, key: MatKey, color: string, width = 1.6): number {
  const n = Math.max(1, Math.ceil((yHigh - yLow) / 0.4));
  const rise = (yHigh - yLow) / n;
  let sx = x0;
  for (let k = 0; k < n; k++) {
    sx = x0 + dir * k * 0.55;
    ctx.box(key, sx, yLow + k * rise, z, 0.6, rise, width, { color, jitter: 0.1 });
  }
  return sx;
}

/**
 * Pontonen: a steel work pontoon (24 × 24 m) that ran aground on a drowned
 * motorway bridge between Kransjön and Sänkan. It no longer floats, so its
 * deck is a fixed build surface. The roadway surfaces at ebb.
 */
const settlementPontoon: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const [x, deck, z] = loc.pos;
  const g = groundY(x, z);
  const T = 8; // deck tile (3 × 3 tiles)
  // The bridge: piers and a roadway whose top is just above the water at ebb.
  for (let s = -56; s < 48; s += 8) {
    if (s === 32) continue; // collapsed span
    ctx.box('concrete', x + s + 4, -2.0, z, 8, 0.8, 11, { color: s % 16 ? '#6e706a' : '#64665f', uvScale: [4, 4], jitter: 0.08 });
    ctx.box('prop', x + s + 4, -1.19, z, 7.6, 0.02, 0.2, { color: '#c8c0a0' }, false); // centre line
  }
  for (let s = -56; s < 48; s += 16) ctx.box('concrete', x + s + 4, g, z, 3, -2.0 - g, 6, { color: '#5a5c56', uvScale: [4, 4] });
  for (const sd of [-1, 1]) for (const s of [-50, -36, 20, 42]) ctx.box('concrete', x + s, -1.2, z + sd * 5.3, 4, 0.5, 0.3, { color: '#7a7c74' });
  // A sign gantry stump: the road went somewhere once.
  ctx.box('metal', x + 44, -1.2, z - 5.6, 0.3, 5.5, 0.3, { color: '#5a6a6a' });
  ctx.box('metal', x + 44, 3.4, z - 3.4, 0.1, 1.6, 4, { color: '#2a5a8a' }, false);
  ctx.box('prop', x + 44.06, 3.9, z - 3.4, 0.02, 0.5, 3, { color: '#d8d8d0' }, false);
  // Hull and deck plate, tile by tile so each chunk gets its share.
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      ctx.box('metal', x + i * T, -1.2, z + j * T, T, deck - 0.3 + 1.2, T, { color: rng.pick(['#3a3430', '#40362e', '#36302c']), jitter: 0.06 }, true, 'metal');
      ctx.box('metal', x + i * T, deck - 0.3, z + j * T, T, 0.3, T, { color: '#6a6258', uvScale: [2, 2], jitter: 0.1 }, true, 'metal');
    }
  // Waterline stripe and rub rail.
  for (const sd of [-1, 1]) {
    ctx.box('metal', x, 0.0, z + sd * 12.02, 24, 0.5, 0.04, { color: '#8a2a22' }, false);
    ctx.box('metal', x + sd * 12.02, 0.0, z, 0.04, 0.5, 24, { color: '#8a2a22' }, false);
    ctx.box('wood', x, deck - 0.6, z + sd * 12.1, 24, 0.3, 0.2, { color: '#4a3a2a' }, false);
    ctx.box('wood', x + sd * 12.1, deck - 0.6, z, 0.2, 0.3, 24, { color: '#4a3a2a' }, false);
  }
  // Edvin's site hut, with the bridge crew's sign.
  shack(ctx, x - 8, deck, z - 8.5, 5, 4, '#c8a030', 's', '#6a6a62');
  ctx.box('prop', x - 8, deck + 2.6, z - 6.47, 3, 0.4, 0.04, { color: '#e0d8b8' }, false);
  crates(ctx, x - 9.5, deck, z - 3.5, 3, rng, 1.2);
  barrel(ctx, x - 4.6, deck, z - 9.8, '#3a5a6a');
  // Mast with a working lamp and Brolaget's pennant.
  ctx.box('metal', x + 10.5, deck, z - 10.5, 0.16, 6.5, 0.16, { color: '#8a8a80' });
  ctx.box('glowWarm', x + 10.5, deck + 6.5, z - 10.5, 0.3, 0.35, 0.3, {}, false);
  ctx.box('cloth', x + 11.2, deck + 5.4, z - 10.5, 1.2, 0.6, 0.02, { color: '#d0a020' }, false);
  ctx.light({ x: x + 10.5, y: deck + 6.2, z: z - 10.5, color: '#ffc070', intensity: 4, distance: 24 });
  ctx.light({ x: x - 8, y: deck + 2, z: z - 5.5, color: '#ffb060', intensity: 2.5, distance: 10, flicker: true });
  workshop(ctx, loc.id, x + 4.5, deck, z - 10.6);
  // Landing on the west side and steps up the hull.
  ctx.box('wood', x - 17.5, -0.1, z + 6, 5, 0.6, 3.6, { color: '#6a5a40', jitter: 0.15 });
  for (const [px, pz] of [[-19.7, 4.4], [-15.3, 4.4], [-19.7, 7.6], [-15.3, 7.6]] as const) ctx.box('wood', x + px, -2.0, z + pz, 0.25, 2.0, 0.25, { color: '#4a3a2a' }, false);
  stepsX(ctx, x - 15.6, z + 6, 0.5, deck, 1, 'metal', '#5a5a50');
  ctx.box('metal', x - 14, 0.5, z + 6.85, 3.6, 0.06, 0.06, { color: '#9a9a90' }, false);
  if (ctx.inClip(x, z)) ctx.markers.push({ id: `${loc.id}_center`, x, y: deck, z });
};

/**
 * Tankfartyget Sigrid: a tanker at anchor west of Rostbukten. The bridge
 * house is aft; the build area is the clear foredeck centred on loc.pos,
 * with three metres of water on either side for floaters.
 */
const settlementTanker: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const [x, deck, z] = loc.pos;
  const g = groundY(x, z);
  const W = 22,
    AFT = -50,
    BOW = 38;
  for (let s = AFT; s < BOW; s += 8) {
    const taper = s >= 22 ? Math.max(0.35, 1 - (s + 8 - 22) / 22) : 1;
    const w = W * taper;
    const cx = x + s + 4;
    ctx.box('concrete', cx, g, z, 8, -1.5 - g, w, { color: '#5a2420', uvScale: [3, 3] }, true, 'metal');
    ctx.box('metal', cx, -1.5, z, 8, deck - 0.3 + 1.5, w, { color: rng.pick(['#26362e', '#2a3a32', '#243028']), jitter: 0.05 }, true, 'metal');
    ctx.box('metal', cx, deck - 0.3, z, 8, 0.3, w, { color: '#6a4a36', uvScale: [2, 2], jitter: 0.08 }, true, 'metal');
    for (const sd of [-1, 1]) {
      ctx.box('metal', cx, -0.2, z + sd * (w / 2 + 0.02), 8, 0.5, 0.04, { color: '#d8d0c0' }, false);
      // Rail (no colliders: the gangway tops out over it).
      ctx.box('metal', cx, deck + 0.95, z + sd * (w / 2 - 0.15), 8, 0.08, 0.08, { color: '#8a8070' }, false);
      for (let k = 0; k < 8; k += 2) ctx.box('metal', x + s + k + 0.5, deck, z + sd * (w / 2 - 0.15), 0.08, 1, 0.08, { color: '#8a8070' }, false);
    }
  }
  // Name boards on the bow.
  for (const sd of [-1, 1]) ctx.box('prop', x + 26, deck - 2.4, z + sd * (W * 0.62 / 2 + 0.05), 6, 1.0, 0.04, { color: '#e0dccc' }, false);
  // Aft of the build area: pipe runs and tank hatches.
  for (let s = -30; s < -16; s += 7) {
    ctx.box('metal', x + s + 3.5, deck, z - 2.2, 7, 0.45, 0.45, { color: '#6a6a50' }, false);
    ctx.box('metal', x + s + 3.5, deck, z - 1.4, 7, 0.3, 0.3, { color: '#7a5a30' }, false);
    ctx.cyl('metal', x + s + 3.5, deck, z + 4, 1.1, 1.1, 0.6, 10, '#6a4a30', true);
  }
  // Bow: anchor winch and the chain down into the water.
  ctx.cyl('metal', x + 30, deck, z - 2, 0.9, 0.9, 1.0, 10, '#4a4a44', true);
  ctx.box('metal', x + 33, -1.6, z - 2.5, 0.4, deck + 1.6, 0.4, { color: '#4a3a30', rotY: 0.2 }, false);
  // Bridge house aft.
  const bx = x - 40;
  const levels = [
    { w: 14, d: 18, h: 3 },
    { w: 11, d: 15, h: 3 },
    { w: 8, d: 20, h: 2.8 },
  ];
  let y = deck;
  for (const [i, lv] of levels.entries()) {
    ctx.box('metal', bx, y, z, lv.w, lv.h, lv.d, { color: i === 2 ? '#dcd6c6' : '#c8bea8', uvScale: [2, 1] }, true, 'metal');
    for (const sd of [-1, 1]) for (let k = -lv.d / 2 + 2; k < lv.d / 2 - 1; k += 2.6) ctx.box(rng.chance(0.4) ? 'glowWarm' : 'prop', bx + sd * (lv.w / 2 + 0.03), y + 1.1, z + k, 0.04, 1, 1.4, { color: '#1a2228' }, false);
    y += lv.h;
  }
  // Funnel in the old line's colours, with a Rostkrok rag still tied to it.
  ctx.box('metal', bx - 3, y, z, 3.2, 4.5, 3.2, { color: '#2a3a32' });
  ctx.box('metal', bx - 3, y + 2.8, z, 3.24, 0.7, 3.24, { color: '#e0dccc' }, false);
  ctx.box('metal', bx - 3, y + 3.0, z, 3.26, 0.25, 3.26, { color: '#a02a22' }, false);
  ctx.box('cloth', bx - 3, y + 4.5, z + 1.7, 0.04, 0.9, 1.2, { color: '#8a2a1a' }, false);
  for (let k = 0; k < 3; k++) ctx.box('metal', bx + 1 + k * 0.8, y, z - 5 + k * 4, 0.12, rng.range(3, 6), 0.12, { color: '#9a9a9a' }, false);
  ctx.light({ x: bx + 8, y: deck + 3, z, color: '#ffd9a0', intensity: 5, distance: 24 });
  // Rostkrok leftovers by the bridge house: sheet barricades and a burn drum.
  sheet(ctx, x - 30, deck, z + 7, 3.2, 1.6, false, rng.pick(RUST));
  sheet(ctx, x - 30, deck, z - 7, 3.2, 1.6, false, rng.pick(RUST));
  fire(ctx, x - 24, deck, z + 7.5);
  workshop(ctx, loc.id, x - 8, deck, z - 9.2);
  ctx.light({ x: x - 8, y: deck + 2.2, z: z - 8, color: '#ffc880', intensity: 3, distance: 12 });
  // Gangway: a landing on the starboard side and a stair up along the hull.
  const gz = z + W / 2;
  ctx.box('wood', x + 27, -0.1, gz + 3, 8, 0.6, 4, { color: '#6a5a40' });
  stepsX(ctx, x + 22.6, gz + 0.9, 0.5, deck, -1, 'metal', '#5a5a50');
  if (ctx.inClip(x, z)) ctx.markers.push({ id: `${loc.id}_center`, x, y: deck, z });
};

/**
 * Gamla vattentornet: a mushroom-shaped water tower in Kelpskogen. The flat
 * top of the tank (radius 13.6 m) is the build area; a parapet runs round the
 * rim and the old service lift runs from a landing at the foot.
 */
const waterTower: Prefab = (ctx, loc) => {
  const rng = rngFor(loc);
  const [x, top, z] = loc.pos;
  const g = groundY(x, z);
  const R = 13.6,
    shaftR = 3.6,
    bowl0 = top - 9,
    wall0 = top - 3.5;
  ctx.cyl('concrete', x, g - 0.3, z, 6, 5.5, 1.4, 14, '#7a7a70', true);
  ctx.cyl('concrete', x, g, z, shaftR, shaftR, bowl0 - g, 16, '#b8b2a4', true);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    ctx.box('concrete', x + Math.cos(a) * (shaftR + 0.15), g, z + Math.sin(a) * (shaftR + 0.15), 0.4, bowl0 - g, 0.4, { color: '#a8a294' }, false);
  }
  for (let k = 0; k < 4; k++) ctx.box('prop', x - shaftR - 0.02, g + 6 + k * 3.2, z, 0.04, 1.2, 0.5, { color: '#1a2228' }, false);
  ctx.cyl('concrete', x, bowl0, z, shaftR, R, wall0 - bowl0, 24, '#aca696', false);
  ctx.cyl('concrete', x, wall0, z, R, R, top - wall0 - 0.25, 28, '#c4bcaa', false);
  ctx.cyl('concrete', x, top - 0.25, z, R + 0.15, R + 0.15, 0.25, 28, '#8a8a80', false);
  // Walkable top: strip colliders that follow the round tank.
  for (let sx = -Math.ceil(R); sx < Math.ceil(R); sx++) {
    const edge = Math.max(Math.abs(sx), Math.abs(sx + 1));
    if (edge >= R) continue;
    const hz = Math.sqrt(R * R - edge * edge);
    ctx.collider(x + sx, wall0, z - hz, x + sx + 1, top, z + hz, 'concrete');
  }
  // Parapet: visual segments, small colliders on a tighter ring.
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2;
    ctx.box('concrete', x + Math.cos(a) * (R - 0.15), top, z + Math.sin(a) * (R - 0.15), 1.85, 0.9, 0.22, { color: '#9a9488', rotY: -a + Math.PI / 2 }, false);
  }
  for (let k = 0; k < 64; k++) {
    const a = (k / 64) * Math.PI * 2;
    const px = x + Math.cos(a) * (R - 0.2),
      pz = z + Math.sin(a) * (R - 0.2);
    ctx.collider(px - 0.35, top, pz - 0.35, px + 0.35, top + 0.9, pz + 0.35, 'concrete');
  }
  // Lift house at the rim and the landing at the foot.
  ctx.box('concrete', x + 11.2, top, z, 2.2, 2.6, 2.6, { color: '#8a8478' });
  ctx.box('metal', x + 10.08, top, z, 0.04, 2.1, 1.2, { color: '#4a5258' }, false);
  ctx.box('glowWarm', x + 10.06, top + 2.25, z, 0.04, 0.15, 0.5, {}, false);
  ctx.light({ x: x + 9.6, y: top + 2.4, z, color: '#ffc070', intensity: 3, distance: 14 });
  const lx = x + shaftR + 2.5;
  ctx.box('concrete', lx, 2.2, z, 5, 0.4, 4, { color: '#7a7c76' });
  for (const [px, pz] of [[-2.2, -1.7], [2.2, -1.7], [-2.2, 1.7], [2.2, 1.7]] as const) ctx.box('metal', lx + px, g, z + pz, 0.25, 2.2 - g, 0.25, { color: '#3a3c3a' }, false);
  ctx.box('metal', x + shaftR + 0.03, 2.6, z, 0.06, 2.3, 1.5, { color: '#4a5258' }, false);
  ctx.box('glowCyan', x + shaftR + 0.06, 5.0, z, 0.04, 0.12, 0.5, {}, false);
  // Steps down to the water on the far side of the landing.
  for (let k = 0; k < 6; k++) ctx.box('concrete', lx + 2.8 + k * 0.55, 2.2 - (k + 1) * 0.4, z, 0.6, 0.4, 2, { color: '#6a6a62' });
  lift(ctx, loc, [lx - 0.5, 2.6, z], [x + 9.4, top, z]);
  // Rusty service ladder up the far side of the shaft (decor), an antenna and a lamp.
  for (const s of [-0.3, 0.3]) ctx.box('metal', x - shaftR - 0.25, g, z + s, 0.06, bowl0 - g, 0.06, { color: '#6a3a22' }, false);
  for (let yy = g + 0.5; yy < bowl0; yy += 1.2) ctx.box('metal', x - shaftR - 0.25, yy, z, 0.06, 0.05, 0.6, { color: '#6a3a22' }, false);
  ctx.box('metal', x - 11.5, top, z + 4, 0.1, 6, 0.1, { color: '#8a8a80' }, false);
  ctx.box('glowRed', x - 11.5, top + 6, z + 4, 0.2, 0.2, 0.2, {}, false);
  workshop(ctx, loc.id, x - 6, top, z - 7);
  ctx.light({ x: x - 6, y: top + 2.2, z: z - 6, color: '#ffb060', intensity: 2.5, distance: 12, flicker: true });
  for (let i = 0; i < 10; i++) {
    const a = rng.range(0, Math.PI * 2),
      r = rng.range(6, 14);
    const kx = x + Math.cos(a) * r,
      kz = z + Math.sin(a) * r;
    if (ctx.inClip(kx, kz)) kelp(ctx, kx, kz, g, rng);
  }
  if (ctx.inClip(x, z)) ctx.markers.push({ id: `${loc.id}_center`, x, y: top, z });
};

/**
 * Observationsdäcket: the tourist deck on top of Glasrevet's tallest glass
 * tower. Decking boards, a glass parapet with coin binoculars, the Konsortiet
 * caretaker's booth and sensor mast in two corners, and a lift from a ledge
 * just above the waterline.
 */
const observationDeck: Prefab = (ctx, loc) => {
  const [x, top, z] = loc.pos;
  const g = groundY(x, z) - 0.3;
  const S = 34,
    h = S / 2;
  // Tower body in quarters (so chunks share it) and the deck.
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      ctx.box('facade2', x + (i * h) / 2, g, z + (j * h) / 2, h, top - 0.3 - g, h, { color: 'rgb(140,165,178)', uvScale: [16, 24], skip: { py: true, ny: true } });
      ctx.box('concrete', x + (i * h) / 2, top - 0.3, z + (j * h) / 2, h, 0.22, h, { color: '#77786f' });
      ctx.box('wood', x + (i * h) / 2, top - 0.08, z + (j * h) / 2, h, 0.08, h, { color: '#8a7458', uvScale: [2, 2], jitter: 0.08 }, true, 'wood');
    }
  // Glass parapet: concrete curb, panes, and full-height colliders.
  for (const sd of [-1, 1])
    for (const half of [-1, 1]) {
      const c = (half * h) / 2;
      ctx.box('concrete', x + c, top, z + sd * (h - 0.15), h, 0.4, 0.3, { color: '#8a8b82' });
      ctx.box('concrete', x + sd * (h - 0.15), top, z + c, 0.3, 0.4, h, { color: '#8a8b82' });
      ctx.box('prop', x + c, top + 0.4, z + sd * (h - 0.15), h, 1.1, 0.04, { color: '#9fc0cc' }, false);
      ctx.box('prop', x + sd * (h - 0.15), top + 0.4, z + c, 0.04, 1.1, h, { color: '#9fc0cc' }, false);
      ctx.collider(x + c - h / 2, top, z + sd * (h - 0.15) - 0.15, x + c + h / 2, top + 1.5, z + sd * (h - 0.15) + 0.15, 'metal');
      ctx.collider(x + sd * (h - 0.15) - 0.15, top, z + c - h / 2, x + sd * (h - 0.15) + 0.15, top + 1.5, z + c + h / 2, 'metal');
    }
  // Coin binoculars along the rail.
  const bins: [number, number, number][] = [
    [-16.2, -8, Math.PI / 2],
    [-16.2, 8, Math.PI / 2],
    [-8, 16.2, 0],
    [8, 16.2, 0],
    [-8, -16.2, 0],
    [8, -16.2, 0],
    [16.2, 9, Math.PI / 2],
  ];
  for (const [bx, bz, r] of bins) {
    ctx.cyl('metal', x + bx, top, z + bz, 0.12, 0.12, 1.1, 6, '#3a6a7a', true);
    ctx.box('metal', x + bx, top + 1.1, z + bz, 0.5, 0.25, 0.3, { color: '#3a6a7a', rotY: r }, false);
  }
  // The caretaker's booth (Konsortiet white) and the sensor mast.
  ctx.box('metal', x - 15.4, top, z - 15.4, 2.6, 2.5, 2.6, { color: KONSORTIET_WHITE });
  ctx.box('prop', x - 15.4, top + 1.1, z - 14.08, 2.0, 1.0, 0.03, { color: '#2a3a44' }, false);
  ctx.box('glowCyan', x - 15.4, top + 2.3, z - 14.07, 1.6, 0.08, 0.02, {}, false);
  for (const [lx, lz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]] as const) ctx.box('metal', x + 15.4 + lx, top, z - 15.4 + lz, 0.12, 9, 0.12, { color: '#c8ccd0' }, false);
  ctx.collider(x + 14.6, top, z - 16.2, x + 16.2, top + 9, z - 14.6, 'metal');
  ctx.cyl('metal', x + 15.4, top + 9, z - 15.4, 1.1, 0.3, 0.5, 10, '#d8dcdc', false);
  ctx.box('glowRed', x + 15.4, top + 9.5, z - 15.4, 0.3, 0.3, 0.3, {}, false);
  ctx.light({ x: x + 15.4, y: top + 9.8, z: z - 15.4, color: '#ff2020', intensity: 3, distance: 30, flicker: true });
  ctx.light({ x: x - 14, y: top + 2.2, z: z - 14, color: '#9fe8ff', intensity: 2.5, distance: 12 });
  // Lift house on the east rim and the base ledge above high tide.
  ctx.box('concrete', x + 15.4, top, z, 2.4, 2.8, 3, { color: '#6e6f68' });
  ctx.box('metal', x + 14.18, top, z, 0.04, 2.2, 1.4, { color: '#4a5258' }, false);
  ctx.box('prop', x + 14.17, top + 2.3, z, 0.02, 0.35, 2.2, { color: '#e0d8b8' }, false);
  ctx.box('concrete', x + h + 1.5, 2.0, z, 3, 0.4, 4, { color: '#7a7c76' });
  ctx.box('metal', x + h + 1.5, -1.0, z, 0.3, 3, 0.3, { color: '#3a3c3a' }, false);
  ctx.box('metal', x + h + 0.03, 2.4, z, 0.06, 2.4, 1.8, { color: '#4a5258' }, false);
  ctx.box('glowCyan', x + h + 0.06, 4.9, z, 0.07, 0.12, 0.5, {}, false);
  lift(ctx, loc, [x + h + 1.5, 2.4, z], [x + 13.4, top, z]);
  workshop(ctx, loc.id, x - 10, top, z + 12.5);
  ctx.light({ x: x - 10, y: top + 2.2, z: z + 11.5, color: '#ffc880', intensity: 2.5, distance: 12 });
  ctx.light({ x, y: top + 3, z, color: '#ffe0b0', intensity: 2, distance: 26 });
  if (ctx.inClip(x, z)) ctx.markers.push({ id: `${loc.id}_center`, x, y: top, z });
};

export const ZONE_PREFABS: Record<string, Prefab> = withDressing({
  roof_camp: roofCamp,
  sky_garden: skyGarden,
  drone_hub: droneHub,
  helipad_tower: helipadTower,
  storm_relay: stormRelay,
  greenhouse,
  boat_wreck: boatWreck,
  pontoon_stash: pontoonStash,
  subway_entrance: subwayEntrance,
  metro_viaduct: metroViaduct,
  pump_station: pumpStation,
  container_yard: containerYard,
  container_ship: containerShip,
  tanker,
  lighthouse,
  lab_dome: labDome,
  sea_platform: seaPlatform,
  buoy,
  floating_market: floatingMarket,
  chapel,
  mutant_nest: mutantNest,
  crashed_airship: crashedAirship,
  arcology,
  settlement_pontoon: settlementPontoon,
  settlement_tanker: settlementTanker,
  water_tower: waterTower,
  observation_deck: observationDeck,
});
