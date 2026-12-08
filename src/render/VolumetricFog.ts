/**
 * Volumetric fog as a post-processing pass (Medium and High). It runs on the
 * linear HDR image before bloom and tone mapping, reads the scene depth and
 * adds what the per-material distance fog can't:
 *
 *  - Height fog: an exponential mist layer that hugs the water and thins
 *    with altitude, integrated analytically along each view ray, lit by the
 *    ambient fog colour plus the sun through a forward-scattering phase
 *    function (bright haze towards the sun, darker away from it). Storms
 *    thicken it and raise it.
 *  - Light shafts from the sun (or moon): a radial march of the sky mask
 *    towards the sun's screen position, so towers and cranes cut beams out
 *    of the haze.
 *  - Lamps: closed-form in-scattering of up to MAX_LAMPS point lights along
 *    the ray (the airlight integral of 1/r²), so lamps glow in fog and rain.
 *  - Underwater: beams of sun from the surface, marched in a few steps
 *    through an animated caustic pattern, fading with depth.
 *  - High only: screen-space reflections on the water. Flat pixels at the
 *    water line march their reflected ray through the depth buffer; hits
 *    take the city's colour (fresnel-weighted) over the water's own sky
 *    reflection, so towers, lamps and lit windows mirror in the flood.
 *
 * Low keeps the plain per-material fog only (no extra full-screen pass).
 */
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { noiseTexture } from './textures';

export const MAX_LAMPS = 8;

/** What the pass needs from the atmosphere each frame (Environment provides it). */
export interface FogState {
  sunDir: THREE.Vector3;
  sunColor: THREE.Color;
  sunIntensity: number;
  fogColor: THREE.Color;
  fogDensity: number;
  storm: number;
  night: number;
  waterY: number;
  underwater: boolean;
  indoor: boolean;
  time: number;
}

