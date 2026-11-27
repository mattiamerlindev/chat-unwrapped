import { describe, expect, it } from 'vitest';
import type { ChatMessage, MessageKind, ParsedChat } from '../src/lib/parser';
import { computeStats } from '../src/lib/stats';

const msg = (
  author: string | null,
  when: string,
  text = 'hello there',
  kind: MessageKind = author === null ? 'system' : 'text',
): ChatMessage => ({ author, timestamp: new Date(when.replace(' ', 'T')), text, kind });

const chat = (messages: ChatMessage[]): ParsedChat => ({
  platform: 'android',
  dateOrder: 'dmy',
  messages,
});

const byAuthor = (stats: ReturnType<typeof computeStats>, author: string) => {
  const found = stats.authors.find((a) => a.author === author);
  if (!found) throw new Error(`No stats for ${author}`);
  return found;
};

describe('counts', () => {
  const stats = computeStats(
    chat([
      msg(null, '2026-01-05 09:00', 'Alice created group "x"'),
      msg('Alice', '2026-01-05 09:01', 'one two three'),
      msg('Bob', '2026-01-05 09:02', '<Media omitted>', 'media'),
      msg('Bob', '2026-01-05 09:03', 'This message was deleted', 'deleted'),
      msg('Bob', '2026-01-05 09:04', 'SONDAGGIO:\nx?', 'poll'),
      msg('Alice', '2026-01-05 09:05', "l'alternativa è https://example.com/a-b-c ok"),
    ]),
  );

  it('excludes system messages and counts every authored kind', () => {
    expect(stats.totalMessages).toBe(5);
    expect(stats.authors.map((a) => [a.author, a.messages])).toEqual([
      ['Bob', 3],
      ['Alice', 2],
    ]);
  });

  it('counts media and deleted messages', () => {
    expect(stats.media).toBe(1);
    expect(stats.deleted).toBe(1);
    expect(byAuthor(stats, 'Bob')).toMatchObject({ media: 1, deleted: 1, textMessages: 0 });
  });

  it('counts words in text messages only, splitting apostrophes and ignoring URLs', () => {
    expect(byAuthor(stats, 'Alice')).toMatchObject({ words: 7, textMessages: 2 });
    expect(byAuthor(stats, 'Bob').words).toBe(0);
  });

  it('records first and last authored message', () => {
    expect(stats.firstMessageAt?.getMinutes()).toBe(1);
    expect(stats.lastMessageAt?.getMinutes()).toBe(5);
  });
});

describe('time patterns', () => {
  const stats = computeStats(
    chat([
      msg('Alice', '2026-01-05 23:10'), // Monday
      msg('Bob', '2026-01-05 23:20'),
      msg('Alice', '2026-01-06 08:00'), // Tuesday
      msg('Alice', '2026-01-07 23:00'), // Wednesday
      msg('Bob', '2026-01-09 10:00'), // Friday, breaks the streak
      msg('Bob', '2026-01-10 10:00'),
    ]),
  );

  it('finds the busiest hour and weekday', () => {
    expect(stats.hours[23]).toBe(3);
    expect(stats.busiestHour).toBe(23);
    expect(stats.weekdays[1]).toBe(2);
    expect(stats.busiestWeekday).toBe(1);
  });

  it('tracks hours per author', () => {
    expect(byAuthor(stats, 'Alice').hours[23]).toBe(2);
    expect(byAuthor(stats, 'Alice').hours[8]).toBe(1);
  });

  it('finds the record day, earliest on ties', () => {
    expect(stats.recordDay).toEqual({ date: '2026-01-05', messages: 2 });
  });

  it('finds the longest streak of consecutive active days', () => {
    expect(stats.longestStreak).toEqual({ days: 3, from: '2026-01-05', to: '2026-01-07' });
  });

  it('counts streaks across month boundaries and DST changes', () => {
    const s = computeStats(
      chat([
        msg('A', '2026-03-28 12:00'),
        msg('A', '2026-03-29 12:00'),
        msg('A', '2026-03-30 12:00'),
        msg('A', '2026-03-31 12:00'),
        msg('A', '2026-04-01 12:00'),
      ]),
    );
    expect(s.longestStreak).toEqual({ days: 5, from: '2026-03-28', to: '2026-04-01' });
  });
});

