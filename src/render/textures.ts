/**
 * Procedural canvas textures. Everything is generated at runtime – there are
 * no image files in the project. Textures are cached by key.
 */
import * as THREE from 'three';
import { Rng } from '../core/Rng';

const cache = new Map<string, THREE.Texture>();

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finish(key: string, c: HTMLCanvasElement, repeat = true, srgb = true): THREE.Texture {
  const tex = new THREE.CanvasTexture(c);
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  cache.set(key, tex);
  return tex;
}

/** Building facade: rows of windows, some lit, grime streaks, waterline stain. */
export function facadeTexture(style: number): THREE.Texture {
  const key = `facade${style}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const [c, g] = canvas(256, 512);
  const rng = new Rng(1000 + style);
  const palettes = [
    ['#5f6d6e', '#4a5858', '#2b3536'],
    ['#7a6a58', '#5d5044', '#2e2924'],
    ['#55657a', '#3e4b5c', '#1f2731'],
    ['#6e7468', '#545a4f', '#2a2e27'],
  ];
  const pal = palettes[style % palettes.length]!;
  g.fillStyle = pal[0]!;
  g.fillRect(0, 0, 256, 512);
  // panel noise
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(0,0,0,${rng.range(0.02, 0.08)})`;
    g.fillRect(rng.int(0, 256), rng.int(0, 512), rng.int(2, 18), rng.int(2, 18));
  }
  const cols = style % 2 === 0 ? 4 : 6;
  const rows = 16;
  const cw = 256 / cols,
    rh = 512 / rows;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const lit = rng.chance(0.12);
      const broken = rng.chance(0.15);
      g.fillStyle = lit ? `rgba(255,${rng.int(170, 210)},${rng.int(100, 140)},0.95)` : broken ? '#111518' : pal[2]!;
      const pw = cw * (style % 2 === 0 ? 0.6 : 0.7),
        ph = rh * 0.55;
      g.fillRect(x * cw + (cw - pw) / 2, y * rh + rh * 0.22, pw, ph);
      if (!lit && !broken) {
        g.fillStyle = 'rgba(140,180,190,0.12)';
        g.fillRect(x * cw + (cw - pw) / 2, y * rh + rh * 0.22, pw * 0.4, ph);
      }
    }
  // floor bands
  g.fillStyle = pal[1]!;
  for (let y = 0; y < rows; y++) g.fillRect(0, y * rh, 256, 3);
  // rust/grime streaks
  for (let i = 0; i < 40; i++) {
    const x = rng.int(0, 256),
      len = rng.int(30, 200),
      y = rng.int(0, 512);
    const grad = g.createLinearGradient(0, y, 0, y + len);
    grad.addColorStop(0, `rgba(${rng.chance(0.5) ? '90,50,30' : '20,30,25'},0.35)`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(x, y, rng.int(2, 6), len);
  }
  return finish(key, c);
}

/** Generic noisy surface (concrete, rust, wood) tinted by color. */
export function surfaceTexture(kind: 'concrete' | 'rust' | 'wood' | 'metal' | 'tarp'): THREE.Texture {
  const key = `surf-${kind}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const [c, g] = canvas(256, 256);
  const rng = new Rng(kind);
  // Near-neutral detail textures: hue comes from vertex colours (multiplying two dark
  // colours would crush everything to black under physically based lighting).
  const base: Record<typeof kind, string> = { concrete: '#d8d8d2', rust: '#e0c4ae', wood: '#e6d8c4', metal: '#d8dcdd', tarp: '#e4e4e0' };
  g.fillStyle = base[kind];
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const l = rng.range(-1, 1);
    g.fillStyle = l > 0 ? `rgba(255,255,255,${l * 0.06})` : `rgba(0,0,0,${-l * 0.12})`;
    const s = rng.int(1, kind === 'concrete' ? 6 : 3);
    g.fillRect(rng.int(0, 256), rng.int(0, 256), s, s);
  }
  if (kind === 'wood') {
    for (let y = 0; y < 256; y += 32) {
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(0, y, 256, 2);
      for (let i = 0; i < 12; i++) {
        g.fillStyle = 'rgba(40,25,10,0.18)';
        g.fillRect(0, y + rng.int(3, 29), 256, 1);
      }
    }
  }
  if (kind === 'rust' || kind === 'metal') {
    for (let i = 0; i < 60; i++) {
      g.fillStyle = kind === 'rust' ? `rgba(150,70,30,${rng.range(0.1, 0.3)})` : `rgba(120,60,30,${rng.range(0.05, 0.2)})`;
      g.beginPath();
      g.arc(rng.int(0, 256), rng.int(0, 256), rng.int(3, 20), 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = 'rgba(0,0,0,0.25)';
    for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 2, 256);
  }
  if (kind === 'tarp') {
    for (let y = 0; y < 256; y += 4) {
      g.fillStyle = 'rgba(0,0,0,0.06)';
      g.fillRect(0, y, 256, 1);
    }
  }
  return finish(key, c);
}

/** Tileable value noise (used as water normal-ish detail and foam mask). */
export function noiseTexture(size = 256, seed = 7): THREE.DataTexture {
  const key = `noise${size}-${seed}`;
  const hit = cache.get(key);
  if (hit) return hit as THREE.DataTexture;
  const rng = new Rng(seed);
  const grid = 16;
  const lattice = Array.from({ length: grid * grid }, () => rng.next());
  const data = new Uint8Array(size * size * 4);
  const at = (x: number, y: number) => lattice[((y % grid) + grid) % grid * grid + (((x % grid) + grid) % grid)]!;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let v = 0,
        amp = 0.5,
        freq = 1;
      for (let o = 0; o < 4; o++) {
        const fx = ((x / size) * grid * freq) % grid,
          fy = ((y / size) * grid * freq) % grid;
        const ix = Math.floor(fx),
          iy = Math.floor(fy);
        const tx = fx - ix,
          ty = fy - iy;
        const sx = tx * tx * (3 - 2 * tx),
          sy = ty * ty * (3 - 2 * ty);
        const a = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * sx;
        const b = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * sx;
        v += (a + (b - a) * sy) * amp;
        amp *= 0.5;
        freq *= 2;
      }
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = Math.min(255, v * 270);
      data[i + 3] = 255;
    }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}
