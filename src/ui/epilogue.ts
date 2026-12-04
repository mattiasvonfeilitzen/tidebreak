/**
 * The epilogue slideshow: one line at a time over a slow colour wash, in the
 * mood of the chosen ending. Click / Space / Enter / A advances; the last
 * slide offers to keep playing or return to the menu.
 */
import { h, button } from './dom';
import { t, tr } from '../i18n';
import type { Slide } from '../game/endings';

const TONES: Record<string, [string, string]> = {
  flottan: ['#0e2a3a', '#2a4a5a'],
  tidvakt: ['#1a1e26', '#3a4450'],
  konsortiet: ['#2a2e30', '#c8ccd0'],
  barn: ['#06201c', '#1a4a40'],
  ilse: ['#2a1a10', '#c88a3a'],
  neutral: ['#101418', '#2a3036'],
};

export class EpilogueUi {
  readonly el: HTMLElement;
  private i = 0;
  private text: HTMLElement;
  private foot: HTMLElement;
  private onKey = (e: KeyboardEvent) => {
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight') {
      e.preventDefault();
      this.next();
    }
  };

  constructor(
    root: HTMLElement,
    private slides: Slide[],
    private onContinue: () => void,
    private onMenu: () => void,
  ) {
    this.text = h('p', { class: 'epi-text', id: 'epi-text' });
    this.foot = h('div', { class: 'epi-foot' });
    this.el = h('div', { class: 'screen epilogue', id: 'epilogue' }, h('div', { class: 'epi-box' }, this.text, this.foot));
    this.el.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('button')) return;
      this.next();
    });
    window.addEventListener('keydown', this.onKey);
    root.appendChild(this.el);
    this.show();
  }

  private show(): void {
    const s = this.slides[this.i]!;
    const [a, b] = TONES[s.tone] ?? TONES.neutral!;
    this.el.style.background = `radial-gradient(ellipse at 50% 120%, ${b} 0%, ${a} 70%)`;
    this.text.classList.remove('in');
    this.text.classList.toggle('title', this.i === 0);
    void this.text.offsetWidth;
    this.text.textContent = tr(s.key);
    this.text.classList.add('in');
    this.foot.replaceChildren();
    if (this.i === this.slides.length - 1)
      this.foot.append(button(t('epilogue.continue'), () => this.done(this.onContinue), { cls: 'primary', id: 'epi-continue' }), button(t('epilogue.menu'), () => this.done(this.onMenu), { id: 'epi-menu' }));
    else this.foot.append(h('span', { class: 'dim small' }, `${this.i + 1} / ${this.slides.length} · ${t('epilogue.next')}`));
  }

  /** Gamepad / touch advance. */
  next(): void {
    if (this.i < this.slides.length - 1) {
      this.i++;
      this.show();
    }
  }

  private done(fn: () => void): void {
    this.remove();
    fn();
  }

  remove(): void {
    window.removeEventListener('keydown', this.onKey);
    this.el.remove();
  }
}
