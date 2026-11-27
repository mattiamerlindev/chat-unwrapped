import { strFromU8, Unzip, UnzipInflate } from 'fflate';
import { UnknownFormatError } from './types';

const basename = (path: string) => path.slice(path.lastIndexOf('/') + 1);

/** Local file header signature "PK\x03\x04" at the start of every zip. */
export const isZip = (b: Uint8Array) =>
  b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;

const invalid = () =>
  new UnknownFormatError('invalid-zip', 'This file is not a valid .zip archive.');

function concat(chunks: Uint8Array[]) {
  const out = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

/**
 * Returns the chat transcript inside a WhatsApp `.zip` export. The zip is read as a stream and
 * only its .txt entries are inflated, so an export with gigabytes of media never sits in memory.
 */
export async function extractChatText(zip: ReadableStream<Uint8Array>): Promise<string> {
  const texts = new Map<string, Uint8Array[]>();
  let failed = false;
  const unzip = new Unzip((file) => {
    // Entries that are never started are skipped as they stream past.
    if (!file.name.toLowerCase().endsWith('.txt') || file.name.startsWith('__MACOSX/')) return;
    const chunks: Uint8Array[] = [];
    texts.set(file.name, chunks);
    file.ondata = (error, data) => {
      if (error) failed = true;
      else chunks.push(data);
    };
    file.start();
  });
  unzip.register(UnzipInflate);

  const reader = zip.getReader();
  let first = true;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (first && !isZip(value)) throw invalid();
      first = false;
      unzip.push(value);
      if (failed) throw invalid();
    }
    unzip.push(new Uint8Array(0), true);
  } catch {
    void reader.cancel();
    throw invalid();
  }
  if (first || failed) throw invalid();

  const names = [...texts.keys()];
  const name =
    names.find((n) => /^_?chat\.txt$/i.test(basename(n))) ??
    names.find((n) => /^(?:whatsapp chat|chat whatsapp)/i.test(basename(n))) ??
    (names.length === 1 ? names[0] : undefined);
  const chunks = name === undefined ? undefined : texts.get(name);
  if (!chunks) {
    throw new UnknownFormatError('no-chat-in-zip', 'No WhatsApp chat found inside this .zip.');
  }
  return strFromU8(concat(chunks));
}
