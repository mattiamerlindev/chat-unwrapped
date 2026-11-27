import { SITE } from '../../site.config';
import { awardCopy, type AwardId } from '../lib/awards';
import { formatNumber, type Locale } from '../lib/i18n';
import { MOOD_DOWNLOAD_BYTES } from '../lib/mood/size';
import type { UnknownFormatReason } from '../lib/parser';

export interface Landing {
  lang: Locale;
  path: '/' | '/it/';
  title: string;
  description: string;
  ogAlt: string;
  /** Link to the same page in the other language. */
  switcher: { label: string; href: string; lang: Locale };
  /** Shown only to visitors whose browser prefers the other language. */
  suggestion: { text: string; link: string; dismiss: string };
  hero: {
    title: string;
    lead: string;
    choose: string;
    dropHint: string;
    mood: string;
    moodHint: string;
    privacy: string;
  };
  status: Record<'reading' | 'empty' | UnknownFormatReason | 'unexpected', string>;
  steps: { title: string; items: { title: string; text: string }[] };
  preview: {
    title: string;
    lead: string;
    example: string;
    slides: { label: string; value: string; note: string }[];
    awardsTitle: string;
    awards: { title: string; text: string }[];
  };
  howToExport: {
    title: string;
    lead: string;
    android: { title: string; steps: string[] };
    ios: { title: string; steps: string[] };
    web: string;
  };
  privacy: {
    title: string;
    paragraphs: string[];
    verifyTitle: string;
    verify: string[];
    source: string;
    sourceLink: string;
  };
  faq: { title: string; items: { question: string; answer: string }[] };
  footer: { source: string; credit: string; disclaimer: string };
}

const award = (id: AwardId, locale: Locale) =>
  awardCopy({ id, author: '', value: 0 }, locale).title;

const size = (locale: Locale) => `${formatNumber(MOOD_DOWNLOAD_BYTES / 1e6, locale)} MB`;

