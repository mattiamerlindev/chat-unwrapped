import { computeAwards } from '../awards';
import { chatName, extractChatText, parseChat } from '../parser';
import { computeStats } from '../stats';
import type { Analysis } from './index';

// Local file header signature "PK\x03\x04".
const isZip = (b: Uint8Array) => b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;

export function analyze(bytes: Uint8Array, fileName: string): Analysis {
  const text = isZip(bytes) ? extractChatText(bytes) : new TextDecoder().decode(bytes);
  const stats = computeStats(parseChat(text));
  return { stats, awards: computeAwards(stats), name: chatName(fileName) };
}
