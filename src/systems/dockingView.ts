import { makeRng } from '../rng';
import { COLOR_HEX, shapeSvg } from '../shapes';
import { h } from '../ui';
import { shouldPress, signalStream, type DockingPuzzle, type Signal } from './dockingClamp';
import type { SystemContext, SystemView } from './types';

export interface DockingProgress {
  locks: number;
  stream?: () => Signal;
}

const GRACE_MS = 350; // a press just after the signal changes still counts
const GAP_MS = 180; // a short dark moment so every new signal is easy to notice

export function mountDocking(root: HTMLElement, puzzle: DockingPuzzle, progress: DockingProgress, seed: number, ctx: SystemContext): SystemView {
  progress.stream ??= signalStream(makeRng(seed), puzzle);
  const next = progress.stream;

  const light = h('div', { class: 'signal-light' });
  const label = h('div', { class: 'signal-label' }, ' ');
  const lockDots = h('div', { class: 'lock-dots' });
  const ship = h('div', { class: 'ship', html: shipSvg() });
  const message = h('div', { class: 'dock-message' }, ' ');
  const lockBtn = h('button', { class: 'lock-btn' }, 'LOCK');

  let current: Signal | null = null;
  let previous: { signal: Signal; until: number } | null = null;
  let used = false; // the current signal was already pressed
  let timer = 0;
  let gapTimer = 0;
  let destroyed = false;

  function paintLocks(): void {
    lockDots.innerHTML = '';
    for (let i = 0; i < puzzle.locksNeeded; i++) {
      lockDots.append(h('span', { class: `lock-dot ${i < progress.locks ? 'locked' : ''}` }, i < progress.locks ? '🔒' : ''));
    }
    ship.style.setProperty('--approach', String(progress.locks / puzzle.locksNeeded));
  }

  function showSignal(signal: Signal | null): void {
    light.innerHTML = '';
    light.classList.toggle('dark', !signal);
    if (!signal) {
      label.textContent = ' ';
      return;
    }
    light.innerHTML = shapeSvg(signal.shape, COLOR_HEX[signal.color], { size: 190, strokeWidth: 5 });
    if (signal.abort) light.append(h('span', { class: 'abort' }, 'ABORT'));
    label.textContent = `${signal.color} ${signal.shape}`;
  }

  function step(): void {
    if (destroyed) return;
    if (ctx.isPaused()) {
      timer = window.setTimeout(step, 200);
      return;
    }
    if (current) previous = { signal: current, until: performance.now() + GRACE_MS + GAP_MS };
    current = null;
    showSignal(null);
    gapTimer = window.setTimeout(() => {
      if (destroyed) return;
      current = next();
      used = false;
      showSignal(current);
      timer = window.setTimeout(step, puzzle.intervalMs);
    }, GAP_MS);
  }

  lockBtn.addEventListener('click', () => {
    if (ctx.isPaused() || progress.locks >= puzzle.locksNeeded) return;
    let signal: Signal | null = null;
    if (current && !used) signal = current;
    else if (!current && previous && performance.now() < previous.until) signal = previous.signal;
    if (!signal) return;
    used = true;
    if (previous && signal === previous.signal) previous = null;
    if (shouldPress(signal, puzzle)) {
      progress.locks++;
      paintLocks();
      message.textContent = `CLAMP ${progress.locks} LOCKED!`;
      message.className = 'dock-message good';
      if (progress.locks >= puzzle.locksNeeded) {
        window.clearTimeout(timer);
        window.clearTimeout(gapTimer);
        ctx.fixed();
      } else {
        ctx.sound('good');
      }
    } else {
      message.textContent = signal.abort ? 'ABORT! DO NOT PRESS ON ABORT' : 'NOT THE DOCKING SIGNAL';
      message.className = 'dock-message bad';
      ctx.spark('Wrong docking signal');
    }
  });

  paintLocks();
  const panel = h(
    'div',
    { class: 'system-panel docking-panel' },
    h('div', { class: 'panel-head' }, h('h2', null, '🛰️ DOCKING CLAMP'), lockDots),
    h('div', { class: 'dock-body' }, ship, h('div', { class: 'signal-col' }, light, label), h('div', { class: 'lock-col' }, lockBtn, message)),
    h('p', { class: 'panel-tip' }, 'Press LOCK only on the docking signal. Lock it 3 times.'),
  );
  root.append(panel);
  step();

  return {
    destroy: () => {
      destroyed = true;
      window.clearTimeout(timer);
      window.clearTimeout(gapTimer);
      panel.remove();
    },
  };
}

function shipSvg(): string {
  return `<svg viewBox="0 0 160 100" role="img" aria-label="Supply ship">
    <g stroke="#14213D" stroke-width="4" stroke-linejoin="round">
      <rect x="40" y="30" width="80" height="40" rx="12" fill="#F7F9FC"/>
      <path d="M120 35 L150 50 L120 65 Z" fill="#FF8A3D"/>
      <rect x="10" y="40" width="30" height="20" rx="4" fill="#C9D3E3"/>
      <rect x="55" y="5" width="16" height="25" fill="#2F6FED"/><rect x="55" y="70" width="16" height="25" fill="#2F6FED"/>
      <circle cx="95" cy="50" r="8" fill="#7CF5FF"/>
    </g></svg>`;
}
