/**
 * Weather around the camera, in two draw calls: rain streaks that slant with
 * the storm wind (outdoors, above water), and slow motes of silt drifting in
 * the light underwater. Both live in a box that wraps around the camera, so
 * nothing is spawned or freed while playing.
 */
import * as THREE from 'three';

const RAIN_MAX = 1600;
const MOTE_MAX = 500;
const BOX = { x: 36, y: 22, z: 36 };

/** Keep v within ±half of c (wrapping around the box). */
const wrap = (v: number, c: number, half: number) => {
  const span = half * 2;
  return ((((v - c + half) % span) + span) % span) - half + c;
};

export class Precip {
  readonly group = new THREE.Group();
  private rainPos = new Float32Array(RAIN_MAX * 6);
  private rainBase = new Float32Array(RAIN_MAX * 3);
  private rain: THREE.LineSegments;
  private rainMat: THREE.LineBasicMaterial;
  private motePos = new Float32Array(MOTE_MAX * 3);
  private motes: THREE.Points;
  private moteMat: THREE.PointsMaterial;
  private t = 0;
  /** Fraction of the streaks/motes drawn (quality preset). */
  budget = 1;

  constructor() {
    for (let i = 0; i < RAIN_MAX; i++) {
      this.rainBase[i * 3] = (Math.random() - 0.5) * BOX.x * 2;
      this.rainBase[i * 3 + 1] = Math.random() * BOX.y * 2;
      this.rainBase[i * 3 + 2] = (Math.random() - 0.5) * BOX.z * 2;
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(this.rainPos, 3).setUsage(THREE.DynamicDrawUsage));
    this.rainMat = new THREE.LineBasicMaterial({ color: '#b8c8cc', transparent: true, opacity: 0, depthWrite: false, fog: true });
    this.rain = new THREE.LineSegments(rg, this.rainMat);
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    for (let i = 0; i < MOTE_MAX; i++) {
      this.motePos[i * 3] = (Math.random() - 0.5) * 24;
      this.motePos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      this.motePos[i * 3 + 2] = (Math.random() - 0.5) * 24;
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(this.motePos, 3).setUsage(THREE.DynamicDrawUsage));
    this.moteMat = new THREE.PointsMaterial({ color: '#cfe8dc', size: 0.045, transparent: true, opacity: 0.5, depthWrite: false, sizeAttenuation: true });
    this.motes = new THREE.Points(mg, this.moteMat);
    this.motes.frustumCulled = false;
    this.motes.visible = false;
    this.group.add(this.rain, this.motes);
  }

  /**
   * `storm` 0–1, `wind` (x, z) direction the rain drifts toward, `waterY` the
   * surface (rain stops there), `under` whether the camera is under water,
   * `indoors` hides the weather.
   */
  update(dt: number, cam: THREE.Vector3, storm: number, wind: { x: number; z: number }, waterY: number, under: boolean, indoors: boolean): void {
    this.t += dt;
    // ---- rain
    const rainOn = !indoors && !under && storm > 0.3;
    this.rain.visible = rainOn;
    if (rainOn) {
      const n = Math.floor(RAIN_MAX * this.budget * Math.min(1, (storm - 0.25) * 1.6));
      const fall = 26;
      const slant = 6 + storm * 10;
      const len = 0.9;
      const p = this.rainPos;
      for (let i = 0; i < RAIN_MAX; i++) {
        const k = i * 6;
        if (i >= n) {
          p[k] = p[k + 3] = cam.x;
          p[k + 1] = p[k + 4] = -1000;
          p[k + 2] = p[k + 5] = cam.z;
          continue;
        }
        const b = i * 3;
        // Each drop falls through the box over and over; its phase is its base height.
        const h = ((((this.rainBase[b + 1]! - this.t * fall) % (BOX.y * 2)) + BOX.y * 2) % (BOX.y * 2)) - BOX.y;
        const drift = (h / fall) * -slant;
        const x = wrap(this.rainBase[b]! + cam.x + wind.x * drift, cam.x, BOX.x);
        const z = wrap(this.rainBase[b + 2]! + cam.z + wind.z * drift, cam.z, BOX.z);
        const y = Math.max(waterY, cam.y + h);
        p[k] = x;
        p[k + 1] = y;
        p[k + 2] = z;
        p[k + 3] = x - (wind.x * slant * len) / fall;
        p[k + 4] = y + len;
        p[k + 5] = z - (wind.z * slant * len) / fall;
      }
      (this.rain.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      this.rainMat.opacity = 0.25 + storm * 0.3;
    }
    // ---- underwater silt
    this.motes.visible = under;
    if (under) {
      const m = this.motePos;
      const n = Math.floor(MOTE_MAX * this.budget);
      for (let i = 0; i < MOTE_MAX; i++) {
        const k = i * 3;
        if (i >= n) {
          m[k + 1] = -1000;
          continue;
        }
        m[k] = wrap(m[k]! + Math.sin(this.t * 0.3 + i) * 0.05 * dt, cam.x, 12);
        m[k + 1] = wrap(m[k + 1]! + (0.04 + (i % 5) * 0.01) * dt, cam.y, 7);
        if (m[k + 1]! > waterY) m[k + 1] = cam.y - 7;
        m[k + 2] = wrap(m[k + 2]! + Math.cos(this.t * 0.25 + i) * 0.05 * dt, cam.z, 12);
      }
      (this.motes.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
  }
}
