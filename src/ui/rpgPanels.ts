/**
 * Phase 2 modal panels: workbench (craft + modify), trade, terminal hacking,
 * lockpicking and the Fokus-läge overlay. Each owns its DOM; game logic
 * lives in src/game (crafting, trade, hacking, lockpick) and is reached
 * through small host interfaces so the panels stay dumb.
 */
import { h, button, clear } from './dom';
import { t, tr, tList } from '../i18n';
import type { GameStateData, ItemStack } from '../state/GameState';
import type { BenchId, Component, ModDef, RecipeDef, WeaponModStats } from '../data/types';
import { ITEM, TERMINAL } from '../data';
import { count } from '../game/inventory';
import { sharedComponents } from '../game/boatLogic';
import { recipesFor, recipeStatus, modSlots, modsFor, modStatus, type CraftStatus } from '../game/crafting';
import { buyPrice, sellPrice, canSell, type PriceContext } from '../game/trade';
import type { HackGame } from '../game/hacking';
import type { LockPick } from '../game/lockpick';
import { itemName, stackName } from './Pip';
import { tagAll, toggleTag } from '../game/loot';

function costLine(state: GameStateData, cost: Partial<Record<Component, number>>, items: { id: string; count: number }[] = []): HTMLElement {
  const have = sharedComponents(state);
  const el = h('div', { class: 'costs' });
  const missing: Component[] = [];
  for (const [c, n] of Object.entries(cost) as [Component, number][]) {
    const hv = have[c] ?? 0;
    if (hv < n) missing.push(c);
    const label = () => `${state.player.tagged.includes(c) ? '⌕ ' : ''}${tr(`components.${c}`)} ${t('bench.have', { have: hv, need: n })}`;
    const chip = h('span', { class: `cost ${hv >= n ? 'ok' : 'no'} taggable`, title: t('pip.tagFor') }, label());
    // Click a component to tag it for search (Fallout style).
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleTag(state, c);
      chip.textContent = label();
    });
    el.appendChild(chip);
  }
  if (missing.some((c) => !state.player.tagged.includes(c))) {
    const b = button(t('bench.tagMissing'), () => {
      tagAll(state, missing);
      b.remove();
      el.querySelectorAll('.taggable').forEach((x, i) => {
        const c = (Object.keys(cost) as Component[])[i];
        if (c && missing.includes(c) && !x.textContent?.startsWith('⌕')) x.textContent = `⌕ ${x.textContent ?? ''}`;
      });
    }, { cls: 'small tag-missing' });
    el.appendChild(b);
  }
  for (const x of items) {
    const hv = count(state.inventory, x.id);
    el.appendChild(h('span', { class: `cost ${hv >= x.count ? 'ok' : 'no'}` }, `${itemName(x.id)} ${t('bench.have', { have: hv, need: x.count })}`));
  }
  return el;
}

function perkLine(st: CraftStatus, req?: { id: string; rank: number }): HTMLElement | null {
  if (!req) return null;
  return h('div', { class: `cost ${st.perk ? 'no' : 'ok'}` }, `${t('bench.needs')}: ${t('bench.perk', { perk: tr(`perks.${req.id}.name`), r: req.rank })}`);
}

function modStatsText(w: WeaponModStats | undefined): string {
  if (!w) return '';
  const parts: string[] = [];
  const pct = (v: number) => `${v >= 1 ? '+' : ''}${Math.round((v - 1) * 100)}%`;
  for (const [k, v] of Object.entries(w) as [keyof WeaponModStats, unknown][]) {
    const name = t(`bench.stat.${k}` as 'bench.stat.damageMul');
    if (k === 'damageType') parts.push(`${name}: ${tr(`dmgType.${String(v)}`)}`);
    else if (k === 'mode') parts.push(`${name}: ${tr(`fireMode.${String(v)}`)}`);
    else if (k.endsWith('Mul')) parts.push(`${name} ${pct(v as number)}`);
    else if (k === 'critAdd') parts.push(`${name} +${Math.round((v as number) * 100)}%`);
    else parts.push(`${name} +${String(v)}`);
  }
  return parts.join(' · ');
}

