/**
 * Humanoid bodies and clothing. Garments are lofted shells around an
 * anatomical body (chest, shoulder blades, waist, hips) with folds, seams,
 * hems, collars, closures, pockets and straps placed on their surface;
 * sleeves, gloves, hands with fingers, trousers and boots hang from the
 * limb pivots. Every builder writes into a Kit, so a part stays a handful
 * of merged meshes (one per surface).
 */
import * as THREE from 'three';
import { GeoBuilder, type Xform } from '../GeoBuilder';
import { Acc, Kit, mix, shade, type V3 } from './sculpt';
import type { Wear } from './wear';

/** How an outfit is cut: materials, coat length, sleeves, straps and kit. */
export interface Style {
  top: Wear;
  bottom: Wear;
  /** Coat tails below the hips (m). */
  coat?: number;
  rolled?: boolean;
  gloves?: boolean;
  collar?: 'turn' | 'high';
  hood?: 'down' | 'up';
  strap?: 'sash' | 'harness' | 'bandolier';
  bag?: boolean;
  scarf?: boolean;
  plate?: string;
  pads?: boolean;
  tallBoots?: boolean;
  goggles?: boolean;
  pockets?: boolean;
  canisters?: boolean;
  epaulettes?: boolean;
  apron?: boolean;
  boots?: string;
  /** Front closure. */
  close?: 'zip' | 'buttons' | 'double' | 'toggles' | 'none';
  lapels?: boolean;
  waistcoat?: boolean;
  /** Coloured band round the left upper arm (with a cross for medics). */
  armband?: string;
  /** Shoulder patch / insignia colour. */
  patch?: string;
  /** Scrap armour: tyre rubber over the chest, a road sign on the back, spikes. */
  scrap?: boolean;
  shells?: boolean;
  watch?: boolean;
  rings?: boolean;
  laces?: boolean;
  /** Elbow and knee patches sewn on. */
  patches?: boolean;
  /** Panel seams on smooth armour. */
  panels?: boolean;
}

export interface Fit {
  top: string;
  bottom: string;
  acc: string;
}

/** What the body builders need from the character. */
export interface BodyCtx {
  skin: string;
  fit: Fit;
  st: Style;
  fem: boolean;
  /** −1 thin … 1 heavy. */
  build: number;
  seed: number;
}

const sstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const gauss = (x: number, s: number) => Math.exp(-((x / s) ** 2));
const col = (c: THREE.ColorRepresentation, k = 1) => new THREE.Color(c).multiplyScalar(k);

/** Horizontal outward directions for a loop around a vertical axis at (0, ·, cz): flattens bands radially. */
export function radialUp(pts: V3[], cz = 0): V3[] {
  return pts.map((p) => {
    const l = Math.hypot(p[0], p[2] - cz) || 1;
    return [p[0] / l, 0, (p[2] - cz) / l];
  });
}

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
/** Small kit box: one bevel step on High, a plain 12-triangle box on lower settings or when the bevel would not show. */
function rbox(B: GeoBuilder, x: number, y: number, z: number, w: number, h: number, d: number, r: number, color: THREE.ColorRepresentation, t: Xform = {}): void {
  if (GeoBuilder.detail && GeoBuilder.segScale >= 1 && r >= 0.004) {
    B.rbox(x, y, z, w, h, d, r, color, t, 1);
    return;
  }
  const s = t.scale ?? [1, 1, 1];
  B.geo(UNIT_BOX, x, y, z, color, { ...t, scale: [s[0] * w, s[1] * h, s[2] * d] });
}

// ------------------------------------------------------------ proportions

/**
 * Adult proportions (a man at body scale 1, about 1.78 m and 7.5 heads;
 * women are the same frame at `FEMALE_SCALE` with their own widths):
 * hip joints 0.95 m, shoulder joints 1.42 m and 0.37 m apart, elbows 1.11 m,
 * wrists 0.86 m, fingertips 0.68 m, chin 1.54 m. Pivots: the torso and legs
 * hang from the hip joints, the arms from the shoulder joints, the head from
 * the base of the neck.
 */
export const HIP_Y = 0.95;
/** Shoulder joint in the torso frame, by sex. */
export const SHOULDER = { m: [0.185, 0.468], f: [0.167, 0.462] } as const;
/** Neck joint (head pivot) in the torso frame. */
export const NECK_Y = 0.522;
/** Leg pivots off the centre line, by sex. */
export const HIP_X = { m: 0.09, f: 0.097 } as const;
/** Women: the whole frame scaled (≈ 1.65 m at height 1). */
export const FEMALE_SCALE = 0.93;
/** Arm length from the old short-armed rig to real proportions (elbow −0.315, wrist −0.56). */
const AL = 1.087;
/** Wrist in the arm frame. */
export const WRIST_Y = -0.515 * AL;
/** Hand scale about the wrist (hand 0.19 m from wrist to fingertip). */
const HS = 1.14;
/** Where the palm closes round a grip, in the arm frame. */
export const GRIP_Y = WRIST_Y + (-0.575 + 0.515) * HS;

/**
 * Garments are drawn in a design frame (belt at 0.068, chest 0.43, shoulder
 * line 0.5, collar 0.615); this maps its heights onto the torso, whose neck
 * sits lower than the design frame's.
 */
const TY: [number, number][] = [
  [-2, -2],
  [0.14, 0.14],
  [0.25, 0.24],
  [0.35, 0.33],
  [0.43, 0.4],
  [0.5, 0.455],
  [0.545, 0.495],
  [0.582, 0.525],
  [0.615, 0.552],
  [0.8, 0.72],
];
export function ty(y: number): number {
  if (y <= TY[0]![0]) return y;
  for (let i = 0; i < TY.length - 1; i++) {
    const [a, A] = TY[i]!,
      [b, B] = TY[i + 1]!;
    if (y <= b) return A + ((B - A) * (y - a)) / (b - a);
  }
  return TY[TY.length - 1]![1] + (y - TY[TY.length - 1]![0]);
}

// ------------------------------------------------------------------ torso

/** Torso cross-sections in the design frame: [y, half width, front depth, back depth, squareness]. */
type Sec = [number, number, number, number, number];
const MALE: Sec[] = [
  [-0.15, 0.125, 0.08, 0.095, 2.2],
  [-0.06, 0.163, 0.096, 0.112, 2.4],
  [0.04, 0.156, 0.09, 0.098, 2.4],
  [0.14, 0.144, 0.094, 0.088, 2.3],
  [0.25, 0.152, 0.104, 0.09, 2.3],
  [0.35, 0.162, 0.116, 0.097, 2.4],
  [0.43, 0.168, 0.116, 0.102, 2.6],
  [0.5, 0.172, 0.096, 0.1, 2.8],
  [0.545, 0.13, 0.07, 0.086, 2.5],
  [0.582, 0.083, 0.05, 0.076, 2.2],
  [0.615, 0.057, 0.04, 0.064, 2],
];
const FEMALE: Sec[] = [
  [-0.15, 0.135, 0.082, 0.102, 2.2],
  [-0.06, 0.186, 0.098, 0.124, 2.4],
  [0.04, 0.168, 0.09, 0.102, 2.4],
  [0.14, 0.132, 0.085, 0.082, 2.2],
  [0.25, 0.142, 0.094, 0.085, 2.2],
  [0.35, 0.152, 0.1, 0.09, 2.3],
  [0.43, 0.156, 0.098, 0.094, 2.5],
  [0.5, 0.158, 0.086, 0.092, 2.7],
  [0.545, 0.12, 0.066, 0.078, 2.4],
  [0.582, 0.076, 0.048, 0.066, 2.2],
  [0.615, 0.051, 0.038, 0.058, 2],
];

/** Catmull-Rom through the sections at height y. */
function section(secs: Sec[], y: number): [number, number, number, number] {
  let i = 0;
  while (i < secs.length - 2 && y > secs[i + 1]![0]) i++;
  const p1 = secs[i]!,
    p2 = secs[i + 1]!;
  const p0 = secs[Math.max(0, i - 1)]!,
    p3 = secs[Math.min(secs.length - 1, i + 2)]!;
  const t = Math.max(0, Math.min(1, (y - p1[0]) / (p2[0] - p1[0])));
  const out: [number, number, number, number] = [0, 0, 0, 0];
  for (let k = 1; k < 5; k++) {
    const a = p0[k]!,
      b = p1[k]!,
      c = p2[k]!,
      d = p3[k]!;
    out[k - 1] = 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  }
  return out;
}

