/**
 * "Vågen" – the wrist handheld (Pip-Boy equivalent). Tabs:
 * Status · Förråd · Dagbok · Karta · Radio · Data.
 * Pure DOM; all actions go through PipHost so game rules stay in Game.
 */
import { h, button, clear } from './dom';
import { renderSettlements, type SettlementUiHost } from './settlementUi';
import { t, tr } from '../i18n';
import type { GameStateData, AttributeId, ItemStack } from '../state/GameState';
import { ATTRIBUTES } from '../state/GameState';
import { ITEM, WEAPON, QUEST, PERKS, PERK, MOD } from '../data';
import { perkAvailability, effectiveWeapon, DAMAGE_TYPES, type Derived } from '../game/stats';
import { LOCATIONS, BLOCK } from '../data/locations';
import type { ItemCategory } from '../data/types';
import { weight, carryCapacity } from '../game/inventory';
import { taggedIn, toggleTag, magazineProgress } from '../game/loot';
import { xpForLevel } from '../game/combat';
import { tideTable, tideLevel, tidePhase, clockString, dayOf } from '../game/time';
import type { QuestEngine } from '../game/quests';
import { blockExists, lagoonAt } from '../world/City';
import { ZONES } from '../data/zones';
import type { TravelBlock } from '../game/travel';

import { reputation } from '../game/rules';
import { questParams } from '../game/radiant';

export type PipTab = 'status' | 'inventory' | 'journal' | 'map' | 'settle' | 'radio' | 'data';
const TABS: PipTab[] = ['status', 'inventory', 'journal', 'map', 'settle', 'radio', 'data'];

export interface PipHost extends SettlementUiHost {
  state: GameStateData;
  quests: QuestEngine;
  use(id: string): void;
  /** Toggle a weapon stack equipped / unequipped. */
  equip(st: ItemStack): void;
  /** Toggle wearing an apparel stack. */
  wear(st: ItemStack): void;
  drop(st: ItemStack): void;
  scrap(id: string): void;
  takePerk(id: string): void;
  raise(a: AttributeId): void;
  derived(): Derived;
  hpMax(): { base: number; effective: number };
  close(): void;
  player(): { x: number; z: number; yaw: number };
  questTarget(): [number, number, number] | null;
  boat(): { x: number; z: number; yaw: number };
  /** Fast-travel destinations with distance and why (if) they're blocked. */
  travel(): { id: string; dist: number; block: TravelBlock | null; byBoat: boolean }[];
  fastTravel(id: string): void;
  /** Climb out of the deep-sea suit. */
  suitExit(): void;
  /** Trade routes (dock to dock) and their caravans' positions. */
  caravans(): { a: [number, number]; b: [number, number]; at: [number, number] }[];
}

const CATS: (ItemCategory | 'all')[] = ['all', 'weapon', 'apparel', 'aid', 'thrown', 'ammo', 'junk', 'component', 'misc', 'quest'];

export class Pip {
  readonly el: HTMLElement;
  private body: HTMLElement;
  private tabBar: HTMLElement;
  tab: PipTab = 'status';
  private cat: ItemCategory | 'all' = 'all';
  private selected: ItemStack | null = null;
  private statusTab: 'overview' | 'perks' = 'overview';
  private perkSel: string | null = null;
  private logSel: string | null = null;
  private selectedQuest: string | null = null;
  private zoom = 1.6;

  constructor(
    root: HTMLElement,
    private host: PipHost,
  ) {
    this.tabBar = h('div', { class: 'tabs pip-tabs' });
    this.body = h('div', { class: 'pip-body scroll' });
    const head = h(
      'div',
      { class: 'pip-head' },
      h('span', { class: 'pip-title' }, t('pip.title')),
      h('span', { class: 'pip-clock', id: 'pip-clock' }),
      button('✕', () => host.close(), { cls: 'small', id: 'pip-close' }),
    );
    this.el = h('div', { class: 'screen pip-screen', id: 'pip' }, h('div', { class: 'panel pip' }, head, this.tabBar, this.body));
    root.appendChild(this.el);
    this.render();
  }

  setTab(tab: PipTab): void {
    this.tab = tab;
    this.render();
  }

  cycleTab(dir: number): void {
    const i = TABS.indexOf(this.tab);
    this.setTab(TABS[(i + dir + TABS.length) % TABS.length]!);
  }

