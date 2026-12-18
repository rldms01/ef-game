// POWER CELLS (Brain Skill: PLAN IT)
// Restart the power cells in the order of the Power-Up Ladder.
// The ladder and rule below are the single source of truth: the game checks
// moves with them and the printed Flight Manual is drawn from them.

import { COLORS, SHAPES, type ColorName, type Shape } from '../shapes';
import { pick, randInt, shuffle, type Rng } from '../rng';
import type { Stage } from '../settings';
import type { ManualPage, MissionPatch, SystemInfo } from './types';

export const POWER_LADDER: Shape[] = ['HEART', 'STAR', 'CIRCLE', 'TRIANGLE', 'SQUARE', 'DIAMOND'];

export interface PowerCell {
  shape: Shape;
  color: ColorName;
}

export interface PowerCellsPuzzle {
  cells: PowerCell[]; // in screen order, left to right
  warningLight: boolean;
}

export const POWER_CELLS_INFO: SystemInfo = {
  id: 'powerCells',
  name: 'POWER CELLS',
  shortName: 'POWER',
  brainSkill: 'PLAN IT',
  icon: '🔋',
  hints: [
    'Comms: tell Mission Control every SHAPE you see, from left to right.',
    'Mission Control: plan the whole order first, then say it one cell at a time.',
    'Is the WARNING light on? If it is, Mission Control also needs the Mission Patch number.',
  ],
};

export const POWER_CELLS_MANUAL: ManualPage = {
  title: 'POWER CELLS',
  brainSkill: 'PLAN IT',
  looksLike: 'A row of 3 to 5 power cells. Each cell has a shape. There is a WARNING light on the panel.',
  steps: [
    'Ask Comms: "What shapes are on the power cells?" Circle them on the ladder.',
    'Plan the order: the circled shapes from the TOP of the ladder down. Write it in the plan box.',
    'Tell Comms one cell at a time. Wait for "Copy" before the next one.',
  ],
  watchOut:
    'Ask Comms: "Is the WARNING light on?" If it is ON and the Mission Patch number is ODD, go from the BOTTOM of the ladder up instead.',
  didYouKnow: 'A real space station is about as big as a football field, and huge solar panels give it power.',
};

export function cellCount(stage: Stage, rng: Rng): number {
  switch (stage) {
    case 'training':
      return 3;
    case 'cadet':
      return randInt(rng, 3, 4);
    case 'pilot':
      return 4;
    case 'commander':
      return 5;
  }
}

export function generatePowerCells(rng: Rng, stage: Stage): PowerCellsPuzzle {
  const count = cellCount(stage, rng);
  const shapes = shuffle(rng, SHAPES).slice(0, count);
  const cells = shapes.map((shape) => ({ shape, color: pick(rng, COLORS) }));
  const warningLight = stage === 'pilot' || stage === 'commander' ? rng() < 0.5 : false;
  return { cells, warningLight };
}

/** True when the manual says to go from the bottom of the ladder up. */
export function goesBottomUp(puzzle: PowerCellsPuzzle, patch: MissionPatch): boolean {
  return puzzle.warningLight && patch.number % 2 === 1;
}

/** The correct order (indexes into puzzle.cells), using only what the crew can see and the manual. */
export function powerCellsOrder(puzzle: PowerCellsPuzzle, patch: MissionPatch): number[] {
  const order = puzzle.cells
    .map((cell, index) => ({ index, rank: POWER_LADDER.indexOf(cell.shape) }))
    .sort((a, b) => a.rank - b.rank)
    .map((c) => c.index);
  return goesBottomUp(puzzle, patch) ? order.reverse() : order;
}
