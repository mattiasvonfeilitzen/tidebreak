/**
 * Hand-made prefabs for key locations. Each prefab draws into a ChunkCtx at a
 * location's position. Locations (data/locations.ts) decide WHERE, prefabs
 * decide WHAT. Prefabs for city blocks get the block centre as origin.
 */
import { withDressing } from './prefabDress';
import type { ChunkCtx } from './ChunkCtx';
import type { LocationDef } from '../data/types';
import { buildBuilding } from './buildings';
import { groundY } from './City';
import { Rng } from '../core/Rng';

type Prefab = (ctx: ChunkCtx, loc: LocationDef) => void;

import { STREET_Y, prefabBuilding, sheet, shack, planter, barrel, flag, benchProp, entranceDoor } from './prefabKit';

// ---------------------------------------------------------------- prefabs

const takbyn: Prefab = (ctx, loc) => {
  const [x, , z] = loc.pos;
  const top = loc.pos[1];
  const b = prefabBuilding(x, z, 30, 30, top, 1, [0.62, 0.6, 0.55], 5150);
  buildBuilding(ctx, { ...b, fireEscape: 3 }, false); // fire escape on the west side, next to the dock
  // Rooftop village
  const y = top;
  shack(ctx, x - 8, y, z - 9, 6, 5, '#2f6f7a', 's'); // Hedda's council hut
  shack(ctx, x + 8, y, z - 9, 5, 4.5, '#a0522d', 's');
  shack(ctx, x + 9, y, z + 7, 5, 5, '#5b7a3a', 'w');
  // Council table inside Hedda's hut
  ctx.box('wood', x - 8, y, z - 10, 2.2, 0.8, 1.0, { color: '#6b4a2e' });
  // Water tank tower + purifier pipes
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) ctx.box('wood', x + 11 + lx, y, z - 1 + lz, 0.2, 3, 0.2, { color: '#5b4330' }, false);
  ctx.geo('metal').cylinder(x + 11, y + 3, z - 1, 1.6, 1.6, 2.2, 10, '#3f6a72');
  ctx.collider(x + 9.6, y, z - 2.4, x + 12.4, y + 5.2, z + 0.4, 'metal');
  ctx.box('metal', x + 11, y + 0.4, z + 1.2, 0.2, 0.2, 2.4, { color: '#6a6a60' }, false);
  // Gardens
  planter(ctx, x - 1, y, z + 9, 4, 1.4, '#4f8a3a');
  planter(ctx, x - 1, y, z + 11.4, 4, 1.4, '#7a9a3a');
  planter(ctx, x + 4.5, y, z + 10.2, 2, 3.5, '#3a7a5a');
  // Workshop bench (opens build mode)
  ctx.box('wood', x - 9, y, z + 6, 2.4, 0.95, 1.0, { color: '#6b4a2e' });
  ctx.box('metal', x - 9, y + 0.95, z + 5.7, 2.2, 0.6, 0.08, { color: '#4a4a44' }, false);
  ctx.geo('prop').box(x - 9.6, y + 0.95, z + 6.1, 0.4, 0.2, 0.3, { color: '#b03a2a' }); // red toolbox
  ctx.interactables.push({ id: 'takbyn_workbench', kind: 'workshop', x: x - 9, y: y + 0.9, z: z + 6, data: { settlement: 'takbyn' } });
  // Crafting benches along the south edge (weapon, armor, chemistry, electronics)
  benchProp(ctx, x - 5.5, y, z + 12.6, 'weapon');
  benchProp(ctx, x - 9.5, y, z + 12.6, 'armor');
  benchProp(ctx, x + 9, y, z + 2.4, 'chem');
  benchProp(ctx, x + 8, y, z - 5.4, 'electronics');
  ctx.interactables.push({ id: 'takbyn_bench_weapon', kind: 'bench', x: x - 5.5, y: y + 1, z: z + 12.6, data: 'weapon' });
  ctx.interactables.push({ id: 'takbyn_bench_armor', kind: 'bench', x: x - 9.5, y: y + 1, z: z + 12.6, data: 'armor' });
  ctx.interactables.push({ id: 'takbyn_bench_chem', kind: 'bench', x: x + 9, y: y + 1, z: z + 2.4, data: 'chem' });
  ctx.interactables.push({ id: 'takbyn_bench_electronics', kind: 'bench', x: x + 8, y: y + 1, z: z - 5.4, data: 'electronics' });
  // The cooking drum doubles as the kitchen.
  ctx.interactables.push({ id: 'takbyn_kitchen', kind: 'bench', x: x + 1, y: y + 1.1, z: z - 2, data: 'kitchen' });
  // Cooking drum + benches
  barrel(ctx, x + 1, y, z - 2, '#5a3a2a');
  ctx.box('wood', x + 1, y, z - 4, 2.6, 0.45, 0.5, { color: '#7a5a3a' });
  ctx.box('wood', x + 1, y, z, 2.6, 0.45, 0.5, { color: '#7a5a3a' });
  ctx.light({ x: x + 1, y: y + 1.6, z: z - 2, color: '#ff9a4a', intensity: 6, distance: 14, flicker: true });
  ctx.geo('glowWarm').cylinder(x + 1, y + 0.95, z - 2, 0.28, 0.1, 0.3, 6, '#fff');
  // String lights over the plaza
  for (const [lx, lz] of [[-12, -4], [12, -4], [-12, 4], [12, 4]] as const) ctx.box('wood', x + lx, y, z + lz, 0.14, 3.4, 0.14, { color: '#5b4330' });
  ctx.stringLights([x - 12, y + 3.3, z - 4], [x + 12, y + 3.3, z - 4], 18);
  ctx.stringLights([x - 12, y + 3.3, z + 4], [x + 12, y + 3.3, z + 4], 18);
  ctx.stringLights([x - 12, y + 3.3, z - 4], [x - 12, y + 3.3, z + 4], 6);
  ctx.light({ x, y: y + 3.2, z, color: '#ffc27a', intensity: 4, distance: 22 });
  // Fria Flottan flag
  flag(ctx, x + 13, y, z + 13, 6, '#2a4a7a', '#e8e8e0');
  // Railing posts & crates for life
  const rng = new Rng(77);
  for (let i = 0; i < 6; i++) ctx.box('wood', x + rng.range(-12, 12), y, z + rng.range(-13, -11), 0.9, 0.7, 0.9, { color: '#8a6a44', rotY: rng.range(0, 1), jitter: 0.2 });
  // Floating dock on the west side (rides the tide)
  ctx.floaters.push({
    id: 'takbyn_dock',
    x: x - 15 - 6,
    z: z - 5,
    yOffset: 0.15,
    yaw: 0,
    build: (f) => {
      f.box('wood', 0, 0, 0, 7, 0.3, 4, { color: '#7a5a3a', uvScale: [2, 2] });
      for (const [bx, bz] of [[-3, -1.6], [3, -1.6], [-3, 1.6], [3, 1.6]] as const) f.geo('metal').cylinder(bx, -0.6, bz, 0.35, 0.35, 0.7, 8, '#2a4a5a');
      f.box('wood', 3.2, 0.3, -1.8, 0.15, 1.0, 0.15, { color: '#5b4330' }, false);
    },
  });
  // Villagers' schedule spots (data/npcs.ts schedules). Huts are entered through their doors.
  const spot = (dx: number, dz: number, yaw: number, via?: [number, number]) => ({ x: x + dx, y, z: z + dz, yaw, via: via && ([x + via[0], z + via[1]] as [number, number]) });
  const heddaDoor: [number, number] = [-8, -5.6],
    hut2Door: [number, number] = [8, -5.8],
    hut3Door: [number, number] = [5.6, 7];
  const bench = { benchA: spot(0.3, -4, 0), benchB: spot(1.7, -4, 0), benchC: spot(0.3, 0, Math.PI), benchD: spot(1.7, 0, Math.PI), plaza: spot(-3, 1, 0) };
  ctx.npcs.push({ id: 'hedda', x: x - 8, y, z: z - 7.8, yaw: Math.PI, spots: { ...bench, post: spot(-8, -7.8, Math.PI, heddaDoor), bunk: spot(-10.2, -7.3, 0, heddaDoor), lookout: spot(-13.6, -3, -Math.PI / 2) } });
  ctx.npcs.push({ id: 'tomas', x: x + 5, y, z: z + 1.5, yaw: 0, spots: { ...bench, nets: spot(5, 1.5, 0), dock: spot(-14.2, -5.5, -Math.PI / 2), bunk: spot(9.4, -8, 0, hut2Door), home: spot(8, -8.6, Math.PI, hut2Door) } });
  ctx.npcs.push({ id: 'nell', x: x - 1, y, z: z + 7.6, yaw: 0, spots: { ...bench, garden: spot(-1, 7.6, 0), bunk: spot(10.2, 8.6, Math.PI / 2, hut3Door), home: spot(8.4, 7, Math.PI / 2, hut3Door) } });
  for (const [bx, bz] of [[-10.2, -8.1], [9.4, -8.8], [9.3, 8.6], [9.3, 5.6]] as const) {
    const rot = bx > 0 && bz > 0;
    ctx.geo('cloth').box(x + bx, y, z + bz, rot ? 2 : 0.9, 0.12, rot ? 0.9 : 2, { color: '#6a5a4a' });
  }
  // Bosse's stall: awning, counter, crates of goods.
  const sx = x + 3.5;
  ctx.box('wood', sx, y, z + 5.2, 3, 1.0, 0.8, { color: '#6b4a2e' });
  ctx.geo('cloth').box(sx, y + 2.4, z + 5.8, 3.4, 0.08, 2.0, { color: '#b0602a' });
  for (const [px, pz] of [[-1.6, -0.2], [1.6, -0.2], [-1.6, 1.8], [1.6, 1.8]] as const) ctx.box('wood', sx + px, y, z + 5 + pz, 0.12, 2.4, 0.12, { color: '#5b4330' }, false);
  ctx.geo('prop').box(sx - 0.7, y + 1.0, z + 5.2, 0.5, 0.3, 0.4, { color: '#3a6a4a' });
  ctx.geo('prop').box(sx + 0.6, y + 1.0, z + 5.1, 0.35, 0.45, 0.35, { color: '#8a3a2a' });
  ctx.npcs.push({ id: 'bosse', x: sx, y, z: z + 6.4, yaw: 0, spots: { ...bench, stall: spot(3.5, 6.4, 0), bunk: spot(10.2, 5.6, Math.PI / 2, hut3Door), home: spot(8.4, 6, Math.PI / 2, hut3Door) } });
  ctx.markers.push({ id: 'takbyn_center', x, y, z });
};

