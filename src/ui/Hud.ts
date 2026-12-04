/**
 * In-game HUD (DOM overlay): vitals, ammo, compass with markers, clock and
 * tide, quest tracker, enemy health, stealth meter, damage direction and
 * context prompts. Game calls update() every frame; DOM writes only happen
 * when a displayed value actually changes, which keeps it cheap on mobile.
 */
import { h } from './dom';
import { t } from '../i18n';

export interface CompassMarker {
  /** Bearing in radians (0 = north = −Z, clockwise). */
  bearing: number;
  kind: 'quest' | 'location' | 'enemy' | 'npc' | 'sonar' | 'salvage' | 'boat';
  label?: string;
  dist?: number;
}

export interface HudData {
  hp: number;
  hpMax: number;
  hpBase: number;
  focus: number;
  focusMax: number;
  oxygen: number;
  showOxygen: boolean;
  depth: number | null;
  weaponName: string;
  mag: number | null;
  reserve: number | null;
  reloading: boolean;
  heading: number;
  markers: CompassMarker[];
  clock: string;
  day: string;
  tideText: string;
  tideLevel: number;
  tideRising: boolean;
  questTitle: string;
  objectives: { text: string; done: boolean; optional: boolean }[];
  enemy: { name: string; hp: number; level: string; boss?: boolean; legendary?: boolean } | null;
  detection: number;
  combat: boolean;
  crosshairEnemy: boolean;
  aiming: boolean;
  lowHp: boolean;
  xpFrac: number;
  /** Skärvan while driving: hull fraction, speed in knots. */
  boat: { hp: number; knots: number } | null;
  /** Djuphavsdräkten while worn: core charge 0–1, sealed helmet. */
  suit?: { core: number; sealed: boolean } | null;
}

function bar(cls: string): { el: HTMLElement; fill: HTMLElement; extra: HTMLElement } {
  const fill = h('div', { class: 'fill' });
  const extra = h('div', { class: 'extra' });
  return { el: h('div', { class: `bar ${cls}` }, fill, extra), fill, extra };
}

export class Hud {
  readonly el: HTMLElement;
  readonly crosshair: HTMLElement;
  private hit: HTMLElement;
  private fps: HTMLElement;
  private promptEl: HTMLElement;
  private lastPrompt = '';
  private hpBar = bar('hp');
  private fpBar = bar('fp');
  private o2Bar = bar('o2');
  private xpBar = bar('xp');
  private boatBar = bar('hull');
  private coreBar = bar('core');
  private coreWrap: HTMLElement;
  private helmet: HTMLElement;
  private boatWrap: HTMLElement;
  private boatSpeed: HTMLElement;
  private o2Wrap: HTMLElement;
  private depthEl: HTMLElement;
  private ammoEl: HTMLElement;
  private weaponEl: HTMLElement;
  private compassStrip: HTMLElement;
  private compassMarks: HTMLElement;
  private clockEl: HTMLElement;
  /** Called on three quick taps on the clock (opens the debug panel). */
  onSecret: (() => void) | null = null;
  private tideEl: HTMLElement;
  private questEl: HTMLElement;
  private enemyEl: HTMLElement;
  private enemyFill: HTMLElement;
  private enemyName: HTMLElement;
  private detectEl: HTMLElement;
  private dmgEl: HTMLElement;
  private vignette: HTMLElement;
  private tipEl: HTMLElement;
  private tipText: HTMLElement;
  private tipT = 0;
  private cache = new Map<string, string>();
  private dmgArcs: { el: HTMLElement; t: number }[] = [];

