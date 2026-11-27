import { en, type MessageKey } from './en';
import { it } from './it';

export type Locale = 'en' | 'it';
export type { MessageKey };

const dictionaries: Record<Locale, Record<MessageKey, string>> = { en, it };

export function detectLocale(languages: readonly string[]): Locale {
  return languages[0]?.toLowerCase().startsWith('it') ? 'it' : 'en';
}

/** Replaces `{name}` placeholders with params. */
export function translate(
  locale: Locale,
  key: MessageKey,
  params: Record<string, string | number> = {},
): string {
  return dictionaries[locale][key].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

export const formatNumber = (value: number, locale: Locale, maximumFractionDigits = 0) =>
  new Intl.NumberFormat(locale, { maximumFractionDigits }).format(value);

export const formatPercent = (share: number, locale: Locale) =>
  new Intl.NumberFormat(locale, { style: 'percent' }).format(share);

export function formatDuration(ms: number, locale: Locale): string {
  const s = ms / 1000;
  if (s < 90) return `${formatNumber(s, locale)} s`;
  if (s < 90 * 60) return `${formatNumber(s / 60, locale)} min`;
  return `${formatNumber(s / 3600, locale, 1)} h`;
}

export const formatMonthYear = (date: Date, locale: Locale) =>
  new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }).format(date);

/** `key` is a local `YYYY-MM-DD` date as produced by stats. */
export function formatDay(key: string, locale: Locale): string {
  const [y = 0, m = 1, d = 1] = key.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(y, m - 1, d),
  );
}

export function formatShortDay(key: string, locale: Locale): string {
  const [y = 0, m = 1, d = 1] = key.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(y, m - 1, d));
}

export const formatHour = (hour: number, locale: Locale, withMinutes = false) =>
  new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    ...(withMinutes && { minute: '2-digit' }),
  }).format(new Date(2000, 0, 1, hour));

/** `day` follows Date#getDay: 0 is Sunday. 2023-01-01 was a Sunday. */
export const formatWeekday = (day: number, locale: Locale) =>
  new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(new Date(2023, 0, 1 + day));