/** Point and outward normal on the torso at design height y and angle a (0 = front, +π/2 = +X), `out` metres off the body. */
export function onBody(c: BodyCtx, y: number, a: number, out = 0): { p: V3; n: V3 } {
  const [hw0, zf0, zb0, n] = section(c.fem ? FEMALE : MALE, y);
  const b = c.build;
  const belly = b > 0 ? b * gauss(y - 0.17, 0.12) : 0;
  // Heavier builds widen mostly at the waist and belly, slim ones everywhere a little.
  const hw = hw0 * (1 + 0.07 * b + 0.07 * belly),
    zf = zf0 * (1 + 0.05 * b + 0.26 * belly),
    zb = zb0 * (1 + 0.05 * b);
  const s = Math.sin(a),
    co = Math.cos(a);
  const e = 2 / n;
  const sx = Math.sign(s) * Math.pow(Math.abs(s), e),
    sz = Math.sign(co) * Math.pow(Math.abs(co), e);
  const zr = co >= 0 ? zf : zb;
  let x = hw * sx,
    z = zr * sz;
  // Implicit-superellipse gradient for the normal.
  let nx = (Math.sign(x) * Math.pow(Math.abs(x / hw), n - 1)) / hw,
    nz = (Math.sign(z) * Math.pow(Math.abs(z / zr), n - 1)) / zr;
  const l = Math.hypot(nx, nz) || 1;
  nx /= l;
  nz /= l;
  // Anatomy pushed out along the normal: chest, bust, shoulder blades, spine, seat.
  const ax = Math.abs(x),
    front = sstep(0, 0.4, co),
    back = sstep(0, 0.4, -co);
  let d = out;
  if (c.fem) {
    const by = y - 0.37;
    d += 0.032 * gauss(ax - 0.066, 0.046) * gauss(by, by < 0 ? 0.034 : 0.055) * front;
  } else d += 0.008 * gauss(ax - 0.068, 0.05) * gauss(y - 0.41, 0.045) * front;
  d += 0.006 * gauss(ax - 0.075, 0.045) * gauss(y - 0.43, 0.06) * back;
  d -= 0.004 * gauss(x, 0.014) * back * sstep(0.08, 0.2, y);
  d += 0.012 * gauss(ax - 0.06, 0.05) * gauss(y + 0.07, 0.05) * back;
  x += nx * d;
  z += nz * d;
  return { p: [x, ty(y), z], n: [nx, 0, nz] };
}

/** Yaw that turns +Z onto a surface normal. */
const yawOf = (n: V3) => Math.atan2(n[0], n[2]);

/** Garment loft over the torso from y0 to y1; `out` offset, `fold` adds wrinkles. */
function torsoLoft(c: BodyCtx, ys: number[], out: (y: number, a: number) => number, color: (y: number, a: number, fold: number) => THREE.Color, fold = 1, closeBottom = false): Acc {
  const A = new Acc();
  const around = GeoBuilder.seg(28, 12);
  const rings: V3[][] = [];
  const cols: THREE.Color[][] = [];
  for (const y of ys) {
    const ring: V3[] = [],
      cr: THREE.Color[] = [];
    for (let j = 0; j < around; j++) {
      // Run clockwise seen from above so rings go counter-clockwise from outside.
      const a = -(j / around) * Math.PI * 2;
      // Folds: soft horizontal creases above the waist, vertical drag lines under the arms.
      const side = Math.abs(Math.sin(a));
      const fw = fold * (0.0026 * Math.sin(a * 13 + y * 40) * sstep(0.08, 0.12, y) * sstep(0.22, 0.14, y) + 0.002 * Math.sin(y * 140 + a * 3) * sstep(0.75, 0.95, side) * sstep(0.28, 0.36, y) * sstep(0.5, 0.42, y));
      const { p } = onBody(c, y, a, out(y, a) + fw);
      ring.push(p);
      cr.push(color(y, a, fw / 0.0026));
    }
    rings.push(ring);
    cols.push(cr);
  }
  // Rings run upwards here, so flip the winding to face out.
  A.grid(rings, (i, j) => cols[i]![j]!, false, true);
  if (closeBottom) {
    const cy = rings[0]![0]![1];
    const ctr = A.vert(0, cy - 0.01, 0, 0, -1, 0, cols[0]![0]!);
    for (let j = 0; j < around; j++) A.tri(ctr, (j + 1) % around, j);
  }
  return A;
}

/** Evenly spaced heights with extra rows where the shape turns. */
function heights(y0: number, y1: number, step: number, extra: number[] = []): number[] {
  const s = GeoBuilder.detail ? step : step * 2.2;
  const out: number[] = [];
  for (let y = y0; y < y1 - s * 0.4; y += s) out.push(y);
  out.push(y1);
  for (const e of extra) if (e > y0 && e < y1) out.push(e);
  return out.sort((a, b) => a - b).filter((v, i, arr) => i === 0 || v - arr[i - 1]! > 0.004);
}

/** A flat strip that follows the torso surface through (y, a) samples: plackets, straps, seams. */
function strip(A: Acc, c: BodyCtx, pts: [number, number][], out: number, width: number, color: THREE.ColorRepresentation, flat = 0.3, sides = 4): V3[] {
  const ps: V3[] = [],
    ns: V3[] = [];
  for (const [y, a] of pts) {
    const { p, n } = onBody(c, y, a, out);
    ps.push(p);
    ns.push(n);
  }
  A.sweep(ps, width, color, { sides, flat, up: ns });
  return ps;
}

/** Points along a line on the torso between two (y, a) samples. */
function along(a0: [number, number], a1: [number, number], n: number): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    return [a0[0] + (a1[0] - a0[0]) * t, a0[1] + (a1[1] - a0[1]) * t] as [number, number];
  });
}

const HEM = 0.0035;
/** Woven garments (shirts tuck in, trousers hang over the boots). */
const FABRIC: ReadonlySet<Wear> = new Set(['cloth', 'canvas', 'twill', 'denim', 'knit']);

