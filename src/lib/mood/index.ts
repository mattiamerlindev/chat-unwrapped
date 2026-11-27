import type { MoodResult } from './compute';

export type { MoodAuthor, MoodResult } from './compute';
export { MOOD_DOWNLOAD_BYTES } from './size';

/** What the story shows while the mood is computed in the background. */
export type MoodState =
  | { status: 'download' | 'classify'; share: number }
  | { status: 'done'; mood: MoodResult }
  | { status: 'error' };

export type MoodEvent =
  | { type: 'download'; share: number }
  | { type: 'classify'; share: number }
  | { type: 'done'; mood: MoodResult }
  | { type: 'error' };

/**
 * Scores the chat's mood in a dedicated worker. The sentiment model and its runtime are only
 * fetched once this runs, i.e. after the user opts in. Returns a function that cancels it.
 */
export function analyzeMood(file: File, onEvent: (event: MoodEvent) => void): () => void {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (event: MessageEvent<MoodEvent>) => {
    onEvent(event.data);
    if (event.data.type === 'done' || event.data.type === 'error') worker.terminate();
  };
  worker.onerror = () => {
    onEvent({ type: 'error' });
    worker.terminate();
  };
  worker.postMessage(file);
  return () => worker.terminate();
}
