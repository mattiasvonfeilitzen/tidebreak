/**
 * Geometry for procedural buildings and street furniture.
 */
import type { ChunkCtx } from './ChunkCtx';
import { bridgesTo, type Building, type SkyBridge } from './City';
import { Rng } from '../core/Rng';

const PALETTE_TANK = ['#7b4a2e', '#4f5d5f', '#6d6a4e'];
const TARP = ['#2f6f7a', '#a0522d', '#5b7a3a', '#8a7a4a', '#7a3a4a'];

export function buildBuilding(ctx: ChunkCtx, b: Building, withContainers = true): void {
  const rng = new Rng(b.seed);
  const h = b.y1 - b.y0;
  const tint = `rgb(${Math.round(b.tint[0] * 255)},${Math.round(b.tint[1] * 255)},${Math.round(b.tint[2] * 255)})`;
  // Body (facade) – top/bottom skipped; roof slab added separately.
  const facadeKey = (['facade0', 'facade1', 'facade2', 'facade3'] as const)[b.variant];
  ctx.box(facadeKey, b.x, b.y0, b.z, b.w, h - 0.3, b.d, { color: tint, uvScale: [16, 24], skip: { py: true, ny: true } });
  if (b.shape === 'house') return house(ctx, b, rng);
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

  // Roof props
  const roomX = b.w / 2 - 2,
    roomZ = b.d / 2 - 2;
  if (roomX < 1.5 || roomZ < 1.5) return;
  const spot = () => [b.x + rng.range(-roomX, roomX), b.z + rng.range(-roomZ, roomZ)] as const;
  if (b.shape === 'warehouse') {
    // Saw-tooth roof lights and stacked shipping containers.
    const n = Math.max(1, Math.floor(b.d / 6));
    for (let k = 0; k < n; k++) ctx.geo('metal').prism(b.x, b.y1, b.z - b.d / 2 + 3 + k * 6, b.w - 1.5, 1.4, 2.6, '#5a5e5a');
    if (rng.chance(0.6)) {
      const [cx, cz] = spot();
      const cols = ['#8a3a2a', '#2a5a7a', '#3a6a3a', '#a07a2a'];
      for (let k = 0; k < rng.int(1, 3); k++) ctx.box('metal', cx, b.y1 + k * 2.6, cz, 6, 2.6, 2.5, { color: rng.pick(cols), jitter: 0.1 }, true, 'metal');
    }
  }
  if (rng.chance(0.6)) {
    const [sx, sz] = spot();
    // stair hut with door
    ctx.box('concrete', sx, b.y1, sz, 3, 2.6, 3.2, { color: '#6e6f68', uvScale: [4, 4], jitter: 0.05 });
    ctx.box('metal', sx, b.y1, sz + 1.61, 1.0, 2.0, 0.04, { color: '#4a3a30' }, false);
  }
  if (rng.chance(0.45)) {
    const [tx, tz] = spot();
    const col = rng.pick(PALETTE_TANK);
    for (const [lx, lz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]] as const) ctx.box('metal', tx + lx, b.y1, tz + lz, 0.15, 2.2, 0.15, { color: '#3a3a36' }, false);
    ctx.geo('metal').cylinder(tx, b.y1 + 2.2, tz, 1.4, 1.4, 2.4, 8, col);
    ctx.geo('metal').cylinder(tx, b.y1 + 4.6, tz, 1.45, 0.2, 0.8, 8, col);
    ctx.collider(tx - 1.2, b.y1, tz - 1.2, tx + 1.2, b.y1 + 5.2, tz + 1.2, 'metal');
  }
  const ac = rng.int(0, 3);
  for (let i = 0; i < ac; i++) {
    const [ax, az] = spot();
    ctx.box('metal', ax, b.y1, az, 1.4, 1.0, 1.0, { color: '#8a8f8c', jitter: 0.1 });
    ctx.geo('prop').cylinder(ax, b.y1 + 1.0, az, 0.35, 0.35, 0.05, 8, '#222');
  }
  if (rng.chance(0.35)) {
    const [ax, az] = spot();
    ctx.geo('metal').cylinder(ax, b.y1, az, 0.06, 0.03, rng.range(4, 9), 4, '#555');
  }
  if (rng.chance(0.3)) {
    // collapsed solar panel rack
    const [ax, az] = spot();
    ctx.box('metal', ax, b.y1 + 0.4, az, 2.4, 0.08, 1.4, { color: '#1d2a3a', rotY: rng.range(0, 3) });
  }
  if (rng.chance(0.25)) {
    // abandoned tarp shelter
    const [ax, az] = spot();
    const col = rng.pick(TARP);
    for (const [lx, lz] of [[-1.2, -1], [1.2, -1], [-1.2, 1], [1.2, 1]] as const) ctx.box('wood', ax + lx, b.y1, az + lz, 0.1, 1.9, 0.1, { color: '#6b5236' }, false);
    ctx.geo('cloth').prism(ax, b.y1 + 1.9, az, 2.6, 0.5, 2.2, col);
  }
  if (withContainers && rng.chance(0.3)) {
    const [cx, cz] = spot();
    ctx.containers.push({ id: `pc:${b.seed}`, loot: rng.chance(0.8) ? 'junk_small' : 'crate', x: cx, y: b.y1, z: cz, yaw: rng.range(0, Math.PI), kind: 'crate' });
  }
  if (b.fireEscape >= 0) fireEscape(ctx, b, b.fireEscape);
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
    ctx.collider(rx - (along ? rl / 2 : 0.05), baseY, rz - (along ? 0.05 : rl / 2), rx + (along ? rl / 2 : 0.05), baseY + flightRise + 1, rz + (along ? 0.05 : rl / 2), 'metal');
  }
  // ground platform at the bottom so the first step is reachable from the street
  const gx = along ? b.x + start - 0.7 : wall + sgn * out;
  const gz = along ? wall + sgn * out : b.z + start - 0.7;
  ctx.box('metal', gx, b.y0, gz, 1.4, 0.3, 1.4, { color: col });
}

