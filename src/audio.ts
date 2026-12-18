// Sound effects (generated, no files) and spoken station announcements.
// iPad Safari only allows sound after a tap, so unlock() is called on the first tap.

import type { Settings } from './settings';

let ctx: AudioContext | null = null;
let settingsRef: () => Settings;

export function initAudio(getSettings: () => Settings): void {
  settingsRef = getSettings;
}

export function unlockAudio(): void {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    if ('speechSynthesis' in window && !speechUnlocked) {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      window.speechSynthesis.speak(u);
      speechUnlocked = true;
    }
  } catch {
    /* sound is optional */
  }
}
let speechUnlocked = false;

function tone(freq: number, start: number, duration: number, type: OscillatorType, volume = 0.2, endFreq?: number): void {
  if (!ctx) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + duration);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export type SoundName = 'click' | 'good' | 'spark' | 'fixed' | 'chime' | 'success' | 'safeMode' | 'breatheIn' | 'breatheOut';

export function play(name: SoundName): void {
  if (!settingsRef?.().soundEffects || !ctx) return;
  switch (name) {
    case 'click':
      tone(660, 0, 0.07, 'sine', 0.12);
      break;
    case 'good':
      tone(784, 0, 0.12, 'sine');
      tone(1047, 0.1, 0.18, 'sine');
      break;
    case 'spark':
      tone(140, 0, 0.35, 'sawtooth', 0.25, 60);
      tone(90, 0.05, 0.3, 'square', 0.12, 50);
      break;
    case 'fixed':
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.25, 'triangle'));
      break;
    case 'chime':
      tone(880, 0, 0.5, 'sine', 0.15);
      tone(1320, 0.15, 0.6, 'sine', 0.1);
      break;
    case 'success':
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle'));
      break;
    case 'safeMode':
      [523, 440, 349, 262].forEach((f, i) => tone(f, i * 0.25, 0.4, 'sine', 0.15));
      break;
    case 'breatheIn':
      tone(330, 0, 3.8, 'sine', 0.06, 440);
      break;
    case 'breatheOut':
      tone(440, 0, 3.8, 'sine', 0.06, 330);
      break;
  }
}

export function say(text: string): void {
  if (!settingsRef?.().voice || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    u.pitch = 1.05;
    window.speechSynthesis.speak(u);
  } catch {
    /* voice is optional */
  }
}
