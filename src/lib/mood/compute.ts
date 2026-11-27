import type { ChatMessage } from '../parser';
import {
  DRAMA_THRESHOLD,
  MOOD_MIN_SAMPLES,
  MOOD_MIN_WORDS,
  MOOD_SAMPLES_PER_AUTHOR,
} from '../stats/constants';

export interface Scores {
  positive: number;
  neutral: number;
  negative: number;
}

export interface MoodAuthor {
  author: string;
  samples: number;
  /** Mean of P(positive) - P(negative), from -1 (gloomy) to 1 (sunny). */
  positivity: number;
  /** Share of messages the model is confident are negative. */
  drama: number;
}

export interface MoodResult {
  /** Most positive first. */
  authors: MoodAuthor[];
  mostPositive: string | null;
  mostDramatic: string | null;
}

const LINK = /https?:\/\/\S+|www\.\S+/gi;
const WORD = /[\p{L}\p{N}]+/gu;
// The model reads at most 512 tokens; longer texts only cost time.
const MAX_CHARS = 600;

/** Text messages worth scoring, spread evenly over each author's history. */
export function sampleMessages(
  messages: ChatMessage[],
  perAuthor = MOOD_SAMPLES_PER_AUTHOR,
): { author: string; text: string }[] {
  const byAuthor = new Map<string, string[]>();
  for (const m of messages) {
    if (m.kind !== 'text' || m.author === null) continue;
    const words = m.text.replace(LINK, ' ').match(WORD)?.length ?? 0;
    if (words < MOOD_MIN_WORDS) continue;
    const list = byAuthor.get(m.author) ?? [];
    list.push(m.text.slice(0, MAX_CHARS));
    byAuthor.set(m.author, list);
  }
  return [...byAuthor].flatMap(([author, texts]) => {
    const count = Math.min(perAuthor, texts.length);
    return Array.from({ length: count }, (_, i) => ({
      author,
      text: texts[Math.floor((i * texts.length) / count)] ?? '',
    }));
  });
}

export function aggregateMood(scored: { author: string; scores: Scores }[]): MoodResult {
  const totals = new Map<string, { samples: number; positivity: number; dramatic: number }>();
  for (const { author, scores } of scored) {
    const t = totals.get(author) ?? { samples: 0, positivity: 0, dramatic: 0 };
    t.samples++;
    t.positivity += scores.positive - scores.negative;
    if (scores.negative >= DRAMA_THRESHOLD) t.dramatic++;
    totals.set(author, t);
  }

  const authors: MoodAuthor[] = [...totals]
    .filter(([, t]) => t.samples >= MOOD_MIN_SAMPLES)
    .map(([author, t]) => ({
      author,
      samples: t.samples,
      positivity: t.positivity / t.samples,
      drama: t.dramatic / t.samples,
    }))
    .sort((a, b) => b.positivity - a.positivity);

  const mostDramatic = [...authors].sort((a, b) => b.drama - a.drama)[0];
  const competing = authors.length >= 2;
  return {
    authors,
    mostPositive: competing ? (authors[0]?.author ?? null) : null,
    mostDramatic: competing && mostDramatic && mostDramatic.drama > 0 ? mostDramatic.author : null,
  };
}
