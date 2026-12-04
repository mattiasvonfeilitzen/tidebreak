/**
 * Pooled visual effects with fixed GPU buffers (no per-shot allocations):
 *  - particles: one THREE.Points draw call (sparks, ichor, splashes, bubbles, smoke)
 *  - tracers: one LineSegments draw call
 *  - impact decals: a small ring buffer of quads
 */
import * as THREE from 'three';

const MAX_P = 900;
const MAX_T = 96;
const tracerColor = new THREE.Color();
const MAX_D = 64;

export interface BurstOpts {
  count: number;
  color: THREE.ColorRepresentation;
  speed: number;
  spread?: number;
  /** Base direction (normal). */
  dir?: THREE.Vector3;
  life: number;
  size: number;
  gravity?: number;
  /** Rise (bubbles) instead of fall. */
  buoyant?: boolean;
  drag?: number;
}

export class Effects {
  readonly group = new THREE.Group();
  private pPos = new Float32Array(MAX_P * 3);
  private pCol = new Float32Array(MAX_P * 3);
  private pSize = new Float32Array(MAX_P);
  private pAlpha = new Float32Array(MAX_P);
  private vel = new Float32Array(MAX_P * 3);
  private life = new Float32Array(MAX_P);
  private maxLife = new Float32Array(MAX_P);
  private grav = new Float32Array(MAX_P);
  private drag = new Float32Array(MAX_P);
  private next = 0;
  private points: THREE.Points;
  private tPos = new Float32Array(MAX_T * 6);
  private tLife = new Float32Array(MAX_T);
  private tCol = new Float32Array(MAX_T * 6);
  private tNext = 0;
  private tracers: THREE.LineSegments;
  private decals: THREE.Mesh[] = [];
  private dNext = 0;
  /** Particle budget multiplier from quality preset. */
  budget = 1;

