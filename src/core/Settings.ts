/**
 * Player settings. Stored in localStorage (separate from save games, since
 * settings are per device). Missing fields are filled from defaults so new
 * settings can be added without a migration.
 */
import type { Locale } from '../i18n';

export type Quality = 'low' | 'medium' | 'high';
export type Difficulty = 'easy' | 'normal' | 'hard' | 'survival';
export type ControlScheme = 'auto' | 'keyboard' | 'touch';
export type Colorblind = 'off' | 'protanopia' | 'deuteranopia' | 'tritanopia';

/** Position (fraction of viewport, anchored to the button centre) and size (px at scale 1). */
export interface TouchButtonLayout {
  x: number;
  y: number;
  size: number;
}

export interface Settings {
  quality: Quality;
  renderScale: number;
  fov: number;
  showFps: boolean;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  sensitivity: number;
  touchSensitivity: number;
  invertY: boolean;
  aimAssist: number;
  autoFire: boolean;
  controlScheme: ControlScheme;
  difficulty: Difficulty;
  dayLengthMin: number;
  textScale: number;
  colorblind: Colorblind;
  locale: Locale;
  touchLayout: Record<string, TouchButtonLayout>;
  /** First-time tips in the HUD. */
  tips: boolean;
  /** Screen shake strength (0 = none). */
  shake: number;
  /** Frame-rate cap while playing (0 = the display's own rate). Menus and panels draw at most 30. */
  fpsCap: number;
}

export function defaultSettings(mobile: boolean): Settings {
  return {
    quality: mobile ? 'low' : 'high',
    renderScale: 1,
    fov: 75,
    showFps: false,
    masterVolume: 0.8,
    musicVolume: 0.5,
    sfxVolume: 0.9,
    sensitivity: 1,
    touchSensitivity: 1,
    invertY: false,
    aimAssist: mobile ? 0.6 : 0,
    autoFire: false,
    controlScheme: 'auto',
    difficulty: 'normal',
    dayLengthMin: 24,
    textScale: 1,
    colorblind: 'off',
    locale: 'sv',
    touchLayout: {},
    tips: true,
    shake: 1,
    fpsCap: mobile ? 30 : 60,
  };
}

const KEY = 'tidebreak.settings.v1';

export class SettingsStore {
  data: Settings;
  private listeners = new Set<(s: Settings) => void>();

  constructor(
    mobile: boolean,
    private storage: Pick<Storage, 'getItem' | 'setItem'> | null = typeof localStorage !== 'undefined' ? localStorage : null,
  ) {
    const defaults = defaultSettings(mobile);
    let loaded: Partial<Settings> = {};
    try {
      const raw = this.storage?.getItem(KEY);
      if (raw) loaded = JSON.parse(raw) as Partial<Settings>;
    } catch {
      loaded = {};
    }
    this.data = { ...defaults, ...loaded };
  }

  set<K extends keyof Settings>(key: K, value: Settings[K]): void {
    this.data[key] = value;
    this.persist();
    this.listeners.forEach((f) => f(this.data));
  }

  onChange(f: (s: Settings) => void): () => void {
    this.listeners.add(f);
    return () => this.listeners.delete(f);
  }

  persist(): void {
    try {
      this.storage?.setItem(KEY, JSON.stringify(this.data));
    } catch {
      /* storage full or blocked – settings just won't persist */
    }
  }
}

/** Difficulty multipliers used by combat. */
export const DIFFICULTY: Record<Difficulty, { dmgTaken: number; dmgDealt: number; xp: number }> = {
  easy: { dmgTaken: 0.5, dmgDealt: 1.5, xp: 0.75 },
  normal: { dmgTaken: 1, dmgDealt: 1, xp: 1 },
  hard: { dmgTaken: 1.5, dmgDealt: 0.75, xp: 1.25 },
  survival: { dmgTaken: 2, dmgDealt: 1, xp: 1.5 },
};
