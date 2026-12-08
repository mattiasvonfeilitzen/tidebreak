/**
 * Drawing prototype instances (render/protos.ts): furniture, container models
 * and loose items.
 *
 * Two ways, chosen per prototype:
 *
 *  - Batched: the instances of one chunk (or floater, or interior) are copied
 *    into one mesh per material. With the baked atlas (render/baked.ts) all
 *    baked prototypes of a chunk share ONE material, so a chunk full of
 *    furniture costs one draw call (plus the few unbaked materials).
 *  - Instanced (`RegionInstances`): prototypes that repeat a lot, or that
 *    carry their own textures (downloaded models), get one InstancedMesh per
 *    prototype × material for every chunk within range together. Their
 *    instances are not copied into the chunk batches.
 *
 * The baked model (if its asset group has loaded) replaces the procedural
 * parts, except the parts it does not cover (glass, glows), which stay
 * procedural.
 */
import * as THREE from 'three';
import type { Proto } from './protos';

/** One placed instance of a prototype. */
export interface Instance {
  proto: Proto;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Brightness multiplier (instance colour). */
  tint: number;
  /** Uniform scale (downloaded models fitted to a footprint); default 1. */
  scale?: number;
  /** Item / piece id for instances that can disappear (taken pickups). */
  id?: string;
}

/** A prototype's replacement model: geometry in prototype space and its material(s). */
export interface ModelPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  /** Shared material key: parts with the same key (atlas pages) merge into one batch. */
  key: string;
}
export interface Replacement {
  parts: ModelPart[];
  /** Procedural part keys still drawn on top (glass, glow …). */
  keep: ReadonlySet<string>;
  /** Draw as InstancedMesh across the region instead of batching per chunk. */
  instanced: boolean;
}

type ReplacementFn = (proto: Proto) => Replacement | null;
const providers: ReplacementFn[] = [];
/** Register a source of replacement models (baked atlas, downloaded models). First non-null wins. */
export function addReplacementProvider(fn: ReplacementFn): void {
  providers.push(fn);
}
export function replacementFor(p: Proto): Replacement | null {
  for (const fn of providers) {
    const r = fn(p);
    if (r) return r;
  }
  return null;
}

// ---------------------------------------------------------------- merging

const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _n = new THREE.Matrix3(),
  _v = new THREE.Vector3(),
  _t = new THREE.Vector4();
const UP = new THREE.Vector3(0, 1, 0);

export function instanceMatrix(i: Instance, target = _m): THREE.Matrix4 {
  const sc = i.scale ?? 1;
  return target.compose(_p.set(i.x, i.y, i.z), _q.setFromAxisAngle(UP, i.yaw), _s.set(sc, sc, sc));
}

interface Piece {
  geo: THREE.BufferGeometry;
  m: THREE.Matrix4 | null;
  tint: number;
}

/**
 * Merge geometries (each with its own transform and brightness tint) into one.
 * Keeps position, normal, uv, color (white where missing, times the tint), and
 * tangent and detail slot when every input has them.
 */
