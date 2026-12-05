/**
 * Geometry for procedural buildings and street furniture.
 */
import type { ChunkCtx } from './ChunkCtx';
import { blockBridges, bridgesTo, type Building, type SkyBridge } from './City';
import { BLOCK } from '../data/locations';
import { roofScene, houseYard, streetDressing, rectOf, type Rect } from './dressing';
import { Rng } from '../core/Rng';
import { GeoBuilder } from '../render/GeoBuilder';

const PALETTE_TANK = ['#7b4a2e', '#4f5d5f', '#6d6a4e'];
const TARP = ['#2f6f7a', '#a0522d', '#5b7a3a', '#8a7a4a', '#7a3a4a'];

export function buildBuilding(ctx: ChunkCtx, b: Building, withContainers = true): void {
  const rng = new Rng(b.seed);
  const h = b.y1 - b.y0;
  const tint = `rgb(${Math.round(b.tint[0] * 255)},${Math.round(b.tint[1] * 255)},${Math.round(b.tint[2] * 255)})`;
  // Body (facade) – top/bottom skipped; roof slab added separately.
  const facadeKey = (['facade0', 'facade1', 'facade2', 'facade3'] as const)[b.variant];
  ctx.box(facadeKey, b.x, b.y0, b.z, b.w, h - 0.3, b.d, { color: tint, uvScale: [16, 24], skip: { py: true, ny: true } });
  if (b.shape === 'house') {
    house(ctx, b, rng);
    if (withContainers) houseYard(ctx, b);
    return;
  }
  if (GeoBuilder.detail) facadeDetail(ctx, b, new Rng(b.seed ^ 0x5bd1));
  if (b.elevator) elevator(ctx, b, rng);
  // Roof slab + parapet
  const roofCol = '#77786f';
  ctx.box('concrete', b.x, b.y1 - 0.3, b.z, b.w, 0.3, b.d, { color: roofCol, uvScale: [6, 6] }, false);
  ctx.collider(b.x - b.w / 2, b.y0, b.z - b.d / 2, b.x + b.w / 2, b.y1, b.z + b.d / 2);
  const ph = 0.55,
    pt = 0.3;
  const esc = b.fireEscape >= 0 ? escapeLayout(b, b.fireEscape) : null;
  const gapSide = esc ? b.fireEscape : rng.int(0, 3);
  const gapAt = esc ? esc.topA : 0;
  const sides: [number, number, number, number][] = [
    [b.x, b.z + b.d / 2 - pt / 2, b.w, pt],
    [b.x, b.z - b.d / 2 + pt / 2, b.w, pt],
    [b.x + b.w / 2 - pt / 2, b.z, pt, b.d],
    [b.x - b.w / 2 + pt / 2, b.z, pt, b.d],
  ];
  sides.forEach(([sx, sz, sw, sd], i) => {
    if (i === gapSide) {
      // parapet with a 2.4 m gap (fire-escape / bridge access) centred at gapAt
      const along = sw > sd;
      const len = along ? sw : sd;
      const segA = len / 2 + gapAt - 1.2; // from the low end to the gap
      const segB = len / 2 - gapAt - 1.2; // from the gap to the high end
      const c0 = along ? sx : sz;
      for (const [segLen, centre] of [
        [segA, c0 - len / 2 + segA / 2],
        [segB, c0 + len / 2 - segB / 2],
      ] as const) {
        if (segLen <= 0.1) continue;
        ctx.box('concrete', along ? centre : sx, b.y1, along ? sz : centre, along ? segLen : sw, ph, along ? sd : segLen, { color: '#8a8b82', uvScale: [4, 4] });
      }
    } else ctx.box('concrete', sx, b.y1, sz, sw, ph, sd, { color: '#8a8b82', uvScale: [4, 4] });
  });

  // Roof props. `occ` collects their footprints so the rooftop scene (dressing.ts) keeps clear.
  const occ: Rect[] = [];
  const sideMid = (side: number, a: number, inset: number): [number, number] =>
    side === 0 ? [b.x + a, b.z + b.d / 2 - inset] : side === 1 ? [b.x + a, b.z - b.d / 2 + inset] : side === 2 ? [b.x + b.w / 2 - inset, b.z + a] : [b.x - b.w / 2 + inset, b.z + a];
  {
    const [gx, gz] = sideMid(gapSide, gapAt, 1.2);
    occ.push(rectOf(gx, gz, 3.2, 3.2));
  }
  if (b.elevator) occ.push(rectOf(b.x, b.z + 1.2, 3.6, 4.6));
  for (const br of blockBridges(Math.floor(b.x / BLOCK), Math.floor(b.z / BLOCK))) if (Math.abs(br.y - b.y1) < 0.01) occ.push(rectOf(br.x0, br.z0, 3.6, 3.6));
  const roomX = b.w / 2 - 2,
    roomZ = b.d / 2 - 2;
  if (roomX < 1.5 || roomZ < 1.5) return;
  const spot = () => [b.x + rng.range(-roomX, roomX), b.z + rng.range(-roomZ, roomZ)] as const;
  if (b.shape === 'warehouse') {
    // Saw-tooth roof lights and stacked shipping containers.
    const n = Math.max(1, Math.floor(b.d / 6));
    for (let k = 0; k < n; k++) {
      ctx.geo('metal').prism(b.x, b.y1, b.z - b.d / 2 + 3 + k * 6, b.w - 1.5, 1.4, 2.6, '#5a5e5a');
      occ.push(rectOf(b.x, b.z - b.d / 2 + 3 + k * 6, b.w - 1.5, 2.8));
    }
    if (rng.chance(0.6)) {
      const [cx, cz] = spot();
      const cols = ['#8a3a2a', '#2a5a7a', '#3a6a3a', '#a07a2a'];
      for (let k = 0; k < rng.int(1, 3); k++) ctx.box('metal', cx, b.y1 + k * 2.6, cz, 6, 2.6, 2.5, { color: rng.pick(cols), jitter: 0.1 }, true, 'metal');
      occ.push(rectOf(cx, cz, 6.4, 2.9));
    }
  }
  if (rng.chance(0.6)) {
    const [sx, sz] = spot();
    // stair hut with door
    ctx.box('concrete', sx, b.y1, sz, 3, 2.6, 3.2, { color: '#6e6f68', uvScale: [4, 4], jitter: 0.05 });
    ctx.box('metal', sx, b.y1, sz + 1.61, 1.0, 2.0, 0.04, { color: '#4a3a30' }, false);
    occ.push([sx - 1.6, sz - 1.7, sx + 1.6, sz + 3.2]);
  }
  if (rng.chance(0.45)) {
    const [tx, tz] = spot();
    const col = rng.pick(PALETTE_TANK);
    for (const [lx, lz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]] as const) ctx.box('metal', tx + lx, b.y1, tz + lz, 0.15, 2.2, 0.15, { color: '#3a3a36' }, false);
    const tg = ctx.geo('metal');
    tg.cylinder(tx, b.y1 + 2.2, tz, 1.4, 1.4, 2.4, 8, col);
    tg.cylinder(tx, b.y1 + 4.6, tz, 1.45, 0.2, 0.8, 8, col);
    if (GeoBuilder.detail && ctx.inClip(tx, tz)) {
      // Hoops round the staves and a platform under the tank.
      for (const hy of [2.5, 3.4, 4.3]) tg.torus(tx, b.y1 + hy, tz, 1.42, 0.035, '#2e2a26', { rot: [Math.PI / 2, 0, 0] }, 28);
      tg.box(tx, b.y1 + 2.05, tz, 2.4, 0.15, 2.4, { color: '#3a3a36', bevel: 0.03 });
      tg.tube(tx + 1.45, b.y1 + 1.1, tz, 0.06, 0.06, 2.2, '#3a3a36', {}, 8);
    }
    ctx.collider(tx - 1.2, b.y1, tz - 1.2, tx + 1.2, b.y1 + 5.2, tz + 1.2, 'metal');
    occ.push(rectOf(tx, tz, 3.0, 3.0));
  }
  const ac = rng.int(0, 3);
  for (let i = 0; i < ac; i++) {
    const [ax, az] = spot();
    ctx.box('metal', ax, b.y1, az, 1.4, 1.0, 1.0, { color: '#8a8f8c', jitter: 0.1 });
    occ.push(rectOf(ax - 0.1, az + 0.2, 1.8, 1.6));
    ctx.geo('prop').cylinder(ax, b.y1 + 1.0, az, 0.35, 0.35, 0.05, 8, '#222');
    if (GeoBuilder.detail && ctx.inClip(ax, az)) {
      const g = ctx.geo('metal');
      g.torus(ax, b.y1 + 1.06, az, 0.36, 0.025, '#6a6f6c', { rot: [Math.PI / 2, 0, 0] }, 20);
      for (const k of [-1, 0, 1]) g.box(ax + k * 0.12, b.y1 + 1.05, az, 0.02, 0.02, 0.7, { color: '#5a5f5c' });
      g.tube(ax - 0.55, b.y1 + 0.6, az + 0.5, 0.05, 0.05, 0.8, '#5a5650', { rot: [Math.PI / 2, 0, 0] }, 8);
    }
  }
  if (rng.chance(0.35)) {
    const [ax, az] = spot();
    const ah = rng.range(4, 9);
    occ.push(rectOf(ax, az, 0.6, 0.6));
    ctx.geo('metal').cylinder(ax, b.y1, az, 0.06, 0.03, ah, 6, '#555');
    if (GeoBuilder.detail && ctx.inClip(ax, az))
      for (let k = 1; k < 4; k++) ctx.geo('metal').tube(ax, b.y1 + ah * (0.45 + k * 0.15), az, 0.012, 0.012, 1.4 - k * 0.3, '#555', { rot: [0, 0, Math.PI / 2] }, 6);
  }
  if (rng.chance(0.6)) {
    // Vent stacks and a dish (drawn on High/Medium; the dice are rolled on Low
    // too so everything placed after them stays the same on every quality).
    const [vx, vz] = spot();
    occ.push([vx - 0.4, vz - 0.4, vx + 1.6, vz + 0.4]);
    const g = ctx.geo('metal');
    const draw = GeoBuilder.detail && ctx.inClip(vx, vz);
    const nv = rng.int(1, 3);
    for (let k = 0; k < nv; k++) {
      const r = rng.range(0.1, 0.22),
        vh = rng.range(0.8, 1.8);
      if (!draw) continue;
      g.cylinder(vx + k * 0.6, b.y1, vz, r, r, vh, 10, '#6a6660');
      g.cylinder(vx + k * 0.6, b.y1 + vh, vz, r * 1.6, 0.02, r * 1.2, 10, '#5a5650');
    }
    if (rng.chance(0.4)) {
      const [dx, dz] = spot();
      occ.push(rectOf(dx, dz, 1.4, 1.4));
      const yaw = rng.range(0, 6.28);
      if (GeoBuilder.detail && ctx.inClip(dx, dz)) {
        g.tube(dx, b.y1 + 0.6, dz, 0.04, 0.04, 1.2, '#4a4a46', {}, 8);
        g.lathe([[0.02, 0], [0.3, 0.06], [0.55, 0.2], [0.56, 0.22]], dx, b.y1 + 1.3, dz, '#b8b8b0', { rot: [-1.0, yaw, 0] }, 20);
      }
    }
  }
  if (rng.chance(0.3)) {
    // collapsed solar panel rack
    const [ax, az] = spot();
    occ.push(rectOf(ax, az, 2.8, 2.8));
    ctx.box('metal', ax, b.y1 + 0.4, az, 2.4, 0.08, 1.4, { color: '#1d2a3a', rotY: rng.range(0, 3) });
  }
  if (rng.chance(0.25)) {
    // abandoned tarp shelter
    const [ax, az] = spot();
    const col = rng.pick(TARP);
    occ.push(rectOf(ax, az, 2.8, 2.4));
    for (const [lx, lz] of [[-1.2, -1], [1.2, -1], [-1.2, 1], [1.2, 1]] as const) ctx.box('wood', ax + lx, b.y1, az + lz, 0.1, 1.9, 0.1, { color: '#6b5236' }, false);
    ctx.geo('cloth').prism(ax, b.y1 + 1.9, az, 2.6, 0.5, 2.2, col, 0, 0.15);
  }
  // A lived-in (or died-in) rooftop: camp, garden, lookout, junk … with loose loot.
  if (withContainers) roofScene(ctx, b, occ);
  if (b.fireEscape >= 0) fireEscape(ctx, b, b.fireEscape);
}

