/**
 * On-screen touch controls:
 *  - left half: floating virtual joystick (appears where the thumb lands)
 *  - right half: drag to look
 *  - action buttons, each movable/resizable in layout-edit mode
 *  - the fire button also steers the view while held (common mobile FPS UX)
 * Layout positions are fractions of the viewport so they adapt to 16:9 and 20:9.
 */
import type { Input } from './Input';
import type { Action } from './actions';
import type { TouchButtonLayout } from '../core/Settings';
import { t, type TextKey } from '../i18n';

export interface TouchButtonDef {
  id: string;
  action: Action;
  label: TextKey;
  icon: string;
  /** Default layout: x/y fraction from left/top. */
  def: TouchButtonLayout;
  /** Hold (true) or tap (false). */
  hold: boolean;
  /** Action for a long press (the short press fires on release instead). */
  long?: Action;
}

export const TOUCH_BUTTONS: TouchButtonDef[] = [
  { id: 'fire', action: 'fire', label: 'touch.fire', icon: '◉', def: { x: 0.86, y: 0.62, size: 88 }, hold: true },
  { id: 'aim', action: 'aim', label: 'touch.aim', icon: '⊕', def: { x: 0.94, y: 0.42, size: 60 }, hold: true },
  { id: 'jump', action: 'jump', label: 'touch.jump', icon: '⤒', def: { x: 0.94, y: 0.82, size: 62 }, hold: true },
  { id: 'crouch', action: 'crouch', label: 'touch.crouch', icon: '⤓', def: { x: 0.76, y: 0.86, size: 54 }, hold: false },
  { id: 'reload', action: 'reload', label: 'touch.reload', icon: '↻', def: { x: 0.76, y: 0.42, size: 50 }, hold: false },
  { id: 'interact', action: 'interact', label: 'touch.interact', icon: '✋', def: { x: 0.66, y: 0.62, size: 56 }, hold: false },
  { id: 'weapon', action: 'weaponNext', long: 'weaponWheel', label: 'touch.weapon', icon: '⟳', def: { x: 0.94, y: 0.22, size: 50 }, hold: false },
  { id: 'focus', action: 'focus', label: 'touch.focus', icon: '◎', def: { x: 0.84, y: 0.24, size: 50 }, hold: false },
  { id: 'grenade', action: 'grenade', label: 'touch.grenade', icon: '✹', def: { x: 0.66, y: 0.84, size: 48 }, hold: false },
  { id: 'command', action: 'command', label: 'touch.command', icon: '⚑', def: { x: 0.56, y: 0.84, size: 44 }, hold: false },
  { id: 'pip', action: 'pip', label: 'touch.pip', icon: '▤', def: { x: 0.05, y: 0.1, size: 48 }, hold: false },
  { id: 'pause', action: 'pause', label: 'menu.paused', icon: 'Ⅱ', def: { x: 0.12, y: 0.1, size: 44 }, hold: false },
];

export class TouchControls {
  readonly root: HTMLDivElement;
  private stick: HTMLDivElement;
  private knob: HTMLDivElement;
  private buttons = new Map<string, HTMLDivElement>();
  private stickTouch: number | null = null;
  private stickOrigin = { x: 0, y: 0 };
  private lookTouches = new Map<number, { x: number; y: number }>();
  private buttonTouches = new Map<number, string>();
  /** Pending long-press timers per touch (-1 once fired). */
  private longPress = new Map<number, number>();
  private editing = false;
  private selected: string | null = null;
  visible = false;

