import { assignRoles, ROLE_INFO } from '../roster';
import { getRotation, state } from '../state';
import { h } from '../ui';
import type { Nav } from './nav';

/** Shows who does which job this round. Tap a name to mark a student absent today. */
export function crewScreen(root: HTMLElement, nav: Nav): () => void {
  const screen = h('div', { class: 'screen crew-screen' });

  function render(): void {
    screen.innerHTML = '';
    const present = state.settings.roster.filter((n) => !state.absent.has(n));
    const roles = assignRoles(present, state.settings, getRotation());
    const grid = h('div', { class: 'crew-grid' });
    for (const a of roles) {
      const info = a.role === 'crew' ? { name: 'Crew', icon: '👩‍🚀', job: 'Mini whiteboards and signal cards. Signal Comms, don\'t call out.' } : ROLE_INFO[a.role];
      grid.append(
        h(
          'div',
          { class: `crew-card role-${a.role}` },
          h('div', { class: 'crew-role' }, `${info.icon} ${info.name}`),
          h('div', { class: 'crew-names' }, ...a.names.map((n) => h('button', { class: 'name-btn', title: 'Tap if absent today', onclick: () => toggleAbsent(n) }, n))),
          h('div', { class: 'crew-job' }, info.job),
        ),
      );
    }
    const absent = [...state.absent];
    screen.append(
      h('h1', { class: 'screen-title' }, `ROUND ${state.round?.number ?? 1} CREW`),
      h('p', { class: 'subtitle' }, 'Swap seats! Mission Control: take the Flight Manual and face the back wall.'),
      grid,
      absent.length
        ? h('p', { class: 'absent' }, 'Absent today: ', ...absent.map((n) => h('button', { class: 'name-btn small', onclick: () => toggleAbsent(n) }, `${n} ↩`)))
        : h('p', { class: 'absent hint-text' }, 'Someone absent? Tap their name to skip them today.'),
      h('div', { class: 'actions' }, h('button', { class: 'btn btn-primary btn-big', onclick: () => nav.go('briefing') }, 'CREW READY ➜ BRIEFING')),
    );
  }

  function toggleAbsent(name: string): void {
    if (state.absent.has(name)) state.absent.delete(name);
    else state.absent.add(name);
    render();
  }

  render();
  root.append(screen);
  return () => screen.remove();
}
