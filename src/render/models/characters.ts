/**
 * Procedural characters: humanoids (NPCs, raiders), mud crabs and drones.
 * Every model exposes named pivots so simple procedural animation (walk
 * cycles, claw snaps, rotor spin) can drive them without skeletons.
 * Heads are sculpted in face.ts, headgear in headgear.ts, bodies and
 * clothing in body.ts, their materials in wear.ts; models face +Z.
 *
 * People have adult proportions (body.ts) and most of them cover their
 * faces: the outfit picks diving masks, respirators, gas masks, scrap
 * plates, wraps, hoods and helmets from the character's seed unless the
 * options say otherwise. Story NPCs set their gear in data/npcs.ts.
 */
import * as THREE from 'three';
import { glow } from './util';
import { Acc, Kit, sculpt, mix, mid, shade, type Tone, type V3 } from './sculpt';
import { buildHead, rng, type BeardStyle, type FaceLook, type HairStyle } from './face';
import { armParts, legParts, onBody, torsoParts, ty, FEMALE_SCALE, GRIP_Y, HIP_X, HIP_Y, NECK_Y, SHOULDER, type BodyCtx, type Fit, type Style } from './body';
import { headgear, COVERS_HAIR, FLATTENS_HAIR, type FaceGear, type Gear, type Goggles, type Hat } from './headgear';
import { wearMaterial, WEAR_UV, type Wear } from './wear';
import { GeoBuilder } from '../GeoBuilder';
import { assets } from '../assets';
import { heldWeaponModel, HELD_MODEL } from '../weapons';

export type { FaceGear, Goggles, Hat } from './headgear';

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
  flottan: { top: '#2a4a7a', bottom: '#3a4250', acc: '#d8d0c0' },
  fisher: { top: '#c8a040', bottom: '#2f3a48', acc: '#6a4a2a' },
  farmer: { top: '#5a7a3a', bottom: '#5a4a3a', acc: '#c8b890' },
  raider: { top: '#5a3a2a', bottom: '#2e3038', acc: '#8a2a1a' },
  player: { top: '#3a4a4a', bottom: '#2a2a2a', acc: '#e0a030' },
  brute: { top: '#4a2a22', bottom: '#2a2420', acc: '#6a6a64' },
  bomber: { top: '#6a5a3a', bottom: '#2a2620', acc: '#c8a030' },
  captain: { top: '#2a2a3a', bottom: '#1e1e22', acc: '#c8a040' },
  tidewatch: { top: '#3a4a5a', bottom: '#2a3038', acc: '#b8c0c8' },
  consortium: { top: '#e2e6e8', bottom: '#b8c0c4', acc: '#c83a2a' },
  deepchild: { top: '#2a4a44', bottom: '#1e2e2a', acc: '#8ac0a0' },
  rost: { top: '#6a4a32', bottom: '#30384a', acc: '#c86a2a' },
  broker: { top: '#2a2a30', bottom: '#1e1e24', acc: '#a08a5a' },
  medic: { top: '#d8d4c8', bottom: '#3a4a48', acc: '#3a8a6a' },
};

