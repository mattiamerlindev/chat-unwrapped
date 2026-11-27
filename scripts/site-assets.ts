// Generates the share images (1200x630 per language), the PNG icon set and sitemap.xml into
// public/, before dev and build. Runs on Node's built-in TypeScript support.
import { Resvg } from '@resvg/resvg-js';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE } from '../site.config.ts';
import { SHAPES, shapePath } from '../src/lib/slides/shape.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = (path: string) => join(root, 'public', path);
const fonts = ['BricolageGrotesque-ExtraBold.otf', 'BricolageGrotesque-SemiBold.otf'].map((f) =>
  join(root, 'build/fonts', f),
);

const C = {
  grape: '#3a1c71',
  tangerine: '#ff7a1a',
  pink: '#ff9ecf',
  mint: '#7cf2c4',
  butter: '#ffe14d',
  night: '#1b0b33',
  paper: '#fff8ee',
};
const bubble = shapePath(SHAPES.bubble);

function png(svg: string, width: number) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { fontFiles: fonts, loadSystemFonts: false, defaultFontFamily: 'Bricolage Grotesque' },
  });
  return resvg.render().asPng();
}

interface Og {
  headline: [string, string];
  sub: string;
  chips: string[];
}

const OG: Record<'en' | 'it', Og> = {
  en: {
    headline: ['Who talks the most', 'in your group chat?'],
    sub: 'Stats, awards and a story to share.',
    chips: ['12,480 messages', 'Peak hour 10 PM', 'Night Owl'],
  },
  it: {
    headline: ['Chi scrive di più', 'nel tuo gruppo?'],
    sub: 'Statistiche, premi e una storia da condividere.',
    chips: ['12.480 messaggi', 'Ora di punta 22:00', 'Gufo Notturno'],
  },
};

const escape = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function ogSvg({ headline, sub, chips }: Og) {
  const chipColors = [C.butter, C.mint, C.pink];
  let x = 80;
  const chipEls = chips
    .map((label, i) => {
      // resvg cannot measure text for us; the font averages about 0.56em per character here.
      const width = Math.round(label.length * 15.5 + 52);
      const el = `<rect x="${x}" y="498" width="${width}" height="60" rx="30" fill="${chipColors[i % 3]}"/>
        <text x="${x + 26}" y="538" font-size="28" font-weight="600" fill="${C.night}">${escape(label)}</text>`;
      x += width + 16;
      return el;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="Bricolage Grotesque">
    <rect width="1200" height="630" fill="${C.grape}"/>
    <path d="${bubble}" fill="${C.tangerine}" transform="translate(790 -170) scale(5.4)"/>
    <path d="${bubble}" fill="${C.tangerine}" transform="translate(66 48) scale(0.6)"/>
    <text x="132" y="90" font-size="34" font-weight="600" fill="${C.paper}">${SITE.name}</text>
    <text x="76" y="300" font-size="84" font-weight="800" fill="${C.paper}" letter-spacing="-2.5">${escape(headline[0])}</text>
    <text x="76" y="388" font-size="84" font-weight="800" fill="${C.paper}" letter-spacing="-2.5">${escape(headline[1])}</text>
    <text x="80" y="452" font-size="34" font-weight="600" fill="${C.paper}" fill-opacity="0.85">${escape(sub)}</text>
    ${chipEls}
    <text x="80" y="606" font-size="26" font-weight="600" fill="${C.paper}" fill-opacity="0.75">${SITE.host}</text>
  </svg>`;
}

/** Square icon: the bubble on grape. `rounded` adds corners; maskable icons must be full bleed. */
const iconSvg = (rounded: boolean, scale = 0.86) => {
  const offset = (100 - 100 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect width="100" height="100" rx="${rounded ? 22 : 0}" fill="${C.grape}"/>
    <path d="${bubble}" fill="${C.tangerine}" transform="translate(${offset + 2} ${offset - 1}) scale(${scale})"/>
  </svg>`;
};

const icons: [string, string, number][] = [
  ['icons/icon-32.png', iconSvg(true), 32],
  ['icons/icon-192.png', iconSvg(true), 192],
  ['icons/icon-512.png', iconSvg(true), 512],
  // iOS rounds the corners itself; maskable icons keep the bubble inside the 80% safe zone.
  ['icons/apple-touch-icon.png', iconSvg(false), 180],
  ['icons/icon-maskable-512.png', iconSvg(false, 0.62), 512],
];

const pages = [
  { lang: 'en', loc: `${SITE.origin}/` },
  { lang: 'it', loc: `${SITE.origin}/it/` },
];
const today = new Date().toISOString().slice(0, 10);
const alternates = [
  ...pages.map((p) => `<xhtml:link rel="alternate" hreflang="${p.lang}" href="${p.loc}"/>`),
  `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE.origin}/"/>`,
].join('\n    ');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages
  .map(
    (p) => `  <url>
    <loc>${p.loc}</loc>
    <lastmod>${today}</lastmod>
    ${alternates}
  </url>`,
  )
  .join('\n')}
</urlset>
`;

await mkdir(out('og'), { recursive: true });
await mkdir(out('icons'), { recursive: true });
await Promise.all([
  ...Object.entries(OG).map(([lang, og]) => writeFile(out(`og/${lang}.png`), png(ogSvg(og), 1200))),
  ...icons.map(([path, svg, size]) => writeFile(out(path), png(svg, size))),
  writeFile(out('sitemap.xml'), sitemap),
]);
