/**
 * Bake input (loaded by scripts/assets/bake.mjs through Vite's SSR loader, so
 * the game's own TypeScript builds the models): every prototype the world
 * generator places – furniture, container models, loose items – at a given
 * detail level, with how often it occurs.
 */
import type * as THREE from 'three';
import { GeoBuilder } from '../../src/render/GeoBuilder';
import { clearProtos, protosAtDetail } from '../../src/render/protos';
import { ChunkManager, CHUNK } from '../../src/world/ChunkManager';
import { ChunkCtx } from '../../src/world/ChunkCtx';
import { buildInterior } from '../../src/world/interior';
import { INTERIORS, ITEM, ITEMS_LIST } from '../../src/data';
import { ZONES } from '../../src/data/zones';
import { clearItemCache, itemParts } from '../../src/render/models/items';

export interface PartData {
  key: string;
  position: Float32Array;
  normal: Float32Array;
  color: Float32Array;
  index: Uint32Array;
}
export interface ProtoData {
  id: string;
  parts: PartData[];
}

function setDetail(q: 'high' | 'low'): void {
  GeoBuilder.detail = q === 'high';
  GeoBuilder.segScale = q === 'high' ? 1 : 0.5;
}

function data(parts: ReadonlyMap<string, THREE.BufferGeometry>): PartData[] {
  const out: PartData[] = [];
  for (const [key, g] of parts) {
    const pos = g.getAttribute('position');
    if (!pos.count) continue;
    const idx = g.index ? Uint32Array.from(g.index.array as ArrayLike<number>) : Uint32Array.from({ length: pos.count }, (_, i) => i);
    const col = g.getAttribute('color');
    out.push({
      key,
      position: Float32Array.from(pos.array as ArrayLike<number>),
      normal: Float32Array.from(g.getAttribute('normal').array as ArrayLike<number>),
      color: col ? Float32Array.from(col.array as ArrayLike<number>) : new Float32Array(pos.count * 3).fill(1),
      index: idx,
    });
  }
  return out;
}

/** Chunks that touch a zone. */
function worldChunks(): [number, number][] {
  const out = new Set<string>();
  for (const z of ZONES) {
    const r = z.radius + CHUNK;
    for (let x = z.center[0] - r; x <= z.center[0] + r; x += CHUNK)
      for (let y = z.center[1] - r; y <= z.center[1] + r; y += CHUNK) if (Math.hypot(x - z.center[0], y - z.center[1]) <= r) out.add(`${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK)}`);
  }
  return [...out].map((k) => k.split(',').map(Number) as [number, number]);
}

/**
 * Generate the whole world at a detail level; returns every piece prototype
 * with its instance count (outdoors per chunk, interiors and rafts included)
 * and the number of chunks scanned.
 */
export function collectPieces(q: 'high' | 'low'): { protos: (ProtoData & { count: number })[]; chunks: number; items: Record<string, number> } {
  setDetail(q);
  clearProtos();
  const counts = new Map<string, number>();
  const items: Record<string, number> = {};
  const cm = new ChunkManager({} as never, {} as never, false);
  const gen = (cx: number, cz: number) => (cm as unknown as { generate(a: number, b: number): ChunkCtx }).generate(cx, cz);
  const take = (ctx: ChunkCtx) => {
    for (const p of ctx.pieces) counts.set(p.proto.id, (counts.get(p.proto.id) ?? 0) + 1);
    for (const p of ctx.pickups) items[p.item] = (items[p.item] ?? 0) + 1;
  };
  const chunks = worldChunks();
  const floaters = new Set<string>();
  for (const [cx, cz] of chunks) {
    const ctx = gen(cx, cz);
    take(ctx);
    for (const f of ctx.floaters) {
      if (floaters.has(f.id)) continue;
      floaters.add(f.id);
      const fc = new ChunkCtx();
      f.build(fc);
      take(fc);
    }
  }
  INTERIORS.forEach((d, k) => take(buildInterior(d, k).ctx));
  const protos = protosAtDetail()
    .filter((p) => counts.has(p.id))
    .map((p) => ({ id: p.id, count: counts.get(p.id)!, parts: data(p.parts()) }));
  return { protos, chunks: chunks.length, items };
}

/** Loose item ids to bake (weapons are left to the weapon models' own ground LOD). */
export function itemIds(): string[] {
  return ITEMS_LIST.filter((d) => d.category !== 'weapon' && !d.id.startsWith('w_')).map((d) => d.id);
}

export function collectItem(id: string, q: 'high' | 'low'): ProtoData {
  setDetail(q);
  return { id: `item:${id}`, parts: data(itemParts(id)) };
}

export function resetItems(): void {
  clearItemCache();
}

export const hasItem = (id: string): boolean => ITEM.has(id);
