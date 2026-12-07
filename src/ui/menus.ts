/**
 * Menu screens: main menu, new game, load/save slots, settings, loading,
 * pause. Each screen is a function that builds DOM into the UI root and
 * returns a cleanup. The App owns navigation between them.
 */
import { h, button, row, slider, toggle, select, toast, formatPlaytime, clear } from './dom';
import { ASSET_CREDITS } from '../data/assetCredits';
import { t, tList, LOCALES, setLocale, type Locale } from '../i18n';
import type { SettingsStore, Quality, Difficulty, ControlScheme, Colorblind } from '../core/Settings';
import type { SaveSystem } from '../save/SaveSystem';
import { SLOT_IDS } from '../save/SaveSystem';
import type { SaveMeta } from '../save/schema';

export const GAME_VERSION = '1.0.0';

export interface MainMenuActions {
  continueGame: (() => void) | null;
  newGame: () => void;
  load: () => void;
  settings: () => void;
  credits: () => void;
  fullscreen: () => void;
  install: (() => void) | null;
}

export function mainMenu(root: HTMLElement, a: MainMenuActions): HTMLElement {
  const el = h(
    'div',
    { class: 'screen menu-main', id: 'main-menu' },
    h(
      'div',
      { class: 'menu-col' },
      h('h1', { class: 'title' }, 'TIDEBREAK', h('small', null, '2189')),
      h('p', { class: 'subtitle' }, t('meta.subtitle')),
      a.continueGame && button(t('menu.continue'), a.continueGame, { cls: 'primary', id: 'btn-continue' }),
      button(t('menu.newGame'), a.newGame, { cls: a.continueGame ? '' : 'primary', id: 'btn-new' }),
      button(t('menu.load'), a.load, { id: 'btn-load' }),
      button(t('menu.settings'), a.settings, { id: 'btn-settings' }),
      button(t('menu.credits'), a.credits),
      button(t('menu.fullscreen'), a.fullscreen),
      a.install && button(t('menu.install'), a.install),
    ),
    h('div', { class: 'version' }, t('menu.version', { v: GAME_VERSION })),
  );
  root.appendChild(el);
  return el;
}

export function creditsScreen(root: HTMLElement, back: () => void): HTMLElement {
  // CC BY first (attribution is required), then everything CC0.
  const list = [...ASSET_CREDITS].sort((a, b) => Number(a.license === 'CC0-1.0') - Number(b.license === 'CC0-1.0') || a.title.localeCompare(b.title));
  const el = h(
    'div',
    { class: 'screen dim' },
    h(
      'div',
      { class: 'panel dialog', id: 'credits' },
      h('h2', null, t('menu.credits')),
      h(
        'div',
        { class: 'scroll dialog-body' },
        h('p', { style: 'line-height:1.6' }, t('menu.creditsText')),
        h('h3', null, t('menu.creditsAssets')),
        h('ul', { class: 'credits-list' }, ...list.map((c) => h('li', null, t('menu.creditsBy', { title: c.title, authors: c.authors.join(', '), source: c.source, license: c.license })))),
      ),
      h('div', { class: 'dialog-foot' }, button(t('menu.back'), back)),
    ),
  );
  root.appendChild(el);
  return el;
}

