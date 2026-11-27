import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import {
  chatName,
  extractChatText,
  parseChat,
  UnknownFormatError,
  type ChatMessage,
} from '../src/lib/parser';

const fixtures = import.meta.glob<string>('./fixtures/*.txt', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const fixture = (name: string) => {
  const text = fixtures[`./fixtures/${name}`];
  if (text === undefined) throw new Error(`Missing fixture ${name}`);
  return text;
};

const stamp = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ` +
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

const brief = (m: ChatMessage) => [m.kind, m.author, m.text];

describe('Android 24h', () => {
  const chat = parseChat(fixture('android-24h.txt'));

  it('detects platform and day-first order', () => {
    expect(chat.platform).toBe('android');
    expect(chat.dateOrder).toBe('dmy');
  });

  it('parses every message with kind, author and text', () => {
    expect(chat.messages.map(brief)).toEqual([
      [
        'system',
        null,
        'Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them. Learn more.',
      ],
      ['system', null, 'Alice created group "Weekend Crew"'],
      ['system', null, 'Alice added Bob'],
      ['text', 'Alice', 'Hi everyone!'],
      [
        'text',
        'Bob',
        "Hey: what's the plan?\nThis is a second line\n\nand a third one after a blank line",
      ],
      ['media', 'Alice', '<Media omitted>'],
      ['deleted', 'Bob', 'This message was deleted'],
      ['deleted', 'Alice', 'You deleted this message'],
      ['system', null, 'Alice changed the subject from "Weekend Crew" to "Trip: Rome"'],
      ['system', null, "Carol joined using this group's invite link"],
      ['text', 'Carol', 'Ciao 👋'],
      ['system', null, 'Bob left'],
    ]);
  });

  it('parses timestamps', () => {
    expect(stamp(chat.messages[0]!.timestamp)).toBe('2026-01-14 09:15');
    expect(stamp(chat.messages.at(-1)!.timestamp)).toBe('2026-01-16 23:59');
  });
});

describe('iOS 24h with U+200E marks', () => {
  const chat = parseChat(fixture('ios-24h.txt'));

  it('detects platform and day-first order', () => {
    expect(chat.platform).toBe('ios');
    expect(chat.dateOrder).toBe('dmy');
  });

  it('strips marks, keeps system messages typed, cleans unsaved-contact names', () => {
    expect(chat.messages.map(brief)).toEqual([
      [
        'system',
        null,
        'Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them.',
      ],
      ['system', null, 'Alice created this group'],
      ['text', 'Alice', "Who's in for Saturday?"],
      ['text', 'Bob', 'Me!\nBringing snacks'],
      ['media', 'Alice', 'image omitted'],
      ['deleted', 'Bob', 'This message was deleted.'],
      ['media', 'Alice', '<attached: 00000042-PHOTO-2026-02-25-08-00-00.jpg>'],
      ['system', null, "Carol joined using this group's invite link"],
      ['media', 'Carol', 'sticker omitted'],
    ]);
  });

  it('parses seconds', () => {
    expect(chat.messages[3]!.timestamp.getSeconds()).toBe(45);
    expect(stamp(chat.messages[3]!.timestamp)).toBe('2026-02-03 20:03');
  });
});

describe('12-hour clocks', () => {
  it('parses Android AM/PM with U+202F and infers month-first order', () => {
    const chat = parseChat(fixture('android-12h.txt'));
    expect(chat.platform).toBe('android');
    expect(chat.dateOrder).toBe('mdy');
    expect(chat.messages.map((m) => stamp(m.timestamp))).toEqual([
      '2026-11-27 09:05',
      '2026-11-27 09:06',
      '2026-11-27 12:00',
      '2026-11-28 00:15',
      '2026-11-28 13:45',
    ]);
    expect(chat.messages.map((m) => m.kind)).toEqual(['system', 'text', 'text', 'text', 'media']);
  });

  it('falls back to month-first for ambiguous 12h exports', () => {
    const chat = parseChat(fixture('ios-12h-ambiguous.txt'));
    expect(chat.platform).toBe('ios');
    expect(chat.dateOrder).toBe('mdy');
    expect(stamp(chat.messages[0]!.timestamp)).toBe('2026-01-05 15:07');
    expect(stamp(chat.messages[1]!.timestamp)).toBe('2026-01-06 10:00');
  });
});

describe('day/month ambiguity', () => {
  it('falls back to day-first for ambiguous 24h exports, with - separators', () => {
    const chat = parseChat(fixture('android-24h-ambiguous.txt'));
    expect(chat.dateOrder).toBe('dmy');
    expect(stamp(chat.messages[0]!.timestamp)).toBe('2026-03-05 14:00');
  });

  it('rejects files where both fields exceed 12', () => {
    const text = '13/01/26, 10:00 - A: x\n01/13/26, 10:00 - B: y\n';
    expect(() => parseChat(text)).toThrow(UnknownFormatError);
  });
});

describe('Italian exports', () => {
  it('parses Android with . separators, 4-digit years and Italian placeholders', () => {
    const chat = parseChat(fixture('android-it.txt'));
    expect(stamp(chat.messages[0]!.timestamp)).toBe('2026-11-27 10:00');
    expect(chat.messages.map(brief)).toEqual([
      [
        'system',
        null,
        'I messaggi e le chiamate sono crittografati end-to-end. Solo le persone in questa chat possono leggerli, ascoltarli o condividerli.',
      ],
      ['system', null, 'Giulia ha creato il gruppo "Calcetto"'],
      ['system', null, 'Giulia ha aggiunto Marco'],
      ['text', 'Giulia', "Chi c'è giovedì?"],
      ['media', 'Marco', '<Media omessi>'],
      ['deleted', 'Marco', 'Questo messaggio è stato eliminato'],
      ['deleted', 'Giulia', 'Hai eliminato questo messaggio'],
      ['system', null, `Giulia ha cambiato l'oggetto da "Calcetto" a "Calcetto: giovedì"`],
      ['system', null, 'Marco è uscito'],
    ]);
  });

  it('parses iOS Italian placeholders', () => {
    const chat = parseChat(fixture('ios-it.txt'));
    expect(chat.messages.map((m) => [m.kind, m.author])).toEqual([
      ['system', null],
      ['media', 'Giulia'],
      ['media', 'Marco'],
      ['media', 'Marco'],
      ['deleted', 'Giulia'],
      ['media', 'Giulia'],
    ]);
  });
});

