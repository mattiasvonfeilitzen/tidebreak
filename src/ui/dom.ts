/** Tiny DOM helpers – no UI framework, just typed element builders. */
type Child = Node | string | number | null | undefined | false;
type Props = Partial<Record<string, unknown>> & { class?: string; style?: string; dataset?: Record<string, string> };

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props | null = null, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = String(v);
      else if (k === 'style') el.setAttribute('style', String(v));
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
      else if (k in el && typeof v !== 'string') (el as unknown as Record<string, unknown>)[k] = v;
      else el.setAttribute(k, String(v));
    }
  }
  append(el, children);
  return el;
}

export function append(el: HTMLElement, children: Child[]): void {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
}

export function clear(el: HTMLElement): void {
  while (el.firstChild) el.removeChild(el.firstChild);
}

/** A menu button that also plays the UI click sound via the global hook. */
export function button(label: string, onClick: () => void, opts: { cls?: string; disabled?: boolean; id?: string } = {}): HTMLButtonElement {
  return h(
    'button',
    {
      class: `btn ${opts.cls ?? ''}`,
      disabled: opts.disabled ?? false,
      id: opts.id,
      onclick: () => {
        uiHooks.click();
        onClick();
      },
      onmouseenter: () => uiHooks.hover(),
    },
    label,
  );
}

/** Set by the audio system so plain UI code can make sounds without importing it. */
export const uiHooks = { click: () => {}, hover: () => {} };

export function slider(value: number, min: number, max: number, step: number, onInput: (v: number) => void, fmt: (v: number) => string = (v) => String(v)): HTMLElement {
  const out = h('span', { class: 'slider-val' }, fmt(value));
  const input = h('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value) });
  input.addEventListener('input', () => {
    const v = Number(input.value);
    out.textContent = fmt(v);
    onInput(v);
  });
  return h('span', { class: 'slider' }, input, out);
}

export function toggle(value: boolean, onChange: (v: boolean) => void, labels: [string, string]): HTMLElement {
  const b = h('button', { class: `btn toggle ${value ? 'on' : ''}` }, value ? labels[0] : labels[1]);
  b.addEventListener('click', () => {
    value = !value;
    b.classList.toggle('on', value);
    b.textContent = value ? labels[0] : labels[1];
    uiHooks.click();
    onChange(value);
  });
  return b;
}

export function select<T extends string>(value: T, options: { id: T; name: string }[], onChange: (v: T) => void): HTMLElement {
  const s = h('select', { class: 'select' }, ...options.map((o) => h('option', { value: o.id, selected: o.id === value }, o.name)));
  s.addEventListener('change', () => {
    uiHooks.click();
    onChange(s.value as T);
  });
  return s;
}

export function row(label: string, control: HTMLElement): HTMLElement {
  return h('label', { class: 'row' }, h('span', { class: 'row-label' }, label), control);
}

/** Floating notification ("Sparat.", quest updates, loot). */
export function toast(text: string, kind: 'info' | 'good' | 'bad' | 'quest' = 'info', ms = 2600): void {
  let host = document.getElementById('toasts');
  if (!host) {
    host = h('div', { id: 'toasts' });
    document.getElementById('app')!.appendChild(host);
  }
  const el = h('div', { class: `toast ${kind}` }, text);
  host.appendChild(el);
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => el.remove(), ms + 500);
}

export function formatPlaytime(sec: number): string {
  const h_ = Math.floor(sec / 3600),
    m = Math.floor((sec % 3600) / 60);
  return `${h_}h ${String(m).padStart(2, '0')}m`;
}
