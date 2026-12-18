import { play } from '../audio';
import { patchCard, softTimer } from '../components';
import { SYSTEM_INFO } from '../mission';
import { roundTiming, type SystemId } from '../settings';
import { state } from '../state';
import { STRATEGIES } from '../strategies';
import { formatTime, h, stationSvg, svgEl } from '../ui';
import type { Nav } from './nav';

export function briefingScreen(root: HTMLElement, nav: Nav): () => void {
  const round = state.round!;
  const { mission, plan } = round;
  const timing = roundTiming(state.settings.roundLength);
  const timer = softTimer(timing.briefing, 'BRIEFING');
  const maxPredict = mission.repairSeconds ?? 300;
  if (!plan.predictedSeconds) plan.predictedSeconds = Math.round(maxPredict / 2 / 15) * 15;
  if (mission.systems.length === 1) plan.order = mission.systems.slice();

  // 1. Order
  const orderRow = h('div', { class: 'order-row' });
  const launch = h('button', { class: 'btn btn-primary btn-big launch' }, '🚀 LAUNCH REPAIR');
  function paintOrder(): void {
    orderRow.innerHTML = '';
    for (const id of mission.systems) {
      const pos = plan.order.indexOf(id);
      const info = SYSTEM_INFO[id];
      orderRow.append(
        h(
          'button',
          { class: `order-tile ${pos >= 0 ? 'chosen' : ''}`, onclick: () => toggleOrder(id) },
          h('span', { class: 'order-num' }, pos >= 0 ? String(pos + 1) : '?'),
          h('span', { class: 'order-icon' }, info.icon),
          h('span', { class: 'order-name' }, info.name),
          h('span', { class: 'order-skill' }, `🧠 ${info.brainSkill}`),
        ),
      );
    }
    const ready = plan.order.length === mission.systems.length;
    launch.toggleAttribute('disabled', !ready);
    launch.textContent = ready ? '🚀 LAUNCH REPAIR' : 'Tap the systems to set your order';
  }
  function toggleOrder(id: SystemId): void {
    play('click');
    if (plan.order.includes(id)) plan.order = plan.order.filter((x) => x !== id);
    else plan.order.push(id);
    paintOrder();
  }

  // 2. Predict
  const predictLabel = h('span', { class: 'predict-value' }, formatTime(plan.predictedSeconds));
  const slider = h('input', { type: 'range', min: 15, max: maxPredict, step: 15, value: plan.predictedSeconds, class: 'predict-slider', 'aria-label': 'Predicted time' }) as HTMLInputElement;
  slider.addEventListener('input', () => {
    plan.predictedSeconds = Number(slider.value);
    predictLabel.textContent = formatTime(plan.predictedSeconds);
  });

  // 3. Strategy
  const strategyGrid = h('div', { class: 'strategy-grid' });
  function paintStrategies(): void {
    strategyGrid.innerHTML = '';
    for (const s of STRATEGIES) {
      strategyGrid.append(
        h(
          'button',
          { class: `strategy ${plan.strategyId === s.id ? 'chosen' : ''}`, title: s.text, onclick: () => { plan.strategyId = s.id; play('click'); paintStrategies(); } },
          h('span', { class: 'strategy-icon' }, s.icon),
          h('span', null, s.name),
        ),
      );
    }
  }

  launch.addEventListener('click', () => nav.go('repair'));
  paintOrder();
  paintStrategies();

  const screen = h(
    'div',
    { class: 'screen briefing-screen' },
    h('header', { class: 'screen-head' }, h('h1', null, `PRE-FLIGHT BRIEFING · ROUND ${round.number}`), timer.el),
    h(
      'div',
      { class: 'briefing-body' },
      h(
        'section',
        { class: 'briefing-left card' },
        svgEl(stationSvg(1), 'brief-station'),
        h('p', { class: 'brief-callout' }, '📡 Comms: describe this screen to Mission Control!'),
        h('div', { class: 'brief-facts' },
          h('div', { class: 'fact' }, h('span', { class: 'fact-label' }, 'BROKEN SYSTEMS'), h('span', { class: 'fact-value' }, String(mission.systems.length))),
          h('div', { class: 'fact' }, h('span', { class: 'fact-label' }, 'POWER'), h('span', { class: 'fact-value' }, mission.repairSeconds ? formatTime(mission.repairSeconds) : 'NO TIMER')),
        ),
        patchCard(mission.patch, true),
      ),
      h(
        'section',
        { class: 'flight-plan card' },
        h('h2', null, '🗺️ FLIGHT PLAN'),
        h('div', { class: 'plan-step' }, h('h3', null, '1. ORDER: which system first?'), orderRow),
        h('div', { class: 'plan-step' }, h('h3', null, '2. PREDICT: how long will it take us? ', predictLabel), slider),
        h('div', { class: 'plan-step' }, h('h3', null, '3. STRATEGY: our focus this round'), strategyGrid),
        launch,
      ),
    ),
  );
  root.append(screen);
  return () => {
    timer.stop();
    screen.remove();
  };
}
