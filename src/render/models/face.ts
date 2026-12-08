/**
 * Sculpted human heads. The skin is a grid of rays cast from inside the skull
 * onto a smooth signed-distance field (cranium, jaw, cheekbones, nose, lips,
 * neck joined with soft unions), so features flow into each other instead of
 * intersecting like stacked primitives. Hair and beards are shells offset
 * from the same surface; eyes, lids, brows and ears are small parts placed on
 * it. Head-local frame: +Y up from the neck joint, +Z forward.
 */
import * as THREE from 'three';
import { GeoBuilder } from '../GeoBuilder';
import { Acc, mix, shade, type Kit, type V3 } from './sculpt';

export type HairStyle = 'shaved' | 'bald' | 'buzz' | 'crop' | 'side' | 'curly' | 'receding' | 'long' | 'ponytail' | 'braid' | 'bun' | 'mohawk';
export type BeardStyle = 'none' | 'stubble' | 'moustache' | 'goatee' | 'full';

/** Everything that shapes one face. Proportions are offsets around 0 (about −1 … 1). */
export interface FaceLook {
  fem: boolean;
  /** 0 young adult … 1 elderly. */
  age: number;
  skin: string;
  hair: string;
  eye: string;
  hairStyle: HairStyle;
  beard: BeardStyle;
  width: number;
  jaw: number;
  chin: number;
  nose: number;
  noseW: number;
  brow: number;
  lips: number;
  cheek: number;
  eyes: number;
  /** −1 gaunt … 1 heavy. */
  heavy: number;
  freckles: number;
  scar: boolean;
  /** Rebreather over nose and mouth. */
  mask: boolean;
  /** Hood up: no hair. */
  covered: boolean;
  /** A hat sits on top: keep the hair flat. */
  hat: boolean;
  seed: number;
}

/** What accessories need to know about a built head. */
export interface HeadFit {
  /** Point on the skin in the direction of (x, y, z) from the skull centre, plus `lift` along the normal. */
  surf(x: number, y: number, z: number, lift?: number): V3;
  /** Hair thickness on top of the skin there (0 where none). */
  hairAt(p: V3): number;
  /** Highest point of skin + hair. */
  top: number;
  /**
   * A shell over the scalp (hats, hoods): where `inside` is positive, `lift`
   * metres above skin and hair. Returns its highest point.
   */
  cover(A: Acc, inside: (p: V3) => number, lift: (p: V3) => number, color: (p: V3) => THREE.Color): number;
  /** Landmarks for gear: right eye centre (mirror x for the left), nose tip, mouth centre, right ear, head width factor. */
  eye: V3;
  nose: V3;
  mouth: V3;
  ear: V3;
  width: number;
}

// ------------------------------------------------------------------ SDF bits

function ell(x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): number {
  const px = (x - cx) / rx,
    py = (y - cy) / ry,
    pz = (z - cz) / rz;
  const k0 = Math.sqrt(px * px + py * py + pz * pz);
  const qx = px / rx,
    qy = py / ry,
    qz = pz / rz;
  const k1 = Math.sqrt(qx * qx + qy * qy + qz * qz);
  return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(rx, ry, rz);
}