export function torsoParts(k: Kit, c: BodyCtx, outfit: string): void {
  const { fit, st } = c;
  const detail = GeoBuilder.detail;
  const top = st.top,
    bot = st.bottom;
  const topC = new THREE.Color(fit.top),
    botC = new THREE.Color(fit.bottom);
  const T = new Acc(),
    D = new Acc(),
    L = new Acc(),
    M = new Acc();
  // Trousers / hips.
  const pants = torsoLoft(
    c,
    heights(-0.15, 0.1, 0.05),
    () => 0.004,
    (_y, _a, f) => col(botC, 1 + f * 0.05),
    0,
    true,
  );
  k.mesh(bot, pants);
  // Jacket or shirt: a shirt is tucked in at the belt, jackets cover the hips.
  const tucked = !st.coat && !st.plate && FABRIC.has(top) && !st.apron;
  const hem = tucked ? 0.055 : -0.06;
  const thick = (y: number) => 0.008 + Math.max(0, 0.04 - y) * 0.35;
  const shirt = torsoLoft(
    c,
    heights(hem, 0.615, 0.04, [0.5, 0.53, 0.56, 0.585, 0.6]),
    (y) => thick(y),
    (y, a, f) => {
      const v = col(topC, 1 + f * 0.06);
      // Darker under the arms, lighter over the shoulders.
      v.multiplyScalar(1 - 0.08 * sstep(0.75, 1, Math.abs(Math.sin(a))) * sstep(0.48, 0.38, y) + 0.04 * sstep(0.5, 0.58, y));
      return v;
    },
  );
  k.mesh(top, shirt);
  // Hem lip: the garment's edge rolls under with real thickness.
  if (detail)
    strip(
    T,
    c,
    Array.from({ length: GeoBuilder.seg(29, 13) }, (_, i) => [hem + 0.002, -(i / GeoBuilder.seg(28, 12)) * Math.PI * 2] as [number, number]),
    thick(hem) + 0.001,
    HEM,
    shade(fit.top, 0.85),
    0.6,
    4,
  );
  // Seams: shoulders and sides.
  if (detail)
    for (const s of [-1, 1]) {
      strip(T, c, along([hem + 0.01, s * Math.PI * 0.5], [0.47, s * Math.PI * 0.5], 6), thick(0.3) + 0.0005, 0.0016, shade(fit.top, 0.78), 0.4, 3);
      strip(T, c, along([0.505, s * 1.4], [0.6, s * 1.0], 4).map(([y, a]) => [y, a] as [number, number]), thick(0.55) + 0.0005, 0.0016, shade(fit.top, 0.78), 0.4, 3);
    }
  // Back yoke seam.
  if (detail) strip(T, c, along([0.47, Math.PI * 0.62], [0.47, Math.PI * 1.38], 8), thick(0.47) + 0.0005, 0.0015, shade(fit.top, 0.8), 0.4, 3);

  // ---- collar
  collar(k, T, c);
  // ---- coat tails
  if (st.coat) coatTails(k, c, st.coat);
  // ---- closure down the front
  const close = st.close ?? (st.plate || st.apron ? 'none' : 'zip');
  const frontY0 = st.coat ? -st.coat + 0.01 : hem + 0.006;
  if (close !== 'none' && !st.waistcoat) {
    const yTop = st.collar === 'high' ? 0.585 : 0.565;
    const placketOff = thick(0.3) + 0.0012;
    if (close === 'zip') {
      strip(M, c, along([Math.max(frontY0, hem), 0], [yTop, 0], 8), placketOff, 0.003, '#6a6a66', 0.35, 4);
      const { p } = onBody(c, yTop - 0.03, 0, placketOff + 0.004);
      rbox(k.on('metal'), p[0], p[1], p[2], 0.008, 0.02, 0.004, 0.002, '#8a8a84', {});
    } else {
      strip(T, c, along([Math.max(frontY0, hem), 0.0], [yTop, 0.0], 8), placketOff, 0.012, shade(fit.top, 0.92), 0.22, 4);
      const rows = close === 'double' ? [-0.16, 0.16] : [0];
      const metal = close === 'double' || close === 'toggles';
      for (const a of rows)
        for (let y = yTop - 0.04; y > hem + 0.02 && GeoBuilder.detail; y -= close === 'double' ? 0.075 : 0.06) {
          const { p, n } = onBody(c, y, a, placketOff + 0.003);
          if (close === 'toggles') {
            if (GeoBuilder.detail) k.on('wood').capsule(p[0], p[1], p[2], 0.005, 0.02, '#8a6a4a', { rot: [0, 0, Math.PI / 2] }, 6);
            else rbox(k.on('wood'), p[0], p[1], p[2], 0.03, 0.01, 0.01, 0, '#8a6a4a', { rot: [0, yawOf(n), 0] });
          }
          else k.on(metal ? 'metal' : 'plastic').tube(p[0], p[1], p[2], 0.0065, 0.0065, 0.004, metal ? fit.acc : shade(fit.top, 0.6), { rot: [Math.PI / 2, yawOf(n), 0] }, 8);
        }
    }
  }
  // ---- lapels
  if (st.lapels)
    for (const s of [-1, 1]) {
      const A = new Acc();
      const pts: [number, number, number][] = [
        [0.57, 0.38, 0.0],
        [0.5, 0.32, 0.04],
        [0.42, 0.14, 0.03],
        [0.36, 0.03, 0.0],
      ];
      const inner: V3[] = [],
        outer: V3[] = [];
      for (const [y, a, w] of pts) {
        const lift = st.waistcoat ? 0.006 : 0;
        inner.push(onBody(c, y, s * (a * 0.5 + (st.waistcoat ? 0.42 : 0)), thick(y) + 0.003 + lift).p);
        outer.push(onBody(c, y - w * 0.3, s * (a + w * 3 + 0.12 + (st.waistcoat ? 0.42 : 0)), thick(y) + 0.004 + lift).p);
      }
      A.grid([inner, outer], shade(fit.top, 0.9), true, s > 0);
      A.grid([inner, outer], shade(fit.top, 0.7), true, s < 0);
      k.mesh(top, A);
    }
  // ---- waistcoat (broker): a second layer with buttons and a watch chain
  if (st.waistcoat) {
    // Front panel only: the open coat frames it at the sides.
    const wc = new Acc();
    const cols = GeoBuilder.seg(14, 8);
    const wcRings = heights(0.075, 0.5, 0.04).map((y) =>
      Array.from({ length: cols }, (_, j) => onBody(c, y, 0.95 - (j / (cols - 1)) * 1.9, thick(y) + 0.0045).p),
    );
    wc.grid(wcRings, (_i, j) => col(shade(fit.acc, 0.7), 1 + 0.05 * Math.sin(j * 2.1)), true, true);
    k.mesh('twill', wc);
    for (let y = 0.42; y > 0.06; y -= 0.06) {
      const { p, n } = onBody(c, y, 0, thick(y) + 0.008);
      k.on('metal').tube(p[0], p[1], p[2], 0.0055, 0.0055, 0.003, '#c8a860', { rot: [Math.PI / 2, yawOf(n), 0] }, 8);
    }
    strip(T, c, along([0.075, 0], [0.5, 0], 6), thick(0.3) + 0.0085, 0.002, shade(fit.acc, 0.45), 0.4, 3);
    // V opening showing the shirt.
    strip(T, c, along([0.48, 0.0], [0.6, 0.0], 3), thick(0.55) + 0.002, 0.03, '#d8d0c0', 0.15, 4);
  }
  if (st.watch) {
    const chain: V3[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const a = -0.25 + t * 0.75,
        y = 0.13 - Math.sin(t * Math.PI) * 0.04;
      chain.push(onBody(c, y, a, thick(y) + 0.012).p);
    }
    M.sweep(chain, 0.0016, '#d8b860', { sides: 4 });
    const { p, n } = onBody(c, 0.115, 0.5, thick(0.1) + 0.012);
    k.on('metal').tube(p[0], p[1], p[2], 0.012, 0.012, 0.005, '#d8b860', { rot: [Math.PI / 2, yawOf(n), 0] }, 12);
  }
  // ---- chest pockets with flaps and buttons
  if (!st.plate && !st.apron && !st.waistcoat && !st.scrap && (st.pockets || st.close !== 'double'))
    for (const s of [-1, 1]) {
      if (st.strap === 'sash' && s < 0) continue;
      const y = 0.4;
      const { p, n } = onBody(c, y, s * 0.42, thick(y) + 0.003);
      const ry = yawOf(n);
      rbox(k.on(top), p[0], p[1] - 0.008, p[2], 0.07, 0.07, 0.008, 0.004, shade(fit.top, 0.94), { rot: [-0.06, ry, 0] });
      rbox(k.on(top), p[0] + n[0] * 0.004, p[1] + 0.024, p[2] + n[2] * 0.004, 0.074, 0.024, 0.008, 0.004, shade(fit.top, 0.86), { rot: [-0.15, ry, 0] });
      if (detail) k.on('plastic').tube(p[0] + n[0] * 0.009, p[1] + 0.02, p[2] + n[2] * 0.009, 0.004, 0.004, 0.003, shade(fit.top, 0.55), { rot: [Math.PI / 2, ry, 0] }, 6);
    }
  // ---- armour plate on the chest
  if (st.plate) chestPlate(k, c, st.plate);
  // ---- scrap armour (raiders)
  if (st.scrap) scrapArmour(k, c);
  // ---- belt with buckle, loops and pouches
  belt(k, c, thick);
  // ---- straps
  straps(k, c, thick, D);
  if (st.scarf) scarf(k, c);
  if (st.hood === 'down') hoodDown(k, c);
  if (st.canisters)
    for (const a of [-0.38, -0.13, 0.13, 0.38]) {
      const { p } = onBody(c, 0.0, a, 0.034);
      k.on('metal').tube(p[0], p[1], p[2], 0.026, 0.026, 0.11, fit.acc, { jitter: 0.1 }, 12);
      k.on('paint').tube(p[0], p[1] + 0.03, p[2], 0.028, 0.028, 0.016, '#8a2a1a', {}, 12);
      k.on('metal').tube(p[0], p[1] + 0.062, p[2], 0.008, 0.008, 0.014, '#5a5a54', {}, 6);
    }
  if (st.apron) apron(k, c);
  if (st.shells) shells(k, c);
  if (st.bag) satchel(k, c, outfit === 'medic');
  if (T.count) k.mesh(top, T);
  if (D.count) k.mesh('leather', D);
  if (L.count) k.mesh('leather', L);
  if (M.count) k.mesh('metal', M);
}

