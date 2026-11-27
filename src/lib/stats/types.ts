export interface Ranked {
  value: string;
  count: number;
}

export interface AuthorStats {
  author: string;
  /** Every authored message: text, media, deleted and polls. */
  messages: number;
  /** Words in text messages only. */
  words: number;
  textMessages: number;
  media: number;
  deleted: number;
  emoji: number;
  /** Swear words in text messages. */
  swears: number;
  /** Messages per local hour, index 0-23. */
  hours: number[];
  topWords: Ranked[];
  topEmoji: Ranked[];
  medianReplyMs: number | null;
  replies: number;
  conversationsStarted: number;
  leftOnRead: number;
}

export interface ChatStats {
  totalMessages: number;
  firstMessageAt: Date | null;
  lastMessageAt: Date | null;
  /** Most active first. */
  authors: AuthorStats[];
  hours: number[];
  /** Index 0 is Sunday, as in Date#getDay. */
  weekdays: number[];
  busiestHour: number | null;
  busiestWeekday: number | null;
  /** Dates are local `YYYY-MM-DD`. */
  recordDay: { date: string; messages: number } | null;
  longestStreak: { days: number; from: string; to: string } | null;
  longestMessage: { author: string; words: number; text: string; timestamp: Date } | null;
  /** The group's most used words, swears excluded. */
  topWords: Ranked[];
  topSwears: Ranked[];
  swears: number;
  media: number;
  deleted: number;
  sessions: number;
}
