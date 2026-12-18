// Small DOM helpers and shared pictures.

type Child = Node | string | number | null | undefined | false;
type Attrs = Record<string, string | number | boolean | EventListener | undefined | null>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs | null = null, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === undefined || value === null || value === false) continue;
      if (key.startsWith('on') && typeof value === 'function') {
        el.addEventListener(key.slice(2).toLowerCase(), value as EventListener);
      } else if (key === 'html') {
        el.innerHTML = String(value);
      } else if (value === true) {
        el.setAttribute(key, '');
      } else {
        el.setAttribute(key, String(value));
      }
    }
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

export function svgEl(markup: string, className = ''): HTMLElement {
  const span = document.createElement('span');
  span.className = `svg-wrap ${className}`.trim();
  span.innerHTML = markup;
  return span;
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export type PipMood = 'happy' | 'worried' | 'cheer' | 'sleep';

/** Pip, the station's little floating helper robot. */
export function pipSvg(mood: PipMood = 'happy'): string {
  const eyes: Record<PipMood, string> = {
    happy: '<circle cx="40" cy="52" r="6" fill="#7CF5FF"/><circle cx="70" cy="52" r="6" fill="#7CF5FF"/>',
    worried:
      '<circle cx="40" cy="54" r="6" fill="#7CF5FF"/><circle cx="70" cy="54" r="6" fill="#7CF5FF"/><path d="M31 42 L47 46 M79 42 L63 46" stroke="#7CF5FF" stroke-width="4" stroke-linecap="round"/>',
    cheer:
      '<path d="M33 55 Q40 45 47 55 M63 55 Q70 45 77 55" stroke="#7CF5FF" stroke-width="5" fill="none" stroke-linecap="round"/>',
    sleep:
      '<path d="M33 54 Q40 59 47 54 M63 54 Q70 59 77 54" stroke="#7CF5FF" stroke-width="4" fill="none" stroke-linecap="round"/>',
  };
  const mouth: Record<PipMood, string> = {
    happy: '<path d="M45 66 Q55 74 65 66" stroke="#7CF5FF" stroke-width="4" fill="none" stroke-linecap="round"/>',
    worried: '<path d="M46 71 Q55 64 64 71" stroke="#7CF5FF" stroke-width="4" fill="none" stroke-linecap="round"/>',
    cheer: '<path d="M43 64 Q55 80 67 64 Z" fill="#7CF5FF"/>',
    sleep: '<circle cx="55" cy="69" r="3" fill="#7CF5FF"/>',
  };
  const zzz = mood === 'sleep' ? '<text x="88" y="22" font-size="18" font-weight="700" fill="currentColor">z</text><text x="98" y="10" font-size="13" font-weight="700" fill="currentColor">z</text>' : '';
  return `<svg class="pip pip-${mood}" viewBox="0 0 110 110" role="img" aria-label="Pip the helper robot">
    <line x1="55" y1="6" x2="55" y2="20" stroke="#14213D" stroke-width="4"/>
    <circle cx="55" cy="6" r="5" fill="#FF8A3D" stroke="#14213D" stroke-width="3"/>
    <rect x="12" y="20" width="86" height="72" rx="30" fill="#F7F9FC" stroke="#14213D" stroke-width="5"/>
    <rect x="23" y="33" width="64" height="47" rx="20" fill="#14213D"/>
    ${eyes[mood]}${mouth[mood]}
    <ellipse cx="55" cy="104" rx="22" ry="4" fill="#14213D" opacity="0.15"/>
    <rect x="2" y="46" width="12" height="22" rx="6" fill="#FF8A3D" stroke="#14213D" stroke-width="4"/>
    <rect x="96" y="46" width="12" height="22" rx="6" fill="#FF8A3D" stroke="#14213D" stroke-width="4"/>
    ${zzz}
  </svg>`;
}

/** A friendly picture of Aurora Station. */
export function stationSvg(broken: number = 0): string {
  const sparks = broken
    ? '<g class="blink"><path d="M150 40 l6 10 -8 2 6 10" stroke="#FF8A3D" stroke-width="4" fill="none"/><path d="M250 120 l6 10 -8 2 6 10" stroke="#FF8A3D" stroke-width="4" fill="none"/></g>'
    : '';
  return `<svg class="station" viewBox="0 0 400 180" role="img" aria-label="Aurora Station">
    <g stroke="#14213D" stroke-width="4" stroke-linejoin="round">
      <rect x="10" y="30" width="110" height="50" rx="6" fill="#2F6FED"/>
      <rect x="10" y="100" width="110" height="50" rx="6" fill="#2F6FED"/>
      <rect x="280" y="30" width="110" height="50" rx="6" fill="#2F6FED"/>
      <rect x="280" y="100" width="110" height="50" rx="6" fill="#2F6FED"/>
      <path d="M38 30 V80 M66 30 V80 M94 30 V80 M38 100 V150 M66 100 V150 M94 100 V150 M308 30 V80 M336 30 V80 M364 30 V80 M308 100 V150 M336 100 V150 M364 100 V150" stroke-width="2"/>
      <rect x="120" y="84" width="160" height="12" fill="#C9D3E3"/>
      <rect x="150" y="58" width="100" height="64" rx="28" fill="#F7F9FC"/>
      <circle cx="178" cy="90" r="9" fill="#7CF5FF"/><circle cx="200" cy="90" r="9" fill="#7CF5FF"/><circle cx="222" cy="90" r="9" fill="#7CF5FF"/>
      <rect x="185" y="30" width="30" height="28" rx="6" fill="#FF8A3D"/>
      <rect x="185" y="122" width="30" height="24" rx="6" fill="#C9D3E3"/>
    </g>${sparks}
  </svg>`;
}

/** Remove every child and timer-safe cleanup holder. */
export function clear(el: HTMLElement): void {
  while (el.firstChild) el.removeChild(el.firstChild);
}
