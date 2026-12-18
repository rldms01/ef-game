import type { FlightPlan, RoundResult } from './state';

export interface Badge {
  id: string;
  name: string;
  icon: string;
  why: string;
}

export const BADGES: Badge[] = [
  { id: 'estimators', name: 'Spot-On Estimators', icon: '🎯', why: 'Your time prediction was within 30 seconds.' },
  { id: 'planFollowers', name: 'Flight Plan Followers', icon: '🗺️', why: 'You fixed the systems in the order you planned.' },
  { id: 'steadyHands', name: 'Steady Hands', icon: '🤲', why: 'No sparks the whole round.' },
  { id: 'coolUnderPressure', name: 'Cool Under Pressure', icon: '🌬️', why: 'You called a Hold to reset and breathe.' },
  { id: 'comeback', name: 'Comeback Crew', icon: '💪', why: 'You finished even after 2 or more sparks.' },
];

export function earnedBadges(plan: FlightPlan, result: RoundResult): Badge[] {
  const ids = new Set<string>();
  if (result.success && Math.abs(result.secondsUsed - plan.predictedSeconds) <= 30) ids.add('estimators');
  if (result.success && plan.order.length >= 2 && plan.order.join() === result.fixedOrder.join()) ids.add('planFollowers');
  if (result.success && result.sparks === 0) ids.add('steadyHands');
  if (result.holdsUsed > 0) ids.add('coolUnderPressure');
  if (result.success && result.sparks >= 2) ids.add('comeback');
  return BADGES.filter((b) => ids.has(b.id));
}
