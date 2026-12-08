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