function collar(k: Kit, T: Acc, c: BodyCtx): void {
  const { st, fit } = c;
  const n = GeoBuilder.seg(28, 12);
  const neckR = (c.fem ? 0.053 : 0.06) * (1 + 0.06 * c.build);
  // The neck leans forward from the shoulders: its centre sits behind the chest's.
  const NZ = -0.012;
  if (st.collar === 'high' || st.hood === 'up') {
    // Stand collar with a little opening at the front.
    const A = new Acc();
    const gap = 0.22;
    const rows: [number, number][] = [
      [0.575, neckR + 0.014],
      [0.61, neckR + 0.008],
      [0.645, neckR + 0.005],
      [0.652, neckR],
      [0.64, neckR - 0.002],
    ];
    const rings = rows.map(([y, r]) => Array.from({ length: n }, (_, j) => {
      const a = gap + (j / (n - 1)) * (Math.PI * 2 - gap * 2);
      return [Math.sin(a) * r * 1.08, ty(y), Math.cos(a) * r + NZ] as V3;
    }));
    A.grid(rings, (i) => col(fit.top, i >= 3 ? 0.8 : 0.95), true, false);
    k.mesh(st.top, A);
    return;
  }
  if (st.collar === 'turn') {
    // Fold-down collar: band round the neck turning out over the shoulders, points at the front.
    const A = new Acc();
    const gap = 0.3;
    const rings: V3[][] = [[], [], [], []];
    for (let j = 0; j < n; j++) {
      const t = j / (n - 1);
      const a = gap + t * (Math.PI * 2 - gap * 2);
      const front = Math.pow(Math.cos(a) * 0.5 + 0.5, 3);
      const s = Math.sin(a),
        co = Math.cos(a);
      const r0 = neckR + 0.006,
        r1 = neckR + 0.012,
        r2 = neckR + 0.035 + front * 0.02;
      rings[0]!.push([s * r0 * 1.1, ty(0.58), co * r0 + NZ]);
      rings[1]!.push([s * r1 * 1.1, ty(0.628 - front * 0.02), co * r1 + NZ]);
      rings[2]!.push([s * (r1 + 0.006) * 1.12, ty(0.625 - front * 0.024), co * (r1 + 0.006) + NZ + 0.002]);
      rings[3]!.push([s * r2 * 1.15, ty(0.588 - front * 0.06), co * r2 + front * 0.012 + NZ + 0.004]);
    }
    A.grid(rings, (i) => col(fit.top, i === 3 ? 0.9 : 1.04), true, true);
    A.grid(rings, (i) => col(fit.top, i === 3 ? 0.6 : 0.75), true, false);
    k.mesh(st.top, A);
  } else {
    // Simple round neckline rib.
    const pts = Array.from({ length: n + 1 }, (_, j) => {
      const a = (j / n) * Math.PI * 2;
      return [Math.sin(a) * (neckR + 0.008) * 1.1, ty(0.598), Math.cos(a) * (neckR + 0.008) + NZ] as V3;
    });
    T.sweep(pts, 0.006, shade(fit.top, 0.85), { sides: 5 });
  }
}

function coatTails(k: Kit, c: BodyCtx, L: number): void {
  const { st, fit } = c;
  const n = GeoBuilder.seg(26, 12);
  const rowsN = GeoBuilder.detail ? 6 : 4;
  const gap = st.close === 'double' ? 0.18 : st.waistcoat ? 0.5 : 0.32;
  const rings: V3[][] = [];
  const C: THREE.Color[][] = [];
  for (let i = 0; i < rowsN; i++) {
    const t = i / (rowsN - 1);
    const y = 0.07 - t * (L + 0.07);
    const ring: V3[] = [],
      cr: THREE.Color[] = [];
    for (let j = 0; j < n; j++) {
      const a = -(gap + (j / (n - 1)) * (Math.PI * 2 - gap * 2));
      // Drape: flares out with soft vertical folds growing towards the hem.
      // Below the hips the coat hangs from the hip section and flares over the legs.
      const yb = Math.max(-0.06, y);
      const below = Math.max(0, -0.06 - y);
      const folds = Math.sin(a * 7 + 0.6) * 0.008 * t * t + Math.sin(a * 12) * 0.003 * t;
      const { p } = onBody(c, yb, a, 0.016 + Math.max(0, 0.03 - y) * 0.16 + below * 0.04 + t * t * 0.008 + folds);
      ring.push([p[0], y, p[2]]);
      cr.push(col(fit.top, 0.94 + folds * 8));
    }
    rings.push(ring);
    C.push(cr);
  }
  const A = new Acc();
  A.grid(rings, (i, j) => C[i]![j]!, true);
  // Inside: a darker lining.
  A.grid(rings, (i, j) => C[i]![j]!.clone().multiplyScalar(0.6), true, true);
  // Hem.
  const last = rings[rings.length - 1]!;
  A.sweep(last.map((p) => [p[0], p[1] + 0.002, p[2]] as V3), 0.004, shade(fit.top, 0.8), { sides: 4, flat: 0.6 });
  k.mesh(st.top, A);
}

function chestPlate(k: Kit, c: BodyCtx, colr: string): void {
  const { st, fit } = c;
  const P = new Acc();
  const n = GeoBuilder.seg(22, 10);
  const ys = heights(0.22, 0.5, 0.035);
  const span = 1.15;
  const rings = ys.map((y) => Array.from({ length: n }, (_, j) => onBody(c, y, -span + (j / (n - 1)) * span * 2, 0.022 + 0.008 * Math.cos(((j / (n - 1)) * 2 - 1) * 1.4)).p));
  P.grid(rings, (i) => col(colr, 0.96 + i * 0.01), true, false);
  // Back plate.
  const back = ys.map((y) => Array.from({ length: n }, (_, j) => onBody(c, y, Math.PI - span * 0.8 + (j / (n - 1)) * span * 1.6, 0.02).p));
  P.grid(back, () => col(colr, 0.85), true, false);
  // Rims and segmented belly plates.
  const rim = (y: number, a0: number, a1: number, out: number) => strip(P, c, along([y, a0], [y, a1], 8), out, 0.005, shade(colr, 0.78), 0.6, 4);
  rim(0.22, -span, span, 0.028);
  rim(0.5, -span, span, 0.026);
  for (let i = 0; i < 2; i++) {
    const y = 0.17 - i * 0.05;
    const seg = ys.slice(0, 2).map((_, r) => Array.from({ length: n }, (_, j) => onBody(c, y + r * 0.04, -0.9 + (j / (n - 1)) * 1.8, 0.02).p));
    P.grid(seg, () => col(colr, 0.9 - i * 0.04), true, false);
  }
  if (st.panels && GeoBuilder.detail) {
    strip(P, c, along([0.25, 0], [0.48, 0], 5), 0.034, 0.0018, shade(colr, 0.6), 0.5, 3);
    for (const s of [-1, 1]) strip(P, c, along([0.3, s * 0.55], [0.46, s * 0.85], 4), 0.03, 0.0018, shade(colr, 0.6), 0.5, 3);
  }
  k.mesh('paint', P);
  // Faction stripe and rivets.
  if (st.top === 'plastic' || fit.acc === '#c83a2a') {
    const { p, n: nn } = onBody(c, 0.44, 0.45, 0.034);
    rbox(k.on('paint'), p[0], p[1], p[2], 0.06, 0.016, 0.006, 0.003, fit.acc, { rot: [0, yawOf(nn), 0] });
  }
  if (GeoBuilder.detail)
    for (const a of [-0.9, -0.45, 0.45, 0.9]) {
      const { p } = onBody(c, 0.235, a, 0.03);
      k.on('metal').sphere(p[0], p[1], p[2], 0.005, '#8a8a84', {}, 6);
    }
}

function scrapArmour(k: Kit, c: BodyCtx): void {
  // A slab of tyre tread strapped over the chest.
  const A = new Acc();
  const n = GeoBuilder.seg(18, 8);
  const ys = heights(0.24, 0.47, 0.03);
  const rings = ys.map((y) => Array.from({ length: n }, (_, j) => onBody(c, y, -0.75 + (j / (n - 1)) * 1.5, 0.024).p));
  A.grid(rings, (i, j) => col('#1e1e1e', (j + i) % 2 ? 0.75 : 1.1), true, false);
  // Tread blocks.
  if (GeoBuilder.detail)
    for (let i = 0; i < 4; i++)
      for (const a of [-0.45, 0, 0.45]) {
        const { p, n: nn } = onBody(c, 0.27 + i * 0.055, a, 0.03);
        rbox(k.on('rubber'), p[0], p[1], p[2], 0.04, 0.02, 0.012, 0.003, '#242424', { rot: [0, yawOf(nn), 0.3] });
      }
  k.mesh('rubber', A);
  // A bent road sign on the back.
  const S = new Acc();
  const back = heights(0.2, 0.48, 0.04).map((y) => Array.from({ length: 8 }, (_, j) => onBody(c, y, Math.PI - 0.6 + (j / 7) * 1.2, 0.03).p));
  S.grid(back, (i, j) => col((i + j) % 4 < 2 ? '#c8c4b8' : '#a82820', 1), true, false);
  k.mesh('paint', S);
  // Spikes on the shoulders.
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const { p, n } = onBody(c, 0.5, s * (1.2 + i * 0.22), 0.012);
      k.cone('metal', p, [p[0] + n[0] * 0.04, p[1] + 0.05, p[2] + n[2] * 0.04], 0.008, 0.0005, '#9a9284', {}, 6);
    }
}

