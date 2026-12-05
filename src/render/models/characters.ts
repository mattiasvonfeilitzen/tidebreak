/**
 * Procedural characters: humanoids (NPCs, raiders), mud crabs and drones.
 * Every model exposes named pivots so simple procedural animation (walk
 * cycles, claw snaps, rotor spin) can drive them without skeletons.
 * Heads are sculpted in face.ts, bodies and clothing in body.ts; models face +Z.
 */
import * as THREE from 'three';
import { glow } from './util';
import { Acc, Kit, sculpt, mix, mid, shade, type Tone, type V3 } from './sculpt';
import { buildHead, rng, type BeardStyle, type FaceLook, type HairStyle, type HeadFit } from './face';
import { armParts, legParts, radialUp, torsoParts, type BodyCtx, type Fit, type Style } from './body';
import { GeoBuilder } from '../GeoBuilder';
import type { ModelSurface } from '../materials';

export interface CharModel {
  root: THREE.Group;
  pivots: Record<string, THREE.Object3D>;
  /** Height for hit boxes / name tags. */
  height: number;
}

export const SKIN = ['#e8c4a8', '#c99a78', '#a0704e', '#6e4a32', '#4a3022'];
export const HAIR = ['#1a1410', '#4a3020', '#8a6a3a', '#c8b080', '#7a7a78', '#8a3a20'];
/** Iris colours (`HumanOpts.eyeColor`). */
export const EYES = ['#3a2616', '#5a3a1e', '#6a5a3a', '#4a6070', '#3a5a7a', '#4a5a3a'];
const OUTFITS: Record<string, Fit> = {
  diver: { top: '#24404a', bottom: '#1c2a30', acc: '#e0a030' },
  flottan: { top: '#2a4a7a', bottom: '#3a3a36', acc: '#d8d0c0' },
  fisher: { top: '#c8a040', bottom: '#2f3a40', acc: '#6a4a2a' },
  farmer: { top: '#5a7a3a', bottom: '#5a4a3a', acc: '#c8b890' },
  raider: { top: '#5a3a2a', bottom: '#2a2620', acc: '#8a2a1a' },
  player: { top: '#3a4a4a', bottom: '#2a2a2a', acc: '#e0a030' },
  brute: { top: '#4a2a22', bottom: '#2a2420', acc: '#6a6a64' },
  bomber: { top: '#6a5a3a', bottom: '#2a2620', acc: '#c8a030' },
  captain: { top: '#2a2a3a', bottom: '#1e1e22', acc: '#c8a040' },
  tidewatch: { top: '#3a4a5a', bottom: '#2a3038', acc: '#b8c0c8' },
  consortium: { top: '#e2e6e8', bottom: '#b8c0c4', acc: '#c83a2a' },
  deepchild: { top: '#2a4a44', bottom: '#1e2e2a', acc: '#8ac0a0' },
  rost: { top: '#6a4a32', bottom: '#2e2a26', acc: '#c86a2a' },
  broker: { top: '#2a2a30', bottom: '#1e1e24', acc: '#a08a5a' },
  medic: { top: '#d8d4c8', bottom: '#3a4a48', acc: '#3a8a6a' },
};

const STYLE: Record<string, Style> = {
  diver: { top: 'rubber', bottom: 'rubber', collar: 'high', strap: 'harness', gloves: true, goggles: true, tallBoots: true, pockets: true, boots: '#1a1e20', close: 'zip', pads: true, plate: '#2a3a40' },
  flottan: { top: 'cloth', bottom: 'cloth', coat: 0.24, collar: 'turn', scarf: true, close: 'buttons', patches: true },
  fisher: { top: 'plastic', bottom: 'cloth', coat: 0.16, hood: 'down', tallBoots: true, boots: '#2e3530', close: 'toggles' },
  farmer: { top: 'cloth', bottom: 'cloth', rolled: true, strap: 'sash', bag: true, collar: 'turn', boots: '#3a2e24', close: 'buttons', patches: true, laces: true },
  raider: { top: 'leather', bottom: 'cloth', gloves: true, strap: 'bandolier', pads: true, pockets: true, collar: 'turn', scrap: true, laces: true, patches: true, close: 'zip' },
  player: { top: 'cloth', bottom: 'cloth', collar: 'high', gloves: true, pockets: true, strap: 'harness', close: 'zip', laces: true },
  brute: { top: 'leather', bottom: 'cloth', rolled: true, gloves: true, plate: '#6a6a64', pads: true, laces: true },
  bomber: { top: 'cloth', bottom: 'cloth', strap: 'bandolier', canisters: true, gloves: true, pockets: true, close: 'zip', laces: true },
  captain: { top: 'cloth', bottom: 'cloth', coat: 0.46, collar: 'high', epaulettes: true, gloves: true, tallBoots: true, boots: '#141416', close: 'double' },
  tidewatch: { top: 'cloth', bottom: 'cloth', plate: '#56646e', collar: 'high', pads: true, pockets: true, gloves: true, patch: '#2a3a6a', laces: true },
  consortium: { top: 'plastic', bottom: 'cloth', plate: '#eef0f0', collar: 'high', gloves: true, pads: true, boots: '#3a3e42', panels: true },
  deepchild: { top: 'cloth', bottom: 'cloth', coat: 0.52, hood: 'up', strap: 'sash', shells: true, close: 'toggles' },
  rost: { top: 'cloth', bottom: 'cloth', rolled: true, apron: true, pockets: true, collar: 'turn', goggles: true, close: 'buttons', laces: true },
  broker: { top: 'cloth', bottom: 'cloth', coat: 0.44, collar: 'turn', scarf: true, boots: '#1a1614', waistcoat: true, watch: true, rings: true, lapels: true, close: 'buttons' },
  medic: { top: 'cloth', bottom: 'cloth', coat: 0.3, collar: 'turn', bag: true, strap: 'sash', armband: '#e8e4dc', close: 'buttons' },
};