/**
 * Facade relief, so a block reads as a building and not a textured box:
 * cornice and belt courses, balconies under some window stacks, window AC
 * units and a drainpipe on masonry; corner fins and a crown on glass towers;
 * corner posts on sheds. Visual only (no colliders). Skipped on Low.
 */
function facadeDetail(ctx: ChunkCtx, b: Building, rng: Rng): void {
  const hw = b.w / 2,
    hd = b.d / 2;
  const top = b.y1 - 0.3;
  const h = top - b.y0;
  const flat = { bevel: 0 };
  const ring = (key: 'trim' | 'metal', y: number, hh: number, t: number, color: string) => {
    ctx.box(key, b.x, y, b.z + hd + t / 2, b.w + 2 * t, hh, t, { ...flat, color }, false);
    ctx.box(key, b.x, y, b.z - hd - t / 2, b.w + 2 * t, hh, t, { ...flat, color }, false);
    ctx.box(key, b.x + hw + t / 2, y, b.z, t, hh, b.d, { ...flat, color }, false);
    ctx.box(key, b.x - hw - t / 2, y, b.z, t, hh, b.d, { ...flat, color }, false);
  };
  // Point on face `side` at distance `a` from its texture origin (u = 0), `out` metres proud.
  const onFace = (side: number, a: number, out: number): [number, number] =>
    side === 0 ? [b.x - hw + a, b.z + hd + out] : side === 1 ? [b.x + hw - a, b.z - hd - out] : side === 2 ? [b.x + hw + out, b.z + hd - a] : [b.x - hw - out, b.z - hd + a];
  const faceLen = (side: number) => (side < 2 ? b.w : b.d);
  const v = b.variant;
  if (v === 2) {
    // Glass tower: mullion fins at the corners, a metal crown, a plant room on top.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) ctx.box('metal', b.x + sx * (hw + 0.05), b.y0, b.z + sz * (hd + 0.05), 0.6, h + 1.4, 0.6, { ...flat, color: '#3a4248' }, false);
    ring('metal', top - 0.1, 1.5, 0.12, '#4a5258');
    for (let y = Math.ceil(Math.max(b.y0, 3) / 24) * 24; y < top - 6; y += 24) ring('metal', y - 0.3, 0.6, 0.15, '#3a4248');
    return;
  }
  if (v === 3) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) ctx.box('metal', b.x + sx * (hw + 0.08), b.y0, b.z + sz * (hd + 0.08), 0.3, h + 0.3, 0.3, { ...flat, color: '#4a4c48' }, false);
    ring('metal', top - 0.35, 0.35, 0.18, '#55574f');
    return;
  }
  // Masonry (0 concrete panels, 1 brick): cornice and belt courses at floor lines.
  const stone = v === 1 ? '#9a9286' : '#8e8f88';
  ring('trim', top - 0.55, 0.55, 0.28, stone);
  ring('trim', top - 0.75, 0.2, 0.14, stone);
  const every = v === 1 ? 9 : 12;
  for (let y = Math.ceil(Math.max(b.y0 + 4, 3) / every) * every; y < top - 2; y += every) ring('trim', y - 0.12, 0.24, 0.12, stone);
  if (b.y0 < 0) ring('trim', Math.max(b.y0, -1.5), 3.2 - Math.max(b.y0, -1.5), 0.15, '#6e6e66'); // plinth
  // Window geometry from the facade texture layout (16 m per U repeat, 3 m floors).
  const bays = v === 0 ? 4 : 6;
  const cw = 16 / bays,
    winW = (v === 0 ? 0.62 : 0.74) * cw;
  const sillY = v === 0 ? 0.84 : 0.66; // window bottom above the floor line
  const floorsFrom = Math.ceil(Math.max(b.y0 + 3, 5.5) / 3),
    floorsTo = Math.floor((top - 3) / 3);
  // Window sills on every window (thin, flat: cheap).
  if (h < 50)
    for (let side = 0; side < 4; side++) {
      const len = faceLen(side);
      for (let a = cw / 2; a < len - 0.8; a += cw)
        for (let n = floorsFrom; n <= floorsTo; n++) {
          const [px, pz] = onFace(side, a, 0.07);
          ctx.box('trim', px, n * 3 + sillY - 0.1, pz, side < 2 ? winW + 0.2 : 0.14, 0.08, side < 2 ? 0.14 : winW + 0.2, { ...flat, color: stone }, false);
        }
    }
  // Balconies on one face of some buildings, in stacks under chosen bays.
  if (h < 45 && rng.chance(0.4)) {
    const side = [0, 1, 2, 3].filter((s) => s !== b.fireEscape)[rng.int(0, 2)]!;
    const len = faceLen(side);
    const solid = rng.chance(0.6);
    const along = side < 2;
    for (let a = cw / 2 + (rng.chance(0.5) ? cw : 0); a < len - 1; a += cw * 2)
      for (let n = floorsFrom; n <= floorsTo; n++) {
        if (!rng.chance(0.75)) continue;
        const y = n * 3;
        const bw = winW + 0.9,
          bd = 1.1;
        const [px, pz] = onFace(side, a, bd / 2);
        const [fx, fz] = onFace(side, a, bd - 0.04);
        ctx.box('trim', px, y - 0.05, pz, along ? bw : bd, 0.16, along ? bd : bw, { ...flat, color: stone }, false);
        if (solid) ctx.box('trim', fx, y + 0.11, fz, along ? bw : 0.08, 0.85, along ? 0.08 : bw, { ...flat, color: rng.pick(['#7a7a72', '#8a7a62', '#6a7270']) }, false);
        else {
          ctx.box('metal', fx, y + 1.0, fz, along ? bw : 0.05, 0.05, along ? 0.05 : bw, { ...flat, color: '#3a3430' }, false);
          ctx.box('metal', fx, y + 0.11, fz, along ? bw : 0.03, 0.89, along ? 0.03 : bw, { ...flat, color: '#2e2a26', jitter: 0.2 }, false);
        }
        for (const e of [-1, 1]) {
          const [sx, sz] = onFace(side, a + (e * bw) / 2 - e * 0.04, bd / 2);
          ctx.box(solid ? 'trim' : 'metal', sx, y + 0.11, sz, along ? 0.06 : bd, solid ? 0.85 : 0.94, along ? bd : 0.06, { ...flat, color: solid ? '#7a7a72' : '#3a3430' }, false);
        }
      }
  }
  // Window AC units and a drainpipe.
  for (let k = 0; k < rng.int(0, 6); k++) {
    const side = rng.int(0, 3);
    const len = faceLen(side);
    const bay = rng.int(0, Math.max(0, Math.floor(len / cw) - 1));
    const n = rng.int(floorsFrom, Math.max(floorsFrom, floorsTo));
    const [px, pz] = onFace(side, bay * cw + cw / 2, 0.25);
    ctx.box('metal', px, n * 3 + sillY - 0.55, pz, side < 2 ? 0.7 : 0.5, 0.45, side < 2 ? 0.5 : 0.7, { color: '#9a9c96', jitter: 0.15 }, false);
  }
  if (rng.chance(0.6)) {
    const sx = rng.chance(0.5) ? 1 : -1,
      sz = rng.chance(0.5) ? 1 : -1;
    const px = b.x + sx * (hw + 0.12),
      pz = b.z + sz * (hd - 0.3);
    if (ctx.inClip(px, pz)) ctx.geo('metal').cylinder(px, Math.max(b.y0, -1), pz, 0.07, 0.07, top - Math.max(b.y0, -1), 8, '#4a4038', false);
  }
}