  constructor(
    parent: HTMLElement,
    private input: Input,
    private layout: Record<string, TouchButtonLayout>,
    private onLayoutChange: (l: Record<string, TouchButtonLayout>) => void,
  ) {
    this.root = document.createElement('div');
    this.root.className = 'touch-layer';
    this.stick = div('touch-stick');
    this.knob = div('touch-knob');
    this.stick.appendChild(this.knob);
    this.root.appendChild(this.stick);
    for (const b of TOUCH_BUTTONS) {
      const el = div('touch-btn');
      el.dataset.id = b.id;
      el.innerHTML = `<span class="ic">${b.icon}</span><span class="lb">${t(b.label)}</span>`;
      this.buttons.set(b.id, el);
      this.root.appendChild(el);
    }
    parent.appendChild(this.root);
    this.applyLayout();
    const opts = { passive: false } as const;
    this.root.addEventListener('touchstart', (e) => this.onStart(e), opts);
    this.root.addEventListener('touchmove', (e) => this.onMove(e), opts);
    this.root.addEventListener('touchend', (e) => this.onEnd(e), opts);
    this.root.addEventListener('touchcancel', (e) => this.onEnd(e), opts);
    window.addEventListener('resize', () => this.applyLayout());
    this.setVisible(false);
  }

  setVisible(v: boolean): void {
    this.visible = v;
    this.root.style.display = v ? 'block' : 'none';
    if (!v) this.releaseAll();
  }

  layoutOf(id: string): TouchButtonLayout {
    const def = TOUCH_BUTTONS.find((b) => b.id === id)!.def;
    return { ...def, ...this.layout[id] };
  }

  applyLayout(): void {
    const w = window.innerWidth,
      h = window.innerHeight;
    // Scale buttons a bit with screen height so they stay thumb-sized on tablets and small phones.
    const scale = Math.min(1.25, Math.max(0.75, h / 420));
    for (const [id, el] of this.buttons) {
      const l = this.layoutOf(id);
      const s = l.size * scale;
      el.style.width = el.style.height = `${s}px`;
      el.style.left = `${l.x * w - s / 2}px`;
      el.style.top = `${l.y * h - s / 2}px`;
      el.style.fontSize = `${Math.max(10, s * 0.32)}px`;
    }
  }

  /** Enter layout-edit mode: drag buttons, +/- to resize. */
  setEditing(on: boolean): void {
    this.editing = on;
    this.root.classList.toggle('editing', on);
    this.releaseAll();
    if (!on) this.select(null);
  }

  private select(id: string | null): void {
    this.selected = id;
    for (const [bid, el] of this.buttons) el.classList.toggle('selected', bid === id);
  }

  resize(delta: number): void {
    if (!this.selected) return;
    const l = this.layoutOf(this.selected);
    l.size = Math.max(36, Math.min(140, l.size + delta));
    this.layout[this.selected] = l;
    this.applyLayout();
    this.onLayoutChange(this.layout);
  }

  resetLayout(): void {
    for (const k of Object.keys(this.layout)) delete this.layout[k];
    this.applyLayout();
    this.onLayoutChange(this.layout);
  }

