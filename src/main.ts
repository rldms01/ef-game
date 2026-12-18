import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './styles.css';

import { initAudio, unlockAudio } from './audio';
import { buildMission, randomMissionCode } from './mission';
import { briefingScreen } from './screens/briefing';
import { crewScreen } from './screens/crew';
import { debriefScreen } from './screens/debrief';
import type { Nav, ScreenName } from './screens/nav';
import { repairScreen } from './screens/repair';
import { settingsScreen } from './screens/settings';
import { titleScreen } from './screens/title';
import { state, updateSettings } from './state';
import { applyTheme } from './theme';

const root = document.getElementById('app')!;
let cleanup: (() => void) | null = null;

const screens: Record<ScreenName, (root: HTMLElement, nav: Nav) => () => void> = {
  title: titleScreen,
  settings: settingsScreen,
  crew: crewScreen,
  briefing: briefingScreen,
  repair: repairScreen,
  debrief: debriefScreen,
};

const nav: Nav = {
  go(screen) {
    cleanup?.();
    root.innerHTML = '';
    cleanup = screens[screen](root, nav);
    window.scrollTo(0, 0);
  },
  startRound(replayCode) {
    let code = replayCode;
    if (!code && state.settings.nextMissionCode) {
      code = state.settings.nextMissionCode;
      updateSettings((s) => (s.nextMissionCode = ''));
    }
    state.roundsThisClass += 1;
    const mission = buildMission(code || randomMissionCode(), state.settings);
    state.round = {
      number: state.roundsThisClass,
      mission,
      plan: { order: [], predictedSeconds: 0, strategyId: state.nextStrategyId },
    };
    const useRoster = state.settings.rosterEnabled && state.settings.roster.length > 0;
    nav.go(useRoster ? 'crew' : 'briefing');
  },
};

initAudio(() => state.settings);
applyTheme(state.settings);
document.addEventListener('pointerdown', unlockAudio, { capture: true });
// Keep the iPad from zooming on double-tap during fast play.
document.addEventListener('dblclick', (e) => e.preventDefault());

nav.go('title');