function capsule(x: number, y: number, z: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number): number {
  const px = x - ax,
    py = y - ay,
    pz = z - az;
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az;
  const h = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
  return Math.hypot(px - dx * h, py - dy * h, pz - dz * h) - r;
}

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
const sstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Small deterministic PRNG. */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Piecewise-linear lookup in [x, y] knots. */
function knots(k: [number, number][], x: number): number {
  if (x <= k[0]![0]) return k[0]![1];
  for (let i = 0; i < k.length - 1; i++) {
    const [x0, y0] = k[i]!,
      [x1, y1] = k[i + 1]!;
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return k[k.length - 1]![1];
}

/** Landmarks derived from a look; shared by the field, colours and parts. */
interface Marks {
  W: number;
  cw: number;
  ex: number;
  EY: number;
  EZ: number;
  R: number;
  jw: number;
  tipY: number;
  tipZ: number;
  tipR: number;
  wingX: number;
  mouthW: number;
  lip: number;
  neck: number;
  earX: number;
}

function marks(f: FaceLook): Marks {
  const W = 1 + f.width * 0.045 + f.heavy * 0.02 - (f.fem ? 0.035 : 0);
  return {
    W,
    cw: 0.075 * W,
    ex: 0.0315 * (1 + f.eyes * 0.045),
    EY: 0.188,
    EZ: 0.0705,
    R: 0.0118,
    jw: (f.fem ? 0.039 : 0.042) * (1 + f.jaw * 0.08 + f.heavy * 0.06) * W,
    tipY: 0.1505 - 0.006 * f.nose - 0.003 * f.age,
    tipZ: 0.1125 + 0.004 * f.nose + (f.fem ? -0.004 : 0.001) + 0.002 * f.age,
    tipR: 0.009 * (1 + 0.1 * f.noseW + 0.08 * f.age) * (f.fem ? 0.85 : 1),
    wingX: 0.0112 * (1 + 0.14 * f.noseW),
    mouthW: 0.0212 * (1 + 0.05 * f.width),
    lip: (1 + 0.18 * f.lips) * (f.fem ? 1.12 : 0.92) * (1 - 0.15 * f.age),
    neck: (f.fem ? 0.043 : 0.05) * (1 + 0.1 * f.heavy),
    earX: 0.0735 * W,
  };
}

/** Mouth line height and the depth of the lips' centres. */
const MY = 0.117,
  LIP_UZ = 0.0855,
  LIP_LZ = 0.084;
const lipDist = (x: number, y: number, z: number, m: Marks) =>
  Math.min(ell(x, y, z, 0, MY + 0.007, LIP_UZ, m.mouthW, 0.006 * m.lip, 0.0075 * m.lip), ell(x, y, z, 0, MY - 0.007, LIP_LZ, m.mouthW * 0.88, 0.0072 * m.lip, 0.008 * m.lip));

/** Red of the lips seen from the front: upper lip with a cupid's bow, fuller lower lip. */
function lipMask(x: number, y: number, z: number, m: Marks): number {
  if (z < 0.07) return 0;
  const ax = Math.abs(x),
    w = m.mouthW;
  const e = Math.max(0, 1 - (ax / w) ** 2);
  const up = MY + 0.0072 * m.lip * Math.sqrt(e) - 0.0012 * Math.exp(-((x / 0.0035) ** 2)) + 0.0008 * Math.exp(-(((ax - 0.0065) / 0.0035) ** 2));
  const lo = MY - 0.0088 * m.lip * Math.pow(e, 0.6);
  return sstep(up + 0.001, up - 0.0006, y) * sstep(lo - 0.001, lo + 0.0006, y) * sstep(w * 1.04, w * 0.85, ax);
}

/** The head's signed distance field. */
function field(f: FaceLook, m: Marks): (x: number, y: number, z: number) => number {
  const { W, cw, ex, EY, EZ, jw, tipY, tipZ, tipR, wingX, mouthW, lip, neck } = m;
  const brow = (f.fem ? 0.0085 : 0.0115) * (1 + 0.18 * f.brow);
  const chinW = (f.fem ? 0.018 : 0.022) * (1 + 0.1 * f.jaw);
  const chinZ = 0.069 + 0.004 * f.chin;
  const cheekR = 0.015 * (1 + 0.2 * f.cheek);
  const sag = f.age * 0.008;
  const fat = Math.max(0, f.heavy);
  return (x, y, z) => {
    const ax = Math.abs(x);
    let d = ell(x, y, z, 0, 0.212, -0.014, cw, 0.094, 0.097);
    d = smin(d, ell(x, y, z, 0, 0.236, 0.027, 0.06 * W, 0.05, 0.058), 0.03);
    d = smin(d, ell(x, y, z, 0, 0.158, 0.027, 0.057 * W * (1 + 0.06 * fat), 0.064, 0.064), 0.03);
    // Cheekbones and the softer lower cheeks.
    d = smin(d, ell(ax, y, z, 0.043 * W, 0.171, 0.05, 0.021, cheekR, 0.024), 0.022);
    d = smin(d, ell(ax, y, z, 0.03 * W, 0.131 - sag, 0.044, 0.021 + 0.006 * fat, 0.028, 0.03), 0.02);
    // Jaw line, ramus and chin.
    d = smin(d, capsule(ax, y, z, jw, 0.115 - sag * 0.5, -0.012, 0.017, 0.084, 0.06, 0.014 + 0.003 * fat), 0.024);
    d = smin(d, capsule(ax, y, z, jw, 0.115, -0.012, jw * 1.05, 0.165, -0.022, 0.014), 0.02);
    d = smin(d, ell(x, y, z, 0, 0.085, chinZ, chinW, 0.016, 0.018), 0.016);
    // Muzzle around the teeth, then the lips and the line between them.
    d = smin(d, ell(x, y, z, 0, 0.125, 0.052, 0.036, 0.032, 0.037), 0.025);
    d = smin(d, ell(x, y, z, 0, MY + 0.007, LIP_UZ, mouthW, 0.006 * lip, 0.0075 * lip), 0.006);
    d = smin(d, ell(x, y, z, 0, MY - 0.007, LIP_LZ, mouthW * 0.88, 0.0072 * lip, 0.008 * lip), 0.006);
    d = smax(d, -ell(x, y, z, 0, MY, 0.094, mouthW * 1.02, 0.0009, 0.004), 0.0015);
    // Brow ridge.
    d = smin(d, capsule(ax, y, z, 0, 0.207, 0.08, 0.047 * W, 0.206, 0.066, brow), 0.012);
    // Nose: bridge, tip, wings, septum.
    d = smin(d, capsule(x, y, z, 0, 0.197, 0.084, 0, tipY + 0.007, tipZ - 0.005, 0.006 * (1 + 0.1 * f.noseW)), 0.007);
    d = smin(d, ell(x, y, z, 0, tipY, tipZ, tipR, tipR * 0.95, tipR), 0.006);
    d = smin(d, ell(ax, y, z, wingX, tipY - 0.0045, tipZ - 0.016, 0.0066, 0.0065, 0.008), 0.009);
    d = smin(d, capsule(x, y, z, 0, tipY - 0.006, tipZ - 0.004, 0, MY + 0.021, 0.096, 0.0038), 0.004);
    // Eye sockets.
    d = smax(d, -ell(ax, y, z, ex, EY + 0.0005, EZ + 0.0065, 0.0175, 0.0098, 0.0125), 0.004);
    // Neck with the muscles that run from behind the ear to the collarbone.
    d = smin(d, capsule(x, y, z, 0, 0.13, -0.02, 0, -0.09, -0.008, neck), 0.02);
    d = smin(d, capsule(ax, y, z, 0.05, 0.15, -0.028, 0.013, -0.01, 0.03, 0.011 * (f.fem ? 0.85 : 1)), 0.014);
    if (!f.fem) d = smin(d, ell(x, y, z, 0, 0.06, 0.03, 0.0085, 0.013, 0.008), 0.014);
    return d;
  };
}

// Skull centre the rays start from.
const CX = 0,
  CY = 0.172,
  CZ = 0.004;
/** Skull centre in head space: `HeadFit.surf` casts its rays from here. */
export const SKULL: V3 = [CX, CY, CZ];

/** Ray-cast from the skull centre along d onto the field; returns the distance. */
function cast(sdf: (x: number, y: number, z: number) => number, dx: number, dy: number, dz: number): number {
  let t = 0.34;
  for (let i = 0; i < 64; i++) {
    const s = sdf(CX + dx * t, CY + dy * t, CZ + dz * t);
    if (Math.abs(s) < 3e-5) break;
    t -= s * 0.95;
    if (t < 0.01) return 0.01;
  }
  return t;
}

const _n = new THREE.Vector3();
function gradient(sdf: (x: number, y: number, z: number) => number, x: number, y: number, z: number): THREE.Vector3 {
  const e = 0.0006;
  const a = sdf(x + e, y - e, z - e),
    b = sdf(x - e, y - e, z + e),
    c = sdf(x - e, y + e, z - e),
    d = sdf(x + e, y + e, z + e);
  return _n.set(a - b - c + d, -a - b + c + d, -a + b - c + d).normalize();
}

// ------------------------------------------------------------------ hair

/** Hairline height by azimuth (0 = front, π = back): short styles clear the ears. */
const LINE_SHORT: [number, number][] = [
  [0, 0.271],
  [0.45, 0.266],
  [0.75, 0.255],
  [0.95, 0.243],
  [1.1, 0.2],
  [1.17, 0.162],
  [1.27, 0.16],
  [1.34, 0.214],
  [1.85, 0.21],
  [2.3, 0.165],
  [3.2, 0.13],
];
const LINE_LONG: [number, number][] = [
  [0, 0.27],
  [0.45, 0.265],
  [0.75, 0.255],
  [0.95, 0.243],
  [1.1, 0.2],
  [1.2, 0.14],
  [1.5, 0.11],
  [3.2, 0.1],
];
const LINE_RECEDE: [number, number][] = [
  [0, 0.284],
  [0.4, 0.3],
  [0.75, 0.28],
  [0.95, 0.25],
  [1.1, 0.2],
];

const azimuth = (p: V3) => Math.atan2(Math.abs(p[0]), p[2] + 0.012);

/**
 * Scalp hair at a skin point: signed distance inside the hair region (m,
 * positive inside; the shell is clipped where it crosses 0) and thickness.
 */
function hairCover(f: FaceLook, p: V3): [number, number] {
  if (f.covered) return [-1, 0];
  const st = f.hairStyle;
  const phi = azimuth(p);
  const y = p[1];
  let y0 = knots(st === 'long' ? LINE_LONG : LINE_SHORT, phi) - (f.fem ? 0.003 : 0);
  if (st === 'receding' || st === 'bald' || (!f.fem && f.age > 0.6)) y0 = Math.max(y0, knots(LINE_RECEDE, phi) - (st === 'receding' ? 0 : 0.01 * (1 - f.age)));
  let g = y - y0;
  if (st === 'bald') g = Math.min(g, (phi - 1.05) * 0.06, 0.25 - (phi - 2) * 0.012 - y);
  if (st === 'mohawk') g = Math.min(g, 0.022 - Math.abs(p[0]));
  if (g <= 0) return [g, 0];
  const top = sstep(0.215, 0.3, y);
  let h: number;
  switch (st) {
    case 'shaved':
      h = 0.0006;
      break;
    case 'bald':
      h = 0.0014;
      break;
    case 'buzz':
      h = 0.0022;
      break;
    case 'side': {
      h = 0.006 + 0.008 * top;
      const part = (f.seed & 1 ? 1 : -1) * 0.026;
      if (y > 0.24 && p[2] > -0.07) h *= 0.4 + 0.6 * sstep(0.0, 0.008, Math.abs(p[0] - part));
      break;
    }
    case 'curly': {
      const b = Math.sin(p[0] * 310 + Math.sin(p[1] * 170) * 2) * Math.sin(p[1] * 290 + p[2] * 120) * Math.sin(p[2] * 330 + p[0] * 90);
      h = (0.012 + 0.014 * top) * (1 + 0.3 * b);
      break;
    }
    case 'long':
      h = 0.007 + 0.004 * top;
      break;
    case 'ponytail':
    case 'braid':
    case 'bun':
    case 'mohawk':
      h = 0.0045;
      break;
    default:
      h = 0.005 + 0.007 * top;
  }
  if (f.hat) h = Math.min(h, 0.005);
  return [g, h * sstep(0, 0.012, g)];
}

/** Beard region at a skin point as a signed distance (m, positive inside). */
function beardCover(p: V3, m: Marks): number {
  const phi = azimuth(p);
  const y = p[1];
  const top = knots(
    [
      [0, 0.1405],
      [0.18, 0.139],
      [0.4, 0.133],
      [0.6, 0.142],
      [0.9, 0.158],
      [1.15, 0.168],
      [1.32, 0.165],
      [1.4, 0.0],
    ],
    phi,
  );
  const bottom = knots(
    [
      [0, 0.055],
      [0.7, 0.058],
      [1.1, 0.075],
      [1.35, 0.11],
    ],
    phi,
  );
  // Keep the lips bare.
  return Math.min(top - y, y - bottom, lipDist(p[0], y, p[2], m) - 0.0015);
}

// ------------------------------------------------------------------ build

const _c = new THREE.Color(),
  _d = new THREE.Color();

/** Build a head into the kit (skin; eyes on 'eye' and hair on 'hair', which fall back to the plastic and cloth model materials). */
export function buildHead(k: Kit, f: FaceLook): HeadFit {
  const m = marks(f);
  const sdf = field(f, m);
  const detail = GeoBuilder.detail;
  // A mask hides most of the face, so a masked head gets a coarser grid.
  const N = detail ? GeoBuilder.seg(f.mask ? 34 : 40, 26) : 16,
    M = detail ? GeoBuilder.seg(f.mask ? 26 : 30, 20) : 12;
  const rnd = rng(f.seed ^ 0x5bd1e995);

  // Grid directions: denser around the face (front, mid latitudes).
  const count = N * (M - 1) + 2;
  const P = new Float32Array(count * 3),
    NN = new Float32Array(count * 3);
  const put = (v: number, dx: number, dy: number, dz: number) => {
    const t = cast(sdf, dx, dy, dz);
    const x = CX + dx * t,
      y = CY + dy * t,
      z = CZ + dz * t;
    const g = gradient(sdf, x, y, z);
    P.set([x, y, z], v * 3);
    NN.set([g.x, g.y, g.z], v * 3);
  };
  const lat = (v: number) => {
    const b = 0.62,
      v0 = 0.067;
    return Math.PI * (v + (b / (2 * Math.PI)) * (Math.sin(2 * Math.PI * (v - v0)) - Math.sin(-2 * Math.PI * v0)));
  };
  const lon = (u: number) => {
    const s = 2 * u - 1;
    return Math.PI * s * (0.42 + 0.58 * s * s * s * s);
  };
  const vid = (i: number, j: number) => (j === 0 ? 0 : j === M ? count - 1 : 1 + (j - 1) * N + (((i % N) + N) % N));
  put(0, 0, 1, 0);
  put(count - 1, 0, -1, 0);
  for (let j = 1; j < M; j++) {
    const th = lat(j / M);
    for (let i = 0; i < N; i++) {
      const ph = lon(i / N);
      put(vid(i, j), Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph));
    }
  }
  const tris: number[] = [];
  for (let i = 0; i < N; i++) {
    tris.push(0, vid(i, 1), vid(i + 1, 1));
    tris.push(count - 1, vid(i + 1, M - 1), vid(i, M - 1));
    for (let j = 1; j < M - 1; j++) {
      const a = vid(i, j),
        b = vid(i + 1, j),
        c = vid(i + 1, j + 1),
        d = vid(i, j + 1);
      tris.push(a, d, c, a, c, b);
    }
  }
  const pt = (v: number): V3 => [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!];

  const surf = (x: number, y: number, z: number, lift = 0): V3 => {
    let dx = x - CX,
      dy = y - CY,
      dz = z - CZ;
    const l = Math.hypot(dx, dy, dz) || 1;
    dx /= l;
    dy /= l;
    dz /= l;
    const t = cast(sdf, dx, dy, dz);
    const px = CX + dx * t,
      py = CY + dy * t,
      pz = CZ + dz * t;
    if (!lift) return [px, py, pz];
    const g = gradient(sdf, px, py, pz);
    return [px + g.x * lift, py + g.y * lift, pz + g.z * lift];
  };
  const normalAt = (p: V3): V3 => {
    const g = gradient(sdf, p[0], p[1], p[2]);
    return [g.x, g.y, g.z];
  };

  // ---- skin colours
  const skin = new THREE.Color(f.skin);
  const lum = skin.r * 0.3 + skin.g * 0.55 + skin.b * 0.15;
  const red = new THREE.Color(mix(f.skin, lum > 0.45 ? '#c8504a' : '#7a3028', 0.5));
  const lipC = new THREE.Color(lum > 0.45 ? mix(f.skin, '#b0565a', f.fem ? 0.6 : 0.42) : mix(f.skin, shade(mix(f.skin, '#a8464c', 0.5), 0.72), f.fem ? 0.75 : 0.6));
  const hairC = new THREE.Color(f.hair);
  const stub = f.beard === 'stubble' ? 0.42 : f.beard === 'none' ? (f.fem ? 0 : 0.1) : 0.25;
  const beardTint = new THREE.Color(shade(f.hair, 0.75));
  const shadow = new THREE.Color(mix(shade(f.skin, 0.72), '#4a3040', 0.18));
  const freckle = new THREE.Color(mix(f.skin, '#7a4422', 0.35));
  const S = new Acc();
  for (let v = 0; v < count; v++) {
    const p = pt(v);
    const [x, y, z] = p;
    const ax = Math.abs(x);
    _c.copy(skin);
    const front = sstep(0.0, 0.05, z);
    // Lighter forehead, warmer cheeks, nose and chin.
    if (y > 0.21) _c.multiplyScalar(1 + 0.035 * front);
    const cheek = Math.exp(-(((ax - 0.045) / 0.018) ** 2) - ((y - 0.147) / 0.017) ** 2) * front;
    const nose = Math.exp(-((Math.hypot(x, y - m.tipY, z - m.tipZ) / 0.012) ** 2));
    const chin = Math.exp(-((Math.hypot(x, y - 0.08, z - 0.075) / 0.016) ** 2));
    _c.lerp(red, Math.min(0.5, cheek * (f.fem ? 0.2 : 0.14) + nose * 0.14 + chin * 0.05));
    // Darker, slightly cool sockets (more so with age).
    const eyeD = Math.hypot((ax - m.ex) / 0.022, (y - m.EY + 0.003) / 0.015);
    _c.lerp(shadow, Math.exp(-eyeD * eyeD) * (0.22 + 0.25 * f.age) * front);
    // Lips, the line between them, nostrils.
    _c.lerp(lipC, lipMask(x, y, z, m));
    _c.multiplyScalar(1 - 0.65 * sstep(0.0026, 0.0006, Math.abs(y - MY)) * sstep(m.mouthW * 1.02, m.mouthW * 0.6, ax) * sstep(0.08, 0.09, z));
    // Laugh lines from the nose wings towards the mouth corners.
    const fold = Math.abs(ax - (m.wingX + 0.008 + (m.tipY - 0.004 - y) * 0.35));
    if (y < m.tipY - 0.002 && y > 0.108) _c.multiplyScalar(1 - (0.1 + 0.12 * f.age) * sstep(0.003, 0.0, fold) * front);
    const nos = Math.hypot(ax - 0.0068 * (1 + 0.1 * f.noseW), y - (m.tipY - 0.0085), z - (m.tipZ - 0.007));
    _c.multiplyScalar(1 - 0.55 * sstep(0.0055, 0.002, nos));
    // Stubble shadow, scalp under short hair.
    const b = sstep(-0.004, 0.005, beardCover(p, m));
    if (stub > 0 && !f.mask) _c.lerp(beardTint, b * stub);
    // Scalp tint reaching a little past the hairline softens its edge.
    const hm = sstep(-0.012, 0.004, hairCover(f, p)[0]);
    if (hm > 0) _c.lerp(hairC, hm * 0.42);
    if (f.freckles > 0 && z > 0.04 && y > 0.13 && y < 0.205 && ax < 0.06 && rnd() < f.freckles * 0.35) _c.lerp(freckle, 0.35 + rnd() * 0.3);
    S.vert(x, y, z, NN[v * 3]!, NN[v * 3 + 1]!, NN[v * 3 + 2]!, _c);
  }
  for (let t = 0; t < tris.length; t += 3) S.tri(tris[t]!, tris[t + 1]!, tris[t + 2]!);

  // ---- ears (hidden under long hair)
  const longHair = !f.covered && (f.hairStyle === 'long' || (f.hairStyle === 'curly' && f.fem));
  if (!longHair) ears(k, S, f, m);

  // ---- eyes and lids
  eyes(k, S, f, m);

  // ---- brows, wrinkles, scar
  brows(S, f, m, surf, normalAt);
  if (detail) lines(S, f, m, surf, rnd);
  k.mesh('skin', S);

  // ---- hair and beard
  const H = new Acc();
  const hairAt = (p: V3) => hairCover(f, p)[1];
  let top = 0;
  for (let v = 0; v < count; v++) top = Math.max(top, P[v * 3 + 1]!);
  if (!f.covered) top = Math.max(top, hair(H, f, P, NN, count, tris, surf, normalAt, rnd));
  if (!f.mask && (f.beard === 'moustache' || f.beard === 'goatee' || f.beard === 'full')) beard(H, f, m, P, NN, count, tris, surf, normalAt, rnd);
  if (H.count) k.mesh('hair', H);
  const cover: HeadFit['cover'] = (A, inside, lift, color) =>
    shell(
      A,
      P,
      NN,
      count,
      tris,
      (v) => {
        const p = pt(v);
        return [inside(p), hairAt(p) + lift(p)];
      },
      (v) => color(pt(v)),
    );
  return { surf, hairAt, top, cover, eye: [m.ex, m.EY, m.EZ], nose: [0, m.tipY, m.tipZ], mouth: [0, MY, LIP_UZ + 0.008], ear: [m.earX, 0.178, 0.003], width: m.W };
}