describe('sessions, replies, starters and left on read', () => {
  // Session 1: Alice starts, Bob replies after 2 min, Alice after 10 min, Alice again, Bob last.
  // Session 2 (after a 5h gap): Carol alone, left on read.
  // Session 3 (gap of exactly 4h): Bob starts, Alice replies after 4 min.
  const stats = computeStats(
    chat([
      msg('Alice', '2026-01-05 10:00'),
      msg('Bob', '2026-01-05 10:02'),
      msg('Alice', '2026-01-05 10:12'),
      msg('Alice', '2026-01-05 10:13'),
      msg('Bob', '2026-01-05 10:19'),
      msg(null, '2026-01-05 12:00', 'Carol joined'),
      msg('Carol', '2026-01-05 15:19'),
      msg('Bob', '2026-01-05 19:19'),
      msg('Alice', '2026-01-05 19:23'),
    ]),
  );

  it('splits sessions on 4 hours of silence, ignoring system messages', () => {
    expect(stats.sessions).toBe(3);
  });

  it('counts conversation starters', () => {
    expect(byAuthor(stats, 'Alice').conversationsStarted).toBe(1);
    expect(byAuthor(stats, 'Carol').conversationsStarted).toBe(1);
    expect(byAuthor(stats, 'Bob').conversationsStarted).toBe(1);
  });

  it('computes median reply time from author changes within a session', () => {
    // Alice: 10 min and 4 min -> median 7 min. Bob: 2 min and 6 min -> median 4 min.
    expect(byAuthor(stats, 'Alice')).toMatchObject({ replies: 2, medianReplyMs: 7 * 60_000 });
    expect(byAuthor(stats, 'Bob')).toMatchObject({ replies: 2, medianReplyMs: 4 * 60_000 });
    expect(byAuthor(stats, 'Carol')).toMatchObject({ replies: 0, medianReplyMs: null });
  });

  it('counts the unanswered last message of each session', () => {
    expect(byAuthor(stats, 'Bob').leftOnRead).toBe(1);
    expect(byAuthor(stats, 'Carol').leftOnRead).toBe(1);
    expect(byAuthor(stats, 'Alice').leftOnRead).toBe(1);
  });

  it('sorts messages before computing sessions', () => {
    const shuffled = computeStats(
      chat([msg('Bob', '2026-01-05 10:02'), msg('Alice', '2026-01-05 10:00')]),
    );
    expect(byAuthor(shuffled, 'Alice').conversationsStarted).toBe(1);
    expect(byAuthor(shuffled, 'Bob').medianReplyMs).toBe(2 * 60_000);
  });
});

describe('content', () => {
  const stats = computeStats(
    chat([
      msg('Alice', '2026-01-05 10:00', 'Pizza stasera? pizza pizza 🍕🍕 and the PADEL'),
      msg('Alice', '2026-01-05 10:01', 'padel padel 👍🏻 👍 ❤️ © 2026 ok'),
      msg('Bob', '2026-01-05 10:02', 'una frase molto più lunga di tutte le pizze davvero'),
      msg('Bob', '2026-01-05 10:03', '<Media omitted> with many many many many words', 'media'),
    ]),
  );

  it('ranks top words without stopwords, short words or numbers', () => {
    expect(byAuthor(stats, 'Alice').topWords).toEqual([
      { value: 'padel', count: 3 },
      { value: 'pizza', count: 3 },
      { value: 'stasera', count: 1 },
    ]);
    expect(byAuthor(stats, 'Bob').topWords.map((w) => w.value)).toEqual([
      'davvero',
      'frase',
      'lunga',
      'pizze',
    ]);
  });

  it('ranks emoji, merging skin tones and ignoring text symbols', () => {
    expect(byAuthor(stats, 'Alice').topEmoji).toEqual([
      { value: '🍕', count: 2 },
      { value: '👍', count: 2 },
      { value: '❤️', count: 1 },
    ]);
    expect(byAuthor(stats, 'Alice').emoji).toBe(5);
  });

  it('ignores @mentions in words and emoji, since names may contain emoji', () => {
    const s = computeStats(
      chat([msg('Alice', '2026-01-05 10:00', '@Gascapocchia✡️ @393331234567 venite stasera 😂')]),
    );
    expect(byAuthor(s, 'Alice').topEmoji).toEqual([{ value: '😂', count: 1 }]);
    expect(byAuthor(s, 'Alice').topWords.map((w) => w.value)).toEqual(['stasera', 'venite']);
  });

  it('finds the longest text message by words', () => {
    expect(stats.longestMessage).toMatchObject({ author: 'Bob', words: 10 });
    expect(stats.longestMessage?.text).toMatch(/^una frase/);
  });
});

describe('words and swears', () => {
  const stats = computeStats(
    chat([
      msg('Alice', '2026-01-05 10:00', 'pizza stasera? che cazzo, pizza sempre'),
      msg('Alice', '2026-01-05 10:01', 'CAZZOOO pizza'),
      msg('Bob', '2026-01-05 10:02', 'porco dio, stasera calcetto'),
      msg('Bob', '2026-01-05 10:03', '<Media omitted> merda', 'media'),
    ]),
  );

  it('counts swears per person, from text messages only', () => {
    expect(byAuthor(stats, 'Alice').swears).toBe(2);
    expect(byAuthor(stats, 'Bob').swears).toBe(1);
    expect(stats.swears).toBe(3);
  });

  it('ranks the group swears, normalising stretched spellings', () => {
    expect(stats.topSwears).toEqual([
      { value: 'cazzo', count: 2 },
      { value: 'porco dio', count: 1 },
    ]);
  });

  it('ranks the group words without the swears', () => {
    expect(stats.topWords.slice(0, 2)).toEqual([
      { value: 'pizza', count: 3 },
      { value: 'stasera', count: 2 },
    ]);
    expect(stats.topWords.map((w) => w.value)).not.toContain('cazzo');
  });
});

describe('edge cases', () => {
  it('handles chats with only system messages', () => {
    const stats = computeStats(chat([msg(null, '2026-01-05 10:00', 'Alice created group "x"')]));
    expect(stats).toMatchObject({
      totalMessages: 0,
      authors: [],
      busiestHour: null,
      busiestWeekday: null,
      recordDay: null,
      longestStreak: null,
      longestMessage: null,
      firstMessageAt: null,
      sessions: 0,
    });
  });
});
