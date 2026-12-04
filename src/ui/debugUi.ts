/**
 * Debug panel (F9, or three quick taps on the HUD clock): teleport, god mode,
 * items, caps and XP, tide and time, storms, and jumping to a quest stage.
 * Everything goes through DebugHost so the game logic stays in Game.ts.
 */
import { h, button, clear, toggle, row } from './dom';
import { t, tr } from '../i18n';
import { ITEMS_LIST, LOCATION, QUEST } from '../data';
import type { GameStateData } from '../state/GameState';

export interface DebugHost {
  state: GameStateData;
  god: boolean;
  setGod(on: boolean): void;
  teleport(location: string): void;
  give(item: string, n: number): boolean;
  caps(n: number): void;
  xp(n: number): void;
  heal(): void;
  skipTo(kind: 'low' | 'high'): void;
  advance(hours: number): void;
  storm(on: boolean): void;
  stormy(): boolean;
  setStage(quest: string, stage: number): void;
  complete(quest: string): void;
  close(): void;
}

const name = (key: string, fallback: string) => {
  const s = tr(key);
  return s === key ? fallback : s;
};

export class DebugUi {
  readonly el: HTMLElement;
  private body: HTMLElement;
  private loc = '';
  private item = '';
  private quest = '';

  constructor(
    root: HTMLElement,
    private host: DebugHost,
  ) {
    this.body = h('div', { class: 'debug-body' });
    this.el = h('div', { class: 'screen dim', id: 'debug' }, h('div', { class: 'panel dialog debug-panel' }, h('h2', null, t('debug.title')), h('small', { class: 'dim' }, t('debug.note')), this.body, h('div', { class: 'dialog-foot' }, button(t('debug.close'), () => host.close(), { cls: 'primary', id: 'debug-close' }))));
    root.appendChild(this.el);
    this.loc = [...LOCATION.keys()][0] ?? '';
    this.quest = host.state.trackedQuest ?? [...QUEST.keys()][0] ?? '';
    this.render();
  }

  private render(): void {
    const host = this.host;
    const s = host.state;
    clear(this.body);
    this.body.append(
      row(t('debug.god'), toggle(host.god, (v) => host.setGod(v), [t('debug.on'), t('debug.off')])),
      h('div', { class: 'debug-row' }, button(t('debug.caps'), () => host.caps(1000), { cls: 'small', id: 'debug-caps' }), button(t('debug.xp'), () => host.xp(1000), { cls: 'small', id: 'debug-xp' }), button(t('debug.heal'), () => host.heal(), { cls: 'small', id: 'debug-heal' })),
    );

    // Teleport: every location, by name.
    const locs = [...LOCATION.keys()].map((id) => ({ id, name: name(`locations.${id}.name`, id) })).sort((a, b) => a.name.localeCompare(b.name, 'sv'));
    const locSel = h('select', { class: 'select', id: 'debug-loc' }, ...locs.map((o) => h('option', { value: o.id, selected: o.id === this.loc }, o.name)));
    locSel.addEventListener('change', () => (this.loc = locSel.value));
    this.body.append(h('h4', null, t('debug.teleport')), h('div', { class: 'debug-row' }, locSel, button(t('debug.go'), () => host.teleport(this.loc), { cls: 'small', id: 'debug-go' })));

    // Items: type a name or id; the list suggests both.
    const list = h('datalist', { id: 'debug-items' }, ...ITEMS_LIST.map((it) => h('option', { value: it.id }, name(`items.${it.id}.name`, it.id))));
    const itemIn = h('input', { class: 'input', id: 'debug-item', list: 'debug-items', value: this.item, placeholder: 'w_smg' });
    itemIn.addEventListener('input', () => (this.item = itemIn.value.trim()));
    const countIn = h('input', { class: 'input small', id: 'debug-count', type: 'number', min: '1', value: '1' });
    this.body.append(h('h4', null, t('debug.give')), list, h('div', { class: 'debug-row' }, itemIn, countIn, button(t('debug.giveBtn'), () => host.give(this.item, Math.max(1, Number(countIn.value) || 1)), { cls: 'small', id: 'debug-give' })));

    // Time and tide.
    this.body.append(
      h('h4', null, t('debug.time')),
      h(
        'div',
        { class: 'debug-row' },
        button(t('debug.low'), () => host.skipTo('low'), { cls: 'small', id: 'debug-low' }),
        button(t('debug.high'), () => host.skipTo('high'), { cls: 'small', id: 'debug-high' }),
        button(t('debug.hour'), () => host.advance(1), { cls: 'small' }),
        button(t('debug.sixHours'), () => host.advance(6), { cls: 'small' }),
      ),
      row(t('debug.storm'), toggle(host.stormy(), (v) => host.storm(v), [t('debug.on'), t('debug.off')])),
    );

    // Quests: pick one, then a stage.
    const quests = [...QUEST.values()].map((q) => ({ id: q.id, name: `${name(`quests.${q.id}.title`, q.id)}${s.quests[q.id] ? ` (${t(`debug.status.${s.quests[q.id]!.status}` as 'debug.status.active')})` : ''}` })).sort((a, b) => a.name.localeCompare(b.name, 'sv'));
    const qSel = h('select', { class: 'select', id: 'debug-quest' }, ...quests.map((o) => h('option', { value: o.id, selected: o.id === this.quest }, o.name)));
    qSel.addEventListener('change', () => {
      this.quest = qSel.value;
      this.render();
    });
    const def = QUEST.get(this.quest);
    const cur = s.quests[this.quest]?.stage;
    const stSel = h('select', { class: 'select', id: 'debug-stage' }, ...(def?.stages ?? []).map((st) => h('option', { value: String(st.n), selected: st.n === cur }, `${st.n} · ${name(`quests.${this.quest}.s${st.n}`, '').slice(0, 60)}`)));
    this.body.append(
      h('h4', null, t('debug.quest')),
      qSel,
      h(
        'div',
        { class: 'debug-row' },
        stSel,
        button(t('debug.setStage'), () => {
          host.setStage(this.quest, Number(stSel.value));
          this.render();
        }, { cls: 'small', id: 'debug-stage-go' }),
        button(t('debug.complete'), () => {
          host.complete(this.quest);
          this.render();
        }, { cls: 'small' }),
      ),
    );
  }

  remove(): void {
    this.el.remove();
  }
}
