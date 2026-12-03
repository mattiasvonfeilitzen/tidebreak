/**
 * Character creation: name, simple appearance and the 21 starting
 * attribute points (each 1–10). Validation lives in game/stats so the
 * rules are unit-tested; this is just the form.
 */
import { h, button, clear, select, row } from './dom';
import { t, tList } from '../i18n';
import { ATTRIBUTES, type AttributeId, type Appearance } from '../state/GameState';
import { START_POINTS, ATTR_MIN, ATTR_MAX, attributePointsUsed, validStartAttributes } from '../game/stats';
import type { Difficulty } from '../core/Settings';
import { SKIN, HAIR } from '../render/models/characters';

export interface CharCreateResult {
  name: string;
  appearance: Appearance;
  attributes: Record<AttributeId, number>;
  difficulty: Difficulty;
}

/** SVG head-and-shoulders portrait from the appearance choices. */
function portrait(a: Appearance): string {
  const skin = SKIN[a.skin] ?? SKIN[1]!;
  const hair = HAIR[a.hairColor] ?? HAIR[0]!;
  const styles = [
    '',
    '<path d="M30 34 Q50 14 70 34 L70 30 Q50 8 30 30Z" fill="H"/>',
    '<path d="M30 36 Q50 12 70 36 L70 30 Q50 8 30 30Z" fill="H"/><path d="M68 34 Q82 46 74 70 L68 66 Q74 50 66 38Z" fill="H"/>',
    '<g fill="H"><circle cx="34" cy="30" r="7"/><circle cx="44" cy="23" r="8"/><circle cx="56" cy="23" r="8"/><circle cx="66" cy="30" r="7"/></g>',
    '<path d="M28 40 Q50 6 72 40 L76 84 L66 84 L68 42 Q50 24 32 42 L34 84 L24 84Z" fill="H"/>',
  ];
  const hairSvg = (styles[a.hair] ?? '').replace(/H/g, hair);
  const scar = a.scar ? '<path d="M58 38 L64 54" stroke="#7a3a2a" stroke-width="2" stroke-linecap="round"/>' : '';
  return `<svg viewBox="0 0 100 110" class="portrait" aria-hidden="true">
    <path d="M14 110 Q16 80 50 76 Q84 80 86 110Z" fill="#3a4a4a"/><path d="M40 70 L60 70 L58 80 L42 80Z" fill="${skin}"/>
    <ellipse cx="50" cy="46" rx="20" ry="25" fill="${skin}"/>${hairSvg}
    <circle cx="42" cy="46" r="2.2" fill="#1a1a1a"/><circle cx="58" cy="46" r="2.2" fill="#1a1a1a"/>
    <path d="M44 60 Q50 63 56 60" stroke="#5a3a30" stroke-width="1.6" fill="none"/>${scar}
    <path d="M14 110 Q16 86 34 80 L50 96 L66 80 Q84 86 86 110Z" fill="#24404a"/><circle cx="50" cy="96" r="2" fill="#e0a030"/>
  </svg>`;
}

export function charCreateScreen(root: HTMLElement, difficulty: Difficulty, onStart: (r: CharCreateResult) => void, onBack: () => void): void {
  const attrs: Record<AttributeId, number> = { str: 3, end: 4, pre: 4, tec: 4, cha: 3, ins: 3 };
  const look: Appearance = { skin: 1, hair: 1, hairColor: 1, scar: false };
  let diff = difficulty;
  const name = h('input', { type: 'text', value: 'Bärgare', maxlength: '20', id: 'new-name', class: 'select' });
  const pic = h('div', { class: 'portrait-wrap' });
  const looks = h('div', { class: 'cc-looks' });
  const attrBox = h('div', { class: 'cc-attrs' });
  const left = h('div', { class: 'cc-left dim' });
  const start = button(t('create.start'), () => {
    if (!validStartAttributes(attrs)) return;
    onStart({ name: name.value.trim() || 'Bärgare', appearance: { ...look }, attributes: { ...attrs }, difficulty: diff });
  }, { cls: 'primary', id: 'btn-start' });

  const swatches = (label: string, colors: readonly string[], get: () => number, set: (i: number) => void) =>
    row(label, h('span', { class: 'swatches' }, ...colors.map((c, i) => {
      const b = h('button', { class: `swatch ${get() === i ? 'on' : ''}`, style: `background:${c}`, 'aria-label': `${label} ${i + 1}` });
      b.addEventListener('click', () => {
        set(i);
        render();
      });
      return b;
    })));

  const render = () => {
    pic.innerHTML = portrait(look);
    clear(looks);
    looks.append(
      swatches(t('create.skin'), SKIN, () => look.skin, (i) => (look.skin = i)),
      row(t('create.hair'), h('span', { class: 'swatches' }, ...tList('create.hairs').map((n, i) => button(n, () => ((look.hair = i), render()), { cls: `small ${look.hair === i ? 'active' : ''}` })))),
      swatches(t('create.hairColor'), HAIR, () => look.hairColor, (i) => (look.hairColor = i)),
      row(t('create.scar'), button(look.scar ? '✓' : '—', () => ((look.scar = !look.scar), render()), { cls: `small ${look.scar ? 'active' : ''}`, id: 'cc-scar' })),
    );
    clear(attrBox);
    const left_ = START_POINTS - attributePointsUsed(attrs);
    attrBox.append(h('div', { class: `cc-points ${left_ === 0 ? 'good' : 'attn'}`, id: 'cc-points' }, t('create.points', { n: left_ })));
    for (const a of ATTRIBUTES) {
      attrBox.append(
        h(
          'div',
          { class: 'cc-attr' },
          h('b', null, t(`attr.${a}`)),
          button('−', () => {
            if (attrs[a] > ATTR_MIN) attrs[a]--;
            render();
          }, { cls: 'small', disabled: attrs[a] <= ATTR_MIN, id: `cc-${a}-dec` }),
          h('span', { class: 'cc-val' }, String(attrs[a])),
          button('+', () => {
            if (attrs[a] < ATTR_MAX && attributePointsUsed(attrs) < START_POINTS) attrs[a]++;
            render();
          }, { cls: 'small', disabled: attrs[a] >= ATTR_MAX || left_ <= 0, id: `cc-${a}-inc` }),
          h('small', { class: 'dim' }, t(`attrDesc.${a}`)),
        ),
      );
    }
    start.disabled = !validStartAttributes(attrs);
  };
  left.append(t('create.hint'));
  const el = h(
    'div',
    { class: 'screen dim', id: 'new-game' },
    h(
      'div',
      { class: 'panel dialog cc' },
      h('h2', null, t('create.title')),
      h(
        'div',
        { class: 'cc-grid scroll' },
        h('div', null, pic, row(t('create.name'), name), h('div', { class: 'sect' }, t('create.looks')), looks, row(t('create.difficulty'), select<Difficulty>(diff, (['easy', 'normal', 'hard', 'survival'] as const).map((id) => ({ id, name: t(`settings.diff.${id}`) })), (v) => (diff = v)))),
        h('div', null, h('div', { class: 'sect' }, t('create.attrs')), left, attrBox),
      ),
      h('div', { class: 'dialog-foot' }, button(t('create.back'), onBack), start),
    ),
  );
  root.appendChild(el);
  render();
}