interface EscapeLayout {
  along: boolean;
  sgn: number;
  wall: number;
  runLen: number;
  start: number;
  flights: number;
  flightRise: number;
  /** Coordinate along the wall where the top landing meets the roof. */
  topA: number;
}

/** Shared geometry of a fire escape so the parapet gap lines up with the top landing. */
export function escapeLayout(b: Building, side: number): EscapeLayout | null {
  const along = side < 2; // runs along X on ±Z sides
  const sgn = side % 2 === 0 ? 1 : -1;
  const wall = along ? b.z + sgn * (b.d / 2) : b.x + sgn * (b.w / 2);
  const len = (along ? b.w : b.d) - 3;
  const runLen = Math.min(4.2, len - 2.6);
  if (runLen < 3) return null;
  const totalRise = b.y1 - (b.y0 + 0.3);
  const flights = Math.max(1, Math.round(totalRise / 3));
  const start = -runLen / 2;
  const lastDir = (flights - 1) % 2 === 0 ? 1 : -1;
  const topA = lastDir > 0 ? start + runLen + 0.7 : start - 0.7;
  return { along, sgn, wall, runLen, start, flights, flightRise: totalRise / flights, topA };
}

/**
 * Zig-zag exterior stairs from street level to the roof on one side.
 * Each flight rises about one floor in 10 steps (≤ 0.45 m, the step-up height).
 */
