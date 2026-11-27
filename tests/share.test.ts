import { describe, expect, it } from 'vitest';
import type { Award } from '../src/lib/awards';
import { ellipsize, fitLines, wrapLines, type Measure } from '../src/lib/share/layout';
import { CARD_AWARDS, CARD_ROWS, cardFileName, cardModel } from '../src/lib/share/model';
import type { AuthorStats, ChatStats } from '../src/lib/stats';
import type { Analysis } from '../src/lib/worker';

// Every character is half the font size wide.
const measure: Measure = (text, size) => [...text].length * size * 0.5;

describe('layout', () => {
  it('keeps text that fits', () => {
    expect(ellipsize(measure, 'Guzzo', 10, 100)).toBe('Guzzo');
  });

  it('ellipsizes text that does not fit', () => {
    const out = ellipsize(measure, 'Bartholomew Montgomery', 10, 50);
    expect(out).toBe('Bartholom…');
    expect(measure(out, 10)).toBeLessThanOrEqual(50);
  });

  it('never splits an emoji when ellipsizing', () => {
    expect(ellipsize(measure, 'ab👨‍👩‍👧cdefgh', 10, 25)).toBe('ab…');
  });

  it('wraps on spaces', () => {
    expect(wrapLines(measure, 'non mi avete fatto niente', 10, 60, 5)).toEqual([
      'non mi avete',
      'fatto niente',
    ]);
  });

  it('breaks words longer than a line and ellipsizes past the last line', () => {
    expect(wrapLines(measure, 'Supercalifragilisticexpialidocious', 10, 50, 2)).toEqual([
      'Supercalif',
      'ragilisti…',
    ]);
  });

  it('shrinks text until it fits the allowed lines', () => {
    expect(fitLines(measure, 'Weekend Crew', 600, 1, 120, 40)).toEqual({
      size: 100,
      lines: ['Weekend Crew'],
    });
  });

  it('falls back to the minimum size with an ellipsis', () => {
    const { size, lines } = fitLines(measure, 'x'.repeat(200), 600, 2, 120, 40);
    expect(size).toBe(40);
    expect(lines).toHaveLength(2);
    expect(lines[1]?.endsWith('…')).toBe(true);
  });
});

const person = (author: string, messages: number): AuthorStats => ({
  author,
  messages,
  words: messages * 4,
  textMessages: messages,
  media: 0,
  deleted: 0,
  emoji: 0,
  swears: 0,
  hours: Array(24).fill(0),
  topWords: [],
  topEmoji: [],
  medianReplyMs: 20_000,
  replies: 10,
  conversationsStarted: 1,
  leftOnRead: 1,
});

const analysis = (authors: AuthorStats[], awards: Award[] = [], name: string | null = 'Crew') =>
  ({
    name,
    awards,
    stats: {
      totalMessages: authors.reduce((n, a) => n + a.messages, 0),
      firstMessageAt: new Date(2025, 0, 1),
      lastMessageAt: new Date(2025, 11, 31),
      authors,
      hours: Array(24).fill(0),
      weekdays: Array(7).fill(0),
      busiestHour: 21,
      busiestWeekday: 5,
      recordDay: { date: '2025-03-09', messages: 300 },
      longestStreak: { days: 12, from: '2025-03-01', to: '2025-03-12' },
      longestMessage: null,
      topWords: [],
      topSwears: [],
      swears: 0,
      media: 0,
      deleted: 0,
      sessions: 10,
    } satisfies ChatStats,
  }) satisfies Analysis;

describe('cardModel', () => {
  it('lists every member of a small group, without an others row', () => {
    const card = cardModel(analysis([person('A', 30), person('B', 10)]), 'en');
    expect(card.rows.map((r) => [r.name, r.value, r.share])).toEqual([
      ['A', '30', 1],
      ['B', '10', 1 / 3],
    ]);
    expect(card.others).toBeNull();
  });

  it('caps big groups and sums the rest into one row', () => {
    const members = Array.from({ length: 60 }, (_, i) => person(`P${i}`, 100 - i));
    const card = cardModel(analysis(members), 'en');
    expect(card.rows).toHaveLength(CARD_ROWS);
    const rest = members.slice(CARD_ROWS).reduce((n, a) => n + a.messages, 0);
    expect(card.others).toEqual({ label: '+55 more', value: rest.toLocaleString('en') });
  });

  it('picks varied awards, skipping the one the leaderboard already shows', () => {
    const ids = [
      'chatterbox',
      'ghost',
      'night-owl',
      'eraser',
      'speed-replier',
      'novelist',
      'paparazzo',
    ] as const;
    const awards = ids.map((id): Award => ({ id, author: id, value: 1 }));
    const card = cardModel(analysis([person('A', 1), person('B', 1)], awards), 'it');
    expect(card.awards).toHaveLength(CARD_AWARDS);
    expect(card.awards.map((a) => a.winner)).toEqual([
      'night-owl',
      'speed-replier',
      'novelist',
      'ghost',
    ]);
    expect(card.awards[0]?.title).toBe('Gufo Notturno');
  });

  it('localizes facts and falls back when the chat has no name', () => {
    const card = cardModel(analysis([person('A', 5), person('B', 5)], [], null), 'it');
    expect(card.name).toBe('Il vostro gruppo');
    expect(card.facts).toEqual([
      { label: 'Ora di punta', value: '21:00' },
      { label: 'Giorno record', value: '9 mar 2025' },
      { label: 'Serie più lunga', value: '12 giorni' },
    ]);
  });
});

describe('cardFileName', () => {
  it.each([
    ['NON MI AVETE FATTO NIENTE', 'non-mi-avete-fatto-niente.png'],
    ['Calcetto ⚽️ Giovedì', 'calcetto-giovedi.png'],
    ['+39 333 000 0000', '39-333-000-0000.png'],
    ['🎉🎉', 'group-chat.png'],
    [null, 'group-chat.png'],
  ])('%s -> %s', (name, file) => {
    expect(cardFileName(name)).toBe(file);
  });
});
