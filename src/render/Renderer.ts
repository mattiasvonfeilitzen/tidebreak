/**
 * Wraps THREE.WebGLRenderer and applies the Low/Medium/High quality presets.
 * Gameplay code never touches renderer settings directly.
 *
 * Tone mapping is AgX on every quality (Low applies it in the material
 * shaders, Medium/High in the output pass): it rolls bright, saturated light
 * – sodium lamps, neon, the sun in haze – off towards white the way film
 * does, where ACES skews it to yellow and cyan, and keeps skin and rust
 * hues stable from shadow to highlight. Its flatter mid-tones are lifted
 * with exposure and the final grade's contrast.
 *
 * Post chain (Medium / High), all in linear HDR until the output pass:
 *   scene (MSAA, depth texture) → GTAO (High: full res; Medium: half res,
 *   normals rebuilt from depth – no second scene pass) → volumetric fog
 *   (height mist, sun shafts, lamp halos, underwater beams) → bloom →
 *   AgX + sRGB → grade (split tone, vignette, grain).
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { VolumetricFogPass, type FogState } from './VolumetricFog';
import { sharedUniforms } from './materials';
import type { Quality } from '../core/Settings';
import { setMaterialDetail } from './materials';
import { setTextureDetail } from './pbr';
import { GeoBuilder } from './GeoBuilder';

export interface QualityPreset {
  pixelRatio: number;
  shadows: boolean;
  shadowMapSize: number;
  drawDistance: number;
  /** Chunk radius for world streaming (in chunks). */
  chunkRadius: number;
  waterSegments: number;
  particles: number;
  reflections: boolean;
  /** Milliseconds per frame for streaming the world in. */
  streamMs: number;
  /** Post-processing: none (forward to the screen), bloom + fog + grade, or that plus full-resolution ambient occlusion. */
  post: 'none' | 'bloom' | 'full';
  /** Ambient occlusion: off, half resolution, full resolution. */
  ao: 0 | 0.5 | 1;
  /** Sun-shaft samples per pixel in the volumetric fog pass (0: no fog pass). */
  shafts: number;
  /** Screen-space reflection steps on the water (0: off). */
  ssr: number;
  /** MSAA samples on the post-processing target. */
  msaa: number;
  /** Seconds between image-based-lighting refreshes from the sky. */
  envEvery: number;
}

export function qualityPreset(q: Quality, dpr: number): QualityPreset {
  switch (q) {
    case 'low':
      return { pixelRatio: Math.min(dpr, 1) * 0.8, shadows: false, shadowMapSize: 512, drawDistance: 260, chunkRadius: 2, waterSegments: 64, particles: 0.4, reflections: false, streamMs: 3, post: 'none', ao: 0, shafts: 0, ssr: 0, msaa: 0, envEvery: 8 };
    case 'medium':
      return { pixelRatio: Math.min(dpr, 1.5), shadows: true, shadowMapSize: 1024, drawDistance: 420, chunkRadius: 3, waterSegments: 128, particles: 0.7, reflections: true, streamMs: 5, post: 'bloom', ao: 0.5, shafts: 16, ssr: 0, msaa: 4, envEvery: 3 };
    case 'high':
    default:
      return { pixelRatio: Math.min(dpr, 2), shadows: true, shadowMapSize: 2048, drawDistance: 600, chunkRadius: 4, waterSegments: 192, particles: 1, reflections: true, streamMs: 6, post: 'full', ao: 1, shafts: 28, ssr: 20, msaa: dpr > 1.5 ? 2 : 4, envEvery: 2 };
  }
}