/**
 * Offset the part of the head grid where `w(v)` gives a positive signed
 * distance along its normals by the thickness `w` returns. Triangles that
 * cross the border are clipped on it, so hairlines follow the field rather
 * than the grid.
 */
function shell(A: Acc, P: Float32Array, NN: Float32Array, count: number, tris: number[], w: (v: number) => [number, number], color: (v: number, g: number) => THREE.Color): number {
  const G = new Float32Array(count),
    T = new Float32Array(count);
  for (let v = 0; v < count; v++) [G[v], T[v]] = w(v);
  const base = A.count;
  const remap = new Int32Array(count).fill(-1);
  const cols: (THREE.Color | undefined)[] = [];
  const edges = new Map<number, number>();
  let top = 0;
  const off = (v: number, h: number): V3 => [P[v * 3]! + NN[v * 3]! * h, P[v * 3 + 1]! + NN[v * 3 + 1]! * h, P[v * 3 + 2]! + NN[v * 3 + 2]! * h];
  const colOf = (v: number) => (cols[v] ??= color(v, G[v]!));
  const vert = (v: number) => {
    if (remap[v]! < 0) {
      const p = off(v, 0.001 + T[v]!);
      top = Math.max(top, p[1]);
      remap[v] = A.vert(p[0], p[1], p[2], 0, 0, 0, colOf(v));
    }
    return remap[v]!;
  };
  const cut = (a: number, b: number) => {
    const key = a < b ? a * count + b : b * count + a;
    let i = edges.get(key);
    if (i === undefined) {
      const t = G[a]! / (G[a]! - G[b]!);
      const pa = off(a, 0.001 + T[a]!),
        pb = off(b, 0.001 + T[b]!);
      _c.copy(colOf(a)).lerp(colOf(b), t);
      i = A.vert(pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t, pa[2] + (pb[2] - pa[2]) * t, 0, 0, 0, _c);
      edges.set(key, i);
    }
    return i;
  };
  for (let t = 0; t < tris.length; t += 3) {
    const tri = [tris[t]!, tris[t + 1]!, tris[t + 2]!];
    const ins = tri.map((v) => G[v]! > 0);
    const n = ins.filter(Boolean).length;
    if (n === 0) continue;
    if (n === 3) {
      A.tri(vert(tri[0]!), vert(tri[1]!), vert(tri[2]!));
      continue;
    }
    // Rotate (keeping the winding) so the odd one out comes first.
    let r = 0;
    while (ins[r] !== (n === 1)) r++;
    const [o, j, k] = [tri[r]!, tri[(r + 1) % 3]!, tri[(r + 2) % 3]!];
    if (n === 1) A.tri(vert(o), cut(o, j), cut(k, o));
    else {
      const oj = cut(o, j),
        ko = cut(k, o);
      A.tri(oj, vert(j), vert(k));
      A.tri(oj, vert(k), ko);
    }
  }
  A.smooth(base);
  return top;
}