function belt(k: Kit, c: BodyCtx, thick: (y: number) => number): void {
  const { st } = c;
  const y = 0.068;
  const leather = st.top === 'plastic' && st.plate ? '#3a3e42' : '#2e2420';
  const n = GeoBuilder.seg(26, 12);
  const out = (st.coat ? 0.02 : thick(y)) + 0.004;
  const A = new Acc();
  const rings = [y - 0.019, y, y + 0.019].map((yy, r) => Array.from({ length: n }, (_, j) => onBody(c, yy, -(j / n) * Math.PI * 2, out + (r === 1 ? 0.003 : 0)).p));
  A.grid(rings, (i) => col(leather, i === 1 ? 1.1 : 0.9), false, true);
  k.mesh('leather', A);
  // Buckle frame and prong.
  const { p, n: nn } = onBody(c, y, 0, out + 0.005);
  const ry = yawOf(nn);
  const M = k.on('metal');
  for (const [dx, dy, w, h] of [
    [0, 0.017, 0.05, 0.006],
    [0, -0.017, 0.05, 0.006],
    [-0.022, 0, 0.006, 0.04],
    [0.022, 0, 0.006, 0.04],
  ] as const)
    rbox(M, p[0] + dx, p[1] + dy, p[2] + 0.001, w, h, 0.006, 0.002, '#a89a78', { rot: [0, ry, 0] });
  if (GeoBuilder.detail) rbox(M, p[0] - 0.004, p[1], p[2] + 0.004, 0.028, 0.004, 0.003, 0.0015, '#8a7c5c', { rot: [0, ry, 0] });
  // Pouches with flaps and press studs.
  for (const [a, w] of [
    [0.95, 0.07],
    [Math.PI * 0.82, 0.09],
    [-1.1, 0.06],
  ] as const) {
    if (a < 0 && !st.pockets) continue;
    const q = onBody(c, 0.035, a, out + 0.02);
    const r2 = yawOf(q.n);
    rbox(k.on('leather'), q.p[0], q.p[1], q.p[2], w, 0.075, 0.038, 0.01, shade(leather, 1.45), { rot: [0, r2, 0] });
    rbox(k.on('leather'), q.p[0] + q.n[0] * 0.006, q.p[1] + 0.03, q.p[2] + q.n[2] * 0.006, w + 0.006, 0.03, 0.036, 0.008, shade(leather, 1.25), { rot: [-0.12, r2, 0] });
    if (GeoBuilder.detail) k.on('metal').tube(q.p[0] + q.n[0] * 0.026, q.p[1] + 0.024, q.p[2] + q.n[2] * 0.026, 0.004, 0.004, 0.003, '#9a9a90', { rot: [Math.PI / 2, r2, 0] }, 6);
  }
}

function straps(k: Kit, c: BodyCtx, thick: (y: number) => number, D: Acc): void {
  const { st, fit } = c;
  const off = (y: number) => thick(y) + 0.006 + (st.plate ? 0.03 : 0) + (st.scrap ? 0.02 : 0);
  const buckle = (y: number, a: number) => {
    const { p, n } = onBody(c, y, a, off(y) + 0.004);
    rbox(k.on('metal'), p[0], p[1], p[2], 0.03, 0.026, 0.005, 0.002, '#9a9a92', { rot: [0, yawOf(n), 0] });
  };
  if (st.strap === 'sash' || st.strap === 'bandolier') {
    // Across the chest from one shoulder to the opposite hip and round the back.
    const s = st.strap === 'sash' ? -1 : 1;
    const pts: [number, number][] = [];
    const N = GeoBuilder.detail ? 14 : 8;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      pts.push([0.54 - t * 0.5, s * (1.25 - t * 2.1)]);
    }
    const back: [number, number][] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      back.push([0.04 + t * 0.5, -s * (0.85 + t * (Math.PI * 2 - 2.1))]);
    }
    const colr = st.strap === 'sash' ? shade(fit.acc, 0.75) : '#3a2a1e';
    const ps: V3[] = [],
      ns: V3[] = [];
    for (const [y, a] of [...pts, ...back]) {
      const r = onBody(c, y, a, off(y));
      ps.push(r.p);
      ns.push(r.n);
    }
    D.sweep(ps.slice(0, N + 1), 0.022, colr, { sides: 4, flat: 0.18, up: ns.slice(0, N + 1) });
    D.sweep(ps.slice(N + 1), 0.022, colr, { sides: 4, flat: 0.18, up: ns.slice(N + 1) });
    if (st.strap === 'bandolier')
      for (let i = 2; i < N - 1; i++) {
        const p = ps[i]!,
          n = ns[i]!;
        k.on('metal').tube(p[0] + n[0] * 0.012, p[1], p[2] + n[2] * 0.012, 0.0085, 0.007, 0.045, '#b08840', { rot: [0, 0, -s * 0.7] }, 6);
      }
    else buckle(0.3, s * 0.25);
  } else if (st.strap === 'harness') {
    const colr = '#2a2622';
    for (const s of [-1, 1]) {
      // Over the shoulder, down the chest and the back.
      const front: [number, number][] = [
        [0.6, s * 1.3],
        [0.55, s * 0.62],
        [0.45, s * 0.42],
        [0.3, s * 0.4],
        [0.1, s * 0.42],
      ];
      const back: [number, number][] = [
        [0.6, s * 1.9],
        [0.5, s * 2.55],
        [0.3, s * 2.7],
        [0.1, s * 2.65],
      ];
      for (const line of [front, back]) {
        const ps: V3[] = [],
          ns: V3[] = [];
        for (const [y, a] of line) {
          const r = onBody(c, y, a, off(y));
          ps.push(r.p);
          ns.push(r.n);
        }
        D.sweep(ps, 0.016, colr, { sides: 4, flat: 0.2, up: ns });
      }
      buckle(0.3, s * 0.4);
    }
    const ps: V3[] = [],
      ns: V3[] = [];
    for (let i = 0; i <= 6; i++) {
      const r = onBody(c, 0.36, -0.42 + (i / 6) * 0.84, off(0.36));
      ps.push(r.p);
      ns.push(r.n);
    }
    D.sweep(ps, 0.013, colr, { sides: 4, flat: 0.25, up: ns });
    buckle(0.36, 0);
  }
}

function scarf(k: Kit, c: BodyCtx): void {
  const { fit } = c;
  const A = new Acc();
  const n = GeoBuilder.seg(24, 10);
  const r = (c.fem ? 0.068 : 0.074) * (1 + 0.06 * c.build);
  // Two turns round the neck, the lower one looser.
  for (const [y, g, tilt] of [
    [0.578, 1.12, 0.01],
    [0.6, 1.0, 0.006],
  ] as const) {
    const ring = Array.from({ length: n + 1 }, (_, j) => {
      const a = (j / n) * Math.PI * 2;
      return [Math.sin(a) * r * g * 1.06, ty(y) + Math.cos(a) * tilt, Math.cos(a) * r * g - 0.006] as V3;
    });
    A.sweep(ring, 0.016, (i) => col(fit.acc, 0.9 + 0.12 * Math.sin(i * 1.7 + y * 50)), { sides: 6, flat: 0.8, up: radialUp(ring, -0.006) });
  }
  // Knot and two loose ends.
  const knot: V3 = [0.03, ty(0.565), r + 0.006];
  A.sweep([knot, [knot[0] + 0.006, knot[1] - 0.008, knot[2] + 0.004]], 0.017, shade(fit.acc, 0.95), { sides: 7 });
  for (const [dx, len] of [
    [0.012, 0.1],
    [0.04, 0.075],
  ] as const) {
    const ps: V3[] = [];
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      const y = 0.555 - t * len;
      const q = onBody(c, Math.min(0.55, y), 0.1 + dx * 2, 0.02).p;
      ps.push([knot[0] + dx * t, q[1], q[2] + 0.006]);
    }
    A.sweep(ps, ps.map((_, i) => 0.019 + i * 0.001), shade(fit.acc, 0.88), { sides: 6, flat: 0.2, up: [0, 0, 1] });
  }
  k.mesh('knit', A);
}

function hoodDown(k: Kit, c: BodyCtx): void {
  const { fit, st } = c;
  const A = new Acc();
  const n = GeoBuilder.seg(20, 8);
  const rows = GeoBuilder.detail ? 6 : 4;
  // Hood folded behind the neck: a pouch of cloth resting on the upper back.
  const rings: V3[][] = [];
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1);
    const ring: V3[] = [];
    for (let j = 0; j < n; j++) {
      const u = j / (n - 1);
      const a = Math.PI * (0.45 + u * 1.1);
      const lift = Math.sin(u * Math.PI);
      const { p, n: nn } = onBody(c, 0.6 - t * 0.12 * lift, a, 0.012 + Math.sin(t * Math.PI) * 0.035 * lift);
      ring.push([p[0] + nn[0] * 0.004, p[1] + 0.012 * (1 - t), p[2]]);
    }
    rings.push(ring);
  }
  A.grid(rings, (i) => col(fit.top, 0.9 - i * 0.03), true, true);
  A.grid(rings, () => col(fit.top, 0.55), true);
  k.mesh(st.top, A);
}

