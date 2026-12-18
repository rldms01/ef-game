// DOCKING CLAMP (Brain Skill: STOP & THINK)
// Press LOCK only when the signal light shows the docking signal.
// The docking table below is the single source of truth for the game and the manual.

import { pick, type Rng } from '../rng';
import type { ColorName, Shape } from '../shapes';
import type { Stage } from '../settings';
import type { ManualPage, MissionPatch, SystemInfo } from './types';

export interface Signal {
  color: ColorName;
  shape: Shape;
  abort: boolean;
}

export const SIGNAL_SHAPES: Shape[] = ['CIRCLE', 'TRIANGLE', 'STAR', 'SQUARE'];
export const SIGNAL_COLORS: ColorName[] = ['RED', 'BLUE', 'GREEN', 'YELLOW'];

/** Mission Patch color → the docking signal. */
export const DOCKING_TABLE: Record<ColorName, { color: ColorName; shape: Shape }> = {
  RED: { color: 'GREEN', shape: 'CIRCLE' },
  BLUE: { color: 'YELLOW', shape: 'TRIANGLE' },
  GREEN: { color: 'RED', shape: 'STAR' },
  YELLOW: { color: 'BLUE', shape: 'SQUARE' },
};

export const DOCKING_INFO: SystemInfo = {
  id: 'dockingClamp',
  name: 'DOCKING CLAMP',
  shortName: 'DOCKING',
  brainSkill: 'STOP & THINK',
  icon: '🛰️',
  hints: [
    'Mission Control needs the COLOR of the Mission Patch to find the docking signal.',
    'Astronaut: wait for the exact color AND shape. If it is not both, do not press.',
    'If the light says ABORT, never press, even if the signal looks right.',
  ],
};

export const DOCKING_MANUAL: ManualPage = {
  title: 'DOCKING CLAMP',
  brainSkill: 'STOP & THINK',
  looksLike: 'A supply ship, a signal light that keeps changing, and a big LOCK button.',
  steps: [
    'Ask Comms: "What COLOR is the Mission Patch?"',
    'Find that color in the table. That row is the docking signal.',
    'Tell Comms the docking signal. The Astronaut presses LOCK only on that exact color AND shape. Lock it 3 times.',
  ],
  watchOut: 'If the word ABORT is on the light, do NOT press, even if it is the docking signal.',
  didYouKnow: 'Supply ships bring food, water and science experiments to real space stations.',
};

export interface DockingPuzzle {
  target: { color: ColorName; shape: Shape };
  locksNeeded: number;
  intervalMs: number;
  abortsOn: boolean;
  lookAlikes: boolean;
}

export function generateDocking(stage: Stage, patch: MissionPatch): DockingPuzzle {
  const intervals: Record<Stage, number> = { training: 1900, cadet: 1600, pilot: 1250, commander: 1000 };
  const hard = stage === 'pilot' || stage === 'commander';
  return {
    target: DOCKING_TABLE[patch.color],
    locksNeeded: 3,
    intervalMs: intervals[stage],
    abortsOn: hard,
    lookAlikes: hard,
  };
}

export function isTarget(signal: Signal, puzzle: DockingPuzzle): boolean {
  return signal.color === puzzle.target.color && signal.shape === puzzle.target.shape;
}

/** The manual rule: press only on the docking signal, and never on ABORT. */
export function shouldPress(signal: Signal, puzzle: DockingPuzzle): boolean {
  return isTarget(signal, puzzle) && !signal.abort;
}

/** An endless, seeded stream of signals. A pressable signal comes at least every 5 signals. */
export function signalStream(rng: Rng, puzzle: DockingPuzzle): () => Signal {
  let sinceGood = 0;
  let last: Signal | null = null;
  const same = (a: Signal, b: Signal | null) => !!b && a.color === b.color && a.shape === b.shape && a.abort === b.abort;

  return () => {
    let next: Signal;
    do {
      const wantTarget = sinceGood >= 4 || rng() < 0.3;
      if (wantTarget) {
        const abort = puzzle.abortsOn && sinceGood < 4 && rng() < 0.3;
        next = { ...puzzle.target, abort };
      } else if (puzzle.lookAlikes && rng() < 0.5) {
        // Same color or same shape as the docking signal, but not both.
        next =
          rng() < 0.5
            ? { color: puzzle.target.color, shape: pick(rng, SIGNAL_SHAPES.filter((s) => s !== puzzle.target.shape)), abort: false }
            : { color: pick(rng, SIGNAL_COLORS.filter((c) => c !== puzzle.target.color)), shape: puzzle.target.shape, abort: false };
      } else {
        next = { color: pick(rng, SIGNAL_COLORS), shape: pick(rng, SIGNAL_SHAPES), abort: false };
        if (isTarget(next, puzzle)) next.abort = false;
      }
    } while (same(next, last));
    sinceGood = shouldPress(next, puzzle) ? 0 : sinceGood + 1;
    last = next;
    return next;
  };
}
