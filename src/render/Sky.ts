/**
 * Procedural sky dome: gradient, sun disc with glow, horizon haze that matches
 * the fog colour (so buildings melt into the sky), two layers of drifting
 * cloud that thicken in a storm, and stars at night.
 *
 * The same shader (with ENV_MAP defined) renders into the image-based-lighting
 * cube map: there the ground below the horizon is a dark wet grey instead of
 * fog, so things are lit from above, not from a glowing floor. When the
 * Poly Haven HDRIs have loaded, their radiance pattern (cloud banks, bright
 * horizon, the glow around the sun, city light under a night overcast) is
 * laid over the procedural sky: each photo is normalised to mean 1 and
 * rotated so its sun sits where ours is, then multiplies the procedural
 * colour – so time of day, storms and fog keep driving the overall light,
 * and the photographs add the realistic distribution. Indoors and underwater
 * the environment map becomes a dim room or the water column instead.
 */
import * as THREE from 'three';

export type SkyUniforms = {
  uZenith: { value: THREE.Color };
  uHorizon: { value: THREE.Color };
  uFog: { value: THREE.Color };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
  uNight: { value: number };
  uStorm: { value: number };
  uTime: { value: number };
  /** Equirect HDRIs: overcast day, dusk, night overcast, storm (null until loaded). */
  uHdri0: { value: THREE.Texture | null };
  uHdri1: { value: THREE.Texture | null };
  uHdri2: { value: THREE.Texture | null };
  uHdri3: { value: THREE.Texture | null };
  /** Blend weight of each HDRI (sum ≤ 1; the rest stays purely procedural). */
  uHdriW: { value: THREE.Vector4 };
  /** 1 / mean upper-hemisphere luminance of each HDRI. */
  uHdriNorm: { value: THREE.Vector4 };
  /** Azimuth rotation (radians) that puts each HDRI's sun on ours. */
  uHdriRot: { value: THREE.Vector4 };
  /** Environment map mode: 0 outdoors, 1 indoors, 2 underwater. */
  uEnvMode: { value: number };
  /** Underwater: colour of the water column. */
  uWaterCol: { value: THREE.Color };
};