const en: Landing = {
  lang: 'en',
  path: '/',
  title: 'WhatsApp Wrapped for group chats – Chat Unwrapped',
  description:
    'Turn a WhatsApp group chat export into an animated story: group chat stats, who talks the most, playful awards and a card to share. Free and private: it runs in your browser.',
  ogAlt:
    'Chat Unwrapped: who talks the most in your group chat? Stats, awards and a story to share.',
  switcher: { label: 'Italiano', href: '/it/', lang: 'it' },
  suggestion: {
    text: 'Questa pagina è disponibile anche in italiano.',
    link: 'Vai alla versione italiana',
    dismiss: 'Chiudi',
  },
  hero: {
    title: 'A WhatsApp Wrapped for your group chat',
    lead: 'Drop a chat export and watch your group chat stats play as a story: who talks the most, when the group wakes up, its favourite words, and an award for everyone. Nothing is uploaded.',
    choose: 'Choose your chat export',
    dropHint: 'or drop the .zip or .txt anywhere on this page',
    mood: 'Also read everyone’s mood',
    moodHint: `Optional. Downloads a ${size('en')} AI model the first time and runs it on this device.`,
    privacy: 'Your chat never leaves this device.',
  },
  status: {
    reading: 'Reading your chat…',
    empty: 'This chat has no messages from people yet.',
    'unrecognized-text':
      'This file is not a WhatsApp chat export. Export the chat again and choose the .txt or .zip.',
    'invalid-zip': 'This .zip is damaged or incomplete. Export the chat again and retry.',
    'no-chat-in-zip': 'This .zip has no chat inside. Choose the .zip WhatsApp created, unchanged.',
    unexpected: 'Something went wrong while reading this file. Try exporting the chat again.',
  },
  steps: {
    title: 'How it works',
    items: [
      {
        title: 'Export the chat',
        text: 'In WhatsApp, open the group and export the chat without media. You get a .zip or a .txt file.',
      },
      {
        title: 'Drop it here',
        text: 'Your browser reads the file and crunches the numbers on its own. No account, no upload, no waiting.',
      },
      {
        title: 'Watch and share',
        text: 'Tap through the story, then save a 9:16 card with the highlights for the group.',
      },
    ],
  },
  preview: {
    title: 'What you get',
    lead: 'Around twenty slides built from your own messages, from the first hello to the awards.',
    example: 'Example with made-up names and numbers.',
    slides: [
      { label: 'Messages sent', value: '12,480', note: 'That’s 34 a day.' },
      { label: 'The group wakes up at', value: '10 PM', note: 'Sunday is the busiest day.' },
      { label: 'Who talks the most', value: 'Giulia', note: '3,515 messages, more than anyone.' },
      { label: 'The busiest day', value: 'March 9', note: '273 messages in a single day.' },
    ],
    awardsTitle: 'An award for everyone',
    awards: [
      { title: award('night-owl', 'en'), text: 'Most messages between midnight and 6am.' },
      { title: award('speed-replier', 'en'), text: 'The fastest typical reply in the group.' },
      { title: award('ghost', 'en'), text: 'The fewest messages. Still there?' },
      { title: award('potty-mouth', 'en'), text: 'The most swear words per 100 messages.' },
      { title: award('novelist', 'en'), text: 'The longest messages, on average.' },
      { title: award('conversation-killer', 'en'), text: 'The last word, with no answer.' },
    ],
  },
  howToExport: {
    title: 'How to export a WhatsApp chat',
    lead: 'It takes ten seconds. Choose Without media: the file is smaller and the story is the same.',
    android: {
      title: 'On Android',
      steps: [
        'Open the group chat in WhatsApp.',
        'Tap ⋮ in the top right corner, then More, then Export chat.',
        'Choose Without media.',
        'Save the file or send it to yourself, then choose it on this page.',
      ],
    },
    ios: {
      title: 'On iPhone',
      steps: [
        'Open the group chat in WhatsApp.',
        'Tap the group name at the top of the screen.',
        'Scroll down, tap Export Chat, then Without Media.',
        'Save to Files, then choose the .zip on this page.',
      ],
    },
    web: 'Exports from WhatsApp Web and WhatsApp Desktop work too.',
  },
  privacy: {
    title: 'Private by design',
    paragraphs: [
      `${SITE.name} has no server that could receive your chat. The site is a set of static files: reading the export, counting, the awards and the share card all happen inside your browser.`,
      'The site ships a Content Security Policy that only lets the page talk to its own address, so not even a bug could send your messages elsewhere. There are no analytics, trackers or third-party fonts.',
    ],
    verifyTitle: 'Check it yourself',
    verify: [
      'Open this page and your browser’s developer tools (F12, or ⌥⌘I on a Mac), then the Network tab.',
      'Choose your chat and play the story.',
      `Every request goes to ${SITE.host} and loads the app’s own files. None of them carries your chat.`,
    ],
    source: 'The code is open source: read it, run it on your computer, or host your own copy.',
    sourceLink: 'See the source code on GitHub',
  },
  faq: {
    title: 'Questions',
    items: [
      {
        question: `Is ${SITE.name} free?`,
        answer: 'Yes. It is free, with no account, no ads and no limit on the number of chats.',
      },
      {
        question: 'Is my chat uploaded anywhere?',
        answer:
          'No. Your browser reads the file and never sends it to a server. You can confirm it in the Network tab of the developer tools while the story plays.',
      },
      {
        question: 'How do I see who talks the most in a group chat?',
        answer:
          'Export the group chat and choose it on this page. The “Who talks the most” leaderboard counts everyone’s messages, and the awards show who writes at night, who replies fastest and who disappears.',
      },
      {
        question: 'Does it work with group chats and private chats?',
        answer:
          'Yes. Group chats get the full story with the leaderboard and the awards. One-to-one chats get the stats that make sense for two people.',
      },
      {
        question: 'Which phones and languages are supported?',
        answer:
          'Exports from Android, iPhone, WhatsApp Web and WhatsApp Desktop, in English and Italian, with 12- or 24-hour clocks. Chats exported in other languages often work too, though some placeholders may be counted as text.',
      },
      {
        question: 'Do I need to export media?',
        answer:
          'No. Choose Without media: photos, videos and voice notes are still counted from the placeholders in the text file.',
      },
      {
        question: 'What is the mood analysis?',
        answer: `An optional extra, off by default. It downloads an AI sentiment model once (about ${size('en')}) and runs it on your device to find the most positive and the most dramatic members. Your messages are not sent anywhere.`,
      },
      {
        question: 'Is this made by WhatsApp or Spotify?',
        answer: `No. ${SITE.name} is an independent open source project, not affiliated with WhatsApp, Meta or Spotify.`,
      },
    ],
  },
  footer: {
    source: 'Source code on GitHub',
    credit: 'Made by',
    disclaimer: `${SITE.name} is an independent project, not affiliated with, endorsed or sponsored by WhatsApp, Meta or Spotify. WhatsApp is a trademark of Meta Platforms, Inc.`,
  },
};

