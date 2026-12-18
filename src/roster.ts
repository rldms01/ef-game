// Crew Roster: rotates roles each round so every student gets a turn at every job.

import { JOB_IDS, type JobId, type Settings } from './settings';

export type RoleId = 'missionControl' | 'comms' | 'astronaut' | JobId;

export const ROLE_INFO: Record<RoleId, { name: string; icon: string; job: string; skill: string }> = {
  missionControl: {
    name: 'Mission Control',
    icon: '🎧',
    job: 'Has the Flight Manual and faces away from the screen. Finds the page, reads the rules, gives instructions.',
    skill: 'Plan It · Remember It',
  },
  comms: {
    name: 'Comms Officer',
    icon: '📡',
    job: 'The ONLY one who talks to Mission Control. Describes the screen and says every instruction back.',
    skill: 'Remember It',
  },
  astronaut: {
    name: 'Astronaut',
    icon: '🧑‍🚀',
    job: 'The ONLY one who touches the iPad. Acts only after Comms says the instruction back.',
    skill: 'Stop & Think',
  },
  flightPlanner: {
    name: 'Flight Planner',
    icon: '🗺️',
    job: 'Leads the Briefing: the order to fix systems and the time prediction.',
    skill: 'Plan It',
  },
  timekeeper: {
    name: 'Timekeeper',
    icon: '⏱️',
    job: 'Tracks time against the plan: "We planned 2 minutes for this one. It has been 3."',
    skill: 'Watch the Clock',
  },
  spotter: {
    name: 'Spotter',
    icon: '🔔',
    job: 'Watches for changes on screen (like the WARNING light or ABORT) and rings the bell.',
    skill: 'Stop & Think',
  },
  scribe: {
    name: 'Scribe',
    icon: '✏️',
    job: 'Writes important information on the whiteboard: the Mission Patch, shapes, the plan.',
    skill: 'Remember It',
  },
  calmOfficer: {
    name: 'Calm Officer',
    icon: '🌬️',
    job: 'Watches how the crew is feeling, decides when to Call a Hold, and leads the breathing.',
    skill: 'Stay Cool',
  },
};

export interface Assignment {
  role: RoleId | 'crew';
  names: string[];
}

/** The roles for this round, in order of importance. */
export function roleSlots(settings: Settings): RoleId[] {
  const slots: RoleId[] = ['missionControl'];
  if (settings.missionControlCount === 2) slots.push('missionControl');
  slots.push('comms', 'astronaut');
  for (const job of JOB_IDS) if (settings.jobs[job]) slots.push(job);
  return slots;
}

/**
 * Assign roles for a round. Rotation moves by one each round, so with 13 students
 * everyone gets a turn as Mission Control every 13 rounds.
 */
export function assignRoles(names: string[], settings: Settings, rotation: number): Assignment[] {
  const present = names.filter((n) => n.trim().length > 0);
  const n = present.length;
  if (n === 0) return [];
  const start = ((rotation % n) + n) % n;
  const rotated = present.slice(start).concat(present.slice(0, start));
  const slots = roleSlots(settings);
  const result: Assignment[] = [];
  let i = 0;
  for (const role of slots) {
    if (i >= n) break;
    const existing = result.find((a) => a.role === role);
    if (existing) existing.names.push(rotated[i]);
    else result.push({ role, names: [rotated[i]] });
    i++;
  }
  if (i < n) result.push({ role: 'crew', names: rotated.slice(i) });
  return result;
}
