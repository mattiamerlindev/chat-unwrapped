const PREFIX = /^(?:whatsapp chat(?: with| -)?|chat whatsapp(?: con| -)?)\s+/i;

/** Best-effort chat name from the export file name; `null` when it carries none (e.g. `_chat.txt`). */
export function chatName(fileName: string): string | null {
  const name = fileName
    .replace(/\.(?:zip|txt)$/i, '')
    .replace(/\s*\(\d+\)$/, '') // "Chat (1).zip" from repeated downloads
    .replace(PREFIX, '')
    .trim();
  return name === '' || /^_?chat$/i.test(name) ? null : name;
}
