import { play, say } from '../audio';
import { patchCard } from '../components';
import { SYSTEM_INFO } from '../mission';
import type { SystemId } from '../settings';
import { state } from '../state';
import { strategyById } from '../strategies';
import { mountDocking, type DockingProgress } from '../systems/dockingView';
import { mountPowerCells, type PowerCellsProgress } from '../systems/powerCellsView';
import type { SystemContext, SystemView } from '../systems/types';
import { formatTime, h, pipSvg, type PipMood } from '../ui';
import type { Nav } from './nav';

const HOLD_BREATHS = 3; // in 4, out 4 → 24 seconds
const HINT_COST = 20;
const HINTS_BY_STAGE = { training: 99, cadet: 3, pilot: 2, commander: 1 } as const;

export function repairScreen(root: HTMLElement, nav: Nav): () => void {
  const round = state.round!;
  const { mission } = round;
  const settings = state.settings;
  const training = mission.stage === 'training';
  const total = mission.repairSeconds; // null = no timer
  const sparkCost = training ? 0 : settings.sparkCost;

  // ---- round state ----
  let elapsedMs = 0; // active (unpaused) time
  let penaltyMs = 0;
  let sparks = 0;
  let holdsLeft = settings.holdsPerRound as number;
  let holdsUsed = 0;
  let hintsLeft = settings.hints ? HINTS_BY_STAGE[mission.stage] : 0;
  let hintsUsed = 0;
  const hintIndex: Partial<Record<SystemId, number>> = {};
  let paused = false;
  let ended = false;
  const fixed: SystemId[] = [];
  const secondsPerSystem: Partial<Record<SystemId, number>> = {};
  let active: SystemId = round.plan.order[0] ?? mission.systems[0];
  let view: SystemView | null = null;
  const progress: { powerCells: PowerCellsProgress; dockingClamp: DockingProgress } = {
    powerCells: { done: [] },
    dockingClamp: { locks: 0 },
  };
  let announcedHalf = false;
  let announcedMinute = false;

  // ---- top bar ----
  const pip = h('button', { class: 'pip-btn', 'aria-label': 'Pip. Teacher: press and hold to pause.' });
  setPip('happy');
  const powerFill = h('div', { class: 'power-fill' });
  const powerTime = h('span', { class: 'power-time' });
  const powerBar = h('div', { class: 'power' }, h('span', { class: 'power-label' }, '⚡ POWER'), h('div', { class: 'power-track' }, powerFill), powerTime);
  const sparkBox = h('div', { class: 'sparks' });
  const holdBtn = h('button', { class: 'btn hold-btn', onclick: () => startHold() });
  const top = h('header', { class: 'repair-top' }, pip, powerBar, sparkBox, holdBtn);

  // ---- side: systems + patch ----
  const sysList = h('div', { class: 'sys-list' });
  const side = h('aside', { class: 'repair-side' }, h('div', { class: 'side-title' }, 'SYSTEMS'), sysList, patchCard(mission.patch));

  // ---- center + bottom ----
  const stage = h('main', { class: 'repair-stage' });
  const hintBtn = h('button', { class: 'btn hint-btn', onclick: () => showHint() });
  const strategy = strategyById(round.plan.strategyId);
  const bottom = h(
    'footer',
    { class: 'repair-bottom' },
    h('span', null, `ROUND ${round.number}`),
    h('span', { class: 'bottom-strategy' }, `STRATEGY: ${strategy.icon} ${strategy.name.toUpperCase()}`),
    settings.hints ? hintBtn : h('span'),
  );
  const overlay = h('div', { class: 'overlay hidden' });
  const toast = h('div', { class: 'toast hidden' });
  const screen = h('div', { class: 'screen repair-screen' }, top, h('div', { class: 'repair-mid' }, side, stage), bottom, toast, overlay);
  root.append(screen);

  // ---- helpers ----
  function setPip(mood: PipMood): void {
    pip.innerHTML = pipSvg(mood);
  }
  let pipTimer = 0;
  function flashPip(mood: PipMood): void {
    setPip(mood);
    window.clearTimeout(pipTimer);
    pipTimer = window.setTimeout(() => !ended && setPip('happy'), 1800);
  }
  let toastTimer = 0;
  function showToast(text: string, kind: 'good' | 'bad' | 'info' = 'info', ms = 2200): void {
    toast.textContent = text;
    toast.className = `toast ${kind}`;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.add('hidden'), ms);
  }
  function remainingMs(): number {
    return total === null ? Infinity : total * 1000 - elapsedMs - penaltyMs;
  }

  function paintTop(): void {
    if (total === null) {
      powerFill.style.width = '100%';
      powerTime.textContent = `TRAINING · ${formatTime(elapsedMs / 1000)}`;
    } else {
      const frac = Math.max(0, remainingMs() / (total * 1000));
      powerFill.style.width = `${frac * 100}%`;
      powerBar.classList.toggle('low', remainingMs() <= 60000);
      powerTime.textContent = formatTime(remainingMs() / 1000);
    }
    sparkBox.innerHTML = '';
    sparkBox.append(h('span', { class: 'sparks-label' }, '💥 SPARKS'));
    if (settings.threeSparksSafeMode && !training) {
      for (let i = 0; i < 3; i++) sparkBox.append(h('span', { class: `spark-dot ${i < sparks ? 'hit' : ''}` }));
    } else {
      sparkBox.append(h('span', { class: 'spark-count' }, String(sparks)));
    }
    holdBtn.textContent = `⏸ CALL A HOLD (${holdsLeft})`;
    holdBtn.toggleAttribute('disabled', holdsLeft <= 0);
    hintBtn.textContent = hintsLeft > 0 ? `💡 HINT${training ? '' : ` (−${HINT_COST}s)`} · ${hintsLeft > 20 ? '∞' : hintsLeft} left` : '💡 NO HINTS LEFT';
    hintBtn.toggleAttribute('disabled', hintsLeft <= 0);
  }

  function paintSystems(): void {
    sysList.innerHTML = '';
    for (const id of mission.systems) {
      const info = SYSTEM_INFO[id];
      const isFixed = fixed.includes(id);
      sysList.append(
        h(
          'button',
          {
            class: `sys-item ${id === active ? 'active' : ''} ${isFixed ? 'fixed' : ''}`,
            onclick: () => {
              if (isFixed || id === active || paused) return;
              play('click');
              active = id;
              mountActive();
            },
          },
          h('span', { class: 'sys-status' }, isFixed ? '✅' : '🔧'),
          h('span', null, info.shortName),
        ),
      );
    }
  }

  const ctx: SystemContext = {
    stage: mission.stage,
    patch: mission.patch,
    isPaused: () => paused || ended,
    sound: (name) => play(name),
    spark: (reason) => {
      sparks++;
      penaltyMs += sparkCost * 1000;
      play('spark');
      flashPip('worried');
      screen.classList.remove('spark-flash');
      void screen.offsetWidth;
      screen.classList.add('spark-flash');
      showToast(`💥 SPARK! ${reason}${sparkCost ? ` · −${sparkCost} sec` : ''}`, 'bad');
      paintTop();
      if (settings.threeSparksSafeMode && !training && sparks >= 3) endRound(false);
    },
    fixed: () => {
      if (fixed.includes(active)) return;
      fixed.push(active);
      play('fixed');
      flashPip('cheer');
      showToast(`✅ ${SYSTEM_INFO[active].name} FIXED!`, 'good');
      if (fixed.length === mission.systems.length) {
        paintSystems();
        window.setTimeout(() => endRound(true), 1400);
        return;
      }
      const nextUp = round.plan.order.find((id) => !fixed.includes(id)) ?? mission.systems.find((id) => !fixed.includes(id))!;
      window.setTimeout(() => {
        if (ended) return;
        active = nextUp;
        mountActive();
      }, 1400);
      paintSystems();
    },
  };

  function mountActive(): void {
    view?.destroy();
    stage.innerHTML = '';
    if (active === 'powerCells' && mission.powerCells) view = mountPowerCells(stage, mission.powerCells, progress.powerCells, ctx);
    else if (active === 'dockingClamp' && mission.dockingClamp) view = mountDocking(stage, mission.dockingClamp, progress.dockingClamp, mission.dockingSeed, ctx);
    paintSystems();
  }

  function showHint(): void {
    if (hintsLeft <= 0 || paused || ended) return;
    const hints = SYSTEM_INFO[active].hints;
    const i = hintIndex[active] ?? 0;
    hintIndex[active] = i + 1;
    hintsLeft--;
    hintsUsed++;
    if (!training) penaltyMs += HINT_COST * 1000;
    play('click');
    showToast(`💡 ${hints[i % hints.length]}`, 'info', 7000);
    paintTop();
  }

  // ---- Call a Hold: whole-class breathing ----
  function startHold(): void {
    if (holdsLeft <= 0 || paused || ended) return;
    holdsLeft--;
    holdsUsed++;
    paused = true;
    paintTop();
    say('Hold, hold, hold. Breathe with the circle.');
    const circle = h('div', { class: 'breath-circle' });
    const word = h('div', { class: 'breath-word' }, 'GET READY');
    const count = h('div', { class: 'breath-count' }, '');
    overlay.className = 'overlay hold';
    overlay.innerHTML = '';
    overlay.append(h('div', { class: 'hold-box' }, h('h2', null, '⏸ HOLD · POWER PAUSED'), h('div', { class: 'breath-stage' }, circle), word, count));
    let breath = 0;
    let phase: 'in' | 'out' = 'in';
    const tick = () => {
      if (ended) return;
      if (breath >= HOLD_BREATHS) {
        overlay.className = 'overlay hidden';
        paused = false;
        say('Hold released. Back to work, crew.');
        return;
      }
      word.textContent = phase === 'in' ? 'BREATHE IN' : 'BREATHE OUT';
      count.textContent = `Breath ${breath + 1} of ${HOLD_BREATHS}`;
      circle.className = `breath-circle ${phase}`;
      play(phase === 'in' ? 'breatheIn' : 'breatheOut');
      if (phase === 'out') breath++;
      phase = phase === 'in' ? 'out' : 'in';
      holdTimer = window.setTimeout(tick, 4000);
    };
    holdTimer = window.setTimeout(tick, 1200);
  }
  let holdTimer = 0;

  // ---- Teacher pause: press and hold Pip ----
  let pressTimer = 0;
  const startPress = () => {
    pressTimer = window.setTimeout(openTeacherPause, 900);
  };
  const cancelPress = () => window.clearTimeout(pressTimer);
  pip.addEventListener('pointerdown', startPress);
  pip.addEventListener('pointerup', cancelPress);
  pip.addEventListener('pointerleave', cancelPress);

  function openTeacherPause(): void {
    if (ended || overlay.classList.contains('hold')) return;
    paused = true;
    overlay.className = 'overlay pause';
    overlay.innerHTML = '';
    const close = () => {
      overlay.className = 'overlay hidden';
      paused = false;
    };
    overlay.append(
      h(
        'div',
        { class: 'pause-box' },
        h('h2', null, '⏸ TEACHER PAUSE'),
        h('p', null, 'The power is paused.'),
        h('button', { class: 'btn btn-primary btn-big', onclick: close }, '▶ RESUME'),
        total !== null ? h('button', { class: 'btn', onclick: () => { penaltyMs -= 60000; paintTop(); close(); } }, '+1 MINUTE OF POWER') : null,
        h('button', { class: 'btn', onclick: () => endRound(false, true) }, 'END ROUND → DEBRIEF'),
        h('button', { class: 'btn btn-quiet', onclick: () => { ended = true; nav.go('title'); } }, 'QUIT TO TITLE'),
      ),
    );
  }

  // ---- end of round ----
  function endRound(success: boolean, teacherEnded = false): void {
    if (ended) return;
    ended = true;
    paused = true;
    window.speechSynthesis?.cancel();
    const secondsUsed = Math.round(elapsedMs / 1000);
    round.result = { success, secondsUsed, sparks, holdsUsed, hintsUsed, fixedOrder: fixed.slice(), secondsPerSystem };
    overlay.className = `overlay end ${success ? 'win' : 'safe'}`;
    overlay.innerHTML = '';
    if (success) {
      play('success');
      say('Aurora Station is saved. Great work, crew!');
      overlay.append(h('div', { class: 'end-box' }, h('div', { class: 'end-pip', html: pipSvg('cheer') }), h('h2', null, 'AURORA STATION IS SAVED!')));
    } else {
      play('safeMode');
      say(teacherEnded ? 'Round ended.' : 'Power low. Entering safe mode.');
      overlay.append(
        h('div', { class: 'end-box' }, h('div', { class: 'end-pip', html: pipSvg('sleep') }), h('h2', null, teacherEnded ? 'ROUND ENDED' : 'SAFE MODE'), h('p', null, 'Pip is taking a power nap. Ready to try again, crew?')),
      );
    }
    setPip(success ? 'cheer' : 'sleep');
    window.setTimeout(() => nav.go('debrief'), 3200);
  }

  // ---- main loop ----
  let last = performance.now();
  const loop = window.setInterval(() => {
    const now = performance.now();
    const dt = now - last;
    last = now;
    if (paused || ended) return;
    elapsedMs += dt;
    secondsPerSystem[active] = (secondsPerSystem[active] ?? 0) + dt / 1000;
    if (total !== null) {
      const rem = remainingMs();
      if (settings.spokenPower && !announcedHalf && rem <= (total * 1000) / 2) {
        announcedHalf = true;
        play('chime');
        say('Power at 50 percent.');
      }
      if (settings.spokenPower && !announcedMinute && rem <= 60000 && total > 90) {
        announcedMinute = true;
        play('chime');
        say('One minute of power remaining.');
      }
      if (rem <= 0) endRound(false);
    }
    paintTop();
  }, 100);

  paintTop();
  mountActive();
  say(training ? 'Training mission. Take your time.' : 'Repair launched. Good luck, crew.');

  return () => {
    ended = true;
    window.clearInterval(loop);
    window.clearTimeout(holdTimer);
    window.clearTimeout(pipTimer);
    window.clearTimeout(toastTimer);
    window.clearTimeout(pressTimer);
    view?.destroy();
    screen.remove();
  };
}
