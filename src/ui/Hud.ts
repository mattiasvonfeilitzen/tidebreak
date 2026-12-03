/**
 * In-game HUD (DOM overlay). Updated from Game each frame with throttling so
 * DOM writes stay cheap on mobile.
 */
import { h } from './dom';
import { t } from '../i18n';

export class Hud {
  readonly el: HTMLElement;
  readonly crosshair: HTMLElement;
  private hit: HTMLElement;
  private fps: HTMLElement;
  private promptEl: HTMLElement;
  private lastPrompt = '';

  constructor(root: HTMLElement) {
    this.crosshair = h('div', { class: 'crosshair' });
    this.hit = h('div', { class: 'hitmarker' });
    this.fps = h('div', { class: 'fps' });
    this.promptEl = h('div', { class: 'prompt' });
    this.el = h('div', { class: 'hud passive', id: 'hud' }, this.crosshair, this.hit, this.fps, this.promptEl);
    root.appendChild(this.el);
  }

  setVisible(v: boolean): void {
    this.el.style.display = v ? '' : 'none';
  }

  setFps(n: number | null): void {
    this.fps.textContent = n === null ? '' : t('hud.fps', { n: Math.round(n) });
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

  remove(): void {
    this.el.remove();
  }
}