/**
 * Final grade in display space: a soft vignette, a touch of contrast and cool
 * shadows / warm highlights, and fine film grain so flat gradients don't band.
 */
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uVignette: { value: 0.32 },
    uGrain: { value: 0.025 },
    uTint: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime, uVignette, uGrain, uTint;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb;
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      // split tone: teal shadows, amber highlights
      col += (vec3(-0.012, 0.004, 0.018) * (1.0 - l) + vec3(0.016, 0.006, -0.014) * l) * (1.0 + uTint);
      // AgX is deliberately flat: give back some saturation and an S-curve.
      col = mix(vec3(l), col, 1.14);
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.35);
      vec2 d = vUv - 0.5;
      col *= 1.0 - uVignette * smoothstep(0.25, 0.85, length(d * vec2(1.25, 1.0)) * 1.2);
      col += (hash(vUv * 1024.0 + fract(uTime) * 61.0) - 0.5) * uGrain;
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), c.a);
    }`,
};

export class Renderer {
  readonly gl: THREE.WebGLRenderer;
  preset: QualityPreset;
  private renderScale = 1;
  private composer: EffectComposer | null = null;
  private composerFor: { scene: THREE.Scene; camera: THREE.Camera; post: string; msaa: number } | null = null;
  private renderPass: RenderPass | null = null;
  private bloom: UnrealBloomPass | null = null;
  private grade: ShaderPass | null = null;
  private ao: GTAOPass | null = null;
  private aoDepth: THREE.Texture | null = null;
  private fog: VolumetricFogPass | null = null;
  private lamps: THREE.PointLight[] = [];
  private lampScanAt = -1;
  /** Objects hidden from the ambient-occlusion depth/normal pass (the first-person viewmodel). */
  aoHidden: THREE.Object3D[] = [];
  /** 0 = clear day, 1 = deep night/storm: bloom is stronger in the dark, where lamps matter. */
  mood = 0;

  constructor(
    canvas: HTMLCanvasElement,
    public quality: Quality,
  ) {
    this.gl = new THREE.WebGLRenderer({
      canvas,
      // Medium/High anti-alias in the post-processing target instead (MSAA there).
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
      preserveDrawingBuffer: false,
    });
    this.gl.outputColorSpace = THREE.SRGBColorSpace;
    this.gl.toneMapping = THREE.AgXToneMapping;
    this.gl.toneMappingExposure = 1.35;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.preset = qualityPreset(quality, window.devicePixelRatio || 1);
    this.apply();
  }

  setQuality(q: Quality, renderScale = this.renderScale): void {
    this.quality = q;
    this.renderScale = renderScale;
    this.preset = qualityPreset(q, window.devicePixelRatio || 1);
    this.apply();
  }

  private apply(): void {
    setMaterialDetail(this.quality !== 'low');
    setTextureDetail(this.quality === 'low' ? 256 : 512);
    GeoBuilder.detail = this.quality !== 'low';
    GeoBuilder.minSeg = this.quality === 'high' ? 16 : 12;
    GeoBuilder.segScale = this.quality === 'low' ? 0.5 : this.quality === 'medium' ? 0.75 : 1;
    this.gl.setPixelRatio(this.preset.pixelRatio * this.renderScale);
    this.gl.shadowMap.enabled = this.preset.shadows;
    this.dropComposer();
    this.resize();
  }

  resize(): void {
    const w = window.innerWidth,
      h = window.innerHeight;
    this.gl.setSize(w, h, false);
    if (this.composer) {
      this.composer.setPixelRatio(this.gl.getPixelRatio());
      this.composer.setSize(w, h);
    }
  }

  get aspect(): number {
    return window.innerWidth / Math.max(1, window.innerHeight);
  }

  private dropComposer(): void {
    if (!this.composer) return;
    for (const p of this.composer.passes) p.dispose();
    this.composer.dispose();
    this.composer = null;
    this.composerFor = null;
    this.bloom = this.grade = null;
    this.ao = null;
    this.aoDepth = null;
    this.fog = null;
    this.renderPass = null;
  }

  private buildComposer(scene: THREE.Scene, camera: THREE.Camera): EffectComposer {
    this.dropComposer();
    const p = this.preset;
    const w = window.innerWidth,
      h = window.innerHeight;
    const pr = this.gl.getPixelRatio();
    // The scene's depth is kept as a texture for ambient occlusion and the fog pass.
    const depth = new THREE.DepthTexture(Math.max(1, w * pr), Math.max(1, h * pr));
    depth.type = THREE.UnsignedIntType;
    const rt = new THREE.WebGLRenderTarget(Math.max(1, w * pr), Math.max(1, h * pr), { type: THREE.HalfFloatType, samples: p.msaa, depthTexture: depth });
    const c = new EffectComposer(this.gl, rt);
    c.setPixelRatio(pr);
    c.setSize(w, h);
    this.renderPass = new RenderPass(scene, camera);
    c.addPass(this.renderPass);
    // The composer swaps its two targets; remember which depth the scene was drawn into this frame.
    const capture = new DepthCapture((t) => {
      if (this.fog) this.fog.depthTexture = t;
      if (this.ao && this.aoDepth !== t) {
        this.aoDepth = t;
        this.ao.setGBuffer(t);
      }
    });
    c.addPass(capture);
    if (p.ao > 0) {
      const scale = p.ao;
      const ao = new GTAOPass(scene, camera, w * pr * scale, h * pr * scale);
      ao.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.6, thickness: 2.5, scale: 1, samples: scale < 1 ? 8 : 12 });
      ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: scale < 1 ? 4 : 6, rings: 2, samples: scale < 1 ? 8 : 12 });
      ao.blendIntensity = 0.85;
      // Half resolution on Medium: the composer passes the full size.
      const setSize = ao.setSize.bind(ao);
      ao.setSize = (sw, sh) => setSize(Math.max(1, Math.round(sw * scale)), Math.max(1, Math.round(sh * scale)));
      // Normals are rebuilt from the scene depth, so there is no second scene pass.
      this.ao = ao;
      this.aoDepth = null;
      c.addPass(ao);
    }
    if (p.shafts > 0 && camera instanceof THREE.PerspectiveCamera) {
      this.fog = new VolumetricFogPass(camera, p.shafts, p.ssr);
      c.addPass(this.fog);
    }
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.32, 0.55, 0.92);
    c.addPass(this.bloom);
    c.addPass(new OutputPass());
    this.grade = new ShaderPass(GradeShader);
    c.addPass(this.grade);
    this.composer = c;
    this.composerFor = { scene, camera, post: p.post, msaa: p.msaa };
    return c;
  }

  /** Point lights for the fog pass's lamp halos (rescanned twice a second). */
  private lampsFor(scene: THREE.Scene, time: number): THREE.PointLight[] {
    if (time - this.lampScanAt > 0.5 || time < this.lampScanAt) {
      this.lampScanAt = time;
      this.lamps.length = 0;
      scene.traverse((o) => {
        if ((o as THREE.PointLight).isPointLight) this.lamps.push(o as THREE.PointLight);
      });
    }
    return this.lamps;
  }

  render(scene: THREE.Scene, camera: THREE.Camera, time = 0): void {
    if (this.preset.post === 'none') {
      this.dropComposer();
      this.gl.render(scene, camera);
      return;
    }
    const f = this.composerFor;
    const c = f && f.scene === scene && f.camera === camera ? this.composer! : this.buildComposer(scene, camera);
    if (this.bloom) this.bloom.strength = 0.22 + this.mood * 0.3;
    if (this.grade) {
      this.grade.uniforms.uTime!.value = time;
      this.grade.uniforms.uTint!.value = this.mood;
    }
    if (this.fog) {
      const st = scene.userData.fogState as FogState | undefined;
      this.fog.enabled = !!st;
      if (st) {
        st.waterY = sharedUniforms.uWaterY.value;
        this.fog.state = st;
        this.fog.lamps = this.lampsFor(scene, time);
      }
    }
    c.render();
  }
}

/** A no-op pass that hands on the depth texture of the buffer the scene was just drawn into. */
class DepthCapture extends Pass {
  constructor(private onDepth: (t: THREE.DepthTexture) => void) {
    super();
    this.needsSwap = false;
  }
  override render(_r: THREE.WebGLRenderer, _w: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget): void {
    if (readBuffer.depthTexture) this.onDepth(readBuffer.depthTexture);
  }
}

export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
