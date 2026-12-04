/** The deep-sea suit panel: parts, wear, mods, the core and climbing in. */
import { h, button, clear } from './dom';
import { t, tr } from '../i18n';
import type { GameStateData, ItemStack } from '../state/GameState';
import { SUIT_SLOTS, SUIT_PART, SUIT_MODS, type SuitSlot } from '../data/suit';
import { cellCount, enterBlock, modBlock, partMax, repairCost, canRepair, sealed } from '../game/suit';
import { stat, derive } from '../game/stats';

export interface SuitUiHost {
  state: GameStateData;
  /** Repairs and mods need a settlement's tools. */
  workshop(): boolean;
  enter(): void;
  insertCore(): void;
  install(stack: ItemStack): void;
  remove(slot: SuitSlot): void;
  repair(slot: SuitSlot): void;
  mod(slot: SuitSlot, id: string): void;
  close(): void;
}

const costText = (c: Record<string, number | undefined>) =>
  Object.entries(c)
    .map(([k, v]) => `${tr(`components.${k}`)} ${v}`)
    .join(', ');

export class SuitUi {
  readonly el: HTMLElement;
  private body: HTMLElement;
  private open: SuitSlot | null = null;

  constructor(
    root: HTMLElement,
    private host: SuitUiHost,
  ) {
    this.body = h('div', { class: 'suit-body' });
    this.el = h('div', { class: 'screen dim', id: 'suit' }, h('div', { class: 'panel dialog suit-panel' }, this.body));
    root.appendChild(this.el);
    this.render();
  }

  render(): void {
    const s = this.host.state;
    const st = s.suit;
    clear(this.body);
    if (!st) return;
    const shop = this.host.workshop();
    const cells = cellCount(s);
    this.body.appendChild(h('h2', null, t('suit.ui.title')));
    this.body.appendChild(
      h(
        'div',
        { class: 'kv' },
        h('span', null, `${t('suit.ui.core', { n: Math.round(st.core) })} · ${t('suit.ui.cells', { n: cells })}`),
        button(t('suit.ui.insert'), () => this.act(() => this.host.insertCore()), { cls: 'small', disabled: cells <= 0 || st.core >= 100, id: 'suit-core' }),
      ),
    );
    const depth = Math.round(18 + stat(derive({ ...s, suit: { ...st, wearing: true } }), 'safeDepth'));
    this.body.appendChild(h('div', { class: `kv ${sealed(st) ? 'good' : 'bad'}` }, sealed(st) ? t('suit.ui.sealed', { d: depth }) : t('suit.ui.unsealed')));
    if (!shop) this.body.appendChild(h('small', { class: 'dim' }, t('suit.ui.needSettlement')));

    for (const slot of SUIT_SLOTS) {
      const p = st.parts[slot];
      const def = p && SUIT_PART.get(p.id);
      const row = h('div', { class: 'suit-slot', id: `suit-slot-${slot}` });
      row.appendChild(h('b', null, tr(`suit.slots.${slot}`)));
      const mid = h('div', null);
      if (p && def) {
        const frac = p.hp / partMax(p);
        mid.appendChild(h('div', null, tr(`items.${p.id}.name`), h('small', { class: 'dim' }, ` · ${t('suit.ui.hp', { hp: Math.ceil(p.hp), max: def.hp })}${p.mod ? ` · ${tr(`suit.mods.${p.mod}.name`)}` : ''}`)));
        const bar = h('div', { class: `hpbar ${frac < 0.3 ? 'low' : ''}` }, h('i', null));
        (bar.firstChild as HTMLElement).style.width = `${Math.round(frac * 100)}%`;
        mid.appendChild(bar);
      } else mid.appendChild(h('span', { class: 'dim' }, t('suit.ui.empty')));
      row.appendChild(mid);
      const acts = h('div', { class: 'acts' });
      if (p && def) {
        const cost = repairCost(s, slot);
        if (Object.keys(cost).length && shop) acts.appendChild(button(t('suit.ui.repairNeed', { c: costText(cost) }), () => this.act(() => this.host.repair(slot)), { cls: 'small', disabled: !canRepair(s, slot), id: `suit-repair-${slot}` }));
        if (shop) acts.appendChild(button(t('suit.ui.mod'), () => this.act(() => (this.open = this.open === slot ? null : slot)), { cls: `small ${this.open === slot ? 'active' : ''}`, id: `suit-mod-${slot}` }));
        acts.appendChild(button(t('suit.ui.remove'), () => this.act(() => this.host.remove(slot)), { cls: 'small', id: `suit-remove-${slot}` }));
      }
      for (const stack of s.inventory.filter((x) => SUIT_PART.get(x.id)?.slot === slot)) {
        const cond = stack.condition !== undefined ? ` (${Math.round(stack.condition * 100)}%)` : '';
        acts.appendChild(button(`${t('suit.ui.install')}: ${tr(`items.${stack.id}.name`)}${cond}`, () => this.act(() => this.host.install(stack)), { cls: 'small' }));
      }
      row.appendChild(acts);
      if (this.open === slot && p && shop) {
        const mods = h('div', { class: 'mods' });
        for (const m of SUIT_MODS.filter((x) => x.slots.includes(slot))) {
          const why = modBlock(s, slot, m.id);
          const extra = why === 'perk' ? t('suit.ui.needArmorer', { n: m.armorer ?? 0 }) : why === 'installed' ? '✓' : costText(m.cost);
          mods.appendChild(button(`${tr(`suit.mods.${m.id}.name`)} · ${extra}`, () => this.act(() => this.host.mod(slot, m.id)), { cls: 'small', disabled: !!why, id: `suit-fit-${slot}-${m.id}` }));
          mods.lastElementChild!.setAttribute('title', tr(`suit.mods.${m.id}.desc`));
        }
        row.appendChild(mods);
      }
      this.body.appendChild(row);
    }
    const block = enterBlock(s);
    this.body.appendChild(
      h(
        'div',
        { class: 'dialog-foot' },
        block ? h('small', { class: 'bad' }, t(block === 'torso' ? 'suit.ui.blockTorso' : 'suit.ui.blockCore')) : null,
        button(t('suit.ui.close'), () => this.host.close(), { cls: 'small', id: 'suit-close' }),
        button(t('suit.ui.enter'), () => this.host.enter(), { cls: 'primary', disabled: !!block, id: 'suit-enter' }),
      ),
    );
  }

  private act(f: () => void): void {
    f();
    this.render();
  }

  remove(): void {
    this.el.remove();
  }
}
