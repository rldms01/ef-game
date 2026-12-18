import type { ColorName, Shape } from '../shapes';
import type { Stage, SystemId } from '../settings';

export interface MissionPatch {
  number: number;
  color: ColorName;
  symbols: [Shape, Shape];
}

/** A page of the printed Flight Manual. Written for Mission Control. */
export interface ManualPage {
  title: string;
  brainSkill: string;
  looksLike: string;
  steps: string[];
  watchOut?: string;
  didYouKnow?: string;
}

/** What the repair screen gives a system while it is on screen. */
export interface SystemContext {
  stage: Stage;
  patch: MissionPatch;
  spark: (reason: string) => void;
  fixed: () => void;
  sound: (name: 'click' | 'good' | 'spark' | 'fixed') => void;
  isPaused: () => boolean;
}

export interface SystemView {
  destroy: () => void;
}

export interface SystemInfo {
  id: SystemId;
  name: string;
  shortName: string;
  brainSkill: string;
  icon: string;
  hints: string[];
}
