import type { ChatMessage, ParsedChat } from '../parser';
import { MIN_WORD_LENGTH, SESSION_GAP_MS, TOP_EMOJI, TOP_WORDS } from './constants';
import { STOPWORDS } from './stopwords';
import { findSwears, isSwear } from './swears';
import type { AuthorStats, ChatStats, Ranked } from './types';

type Authored = ChatMessage & { author: string };

interface Acc extends Omit<AuthorStats, 'topWords' | 'topEmoji' | 'medianReplyMs' | 'replies'> {
  wordCounts: Map<string, number>;
  emojiCounts: Map<string, number>;
  replyTimes: number[];
}

// URLs and @mentions are not words; mentions may also carry emoji from the mentioned name.
const NOT_CONTENT = /https?:\/\/\S+|www\.\S+|@\S+/giu;
const WORD = /[\p{L}\p{N}]+/gu;
const NUMBER = /^\p{N}+$/u;
const PICTOGRAPHIC = /\p{Extended_Pictographic}/u;
// Pictographs like © and ™ are plain text unless followed by U+FE0F.
const EMOJI_PRESENTATION = /\p{Emoji_Presentation}|️/u;
const SKIN_TONE = /[\u{1f3fb}-\u{1f3ff}]/gu;
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export function computeStats(chat: ParsedChat): ChatStats {
  const messages = chat.messages
    .filter((m): m is Authored => m.author !== null)
    .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

  const people = new Map<string, Acc>();
  const person = (author: string) => {
    let acc = people.get(author);
    if (!acc) {
      acc = {
        author,
        messages: 0,
        words: 0,
        textMessages: 0,
        media: 0,
        deleted: 0,
        emoji: 0,
        swears: 0,
        hours: Array<number>(24).fill(0),
        conversationsStarted: 0,
        leftOnRead: 0,
        wordCounts: new Map(),
        emojiCounts: new Map(),
        replyTimes: [],
      };
      people.set(author, acc);
    }
    return acc;
  };

  const hours = Array<number>(24).fill(0);
  const weekdays = Array<number>(7).fill(0);
  const days = new Map<string, number>();
  const groupWords = new Map<string, number>();
  const groupSwears = new Map<string, number>();
  let longestMessage: ChatStats['longestMessage'] = null;
  let sessions = 0;

  messages.forEach((m, i) => {
    const p = person(m.author);
    const hour = m.timestamp.getHours();
    p.messages++;
    bump(p.hours, hour);
    bump(hours, hour);
    bump(weekdays, m.timestamp.getDay());
    increment(days, dayKey(m.timestamp));

    if (m.kind === 'media') p.media++;
    if (m.kind === 'deleted') p.deleted++;
    if (m.kind === 'text') {
      const content = m.text.replace(NOT_CONTENT, ' ');
      const words = content.toLowerCase().match(WORD) ?? [];
      p.textMessages++;
      p.words += words.length;
      for (const w of words) {
        if (w.length >= MIN_WORD_LENGTH && !STOPWORDS.has(w) && !NUMBER.test(w)) {
          increment(p.wordCounts, w);
          // The group's word list leaves swears to their own ranking.
          if (!isSwear(w)) increment(groupWords, w);
        }
      }
      for (const swear of findSwears(content)) {
        p.swears++;
        increment(groupSwears, swear);
      }
      for (const e of emojis(content)) {
        p.emoji++;
        increment(p.emojiCounts, e);
      }
      if (!longestMessage || words.length > longestMessage.words) {
        longestMessage = {
          author: m.author,
          words: words.length,
          text: m.text,
          timestamp: m.timestamp,
        };
      }
    }

    const prev = messages[i - 1];
    const next = messages[i + 1];
    const time = m.timestamp.getTime();
    if (!prev || time - prev.timestamp.getTime() >= SESSION_GAP_MS) {
      sessions++;
      p.conversationsStarted++;
    } else if (prev.author !== m.author) {
      // Measured from the message just before the author changed.
      p.replyTimes.push(time - prev.timestamp.getTime());
    }
    if (!next || next.timestamp.getTime() - time >= SESSION_GAP_MS) p.leftOnRead++;
  });

  const authors: AuthorStats[] = [...people.values()]
    .map(({ wordCounts, emojiCounts, replyTimes, ...rest }) => ({
      ...rest,
      topWords: top(wordCounts, TOP_WORDS),
      topEmoji: top(emojiCounts, TOP_EMOJI),
      medianReplyMs: median(replyTimes),
      replies: replyTimes.length,
    }))
    .sort((a, b) => b.messages - a.messages || a.author.localeCompare(b.author));

  return {
    totalMessages: messages.length,
    firstMessageAt: messages[0]?.timestamp ?? null,
    lastMessageAt: messages.at(-1)?.timestamp ?? null,
    authors,
    hours,
    weekdays,
    busiestHour: argMax(hours),
    busiestWeekday: argMax(weekdays),
    recordDay: recordDay(days),
    longestStreak: longestStreak([...days.keys()]),
    longestMessage,
    topWords: top(groupWords, TOP_WORDS),
    topSwears: top(groupSwears, TOP_WORDS),
    swears: authors.reduce((n, a) => n + a.swears, 0),
    media: authors.reduce((n, a) => n + a.media, 0),
    deleted: authors.reduce((n, a) => n + a.deleted, 0),
    sessions,
  };
}

function* emojis(text: string) {
  if (!PICTOGRAPHIC.test(text)) return;
  for (const { segment } of graphemes.segment(text)) {
    if (PICTOGRAPHIC.test(segment) && EMOJI_PRESENTATION.test(segment)) {
      yield segment.replace(SKIN_TONE, '');
    }
  }
}

const bump = (counts: number[], i: number) => (counts[i] = (counts[i] ?? 0) + 1);

function increment(map: Map<string, number>, key: string) {
  map.set(key, (map.get(key) ?? 0) + 1);
}

function top(counts: Map<string, number>, n: number): Ranked[] {
  return [...counts]
    .sort(([a, x], [b, y]) => y - x || (a < b ? -1 : 1))
    .slice(0, n)
    .map(([value, count]) => ({ value, count }));
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2
    ? (sorted[mid] ?? null)
    : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

function argMax(values: number[]): number | null {
  let best: number | null = null;
  values.forEach((v, i) => {
    if (v > 0 && (best === null || v > (values[best] ?? 0))) best = i;
  });
  return best;
}

const pad = (n: number) => String(n).padStart(2, '0');
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// Calendar day number, immune to DST because it goes through UTC.
const dayNumber = (key: string) => {
  const [y = 0, m = 1, d = 1] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
};

function recordDay(days: Map<string, number>): ChatStats['recordDay'] {
  let record: ChatStats['recordDay'] = null;
  for (const date of [...days.keys()].sort()) {
    const messages = days.get(date) ?? 0;
    if (!record || messages > record.messages) record = { date, messages };
  }
  return record;
}

function longestStreak(keys: string[]): ChatStats['longestStreak'] {
  const sorted = keys.sort();
  let best: ChatStats['longestStreak'] = null;
  let start = 0;
  sorted.forEach((key, i) => {
    const prev = sorted[i - 1];
    if (prev === undefined || dayNumber(key) - dayNumber(prev) !== 1) start = i;
    const days = i - start + 1;
    if (!best || days > best.days) best = { days, from: sorted[start] ?? key, to: key };
  });
  return best;
}
