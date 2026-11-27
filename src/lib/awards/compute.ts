import {
  MIN_MESSAGES_FOR_AWARD,
  MIN_REPLIES_FOR_AWARD,
  MORNING_HOURS,
  NIGHT_HOURS,
  type AuthorStats,
  type ChatStats,
} from '../stats';

export const AWARD_IDS = [
  'chatterbox',
  'ghost',
  'night-owl',
  'early-bird',
  'novelist',
  'speed-replier',
  'slowpoke',
  'icebreaker',
  'conversation-killer',
  'paparazzo',
  'eraser',
  'emoji-addict',
  'potty-mouth',
] as const;

export type AwardId = (typeof AWARD_IDS)[number];

export interface Award {
  id: AwardId;
  author: string;
  /** The winning metric: a count, a 0-1 share, an average or milliseconds, depending on the award. */
  value: number;
}

const share = (a: AuthorStats, [from, to]: readonly [number, number]) =>
  a.hours.slice(from, to).reduce((n, h) => n + h, 0) / a.messages;

export function computeAwards(stats: ChatStats): Award[] {
  const everyone = [...stats.authors].sort((a, b) => b.messages - a.messages);
  const regulars = everyone.filter((a) => a.messages >= MIN_MESSAGES_FOR_AWARD);
  const writers = regulars.filter((a) => a.textMessages > 0);
  const repliers = everyone.filter((a) => a.replies >= MIN_REPLIES_FOR_AWARD);
  const reply = (a: AuthorStats) => a.medianReplyMs ?? 0;

  // [award, who competes, metric, whether the lowest wins]. "Highest wins" awards need a non-zero value.
  const rules: [AwardId, AuthorStats[], (a: AuthorStats) => number, boolean?][] = [
    ['chatterbox', everyone, (a) => a.messages],
    ['ghost', everyone, (a) => a.messages, true],
    ['night-owl', regulars, (a) => share(a, NIGHT_HOURS)],
    ['early-bird', regulars, (a) => share(a, MORNING_HOURS)],
    ['novelist', writers, (a) => a.words / a.textMessages],
    ['speed-replier', repliers, reply, true],
    ['slowpoke', repliers, reply],
    ['icebreaker', everyone, (a) => a.conversationsStarted],
    ['conversation-killer', everyone, (a) => a.leftOnRead],
    ['paparazzo', everyone, (a) => a.media],
    ['eraser', everyone, (a) => a.deleted],
    ['emoji-addict', writers, (a) => a.emoji / a.textMessages],
    ['potty-mouth', writers, (a) => (a.swears / a.textMessages) * 100],
  ];

  const awards: Award[] = [];
  for (const [id, pool, metric, lowest] of rules) {
    // An award needs competition; on ties the most active person wins.
    if (pool.length < 2) continue;
    let best: Award | null = null;
    for (const a of pool) {
      const value = metric(a);
      if (!best || (lowest ? value < best.value : value > best.value)) {
        best = { id, author: a.author, value };
      }
    }
    if (best && (lowest || best.value > 0)) awards.push(best);
  }
  return awards;
}
