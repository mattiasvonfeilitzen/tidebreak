/**
 * Prototype instancing of furniture, containers and loose items (D132–D133):
 * ids and placement never depend on the quality level, and a prototype's
 * geometry never depends on where its instance stands (it is recorded once).
 */
import { afterAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ChunkManager, CHUNK } from '../src/world/ChunkManager';
import type { ChunkCtx } from '../src/world/ChunkCtx';
import { GeoBuilder } from '../src/render/GeoBuilder';
import { clearProtos, protosAtDetail } from '../src/render/protos';
import { buildBatches, mergePieces } from '../src/render/instancing';
import { buildInterior } from '../src/world/interior';
import { INTERIORS } from '../src/data';

const SPOTS: [number, number][] = [
  [-60, 120],
  [300, -200],
  [780, -420],
  [-720, -330],
];
const chunksAround = (r = 1) => SPOTS.flatMap(([x, z]) => {
  const out: [number, number][] = [];
  for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) out.push([Math.floor(x / CHUNK) + dx, Math.floor(z / CHUNK) + dz]);
  return out;
});

const manager = () => new ChunkManager({} as never, {} as never, false);
const gen = (cm: ChunkManager, cx: number, cz: number): ChunkCtx => (cm as unknown as { generate(cx: number, cz: number): ChunkCtx }).generate(cx, cz);

function setDetail(q: 'low' | 'high'): void {
  GeoBuilder.detail = q === 'high';
  GeoBuilder.segScale = q === 'high' ? 1 : 0.5;
}

function hashGeo(parts: ReadonlyMap<string, THREE.BufferGeometry>): string {
  let h = 2166136261;
  for (const [k, g] of [...parts].sort(([a], [b]) => a.localeCompare(b))) {
    for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619);
    for (const name of ['position', 'color']) {
      const a = g.getAttribute(name).array as Float32Array;
      for (let i = 0; i < a.length; i++) h = Math.imul(h ^ Math.round(a[i]! * 1000), 16777619);
    }
  }
  return (h >>> 0).toString(16);
}

afterAll(() => {
  setDetail('high');
  clearProtos();
});

describe('prototype instancing', () => {
  it('ids, containers and colliders are identical on Low and High', () => {
    const snap = (q: 'low' | 'high') => {
      setDetail(q);
      const cm = manager();
      const pick: string[] = [],
        cont: string[] = [],
        pieces: string[] = [];
      let cols = 0;
      for (const [cx, cz] of chunksAround()) {
        const ctx = gen(cm, cx, cz);
        pick.push(...ctx.pickups.map((p) => `${p.id}=${p.item}`));
        cont.push(...ctx.containers.map((c) => `${c.id}=${c.kind}`));
        pieces.push(...ctx.pieces.map((p) => `${p.proto.id}@${p.x.toFixed(2)},${p.z.toFixed(2)}`));
        cols += ctx.colliders.length;
      }
      for (const [k, d] of INTERIORS.entries()) {
        const lay = buildInterior(d, k);
        pick.push(...lay.ctx.pickups.map((p) => p.id));
        cont.push(...lay.ctx.containers.map((c) => c.id));
        pieces.push(...lay.ctx.pieces.map((p) => p.proto.id));
      }
      return { pick, cont, pieces, cols };
    };
    const lo = snap('low');
    const hi = snap('high');
    expect(lo.pick.length).toBeGreaterThan(100);
    expect(lo.pieces.length).toBeGreaterThan(200);
    expect(lo.pick).toEqual(hi.pick);
    expect(lo.cont).toEqual(hi.cont);
    // Pieces drawn only on High/Medium (chairs, litter …) may be missing on Low; everything on Low is also on High.
    const his = new Set(hi.pieces);
    expect(lo.pieces.filter((p) => !his.has(p))).toEqual([]);
    // (Colliders of High-only decoration – chairs, carts – exist only where it is drawn.)
    expect(lo.cols).toBeLessThanOrEqual(hi.cols);
  });

  it('a prototype looks the same wherever it was first recorded', () => {
    for (const q of ['high', 'low'] as const) {
      setDetail(q);
      const run = (order: [number, number][]) => {
        clearProtos();
        const cm = manager();
        for (const [cx, cz] of order) gen(cm, cx, cz);
        INTERIORS.slice(0, 12).forEach((d, k) => buildInterior(d, k));
        return new Map(protosAtDetail().map((p) => [p.id, hashGeo(p.parts())]));
      };
      const order = chunksAround();
      const a = run(order);
      const b = run([...order].reverse());
      const bad = [...a].filter(([id, h]) => b.has(id) && b.get(id) !== h).map(([id]) => id);
      expect(bad, q).toEqual([]);
      expect(a.size, q).toBeGreaterThan(50);
    }
  });

  it('batches a chunk into few draw calls and keeps instance geometry exact', () => {
    setDetail('high');
    clearProtos();
    const cm = manager();
    const ctx = gen(cm, Math.floor(-60 / CHUNK), Math.floor(120 / CHUNK));
    const meshes = buildBatches(ctx.pieces, { material: () => new THREE.MeshBasicMaterial(), castShadow: () => false, receiveShadow: false });
    expect(meshes.length).toBeLessThanOrEqual(12);
    // Same triangle count as copying every instance one by one.
    const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;
    const want = ctx.pieces.reduce((a, p) => a + [...p.proto.parts().values()].reduce((s, g) => s + tris(g), 0), 0);
    expect(meshes.reduce((a, m) => a + tris(m.geometry), 0)).toBe(want);
    const one = mergePieces([{ geo: new THREE.BoxGeometry(1, 1, 1), m: new THREE.Matrix4().makeTranslation(5, 0, 0), tint: 0.5 }]);
    expect(one.getAttribute('position').getX(0)).toBeCloseTo(5.5);
    expect(one.getAttribute('color').getX(0)).toBeCloseTo(0.5);
  });
});
