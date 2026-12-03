import type { Strings } from './sv';

type DeepPartial<T> = { [K in keyof T]?: T[K] extends string | readonly string[] ? T[K] : DeepPartial<T[K]> };

/**
 * English. Partial: any missing key falls back to Swedish.
 * Keep keys in sync with sv.ts (tests verify there are no unknown keys).
 */
export const en: DeepPartial<Strings> = {
  meta: { title: 'TIDEBREAK: 2189', subtitle: 'Meridian no longer remembers what dry land felt like.' },
  menu: {
    continue: 'Continue',
    newGame: 'New game',
    load: 'Load',
    settings: 'Settings',
    credits: 'Credits',
    back: 'Back',
    resume: 'Resume',
    save: 'Save',
    quitToMenu: 'Main menu',
    fullscreen: 'Fullscreen',
    install: 'Install app',
    version: 'Version {v}',
    paused: 'Paused',
    yes: 'Yes',
    no: 'No',
  },
  settings: {
    title: 'Settings',
    quality: 'Graphics quality',
    qualityLow: 'Low',
    qualityMedium: 'Medium',
    qualityHigh: 'High',
    language: 'Language',
    on: 'On',
    off: 'Off',
    done: 'Done',
  },
  loading: { title: 'Loading', generating: 'Generating the city…' },
};