const STYLE: Record<string, Style> = {
  diver: { top: 'neoprene', bottom: 'neoprene', collar: 'high', strap: 'harness', gloves: true, tallBoots: true, pockets: true, boots: '#1a1e20', close: 'zip', pads: true, plate: '#2a3a40' },
  flottan: { top: 'canvas', bottom: 'denim', coat: 0.24, collar: 'turn', scarf: true, close: 'buttons', patches: true },
  fisher: { top: 'oilcloth', bottom: 'denim', coat: 0.16, hood: 'down', tallBoots: true, boots: '#2e3530', close: 'toggles' },
  farmer: { top: 'twill', bottom: 'canvas', rolled: true, strap: 'sash', bag: true, collar: 'turn', boots: '#3a2e24', close: 'buttons', patches: true, laces: true },
  raider: { top: 'leather', bottom: 'denim', gloves: true, strap: 'bandolier', pads: true, pockets: true, collar: 'turn', scrap: true, laces: true, patches: true, close: 'zip' },
  player: { top: 'canvas', bottom: 'twill', collar: 'high', gloves: true, pockets: true, strap: 'harness', close: 'zip', laces: true },
  brute: { top: 'leather', bottom: 'canvas', rolled: true, gloves: true, plate: '#6a6a64', pads: true, laces: true },
  bomber: { top: 'canvas', bottom: 'canvas', strap: 'bandolier', canisters: true, gloves: true, pockets: true, close: 'zip', laces: true },
  captain: { top: 'canvas', bottom: 'twill', coat: 0.46, collar: 'high', epaulettes: true, gloves: true, tallBoots: true, boots: '#141416', close: 'double' },
  tidewatch: { top: 'twill', bottom: 'twill', plate: '#56646e', collar: 'high', pads: true, pockets: true, gloves: true, patch: '#2a3a6a', laces: true },
  consortium: { top: 'plastic', bottom: 'twill', plate: '#eef0f0', collar: 'high', gloves: true, pads: true, boots: '#3a3e42', panels: true },
  deepchild: { top: 'canvas', bottom: 'canvas', coat: 0.52, hood: 'up', strap: 'sash', shells: true, close: 'toggles' },
  rost: { top: 'twill', bottom: 'denim', rolled: true, apron: true, pockets: true, collar: 'turn', close: 'buttons', laces: true },
  broker: { top: 'twill', bottom: 'twill', coat: 0.44, collar: 'turn', scarf: true, boots: '#1a1614', waistcoat: true, watch: true, rings: true, lapels: true, close: 'buttons' },
  medic: { top: 'twill', bottom: 'twill', coat: 0.3, collar: 'turn', bag: true, strap: 'sash', armband: '#e8e4dc', close: 'buttons' },
};

/** Named hair styles for `HumanOpts.hair` values 4 and up. */
const SHELL_HATS: ReadonlySet<Hat> = new Set(['helmet', 'combat', 'scrap', 'peaked']);
const MILITARY = new Set(['consortium', 'tidewatch', 'captain', 'bomber', 'brute']);
const NAMED_HAIR: HairStyle[] = ['side', 'buzz', 'ponytail', 'braid', 'mohawk', 'curly', 'receding', 'bald', 'crop', 'long', 'shaved', 'bun'];
const BEARDS: BeardStyle[] = ['none', 'moustache', 'full', 'goatee', 'stubble'];

export interface HumanOpts {
  skin?: number;
  /** 0 shaved, 1 short, 2 long, 3 bun; 4+ pick from the named styles (side part, buzz, ponytail, braid, mohawk, curly, receding, bald…). Short and long vary per character. */
  hair?: number;
  hairColor?: number;
  outfit?: string;
  height?: number;
  /**
   * Face gear. Left out: the outfit picks one from the seed (most people
   * wear something). `true`: the outfit's usual mask even if the seed would
   * leave the face bare; `false`: bare face; or name the gear.
   */
  mask?: boolean | FaceGear;
  /** Wear the face gear off the face: masks pushed up on the forehead, respirators hanging under the chin, wraps round the neck. */
  maskOff?: boolean;
  /** Headwear (hats, hoods, cowls, helmets); the outfit picks one from the seed when left out. */
  hat?: Hat;
  /** Goggles on the eyes or pushed up; picked from the seed when left out. */
  goggles?: Goggles;
  /** Colour of moulded gear (helmet shell, mask frame). */
  gearColor?: string;
  /** Build: 'f' narrower shoulders and waist, wider hips, the whole frame smaller. */
  body?: string;
  /** 0 clean-shaven, 1 moustache, 2 full beard, 3 goatee, 4 stubble. Derived from the other options when left out. */
  beard?: number;
  /** 0 young adult … 1 elderly (wrinkles, grey hair, receding hairline, a slight stoop). Derived when left out. */
  age?: number;
  /** Seed for face proportions and other per-character variety. Derived when left out. */
  face?: number;
  /** Exact hair style; overrides `hair`. */
  hairStyle?: HairStyle;
  /** Exact beard; overrides `beard`. */
  beardStyle?: BeardStyle;
  /** −1 slim … 1 heavy. Derived when left out. */
  build?: number;
  /** Iris colour index into EYES. */
  eyeColor?: number;
}

