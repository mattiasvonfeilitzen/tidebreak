/**
 * Gamepad API polling (standard mapping). Bonus feature: works with Xbox /
 * PlayStation style pads in Chrome and Firefox.
 */
import type { Input } from './Input';
import type { Action } from './actions';

const BUTTONS: Record<number, Action> = {
  0: 'jump',
  1: 'crouch',
  2: 'reload',
  3: 'interact',
  4: 'grenade',
  5: 'focus',
  6: 'aim',
  7: 'fire',
  8: 'pip',
  9: 'pause',
  10: 'sprint',
  11: 'command',
  12: 'weaponPrev',
  13: 'weaponNext',
  14: 'weaponWheel',
  15: 'light',
};
const DEAD = 0.18;
const dz = (v: number) => (Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD));

export class GamepadPoller {
  constructor(private input: Input) {}

  poll(dt: number): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const pad = [...navigator.getGamepads()].find((p) => p && p.connected);
    if (!pad) return;
    const lx = dz(pad.axes[0] ?? 0),
      ly = dz(pad.axes[1] ?? 0),
      rx = dz(pad.axes[2] ?? 0),
      ry = dz(pad.axes[3] ?? 0);
    let active = lx || ly || rx || ry;
    this.input.setPadMove(lx, -ly);
    const look = 2.6 * this.input.sensitivity * dt;
    this.input.addLook(rx * Math.abs(rx) * look, ry * Math.abs(ry) * look);
    pad.buttons.forEach((b, i) => {
      const a = BUTTONS[i];
      if (!a) return;
      if (b.pressed) active = 1;
      this.input.setVirtual(a, 'pad', b.pressed || b.value > 0.5);
    });
    if (active) this.input.setDevice('gamepad');
  }
}