function armorModText(m: ModDef): string {
  const parts: string[] = [];
  for (const [k, v] of Object.entries(m.armor?.dr ?? {})) if (v) parts.push(`${tr(`dmgType.${k}`)} +${v}`);
  for (const [k, v] of Object.entries(m.armor?.stats ?? {})) if (v) parts.push(`${k} ${v > 0 ? '+' : ''}${v}`);
  return parts.join(' · ');
}

// ================================================================ workbench
export interface WorkbenchHost {
  state: GameStateData;
  bench: BenchId;
  craft(r: RecipeDef): void;
  install(st: ItemStack, slot: string, modId: string | null): ItemStack | null;
  close(): void;
}

export class WorkbenchUi {
  readonly el: HTMLElement;
  private body: HTMLElement;
  private tabsEl: HTMLElement;
  private tab: 'craft' | 'modify' = 'craft';
  private recipe = 0;
  private stack: ItemStack | null = null;
  private slot: string | null = null;

  constructor(
    root: HTMLElement,
    private host: WorkbenchHost,
  ) {
    this.tabsEl = h('div', { class: 'tabs' });
    this.body = h('div', { class: 'bench-body' });
    this.el = h(
      'div',
      { class: 'screen dim', id: 'bench' },
      h(
        'div',
        { class: 'panel dialog bench' },
        h('h2', null, t(`bench.${host.bench}` as 'bench.weapon')),
        this.tabsEl,
        this.body,
        h('div', { class: 'dialog-foot' }, button(t('trade.close'), () => host.close(), { cls: 'small', id: 'bench-close' })),
      ),
    );
    root.appendChild(this.el);
    this.render();
  }

  private get canModify(): boolean {
    return this.host.bench === 'weapon' || this.host.bench === 'armor';
  }

  private moddable(): ItemStack[] {
    return this.host.state.inventory.filter((st) => {
      const d = ITEM.get(st.id);
      if (!d || !modSlots(st).length) return false;
      return this.host.bench === 'weapon' ? !!d.weapon : !!d.apparel;
    });
  }

  render(): void {
    clear(this.tabsEl);
    this.tabsEl.append(button(t('bench.craft'), () => ((this.tab = 'craft'), this.render()), { cls: `small ${this.tab === 'craft' ? 'active' : ''}`, id: 'bench-tab-craft' }));
    if (this.canModify) this.tabsEl.append(button(t('bench.modify'), () => ((this.tab = 'modify'), this.render()), { cls: `small ${this.tab === 'modify' ? 'active' : ''}`, id: 'bench-tab-modify' }));
    clear(this.body);
    if (this.tab === 'craft') this.renderCraft();
    else this.renderModify();
  }

  private renderCraft(): void {
    const s = this.host.state;
    const list = recipesFor(this.host.bench);
    const left = h('div', { class: 'inv-list' });
    list.forEach((r, i) => {
      const st = recipeStatus(s, r);
      const d = ITEM.get(r.out);
      const row = h('div', { class: `inv-row ${i === this.recipe ? 'sel' : ''} ${st.ok ? '' : 'poor'}`, dataset: { recipe: r.id } }, h('span', { class: 'ic' }, d?.icon ?? '·'), h('span', { class: 'nm' }, `${itemName(r.out)}${(r.count ?? 1) > 1 ? ` ×${r.count}` : ''}`), h('span', { class: 'wt' }, st.perk ? '🔒' : ''));
      row.addEventListener('click', () => {
        this.recipe = i;
        this.render();
      });
      left.appendChild(row);
    });
    const r = list[this.recipe];
    const right = h('div', { class: 'inv-detail' });
    if (r) {
      const st = recipeStatus(s, r);
      right.append(
        h('h3', null, itemName(r.out)),
        h('p', { class: 'dim' }, tr(`items.${r.out}.desc`)),
        h('div', { class: 'sect' }, t('bench.needs')),
        costLine(s, r.cost, r.items),
      );
      const pl = perkLine(st, r.perk);
      if (pl) right.append(pl);
      right.append(h('p', { class: 'dim' }, t('bench.out', { n: count(s.inventory, r.out) })));
      right.append(button(t('bench.make'), () => this.host.craft(r), { cls: 'primary', disabled: !st.ok, id: 'bench-make' }));
    } else right.append(h('p', { class: 'dim' }, t('bench.pickRecipe')));
    this.body.append(h('div', { class: 'inv' }, left, right));
  }