const raiderRoof: Prefab = (ctx, loc) => {
  const [x, top, z] = loc.pos;
  const b = prefabBuilding(x, z, 28, 28, top, 0, [0.5, 0.46, 0.42], 6660);
  buildBuilding(ctx, { ...b, fireEscape: 0 }, false);
  const y = top;
  const rust = ['#6a3a22', '#7b4a2e', '#5a4a3a', '#8a5030'];
  const rng = new Rng(13);
  // Barricade ring with openings
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    if (i % 5 === 2) continue;
    const r = 9.5;
    const bx = x + Math.cos(a) * r,
      bz = z + Math.sin(a) * r;
    const along = Math.abs(Math.sin(a)) > 0.7;
    sheet(ctx, bx, y, bz, 3.2, rng.range(1.2, 2.2), along, rng.pick(rust));
  }
  shack(ctx, x - 5, y, z - 6, 5, 4, '#5a4a3a', 'e', '#6a3a22');
  shack(ctx, x + 6, y, z + 5, 4, 4, '#7a3a2a', 'n', '#5a4a3a');
  // Upturned boat hull as shelter
  ctx.geo('wood').prism(x + 5, y + 2.2, z - 6, 6, -1.4, 2.6, '#4a5a6a');
  for (const [lx, lz] of [[2.5, -7], [7.5, -7], [2.5, -5], [7.5, -5]] as const) ctx.box('wood', x + lx, y, z + lz, 0.15, 2.2, 0.15, { color: '#4a3a2a' });
  // Fire barrel
  barrel(ctx, x, y, z, '#3a2a22');
  ctx.geo('glowWarm').cylinder(x, y + 0.95, z, 0.3, 0.05, 0.5, 6, '#fff');
  ctx.light({ x, y: y + 1.8, z, color: '#ff7a2a', intensity: 7, distance: 16, flicker: true });
  // Trophy pole with skull-ish buoy
  ctx.box('wood', x - 2, y, z + 4, 0.15, 3.2, 0.15, { color: '#4a3a2a' }, false);
  ctx.geo('prop').cylinder(x - 2, y + 3.2, z + 4, 0.3, 0.25, 0.4, 6, '#d8d0b8');
  // Rostkrokarna banner
  ctx.box('cloth', x, y + 0.2, z - 9.6, 4, 1.6, 0.04, { color: '#8a2a1a' }, false);
  ctx.box('cloth', x, y + 0.9, z - 9.62, 2.6, 0.25, 0.04, { color: '#d0c0a0' }, false);
};

