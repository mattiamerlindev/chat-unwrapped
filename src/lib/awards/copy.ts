import { formatDuration, formatNumber, formatPercent, type Locale } from '../i18n';
import type { Award, AwardId } from './compute';

interface Format {
  n: (v: number) => string;
  pct: (v: number) => string;
  avg: (v: number) => string;
  duration: (ms: number) => string;
}

type Copy = Record<AwardId, { title: string; explain: (v: number, f: Format) => string }>;

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

const COPY: Record<Locale, Copy> = {
  en: {
    chatterbox: {
      title: 'The Chatterbox',
      explain: (v, f) => `${f.n(v)} ${plural(v, 'message', 'messages')}, more than anyone else.`,
    },
    ghost: {
      title: 'Ghost of the Group',
      explain: (v, f) => `Only ${f.n(v)} ${plural(v, 'message', 'messages')}. Still there?`,
    },
    'night-owl': {
      title: 'The Night Owl',
      explain: (v, f) => `${f.pct(v)} of their messages sent between midnight and 6am.`,
    },
    'early-bird': {
      title: 'The Early Bird',
      explain: (v, f) => `${f.pct(v)} of their messages sent between 5 and 9am.`,
    },
    novelist: {
      title: 'The Novelist',
      explain: (v, f) => `${f.avg(v)} words per message on average.`,
    },
    'speed-replier': {
      title: 'Speed Replier',
      explain: (v, f) => `Typical reply in ${f.duration(v)}.`,
    },
    slowpoke: {
      title: 'The Sloth',
      explain: (v, f) => `Typical reply after ${f.duration(v)}. Worth the wait?`,
    },
    icebreaker: {
      title: 'The Icebreaker',
      explain: (v, f) => `Started ${f.n(v)} ${plural(v, 'conversation', 'conversations')}.`,
    },
    'conversation-killer': {
      title: 'Conversation Killer',
      explain: (v, f) =>
        `Had the last word ${f.n(v)} ${plural(v, 'time', 'times')}, and nobody answered.`,
    },
    paparazzo: {
      title: 'The Paparazzo',
      explain: (v, f) => `${f.n(v)} photos, videos, voice notes and stickers shared.`,
    },
    eraser: {
      title: 'The Eraser',
      explain: (v, f) =>
        `Deleted ${f.n(v)} ${plural(v, 'message', 'messages')}. What were they hiding?`,
    },
    'emoji-addict': {
      title: 'Emoji Addict',
      explain: (v, f) => `${f.avg(v)} emoji per message.`,
    },
    'potty-mouth': {
      title: 'Potty Mouth',
      explain: (v, f) => `${f.avg(v)} swear words every 100 messages.`,
    },
  },
  // Italian titles avoid gendered nouns: the winner can be anyone.
  it: {
    chatterbox: {
      title: "Parlantina d'Oro",
      explain: (v, f) => `${f.n(v)} ${plural(v, 'messaggio', 'messaggi')}, più di chiunque altro.`,
    },
    ghost: {
      title: 'Il Fantasma del Gruppo',
      explain: (v, f) => `Solo ${f.n(v)} ${plural(v, 'messaggio', 'messaggi')}. Ci sei ancora?`,
    },
    'night-owl': {
      title: 'Gufo Notturno',
      explain: (v, f) => `${f.pct(v)} dei messaggi tra mezzanotte e le 6.`,
    },
    'early-bird': {
      title: 'Allodola Mattutina',
      explain: (v, f) => `${f.pct(v)} dei messaggi tra le 5 e le 9 di mattina.`,
    },
    novelist: {
      title: "Penna d'Oro",
      explain: (v, f) => `${f.avg(v)} parole a messaggio, in media.`,
    },
    'speed-replier': {
      title: 'Risposta Lampo',
      explain: (v, f) => `Risposta tipica in ${f.duration(v)}.`,
    },
    slowpoke: {
      title: 'Bradipo del Gruppo',
      explain: (v, f) => `Risposta tipica dopo ${f.duration(v)}. Ne valeva la pena?`,
    },
    icebreaker: {
      title: 'Rompighiaccio',
      explain: (v, f) => `${f.n(v)} ${plural(v, 'conversazione aperta', 'conversazioni aperte')}.`,
    },
    'conversation-killer': {
      title: 'Gelo in Chat',
      explain: (v, f) =>
        `Ultima parola ${f.n(v)} ${plural(v, 'volta', 'volte')}, e nessuno ha risposto.`,
    },
    paparazzo: {
      title: "Reporter d'Assalto",
      explain: (v, f) => `${f.n(v)} tra foto, video, vocali e sticker.`,
    },
    eraser: {
      title: 'Ctrl+Z Vivente',
      explain: (v, f) =>
        `${f.n(v)} ${plural(v, 'messaggio eliminato', 'messaggi eliminati')}. Cosa nascondeva?`,
    },
    'emoji-addict': {
      title: 'Dipendenza da Emoji',
      explain: (v, f) => `${f.avg(v)} emoji a messaggio.`,
    },
    'potty-mouth': {
      title: 'Boccaccia',
      explain: (v, f) => `${f.avg(v)} parolacce ogni 100 messaggi.`,
    },
  },
};

const formatter = (locale: Locale): Format => ({
  n: (v) => formatNumber(v, locale),
  pct: (v) => formatPercent(v, locale),
  avg: (v) => formatNumber(v, locale, 1),
  duration: (ms) => formatDuration(ms, locale),
});

export function awardCopy(award: Award, locale: Locale): { title: string; explanation: string } {
  const { title, explain } = COPY[locale][award.id];
  return { title, explanation: explain(award.value, formatter(locale)) };
}
