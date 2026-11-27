// Italian and English swear words, blasphemies and vulgar insults, as whole-word patterns.
// Slurs aimed at groups of people are deliberately left out: the story ranks these words on a
// slide, and nobody's chat should be summed up by one.
const WORDS = [
  /^cazz(?!arol)/, // not "cazzarola", a minced oath
  /^sticazz/,
  /^incazz/,
  /^minchi/,
  /^merd/,
  /^stronz/,
  /^(?:vaf+an|fancul)/,
  /^(?:rompi)?coglion/,
  /^puttan/,
  /^troi[ae]$/,
  /^bastard/,
  /^porco+d+i/,
  /^dioporc/,
  /^diocan/,
  /^cul[oi]$/,
  /^fig(?:a|he)$/,
  /^tett[ae]$/,
  /^pirl[ae]$/,
  /^sfigat/,
  /^(?:mother)?fuck/,
  /^shit(?:s|ty|ting|head)?$/,
  /^bitch/,
  /^asshole/,
  /^dick(?:s|head)?$/,
  /^crap(?:py)?$/,
  /^damn(?:it)?$/,
  /^piss(?:ed)?$/,
  /^wtf$/,
];

const PHRASES = new Set(['porco dio', 'dio porco', 'dio cane', 'porca madonna']);

const LINK = /https?:\/\/\S+|www\.\S+/gi;
const WORD = /\p{L}+/gu;
// "cazzooooo" counts as "cazzo": runs of three or more letters collapse to one.
const STRETCH = /(\p{L})\1{2,}/gu;

/** Swear words in `text`, normalised to lower case. */
export function findSwears(text: string): string[] {
  const tokens = (text.replace(LINK, ' ').toLowerCase().match(WORD) ?? []).map((t) =>
    t.replace(STRETCH, '$1'),
  );
  const found: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] ?? '';
    const pair = `${token} ${tokens[i + 1] ?? ''}`;
    if (PHRASES.has(pair)) {
      found.push(pair);
      i++;
    } else if (WORDS.some((pattern) => pattern.test(token))) {
      found.push(token);
    }
  }
  return found;
}

/** True for a single word the list counts as a swear. */
export const isSwear = (word: string) =>
  WORDS.some((pattern) => pattern.test(word.replace(STRETCH, '$1')));
