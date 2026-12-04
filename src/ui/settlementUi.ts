/**
 * Settlement UI: the "Byar" tab in Vågen (every settlement's numbers, repairs,
 * requests, quarrels, settlers and their jobs) and the settler panel you get
 * when talking to a settler.
 */
import { h, button, clear } from './dom';
import { t, tr } from '../i18n';
import type { GameStateData, SettlerState } from '../state/GameState';
import type { SettlerJob } from '../data/types';
import { SETTLEMENT, LOCATION, SETTLEMENT_DEFS, ITEM } from '../data';
import { owned, ensure, residents, stats, repairCost, canRunRoute, SETTLER_JOBS, findSettler, isOwned } from '../game/settlementSim';
import { count } from '../game/inventory';

export interface SettlementUiHost {
  state: GameStateData;
  assign(id: string, job: SettlerJob, route?: string): void;
  move(id: string, to: string): void;
  repair(sid: string): void;
  give(sid: string): void;
  calm(sid: string): void;
  /** Chance (0–1) that a calming word works. */
  calmChance(): number;
}

const calmChance = (host: SettlementUiHost) => `${Math.round(host.calmChance() * 100)}%`;

const place = (sid: string) => tr(`locations.${SETTLEMENT.get(sid)?.location ?? sid}.name`);
const trait = (x: SettlerState) => x.traits.map((k) => tr(`settlement.traits.${k}.name`)).join(', ');

function costText(c: Record<string, number | undefined>): string {
  return Object.entries(c)
    .map(([k, v]) => `${tr(`components.${k}`)} ${v}`)
    .join(', ');
}

/** Job buttons (and route/move choices) for one settler. */
function settlerControls(host: SettlementUiHost, sid: string, x: SettlerState, rerender: () => void): HTMLElement {
  const s = host.state;
  const jobs = h(
    'div',
    { class: 'tabs settler-jobs' },
    ...SETTLER_JOBS.filter((j) => j !== 'route').map((j) =>
      button(
        tr(`settlement.jobs.${j}`),
        () => {
          host.assign(x.id, j);
          rerender();
        },
        { cls: `small ${x.job === j ? 'active' : ''}`, id: `job-${x.id}-${j}` },
      ),
    ),
  );
  const others = owned(s).filter((d) => d.id !== sid);
  const route = h('div', { class: 'tabs settler-route' });
  if (canRunRoute(s, x) && others.length)
    for (const d of others)
      route.appendChild(
        button(
          t('settlementUi.route', { s: place(d.id) }),
          () => {
            host.assign(x.id, 'route', d.id);
            rerender();
          },
          { cls: `small ${x.job === 'route' && x.route === d.id ? 'active' : ''}` },
        ),
      );
  else route.appendChild(h('small', { class: 'dim' }, t('settlementUi.noRoute')));
  const move = h('div', { class: 'tabs settler-move' });
  for (const d of others)
    move.appendChild(
      button(t('settlementUi.move', { s: place(d.id) }), () => {
        host.move(x.id, d.id);
        rerender();
      }, { cls: 'small' }),
    );
  return h('div', { class: 'settler-ctl' }, jobs, route, others.length ? move : null);
}

/** The settler whose job buttons are shown in the Byar tab. */
let expanded: string | null = null;