export function fireEscape(ctx: ChunkCtx, b: Building, side: number): void {
  const L = escapeLayout(b, side);
  if (!L) return;
  const { along, sgn, wall, runLen, start, flights, flightRise } = L;
  const out = 0.75;
  const steps = 10;
  const rise = flightRise / steps;
  const run = runLen / steps;
  const col = '#5a3e30';
  for (let f = 0; f < flights; f++) {
    const dir = f % 2 === 0 ? 1 : -1;
    const baseY = b.y0 + 0.3 + f * flightRise;
    for (let s = 0; s < steps; s++) {
      const a = start + (dir > 0 ? s * run : runLen - (s + 1) * run) + run / 2;
      const y = baseY + (s + 1) * rise;
      const px = along ? b.x + a : wall + sgn * out;
      const pz = along ? wall + sgn * out : b.z + a;
      ctx.box('metal', px, y - 0.08, pz, along ? run + 0.02 : 1.2, 0.08, along ? 1.2 : run + 0.02, { color: col }, false);
      ctx.collider(px - (along ? run / 2 : 0.6), y - 0.3, pz - (along ? 0.6 : run / 2), px + (along ? run / 2 : 0.6), y, pz + (along ? 0.6 : run / 2), 'metal');
    }
    // landing at the top of each flight
    const endA = dir > 0 ? start + runLen + 0.7 : start - 0.7;
    const ly = baseY + flightRise;
    const lx = along ? b.x + endA : wall + sgn * out;
    const lz = along ? wall + sgn * out : b.z + endA;
    ctx.box('metal', lx, ly - 0.1, lz, along ? 1.4 : 1.2, 0.1, along ? 1.2 : 1.4, { color: col }, false);
    ctx.collider(lx - 0.7, ly - 0.3, lz - 0.7, lx + 0.7, ly, lz + 0.7, 'metal');
    // outer railing (visual + thin collider)
    const rx = along ? b.x : wall + sgn * (out + 0.62);
    const rz = along ? wall + sgn * (out + 0.62) : b.z;
    const rl = runLen + 2.8;
    ctx.box('metal', rx, baseY + 1.0, rz, along ? rl : 0.05, 0.05, along ? 0.05 : rl, { color: '#3b2a22' }, false);
    if (GeoBuilder.detail)
      for (let k = 0; k <= Math.floor(rl / 0.9); k++) {
        const a = -rl / 2 + k * (rl / Math.floor(rl / 0.9));
        ctx.box('metal', along ? rx + a : rx, baseY, along ? rz : rz + a, 0.04, 1.0, 0.04, { color: '#3b2a22', bevel: 0 }, false);
      }
    ctx.collider(rx - (along ? rl / 2 : 0.05), baseY, rz - (along ? 0.05 : rl / 2), rx + (along ? rl / 2 : 0.05), baseY + flightRise + 1, rz + (along ? 0.05 : rl / 2), 'metal');
  }
  // ground platform at the bottom so the first step is reachable from the street
  const gx = along ? b.x + start - 0.7 : wall + sgn * out;
  const gz = along ? wall + sgn * out : b.z + start - 0.7;
  ctx.box('metal', gx, b.y0, gz, 1.4, 0.3, 1.4, { color: col });
}

