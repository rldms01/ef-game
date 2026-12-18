// Print Materials: the Flight Manual and classroom cards.
// The manual pages are drawn from the same rule data the game uses.

import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import './print.css';

import { MANUAL_VERSION } from './mission';
import { JOB_IDS } from './settings';
import { ROLE_INFO, type RoleId } from './roster';
import { shapeSvg, type Shape } from './shapes';
import { STRATEGIES } from './strategies';
import { DOCKING_MANUAL, DOCKING_TABLE } from './systems/dockingClamp';
import { POWER_CELLS_MANUAL, POWER_LADDER } from './systems/powerCells';
import type { ManualPage } from './systems/types';
import { pipSvg } from './ui';

const outline = (shape: Shape, size = 44) => shapeSvg(shape, '#ffffff', { size, strokeWidth: 7, stroke: '#000' });

function manualPage(page: ManualPage, tab: number, body: string): string {
  const steps = page.steps.map((s, i) => `<li><span class="box"></span><b>${i + 1}.</b> ${s}</li>`).join('');
  return `<section class="page manual-page">
    <div class="tab" style="top:${1.2 + tab * 1.3}in">${tab}</div>
    <header class="page-head">
      <div><div class="kicker">FLIGHT MANUAL · SYSTEM ${tab}</div><h1>${page.title}</h1></div>
      <div class="skill">🧠 Brain Skill<br><b>${page.brainSkill}</b></div>
    </header>
    <p class="looks"><b>What it looks like:</b> ${page.looksLike}</p>
    <ol class="steps">${steps}</ol>
    ${body}
    ${page.watchOut ? `<div class="watch"><b>⚠ WATCH OUT</b> ${page.watchOut}</div>` : ''}
    ${page.didYouKnow ? `<p class="dyk"><b>Did you know?</b> ${page.didYouKnow}</p>` : ''}
    <footer>Orbit Crew · Flight Manual v${MANUAL_VERSION} · Mission Control only</footer>
  </section>`;
}

function powerCellsBody(): string {
  const rungs = POWER_LADDER.map(
    (s, i) => `<div class="rung"><span class="rung-num">${i + 1}</span>${outline(s, 52)}<span class="rung-name">${s}</span><span class="circle-me">○</span></div>`,
  ).join('');
  return `<div class="two-col">
    <div class="ladder"><div class="ladder-top">⬇ TOP: START HERE</div>${rungs}<div class="ladder-bottom">BOTTOM</div></div>
    <div class="plan-box"><h3>Our plan (write it first!)</h3>
      ${[1, 2, 3, 4, 5].map((n) => `<div class="plan-line"><span>${n}.</span><span class="blank"></span><span class="box"></span></div>`).join('')}
      <p class="small">Tick each box when Comms says the cell is ON.</p>
      <div class="mini-q"><b>WARNING light ON?</b> &nbsp; YES / NO<br><b>Mission Patch number:</b> ______ &nbsp; ODD / EVEN</div>
    </div>
  </div>`;
}

function dockingBody(): string {
  const rows = Object.entries(DOCKING_TABLE)
    .map(([patch, sig]) => `<tr><td class="patch-cell"><span class="patch-ring"></span>${patch}</td><td class="arrow">➜</td><td class="sig">${outline(sig.shape, 56)}<b>${sig.color} ${sig.shape}</b></td></tr>`)
    .join('');
  return `<table class="dock-table"><thead><tr><th>Mission Patch color</th><th></th><th>Docking signal: press LOCK only on this</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="mini-q"><b>Mission Patch color:</b> __________ &nbsp; <b>Our docking signal:</b> ____________________ &nbsp; Locks: ☐ ☐ ☐</div>`;
}

