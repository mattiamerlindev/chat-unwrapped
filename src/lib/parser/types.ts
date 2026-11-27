export type MessageKind = 'text' | 'media' | 'deleted' | 'poll' | 'system';

export interface ChatMessage {
  /** Wall-clock time as written in the export, in the local time zone. */
  timestamp: Date;
  /** `null` for system messages. */
  author: string | null;
  text: string;
  kind: MessageKind;
}

export interface ParsedChat {
  platform: 'android' | 'ios';
  dateOrder: 'dmy' | 'mdy';
  messages: ChatMessage[];
}

export type UnknownFormatReason = 'unrecognized-text' | 'invalid-zip' | 'no-chat-in-zip';

export class UnknownFormatError extends Error {
  readonly reason: UnknownFormatReason;

  constructor(reason: UnknownFormatReason, message: string) {
    super(message);
    this.name = 'UnknownFormatError';
    this.reason = reason;
  }
}