  private renderModify(): void {
    const s = this.host.state;
    const stacks = this.moddable();
    if (this.stack && !s.inventory.includes(this.stack)) this.stack = null;
    if (!this.stack) this.stack = stacks[0] ?? null;
    const left = h('div', { class: 'inv-list' });
    if (!stacks.length) left.append(h('p', { class: 'dim' }, t('bench.nothingToMod')));
    for (const st of stacks) {
      const n = Object.keys(st.mods ?? {}).length;
      const row = h('div', { class: `inv-row ${st === this.stack ? 'sel' : ''}` }, h('span', { class: 'ic' }, ITEM.get(st.id)?.icon ?? '·'), h('span', { class: 'nm' }, `${stackName(st)}${st.count > 1 ? ` (${st.count})` : ''}${st.eq ? ' ●' : ''}`), h('span', { class: 'wt' }, n ? `+${n}` : ''));
      row.addEventListener('click', () => {
        this.stack = st;
        this.slot = null;
        this.render();
      });
      left.append(row);
    }
    const right = h('div', { class: 'inv-detail' });
    const st = this.stack;
    if (st) {
      const slots = modSlots(st);
      if (!this.slot || !slots.includes(this.slot)) this.slot = slots[0] ?? null;
      right.append(h('h3', null, stackName(st)));
      right.append(h('div', { class: 'tabs' }, ...slots.map((sl) => button(t(`bench.slot.${sl}` as 'bench.slot.grip'), () => ((this.slot = sl), this.render()), { cls: `small ${sl === this.slot ? 'active' : ''}` }))));
      if (this.slot) {
        const slot = this.slot;
        const cur = st.mods?.[slot];
        const opts = h('div', { class: 'mod-list' });
        const stock = h('div', { class: `mod-opt ${!cur ? 'sel' : ''}` }, h('b', null, t('bench.stock')), !cur ? h('span', { class: 'tag' }, t('bench.installed')) : null);
        if (cur) stock.append(button(t('bench.install'), () => this.doInstall(st, slot, null), { cls: 'small' }));
        opts.append(stock);
        for (const m of modsFor(st, slot)) {
          const ms = modStatus(s, m);
          const on = cur === m.id;
          const el = h(
            'div',
            { class: `mod-opt ${on ? 'sel' : ''} ${ms.ok ? '' : 'poor'}` },
            h('b', null, tr(`mods.${m.id}.name`)),
            on ? h('span', { class: 'tag' }, t('bench.installed')) : null,
            h('div', { class: 'dim small' }, tr(`mods.${m.id}.desc`)),
            h('div', { class: 'modstats' }, m.kind === 'weapon' ? modStatsText(m.weapon) : armorModText(m)),
            costLine(s, m.cost),
          );
          const pl = perkLine(ms, m.perk);
          if (pl) el.append(pl);
          if (!on) el.append(button(t('bench.install'), () => this.doInstall(st, slot, m.id), { cls: 'small primary', disabled: !ms.ok, id: `mod-${m.id}` }));
          opts.append(el);
        }
        right.append(opts);
      }
    } else right.append(h('p', { class: 'dim' }, t('bench.pickItem')));
    this.body.append(h('div', { class: 'inv' }, left, right));
  }

  private doInstall(st: ItemStack, slot: string, modId: string | null): void {
    const out = this.host.install(st, slot, modId);
    if (out) this.stack = out;
    this.render();
  }

  remove(): void {
    this.el.remove();
  }
}

// ================================================================ trade
export interface TradeHost {
  state: GameStateData;
  vendorId: string;
  vendorName: string;
  stock(): { items: ItemStack[]; caps: number; restockAt: number };
  prices(): PriceContext;
  buy(idx: number, n: number): void;
  sell(idx: number, n: number): void;
  close(): void;
}

export class TradeUi {
  readonly el: HTMLElement;
  private cols: HTMLElement;
  private head: HTMLElement;