export function streetProps(ctx: ChunkCtx, i: number, j: number, x0: number, z0: number, streetY: number): void {
  const rng = new Rng(i * 92821 + j * 68917 + 5);
  const occ: Rect[] = [];
  // Props on the +X and +Z streets of this block (avoids duplicates).
  const n = rng.int(1, 4);
  for (let k = 0; k < n; k++) {
    const onX = rng.chance(0.5);
    const t = rng.range(2, 40);
    const x = onX ? x0 + t : x0 + 44 - 6 + rng.range(-3, 3);
    const z = onX ? z0 + 44 - 6 + rng.range(-3, 3) : z0 + t;
    const kind = rng.next();
    if (kind < 0.45) {
      // car wreck, half sunk in silt
      const yaw = rng.range(0, Math.PI);
      occ.push(rectOf(x, z, 4.8, 2.2, yaw));
      const col = rng.pick(['#7a2e2a', '#2e4a6a', '#6a6a5a', '#3a5a3a', '#8a7a5a']);
      if (GeoBuilder.detail) carWreck(ctx, x, streetY, z, yaw, col);
      else {
        ctx.box('metal', x, streetY - 0.15, z, 4.2, 0.9, 1.8, { color: col, rotY: yaw, jitter: 0.15 });
        ctx.box('metal', x, streetY + 0.75, z, 2.2, 0.7, 1.6, { color: col, rotY: yaw, jitter: 0.2 }, false);
        ctx.geo('prop').box(x, streetY + 0.8, z, 2.0, 0.5, 1.62, { color: '#16202a', rotY: yaw });
      }
    } else if (kind < 0.7) {
      // tilted street lamp
      const tilt = rng.range(-0.25, 0.25);
      occ.push([x - 0.5, z - 0.5, x + 1.6, z + 0.5]);
      const g = ctx.geo('metal');
      g.box(x, streetY, z, 0.18, 6, 0.18, { color: '#3d4442', rotY: tilt });
      g.box(x + 0.6, streetY + 5.9, z, 1.3, 0.12, 0.25, { color: '#3d4442', rotY: tilt });
      if (GeoBuilder.detail && ctx.inClip(x, z)) {
        g.cylinder(x, streetY, z, 0.2, 0.14, 0.8, 12, '#353b39');
        g.sphere(x + 1.15, streetY + 5.82, z, 0.22, '#2a302e', { scale: [1.4, 0.45, 1] }, 12);
        ctx.geo('prop').sphere(x + 1.15, streetY + 5.76, z, 0.17, '#a8b0a0', { scale: [1.3, 0.35, 0.9] }, 10);
      }
      ctx.collider(x - 0.15, streetY, z - 0.15, x + 0.15, streetY + 6, z + 0.15, 'metal');
    } else if (kind < 0.85) {
      // bus stop shelter roof poking out
      occ.push([x - 1.8, z - 0.3, x + 1.8, z + 1.5]);
      ctx.box('metal', x, streetY, z, 3.2, 2.4, 0.1, { color: '#4a5a5a' });
      ctx.box('metal', x, streetY + 2.4, z + 0.6, 3.4, 0.1, 1.4, { color: '#5a6a68' });
    } else {
      // road barrier
      const r = rng.range(0, 3);
      occ.push(rectOf(x, z, 2.6, 0.8, r));
      ctx.box('concrete', x, streetY, z, 2.4, 0.9, 0.6, { color: '#a59a80', rotY: r });
    }
  }
  // Junk, bins, mailboxes and loose things the tide hasn't taken yet.
  streetDressing(ctx, i, j, x0, z0, streetY, occ);
}

