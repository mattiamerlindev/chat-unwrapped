import { describe, expect, it } from 'vitest';
import type { Award } from '../src/lib/awards';
import {
  detectLocale,
  formatDay,
  formatDuration,
  formatHour,
  formatWeekday,
  translate,
} from '../src/lib/i18n';
import { en } from '../src/lib/i18n/en';
import { it as itDict } from '../src/lib/i18n/it';
import { buildSlides, MAX_MEMBER_SLIDES } from '../src/lib/slides/build';
import { SHAPES, shapePath } from '../src/lib/slides/shape';
import type { AuthorStats, ChatStats } from '../src/lib/stats';

describe('i18n', () => {
  it('follows the browser language, defaulting to English', () => {
    expect(detectLocale(['it-IT', 'en'])).toBe('it');
    expect(detectLocale(['de-DE', 'it'])).toBe('en');
    expect(detectLocale([])).toBe('en');
  });

  it('fills placeholders and leaves unknown ones visible', () => {
    expect(translate('en', 'story.position', { i: 2, n: 9 })).toBe('Slide 2 of 9');
    expect(translate('it', 'story.position', { i: 2 })).toBe('Slide 2 di {n}');
  });

  it('uses the same placeholders in both languages', () => {
    const placeholders = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(itDict[key]), key).toEqual(placeholders(en[key]));
    }
  });

  it('formats dates, hours and durations per locale', () => {
    expect(formatDay('2025-01-09', 'it')).toBe('9 gennaio 2025');
    expect(formatDay('2025-01-09', 'en')).toBe('January 9, 2025');
    expect(formatHour(20, 'it')).toBe('20');
    expect(formatHour(20, 'en')).toMatch(/^8\sPM$/);
    expect(formatWeekday(0, 'en')).toBe('Sunday');
    expect(formatWeekday(1, 'it')).toBe('lunedì');
    expect(formatDuration(5400_000, 'it')).toBe('1,5 h');
  });
});

describe('shapePath', () => {
  const numbers = (d: string) => d.match(/-?\d+(?:\.\d+)?/g)?.length;

  it('gives every shape the same number of values, so GSAP can tween between them', () => {
    const counts = new Set(Object.values(SHAPES).map((s) => numbers(shapePath(s))));
    expect(counts.size).toBe(1);
  });

  it('builds a closed path', () => {
    expect(shapePath(SHAPES.bubble)).toMatch(/^M[\d. ]+(C[\d. ]+)+Z$/);
  });
});

const person = (author: string, overrides: Partial<AuthorStats> = {}): AuthorStats => ({
  author,
  messages: 50,
  words: 200,
  textMessages: 50,
  media: 0,
  deleted: 0,
  emoji: 0,
  swears: 0,
  hours: Array(24).fill(0),
  topWords: [{ value: 'ciao', count: 3 }],
  topEmoji: [],
  medianReplyMs: 30_000,
  replies: 10,
  conversationsStarted: 1,
  leftOnRead: 1,
  ...overrides,
});

const stats = (authors: AuthorStats[], overrides: Partial<ChatStats> = {}): ChatStats => ({
  totalMessages: 100,
  firstMessageAt: new Date(2025, 0, 1),
  lastMessageAt: new Date(2025, 5, 1),
  authors,
  hours: Array(24).fill(0),
  weekdays: Array(7).fill(0),
  busiestHour: 20,
  busiestWeekday: 0,
  recordDay: { date: '2025-01-09', messages: 40 },
  longestStreak: { days: 3, from: '2025-01-01', to: '2025-01-03' },
  longestMessage: null,
  topWords: [],
  topSwears: [],
  swears: 0,
  media: 0,
  deleted: 0,
  sessions: 5,
  ...overrides,
});

describe('buildSlides', () => {
  const award: Award = { id: 'ghost', author: 'B', value: 3 };

  it('orders every slide kind for a full group chat', () => {
    const slides = buildSlides({
      stats: stats([person('A'), person('B')], {
        topWords: ['pizza', 'calcetto', 'stasera'].map((value) => ({ value, count: 3 })),
        topSwears: [{ value: 'cazzo', count: 4 }],
      }),
      awards: [award, { ...award, id: 'chatterbox' }],
      name: 'Crew',
    });
    expect(slides.map((s) => s.kind)).toEqual([
      'intro',
      'total',
      'leaderboard',
      'hour',
      'record',
      'words',
      'swears',
      'member',
      'member',
      'replies',
      'leftOnRead',
      'award',
      'award',
      'outro',
    ]);
    expect(slides[11]).toMatchObject({ index: 0, count: 2 });
  });

  it('adds the mood slide before the awards only when opted in', () => {
    const data = { stats: stats([person('A'), person('B')]), awards: [award], name: null };
    expect(buildSlides(data).map((s) => s.kind)).not.toContain('mood');
    expect(
      buildSlides(data, true)
        .map((s) => s.kind)
        .slice(-3),
    ).toEqual(['mood', 'award', 'outro']);
  });

  it('skips slides without data or competition', () => {
    const slides = buildSlides({
      stats: stats([person('Solo', { topWords: [] })], { busiestHour: null, recordDay: null }),
      awards: [],
      name: null,
    });
    expect(slides.map((s) => s.kind)).toEqual(['intro', 'total', 'outro']);
  });

  it('caps member slides and skips reply times with too few samples', () => {
    const many = Array.from({ length: 9 }, (_, i) => person(`P${i}`, { replies: 1 }));
    const kinds = buildSlides({ stats: stats(many), awards: [], name: null }).map((s) => s.kind);
    expect(kinds.filter((k) => k === 'member')).toHaveLength(MAX_MEMBER_SLIDES);
    expect(kinds).not.toContain('replies');
  });
});
