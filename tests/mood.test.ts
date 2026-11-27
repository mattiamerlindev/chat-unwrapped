import { describe, expect, it } from 'vitest';
import { aggregateMood, sampleMessages, type Scores } from '../src/lib/mood/compute';
import { MOOD_DOWNLOAD_BYTES } from '../src/lib/mood/size';
import type { ChatMessage, MessageKind } from '../src/lib/parser';
import { MOOD_MIN_SAMPLES } from '../src/lib/stats';

const msg = (author: string | null, text: string, kind: MessageKind = 'text'): ChatMessage => ({
  author,
  text,
  kind,
  timestamp: new Date(2025, 0, 1),
});

describe('sampleMessages', () => {
  it('keeps text messages with enough words, per author', () => {
    const samples = sampleMessages(
      [
        msg('A', 'ok'),
        msg('A', 'this one counts though'),
        msg('B', '<Media omitted> with a caption here', 'media'),
        msg(null, 'Alice created group "x"'),
        msg('B', 'see you all tomorrow'),
      ],
      10,
    );
    expect(samples).toEqual([
      { author: 'A', text: 'this one counts though' },
      { author: 'B', text: 'see you all tomorrow' },
    ]);
  });

  it('spreads the sample evenly across the chat', () => {
    const messages = Array.from({ length: 100 }, (_, i) => msg('A', `message number ${i} here`));
    const texts = sampleMessages(messages, 4).map((s) => s.text);
    expect(texts).toEqual([
      'message number 0 here',
      'message number 25 here',
      'message number 50 here',
      'message number 75 here',
    ]);
  });

  it('ignores links when counting words', () => {
    expect(sampleMessages([msg('A', 'look https://example.com/a/b/c')], 5)).toEqual([]);
  });
});

const scores = (positive: number, negative: number): Scores => ({
  positive,
  negative,
  neutral: 1 - positive - negative,
});

const many = (author: string, n: number, s: Scores) =>
  Array.from({ length: n }, () => ({ author, scores: s }));

describe('aggregateMood', () => {
  it('finds the most positive and the most dramatic member', () => {
    const mood = aggregateMood([
      ...many('Sunny', MOOD_MIN_SAMPLES, scores(0.9, 0.05)),
      ...many('Storm', MOOD_MIN_SAMPLES / 2, scores(0.05, 0.9)),
      ...many('Storm', MOOD_MIN_SAMPLES / 2, scores(0.5, 0.2)),
      ...many('Calm', MOOD_MIN_SAMPLES, scores(0.2, 0.2)),
    ]);
    expect(mood.mostPositive).toBe('Sunny');
    expect(mood.mostDramatic).toBe('Storm');
    expect(mood.authors.map((a) => a.author)).toEqual(['Sunny', 'Calm', 'Storm']);
    expect(mood.authors[0]).toMatchObject({ samples: 20, drama: 0 });
    expect(mood.authors[0]?.positivity).toBeCloseTo(0.85);
    expect(mood.authors[2]?.drama).toBeCloseTo(0.5);
  });

  it('leaves out people with too few scored messages', () => {
    const mood = aggregateMood([
      ...many('Lurker', 3, scores(1, 0)),
      ...many('A', MOOD_MIN_SAMPLES, scores(0.6, 0.1)),
      ...many('B', MOOD_MIN_SAMPLES, scores(0.3, 0.1)),
    ]);
    expect(mood.mostPositive).toBe('A');
    expect(mood.authors.map((a) => a.author)).toEqual(['A', 'B']);
  });

  it('names nobody without at least two eligible people, or without any drama', () => {
    expect(aggregateMood(many('Solo', 50, scores(0.9, 0.9)))).toMatchObject({
      mostPositive: null,
      mostDramatic: null,
    });
    const calm = aggregateMood([
      ...many('A', MOOD_MIN_SAMPLES, scores(0.6, 0.1)),
      ...many('B', MOOD_MIN_SAMPLES, scores(0.3, 0.1)),
    ]);
    expect(calm.mostDramatic).toBeNull();
  });
});

describe('download size', () => {
  it('adds up the model and runtime from the manifest', () => {
    expect(MOOD_DOWNLOAD_BYTES).toBeGreaterThan(140e6);
    expect(MOOD_DOWNLOAD_BYTES).toBeLessThan(160e6);
  });
});