const it: Landing = {
  lang: 'it',
  path: '/it/',
  title: 'WhatsApp Wrapped: statistiche della chat di gruppo – Chat Unwrapped',
  description:
    'Scopri chi scrive di più nel gruppo: statistiche della chat WhatsApp, premi e una storia animata da condividere. Gratis e privato, tutto avviene nel tuo browser.',
  ogAlt:
    'Chat Unwrapped: chi scrive di più nel gruppo? Statistiche, premi e una storia da condividere.',
  switcher: { label: 'English', href: '/', lang: 'en' },
  suggestion: {
    text: 'This page is also available in English.',
    link: 'Read it in English',
    dismiss: 'Close',
  },
  hero: {
    title: 'Il WhatsApp Wrapped del tuo gruppo',
    lead: 'Scegli l’export della chat e le statistiche diventano una storia: chi scrive di più nel gruppo, a che ora vi scatenate, le parole del gruppo e un premio per ognuno. Niente viene caricato online.',
    choose: 'Scegli l’export della chat',
    dropHint: 'oppure trascina lo .zip o il .txt in un punto qualsiasi della pagina',
    mood: 'Analizza anche l’umore di ognuno',
    moodHint: `Facoltativo. La prima volta scarica un modello di IA da ${size('it')} e lo usa su questo dispositivo.`,
    privacy: 'La chat non lascia mai il tuo dispositivo.',
  },
  status: {
    reading: 'Sto leggendo la chat…',
    empty: 'In questa chat non ci sono ancora messaggi scritti da persone.',
    'unrecognized-text':
      'Questo file non è un export di WhatsApp. Esporta di nuovo la chat e scegli il .txt o lo .zip.',
    'invalid-zip': 'Questo .zip è danneggiato o incompleto. Esporta di nuovo la chat e riprova.',
    'no-chat-in-zip':
      'In questo .zip non c’è nessuna chat. Scegli lo .zip creato da WhatsApp, senza modificarlo.',
    unexpected: 'Qualcosa è andato storto durante la lettura. Prova a esportare di nuovo la chat.',
  },
  steps: {
    title: 'Come funziona',
    items: [
      {
        title: 'Esporta la chat',
        text: 'Su WhatsApp apri il gruppo ed esporta la chat senza media. Ottieni un file .zip o .txt.',
      },
      {
        title: 'Sceglila qui',
        text: 'Il browser legge il file e fa i conti da solo. Niente account, niente upload, niente attese.',
      },
      {
        title: 'Guarda e condividi',
        text: 'Scorri la storia e salva una card 9:16 con il meglio del gruppo.',
      },
    ],
  },
  preview: {
    title: 'Cosa ottieni',
    lead: 'Una ventina di slide costruite con i vostri messaggi, dal primo «ciao» ai premi finali.',
    example: 'Esempio con nomi e numeri inventati.',
    slides: [
      { label: 'Messaggi inviati', value: '12.480', note: 'Cioè 34 al giorno.' },
      {
        label: 'Il gruppo si sveglia alle',
        value: '22',
        note: 'Il giorno più movimentato: domenica.',
      },
      {
        label: 'Chi scrive di più',
        value: 'Giulia',
        note: '3.515 messaggi, più di chiunque altro.',
      },
      { label: 'Il giorno più caldo', value: '9 marzo', note: '273 messaggi in un giorno solo.' },
    ],
    awardsTitle: 'Un premio per ognuno',
    awards: [
      { title: award('night-owl', 'it'), text: 'Più messaggi tra mezzanotte e le 6.' },
      { title: award('speed-replier', 'it'), text: 'La risposta tipica più veloce del gruppo.' },
      { title: award('ghost', 'it'), text: 'Meno messaggi di tutti. Ci sei ancora?' },
      { title: award('potty-mouth', 'it'), text: 'Più parolacce ogni 100 messaggi.' },
      { title: award('novelist', 'it'), text: 'I messaggi più lunghi, in media.' },
      { title: award('conversation-killer', 'it'), text: 'L’ultima parola, senza risposta.' },
    ],
  },
  howToExport: {
    title: 'Come esportare una chat di WhatsApp',
    lead: 'Ci vogliono dieci secondi. Scegli «Senza media»: il file è più leggero e la storia è identica.',
    android: {
      title: 'Su Android',
      steps: [
        'Apri la chat di gruppo su WhatsApp.',
        'Tocca ⋮ in alto a destra, poi Altro ed Esporta chat.',
        'Scegli Senza media.',
        'Salva il file o mandalo a te stesso, poi sceglilo in questa pagina.',
      ],
    },
    ios: {
      title: 'Su iPhone',
      steps: [
        'Apri la chat di gruppo su WhatsApp.',
        'Tocca il nome del gruppo in alto.',
        'Scorri in basso, tocca Esporta chat e poi Senza media.',
        'Salva su File, poi scegli lo .zip in questa pagina.',
      ],
    },
    web: 'Funzionano anche gli export di WhatsApp Web e WhatsApp Desktop.',
  },
  privacy: {
    title: 'Privato per come è fatto',
    paragraphs: [
      `${SITE.name} non ha un server che possa ricevere la tua chat. Il sito è fatto solo di file statici: lettura dell’export, conti, premi e card da condividere avvengono dentro il tuo browser.`,
      'Il sito usa una Content Security Policy che permette alla pagina di parlare solo con il proprio indirizzo: nemmeno un bug potrebbe mandare i messaggi altrove. Niente statistiche di traffico, tracciamenti o font di terze parti.',
    ],
    verifyTitle: 'Verificalo tu',
    verify: [
      'Apri questa pagina e gli strumenti per sviluppatori del browser (F12, oppure ⌥⌘I su Mac), poi la scheda Rete (Network).',
      'Scegli la tua chat e guarda la storia.',
      `Tutte le richieste vanno a ${SITE.host} e caricano i file dell’app. Nessuna contiene la tua chat.`,
    ],
    source:
      'Il codice è open source: puoi leggerlo, avviarlo sul tuo computer o pubblicarne una copia tua.',
    sourceLink: 'Guarda il codice su GitHub',
  },
  faq: {
    title: 'Domande frequenti',
    items: [
      {
        question: `${SITE.name} è gratis?`,
        answer:
          'Sì. È gratuito, senza account, senza pubblicità e senza limiti sul numero di chat.',
      },
      {
        question: 'La mia chat viene caricata da qualche parte?',
        answer:
          'No. Il browser legge il file e non lo invia mai a un server. Puoi verificarlo nella scheda Rete degli strumenti per sviluppatori mentre guardi la storia.',
      },
      {
        question: 'Come scopro chi scrive di più nel gruppo?',
        answer:
          'Esporta la chat del gruppo e sceglila in questa pagina. La classifica «Chi parla di più» conta i messaggi di ognuno, e i premi dicono chi scrive di notte, chi risponde più in fretta e chi sparisce.',
      },
      {
        question: 'Funziona con i gruppi e con le chat private?',
        answer:
          'Sì. I gruppi hanno la storia completa, con classifica e premi. Le chat a due hanno le statistiche che hanno senso tra due persone.',
      },
      {
        question: 'Quali telefoni e lingue sono supportati?',
        answer:
          'Gli export di Android, iPhone, WhatsApp Web e WhatsApp Desktop, in italiano e in inglese, con orario a 12 o 24 ore. Spesso funzionano anche le chat esportate in altre lingue, anche se alcuni segnaposto possono essere contati come testo.',
      },
      {
        question: 'Devo esportare anche i media?',
        answer:
          'No. Scegli «Senza media»: foto, video e vocali vengono contati lo stesso grazie ai segnaposto nel file di testo.',
      },
      {
        question: 'Cos’è l’analisi dell’umore?',
        answer: `Un extra facoltativo, spento di default. Scarica una volta un modello di IA per il sentiment (circa ${size('it')}) e lo usa sul tuo dispositivo per trovare chi è più positivo e chi è più drammatico. I messaggi non vengono inviati da nessuna parte.`,
      },
      {
        question: 'È un prodotto di WhatsApp o di Spotify?',
        answer: `No. ${SITE.name} è un progetto indipendente e open source, non affiliato a WhatsApp, Meta o Spotify.`,
      },
    ],
  },
  footer: {
    source: 'Codice sorgente su GitHub',
    credit: 'Creato da',
    disclaimer: `${SITE.name} è un progetto indipendente, non affiliato, approvato o sponsorizzato da WhatsApp, Meta o Spotify. WhatsApp è un marchio di Meta Platforms, Inc.`,
  },
};

export const LANDINGS: Record<Locale, Landing> = { en, it };