const crabFlats: Prefab = (ctx, loc) => {
  const [x, , z] = loc.pos;
  const y = STREET_Y;
  const rng = new Rng(404);
  // Plaza paving
  ctx.box('concrete', x, y - 0.3, z, 32, 0.3, 32, { color: '#5a5a50', uvScale: [8, 8] }, false);
  // Broken low walls of a collapsed mall
  for (let i = 0; i < 9; i++) {
    const along = rng.chance(0.5);
    ctx.box('concrete', x + rng.range(-14, 14), y, z + rng.range(-14, 14), along ? rng.range(3, 8) : 0.5, rng.range(0.6, 2.4), along ? 0.5 : rng.range(3, 8), { color: '#7a7a70', uvScale: [4, 4], jitter: 0.1 });
  }
  // Fountain ruin
  ctx.geo('concrete').cylinder(x, y, z, 3.2, 3.0, 0.7, 12, '#8a8a80');
  ctx.collider(x - 2.6, y, z - 2.6, x + 2.6, y + 0.7, z + 2.6);
  ctx.box('concrete', x, y, z, 0.7, 2.6, 0.7, { color: '#9a9a90' });
  // Crab mud mounds
  for (let i = 0; i < 7; i++) {
    const mx = x + rng.range(-13, 13),
      mz = z + rng.range(-13, 13);
    ctx.geo('prop').cylinder(mx, y - 0.2, mz, rng.range(1.2, 2.2), 0.3, rng.range(0.6, 1.2), 7, '#4a4a2e');
  }
  // Overturned bus
  ctx.box('metal', x - 8, y, z + 10, 10, 2.6, 2.8, { color: '#c08a2a', jitter: 0.15 });
  ctx.geo('prop').box(x - 8, y + 1.4, z + 11.42, 9, 0.8, 0.02, { color: '#1a2228' });
  // Kiosk
  ctx.box('metal', x + 9, y, z - 9, 3, 2.4, 2.4, { color: '#3a6a5a' });
  ctx.box('metal', x + 9, y + 2.4, z - 8.4, 3.6, 0.12, 3.4, { color: '#c03a2a' }, false);
};

