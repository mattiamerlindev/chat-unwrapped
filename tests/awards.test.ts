import { describe, expect, it } from 'vitest';
import { AWARD_IDS, awardCopy, computeAwards, type Award } from '../src/lib/awards';
import type { AuthorStats, ChatStats } from '../src/lib/stats';

const person = (author: string, overrides: Partial<AuthorStats> = {}): AuthorStats => ({
  author,
  messages: 100,
  words: 500,
  textMessages: 100,
  media: 0,
  deleted: 0,
  emoji: 0,
  swears: 0,
  hours: Array.from({ length: 24 }, (_, h) => (h >= 10 && h < 15 ? 20 : 0)),
  topWords: [],
  topEmoji: [],
  medianReplyMs: 60_000,
  replies: 20,
  conversationsStarted: 0,
  leftOnRead: 0,
  ...overrides,
});

const statsOf = (authors: AuthorStats[]): ChatStats => ({
  totalMessages: authors.reduce((n, a) => n + a.messages, 0),
  firstMessageAt: null,
  lastMessageAt: null,
  authors,
  hours: Array(24).fill(0),
  weekdays: Array(7).fill(0),
  busiestHour: null,
  busiestWeekday: null,
  recordDay: null,
  longestStreak: null,
  longestMessage: null,
  topWords: [],
  topSwears: [],
  swears: 0,
  media: 0,
  deleted: 0,
  sessions: 0,
});

const winner = (awards: Award[], id: Award['id']) => awards.find((a) => a.id === id)?.author;

const nightHours = (night: number, day: number) =>
  Array.from({ length: 24 }, (_, h) => (h === 2 ? night : h === 14 ? day : 0));

describe('computeAwards', () => {
  const awards = computeAwards(
    statsOf([
      person('Alice', {
        messages: 300,
        textMessages: 280,
        words: 840,
        media: 12,
        conversationsStarted: 9,
        medianReplyMs: 30_000,
        hours: nightHours(150, 150),
        emoji: 280,
      }),
      person('Bob', {
        messages: 120,
        textMessages: 100,
        words: 2000,
        deleted: 4,
        leftOnRead: 7,
        swears: 30,
        medianReplyMs: 3_600_000,
        hours: Array.from({ length: 24 }, (_, h) => (h === 6 ? 60 : h === 14 ? 60 : 0)),
      }),
      person('Carol', { messages: 25, textMessages: 25, words: 50, hours: nightHours(0, 25) }),
    ]),
  );

  it.each([
    ['chatterbox', 'Alice'],
    ['ghost', 'Carol'],
    ['night-owl', 'Alice'],
    ['early-bird', 'Bob'],
    ['novelist', 'Bob'],
    ['speed-replier', 'Alice'],
    ['slowpoke', 'Bob'],
    ['icebreaker', 'Alice'],
    ['conversation-killer', 'Bob'],
    ['paparazzo', 'Alice'],
    ['eraser', 'Bob'],
    ['emoji-addict', 'Alice'],
    ['potty-mouth', 'Bob'],
  ] as const)('gives %s to %s', (id, author) => {
    expect(winner(awards, id)).toBe(author);
  });

  it('carries the winning value', () => {
    expect(awards.find((a) => a.id === 'night-owl')?.value).toBe(0.5);
    expect(awards.find((a) => a.id === 'novelist')?.value).toBe(20);
  });

  it('skips count awards nobody earned', () => {
    const none = computeAwards(statsOf([person('A'), person('B', { messages: 90 })]));
    for (const id of ['paparazzo', 'eraser', 'night-owl', 'emoji-addict', 'icebreaker'] as const) {
      expect(winner(none, id)).toBeUndefined();
    }
  });

  it('ignores people below the activity threshold for ratio awards', () => {
    const awards = computeAwards(
      statsOf([
        person('Lurker', { messages: 3, textMessages: 3, words: 300, hours: nightHours(3, 0) }),
        person('A', { hours: nightHours(10, 90) }),
        person('B', { hours: nightHours(5, 95) }),
      ]),
    );
    expect(winner(awards, 'night-owl')).toBe('A');
    expect(winner(awards, 'novelist')).not.toBe('Lurker');
    expect(winner(awards, 'ghost')).toBe('Lurker');
  });

  it('ignores people with too few replies for reply-time awards', () => {
    const awards = computeAwards(
      statsOf([
        person('A', { replies: 1, medianReplyMs: 1_000 }),
        person('B', { medianReplyMs: 50_000 }),
        person('C', { medianReplyMs: 90_000 }),
      ]),
    );
    expect(winner(awards, 'speed-replier')).toBe('B');
  });

  it('needs at least two people competing', () => {
    expect(computeAwards(statsOf([person('Solo')]))).toEqual([]);
  });

  it('breaks ties in favour of the most active author', () => {
    const awards = computeAwards(
      statsOf([person('A', { media: 3 }), person('B', { messages: 50, media: 3 })]),
    );
    expect(winner(awards, 'paparazzo')).toBe('A');
  });
});

describe('awardCopy', () => {
  it.each(['en', 'it'] as const)('has a title and explanation for every award in %s', (locale) => {
    for (const id of AWARD_IDS) {
      const { title, explanation } = awardCopy({ id, author: 'A', value: 2 }, locale);
      expect(title.length).toBeGreaterThan(0);
      expect(explanation).not.toMatch(/undefined|NaN/);
    }
  });

  it('formats values per locale', () => {
    const owl: Award = { id: 'night-owl', author: 'A', value: 0.384 };
    expect(awardCopy(owl, 'en').explanation).toContain('38%');
    expect(awardCopy({ id: 'novelist', author: 'A', value: 12.25 }, 'it').explanation).toContain(
      '12,3',
    );
  });

  it('formats durations', () => {
    const speed = (value: number) =>
      awardCopy({ id: 'speed-replier', author: 'A', value }, 'en').explanation;
    expect(speed(45_000)).toContain('45 s');
    expect(speed(3 * 60_000)).toContain('3 min');
    expect(speed(90 * 60_000)).toContain('1.5 h');
  });

  it('uses singular forms', () => {
    expect(awardCopy({ id: 'ghost', author: 'A', value: 1 }, 'en').explanation).toContain(
      '1 message.',
    );
    expect(awardCopy({ id: 'ghost', author: 'A', value: 1 }, 'it').explanation).toContain(
      '1 messaggio.',
    );
  });
});
