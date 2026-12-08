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
  uniform mat4 uProjInv, uCamWorld;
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
  float hg(float c, float g) {
    float g2 = g * g;
    return (1.0 - g2) / (4.0 * PI * pow(max(1.0 + g2 - 2.0 * g * c, 1e-4), 1.5));
  }

  void main() {
    vec4 src = texture2D(tDiffuse, vUv);
    float depth = texture2D(tDepth, vUv).x;
    bool sky = depth >= 0.99999;
    vec3 P = worldAt(vUv, sky ? 0.9999 : depth);
    vec3 rd = P - uCamPos;
    float L = length(rd);
    rd /= max(L, 1e-4);
    if (sky) L = 1500.0;
    float cosT = dot(rd, uSunDir);
    vec3 col = src.rgb;

    if (uUnder > 0.5) {
      // Beams of sun through the surface: march the first 24 m of the ray and
      // test each point against an animated caustic pattern projected down
      // along the (refracted, steeper) sun direction.
      vec3 sd = normalize(vec3(uSunDir.x * 0.6, max(uSunDir.y, 0.35) * 1.4, uSunDir.z * 0.6));
      float Lm = min(L, 24.0);
      float acc = 0.0;
      float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
      for (int i = 0; i < 10; i++) {
        float t = (float(i) + jitter) / 10.0 * Lm;
        vec3 p = uCamPos + rd * t;
        float dz = max(uWaterY - p.y, 0.0);
        vec2 q = p.xz + sd.xz / sd.y * dz;
        float c = texture2D(tNoise, q * 0.045 + vec2(uTime * 0.012, uTime * 0.009)).r * texture2D(tNoise, q * 0.071 - vec2(uTime * 0.01, -uTime * 0.013)).r;
        acc += smoothstep(0.22, 0.5, c) * exp(-dz * 0.09) * exp(-t * 0.08);
      }
      acc *= Lm / 10.0;
      col += uSunCol * acc * 0.05 * (1.0 - uNight * 0.9) * (1.0 - uStorm * 0.6);
    } else {
      // Exponential height fog: density d(y) = uDensity * exp(-(y - water) / uHeight).
      float h0 = max(uCamPos.y - uWaterY, 0.0);
      float k = rd.y / uHeight;
      float base = uDensity * exp(-h0 / uHeight);
      float od = abs(k) > 1e-4 ? base * (1.0 - exp(-k * L)) / k : base * L;
      float trans = exp(-max(od, 0.0));
      vec3 inscatter = uFogCol * 1.05 + uSunCol * hg(cosT, 0.55) * 2.2 * (1.0 - uStorm * 0.6);
      col = mix(inscatter, col, trans);

      // Sun shafts: march the sky mask towards the sun's screen position.
      if (uSunOn > 0.0) {
        vec2 dir = uSunUv - vUv;
        float shaft = 0.0;
        float w = 1.0, wsum = 0.0;
        float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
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
  ) {
    super();
    this.material = new THREE.ShaderMaterial({
      defines: { SHAFT_STEPS: shaftSteps },
      uniforms: {
        tDiffuse: { value: null },
        tDepth: { value: null },
        tNoise: { value: noiseTexture(256, 31) },
        uProjInv: { value: new THREE.Matrix4() },
        uCamWorld: { value: new THREE.Matrix4() },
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
    u.uDensity!.value = s.indoor ? 0 : (0.0045 + s.storm * 0.012) * (1 + s.night * 0.4);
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
