/**
 * The ocean surface. A camera-following grid displaced by a sum of directional
 * waves in the vertex shader. `waveHeight()` reproduces the same function on
 * the CPU so boats, floating debris and swimming sit exactly on the surface.
 *
 * The fragment shader does fresnel-blended sky reflection, sun glitter,
 * crest foam, proximity foam where objects break the surface (uFoamPoints:
 * hulls, piers, the swimming player) and murky depth colour. Rendering from below (underwater) uses a dark, foggy variant.
 */
import * as THREE from 'three';
import { noiseTexture } from './textures';
import { waterNormals } from './pbr';

/** Wave set: direction (x,z), wavelength, amplitude, speed. Shared by GPU and CPU. */
export const WAVES: [number, number, number, number, number][] = [
  [1.0, 0.3, 38, 0.55, 1.0],
  [-0.4, 1.0, 22, 0.32, 1.2],
  [0.7, -0.8, 13, 0.18, 1.5],
  [-0.9, -0.3, 7, 0.08, 1.9],
];

export function waveHeight(x: number, z: number, t: number, scale: number): number {
  let h = 0;
  for (const [dx, dz, len, amp, spd] of WAVES) {
    const l = Math.hypot(dx, dz);
    const k = (Math.PI * 2) / len;
    h += Math.sin(((dx / l) * x + (dz / l) * z) * k + t * spd * Math.sqrt(9.8 * k) * 0.35) * amp;
  }
  return h * scale;
}

export const MAX_FOAM_POINTS = 8;

export class Water {
  readonly mesh: THREE.Mesh;
  readonly uniforms: Record<string, THREE.IUniform>;
  private size: number;
  private segments: number;