/** Named hair styles for `HumanOpts.hair` values 4 and up. */
const MILITARY = new Set(['consortium', 'tidewatch', 'captain', 'bomber', 'brute']);
const NAMED_HAIR: HairStyle[] = ['side', 'buzz', 'ponytail', 'braid', 'mohawk', 'curly', 'receding', 'bald', 'crop', 'long', 'shaved', 'bun'];
const BEARDS: BeardStyle[] = ['none', 'moustache', 'full', 'goatee', 'stubble'];

export type Hat = 'none' | 'knit' | 'souwester' | 'straw' | 'cap';

export interface HumanOpts {
  skin?: number;
  /** 0 shaved, 1 short, 2 long, 3 bun; 4+ pick from the named styles (side part, buzz, ponytail, braid, mohawk, curly, receding, bald…). Short and long vary per character. */
  hair?: number;
  hairColor?: number;
  outfit?: string;
  height?: number;
  mask?: boolean;
  /** Build: 'f' narrower shoulders and waist, wider hips. */
  body?: string;
  /** 0 clean-shaven, 1 moustache, 2 full beard, 3 goatee, 4 stubble. Derived from the other options when left out. */
  beard?: number;
  /** 0 young adult … 1 elderly (wrinkles, grey hair, receding hairline). Derived when left out. */
  age?: number;
  /** Seed for face proportions and other per-character variety. Derived when left out. */
  face?: number;
  /** Exact hair style; overrides `hair`. */
  hairStyle?: HairStyle;
  /** Exact beard; overrides `beard`. */
  beardStyle?: BeardStyle;
  /** −1 slim … 1 heavy. Derived when left out. */
  build?: number;
  /** Headwear; outfits pick one now and then when left out. */
  hat?: Hat;
  /** Iris colour index into EYES. */
  eyeColor?: number;
}

/** Everything the part builders share. */
interface Ctx extends BodyCtx {
  hair: string;
  mask: boolean;
  face: FaceLook;
  hat: Hat;
  outfit: string;
}

/** The head is modelled a little below its pivot (the neck joint). */
export const HEAD_DROP = -0.025;
const TONE_CLOTH: Tone = { ao: 0.36, grime: 0.12, freq: 11, uv: 0.18 };
const TONE_HEAD: Tone = { ao: 0.2, grime: 0.03, freq: 24, uv: 0.06 };

