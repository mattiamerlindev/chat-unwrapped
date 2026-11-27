import { strFromU8, unzipSync } from 'fflate';
import { UnknownFormatError } from './types';

const basename = (path: string) => path.slice(path.lastIndexOf('/') + 1);

/** Returns the chat transcript inside a WhatsApp `.zip` export. */
export function extractChatText(zip: Uint8Array): string {
  let files: Record<string, Uint8Array>;
  try {
    // Only inflate .txt entries: exports with media can be hundreds of megabytes.
    files = unzipSync(zip, {
      filter: (f) => f.name.toLowerCase().endsWith('.txt') && !f.name.startsWith('__MACOSX/'),
    });
  } catch {
    throw new UnknownFormatError('invalid-zip', 'This file is not a valid .zip archive.');
  }

  const names = Object.keys(files);
  const name =
    names.find((n) => /^_?chat\.txt$/i.test(basename(n))) ??
    names.find((n) => /^(?:whatsapp chat|chat whatsapp)/i.test(basename(n))) ??
    (names.length === 1 ? names[0] : undefined);
  const data = name === undefined ? undefined : files[name];
  if (!data) {
    throw new UnknownFormatError('no-chat-in-zip', 'No WhatsApp chat found inside this .zip.');
  }
  return strFromU8(data);
}