const FRAG = /* glsl */ `
  #include <common>
  #include <packing>
  uniform sampler2D tDiffuse, tDepth, tNoise;
  uniform mat4 uProjInv, uCamWorld, uViewProj;
  uniform vec3 uCamPos, uSunDir, uSunCol, uFogCol;
  uniform float uDensity, uHeight, uWaterY, uShafts, uStorm, uNight, uTime, uUnder, uLampK;
  uniform vec2 uSunUv;
  uniform float uSunOn;
  uniform vec4 uLampPos[${MAX_LAMPS}];
  uniform vec3 uLampCol[${MAX_LAMPS}];
  varying vec2 vUv;

  vec3 worldAt(vec2 uv, float depth) {
    vec4 ndc = vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
    vec4 v = uProjInv * ndc;
    v /= v.w;
    return (uCamWorld * vec4(v.xyz, 1.0)).xyz;
  }

  // Henyey-Greenstein phase function.
  // Interleaved gradient noise: a per-pixel ray offset whose pattern the eye
  // reads as fine texture rather than the speckle of a white-noise hash.
  float ign() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }
  float hg(float c, float g) {
    float g2 = g * g;
    return (1.0 - g2) / (4.0 * PI * pow(max(1.0 + g2 - 2.0 * g * c, 1e-4), 1.5));
  }

  #ifdef SSR_STEPS
  // Linear view-space depth of the scene at a screen position.
  float viewDepthAt(vec2 uv) {
    vec4 v = uProjInv * vec4(uv * 2.0 - 1.0, texture2D(tDepth, uv).x * 2.0 - 1.0, 1.0);
    return -v.z / v.w;
  }
  vec3 reflectWater(vec3 P, vec3 rd, vec3 col, float L) {
    // Water (or wet street) at the waterline: horizontal and near the tide level.
    vec3 n = normalize(cross(dFdx(P), dFdy(P)));
    if (abs(n.y) < 0.9 || abs(P.y - uWaterY) > 1.3 + uStorm * 1.8) return col;
    vec2 q = P.xz * 0.11 + vec2(uTime * 0.03, uTime * 0.02);
    vec3 N = normalize(vec3((texture2D(tNoise, q).r - 0.5) * 0.12, 1.0, (texture2D(tNoise, q.yx * 1.3).r - 0.5) * 0.12));
    vec3 r = reflect(rd, N);
    if (r.y <= 0.0) return col;
    float fres = 0.02 + 0.98 * pow(1.0 - max(dot(-rd, N), 0.0), 5.0);
    float t = 0.6 + L * 0.01;
    float jitter = ign();
    for (int i = 0; i < SSR_STEPS; i++) {
      t *= 1.32;
      vec3 p = P + r * t * (1.0 + jitter * 0.3);
      vec4 c = uViewProj * vec4(p, 1.0);
      if (c.w <= 0.0) break;
      vec2 uv = c.xy / c.w * 0.5 + 0.5;
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) break;
      float rayD = c.w;
      float sceneD = viewDepthAt(uv);
      float diff = rayD - sceneD;
      if (diff > 0.0 && diff < t * 0.35 + 1.0 && texture2D(tDepth, uv).x < 0.99999) {
        vec3 hit = texture2D(tDiffuse, uv).rgb;
        vec2 e = smoothstep(0.0, 0.08, uv) * smoothstep(1.0, 0.92, uv);
        float w = fres * e.x * e.y * smoothstep(400.0, 120.0, t) * 0.9;
        return mix(col, hit, w);
      }
    }
    return col;
  }
  #endif

  void main() {
    vec4 src = texture2D(tDiffuse, vUv);
    float depth = texture2D(tDepth, vUv).x;
    bool sky = depth >= 0.99999;
    vec3 P = worldAt(vUv, sky ? 0.9999 : depth);
    vec3 rd = P - uCamPos;
    float L = length(rd);
    rd /= max(L, 1e-4);
    // The sky shader already fades to haze at the horizon: only the mist near
    // the camera is laid over it, or the horizon goes milky.
    if (sky) L = 260.0;
    float cosT = dot(rd, uSunDir);
    vec3 col = src.rgb;
    #ifdef SSR_STEPS
    if (!sky && uUnder < 0.5) col = reflectWater(P, rd, col, L);
    #endif

    if (uUnder > 0.5) {
      // Beams of sun through the surface: march the first 24 m of the ray and
      // test each point against an animated caustic pattern projected down
      // along the (refracted, steeper) sun direction.
      vec3 sd = normalize(vec3(uSunDir.x * 0.6, max(uSunDir.y, 0.35) * 1.4, uSunDir.z * 0.6));
      float Lm = min(L, 24.0);
      float acc = 0.0;
      float jitter = ign();
      // Broad, soft beams (a coarse pattern, sampled from blurred mips) so that
      // a dozen samples per pixel stay smooth.
      for (int i = 0; i < 12; i++) {
        float t = (float(i) + jitter) / 12.0 * Lm;
        vec3 p = uCamPos + rd * t;
        float dz = max(uWaterY - p.y, 0.0);
        vec2 q = p.xz + sd.xz / sd.y * dz;
        float c = texture2D(tNoise, q * 0.024 + vec2(uTime * 0.008, uTime * 0.006), 2.0).r * texture2D(tNoise, q * 0.037 - vec2(uTime * 0.007, -uTime * 0.009), 2.0).r;
        acc += smoothstep(0.18, 0.45, c) * exp(-dz * 0.09) * exp(-t * 0.08);
      }
      acc *= Lm / 12.0;
      col += uSunCol * acc * 0.03 * (1.0 - uNight * 0.9) * (1.0 - uStorm * 0.6);
    } else {
      // Exponential height fog: density d(y) = uDensity * exp(-(y - water) / uHeight).
      float h0 = max(uCamPos.y - uWaterY, 0.0);
      float k = rd.y / uHeight;
      float base = uDensity * exp(-h0 / uHeight);
      float od = abs(k) > 1e-4 ? base * (1.0 - exp(-k * L)) / k : base * L;
      float trans = exp(-max(od, 0.0));
      vec3 inscatter = uFogCol + uSunCol * hg(cosT, 0.6) * 0.45 * (1.0 - uStorm * 0.6);
      col = mix(inscatter, col, trans);

      // Sun shafts: march the sky mask towards the sun's screen position.
      if (uSunOn > 0.0) {
        vec2 dir = uSunUv - vUv;
        float shaft = 0.0;
        float w = 1.0, wsum = 0.0;
        float jitter = ign();
        for (int i = 0; i < SHAFT_STEPS; i++) {
          vec2 uv = vUv + dir * ((float(i) + jitter) / float(SHAFT_STEPS));
          float s = (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) ? 0.5 : step(0.99999, texture2D(tDepth, uv).x);
          shaft += s * w;
          wsum += w;
          w *= 0.96;
        }
        shaft /= wsum;
        float near = smoothstep(1.2, 0.0, length(dir * vec2(1.6, 1.0)));
        // Beams only show against things in front of the sky (and in the haze between).
        float haze = 1.0 - exp(-min(L, 400.0) * 0.004);
        col += uSunCol * shaft * near * haze * uShafts * uSunOn;
      }
    }

    // Lamps: the analytic integral of 1/r² along the ray, for each light.
    vec3 lamps = vec3(0.0);
    for (int i = 0; i < ${MAX_LAMPS}; i++) {
      vec4 lp = uLampPos[i];
      if (lp.w <= 0.0) continue;
      vec3 oc = lp.xyz - uCamPos;
      float tc = dot(oc, rd);
      float h = max(length(oc - rd * tc), 0.25);
      float seg = (atan((min(L, lp.w * 3.0) - tc) / h) - atan(-tc / h)) / h;
      lamps += uLampCol[i] * max(seg, 0.0);
    }
    col += lamps * uLampK;
    gl_FragColor = vec4(col, src.a);
  }`;

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const tmpV = new THREE.Vector3();

export class VolumetricFogPass extends Pass {
  readonly material: THREE.ShaderMaterial;
  private quad: FullScreenQuad;
  /** The scene depth (set by the renderer from the composer's render target). */
  depthTexture: THREE.DepthTexture | null = null;
  /** Point lights to scatter (nearest are used). */
  lamps: THREE.PointLight[] = [];
  state: FogState | null = null;
  private near: { l: THREE.PointLight; d: number; x: number; y: number; z: number }[] = [];

