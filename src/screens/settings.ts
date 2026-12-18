import { ALL_SYSTEMS, normalizeCode, SYSTEM_INFO } from '../mission';
import { ROLE_INFO } from '../roster';
import { applyTheme } from '../theme';
import { JOB_IDS, roundTiming, STAGE_LABEL, STAGES, type Settings } from '../settings';
import { clearHistory, state, updateSettings } from '../state';
import { formatTime, h } from '../ui';
import type { Nav } from './nav';

let unlockedThisSession = false;

export function settingsScreen(root: HTMLElement, nav: Nav): () => void {
  const screen = h('div', { class: 'screen settings-screen' });
  root.append(screen);
  if (state.settings.pin && !unlockedThisSession) pinGate(screen, nav, () => render(screen, nav));
  else render(screen, nav);
  return () => screen.remove();
}

function pinGate(screen: HTMLElement, nav: Nav, onOk: () => void): void {
  let typed = '';
  const dots = h('div', { class: 'pin-dots' });
  const msg = h('p', { class: 'hint-text' }, 'Enter the teacher PIN');
  const paint = () => {
    dots.innerHTML = '';
    for (let i = 0; i < 4; i++) dots.append(h('span', { class: `pin-dot ${i < typed.length ? 'filled' : ''}` }));
  };
  const press = (d: string) => {
    if (typed.length >= 4) return;
    typed += d;
    paint();
    if (typed.length === 4) {
      if (typed === state.settings.pin) {
        unlockedThisSession = true;
        screen.innerHTML = '';
        onOk();
      } else {
        msg.textContent = 'Wrong PIN. Try again.';
        typed = '';
        window.setTimeout(paint, 300);
      }
    }
  };
  const pad = h('div', { class: 'pin-pad' });
  for (const d of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫']) {
    if (!d) pad.append(h('span'));
    else if (d === '⌫') pad.append(h('button', { class: 'btn', onclick: () => { typed = typed.slice(0, -1); paint(); } }, d));
    else pad.append(h('button', { class: 'btn', onclick: () => press(d) }, d));
  }
  paint();
  screen.append(h('div', { class: 'pin-box card' }, h('h1', null, '🔒 TEACHER SETTINGS'), msg, dots, pad, h('button', { class: 'btn btn-quiet', onclick: () => nav.go('title') }, '← Back')));
}