  render(): void {
    const s = this.host.state;
    const clock = this.el.querySelector('#pip-clock');
    if (clock) clock.textContent = `${t('time.day', { n: dayOf(s.world.time) })} · ${clockString(s.world.time)}`;
    clear(this.tabBar);
    for (const tab of TABS) this.tabBar.appendChild(button(t(`pip.tabs.${tab}`), () => this.setTab(tab), { cls: `small ${tab === this.tab ? 'active' : ''}`, id: `pip-tab-${tab}` }));
    clear(this.body);
    switch (this.tab) {
      case 'status':
        return this.status();
      case 'inventory':
        return this.inventory();
      case 'journal':
        return this.journal();
      case 'map':
        return this.map();
      case 'settle':
        this.body.appendChild(renderSettlements(this.host, () => this.render()));
        return;
      case 'radio':
        this.body.appendChild(h('div', { class: 'radio' }, h('div', { class: 'radio-wave' }), h('p', null, t('pip.radioNone'))));
        return;
      case 'data':
        return this.data();
    }
  }

  private status(): void {
    this.body.appendChild(
      h(
        'div',
        { class: 'tabs' },
        button(t('perksUi.overview'), () => ((this.statusTab = 'overview'), this.render()), { cls: `small ${this.statusTab === 'overview' ? 'active' : ''}`, id: 'pip-st-overview' }),
        button(`${t('perksUi.tab')}${this.host.state.player.perkPoints > 0 ? ` (${this.host.state.player.perkPoints})` : ''}`, () => ((this.statusTab = 'perks'), this.render()), { cls: `small ${this.statusTab === 'perks' ? 'active' : ''} ${this.host.state.player.perkPoints > 0 ? 'attn' : ''}`, id: 'pip-st-perks' }),
      ),
    );
    if (this.statusTab === 'perks') return this.perkBoard();
    const s = this.host.state;
    const p = s.player;
    const d = this.host.derived();
    const hp = this.host.hpMax();
    const next = xpForLevel(p.level + 1);
    const left = h(
      'div',
      { class: 'pip-col' },
      h('h3', null, p.name),
      h('div', { class: 'kv' }, t('pip.level', { n: p.level })),
      h('div', { class: 'kv' }, t('pip.xp', { xp: Math.floor(p.xp), next })),
      h('div', { class: 'kv' }, t('pip.hp', { hp: Math.round(p.hp), max: Math.round(hp.effective) })),
      h('div', { class: 'kv tox' }, t('pip.toxin', { n: Math.round(p.toxin) })),
      h('div', { class: 'kv' }, t('pip.caps', { n: s.caps })),
      h('div', { class: 'kv' }, t('pip.weight', { w: weight(s.inventory).toFixed(1), max: carryCapacity(s) })),
      h('div', { class: `kv ${p.perkPoints ? 'attn' : ''}` }, t('perksUi.points', { n: p.perkPoints })),
      s.suit?.wearing ? h('div', { class: 'kv' }, h('span', null, t('suit.ui.core', { n: Math.round(s.suit.core) })), button(t('suit.ui.exit'), () => this.host.suitExit(), { cls: 'small', id: 'pip-suit-exit' })) : null,
    );
    const attrs = h(
      'div',
      { class: 'pip-col' },
      ...ATTRIBUTES.map((a: AttributeId) => {
        const bonus = d.attrs[a] - p.attributes[a];
        const row = h('div', { class: 'attr' }, h('b', null, `${t(`attr.${a}`)} ${p.attributes[a]}`, bonus ? h('span', { class: bonus > 0 ? 'good' : 'bad' }, ` (${bonus > 0 ? '+' : ''}${bonus})`) : null), h('small', null, t(`attrDesc.${a}`)));
        if (p.perkPoints > 0 && p.attributes[a] < 10) row.appendChild(button(t('perksUi.raise', { attr: t(`attr.${a}`) }), () => this.act(() => this.host.raise(a)), { cls: 'small', id: `pip-raise-${a}` }));
        return row;
      }),
    );
    const limbs = h(
      'div',
      { class: 'pip-col' },
      h('h4', null, t('perksUi.limbs')),
      ...(Object.entries(p.limbs) as [keyof typeof p.limbs, number][]).map(([k, v]) => h('div', { class: `kv ${v <= 0 ? 'bad' : ''}` }, h('span', null, t(`perksUi.limb.${k}`)), h('b', null, v <= 0 ? t('perksUi.limbHurt') : `${Math.round(v * 100)}%`))),
      h('h4', null, t('perksUi.resist')),
      ...DAMAGE_TYPES.map((ty) => h('div', { class: 'kv' }, h('span', null, tr(`dmgType.${ty}`)), h('b', null, String(Math.round(d.dr[ty]))))),
      h('h4', null, t('perksUi.buffs')),
      ...(p.buffs.length ? p.buffs.map((b) => h('div', { class: 'kv good' }, h('span', null, tr(`buffs.${b.id}`)), h('b', null, `${Math.ceil(b.t)} s`))) : [h('div', { class: 'dim' }, t('perksUi.none'))]),
    );
    const facs = h(
      'div',
      { class: 'pip-col' },
      h('h4', null, t('pip.factions')),
      ...Object.entries(s.factions).map(([f, v]) =>
        h(
          'div',
          { class: 'rep', title: tr(`factionInfo.${f}`) },
          h('div', { class: `kv rep-${reputation(v)}` }, h('span', null, tr(`factions.${f}`)), h('b', null, t(`pip.rep.${reputation(v)}`))),
          h('div', { class: 'rep-bar' }, h('i', { style: `left:${50 + Math.min(0, v) / 2}%;width:${Math.abs(v) / 2}%`, class: v < 0 ? 'neg' : '' })),
        ),
      ),
      h('div', { class: 'dim small' }, t('factionInfo.hint')),
      h('h4', null, t('pip.companions')),
      ...(Object.entries(s.companions).filter(([, c]) => c.recruited || c.left).length
        ? Object.entries(s.companions)
            .filter(([, c]) => c.recruited || c.left)
            .map(([id, c]) => {
              const status = c.left && !c.active ? 'left' : c.active ? (c.waiting ? 'waiting' : 'active') : 'home';
              return h(
                'div',
                { class: 'rep' },
                h('div', { class: `kv ${status === 'left' ? 'bad' : status === 'active' ? 'good' : ''}` }, h('span', null, `${tr(`npcs.${id}.name`)}${c.perk ? ' ★' : ''}`), h('b', null, t(`pip.compStatus.${status}`))),
                h('div', { class: 'rep-bar' }, h('i', { style: `left:${50 + Math.min(0, c.affinity) / 2}%;width:${Math.abs(c.affinity) / 2}%`, class: c.affinity < 0 ? 'neg' : '' })),
              );
            })
        : [h('div', { class: 'dim' }, t('perksUi.none'))]),
    );
    this.body.appendChild(h('div', { class: 'pip-grid' }, left, attrs, limbs, facs));
  }

