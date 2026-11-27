import { describe, expect, it } from 'vitest';
import { SITE } from '../site.config';
import { LANDINGS } from '../src/landing/content';
import { renderBody, renderHead, structuredData } from '../src/landing/render';

const pages = Object.values(LANDINGS);
const unescape = (text: string) =>
  text
    .replaceAll('&quot;', '"')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&');

describe.each(pages)('landing $lang', (page) => {
  const head = renderHead(page);
  const body = renderBody(page);

  it('has one h1 and headings that never skip a level', () => {
    const levels = [...body.matchAll(/<h([1-6])[ >]/g)].map((m) => Number(m[1]));
    expect(levels.filter((l) => l === 1)).toHaveLength(1);
    expect(levels[0]).toBe(1);
    levels.forEach((level, i) => {
      if (i > 0) expect(level - (levels[i - 1] ?? 1)).toBeLessThanOrEqual(1);
    });
  });

  it('carries the Search Console verification token', () => {
    expect(head).toContain(
      `<meta name="google-site-verification" content="${SITE.googleSiteVerification}" />`,
    );
  });

  it('declares canonical, hreflang alternates and x-default', () => {
    expect(head).toContain(`<link rel="canonical" href="${SITE.origin}${page.path}" />`);
    expect(head).toContain(`hreflang="en" href="${SITE.origin}/"`);
    expect(head).toContain(`hreflang="it" href="${SITE.origin}/it/"`);
    expect(head).toContain(`hreflang="x-default" href="${SITE.origin}/"`);
  });

  it('has share tags with an absolute 1200x630 image in its own language', () => {
    expect(head).toContain(
      `<meta property="og:image" content="${SITE.origin}/og/${page.lang}.png" />`,
    );
    expect(head).toContain('<meta property="og:image:width" content="1200" />');
    expect(head).toContain('<meta name="twitter:card" content="summary_large_image" />');
  });

  it('describes a free web app and an FAQ that matches the visible one exactly', () => {
    const data = structuredData(page);
    const app = data['@graph'][0];
    expect(app).toMatchObject({
      '@type': 'WebApplication',
      operatingSystem: 'Web',
      inLanguage: page.lang,
      isAccessibleForFree: true,
      offers: { price: '0' },
    });
    expect(JSON.stringify(data)).not.toMatch(/aggregateRating|review/i);

    const visible = [...body.matchAll(/<summary><h3>(.*?)<\/h3><\/summary><p>(.*?)<\/p>/g)].map(
      (m) => [unescape(m[1] ?? ''), unescape(m[2] ?? '')],
    );
    const faq = data['@graph'][1];
    const listed = faq?.['@type'] === 'FAQPage' ? (faq.mainEntity ?? []) : [];
    expect(listed.map((q) => [q.name, q.acceptedAnswer.text])).toEqual(visible);
    expect(visible.length).toBeGreaterThanOrEqual(6);
    expect(visible.length).toBeLessThanOrEqual(8);
  });

  it('keeps the JSON-LD from closing its script element', () => {
    const json = head.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)?.[1] ?? '';
    expect(json).not.toContain('<');
  });

  it('never uses WhatsApp or Spotify as part of the brand', () => {
    const header = body.match(/<header[\s\S]*?<\/header>/)?.[0] ?? '';
    expect(header).not.toMatch(/WhatsApp|Spotify/);
    expect(SITE.name).not.toMatch(/WhatsApp|Spotify/);
  });

  it('states it is not affiliated with WhatsApp, Meta or Spotify', () => {
    const footer = body.match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? '';
    for (const brand of ['WhatsApp', 'Meta', 'Spotify']) expect(footer).toContain(brand);
  });

  it('links to the other language', () => {
    const other = LANDINGS[page.switcher.lang];
    expect(body).toContain(`href="${other.path}" hreflang="${other.lang}" lang="${other.lang}"`);
  });
});

describe('content parity', () => {
  it('gives both languages the same structure', () => {
    const shape = (l: (typeof pages)[number]) => [
      l.steps.items.length,
      l.preview.slides.length,
      l.preview.awards.length,
      l.howToExport.android.steps.length,
      l.howToExport.ios.steps.length,
      l.faq.items.length,
      Object.keys(l.status).sort().join(),
    ];
    expect(shape(LANDINGS.it)).toEqual(shape(LANDINGS.en));
  });

  it('has unique titles and descriptions', () => {
    expect(LANDINGS.it.title).not.toBe(LANDINGS.en.title);
    expect(LANDINGS.it.description).not.toBe(LANDINGS.en.description);
  });
});
