import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { parseChat, UnknownFormatError } from '../src/lib/parser';
import { analyze, readChat } from '../src/lib/worker/analyze';
import android from './fixtures/android-24h.txt?raw';

describe('readChat', () => {
  it('reads a plain .txt export as text', async () => {
    expect(await readChat(new Blob([android]))).toBe(android);
  });

  it('detects a .zip export by its signature, whatever the file name', async () => {
    const zip = zipSync({ '_chat.txt': strToU8(android) });
    expect(await readChat(new Blob([zip]))).toBe(android);
  });
});

describe('analyze', () => {
  it('turns an export into stats, awards and a name', () => {
    const { stats, awards, name } = analyze(android, 'WhatsApp Chat with Weekend Crew.txt');
    expect(stats.totalMessages).toBe(6);
    expect(stats.authors.map((a) => a.author)).toEqual(['Alice', 'Bob', 'Carol']);
    expect(name).toBe('Weekend Crew');
    expect(Array.isArray(awards)).toBe(true);
  });

  it('propagates unknown formats', () => {
    expect(() => analyze('not a chat', 'notes.txt')).toThrow(UnknownFormatError);
    expect(() => parseChat('not a chat')).toThrow(UnknownFormatError);
  });
});