  constructor() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.pSize, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.pAlpha, 1).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float size; attribute float alpha; attribute vec3 color;
        varying vec3 vCol; varying float vA;
        void main() {
          vCol = color; vA = alpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * (300.0 / max(0.1, -mv.z));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vCol; varying float vA;
        void main() {
          vec2 d = gl_PointCoord - 0.5;
          float r = dot(d, d);
          if (r > 0.25) discard;
          gl_FragColor = vec4(vCol, vA * (1.0 - r * 3.0));
        }`,
    });
    this.points = new THREE.Points(g, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 10;
    this.group.add(this.points);

    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.BufferAttribute(this.tPos, 3).setUsage(THREE.DynamicDrawUsage));
    tg.setAttribute('color', new THREE.BufferAttribute(this.tCol, 3).setUsage(THREE.DynamicDrawUsage));
    this.tracers = new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75, toneMapped: false }));
    this.tracers.frustumCulled = false;
    this.group.add(this.tracers);

    const dGeo = new THREE.CircleGeometry(0.09, 6);
    const dMat = new THREE.MeshBasicMaterial({ color: '#15110e', transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    for (let i = 0; i < MAX_D; i++) {
      const m = new THREE.Mesh(dGeo, dMat);
      m.visible = false;
      m.matrixAutoUpdate = true;
      this.decals.push(m);
      this.group.add(m);
    }
  }

  burst(at: THREE.Vector3, o: BurstOpts): void {
    const c = new THREE.Color(o.color);
    const n = Math.max(1, Math.round(o.count * this.budget));
    const spread = o.spread ?? 1;
    for (let k = 0; k < n; k++) {
      const i = this.next;
      this.next = (this.next + 1) % MAX_P;
      let vx = (Math.random() - 0.5) * 2 * spread,
        vy = (Math.random() - 0.5) * 2 * spread,
        vz = (Math.random() - 0.5) * 2 * spread;
      if (o.dir) {
        vx += o.dir.x * 1.5;
        vy += o.dir.y * 1.5;
        vz += o.dir.z * 1.5;
      }
      const sp = o.speed * (0.4 + Math.random() * 0.8);
      const len = Math.hypot(vx, vy, vz) || 1;
      this.vel[i * 3] = (vx / len) * sp;
      this.vel[i * 3 + 1] = (vy / len) * sp;
      this.vel[i * 3 + 2] = (vz / len) * sp;
      this.pPos[i * 3] = at.x;
      this.pPos[i * 3 + 1] = at.y;
      this.pPos[i * 3 + 2] = at.z;
      const shade = 0.8 + Math.random() * 0.4;
      this.pCol[i * 3] = c.r * shade;
      this.pCol[i * 3 + 1] = c.g * shade;
      this.pCol[i * 3 + 2] = c.b * shade;
      this.pSize[i] = o.size * (0.6 + Math.random() * 0.8);
      this.life[i] = this.maxLife[i] = o.life * (0.6 + Math.random() * 0.6);
      this.grav[i] = o.buoyant ? -2.2 : (o.gravity ?? 9.8);
      this.drag[i] = o.drag ?? 1.5;
    }
  }

  tracer(from: THREE.Vector3, to: THREE.Vector3, color = '#ffe0a0', life = 0.06): void {
    const i = this.tNext;
    this.tNext = (this.tNext + 1) % MAX_T;
    this.tPos.set([from.x, from.y, from.z, to.x, to.y, to.z], i * 6);
    const c = tracerColor.set(color);
    this.tCol.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6);
    this.tLife[i] = life;
    this.tracers.geometry.attributes.color!.needsUpdate = true;
  }

  /** A jagged electric arc between two points (several short tracers). */
  arc(from: THREE.Vector3, to: THREE.Vector3, color = '#9ff4ff'): void {
    const n = 5;
    let prev = from.clone();
    for (let k = 1; k <= n; k++) {
      const p = from.clone().lerp(to, k / n);
      if (k < n) p.add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.35));
      this.tracer(prev, p, color, 0.08);
      prev = p;
    }
  }

  decal(at: THREE.Vector3, normal: THREE.Vector3): void {
    const m = this.decals[this.dNext]!;
    this.dNext = (this.dNext + 1) % MAX_D;
    m.position.copy(at).addScaledVector(normal, 0.01);
    m.lookAt(at.clone().add(normal));
    m.scale.setScalar(0.7 + Math.random() * 0.6);
    m.visible = true;
  }

  update(dt: number): void {
    for (let i = 0; i < MAX_P; i++) {
      if (this.life[i]! <= 0) {
        this.pAlpha[i] = 0;
        continue;
      }
      this.life[i]! -= dt;
      const k = Math.exp(-this.drag[i]! * dt);
      this.vel[i * 3]! *= k;
      this.vel[i * 3 + 2]! *= k;
      this.vel[i * 3 + 1] = this.vel[i * 3 + 1]! * k - this.grav[i]! * dt;
      this.pPos[i * 3]! += this.vel[i * 3]! * dt;
      this.pPos[i * 3 + 1]! += this.vel[i * 3 + 1]! * dt;
      this.pPos[i * 3 + 2]! += this.vel[i * 3 + 2]! * dt;
      this.pAlpha[i] = Math.max(0, this.life[i]! / this.maxLife[i]!);
    }
    const g = this.points.geometry;
    g.attributes.position!.needsUpdate = true;
    g.attributes.alpha!.needsUpdate = true;
    g.attributes.color!.needsUpdate = true;
    g.attributes.size!.needsUpdate = true;
    let anyT = false;
    for (let i = 0; i < MAX_T; i++) {
      if (this.tLife[i]! > 0) {
        this.tLife[i]! -= dt;
        anyT = true;
        if (this.tLife[i]! <= 0) this.tPos.fill(0, i * 6, i * 6 + 6);
      }
    }
    if (anyT) this.tracers.geometry.attributes.position!.needsUpdate = true;
  }

  // ------------------------------------------------------------- presets
  sparks(at: THREE.Vector3, n: THREE.Vector3): void {
    this.burst(at, { count: 10, color: '#ffc070', speed: 6, dir: n, life: 0.35, size: 0.06, spread: 0.7 });
    this.burst(at, { count: 4, color: '#8a8a80', speed: 1.5, dir: n, life: 0.9, size: 0.18, gravity: -0.4, drag: 3 });
  }
  dust(at: THREE.Vector3, n: THREE.Vector3): void {
    this.burst(at, { count: 8, color: '#a09a88', speed: 2.5, dir: n, life: 0.7, size: 0.14, gravity: 2, drag: 3 });
  }
  ichor(at: THREE.Vector3, color = '#6a8a2a'): void {
    this.burst(at, { count: 12, color, speed: 3, life: 0.6, size: 0.1, gravity: 9 });
  }
  blood(at: THREE.Vector3): void {
    this.burst(at, { count: 10, color: '#7a1a12', speed: 2.5, life: 0.6, size: 0.09, gravity: 9 });
  }
  splash(at: THREE.Vector3, strength = 1): void {
    this.burst(at, { count: 18 * strength, color: '#d8eee8', speed: 3.5 * strength, dir: new THREE.Vector3(0, 1.5, 0), life: 0.8, size: 0.12, spread: 0.6 });
  }
  bubbles(at: THREE.Vector3, n = 6): void {
    this.burst(at, { count: n, color: '#bfe8f0', speed: 0.6, life: 1.6, size: 0.06, buoyant: true, drag: 1 });
  }
  smoke(at: THREE.Vector3): void {
    this.burst(at, { count: 3, color: '#3a3a38', speed: 0.6, dir: new THREE.Vector3(0, 1, 0), life: 1.5, size: 0.4, gravity: -0.6, drag: 1 });
  }
  explosion(at: THREE.Vector3): void {
    this.burst(at, { count: 26, color: '#ffb050', speed: 7, life: 0.5, size: 0.2 });
    this.burst(at, { count: 14, color: '#2a2a28', speed: 2, life: 2, size: 0.6, gravity: -0.8, drag: 1.2 });
    this.burst(at, { count: 10, color: '#c0c6ca', speed: 8, life: 1.2, size: 0.08, gravity: 12 });
  }
}
