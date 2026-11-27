import { describe, expect, it } from 'vitest';
import {
  hitsAt,
  midiToHz,
  PROGRESSION,
  STEPS_PER_BAR,
  type Energy,
} from '../src/lib/audio/pattern';

const voicesAt = (step: number, energy: Energy) => hitsAt(step, energy).map((h) => h.voice);
const bar = (energy: Energy, voice: string) =>
  Array.from({ length: STEPS_PER_BAR }, (_, s) => s).filter((s) =>
    voicesAt(s, energy).includes(voice as never),
  );

describe('hitsAt', () => {
  it('plays only the pad at energy 0', () => {
    const all = Array.from({ length: STEPS_PER_BAR * 4 }, (_, s) => voicesAt(s, 0)).flat();
    expect(new Set(all)).toEqual(new Set(['pad']));
  });

  it('adds layers as the energy rises', () => {
    expect(bar(1, 'kick')).toEqual([0, 8]);
    expect(bar(1, 'clap')).toEqual([]);
    expect(bar(2, 'clap')).toEqual([4, 12]);
    expect(bar(2, 'arp')).toEqual([]);
    expect(bar(3, 'arp')).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
  });

  it('changes chord every bar and loops the progression', () => {
    const pad = (barIndex: number) =>
      hitsAt(barIndex * STEPS_PER_BAR, 0).find((h) => h.voice === 'pad')?.notes;
    expect(pad(0)).toEqual(PROGRESSION[0]);
    expect(pad(1)).toEqual(PROGRESSION[1]);
    expect(pad(PROGRESSION.length)).toEqual(PROGRESSION[0]);
  });

  it('keeps the bass an octave under the chord root and the arpeggio on chord tones', () => {
    const [bass] = hitsAt(0, 2).filter((h) => h.voice === 'bass');
    expect(bass?.notes).toEqual([PROGRESSION[0][0] - 12]);
    const arp = [0, 2, 4].map((s) => hitsAt(s, 3).find((h) => h.voice === 'arp')?.notes[0]);
    expect(arp).toEqual(PROGRESSION[0].map((n) => n + 12));
  });
});

describe('midiToHz', () => {
  it('tunes A4 to 440 Hz and doubles per octave', () => {
    expect(midiToHz(69)).toBe(440);
    expect(midiToHz(81)).toBe(880);
  });
});
