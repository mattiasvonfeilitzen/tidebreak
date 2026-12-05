/**
 * Procedural PBR texture sets. Each surface is described as height, albedo
 * (a near-neutral multiplier: hue still comes from vertex colours) and
 * roughness fields; the normal map is derived from height with a Sobel
 * filter. All fields tile seamlessly. Generated once, on first use.
 */
import * as THREE from 'three';
import { Rng } from '../core/Rng';

export type SurfaceKind = 'corrugated' | 'asphalt' | 'concrete' | 'wood' | 'metal' | 'rust' | 'tarp' | 'grain' | 'fabric' | 'skin' | 'brushed' | 'plank' | 'tile';

export interface PbrSet {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
}

/** Texture edge length; lowered on Low before anything is generated. */
let SIZE = 512;
export function setTextureDetail(size: number): void {
  SIZE = size;
}

/** Tileable value noise with `period` cells across the texture. */
export class TileNoise {
  private lat: Float32Array;
  constructor(
    private period: number,
    seed: number | string,
  ) {
    const r = new Rng(seed);
    this.lat = new Float32Array(period * period);
    for (let i = 0; i < this.lat.length; i++) this.lat[i] = r.next();
  }
  private at(x: number, y: number): number {
    const p = this.period;
    return this.lat[(((y % p) + p) % p) * p + (((x % p) + p) % p)]!;
  }
  /** u, v in 0..1 (wrapping). */
  get(u: number, v: number): number {
    const fx = u * this.period,
      fy = v * this.period;
    const ix = Math.floor(fx),
      iy = Math.floor(fy);
    const tx = fx - ix,
      ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx),
      sy = ty * ty * (3 - 2 * ty);
    const a = this.at(ix, iy) + (this.at(ix + 1, iy) - this.at(ix, iy)) * sx;
    const b = this.at(ix, iy + 1) + (this.at(ix + 1, iy + 1) - this.at(ix, iy + 1)) * sx;
    return a + (b - a) * sy;
  }
}

/** Fractal noise from a stack of tileable octaves (periods double each step). */
export function fbm(octaves: TileNoise[], u: number, v: number): number {
  let s = 0,
    a = 0.5,
    n = 0;
  for (const o of octaves) {
    s += o.get(u, v) * a;
    n += a;
    a *= 0.5;
  }
  return s / n;
}
export function octaves(base: number, count: number, seed: string): TileNoise[] {
  return Array.from({ length: count }, (_, i) => new TileNoise(base << i, `${seed}${i}`));
}

/** Cellular (Worley) distance, tileable, for cracks, stones and spots. */
export class Cells {
  private pts: Float32Array;
  constructor(
    private n: number,
    seed: string,
  ) {
    const r = new Rng(seed);
    this.pts = new Float32Array(n * n * 2);
    for (let i = 0; i < this.pts.length; i++) this.pts[i] = r.next();
  }
  /** Returns [F1, F2] distances in cell units. */
  get(u: number, v: number): [number, number] {
    const fx = u * this.n,
      fy = v * this.n;
    const ix = Math.floor(fx),
      iy = Math.floor(fy);
    let d1 = 9,
      d2 = 9;
    for (let oy = -1; oy <= 1; oy++)
      for (let ox = -1; ox <= 1; ox++) {
        const cx = ix + ox,
          cy = iy + oy;
        const wx = ((cx % this.n) + this.n) % this.n,
          wy = ((cy % this.n) + this.n) % this.n;
        const k = (wy * this.n + wx) * 2;
        const dx = cx + this.pts[k]! - fx,
          dy = cy + this.pts[k + 1]! - fy;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) d2 = d;
      }
    return [d1, d2];
  }
}

interface Fields {
  height: Float32Array;
  albedo: Float32Array;
  rough: Float32Array;
}

type Gen = (u: number, v: number) => [height: number, albedo: number, rough: number];

function sample(gen: Gen, size: number): Fields {
  const n = size * size;
  const f: Fields = { height: new Float32Array(n), albedo: new Float32Array(n), rough: new Float32Array(n) };
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const [h, a, r] = gen(x / size, y / size);
      const i = y * size + x;
      f.height[i] = h;
      f.albedo[i] = a;
      f.rough[i] = r;
    }
  return f;
}

