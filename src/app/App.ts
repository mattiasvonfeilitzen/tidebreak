/**
 * Top-level application: owns long-lived services (renderer, input, audio,
 * settings, saves) and the screen state machine:
 *
 *   menu ──new/load──▶ loading ──▶ playing ⇄ paused
 *     ▲                                │
 *     └──────────── quit ──────────────┘
 *
 * The main menu renders a live "attract mode" game session behind it.
 */
import { Renderer } from '../render/Renderer';
import { Input } from '../input/Input';
import { GamepadPoller } from '../input/Gamepad';
import { TouchControls } from '../input/TouchControls';
import { Loop } from '../core/Loop';
import { SettingsStore, type Settings } from '../core/Settings';
import { isMobile, isTouchDevice, enterFullscreen } from '../core/platform';
import { SaveSystem } from '../save/SaveSystem';
import { Game } from '../game/Game';
import { createNewGame, type GameStateData } from '../state/GameState';
import { charCreateScreen } from '../ui/charCreate';
import { audio } from '../audio/AudioEngine';
import { setLocale, t } from '../i18n';
import { h, button, clear, toast, uiHooks } from '../ui/dom';
import { mainMenu, slotsScreen, settingsScreen, creditsScreen, LoadingScreen, pauseMenu, nextPaint } from '../ui/menus';
import { assets } from '../render/assets';
import { zoneAt } from '../world/City';

type Screen = 'menu' | 'loading' | 'playing' | 'paused';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
}

export class App {
  readonly settings: SettingsStore;
  readonly input: Input;
  readonly renderer: Renderer;
  readonly saves = new SaveSystem();
  readonly loop: Loop;
  readonly touch: TouchControls;
  private gamepad: GamepadPoller;
  game: Game | null = null;
  screen: Screen = 'menu';
  private overlay: HTMLElement | null = null;
  private installEvent: BeforeInstallPromptEvent | null = null;
  /** Esc closes an in-game overlay AND drops pointer lock – don't pause for that one. */
  private ignoreLockLoss = false;