function render(screen: HTMLElement, nav: Nav): void {
  const s = state.settings;
  const set = (change: (s: Settings) => void) => {
    updateSettings(change);
    applyTheme(state.settings);
    screen.innerHTML = '';
    render(screen, nav);
  };

  const segmented = <T extends string | number>(options: { value: T; label: string }[], current: T, onPick: (v: T) => void) =>
    h('div', { class: 'segmented' }, ...options.map((o) => h('button', { class: `seg ${o.value === current ? 'on' : ''}`, onclick: () => onPick(o.value) }, o.label)));
  const toggle = (label: string, on: boolean, onFlip: () => void) =>
    h('button', { class: `toggle ${on ? 'on' : ''}`, onclick: onFlip }, h('span', { class: 'toggle-box' }, on ? '✓' : ''), label);
  const row = (label: string, control: Node, note?: string) =>
    h('div', { class: 'set-row' }, h('div', { class: 'set-label' }, label, note ? h('div', { class: 'set-note' }, note) : null), h('div', { class: 'set-control' }, control));

  const t = roundTiming(s.roundLength);
  const slider = h('input', { type: 'range', min: 5, max: 10, step: 1, value: s.roundLength, class: 'length-slider', 'aria-label': 'Round length' }) as HTMLInputElement;
  slider.addEventListener('change', () => set((x) => (x.roundLength = Number(slider.value))));
  slider.addEventListener('input', () => {
    const tt = roundTiming(Number(slider.value));
    split.textContent = `${slider.value} min → Briefing ${formatTime(tt.briefing)} · Repair ${formatTime(tt.repair)} · Debrief ${formatTime(tt.debrief)}`;
  });
  const split = h('div', { class: 'split' }, `${s.roundLength} min → Briefing ${formatTime(t.briefing)} · Repair ${formatTime(t.repair)} · Debrief ${formatTime(t.debrief)}`);

  const rosterBox = h('textarea', { class: 'roster-box', rows: 7, placeholder: 'One first name (or number) per line' }) as HTMLTextAreaElement;
  rosterBox.value = s.roster.join('\n');
  rosterBox.addEventListener('change', () =>
    set((x) => (x.roster = rosterBox.value.split('\n').map((n) => n.trim()).filter(Boolean))),
  );

  const codeInput = h('input', { type: 'text', class: 'code-input', placeholder: 'e.g. NOVA-27', value: s.nextMissionCode }) as HTMLInputElement;
  codeInput.addEventListener('change', () => set((x) => (x.nextMissionCode = codeInput.value ? normalizeCode(codeInput.value) : '')));

  const pinInput = h('input', { type: 'password', inputmode: 'numeric', maxlength: 4, class: 'code-input', placeholder: 'No PIN', value: s.pin }) as HTMLInputElement;
  pinInput.addEventListener('change', () => {
    const v = pinInput.value.replace(/\D/g, '').slice(0, 4);
    if (v && v.length !== 4) {
      pinInput.value = s.pin;
      return;
    }
    unlockedThisSession = true;
    set((x) => (x.pin = v));
  });

  screen.append(
    h('header', { class: 'screen-head' }, h('h1', null, '⚙️ TEACHER SETTINGS'), h('button', { class: 'btn btn-primary', onclick: () => nav.go('title') }, '✓ DONE')),
    h(
      'div',
      { class: 'settings-body' },
      h(
        'section',
        { class: 'card' },
        h('h2', null, 'Round'),
        row('Quick start', segmented([{ value: 5, label: 'Quick 5 min' }, { value: 7, label: 'Standard 7 min' }, { value: 10, label: 'Full 10 min' }], s.roundLength, (v) => set((x) => (x.roundLength = v)))),
        row('Round length', h('div', null, slider, split)),
        row('Stage', segmented(STAGES.map((st) => ({ value: st, label: STAGE_LABEL[st] })), s.stage, (v) => set((x) => (x.stage = v))), 'Training: no timer, no penalties, 1 system.'),
        row(
          'Systems allowed',
          h('div', { class: 'toggles' }, ...ALL_SYSTEMS.map((id) => toggle(`${SYSTEM_INFO[id].icon} ${SYSTEM_INFO[id].name}`, s.systemsAllowed[id], () => set((x) => (x.systemsAllowed[id] = !x.systemsAllowed[id]))))),
          'More systems coming soon.',
        ),
        row('Systems per round', segmented<'auto' | 1 | 2>([{ value: 'auto', label: `Auto (${t.systems})` }, { value: 1, label: '1' }, { value: 2, label: '2' }], s.systemsPerRound, (v) => set((x) => (x.systemsPerRound = v)))),
        row('Spark cost', segmented<Settings['sparkCost']>([0, 10, 15, 30].map((v) => ({ value: v as Settings['sparkCost'], label: `${v} sec` })), s.sparkCost, (v) => set((x) => (x.sparkCost = v)))),
        row('3 sparks = Safe Mode', toggle('On', s.threeSparksSafeMode, () => set((x) => (x.threeSparksSafeMode = !x.threeSparksSafeMode)))),
        row('Next Mission Code', codeInput, 'Leave empty for a random station. Use a code to replay one.'),
      ),
      h(
        'section',
        { class: 'card' },
        h('h2', null, 'Supports'),
        row('Holds per round', segmented<Settings['holdsPerRound']>([0, 1, 2].map((v) => ({ value: v as Settings['holdsPerRound'], label: String(v) })), s.holdsPerRound, (v) => set((x) => (x.holdsPerRound = v)))),
        row('Hints', toggle('Hint button (costs 20 sec)', s.hints, () => set((x) => (x.hints = !x.hints)))),
        row('Spoken power', toggle('"Power at 50 percent"', s.spokenPower, () => set((x) => (x.spokenPower = !x.spokenPower)))),
        row('Sound', h('div', { class: 'toggles' }, toggle('Voice', s.voice, () => set((x) => (x.voice = !x.voice))), toggle('Sound effects', s.soundEffects, () => set((x) => (x.soundEffects = !x.soundEffects))))),
        row('Display', segmented([{ value: 'bright', label: '☀️ Bright room' }, { value: 'dark', label: '🌙 Dark room' }], s.display, (v) => set((x) => (x.display = v as Settings['display'])))),
        row('Teacher PIN', pinInput, '4 digits. Leave empty for no PIN.'),
      ),
      h(
        'section',
        { class: 'card' },
        h('h2', null, 'Crew Roster'),
        row('Rotate roles', toggle('Show each round’s crew', s.rosterEnabled, () => set((x) => (x.rosterEnabled = !x.rosterEnabled))), 'Names stay on this iPad only.'),
        row('Mission Control', segmented<1 | 2>([{ value: 1, label: '1 student' }, { value: 2, label: '2 students' }], s.missionControlCount, (v) => set((x) => (x.missionControlCount = v)))),
        row('Class jobs', h('div', { class: 'toggles' }, ...JOB_IDS.map((j) => toggle(`${ROLE_INFO[j].icon} ${ROLE_INFO[j].name}`, s.jobs[j], () => set((x) => (x.jobs[j] = !x.jobs[j])))))),
        row('Students', rosterBox, `${s.roster.length} names. First names or numbers.`),
        row(
          'Class history',
          (() => {
            // Two taps instead of a pop-up, so it works everywhere.
            let armed = false;
            const btn = h('button', { class: 'btn btn-quiet' }, 'Clear history');
            btn.addEventListener('click', () => {
              if (!armed) {
                armed = true;
                btn.textContent = 'Tap again to clear the Mission Wall and role rotation';
                return;
              }
              clearHistory();
              set(() => {});
            });
            return btn;
          })(),
        ),
      ),
    ),
  );
}
