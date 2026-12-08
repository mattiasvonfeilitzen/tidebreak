/**
 * Atmosphere: sun/moon light, ambient, fog and sky colours keyed by time of
 * day, plus storm blending. One place to tune the look of the world.
 *
 * Image-based lighting: the sky is re-rendered into a prefiltered cube map
 * every few seconds. Once the Poly Haven HDRIs (group core) have loaded,
 * their photographed radiance is blended in by time of day – overcast day,
 * dusk, a night overcast lit from below by the city – and by storm (see
 * Sky.ts). Indoors and underwater the map is a dim room or the water column.
 */
import * as THREE from 'three';
import { Sky } from './Sky';
import type { Water } from './Water';
import { hourOf } from '../game/time';
import { assets } from './assets';
import type { FogState } from './VolumetricFog';

/** HDRI per slot of the sky shader: day, dusk, night, storm. */
export const ENV_HDRIS = ['overcast_soil_puresky', 'industrial_sunset_puresky', 'kloppenheim_07_puresky', 'mud_road_puresky'] as const;
/** How much of the environment the photographs set (the rest stays procedural). */
const HDRI_STRENGTH = 0.9;

interface HdriInfo {
  /** 1 / mean luminance of the upper hemisphere (solid-angle weighted). */
  norm: number;
  /** Azimuth of the brightest region (radians, three.js equirect convention). */
  sunAz: number;
}

/** Normalisation and sun azimuth of an equirect HDRI (HalfFloat or Float RGBA data). */
export function analyseHdri(tex: THREE.DataTexture): HdriInfo {
  const { data, width: w, height: h } = tex.image as { data: Uint16Array | Float32Array; width: number; height: number };
  const half = data instanceof Uint16Array;
  const at = (i: number) => (half ? THREE.DataUtils.fromHalfFloat(data[i]!) : data[i]!);
  const cols = new Float64Array(w);
  let sum = 0,
    wsum = 0;
  // Data row 0 is the top of the image (zenith); the upper hemisphere is the first half.
  for (let y = 0; y < h / 2; y += 2) {
    const lat = (0.5 - (y + 0.5) / h) * Math.PI;
    const cw = Math.cos(lat);
    for (let x = 0; x < w; x += 2) {
      const i = (y * w + x) * 4;
      const l = 0.2126 * at(i) + 0.7152 * at(i + 1) + 0.0722 * at(i + 2);
      sum += l * cw;
      wsum += cw;
      cols[x] += l * l * cw;
    }
  }
  let best = 0,
    bestV = -1;
  for (let x = 0; x < w; x += 2) {
    // Tent-filter over ±16 columns so a single hot pixel does not win.
    let v = 0;
    for (let k = -16; k <= 16; k += 2) v += cols[(x + k + w) % w]! * (17 - Math.abs(k));
    if (v > bestV) {
      bestV = v;
      best = x;
    }
  }
  const mean = sum / Math.max(1, wsum);
  return { norm: mean > 0 ? 1 / mean : 1, sunAz: ((best + 0.5) / w - 0.5) * Math.PI * 2 };
}

interface Key {
  h: number;
  zenith: string;
  horizon: string;
  fog: string;
  sun: string;
  sunI: number;
  amb: string;
  ambI: number;
}

