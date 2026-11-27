export const BPM = 100;
export const STEPS_PER_BAR = 16;
/** Seconds per 16th note. */
export const STEP_SECONDS = 60 / BPM / 4;

/** MIDI triads, one bar each: Am, F, C, G. A loop that keeps moving and never quite ends. */
export const PROGRESSION = [
  [57, 60, 64],
  [53, 57, 60],
  [48, 52, 55],
  [55, 59, 62],
] as const;

export type Voice = 'pad' | 'bass' | 'kick' | 'clap' | 'hat' | 'arp';

export interface Hit {
  voice: Voice;
  /** MIDI notes for pitched voices. */
  notes: readonly number[];
}

/** Energy 0 is a bare pad; each level adds layers, up to 3 with the arpeggio. */
export type Energy = 0 | 1 | 2 | 3;

/** What plays on the 16th-note `step` of the loop at a given energy. */
export function hitsAt(step: number, energy: Energy): Hit[] {
  const chord =
    PROGRESSION[Math.floor(step / STEPS_PER_BAR) % PROGRESSION.length] ?? PROGRESSION[0];
  const s = step % STEPS_PER_BAR;
  const root = chord[0] - 12;
  const hits: Hit[] = [];

  if (s === 0) hits.push({ voice: 'pad', notes: chord });
  if (energy >= 1) {
    if (s === 0 || s === 8) hits.push({ voice: 'kick', notes: [] });
    if ((energy >= 2 ? [0, 3, 6, 8, 11, 14] : [0, 8]).includes(s)) {
      hits.push({ voice: 'bass', notes: [root] });
    }
    if (energy >= 2 ? s % 2 === 0 : s % 4 === 2) hits.push({ voice: 'hat', notes: [] });
  }
  if (energy >= 2 && (s === 4 || s === 12)) hits.push({ voice: 'clap', notes: [] });
  if (energy >= 3 && s % 2 === 0) {
    hits.push({ voice: 'arp', notes: [(chord[(s / 2) % chord.length] ?? root) + 12] });
  }
  return hits;
}

export const midiToHz = (note: number) => 440 * 2 ** ((note - 69) / 12);