export function mergePieces(list: Piece[]): THREE.BufferGeometry {
  let nv = 0,
    ni = 0,
    tangents = true,
    details = true;
  for (const p of list) {
    const pos = p.geo.getAttribute('position');
    nv += pos.count;
    ni += p.geo.index ? p.geo.index.count : pos.count;
    if (!p.geo.getAttribute('tangent')) tangents = false;
    if (!p.geo.getAttribute('detail')) details = false;
  }
  const D = details ? new Float32Array(nv) : null;
  const P = new Float32Array(nv * 3),
    N = new Float32Array(nv * 3),
    U = new Float32Array(nv * 2),
    C = new Float32Array(nv * 3),
    T = tangents ? new Float32Array(nv * 4) : null;
  const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let vo = 0,
    io = 0;
  for (const p of list) {
    const g = p.geo;
    const pos = g.getAttribute('position'),
      nor = g.getAttribute('normal'),
      uv = g.getAttribute('uv'),
      col = g.getAttribute('color'),
      tan = g.getAttribute('tangent');
    if (p.m) _n.getNormalMatrix(p.m);
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i);
      if (p.m) _v.applyMatrix4(p.m);
      P[(vo + i) * 3] = _v.x;
      P[(vo + i) * 3 + 1] = _v.y;
      P[(vo + i) * 3 + 2] = _v.z;
      if (nor) {
        _v.fromBufferAttribute(nor, i);
        if (p.m) _v.applyMatrix3(_n).normalize();
        N[(vo + i) * 3] = _v.x;
        N[(vo + i) * 3 + 1] = _v.y;
        N[(vo + i) * 3 + 2] = _v.z;
      }
      if (uv) {
        U[(vo + i) * 2] = uv.getX(i);
        U[(vo + i) * 2 + 1] = uv.getY(i);
      }
      const t = p.tint;
      if (col) {
        C[(vo + i) * 3] = col.getX(i) * t;
        C[(vo + i) * 3 + 1] = col.getY(i) * t;
        C[(vo + i) * 3 + 2] = col.getZ(i) * t;
      } else C[(vo + i) * 3] = C[(vo + i) * 3 + 1] = C[(vo + i) * 3 + 2] = t;
      if (T && tan) {
        _t.set(tan.getX(i), tan.getY(i), tan.getZ(i), tan.getW(i));
        _v.set(_t.x, _t.y, _t.z);
        if (p.m) _v.transformDirection(p.m);
        T[(vo + i) * 4] = _v.x;
        T[(vo + i) * 4 + 1] = _v.y;
        T[(vo + i) * 4 + 2] = _v.z;
        T[(vo + i) * 4 + 3] = _t.w;
      }
    }
    if (D) D.set(g.getAttribute('detail').array as Float32Array, vo);
    const idx = g.index;
    const n = idx ? idx.count : pos.count;
    for (let k = 0; k < n; k++) I[io + k] = vo + (idx ? idx.getX(k) : k);
    vo += pos.count;
    io += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  out.setAttribute('color', new THREE.BufferAttribute(C, 3));
  if (T) out.setAttribute('tangent', new THREE.BufferAttribute(T, 4));
  // Photo-detail slot of baked models (render/baked.ts).
  if (D) out.setAttribute('detail', new THREE.BufferAttribute(D, 1));
  out.setIndex(new THREE.BufferAttribute(I, 1));
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}

// ---------------------------------------------------------------- per-chunk batches

export interface BatchOptions {
  /** Material for a procedural part key. */
  material: (key: string) => THREE.Material;
  castShadow: (key: string) => boolean;
  receiveShadow: boolean;
  /** Extra world-space geometry per key (the chunk's unsigned props), merged into the same batches. */
  extra?: Iterable<[string, THREE.BufferGeometry]>;
  /** Region instancer for prototypes whose replacement is instanced (omit: batch everything). */
  region?: RegionInstances;
  /** Owner key for the region instancer (the chunk). */
  owner?: string;
}

/**
 * Meshes for a set of instances: one per material (procedural keys and
 * replacement pages). Instances whose replacement is instanced go to the
 * region instancer instead. Returns the meshes (not yet parented).
 */
export function buildBatches(instances: readonly Instance[], o: BatchOptions): THREE.Mesh[] {
  const byKey = new Map<string, { mat: THREE.Material; list: Piece[]; proc: boolean }>();
  const add = (key: string, mat: () => THREE.Material, piece: Piece, proc: boolean) => {
    let e = byKey.get(key);
    if (!e) byKey.set(key, (e = { mat: mat(), list: [], proc }));
    e.list.push(piece);
  };
  const regional: Instance[] = [];
  for (const i of instances) {
    const rep = replacementFor(i.proto);
    if (rep?.instanced && o.region) {
      regional.push(i);
      continue;
    }
    const m = instanceMatrix(i, new THREE.Matrix4());
    if (rep) for (const part of rep.parts) add(`r:${part.key}`, () => part.material, { geo: part.geometry, m, tint: i.tint }, false);
    for (const [k, g] of i.proto.parts()) {
      if (rep && !rep.keep.has(k)) continue;
      add(k, () => o.material(k), { geo: g, m, tint: i.tint }, true);
    }
  }
  for (const [k, g] of o.extra ?? []) add(k, () => o.material(k), { geo: g, m: null, tint: 1 }, true);
  if (o.region && o.owner) o.region.set(o.owner, regional);
  const out: THREE.Mesh[] = [];
  for (const [k, e] of byKey) {
    const geo = mergePieces(e.list);
    if (!geo.getAttribute('position').count) continue;
    const mesh = new THREE.Mesh(geo, e.mat);
    mesh.name = `batch ${k}`;
    mesh.castShadow = e.proc ? o.castShadow(k) : o.castShadow('');
    mesh.receiveShadow = o.receiveShadow;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.renderOrder = k === 'glass' ? 2 : 0;
    out.push(mesh);
  }
  return out;
}

// ---------------------------------------------------------------- region instancing

