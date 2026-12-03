/**
 * Settlement buildables drawn into a ChunkCtx (geometry + colliders).
 * Local space: base at y = 0, centred on x/z, "front" facing +Z.
 * `rot` rotates around Y; offsets are rotated so props stay assembled.
 */
import type { ChunkCtx, MatKey } from '../../world/ChunkCtx';
import type { BuildableDef } from '../../data/types';

export function drawBuildable(ctx: ChunkCtx, def: BuildableDef, x: number, y: number, z: number, rot: number, solid = true): void {
  const c = Math.cos(rot),
    s = Math.sin(rot);
  /** Box at local offset (lx, ly, lz) – base at ly. */
  const B = (key: MatKey, lx: number, ly: number, lz: number, w: number, h: number, d: number, color: string, isSolid = false, jitter = 0.1) => {
    const wx = x + lx * c + lz * s,
      wz = z - lx * s + lz * c;
    ctx.box(key, wx, y + ly, wz, w, h, d, { color, rotY: rot, jitter }, solid && isSolid, key);
  };
  const Cyl = (lx: number, ly: number, lz: number, r: number, h: number, color: string, key: MatKey = 'metal', r2 = r) => {
    ctx.geo(key).cylinder(x + lx * c + lz * s, y + ly, z - lx * s + lz * c, r, r2, h, 8, color);
  };
  const [W, H, D] = def.size;
  switch (def.model) {
    case 'floor_wood':
      B('wood', 0, -0.2, 0, W, 0.2, D, '#8a6a44', true, 0.15);
      break;
    case 'floor_metal':
      B('metal', 0, -0.2, 0, W, 0.2, D, '#6a6e70', true, 0.2);
      break;
    case 'wall_wood':
      B('wood', 0, 0, 0, W, H, 0.16, '#7a5a3a', true, 0.2);
      break;
    case 'wall_metal':
      B('metal', 0, 0, 0, W, H, 0.1, '#7a6a5a', true, 0.25);
      break;
    case 'doorway_wood':
      B('wood', -0.8, 0, 0, 0.4, H, 0.16, '#7a5a3a', true);
      B('wood', 0.8, 0, 0, 0.4, H, 0.16, '#7a5a3a', true);
      B('wood', 0, 2.2, 0, 1.2, H - 2.2, 0.16, '#6a4a2a', true);
      break;
    case 'stairs_wood': {
      const n = 8;
      for (let i = 0; i < n; i++) B('wood', 0, (i * H) / n, -D / 2 + (i + 0.5) * (D / n), W * 0.9, H / n, D / n, '#8a6a44', true, 0.1);
      B('wood', -W / 2 + 0.05, 0, 0, 0.1, 0.2, D, '#5b4330');
      break;
    }
    case 'roof_tarp':
      B('cloth', 0, 2.5, 0, W, 0.06, D, '#3d6670', true);
      for (const [px, pz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]] as const) B('wood', px, 0, pz, 0.1, 2.5, 0.1, '#5b4330');
      break;
    case 'pier_floater':
      B('wood', 0, -0.15, 0, W, 0.2, D, '#7a5a3a', true);
      Cyl(-0.6, -0.65, -0.6, 0.28, 0.5, '#2a4a5a');
      Cyl(0.6, -0.65, 0.6, 0.28, 0.5, '#8a3a2a');
      break;
    case 'railing':
      B('wood', 0, 0.9, 0, W, 0.08, 0.08, '#6b4a2e', true);
      for (const px of [-0.95, 0, 0.95]) B('wood', px, 0, 0, 0.08, 1, 0.08, '#5b4330', true);
      break;
    case 'bed_simple':
      B('wood', 0, 0, 0, W, 0.3, D, '#6b4a2e', true);
      B('cloth', 0, 0.3, 0.1, W * 0.95, 0.15, D * 0.85, '#7a7a6a');
      B('cloth', 0, 0.45, -D / 2 + 0.25, W * 0.7, 0.1, 0.35, '#d0c8b0');
      break;
    case 'sleeping_bag':
      B('cloth', 0, 0, 0, W, 0.18, D, '#4a6a3a', false, 0.2);
      break;
    case 'chair':
      B('wood', 0, 0.42, 0, 0.5, 0.06, 0.5, '#7a5a3a', true);
      for (const [px, pz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]] as const) B('wood', px, 0, pz, 0.05, 0.42, 0.05, '#5b4330');
      B('wood', 0, 0.48, -0.22, 0.5, 0.45, 0.05, '#7a5a3a');
      break;
    case 'table':
      B('wood', 0, 0.74, 0, W, 0.06, D, '#7a5a3a', true);
      for (const [px, pz] of [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]] as const) B('wood', px, 0, pz, 0.07, 0.74, 0.07, '#5b4330');
      break;
    case 'storage_crate':
      B('wood', 0, 0, 0, W, H, D, '#8a6a40', true, 0.2);
      B('metal', 0, H - 0.05, 0, W + 0.02, 0.06, D + 0.02, '#6a6a60');
      break;
    case 'rain_collector':
      Cyl(0, 0, 0, 0.45, 1.0, '#2f5a6a');
      ctx.geo('cloth').cylinder(x, y + 1.0, z, 0.2, 0.75, 0.55, 8, '#4a7a8a');
      for (const [px, pz] of [[-0.6, -0.6], [0.6, 0.6]] as const) B('wood', px, 0, pz, 0.06, 1.6, 0.06, '#5b4330');
      ctx.collider(x - 0.5, y, z - 0.5, x + 0.5, y + 1.0, z + 0.5, 'metal');
      break;
    case 'bench_weapon':
    case 'bench_armor':
    case 'bench_chem':
    case 'bench_electronics': {
      B('wood', 0, 0, 0, W, 0.95, D, '#6b4a2e', true);
      const top: Record<string, string> = { bench_weapon: '#4a4a44', bench_armor: '#5a4a3a', bench_chem: '#3a5a5a', bench_electronics: '#33404a' };
      B('metal', 0, 0.95, 0, W, 0.06, D, top[def.model]!);
      if (def.model === 'bench_chem') for (let i = 0; i < 3; i++) Cyl(-0.5 + i * 0.35, 1.01, -0.1, 0.06, 0.22, '#9adada');
      else if (def.model === 'bench_electronics') B('glowCyan', -0.3, 1.01, 0, 0.4, 0.25, 0.02, '#fff');
      else B('metal', -0.5, 1.01, 0, 0.18, 0.18, 0.4, '#2a2a28');
      break;
    }
    case 'cooking_station':
      Cyl(0, 0, 0, 0.4, 0.7, '#5a3a2a');
      B('metal', 0, 0.7, 0, 0.9, 0.04, 0.9, '#2a2a28');
      ctx.collider(x - 0.45, y, z - 0.45, x + 0.45, y + 0.75, z + 0.45, 'metal');
      break;
    case 'detox_station':
      B('metal', 0, 0, 0, W, 1.1, D, '#5a6a5a', true);
      Cyl(-0.25, 1.1, 0, 0.22, 0.7, '#7a9a7a');
      Cyl(0.3, 1.1, 0, 0.1, 0.5, '#8a8a80');
      B('glowCyan', 0, 0.75, D / 2 + 0.01, 0.4, 0.12, 0.02, '#fff');
      break;
    case 'purifier':
      B('metal', 0, 0, 0, W, 1.2, D, '#4a6a6a', true);
      Cyl(-0.4, 1.2, 0, 0.25, 0.6, '#6a8a8a');
      Cyl(0.4, 1.2, 0, 0.12, 0.4, '#8a8a80');
      B('glowCyan', 0, 0.8, D / 2 + 0.01, 0.3, 0.1, 0.02, '#fff');
      break;
    case 'kelp_planter':
    case 'potato_planter': {
      B('wood', 0, 0, 0, W, 0.4, D, '#6b4a2e', true);
      B('cloth', 0, 0.4, 0, W * 0.92, 0.05, D * 0.85, '#3a2a1e');
      const green = def.model === 'kelp_planter' ? '#3a6a4a' : '#5a8a3a';
      for (let i = 0; i < 4; i++) B('prop', -0.7 + i * 0.46, 0.42, 0, 0.18, def.model === 'kelp_planter' ? 0.55 : 0.3, 0.18, green, false, 0.3);
      break;
    }
    case 'generator_small':
      B('metal', 0, 0, 0, W, 0.8, D, '#8a6a2a', true, 0.2);
      Cyl(0.35, 0.8, 0, 0.06, 0.4, '#333');
      B('glowRed', -0.3, 0.6, D / 2 + 0.01, 0.1, 0.06, 0.02, '#fff');
      break;
    case 'lamp_oil':
      B('metal', 0, 0, 0, 0.08, 1.5, 0.08, '#444');
      B('glowWarm', 0, 1.5, 0, 0.22, 0.28, 0.22, '#fff');
      ctx.light({ x, y: y + 1.65, z, color: '#ffb060', intensity: 3, distance: 9, flicker: true });
      break;
    case 'light_string':
      B('wood', 0, 0, 0, 0.12, 2.5, 0.12, '#5b4330');
      for (let i = 0; i < 5; i++) B('glowWarm', 0.2 + i * 0.3, 2.3 - Math.sin((i / 4) * Math.PI) * 0.3, 0, 0.1, 0.12, 0.1, '#fff');
      ctx.light({ x, y: y + 2.3, z, color: '#ffc27a', intensity: 2, distance: 8 });
      break;
    case 'barricade':
      B('metal', 0, 0, 0, W, H, 0.3, '#5a5a52', true, 0.3);
      B('wood', 0, 0.3, 0.2, W * 1.05, 0.15, 0.1, '#6b4a2e');
      break;
    case 'guard_post':
      for (const [px, pz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]] as const) B('wood', px, 0, pz, 0.14, 2.2, 0.14, '#5b4330', true);
      B('wood', 0, 2.2, 0, W, 0.12, D, '#7a5a3a', true);
      B('metal', 0, 2.32, 0.75, W, 0.8, 0.08, '#6a6a60', true);
      ctx.geo('cloth').prism(x, y + 3.1, z, W + 0.2, 0.5, D + 0.2, '#6a3a2a', rot);
      break;
    case 'flag_flottan':
      B('metal', 0, 0, 0, 0.08, H, 0.08, '#555');
      B('cloth', 0.75, H - 1.0, 0, 1.4, 0.8, 0.02, '#2a4a7a');
      B('cloth', 0.75, H - 0.68, 0.012, 1.4, 0.14, 0.02, '#e8e8e0');
      break;
    case 'planter_flowers':
      B('wood', 0, 0, 0, W, 0.35, D, '#6b4a2e', true);
      for (let i = 0; i < 5; i++) B('prop', -0.4 + i * 0.2, 0.35, 0, 0.12, 0.2 + (i % 2) * 0.1, 0.12, ['#c84a4a', '#e0c040', '#c070c0'][i % 3]!, false, 0.3);
      break;
    default:
      B('prop', 0, 0, 0, W, H, D, '#888', true);
  }
}
