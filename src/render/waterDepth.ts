/**
 * A small map of what lies under the water around the camera, for the water
 * shader: R = sea-floor / street height (City.groundY), G = distance to the
 * nearest building wall (procedural blocks; prefab sites are not included).
 *
 * The water uses it for depth-based colour and clarity (shallow streets show
 * through, deep water goes dark green-black), for the transparency that lets
 * the street below be seen (the "refraction" look), and for foam where the
 * water laps against the shore and against walls.
 *
 * 256² texels over 512 m (2 m per texel), recentred in 64 m steps when the
 * camera leaves the middle; a rebuild takes a few milliseconds.
 */
import * as THREE from 'three';
import { blockBuildings, groundY } from '../world/City';
import { BLOCK } from '../data/locations';

/** Texels per side (the water shader samples neighbours one texel apart). */
export const DEPTH_TEXELS = 256;
const N = DEPTH_TEXELS;
const SPAN = 512;
const CELL = SPAN / N;
const STEP = 64;
/** Wall distances are clamped here (m); beyond, the water is open. */
const MAX_WALL = 24;

export class WaterDepthMap {
  readonly texture: THREE.DataTexture;
  /** x0, z0 of the map's corner and its span (m). */
  readonly origin = new THREE.Vector3(1e9, 1e9, SPAN);
  private data = new Uint16Array(N * N * 4);
  private solid = new Uint8Array(N * N);
  private dist = new Float32Array(N * N);

  constructor() {
    this.texture = new THREE.DataTexture(this.data, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
    this.texture.magFilter = this.texture.minFilter = THREE.LinearFilter;
    this.texture.wrapS = this.texture.wrapT = THREE.ClampToEdgeWrapping;
    this.texture.generateMipmaps = false;
  }

  /** Recentre on (x, z) if the camera has left the map's middle; returns true when rebuilt. */
  follow(x: number, z: number): boolean {
    const cx = this.origin.x + SPAN / 2,
      cz = this.origin.y + SPAN / 2;
    if (Math.abs(x - cx) < SPAN / 4 && Math.abs(z - cz) < SPAN / 4) return false;
    this.build(Math.round(x / STEP) * STEP - SPAN / 2, Math.round(z / STEP) * STEP - SPAN / 2);
    return true;
  }

  private build(x0: number, z0: number): void {
    this.origin.set(x0, z0, SPAN);
    const { data, solid, dist } = this;
    solid.fill(0);
    // Building footprints → solid cells.
    const b0x = Math.floor(x0 / BLOCK) - 1,
      b0z = Math.floor(z0 / BLOCK) - 1;
    const b1x = Math.floor((x0 + SPAN) / BLOCK) + 1,
      b1z = Math.floor((z0 + SPAN) / BLOCK) + 1;
    for (let i = b0x; i <= b1x; i++)
      for (let j = b0z; j <= b1z; j++)
        for (const b of blockBuildings(i, j)) {
          const ax = Math.max(0, Math.floor((b.x - b.w / 2 - x0) / CELL)),
            bx = Math.min(N - 1, Math.floor((b.x + b.w / 2 - x0) / CELL));
          const az = Math.max(0, Math.floor((b.z - b.d / 2 - z0) / CELL)),
            bz = Math.min(N - 1, Math.floor((b.z + b.d / 2 - z0) / CELL));
          for (let v = az; v <= bz; v++) for (let u = ax; u <= bx; u++) solid[v * N + u] = 1;
        }
    // Two-pass chamfer distance (in cells) from the solid cells.
    const INF = 1e6;
    for (let k = 0; k < N * N; k++) dist[k] = solid[k] ? 0 : INF;
    const D1 = 1,
      D2 = Math.SQRT2;
    for (let v = 0; v < N; v++)
      for (let u = 0; u < N; u++) {
        const k = v * N + u;
        let d = dist[k]!;
        if (u > 0) d = Math.min(d, dist[k - 1]! + D1);
        if (v > 0) {
          d = Math.min(d, dist[k - N]! + D1);
          if (u > 0) d = Math.min(d, dist[k - N - 1]! + D2);
          if (u < N - 1) d = Math.min(d, dist[k - N + 1]! + D2);
        }
        dist[k] = d;
      }
    for (let v = N - 1; v >= 0; v--)
      for (let u = N - 1; u >= 0; u--) {
        const k = v * N + u;
        let d = dist[k]!;
        if (u < N - 1) d = Math.min(d, dist[k + 1]! + D1);
        if (v < N - 1) {
          d = Math.min(d, dist[k + N]! + D1);
          if (u < N - 1) d = Math.min(d, dist[k + N + 1]! + D2);
          if (u > 0) d = Math.min(d, dist[k + N - 1]! + D2);
        }
        dist[k] = d;
      }
    const h = THREE.DataUtils.toHalfFloat;
    for (let v = 0; v < N; v++)
      for (let u = 0; u < N; u++) {
        const k = v * N + u;
        // Texel centres; data row 0 is the map's z0 edge (v = 0 in the shader).
        const wx = x0 + (u + 0.5) * CELL,
          wz = z0 + (v + 0.5) * CELL;
        data[k * 4] = h(groundY(wx, wz));
        // Distance to the wall face: half a cell less than to the solid cell's centre.
        data[k * 4 + 1] = h(Math.min(MAX_WALL, Math.max(0, dist[k]! * CELL - CELL * 0.5)));
        data[k * 4 + 2] = 0;
        data[k * 4 + 3] = h(1);
      }
    this.texture.needsUpdate = true;
  }

  dispose(): void {
    this.texture.dispose();
  }
}