/** Slot list used for both loading and saving. */
export function slotsScreen(
  root: HTMLElement,
  opts: {
    mode: 'load' | 'save';
    saves: SaveSystem;
    onPick: (slot: string) => void;
    back: () => void;
  },
): HTMLElement {
  const list = h('div', { class: 'slots scroll dialog-body' });
  const fileInput = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none' });
  const el = h(
    'div',
    { class: 'screen dim', id: 'slots-screen' },
    h(
      'div',
      { class: 'panel dialog' },
      h('h2', null, opts.mode === 'load' ? t('menu.load') : t('menu.save')),
      list,
      h('div', { class: 'dialog-foot' }, opts.mode === 'load' && button(t('save.importJson'), () => fileInput.click()), button(t('menu.back'), opts.back)),
      fileInput,
    ),
  );
  root.appendChild(el);

  const render = async () => {
    let metas: SaveMeta[] = [];
    try {
      metas = await opts.saves.list();
    } catch {
      toast(t('errors.storage'), 'bad');
    }
    clear(list);
    const ids = opts.mode === 'save' ? SLOT_IDS.filter((s) => s.startsWith('slot')) : SLOT_IDS;
    for (const id of ids) {
      const m = metas.find((x) => x.slot === id);
      if (!m && opts.mode === 'load') continue;
      const label = id === 'auto' ? t('save.autosave') : id === 'quick' ? t('save.quicksave') : t('save.slot', { n: id.replace('slot', '') });
      list.appendChild(
        h(
          'div',
          { class: 'slot' },
          h(
            'div',
            { class: 'info' },
            h('div', { class: 'name' }, m ? `${label} — ${m.playerName}` : `${label} — ${t('save.empty')}`),
            m && h('div', { class: 'meta' }, `${t('save.level', { n: m.level })} · ${m.zone} · ${t('save.playtime', { t: formatPlaytime(m.playtime) })} · ${new Date(m.savedAt).toLocaleString()}`),
          ),
          h(
            'div',
            { class: 'actions' },
            button(opts.mode === 'load' ? t('menu.load') : t('menu.save'), () => opts.onPick(id), { cls: 'small primary', disabled: opts.mode === 'load' && !m }),
            m &&
              button(
                t('save.exportJson'),
                async () => {
                  const json = await opts.saves.exportJson(id);
                  const blob = new Blob([json], { type: 'application/json' });
                  const a = h('a', { href: URL.createObjectURL(blob), download: `tidebreak-${m.playerName}-${id}.json` });
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                },
                { cls: 'small' },
              ),
            m &&
              button(
                t('save.delete'),
                async () => {
                  if (!confirm(t('save.confirmDelete'))) return;
                  await opts.saves.delete(id);
                  void render();
                },
                { cls: 'small' },
              ),
          ),
        ),
      );
    }
    if (!list.childElementCount) list.appendChild(h('p', { class: 'row-label' }, t('save.empty')));
  };
  fileInput.addEventListener('change', async () => {
    const f = fileInput.files?.[0];
    if (!f) return;
    try {
      const metas = await opts.saves.list();
      const free = SLOT_IDS.filter((s) => s.startsWith('slot')).find((s) => !metas.some((m) => m.slot === s)) ?? 'slot1';
      await opts.saves.importJson(await f.text(), free);
      toast(t('save.loaded'), 'good');
      void render();
    } catch (e) {
      toast(t('save.importFailed', { err: (e as Error).message }), 'bad', 4000);
    }
  });
  void render();
  return el;
}