function apron(k: Kit, c: BodyCtx): void {
  const A = new Acc();
  const ys = heights(-0.45, 0.44, 0.05);
  const n = 9;
  const rings = ys.map((y) =>
    Array.from({ length: n }, (_, j) => {
      const a = -0.95 + (j / (n - 1)) * 1.9;
      const yy = Math.max(y, -0.12);
      const { p } = onBody(c, yy, a * (y < 0.2 ? 1 : 0.85), 0.03);
      const drop = y < -0.12 ? (-0.12 - y) * 0.15 : 0;
      return [p[0], y, p[2] + drop] as V3;
    }),
  );
  A.grid(rings, (i, j) => col('#4a3a2a', 0.92 + 0.08 * Math.sin(j * 2.1 + i * 0.3)), true, true);
  A.grid(rings, () => col('#3a2a1e', 0.7), true, false);
  k.mesh('leather', A);
  // Neck strap, pocket, welding goggles hooked to it.
  for (const s of [-1, 1]) {
    const ps = [onBody(c, 0.44, s * 0.8, 0.032).p, onBody(c, 0.56, s * 0.55, 0.01).p, onBody(c, 0.61, s * 0.9, 0.006).p];
    const S = new Acc();
    S.sweep(ps, 0.009, '#3a2a1e', { sides: 4, flat: 0.3 });
    k.mesh('leather', S);
  }
  const { p } = onBody(c, 0.12, 0, 0.036);
  rbox(k.on('leather'), p[0], p[1], p[2], 0.2, 0.1, 0.012, 0.005, '#3e3022', {});
  rbox(k.on('leather'), p[0], p[1] + 0.04, p[2] + 0.004, 0.205, 0.024, 0.012, 0.005, '#352818', { rot: [-0.1, 0, 0] });
}

function shells(k: Kit, c: BodyCtx): void {
  // Cord necklace with shells and kelp fronds tucked under the belt.
  const ps: V3[] = [];
  for (let i = 0; i <= 12; i++) {
    const a = -1.3 + (i / 12) * 2.6;
    ps.push(onBody(c, 0.5 - Math.cos(a * 0.9) * 0.08, a, 0.03).p);
  }
  const S = new Acc();
  S.sweep(ps, 0.0022, '#5a4a32', { sides: 4 });
  k.mesh('leather', S);
  for (let i = 2; i <= 10; i += 2) {
    const p = ps[i]!;
    k.on('chitin').lathe(
      [
        [0.0, 0],
        [0.012, 0.004],
        [0.009, 0.014],
        [0.0, 0.02],
      ],
      p[0],
      p[1] - 0.022,
      p[2] + 0.006,
      i % 4 ? '#e0d0b8' : '#c8a890',
      { rot: [0.2, 0, 0] },
      8,
    );
  }
  for (let i = 0; i < 5; i++) {
    const a = -0.5 + i * 0.25;
    const { p } = onBody(c, 0.05, a, 0.04);
    k.blade('cloth', [p[0], 0.06, p[2]], [p[0] * 1.1, -0.24 - (i % 2) * 0.06, p[2] + 0.01], [0.022, 0.03, 0.02, 0.008], i % 2 ? '#3a5a30' : '#4a6a34', i * 0.7);
  }
}

function satchel(k: Kit, c: BodyCtx, cross: boolean): void {
  const s = c.st.strap === 'sash' ? 1 : -1;
  const x = s * (onBody(c, 0, s * Math.PI * 0.5, 0.03).p[0] * s + 0.035);
  const L = k.on('leather');
  const bag = cross ? '#e0dcd0' : '#5a4632';
  rbox(L, x, 0.0, 0.035, 0.07, 0.16, 0.2, 0.03, bag, { rot: [0, 0, s * 0.06] });
  rbox(L, x + s * 0.03, 0.055, 0.035, 0.022, 0.07, 0.205, 0.012, shade(bag, 0.85), { rot: [0, 0, s * 0.06] });
  rbox(k.on('metal'), x + s * 0.044, 0.035, 0.035, 0.004, 0.018, 0.02, 0.002, '#9a9a90', {});
  if (cross) {
    rbox(k.on('paint'), x + s * 0.037, -0.01, 0.035, 0.004, 0.06, 0.018, 0.002, '#c83a2a', {});
    rbox(k.on('paint'), x + s * 0.037, -0.01, 0.035, 0.004, 0.018, 0.06, 0.002, '#c83a2a', {});
  }
}

// ------------------------------------------------------------------ arms

/** Arm surface radius profile (arm-local y, radius, forward offset). */
const ARM: [number, number, number][] = [
  [0.024, 0.0, 0],
  [0.018, 0.028, 0],
  [0.002, 0.044, 0],
  [-0.03, 0.051, 0],
  [-0.08, 0.048, 0],
  [-0.14, 0.046, 0],
  [-0.2, 0.046, 0.002],
  [-0.26, 0.042, 0.0],
  [-0.3, 0.04, 0.0],
  [-0.35, 0.042, 0.004],
  [-0.41, 0.039, 0.008],
  [-0.47, 0.033, 0.011],
  [-0.515, 0.029, 0.013],
];

function armLoft(side: number, y0: number, y1: number, out: number, color: (y: number, a: number) => THREE.Color, muscle = 0, R = 1): Acc {
  const A = new Acc();
  const n = GeoBuilder.seg(18, 8);
  const prof = ARM.filter(([y], i) => y <= y0 + 1e-6 && y >= y1 - 1e-6 && (GeoBuilder.detail || i % 2 === 0 || i < 3));
  const ys = prof.map((p) => p[0]);
  if (ys[0]! < y0) ys.unshift(y0);
  if (ys[ys.length - 1]! > y1) ys.push(y1);
  const at = (y: number): [number, number] => {
    for (let i = 0; i < ARM.length - 1; i++) {
      const a = ARM[i]!,
        b = ARM[i + 1]!;
      if (y <= a[0] && y >= b[0]) {
        const t = (a[0] - y) / (a[0] - b[0]);
        return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      }
    }
    return [ARM[ARM.length - 1]![1], ARM[ARM.length - 1]![2]];
  };
  const rings = ys.map((y) => {
    const [r0, fz] = at(y);
    return Array.from({ length: n }, (_, j) => {
      const a = -(j / n) * Math.PI * 2;
      const sx = Math.sin(a),
        cz = Math.cos(a);
      let r = r0 * R + (r0 > 0.01 ? out : out * 0.3);
      // Biceps in front, forearm muscle on the outside, elbow crease.
      r += muscle * (0.005 * gauss(y + 0.17, 0.06) * Math.max(0, cz) + 0.004 * gauss(y + 0.37, 0.04) * Math.max(0, sx * side) + 0.002 * gauss(y + 0.37, 0.05));
      if (out > 0) r += 0.0018 * Math.sin(a * 5 + y * 60) * gauss(y + 0.29, 0.03);
      return [sx * r * 0.94, y * AL, fz + cz * r * 1.04] as V3;
    });
  });
  A.grid(rings, (i, j) => color(ys[i]!, -(j / n) * Math.PI * 2));
  return A;
}

