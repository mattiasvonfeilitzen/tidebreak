/** Shared building blocks for prefabs (shacks, barrels, flags, benches …). */
import type { ChunkCtx } from './ChunkCtx';
import type { Building } from './City';
import { Rng } from '../core/Rng';
import { GeoBuilder } from '../render/GeoBuilder';
import type { LocationDef } from '../data/types';
import { INTERIOR_AT } from '../data';

export const STREET_Y = -1.0;

export function prefabBuilding(x: number, z: number, w: number, d: number, top: number, variant: Building['variant'], tint: [number, number, number], seed: number, y0 = STREET_Y - 0.3): Building {
  return { x, z, w, d, y0, y1: top, variant, shape: 'box', elevator: false, tint, seed, fireEscape: -1 };
}

/** Corrugated sheet wall segment. */
export function sheet(ctx: ChunkCtx, x: number, y: number, z: number, w: number, h: number, alongX: boolean, color: string, solid = true): void {
  ctx.box('corrugated', x, y, z, alongX ? w : 0.08, h, alongX ? 0.08 : w, { color, jitter: 0.18, uvScale: [2.4, 2.5], bevel: 0 }, solid, 'metal');
}

/** A rooftop shack: four sheet walls with a door gap and a tarp roof. */
export function shack(ctx: ChunkCtx, x: number, y: number, z: number, w: number, d: number, tarp: string, doorSide: 'n' | 's' | 'e' | 'w', wallCol = '#7a5a44'): void {
  const h = 2.5;
  const sides: ['n' | 's' | 'e' | 'w', number, number, number, boolean][] = [
    ['s', x, z + d / 2, w, true],
    ['n', x, z - d / 2, w, true],
    ['e', x + w / 2, z, d, false],
    ['w', x - w / 2, z, d, false],
  ];
  for (const [side, sx, sz, len, ax] of sides) {
    if (side === doorSide) {
      const seg = (len - 1.2) / 2;
      for (const s of [-1, 1]) sheet(ctx, ax ? sx + s * (seg / 2 + 0.6) : sx, y, ax ? sz : sz + s * (seg / 2 + 0.6), seg, h, ax, wallCol);
      sheet(ctx, sx, y + 2.1, sz, 1.2, 0.4, ax, wallCol, false);
    } else sheet(ctx, sx, y, sz, len, h, ax, wallCol);
  }
  ctx.geo('cloth').prism(x, y + h, z, w + 0.6, 0.7, d + 0.6, tarp, 0, 0.18);
  ctx.collider(x - w / 2, y + h, z - d / 2, x + w / 2, y + h + 0.2, z + d / 2, 'cloth');
}

export function planter(ctx: ChunkCtx, x: number, y: number, z: number, w: number, d: number, crop: string): void {
  ctx.box('wood', x, y, z, w, 0.5, d, { color: '#7a5a3a' });
  ctx.geo('prop').box(x, y + 0.5, z, w - 0.2, 0.06, d - 0.2, { color: '#3a2a1a' });
  const rng = new Rng(Math.floor(x * 31 + z * 17));
  for (let i = 0; i < Math.floor(w * d * 1.5); i++) {
    const px = x + rng.range(-w / 2 + 0.2, w / 2 - 0.2),
      pz = z + rng.range(-d / 2 + 0.2, d / 2 - 0.2);
    const ph = rng.range(0.3, 0.7);
    if (GeoBuilder.detail) {
      // A tuft of leaves rather than a green cone.
      for (let l = 0; l < 3; l++) ctx.geo('prop').sphere(px + rng.range(-0.06, 0.06), y + 0.55 + ph * (0.3 + l * 0.22), pz + rng.range(-0.06, 0.06), 0.13 - l * 0.025, crop, { scale: [1, 0.7, 1], jitter: 0.25 }, 7);
    } else ctx.geo('prop').cylinder(px, y + 0.55, pz, 0.12, 0.0, ph, 4, crop);
  }
}

export function barrel(ctx: ChunkCtx, x: number, y: number, z: number, col: string, solid = true): void {
  const g = ctx.geo('metal');
  g.cylinder(x, y, z, 0.35, 0.35, 0.95, 8, col);
  if (GeoBuilder.detail && ctx.inClip(x, z)) {
    // Rolling hoops and the lid rim.
    for (const hy of [0.32, 0.64]) g.torus(x, y + hy, z, 0.355, 0.018, col, { rot: [Math.PI / 2, 0, 0] }, 20);
    g.torus(x, y + 0.94, z, 0.33, 0.022, col, { rot: [Math.PI / 2, 0, 0] }, 20);
    g.cylinder(x + 0.15, y + 0.95, z, 0.04, 0.04, 0.03, 8, '#2a2622');
  }
  if (solid) ctx.collider(x - 0.35, y, z - 0.35, x + 0.35, y + 0.95, z + 0.35, 'metal');
}