function ears(k: Kit, S: Acc, f: FaceLook, m: Marks): void {
  const sk = new THREE.Color(mix(f.skin, '#c05048', 0.1));
  const inner = new THREE.Color(shade(f.skin, 0.7));
  const sz = 1 + 0.12 * f.age;
  const detail = GeoBuilder.detail;
  for (const s of [-1, 1]) {
    // Ear frame: B runs back along the ear (flaring out), Y up, O outward.
    const B: V3 = [s * 0.33, 0, -0.94],
      O: V3 = [s * 0.94, 0, 0.33];
    const C: V3 = [s * (m.earX - 0.005), 0.178, 0.003];
    const at = (b: number, v: number, o = 0): V3 => [C[0] + (B[0] * b + O[0] * o) * sz, C[1] + v * sz, C[2] + (B[2] * b + O[2] * o) * sz];
    // Plate of the ear.
    k.on('skin').sphere(...at(0.012, -0.002, 0.001), 0.001, sk, { scale: [5 * sz, 26 * sz, 12.5 * sz], rot: [0, -s * 0.34, 0] }, detail ? 12 : 8);
    // Rim (helix) curling from the temple over the top, down the back to the lobe.
    const rim: [number, number][] = [
      [0.001, 0.013],
      [0.006, 0.024],
      [0.016, 0.027],
      [0.024, 0.017],
      [0.026, 0.002],
      [0.022, -0.013],
      [0.013, -0.022],
      [0.006, -0.029],
    ];
    S.sweep(
      rim.map(([b, v], i) => at(b, v, 0.003 + (i > 5 ? -0.001 : 0))),
      [0.0028, 0.0034, 0.0036, 0.0036, 0.0035, 0.0036, 0.0052, 0.0058],
      sk,
      { sides: detail ? 6 : 4, flat: 0.7, up: O },
    );
    // Antihelix ridge and the darker bowl (concha) inside it.
    if (detail)
      S.sweep(
        [at(0.008, 0.017, 0.004), at(0.016, 0.009, 0.004), at(0.018, -0.003, 0.004), at(0.012, -0.013, 0.004)],
        [0.0018, 0.0024, 0.0024, 0.0016],
        sk,
        { sides: 4, flat: 0.8, up: O },
      );
    if (!detail) continue;
    k.on('skin').sphere(...at(0.006, -0.004, 0.0025), 0.001, inner, { scale: [2.5, 8, 6], rot: [0, -s * 0.34, 0] }, 8);
    // Tragus.
    k.on('skin').sphere(...at(0.0, -0.005, 0.0), 0.003, sk, { scale: [0.7, 1.3, 0.8] }, 6);
  }
}

