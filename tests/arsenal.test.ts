import { describe, it, expect } from 'vitest';
import { WEAPON, ITEM, MOD, LEGENDARIES, RECIPES, validateContent } from '../src/data';
import { WEAPONS } from '../src/data/weapons';
import { VIEWMODELS } from '../src/render/models/weapons';
import { tr } from '../src/i18n';
import { effectiveWeapon } from '../src/game/stats';
import { modsFor } from '../src/game/crafting';

describe('arsenal', () => {
  it('has at least 16 base weapon types plus unique named ones', () => {
    const base = WEAPONS.filter((w) => !w.base);
    expect(base.length).toBeGreaterThanOrEqual(16);
    expect(base.filter((w) => w.class === 'melee').length).toBeGreaterThanOrEqual(5);
    expect(WEAPONS.filter((w) => w.base).length).toBeGreaterThanOrEqual(6);
    for (const t of ['electric', 'energy', 'ballistic']) expect(base.some((w) => w.damageType === t), t).toBe(true);
    expect(base.some((w) => w.mode === 'beam')).toBe(true);
    expect(base.some((w) => w.explosive)).toBe(true);
    expect(validateContent()).toEqual([]);
  });

  it('every weapon has a model, texts and a way to be fired', () => {
    for (const w of WEAPONS) {
      expect(VIEWMODELS[w.model], w.id).toBeTruthy();
      expect(tr(`items.${w.item}.name`), w.id).not.toBe(`items.${w.item}.name`);
      expect(tr(`items.${w.item}.desc`), w.id).not.toBe(`items.${w.item}.desc`);
      if (w.ammo) expect(tr(`items.${w.ammo}.name`)).not.toBe(`items.${w.ammo}.name`);
      if (w.legendary) expect(tr(`legendary.${w.legendary}.name`)).not.toBe(`legendary.${w.legendary}.name`);
    }
    for (const l of LEGENDARIES) expect(tr(`legendary.${l.id}.desc`), l.id).not.toBe(`legendary.${l.id}.desc`);
  });

  it('every ammo type can be crafted or bought, and every base gun takes mods', () => {
    const crafted = new Set(RECIPES.map((r) => r.out));
    for (const w of WEAPONS) if (w.ammo) expect(crafted.has(w.ammo), w.ammo).toBe(true);
    for (const w of WEAPONS.filter((x) => !x.base && x.slots?.length)) {
      const st = { id: w.item, count: 1 };
      const any = w.slots!.some((slot) => modsFor(st, slot).length > 0);
      expect(any, w.id).toBe(true);
    }
    for (const m of MOD.values()) expect(tr(`mods.${m.id}.name`), m.id).not.toBe(`mods.${m.id}.name`);
  });

  it('unique weapons share their base weapon mods', () => {
    const st = { id: 'w_u_sista_ordet', count: 1 };
    expect(modsFor(st, 'sight').map((m) => m.id)).toContain('g_sight_scope');
    expect(ITEM.get('w_u_sista_ordet')!.weapon).toBe('u_sista_ordet');
  });

  it('magazine multipliers always add at least one round', () => {
    const w = WEAPON.get('shotgun')!;
    const hr = WEAPON.get('hunting_rifle')!;
    expect(effectiveWeapon(hr, { magazine: 'g_mag_large' }).magazine).toBe(8);
    expect(effectiveWeapon(w, {}).magazine).toBe(2);
    expect(effectiveWeapon(WEAPON.get('nail_gun')!, { magazine: 'g_mag_quick' }).magazine).toBe(50);
  });
});