interface Slot {
  mesh: THREE.InstancedMesh;
  part: ModelPart;
}

/**
 * InstancedMeshes shared by every chunk within range: one per prototype ×
 * material. Chunks hand over their instances (`set`), say whether they are
 * in range (`show`), and `update` rebuilds the instance buffers of the
 * prototypes whose visible set changed.
 */
export class RegionInstances {
  readonly group = new THREE.Group();
  private owners = new Map<string, { list: Instance[]; visible: boolean }>();
  private slots = new Map<string, Slot[]>();
  private dirty = false;

  constructor(
    private castShadow: boolean,
    /** Ids that are currently hidden (taken pickups). */
    private hidden: (id: string) => boolean = () => false,
  ) {
    this.group.name = 'region instances';
  }

  set(owner: string, list: Instance[]): void {
    if (!list.length && !this.owners.has(owner)) return;
    if (!list.length) this.owners.delete(owner);
    else this.owners.set(owner, { list, visible: this.owners.get(owner)?.visible ?? false });
    this.dirty = true;
  }

  remove(owner: string): void {
    if (this.owners.delete(owner)) this.dirty = true;
  }

  show(owner: string, visible: boolean): void {
    const o = this.owners.get(owner);
    if (o && o.visible !== visible) {
      o.visible = visible;
      this.dirty = true;
    }
  }

  /** Something changed outside (an instance was hidden, a replacement loaded). */
  invalidate(): void {
    this.dirty = true;
  }

  get instanceCount(): number {
    let n = 0;
    for (const s of this.slots.values()) n += s[0]?.mesh.count ?? 0;
    return n;
  }

  /** Rebuild instance buffers if anything changed. Cheap: a few thousand matrices at most. */
  update(): void {
    if (!this.dirty) return;
    this.dirty = false;
    const per = new Map<Proto, { rep: Replacement; list: Instance[] }>();
    for (const o of this.owners.values()) {
      if (!o.visible) continue;
      for (const i of o.list) {
        if (i.id && this.hidden(i.id)) continue;
        let e = per.get(i.proto);
        if (!e) {
          const rep = replacementFor(i.proto);
          if (!rep) continue;
          per.set(i.proto, (e = { rep, list: [] }));
        }
        e.list.push(i);
      }
    }
    const live = new Set<string>();
    const col = new THREE.Color();
    for (const [p, { rep, list }] of per) {
      const key = `${p.detail}|${p.id}`;
      live.add(key);
      let slots = this.slots.get(key);
      const cap = slots?.[0]?.mesh.instanceMatrix.count ?? 0;
      if (!slots || cap < list.length || slots.length !== rep.parts.length || slots.some((s, k) => s.part !== rep.parts[k])) {
        for (const s of slots ?? []) this.drop(s);
        const n = Math.max(8, Math.ceil(list.length * 1.5));
        slots = rep.parts.map((part) => {
          const mesh = new THREE.InstancedMesh(part.geometry, part.material, n);
          mesh.name = `inst ${p.id}`;
          mesh.castShadow = this.castShadow;
          mesh.receiveShadow = this.castShadow;
          mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
          this.group.add(mesh);
          return { mesh, part };
        });
        this.slots.set(key, slots);
      }
      for (const s of slots) {
        list.forEach((i, k) => {
          s.mesh.setMatrixAt(k, instanceMatrix(i));
          s.mesh.setColorAt(k, col.setScalar(i.tint));
        });
        s.mesh.count = list.length;
        s.mesh.instanceMatrix.needsUpdate = true;
        if (s.mesh.instanceColor) s.mesh.instanceColor.needsUpdate = true;
        s.mesh.computeBoundingSphere();
      }
    }
    for (const [key, slots] of this.slots)
      if (!live.has(key)) {
        for (const s of slots) this.drop(s);
        this.slots.delete(key);
      }
  }

  private drop(s: Slot): void {
    this.group.remove(s.mesh);
    s.mesh.dispose();
  }

  dispose(): void {
    for (const slots of this.slots.values()) for (const s of slots) this.drop(s);
    this.slots.clear();
    this.owners.clear();
    this.group.removeFromParent();
  }
}

// ---------------------------------------------------------------- change notification

const changed = new Set<() => void>();
/** Called when replacement models appear (an asset group finished loading). */
export function onReplacementsChanged(fn: () => void): () => void {
  changed.add(fn);
  return () => changed.delete(fn);
}
export function notifyReplacementsChanged(): void {
  for (const fn of changed) fn();
}