/** Tangent-space normal map from a tileable height field (`strength` = slope scale). */
export function normalFromHeight(h: Float32Array, w: number, hgt: number, strength: number): Uint8Array {
  const out = new Uint8Array(w * hgt * 4);
  const at = (x: number, y: number) => h[(((y + hgt) % hgt) * w + ((x + w) % w))]!;
  for (let y = 0; y < hgt; y++)
    for (let x = 0; x < w; x++) {
      const dx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
      const dy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
      // Canvas/data row 0 is v = 0 here (no flip), so +y in data is +v.
      let nx = -dx * strength,
        ny = -dy * strength,
        nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l;
      ny /= l;
      nz /= l;
      const i = (y * w + x) * 4;
      out[i] = (nx * 0.5 + 0.5) * 255;
      out[i + 1] = (ny * 0.5 + 0.5) * 255;
      out[i + 2] = (nz * 0.5 + 0.5) * 255;
      out[i + 3] = 255;
    }
  return out;
}

export function dataTexture(data: Uint8Array, w: number, h: number, srgb: boolean): THREE.DataTexture {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

function grey(f: Float32Array, size: number, scale = 255): Uint8Array {
  const out = new Uint8Array(size * size * 4);
  for (let i = 0; i < f.length; i++) {
    const v = Math.max(0, Math.min(255, f[i]! * scale));
    out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = v;
    out[i * 4 + 3] = 255;
  }
  return out;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const frac = (x: number) => x - Math.floor(x);

/** Surface recipes. Albedo ~0.85 average so vertex colours keep their value. */
function recipe(kind: SurfaceKind): { gen: Gen; strength: number } {
  switch (kind) {
    case 'corrugated': {
      // Sheet metal ribs along U (8 per tile), rust streaks running down.
      const streak = octaves(8, 3, 'cstreak'),
        blot = octaves(4, 3, 'cblot'),
        fine = octaves(32, 2, 'cfine2');
      return {
        strength: 3,
        gen: (u, v) => {
          const rib = Math.sin(u * 8 * Math.PI * 2);
          const prof = Math.sign(rib) * Math.pow(Math.abs(rib), 0.6);
          const st = fbm(streak, u * 3, v * 0.35);
          const bl = fbm(blot, u, v);
          const rust = smooth(0.5, 0.72, st * 0.6 + bl * 0.5 + (1 - v) * 0.15);
          const f = fbm(fine, u, v);
          const dent = (bl - 0.5) * 0.4;
          return [prof * 0.35 + dent + rust * (f - 0.5) * 0.1, 0.86 - rust * 0.35 + (f - 0.5) * 0.08, 0.5 + rust * 0.45 + (f - 0.5) * 0.1];
        },
      };
    }
    case 'asphalt': {
      // Old paving: aggregate, patched areas, a few cracks and puddles that mirror the sky.
      const big = octaves(3, 3, 'abig'),
        fine = octaves(64, 2, 'afine'),
        cells = new Cells(4, 'acrack'),
        puddle = octaves(4, 3, 'apud');
      return {
        strength: 1.6,
        gen: (u, v) => {
          const b = fbm(big, u, v),
            f = fbm(fine, u, v);
          const [d1, d2] = cells.get(u, v);
          const crack = (1 - smooth(0, 0.012, d2 - d1)) * smooth(0.5, 0.65, b);
          const p = smooth(0.6, 0.66, fbm(puddle, u, v));
          const h = (f * 0.35 + b * 0.2 - crack * 0.3) * (1 - p) + p * 0.18;
          const a = (0.7 + (b - 0.5) * 0.3 + (f - 0.5) * 0.2 - crack * 0.25) * (1 - p * 0.35);
          const r = (0.9 + (f - 0.5) * 0.1) * (1 - p) + p * 0.05;
          return [h, a, r];
        },
      };
    }
    case 'concrete': {
      const big = octaves(4, 3, 'cbig'),
        fine = octaves(32, 3, 'cfine'),
        cells = new Cells(6, 'ccrack'),
        pores = new TileNoise(128, 'cpore');
      return {
        strength: 1.1,
        gen: (u, v) => {
          const b = fbm(big, u, v),
            f = fbm(fine, u, v);
          const [d1, d2] = cells.get(u, v);
          const crack = (1 - smooth(0, 0.018, d2 - d1)) * smooth(0.55, 0.7, b);
          const pore = smooth(0.84, 0.9, pores.get(u, v));
          const h = f * 0.5 + b * 0.3 - crack * 0.35 - pore * 0.15;
          const a = 0.78 + (b - 0.5) * 0.3 + (f - 0.5) * 0.1 - crack * 0.2 - pore * 0.06;
          const r = 0.86 + (f - 0.5) * 0.1 - (1 - b) * 0.08;
          return [h, a, r];
        },
      };
    }
    case 'wood':
    case 'plank': {
      const grain = octaves(8, 3, 'wgrain'),
        knot = new Cells(5, 'wknot'),
        streak = new TileNoise(64, 'wstreak');
      const boards = kind === 'plank' ? 6 : 8;
      return {
        strength: 3,
        gen: (u, v) => {
          const row = Math.floor(v * boards);
          const off = frac(Math.sin(row * 12.9898) * 43758.5);
          const lv = frac(v * boards);
          const gap = smooth(0.0, 0.05, lv) * smooth(1.0, 0.95, lv);
          const eu = frac(u + off);
          const end = smooth(0, 0.006, eu) * smooth(1, 0.994, eu);
          const [kd] = knot.get(u * 0.5 + off, v);
          const k = smooth(0.12, 0.0, kd);
          const g = fbm(grain, u * 0.25 + off, v * 2 + Math.sin(u * 40 + off * 9) * 0.01 + k * 0.05);
          const rings = 0.5 + 0.5 * Math.sin((v * boards * 7 + g * 6 + k * 8) * Math.PI);
          const s = streak.get(u * 0.5, v * 8);
          const h = gap * end * (0.6 + rings * 0.08 + g * 0.2);
          const a = (0.62 + rings * 0.14 + (g - 0.5) * 0.25 + (off - 0.5) * 0.18 - k * 0.25 + (s - 0.5) * 0.1) * (0.35 + 0.65 * gap) * (0.5 + 0.5 * end);
          const r = 0.78 + (1 - rings) * 0.1 + (1 - gap) * 0.1;
          return [h, a, r];
        },
      };
    }
    case 'metal':
    case 'rust': {
      const rustN = octaves(4, 4, 'mrust'),
        fine = octaves(32, 2, 'mfine'),
        spots = new Cells(10, 'mspot');
      const heavy = kind === 'rust';
      return {
        strength: 2.5,
        gen: (u, v) => {
          // Plates 1/2 tile wide, seams and rivets.
          const pu = frac(u * 2),
            pv = frac(v * 2);
          const seam = smooth(0.0, 0.015, pu) * smooth(1, 0.985, pu) * smooth(0, 0.015, pv) * smooth(1, 0.985, pv);
          const ru = Math.abs(pu - 0.04) < 0.025 || Math.abs(pu - 0.96) < 0.025 ? 1 : 0;
          const rv = frac(pv * 6);
          const rivet = ru * smooth(0.25, 0.0, Math.hypot((pu < 0.5 ? pu - 0.04 : pu - 0.96) * 6 * 2, rv - 0.5) * 2);
          const rs = fbm(rustN, u, v);
          const [sd] = spots.get(u, v);
          const rust = Math.min(1, smooth(heavy ? 0.42 : 0.62, heavy ? 0.62 : 0.8, rs + (1 - seam) * 0.25 + smooth(0.12, 0, sd) * 0.15));
          const f = fbm(fine, u, v);
          const h = seam * 0.5 + rivet * 0.35 + rust * (f - 0.5) * 0.12;
          const a = (0.82 - rust * 0.3 + (f - 0.5) * 0.1) * (0.6 + seam * 0.4);
          const r = 0.42 + rust * 0.5 + (f - 0.5) * 0.12;
          return [h, a, r];
        },
      };
    }
    case 'tarp':
    case 'fabric': {
      const wr = octaves(8, 3, 'twrinkle');
      const weave = kind === 'fabric' ? 96 : 64;
      return {
        strength: kind === 'fabric' ? 1.4 : 1.8,
        gen: (u, v) => {
          const wx = Math.sin(u * weave * Math.PI * 2),
            wy = Math.sin(v * weave * Math.PI * 2);
          const cross = Math.floor(u * weave) + Math.floor(v * weave);
          const thread = cross % 2 === 0 ? wx * 0.5 + 0.5 : wy * 0.5 + 0.5;
          const w = fbm(wr, u, v);
          const h = thread * 0.12 + w * 0.6;
          const a = 0.82 + (w - 0.5) * 0.2 + (thread - 0.5) * 0.06;
          return [h, a, 0.92 - (w - 0.5) * 0.05];
        },
      };
    }
    case 'skin': {
      const pores = new TileNoise(160, 'spore'),
        blot = octaves(4, 3, 'sblot');
      return {
        strength: 0.8,
        gen: (u, v) => {
          const b = fbm(blot, u, v);
          const p = pores.get(u, v);
          return [p * 0.25 + b * 0.2, 0.86 + (b - 0.5) * 0.12, 0.55 + (p - 0.5) * 0.1];
        },
      };
    }
    case 'brushed': {
      const line = new TileNoise(256, 'bline'),
        scr = octaves(8, 2, 'bscr');
      const cells = new Cells(12, 'bscratch');
      return {
        strength: 1.2,
        gen: (u, v) => {
          const l = line.get(u * 0.02, v);
          const [d1, d2] = cells.get(u, v);
          const scratch = 1 - smooth(0, 0.02, d2 - d1);
          const s = fbm(scr, u, v);
          return [l * 0.15 - scratch * 0.1, 0.9 - scratch * 0.08 + (s - 0.5) * 0.08, 0.3 + (l - 0.5) * 0.12 + scratch * 0.2 + (s - 0.5) * 0.15];
        },
      };
    }
    case 'tile': {
      const fine = octaves(16, 3, 'tfine');
      return {
        strength: 2.5,
        gen: (u, v) => {
          const tu = frac(u * 8),
            tv = frac(v * 8);
          const grout = smooth(0, 0.06, tu) * smooth(1, 0.94, tu) * smooth(0, 0.06, tv) * smooth(1, 0.94, tv);
          const f = fbm(fine, u, v);
          const id = frac(Math.sin((Math.floor(u * 8) * 7 + Math.floor(v * 8) * 13) * 1.37) * 4375.85);
          return [grout * 0.6 + f * 0.1, (0.7 + id * 0.18) * (0.6 + 0.4 * grout), 0.35 + (1 - grout) * 0.5 + f * 0.1];
        },
      };
    }
    case 'grain':
    default: {
      const fine = octaves(16, 4, 'grain');
      const dents = new Cells(9, 'gdent');
      return {
        strength: 1.1,
        gen: (u, v) => {
          const f = fbm(fine, u, v);
          const [d1] = dents.get(u, v);
          const dent = smooth(0.25, 0.0, d1);
          return [f * 0.5 - dent * 0.25, 0.86 + (f - 0.5) * 0.14 - dent * 0.05, 0.75 + (f - 0.5) * 0.15];
        },
      };
    }
  }
}

const sets = new Map<SurfaceKind, PbrSet>();

/** Albedo multiplier, normal and roughness maps for a surface kind (cached). */
export function pbrSet(kind: SurfaceKind): PbrSet {
  const hit = sets.get(kind);
  if (hit) return hit;
  const size = kind === 'skin' || kind === 'fabric' ? Math.min(SIZE, 256) : SIZE;
  const { gen, strength } = recipe(kind);
  const f = sample(gen, size);
  const set: PbrSet = {
    map: dataTexture(grey(f.albedo, size), size, size, false),
    normalMap: dataTexture(normalFromHeight(f.height, size, size, strength * (size / 256)), size, size, false),
    roughnessMap: dataTexture(grey(f.rough, size), size, size, false),
  };
  sets.set(kind, set);
  return set;
}

let waterTex: THREE.DataTexture | null = null;
/**
 * Tileable ripple normals for the water surface (two scrolling layers of
 * this are sampled at different scales); alpha holds a foam-streak pattern.
 */
export function waterNormals(): THREE.DataTexture {
  if (waterTex) return waterTex;
  const size = 256;
  const oc = octaves(4, 5, 'wripple');
  const cells = new Cells(8, 'wfoam');
  const h = new Float32Array(size * size);
  const foam = new Float32Array(size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = y / size;
      const n = fbm(oc, u, v);
      // Sharpened crests read as wind ripples rather than blobs.
      h[y * size + x] = 1 - Math.abs(n - 0.5) * 2;
      const [d1, d2] = cells.get(u + n * 0.08, v + n * 0.08);
      foam[y * size + x] = smooth(0.12, 0.0, d2 - d1) * 0.7 + smooth(0.6, 0.85, n) * 0.5;
    }
  const data = normalFromHeight(h, size, size, 3.2);
  for (let i = 0; i < size * size; i++) data[i * 4 + 3] = Math.min(255, foam[i]! * 255);
  waterTex = dataTexture(data, size, size, false);
  return waterTex;
}