const droneMast: Prefab = (ctx, loc) => {
  const [x, top, z] = loc.pos;
  const b = prefabBuilding(x, z, 24, 24, top, 1, [0.55, 0.6, 0.66], 8080);
  buildBuilding(ctx, { ...b, fireEscape: 1 }, false);
  const y = top;
  // Lattice mast
  const H = 22;
  for (const [lx, lz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]] as const) ctx.box('metal', x + lx, y, z + lz, 0.16, H, 0.16, { color: '#c8ccd0' }, false);
  for (let k = 1; k < 8; k++) {
    const yy = y + (k * H) / 8;
    ctx.geo('metal').box(x, yy, z - 1.2, 2.5, 0.08, 0.08, { color: '#a8acb0' }).box(x, yy, z + 1.2, 2.5, 0.08, 0.08, { color: '#a8acb0' });
    ctx.geo('metal').box(x - 1.2, yy, z, 0.08, 0.08, 2.5, { color: '#a8acb0' }).box(x + 1.2, yy, z, 0.08, 0.08, 2.5, { color: '#a8acb0' });
  }
  ctx.collider(x - 1.3, y, z - 1.3, x + 1.3, y + H, z + 1.3, 'metal');
  ctx.geo('metal').cylinder(x + 1.6, y + H * 0.7, z, 1.2, 0.2, 0.5, 10, '#e8ecef');
  ctx.geo('glowRed').box(x, y + H, z, 0.3, 0.3, 0.3);
  ctx.light({ x, y: y + H + 0.4, z, color: '#ff2020', intensity: 3, distance: 25, flicker: true });
  // Consortium crates – clean white with cyan stripe, a jarring sight among the rust
  for (const [cx, cz] of [[-6, 5], [-7, 3], [6, -6]] as const) {
    ctx.box('metal', x + cx, y, z + cz, 1.6, 1.1, 1.1, { color: '#e6eaec' });
    ctx.geo('glowCyan').box(x + cx, y + 0.5, z + cz + 0.56, 1.5, 0.06, 0.01);
  }
  // Consortium logo panel
  ctx.box('metal', x, y, z - 6, 3, 2, 0.2, { color: '#e6eaec' });
  ctx.geo('glowCyan').cylinder(x, y + 1, z - 5.88, 0.55, 0.55, 0.02, 6, '#fff', true);
};