function eyes(k: Kit, S: Acc, f: FaceLook, m: Marks): void {
  const { ex, EY, EZ, R } = m;
  const detail = GeoBuilder.detail;
  const white = mix('#d6cec6', f.skin, 0.18);
  const iris = f.eye;
  const E = k.on('eye');
  const up = (f.fem ? 0.4 : 0.36) - 0.05 * f.age,
    lo = 0.32,
    tilt = f.fem ? 0.08 : 0.05;
  const K = GeoBuilder.seg(22, 12);
  const skin = new THREE.Color(f.skin);
  const wet = new THREE.Color(mix(f.skin, '#b85a5a', 0.35));
  const lash = new THREE.Color(mix(shade(f.hair, 0.4), '#120c0a', 0.6));
  const crease = new THREE.Color(shade(f.skin, 0.8));
  for (const s of [-1, 1]) {
    const ox = s * ex;
    E.sphere(ox, EY, EZ, R, white, {}, detail ? 10 : 6);
    // Iris and pupil as caps on the eyeball, looking slightly inward.
    const look: [number, number, number] = [Math.PI / 2 + 0.02, 0, 0];
    const yaw = -s * 0.04;
    const dir = (r: number): V3 => [ox + Math.sin(yaw) * r, EY - 0.02 * r, EZ + Math.cos(yaw) * r];
    const ip = dir(0);
    // At low detail the iris is a darker cap without a separate pupil.
    k.cap('eye', ip[0], ip[1], ip[2], R * 1.004, 0.52, detail ? iris : shade(iris, 0.6), { rot: [look[0], yaw, 0] }, detail ? 12 : 6);
    if (detail) k.cap('eye', ip[0], ip[1], ip[2], R * 1.008, 0.22, '#0a0808', { rot: [look[0], yaw, 0] }, 8);
    // Lid ring around an almond-shaped opening: rows step out from the lid
    // margin over the eyeball and sink under the surrounding skin.
    const rows: [number, number][] = [
      [0, 1.02],
      [0.035, 1.09],
      [0.22, 1.14],
      [0.5, 1.13],
      [0.8, 1.0],
    ].filter((_, i) => detail || i % 2 === 0) as [number, number][];
    const rings: V3[][] = rows.map(() => []);
    const cols: THREE.Color[][] = rows.map(() => []);
    const lashPts: V3[] = [];
    for (let i = 0; i < K; i++) {
      const t = (i / K) * Math.PI * 2;
      const u = Math.cos(t),
        upper = Math.sin(t) >= 0;
      const env = Math.pow(Math.max(0, 1 - u * u), 0.6);
      const a = u > 0 ? u * 1.12 : u * 0.95;
      const b = (upper ? up * env * (1 - 0.12 * u) : -lo * env * (1 + 0.12 * u)) + tilt * u;
      // Push direction away from the opening in angle space.
      let pa = Math.cos(t) * 0.45,
        pb = Math.sin(t);
      const pl = Math.hypot(pa, pb) || 1;
      pa /= pl;
      pb /= pl;
      rows.forEach(([push, rad], r) => {
        const aa = a + pa * push,
          bb = b + pb * push;
        const dx = Math.sin(aa) * Math.cos(bb),
          dy = Math.sin(bb),
          dz = Math.cos(aa) * Math.cos(bb);
        const p: V3 = [ox + s * dx * R * rad, EY + dy * R * rad, EZ + dz * R * rad];
        rings[r]!.push(p);
        let c: THREE.Color;
        if (r === 0) c = wet;
        else if (push < 0.1) c = upper ? lash : _d.copy(skin).lerp(lash, 0.35).clone();
        else if (push < 0.3 && upper) c = crease;
        else c = skin;
        cols[r]!.push(c);
      });
      if (upper && detail) {
        const bb = b + pb * 0.05,
          aa = a + pa * 0.05;
        lashPts.push([ox + s * Math.sin(aa) * Math.cos(bb) * R * 1.16, EY + Math.sin(bb) * R * 1.16, EZ + Math.cos(aa) * Math.cos(bb) * R * 1.16]);
      }
    }
    // Rings run around the opening; the right eye is mirrored so its winding flips.
    S.grid(rings, (i, j) => cols[i]![j]!, false, s > 0);
    if (lashPts.length > 3) {
      lashPts.sort((p, q) => s * (p[0] - q[0]));
      S.sweep(lashPts, 0.0009, lash, { sides: 3, flat: 0.5, up: [0, 1, 0.3] });
    }
  }
}

