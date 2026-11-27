import { awardCopy, type AwardId } from '../awards';
import {
  formatHour,
  formatMonthYear,
  formatNumber,
  formatShortDay,
  translate,
  type Locale,
} from '../i18n';
import type { Analysis } from '../worker';

/** Shown in the card footer. Replace with the public repository URL once it exists. */
export const REPO_URL = 'groupchat-unwrapped';

export const CARD_ROWS = 5;
export const CARD_AWARDS = 4;

// The leaderboard already names the chatterbox, so the card spends its award slots elsewhere.
const AWARD_PRIORITY: AwardId[] = [
  'night-owl',
  'speed-replier',
  'novelist',
  'potty-mouth',
  'ghost',
  'emoji-addict',
  'icebreaker',
  'conversation-killer',
  'paparazzo',
  'eraser',
  'early-bird',
  'slowpoke',
];

export interface CardModel {
  brand: string;
  name: string;
  period: string;
  total: string;
  totalLabel: string;
  facts: { label: string; value: string }[];
  rowsTitle: string;
  /** `share` is relative to the most active member, for bar widths. */
  rows: { name: string; value: string; share: number }[];
  others: { label: string; value: string } | null;
  awardsTitle: string;
  awards: { title: string; winner: string }[];
  footer: string;
}

export function cardModel({ stats, awards, name }: Analysis, locale: Locale): CardModel {
  const t = (key: Parameters<typeof translate>[1], params?: Record<string, string | number>) =>
    translate(locale, key, params);
  const n = (value: number) => formatNumber(value, locale);
  const top = stats.authors.slice(0, CARD_ROWS);
  const rest = stats.authors.slice(CARD_ROWS);
  const max = top[0]?.messages || 1;

  const facts: CardModel['facts'] = [];
  if (stats.busiestHour !== null) {
    facts.push({ label: t('card.peak'), value: formatHour(stats.busiestHour, locale, true) });
  }
  if (stats.recordDay) {
    facts.push({ label: t('card.record'), value: formatShortDay(stats.recordDay.date, locale) });
  }
  if (stats.longestStreak && stats.longestStreak.days > 1) {
    facts.push({
      label: t('card.streak'),
      value: t('card.days', { n: n(stats.longestStreak.days) }),
    });
  }

  return {
    brand: t('app.title'),
    name: name ?? t('intro.fallbackName'),
    period:
      stats.firstMessageAt && stats.lastMessageAt
        ? `${formatMonthYear(stats.firstMessageAt, locale)} – ${formatMonthYear(stats.lastMessageAt, locale)}`
        : '',
    total: n(stats.totalMessages),
    totalLabel: t('total.label'),
    facts,
    rowsTitle: t('leaderboard.title'),
    rows: top.map((a) => ({ name: a.author, value: n(a.messages), share: a.messages / max })),
    others:
      rest.length > 0
        ? {
            label: t('card.others', { n: n(rest.length) }),
            value: n(rest.reduce((sum, a) => sum + a.messages, 0)),
          }
        : null,
    awardsTitle: t('card.awards'),
    awards: AWARD_PRIORITY.flatMap((id) => awards.filter((a) => a.id === id))
      .slice(0, CARD_AWARDS)
      .map((a) => ({ title: awardCopy(a, locale).title, winner: a.author })),
    footer: t('card.footer', { url: REPO_URL }),
  };
}

export function cardFileName(name: string | null): string {
  const slug = (name ?? '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  return `${slug || 'group-chat'}.png`;
}