  constructor(
    root: HTMLElement,
    private host: TradeHost,
  ) {
    this.head = h('div', { class: 'trade-head' });
    this.cols = h('div', { class: 'trade-cols' });
    this.el = h(
      'div',
      { class: 'screen dim', id: 'trade' },
      h('div', { class: 'panel dialog trade' }, h('h2', null, t('trade.title', { name: host.vendorName })), this.head, this.cols, h('div', { class: 'dialog-foot' }, button(t('trade.close'), () => host.close(), { cls: 'small', id: 'trade-close' }))),
    );
    root.appendChild(this.el);
    this.render();
  }

  render(): void {
    const s = this.host.state;
    const v = this.host.stock();
    const pc = this.host.prices();
    clear(this.head);
    this.head.append(h('span', null, `${t('trade.vendor')}: ${t('trade.caps', { n: v.caps })}`), h('span', null, `${t('trade.you')}: ${t('trade.caps', { n: s.caps })}`));
    clear(this.cols);
    const vend = h('div', { class: 'inv-list trade-list', id: 'trade-vendor' });
    v.items.forEach((st, i) => {
      const d = ITEM.get(st.id);
      const price = buyPrice(d?.value ?? 0, pc);
      vend.append(
        h(
          'div',
          { class: `inv-row trade-row ${s.caps < price ? 'poor' : ''}` },
          h('span', { class: 'ic' }, d?.icon ?? '·'),
          h('span', { class: 'nm' }, `${stackName(st)}${st.count > 1 ? ` (${st.count})` : ''}`),
          h('span', { class: 'wt' }, t('trade.price', { n: price })),
          button(t('trade.buy'), () => this.host.buy(i, 1), { cls: 'small', disabled: s.caps < price, id: `buy-${i}` }),
          // "All" means as many as the caps reach.
          st.count > 1 ? button(t('trade.buyAll'), () => this.host.buy(i, Math.min(st.count, Math.floor(s.caps / price))), { cls: 'small', disabled: s.caps < price * 2 }) : null,
        ),
      );
    });
    const mine = h('div', { class: 'inv-list trade-list', id: 'trade-player' });
    s.inventory.forEach((st, i) => {
      if (st.eq || !canSell(this.host.vendorId, st.id)) return;
      const d = ITEM.get(st.id)!;
      const price = sellPrice(d.value, pc);
      mine.append(
        h(
          'div',
          { class: `inv-row trade-row ${v.caps < price ? 'poor' : ''}` },
          h('span', { class: 'ic' }, d.icon ?? '·'),
          h('span', { class: 'nm' }, `${stackName(st)}${st.count > 1 ? ` (${st.count})` : ''}${st.mods ? ' ✚' : ''}`),
          h('span', { class: 'wt' }, t('trade.price', { n: price })),
          button(t('trade.sell'), () => this.host.sell(i, 1), { cls: 'small', disabled: v.caps < price, id: `sell-${i}` }),
          st.count > 1 ? button(t('trade.sellAll'), () => this.host.sell(i, Math.min(st.count, Math.floor(v.caps / Math.max(1, price)))), { cls: 'small', disabled: v.caps < price * 2 }) : null,
        ),
      );
    });
    this.cols.append(h('div', null, h('div', { class: 'sect' }, t('trade.vendor')), vend), h('div', null, h('div', { class: 'sect' }, t('trade.you')), mine));
  }

  remove(): void {
    this.el.remove();
  }
}

// ================================================================ hacking
export interface HackHost {
  terminal: string;
  /** null = the terminal is open (already hacked / level 0 for everyone). */
  game: HackGame | null;
  breaker: boolean;
  guess(word: string): void;
  hint(): void;
  readEntry(entry: string): void;
  unlockAction?: () => void;
  unlocked: () => boolean;
  close(): void;
}

export class HackUi {
  readonly el: HTMLElement;
  private body: HTMLElement;
  private entry: string | null = null;

  constructor(
    root: HTMLElement,
    private host: HackHost,
  ) {
    this.body = h('div', { class: 'term-body' });
    this.el = h(
      'div',
      { class: 'screen dim', id: 'hack' },
      h('div', { class: 'panel dialog term' }, h('div', { class: 'term-title' }, t('hack.title', { name: tr(`terminals.${host.terminal}.title`) })), this.body, h('div', { class: 'dialog-foot' }, button(t('hack.exit'), () => host.close(), { cls: 'small', id: 'hack-close' }))),
    );
    root.appendChild(this.el);
    this.render();
  }

