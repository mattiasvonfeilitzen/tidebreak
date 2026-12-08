/**
 * The workbench the weapon recipes build on: scanned parts from the part
 * library (scripts/assets/weapons.mjs → assets.weaponParts) placed in
 * weapon space, procedural scrap around them (render/models/weapons.ts kit),
 * the gloved hands, and the anchors the game needs (muzzle, sight line,
 * animated parts).
 *
 * Weapon space is the viewmodel's camera space: metres, +X right, +Y up,
 * muzzle towards −Z.
 *
 * LODs: 'fp' (first person: hi/lo variant of the library, worn materials,
 * hands) and 'tp' (third person and loot: the small library LOD, flat
 * materials, fewer segments, no small details). Without a library (Node
 * tests, offline) parts become boxes of their real bounds, so recipes and
 * mods can still be checked.
 */
import * as THREE from 'three';
import { assets } from '../assets';
import { GeoBuilder } from '../GeoBuilder';
import type { ModelSurface } from '../materials';
import { Kit, flatten, rightGrip, type V3, type ViewModel } from '../models/weapons';
import { PART_INFO } from './partBounds';
import { flatScan, wornScan, wornSurface } from './wear';
import { setCoarse } from './bits';

export type Lod = 'fp' | 'tp';

export interface Place {
  at?: V3;
  rot?: V3;
  scale?: number | V3;
  /** Paint colour for parts that came without a colour map (or a stain over scanned ones in third person). */
  tint?: THREE.ColorRepresentation;
  /** Parent (an animated sub-group); default the weapon group. */
  into?: THREE.Object3D;
}

const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3();

function flipWinding(g: THREE.BufferGeometry): void {
  const idx = g.getIndex();
  if (!idx) return;
  const a = idx.array;
  for (let i = 0; i < a.length; i += 3) {
    const t = a[i + 1]!;
    a[i + 1] = a[i + 2]!;
    a[i + 2] = t;
  }
}

let proxyMat: THREE.Material | null = null;
/** Material name of the stand-in boxes used without a part library. */
export const PROXY = 'weapon-part-proxy';

export class Bench {
  readonly g = new THREE.Group();
  readonly fp: boolean;
  readonly hands: boolean;
  /** Muzzle point (moved by barrel mods). */
  muzzle: V3 = [0, 0, -0.3];
  /** Sight-line height for aiming down sights (undefined: the game's default). */
  sight: number | undefined;
  readonly extra: Record<string, THREE.Object3D> = {};
  /** Library parts placed (for budgets and tests). */
  readonly parts: string[] = [];
  /** Where each placed part ended up: its real bounds in weapon space (tests check that nothing floats). */
  readonly placed: { id: string; box: THREE.Box3 }[] = [];
  /** First-person offset of the whole build (guns whose grip sits far back). */
  fpShift: V3 | null = null;
  /** Mod visuals the recipe asked for and found. */
  readonly handled = new Set<string>();
  private kits = new Map<THREE.Object3D, Kit>();
  private lib: THREE.Object3D | null;

  constructor(
    readonly model: string,
    private readonly mods: ReadonlySet<string>,
    o: { lod: Lod; unique?: string | null; hands?: boolean },
    readonly unique: string | null = o.unique ?? null,
  ) {
    this.fp = o.lod === 'fp';
    this.hands = this.fp && o.hands !== false;
    this.lib = assets.weaponParts(o.lod);
    this.lib?.updateMatrixWorld(true);
    // Third person: coarser round parts (restored in finish()).
    this.segScale = GeoBuilder.segScale;
    if (!this.fp) GeoBuilder.segScale = this.segScale * 0.45;
    setCoarse(!this.fp);
  }
  private segScale: number;

  /** True if the mod visual is installed (and records that the recipe handled it). */
  has(v: string): boolean {
    if (!this.mods.has(v)) return false;
    this.handled.add(v);
    return true;
  }

  /** Segment count for round parts at this LOD. */
  n(seg: number): number {
    return this.fp ? seg : Math.max(5, Math.round(seg * 0.4));
  }

  /** Procedural builder for a parent (default: the weapon group). */
  kit(into: THREE.Object3D = this.g): Kit {
    let k = this.kits.get(into);
    if (!k) {
      k = new Kit();
      this.kits.set(into, k);
    }
    return k;
  }
  on(s: ModelSurface | 'glass', into?: THREE.Object3D) {
    return this.kit(into).on(s);
  }
  lit(color: string, opacity = 1, into?: THREE.Object3D) {
    return this.kit(into).lit(color, opacity);
  }

