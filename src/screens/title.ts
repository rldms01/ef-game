import { MANUAL_VERSION } from '../mission';
import { roundTiming, STAGE_LABEL } from '../settings';
import { loadHistory, state } from '../state';
import { h, pipSvg, stationSvg, svgEl } from '../ui';
import type { Nav } from './nav';

export function titleScreen(root: HTMLElement, nav: Nav): () => void {
  const s = state.settings;
  const history = loadHistory();
  const saved = history.filter((e) => e.result.success).length;
  const badgeCount = history.reduce((n, e) => n + e.badges.length, 0);
  const t = roundTiming(s.roundLength);

  const screen = h(
    'div',
    { class: 'screen title-screen' },
    h('div', { class: 'stars' }),
    h('div', { class: 'title-art' }, svgEl(stationSvg(1), 'title-station'), svgEl(pipSvg('happy'), 'title-pip float')),
    h('h1', { class: 'game-title' }, 'ORBIT CREW'),
    h('p', { class: 'tagline' }, 'Aurora Station needs your crew. Talk it through, fix it together.'),
    h(
      'div',
      { class: 'chips' },
      h('span', { class: 'chip' }, `Stage: ${STAGE_LABEL[s.stage]}`),
      h('span', { class: 'chip' }, s.stage === 'training' ? 'No timer (Training)' : `${s.roundLength}-minute rounds · ${t.repair / 60} min repair`),
      h('span', { class: 'chip' }, `Needs Flight Manual v${MANUAL_VERSION}`),
    ),
    h(
      'div',
      { class: 'title-actions' },
      h('button', { class: 'btn btn-primary btn-huge', onclick: () => nav.startRound() }, '🚀 START MISSION'),
      h(
        'div',
        { class: 'title-secondary' },
        h('button', { class: 'btn', onclick: () => nav.go('settings') }, '⚙️ Teacher Settings'),
        h('a', { class: 'btn', href: './print.html' }, '🖨️ Print Materials'),
      ),
    ),
    history.length
      ? h('p', { class: 'mission-wall' }, `Mission Wall: ${history.length} rounds played · ${saved} stations saved · ${badgeCount} badges earned`)
      : null,
  );
  root.append(screen);
  return () => screen.remove();
}