  private perkBoard(): void {
    const s = this.host.state;
    const p = s.player;
    this.body.appendChild(h('div', { class: `kv ${p.perkPoints ? 'attn' : 'dim'}` }, t('perksUi.points', { n: p.perkPoints })));
    const board = h('div', { class: 'perk-board' });
    for (const a of ATTRIBUTES) {
      const col = h('div', { class: 'perk-col' }, h('div', { class: 'perk-attr' }, `${t(`attr.${a}`)} ${p.attributes[a]}`));
      for (const pk of PERKS.filter((x) => x.attr === a).sort((x, y) => x.row - y.row)) {
        const rank = p.perks[pk.id] ?? 0;
        const av = perkAvailability(s, pk.id);
        const cell = button('', () => ((this.perkSel = pk.id), this.render()), { cls: `small perk ${rank ? 'has' : ''} ${av === 'ok' ? 'avail' : ''} ${av === 'attr' ? 'locked' : ''} ${this.perkSel === pk.id ? 'active' : ''}`, id: `perk-${pk.id}` });
        cell.textContent = '';
        cell.append(h('span', { class: 'perk-row' }, String(pk.row)), h('span', { class: 'perk-name' }, tr(`perks.${pk.id}.name`)), h('span', { class: 'perk-dots' }, '●'.repeat(rank) + '○'.repeat(pk.ranks.length - rank)));
        col.appendChild(cell);
      }
      board.appendChild(col);
    }
    this.body.appendChild(board);
    const id = this.perkSel;
    const pk = id ? PERK.get(id) : undefined;
    if (!pk) return;
    const rank = p.perks[pk.id] ?? 0;
    const av = perkAvailability(s, pk.id);
    const det = h('div', { class: 'perk-detail' }, h('h3', null, `${tr(`perks.${pk.id}.name`)} – ${t('perksUi.rank', { r: rank, max: pk.ranks.length })}`));
    pk.ranks.forEach((r, i) => det.appendChild(h('p', { class: i < rank ? 'good' : i === rank ? '' : 'dim' }, `${i + 1}. ${tr(`perks.${pk.id}.r${i + 1}`)}${r.level > 1 ? ` (${t('pip.level', { n: r.level })})` : ''}`)));
    if (av === 'maxed') det.appendChild(h('p', { class: 'good' }, t('perksUi.maxed')));
    else if (av === 'attr') det.appendChild(h('p', { class: 'bad' }, t('perksUi.reqAttr', { attr: t(`attr.${pk.attr}`), n: pk.row })));
    else if (av === 'level') det.appendChild(h('p', { class: 'bad' }, t('perksUi.reqLevel', { r: rank + 1, n: pk.ranks[rank]!.level })));
    det.appendChild(button(t('perksUi.take'), () => this.act(() => this.host.takePerk(pk.id)), { cls: 'small primary', disabled: av !== 'ok', id: 'perk-take' }));
    this.body.appendChild(det);
  }