/** The Byar tab. */
export function renderSettlements(host: SettlementUiHost, rerender: () => void): HTMLElement {
  const s = host.state;
  const root = h('div', { class: 'settlements' });
  const mine = owned(s);
  if (!mine.length) root.appendChild(h('p', null, t('settlementUi.none')));
  for (const d of mine) {
    const st = ensure(s, d.id);
    const x = stats(s, d.id);
    const box = h('div', { class: 'settlement-box', id: `settlement-${d.id}` });
    box.appendChild(h('h3', null, place(d.id)));
    if (st.attack) box.appendChild(h('div', { class: 'kv bad' }, t('settlementUi.attack', { s: place(d.id) })));
    const kv = (label: string, cls = '') => h('div', { class: `kv ${cls}` }, label);
    box.appendChild(
      h(
        'div',
        { class: 'pip-cols' },
        h(
          'div',
          { class: 'pip-col' },
          kv(t('settlementUi.settlers', { n: x.settlers, max: d.maxSettlers })),
          kv(t('settlementUi.food', { have: x.food, use: x.foodUse, stock: Math.floor(st.food) }), x.food < x.foodUse && st.food < 1 ? 'bad' : ''),
          kv(t('settlementUi.water', { have: x.water, use: x.waterUse, stock: Math.floor(st.water) }), x.water < x.waterUse && st.water < 1 ? 'bad' : ''),
          kv(t('settlementUi.power', { have: x.power, need: x.powerNeed }), x.power < x.powerNeed ? 'bad' : ''),
        ),
        h(
          'div',
          { class: 'pip-col' },
          kv(t('settlementUi.defense', { n: x.defense })),
          kv(t('settlementUi.beds', { n: x.beds }), x.beds < x.settlers ? 'bad' : ''),
          kv(t('settlementUi.happiness', { n: x.happiness }), x.happiness < 30 ? 'bad' : x.happiness >= 70 ? 'good' : ''),
          x.income ? kv(t('settlementUi.income', { n: x.income })) : null,
        ),
      ),
    );
    if (st.damaged.length) {
      const c = repairCost(s, d.id);
      box.appendChild(
        h(
          'div',
          { class: 'kv bad' },
          h('span', null, `${t('settlementUi.damaged', { n: st.damaged.length })} · ${t('settlementUi.repairNeed', { c: costText(c) })}`),
          button(t('settlementUi.repair'), () => {
            host.repair(d.id);
            rerender();
          }, { cls: 'small', id: `repair-${d.id}` }),
        ),
      );
    }
    if (st.request) {
      const who = findSettler(s, st.request.settler)?.settler.name ?? '';
      const have = count(s.inventory, st.request.item) >= st.request.count;
      box.appendChild(
        h(
          'div',
          { class: 'kv' },
          h('span', null, t('settlementUi.request', { n: who, x: st.request.count, item: tr(`items.${st.request.item}.name`) })),
          button(t('settlementUi.give'), () => {
            host.give(d.id);
            rerender();
          }, { cls: 'small', disabled: !have, id: `give-${d.id}` }),
        ),
      );
    }
    if (st.conflict) {
      const a = findSettler(s, st.conflict.a)?.settler.name ?? '',
        b = findSettler(s, st.conflict.b)?.settler.name ?? '';
      box.appendChild(
        h(
          'div',
          { class: 'kv bad' },
          h('span', null, t('settlementUi.conflict', { n: a, m: b })),
          button(t('settlementUi.calm', { c: calmChance(host) }), () => {
            host.calm(d.id);
            rerender();
          }, { cls: 'small', disabled: !!st.conflict.tried, id: `calm-${d.id}` }),
        ),
      );
    }
    // People
    const people = h('div', { class: 'settler-list' }, h('h4', null, t('settlementUi.jobsHead')));
    for (const r of residents(s, d.id)) people.appendChild(h('div', { class: 'kv' }, h('span', null, tr(`npcs.${r}.name`)), h('small', { class: 'dim' }, t('settlementUi.resident'))));
    for (const p of st.settlers) {
      const row = h(
        'div',
        { class: 'settler-row' },
        h(
          'div',
          { class: 'kv' },
          h('span', null, h('b', null, p.name), ` · ${tr(`settlement.specs.${p.spec}.name`)} · ${trait(p)}`),
          h('small', { class: p.happiness < 30 ? 'bad' : p.happiness >= 70 ? 'good' : '' }, `${Math.round(p.happiness)}% · ${p.job === 'route' && p.route ? t('settlementUi.route', { s: place(p.route) }) : tr(`settlement.jobs.${p.job}`)}`),
        ),
      );
      row.addEventListener('click', (ev) => {
        if ((ev.target as HTMLElement).closest('button')) return;
        expanded = expanded === p.id ? null : p.id;
        rerender();
      });
      row.classList.add('clickable');
      if (expanded === p.id) row.appendChild(settlerControls(host, d.id, p, rerender));
      people.appendChild(row);
    }
    box.appendChild(people);
    if (st.log.length) {
      const log = h('div', { class: 'settlement-log' }, h('h4', null, t('settlementUi.log')));
      for (const e of st.log.slice(-5).reverse()) log.appendChild(h('div', { class: 'kv dim' }, eventText(e.key, e.params)));
      box.appendChild(log);
    }
    root.appendChild(box);
  }
  const unclaimed = SETTLEMENT_DEFS.filter((d) => !isOwned(s, d.id) && s.world.discovered?.includes?.(d.location));
  if (unclaimed.length) root.appendChild(h('div', { class: 'settlement-box' }, h('h4', null, t('settlementUi.unclaimed')), ...unclaimed.map((d) => h('div', { class: 'kv dim' }, place(d.id)))));
  return root;
}

