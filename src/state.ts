// Shared game state and class history (stored only on this iPad).

import { loadSettings, saveSettings, type Settings, type SystemId } from './settings';
import type { Mission } from './mission';
import { readItem, removeItem, writeItem } from './store';

export interface FlightPlan {
  order: SystemId[];
  predictedSeconds: number;
  strategyId: string;
}

export interface RoundResult {
  success: boolean;
  secondsUsed: number;
  sparks: number;
  holdsUsed: number;
  hintsUsed: number;
  fixedOrder: SystemId[];
  secondsPerSystem: Partial<Record<SystemId, number>>;
}

export interface HistoryEntry {
  date: string;
  code: string;
  stage: string;
  roundLength: number;
  systems: SystemId[];
  plan: FlightPlan;
  result: RoundResult;
  badges: string[];
  answers: Record<string, string>;
  nextStrategyId: string;
}

export interface Round {
  number: number; // round number in this class session
  mission: Mission;
  plan: FlightPlan;
  result?: RoundResult;
}

const HISTORY_KEY = 'orbit-crew:history';
const ROTATION_KEY = 'orbit-crew:rotation';

export const state = {
  settings: loadSettings() as Settings,
  round: null as Round | null,
  roundsThisClass: 0,
  nextStrategyId: 'sayItBack',
  absent: new Set<string>(),
};

export function updateSettings(change: (s: Settings) => void): void {
  change(state.settings);
  saveSettings(state.settings);
}

export function loadHistory(): HistoryEntry[] {
  try {
    return JSON.parse(readItem(HISTORY_KEY) ?? '[]') as HistoryEntry[];
  } catch {
    return [];
  }
}

export function saveHistoryEntry(entry: HistoryEntry): void {
  const history = loadHistory();
  history.push(entry);
  writeItem(HISTORY_KEY, JSON.stringify(history.slice(-500)));
}

export function updateLastHistoryEntry(change: (e: HistoryEntry) => void): void {
  const history = loadHistory();
  const last = history[history.length - 1];
  if (!last) return;
  change(last);
  writeItem(HISTORY_KEY, JSON.stringify(history));
}

export function clearHistory(): void {
  removeItem(HISTORY_KEY);
  removeItem(ROTATION_KEY);
}

export function getRotation(): number {
  return Number(readItem(ROTATION_KEY) ?? '0') || 0;
}

export function advanceRotation(): void {
  writeItem(ROTATION_KEY, String(getRotation() + 1));
}