const sunkenStore: Prefab = (ctx, loc) => {
  const [x, , z] = loc.pos;
  const y0 = STREET_Y - 0.3;
  const W = 26,
    D = 22,
    H1 = 3.6,
    top = STREET_Y + 7.4;
  const wallCol = '#8a8070';
  const t = 0.4;
  // Ground floor shell with open storefront on +Z
  ctx.box('facade0', x, y0, z - D / 2 + t / 2, W, H1 + 0.3, t, { color: wallCol, uvScale: [16, 24] });
  ctx.box('facade0', x - W / 2 + t / 2, y0, z, t, H1 + 0.3, D, { color: wallCol, uvScale: [16, 24] });
  ctx.box('facade0', x + W / 2 - t / 2, y0, z, t, H1 + 0.3, D, { color: wallCol, uvScale: [16, 24] });
  for (const s of [-1, 1]) ctx.box('facade0', x + s * (W / 2 - 4), y0, z + D / 2 - t / 2, 8, H1 + 0.3, t, { color: wallCol, uvScale: [16, 24] });
  ctx.box('concrete', x, y0 + H1 - 0.2, z + D / 2 - t / 2, W - 16, 0.5, t, { color: '#c03a2a' }); // red shop sign band
  // Upper floors (solid)
  ctx.box('facade0', x, y0 + H1 + 0.3, z, W, top - (y0 + H1 + 0.3), D, { color: wallCol, uvScale: [16, 24], skip: { py: true } });
  ctx.box('concrete', x, top - 0.3, z, W, 0.3, D, { color: '#77786f', uvScale: [6, 6] }, false);
  // Floor inside
  ctx.box('concrete', x, y0, z, W - 1, 0.3, D - 1, { color: '#6a6458', uvScale: [3, 3] }, false);
  // Shelves & counter
  for (let i = -2; i <= 2; i++) ctx.box('metal', x + i * 4, STREET_Y, z - 3, 0.7, 1.8, 6, { color: '#7a8a8a', jitter: 0.1 });
  ctx.box('wood', x + 8, STREET_Y, z + 5, 4, 1.0, 1.2, { color: '#6a5a4a' });
  ctx.markers.push({ id: 'konsum_inside', x, y: STREET_Y, z });
  // Storeroom door in the back wall
  ctx.box('metal', x + 6, y0, z - D / 2 + t + 0.02, 1.6, 2.4, 0.06, { color: '#5a5a54' }, false);
  entranceDoor(ctx, loc, x + 6, STREET_Y, z - D / 2 + 0.8);
};

