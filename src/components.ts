import { COLOR_HEX, shapeSvg } from './shapes';
import type { MissionPatch } from './systems/types';
import { formatTime, h, svgEl } from './ui';
import { play } from './audio';

export function patchCard(patch: MissionPatch, big = false): HTMLElement {
  return h(
    'div',
    { class: `patch ${big ? 'patch-big' : ''}`, style: `--patch:${COLOR_HEX[patch.color]}` },
    h('div', { class: 'patch-title' }, 'MISSION PATCH'),
    h('div', { class: 'patch-badge' }, h('span', { class: 'patch-number' }, `#${patch.number}`)),
    h('div', { class: 'patch-color' }, patch.color),
    h('div', { class: 'patch-symbols' }, ...patch.symbols.map((s) => svgEl(shapeSvg(s, '#F7F9FC', { size: big ? 44 : 30, strokeWidth: 8 })))),
  );
}

/** A soft countdown: it chimes at zero and can be extended, but never blocks the class. */
export function softTimer(seconds: number, label: string): { el: HTMLElement; stop: () => void } {
  let remaining = seconds;
  let chimed = false;
  const time = h('span', { class: 'soft-time' }, formatTime(remaining));
  const more = h('button', { class: 'btn btn-small', onclick: () => { remaining += 30; chimed = false; el.classList.remove('over'); paint(); } }, '+30 s');
  const el = h('div', { class: 'soft-timer' }, h('span', { class: 'soft-label' }, label), time, more);
  function paint(): void {
    time.textContent = remaining > 0 ? formatTime(remaining) : "TIME'S UP";
  }
  const id = window.setInterval(() => {
    remaining -= 1;
    if (remaining <= 0) {
      remaining = 0;
      if (!chimed) {
        chimed = true;
        el.classList.add('over');
        play('chime');
      }
    }
    paint();
  }, 1000);
  return { el, stop: () => window.clearInterval(id) };
}
