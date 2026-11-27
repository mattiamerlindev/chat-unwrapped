// Renders the landing pages to static HTML at build time, so every word is crawlable without
// JavaScript. Runs in Node through the Vite config: no DOM APIs here.
import { SITE } from '../../site.config';
import { SHAPES, shapePath } from '../lib/slides/shape';
import { LANDINGS, type Landing } from './content';

const escape = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const url = (path: string) => `${SITE.origin}${path}`;
const ogImage = (l: Landing) => url(`/og/${l.lang}.png`);

const bubble = (className: string) =>
  `<svg class="${className}" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path d="${shapePath(SHAPES.bubble)}"/></svg>`;

/** JSON-LD for the app and its FAQ. The FAQ comes from the same data as the visible one. */
export function structuredData(l: Landing) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: SITE.name,
        url: url(l.path),
        description: l.description,
        applicationCategory: 'EntertainmentApplication',
        operatingSystem: 'Web',
        browserRequirements: 'Requires a modern browser with JavaScript enabled.',
        inLanguage: l.lang,
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
      },
      {
        '@type': 'FAQPage',
        inLanguage: l.lang,
        mainEntity: l.faq.items.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      },
    ],
  };
}

export function renderHead(l: Landing): string {
  const other = LANDINGS[l.switcher.lang];
  // "<" is escaped so the JSON can never close the script element early.
  const jsonLd = JSON.stringify(structuredData(l)).replaceAll('<', '\\u003c');
  return `
    <title>${escape(l.title)}</title>
    <meta name="description" content="${escape(l.description)}" />
    <link rel="canonical" href="${url(l.path)}" />
    <link rel="alternate" hreflang="en" href="${url(LANDINGS.en.path)}" />
    <link rel="alternate" hreflang="it" href="${url(LANDINGS.it.path)}" />
    <link rel="alternate" hreflang="x-default" href="${url(LANDINGS.en.path)}" />
    <meta name="theme-color" content="${SITE.themeColor}" />
    <meta name="google-site-verification" content="${SITE.googleSiteVerification}" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="/icons/icon-32.png" sizes="32x32" type="image/png" />
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${SITE.name}" />
    <meta property="og:title" content="${escape(l.title)}" />
    <meta property="og:description" content="${escape(l.description)}" />
    <meta property="og:url" content="${url(l.path)}" />
    <meta property="og:locale" content="${l.lang === 'it' ? 'it_IT' : 'en_US'}" />
    <meta property="og:locale:alternate" content="${other.lang === 'it' ? 'it_IT' : 'en_US'}" />
    <meta property="og:image" content="${ogImage(l)}" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escape(l.ogAlt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escape(l.title)}" />
    <meta name="twitter:description" content="${escape(l.description)}" />
    <meta name="twitter:image" content="${ogImage(l)}" />
    <meta name="twitter:image:alt" content="${escape(l.ogAlt)}" />
    <script type="application/ld+json">${jsonLd}</script>`;
}

const list = (items: string[], tag: 'ol' | 'ul', className: string) =>
  `<${tag} class="${className}">${items.map((item) => `<li>${item}</li>`).join('')}</${tag}>`;