const crane: Prefab = (ctx, loc) => {
  const [x, , z] = loc.pos;
  const y = STREET_Y;
  // Small warehouse under the crane
  buildBuilding(ctx, prefabBuilding(x - 8, z + 8, 14, 14, STREET_Y + 6.4, 0, [0.6, 0.55, 0.5], 909), true);
  const col = '#c8902a';
  const H = 28;
  for (const [lx, lz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]] as const) ctx.box('metal', x + 6 + lx, y, z - 6 + lz, 0.8, H, 0.8, { color: col, jitter: 0.08 });
  for (let k = 1; k <= 4; k++) {
    const yy = y + (k * H) / 4.5;
    ctx.box('metal', x + 6, yy, z - 11, 10.8, 0.5, 0.5, { color: col }, false);
    ctx.box('metal', x + 6, yy, z - 1, 10.8, 0.5, 0.5, { color: col }, false);
  }
  ctx.box('metal', x + 6, y + H, z - 6, 12, 1.2, 12, { color: col });
  ctx.box('metal', x + 8, y + H + 1.2, z - 6, 4, 3, 4, { color: '#d8d0b8' });
  ctx.geo('prop').box(x + 8, y + H + 2.4, z - 3.99, 3.2, 1.2, 0.02, { color: '#1a2a30' });
  // Boom and counter-jib
  ctx.box('metal', x + 6 + 22, y + H + 2, z - 6, 36, 1.2, 1.4, { color: col }, false);
  ctx.box('metal', x + 6 - 9, y + H + 2, z - 6, 8, 1.4, 2, { color: '#6a6a60' }, false);
  // Hook cable + block
  ctx.box('metal', x + 38, y + 8, z - 6, 0.06, H - 6, 0.06, { color: '#222' }, false);
  ctx.box('metal', x + 38, y + 7, z - 6, 1, 1.2, 1, { color: '#e0b030' }, false);
};

const busWreck: Prefab = (ctx, loc) => {
  const [x, , z] = loc.pos;
  const y = groundY(x, z) - 0.2;
  const L = 11,
    W = 2.8,
    H = 3;
  const col = '#5a6a5a';
  ctx.box('metal', x, y, z, W, 0.2, L, { color: '#3a3a32' }); // floor
  ctx.box('metal', x, y + H - 0.15, z, W, 0.15, L, { color: col }); // roof
  for (const s of [-1, 1]) {
    ctx.box('metal', x + (s * W) / 2, y, z, 0.12, 1.0, L, { color: col, jitter: 0.2 });
    for (let k = -2; k <= 2; k++) ctx.box('metal', x + (s * W) / 2, y + 1, z + k * 2.6, 0.12, H - 1.1, 0.25, { color: col }, true);
  }
  ctx.box('metal', x, y, z - L / 2, W, H, 0.15, { color: col }); // front
  ctx.box('metal', x - 0.8, y, z + L / 2, W - 1.6, H, 0.15, { color: col }); // back with door gap
  const rng = new Rng(55);
  for (let i = 0; i < 6; i++) ctx.box('prop', x + (i % 2 ? 0.7 : -0.7), y + 0.2, z - 4 + Math.floor(i / 2) * 2.5, 0.9, 0.5, 0.8, { color: '#3a4a6a', rotY: rng.range(-0.3, 0.3) }, false);
  // kelp around the wreck
  for (let i = 0; i < 14; i++) {
    const kx = x + rng.range(-6, 6),
      kz = z + rng.range(-8, 8);
    if (Math.abs(kx - x) < 2 && Math.abs(kz - z) < 6) continue;
    ctx.geo('prop').cylinder(kx, y, kz, 0.15, 0.02, rng.range(2, 5), 4, '#2a5a3a');
  }
  ctx.markers.push({ id: 'bus_wreck_inside', x, y: y + 0.3, z: z + 3 });
};

