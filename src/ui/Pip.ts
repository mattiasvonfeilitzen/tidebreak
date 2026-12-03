/**
 * "Vågen" – the wrist handheld (Pip-Boy equivalent). Tabs:
 * Status · Förråd · Dagbok · Karta · Radio · Data.
 * Pure DOM; all actions go through PipHost so game rules stay in Game.
 */
import { h, button, clear } from './dom';
import { t, tr } from '../i18n';
import type { GameStateData, AttributeId } from '../state/GameState';
import { ATTRIBUTES } from '../state/GameState';
import { ITEM, WEAPON, QUEST } from '../data';
import { LOCATIONS, BLOCK } from '../data/locations';
import type { ItemCategory } from '../data/types';
import { weight, carryCapacity } from '../game/inventory';
import { maxHp, xpForLevel } from '../game/combat';
import { tideTable, tideLevel, tidePhase, clockString, dayOf } from '../game/time';
import type { QuestEngine } from '../game/quests';
import { blockExists, lagoonAt } from '../world/City';

import { reputation } from '../game/rules';

export type PipTab = 'status' | 'inventory' | 'journal' | 'map' | 'radio' | 'data';
const TABS: PipTab[] = ['status', 'inventory', 'journal', 'map', 'radio', 'data'];

export interface PipHost {
  state: GameStateData;
  quests: QuestEngine;
  use(id: string): void;
  equip(id: string): void;
  drop(id: string): void;
  scrap(id: string): void;
  close(): void;
  player(): { x: number; z: number; yaw: number };
  questTarget(): [number, number, number] | null;
}

const CATS: (ItemCategory | 'all')[] = ['all', 'weapon', 'aid', 'ammo', 'junk', 'component', 'misc', 'quest'];