  private buttonAt(x: number, y: number): string | null {
    for (const [id, el] of this.buttons) {
      const r = el.getBoundingClientRect();
      const pad = 6;
      if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) return id;
    }
    return null;
  }

  private onStart(e: TouchEvent): void {
    e.preventDefault();
    this.input.setDevice('touch');
    for (const tch of Array.from(e.changedTouches)) {
      const { clientX: x, clientY: y, identifier: id } = tch;
      const btn = this.buttonAt(x, y);
      if (this.editing) {
        if (btn) {
          this.select(btn);
          this.buttonTouches.set(id, btn);
        }
        continue;
      }
      if (btn) {
        const def = TOUCH_BUTTONS.find((b) => b.id === btn)!;
        this.buttonTouches.set(id, btn);
        this.buttons.get(btn)!.classList.add('down');
        if (def.hold) this.input.setVirtual(def.action, `touch-${btn}`, true);
        else if (def.long) {
          const long = def.long;
          this.longPress.set(id, window.setTimeout(() => {
            this.longPress.set(id, -1);
            this.input.tap(long);
          }, 420));
        } else this.input.tap(def.action);
        if (btn === 'fire') this.lookTouches.set(id, { x, y });
        continue;
      }
      if (x < window.innerWidth * 0.42 && this.stickTouch === null) {
        this.stickTouch = id;
        this.stickOrigin = { x, y };
        this.stick.style.left = `${x - 60}px`;
        this.stick.style.top = `${y - 60}px`;
        this.stick.classList.add('active');
        this.knob.style.transform = 'translate(0px,0px)';
      } else {
        this.lookTouches.set(id, { x, y });
      }
    }
  }

  private onMove(e: TouchEvent): void {
    e.preventDefault();
    for (const tch of Array.from(e.changedTouches)) {
      const { clientX: x, clientY: y, identifier: id } = tch;
      if (this.editing) {
        const btn = this.buttonTouches.get(id);
        if (btn) {
          const l = this.layoutOf(btn);
          l.x = Math.min(0.98, Math.max(0.02, x / window.innerWidth));
          l.y = Math.min(0.98, Math.max(0.02, y / window.innerHeight));
          this.layout[btn] = l;
          this.applyLayout();
        }
        continue;
      }
      if (id === this.stickTouch) {
        const R = 55;
        let dx = x - this.stickOrigin.x,
          dy = y - this.stickOrigin.y;
        const len = Math.hypot(dx, dy);
        if (len > R) {
          dx = (dx / len) * R;
          dy = (dy / len) * R;
        }
        this.knob.style.transform = `translate(${dx}px,${dy}px)`;
        // Slight dead zone + full-deflection sprint handled by gameplay (|move|>0.95).
        const nx = dx / R,
          ny = -dy / R;
        const m = Math.hypot(nx, ny);
        const k = m < 0.12 ? 0 : (m - 0.12) / 0.88 / (m || 1);
        this.input.setTouchMove(nx * k, ny * k);
        this.input.setVirtual('sprint', 'touch-stick', len >= R * 0.98 && ny > 0.7);
        continue;
      }
      const last = this.lookTouches.get(id);
      if (last) {
        const k = 0.0045 * this.input.touchSensitivity;
        this.input.addLook((x - last.x) * k, (y - last.y) * k);
        last.x = x;
        last.y = y;
      }
    }
  }

  private onEnd(e: TouchEvent): void {
    e.preventDefault();
    for (const tch of Array.from(e.changedTouches)) {
      const id = tch.identifier;
      if (this.editing) {
        if (this.buttonTouches.delete(id)) this.onLayoutChange(this.layout);
        continue;
      }
      if (id === this.stickTouch) {
        this.stickTouch = null;
        this.stick.classList.remove('active');
        this.input.setTouchMove(0, 0);
        this.input.setVirtual('sprint', 'touch-stick', false);
      }
      this.lookTouches.delete(id);
      const btn = this.buttonTouches.get(id);
      if (btn) {
        this.buttonTouches.delete(id);
        this.buttons.get(btn)!.classList.remove('down');
        const def = TOUCH_BUTTONS.find((b) => b.id === btn)!;
        if (def.hold) this.input.setVirtual(def.action, `touch-${btn}`, false);
        const lp = this.longPress.get(id);
        if (lp !== undefined) {
          this.longPress.delete(id);
          // Released before the long press fired: a plain tap.
          if (lp !== -1) {
            clearTimeout(lp);
            this.input.tap(def.action);
          }
        }
      }
    }
  }

  private releaseAll(): void {
    for (const [, btn] of this.buttonTouches) {
      const def = TOUCH_BUTTONS.find((b) => b.id === btn)!;
      this.input.setVirtual(def.action, `touch-${btn}`, false);
      this.buttons.get(btn)?.classList.remove('down');
    }
    this.buttonTouches.clear();
    this.lookTouches.clear();
    this.stickTouch = null;
    this.stick.classList.remove('active');
    this.input.setTouchMove(0, 0);
    this.input.setVirtual('sprint', 'touch-stick', false);
  }

  /** Highlight the fire button when the crosshair is on an enemy (auto-fire feedback). */
  setTargetLock(on: boolean): void {
    this.buttons.get('fire')?.classList.toggle('lock', on);
  }
}

function div(cls: string): HTMLDivElement {
  const d = document.createElement('div');
  d.className = cls;
  return d;
}
