/**
 * In-game modal panels: dialogue, loot/container transfer, build menu,
 * sleep/wait and death screen. Each is a small class owning its DOM.
 */
import { h, button, clear } from './dom';
import { t, tr } from '../i18n';
import type { DialogueView } from '../game/Dialogue';
import type { ItemStack } from '../state/GameState';
import { ITEM } from '../data';
import type { BuildableDef } from '../data/types';
import type { SettlementStats } from '../game/Settlement';
import { stackName } from './Pip';

// ---------------------------------------------------------------- dialogue
export class DialogueUi {
  readonly el: HTMLElement;
  private name: HTMLElement;
  private text: HTMLElement;
  private opts: HTMLElement;
  private sel = 0;
  private count = 0;

  constructor(
    root: HTMLElement,
    private onChoose: (id: string | null) => void,
  ) {
    this.name = h('div', { class: 'dlg-name' });
    this.text = h('div', { class: 'dlg-text' });
    this.opts = h('div', { class: 'dlg-opts' });
    this.el = h('div', { class: 'dlg-screen', id: 'dialogue' }, h('div', { class: 'panel dlg' }, this.name, this.text, this.opts));
    root.appendChild(this.el);
  }

  show(v: DialogueView, lastCheck: { success: boolean } | null): void {
    this.name.textContent = tr(`npcs.${v.speaker}.name`);
    clear(this.text);
    if (lastCheck) this.text.appendChild(h('span', { class: `chk ${lastCheck.success ? 'ok' : 'fail'}` }, `[${lastCheck.success ? t('dialogue.success') : t('dialogue.fail')}] `));
    this.text.appendChild(document.createTextNode(tr(v.textKey)));
    clear(this.opts);
    this.sel = 0;
    const list = v.options.length ? v.options : [];
    list.forEach((o, i) => {
      const lbl = h('span', null);
      if (o.opt.check) {
        const c = o.chance ?? 0;
        lbl.appendChild(h('b', { class: `chk ${c > 0.66 ? 'easy' : c > 0.33 ? 'mid' : 'hard'}` }, t('dialogue.check', { attr: t(`attr.${o.opt.check.attr}`), d: Math.round(c * 100) + '%' }) + ' '));
      }
      lbl.appendChild(document.createTextNode(tr(o.labelKey)));
      const b = button('', () => this.onChoose(o.opt.id), { cls: `dlg-opt tone-${o.opt.tone ?? 'neutral'}`, id: `dlg-opt-${i}` });
      b.textContent = '';
      b.append(h('span', { class: 'num' }, `${i + 1}`), lbl);
      this.opts.appendChild(b);
    });
    if (!list.length) this.opts.appendChild(button(t('dialogue.end'), () => this.onChoose(null), { cls: 'dlg-opt', id: 'dlg-opt-0' }));
    this.count = Math.max(1, list.length);
    this.highlight();
  }

  /** Keyboard / gamepad navigation. */
  nav(dir: number): void {
    this.sel = (this.sel + dir + this.count) % this.count;
    this.highlight();
  }
  accept(): void {
    (this.opts.children[this.sel] as HTMLButtonElement | undefined)?.click();
  }
  pick(i: number): void {
    (this.opts.children[i] as HTMLButtonElement | undefined)?.click();
  }
  private highlight(): void {
    [...this.opts.children].forEach((c, i) => c.classList.toggle('focus', i === this.sel));
  }

  remove(): void {
    this.el.remove();
  }
}

// ---------------------------------------------------------------- loot
export class LootUi {
  readonly el: HTMLElement;
  private list: HTMLElement;
  private title: HTMLElement;

  constructor(
    root: HTMLElement,
    private onTake: (index: number | 'all' | 'caps') => void,
    private onClose: () => void,
  ) {
    this.title = h('h3', null);
    this.list = h('div', { class: 'loot-list' });
    this.el = h(
      'div',
      { class: 'loot-screen', id: 'loot' },
      h(
        'div',
        { class: 'panel loot' },
        this.title,
        this.list,
        h('div', { class: 'dialog-foot' }, button(t('loot.close'), () => this.onClose(), { cls: 'small', id: 'loot-close' }), button(`${t('loot.takeAll')} [E]`, () => this.onTake('all'), { cls: 'small primary', id: 'loot-all' })),
      ),
    );
    root.appendChild(this.el);
  }

