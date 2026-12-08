import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { MOD } from '../src/data';
import { WEAPONS } from '../src/data/weapons';
import { buildWeapon, RECIPES, HOLD } from '../src/render/weapons';
import { PART_INFO } from '../src/render/weapons/partBounds';
import { PROXY } from '../src/render/weapons/bench';
import { triangles } from '../src/render/models/weapons';

/** Triangles and bounds of a build; without the part library each part is a box of its real size. */
function signature(o: THREE.Object3D): string {
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o);
  return `${triangles(o)}|${box.min.toArray().map((v) => v.toFixed(4))}|${box.max.toArray().map((v) => v.toFixed(4))}`;
}

/** Third-person triangles: procedural geometry plus the library's tp LOD of every part used. */
function tpTriangles(model: string, unique: string | null): number {
  const w = buildWeapon(model, [], { lod: 'tp', unique });
  let proc = 0;
  w.group.traverse((c) => {
    const m = c as THREE.Mesh;
    if (!m.isMesh || (m.material as THREE.Material).name === PROXY) return;
    proc += triangles(m);
  });
  return proc + w.parts.reduce((a, p) => a + PART_INFO[p]!.tris.tp, 0);
}

const base = WEAPONS.filter((w) => !w.base);

/**
 * Surface voxels (h metres) of every mesh, labelled by connected component
 * (26-neighbourhood). Triangles are sampled densely enough that a connected
 * surface stays one component, so a part that floats free gets its own label.
 */
const VOX = 1024;
const vkey = (x: number, y: number, z: number) => ((x + VOX / 2) * VOX + (y + VOX / 2)) * VOX + (z + VOX / 2);
function components(o: THREE.Object3D, h: number): Map<number, number> {
  o.updateMatrixWorld(true);
  const cells = new Set<number>();
  const a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3(),
    p = new THREE.Vector3();
  o.traverse((n) => {
    const m = n as THREE.Mesh;
    if (!m.isMesh) return;
    const pos = m.geometry.getAttribute('position');
    const idx = m.geometry.getIndex();
    const count = idx ? idx.count : pos.count;
    const at = (i: number, v: THREE.Vector3) => v.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(m.matrixWorld);
    for (let t = 0; t < count; t += 3) {
      at(t, a);
      at(t + 1, b);
      at(t + 2, c);
      const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (h * 0.7)));
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= n - i; j++) {
          const u = i / n,
            v = j / n;
          p.set(0, 0, 0).addScaledVector(a, 1 - u - v).addScaledVector(b, u).addScaledVector(c, v);
          cells.add(vkey(Math.floor(p.x / h), Math.floor(p.y / h), Math.floor(p.z / h)));
        }
    }
  });
  const label = new Map<number, number>();
  let next = 0;
  for (const start of cells) {
    if (label.has(start)) continue;
    const id = next++;
    const stack = [start];
    label.set(start, id);
    while (stack.length) {
      const k = stack.pop()!;
      for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++)
          for (let dz = -1; dz <= 1; dz++) {
            const q = k + (dx * VOX + dy) * VOX + dz;
            if (cells.has(q) && !label.has(q)) {
              label.set(q, id);
              stack.push(q);
            }
          }
    }
  }
  return label;
}

/** Component labels of the voxels whose centres lie inside a box. */
function labelsIn(label: Map<number, number>, box: THREE.Box3, h: number): Set<number> {
  const out = new Set<number>();
  const lo = box.min.clone().divideScalar(h).floor(),
    hi = box.max.clone().divideScalar(h).floor();
  for (let x = lo.x; x <= hi.x; x++)
    for (let y = lo.y; y <= hi.y; y++)
      for (let z = lo.z; z <= hi.z; z++) {
        const id = label.get(vkey(x, y, z));
        if (id !== undefined) out.add(id);
      }
  return out;
}

const STOCK_VISUALS = new Set(['braceStock', 'paddedStock', 'fullStock', 'recoilStock']);
const STOCK_PARTS = new Set(['ar_butt', 'sg_stock']);