  render(): void {
    clear(this.body);
    const g = this.host.game;
    if (g && g.status !== 'won') {
      const def = TERMINAL.get(this.host.terminal);
      this.body.append(h('div', { class: 'term-line' }, t('hack.intro')), h('div', { class: 'term-line dim' }, `${tList('hack.level')[def?.level ?? 0] ?? ''}${this.host.breaker ? ' · ' + t('hack.breaker') : ''}`));
      this.body.append(h('div', { class: 'term-line' }, `${t('hack.attempts')} `, h('span', { class: 'term-pips' }, '▮ '.repeat(Math.max(0, g.attempts)).trim())));
      if (g.status === 'locked') {
        this.body.append(h('div', { class: 'term-line bad big' }, t('hack.locked')));
        return;
      }
      const cols = h('div', { class: 'term-cols' });
      const words = h('div', { class: 'term-words' });
      for (const w of g.words) {
        const out = g.removed.has(w);
        words.append(button(out ? '.'.repeat(w.length) : w, () => this.host.guess(w), { cls: `small term-word ${out ? 'dud' : ''}`, disabled: out, id: `hw-${w}` }));
      }
      const log = h('div', { class: 'term-log' });
      for (const l of g.log.slice(-8)) log.append(h('div', null, `> ${l.word}`), h('div', { class: 'dim' }, `> ${t('hack.denied')} – ${t('hack.likeness', { w: '', n: l.likeness, len: l.word.length }).replace(/^ – /, '')}`));
      cols.append(words, log);
      this.body.append(cols);
      if (g.hints > 0) this.body.append(button(t('hack.hint', { n: g.hints }), () => this.host.hint(), { cls: 'small', id: 'hack-hint' }));
      return;
    }
    // Unlocked: show entries.
    if (g) this.body.append(h('div', { class: 'term-line good' }, t('hack.granted')));
    const def = TERMINAL.get(this.host.terminal);
    if (this.entry) {
      this.body.append(h('div', { class: 'term-line' }, tr(`terminals.${this.host.terminal}.${this.entry}.title`)), h('pre', { class: 'term-text scroll' }, tr(`terminals.${this.host.terminal}.${this.entry}.body`)), button(t('hack.back'), () => ((this.entry = null), this.render()), { cls: 'small' }));
      return;
    }
    this.body.append(h('div', { class: 'sect' }, t('hack.entries')));
    for (const e of def?.entries ?? [])
      this.body.append(
        button(`> ${tr(`terminals.${this.host.terminal}.${e}.title`)}`, () => {
          this.entry = e;
          this.host.readEntry(e);
          this.render();
        }, { cls: 'small term-entry', id: `te-${e}` }),
      );
    if (this.host.unlockAction && !this.host.unlocked()) this.body.append(button(`> ${t('interact.terminal')}: ${t('hack.unlockDone').replace('.', '')}`, () => (this.host.unlockAction!(), this.render()), { cls: 'small term-entry primary', id: 'te-unlock' }));
    else if (def?.unlocks?.container && this.host.unlocked()) this.body.append(h('div', { class: 'term-line good' }, t('hack.unlockDone')));
  }

  remove(): void {
    this.el.remove();
  }
}

// ================================================================ lockpick
export class LockUi {
  readonly el: HTMLElement;
  private dial: HTMLElement;
  private pick: HTMLElement;
  private cyl: HTMLElement;
  private pins: HTMLElement;
  /** True while the on-screen turn button is held. */
  turning = false;