  private data(): void {
    const s = this.host.state;
    const prog = magazineProgress(s).filter((m) => m.read > 0);
    const mags = h('div', { class: 'mags' }, h('div', { class: 'sect' }, t('pip.magazines')));
    if (!prog.length) mags.appendChild(h('p', { class: 'dim' }, t('pip.magNone')));
    for (const m of prog)
      mags.appendChild(h('div', { class: 'kv' }, h('span', null, `${tr(`magazines.${m.series}.name`)} – ${t('pip.magProgress', { n: m.read, of: m.of })}`), h('b', null, tr(`magazines.${m.series}.bonus`))));
    this.body.appendChild(mags);
    const logs = Object.keys(s.world.flags)
      .filter((k) => k.startsWith('log:') && s.world.flags[k])
      .map((k) => k.slice(4));
    if (!logs.length) {
      this.body.appendChild(h('p', { class: 'dim' }, t('pip.noLogs')));
      return;
    }
    const list = h('div', { class: 'inv-list' });
    for (const l of logs) {
      const { title, source } = logText(l);
      const row = h('div', { class: `inv-row ${this.logSel === l ? 'sel' : ''}` }, h('span', { class: 'ic' }, l.startsWith('@') ? '✎' : '▤'), h('span', { class: 'nm' }, title), h('span', { class: 'wt dim' }, source));
      row.addEventListener('click', () => ((this.logSel = l), this.render()));
      list.appendChild(row);
    }
    const det = h('div', { class: 'inv-detail' });
    if (this.logSel) {
      const { title, body } = logText(this.logSel);
      det.append(h('h3', null, title), h('pre', { class: this.logSel.startsWith('@') ? 'note-text' : 'term-text' }, body));
    }
    this.body.appendChild(h('div', null, h('div', { class: 'sect' }, t('pip.logs')), h('div', { class: 'inv' }, list, det)));
  }

