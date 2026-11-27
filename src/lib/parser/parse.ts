import { UnknownFormatError, type ChatMessage, type ParsedChat } from './types';

// Groups: 1 iOS bracket, 2-4 date fields, 5-7 time, 8 AM/PM letter, 9 rest of line.
const HEADER =
  /^[\u200e\u200f]*(\[)?(\d{1,4})[./-](\d{1,2})[./-](\d{2,4}),?[ \u202f\u00a0](\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(?:[ \u202f\u00a0]?([AaPp])\.? ?[Mm]\.?)?(?:\](?: -)? | - )(.*)$/;

// Bidi controls plus U+2060, which WhatsApp puts between the letters of @mentions.
const INVISIBLE = /[\u200e\u200f\u202a-\u202e\u2060\u2066-\u2069]/g;

const EDITED = /\s*<(?:questo messaggio \u00e8 stato modificato|this message was edited)>$/i;

// Web puts the caption after the placeholder, the app puts it before the attachment name.
const MEDIA =
  /^(?:<[^<>]+ (?:omitted|omess[aoi])>(?: .*)?|(?:.* )?<(?:attached|allegato): [^<>]+>|.+ \((?:file attached|file allegato)\)|(?:.+ )?(?:image|video|audio|voice message|sticker|gif|document|contact card) omitted|(?:.+ )?(?:immagine|video|audio|messaggio vocale|sticker|gif|documento|scheda contatto) omess[aoi])$/is;

// WhatsApp Web writes an album as this line followed by one placeholder per item.
const ALBUM_HEADER = /^<messaggio album>$/i;

const POLL = /^(?:sondaggio|poll):\n/i;

const DELETED =
  /^(?:this message was deleted|you deleted this message|questo messaggio è stato eliminato|hai eliminato questo messaggio)\.?$/i;

// Android system lines that embed user-chosen text, which may itself contain ": ".
const QUOTING_SYSTEM =
  /^[^:]+? (?:created group|changed the subject from|changed the group name from|changed the group description|ha creato il gruppo|ha cambiato l'oggetto da|ha cambiato il nome del gruppo|ha cambiato la descrizione del gruppo) /;

type Header = RegExpExecArray;

export function parseChat(input: string): ParsedChat {
  const lines = input.replace(/^\ufeff/, '').split(/\r?\n/);
  const headers = lines.map((line) => HEADER.exec(line));

  // Some exports open with an untimestamped encryption notice; lines before the first header are dropped.
  const firstHeader = headers.find((h) => h !== null);
  if (!firstHeader) {
    throw new UnknownFormatError(
      'unrecognized-text',
      'This does not look like a WhatsApp chat export.',
    );
  }

  const platform = firstHeader[1] ? 'ios' : 'android';
  const dateOrder = detectDateOrder(headers.filter((h): h is Header => h !== null));
  // Classify only once continuation lines are joined: edit markers and attachments sit on the last line.
  const entries: { header: Header; body: string }[] = [];
  lines.forEach((line, i) => {
    const header = headers[i];
    const last = entries.at(-1);
    if (header) entries.push({ header, body: header[9] ?? '' });
    else if (last) last.body += '\n' + line;
  });

  const messages = entries
    .map(({ header, body }) => toMessage(header, body, dateOrder, platform === 'ios'))
    .filter((m) => !ALBUM_HEADER.test(m.text));

  return { platform, dateOrder, messages };
}

function detectDateOrder(headers: Header[]): 'dmy' | 'mdy' {
  const firstOver12 = headers.some((h) => Number(h[2]) > 12);
  const secondOver12 = headers.some((h) => Number(h[3]) > 12);
  if (firstOver12 && secondOver12) {
    throw new UnknownFormatError('unrecognized-text', 'Inconsistent dates in chat export.');
  }
  if (firstOver12) return 'dmy';
  if (secondOver12) return 'mdy';
  // Ambiguous: 12-hour clocks are mostly US exports, which put the month first.
  return headers.some((h) => h[8]) ? 'mdy' : 'dmy';
}

function toMessage(h: Header, body: string, order: 'dmy' | 'mdy', ios: boolean): ChatMessage {
  const [day, month] = order === 'dmy' ? [h[2], h[3]] : [h[3], h[2]];
  const year = Number(h[4]);
  let hour = Number(h[5]);
  const meridiem = h[8]?.toLowerCase();
  if (meridiem) hour = (hour % 12) + (meridiem === 'p' ? 12 : 0);

  const timestamp = new Date(
    year < 100 ? 2000 + year : year,
    Number(month) - 1,
    Number(day),
    hour,
    Number(h[6]),
    Number(h[7] ?? 0),
  );

  // The author is always on the header line; ": " in later lines is message text.
  const firstLine = h[9] ?? '';
  const separator = firstLine.indexOf(': ');
  if (separator === -1 || QUOTING_SYSTEM.test(firstLine)) {
    return { timestamp, author: null, text: clean(body), kind: 'system' };
  }

  const raw = body.slice(separator + 2);
  const text = clean(raw).replace(EDITED, '');
  const author = firstLine
    .slice(0, separator)
    .replace(INVISIBLE, '')
    .replace(/[\u202f\u00a0]/g, ' ')
    .replace(/^~\s*/, '')
    .trim();

  if (MEDIA.test(text)) return { timestamp, author, text, kind: 'media' };
  if (DELETED.test(text)) return { timestamp, author, text, kind: 'deleted' };
  if (POLL.test(text)) return { timestamp, author, text, kind: 'poll' };
  // iOS writes system events as messages prefixed with U+200E, from the group or the actor.
  if (ios && raw.startsWith('\u200e')) return { timestamp, author: null, text, kind: 'system' };
  return { timestamp, author, text, kind: 'text' };
}

const clean = (s: string) => s.replace(INVISIBLE, '').trim();
