/**
 * Rendering helpers that run without a GPU: the HDRI shrink step of the
 * asset pipeline, HDRI analysis for the environment light, and the water's
 * map of the sea floor and walls.
 */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
// @ts-expect-error – plain ES module from the asset pipeline (no types).
import { decodeHdr, downscaleHdr, encodeHdr } from '../scripts/assets/hdr.mjs';
import { analyseHdri } from '../src/render/Environment';
import { WaterDepthMap } from '../src/render/waterDepth';
import { blockBuildings, groundY } from '../src/world/City';
import { BLOCK } from '../src/data/locations';

type Img = { w: number; h: number; rgb: Float32Array };
const codec = { decodeHdr, downscaleHdr, encodeHdr } as { decodeHdr: (b: Uint8Array) => Img; downscaleHdr: (i: Img, w: number) => Img; encodeHdr: (i: Img) => Uint8Array };

describe('HDR codec', () => {
  it('round-trips RGBE within its 8-bit mantissa and halves the size', () => {
    const w = 64,
      h = 32;
    const rgb = new Float32Array(w * h * 3);
    for (let i = 0; i < w * h; i++) {
      rgb[i * 3] = 0.01 + (i % 7) * 0.3;
      rgb[i * 3 + 1] = 2.5;
      rgb[i * 3 + 2] = i % 5 === 0 ? 40 : 0.2;
    }
    const back = codec.decodeHdr(codec.encodeHdr({ w, h, rgb }));
    expect(back.w).toBe(w);
    expect(back.h).toBe(h);
    for (let p = 0; p < w * h; p++) {
      // RGBE shares one exponent per pixel: the error is relative to the brightest channel.
      const tol = Math.max(rgb[p * 3]!, rgb[p * 3 + 1]!, rgb[p * 3 + 2]!) / 128;
      for (let c = 0; c < 3; c++) expect(Math.abs(back.rgb[p * 3 + c]! - rgb[p * 3 + c]!)).toBeLessThanOrEqual(tol);
    }
    const small = codec.downscaleHdr(back, 32);
    expect([small.w, small.h]).toEqual([32, 16]);
    expect(small.rgb[1]).toBeCloseTo(2.5, 1);
  });
});

describe('HDRI analysis', () => {
  it('normalises to the mean and finds the bright azimuth', () => {
    const w = 64,
      h = 32;
    const data = new Float32Array(w * h * 4).fill(1);
    // A bright patch in the upper half around column 48 (azimuth +pi/2).
    for (let y = 4; y < 12; y++) for (let x = 46; x <= 50; x++) data.fill(30, (y * w + x) * 4, (y * w + x) * 4 + 3);
    const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
    const info = analyseHdri(tex);
    expect(info.norm).toBeGreaterThan(0);
    expect(info.norm).toBeLessThan(1);
    expect(info.sunAz).toBeCloseTo(Math.PI / 2, 0);
  });
});

describe('water depth map', () => {
  it('holds the sea floor and zero wall distance inside buildings', () => {
    const map = new WaterDepthMap();
    expect(map.follow(300, -200)).toBe(true);
    expect(map.follow(305, -190)).toBe(false);
    const { x: x0, y: z0, z: span } = map.origin;
    expect(x0 <= 300 && 300 <= x0 + span && z0 <= -200 && -200 <= z0 + span).toBe(true);
    const data = map.texture.image.data as Uint16Array;
    const n = map.texture.image.width;
    const cell = span / n;
    const at = (x: number, z: number, c: number) => THREE.DataUtils.fromHalfFloat(data[(Math.floor((z - z0) / cell) * n + Math.floor((x - x0) / cell)) * 4 + c]!);
    const gx = x0 + cell * 10.5,
      gz = z0 + cell * 20.5;
    expect(at(gx, gz, 0)).toBeCloseTo(groundY(gx, gz), 1);
    // Find a procedural building in range and check its centre.
    let found = false;
    for (let i = Math.floor(x0 / BLOCK); i < (x0 + span) / BLOCK && !found; i++)
      for (let j = Math.floor(z0 / BLOCK); j < (z0 + span) / BLOCK && !found; j++)
        for (const b of blockBuildings(i, j))
          if (b.w > 6 && b.d > 6) {
            expect(at(b.x, b.z, 1)).toBe(0);
            found = true;
            break;
          }
    expect(found).toBe(true);
  });
});