  private inventory(): void {
    const s = this.host.state;
    const cats = h('div', { class: 'tabs' }, ...CATS.map((c) => button(t(`pip.cat.${c}`), () => ((this.cat = c), this.render()), { cls: `small ${c === this.cat ? 'active' : ''}`, id: `pip-cat-${c}` })));
    const items = s.inventory.filter((st) => this.cat === 'all' || ITEM.get(st.id)?.category === this.cat).sort((a, b) => tr(`items.${a.id}.name`).localeCompare(tr(`items.${b.id}.name`), 'sv') || (b.eq ? 1 : 0) - (a.eq ? 1 : 0));
    if (this.selected && !s.inventory.includes(this.selected)) this.selected = s.inventory.find((x) => x.id === this.selected!.id) ?? null;
    const list = h('div', { class: 'inv-list' });
    for (const st of items) {
      const d = ITEM.get(st.id);
      if (!d) continue;
      const row = h(
        'div',
        { class: `inv-row ${this.selected === st ? 'sel' : ''} ${st.eq ? 'eq' : ''}`, 'data-item': st.id },
        h('span', { class: 'ic' }, d.icon ?? '·'),
        h('span', { class: 'nm' }, `${stackName(st)}${st.count > 1 ? ` (${st.count})` : ''}${st.mods ? ' ✚' : ''}${taggedIn(s, st.id).length ? ' ⌕' : ''}`),
        h('span', { class: 'wt' }, (d.weight * st.count).toFixed(1)),
      );
      row.addEventListener('click', () => {
        this.selected = st;
        this.render();
      });
      row.addEventListener('dblclick', () => this.primary(st));
      list.appendChild(row);
    }
    if (!items.length) list.appendChild(h('p', { class: 'dim' }, '—'));
    const detail = h('div', { class: 'inv-detail' });
    const st = this.selected;
    if (st) {
      const id = st.id;
      const d = ITEM.get(id)!;
      detail.appendChild(h('h3', null, stackName(st), st.eq ? h('span', { class: 'tag' }, ` ${t('perksUi.wearing')}`) : null));
      detail.appendChild(h('p', { class: 'desc' }, tr(`items.${id}.desc`)));
      const legId = st.legendary ?? (d.weapon ? WEAPON.get(d.weapon)?.legendary : undefined);
      if (legId) detail.appendChild(h('p', { class: 'desc legendary' }, `★ ${tr(`legendary.${legId}.name`)}: ${tr(`legendary.${legId}.desc`)}`));
      const stats: [string, string][] = [
        [t('pip.stats.weight'), d.weight.toFixed(1)],
        [t('pip.stats.value'), String(d.value)],
      ];
      if (d.weapon) {
        const w = effectiveWeapon(WEAPON.get(d.weapon)!, st.mods);
        stats.unshift([t('pip.stats.damage'), String(Math.round(w.damage))], [t('pip.stats.rate'), w.rate.toFixed(1)], [t('pip.stats.range'), `${Math.round(w.range)} m`], [t('pip.stats.type'), tr(`dmgType.${w.damageType}`)]);
        if (w.ammo) stats.push([t('pip.stats.mag'), String(w.magazine)], [t('pip.stats.ammo'), itemName(w.ammo)]);
      }
      if (d.apparel) {
        const dr: string[] = [];
        for (const ty of DAMAGE_TYPES) {
          let v = d.apparel.dr[ty] ?? 0;
          for (const m of Object.values(st.mods ?? {})) v += MOD.get(m)?.armor?.dr?.[ty] ?? 0;
          if (v) dr.push(`${tr(`dmgType.${ty}`)} ${v}`);
        }
        stats.unshift([t('pip.stats.dr'), dr.join(' · ') || '0']);
      }
      if (d.thrown) stats.unshift([t('pip.stats.damage'), String(d.thrown.damage)], [t('pip.stats.radius'), `${d.thrown.radius} m`], [t('pip.stats.type'), tr(`dmgType.${d.thrown.type}`)]);
      if (st.mods) stats.push([t('pip.stats.mods'), Object.values(st.mods).map((m) => tr(`mods.${m}.name`)).join(', ')]);
      if (d.components) stats.push([t('pip.scrap'), Object.entries(d.components).map(([c, n]) => `${s.player.tagged.includes(c) ? '⌕ ' : ''}${tr(`components.${c}`)} ×${n}`).join(', ')]);
      detail.appendChild(h('div', { class: 'stats' }, ...stats.map(([k, v]) => h('div', { class: 'kv' }, h('span', null, k), h('b', null, v)))));
      const acts = h('div', { class: 'acts' });
      if (d.weapon) acts.appendChild(button(st.eq === 'weapon' ? t('pip.unequip') : t('pip.equip'), () => this.act(() => this.host.equip(st)), { cls: 'small primary', id: 'pip-equip' }));
      if (d.apparel) acts.appendChild(button(st.eq ? t('pip.takeOff') : t('pip.wear'), () => this.act(() => this.host.wear(st)), { cls: 'small primary', id: 'pip-wear' }));
      if (d.use) acts.appendChild(button(t('pip.use'), () => this.act(() => this.host.use(id)), { cls: 'small primary', id: 'pip-use' }));
      if (d.magazine) {
        const read = s.player.read.includes(id);
        acts.appendChild(button(read ? t('pip.alreadyRead') : t('pip.read'), () => this.act(() => this.host.use(id)), { cls: 'small primary', disabled: read, id: 'pip-read' }));
      }
      const comps = d.componentOf ? [d.componentOf] : Object.keys(d.components ?? {});
      if (comps.length) {
        const tags = h('div', { class: 'tags', title: t('pip.tagHint') }, h('span', { class: 'dim' }, `${t('pip.tagFor')}: `));
        for (const c of comps) tags.appendChild(button(`${s.player.tagged.includes(c) ? '⌕ ' : ''}${tr(`components.${c}`)}`, () => this.act(() => toggleTag(s, c)), { cls: `small ${s.player.tagged.includes(c) ? 'active' : ''}` }));
        detail.appendChild(tags);
      }
      if (d.category === 'junk') acts.appendChild(button(t('pip.scrap'), () => this.act(() => this.host.scrap(id)), { cls: 'small' }));
      if (!d.questItem && !st.eq) acts.appendChild(button(t('pip.drop'), () => this.act(() => this.host.drop(st)), { cls: 'small' }));
      detail.appendChild(acts);
    }
    const foot = h('div', { class: 'inv-foot' }, t('pip.weight', { w: weight(s.inventory).toFixed(1), max: carryCapacity(s) }), ' · ', t('pip.caps', { n: s.caps }));
    this.body.appendChild(cats);
    this.body.appendChild(h('div', { class: 'inv' }, list, detail));
    this.body.appendChild(foot);
  }

