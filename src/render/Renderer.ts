/**
 * Wraps THREE.WebGLRenderer and applies the Low/Medium/High quality presets.
 * Gameplay code never touches renderer settings directly.
 */
import * as THREE from 'three';
import type { Quality } from '../core/Settings';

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
}

export function qualityPreset(q: Quality, dpr: number): QualityPreset {
  switch (q) {
    case 'low':
      return { pixelRatio: Math.min(dpr, 1) * 0.8, shadows: false, shadowMapSize: 512, drawDistance: 260, chunkRadius: 2, waterSegments: 64, particles: 0.4, reflections: false, streamMs: 3 };
    case 'medium':
      return { pixelRatio: Math.min(dpr, 1.5), shadows: true, shadowMapSize: 1024, drawDistance: 420, chunkRadius: 3, waterSegments: 128, particles: 0.7, reflections: true, streamMs: 5 };
    case 'high':
    default:
      return { pixelRatio: Math.min(dpr, 2), shadows: true, shadowMapSize: 2048, drawDistance: 600, chunkRadius: 4, waterSegments: 192, particles: 1, reflections: true, streamMs: 6 };
  }
}

export class Renderer {
  readonly gl: THREE.WebGLRenderer;
  preset: QualityPreset;
  private renderScale = 1;

  constructor(
    canvas: HTMLCanvasElement,
    public quality: Quality,
  ) {
    this.gl = new THREE.WebGLRenderer({
      canvas,
      antialias: quality !== 'low',
      powerPreference: 'high-performance',
      stencil: false,
      preserveDrawingBuffer: false,
    });
    this.gl.outputColorSpace = THREE.SRGBColorSpace;
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.toneMappingExposure = 1.05;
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
    this.gl.setPixelRatio(this.preset.pixelRatio * this.renderScale);
    this.gl.shadowMap.enabled = this.preset.shadows;
    this.resize();
  }

  resize(): void {
    const w = window.innerWidth,
      h = window.innerHeight;
    this.gl.setSize(w, h, false);
  }

  get aspect(): number {
    return window.innerWidth / Math.max(1, window.innerHeight);
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    this.gl.render(scene, camera);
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
