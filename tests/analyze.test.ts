import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { UnknownFormatError } from '../src/lib/parser';
import { analyze } from '../src/lib/worker/analyze';
import android from './fixtures/android-24h.txt?raw';

describe('analyze', () => {
  it('parses a plain .txt export into stats', () => {
    const { stats, awards, name } = analyze(
      strToU8(android),
      'WhatsApp Chat with Weekend Crew.txt',
    );
    expect(stats.totalMessages).toBe(6);
    expect(stats.authors.map((a) => a.author)).toEqual(['Alice', 'Bob', 'Carol']);
    expect(name).toBe('Weekend Crew');
    expect(Array.isArray(awards)).toBe(true);
  });

  it('detects a .zip export by its signature', () => {
    const { stats, name } = analyze(zipSync({ '_chat.txt': strToU8(android) }), 'export.zip');
    expect(stats.totalMessages).toBe(6);
    expect(name).toBe('export');
  });

  it('propagates unknown formats', () => {
    expect(() => analyze(strToU8('not a chat'), 'notes.txt')).toThrow(UnknownFormatError);
  });
});