export function renderBody(l: Landing): string {
  const other = LANDINGS[l.switcher.lang];
  const otherLink = (text: string) =>
    `<a href="${other.path}" hreflang="${other.lang}" lang="${other.lang}">${escape(text)}</a>`;

  return `
    <aside class="lang-hint" lang="${other.lang}" data-lang-hint hidden>
      <p>${escape(l.suggestion.text)} ${otherLink(l.suggestion.link)}</p>
      <button type="button" class="lang-hint-close" aria-label="${escape(l.suggestion.dismiss)}" data-lang-hint-close>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
    </aside>

    <header class="site-header">
      <a class="brand" href="${l.path}">${bubble('brand-mark')}<span>${SITE.name}</span></a>
      <nav aria-label="${l.lang === 'it' ? 'Lingua' : 'Language'}">
        ${otherLink(l.switcher.label)}
      </nav>
    </header>

    <main id="main">
      <section class="hero" aria-labelledby="hero-title">
        ${bubble('hero-bubble')}
        <div class="hero-copy">
          <h1 id="hero-title">${escape(l.hero.title)}</h1>
          <p class="lead">${escape(l.hero.lead)}</p>
          <div class="drop">
            <label class="choose">
              <input type="file" id="chat-file" accept=".txt,.zip,text/plain,application/zip" />
              ${escape(l.hero.choose)}
            </label>
            <p class="drop-hint">${escape(l.hero.dropHint)}</p>
          </div>
          <label class="mood">
            <input type="checkbox" role="switch" id="mood" />
            <span><strong>${escape(l.hero.mood)}</strong><small>${escape(l.hero.moodHint)}</small></span>
          </label>
          <p class="status" id="status" role="status" aria-live="polite"></p>
          <p class="hero-privacy">${escape(l.hero.privacy)}</p>
        </div>
      </section>

      <section class="section" aria-labelledby="how-title">
        <h2 id="how-title">${escape(l.steps.title)}</h2>
        <ol class="steps">
          ${l.steps.items
            .map((s) => `<li><h3>${escape(s.title)}</h3><p>${escape(s.text)}</p></li>`)
            .join('')}
        </ol>
      </section>

      <section class="section" aria-labelledby="preview-title">
        <h2 id="preview-title">${escape(l.preview.title)}</h2>
        <p class="section-lead">${escape(l.preview.lead)}</p>
        <ul class="cards">
          ${l.preview.slides
            .map(
              (s) =>
                `<li class="card"><p class="card-label">${escape(s.label)}</p><p class="card-value">${escape(s.value)}</p><p class="card-note">${escape(s.note)}</p></li>`,
            )
            .join('')}
        </ul>
        <h3>${escape(l.preview.awardsTitle)}</h3>
        <ul class="awards">
          ${l.preview.awards
            .map(
              (a) => `<li><strong>${escape(a.title)}</strong><span>${escape(a.text)}</span></li>`,
            )
            .join('')}
        </ul>
        <p class="example">${escape(l.preview.example)}</p>
      </section>

      <section class="section" aria-labelledby="export-title">
        <h2 id="export-title">${escape(l.howToExport.title)}</h2>
        <p class="section-lead">${escape(l.howToExport.lead)}</p>
        <div class="columns">
          ${[l.howToExport.android, l.howToExport.ios]
            .map(
              (os) =>
                `<div><h3>${escape(os.title)}</h3>${list(os.steps.map(escape), 'ol', 'numbered')}</div>`,
            )
            .join('')}
        </div>
        <p>${escape(l.howToExport.web)}</p>
      </section>

      <section class="section" aria-labelledby="privacy-title">
        <h2 id="privacy-title">${escape(l.privacy.title)}</h2>
        ${l.privacy.paragraphs.map((p) => `<p>${escape(p)}</p>`).join('')}
        <h3>${escape(l.privacy.verifyTitle)}</h3>
        ${list(l.privacy.verify.map(escape), 'ol', 'numbered')}
        <p>${escape(l.privacy.source)} <a href="${SITE.repo}">${escape(l.privacy.sourceLink)}</a></p>
      </section>

      <section class="section" aria-labelledby="faq-title">
        <h2 id="faq-title">${escape(l.faq.title)}</h2>
        <div class="faq">
          ${l.faq.items
            .map(
              (item) =>
                `<details><summary><h3>${escape(item.question)}</h3></summary><p>${escape(item.answer)}</p></details>`,
            )
            .join('')}
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <p>
        <a href="${SITE.repo}">${escape(l.footer.source)}</a>
        <span>${escape(l.footer.credit)} <a href="${SITE.author.url}">${escape(SITE.author.name)}</a></span>
      </p>
      <p class="disclaimer">${escape(l.footer.disclaimer)}</p>
    </footer>

    <template id="status-messages">
      ${Object.entries(l.status)
        .map(([key, text]) => `<p data-key="${key}">${escape(text)}</p>`)
        .join('')}
    </template>`;
}