/** Everything the part builders share. */
interface Ctx extends BodyCtx {
  hair: string;
  face: FaceLook;
  gear: Gear;
  outfit: string;
  age: number;
}

/** The head is modelled a little below its pivot (the neck joint). */
export const HEAD_DROP = -0.025;
/** Vertical scale of the sculpted head (and its gear) about eye level. */
const HEAD_SQUASH = 0.985,
  HEAD_WIDEN = 1.02;
const EYE_Y = 0.188;
const TONE_CLOTH: Tone = { ao: 0.36, grime: 0.12, freq: 11, uv: WEAR_UV };
const TONE_HEAD: Tone = { ao: 0.2, grime: 0.03, freq: 24, uv: WEAR_UV };

function hashOpts(o: HumanOpts): number {
  let h = 2166136261;
  for (const c of `${o.skin}|${o.hair}|${o.hairColor}|${o.outfit}|${o.height}|${o.body}|${o.face ?? ''}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

const pick = <T>(r: () => number, ...opts: [number, T][]): T => {
  const x = r();
  let acc = 0;
  for (const [w, v] of opts) {
    acc += w;
    if (x < acc) return v;
  }
  return opts[opts.length - 1]![1];
};

/** The mask an outfit reaches for when asked to wear one. */
const USUAL_MASK: Record<string, FaceGear> = {
  diver: 'dive',
  flottan: 'half',
  fisher: 'wrap',
  farmer: 'wrap',
  raider: 'scrap',
  player: 'half',
  brute: 'scrap',
  bomber: 'gas',
  captain: 'half',
  tidewatch: 'half',
  consortium: 'visor',
  deepchild: 'wrap',
  rost: 'half',
  broker: 'wrap',
  medic: 'half',
};

/**
 * Headgear by outfit, from the seed: what people in that line of work
 * wear against salt spray, toxic fog and black water.
 */
function outfitGear(outfit: string, r: () => number, fit: Fit, longish: boolean): Omit<Gear, 'off' | 'seed'> {
  const any = <T>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]!;
  const filters = ['#a83a6a', '#c8a030', '#4a5a3a', '#3a4a6a'] as const;
  const rubber = any(['#26282a', '#3a3c3e', '#2e3430'] as const);
  const wrapC = any(['#8a7a5a', '#5a4a3a', '#3a4a4a', '#7a3a2a', '#b8a888', '#4a5a6a'] as const);
  const g: Omit<Gear, 'off' | 'seed'> = { face: 'none', hat: 'none', goggles: 'none', color: rubber, shell: '#7a5a42', accent: any(filters), cloth: wrapC, clothSurf: 'canvas', weld: false };
  const hood = (surf: Wear = 'canvas', c = shade(fit.top, 0.92)) => {
    g.clothSurf = surf;
    g.cloth = c;
    return 'hood' as const;
  };
  switch (outfit) {
    case 'diver':
      g.face = pick<FaceGear>(r, [0.5, 'dive'], [0.25, 'rebreather'], [0.15, 'half'], [0.1, 'none']);
      g.color = any(['#d8a020', '#c85a1a', '#3a4044', '#d8d4c8'] as const);
      g.hat = g.face === 'dive' || g.face === 'rebreather' ? (r() < 0.8 ? 'neohood' : 'none') : r() < 0.3 ? 'knit' : 'none';
      if (g.hat === 'neohood') {
        g.cloth = '#1e2628';
        g.clothSurf = 'neoprene';
      }
      if (g.face === 'half' || g.face === 'none') g.goggles = r() < 0.6 ? 'up' : 'none';
      break;
    case 'flottan':
      g.face = pick<FaceGear>(r, [0.42, 'half'], [0.26, 'wrap'], [0.32, 'none']);
      g.hat = pick<Hat>(r, [0.35, 'knit'], [0.25, hood()], [0.15, 'cap'], [0.25, 'none']);
      if (g.face === 'wrap') g.cloth = fit.acc;
      g.goggles = r() < 0.15 ? 'up' : 'none';
      break;
    case 'fisher':
      g.hat = pick<Hat>(r, [0.45, 'souwester'], [0.3, hood('oilcloth', fit.top)], [0.25, 'knit']);
      g.face = pick<FaceGear>(r, [0.35, 'wrap'], [0.3, 'half'], [0.35, 'none']);
      if (g.face === 'wrap') g.clothSurf = g.hat === 'hood' ? 'oilcloth' : 'knit';
      if (g.face === 'wrap' && g.hat === 'hood') g.cloth = shade(fit.top, 0.9);
      break;
    case 'farmer':
      g.hat = pick<Hat>(r, [0.45, 'straw'], [0.25, hood()], [0.3, 'none']);
      g.face = pick<FaceGear>(r, [0.45, 'wrap'], [0.2, 'half'], [0.35, 'none']);
      break;
    case 'raider':
    case 'brute':
      g.color = any(['#7a5a42', '#6a4a36', '#8a6a4a'] as const);
      g.shell = any(['#7a5a42', '#6a5040', '#5a5048'] as const);
      g.face = outfit === 'brute' ? pick<FaceGear>(r, [0.7, 'scrap'], [0.3, 'jaw']) : pick<FaceGear>(r, [0.3, 'scrap'], [0.25, 'gas'], [0.2, 'jaw'], [0.15, 'wrap'], [0.1, 'none']);
      if (g.face === 'gas') g.color = '#2e2c28';
      if (g.face === 'wrap') g.cloth = any(['#5a2a1e', '#3a3028', '#6a5a40'] as const);
      g.hat = longish ? 'none' : pick<Hat>(r, [0.35, 'scrap'], [0.3, hood('leather', '#3a2a20')], [0.35, 'none']);
      if (g.hat === 'hood') g.clothSurf = 'canvas';
      if (g.face === 'jaw' || g.face === 'wrap' || g.face === 'none') g.goggles = r() < 0.75 ? 'eyes' : 'up';
      else if (g.hat === 'none') g.goggles = r() < 0.3 ? 'up' : 'none';
      break;
    case 'bomber':
      g.face = pick<FaceGear>(r, [0.8, 'gas'], [0.2, 'half']);
      g.color = '#2e3430';
      g.accent = '#5a6040';
      g.hat = pick<Hat>(r, [0.4, hood('canvas', '#4a4232')], [0.6, 'none']);
      break;
    case 'captain':
      g.hat = 'peaked';
      g.shell = '#1e1e26';
      g.accent = '#c8a040';
      g.face = pick<FaceGear>(r, [0.6, 'half'], [0.4, 'none']);
      break;
    case 'tidewatch':
      g.hat = 'combat';
      g.shell = '#4a5a6a';
      g.accent = '#3a4030';
      g.face = pick<FaceGear>(r, [0.5, 'half'], [0.3, 'gas'], [0.2, 'none']);
      g.goggles = g.face !== 'gas' && r() < 0.5 ? 'up' : 'none';
      break;
    case 'consortium':
      g.hat = 'helmet';
      g.face = 'visor';
      g.shell = '#e2e6e8';
      g.accent = '#c83a2a';
      break;
    case 'deepchild':
      g.hat = 'cowl';
      g.cloth = shade(fit.top, 0.85);
      g.face = pick<FaceGear>(r, [0.5, 'wrap'], [0.2, 'gas'], [0.3, 'none']);
      if (g.face === 'wrap') g.cloth = any(['#2e4a3a', '#3a5040', '#2a3e3a'] as const);
      if (g.face === 'gas') g.color = '#3a4038';
      break;
    case 'rost':
      g.face = 'half';
      g.goggles = 'up';
      g.weld = true;
      break;
    case 'broker':
      g.face = pick<FaceGear>(r, [0.32, 'wrap'], [0.3, 'half'], [0.38, 'none']);
      if (g.face === 'wrap') g.cloth = fit.acc;
      g.hat = pick<Hat>(r, [0.4, hood('canvas', shade(fit.top, 1.2))], [0.6, 'none']);
      break;
    case 'medic':
      g.face = pick<FaceGear>(r, [0.68, 'half'], [0.32, 'none']);
      g.color = '#d8d8d0';
      g.accent = '#3a8a6a';
      g.hat = pick<Hat>(r, [0.3, hood('twill', shade(fit.top, 0.9))], [0.7, 'none']);
      break;
    default:
      g.face = pick<FaceGear>(r, [0.5, 'half'], [0.5, 'none']);
  }
  return g;
}

/** Fill in everything the options leave open from a seed, so every character differs a little. */
function derive(o: HumanOpts, seed: number): Ctx {
  const r = rng(seed);
  const outfit = o.outfit ?? 'player';
  const fem = o.body === 'f';
  const skinI = o.skin ?? 1;
  const hairI = o.hairColor ?? 0;
  const fit = OUTFITS[outfit] ?? OUTFITS.player!;
  const st0 = STYLE[outfit] ?? STYLE.player!;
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
  // Gear draws from its own stream so the face stays what it was before people wore masks.
  const rg = rng(seed ^ 0x2c1b3c6d);
  const g0 = outfitGear(outfit, rg, fit, longish);
  let face: FaceGear = g0.face;
  if (o.mask === true) face = face === 'none' ? (USUAL_MASK[outfit] ?? 'half') : face;
  else if (o.mask === false) face = 'none';
  else if (typeof o.mask === 'string') face = o.mask;
  let hatW: Hat = o.hat ?? g0.hat;
  // A sealed visor needs its helmet, and the helmet seals the face.
  if (face === 'visor' && hatW !== 'helmet') hatW = 'helmet';
  if (hatW === 'helmet' && o.mask !== false) face = 'visor';
  if (hatW === 'helmet' && face !== 'visor') hatW = 'combat';
  const gear: Gear = {
    ...g0,
    face,
    hat: hatW,
    goggles: o.goggles ?? g0.goggles,
    off: !!o.maskOff,
    // A given gear colour paints the helmet when there is one, else the mask.
    color: o.gearColor && !SHELL_HATS.has(o.hat ?? g0.hat) ? o.gearColor : g0.color,
    shell: o.gearColor && SHELL_HATS.has(o.hat ?? g0.hat) ? o.gearColor : g0.shell,
    seed,
  };
  if (gear.hat === 'neohood' && gear.clothSurf !== 'neoprene') {
    gear.cloth = '#1e2628';
    gear.clothSurf = 'neoprene';
  }
  // A hood asked for by the options is cut from the coat.
  if (o.hat && o.hat !== g0.hat && (gear.hat === 'hood' || gear.hat === 'cowl')) {
    gear.cloth = shade(fit.top, 0.9);
    gear.clothSurf = 'canvas';
  }
  const hoodUp = gear.hat === 'hood' || gear.hat === 'cowl';
  const wrapUp = gear.face === 'wrap' && !gear.off;
  // The outfit adapts to the headgear: a raised hood is not also folded on the back, a wrap replaces the scarf.
  const st: Style = { ...st0, hood: hoodUp ? 'up' : st0.hood === 'up' ? undefined : st0.hood, scarf: st0.scarf && !wrapUp && gear.face !== 'visor', goggles: false };
  const covered = COVERS_HAIR.has(gear.hat);
  const freckles = skinI <= 1 && (hairI === 5 || hairI === 3 || r() < 0.2) ? 0.4 + r() * 0.6 : 0;
  const look: FaceLook = {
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
    mask: gear.face !== 'none' && !gear.off,
    covered,
    hat: FLATTENS_HAIR.has(gear.hat),
    seed,
  };
  // Round the floats so cache keys stay short and stable.
  for (const k of ['age', 'width', 'jaw', 'chin', 'nose', 'noseW', 'brow', 'lips', 'cheek', 'eyes', 'heavy', 'freckles'] as const) look[k] = Math.round(look[k] * 100) / 100;
  return { skin, hair, fit, st, fem, build: look.heavy, seed, face: look, gear, outfit, age: look.age };
}

function headParts(k: Kit, c: Ctx): void {
  const fit = buildHead(k, c.face);
  headgear(k, fit, c.gear, c.fit.top);
}

/** Back and chest kit that goes with the face gear: a dive cylinder, or a rebreather's counterlungs and scrubber. */
function gearRig(k: Kit, c: Ctx): void {
  const { gear } = c;
  if (gear.off) return;
  if (gear.face === 'dive') {
    // Cylinder on the back with its valve and a hose over the right shoulder to the mask.
    const b = onBody(c, 0.27, Math.PI, 0.078).p;
    k.on('paint').capsule(b[0], b[1], b[2], 0.072, 0.42, gear.color === '#3a4044' ? '#c8c4b8' : gear.color, {}, 16);
    const top: V3 = [b[0], b[1] + 0.29, b[2]];
    k.on('metal').tube(top[0], top[1], top[2], 0.02, 0.022, 0.05, '#8a8a84', {}, 10);
    k.on('metal').tube(top[0] + 0.03, top[1] + 0.01, top[2], 0.012, 0.012, 0.05, '#5a5a56', { rot: [0, 0, Math.PI / 2] }, 8);
    for (const y of [0.15, -0.12]) k.on('leather').tube(b[0], b[1] + y, b[2], 0.076, 0.076, 0.016, '#1a1a1a', {}, GeoBuilder.seg(16, 8));
    const H = new Acc();
    H.sweep([[top[0] + 0.05, top[1] + 0.01, top[2]], [0.12, ty(0.6), -0.07], [0.13, ty(0.64), 0.0], [0.1, NECK_Y - 0.085, 0.03]], 0.0085, '#1a1c1e', { sides: GeoBuilder.detail ? 8 : 5 });
    k.mesh('rubber', H);
  } else if (gear.face === 'rebreather') {
    for (const s of [-1, 1]) {
      const p = onBody(c, 0.37, s * 0.42, 0.06).p;
      k.on('rubber').rbox(p[0], p[1], p[2], 0.1, 0.15, 0.05, 0.022, '#2a2e30', { rot: [0, s * 0.3, 0] }, GeoBuilder.detail ? 2 : 1);
    }
    const b = onBody(c, 0.3, Math.PI, 0.075).p;
    k.on('plastic').rbox(b[0], b[1], b[2], 0.24, 0.34, 0.12, 0.03, gear.color, {}, GeoBuilder.detail ? 2 : 1);
    k.on('metal').tube(b[0] + 0.07, b[1] + 0.12, b[2] - 0.06, 0.03, 0.03, 0.1, '#6a6a64', {}, 10);
  }
}

/** Torso key: what the torso builder reads besides the outfit. */
function torsoKey(c: Ctx): string {
  const g = c.gear;
  return `${c.st.hood ?? ''}${c.st.scarf ? 's' : ''}|${g.off ? '' : g.face === 'dive' || g.face === 'rebreather' ? `${g.face}${g.color}` : ''}`;
}

/** The headgear a humanoid with these options wears (what `humanoid` builds). */
export function humanGear(o: HumanOpts = {}): Readonly<Gear> {
  return derive(o, hashOpts(o)).gear;
}

export function humanoid(o: HumanOpts = {}): CharModel {
  const outfit = o.outfit ?? 'player';
  const seed = hashOpts(o);
  const c = derive(o, seed);
  const s = (o.height ?? 1) * (c.fem ? FEMALE_SCALE : 1);
  const sex = c.fem ? 'f' : 'm';
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(s);
  root.add(body);
  const look = `${outfit}|${c.fem}|${c.build}`;
  const torso = sculpt(0, HIP_Y, 0, (k) => {
    torsoParts(k, c, outfit);
    gearRig(k, c);
  }, TONE_CLOTH, `torso|${look}|${torsoKey(c)}`, wearMaterial);
  body.add(torso);
  // Older people stoop a little: the head sits forward and lower.
  const stoop = Math.max(0, c.age - 0.5) * 2;
  const head = sculpt(0, NECK_Y - 0.008 * stoop, 0.016 * stoop, (k) => headParts(k, c), TONE_HEAD, `head|${outfit}|${JSON.stringify(c.gear)}|${JSON.stringify(c.face)}`, wearMaterial);
  // The sculpted head runs a little long; squash it about eye level (and
  // widen it a touch) so the chin comes up while the eyes stay put.
  for (const m of head.children) {
    m.scale.set(HEAD_WIDEN, HEAD_SQUASH, HEAD_WIDEN);
    m.position.y = HEAD_DROP + EYE_Y * (1 - HEAD_SQUASH);
  }
  torso.add(head);
  if (stoop > 0) torso.rotation.x = 0.04 * stoop;
  const [sx, sy] = SHOULDER[sex];
  const arm = (side: number) => {
    const p = sculpt(side * sx, sy, 0, (k) => armParts(k, side, c), TONE_CLOTH, `arm|${look}|${c.skin}|${side}`, wearMaterial);
    torso.add(p);
    return p;
  };
  const armL = arm(-1),
    armR = arm(1);
  const leg = (side: number) => {
    const p = sculpt(side * HIP_X[sex], HIP_Y, 0, (k) => legParts(k, side, c), TONE_CLOTH, `leg|${look}|${side}`, wearMaterial);
    body.add(p);
    return p;
  };
  const legL = leg(-1),
    legR = leg(1);
  return { root, pivots: { body, torso, head, armL, armR, legL, legR }, height: 1.78 * s };
}

/**
 * Where heldWeapon's models put the grip (arm frame): they were made for
 * the old, shorter arms. `armWith` moves them down into the hand.
 */
const LEGACY_GRIP_Y = -0.575;

/** Put a weapon in the right hand (giveWeapon) and slide it down the arm into the palm. */
export function armWith(m: CharModel, kind: 'rifle' | 'shotgun' | 'club'): void {
  const arm = m.pivots.armR!;
  const before = new Set(arm.children);
  giveWeapon(m, kind);
  for (const ch of arm.children) if (!before.has(ch)) ch.position.y += GRIP_Y - LEGACY_GRIP_Y;
}

/**
 * A weapon for the right hand. Arm-local frame: the hanging arm points −Y,
 * so the barrel runs along −Y (down at rest, forward once the arm is raised)
 * and the top of the gun faces +Z. Returns the mesh group and its muzzle point.
 */
export function heldWeapon(kind: 'rifle' | 'shotgun' | 'club', model: string = HELD_MODEL[kind]): { group: THREE.Group; muzzle: V3 } {
  // The kitbashed weapon (third-person LOD) once the part library has loaded; the sculpted one before.
  const kb = heldWeaponModel(model);
  if (kb) return kb;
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
export function giveWeapon(m: CharModel, kind: 'rifle' | 'shotgun' | 'club', model: string = HELD_MODEL[kind]): void {
  const w = heldWeapon(kind, model);
  m.pivots.armR!.add(w.group);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(...w.muzzle);
  m.pivots.armR!.add(muzzle);
  m.pivots.muzzle = muzzle;
  if (assets.weaponParts('tp')) return;
  // Swap in the kitbashed weapon when the part library lands (keeping any offset the caller gave the group).
  const off = assets.onLoaded(() => {
    const kb = heldWeaponModel(model);
    if (!kb) return;
    off();
    if (!w.group.parent) return;
    w.group.clear();
    w.group.add(...kb.group.children);
    muzzle.position.add(new THREE.Vector3(kb.muzzle[0] - w.muzzle[0], kb.muzzle[1] - w.muzzle[1], kb.muzzle[2] - w.muzzle[2]));
  });
}

export function raider(variant = 0): CharModel {
  const m = humanoid({ outfit: 'raider', skin: variant % 5, hair: variant % 3, hairColor: (variant * 3) % 6, mask: variant % 2 === 0 ? true : undefined });
  armWith(m, 'rifle');
  // Scrap shoulder pad riveted over the right shoulder.
  m.pivots.armR!.add(
    sculpt(
      0,
      0,
      0,
      (k) => {
        k.cap('metal', 0.008, -0.035, 0, 0.082, 1.25, '#7a4a2a', { rot: [0, 0, -0.35], jitter: 0.2 }, 10, 0, true);
        for (const a of [-0.6, 0, 0.6]) k.on('metal').sphere(0.034 + Math.abs(a) * 0.01, 0.03 - Math.abs(a) * 0.02, Math.sin(a) * 0.062, 0.007, '#9a8a70', {}, 6);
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
