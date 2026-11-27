export { soundtrack } from './soundtrack';
export type { Energy } from './pattern';

const KEY = 'gcu.sound';

/** The mute choice is a per-device convenience; storage may be unavailable (private mode). */
export function loadSoundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

export function saveSoundOn(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // Not persisted: the choice still applies to this visit.
  }
}