export function flag(ctx: ChunkCtx, x: number, y: number, z: number, h: number, cloth: string, stripe: string): void {
  ctx.box('metal', x, y, z, 0.1, h, 0.1, { color: '#555' }, false);
  ctx.box('cloth', x + 0.9, y + h - 1.1, z, 1.8, 1.0, 0.02, { color: cloth }, false);
  ctx.box('cloth', x + 0.9, y + h - 0.7, z + 0.012, 1.8, 0.18, 0.02, { color: stripe }, false);
}

/** A crafting bench prop; the top layout hints at its kind. */
export function benchProp(ctx: ChunkCtx, x: number, y: number, z: number, kind: 'weapon' | 'armor' | 'chem' | 'electronics'): void {
  const top: Record<typeof kind, string> = { weapon: '#4a4a44', armor: '#5a4a3a', chem: '#3a5a5a', electronics: '#33404a' };
  ctx.box('wood', x, y, z, 2.2, 0.95, 0.9, { color: '#6b4a2e' });
  ctx.geo('metal').box(x, y + 0.95, z, 2.2, 0.06, 0.9, { color: top[kind] });
  if (kind === 'weapon') {
    ctx.geo('metal').box(x - 0.5, y + 1.01, z, 0.18, 0.18, 0.4, { color: '#2a2a28' }); // vice
    ctx.geo('metal').box(x + 0.3, y + 1.01, z - 0.1, 0.7, 0.05, 0.12, { color: '#7a7a74' }); // pipe stock
  } else if (kind === 'armor') {
    ctx.geo('metal').cylinder(x + 0.5, y + 1.01, z, 0.18, 0.22, 0.25, 6, '#3a3a36'); // anvil-ish
    ctx.geo('cloth').box(x - 0.4, y + 1.01, z, 0.6, 0.05, 0.5, { color: '#5a4a3a' });
  } else if (kind === 'chem') {
    for (let i = 0; i < 4; i++) ctx.geo('glowCyan').cylinder(x - 0.6 + i * 0.35, y + 1.01, z - 0.1, 0.06, 0.06, 0.22, 6, '#fff');
    ctx.geo('metal').cylinder(x + 0.6, y + 1.01, z, 0.15, 0.15, 0.35, 8, '#6a6a60');
  } else {
    ctx.geo('metal').box(x - 0.3, y + 1.01, z, 0.5, 0.35, 0.35, { color: '#3a3f44' });
    ctx.geo('glowCyan').box(x - 0.3, y + 1.1, z + 0.18, 0.36, 0.2, 0.01);
    ctx.geo('prop').box(x + 0.5, y + 1.01, z, 0.4, 0.04, 0.3, { color: '#2a6a3a' }); // circuit board
  }
  ctx.box('wood', x, y + 0.95, z - 0.47, 2.2, 1.0, 0.06, { color: '#5b4330' }, false); // pegboard
}


/**
 * The outside door of a location's interior (if it has one). 'door' = a door
 * the prefab already drew (only the interactable), 'hatch' = a floor hatch,
 * 'hut' = a small stairwell hut on a roof.
 */
export function entranceDoor(ctx: ChunkCtx, loc: LocationDef, x: number, y: number, z: number, style: 'door' | 'hatch' | 'hut' = 'door'): void {
  const def = INTERIOR_AT.get(loc.id);
  if (!def) return;
  let iy = y + 1.2;
  if (style === 'hatch') {
    ctx.box('metal', x, y, z, 1.4, 0.12, 1.4, { color: '#4a4e50' }, false);
    ctx.box('metal', x, y + 0.12, z + 0.4, 0.5, 0.06, 0.08, { color: '#8a8a80' }, false);
    iy = y + 0.4;
  } else if (style === 'hut') {
    ctx.box('concrete', x, y, z, 3, 2.8, 3, { color: '#6e6f68' });
    ctx.box('prop', x, y, z + 1.51, 1.4, 2.2, 0.02, { color: '#0a0c0e' }, false);
    ctx.box('glowWarm', x, y + 2.35, z + 1.52, 0.3, 0.12, 0.02, {}, false);
    z += 1.7;
  }
  ctx.interactables.push({ id: `door:${def.id}`, kind: 'door', x, y: iy, z, data: { interior: def.id } });
}