  constructor(root: HTMLElement) {
    this.crosshair = h('div', { class: 'crosshair' });
    this.hit = h('div', { class: 'hitmarker' });
    this.fps = h('div', { class: 'fps' });
    this.promptEl = h('div', { class: 'prompt' });
    this.o2Wrap = h('div', { class: 'vital o2w' }, h('span', { class: 'lbl' }, t('hud.oxygen')), this.o2Bar.el);
    this.depthEl = h('div', { class: 'depth' });
    this.boatSpeed = h('span', { class: 'knots' });
    this.boatWrap = h('div', { class: 'vital boatw hidden' }, h('span', { class: 'lbl' }, t('hud.hull')), this.boatBar.el, this.boatSpeed);
    this.coreWrap = h('div', { class: 'vital corew hidden' }, h('span', { class: 'lbl' }, t('hud.core')), this.coreBar.el);
    this.helmet = h('div', { class: 'suit-helmet hidden' });
    const vitals = h(
      'div',
      { class: 'vitals' },
      h('div', { class: 'vital' }, h('span', { class: 'lbl' }, t('hud.hp')), this.hpBar.el),
      this.o2Wrap,
      this.depthEl,
      this.boatWrap,
      this.coreWrap,
      h('div', { class: 'vital xpw' }, this.xpBar.el),
    );
    this.ammoEl = h('div', { class: 'ammo' });
    this.weaponEl = h('div', { class: 'weapon-name' });
    const weapon = h('div', { class: 'weapon' }, this.weaponEl, this.ammoEl, h('div', { class: 'vital' }, h('span', { class: 'lbl' }, t('hud.focus')), this.fpBar.el));
    this.compassStrip = h('div', { class: 'compass-strip' });
    this.compassMarks = h('div', { class: 'compass-marks' });
    const compass = h('div', { class: 'compass' }, this.compassStrip, this.compassMarks, h('div', { class: 'compass-needle' }));
    for (let d = 0; d < 360; d += 15) {
      const major = d % 90 === 0;
      const label = major ? t(`compass.${['n', 'e', 's', 'w'][d / 90]}` as 'compass.n') : d % 45 === 0 ? '·' : '';
      const tick = h('span', { class: `tick ${major ? 'major' : ''}`, 'data-deg': String(d) }, label);
      this.compassStrip.appendChild(tick);
    }
    this.clockEl = h('div', { class: 'clock' });
    this.tideEl = h('div', { class: 'tide' });
    const timeBox = h('div', { class: 'timebox' }, this.clockEl, this.tideEl);
    // Hidden way into the debug panel on touch screens: three quick taps on the clock.
    let taps: number[] = [];
    timeBox.addEventListener('pointerdown', () => {
      const now = performance.now();
      taps = [...taps.filter((x) => now - x < 1200), now];
      if (taps.length >= 3) {
        taps = [];
        this.onSecret?.();
      }
    });
    this.questEl = h('div', { class: 'tracker' });
    this.enemyFill = h('div', { class: 'fill' });
    this.enemyName = h('div', { class: 'ename' });
    this.enemyEl = h('div', { class: 'enemy-bar' }, this.enemyName, h('div', { class: 'bar en' }, this.enemyFill));
    this.detectEl = h('div', { class: 'detect' });
    this.dmgEl = h('div', { class: 'dmg-ring' });
    this.vignette = h('div', { class: 'vignette' });
    this.tipText = h('span', null);
    this.tipEl = h('div', { class: 'hud-tip hidden', id: 'hud-tip' }, h('b', null, t('hud.tip')), this.tipText);
    this.el = h(
      'div',
      { class: 'hud passive', id: 'hud' },
      this.vignette,
      this.tipEl,
      this.helmet,
      this.dmgEl,
      compass,
      this.enemyEl,
      timeBox,
      this.questEl,
      this.detectEl,
      this.crosshair,
      this.hit,
      this.promptEl,
      vitals,
      weapon,
      this.fps,
    );
    root.appendChild(this.el);
  }

  setVisible(v: boolean): void {
    this.el.style.display = v ? '' : 'none';
  }

  setFps(n: number | null): void {
    this.set(this.fps, 'fps', n === null ? '' : t('hud.fps', { n: Math.round(n) }));
  }

  /** A tip shown for a while (null hides it). */
  tip(text: string | null, seconds = 9): void {
    this.tipT = text ? seconds : 0;
    this.tipText.textContent = text ?? '';
    this.tipEl.classList.toggle('hidden', !text);
  }