  constructor(
    private camera: THREE.PerspectiveCamera,
    shaftSteps: number,
    ssrSteps: number,
  ) {
    super();
    this.material = new THREE.ShaderMaterial({
      defines: { SHAFT_STEPS: shaftSteps, ...(ssrSteps > 0 ? { SSR_STEPS: ssrSteps } : {}) },
      uniforms: {
        tDiffuse: { value: null },
        tDepth: { value: null },
        tNoise: { value: noiseTexture(256, 31) },
        uProjInv: { value: new THREE.Matrix4() },
        uCamWorld: { value: new THREE.Matrix4() },
        uViewProj: { value: new THREE.Matrix4() },
        uCamPos: { value: new THREE.Vector3() },
        uSunDir: { value: new THREE.Vector3(0, 1, 0) },
        uSunCol: { value: new THREE.Color() },
        uFogCol: { value: new THREE.Color() },
        uDensity: { value: 0.01 },
        uHeight: { value: 12 },
        uWaterY: { value: 0 },
        uShafts: { value: 0 },
        uStorm: { value: 0 },
        uNight: { value: 0 },
        uTime: { value: 0 },
        uUnder: { value: 0 },
        uLampK: { value: 0 },
        uSunUv: { value: new THREE.Vector2() },
        uSunOn: { value: 0 },
        uLampPos: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector4()) },
        uLampCol: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Color(0, 0, 0)) },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.material);
  }

  private update(): void {
    const u = this.material.uniforms;
    const cam = this.camera;
    const s = this.state;
    u.tDepth!.value = this.depthTexture;
    (u.uProjInv!.value as THREE.Matrix4).copy(cam.projectionMatrixInverse);
    (u.uCamWorld!.value as THREE.Matrix4).copy(cam.matrixWorld);
    (u.uViewProj!.value as THREE.Matrix4).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const camPos = (u.uCamPos!.value as THREE.Vector3).setFromMatrixPosition(cam.matrixWorld);
    if (!s) return;
    (u.uSunDir!.value as THREE.Vector3).copy(s.sunDir);
    // Sun colour × intensity: the directional light's radiance, as the shading uses it.
    (u.uSunCol!.value as THREE.Color).copy(s.sunColor).multiplyScalar(s.sunIntensity);
    (u.uFogCol!.value as THREE.Color).copy(s.fogColor);
    u.uWaterY!.value = s.waterY;
    u.uStorm!.value = s.storm;
    u.uNight!.value = s.night;
    u.uTime!.value = s.time;
    u.uUnder!.value = s.underwater ? 1 : 0;
    // Mist: thicker and taller in a storm, none indoors (rooms have their own close fog).
    u.uDensity!.value = s.indoor ? 0 : (0.0011 + s.storm * 0.009) * (1 + s.night * 0.3);
    u.uHeight!.value = 9 + s.storm * 14;
    u.uShafts!.value = s.indoor ? 0 : 0.22 * (1 - s.storm * 0.5);
    u.uLampK!.value = s.underwater ? 0.004 : s.indoor ? 0.0012 : 0.0016 * (1 + s.storm * 2.5) * (0.35 + s.night * 0.65);
    // Sun on screen (it may be behind the camera: fade the shafts out then).
    tmpV.copy(camPos).addScaledVector(s.sunDir, 1000).project(cam);
    const facing = tmpV.z < 1 ? 1 : 0;
    (u.uSunUv!.value as THREE.Vector2).set(tmpV.x * 0.5 + 0.5, tmpV.y * 0.5 + 0.5);
    const fwd = tmpV.set(0, 0, -1).applyQuaternion(cam.quaternion);
    u.uSunOn!.value = facing * THREE.MathUtils.smoothstep(fwd.dot(s.sunDir), 0.1, 0.6) * (s.underwater ? 0 : 1) * (1 - s.night * 0.75);
    // Nearest lamps.
    const lp = u.uLampPos!.value as THREE.Vector4[];
    const lc = u.uLampCol!.value as THREE.Color[];
    let n = 0;
    this.near.length = 0;
    for (const l of this.lamps) {
      if (!l.visible || l.intensity <= 0 || !l.parent) continue;
      l.getWorldPosition(tmpV);
      const d = tmpV.distanceToSquared(camPos);
      if (d < 140 * 140) this.near.push({ l, d, x: tmpV.x, y: tmpV.y, z: tmpV.z });
    }
    this.near.sort((a, b) => a.d - b.d);
    for (const e of this.near) {
      if (n === MAX_LAMPS) break;
      lp[n]!.set(e.x, e.y, e.z, e.l.distance > 0 ? e.l.distance : 20);
      lc[n++]!.copy(e.l.color).multiplyScalar(e.l.intensity);
    }
    for (; n < MAX_LAMPS; n++) lp[n]!.w = 0;
  }

  override render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget): void {
    this.update();
    this.material.uniforms.tDiffuse!.value = readBuffer.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }

  override dispose(): void {
    this.material.dispose();
    this.quad.dispose();
  }
}