/** A settlement event as text (place, item and settlement names filled in). */
export function eventText(key: string, params: Record<string, string | number> = {}): string {
  const p: Record<string, string | number> = { ...params };
  if (typeof p.s === 'string') p.s = tr(`locations.${p.s}.name`);
  if (typeof p.m === 'string' && LOCATION.has(p.m)) p.m = tr(`locations.${p.m}.name`);
  if (typeof p.item === 'string') p.item = ITEM.has(p.item) ? tr(`items.${p.item}.name`) : tr(`build.${p.item}.name`);
  return tr(`settlement.events.${key}`, p);
}

/** Talking to a settler: who they are, what they think, and what they should do. */
export class SettlerUi {
  readonly el: HTMLElement;
  private body: HTMLElement;
  constructor(
    root: HTMLElement,
    private host: SettlementUiHost,
    readonly id: string,
    private bark: string,
    private onClose: () => void,
    /** Open the settlement market (settlers working the shop). */
    private onTrade?: () => void,
  ) {
    this.body = h('div', { class: 'settler-body' });
    this.el = h('div', { class: 'screen dim', id: 'settler' }, h('div', { class: 'panel dialog settler-panel' }, this.body, h('div', { class: 'dialog-foot' }, button(t('dialogue.end'), onClose, { cls: 'primary', id: 'settler-close' }))));
    root.appendChild(this.el);
    this.render();
  }

  render(): void {
    clear(this.body);
    const f = findSettler(this.host.state, this.id);
    if (!f) return this.onClose();
    const x = f.settler;
    this.body.appendChild(h('h2', null, x.name));
    this.body.appendChild(h('div', { class: 'kv' }, h('span', null, `${tr(`settlement.specs.${x.spec}.name`)} · ${place(f.sid)}`), h('b', null, `${Math.round(x.happiness)}%`)));
    this.body.appendChild(h('p', { class: 'settler-bark' }, `”${this.bark}”`));
    for (const k of x.traits) this.body.appendChild(h('div', { class: 'kv' }, h('b', null, tr(`settlement.traits.${k}.name`)), h('small', null, tr(`settlement.traits.${k}.desc`))));
    this.body.appendChild(h('small', { class: 'dim' }, tr(`settlement.specs.${x.spec}.desc`)));
    this.body.appendChild(h('h4', null, t('settlementUi.job')));
    this.body.appendChild(settlerControls(this.host, f.sid, x, () => this.render()));
    if (x.job === 'shop' && this.onTrade) this.body.appendChild(button(t('settlementUi.trade'), this.onTrade, { cls: 'primary', id: 'settler-trade' }));
    const st = ensure(this.host.state, f.sid);
    if (st.request?.settler === x.id) {
      const have = count(this.host.state.inventory, st.request.item) >= st.request.count;
      this.body.appendChild(
        h(
          'div',
          { class: 'kv' },
          h('span', null, t('settlementUi.request', { n: x.name, x: st.request.count, item: tr(`items.${st.request.item}.name`) })),
          button(t('settlementUi.give'), () => {
            this.host.give(f.sid);
            this.render();
          }, { cls: 'small', disabled: !have, id: 'settler-give' }),
        ),
      );
    }
  }

  remove(): void {
    this.el.remove();
  }
}