const FRAG = /* glsl */ `
  uniform vec3 uZenith, uHorizon, uFog, uSunDir, uSunColor;
  uniform float uNight, uStorm, uTime;
  varying vec3 vDir;
#ifdef ENV_MAP
  uniform sampler2D uHdri0, uHdri1, uHdri2, uHdri3;
  uniform vec4 uHdriW, uHdriNorm, uHdriRot;
  uniform float uEnvMode;
  uniform vec3 uWaterCol;
  vec3 hdri(sampler2D t, vec3 d, float rot, float norm) {
    float c = cos(rot), s = sin(rot);
    d = vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z);
    vec2 uv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
    // Clamp the photographed sun: the directional light already carries it.
    return min(texture2D(t, uv).rgb * norm, vec3(6.0));
  }
#endif
  float hash(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p){
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
    return s;
  }
  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y, -1.0, 1.0);
    vec3 col = mix(uHorizon, uZenith, pow(max(h, 0.0), 0.55));
    float haze = exp(-max(h, 0.0) * 9.0);
    vec3 sd3 = normalize(uSunDir);
    float sd = max(dot(d, sd3), 0.0);
    float disc = smoothstep(0.9993, 0.9997, sd) * (1.0 - uStorm);
    float glow = pow(sd, 64.0) * 0.6 + pow(sd, 8.0) * 0.25;
    // stars
    if (uNight > 0.01 && h > 0.0) {
      vec3 cell = floor(d * 420.0);
      float s = step(0.9985, hash(cell));
      float tw = 0.6 + 0.4 * sin(uTime * 2.0 + hash(cell + 3.1) * 40.0);
      col += vec3(s * tw * uNight * (1.0 - uStorm) * smoothstep(0.0, 0.25, h));
    }
    col += uSunColor * (disc * 3.0);
    // clouds: a high wispy layer and a low heavy one, projected on a dome
    if (h > 0.0) {
      vec2 uv = d.xz / (h + 0.12);
      float t = uTime * 0.004;
      float cover = mix(0.5, 0.05, uStorm);
      float hi = smoothstep(cover + 0.1, cover + 0.45, fbm(uv * 1.4 + vec2(t, t * 0.4)));
      float lo = smoothstep(cover, cover + 0.35, fbm(uv * 0.7 + vec2(t * 2.2, -t)));
      float dens = clamp(hi * 0.55 + lo, 0.0, 1.0) * smoothstep(0.0, 0.12, h);
      // lit side faces the sun; undersides take the fog colour
      float lit = 0.55 + 0.45 * pow(sd, 3.0);
      vec3 base = mix(uFog * 0.75, uHorizon, 0.35);
      vec3 cloud = mix(base * 0.7, base + uSunColor * 0.35 * (1.0 - uNight), lit * (1.0 - lo * 0.45));
      cloud = mix(cloud, uFog * 0.55, uStorm * 0.6);
      col = mix(col, cloud, dens * (0.85 - uNight * 0.25));
      glow *= 1.0 - dens * 0.6;
    }
    col += uSunColor * glow * (1.0 - uStorm * 0.7);
    // horizon haze blends into fog colour
    col = mix(col, uFog, haze * 0.85);
#ifdef ENV_MAP
    float wsum = dot(uHdriW, vec4(1.0));
    if (wsum > 0.001) {
      // Photographed radiance pattern (mean 1) laid over the procedural colour.
      vec3 dd = vec3(d.x, max(d.y, 0.02), d.z);
      vec3 hp = vec3(0.0);
      if (uHdriW.x > 0.0) hp += hdri(uHdri0, dd, uHdriRot.x, uHdriNorm.x) * uHdriW.x;
      if (uHdriW.y > 0.0) hp += hdri(uHdri1, dd, uHdriRot.y, uHdriNorm.y) * uHdriW.y;
      if (uHdriW.z > 0.0) hp += hdri(uHdri2, dd, uHdriRot.z, uHdriNorm.z) * uHdriW.z;
      if (uHdriW.w > 0.0) hp += hdri(uHdri3, dd, uHdriRot.w, uHdriNorm.w) * uHdriW.w;
      hp /= wsum;
      float hl = max(dot(hp, vec3(0.2126, 0.7152, 0.0722)), 1e-3);
      vec3 photo = col * hl * mix(vec3(1.0), hp / hl, 0.4);
      col = mix(col, photo, min(wsum, 1.0));
    }
    // wet street and black water below the horizon
    if (h < 0.0) col = mix(uFog * 0.45, uZenith * 0.2 + uFog * 0.15, smoothstep(0.0, -0.4, h));
    if (uEnvMode > 1.5) {
      // Underwater: Snell's window overhead, the murk all around, black below.
      float up = smoothstep(-0.2, 1.0, d.y);
      col = uWaterCol * (0.25 + 1.6 * up * up) + uSunColor * pow(max(d.y, 0.0), 12.0) * 0.4 * (1.0 - uNight);
    } else if (uEnvMode > 0.5) {
      // Indoors: a dim room – lighter ceiling and walls, dark floor.
      col = vec3(0.07, 0.075, 0.075) * (0.6 + 0.6 * smoothstep(-0.6, 0.8, d.y));
    }
#else
    if (h < 0.0) col = uFog;
#endif
    // storm: flatten towards grey-green
    col = mix(col, uFog * 0.9, uStorm * 0.6);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export class Sky {
  readonly mesh: THREE.Mesh;
  readonly uniforms: SkyUniforms = {
    uZenith: { value: new THREE.Color('#1b3a4a') },
    uHorizon: { value: new THREE.Color('#d98a5c') },
    uFog: { value: new THREE.Color('#8a8a80') },
    uSunDir: { value: new THREE.Vector3(0.3, 0.2, -1).normalize() },
    uSunColor: { value: new THREE.Color('#ffd7a0') },
    uNight: { value: 0 },
    uStorm: { value: 0 },
    uTime: { value: 0 },
    uHdri0: { value: null },
    uHdri1: { value: null },
    uHdri2: { value: null },
    uHdri3: { value: null },
    uHdriW: { value: new THREE.Vector4(0, 0, 0, 0) },
    uHdriNorm: { value: new THREE.Vector4(1, 1, 1, 1) },
    uHdriRot: { value: new THREE.Vector4(0, 0, 0, 0) },
    uEnvMode: { value: 0 },
    uWaterCol: { value: new THREE.Color('#0b2b2a') },
  };

  constructor() {
    this.mesh = Sky.dome(this.uniforms, false);
    this.mesh.scale.setScalar(900);
  }

  /** A sky dome mesh sharing these uniforms; `env` renders the IBL variant. */
  static dome(uniforms: SkyUniforms, env: boolean): THREE.Mesh {
    const geo = new THREE.SphereGeometry(1, 48, 24);
    const mat = new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      defines: env ? { ENV_MAP: 1 } : {},
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_Position = p.xyww; // always at far plane
        }`,
      fragmentShader: FRAG,
    });
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    m.renderOrder = -10;
    return m;
  }

  follow(cam: THREE.Camera): void {
    this.mesh.position.copy(cam.position);
  }
}
