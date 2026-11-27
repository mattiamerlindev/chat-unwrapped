import type { Award } from '../awards';
import type { UnknownFormatReason } from '../parser';
import type { ChatStats } from '../stats';

export interface Analysis {
  stats: ChatStats;
  awards: Award[];
  name: string | null;
}

export type AnalyzeResult =
  { ok: true; analysis: Analysis } | { ok: false; reason: UnknownFormatReason | 'unexpected' };

/** Parses the export and computes stats off the main thread. Never rejects. */
export function analyzeFile(file: File): Promise<AnalyzeResult> {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  return new Promise<AnalyzeResult>((resolve) => {
    worker.onmessage = (event: MessageEvent<AnalyzeResult>) => resolve(event.data);
    worker.onerror = () => resolve({ ok: false, reason: 'unexpected' });
    worker.postMessage(file);
  }).finally(() => worker.terminate());
}
