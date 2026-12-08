/**
 * Runtime side of the asset pipeline (scripts/assets/*): loads entries from
 * public/assets/index.json group by group – "core" behind the first loading
 * screen, zone groups as the player approaches a zone.
 *
 * Variants: "lo" (Low / mobile, ≤ 1024 px textures) and "hi" (Medium/High,
 * ≤ 2048 px). Textures are KTX2 (Basis), meshes glTF with Meshopt.
 *
 * Everything is optional: if the index cannot be fetched (tests, offline
 * first start) every getter returns null and the game keeps its procedural
 * fallbacks. Consumers listen with `onLoaded` to upgrade when a group lands.
 */
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export type Variant = 'hi' | 'lo';

interface Entry {
  group: string;
  files: Record<Variant, unknown>;
  bytes: Record<Variant, number>;
}
interface MaterialEntry extends Entry {
  files: Record<Variant, { color: string; normal?: string; orm: string }>;
  metal: boolean;
  tile: number;
}
interface FileEntry extends Entry {
  files: Record<Variant, string>;
}
export interface AssetIndex {
  materials?: Record<string, MaterialEntry>;
  hdris?: Record<string, FileEntry>;
  /** Downloaded models; an entry without a `lo` file is not loaded on Low (manifest `variants: ["hi"]`). */
  models?: Record<string, FileEntry & { tris: Record<Variant, number>; size: [number, number, number] }>;
  /** Weapon part libraries per LOD (scripts/assets/weapons.mjs); `alias` entries reuse another LOD's file. */
  weapons?: Record<string, FileEntry & { alias?: string; tris?: Record<Variant, number> }>;
  /** Baked prop/item atlas pages (scripts/assets/bake.mjs): one mesh library and one texture set per page. */
  baked?: Record<string, BakedEntry>;
  groups?: Record<string, Record<Variant, number>>;
  [section: string]: unknown;
}

export interface BakedEntry extends Entry {
  /** A page: mesh + colour / normal / ORM. The `detail` entry: photo-detail atlas (desktop variant only). */
  files: Record<Variant, { mesh: string; color: string; normal: string; orm: string } | { detail: string; detailNormal: string } | undefined>;
  /** Prototype ids on the page per variant. */
  protos?: Record<Variant, string[]>;
  /** Prototypes common enough to be drawn with region-wide instancing. */
  inst?: string[];
  /** Detail atlas cells (4 × 2): set id and metres per repeat. */
  sets?: { id: string; tile: number }[];
}

/** Photo-detail atlas shared by the baked pages (render/baked.ts). */
export interface BakedDetail {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  tiles: number[];
}

/** A baked atlas page: mesh library (node extras.ranges: id → [firstVertex, vertexCount, firstIndex, indexCount]) and its textures. */
export interface BakedPage {
  mesh: THREE.Mesh;
  ranges: Record<string, [number, number, number, number]>;
  /** Photo-detail slot per vertex, run-length coded: [firstVertex, slot, …] (slot -1: none). */
  slots: number[];
  map: THREE.Texture;
  normalMap: THREE.Texture;
  orm: THREE.Texture;
  inst: ReadonlySet<string>;
}

/** A tiling PBR texture set (glTF ORM layout: R = AO, G = roughness, B = metalness). */
export interface PbrSet {
  map: THREE.Texture;
  normalMap: THREE.Texture | null;
  orm: THREE.Texture;
  metal: boolean;
  /** Metres covered by one repeat of the texture. */
  tile: number;
}

type Listener = (group: string) => void;

const BASE = (import.meta.env?.BASE_URL as string | undefined) ?? '/';

export class Assets {
  index: AssetIndex | null = null;
  variant: Variant = 'hi';
  private ktx2: KTX2Loader | null = null;
  private gltf: GLTFLoader | null = null;
  private hdr = new HDRLoader();
  private loading = new Map<string, Promise<void>>();
  private loaded = new Set<string>();
  private materials = new Map<string, PbrSet>();
  private models = new Map<string, THREE.Group>();
  private hdris = new Map<string, THREE.DataTexture>();
  private bakedPages = new Map<string, BakedPage>();
  private bakedDetailSet: BakedDetail | null = null;
  private listeners = new Set<Listener>();
  private indexPromise: Promise<AssetIndex | null> | null = null;

