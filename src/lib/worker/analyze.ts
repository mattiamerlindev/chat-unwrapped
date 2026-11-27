import { computeAwards } from '../awards';
import { chatName, extractChatText, isZip, parseChat } from '../parser';
import { computeStats } from '../stats';
import type { Analysis } from './index';

/** The export's text, from a .txt or a .zip. Only the first bytes decide which, not the name. */
export async function readChat(file: Blob): Promise<string> {
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  return isZip(head) ? extractChatText(file.stream()) : file.text();
}

export function analyze(text: string, fileName: string): Analysis {
  const stats = computeStats(parseChat(text));
  return { stats, awards: computeAwards(stats), name: chatName(fileName) };
}
