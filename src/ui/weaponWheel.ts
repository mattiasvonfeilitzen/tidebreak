/**
 * Weapon wheel (Z, gamepad button 14, or a long press on the touch weapon
 * button): every weapon you carry in a ring, plus bare hands in the middle.
 * Pick with the mouse or a tap, or with the arrow keys and Enter. The world
 * stands still while it is open.
 */
import { h } from './dom';
import { t } from '../i18n';
import { ITEM, WEAPON } from '../data';
import type { GameStateData } from '../state/GameState';
import { count } from '../game/inventory';
import { stackName } from './Pip';

export interface WheelHost {
  state: GameStateData;
  equip(itemId: string | null): void;
  close(): void;
}

/** Weapons carried, one entry per item id (the first stack names it), at most 12. */
export function wheelWeapons(s: GameStateData): string[] {
  const out: string[] = [];
  for (const st of s.inventory) if (ITEM.get(st.id)?.weapon && !out.includes(st.id)) out.push(st.id);
  return out.slice(0, 12);
}

export class WeaponWheel {
  readonly el: HTMLElement;
  private ids: (string | null)[];
  private sel: number;
  private slots: HTMLElement[] = [];

  constructor(
    root: HTMLElement,
    private host: WheelHost,
  ) {
    const s = host.state;
    this.ids = [null, ...wheelWeapons(s)];
    this.sel = Math.max(0, this.ids.indexOf(s.equipped.weapon ?? null));
    const ring = h('div', { class: 'wheel-ring' });
    const n = this.ids.length - 1;
    this.ids.forEach((id, i) => {
      const stack = id ? s.inventory.find((x) => x.id === id) : undefined;
      const w = id ? WEAPON.get(ITEM.get(id)?.weapon ?? '') : undefined;
      const ammo = w?.ammo ? `${count(s.inventory, w.ammo)}` : '';
      const label = stack ? stackName(stack) : t('hud.unarmed');
      const a = (i - 1) / Math.max(1, n);
      const pos = i === 0 ? 'left: 50%; top: 50%;' : `left: ${50 + Math.sin(a * Math.PI * 2) * 38}%; top: ${50 - Math.cos(a * Math.PI * 2) * 38}%;`;
      const el = h(
        'button',
        { class: `wheel-slot ${i === 0 ? 'center' : ''} ${(s.equipped.weapon ?? null) === id ? 'equipped' : ''}`, style: pos, id: `wheel-${id ?? 'none'}` },
        h('span', { class: 'wheel-ic' }, (id && ITEM.get(id)?.icon) || (id ? '·' : '○')),
        h('span', { class: 'wheel-nm' }, label),
        ammo ? h('small', { class: 'wheel-ammo' }, ammo) : null,
      );
      el.addEventListener('click', () => this.pick(i));
      el.addEventListener('pointerenter', () => this.highlight(i));
      this.slots.push(el);
      ring.appendChild(el);
    });
    this.el = h('div', { class: 'screen wheel-screen', id: 'weapon-wheel' }, ring, h('div', { class: 'wheel-hint' }, t('hud.wheelHint')));
    this.el.addEventListener('click', (e) => {
      if (e.target === this.el) host.close();
    });
    root.appendChild(this.el);
    this.highlight(this.sel);
  }

  private highlight(i: number): void {
    this.sel = i;
    this.slots.forEach((el, k) => el.classList.toggle('sel', k === i));
  }

  /** Arrow keys / d-pad: step around the ring. */
  step(d: number): void {
    const n = this.ids.length;
    this.highlight((this.sel + d + n) % n);
  }

  accept(): void {
    this.pick(this.sel);
  }

  private pick(i: number): void {
    this.host.equip(this.ids[i] ?? null);
    this.host.close();
  }

  remove(): void {
    this.el.remove();
  }
}
