export interface Strategy {
  id: string;
  name: string;
  icon: string;
  text: string;
}

export const STRATEGIES: Strategy[] = [
  { id: 'sayItBack', name: 'Say It Back', icon: '🔁', text: 'Comms repeats every instruction before the Astronaut acts.' },
  { id: 'oneStep', name: 'One Step at a Time', icon: '👣', text: 'Finish a step, tick it, then the next.' },
  { id: 'lookFirst', name: 'Look Before You Leap', icon: '👀', text: 'Comms describes the whole system before anyone touches anything.' },
  { id: 'stopCheck', name: 'Stop & Check', icon: '✋', text: 'Pause and double-check before every press.' },
  { id: 'writeItDown', name: 'Write It Down', icon: '✏️', text: "Don't trust your memory. Use the whiteboard." },
  { id: 'nameChange', name: 'Name the Change', icon: '🔔', text: 'Call it out when something changes.' },
  { id: 'askDontGuess', name: "Ask, Don't Guess", icon: '❓', text: "If you're not sure, ask." },
  { id: 'callHold', name: 'Call a Hold', icon: '🌬️', text: 'When the crew gets frustrated, pause and breathe.' },
];

export function strategyById(id: string): Strategy {
  return STRATEGIES.find((s) => s.id === id) ?? STRATEGIES[0];
}