function brows(S: Acc, f: FaceLook, m: Marks, surf: HeadFit['surf'], normalAt: (p: V3) => V3): void {
  const col = new THREE.Color(mix(shade(f.hair, 0.8), f.skin, f.hairStyle === 'bald' ? 0.2 : 0.05));
  if (f.age > 0.5) col.lerp(new THREE.Color('#9a968e'), (f.age - 0.5) * 0.8);
  const thick = (f.fem ? 0.62 : 0.85) * (1 + 0.25 * f.brow) * (1 + 0.2 * f.age);
  const arch = f.fem ? 0.0075 : 0.0045;
  const n = GeoBuilder.detail ? 7 : 4;
  for (const s of [-1, 1]) {
    const pts: V3[] = [],
      ups: V3[] = [],
      rad: number[] = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = s * (0.011 + t * 0.047) * m.W;
      const y = 0.2025 + arch * (1 - ((t - 0.62) / 0.62) ** 2) - 0.001 * t;
      const p = surf(x, y, 0.1, 0.0016);
      pts.push(p);
      ups.push(normalAt(p));
      rad.push((0.0042 - t * 0.0022) * thick);
    }
    S.sweep(pts, rad, col, { sides: 4, flat: 0.26, up: ups });
  }
}

/** Age lines, laugh lines and scars as thin dark (or pale) strips on the skin. */
function lines(S: Acc, f: FaceLook, m: Marks, surf: HeadFit['surf'], rnd: () => number): void {
  const dark = new THREE.Color(shade(f.skin, 0.74));
  const line = (pts: [number, number, number][], r: number, c: THREE.Color = dark) => {
    const p = pts.map(([x, y, z]) => surf(x, y, z, 0.0002));
    S.sweep(p, r, c, { sides: 3, flat: 0.35, up: [0, 0, 1] });
  };
  const a = f.age;
  for (const s of [-1, 1]) {
    if (a > 0.45) {
      // Crow's feet.
      for (const dy of [-0.004, 0, 0.004]) line([[s * (m.ex + 0.017), m.EY + dy * 0.4, 0.06], [s * (m.ex + 0.027), m.EY + dy * 1.6, 0.04]], 0.0006);
      // Bags under the eyes.
      line([[s * (m.ex - 0.009), m.EY - 0.0135, 0.1], [s * m.ex, m.EY - 0.0155, 0.1], [s * (m.ex + 0.01), m.EY - 0.0125, 0.1]], 0.0008);
    }
  }
  if (a > 0.4)
    for (let i = 0; i < (a > 0.7 ? 3 : 2); i++) {
      const y = 0.232 + i * 0.011;
      line(
        [
          [-0.032, y - 0.001, 0.1],
          [0, y + 0.0015, 0.1],
          [0.032, y - 0.001, 0.1],
        ],
        0.0007,
      );
    }
  if (f.scar) {
    const s = rnd() < 0.5 ? -1 : 1;
    const pale = new THREE.Color(mix(f.skin, '#e8c8c0', 0.35));
    line(
      [
        [s * 0.03, 0.218, 0.1],
        [s * 0.042, 0.197, 0.1],
        [s * 0.05, 0.16, 0.1],
      ],
      0.0012,
      pale,
    );
  }
}

