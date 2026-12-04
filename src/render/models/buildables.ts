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
    // ------------------------------------------------ phase 5 structures
    case 'wall_window':
      B('wood', -0.75, 0, 0, 0.5, H, 0.16, '#7a5a3a', true, 0.2);
      B('wood', 0.75, 0, 0, 0.5, H, 0.16, '#7a5a3a', true, 0.2);
      B('wood', 0, 0, 0, 1.0, 1.0, 0.16, '#7a5a3a', true, 0.2);
      B('wood', 0, 2.0, 0, 1.0, H - 2.0, 0.16, '#6a4a2a', true);
      B('prop', 0, 1.0, 0, 1.0, 1.0, 0.04, '#8fb0bc', true, 0.05);
      B('wood', 0, 1.48, 0.03, 1.0, 0.05, 0.05, '#5b4330');
      B('wood', 0, 0.96, 0.1, 1.1, 0.06, 0.2, '#5b4330');
      break;
    case 'door_wood':
      B('wood', -0.8, 0, 0, 0.4, H, 0.16, '#7a5a3a', true);
      B('wood', 0.8, 0, 0, 0.4, H, 0.16, '#7a5a3a', true);
      B('wood', 0, 2.2, 0, 1.2, H - 2.2, 0.16, '#6a4a2a', true);
      // Leaf standing open on its hinge, so the doorway stays passable.
      B('wood', -0.57, 0.02, 0.46, 0.06, 2.12, 0.9, '#8a5a32', false, 0.15);
      B('metal', -0.52, 1.0, 0.8, 0.05, 0.05, 0.1, '#c8b060');
      break;
    case 'stairs_metal': {
      const n = 8;
      for (let i = 0; i < n; i++) B('metal', 0, (i * H) / n, -D / 2 + (i + 0.5) * (D / n), W * 0.86, H / n, D / n, i % 2 ? '#5e6266' : '#686c70', true, 0.08);
      for (const sx of [-1, 1]) {
        B('metal', (sx * W) / 2 - sx * 0.04, 0, 0, 0.06, 0.25, D, '#4a4e52');
        for (let i = 0; i < 3; i++) B('metal', (sx * W) / 2 - sx * 0.04, (i * H) / 3 + 0.3, -D / 2 + (i + 0.5) * (D / 3), 0.05, 1.0, 0.05, '#4a4e52');
        B('metal', (sx * W) / 2 - sx * 0.04, H * 0.5 + 0.9, 0, 0.05, 0.05, D, '#8a8e90');
      }
      break;
    }
    case 'ladder': {
      // A steep ship's ladder: narrow treads the player can step up.
      const n = 7;
      for (let i = 0; i < n; i++) B('wood', 0, (i * H) / n, -D / 2 + (i + 0.5) * (D / n), 0.8, H / n, D / n, '#8a6a44', true, 0.1);
      for (const sx of [-0.45, 0.45]) B('wood', sx, 0, 0, 0.08, H + 0.9, D * 0.95, '#5b4330', false, 0.1);
      break;
    }
    case 'pier_floater_large':
      B('wood', 0, -0.15, 0, W, 0.22, D, '#7a5a3a', true, 0.15);
      for (let i = -1; i <= 1; i += 2) B('wood', i * 0.9, 0.07, 0, 0.12, 0.03, D, '#6a4a2a');
      for (const [px, pz] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]] as const) Cyl(px, -0.75, pz, 0.42, 0.6, px * pz > 0 ? '#2a4a5a' : '#8a3a2a');
      for (const [px, pz] of [[-1.9, -1.9], [1.9, 1.9]] as const) B('wood', px, 0.07, pz, 0.18, 0.5, 0.18, '#5b4330');
      break;
    case 'roof_metal':
      B('metal', 0, 2.5, 0, W + 0.1, 0.06, D + 0.1, '#7a6a5a', true, 0.3);
      for (let i = 0; i < 4; i++) B('metal', -0.75 + i * 0.5, 2.56, 0, 0.06, 0.04, D + 0.1, '#6a5a4a');
      for (const [px, pz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]] as const) B('metal', px, 0, pz, 0.1, 2.5, 0.1, '#55595c');
      break;
    // ------------------------------------------------ food & water
    case 'mushroom_planter':
      for (let k = 0; k < 3; k++) {
        B('wood', 0, k * 0.4, 0, W, 0.06, D, '#6b4a2e', k === 0);
        for (let i = 0; i < 4; i++) B('prop', -0.55 + i * 0.37, k * 0.4 + 0.06, (i % 2) * 0.2 - 0.1, 0.16, 0.12, 0.16, i % 2 ? '#d8c8a0' : '#b89a70', false, 0.3);
      }
      for (const [px, pz] of [[-0.75, -0.45], [0.75, -0.45], [-0.75, 0.45], [0.75, 0.45]] as const) B('wood', px, 0, pz, 0.06, H, 0.06, '#5b4330');
      B('cloth', 0, H - 0.04, 0, W + 0.1, 0.04, D + 0.1, '#2a2a26');
      ctx.collider(x - W / 2, y, z - D / 2, x + W / 2, y + H, z + D / 2, 'wood');
      break;
    case 'water_pump':
      B('metal', 0, 0, 0, W, 0.9, D, '#3f5a62', true, 0.2);
      Cyl(0, 0.9, 0, 0.3, 0.5, '#5a7a80');
      B('metal', 0.2, 1.1, 0, 0.9, 0.12, 0.12, '#6a6a60');
      B('metal', -0.45, 0, D / 2 + 0.2, 0.12, 0.12, 0.6, '#2a2a28');
      B('glowCyan', 0.3, 0.6, D / 2 + 0.01, 0.2, 0.08, 0.02, '#fff');
      break;
    case 'purifier_large':
      B('metal', 0, 0, 0, W, 1.4, D, '#4a6a70', true, 0.15);
      Cyl(-0.7, 1.4, 0, 0.45, 0.9, '#6a8a90');
      Cyl(0.4, 1.4, -0.2, 0.3, 0.7, '#8a9a98');
      Cyl(0.9, 1.4, 0.3, 0.15, 0.95, '#b0b8b0');
      B('glowCyan', 0, 0.95, D / 2 + 0.01, 1.4, 0.12, 0.02, '#fff');
      B('metal', 0, 0.4, D / 2 + 0.1, 1.8, 0.12, 0.12, '#2a3a3a');
      break;
    // ------------------------------------------------ power
    case 'solar_panel':
      B('metal', -0.7, 0, 0, 0.08, 0.8, 0.08, '#55595c');
      B('metal', 0.7, 0, 0, 0.08, 0.8, 0.08, '#55595c');
      B('metal', -0.7, 0, -0.5, 0.08, 1.25, 0.08, '#55595c');
      B('metal', 0.7, 0, -0.5, 0.08, 1.25, 0.08, '#55595c');
      for (let k = 0; k < 3; k++) B('prop', 0, 0.85 + k * 0.17, 0.3 - k * 0.32, W, 0.05, 0.34, k % 2 ? '#1d2c40' : '#22344a', false, 0.05);
      ctx.collider(x - W / 2, y, z - D / 2, x + W / 2, y + 1.1, z + D / 2, 'metal');
      break;
    case 'wind_turbine':
      Cyl(0, 0, 0, 0.12, H - 0.5, '#8a8e90', 'metal', 0.07);
      B('metal', 0, H - 0.6, 0, 0.3, 0.3, 0.6, '#6a6e70');
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        B('prop', Math.cos(a) * 0.55, H - 0.45 + Math.sin(a) * 0.55, 0.32, 0.12, 0.12, 0.03, '#d8d4c8');
        B('prop', Math.cos(a) * 1.0, H - 0.45 + Math.sin(a) * 1.0, 0.32, 0.16, 0.16, 0.03, '#d8d4c8');
      }
      B('metal', 0, H - 0.6, -0.55, 0.04, 0.4, 0.5, '#b03a2a');
      ctx.collider(x - 0.2, y, z - 0.2, x + 0.2, y + H - 0.5, z + 0.2, 'metal');
      break;
    case 'tidal_turbine':
      // Float collar with the rotor hanging under the waterline.
      B('metal', 0, -0.1, 0, W, 0.3, D, '#4a5a5a', true, 0.15);
      Cyl(0, -1.4, 0, 0.35, 1.3, '#3a4a4a');
      for (let k = 0; k < 4; k++) B('metal', [0.6, 0, -0.6, 0][k]!, -1.1, [0, 0.6, 0, -0.6][k]!, k % 2 ? 0.08 : 0.9, 0.08, k % 2 ? 0.9 : 0.08, '#8a7a3a');
      B('metal', 0, 0.2, 0, 0.7, 0.8, 0.7, '#5a6a6a', true);
      B('glowCyan', 0, 0.7, 0.36, 0.3, 0.08, 0.02, '#fff');
      B('metal', 0.8, 0.2, 0.8, 0.12, 0.9, 0.12, '#c8a030');
      break;
    case 'generator_corecell':
      B('metal', 0, 0, 0, W, 1.0, D, '#3a3e44', true, 0.1);
      Cyl(0, 1.0, 0, 0.35, 0.5, '#5a6068');
      B('glowCyan', 0, 1.5, 0, 0.25, 0.12, 0.25, '#fff');
      B('glowCyan', 0, 0.55, D / 2 + 0.01, 0.9, 0.08, 0.02, '#fff');
      B('metal', -0.6, 1.0, 0, 0.2, 0.4, 0.8, '#c8b040');
      ctx.light({ x, y: y + 1.6, z, color: '#60f0ff', intensity: 1.5, distance: 6 });
      break;
    case 'power_pole':
      B('wood', 0, 0, 0, 0.2, H, 0.2, '#5b4330', true, 0.1);
      B('wood', 0, H - 0.6, 0, 1.4, 0.1, 0.12, '#5b4330');
      for (const px of [-0.6, 0, 0.6]) B('prop', px, H - 0.5, 0, 0.06, 0.14, 0.06, '#d8d0c0');
      B('prop', 0.6, H - 1.6, 0.5, 0.02, 1.1, 0.02, '#202020');
      break;
    // ------------------------------------------------ light
    case 'lantern':
      B('metal', 0, 0, 0, 0.26, 0.04, 0.26, '#3a3a36');
      B('glowWarm', 0, 0.04, 0, 0.18, 0.28, 0.18, '#fff');
      B('metal', 0, 0.32, 0, 0.24, 0.06, 0.24, '#3a3a36');
      B('metal', 0, 0.38, 0, 0.03, 0.1, 0.03, '#3a3a36');
      ctx.light({ x, y: y + 0.3, z, color: '#ffb060', intensity: 1.6, distance: 6, flicker: true });
      break;
    case 'floodlight':
      for (const [px, pz] of [[-0.3, -0.3], [0.3, -0.3], [0, 0.3]] as const) B('metal', px, 0, pz, 0.07, H - 0.4, 0.07, '#55595c');
      B('metal', 0, H - 0.45, 0, 0.7, 0.5, 0.35, '#3a3e40');
      B('glowWarm', 0, H - 0.4, 0.18, 0.6, 0.4, 0.02, '#fff');
      ctx.light({ x: x + Math.sin(rot) * 1.5, y: y + H - 0.3, z: z + Math.cos(rot) * 1.5, color: '#fff2d8', intensity: 5, distance: 22 });
      ctx.collider(x - 0.35, y, z - 0.35, x + 0.35, y + H, z + 0.35, 'metal');
      break;
    // ------------------------------------------------ defense
    case 'turret_harpoon':
      B('wood', 0, 0, 0, W, 0.9, D, '#5b4330', true, 0.2);
      Cyl(0, 0.9, 0, 0.3, 0.5, '#4a4e50');
      B('metal', 0, 1.4, 0.2, 0.3, 0.3, 1.4, '#6a6e70', true);
      B('metal', 0, 1.47, 1.05, 0.06, 0.06, 0.5, '#c8c0a8');
      B('metal', 0, 1.25, -0.3, 1.0, 0.1, 0.1, '#3a3a36');
      B('cloth', 0, 1.7, -0.4, 0.04, 0.4, 0.6, '#8a2a1a');
      break;
    case 'turret_autocannon':
      B('metal', 0, 0, 0, W, 0.4, D, '#4a4e52', true, 0.1);
      Cyl(0, 0.4, 0, 0.45, 0.9, '#5a5e62');
      B('metal', 0, 1.3, 0, 0.9, 0.7, 1.0, '#6a6e64', true, 0.1);
      for (const px of [-0.18, 0.18]) B('metal', px, 1.55, 0.95, 0.1, 0.1, 1.0, '#2a2a2a');
      B('glowRed', 0.3, 1.8, 0.51, 0.1, 0.06, 0.02, '#fff');
      B('metal', -0.35, 2.0, -0.2, 0.06, 0.4, 0.06, '#8a8e90');
      break;
    case 'alarm_siren':
      B('metal', 0, 0, 0, 0.12, H - 0.5, 0.12, '#55595c', true);
      Cyl(0, H - 0.5, 0, 0.18, 0.3, '#b03a2a');
      B('metal', 0, H - 0.45, 0.2, 0.5, 0.2, 0.3, '#8a8e90');
      B('glowRed', 0, H - 0.2, 0, 0.16, 0.12, 0.16, '#fff');
      B('metal', 0, 0.9, 0.1, 0.25, 0.35, 0.12, '#6a6a60');
      break;
    // ------------------------------------------------ furniture
    case 'bunk_bed':
      for (const [px, pz] of [[-0.45, -0.95], [0.45, -0.95], [-0.45, 0.95], [0.45, 0.95]] as const) B('wood', px, 0, pz, 0.08, H, 0.08, '#5b4330', true);
      for (const ly of [0.3, 1.25]) {
        B('wood', 0, ly, 0, W, 0.08, D, '#6b4a2e', true);
        B('cloth', 0, ly + 0.08, 0.1, W * 0.9, 0.14, D * 0.85, ly < 1 ? '#6a6a5a' : '#5a6a7a');
        B('cloth', 0, ly + 0.22, -D / 2 + 0.25, W * 0.6, 0.08, 0.3, '#d0c8b0');
      }
      for (let i = 0; i < 3; i++) B('wood', W / 2, 0.55 + i * 0.3, D / 2 - 0.2, 0.04, 0.04, 0.3, '#5b4330');
      break;
    case 'recruit_radio':
      B('wood', 0, 0, 0, W, 0.8, D, '#6b4a2e', true);
      B('metal', 0, 0.8, 0, 0.7, 0.4, 0.4, '#3a4038', true);
      B('glowWarm', -0.15, 0.95, 0.21, 0.2, 0.08, 0.02, '#fff');
      for (const px of [0.12, 0.24]) B('prop', px, 0.92, 0.21, 0.06, 0.06, 0.02, '#c8c0a8');
      B('metal', 0.3, 1.2, -0.1, 0.03, H - 1.2, 0.03, '#9a9a90');
      B('metal', 0.3, H - 0.4, -0.1, 0.5, 0.03, 0.03, '#9a9a90');
      B('glowRed', 0.3, H, -0.1, 0.07, 0.07, 0.07, '#fff');
      break;
    case 'market_stall':
      B('wood', 0, 0, 0.3, W, 0.95, 0.7, '#6b4a2e', true);
      for (const [px, pz] of [[-1.1, 0.6], [1.1, 0.6], [-1.1, -0.7], [1.1, -0.7]] as const) B('wood', px, 0, pz, 0.1, H - 0.1, 0.1, '#5b4330');
      B('cloth', 0, H - 0.1, -0.05, W + 0.3, 0.06, D + 0.4, '#b0602a', false, 0.25);
      for (let i = 0; i < 3; i++) B('cloth', -0.8 + i * 0.8, H - 0.35, D / 2 + 0.15, 0.8, 0.25, 0.02, i % 2 ? '#e0d0a0' : '#b0602a');
      B('prop', -0.6, 0.95, 0.3, 0.4, 0.25, 0.35, '#3a6a4a');
      B('prop', 0.5, 0.95, 0.25, 0.3, 0.35, 0.3, '#8a3a2a');
      break;
    case 'clinic_bed':
      B('metal', 0, 0, 0, W, 0.55, D, '#c8ccc8', true, 0.1);
      B('cloth', 0, 0.55, 0.1, W * 0.95, 0.12, D * 0.85, '#e0e4e0');
      B('cloth', 0, 0.67, -D / 2 + 0.25, W * 0.7, 0.1, 0.3, '#f0f0ea');
      B('metal', 0.6, 0, -D / 2 + 0.2, 0.04, H + 0.6, 0.04, '#9a9a96');
      B('prop', 0.6, H + 0.3, -D / 2 + 0.2, 0.12, 0.22, 0.05, '#c8e0e8');
      B('cloth', 0, 0.68, 0.3, 0.3, 0.02, 0.3, '#c83a2a');
      break;
    case 'bar_counter':
      B('wood', 0, 0, 0, W, H - 0.05, D, '#5a3a22', true, 0.15);
      B('wood', 0, H - 0.05, 0, W + 0.1, 0.06, D + 0.1, '#8a6a44');
      for (let i = 0; i < 5; i++) Cyl(-0.9 + i * 0.4, H + 0.01, -0.15, 0.05, 0.25, ['#3a6a4a', '#8a5a2a', '#c8c0a8'][i % 3]!, 'prop');
      B('metal', 0, 0.15, D / 2 + 0.12, W, 0.05, 0.05, '#b09a5a');
      break;
    case 'shelf':
      for (const px of [-W / 2 + 0.03, W / 2 - 0.03]) B('wood', px, 0, 0, 0.05, H, D, '#5b4330', true);
      for (let k = 0; k < 4; k++) B('wood', 0, 0.1 + k * 0.55, 0, W, 0.04, D, '#7a5a3a', true);
      for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) B('prop', -0.4 + i * 0.4, 0.14 + k * 0.55, 0, 0.18, 0.15 + ((i + k) % 2) * 0.1, 0.2, ['#3a5a6a', '#8a6a3a', '#6a3a3a', '#c8c0a8'][(i + k) % 4]!, false, 0.3);
      break;
    case 'bench_seat':
      B('wood', 0, 0.42, 0, W, 0.06, D, '#7a5a3a', true, 0.15);
      for (const px of [-0.75, 0.75]) B('wood', px, 0, 0, 0.08, 0.42, D * 0.8, '#5b4330');
      break;
    // ------------------------------------------------ decor
    case 'potted_plant':
      Cyl(0, 0, 0, 0.18, 0.35, '#8a4a2a', 'prop', 0.22);
      for (let i = 0; i < 5; i++) B('prop', Math.cos(i * 1.3) * 0.12, 0.35 + i * 0.12, Math.sin(i * 1.3) * 0.12, 0.28 - i * 0.03, 0.16, 0.28 - i * 0.03, i % 2 ? '#3f7a3a' : '#5a8a3a', false, 0.3);
      ctx.collider(x - 0.22, y, z - 0.22, x + 0.22, y + 0.4, z + 0.22, 'prop');
      break;
    case 'rug':
      B('cloth', 0, 0, 0, W, 0.025, D, '#7a3a2a', false, 0.1);
      B('cloth', 0, 0.026, 0, W * 0.8, 0.005, D * 0.7, '#c8a060', false, 0.05);
      B('cloth', 0, 0.032, 0, W * 0.5, 0.005, D * 0.35, '#3a4a6a', false, 0.05);
      break;
    case 'banner':
      for (const px of [-0.75, 0.75]) B('wood', px, 0, 0, 0.08, H, 0.08, '#5b4330', true);
      B('wood', 0, H - 0.25, 0, W, 0.06, 0.06, '#5b4330');
      B('cloth', 0, 1.0, 0.04, W - 0.25, H - 1.3, 0.02, '#2a4a7a', false, 0.15);
      B('cloth', 0, 1.9, 0.05, W - 0.25, 0.22, 0.02, '#e8e8e0');
      B('cloth', 0, 1.3, 0.05, 0.4, 0.4, 0.02, '#c8a030');
      break;
    default:
      B('prop', 0, 0, 0, W, H, D, '#888', true);
  }
}