  private primary(st: ItemStack): void {
    const d = ITEM.get(st.id);
    if (d?.weapon) this.act(() => this.host.equip(st));
    else if (d?.apparel) this.act(() => this.host.wear(st));
    else if (d?.use) this.act(() => this.host.use(st.id));
  }

  private act(f: () => void): void {
    f();
    this.render();
  }

  private journal(): void {
    const s = this.host.state;
    const q = this.host.quests;
    const ids = Object.keys(s.quests);
    if (!ids.length) {
      this.body.appendChild(h('p', { class: 'dim' }, t('pip.noQuests')));
      return;
    }
    const active = ids.filter((id) => s.quests[id]!.status === 'active');
    const done = ids.filter((id) => s.quests[id]!.status !== 'active');
    if (!this.selectedQuest || !s.quests[this.selectedQuest]) this.selectedQuest = s.trackedQuest ?? active[0] ?? ids[0]!;
    const list = h('div', { class: 'inv-list' });
    const section = (label: string, arr: string[]) => {
      if (!arr.length) return;
      list.appendChild(h('div', { class: 'sect' }, label));
      for (const id of arr) {
        const row = h('div', { class: `inv-row ${this.selectedQuest === id ? 'sel' : ''} ${s.trackedQuest === id ? 'eq' : ''}`, 'data-quest': id }, h('span', { class: 'ic' }, QUEST.get(id)?.type === 'main' ? '◆' : '◇'), h('span', { class: 'nm' }, tr(`quests.${id}.title`, questParams(s, id))));
        row.addEventListener('click', () => {
          this.selectedQuest = id;
          this.render();
        });
        list.appendChild(row);
      }
    };
    section(t('pip.active'), active);
    section(t('pip.completed'), done);
    const id = this.selectedQuest;
    const st = s.quests[id]!;
    const detail = h('div', { class: 'inv-detail' }, h('h3', null, tr(`quests.${id}.title`, questParams(s, id))), h('p', { class: 'desc' }, tr(`quests.${id}.desc`, questParams(s, id))));
    // Journal entries for reached stages.
    const def = QUEST.get(id);
    for (const sd of def?.stages ?? []) {
      if (sd.n > st.stage) break;
      detail.appendChild(h('p', { class: `entry ${sd.n === st.stage && st.status === 'active' ? 'cur' : ''}` }, tr(`quests.${id}.s${sd.n}`, questParams(s, id))));
    }
    if (st.status === 'completed') detail.appendChild(h('p', { class: 'entry done' }, tr(`quests.${id}.done`, questParams(s, id))));
    for (const o of q.objectives(id)) {
      const n = o.count && o.count > 1 ? ` (${Math.min(o.progress, o.count)}/${o.count})` : '';
      detail.appendChild(h('div', { class: `obj ${o.done ? 'done' : ''}` }, `${o.done ? '✓' : '◇'} ${tr(`quests.${id}.obj.${o.id}`, questParams(s, id))}${n}${o.optional ? ' ' + t('pip.optional') : ''}`));
    }
    if (st.status === 'active')
      detail.appendChild(
        h(
          'div',
          { class: 'acts' },
          button(s.trackedQuest === id ? t('pip.tracked') : t('pip.track'), () => {
            s.trackedQuest = id;
            this.render();
          }, { cls: 'small' }),
        ),
      );
    this.body.appendChild(h('div', { class: 'inv' }, list, detail));
  }

