import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/rng';
import { SHAPES, COLORS } from '../src/shapes';
import { DEFAULT_SETTINGS, roundTiming, STAGES, type Settings } from '../src/settings';
import { buildMission, normalizeCode, randomMissionCode, systemsForRound } from '../src/mission';
import { generatePowerCells, POWER_LADDER, powerCellsOrder } from '../src/systems/powerCells';
import { DOCKING_TABLE, generateDocking, shouldPress, signalStream } from '../src/systems/dockingClamp';
import { assignRoles } from '../src/roster';
import type { MissionPatch } from '../src/systems/types';

const settings = (over: Partial<Settings> = {}): Settings => ({ ...structuredClone(DEFAULT_SETTINGS), ...over });

describe('round timing', () => {
  it('splits every round length from 5 to 10 minutes exactly', () => {
    for (let m = 5; m <= 10; m++) {
      const t = roundTiming(m);
      expect(t.briefing + t.repair + t.debrief).toBe(m * 60);
    }
  });
});

describe('missions', () => {
  it('builds the same station from the same Mission Code', () => {
    const a = buildMission('nova-27', settings());
    const b = buildMission('NOVA-27', settings());
    expect(a).toEqual(b);
  });

  it('respects allowed systems and Training rules', () => {
    const s = settings({ systemsAllowed: { powerCells: false, dockingClamp: true } });
    for (let i = 0; i < 50; i++) expect(buildMission(`T-${i}`, s).systems).toEqual(['dockingClamp']);
    const training = buildMission('NOVA-10', settings({ stage: 'training' }));
    expect(training.systems.length).toBe(1);
    expect(training.repairSeconds).toBeNull();
  });

  it('uses the round length to choose how many systems appear', () => {
    expect(systemsForRound(settings({ roundLength: 5 }))).toBe(1);
    expect(systemsForRound(settings({ roundLength: 7 }))).toBe(2);
  });

  it('makes readable codes', () => {
    const code = randomMissionCode(makeRng(1));
    expect(code).toMatch(/^[A-Z]+-\d{2}$/);
    expect(normalizeCode(' nova 27 ')).toBe('NOVA-27');
  });
});

describe('Power Cells', () => {
  it('covers every shape on the ladder', () => {
    expect([...POWER_LADDER].sort()).toEqual([...SHAPES].sort());
  });

  it('always makes a solvable puzzle with distinct shapes', () => {
    for (const stage of STAGES) {
      for (let seed = 0; seed < 300; seed++) {
        const puzzle = generatePowerCells(makeRng(seed), stage);
        const shapes = puzzle.cells.map((c) => c.shape);
        expect(new Set(shapes).size).toBe(shapes.length);
        const patch: MissionPatch = { number: 10 + (seed % 90), color: 'RED', symbols: ['STAR', 'HEART'] };
        const order = powerCellsOrder(puzzle, patch);
        expect([...order].sort()).toEqual(shapes.map((_, i) => i));
        if (stage === 'training' || stage === 'cadet') expect(puzzle.warningLight).toBe(false);
      }
    }
  });

  it('goes top-down, or bottom-up only when the warning light is on and the patch is odd', () => {
    const puzzle = { cells: [{ shape: 'SQUARE', color: 'RED' }, { shape: 'HEART', color: 'BLUE' }, { shape: 'CIRCLE', color: 'GREEN' }], warningLight: true } as const;
    const odd: MissionPatch = { number: 47, color: 'RED', symbols: ['STAR', 'HEART'] };
    const even: MissionPatch = { ...odd, number: 46 };
    expect(powerCellsOrder({ ...puzzle, cells: [...puzzle.cells] }, even)).toEqual([1, 2, 0]);
    expect(powerCellsOrder({ ...puzzle, cells: [...puzzle.cells] }, odd)).toEqual([0, 2, 1]);
    expect(powerCellsOrder({ cells: [...puzzle.cells], warningLight: false }, odd)).toEqual([1, 2, 0]);
  });
});

describe('Docking Clamp', () => {
  it('has a docking signal for every patch color', () => {
    for (const c of COLORS) expect(DOCKING_TABLE[c]).toBeDefined();
  });

  it('shows a pressable signal often enough, and never the same signal twice in a row', () => {
    for (const stage of STAGES) {
      for (const color of COLORS) {
        const patch: MissionPatch = { number: 33, color, symbols: ['STAR', 'HEART'] };
        const puzzle = generateDocking(stage, patch);
        const next = signalStream(makeRng(color + stage), puzzle);
        let gap = 0;
        let maxGap = 0;
        let good = 0;
        let prev = '';
        for (let i = 0; i < 2000; i++) {
          const s = next();
          const key = `${s.color}${s.shape}${s.abort}`;
          expect(key).not.toBe(prev);
          prev = key;
          if (shouldPress(s, puzzle)) {
            good++;
            gap = 0;
          } else {
            gap++;
            maxGap = Math.max(maxGap, gap);
          }
          if (!puzzle.abortsOn) expect(s.abort).toBe(false);
        }
        expect(maxGap).toBeLessThanOrEqual(4);
        expect(good).toBeGreaterThan(400);
      }
    }
  });
});

describe('Crew Roster', () => {
  const names = Array.from({ length: 13 }, (_, i) => `S${i + 1}`);

  it('gives every student exactly one role', () => {
    const roles = assignRoles(names, settings(), 0);
    const everyone = roles.flatMap((r) => r.names);
    expect(everyone.sort()).toEqual([...names].sort());
    expect(roles[0]).toEqual({ role: 'missionControl', names: ['S1'] });
  });

  it('gives everyone a turn as Mission Control over 13 rounds', () => {
    const mc = new Set<string>();
    for (let r = 0; r < 13; r++) mc.add(assignRoles(names, settings(), r)[0].names[0]);
    expect(mc.size).toBe(13);
  });

  it('supports two students as Mission Control', () => {
    const roles = assignRoles(names, settings({ missionControlCount: 2 }), 3);
    expect(roles[0].names).toEqual(['S4', 'S5']);
  });
});