export class Pip {
  readonly el: HTMLElement;
  private body: HTMLElement;
  private tabBar: HTMLElement;
  tab: PipTab = 'status';
  private cat: ItemCategory | 'all' = 'all';
  private selected: string | null = null;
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
      case 'radio':
        this.body.appendChild(h('div', { class: 'radio' }, h('div', { class: 'radio-wave' }), h('p', null, t('pip.radioNone'))));
        return;
      case 'data':
        this.body.appendChild(h('p', { class: 'dim' }, t('pip.dataNone')));
        return;
    }
  }

  private status(): void {
    const s = this.host.state;
    const p = s.player;
    const hp = maxHp(p.attributes.end, p.level, p.toxin);
    const next = xpForLevel(p.level + 1);
    const left = h(
      'div',
      { class: 'pip-col' },
      h('h3', null, p.name),
      h('div', { class: 'kv' }, t('pip.level', { n: p.level })),
      h('div', { class: 'kv' }, t('pip.xp', { xp: p.xp, next })),
      h('div', { class: 'kv' }, t('pip.hp', { hp: Math.round(p.hp), max: Math.round(hp.effective) })),
      h('div', { class: 'kv tox' }, t('pip.toxin', { n: Math.round(p.toxin) })),
      h('div', { class: 'kv' }, t('pip.caps', { n: s.caps })),
      h('div', { class: 'kv' }, t('pip.weight', { w: weight(s.inventory).toFixed(1), max: carryCapacity(s) })),
    );
    const attrs = h('div', { class: 'pip-col' }, ...ATTRIBUTES.map((a: AttributeId) => h('div', { class: 'attr' }, h('b', null, `${t(`attr.${a}`)} ${p.attributes[a]}`), h('small', null, t(`attrDesc.${a}`)))));
    const facs = h(
      'div',
      { class: 'pip-col' },
      h('h4', null, t('pip.factions')),
      ...Object.entries(s.factions).map(([f, v]) => h('div', { class: `kv rep-${reputation(v)}` }, `${tr(`factions.${f}`)} – ${t(`pip.rep.${reputation(v)}`)}`)),
    );
    this.body.appendChild(h('div', { class: 'pip-grid' }, left, attrs, facs));
  }

  private inventory(): void {
    const s = this.host.state;
    const cats = h('div', { class: 'tabs' }, ...CATS.map((c) => button(t(`pip.cat.${c}`), () => ((this.cat = c), this.render()), { cls: `small ${c === this.cat ? 'active' : ''}` })));
    const items = s.inventory.filter((st) => this.cat === 'all' || ITEM.get(st.id)?.category === this.cat).sort((a, b) => tr(`items.${a.id}.name`).localeCompare(tr(`items.${b.id}.name`), 'sv'));
    if (this.selected && !s.inventory.some((x) => x.id === this.selected)) this.selected = null;
    const list = h('div', { class: 'inv-list' });
    for (const st of items) {
      const d = ITEM.get(st.id);
      if (!d) continue;
      const equipped = s.equipped.weapon === st.id;
      const row = h(
        'div',
        { class: `inv-row ${this.selected === st.id ? 'sel' : ''} ${equipped ? 'eq' : ''}`, 'data-item': st.id },
        h('span', { class: 'ic' }, d.icon ?? '·'),
        h('span', { class: 'nm' }, `${itemName(st.id)}${st.count > 1 ? ` (${st.count})` : ''}`),
        h('span', { class: 'wt' }, (d.weight * st.count).toFixed(1)),
      );
      row.addEventListener('click', () => {
        this.selected = st.id;
        this.render();
      });
      row.addEventListener('dblclick', () => this.primary(st.id));
      list.appendChild(row);
    }
    if (!items.length) list.appendChild(h('p', { class: 'dim' }, '—'));
    const detail = h('div', { class: 'inv-detail' });
    if (this.selected) {
      const id = this.selected;
      const d = ITEM.get(id)!;
      detail.appendChild(h('h3', null, itemName(id)));
      detail.appendChild(h('p', { class: 'desc' }, tr(`items.${id}.desc`)));
      const stats: [string, string][] = [
        [t('pip.stats.weight'), d.weight.toFixed(1)],
        [t('pip.stats.value'), String(d.value)],
      ];
      if (d.weapon) {
        const w = WEAPON.get(d.weapon)!;
        stats.unshift([t('pip.stats.damage'), String(w.damage)], [t('pip.stats.rate'), w.rate.toFixed(1)], [t('pip.stats.range'), `${w.range} m`]);
        if (w.ammo) stats.push([t('pip.stats.mag'), String(w.magazine)], [t('pip.stats.ammo'), itemName(w.ammo)]);
      }
      if (d.components) stats.push([t('pip.scrap'), Object.entries(d.components).map(([c, n]) => `${tr(`components.${c}`)} ×${n}`).join(', ')]);
      detail.appendChild(h('div', { class: 'stats' }, ...stats.map(([k, v]) => h('div', { class: 'kv' }, h('span', null, k), h('b', null, v)))));
      const acts = h('div', { class: 'acts' });
      if (d.weapon) acts.appendChild(button(s.equipped.weapon === id ? t('pip.unequip') : t('pip.equip'), () => this.act(() => this.host.equip(id)), { cls: 'small primary', id: 'pip-equip' }));
      if (d.use) acts.appendChild(button(t('pip.use'), () => this.act(() => this.host.use(id)), { cls: 'small primary', id: 'pip-use' }));
      if (d.category === 'junk') acts.appendChild(button(t('pip.scrap'), () => this.act(() => this.host.scrap(id)), { cls: 'small' }));
      if (!d.questItem) acts.appendChild(button(t('pip.drop'), () => this.act(() => this.host.drop(id)), { cls: 'small' }));
      detail.appendChild(acts);
    }
    const foot = h('div', { class: 'inv-foot' }, t('pip.weight', { w: weight(s.inventory).toFixed(1), max: carryCapacity(s) }), ' · ', t('pip.caps', { n: s.caps }));
    this.body.appendChild(cats);
    this.body.appendChild(h('div', { class: 'inv' }, list, detail));
    this.body.appendChild(foot);
  }

  private primary(id: string): void {
    const d = ITEM.get(id);
    if (d?.weapon) this.act(() => this.host.equip(id));
    else if (d?.use) this.act(() => this.host.use(id));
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
        const row = h('div', { class: `inv-row ${this.selectedQuest === id ? 'sel' : ''} ${s.trackedQuest === id ? 'eq' : ''}`, 'data-quest': id }, h('span', { class: 'ic' }, QUEST.get(id)?.type === 'main' ? '◆' : '◇'), h('span', { class: 'nm' }, tr(`quests.${id}.title`)));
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
    const detail = h('div', { class: 'inv-detail' }, h('h3', null, tr(`quests.${id}.title`)), h('p', { class: 'desc' }, tr(`quests.${id}.desc`)));
    // Journal entries for reached stages.
    const def = QUEST.get(id);
    for (const sd of def?.stages ?? []) {
      if (sd.n > st.stage) break;
      detail.appendChild(h('p', { class: `entry ${sd.n === st.stage && st.status === 'active' ? 'cur' : ''}` }, tr(`quests.${id}.s${sd.n}`)));
    }
    if (st.status === 'completed') detail.appendChild(h('p', { class: 'entry done' }, tr(`quests.${id}.done`)));
    for (const o of q.objectives(id)) {
      const n = o.count && o.count > 1 ? ` (${Math.min(o.progress, o.count)}/${o.count})` : '';
      detail.appendChild(h('div', { class: `obj ${o.done ? 'done' : ''}` }, `${o.done ? '✓' : '◇'} ${tr(`quests.${id}.obj.${o.id}`)}${n}${o.optional ? ' ' + t('pip.optional') : ''}`));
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
    const wrap = h('div', { class: 'map-wrap' }, canvas, h('div', { class: 'map-zoom' }, button('+', () => ((this.zoom = Math.min(4, this.zoom * 1.4)), this.render()), { cls: 'small' }), button('−', () => ((this.zoom = Math.max(0.6, this.zoom / 1.4)), this.render()), { cls: 'small' })));
    // Tide table
    const level = tideLevel(time);
    const table = h('div', { class: 'tide-table' }, h('h4', null, t('pip.tideTable')), h('div', { class: 'kv' }, t('pip.waterNow', { m: level.toFixed(1), phase: t(`hud.tide${cap(tidePhase(time))}` as 'hud.tideLow') })));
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
      if (known) {
        ctx.fillStyle = '#e4efe9';
        ctx.fillText(tr(`locations.${loc.id}.name`), x, y - 10);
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
