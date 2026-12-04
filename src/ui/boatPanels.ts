/**
 * Skärvan panels: the shared cargo hold (two-column transfer) and the
 * shipyard (upgrade tracks + hull repair).
 */
import { h, button, clear } from './dom';
import { t, tr } from '../i18n';
import { ITEM } from '../data';
import { BOAT_TRACKS } from '../data/boat';
import { BOAT_UPGRADES, type GameStateData, type ItemStack } from '../state/GameState';
import { weight } from '../game/inventory';
import { cargoCapacity, repairCost, sharedComponents, upgradeStatus } from '../game/boatLogic';
import { stackName } from './Pip';

function row(st: ItemStack, onClick: () => void, id: string): HTMLElement {
  const d = ITEM.get(st.id);
  const r = h(
    'div',
    { class: `inv-row${st.eq ? ' dim' : ''}`, id },
    h('span', { class: 'ic' }, d?.icon ?? '·'),
    h('span', { class: 'nm' }, `${stackName(st)}${st.count > 1 ? ` (${st.count})` : ''}${st.eq ? ' ◆' : ''}`),
    h('span', { class: 'wt' }, ((d?.weight ?? 0) * st.count).toFixed(1)),
  );
  r.addEventListener('click', onClick);
  return r;
}

/** Two-column transfer with someone other than the hold (a companion's pack). */
export interface StorageConfig {
  title: string;
  sub: string;
  otherLabel: string;
  other: () => ItemStack[];
  cap: () => string;
  empty: string;
}

export class StorageUi {
  readonly el: HTMLElement;
  private mine: HTMLElement;
  private hold: HTMLElement;
  private cap: HTMLElement;

  constructor(
    root: HTMLElement,
    private s: GameStateData,
    private onMove: (dir: 'store' | 'take', index: number) => void,
    private onStoreJunk: () => void,
    private onClose: () => void,
    private cfg?: StorageConfig,
  ) {
    this.mine = h('div', { class: 'loot-list' });
    this.hold = h('div', { class: 'loot-list' });
    this.cap = h('span', { class: 'dim' });
    this.el = h(
      'div',
      { class: 'loot-screen', id: 'storage' },
      h(
        'div',
        { class: 'panel loot storage' },
        h('h3', null, cfg?.title ?? t('boat.storage.title')),
        h('p', { class: 'dim small' }, cfg?.sub ?? t('boat.storage.sub')),
        h('div', { class: 'storage-cols' }, h('div', null, h('h4', null, t('boat.storage.you')), this.mine), h('div', null, h('h4', null, cfg?.otherLabel ?? t('boat.storage.hold'), ' ', this.cap), this.hold)),
        h('div', { class: 'dialog-foot' }, button(t('boat.storage.close'), () => this.onClose(), { cls: 'small', id: 'storage-close' }), button(t('boat.storage.storeJunk'), () => this.onStoreJunk(), { cls: 'small primary', id: 'storage-junk' })),
      ),
    );
    root.appendChild(this.el);
    this.render();
  }

  render(): void {
    const s = this.s;
    clear(this.mine);
    clear(this.hold);
    s.inventory.forEach((st, i) => this.mine.appendChild(row(st, () => this.onMove('store', i), `st-inv-${i}`)));
    const other = this.cfg ? this.cfg.other() : s.boat.cargo;
    other.forEach((st, i) => this.hold.appendChild(row(st, () => this.onMove('take', i), `st-hold-${i}`)));
    if (!other.length) this.hold.appendChild(h('p', { class: 'dim' }, this.cfg?.empty ?? t('boat.storage.empty')));
    this.cap.textContent = this.cfg ? this.cfg.cap() : t('boat.storage.cap', { w: weight(s.boat.cargo).toFixed(1), max: cargoCapacity(s) });
  }

  remove(): void {
    this.el.remove();
  }
}

export class ShipyardUi {
  readonly el: HTMLElement;
  private body: HTMLElement;
  private sub: HTMLElement;

  constructor(
    root: HTMLElement,
    private s: GameStateData,
    yardName: string,
    private onBuy: (track: (typeof BOAT_UPGRADES)[number]) => void,
    private onRepair: () => void,
    private onClose: () => void,
  ) {
    this.body = h('div', { class: 'yard-list' });
    this.sub = h('p', { class: 'dim' });
    this.el = h(
      'div',
      { class: 'screen dim', id: 'shipyard' },
      h('div', { class: 'panel dialog yard' }, h('h2', null, t('boat.yard.title', { name: yardName })), this.sub, this.body, h('div', { class: 'dialog-foot' }, button(t('boat.yard.close'), () => this.onClose(), { cls: 'small', id: 'yard-close' }))),
    );
    root.appendChild(this.el);
    this.render();
  }

  render(): void {
    const s = this.s;
    clear(this.body);
    this.sub.textContent = t('boat.yard.sub', { hp: Math.round(s.boat.hp * 100), caps: s.caps });
    const cost = repairCost(s);
    const rep = button(cost > 0 ? t('boat.yard.repair', { caps: cost }) : t('boat.yard.noRepair'), () => this.onRepair(), { cls: 'small', id: 'yard-repair', disabled: cost <= 0 || s.caps < cost });
    this.body.appendChild(h('div', { class: 'yard-repair' }, rep));
    const have = sharedComponents(s);
    for (const track of BOAT_UPGRADES) {
      const lvl = s.boat.upgrades[track];
      const def = BOAT_TRACKS.find((x) => x.id === track)!;
      const next = def.levels[lvl];
      const st = upgradeStatus(s, track);
      const costs = next
        ? Object.entries(next.cost)
            .map(([c, n]) => {
              const ok = (have[c] ?? 0) >= (n ?? 0);
              return `<span class="${ok ? '' : 'bad'}">${tr(`components.${c}`)} ${have[c] ?? 0}/${n}</span>`;
            })
            .join(' · ')
        : '';
      const costEl = h('div', { class: 'yard-cost small' });
      costEl.innerHTML = costs;
      const label = !next ? t('boat.yard.max') : !st.ok && st.reason === 'level' ? t('boat.yard.needLevel', { n: st.need ?? 0 }) : t('boat.yard.buy', { caps: next.caps });
      const btn = button(label, () => this.onBuy(track), { cls: st.ok ? 'small primary' : 'small', id: `yard-${track}`, disabled: !st.ok });
      this.body.appendChild(
        h(
          'div',
          { class: 'yard-row' },
          h('div', { class: 'yard-head' }, h('b', null, tr(`boat.up.${track}.name`)), h('span', { class: 'dim' }, ` ${t('boat.yard.level', { n: lvl })}`)),
          h('div', { class: 'small' }, tr(`boat.up.${track}.l${lvl}`)),
          next ? h('div', { class: 'small yard-next' }, '→ ', tr(`boat.up.${track}.l${lvl + 1}`)) : null,
          costEl,
          btn,
        ),
      );
    }
  }

  remove(): void {
    this.el.remove();
  }
}