  get tipShowing(): boolean {
    return this.tipT > 0;
  }

  /** Context prompt, e.g. "[E] Plocka upp Rörpistol". Pass '' to hide. */
  prompt(html: string): void {
    if (html === this.lastPrompt) return;
    this.lastPrompt = html;
    this.promptEl.innerHTML = html;
  }

  hitMarker(kill: boolean): void {
    this.hit.classList.remove('show', 'kill');
    void this.hit.offsetWidth; // restart animation
    this.hit.classList.add('show');
    if (kill) this.hit.classList.add('kill');
  }

  /** Damage from a direction relative to view (radians, 0 = in front). */
  damage(relAngle: number): void {
    const el = h('div', { class: 'dmg-arc' });
    el.style.transform = `rotate(${relAngle}rad)`;
    this.dmgEl.appendChild(el);
    this.dmgArcs.push({ el, t: 1.2 });
  }

  private set(el: HTMLElement, key: string, text: string, html = false): void {
    if (this.cache.get(key) === text) return;
    this.cache.set(key, text);
    if (html) el.innerHTML = text;
    else el.textContent = text;
  }

  private width(el: HTMLElement, key: string, frac: number): void {
    const v = `${Math.max(0, Math.min(1, frac)) * 100}%`;
    if (this.cache.get(key) === v) return;
    this.cache.set(key, v);
    el.style.width = v;
  }

  private cls(el: HTMLElement, key: string, name: string, on: boolean): void {
    const k = `${key}:${name}`;
    const v = on ? '1' : '0';
    if (this.cache.get(k) === v) return;
    this.cache.set(k, v);
    el.classList.toggle(name, on);
  }