  /** `mark` adds a suffix per item id (the ⌕ of tagged components). */
  show(name: string, items: ItemStack[], caps: number, mark: (id: string) => string = () => ''): void {
    this.title.textContent = name;
    clear(this.list);
    if (caps > 0) {
      const r = h('div', { class: 'inv-row' }, h('span', { class: 'ic' }, '¢'), h('span', { class: 'nm' }, t('loot.caps', { n: caps })));
      r.addEventListener('click', () => this.onTake('caps'));
      this.list.appendChild(r);
    }
    items.forEach((st, i) => {
      const d = ITEM.get(st.id);
      const r = h('div', { class: 'inv-row' }, h('span', { class: 'ic' }, d?.icon ?? '·'), h('span', { class: 'nm' }, `${stackName(st)}${st.count > 1 ? ` (${st.count})` : ''}${mark(st.id)}`), h('span', { class: 'wt' }, ((d?.weight ?? 0) * st.count).toFixed(1)));
      r.addEventListener('click', () => this.onTake(i));
      this.list.appendChild(r);
    });
    if (!items.length && caps <= 0) this.list.appendChild(h('p', { class: 'dim' }, t('loot.empty')));
  }

  remove(): void {
    this.el.remove();
  }
}

// ---------------------------------------------------------------- build
export interface BuildUiHost {
  list: BuildableDef[];
  selected(): number;
  select(i: number): void;
  rotate(): void;
  toggleRemove(): void;
  removing(): boolean;
  act(): void;
  exit(): void;
}

export class BuildUi {
  readonly el: HTMLElement;
  private grid: HTMLElement;
  private stats: HTMLElement;
  private info: HTMLElement;
  private cat = 'structure';

  constructor(
    root: HTMLElement,
    private host: BuildUiHost,
    title: string,
  ) {
    this.grid = h('div', { class: 'build-grid' });
    this.stats = h('div', { class: 'build-stats' });
    this.info = h('div', { class: 'build-info' });
    const bar = h(
      'div',
      { class: 'build-actions' },
      button(t('buildUi.place'), () => host.act(), { cls: 'small primary', id: 'build-place' }),
      button(t('buildUi.rotate') + ' [R]', () => host.rotate(), { cls: 'small' }),
      button(t('buildUi.remove') + ' [X]', () => host.toggleRemove(), { cls: 'small', id: 'build-remove' }),
      button(t('buildUi.exit') + ' [B]', () => host.exit(), { cls: 'small', id: 'build-exit' }),
    );
    this.el = h('div', { class: 'build-panel panel', id: 'build' }, h('div', { class: 'build-head' }, h('b', null, title), this.stats), h('div', { class: 'build-hint dim' }, t('buildUi.hint')), this.grid, this.info, bar);
    root.appendChild(this.el);
  }