function hashOpts(o: HumanOpts): number {
  let h = 2166136261;
  for (const c of `${o.skin}|${o.hair}|${o.hairColor}|${o.outfit}|${o.height}|${o.body}|${o.face ?? ''}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** Fill in everything the options leave open from a seed, so every character differs a little. */
function derive(o: HumanOpts, seed: number): Ctx {
  const r = rng(seed);
  const outfit = o.outfit ?? 'player';
  const fem = o.body === 'f';
  const skinI = o.skin ?? 1;
  const hairI = o.hairColor ?? 0;
  const st = STYLE[outfit] ?? STYLE.player!;
  const v = () => r() * 2 - 1;
  const age = o.age ?? Math.min(1, hairI === 4 ? 0.62 + r() * 0.35 : r() * (fem ? 0.5 : 0.7));
  const h = o.hair ?? 1;
  let hairStyle: HairStyle;
  if (o.hairStyle) hairStyle = o.hairStyle;
  else if (h >= 4) hairStyle = NAMED_HAIR[(h - 4) % NAMED_HAIR.length]!;
  else if (h === 0) hairStyle = fem ? 'buzz' : age > 0.55 ? 'bald' : 'shaved';
  else if (h === 2) hairStyle = fem ? (['long', 'ponytail', 'braid', 'long'] as const)[Math.floor(r() * 4)]! : r() < 0.5 ? 'long' : 'ponytail';
  else if (h === 3) hairStyle = 'bun';
  else if (outfit === 'raider' && r() < 0.6) hairStyle = 'mohawk';
  else if (!fem && age > 0.6) hairStyle = 'receding';
  else if (skinI >= 3 && r() < 0.55) hairStyle = 'curly';
  else hairStyle = (fem ? (['crop', 'side', 'curly'] as const) : (['crop', 'side', 'crop', 'buzz'] as const))[Math.floor(r() * (fem ? 3 : 4))]!;
  // Soldiers keep their hair short enough to fit under a helmet.
  if (!o.hairStyle && MILITARY.has(outfit)) hairStyle = hairStyle === 'long' || hairStyle === 'braid' ? 'ponytail' : hairStyle === 'curly' || hairStyle === 'mohawk' || hairStyle === 'side' ? 'buzz' : hairStyle;
  const beard: BeardStyle = o.beardStyle ?? (o.beard !== undefined ? (BEARDS[o.beard] ?? 'none') : fem ? 'none' : (['none', 'stubble', 'moustache', 'full', 'goatee', 'stubble', 'none', 'full'] as const)[Math.floor(r() * 8)]!);
  const build = o.build ?? Math.max(-1, Math.min(1, v() * 0.6 + (outfit === 'brute' ? 0.7 : 0) + (outfit === 'broker' && !fem ? 0.3 : 0)));
  const skin = SKIN[skinI] ?? SKIN[1]!;
  const hair = HAIR[hairI] ?? HAIR[0]!;
  const eye = EYES[o.eyeColor ?? (skinI >= 2 ? Math.floor(r() * 3) : Math.floor(r() * EYES.length))] ?? EYES[0]!;
  const longish = hairStyle === 'bun' || hairStyle === 'ponytail' || hairStyle === 'braid' || hairStyle === 'mohawk' || hairStyle === 'curly';
  const hr = r();
  const hat: Hat =
    o.hat ??
    (st.hood === 'up' || o.mask || longish
      ? 'none'
      : outfit === 'fisher'
        ? hr < 0.4
          ? 'souwester'
          : hr < 0.75
            ? 'knit'
            : 'none'
        : outfit === 'farmer'
          ? hr < 0.5
            ? 'straw'
            : 'none'
          : outfit === 'flottan' && hr < 0.3
            ? 'cap'
            : 'none');
  const freckles = skinI <= 1 && (hairI === 5 || hairI === 3 || r() < 0.2) ? 0.4 + r() * 0.6 : 0;
  const face: FaceLook = {
    fem,
    age,
    skin,
    hair,
    eye,
    hairStyle,
    beard,
    width: v(),
    jaw: v() + (outfit === 'brute' ? 0.6 : 0),
    chin: v(),
    nose: v(),
    noseW: v(),
    brow: v(),
    lips: v(),
    cheek: v(),
    eyes: v(),
    heavy: build,
    freckles,
    scar: r() < (outfit === 'raider' || outfit === 'brute' ? 0.5 : 0.06),
    mask: !!o.mask,
    covered: st.hood === 'up',
    hat: hat !== 'none',
    seed,
  };
  // Round the floats so cache keys stay short and stable.
  for (const k of ['age', 'width', 'jaw', 'chin', 'nose', 'noseW', 'brow', 'lips', 'cheek', 'eyes', 'heavy', 'freckles'] as const) face[k] = Math.round(face[k] * 100) / 100;
  return { skin, hair, fit: OUTFITS[outfit] ?? OUTFITS.player!, st, fem, build: face.heavy, seed, mask: !!o.mask, face, hat, outfit };
}

/** A loop round the head at height y(a), `out` metres above skin and hair, for hat bands and brims. */
function rimLoop(fit: HeadFit, y: (a: number) => number, out: number, n: number): V3[] {
  const ps: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const p = fit.surf(Math.sin(a) * 0.1, y(a), Math.cos(a) * 0.1 - 0.012);
    const h = fit.hairAt(p) + out;
    const l = Math.hypot(p[0], p[2] + 0.012) || 1;
    ps.push([p[0] + (p[0] / l) * h, p[1], p[2] + ((p[2] + 0.012) / l) * h]);
  }
  return ps;
}

/** A two-sided brim from a loop: width and droop per point (by angle from the front). */
function brim(A: Acc, loop: V3[], width: (a: number) => number, drop: (a: number) => number, color: THREE.ColorRepresentation, under: THREE.ColorRepresentation): void {
  const n = loop.length - 1;
  const outer = loop.map((p, i) => {
    const a = (i / n) * Math.PI * 2;
    const l = Math.hypot(p[0], p[2] + 0.012) || 1;
    const w = width(a);
    return [p[0] + (p[0] / l) * w, p[1] - drop(a), p[2] + ((p[2] + 0.012) / l) * w] as V3;
  });
  A.grid([loop, outer], color, true, true);
  A.grid([loop, outer], under, true, false);
  A.sweep(outer, 0.003, color, { sides: 4 });
}

function hat(k: Kit, c: Ctx, fit: HeadFit): void {
  const n = GeoBuilder.seg(28, 14);
  const A = new Acc();
  // Hat line: just above the brows at the front, lower at the back.
  const line = (h: number) => (p: V3) => p[1] - (h - 0.022 * Math.max(0, -(p[2] - 0.0) / 0.1));
  const lineY = (h: number) => (a: number) => h - 0.022 * Math.max(0, -Math.cos(a));
  let surf: ModelSurface = 'cloth';
  if (c.hat === 'knit') {
    const col = ['#8a3a2a', '#3a4a5a', '#5a5a4a', '#c8b890'][c.seed % 4]!;
    const cc = new THREE.Color(col);
    fit.cover(A, line(0.222), (p) => 0.006 + 0.006 * Math.max(0, p[1] - 0.26) * 20, (p) => cc.clone().multiplyScalar(0.92 + 0.12 * Math.sin(Math.atan2(p[0], p[2]) * 40)));
    const loop = rimLoop(fit, lineY(0.232), 0.01, n);
    A.sweep(loop, 0.014, (i) => new THREE.Color(col).multiplyScalar(0.85 + 0.1 * (i % 2)), { sides: 6, flat: 0.8, up: radialUp(loop, -0.012) });
  } else if (c.hat === 'souwester') {
    surf = 'plastic';
    const col = '#c8a040';
    fit.cover(A, line(0.212), () => 0.008, () => new THREE.Color(col));
    const loop = rimLoop(fit, lineY(0.222), 0.008, n);
    // Short brim at the front, long at the back to shed the rain.
    brim(A, loop, (a) => 0.035 + 0.045 * (1 - Math.cos(a)) * 0.5, (a) => 0.012 + 0.035 * (1 - Math.cos(a)) * 0.5, col, shade(col, 0.7));
    for (const s of [-1, 1]) k.limb('leather', loop[Math.round(n * (s > 0 ? 0.25 : 0.75))]!, [s * 0.035, 0.075, 0.062], 0.003, '#3a2a1e', {}, 4);
  } else if (c.hat === 'straw') {
    const col = '#c8b070';
    const loop = rimLoop(fit, lineY(0.225), 0.012, n);
    // Straight crown rising from the band, a flat top, and a wide brim.
    const crown = loop.map((p) => [p[0] * 0.95, fit.top + 0.022, (p[2] + 0.012) * 0.95 - 0.012] as V3);
    const lid = loop.map(() => [0, fit.top + 0.03, -0.012] as V3);
    A.grid([crown, loop], (i) => new THREE.Color(col).multiplyScalar(0.95 + i * 0.05), true, true);
    A.grid([lid, crown], () => new THREE.Color(col), true, true);
    A.sweep(loop.map((p) => [p[0] * 1.01, p[1] + 0.012, (p[2] + 0.012) * 1.01 - 0.012] as V3), 0.009, '#6a3a2a', { sides: 4, flat: 0.4, up: [1, 0, 0] });
    brim(A, loop, () => 0.075, () => 0.012, shade(col, 0.95), shade(col, 0.75));
  } else if (c.hat === 'cap') {
    const col = shade(c.fit.top, 0.8);
    fit.cover(A, line(0.218), () => 0.006, () => new THREE.Color(col));
    const loop = rimLoop(fit, lineY(0.226), 0.006, n);
    A.sweep(loop, 0.005, shade(col, 0.8), { sides: 4 });
    const front = loop.filter((_, i) => Math.cos((i / n) * Math.PI * 2) > 0.55);
    const vis = front.map((p) => [p[0] * 1.05, p[1] - 0.012, p[2] + 0.045] as V3);
    A.grid([front, vis], shade(col, 0.75), true, true);
    A.grid([front, vis], shade(col, 0.5), true, false);
  }
  k.mesh(surf, A);
}

function headParts(k: Kit, c: Ctx): void {
  const fit = buildHead(k, c.face);
  const { st } = c;
  // Hood up: a two-sided cowl with a rolled rim framing the face.
  if (st.hood === 'up') {
    k.cap('cloth', 0, 0.2, -0.018, 0.133, 2.25, shade(c.fit.top, 0.9), { scale: [0.98, 1.08, 1.12] }, 18, 0.8, true);
    k.on('cloth').torus(0, 0.18, 0.07, 0.1, 0.014, shade(c.fit.top, 0.8), { rot: [-0.3, 0, 0], scale: [0.95, 1.15, 1] }, 18, Math.PI * 1.15);
    if (GeoBuilder.detail)
      for (const s of [-1, 1]) k.blade('cloth', [s * 0.11, 0.18, -0.03], [s * 0.12, 0.02, -0.05], [0.05, 0.07, 0.06], shade(c.fit.top, 0.85), s * 1.3);
  }
  if (c.hat !== 'none') hat(k, c, fit);
  // Goggles pushed up on the forehead: diving goggles, or welding goggles for Rost.
  if (st.goggles && !c.mask && c.hat === 'none') {
    const weld = c.outfit === 'rost';
    const y = 0.248;
    const ps: V3[] = [];
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const p = fit.surf(Math.sin(a) * 0.1, y + 0.008 * Math.cos(a), Math.cos(a) * 0.1 - 0.012);
      const h = fit.hairAt(p);
      const l = Math.hypot(p[0], p[2] + 0.012) || 1;
      ps.push([p[0] + (p[0] / l) * (h + 0.004), p[1], p[2] + ((p[2] + 0.012) / l) * (h + 0.004)]);
    }
    const S = new Acc();
    S.sweep(ps, 0.007, '#1a1a1a', { sides: 4, flat: 0.35, up: radialUp(ps, -0.012) });
    k.mesh('rubber', S);
    for (const s of [-1, 1]) {
      const p = fit.surf(s * 0.032, y + 0.004, 0.1);
      const h = fit.hairAt(p) + 0.006;
      const tilt = -0.35;
      k.on('metal').tube(p[0], p[1], p[2] + h + 0.008, weld ? 0.02 : 0.023, weld ? 0.02 : 0.021, 0.02, weld ? '#3a3a36' : '#5a5650', { rot: [Math.PI / 2 + tilt, s * 0.25, 0] }, 14);
      k.on('plastic').sphere(p[0], p[1] + 0.003, p[2] + h + 0.018, weld ? 0.017 : 0.019, weld ? '#1a2a1a' : '#3a5a5a', { scale: [1, 1, 0.3], rot: [tilt, s * 0.25, 0] }, 12);
      if (weld) k.on('metal').torus(p[0], p[1] + 0.003, p[2] + h + 0.019, 0.019, 0.003, '#6a6a60', { rot: [tilt, s * 0.25, 0] }, 12);
    }
    k.on('metal').rbox(0, y + 0.004, fit.surf(0, y, 0.1)[2] + 0.02, 0.016, 0.008, 0.01, 0.003, '#4a4a44', {}, 1);
  }
  // Rebreather: a moulded half-face shell over nose, mouth and chin, with filter
  // canisters (a single flat valve on clean Consortium gear) and a head strap.
  if (c.mask) {
    const A = new Acc();
    const rub = new THREE.Color('#34342f');
    const inside = (p: V3) => (p[2] < 0.0 ? -1 : 1 - (p[0] / 0.062) ** 2 - ((p[1] - 0.126) / (p[1] > 0.126 ? 0.06 : 0.068)) ** 2);
    const lift = (p: V3) => 0.005 + 0.016 * Math.exp(-((p[0] / 0.04) ** 2) - ((p[1] - 0.122) / 0.032) ** 2);
    fit.cover(A, inside, lift, (p) => rub.clone().multiplyScalar(0.9 + 0.2 * Math.max(0, p[1] - 0.15) * 20));
    k.mesh('rubber', A);
    const at = (x: number, y: number, out: number): V3 => {
      const p = fit.surf(x, y, 0.1);
      const l = Math.hypot(p[0], p[2] + 0.012) || 1;
      const h = fit.hairAt(p) + lift(p) + out;
      return [p[0] + (p[0] / l) * h, p[1], p[2] + ((p[2] + 0.012) / l) * h];
    };
    if (c.outfit === 'consortium') {
      const v = at(0, 0.118, 0.004);
      k.on('plastic').tube(v[0], v[1], v[2], 0.02, 0.018, 0.012, '#c8ccd0', { rot: [Math.PI / 2, 0, 0] }, 14);
      k.on('metal').tube(v[0], v[1], v[2] + 0.006, 0.012, 0.012, 0.004, '#3a3e42', { rot: [Math.PI / 2, 0, 0] }, 10);
    } else {
      for (const s of [-1, 1]) {
        const f = at(s * 0.04, 0.112, 0.008);
        k.on('metal').tube(f[0], f[1], f[2], 0.019, 0.021, 0.034, '#5a5a52', { rot: [Math.PI / 2 - 0.3, s * 0.55, 0] }, 12);
        if (GeoBuilder.detail) k.on('metal').torus(f[0] + s * 0.009, f[1] - 0.005, f[2] + 0.014, 0.015, 0.0025, '#6a6a62', { rot: [-0.3, s * 0.55, 0] }, 10);
      }
      const v = at(0, 0.116, 0.002);
      k.on('metal').tube(v[0], v[1], v[2], 0.012, 0.014, 0.014, '#6a6a62', { rot: [Math.PI / 2, 0, 0] }, 10);
    }
    // Strap round the back of the head.
    const strap = new Acc();
    const band = rimLoop(fit, (a) => 0.15 + 0.06 * Math.max(0, -Math.cos(a)), 0.004, GeoBuilder.seg(24, 12)).filter((p) => p[2] < 0.04);
    strap.sweep(band, 0.006, '#22221e', { sides: 4, flat: 0.4, up: radialUp(band, -0.012) });
    k.mesh('rubber', strap);
  }
}

export function humanoid(o: HumanOpts = {}): CharModel {
  const outfit = o.outfit ?? 'player';
  const seed = hashOpts(o);
  const c = derive(o, seed);
  const s = o.height ?? 1;
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(s);
  root.add(body);
  const look = `${outfit}|${c.fem}|${c.build}`;
  const torso = sculpt(0, 0.95, 0, (k) => torsoParts(k, c, outfit), TONE_CLOTH, `torso|${look}`);
  body.add(torso);
  const head = sculpt(0, 0.6, 0, (k) => headParts(k, c), TONE_HEAD, `head|${outfit}|${c.hat}|${JSON.stringify(c.face)}`);
  for (const m of head.children) m.position.y = HEAD_DROP;
  torso.add(head);
  const arm = (side: number) => {
    const p = sculpt(side * 0.238, 0.5, 0, (k) => armParts(k, side, c), TONE_CLOTH, `arm|${look}|${c.skin}|${side}`);
    torso.add(p);
    return p;
  };
  const armL = arm(-1),
    armR = arm(1);
  const leg = (side: number) => {
    const p = sculpt(side * 0.105, 0.95, 0, (k) => legParts(k, side, c), TONE_CLOTH, `leg|${look}|${side}`);
    body.add(p);
    return p;
  };
  const legL = leg(-1),
    legR = leg(1);
  return { root, pivots: { body, torso, head, armL, armR, legL, legR }, height: 1.75 * s };
}

/**
 * A weapon for the right hand. Arm-local frame: the hanging arm points −Y,
 * so the barrel runs along −Y (down at rest, forward once the arm is raised)
 * and the top of the gun faces +Z. Returns the mesh group and its muzzle point.
 */
export function heldWeapon(kind: 'rifle' | 'shotgun' | 'club'): { group: THREE.Group; muzzle: V3 } {
  const muzzle: V3 = kind === 'club' ? [0, -1.1, 0.02] : kind === 'shotgun' ? [0, -1.04, 0.085] : [0, -1.19, 0.088];
  const group = sculpt(0, 0, 0, (k) => weaponParts(k, kind), { ao: 0.25, grime: 0.2, freq: 30 }, `weapon|${kind}`);
  return { group, muzzle };
}

function weaponParts(k: Kit, kind: 'rifle' | 'shotgun' | 'club'): void {
  const steel = '#3a3c3e',
    wood = '#5a3a26';
  if (kind === 'club') {
    k.cone('metal', [0, -0.48, 0.02], [0, -1.08, 0.02], 0.017, 0.017, '#6a5444', { jitter: 0.1 }, 10);
    k.cone('leather', [0, -0.53, 0.02], [0, -0.68, 0.02], 0.022, 0.022, '#2a2420', {}, 10);
    
    // Heavy pipe fitting with nails.
    k.on('metal').tube(0, -1.07, 0.02, 0.045, 0.045, 0.13, '#5a4a3a', { jitter: 0.15 }, 12);
    k.on('metal').torus(0, -1.01, 0.02, 0.046, 0.012, '#4a3a2e', { rot: [Math.PI / 2, 0, 0] }, 12);
    k.on('metal').torus(0, -1.13, 0.02, 0.046, 0.012, '#4a3a2e', { rot: [Math.PI / 2, 0, 0] }, 12);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const y = -1.04 - (i % 3) * 0.025;
      k.cone('metal', [Math.cos(a) * 0.04, y, 0.02 + Math.sin(a) * 0.04], [Math.cos(a) * 0.085, y - 0.01, 0.02 + Math.sin(a) * 0.085], 0.006, 0.001, '#8a8478', {}, 5);
    }
  } else if (kind === 'shotgun') {
    for (const x of [-0.0145, 0.0145]) k.cone('metal', [x, -0.62, 0.085], [x, -1.02, 0.085], 0.0145, 0.0145, steel, {}, 10);
    k.on('metal').rbox(0, -0.6, 0.072, 0.05, 0.12, 0.07, 0.012, '#2e2e2c', {}, 1);
    k.on('wood').rbox(0, -0.78, 0.058, 0.052, 0.18, 0.04, 0.012, wood, {}, 1);
    k.on('wood').rbox(0, -0.56, 0.035, 0.034, 0.05, 0.085, 0.012, wood, { rot: [-0.35, 0, 0] }, 1);
    k.on('wood').rbox(0, -0.43, 0.055, 0.042, 0.2, 0.075, 0.018, wood, { rot: [0.12, 0, 0] }, 1);
    k.on('rubber').rbox(0, -0.325, 0.05, 0.044, 0.02, 0.08, 0.008, '#1a1a1a', { rot: [0.12, 0, 0] }, 1);
    k.on('metal').tube(0, -0.62, 0.108, 0.006, 0.006, 0.02, '#888', {}, 6);
  } else {
    k.on('metal').rbox(0, -0.62, 0.075, 0.045, 0.2, 0.062, 0.01, steel, {}, 1);
    k.cone('metal', [0, -0.7, 0.088], [0, -1.16, 0.088], 0.0135, 0.012, '#2e3032', {}, 10);
    k.on('metal').tube(0, -1.16, 0.088, 0.02, 0.02, 0.045, '#262626', {}, 10);
    k.on('wood').rbox(0, -0.83, 0.078, 0.05, 0.19, 0.05, 0.015, wood, { jitter: 0.1 }, 1);
    for (let i = 0; i < 2; i++) k.on('cloth').tube(0, -0.78 - i * 0.08, 0.078, 0.03, 0.03, 0.03, '#5a5446', { scale: [1, 1, 1.15] }, 8);
    // Scope.
    k.cone('metal', [0, -0.56, 0.135], [0, -0.7, 0.135], 0.016, 0.018, '#1e2022', {}, 10);
    k.on('plastic').sphere(0, -0.7, 0.135, 0.016, '#2a4a52', { scale: [1, 0.3, 1] }, 6);
    k.on('metal').rbox(0, -0.69, 0.02, 0.028, 0.05, 0.1, 0.008, '#2a2a28', { rot: [0.25, 0, 0] }, 1);
    k.on('wood').rbox(0, -0.565, 0.035, 0.032, 0.045, 0.085, 0.012, wood, { rot: [-0.35, 0, 0] }, 1);
    k.on('wood').rbox(0, -0.42, 0.06, 0.04, 0.2, 0.07, 0.016, wood, { rot: [0.1, 0, 0] }, 1);
    k.on('rubber').rbox(0, -0.318, 0.055, 0.042, 0.02, 0.078, 0.008, '#1a1a1a', { rot: [0.1, 0, 0] }, 1);
  }
}

/** Put a weapon in the right hand and register its muzzle pivot. */
export function giveWeapon(m: CharModel, kind: 'rifle' | 'shotgun' | 'club'): void {
  const w = heldWeapon(kind);
  m.pivots.armR!.add(w.group);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(...w.muzzle);
  m.pivots.armR!.add(muzzle);
  m.pivots.muzzle = muzzle;
}

export function raider(variant = 0): CharModel {
  const m = humanoid({ outfit: 'raider', skin: variant % 5, hair: variant % 3, hairColor: (variant * 3) % 6, mask: variant % 2 === 0 });
  giveWeapon(m, 'rifle');
  // Scrap shoulder pad riveted over the right shoulder.
  m.pivots.armR!.add(
    sculpt(
      0,
      0,
      0,
      (k) => {
        k.cap('metal', 0.012, 0.0, 0, 0.092, 1.25, '#7a4a2a', { rot: [0, 0, -0.35], jitter: 0.2 }, 10, 0, true);
        for (const a of [-0.6, 0, 0.6]) k.on('metal').sphere(0.04 + Math.abs(a) * 0.01, 0.07 - Math.abs(a) * 0.02, Math.sin(a) * 0.07, 0.008, '#9a8a70', {}, 6);
      },
      { grime: 0.3, freq: 40 },
      'raider-pad',
    ),
  );
  return m;
}

// ---------------------------------------------------------------- creatures

export function mudcrab(tint?: string): CharModel {
  const root = new THREE.Group();
  const shell = tint ?? '#5a4a3a';
  const under = mix(shell, '#c8b490', 0.45);
  const rim = shade(shell, 1.25);
  const tone: Tone = { ao: 0.45, grime: 0.22, freq: 7, belly: under };
  const body = sculpt(
    0,
    0.45,
    0,
    (k) => {
      const C = k.on('chitin');
      // Carapace: a broad dome made of overlapping plates.
      C.sphere(0, -0.02, -0.02, 0.56, shell, { scale: [1.02, 0.44, 0.82], jitter: 0.05 }, 16);
      C.sphere(0, 0.1, -0.06, 0.44, shade(shell, 1.08), { scale: [1, 0.45, 0.85] }, 12);
      for (let i = 0; i < 3; i++) C.sphere(0, 0.17 + i * 0.01, 0.12 - i * 0.2, 0.26 - i * 0.03, shade(shell, 1.1 - i * 0.06), { scale: [1.35, 0.42, 0.62], jitter: 0.1 }, 10);
      for (const side of [-1, 1]) C.sphere(side * 0.3, 0.1, -0.02, 0.22, shade(shell, 0.95), { scale: [0.8, 0.45, 1.3], rot: [0, 0, side * 0.4], jitter: 0.1 }, 6);
      // Frontal rim with spines.
      C.torus(0, -0.03, 0.0, 0.5, 0.03, rim, { rot: [Math.PI / 2, 0, 0], scale: [1.04, 0.82, 0.7] }, 20, Math.PI * 1.1);
      for (let i = 0; i < 9; i++) {
        const a = -1.2 + (i / 8) * 2.4;
        const p: V3 = [Math.sin(a) * 0.52, 0.0, Math.cos(a) * 0.41];
        k.cone('chitin', p, [p[0] * 1.14, 0.03, p[2] * 1.14 + 0.02], 0.03, 0.002, rim, {}, 6);
      }
      // Underside and mouthparts.
      C.sphere(0, -0.14, 0, 0.46, under, { scale: [1, 0.28, 0.85] }, 12);
      for (const x of [-0.05, 0.05]) k.limb('chitin', [x, -0.06, 0.4], [x * 1.2, -0.14, 0.44], 0.03, shade(under, 0.8), {}, 6);
      // Eye stalks.
      for (const x of [-0.13, 0.13]) {
        k.limb('chitin', [x, 0.1, 0.36], [x * 1.15, 0.3, 0.45], 0.024, shade(shell, 0.85), {}, 6);
        C.sphere(x * 1.15, 0.34, 0.45, 0.045, '#1a1612', {}, 6);
      }
      // Barnacles and weed.
      const barn: [number, number, number][] = [
        [0.22, 0.17, 0.08],
        [-0.26, 0.13, -0.18],
        [0.05, 0.2, -0.22],
        [-0.12, 0.19, 0.12],
        [0.32, 0.06, -0.25],
      ];
      for (const [x, y, z] of barn) {
        const s = 0.7 + Math.abs(Math.sin(x * 31 + z * 17)) * 0.4;
        k.on('chitin').lathe(
          [
            [0.05 * s, 0],
            [0.042 * s, 0.035 * s],
            [0.022 * s, 0.05 * s],
            [0.012 * s, 0.035 * s],
          ],
          x,
          y - 0.01,
          z,
          '#c8c0a8',
          { jitter: 0.2 },
          8,
        );
      }
      for (let i = 0; i < 5; i++) k.blade('cloth', [-0.3 + i * 0.13, 0.06, -0.38], [-0.32 + i * 0.13, -0.18, -0.48], [0.04, 0.05, 0.02], '#3a5030', i);
    },
    tone,
    `crab|${shell}`,
  );
  root.add(body);
  const eyeMat = glow('#ffcc40');
  for (const sx of [-0.15, 0.15]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), eyeMat);
    e.position.set(sx, 0.365, 0.47);
    body.add(e);
  }
  const claw = (side: number) =>
    sculpt(
      side * 0.5,
      -0.1,
      0.4,
      (k) => {
        const red = mix(shell, '#8a3a26', 0.55);
        k.limb('chitin', [0, 0, 0], [side * 0.06, 0.02, 0.2], 0.075, shell, {}, 6);
        k.on('chitin').sphere(side * 0.06, 0.02, 0.22, 0.07, shade(shell, 0.9), {}, 6);
        k.limb('chitin', [side * 0.06, 0.02, 0.22], [side * 0.02, 0.03, 0.38], 0.08, red, {}, 6);
        // The palm of the claw and two fingers.
        k.on('chitin').sphere(0, 0.03, 0.5, 0.15, red, { scale: [0.72, 0.72, 1.05], jitter: 0.06 }, 12);
        k.on('chitin').sphere(side * 0.03, 0.09, 0.47, 0.08, shade(red, 1.15), { scale: [0.8, 0.5, 1.3] }, 6);
        const f0: V3 = [-side * 0.01, -0.03, 0.6],
          f1: V3 = [side * 0.01, 0.07, 0.6];
        k.chain('chitin', [f0, [-side * 0.01, -0.035, 0.72], [0, 0.0, 0.83]], 0.05, 0.022, shade(red, 1.1), {}, 6);
        k.cone('chitin', [0, 0.0, 0.83], [0, 0.03, 0.88], 0.022, 0.003, '#e0d0b0', {}, 6);
        k.chain('chitin', [f1, [side * 0.01, 0.13, 0.7], [0, 0.11, 0.81]], 0.045, 0.02, shade(red, 1.2), {}, 6);
        k.cone('chitin', [0, 0.11, 0.81], [0, 0.08, 0.86], 0.02, 0.003, '#e0d0b0', {}, 6);
        for (let i = 0; i < 4; i++) k.on('chitin').sphere(0, 0.03 + i * 0.002, 0.67 + i * 0.04, 0.012, '#e8dcc0', {}, 6);
      },
      tone,
      `crab-claw|${shell}|${side}`,
    );
  const clawL = claw(-1),
    clawR = claw(1);
  body.add(clawL, clawR);
  const legs: THREE.Object3D[] = [];
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const sweep = (i - 1) * 0.35;
      const p = sculpt(
        side * 0.5,
        -0.15,
        -0.25 + i * 0.25,
        (k) => {
          const d = (x: number, y: number): V3 => [side * x * Math.cos(sweep), y, x * Math.sin(sweep) * -1];
          const knee = d(0.3, 0.14),
            ankle = d(0.55, -0.12),
            tip = d(0.62, -0.32);
          k.limb('chitin', d(0, 0), knee, 0.045, shell, {}, 6);
          k.on('chitin').sphere(...knee, 0.05, shade(shell, 1.15), {}, 6);
          k.limb('chitin', knee, ankle, 0.038, shade(shell, 0.92), {}, 6);
          k.on('chitin').sphere(...ankle, 0.04, shade(shell, 1.1), {}, 6);
          k.cone('chitin', ankle, tip, 0.033, 0.006, '#3a2e24', {}, 6);
          for (const t of [0.3, 0.6]) {
            const q: V3 = [knee[0] + (ankle[0] - knee[0]) * t, knee[1] + (ankle[1] - knee[1]) * t + 0.035, knee[2] + (ankle[2] - knee[2]) * t];
            k.cone('chitin', q, [q[0], q[1] + 0.05, q[2]], 0.008, 0.001, '#d0c0a0', {}, 4);
          }
        },
        tone,
        `crab-leg|${shell}|${side}|${i}`,
      );
      body.add(p);
      legs.push(p);
    }
  const pivots: Record<string, THREE.Object3D> = { body, clawL, clawR };
  legs.forEach((l, i) => (pivots[`leg${i}`] = l));
  return { root, pivots, height: 0.9 };
}

/** Quadcopter frame shared by the scout and ORCA drones: hull, arms, ducted motors. */
export function quadFrame(k: Kit, shell: string, trim: string, R = 0.5): void {
  const P = k.on('paint');
  P.lathe(
    [
      [0, -0.2],
      [0.18, -0.19],
      [0.32, -0.12],
      [0.38, -0.03],
      [0.37, 0.04],
    ],
    0,
    0,
    0,
    trim,
    {},
    24,
  );
  P.lathe(
    [
      [0.37, 0.04],
      [0.36, 0.1],
      [0.3, 0.16],
      [0.18, 0.2],
      [0, 0.215],
    ],
    0,
    0,
    0,
    shell,
    { jitter: 0.04 },
    24,
  );
  // Panel seams and bolts.
  k.on('metal').torus(0, 0.04, 0, 0.372, 0.008, '#2a2e32', { rot: [Math.PI / 2, 0, 0] }, 24);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    k.on('metal').sphere(Math.cos(a) * 0.32, 0.15, Math.sin(a) * 0.32, 0.012, '#8a9094', {}, 6);
  }
  // Camera gimbal.
  k.on('metal').sphere(0, -0.14, 0.27, 0.1, '#2a3036', {}, 14);
  k.on('metal').torus(0, -0.14, 0.27, 0.1, 0.012, '#5a6064', { rot: [0, Math.PI / 2, 0] }, 12);
  for (const [x, z] of [
    [R, R],
    [-R, R],
    [R, -R],
    [-R, -R],
  ] as const) {
    const a: V3 = [x * 0.5, 0.02, z * 0.5],
      b: V3 = [x, 0.0, z];
    k.on('paint').rbox(...mid(a, b), 0.07, 0.05, Math.hypot(x, z) * 0.6, 0.02, shell, { rot: [0, Math.atan2(x, z), 0] }, 1);
    // Ducted motor.
    k.on('metal').tube(x, -0.0, z, 0.06, 0.055, 0.1, '#3a3e42', {}, 12);
    k.on('paint').torus(x, 0.06, z, R * 0.5, 0.025, trim, { rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.6] }, 16);
    k.limb('rubber', [x * 0.55, -0.04, z * 0.55], [x * 0.92, -0.04, z * 0.92], 0.008, '#1a1a1a', {}, 5);
    k.on('metal').tube(x, -0.1, z, 0.012, 0.008, 0.12, '#5a6064', {}, 6);
  }
  // Antenna.
  k.cone('metal', [-0.1, 0.2, -0.15], [-0.14, 0.45, -0.2], 0.008, 0.004, '#3a3a3a', {}, 6);
  k.on('paint').sphere(-0.14, 0.45, -0.2, 0.014, '#c83a2a', {}, 6);
}

/** A spinning rotor: two blades and a translucent blur disc in the rotor's XY plane (spins about Z). */
export function rotor(radius: number, blurMat: THREE.Material): THREE.Group {
  const r = new THREE.Group();
  r.rotation.x = -Math.PI / 2;
  const k = new Kit();
  for (const a of [0, Math.PI]) k.blade('plastic', [0, 0, 0], [Math.cos(a) * radius * 0.95, Math.sin(a) * radius * 0.95, 0], [0.05, 0.06, 0.045, 0.03], '#1e2226', 0.3);
  k.on('metal').tube(0, 0, 0, 0.025, 0.02, 0.04, '#5a6064', { rot: [Math.PI / 2, 0, 0] }, 8);
  k.into(r, { ao: 0 });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 24), blurMat);
  disc.position.z = 0.005;
  r.add(disc);
  return r;
}

export function scoutDrone(): CharModel {
  const root = new THREE.Group();
  const body = sculpt(0, 0, 0, (k) => quadFrame(k, '#e6eaec', '#b8c0c6'), { ao: 0.35, grime: 0.08, freq: 6, uv: 1 }, 'scout');
  root.add(body);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), glow('#40f0ff'));
  eye.position.set(0, -0.14, 0.355);
  body.add(eye);
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.374, 0.012, 6, 40), glow('#40f0ff'));
  stripe.rotation.x = Math.PI / 2;
  stripe.position.y = -0.02;
  body.add(stripe);
  const rotors: THREE.Object3D[] = [];
  const rotorMat = new THREE.MeshBasicMaterial({ color: '#202428', transparent: true, opacity: 0.3, depthWrite: false });
  for (const [x, z] of [
    [0.5, 0.5],
    [-0.5, 0.5],
    [0.5, -0.5],
    [-0.5, -0.5],
  ] as const) {
    const r = rotor(0.23, rotorMat);
    r.position.set(x, 0.07, z);
    body.add(r);
    rotors.push(r);
  }
  return { root, pivots: { body, eye, stripe, rotor0: rotors[0]!, rotor1: rotors[1]!, rotor2: rotors[2]!, rotor3: rotors[3]! }, height: 0.5 };
}

/** The big Consortium transport drone from the prologue. */
export function transportDrone(): CharModel {
  const root = new THREE.Group();
  const k = new Kit();
  const P = k.on('paint');
  const white = '#e6eaec',
    grey = '#b8c0c6';
  P.rbox(0, 0, 0, 3.2, 0.9, 5, 0.32, white, { uv: [3, 4] }, 3);
  P.rbox(0, 0.55, -0.4, 2.2, 0.5, 3.2, 0.22, '#d6dade', { uv: [2, 3] }, 3);
  P.sphere(0, 0.05, 2.35, 0.9, white, { scale: [1.6, 0.48, 0.5] }, 20);
  // Sensor blister and panel lines.
  k.on('plastic').sphere(0, -0.32, 2.0, 0.32, '#1a2228', { scale: [1.4, 0.6, 1] }, 16);
  for (const z of [-1.5, -0.5, 0.5, 1.5]) k.on('metal').rbox(0, 0.452, z, 2.9, 0.012, 0.03, 0.005, '#8a9298', {}, 1);
  for (const x of [-1.4, 1.4]) k.on('paint').rbox(x, -0.05, 0, 0.42, 0.5, 4.2, 0.15, grey, {}, 2);
  // Cargo clamp.
  k.on('metal').rbox(0, -0.55, 0, 1.7, 0.3, 2.3, 0.1, '#7a848a', {}, 2);
  for (const z of [-0.9, 0.9])
    for (const x of [-0.75, 0.75]) {
      k.limb('metal', [x, -0.6, z], [x * 1.05, -1.25, z], 0.07, '#5a6064', {}, 10);
      k.limb('metal', [x * 1.05, -1.25, z], [x * 0.8, -1.5, z], 0.055, '#3a3e42', {}, 10);
    }
  k.on('paint').rbox(0, -0.5, 0, 1.4, 0.06, 2.4, 0.03, '#c83a2a', {}, 1);
  for (const [x, z] of [
    [2.6, 2],
    [-2.6, 2],
    [2.6, -2],
    [-2.6, -2],
  ] as const) {
    k.on('paint').rbox(x / 1.6, 0.2, z, 1.4, 0.2, 0.36, 0.08, grey, {}, 2);
    k.on('paint').torus(x, 0.2, z, 1.0, 0.12, '#c8ced2', { rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.6] }, 40);
    k.on('metal').tube(x, 0.2, z, 0.22, 0.18, 0.34, '#3a3e42', {}, 16);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      k.limb('metal', [x, 0.2, z], [x + Math.cos(a) * 0.95, 0.2, z + Math.sin(a) * 0.95], 0.025, '#4a4e52', {}, 6);
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      k.blade('plastic', [x, 0.26, z], [x + Math.cos(a) * 0.9, 0.26, z + Math.sin(a) * 0.9], [0.22, 0.24, 0.16], '#2a2e32', 1.2);
    }
  }
  root.add(k.into(new THREE.Group(), { ao: 0.4, grime: 0.1, freq: 2, uv: 2 }));
  const light = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.06), glow('#40f0ff'));
  light.position.set(0, -0.1, 2.52);
  root.add(light);
  const spot = new THREE.SpotLight('#bff6ff', 30, 40, 0.5, 0.4, 1.5);
  spot.position.set(0, -0.7, 0);
  spot.target.position.set(0, -20, 0);
  root.add(spot, spot.target);
  return { root, pivots: { body: root.children[0]! }, height: 1.5 };
}