  /** An animated sub-group (slide, magazine, spear …) exposed as `extra[name]`. */
  sub(name: string, at: V3 = [0, 0, 0]): THREE.Group {
    const s = new THREE.Group();
    s.name = name;
    s.position.set(...at);
    s.userData.rest = s.position.clone();
    this.g.add(s);
    this.extra[name] = s;
    return s;
  }

  /** Right hand on a pistol grip; returns the trigger finger tip (also without hands). */
  grip(pos: V3, rake: number): V3 {
    if (this.hands) return rightGrip(this.g, pos, rake);
    const tmp = new THREE.Group();
    const t = rightGrip(tmp, pos, rake);
    tmp.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    return t;
  }

  /** Place a library part (see PART_INFO for ids and bounds). */
  part(id: string, o: Place = {}): void {
    const info = PART_INFO[id];
    if (!info) throw new Error(`unknown weapon part ${id}`);
    if (!this.fp && info.tris.tp === 0) return;
    this.parts.push(id);
    const sc = o.scale ?? 1;
    _s.set(...(typeof sc === 'number' ? ([sc, sc, sc] as V3) : sc));
    _m.compose(_p.set(...(o.at ?? [0, 0, 0])), _q.setFromEuler(_e.set(...(o.rot ?? [0, 0, 0]))), _s);
    const mirror = _m.determinant() < 0;
    const into = o.into ?? this.g;
    const box = new THREE.Box3(new THREE.Vector3(...info.min), new THREE.Vector3(...info.max)).applyMatrix4(_m);
    if (into !== this.g) box.translate(into.position);
    this.placed.push({ id, box });
    const node = this.lib?.getObjectByName(id);
    if (node) {
      node.traverse((c) => {
        const mesh = c as THREE.Mesh;
        if (!mesh.isMesh) return;
        const geo = mesh.geometry.clone().applyMatrix4(_m.clone().multiply(mesh.matrixWorld));
        if (mirror) flipWinding(geo);
        const mat = mesh.material as THREE.Material;
        const out = new THREE.Mesh(geo, this.fp ? wornScan(mat, o.tint) : flatScan(mat, o.tint));
        out.name = id;
        into.add(out);
      });
      return;
    }
    // No library: a box of the part's real size.
    const size = info.max.map((v, i) => v - info.min[i]!) as V3;
    const geo = new THREE.BoxGeometry(...size).translate(...(info.min.map((v, i) => v + size[i]! / 2) as V3)).applyMatrix4(_m);
    proxyMat ??= new THREE.MeshStandardMaterial({ name: PROXY, color: 0x777777, roughness: 0.6, metalness: 0.6 });
    const out = new THREE.Mesh(geo, proxyMat);
    out.name = id;
    into.add(out);
  }

  /** Build everything into a ViewModel. */
  finish(): ViewModel {
    for (const [into, k] of this.kits) k.build(into as THREE.Group);
    GeoBuilder.segScale = this.segScale;
    setCoarse(false);
    if (this.fp) {
      this.g.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || Array.isArray(m.material)) return;
        const name = m.material.name;
        if (name.startsWith('model-')) m.material = wornSurface(name.slice(6) as ModelSurface);
      });
    }
    if (this.fp && this.fpShift) {
      // First person: slide the gun so the grip sits where the hand rests (third person keeps HOLD coordinates).
      const d = new THREE.Vector3(...this.fpShift);
      for (const c of this.g.children) {
        c.position.add(d);
        (c.userData.rest as THREE.Vector3 | undefined)?.add(d);
      }
      for (const p of this.placed) p.box.translate(d);
      this.muzzle = [this.muzzle[0] + d.x, this.muzzle[1] + d.y, this.muzzle[2] + d.z];
    }
    const muzzle = new THREE.Object3D();
    muzzle.position.set(...this.muzzle);
    this.g.add(muzzle);
    const keep = Object.values(this.extra);
    for (const e of keep) flatten(e);
    flatten(this.g, keep);
    if (!this.fp) this.g.traverse((o) => ((o.castShadow = true), (o.receiveShadow = true)));
    return { group: this.g, muzzle, extra: keep.length ? this.extra : undefined, sight: this.sight };
  }
}
