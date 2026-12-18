import { COLOR_HEX, shapeSvg } from '../shapes';
import { h, svgEl } from '../ui';
import { powerCellsOrder, type PowerCellsPuzzle } from './powerCells';
import type { SystemContext, SystemView } from './types';

export interface PowerCellsProgress {
  done: number[]; // indexes of cells already restarted
}

export function mountPowerCells(root: HTMLElement, puzzle: PowerCellsPuzzle, progress: PowerCellsProgress, ctx: SystemContext): SystemView {
  const order = powerCellsOrder(puzzle, ctx.patch);

  const warning = h(
    'div',
    { class: `warning-light ${puzzle.warningLight ? 'on' : 'off'}` },
    h('span', { class: 'lamp' }),
    h('span', null, puzzle.warningLight ? 'WARNING LIGHT: ON' : 'WARNING LIGHT: OFF'),
  );

  const row = h('div', { class: 'cells' });
  const cellEls = puzzle.cells.map((cell, index) => {
    const status = h('span', { class: 'cell-status' }, 'OFF');
    const el = h(
      'button',
      { class: 'cell', 'aria-label': `${cell.color} ${cell.shape} power cell` },
      h('span', { class: 'cell-cap' }),
      svgEl(shapeSvg(cell.shape, COLOR_HEX[cell.color], { size: 110 })),
      h('span', { class: 'cell-label' }, cell.color),
      status,
    );
    el.addEventListener('click', () => {
      if (ctx.isPaused() || progress.done.includes(index)) return;
      const expected = order[progress.done.length];
      if (index === expected) {
        progress.done.push(index);
        paint();
        if (progress.done.length === order.length) {
          ctx.fixed();
        } else {
          ctx.sound('good');
        }
      } else {
        el.classList.remove('shake');
        void el.offsetWidth;
        el.classList.add('shake');
        ctx.spark('Wrong power cell');
      }
    });
    row.append(el);
    return { el, status };
  });

  function paint(): void {
    cellEls.forEach(({ el, status }, i) => {
      const on = progress.done.includes(i);
      el.classList.toggle('on', on);
      status.textContent = on ? `ON · ${progress.done.indexOf(i) + 1}` : 'OFF';
    });
  }
  paint();

  const panel = h(
    'div',
    { class: 'system-panel power-panel' },
    h('div', { class: 'panel-head' }, h('h2', null, '🔋 POWER CELLS'), warning),
    row,
    h('p', { class: 'panel-tip' }, 'Tap the cells in the order Mission Control gives you.'),
  );
  root.append(panel);
  return { destroy: () => panel.remove() };
}