export function streetProps(ctx: ChunkCtx, i: number, j: number, x0: number, z0: number, streetY: number): void {
  const rng = new Rng(i * 92821 + j * 68917 + 5);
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
      const col = rng.pick(['#7a2e2a', '#2e4a6a', '#6a6a5a', '#3a5a3a', '#8a7a5a']);
      ctx.box('metal', x, streetY - 0.15, z, 4.2, 0.9, 1.8, { color: col, rotY: yaw, jitter: 0.15 });
      ctx.box('metal', x, streetY + 0.75, z, 2.2, 0.7, 1.6, { color: col, rotY: yaw, jitter: 0.2 }, false);
      ctx.geo('prop').box(x, streetY + 0.8, z, 2.0, 0.5, 1.62, { color: '#16202a', rotY: yaw });
    } else if (kind < 0.7) {
      // tilted street lamp
      const tilt = rng.range(-0.25, 0.25);
      const g = ctx.geo('metal');
      g.box(x, streetY, z, 0.18, 6, 0.18, { color: '#3d4442', rotY: tilt });
      g.box(x + 0.6, streetY + 5.9, z, 1.3, 0.12, 0.25, { color: '#3d4442', rotY: tilt });
      ctx.collider(x - 0.15, streetY, z - 0.15, x + 0.15, streetY + 6, z + 0.15, 'metal');
    } else if (kind < 0.85) {
      // bus stop shelter roof poking out
      ctx.box('metal', x, streetY, z, 3.2, 2.4, 0.1, { color: '#4a5a5a' });
      ctx.box('metal', x, streetY + 2.4, z + 0.6, 3.4, 0.1, 1.4, { color: '#5a6a68' });
    } else {
      // road barrier
      ctx.box('concrete', x, streetY, z, 2.4, 0.9, 0.6, { color: '#a59a80', rotY: rng.range(0, 3) });
    }
  }
}

/** Gabled suburban house (Kelpskogen): the roof is a prism, eaves at y1. */
function house(ctx: ChunkCtx, b: Building, rng: Rng): void {
  const roofH = Math.min(b.w, b.d) * 0.35;
  const alongX = b.w >= b.d;
  const col = rng.pick(['#6a3a2e', '#4a4a48', '#5a4a3a', '#3e4e4a']);
  ctx.geo('metal').prism(b.x, b.y1 - 0.3, b.z, alongX ? b.w + 0.6 : b.d + 0.6, roofH, alongX ? b.d + 0.6 : b.w + 0.6, col, alongX ? 0 : Math.PI / 2);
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
    g.box(cx, y0 + (k * h) / segs, cz, 0.18, h / segs + 0.05, 0.5, { color: k % 2 ? '#3c5a2a' : '#4a6a30', rotY: rng.range(0, 3) });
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