describe('untimestamped preamble and captioned media', () => {
  const chat = parseChat(fixture('ios-12h-it-preamble.txt'));

  it('skips the encryption notice without a timestamp', () => {
    expect(chat.platform).toBe('ios');
    expect(chat.dateOrder).toBe('mdy');
    expect(stamp(chat.messages[0]!.timestamp)).toBe('2026-06-08 13:52');
  });

  it('recognises placeholders and calls, and drops album headers so media is not double-counted', () => {
    expect(chat.messages.map(brief)).toEqual([
      ['text', 'Sara', 'Ci vediamo qui\n\nhttps://example.com/map'],
      ['media', 'Tu', '<messaggio vocale omesso>'],
      ['media', 'Sara', '<immagine omessa> Campo prenotato per martedì 14/7!'],
      ['media', 'Sara', '<immagine omessa>'],
      ['text', 'Tu', 'perfetto'],
      ['system', null, '[Chiamata]'],
      ['media', 'Sara', '<immagine omessa>'],
      ['media', 'Sara', '<video omesso>'],
    ]);
  });

  it.each([
    '<voice message omitted>',
    '<image omitted> nice',
    'messaggio vocale omesso',
    'che bello \u200eimmagine omessa',
  ])('treats %s as media', (text) => {
    expect(parseChat(`14/01/26, 09:17 - Alice: ${text}\n`).messages[0]!.kind).toBe('media');
  });
});

describe('iOS app export with media attached', () => {
  const chat = parseChat(fixture('ios-it-app.txt'));

  it('classifies messages after joining continuation lines', () => {
    expect(chat.platform).toBe('ios');
    expect(chat.dateOrder).toBe('dmy');
    expect(chat.messages.map(brief)).toEqual([
      [
        'system',
        null,
        'I messaggi e le chiamate sono crittografati end-to-end. Solo le persone in questa chat possono leggerli, ascoltarli o condividerli.',
      ],
      ['system', null, 'Giulia ha creato il gruppo "Calcetto".'],
      ['system', null, 'Giulia ti ha aggiunto.'],
      ['media', 'Marco', 'guardate qua <allegato: 00000150-PHOTO-2024-12-29-10-11-00.jpg>'],
      ['text', 'Giulia', 'lista per giovedì:\n\nMarco\nLuca'],
      ['media', 'Marco', '<allegato: 00000151-STICKER-2024-12-29-10-13-00.webp>'],
      ['text', 'Luca', '@Marco ci sei?'],
      [
        'poll',
        'Giulia',
        'SONDAGGIO:\nGiovedì o venerdì?\nOPZIONE: Giovedì (2 voti)\nOPZIONE: Venerdì (0 voti)',
      ],
      ['system', null, 'Chiamata persa. 12 secondi • Partecipanti: 3'],
      ['system', null, 'Giulia ha aggiunto Luca.'],
      ['deleted', 'Luca', 'Hai eliminato questo messaggio.'],
    ]);
  });

  it('strips the English edited marker too', () => {
    const chat = parseChat('14/01/26, 09:17 - Alice: see you‎ <This message was edited>\n');
    expect(brief(chat.messages[0]!)).toEqual(['text', 'Alice', 'see you']);
  });
});