export function settingsScreen(root: HTMLElement, store: SettingsStore, opts: { back: () => void; editTouch: () => void; resetTouch: () => void }): HTMLElement {
  const s = store.data;
  const body = h('div', { class: 'dialog-body scroll' });
  const tabs = h('div', { class: 'tabs' });
  type Tab = 'graphics' | 'audio' | 'controls' | 'gameplay' | 'access';
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const onOff: [string, string] = [t('settings.on'), t('settings.off')];
  const build: Record<Tab, () => HTMLElement[]> = {
    graphics: () => [
      row(
        t('settings.quality'),
        select<Quality>(
          s.quality,
          [
            { id: 'low', name: t('settings.qualityLow') },
            { id: 'medium', name: t('settings.qualityMedium') },
            { id: 'high', name: t('settings.qualityHigh') },
          ],
          (v) => store.set('quality', v),
        ),
      ),
      row(t('settings.renderScale'), slider(s.renderScale, 0.5, 1, 0.05, (v) => store.set('renderScale', v), pct)),
      row(t('settings.fov'), slider(s.fov, 60, 100, 1, (v) => store.set('fov', v), (v) => `${v}°`)),
      row(
        t('settings.fpsCap'),
        select<string>(
          String(s.fpsCap),
          [
            { id: '30', name: '30' },
            { id: '60', name: '60' },
            { id: '120', name: '120' },
            { id: '0', name: t('settings.fpsUncapped') },
          ],
          (v) => store.set('fpsCap', Number(v)),
        ),
      ),
      row(t('settings.showFps'), toggle(s.showFps, (v) => store.set('showFps', v), onOff)),
    ],
    audio: () => [
      row(t('settings.masterVolume'), slider(s.masterVolume, 0, 1, 0.05, (v) => store.set('masterVolume', v), pct)),
      row(t('settings.musicVolume'), slider(s.musicVolume, 0, 1, 0.05, (v) => store.set('musicVolume', v), pct)),
      row(t('settings.sfxVolume'), slider(s.sfxVolume, 0, 1, 0.05, (v) => store.set('sfxVolume', v), pct)),
    ],
    controls: () => [
      row(
        t('settings.controlScheme'),
        select<ControlScheme>(
          s.controlScheme,
          [
            { id: 'auto', name: t('settings.schemeAuto') },
            { id: 'keyboard', name: t('settings.schemeKeyboard') },
            { id: 'touch', name: t('settings.schemeTouch') },
          ],
          (v) => store.set('controlScheme', v),
        ),
      ),
      row(t('settings.sensitivity'), slider(s.sensitivity, 0.2, 3, 0.05, (v) => store.set('sensitivity', v), (v) => v.toFixed(2))),
      row(t('settings.touchSensitivity'), slider(s.touchSensitivity, 0.2, 3, 0.05, (v) => store.set('touchSensitivity', v), (v) => v.toFixed(2))),
      row(t('settings.invertY'), toggle(s.invertY, (v) => store.set('invertY', v), onOff)),
      row(t('settings.aimAssist'), slider(s.aimAssist, 0, 1, 0.05, (v) => store.set('aimAssist', v), pct)),
      row(t('settings.autoFire'), toggle(s.autoFire, (v) => store.set('autoFire', v), onOff)),
      row(t('settings.editTouchLayout'), button(t('settings.editTouchLayout'), opts.editTouch, { cls: 'small' })),
      row(t('settings.resetTouchLayout'), button(t('settings.resetTouchLayout'), opts.resetTouch, { cls: 'small' })),
    ],
    gameplay: () => [
      row(
        t('settings.difficulty'),
        select<Difficulty>(
          s.difficulty,
          (['easy', 'normal', 'hard', 'survival'] as const).map((id) => ({ id, name: t(`settings.diff.${id}`) })),
          (v) => store.set('difficulty', v),
        ),
      ),
      row(t('settings.dayLength'), slider(s.dayLengthMin, 6, 120, 1, (v) => store.set('dayLengthMin', v), (v) => `${v} min`)),
      row(
        t('settings.language'),
        select<Locale>(s.locale, LOCALES, (v) => {
          store.set('locale', v);
          setLocale(v);
        }),
      ),
    ],
    access: () => [
      row(
        t('settings.textSize'),
        slider(s.textScale, 0.8, 1.6, 0.05, (v) => {
          store.set('textScale', v);
          document.documentElement.style.setProperty('--ts', String(v));
        }, pct),
      ),
      row(
        t('settings.colorblind'),
        select<Colorblind>(
          s.colorblind,
          (['off', 'protanopia', 'deuteranopia', 'tritanopia'] as const).map((id) => ({ id, name: t(`settings.cb.${id}`) })),
          (v) => store.set('colorblind', v),
        ),
      ),
      row(t('settings.aimAssist'), slider(s.aimAssist, 0, 1, 0.05, (v) => store.set('aimAssist', v), pct)),
      row(t('settings.shake'), slider(s.shake, 0, 1, 0.05, (v) => store.set('shake', v), pct)),
      row(t('settings.tips'), toggle(s.tips, (v) => store.set('tips', v), onOff)),
    ],
  };
  const show = (tab: Tab) => {
    clear(body);
    for (const c of build[tab]()) body.appendChild(c);
    for (const b of Array.from(tabs.children)) b.classList.toggle('active', (b as HTMLElement).dataset.tab === tab);
  };
  for (const tab of Object.keys(build) as Tab[]) {
    const b = button(t(`settings.tabs.${tab}`), () => show(tab), { cls: 'small' });
    b.dataset.tab = tab;
    tabs.appendChild(b);
  }
  const el = h('div', { class: 'screen dim', id: 'settings-screen' }, h('div', { class: 'panel dialog' }, h('h2', null, t('settings.title')), tabs, body, h('div', { class: 'dialog-foot' }, button(t('menu.back'), opts.back, { id: 'btn-settings-back' }))));
  root.appendChild(el);
  show('graphics');
  return el;
}

export class LoadingScreen {
  readonly el: HTMLElement;
  private bar: HTMLDivElement;
  private status: HTMLElement;

  constructor(root: HTMLElement) {
    const tips = tList('loading.tips');
    const tip = tips[Math.floor(Math.random() * tips.length)] ?? '';
    this.bar = h('div');
    this.status = h('div', { class: 'row-label' }, t('loading.generating'));
    this.el = h('div', { class: 'screen loading', id: 'loading' }, h('h2', null, t('loading.title')), h('div', { class: 'bar' }, this.bar), this.status, h('div', { class: 'tip' }, h('b', null, 'TIPS'), tip));
    root.appendChild(this.el);
  }

  progress(p: number, text?: string): void {
    this.bar.style.width = `${Math.round(p * 100)}%`;
    if (text) this.status.textContent = text;
  }

  remove(): void {
    this.el.remove();
  }
}

export function pauseMenu(root: HTMLElement, a: { resume: () => void; save: () => void; load: () => void; settings: () => void; quit: () => void }): HTMLElement {
  const el = h(
    'div',
    { class: 'screen dim', id: 'pause-menu' },
    h(
      'div',
      { class: 'menu-col panel', style: 'padding:1.2em;margin:0' },
      h('h2', null, t('menu.paused')),
      button(t('menu.resume'), a.resume, { cls: 'primary', id: 'btn-resume' }),
      button(t('menu.save'), a.save, { id: 'btn-save' }),
      button(t('menu.load'), a.load),
      button(t('menu.settings'), a.settings),
      button(t('menu.quitToMenu'), a.quit, { id: 'btn-quit' }),
    ),
  );
  root.appendChild(el);
  return el;
}

/** Wait two animation frames so the loading screen gets painted before heavy work. */
export const nextPaint = (): Promise<void> => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
