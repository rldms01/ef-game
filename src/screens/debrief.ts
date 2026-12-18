import { earnedBadges } from '../badges';
import { play } from '../audio';
import { softTimer } from '../components';
import { SYSTEM_INFO } from '../mission';
import { roundTiming, type SystemId } from '../settings';
import { advanceRotation, saveHistoryEntry, state, updateLastHistoryEntry } from '../state';
import { STRATEGIES } from '../strategies';
import { formatTime, h, pipSvg } from '../ui';
import type { Nav } from './nav';

const QUESTIONS = [
  { id: 'plan', text: 'Did we stick to our Flight Plan?', options: ['👍 Yes', '🤏 Sort of', '👎 No'] },
  { id: 'calm', text: 'How calm was our crew?', options: ['😌 Calm', '😐 OK', '😣 Stressed'] },
  { id: 'strategy', text: 'Did our strategy help?', options: ['👍 A lot', '🤏 A little', '👎 Not really'] },
];

export function debriefScreen(root: HTMLElement, nav: Nav): () => void {
  const round = state.round!;
  const result = round.result!;
  const { plan, mission } = round;
  const badges = earnedBadges(plan, result);
  const timer = softTimer(roundTiming(state.settings.roundLength).debrief, 'DEBRIEF');
  const answers: Record<string, string> = {};
  let nextStrategy = plan.strategyId;

  saveHistoryEntry({
    date: new Date().toISOString(),
    code: mission.code,
    stage: mission.stage,
    roundLength: state.settings.roundLength,
    systems: mission.systems,
    plan,
    result,
    badges: badges.map((b) => b.id),
    answers,
    nextStrategyId: nextStrategy,
  });
  const persist = () =>
    updateLastHistoryEntry((e) => {
      e.answers = { ...answers };
      e.nextStrategyId = nextStrategy;
    });

  // Stats
  const diff = result.secondsUsed - plan.predictedSeconds;
  const predictionText = result.success
    ? Math.abs(diff) <= 5
      ? 'Right on target!'
      : `${diff > 0 ? 'Took' : 'Finished'} ${formatTime(Math.abs(diff))} ${diff > 0 ? 'longer' : 'faster'} than predicted`
    : 'The station ran out of power first';
  const names = (ids: SystemId[]) => ids.map((id) => SYSTEM_INFO[id].shortName).join(' → ') || '—';
  const longest = (Object.entries(result.secondsPerSystem) as [SystemId, number][]).sort((a, b) => b[1] - a[1])[0];

  const stat = (label: string, value: string, note = '') =>
    h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, label), h('div', { class: 'stat-value' }, value), note ? h('div', { class: 'stat-note' }, note) : null);

  const stats = h(
    'div',
    { class: 'stats' },
    stat('TIME USED', formatTime(result.secondsUsed), `We predicted ${formatTime(plan.predictedSeconds)}`),
    stat('PREDICTION', result.success ? (Math.abs(diff) <= 30 ? '🎯' : Math.abs(diff) <= 60 ? 'Close' : 'Off') : '—', predictionText),
    stat('ORDER', plan.order.length > 1 ? (plan.order.join() === result.fixedOrder.join() ? 'As planned ✅' : 'Changed') : '—', `Plan: ${names(plan.order)} · Did: ${names(result.fixedOrder)}`),
    stat('SPARKS', String(result.sparks), longest && mission.systems.length > 1 ? `Longest: ${SYSTEM_INFO[longest[0]].shortName} (${formatTime(longest[1])})` : ''),
  );

  const badgeRow = badges.length
    ? h('div', { class: 'badges' }, ...badges.map((b) => h('div', { class: 'badge' }, h('span', { class: 'badge-icon' }, b.icon), h('div', null, h('strong', null, b.name), h('div', { class: 'badge-why' }, b.why)))))
    : h('p', { class: 'hint-text' }, 'No badges this round. What could earn one next time?');

  const questions = h('div', { class: 'questions' });
  for (const q of QUESTIONS) {
    const row = h('div', { class: 'question' }, h('div', { class: 'q-text' }, q.text));
    const opts = h('div', { class: 'q-options' });
    for (const o of q.options) {
      const btn = h('button', { class: 'q-opt' }, o);
      btn.addEventListener('click', () => {
        answers[q.id] = o;
        play('click');
        opts.querySelectorAll('.q-opt').forEach((b) => b.classList.toggle('chosen', b === btn));
        persist();
      });
      opts.append(btn);
    }
    row.append(opts);
    questions.append(row);
  }

  const strategyGrid = h('div', { class: 'strategy-grid small' });
  const paintStrategies = () => {
    strategyGrid.innerHTML = '';
    for (const s of STRATEGIES) {
      strategyGrid.append(
        h('button', { class: `strategy ${nextStrategy === s.id ? 'chosen' : ''}`, title: s.text, onclick: () => { nextStrategy = s.id; play('click'); paintStrategies(); persist(); } }, h('span', { class: 'strategy-icon' }, s.icon), h('span', null, s.name)),
      );
    }
  };
  paintStrategies();

  let finished = false;
  const finish = (then: () => void) => {
    if (!finished) advanceRotation(); // the next round gets a new crew
    finished = true;
    state.nextStrategyId = nextStrategy;
    persist();
    then();
  };

  const screen = h(
    'div',
    { class: `screen debrief-screen ${result.success ? 'win' : 'safe'}` },
    h('header', { class: 'screen-head' }, h('h1', null, `DEBRIEF · ROUND ${round.number}`), timer.el),
    h(
      'div',
      { class: 'debrief-hero' },
      h('div', { class: 'hero-pip', html: pipSvg(result.success ? 'cheer' : 'sleep') }),
      h('div', null,
        h('h2', null, result.success ? '✅ AURORA STATION IS SAVED!' : '😴 SAFE MODE: LET’S TRY AGAIN'),
        h('p', null, result.success ? 'Mission Control, turn around and join the crew!' : 'Every crew learns from a tough mission. Mission Control, turn around and join the crew!'),
      ),
    ),
    stats,
    h(
      'div',
      { class: 'debrief-cols' },
      h('section', { class: 'card' }, h('h3', null, '🏅 CREW BADGES'), badgeRow, h('h3', null, '🎧 ASK MISSION CONTROL'), h('p', { class: 'mc-question' }, '“What did the crew do that helped you the most?”')),
      h('section', { class: 'card' }, h('h3', null, '👍 THUMBS VOTE'), questions),
    ),
    h('section', { class: 'card next-strategy' }, h('h3', null, '🔁 NEXT ROUND, WE WILL…'), strategyGrid),
    h(
      'div',
      { class: 'actions' },
      h('button', { class: 'btn', onclick: () => finish(() => nav.go('title')) }, '🏠 END CLASS'),
      h('button', { class: 'btn', title: `Mission Code ${mission.code}`, onclick: () => finish(() => nav.startRound(mission.code)) }, `↺ REPLAY ${mission.code}`),
      h('button', { class: 'btn btn-primary btn-big', onclick: () => finish(() => nav.startRound()) }, 'NEXT ROUND ➜'),
    ),
  );
  root.append(screen);
  return () => {
    timer.stop();
    screen.remove();
  };
}