/**
 * A drowned car: rounded body and cabin, glass, sunk wheels, a bent bumper.
 * The collider matches the old two-box wreck.
 */
function carWreck(ctx: ChunkCtx, x: number, y: number, z: number, yaw: number, col: string): void {
  const cs = Math.abs(Math.cos(yaw)),
    sn = Math.abs(Math.sin(yaw));
  const hw = (4.2 * cs + 1.8 * sn) / 2,
    hd = (4.2 * sn + 1.8 * cs) / 2;
  ctx.collider(x - hw, y - 0.15, z - hd, x + hw, y + 0.75, z + hd, 'metal');
  if (!ctx.inClip(x, z)) return;
  const g = ctx.geo('metal');
  const at = (lx: number, lz: number): [number, number] => [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), z - lx * Math.sin(yaw) + lz * Math.cos(yaw)];
  const rot: [number, number, number] = [0, yaw, ((Math.abs(x * 7.3 + z * 3.1) % 1) - 0.5) * 0.08];
  g.rbox(x, y + 0.3, z, 4.2, 0.7, 1.8, 0.22, col, { rot, jitter: 0.15 }, 3);
  const [cx, cz] = at(-0.25, 0);
  g.rbox(cx, y + 0.92, cz, 2.2, 0.62, 1.6, 0.25, col, { rot, jitter: 0.2 }, 3);
  ctx.geo('prop').rbox(cx, y + 0.93, cz, 2.0, 0.48, 1.64, 0.18, '#16202a', { rot }, 2);
  for (const lx of [-1.35, 1.35])
    for (const lz of [-0.82, 0.82]) {
      const [wx, wz] = at(lx, lz);
      ctx.geo('prop').tube(wx, y + 0.05, wz, 0.36, 0.36, 0.24, '#1c1c1a', { rot: [Math.PI / 2, yaw, 0] }, 16);
    }
  const [bx, bz] = at(2.12, 0);
  g.rbox(bx, y + 0.2, bz, 0.12, 0.18, 1.7, 0.05, '#4a4a46', { rot: [0, yaw, 0.15] }, 2);
}

