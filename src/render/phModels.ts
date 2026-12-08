/**
 * Downloaded CC0 models (Poly Haven, assets/manifest.json `models`) in place
 * of procedural furniture (D135): when a model has loaded, prototypes it
 * matches are drawn with it, fitted into the procedural model's bounding box
 * (so placement, colliders and interaction volumes stay exactly as before)
 * and standing on the same ground. They keep their own photo materials and
 * are merged into the chunk batches (one draw call per model per chunk), so
 * they are culled with their chunk – a region-wide InstancedMesh would draw
 * every barrel in range, behind the camera and in every shadow cascade.
 *
 * Low (mobile) keeps the procedural or baked models: the scanned meshes cost
 * many more triangles than the boxes they replace.
 */
import * as THREE from 'three';
import { assets } from './assets';
import { addReplacementProvider, type ModelPart, type Replacement } from './instancing';
import type { Proto } from './protos';

interface Rule {
  match: RegExp;
  model: string;
  /** 'height': uniform scale to the procedural height; 'box': stretch to the procedural box. */
  fit: 'height' | 'box';
  /** Colour multiplier (linear RGB): weathers clean scans to the drowned city's grime. */
  tint?: [number, number, number];
  /** Only on High (models much heavier than the procedural ones that are common). */
  highOnly?: boolean;
}

const RULES: Rule[] = [
  { match: /^c:barrel#/, model: 'Barrel_01', fit: 'height', highOnly: true },
  { match: /^tyres\(1\)#/, model: 'old_tyre', fit: 'height', highOnly: true },
  { match: /^table\([\d.,]+,wood\)#/, model: 'painted_wooden_table', fit: 'box' },
  { match: /^chair\(wood,false\)#/, model: 'painted_wooden_chair_01', fit: 'height', tint: [0.4, 0.38, 0.34] },
  { match: /^chair\(plastic,false\)#/, model: 'plastic_monobloc_chair_01', fit: 'height', tint: [0.34, 0.33, 0.3] },
];

/** Procedural parts drawn on top of a downloaded model (none: the model replaces it all). */
const NONE: ReadonlySet<string> = new Set();
const cache = new Map<string, Replacement | null>();

function protoBox(p: Proto): THREE.Box3 {
  const b = new THREE.Box3();
  for (const [k, g] of p.parts()) {
    if (k.startsWith('glow')) continue;
    g.computeBoundingBox();
    b.union(g.boundingBox!);
  }
  return b;
}

/** Float copy of a (possibly quantised) attribute. */
function floatAttr(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): THREE.BufferAttribute {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) out[i * a.itemSize + c] = a.getComponent(i, c);
  return new THREE.BufferAttribute(out, a.itemSize);
}

const tinted = new Map<THREE.Material, THREE.Material>();
function weathered(mat: THREE.Material, rule: Rule): THREE.Material {
  if (!rule.tint) return mat;
  let m = tinted.get(mat);
  if (!m) {
    m = mat.clone();
    (m as THREE.MeshStandardMaterial).color?.multiply(new THREE.Color(...rule.tint));
    tinted.set(mat, m);
  }
  return m;
}

function build(p: Proto, rule: Rule, tpl: THREE.Group): Replacement | null {
  const want = protoBox(p);
  if (want.isEmpty()) return null;
  tpl.updateMatrixWorld(true);
  const have = new THREE.Box3().setFromObject(tpl);
  const ws = want.getSize(new THREE.Vector3()),
    hs = have.getSize(new THREE.Vector3());
  if (hs.y <= 0) return null;
  // Long side of a table along the procedural long side.
  const turn = rule.fit === 'box' && ws.x > ws.z !== hs.x > hs.z;
  if (turn) hs.set(hs.z, hs.y, hs.x);
  const s = rule.fit === 'box' ? new THREE.Vector3(ws.x / hs.x, ws.y / hs.y, ws.z / hs.z) : new THREE.Vector3().setScalar(Math.min(ws.y / hs.y, (1.15 * Math.max(ws.x, ws.z)) / Math.max(hs.x, hs.z)));
  const hc = have.getCenter(new THREE.Vector3());
  const fit = new THREE.Matrix4()
    .makeTranslation((want.min.x + want.max.x) / 2, want.min.y, (want.min.z + want.max.z) / 2)
    .multiply(new THREE.Matrix4().makeScale(s.x, s.y, s.z))
    .multiply(new THREE.Matrix4().makeRotationY(turn ? Math.PI / 2 : 0))
    .multiply(new THREE.Matrix4().makeTranslation(-hc.x, -have.min.y, -hc.z));
  const parts: ModelPart[] = [];
  let k = 0;
  tpl.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const src = m.geometry;
    const g = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv', 'tangent']) {
      const a = src.getAttribute(name);
      if (a) g.setAttribute(name, floatAttr(a));
    }
    if (src.index) g.setIndex(src.index.clone());
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(fit, m.matrixWorld));
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 3).fill(1), 3));
    g.computeBoundingSphere();
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) parts.push({ geometry: g, material: weathered(mat, rule), key: `ph-${rule.model}-${k++}` });
  });
  return parts.length ? { parts, keep: NONE, instanced: false } : null;
}

function provider(p: Proto): Replacement | null {
  if (assets.variant === 'lo') return null;
  const rule = RULES.find((r) => r.match.test(p.id));
  if (!rule || (rule.highOnly && p.detail !== '1/1')) return null;
  const key = `${p.detail}|${p.id}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const tpl = assets.model(rule.model);
  if (!tpl) return null;
  const rep = build(p, rule, tpl);
  cache.set(key, rep);
  return rep;
}

let installed = false;
/** Register the downloaded furniture (before the baked atlas, so a model wins over its bake). */
export function installModels(): void {
  if (installed) return;
  installed = true;
  if (typeof location !== 'undefined' && /nobake|nomodels/.test(location.search)) return;
  addReplacementProvider(provider);
}

/** Ids of the manifest models this provider can use (tests). */
export const MODEL_RULES: readonly { model: string; match: RegExp }[] = RULES;
