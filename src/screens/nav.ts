export type ScreenName = 'title' | 'settings' | 'crew' | 'briefing' | 'repair' | 'debrief';

export interface Nav {
  go: (screen: ScreenName) => void;
  /** Build the next round's station and go to the crew or briefing screen. */
  startRound: (replayCode?: string) => void;
}