/** Gabled suburban house (Kelpskogen): the roof is a prism, eaves at y1. */
function house(ctx: ChunkCtx, b: Building, rng: Rng): void {
  const roofH = Math.min(b.w, b.d) * 0.35;
  const alongX = b.w >= b.d;
  const col = rng.pick(['#6a3a2e', '#4a4a48', '#5a4a3a', '#3e4e4a']);
  ctx.geo('corrugated').prism(b.x, b.y1 - 0.3, b.z, alongX ? b.w + 0.6 : b.d + 0.6, roofH, alongX ? b.d + 0.6 : b.w + 0.6, col, alongX ? 0 : Math.PI / 2);
  // You can stand on the ridge line, roughly.
  ctx.collider(b.x - b.w / 2, b.y0, b.z - b.d / 2, b.x + b.w / 2, b.y1 + roofH * 0.45, b.z + b.d / 2);
  if (rng.chance(0.5)) ctx.box('concrete', b.x + b.w * 0.25, b.y1 - 0.3, b.z, 0.7, roofH + 0.6, 0.7, { color: '#6a5a50' }, false); // chimney
  // Kelp: the suburb is drowning in it.
  for (let k = 0; k < 3; k++) kelp(ctx, b.x + rng.range(-b.w, b.w), b.z + rng.range(-b.d, b.d), b.y0, rng);
}

/** A kelp strand from the bottom towards the surface. */
export function kelp(ctx: ChunkCtx, x: number, z: number, y0: number, rng: Rng): void {
  const h = Math.max(1, -y0 + rng.range(-1.5, 0.8));
  const g = ctx.geo('cloth');
  let cx = x,
    cz = z;
  const segs = Math.max(2, Math.round(h / 1.6));
  for (let k = 0; k < segs; k++) {
    if (GeoBuilder.detail) g.capsule(cx, y0 + ((k + 0.5) * h) / segs, cz, 0.2, Math.max(0.05, h / segs - 0.3), k % 2 ? '#3c5a2a' : '#4a6a30', { rot: [rng.range(-0.15, 0.15), rng.range(0, 3), rng.range(-0.15, 0.15)], scale: [1.4, 1, 0.35] }, 8);
    else g.box(cx, y0 + (k * h) / segs, cz, 0.18, h / segs + 0.05, 0.5, { color: k % 2 ? '#3c5a2a' : '#4a6a30', rotY: rng.range(0, 3) });
    cx += rng.range(-0.3, 0.3);
    cz += rng.range(-0.3, 0.3);
  }
}