  constructor(
    root: HTMLElement,
    level: number,
    private lock: LockPick,
    onClose: () => void,
  ) {
    this.pick = h('div', { class: 'lp-pick' });
    this.cyl = h('div', { class: 'lp-cyl' }, h('div', { class: 'lp-slot' }));
    this.dial = h('div', { class: 'lp-dial' }, this.cyl, this.pick);
    this.pins = h('div', { class: 'dim' });
    const turnBtn = h('button', { class: 'btn lp-turn', id: 'lock-turn' }, t('touch.turn'));
    const on = (e: Event) => {
      e.preventDefault();
      this.turning = true;
    };
    const off = () => (this.turning = false);
    turnBtn.addEventListener('pointerdown', on);
    turnBtn.addEventListener('pointerup', off);
    turnBtn.addEventListener('pointerleave', off);
    turnBtn.addEventListener('pointercancel', off);
    this.el = h(
      'div',
      { class: 'screen dim', id: 'lock' },
      h('div', { class: 'panel dialog lockpick' }, h('h2', null, t('lock.title', { lv: tList('hack.level')[level] ?? '' })), this.pins, this.dial, h('p', { class: 'dim small' }, t('lock.help')), h('div', { class: 'dialog-foot' }, turnBtn, button(t('lock.exit'), onClose, { cls: 'small', id: 'lock-close' }))),
    );
    // Drag on the dial to set the angle (mouse or touch).
    const setFrom = (e: PointerEvent) => {
      const r = this.dial.getBoundingClientRect();
      const cx = r.left + r.width / 2,
        cy = r.top + r.height / 2;
      const a = (Math.atan2(cy - e.clientY, e.clientX - cx) * 180) / Math.PI; // 0 right .. 180 left
      this.lock.setAngle(180 - Math.max(0, Math.min(180, a < -90 ? 180 : a < 0 ? 0 : a)));
    };
    let drag = false;
    this.dial.addEventListener('pointerdown', (e) => {
      drag = true;
      this.dial.setPointerCapture(e.pointerId);
      setFrom(e);
    });
    this.dial.addEventListener('pointermove', (e) => drag && setFrom(e));
    this.dial.addEventListener('pointerup', () => (drag = false));
    root.appendChild(this.el);
  }

  draw(pins: number): void {
    this.pins.textContent = t('lock.pins', { n: pins });
    this.pick.style.transform = `rotate(${this.lock.angle - 90}deg)`;
    this.cyl.style.transform = `rotate(${this.lock.turn * 90}deg)`;
    this.dial.classList.toggle('strain', this.lock.strain > 0.05);
  }

  remove(): void {
    this.el.remove();
  }
}

// ================================================================ Fokus-läge
export interface FocusTargetView {
  name: string;
  parts: { part: 'head' | 'torso' | 'arm' | 'leg'; chance: number }[];
  queued: number;
}

export class FocusUi {
  readonly el: HTMLElement;
  private body: HTMLElement;

  constructor(
    root: HTMLElement,
    private host: { queue(part: 'head' | 'torso' | 'arm' | 'leg'): void; next(dir: number): void; execute(): void; cancel(): void },
  ) {
    this.body = h('div', { class: 'focus-body' });
    this.el = h('div', { class: 'focus-ui', id: 'focus' }, h('div', { class: 'focus-title' }, t('focusMode.title')), this.body);
    root.appendChild(this.el);
  }

  show(v: FocusTargetView | null, fp: number, fpMax: number, cost: number, totalQueued: number): void {
    clear(this.body);
    this.body.append(h('div', { class: 'focus-fp' }, h('i', { style: `width:${Math.round(Math.min(1, fp / Math.max(1, fpMax)) * 100)}%` })));
    if (v) {
      this.body.append(h('div', { class: 'focus-name' }, v.name, h('span', { class: 'dim' }, ` · ${t('focusMode.cost', { n: cost })}`)));
      const parts = h('div', { class: 'focus-parts' });
      v.parts.forEach((p, i) =>
        parts.append(button(`${i + 1} ${t(`focusMode.parts.${p.part}` as 'focusMode.parts.head')} ${Math.round(p.chance * 100)}%`, () => this.host.queue(p.part), { cls: 'small', disabled: fp < cost, id: `fp-${p.part}` })),
      );
      this.body.append(parts);
    }
    this.body.append(
      h('div', { class: 'focus-foot' }, h('span', null, t('focusMode.queued', { n: totalQueued })), button('◀', () => this.host.next(-1), { cls: 'small' }), button('▶', () => this.host.next(1), { cls: 'small' }), button(t('focusMode.execute'), () => this.host.execute(), { cls: 'small primary', disabled: !totalQueued, id: 'fp-exec' }), button(t('focusMode.cancel'), () => this.host.cancel(), { cls: 'small', id: 'fp-cancel' })),
      h('div', { class: 'dim small focus-help' }, t('focusMode.help')),
    );
  }

  remove(): void {
    this.el.remove();
  }
}