  /** Call once with the renderer (needed to pick a GPU texture format). */
  init(gl: THREE.WebGLRenderer, variant: Variant): void {
    this.variant = variant;
    if (this.ktx2) return;
    // The Basis transcoder is bundled by three.js itself (resolved via import.meta.url).
    this.ktx2 = new KTX2Loader().detectSupport(gl);
    this.gltf = new GLTFLoader().setKTX2Loader(this.ktx2).setMeshoptDecoder(MeshoptDecoder);
  }

  get enabled(): boolean {
    return this.ktx2 !== null;
  }

  /** Bytes a group costs in the current variant (0 if unknown). */
  groupBytes(group: string): number {
    return this.index?.groups?.[group]?.[this.variant] ?? 0;
  }

  onLoaded(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  isLoaded(group: string): boolean {
    return this.loaded.has(group);
  }

  private async fetchIndex(): Promise<AssetIndex | null> {
    this.indexPromise ??= fetch(`${BASE}assets/index.json`)
      .then((r) => (r.ok ? (r.json() as Promise<AssetIndex>) : null))
      .catch(() => null)
      .then((ix) => (this.index = ix));
    return this.indexPromise;
  }

  /**
   * Load every entry of a group. Resolves when done (failed entries are
   * logged and skipped); `progress` gets 0..1 by bytes.
   */
  loadGroup(group: string, progress?: (f: number) => void): Promise<void> {
    if (!this.enabled) return Promise.resolve();
    let p = this.loading.get(group);
    if (p) return p;
    p = this.doLoad(group, progress);
    this.loading.set(group, p);
    return p;
  }

  private async doLoad(group: string, progress?: (f: number) => void): Promise<void> {
    const ix = await this.fetchIndex();
    if (!ix) return;
    const v = this.variant;
    const jobs: { bytes: number; run: () => Promise<void> }[] = [];
    for (const [id, e] of Object.entries(ix.materials ?? {}))
      if (e.group === group && !this.materials.has(id)) jobs.push({ bytes: e.bytes[v], run: () => this.loadMaterial(id, e) });
    for (const [id, e] of Object.entries(ix.hdris ?? {}))
      if (e.group === group && !this.hdris.has(id)) jobs.push({ bytes: e.bytes[v], run: () => this.loadHdri(id, e) });
    for (const [id, e] of Object.entries(ix.models ?? {}))
      if (e.group === group && !this.models.has(id) && e.files[v]) jobs.push({ bytes: e.bytes[v], run: () => this.loadModel(id, e.files[v]) });
    for (const [id, e] of Object.entries(ix.weapons ?? {}))
      if (e.group === group && !e.alias && !this.models.has(`weapons:${id}`)) jobs.push({ bytes: e.bytes[v], run: () => this.loadModel(`weapons:${id}`, e.files[v]) });
    for (const [id, e] of Object.entries(ix.baked ?? {}))
      if (e.group === group && !this.bakedPages.has(id) && e.files[v]) jobs.push({ bytes: e.bytes[v], run: () => (e.sets ? this.loadBakedDetail(e) : this.loadBaked(id, e)) });
    const total = jobs.reduce((a, j) => a + j.bytes, 0) || 1;
    let done = 0;
    progress?.(0);
    // A few at a time: enough to fill the connection, few enough to keep the transcoder workers busy in order.
    const queue = [...jobs];
    const worker = async () => {
      for (let j = queue.shift(); j; j = queue.shift()) {
        try {
          await j.run();
        } catch (err) {
          console.warn('[assets]', (err as Error).message);
        }
        done += j.bytes;
        progress?.(done / total);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    this.loaded.add(group);
    for (const fn of this.listeners) fn(group);
  }

  private async tex(path: string, srgb: boolean): Promise<THREE.Texture> {
    const t = await this.ktx2!.loadAsync(`${BASE}assets/${path}`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = this.variant === 'hi' ? 8 : 2;
    return t;
  }

  private async loadMaterial(id: string, e: MaterialEntry): Promise<void> {
    const f = e.files[this.variant];
    const [map, normalMap, orm] = await Promise.all([this.tex(f.color, true), f.normal ? this.tex(f.normal, false) : Promise.resolve(null), this.tex(f.orm, false)]);
    this.materials.set(id, { map, normalMap, orm, metal: e.metal, tile: e.tile });
  }

  private async loadHdri(id: string, e: FileEntry): Promise<void> {
    const t = await this.hdr.loadAsync(`${BASE}assets/${e.files[this.variant]}`);
    t.mapping = THREE.EquirectangularReflectionMapping;
    this.hdris.set(id, t);
  }

  private async loadModel(id: string, file: string): Promise<void> {
    const g: GLTF = await this.gltf!.loadAsync(`${BASE}assets/${file}`);
    this.models.set(id, g.scene);
  }

  private async loadBakedDetail(e: BakedEntry): Promise<void> {
    const f = e.files[this.variant] as { detail: string; detailNormal: string };
    const [map, normalMap] = await Promise.all([this.tex(f.detail, false), this.tex(f.detailNormal, false)]);
    for (const t of [map, normalMap]) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    this.bakedDetailSet = { map, normalMap, tiles: e.sets!.map((s) => s.tile) };
  }

  /** The photo-detail atlas for baked pages, or null (Low, or not loaded). */
  bakedDetail(): BakedDetail | null {
    return this.bakedDetailSet;
  }

  private async loadBaked(id: string, e: BakedEntry): Promise<void> {
    const f = e.files[this.variant] as { mesh: string; color: string; normal: string; orm: string };
    const [g, map, normalMap, orm] = await Promise.all([this.gltf!.loadAsync(`${BASE}assets/${f.mesh}`), this.tex(f.color, true), this.tex(f.normal, false), this.tex(f.orm, false)]);
    let mesh: THREE.Mesh | null = null;
    g.scene.traverse((o) => {
      if (!mesh && (o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh;
    });
    if (!mesh) throw new Error(`baked ${id}: no mesh`);
    const m = mesh as THREE.Mesh;
    m.updateWorldMatrix(true, false);
    for (const t of [map, normalMap, orm]) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    const extras = (m.userData.ranges ? m.userData : (m.parent?.userData ?? {})) as { ranges?: BakedPage['ranges']; slots?: number[] };
    this.bakedPages.set(id, { mesh: m, ranges: extras.ranges ?? {}, slots: extras.slots ?? [], map, normalMap, orm, inst: new Set(e.inst ?? []) });
  }

  /** Baked atlas pages loaded so far (id → page). */
  bakedLoaded(): ReadonlyMap<string, BakedPage> {
    return this.bakedPages;
  }

  /** Tiling PBR set, or null until its group has loaded. */
  material(id: string): PbrSet | null {
    return this.materials.get(id) ?? null;
  }

  /** Model template (share its geometry/materials; do not mutate), or null. */
  model(id: string): THREE.Group | null {
    return this.models.get(id) ?? null;
  }

  /**
   * Weapon part library for a LOD ('fp' first person, 'tp' third person,
   * 'ground' loot): one node per part, named by part id. Shared template –
   * clone geometry before changing it. Null until the group has loaded.
   */
  weaponParts(lod: string): THREE.Group | null {
    const alias = this.index?.weapons?.[lod]?.alias;
    return this.models.get(`weapons:${alias ?? lod}`) ?? null;
  }

  hdri(id: string): THREE.DataTexture | null {
    return this.hdris.get(id) ?? null;
  }

  /** Ids of a section (e.g. 'models') that belong to a group. */
  idsIn(section: string, group?: string): string[] {
    const s = this.index?.[section] as Record<string, Entry> | undefined;
    return s ? Object.keys(s).filter((id) => !group || s[id]!.group === group) : [];
  }
}

/** The one shared instance. */
export const assets = new Assets();
