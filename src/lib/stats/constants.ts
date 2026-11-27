/** Silence that splits two sessions. Messages less than this apart belong to the same session. */
export const SESSION_GAP_MS = 4 * 60 * 60 * 1000;

export const TOP_WORDS = 10;
export const TOP_EMOJI = 5;
export const MIN_WORD_LENGTH = 3;

/** Ratio awards (night owl, novelist...) ignore people who barely wrote. */
export const MIN_MESSAGES_FOR_AWARD = 20;
export const MIN_REPLIES_FOR_AWARD = 5;

/** Hour ranges as [start, end). */
export const NIGHT_HOURS = [0, 6] as const;
export const MORNING_HOURS = [5, 9] as const;

/** Optional mood analysis: text messages per member sent to the sentiment model. */
export const MOOD_SAMPLES_PER_AUTHOR = 200;
export const MOOD_MIN_WORDS = 3;
/** People with fewer scored messages do not compete for the mood titles. */
export const MOOD_MIN_SAMPLES = 20;
/** A message counts as dramatic when the model is at least this sure it is negative. */
export const DRAMA_THRESHOLD = 0.75;
