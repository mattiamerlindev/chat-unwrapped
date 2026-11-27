import type { Award } from '../awards';
import { MIN_REPLIES_FOR_AWARD, type AuthorStats } from '../stats';
import type { Analysis } from '../worker';

export type SlideSpec =
  | { kind: 'intro' }
  | { kind: 'total' }
  | { kind: 'leaderboard' }
  | { kind: 'hour' }
  | { kind: 'record' }
  | { kind: 'words' }
  | { kind: 'swears' }
  | { kind: 'member'; author: AuthorStats }
  | { kind: 'replies' }
  | { kind: 'leftOnRead' }
  | { kind: 'mood' }
  | { kind: 'award'; award: Award; index: number; count: number }
  | { kind: 'outro' };

export type SlideKind = SlideSpec['kind'];

export const SLIDE_MS: Record<SlideKind, number> = {
  intro: 5000,
  total: 5500,
  leaderboard: 7000,
  hour: 6500,
  record: 6500,
  words: 6500,
  swears: 6500,
  member: 6500,
  replies: 7000,
  leftOnRead: 6500,
  mood: 8000,
  award: 5500,
  outro: 8000,
};

export const MAX_MEMBER_SLIDES = 6;
export const MAX_ROWS = 5;

export const repliers = (authors: AuthorStats[]) =>
  authors
    .filter((a) => a.medianReplyMs !== null && a.replies >= MIN_REPLIES_FOR_AWARD)
    .sort((a, b) => (a.medianReplyMs ?? 0) - (b.medianReplyMs ?? 0));

/** Slides worth showing for this chat, in story order. */
/** `mood` adds the mood slide: only when the user opted in to the sentiment model. */
export function buildSlides({ stats, awards }: Analysis, mood = false): SlideSpec[] {
  const { authors } = stats;
  const slides: SlideSpec[] = [{ kind: 'intro' }, { kind: 'total' }];
  if (authors.length >= 2) slides.push({ kind: 'leaderboard' });
  if (stats.busiestHour !== null) slides.push({ kind: 'hour' });
  if (stats.recordDay) slides.push({ kind: 'record' });
  if (stats.topWords.length >= 3) slides.push({ kind: 'words' });
  if (stats.topSwears.length > 0) slides.push({ kind: 'swears' });
  for (const author of authors
    .filter((a) => a.topWords.length > 0 || a.topEmoji.length > 0)
    .slice(0, MAX_MEMBER_SLIDES)) {
    slides.push({ kind: 'member', author });
  }
  if (repliers(authors).length >= 2) slides.push({ kind: 'replies' });
  if (authors.length >= 2 && authors.some((a) => a.leftOnRead > 0)) {
    slides.push({ kind: 'leftOnRead' });
  }
  if (mood) slides.push({ kind: 'mood' });
  awards.forEach((award, index) =>
    slides.push({ kind: 'award', award, index, count: awards.length }),
  );
  slides.push({ kind: 'outro' });
  return slides;
}