  private map(): void {
    const s = this.host.state;
    const time = s.world.time;
    const canvas = h('canvas', { class: 'map', width: '640', height: '640' });
    const wrap = h('div', { class: 'map-wrap' }, canvas, h('div', { class: 'map-zoom' }, button('+', () => ((this.zoom = Math.min(4, this.zoom * 1.4)), this.render()), { cls: 'small' }), button('−', () => ((this.zoom = Math.max(0.3, this.zoom / 1.4)), this.render()), { cls: 'small' })));
    // Tide table
    const level = tideLevel(time);
    // Fast travel list
    const dests = this.host.travel().sort((a, b) => a.dist - b.dist);
    const travel = h('div', { class: 'travel-list' }, h('h4', null, t('travel.title')), h('p', { class: 'dim small' }, t('travel.hint')));
    if (!dests.length) travel.appendChild(h('p', { class: 'dim' }, t('travel.none')));
    for (const d of dests) {
      const label = `${tr(`locations.${d.id}.name`)} · ${t('travel.dist', { d: Math.round(d.dist) })}`;
      const b = button(`${d.byBoat ? '⛵ ' : ''}${label}`, () => this.host.fastTravel(d.id), { cls: 'small', id: `ft-${d.id}`, disabled: !!d.block });
      if (d.block) b.title = t(`travel.block.${d.block}` as 'travel.block.here');
      travel.appendChild(b);
    }
    const worldBtn = button(this.zoom < 0.6 ? t('map.near') : t('map.world'), () => ((this.zoom = this.zoom < 0.6 ? 1.6 : 0.36), this.render()), { cls: 'small', id: 'map-world' });
    wrap.querySelector('.map-zoom')?.appendChild(worldBtn);
    canvas.addEventListener('click', (ev) => {
      const r = canvas.getBoundingClientRect();
      const px = ((ev.clientX - r.left) / r.width) * canvas.width,
        py = ((ev.clientY - r.top) / r.height) * canvas.height;
      const me = this.host.player();
      const scale = this.zoom * 0.75;
      let best: string | null = null,
        bd = 18;
      for (const d of dests) {
        const l = LOCATIONS.find((x) => x.id === d.id)!;
        const dd = Math.hypot(canvas.width / 2 + (l.pos[0] - me.x) * scale - px, canvas.height / 2 + (l.pos[2] - me.z) * scale - py);
        if (dd < bd && !d.block) {
          bd = dd;
          best = d.id;
        }
      }
      if (best) this.host.fastTravel(best);
    });
    const table = h('div', { class: 'tide-table' }, travel, h('h4', null, t('pip.tideTable')), h('div', { class: 'kv' }, t('pip.waterNow', { m: level.toFixed(1), phase: t(`hud.tide${cap(tidePhase(time))}` as 'hud.tideLow') })));
    for (const e of tideTable(time, 6)) table.appendChild(h('div', { class: `kv ${e.kind}` }, h('span', null, `${t(`pip.${e.kind}`)} · ${t('time.day', { n: dayOf(e.time) })} ${clockString(e.time)}`), h('b', null, t('pip.level_m', { m: e.level.toFixed(1) }))));
    // Tide curve
    const curve = h('canvas', { class: 'tide-curve', width: '300', height: '80' });
    table.appendChild(curve);
    this.body.appendChild(h('div', { class: 'map-grid' }, wrap, table));
    drawTideCurve(curve, time);
    this.drawMap(canvas);
  }