  constructor(
    canvas: HTMLCanvasElement,
    readonly ui: HTMLElement,
  ) {
    this.settings = new SettingsStore(isMobile());
    setLocale(this.settings.data.locale);
    this.input = new Input(canvas);
    this.input.attach();
    if (isTouchDevice()) this.input.setDevice('touch');
    this.gamepad = new GamepadPoller(this.input);
    this.renderer = new Renderer(canvas, this.settings.data.quality);
    // Textures and models: the core group starts downloading behind the menu.
    assets.init(this.renderer.gl, this.settings.data.quality === 'low' ? 'lo' : 'hi');
    void assets.loadGroup('core');
    this.touch = new TouchControls(this.ui, this.input, this.settings.data.touchLayout, (l) => this.settings.set('touchLayout', l));
    this.loop = new Loop({ update: (dt) => this.update(dt), render: (_a, fdt) => this.render(fdt) });
    uiHooks.click = () => audio.uiClick();
    uiHooks.hover = () => audio.uiHover();

    this.applySettings(this.settings.data);
    this.settings.onChange((s) => this.applySettings(s));
    window.addEventListener('resize', () => {
      this.renderer.resize();
      this.game?.resize(this.renderer.aspect);
    });
    // Audio must be unlocked by a user gesture.
    const unlock = () => audio.unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.installEvent = e as BeforeInstallPromptEvent;
    });
    canvas.addEventListener('click', () => {
      if (this.screen === 'playing') this.input.requestPointerLock();
    });
    document.addEventListener('pointerlockchange', () => {
      // Losing pointer lock on desktop (Esc) pauses the game.
      if (!document.pointerLockElement && this.screen === 'playing' && this.input.lastDevice === 'keyboard' && !this.game?.wantsCursor && !this.ignoreLockLoss) this.pause();
      this.ignoreLockLoss = false;
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.screen === 'playing') this.pause();
    });
    this.input.onDevice(() => this.updateTouchVisibility());
  }

  start(): void {
    this.showMainMenu();
    this.loop.start();
    document.getElementById('boot')?.classList.add('gone');
  }

  // ---------------------------------------------------------------- settings
  private applySettings(s: Settings): void {
    if (s.quality !== this.renderer.quality) this.renderer.setQuality(s.quality, s.renderScale);
    else this.renderer.setQuality(s.quality, s.renderScale);
    this.input.sensitivity = s.sensitivity;
    this.input.touchSensitivity = s.touchSensitivity;
    this.input.invertY = s.invertY;
    audio.setVolumes(s.masterVolume, s.musicVolume, s.sfxVolume);
    document.documentElement.style.setProperty('--ts', String(s.textScale));
    document.body.className = document.body.className.replace(/\bcb-\w+/g, '').trim();
    if (s.colorblind !== 'off') document.body.classList.add(`cb-${s.colorblind}`);
    this.game?.applySettings(s);
    this.game?.resize(this.renderer.aspect);
    this.updateTouchVisibility();
  }

  private updateTouchVisibility(): void {
    const scheme = this.settings.data.controlScheme;
    const touch = scheme === 'touch' || (scheme === 'auto' && this.input.lastDevice === 'touch');
    this.touch.setVisible(touch && this.screen === 'playing');
  }

  // ---------------------------------------------------------------- loop
  private update(dt: number): void {
    this.gamepad.poll(dt);
    this.input.updateMove();
    if (this.screen === 'playing' && this.game) {
      if (this.input.pressed('pause')) {
        if (this.game.handleBack()) this.ignoreLockLoss = true;
        else this.pause();
      }
      else if (this.input.pressed('quicksave')) void this.saveTo('quick', t('save.quicksave'));
      else if (this.input.pressed('quickload')) void this.loadSlot('quick');
      this.game.update(dt);
    } else if (this.screen === 'menu' && this.game) {
      this.game.update(dt);
    } else if (this.screen === 'paused' && this.input.pressed('pause')) {
      this.resume();
    }
    this.input.endStep();
  }

  private render(frameDt: number): void {
    // Menus, pause and world-freezing panels need no more than 30 fps.
    const cap = this.settings.data.fpsCap;
    const idle = this.screen !== 'playing' || !!this.game?.worldFrozen;
    this.loop.maxFps = idle ? (cap > 0 ? Math.min(cap, 30) : 30) : cap;
    if (this.game) {
      this.game.render(this.screen === 'paused' ? 0 : frameDt);
      this.game.hud?.setFps(this.settings.data.showFps ? this.loop.fps : null);
    }
  }

  // ---------------------------------------------------------------- screens
  private setOverlay(el: HTMLElement | null): void {
    this.overlay?.remove();
    this.overlay = el;
    if (el && !el.isConnected) this.ui.appendChild(el);
  }

  /** Asset loader (debugging and the e2e test). */
  get assets(): typeof assets {
    return assets;
  }

  async showMainMenu(): Promise<void> {
    this.screen = 'menu';
    this.input.gameplayActive = false;
    this.input.exitPointerLock();
    this.updateTouchVisibility();
    // Attract-mode background world.
    if (!this.game || !this.game.attract) {
      this.game?.dispose();
      const bg = createNewGame({ name: '' });
      bg.world.time = 17.6 * 3600; // golden hour
      this.game = new Game(this.renderer, this.input, bg, this.settings.data, null);
      this.game.attract = true;
    }
    let latest = null;
    try {
      latest = await this.saves.latest();
    } catch {
      /* storage unavailable */
    }
    const box = h('div');
    this.setOverlay(box);
    mainMenu(box, {
      continueGame: latest ? () => void this.loadSlot(latest.slot) : null,
      newGame: () => this.showNewGame(),
      load: () => this.showSlots('load', () => this.showMainMenu()),
      settings: () => this.showSettings(() => this.showMainMenu()),
      credits: () => {
        const c = h('div');
        this.setOverlay(c);
        creditsScreen(c, () => this.showMainMenu());
      },
      fullscreen: () => void enterFullscreen(),
      install: this.installEvent ? () => void this.installEvent?.prompt() : null,
    });
  }

  /** Character creation (name, appearance, 21 attribute points). */
  private showNewGame(): void {
    const box = h('div');
    this.setOverlay(box);
    charCreateScreen(
      box,
      this.settings.data.difficulty,
      (r) => {
        this.settings.set('difficulty', r.difficulty);
        void this.startGame(createNewGame({ name: r.name, difficulty: r.difficulty, attributes: r.attributes, appearance: r.appearance }));
      },
      () => this.showMainMenu(),
    );
  }

  private showSlots(mode: 'load' | 'save', back: () => void): void {
    const box = h('div');
    this.setOverlay(box);
    slotsScreen(box, {
      mode,
      saves: this.saves,
      back,
      onPick: (slot) => {
        if (mode === 'load') void this.loadSlot(slot);
        else void this.saveTo(slot, t('save.slot', { n: slot.replace('slot', '') })).then(back);
      },
    });
  }

  private showSettings(back: () => void): void {
    const box = h('div');
    this.setOverlay(box);
    settingsScreen(box, this.settings, {
      back,
      editTouch: () => this.editTouchLayout(back),
      resetTouch: () => this.touch.resetLayout(),
    });
  }

  private editTouchLayout(back: () => void): void {
    this.setOverlay(null);
    this.touch.setVisible(true);
    this.touch.setEditing(true);
    const bar = h(
      'div',
      { class: 'panel layout-editor' },
      h('p', null, t('settings.layoutHint')),
      button('−', () => this.touch.resize(-6), { cls: 'small' }),
      button('+', () => this.touch.resize(6), { cls: 'small' }),
      button(t('settings.resetTouchLayout'), () => this.touch.resetLayout(), { cls: 'small' }),
      button(
        t('settings.done'),
        () => {
          this.touch.setEditing(false);
          bar.remove();
          this.updateTouchVisibility();
          this.showSettings(back);
        },
        { cls: 'small primary' },
      ),
    );
    this.ui.appendChild(bar);
  }

  async startGame(state: GameStateData): Promise<void> {
    this.screen = 'loading';
    this.setOverlay(null);
    const loading = new LoadingScreen(this.ui);
    loading.progress(0.1);
    await nextPaint();
    this.game?.dispose();
    this.game = null;
    // Core assets plus the starting zone (usually already loaded behind the menu).
    const zone = zoneAt(state.player.pos[0], state.player.pos[2]);
    await assets.loadGroup('core', (f) => loading.progress(0.1 + f * 0.25));
    if (zone) await assets.loadGroup(zone.id, (f) => loading.progress(0.35 + f * 0.15));
    loading.progress(0.5);
    await nextPaint();
    this.game = new Game(this.renderer, this.input, state, this.settings.data, this.ui);
    const g = this.game;
    g.events.on('saveRequested', ({ slot, label }) => void this.saveTo(slot, label, true));
    g.events.on('died', () => void this.loadLatest());
    g.events.on('quit', () => {
      this.game?.dispose();
      this.game = null;
      void this.showMainMenu();
    });
    loading.progress(1);
    await nextPaint();
    loading.remove();
    this.screen = 'playing';
    this.input.gameplayActive = true;
    this.input.reset();
    this.updateTouchVisibility();
    this.input.requestPointerLock();
  }

  async loadSlot(slot: string): Promise<void> {
    try {
      const f = await this.saves.load(slot);
      if (!f) return;
      await this.startGame(f.game);
      toast(t('save.loaded'), 'good');
    } catch (e) {
      toast(t('save.importFailed', { err: (e as Error).message }), 'bad', 4000);
    }
  }

  /** After death: load the most recent save, or start over if there is none. */
  async loadLatest(): Promise<void> {
    let latest = null;
    try {
      latest = await this.saves.latest();
    } catch {
      /* storage unavailable */
    }
    if (latest) await this.loadSlot(latest.slot);
    else {
      this.game?.dispose();
      this.game = null;
      void this.showMainMenu();
    }
  }

  async saveTo(slot: string, label: string, quiet = false): Promise<boolean> {
    if (!this.game || this.game.attract) return false;
    if (this.game.state.player.hp <= 0) return false;
    try {
      await this.saves.save(slot, label, this.game.state);
      toast(quiet ? t('notify.autosaved') : t('save.saved'), 'good');
      return true;
    } catch (e) {
      toast(t('save.failed', { err: (e as Error).message }), 'bad');
      return false;
    }
  }

  pause(): void {
    if (this.screen !== 'playing') return;
    this.screen = 'paused';
    this.input.gameplayActive = false;
    this.input.reset();
    this.input.exitPointerLock();
    this.updateTouchVisibility();
    this.showPauseMenu();
  }

  private showPauseMenu(): void {
    const box = h('div');
    this.setOverlay(box);
    pauseMenu(box, {
      resume: () => this.resume(),
      save: () => this.showSlots('save', () => this.showPauseMenu()),
      load: () => this.showSlots('load', () => this.showPauseMenu()),
      settings: () => this.showSettings(() => this.showPauseMenu()),
      quit: () => {
        this.game?.dispose();
        this.game = null;
        void this.showMainMenu();
      },
    });
  }

  resume(): void {
    if (this.screen !== 'paused') return;
    this.setOverlay(null);
    this.screen = 'playing';
    this.input.gameplayActive = true;
    this.updateTouchVisibility();
    this.input.requestPointerLock();
  }

  /** Remove all UI (used on fatal errors). */
  clearUi(): void {
    clear(this.ui);
  }
}