export function armParts(k: Kit, side: number, c: BodyCtx): void {
  const { fit, st } = c;
  const R = (c.fem ? 0.9 : 1) + 0.05 * c.build;
  const top = st.top;
  const topC = new THREE.Color(fit.top);
  const detail = GeoBuilder.detail;
  const cuffY = st.rolled ? -0.3 : -0.495;
  const sleeve = armLoft(side, 0.024, cuffY, 0.006, (y, a) => {
    const crease = gauss(y + 0.29, 0.025) * Math.max(0, Math.cos(a));
    return col(topC, (1 - 0.18 * crease) * (1 + 0.04 * Math.sin(a * 5 + y * 60) * gauss(y + 0.29, 0.03)) * (1 - 0.06 * sstep(-0.2, -0.5, y)));
  }, 0.4, R);
  k.mesh(top, sleeve);
  const S = new Acc();
  // Cuff or rolled-up sleeve.
  const ring = (y: number, r: number, fz: number) =>
    Array.from({ length: GeoBuilder.seg(19, 9) }, (_, j) => {
      const a = (j / GeoBuilder.seg(18, 8)) * Math.PI * 2;
      return [Math.sin(a) * r * 0.94, y * AL, fz + Math.cos(a) * r * 1.04] as V3;
    });
  if (st.rolled) {
    S.sweep(ring(-0.29, 0.044 * R + 0.009, 0), 0.011, shade(fit.top, 1.06), { sides: 6 });
    if (detail) S.sweep(ring(-0.272, 0.044 * R + 0.007, 0), 0.008, shade(fit.top, 0.92), { sides: 5 });
    // Bare forearm.
    const skin = new THREE.Color(c.skin);
    k.mesh('skin', armLoft(side, -0.29, -0.52, 0, (y, a) => col(skin, 1 - 0.06 * Math.max(0, -Math.cos(a)) + 0.03 * gauss(y + 0.36, 0.05)), 1, R));
  } else S.sweep(ring(-0.49, 0.034 * R + 0.008, 0.011), 0.007, shade(fit.top, 0.82), { sides: 5 });
  // Elbow patches.
  if (st.patches && !st.rolled) {
    const p: V3 = [0, -0.29 * AL, -0.045 * R - 0.004];
    k.on(top).sphere(p[0], p[1], p[2], 0.032, shade(fit.top, 0.75), { scale: [1, 1.3, 0.22] }, 10);
  }
  // Epaulettes with fringe.
  if (st.epaulettes) {
    rbox(k.on('cloth'), side * 0.005, 0.058, 0, 0.1, 0.018, 0.1, 0.008, fit.acc, { rot: [0, 0, -side * 0.2] });
    if (detail)
      for (let i = 0; i < 7; i++) {
        const z = -0.045 + i * 0.015;
        k.limb('metal', [side * 0.05, 0.05, z], [side * 0.058, 0.02, z], 0.0035, fit.acc, {}, 4);
      }
  }
  // Armband (left arm) with a cross for medics.
  if (st.armband && side < 0) {
    const band = ring(-0.12, 0.05 * R + 0.006, 0);
    S.sweep(band, 0.016, st.armband, { sides: 4, flat: 0.25, up: radialUp(band) });
    if (st.armband === '#e8e4dc') {
      rbox(k.on('paint'), side * 0.057 * R, -0.12 * AL, 0, 0.004, 0.022, 0.008, 0.001, '#c83a2a', {});
      rbox(k.on('paint'), side * 0.057 * R, -0.12 * AL, 0, 0.004, 0.008, 0.022, 0.001, '#c83a2a', {});
    }
  }
  // Shoulder patch / insignia.
  if (st.patch) {
    k.on('cloth').sphere(side * 0.056 * R, -0.08 * AL, 0.004, 0.024, st.patch, { scale: [0.2, 1.1, 0.9] }, 10);
    if (detail) k.on('metal').sphere(side * 0.06 * R, -0.08 * AL, 0.004, 0.009, '#d8c070', { scale: [0.3, 1, 1] }, 6);
  }
  if (S.count) k.mesh(top, S);
  // The hand is modelled on the old short rig (wrist at −0.515) and placed and scaled about the real wrist.
  const hk = new Kit();
  hand(hk, side, c, R);
  hk.transferTo(k, HAND_M);
}

const HAND_M = new THREE.Matrix4().makeTranslation(0, WRIST_Y, 0).multiply(new THREE.Matrix4().makeScale(HS, HS, HS)).multiply(new THREE.Matrix4().makeTranslation(0, 0.515, 0));

/** Hand at the wrist: palm, four curled fingers, thumb; gloved per style. Mitten on Low. */
function hand(k: Kit, side: number, c: BodyCtx, R: number): void {
  const { st } = c;
  const glove = !!st.gloves;
  const wet = st.top === 'rubber' || st.top === 'neoprene';
  const surf: Wear = glove ? (wet ? 'rubber' : 'leather') : 'skin';
  const hc = glove ? (wet ? '#1e2224' : st.top === 'plastic' && st.plate ? '#3a3e42' : '#2a2622') : c.skin;
  const H = k.on(surf);
  const w = R * (c.fem ? 0.92 : 1);
  // Palm faces the thigh (−X on the right side), thumb forward (+Z).
  const px = -side * 0.002;
  rbox(H, px, -0.575, 0.012, 0.03 * w, 0.085, 0.074 * w, 0.013, hc, { rot: [0.05, 0, side * 0.05] });
  if (glove) k.on(surf).tube(0, -0.522, 0.012, 0.038 * w, 0.034 * w, 0.03, hc, {}, 12);
  if (!GeoBuilder.detail) {
    // Mitten: fingers as one block, plus the thumb.
    rbox(H, px - side * 0.006, -0.645, 0.014, 0.024 * w, 0.065, 0.07 * w, 0.011, hc, { rot: [0.06, 0, side * 0.2] });
    k.limb(surf, [-side * 0.008, -0.56, 0.05 * w], [-side * 0.02, -0.61, 0.064 * w], 0.011 * w, hc, {}, 6);
    return;
  }
  const A = new Acc();
  const kc = new THREE.Color(hc);
  const nail = new THREE.Color(mix(c.skin, '#f0d8d0', 0.35));
  const lens = [
    [0.04, 0.026, 0.02],
    [0.044, 0.029, 0.021],
    [0.041, 0.027, 0.02],
    [0.032, 0.021, 0.018],
  ];
  for (let f = 0; f < 4; f++) {
    const z = 0.012 + (0.027 - f * 0.018) * w;
    const r = (0.0088 - f * 0.0006) * w;
    let p: V3 = [px - side * 0.002, -0.615 + Math.abs(f - 1.3) * 0.004, z];
    const pts: V3[] = [p];
    let ang = 0.15 + f * 0.04;
    for (const L of lens[f]!) {
      // Curl towards the palm.
      p = [p[0] - side * Math.sin(ang) * L, p[1] - Math.cos(ang) * L, p[2] + (f - 1.5) * 0.002];
      pts.push(p);
      ang += 0.32;
    }
    A.sweep(pts, [r, r * 0.95, r * 0.88, r * 0.78], (i) => (i === pts.length - 1 && !glove ? nail : kc), { sides: 6, flat: 0.85, up: [side, 0, 0] });
    // Knuckle.
    A.sweep([[px + side * 0.006, -0.612, z], [px + side * 0.007, -0.618, z]], r * 0.9, kc, { sides: 5 });
  }
  // Thumb from the heel of the palm, forward and curling in.
  const t0: V3 = [px - side * 0.008, -0.555, 0.044 * w],
    t1: V3 = [px - side * 0.016, -0.585, 0.06 * w],
    t2: V3 = [px - side * 0.022, -0.612, 0.064 * w],
    t3: V3 = [px - side * 0.026, -0.632, 0.058 * w];
  A.sweep([t0, t1, t2, t3], [0.0125 * w, 0.0105 * w, 0.0095 * w, 0.0085 * w], kc, { sides: 6 });
  k.mesh(surf, A);
  if (st.rings && side < 0) k.on('metal').torus(px - side * 0.004, -0.632, 0.012 + 0.009 * w, 0.0095, 0.0022, '#d8b860', { rot: [0, 0, 0] }, 10);
}

// ------------------------------------------------------------------ legs

const LEG: [number, number, number][] = [
  [0.05, 0.07, 0],
  [0.0, 0.085, 0],
  [-0.1, 0.081, 0.002],
  [-0.2, 0.077, 0.003],
  [-0.32, 0.067, 0.004],
  [-0.42, 0.058, 0.008],
  [-0.475, 0.056, 0.012],
  [-0.53, 0.055, 0.004],
  [-0.6, 0.058, -0.008],
  [-0.68, 0.053, -0.006],
  [-0.76, 0.047, -0.003],
  [-0.84, 0.043, 0],
  [-0.9, 0.044, 0],
];

function legAt(y: number): [number, number] {
  for (let i = 0; i < LEG.length - 1; i++) {
    const a = LEG[i]!,
      b = LEG[i + 1]!;
    if (y <= a[0] && y >= b[0]) {
      const t = (a[0] - y) / (a[0] - b[0]);
      return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }
  }
  return [LEG[LEG.length - 1]![1], 0];
}

