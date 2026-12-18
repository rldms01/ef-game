// Teacher settings, stored only on this iPad.

import { readItem, writeItem } from './store';

export type Stage = 'training' | 'cadet' | 'pilot' | 'commander';
export const STAGES: Stage[] = ['training', 'cadet', 'pilot', 'commander'];
export const STAGE_LABEL: Record<Stage, string> = {
  training: 'Training',
  cadet: 'Cadet',
  pilot: 'Pilot',
  commander: 'Commander',
};

export type SystemId = 'powerCells' | 'dockingClamp';

export type JobId = 'flightPlanner' | 'timekeeper' | 'spotter' | 'scribe' | 'calmOfficer';
export const JOB_IDS: JobId[] = ['flightPlanner', 'timekeeper', 'spotter', 'scribe', 'calmOfficer'];

export interface Settings {
  roundLength: number; // 5–10 minutes
  stage: Stage;
  systemsAllowed: Record<SystemId, boolean>;
  systemsPerRound: 'auto' | 1 | 2;
  sparkCost: 0 | 10 | 15 | 30;
  threeSparksSafeMode: boolean;
  missionControlCount: 1 | 2;
  spokenPower: boolean;
  hints: boolean;
  holdsPerRound: 0 | 1 | 2;
  voice: boolean;
  soundEffects: boolean;
  display: 'bright' | 'dark';
  rosterEnabled: boolean;
  roster: string[];
  jobs: Record<JobId, boolean>;
  pin: string;
  nextMissionCode: string;
}

export const DEFAULT_SETTINGS: Settings = {
  roundLength: 7,
  stage: 'cadet',
  systemsAllowed: { powerCells: true, dockingClamp: true },
  systemsPerRound: 'auto',
  sparkCost: 15,
  threeSparksSafeMode: false,
  missionControlCount: 1,
  spokenPower: true,
  hints: true,
  holdsPerRound: 1,
  voice: true,
  soundEffects: true,
  display: 'bright',
  rosterEnabled: false,
  roster: [],
  jobs: { flightPlanner: true, timekeeper: true, spotter: true, scribe: true, calmOfficer: true },
  pin: '',
  nextMissionCode: '',
};

export interface RoundTiming {
  briefing: number; // seconds
  repair: number;
  debrief: number;
  systems: number;
}

/** How a round length (minutes) is split into Briefing / Repair / Debrief. */
export function roundTiming(roundLength: number): RoundTiming {
  const table: Record<number, RoundTiming> = {
    5: { briefing: 60, repair: 180, debrief: 60, systems: 1 },
    6: { briefing: 60, repair: 240, debrief: 60, systems: 1 },
    7: { briefing: 60, repair: 300, debrief: 60, systems: 2 },
    8: { briefing: 90, repair: 300, debrief: 90, systems: 2 },
    9: { briefing: 90, repair: 360, debrief: 90, systems: 2 },
    10: { briefing: 120, repair: 360, debrief: 120, systems: 2 },
  };
  const minutes = Math.min(10, Math.max(5, Math.round(roundLength)));
  return table[minutes];
}

const KEY = 'orbit-crew:settings';

export function loadSettings(): Settings {
  try {
    const raw = readItem(KEY);
    if (!raw) return structuredClone(DEFAULT_SETTINGS);
    const saved = JSON.parse(raw) as Partial<Settings>;
    return {
      ...structuredClone(DEFAULT_SETTINGS),
      ...saved,
      systemsAllowed: { ...DEFAULT_SETTINGS.systemsAllowed, ...saved.systemsAllowed },
      jobs: { ...DEFAULT_SETTINGS.jobs, ...saved.jobs },
    };
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}

export function saveSettings(settings: Settings): void {
  writeItem(KEY, JSON.stringify(settings));
}