  private drawMap(c: HTMLCanvasElement): void {
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const s = this.host.state;
    const me = this.host.player();
    const W = c.width,
      H = c.height;
    const scale = this.zoom * 0.75; // px per metre
    const cx = me.x,
      cz = me.z;
    const X = (x: number) => W / 2 + (x - cx) * scale;
    const Y = (z: number) => H / 2 + (z - cz) * scale;
    ctx.fillStyle = '#0b2a30';
    ctx.fillRect(0, 0, W, H);
    // Grid of blocks
    const range = Math.ceil(W / scale / BLOCK / 2) + 1;
    const bi0 = Math.floor(cx / BLOCK) - range,
      bj0 = Math.floor(cz / BLOCK) - range;
    for (let i = bi0; i <= bi0 + range * 2; i++)
      for (let j = bj0; j <= bj0 + range * 2; j++) {
        if (!blockExists(i, j)) continue;
        const x0 = i * BLOCK + 6,
          z0 = j * BLOCK + 6;
        if (lagoonAt(x0 + 16, z0 + 16)) continue;
        ctx.fillStyle = '#2c4a4a';
        ctx.fillRect(X(x0), Y(z0), 32 * scale, 32 * scale);
        ctx.strokeStyle = '#3f6a66';
        ctx.strokeRect(X(x0) + 0.5, Y(z0) + 0.5, 32 * scale - 1, 32 * scale - 1);
      }
    // Zones: outlines with name and level band
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const zn of ZONES) {
      const x = X(zn.center[0]),
        y = Y(zn.center[1]),
        r = zn.radius * scale;
      if (x + r < 0 || y + r < 0 || x - r > W || y - r > H) continue;
      ctx.strokeStyle = zn.style.storm > 0 ? 'rgba(200,120,90,0.55)' : zn.style.toxic > 0.3 ? 'rgba(150,200,90,0.45)' : 'rgba(127,214,200,0.35)';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (scale < 0.5) {
        ctx.fillStyle = 'rgba(228,239,233,0.8)';
        ctx.fillText(tr(`zones.${zn.id}.name`), x, y - 4);
        ctx.fillStyle = 'rgba(143,176,170,0.9)';
        ctx.fillText(t('map.zoneLevels', { a: zn.levelRange[0], b: zn.levelRange[1] }), x, y + 12);
      }
    }
    // Trade routes and their caravans
    for (const r of this.host.caravans()) {
      ctx.strokeStyle = 'rgba(240,208,128,0.55)';
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(X(r.a[0]), Y(r.a[1]));
      ctx.lineTo(X(r.b[0]), Y(r.b[1]));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#f0d080';
      ctx.fillRect(X(r.at[0]) - 3, Y(r.at[1]) - 3, 6, 6);
    }
    // Skärvan
    const bt = this.host.boat();
    {
      const x = Math.max(8, Math.min(W - 8, X(bt.x))),
        y = Math.max(8, Math.min(H - 8, Y(bt.z)));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-bt.yaw);
      ctx.fillStyle = '#e8e8e0';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(4, 2);
      ctx.lineTo(3, 6);
      ctx.lineTo(-3, 6);
      ctx.lineTo(-4, 2);
      ctx.fill();
      ctx.restore();
    }
    // Locations
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const loc of LOCATIONS) {
      const known = s.world.discovered.includes(loc.id);
      const x = X(loc.pos[0]),
        y = Y(loc.pos[2]);
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      ctx.fillStyle = known ? '#7fd6c8' : 'rgba(127,214,200,0.25)';
      ctx.beginPath();
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x + 6, y);
      ctx.lineTo(x, y + 6);
      ctx.lineTo(x - 6, y);
      ctx.fill();
      if (known && loc.fastTravel) {
        ctx.strokeStyle = '#f0d080';
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (known && (scale >= 0.5 || loc.fastTravel)) {
        ctx.fillStyle = '#e4efe9';
        ctx.fillText(tr(`locations.${loc.id}.name`), x, y - 12);
      }
    }
    // Quest target
    const q = this.host.questTarget();
    if (q) {
      const x = X(q[0]),
        y = Y(q[2]);
      ctx.strokeStyle = '#f0a35a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(Math.max(10, Math.min(W - 10, x)), Math.max(10, Math.min(H - 10, y)), 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    // Player arrow (yaw 0 faces −Z = up)
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-me.yaw);
    ctx.fillStyle = '#f0a35a';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-7, 8);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#8fb0aa';
    ctx.textAlign = 'left';
    ctx.fillText(`${t('compass.n')} ↑`, 10, 18);
  }

  remove(): void {
    this.el.remove();
  }
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function itemName(id: string): string {
  return tr(`items.${id}.name`);
}

/** Name of a concrete stack: legendary drops get their effect as a prefix ("Tidvattnets jaktgevär ★"). */
export function stackName(st: { id: string; legendary?: string }): string {
  const base = itemName(st.id);
  if (!st.legendary) return base;
  return `${tr(`legendary.${st.legendary}.name`)} ${base.charAt(0).toLowerCase()}${base.slice(1)} ★`;
}

function drawTideCurve(c: HTMLCanvasElement, time: number): void {
  const ctx = c.getContext('2d');
  if (!ctx) return;
  const W = c.width,
    H = c.height;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, 0, W, H);
  const span = 24 * 3600;
  const y = (lv: number) => H / 2 - (lv - 0.3) * (H / 5.4);
  ctx.strokeStyle = '#6fd0ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= W; i += 3) {
    const tm = time - span * 0.25 + (i / W) * span;
    const py = y(tideLevel(tm));
    if (i === 0) ctx.moveTo(i, py);
    else ctx.lineTo(i, py);
  }
  ctx.stroke();
  const nx = W * 0.25;
  ctx.strokeStyle = '#f0a35a';
  ctx.beginPath();
  ctx.moveTo(nx, 0);
  ctx.lineTo(nx, H);
  ctx.stroke();
  ctx.fillStyle = '#f0a35a';
  ctx.font = '11px monospace';
  ctx.fillText(t('pip.now'), nx + 4, 12);
}

/** Text of a saved log: `term.entry` (terminal logs) or `@interior.note` (found notes). */
function logText(key: string): { title: string; body: string; source: string } {
  const [src, entry] = key.split('.') as [string, string];
  if (src.startsWith('@')) {
    const id = src.slice(1);
    return { title: tr(`interiors.${id}.notes.${entry}.title`), body: tr(`interiors.${id}.notes.${entry}.body`), source: tr(`interiors.${id}.name`) };
  }
  return { title: tr(`terminals.${src}.${entry}.title`), body: tr(`terminals.${src}.${entry}.body`), source: tr(`terminals.${src}.title`).split(' – ')[0]! };
}