export function legParts(k: Kit, side: number, c: BodyCtx): void {
  const { fit, st } = c;
  const detail = GeoBuilder.detail;
  const botC = new THREE.Color(fit.bottom);
  const W = (c.fem ? 1.02 : 1) * (1 + 0.06 * c.build);
  const bootTop = st.tallBoots ? -0.6 : -0.76;
  // Trousers over or into the boots.
  const over = !st.tallBoots && FABRIC.has(st.bottom) && !st.laces;
  const yEnd = over ? -0.87 : bootTop + 0.02;
  const n = GeoBuilder.seg(18, 8);
  const ys = LEG.map((l) => l[0]).filter((y, i) => y > yEnd && (detail || i % 2 === 0));
  ys.push(yEnd);
  if (detail) ys.push(-0.44, -0.5, -0.27);
  ys.sort((a, b) => b - a);
  const rings = ys.map((y) => {
    const [r0, fz] = legAt(y);
    return Array.from({ length: n }, (_, j) => {
      const a = -(j / n) * Math.PI * 2;
      const sx = Math.sin(a),
        cz = Math.cos(a);
      // Knee folds at the back, bunching at the ankle, the hem flaring over the boot.
      let r = r0 * W + 0.004;
      r += 0.002 * Math.sin(a * 6 + y * 80) * gauss(y + 0.48, 0.04) * Math.max(0, -cz);
      r += 0.003 * Math.sin(a * 5 + y * 50) * (over ? sstep(-0.72, -0.86, y) : 0);
      if (over) r += 0.012 * sstep(-0.78, -0.87, y);
      return [sx * r * 0.96, y, fz + cz * r * 1.03] as V3;
    });
  });
  const P = new Acc();
  P.grid(rings, (i, j) => {
    const y = ys[i]!,
      a = -(j / n) * Math.PI * 2;
    const crease = gauss(y + 0.49, 0.03) * Math.max(0, -Math.cos(a));
    return col(botC, (1 - 0.18 * crease) * (1 - 0.05 * sstep(-0.3, -0.8, y)));
  });
  // Outer seam.
  if (detail) {
    const seam: V3[] = ys.filter((y) => y < 0.0).map((y) => {
      const [r0, fz] = legAt(y);
      return [side * (r0 * W + 0.0055) * 0.96, y, fz];
    });
    P.sweep(seam, 0.0016, shade(fit.bottom, 0.72), { sides: 3, flat: 0.5, up: [side, 0, 0] });
  }
  k.mesh(st.bottom, P);
  // Cargo pocket with flap.
  if (st.pockets) {
    const L = k.on(st.bottom);
    rbox(L, side * 0.09 * W, -0.27, 0.01, 0.018, 0.12, 0.1, 0.008, shade(fit.bottom, 1.08), {});
    rbox(L, side * 0.096 * W, -0.215, 0.01, 0.014, 0.03, 0.104, 0.006, shade(fit.bottom, 0.95), { rot: [0, 0, side * 0.1] });
    if (detail) k.on('metal').tube(side * 0.104 * W, -0.22, 0.01, 0.004, 0.004, 0.003, '#8a8a80', { rot: [0, 0, Math.PI / 2] }, 6);
  }
  if (st.patches) k.on(st.bottom).sphere(0, -0.47, 0.06, 0.04, shade(fit.bottom, 0.78), { scale: [1, 1.15, 0.2] }, 10);
  if (st.pads) {
    const pc = st.plate ?? '#4a3a2a';
    k.cap('paint', 0, -0.475, 0.045, 0.066, 1.2, pc, { rot: [Math.PI / 2, 0, 0], scale: [1, 1.1, 0.8] }, 12);
    if (detail) {
      const S = new Acc();
      for (const dy of [-0.03, 0.03]) {
        const pts = Array.from({ length: 9 }, (_, j) => {
          const a = (j / 8) * Math.PI * 2;
          return [Math.sin(a) * 0.066, -0.475 + dy, 0.012 + Math.cos(a) * 0.066] as V3;
        });
        S.sweep(pts, 0.006, '#2a2622', { sides: 4, flat: 0.3, up: radialUp(pts, 0.012) });
      }
      k.mesh('leather', S);
    }
  }
  boot(k, side, c, bootTop, over);
}

function boot(k: Kit, side: number, c: BodyCtx, top: number, over: boolean): void {
  const { st } = c;
  const detail = GeoBuilder.detail;
  const bc = st.boots ?? '#2a2420';
  const bs: Wear = st.top === 'rubber' || st.top === 'neoprene' || st.top === 'oilcloth' || st.boots === '#2e3530' ? 'rubber' : 'leather';
  const n = GeoBuilder.seg(16, 8);
  const shaft = new Acc();
  // Shaft from the ankle up, a little wider at the top; the trouser is tucked in (or covers it).
  const ys = [-0.905, -0.86, -0.8, top + 0.04, top];
  const rings = ys.map((y, i) => {
    const r = (st.tallBoots ? 0.056 : 0.052) + (y - -0.9) * 0.02 + (i >= ys.length - 1 ? 0.004 : 0);
    return Array.from({ length: n }, (_, j) => {
      const a = -(j / n) * Math.PI * 2;
      return [Math.sin(a) * r * 0.96, y, 0.006 + Math.cos(a) * r * 1.05] as V3;
    });
  });
  shaft.grid(rings, (i) => col(bc, 1 - 0.1 * (i === ys.length - 1 ? 0 : 0) + i * 0.01), false, true);
  if (!over && detail) {
    // Rolled top edge.
    shaft.sweep([...rings[rings.length - 1]!, rings[rings.length - 1]![0]!].map((p) => [p[0] * 1.03, p[1], (p[2] - 0.006) * 1.03 + 0.006] as V3), 0.006, shade(bc, 1.15), { sides: 4 });
  }
  // Foot: lofted from heel to toe.
  const secs: [number, number, number][] = [
    [-0.072, 0.012, 0.035],
    [-0.066, 0.03, 0.062],
    [-0.04, 0.041, 0.078],
    [0.0, 0.044, 0.088],
    [0.05, 0.046, 0.07],
    [0.1, 0.048, 0.06],
    [0.14, 0.047, 0.056],
    [0.168, 0.042, 0.05],
    [0.188, 0.032, 0.042],
    [0.2, 0.01, 0.028],
  ].filter((_, i) => GeoBuilder.detail || [0, 2, 3, 5, 7, 9].includes(i)) as [number, number, number][];
  const sole = -0.935;
  const fn = GeoBuilder.seg(14, 8);
  const toe = new THREE.Color(shade(bc, 0.8));
  // Rounded-box cross-sections: flat underneath, a domed instep and toe box.
  const footR = secs.map(([z, hw, h]) =>
    Array.from({ length: fn }, (_, j) => {
      const a = (j / fn) * Math.PI * 2;
      const s = Math.sin(a),
        co = Math.cos(a);
      const x = Math.sign(co) * Math.pow(Math.abs(co), 0.55) * hw;
      const y = s >= 0 ? sole + h * Math.pow(s, 0.45) : sole + 0.004 * s;
      return [x, y, z] as V3;
    }),
  );
  shaft.grid(footR, (i) => (secs[i]![0] > 0.11 && bs === 'leather' ? toe : col(bc, 1)));
  k.mesh(bs, shaft);
  // Sole and heel.
  const S = new Acc();
  const soleR = secs.map(([z, hw]) =>
    Array.from({ length: detail ? 8 : 6 }, (_, j) => {
      const a = (j / (detail ? 8 : 6)) * Math.PI * 2;
      return [Math.cos(a) * (hw + 0.005), sole - 0.008 + Math.sin(a) * 0.011, z + (z > 0.17 ? 0.005 : z < -0.06 ? -0.005 : 0)] as V3;
    }),
  );
  S.grid(soleR, () => col('#161412'));
  k.mesh('rubber', S);
  rbox(k.on('rubber'), 0, sole - 0.008, -0.04, 0.084, 0.028, 0.05, 0.008, '#141210', {});
  // Laces criss-crossing the instep, or buckled straps on tall boots.
  if (detail && (st.laces || (!st.tallBoots && bs === 'leather'))) {
    const L = new Acc();
    for (let i = 0; i < 4; i++) {
      // Over the instep, following the top of the foot.
      const z = 0.112 - i * 0.022;
      const hAt = (zz: number) => {
        for (let j = 0; j < secs.length - 1; j++) if (zz >= secs[j]![0] && zz <= secs[j + 1]![0]) return secs[j]![2] + ((secs[j + 1]![2] - secs[j]![2]) * (zz - secs[j]![0])) / (secs[j + 1]![0] - secs[j]![0]);
        return 0.06;
      };
      const y0 = sole + hAt(z) + 0.002,
        y1 = sole + hAt(z - 0.01) + 0.002;
      L.sweep([[-0.02, y0 - 0.003, z], [0, y0 + 0.001, z - 0.005], [0.02, y1 - 0.003, z - 0.01]], 0.0022, '#c8b890', { sides: 3 });
      L.sweep([[0.02, y0 - 0.003, z], [0, y0 + 0.0015, z - 0.005], [-0.02, y1 - 0.003, z - 0.01]], 0.0022, '#b8a880', { sides: 3 });
    }
    k.mesh('cloth', L);
  } else if (detail && st.tallBoots && bs === 'leather') {
    for (const y of [-0.82, top + 0.06]) {
      const r = 0.06 + (y + 0.9) * 0.02;
      k.on('leather').torus(0, y, 0.006, r, 0.005, shade(bc, 0.7), { rot: [Math.PI / 2, 0, 0], scale: [0.96, 1.05, 1] }, 16);
      rbox(k.on('metal'), side * r * 0.96, y, 0.006, 0.006, 0.016, 0.02, 0.002, '#8a8a80', {});
    }
  }
}