/** Scalp hair: a shell over the hair region plus clumps and strands per style. Returns the top. */
function hair(H: Acc, f: FaceLook, P: Float32Array, NN: Float32Array, count: number, tris: number[], surf: HeadFit['surf'], normalAt: (p: V3) => V3, rnd: () => number): number {
  const st = f.hairStyle;
  const base = new THREE.Color(f.hair);
  if (f.age > 0.35) base.lerp(new THREE.Color('#a8a49c'), Math.min(0.85, (f.age - 0.35) * 1.5));
  const skin = new THREE.Color(f.skin);
  const shaved = st === 'shaved' || st === 'buzz' || st === 'bald';
  const pt = (v: number): V3 => [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!];
  const streak = (p: V3) => {
    const phi = Math.atan2(p[0], p[2]);
    return 0.5 + 0.5 * Math.sin(phi * 34 + Math.sin(p[1] * 140) * 1.5) * Math.sin(phi * 13 + 1.3);
  };
  let top = shell(
    H,
    P,
    NN,
    count,
    tris,
    (v) => hairCover(f, pt(v)),
    (v, g) => {
      const p = pt(v);
      _c.copy(base).multiplyScalar(0.82 + 0.3 * streak(p));
      return _c.lerp(skin, sstep(0.008, 0, g) * 0.35 + (shaved ? (st === 'shaved' ? 0.55 : 0.28) : 0)).clone();
    },
  );
  if (shaved) return top;
  const detail = GeoBuilder.detail;
  const hc = (k: number) => () => _d.copy(base).multiplyScalar(k).clone();
  // On the hair surface at a skin direction.
  const onHair = (x: number, y: number, z: number, extra = 0): V3 => {
    const p = surf(x, y, z);
    const h = hairCover(f, p)[1];
    const n = normalAt(p);
    return [p[0] + n[0] * (h + extra), p[1] + n[1] * (h + extra), p[2] + n[2] * (h + extra)];
  };
  const clump = (pts: V3[], r0: number, r1: number, k = 1, flat = 0.5, sides = 5) => {
    const rad = pts.map((_, i) => r0 + ((r1 - r0) * i) / (pts.length - 1));
    const ups = pts.map((p) => {
      const d: V3 = [p[0] - CX, p[1] - CY, p[2] - CZ];
      const l = Math.hypot(...d) || 1;
      return [d[0] / l, d[1] / l, d[2] / l] as V3;
    });
    H.sweep(pts, rad, hc(k * (0.88 + rnd() * 0.24)), { sides, flat, up: ups });
    for (const p of pts) top = Math.max(top, p[1] + rad[0]!);
  };
  // Tufts that follow the scalp from the crown towards the hairline.
  const tufts = (n: number, len: number, r: number, sweep: (a: number) => [number, number]) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.4;
      const el = 0.25 + rnd() * 0.75;
      const [dx, dz] = sweep(a);
      const start: V3 = [Math.sin(a) * 0.03 * el, 0.3, -0.01 + Math.cos(a) * 0.03 * el];
      const pts: V3[] = [];
      for (let j = 0; j < 3; j++) {
        const t = j / 2;
        const d = 0.02 + t * len;
        pts.push(onHair(start[0] + dx * d * 2.4, 0.3 - t * len * 0.6 - el * 0.02, start[2] + dz * d * 2.4, 0.0015 - t * 0.002));
      }
      if (pts.every((p) => hairCover(f, surf(p[0], p[1], p[2]))[0] > 0.008)) clump(pts, r, r * 0.35, 1, 0.45, 4);
    }
  };
  if (st === 'crop' || st === 'receding') {
    if (detail) tufts(f.hat ? 0 : 16, 0.032, 0.006, (a) => [Math.sin(a) * 0.5, Math.cos(a) * 0.5 + 0.35]);
  } else if (st === 'side') {
    const part = (f.seed & 1 ? 1 : -1) * 0.026;
    const n = detail ? 12 : 6;
    for (let i = 0; i < n; i++) {
      const z = 0.07 - (i / (n - 1)) * 0.15;
      const away = -Math.sign(part);
      const pts = [0, 1, 2, 3].map((j) => onHair(part + away * (0.006 + j * 0.016), 0.3 - j * j * 0.005, z + 0.006 * j, -0.0015));
      clump(pts, 0.0065, 0.003, 1, 0.42, 4);
    }
  } else if (st === 'curly' && detail) {
    for (let i = 0; i < 26; i++) {
      const a = rnd() * Math.PI * 2,
        e = rnd() * 0.9;
      const p = onHair(Math.sin(a) * 0.08 * e, 0.31 - e * 0.07, Math.cos(a) * 0.08 * e - 0.01, -0.002);
      const n = normalAt(surf(p[0], p[1], p[2]));
      clump([p, [p[0] + n[0] * 0.006 + 0.003, p[1] + n[1] * 0.006, p[2] + n[2] * 0.006 + 0.002], [p[0] + n[0] * 0.004 + 0.006, p[1] + n[1] * 0.004 - 0.002, p[2] + n[2] * 0.004]], 0.006, 0.003, 0.9, 0.8, 4);
    }
  } else if (st === 'long') {
    // Clumps from the crown over the sides and back, falling to the shoulders.
    const n = detail ? 18 : 8;
    for (let i = 0; i < n; i++) {
      const a = -2.25 + (i / (n - 1)) * 4.5;
      const phi = a > 0 ? Math.PI - (Math.PI - 0.95) * (1 - a / 2.25) : -(Math.PI - (Math.PI - 0.95) * (1 + a / 2.25));
      const sx = Math.sin(phi),
        sz = Math.cos(phi);
      const p0 = onHair(sx * 0.03, 0.29, sz * 0.03 - 0.01, -0.003);
      const p1 = onHair(sx * 0.08, 0.235, sz * 0.08 - 0.01, -0.001);
      const p2 = onHair(sx * 0.1, 0.17, sz * 0.1 - 0.012, 0.0025);
      const side = Math.abs(sx) > 0.6 && sz > -0.4;
      const p3: V3 = [p2[0] * 1.04, p2[1] - 0.06, p2[2] * (side ? 1.0 : 1.03)];
      const end = (f.fem ? 0.0 : 0.05) - (side ? -0.03 : 0.01) - rnd() * 0.03;
      const p4: V3 = [p3[0] * 1.03 + sx * 0.008, end, p3[2] * 1.02 + sz * 0.008];
      clump([p0, p1, p2, p3, p4], 0.016, 0.008, 1, 0.5, detail ? 5 : 4);
    }
  } else if (st === 'ponytail' || st === 'braid') {
    const tie = onHair(0, 0.205, -0.12, 0.002);
    H.sweep(
      Array.from({ length: 7 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return [tie[0] + Math.cos(a) * 0.011, tie[1] + Math.sin(a) * 0.011, tie[2] - 0.004] as V3;
      }),
      0.0035,
      '#3a2a22',
      { sides: 4 },
    );
    if (st === 'ponytail') {
      for (let i = 0; i < (detail ? 5 : 3); i++) {
        const o = (i - 2) * 0.004;
        clump(
          [
            [tie[0] + o, tie[1] + 0.002, tie[2] + 0.004],
            [tie[0] + o * 1.5, tie[1] - 0.03, tie[2] - 0.022],
            [tie[0] + o * 2, tie[1] - 0.09, tie[2] - 0.03],
            [tie[0] + o * 1.2, tie[1] - 0.16, tie[2] - 0.02],
          ],
          0.011,
          0.004,
        );
      }
    } else {
      // Braid: alternating lumps down the back.
      const n = detail ? 9 : 5;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const x = (i % 2 ? 1 : -1) * 0.004 * (1 - t * 0.5);
        const p: V3 = [tie[0] + x, tie[1] - 0.012 - t * 0.17, tie[2] - 0.012 - Math.sin(t * 2) * 0.012];
        H.sweep(
          [
            [p[0] - x * 0.8, p[1] + 0.012, p[2]],
            [p[0], p[1], p[2] - 0.003],
            [p[0] + x * 0.8, p[1] - 0.012, p[2]],
          ],
          [0.009 * (1 - t * 0.35), 0.011 * (1 - t * 0.35), 0.008 * (1 - t * 0.35)],
          hc(i % 2 ? 0.9 : 1.05),
          { sides: detail ? 6 : 4, flat: 0.7, up: [0, 0, -1] },
        );
      }
    }
  } else if (st === 'bun') {
    const c = onHair(0, 0.27, -0.09, 0.018);
    H.sweep(
      Array.from({ length: detail ? 14 : 8 }, (_, i) => {
        const a = (i / (detail ? 13 : 7)) * Math.PI * 3.2;
        const r = 0.024 - i * 0.0012;
        return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * 0.85, c[2] - 0.006 - i * 0.0012] as V3;
      }),
      0.012,
      hc(1),
      { sides: detail ? 6 : 5, up: [0, 0, -1] },
    );
    top = Math.max(top, c[1] + 0.035);
  } else if (st === 'mohawk') {
    const n = detail ? 11 : 6;
    for (let i = 0; i < n; i++) {
      const a = 0.9 - (i / (n - 1)) * 2.35;
      const p = onHair(0, CY + Math.cos(a) * 0.2, CZ + Math.sin(a) * 0.2, -0.002);
      const nn = normalAt(surf(p[0], p[1], p[2]));
      const len = 0.035 + Math.sin((i / (n - 1)) * Math.PI) * 0.02;
      clump(
        [p, [p[0] + nn[0] * len * 0.5, p[1] + nn[1] * len * 0.5, p[2] + nn[2] * len * 0.5 - 0.006], [p[0] + nn[0] * len, p[1] + nn[1] * len, p[2] + nn[2] * len - 0.016]],
        0.008,
        0.0012,
        1,
        0.45,
        4,
      );
    }
  }
  return top;
}