function cover(): string {
  return `<section class="page cover">
    <div class="cover-pip">${pipSvg('happy')}</div>
    <h1>ORBIT CREW</h1>
    <h2>FLIGHT MANUAL v${MANUAL_VERSION}</h2>
    <p class="secret">🎧 FOR MISSION CONTROL ONLY. Face the back wall. Don't peek at the screen!</p>
    <div class="howto">
      <h3>How Mission Control works</h3>
      <ol>
        <li><b>Only Comms talks to you.</b> Listen to Comms, not the whole room.</li>
        <li><b>Find the right page.</b> Ask Comms: "Which system are we fixing?" Use the tabs on the edge.</li>
        <li><b>Use the loop for every instruction:</b><br>
          <span class="loop">You give an instruction ➜ Comms says it back ➜ the Astronaut does it</span></li>
        <li><b>Tick the boxes</b> as you go, so you never lose your place.</li>
        <li><b>Not sure? Ask, don't guess.</b> A wrong press makes a spark.</li>
      </ol>
      <h3>Systems in this manual</h3>
      <table class="toc"><tr><td>1</td><td>POWER CELLS</td><td>🧠 PLAN IT</td></tr><tr><td>2</td><td>DOCKING CLAMP</td><td>🧠 STOP &amp; THINK</td></tr></table>
      <p class="small">Tip: put these pages in sheet protectors and tick boxes with a dry-erase marker.</p>
    </div>
  </section>`;
}

function roleCards(): string {
  const roles: RoleId[] = ['missionControl', 'comms', 'astronaut', ...JOB_IDS];
  const cards = roles
    .map((r) => `<div class="card role"><div class="card-icon">${ROLE_INFO[r].icon}</div><h2>${ROLE_INFO[r].name}</h2><p>${ROLE_INFO[r].job}</p><div class="card-skill">🧠 ${ROLE_INFO[r].skill}</div></div>`)
    .join('');
  const crew = `<div class="card role"><div class="card-icon">👩‍🚀</div><h2>Crew</h2><p>Write on your mini whiteboard. Hold up a signal card to Comms. Don't call out!</p><div class="card-skill">🧠 Stop &amp; Think</div></div>`;
  return `<section class="page cards-page"><h1 class="cards-title">ROLE CARDS</h1><div class="grid-3">${cards}${crew}</div></section>`;
}

function signalCards(): string {
  const sig = (icon: string, name: string, note: string) => `<div class="card signal"><div class="signal-icon">${icon}</div><h2>${name}</h2><p>${note}</p></div>`;
  const set = sig('✋', 'STOP &amp; CHECK', 'Wait! Something might be wrong.') + sig('❓', 'QUESTION', 'I have a question for Comms.') + sig('👍', 'AGREE', 'Yes, that looks right.');
  return `<section class="page cards-page"><h1 class="cards-title">CREW SIGNAL CARDS <span class="small">(cut out, one set per student)</span></h1><div class="grid-3 signals">${set}${set}${set}</div></section>`;
}

function strategyCards(): string {
  const cards = STRATEGIES.map((s) => `<div class="card strat"><div class="card-icon">${s.icon}</div><h2>${s.name}</h2><p>${s.text}</p></div>`).join('');
  return `<section class="page cards-page"><h1 class="cards-title">STRATEGY CARDS</h1><div class="grid-2">${cards}</div></section>`;
}

function controls(): string {
  return `<div class="controls no-print">
    <h1>🖨️ Orbit Crew – Print Materials</h1>
    <p>Print from a laptop or iPad: <b>Print</b> ➜ save as PDF or send to the printer. Black-and-white printing works fine.</p>
    <div class="choices">
      <label><input type="checkbox" data-part="manual" checked> Flight Manual v${MANUAL_VERSION} (4 pages)</label>
      <label><input type="checkbox" data-part="roles" checked> Role cards</label>
      <label><input type="checkbox" data-part="signals" checked> Crew signal cards</label>
      <label><input type="checkbox" data-part="strategies" checked> Strategy cards</label>
    </div>
    <button onclick="try{window.print()}catch(e){}">🖨️ Print</button>
    <a class="back" href="./index.html">← Back to the game</a>
    <p class="small">On an iPad, if the button does nothing, use Safari's Share button ➜ Print.</p>
  </div>`;
}

const root = document.getElementById('print')!;
root.innerHTML = `${controls()}
  <div data-part="manual">${cover()}${manualPage(POWER_CELLS_MANUAL, 1, powerCellsBody())}${manualPage(DOCKING_MANUAL, 2, dockingBody())}</div>
  <div data-part="roles">${roleCards()}</div>
  <div data-part="signals">${signalCards()}</div>
  <div data-part="strategies">${strategyCards()}</div>`;

root.querySelectorAll<HTMLInputElement>('input[data-part]').forEach((box) => {
  box.addEventListener('change', () => {
    root.querySelector<HTMLElement>(`div[data-part="${box.dataset.part}"]`)!.classList.toggle('skip', !box.checked);
  });
});