// Hand-tuned palette: teal-grey days, burnt-orange dawns/dusks, deep blue nights.
const KEYS: Key[] = [
  { h: 0, zenith: '#050b14', horizon: '#14232c', fog: '#101b22', sun: '#7f9ccf', sunI: 0.3, amb: '#33456a', ambI: 0.75 },
  { h: 5, zenith: '#0e1c2c', horizon: '#3b3540', fog: '#2a2e36', sun: '#a08aa0', sunI: 0.3, amb: '#3a4055', ambI: 0.6 },
  { h: 6.5, zenith: '#2c4a63', horizon: '#e08a55', fog: '#9a7a66', sun: '#ffb070', sunI: 1.6, amb: '#6a6070', ambI: 0.85 },
  { h: 9, zenith: '#3f6f86', horizon: '#b9c2b8', fog: '#8f9e9a', sun: '#ffe6c2', sunI: 2.4, amb: '#7c8c90', ambI: 1.0 },
  { h: 13, zenith: '#3c6e88', horizon: '#c2c9bd', fog: '#97a5a0', sun: '#fff1d8', sunI: 2.7, amb: '#82939a', ambI: 1.05 },
  { h: 17, zenith: '#38617a', horizon: '#c9a882', fog: '#9a8f80', sun: '#ffd09a', sunI: 2.1, amb: '#7a7a80', ambI: 0.95 },
  { h: 19, zenith: '#26384f', horizon: '#e0703f', fog: '#8a5a48', sun: '#ff8a4a', sunI: 1.4, amb: '#5a4a55', ambI: 0.8 },
  { h: 20.5, zenith: '#0e1a2c', horizon: '#3a2a3a', fog: '#241f28', sun: '#8a7aa8', sunI: 0.4, amb: '#36405e', ambI: 0.75 },
  { h: 24, zenith: '#050b14', horizon: '#14232c', fog: '#101b22', sun: '#7f9ccf', sunI: 0.3, amb: '#33456a', ambI: 0.75 },
];
const STORM = { zenith: new THREE.Color('#2a3330'), horizon: new THREE.Color('#4d5a50'), fog: new THREE.Color('#4a564e') };

const tmpA = new THREE.Color(),
  tmpB = new THREE.Color();
function lerpColor(a: string, b: string, t: number, out: THREE.Color): THREE.Color {
  tmpA.set(a);
  tmpB.set(b);
  return out.copy(tmpA).lerp(tmpB, t);
}

const LAMP_FOG = new THREE.Color('#2f5a58');

export class Environment {
  readonly sky = new Sky();
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  readonly fog: THREE.FogExp2;
  /** 0..1 storm intensity (Saltstorm). */
  storm = 0;
  /** Underwater view override. */
  underwater = false;
  /** Player headlamp on: underwater murk scatters it, so the near water brightens. */
  headlamp = false;
  /** Camera depth below the surface (m), darkens the water column. */
  depth = 0;
  /** Inside an interior: no sun, no sky, dark close fog. */
  indoor = false;
  fogBase = 0.0042;
  readonly sunDir = new THREE.Vector3();
  private fogColor = new THREE.Color();
  nightFactor = 0;
  /** Image-based lighting rendered from the sky dome (see refreshEnv). */
  private envScene = new THREE.Scene();
  private pmrem: THREE.PMREMGenerator | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private envAt = -1e9;
  private envState = '';
  private hdris: (HdriInfo | null)[] = ENV_HDRIS.map(() => null);
  /** Read by the renderer's volumetric fog pass (scene.userData.fogState). */
  readonly fogState: FogState = { sunDir: this.sunDir, sunColor: new THREE.Color(), sunIntensity: 0, fogColor: this.fogColor, fogDensity: 0, storm: 0, night: 0, waterY: 0, underwater: false, indoor: false, time: 0 };