/**
 * Glasrevet tower elevator: a door on a ledge just above the waterline, plus
 * a stop on the roof and at every sky bridge that ends at this tower. Each
 * stop is an interactable listing all stops (the Game teleports between them).
 */
function elevator(ctx: ChunkCtx, b: Building, rng: Rng): void {
  const side = rng.int(0, 3);
  const stops: { x: number; y: number; z: number; kind: 'base' | 'bridge' | 'roof' }[] = [];
  const out = (sd: number, dist: number, along = 0): [number, number] =>
    sd === 0 ? [b.x + along, b.z + b.d / 2 + dist] : sd === 1 ? [b.x + along, b.z - b.d / 2 - dist] : sd === 2 ? [b.x + b.w / 2 + dist, b.z + along] : [b.x - b.w / 2 - dist, b.z + along];
  // Base ledge above high tide, reachable by boat or by swimming.
  const ledgeY = 2.4;
  const [lx, lz] = out(side, 1.5);
  const alongX = side < 2;
  ctx.box('concrete', lx, ledgeY - 0.4, lz, alongX ? 4 : 3, 0.4, alongX ? 3 : 4, { color: '#7a7c76' });
  ctx.box('metal', lx, ledgeY - 3.4, lz, 0.3, 3, 0.3, { color: '#3a3c3a' }, false);
  doorPanel(ctx, b, side, ledgeY);
  stops.push({ x: lx, y: ledgeY, z: lz, kind: 'base' });
  for (const br of bridgesTo(b)) {
    const bx = br.x1 + Math.sign(br.x1 - br.x0) * -0.6,
      bz = br.z1 + Math.sign(br.z1 - br.z0) * -0.6;
    stops.push({ x: bx, y: br.y, z: bz, kind: 'bridge' });
  }
  stops.push({ x: b.x, y: b.y1, z: b.z, kind: 'roof' });
  // Elevator machine room on the roof.
  ctx.box('concrete', b.x, b.y1, b.z + 2.2, 3, 2.8, 2.2, { color: '#6e6f68' });
  ctx.box('glowCyan', b.x, b.y1 + 2.4, b.z + 1.09, 0.4, 0.15, 0.02);
  stops.forEach((st, n) => ctx.interactables.push({ id: `elev:${b.seed}:${n}`, kind: 'elevator', x: st.x, y: st.y + 1.2, z: st.z, data: { stops, index: n } }));
}

function doorPanel(ctx: ChunkCtx, b: Building, side: number, y: number): void {
  const along = side < 2;
  const x = side === 2 ? b.x + b.w / 2 + 0.03 : side === 3 ? b.x - b.w / 2 - 0.03 : b.x;
  const z = side === 0 ? b.z + b.d / 2 + 0.03 : side === 1 ? b.z - b.d / 2 - 0.03 : b.z;
  ctx.box('metal', x, y, z, along ? 1.8 : 0.06, 2.4, along ? 0.06 : 1.8, { color: '#4a5258' }, false);
  ctx.box('glowCyan', x, y + 2.5, z, along ? 0.5 : 0.07, 0.12, along ? 0.07 : 0.5, { color: '#fff' }, false);
}

/** Sky bridge deck with railings. */
export function buildBridge(ctx: ChunkCtx, br: SkyBridge): void {
  const alongX = Math.abs(br.x1 - br.x0) > Math.abs(br.z1 - br.z0);
  const len = alongX ? Math.abs(br.x1 - br.x0) : Math.abs(br.z1 - br.z0);
  const cx = (br.x0 + br.x1) / 2,
    cz = (br.z0 + br.z1) / 2;
  const W = 2.6;
  ctx.box('metal', cx, br.y - 0.35, cz, alongX ? len + 0.4 : W, 0.35, alongX ? W : len + 0.4, { color: '#5a6064' });
  for (const s of [-1, 1]) {
    const ox = alongX ? 0 : (s * W) / 2,
      oz = alongX ? (s * W) / 2 : 0;
    ctx.box('metal', cx + ox, br.y, cz + oz, alongX ? len : 0.08, 1.05, alongX ? 0.08 : len, { color: '#7a8084' });
    ctx.box('glowCyan', cx + ox, br.y + 1.05, cz + oz, alongX ? len : 0.06, 0.04, alongX ? 0.06 : len, { color: '#9ff' }, false);
  }
  // Glass canopy every other bridge
  if ((Math.round(br.x0 + br.z0) & 1) === 0) ctx.geo('prop').box(cx, br.y + 2.6, cz, alongX ? len : W + 0.4, 0.06, alongX ? W + 0.4 : len, { color: '#1d2a33' });
}
