/**
 * Unified input. Keyboard/mouse, touch (via TouchControls) and gamepad all
 * write into the same action state, so gameplay code never asks which device
 * is in use. Gameplay calls:
 *   input.down('fire')      – held
 *   input.pressed('jump')   – went down since the last sim step
 *   input.move              – {x,y} in [-1,1], y forward
 *   input.consumeLook()     – accumulated look delta in radians
 */
import { ACTIONS, KEY_BINDINGS, MOVE_KEYS, type Action } from './actions';

export type Device = 'keyboard' | 'touch' | 'gamepad';

export class Input {
  private held = new Set<Action>();
  private justPressed = new Set<Action>();
  private keys = new Set<string>();
  /** Virtual sources (touch buttons, gamepad) per action, so releasing one device doesn't release another. */
  private virtual = new Map<Action, Set<string>>();
  readonly move = { x: 0, y: 0 };
  private touchMove = { x: 0, y: 0 };
  private padMove = { x: 0, y: 0 };
  private lookX = 0;
  private lookY = 0;
  /** Multiplied into mouse look. */
  sensitivity = 1;
  touchSensitivity = 1;
  invertY = false;
  lastDevice: Device = 'keyboard';
  pointerLocked = false;
  /** When false (menus open), keyboard actions still register but look is ignored. */
  gameplayActive = false;
  private listeners: (() => void)[] = [];
  /** performance.now() until which mouse-look deltas are ignored (after lock). */
  private lockGrace = 0;
  private onDeviceChange = new Set<(d: Device) => void>();

  constructor(private canvas: HTMLElement | null = null) {}

  attach(): void {
    const on = <K extends keyof WindowEventMap>(t: K, f: (e: WindowEventMap[K]) => void, opts?: AddEventListenerOptions) => {
      window.addEventListener(t, f as EventListener, opts);
      this.listeners.push(() => window.removeEventListener(t, f as EventListener, opts));
    };
    on('keydown', (e) => {
      if (e.repeat) return;
      if (isTyping(e)) return;
      this.setDevice('keyboard');
      this.keys.add(e.code);
      for (const a of KEY_BINDINGS[e.code] ?? []) this.press(a);
      if (['Tab', 'F5', 'F8', 'F9', 'Space'].includes(e.code) && this.gameplayActive) e.preventDefault();
    });
    on('keyup', (e) => {
      this.keys.delete(e.code);
      for (const a of KEY_BINDINGS[e.code] ?? []) this.release(a);
    });
    on('blur', () => this.reset());
    on('mousemove', (e) => {
      if (!this.pointerLocked || !this.gameplayActive) return;
      // Chromium can report one huge bogus delta right after pointer lock is
      // acquired (the jump from the clicked button to the screen centre);
      // ignore events during a short grace period and any absurd outliers.
      if (e.timeStamp < this.lockGrace || Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return;
      const k = 0.0022 * this.sensitivity;
      this.lookX += e.movementX * k;
      this.lookY += e.movementY * k * (this.invertY ? -1 : 1);
    });
    on('mousedown', (e) => {
      if (!this.pointerLocked) return;
      this.setDevice('keyboard');
      if (e.button === 0) this.press('fire');
      if (e.button === 2) this.press('aim');
      if (e.button === 1) this.press('focus');
    });
    on('mouseup', (e) => {
      if (e.button === 0) this.release('fire');
      if (e.button === 2) this.release('aim');
      if (e.button === 1) this.release('focus');
    });
    on(
      'wheel',
      (e) => {
        if (!this.pointerLocked) return;
        this.tap(e.deltaY > 0 ? 'weaponNext' : 'weaponPrev');
      },
      { passive: true },
    );
    on('contextmenu', (e) => {
      if (this.gameplayActive) e.preventDefault();
    });
    const plc = (e: Event) => {
      const was = this.pointerLocked;
      this.pointerLocked = document.pointerLockElement === this.canvas;
      if (this.pointerLocked && !was) this.lockGrace = e.timeStamp + 150;
      if (!this.pointerLocked) {
        this.release('fire');
        this.release('aim');
      }
    };
    document.addEventListener('pointerlockchange', plc);
    this.listeners.push(() => document.removeEventListener('pointerlockchange', plc));
  }

  detach(): void {
    this.listeners.forEach((f) => f());
    this.listeners = [];
  }

  requestPointerLock(): void {
    if (!this.canvas || this.lastDevice === 'touch') return;
    try {
      const p = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      p?.catch?.(() => {});
    } catch {
      /* ignored – e.g. not allowed without user gesture */
    }
  }

  exitPointerLock(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  setDevice(d: Device): void {
    if (d === this.lastDevice) return;
    this.lastDevice = d;
    document.body.dataset.device = d;
    this.onDeviceChange.forEach((f) => f(d));
  }
  onDevice(f: (d: Device) => void): () => void {
    this.onDeviceChange.add(f);
    return () => this.onDeviceChange.delete(f);
  }

  // --- action state -------------------------------------------------------
  press(a: Action): void {
    if (!this.held.has(a)) this.justPressed.add(a);
    this.held.add(a);
  }
  release(a: Action): void {
    if (this.virtual.get(a)?.size) return;
    this.held.delete(a);
  }
  /** Press + immediate release (wheel, taps). */
  tap(a: Action): void {
    this.justPressed.add(a);
  }
  /** Held state from a virtual source (touch button id, gamepad). */
  setVirtual(a: Action, source: string, isDown: boolean): void {
    let set = this.virtual.get(a);
    if (!set) this.virtual.set(a, (set = new Set()));
    if (isDown) {
      if (!set.size && !this.held.has(a)) this.justPressed.add(a);
      set.add(source);
      this.held.add(a);
    } else {
      set.delete(source);
      if (!set.size) this.held.delete(a);
    }
  }

  down(a: Action): boolean {
    return this.held.has(a);
  }
  pressed(a: Action): boolean {
    return this.justPressed.has(a);
  }
  /** Consume a press so another system on the same step doesn't also react. */
  consume(a: Action): boolean {
    const had = this.justPressed.has(a);
    this.justPressed.delete(a);
    return had;
  }

  setTouchMove(x: number, y: number): void {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }
  setPadMove(x: number, y: number): void {
    this.padMove.x = x;
    this.padMove.y = y;
  }
  addLook(dx: number, dy: number): void {
    this.lookX += dx;
    this.lookY += dy * (this.invertY ? -1 : 1);
  }
  consumeLook(): { x: number; y: number } {
    const r = { x: this.lookX, y: this.lookY };
    this.lookX = this.lookY = 0;
    return r;
  }

  /** Compute the move vector. Call once per sim step before gameplay reads it. */
  updateMove(): void {
    const k = (codes: string[]) => (codes.some((c) => this.keys.has(c)) ? 1 : 0);
    let x = k(MOVE_KEYS.right) - k(MOVE_KEYS.left) + this.touchMove.x + this.padMove.x;
    let y = k(MOVE_KEYS.forward) - k(MOVE_KEYS.back) + this.touchMove.y + this.padMove.y;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    this.move.x = x;
    this.move.y = y;
  }

  /** Clear edge-triggered presses. Call after each sim step. */
  endStep(): void {
    this.justPressed.clear();
  }

  reset(): void {
    this.held.clear();
    this.justPressed.clear();
    this.keys.clear();
    this.virtual.clear();
    this.touchMove.x = this.touchMove.y = 0;
  }

  /** For tests / debugging. */
  static get allActions(): readonly Action[] {
    return ACTIONS;
  }
}

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
}
