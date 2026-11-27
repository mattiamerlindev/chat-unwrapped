/** Width of `text` at font `size`, in canvas pixels. */
export type Measure = (text: string, size: number) => number;

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
// Graphemes, not code points, so emoji and accented letters are never cut in half.
const graphemes = (text: string) => Array.from(segmenter.segment(text), (s) => s.segment);

export function ellipsize(measure: Measure, text: string, size: number, maxWidth: number) {
  if (measure(text, size) <= maxWidth) return text;
  const parts = graphemes(text);
  while (parts.length > 0 && measure(`${parts.join('').trimEnd()}…`, size) > maxWidth) parts.pop();
  return `${parts.join('').trimEnd()}…`;
}

/** Word-wraps `text`, breaking words wider than a line, and ellipsizes past `maxLines`. */
export function wrapLines(
  measure: Measure,
  text: string,
  size: number,
  maxWidth: number,
  maxLines: number,
): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word;
    if (measure(candidate, size) <= maxWidth) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    let rest = graphemes(word);
    while (rest.length > 1 && measure(rest.join(''), size) > maxWidth) {
      let cut = rest.length - 1;
      while (cut > 1 && measure(rest.slice(0, cut).join(''), size) > maxWidth) cut--;
      lines.push(rest.slice(0, cut).join(''));
      rest = rest.slice(cut);
    }
    line = rest.join('');
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines - 1);
  kept.push(ellipsize(measure, lines.slice(maxLines - 1).join(' '), size, maxWidth));
  return kept;
}

/** Largest size from `max` down to `min` at which `text` fits in `maxLines`; ellipsized at `min` otherwise. */
export function fitLines(
  measure: Measure,
  text: string,
  maxWidth: number,
  maxLines: number,
  max: number,
  min: number,
) {
  for (let size = max; size > min; size -= 4) {
    const lines = wrapLines(measure, text, size, maxWidth, Infinity);
    if (lines.length <= maxLines) return { size, lines };
  }
  return { size: min, lines: wrapLines(measure, text, min, maxWidth, maxLines) };
}