describe('robustness', () => {
  it('handles CRLF line endings and a BOM', () => {
    const text = '\ufeff' + fixture('android-24h.txt').replaceAll('\n', '\r\n');
    expect(parseChat(text).messages).toEqual(parseChat(fixture('android-24h.txt')).messages);
  });

  it('does not treat a user quoting a system phrase as a system message', () => {
    const chat = parseChat('14/01/26, 09:17 - Alice: Bob created group "x: y" lol\n');
    expect(brief(chat.messages[0]!)).toEqual(['text', 'Alice', 'Bob created group "x: y" lol']);
  });
});

describe('unknown formats', () => {
  it.each([
    ['plain text', fixture('unknown.txt')],
    ['empty input', ''],
    ['whitespace only', '\n \n'],
  ])('throws UnknownFormatError on %s', (_, text) => {
    expect(() => parseChat(text)).toThrow(UnknownFormatError);
  });

  it('exposes a machine-readable reason', () => {
    try {
      parseChat('nope');
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(UnknownFormatError);
      expect((e as UnknownFormatError).reason).toBe('unrecognized-text');
    }
  });
});

describe('extractChatText (.zip, streamed)', () => {
  const chat = fixture('android-24h.txt');
  const media = new Uint8Array([0xff, 0xd8, 0xff]);
  // Chunks as small as a real file stream would deliver, so entries straddle chunk edges.
  const stream = (bytes: Uint8Array, chunk = 64) =>
    new ReadableStream<Uint8Array>({
      start(controller) {
        for (let i = 0; i < bytes.length; i += chunk) controller.enqueue(bytes.slice(i, i + chunk));
        controller.close();
      },
    });
  const extract = (bytes: Uint8Array) => extractChatText(stream(bytes));
  const reason = (promise: Promise<unknown>) =>
    promise.then(
      () => 'none',
      (e: unknown) => (e instanceof UnknownFormatError ? e.reason : 'other'),
    );

  it('finds _chat.txt in an iOS export', async () => {
    const zip = zipSync({ '_chat.txt': strToU8(chat), '00000042-PHOTO.jpg': media });
    expect(await extract(zip)).toBe(chat);
  });

  it.each(['WhatsApp Chat with Weekend Crew.txt', 'Chat WhatsApp con Calcetto.txt'])(
    'finds %s in an Android export, ignoring other .txt files',
    async (name) => {
      const zip = zipSync({ [name]: strToU8(chat), 'notes.txt': strToU8('x'), 'IMG.jpg': media });
      expect(await extract(zip)).toBe(chat);
    },
  );

  it('finds chat.txt in a WhatsApp Web export, next to chat.md and other .txt files', async () => {
    const zip = zipSync({
      'chat.txt': strToU8(chat),
      'chat.md': strToU8('# x'),
      'notes.txt': strToU8('x'),
    });
    expect(await extract(zip)).toBe(chat);
  });

  it('ignores macOS resource forks', async () => {
    const zip = zipSync({ '__MACOSX/._chat.txt': strToU8('junk'), '_chat.txt': strToU8(chat) });
    expect(await extract(zip)).toBe(chat);
  });

  it('streams past large media without inflating it', async () => {
    // A video before the chat, as in exports "with media": it must be skipped, not decoded.
    const video = new Uint8Array(3_000_000).map((_, i) => (i * 31) % 251);
    const zip = zipSync({ 'VID-001.mp4': video, '_chat.txt': strToU8(chat) });
    expect(await extractChatText(stream(zip, 1 << 16))).toBe(chat);
  });

  it('rejects a zip without a chat', async () => {
    expect(await reason(extract(zipSync({ 'IMG.jpg': media })))).toBe('no-chat-in-zip');
  });

  it('rejects bytes that are not a zip', async () => {
    expect(await reason(extract(strToU8(chat)))).toBe('invalid-zip');
  });

  it('rejects a truncated zip', async () => {
    const zip = zipSync({ '_chat.txt': strToU8(chat.repeat(50)) });
    expect(await reason(extract(zip.slice(0, zip.length / 2)))).toBe('invalid-zip');
  });
});

describe('chatName', () => {
  it.each([
    ['WhatsApp Chat - Weekend Crew.zip', 'Weekend Crew'],
    ['WhatsApp Chat with Weekend Crew.txt', 'Weekend Crew'],
    ['Chat WhatsApp con Calcetto.txt', 'Calcetto'],
    ['Calcetto (1).zip', 'Calcetto'],
    ['+39 333 000 0000.zip', '+39 333 000 0000'],
    ['_chat.txt', null],
    ['chat.zip', null],
  ])('%s -> %s', (file, name) => {
    expect(chatName(file)).toBe(name);
  });
});