  update(d: HudData, dt: number): void {
    if (this.tipT > 0) {
      this.tipT -= dt;
      if (this.tipT <= 0) this.tipEl.classList.add('hidden');
    }
    // Vitals
    this.width(this.hpBar.fill, 'hp', d.hp / d.hpBase);
    this.width(this.hpBar.extra, 'tox', 1 - d.hpMax / d.hpBase);
    this.width(this.fpBar.fill, 'fp', d.focus / d.focusMax);
    this.width(this.o2Bar.fill, 'o2', d.oxygen);
    this.width(this.xpBar.fill, 'xp', d.xpFrac);
    this.cls(this.o2Wrap, 'o2w', 'hidden', !d.showOxygen);
    this.cls(this.o2Bar.el, 'o2', 'warn', d.oxygen < 0.25);
    this.set(this.depthEl, 'depth', d.depth !== null ? t('hud.depth', { d: d.depth.toFixed(1) }) : '');
    this.cls(this.vignette, 'vig', 'on', d.lowHp);
    this.cls(this.boatWrap, 'boatw', 'hidden', !d.boat);
    this.cls(this.coreWrap, 'corew', 'hidden', !d.suit);
    this.cls(this.helmet, 'helmet', 'hidden', !d.suit);
    if (d.suit) {
      this.width(this.coreBar.fill, 'core', d.suit.core);
      this.cls(this.coreBar.el, 'core', 'warn', d.suit.core < 0.15);
      this.cls(this.helmet, 'helmet', 'cracked', !d.suit.sealed);
    }
    if (d.boat) {
      this.width(this.boatBar.fill, 'hull', d.boat.hp);
      this.cls(this.boatBar.el, 'hull', 'warn', d.boat.hp < 0.3);
      this.set(this.boatSpeed, 'knots', t('hud.knots', { n: Math.round(d.boat.knots) }));
    }
    // Weapon
    this.set(this.weaponEl, 'wname', d.weaponName);
    this.set(this.ammoEl, 'ammo', d.mag === null ? '' : d.reloading ? '…' : t('hud.ammo', { mag: d.mag, reserve: d.reserve ?? 0 }));
    this.cls(this.ammoEl, 'ammo', 'empty', d.mag === 0);
    // Compass: 1° = 3px, strip spans 360° twice for wrap.
    const px = 3;
    const offset = -((d.heading * 180) / Math.PI) * px;
    const tx = `translateX(${offset.toFixed(1)}px)`;
    if (this.cache.get('cmp') !== tx) {
      this.cache.set('cmp', tx);
      for (const tick of this.compassStrip.children as HTMLCollectionOf<HTMLElement>) {
        const deg = Number(tick.dataset.deg);
        let rel = deg - (d.heading * 180) / Math.PI;
        rel = ((rel + 540) % 360) - 180;
        tick.style.transform = `translateX(${(rel * px).toFixed(1)}px)`;
        tick.style.opacity = Math.abs(rel) > 60 ? '0' : '1';
      }
    }
    const marks = d.markers
      .map((m) => {
        let rel = ((m.bearing - d.heading) * 180) / Math.PI;
        rel = ((rel + 540) % 360) - 180;
        const clamped = Math.max(-62, Math.min(62, rel));
        const edge = Math.abs(rel) > 62 ? ' edge' : '';
        const dist = m.dist !== undefined && m.kind === 'quest' ? `<i>${Math.round(m.dist)} m</i>` : '';
        return `<span class="mk ${m.kind}${edge}" style="transform:translateX(${(clamped * px).toFixed(0)}px)">${dist}</span>`;
      })
      .join('');
    this.set(this.compassMarks, 'marks', marks, true);
    // Time & tide
    this.set(this.clockEl, 'clock', `${d.day} · ${d.clock}`);
    this.set(this.tideEl, 'tide', `<span class="arrow">${d.tideRising ? '▲' : '▼'}</span> ${d.tideText} <b>${d.tideLevel >= 0 ? '+' : ''}${d.tideLevel.toFixed(1)} m</b>`, true);
    // Quest tracker
    const q = d.questTitle
      ? `<div class="qt">${d.questTitle}</div>` + d.objectives.map((o) => `<div class="obj ${o.done ? 'done' : ''} ${o.optional ? 'opt' : ''}">${o.done ? '✓' : '◇'} ${o.text}</div>`).join('')
      : '';
    this.set(this.questEl, 'quest', q, true);
    // Enemy bar
    this.cls(this.enemyEl, 'enemy', 'show', !!d.enemy);
    if (d.enemy) {
      this.set(this.enemyName, 'ename', `${d.enemy.name}${d.enemy.level ? ` <small>${d.enemy.level}</small>` : ''}`, true);
      this.width(this.enemyFill, 'efill', d.enemy.hp);
      this.cls(this.enemyEl, 'eboss', 'boss', !!d.enemy.boss);
      this.cls(this.enemyEl, 'eleg', 'legendary', !!d.enemy.legendary);
    }
    // Stealth meter
    const det = d.combat ? 'combat' : d.detection > 0.05 ? 'aware' : 'hidden';
    this.set(this.detectEl, 'det', d.detection > 0.05 || d.combat ? (d.combat ? t('hud.detected') : `[ ${'▮'.repeat(Math.ceil(d.detection * 5))}${'▯'.repeat(5 - Math.ceil(d.detection * 5))} ]`) : '');
    this.cls(this.detectEl, 'det', det, true);
    for (const k of ['combat', 'aware', 'hidden']) if (k !== det) this.cls(this.detectEl, 'det', k, false);
    // Crosshair
    this.cls(this.crosshair, 'ch', 'enemy', d.crosshairEnemy);
    this.cls(this.crosshair, 'ch', 'aim', d.aiming);
    // Damage arcs fade
    for (let i = this.dmgArcs.length - 1; i >= 0; i--) {
      const a = this.dmgArcs[i]!;
      a.t -= dt;
      a.el.style.opacity = String(Math.max(0, a.t));
      if (a.t <= 0) {
        a.el.remove();
        this.dmgArcs.splice(i, 1);
      }
    }
  }

  remove(): void {
    this.el.remove();
  }
}