  constructor(private scene: THREE.Scene) {
    this.sun = new THREE.DirectionalLight('#ffe0b0', 2.4);
    this.sun.castShadow = true;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 260;
    const s = 60;
    Object.assign(this.sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s });
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.04;
    this.hemi = new THREE.HemisphereLight('#8aa0a8', '#2a3a30', 0.7);
    this.fog = new THREE.FogExp2('#8f9e9a', this.fogBase);
    scene.fog = this.fog;
    scene.userData.fogState = this.fogState;
    scene.add(this.sun, this.sun.target, this.hemi, this.sky.mesh);
    const dome = Sky.dome(this.sky.uniforms, true);
    dome.scale.setScalar(50);
    this.envScene.add(dome);
    this.bindHdris();
    assets.onLoaded(() => this.bindHdris());
  }

  /** Put whichever HDRIs have loaded into the sky shader's slots. */
  private bindHdris(): void {
    const u = this.sky.uniforms;
    const slots = [u.uHdri0, u.uHdri1, u.uHdri2, u.uHdri3];
    ENV_HDRIS.forEach((id, i) => {
      if (this.hdris[i]) return;
      const t = assets.hdri(id);
      if (!t) return;
      const info = analyseHdri(t);
      this.hdris[i] = info;
      slots[i]!.value = t;
      u.uHdriNorm.value.setComponent(i, info.norm);
      this.envAt = -1e9;
    });
  }

  /** Blend weights of the four HDRIs for this hour and storm (0 where one is missing). */
  private hdriWeights(h: number): void {
    const u = this.sky.uniforms;
    const bell = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));
    const dusk = Math.min(1, bell(h, 6.4, 1.2) + bell(h, 19.2, 1.2));
    const n = this.nightFactor;
    const st = this.storm;
    const w = [(1 - dusk) * (1 - n), dusk * (1 - n), n, 0].map((x) => x * (1 - st));
    w[3] = st;
    for (let i = 0; i < 4; i++) if (!this.hdris[i]) w[i] = 0;
    u.uHdriW.value.set(w[0]!, w[1]!, w[2]!, w[3]!).multiplyScalar(HDRI_STRENGTH);
    // Turn each photo so its brightest region sits under our sun (or moon).
    const az = Math.atan2(this.sunDir.z, this.sunDir.x);
    for (let i = 0; i < 4; i++) u.uHdriRot.value.setComponent(i, (this.hdris[i]?.sunAz ?? 0) - az);
  }

  /**
   * Re-render the sky into a prefiltered environment map every `every`
   * seconds (and at once when going in or out of water or a building), so
   * metal, glass and wet stone reflect the sky that is actually there.
   */
  refreshEnv(gl: THREE.WebGLRenderer, realTime: number, every: number): void {
    const state = `${this.indoor}|${this.underwater}`;
    const u = this.sky.uniforms;
    u.uEnvMode.value = this.indoor ? 1 : this.underwater ? 2 : 0;
    if (realTime - this.envAt < every && state === this.envState) return;
    this.envAt = realTime;
    this.envState = state;
    this.pmrem ??= new THREE.PMREMGenerator(gl);
    const rt = this.pmrem.fromScene(this.envScene, 0, 0.1, 100);
    this.envRT?.dispose();
    this.envRT = rt;
    this.scene.environment = rt.texture;
  }

  setShadowMapSize(size: number): void {
    this.sun.shadow.mapSize.set(size, size);
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
  }

  update(time: number, camera: THREE.Camera, water: Water | null, realTime: number): void {
    const h = hourOf(time);
    let i = 0;
    while (i < KEYS.length - 2 && KEYS[i + 1]!.h <= h) i++;
    const a = KEYS[i]!,
      b = KEYS[i + 1]!;
    const t = (h - a.h) / (b.h - a.h);
    const u = this.sky.uniforms;
    lerpColor(a.zenith, b.zenith, t, u.uZenith.value);
    lerpColor(a.horizon, b.horizon, t, u.uHorizon.value);
    lerpColor(a.fog, b.fog, t, this.fogColor);
    lerpColor(a.sun, b.sun, t, this.sun.color);
    lerpColor(a.amb, b.amb, t, this.hemi.color);
    let sunI = a.sunI + (b.sunI - a.sunI) * t;
    let ambI = a.ambI + (b.ambI - a.ambI) * t;

    // Sun travels east→west; below the horizon we light with a "moon" from the opposite side.
    const ang = ((h - 6) / 24) * Math.PI * 2;
    const elev = Math.sin(ang);
    this.sunDir.set(Math.cos(ang) * 0.8, Math.max(0.12, Math.abs(elev)), -0.45).normalize();
    if (elev < 0) this.sunDir.x *= -1;
    this.nightFactor = THREE.MathUtils.clamp(-elev * 3 + 0.2, 0, 1);

    // Storm blend
    const st = this.storm;
    if (st > 0) {
      u.uZenith.value.lerp(STORM.zenith, st * 0.8);
      u.uHorizon.value.lerp(STORM.horizon, st * 0.8);
      this.fogColor.lerp(STORM.fog, st * 0.7);
      sunI *= 1 - st * 0.65;
      ambI *= 1 - st * 0.2;
    }
    this.fog.density = this.fogBase * (1 + st * 3.5);
    if (this.underwater) {
      const dim = Math.max(0.25, 1 - this.depth / 40);
      this.fogColor.set('#0b2b2a').multiplyScalar((0.4 + sunI * 0.2) * dim);
      this.fog.density = 0.045;
      if (this.headlamp) {
        this.fogColor.lerp(LAMP_FOG, 0.35);
        this.fog.density = 0.032;
      }
    }
    if (this.indoor) {
      sunI = 0;
      ambI = 0.46;
      this.fogColor.set(this.underwater ? '#06201e' : '#0c0f10');
      this.fog.density = this.underwater ? 0.07 : 0.035;
    }
    this.fog.color.copy(this.fogColor);
    this.scene.background = this.fogColor;
    this.hdriWeights(h);
    if (this.underwater) u.uWaterCol.value.copy(this.fogColor);
    u.uFog.value.copy(this.fogColor);
    u.uSunDir.value.copy(this.sunDir);
    u.uSunColor.value.copy(this.sun.color);
    u.uNight.value = this.nightFactor;
    u.uStorm.value = st;
    u.uTime.value = realTime;
    this.sun.intensity = sunI;
    const fs = this.fogState;
    fs.sunColor.copy(this.sun.color);
    fs.sunIntensity = sunI;
    fs.fogDensity = this.fog.density;
    fs.storm = st;
    fs.night = this.nightFactor;
    fs.underwater = this.underwater;
    fs.indoor = this.indoor;
    fs.time = realTime;
    // Hemisphere light carries the shaded sides; the sky's environment map
    // adds direction and reflections on top. Tuned for physical light units.
    const env = !!this.scene.environment;
    // Indoors and underwater the sky map is dimmed, so ambient keeps its old weight.
    this.hemi.intensity = ambI * (env && !this.indoor && !this.underwater ? 1.25 : 2.2);
    // Indoors and underwater the cube map is already a dim room / the water column.
    this.scene.environmentIntensity = this.indoor ? 1 : this.underwater ? 1 : 1.4 * (1 - st * 0.3);
    this.hemi.groundColor.set('#4f5c55');

    // Shadow camera follows the player.
    const cp = camera.position;
    this.sun.position.set(cp.x + this.sunDir.x * 120, cp.y + this.sunDir.y * 120, cp.z + this.sunDir.z * 120);
    this.sun.target.position.set(cp.x, cp.y, cp.z);
    this.sky.follow(camera);
    this.sky.mesh.visible = !this.underwater && !this.indoor;

    if (water) {
      const wu = water.uniforms;
      (wu.uSkyZenith!.value as THREE.Color).copy(u.uZenith.value);
      (wu.uSkyHorizon!.value as THREE.Color).copy(u.uHorizon.value);
      (wu.uSunDir!.value as THREE.Vector3).copy(this.sunDir);
      (wu.uSunColor!.value as THREE.Color).copy(this.sun.color).multiplyScalar(Math.min(1, sunI / 2.4));
      (wu.uFogColor!.value as THREE.Color).copy(this.fogColor);
      wu.uFogDensity!.value = this.fog.density;
      wu.uTime!.value = realTime;
      wu.uNight!.value = this.nightFactor;
      wu.uWaveScale!.value = this.indoor ? 0.15 : 1 + st * 1.6;
      wu.uDepthOn!.value = this.indoor ? 0 : 1;
      wu.uLight!.value = this.indoor ? 0.45 : 1;
      wu.uFoamAmt!.value = this.indoor ? 0.12 : 1;
      if (this.indoor) {
        (wu.uSkyZenith!.value as THREE.Color).set('#101416');
        (wu.uSkyHorizon!.value as THREE.Color).set('#182024');
      }
    }
  }
}