describe('kitbashed weapons', () => {
  it('has a recipe and a hold for every weapon model', () => {
    for (const w of WEAPONS) {
      expect(RECIPES[w.model], w.id).toBeTruthy();
      expect(HOLD[w.model], w.id).toBeTruthy();
    }
  });

  it('builds every weapon from library parts (firearms) with a muzzle in front of the grip', () => {
    for (const w of base) {
      const vm = buildWeapon(w.model, [], { lod: 'fp', hands: false });
      if (w.class !== 'melee' && w.model !== 'plasma_pistol') expect(vm.parts.length, w.id).toBeGreaterThan(0);
      if (w.class !== 'melee') expect(vm.muzzle.position.z, w.id).toBeLessThan(-0.15);
      for (const p of vm.parts) expect(PART_INFO[p], p).toBeTruthy();
    }
  });

  it('gives every weapon mod a visual the assembler handles, and it changes the weapon', () => {
    for (const m of MOD.values()) {
      if (m.kind !== 'weapon') continue;
      expect(m.visual, m.id).toBeTruthy();
      for (const id of m.fits) {
        const w = base.find((x) => x.id === id)!;
        expect(w, `${m.id} fits ${id}`).toBeTruthy();
        const plain = buildWeapon(w.model, [], { lod: 'fp', hands: false });
        const modded = buildWeapon(w.model, [m.visual!], { lod: 'fp', hands: false });
        expect(modded.handled.has(m.visual!), `${m.id} on ${w.model}`).toBe(true);
        expect(signature(modded.group), `${m.id} on ${w.model}`).not.toBe(signature(plain.group));
      }
    }
  });

  it('attaches every stock to the gun (no floating butt pads)', () => {
    const h = 0.003;
    for (const w of base) {
      const stockMods = [...MOD.values()].filter((m) => m.kind === 'weapon' && m.fits.includes(w.id) && STOCK_VISUALS.has(m.visual ?? ''));
      for (const visuals of [[], ...stockMods.map((m) => [m.visual!]), ...stockMods.map((m) => [m.visual!, 'sawnBarrel'])]) {
        const vm = buildWeapon(w.model, visuals, { lod: 'fp', hands: false });
        const stocks = vm.placed.filter((p) => STOCK_PARTS.has(p.id));
        if (!stocks.length) continue;
        const main = vm.placed.find((p) => !STOCK_PARTS.has(p.id))!;
        expect(main, w.model).toBeTruthy();
        const c = components(vm.group, h);
        const body = labelsIn(c, main.box, h);
        for (const st of stocks) {
          const linked = [...labelsIn(c, st.box, h)].some((id) => body.has(id));
          expect(linked, `${st.id} on ${w.model} [${visuals.join(',')}] is not connected to ${main.id}`).toBe(true);
        }
      }
    }
  }, 60_000);

  it('makes the unique weapons look different from their base', () => {
    for (const u of WEAPONS.filter((w) => w.base)) {
      const plain = buildWeapon(u.model, [], { lod: 'fp', hands: false });
      const named = buildWeapon(u.model, [], { lod: 'fp', hands: false, unique: u.id });
      expect(signature(named.group), u.id).not.toBe(signature(plain.group));
    }
  });

  it('keeps third-person / ground models within budget', () => {
    for (const w of WEAPONS) {
      const n = tpTriangles(w.model, w.base ? w.id : null);
      expect(n, w.id).toBeLessThanOrEqual(1500);
      expect(n, w.id).toBeGreaterThan(60);
    }
  });

  it('keeps first-person models within the High budget', () => {
    for (const w of base) {
      const vm = buildWeapon(w.model, [], { lod: 'fp' });
      let proc = 0;
      vm.group.traverse((c) => {
        const m = c as THREE.Mesh;
        if (m.isMesh && (m.material as THREE.Material).name !== PROXY) proc += triangles(m);
      });
      const n = proc + vm.parts.reduce((a, p) => a + PART_INFO[p]!.tris.hi, 0);
      expect(n, w.id).toBeLessThanOrEqual(25000);
    }
  });
});