function beard(H: Acc, f: FaceLook, m: Marks, P: Float32Array, NN: Float32Array, count: number, tris: number[], surf: HeadFit['surf'], normalAt: (p: V3) => V3, rnd: () => number): void {
  const base = new THREE.Color(f.hair);
  if (f.age > 0.25) base.lerp(new THREE.Color('#bdb8ae'), Math.min(0.9, (f.age - 0.25) * 1.6));
  const skin = new THREE.Color(f.skin);
  const pt = (v: number): V3 => [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!];
  const full = f.beard === 'full';
  if (f.beard !== 'moustache')
    shell(
      H,
      P,
      NN,
      count,
      tris,
      (v) => {
        const p = pt(v);
        let g = beardCover(p, m);
        if (!full) g = Math.min(g, 0.024 - Math.abs(p[0]), 0.116 - p[1]);
        const chin = sstep(0.12, 0.07, p[1]);
        return [g, sstep(0, 0.008, g) * (full ? 0.004 + 0.01 * chin : 0.003 + 0.004 * chin)];
      },
      (v, g) => {
        const p = pt(v);
        _c.copy(base).multiplyScalar(0.85 + 0.25 * Math.sin(p[0] * 600 + p[1] * 200) * Math.sin(p[1] * 500));
        return _c.lerp(skin, sstep(0.006, 0, g) * 0.4).clone();
      },
    );
  // Moustache: two clumps from under the nose to the mouth corners.
  const col = () => _d.copy(base).multiplyScalar(0.9 + rnd() * 0.15).clone();
  for (const s of [-1, 1]) {
    const pts = (
      [
        [0.002, 0.138],
        [0.011, 0.136],
        [0.02, 0.129],
        [0.025, 0.1175],
      ] as const
    ).map(([x, y]) => surf(s * x * (m.mouthW / 0.0212), y, 0.1, 0.0026));
    H.sweep(pts, [0.0032, 0.0045, 0.0038, 0.0022], col, { sides: GeoBuilder.detail ? 5 : 4, flat: 0.55, up: pts.map(normalAt) });
  }
}