  constructor(segments: number, size = 700) {
    this.size = size;
    this.segments = segments;
    const geo = Water.grid(size, segments);
    const waveUniform = WAVES.map(([dx, dz, len, amp]) => {
      const l = Math.hypot(dx, dz);
      return new THREE.Vector4(dx / l, dz / l, (Math.PI * 2) / len, amp);
    });
    const waveSpeed = WAVES.map((w) => w[4]);
    this.uniforms = {
      uTime: { value: 0 },
      uWaveScale: { value: 1 },
      uWaves: { value: waveUniform },
      uWaveSpeed: { value: waveSpeed },
      uDeep: { value: new THREE.Color('#06201f') },
      uShallow: { value: new THREE.Color('#1d5a52') },
      uSkyZenith: { value: new THREE.Color('#1b3a4a') },
      uSkyHorizon: { value: new THREE.Color('#c48a66') },
      uSunDir: { value: new THREE.Vector3(0.3, 0.3, -1).normalize() },
      uSunColor: { value: new THREE.Color('#ffd7a0') },
      uFogColor: { value: new THREE.Color('#8a8a80') },
      uFogDensity: { value: 0.006 },
      uNoise: { value: noiseTexture(256, 11) },
      uRipples: { value: waterNormals() },
      uNight: { value: 0 },
      uToxic: { value: 0 },
      uUnder: { value: 0 },
      /** Light and foam multipliers (interiors are dark and still). */
      uLight: { value: 1 },
      uFoamAmt: { value: 1 },
      uFoamPoints: { value: Array.from({ length: MAX_FOAM_POINTS }, () => new THREE.Vector4(0, 0, 0, 0)) },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      side: THREE.DoubleSide,
      transparent: true,
      vertexShader: /* glsl */ `
        uniform float uTime, uWaveScale;
        uniform vec4 uWaves[4];
        uniform float uWaveSpeed[4];
        varying vec3 vWorld;
        varying vec3 vNormal;
        varying float vCrest;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          float h = 0.0; vec2 grad = vec2(0.0);
          for (int i = 0; i < 4; i++) {
            vec4 w = uWaves[i];
            float amp = w.w;
            float spd = uWaveSpeed[i];
            float ph = dot(w.xy, wp.xz) * w.z + uTime * spd * sqrt(9.8 * w.z) * 0.35;
            h += sin(ph) * amp;
            grad += w.xy * w.z * cos(ph) * amp;
          }
          // fade waves out far away to hide grid aliasing
          float dist = length(wp.xz - cameraPosition.xz);
          float fade = 1.0 - smoothstep(150.0, 330.0, dist);
          h *= uWaveScale * fade; grad *= uWaveScale * fade;
          wp.y += h;
          vWorld = wp.xyz;
          vNormal = normalize(vec3(-grad.x, 1.0, -grad.y));
          vCrest = h;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uWaveScale, uFogDensity, uToxic, uUnder, uLight, uFoamAmt;
        uniform vec3 uDeep, uShallow, uSkyZenith, uSkyHorizon, uSunDir, uSunColor, uFogColor;
        uniform sampler2D uNoise, uRipples;
        uniform float uNight;
        uniform vec4 uFoamPoints[${MAX_FOAM_POINTS}];
        varying vec3 vWorld;
        varying vec3 vNormal;
        varying float vCrest;
        void main() {
          vec2 uv = vWorld.xz * 0.045;
          float n1 = texture2D(uNoise, uv + vec2(uTime * 0.012, uTime * 0.008)).r;
          float n2 = texture2D(uNoise, uv * 2.3 - vec2(uTime * 0.017, -uTime * 0.01)).r;
          float dist = length(cameraPosition - vWorld);
          // Two layers of ripple normals scrolling against each other; they fade
          // with distance so the far sea doesn't shimmer.
          vec4 r1 = texture2D(uRipples, vWorld.xz * 0.11 + vec2(uTime * 0.021, uTime * 0.013));
          vec4 r2 = texture2D(uRipples, vWorld.xz * 0.037 - vec2(uTime * 0.011, -uTime * 0.017));
          vec2 rip = (r1.xy - 0.5) * 0.9 + (r2.xy - 0.5) * 1.1;
          float near = 1.0 - smoothstep(30.0, 220.0, dist);
          vec3 N = normalize(vNormal + vec3(rip.x, 0.0, rip.y) * (0.25 + 0.45 * near) * (0.6 + uWaveScale * 0.4));
          vec3 V = normalize(cameraPosition - vWorld);
          bool below = !gl_FrontFacing;
          if (below) N = -N;
          float fres = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
          vec3 R = reflect(-V, N);
          vec3 sky = mix(uSkyHorizon, uSkyZenith, clamp(R.y * 1.6, 0.0, 1.0));
          // The drowned city stands on the horizon: low reflections are darker.
          sky *= mix(0.55, 1.0, smoothstep(0.0, 0.18, R.y));
          vec3 water = mix(uDeep, uShallow, clamp(vCrest * 0.6 + 0.35 + n1 * 0.25, 0.0, 1.0));
          // Light through the back of a wave facing the sun.
          float sss = pow(max(dot(-V, normalize(uSunDir)) * 0.5 + 0.5, 0.0), 3.0) * clamp(vCrest * 0.8 + 0.3, 0.0, 1.0) * (1.0 - uNight);
          water += uShallow * 0.6 * sss + vec3(0.02, 0.06, 0.05) * sss;
          water = mix(water, vec3(0.10, 0.12, 0.05), uToxic * 0.7);
          vec3 col = mix(water, sky, 0.06 + fres * 0.85);
          // sun glitter: a tight core and a soft sheen
          vec3 H = normalize(normalize(uSunDir) + V);
          float nh = max(dot(N, H), 0.0);
          float spec = pow(nh, 600.0) * 7.0 + pow(nh, 60.0) * 0.25 + pow(nh, 8.0) * 0.03;
          col += uSunColor * spec * (0.4 + 0.6 * near);
          // crest foam, broken into streaks
          float streak = r1.a * 0.6 + r2.a * 0.6;
          float foam = smoothstep(0.95, 1.25, vCrest / max(uWaveScale, 0.01) + n2 * 0.3) * smoothstep(0.3, 0.8, streak) * 0.55;
          // storms whip foam everywhere
          foam = max(foam, smoothstep(1.3, 2.4, uWaveScale) * smoothstep(0.55, 0.95, streak) * 0.5);
          // proximity foam (objects touching the surface: hulls, piers, the player)
          for (int i = 0; i < ${MAX_FOAM_POINTS}; i++) {
            vec4 fp = uFoamPoints[i];
            if (fp.w <= 0.0) continue;
            float d = length(vWorld.xz - fp.xz);
            float ring = smoothstep(fp.w, fp.w * 0.35, d) * smoothstep(0.25, 0.6, n1 + n2 * 0.5) * smoothstep(0.15, 0.6, streak);
            foam = max(foam, ring);
          }
          col = mix(col, vec3(0.85, 0.92, 0.9), foam * uFoamAmt) * uLight;
          float alpha = mix(0.88, 0.99, fres);
          if (below) {
            col = (mix(uShallow * 0.6, uDeep, 0.5) + uSunColor * pow(max(dot(-V, vec3(0.0,1.0,0.0)),0.0), 6.0) * 0.4) * uLight;
            alpha = 0.95;
            float f = 1.0 - exp(-dist * 0.06);
            col = mix(col, uDeep * 0.7, f);
          } else {
            float f = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
            // Melt the grid's edge into the fog so the sea has no rim.
            f = max(f, smoothstep(${(size * 0.36).toFixed(1)}, ${(size * 0.49).toFixed(1)}, length(vWorld.xz - cameraPosition.xz)));
            col = mix(col, uFogColor, f);
          }
          gl_FragColor = vec4(col, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
  }

  private static grid(size: number, segments: number): THREE.BufferGeometry {
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }

  /** Rebuild the surface grid when the quality preset changes. */
  setSegments(segments: number): void {
    if (segments === this.segments) return;
    this.segments = segments;
    this.mesh.geometry.dispose();
    this.mesh.geometry = Water.grid(this.size, segments);
  }

  /** Snap the grid to the camera (in whole cells, to avoid vertex swimming). */
  follow(x: number, z: number, level: number): void {
    const cell = this.size / 64;
    this.mesh.position.set(Math.round(x / cell) * cell, level, Math.round(z / cell) * cell);
  }

  setFoamPoint(i: number, x: number, z: number, radius: number): void {
    const arr = this.uniforms.uFoamPoints!.value as THREE.Vector4[];
    arr[i]?.set(x, 0, z, radius);
  }
}