const familyRaft: Prefab = (ctx, loc) => {
  ctx.floaters.push({
    id: 'family_raft',
    x: loc.pos[0],
    z: loc.pos[2],
    yOffset: 0.35,
    yaw: 0.2,
    build: (f) => {
      // Deck of salvaged planks over barrels
      f.box('wood', 0, 0, 0, 9, 0.3, 7, { color: '#8a6a44', uvScale: [2, 2], jitter: 0.12 });
      for (const [bx, bz] of [[-3.8, -2.8], [0, -2.8], [3.8, -2.8], [-3.8, 2.8], [0, 2.8], [3.8, 2.8]] as const) f.geo('metal').cylinder(bx, -0.7, bz, 0.45, 0.45, 0.75, 8, ['#2a5a6a', '#8a3a2a', '#3a4a3a'][Math.abs(bx + bz) % 3 | 0]!);
      // Cabin
      f.box('wood', -2.5, 0.3, -1.6, 3.6, 2.2, 0.1, { color: '#6a5034' });
      f.box('wood', -4.25, 0.3, 0, 0.1, 2.2, 3.2, { color: '#6a5034' });
      f.box('wood', -0.75, 0.3, -0.9, 0.1, 2.2, 1.4, { color: '#6a5034' });
      f.geo('cloth').prism(-2.5, 2.5, 0, 4.2, 0.8, 3.8, '#3d6670', 0, 0.2);
      f.collider(-4.3, 2.5, -1.7, -0.7, 2.7, 1.7, 'cloth');
      // Bed inside the cabin
      f.box('cloth', -3.3, 0.3, 0.6, 1.4, 0.4, 2.0, { color: '#6a6a7a' }, false);
      f.interactables.push({ id: 'raft_bed', kind: 'bed', x: -3.3, y: 0.7, z: 0.6 });
      // Mast with patched sail
      f.box('wood', 2.5, 0.3, -1.5, 0.18, 6, 0.18, { color: '#5b4330' });
      f.box('cloth', 3.6, 2.2, -1.5, 2.1, 3.2, 0.03, { color: '#c8b890' }, false);
      // Cooking drum & winch
      f.geo('metal').cylinder(2.6, 0.3, 1.8, 0.4, 0.4, 0.8, 8, '#4a3a2a');
      f.box('metal', 3.8, 0.3, 2.6, 0.9, 0.7, 0.7, { color: '#6a6a60' });
      // Ilse's workbench
      f.box('wood', 0.8, 0.3, 2.4, 2.0, 0.9, 0.9, { color: '#6b4a2e' });
      f.geo('prop').box(0.5, 1.2, 2.4, 0.6, 0.15, 0.4, { color: '#e0a030' });
      // Chest
      f.containers.push({ id: 'raft_chest', loot: 'raft_chest', x: -1.6, y: 0.3, z: 2.6, yaw: 0, kind: 'chest' });
      f.markers.push({ id: 'raft_start', x: 1.5, y: 0.3, z: 0 });
      f.npcs.push({ id: 'ilse', x: 0.3, y: 0.3, z: 0.4, yaw: Math.PI / 2 });
    },
  });
};

export const PREFABS: Record<string, Prefab> = withDressing({
  takbyn,
  raider_roof: raiderRoof,
  crab_flats: crabFlats,
  drone_mast: droneMast,
  sunken_store: sunkenStore,
  crane,
  bus_wreck: busWreck,
  family_raft: familyRaft,
});