  render(have: Record<string, number>, stats: SettlementStats, reason: string): void {
    this.stats.textContent = t('buildUi.stats', { n: stats.settlers, food: stats.food, use: stats.foodUse, water: stats.water, power: stats.power, need: stats.powerNeed, defense: stats.defense, beds: stats.beds, happy: stats.happiness });
    clear(this.grid);
    const cats = [...new Set(this.host.list.map((b) => b.category))];
    const sel = this.host.list[this.host.selected()]!;
    if (sel.category !== this.cat && !this.host.removing()) this.cat = sel.category;
    const tabs = h('div', { class: 'tabs' }, ...cats.map((c) => button(tr(`build.cat.${c}`), () => {
      this.cat = c;
      const first = this.host.list.findIndex((b) => b.category === c);
      this.host.select(first);
    }, { cls: `small ${c === this.cat ? 'active' : ''}` })));
    this.grid.appendChild(tabs);
    const items = h('div', { class: 'build-items' });
    this.host.list.forEach((b, i) => {
      if (b.category !== this.cat) return;
      const afford = Object.entries(b.cost).every(([c, n]) => (have[c] ?? 0) >= (n ?? 0));
      const el = button(tr(`build.${b.id}.name`), () => this.host.select(i), { cls: `small bitem ${i === this.host.selected() && !this.host.removing() ? 'active' : ''} ${afford ? '' : 'poor'}` });
      items.appendChild(el);
    });
    this.grid.appendChild(items);
    clear(this.info);
    if (this.host.removing()) this.info.appendChild(h('span', { class: 'warn' }, t('buildUi.remove')));
    else {
      this.info.appendChild(h('span', null, `${t('buildUi.cost')}: `));
      for (const [c, n] of Object.entries(sel.cost)) {
        const ok = (have[c] ?? 0) >= (n ?? 0);
        this.info.appendChild(h('span', { class: `cost ${ok ? 'ok' : 'no'}` }, `${tr(`components.${c}`)} ${n} (${t('buildUi.have', { n: have[c] ?? 0 })}) `));
      }
      if (reason === 'outside') this.info.appendChild(h('span', { class: 'warn' }, ` · ${t('buildUi.outside')}`));
      else if (reason === 'blocked') this.info.appendChild(h('span', { class: 'warn' }, ` · ${t('notify.cantPlace')}`));
      else if (reason === 'water') this.info.appendChild(h('span', { class: 'warn' }, ` · ${t('buildUi.needsWater')}`));
      else if (reason === 'spec' && sel.needsSpec) this.info.appendChild(h('span', { class: 'warn' }, ` · ${t('buildUi.needsSpec', { spec: tr(`settlement.specs.${sel.needsSpec}.name`) })}`));
    }
  }

  remove(): void {
    this.el.remove();
  }
}

// ---------------------------------------------------------------- sleep / wait
export class SleepUi {
  readonly el: HTMLElement;
  /** Also used for other short choice lists (elevator stops): pass a title and id prefix. */
  constructor(root: HTMLElement, opts: { label: string; hours: number; disabled?: boolean }[], onPick: (hours: number | null) => void, title = t('sleep.title'), id = 'sleep') {
    this.el = h(
      'div',
      { class: 'screen dim', id },
      h(
        'div',
        { class: 'panel dialog', style: 'width:min(420px,94vw)' },
        h('h2', null, title),
        h(
          'div',
          { class: 'slots' },
          ...opts.map((o, i) => {
            const b = button(o.label, () => onPick(o.hours), { cls: i === 0 ? 'primary' : '', id: `${id}-${i}` });
            if (o.disabled) b.setAttribute('disabled', '');
            return b;
          }),
        ),
        h('div', { class: 'dialog-foot' }, button(t('sleep.cancel'), () => onPick(null), { cls: 'small' })),
      ),
    );
    root.appendChild(this.el);
  }
  remove(): void {
    this.el.remove();
  }
}

// ---------------------------------------------------------------- notes
/** A found note, letter or wall scribble (environmental storytelling). */
export class NoteUi {
  readonly el: HTMLElement;
  constructor(root: HTMLElement, title: string, body: string, onClose: () => void) {
    this.el = h(
      'div',
      { class: 'screen dim', id: 'note' },
      h('div', { class: 'panel dialog note' }, h('h2', null, title), h('pre', { class: 'note-text' }, body), h('div', { class: 'dialog-foot' }, button(t('note.close'), onClose, { cls: 'primary', id: 'note-close' }))),
    );
    root.appendChild(this.el);
  }
  remove(): void {
    this.el.remove();
  }
}

// ---------------------------------------------------------------- death
export class DeathUi {
  readonly el: HTMLElement;
  constructor(root: HTMLElement, drowned: boolean, onLoad: () => void, onMenu: () => void) {
    this.el = h(
      'div',
      { class: 'screen death', id: 'death' },
      h(
        'div',
        { class: 'death-box' },
        h('h1', null, t('death.title')),
        h('p', null, drowned ? t('death.drowned') : t('death.killed')),
        h('div', { class: 'dialog-foot' }, button(t('death.load'), onLoad, { cls: 'primary', id: 'death-load' }), button(t('death.menu'), onMenu)),
      ),
    );
    root.appendChild(this.el);
  }
  remove(): void {
    this.el.remove();
  }
}
