import type { Settings } from './settings';

export function applyTheme(settings: Settings): void {
  document.documentElement.dataset.theme = settings.display;
}
