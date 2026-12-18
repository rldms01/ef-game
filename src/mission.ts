// Builds a round's station from a Mission Code and the teacher's settings.

import { COLORS, SHAPES } from './shapes';
import { makeRng, pick, randInt, shuffle } from './rng';
import { roundTiming, type Settings, type Stage, type SystemId } from './settings';
import { generatePowerCells, POWER_CELLS_INFO, type PowerCellsPuzzle } from './systems/powerCells';
import { DOCKING_INFO, generateDocking, type DockingPuzzle } from './systems/dockingClamp';
import type { MissionPatch, SystemInfo } from './systems/types';

export const MANUAL_VERSION = 1;

export const SYSTEM_INFO: Record<SystemId, SystemInfo> = {
  powerCells: POWER_CELLS_INFO,
  dockingClamp: DOCKING_INFO,
};
export const ALL_SYSTEMS: SystemId[] = ['powerCells', 'dockingClamp'];

const CODE_WORDS = ['NOVA', 'COMET', 'ORBIT', 'LUNA', 'ROCKET', 'ASTRO', 'SOLAR', 'VEGA', 'ORION', 'PULSAR', 'METEOR', 'GALAXY', 'NEBULA', 'ZENITH', 'CRATER', 'AURORA'];

export function randomMissionCode(random: () => number = Math.random): string {
  const word = CODE_WORDS[Math.floor(random() * CODE_WORDS.length)];
  const num = 10 + Math.floor(random() * 90);
  return `${word}-${num}`;
}

export function normalizeCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, '-');
}

export interface Mission {
  code: string;
  stage: Stage;
  patch: MissionPatch;
  systems: SystemId[];
  powerCells?: PowerCellsPuzzle;
  dockingClamp?: DockingPuzzle;
  dockingSeed: number;
  repairSeconds: number | null; // null = no timer (Training)
}

export function systemsForRound(settings: Settings): number {
  const allowed = ALL_SYSTEMS.filter((s) => settings.systemsAllowed[s]).length || 1;
  if (settings.stage === 'training') return 1;
  const wanted = settings.systemsPerRound === 'auto' ? roundTiming(settings.roundLength).systems : settings.systemsPerRound;
  return Math.min(wanted, allowed);
}

export function buildMission(codeInput: string, settings: Settings): Mission {
  const code = normalizeCode(codeInput);
  const stage = settings.stage;
  const rng = makeRng(`${code}|${stage}`);

  const patch: MissionPatch = {
    number: randInt(rng, 10, 99),
    color: pick(rng, COLORS),
    symbols: shuffle(rng, SHAPES).slice(0, 2) as [MissionPatch['symbols'][0], MissionPatch['symbols'][1]],
  };

  let allowed = ALL_SYSTEMS.filter((s) => settings.systemsAllowed[s]);
  if (allowed.length === 0) allowed = ALL_SYSTEMS.slice();
  const systems = shuffle(rng, allowed).slice(0, systemsForRound(settings));

  const mission: Mission = {
    code,
    stage,
    patch,
    systems,
    dockingSeed: Math.floor(rng() * 2 ** 31),
    repairSeconds: stage === 'training' ? null : roundTiming(settings.roundLength).repair,
  };
  if (systems.includes('powerCells')) mission.powerCells = generatePowerCells(rng, stage);
  if (systems.includes('dockingClamp')) mission.dockingClamp = generateDocking(stage, patch);
  return mission;
}
